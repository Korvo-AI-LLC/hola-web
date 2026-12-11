# Notes for Claude

The website for **Hola** (README.md has everything). The person asking is usually Jack or Braden from Korvo; they don't
use a terminal: do the work, explain it plainly, give a clear next step.

- Static site on Vercel: `node build.js` → `dist/`. `npm test` before every commit.
- `/start` calls **korvo.ai's** API (repo `Korvo-AI-LLC/korvo-website-2`, `lib/personalCheckout`). korvo.ai allows only
  the origins in its Railway variable `HOLA_SITE_URL` (service web). A new domain or Vercel address needs adding there.
- `public/js/start.js` is a copy of korvo-website-2's `public/js/voicemail.js`: when that checkout's API changes, update
  this copy too.
- Never link to korvo.ai pages except the legal pages (Terms, Privacy) and the support email; never offer Korvo Pro
  here; every claim must match the Korvo Personal Assistant Terms, Privacy Policy and the service's code (README
  "What each claim rests on").
- The hero video: edit `video/scene.html`, then `npm run video`, commit `public/media/hero.mp4` and `hero.jpg`.
- Write "Korvo" (never "Korvo AI") wherever Korvo is named; the legal entity is Korvo Inc.
