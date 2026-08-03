# febin8jose.github.io

Personal portfolio site — Febin Jose, System Administrator (Kerala, India).

Live at **<https://febin8jose.github.io>**

## Stack

Plain static HTML, CSS and vanilla JavaScript. No framework, no build step, no
dependencies to install. Content is stored as JSON and rendered client-side.

| Path | Purpose |
|---|---|
| `*.html` | Page structure only — no content text |
| `content/*.json` | All site content: text, skills, experience, contact details |
| `assets/render.js` | Reads the JSON and builds each page |
| `assets/style.css` | All styling |
| `admin/` | [Sveltia CMS](https://sveltiacms.app/) — browser-based content editor |

## Editing

Content is edited at `/admin/` (GitHub token sign-in), or by editing
`content/*.json` directly. Full instructions in [SETUP.md](SETUP.md).

## Local preview

Double-click `preview.bat`, or:

```bash
python -m http.server 8000
```

Serving over HTTP is required — the pages use `fetch()` to load their content,
and browsers block that on `file://` URLs.

## Notes

- [SETUP.md](SETUP.md) — hosting, editing, custom domain, troubleshooting
- [SECURITY.md](SECURITY.md) — threat model and hardening notes
