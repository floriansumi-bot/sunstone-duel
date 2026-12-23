/* The language of this player's page. English is the source; French is a dictionary on top (fr.js, cards-fr.js).
   The rules only use ids, so two friends can each play in their own language at the same table. */
import { BY_ID, REMIND } from './cards.js?v=07e44cae';
import { UI_FR, REMIND_FR } from './fr.js?v=07e44cae';
import { HEROES_FR, CARDS_FR, MONSTERS_FR } from './cards-fr.js?v=07e44cae';
export const LANGS = [['English', 'en'], ['Français', 'fr']];
let cur = 'en'; export const lang = () => cur;
/** French spacing: a space that never breaks before ! ? : ; and inside « », curly apostrophes. */
const fix = (s) => s.replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/'/g, '\u2019').replace(/\.\.\./g, '\u2026');
const UI = Object.fromEntries(Object.entries(UI_FR).map(([k, v]) => [k, fix(v)]));
/** French says 0 dégât, 1 dégât, 2 dégâts. */
const MANY = /\{(\w+)\} (dégâts|cartes cachées|cartes|bluffs|passés|justes|fausses)/g;
/** t('Join {name}', { name }) gives the sentence in this language. {de name} becomes "de Snag" or "d’Ilsa". */
export function t(en, v) { let s = cur === 'fr' ? UI[en] ?? en : en; if (v && cur === 'fr') s = s.replace(MANY, (m, k, w) => (v[k] < 2 ? `{${k}} ${w.replace(/s(?= |$)/g, '')}` : m)); return v ? s.replace(/\{(de )?(\w+)\}/g, (m, de, k) => (k in v ? (de ? (/^[aeiouyàâéèêëîïôöùûü]/i.test(v[k]) ? 'd\u2019' : 'de ') : '') + v[k] : m)) : s; }
export const tn = (n, one, many, v) => t(n === 1 ? one : many, { n, ...v });
/** A word of the rules, such as Guard or Prone: its name and its reminder. Codes come in small letters from the engine. */
export const kw = (k) => { const K = k[0].toUpperCase() + k.slice(1); return cur === 'fr' && REMIND_FR[K] ? fix(REMIND_FR[K][0]) : K; };
export const remind = (k) => (cur === 'fr' ? fix(REMIND_FR[k][1]) : REMIND[k]);
export const inText = (k, s) => (cur === 'fr' ? REMIND_FR[k][2].test(s) : s.includes(k));

const EN = {}; const KEYS = ['name', 'sub', 'text', 'flavor', 'bounty', 'levelup', 'power', 'trait']; for (const id in BY_ID) { EN[id] = {}; for (const k of KEYS) if (BY_ID[id][k] !== undefined) EN[id][k] = BY_ID[id][k]; }
/** Change the language of every card, and remember it. */
export function setLang(l) {
  cur = l === 'fr' ? 'fr' : 'en'; if (typeof document !== 'undefined') document.documentElement.lang = cur;
  for (const id in BY_ID) {
    const d = BY_ID[id], e = EN[id]; for (const k of KEYS) if (k in e) d[k] = e[k]; if (!('sub' in e)) delete d.sub; if (cur === 'en') continue;
    if (HEROES_FR[id]) { const f = HEROES_FR[id]; Object.assign(d, { name: f.name, sub: fix(f.sub), power: f.power.map(fix), trait: f.trait.map(fix), flavor: fix(f.flavor) }); } else if (MONSTERS_FR[id]) { const f = MONSTERS_FR[id].map(fix); [d.name, d.sub, d.text, d.bounty, d.flavor] = f; } else if (CARDS_FR[id]) { const f = CARDS_FR[id].map(fix); d.name = f[0]; if (f[1]) d.sub = f[1]; else delete d.sub; d.text = f[2]; d.flavor = f[3]; if (f[4]) d.levelup = f[4]; }
  }
}
