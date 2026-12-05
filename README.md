# Portfolio 2026 — Rahul M

Vanilla HTML / CSS / JS portfolio with GSAP + Lenis, plus a Vercel serverless
contact endpoint backed by Nodemailer.

```
index.html          single page — all sections
style.css           all styles (design tokens live in :root)
main.js             GSAP + Lenis, preloader, scroll reveals, contact form
assets/             images
api/contact.js      POST /api/contact — Vercel serverless function
lib/mailer.js       validation + Nodemailer send logic
vercel.json         routing, security headers, asset caching
.env.example        the environment variables you need to fill in
```

---

## 1. Run it locally

### Front end only (no contact form)

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000>. Everything works except the contact form, which
needs the API route — it will show *"Could not reach the server."*

### Full stack, contact form included

```powershell
npm install
npx vercel login       # once
npm run dev            # vercel dev on http://localhost:3000
```

`vercel dev` serves the static files **and** runs `api/contact.js`, so the form
sends real mail.

---

## 2. Configure the mailer

Copy `.env.example` to `.env.local` and fill it in. `.env.local` is gitignored —
keep it that way.

```ini
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASS=your-16-char-app-password
TO_EMAIL=you@gmail.com
FROM_EMAIL=you@gmail.com
SITE_NAME=Rahul M Portfolio
ALLOWED_ORIGIN=
```

### Gmail app password

Gmail rejects your normal account password over SMTP. You need an App Password:

1. Turn on 2-Step Verification: <https://myaccount.google.com/security>
2. Create an app password: <https://myaccount.google.com/apppasswords>
3. Pick **Mail** → **Other** → name it `Portfolio`.
4. Paste the 16 characters into `SMTP_PASS`, spaces removed.

Other providers work the same way — just change `SMTP_HOST` and `SMTP_PORT`.
Port 465 switches the transport to implicit TLS automatically; anything else
uses STARTTLS.

---

## 3. Deploy to Vercel

```powershell
npx vercel          # preview deploy
npx vercel --prod   # production
```

Then add every variable from `.env.example` under
**Vercel → Project → Settings → Environment Variables** (Production *and*
Preview). Redeploy after adding them — Vercel only picks up env vars at build.

Leave `ALLOWED_ORIGIN` empty once the site and the API share one domain; the
browser treats the request as same-origin and no CORS header is needed.

### Keeping GitHub Pages as the public URL

If the site stays on GitHub Pages and only the API lives on Vercel, two things
have to change:

1. Set `ALLOWED_ORIGIN` on Vercel to your Pages origin, e.g.
   `https://rahulm0598.github.io`
2. Point the form at the absolute URL by adding this **before** `main.js` in
   `index.html`:

   ```html
   <script>window.CONTACT_ENDPOINT = 'https://your-app.vercel.app/api/contact';</script>
   ```

Simpler option: host the whole thing on Vercel and let GitHub Pages go.

---

## 4. How the contact endpoint behaves

| Situation | Status | Response |
|---|---|---|
| Valid message, mail sent | `200` | `{ ok: true }` |
| Honeypot field filled | `200` | `{ ok: true }` — silently dropped |
| Submitted in under 3s | `200` | `{ ok: true }` — silently dropped |
| Missing or bad fields | `422` | `{ ok: false, errors: { field: "…" } }` |
| More than 4 sends / 10 min / IP | `429` | `{ ok: false, error: "…" }` |
| SMTP failure | `502` | Generic message; real cause logged server-side only |
| Any method but POST | `405` | `{ ok: false, error: "Method not allowed." }` |

Protections in place: honeypot field, time trap, per-IP rate limit, CRLF
stripping on name and subject (blocks SMTP header injection), HTML escaping in
the mail body, length caps, and an allowlist-only CORS policy.

The rate limit is in-memory and therefore **per warm serverless instance** — it
stops casual spam, not a determined attacker. Put Vercel Firewall or an Upstash
Redis counter in front if that ever matters.

---

## 5. Editing the design

All spacing, type sizes, radii and colours are CSS custom properties in
`:root` at the top of `style.css`. Change them there rather than hard-coding
values in individual rules:

```css
--section-y: clamp(80px, 9vw, 140px);   /* gap between major sections */
--maxw: 1400px;                          /* content width */
--gutter: 40px;                          /* side padding */
--s-1 … --s-10                           /* 4 → 128px spacing scale */
--fs-display / --fs-h2 / --fs-h3 / …     /* type scale */
```
