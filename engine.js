/* Sunstone Duel rules v0.5, following the rules sheet and the printed cards.
   A game is a generator that stops whenever a player has to decide something; Game wraps it.
   Same seed + same decisions = same game on both computers, so only decisions travel over the network. */
import { BY_ID, HEROES, LOCATIONS, MONSTERS, starter } from './cards.js?v=cf53d58e';

export const BOARD = 5, HAND = 7;
const has = (a, k) => a.kw.includes(k);
const rng = (seed) => { let s = seed >>> 0 || 1; return { next() { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return (t ^ (t >>> 14)) >>> 0; }, n(k) { return this.next() % k; } }; };
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = r.n(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------------------------------------------------------------- reading the table (used by the screen and the practice opponent too) */
export const sunday = (S, p) => { const q = S.p[p]; return q.day + q.bonus + (q.relic && (q.relic.id === 'sunstone' || q.relic.id === 'aurel') ? 2 : 0) + (S.loc === 'loc-door' ? 1 : 0); };
export const atkOf = (S, p, a) => {
  let v = a.atk + a.tmp;
  for (const b of S.p[p].b) if (b !== a) { if (b.id === 'bruna') v++; }
  if (a.id === 'wolf' && S.p[p].b.some((b) => b !== a && BY_ID[b.id].tribe === 'Beast')) v++;
  return Math.max(0, v);
};
export const hpOf = (a) => a.max - a.dmg;
/* An upright ally is on watch: it hits an enemy ally that attacks its hero. While a Guard is upright, enemies can't attack its hero at all. */
export const watching = (a) => !a.exh && !a.prone && !has(a, 'hidden');
export const guards = (a) => has(a, 'guard') && watching(a);
/** Who answers when enemy ally `a` attacks the hero of player p: the ally on watch with the most Attack, or null. */
export const answerer = (S, p, a) => { if (has(a, 'flying')) return null; let t = null; for (const b of S.p[p].b) if (watching(b) && (!has(a, 'ranged') || has(b, 'ranged')) && atkOf(S, p, b) > (t ? atkOf(S, p, t) : 0)) t = b; return t; };
/** The seats the monster goes for: whoever attacked the enemy hero since last night, or else the healthier hero (both on a tie). */
export const hunted = (S) => { const o = S.order, loud = o.filter((p) => S.p[p].loud); if (loud.length) return loud; const [f, g] = o, d = S.p[f].hp - S.p[g].hp; return d ? [d > 0 ? f : g] : [f, g]; };
export const canAttack = (S, p, a) => !a.exh && !a.prone && !has(a, 'noattack') && (!a.fresh || has(a, 'swift')) && atkOf(S, p, a) > 0;
export const isBluff = (S, p) => { const m = S.p[p].mist; return !!m && BY_ID[m.id].kind !== 'trap' && BY_ID[m.id].cost > Math.max(m.day, sunday(S, p)); };
/* targets: E0-4 enemy ally, M monster, X enemy hero, A0-4 own ally, H own hero, W own weapon */
export function targets(S, p, id, self = null) {
  const c = BY_ID[id], q = S.p[p], e = S.p[1 - p], o = [], spell = c.kind === 'spell';
  if (c.tgt === 'enemy' || c.tgt === 'foe') e.b.forEach((a, i) => { if (!has(a, 'hidden')) o.push('E' + i); });
  if (c.tgt === 'enemy' && S.mon && !(spell && S.mon.id === 'm-wisp')) o.push('M');
  if (c.tgt === 'ally' || c.tgt === 'friend') q.b.forEach((a, i) => { if (a !== self) o.push('A' + i); });
  if (c.tgt === 'friend') o.push('H');
  if (id === 'ansel' && q.weapon) o.push('W');
  return o;
}
export function attackTargets(S, p, flying) {
  const e = S.p[1 - p], gd = !flying && e.b.some(guards), o = [];
  e.b.forEach((a, i) => { if (!has(a, 'hidden')) o.push('E' + i); });
  if (!gd) o.push('X');
  if (S.mon) o.push('M');
  return o;
}
export const levelTargets = (S, p, id) => {
  const c = BY_ID[id], q = S.p[p];
  if (!c.on || S.opts.lvl === false || c.cost > sunday(S, p) || q.leveled) return [];
  if (c.kind === 'relic') return q.relic && q.relic.id === c.on ? ['R'] : [];
  return q.b.map((a, i) => ((c.on[0] === '@' ? BY_ID[a.id].tribe === c.on.slice(1) : a.id === c.on) ? 'A' + i : null)).filter(Boolean);
};
export const powerTargets = (S, p) => {
  const q = S.p[p], room = q.b.length < BOARD, all = q.b.map((_, i) => 'A' + i);
  if (q.inv <= 0) return [];
  if (q.hero === 'roland') return all;
  if (q.hero === 'ilsa') return [...all.filter((_, i) => q.b[i].dmg), 'H'];
  if (q.hero === 'grizznak') return room ? ['-'] : [];
  return [...all.filter((_, i) => BY_ID[q.b[i].id].tribe === 'Beast'), ...(room ? ['-'] : [])];
};
export const canInvoke = (S, p, id) => {
  const c = BY_ID[id], q = S.p[p];
  if (q.inv + q.extra <= 0 || c.kind === 'trap' || c.cost > sunday(S, p)) return false;
  if (c.kind === 'ally') return q.b.length < BOARD;
  return !(c.kind === 'spell' && c.tgt && !targets(S, p, id).length);
};
export const canHide = (S, p) => S.opts.mist && S.p[p].inv > 0 && !S.p[p].mist;

/* ---------------------------------------------------------------- the game */
export class Game {
  /** cfg: {seed, heroes:[id,id], decks?:[[ids],[ids]], names?, opts:{mist,loc}} */
  constructor(cfg, live = true) {
    this.cfg = cfg; this.live = live; this.events = []; this.log = []; this.ghost = false;
    const opts = { mist: true, loc: true, ...cfg.opts };
    this.r = rng(cfg.seed);
    const heroes = cfg.heroes;
    let u = 1;
    this.S = {
      opts, turn: 0, round: 0, phase: 'setup', cur: 0, order: [0, 1], loc: null, wilds: [], mon: null, over: false, win: null, uid: 200,
      p: [0, 1].map((s) => {
        const h = BY_ID[heroes[s]], deck = ((cfg.decks && cfg.decks[s]) || starter(h.fac)).filter((id) => opts.mist || BY_ID[id].kind !== 'trap');
        return { hero: h.id, hp: h.hp, maxhp: h.hp, day: 0, inv: 0, extra: 0, bonus: 0, redir: 0, leveled: 0, wused: 0, loud: 0, weapon: null, relic: null, mist: null, b: [], hand: [], deck: deck.map((id) => ({ u: u++, id })), dis: [], bty: [] };
      }),
    };
    this.pend = null;
    this.g = this.play();
    this.step(undefined);
  }
  /** What the game is waiting for: {p: seat, k: kind, ...}; null when it is over. */
  get want() { return this.pend; }
  act(a) { if (!this.pend) return false; const ok = this.legal(a); if (!ok) return false; this.log.push([this.pend.p, a]); this.step(a); return true; }
  step(a) { const n = this.g.next(a); this.pend = n.done ? null : n.value; }
  take() { const e = this.events; this.events = []; return e; }
  ev(t, d = {}) { if (this.live) this.events.push({ t, ...d, s: this.snap() }); }
  snap() {
    const S = this.S;
    return {
      cur: S.cur, phase: S.phase, round: S.round, loc: S.loc, mon: S.mon && { ...S.mon }, next: S.wilds.length ? S.wilds[S.wilds.length - 1] : null, wilds: S.wilds.length, over: S.over, win: S.win,
      p: S.p.map((q, p) => ({
        hero: q.hero, hp: q.hp, maxhp: q.maxhp, day: q.day, sun: sunday(S, p), inv: q.inv, extra: q.extra, leveled: q.leveled, redir: q.redir, loud: q.loud, deck: q.deck.length, dis: q.dis.length, top: q.dis.length ? q.dis[q.dis.length - 1].id : null, bty: q.bty.slice(),
        mist: q.mist && { ...q.mist }, weapon: q.weapon && { ...q.weapon }, relic: q.relic && { ...q.relic }, wused: q.wused, hand: q.hand.map((c) => ({ ...c })),
        b: q.b.map((a) => ({ u: a.u, id: a.id, atk: atkOf(S, p, a), base: BY_ID[a.id].atk, hp: hpOf(a), max: a.max, bmax: BY_ID[a.id].hp, dmg: a.dmg, kw: a.kw.slice(), exh: a.exh, fresh: a.fresh, prone: a.prone, helped: a.helped })),
      })),
    };
  }

  /* -------------------------------------------------------------- which decisions are allowed */
  legal(a) {
    const S = this.S, w = this.pend, p = w.p, q = S.p[p];
    if (typeof a !== 'string') return false;
    if (w.k === 'main') {
      const k = a[0], [x, y] = a.slice(1).split('.'), i = +x;
      if (k === 'e') return a === 'e';
      if (k === 'r') return a === 'r' && q.inv > 0;
      if (k === 'i') return !!q.hand[i] && canInvoke(S, p, q.hand[i].id);
      if (k === 'h') return !!q.hand[i] && canHide(S, p);
      if (k === 'l') return !!q.hand[i] && levelTargets(S, p, q.hand[i].id).includes(y);
      if (k === 'p') return powerTargets(S, p).includes(a.slice(1));
      if (k === 'y') return !!q.b[i] && q.b[i].id === 'ysolde-captive' && !q.b[i].helped && !!q.b[+y] && +y !== i;
      if (k === 'a') return !!q.b[i] && canAttack(S, p, q.b[i]) && attackTargets(S, p, has(q.b[i], 'flying')).includes(y);
      if (k === 'w') return !!q.weapon && !q.wused && attackTargets(S, p, false).includes(a.slice(1));
      if (k === 'c') return a === 'c' && !!S.p[1 - p].mist;
      if (k === 'n') return a === 'n' && !!q.relic && q.relic.id === 'lantern' && !!S.p[1 - p].mist;
      return false;
    }
    if (w.k === 'mull') { const s = a.slice(1); return a[0] === 'm' && /^[0-9]*$/.test(s) && [...new Set(s)].length === s.length && [...s].every((d) => +d < q.hand.length); }
    if (w.k === 'trim') { const s = a.slice(1).split('.'); return a[0] === 'x' && s.length === w.n && new Set(s).size === s.length && s.every((d) => /^\d+$/.test(d) && +d < q.hand.length); }
    return w.o.includes(a);
  }

  /* -------------------------------------------------------------- small rules */
  /** by: 'ally' when an enemy ally does it, 'monster', or nothing */
  hurtHero(p, n, by) {
    const S = this.S, q = S.p[p];
    if (by === 'ally' && q.hero === 'roland') n--;
    if (n <= 0 || S.over) { this.ev('hit', { r: { h: p }, n: 0 }); return; }
    q.hp -= n;
    this.ev('hit', { r: { h: p }, n });
    if (q.hp <= 0 && !this.hold) this.end(1 - p);
  }
  end(win) { const S = this.S; if (S.over) return; S.over = true; S.win = win; S.phase = 'over'; this.ev('win', { p: win }); }
  healHero(p, n) { const q = this.S.p[p], m = Math.min(n, q.maxhp - q.hp); q.hp += m; this.ev('heal', { r: { h: p }, n: m }); }
  healAlly(a, n) { const m = Math.min(n, a.dmg); a.dmg -= m; if (m) this.ev('heal', { r: { u: a.u }, n: m }); }
  buff(a, da, dh, tmp) { if (tmp) a.tmp += da; else a.atk += da; a.max += dh; this.ev('buff', { u: a.u, da, dh, tmp: !!tmp }); }
  give(a, k) { if (!has(a, k)) a.kw.push(k); this.ev('kw', { u: a.u, k }); }
  prone(p, a) { a.prone = this.S.phase !== 'night' && this.S.cur === p ? 2 : 1; this.ev('cond', { u: a.u, k: 'prone' }); }
  hurtAlly(p, a, n, typ) {
    if (n <= 0) { this.ev('hit', { r: { u: a.u }, n: 0 }); return; }
    const weak = typ && BY_ID[a.id].weak === typ;
    if (weak) n += 2;
    a.dmg += n; this.ev('hit', { r: { u: a.u }, n, typ, weak });
  }
  hurtMon(by, n, typ, attack) {
    const S = this.S, m = S.mon; if (!m) return;
    const c = BY_ID[m.id], weak = typ && c.weak === typ;
    if (weak) n += 2;
    if (attack && m.id === 'm-sentry') n--;
    if (n <= 0) { this.ev('hit', { r: { m: 1 }, n: 0 }); return; }
    m.hp -= n; this.ev('hit', { r: { m: 1 }, n, typ, weak });
    if (m.hp <= 0) {
      const q = S.p[by]; q.bty.push(m.id); S.mon = null;
      this.ev('slain', { p: by, id: m.id, u: m.u });
      if (q.hero === 'snag') this.draw(by, 1);
      if (S.loc === 'loc-fenwood') this.draw(by, 1);
    }
  }
  hitEnemy(p, t, n, typ, spell) {
    if (t === 'M') { if (!(spell && this.S.mon && this.S.mon.id === 'm-wisp')) this.hurtMon(p, n, typ, false); } else if (t && t[0] === 'E') { const a = this.S.p[1 - p].b[+t[1]]; if (a) this.hurtAlly(1 - p, a, n, typ); }
  }
  hitAll(p, n, typ) { for (const i of this.S.p[1 - p].b.keys()) this.hitEnemy(p, 'E' + i, n, typ, true); this.hitEnemy(p, 'M', n, typ, true); }
  sweep() {
    const S = this.S;
    for (const p of [S.cur, 1 - S.cur]) {
      const q = S.p[p];
      for (const a of q.b.filter((x) => hpOf(x) <= 0)) {
        q.b.splice(q.b.indexOf(a), 1);
        const tok = BY_ID[a.id].kind === 'token';
        let to = 'gone';
        if (!tok) { if (has(a, 'cowardly')) { q.hand.push({ u: a.u, id: a.id }); to = 'hand'; } else { q.dis.push({ u: a.u, id: a.id }); to = 'discard'; } }
        if (a.under) q.dis.push(...a.under);
        this.ev('die', { p, u: a.u, id: a.id, to });
        if (a.id === 'pip') this.draw(p, 1);
      }
    }
  }
  draw(p, n) {
    const q = this.S.p[p];
    while (n-- > 0 && !this.S.over) {
      if (!q.deck.length) { this.ev('tired', { p, n: 3 }); this.hurtHero(p, 3); continue; }
      const c = q.deck.pop();
      q.hand.push(c); this.ev('draw', { p, u: c.u, id: c.id });
    }
  }
  toHand(p, c) { const q = this.S.p[p]; q.hand.push(c); this.ev('back', { p, u: c.u, id: c.id }); }
  summon(p, id, u, from) {
    const S = this.S, q = S.p[p], c = BY_ID[id];
    if (q.b.length >= BOARD) return null;
    const a = { u: u || S.uid++, id, atk: c.atk, max: c.hp, dmg: 0, tmp: 0, kw: (c.kw || '').split(' ').filter(Boolean), exh: 0, fresh: 1, prone: 0, helped: 0, under: null };
    if (S.loc === 'loc-kennel' && c.kind !== 'token' && c.cost <= 2) { a.atk++; a.max++; }
    if (S.loc === 'loc-watch' && has(a, 'guard')) a.max += 2;
    q.b.push(a); this.ev('arrive', { p, u: a.u, id, from });
    return a;
  }

  /* -------------------------------------------------------------- questions */
  *ask(p, k, o, x = {}) { if (o.length <= 1) return o[0] ?? null; return yield { p, k, o, ...x }; }

  /* what a card does once it is in effect */
  *effect(p, id, self, given) {
    const S = this.S, q = S.p[p], e = S.p[1 - p], c = BY_ID[id];
    let t = null;
    if (c.tgt && c.kind !== 'trap') {
      const o = targets(S, p, id, self);
      t = given && o.includes(given) ? given : yield* this.ask(p, 'target', o, { id });
      if (t) this.ev('aim', { p, id, u: self && self.u, r: this.ref(p, t) });
      else if (c.kind === 'spell') this.ev('fizzle', { p, id });
    }
    const own = t && t[0] === 'A' ? q.b[+t[1]] : null, foe = t && t[0] === 'E' ? e.b[+t[1]] : null;
    const healT = (n) => { if (t === 'H') this.healHero(p, n); else if (own) this.healAlly(own, n); };
    switch (id) {
      case 'sacred-flame': this.hitEnemy(p, t, 4, 'Radiant', true); break;
      case 'guiding-bolt': this.hitEnemy(p, t, 5, 'Radiant', true); this.draw(p, 1); break;
      case 'arrows': this.hitEnemy(p, t, 4, '', true); break;
      case 'holy-water': this.hitEnemy(p, t, 2, 'Radiant', true); this.healHero(p, 2); break;
      case 'potion': healT(6); break;
      case 'oswin': healT(4); break;
      case 'sedge': if (own) this.healAlly(own, 99); break;
      case 'ansel': if (t === 'W') { q.weapon.atk += 2; this.ev('wbuff', { p }); } else if (own) this.buff(own, 2, 0); break;
      case 'jory': this.draw(p, 1); break;
      case 'hesk': if (foe) this.prone(1 - p, foe); break;
      case 'ysolde': this.draw(p, 2); break;
      case 'corwin-healed': this.hitEnemy(p, t, 3, 'Fire', false); break;
      case 'torchbearer': this.hitEnemy(p, t, 2, 'Fire', false); break;
      case 'crownguard': case 'mire-ogre': this.hitEnemy(p, t, 3, '', false); break;
      case 'maren': for (const a of q.b) if (a !== self) this.buff(a, 1, 1); break;
      case 'grubnik': this.ev('look', { p, hand: e.hand.map((x) => x.id), mist: e.mist && e.mist.id }); break;
      case 'pack': this.summon(p, 'tok-pup', 0, 'token'); break;
      case 'bonfires': this.hitAll(p, 3, 'Fire'); break;
      case 'wildfire': this.hitAll(p, 4, 'Fire'); break;
      case 'dawnbreak': this.hitAll(p, 5, 'Radiant'); this.healHero(p, 8); break;
      case 'burn': this.hitAll(p, 3, 'Fire'); this.hurtHero(1 - p, 5, false); break;
      case 'bless': for (const a of q.b) this.buff(a, 1, 1); this.draw(p, 1); break;
      case 'forge': if (own) this.buff(own, 2, 2); break;
      case 'torn-page': case 'hoard': this.draw(p, 3); break;
      case 'cider': this.healHero(p, 5); for (const a of q.b) this.healAlly(a, 2); break;
      case 'gate': for (const a of q.b) { this.give(a, 'guard'); this.buff(a, 0, 2); } break;
      case 'feast': for (const a of q.b) { this.healAlly(a, 2); this.buff(a, 2, 0, true); } break;
      case 'warband': for (let k = 0; k < 4; k++) this.summon(p, 'tok-goblin', 0, 'token'); // falls through
      case 'crown': for (const a of q.b) if (BY_ID[a.id].tribe === 'Goblin') this.buff(a, 2, 0, true); break;
      case 'mist': for (const a of q.b) this.give(a, 'hidden'); break;
      case 'market': this.healHero(p, 4); this.draw(p, 2); break;
      case 'shard': this.hurtHero(p, 3, false); q.extra += 2; break;
      case 'red-forge': {
        if (own) {
          this.buff(own, 1, 2);
          const o = q.b.map((a, i) => (a !== own ? 'A' + i : null)).filter(Boolean), t2 = yield* this.ask(p, 'target', o, { id, second: 1 });
          if (t2) this.buff(q.b[+t2[1]], 1, 2);
        } break;
      }
      case 'tracks': {
        const top = q.deck.splice(-3).reverse(); if (!top.length) { this.draw(p, 1); break; }
        const k = yield* this.ask(p, 'pick', top.map((_, i) => 'k' + i), { cards: top.map((x) => x.id) }), got = top.splice(k ? +k[1] : 0, 1)[0];
        q.deck.unshift(...top); q.deck.push(got); this.draw(p, 1); break;
      }
      case 'stolen': {
        const o = [...(e.weapon ? ['W'] : []), ...(e.relic ? ['R'] : [])], k = yield* this.ask(p, 'steal', o, {});
        if (!k) this.draw(p, 2);
        else { const slot = k === 'W' ? 'weapon' : 'relic', x = e[slot]; e[slot] = null; if (q[slot]) this.trash(p, slot); q[slot] = x; this.ev('steal', { p, u: x.u, id: x.id }); } break;
      }
    }
    this.sweep();
  }
  trash(p, slot) { const q = this.S.p[p], x = q[slot]; q[slot] = null; q.dis.push({ u: x.u, id: x.id }); this.ev('trash', { p, u: x.u, id: x.id }); }
  ref(p, t) { const S = this.S; return t === 'M' ? { m: 1 } : t === 'X' ? { h: 1 - p } : t === 'H' ? { h: p } : t === 'W' ? { w: p } : t[0] === 'E' ? { u: S.p[1 - p].b[+t[1]].u } : { u: S.p[p].b[+t[1]].u }; }

  /** Put a card into effect; it has already left its old place. */
  *resolve(p, card, from, given) {
    const S = this.S, q = S.p[p], c = BY_ID[card.id];
    if (c.kind === 'ally') {
      const a = this.summon(p, card.id, card.u, from);
      if (!a) { q.dis.push(card); this.ev('trash', { p, u: card.u, id: card.id, full: 1 }); return; }
      if (from === 'mist' && S.phase === 'dawn') a.fresh = 0;
      yield* this.effect(p, card.id, a, given);
    } else if (c.kind === 'weapon') { if (q.weapon) this.trash(p, 'weapon'); q.weapon = { u: card.u, id: card.id, atk: c.atk, uses: c.uses }; this.ev('equip', { p, u: card.u, id: card.id, from }); } else if (c.kind === 'relic') { if (q.relic) this.trash(p, 'relic'); q.relic = { u: card.u, id: card.id }; this.ev('equip', { p, u: card.u, id: card.id, from }); } else {
      q.dis.push(card); this.ev('cast', { p, u: card.u, id: card.id, from });
      yield* this.effect(p, card.id, null, given);
      if (q.hero === 'ilsa' && !S.over && q.b.length) { const t = yield* this.ask(p, 'target', q.b.map((_, i) => 'A' + i), { id: 'ilsa' }), a = q.b[+t[1]]; this.ev('power', { p, hero: 'ilsa', r: { u: a.u }, trait: 1 }); this.buff(a, 2, 2); }
    }
  }

  /* -------------------------------------------------------------- the round */
  *play() {
    const S = this.S, r = this.r;
    let a, b; do { a = 1 + r.n(20); b = 1 + r.n(20); } while (a === b);
    const w = a > b ? 0 : 1; this.ev('roll', { a, b, p: w });
    const f = yield { p: w, k: 'first', o: ['f0', 'f1'] };
    S.order = f === 'f0' ? [w, 1 - w] : [1 - w, w]; S.cur = S.order[0];
    this.ev('first', { p: S.order[0] });
    for (const tier of [3, 2, 1]) S.wilds.push(...shuffle(MONSTERS.filter((x) => x.tier === tier).map((x) => x.id), r).slice(0, tier));
    if (S.opts.loc) S.loc = LOCATIONS[r.n(LOCATIONS.length)].id;
    this.ev('table');
    for (const p of [0, 1]) shuffle(S.p[p].deck, r);
    this.draw(S.order[0], 4); this.draw(S.order[1], 6);
    for (const p of S.order) {
      const m = yield { p, k: 'mull' }, q = S.p[p], ix = [...m.slice(1)].map(Number).sort((x, y) => y - x), gone = ix.map((i) => q.hand.splice(i, 1)[0]);
      if (gone.length) { q.deck.unshift(...gone); this.ev('mull', { p, us: gone.map((x) => x.u) }); this.draw(p, gone.length); }
    }
    while (!S.over && S.turn < 120) {
      S.round++;
      for (const p of S.order) {
        S.turn++; S.cur = p;
        yield* this.dawn(p); if (S.over) return;
        S.phase = 'day'; this.ev('day', { p });
        yield* this.main(p); if (S.over) return;
        yield* this.dusk(p); if (S.over) return;
      }
      if (S.round >= 2) yield* this.night();
    }
    if (!S.over) this.end(S.p[0].hp === S.p[1].hp ? -1 : S.p[0].hp > S.p[1].hp ? 0 : 1);
  }
  *dawn(p) {
    const S = this.S, q = S.p[p];
    S.phase = 'dawn'; q.day++; q.inv = 1 + (p === S.order[1] && q.day === 1 ? 1 : 0); q.extra = 0; q.bonus = 0; q.redir = 0; q.leveled = 0; q.wused = 0;
    this.ev('dawn', { p, day: q.day });
    for (const a of q.b) { a.exh = 0; a.fresh = 0; a.tmp = 0; a.helped = 0; }
    this.ev('ready', { p });
    if (q.mist) {
      const m = q.mist; q.mist = null;
      if (BY_ID[m.id].kind === 'trap') { this.ev('unmist', { p, u: m.u, id: m.id, trap: 1 }); this.toHand(p, { u: m.u, id: m.id }); } else {
        this.ev('unmist', { p, u: m.u, id: m.id, bluff: BY_ID[m.id].cost > m.day });
        yield* this.resolve(p, { u: m.u, id: m.id }, 'mist');
        if (S.over) return;
        if (S.loc === 'loc-mill') this.draw(p, 1);
      }
    }
    while (q.bty.length && !S.over) yield* this.bounty(p, q.bty.shift());
    if (S.over) return;
    for (const a of q.b) if (a.id === 'corwin') { a.dmg++; this.ev('hit', { r: { u: a.u }, n: 1, typ: 'Curse' }); }
    this.sweep();
    if (S.loc === 'loc-square') this.healHero(p, 1);
    this.draw(p, 1);
  }
  *bounty(p, id) {
    const S = this.S, q = S.p[p], e = S.p[1 - p];
    this.ev('bounty', { p, id });
    switch (id) {
      case 'm-stirges': this.healHero(p, 3); this.draw(p, 1); break;
      case 'm-alpha': this.summon(p, 'tok-wolf', 0, 'token'); { const a = q.b[q.b.length - 1]; if (a && a.id === 'tok-wolf') a.fresh = 1; } break;
      case 'm-wisp': q.bonus += 2; this.ev('sun', { p }); break;
      case 'm-eel': this.healHero(p, 6); break;
      case 'm-troll': for (const a of q.b) this.buff(a, 1, 1); break;
      case 'm-spider': this.draw(p, 3); break;
      case 'm-ghoul': { let b = -1; q.dis.forEach((x, i) => { const c = BY_ID[x.id]; if (c.kind === 'ally' && (b < 0 || c.cost >= BY_ID[q.dis[b].id].cost)) b = i; }); if (b >= 0) this.toHand(p, q.dis.splice(b, 1)[0]); break; }
      case 'm-owlbear': q.extra++; this.ev('sun', { p }); break;
      case 'm-sentry': for (const a of q.b) this.buff(a, 2, 2); break;
      case 'm-ogre': this.hurtHero(1 - p, 5, false); break;
      case 'm-hag': for (let k = 0; k < 2 && e.hand.length; k++) { const d = yield* this.ask(1 - p, 'discard', e.hand.map((_, i) => 'd' + i), {}), x = e.hand.splice(+d[1], 1)[0]; e.dis.push(x); this.ev('discard', { p: 1 - p, u: x.u, id: x.id }); } this.draw(p, 2); break;
      case 'm-dragon': this.healHero(p, 6); this.draw(p, 2); break;
    }
  }
  *main(p) {
    const S = this.S, q = S.p[p], e = S.p[1 - p];
    for (;;) {
      if (S.over) return;
      const a = yield { p, k: 'main' }, k = a[0], [x, y] = a.slice(1).split('.'), i = +x;
      if (k === 'e') return;
      if (k === 'r') { q.inv--; this.ev('rest', { p }); this.draw(p, S.loc === 'loc-inn' ? 2 : 1); } else if (k === 'i') { const c = q.hand.splice(i, 1)[0]; if (q.extra) q.extra--; else q.inv--; this.ev('invoke', { p, u: c.u, id: c.id }); yield* this.resolve(p, c, 'hand', y); } else if (k === 'h') { const c = q.hand.splice(i, 1)[0]; q.inv--; q.mist = { ...c, day: sunday(S, p) }; this.ev('hide', { p, u: c.u, id: c.id }); } else if (k === 'l') yield* this.levelUp(p, i, y);
      else if (k === 'p') {
        const h = a.slice(1), t = h[0] === 'A' ? q.b[+h[1]] : null; q.inv--; this.ev('power', { p, hero: q.hero, r: h === '-' ? null : this.ref(p, h) });
        if (q.hero === 'roland') { this.give(t, 'guard'); this.buff(t, 1, 2); } else if (q.hero === 'ilsa') { if (t) this.healAlly(t, 6); else this.healHero(p, 6); this.draw(p, 1); } else if (q.hero === 'grizznak') for (let n = 0; n < 2; n++) this.summon(p, 'tok-goblin', 0, 'token');
        else if (t) this.buff(t, 3, 3); else for (let n = 0; n < 2; n++) this.summon(p, 'tok-pup', 0, 'token');
      } else if (k === 'y') { q.b[i].helped = 1; this.ev('help', { p, u: q.b[i].u, on: q.b[+y].u }); this.buff(q.b[+y], 2, 0, true); } else if (k === 'a') yield* this.attack(p, i, y);
      else if (k === 'w') yield* this.swing(p, a.slice(1));
      else if (k === 'n') { this.trash(p, 'relic'); this.ev('look', { p, mist: e.mist.id, hand: null, lantern: 1 }); this.draw(p, 1); } else if (k === 'c') yield* this.call(p);
    }
  }
  *levelUp(p, i, y) {
    const S = this.S, q = S.p[p], c = q.hand.splice(i, 1)[0], d = BY_ID[c.id]; q.leveled = 1;
    if (y === 'R') { const old = q.relic; q.dis.push({ u: old.u, id: old.id }); q.relic = { u: c.u, id: c.id }; this.ev('level', { p, u: c.u, id: c.id, on: old.u, relic: 1 }); return; }
    const a = q.b[+y[1]], o = BY_ID[a.id], was = a.u;
    if (o.kind !== 'token') a.under = [...(a.under || []), { u: a.u, id: a.id }];
    const da = Math.max(0, a.atk - o.atk), dh = Math.max(0, a.max - o.hp), guard = has(a, 'guard') && !(o.kw || '').includes('guard'), hid = has(a, 'hidden') && !(o.kw || '').includes('hidden');
    a.u = c.u; a.id = c.id; a.atk = d.atk + da; a.max = d.hp + dh; a.kw = (d.kw || '').split(' ').filter(Boolean); if (guard && !has(a, 'guard')) a.kw.push('guard'); if (hid && !has(a, 'hidden')) a.kw.push('hidden');
    a.prone = 0;
    this.ev('level', { p, u: a.u, id: a.id, on: was });
    yield* this.effect(p, c.id, a);
  }
  *attack(p, i, t) {
    const S = this.S, q = S.p[p], e = S.p[1 - p], a = q.b[i]; a.exh = 1;
    const at = atkOf(S, p, a), wasHidden = has(a, 'hidden');
    this.ev('attack', { p, u: a.u, id: a.id, r: this.ref(p, t) });
    if (wasHidden) { a.kw = a.kw.filter((k) => k !== 'hidden'); }
    if (t !== 'M' && e.mist && BY_ID[e.mist.id].kind === 'trap' && !this.ghost) {
      const m = e.mist; e.mist = null; e.dis.push({ u: m.u, id: m.id });
      this.ev('trap', { p: 1 - p, u: m.u, id: m.id, on: a.u });
      if (m.id === 'shield-faith') { this.prone(p, a); return; }
      this.hurtAlly(p, a, 4, '');
      if (hpOf(a) <= 0) { this.sweep(); return; }
    }
    if (t === 'X') {
      const w = answerer(S, 1 - p, a), back = w ? atkOf(S, 1 - p, w) : 0; q.loud = 1;
      this.ev('strike', { u: a.u, r: { h: 1 - p } });
      yield* this.hitHero(1 - p, at, 'ally'); if (S.over) return;
      if (w) { this.ev('watch', { p: 1 - p, u: w.u, id: w.id, on: a.u, n: back }); this.hurtAlly(p, a, back, ''); if (w.id === 'stirge') this.healHero(1 - p, 1); }
    } else if (t === 'M') {
      const m = S.mon, back = BY_ID[m.id].atk; this.ev('strike', { u: a.u, r: { m: 1 } });
      this.hurtMon(p, at, '', true); if (!has(a, 'ranged')) this.hurtAlly(p, a, back, '');
    } else {
      const f = e.b[+t[1]], back = has(a, 'ranged') && !has(f, 'ranged') ? 0 : atkOf(S, 1 - p, f);
      this.ev('strike', { u: a.u, r: { u: f.u } });
      this.hurtAlly(1 - p, f, at, ''); if (back) this.hurtAlly(p, a, back, '');
      if (f.id === 'stirge' && back) this.healHero(1 - p, 1);
    }
    if (a.id === 'stirge' && at > 0) this.healHero(p, 1);
    this.sweep();
  }
  /** An attack lands on a hero: Grizznak may push a Goblin in the way. */
  *hitHero(p, n, by) {
    const S = this.S, q = S.p[p];
    if (q.hero === 'grizznak' && !q.redir) {
      const o = q.b.map((a, i) => (BY_ID[a.id].tribe === 'Goblin' ? 'g' + i : null)).filter(Boolean);
      if (o.length) { const k = yield { p, k: 'redirect', o: [...o, 'g-'], n }; if (k !== 'g-') { q.redir = 1; const a = q.b[+k[1]]; this.ev('redirect', { p, u: a.u }); this.hurtAlly(p, a, n, ''); this.sweep(); return; } }
    }
    this.hurtHero(p, n, by);
  }
  *swing(p, t) {
    const S = this.S, q = S.p[p], e = S.p[1 - p], w = q.weapon; q.wused = 1; w.uses--;
    const at = w.atk, id = w.id;
    this.ev('swing', { p, u: w.u, id, r: this.ref(p, t) });
    if (t === 'X') { q.loud = 1; yield* this.hitHero(1 - p, at); }
    else if (t === 'M') { const back = BY_ID[S.mon.id].atk; this.hurtMon(p, at, '', true); this.hurtHero(p, back, 'monster'); } else {
      const f = e.b[+t[1]], back = atkOf(S, 1 - p, f); this.hurtAlly(1 - p, f, at + (id === 'scimitar' ? 1 : 0), '');
      if (hpOf(f) > 0 && id === 'battleaxe') this.prone(1 - p, f);
      if (back) { this.hurtHero(p, back, 'ally'); if (f.id === 'stirge') this.healHero(1 - p, 1); }
    }
    if (!w.uses && q.weapon === w) this.trash(p, 'weapon');
    this.sweep();
  }
  *call(p) {
    const S = this.S, o = 1 - p, q = S.p[o], m = q.mist, bluff = isBluff(S, o), extra = S.loc === 'loc-hall' ? 2 : 0, sun = BY_ID[m.id].cost;
    q.mist = null; const card = { u: m.u, id: m.id };
    this.ev('call', { p, o, u: m.u, id: m.id, bluff, n: sun + extra });
    if (bluff) { this.hurtHero(o, sun + extra, false); if (S.over) return; this.toHand(o, card); return; }
    this.hurtHero(p, sun + extra, false); if (S.over) return;
    if (BY_ID[m.id].kind === 'trap') {
      q.dis.push(card);
      const c = S.p[p], os = c.b.map((a, i) => (has(a, 'hidden') ? null : 'E' + i)).filter(Boolean), t = yield* this.ask(o, 'target', os, { id: m.id });
      if (t) { const a = c.b[+t[1]]; this.ev('trap', { p: o, u: m.u, id: m.id, on: a.u, called: 1 }); if (m.id === 'shield-faith') this.prone(p, a); else this.hurtAlly(p, a, 4, ''); this.sweep(); } else this.ev('trash', { p: o, u: m.u, id: m.id });
    } else yield* this.resolve(o, card, 'mist');
    this.draw(o, 1);
  }
  *dusk(p) {
    const S = this.S, q = S.p[p]; S.phase = 'dusk';
    for (const a of q.b) { if (a.prone) a.prone--; a.tmp = 0; }
    this.ev('dusk', { p });
    if (q.b.some((a) => a.id === 'bryn')) { this.healHero(p, 2); for (const a of q.b) this.healAlly(a, 2); }
    if (q.relic && q.relic.id === 'sunstone') this.hurtHero(p, 1, false);
    if (q.relic && q.relic.id === 'aurel') this.healHero(p, 2);
    if (S.loc === 'loc-door') this.hurtHero(p, 1, false);
    if (S.over) return;
    const n = q.hand.length - HAND;
    if (n > 0) { const a = yield { p, k: 'trim', n }; for (const i of a.slice(1).split('.').map(Number).sort((x, y) => y - x)) { const c = q.hand.splice(i, 1)[0]; q.dis.push(c); this.ev('discard', { p, u: c.u, id: c.id }); } }
    q.bonus = 0;
  }
  *night() {
    const S = this.S, r = this.r; S.phase = 'night';
    this.ev('night');
    if (!S.mon) { if (!S.wilds.length) { this.ev('quiet'); return; } const id = S.wilds.pop(), c = BY_ID[id]; S.mon = { u: S.uid++, id, atk: c.atk, hp: c.hp, max: c.hp }; this.ev('monster', { u: S.mon.u, id }); } else if (S.mon.id === 'm-troll' && S.mon.hp < S.mon.max) { const n = Math.min(2, S.mon.max - S.mon.hp); S.mon.hp += n; this.ev('heal', { r: { m: 1 }, n }); }
    const d = 1 + r.n(20); this.ev('d20', { n: d });
    if (d === 1) { for (const q of S.p) q.loud = 0; return; }
    const hit = hunted(S); this.ev('hunt', { ps: hit, loud: S.p.some((q) => q.loud) }); for (const q of S.p) q.loud = 0;
    this.hold = hit.length > 1;
    for (const p of hit) if (S.mon) yield* this.strike(p, d === 20 ? 2 : 1);
    if (this.hold) { this.hold = false; const a = S.p[0].hp <= 0, b = S.p[1].hp <= 0; if (a || b) this.end(a && b ? -1 : a ? 1 : 0); }
  }
  *strike(p, mult) {
    const S = this.S, q = S.p[p], id = S.mon.id, c = BY_ID[id], n = c.atk * mult; let t = null;
    if (id === 'm-owlbear') { for (const a of q.b) if (!t || atkOf(S, p, a) > atkOf(S, p, t)) t = a; } else if (id !== 'm-stirges' && id !== 'm-dragon') for (const a of q.b) if (guards(a) && (!t || hpOf(a) > hpOf(t))) t = a;
    this.ev('mstrike', { p, id, r: t ? { u: t.u } : { h: p }, mult });
    if (id === 'm-hag' && q.hand.length) { const x = q.hand.splice(this.r.n(q.hand.length), 1)[0]; q.dis.push(x); this.ev('discard', { p, u: x.u, id: x.id }); }
    if (id === 'm-dragon') for (const a of q.b) this.hurtAlly(p, a, 1, '');
    if (!t) { yield* this.hitHero(p, n, 'monster'); this.sweep(); return; }
    const back = atkOf(S, p, t); this.hurtAlly(p, t, n, ''); const died = hpOf(t) <= 0;
    if (id === 'm-alpha' || id === 'm-eel') this.prone(p, t);
    if (back && id !== 'm-spider') { this.hurtMon(p, back, '', true); if (t.id === 'stirge') this.healHero(p, 1); }
    if (S.mon && id === 'm-ghoul' && died && S.mon.hp < S.mon.max) { const k = S.mon.max - S.mon.hp; S.mon.hp = S.mon.max; this.ev('heal', { r: { m: 1 }, n: k }); }
    this.sweep();
  }
}
export const replay = (cfg, log, live = false) => { const g = new Game(cfg, live); for (const [, a] of log) if (!g.act(a)) throw new Error('bad action ' + a); return g; };
export { HEROES };
