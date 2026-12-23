/* The computer opponent: tries legal moves on a copy of the game (rebuilt from its decisions).
   Easy looks one move ahead and is careless. Medium and hard plan a whole turn, then play out possible futures: 20 of them, or as many as fit in a second.
   It never looks at your hand, your deck or the card in your Mist. */
import { BY_ID } from './cards.js?v=07e44cae';
import { replay, sunday, atkOf, hpOf, guards, answerer, hunted, canAttack, attackTargets, targets, levelTargets, powerTargets, canInvoke, canHide } from './engine.js?v=07e44cae';

const allyVal = (S, p, a) => {
  const at = atkOf(S, p, a), h = hpOf(a), k = a.kw; let v = 1 + at * 1.05 + Math.min(h, 12) * 0.75;
  if (k.includes('guard')) v += 1; if (k.includes('ranged')) v += 1.2; if (k.includes('flying')) v += 0.6; if (k.includes('hidden')) v += 1; if (k.includes('cowardly')) v += 0.8;
  if (a.prone) v -= at * 0.45;
  if (a.id === 'bryn') v += 3; if (a.id === 'ysolde-captive') v += 2.5; if (a.id === 'bruna') v += 2; return v;
};
const TIER = [0, 5, 7, 10];
export function value(g, me) {
  const S = g.S; if (S.over) return S.win === me ? 1e5 : -1e5; let s = 0;
  for (const p of [0, 1]) {
    const q = S.p[p]; let v = 0; for (const a of q.b) v += allyVal(S, p, a);
    const h = Math.max(q.hp, 0); v += h * 0.55 - (h < 12 ? (12 - h) ** 2 * 0.09 : 0);
    v += Math.min(q.hand.length, 6) * 1.6 + Math.max(0, q.hand.length - 6) * 0.4; if (q.weapon) v += q.weapon.atk * q.weapon.uses * 0.7;
    if (q.relic) v += { sunstone: 2.2, aurel: 6, lantern: 1.6 }[q.relic.id]; if (q.mist) v += 4; for (const b of q.bty) v += TIER[BY_ID[b].tier];
    s += p === me ? v : -v;
  }
  if (S.mon) {
    const c = BY_ID[S.mon.id];
    for (const p of hunted(S)) { let x = c.atk * 0.55; if (c.kw !== 'flying' && S.p[p].b.some(guards)) x *= 0.55; if (S.p[p].hp <= c.atk) x += 6; s += (p === me ? -1 : 1) * x * 0.8; }
    const o = S.p[1 - me]; let pot = 2 + (o.weapon ? o.weapon.atk : 0); for (const a of o.b) if (!a.prone && a.id !== 'ysolde-captive') pot += atkOf(S, 1 - me, a);
    if (pot >= S.mon.hp) s -= TIER[c.tier] * 0.45;
  }
  return s;
}
export function moves(g, p) {
  const S = g.S, q = S.p[p], o = [], seen = new Set(), day = sunday(S, p);
  q.hand.forEach((c, i) => {
    if (seen.has(c.id)) return; seen.add(c.id);
    if (canInvoke(S, p, c.id)) { const t = targets(S, p, c.id); if (t.length > 1) for (const x of t) o.push(`i${i}.${x}`); else o.push('i' + i); }
    for (const t of levelTargets(S, p, c.id)) o.push(`l${i}.${t}`);
  });
  if (q.inv > 0) o.push('r');
  for (const t of powerTargets(S, p)) o.push('p' + t);
  q.b.forEach((a, i) => { if (a.id === 'ysolde-captive' && !a.helped) q.b.forEach((b, k) => { if (k !== i && canAttack(S, p, b)) o.push(`y${i}.${k}`); }); if (canAttack(S, p, a)) for (const t of attackTargets(S, p, a.kw.includes('flying'))) o.push(`a${i}.${t}`); });
  if (q.weapon && !q.wused) for (const t of attackTargets(S, p, false)) o.push('w' + t);
  return o;
}
/* How the three opponents differ: what they notice, how far they plan inside a turn, how they bluff and call. */
export const LEVELS = {
  easy: { bluff: 0.06, honest: 0.12, call: 0.12, trap: 0.3, noise: 7, lazy: 0.35, deep: false },
  medium: { bluff: 0, honest: 0, call: 0, trap: 0, noise: 0, lazy: 0, deep: true, think: 900, sims: 20 },
  hard: { bluff: 0, honest: 0, call: 0, trap: 0, noise: 0, lazy: 0, deep: true, think: 900 },
};
/** What the table looks like for the enemy's next turn: the attacks already visible, against my health and my Guards. */
function danger(g, me) {
  const S = g.S; if (S.over) return 0; const q = S.p[me], e = S.p[1 - me], wall = q.b.some(guards); let d = e.weapon ? e.weapon.atk : 0;
  for (const a of e.b) if (!a.kw.includes('noattack') && (!wall || a.kw.includes('flying'))) d += atkOf(S, 1 - me, a);
  if (wall) d *= 0.6; const left = q.hp - d; return left <= 0 ? 14 + Math.min(12, -left) : left < 8 ? (8 - left) * 0.8 : 0;
}
export class Bot {
  constructor(o = {}) { this.o = { bluff: 0.14, honest: 0.2, call: 0.33, trap: 0.6, noise: 0, ...o }; this.day = -1; this.seen = [2, 3]; }
  /** Remembers how often you bluff, from cards that were turned over in front of everyone. */
  watch(e, me) { if ((e.t === 'call' && e.o !== me) || (e.t === 'unmist' && e.p !== me && !e.trap)) { this.seen[1]++; if (e.bluff) this.seen[0]++; } }
  pick(g) {
    const w = g.want, p = w.p, S = g.S, q = S.p[p], R = Math.random;
    if (w.k === 'first') return 'f1';
    if (this.o.deep && (w.k === 'main' || w.k === 'target' || w.k === 'redirect' || w.k === 'steal')) return this.dream(g, p);
    if (w.k === 'mull') return 'm' + q.hand.map((c, i) => (BY_ID[c.id].cost > 3 ? i : '')).join('');
    if (w.k !== 'main') {
      if (w.k === 'discard') { let b = 0; q.hand.forEach((c, i) => { if (BY_ID[c.id].cost < BY_ID[q.hand[b].id].cost) b = i; }); return 'd' + b; }
      if (w.k === 'trim') { const d = sunday(S, p), v = (c) => { const x = BY_ID[c.id].cost; return x <= d ? x : 5 - (x - d) * 0.5; }; return 'x' + q.hand.map((c, i) => [v(c), i]).sort((a, b) => a[0] - b[0]).slice(0, w.n).map((x) => x[1]).join('.'); }
      return this.best(g, w.o, p);
    }
    const e = S.p[1 - p];
    if (this.day !== S.turn) {
      this.day = S.turn; this.miss = 0;
      if (e.mist && sunday(S, 1 - p) < 9) { if (q.relic && q.relic.id === 'lantern') { this.peek = 1; return 'n'; } if (R() < this.o.call) return 'c'; }
      if (canHide(S, p)) {
        const r = R(), day = sunday(S, p); let b = -1; const cost = (i) => BY_ID[q.hand[i].id].cost, kind = (i) => BY_ID[q.hand[i].id].kind;
        if (r < this.o.bluff) q.hand.forEach((_, i) => { if ((kind(i) === 'ally' || kind(i) === 'spell') && cost(i) > day && (b < 0 || cost(i) > cost(b))) b = i; });
        else if (r < this.o.bluff + this.o.honest) { q.hand.forEach((_, i) => { if (kind(i) === 'ally' && cost(i) <= day && q.b.length < 5 && (b < 0 || cost(i) > cost(b))) b = i; }); if (b >= 0 && cost(b) < Math.min(day - 2, 3)) b = -1; } else if (e.b.length && R() < this.o.trap) q.hand.forEach((_, i) => { if (kind(i) === 'trap') b = i; });
        if (b >= 0) return 'h' + b;
      }
    }
    if (this.peek) { this.peek = 0; if (e.mist) { const c = BY_ID[e.mist.id]; if (c.kind !== 'trap' && c.cost > Math.max(e.mist.day, sunday(S, 1 - p))) return 'c'; } }
    if (this.o.lazy && R() < this.o.lazy) { const L = moves(g, p).filter((a) => a[0] !== 'p'); if (!L.length) return 'e'; const k = L[Math.floor(R() * L.length)]; if (this.ok(g, k, p)) return k; }
    return this.o.deep ? this.plan(g, p) : this.best(g, moves(g, p), p, true);
  }
  /** Plays out many possible futures of the few best plans. What it can't see (your hand, your deck, your Mist card, its own deck) is dealt at random each time. */
  dream(g, p) {
    const S = g.S, w = g.want, e = S.p[1 - p], C = []; if (w.k === 'main') {
      const plans = this.plan(g, p, true); for (const x of plans) C.push(x.seq); const q = S.p[p], day = sunday(S, p); if (e.mist) C.push(['c']); if (q.relic && q.relic.id === 'lantern' && e.mist) C.push(['n']);
      if (canHide(S, p)) { const L = q.hand.map((c, i) => [BY_ID[c.id], i]), uniq = L.filter(([c], i) => L.findIndex(([d]) => d.id === c.id) === i), up = uniq.filter(([c]) => c.kind !== 'trap' && c.cost > day).sort((a, b) => b[0].cost - a[0].cost), low = uniq.filter(([c]) => c.kind === 'ally' && c.cost <= day).sort((a, b) => b[0].cost - a[0].cost), trap = uniq.filter(([c]) => c.kind === 'trap'); for (const x of [...up.slice(0, 2), ...low.slice(0, 1), ...trap.slice(0, 1)]) C.push(['h' + x[1]]); }
    } else for (const x of w.o) C.push([x]);
    if (C.length < 2) return C.length ? C[0][0] : 'e';
    const A = C.map((seq) => ({ seq, n: 0, t: 0 })), t0 = Date.now(), log = g.log; let k = 0, dead = 0;
    while (Date.now() - t0 < this.o.think && k < (this.o.sims || 4000)) {
      let a; if (k < A.length * 6) a = A[k % A.length]; else { const L = Math.log(k); a = A.reduce((b, x) => (x.t / x.n + 0.42 * Math.sqrt(L / x.n) > b.t / b.n + 0.42 * Math.sqrt(L / b.n) ? x : b)); } k++;
      const h = replay(g.cfg, log); this.deal(h, p); let good = true; for (const x of a.seq) { if (!h.want || h.want.p !== p || !h.act(x)) { good = false; break; } while (h.want && h.want.p === 1 - p) h.act(quick(h)); if (h.want && h.want.k !== 'main') h.act(quick(h)); } if (!good && ++dead > 400) break;
      const stop = S.round + 3; let n = 0; while (h.want && h.S.round < stop && n++ < 160) h.act(quick(h)); const v = h.S.over ? (h.S.win === p ? 1 : h.S.win < 0 ? 0 : -1) : Math.tanh(value(h, p) / 26) * 0.9; a.n++; a.t += v;
    } return A.reduce((b, x) => (x.n > b.n || (x.n === b.n && x.t > b.t) ? x : b)).seq[0];
  }
  /** Shuffle everything this player can't know. The Mist card is a bluff about as often as you have bluffed so far. */
  deal(h, p) {
    const e = h.S.p[1 - p], q = h.S.p[p], pool = [...e.hand, ...e.deck], R = Math.random, mix = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } };
    if (e.mist) { pool.push({ u: e.mist.u, id: e.mist.id }); mix(pool); const lie = R() < this.seen[0] / this.seen[1], top = Math.max(e.mist.day, sunday(h.S, 1 - p)); let i = pool.findIndex((c) => { const d = BY_ID[c.id]; return (d.kind !== 'trap' && d.cost > top) === lie; }); if (i < 0) i = 0; const c = pool.splice(i, 1)[0]; e.mist = { ...c, day: e.mist.day }; } else mix(pool);
    e.hand = pool.splice(0, e.hand.length); e.deck = pool; mix(q.deck); h.r = { next: () => Math.floor(R() * 4294967296), n: (k) => Math.floor(R() * k) };
  }
  /** An easy opponent may play oddly, but it doesn't throw the game away. */
  ok(g, a, p) { const h = this.after(g, a); return h && value(h, p) > value(g, p) - 9; }
  after(g, a) { const h = replayGhost(g); if (!h.act(a)) return null; let n = 0; while (h.want && h.want.k !== 'main' && n++ < 6) h.act(answer(h)); return h; }
  /** Looks for the best whole turn, not only the best next move. It stops wherever a card is drawn, since it can't know that card. */
  plan(g, p, many) {
    const score = (h) => value(h, p) - danger(h, p) + (h.S.p[p].inv > 0 ? -3 : 0), deck = g.S.p[p].deck.length, seen = new Set(), t0 = Date.now(); const all = [{ v: score(g) - 0.5, seq: ['e'] }]; let beam = [{ h: g, first: null, seq: [] }], best = { v: score(g) + 0.01, a: 'e' };
    for (let d = 0; d < 7 && beam.length; d++) {
      const next = []; for (const n of beam) for (const a of moves(n.h, p)) {
        if (Date.now() - t0 > 700) break; const h = this.after(n.h, a); if (!h) continue; const v = score(h) + (a === 'r' ? 0.2 : 0), first = n.first || a; if (v > best.v) best = { v, a: first }; if (many) all.push({ v, seq: [...n.seq, a] });
        if (h.S.over || !h.want || h.want.p !== p || h.S.p[p].deck.length !== deck) continue; const key = [h.S.p[0].hp, h.S.p[1].hp, h.S.mon && h.S.mon.hp, h.S.p[p].inv, h.S.p[p].hand.map((c) => c.u).join(), h.S.p.map((q) => q.b.map((x) => [x.u, x.dmg, x.atk, x.exh].join(':')).join('/')).join('|')].join(';'); if (seen.has(key)) continue; seen.add(key); next.push({ h, first, v, seq: [...n.seq, a] });
      } beam = next.sort((x, y) => y.v - x.v).slice(0, 6);
    } if (many) { all.sort((x, y) => y.v - x.v); const out = [], had = new Set(); for (const x of all) { const f = x.seq[0], c = out.filter((y) => y.seq[0] === f).length; if (c < 2 && !had.has(x.seq.slice().sort().join())) { had.add(x.seq.slice().sort().join()); out.push(x); } if (out.length >= 9) break; } if (!out.some((x) => x.seq[0] === 'e')) out.push({ v: 0, seq: ['e'] }); return out; }
    return best.a;
  }
  best(g, list, p, stop) {
    let b = stop ? 'e' : list[0], bv = stop ? value(g, p) + (g.S.p[p].inv > 0 ? -3 : 0.01) : -Infinity;
    for (const a of list) {
      const h = this.after(g, a); if (!h) continue;
      const v = value(h, p) - (this.o.deep ? danger(h, p) : 0) + (a === 'r' ? 0.2 : 0) + this.o.noise * (Math.random() - 0.5);
      if (v > bv) { bv = v; b = a; }
    }
    return b;
  }
}
function replayGhost(g) { // what really happened, then what is only imagined (where hidden Traps are ignored)
  const n = g.base ?? g.log.length, h = replay(g.cfg, g.log.slice(0, n)); h.ghost = true; h.base = n; for (const [, a] of g.log.slice(n)) if (!h.act(a)) throw new Error('bad action ' + a); return h;
}
/** The simplest answer to a question that comes up while looking ahead. */
function answer(h) { const w = h.want; return w.k === 'mull' ? 'm' : w.k === 'trim' ? 'x' + Array.from({ length: w.n }, (_, i) => i).join('.') : w.o[w.k === 'redirect' ? w.o.length - 1 : 0]; }
/** A fast, sensible player for the imagined futures: strongest card, good trades, then the hero. */
function quick(g) {
  const w = g.want, p = w.p, S = g.S, q = S.p[p], e = S.p[1 - p], R = Math.random;
  if (w.k === 'mull') return 'm' + q.hand.map((c, i) => (BY_ID[c.id].cost > 3 ? i : '')).join('');
  if (w.k === 'trim') { const L = q.hand.map((c, i) => [BY_ID[c.id].cost, i]).sort((a, b) => a[0] - b[0]); return 'x' + L.slice(0, w.n).map((x) => x[1]).join('.'); }
  if (w.k === 'discard') { let b = 0; q.hand.forEach((c, i) => { if (BY_ID[c.id].cost < BY_ID[q.hand[b].id].cost) b = i; }); return 'd' + b; }
  if (w.k === 'redirect') return w.n >= 3 || q.hp <= w.n ? w.o.reduce((b, x) => (x === 'g-' ? b : b === 'g-' || q.b[+x[1]].max < q.b[+b[1]].max ? x : b), 'g-') : 'g-';
  if (w.k === 'target') return target(S, p, w.o, w.id);
  if (w.k !== 'main') return w.o[Math.floor(R() * w.o.length)];
  if (e.mist && !g.asked && (g.asked = S.turn)) { if (R() < 0.3) return 'c'; } else if (g.asked && g.asked !== S.turn) g.asked = 0;
  if (q.inv + q.extra > 0) {
    let b = -1, bv = 0; q.hand.forEach((c, i) => { if (!canInvoke(S, p, c.id)) return; const d = BY_ID[c.id]; let v = d.cost + 1 + (d.kind === 'ally' ? 1.2 : 0) + R() * 1.6; if ((d.kind === 'relic' && q.relic) || (d.kind === 'weapon' && q.weapon)) v -= 3; if (v > bv) { bv = v; b = i; } });
    const day = sunday(S, p); if (q.inv > 0) { if (canHide(S, p) && R() < 0.16) { const L = q.hand.map((c, i) => [BY_ID[c.id], i]).filter(([c]) => c.kind === 'trap' || c.cost > day); if (L.length) return 'h' + L[Math.floor(R() * L.length)][1]; } const pt = powerTargets(S, p); if (pt.length && bv < Math.min(day, 5) * 0.8 + 1) { if (q.hero !== 'ilsa' || q.hp < q.maxhp - 3) return 'p' + pt[Math.floor(R() * pt.length)]; } }
    if (b >= 0) { const t = targets(S, p, q.hand[b].id); return t.length > 1 ? `i${b}.${target(S, p, t, q.hand[b].id)}` : 'i' + b; } if (q.inv > 0) return 'r';
  }
  if (!q.leveled) for (let i = 0; i < q.hand.length; i++) { const t = levelTargets(S, p, q.hand[i].id); if (t.length) return `l${i}.${t[0]}`; }
  for (let i = 0; i < q.b.length; i++) { const a = q.b[i]; if (!canAttack(S, p, a)) continue; const t = fight(S, p, attackTargets(S, p, a.kw.includes('flying')), atkOf(S, p, a), hpOf(a), a.kw.includes('ranged'), a); if (t) return `a${i}.${t}`; }
  if (q.weapon && !q.wused) { const t = fight(S, p, attackTargets(S, p, false), q.weapon.atk, q.hp - 4, false); if (t) return 'w' + t; } return 'e';
}
function fight(S, p, o, at, hp, ranged, who) {
  const e = S.p[1 - p]; let b = null, bv = -1; for (const t of o) { let v; if (t === 'X') { const w = who && answerer(S, 1 - p, who), back = w ? atkOf(S, 1 - p, w) : 0; v = e.hp <= at ? 99 : 1.4 + at * 0.75 + (e.hp < 14 ? 1.5 : 0) - (back ? (back >= hp ? at + hp * 0.4 : back * 0.5) * 0.8 : 0); } else { const m = t === 'M', f = m ? S.mon : e.b[+t[1]], h = m ? f.hp : hpOf(f), back = ranged ? 0 : m ? BY_ID[f.id].atk : atkOf(S, 1 - p, f), kill = at >= h, die = back >= hp, w = m ? 6 : 1 + atkOf(S, 1 - p, f) + h * 0.5; v = kill ? w + 2.5 - (die ? at + hp * 0.4 : 0) * 0.8 : m ? -1 : Math.min(at, h) * 0.55 - (die ? at + 1 : 0); } if (v > bv) { bv = v; b = t; } } return b;
}
function target(S, p, o, id) {
  const e = S.p[1 - p], q = S.p[p], n = { 'sacred-flame': 4, 'guiding-bolt': 5, arrows: 4, 'holy-water': 2, 'corwin-healed': 3, torchbearer: 2, crownguard: 3, 'mire-ogre': 3 }[id] || 0; let b = o[0], bv = -99;
  for (const t of o) { let v = Math.random(); if (t[0] === 'E') { const a = e.b[+t[1]], h = hpOf(a), at = atkOf(S, 1 - p, a); v += n ? (n >= h ? 5 + at + h * 0.4 : 1 + at * 0.2) : at; } else if (t === 'M') v += S.mon.hp <= n ? 8 : 0.5; else if (t === 'H') v += (q.maxhp - q.hp) * 0.5; else if (t[0] === 'A') { const a = q.b[+t[1]]; v += id === 'potion' || id === 'oswin' || id === 'sedge' ? a.dmg : atkOf(S, p, a) * 0.6 + (a.fresh || a.exh ? 0 : 2); } if (v > bv) { bv = v; b = t; } } return b;
}
