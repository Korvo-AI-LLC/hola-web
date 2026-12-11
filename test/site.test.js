// node --test: Hola's site. Its own look; every purchase button opens Hola's own checkout (/start); nothing sends a
// visitor to korvo.ai except its legal pages and support email; the hero is a real video, muted until asked, with its
// words in the page; the demo is labelled and truthful; the build and Vercel's settings fit together.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const page = require('../src/page');
const start = require('../src/start');
const { build, DEFAULT_API } = require('../build');

const root = path.resolve(__dirname, '..');
const html = page.render({ siteUrl: 'https://hola.example' });
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '');
const text = strip(html).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const css = fs.readFileSync(path.join(root, 'public/css/hola.css'), 'utf8');
const startCss = fs.readFileSync(path.join(root, 'public/css/start.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'public/js/hola.js'), 'utf8');
const startJs = fs.readFileSync(path.join(root, 'public/js/start.js'), 'utf8');
const LEGAL = new Set(['https://korvo.ai/personal/terms', 'https://korvo.ai/personal/privacy']);

test('its own document: one h1, its own stylesheet and script, canonical on its own address', () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  assert.match(html, /<title>Hola \|/);
  assert.match(html, /<link rel="canonical" href="https:\/\/hola\.example\/" \/>/);
  assert.doesNotMatch(page.render(), /rel="canonical"/, 'no canonical until the address is known');
  assert.deepEqual([...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]), ['/css/hola.css']);
  assert.deepEqual([...html.matchAll(/<script[^>]* src="([^"]+)"/g)].map((m) => m[1]), ['/js/hola.js']);
  const body = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\([^)]*\)/g, '');
  for (const m of body.matchAll(/\.([a-zA-Z][\w-]*)/g)) assert.ok(m[1].startsWith('ho') || m[1].startsWith('is-') || /^\d/.test(m[1]), `foreign class .${m[1]}`);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none/);
  assert.match(startCss, /@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none/);
  for (const f of ['plus-jakarta-sans-latin-wght-normal.woff2', 'plus-jakarta-sans-latin-ext-wght-normal.woff2', 'plus-jakarta-sans-LICENSE.txt']) assert.ok(fs.existsSync(path.join(root, 'public/fonts', f)), f);
});

test('every purchase button opens Hola’s checkout; log in opens it too; no link leaves except the legal pages and email', () => {
  assert.equal(page.BUY, '/start?plan=personal');
  const buys = [...html.matchAll(/<a [^>]*data-hola-cta="([^"]+)"[^>]*>/g)];
  assert.deepEqual(buys.map((m) => m[1]).sort(), ['closing', 'compare', 'header', 'hero', 'setup', 'strip', 'table']);
  for (const [tag] of buys) assert.match(tag, /href="\/start\?plan=personal"/);
  assert.match(html, /<a class="ho-nav__login" href="\/start\?login=1">Log in<\/a>/);
  const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const m of html.matchAll(/href="([^"]+)"/g)) {
    const u = m[1];
    if (u.startsWith('#')) { assert.ok(ids.has(u.slice(1)), `anchor ${u}`); continue; }
    if (u.startsWith('mailto:')) { assert.equal(u, 'mailto:hello@korvo.ai'); continue; }
    if (u.startsWith('https://hola.example/')) continue; // its own address (canonical)
    if (/^https?:/.test(u)) { assert.ok(LEGAL.has(u), `no outside link but the legal pages: ${u}`); continue; }
    const p = u.split(/[?#]/)[0];
    assert.ok(['/', '/start'].includes(p) || fs.existsSync(path.join(root, 'public', p)), `link ${u}`);
  }
  assert.doesNotMatch(html, /korvo\.ai\/(assistant|voicemail|app)\b|href="\/(assistant|voicemail|app)\b/, 'never the Korvo inbox, sign-up or sign-in');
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
  const hit = text.replace('there’s nothing to install from an app store', '').match(banned);
  assert.equal(hit && hit[0], null, `unsupported claim: ${hit && hit[0]}`);
  assert.match(text, /Examples, not reviews\./);
  assert.equal((html.match(/class="ho-use"/g) || []).length, 3);
  assert.match(text, /Hola is made by Korvo Inc\. Your card statement, receipts and emails say Korvo\./);
  assert.match(text, /Hola is a product of Korvo Inc\., Provo, Utah\./);
  for (const m of text.matchAll(/\(555\) 01\d-\d{4}/g)) assert.match(m[0], /\(555\) 010-01\d\d/, 'fictional numbers only');
  assert.ok((html.match(/class="ho-example[^"]*"[^>]*>Example</g) || []).length >= 6, 'every phone screen says Example');
  for (const v of ['Derek', 'Reed', 'Cindy', 'Whitney']) assert.ok(html.includes(`>${v}<`), `voice ${v}`);
  assert.doesNotMatch(html, /holavoicemail|herpenza|elevenlabs|googletagmanager|gtag\(|fbq\(|posthog|mixpanel|<img/i);
});

test('the checkout page: its frame, korvo.ai’s API, the $5 plan only, and Hola’s own way back from Stripe', () => {
  const s = start.render({ apiBase: 'https://korvo.ai' });
  assert.match(s, /<meta name="hola-api" content="https:\/\/korvo\.ai" \/>/);
  assert.match(s, /<meta name="robots" content="noindex, nofollow" \/>/);
  for (const id of ['pc-main', 'pc-steps', 'pc-bar', 'pc-acct', 'pc-live', 'pc-toast']) assert.match(s, new RegExp(`id="${id}"`), id);
  for (const m of s.matchAll(/href="(https?:[^"]+)"/g)) assert.ok(LEGAL.has(m[1]), `outside link ${m[1]}`);
  // Every request goes to the API base; checkout and billing name the site, so Stripe brings buyers back here.
  assert.match(startJs, /fetch\(API \+ url,/);
  assert.match(startJs, /'\/api\/personal\/checkout', checkoutBody/);
  assert.match(startJs, /plan: picked\(\)\.id, site: SITE/);
  assert.match(startJs, /'\/api\/personal\/billing', \{ site: SITE \}/);
  assert.match(startJs, /const SITE = 'hola';/);
  assert.match(startJs, /filter\(\(x\) => x\.id === 'personal'\)/, 'the $5 plan only');
  assert.match(startJs, /'\/api\/auth\/login', \{ username: email, password, portal: 'either' \}/);
  // Nothing sends the visitor to korvo.ai's own pages (the legal pages open in a new tab, as links).
  const visible = startJs.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(visible, /location\.href = ['"`]\/|href="\/(app|assistant|voicemail)|korvo\.ai\/(app|assistant|voicemail)|KorvoPush|korvo-push/);
  for (const m of visible.matchAll(/[`'"]([^`'"]*\bKorvo\b[^`'"]*)[`'"]/g)) {
    assert.match(m[1], /Korvo Personal Assistant|Korvo Inc|\\bKorvo\\b/, `a Korvo word on screen: ${m[1]}`);
  }
});

test('the build: both pages, hashed assets that exist, robots and the Vercel settings that fit them', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'hola-build-'));
  try {
    const r = build(out, { SITE_URL: 'https://hola.example' });
    assert.equal(r.api, DEFAULT_API);
    for (const f of ['index.html', 'start/index.html', '404.html', 'robots.txt', 'sitemap.xml', 'media/hero.mp4', 'media/hero.jpg', 'images/favicon.svg']) assert.ok(fs.existsSync(path.join(out, f)), f);
    for (const f of ['index.html', 'start/index.html', '404.html']) {
      const h = fs.readFileSync(path.join(out, f), 'utf8');
      for (const m of h.matchAll(/(?:href|src)="(\/[^"#]*)"/g)) {
        const [p, q] = m[1].split('?');
        if (p === '/' || p === '/start') continue;
        assert.ok(fs.existsSync(path.join(out, p)), `${f}: ${p}`);
        if (/^\/(css|js)\//.test(p)) assert.match(q || '', /^v=[0-9a-f]{10}$/, `${f}: ${p} is versioned`);
      }
    }
    assert.match(fs.readFileSync(path.join(out, 'robots.txt'), 'utf8'), /Disallow: \/start/);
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
  const startH = v.headers.find((h) => h.source === '/start').headers;
  assert.ok(startH.some((h) => h.key === 'Cache-Control' && h.value === 'no-store'));
});
