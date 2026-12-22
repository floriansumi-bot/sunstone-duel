/* What happened, in words: the log beside the table, and the report at the end of a game. */
import { BY_ID, VERSION } from './cards.js?v=cf53d58e';
import { t } from './lang.js?v=cf53d58e';
const N = (id) => BY_ID[id].name;
export function say(e, nm, me) {
  const w = (p) => nm[p], who = (r) => { if (!r) return ''; if (r.h !== undefined) return w(r.h); if (r.m) return e.s.mon ? N(e.s.mon.id) : t('the monster'); for (const q of e.s.p) { const a = q.b.find((x) => x.u === r.u); if (a) return N(a.id); } return say.last[r.u] ? N(say.last[r.u]) : t('an ally'); };
  for (const q of e.s.p) for (const a of q.b) say.last[a.u] = a.id; if (e.u && e.id) say.last[e.u] = e.id; const a = e.p >= 0 ? w(e.p) : '', x = e.id && BY_ID[e.id] ? N(e.id) : '', n = e.n, y = e.r ? who(e.r) : '';
  switch (e.t) {
    case 'roll': return t('{name}: {n}', { name: 'd20', n: `${w(0)} ${e.a}, ${w(1)} ${e.b}` }); case 'first': return t('{name} goes first', { name: a }); case 'table': return e.s.loc ? t('Location: {x}', { x: N(e.s.loc) }) : null;
    case 'dawn': return ['day', t('{a}, day {n}', { a, n: e.day })]; case 'night': return ['day', t('Night')]; case 'monster': return t('{x} arrives', { x }); case 'd20': return t('The d20 shows {n}', { n }); case 'quiet': return t('No monster comes');
    case 'mstrike': return t('{x} strikes {y}', { x, y }); case 'invoke': return t('{a} invokes {x}', { a, x }); case 'hide': return t('{a} hides {x} in the Mist', { a, x: e.p === me ? x : t('a card') }); case 'rest': return t('{a} rests', { a }); case 'power': return e.trait ? null : t('{a} uses {x}', { a, x: BY_ID[e.hero].power[0] });
    case 'unmist': return e.trap && e.p !== me ? t("{a}'s card goes back to hand", { a }) : t(e.bluff ? '{x} comes out of the Mist (it was a bluff)' : '{x} comes out of the Mist', { x }); case 'call': return t(e.bluff ? '{a} calls {x}: a bluff, {n} damage to {b}' : '{a} calls {x}: no bluff, {n} damage to {b}', { a, x, n, b: w(e.bluff ? e.o : e.p) }); case 'level': return t('{x} rises', { x });
    case 'attack': return t('{x} attacks {y}', { x, y }); case 'swing': return t('{a} attacks {y} with {x}', { a, x, y }); case 'trap': return t('Snare: {x}', { x }); case 'watch': return t('{x} is on watch and hits {y}', { x, y: N(say.last[e.on]) }); case 'hunt': return e.loud ? t('The monster follows the noise') : null; case 'redirect': return t('A Goblin takes the hit'); case 'slain': return t('{a} slays {x}', { a, x }); case 'bounty': return t('Bounty: {x}', { x: BY_ID[e.id].bounty });
    case 'die': return t(e.to === 'hand' ? '{x} runs back to hand' : '{x} dies', { x }); case 'discard': return t('{a} discards {x}', { a, x }); case 'hit': return n ? t(e.weak ? '{y}: {n} damage (fear)' : '{y}: {n} damage', { y, n }) : null; case 'heal': return n ? t('{y}: +{n} health', { y, n }) : null; case 'steal': return t('{a} steals {x}', { a, x }); case 'tired': return t("{a}'s deck is empty", { a }); case 'win': return ['day', e.p < 0 ? t('A draw') : t('{a} wins', { a })]; default: return null;
  }
}
say.last = {};

/** Collects the numbers of one game for playtesting. */
export class Record {
  constructor(cfg, names, mode) { this.r = { v: VERSION, at: new Date().toISOString(), mode, full: !!(cfg.opts && cfg.opts.mist), heroes: cfg.heroes, names, first: 0, loc: null, hp: [[28, 28]], played: [], hides: 0, bluffs: 0, bluffsWon: 0, callsRight: 0, callsWrong: 0, traps: 0, slain: [], win: null, days: 0, min: 0 }; this.t0 = Date.now(); }
  see(e) {
    const r = this.r; r.days = Math.max(r.days, e.s.round);
    switch (e.t) {
      case 'first': r.first = e.p; break; case 'table': r.loc = e.s.loc; break; case 'invoke': r.played.push([e.p, e.id, e.s.p[e.p].day]); break; case 'level': r.played.push([e.p, e.id, e.s.p[e.p].day, 'level']); break;
      case 'hide': r.hides++; if (BY_ID[e.id].kind !== 'trap' && BY_ID[e.id].cost > e.s.p[e.p].sun) r.bluffs++; break; case 'unmist': if (e.bluff) r.bluffsWon++; if (!e.trap) r.played.push([e.p, e.id, e.s.p[e.p].day, 'mist']); break; case 'call': r[e.bluff ? 'callsRight' : 'callsWrong']++; break; case 'trap': r.traps++; break; case 'slain': r.slain.push([e.p, e.id, e.s.round]); break;
      case 'dusk': r.hp[e.s.round] = e.s.p.map((q) => Math.max(0, q.hp)); break; case 'win': r.win = e.p; r.hp[e.s.round] = e.s.p.map((q) => Math.max(0, q.hp)); r.min = Math.round((Date.now() - this.t0) / 60000); break;
    }
  }
}
export function reportText(r, note = {}) {
  const w = (p) => `${r.names[p]} (${N(r.heroes[p])})`, cards = [0, 1].map((p) => t('{a} played: {x}', { a: w(p), x: r.played.filter((x) => x[0] === p).map((x) => `${N(x[1])} ${t('d{n}', { n: x[2] })}${x[3] ? ' ' + t(x[3]) : ''}`).join(', ') }));
  return [`Sunstone Duel ${r.v}, ${r.at.slice(0, 16).replace('T', ' ')} UTC, ${t(r.full ? 'full rules' : 'first game rules')}`, t('Winner: {w} on day {d}, {m} min. First player: {f}.', { w: r.win < 0 ? t('draw') : w(r.win), d: r.days, m: r.min, f: r.names[r.first] }) + (r.loc ? ' ' + t('Location: {x}', { x: N(r.loc) }) + '.' : ''), t('Health by day ({a}/{b}): {x}', { a: r.names[0], b: r.names[1], x: r.hp.filter(Boolean).map((x) => x.join('/')).join(', ') }), t('Mist: {h} hidden, {b} bluffs, {w} got through. Calls: {r} right, {x} wrong. Snares sprung: {t}.', { h: r.hides, b: r.bluffs, w: r.bluffsWon, r: r.callsRight, x: r.callsWrong, t: r.traps }), t('Monsters slain: {x}', { x: r.slain.map((x) => t('{x} by {a} (day {n})', { x: N(x[1]), a: r.names[x[0]], n: x[2] })).join(', ') || t('none') }), ...cards, note.fun ? t('Fun: {n}/5', { n: note.fun }) : '', note.text ? t('Note: {x}', { x: note.text }) : ''].filter(Boolean).join('\n');
}
