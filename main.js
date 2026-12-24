/* The screens, the pointer, and the thread that joins rules, animation and network. */
import * as F from './faces.js?v=d591861d';
import { BY_ID, HEROES, CARDS, LOCATIONS, MONSTERS, TOKENS, REMIND, VERSION } from './cards.js?v=d591861d';
import { Game, canInvoke, canHide, canAttack, attackTargets, targets, levelTargets, powerTargets, sunday, isBluff } from './engine.js?v=d591861d';
import { Bot, LEVELS } from './ai.js?v=d591861d';
import { View } from './view.js?v=d591861d';
import { sfx, wake, mute, isMuted } from './sound.js?v=d591861d';
import { openLink, newCode, newId, newSeed, PROTO, watchTables, inClaude } from './net.js?v=d591861d';
import { say, Record, reportText } from './words.js?v=d591861d';
import { lessons, HOLD } from './tutor.js?v=d591861d';
import { t, tn, kw, remind, inText, lang, setLang, LANGS } from './lang.js?v=d591861d';

const $ = (s) => document.querySelector(s), body = document.body;
const mem = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('sd-' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('sd-' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const ses = { get: (k) => { try { return JSON.parse(sessionStorage.getItem('sd-' + k)); } catch { return null; } }, set: (k, v) => { try { v === null ? sessionStorage.removeItem('sd-' + k) : sessionStorage.setItem('sd-' + k, JSON.stringify(v)); } catch { /* */ } } };
/** el('div.cls#id', {on:{click}}, ...children) */
function el(sel, o = {}, ...kids) { const [t, ...r] = sel.split(/(?=[.#])/), e = document.createElement(t || 'div'); for (const x of r) x[0] === '.' ? e.classList.add(x.slice(1)) : (e.id = x.slice(1)); if (o === null || typeof o === 'string' || o instanceof Node) { kids.unshift(o); o = {}; } for (const [k, v] of Object.entries(o)) if (k === 'on') for (const n in v) e.addEventListener(n, v[n]); else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v); e.append(...kids.filter((x) => x != null && x !== false)); return e; }
/** Two or more choices side by side; list: [label, value]. */
const seg = (list, on, fn) => { const x = el('div.seg', ...list.map(([n, v]) => el('button', { type: 'button', 'aria-pressed': String(v === on), on: { click: (e) => { sfx('click'); for (const b of x.children) b.setAttribute('aria-pressed', String(b === e.target)); fn(v); } } }, n))); return x; };
const btn = (text, sub, fn, cls = '') => { const b = el('button.b', { type: 'button', on: { click: () => { wake(); sfx('click'); fn(); } } }, text, sub ? el('small', sub) : null); if (cls) b.classList.add(...cls.split(' ')); return b; };
const cardEl = (id, w = 512) => { const c = el('canvas', { width: w, height: Math.round(w * 715 / 512), role: 'img', 'aria-label': `${BY_ID[id].name}. ${(BY_ID[id].text || '').replace(/\*\*/g, '')}` }); F.face(id, { canvas: c }); return c; };
let toastT = 0; const toast = (s) => { const e = $('#toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); };
async function copy(s, ok = t('Copied')) { try { await navigator.clipboard.writeText(s); toast(ok); } catch { const a = el('textarea', { rows: 10, readonly: true }); a.value = s; dialog(el('div.dlg', el('h2', t('Copy this text')), a)); a.focus(); a.select(); } }

/* ---------------------------------------------------------------- dialogs */
let modalOff = null;
function dialog(node, { close = true, onclose } = {}) { const m = $('#modal'); if (modalOff) modalOff(); m.replaceChildren(node); m.hidden = false; if (!node.classList.contains('clear')) { const [h, ...rest] = node.children, row = rest.at(-1)?.matches('.row') ? rest.pop() : null; h.className = 'plate'; node.append(el('div.in', ...rest)); if (row) node.append(row); if (close) node.append(btn(t('Close'), '', () => shut(), 'shut')); } const k = (e) => { if (e.key === 'Escape' && close) shut(); }, c = (e) => { if (close && e.target === m) shut(); }; const shut = () => { m.hidden = true; m.replaceChildren(); removeEventListener('keydown', k); m.removeEventListener('click', c); modalOff = null; onclose && onclose(); }; addEventListener('keydown', k); m.addEventListener('click', c); modalOff = () => { onclose = null; shut(); }; return shut; }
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
  dialog(el('div.dlg', el('h2', t('How to play')), el('div.rules',
    ...S(t('The goal'), t('You win when the enemy hero has no health left.')),
    ...S(t('Your turn is one day'), t('Dawn: your day goes up by 1, your allies stand up, your Mist card turns over, you take your Bounty and draw a card.'), t('Day: choose one of these.'), [t('Invoke a card. The number in its sun is its sun power. It can’t be higher than your day.'), t('Hide a card face down in the Mist.'), t('Rest: draw a card.'), t('Use your hero’s skill.')], t('Attacking is free, before or after that choice. So is letting one ally rise a day, and calling the enemy’s Mist.'), t('Dusk: discard down to 7 cards.'), t('On day 1, the second player makes two choices.')),
    ...S(t('Attacking'), t('An ally can’t attack on the day it arrives. After that it attacks once a day: an enemy ally, the enemy hero or the monster. Both sides deal their Attack at the same time. Heroes don’t hit back.'), t('On watch: an ally that hasn’t attacked since your last Dawn is upright, and on watch. When an enemy ally attacks your hero, your ally on watch with the most Attack hits it, and takes no damage itself.'), t('Guard: while an ally with Guard is upright, enemies can’t attack your hero. They can still attack your allies, and spells can still hurt your hero.')),
    ...S(t('Night'), t('After both turns, from day 2. If there is no monster, the top one arrives. The d20 is rolled: on a 1 it misses, on a 20 it deals double damage. The monster follows the noise: it strikes each player who attacked the enemy hero since last night. If nobody did, it strikes the player with more health, or both if you are tied. It hits that player’s upright Guard, and the Guard hits back. With no Guard, it hits the hero.'), t('Whoever lands the last hit on a monster gets its Bounty at their next Dawn.')),
    ...S(t('The Mist'), t('A hidden card takes effect at your next Dawn. You can hide any card, even one that is too strong for today. That is a bluff, and if nobody stops you, it works. An ally from the Mist can attack that same day.'), t('On your turn, you can call the enemy’s Mist card.'), [t('It was a bluff: its owner takes its sun power as damage, and the card goes back to their hand.'), t('It wasn’t: you take that damage, the card takes effect now, and its owner draws a card.')]),
    ...S(t('Words on the cards'), Object.keys(REMIND).map((k) => `${kw(k)}${lang() === 'fr' ? '\u00a0' : ''}: ${remind(k)}`)),
    ...S(t('On this table'), t('Click any card to read it up close. Drag a card from your hand onto the table to invoke it, onto the Mist to hide it, or onto an ally it can rise from. Click an ally that glows, then choose what it attacks. Click while something moves to speed it up.')))));
}

/* ---------------------------------------------------------------- one game at the table */
let T = null; // the table being played
class Table {
  constructor(o) {
    Object.assign(this, { mode: 'bot', me: 0, tut: pick.tut, seen: new Set(), due: [], ...o }); T = this; this.rec = null; this.evs = []; this.ui = {}; body.classList.add('playing'); $('#screen').replaceChildren(); this.buildHud();
    this.view = new View($('#table'), $('#labels'), this.me, { names: this.names, speed: mem.get('speed', 1.15), quality: mem.get('quality', 0), onbusy: (b) => this.busy(b), onevent: (e) => this.heard(e), onapply: (s) => this.numbers(s), onlook: (e) => this.looked(e), onbefore: (e) => this.teach('before', e), onafter: (e, next) => this.teach('after', e, next), onframe: () => this.frame() });
    this.pointer();
  }
  begin(cfg, log = []) {
    this.cfg = cfg; this.game = new Game(cfg); this.over = false; this.reported = false; this.evs = []; this.due = []; this.unteach(); $('#labels').textContent = ''; for (const w of [this.ui.me, this.ui.foe]) w.children[1].textContent = ''; this.ui.me.children[0].textContent = this.names[this.me]; this.ui.foe.children[0].textContent = this.names[1 - this.me]; this.rec = new Record(cfg, this.names, this.mode === 'bot' ? `computer, ${this.level}` : this.mode); this.bot = this.mode === 'bot' ? new Bot(LEVELS[this.level]) : null; this.clear(); this.view.me = this.me; this.view.o.names = this.names;
    this.view.reset(cfg.heroes, cfg.heroes.map((h) => BY_ID[h].fac));
    if (log.length) { for (const [, a] of log) this.game.act(a); const ev = this.game.take(); for (const e of ev) { this.log(e); this.rec.see(e); if (e.t === 'first') this.view.order0 = e.p; if (e.t === 'table' && e.s.loc) this.view.setBg(e.s.loc.replace('loc-', '')); } this.view.apply(this.game.snap()); this.view.home(); this.view.hourTo(0.3); this.next(); } else this.view.play(this.game.take());
  }
  act(a) { if (!this.game.act(a)) { sfx('no'); return false; } this.clear(); this.net && this.net.mine(a); this.view.play(this.game.take()); return true; }
  busy(b) { this.moving = b; if (b) { this.clear(); this.status(); } else if (this.newLang) this.relang(); else this.next(); }
  /** Another language in the middle of a game: every card, mat, button and line of the log is written again. */
  relang() {
    if (this.moving) { this.newLang = true; this.drawLesson(); return; } this.newLang = false; const open = !this.ui.log.hidden; this.view.relang(); this.ui = {}; this.buildHud(); if (this.snapS) this.numbers(this.snapS); if (open) { this.ui.log.hidden = false; this.drawLog(); } this.next();
  }
  heard(e) { this.log(e); this.rec.see(e); this.bot && this.bot.watch(e, 1 - this.me); if (e.t === 'win') this.over = true; }
  log(e) { this.evs.push(e); if (this.evs.length > 900) this.evs.shift(); if (this.ui.log && !this.ui.log.hidden) this.drawLog(); }
  drawLog() { const L = this.ui.log; L.replaceChildren(...this.evs.map((e) => say(e, this.names, this.me)).filter(Boolean).map((x) => (Array.isArray(x) ? el('h3', x[1]) : el('p', x)))); L.scrollTop = 1e6; }

  /* -------------------- the tutorial (the lessons are in tutor.js) */
  scene(o) { return { g: this, s: this.S, me: this.me, foe: 1 - this.me, ...o }; }
  /** Lessons about what the table shows. The animations wait until you have read them. */
  async teach(when, e, next) {
    if (!this.tut || this.over || e.t === 'win') return; if (when === 'before' && e.t === 'roll') this.view.apply(e.s); const L = lessons(when, this.scene({ e, s: when === 'after' ? e.s : this.view.s || e.s, old: this.old }), this.seen); if (when === 'after') this.old = e.s;
    for (const l of L) if (!this.due.some((x) => x.id === l.id)) this.due.push(l); if (when === 'after' && next && HOLD.has(next.t)) return; const due = this.due.splice(0).slice(0, 2); for (const l of due) if (this.tut && !this.dead && !this.over) await this.lesson(l);
  }
  /** Show one lesson: the camera goes there, the cards glow, and the game waits. Resolves to false when something else took its place. */
  lesson(l, block = true) {
    this.unteach(); this.seen.add(l.id); if (this.mode === 'net') ses.set('tut', { on: true, seen: [...this.seen] }); const v = this.view; sfx('flip');
    return new Promise((done) => {
      this.les = { ...l, block, done }; body.classList.toggle('teach', block); const E = (l.at || []).map((r) => [...v.E.values()].find((x) => x.ref === r)).filter(Boolean), C = E.filter((e) => e.home && e.home.hand === undefined);
      if (block) { v.hl.clear(); v.sel = v.hover = null; this.chips(); this.side(); this.side2(); } for (const e of E) v.hl.set(e.ref, { a: 1, c: [1, 0.82, 0.4] });
      if (block && l.place !== 'c' && (l.box || C.length)) { let b = l.box; if (!b) { const X = C.map((e) => e.home.x), Z = C.map((e) => e.home.z); b = [Math.min(...X) - 85, Math.max(...X) + 85, Math.min(...Z) - 80, Math.max(...Z) + 80]; } const w = Math.max(b[1] - b[0], 230), m = (b[0] + b[1]) / 2; v.camOn = 1; v.lowT = 0.6; v.look([[m - w / 2, m + w * 1.35, b[2], b[3]].map(Math.round), 50, 0, [0.1, 0.16, 0.03], 32], 0.8); this.les.side = 1; }
      this.drawLesson();
    });
  }
  drawLesson() {
    const l = this.les; if (!l) return; if (l.el) { l.el.remove(); Object.assign(l, l.make() || {}); } const rich = (s) => s.split('**').map((x, i) => (i % 2 ? el('b', x) : x)), ok = btn(t('Got it'), '', () => this.unteach(true), 'go');
    l.el = el('div.on.lesson', { role: 'dialog', 'aria-label': l.title }, el('p.ver', t('Tutorial')), el('h3', l.title), el('p', ...rich(l.text)), el('div.row', btn(t('Turn it off'), '', () => this.tutor(false)), ok)); l.el.classList.add(l.side ? 'r' : l.block ? 'c' : 't'); $('#hud').append(l.el); for (const m of l.els || []) m.remove(); l.els = (l.marks || []).map(() => { const N = 'http://www.w3.org/2000/svg', v = document.createElementNS(N, 'svg'); v.setAttribute('class', 'mark'); for (let i = 0; i < 3; i++) v.append(document.createElementNS(N, 'path')); return v; }); $('#hud').append(...l.els); if (l.ring) $(l.ring)?.classList.add('ring'); if (l.block) ok.focus({ preventScroll: true });
  }
  unteach(read = false) { const l = this.les; if (!l) return; this.les = null; l.el && l.el.remove(); for (const m of l.els || []) m.remove(); body.classList.remove('teach'); for (const x of document.querySelectorAll('.ring')) x.classList.remove('ring'); if (l.block) { this.view.hl.clear(); if (!this.moving) this.view.home(); } l.done(read); if (read && !l.block) this.tip(); }
  /** On or off, in the middle of a game too. */
  tutor(on) { this.tut = on; keepTut(on); if (this.mode === 'net') ses.set('tut', { on, seen: [...this.seen] }); this.due = []; if (!on) this.unteach(true); else if (this.main()) this.next(); }
  /** A word about the card you just clicked. It doesn't stop you from playing it. */
  tip() { const v = this.view, i = v.sel == null ? -1 : v.handIx(v.sel); if (!this.tut || !this.main() || i < 0) return; const L = lessons('pick', this.scene({ d: BY_ID[this.q.hand[i].id] }), this.seen); if (L.length) this.lesson(L[0], false); }

  /* -------------------- whose move is it */
  next() {
    if (this.dead || this.moving || !this.game) return; const w = this.game.want; this.clear(); if (!w) { if (!this.reported) { this.reported = true; this.finish(); } return; }
    this.status(); if (w.p === this.me) return this.mine(w);
    if (this.bot) { clearTimeout(this.bt); this.bt = setTimeout(() => this.think(), w.k === 'main' ? 380 : 200); } else if (this.net) this.net.pull();
  }
  /** The computer's move. It gets the decisions made so far, and never looks at what you hold. */
  async think() {
    const g = this.game, n = g.log.length, can = () => !this.dead && !this.moving && this.game === g && g.log.length === n && g.want && g.want.p !== this.me; if (!can()) return;
    let a = null; if (this.bot.o.deep && !this.noWorker) { this.wk ||= new Worker(new URL('./ai-worker.js?v=d591861d', import.meta.url), { type: 'module' }); a = await new Promise((ok) => { const id = (this.wn = (this.wn || 0) + 1), t = setTimeout(() => ok(null), 6000); this.wk.onmessage = ({ data: d }) => { if (d.n === id) { clearTimeout(t); ok(d.a || null); } }; this.wk.onerror = () => { clearTimeout(t); ok(null); }; this.wk.postMessage({ n: id, cfg: g.cfg, log: g.log, level: this.level, seen: this.bot.seen }); }).catch(() => null); if (!a) { this.noWorker = true; this.bot.o.think = 250; } }
    if (!can()) return; if (!a || !g.act(a)) { a = this.bot.pick(g); if (!g.act(a)) return; } this.view.play(g.take());
  }
  get S() { return this.game.S; }
  get q() { return this.S.p[this.me]; }
  clear() { const v = this.view; if (!v) return; if (this.les && !this.les.block) this.unteach(); v.hl.clear(); v.arrow = null; v.mode = null; v.lowT = 0; v.sel = null; v.drag = null; this.aim = null; this.ask(); this.chips(); this.side(); this.side2(); }
  mine(w) {
    const q = this.q; if (this.tut && !this.les) { const L = lessons(w.k === 'main' ? 'main' : 'want', this.scene({ w }), this.seen); if (L.length && (this.given = this.givenAt === this.game.log.length ? this.given : 0) < 2) { this.givenAt = this.game.log.length; this.given++; return void this.lesson(L[0]).then((ok) => { if (ok && !this.moving && this.game.want === w) this.next(); }); } } if (this.les && this.les.block) return;
    if (w.k === 'main') { this.view.home(); return this.glow(); }
    if (w.k === 'first') return this.ask(t('You rolled higher. The first player draws 4 cards, the second draws 6 and makes two choices on day 1.'), btn(t('Go first'), '', () => this.act('f' + this.me), 'go'), btn(t('Go second'), '', () => this.act('f' + (1 - this.me))));
    if (w.k === 'mull') return void chooseCards({ title: t('Your first cards'), sub: t('Click the cards you want to put back. You draw as many again. You can do this once.'), ids: q.hand.map((c) => c.id), mode: 'some', out: t('Put back'), ok: (n) => (n ? tn(n, 'Replace {n} card', 'Replace {n} cards') : t('Keep them all')) }).then((r) => this.act('m' + r.join('')));
    if (w.k === 'trim') return void chooseCards({ title: tn(w.n, 'Dusk: discard {n} card', 'Dusk: discard {n} cards'), sub: t('You can keep 7.'), ids: q.hand.map((c) => c.id), mode: 'some', n: w.n, out: t('Discard this'), ok: (n) => (n < w.n ? t('Choose {n} more', { n: w.n - n }) : t('Discard them')) }).then((r) => this.act('x' + r.join('.')));
    if (w.k === 'discard') return void chooseCards({ title: t('Discard a card'), ids: q.hand.map((c) => c.id) }).then((r) => this.act('d' + r[0]));
    if (w.k === 'pick') return void chooseCards({ title: t('Take one card'), sub: t('The others go under your deck.'), ids: w.cards }).then((r) => this.act('k' + r[0]));
    if (w.k === 'redirect') { const G = w.o.filter((x) => x !== 'g-'); this.aiming({ text: t('{n} damage is coming at Grizznak. A Goblin can take it.', { n: w.n }), o: G, go: (x) => this.act(x), view: 'own', stop: [t('Take the hit'), () => this.act('g-')] }); return; }
    if (w.k === 'steal') { const e = this.S.p[1 - this.me]; return this.ask(t('Steal which one?'), ...w.o.map((o) => btn(BY_ID[(o === 'W' ? e.weapon : e.relic).id].name, '', () => this.act(o), 'go'))); }
    if (w.k === 'target') { const c = BY_ID[w.id], txt = w.id === 'ilsa' ? t('Morning Blessing: choose an ally. It gets +2 to Attack and health.') : w.second ? t('{x}: choose the second ally.', { x: c.name }) : c.kind === 'trap' ? t('{x}: choose the ally that springs it.', { x: c.name }) : t('{x}: choose.', { x: c.name }); this.aiming({ text: txt, o: w.o, go: (x) => this.act(x), must: 1, id: w.id === 'ilsa' ? 'ilsa' : w.id }); }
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
    v.mode = view || (foes && own ? 'both' : foes ? 'foe' : 'own'); v.lowT = 1; v.home(0.75); if (id) this.side(id, 'l'); this.ask(text, stop ? btn(stop[0], '', stop[1]) : must ? null : btn(t('Cancel'), '', () => this.cancel()));
  }
  cancel() { sfx('click'); this.clear(); if (!this.moving) this.next(); }
  attack(u) { const S = this.S, i = this.q.b.findIndex((a) => a.u === u), a = this.q.b[i]; const o = attackTargets(S, this.me, a.kw.includes('flying')); if (!o.length) return toast(t('There is nothing to attack')); const g = o.length && !o.includes('X'); this.aiming({ text: g ? t('Attack what? A Guard protects the hero.') : t('Attack what?'), o, from: 'u' + u, id: a.id, live: a, go: (x) => this.act(`a${i}.${x}`) }); }
  power() {
    const o = powerTargets(this.S, this.me), H = BY_ID[this.q.hero]; if (!o.length) return toast(this.q.inv <= 0 ? t('You have made your choice for today') : this.q.hero === 'grizznak' ? t('Your side is full: 5 allies') : t('No ally to choose'));
    if (o.length === 1 && o[0] === '-') return this.act('p-'); const some = o.filter((x) => x !== '-'); this.aiming({ text: t('{x}: choose.', { x: H.power[0] }), o: some, from: 'h' + this.me, id: H.id, view: 'own', go: (x) => this.act('p' + x) }); if (o.includes('-')) this.ui.ask.insertBefore(btn(t('2 Wolf Pup tokens'), '', () => this.act('p-'), 'go'), this.ui.ask.lastChild);
  }
  invoke(i, at) { const c = this.q.hand[i], o = targets(this.S, this.me, c.id); if (at && o.includes(at)) return this.act(`i${i}.${at}`); if (o.length > 1) return this.aiming({ text: t('{x}: choose.', { x: BY_ID[c.id].name }), o, id: c.id, go: (x) => this.act(`i${i}.${x}`) }); this.act('i' + i); }
  level(i) { const o = levelTargets(this.S, this.me, this.q.hand[i].id); if (o.length === 1) return this.act(`l${i}.${o[0]}`); this.aiming({ text: t('Which ally does {x} rise from?', { x: BY_ID[this.q.hand[i].id].name }), o, id: this.q.hand[i].id, go: (x) => this.act(`l${i}.${x}`) }); }
  hide(i) { this.act('h' + i); }

  /* -------------------- a card of your hand, chosen */
  select(i) {
    const v = this.view, c = this.q.hand[i], S = this.S, p = this.me, d = BY_ID[c.id], q = this.q, day = sunday(S, p), L = []; v.sel = c.u; v.hover = c.u;
    const why = () => (d.kind === 'trap' ? t('Only from the Mist') : d.cost > day ? t('From day {n}', { n: d.cost }) : q.inv + q.extra <= 0 ? t('You have made your choice') : d.kind === 'ally' && q.b.length > 4 ? t('You have 5 allies') : t('No target'));
    const inv = btn(t('Invoke'), canInvoke(S, p, c.id) ? '' : why(), () => this.invoke(i), 'go'); inv.disabled = !canInvoke(S, p, c.id); L.push(inv);
    if (levelTargets(S, p, c.id).length) L.push(btn(t('Rise'), t('Free, once a day'), () => this.level(i)));
    if (S.opts.mist) { const h = btn(t('Hide in the Mist'), q.mist ? t('The Mist holds one card') : q.inv <= 0 ? t('You have made your choice') : d.kind === 'trap' ? t('Waits for an attack') : d.cost > day ? t('This is a bluff') : t('Not a bluff'), () => this.hide(i)); h.disabled = !canHide(S, p); L.push(h); }
    this.chips(L, c.u); this.unteach(); this.tip();
  }
  chips(list, u) { const c = this.ui.chips; if (!c) return; if (!list && this.les && !this.les.block) this.unteach(); this.chipU = list ? u : null; c.hidden = !list; c.replaceChildren(...(list || [])); }
  askCall() { const e = this.S.p[1 - this.me], n = sunday(this.S, 1 - this.me); this.view.hl.set('mist' + (1 - this.me), { a: 1, c: [0.5, 0.75, 1] }); this.ask(t('Call it? If its sun power is higher than {n}, it’s a bluff and {name} takes the damage. If not, you do.', { n: Math.max(n, e.mist.day), name: this.names[1 - this.me] }), btn(t('Call the Mist'), '', () => this.act('c'), 'go'), btn(t('Cancel'), '', () => this.cancel())); }
  async looked(e) { await chooseCards({ title: e.hand ? t('Their hand and their Mist') : t('The card in their Mist'), ids: [...(e.hand || []), ...(e.mist ? [e.mist] : [])], labels: [...(e.hand || []).map(() => t('Hand')), ...(e.mist ? [t('Mist')] : [])], mode: 'look', ok: () => t('Done') }).catch(() => {}); }

  /* -------------------- what is written around the table */
  buildHud() {
    const h = $('#hud'), u = this.ui; h.hidden = false; h.replaceChildren(); const hp = () => { const i = el('i.hp', { hidden: true }); i.innerHTML = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C5 15 1 11.300 1 6.800A5.800 5.800 0 0 1 12 4.200 5.800 5.800 0 0 1 23 6.800C23 11.300 19 15 12 21z"/></svg><u></u>'; return i; }; u.foe = el('div.who.foe', el('b'), el('span'), el('em'), hp()); u.me = el('div.who.me', el('b'), el('span'), el('em'), hp()); u.acts = el('div#acts'); u.ask = el('div#ask.on', { hidden: true }); u.chips = el('div#chips', { hidden: true }); u.side = el('div#side', { hidden: true }); u.read = el('div#read', { hidden: true }); u.log = el('div#log.on', { hidden: true }); u.talk = el('div#talk', { hidden: true }); u.bar = el('div#bar');
    u.sound = btn(isMuted() ? t('Sound off') : t('Sound on'), '', () => { mute(!isMuted()); u.sound.firstChild.textContent = isMuted() ? t('Sound off') : t('Sound on'); });
    u.bar.append(btn(t('Log'), '', () => { u.log.hidden = !u.log.hidden; if (!u.log.hidden) this.drawLog(); }), btn(t('Rules'), '', rules), ...(this.mode === 'net' ? [btn(t('Say'), '', () => { u.talk.hidden = !u.talk.hidden; })] : []), u.sound, btn(t('Menu'), '', () => this.menu()));
    u.talk.append(...['Hello!', 'Well played', 'Is that a bluff?', 'Ouch!', 'Thinking…', 'Good game'].map((x) => btn(t(x), '', () => { u.talk.hidden = true; this.net.say(x); this.said(this.me, x); })));
    h.append(u.foe, u.me, u.bar, u.talk, u.log, u.side, u.read, u.acts, u.chips, u.ask); this.drawLesson();
  }
  /** What a player says stands in a bubble under their name, wherever the camera looks. */
  said(p, x) {
    const w = p === this.me ? this.ui.me : this.ui.foe; if (!w) return; for (const o of [w, body]) o.querySelector(':scope > .says')?.remove(); const over = p !== this.me && !$('#modal').hidden, b = el(over ? 'div.says.over' : 'div.says', { role: 'status' }, over ? t('{name}: {n}', { name: this.names[p], n: t(x) }) : t(x)); (over ? body : w).append(b); sfx(p === this.me ? 'hover' : 'yes'); setTimeout(() => { b.classList.add('off'); setTimeout(() => b.remove(), 400); }, p === this.me ? 3000 : 6000);
  }
  numbers(s) { this.snapS = s; this.ui.acts.style.opacity = s.over || s.phase === 'night' || s.phase === 'setup' || (this.moving && s.cur !== this.me) ? 0 : 1; const line = (q, own) => t(own && innerHeight < 521 ? '{day}, deck {d}' : '{day}, hand {h}, deck {d}', { day: t(q.sun !== q.day ? 'Day {n} (counts as {m})' : 'Day {n}', { n: q.day, m: q.sun }), h: q.hand.length, d: q.deck }); for (const [e, p] of [[this.ui.me, this.me], [this.ui.foe, 1 - this.me]]) { e.children[0].textContent = this.names[p]; e.children[1].textContent = s.p[p].day ? line(s.p[p], p === this.me) : ''; this.health(e.children[3], Math.max(0, s.p[p].hp)); e.children[2].textContent = s.p[p].loud && !s.over ? t('The monster heard this') : ''; e.classList.toggle('act', s.cur === p && s.phase !== 'night' && s.phase !== 'setup' && !s.over); } this.room(); }
  /** A hero's health, beside the name: the hand or a big card can lie over the hero, never over this. */
  health(i, n) { const u = i.lastChild, was = i.hidden ? n : +u.textContent; i.hidden = false; u.textContent = n; i.title = t('Health'); i.setAttribute('aria-label', `${t('Health')} ${n}`); i.classList.toggle('low', n <= 8); if (n !== was) i.animate?.([{ transform: 'scale(1.5)', filter: 'brightness(1.8)' }, { transform: 'none', filter: 'none' }], { duration: 600, easing: 'ease-out' }); }
  /** The hand is laid between the name plate and the buttons. */
  room() { const w = this.ui.me; if (w && this.view) this.view.handL = w.offsetLeft < innerWidth / 2 && w.offsetTop + w.offsetHeight > innerHeight - this.view.hy * 0.6 ? w.offsetLeft + w.offsetWidth + 4 : 0; }
  status() {
    if (!this.moving) this.ui.acts.style.opacity = 1; const A = this.ui.acts, w = this.game && this.game.want; if (!w || this.over) return A.replaceChildren(); if (this.moving) { for (const b of A.querySelectorAll('button')) b.disabled = true; return; }
    if (w.p !== this.me) return A.replaceChildren(el('div.pips', w.k === 'main' ? t('{name}’s day', { name: this.names[w.p] }) + (this.bot ? ` (${t(this.level)})` : '') : t('{name} is choosing', { name: this.names[w.p] }))); if (w.k !== 'main') return A.replaceChildren();
    const q = this.q, S = this.S, n = q.inv + q.extra, L = [el('div.pips', n > 1 ? t('{n} choices left', { n }) : n ? t('One choice left') : t('Choice made'))]; const H = BY_ID[q.hero], pw = btn(H.power[0], t('Skill'), () => this.power()); pw.disabled = !powerTargets(S, this.me).length; const r = btn(t('Rest'), S.loc === 'loc-inn' ? t('Draw 2 cards') : t('Draw a card'), () => this.act('r')); r.disabled = q.inv <= 0; let sure = false; const e = btn(t('End day'), '', () => { if (q.inv > 0 && !sure) { sure = true; e.replaceChildren(t('End day'), el('small', t('Skip your choice?'))); return; } this.act('e'); }, 'go'); L.push(pw, r); if (S.p[1 - this.me].mist) L.push(btn(t('Call the Mist'), t('Bluff or not?'), () => this.askCall())); else e.classList.add('wide'); L.push(e); A.replaceChildren(...L);
  }
  ask(text, ...b) { const a = this.ui.ask; if (!a) return; a.hidden = !text; a.replaceChildren(...(text ? [el('span', text), ...b.filter(Boolean)] : [])); this.ui.acts.hidden = !!text; }
  /** A readable card at the edge while you choose. */
  side(id, at) { const s = this.ui.side; if (!s) return; if (!id) { s.hidden = true; s.dataset.k = ''; return; } const k = id + at; if (s.dataset.k === k && !s.hidden) return; s.dataset.k = k; s.className = at; s.hidden = false; s.replaceChildren(cardEl(id, 640), ...this.tips(id)); }
  tips(id, live) {
    const d = BY_ID[id], T2 = (d.text || '') + ' ' + (d.bounty || ''), dots = lang() === 'fr' ? '\u00a0: ' : ': ', keys = new Set(Object.keys(REMIND).filter((k) => inText(k, T2))); for (const k of (live ? live.kw : (d.kw || '').split(' '))) { const n = k && k[0].toUpperCase() + k.slice(1); if (REMIND[n]) keys.add(n); } if (live && live.prone) keys.add('Prone');
    const L = [...keys].map((k) => el('p', el('b', kw(k) + dots), remind(k))); if (d.levelup) L.push(el('p', el('b', t('Rise') + dots), t('put it on that ally, free, once a day. Its damage and tokens stay.'))); if (live && live.max) L.unshift(el('p', el('b', t('Now: ')), t('{a} Attack, {h} of {m} health.', { a: live.atk, h: live.hp, m: live.max }), live.exh ? ' ' + t('It has attacked today.') : '')); return L.length ? [el('div.tips', ...L)] : [];
  }
  menu() {
    const speeds = [[t('Slow'), 0.8], [t('Normal'), 1.15], [t('Fast'), 1.8]], quals = [[t('Auto'), 0], [t('Best'), 1], [t('Light'), 0.55]];
    const shut = dialog(el('div.dlg', el('h2', t('Menu')), el('div', el('label.l', t('Language')), seg(LANGS, lang(), (l) => { shut(); speak(l); this.relang(); this.menu(); })), check(t('Tutorial'), this.tut, (v) => this.tutor(v)), el('div', el('label.l', t('Animation speed')), seg(speeds, mem.get('speed', 1.15), (v) => { mem.set('speed', v); this.view.speed = v; })), el('div', el('label.l', t('Picture quality')), seg(quals, mem.get('quality', 0), (v) => { mem.set('quality', v); this.view.quality(v); })), el('div.row', this.over ? null : btn(t('Give up'), '', () => { shut(); this.concede(this.me); this.net && this.net.quit(); }), btn(t('Leave the table'), '', () => { shut(); this.leave(); }))));
  }
  concede(p) { if (this.over || !this.game) return; this.over = true; this.unteach(); const s = this.game.snap(); s.over = true; s.win = 1 - p; s.phase = 'over'; this.game.pend = null; this.view.q.length = 0; this.view.play([{ t: 'win', p: 1 - p, s }]); }
  leave() { this.dead = true; this.unteach(); this.wk && this.wk.terminate(); clearTimeout(this.bt); this.view.destroy(); this.net && this.net.close(); T = null; body.classList.remove('playing'); $('#hud').hidden = true; $('#hud').replaceChildren(); const c = $('#table'), n = c.cloneNode(); c.replaceWith(n); ses.set('table', null); home(); }

  /* -------------------- the pointer */
  frame() {
    if (this.les && this.les.els) this.les.els.forEach((m, i) => { const [k, p] = this.les.marks[i], z = this.view.spot(p, 'hero').z, d = 'M' + F.trackEdge(k).map(([x, y]) => this.view.st.project([x, 1, z + y]).slice(0, 2).map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z'; if (m.d !== d) { m.d = d; for (const q of m.children) q.setAttribute('d', d); } });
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
      wake(); at(e); if (this.les && this.les.block) return; if (v.insp) return this.closeRead(); if (this.moving) { v.fast = true; } if (e.pointerType === 'touch') { v.sel == null && (v.hover = null); over(e); } const t = this.pick(e.clientX, e.clientY); if (e.button === 2) { t && this.read(t); return; } down = { x: e.clientX, y: e.clientY, t, id: e.pointerId, drag: false }; try { c.setPointerCapture(e.pointerId); } catch { /* */ } clearTimeout(hold); if (e.pointerType === 'touch' && t && !t.pile) hold = setTimeout(() => { if (down && !down.drag) { down = null; this.read(t); } }, 520);
    };
    c.onpointermove = (e) => {
      at(e); if (down && down.t && !down.drag && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 9) { clearTimeout(hold); const t = down.t; if (this.main() && t.home && t.home.hand !== undefined && t.home.p === this.me && !this.aim) { down.drag = 'card'; this.chips(); v.sel = null; v.hover = null; v.lowT = 0.6; this.dropHints(t); sfx('card'); } else if (this.main() && !this.aim && this.ready(t)) { down.drag = 'aim'; this.use(t); } }
      if (down && down.drag === 'card') { v.drag = { u: down.t.u, x: e.clientX, y: e.clientY }; return; } over(e);
    };
    c.onpointerup = (e) => {
      clearTimeout(hold); at(e); const d = down; down = null; if (!d) return; const t = this.pick(e.clientX, e.clientY);
      if (d.drag === 'card') { v.drag = null; v.lowT = 0; return this.drop(d.t, e.clientX, e.clientY); } if (d.drag === 'aim') { if (this.aim && t && this.aim.map.has(t.ref)) this.aim.go(this.aim.map.get(t.ref)); return; }
      if (this.aim) { if (t && this.aim.map.has(t.ref)) { sfx('click'); return this.aim.go(this.aim.map.get(t.ref)); } if (!t || t.ref === this.aim.from) { if (!this.ui.ask.textContent.includes(t('Cancel'))) return; return this.cancel(); } return this.read(t); }
      if (!t) { if (v.sel != null) { v.sel = v.hover = null; this.chips(); } return; }
      if (t.home && t.home.hand !== undefined && t.home.p === this.me) { if (!this.main()) return this.read(t); sfx('click'); if (v.sel === t.u) { v.sel = null; return this.chips(); } return this.select(v.handIx(t.u)); }
      v.sel = null; this.chips(); if (this.main() && this.ready(t)) { sfx('click'); return this.use(t); } this.read(t);
    };
    c.onpointerleave = () => { if (v.sel == null) v.hover = null; this.over2 = null; this.side2(); };
    this.keys = (e) => { if (this.dead) return removeEventListener('keydown', this.keys); if (e.key === 'Escape') { if (v.insp) this.closeRead(); else if (this.aim && this.ui.ask.textContent.includes(t('Cancel'))) this.cancel(); else { v.sel = v.hover = null; this.chips(); } } }; addEventListener('keydown', this.keys);
  }
  main() { const w = this.game && this.game.want; return !this.moving && !(this.les && this.les.block) && !!w && w.k === 'main' && w.p === this.me; }
  side2(t) { if (t) { const x = this.mx[0] < innerWidth / 2; this.ui.side2 ||= (() => { const s = el('div#side'); s.id = 'side'; this.ui.side.after(s); return s; })(); const s = this.ui.side2, k = t.id + t.sig; if (s.dataset.k !== k) { s.dataset.k = k; s.replaceChildren(cardEl(t.id, 640)); } s.className = 'r'; s.hidden = false; } else if (this.ui.side2) this.ui.side2.hidden = true; }
  /** Is there something to do with this card on the table right now? */
  ready(t) { if (t.pile || !t.ref) return false; const p = this.me, S = this.S, q = this.q, a = q.b.find((x) => x.u === t.u); if (a) return canAttack(S, p, a) || (a.id === 'ysolde-captive' && !a.helped && q.b.length > 1); if (q.weapon && t.u === q.weapon.u) return !q.wused; if (q.relic && t.u === q.relic.u) return q.relic.id === 'lantern' && !!S.p[1 - p].mist; return t.ref === 'mist' + (1 - p); }
  use(e) {
    const S = this.S, q = this.q, i = q.b.findIndex((x) => x.u === e.u), a = q.b[i]; if (a) { if (a.id === 'ysolde-captive' && !a.helped) return this.aiming({ text: t('Ysolde: give which ally +2 Attack this turn?'), o: q.b.map((_, k) => 'A' + k).filter((_, k) => k !== i), from: e.ref, id: a.id, go: (x) => this.act(`y${i}.${x[1]}`) }); return this.attack(a.u); }
    if (q.weapon && e.u === q.weapon.u) { const o = attackTargets(S, this.me, false); return this.aiming({ text: t('Attack what? Your hero takes damage back.'), o, from: e.ref, id: q.weapon.id, go: (x) => this.act('w' + x) }); } if (q.relic && e.u === q.relic.u) return this.ask(t('Discard the Hooded Lantern to look at their Mist card and draw a card?'), btn(t('Use it'), '', () => this.act('n'), 'go'), btn(t('Cancel'), '', () => this.cancel())); this.askCall();
  }
  dropHints(t) { const S = this.S, p = this.me, v = this.view, c = this.q.hand[v.handIx(t.u)]; if (!c) return; v.hl.clear(); for (const x of levelTargets(S, p, c.id)) v.hl.set(this.refOf(x), { a: 1, c: [1, 0.8, 0.3] }); if (canInvoke(S, p, c.id) && BY_ID[c.id].kind === 'spell') for (const x of targets(S, p, c.id)) v.hl.set(this.refOf(x), { a: 1, c: x[0] === 'E' || x === 'M' ? [1, 0.28, 0.14] : [0.45, 1, 0.5] }); if (canHide(S, p)) v.st.wellB[0] = 1.2; }
  drop(e, x, y) {
    const v = this.view, i = v.handIx(e.u), S = this.S, p = this.me, back = () => { this.clear(); this.glow(); this.status(); }; if (i < 0) return back(); const c = this.q.hand[i], g = v.st.ground(x, y, 2), o = this.pick(x, y), m = v.st.wellP[0]; if (y > innerHeight - v.hy * 0.55) return back();
    if (Math.abs(g[0] - m[0]) < 40 && Math.abs(g[2] - m[1]) < 56) { if (canHide(S, p)) return this.hide(i); back(); return toast(this.q.mist ? t('The Mist already holds a card') : S.opts.mist ? t('You have made your choice for today') : t('No Mist in your first game')); }
    const code = (L) => o && !o.pile && L.find((z) => this.refOf(z) === o.ref); const lv = code(levelTargets(S, p, c.id)); if (lv) return this.act(`l${i}.${lv}`); if (canInvoke(S, p, c.id)) { this.clear(); return this.invoke(i, code(targets(S, p, c.id))); } back(); const d = BY_ID[c.id]; toast(d.kind === 'trap' ? t('A Snare only works from the Mist') : d.cost > sunday(S, p) ? t('You can invoke this from day {n}, or hide it today', { n: d.cost }) : this.q.inv + this.q.extra <= 0 ? t('You have made your choice for today') : t('You can’t invoke this now'));
  }

  /* -------------------- reading a card up close */
  read(e) {
    const v = this.view; if (e.pile) { const p = +e.pile.ref.slice(-1); if (e.pile.ref.startsWith('dis')) { const L = this.S.p[p].dis.map((c) => c.id).reverse(); return void chooseCards({ title: t('{name}: discard pile', { name: this.names[p] }), sub: t('Newest first'), ids: L, mode: 'look', ok: () => t('Close') }); } if (e.pile.ref.startsWith('deck')) return toast(t(p === this.me ? '{n} cards left in your deck' : '{n} cards left in their deck', { n: e.pile.n })); e = v.E.get('wild'); if (!e) return; }
    if (e.home && e.home.hand !== undefined && e.home.p !== this.me) return; if (!e.id) return toast(t('Only its owner can look at this card')); if (!v.inspect(e.u)) return; v.hover = v.sel = null; this.chips(); this.side(); this.side2(); this.ui.acts.style.visibility = this.ui.ask.style.visibility = 'hidden';
    const s = this.snapS, live = s.p.flatMap((q) => q.b).find((a) => a.u === e.u) || (s.mon && s.mon.u === e.u ? s.mon : null), r = this.ui.read; r.replaceChildren(...this.tips(e.id, live && { kw: [], ...live }), el('p', { style: 'color:#cdbf9f;text-shadow:0 1px 4px #000' }, e.ref === 'wild' ? t('The next monster. Click to put it back.') : t('Click to put it back.'))); r.hidden = false;
  }
  closeRead() { this.view.uninspect(); this.ui.read.hidden = true; this.ui.acts.style.visibility = this.ui.ask.style.visibility = ''; }

  /* -------------------- the end, and the report */
  finish() {
    if (this.dead) return; const r = this.rec.r, win = r.win; let note = {}; const w = win === this.me; save(r, note);
    const fun = el('div.seg', ...[1, 2, 3, 4, 5].map((n) => el('button', { type: 'button', 'aria-pressed': 'false', on: { click: (e) => { for (const b of fun.children) b.setAttribute('aria-pressed', String(b === e.target)); note.fun = n; save(r, note); } } }, String(n)))), txt = el('textarea', { rows: 2, placeholder: t('A card that felt too strong, a rule that was unclear…'), on: { change: () => { note.text = txt.value.trim().slice(0, 600); save(r, note); } } });
    this.again = btn(this.mode === 'net' ? t('Play again') : t('Play again'), this.mode === 'net' ? t('Same table') : '', () => (this.mode === 'net' ? this.net.rematch() : (shut(), this.begin({ ...this.cfg, seed: newSeed() }))), 'go');
    const F2 = (n, t) => el('div', el('b', String(n)), el('span', t)); const shut = this.endShut = dialog(el('div.dlg.end', el('h2', win < 0 ? t('A draw') : w ? t('You win') : t('{name} wins', { name: this.names[win] })), chart(r, this.me), el('div.facts', F2(r.days, tn(r.days, 'day', 'days')), F2(`${r.min} min`, t('at the table')), F2(r.hides ? t('{a} of {b}', { a: r.bluffs, b: r.hides }) : 0, t('hidden cards were bluffs')), F2(t('{a} right, {b} wrong', { a: r.callsRight, b: r.callsWrong }), t('calls')), F2(r.slain.length, t('monsters slain'))), el('div', el('label.l', t('How fun was this game?')), fun), el('div', el('label.l', t('Anything to note for the next version?')), txt), el('div.row', this.again, btn(t('Copy the report'), '', () => { note.text = txt.value.trim(); save(r, note); copy(reportText(r, note), t('Report copied')); }), btn(t('Leave'), '', () => { note.text = txt.value.trim(); save(r, note); shut(); this.leave(); }))), { close: false });
  }
}
/** Health of both heroes, day by day. */
function chart(r, me) {
  const L = r.hp.map((x, i) => [i, x]).filter(([, x]) => x), n = Math.max(1, L[L.length - 1][0]), X = (i) => 40 + (i / n) * 470, Y = (v) => 128 - (v / 30) * 112, NS = 'http://www.w3.org/2000/svg', S = (t, a, x) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (x != null) e.textContent = x; return e; }, svg = S('svg', { viewBox: '0 0 640 158', role: 'img', 'aria-label': t('Health of both heroes by day') }), C = (p) => (p === me ? '#7cc6ff' : '#ff8a5c');
  for (const v of [0, 10, 20, 30]) { svg.append(S('line', { x1: 40, x2: 510, y1: Y(v), y2: Y(v), stroke: 'rgba(240,194,90,.16)' }), S('text', { x: 30, y: Y(v) + 5, fill: '#b9ae97', 'font-size': 14, 'text-anchor': 'end' }, v)); } const step = Math.ceil(n / 10); for (let i = 0; i <= n; i += step) svg.append(S('text', { x: X(i), y: 150, fill: '#b9ae97', 'font-size': 14, 'text-anchor': 'middle' }, i ? i : t('Day')));
  const ends = [0, 1].map((p) => Y(L[L.length - 1][1][p])); if (Math.abs(ends[0] - ends[1]) < 18) { const up = ends[0] <= ends[1] ? 0 : 1; ends[up] -= 9; ends[1 - up] += 9; } for (const p of [0, 1]) { svg.append(S('polyline', { points: L.map(([i, x]) => `${X(i)},${Y(x[p])}`).join(' '), fill: 'none', stroke: C(p), 'stroke-width': 3, 'stroke-linejoin': 'round' }), S('text', { x: X(n) + 10, y: Math.min(ends[p] + 5, 134), fill: C(p), 'font-size': 16 }, r.names[p].slice(0, 14))); } return svg;
}
let db = null; if (inClaude()) window.claude.use('db').then((x) => { db = x; }).catch(() => {});
function save(r, note) { const L = mem.get('games', []), g = { ...r, note: { ...note } }, i = L.findIndex((x) => x.at === r.at); if (i >= 0) L[i] = g; else L.push(g); mem.set('games', L.slice(-60)); if (db) { clearTimeout(save.t); save.t = setTimeout(() => db.doc('games/' + r.at.replace(/[^0-9]/g, '')).set(JSON.parse(JSON.stringify(g))).catch(() => {}), 700); } }
function past() { const L = mem.get('games', []).slice().reverse(); dialog(el('div.dlg.past', el('h2', t('Past games')), L.length ? el('table', el('tr', ...['Date', 'Winner', 'Loser', 'Days', 'Calls', 'Fun'].map((x) => el('th', t(x)))), ...L.map((r) => { const w = Math.max(0, r.win), n = (p) => `${BY_ID[r.heroes[p]].name} (${r.names[p]})`; return el('tr', ...[new Date(r.at).toLocaleDateString(lang() === 'fr' ? 'fr-CH' : undefined), r.win < 0 ? t('Draw') : n(w), n(1 - w), r.days, t('{a} right, {b} wrong', { a: r.callsRight, b: r.callsWrong }), r.note && r.note.fun ? r.note.fun : ''].map((x) => el('td', String(x)))); })) : el('p', t('Games you finish on this device are listed here.')), L.length ? el('div.row', btn(t('Copy all reports'), '', () => copy(L.map((r) => reportText(r, r.note || {})).join('\n\n'), t('Reports copied')), 'go')) : null)); }

/* ---------------------------------------------------------------- a table with a friend */
class Net {
  constructor(st) { this.st = st; this.peer = null; this.used = 0; this.table = null; this.up = false; }
  async open() { ses.set('id', this.st.id); this.link = await openLink(this.st.c, this.st.id, (m) => this.hear(m), (s) => { this.up = s === 'on'; this.onstatus && this.onstatus(s); }); if (this.shut) return this.link.close(); this.push(); }
  push() { this.link && this.link.set(this.st); if (this.table) ses.set('table', { st: this.st, cfg: this.table.cfg, log: this.table.game.log, names: this.table.names }); }
  hear(m) {
    if (typeof m !== 'object' || m.seat === this.st.seat || typeof m.l !== 'string' || m.l.length > 4000) { if (m && m.seat === this.st.seat && this.st.seat === 1 && !this.st.w && this.onfull) this.maybeFull = 1; return; } if (this.st.w && m.id !== this.st.w) { const gone = this.link && this.link.has ? !this.link.has(this.st.w) : Date.now() - (this.seen || 0) > 9000; if (this.table || !gone) return; this.st.w = null; this.st.r = 0; } if (m.v !== PROTO) { this.onold && this.onold(); return; } if (m.w && m.w !== this.st.id) { this.onfull && this.onfull(); return; } if (!BY_ID[m.h] || !BY_ID[m.h].power) return;
    const first = !this.st.w; this.peer = m; m.n = String(m.n || t('Friend')).slice(0, 20); if (first) { this.st.w = m.id; this.push(); }
    this.seen = Date.now(); const em = m.em ? m.em[0] : 0; if (em !== this.emSeen) { const old = this.emSeen === undefined; this.emSeen = em; if (!old && em && this.table) this.table.said(1 - this.st.seat, String(m.em[1]).slice(0, 40)); } // what was said before we came is not said again
    this.onpeer && this.onpeer(m); if (this.st.r > (this.table ? this.g : 0) && m.r === this.st.r && m.w === this.st.id) this.start(); else if (this.table) { if (m.x === this.g && !this.table.over) this.table.concede(1 - this.st.seat); this.pull(); if (m.r > this.g && this.table.over && this.table.again && this.st.r === this.g) this.table.again.lastChild.textContent = t('{name} is ready', { name: m.n }); }
  }
  start() {
    const A = this.st.seat ? this.peer : this.st, B = this.st.seat ? this.st : this.peer, fresh = this.g !== this.st.r; if (!fresh) return; this.g = this.st.r; this.st.l = ''; this.used = 0; this.st.g = this.g; const cfg = { seed: (A.sd ^ Math.imul(B.sd, 31) ^ Math.imul(this.g, 0x9e3779b1)) >>> 0, heroes: [A.h, B.h], opts: { ...A.o } }, names = [A.n, B.n]; if (names[0] === names[1]) names[1] += ' 2';
    if (this.table) { this.table.endShut && this.table.endShut(); this.table.names = names; } else { this.table = new Table({ mode: 'net', me: this.st.seat, names, net: this }); ses.set('tut', { on: pick.tut, seen: [] }); } this.table.begin(cfg); this.push(); this.pull();
  }
  mine(a) { this.st.l += (this.st.l ? ' ' : '') + a; this.push(); }
  /** Take the friend's next decision when the table is ready for it. */
  pull() { const T1 = this.table, m = this.peer; if (!T1 || T1.dead || !m || T1.moving || T1.over || m.g !== this.g) return; const w = T1.game.want; if (!w || w.p === T1.me) return; const L = m.l ? m.l.split(' ') : []; if (this.used >= L.length) return; const a = L[this.used++]; if (!T1.game.act(a)) { toast(t('The two tables no longer agree. Start a new game.')); console.error('desync', a, w); return; } this.push(); T1.view.play(T1.game.take()); }
  say(x) { this.st.em = [Date.now(), x]; this.push(); }
  quit() { this.st.x = this.g; this.push(); }
  rematch() { this.st.r = this.g + 1; this.table.again.disabled = true; this.table.again.lastChild.textContent = t('Waiting for {name}', { name: this.peer ? this.peer.n : t('your friend') }); this.push(); if (this.peer) this.hear(this.peer); }
  close() { this.shut = 1; this.link && this.link.close(); }
  resume(s) { this.g = this.st.g; this.used = s.log.filter(([p]) => p !== this.st.seat).length; this.st.l = s.log.filter(([p]) => p === this.st.seat).map((x) => x[1]).join(' '); this.table = new Table({ mode: 'net', me: this.st.seat, names: s.names, net: this }); const u = ses.get('tut'); if (u) { this.table.tut = u.on; this.table.seen = new Set(u.seen); } this.table.begin(s.cfg, s.log); }
}

/* ---------------------------------------------------------------- the first screen */
const pick = { name: mem.get('name', ''), hero: mem.get('hero', 'roland'), full: mem.get('full', true), tut: mem.get('tut', true) };
function keepTut(v) { pick.tut = v; mem.set('tut', v); }
/** A box to tick. */
const check = (text, on, fn) => { const b = el('button.check', { type: 'button', role: 'checkbox', 'aria-checked': String(on), on: { click: () => { on = !on; sfx('click'); b.setAttribute('aria-checked', String(on)); fn(on); } } }, text); return b; };
/** Asked before every game: do you want each part of the game explained when it first comes up? */
const tutPick = () => el('div', check(t('Tutorial'), pick.tut, keepTut), el('p.note', t('Explains each part of the game once, when it first comes up.')));
/** Where each face is in its painting: across, down, and how close to look. */
const LOOK = { roland: [.475, .262, 3.3], ilsa: [.525, .172, 4], grizznak: [.49, .215, 2.6], snag: [.5, .235, 1.42], '': [.5, .47, 1.75] };
/** A portrait in a bronze frame. An empty id is the carved sun: any opponent. */
const face = (id, name, on, fn) => { const [x, y, z] = LOOK[id] || [.5, .25, 1.8], h = z * (id ? 1.461 : 1.397), at = (c, k) => ((c * k - .5) / (k - 1)) * 100; return el('button.face', { type: 'button', 'aria-label': name, 'aria-pressed': String(on), on: { click: (e) => { wake(); sfx('card'); for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); fn(id); } } }, el('i', { style: `background-image:url(art/${id ? F.artOf(id) : 'back-sun'}.webp);background-size:${z * 100}% auto;background-position:${at(x, z)}% ${at(y, h)}%` }), name.split(' ')[0]); };
let stopWatch = () => {};
const opts = () => ({ mist: pick.full, loc: pick.full, lvl: pick.full });
/** The first screen: the name of the game and five stone buttons. */
function home(msg) {
  stopWatch(); stopWatch = () => {}; const go = (k) => () => setup(k);
  $('#screen').replaceChildren(el('div.title', inClaude() ? el('div.share', document.createElement('claude-people'), document.createElement('claude-share')) : null, el('h1', el('img', { src: 'art/word-sunstone.webp', alt: 'Sunstone', width: 900, height: 203 }), el('span', 'DUEL')),
    el('nav', msg ? el('p.say', msg()) : null, btn(t('Play the computer'), '', go('bot')), btn(t('Play with a friend'), '', go('host')), btn(t('Join a friend'), '', go('join')), btn(t('How to play'), '', rules), btn(t('Past games'), '', past), el('div.foot', seg(LANGS, lang(), (l) => { speak(l); home(msg); }), el('span', `v${String(VERSION).replace(/^v/, '')}`)))));
}
/** Setting up a duel: against the computer, at a table of your own, or at a friend's. */
function setup(kind, { code = '', msg = '' } = {}) {
  stopWatch(); stopWatch = () => {}; let lv = mem.get('level', 'easy'), foe = null; if (!LEVELS[lv]) lv = 'easy';
  const ABOUT = { easy: t('Plays one move at a time and makes mistakes. Good for learning.'), medium: t('Plans its whole turn, and bluffs.'), hard: t('Thinks through many possible days ahead. It never sees your hand or your Mist.') };
  const part = (title, ...kids) => el('div', el('p.l', title), ...kids), note = (f) => { const p = el('p.note'); (p.tell = () => { p.textContent = f(); })(); return p; };
  const name = el('input', { type: 'text', maxlength: 20, value: pick.name, placeholder: t('Your name'), 'aria-label': t('Your name'), autocomplete: 'nickname', on: { input: () => { pick.name = name.value; mem.set('name', pick.name); } } });
  const card = el('div.frame'), foes = el('div.faces'), show = () => { card.replaceChildren(cardEl(pick.hero, 640)); foe = null; const mine = BY_ID[pick.hero]; foes.replaceChildren(face('', t('Surprise me'), true, () => { foe = null; }), ...HEROES.filter((h) => h.fac !== mine.fac).map((h) => face(h.id, h.name, false, (id) => { foe = id; }))); foes.firstChild.lastChild.textContent = t('Surprise me'); };
  show(); const heroes = el('div.faces', ...HEROES.map((h) => face(h.id, h.name, h.id === pick.hero, (id) => { pick.hero = id; mem.set('hero', id); show(); })));
  const how = note(() => ABOUT[lv]), what = note(() => (pick.full ? t('With Snares, the Mist, rising allies and a Location.') : t('No Snares, Mist, rising allies or Location.')));
  const game = () => part(t('Rules'), seg([[t('Full game'), true], [t('First game'), false]], pick.full, (v) => { pick.full = v; mem.set('full', v); what.tell(); }), what);
  const box = el('input.code', { type: 'text', maxlength: 5, placeholder: 'CODE', 'aria-label': t('Table code'), autocomplete: 'off', value: code, on: { keydown: (e) => e.key === 'Enter' && join(box.value) } }), list = el('div.list', el('p', t('No open table right now. Ask your friend for the code.')));
  const V = { bot: { title: t('Play the computer'), opts: () => [part(t('Your name'), name), part(t('Opponent'), foes), part(t('How strong?'), seg([[t('Easy'), 'easy'], [t('Medium'), 'medium'], [t('Hard'), 'hard']], lv, (v) => { lv = v; mem.set('level', v); how.tell(); }), how), game()], go: [t('Start'), () => practice(lv, foe)] }, host: { title: t('Play with a friend'), opts: () => [part(t('Your name'), name), game(), el('p.note', t('You get a code for your friend.'))], go: [t('Open the table'), () => host()] }, join: { title: t('Join a friend'), opts: () => [msg ? el('p', msg) : null, part(t('Your name'), name), part(t('Table code'), box), inClaude() ? part(t('Open tables'), list) : null], go: [t('Join'), () => join(box.value)] } }[kind];
  $('#screen').replaceChildren(el('div.setup.' + kind, el('div.slab', el('h2.plate', V.title), el('div.cols', el('div.mine', el('p.l', t('Your hero')), card, heroes), el('div.opts', ...V.opts().filter(Boolean), tutPick())), el('div.foot', btn(t('Back'), '', () => home()), btn(V.go[0], '', V.go[1], 'go')))));
  if (kind === 'join') watchTables((L) => { if (L.length) list.replaceChildren(...L.slice(0, 8).map((x) => el('button', { type: 'button', on: { click: () => { wake(); sfx('click'); join(x.code); } } }, el('span', x.name), el('b', x.code)))); else list.replaceChildren(el('p', t('No open table right now. Ask your friend for the code.'))); }).then((f) => { if (list.isConnected) stopWatch = f; else f(); });
}
const me = () => (pick.name.trim() || t('Player')).slice(0, 20);
/** Sit down against the computer. */
function practice(level, rival) {
  const mine = BY_ID[pick.hero], L = HEROES.filter((h) => h.fac !== mine.fac), foe = BY_ID[rival] || L[Math.floor(Math.random() * L.length)]; stopWatch();
  new Table({ mode: 'bot', me: 0, level: LEVELS[level] ? level : 'easy', names: [me(), foe.name === me() ? t('Rival') : foe.name] }).begin({ seed: newSeed(), heroes: [mine.id, foe.id], opts: opts() });
}
const state = (seat, c) => ({ v: PROTO, c, id: newId(), seat, n: me(), h: pick.hero, sd: newSeed(), o: opts(), w: null, r: 0, g: 0, l: '', x: 0 });
function host() { stopWatch(); lobby(new Net(state(0, newCode()))); }
function join(c) { c = c.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 5) return toast(t('A table code has 5 letters or digits')); stopWatch(); lobby(new Net(state(1, c))); }
function lobby(net) {
  const st = net.st, s = $('#screen'), fig = (h, n) => el('figure', el('div.frame', h ? cardEl(h, 340) : el('div.empty', n)), el('b', h ? n : '\u00a0')), vs = el('div.vs'), p = el('p.sub'), go = btn(t('Start'), '', () => { st.r = 1; go.disabled = true; net.push(); draw(); if (net.peer) net.hear(net.peer); }, 'go'); let conn = 'wait', slow = false; setTimeout(() => { slow = true; if (!net.table && !net.shut) draw(); }, 12000);
  const link = location.protocol.startsWith('http') && !inClaude() ? `${location.origin}${location.pathname}?t=${st.c}${location.search.includes('net=') ? '&net=' + new URLSearchParams(location.search).get('net') : ''}` : null;
  const draw = () => { const m = net.peer; go.disabled = !m || st.r > 0; vs.replaceChildren(fig(st.h, st.n), el('h2', t('against')), m ? fig(m.h, m.n) : fig(null, st.seat ? t('Looking for the table') : t('An empty chair'))); p.textContent = conn !== 'on' && inClaude() && net.link && net.link.kind !== 'room' ? t('This view can’t reach other players. Open the page while signed in to Claude, with an invitation from its owner.') : conn !== 'on' ? (slow ? t('This network seems to block the connection. Try another Wi-Fi, or share your phone’s mobile data.') : t('Connecting…')) : !m ? (st.seat ? t('Looking for this table. Check the code if this takes long.') : inClaude() ? t('Your friend opens this same page and joins with the code, or clicks your name in the list.') : t('Send this code or the link to your friend.')) : st.r ? t('Waiting for {name} to start.', { name: m.n }) : m.r ? t('{name} is ready.', { name: m.n }) : t('{name} is here. Both of you press Start.', { name: m.n }); };
  net.onstatus = (x) => { conn = x; draw(); }; net.onpeer = () => { if (!net.table) draw(); }; net.onfull = () => { net.close(); home(); toast(t('This table already has two players')); }; net.onold = () => { p.textContent = t('You and your friend have different versions of this page. Both of you reload it.'); };
  s.replaceChildren(el('div.lobby', el('div.slab', el('h2.plate', st.seat ? t('Joining table') : t('Your table')), el('div.big', st.c), p, vs, el('div.row', go, link ? btn(t('Copy the link'), '', () => copy(link, t('Link copied'))) : btn(t('Copy the code'), '', () => copy(st.c, t('Code copied'))), btn(t('Leave'), '', () => { net.close(); home(); }))))); draw(); net.open();
}

/* ---------------------------------------------------------------- start */
window.sd = null;
/** Set the language of the page, and remember it. */
function speak(l, keep = true) { setLang(l); if (keep) mem.set('lang', l); $('#turn p').textContent = t('Turn your phone sideways to play.'); }
/** Phones change the height when their address bar comes and goes, and iPhones can leave the page pushed up under it: put it back, and lay the hand out again. */
let sized = 0; const fitPage = () => { clearTimeout(sized); sized = setTimeout(() => { if (scrollX || scrollY) scrollTo(0, 0); if (T && T.snapS) T.numbers(T.snapS); }, 120); };
addEventListener('resize', fitPage); addEventListener('orientationchange', () => setTimeout(fitPage, 350)); window.visualViewport?.addEventListener('resize', fitPage);
addEventListener('error', (e) => console.error('page', e.message));
(async () => {
  const asked = new URLSearchParams(location.search).get('lang'), saved = asked || mem.get('lang', null); speak(saved || ((navigator.language || '').toLowerCase().startsWith('fr') ? 'fr' : 'en'), !!asked);
  const ids = [...HEROES, ...CARDS, ...LOCATIONS, ...MONSTERS, ...TOKENS].map((c) => c.id), n = new Set(ids.map(F.artOf)).size, wait = el('p.ver', t('Laying out the table…')); let k = 0; $('#screen').replaceChildren(el('div.lobby', wait)); await F.loadFonts(); await F.loadUi(); await F.loadWood(); await F.loadArt(ids, () => { wait.textContent = `${t('Laying out the table…')} ${Math.round((++k / n) * 100)}%`; });
  window.sd = { get T() { return T; }, practice, pick };
  const q = new URLSearchParams(location.search), was = ses.get('table'); if (q.get('hero') && BY_ID[q.get('hero')]) pick.hero = q.get('hero'); if (q.get('name')) pick.name = q.get('name'); if (q.get('tut')) pick.tut = q.get('tut') !== '0';
  try { document.createElement('canvas').getContext('webgl2') || home(() => t('This browser can’t draw the table. Try a recent Chrome, Edge, Firefox or Safari.')); } catch { /* */ }
  if (was && was.st && was.st.v === PROTO) { const n = new Net(was.st); try { n.resume(was); await n.open(); return; } catch (e) { console.error(e); ses.set('table', null); } }
  if (q.get('t')) { if (!pick.name) pick.name = t('Friend'); const c = q.get('t').toUpperCase().slice(0, 5); setup('join', { code: c, msg: t('You are invited to table {code}. Choose your hero, then press Join.', { code: c }) }); } else home();
})();
