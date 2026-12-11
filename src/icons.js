'use strict';
/*
 * Hola (korvo.ai/hola): the page's small line icons and its mark, as inline SVG written for this page. Every icon is
 * decorative (aria-hidden): the text beside it says the same thing. 24×24 grid, 2px round strokes in currentColor.
 */

const P = {
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z"/><path d="M12 8.5v4"/><path d="M12 15.5h.01"/>',
  note: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h6"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  phone: '<path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>',
  forward: '<path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/><path d="M15 3h6v6"/><path d="m21 3-5.5 5.5"/>',
  inbox: '<path d="M3.5 13.5 6 5h12l2.5 8.5V19h-17z"/><path d="M3.5 13.5H8l1.5 2.5h5l1.5-2.5h4.5"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
  sparkle: '<path d="M12 3.5 13.6 9l5.4 1.5-5.4 1.6L12 17.5l-1.6-5.4L5 10.5 10.4 9z"/><path d="M18.5 15.5 19 17l1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5z"/><path d="M5.5 3.5 6 5l1.5.5L6 6l-.5 1.5L5 6l-1.5-.5L5 5z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5.5-6"/>',
  xCircle: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowUpRight: '<path d="M7 17 17 7M9 7h8v8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  pause: '<path d="M8.5 5.5v13M15.5 5.5v13"/>',
  speaker: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  speakerOff: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  tag: '<path d="M3.5 12.5V4h8.5l8.5 8.5-8 8z"/><circle cx="8" cy="8.5" r="1.3"/>',
  bell: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5z"/><path d="M10 20.5h4"/>',
  card: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  cap: '<path d="m2.5 9.5 9.5-5 9.5 5-9.5 5z"/><path d="M6.5 11.5v4.5c1.5 1.5 3.5 2.5 5.5 2.5s4-1 5.5-2.5v-4.5"/><path d="M21.5 9.5v5"/>',
  car: '<path d="M5 16.5V12l2-5h10l2 5v4.5"/><path d="M3.5 12h17v4.5h-17z"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  bot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4.5V8"/><circle cx="12" cy="4" r="1"/><path d="M9.5 13h.01M14.5 13h.01"/><path d="M9.5 16h5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  phoneOff: '<path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/><path d="M3 3l18 18"/>',
  wave: '<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2"/>',
  chat: '<path d="M4.5 5h15v11h-9l-4.5 3.5V16h-1.5z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/>',
  home: '<path d="M4 11 12 4.5l8 6.5v9H4z"/><path d="M10 20v-5.5h4V20"/>',
};

/* An icon: decorative, sized by CSS (the class) or by `size`. */
function icon(name, { cls = 'ho-i', size } = {}) {
  const body = P[name];
  if (!body) throw new Error(`hola icon: unknown ${name}`);
  const dims = size ? ` width="${size}" height="${size}"` : '';
  return `<svg class="${cls}" viewBox="0 0 24 24"${dims} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

/* Hola's mark: a small desk telephone with a deadpan face, on a black tile. Drawn for this page. */
function mark(size = 36) {
  return `<svg class="ho-mark" viewBox="0 0 36 36" width="${size}" height="${size}" aria-hidden="true" focusable="false">
  <rect width="36" height="36" rx="10" fill="#000"/>
  <path d="M8.5 13.5c0-3 4.3-5 9.5-5s9.5 2 9.5 5" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>
  <rect x="6.5" y="12" width="5" height="3.6" rx="1.6" fill="#fff"/>
  <rect x="24.5" y="12" width="5" height="3.6" rx="1.6" fill="#fff"/>
  <path d="M10.5 17.5h15l1.8 9.5a1.5 1.5 0 0 1-1.5 1.8H10.2a1.5 1.5 0 0 1-1.5-1.8z" fill="#FFE66D"/>
  <circle cx="15" cy="21.6" r="1.25" fill="#000"/>
  <circle cx="21" cy="21.6" r="1.25" fill="#000"/>
  <path d="M15.6 25.2h4.8" stroke="#000" stroke-width="1.5" stroke-linecap="round"/>
</svg>`;
}

module.exports = { icon, mark, ICONS: Object.keys(P) };
