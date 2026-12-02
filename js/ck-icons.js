// Chef's Kiss icons (1 Dec 2026): small drawn icons for the table and the phone, in place of emoji,
// so they look the same on every device. Each one takes the text colour (currentColor) and sits on
// the text line (class "ck-ico"; size and alignment in css/chefskiss.css).
const svg = (body, view = '0 0 24 24') => `<svg class="ck-ico" viewBox="${view}" aria-hidden="true">${body}</svg>`;
const line = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';

export const ICON = {
  kiss: svg('<path d="M2 17C10 6 20 2 26 7c3 2 4 3 6 3s3-1 6-3c6-5 16-1 24 10-7 11-17 17-30 17S9 28 2 17Z" fill="currentColor"/><path d="M5 17c8 3 18 4 27 4s19-1 27-4" stroke="rgba(0,0,0,.25)" stroke-width="2.4" fill="none"/>', '0 0 64 36'),
  pencil: svg(`<path d="M4 20l1-4.5L16 4.5a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19 4 20Z" ${line}/><path d="M14 6.5l3.5 3.5" ${line}/>`),
  sparkle: svg('<path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9Z" fill="currentColor"/><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z" fill="currentColor"/>'),
  bulb: svg(`<path d="M9 17.5h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z" ${line}/>`),
  timer: svg(`<circle cx="12" cy="13.5" r="7.5" ${line}/><path d="M12 13.5V9.5M10 2.5h4M18.5 6.5l1.3-1.3" ${line}/>`),
  hourglass: svg(`<path d="M6.5 3h11M6.5 21h11M7.5 3c0 5 9 5 9 9s-9 4-9 9M16.5 3c0 5-9 5-9 9s9 4 9 9" ${line}/>`),
  check: svg(`<path d="M5 12.5l4.5 4.5L19 7.5" ${line} stroke-width="2.8"/>`),
  trophy: svg(`<path d="M8 4h8v5a4 4 0 0 1-8 0Z M8 6H4.5c0 3 1.5 4.5 3.7 4.8M16 6h3.5c0 3-1.5 4.5-3.7 4.8M12 13v4M8.5 20.5h7M9.5 17h5v3.5h-5Z" ${line}/>`),
  hat: svg('<path d="M7 15.5a4.2 4.2 0 0 1 .4-8.4 5 5 0 0 1 9.2 0 4.2 4.2 0 0 1 .4 8.4Z" fill="currentColor"/><path d="M7.5 17h9v2.2a1.3 1.3 0 0 1-1.3 1.3H8.8a1.3 1.3 0 0 1-1.3-1.3Z" fill="currentColor"/>'),
  star: svg('<path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8Z" fill="currentColor"/>'),
  up: svg(`<path d="M12 19V5M6 11l6-6 6 6" ${line} stroke-width="2.6"/>`),
  close: svg(`<path d="M6 6l12 12M18 6L6 18" ${line} stroke-width="2.6"/>`),
};
