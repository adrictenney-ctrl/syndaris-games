// Chef's Kiss (1 Dec 2026): the deck picker is a diner cookbook (js/ck-cookbook.js) and the table is a
// 1950s diner (js/ck-diner.js, css/chefskiss.css), with a plate at every seat that fills up with Kisses.
// Run:  node --test "tests/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pageHTML, ICONS, TAB_COLORS } from '../js/ck-cookbook.js';
import { servings, FOOD_COUNT, DISH, DECOR } from '../js/ck-diner.js';
import { DECK_MODES } from '../js/chefskiss-decks.js';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');

test('the lobby: the cookbook replaces the card spring; a page per deck, locked ones show the Shop price', () => {
  const t = read('../js/table-chefskiss.js');
  assert.match(t, /lobbyStage\(el, s, change\)/);
  assert.match(t, /mountCookbook\(el, \{ onSelect: d => change\('deck', d\.id\) \}\)/);
  assert.doesNotMatch(t, /data-set="deckMode"/, 'no Cards dropdown');
  for (const m of DECK_MODES) assert.match(t, new RegExp(String.raw`\b${m}: \{ name: '[^']+', sub: '[^']+', icon: '(${Object.keys(ICONS).join('|')})', tab: '[^']+' \}`), m);
  assert.match(t, /sub: locked \? '499 Dough in the Shop'/);
  assert.match(t, /badge: "'" \+ decade\.slice\(2\)/);
  const order = ["sel('level'", "sel('target'", "sel('length'", "sel('recipeTime'", "sel('ingredientTime'", 'ck-ownbtn'];
  const html = t.slice(t.indexOf('settingsHTML(s) {'));
  order.reduce((at, key) => { const i = html.indexOf(key); assert.ok(i > at, key); return i; }, -1);
});

test('a recipe page: the picked deck has the ribbon and stamp, a locked one its lock and price and no ribbon', () => {
  const d = { id: 'deck_timecapsule_1950s', name: '1950s Classic Cookbook', badge: "'50s", sub: '499 Bread in the Shop', locked: true };
  const locked = pageHTML(d, 9, 10, 'base');
  assert.match(locked, /is-locked/);
  assert.match(locked, /499 Bread in the Shop/);
  assert.doesNotMatch(locked, /ckb-ribbon/);
  const on = pageHTML({ id: 'base', name: 'Starter deck', sub: 'Free with every table', icon: ICONS.hat }, 0, 10, 'base');
  assert.match(on, /ckb-ribbon/);
  assert.match(on, /On the menu/);
  assert.match(on, /Recipe No\. 01/);
  assert.equal(TAB_COLORS.length, 10);
  // names are escaped
  assert.doesNotMatch(pageHTML({ id: 'x', name: '<b>', sub: '' }, 0, 1, ''), /<b>/);
});

test('the table page: the stage beside the settings, the join card by the start button (QR as before)', () => {
  const html = read('../table.html');
  assert.match(html, /<div id="lobbyStage"><\/div>\s*<div class="lobby-info">/);
  assert.match(html, /css\/ck-cookbook\.css\?v=\d+/);
  assert.doesNotMatch(html, /deckspring/);
  const js = read('../js/table.js');
  assert.match(js, /const stage = mode\(\)\.lobbyStage;\s*stageLayout\(!!stage\);/);
  assert.match(js, /go\.append\(tent, start\)/);
  assert.match(read('../css/table.css'), /body\.in-game #qrMini \{ display: flex; \}/);
});

test('the plate fills up with Kisses: a full plate is the target', () => {
  assert.equal(FOOD_COUNT, 5);
  assert.equal(servings(0, 5), 0);
  assert.equal(servings(1, 5), 1);
  assert.equal(servings(5, 5), 5);
  assert.equal(servings(1, 10), 1);
  assert.equal(servings(5, 10), 3);
  assert.equal(servings(10, 10), 5);
  assert.equal(servings(9, 0), 5, 'no target: one more thing per Kiss, up to a full plate');
  assert.match(DISH, /stroke:var\(--seat-color\)/);
  for (let i = 1; i <= 5; i++) assert.match(DISH, new RegExp(`class="f f${i}"`));
  assert.match(DECOR, /ckd-shake/);
  assert.doesNotMatch(DISH + DECOR, /[\u{1F300}-\u{1FAFF}]/u, 'drawn, not emoji');
});

test('the diner is the game\'s own look: it wins over the Style and skins, and the plates follow each round', () => {
  const css = read('../css/chefskiss.css');
  assert.match(css, /html:not\(#ck\) body\[data-game="chefskiss"\] #felt \{[^}]*!important/);
  const t = read('../js/table-chefskiss.js');
  assert.match(t, /decorate\(el\) \{/);
  assert.match(t, /renderCenter\(g, ctx\) \{\s*gameRef = g;\s*setDishes\(document\.getElementById\('felt'\), g\);/);
});

test('every Style and skin: their decorations (scanlines, tilts, ribbons, pixel sizing) stay off the diner', () => {
  const css = read('../css/chefskiss.css');
  assert.match(css, /body\[data-game="chefskiss"\]:not\(\.phone\)::after \{ content: none !important;/);
  assert.match(css, /#overlay::before,[\s\S]*\.plate::after \{ content: none !important; display: none !important; \}/);
  assert.match(css, /:is\(\.plate, \.lobby-info, \.seat \.plate\) \{ rotate: none !important; border-image: none !important; \}/);
  assert.match(css, /#felt \* \{ font-size-adjust: none !important; \}/);
});

test('the phone is the diner too: your plate in the corner, the Chef\'s hat, a final scoreboard, drawn icons (no emoji)', () => {
  const p = read('../js/play-chefskiss.js');
  assert.match(p, /function hudPlate\(you\)/);
  assert.match(p, /class="ckp-chef">\$\{ICON\.hat\} Chef/);
  assert.match(p, /class="ckp-final"/);
  const css = read('../css/chefskiss.css');
  assert.match(css, /html:not\(#ck\) body\.phone\[data-game="chefskiss"\]::before \{/);
  assert.match(css, /body\.phone\[data-game="chefskiss"\] \.ckp-zone\[hidden\] \{ display: none !important; \}/);
  // the seat picker knows the game, so it's the diner there too
  assert.match(read('../js/play.js'), /function renderSeatPicker\(\) \{\s*const G = GAMES\[st\.gameId\];\s*document\.body\.dataset\.game = st\.gameId;/);
  const emoji = /[\u{1F300}-\u{1FAFF}☀-➿⭐⏱⏳]/u;
  for (const f of ['../js/play-chefskiss.js', '../js/table-chefskiss.js', '../js/ck-face.js', '../js/ck-workshop.js', '../js/ck-owncards.js']) {
    const code = read(f).replace(/\/\/.*$/gm, '');
    assert.doesNotMatch(code, emoji, f);
  }
});
