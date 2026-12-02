// Chef's Kiss on a phone. Cards arrive face up: slide one
// up into the selection area to play it. The Chef picks a Recipe Card the same way, then
// awards the Chef's Kiss here (or on the table).
import { $, setHud, setStatus, renderHand, toast } from './phone-kit.js?v=142';
import { face, wireBulbs, esc } from './ck-face.js?v=142';
import { movable } from './gesture.js?v=142';
import { openWorkshop, myCards } from './ck-workshop.js?v=4';
import { makeCustomCard } from './ck-custom.js?v=1';
import { funnyPicks, makeCards } from './laugh-engine.js?v=142';
import { ICON } from './ck-icons.js?v=1';
import { DISH, servings } from './ck-diner.js?v=2';

let ctx = null, v = null;
let chosen = -1;
let handKey = '', panelKey = '', boardKey = '', recipeKey = '';
let endsAt = 0, tickT = null, gameId = null;
let workshop = null;   // the Card Workshop panel, when it's open
// Laugh Engine (only when the host left it on): the funniest cards in this hand for this Recipe
// Card, and card ideas. Both arrive whenever they're ready; nothing here ever waits on them.
let laughKey = '', laughIds = [];

// ---------------------------------------------------------------- stored on this phone only

const LS = { deck: 'pod.ck.deck', life: 'pod.ck.lifetime', counted: 'pod.ck.counted' };
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, val) => { try { localStorage.setItem(k, JSON.stringify(val)); } catch {} };
const lifetime = () => read(LS.life, 0);

// Chef's Kisses Forever: every Kiss you win adds to this phone's lifetime counter.
function countKiss(key) {
  const done = read(LS.counted, []);
  if (done.includes(key)) return false;
  done.push(key);
  write(LS.counted, done.slice(-300));
  write(LS.life, lifetime() + 1);
  return true;
}

export function reset() {
  handKey = panelKey = boardKey = recipeKey = '';
  chosen = -1;
  laughKey = ''; laughIds = []; laughFrom = ''; clearTimeout(laughTimer);
  clearInterval(tickT);
  document.getElementById('ckPhone')?.remove();
  document.getElementById('ckOwnLobby')?.remove();
  workshop?.close(); workshop = null;
  const hl = document.getElementById('hudL');
  if (hl) hl.dataset.k = '';
}

export function renderLobby(c) {
  const you = c.st.you;
  $("#whoami").innerHTML = `<i style="background:var(--seat-${you})"></i>${esc(c.nameOf(you))}`;
  // before the game: an empty plate, and the room code
  const hl = $('#hudL');
  if (hl.dataset.k !== 'lobby' + you) {
    hl.dataset.k = 'lobby' + you;
    hl.style.setProperty('--seat-color', `var(--seat-${you})`);
    hl.innerHTML = `<span>Your plate</span><div class="ckp-plate">${DISH}</div><em>Ready to fill</em>`;
  }
  setHud('#hudC', 'Room', esc(c.st.room || ''), 'join code');
  setHud('#hudR', `Lifetime ${ICON.kiss}`, lifetime(), 'on this phone');
  document.getElementById('ckPhone')?.remove();
  ownLobby(c.st.lobby?.level || 'mild');
  sendOwns(c);
}

// ---------------------------------------------------------------- "Write your own card"
// Before the game: the deck the table is playing, and the button to write your own cards for it
// (signed-in accounts, 5 free, permanent). When a game starts, this account's cards for the table's
// deck are sent to the table, which deals them only into this player's hand.
const LEVEL_NAME = { mild: 'Mild', medium: 'Medium', hot: 'Hot' };
let ownSent = '';
function ownLobby(level) {
  let el = document.getElementById('ckOwnLobby');
  if (!el) { el = document.createElement('div'); el.id = 'ckOwnLobby'; el.className = 'ck-ownlobby'; $('#panel').after(el); }
  if (el.dataset.level === level) return;
  el.dataset.level = level;
  el.innerHTML = `<div class="ck-ownlobby-deck"><small>Table deck</small><b>${LEVEL_NAME[level]}</b></div>
    <button type="button" class="panel-btn ck-ownbtn">${ICON.pencil} Write your own card</button>`;
  el.querySelector('button').onclick = () => import('./ck-owncards.js?v=4').then(m => m.openOwnCards({ level, onSaved: () => { ownSent = ''; } }));
}
// The Expansions this account owns unlock them at the table (sent once per room and account).
let ownsSent = '';
async function sendOwns(c) {
  try {
    const m = await import('./ck-owncards.js?v=4');
    const u = await m.whoIs();
    if (!u) return;
    const key = c.st.room + ':' + u.uid;
    if (ownsSent === key) return;
    ownsSent = key;
    const { db } = await import('./firebase.js?v=6');
    const { doc, getDoc } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');
    const decks = (await getDoc(doc(db, 'users', u.uid))).data()?.decks;
    if (Array.isArray(decks) && decks.length) c.raw({ t: 'owns', decks });
  } catch { ownsSent = ''; }
}
async function sendOwn() {
  if (!v || v.phase === 'over') return;
  const key = v.id + ':' + v.level;
  if (ownSent === key) return;
  ownSent = key;
  try {
    const m = await import('./ck-owncards.js?v=4');
    const u = await m.whoIs();
    if (!u) return;
    const cards = (await m.loadMine(u)).filter(x => x.level === v.level);
    if (cards.length) send({ type: 'mine', cards: m.tableCards(u.uid, cards) });
  } catch { ownSent = ''; }
}

// ---------------------------------------------------------------- layout

function shell() {
  let el = document.getElementById('ckPhone');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'ckPhone';
  el.innerHTML = `
    <div class="ckp-recipe"></div>
    <div class="ckp-board"></div>
    <div class="ckp-zone">${ICON.up}<span></span></div>
    <div class="ckp-hand"></div>`;
  $('#status').after(el);
  return el;
}

const isRecipeTurn = () => v.isChef && v.phase === 'recipe';
const choosing = () => v.phase === 'play' && v.playing && !v.mine.length;
// Where this hand's picks come from: the table's Si (Gemma on the host) when it's running,
// otherwise the built-in scorer on this phone. The Si gets 3 seconds; then the scorer steps in.
const SI_WAIT = 3000;
let laughFrom = '', laughTimer = null;
function showPicks(key, ids, from) {
  if (laughKey !== key || !ids?.length) return;
  const mine = new Set(v.hand.map(c => c.id));
  const keep = ids.filter(id => mine.has(id));
  if (!keep.length) return;
  laughIds = keep; laughFrom = from; handKey = '';
  if (document.getElementById('ckPhone')) renderHandRow();
}
function localPicks(key) { funnyPicks(v.recipe, v.hand).then(ids => { if (laughFrom !== 'si') showPicks(key, ids, 'local'); }, () => {}); }
function askLaugh() {
  const on = v.laugh && choosing() && v.recipe && v.hand.length > 1;
  const key = on ? `${v.recipe.id}|${v.hand.map(c => c.id).join(',')}` : '';
  if (key !== laughKey) {
    laughKey = key; laughIds = []; laughFrom = '';
    clearTimeout(laughTimer);
    if (!on) return;
    if (v.laughSi === 'ready') laughTimer = setTimeout(() => { if (!laughFrom) localPicks(key); }, SI_WAIT);
    else localPicks(key);
  }
  // The Si's picks for this round have arrived (and nothing is showing yet): use them.
  if (on && !laughFrom && v.siPicks?.length) { clearTimeout(laughTimer); showPicks(key, v.siPicks, 'si'); }
}
const handCards = () => (isRecipeTurn() ? v.myRecipes : v.hand);
const canPlay = c => {
  if (!c) return false;
  if (c.kind === 'r') return isRecipeTurn();
  return v.phase === 'play' && v.playing && !v.mine.length;
};

function send(a) { ctx.send(a); }

function playCard(c, el) {
  if (!canPlay(c)) return;
  el?.classList.add('fly');
  navigator.vibrate?.(20);
  setTimeout(() => send(c.kind === 'r' ? { type: 'recipe', id: c.id } : { type: 'play', id: c.id }), el ? 180 : 0);
}

function renderHandRow() {
  const row = $('#ckPhone .ckp-hand');
  const cards = handCards() || [];
  const funny = !isRecipeTurn() && choosing() ? laughIds : [];
  const key = cards.map(c => c.id).join(',') + `|${v.phase}|${v.isChef}|${v.mine.length}|${funny.join(',')}`;
  if (key === handKey) return;
  handKey = key;
  row.innerHTML = '';
  row.classList.toggle('resting', !(isRecipeTurn() || (v.phase === 'play' && v.playing && !v.mine.length)));
  for (const c of cards) {
    const wrap = document.createElement('div');
    wrap.className = 'ckp-slot' + (funny.includes(c.id) ? ' laugh' : '');
    wrap.innerHTML = face(c) + (funny.includes(c.id) ? `<em class="ckp-laugh">${ICON.star} Funny pick</em>` : '');
    row.appendChild(wrap);
    gestures(wrap, c);
  }
  wireBulbs(row);
}

// Cards are face up. Swipe left or right to browse the row (the browser scrolls it); slide a card up
// to play it. A plain tap does nothing.
function gestures(wrap, c) {
  let x0 = 0, y0 = 0, dy = 0, drag = false, down = false;
  wrap.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    down = true; drag = false; dy = 0; x0 = e.clientX; y0 = e.clientY;
  });
  wrap.addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - x0;
    dy = e.clientY - y0;
    if (!drag && dy < -12 && Math.abs(dy) > Math.abs(dx) && canPlay(c)) {
      drag = true;
      try { wrap.setPointerCapture(e.pointerId); } catch {}
      $('#ckPhone .ckp-zone').classList.add('hot');
    }
    if (drag) wrap.style.transform = `translateY(${Math.min(0, dy)}px) rotate(${dx / 30}deg)`;
  });
  const up = e => {
    if (!down) return;
    down = false;
    $('#ckPhone .ckp-zone')?.classList.remove('hot');
    if (!drag) return;
    if (dy < -90 && e.type === 'pointerup') return playCard(c, wrap);
    wrap.style.transform = '';
  };
  wrap.addEventListener('pointerup', up);
  wrap.addEventListener('pointercancel', up);
}

function renderRecipe() {
  const box = $('#ckPhone .ckp-recipe');
  const show = v.recipe && v.phase !== 'recipe' && v.phase !== 'over';
  const key = show ? v.recipe.id : '';
  if (key === recipeKey) return;
  recipeKey = key;
  box.innerHTML = show ? face({ kind: 'r', ...v.recipe }) : '';
  if (show) { movable(box.firstElementChild, { max: 2.2 }); wireBulbs(box); }
}

function renderBoard() {
  const box = $('#ckPhone .ckp-board');
  let key = '';
  if (['judge', 'reveal'].includes(v.phase)) key = `${v.phase}|${v.round}|${v.winner}|${chosen}`;
  else if (v.phase === 'play' && v.mine.length) key = `mine|${v.round}|${v.mine.length}`;
  else if (v.phase === 'over') key = `over|${v.id}|${v.scores.join(',')}`;
  if (key === boardKey) return;
  boardKey = key;
  box.className = 'ckp-board';
  box.innerHTML = '';
  if (!key) return;
  if (key.startsWith('over')) {
    // the final scores, most Kisses first, the winners in red
    const rows = v.scores.map((n, i) => ({ n, i })).filter(x => ctx.st.seats[x.i]).sort((a, b) => b.n - a.n);
    box.innerHTML = `<ol class="ckp-final">${rows.map(x => `<li class="${v.winners?.includes(x.i) ? 'win' : ''}${x.i === ctx.st.you ? ' me' : ''}"><i style="background:var(--seat-${x.i})"></i><span>${esc(ctx.nameOf(x.i))}${v.winners?.includes(x.i) ? ICON.trophy : ''}</span><b>${x.n}</b>${ICON.kiss}</li>`).join('')}</ol>`;
  } else if (key.startsWith('mine')) {
    box.classList.add('mine');
    box.innerHTML = `<p>You played</p><div class="ckp-grid">${v.mine.map(c => face({ kind: 'i', ...c })).join('')}</div>`;
  } else {
    box.innerHTML = `<div class="ckp-grid">${v.reveal.map((c, i) => `
      <div class="ckp-pick${i === chosen ? ' sel' : ''}${v.phase === 'reveal' && i === v.winner ? ' won' : ''}${v.phase === 'reveal' && i !== v.winner ? ' lost' : ''}" data-i="${i}">
        ${face({ kind: 'i', ...c })}
        ${c.yours ? '<em class="ckp-yours">yours</em>' : ''}
        ${v.phase === 'reveal' && i === v.winner ? `<span class="ckp-kissmark">${ICON.kiss}</span>` : ''}
        ${v.phase === 'reveal' && c.seat !== undefined ? `<span class="ckp-who">${esc(ctx.nameOf(c.seat))}</span>` : ''}
      </div>`).join('')}</div>`;
    if (v.phase === 'judge' && v.isChef) {
      box.querySelectorAll('.ckp-pick').forEach(p => {
        p.onclick = e => {
          if (e.target.closest('.ck-bulb')) return;
          chosen = Number(p.dataset.i) === chosen ? -1 : Number(p.dataset.i);
          boardKey = panelKey = '';
          renderBoard();
          renderPanel();
        };
      });
    }
  }
  wireBulbs(box);
}

function renderPanel() {
  const key = [v.phase, v.round, v.isChef, v.playing, v.mine.length, chosen].join('|');
  if (key === panelKey) return;
  panelKey = key;
  const p = $('#panel');
  p.innerHTML = '';
  const row = document.createElement('div');
  row.className = 'row';
  const btn = (label, cls, fn) => { const b = document.createElement('button'); b.className = 'panel-btn ' + cls; b.innerHTML = label; b.onclick = fn; row.appendChild(b); return b; };

  if (v.phase === 'judge' && v.isChef) {
    const b = btn(`${ICON.kiss} Give the Chef's Kiss`, 'go ck-kiss', () => { if (chosen >= 0) { send({ type: 'kiss', i: chosen }); chosen = -1; } });
    b.disabled = chosen < 0;
    p.appendChild(row);
    return;
  }
  if (v.phase === 'over') return;
  btn(`${ICON.pencil} Card Workshop`, '', () => openCards());
  if (v.laugh && choosing() && v.recipe) btn(`${ICON.sparkle} Make me a card`, '', () => openCards('snack'));
  if (row.childElementCount) p.appendChild(row);
}

// ---------------------------------------------------------------- the Card Workshop (players' own cards)

// Card ideas for a Snack card: the table's ideas for this Recipe Card when it has some (fresh ones
// each time), otherwise the built-in idea maker on this phone.
let ideasShown = [];
function cardIdeas() {
  if (!v?.recipe) return Promise.resolve([]);
  if (v.siIdeas?.length) {
    let pool = v.siIdeas.filter(t => !ideasShown.includes(t));
    if (pool.length < 3) { ideasShown = []; pool = [...v.siIdeas]; }
    const pick = pool.sort(() => Math.random() - .5).slice(0, 3);
    ideasShown.push(...pick);
    return Promise.resolve(pick);
  }
  const avoid = [...(v.hand || []).map(c => c.t), ...myCards().map(c => c.text)];
  return makeCards(v.recipe, avoid).then(list => list.slice(0, 3), () => []);
}

// Cards written before the Card Workshop (the old "My cards" list) become Snack cards at the first
// table this phone opens the Workshop at.
function moveOldCards(level) {
  const old = read(LS.deck, []);
  if (!old.length) return;
  const list = myCards();
  for (const o of old) { try { list.push(makeCustomCard({ type: 'snack', text: o.t, flavor: o.d ? String(o.d).slice(0, 60) : null, level })); } catch {} }
  write('pod.ck.cards', list);
  write(LS.deck, []);
}

function openCards(startOn) {
  if (!v) return;
  moveOldCards(v.level);
  workshop = openWorkshop({
    level: v.level, startOn, send, toast,
    activeIds: () => v?.myCustom || [],
    ideas: v.laugh ? cardIdeas : null,
  });
}

// ---------------------------------------------------------------- render

// Your plate, top left: it fills up with each Chef's Kiss, like your plate at the table.
function hudPlate(you) {
  const el = $('#hudL'), n = v.scores[you] || 0, key = `${v.id}|${you}|${n}|${v.target}`;
  if (el.dataset.k === key) return;
  el.dataset.k = key;
  el.style.setProperty('--seat-color', `var(--seat-${you})`);
  el.innerHTML = `<span>Your plate</span><div class="ckp-plate">${DISH}</div><em><b>${n}</b>${v.target ? ` of ${v.target}` : ''} Kisses</em>`;
  const on = servings(n, v.target);
  el.querySelectorAll('.f').forEach(f => f.classList.toggle('on', Number(f.classList[1].slice(1)) <= on));
}

const clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function showClock() {
  if (!v) return;
  const left = endsAt ? endsAt - Date.now() : null;
  $('#hudC').innerHTML = left !== null ? `<span>Time</span><b class="${left < 5000 ? 'red' : ''}">${clock(left)}</b>` : `<span>Round</span><b>${v.round}</b>`;
}

export function render(c) {
  ctx = c;
  v = c.st.game;
  const you = c.st.you;
  if (v.id !== gameId) {
    gameId = v.id;
    handKey = panelKey = boardKey = recipeKey = '';
  }
  document.getElementById('ckOwnLobby')?.remove();
  sendOwn();
  sendOwns(c);
  if (v.phase !== 'judge') chosen = -1;
  endsAt = v.left !== null ? Date.now() + v.left : 0;
  clearInterval(tickT);
  tickT = setInterval(showClock, 250);
  showClock();

  // Lifetime Chef's Kisses.
  if (v.lastKiss && v.lastKiss.seat === you && countKiss(`${v.id}:${v.lastKiss.n}`)) navigator.vibrate?.([80, 60, 160]);
  if (v.phase === 'over' && v.winners?.includes(you)) countKiss(`${v.id}:bonus`);

  $('#whoami').innerHTML = `<i style="background:var(--seat-${you})"></i>${esc(c.nameOf(you))}${v.isChef && v.phase !== 'over' ? `<span class="ckp-chef">${ICON.hat} Chef</span>` : ''}`;
  hudPlate(you);
  setHud('#hudR', `Lifetime ${ICON.kiss}`, lifetime(), 'on this phone');

  const chefName = c.nameOf(v.chef);
  const myTurn = (v.isChef && ['recipe', 'judge'].includes(v.phase)) || (v.phase === 'play' && v.playing && !v.mine.length);
  document.body.classList.toggle('myturn', myTurn);
  document.body.classList.toggle('ck-chef', v.isChef);

  if (v.phase === 'over') {
    const won = v.winners?.includes(you);
    setStatus(won ? 'You win!' : v.winners?.length ? `${v.winners.map(i => c.nameOf(i)).join(' & ')} win${v.winners.length > 1 ? '' : 's'}!` : 'Game over', won ? 'Bonus Chef\'s Kiss added to your lifetime count' : 'The real win is the laughs. Look at the table.');
  } else if (v.phase === 'recipe') {
    if (v.isChef) setStatus("You're the Chef!", 'Swipe to browse your Recipe Cards, then slide one up.');
    else setStatus(`${chefName} is the Chef`, 'They are picking a Recipe Card. Your new hand of 5 arrives as soon as they do.');
  } else if (v.phase === 'play') {
    if (v.isChef) setStatus('Apprentices are choosing…', `${v.played} of ${v.expected} cards in`);
    else if (!v.playing) setStatus('Welcome to the kitchen!', "You'll be dealt in next round.");
    else if (!v.mine.length) setStatus('Play your best pairing', 'Swipe to browse, then slide a card up to play it.');
    else setStatus('Card played!', `Waiting for the others · ${v.played} of ${v.expected} in`);
  } else if (v.phase === 'judge') {
    if (v.isChef) setStatus("Award the Chef's Kiss", 'Tap your favorite pairing. Let them lobby you first!');
    else setStatus('Lobby the Chef!', `Talk up your card. ${chefName} is deciding.`);
  } else if (v.phase === 'reveal') {
    const w = v.reveal[v.winner];
    setStatus(w.yours ? "You got the Chef's Kiss!" : w.custom ? "A house card got the Chef's Kiss" : `${c.nameOf(w.seat)} got the Chef's Kiss`, `“${w.t}”`);
  }

  askLaugh();
  shell().dataset.phase = v.phase;
  renderRecipe();
  renderBoard();
  const zone = $('#ckPhone .ckp-zone');
  const zoneOn = isRecipeTurn() || (v.phase === 'play' && v.playing && !v.mine.length);
  zone.hidden = !zoneOn;
  zone.querySelector('span').textContent = isRecipeTurn() ? 'Slide a Recipe Card up here' : 'Slide an Ingredient Card up here to play it';
  $('#ckPhone .ckp-hand').hidden = v.phase === 'over' || (v.phase === 'judge' && v.isChef);
  renderHandRow();
  renderPanel();
  // The Workshop shows which cards are at this table: keep it current.
  if (!document.getElementById('ckWork')) workshop = null; else workshop?.redraw();
  renderHand([]);
}
