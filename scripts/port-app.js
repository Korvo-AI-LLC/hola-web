#!/usr/bin/env node
'use strict';
/**
 * Hola is a visual wrapper on Korvo's personal assistant (owner, Dec 11 2026: "same backend and functions but the look of
 * hola. its basically just a visual wrapper"). Its sign-up and its inbox app run korvo.ai's own page scripts, generated
 * from korvo-website-2 by this script, so every step and every function stays exactly the same. Only these change:
 *   - where the API is: every request goes to korvo.ai (the <meta name="hola-api"> on the page), from the browser;
 *   - this site's own addresses: /start (sign-up and phone setup, korvo.ai/voicemail), /app (the inbox, korvo.ai/assistant),
 *     /login (korvo.ai/app's Log In); the Terms and Privacy Policy stay korvo.ai's (they apply);
 *   - this site's storage keys, its service worker (/app-sw.js), and `site: 'hola'` on checkout and billing, so Stripe
 *     sends buyers back here;
 *   - the words: "Korvo" reads "Hola" everywhere it's shown, including what the server says (a call's transcript, the
 *     caller's own words, is never changed).
 * The look is this site's: public/css/app.css (the inbox, over the generated app-base.css) and start.css (sign-up).
 *
 *   node scripts/port-app.js <path to korvo-website-2>
 *
 * Writes public/js/start.js, app.js, push.js, public/app-sw.js and public/css/app-base.css. Every change below must
 * still match korvo.ai's file exactly; if one doesn't (korvo.ai's page changed there), nothing is written and it says
 * which: update that change here, run it again, check the pages, commit.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { mark } = require('../src/icons');

const ROOT = path.join(__dirname, '..');

/* What every generated page script starts with: where the API is, this site's key, and the words. */
const PRELUDE = `
  /* ── Hola (scripts/port-app.js): korvo.ai's API from the browser, and "Korvo" read as "Hola" ── */
  const API = ((document.querySelector('meta[name="hola-api"]') || {}).content || 'https://korvo.ai').replace(/\\/+$/, '');
  const SITE = 'hola';
  const abs = (u) => (/^\\/[^/]/.test(String(u || '')) ? API + u : u);
  const brandText = (s) => String(s).replace(/\\bKorvo Personal Assistant\\b/g, 'Hola').replace(/\\bKorvo Personal\\b/g, 'Hola').replace(/\\bKorvo\\b(?!-)/g, 'Hola');
  // Everything the server says, as shown here; a call's transcript (what callers really said) stays as it was.
  function brandAll(v, key) {
    if (key === 'transcript') return v;
    if (typeof v === 'string') return brandText(v);
    if (Array.isArray(v)) return v.map((x) => brandAll(x, key));
    if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach((k) => { o[k] = brandAll(v[k], k); }); return o; }
    return v;
  }
`;
const IIFE = "(function () {\n  'use strict';\n";

/* "Korvo" in what's shown, as "Hola". The header the consent upload sends, and the script's own names, stay. */
function brand(src) {
  const keepers = ['X-Korvo-Consent', 'Korvo Inc.'];
  let out = src;
  keepers.forEach((k, i) => { out = out.split(k).join(`\u0000${i}\u0000`); });
  out = out.replace(/\bKorvo Personal Assistant\b/g, 'Hola').replace(/\bKorvo Personal\b/g, 'Hola').replace(/\bKorvo\b(?!Push)/g, 'Hola');
  keepers.forEach((k, i) => { out = out.split(`\u0000${i}\u0000`).join(k); });
  return out;
}

/* [find, replace, 'all'?]: each find must be in the file (exactly once unless 'all'). */
const STORAGE = [
  ["const KEY = 'korvoAssistantSession';", "const KEY = 'holaSession';"],
];

const FILES = [
  {
    from: 'public/js/voicemail.js', to: 'public/js/start.js', js: true, brand: true,
    what: 'korvo.ai/voicemail (sign-up, checkout, phone setup) as Hola’s /start',
    edits: [
      [IIFE, IIFE + '/*@HOLA_PRELUDE@*/\n'],
      ...STORAGE,
      ["const DRAFT = 'korvoVoicemailDraft';", "const DRAFT = 'holaDraft';"],
      ["const CODE = 'korvoPersonalCode';", "const CODE = 'holaCode';"],
      ["const PLAN = 'korvoPersonalPlan';", "const PLAN = 'holaPlan';"],
      ['res = await fetch(url, {', 'res = await fetch(API + url, {'],
      ["const data = await res.json().catch(() => ({}));\n    if (res.status === 401 && S.token) {", "const data = brandAll(await res.json().catch(() => ({})), '');\n    if (res.status === 401 && S.token) {"],
      ["sessionStorage.setItem('korvoAssistant.next', '/voicemail')", "sessionStorage.setItem('hola.next', '/start')"],
      ["    location.href = '/app';\n  }", "    location.href = '/login';\n  }"],
      ['href="/app" data-act="signin"', 'href="/login" data-act="signin"', 'all'],
      ['href="/assistant"', 'href="/app"', 'all'],
      ["location.href = '/assistant'", "location.href = '/app'"],
      ["'On your phone: korvo.ai/assistant'", "'On your phone: ' + location.host + '/app'"],
      ['plan: picked().id }', 'plan: picked().id, site: SITE }'],
      // Made here: korvo.ai records it, so this buyer's emails link to Hola's pages, not korvo.ai's.
      ['const payload = { name, carrier, timeZone: tz() };', 'const payload = { name, carrier, timeZone: tz(), site: SITE };'],
      ["api('POST', '/api/personal/billing', {})", "api('POST', '/api/personal/billing', { site: SITE })"],
      ["terms: { version: '', terms: '/personal/terms', privacy: '/personal/privacy' } };\n",
        "terms: { version: '', terms: '/personal/terms', privacy: '/personal/privacy' } };\n    S.cfg.terms = Object.assign({}, S.cfg.terms, { terms: abs(S.cfg.terms.terms), privacy: abs(S.cfg.terms.privacy) });\n"],
    ],
  },
  {
    from: 'public/js/assistant.js', to: 'public/js/app.js', js: true, brand: true,
    what: 'korvo.ai/assistant (the inbox: calls, Customize, Assistant details, Settings) as Hola’s /app',
    edits: [
      [IIFE, IIFE + '/*@HOLA_PRELUDE@*/\n'],
      ...STORAGE,
      ["location.replace('/app' + location.hash)", "location.replace(API + '/app' + location.hash)"],
      ["sessionStorage.setItem('korvoAssistant.next', '/assistant' + location.hash)", "sessionStorage.setItem('hola.next', '/app' + location.hash)"],
      ["'Sign in to open your Korvo inbox. No password yet? Tap “Forgot your password?” and we’ll email you a link.'", "'Log in to open your inbox.'"],
      ["'korvoApp.note'", "'hola.note'", 'all'],
      ["location.replace('/app')", "location.replace('/login')", 'all'],
      ['const res = await fetch(url, {', 'const res = await fetch(API + url, {'],
      ["      const data = await res.json().catch(() => ({}));\n      if (res.status === 403 && !inline403", "      const data = brandAll(await res.json().catch(() => ({})), '');\n      if (res.status === 403 && !inline403"],
      ["fetch('/api/personal/assistant/clone',", "fetch(API + '/api/personal/assistant/clone',"],
      ["fetch('/api/auth/logout',", "fetch(API + '/api/auth/logout',"],
      ['href="/voicemail#carrier"', 'href="/start#carrier"'],
      ['href="/voicemail"', 'href="/start"', 'all'],
      ["location.replace('/voicemail')", "location.replace('/start')"],
      ['href="/personal/', 'href="https://korvo.ai/personal/', 'all'],
      ['href="/personal"', 'href="/#pricing"'],
      ["api('POST', '/api/personal/billing', {})", "api('POST', '/api/personal/billing', { site: SITE })", 'all'],
      ["api('POST', '/api/personal/billing', { flow: 'upgrade' })", "api('POST', '/api/personal/billing', { flow: 'upgrade', site: SITE })"],
      ["api('POST', '/api/personal/billing', { flow: b.getAttribute('data-pro-plan') })", "api('POST', '/api/personal/billing', { flow: b.getAttribute('data-pro-plan'), site: SITE })"],
      [`const HANDSET_IMG = '<img class="as-empty-handset" src="/images/handset-900.webp" width="1780" height="1670" alt="" decoding="async" loading="lazy">';`,
        `const HANDSET_IMG = '<span class="as-empty-handset ha-empty-mark" aria-hidden="true">${mark(72).replace(/\n\s*/g, '')}</span>';`],
      ['<p>Korvo connects your assistant to this account for you. Once it’s connected, every call your assistant takes shows up here. You don’t need to do anything right now.</p>',
        '<p>Set up your line and every call your assistant takes shows up here.</p><p><a class="as-btn" href="/start">Set up my line</a></p>'],
      ['Allow it for korvo.ai in your browser', 'Allow it for this site in your browser'],
      ['Change your card or cancel with Stripe, Korvo’s payment provider.', 'Change your card or cancel with Stripe, our payment provider.'],
      ["u.pathname === '/assistant' &&", "u.pathname === '/app' &&"],
    ],
  },
  {
    from: 'public/js/korvo-push.js', to: 'public/js/push.js', js: true, brand: true,
    what: 'korvo.ai’s notifications helper (window.KorvoPush) with Hola’s service worker',
    edits: [
      [IIFE, IIFE + "  const API = ((document.querySelector('meta[name=\"hola-api\"]') || {}).content || 'https://korvo.ai').replace(/\\/+$/, '');\n"],
      ['const res = await fetch(url, {', 'const res = await fetch(API + url, {'],
      ["register('/assistant-sw.js', { scope: '/assistant' })", "register('/app-sw.js', { scope: '/app' })"],
    ],
  },
  {
    from: 'public/assistant-sw.js', to: 'public/app-sw.js', js: true, brand: false,
    what: 'korvo.ai’s inbox service worker (notifications only) for /app',
    edits: [
      ["const HOME = '/assistant#calls';", "const HOME = '/app#calls';"],
      // The server names its own inbox (/assistant#call/<id>): here that is /app.
      ['new URL(String(u || HOME), self.location.origin)', "new URL(String(u || HOME).replace(/^\\/assistant(?=[#?]|$)/, '/app'), self.location.origin)"],
      ["url.pathname !== '/assistant'", "url.pathname !== '/app'"],
      ["new URL(w.url).pathname === '/assistant'", "new URL(w.url).pathname === '/app'"],
      ["String(d.title || 'Korvo').slice(0, 60)", "String(d.title || 'Hola').replace(/\\bKorvo\\b/g, 'Hola').slice(0, 60)"],
      ["String(d.body || 'New message in Korvo').slice(0, 160)", "String(d.body || 'New message in Hola').replace(/\\bKorvo\\b/g, 'Hola').slice(0, 160)"],
      ["icon: '/icons/korvo-192.png'", "icon: '/icons/hola-192.png'"],
      ["badge: '/icons/korvo-badge-96.png'", "badge: '/icons/hola-badge-96.png'"],
      ["String(d.tag || 'korvo')", "String(d.tag || 'hola')"],
    ],
  },
  {
    from: 'public/css/assistant.css', to: 'public/css/app-base.css', js: false, brand: false,
    what: 'korvo.ai’s inbox stylesheet: the layout every screen keeps (public/css/app.css gives it Hola’s look)',
    edits: [
      ["@font-face { font-family: 'Instrument Serif'; src: url('/fonts/instrument-serif-latin-400-normal.woff2') format('woff2'); font-weight: 400; font-style: normal; font-display: swap; }\n", ''],
    ],
  },
];

function apply(file, src) {
  let out = src;
  for (const [find, repl, all] of file.edits) {
    const n = out.split(find).length - 1;
    if (!n || (!all && n !== 1)) throw new Error(`${file.from}: expected ${all ? 'at least one' : 'exactly one'} of\n  ${JSON.stringify(find).slice(0, 160)}\nfound ${n}. korvo.ai's file changed here: update this change in scripts/port-app.js.`);
    out = out.split(find).join(repl);
  }
  if (file.brand) out = brand(out);
  // After the words: the prelude's own pattern for "Korvo" must stay as written.
  return out.split('/*@HOLA_PRELUDE@*/\n').join(PRELUDE);
}

function port(korvoDir, { write = true } = {}) {
  let commit = '';
  try { commit = execFileSync('git', ['-C', korvoDir, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(); } catch (_) { commit = 'unknown'; }
  const outs = FILES.map((f) => {
    const src = fs.readFileSync(path.join(korvoDir, f.from), 'utf8');
    const body = apply(f, src);
    const head = f.js
      ? `/* GENERATED by scripts/port-app.js from korvo-website-2 ${f.from} (commit ${commit}): ${f.what}.\n   Don't edit this file: change korvo.ai's, or the port script, and run it again. */\n`
      : `/* GENERATED by scripts/port-app.js from korvo-website-2 ${f.from} (commit ${commit}): ${f.what}. Don't edit. */\n`;
    return { to: f.to, text: head + body };
  });
  if (write) outs.forEach((o) => fs.writeFileSync(path.join(ROOT, o.to), o.text));
  return { commit, files: outs.map((o) => o.to) };
}

if (require.main === module) {
  const dir = process.argv[2];
  if (!dir || !fs.existsSync(path.join(dir, 'public/js/assistant.js'))) {
    console.error('Usage: node scripts/port-app.js <path to korvo-website-2>');
    process.exit(2);
  }
  try {
    const r = port(path.resolve(dir));
    console.log(`Ported from korvo-website-2 ${r.commit}:\n  ${r.files.join('\n  ')}`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

module.exports = { port, brand, FILES };
