# Hola

The website for **Hola**, an AI voicemail: when you don't pick up, your phone forwards the call to Hola, which asks
who's calling and what they need and emails you the message. $5 a month, you keep your number.

Korvo Inc. runs the service behind Hola: accounts, payment and the phone lines. This repo is only the website. It is a
static site on its own domain, deployed on Vercel. Its checkout calls korvo.ai's API from the browser
(repo `Korvo-AI-LLC/korvo-website-2`, `lib/personalCheckout`, notes in that repo's `docs/hola.md`).

- **Owner's brief** (Dec 10 2026): the "Caddie" brief, "except call it Hola" (Korvo is working with Hola on a special
  project). Then: "make the hero phone a real video ... connect the personal checkout and rebrand it so the steps are
  the same but it looks like hola. dont make it redirect to the korvo branded site", and "the people at hola want it on
  a separate new domain not korvo.ai so i need to make another repo and push it through vercel".
- **Before it is public:** have Hola's written permission for the name and the look (a license or the project
  agreement). Korvo Inc. stays the seller everywhere money changes hands, and the pages say so.

## What's here

| Path | What it is |
|---|---|
| `src/page.js`, `src/icons.js` | The home page (built to `dist/index.html`), its icons and the mark |
| `src/start.js` | The frame of `/start`, the checkout and account page |
| `public/js/start.js` | Everything inside `/start`: About you → Checkout → Your phone, then the account (forwarding, voice, password, billing). A copy of korvo-website-2's `public/js/voicemail.js` (Dec 10 2026), rebranded, kept in step by hand |
| `public/js/hola.js`, `public/css/hola.css` | The home page's interactions (menu, hero video, ticker, showcase) and look (every class `ho-`) |
| `public/css/start.css` | `/start`'s look |
| `public/media/hero.mp4`, `hero.jpg` | The hero video and its poster, made by `npm run video` from `video/scene.html` |
| `video/scene.html`, `video/greeting.mp3` | The video's source: an animated phone screen drawn frame by frame, and the real standard greeting it plays |
| `build.js` | Renders both pages into `dist/`, versions the CSS and JS links, writes robots.txt (and sitemap.xml once the address is known) |
| `vercel.json` | Vercel's build, the security headers (Content-Security-Policy allows korvo.ai's API and Stripe), caching, redirects |
| `test/` | `npm test` (offline): the page, the checkout script, the build, the Vercel settings |

## Run it

```bash
npm test
```

```bash
npm run dev
```

`npm run dev` builds and serves `dist/` at http://localhost:4400. `/start` calls the real korvo.ai, which only answers
pages from Hola's own address, so a local copy shows "Can't reach Hola" until korvo.ai lists `http://localhost:4400` in
`HOLA_SITE_URL`. For looking at the steps, stand in for the API instead (the checks in this repo's history did that with
Playwright).

## Deploy (Vercel)

1. Import this repo in Vercel (New Project → this repo). Vercel reads `vercel.json`: build `node build.js`, output
   `dist`. No settings needed. Optional environment variables: `SITE_URL` (the canonical address; defaults to Vercel's
   production address) and `HOLA_API` (defaults to `https://korvo.ai`; change `connect-src` in `vercel.json` with it).
2. Add the domain in the project's Domains tab and point its DNS where Vercel says.
3. **On korvo.ai (Railway, service web):** set `HOLA_SITE_URL` to the domain, plus the Vercel address while testing,
   comma-separated (`https://<domain>,https://<project>.vercel.app`). Until then korvo.ai refuses the checkout's calls
   (no CORS), and Stripe would send buyers back to korvo.ai.
4. Check: the home page plays the video; `/start` loads the carriers (so korvo.ai answered); korvo.ai/hola sends you to
   the new domain.

## How the checkout connects

- `/start` calls korvo.ai's `/api/personal/*` and `/api/auth/login` straight from the browser (not through Vercel), so
  each buyer's own IP meets korvo.ai's per-IP sign-up limits. korvo.ai allows only the origins in `HOLA_SITE_URL`.
- Checkout and billing send `site: 'hola'`: Stripe's form returns to `/start?session_id=…`, the billing portal to
  `/start`. Nothing on the site sends anyone to korvo.ai, except its legal pages (the Korvo Personal Assistant Terms and
  Privacy Policy apply) and the support email.
- The $5 plan only. Korvo Pro's own-voice recording lives in the Korvo app, which Hola doesn't link.
- Still Korvo-branded for a Hola buyer, and said so on the pages: Stripe's form and receipts, every email (welcome,
  set-password link, reminders, each caller's message), the legal pages, and the inbox app at korvo.ai/assistant (their
  account works there, but Hola's `/start` is their account: forwarding, voice, password, billing).

## The hero video

`npm run video` (needs Playwright's Chromium and ffmpeg) renders `video/scene.html` at 30 frames a second, 600×1300,
17 seconds, and encodes `public/media/hero.mp4` (H.264, about 600 KB) with the greeting audio starting at 4 s, under its
words on screen, plus the poster `hero.jpg`. Everything in it is original and fictional (Dana Lee, a 555-01xx number).
On the page it is muted and looping, plays only while on screen, waits on its poster under reduced motion, and has real
pause and sound buttons (sound jumps to where Hola picks up). Its words are in the page for screen readers.

## Design: measured on the reference homepage (Dec 10 2026, Chromium, 1440×900 and 390×844)

| Thing | Value |
|---|---|
| Nav | sticky, white, 74px, 2px black bottom rule, 16/24px padding; links 14px/700; pill CTA black, 4px hard shadow |
| Strip | black, 58px desktop; 14px/900 text; yellow `#FFE66D` CTA, 2px white edge, 8px radius |
| Hero | dot grid `radial-gradient(#E5E7EB 1px, transparent 0)` at 20px; padding 24/128; h1 96/96 weight 900 −4.8px (lg), 72 (md), 60 (sm), 48/60 (base); panel 4px edge, rotate −1°, straightens in 300ms; lede 20/28 weight 500 `#4B5563`, max 576px; CTA 16px radius, 4px shadow |
| Hero phone | 2px `#1D2430` rim, radius 46; 1.5px black edge, radius 44; aspect 9/19.5 |
| Ticker | black, 78px, pills 44px, 2px edge, 16px gap, 40s linear loop |
| Showcase | `#F8F4EA` + dots; heading 60/60 −3px; grid `minmax(0,1fr) 420px`, 56px gap; cards 2px edge, 16px radius, 4px shadow; cycles about every 6.8s; mobile: phone first, cards 260px in a snap row |
| Sections | 96px padding; 2px rules; closing 128px with 4px rules; headings 48/48 −2.4px |
| Panels, cards, table | 4px edges, radius 28–32, 8px shadows; mint `#A0E8AF`, pink `#FFADAD`, blue `#BEE3F8`, yellow, grey `#D1D5DB`, indigo `#4F46E5` |
| FAQ | `#BEE3F8`, 768px column, panels 4px edge radius 40, black title bars; plus tile rotates 45° when open |
| Mobile menu | 40px outlined square with 4px shadow; dropdown 256px, 4px edge |

Plus Jakarta Sans is self-hosted (`public/fonts`, SIL OFL 1.1, from `@fontsource-variable/plus-jakarta-sans` 5.3.1;
weights 200–800, so the reference's 900 renders as 800).

## What each claim rests on

Every fact on the pages is checked against the Korvo Personal Assistant Terms and Privacy Policy and the service's code;
change a claim only with those.

| Claim | Source |
|---|---|
| $5 a month, no setup fee, cancel any time, works to the end of the paid month | Personal Terms; korvo-website-2 `lib/personalCheckout/plan.js` |
| Keeps your number; forwarding codes per carrier; refund within 14 days if the carrier can't forward missed calls | korvo-website-2 `lib/personalCheckout/carriers.js`, Terms |
| Asks who's calling, reads the message back, robocalls get a goodbye, emergencies told to call 911, says it's an AI if asked | korvo-assistants `src/signups.ts` (the template every line uses) |
| Every message emailed | korvo-assistants (the outbox emails each message to the address given at sign-up) |
| Four voices Derek, Reed, Cindy, Whitney, each played first | korvo-website-2 `lib/assistantPortal/customization.js` `BASIC_VOICES`; `/api/personal/assistant/voice` |
| No recordings of call audio; may keep transcripts; no selling, no ads; delete by email; account deleted within 30 days | Privacy Policy |

Not claimed on Hola (they exist only in the Korvo app, which Hola doesn't link, or aren't built): sorting callers,
writing the greeting, speeds, calendar booking, notifications, summaries, spam blocking, texts.

## Deliberate substitutions

Original name treatment, mark, copy, demo and video: no Hola logo, footage, portraits, testimonials, press logos, store
badges, tracking or links to their site. Testimonials → three labelled example situations; press grid → a six-step setup
guide; app-store badges → "Get Hola" and "Open your account"; the showcase has five honest steps instead of seven.

## Checked (Dec 10–11 2026)

- `npm test` (6). korvo-website-2: `test/personal-partner-sites.test.js` (5, one against the real server) and its full
  suite.
- Chromium against a local copy with korvo.ai's API stood in: About you → Checkout (only the $5 plan, order says Hola,
  legal links to korvo.ai) → "paid" → the phone page (forwarding code, voice list, switch to Reed) → billing (sends
  `site: hola`) → Done → log out → log in (`portal: either`); never navigated off the site; no page errors; no sideways
  scroll at 390. Home page: the video plays muted, the sound button unmutes at the greeting, pause works, reduced motion
  keeps the poster, the 7 buy buttons open `/start`, the only outside links are the legal pages.
- **Live Dec 11 2026** at https://hola-web-rho.vercel.app (no domain yet). korvo.ai `main` 3c240cc with Railway
  `HOLA_SITE_URL=https://hola-web-rho.vercel.app`; korvo.ai/hola redirects here. Checked live in Chromium: `/start`
  loads the $5 plan from korvo.ai (no Pro), a made-up log-in reaches korvo.ai and shows "That email and password don't
  match.", the page stays on this site; korvo.ai answers this origin's preflight and refuses another origin's.
- Not checked: the details step (it creates an account and buys a real number at once), Stripe's real form on this
  site, a real purchase, Safari on an iPhone. **When the Hola domain is connected**, add it to `HOLA_SITE_URL`
  (comma-separated, keep the vercel.app address until the domain works).
