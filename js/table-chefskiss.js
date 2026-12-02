// Chef's Kiss on the table: the Recipe Card in the middle, the Ingredient Cards laid out
// beside it (face down as they come in, face up for the Chef to judge). Every card can be
// moved, pinched bigger or smaller, and twisted, like a real card on the table.
import * as K from './chefskiss.js?v=142';
import { OFFICIAL_LEVELS, LEVEL_LABEL } from './chefskiss-config.js?v=3';
import { DECK_MODES, expansionOf, playableMode, cleanOwned, CAPSULES, DECKS, tableDecks, deckChoice, CAPSULE_PRICE } from './chefskiss-decks.js?v=6';
import { makeBlocker } from './parental.js?v=1';
import { face, back, wireBulbs, esc } from './ck-face.js?v=142';
import { movable } from './gesture.js?v=142';
import { startSi, siStatus, onSiStatus, useModelFile, gemmaBackend } from './laugh-si.js?v=1';
import { topPicks } from './laugh-engine.js?v=142';
import { statsNow, prefetch, report } from './ck-stats.js?v=1';
import { mountCookbook, ICONS } from './ck-cookbook.js?v=1';
import { DECOR, ensureDishes, setDishes } from './ck-diner.js?v=2';
import { ICON } from './ck-icons.js?v=1';

// ---------------------------------------------------------------- what the tables learn
// Each judged round is reported (anonymously) and the stats for the next Recipe choices are
// fetched, so the Laugh Engine deals more of the pairings that have won at other tables.
K.useStats(statsNow);
function learn(g) {
  if (!g) return;
  if (g.phase === 'recipe') prefetch(g.recipes?.[g.chef]);
  if (g.phase === 'reveal') report(K.roundReport(g), g.id + ':' + g.round);
}

// ---------------------------------------------------------------- Laugh Engine Si (host only)
// When the Laugh Engine is on and this screen can run Gemma, each round the table asks it (in the
// background, never holding up the game) to rate every card in every Apprentice's hand against the
// Recipe Card, and to write a handful of card ideas. Phones show the results when they arrive; if
// the Si is slow or unavailable, phones use the built-in scorer instead.
const SI_MS = 12000;
const roundKey = g => `${g.id}:${g.round}`;
function laughRound(g) {
  if (!g || siStatus().state !== 'ready' || g.phase !== 'play' || !g.recipe) return;
  const key = roundKey(g);
  if (g.si?.key === key) return;
  g.si = { key, picks: null, ideas: null };
  const recipe = K.cardOf(g, g.recipe);
  const seats = (g.apprentices || []).filter(s => g.hands[s]?.length > 1);
  const cards = [...new Map(seats.flatMap(s => g.hands[s].map(id => K.cardOf(g, id)).filter(Boolean)).map(c => [c.id, c])).values()];
  const refresh = () => { if (g.si?.key === key) ctxRef?.refresh?.(); };
  (async () => {
    try {
      const scores = await gemmaBackend.rank(recipe, cards, SI_MS);
      const byId = new Map(cards.map((c, i) => [c.id, scores[i]]));
      if (g.si?.key !== key) return;
      g.si.picks = Object.fromEntries(seats.map(s => { const hand = g.hands[s].map(id => K.cardOf(g, id)).filter(Boolean); return [s, topPicks(hand, hand.map(c => byId.get(c.id) ?? 0))]; }));
      refresh();
    } catch {}
    try {
      const ideas = await gemmaBackend.suggest(recipe, 6, cards.map(c => c.t), SI_MS);
      const ok = ideas.filter(t => !makeBlocker(g.block)(t));   // Parent Controls
      if (g.si?.key !== key || !ok.length) return;
      g.si.ideas = ok;
      refresh();
    } catch {}
  })();
}
// What each phone learns about it: whether the Si is on, and its picks/ideas for this round.
function laughView(g, seat, v) {
  v.laughSi = siStatus().state;
  if (g.si && g.si.key === roundKey(g)) { v.siKey = g.si.key; v.siPicks = g.si.picks ? g.si.picks[seat] || [] : null; v.siIdeas = g.si.ideas || null; }
  return v;
}
// The lobby line that shows how the Si is doing (and lets the host give it the model file).
// Shown to players: plain words only (never the helper's technical names).
const SI_TEXT = { off: 'Funny-card helper off', nogpu: 'Built-in funny-card scorer', needmodel: 'Funny-card helper needs its file', downloading: 'Getting the funny-card helper…', loading: 'Waking up the funny-card helper…', ready: 'Funny-card helper ready', error: 'Built-in funny-card scorer' };
const siLine = () => { const st = siStatus(); return `<span class="ck-si-state">${SI_TEXT[st.state] || ''}${st.state === 'downloading' && st.note ? ' ' + st.note : ''}</span>${['needmodel', 'error'].includes(st.state) ? '<label class="tool ck-si-file">Choose helper file<input type="file" accept=".litertlm,.task" data-si-file hidden></label>' : ''}${st.note && st.state !== 'downloading' && st.state !== 'ready' ? `<small>${esc(st.note)}</small>` : ''}`; };
onSiStatus(() => { document.querySelectorAll('[data-si-status]').forEach(el => { el.innerHTML = siLine(); }); if (siStatus().state === 'ready' && gameRef) { laughRound(gameRef); ctxRef?.refresh?.(); } });
document.addEventListener('change', e => { const f = e.target.closest?.('[data-si-file]')?.files?.[0]; if (f) useModelFile(f); });

let root = null, gameRef = null, ctxRef = null, tick = null;
let subsKey = '', recipeKey = '', chosen = -1, slipOpen = false;

const clock = ms => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function build() {
  root = document.createElement('div');
  root.id = 'chefskiss';
  root.innerHTML = `
    <div class="ck-bar">
      <span class="ck-round"></span>
      <span class="ck-goal"></span>
      <span class="ck-gameclock"></span>
      <button class="tool ck-timers" type="button">${ICON.timer} Timers</button>
    </div>
    <div class="ck-board">
      <div class="ck-recipe"></div>
      <div class="ck-subs"></div>
    </div>
    <div class="ck-status"><span class="ck-msg"></span><b class="ck-clock"></b></div>
    <div class="ck-slip" hidden></div>`;
  document.getElementById('center').appendChild(root);
  root.querySelector('.ck-timers').onclick = () => { slipOpen = !slipOpen; renderSlip(); };
  tick = setInterval(updateClocks, 250);
}

function updateClocks() {
  const g = gameRef;
  if (!root || !g) return;
  const c = root.querySelector('.ck-clock');
  const left = g.endsAt ? g.endsAt - Date.now() : null;
  c.textContent = left !== null && ['recipe', 'play'].includes(g.phase) ? clock(left) : '';
  c.classList.toggle('low', left !== null && left < 5000);
  const gc = root.querySelector('.ck-gameclock');
  if (g.settings.length && g.phase !== 'over') {
    const gl = g.startedAt + g.settings.length * 60000 - Date.now();
    const t = gl > 0 ? ` ${clock(gl)} left` : ' Last round!';
    if (gc.dataset.t !== t) { gc.dataset.t = t; gc.innerHTML = ICON.hourglass + t; }
  } else { gc.textContent = ''; gc.dataset.t = ''; }
  if (g.phase === 'reveal') {
    const n = root.querySelector('.ck-next b');
    if (n) n.textContent = Math.max(0, Math.ceil((g.endsAt - Date.now()) / 1000));
  }
}

// "30 seconds", "1 minute", "1½ minutes", "Off"
const timeLabel = v => (!v ? 'Off' : v < 60 ? v + ' seconds' : v === 60 ? '1 minute' : v % 60 ? Math.floor(v / 60) + '\u00bd minutes' : v / 60 + ' minutes');

function renderSlip() {
  const slip = root.querySelector('.ck-slip');
  slip.hidden = !slipOpen;
  if (!slipOpen) return;
  const s = gameRef.settings;
  const opt = (vals, cur, label) => vals.map(v => `<option value="${v}" ${v === cur ? 'selected' : ''}>${label(v)}</option>`).join('');
  slip.innerHTML = `
    <h4>Timers</h4>
    <label>Recipe Card pick <select data-k="recipeTime">${opt(K.RECIPE_TIMES, s.recipeTime, timeLabel)}</select></label>
    <label>Ingredient Card pick <select data-k="ingredientTime">${opt(K.INGREDIENT_TIMES, s.ingredientTime, timeLabel)}</select></label>
    <label>Game length <select data-k="length">${opt([0, 30, 60, 120], s.length, v => (v ? (v === 120 ? '2 hours' : v + ' minutes') : 'No timer'))}</select></label>
    <p class="hint">The Chef's decision never has a timer.</p>
    <div class="row"><button class="tool" data-a="end" type="button">End the game now</button><button class="tool" data-a="close" type="button">Done</button></div>`;
  slip.querySelectorAll('select').forEach(sel => {
    sel.onchange = () => {
      const v = Object.fromEntries([...slip.querySelectorAll('select')].map(x => [x.dataset.k, Number(x.value)]));
      ctxRef.act(gameRef.chef, { type: 'timers', ...v });
    };
  });
  slip.querySelector('[data-a="close"]').onclick = () => { slipOpen = false; renderSlip(); };
  slip.querySelector('[data-a="end"]').onclick = () => {
    if (confirm('End the game now? The most Chef\'s Kisses wins.')) { slipOpen = false; renderSlip(); ctxRef.act(gameRef.chef, { type: 'end' }); }
  };
}

function nameTag(seat, ctx, g) {
  return `<span class="ck-owner"><i style="background:var(--seat-${seat})"></i>${esc(ctx.nameOf(seat))}</span>`;
}

function renderRecipe(g) {
  const box = root.querySelector('.ck-recipe');
  const key = g.phase === 'recipe' || !g.recipe ? 'stack' + g.round : g.recipe;
  if (key === recipeKey) return;
  recipeKey = key;
  if (!g.recipe || g.phase === 'recipe') {
    box.innerHTML = `<div class="ck-stack">${back('r')}${back('r')}${back('r')}</div>`;
    return;
  }
  box.innerHTML = face({ kind: 'r', ...K.cardOf(g, g.recipe) });
  const el = box.firstElementChild;
  el.classList.add('deal');
  movable(el);
  wireBulbs(box);
}

function renderSubs(g, ctx) {
  const box = root.querySelector('.ck-subs');
  const played = Object.values(g.subs || {}).reduce((n, c) => n + c.length, 0);
  const expected = (g.apprentices || []).filter(s => g.seats[s]).length;
  const key = [g.round, g.phase, played, expected, g.winner].join('|');
  if (key === subsKey) return;
  subsKey = key;
  chosen = -1;
  box.innerHTML = '';
  if (g.phase === 'play') {
    for (let i = 0; i < Math.max(expected, played); i++) {
      box.insertAdjacentHTML('beforeend', i < played ? back('i', 'data-in') : '<div class="ck-card slot"></div>');
    }
    box.querySelectorAll('[data-in]').forEach((el, i) => { if (i === played - 1) el.classList.add('deal'); });
    return;
  }
  if (!['judge', 'reveal'].includes(g.phase)) return;
  g.reveal.forEach((r, i) => {
    const c = K.cardOf(g, r.c);
    const won = g.phase === 'reveal' && g.winner === i;
    const wrap = document.createElement('div');
    wrap.className = 'ck-sub' + (won ? ' won' : '') + (g.phase === 'reveal' && !won ? ' lost' : '');
    wrap.innerHTML = face({ kind: 'i', ...c }) + (g.phase === 'reveal' && !c?.custom ? nameTag(r.seat, ctx, g) : '') +
      (won ? `<span class="ck-kissmark">${'<svg viewBox="0 0 64 36"><path d="M2 17C10 6 20 2 26 7c3 2 4 3 6 3s3-1 6-3c6-5 16-1 24 10-7 11-17 17-30 17S9 28 2 17Z" fill="currentColor"/></svg>'}</span>` : '');
    wrap.style.animationDelay = (g.phase === 'judge' ? i * 0.12 : 0) + 's';
    box.appendChild(wrap);
    const el = wrap.querySelector('.ck-card');
    movable(wrap, {
      onTap: () => {
        // The Chef can award the Kiss right on the table too.
        if (gameRef.phase !== 'judge' || ctx.isBot(gameRef.chef)) return;
        chosen = chosen === i ? -1 : i;
        box.querySelectorAll('.ck-sub').forEach((w, j) => w.classList.toggle('chosen', j === chosen));
        box.querySelectorAll('.ck-give').forEach(b => b.remove());
        if (chosen === i) {
          const b = document.createElement('button');
          b.className = 'big ck-give';
          b.type = 'button';
          b.innerHTML = `${ICON.kiss} Give the Chef's Kiss`;
          b.onclick = e => { e.stopPropagation(); ctx.act(gameRef.chef, { type: 'kiss', i }); };
          wrap.appendChild(b);
        }
      },
    });
    el.dataset.i = i;
  });
  wireBulbs(box);
}

function message(g, ctx) {
  const chef = esc(ctx.nameOf(g.chef));
  switch (g.phase) {
    case 'recipe': return `<b>${chef}</b> is the Chef · choosing a Recipe Card`;
    case 'play': {
      const waiting = g.apprentices.filter(s => g.seats[s] && !g.subs[s]?.length);
      return `Apprentices, play your best Ingredient Card · waiting on ${waiting.length}`;
    }
    case 'judge': return `<b>Lobby the Chef!</b> ${chef} is choosing the Chef's Kiss`;
    case 'reveal': {
      const w = g.reveal[g.winner];
      // A player's own card wins anonymously (nobody is shown as its writer).
      if (K.cardOf(g, w.c)?.custom) return `${ICON.kiss} A house card gets the Chef's Kiss! <span class="ck-next">Next round in <b></b>s <button class="tool" type="button" data-a="next">Next round</button></span>`;
      return `${ICON.kiss} <b>${esc(ctx.nameOf(w.seat))}</b> gets the Chef's Kiss! <span class="ck-next">Next round in <b></b>s <button class="tool" type="button" data-a="next">Next round</button></span>`;
    }
  }
  return '';
}

// The deck setting, picked in the cookbook in the lobby: Starter deck, Expansion - 1 only, or both.
// A locked Expansion shows a lock (it's 499 Dough in the Shop).
const DECK_CARD = {
  base: { name: 'Starter deck', sub: 'Free with every table', icon: 'hat', tab: 'Starter' },
  expansion: { name: 'Expansion - 1', sub: 'Expansion cards only', icon: 'plus', tab: 'Exp. 1' },
  mixed: { name: 'Starter + Expansion - 1', sub: 'Both decks mixed', icon: 'both', tab: 'Both' },
};
let cookbook = null;

// "Write your own card" next to the Card level: opens the writer for whoever is signed in on this
// screen, set to the deck selected here. (Players can also write theirs on their phone.)
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-ck-own]');
  if (!b) return;
  e.preventDefault();
  const sel = b.parentElement?.querySelector('select[data-set="level"]');
  const level = sel ? OFFICIAL_LEVELS[Number(sel.value)] : b.dataset.ckOwn;
  import('./ck-owncards.js?v=4').then(m => m.openOwnCards({ level }));
});

// Expansions unlocked at this table: owned by the account signed in on this screen, or by any player
// sitting at the table (their phone tells the table). Checked again when a game starts.
let tvOwned = [], seatOwned = [], redrawLobby = null, watching = false;
const unlocked = () => [...new Set([...tvOwned, ...seatOwned])];
function watchTv() {
  if (watching || typeof window === 'undefined') return;
  watching = true;
  import('./dough.js?v=17').then(m => m.watchDecks(list => { tvOwned = cleanOwned(list); redrawLobby?.(); })).catch(() => {});
}

export default {
  defaults: { ...K.DEFAULTS },
  fresh: K.FRESH,   // Play to 5, 30 minutes, both timers off: every time the table opens
  lobbyPlayers(players, redraw) { seatOwned = cleanOwned((players || []).flatMap(p => (p && !p.bot ? p.owns || [] : []))); redrawLobby = redraw; watchTv(); },
  applySetting(s, key, el) {
    // A new level changes which decks are open: draw the settings again.
    if (key === 'level') { s.level = Number(el.value); setTimeout(() => redrawLobby?.()); return true; }
    if (key === 'deckMode') { s.deckMode = DECK_MODES.includes(el.value) ? el.value : 'base'; return true; }
    // The deck chooser: a level's deck (Starter, Expansion - 1, both) or a Classic Cookbook (a decade) on its own.
    if (key === 'deck') {
      if (CAPSULES.includes(el.value)) s.capsule = el.value;
      else { s.deckMode = DECK_MODES.includes(el.value) ? el.value : 'base'; s.capsule = 'off'; }
      return true;
    }
    return false;
  },

  // The deck picker beside the settings: a cookbook with a recipe page per deck (js/ck-cookbook.js).
  lobbyStage(el, s, change) {
    const level = OFFICIAL_LEVELS[s.level] || 'mild', open = unlocked().includes(expansionOf(level));
    const mine = unlocked();
    const decks = DECK_MODES.map(m => {
      const locked = m !== 'base' && !open;
      return { id: m, name: DECK_CARD[m].name, icon: ICONS[DECK_CARD[m].icon], tab: DECK_CARD[m].tab, locked, sub: locked ? '499 Dough in the Shop' : DECK_CARD[m].sub };
    });
    // each Classic Cookbook (one decade) is its own deck; one nobody here owns is greyed out and locked
    for (const id of CAPSULES) {
      const locked = !mine.includes(id), decade = DECKS[id].decade;
      decks.push({ id, name: `${decade} Classic Cookbook`, badge: "'" + decade.slice(2), tab: "'" + decade.slice(2), locked, sub: locked ? `${CAPSULE_PRICE} Bread in the Shop` : 'A decade on its own' });
    }
    if (!cookbook || cookbook.el !== el) cookbook = { el, api: mountCookbook(el, { onSelect: d => change('deck', d.id) }) };
    cookbook.api.update({ decks, selected: deckChoice(level, s.deckMode, s.capsule, mine) });
  },

  // The diner: things on the table's corners, and a plate in front of every seat.
  decorate(el) {
    if (!el.querySelector('.ckd')) el.innerHTML = DECOR;
    ensureDishes(document.getElementById('felt'));
  },

  settingsHTML(s) {
    // a timer saved from before the timers got longer shows (and starts) as the new default
    s = { ...s, recipeTime: K.RECIPE_TIMES.includes(Number(s.recipeTime)) ? Number(s.recipeTime) : K.DEFAULTS.recipeTime, ingredientTime: K.INGREDIENT_TIMES.includes(Number(s.ingredientTime)) ? Number(s.ingredientTime) : K.DEFAULTS.ingredientTime };
    const sel = (key, vals, label) => `<select data-set="${key}">${vals.map(v => `<option value="${v}" ${v === s[key] ? 'selected' : ''}>${label(v)}</option>`).join('')}</select>`;
    return `
      <label>Card level ${sel('level', [0, 1, 2], v => LEVEL_LABEL[OFFICIAL_LEVELS[v]])}</label>
      <label>Play to ${sel('target', [5, 7, 10, 0], v => (v ? `${v} Chef's Kisses` : 'no target'))}</label>
      <label>Game length ${sel('length', [30, 60, 120, 0], v => (v ? (v === 120 ? '2 hours' : `${v} minutes`) : 'no timer'))}</label>
      <label>Recipe timer ${sel('recipeTime', K.RECIPE_TIMES, timeLabel)}</label>
      <label>Ingredient timer ${sel('ingredientTime', K.INGREDIENT_TIMES, timeLabel)}</label>
      <button type="button" class="tool ck-ownbtn" data-ck-own="${OFFICIAL_LEVELS[s.level] || 'mild'}">${ICON.pencil} Write your own card</button>
      <p class="ck-si" data-si-status>${siLine()}</p>${(startSi(), '')}`;
  },

  lobbyInfo: s => ({ level: OFFICIAL_LEVELS[s?.level] || 'mild' }),
  // A locked Expansion falls back to the starter deck (Al's spec Section 7).
  create(settings, players) {
    const owned = [...new Set([...tvOwned, ...cleanOwned((players || []).flatMap(p => (p && !p.bot ? p.owns || [] : [])))])];
    const level = OFFICIAL_LEVELS[settings.level] || 'mild';
    const deckMode = playableMode(level, settings.deckMode, owned);
    const capsule = CAPSULES.includes(settings.capsule) ? settings.capsule : 'off';
    const g = K.createGame({ ...settings, deckMode, capsule, decks: tableDecks(level, deckMode, capsule, owned) }, players);
    learn(g);
    return g;
  },
  act(g, seat, a) { const err = K.applyAction(g, seat, a); if (!err) { laughRound(g); learn(g); } return err; },
  bot: K.botAction,
  view: (g, seat) => laughView(g, seat, K.viewFor(g, seat)),
  turn: K.turn,
  timer(g, players) { const t = K.timer(g, players); return t && { ms: t.ms, run: () => { t.run(); laughRound(g); learn(g); } }; },
  joinMidGame: () => true,

  plate(g, seat) {
    const badges = [];
    if (seat === g.chef && g.phase !== 'over') badges.push('<span class="badge alone">Chef</span>');
    if (g.phase === 'play' && g.apprentices.includes(seat)) {
      badges.push(g.subs[seat]?.length ? `<span class="badge got">${ICON.check} played</span>` : '<span class="badge">choosing…</span>');
    }
    if (g.phase === 'over' && g.winners?.includes(seat)) badges.push(`<span class="badge got">${ICON.trophy} winner</span>`);
    return {
      badges,
      meta: `<span class="ck-score"><b>${g.scores[seat] || 0}</b> ${ICON.kiss}</span>`,
      cards: 0,
      turn: seat === g.chef && ['recipe', 'judge'].includes(g.phase),
      out: false,
    };
  },

  reset() {
    clearInterval(tick);
    setDishes(document.getElementById('felt'), null);
    root?.remove();
    root = null;
    subsKey = recipeKey = '';
    slipOpen = false;
  },

  renderCenter(g, ctx) {
    gameRef = g;
    setDishes(document.getElementById('felt'), g);
    ctxRef = ctx;
    startSi(); laughRound(g);
    document.getElementById('watermark').textContent = '';
    if (!root) build();
    const felt = document.getElementById('felt').getBoundingClientRect();
    const v = ctx.vmin;
    const many = ctx.layout.length > 4;
    const availW = felt.width - 2 * v * (many ? 26 : 23);
    // The middle of the table fits between the seats along the top and the bottom (their name cards
    // and plates, js/ck-diner.js), measured where they really are, and sits halfway between them.
    let top = felt.top + 5 * v, bottom = felt.bottom - 5 * v;
    document.querySelectorAll('#felt > .seat').forEach(el => {
      if (getComputedStyle(el).display === 'none') return;
      const r = el.querySelector('.plate')?.getBoundingClientRect(), d = el.querySelector('.ck-dish')?.getBoundingClientRect();
      const box = [r, d && d.height ? d : null].filter(Boolean);
      if (!box.length) return;
      if (el.classList.contains('side-2')) top = Math.max(top, ...box.map(b => b.bottom));
      else if (el.classList.contains('side-0')) bottom = Math.min(bottom, ...box.map(b => b.top));
    });
    const availH = Math.max(20 * v, bottom - top - 1.5 * v - 12 * v);
    root.style.setProperty('--dy', Math.round((top + bottom) / 2 - (felt.top + felt.height / 2)) + 'px');
    const n = ['play', 'judge', 'reveal'].includes(g.phase)
      ? Math.max(1, g.phase === 'play' ? (g.apprentices || []).filter(s => g.seats[s]).length : g.reveal.length) : 3;
    const rows = n <= 4 ? 1 : 2;
    const cols = Math.ceil(n / rows);
    const gap = 1.6 * v;
    const fit = Math.min((availW - gap * (cols + 1)) / (cols + 1.2), (availH - gap * (rows - 1)) / (rows * 1.4), (availH / 1.4) / 1.2, 30 * v);
    const w = Math.max(9 * v, fit * Math.min(1, ctx.cardScale));
    root.style.setProperty('--v', v + 'px');
    root.style.setProperty('--w', Math.floor(w) + 'px');
    root.style.setProperty('--cols', cols);
    root.dataset.phase = g.phase;

    const tgt = g.settings.target;
    root.querySelector('.ck-round').textContent = `Round ${g.round}`;
    root.querySelector('.ck-goal').textContent = tgt ? `First to ${tgt} Chef's Kisses` : 'Play for fun · no target';
    renderRecipe(g);
    renderSubs(g, ctx);
    const msg = root.querySelector('.ck-msg');
    const html = message(g, ctx);
    if (msg.dataset.html !== html) {
      msg.dataset.html = html;
      msg.innerHTML = html;
      msg.querySelector('[data-a="next"]')?.addEventListener('click', () => ctx.act(g.chef, { type: 'next' }));
    }
    updateClocks();
  },

  overlay(g, ctx) {
    if (g.phase !== 'over') return null;
    const order = g.scores.map((s, i) => ({ s, i })).filter(x => g.seats[x.i]).sort((a, b) => b.s - a.s);
    const names = (g.winners || []).map(i => ctx.nameOf(i));
    const head = !names.length ? 'Thanks for playing!' : names.length > 1 ? `${names.join(' & ')} tie!` : `${names[0]} wins!`;
    return {
      key: 'over' + g.id,
      html: `<h2>${esc(head)}</h2>
        <p>${g.why === 'time' ? "Time's up!" : g.why === 'target' ? 'The target was reached.' : ''} The real win is the laughs.</p>
        <ol class="scores">${order.map(x => `<li>${esc(ctx.nameOf(x.i))} <b>${x.s} ${ICON.kiss}</b></li>`).join('')}</ol>
        <div class="buttons"><button class="big" data-do="again">Play again</button><button class="big ghost" data-do="lobby">Back to lobby</button></div>`,
    };
  },
};
