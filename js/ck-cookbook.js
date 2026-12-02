// Chef's Kiss deck picker (1 Dec 2026): a ring-bound diner cookbook in the table lobby. Every deck
// is a recipe page. The coloured tabs down the side open a page; the corner arrows, a swipe or the
// Left and Right keys turn one page. Turning to a deck this table has picks it; a locked deck shows
// where to get it (the deck already picked stays picked).
//
// Plug it in (table-chefskiss.js does this in the table lobby):
//   const book = mountCookbook(el, { onSelect: deck => ... });
//   book.update({ decks: [{ id, name, sub, icon, locked, tab, badge }], selected: 'base' });
// Add a deck: add it to the list; it gets a page and a tab.

export const ICONS = {
  hat: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M27 60a17 17 0 0 1 3-33 20 20 0 0 1 40 0 17 17 0 0 1 3 33Z"/><path d="M30 64h40v15a5 5 0 0 1-5 5H35a5 5 0 0 1-5-5Z"/></svg>',
  plus: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M17 58a15 15 0 0 1 3-29 17 17 0 0 1 34 0 15 15 0 0 1 3 29Z"/><path d="M20 62h34v13a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4Z"/><circle cx="72" cy="66" r="19"/><path d="M72 56v20M62 66h20" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>',
  both: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M8 54a13 13 0 0 1 2-25 15 15 0 0 1 30 0 13 13 0 0 1 2 25Z" opacity=".55"/><path d="M10 58h30v12a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4Z" opacity=".55"/><path d="M42 62a16 16 0 0 1 3-31 19 19 0 0 1 37 0 16 16 0 0 1 3 31Z"/><path d="M45 66h37v14a5 5 0 0 1-5 5H50a5 5 0 0 1-5-5Z"/></svg>',
  cookbook: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M6 24c16-6 32-4 44 6 12-10 28-12 44-6v56c-16-6-32-4-44 6-12-10-28-12-44-6Z"/><path d="M50 30v54M16 38c10-3 20-2 28 3M16 50c10-3 20-2 28 3M56 41c8-5 18-6 28-3M56 53c8-5 18-6 28-3" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>',
};
const LOCK = '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="22" y="44" width="56" height="44" rx="8"/><path d="M34 44V32a16 16 0 0 1 32 0v12" fill="none" stroke="currentColor" stroke-width="9"/></svg>';
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// a decade's badge: a starburst with the year on it
const BURST = (() => {
  const pts = [];
  for (let i = 0; i < 32; i++) { const r = i % 2 ? 41 : 49, a = (i / 32) * Math.PI * 2; pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`); }
  return `<polygon points="${pts.join(' ')}"/>`;
})();
// the tabs' colours, round and round
export const TAB_COLORS = ['#e2343f', '#2f9e93', '#e9a23b', '#4a7fc1', '#d9668b', '#6aa84f', '#8a5cc2', '#d4703a', '#3b8fb0', '#b8455e'];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// One recipe page.
export function pageHTML(d, i, n, selected) {
  const on = d.id === selected;
  const art = d.badge
    ? `<svg class="ckb-burst" viewBox="0 0 100 100" aria-hidden="true">${BURST}</svg><b class="ckb-year">${esc(d.badge)}</b>`
    : `<span class="ckb-icon">${d.icon || ICONS.hat}</span>`;
  const stamp = d.locked
    ? `<p class="ckb-stamp locked"><i>${LOCK}</i><span>Locked<small>${esc(d.sub)}</small></span></p>`
    : on ? '<p class="ckb-stamp on"><span>On the menu</span></p>' : '<p class="ckb-stamp"><span>Turn here to cook</span></p>';
  return `<div class="ckb-sheet${d.locked ? ' is-locked' : ''}${on ? ' is-on' : ''}" style="--tab-c:${TAB_COLORS[i % TAB_COLORS.length]}">
    <p class="ckb-no">Recipe No. ${String(i + 1).padStart(2, '0')}</p>
    <h3 class="ckb-name">${esc(d.name)}</h3>
    <div class="ckb-art">${art}</div>
    ${d.locked ? '' : `<p class="ckb-sub">${esc(d.sub)}</p>`}
    ${stamp}
    <p class="ckb-folio">${i + 1} of ${n}</p>
    ${on ? '<span class="ckb-ribbon" aria-hidden="true"></span>' : ''}
  </div>`;
}

export function mountCookbook(el, { onSelect } = {}) {
  el.innerHTML = `<div class="ckb" role="group" aria-label="Choose your deck">
    <div class="ckb-back" aria-hidden="true"></div>
    <div class="ckb-edges" aria-hidden="true"></div>
    <div class="ckb-pages"><div class="ckb-page" aria-live="polite"></div></div>
    <div class="ckb-rings" aria-hidden="true">${'<i></i>'.repeat(8)}</div>
    <nav class="ckb-tabs" aria-label="Decks"></nav>
    <button type="button" class="ckb-turn prev" aria-label="Previous deck">${ARROW}</button>
    <button type="button" class="ckb-turn next" aria-label="Next deck">${ARROW}</button>
  </div>`;
  const book = el.firstElementChild, pages = book.querySelector('.ckb-pages'), tabs = book.querySelector('.ckb-tabs');
  const prev = book.querySelector('.prev'), next = book.querySelector('.next');
  let decks = [], at = 0, selected = null, lastSel, shown = '', tabKey = '';

  function draw(dir) {
    const d = decks[at];
    if (!d) return;
    const html = pageHTML(d, at, decks.length, selected);
    prev.disabled = at === 0;
    next.disabled = at === decks.length - 1;
    tabs.querySelectorAll('.ckb-tab').forEach((t, i) => { t.classList.toggle('is-open', i === at); t.classList.toggle('is-on', decks[i]?.id === selected); if (i === at) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
    if (html === shown) return;
    shown = html;
    const page = pages.querySelector('.ckb-page:not(.ckb-leaf)');
    if (!dir || reduced()) { page.innerHTML = html; return; }
    // A page turn: forward, the old page lifts off to the left; back, the earlier page comes over from the left.
    pages.querySelectorAll('.ckb-leaf').forEach(x => x.remove());
    const leaf = document.createElement('div');
    leaf.className = 'ckb-page ckb-leaf ' + (dir > 0 ? 'turn-away' : 'turn-in');
    leaf.setAttribute('aria-hidden', 'true');
    if (dir > 0) { leaf.innerHTML = page.innerHTML; page.innerHTML = html; }
    else leaf.innerHTML = html;
    pages.appendChild(leaf);
    leaf.addEventListener('animationend', () => { if (dir < 0) page.innerHTML = html; leaf.remove(); }, { once: true });
  }

  function go(i) {
    if (i < 0 || i >= decks.length || i === at) return;
    const dir = i > at ? 1 : -1;
    at = i;
    const d = decks[i];
    if (!d.locked && d.id !== selected) { selected = d.id; lastSel = d.id; draw(dir); onSelect?.(d); }
    else draw(dir);
  }

  prev.onclick = () => go(at - 1);
  next.onclick = () => go(at + 1);
  tabs.addEventListener('click', e => { const t = e.target.closest('.ckb-tab'); if (t) go(Number(t.dataset.i)); });
  // Left and Right turn the page when the book itself has focus (the TV remote moves between the buttons).
  book.addEventListener('keydown', e => {
    if (e.target !== book) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); go(at + (e.key === 'ArrowRight' ? 1 : -1)); }
  });
  // A swipe across the page turns it.
  let x0 = null;
  pages.addEventListener('pointerdown', e => { x0 = e.clientX; });
  pages.addEventListener('pointerup', e => {
    if (x0 === null) return;
    const dx = e.clientX - x0, w = pages.getBoundingClientRect().width;
    x0 = null;
    if (Math.abs(dx) > w * .18) go(at + (dx < 0 ? 1 : -1));
  });
  pages.addEventListener('pointercancel', () => { x0 = null; });

  return {
    el: book,
    update({ decks: list = [], selected: sel } = {}) {
      decks = list;
      // Open the book at the picked deck when the pick changes (not on every redraw, so a locked page
      // someone is reading stays open).
      if (sel !== lastSel) { lastSel = sel; selected = sel; const i = decks.findIndex(d => d.id === sel); if (i >= 0) at = i; }
      at = Math.max(0, Math.min(at, decks.length - 1));
      const key = decks.map(d => `${d.id}|${d.locked ? 1 : 0}|${d.tab}`).join(',');
      if (key !== tabKey) {
        tabKey = key;
        tabs.innerHTML = decks.map((d, i) => `<button type="button" class="ckb-tab${d.locked ? ' is-locked' : ''}" data-i="${i}" style="--tab-c:${TAB_COLORS[i % TAB_COLORS.length]}" aria-label="${esc(d.name)}${d.locked ? ' (locked)' : ''}"><span>${esc(d.tab || String(i + 1))}</span>${d.locked ? `<i>${LOCK}</i>` : ''}</button>`).join('');
        tabs.style.setProperty('--n', decks.length);
      }
      draw(0);
    },
    get page() { return at; },
  };
}
