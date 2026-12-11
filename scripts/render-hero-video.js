#!/usr/bin/env node
'use strict';
/**
 * Renders the hero phone's video from video/scene.html: every frame drawn by window.frame(t) and screenshotted by
 * Playwright's Chromium, then ffmpeg makes
 *   public/media/hero.mp4    H.264 + AAC (every browser)
 *   public/media/hero.jpg    the poster (the incoming call), shown before it plays and under reduced motion
 * with the real greeting recording (video/greeting.mp3) starting at AUDIO_AT seconds, under its words on screen.
 *
 *   npm run video            (needs Playwright with Chromium, and ffmpeg)
 *
 * Run it after any change to video/scene.html; commit the two files it writes. (A VP9 WebM came out larger than the
 * H.264 file for this flat, simple picture, so there's only the MP4.)
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const FPS = 30;
const SCALE = 2; // 300 × 650 CSS pixels → 600 × 1300
const AUDIO_AT = 4.0; // keep in step with AUDIO_AT in video/scene.html
const POSTER_AT = 1.6;
const OUT = path.join(ROOT, 'public', 'media');

async function main() {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (_) {
    console.error('Playwright is needed: npm i -D playwright (or set NODE_PATH to a global install).');
    process.exit(1);
  }
  const frames = fs.mkdtempSync(path.join(os.tmpdir(), 'hola-frames-'));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 300, height: 650 }, deviceScaleFactor: SCALE });
  await page.goto('file://' + path.join(ROOT, 'video', 'scene.html'));
  await page.evaluate(() => document.fonts.ready);
  const duration = await page.evaluate(() => window.DURATION);
  const total = Math.round(duration * FPS);
  for (let i = 0; i < total; i += 1) {
    await page.evaluate((t) => window.frame(t), i / FPS);
    await page.screenshot({ path: path.join(frames, `f_${String(i).padStart(4, '0')}.png`) });
    if (i % 60 === 0) process.stdout.write(`frame ${i}/${total}\n`);
  }
  await page.evaluate((t) => window.frame(t), POSTER_AT);
  const posterPng = path.join(frames, 'poster.png');
  await page.screenshot({ path: posterPng });
  await browser.close();

  fs.mkdirSync(OUT, { recursive: true });
  const input = ['-y', '-v', 'error', '-framerate', String(FPS), '-i', path.join(frames, 'f_%04d.png'), '-i', path.join(ROOT, 'video', 'greeting.mp3')];
  const audio = ['-filter_complex', `[1:a]adelay=delays=${Math.round(AUDIO_AT * 1000)}:all=1,apad[a]`, '-map', '0:v', '-map', '[a]', '-t', String(duration)];
  execFileSync('ffmpeg', [...input, ...audio, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-preset', 'slow', '-crf', '24',
    '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '96k', '-ac', '1', path.join(OUT, 'hero.mp4')], { stdio: 'inherit' });
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', posterPng, '-q:v', '4', path.join(OUT, 'hero.jpg')], { stdio: 'inherit' });
  fs.rmSync(frames, { recursive: true, force: true });
  for (const f of ['hero.mp4', 'hero.jpg']) console.log(`${f}: ${Math.round(fs.statSync(path.join(OUT, f)).size / 1024)} KB`);
}

main().catch((err) => { console.error(err); process.exit(1); });
