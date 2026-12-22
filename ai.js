/* Practice opponent: tries each legal move on a copy of the game (rebuilt from its decisions) and keeps the best.
   It never looks at your hand, your deck or the card in your Mist. */
import { BY_ID } from './cards.js';
import { replay, sunday, atkOf, hpOf, guards, canAttack, attackTargets, targets, levelTargets, powerTargets, canInvoke, canHide } from './engine.js';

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
    for (const p of [0, 1]) if (S.p[p].hp >= S.p[1 - p].hp) { let x = c.atk * 0.55; if (c.kw !== 'flying' && S.p[p].b.some(guards)) x *= 0.55; if (S.p[p].hp <= c.atk) x += 6; s += (p === me ? -1 : 1) * x * 0.8; }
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
export class Bot {
  constructor(o = {}) { this.o = { bluff: 0.14, honest: 0.2, call: 0.33, trap: 0.6, noise: 0, ...o }; this.day = -1; }
  pick(g) {
    const w = g.want, p = w.p, S = g.S, q = S.p[p], R = Math.random;
    if (w.k === 'first') return 'f1';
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
    return this.best(g, moves(g, p), p, true);
  }
  best(g, list, p, stop) {
    let b = stop ? 'e' : list[0], bv = stop ? value(g, p) + (g.S.p[p].inv > 0 ? -3 : 0.01) : -Infinity;
    for (const a of list) {
      const h = replayGhost(g); if (!h.act(a)) continue;
      let n = 0; while (h.want && h.want.k !== 'main' && n++ < 6) h.act(h.want.k === 'mull' ? 'm' : h.want.k === 'trim' ? 'x' + Array.from({ length: h.want.n }, (_, i) => i).join('.') : h.want.o[h.want.k === 'redirect' ? h.want.o.length - 1 : 0]);
      const v = value(h, p) + (a === 'r' ? 0.2 : 0) + this.o.noise * (Math.random() - 0.5);
      if (v > bv) { bv = v; b = a; }
    }
    return b;
  }
}
function replayGhost(g) { const h = replay(g.cfg, g.log); h.ghost = true; return h; }
