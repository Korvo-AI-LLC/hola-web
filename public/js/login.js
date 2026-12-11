/*
 * Hola's Log In (/login; the frame is src/login.js): korvo.ai/app's sign-in for a Hola buyer. Hand-written (korvo.ai's
 * /app is a whole back office; this is only its sign-in part, with the same routes):
 *   log in              POST /api/auth/login { username, password, portal: 'either' } → the inbox (/app), or where the app
 *                       sent them from (sessionStorage hola.next), or setup (/start) when the account has no line yet
 *   forgot              POST /api/auth/forgot { username }: korvo.ai emails a link back to this page (/login#link=…)
 *   #link=<token>       POST /api/auth/link/check, then /api/auth/link/redeem { token, password }: a new password, signed in
 * Only a buyer's own account signs in here: korvo.ai refuses a Korvo team account from this site, and so does this page.
 * The session is the one /start and /app use (localStorage holaSession).
 */
(function () {
  'use strict';
  const API = ((document.querySelector('meta[name="hola-api"]') || {}).content || 'https://korvo.ai').replace(/\/+$/, '');
  const KEY = 'holaSession';
  const $ = (s, r) => (r || document).querySelector(s);
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ESC[c]);
  const brand = (s) => String(s || '').replace(/\bKorvo Personal Assistant\b/g, 'Hola').replace(/\bKorvo Personal\b/g, 'Hola');
  const keep = {
    get(k) { try { return localStorage.getItem(k) || ''; } catch (_) { return ''; } },
    set(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (_) { /* private mode */ } },
  };
  const session = {
    get(k) { try { return sessionStorage.getItem(k) || ''; } catch (_) { return ''; } },
    take(k) { let v = ''; try { v = sessionStorage.getItem(k) || ''; sessionStorage.removeItem(k); } catch (_) { v = ''; } return v; },
  };
  document.documentElement.classList.remove('ho-nojs');
  const main = $('#pc-main');
  const ARROW = '<span class="kv-btn__arrow" aria-hidden="true"><svg class="kv-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>';
  const S = { mode: 'login', note: session.take('hola.note'), err: '', busy: false, email: '', token: '', sent: false };

  async function api(method, url, body, token) {
    try {
      const res = await fetch(API + url, { method, cache: 'no-store', headers: Object.assign(token ? { Authorization: 'Bearer ' + token } : {}, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok, status: res.status, data, error: res.ok ? '' : brand(data.error) || 'Something went wrong. Try again.' };
    } catch (_) {
      return { ok: false, status: 0, data: {}, error: 'Can’t reach Hola right now. Check your connection and try again.' };
    }
  }

  /* Where to go once signed in: back to where the app or setup sent them (only this site's own pages), else the inbox,
     or setup when the account has no line yet. */
  async function goOn(token) {
    const next = session.take('hola.next');
    if (/^\/(app|start)(#[A-Za-z0-9/_-]{1,80})?$/.test(next)) { location.replace(next); return; }
    const me = await api('GET', '/api/personal/me', null, token);
    if (me.ok && !me.data.view && !(me.data.you && me.data.you.linked)) { location.replace('/start'); return; }
    location.replace('/app');
  }
  async function signedIn(data) {
    // Only a buyer's own account (korvo.ai refuses a team account from this site too).
    if (!data.token || !data.user || data.user.role !== 'consumer') {
      if (data.token) await api('POST', '/api/auth/logout', {}, data.token);
      S.busy = false; S.err = 'That email is a Korvo team account, which can’t sign in here. Log in with the email you used for Hola.'; draw(); return;
    }
    keep.set(KEY, data.token);
    await goOn(data.token);
  }

  function field(id, label, attrs) {
    return `<div class="kv-field"><label for="${id}">${label}</label><input id="${id}" ${attrs}></div>`;
  }
  const errBox = () => `<p class="pc-err" id="pc-form-err" role="alert" tabindex="-1">${esc(S.err)}</p>`;
  const submit = (label, busyLabel) => `<button type="submit" class="kv-btn kv-btn--primary kv-btn--block"${S.busy ? ' disabled' : ''}>${S.busy ? busyLabel : label}${S.busy ? '' : ARROW}</button>`;

  function draw(focus) {
    let body = '';
    if (S.mode === 'login') {
      body = `<div class="pc-card"><h2>Log in</h2>${S.note ? `<p>${esc(S.note)}</p>` : '<p>Your calls, your assistant, your settings.</p>'}
        <form id="lg-form" novalidate>
          ${field('lg-email', 'Email', `name="email" type="email" autocomplete="username" inputmode="email" maxlength="100" required value="${esc(S.email)}"`)}
          ${field('lg-pw', 'Password', 'name="password" type="password" autocomplete="current-password" maxlength="200" required')}
          ${errBox()}${submit('Log in', 'Logging in…')}
        </form>
        <p class="pc-alt"><button type="button" class="pc-link" data-go="forgot">Forgot your password?</button></p>
        <p class="pc-alt">New to Hola? <a href="/start?plan=personal">Get started</a></p></div>`;
    } else if (S.mode === 'forgot') {
      body = S.sent
        ? `<div class="pc-card"><h2>Check your email</h2><p>If <b>${esc(S.email)}</b> has a Hola account, a link to choose a new password is on its way. It can take a minute; check spam too.</p>
          <p class="pc-alt"><button type="button" class="pc-link" data-go="login">Back to log in</button></p></div>`
        : `<div class="pc-card"><h2>Forgot your password?</h2><p>We’ll email you a link to choose a new one.</p>
          <form id="lg-forgot" novalidate>${field('lg-femail', 'Email', `name="email" type="email" autocomplete="username" inputmode="email" maxlength="100" required value="${esc(S.email)}"`)}
          ${errBox()}${submit('Email me a link', 'Sending…')}</form>
          <p class="pc-alt"><button type="button" class="pc-link" data-go="login">Back to log in</button></p></div>`;
    } else if (S.mode === 'link') {
      body = `<div class="pc-card"><h2>Choose a password</h2><p>${S.email ? `For <b>${esc(S.email)}</b>. ` : ''}At least 8 characters.</p>
        <form id="lg-link" novalidate>
          <input type="text" name="username" autocomplete="username" value="${esc(S.email)}" hidden>
          ${field('lg-new', 'New password', 'name="password" type="password" autocomplete="new-password" minlength="8" maxlength="200" required')}
          ${errBox()}${submit('Save and log in', 'Saving…')}</form></div>`;
    } else if (S.mode === 'badlink') {
      body = `<div class="pc-card"><h2>That link doesn’t work</h2><p>${esc(S.err || 'It may have expired or already been used.')}</p>
        <p class="pc-alt"><button type="button" class="pc-link" data-go="forgot">Email me a new link</button></p>
        <p class="pc-alt"><button type="button" class="pc-link" data-go="login">Log in</button></p></div>`;
    }
    main.innerHTML = `<h1 class="kv-h1">Hey, you’re back. <em>Your calls are here.</em></h1>${body}`;
    if (focus) { const f = $('#pc-form-err', main); const i = main.querySelector('input:not([hidden])'); if (S.err && f && f.textContent) f.focus(); else if (i) i.focus(); }
  }

  main.addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]');
    if (!go) return;
    S.mode = go.dataset.go; S.err = ''; S.sent = false; S.busy = false;
    draw(true);
  });
  main.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (S.busy) return;
    const f = e.target;
    if (f.id === 'lg-form') {
      S.email = f.email.value.trim();
      if (!S.email || !f.password.value) { S.err = 'Add your email and password.'; return draw(true); }
      S.busy = true; S.err = ''; draw();
      const r = await api('POST', '/api/auth/login', { username: S.email, password: f.password.value, portal: 'either' });
      if (r.ok) return signedIn(r.data);
      S.busy = false; S.err = r.status === 401 ? 'That email and password don’t match.' : r.error; draw(true);
    } else if (f.id === 'lg-forgot') {
      S.email = f.email.value.trim();
      if (!S.email) { S.err = 'Add your email.'; return draw(true); }
      S.busy = true; S.err = ''; draw();
      const r = await api('POST', '/api/auth/forgot', { username: S.email });
      S.busy = false;
      if (!r.ok) { S.err = r.error; return draw(true); }
      S.sent = true; draw(true);
    } else if (f.id === 'lg-link') {
      const pw = f.password.value;
      if (pw.length < 8) { S.err = 'Use at least 8 characters.'; return draw(true); }
      S.busy = true; S.err = ''; draw();
      const r = await api('POST', '/api/auth/link/redeem', { token: S.token, password: pw });
      if (r.ok) return signedIn(r.data);
      S.busy = false; S.err = r.error;
      if (r.data && r.data.teamAccount) { S.mode = 'login'; }
      draw(true);
    }
  });

  async function boot() {
    const m = /^#link=([A-Za-z0-9_-]{10,200})$/.exec(location.hash);
    if (m) {
      history.replaceState(null, '', location.pathname);
      S.token = m[1];
      const r = await api('POST', '/api/auth/link/check', { token: S.token });
      if (r.ok) { S.mode = 'link'; S.email = r.data.username || ''; } else { S.mode = 'badlink'; S.err = r.error; }
      return draw(true);
    }
    const token = keep.get(KEY);
    if (token) {
      // Already signed in on this device: straight on, unless that sign-in has ended.
      const me = await api('GET', '/api/personal/me', null, token);
      if (me.ok) return goOn(token);
      if (me.status === 401 || me.status === 403) keep.set(KEY, '');
    }
    draw(false);
  }
  boot();
})();
