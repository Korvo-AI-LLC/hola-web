'use strict';
/*
 * Hola's home page (built to dist/index.html by build.js). A consumer site of its own, on its own domain, for the
 * existing $5/month personal voicemail assistant that Korvo Inc. runs (korvo.ai's personal checkout: repo
 * Korvo-AI-LLC/korvo-website-2, lib/personalCheckout; the assistants themselves: repo korvo-assistants).
 * Owner's brief, Dec 10 2026 ("Caddie" brief, "except call it Hola"; the owner said it is a project with Hola), then
 * "make the hero phone a real video ... dont make it redirect to the korvo branded site", then "the people at hola want
 * it on a separate new domain". A close rebuild of the holavoicemail.com homepage's design system (yellow, indigo, mint,
 * pink, pale blue; thick black outlines, hard offset shadows; Plus Jakarta Sans) with original code, copy, mark, demo
 * and video. README.md has what was measured on the reference, what each claim rests on, and what was substituted.
 *
 * Every purchase button opens this site's own checkout, /start (src/start.js, public/js/start.js), which calls
 * korvo.ai's API from the browser. "Log in" (/login) opens the Hola app (/app): korvo.ai's own inbox app in Hola's
 * look (calls, Customize, Settings, billing). Nothing here links to korvo.ai except its legal pages (the Korvo Personal
 * Assistant Terms and Privacy Policy, which apply) and its support email. Every fact on the page is checked against
 * those Terms, the Privacy Policy and the assistants' code: change a claim only with those.
 */
const { icon, mark } = require('./icons');

const PATH = '/';
const ACCOUNT = '/start';
const BUY = `${ACCOUNT}?plan=personal`;
const LOGIN = '/login';
const SUPPORT_EMAIL = 'hello@korvo.ai';
const SUPPORT = `mailto:${SUPPORT_EMAIL}`;
// The Korvo Personal Assistant Terms and Privacy Policy apply to Hola: they are Korvo Inc.'s, kept on korvo.ai only.
const TERMS = 'https://korvo.ai/personal/terms';
const PRIVACY = 'https://korvo.ai/personal/privacy';
const VIDEO = '/media/hero.mp4';
const POSTER = '/media/hero.jpg';
// What the video's voice says, word for word (the standard greeting, transcribed Dec 10 2026). "Sam" stands in for the name.
const GREETING_TEXT = 'Hi, you’ve reached Sam’s assistant. Who’s calling, and what would you like me to pass along?';
// The showcase moves on by itself about this often. Measured on the reference, Dec 10 2026: about 6.8 s per step.
const STEP_MS = 7000;

const TITLE = 'Hola | AI voicemail that answers your missed calls. $5 a month.';
const DESCRIPTION = 'Hola answers the calls you miss, asks who’s calling and what they need, and emails you the message. Keep your number. $5 a month.';

const NAV = [
  ['Features', '#features'],
  ['How it works', '#how'],
  ['Comparison', '#compare'],
  ['Pricing', '#pricing'],
  ['FAQs', '#faq'],
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const buy = (label, where, cls) => `<a class="${cls}" href="${BUY}" data-hola-cta="${where}">${label}</a>`;

/* ── A. sticky navigation ── */
function header() {
  const links = NAV.map(([t, h]) => `<a href="${h}">${t}</a>`).join('');
  return `<header class="ho-nav" data-hola-nav>
  <a class="ho-logo" href="${PATH}" aria-label="Hola, home">${mark(36)}<span class="ho-logo__word">Hola</span></a>
  <nav class="ho-nav__links" aria-label="Sections">${links}</nav>
  <div class="ho-nav__end">
    <a class="ho-nav__login" href="${LOGIN}">Log in</a>
    ${buy('Get Hola', 'header', 'ho-pill')}
    <div class="ho-menu">
      <button type="button" class="ho-burger" aria-expanded="false" aria-controls="ho-menu" data-hola-burger>
        <span class="ho-sr" data-hola-burger-label>Open menu</span>${icon('menu', { cls: 'ho-i ho-burger__open' })}${icon('close', { cls: 'ho-i ho-burger__close' })}
      </button>
      <nav class="ho-menu__panel" id="ho-menu" aria-label="Menu" hidden data-hola-menu>
        ${links}
        <a href="${LOGIN}">Log in</a>
      </nav>
    </div>
  </div>
</header>`;
}

/* ── B. black announcement strip: the real offer, nothing temporary ── */
function strip() {
  return `<div class="ho-strip" role="region" aria-label="The offer">
  <p class="ho-strip__in">
    <span class="ho-strip__lead">${icon('sparkle', { cls: 'ho-i ho-strip__spark' })}<span>Keep your number</span></span>
    <span class="ho-strip__badge">$5/month</span>
    <span>Hola answers the calls you miss.</span>
    <span class="ho-strip__hi">Setup is guided, start to finish.</span>
    ${buy('Get Hola', 'strip', 'ho-strip__cta')}
  </p>
</div>`;
}

/* ── C. hero: the type panel, and the phone with its example call ── */
function heroPhone() {
  // A real video (public/media/hero.mp4, rendered from video/scene.html by scripts/render-hero-video.js): one example
  // call with a fictional caller, and the real standard greeting as its sound (GREETING_TEXT, shown word by word).
  // Muted and looping; /js/hola.js plays it only while it's on screen, never under reduced motion until asked.
  return `<figure class="ho-hphone" aria-labelledby="ho-hphone-cap">
  <figcaption class="ho-sr" id="ho-hphone-cap">Example video, about 17 seconds: a call from Dana Lee rings and isn’t answered; Hola picks up and says “${GREETING_TEXT}”; Dana says she’s running ten minutes late and to start without her; Hola says it will pass that along; the message is saved and emailed to you. The sound is off until you turn it on. Around the phone: a robocall hung up on, and a missed call answered by Hola.</figcaption>
  <div class="ho-hphone__rim">
    <div class="ho-hphone__body">
      <div class="ho-hphone__screen">
        <video class="ho-hvid" data-hola-video muted loop playsinline preload="metadata" poster="${POSTER}" width="600" height="1300" aria-hidden="true" tabindex="-1" disablepictureinpicture>
          <source src="${VIDEO}" type="video/mp4" />
        </video>
        <span class="ho-example ho-example--video" aria-hidden="true">Example</span>
      </div>
      <div class="ho-hphone__ctl">
        <button type="button" class="ho-round" data-hola-video-pause aria-pressed="false"><span class="ho-sr" data-hola-pause-label>Pause the example video</span>${icon('pause', { cls: 'ho-i ho-round__pause' })}${icon('play', { cls: 'ho-i ho-round__play' })}</button>
        <button type="button" class="ho-round" data-hola-video-sound aria-pressed="false" aria-describedby="ho-greeting-text"><span class="ho-sr" data-hola-sound-label>Turn the sound on to hear the real greeting</span>${icon('speakerOff', { cls: 'ho-i ho-round__off' })}${icon('speaker', { cls: 'ho-i ho-round__on' })}</button>
      </div>
    </div>
  </div>
  <div class="ho-sticker ho-sticker--a" aria-hidden="true">
    <span class="ho-sticker__ic ho-bg-pink">${icon('shield', { cls: 'ho-i' })}</span>
    <span><span class="ho-sticker__k">Robocall</span><span class="ho-sticker__v">Hung up on, politely</span></span>
  </div>
  <div class="ho-sticker ho-sticker--c" aria-hidden="true">
    <span class="ho-sticker__ic ho-bg-white">${icon('forward', { cls: 'ho-i' })}</span>
    <span><span class="ho-sticker__k">Missed call</span><span class="ho-sticker__v">Answered by Hola</span></span>
    ${icon('wave', { cls: 'ho-i ho-sticker__wave' })}
  </div>
</figure>`;
}

function hero() {
  return `<section class="ho-hero ho-dots" aria-labelledby="ho-title">
  <div class="ho-hero__in">
    <div class="ho-hero__copy">
      <p class="ho-tagpill">${icon('sparkle', { cls: 'ho-i ho-i--xs' })}AI voicemail for your own number</p>
      <h1 class="ho-h1" id="ho-title"><span class="ho-h1__1">Let it ring.</span> <span class="ho-h1__panel"><span class="ho-h1__2">Your tiny assistant has it handled.</span></span></h1>
      <p class="ho-lede">Hola answers the calls you miss, asks who’s calling and what they need, and emails you the message. You keep your number. It’s $5 a month.</p>
      <div class="ho-hero__go" data-hola-hero-cta>
        ${buy(`Get Hola${icon('arrowRight', { cls: 'ho-i' })}`, 'hero', 'ho-btn ho-btn--black ho-btn--hero')}
        <p class="ho-chips"><span>${icon('phone', { cls: 'ho-i ho-i--xs ho-c-mint' })}Keep your number</span><span>${icon('card', { cls: 'ho-i ho-i--xs ho-c-yellow' })}Cancel any time</span></p>
      </div>
      <p class="ho-curious">Curious how it works? See <a href="#how">what happens when it rings</a>, <a href="#pricing">what $5 a month gets you</a>, or <a href="#setup">how setup goes</a>.</p>
    </div>
    <div class="ho-hero__art">${heroPhone()}</div>
  </div>
</section>`;
}

/* ── D. moving feature strip. The list is read once (sr list); the moving copies are hidden from assistive tech. ── */
const TICKER = [
  ['phone', 'mint', 'Keeps your number'],
  ['forward', 'blue', 'Answers missed calls'],
  ['user', 'yellow', 'Asks who’s calling'],
  ['chat', 'pink', 'Reads the message back'],
  ['shield', 'lav', 'Hangs up on robocalls'],
  ['mail', 'mint', 'Messages by email'],
  ['note', 'blue', 'Name, number, message'],
  ['speaker', 'yellow', 'Four voices to pick from'],
  ['play', 'pink', 'Hear each voice first'],
  ['moon', 'lav', 'Answers day and night'],
  ['bot', 'mint', 'Says it’s an AI if asked'],
  ['card', 'blue', '$5 a month, cancel any time'],
];
function ticker() {
  const item = ([ic, c, t]) => `<span class="ho-tick"><span class="ho-tick__ic ho-bg-${c}">${icon(ic, { cls: 'ho-i ho-i--xs' })}</span>${t}</span>`;
  const set = TICKER.map(item).join('');
  return `<div class="ho-ticker" role="region" aria-label="What Hola does" data-hola-ticker>
  <ul class="ho-sr">${TICKER.map(([, , t]) => `<li>${t}</li>`).join('')}</ul>
  <div class="ho-ticker__track" aria-hidden="true"><div class="ho-ticker__set">${set}</div><div class="ho-ticker__set">${set}</div></div>
  <button type="button" class="ho-ticker__pause" aria-pressed="false" data-hola-ticker-pause><span class="ho-sr" data-hola-ticker-label>Pause the moving list</span>${icon('pause', { cls: 'ho-i ho-round__pause' })}${icon('play', { cls: 'ho-i ho-round__play' })}</button>
</div>`;
}

/* ── E. interactive showcase: five steps, each with its own scene on the phone. ── */
const STEPS = [
  { key: 'answer', ic: 'mic', c: 'mint', eyebrow: 'Answers for you', title: 'Picks up when you don’t',
    body: 'Your phone rings first, like always. The calls you let go are forwarded to Hola, which answers in a natural voice and says it’s your assistant.',
    sr: 'Example: an incoming call from Dana Lee, which you didn’t answer, forwarded to Hola. Hola answered.' },
  { key: 'ask', ic: 'chat', c: 'blue', eyebrow: 'Asks the questions', title: 'Gets the who and the why',
    body: 'It asks who’s calling and what they need, then reads the message back so nothing gets garbled.',
    sr: 'Example conversation: Hola gives the greeting, Dana says she’s running ten minutes late, and Hola reads the message back before saving it.' },
  { key: 'inbox', ic: 'mail', c: 'yellow', eyebrow: 'Sends the message', title: 'Waiting for you',
    body: 'Name, number and what they said, in your Hola inbox and your email within a minute or so of the call.',
    sr: 'Example email inbox with two fictional messages from Hola: Dana Lee, running ten minutes late; Marcus, asking whether the couch is still for sale.' },
  { key: 'screen', ic: 'shield', c: 'pink', eyebrow: 'Screens callers', title: 'Robocalls don’t get far',
    body: 'Recorded sales calls get a short goodbye. If a caller says it’s an emergency, Hola tells them to hang up and call 911.',
    sr: 'Example: a recorded sales call is hung up on, and a caller who says it’s an emergency is told to hang up and call 911.' },
  { key: 'settings', ic: 'sliders', c: 'lav', eyebrow: 'Your settings', title: 'Sounds the way you like',
    body: 'Pick one of four voices, and hear each one first. In the Hola app, any time.',
    sr: 'Example voice picker: four voices (Derek, Reed, Cindy, Whitney), each with a play button. A demonstration only; nothing here changes an account.' },
];

function scene(key) {
  const top = '<div class="ho-status ho-status--dark"><span>9:41</span><span class="ho-status__notch"></span><span class="ho-status__icons"><i></i><b></b></span></div>';
  const ex = '<span class="ho-example ho-example--dark">Example</span>';
  const bodies = {
    answer: `<div class="ho-sc-call">
        <span class="ho-sc-av">DL</span>
        <span class="ho-sc-name">Dana Lee</span>
        <span class="ho-sc-num">(555) 010-0142</span>
        <span class="ho-sc-live"><i></i>Hola answered ${icon('wave', { cls: 'ho-i ho-i--xs' })}</span>
        <span class="ho-sc-note">${icon('forward', { cls: 'ho-i ho-i--xs' })}You didn’t pick up · forwarded to Hola</span>
      </div>`,
    ask: `<p class="ho-sc-h">Live call · Dana Lee</p>
      <div class="ho-sc-bub ho-sc-bub--ai">${GREETING_TEXT}</div>
      <div class="ho-sc-bub ho-sc-bub--them">It’s Dana. I’m running ten minutes late, start without me.</div>
      <div class="ho-sc-bub ho-sc-bub--ai">Got it: Dana, running ten minutes late, start without her. Is that right?</div>
      <div class="ho-sc-bub ho-sc-bub--them">Yep, that’s it.</div>
      <p class="ho-sc-done">${icon('checkCircle', { cls: 'ho-i ho-i--xs' })}Message read back and saved</p>`,
    inbox: `<p class="ho-sc-h ho-sc-h--row"><span>Mail</span><span class="ho-sc-count">2 new</span></p>
      <div class="ho-sc-row is-hot"><span class="ho-sc-row__top"><b>Message from Dana Lee</b><span>6:12 PM</span></span><span class="ho-sc-row__txt">Running ten minutes late. Start without her. (555) 010-0142</span><span class="ho-sc-tag ho-bg-yellow">Hola</span></div>
      <div class="ho-sc-row"><span class="ho-sc-row__top"><b>Message from Marcus</b><span>4:40 PM</span></span><span class="ho-sc-row__txt">Is the couch still for sale? Can pick it up Saturday.</span><span class="ho-sc-tag ho-bg-yellow">Hola</span></div>`,
    screen: `<p class="ho-sc-h">Screening</p>
      <div class="ho-sc-card"><span class="ho-sc-card__ic ho-bg-pink">${icon('bot', { cls: 'ho-i ho-i--xs' })}</span><span><b>(555) 010-0163</b><span>Recorded sales call</span></span><span class="ho-sc-pill">Hung up</span></div>
      <div class="ho-sc-bub ho-sc-bub--them">Hello, this is an important message about your vehicle’s—</div>
      <div class="ho-sc-bub ho-sc-bub--ai">Thanks, but we’ll pass. Goodbye.</div>
      <div class="ho-sc-card"><span class="ho-sc-card__ic ho-bg-yellow">${icon('phone', { cls: 'ho-i ho-i--xs' })}</span><span><b>Emergency?</b><span>“Please hang up and call 911.”</span></span></div>`,
    settings: `<p class="ho-sc-h">Your voice · demo only</p>
      <p class="ho-sc-lbl">Voice</p>
      <div class="ho-sc-chips"><span>Derek</span><span>Reed</span><span class="is-on">Cindy</span><span>Whitney</span></div>
      <p class="ho-sc-lbl">Hear it first</p>
      <div class="ho-sc-field">${icon('play', { cls: 'ho-i ho-i--xs' })} Hi, you’ve reached Sam’s assistant. Who’s calling, and what would you like me to pass along?</div>
      <p class="ho-sc-small">A demonstration. Nothing here changes an account.</p>`,
  };
  return `${top}${ex}<div class="ho-sc">${bodies[key]}</div>`;
}

function showcase() {
  const cards = STEPS.map((s, i) => `<button type="button" class="ho-step${i === 0 ? ' is-on' : ''}" data-hola-step="${i}" data-accent="${s.c}" aria-pressed="${i === 0 ? 'true' : 'false'}" aria-controls="ho-demo">
        <span class="ho-step__row">
          <span class="ho-step__ic">${icon(s.ic, { cls: 'ho-i ho-i--sm' })}</span>
          <span class="ho-step__txt">
            <span class="ho-step__ey">0${i + 1} · ${s.eyebrow}</span>
            <span class="ho-step__t">${s.title}</span>
            <span class="ho-step__d"><span>${s.body}</span></span>
          </span>
        </span>
        <span class="ho-step__bar" aria-hidden="true"><i></i></span>
      </button>`).join('\n      ');
  const scenes = STEPS.map((s, i) => `<div class="ho-scene${i === 0 ? ' is-on' : ''}" data-hola-scene="${i}"${i === 0 ? '' : ' hidden'}>
            <p class="ho-sr">${s.sr}</p>
            <div aria-hidden="true">${scene(s.key)}</div>
          </div>`).join('\n          ');
  return `<section class="ho-show" id="how" aria-labelledby="ho-show-title" data-hola-show data-step-ms="${STEP_MS}">
  <div class="ho-dots ho-show__dots" aria-hidden="true"></div>
  <div class="ho-wrap ho-show__in">
    <div class="ho-head">
      <p class="ho-tagpill">${icon('sparkle', { cls: 'ho-i ho-i--xs' })}How it works</p>
      <h2 class="ho-h2 ho-h2--show" id="ho-show-title">Here’s what happens <span class="ho-hl">after it rings</span></h2>
      <p class="ho-sub">From the call you let go to the message in your email. Pick a step to see it on the phone.</p>
    </div>
    <div class="ho-show__grid">
      <div class="ho-steps" role="group" aria-label="Steps">
      ${cards}
      </div>
      <div class="ho-show__phone">
        <div class="ho-dphone" data-accent="mint" data-hola-dphone>
          <div class="ho-dphone__back" aria-hidden="true"></div>
          <div class="ho-dphone__body">
            <div class="ho-dphone__screen" id="ho-demo" role="region" aria-label="Example on the phone">
          ${scenes}
            </div>
          </div>
        </div>
        <button type="button" class="ho-walk" aria-pressed="false" data-hola-show-pause>${icon('pause', { cls: 'ho-i ho-i--xs ho-round__pause' })}${icon('play', { cls: 'ho-i ho-i--xs ho-round__play' })}<span data-hola-show-label>Pause the walkthrough</span></button>
      </div>
    </div>
    <p class="ho-center"><a class="ho-btn ho-btn--white" href="#features">See everything it does${icon('arrowRight', { cls: 'ho-i' })}</a></p>
  </div>
</section>`;
}

/* ── F. two-panel comparison ── */
function compare() {
  return `<section class="ho-sec ho-sec--gray ho-cmp" id="compare" aria-labelledby="ho-cmp-title">
  <div class="ho-wrap">
    <div class="ho-head">
      <h2 class="ho-h2" id="ho-cmp-title">Voicemail records. Hola asks questions.</h2>
      <p class="ho-sub ho-sub--gray">A beep and a recording is a fine old tradition. Hola adds a few questions and writes the answers down.</p>
    </div>
    <div class="ho-cmp__grid">
      <article class="ho-panel ho-panel--old">
        <p class="ho-panel__id">${icon('xCircle', { cls: 'ho-i ho-i--sm' })}Regular voicemail</p>
        <h3 class="ho-panel__t">Records, then waits</h3>
        <p class="ho-panel__p">It plays a greeting and a beep, records whatever the caller decides to say, and leaves you to play it back. Robocalls get recorded too.</p>
        <p class="ho-panel__beep">“Please leave a message after the tone.” <span>[beep]</span></p>
      </article>
      <article class="ho-panel ho-panel--hola">
        <p class="ho-panel__id">${icon('checkCircle', { cls: 'ho-i ho-i--sm ho-c-mint' })}Hola</p>
        <h3 class="ho-panel__t">Asks, then writes it down</h3>
        <p class="ho-panel__p">It asks who’s calling and what they need, reads the message back, and emails it to you. Robocalls get a short goodbye.</p>
        ${buy(`Get Hola, $5/month${icon('arrowRight', { cls: 'ho-i ho-i--sm' })}`, 'compare', 'ho-btn ho-btn--white ho-btn--block')}
      </article>
    </div>
  </div>
</section>`;
}

/* ── G. feature-benefit cards ── */
const FEATURES = [
  ['mic', 'mint', 'Answers like a polite person', 'It talks with callers in a natural voice, says it’s your assistant, and asks why they called. If someone asks whether it’s an AI, it says so.'],
  ['shield', 'pink', 'Hangs up on robocalls', 'Recorded sales calls get a short goodbye. Real people get asked for a message, and emergencies are told to call 911.'],
  ['note', 'blue', 'Messages you can skim', 'Each message shows up in your Hola inbox and your email, with the caller’s name, number and what they said.'],
  ['speaker', 'yellow', 'Your greeting, your pick of voice', 'Choose one of four voices and how fast it talks, and write what it says when it answers.'],
  ['phone', 'gray', 'Keeps your number', 'Nothing to switch or port. Your phone forwards the calls you miss to Hola with a short code from your phone company.'],
];
function features() {
  const card = ([ic, c, t, d]) => `<article class="ho-fcard ho-bg-${c}">
        <span class="ho-tile">${icon(ic, { cls: 'ho-i ho-i--sm' })}</span>
        <h3 class="ho-fcard__t">${t}</h3>
        <p class="ho-fcard__p">${d}</p>
      </article>`;
  return `<section class="ho-sec ho-feat" id="features" aria-labelledby="ho-feat-title">
  <div class="ho-wrap">
    <h2 class="ho-h2 ho-h2--left" id="ho-feat-title">What Hola does for five dollars a month</h2>
    <div class="ho-feat__grid">
      ${FEATURES.map(card).join('\n      ')}
    </div>
  </div>
</section>`;
}

/* ── H. the testimonial footprint, used for illustrative situations (no reviews exist to show). ── */
const USES = [
  ['cap', 'yellow', 'During class', 'Your phone buzzes halfway through a lecture. You let it go. Hola gets the name and the reason, and it’s waiting for you when class lets out.'],
  ['car', 'blue', 'While driving', 'You’re on the freeway and the phone rings. You leave it alone. Hola takes the message, so you don’t have to pull over or call back blind.'],
  ['moon', 'pink', 'When you’d rather not', 'Unknown number, dinner on the table. Let it ring. If it mattered, Hola asked what it was about and wrote it down.'],
];
function uses() {
  const card = ([ic, c, who, t]) => `<article class="ho-use">
        <p class="ho-use__t">${t}</p>
        <p class="ho-use__who"><span class="ho-use__ic ho-bg-${c}">${icon(ic, { cls: 'ho-i ho-i--sm' })}</span><span><b>${who}</b><span>Example situation</span></span></p>
      </article>`;
  return `<section class="ho-sec ho-sec--gray ho-sec--both ho-uses" aria-labelledby="ho-uses-title">
  <div class="ho-wrap">
    <div class="ho-head">
      <h2 class="ho-h2" id="ho-uses-title">Made for the calls you can’t take.</h2>
      <p class="ho-sub ho-sub--gray">Three ordinary situations. Examples, not reviews.</p>
    </div>
    <div class="ho-uses__grid">
      ${USES.map(card).join('\n      ')}
    </div>
  </div>
</section>`;
}

/* ── I. detailed comparison table ── */
const ROWS = [
  ['When someone calls', 'Answers and talks with them', 'Plays a greeting and a beep'],
  ['Who’s calling', 'Asks their name and why they called', 'Whatever they choose to say'],
  ['Getting it right', 'Reads the message back to the caller', 'No check'],
  ['Robocalls', 'Hung up on', 'Recorded'],
  ['What you get', 'A written message, in your email', 'An audio recording to play'],
  ['Emergencies', 'Tells the caller to hang up and call 911', 'Records the message'],
  ['Price', '$5 a month', 'Usually included with your plan'],
];
function table() {
  const rows = ROWS.map(([a, h, o]) => `<tr><th scope="row">${a}</th><td class="ho-tbl__hola">${icon('check', { cls: 'ho-i ho-i--xs ho-c-green' })}<span>${h}</span></td><td>${o}</td></tr>`).join('\n          ');
  return `<section class="ho-sec ho-tblsec" aria-labelledby="ho-tbl-title">
  <div class="ho-wrap ho-tblsec__in">
    <h2 class="ho-h2 ho-h2--table" id="ho-tbl-title">Hola, next to the beep</h2>
    <div class="ho-tbl__scroll" role="region" aria-labelledby="ho-tbl-title" tabindex="0">
      <div class="ho-tbl__box">
        <table class="ho-tbl">
          <thead><tr><th scope="col">What happens</th><th scope="col" class="ho-tbl__h-hola">Hola</th><th scope="col" class="ho-tbl__h-old">Regular voicemail</th></tr></thead>
          <tbody>
          ${rows}
          </tbody>
        </table>
      </div>
    </div>
    <p class="ho-center">${buy(`Get Hola for $5 a month <span aria-hidden="true">→</span>`, 'table', 'ho-textcta')}</p>
  </div>
</section>`;
}

/* ── J. the cream card section, used as a setup guide (no press or directory listings exist to show) ── */
const SETUP = [
  ['phone', 'mint', 'Keep your number', 'Step 1 · Your phone', 'Nothing to switch or port. Hola gets a number of its own behind the scenes.', null],
  ['card', 'yellow', 'Subscribe', 'Step 2 · $5 a month', 'Your first name and email, then $5 by card. Your line is set up while you do it.', BUY],
  ['forward', 'blue', 'Turn on forwarding', 'Step 3 · Guided', 'After checkout we show the code for your phone company. Dial it once, so the calls you miss go to Hola.', null],
  ['phone', 'pink', 'Make a test call', 'Step 4 · Check it', 'Call yourself from another phone and let it ring. Setup says verified once a call reaches Hola.', null],
  ['mail', 'lav', 'Read your messages', 'Step 5 · Inbox', 'Every message lands in your Hola inbox and your email, with the caller’s name, number and what they said.', null],
  ['sliders', 'mint', 'Make it yours', 'Step 6 · The Hola app', 'Pick your assistant’s voice, speed and greeting in the Hola app. Whenever you get around to it.', LOGIN],
];
function setup() {
  const card = ([ic, c, t, k, d, href]) => {
    const inner = `<span class="ho-gcard__top"><span class="ho-gcard__ic ho-bg-${c}">${icon(ic, { cls: 'ho-i ho-i--sm' })}</span>${href ? `<span class="ho-gcard__go">${icon('arrowUpRight', { cls: 'ho-i ho-i--xs' })}</span>` : ''}</span>
        <span class="ho-gcard__t">${t}</span>
        <span class="ho-gcard__k">${k}</span>
        <span class="ho-gcard__d">${d}</span>`;
    return href
      ? `<a class="ho-gcard ho-gcard--link" href="${href}"${href === BUY ? ' data-hola-cta="setup"' : ''}>${inner}</a>`
      : `<div class="ho-gcard">${inner}</div>`;
  };
  return `<section class="ho-sec ho-sec--cream ho-setup" id="setup" aria-labelledby="ho-setup-title">
  <div class="ho-wrap">
    <div class="ho-head">
      <p class="ho-tagpill">${icon('sparkle', { cls: 'ho-i ho-i--xs' })}Setup</p>
      <h2 class="ho-h2" id="ho-setup-title">From checkout to your first message.</h2>
      <p class="ho-sub">You set it up once, and every step is shown to you as you go. Here’s the whole thing.</p>
    </div>
    <div class="ho-setup__grid">
      ${SETUP.map(card).join('\n      ')}
    </div>
    <p class="ho-setup__foot"><span>Already set up? Your calls, voice and settings are in the Hola app.</span><a class="ho-btn ho-btn--white ho-btn--sm" href="${LOGIN}">${icon('user', { cls: 'ho-i ho-i--sm' })}Open my inbox</a></p>
  </div>
</section>`;
}

/* ── K. FAQ ── */
const FAQ_GENERAL = [
  ['What does Hola do?',
    'When you don’t answer a call, your phone forwards it to Hola. Hola answers, says it’s your assistant, asks who’s calling and what they need, reads the message back, and saves it. Robocalls get hung up on, and a caller who says it’s an emergency is told to hang up and call 911. It’s an AI, and says so if a caller asks.'],
  ['Can I keep my phone number?',
    'Yes. Your number stays exactly as it is, and your phone still rings first. Hola has a number of its own behind the scenes, and your phone forwards the calls you don’t answer to it.'],
  ['How does forwarding setup work?',
    'After checkout we show you Hola’s number and the forwarding code for your phone company. Dial it once, then call yourself from another phone to check it works. If your phone company can’t forward only the calls you miss, tell us within 14 days of your first payment and we refund it.'],
  ['Where do I find messages?',
    'In the Hola app’s inbox, and in your email. Each one has the caller’s name, number and message, and arrives as soon as the call ends.'],
  ['Is there an app to download?',
    'Nothing from an app store. Hola works through your phone’s own call forwarding. The Hola app is on this site (Log in): your calls, your assistant’s voice and greeting, and settings. Add it to your Home Screen to get a notification for each new message.'],
];
const FAQ_PRICING = [
  ['What does the $5/month plan include?',
    'The assistant and its own number, answering the calls your phone forwards, every message in your Hola inbox and emailed to you, and a choice of four voices. $5 a month, charged when you subscribe and then monthly. No setup fee.'],
  ['How do I cancel, and what about my data?',
    'Cancel any time in the Hola app (Settings, then Manage billing), or email hello@korvo.ai. It keeps working to the end of the month you paid for. Your messages are kept while your account is open; to get a copy of your information, correct it, delete it or close your account, email hello@korvo.ai. Closing your account deletes your account, settings and messages within 30 days, apart from billing records the law requires us to keep.'],
];
function faq() {
  const q = ([qq, a], i, grp) => `<details class="ho-q">
          <summary><span>${qq}</span><span class="ho-q__plus" aria-hidden="true">${icon('plus', { cls: 'ho-i ho-i--sm' })}</span></summary>
          <div class="ho-q__a"><p>${a}</p></div>
        </details>`;
  const group = (title, list) => `<div class="ho-faqbox">
        <p class="ho-faqbox__t">${title}</p>
        ${list.map(q).join('\n        ')}
      </div>`;
  return `<section class="ho-sec ho-sec--blue ho-sec--both ho-faq" id="faq" aria-labelledby="ho-faq-title">
  <div class="ho-faq__in">
    <div class="ho-head ho-head--tight">
      <h2 class="ho-h2" id="ho-faq-title">Questions, answered.</h2>
      <p class="ho-eyebrow">No hold music</p>
    </div>
    ${group('The basics', FAQ_GENERAL)}
    <div class="ho-priv">
      <h3 class="ho-priv__t">Privacy</h3>
      <p>Hola doesn’t keep recordings of call audio. It keeps your messages so you can read them, and may keep transcripts of calls. We don’t sell your information or your callers’, or use it for ads. The full details are in the <a href="${PRIVACY}">Privacy Policy</a>.</p>
    </div>
    ${group('Pricing', FAQ_PRICING)}
    <p class="ho-eyebrow ho-eyebrow--more">More questions? We read every email.</p>
    <p class="ho-center"><a class="ho-btn ho-btn--black ho-btn--md" href="${SUPPORT}">Email ${SUPPORT_EMAIL}${icon('arrowRight', { cls: 'ho-i ho-i--sm' })}</a></p>
  </div>
</section>`;
}

/* ── L. closing conversion section (the Pricing link lands here) ── */
function closing() {
  return `<section class="ho-close" id="pricing" aria-labelledby="ho-close-title">
  <div class="ho-close__blob" aria-hidden="true"></div>
  <div class="ho-close__in">
    <h2 class="ho-h2 ho-h2--close" id="ho-close-title">Missed a call?<br />Hola didn’t.</h2>
    <p class="ho-close__p">Hola is $5 a month, charged when you subscribe and then monthly. Keep your number. Cancel any time.</p>
    <div class="ho-close__go" data-hola-close-cta>
      ${buy(`<span class="ho-badge__ic">${icon('phone', { cls: 'ho-i' })}</span><span><span class="ho-badge__k">$5 a month</span><span class="ho-badge__v">Get Hola</span></span>`, 'closing', 'ho-badge ho-badge--black')}
      <a class="ho-badge ho-badge--white" href="${LOGIN}"><span class="ho-badge__ic">${icon('user', { cls: 'ho-i' })}</span><span><span class="ho-badge__k">Already have it?</span><span class="ho-badge__v">Open your inbox</span></span></a>
    </div>
    <p class="ho-close__row"><span>$5 a month</span><span aria-hidden="true">•</span><span>No setup fee</span><span aria-hidden="true">•</span><span>Cancel any time</span></p>
    <p class="ho-close__who">Hola is made by Korvo Inc. Your card statement and Stripe’s receipts say Korvo.</p>
  </div>
</section>`;
}

/* ── M. footer ── */
function footer() {
  const col = (t, links) => `<div class="ho-foot__col"><p class="ho-foot__h">${t}</p><ul>${links.map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></div>`;
  return `<footer class="ho-foot">
  <div class="ho-foot__grid">
    <div class="ho-foot__brand">
      <a class="ho-logo" href="${PATH}" aria-label="Hola, home">${mark(36)}<span class="ho-logo__word">Hola</span></a>
      <p>Hola answers the calls you miss and emails you the messages. It is very calm about it.</p>
    </div>
    ${col('Product', NAV)}
    ${col('Account', [['Get Hola', BUY], ['Log in', LOGIN], ['How setup works', '#setup']])}
    ${col('Support', [[SUPPORT_EMAIL, SUPPORT], ['Terms', TERMS], ['Privacy Policy', PRIVACY]])}
  </div>
  <div class="ho-foot__legal">
    <p>© 2026 Korvo Inc. All rights reserved.</p>
    <p>Hola is a product of Korvo Inc., Provo, Utah. The Korvo Personal Assistant Terms and Privacy Policy apply.</p>
  </div>
</footer>`;
}

const FAVICON = '/images/favicon.svg';

/* The whole page. siteUrl: the site's own address, for the canonical link and the share card (build.js passes it:
   SITE_URL, else Vercel's production address); without one they're left out. */
function render({ siteUrl = '' } = {}) {
  const url = siteUrl ? `${siteUrl.replace(/\/+$/, '')}/` : '';
  return `<!doctype html>
<html lang="en" class="ho-nojs">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${TITLE}</title>
  <meta name="description" content="${DESCRIPTION}" />
  ${url ? `<link rel="canonical" href="${url}" />` : ''}
  <meta name="theme-color" content="#ffffff" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Hola" />
  <meta property="og:title" content="Let it ring. Your tiny assistant has it handled." />
  <meta property="og:description" content="${DESCRIPTION}" />
  ${url ? `<meta property="og:url" content="${url}" />` : ''}
  ${url ? `<meta property="og:image" content="${url}media/hero.jpg" />` : ''}
  <meta name="twitter:card" content="summary" />
  <link rel="icon" href="${FAVICON}" type="image/svg+xml" />
  <link rel="preload" href="/fonts/plus-jakarta-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="/css/hola.css" />
  <link rel="stylesheet" href="/css/exit-offer.css" />
  <script src="/js/hola.js" defer></script>
  <script src="/js/exit-offer.js" data-page="home" defer></script>
</head>
<body class="ho">
  <a class="ho-skip" href="#main">Skip to content</a>
  ${header()}
  ${strip()}
  <main id="main">
    ${hero()}
    ${ticker()}
    ${showcase()}
    ${compare()}
    ${features()}
    ${uses()}
    ${table()}
    ${setup()}
    ${faq()}
    ${closing()}
  </main>
  ${footer()}
  <p class="ho-sr" id="ho-greeting-text">The video’s voice is the real greeting: “${GREETING_TEXT}” Sam stands in for your first name.</p>
</body>
</html>`;
}

module.exports = { path: PATH, render, BUY, LOGIN, ACCOUNT, TERMS, PRIVACY, SUPPORT_EMAIL, VIDEO, POSTER, GREETING_TEXT, STEP_MS, STEPS, ROWS, FAQ: [...FAQ_GENERAL, ...FAQ_PRICING], esc, header, footer };
