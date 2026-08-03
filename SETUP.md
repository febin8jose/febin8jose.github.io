# Setup and editing guide

Everything here is a one-time setup except **Part 4**, which is how you edit the
site from now on.

---

## Part 0 — What's in this folder

| Path | What it is |
|---|---|
| `index.html`, `about.html`, `skills.html`, `contact.html` | The four pages. Structure only — no content text. |
| `content/*.json` | **All the content lives here.** Text, skills, experience, contact details, image paths. |
| `assets/style.css` | All styling. |
| `assets/render.js` | Reads the JSON files and builds each page. |
| `assets/main.js` | Menu, scroll effects, footer year. |
| `assets/img/` | Where the editor puts images you upload. |
| `admin/index.html`, `admin/config.yml` | The content editor. |
| `.nojekyll` | Tells GitHub Pages to serve the files as-is. |
| `preview.bat` | **Double-click to preview locally.** Opening the HTML directly won't work — see Part 5. |
| `cleanup.bat` | Run once before the first commit. Deletes leftover draft files. |

Two rules worth remembering:

1. To change wording, add a skill, or swap a photo — you edit `content/*.json`,
   never the HTML.
2. To change layout or colours — you edit `assets/style.css`.

---

## Part 1 — Put the site on GitHub

Your GitHub username is `febin8jose`, so your site address will be
**`https://febin8jose.github.io`**. That subdomain is your username; it can't be
chosen separately. See *Part 6* if you want a nicer address.

### 1.1 Create the repository

On GitHub, create a new repository named exactly:

```
febin8jose.github.io
```

Make it **Public** (GitHub Pages needs public for free accounts). Don't add a
README or .gitignore — you're pushing existing files.

### 1.2 Run the cleanup script first

Double-click **`cleanup.bat`**. It deletes unused image variants and the old
résumé left over from drafting — about 3.8 MB that would otherwise be committed
and publicly downloadable. Run it once, before the first commit.

### 1.3 Push this folder

From this folder on your PC:

```bash
git init
git branch -M main
git add .
git commit -m "Initial portfolio site"
git remote add origin https://github.com/febin8jose/febin8jose.github.io.git
git push -u origin main
```

### 1.4 Turn on Pages

Repo → **Settings** → **Pages** → under *Build and deployment* set
**Source: Deploy from a branch**, **Branch: main**, folder **/ (root)**. Save.

Wait a minute, then open `https://febin8jose.github.io`. From now on, every
push (or every save in the editor) redeploys automatically in under a minute.

---

## Part 2 — Point the editor at your repo

Open `admin/config.yml` and check the third line:

```yaml
backend:
  name: github
  repo: febin8jose/febin8jose.github.io    # <-- owner/repository
  branch: main
```

If your repo name is different, change it here. Commit and push.

---

## Part 3 — Create your access token

The editor talks to GitHub on your behalf, so it needs a token. You only do
this once (or whenever the token expires).

> **Use a fine-grained token, not a classic one.** A classic token's `repo`
> scope is not per-repository — it grants write access to **every repository you
> can push to**, including private and organisation repos. That turns a website
> compromise into a work problem. The link below opens the right page already.

1. Go to <https://github.com/settings/tokens?type=beta>
2. **Generate new token** → **Fine-grained token**
3. Fill in:
   - **Token name**: `Website editor`
   - **Expiration**: 90 days is a sensible balance. You'll need to repeat this
     step when it expires — that's the point of expiry.
   - **Repository access**: *Only select repositories* → pick
     `febin8jose.github.io`
   - **Permissions** → *Repository permissions* → set **Contents** to
     **Read and write**. Leave everything else alone.
4. **Generate token**, then copy it immediately — GitHub won't show it again.

Store it in a password manager. This token can write to that one repository, so
treat it like a password.

---

## Part 4 — How to edit the site (the day-to-day bit)

Go to **`https://febin8jose.github.io/admin/`**

First time: click **Sign In with Token**, paste the token from Part 3. The
browser remembers it, so you normally won't be asked again.

You'll see four sections in the sidebar:

- **Home page** — hero text, your photo, the three numbers, the four "What I do"
  cards, the results cards
- **About page** — story paragraphs, the "at a glance" numbers
- **Skills & experience** — competency pills, the skills table, jobs and
  bullet points, projects, education and certifications
- **Contact page** — email, phones, links, what you're open to

### Adding a skill

Skills & experience → **Skills** → scroll to *Skill rows* → **Add** → fill in
Category and Detail → **Save**. Live in about a minute.

For a competency pill instead, use the *Core competency pills* list above it.

### Adding a job or a bullet point

Skills & experience → **Experience** → *Roles* → **Add** for a new job, or open
an existing job and **Add** under *What you did*.

Roles display in the order they appear in the list — drag to reorder so newest
is first.

### Adding a project

Skills & experience → **Projects** → *Projects* → **Add**. Fill in the name,
bullet points, technology tags and a link. Leave the link empty if there isn't
one and no button will appear.

### Changing a photo

Home page → **Hero** → click the *Photo* field → **Upload** → pick the file.
It gets committed to `assets/img/` automatically. Same for the About page photo.

Use a reasonably sized image — around 800×1000 pixels and under 300 KB. A 3 MB
phone photo will make the page slow to load.

### Adding a whole new section or page

That needs HTML, so it's the one thing the editor can't do. Sections are in the
`.html` files and each one reads from a matching `content/*.json`. Copy an
existing section, give the new elements new `id`s, and add the matching ids to
`assets/render.js`.

---

## Part 5 — Editing the JSON directly (the fallback)

You never *have* to use the editor. `content/*.json` are plain text files:

```json
{
  "label": "Firewall & network",
  "detail": "FortiGate — firewall rules, VPN user creation..."
}
```

Rules if you edit by hand:

- Every entry except the last in a list needs a trailing comma.
- Text goes in double quotes. A `"` inside text must be written `\"`.
- After editing, check the file is still valid:
  `python -m json.tool content/skills.json`

### Previewing locally

**Double-click `preview.bat`.** It starts a local web server and opens the site
in your browser. Leave the window open while you browse; Ctrl+C stops it.

You have to do this rather than double-clicking `index.html`, because the pages
load their text with `fetch()` and **browsers block `fetch()` on `file://` URLs**.
Opening the HTML directly gives you an orange *"Content could not be loaded"*
bar and empty sections. That's not a broken site — it's the browser's security
model, and it doesn't apply on GitHub Pages, which is a real web server.

If you'd rather type it yourself:

```bash
cd /d "path\to\this\folder"
python -m http.server 8000
```

Then open <http://localhost:8000>. VS Code's *Live Server* extension works too.

---

## Part 6 — Getting a better address (optional)

`febin8jose.github.io` is fixed by your username. Options for something
cleaner:

**Buy a domain** — you already do this at GoDaddy. Buy `febinjose.com` or
`.in` (roughly ₹900–1,500/year), then:

1. In the repo, **Settings** → **Pages** → *Custom domain* → enter
   `febinjose.com` → Save. This writes a `CNAME` file to the repo.
2. At GoDaddy, add these DNS records:
   - Four `A` records for `@` pointing to `185.199.108.153`,
     `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - One `CNAME` for `www` pointing to `febin8jose.github.io`
3. Back in Pages, tick **Enforce HTTPS** once the certificate is issued
   (usually within an hour).
4. Add your domain to `admin/config.yml` is not required, but do update any
   links you've shared.

**Or host on Cloudflare Pages instead** — its subdomains are per-project rather
than per-username, so `febinjose.pages.dev` is available if nobody has taken
it. Connect the same GitHub repo; everything else here still applies.

**Renaming your GitHub account** to `febinjose` would also work, but it breaks
your existing repo links — including the Terraform project link on your résumé.
Not worth it.

---

## Part 7 — Security notes

Read `SECURITY.md` in this folder. The short version:

- `/admin/` is publicly reachable, but useless without your token. That's how
  it's designed to work.
- Use a **fine-grained** token scoped to this one repo. A classic token would
  expose every repository you can push to.
- Turn on **two-factor authentication** on your GitHub account — but know what
  it does: 2FA protects interactive login, and does *not* protect a stolen
  token, since tokens bypass login by design. Worth having; not a substitute
  for guarding the token.
- Never paste your token into anything except the editor's sign-in box.
- Content files can't inject scripts into the site — the renderer writes text,
  not HTML. Don't change that behaviour.
- Worth ten minutes when you get to it: self-host the CMS file so no CDN sits
  in the path where your token is typed. Instructions are commented inside
  `admin/index.html`.

---

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Orange "Content could not be loaded (Failed to fetch)" bar | You opened the HTML file directly. Double-click `preview.bat` instead. Browsers block `fetch()` on `file://`; this never happens on the live site. |
| Page loads but sections are blank | A JSON file has a syntax error. Check the browser console (F12) for the filename, then validate it with `python -m json.tool`. |
| Editor says "Failed to authenticate" | Token expired or lacks **Contents: Read and write**. Generate a new one (Part 3). |
| Edit saved but site unchanged | Deploy takes up to a minute. Then hard-refresh with Ctrl+F5. Check the repo's **Actions** tab for a failed deploy. |
| Images don't appear | Path must start with `/assets/`. Filenames are case-sensitive on GitHub Pages but not on Windows — `Photo.JPG` and `photo.jpg` are different there. |
| Editor won't load at all | Check `admin/config.yml` is valid YAML and that `repo:` matches your actual repository. |
