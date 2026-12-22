/* The tutorial. Each lesson waits for the moment its subject first comes up in the game, and is given once.
   when:  'before' / 'after' an event is shown, 'main' = your day, 'want' = another decision of yours, 'pick' = you click a card in your hand
   of(c): false, or what to show: { title, text, at: [cards that glow], box: [x0, x1, z0, z1] of the table, marks: [['day' or 'hp', player]] a frame around that track on the mat, ring: part of the screen, place }
   c: { g: the table (main.js), e: the event, s: the game as it is now, me, foe }   The words are English keys; fr.js holds the French. */
import { BY_ID } from './cards.js?v=d157b3b5';
import { canAttack, levelTargets, powerTargets, sunday, canHide } from './engine.js?v=d157b3b5';
import { t, kw, remind, lang } from './lang.js?v=d157b3b5';

const name = (id) => BY_ID[id].name, bold = (x) => `**${x}${/[.!?]$/.test(x) ? '' : '.'}**`, plain = (s) => (s || '').replace(/\n/g, ' '), foeName = (c) => c.g.names[c.foe];
const unit = (s, u) => s && s.p.flatMap((q) => q.b).find((a) => a.u === u), refs = (L) => L.map((x) => 'u' + x.u);
/* A word of the rules, the first time an ally on the table has it. */
const word = (k, K) => ({ when: 'after', of({ e, s, g }) { if (!['arrive', 'kw', 'cond', 'level'].includes(e.t)) return false; const a = unit(s, e.u); if (!a || !(k === 'prone' ? a.prone : a.kw.includes(k))) return false; return { title: kw(K), text: `${bold(name(a.id))} ${remind(K)}` + (k === 'guard' ? ' ' + t('At night, most monsters strike it instead of its hero.') : (k === 'flying' || k === 'prone') && !g.seen.has('guard') ? ` **${kw('Guard')}.** ${remind('Guard')}` : ''), at: ['u' + a.u] }; } });

export const LESSONS = {
  /* ---- the start */
  goal: { when: 'before', of: ({ e, s, g, me, foe }) => e.t === 'roll' && { title: t('Your goal'), text: t('You play {x}. Bring {y} from {n} health down to 0 and you win. A hero’s health is on its card, and on the red marker of its mat.', { x: name(s.p[me].hero), y: g.names[foe], n: s.p[foe].hp }), at: ['h' + me, 'h' + foe], box: [-300, 90, -262, 262], marks: [['hp', me], ['hp', foe]] } },
  roll: { when: 'after', of: ({ e }) => e.t === 'roll' && { title: t('Who goes first'), text: t('The higher roll chooses. The first player starts with 4 cards. The second starts with 6, and makes two choices on day 1.') } },
  location: { when: 'after', of: ({ e, s }) => e.t === 'table' && !!s.loc && { title: t('The Location'), text: t('Every game takes place somewhere. This rule counts for both players until the end.') + ` ${bold(name(s.loc))} ${plain(BY_ID[s.loc].text)}`, at: ['loc'] } },
  hand: { when: 'want', of: ({ g, w }) => w.k === 'mull' && { title: t('Your first cards'), text: t('The number in the sun is a card’s **sun power**. You can invoke a card once your day is at least that number, so low numbers help you start. Next, you may put cards back and draw others.'), at: refs(g.q.hand), place: 'c' } },
  /* ---- your day */
  day: { when: 'main', of: ({ s, me }) => ({ title: t('Your day'), text: t('Each of your turns is one day. At Dawn your day goes up by 1, your allies stand up and you draw a card. Your day is also the highest sun power you can invoke. Today that is {n}.', { n: sunday(s, me) }), box: [-325, -165, 140, 250], marks: [['day', me]] }) },
  choice: { when: 'main', of: ({ s, g }) => g.q.inv > 0 && { title: t('One choice a day'), text: (s.opts.mist ? t('Each day, do one of these: invoke a card, hide a card in the Mist, use your hero power, or rest to draw a card.') : t('Each day, do one of these: invoke a card, use your hero power, or rest to draw a card.')) + ' ' + (g.q.inv > 1 ? t('You go second, so today you get two.') + ' ' : '') + t('Click a card in your hand to see what it can do, or drag it onto the table.'), at: refs(g.q.hand), ring: '#acts', place: 'c' } },
  call: { when: 'main', of: (c) => !!c.s.p[c.foe].mist && { title: t('Calling a bluff'), text: t('Do you think {name}’s hidden card is too strong for its day? Call it. If you are right, {name} takes its sun power as damage and gets the card back. If you are wrong, you take that damage, the card takes effect now and {name} draws a card.', { name: foeName(c) }), at: ['mist' + c.foe] } },
  attack: { when: 'main', of({ s, g, me }) { const a = g.q.b.find((x) => canAttack(s, me, x)); return !!a && { title: t('Attacking'), text: t('An ally that glows green can attack once a day. It’s free. Click {x}, then choose what it attacks. Both sides deal their Attack at the same time. Heroes don’t hit back.', { x: name(a.id) }), at: ['u' + a.u] }; } },
  wilds: { when: 'main', of: ({ s }) => s.round === 2 && !s.mon && s.wilds.length > 0 && { title: t('A monster comes tonight'), text: t('When both players have finished day 2, night falls and {x} arrives. It strikes the player with more health.', { x: name(s.wilds[s.wilds.length - 1]) }), at: ['wild'] } },
  level: { when: 'main', of({ s, g, me }) { for (const h of g.q.hand) { const o = levelTargets(s, me, h.id)[0]; if (!o) continue; const a = o === 'R' ? g.q.relic : g.q.b[+o[1]]; return { title: t('Level Up'), text: t('You can put {x} on top of {y}. It’s free, once a day. Damage and bonuses stay. Click {x} in your hand, then Level Up.', { x: name(h.id), y: name(a.id) }), at: ['u' + a.u, 'u' + h.u] }; } return false; } },
  sun: { when: 'main', of: ({ s, g, me }) => sunday(s, me) > g.q.day && { title: t('A longer day'), text: t('Your day is {n}, but it counts as {m}. You can invoke cards with a sun power up to {m}.', { n: g.q.day, m: sunday(s, me) }), box: [-325, -165, 140, 250], marks: [['day', me]] } },
  power: { when: 'main', of({ s, g, me }) { if (g.q.day < 2 || !powerTargets(s, me).length) return false; const H = BY_ID[g.q.hero]; return { title: t('Your hero'), text: `${bold(H.power[0])} ${H.power[1]} ${t('Using this power is your choice for the day.')} ${bold(H.trait[0])} ${H.trait[1]} ${t('This one always works.')}`, at: ['h' + me] }; } },
  end: { when: 'main', of: ({ g }) => g.q.inv + g.q.extra <= 0 && { title: t('End your day'), text: t('Your choice is made. You can still attack with whatever glows green. When you are done, press End day.'), ring: '#acts', place: 'c' } },
  /* ---- a card in your hand */
  trap: { when: 'pick', of: ({ d }) => d.kind === 'trap' && TRAP() },
  spell: { when: 'pick', of: ({ d }) => d.kind === 'spell' && SPELL() },
  weapon: { when: 'pick', of: ({ d }) => d.kind === 'weapon' && WEAPON() },
  relic: { when: 'pick', of: ({ d }) => d.kind === 'relic' && RELIC() },
  ally: { when: 'pick', of: ({ d }) => d.kind === 'ally' && ALLY() },
  bluff: { when: 'pick', of: (c) => c.d.kind !== 'trap' && c.d.cost > sunday(c.s, c.me) && canHide(c.s, c.me) && { title: t('Bluffing'), text: t('{x} is too strong for today, but you can still hide it in the Mist. If {name} doesn’t call it, it takes effect at your next Dawn. If {name} calls it, your hero takes its sun power as damage and the card comes back to your hand.', { x: c.d.name, name: foeName(c) }) } },
  /* ---- the same things, when they first show up on the table */
  trap2: { id: 'trap', when: 'after', of: ({ e }) => e.t === 'trap' && { ...TRAP(), at: ['u' + e.on] } },
  spell2: { id: 'spell', when: 'after', of: ({ e }) => e.t === 'cast' && SPELL() },
  weapon2: { id: 'weapon', when: 'after', of: ({ e, s }) => e.t === 'equip' && BY_ID[e.id].kind === 'weapon' && { ...WEAPON(), at: ['u' + e.u] } },
  relic2: { id: 'relic', when: 'after', of: ({ e }) => e.t === 'equip' && BY_ID[e.id].kind === 'relic' && { ...RELIC(), at: ['u' + e.u] } },
  ally2: { id: 'ally', when: 'after', of: ({ e }) => e.t === 'arrive' && BY_ID[e.id].kind === 'ally' && { ...ALLY(), at: ['u' + e.u] } },
  arrival: { when: 'after', of: ({ e }) => e.t === 'arrive' && /\*\*(Arrival|Arrivée)/.test(BY_ID[e.id].text || '') && { title: kw('Arrival'), text: remind('Arrival') + ` ${bold(name(e.id))} ` + plain(BY_ID[e.id].text), at: ['u' + e.u] } },
  token: { when: 'after', of: ({ e }) => e.t === 'arrive' && BY_ID[e.id].kind === 'token' && { title: t('Tokens'), text: t('{x} is a token: an ally that comes from an effect, not from a deck. When it dies, it’s gone.', { x: name(e.id) }), at: ['u' + e.u] } },
  guard: word('guard', 'Guard'), swift: word('swift', 'Swift'), hidden: word('hidden', 'Hidden'), ranged: word('ranged', 'Ranged'), flying: word('flying', 'Flying'), cowardly: word('cowardly', 'Cowardly'), prone: word('prone', 'Prone'),
  /* ---- the Mist */
  mist: { when: 'after', of: (c) => c.e.t === 'hide' && { title: t('The Mist'), text: c.e.p === c.me ? t('Your card takes effect at your next Dawn. Until then {name} only sees its back, and may call it if it looks like a bluff.', { name: foeName(c) }) : t('{name} hid a card. It takes effect at the next Dawn of {name}. It can be an ordinary card, a bluff that is too strong for today, or a Trap that waits for your attack.', { name: foeName(c) }), at: ['mist' + c.e.p] } },
  called: { unless: 'call', when: 'after', of: (c) => c.e.t === 'call' && c.e.p !== c.me && { title: t('A call'), text: t('{name} called your hidden card. If a called card is a bluff, its owner takes its sun power as damage and gets it back. If not, the caller takes that damage, the card takes effect now and its owner draws a card.', { name: foeName(c) }) } },
  out: { when: 'after', of: ({ e, s }) => e.t === 'arrive' && e.from === 'mist' && s.phase === 'dawn' && { title: t('Out of the Mist'), text: t('A hidden card takes effect at its owner’s Dawn. An ally that comes out then can attack the same day.'), at: ['u' + e.u] } },
  /* ---- fights */
  rival: { when: 'after', of(c) { if (c.e.t !== 'day' || c.e.p === c.me) return false; const H = BY_ID[c.s.p[c.foe].hero]; return { title: t('Your rival'), text: t('{name} has a power and a trait too. The card says:', { name: foeName(c) }) + ` ${bold(H.power[0])} ${H.power[1]} ${bold(H.trait[0])} ${H.trait[1]} ` + t('You can click any card on the table to read it up close.'), at: ['h' + c.foe] }; } },
  level2: { unless: 'level', when: 'after', of: (c) => c.e.t === 'level' && c.e.p !== c.me && { title: t('Level Up'), text: t('{name} put a stronger card on top of one already in play. This is free, once a day. Damage and bonuses stay.', { name: foeName(c) }), at: ['u' + c.e.u] } },
  damage: { when: 'after', of({ e, s }) { if (e.t !== 'hit' || !e.n || !e.r || e.r.u === undefined) return false; const a = unit(s, e.r.u); return !!a && a.hp > 0 && { title: t('Damage stays'), text: t('An ally keeps its damage until something heals it. The green number is the health it has left.'), at: ['u' + a.u] }; } },
  weak: { when: 'after', of({ e, s, old }) { if (e.t !== 'hit' || !e.weak) return false; const a = e.r.m ? s.mon || (old && old.mon) : unit(s, e.r.u) || unit(old, e.r.u); return !!a && { title: t('Weakness'), text: t('{x} is weak to this type of damage, so it takes double. A weakness is written on the card.', { x: name(a.id) }), at: e.r.m ? ['m'] : ['u' + a.u] }; } },
  tired: { when: 'after', of: ({ e }) => e.t === 'tired' && { title: t('An empty deck'), text: t('When a deck is empty, its hero takes 3 damage for each card that should be drawn.') } },
  /* ---- dusk and night */
  dusk: { when: 'after', of: ({ e, me }) => e.t === 'dusk' && e.p === me && { title: t('Dusk'), text: t('Your day ends. Bonuses “this turn” stop, and you keep 7 cards at most.') } },
  monster: { when: 'after', of: ({ e }) => e.t === 'monster' && { title: t('The monster'), text: t('A monster stays until someone kills it, and strikes every night. It goes for the player with more health, or for both if you are tied. On your day, your allies can attack it.'), at: ['m'] } },
  d20: { when: 'after', of: ({ e }) => e.t === 'd20' && { title: t('The monster’s roll'), text: t('On a 1, the monster misses. On a 20, it deals double damage. Any other number is a normal strike.'), at: ['m'] } },
  slain: { when: 'after', of: ({ e, s }) => e.t === 'slain' && { title: t('Bounty'), text: t('Whoever lands the last hit on a monster takes its Bounty at their next Dawn.') + ` ${bold(name(e.id))} ${plain(BY_ID[e.id].bounty)}` } },
};
const ALLY = () => ({ title: t('Allies'), text: t('The red number is an ally’s Attack, the green one its health. Most allies can’t attack on the day they arrive. Each side has room for 5.') });
const SPELL = () => ({ title: t('Spells'), text: t('A spell takes effect at once, then goes to the discard pile.') });
const WEAPON = () => ({ title: t('Weapons'), text: t('With a Weapon, a hero attacks too, once a day. Click it, then choose a target. An ally or a monster hits the hero back. The number on the right is how many times it can still be used.') });
const RELIC = () => ({ title: t('Relics'), text: t('A Relic stays on the mat and keeps working. Each player has room for one.') });
const TRAP = () => ({ title: t('Traps'), text: t('A Trap only works from the Mist. It springs when an ally attacks its owner’s side. If nobody attacks, it goes back to its owner’s hand at Dawn.') });
/* events that belong together: the lesson waits until the last of them has been shown */
export const HOLD = new Set(['hit', 'die', 'slain', 'cond', 'kw', 'buff', 'heal', 'redirect', 'trap', 'strike', 'back', 'sun']);
/** The lessons that fit this moment and were not given yet. */
export function lessons(when, c, seen) { const L = []; for (const [k, l] of Object.entries(LESSONS)) { const id = l.id || k; if (l.when !== when || seen.has(id) || (l.unless && seen.has(l.unless)) || L.some((x) => x.id === id)) continue; const o = l.of(c); if (o) L.push({ id, ...o, make: () => l.of(c) }); } return L; }
