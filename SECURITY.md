# Security notes

A record of how this site is built defensively, what its actual risks are, and
what to avoid changing. Written after an adversarial review of the code.

---

## The honest summary

**A random internet visitor has nothing to attack.** There are no forms, no
query-string or URL-fragment reads, no cookies, no `localStorage`, no
`postMessage`, no third-party data feeds. The site is four static HTML files
plus JSON. No input surface means no injection surface.

**The one thing worth protecting is your GitHub token.** Everything below that
matters, matters because of the token.

---

## Where the real risk is

`/admin/` is publicly loadable — anyone can see the sign-in screen. That is by
design and is not a weakness: writing requires a GitHub token, so the gate is
GitHub's authorisation, not something in this repo that could be bypassed.

What matters is the blast radius if that token leaks:

| | |
|---|---|
| **Attacker gains** | `Contents: read + write` on this one repository |
| **Read impact** | None. The repo is public anyway. |
| **Write impact** | Arbitrary commits to `main`, live within a minute. Defacement — or worse, malware or a phishing page hosted at an address on your résumé and LinkedIn. They could also edit `admin/index.html` to re-harvest the next token. |
| **Cannot do** | Touch other repos, read private repos, change account settings, add SSH keys, or act as you on GitHub |
| **Recovery** | Revoke at <https://github.com/settings/tokens>, then force-push a clean tree. Nothing is unrecoverable. |

### Rules that keep that table small

1. **Use a fine-grained token, never a classic one.** This is the single most
   important rule here. A classic PAT's `repo` scope is not per-repository — it
   grants write access to **every repo you can push to**, including private and
   organisation ones. Given your day job, that turns a website compromise into
   a work problem. `SETUP.md` Part 3 walks through the fine-grained flow;
   follow it exactly.
2. **Scope it to this repository only**, with `Contents: Read and write` and
   nothing else.
3. **Set an expiry.** 90 days. Expiry is the feature, not the annoyance.
4. **Only ever paste the token into the editor's own sign-in box.** Nothing
   else will ever legitimately ask for it.
5. **Turn on 2FA for the GitHub account.** Note honestly what this does and
   doesn't do: 2FA protects *interactive login*. It does **not** protect a
   stolen token, because a token bypasses login by design. Both are worth
   having; they defend different things.

---

## Supply chain — the thing to actually fix

`admin/index.html` loads Sveltia CMS from unpkg. The version is **pinned**
(`@0.177.1`) rather than floating, which matters: an unpinned URL resolves to
whatever was published to npm most recently, so a compromised release would
arrive in the browser holding your token with no action from you.

Pinning reduces that. **Self-hosting removes it.** The instructions are in a
comment inside `admin/index.html` — three commands, one committed file. Worth
doing when you have ten minutes:

```bash
npm pack @sveltia/cms@0.177.1
tar -xzf sveltia-cms-0.177.1.tgz
copy package\dist\sveltia-cms.js admin\sveltia-cms.js
```

Then point the script tag at `sveltia-cms.js` and upgrades become deliberate,
reviewable commits.

On Subresource Integrity: `integrity` needs a byte-stable response, so it is
impossible on an unversioned URL and only becomes an option once pinned. Even
then it covers **only the entry module** — not anything that module imports at
runtime. It is partial protection; self-hosting is the real fix.

Note also that a tight `Content-Security-Policy` on `/admin/` is **not** worth
attempting before self-hosting. The CMS needs `api.github.com`, workers, and
`blob:`/`data:` URLs, and a guessed policy will break sign-in with no visible
error.

---

## What the renderer deliberately does not do

`assets/render.js` builds every page from JSON. Three invariants hold it
together. **If you change one, you reintroduce a vulnerability:**

1. **No `innerHTML`, ever.** Every value from a content file goes in via
   `textContent`, `createTextNode`, or `setAttribute`. Verified: `innerHTML`,
   `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval` and
   `new Function` appear nowhere in the JavaScript. This is what makes content
   editing safe — a `<script>` tag typed into a content field renders as
   visible text, not as script.

2. **All link targets pass `safeHref()`.** Scheme allowlist: `http`, `https`,
   `mailto`, `tel`. It strips control characters first, because browsers ignore
   them inside URLs and `java\tscript:alert(1)` would otherwise execute. It
   also rejects `//host` and `\\host`, which look relative but leave the site.
   Tested against roughly thirty bypass payloads, including case variation,
   tab/newline/null obfuscation, `data:`, `vbscript:`, `blob:`, `file:`, and
   backslash tricks.

3. **Image paths pass `localPath()`, which allows relative paths only.** This
   stops a content file from pointing an `<img>` at a third-party server, which
   would hand every visitor's IP and User-Agent to it — a tracking pixel
   planted in the site. Note the regex strips *all* leading slashes: stripping
   only one turns `///evil.com/x` into `//evil.com/x`, which a browser reads as
   an absolute off-site URL. That exact bug was found and fixed in review.

Also intentional: the `ICONS` table is looked up with `hasOwnProperty` and an
`Array.isArray` check. Without that, an icon name of `constructor` or
`toString` returns an inherited value, throws, and blanks the whole page. And
`icon()` accepts only a *key* into a hardcoded table — never a spec string from
JSON. **Do not make it accept markup from content**, or an SVG `onload=`
attribute becomes reachable.

---

## Headers: what is possible on GitHub Pages

GitHub Pages serves static files and cannot send custom response headers. So
these are **unfixable while hosted there**: `X-Frame-Options`,
`Referrer-Policy` and `Content-Security-Policy` as headers,
`Permissions-Policy`, `X-Content-Type-Options`, `COOP`, `COEP`.

Two protections come free and are genuinely meaningful:

- **`github.io` is in the browser HSTS preload list**, so the whole domain is
  HTTPS-protected before the first request. There is no downgrade window.
- **`github.io` is on the Public Suffix List**, so no other `*.github.io` site
  can set cookies scoped to `.github.io` or reach this origin's storage.

What has been done instead: a `<meta http-equiv="Content-Security-Policy">` on
each public page. `frame-ancestors` and `sandbox` are ignored in meta form, but
the rest applies. The useful parts are `base-uri 'none'` (blocks `<base>`
repointing every relative URL), `form-action 'none'`, and `img-src 'self'`
(a second layer under `localPath`).

`'unsafe-inline'` remains in `style-src` because the pages use inline `style`
attributes and the scripts assign `element.style.*`. Moving those into CSS
classes and self-hosting the font would allow the stricter policy:

```
default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self';
img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'
```

`admin/index.html` also carries a frame-buster, since it cannot send
`X-Frame-Options` and it has a token field worth framing.

If headers ever matter properly, Cloudflare Pages supports a `_headers` file
and makes every item in this section fixable.

---

## Third-party requests from the public pages

Google Fonts (`fonts.googleapis.com`, `fonts.gstatic.com`) is the only external
request. Three consequences worth knowing:

- **Privacy:** every visitor's IP, User-Agent and Referer reaches Google before
  any consent. A Munich court held in 2022 that embedding Google Fonts this way
  breaches the GDPR, which has driven a wave of nuisance claims in Germany. For
  a portfolio aimed at recruiters, self-hosting sidesteps the question.
- **Availability:** the font stylesheet is render-blocking. Where Google is
  slow or filtered, first paint waits on a timeout. `&display=swap` governs the
  font *file*, not the *CSS* that is stalling. The fallback stack in
  `style.css` is sound, so text does eventually appear in a system font.
- **Integrity:** no SRI is possible (Google varies the response by User-Agent,
  so there is no stable hash). CSS cannot execute JavaScript, so this is low
  risk — but it is an unverifiable third party in every page load.

**Fix for all three at once:** download the Inter `woff2` files into
`assets/fonts/`, add `@font-face` rules to `style.css` with
`font-display: swap`, and delete the three `<link>` tags from the four pages.
Fewer round trips and a faster first paint as a bonus.

---

## Personal data that is now permanently public

Intentionally published: email, two phone numbers, LinkedIn, GitHub, "Kerala,
India", and the résumé PDF. Some consequences are worth being deliberate about.

That data sits in **four** independently harvestable places: the rendered page,
the raw JSON at the guessable URL `/content/contact.json`, the PDF's text
layer, and the public repo (indexed by GitHub code search). Removing it from
one place accomplishes nothing.

`mailto:` and `tel:` links are the easiest thing in the world for a scraper to
extract. Expect recruiter and agency spam, and SMS/WhatsApp spam on both
numbers. That is the ordinary cost of a job-seeking portfolio.

Two items are not merely spam vectors, and are worth a moment's thought:

- Phone numbers are the input to SIM-swap and voice-pretexting attacks.
- The résumé publishes employer, college and graduation year — a standard set
  of security-question and identity-verification answers.

Nothing here needs fixing. But if you want less exposure without losing
reachability, dropping the alternate phone number halves the phone surface for
very little cost — it is one entry in `content/contact.json`.

The résumé PDF has had its metadata stripped. The original carried
`Author: python-docx`, which is a credibility leak rather than a privacy one —
any recruiter opening File → Properties would have seen the CV was generated by
a script. If you ever regenerate it, strip metadata again:

```bash
exiftool -all= -Author="Febin Jose" -Title="Febin Jose - Resume" assets/Febin-Jose-Resume.pdf
```

---

## Things that are fine and don't need attention

- **Open redirect:** none. No server-side redirects, no navigation driven by
  URL parameters, no assignment to `location`.
- **Reverse tabnabbing:** handled. External links get
  `rel="noopener noreferrer"` with `target="_blank"`.
- **Path traversal:** not applicable. `BASE` is read from a static attribute in
  the page's own markup, and `../` in a content path resolves harmlessly within
  the origin on a static host.
- **Clickjacking of the public pages:** unfixable without headers, and impact
  is nil — there is no state-changing control anywhere to redress.
- **`repo:` and `branch:` in `admin/config.yml`:** not secrets. The CMS runs in
  a browser and must know its backend.
- **`publish_mode: simple`** means each save commits straight to `main`.
  Switching to `editorial_workflow` routes edits through pull requests, but be
  clear that this is **not** a security control — the same token can open and
  merge its own PR. It guards against your typos, nothing more.

---

## If something looks wrong

1. **Site defaced or content you didn't write:** revoke the token immediately at
   <https://github.com/settings/tokens>, check the repo's commit history to see
   what changed and when, then force-push a known-good tree.
2. **Editor asking for a token when it shouldn't:** stop. Don't paste it. Check
   the address bar is your own domain, and check whether `admin/index.html` has
   been modified in the commit history.
3. **Unexpected commits in the history:** the author and timestamp are recorded
   on every commit. That is your audit log — GitHub keeps it whether or not the
   attacker wants it.
