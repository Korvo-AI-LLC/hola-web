'use strict';
/*
 * Hola's inbox app, /app (built to dist/app/index.html by build.js): korvo.ai/assistant's own app in Hola's look. Every
 * screen inside it (calls, a call, Customize, Assistant details, Settings) is drawn by public/js/app.js, generated from
 * korvo.ai's by scripts/port-app.js, which calls korvo.ai's API. This is only the frame it draws into: the same elements
 * as korvo.ai's page, so nothing in the script changes. The look: public/css/app-base.css (korvo.ai's layout, generated)
 * under public/css/app.css (Hola's).
 *
 * Not indexed, never cached by a shared cache, no referrer sent (vercel.json): it carries a sign-in and callers' messages.
 */
const { mark } = require('./icons');
const { esc } = require('./page');

function render({ apiBase = 'https://korvo.ai' } = {}) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content" />
  <title>Hola | Your calls</title>
  <meta name="robots" content="noindex, nofollow" />
  <meta name="referrer" content="no-referrer" />
  <meta name="hola-api" content="${esc(apiBase)}" />
  <meta name="theme-color" content="#FFE66D" />
  <link rel="icon" href="/images/favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <link rel="manifest" href="/app.webmanifest" />
  <meta name="apple-mobile-web-app-title" content="Hola" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <link rel="preload" href="/fonts/plus-jakarta-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="/css/app-base.css" />
  <link rel="stylesheet" href="/css/app.css" />
  <script src="/js/push.js" defer></script>
  <script src="/js/app.js" defer></script>
</head>
<body class="as ha">
<a class="as-skip" href="#main" data-skip>Skip to content</a>
<header class="as-top">
  <div class="as-top-in">
    <div class="as-top-side"><a class="as-custom" href="#customize" data-customize>Customize</a></div>
    <a class="as-word" href="#calls" data-home aria-label="Hola, your calls">${mark(34)}<span>Hola</span></a>
    <div class="as-top-side as-acct">
      <button type="button" class="as-avatar" id="asMenuBtn" data-act="menu" aria-haspopup="menu" aria-expanded="false" aria-controls="asMenu" aria-label="Account">·</button>
      <div class="as-menu" id="asMenu" role="menu" aria-labelledby="asMenuBtn" hidden>
        <div class="as-menu-who" role="presentation"><strong id="asWho"></strong><span id="asWhoMail"></span></div>
        <a role="menuitem" tabindex="-1" href="#customize" data-act="customize">Customize your assistant</a>
        <a role="menuitem" tabindex="-1" href="#settings" data-act="settings">Settings</a>
        <div class="as-menu-sep" role="separator"></div>
        <button type="button" role="menuitem" tabindex="-1" class="as-out" data-act="sign-out">Sign out</button>
      </div>
    </div>
  </div>
</header>
<main id="main" class="as-main" tabindex="-1"><div class="as-loading" role="status">Loading your calls…</div></main>
<div class="as-toast" id="toast" role="status" aria-live="polite" hidden></div>
<dialog class="as-dialog" id="pwDialog" aria-labelledby="pwTitle">
  <form method="dialog" id="pwForm" novalidate>
    <h2 id="pwTitle">Change your password</h2>
    <label for="pwCur">Current password</label><input id="pwCur" type="password" autocomplete="current-password" required>
    <label for="pwNew">New password</label><input id="pwNew" type="password" autocomplete="new-password" minlength="8" required aria-describedby="pwHint">
    <p class="as-hint" id="pwHint">At least 8 characters. Your other devices sign out.</p>
    <p class="as-err" role="alert" id="pwErr"></p>
    <div class="as-row-end"><button type="button" class="as-btn as-btn-quiet" data-act="pw-cancel">Cancel</button><button type="submit" class="as-btn">Save</button></div>
  </form>
</dialog>
<noscript><p class="as-main">Hola needs JavaScript. Turn it on and reload.</p></noscript>
</body>
</html>`;
}

module.exports = { path: '/app', render };
