#!/usr/bin/env node
'use strict';
/**
 * Builds the site into dist/ (Vercel runs this: vercel.json buildCommand; outputDirectory dist).
 *   dist/index.html          the home page (src/page.js)
 *   dist/start/index.html    sign-up, checkout and phone setup (src/start.js; public/js/start.js, generated from korvo.ai's)
 *   dist/app/index.html      the inbox app (src/app.js; public/js/app.js, generated from korvo.ai's: scripts/port-app.js)
 *   dist/login/index.html    Log in, Forgot your password, the emailed password link (src/login.js; public/js/login.js)
 *   dist/404.html, robots.txt, sitemap.xml (when the address is known), and everything in public/ as it is.
 * Each /css and /js link gets ?v=<hash of the file>, so a new version is fetched the moment it's deployed.
 *
 * Settings (environment variables, all optional):
 *   SITE_URL   the site's own address, e.g. https://hola.example (canonical link, share card, sitemap). On Vercel it
 *              defaults to the project's production address.
 *   HOLA_API   the service's API, default https://korvo.ai (Korvo Inc. runs accounts, payment and the phone lines).
 *              If it ever changes, change connect-src in vercel.json's Content-Security-Policy too.
 *
 *   node build.js [outDir]
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const DEFAULT_API = 'https://korvo.ai';

function siteUrl(env = process.env) {
  const raw = env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : '');
  try { const u = new URL(raw); return u.protocol === 'https:' || u.hostname === 'localhost' ? u.origin : ''; } catch (_) { return ''; }
}

function apiBase(env = process.env) {
  try { const u = new URL(env.HOLA_API || DEFAULT_API); return u.origin; } catch (_) { return DEFAULT_API; }
}

/* ?v=<hash> on every local stylesheet and script, from the file in public/. */
function finish(html, publicDir) {
  return html.replace(/(href|src)="(\/(?:css|js)\/[^"?]+)"/g, (m, attr, url) => {
    const file = path.join(publicDir, url);
    if (!fs.existsSync(file)) throw new Error(`build: ${url} is linked but not in public/`);
    const v = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 10);
    return `${attr}="${url}?v=${v}"`;
  });
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name);
    const b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b); else fs.copyFileSync(a, b);
  }
}

function notFound() {
  const { mark } = require('./src/icons');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Not found | Hola</title><meta name="robots" content="noindex" /><link rel="icon" href="/images/favicon.svg" type="image/svg+xml" />
<link rel="stylesheet" href="/css/hola.css" /></head>
<body class="ho"><main class="ho-sec ho-dots" style="min-height:100vh;display:grid;place-items:center;text-align:center;padding:24px">
<div><a class="ho-logo" href="/" aria-label="Hola, home">${mark(48)}</a>
<h1 class="ho-h2" style="margin-top:24px">This page let it ring.</h1>
<p class="ho-sub">Nothing’s here. <a href="/">Go to the home page</a>.</p></div></main></body></html>`;
}

function build(outDir = path.join(ROOT, 'dist'), env = process.env) {
  // Fresh requires, so a watcher or a test gets the current source.
  for (const k of Object.keys(require.cache)) if (k.startsWith(path.join(ROOT, 'src'))) delete require.cache[k];
  const page = require('./src/page');
  const start = require('./src/start');
  const publicDir = path.join(ROOT, 'public');
  const site = siteUrl(env);
  const api = apiBase(env);
  fs.rmSync(outDir, { recursive: true, force: true });
  copyDir(publicDir, outDir);
  fs.writeFileSync(path.join(outDir, 'index.html'), finish(page.render({ siteUrl: site }), publicDir));
  fs.mkdirSync(path.join(outDir, 'start'), { recursive: true });
  fs.writeFileSync(path.join(outDir, 'start', 'index.html'), finish(start.render({ apiBase: api }), publicDir));
  for (const name of ['app', 'login']) {
    fs.mkdirSync(path.join(outDir, name), { recursive: true });
    fs.writeFileSync(path.join(outDir, name, 'index.html'), finish(require(`./src/${name}`).render({ apiBase: api }), publicDir));
  }
  fs.writeFileSync(path.join(outDir, '404.html'), finish(notFound(), publicDir));
  fs.writeFileSync(path.join(outDir, 'robots.txt'), `User-agent: *\nDisallow: /start\nDisallow: /app\nDisallow: /login\n${site ? `Sitemap: ${site}/sitemap.xml\n` : ''}`);
  if (site) {
    fs.writeFileSync(path.join(outDir, 'sitemap.xml'),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site}/</loc></url></urlset>\n`);
  }
  return { outDir, site, api };
}

module.exports = { build, finish, siteUrl, apiBase, DEFAULT_API };

if (require.main === module) {
  const r = build(process.argv[2] ? path.resolve(process.argv[2]) : undefined);
  console.log(`built ${path.relative(ROOT, r.outDir) || r.outDir} (site ${r.site || 'address not set'}, API ${r.api})`);
}
