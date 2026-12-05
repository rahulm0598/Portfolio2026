# CLAUDE.md

## Output rules

- **Never create Claude web artifacts.** Do not publish, create, or republish anything to claude.ai artifacts for this project. No `publish_version`, `publish_files`, `create_from_type`, or any other artifact-publishing tool.
- **Never create Claude Docs.** No `create`/`batch` doc sessions on claude.ai.
- Nothing from this project should appear on Claude web. All work stays local in `D:/Portfolio 2026/`.
- Deliver work as local files only (edit `index.html`, `style.css`, `main.js`, `assets/`) plus answers in chat.
- If an artifact or doc seems useful, say so in one line and wait for an explicit request. Do not act on your own.

## Project

Vanilla HTML/CSS/JS portfolio, no framework and no bundler, plus a single Vercel
serverless function for the contact form.

Files:
- `index.html` — single page, all sections
- `style.css` — all styles; design tokens live in `:root`
- `main.js` — GSAP animations, Lenis smooth scroll, preloader, contact form handler
- `assets/` — images
- `api/contact.js` — `POST /api/contact`, Vercel serverless function
- `lib/mailer.js` — validation + Nodemailer send logic
- `vercel.json` — routing, security headers, asset caching

## Conventions

- **Use the design tokens.** Spacing, type sizes, radii and colours are CSS custom
  properties in `:root`. Never hard-code a px value that a token already covers.
- **The hero is off-limits** unless asked. `#heroOuter` / `.hero` / `.hero-slides`
  and their GSAP timelines are the site's signature scroll effect.
- No build step. Don't add one, and don't introduce a framework.
- Never commit `.env` / `.env.local`. Secrets go in Vercel env vars.
- Run `node --check main.js` after editing JS.
