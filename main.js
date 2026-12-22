/* The screens, the pointer, and the thread that joins rules, animation and network. */
import * as F from './faces.js?v=b9a48944';
import { BY_ID, HEROES, CARDS, LOCATIONS, MONSTERS, TOKENS, REMIND, VERSION } from './cards.js?v=b9a48944';
import { Game, canInvoke, canHide, canAttack, attackTargets, targets, levelTargets, powerTargets, sunday, isBluff } from './engine.js?v=b9a48944';
import { Bot, LEVELS } from './ai.js?v=b9a48944';
import { View } from './view.js?v=b9a48944';
import { sfx, wake, mute, isMuted } from './sound.js?v=b9a48944';
import { openLink, newCode, newId, newSeed, PROTO, watchTables, inClaude } from './net.js?v=b9a48944';
import { say, Record, reportText } from './words.js?v=b9a48944';

const $ = (s) => document.querySelector(s), body = document.body;
const mem = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('sd-' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('sd-' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const ses = { get: (k) => { try { return JSON.parse(sessionStorage.getItem('sd-' + k)); } catch { return null; } }, set: (k, v) => { try { v === null ? sessionStorage.removeItem('sd-' + k) : sessionStorage.setItem('sd-' + k, JSON.stringify(v)); } catch { /* */ } } };
/** el('div.cls#id', {on:{click}}, ...children) */
function el(sel, o = {}, ...kids) { const [t, ...r] = sel.split(/(?=[.#])/), e = document.createElement(t || 'div'); for (const x of r) x[0] === '.' ? e.classList.add(x.slice(1)) : (e.id = x.slice(1)); if (typeof o === 'string' || o instanceof Node) { kids.unshift(o); o = {}; } for (const [k, v] of Object.entries(o)) if (k === 'on') for (const n in v) e.addEventListener(n, v[n]); else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v); e.append(...kids.filter((x) => x != null && x !== false)); return e; }
const btn = (text, sub, fn, cls = '') => { const b = el('button.b', { type: 'button', on: { click: () => { wake(); sfx('click'); fn(); } } }, text, sub ? el('small', sub) : null); if (cls) b.classList.add(...cls.split(' ')); return b; };
const cardEl = (id, w = 512) => { const c = el('canvas', { width: w, height: Math.round(w * 715 / 512), role: 'img', 'aria-label': `${BY_ID[id].name}. ${(BY_ID[id].text || '').replace(/\*\*/g, '')}` }); F.face(id, { canvas: c }); return c; };
let toastT = 0; const toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); };
async function copy(t, ok = 'Copied') { try { await navigator.clipboard.writeText(t); toast(ok); } catch { const a = el('textarea', { rows: 10, readonly: true }); a.value = t; dialog(el('div.dlg', el('h2', 'Copy this text'), a)); a.focus(); a.select(); } }

/* ---------------------------------------------------------------- dialogs */
let modalOff = null;
function dialog(node, { close = true, onclose } = {}) { const m = $('#modal'); if (modalOff) modalOff(); m.replaceChildren(node); m.hidden = false; if (close) node.prepend(btn('Close', '', () => shut(), 'x')); const k = (e) => { if (e.key === 'Escape' && close) shut(); }, c = (e) => { if (close && e.target === m) shut(); }; const shut = () => { m.hidden = true; m.replaceChildren(); removeEventListener('keydown', k); m.removeEventListener('click', c); modalOff = null; onclose && onclose(); }; addEventListener('keydown', k); m.addEventListener('click', c); modalOff = () => { onclose = null; shut(); }; return shut; }
/** Show cards and wait for a choice. mode: 'one', 'some' (n cards or any number) or 'look'. */
function chooseCards({ title, sub, ids, mode = 'one', n = null, out = '', ok, labels }) {
  return new Promise((done) => {
    const on = new Set(), many = ids.length > 6, go = mode === 'one' ? null : btn('', '', () => { shut(); done([...on].sort((a, b) => a - b)); }, 'go'), say2 = () => { if (!go) return; go.firstChild.textContent = ok(on.size); go.disabled = n !== null && on.size !== n; };
    const row = el('div.cards', ...ids.map((id, i) => { const b = el(mode === 'look' ? 'div.pick' : 'button.pick', { type: mode === 'look' ? null : 'button' }, cardEl(id, 420)); if (labels) b.append(el('span.tag', labels[i])); if (mode !== 'look') b.addEventListener('click', () => { sfx('card'); if (mode === 'one') { shut(); return done([i]); } if (on.has(i)) { on.delete(i); b.className = 'pick'; b.querySelector('.tag')?.remove(); } else { if (n !== null && on.size >= n) return; on.add(i); b.className = 'pick out'; b.append(el('span.tag', out)); } say2(); }); return b; }));
    if (go) go.prepend(''); const d = el('div.dlg.clear', el('h2', title), sub ? el('p', sub) : null, row, go); if (many) d.classList.add('many'); say2(); const shut = dialog(d, { close: false });
  });
}

/* ---------------------------------------------------------------- the rules */
function rules() {
  const S = (h, ...p) => [el('h3', h), ...p.map((x) => (Array.isArray(x) ? el('ul', ...x.map((y) => el('li', y))) : el('p', x)))];
  dialog(el('div.dlg', el('h2', 'How to play'), el('div.rules',
    ...S('The goal', 'You win when the enemy hero has no health left.'),
    ...S('Your turn is one day', 'Dawn: your day goes up by 1, your allies stand up, your Mist card turns over, you take your Bounty and draw a card.', 'Day: choose one of these.', ['Invoke a card. The number in its sun is its sun power. It can’t be higher than your day.', 'Hide a card face down in the Mist.', 'Rest: draw a card.', 'Use your hero power.'], 'Attacking is free, before or after that choice. So is one Level Up a day, and calling the enemy’s Mist.', 'Dusk: discard down to 7 cards.', 'On day 1, the second player makes two choices.'),
    ...S('Attacking', 'An ally can’t attack on the day it arrives. After that it attacks once a day: an enemy ally, the enemy hero or the monster. Both sides deal their Attack at the same time. Heroes don’t hit back. If an enemy ally has Guard, you must attack that one first, or the monster.'),
    ...S('Night', 'After both turns, from day 2. If there is no monster, the top one arrives. The d20 is rolled: on a 1 it misses, on a 20 it deals double damage. It strikes the player with more health, or both if you are tied. It hits that player’s Guard, and the Guard hits back. With no Guard, it hits the hero.', 'Whoever lands the last hit on a monster gets its Bounty at their next Dawn.'),
    ...S('The Mist', 'A hidden card takes effect at your next Dawn. You can hide any card, even one that is too strong for today. That is a bluff, and if nobody stops you, it works. An ally from the Mist can attack that same day.', 'On your turn, you can call the enemy’s Mist card.', ['It was a bluff: its owner takes its sun power as damage, and the card goes back to their hand.', 'It wasn’t: you take that damage, the card takes effect now, and its owner draws a card.']),
    ...S('Words on the cards', Object.entries(REMIND).map(([k, v]) => `${k}: ${v}`)),
    ...S('On this table', 'Click any card to read it up close. Drag a card from your hand onto the table to invoke it, onto the Mist to hide it, or onto an ally to Level Up. Click an ally that glows, then choose what it attacks. Click while something moves to speed it up.'))));
}

/* ---------------------------------------------------------------- one game at the table */
let T = null; // the table being played
class Table {
  constructor(o) {
    Object.assign(this, { mode: 'bot', me: 0, ...o }); T = this; this.rec = null; this.lines = []; this.ui = {}; body.classList.add('playing'); $('#screen').replaceChildren(); this.buildHud();
    this.view = new View($('#table'), $('#labels'), this.me, { names: this.names, speed: mem.get('speed', 1.15), quality: mem.get('quality', 0), onbusy: (b) => this.busy(b), onevent: (e) => this.heard(e), onapply: (s) => this.numbers(s), onlook: (e) => this.looked(e), onframe: () => this.frame() });
    this.pointer();
  }
  begin(cfg, log = []) {
    this.cfg = cfg; this.game = new Game(cfg); this.over = false; this.reported = false; this.lines = []; $('#labels').textContent = ''; for (const w of [this.ui.me, this.ui.foe]) w.children[1].textContent = ''; this.ui.me.children[0].textContent = this.names[this.me]; this.ui.foe.children[0].textContent = this.names[1 - this.me]; this.rec = new Record(cfg, this.names, this.mode === 'bot' ? `computer, ${this.level}` : this.mode); this.bot = this.mode === 'bot' ? new Bot(LEVELS[this.level]) : null; this.clear(); this.view.me = this.me; this.view.o.names = this.names;
    this.view.reset(cfg.heroes, cfg.heroes.map((h) => BY_ID[h].fac));
    if (log.length) { for (const [, a] of log) this.game.act(a); const ev = this.game.take(); for (const e of ev) { this.log(e); this.rec.see(e); if (e.t === 'first') this.view.order0 = e.p; if (e.t === 'table' && e.s.loc) this.view.setBg(e.s.loc.replace('loc-', '')); } this.view.apply(this.game.snap()); this.view.home(); this.view.hourTo(0.3); this.next(); } else this.view.play(this.game.take());
  }
  act(a) { if (!this.game.act(a)) { sfx('no'); return false; } this.clear(); this.net && this.net.mine(a); this.view.play(this.game.take()); return true; }
  busy(b) { this.moving = b; if (b) { this.clear(); this.status(); } else this.next(); }
  heard(e) { this.log(e); this.rec.see(e); this.bot && this.bot.watch(e, 1 - this.me); if (e.t === 'win') this.over = true; }
  log(e) { const x = say(e, this.names, this.me); if (!x) return; this.lines.push(x); if (this.lines.length > 500) this.lines.shift(); if (this.ui.log && !this.ui.log.hidden) this.drawLog(); }
  drawLog() { const L = this.ui.log; L.replaceChildren(...this.lines.map((x) => (Array.isArray(x) ? el('h3', x[1]) : el('p', x)))); L.scrollTop = 1e6; }

  /* -------------------- whose move is it */
  next() {
    if (this.dead || this.moving || !this.game) return; const w = this.game.want; this.clear(); if (!w) { if (!this.reported) { this.reported = true; this.finish(); } return; }
    this.status(); if (w.p === this.me) return this.mine(w);
    if (this.bot) { clearTimeout(this.bt); this.bt = setTimeout(() => this.think(), w.k === 'main' ? 380 : 200); } else if (this.net) this.net.pull();
  }
  /** The computer's move. It gets the decisions made so far, and never looks at what you hold. */
  async think() {
    const g = this.game, n = g.log.length, can = () => !this.dead && !this.moving && this.game === g && g.log.length === n && g.want && g.want.p !== this.me; if (!can()) return;
    let a = null; if (this.bot.o.deep && !this.noWorker) { this.wk ||= new Worker(new URL('./ai-worker.js?v=b9a48944', import.meta.url), { type: 'module' }); a = await new Promise((ok) => { const id = (this.wn = (this.wn || 0) + 1), t = setTimeout(() => ok(null), 6000); this.wk.onmessage = ({ data: d }) => { if (d.n === id) { clearTimeout(t); ok(d.a || null); } }; this.wk.onerror = () => { clearTimeout(t); ok(null); }; this.wk.postMessage({ n: id, cfg: g.cfg, log: g.log, level: this.level, seen: this.bot.seen }); }).catch(() => null); if (!a) { this.noWorker = true; this.bot.o.think = 250; } }
    if (!can()) return; if (!a || !g.act(a)) { a = this.bot.pick(g); if (!g.act(a)) return; } this.view.play(g.take());
  }
  get S() { return this.game.S; }
  get q() { return this.S.p[this.me]; }
  clear() { const v = this.view; if (!v) return; v.hl.clear(); v.arrow = null; v.mode = null; v.lowT = 0; v.sel = null; v.drag = null; this.aim = null; this.ask(); this.chips(); this.side(); this.side2(); }
  mine(w) {
    const q = this.q, N = (i) => BY_ID[q.hand[i].id];
    if (w.k === 'main') { this.view.home(); return this.glow(); }
    if (w.k === 'first') return this.ask('You rolled higher. The first player draws 4 cards, the second draws 6 and makes two choices on day 1.', btn('Go first', '', () => this.act('f' + this.me), 'go'), btn('Go second', '', () => this.act('f' + (1 - this.me))));
    if (w.k === 'mull') return void chooseCards({ title: 'Your first cards', sub: 'Click the cards you want to put back. You draw as many again. You can do this once.', ids: q.hand.map((c) => c.id), mode: 'some', out: 'Put back', ok: (n) => (n ? `Replace ${n} card${n > 1 ? 's' : ''}` : 'Keep them all') }).then((r) => this.act('m' + r.join('')));
    if (w.k === 'trim') return void chooseCards({ title: `Dusk: discard ${w.n} card${w.n > 1 ? 's' : ''}`, sub: 'You can keep 7.', ids: q.hand.map((c) => c.id), mode: 'some', n: w.n, out: 'Discard', ok: (n) => (n < w.n ? `Choose ${w.n - n} more` : 'Discard') }).then((r) => this.act('x' + r.join('.')));
    if (w.k === 'discard') return void chooseCards({ title: 'Discard a card', ids: q.hand.map((c) => c.id) }).then((r) => this.act('d' + r[0]));
    if (w.k === 'pick') return void chooseCards({ title: 'Take one card', sub: 'The others go under your deck.', ids: w.cards }).then((r) => this.act('k' + r[0]));
    if (w.k === 'redirect') { const G = w.o.filter((x) => x !== 'g-'); this.aiming({ text: `${w.n} damage is coming at Grizznak. A Goblin can take it.`, o: G, go: (x) => this.act(x), view: 'own', stop: ['Take the hit', () => this.act('g-')] }); return; }
    if (w.k === 'steal') { const e = this.S.p[1 - this.me]; return this.ask('Steal which one?', ...w.o.map((o) => btn(BY_ID[(o === 'W' ? e.weapon : e.relic).id].name, '', () => this.act(o), 'go'))); }
    if (w.k === 'target') { const c = BY_ID[w.id], txt = w.id === 'ilsa' ? 'Morning Blessing: choose an ally. It gets +2/+2.' : w.second ? `${c.name}: choose the second ally.` : c.kind === 'trap' ? `${c.name}: choose the ally that springs it.` : `${c.name}: choose.`; this.aiming({ text: txt, o: w.o, go: (x) => this.act(x), must: 1, id: w.id === 'ilsa' ? 'ilsa' : w.id }); }
  }
  /** Light up everything you can use now. */
  glow() {
    const S = this.S, p = this.me, q = this.q, v = this.view, G = (r, a = 0.8, c = [1, 0.78, 0.3]) => v.hl.set(r, { a, c }), blue = [0.5, 0.75, 1];
    v.hl.clear(); q.hand.forEach((c) => { if (canInvoke(S, p, c.id) || levelTargets(S, p, c.id).length) G('u' + c.u, 0.75); });
    q.b.forEach((a) => { if (canAttack(S, p, a) || (a.id === 'ysolde-captive' && !a.helped && q.b.length > 1)) G('u' + a.u, 0.85, [0.5, 1, 0.55]); }); if (q.weapon && !q.wused) G('u' + q.weapon.u, 0.85, [0.5, 1, 0.55]); if (powerTargets(S, p).length) G('h' + p, 0.45); if (S.p[1 - p].mist) { G('mist' + (1 - p), 0.5, blue); if (q.relic && q.relic.id === 'lantern') G('u' + q.relic.u, 0.7, blue); }
  }

  /* -------------------- choosing a target */
  refOf(x) { const S = this.S, p = this.me; if (x === 'M') return 'm'; if (x === 'X') return 'h' + (1 - p); if (x === 'H') return 'h' + p; if (x === 'W') return 'u' + S.p[p].weapon.u; if (x === 'R') return 'u' + S.p[p].relic.u; const i = +x[1]; return 'u' + (x[0] === 'E' ? S.p[1 - p].b[i] : S.p[p].b[i]).u; }
  /** o: legal codes; go(code). The camera rises above the side that matters. */
  aiming({ text, o, go, from = null, stop, must, id, view, keep }) {
    const v = this.view, foes = o.some((x) => x[0] === 'E' || x === 'M' || x === 'X'), own = o.some((x) => 'AHWRg'.includes(x[0])); v.hl.clear(); if (!keep) v.sel = null; this.chips();
    this.aim = { map: new Map(o.map((x) => [this.refOf(x), x])), go, from, foes }; const bad = [1, 0.28, 0.14], good = [0.45, 1, 0.5]; for (const [r, x] of this.aim.map) v.hl.set(r, { a: 1, c: x[0] === 'E' || x === 'M' || x === 'X' ? bad : good }); if (from) v.hl.set(from, { a: 0.9, c: [1, 0.8, 0.35] });
    v.mode = view || (foes && own ? 'both' : foes ? 'foe' : 'own'); v.lowT = 1; v.home(0.75); if (id) this.side(id, 'l'); this.ask(text, stop ? btn(stop[0], '', stop[1]) : must ? null : btn('Cancel', '', () => this.cancel()));
  }
  cancel() { sfx('click'); this.clear(); if (!this.moving) this.next(); }
  attack(u) { const S = this.S, i = this.q.b.findIndex((a) => a.u === u), a = this.q.b[i]; const o = attackTargets(S, this.me, a.kw.includes('flying')); if (!o.length) return toast('There is nothing to attack'); const g = o.length && !o.includes('X'); this.aiming({ text: g ? 'Attack what? A Guard is in the way.' : 'Attack what?', o, from: 'u' + u, id: a.id, live: a, go: (t) => this.act(`a${i}.${t}`) }); }
  power() {
    const o = powerTargets(this.S, this.me), H = BY_ID[this.q.hero]; if (!o.length) return toast(this.q.inv <= 0 ? 'You have made your choice for today' : this.q.hero === 'grizznak' ? 'Your side is full: 5 allies' : 'No ally to choose');
    if (o.length === 1 && o[0] === '-') return this.act('p-'); const t = o.filter((x) => x !== '-'); this.aiming({ text: `${H.power[0]}: choose.`, o: t, from: 'h' + this.me, id: H.id, view: 'own', go: (x) => this.act('p' + x) }); if (o.includes('-')) this.ui.ask.insertBefore(btn('Summon 2 Wolf Pups', '', () => this.act('p-'), 'go'), this.ui.ask.lastChild);
  }
  invoke(i, at) { const c = this.q.hand[i], o = targets(this.S, this.me, c.id); if (at && o.includes(at)) return this.act(`i${i}.${at}`); if (o.length > 1) return this.aiming({ text: `${BY_ID[c.id].name}: choose.`, o, id: c.id, go: (x) => this.act(`i${i}.${x}`) }); this.act('i' + i); }
  level(i) { const o = levelTargets(this.S, this.me, this.q.hand[i].id); if (o.length === 1) return this.act(`l${i}.${o[0]}`); this.aiming({ text: `Level Up ${BY_ID[this.q.hand[i].id].name} on which ally?`, o, id: this.q.hand[i].id, go: (x) => this.act(`l${i}.${x}`) }); }
  hide(i) { this.act('h' + i); }

  /* -------------------- a card of your hand, chosen */
  select(i) {
    const v = this.view, c = this.q.hand[i], S = this.S, p = this.me, d = BY_ID[c.id], q = this.q, day = sunday(S, p), L = []; v.sel = c.u; v.hover = c.u;
    const why = () => (d.kind === 'trap' ? 'Only from the Mist' : d.cost > day ? `From day ${d.cost}` : q.inv + q.extra <= 0 ? 'You have made your choice' : d.kind === 'ally' && q.b.length > 4 ? 'You have 5 allies' : 'No target');
    const inv = btn('Invoke', canInvoke(S, p, c.id) ? '' : why(), () => this.invoke(i), 'go'); inv.disabled = !canInvoke(S, p, c.id); L.push(inv);
    if (levelTargets(S, p, c.id).length) L.push(btn('Level Up', 'Free, once a day', () => this.level(i)));
    if (S.opts.mist) { const h = btn('Hide in the Mist', q.mist ? 'The Mist holds one card' : q.inv <= 0 ? 'You have made your choice' : d.kind === 'trap' ? 'Waits for an attack' : d.cost > day ? 'This is a bluff' : 'Not a bluff', () => this.hide(i)); h.disabled = !canHide(S, p); L.push(h); }
    this.chips(L, c.u);
  }
  chips(list, u) { const c = this.ui.chips; if (!c) return; this.chipU = list ? u : null; c.hidden = !list; c.replaceChildren(...(list || [])); }
  askCall() { const e = this.S.p[1 - this.me], n = sunday(this.S, 1 - this.me); this.view.hl.set('mist' + (1 - this.me), { a: 1, c: [0.5, 0.75, 1] }); this.ask(`Call it? If its sun power is higher than ${Math.max(n, e.mist.day)}, it’s a bluff and ${this.names[1 - this.me]} takes the damage. If not, you do.`, btn('Call the Mist', '', () => this.act('c'), 'go'), btn('Cancel', '', () => this.cancel())); }
  async looked(e) { await chooseCards({ title: e.hand ? 'Their hand and their Mist' : 'The card in their Mist', ids: [...(e.hand || []), ...(e.mist ? [e.mist] : [])], labels: [...(e.hand || []).map(() => 'Hand'), ...(e.mist ? ['Mist'] : [])], mode: 'look', ok: () => 'Done' }).catch(() => {}); }

  /* -------------------- what is written around the table */
  buildHud() {
    const h = $('#hud'), u = this.ui; h.hidden = false; h.replaceChildren(); u.foe = el('div.who.foe', el('b'), el('span')); u.me = el('div.who.me', el('b'), el('span')); u.acts = el('div#acts'); u.ask = el('div#ask.on', { hidden: true }); u.chips = el('div#chips', { hidden: true }); u.side = el('div#side', { hidden: true }); u.read = el('div#read', { hidden: true }); u.log = el('div#log.on', { hidden: true }); u.talk = el('div#talk', { hidden: true }); u.bar = el('div#bar');
    u.sound = btn(isMuted() ? 'Sound off' : 'Sound on', '', () => { mute(!isMuted()); u.sound.firstChild.textContent = isMuted() ? 'Sound off' : 'Sound on'; });
    u.bar.append(btn('Log', '', () => { u.log.hidden = !u.log.hidden; if (!u.log.hidden) this.drawLog(); }), btn('Rules', '', rules), ...(this.mode === 'net' ? [btn('Say', '', () => { u.talk.hidden = !u.talk.hidden; })] : []), u.sound, btn('Menu', '', () => this.menu()));
    u.talk.append(...['Hello!', 'Well played', 'Is that a bluff?', 'Ouch!', 'Thinking…', 'Good game'].map((t) => btn(t, '', () => { u.talk.hidden = true; this.net.say(t); this.said(this.me, t); })));
    h.append(u.foe, u.me, u.bar, u.talk, u.log, u.side, u.read, u.acts, u.chips, u.ask);
  }
  said(p, t) { const v = this.view, h = v.E.get('h' + p); if (h) v.float(v.pos(h, 40), t, 'big', 2.4); sfx('hover'); }
  numbers(s) { this.snapS = s; this.ui.acts.style.opacity = s.over || s.phase === 'night' || s.phase === 'setup' || (this.moving && s.cur !== this.me) ? 0 : 1; const line = (q) => `Day ${q.day}${q.sun !== q.day ? ` (counts as ${q.sun})` : ''}, hand ${q.hand.length}, deck ${q.deck}`; for (const [e, p] of [[this.ui.me, this.me], [this.ui.foe, 1 - this.me]]) { e.children[0].textContent = this.names[p]; e.children[1].textContent = s.p[p].day ? line(s.p[p]) : ''; e.classList.toggle('act', s.cur === p && s.phase !== 'night' && s.phase !== 'setup' && !s.over); } }
  status() {
    if (!this.moving) this.ui.acts.style.opacity = 1; const A = this.ui.acts, w = this.game && this.game.want; if (!w || this.over) return A.replaceChildren(); if (this.moving) { for (const b of A.querySelectorAll('button')) b.disabled = true; return; }
    if (w.p !== this.me) return A.replaceChildren(el('div.pips', w.k === 'main' ? `${this.names[w.p]}’s day${this.bot ? ` (${this.level})` : ''}` : `${this.names[w.p]} is choosing`)); if (w.k !== 'main') return A.replaceChildren();
    const q = this.q, S = this.S, n = q.inv + q.extra, L = [el('div.pips', n > 1 ? `${n} choices left` : n ? 'One choice left' : 'Choice made')]; const H = BY_ID[q.hero], pw = btn(H.power[0], 'Hero power', () => this.power()); pw.disabled = !powerTargets(S, this.me).length; const r = btn('Rest', S.loc === 'loc-inn' ? 'Draw 2 cards' : 'Draw a card', () => this.act('r')); r.disabled = q.inv <= 0; let sure = false; const e = btn('End day', '', () => { if (q.inv > 0 && !sure) { sure = true; e.replaceChildren('End day', el('small', 'Skip your choice?')); return; } this.act('e'); }, 'go'); L.push(pw, r); if (S.p[1 - this.me].mist) L.push(btn('Call the Mist', 'Bluff or not?', () => this.askCall())); else e.classList.add('wide'); L.push(e); A.replaceChildren(...L);
  }
  ask(text, ...b) { const a = this.ui.ask; if (!a) return; a.hidden = !text; a.replaceChildren(...(text ? [el('span', text), ...b.filter(Boolean)] : [])); this.ui.acts.hidden = !!text; }
  /** A readable card at the edge while you choose. */
  side(id, at) { const s = this.ui.side; if (!s) return; if (!id) { s.hidden = true; s.dataset.k = ''; return; } const k = id + at; if (s.dataset.k === k && !s.hidden) return; s.dataset.k = k; s.className = at; s.hidden = false; s.replaceChildren(cardEl(id, 640), ...this.tips(id)); }
  tips(id, live) {
    const d = BY_ID[id], T2 = (d.text || '') + ' ' + (d.bounty || '') + (d.levelup ? ' Level Up' : ''), keys = new Set(Object.keys(REMIND).filter((k) => T2.includes(k))); for (const k of (live ? live.kw : (d.kw || '').split(' '))) { const n = k && k[0].toUpperCase() + k.slice(1); if (REMIND[n]) keys.add(n); } if (live && live.prone) keys.add('Prone');
    const L = [...keys].map((k) => el('p', el('b', k + ': '), REMIND[k])); if (d.levelup) L.push(el('p', el('b', 'Level Up: '), 'put it on that ally, free, once a day. Its damage and tokens stay.')); if (live && live.max) L.unshift(el('p', el('b', 'Now: '), `${live.atk} Attack, ${live.hp} of ${live.max} health.`, live.exh ? ' It has attacked today.' : '')); return L.length ? [el('div.tips', ...L)] : [];
  }
  menu() {
    const speeds = [['Slow', 0.8], ['Normal', 1.15], ['Fast', 1.8]], quals = [['Auto', 0], ['Best', 1], ['Light', 0.55]], seg = (L, cur, fn) => { const s = el('div.seg', ...L.map(([n, v]) => el('button', { type: 'button', 'aria-pressed': String(v === cur), on: { click: (e) => { for (const b of s.children) b.setAttribute('aria-pressed', String(b === e.target)); fn(v); } } }, n))); return s; };
    const shut = dialog(el('div.dlg', el('h2', 'Menu'), el('div', el('label.l', 'Animation speed'), seg(speeds, mem.get('speed', 1.15), (v) => { mem.set('speed', v); this.view.speed = v; })), el('div', el('label.l', 'Picture quality'), seg(quals, mem.get('quality', 0), (v) => { mem.set('quality', v); this.view.auto = v; this.view.st.q = v || 1; })), el('div.row', this.over ? null : btn('Give up', '', () => { shut(); this.concede(this.me); this.net && this.net.quit(); }), btn('Leave the table', '', () => { shut(); this.leave(); }))));
  }
  concede(p) { if (this.over || !this.game) return; this.over = true; const s = this.game.snap(); s.over = true; s.win = 1 - p; s.phase = 'over'; this.game.pend = null; this.view.q.length = 0; this.view.play([{ t: 'win', p: 1 - p, s }]); }
  leave() { this.dead = true; this.wk && this.wk.terminate(); clearTimeout(this.bt); this.view.destroy(); this.net && this.net.close(); T = null; body.classList.remove('playing'); $('#hud').hidden = true; $('#hud').replaceChildren(); const c = $('#table'), n = c.cloneNode(); c.replaceWith(n); ses.set('table', null); home(); }

  /* -------------------- the pointer */
  frame() {
    const v = this.view, c = this.ui.chips; if (this.chipU != null) { const e = v.E.get(this.chipU); if (e) { const H = innerHeight, px = Math.min(470, Math.max(210, H * 0.5)), s = v.inHand(e), r = s.sx + px * 0.36 + 12, left = r + 214 > innerWidth - 190; c.style.left = (left ? s.sx - px * 0.36 - 222 : r) + 'px'; c.style.top = H - px * 0.62 - 6 + 'px'; } }
    if (this.aim && this.aim.from && this.mx) { const e = [...v.E.values()].find((x) => x.ref === this.aim.from), t = this.over2 && this.aim.map.has(this.over2.ref) ? v.pos(this.over2, 3) : v.st.ground(this.mx[0], this.mx[1], 3); if (e) v.arrow = { from: v.pos(e, 8), to: t, h: 46, c: this.aim.foes ? [1, 0.35, 0.15] : [0.45, 1, 0.5] }; } else v.arrow = null;
  }
  pick(x, y) { // what is under the pointer
    const v = this.view, H = innerHeight, n = this.snapS ? this.snapS.p[this.me].hand.length : 0;
    if (n && !v.insp) { const s0 = v.handSlot(0, n), raised = v.hover != null && v.handIx(v.hover) >= 0 ? v.E.get(v.hover) : null; if (raised) { const h = v.inHand(raised); if (Math.abs(x - h.sx) < h.px * 0.36 && Math.abs(y - h.sy) < h.px * 0.5 && (y < H - s0.h * 0.5 || this.mode2 === 'touch')) return raised; } if (y > s0.y - s0.h * 0.5) for (let i = n - 1; i >= 0; i--) { const s = v.handSlot(i, n), w = i === n - 1 ? s.w / 2 : s.gap - s.w / 2; if (x > s.x - s.w / 2 && x < s.x + w && y > s.y - s.h * 0.5) return v.E.get(this.snapS.p[this.me].hand[i].u); } }
    let best = null; const g = v.st.ground(x, y, 2); for (const e of v.E.values()) { if (!e.home || e.home.hand !== undefined || e.busy) continue; const k = e.k; if (Math.abs(g[0] - k.x) < 33 * k.s && Math.abs(g[2] - k.z) < 45 * k.s && (!best || k.y > best.k.y)) best = e; } if (best) return best;
    for (const p of Object.values(v.piles)) { const k = p.cards[p.cards.length - 1]; if (k && Math.abs(g[0] - k.x) < 33 && Math.abs(g[2] - k.z) < 45) return { pile: p }; } return null;
  }
  pointer() {
    const c = $('#table'), v = this.view; let down = null, hold = 0; c.oncontextmenu = (e) => e.preventDefault();
    const at = (e) => { this.mx = [e.clientX, e.clientY]; this.mode2 = e.pointerType === 'touch' ? 'touch' : 'mouse'; };
    const over = (e) => { const t = this.pick(e.clientX, e.clientY); this.over2 = t && !t.pile ? t : null; const hand = t && t.home && t.home.hand !== undefined && t.home.p === this.me, main = this.main(); if (v.sel == null) { const h = hand && !this.aim ? t.u : null; if (h !== v.hover) { v.hover = h; if (h) sfx('hover'); } } else if (hand && t.u !== v.sel && e.pointerType === 'mouse') { v.hover = v.sel; } c.style.cursor = t && (this.aim ? this.aim.map.has(t.ref) : main || !hand) ? 'pointer' : ''; if (this.aim && t && t.id && t.ref !== this.aim.from && !hand) this.side2(t); else this.side2(); };
    c.onpointerdown = (e) => {
      wake(); at(e); if (v.insp) return this.closeRead(); if (this.moving) { v.fast = true; } if (e.pointerType === 'touch') { v.sel == null && (v.hover = null); over(e); } const t = this.pick(e.clientX, e.clientY); if (e.button === 2) { t && this.read(t); return; } down = { x: e.clientX, y: e.clientY, t, id: e.pointerId, drag: false }; try { c.setPointerCapture(e.pointerId); } catch { /* */ } clearTimeout(hold); if (e.pointerType === 'touch' && t && !t.pile) hold = setTimeout(() => { if (down && !down.drag) { down = null; this.read(t); } }, 520);
    };
    c.onpointermove = (e) => {
      at(e); if (down && down.t && !down.drag && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 9) { clearTimeout(hold); const t = down.t; if (this.main() && t.home && t.home.hand !== undefined && t.home.p === this.me && !this.aim) { down.drag = 'card'; this.chips(); v.sel = null; v.hover = null; v.lowT = 0.6; this.dropHints(t); sfx('card'); } else if (this.main() && !this.aim && this.ready(t)) { down.drag = 'aim'; this.use(t); } }
      if (down && down.drag === 'card') { v.drag = { u: down.t.u, x: e.clientX, y: e.clientY }; return; } over(e);
    };
    c.onpointerup = (e) => {
      clearTimeout(hold); at(e); const d = down; down = null; if (!d) return; const t = this.pick(e.clientX, e.clientY);
      if (d.drag === 'card') { v.drag = null; v.lowT = 0; return this.drop(d.t, e.clientX, e.clientY); } if (d.drag === 'aim') { if (this.aim && t && this.aim.map.has(t.ref)) this.aim.go(this.aim.map.get(t.ref)); return; }
      if (this.aim) { if (t && this.aim.map.has(t.ref)) { sfx('click'); return this.aim.go(this.aim.map.get(t.ref)); } if (!t || t.ref === this.aim.from) { if (!this.ui.ask.textContent.includes('Cancel')) return; return this.cancel(); } return this.read(t); }
      if (!t) { if (v.sel != null) { v.sel = v.hover = null; this.chips(); } return; }
      if (t.home && t.home.hand !== undefined && t.home.p === this.me) { if (!this.main()) return this.read(t); sfx('click'); if (v.sel === t.u) { v.sel = null; return this.chips(); } return this.select(v.handIx(t.u)); }
      v.sel = null; this.chips(); if (this.main() && this.ready(t)) { sfx('click'); return this.use(t); } this.read(t);
    };
    c.onpointerleave = () => { if (v.sel == null) v.hover = null; this.over2 = null; this.side2(); };
    this.keys = (e) => { if (this.dead) return removeEventListener('keydown', this.keys); if (e.key === 'Escape') { if (v.insp) this.closeRead(); else if (this.aim && this.ui.ask.textContent.includes('Cancel')) this.cancel(); else { v.sel = v.hover = null; this.chips(); } } }; addEventListener('keydown', this.keys);
  }
  main() { const w = this.game && this.game.want; return !this.moving && !!w && w.k === 'main' && w.p === this.me; }
  side2(t) { if (t) { const x = this.mx[0] < innerWidth / 2; this.ui.side2 ||= (() => { const s = el('div#side'); s.id = 'side'; this.ui.side.after(s); return s; })(); const s = this.ui.side2, k = t.id + t.sig; if (s.dataset.k !== k) { s.dataset.k = k; s.replaceChildren(cardEl(t.id, 640)); } s.className = 'r'; s.hidden = false; } else if (this.ui.side2) this.ui.side2.hidden = true; }
  /** Is there something to do with this card on the table right now? */
  ready(t) { if (t.pile || !t.ref) return false; const p = this.me, S = this.S, q = this.q, a = q.b.find((x) => x.u === t.u); if (a) return canAttack(S, p, a) || (a.id === 'ysolde-captive' && !a.helped && q.b.length > 1); if (q.weapon && t.u === q.weapon.u) return !q.wused; if (q.relic && t.u === q.relic.u) return q.relic.id === 'lantern' && !!S.p[1 - p].mist; return t.ref === 'mist' + (1 - p); }
  use(t) {
    const S = this.S, q = this.q, i = q.b.findIndex((x) => x.u === t.u), a = q.b[i]; if (a) { if (a.id === 'ysolde-captive' && !a.helped) return this.aiming({ text: 'Ysolde: give which ally +2 Attack this turn?', o: q.b.map((_, k) => 'A' + k).filter((_, k) => k !== i), from: t.ref, id: a.id, go: (x) => this.act(`y${i}.${x[1]}`) }); return this.attack(a.u); }
    if (q.weapon && t.u === q.weapon.u) { const o = attackTargets(S, this.me, false); return this.aiming({ text: 'Attack what? Your hero takes damage back.', o, from: t.ref, id: q.weapon.id, go: (x) => this.act('w' + x) }); } if (q.relic && t.u === q.relic.u) return this.ask('Discard the Hooded Lantern to look at their Mist card and draw a card?', btn('Use it', '', () => this.act('n'), 'go'), btn('Cancel', '', () => this.cancel())); this.askCall();
  }
  dropHints(t) { const S = this.S, p = this.me, v = this.view, c = this.q.hand[v.handIx(t.u)]; if (!c) return; v.hl.clear(); for (const x of levelTargets(S, p, c.id)) v.hl.set(this.refOf(x), { a: 1, c: [1, 0.8, 0.3] }); if (canInvoke(S, p, c.id) && BY_ID[c.id].kind === 'spell') for (const x of targets(S, p, c.id)) v.hl.set(this.refOf(x), { a: 1, c: x[0] === 'E' || x === 'M' ? [1, 0.28, 0.14] : [0.45, 1, 0.5] }); if (canHide(S, p)) v.st.wellB[0] = 1.2; }
  drop(t, x, y) {
    const v = this.view, i = v.handIx(t.u), S = this.S, p = this.me, back = () => { this.clear(); this.glow(); this.status(); }; if (i < 0) return back(); const c = this.q.hand[i], g = v.st.ground(x, y, 2), o = this.pick(x, y), m = v.st.wellP[0]; if (y > innerHeight - v.hy * 0.55) return back();
    if (Math.abs(g[0] - m[0]) < 40 && Math.abs(g[2] - m[1]) < 56) { if (canHide(S, p)) return this.hide(i); back(); return toast(this.q.mist ? 'The Mist already holds a card' : S.opts.mist ? 'You have made your choice for today' : 'No Mist in your first game'); }
    const code = (L) => o && !o.pile && L.find((z) => this.refOf(z) === o.ref); const lv = code(levelTargets(S, p, c.id)); if (lv) return this.act(`l${i}.${lv}`); if (canInvoke(S, p, c.id)) { this.clear(); return this.invoke(i, code(targets(S, p, c.id))); } back(); const d = BY_ID[c.id]; toast(d.kind === 'trap' ? 'A Trap only works from the Mist' : d.cost > sunday(S, p) ? `You can invoke this from day ${d.cost}, or hide it today` : this.q.inv + this.q.extra <= 0 ? 'You have made your choice for today' : 'You can’t invoke this now');
  }

  /* -------------------- reading a card up close */
  read(t) {
    const v = this.view; if (t.pile) { const p = +t.pile.ref.slice(-1); if (t.pile.ref.startsWith('dis')) { const L = this.S.p[p].dis.map((c) => c.id).reverse(); return void chooseCards({ title: `${this.names[p]}: discard pile`, sub: 'Newest first', ids: L, mode: 'look', ok: () => 'Close' }); } if (t.pile.ref.startsWith('deck')) return toast(`${t.pile.n} cards left in ${p === this.me ? 'your' : 'their'} deck`); t = v.E.get('wild'); if (!t) return; }
    if (t.home && t.home.hand !== undefined && t.home.p !== this.me) return; if (!t.id) return toast('Only its owner can look at this card'); if (!v.inspect(t.u)) return; v.hover = v.sel = null; this.chips(); this.side(); this.side2(); this.ui.acts.style.visibility = this.ui.ask.style.visibility = 'hidden';
    const s = this.snapS, live = s.p.flatMap((q) => q.b).find((a) => a.u === t.u) || (s.mon && s.mon.u === t.u ? s.mon : null), r = this.ui.read; r.replaceChildren(...this.tips(t.id, live && { kw: [], ...live }), el('p', { style: 'color:#cdbf9f;text-shadow:0 1px 4px #000' }, t.ref === 'wild' ? 'The next monster. Click to put it back.' : 'Click to put it back.')); r.hidden = false;
  }
  closeRead() { this.view.uninspect(); this.ui.read.hidden = true; this.ui.acts.style.visibility = this.ui.ask.style.visibility = ''; }

  /* -------------------- the end, and the report */
  finish() {
    if (this.dead) return; const r = this.rec.r, win = r.win; let note = {}; const w = win === this.me; save(r, note);
    const fun = el('div.seg', ...[1, 2, 3, 4, 5].map((n) => el('button', { type: 'button', 'aria-pressed': 'false', on: { click: (e) => { for (const b of fun.children) b.setAttribute('aria-pressed', String(b === e.target)); note.fun = n; save(r, note); } } }, String(n)))), txt = el('textarea', { rows: 2, placeholder: 'A card that felt too strong, a rule that was unclear…', on: { change: () => { note.text = txt.value.trim().slice(0, 600); save(r, note); } } });
    this.again = btn(this.mode === 'net' ? 'Play again' : 'Play again', this.mode === 'net' ? 'Same table' : '', () => (this.mode === 'net' ? this.net.rematch() : (shut(), this.begin({ ...this.cfg, seed: newSeed() }))), 'go');
    const F2 = (n, t) => el('div', el('b', String(n)), el('span', t)); const shut = this.endShut = dialog(el('div.dlg.end', el('h2', win < 0 ? 'A draw' : w ? 'You win' : `${this.names[win]} wins`), chart(r, this.me), el('div.facts', F2(r.days, 'days'), F2(`${r.min} min`, 'at the table'), F2(r.hides ? `${r.bluffs} of ${r.hides}` : 0, 'hidden cards were bluffs'), F2(`${r.callsRight} right, ${r.callsWrong} wrong`, 'calls'), F2(r.slain.length, 'monsters slain')), el('div', el('label.l', 'How fun was this game?'), fun), el('div', el('label.l', 'Anything to note for the next version?'), txt), el('div.row', this.again, btn('Copy the report', '', () => { note.text = txt.value.trim(); save(r, note); copy(reportText(r, note), 'Report copied'); }), btn('Leave', '', () => { note.text = txt.value.trim(); save(r, note); shut(); this.leave(); }))), { close: false });
  }
}
/** Health of both heroes, day by day. */
function chart(r, me) {
  const L = r.hp.map((x, i) => [i, x]).filter(([, x]) => x), n = Math.max(1, L[L.length - 1][0]), X = (i) => 40 + (i / n) * 470, Y = (v) => 128 - (v / 30) * 112, NS = 'http://www.w3.org/2000/svg', S = (t, a, x) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (x != null) e.textContent = x; return e; }, svg = S('svg', { viewBox: '0 0 640 158', role: 'img', 'aria-label': 'Health of both heroes by day' }), C = (p) => (p === me ? '#7cc6ff' : '#ff8a5c');
  for (const v of [0, 10, 20, 30]) { svg.append(S('line', { x1: 40, x2: 510, y1: Y(v), y2: Y(v), stroke: 'rgba(240,194,90,.16)' }), S('text', { x: 30, y: Y(v) + 5, fill: '#b9ae97', 'font-size': 14, 'text-anchor': 'end' }, v)); } const step = Math.ceil(n / 10); for (let i = 0; i <= n; i += step) svg.append(S('text', { x: X(i), y: 150, fill: '#b9ae97', 'font-size': 14, 'text-anchor': 'middle' }, i ? i : 'Day'));
  const ends = [0, 1].map((p) => Y(L[L.length - 1][1][p])); if (Math.abs(ends[0] - ends[1]) < 18) { const up = ends[0] <= ends[1] ? 0 : 1; ends[up] -= 9; ends[1 - up] += 9; } for (const p of [0, 1]) { svg.append(S('polyline', { points: L.map(([i, x]) => `${X(i)},${Y(x[p])}`).join(' '), fill: 'none', stroke: C(p), 'stroke-width': 3, 'stroke-linejoin': 'round' }), S('text', { x: X(n) + 10, y: Math.min(ends[p] + 5, 134), fill: C(p), 'font-size': 16 }, r.names[p].slice(0, 14))); } return svg;
}
let db = null; if (inClaude()) window.claude.use('db').then((x) => { db = x; }).catch(() => {});
function save(r, note) { const L = mem.get('games', []), g = { ...r, note: { ...note } }, i = L.findIndex((x) => x.at === r.at); if (i >= 0) L[i] = g; else L.push(g); mem.set('games', L.slice(-60)); if (db) { clearTimeout(save.t); save.t = setTimeout(() => db.doc('games/' + r.at.replace(/[^0-9]/g, '')).set(JSON.parse(JSON.stringify(g))).catch(() => {}), 700); } }
function past() { const L = mem.get('games', []).slice().reverse(); dialog(el('div.dlg.past', el('h2', 'Past games'), L.length ? el('table', el('tr', ...['Date', 'Winner', 'Loser', 'Days', 'Calls', 'Fun'].map((x) => el('th', x))), ...L.map((r) => { const w = Math.max(0, r.win), n = (p) => `${BY_ID[r.heroes[p]].name} (${r.names[p]})`; return el('tr', ...[new Date(r.at).toLocaleDateString(), r.win < 0 ? 'Draw' : n(w), n(1 - w), r.days, `${r.callsRight} right, ${r.callsWrong} wrong`, r.note && r.note.fun ? r.note.fun : ''].map((x) => el('td', String(x)))); })) : el('p', 'Games you finish on this device are listed here.'), L.length ? el('div.row', btn('Copy all reports', '', () => copy(L.map((r) => reportText(r, r.note || {})).join('\n\n'), 'Reports copied'), 'go')) : null)); }

/* ---------------------------------------------------------------- a table with a friend */
class Net {
  constructor(st) { this.st = st; this.peer = null; this.used = 0; this.table = null; this.up = false; }
  async open() { ses.set('id', this.st.id); this.link = await openLink(this.st.c, this.st.id, (m) => this.hear(m), (s) => { this.up = s === 'on'; this.onstatus && this.onstatus(s); }); if (this.shut) return this.link.close(); this.push(); }
  push() { this.link && this.link.set(this.st); if (this.table) ses.set('table', { st: this.st, cfg: this.table.cfg, log: this.table.game.log, names: this.table.names }); }
  hear(m) {
    if (typeof m !== 'object' || m.seat === this.st.seat || typeof m.l !== 'string' || m.l.length > 4000) { if (m && m.seat === this.st.seat && this.st.seat === 1 && !this.st.w && this.onfull) this.maybeFull = 1; return; } if (this.st.w && m.id !== this.st.w) { const gone = this.link && this.link.has ? !this.link.has(this.st.w) : Date.now() - (this.seen || 0) > 9000; if (this.table || !gone) return; this.st.w = null; this.st.r = 0; } if (m.v !== PROTO) { this.onold && this.onold(); return; } if (m.w && m.w !== this.st.id) { this.onfull && this.onfull(); return; } if (!BY_ID[m.h] || !BY_ID[m.h].power) return;
    const first = !this.st.w; this.peer = m; m.n = String(m.n || 'Friend').slice(0, 20); if (first) { this.st.w = m.id; this.push(); }
    this.seen = Date.now(); if (m.em && m.em[0] !== this.emSeen) { const old = this.emSeen === undefined; this.emSeen = m.em[0]; if (!old && this.table) this.table.said(1 - this.st.seat, String(m.em[1]).slice(0, 40)); }
    this.onpeer && this.onpeer(m); if (this.st.r > (this.table ? this.g : 0) && m.r === this.st.r && m.w === this.st.id) this.start(); else if (this.table) { if (m.x === this.g && !this.table.over) this.table.concede(1 - this.st.seat); this.pull(); if (m.r > this.g && this.table.over && this.table.again && this.st.r === this.g) this.table.again.lastChild.textContent = `${m.n} is ready`; }
  }
  start() {
    const A = this.st.seat ? this.peer : this.st, B = this.st.seat ? this.st : this.peer, fresh = this.g !== this.st.r; if (!fresh) return; this.g = this.st.r; this.st.l = ''; this.used = 0; this.st.g = this.g; const cfg = { seed: (A.sd ^ Math.imul(B.sd, 31) ^ Math.imul(this.g, 0x9e3779b1)) >>> 0, heroes: [A.h, B.h], opts: { ...A.o } }, names = [A.n, B.n]; if (names[0] === names[1]) names[1] += ' 2';
    if (this.table) { this.table.endShut && this.table.endShut(); this.table.names = names; } else { this.table = new Table({ mode: 'net', me: this.st.seat, names, net: this }); } this.table.begin(cfg); this.push(); this.pull();
  }
  mine(a) { this.st.l += (this.st.l ? ' ' : '') + a; this.push(); }
  /** Take the friend's next decision when the table is ready for it. */
  pull() { const t = this.table, m = this.peer; if (!t || t.dead || !m || t.moving || t.over || m.g !== this.g) return; const w = t.game.want; if (!w || w.p === t.me) return; const L = m.l ? m.l.split(' ') : []; if (this.used >= L.length) return; const a = L[this.used++]; if (!t.game.act(a)) { toast('The two tables no longer agree. Start a new game.'); console.error('desync', a, w); return; } this.push(); t.view.play(t.game.take()); }
  say(t) { this.st.em = [Date.now(), t]; this.push(); }
  quit() { this.st.x = this.g; this.push(); }
  rematch() { this.st.r = this.g + 1; this.table.again.disabled = true; this.table.again.lastChild.textContent = `Waiting for ${this.peer ? this.peer.n : 'your friend'}`; this.push(); if (this.peer) this.hear(this.peer); }
  close() { this.shut = 1; this.link && this.link.close(); }
  resume(s) { this.g = this.st.g; this.used = s.log.filter(([p]) => p !== this.st.seat).length; this.st.l = s.log.filter(([p]) => p === this.st.seat).map((x) => x[1]).join(' '); this.table = new Table({ mode: 'net', me: this.st.seat, names: s.names, net: this }); this.table.begin(s.cfg, s.log); }
}

/* ---------------------------------------------------------------- the first screen */
const pick = { name: mem.get('name', ''), hero: mem.get('hero', 'roland'), full: mem.get('full', true) };
let stopWatch = () => {};
const opts = () => ({ mist: pick.full, loc: pick.full, lvl: pick.full });
function home(msg) {
  stopWatch(); const s = $('#screen'), code = el('input.code', { type: 'text', maxlength: 5, placeholder: 'CODE', 'aria-label': 'Table code', autocomplete: 'off', on: { keydown: (e) => e.key === 'Enter' && join(code.value) } }), name = el('input', { type: 'text', maxlength: 20, value: pick.name, placeholder: 'Your name', id: 'nm', autocomplete: 'nickname', on: { input: () => { pick.name = name.value; mem.set('name', pick.name); } } });
  const H = el('div.heroes', ...HEROES.map((h) => el('button.hero', { type: 'button', 'aria-label': h.name, 'aria-pressed': String(h.id === pick.hero), on: { click: (e) => { wake(); sfx('card'); pick.hero = h.id; mem.set('hero', h.id); for (const b of H.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } } }, cardEl(h.id, 640)))), seg = el('div.seg', ...[['Full game', true], ['First game', false]].map(([n, v]) => el('button', { type: 'button', 'aria-pressed': String(v === pick.full), on: { click: (e) => { pick.full = v; mem.set('full', v); for (const b of seg.children) b.setAttribute('aria-pressed', String(b === e.target)); tell(); } } }, n))), hint = el('p', { style: 'color:var(--dim);font-size:16.5px' }), tell = () => { hint.textContent = pick.full ? 'With Traps, the Mist, Level Up and a Location.' : 'No Traps, Mist, Level Up or Location.'; }, open = el('div.stack'); tell();
  s.replaceChildren(el('div.home', el('div', el('p.ver', `Open Quest, rules and cards ${VERSION}`), inClaude() ? el('div.share', document.createElement('claude-people'), document.createElement('claude-share')) : null, el('h1', 'Sunstone Duel'), el('p.sub', msg || 'A duel for two around the marsh of Hollowmere. Choose your hero, open a table and send your friend the code.'), el('div.stack', name, el('div', seg, hint), btn('Open a table', 'You get a code for your friend', () => host(), 'go'), el('div.row', code, btn('Join', '', () => join(code.value), 'fix')), open, btn('Play the computer', 'Easy, medium or hard', () => practice()), el('div.row', btn('Rules', '', rules), btn('Past games', '', past)))), H));
  watchTables((L) => { open.replaceChildren(...L.slice(0, 4).map((t) => btn(`Join ${t.name}`, `Table ${t.code}`, () => join(t.code)))); }).then((f) => { stopWatch = f; });
}
const me = () => (pick.name.trim() || 'Player').slice(0, 20);
/** Choose how strong the computer is, and whom it plays. */
function practice(level, rival) {
  const mine = BY_ID[pick.hero], L = HEROES.filter((h) => h.fac !== mine.fac);
  if (LEVELS[level]) { stopWatch(); const foe = BY_ID[rival] || L[Math.floor(Math.random() * L.length)]; return void new Table({ mode: 'bot', me: 0, level, names: [me(), foe.name === me() ? 'Rival' : foe.name] }).begin({ seed: newSeed(), heroes: [mine.id, foe.id], opts: opts() }); }
  let lv = mem.get('level', 'easy'), foe = null; const ABOUT = { easy: 'Plays one move at a time and makes mistakes. Good for learning.', medium: 'Plans its whole turn, and bluffs.', hard: 'Thinks through many possible days ahead. It never sees your hand or your Mist.' }, hint = el('p', { style: 'color:var(--dim)' }), tell = () => { hint.textContent = ABOUT[lv]; };
  const seg = (list, on, fn) => { const x = el('div.seg', ...list.map(([n, v]) => el('button', { type: 'button', 'aria-pressed': String(v === on), on: { click: (e) => { sfx('click'); for (const b of x.children) b.setAttribute('aria-pressed', String(b === e.target)); fn(v); } } }, n))); return x; }; tell();
  const shut = dialog(el('div.dlg', { style: 'width:min(520px,94vw)' }, el('h2', 'Play the computer'), el('div', el('label.l', 'How strong?'), seg([['Easy', 'easy'], ['Medium', 'medium'], ['Hard', 'hard']], lv, (v) => { lv = v; mem.set('level', v); tell(); }), hint), el('div', el('label.l', `Who plays against ${mine.name}?`), seg([['Surprise me', null], ...L.map((h) => [h.name, h.id])], null, (v) => { foe = v; })), btn('Start', pick.full ? 'Full game' : 'First game rules', () => { shut(); practice(lv, foe); }, 'go')));
}
const state = (seat, c) => ({ v: PROTO, c, id: newId(), seat, n: me(), h: pick.hero, sd: newSeed(), o: opts(), w: null, r: 0, g: 0, l: '', x: 0 });
function host() { stopWatch(); lobby(new Net(state(0, newCode()))); }
function join(c) { c = c.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 5) return toast('A table code has 5 letters or digits'); stopWatch(); lobby(new Net(state(1, c))); }
function lobby(net) {
  const st = net.st, s = $('#screen'), fig = (h, n) => el('figure', h ? cardEl(h, 340) : el('div.empty', n), h ? el('b', n) : ''), vs = el('div.vs'), p = el('p.sub'), go = btn('Start', '', () => { st.r = 1; go.disabled = true; net.push(); draw(); if (net.peer) net.hear(net.peer); }, 'go'); let conn = 'wait', slow = false; setTimeout(() => { slow = true; if (!net.table && !net.shut) draw(); }, 12000);
  const link = location.protocol.startsWith('http') && !inClaude() ? `${location.origin}${location.pathname}?t=${st.c}${location.search.includes('net=') ? '&net=' + new URLSearchParams(location.search).get('net') : ''}` : null;
  const draw = () => { const m = net.peer; go.disabled = !m || st.r > 0; vs.replaceChildren(fig(st.h, st.n), el('h2', 'against'), m ? fig(m.h, m.n) : fig(null, st.seat ? 'Looking for the table' : 'An empty chair')); p.textContent = conn !== 'on' && inClaude() && net.link && net.link.kind !== 'room' ? 'This view can’t reach other players. Open the page while signed in to Claude, with an invitation from its owner.' : conn !== 'on' ? (slow ? 'This network seems to block the connection. Try another Wi-Fi, or share your phone’s mobile data.' : 'Connecting…') : !m ? (st.seat ? 'Looking for this table. Check the code if this takes long.' : inClaude() ? 'Your friend opens this same page and joins with the code, or clicks your name in the list.' : 'Send this code or the link to your friend.') : st.r ? `Waiting for ${m.n} to start.` : m.r ? `${m.n} is ready.` : `${m.n} is here. Both of you press Start.`; };
  net.onstatus = (x) => { conn = x; draw(); }; net.onpeer = () => { if (!net.table) draw(); }; net.onfull = () => { net.close(); home(); toast('This table already has two players'); }; net.onold = () => { p.textContent = 'You and your friend have different versions of this page. Both of you reload it.'; };
  s.replaceChildren(el('div.lobby', el('p.ver', st.seat ? 'Joining table' : 'Your table'), el('div.big', st.c), p, el('div.row', go, link ? btn('Copy the link', '', () => copy(link, 'Link copied')) : btn('Copy the code', '', () => copy(st.c, 'Code copied')), btn('Leave', '', () => { net.close(); home(); })), vs)); draw(); net.open();
}

/* ---------------------------------------------------------------- start */
window.sd = null;
addEventListener('error', (e) => console.error('page', e.message));
(async () => {
  const ids = [...HEROES, ...CARDS, ...LOCATIONS, ...MONSTERS, ...TOKENS].map((c) => c.id), n = new Set(ids.map(F.artOf)).size, wait = el('p.ver', 'Laying out the table…'); let k = 0; $('#screen').replaceChildren(el('div.lobby', wait)); await F.loadFonts(); await F.loadUi(); await F.loadArt(ids, () => { wait.textContent = `Laying out the table… ${Math.round((++k / n) * 100)}%`; });
  window.sd = { get T() { return T; }, practice, pick };
  const q = new URLSearchParams(location.search), was = ses.get('table'); if (q.get('hero') && BY_ID[q.get('hero')]) pick.hero = q.get('hero'); if (q.get('name')) pick.name = q.get('name');
  try { document.createElement('canvas').getContext('webgl2') || home('This browser can’t draw the table. Try a recent Chrome, Edge, Firefox or Safari.'); } catch { /* */ }
  if (was && was.st && was.st.v === PROTO) { const n = new Net(was.st); try { n.resume(was); await n.open(); return; } catch (e) { console.error(e); ses.set('table', null); } }
  if (q.get('t')) { if (!pick.name) pick.name = 'Friend'; home(); const c = q.get('t').toUpperCase().slice(0, 5); $('.code').value = c; $('.home .sub').textContent = `You are invited to table ${c}. Choose your hero, then press Join.`; } else home();
})();
