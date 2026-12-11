'use strict';
/*
 * Hola's sign-up, checkout and phone setup, /start (built to dist/start/index.html by build.js): korvo.ai/voicemail in
 * Hola's look. The frame only: every step inside it is drawn by public/js/start.js (generated from korvo.ai's by
 * scripts/port-app.js), which calls korvo.ai's API (apiBase); notifications by public/js/push.js. Same look as the home page
 * (public/css/hola.css for the shared pieces, public/css/start.css for the steps).
 *
 * Not indexed, never cached by a shared cache (vercel.json), no referrer sent: it carries a sign-in and a payment form.
 */
const { mark } = require('./icons');
const { esc, SUPPORT_EMAIL, TERMS, PRIVACY, POSTER } = require('./page');

function render({ apiBase = 'https://korvo.ai' } = {}) {
  return `<!doctype html>
<html lang="en" class="ho-nojs">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Get Hola | Set up your assistant</title>
  <meta name="description" content="Set up Hola, the AI voicemail that answers your missed calls. $5 a month." />
  <meta name="robots" content="noindex, nofollow" />
  <meta name="referrer" content="no-referrer" />
  <meta name="hola-api" content="${esc(apiBase)}" />
  <meta name="theme-color" content="#ffffff" />
  <link rel="icon" href="/images/favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <link rel="manifest" href="/app.webmanifest" />
  <meta name="apple-mobile-web-app-title" content="Hola" />
  <link rel="preload" href="/fonts/plus-jakarta-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="/css/hola.css" />
  <link rel="stylesheet" href="/css/start.css" />
  <link rel="stylesheet" href="/css/exit-offer.css" />
  <script src="/js/push.js" defer></script>
  <script src="/js/start.js" defer></script>
  <script src="/js/exit-offer.js" data-page="start" defer></script>
</head>
<body class="ho hs">
  <a class="ho-skip" href="#pc-main">Skip to the form</a>
  <header class="hs-top">
    <a class="ho-logo" href="/" aria-label="Hola, home">${mark(36)}<span class="ho-logo__word">Hola</span></a>
    <div class="hs-acct" id="pc-acct"></div>
  </header>
  <div class="hs-page ho-dots">
    <main class="hs-main">
      <nav class="hs-steps kv-steps" aria-label="Setup steps" hidden><ol id="pc-steps"></ol></nav>
      <div class="hs-stage" id="pc-main" tabindex="-1">
        <div class="pc-loading" role="status"><span class="kv-spin" aria-hidden="true"></span><span class="kv-sr">Loading</span></div>
      </div>
      <div class="hs-bar" id="pc-bar" hidden></div>
      <noscript><p class="pc-card">Setup needs JavaScript. Turn it on and reload, or email <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>.</p></noscript>
    </main>
    <aside class="hs-side" aria-hidden="true">
      <div class="hs-phone"><img src="${POSTER}" alt="" width="600" height="1300" /></div>
      <ul class="hs-promise">
        <li><b>Keep your number.</b> Calls you miss go to Hola.</li>
        <li><b>Every message, emailed.</b> Name, number, what they said.</li>
        <li><b>$5 a month.</b> No setup fee. Cancel any time.</li>
      </ul>
    </aside>
  </div>
  <footer class="hs-foot">
    <p>Hola is a product of Korvo Inc. Payments are processed by Stripe; your card statement and receipts say Korvo.</p>
    <p><a href="${TERMS}" target="_blank" rel="noopener">Terms</a> · <a href="${PRIVACY}" target="_blank" rel="noopener">Privacy Policy</a> · <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></p>
  </footer>
  <p class="kv-sr" id="pc-live" role="status" aria-live="polite"></p>
  <div class="pc-toast" id="pc-toast" role="status" aria-live="polite" hidden></div>
</body>
</html>`;
}

module.exports = { path: '/start', render };
