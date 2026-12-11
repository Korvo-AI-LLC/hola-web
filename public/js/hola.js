/*
 * Hola (the home page, src/page.js): the page's few interactions. The mobile menu; the hero phone's video, its pause
 * and its sound (muted until someone presses the button); the moving strip's pause; and the
 * showcase, whose steps switch the phone's scene and move on by themselves until someone pauses, hovers, focuses or
 * picks one. Under reduced motion nothing moves by itself. Every scene's words are in the page for screen readers.
 */
(function () {
  'use strict';
  var doc = document;
  doc.documentElement.classList.remove('ho-nojs');
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var $ = function (sel, root) { return (root || doc).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); };
  function setLabel(el, text) { if (el) el.textContent = text; }

  /* ── the mobile menu ── */
  var burger = $('[data-hola-burger]');
  var menu = $('[data-hola-menu]');
  if (burger && menu) {
    var open = function (on, focusBack) {
      burger.setAttribute('aria-expanded', on ? 'true' : 'false');
      menu.hidden = !on;
      setLabel($('[data-hola-burger-label]'), on ? 'Close menu' : 'Open menu');
      if (on) { var first = $('a', menu); if (first) first.focus(); }
      else if (focusBack) burger.focus();
    };
    burger.addEventListener('click', function () { open(menu.hidden); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) open(false); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) open(false, true); });
    doc.addEventListener('click', function (e) { if (!menu.hidden && !e.target.closest('.ho-menu')) open(false); });
    window.addEventListener('resize', function () { if (!menu.hidden && window.innerWidth >= 1024) open(false); });
  }

  /* ── the hero phone's video (public/media/hero.*, made from video/scene.html) ──
     Muted, looping, playing only while it's on screen and the tab is visible. Under reduced motion it waits on its
     poster until someone presses play. The sound button is the real greeting: it unmutes and jumps to where Hola picks
     up, so the voice is heard at once. */
  var video = $('[data-hola-video]');
  var vPause = $('[data-hola-video-pause]');
  var vSound = $('[data-hola-video-sound]');
  var GREETING_AT = 3.7; // a moment before the greeting starts in the video (AUDIO_AT in video/scene.html)
  var heroStopped = reduce.matches; // the visitor's choice (or reduced motion): stays until they press play
  var heroInView = true;
  function heroShown() {
    if (vPause) {
      vPause.setAttribute('aria-pressed', heroStopped ? 'true' : 'false');
      setLabel($('[data-hola-pause-label]', vPause), heroStopped ? 'Play the example video' : 'Pause the example video');
    }
    if (vSound && video) {
      vSound.setAttribute('aria-pressed', video.muted ? 'false' : 'true');
      setLabel($('[data-hola-sound-label]', vSound), video.muted ? 'Turn the sound on to hear the real greeting' : 'Turn the sound off');
    }
  }
  function heroRun() {
    if (!video) return;
    if (heroStopped || doc.hidden || !heroInView) { if (!video.paused) video.pause(); return; }
    var p = video.play();
    if (p && p.catch) p.catch(function () { heroStopped = true; heroShown(); });
  }
  if (video) {
    video.addEventListener('play', heroShown);
    video.addEventListener('pause', heroShown);
    if (vPause) vPause.addEventListener('click', function () { heroStopped = !heroStopped; heroShown(); heroRun(); });
    if (vSound) {
      vSound.addEventListener('click', function () {
        video.muted = !video.muted;
        if (!video.muted) {
          try { video.currentTime = GREETING_AT; } catch (_) { /* not loaded yet: it plays from where it is */ }
          heroStopped = false;
        }
        heroShown();
        heroRun();
      });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { heroInView = es[0].isIntersecting; heroRun(); }, { threshold: 0.2 }).observe(video);
    }
    heroShown();
    heroRun();
  }

  /* ── the moving strip's pause ── */
  var ticker = $('[data-hola-ticker]');
  var tickPause = $('[data-hola-ticker-pause]');
  if (ticker && tickPause) {
    tickPause.addEventListener('click', function () {
      var on = !ticker.classList.contains('is-paused');
      ticker.classList.toggle('is-paused', on);
      tickPause.setAttribute('aria-pressed', on ? 'true' : 'false');
      setLabel($('[data-hola-ticker-label]', tickPause), on ? 'Play the moving list' : 'Pause the moving list');
    });
  }

  /* ── the showcase ── */
  var show = $('[data-hola-show]');
  if (show) {
    var steps = $$('[data-hola-step]', show);
    var scenes = $$('[data-hola-scene]', show);
    var phone = $('[data-hola-dphone]', show);
    var autoBtn = $('[data-hola-show-pause]', show);
    var ms = parseInt(show.getAttribute('data-step-ms'), 10) || 7000;
    show.style.setProperty('--ho-step-ms', ms + 'ms');
    var at = 0;
    var timer = null;
    var userPaused = reduce.matches;   // the button, or reduced motion
    var holding = false;               // pointer over, or focus inside
    var inView = false;
    var started = 0;
    var left = ms;

    var select = function (i) {
      at = i;
      steps.forEach(function (b, k) {
        var on = k === i;
        b.classList.toggle('is-on', on);
        b.classList.remove('is-timing');
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      scenes.forEach(function (s, k) {
        var on = k === i;
        s.hidden = !on;
        s.classList.toggle('is-on', on);
      });
      if (phone) phone.setAttribute('data-accent', steps[i].getAttribute('data-accent'));
    };
    var stopTimer = function () { clearTimeout(timer); timer = null; };
    var running = function () { return !userPaused && !holding && inView && !doc.hidden; };
    var schedule = function (fresh) {
      stopTimer();
      var b = steps[at];
      show.classList.toggle('is-paused', !running());
      if (!running()) {
        if (started) { left = Math.max(0, left - (Date.now() - started)); started = 0; }
        return;
      }
      if (fresh) {
        left = ms;
        b.classList.remove('is-timing'); void b.offsetWidth; b.classList.add('is-timing');
      } else if (!b.classList.contains('is-timing')) b.classList.add('is-timing');
      started = Date.now();
      timer = setTimeout(function () { started = 0; select((at + 1) % steps.length); schedule(true); }, left);
    };
    var autoShown = function () {
      if (!autoBtn) return;
      autoBtn.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
      setLabel($('[data-hola-show-label]', autoBtn), userPaused ? 'Play the walkthrough' : 'Pause the walkthrough');
    };

    steps.forEach(function (b, i) {
      b.addEventListener('click', function () {
        // Picking a step is a choice: it stays until the visitor moves on or presses play again.
        select(i);
        userPaused = true; autoShown(); started = 0; left = ms; schedule(true);
        if (window.innerWidth < 1024) b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' });
      });
      b.addEventListener('keydown', function (e) {
        var k = e.key;
        if (k !== 'ArrowDown' && k !== 'ArrowUp' && k !== 'ArrowRight' && k !== 'ArrowLeft') return;
        e.preventDefault();
        var n = (i + (k === 'ArrowDown' || k === 'ArrowRight' ? 1 : -1) + steps.length) % steps.length;
        steps[n].focus();
      });
    });
    if (autoBtn) {
      autoBtn.addEventListener('click', function () {
        userPaused = !userPaused; autoShown();
        if (!userPaused) { started = 0; left = ms; schedule(true); } else schedule(false);
      });
    }
    var grid = $('.ho-show__grid', show);
    grid.addEventListener('mouseenter', function () { holding = true; schedule(false); });
    grid.addEventListener('mouseleave', function () { holding = false; schedule(false); });
    grid.addEventListener('focusin', function () { holding = true; schedule(false); });
    grid.addEventListener('focusout', function (e) { if (!grid.contains(e.relatedTarget)) { holding = false; schedule(false); } });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { inView = es[0].isIntersecting; schedule(false); }, { threshold: 0.25 }).observe(show);
    } else { inView = true; }
    var onMotion = function () { if (reduce.matches) { userPaused = true; heroStopped = true; heroShown(); heroRun(); autoShown(); schedule(false); } };
    if (reduce.addEventListener) reduce.addEventListener('change', onMotion);
    doc.addEventListener('visibilitychange', function () { schedule(false); heroRun(); });
    autoShown();
    select(0);
    schedule(true);
  }
})();
