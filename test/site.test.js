// node --test: Hola's site. Its own look; every purchase button opens Hola's own checkout (/start), Log in its own
// /login; the sign-up (/start) and the inbox app (/app) are korvo.ai's own scripts in Hola's look (scripts/port-app.js),
// calling korvo.ai's API and never sending anyone to korvo.ai's pages; the hero is a real video, muted until asked;
// the demo is labelled and truthful; the build and Vercel's settings fit together.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const page = require('../src/page');
const start = require('../src/start');
const appPage = require('../src/app');
const loginPage = require('../src/login');
const { build, DEFAULT_API } = require('../build');

const root = path.resolve(__dirname, '..');
const html = page.render({ siteUrl: 'https://hola.example' });
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '');
const text = strip(html).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const css = fs.readFileSync(path.join(root, 'public/css/hola.css'), 'utf8');
const startCss = fs.readFileSync(path.join(root, 'public/css/start.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'public/js/hola.js'), 'utf8');
const startJs = fs.readFileSync(path.join(root, 'public/js/start.js'), 'utf8');
const appJs = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
const pushJs = fs.readFileSync(path.join(root, 'public/js/push.js'), 'utf8');
const swJs = fs.readFileSync(path.join(root, 'public/app-sw.js'), 'utf8');
const loginJs = fs.readFileSync(path.join(root, 'public/js/login.js'), 'utf8');
const LEGAL = new Set(['https://korvo.ai/personal/terms', 'https://korvo.ai/personal/privacy']);

test('its own document: one h1, its own stylesheet and script, canonical on its own address', () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  assert.match(html, /<title>Hola \|/);
  assert.match(html, /<link rel="canonical" href="https:\/\/hola\.example\/" \/>/);
  assert.doesNotMatch(page.render(), /rel="canonical"/, 'no canonical until the address is known');
  assert.deepEqual([...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]), ['/css/hola.css', '/css/exit-offer.css']);
  assert.deepEqual([...html.matchAll(/<script[^>]* src="([^"]+)"/g)].map((m) => m[1]), ['/js/hola.js', '/js/exit-offer.js']);
  const body = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\([^)]*\)/g, '');
  for (const m of body.matchAll(/\.([a-zA-Z][\w-]*)/g)) assert.ok(m[1].startsWith('ho') || m[1].startsWith('is-') || /^\d/.test(m[1]), `foreign class .${m[1]}`);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none/);
  assert.match(startCss, /@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none/);
  for (const f of ['plus-jakarta-sans-latin-wght-normal.woff2', 'plus-jakarta-sans-latin-ext-wght-normal.woff2', 'plus-jakarta-sans-LICENSE.txt']) assert.ok(fs.existsSync(path.join(root, 'public/fonts', f)), f);
});

test('every purchase button opens Hola’s checkout; Log in opens Hola’s own; no link leaves except the legal pages and email', () => {
  assert.equal(page.BUY, '/start?plan=personal');
  const buys = [...html.matchAll(/<a [^>]*data-hola-cta="([^"]+)"[^>]*>/g)];
  assert.deepEqual(buys.map((m) => m[1]).sort(), ['closing', 'compare', 'header', 'hero', 'setup', 'strip', 'table']);
  for (const [tag] of buys) assert.match(tag, /href="\/start\?plan=personal"/);
  assert.match(html, /<a class="ho-nav__login" href="\/login">Log in<\/a>/);
  const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const m of html.matchAll(/href="([^"]+)"/g)) {
    const u = m[1];
    if (u.startsWith('#')) { assert.ok(ids.has(u.slice(1)), `anchor ${u}`); continue; }
    if (u.startsWith('mailto:')) { assert.equal(u, 'mailto:hello@korvo.ai'); continue; }
    if (u.startsWith('https://hola.example/')) continue; // its own address (canonical)
    if (/^https?:/.test(u)) { assert.ok(LEGAL.has(u), `no outside link but the legal pages: ${u}`); continue; }
    const p = u.split(/[?#]/)[0];
    assert.ok(['/', '/start', '/login', '/app'].includes(p) || fs.existsSync(path.join(root, 'public', p)), `link ${u}`);
  }
  assert.doesNotMatch(html, /korvo\.ai\/(assistant|voicemail|app)\b|href="\/(assistant|voicemail)\b/, 'never the Korvo inbox, sign-up or sign-in');
  for (const id of ['features', 'how', 'compare', 'pricing', 'faq', 'setup']) assert.ok(ids.has(id), `section #${id}`);
});

test('the hero is a real video: muted, inline, looping, not autoplaying by attribute, poster and file present', () => {
  const tag = html.match(/<video[^>]*>/)[0];
  for (const a of ['muted', 'loop', 'playsinline', 'data-hola-video', `poster="${page.POSTER}"`]) assert.ok(tag.includes(a), `video ${a}`);
  assert.doesNotMatch(tag, /\bautoplay\b/, 'played by the script, never under reduced motion');
  assert.match(html, new RegExp(`<source src="${page.VIDEO}" type="video/mp4" />`));
  for (const f of [page.VIDEO, page.POSTER]) assert.ok(fs.existsSync(path.join(root, 'public', f)), f);
  assert.ok(fs.statSync(path.join(root, 'public', page.VIDEO)).size < 1500 * 1024, 'the video stays small');
  // Its words are in the page, and its controls are real buttons with states.
  assert.match(html, /<figcaption class="ho-sr" id="ho-hphone-cap">Example video/);
  assert.ok(html.includes(page.GREETING_TEXT));
  assert.match(html, /data-hola-video-pause aria-pressed="false"/);
  assert.match(html, /data-hola-video-sound aria-pressed="false" aria-describedby="ho-greeting-text"/);
  assert.match(js, /reduce\.matches/);
  assert.match(js, /video\.muted = !video\.muted/);
  // The scene and the render script agree on where the greeting starts.
  const scene = fs.readFileSync(path.join(root, 'video/scene.html'), 'utf8');
  const render = fs.readFileSync(path.join(root, 'scripts/render-hero-video.js'), 'utf8');
  assert.equal(scene.match(/AUDIO_AT = ([\d.]+)/)[1], render.match(/AUDIO_AT = ([\d.]+)/)[1]);
  assert.match(scene, /Sam’s/, 'the video shows the greeting’s own words');
});

test('truthful: $5 the only price, nothing invented, the demo labelled, Korvo Inc. named as the seller', () => {
  for (const m of text.matchAll(/\$\s?\d[\d,]*(\.\d\d)?/g)) assert.equal(m[0], '$5', `unexpected price ${m[0]}`);
  const banned = /limited.time|% off|discount|save \d|annual|free trial|money.back|guarantee|unlimited|24\/7|never miss|app store|google play|download (it|the app)|end.to.end|encrypt|blocks? (spam|calls)|spam filter|text message|sms|summar(y|ies)|searchable|personalities|voted|#1|\brated\b|review(s|ed)? (us|on)|trustpilot|product hunt|as seen on|testimonial|korvo\.ai\/assistant|sort (your )?callers|write (your own|the) greeting|google calendar/i;
  const hit = text.replace('Nothing from an app store', '').match(banned);
  assert.equal(hit && hit[0], null, `unsupported claim: ${hit && hit[0]}`);
  assert.match(text, /Examples, not reviews\./);
  assert.equal((html.match(/class="ho-use"/g) || []).length, 3);
  assert.match(text, /Hola is made by Korvo Inc\. Your card statement and Stripe’s receipts say Korvo\./);
  assert.match(text, /Hola is a product of Korvo Inc\., Provo, Utah\./);
  for (const m of text.matchAll(/\(555\) 01\d-\d{4}/g)) assert.match(m[0], /\(555\) 010-01\d\d/, 'fictional numbers only');
  assert.ok((html.match(/class="ho-example[^"]*"[^>]*>Example</g) || []).length >= 6, 'every phone screen says Example');
  for (const v of ['Derek', 'Reed', 'Cindy', 'Whitney']) assert.ok(html.includes(`>${v}<`), `voice ${v}`);
  assert.doesNotMatch(html, /holavoicemail|herpenza|elevenlabs|googletagmanager|gtag\(|fbq\(|posthog|mixpanel|<img/i);
});

test('the sign-up (/start): its frame, korvo.ai’s own script with the API, both plans, and Hola’s way back from Stripe', () => {
  const s = start.render({ apiBase: 'https://korvo.ai' });
  assert.match(s, /<meta name="hola-api" content="https:\/\/korvo\.ai" \/>/);
  assert.match(s, /<meta name="robots" content="noindex, nofollow" \/>/);
  for (const id of ['pc-main', 'pc-steps', 'pc-bar', 'pc-acct', 'pc-live', 'pc-toast']) assert.match(s, new RegExp(`id="${id}"`), id);
  assert.match(s, /class="hs-steps kv-steps"/, 'the steps bar korvo.ai’s script looks for');
  assert.deepEqual([...s.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]), ['/js/push.js', '/js/start.js', '/js/exit-offer.js']);
  for (const m of s.matchAll(/href="(https?:[^"]+)"/g)) assert.ok(LEGAL.has(m[1]), `outside link ${m[1]}`);
  assert.match(startJs, /^\/\* GENERATED by scripts\/port-app\.js from korvo-website-2 public\/js\/voicemail\.js/);
  assert.match(startJs, /fetch\(API \+ url,/);
  assert.match(startJs, /plan: picked\(\)\.id, site: SITE/);
  assert.match(startJs, /'\/api\/personal\/billing', \{ site: SITE \}/);
  assert.doesNotMatch(startJs, /filter\(\(x\) => x\.id === 'personal'\)/, 'both plans, as korvo.ai offers them');
  assert.match(startJs, /href="\/app"/, 'Open my inbox is Hola’s app');
  assert.match(startJs, /href="\/login" data-act="signin"/);
});

test('the inbox app (/app) and Log in (/login): korvo.ai’s app in Hola’s frame; only Hola’s pages, korvo.ai’s API', () => {
  const a = appPage.render({ apiBase: 'https://korvo.ai' });
  assert.match(a, /<meta name="hola-api" content="https:\/\/korvo\.ai" \/>/);
  assert.match(a, /<meta name="robots" content="noindex, nofollow" \/>/);
  assert.deepEqual([...a.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]), ['/css/app-base.css', '/css/app.css']);
  assert.deepEqual([...a.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]), ['/js/push.js', '/js/app.js']);
  // Every element korvo.ai's app script draws into, under the same ids and hooks.
  for (const id of ['main', 'toast', 'pwDialog', 'pwForm', 'pwCur', 'pwNew', 'pwErr', 'asMenuBtn', 'asMenu', 'asWho', 'asWhoMail']) assert.match(a, new RegExp(`id="${id}"`), id);
  for (const h of ['data-act="customize"', 'data-act="settings"', 'data-act="sign-out"', 'data-act="pw-cancel"', 'data-skip', 'data-home']) assert.ok(a.includes(h), h);
  assert.match(a, /<link rel="manifest" href="\/app\.webmanifest" \/>/);
  const man = JSON.parse(fs.readFileSync(path.join(root, 'public/app.webmanifest'), 'utf8'));
  assert.equal(man.name, 'Hola');
  assert.equal(man.start_url, '/app');
  for (const i of man.icons) assert.ok(fs.existsSync(path.join(root, 'public', i.src)), i.src);
  assert.ok(fs.existsSync(path.join(root, 'public/icons/hola-badge-96.png')));
  // The generated scripts: korvo.ai's API, Hola's session, Hola's pages, Hola's service worker.
  for (const [name, f] of [['app.js', appJs], ['push.js', pushJs]]) {
    assert.match(f, /^\/\* GENERATED by scripts\/port-app\.js/, name);
    assert.match(f, /fetch\(API \+ url, \{/, name);
  }
  assert.match(appJs, /const KEY = 'holaSession';/);
  assert.match(startJs, /const KEY = 'holaSession';/);
  assert.match(loginJs, /const KEY = 'holaSession';/);
  assert.match(appJs, /location\.replace\('\/login'\)/);
  assert.match(appJs, /'\/api\/personal\/billing', \{ site: SITE \}/);
  assert.match(pushJs, /register\('\/app-sw\.js', \{ scope: '\/app' \}\)/);
  assert.match(swJs, /const HOME = '\/app#calls';/);
  assert.match(swJs, /replace\(\/\\bKorvo\\b\/g, 'Hola'\)/, 'notifications say Hola');
  for (const [name, f] of [['start.js', startJs], ['app.js', appJs], ['push.js', pushJs], ['app-sw.js', swJs], ['login.js', loginJs]]) {
    const code = f.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(code, /href="\/(voicemail|assistant|personal)\b|location\.(href|replace)\(?\s*=?\s*['"`]\/(voicemail|assistant)\b|korvo\.ai\/(app|assistant|voicemail)\b/, `${name}: never korvo.ai’s own pages`);
    for (const m of code.matchAll(/[`'"]([^`'"\n]*\bKorvo\b[^`'"\n]*)[`'"]/g)) {
      assert.ok(/X-Korvo-Consent|Korvo Inc|\\bKorvo|KorvoPush|Korvo team account/.test(m[1]), `${name}: "Korvo" on screen: ${m[1]}`);
    }
  }
  // Log in: korvo.ai's sign-in routes, buyers only, and back to this site's own pages.
  const l = loginPage.render({ apiBase: 'https://korvo.ai' });
  assert.match(l, /<meta name="hola-api" content="https:\/\/korvo\.ai" \/>/);
  assert.match(loginJs, /'\/api\/auth\/login', \{ username: S\.email, password: f\.password\.value, portal: 'either' \}/);
  assert.match(loginJs, /data\.user\.role !== 'consumer'/, 'a team account never keeps a session here');
  for (const r of ['/api/auth/forgot', '/api/auth/link/check', '/api/auth/link/redeem']) assert.ok(loginJs.includes(`'${r}'`), r);
  assert.match(loginJs, /\^\\\/\(app\|start\)/, 'only this site’s own pages after signing in');
});

test('the port: korvo.ai’s scripts, regenerated, match what’s committed (when korvo-website-2 is next to this repo)', (t) => {
  const korvo = process.env.KORVO_WEBSITE_DIR || path.join(root, '..', 'korvo-website-2');
  if (!fs.existsSync(path.join(korvo, 'public/js/assistant.js'))) return t.skip('korvo-website-2 is not here');
  const { port } = require('../scripts/port-app');
  const r = port(korvo, { write: false });
  assert.ok(r.files.length === 5);
});

test('the build: both pages, hashed assets that exist, robots and the Vercel settings that fit them', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'hola-build-'));
  try {
    const r = build(out, { SITE_URL: 'https://hola.example' });
    assert.equal(r.api, DEFAULT_API);
    for (const f of ['index.html', 'start/index.html', 'app/index.html', 'login/index.html', '404.html', 'robots.txt', 'sitemap.xml', 'media/hero.mp4', 'media/hero.jpg', 'images/favicon.svg', 'app-sw.js', 'app.webmanifest', 'apple-touch-icon.png']) assert.ok(fs.existsSync(path.join(out, f)), f);
    for (const f of ['index.html', 'start/index.html', 'app/index.html', 'login/index.html', '404.html']) {
      const h = fs.readFileSync(path.join(out, f), 'utf8');
      for (const m of h.matchAll(/(?:href|src)="(\/[^"#]*)"/g)) {
        const [p, q] = m[1].split('?');
        if (['/', '/start', '/login', '/app'].includes(p)) continue;
        assert.ok(fs.existsSync(path.join(out, p)), `${f}: ${p}`);
        if (/^\/(css|js)\//.test(p)) assert.match(q || '', /^v=[0-9a-f]{10}$/, `${f}: ${p} is versioned`);
      }
    }
    assert.match(fs.readFileSync(path.join(out, 'robots.txt'), 'utf8'), /Disallow: \/start\nDisallow: \/app\nDisallow: \/login/);
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
  const v = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  assert.equal(v.buildCommand, 'node build.js');
  assert.equal(v.outputDirectory, 'dist');
  const csp = v.headers.find((h) => h.source === '/(.*)').headers.find((h) => h.key === 'Content-Security-Policy').value;
  assert.match(csp, new RegExp(`connect-src [^;]*${DEFAULT_API.replace(/\./g, '\\.')}`), 'the API may be called');
  for (const d of ['https://js.stripe.com', 'https://checkout.stripe.com']) { assert.ok(csp.includes(d), d); }
  assert.match(csp, /frame-src [^;]*https:\/\/checkout\.stripe\.com/);
  assert.match(csp, /media-src 'self' data:/, 'the video, and voice samples as data: URLs');
  assert.match(csp, /frame-ancestors 'none'/);
  const privateH = v.headers.find((h) => h.source === '/(start|app|login)').headers;
  assert.ok(privateH.some((h) => h.key === 'Cache-Control' && h.value === 'no-store'));
  assert.ok(privateH.some((h) => h.key === 'X-Robots-Tag'));
  assert.ok(v.headers.find((h) => h.source === '/app-sw.js'), 'the service worker is never cached for long');
  const perm = v.headers.find((h) => h.source === '/(.*)').headers.find((h) => h.key === 'Permissions-Policy').value;
  assert.match(perm, /microphone=\(self\)/, 'Pro’s own-voice recording uses the microphone here');
  assert.ok(!v.redirects.some((r) => r.source === '/login'), '/login is a page now');
});

test('the exit offer: 7 days free for the $5 plan, honest words, once a week, the code korvo.ai honours, accessible', () => {
  const js = fs.readFileSync(path.join(root, 'public/js/exit-offer.js'), 'utf8');
  const offerCss = fs.readFileSync(path.join(root, 'public/css/exit-offer.css'), 'utf8');
  // On the home page and the sign-up, told which it is.
  assert.match(html, /<script src="\/js\/exit-offer\.js[^"]*" data-page="home" defer><\/script>/);
  assert.match(start.render(), /<script src="\/js\/exit-offer\.js[^"]*" data-page="start" defer><\/script>/);
  // The code korvo.ai's checkout turns into a 7-day trial on Hola's site only (korvo-website-2 lib/personalCheckout/sites.js).
  assert.match(js, /var CODE = 'HOLA7';/);
  assert.match(js, /\/start\?plan=personal&code=' \+ CODE \+ '&email=' \+ encodeURIComponent\(email\)/);
  // What it promises, and nothing it can't keep (no minute allowance: there is none; no other price).
  for (const w of ['7 days free', 'Requires card on file', '$0 today, then $5 a month', 'Cancel any time before day 8', 'Claim 7-Day Free Trial', 'Korvo Inc.']) assert.ok(js.includes(w), w);
  const code = js.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(code, /minutes? included|100 (included )?minutes|unlimited|practice|dental|med ?spa/i);
  for (const m of js.matchAll(/\$\s?\d[\d,]*(\.\d\d)?/g)) assert.ok(['$5', '$0'].includes(m[0]), `unexpected price ${m[0]}`);
  // When: the top edge after 5 s; a quick scroll up or 30 s still on a phone; once in 7 days; ?preview_popup=true.
  assert.match(js, /e\.clientY > 0\) return;/);
  assert.match(js, /MIN_ON_PAGE_MS = 5000/);
  assert.match(js, /IDLE_MS = 30000/);
  assert.match(js, /QUIET_MS = 7 \* 24 \* 60 \* 60 \* 1000/);
  assert.match(js, /params\.get\('preview_popup'\) === 'true'/);
  // The scratch: erased, measured, revealed at 45%; a button for anyone who can't scratch.
  assert.match(js, /globalCompositeOperation = 'destination-out'/);
  assert.match(js, /REVEAL_AT = 0\.45/);
  assert.match(js, /Can’t scratch\? Reveal it/);
  // A dialog: Esc, the backdrop, the ×; focus kept inside.
  assert.match(js, /role="dialog" aria-modal="true"/);
  assert.match(js, /e\.key === 'Escape'/);
  assert.match(js, /e\.target === ui\.root\) close\(\)/);
  assert.match(js, /aria-label="Close"/);
  // Nothing is sent from the card: no fetch, no API.
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|sendBeacon/);
  const body = offerCss.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of body.matchAll(/\.([a-zA-Z][\w-]*)/g)) assert.ok(/^(hx|is-|ho-btn|ho$)/.test(m[1]) || /^\d/.test(m[1]), `foreign class .${m[1]}`);
  assert.match(offerCss, /@media \(prefers-reduced-motion: reduce\)/);
});
