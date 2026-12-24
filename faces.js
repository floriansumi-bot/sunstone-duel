/* Draws the card faces: Minimal Bold, the sun with tiny rays, a colour per type of card. */
import { BY_ID, FAC_NAME, REMIND } from './cards.js?v=d591861d';
import { t, kw, lang } from './lang.js?v=d591861d';
export const W = 512, H = 715;
const GOLD = '#f5c542', RED = '#ff6b4a', GRN = '#6fe08a';
const FOCUS = { jory: 0.68, bryn: 0.6, ansel: 0.52, corwin: 0.52, 'corwin-healed': 0.42, maren: 0.55, cutthroat: 0.6, fisher: 0.44, 'm-ghoul': 0.42, 'm-spider': 0.72, 'm-ogre': 0.5, 'm-eel': 0.52, militia: 0.55, oswin: 0.46, sunstone: 0.62, 'goblin-minion': 0.38, archer: 0.56, wolf: 0.32, stirge: 0.5, burn: 0.6, rider: 0.55, lantern: 0.52, tracks: 0.45, stolen: 0.5, forge: 0.5, 'guiding-bolt': 0.5, battleaxe: 0.45, scimitar: 0.62, 'wolf-pup': 0.62, 'loc-square': 0.4, 'loc-watch': 0.62, potion: 0.55, hoard: 0.45, 'holy-water': 0.55, 'm-stirges': 0.5, dawnbreak: 0.62 };
const ART = {}; // id -> Image
/** Phones have small screens and little memory: they get lighter pictures. */
export const PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 700;
export const FINE = PHONE ? 1 : 1.5; // dots of a card on the table for each unit of its drawing
export const artUrl = (n) => `./art/${PHONE ? '' : 'hd/'}${n}.webp`;
let WD = [];
export const wood = () => WD;
export const loadWood = async () => { WD = await Promise.all(['wood', 'wood-relief'].map((n) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = artUrl(n); }))); };
export const artOf = (id) => (BY_ID[id] && BY_ID[id].art) || id;
export function loadArt(names, tick) {
  return Promise.all([...new Set(names.map(artOf))].map((n) => new Promise((ok) => {
    if (ART[n]) { tick && tick(); return ok(); }
    const im = new Image(); im.onload = () => { ART[n] = im; tick && tick(); ok(); }; im.onerror = () => { tick && tick(); ok(); }; im.src = artUrl(n);
  })));
}
export const loadFonts = () => Promise.all(['700 30px Cardo', 'italic 30px Cardo', '400 30px Cardo', '400 20px Crimson', '700 20px Crimson', 'italic 20px Crimson'].map((f) => document.fonts.load(f, 'Aa0'))).catch(() => {});

const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const typo = (s) => s.replace(/(^|[\s(])"/g, '$1\u201c').replace(/"/g, '\u201d').replace(/(^|[\s(])'/g, '$1\u2018').replace(/'/g, '\u2019').replace(/\.\.\./g, '\u2026');

/** Words with their style, broken into lines. */
function layout(c, text, size, width, fam = 'Crimson', it = '') {
  const lines = [];
  for (const para of typo(text).split('\n')) {
    let line = [], x = 0, bold = false;
    for (const part of para.split('**')) {
      c.font = `${it} ${bold ? 700 : 400} ${size}px ${fam}`;
      const sp = c.measureText(' ').width;
      for (const [i, w] of part.split(' ').entries()) {
        const ww = c.measureText(w).width, gap = i ? sp : 0;
        if (x + gap + ww > width && line.length && w && !(i === 0 && /^[.,:;!?)]/.test(w))) { lines.push(line); line = []; x = 0; line.push([w, 0, bold]); x = ww; } else if (w || i) { line.push([w, x + gap, bold]); x += gap + ww; }
      }
      bold = !bold;
    }
    lines.push(line);
  }
  return lines;
}
function paint(c, lines, x, y, size, lh, color, it = '', bcol) { for (const l of lines) { for (const [w, dx, b] of l) { c.font = `${it} ${b ? 700 : 400} ${size}px Crimson`; c.fillStyle = b && bcol ? bcol : color; c.fillText(w, x + dx, y); } y += lh; } return y; }

const UI = {};
export const loadUi = () => Promise.all(['ui-sun', 'ui-moon', 'back-sun', 'back-moon', 'word-sunstone'].map((n) => new Promise((ok) => { const im = new Image(); im.onload = () => { UI[n.replace('ui-', '')] = im; ok(); }; im.onerror = ok; im.src = `./art/${n}.webp`; })));
export function sunCoin(c, x, y, r, n) { sun(c, x, y, r, n); }
function sun(c, x, y, r, n) {
  if (UI.sun) c.drawImage(UI.sun, x - r, y - r, r * 2, r * 2);
  c.font = `700 ${r * 0.72}px Cardo`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(255,250,215,.75)'; c.fillText(n, x, y + r * 0.06); c.fillStyle = '#2f1a02'; c.fillText(n, x, y + r * 0.035); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
}
function art(c, id, x, y, w, h, hero) {
  const im = ART[artOf(id)];
  if (!im) { const g = c.createRadialGradient(x + w / 2, y + h * 0.35, 10, x + w / 2, y + h * 0.4, h * 0.7); g.addColorStop(0, '#3f7f68'); g.addColorStop(0.6, '#17352b'); g.addColorStop(1, '#07110d'); c.fillStyle = g; c.fillRect(x, y, w, h); return; }
  const s = Math.max(w / im.width, h / im.height), dw = im.width * s, dh = im.height * s, f = FOCUS[artOf(id)] ?? 0.5;
  c.drawImage(im, x - Math.min(Math.max(dw * f - w / 2, 0), dw - w), y - (hero ? 0 : (dh - h) * 0.3), dw, dh);
}
function fade(c, y0, y1, col = '9,9,11') { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.55, `rgba(${col},.82)`); g.addColorStop(1, `rgba(${col},1)`); c.fillStyle = g; c.fillRect(0, y0, W, H - y0); }
function fit(c, t, font, size, max) { let s = size; do { c.font = font.replace('$', s); s -= 1; } while (c.measureText(t).width > max && s > 12); return s + 1; }
const KIND = { ally: 'Ally', spell: 'Spell', trap: 'Snare', weapon: 'Weapon', relic: 'Relic', token: 'Token', location: 'Location', monster: 'Monster' };
const TYPE = { ally: '#7cc6ff', spell: '#c9a0ff', trap: '#ff86bd', weapon: '#ffa25e', relic: '#ffd54a', location: '#8edb8a', monster: '#ff6a5e', token: '#b4c6d6' };
const ACC = { H: '#8fc4e8', R: '#ff8a5c', N: '#d9c9a3', W: '#8fe0b8' };

/** Full face. st: live numbers {atk,hp,base,bmax,max} for a card in play. board: big type for the table. */
export function face(id, { board = false, st = null, canvas = null, hp = null } = {}) {
  const k = canvas || document.createElement('canvas'); if (!canvas) { k.width = W; k.height = H; }
  const c = k.getContext('2d'), d = BY_ID[id]; c.setTransform(k.width / W, 0, 0, k.height / H, 0, 0); c.clearRect(0, 0, W, H);
  c.imageSmoothingQuality = 'high'; c.save(); rr(c, 0, 0, W, H, 22); c.clip(); c.fillStyle = '#09090b'; c.fillRect(0, 0, W, H);
  c.fontVariantNumeric = 'lining-nums'; c.textBaseline = 'alphabetic';
  const acc = ACC[d.fac];
  if (d.power) { hero(c, d, board, hp); c.restore(); return k; }
  const aH = board ? 610 : 500; art(c, id, 0, 0, W, aH);
  if (board) fade(c, 300, 560); else fade(c, 232, 470);
  // name
  let y = board ? 478 : 408; const sub = d.sub && !board ? typo(d.sub) : '';
  const nm = typo(d.name); let ns = fit(c, nm, '700 $px Cardo', board ? 62 : 47, W - 56);
  if (sub) { c.font = `700 ${ns}px Cardo`; const w1 = c.measureText(nm).width; c.font = 'italic 24px Cardo'; const w2 = c.measureText(sub).width; if (w1 + 12 + w2 > W - 56) { c.fillStyle = GOLD; c.fillText(sub, 28, y + 2); y -= 27; } else { c.fillStyle = GOLD; c.fillText(sub, 28 + w1 + 12, y); } }
  c.font = `700 ${ns}px Cardo`; c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 12; c.fillText(nm, 28, y); c.shadowBlur = 0;
  if (sub && y < 400) y += 27;
  if (!board) {
    const type = d.kind === 'monster' ? `${t('Monster')} \u00b7 ${t('Tier')} ${'I'.repeat(d.tier)}` : t(KIND[d.kind]) + (d.tribe && d.tribe !== KIND[d.kind] ? ' \u2014 ' + t(d.tribe) : '');
    c.font = '700 20px Cardo'; c.letterSpacing = '2px'; c.fillStyle = TYPE[d.kind]; c.fillText(type.toUpperCase(), 28, y + 29); c.letterSpacing = '0px';
    if (d.weak) { c.font = '700 17px Cardo'; const wk = t('Fears ' + d.weak); c.fillStyle = d.weak === 'Fire' ? '#ff8b4d' : '#ffe08a'; c.fillText(wk, W - 28 - c.measureText(wk).width, y + 29); }
    const stat = d.atk != null || d.kind === 'weapon', top = y + 46, bot = stat ? H - 84 : H - 26; let size = 31, L, F, tot; const flav = typo(d.flavor || '');
    const px = 28, wid = W - px * 2;
    const body = [d.levelup ? `**${t('Rises from {x}.', { x: d.levelup })}**` : '', d.text, d.bounty ? `**${t('Bounty:')}** ` + (lang() === 'fr' ? d.bounty[0].toLowerCase() + d.bounty.slice(1) : d.bounty) : ''].filter(Boolean).join('\n');
    for (;;) { L = body ? layout(c, body, size, wid) : []; F = layout(c, flav, size * 0.84, wid, 'Crimson', 'italic'); tot = L.length * size * 1.16 + (F.length ? 8 + F.length * size * 0.84 * 1.14 : 0); if (tot <= bot - top || size < 15) break; size -= 1; }
    let ty = top;
    ty += size * 0.86;
    ty = paint(c, L, px, ty, size, size * 1.16, '#ececec', '', '#fff');
    paint(c, F, px, ty + 6 - size * 0.1, size * 0.84, size * 0.84 * 1.14, '#b3b3b3', 'italic');
  } else {
    const kws = (st && st.kw ? st.kw : (d.kw || '').split(' ')).filter((x) => x && x !== 'noattack').map(kw); let line = kws.join(' \u00b7 ');
    if (d.kind === 'weapon' || d.kind === 'relic' || d.kind === 'location') { const L = layout(c, d.text.replace(/\*\*/g, ''), 30, W - 56).slice(0, 5); paint(c, L, 28, 520, 30, 34, '#e6e6e6'); } else if (line) { fit(c, line, '700 $px Cardo', 38, W - 56); c.fillStyle = TYPE[d.kind]; c.fillText(line, 28, 526); }
  }
  // sun power or tier
  if (d.kind === 'monster') { c.font = `700 ${board ? 64 : 46}px Cardo`; c.fillStyle = '#ffd8d2'; c.shadowColor = '#600'; c.shadowBlur = 16; c.fillText('I'.repeat(d.tier), 26, board ? 74 : 58); c.shadowBlur = 0; } else if (d.kind !== 'token' && d.kind !== 'location') sun(c, board ? 72 : 58, board ? 72 : 58, board ? 74 : 56, d.cost);
  // stats
  const big = board ? 132 : 64, by = H - (board ? 34 : 24);
  let numW = 0; const num = (n, x, col, right) => { c.font = `700 ${big}px Cardo`; const w = numW = c.measureText(n).width; c.shadowColor = 'rgba(0,0,0,.95)'; c.shadowBlur = board ? 18 : 8; c.fillStyle = col; const X = right ? x - w : x; c.fillText(n, X, by); if (board) { c.lineWidth = 2; c.strokeStyle = 'rgba(0,0,0,.5)'; c.strokeText(n, X, by); } c.shadowBlur = 0; };
  if (d.kind === 'weapon') { num(st ? st.atk : d.atk, 28, RED); num(st ? st.uses : d.uses, W - 28, '#e9d6a4', true); c.font = `italic ${board ? 34 : 23}px Cardo`; c.fillStyle = '#e9d6a4'; c.textAlign = 'right'; c.fillText(t('uses'), W - 28 - numW - (board ? 16 : 10), by - 4); c.textAlign = 'left'; } else if (d.atk != null) {
    const a = st ? st.atk : d.atk, h = st ? st.hp : d.hp;
    num(a, 28, st && a > d.atk ? '#ffd24a' : RED); num(h, W - 28, st && h < st.max ? '#ff9a86' : st && st.max > d.hp ? '#b9ffd0' : GRN, true);
  }
  // hairline edge in the faction's colour
  rr(c, 1.5, 1.5, W - 3, H - 3, 21); c.lineWidth = 3; c.strokeStyle = acc + '55'; c.stroke();
  c.restore(); return k;
}
function hero(c, d, board, hp) {
  art(c, d.id, 0, 0, W, H, true); fade(c, board ? 330 : 250, board ? 640 : 500);
  let y = board ? 520 : 402; fit(c, d.name, '700 $px Cardo', board ? 66 : 50, W - 56); c.fillStyle = '#fff'; c.shadowColor = '#000'; c.shadowBlur = 14; c.fillText(d.name, 28, y); c.shadowBlur = 0;
  const v = hp ?? d.hp;
  if (board) { c.font = 'italic 32px Cardo'; c.fillStyle = GOLD; fit(c, d.power[0], 'italic $px Cardo', 34, 300); c.fillText(d.power[0], 28, 566); c.font = '700 150px Cardo'; c.shadowColor = '#000'; c.shadowBlur = 20; c.fillStyle = v <= 10 ? '#ff7a5c' : GRN; const w = c.measureText(v).width; c.fillText(v, W - 28 - w, H - 34); c.shadowBlur = 0; } else {
    c.font = 'italic 24px Cardo'; c.fillStyle = GOLD; c.fillText(typo(d.sub), 28, y + 30); y += 62;
    let fs = 25; const tall = (s) => [d.power, d.trait].reduce((n, [h, x]) => n + 27 + layout(c, `**${h}${/[!?]$/.test(h) ? '' : '.'}** ${x}`, s, W - 56).length * s * 1.16 + 6, y); while (fs > 17 && tall(fs) > H - 8) fs--;
    const part = (h, x, tag) => { c.font = '700 18px Cardo'; c.letterSpacing = '1.5px'; c.fillStyle = '#fff'; c.fillText(tag.toUpperCase(), 28, y); c.letterSpacing = '0px'; y += 27; const L = layout(c, `**${h}${/[!?]$/.test(h) ? '' : '.'}** ${x}`, fs, W - 56); y = paint(c, L, 28, y, fs, fs * 1.16, '#ececec', '', '#fff') + 6; };
    part(d.power[0], d.power[1], t('Skill, instead of invoking')); part(d.trait[0], d.trait[1], t('Trait'));
    c.font = '700 64px Cardo'; c.shadowColor = '#000'; c.shadowBlur = 14; c.fillStyle = GRN; const w = c.measureText(v).width; c.fillText(v, W - 26 - w, 70); c.shadowBlur = 0;
  }
  rr(c, 1.5, 1.5, W - 3, H - 3, 21); c.lineWidth = 3; c.strokeStyle = ACC[d.fac] + '66'; c.stroke();
}
export function back(wild) {
  const k = document.createElement('canvas'); k.width = W * FINE; k.height = Math.round(H * FINE); const c = k.getContext('2d'); c.scale(FINE, FINE); rr(c, 0, 0, W, H, 22); c.clip();
  // the carved stone, painted: the sun for the decks, the moon for the monsters (what follows is only drawn if the picture didn't load)
  const pic = UI[wild ? 'back-moon' : 'back-sun']; if (pic) { c.imageSmoothingQuality = 'high'; c.drawImage(pic, 0, 0, W, H); return k; }
  const g = c.createRadialGradient(W / 2, H * 0.42, 10, W / 2, H * 0.42, H * 0.62); (wild ? ['#29443b', '#0f1d19', '#040807'] : ['#26405f', '#0e1a2b', '#05080e']).forEach((x, i) => g.addColorStop([0, 0.58, 1][i], x)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const im = UI[wild ? 'moon' : 'sun']; if (im) c.drawImage(im, W / 2 - 206, H * 0.41 - 206, 412, 412);
  c.textAlign = 'center'; c.fillStyle = wild ? '#dfe8f2' : '#f3d589'; c.font = '700 44px Cardo'; c.fillText(wild ? t('The Wilds') : 'Sunstone Duel', W / 2, 538); c.font = 'italic 27px Cardo'; c.fillStyle = wild ? '#9fb4c4' : '#cfae66'; c.fillText('Open Quest', W / 2, 576);
  c.lineWidth = 2.4; c.strokeStyle = wild ? 'rgba(190,210,225,.5)' : 'rgba(233,190,95,.55)'; rr(c, 14, 14, W - 28, H - 28, 14); c.stroke(); return k;
}
/** The player mat: health track, day track, the turn, and a place for each card. Units: millimetres. */
export const MAT = { w: 640, h: 108, slot: { deck: -172.5, weapon: -103.5, hero: -34.5, mist: 34.5, relic: 103.5, dis: 172.5 } };
export const hpPos = (n) => { const i = 28 - Math.max(1, Math.min(28, n)); return [-305 + (i % 10) * 9.7, -31.5 + Math.floor(i / 10) * 9.7]; };
export const dayPos = (n) => [-305 + (Math.max(1, Math.min(9, n)) - 1) * 10.8, 14];
/** The outline around a track of the mat with its heading, as points with round corners, in the mat's own measures. */
export function trackEdge(k) {
  const all = Array.from({ length: k === 'day' ? 9 : 28 }, (_, i) => (k === 'day' ? dayPos : hpPos)(i + 1)), X = all.map((p) => p[0]), Y = all.map((p) => p[1]), r = 5, P = [];
  const x0 = Math.min(...X) - 8.6, x1 = Math.max(...X) + (k === 'day' ? 10.2 : 8.6), y0 = Math.min(...Y) - 15, y1 = Math.max(...Y) + (k === 'day' ? 16 : 8);
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]]) for (let i = 0; i <= 6; i++) { const t = (a + i * 15) * Math.PI / 180; P.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  return P;
}
export const stepPos = (i) => [216, -36 + i * 22];
export function mat(fac) {
  const s = PHONE ? 4 : 6, k = document.createElement('canvas'); k.width = MAT.w * s; k.height = MAT.h * s; const c = k.getContext('2d'); c.scale(s, s);
  const col = fac === 'R' ? ['#4a2620', '#1c1013'] : ['#2a3a4f', '#111923'];
  rr(c, 0.5, 0.5, MAT.w - 1, MAT.h - 1, 5); let g = c.createRadialGradient(MAT.w / 2, MAT.h * 0.45, 10, MAT.w / 2, MAT.h * 0.45, MAT.w * 0.55); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]); c.fillStyle = g; c.fill(); c.clip();
  for (let i = 0; i < 5200; i++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.018)' : 'rgba(0,0,0,.05)'; c.fillRect(Math.random() * MAT.w, Math.random() * MAT.h, 0.5 + Math.random() * 2.4, 0.35); }
  rr(c, 2, 2, MAT.w - 4, MAT.h - 4, 4); c.lineWidth = 0.7; c.strokeStyle = 'rgba(217,173,76,.75)'; c.stroke(); rr(c, 3.4, 3.4, MAT.w - 6.8, MAT.h - 6.8, 3); c.lineWidth = 0.3; c.stroke();
  c.translate(MAT.w / 2, MAT.h / 2);
  const small = (s, font, size, max, x, y) => { do { c.font = font.replace('$', size); size -= 0.1; } while (c.measureText(s).width > max && size > 3.4); c.fillText(s, x, y); };
  const lbl = (s, x, y) => { c.font = '700 4.3px Cardo'; c.letterSpacing = '.7px'; c.fillStyle = '#d9ad4c'; c.textAlign = 'left'; c.fillText(s.toUpperCase(), x, y); c.letterSpacing = '0px'; };
  lbl(t('Hero health'), -309, -39); c.textBaseline = 'middle';
  const bead = (n, x, y, r, gold) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = gold ? 'rgba(240,185,58,.2)' : 'rgba(0,0,0,.28)'; c.fill(); c.lineWidth = 0.42; c.strokeStyle = gold ? '#f0b93a' : 'rgba(217,173,76,.75)'; c.stroke(); c.font = `700 ${r * 0.98}px Cardo`; c.textAlign = 'center'; c.fillStyle = '#efe0ba'; c.fillText(n, x, y + 0.25); };
  for (let n = 28; n >= 1; n--) { const [x, y] = hpPos(n); bead(n, x, y, 4.2); }
  c.textBaseline = 'alphabetic'; lbl(t('Your day'), -309, 5.6); c.textBaseline = 'middle';
  for (let n = 1; n <= 9; n++) { const [x, y] = dayPos(n); bead(n + (n === 9 ? '+' : ''), x, y, 4.8, true); }
  c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillStyle = '#b9a170'; small(t('The highest sun power you can invoke'), 'italic $px Crimson', 5, 102, -309, 27); if (UI['word-sunstone']) { c.imageSmoothingQuality = 'high'; c.drawImage(UI['word-sunstone'], -309, 33, 70, 70 / 4.439); } else { c.font = '700 10px Cardo'; c.fillStyle = '#e9cf8c'; c.fillText('Sunstone', -309, 45); }
  for (const [n, s0] of [['deck', 'Deck'], ['weapon', 'Weapon'], ['hero', 'Hero'], ['mist', 'The Mist'], ['relic', 'Relic'], ['dis', 'Discard']]) {
    const x = MAT.slot[n]; rr(c, x - 31.5, -44, 63, 88, 3); c.setLineDash([2, 1.5]); c.lineWidth = 0.5; c.strokeStyle = n === 'mist' ? 'rgba(170,205,230,.9)' : 'rgba(217,173,76,.6)';
    if (n === 'mist') { g = c.createRadialGradient(x, 6, 2, x, 6, 44); g.addColorStop(0, 'rgba(170,200,225,.3)'); g.addColorStop(1, 'rgba(170,200,225,0)'); c.fillStyle = g; c.fill(); }
    c.stroke(); c.setLineDash([]); c.font = '700 5.4px Cardo'; c.letterSpacing = '1px'; c.textAlign = 'center'; c.fillStyle = n === 'mist' ? 'rgba(205,226,242,.85)' : 'rgba(233,217,178,.65)'; c.fillText(t(s0).toUpperCase(), x + 0.5, 38); c.letterSpacing = '0px';
  }
  const steps = [['Dawn', 'Day up by 1. Allies upright. Turn over your', 'Mist card. Take your Bounty. Draw a card.'], ['Day: choose one', 'Invoke, hide, rest and draw, or use your skill.', 'Free: attack, let one ally rise, call the Mist.'], ['Dusk', 'Discard down to 7 cards.', ''], ['Night', 'After both turns, from day 2. The monster', 'strikes whoever attacked the enemy hero.']];
  steps.forEach(([a, b, d], i) => { a = t(a); b = t(b); d = d && t(d); const [x, y] = stepPos(i); c.fillStyle = 'rgba(217,173,76,.35)'; c.fillRect(x - 1, y - 7.4, 98, 0.25); c.textAlign = 'left'; c.font = '700 5.2px Cardo'; c.letterSpacing = '.8px'; c.fillStyle = '#e9cf8c'; c.fillText(a.toUpperCase(), x, y - 1.4); c.letterSpacing = '0px'; c.fillStyle = '#e0d1ad'; small(b, '$px Crimson', 4.9, 97, x, y + 4.6); if (d) small(d, '$px Crimson', 4.9, 97, x, y + 10); });
  return k;
}
export { REMIND, FAC_NAME, typo };
