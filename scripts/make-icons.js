#!/usr/bin/env node
'use strict';
/**
 * The app's icons from the Hola mark (src/icons.js), drawn in Chromium (Playwright) and saved as PNGs:
 *   public/apple-touch-icon.png   180, the iPhone Home Screen (iOS rounds the corners itself)
 *   public/icons/hola-192.png     192 and 512, Android and the web app manifest (512 also "maskable": the mark sits
 *   public/icons/hola-512.png     inside the safe circle on yellow)
 *   public/icons/hola-badge-96.png  96, Android's status-bar badge: the handset's outline alone, white on clear
 *
 *   node scripts/make-icons.js
 */
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { mark } = require('../src/icons');

const ROOT = path.join(__dirname, '..');
const OUT = [
  ['public/apple-touch-icon.png', 180, 'full'],
  ['public/icons/hola-192.png', 192, 'full'],
  ['public/icons/hola-512.png', 512, 'full'],
  ['public/icons/hola-badge-96.png', 96, 'badge'],
];

function html(size, kind) {
  if (kind === 'badge') {
    // The handset and its face as one white shape (a badge is drawn from its alpha only).
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="${size}" height="${size}">
      <path d="M8.5 13.5c0-3 4.3-5 9.5-5s9.5 2 9.5 5" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>
      <rect x="6.5" y="12" width="5" height="3.6" rx="1.6" fill="#fff"/><rect x="24.5" y="12" width="5" height="3.6" rx="1.6" fill="#fff"/>
      <path d="M10.5 17.5h15l1.8 9.5a1.5 1.5 0 0 1-1.5 1.8H10.2a1.5 1.5 0 0 1-1.5-1.8z" fill="#fff"/></svg>`;
  }
  // The mark at 70% on Hola yellow, so it sits inside a maskable icon's safe zone and reads on any Home Screen.
  const m = Math.round(size * 0.7);
  return `<div style="width:${size}px;height:${size}px;background:#FFE66D;display:grid;place-items:center">${mark(m)}</div>`;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const [file, size, kind] of OUT) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${html(size, kind)}</body></html>`);
    fs.mkdirSync(path.dirname(path.join(ROOT, file)), { recursive: true });
    await page.screenshot({ path: path.join(ROOT, file), omitBackground: kind === 'badge', clip: { x: 0, y: 0, width: size, height: size } });
    console.log(`${file} ${size}px`);
  }
  await browser.close();
})();
