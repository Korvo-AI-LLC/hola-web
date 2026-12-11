# Notes for Claude

The website for **Hola** (README.md has everything). The person asking is usually Jack or Braden from Korvo; they don't
use a terminal: do the work, explain it plainly, give a clear next step.

- Static site on Vercel: `node build.js` → `dist/`. `npm test` before every commit.
- **A visual wrapper** (owner, Dec 11 2026): same backend and functions as korvo.ai's personal assistant, Hola's look.
  `/start` (sign-up, checkout, phone setup), `/app` (the inbox app) and `/login` call **korvo.ai's** API from the browser
  (repo `Korvo-AI-LLC/korvo-website-2`). korvo.ai allows only the origins in its Railway variable `HOLA_SITE_URL`
  (service web). A new domain or Vercel address needs adding there.
- `public/js/start.js`, `app.js`, `push.js`, `public/app-sw.js`, `public/css/app-base.css` are **generated** from
  korvo.ai's files by `npm run port -- ../korvo-website-2` (`scripts/port-app.js`). Never edit them: when korvo.ai's
  sign-up or app changes, run the port again, `npm test`, look, commit. A change Hola needs goes in the port script, or
  in korvo.ai's file if korvo.ai needs it too. The look is `public/css/app.css` and `start.css`.
- Both plans, as korvo.ai offers them (Personal and Pro, named Hola and Hola Pro). Never link to korvo.ai pages except
  the legal pages (Terms, Privacy) and the support email; every claim must match the Korvo Personal Assistant Terms,
  Privacy Policy and the service's code (README "What each claim rests on").
- The hero video: edit `video/scene.html`, then `npm run video`, commit `public/media/hero.mp4` and `hero.jpg`.
- Write "Korvo" (never "Korvo AI") wherever Korvo is named; the legal entity is Korvo Inc.
