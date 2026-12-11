'use strict';
/*
 * Hola's Log In, /login (built to dist/login/index.html by build.js): korvo.ai/app's sign-in for a Hola buyer, in Hola's
 * look. public/js/login.js draws it: log in, "Forgot your password?", and the emailed link to choose one (korvo.ai sends
 * a buyer who asked here back here: /login#link=…). Then on to the inbox (/app), or to setup (/start) if there's no line.
 * Same frame and styles as /start.
 */
const { mark } = require('./icons');
const { esc, SUPPORT_EMAIL, TERMS, PRIVACY } = require('./page');

function render({ apiBase = 'https://korvo.ai' } = {}) {
  return `<!doctype html>
<html lang="en" class="ho-nojs">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Log in | Hola</title>
  <meta name="robots" content="noindex, nofollow" />
  <meta name="referrer" content="no-referrer" />
  <meta name="hola-api" content="${esc(apiBase)}" />
  <meta name="theme-color" content="#ffffff" />
  <link rel="icon" href="/images/favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <link rel="manifest" href="/app.webmanifest" />
  <meta name="apple-mobile-web-app-title" content="Hola" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <link rel="preload" href="/fonts/plus-jakarta-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="/css/hola.css" />
  <link rel="stylesheet" href="/css/start.css" />
  <script src="/js/login.js" defer></script>
</head>
<body class="ho hs hs--login">
  <a class="ho-skip" href="#pc-main">Skip to the form</a>
  <header class="hs-top">
    <a class="ho-logo" href="/" aria-label="Hola, home">${mark(36)}<span class="ho-logo__word">Hola</span></a>
    <div class="hs-acct"><a class="hs-acct__link" href="/start">Get Hola</a></div>
  </header>
  <div class="hs-page ho-dots">
    <main class="hs-main hs-main--narrow">
      <div class="hs-stage" id="pc-main" tabindex="-1">
        <div class="pc-loading" role="status"><span class="kv-spin" aria-hidden="true"></span><span class="kv-sr">Loading</span></div>
      </div>
      <noscript><p class="pc-card">Logging in needs JavaScript. Turn it on and reload, or email <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>.</p></noscript>
    </main>
  </div>
  <footer class="hs-foot">
    <p>Hola is a product of Korvo Inc.</p>
    <p><a href="${TERMS}" target="_blank" rel="noopener">Terms</a> · <a href="${PRIVACY}" target="_blank" rel="noopener">Privacy Policy</a> · <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></p>
  </footer>
</body>
</html>`;
}

module.exports = { path: '/login', render };
