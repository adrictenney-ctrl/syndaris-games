// Chef's Kiss on the table (1 Dec 2026): a 1950s diner. Every seat has a dinner plate in front of it
// that fills up as that player wins Chef's Kisses (a burger, fries, a pickle, onion rings, ketchup:
// a full plate is the target), with their Ingredient Card lying on it once they've played. Diner
// things sit in the table's corners. All drawn here, top down, as SVG (no images, no emoji).

// The food, in the order it lands on the plate.
const FOOD = [
  // a burger: lettuce, a corner of cheese, a sesame bun
  `<g class="f f1"><circle cx="43" cy="49" r="19" fill="#5d9e3a"/><path d="M43 30l3 2 3-1 2 3 3 0 1 3 3 1 0 3 2 2-1 3 2 3-2 2 1 3-2 2 0 3-3 1-1 3-3 0-2 3-3-1-3 2-3-2-3 1-2-3-3 0-1-3-3-1 0-3-2-2 1-3-2-3 2-2-1-3 2-2 0-3 3-1 1-3 3 0 2-3 3 1z" fill="#79bd4b"/><rect x="27" y="33" width="32" height="32" rx="3" fill="#f5b52e" transform="rotate(14 43 49)"/><circle cx="43" cy="49" r="16" fill="url(#ckdBun)"/><g fill="#fff4dc"><ellipse cx="37" cy="42" rx="1.6" ry=".9" transform="rotate(-30 37 42)"/><ellipse cx="46" cy="40" rx="1.6" ry=".9" transform="rotate(20 46 40)"/><ellipse cx="51" cy="47" rx="1.6" ry=".9" transform="rotate(70 51 47)"/><ellipse cx="41" cy="50" rx="1.6" ry=".9" transform="rotate(-10 41 50)"/><ellipse cx="35" cy="55" rx="1.6" ry=".9" transform="rotate(40 35 55)"/><ellipse cx="47" cy="56" rx="1.6" ry=".9" transform="rotate(-50 47 56)"/></g><ellipse cx="38" cy="43" rx="7" ry="4" fill="#fff" opacity=".22" transform="rotate(-30 38 43)"/></g>`,
  // fries in a striped paper boat
  `<g class="f f2"><g transform="rotate(-18 70 64)"><g fill="#f2c14e" stroke="#d89a2b" stroke-width=".6"><rect x="60" y="50" width="3.4" height="15" rx="1"/><rect x="64" y="47" width="3.4" height="18" rx="1" transform="rotate(6 66 56)"/><rect x="68" y="49" width="3.4" height="16" rx="1"/><rect x="72" y="46" width="3.4" height="19" rx="1" transform="rotate(-7 74 55)"/><rect x="76" y="50" width="3.4" height="15" rx="1"/></g><path d="M57 60h26l-3 13H60z" fill="#fff"/><path d="M60 60h4l1 13h-4zM68 60h4v13h-4zM76 60h4l-1 13h-4z" fill="#d8242c"/><path d="M57 60h26" stroke="#b81b23" stroke-width="1.2"/></g></g>`,
  // a pickle spear
  `<g class="f f3"><g transform="rotate(32 30 72)"><rect x="16" y="67" width="28" height="10" rx="5" fill="#5e8c2f"/><rect x="18" y="69.5" width="24" height="5" rx="2.5" fill="#a9c96a"/><g fill="#e8efc9"><circle cx="23" cy="72" r=".9"/><circle cx="28" cy="72" r=".9"/><circle cx="33" cy="72" r=".9"/><circle cx="38" cy="72" r=".9"/></g></g></g>`,
  // two onion rings
  `<g class="f f4"><circle cx="72" cy="33" r="8.5" fill="none" stroke="#b9772a" stroke-width="6.4"/><circle cx="72" cy="33" r="8.5" fill="none" stroke="#e6a54c" stroke-width="4.6"/><circle cx="64" cy="27" r="7.5" fill="none" stroke="#b9772a" stroke-width="6"/><circle cx="64" cy="27" r="7.5" fill="none" stroke="#efb85d" stroke-width="4.2"/></g>`,
  // a little dish of ketchup
  `<g class="f f5"><circle cx="26" cy="30" r="8.6" fill="#fff" stroke="#d9d2c4" stroke-width=".8"/><circle cx="26" cy="30" r="6.4" fill="#cf1f28"/><ellipse cx="24" cy="28" rx="2.4" ry="1.4" fill="#fff" opacity=".45"/></g>`,
];
export const FOOD_COUNT = FOOD.length;

// How much food is on a player's plate: a full plate (all of it) is the target.
export function servings(score, target) {
  if (!score) return 0;
  if (!target) return Math.min(FOOD.length, score);
  return Math.min(FOOD.length, Math.ceil(score * FOOD.length / target));
}

// The plate in front of a seat (its rim in the seat's colour).
export const DISH = `<div class="ck-dish" aria-hidden="true"><svg viewBox="0 0 100 100">
  <defs><radialGradient id="ckdBun" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#f3b866"/><stop offset=".6" stop-color="#d98a36"/><stop offset="1" stop-color="#b26a22"/></radialGradient></defs>
  <circle cx="50" cy="54" r="47" fill="rgba(60,30,10,.26)"/>
  <circle cx="50" cy="50" r="47" fill="#fdfbf6" stroke="#c9bca4" stroke-width="1.4"/>
  <circle cx="50" cy="50" r="43" fill="none" style="stroke:var(--seat-color)" stroke-width="2.4"/>
  <circle cx="50" cy="50" r="40.2" fill="none" style="stroke:var(--seat-color)" stroke-width=".8" opacity=".55"/>
  <circle cx="50" cy="50" r="34" fill="#f5f0e6"/>
  <ellipse cx="36" cy="30" rx="16" ry="7" fill="#fff" opacity=".6" transform="rotate(-35 36 30)"/>
  ${FOOD.slice().reverse().join('')}
</svg><i class="ck-dish-card"><svg viewBox="0 0 64 36"><path d="M2 17C10 6 20 2 26 7c3 2 4 3 6 3s3-1 6-3c6-5 16-1 24 10-7 11-17 17-30 17S9 28 2 17Z"/></svg></i></div>`;

// Put a plate in front of every seat that hasn't got one (the seats are rebuilt when the game changes).
export function ensureDishes(felt) {
  felt.querySelectorAll(':scope > .seat').forEach(seat => {
    if (seat.querySelector('.ck-dish')) return;
    seat.querySelector('.plate')?.insertAdjacentHTML('beforebegin', DISH);
  });
}

// The plates during a game: food for each player's Kisses, and their card once they've played.
export function setDishes(felt, g) {
  ensureDishes(felt);
  felt.querySelectorAll(':scope > .seat').forEach((seat, i) => {
    const dish = seat.querySelector('.ck-dish');
    if (!dish) return;
    const n = g ? servings(g.scores?.[i] || 0, g.settings?.target) : 0;
    dish.querySelectorAll('.f').forEach((f, k) => f.classList.toggle('on', Number(f.classList[1].slice(1)) <= n));
    const played = !!g && g.phase === 'play' && (g.apprentices || []).includes(i) && !!g.subs?.[i]?.length;
    dish.classList.toggle('played', played);
    dish.classList.toggle('chef', !!g && g.chef === i && g.phase !== 'over');
  });
}

// ---------------------------------------------------------------- the things on the table
const SHAKE = `<svg viewBox="0 0 100 100"><defs><pattern id="ckdStraw" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#fff"/><rect width="3" height="6" fill="#d8242c"/></pattern></defs>
  <circle cx="50" cy="53" r="46" fill="rgba(60,30,10,.18)"/>
  <circle cx="50" cy="50" r="46" fill="#e9f0f1" stroke="#b7c5c8" stroke-width="1.4"/>
  <circle cx="50" cy="50" r="40" fill="#f6b3c2"/><circle cx="50" cy="50" r="40" fill="none" stroke="#e98ea3" stroke-width="2"/>
  <g fill="#fff" stroke="#e4dcd8" stroke-width="1.1">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => { const r = Math.PI * a / 180; return `<circle cx="${(50 + 17 * Math.cos(r)).toFixed(1)}" cy="${(50 + 17 * Math.sin(r)).toFixed(1)}" r="10.5"/>`; }).join('')}${[22, 112, 202, 292].map(a => { const r = Math.PI * a / 180; return `<circle cx="${(50 + 9 * Math.cos(r)).toFixed(1)}" cy="${(50 + 9 * Math.sin(r)).toFixed(1)}" r="8"/>`; }).join('')}<circle cx="50" cy="50" r="7"/></g>
  <rect x="53" y="10" width="7" height="44" rx="3.5" fill="url(#ckdStraw)" transform="rotate(42 56 40)" stroke="#c9c2bd" stroke-width=".6"/>
  <circle cx="50" cy="50" r="6.4" fill="#d81e2f"/><ellipse cx="48" cy="48" rx="2.2" ry="1.4" fill="#fff" opacity=".6"/>
  <path d="M51 45c3-6 8-9 13-9" fill="none" stroke="#5a3a1c" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M14 34a40 40 0 0 1 20-20" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>`;
const RELISH = `<svg viewBox="0 0 100 100"><circle cx="50" cy="54" r="45" fill="rgba(60,30,10,.18)"/><circle cx="50" cy="50" r="45" fill="#fdfbf6" stroke="#6fb3a8" stroke-width="5"/><circle cx="50" cy="50" r="33" fill="#dbe9cf"/>
  <g stroke-linecap="round" stroke-width="3.2">${[[34, 38, 48, 33, '#5e9a35'], [52, 30, 64, 40, '#8cc152'], [30, 52, 42, 60, '#5e9a35'], [46, 46, 60, 52, '#e9883a'], [58, 58, 68, 66, '#5e9a35'], [40, 68, 52, 64, '#8cc152'], [62, 44, 70, 52, '#6aa84f'], [36, 44, 44, 50, '#e9883a'], [50, 70, 60, 74, '#e9883a'], [28, 60, 34, 68, '#8cc152']].map(([a, b, c, d, col]) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${col}"/>`).join('')}</g>
  <path d="M18 38a34 34 0 0 1 14-18" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/></svg>`;
const KETCHUP = `<svg viewBox="0 0 100 100"><circle cx="50" cy="54" r="45" fill="rgba(60,30,10,.18)"/><circle cx="50" cy="50" r="45" fill="#fdfbf6" stroke="#d8242c" stroke-width="5"/><circle cx="50" cy="50" r="32" fill="#cf1f28"/><ellipse cx="40" cy="40" rx="11" ry="6" fill="#fff" opacity=".35" transform="rotate(-35 40 40)"/></svg>`;
const RINGS = `<svg viewBox="0 0 100 100">${[[38, 58, 22], [62, 54, 21], [48, 34, 21]].map(([x, y, r]) => `<circle cx="${x}" cy="${y + 3}" r="${r}" fill="none" stroke="rgba(60,30,10,.2)" stroke-width="13"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#b5722a" stroke-width="13"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#e7a64d" stroke-width="9.5"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#f6c46e" stroke-width="3" stroke-dasharray="2 5" opacity=".9"/>`).join('')}</svg>`;
const PICKLE = `<svg viewBox="0 0 100 60"><ellipse cx="50" cy="35" rx="44" ry="17" fill="rgba(60,30,10,.18)"/><path d="M8 30C8 16 30 10 50 10s42 6 42 20-22 20-42 20S8 44 8 30Z" fill="#4f7f27"/><path d="M14 30c0-9 18-14 36-14s36 5 36 14-18 14-36 14-36-5-36-14Z" fill="#78a83d"/><g fill="#a8cc6a">${[[24, 24], [34, 36], [46, 22], [58, 34], [70, 24], [78, 34], [30, 30], [62, 28]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4"/>`).join('')}</g><path d="M22 22c10-5 24-7 36-6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".45"/></svg>`;
const SHAKERS = `<svg viewBox="0 0 100 60">${[[30, '#f4f4f2'], [70, '#3b3532']].map(([x, c], i) => `<circle cx="${x}" cy="33" r="22" fill="rgba(60,30,10,.2)"/><circle cx="${x}" cy="30" r="22" fill="url(#ckdChrome)"/><circle cx="${x}" cy="30" r="15" fill="${c}" stroke="#9aa0a7" stroke-width="1"/>${[[0, 0], [-5, -4], [5, -4], [-5, 4], [5, 4], [0, -8], [0, 8]].slice(0, i ? 4 : 7).map(([dx, dy]) => `<circle cx="${x + dx}" cy="${30 + dy}" r="1.5" fill="${i ? '#d8d2c8' : '#6d6862'}"/>`).join('')}`).join('')}<defs><radialGradient id="ckdChrome" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#b9bec4"/><stop offset="1" stop-color="#7d838a"/></radialGradient></defs></svg>`;

export const DECOR = `
  <div class="ckd ckd-shake">${SHAKE}</div>
  <div class="ckd ckd-relish">${RELISH}</div>
  <div class="ckd ckd-ketchup">${KETCHUP}</div>
  <div class="ckd ckd-rings">${RINGS}</div>
  <div class="ckd ckd-pickle">${PICKLE}</div>
  <div class="ckd ckd-shakers">${SHAKERS}</div>`;
