/*
 * Hola's exit-intent offer: a scratch card that reveals 7 days free (owner, Dec 11 2026: the "Practice Pilot Pass" brief,
 * "but only for the hola site"). Hand-written, no dependencies; loaded on the home page and on /start (src/page.js,
 * src/start.js) with data-page="home" or "start".
 *
 * When it opens:
 *   - a computer: the pointer leaves through the top of the window, after at least 5 seconds on the page;
 *   - a phone: a quick scroll back up after reading down the page, or 30 seconds without a touch or a scroll;
 *   - at most once every 7 days per browser (localStorage holaExitOffer: closed or claimed, and when);
 *   - on /start only while they're still on the first step or the payment step, and never once a trial is applied;
 *   - ?preview_popup=true opens it at once, whatever was stored (for trying it out).
 * Closed by Esc, the backdrop or the × (focus is kept inside while open, and returned after).
 *
 * The card: a <canvas> foil over the reward, scratched away with a mouse, a finger or a pen (pointer events, touch events
 * as a fallback); every few strokes the share of clear pixels is measured, and at 45% the rest fades away. A keyboard or
 * screen-reader user gets a "Reveal it" button instead of scratching.
 *
 * Claiming: their email, then the code HOLA7 (copy button) and "Start my free week", which opens
 * /start?plan=personal&code=HOLA7&email=…: korvo.ai's sign-up honours HOLA7 only on Hola's checkout, as a 7-day free trial
 * of the $5 plan with a card on file (korvo-website-2 lib/personalCheckout/sites.js; Terms §7). Nothing is sent anywhere
 * from this card: the email only fills in the sign-up's first step.
 */
(function () {
  'use strict';
  var STORE = 'holaExitOffer';
  var QUIET_MS = 7 * 24 * 60 * 60 * 1000;
  var CODE = 'HOLA7';
  var MIN_ON_PAGE_MS = 5000;
  var IDLE_MS = 30000;
  var REVEAL_AT = 0.45;
  var EMAIL_OK = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;

  var script = document.currentScript;
  var page = (script && script.getAttribute('data-page')) || 'home';
  var params = new URLSearchParams(location.search);
  var preview = params.get('preview_popup') === 'true';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touchFirst = window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches;

  function readState() {
    try { return JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (_) { return null; }
  }
  function writeState(state) {
    try { localStorage.setItem(STORE, JSON.stringify({ state: state, at: Date.now() })); } catch (_) { /* private mode: it just shows again */ }
  }
  function quietNow() {
    var s = readState();
    return !!(s && typeof s.at === 'number' && Date.now() - s.at < QUIET_MS);
  }

  /* On /start: only before they've paid (the first step or the payment step), and not once the trial shows. */
  function eligible() {
    if (page !== 'start') return true;
    var main = document.getElementById('pc-main');
    if (!main || !main.querySelector('#pc-email, #pc-order')) return false;
    var order = main.querySelector('#pc-order');
    return !(order && /days free/i.test(order.textContent || ''));
  }

  var startedAt = Date.now();
  var opened = false;
  var ui = null;

  function trigger() {
    if (opened || (!preview && quietNow()) || !eligible()) return;
    open();
  }

  /* ───────── the triggers ───────── */
  function armDesktop() {
    document.addEventListener('mouseout', function (e) {
      if (e.relatedTarget || e.toElement) return; // still inside the page
      if (e.clientY > 0) return;                   // left by a side or the bottom: not heading for the tabs or the bar
      if (Date.now() - startedAt < MIN_ON_PAGE_MS) return;
      trigger();
    });
  }
  function armTouch() {
    var deepest = 0;
    var last = { y: window.scrollY, t: Date.now() };
    var idle = null;
    function resetIdle() { clearTimeout(idle); idle = setTimeout(trigger, IDLE_MS); }
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      var t = Date.now();
      deepest = Math.max(deepest, y);
      // A fast flick back up (about a screen's worth of reading done first): heading for the address bar or away.
      var up = last.y - y;
      var dt = t - last.t;
      if (up > 0 && dt > 0 && up / dt > 1.2 && up > 120 && deepest > 600 && t - startedAt > MIN_ON_PAGE_MS) trigger();
      if (dt > 120) last = { y: y, t: t };
      resetIdle();
    }, { passive: true });
    ['touchstart', 'keydown', 'pointerdown'].forEach(function (ev) { window.addEventListener(ev, resetIdle, { passive: true }); });
    resetIdle();
  }

  /* ───────── the dialog ───────── */
  var X = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  var COPY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/></svg>';

  function build() {
    var root = document.createElement('div');
    root.className = 'hx-backdrop';
    root.setAttribute('data-hx', '');
    root.innerHTML =
      '<div class="hx" role="dialog" aria-modal="true" aria-labelledby="hx-title" aria-describedby="hx-sub" tabindex="-1">' +
        '<button type="button" class="hx-close" data-hx-close aria-label="Close">' + X + '</button>' +
        '<p class="hx-badge">Free trial pass</p>' +
        '<h2 class="hx-title" id="hx-title">Before you go—unlock a risk-free test drive.</h2>' +
        '<p class="hx-sub" id="hx-sub">Scratch below to reveal a perk for your missed calls.</p>' +
        '<div class="hx-card" data-hx-card>' +
          '<div class="hx-reward" data-hx-reward aria-hidden="true">' +
            '<p class="hx-reward__big">7 days free</p>' +
            '<p class="hx-reward__sub">The full Hola assistant <span aria-hidden="true">•</span> Keep your number</p>' +
            '<p class="hx-reward__fine">Requires card on file <span aria-hidden="true">•</span> $0 today, then $5 a month <span aria-hidden="true">•</span> Cancel any time before day 8</p>' +
          '</div>' +
          '<canvas class="hx-foil" data-hx-foil aria-hidden="true"></canvas>' +
          '<div class="hx-confetti" data-hx-confetti aria-hidden="true"></div>' +
        '</div>' +
        '<p class="hx-alt" data-hx-alt><button type="button" class="hx-link" data-hx-reveal>Can’t scratch? Reveal it</button></p>' +
        '<form class="hx-claim" data-hx-claim novalidate hidden>' +
          '<label class="hx-label" for="hx-email">Email</label>' +
          '<input class="hx-input" id="hx-email" name="email" type="email" autocomplete="email" inputmode="email" maxlength="100" required placeholder="you@example.com" />' +
          '<p class="hx-err" id="hx-err" role="alert" hidden></p>' +
          '<button type="submit" class="ho-btn ho-btn--black hx-cta">Claim 7-Day Free Trial</button>' +
          '<p class="hx-small">You’ll finish on the next page: name, phone company, card. $0 today.</p>' +
        '</form>' +
        '<div class="hx-done" data-hx-done hidden>' +
          '<p class="hx-label">Your code</p>' +
          '<div class="hx-code"><span class="hx-code__text" data-hx-code>' + CODE + '</span>' +
            '<button type="button" class="hx-copy" data-hx-copy aria-label="Copy the code ' + CODE + '">' + COPY + '<span data-hx-copy-label>Copy</span></button></div>' +
          '<a class="ho-btn ho-btn--black hx-cta" data-hx-go href="/start?plan=personal&amp;code=' + CODE + '">Start my free week</a>' +
          '<p class="hx-small">It’s already applied on the next page. Hola is run by Korvo Inc.; your card statement says Korvo.</p>' +
        '</div>' +
        '<p class="hx-live" role="status" aria-live="polite" data-hx-live></p>' +
      '</div>';
    document.body.appendChild(root);
    return {
      root: root,
      dialog: root.querySelector('.hx'),
      card: root.querySelector('[data-hx-card]'),
      reward: root.querySelector('[data-hx-reward]'),
      foil: root.querySelector('[data-hx-foil]'),
      confetti: root.querySelector('[data-hx-confetti]'),
      alt: root.querySelector('[data-hx-alt]'),
      claim: root.querySelector('[data-hx-claim]'),
      email: root.querySelector('#hx-email'),
      err: root.querySelector('#hx-err'),
      done: root.querySelector('[data-hx-done]'),
      go: root.querySelector('[data-hx-go]'),
      copyLabel: root.querySelector('[data-hx-copy-label]'),
      live: root.querySelector('[data-hx-live]'),
    };
  }

  var lastFocus = null;
  var revealed = false;
  var claimedNow = false;
  var scratch = null;

  function open() {
    opened = true;
    if (!ui) ui = build();
    lastFocus = document.activeElement;
    document.documentElement.classList.add('hx-lock');
    ui.root.classList.add('is-open');
    requestAnimationFrame(function () {
      ui.root.classList.add('is-in');
      scratch = foil(ui.card, ui.foil, reveal);
      ui.dialog.focus();
    });
    ui.root.addEventListener('mousedown', function (e) { if (e.target === ui.root) close(); });
    ui.root.querySelector('[data-hx-close]').addEventListener('click', close);
    ui.root.querySelector('[data-hx-reveal]').addEventListener('click', function () { reveal(); });
    ui.root.querySelector('[data-hx-copy]').addEventListener('click', copyCode);
    ui.claim.addEventListener('submit', claim);
    ui.email.addEventListener('input', function () { ui.err.hidden = true; ui.email.removeAttribute('aria-invalid'); });
    document.addEventListener('keydown', onKey, true);
  }

  function close() {
    if (!ui || !ui.root.classList.contains('is-open')) return;
    if (!claimedNow) writeState('closed');
    ui.root.classList.remove('is-in');
    document.removeEventListener('keydown', onKey, true);
    if (scratch) scratch.stop();
    setTimeout(function () {
      ui.root.classList.remove('is-open');
      document.documentElement.classList.remove('hx-lock');
    }, reduceMotion ? 0 : 220);
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    // Keep Tab inside the dialog.
    var f = Array.prototype.filter.call(ui.dialog.querySelectorAll('button, a[href], input'), function (el) {
      return !el.disabled && el.offsetParent !== null;
    });
    if (!f.length) return;
    var first = f[0];
    var last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === ui.dialog)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function reveal() {
    if (revealed) return;
    revealed = true;
    if (scratch) scratch.stop();
    ui.reward.removeAttribute('aria-hidden');
    ui.card.classList.add('is-revealed');
    ui.alt.hidden = true;
    ui.live.textContent = 'Revealed: 7 days free. Enter your email to claim it.';
    if (!reduceMotion) celebrate(ui.confetti);
    setTimeout(function () {
      ui.claim.hidden = false;
      ui.claim.classList.add('is-in');
      ui.email.focus({ preventScroll: true });
    }, reduceMotion ? 0 : 450);
  }

  function claim(e) {
    e.preventDefault();
    var email = ui.email.value.trim();
    if (!EMAIL_OK.test(email) || email.length > 100) {
      ui.err.textContent = 'Enter the email you use, like you@example.com.';
      ui.err.hidden = false;
      ui.email.setAttribute('aria-invalid', 'true');
      ui.email.setAttribute('aria-describedby', 'hx-err');
      ui.email.focus();
      return;
    }
    claimedNow = true;
    writeState('claimed');
    ui.go.setAttribute('href', '/start?plan=personal&code=' + CODE + '&email=' + encodeURIComponent(email));
    ui.claim.hidden = true;
    ui.done.hidden = false;
    ui.done.classList.add('is-in');
    ui.live.textContent = 'Your code is ' + CODE + '. It’s applied on the next page.';
    ui.go.focus({ preventScroll: true });
  }

  function copyCode() {
    function done(ok) {
      ui.copyLabel.textContent = ok ? 'Copied' : 'Select it';
      ui.live.textContent = ok ? 'Code copied.' : '';
      setTimeout(function () { ui.copyLabel.textContent = 'Copy'; }, 1800);
      if (!ok) {
        var r = document.createRange();
        r.selectNodeContents(ui.root.querySelector('[data-hx-code]'));
        var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(CODE).then(function () { done(true); }, function () { done(false); });
    else done(false);
  }

  /* ───────── the foil ───────── */
  function foil(card, canvas, onDone) {
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0;
    var h = 0;
    var drawing = false;
    var prev = null;
    var strokes = 0;
    var stopped = false;

    function paint() {
      var r = card.getBoundingClientRect();
      w = Math.max(1, Math.round(r.width));
      h = Math.max(1, Math.round(r.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      // Brushed silver with a soft diagonal sheen.
      var g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#c9ced8'); g.addColorStop(0.35, '#eef0f4'); g.addColorStop(0.5, '#ffffff');
      g.addColorStop(0.65, '#e3e6ec'); g.addColorStop(1, '#b8bfcc');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 0.08;
      ctx.strokeStyle = '#3b3f4a';
      ctx.lineWidth = 1;
      for (var y = 2; y < h; y += 3) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5 + Math.sin(y) * 0.6); ctx.stroke(); }
      ctx.globalAlpha = 1;
      // A fine dotted border, then the words.
      ctx.setLineDash([2, 5]);
      ctx.strokeStyle = 'rgba(17, 17, 17, .35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(10.5, 10.5, w - 21, h - 21);
      ctx.setLineDash([]);
      ctx.fillStyle = '#2b2f38';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 ' + (w < 340 ? 15 : 17) + 'px "Plus Jakarta Sans", "Hola Fallback", Arial, sans-serif';
      ctx.fillText('Scratch here to reveal your perk', w / 2, h / 2 - 6);
      ctx.font = '600 12px "Plus Jakarta Sans", "Hola Fallback", Arial, sans-serif';
      ctx.fillStyle = 'rgba(43, 47, 56, .7)';
      ctx.fillText('Drag with your mouse or finger', w / 2, h / 2 + 18);
    }

    function at(e) {
      var r = canvas.getBoundingClientRect();
      var p = e.touches && e.touches[0] ? e.touches[0] : e;
      return { x: p.clientX - r.left, y: p.clientY - r.top };
    }
    function erase(p) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#000'; // fully opaque: destination-out clears by the brush's alpha
      ctx.fillStyle = '#000';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(28, Math.min(44, w / 9));
      ctx.beginPath();
      if (prev) { ctx.moveTo(prev.x, prev.y); ctx.lineTo(p.x, p.y); ctx.stroke(); }
      else { ctx.arc(p.x, p.y, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill(); }
      prev = p;
      if (++strokes % 6 === 0) check();
    }
    function cleared() {
      var data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      var clear = 0;
      var total = 0;
      // Every 8th pixel is plenty to measure, and cheap enough on a phone.
      for (var i = 3; i < data.length; i += 32) { total++; if (data[i] < 32) clear++; }
      return total ? clear / total : 0;
    }
    function check() {
      if (!stopped && cleared() >= REVEAL_AT) onDone();
    }

    function down(e) {
      if (stopped) return;
      drawing = true;
      prev = null;
      if (e.pointerId != null && canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* fine */ } }
      erase(at(e));
      e.preventDefault();
    }
    function move(e) {
      if (!drawing || stopped) return;
      erase(at(e));
      e.preventDefault();
    }
    function up() {
      if (!drawing) return;
      drawing = false;
      prev = null;
      check();
    }

    var listeners = window.PointerEvent
      ? [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['pointerleave', up]]
      : [['mousedown', down], ['mousemove', move], ['mouseup', up], ['mouseleave', up], ['touchstart', down], ['touchmove', move], ['touchend', up], ['touchcancel', up]];
    listeners.forEach(function (l) { canvas.addEventListener(l[0], l[1], { passive: false }); });

    var onResize = function () { if (!stopped) paint(); };
    window.addEventListener('resize', onResize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!stopped && strokes === 0) paint(); });
    paint();

    return {
      stop: function () {
        stopped = true;
        listeners.forEach(function (l) { canvas.removeEventListener(l[0], l[1]); });
        window.removeEventListener('resize', onResize);
      },
    };
  }

  /* A small, quick burst in Hola's colours, then gone. */
  function celebrate(box) {
    var colors = ['#4f46e5', '#ffe66d', '#a0e8af', '#ffadad', '#bee3f8', '#000'];
    var frag = document.createDocumentFragment();
    for (var i = 0; i < 26; i++) {
      var s = document.createElement('span');
      s.className = 'hx-bit';
      var a = (Math.PI * 2 * i) / 26 + (Math.random() - 0.5) * 0.5;
      var d = 70 + Math.random() * 90;
      s.style.setProperty('--dx', Math.round(Math.cos(a) * d) + 'px');
      s.style.setProperty('--dy', Math.round(Math.sin(a) * d * 0.7 - 30) + 'px');
      s.style.setProperty('--rot', Math.round(Math.random() * 540 - 270) + 'deg');
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = Math.round(Math.random() * 80) + 'ms';
      frag.appendChild(s);
    }
    box.appendChild(frag);
    setTimeout(function () { box.textContent = ''; }, 1400);
  }

  function start() {
    if (preview) { setTimeout(function () { if (!opened) open(); }, 300); return; }
    if (quietNow()) return;
    if (touchFirst) armTouch(); else armDesktop();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
