/*
 * Hola's checkout and account page (/start; src/start.js draws its frame). The same steps as korvo.ai's own sign-up
 * (About you → Checkout → Your phone), started from a copy of korvo-website-2's public/js/voicemail.js on Dec 10 2026
 * and kept in step with it by hand: the API it calls is korvo.ai's (lib/personalCheckout/routes.js).
 *
 * Hola is a separate site on its own domain. Korvo Inc. runs the service behind it (accounts, payment, the phone
 * lines), so this page calls korvo.ai's /api/personal routes and sign-in straight from the browser: only this site's
 * address may (korvo.ai's HOLA_SITE_URL), and each buyer's own IP meets korvo.ai's limits. Checkout says site 'hola', so
 * Stripe sends buyers back here and the billing portal returns here. Nothing on this page sends anyone to korvo.ai
 * except its legal pages (the Korvo Personal Assistant Terms and Privacy Policy, which apply) and its support email.
 *
 * Differences from korvo.ai's page, on purpose: Hola's words; sign-in here (no /app); the $5 plan only (Korvo Pro's
 * own-voice recording lives in the Korvo app); and once paid, this page is the buyer's account: their phone setup,
 * their voice, a password, billing. Messages reach them by email (korvo.ai's inbox app isn't linked from Hola).
 */
(function () {
  'use strict';
  document.documentElement.classList.remove('ho-nojs');
  // korvo.ai runs the service behind Hola; this page calls its API (build.js writes the address: HOLA_API).
  const API = ((document.querySelector('meta[name="hola-api"]') || {}).content || 'https://korvo.ai').replace(/\/+$/, '');
  const SITE = 'hola';
  const abs = (u) => (/^\//.test(String(u || '')) ? API + u : String(u || ''));
  // Words that come from the server (a carrier's steps, an error) name the service; on this site it's Hola.
  const brand = (t) => String(t == null ? '' : t).replace(/\bKorvo\b/g, 'Hola');
  const KEY = 'holaSession';
  const DRAFT = 'holaDraft';
  // A promotion code from a link (/voicemail?code=…), kept until it's used or refused: applied by the server, so on a
  // phone there's nothing to find or type in Stripe's form.
  const CODE = 'holaCode';
  const PLAN = 'holaPlan';
  const CODE_OK = /^[A-Za-z0-9-]{3,40}$/;
  const $ = (s, r) => (r || document).querySelector(s);
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ESC[c]);
  const keep = {
    get(k) { try { return localStorage.getItem(k) || ''; } catch (_) { return ''; } },
    set(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (_) { /* private mode */ } },
  };
  const main = $('#pc-main');
  const bar = $('#pc-bar');
  const live = $('#pc-live');
  const S = { cfg: null, token: keep.get(KEY), you: null, view: null, screen: 'about', draft: readDraft(), err: '', busy: false,
    poll: 0, pollN: 0, checkout: null, checkoutState: '', help: false, carrierOpen: false, already: false, signIn: false, agreed: false, resume: false,
    code: keep.get(CODE), promo: null, lost: false, plan: 'personal', login: false,
    // The line's voice (GET /api/personal/assistant), read once the phone page shows: { loading, error, current, options }.
    voice: null };

  /* ───────────── small things ───────────── */
  function readDraft() { try { return JSON.parse(keep.get(DRAFT) || '{}') || {}; } catch (_) { return {}; } }
  function saveDraft() { keep.set(DRAFT, JSON.stringify(S.draft)); }
  function say(text) { live.textContent = ''; setTimeout(() => { live.textContent = text; }, 30); }
  function toast(text) { const t = $('#pc-toast'); t.textContent = text; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3200); }
  function track() { /* no analytics on Hola */ }
  const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (_) { return ''; } };
  const emph = (text, word) => { const h = esc(text); const w = esc(word); const i = h.lastIndexOf(w); return i < 0 ? h : `${h.slice(0, i)}<em>${w}</em>${h.slice(i + w.length)}`; };

  async function api(method, url, body, again) {
    let res;
    try {
      res = await fetch(API + url, { method, cache: 'no-store', headers: Object.assign(S.token ? { Authorization: 'Bearer ' + S.token } : {}, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
    } catch (_) { return { ok: false, status: 0, data: {}, error: 'Can’t reach Hola right now. Check your connection and try again.' }; }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && S.token) {
      // Signed in again in another tab (a password just set from the welcome email ends older sessions): use that one.
      const fresh = keep.get(KEY);
      if (fresh && fresh !== S.token && !again) { S.token = fresh; return api(method, url, body, true); }
      // This browser had a sign-in (so a setup): say so and offer sign-in back to it, instead of an empty About you.
      S.lost = true;
      S.token = ''; keep.set(KEY, ''); S.you = null; S.view = null;
    }
    return { ok: res.ok, status: res.status, data, error: res.ok ? '' : brand(data.error) || 'Something went wrong. Try again.' };
  }
  /* Sign-in is on this page (Hola has no other): the form in step 1. */
  function toSignIn() { S.login = true; S.err = ''; render({ focus: true }); const e = $('#pc-login-email'); if (e) e.focus(); }

  /* ───────────── which screen ───────────── */
  // The order (owner, Nov 13 2026): your info, then pay, then call forwarding, then the inbox. The line is set up from
  // the moment they tap "Set up my assistant", so it's usually answering before checkout is done.
  const STEPS = [['about', 'About you'], ['checkout', 'Checkout'], ['phone', 'Your phone']];
  function screenOf(v) {
    if (!v) return 'about';
    if (v.stage === 'paused' && S.resume && v.resumable) return 'checkout';
    if (v.stage === 'paused') return 'done';
    // Paid: the phone setup page, with its four steps, stays the place to come back to (also once forwarding is on).
    if (v.stage === 'phone' || v.stage === 'ready') return 'phone';
    return 'checkout';
  }
  function steps() {
    const order = STEPS.map((s) => s[0]);
    const at = S.screen === 'done' ? 3 : order.indexOf(S.screen);
    $('#pc-steps').innerHTML = STEPS.map(([k, label], i) => {
      const cur = S.screen === k;
      const done = i < at;
      return `<li><span class="kv-step${cur ? ' is-current' : ''}${done ? ' is-done' : ''}"${cur ? ' aria-current="step"' : ''}><span class="n" aria-hidden="true">${done ? '✓' : i + 1}</span><span class="lbl">${esc(label)}</span>${done ? '<span class="kv-sr"> (done)</span>' : ''}</span></li>`;
    }).join('');
    $('#pc-steps').closest('.hs-steps').hidden = false;
  }
  function account() {
    $('#pc-acct').innerHTML = S.token && S.you ? `<span class="who">Signed in as ${esc(S.you.email)}</span><button type="button" data-act="sign-out">Log out</button>` : '';
  }

  /* ───────────── render, with motion ─────────────
     A new step: the old one leaves (pc-out, a short fade up) while the handset lifts and settles, then the new one
     arrives piece by piece (pc-in, staggered by --i). The same step redrawn (the line's progress, a new carrier) just
     changes in place; a part swapped within a step (agreeing, then Stripe's form) arrives on its own (pc-swap). */
  const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const LEAVE_MS = 240;
  let seq = 0;
  let outUntil = 0;
  function render(opts = {}) {
    const n = ++seq;
    const change = !!main.dataset.drawn && S.screen !== screenOf(S.view);
    if (change && !REDUCED && !outUntil) {
      main.classList.add('pc-out');
      outUntil = Date.now() + LEAVE_MS;
      ring();
      if (window.scrollY > 40) window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    const wait = Math.max(0, outUntil - Date.now());
    if (wait) { setTimeout(() => { if (n === seq) draw(opts); }, wait); return; }
    draw(opts);
  }
  function draw({ focus = false, anim = '' } = {}) {
    outUntil = 0;
    const prev = S.screen;
    const first = !main.dataset.drawn;
    S.screen = screenOf(S.view);
    const step = first || prev !== S.screen;
    if (S.screen !== 'checkout') stopCheckout();
    account();
    steps();
    main.classList.remove('pc-out');
    main.classList.toggle('pc-in', step && !REDUCED);
    main.innerHTML = S.screen === 'about' ? about() : S.screen === 'phone' ? phone() : S.screen === 'checkout' ? checkoutHTML() : done();
    main.dataset.drawn = '1';
    Array.prototype.forEach.call(main.children, (el, i) => el.style.setProperty('--i', i));
    if (anim === 'swap' && !REDUCED) { const s = $('[data-swap]', main); if (s) s.classList.add('pc-swap'); }
    barFor(step);
    if (S.screen === 'checkout' && S.agreed) mountCheckout();
    if (S.screen === 'phone') { markShown(); loadVoice(); }
    if (focus || (step && !first)) {
      if (window.scrollY > 40) window.scrollTo(0, 0);
      const h = $('h1', main); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    }
    if (step) track(S.screen);
    syncPoll();
  }
  // The handset lifts off its cradle and settles as a step changes (it turns on the cord's own exit point).
  function ring() {
    const v = $('.kv-signup__visual');
    if (!v || REDUCED) return;
    v.classList.remove('is-ring'); void v.offsetWidth; v.classList.add('is-ring');
  }

  const ARROW = '<span class="kv-btn__arrow" aria-hidden="true"><svg class="kv-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>';
  const primary = (label, attrs) => `<button type="button" class="kv-btn kv-btn--primary" ${attrs}${S.busy ? ' disabled' : ''}>${esc(label)}${ARROW}</button>`;

  function barFor(step) {
    const parts = [];
    // Paid: the inbox is theirs whatever is left (the steps stay here, and "Finish phone setup" in the inbox leads back).
    bar.hidden = !parts.length;
    bar.innerHTML = parts.join('');
    bar.classList.remove('pc-swap');
    if (step && parts.length && !REDUCED) { void bar.offsetWidth; bar.style.animationDelay = `${main.children.length * 70 + 60}ms`; bar.classList.add('pc-swap'); }
  }

  const open = () => !!(S.cfg && S.cfg.open);
  /* The plans on sale (one, or two with Korvo Pro) and the one picked: its name and its price in words. */
  // Hola sells the $5 plan only (Korvo Pro's own-voice recording is in the Korvo app, which Hola doesn't link).
  const plans = () => (S.cfg && Array.isArray(S.cfg.plans) && S.cfg.plans.length ? S.cfg.plans.filter((x) => x.id === 'personal') : S.cfg ? [{ id: 'personal', product: S.cfg.plan.product, price: S.cfg.price }] : []);
  const picked = () => plans().find((x) => x.id === S.plan) || plans()[0] || { id: 'personal', product: 'Hola', price: { short: '', renewal: '', amount: '' } };
  const priceLine = () => picked().price;

  /* Step 1: About you (or Log in) */
  function about() {
    const p = priceLine();
    const d = S.draft;
    const head = `<h1 class="kv-h1">Let it ring. <em>We’ll take it from here.</em></h1>
      ${p.short ? `<p class="kv-price-line">${esc(p.short)}<span>Keep your number</span><span>Cancel any time</span></p>` : ''}
      ${S.code ? `<p class="pc-code-note">Code <b>${esc(S.code)}</b> saved. It’s applied at checkout.</p>` : ''}`;
    if (S.already) {
      return `${head}<div class="pc-card"><h2>You already have an assistant</h2><p>There’s nothing to set up here. Questions? Email <a href="mailto:hello@korvo.ai">hello@korvo.ai</a>.</p>
        <div class="pc-actions"><button type="button" class="pc-link" data-act="sign-out">Log out</button></div></div>`;
    }
    if (S.login || S.lost || S.signIn) {
      // Signed out here, or that email already has an account: they log in (never signed in from a typed address).
      const why = S.lost ? '<p>You’re signed out on this page. Your setup is saved: log in to pick up where you left off.</p>'
        : S.signIn ? `<p><b>${esc(d.email)}</b> already has an account. Log in to pick up where you left off.</p>`
          : '<p>Your number, forwarding, voice and billing.</p>';
      return `${head}<div class="pc-card"><h2>Log in</h2>${why}<form id="pc-login-form" novalidate>
        <div class="kv-field"><label for="pc-login-email">Email</label><input id="pc-login-email" name="email" type="email" autocomplete="username" inputmode="email" maxlength="100" required value="${esc(d.email || '')}"></div>
        <div class="kv-field"><label for="pc-login-pw">Password</label><input id="pc-login-pw" name="password" type="password" autocomplete="current-password" maxlength="200" required></div>
        <p class="pc-err" id="pc-form-err" role="alert" tabindex="-1">${esc(S.err)}</p>
        <button type="submit" class="kv-btn kv-btn--primary kv-btn--block"${S.busy ? ' disabled' : ''}>${S.busy ? 'Logging in…' : 'Log in'}${ARROW}</button>
        <p class="pc-note">No password yet? Open the welcome email we sent you and tap the button to set one.</p>
        <div class="pc-actions"><button type="button" class="pc-link" data-act="edit">Set up a new assistant instead</button></div>
      </form></div>`;
    }
    const signed = !!(S.token && S.you);
    const email = signed ? S.you.email : d.email || '';
    return `${head}<div class="pc-card"><form id="pc-form" novalidate>
        <div class="kv-field"><label for="pc-name">Your name</label><input id="pc-name" name="name" autocomplete="name" maxlength="80" required value="${esc(d.name || (signed ? S.you.name : ''))}"></div>
        <div class="kv-field"><label for="pc-email">Email <span class="pc-hint">Your messages come here</span></label><input id="pc-email" name="email" type="email" autocomplete="email" inputmode="email" maxlength="100" required value="${esc(email)}"${signed ? ' readonly' : ''}></div>
        <div class="kv-field"><label for="pc-carrier" id="pc-carrier-l">Mobile carrier</label>${combo(d.carrier)}<p class="pc-note" id="pc-carrier-note" aria-live="polite">${esc(carrierNote(d.carrier))}</p></div>
        <p class="pc-err" id="pc-form-err" role="alert" tabindex="-1">${esc(S.err)}</p>
        ${open() ? '' : '<p class="pc-note">Setup isn’t open yet. Check back soon.</p>'}
        <button type="submit" class="kv-btn kv-btn--primary kv-btn--block"${S.busy || !open() ? ' disabled' : ''}>${S.busy ? 'Setting up…' : 'Set up my assistant'}${ARROW}</button>
      </form>${signed ? '' : '<p class="pc-switch">Already have Hola? <button type="button" class="pc-link" data-act="signin">Log in</button></p>'}</div>`;
  }

  /* The carrier picker: a combobox (type to search; arrows, Enter, Escape). */
  function combo(selected) {
    const c = (S.cfg ? S.cfg.carriers : []).find((x) => x.id === selected);
    return `<div class="pc-combo"><input id="pc-carrier" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="pc-carrier-list"
      autocomplete="off" placeholder="Start typing, or choose" value="${esc(c ? c.name : '')}" data-id="${esc(c ? c.id : '')}" aria-describedby="pc-carrier-err">
      <ul class="pc-list" id="pc-carrier-list" role="listbox" aria-labelledby="pc-carrier-l" hidden></ul><p class="pc-err" id="pc-carrier-err"></p></div>`;
  }
  function comboMatches(q) {
    const all = S.cfg ? S.cfg.carriers : [];
    const t = q.trim().toLowerCase();
    return !t ? all : all.filter((c) => c.id === 'other' || c.name.toLowerCase().includes(t) || c.aliases.some((a) => a.includes(t)));
  }
  function comboOpen(input, q) {
    const list = $('#pc-carrier-list');
    const items = comboMatches(q);
    list.innerHTML = items.map((c, i) => `<li role="option" id="pc-opt-${esc(c.id)}" data-id="${esc(c.id)}" aria-selected="${i === 0 ? 'true' : 'false'}">${esc(c.name)}${c.method === 'unsupported' ? '<small>Can’t forward missed calls only</small>' : ''}</li>`).join('');
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    input.setAttribute('aria-activedescendant', items[0] ? `pc-opt-${items[0].id}` : '');
  }
  function comboClose(input) { const list = $('#pc-carrier-list'); if (list) list.hidden = true; if (input) { input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); } }
  function comboPick(input, id) {
    const c = S.cfg.carriers.find((x) => x.id === id);
    if (!c) return;
    input.value = c.name; input.dataset.id = c.id;
    S.draft.carrier = c.id; saveDraft();
    comboClose(input);
    const e = $('#pc-carrier-err'); if (e) e.textContent = '';
    const n = $('#pc-carrier-note'); if (n) n.textContent = carrierNote(c.id);
  }
  /* Before anyone pays: a carrier that can't forward only missed calls is said so; one without verified steps says what
     happens (the phone's settings, and the first payment back if it can't be done). */
  function carrierNote(id) {
    const c = (S.cfg ? S.cfg.carriers : []).find((x) => x.id === id);
    if (!c) return '';
    if (c.method === 'unsupported') return `${c.name} can’t forward only missed calls. Choose a phone on another carrier.`;
    if (c.id === 'other') return 'You’ll set it up in your phone’s settings. If it can’t be done, we refund you.';
    return '';
  }

  /* Step 2: Checkout */
  function checkoutHTML() {
    const p = priceLine();
    const v = S.view;
    let pay = '<div class="pc-stripe" id="pc-stripe" data-swap><div class="pc-loading" role="status"><span class="kv-spin" aria-hidden="true"></span><span class="kv-sr">Opening secure checkout</span></div></div>';
    if (!S.agreed) {
      // Two plans on sale: the choice comes first, here, and the order above follows it.
      const choice = plans().length > 1 ? `<fieldset class="pc-plans"><legend class="kv-label">Choose your plan</legend>${plans().map((x) => `<label class="pc-plan${x.id === picked().id ? ' is-on' : ''}">
          <input type="radio" name="pc-plan" value="${esc(x.id)}"${x.id === picked().id ? ' checked' : ''}>
          <span class="pc-plan-name">${esc(x.id === 'pro' ? 'Pro' : 'Personal')}<span class="pc-plan-price">${esc(x.price.short)}</span></span>
          <span class="pc-plan-what">${esc(x.id === 'pro' ? 'Everything in Personal, and your assistant speaks in your own cloned voice.' : 'Your assistant answers the calls you miss and takes messages.')}</span></label>`).join('')}</fieldset>` : '';
      pay = `<div class="pc-card" data-swap><form id="pc-agree-form" novalidate>${choice}<label class="pc-agree"><input type="checkbox" id="pc-agree" required aria-describedby="pc-agree-err">
        <span>I agree to the Korvo Personal Assistant <a href="${esc(abs(S.cfg.terms.terms))}" target="_blank" rel="noopener">Terms</a> and <a href="${esc(abs(S.cfg.terms.privacy))}" target="_blank" rel="noopener">Privacy Policy</a> (Hola is a product of Korvo Inc.). <span id="pc-renewal">${esc(p.renewal)}</span></span></label>
        <p class="pc-err" id="pc-agree-err" role="alert">${esc(S.err)}</p>
        <button type="submit" class="kv-btn kv-btn--primary kv-btn--block">Continue to payment${ARROW}</button></form></div>`;
    }
    const card = (h, body = '', action = '') => `<div class="pc-card" data-swap><h2>${h}</h2>${body ? `<p>${body}</p>` : ''}${action ? `<div class="pc-actions">${action}</div>` : ''}</div>`;
    if (S.checkoutState === 'processing' || v.payment.state === 'processing') pay = card('Confirming your payment…', 'This page updates on its own.');
    else if (S.checkoutState === 'manage') pay = card('Update your card', '', primary('Update my card', 'data-act="billing"'));
    else if (S.checkoutState && S.checkoutState.startsWith('error:')) pay = `<div class="pc-card" data-swap><h2>Checkout didn’t open</h2><p role="alert">${esc(S.checkoutState.slice(6))}</p><div class="pc-actions">${primary('Try again', 'data-act="checkout-again"')}</div></div>`;
    if (v.number.state === 'waitlist') pay = card('Almost there', 'We’re out of new numbers for the moment. Nothing was charged. Come back soon.');
    else if (v.number.state === 'failed' || v.answering.state === 'failed') pay = card('We couldn’t set up your Hola number', 'Nothing was charged.', primary('Try again', 'data-act="retry"'));
    // While they pay, the line is being made: a quiet, real status under the order.
    const making = v.number.state === 'allocating' || v.number.state === 'ready' ? `<div class="pc-quiet-status" role="status">${quiet(v)}</div>` : '';
    return `<h1 class="kv-h1">Almost <em>ready.</em></h1>
      <div class="pc-card"><div id="pc-order">${orderHTML()}</div>${making}</div>
      ${pay}`;
  }
  /* The order: with a code that makes it free, $0 today and the code shown; a refused code, a note. Redrawn in place
     once the server has answered, so Stripe's form isn't wiped. */
  function orderHTML() {
    const p = priceLine();
    const pr = S.promo;
    const free = !!(pr && pr.ok && pr.free);
    const name = 'Hola';
    // Codes are for the $5 plan: on Pro one isn't applied, and the page says so instead of "not valid".
    const proOnly = S.plan === 'pro' && plans().length > 1;
    const codeRow = free ? `<div><dt>Code ${esc(pr.code)}</dt><dd>Free</dd></div>`
      : pr && pr.ok ? `<div><dt>Code ${esc(pr.code)}</dt><dd>Applied</dd></div>` : '';
    const note = proOnly && ((pr && pr.personalOnly) || (!pr && S.code)) ? `<p class="pc-code-note">Code <b>${esc((pr && pr.code) || S.code)}</b> is for the $5 plan, so it isn’t applied to Pro.</p>`
      : pr && !pr.ok ? `<p class="pc-code-note is-bad" role="alert">Code <b>${esc(pr.code)}</b> isn’t valid or was already used. Have another? Enter it in the payment form below.</p>`
      : !pr && S.code ? `<p class="pc-code-note">Code <b>${esc(S.code)}</b> is applied when the payment form opens.</p>` : '';
    // Once the payment form is open, the plan can still be changed: back to the choice, and a new form.
    const change = plans().length > 1 && S.agreed ? `<p class="pc-code-note"><button type="button" class="pc-link" data-act="change-plan">Change plan</button></p>` : '';
    return `<dl class="pc-order"><div><dt>${name}</dt><dd>${esc(p.short)}</dd></div>${codeRow}
      <div class="big"><dt>Due today</dt><dd>${free ? '$0' : esc(p.amount)}</dd></div></dl>${note}${change}`;
  }
  function quiet(v) {
    return `<p class="kv-label">${v.answering.state === 'ready' ? 'Your line is ready' : 'Setting up your line'}</p>${progress(v)}`;
  }
  function progress(v) {
    const p = v.progress || {};
    const row = (done, on, text) => `<li class="${done ? 'ok' : on ? 'on' : ''}"><span class="pc-tick" aria-hidden="true"></span><span>${esc(text)}<span class="kv-sr">${done ? ' (done)' : on ? ' (in progress)' : ' (waiting)'}</span></span></li>`;
    // The number and the assistant are made at the same time; then it's checked that the number reaches the assistant.
    return `<ol class="pc-status" aria-label="Setup progress">${row(p.number, !p.number, 'Getting your number')}${row(p.assistant, !p.assistant, 'Preparing your assistant')}${row(p.answering, p.assistant && p.number && !p.answering, 'Checking it answers')}</ol>`;
  }

  /* Step 3: Your phone, which is also the account page once paid. Four numbered sections: Live Voicemail off (iPhone;
     shown on a computer too, for the iPhone they may set up), call forwarding (one button per code, as soon as the
     number answers), the voice, and the account (where messages go, a password, billing). Progress is the server's
     (setup, forwarding), so a refresh or a trip to the Phone app never loses it. */
  const PLATFORM = /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'ios' : /Android/.test(navigator.userAgent) ? 'android' : 'desktop';
  function phone() {
    const v = S.view;
    const all = phoneDone(v);
    const head = all
      ? `<h1 class="kv-h1">${emph(`You’re all set, ${v.firstName}.`, `${v.firstName}.`)}</h1><p class="kv-lede">Let it ring. Hola emails you each message.</p>`
      : '<h1 class="kv-h1">Set up <em>your phone.</em></h1>';
    const secs = [];
    if (PLATFORM !== 'android') secs.push(['voicemail', 'Turn off Live Voicemail', secVoicemail(v), v.setup.voicemail === 'done']);
    secs.push(['forwarding', 'Forward your missed calls', secForwarding(v), forwardingOn(v)]);
    secs.push(['voice', 'Pick a voice', secVoice(), false]);
    secs.push(['account', 'Your account', secAccount(), !!(S.you && S.you.hasPassword)]);
    return `${head}<ol class="pc-setup">${secs.map(([k, title, body, ok], i) => `<li class="pc-card pc-sec${ok ? ' is-done' : ''}" id="pc-sec-${k}" aria-labelledby="pc-sec-${k}-h">
        <div class="pc-sec-head"><span class="pc-sec-n" aria-hidden="true">${ok ? '✓' : i + 1}</span><h2 id="pc-sec-${k}-h"><span class="kv-sr">Step ${i + 1}: </span>${esc(title)}${ok ? '<span class="kv-sr"> (done)</span>' : ''}</h2></div>
        ${body}</li>`).join('')}</ol>`;
  }
  const forwardingOn = (v) => !!v.forwarding.verifiedAt || v.forwarding.state === 'confirmed';
  const phoneDone = (v) => forwardingOn(v);
  const doneBtn = (step, label, isDone, before = '') => (isDone
    ? `<div class="pc-sec-acts">${before}<span class="pc-sec-ok">Done</span><button type="button" class="pc-link" data-act="step" data-step="${step}" data-state="">Undo</button></div>`
    : `<div class="pc-sec-acts">${before}<button type="button" class="kv-btn kv-btn--ghost kv-btn--sm" data-act="step" data-step="${step}" data-state="done">${esc(label)}</button></div>`);
  const path = (...taps) => `<p class="pc-path">${taps.map((t) => `<span>${esc(t)}</span>`).join('<span class="pc-arrow" aria-label="then">→</span>')}</p>`;

  /* 1. Live Voicemail (iOS 17+ answers missed calls itself, so they'd never reach Hola). iOS 18 moved Phone under Apps. */
  function secVoicemail(v) {
    return `${path('Settings', 'Apps', 'Phone', 'Live Voicemail', 'Off')}${doneBtn('voicemail', 'Done', v.setup.voicemail === 'done')}`;
  }

  /* 2. Call forwarding. One button per code: it copies the code and opens the phone's dialer with it (Android types it
     in; iPhone doesn't let a website open the dialer with * or # in it, so there it's copied, ready to paste on the
     keypad). The codes to turn it off are under "Turn it off later". A carrier that can't forward missed calls says so. */
  function secForwarding(v) {
    const inst = v.instructions;
    const carrier = S.carrierOpen ? carrierForm() : '';
    if (v.number.state === 'failed' || v.answering.state === 'failed') {
      return `<p class="pc-warn">We couldn’t finish your Hola number. You won’t be charged again.</p><div class="pc-actions">${primary('Try again', 'data-act="retry"')}</div>`;
    }
    if (!inst.supported) {
      return `${carrier || `<p class="pc-carrier">${esc(brand(inst.name))} <button type="button" class="pc-link" data-act="carrier">Change</button></p>`}<p class="pc-warn">${esc(brand(inst.name))} can’t forward only missed calls, so Hola can’t answer them. Email <a href="mailto:hello@korvo.ai">hello@korvo.ai</a> within 14 days for a refund.</p>`;
    }
    if (v.answering.state !== 'ready') return `<div class="pc-pending" role="status">${progress(v)}</div>`;
    const done = forwardingOn(v);
    const status = v.forwarding.verifiedAt ? '<p class="pc-fwd is-ok">Verified: a call reached Hola.</p>' : '';
    const confirm = v.forwarding.verifiedAt ? '' : done
      ? '<div class="pc-sec-acts"><span class="pc-sec-ok">Done</span></div>'
      : '<div class="pc-sec-acts"><button type="button" class="kv-btn kv-btn--ghost kv-btn--sm" data-act="confirm">Done</button></div>';
    let body;
    if (inst.method === 'codes') {
      const many = inst.on.length > 1;
      body = `<div class="pc-dials">${inst.on.map((x, i) => `<button type="button" class="kv-btn kv-btn--primary pc-dial-btn" data-act="dial" data-code="${esc(x.dial)}" aria-label="${esc(`${many ? `${i + 1} of ${inst.on.length}: ${brand(x.short || x.label)}. ` : ''}Forward my calls: copies ${x.dial.split('').join(' ')} and opens your phone`)}">
          <span>${many ? `${i + 1}. ${esc(brand(x.short || x.label))}` : 'Forward my calls'}</span><span class="pc-dial-code" aria-hidden="true">${esc(x.dial)}</span></button>`).join('')}</div>
        <p class="pc-dial-say" role="status" data-dial-say></p>`;
    } else {
      const digits = v.number.display.replace(/\D/g, '');
      body = `${path('Phone settings', 'Call forwarding', 'When unanswered', 'Paste')}
        <div class="pc-dials"><button type="button" class="kv-btn kv-btn--primary pc-dial-btn" data-act="copy-number" data-code="${esc(digits)}"><span>Copy my Hola number</span><span class="pc-dial-code" aria-hidden="true">${esc(v.number.display)}</span></button></div>
        <p class="pc-dial-say" role="status" data-dial-say></p>`;
    }
    const later = `<details class="pc-more"><summary>Your carrier, and turning it off later</summary>
        <p class="pc-carrier">${esc(brand(inst.name))} <button type="button" class="pc-link" data-act="carrier">Change carrier</button></p>${offList(inst)}</details>`;
    return `${carrier}${body}${status}${confirm}${carrier ? '' : later}`;
  }

  /* 3. The voice: the line's own choices (the $5 plan's four), each played first; read back by the service. */
  function secVoice() {
    const V = S.voice;
    if (!V || V.loading) return '<p class="pc-note" role="status">Loading voices…</p>';
    if (V.error) return `<p class="pc-warn">${esc(V.error)}</p><div class="pc-sec-acts"><button type="button" class="pc-link" data-act="voice-load">Try again</button></div>`;
    const own = V.cloneOn ? '<p class="pc-note">Your assistant speaks in your own voice. Pick one below to switch.</p>' : '';
    return `${own}<ul class="pc-voices">${V.options.map((o) => {
      const on = !V.cloneOn && o.id === V.current;
      return `<li class="pc-voice${on ? ' is-on' : ''}"><span class="pc-voice-name">${esc(o.name)}${o.sounds ? `<small>${esc(o.sounds)}</small>` : ''}</span>
        <button type="button" class="kv-btn kv-btn--ghost kv-btn--sm pc-voice-play" data-act="voice-play" data-voice="${esc(o.id)}" aria-label="Hear ${esc(o.name)}">Hear</button>
        ${on ? '<span class="pc-sec-ok">In use</span>' : `<button type="button" class="kv-btn kv-btn--primary kv-btn--sm" data-act="voice-use" data-voice="${esc(o.id)}"${V.busy ? ' disabled' : ''} aria-label="Use ${esc(o.name)}">Use</button>`}</li>`;
    }).join('')}</ul>
      <p class="pc-err" role="alert" data-voice-err>${esc(V.err || '')}</p><p class="pc-dial-say" role="status" data-voice-say>${esc(V.say || '')}</p>`;
  }

  /* 4. The account: where messages go, a password (so they can log in here from any device), billing, sign out. */
  function secAccount() {
    const email = S.you ? S.you.email : '';
    const pw = S.you && !S.you.hasPassword
      ? `<form class="pc-pw" data-pw-form novalidate><label class="pc-pw-l" for="pc-pw">Choose a password, to log in here from any device</label>
          <div class="pc-pw-row"><input id="pc-pw" type="password" autocomplete="new-password" minlength="8" maxlength="200" placeholder="8+ characters" aria-describedby="pc-pw-say">
          <button type="submit" class="kv-btn kv-btn--primary kv-btn--sm">Save</button></div><span class="pc-note" id="pc-pw-say" data-pw-say role="alert"></span></form>` : '';
    return `<p class="pc-facts">Messages go to <b>${esc(email)}</b>.${S.view && S.view.number && S.view.number.display ? ` Your Hola number is <b>${esc(S.view.number.display)}</b>.` : ''}</p>${pw}
      <div class="pc-actions"><button type="button" class="kv-btn kv-btn--ghost kv-btn--sm" data-act="billing">Manage billing</button><button type="button" class="pc-link" data-act="sign-out">Log out</button></div>`;
  }
  function offList(inst) {
    if (inst.off.length) return `<ul>${inst.off.map((s) => `<li><code>${esc(s.dial)}</code> ${esc(s.label)}</li>`).join('')}</ul>${inst.offHint ? `<p class="pc-src">${esc(inst.offHint)}</p>` : ''}`;
    if (inst.offSteps.length) return `<ul>${inst.offSteps.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`;
    return '<p>Ask your carrier to turn off call forwarding.</p>';
  }
  function carrierForm() {
    return `<form id="pc-carrier-form" class="kv-field pc-carrier-form" novalidate><label for="pc-carrier" id="pc-carrier-l">Mobile carrier</label>${combo('')}
      <div class="pc-actions"><button type="submit" class="kv-btn kv-btn--ghost kv-btn--sm">Show my steps</button><button type="button" class="pc-link" data-act="carrier-cancel">Cancel</button></div></form>`;
  }

  /* Paused */
  function done() {
    const v = S.view;
    return `<h1 class="kv-h1">Paused <em>for now.</em></h1><p class="kv-lede">Callers hear you’re not taking messages. Your number is kept.</p>
      <div class="pc-card">${v.resumable ? `<h2>Start it again</h2><div class="pc-actions">${primary('Start my assistant again', 'data-act="resume"')}</div>` : ''}
        <details class="pc-more"${v.resumable ? '' : ' open'}><summary>Get your voicemail back</summary>${offList(v.instructions)}</details></div>`;
  }

  /* ───────────── Stripe's embedded Checkout ───────────── */
  let stripeJs = null;
  function loadStripe() {
    if (window.Stripe) return Promise.resolve();
    return stripeJs || (stripeJs = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://js.stripe.com/v3/';
      s.onload = resolve; s.onerror = () => { stripeJs = null; reject(new Error('Stripe didn’t load. Check your connection.')); };
      document.head.appendChild(s);
    }));
  }
  async function mountCheckout() {
    if (S.checkout || S.checkoutState) return;
    S.checkoutState = 'opening';
    const checkoutBody = Object.assign({ agree: true, terms: S.cfg.terms.version, plan: picked().id, site: SITE }, S.code ? { code: S.code } : {});
    const r = await api('POST', '/api/personal/checkout', checkoutBody);
    if (r.data && r.data.view) S.view = r.data.view;
    if (!r.ok) { S.checkoutState = 'error:' + r.error; return render(); }
    if ('promo' in r.data) {
      S.promo = r.data.promo || null;
      if (S.promo && !S.promo.ok && !S.promo.personalOnly) { S.code = ''; keep.set(CODE, ''); } // refused: not sent again (kept when it only doesn't fit Pro)
      const box = $('#pc-order', main);
      if (box) box.innerHTML = orderHTML();
      if (S.promo && S.promo.ok && S.promo.free) say(`Code ${S.promo.code} applied. Nothing is due today.`);
    }
    // Already paid (another tab, or Stripe's return beat this page): on to the phone page, drawn even if nothing else moved.
    if (r.data.done) { S.checkoutState = ''; await refresh(); return render({ focus: true }); }
    if (r.data.manage) { S.checkoutState = 'manage'; return render(); }
    try {
      await loadStripe();
      if (S.screen !== 'checkout') return;
      const secret = r.data.clientSecret;
      const sessionId = String(secret).split('_secret_')[0];
      const co = await window.Stripe(r.data.publishableKey).initEmbeddedCheckout({
        fetchClientSecret: async () => secret,
        onComplete: () => completed(sessionId),
      });
      if (S.screen !== 'checkout') { co.destroy(); return; }
      S.checkout = co;
      const el = $('#pc-stripe');
      el.innerHTML = '';
      co.mount(el);
      S.checkoutState = 'mounted';
      track('checkout_mounted');
    } catch (e) {
      S.checkoutState = 'error:' + (e && e.message ? e.message : 'Checkout didn’t open.');
      render();
    }
  }
  function stopCheckout() {
    if (S.checkout) { try { S.checkout.destroy(); } catch (_) { /* gone */ } }
    S.checkout = null;
    if (S.checkoutState !== 'processing') S.checkoutState = '';
  }
  async function completed(sessionId) {
    say('Payment submitted. Confirming with Stripe.');
    const r = await api('POST', '/api/personal/checkout/return', { sessionId });
    if (r.ok) S.view = r.data.view;
    stopCheckout();
    S.resume = false;
    if (r.ok && S.view && S.view.payment.state === 'paid') { S.code = ''; keep.set(CODE, ''); }
    // Paid: on to Connect your phone. Not confirmed by Stripe yet: "confirming your payment" until it is.
    if (!r.ok || !['phone', 'ready', 'paused'].includes(S.view.stage)) S.checkoutState = 'processing';
    render({ focus: true });
  }

  /* ───────────── server state ───────────── */
  async function refresh() {
    if (!S.token) return;
    const r = await api('GET', '/api/personal/me');
    if (!r.ok) { if (r.status === 401) { S.view = null; render(); } else syncPoll(); return; }
    const youBefore = JSON.stringify(S.you || {});
    S.you = r.data.you;
    const before = S.view;
    S.view = r.data.view;
    if (S.view && S.view.stage !== 'checkout' && S.checkoutState === 'processing') S.checkoutState = '';
    if (S.view && ['phone', 'ready'].includes(S.view.stage)) { keep.set(DRAFT, ''); }
    // The phone setup page also redraws for what changed elsewhere: a test call verified forwarding, a step marked in the
    // installed app, notifications turned on on another device, a password set from the welcome email.
    const moved = !before || !S.view || before.stage !== S.view.stage || before.answering.state !== S.view.answering.state || before.number.state !== S.view.number.state
      || JSON.stringify(before.progress) !== JSON.stringify(S.view.progress) || before.payment.state !== S.view.payment.state
      || JSON.stringify([before.forwarding, before.setup, before.carrier]) !== JSON.stringify([S.view.forwarding, S.view.setup, S.view.carrier])
      || youBefore !== JSON.stringify(S.you || {});
    // On Checkout, only the line's status changes while they read, tick or type: redrawing would untick the box or
    // wipe out Stripe's card form.
    if (moved && S.screen === 'checkout' && screenOf(S.view) === 'checkout' && before && before.stage === S.view.stage && before.payment.state === S.view.payment.state
      && before.number.state === S.view.number.state && S.view.answering.state !== 'failed') {
      const box = $('.pc-quiet-status', main);
      if (box) box.innerHTML = quiet(S.view);
      if (S.view.answering.state === 'ready' && before.answering.state !== 'ready') say('Your line is ready.');
      syncPoll();
      return;
    }
    if (moved) {
      if (S.view && before && before.answering.state !== 'ready' && S.view.answering.state === 'ready' && S.view.stage === 'phone') say('Your Hola number is ready. The steps for your phone are below.');
      if (S.view && before && before.stage !== 'ready' && S.view.stage === 'ready') say('Your assistant is ready.');
      render();
    } else {
      syncPoll(); // nothing new yet: look again
    }
  }
  // Polls only while something is happening on the server; slower over time.
  function syncPoll() {
    clearTimeout(S.poll);
    const v = S.view;
    const waiting = v && ((v.answering.state === 'pending' && v.number.state !== 'failed') || v.number.state === 'waitlist' || v.stage === 'finishing'
      || v.payment.state === 'processing' || S.checkoutState === 'processing' || (v.stage === 'paused' && v.payment.state === 'paid'));
    // On the phone setup page, a slow look for the test call that verifies forwarding.
    const testing = v && S.screen === 'phone' && v.answering.state === 'ready' && !v.forwarding.verifiedAt && v.forwarding.state !== 'not_shown';
    if ((!waiting && !testing) || document.hidden) { S.pollN = 0; return; }
    S.pollN += 1;
    S.poll = setTimeout(refresh, !waiting ? 15000 : S.pollN < 20 ? 3000 : S.pollN < 60 ? 8000 : 20000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

  let shownSent = false;
  function markShown() {
    if (shownSent || !S.view || S.view.stage !== 'phone' || S.view.answering.state !== 'ready' || S.view.forwarding.state !== 'not_shown' || !S.view.instructions.supported) return;
    shownSent = true;
    api('POST', '/api/personal/forwarding', { action: 'shown' }).then((r) => { if (r.ok && r.data.view) S.view = r.data.view; });
  }

  /* ───────────── actions ───────────── */
  async function submitAbout(form) {
    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const carrierInput = $('#pc-carrier');
    const carrier = carrierInput.dataset.id || '';
    S.draft = Object.assign(S.draft, { name, email, carrier });
    saveDraft();
    const problems = [];
    if (!name) problems.push(['pc-name', 'Add your name.']);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) problems.push(['pc-email', 'Add your email address.']);
    if (!carrier) problems.push(['pc-carrier', 'Choose your mobile carrier, or “Other / I’m not sure”.']);
    if (problems.length) {
      S.err = problems.map((p) => p[1]).join(' ');
      render();
      const f = document.getElementById(problems[0][0]); if (f) { f.setAttribute('aria-invalid', 'true'); f.focus(); }
      return;
    }
    S.busy = true; S.err = '';
    const go = form.querySelector('button[type="submit"]');
    if (go) { go.disabled = true; go.firstChild.textContent = 'Setting up…'; }
    const signed = !!(S.token && S.you);
    const payload = { name, carrier, timeZone: tz() };
    const r = signed ? await api('POST', '/api/personal/begin', payload) : await api('POST', '/api/personal/start', Object.assign({ email }, payload));
    S.busy = false;
    if (!r.ok) {
      if (r.data && r.data.signIn) { S.signIn = true; S.err = ''; return render({ focus: true }); }
      S.err = r.error; render(); const b = $('#pc-form-err'); if (b) b.focus(); return;
    }
    // A new sign-in comes back with its session: from here this browser is signed in (a retry resumes, never repeats).
    if (r.data.token) { S.token = r.data.token; S.lost = false; keep.set(KEY, S.token); await refresh(); }
    if (r.data.already) { S.already = true; return render({ focus: true }); }
    if (r.data.error) { S.err = r.data.error; render(); const b = $('#pc-form-err'); if (b) b.focus(); return; }
    S.view = r.data.view; track('onboarding_started');
    render({ focus: true });
  }
  /* The line's voice and its choices, read once the phone page shows and the line answers (409 until it's set up). */
  async function loadVoice(force) {
    if (!S.view || S.view.answering.state !== 'ready' || (S.voice && !force && !S.voice.error)) return;
    S.voice = { loading: true };
    const r = await api('GET', '/api/personal/assistant');
    const v = r.ok && r.data.settings ? r.data.settings : null;
    S.voice = v ? { current: v.voice.current, options: v.voice.options, cloneOn: !!(v.clone && v.clone.on) }
      : { error: r.error || 'Your voices couldn’t be loaded just now.' };
    repaint('pc-sec-voice');
  }
  let sample = null;
  const samples = new Map();
  /* One section redrawn in place (its buttons, its status), or the whole page if that finishes setup. */
  function repaint(id) {
    if (S.screen !== 'phone' || !S.view) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = phone();
    const fresh = tmp.querySelector('#' + id);
    const cur = $('#' + id, main);
    const head = $('h1', main);
    if (!fresh || !cur || !head || tmp.querySelector('h1').textContent !== head.textContent) { render(); return; }
    const hadFocus = cur.contains(document.activeElement) ? document.activeElement.getAttribute('data-act') : '';
    cur.replaceWith(fresh);
    if (hadFocus) { const f = $(`#${id} [data-act="${hadFocus}"]`, main) || $(`#${id} [role="status"]`, main); if (f) { if (!f.matches('button, a')) f.tabIndex = -1; f.focus({ preventScroll: true }); } }
  }

  async function act(name, el) {
    // Forward my calls: the code is copied and the phone's dialer opens with it (still inside the tap). Android's dialer
    // takes it typed in (# as %23); iPhone won't let a website open the dialer with * or # in it, so there it's
    // copied, to paste on the keypad; a computer has no dialer.
    if (name === 'dial' || name === 'copy-number') {
      const code = el.dataset.code || '';
      const out = el.closest('.pc-sec') && el.closest('.pc-sec').querySelector('[data-dial-say]');
      const tell = (t) => { if (out) out.textContent = t; say(t); };
      const copied = navigator.clipboard && window.isSecureContext ? navigator.clipboard.writeText(code).then(() => true, () => false) : Promise.resolve(false);
      if (name === 'dial' && PLATFORM === 'android') {
        const a = document.createElement('a');
        a.href = 'tel:' + encodeURIComponent(code);
        a.hidden = true;
        document.body.appendChild(a);
        a.click();
        a.remove();
        copied.then(() => tell('Tap Call.'));
        return;
      }
      const ok = await copied;
      if (!ok) return tell(`Your code: ${code}`);
      return tell(name === 'copy-number' ? 'Copied.' : PLATFORM === 'ios' ? 'Copied. Paste it in Phone → Keypad.' : 'Copied. Dial it on your phone.');
    }
    if (name === 'voice-load') { S.voice = null; return loadVoice(true); }
    if (name === 'voice-play') {
      const id = el.dataset.voice;
      if (sample) { sample.pause(); sample = null; }
      let url = samples.get(id);
      if (!url) {
        el.disabled = true; el.textContent = 'Loading…';
        const r = await api('POST', '/api/personal/assistant/voice-sample', { voice: id });
        el.disabled = false; el.textContent = 'Hear';
        if (!r.ok || !r.data.audio) { S.voice.err = r.error || 'That sample couldn’t be played just now.'; return repaint('pc-sec-voice'); }
        url = `data:${r.data.type || 'audio/mpeg'};base64,${r.data.audio}`;
        samples.set(id, url);
      }
      sample = new Audio(url);
      el.textContent = 'Playing…';
      sample.onended = sample.onpause = () => { el.textContent = 'Hear'; };
      sample.play().catch(() => { el.textContent = 'Hear'; });
      return;
    }
    if (name === 'voice-use') {
      const id = el.dataset.voice;
      const opt = (S.voice.options || []).find((o) => o.id === id);
      const label = opt ? opt.name : 'that voice';
      S.voice.busy = true; S.voice.err = ''; S.voice.say = `Switching to ${label}…`;
      repaint('pc-sec-voice');
      const r = await api('POST', '/api/personal/assistant/voice', { voice: id });
      const v = r.data && r.data.settings;
      if (v) S.voice = { current: v.voice.current, options: v.voice.options, cloneOn: !!(v.clone && v.clone.on) };
      S.voice.busy = false;
      if (r.ok) S.voice.say = `Your assistant now uses ${label}.`; else { S.voice.say = ''; S.voice.err = r.error || 'Your voice wasn’t changed.'; }
      repaint('pc-sec-voice');
      if (r.ok) toast(`Your assistant now uses ${label}.`);
      return;
    }
    if (name === 'signin') return toSignIn();
    if (name === 'step') {
      const step = el.dataset.step;
      const r = await api('POST', '/api/personal/setup', { step, state: el.dataset.state || '' });
      if (!r.ok) return toast(r.error);
      S.view = r.data.view;
      repaint(`pc-sec-${step}`);
      const h = $(`#pc-sec-${step}-h`, main); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
      return;
    }
    // Back to the plan choice: the open payment form is closed (the server expires it when the new one is made).
    if (name === 'change-plan') { stopCheckout(); S.agreed = false; S.promo = null; render({ anim: 'swap' }); return; }
    if (name === 'carrier-cancel') { S.carrierOpen = false; render(); const b = $('#pc-sec-forwarding [data-act="carrier"]', main); if (b) b.focus(); return; }
    if (name === 'sign-out') {
      await api('POST', '/api/auth/logout', {});
      S.token = ''; keep.set(KEY, ''); S.you = null; S.view = null; S.voice = null; S.already = false; S.signIn = false; S.lost = false; S.login = true;
      S.draft = { carrier: S.draft.carrier }; saveDraft();
      return render({ focus: true });
    }
    if (name === 'edit') { S.signIn = false; S.lost = false; S.login = false; S.err = ''; render({ focus: true }); const e = $('#pc-email'); if (e) { e.focus(); e.select(); } return; }
    if (name === 'confirm' || name === 'trouble') {
      S.busy = true; barFor();
      const r = await api('POST', '/api/personal/forwarding', { action: name === 'confirm' ? 'confirmed' : 'trouble' });
      S.busy = false;
      if (!r.ok) { toast(r.error); return barFor(); }
      S.view = r.data.view;
      if (name === 'trouble') { S.help = true; render(); const h = $('#pc-help'); if (h) h.focus(); return; }
      S.help = false;
      render();
      const st = $('#pc-sec-forwarding .pc-fwd', main) || $('#pc-sec-forwarding-h', main);
      if (st) { st.tabIndex = -1; st.focus({ preventScroll: true }); }
      say('Saved. Forwarding shows Verified once a test call reaches Hola.');
      return;
    }
    if (name === 'carrier') { S.carrierOpen = true; render(); const c = $('#pc-carrier'); if (c) c.focus(); return; }
    if (name === 'retry') {
      S.busy = true; render();
      const r = await api('POST', '/api/personal/retry', {});
      S.busy = false;
      if (r.ok) S.view = r.data.view; else toast(r.error);
      return render();
    }
    if (name === 'checkout-again') { S.checkoutState = ''; return render(); }
    if (name === 'resume') { S.resume = true; return render({ focus: true }); }
    if (name === 'billing') {
      const r = await api('POST', '/api/personal/billing', { site: SITE });
      if (r.ok && r.data.url) { location.href = r.data.url; return; }
      return toast(r.error);
    }
  }

  /* Log in (korvo.ai's sign-in, as a personal assistant's owner: portal 'either'), then this page picks up where they
     are: their setup, or their account. */
  async function logIn(form) {
    const email = form.email.value.trim();
    const password = form.password.value;
    if (!email || !password) { S.err = 'Add your email and password.'; render(); const b = $('#pc-form-err'); if (b) b.focus(); return; }
    S.busy = true; S.err = ''; render();
    const r = await api('POST', '/api/auth/login', { username: email, password, portal: 'either' });
    S.busy = false;
    if (!r.ok || !r.data.token) { S.err = r.status === 401 ? 'That email and password don’t match.' : r.error; render(); const b = $('#pc-form-err'); if (b) b.focus(); return; }
    S.token = r.data.token; keep.set(KEY, S.token); S.lost = false; S.signIn = false; S.login = false;
    S.draft.email = email; saveDraft();
    await refresh();
    if (S.token && S.you && S.you.linked && !S.view) S.already = true;
    render({ focus: true });
  }

  /* The first password, chosen in step 3 (the Home Screen app on an iPhone signs in with it). */
  async function savePassword(form) {
    const input = $('#pc-pw', form), say = $('[data-pw-say]', form), btn = $('button[type="submit"]', form);
    if (input.value.length < 8) { say.textContent = 'At least 8 characters.'; input.focus(); return; }
    btn.disabled = true;
    const r = await api('POST', '/api/personal/password', { password: input.value });
    btn.disabled = false;
    if (!r.ok) { say.textContent = r.error; refresh(); return; }
    if (S.you) S.you.hasPassword = true;
    repaint('pc-sec-account');
    toast('Password saved.');
  }

  main.addEventListener('submit', (e) => {
    e.preventDefault();
    if (S.busy) return;
    if (e.target.id === 'pc-form') submitAbout(e.target);
    if (e.target.id === 'pc-login-form') { logIn(e.target); return; }
    if (e.target.matches('[data-pw-form]')) { savePassword(e.target); return; }
    if (e.target.id === 'pc-agree-form') {
      if (!$('#pc-agree').checked) { S.err = 'Tick the box to agree before paying.'; render(); $('#pc-agree').focus(); return; }
      S.err = ''; S.agreed = true; render({ anim: 'swap' }); track('agreed');
      return;
    }
    if (e.target.id === 'pc-carrier-form') {
      const id = $('#pc-carrier').dataset.id;
      if (!id) { $('#pc-carrier-err').textContent = 'Choose your carrier from the list.'; return; }
      api('POST', '/api/personal/carrier', { carrier: id }).then((r) => {
        if (!r.ok) return toast(r.error);
        S.view = r.data.view; S.carrierOpen = false; S.help = false; render({ focus: true }); say(`Showing the steps for ${S.view.instructions.name}.`);
      });
    }
  });
  bar.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]'); if (a) act(a.dataset.act, a);
  });
  document.addEventListener('click', (e) => {
    if (bar.contains(e.target)) return;
    const a = e.target.closest('[data-act]'); if (a) { if (a.tagName === 'A') e.preventDefault(); return act(a.dataset.act, a); }
    const cp = e.target.closest('[data-copy]');
    if (cp) {
      const text = cp.dataset.copy;
      const done = () => { const tag = cp.parentElement.querySelector('[data-copied]'); if (tag) { tag.hidden = false; setTimeout(() => { tag.hidden = true; }, 2500); } say(`Copied ${text.split('').join(' ')}`); };
      const fallback = () => { const i = cp.parentElement.querySelector('[data-select]'); if (i) { i.focus(); selectAll(i); try { document.execCommand('copy'); done(); } catch (_) { toast('Select the code and copy it.'); } } };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
      return;
    }
    const opt = e.target.closest('#pc-carrier-list li[data-id]'); if (opt) { comboPick($('#pc-carrier'), opt.dataset.id); return; }
    if (!e.target.closest('.pc-combo')) comboClose($('#pc-carrier'));
  });
  /* A code is plain text: focusing it selects all of it, ready to copy by hand. */
  function selectAll(el) { const r = document.createRange(); r.selectNodeContents(el); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r); }
  // The plan choice: the order and the renewal sentence follow it at once (nothing is sent until "Continue to payment").
  main.addEventListener('change', (e) => {
    if (e.target.name !== 'pc-plan') return;
    S.plan = e.target.value === 'pro' ? 'pro' : 'personal';
    keep.set(PLAN, S.plan);
    const box = $('#pc-order', main); if (box) box.innerHTML = orderHTML();
    const renewal = $('#pc-renewal', main); if (renewal) renewal.textContent = priceLine().renewal;
    main.querySelectorAll('.pc-plan').forEach((label) => label.classList.toggle('is-on', label.querySelector('input').checked));
    say(`${picked().id === 'pro' ? 'Pro' : 'Personal'}, ${priceLine().short}.`);
  });
  main.addEventListener('focusin', (e) => { if (e.target.matches('[data-select]')) selectAll(e.target); });
  main.addEventListener('input', (e) => {
    if (e.target.id === 'pc-carrier') { e.target.dataset.id = ''; comboOpen(e.target, e.target.value); }
    if (e.target.id === 'pc-name' || e.target.id === 'pc-email') { S.draft[e.target.id === 'pc-name' ? 'name' : 'email'] = e.target.value; saveDraft(); e.target.removeAttribute('aria-invalid'); }
  });
  main.addEventListener('focusin', (e) => { if (e.target.id === 'pc-carrier' && $('#pc-carrier-list').hidden) comboOpen(e.target, ''); });
  main.addEventListener('keydown', (e) => {
    if (e.target.id !== 'pc-carrier') return;
    const list = $('#pc-carrier-list');
    const items = [...list.querySelectorAll('li[data-id]')];
    let i = items.findIndex((x) => x.getAttribute('aria-selected') === 'true');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (list.hidden) comboOpen(e.target, e.target.value);
      const all = [...list.querySelectorAll('li[data-id]')];
      i = Math.max(0, Math.min(all.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
      all.forEach((x, j) => x.setAttribute('aria-selected', j === i ? 'true' : 'false'));
      if (all[i]) { e.target.setAttribute('aria-activedescendant', all[i].id); all[i].scrollIntoView({ block: 'nearest' }); }
    } else if (e.key === 'Enter' && !list.hidden && items[i]) {
      e.preventDefault(); comboPick(e.target, items[i].dataset.id);
    } else if (e.key === 'Escape') {
      comboClose(e.target);
    } else if (e.key === 'Tab' && !list.hidden && items[i] && !e.target.dataset.id && e.target.value.trim()) {
      comboPick(e.target, items[i].dataset.id);
    }
  });

  /* ───────────── start ───────────── */
  async function boot() {
    const [cfg] = await Promise.all([api('GET', '/api/personal/config')]);
    S.cfg = cfg.ok ? cfg.data : { open: false, carriers: [], price: { short: '', amount: '', cadence: '', renewal: '' }, plan: {}, terms: { version: '', terms: '/personal/terms', privacy: '/personal/privacy' } };
    if (S.token) await refresh();
    const q = new URLSearchParams(location.search);
    // A plan from the link (korvo.ai/voicemail?plan=pro, the Personal page's Pro button): the choice starts on it. Without
    // one, a plan already picked for this sign-up is where it starts.
    S.plan = 'personal'; keep.set(PLAN, S.plan);
    // "Log in" on the home page opens this page with ?login=1: the form, unless they're signed in already.
    if (q.has('login')) { if (!S.token) S.login = true; q.delete('login'); q.delete('plan'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q.toString() : '')); }
    // A code from the link: kept for checkout, and taken out of the address bar.
    const linked = (q.get('code') || '').trim();
    if (q.has('code')) {
      if (CODE_OK.test(linked)) { S.code = linked; keep.set(CODE, linked); }
      q.delete('code');
      const rest = q.toString();
      history.replaceState(null, '', location.pathname + (rest ? '?' + rest : ''));
    }
    const sid = q.get('session_id');
    if (sid) {
      history.replaceState(null, '', location.pathname);
      if (S.token) { const r = await api('POST', '/api/personal/checkout/return', { sessionId: sid }); if (r.ok) S.view = r.data.view; if (!r.ok || !['phone', 'ready', 'paused'].includes(S.view && S.view.stage)) S.checkoutState = 'processing'; }
    }
    if (S.token && S.you && S.you.linked && !S.view) S.already = true;
    // From the inbox's Settings → Change carrier: the picker, open, on the forwarding step.
    if (location.hash === '#carrier') {
      history.replaceState(null, '', location.pathname + location.search);
      if (S.view && screenOf(S.view) === 'phone') S.carrierOpen = true;
    }
    render({ focus: false });
    if (S.carrierOpen) { const c = $('#pc-carrier'); if (c) { c.focus(); c.scrollIntoView({ block: 'center' }); } }
    track('loaded');
  }
  boot();
})();
