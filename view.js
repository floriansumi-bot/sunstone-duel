/* Turns what happens in the rules into what you see: every event of the engine has its own animation here. */
import * as F from './faces.js?v=d591861d';
import { BY_ID } from './cards.js?v=d591861d';
import { PLACES } from './places.js?v=d591861d';
import { Stage, lerp, clamp, DEG } from './gl.js?v=d591861d';
import { sfx, wind, place } from './sound.js?v=d591861d';
import { t as T, kw } from './lang.js?v=d591861d';

const Z = 208, A = 100, SL = F.MAT.slot, PI = Math.PI;
const E = { lin: (t) => t, out: (t) => 1 - (1 - t) ** 3, in: (t) => t * t * t, io: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, hop: (t) => Math.sin(t * PI) };
const COL = { H: [1, 0.8, 0.38], R: [1, 0.36, 0.12], N: [1, 0.86, 0.55], W: [0.4, 1, 0.72] };
const TY = { Fire: [1, 0.45, 0.1], Radiant: [1, 0.86, 0.42], Curse: [0.62, 0.32, 1], '': [1, 0.5, 0.22] };
const R = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)), RS = (a) => (Math.random() - 0.5) * 2 * a;
/* where the camera goes: box of the table to show, height angle, turn, free margins, lens angle, lens shift */
const T4 = [-325, 325, -262, 262], CAMS = {
  play: [T4, 46, 0, [0.025, 0.2, 0.035]], wait: [T4, 30, 0.035, [0.27, 0.17, 0.02], 50, 0.1], place: [T4, 13, -0.1, [0.55, 0.02, 0.06], 46, 0.46], night: [T4, 15, 0.05, [0.5, 0.02, 0.02], 44, 0.52], dawn: [T4, 16, -0.05, [0.48, 0.02, 0.02], 44, 0.5], roll: [[-150, 150, -78, 78], 40, 0.05, [0.46, 0.03, 0.03], 34],
  foe: [[-215, 215, -262, 48], 80, 0, [0.03, 0.1, 0.02]], own: [[-215, 215, 52, 262], 80, 0, [0.04, 0.12, 0.02]], both: [[-250, 250, -262, 262], 82, 0, [0.02, 0.05, 0.02]], end: [T4, 22, 0.12, [0.4, 0.02, 0.02], 40, 0.4],
};
/* The page asks to turn a phone held upright (see #turn in style.css): the game waits meanwhile. */
const UPRIGHT = typeof matchMedia === 'function' ? matchMedia('(orientation:portrait) and (max-width:700px)') : { matches: false };
const KEEP = new Set('hit strike watch hunt trap heal die buff redirect cond kw swing slain monster d20 mstrike quiet back discard aim win arrive power'.split(' '));
/* what an ally fights with */
const ARM = { roland: 'axe', bruna: 'axe', brute: 'axe', 'mire-ogre': 'club', 'goblin-warrior': 'axe', torchbearer: 'club', sedge: 'club' };
/* how each spell looks */
const SPELL = {
  'sacred-flame': ['pillar', [1, 0.82, 0.3], [1, 0.5, 0.1]], 'guiding-bolt': ['bolt', [1, 0.93, 0.6], [1, 0.7, 0.25]], arrows: ['arrows', [1, 0.7, 0.4], [0.7, 0.2, 0.1]], 'holy-water': ['splash', [0.6, 0.85, 1], [1, 0.9, 0.5]],
  potion: ['motes', [0.45, 1, 0.55], [1, 0.3, 0.35]], bonfires: ['wave', [1, 0.55, 0.12], [0.9, 0.16, 0.02]], wildfire: ['wave', [1, 0.5, 0.1], [0.95, 0.12, 0.02]], burn: ['wave', [1, 0.42, 0.08], [0.8, 0.08, 0.02]], dawnbreak: ['dawn', [1, 0.88, 0.5], [1, 0.6, 0.25]],
  bless: ['rain', [1, 0.86, 0.45], [1, 1, 0.8]], forge: ['smith', [1, 0.6, 0.2], [1, 0.9, 0.5]], 'red-forge': ['smith', [1, 0.3, 0.1], [1, 0.7, 0.2]], 'torn-page': ['motes', [0.65, 0.8, 1], [1, 1, 1]], hoard: ['coins', [1, 0.82, 0.3], [1, 1, 0.7]], cider: ['rain', [1, 0.7, 0.2], [0.5, 1, 0.5]],
  gate: ['wall', [0.55, 0.8, 1], [1, 0.9, 0.6]], feast: ['wave2', [1, 0.5, 0.2], [1, 0.85, 0.4]], warband: ['drums', [1, 0.4, 0.15], [1, 0.8, 0.3]], crown: ['rain', [1, 0.85, 0.3], [1, 0.4, 0.2]], mist: ['fog', [0.75, 0.85, 0.95], [1, 1, 1]], market: ['rain', [1, 0.75, 0.35], [0.6, 0.8, 1]], shard: ['shard', [1, 0.72, 0.2], [1, 0.3, 0.1]], tracks: ['motes', [0.4, 1, 0.7], [0.8, 1, 0.9]], stolen: ['fog', [0.55, 0.45, 0.7], [1, 0.8, 0.4]],
};
const NIGHT = { 'm-stirges': 'dive', 'm-alpha': 'claw', 'm-wisp': 'bolt', 'm-eel': 'splash', 'm-troll': 'smash', 'm-spider': 'web', 'm-ghoul': 'claw', 'm-owlbear': 'claw', 'm-sentry': 'slash', 'm-ogre': 'smash', 'm-hag': 'hex', 'm-dragon': 'breath' };

const st0 = (st) => { st.resize(); st.solids.length = 0; st.rocks.length = 0; };
const PF = ['x', 'y', 'z', 's', 'pitch', 'spin', 'flip', 'tilt', 'yaw'];
export class View {
  constructor(cv, labels, me, o = {}) {
    this.st = new Stage(cv); this.cv = cv; this.lab = labels; this.me = me; this.o = o; this.speed = o.speed || 1; this.fast = false; 
    this.tw = []; this.E = new Map(); this.q = []; this.running = false; this.s = null; this.hl = new Map(); this.dice = []; this.arrow = null; this.hover = null; this.sel = null; this.drag = null; this.clock = 0; this.todT = 0.02; this.full = new Map(); this.ctx = null;
    this.scratch = document.createElement('canvas'); this.scratch.width = F.W * F.FINE; this.scratch.height = Math.round(F.H * F.FINE);
    this.backT = this.st.tex(F.back()); this.wildT = this.st.tex(F.back(1)); this.bgs = {};
    this.piles = {}; this.coins = {};
    this.quality(o.quality ?? 0); const [wd, rl] = F.wood(); this.st.wood = this.st.tex(wd); this.st.relief = this.st.tex(rl);
    let last = 0; const loop = (ts) => { if (this.dead) return; const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts; if (!this.manual) this.frame(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    if (typeof matchMedia === 'function' && matchMedia('(hover:hover) and (pointer:fine)').matches) addEventListener('pointermove', this.peek = (e) => { this.eyeAt = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1]; }); // lean to look: the lights slide over the wax
    document.addEventListener('visibilitychange', this.vis = () => { if (!document.hidden && this.q.length > 12) this.fast = true; });
  }
  destroy() { this.dead = true; if (this.peek) removeEventListener('pointermove', this.peek); place({}); document.removeEventListener('visibilitychange', this.vis); const x = this.st.gl.getExtension('WEBGL_lose_context'); x && x.loseContext(); this.lab.textContent = ''; }

  /* -------------------------------------------------- a new game */
  reset(heroes, facs) {
    this.E.clear(); this.q = []; this.tw = []; this.s = null; this.hl.clear(); this.dice = []; this.ctx = null; this.todT = this.st.tod = 0.02; this.lab.textContent = ''; this.st.parts.length = 0; this.st.fx.length = 0; this.st.wellB = [0, 0]; this.st.well = [0, 0];
    const m = this.me; this.facs = facs; this.mats = [m, 1 - m].map((p, i) => ({ p, tex: this.st.tex(F.mat(facs[p])), x: 0, z: i ? -Z : Z, w: 640, h: 108, act: 0, step: -1 }));
    this.st.wellP = [m, 1 - m].map((p, i) => [SL.mist, i ? -Z : Z]);
    this.coins = {}; for (const p of [0, 1]) for (const k of ['hp', 'day']) this.coins[k + p] = { tex: this.st.tex(null), x: 0, z: 0, r: k === 'hp' ? 6.6 : 8, n: null };
    this.piles = {}; this.mode = null; this.insp = null; st0(this.st); this.look('dawn'); this.st.cam = { ...this.st.goal }; this.setBg('square');
  }
  /** The language changed: write every card and both mats again. */
  relang() {
    if (this.insp) this.uninspect(); for (const t of this.full.values()) this.st.drop(t); this.full.clear(); this.st.retex(this.wildT, F.back(1)); if (this.mats) for (const m of this.mats) this.st.retex(m.tex, F.mat(this.facs[m.p])); for (const e of this.E.values()) e.sig = ''; if (this.s) this.apply(this.s);
  }
  sd(p) { return p === this.me ? 1 : -1; }
  async setBg(n) {
    if (this.bgN === n) return; this.bgN = n; const st = this.st, P = PLACES[n] || PLACES.square;
    const im = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `./art/${P.art}.webp`; }); if (!im || this.bgN !== n) return;
    const t = st.tex(im, 1), v = st.envOf(im), a = im.width / im.height; place(P.bed); if (!st.bg[0]) { st.bg = [t, t]; st.bgA = [a, a]; st.env = [v, v]; st.pl = [P, P]; return; }
    const old = [st.bg[0], st.env[0]]; st.bg[1] = t; st.bgA[1] = a; st.env[1] = v; st.pl = [st.pl[0], P]; st.bgMix = 0; await this.tween(2, (x) => { st.bgMix = x; }, E.io); st.bg[0] = t; st.bgA[0] = a; st.env[0] = v; st.pl = [P, P]; st.bgMix = 0; if (old[0] !== t) old.forEach((x) => st.drop(x));
  }

  /* -------------------------------------------------- time */
  tween(dur, f, ease = E.out) { return new Promise((ok) => { this.tw.push({ t: 0, dur: Math.max(dur, 0.001), f, ease, ok }); }); }
  wait(s) { return this.tween(s, () => {}); }
  frame(rdt) {
    const sp = this.speed * (this.fast ? 4 : 1), st = this.st; let dt = rdt * sp; if (this.hold > 0) { this.hold -= rdt; dt *= 0.05; } this.clock += dt; /* a heavy blow stops time for a blink */
    for (const i of [0, 1]) st.par[i] += ((this.eyeAt ? this.eyeAt[i] : 0) - st.par[i]) * (1 - Math.exp(-rdt * 3));
    if (!this.manual) this.perf(rdt); this.reshape();
    const list = this.tw; this.tw = []; for (const w of list) { w.t += dt; const x = clamp(w.t / w.dur); w.f(w.ease(x), x); if (x >= 1) w.ok(); else this.tw.push(w); }
    st.step(Math.min(dt, 0.1));
    st.tod += (this.todT - st.tod) * (1 - Math.exp(-dt * 1.5)); wind(clamp(1 - Math.abs((st.tod % 1) - 0.75) * 4));
    st.glide(Math.min(rdt * Math.max(1, sp * 0.7), 0.05)); st.camera(); const H = this.cv.clientHeight, ch = 1 - Math.exp(-rdt * 13 * Math.max(1, sp * 0.8));
    this.hy = clamp(H * 0.31, 80, 300); this.low = (this.low || 0) + ((this.lowT || 0) - (this.low || 0)) * ch;
    const cards = [];
    for (const e of this.E.values()) {
      const k = e.k; if (e.insp) this.inspecting(e, ch); else if (e.busy && e.pin) Object.assign(k, e.pin()); else if (!e.busy && e.home) {
        if (e.home.hand !== undefined) { const h = this.inHand(e), c = (e.scr ||= { ...h }); for (const f of ['sx', 'sy', 'px', 'd', 'spin', 'flip']) c[f] += (h[f] - c[f]) * ch; c.layer = h.layer; Object.assign(k, this.place(c)); } else { const h = e.home; e.scr = null; for (const f of PF) k[f] += ((h[f] || 0) - (k[f] || 0)) * ch; k.held = false; k.layer = h.layer; } k.lit = 0;
      }
      if (e.busy) e.scr = null;
      const hl = this.hl.get(e.ref); k.halo += ((hl ? hl.a ?? 1 : 0) - k.halo) * ch; if (hl) k.haloC = hl.c;
      k.grey += ((e.busy ? 0 : e.grey || 0) - k.grey) * ch; k.hid += ((e.hid || 0) - k.hid) * ch * 0.3; k.pro += ((e.pro || 0) - k.pro) * ch;
      if (e.trail) { const T = (e.hist ||= []); T.unshift({ ...k }); T.length = Math.min(T.length, 7); [[2, 0.34], [4, 0.2], [6, 0.1]].forEach(([i, a]) => { if (T[i]) cards.push({ ...T[i], alpha: a, halo: 0, tr: 1, noshadow: 1, glow: e.trail, tint: [1.1, 1, 0.9] }); }); } else if (e.hist) e.hist = null;
      if (e.hp0 !== undefined) { const h = 0.5 + 0.5 * Math.sin(this.clock * (e.hp0 < 4 ? 6 : 3.6)); k.glow = e.hp0 > 0 && e.hp0 <= 8 ? [0.95 * h, 0.12 * h, 0.04 * h] : [0, 0, 0]; }
      cards.push(k);
    }
    if (!this.running && this.s && (this.gl0 = (this.gl0 || 0) + rdt) > 3.2) { this.gl0 = 0; const L = [...this.E.values()].filter((e) => e.home && e.home.hand === undefined && !e.busy && !e.insp && e.id && !e.grey); if (L.length) this.sheen(L[(Math.random() * L.length) | 0], 1.1); } // now and then the light finds a card
    for (const p of Object.values(this.piles)) { const hl = this.hl.get(p.ref); p.cards.forEach((k) => { k.halo = 0; }); if (hl && p.cards.length) { const k = p.cards[p.cards.length - 1]; k.halo = 1; k.haloC = hl.c; } cards.push(...p.cards); }
    for (const c of Object.values(this.coins)) { if (c.tx !== undefined) { c.x += (c.tx - c.x) * ch * 0.5; c.z += (c.tz - c.z) * ch * 0.5; } }
    if (this.mats) for (const m of this.mats) m.act += (((this.s && this.s.cur === m.p && this.s.phase !== 'night' && this.s.phase !== 'setup') ? 1 : 0) - m.act) * ch * 0.4;
    st.resize(); st.draw(this.scene = { mats: this.mats || [], cards, coins: Object.values(this.coins), dice: this.dice, arrow: this.arrow });
    for (const l of this.floats || []) if (l.pos) { const p = st.project(typeof l.pos === 'function' ? l.pos() : l.pos); l.el.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`; }
    this.o.onframe && this.o.onframe();
  }
  /** v: 0 chooses by itself, 1 always the best, less than 1 always light. */
  quality(v) { this.auto = v; this.lvl = v === 1 ? this.best() : v ? 3 : F.PHONE ? 1 : 0; this.slow = 0; this.ban = null; this.tryAt = 0; this.setLevel(this.lvl); }
  /** Level -1 draws more dots than the screen has, for screens with large ones. */
  best() { return !F.PHONE && (window.devicePixelRatio || 1) < 1.45 ? -1 : 0; }
  dots(l) { return l < 0 ? 1.5 / (window.devicePixelRatio || 1) : [1, 1, 0.85, 0.72, 0.6, 0.5][l]; }
  setLevel(l) { this.lvl = l; this.st.q = this.dots(l); this.st.lite = l > 0; }
  /** Milliseconds for one real drawing (the middle one of three). */
  timeDraw() { const g = this.st.gl, px = new Uint8Array(4), end = () => g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px), T = []; end(); for (let i = 0; i < 3; i++) { const t = performance.now(); this.st.draw(this.scene); end(); T.push(performance.now() - t); } return T.sort((a, b) => a - b)[1]; }
  /** Keep it smooth: first fewer particles, then fewer dots, and back up when there is time to spare. Some windows are capped at 30 pictures a second, so it times a real drawing before it decides. */
  perf(dt) {
    if (this.auto || document.hidden || !this.scene) return; this.pn = (this.pn || 0) + 1; this.pt = (this.pt || 0) + dt; if (this.pn < 45) return; const a = this.pt / this.pn; this.pn = this.pt = 0; if (this.clock < 2.5) return;
    this.slow = a > 0.0215 ? (this.slow || 0) + 1 : 0;
    if (this.slow > 1) { this.slow = 0; if (this.lvl < 5 && this.timeDraw() > 11) { this.ban = [this.lvl, this.clock + 90]; this.setLevel(this.lvl + 1); this.tryAt = this.clock + 12; } return; }
    const l = this.lvl - 1; if (this.slow || l < this.best() || this.clock < (this.tryAt || 0) || this.running || (this.ban && l <= this.ban[0] && this.clock < this.ban[1])) return;
    this.tryAt = this.clock + 15; if (this.timeDraw() * Math.max(1.35, (this.dots(l) / this.dots(this.lvl)) ** 2) < 9) this.setLevel(l);
  }

  /* -------------------------------------------------- cards on the table */
  ent(u, ref, o) {
    let e = this.E.get(u);
    if (!e) { e = { u, ref: ref || 'u' + u, id: null, home: null, busy: 0, tok: 0, sig: '', own: null, k: { tex: null, back: this.backT, x: 0, y: 1, z: 0, s: 1, pitch: 0, spin: 0, flip: 0, tilt: 0, bend: 0, diss: 0, flash: 0, grey: 0, sheen: 0, hid: 0, poi: 0, pro: 0, alpha: 1, halo: 0, haloC: [1, 0.8, 0.3], layer: 1, wob: 0, ...o } }; this.E.set(u, e); e.fresh = 1; }
    return e;
  }
  kill(u) { const e = this.E.get(u); if (!e) return; if (e.own) this.st.drop(e.own); this.E.delete(u); }
  /** The full face of a card. The ones not seen for the longest time make room for new ones, unless they are on the table. */
  fullTex(id) {
    let t = this.full.get(id); if (t) { this.full.delete(id); this.full.set(id, t); return t; }
    if (this.full.size > (F.PHONE ? 26 : 44)) { const used = new Set([...this.E.values()].map((e) => e.k.tex)); for (const p of Object.values(this.piles || {})) for (const k of p.cards || []) if (k) used.add(k.tex); for (const [k, x] of this.full) if (!used.has(x)) { this.st.drop(x); this.full.delete(k); break; } }
    const cv = this.fullC ||= Object.assign(document.createElement('canvas'), { width: this.scratch.width, height: this.scratch.height }); t = this.st.tex(F.face(id, { canvas: cv })); this.full.set(id, t); return t;
  }
  skin(e, id, board, st) {
    if (!id) { e.k.tex = null; e.id = null; e.sig = ''; return; }
    e.id = id; if (!board) { e.k.tex = this.fullTex(id); e.sig = id; return; }
    const sig = id + (st && st.kw ? [st.atk, st.hp, st.max, st.kw.join()].join('|') : st ? [st.atk, st.uses, st.hp].join('|') : ''); if (sig === e.sig && e.own && e.k.tex === e.own) return; e.sig = sig;
    F.face(id, { board: true, st: st && (st.kw || st.uses != null) ? st : null, hp: st && st.kw === undefined ? st.hp : null, canvas: this.scratch });
    if (e.own) this.st.retex(e.own, this.scratch); else e.own = this.st.tex(this.scratch); e.k.tex = e.own;
  }
  handSlot(i, n, mine = true) { const Wd = this.cv.clientWidth, H = this.cv.clientHeight, h = this.hy * (mine ? 1 : 0.52), w = h * 0.716, mid = i - (n - 1) / 2, L = mine ? this.handL || 0 : 0, Rt = Wd - (H < 521 ? 212 : 276), room = mine ? Math.min(Wd * 0.56, Rt - L - w) : Wd * 0.3, gap = Math.min(w * 0.86, room / Math.max(n, 1)), half = ((n - 1) * gap + w) / 2, cx = mine ? Math.max(Math.min(Wd / 2, Rt - half), L + half + 2) : Wd / 2; return { x: cx + mid * gap, y: mine ? H - h * 0.15 + mid * mid * h * 0.008 + (this.low || 0) * h * 0.42   : -h * 0.27, w, h, gap, mid }; }
  /** Where a card rests: its own place on the table or in a hand. */
  pose(e) { return e.home.hand === undefined ? e.home : this.place(this.inHand(e)); }
  inHand(e) {
    const h = e.home, Wd = this.cv.clientWidth, H = this.cv.clientHeight, n = h.n, i = h.hand, mine = h.p === this.me, sl = this.handSlot(i, n, mine), { h: hy, w, mid } = sl;
    const up = mine && (this.hover === e.u || this.sel === e.u) && !(this.drag && this.drag.u === e.u); let sx = sl.x, sy = sl.y, px = hy, spin = -mid * 2 * DEG;
    if (mine && this.hover != null && !this.drag) { const j = this.handIx(this.hover); if (j >= 0 && j !== i) sx += Math.sign(i - j) * w * 0.3; }
    if (up) { px = clamp(H * 0.5, 210, 470); sy = H - px * 0.5 - 6; spin = 0; const hw = px * 0.36; sx = clamp(sx, hw + 8, Wd - hw - 8); }
    if (this.drag && this.drag.u === e.u) { sx = this.drag.x; sy = this.drag.y - hy * 0.2; px *= 0.95; spin = 0; }
    return { sx, sy, px, d: (mine ? 0.5 : 0.62) - (up ? 0.03 : i * 0.0006), spin: mine ? spin : -spin, flip: mine ? 0 : PI, layer: up ? 50 : i };
  }
  place(c) { const st = this.st, dist = st.D * c.d, ppu = this.cv.clientHeight / (2 * Math.tan(st.fov / 2) * dist), p = st.front(c.sx, c.sy, dist); return { x: p[0], y: p[1], z: p[2], s: c.px / (88 * ppu), pitch: st.facing(), spin: c.spin, flip: c.flip, tilt: 0, yaw: st.cam.yaw, held: 1, layer: c.layer }; }
  /* ---- the camera */
  /** When the window changes shape, as when a phone is turned, frame the same part of the table again. */
  reshape() {
    const w = this.cv.clientWidth, h = this.cv.clientHeight, a = w / h; if (!w || !h || a === this.shape) return; const was = this.shape; this.shape = a; if (!was || !this.shot) return;
    const st = this.st; st.resize(); st.goal = st.fit(...this.shot); if (Math.abs(a / was - 1) > 0.12) { st.cam = { ...st.goal }; for (const k in st.vel) st.vel[k] = 0; }
  }
  look(name, t = 0.7) { const c = typeof name === 'string' ? CAMS[name] : name; this.view = name; this.shot = c; this.st.goal = this.st.fit(...c); this.st.camTime = t / Math.max(1, this.speed * (this.fast ? 2 : 1)); }
  home(t = 0.8) { this.camOn = 0; if (!this.mode) this.lowT = 0; const s = this.s; this.look(this.mode || (s && s.phase !== 'setup' && s.cur !== this.me && !s.over ? 'wait' : 'play'), t); }
  /** Move in on a fight between two places. */
  focus(a, b, { el = 40, yaw = null, pad = 92, t = 0.5, min = 300 } = {}) {
    let x0 = Math.min(a[0], b[0]) - pad, x1 = Math.max(a[0], b[0]) + pad, z0 = Math.min(a[2], b[2]) - pad * 0.7, z1 = Math.max(a[2], b[2]) + pad * 0.6; const w = min - (x1 - x0); if (w > 0) { x0 -= w / 2; x1 += w / 2; } const r = (v) => Math.round(v / 6) * 6;
    this.camOn = 1; this.lowT = 0.55; this.look([[r(x0), r(x1), r(z0), r(z1)], el, yaw ?? clamp((a[0] - b[0]) * 0.0012, -0.2, 0.2), [0.08, 0.16, 0.03], 33], t);
  }
  /* ---- lift a card off the table to read it */
  inspect(u) {
    if (this.insp) this.uninspect(); const e = this.E.get(u); if (!e || !e.id || e.busy) return false; const cv = this.bigC ||= Object.assign(document.createElement('canvas'), { width: 1024, height: 1430 }); F.face(e.id, { canvas: cv }); if (this.bigT) this.st.retex(this.bigT, cv); else this.bigT = this.st.tex(cv);
    e.insp = 1; e.back0 = { ...e.k }; e.tex0 = e.k.tex; e.k.tex = this.bigT; e.k.sheen = 0; this.insp = e; sfx('lift'); this.sheen(e, 0.8); return true;
  }
  uninspect() { const e = this.insp; if (!e) return; this.insp = null; e.insp = 0; e.k.tex = e.own && e.sig !== e.id ? e.own : e.tex0; e.k.veil = 0; e.k.held = false; e.scr = null; sfx('card'); this.fly(e, { dur: 0.35, held: 0 }); }
  inspecting(e, ch) { const wide = this.cv.clientWidth > this.cv.clientHeight * 1.15, h = this.show(0.86, wide ? 0.4 : 0.5, 0.5), k = e.k; for (const f of PF) k[f] = (k[f] || 0) + ((h[f] || 0) - (k[f] || 0)) * ch * 0.75; k.held = true; k.layer = 90; k.grey = k.hid = k.pro = 0; k.halo = 0; k.veil = (k.veil || 0) + (0.82 - (k.veil || 0)) * ch * 0.6; }
  handIx(u) { return this.s ? this.s.p[this.me].hand.findIndex((c) => c.u === u) : -1; }
  show(size = 0.5, x = 0.5, y = 0.44) { const st = this.st, H = this.cv.clientHeight, d = st.D * 0.46, ppu = H / (2 * Math.tan(st.fov / 2) * d), p = st.front(this.cv.clientWidth * x, H * y, d); return { x: p[0], y: p[1], z: p[2], s: (H * size) / (88 * ppu), pitch: st.facing(), spin: 0, flip: 0, tilt: 0, yaw: st.cam.yaw }; }
  spot(p, slot, o) { return { x: SL[slot], y: 1, z: Z * this.sd(p), s: 1, pitch: 0, spin: 0, flip: 0, tilt: 0, layer: 1, ...o }; }

  /** Bring the table in line with a snapshot of the game. */
  apply(s) {
    this.s = s; const seen = new Set(), put = (u, ref, home, id, board, st, from) => { const e = this.ent(u, ref); seen.add(u); e.ref = ref || 'u' + u; e.limbo = 0; if (id !== undefined) this.skin(e, id, board, st); e.home = home; if (e.fresh) { e.fresh = 0; Object.assign(e.k, from || this.pose(e)); } return e; };
    s.p.forEach((q, p) => {
      const mine = p === this.me, sd = this.sd(p);
      put('h' + p, 'h' + p, this.spot(p, 'hero'), q.hero, true, { hp: Math.max(0, q.hp) }).hp0 = q.hp;
      const n = q.b.length; q.b.forEach((a, i) => { const e = put(a.u, 0, { x: (i - (n - 1) / 2) * 78, y: 1, z: A * sd, s: 1.14, pitch: 0, spin: a.exh ? -0.36 : a.prone ? 0.3 : 0, flip: 0, tilt: 0, layer: 1 }, a.id, true, { ...a, hp: Math.max(0, a.hp), kw: a.prone ? [...a.kw, 'prone'] : a.kw }); e.hid = a.kw.includes('hidden') ? 1 : 0; e.pro = a.prone ? 1 : 0; e.grey = a.prone ? 0.55 : a.exh ? 0.42 : 0; });
      q.hand.forEach((c, i) => { const e = put(c.u, 0, { hand: i, n: q.hand.length, p }, mine ? c.id : null, false, null, { ...this.spot(p, 'deck', { flip: PI, y: 14 }) }); e.hid = e.pro = e.grey = 0; });
      for (const k of ['weapon', 'relic']) if (q[k]) { const e = put(q[k].u, 0, this.spot(p, k), q[k].id, true, k === 'weapon' ? q[k] : null); e.grey = k === 'weapon' && q.wused && s.cur === p ? 0.4 : 0; }
      if (q.mist) put(q.mist.u, 'mist' + p, this.spot(p, 'mist', { flip: PI, y: 1.5 }), mine ? q.mist.id : null, false);
      this.st.well[mine ? 0 : 1] = q.mist ? 1 : 0;
      const nb = q.bty.length; q.bty.forEach((id, i) => put(`b${p}${id}`, 0, { x: 262 + i * 14, y: 1 + i, z: sd * (A - 6), s: 0.86, pitch: 0, spin: 0.06 * (i - nb / 2), flip: 0, tilt: 0, layer: 1 }, id, true));
      this.pile('deck' + p, q.deck, null, this.spot(p, 'deck')); this.pile('dis' + p, q.dis, q.top, this.spot(p, 'dis'));
      const [hx, hz] = F.hpPos(q.hp), [dx, dz] = F.dayPos(q.day); this.coin('hp' + p, Math.max(0, q.hp), hx, hz + Z * sd); this.coin('day' + p, q.sun > q.day ? q.sun + '*' : q.day, dx, dz + Z * sd);
    });
    if (s.mon) put(s.mon.u, 'm', { x: 0, y: 1, z: 0, s: 1.12, pitch: 0, spin: 0, flip: 0, tilt: 0, layer: 1 }, s.mon.id, true, { atk: BY_ID[s.mon.id].atk, hp: s.mon.hp, max: s.mon.max, kw: (BY_ID[s.mon.id].kw || '').split(' ').filter(Boolean) });
    if (s.loc) put('loc', 'loc', { x: -172, y: 1, z: 0, s: 1, pitch: 0, spin: 0, flip: 0, tilt: 0, layer: 1 }, s.loc, true);
    if (s.wilds) { this.pile('wilds', Math.max(0, s.wilds - 1), null, { x: 172, y: 1, z: 0 }, true); put('wild', 'wild', { x: 172, y: 1 + s.wilds * 0.6, z: 0, s: 1, pitch: 0, spin: 0, flip: 0, tilt: 0, layer: 1 }, s.next, true); } else this.pile('wilds', 0, null, { x: 172, y: 1, z: 0 }, true);
    if (this.mats) for (const m of this.mats) m.step = s.phase === 'night' ? 3 : s.cur === m.p ? { dawn: 0, day: 1, dusk: 2 }[s.phase] ?? -1 : -1;
    for (const [u, e] of this.E) if (!seen.has(u) && !e.limbo) this.kill(u);
    this.o.onapply && this.o.onapply(s);
  }
  pile(k, n, top, at, wild) {
    const p = this.piles[k] ||= { ref: k, cards: [] }; const m = Math.min(9, Math.ceil(n / 3)); p.cards.length = m; p.n = n;
    for (let i = 0; i < m; i++) { const last = i === m - 1, c = p.cards[i] ||= { x: 0, y: 0, z: 0, s: 1, pitch: 0, spin: 0, flip: 0, bend: 0, diss: 0, flash: 0, grey: 0, sheen: 0, hid: 0, poi: 0, pro: 0, alpha: 1, halo: 0, layer: 0 }; c.back = wild ? this.wildT : this.backT; c.tex = top ? this.fullTex(top) : null; c.flip = top ? 0 : PI; c.x = at.x + (last ? 0 : ((i * 37) % 5) * 0.25 - 0.5); c.z = at.z; c.y = 0.8 + (n * 0.42 * (i + 1)) / m; c.noshadow = i < m - 1; c.spin = top && !last ? ((i * 53) % 7) * 0.012 - 0.04 : 0; }
  }
  coin(k, n, x, z) {
    const c = this.coins[k]; if (!c) return; if (c.tx === undefined) { c.x = x; c.z = z; } c.tx = x; c.tz = z; if (c.n === n) return; c.n = n; const day = k[0] === 'd', cv = this.cc ||= document.createElement('canvas'); cv.width = cv.height = 160; const g = cv.getContext('2d'); g.clearRect(0, 0, 160, 160); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (day) { const up = String(n).endsWith('*'); F.sunCoin(g, 80, 80, 78, up ? String(n).slice(0, -1) : n); if (up) { g.beginPath(); g.arc(80, 80, 74, 0, 7); g.lineWidth = 7; g.strokeStyle = '#ffdf70'; g.stroke(); } } else { const r = g.createRadialGradient(64, 56, 6, 80, 80, 72); r.addColorStop(0, '#ff9d88'); r.addColorStop(0.45, '#c22a22'); r.addColorStop(1, '#4c0a0c'); g.beginPath(); g.arc(80, 80, 70, 0, 7); g.fillStyle = r; g.fill(); g.lineWidth = 7; g.strokeStyle = '#f0c25a'; g.stroke(); g.font = '700 74px Cardo'; g.lineWidth = 8; g.strokeStyle = 'rgba(50,0,0,.7)'; g.strokeText(n, 80, 84); g.fillStyle = '#fff'; g.fillText(n, 80, 84); }
    this.st.retex(c.tex, cv);
  }

  /* -------------------------------------------------- moving cards */
  async fly(e, { dur = 0.45, arc = 0, to = null, ease = E.io, turn = 0, tilt = 0, scale = 0, layer = 3, held, stay } = {}) {
    if (!e) return; const k = e.k, a = { ...k }, tok = ++e.tok; e.busy = 1; e.pin = null; if (held !== undefined) k.held = held; k.layer = layer;
    await this.tween(dur, (v, raw) => {
      if (e.tok !== tok) return; const h = to ? (typeof to === 'function' ? to() : to) : e.home ? this.pose(e) : a; for (const f of PF) k[f] = lerp(a[f] || 0, h[f] ?? (f === 'yaw' ? 0 : a[f]), v); const b = E.hop(raw); k.y += b * arc; k.flip += turn * 2 * PI * v; k.tilt += b * tilt; k.s *= 1 + b * scale; k.bend = b * 0.12;
    }, ease);
    if (e.tok === tok) { k.bend = 0; if (!stay) e.busy = 0; else if (typeof to === 'function') e.pin = to; }
  }
  /** A place on the screen for words, whatever the camera does. */
  low3(y) { return () => { const s = this.show(0.1, 0.5, y); return [s.x, s.y, s.z]; }; }
  pos(e, y = 0) { return e ? [e.k.x, e.k.y + y, e.k.z] : [0, 0, 0]; }
  of(r) { if (!r) return null; if (r.u !== undefined) return this.E.get(r.u); if (r.h !== undefined) return this.E.get('h' + r.h); if (r.m) return this.s && this.s.mon ? this.E.get(this.s.mon.u) : null; if (r.w !== undefined) { const w = this.s.p[r.w].weapon; return w && this.E.get(w.u); } return null; }
  pulse(e, f, v, dur = 0.4) { if (!e) return; const k = e.k; return this.tween(dur, (_, t) => { k[f] = v * (1 - t); }, E.lin); }
  sheen(e, dur = 0.7) { if (!e) return; return this.tween(dur, (_, t) => { e.k.sheen = t < 1 ? 0.02 + t * 0.96 : 0; }, E.lin); }
  jolt(e, dx, dz, dur = 0.3, up = 0) { if (!e || e.busy) return; const k = e.k, tok = ++e.tok; e.busy = 1; const x = k.x, y = k.y, z = k.z; return this.tween(dur, (_, t) => { if (e.tok !== tok) return; const d = Math.exp(-t * 4) * Math.sin(t * 13); k.x = x + dx * d; k.z = z + dz * d; k.tilt = d * 0.05 * Math.sign(dx || 1); const h = Math.sin(t * PI) * (1 - t) * 1.6; k.pitch = up * h; k.y = y + up * h * 46; }, E.lin).then(() => { if (e.tok === tok) { e.busy = 0; k.tilt = 0; } }); }

  /* -------------------------------------------------- words over the table */
  float(pos, text, cls = '', dur = 1.3) {
    const el = document.createElement('div'); el.className = 'fl'; const i = document.createElement('b'); i.className = cls; i.textContent = text; i.style.animationDuration = dur / Math.max(0.6, this.speed * (this.fast ? 3 : 1)) + 's'; el.append(i); this.lab.append(el); const f = { el, pos }; (this.floats ||= []).push(f);
    this.wait(dur).then(() => { el.remove(); this.floats.splice(this.floats.indexOf(f), 1); }); return el;
  }
  banner(title, sub = '', cls = '', dur = 1.5) { const el = document.createElement('div'); el.className = 'bn ' + cls; const a = document.createElement('h2'), b = document.createElement('p'); a.textContent = title; b.textContent = sub; el.append(a, b); el.style.animationDuration = dur / (this.speed * (this.fast ? 3 : 1)) + 's'; for (const x of this.lab.querySelectorAll('.bn')) x.remove(); this.lab.append(el); this.wait(dur).then(() => el.remove()); }

  /* -------------------------------------------------- sparks */
  burst(p, n, o = {}) { const { c = [1, 0.7, 0.3], sp = 120, up = 60, size = 5, life = 0.7, k = 0, g = 160, drag = 0.95, grow = 0, top = false, turb = 0, spread = 6, flat = 1, st = 1, a = 1 } = o; this.st.emit(n, () => { const th = R(6.283), v = sp * (0.25 + R()); return { p: [p[0] + RS(spread), p[1] + 2, p[2] + RS(spread)], v: [Math.cos(th) * v, up * R(0.2, 1.3), Math.sin(th) * v * flat], g, drag, size: size * R(0.5, 1.4), grow, c: c.map((x) => x * R(0.75, 1.15)), life: life * R(0.6, 1.3), k, top, turb, spin: RS(5), st, a }; }); }
  rise(p, n, c, o = {}) { const { w = 34, h = 46, size = 4.5, life = 1.1, v = 60, top = false, k = 0 } = o; this.st.emit(n, () => ({ p: [p[0] + RS(w), p[1] + 2, p[2] + RS(h)], v: [RS(8), v * R(0.5, 1.5), RS(8)], g: -20, drag: 0.98, size: size * R(0.5, 1.4), c: c.map((x) => x * R(0.8, 1.15)), life: life * R(0.6, 1.3), top, turb: 60, k })); }
  dust(p, n = 16, c = [0.42, 0.33, 0.24], sz = 34) { this.st.emit(n, () => { const th = R(6.283), v = R(50, 150); return { p: [p[0] + Math.cos(th) * 30, 3, p[2] + Math.sin(th) * 38], v: [Math.cos(th) * v, R(6, 26), Math.sin(th) * v], drag: 0.92, size: sz * R(0.5, 1.2), grow: 30, c, a: 0.42, life: R(0.6, 1.2), k: 1, spin: RS(1) }; }); }
  fx(...a) { return this.st.addFx(...a); }
  /** Something thrown from a to b; resolves when it lands. */
  async shoot(a, b, { c = [1, 0.8, 0.4], c2 = [1, 1, 1], dur = 0.35, arc = 40, arrow = false, stick = 0, size = 40, n = 3 } = {}) {
    const at = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + Math.sin(t * PI) * arc, lerp(a[2], b[2], t)], m = this.solid(arrow ? { m: 'arrow', p: a, s: 0.95, glow: c.map((x) => x * 0.35) } : { m: 'orb', p: a, s: size / 72, glow: c, heat: 0.8 });
    await this.tween(dur, (_, t) => {
      const p = at(t), q = at(Math.min(1, t + 0.02)), o = at(Math.max(0, t - 0.02)), d = q.map((v, i) => v - o[i]); m.p = p; if (arrow) m.r = [-Math.atan2(d[1], Math.hypot(d[0], d[2])), Math.atan2(d[0], d[2]), t * 5]; else m.r = [t * 6, t * 9, 0];
      this.st.emit(1, () => ({ p, v: [0, 0, 0], size: arrow ? size * 0.5 : size * 0.9, c, a: arrow ? 0.4 : 0.32, life: 0.14, top: true })); this.st.emit(n, () => ({ p: p.map((v) => v + RS(4)), v: [RS(20), RS(20), RS(20)], size: R(3, 8), c: c2.map((x) => x * 0.9), life: R(0.2, 0.5), top: true }));
    }, E.in); if (arrow && stick) this.fade(m, 0.3, 0.45); else this.unsolid(m);
  }

  /* -------------------------------------------------- the queue */
  play(evs) { this.q.push(...evs); if (!this.running) this.pump(); }
  async pump() {
    this.running = true; this.o.onbusy && this.o.onbusy(true);
    while (this.q.length && !this.dead) {
      while ((this.insp || UPRIGHT.matches) && !this.dead) await this.wait(0.08);
      const e = this.q.shift(); this.nx = this.q[0]; this.cur = e; let done = false; const ap = () => { if (!done) { done = true; this.apply(e.s); } };
      if (this.o.onbefore) await this.o.onbefore(e);
      try { if (this['on_' + e.t]) await this['on_' + e.t](e, ap); } catch (x) { console.error(e.t, x); }
      ap(); this.o.onevent && this.o.onevent(e); if (this.o.onafter) await this.o.onafter(e, this.q[0]); if (this.camOn && !e.s.over && !(this.q[0] && KEEP.has(this.q[0].t))) this.home();
    }
    this.running = false; this.fast = false; this.o.onbusy && this.o.onbusy(false);
  }
  nm(p) { return p === this.me ? T('You') : this.o.names[p]; }
  next(...t) { return this.nx && t.includes(this.nx.t); }

  /* ================================================== the start */
  async on_roll(e, ap) {
    ap(); const D = [e.a, e.b], tag = (p) => T('{name}: {n}', { name: this.nm(p), n: D[p] }); this.look('roll', 0.8); this.camOn = 1; await this.wait(0.35); sfx('dice'); this.dice = [0, 1].map((p) => ({ n: D[p], x: 0, y: 0, z: 0, s: 30, ang: 20, c: p === this.me ? [0.2, 0.32, 0.6] : [0.6, 0.14, 0.1] }));
    await this.tween(1.25, (v, t) => { for (const p of [0, 1]) { const d = this.dice[p], s = this.sd(p); d.x = lerp(s * 330, s * -52, v); d.z = lerp(s * 120, s * 34, v); d.y = 30 + Math.abs(Math.sin(t * PI * 3.5)) * 90 * (1 - t) ** 1.4; d.ang = (1 - v) * 16; } }, E.out);
    for (const p of [0, 1]) this.float([this.sd(p) * -58, p === this.me ? 74 : 80, this.sd(p) * 34], tag(p), 'big', 1.7); await this.wait(1.5); await this.tween(0.25, (v) => { for (const d of this.dice) d.s = 30 * (1 - v); }); this.dice = [];
  }
  async on_first(e) { this.order0 = e.p; this.banner(e.p === this.me ? T('You go first') : T('{name} goes first', { name: this.nm(e.p) }), '', '', 1.3); await this.wait(0.9); }
  async on_table(e, ap) {
    const L = e.s.loc && BY_ID[e.s.loc]; ap(); if (!L) return; const c = this.E.get('loc'); c.k.back = this.wildT; Object.assign(c.k, this.show(0.2, 0.5, -0.3), { flip: PI }); c.busy = 1; this.setBg(e.s.loc.replace('loc-', '')); this.look('place', 1.1); this.camOn = 1; this.banner(L.name, '', '', 2.2); sfx('mist'); await this.wait(2.3); this.look([T4, 24, 0.06, [0.36, 0.05, 0.03], 40, 0.3], 1.4);
    this.skin(c, L.id, false); sfx('flip'); await this.fly(c, { dur: 0.7, to: () => this.show(0.6), held: 1, layer: 60, stay: 1 }); this.sheen(c); this.banner(L.name, T('This Location counts for both players'), 'low', 2); await this.wait(1.5); this.home(1.2); this.apply(e.s); await this.fly(c, { dur: 0.5, held: 0, arc: 20 }); this.slam(c, 0.5, COL.N);
  }
  async on_draw(e, ap) { sfx('card'); ap(); const c = this.E.get(e.u); if (!c) return; Object.assign(c.k, this.spot(e.p, 'deck', { y: 16, flip: PI })); this.fly(c, { dur: 0.5, arc: 70, held: 0, layer: 4 }); await this.wait(this.next('draw') ? 0.13 : 0.3); }
  async on_mull(e, ap) { for (const u of e.us) { const c = this.E.get(u); if (c) { c.limbo = 1; this.fly(c, { dur: 0.4, to: this.spot(e.p, 'deck', { y: 6, flip: PI }), held: 0, arc: 30 }).then(() => this.kill(u)); sfx('card'); await this.wait(0.08); } } await this.wait(0.35); for (const u of e.us) { const c = this.E.get(u); if (c) c.limbo = 0; } ap(); }
  async on_tired(e) { const p = this.spot(e.p, 'deck'); this.float([p.x, 20, p.z], T('Deck empty'), 'bad'); this.burst([p.x, 2, p.z], 20, { c: [0.5, 0.4, 0.7], g: 0 }); sfx('no'); await this.wait(0.5); }

  /* ================================================== dawn, dusk and night */
  hourTo(x) { let t = Math.floor(this.todT) + x; while (t < this.todT - 1e-6) t += 1; this.todT = t; }
  async on_dawn(e, ap) {
    const first = this.lastRound !== e.s.round; this.lastRound = e.s.round; this.hourTo(first ? 0.02 : 0.3); this.st.fogBoost = 0; const st = this.st, mine = e.p === this.me; sfx('dawn');
    if (first) { this.look('dawn', 0.8); this.camOn = 1; this.wait(1.1).then(() => { if (this.view === 'dawn') this.home(1.1); }); this.fx(13, [120, 130, -330], 760, { dur: 2.2, c: [1, 0.72, 0.4], over: 1 }); st.emit(50, () => ({ p: [RS(380), R(2, 60), RS(280)], v: [RS(10), R(4, 26), RS(10)], g: -4, size: R(2, 5), c: [1, 0.78, 0.4], life: R(1.4, 3), turb: 30 })); }
    this.banner(T('Dawn'), mine ? T('Your day {n}', { n: e.day }) : T("{name}'s day {n}", { name: this.nm(e.p), n: e.day }), mine ? '' : 'foe', first ? 1.7 : 1.2); await this.wait(first ? 1.25 : 0.45); ap(); if (!first) this.home();
    const [x, z] = F.dayPos(e.day); this.fx(1, [x, 8, z + Z * this.sd(e.p)], 70, { dur: 0.8, c: [1, 0.8, 0.35], orient: 'flat' }); this.fx(0, [x, 6, z + Z * this.sd(e.p)], 60, { dur: 0.6, c: [1, 0.8, 0.35], orient: 'flat' }); sfx('coin'); await this.wait(first ? 0.6 : 0.4);
  }
  async on_ready(e, ap) { const was = [...this.E.values()].filter((c) => c.grey && c.home && Math.abs(c.home.z - A * this.sd(e.p)) < 1); ap(); if (was.length) { sfx('flip'); was.forEach((c) => this.sheen(c, 0.6)); await this.wait(0.3); } }
  async on_day(e, ap) { ap(); this.hourTo(this.firstSeat(e.s) === e.p ? 0.2 : 0.38); if (e.p === this.me) sfx('turn'); await this.wait(0.1); }
  firstSeat(s) { return this.order0 ?? s.cur; }
  async on_dusk(e, ap) { ap(); this.hourTo(this.firstSeat(e.s) === e.p ? 0.28 : 0.5); sfx('dusk'); if (this.firstSeat(e.s) !== e.p) this.st.emit(26, () => ({ p: [RS(360), R(4, 50), RS(270)], v: [RS(14), R(-3, 10), RS(14)], size: R(2, 4), c: [1, 0.5, 0.25], life: R(1, 2.4), turb: 40 })); await this.wait(0.4); }
  async on_night(e, ap) {
    ap(); const st = this.st; this.hourTo(0.75); sfx('night'); this.banner(T('Night'), T('The Wilds come to the table'), 'night', 2); this.look('night', 1); this.camOn = 1; this.tween(1.3, (v) => { st.fogBoost = v * 0.5; }, E.io); st.wellB = [1, 1];
    st.emit(36, () => ({ p: [RS(360), R(4, 40), RS(270)], v: [RS(12), R(-4, 14), RS(12)], size: R(2, 5), c: [0.7, 1, 0.45], life: R(1.5, 4), turb: 60 })); await this.wait(1.7);
  }
  async on_quiet() { this.float([0, 30, 0], T('The Wilds are quiet'), 'big', 1.4); await this.wait(1); this.endNight(); }
  endNight(d = 0.8) { const st = this.st, b = st.fogBoost; this.tween(d, (v) => { st.fogBoost = lerp(b, 0, v); }, E.io); this.camOn = 1; }
  async on_monster(e, ap) {
    const st = this.st, w = this.E.get('wild'), c = this.ent(e.u, 'm'), M = BY_ID[e.id]; c.fresh = 0; c.limbo = 1; this.look([[-150, 150, -90, 90], 34, -0.08, [0.2, 0.2, 0.05], 36, 0.1], 1); this.camOn = 1; this.skin(c, e.id, false); if (w) Object.assign(c.k, w.k); c.k.back = this.wildT; ap(); c.home = null; this.skin(c, e.id, false);
    for (const x of [-26, 26]) this.fx(9, [x * 0.5, 46, 6], 34, { dur: 1.1, c: [1, 0.25, 0.1], over: 1 }); this.fx(8, [0, 14, 0], 330, { dur: 1.9, c: [0.36, 0.46, 0.6], orient: 'flat', over: 0 }); sfx('growl');
    this.fly(c, { dur: 0.9, to: () => ({ ...this.show(0.52, 0.5, 0.42), y: this.show(0.52, 0.5, 0.42).y }), held: 1, layer: 60, stay: 1 }); await this.wait(0.55); st.shake = 9; this.banner(M.name, T('Monster, tier {n}', { n: 'I'.repeat(M.tier) }), 'night low', 1.9); this.sheen(c, 0.9); await this.wait(1.45);
    this.apply(e.s); await this.fly(c, { dur: 0.42, held: 0, ease: E.in }); this.slam(c, 0.7 + M.tier * 0.35, [0.55, 0.75, 1]); await this.wait(0.35);
  }
  async on_d20(e) {
    const st = this.st; this.look([[-170, 230, -110, 110], 46, 0.06, [0.05, 0.16, 0.03], 32], 0.7); this.camOn = 1; sfx('dice'); const d = { n: e.n, x: 0, y: 0, z: 0, s: 34, ang: 22, c: [0.36, 0.09, 0.12], hot: 0 }; this.dice = [d];
    await this.tween(1.15, (v, t) => { d.x = lerp(-380, 82, v); d.z = lerp(90, 14, v); d.y = 34 + Math.abs(Math.sin(t * PI * 3.5)) * 100 * (1 - t) ** 1.4; d.ang = (1 - v) * 20; }, E.out);
    const p = [82, 60, 14]; if (e.n === 20) { d.hot = 1; this.fx(12, p, 260, { dur: 0.8, c: [1, 0.35, 0.1], over: 1 }); st.shake = 12; st.flash = 0.25; sfx('call'); this.float([82, 84, 0], T('20! Double damage'), 'bad big', 1.7); } else if (e.n === 1) { sfx('yes'); this.float([82, 84, 0], T('1. It misses!'), 'good big', 1.7); } else this.float([82, 84, 0], T('Rolled {n}', { n: e.n }), '', 1.1);
    await this.wait(e.n === 1 || e.n === 20 ? 1.1 : 0.55); this.tween(0.3, (v) => { d.s = 34 * (1 - v); }).then(() => { if (this.dice[0] === d) this.dice = []; }); if (e.n === 1) { this.endNight(); await this.wait(0.4); }
  }
  async on_mstrike(e) {
    const m = this.of({ m: 1 }), t = this.of(e.r); if (!m || !t) return; const how = NIGHT[e.id], c = m.k, x0 = c.x, z0 = c.z, B = this.pos(t, 8), dz = Math.sign(B[2] - z0) || 1, tok = ++m.tok; m.busy = 1; c.layer = 3; sfx('growl'); this.focus([x0, 0, z0], B, { el: 38, t: 0.45 });
    await this.tween(0.36, (v) => { c.y = 1 + 46 * v; c.z = z0 - dz * 16 * v; c.s = 1.12 * (1 + 0.12 * v); c.pitch = dz * -0.18 * v; }, E.out);
    if (how === 'bolt' || how === 'hex' || how === 'breath') {
      const col = how === 'bolt' ? [0.45, 0.75, 1] : how === 'hex' ? [0.5, 1, 0.3] : [0.55, 0.95, 0.35];
      if (how === 'breath') { sfx('fire'); const n = this.s.p[e.p].b.length; for (let i = 0; i < 46; i++) { const tx = RS(40 + n * 40); this.st.emit(1, () => ({ p: [x0, 44, z0 + dz * 30], v: [tx * R(1.2, 2), RS(20) - 20, dz * R(120, 260)], size: R(16, 40), grow: 40, c: [0.4, 0.75, 0.25], a: 0.5, life: R(0.5, 0.9), k: 1 })); if (i % 5 === 0) await this.wait(0.02); } } else { sfx(how === 'bolt' ? 'holy' : 'mist'); this.fx(9, [x0, 50, z0], 120, { dur: 0.5, c: col, over: 1 }); }
      await this.shoot([x0, 50, z0 + dz * 20], B, { c: col, c2: col, dur: 0.3, size: 60, n: 6 });
    } else {
      if (how === 'dive') sfx('wings'); if (how === 'splash') sfx('splash'); await this.tween(0.17, (v) => { c.x = lerp(x0, B[0], v * 0.82); c.z = lerp(z0 - dz * 16, B[2], v * 0.7); c.y = 47 - 30 * v; c.pitch = dz * lerp(-0.18, 0.2, v); }, E.in);
    }
    const col = { claw: [1, 0.3, 0.15], slash: [0.7, 0.85, 1], smash: [1, 0.7, 0.4], web: [0.85, 0.9, 0.95], splash: [0.45, 0.75, 1], dive: [1, 0.35, 0.3] }[how] || [0.6, 1, 0.4];
    const arm = { claw: 'claw', smash: 'club', slash: 'sword' }[how]; if (arm) { await this.weapon(arm, B, dz, col, 1.35); }
    if (how === 'claw') { this.fx(7, B, 150, { dur: 0.55, c: col, over: 1, rot: 0.2 }); sfx('claw'); } else if (how === 'slash' || how === 'dive') { this.fx(5, B, 170, { dur: 0.45, c: col, over: 1, rot: RS(0.5) }); sfx('steel'); } else if (how === 'web') { this.fx(14, B, 150, { dur: 1.4, c: col, over: 1, orient: 'flat' }); sfx('claw'); } else if (how === 'splash') this.burst(B, 60, { c: [0.5, 0.75, 1], up: 200, g: 420, size: 6 }); else this.fx(12, B, 200, { dur: 0.5, c: col, over: 1 });
    this.impact(B, 1 + BY_ID[e.id].tier * 0.35 * e.mult, col); this.jolt(t, RS(6), dz * 18, 0.4, 0.4); this.wait(0.16).then(() => { if (m.tok === tok) this.fly(m, { dur: 0.4 }); }); this.endNight(1.3);
  }

  /* ================================================== cards */
  slam(e, k = 1, c = COL.N) { const p = this.pos(e); sfx('slam', Math.min(1.3, 0.55 + k * 0.4)); this.st.shake = Math.max(this.st.shake, 4 + k * 6); this.fx(0, [p[0], 3, p[2]], 150 + k * 60, { dur: 0.55, orient: 'flat', c, c2: c.map((x) => x * 0.5), over: -1 }); this.dust(p, 10 + k * 8); this.st.chunks(p, k > 0.45 ? 3 + k * 7 : 2, { s: 3 + k * 2, v: 80 + k * 60, up: 110 + k * 70 }); this.pulse(e, 'flash', 0.5, 0.35); }
  /** A played card comes forward so that both players can read it. */
  async on_invoke(e, ap) {
    const c = this.E.get(e.u), mine = e.p === this.me, d = BY_ID[e.id]; if (!c) return; c.limbo = 1; if (!mine) this.skin(c, e.id, false); c.home = null; ap(); sfx('lift'); this.src = e.p;
    await this.fly(c, { dur: mine ? 0.32 : 0.5, to: () => this.show(mine ? 0.5 : 0.62), held: 1, layer: 60, stay: 1 }); const p = this.pos(c); this.fx(9, p, 300, { dur: 0.5, c: COL[d.fac], over: 1, a: 0.6 }); this.sheen(c, 0.6); if (d.cost >= 7) { sfx('sigil'); this.st.shake = 5; } await this.wait(mine ? 0.22 : 0.95);
  }
  async on_arrive(e, ap) {
    const had = this.E.get(e.u), d = BY_ID[e.id], col = COL[d.fac]; ap(); const c = this.E.get(e.u), k = c.k, b = this.pose(c), big = d.cost >= 7 ? 1.8 : d.cost >= 4 ? 1.2 : 0.8;
    if (!had || e.from === 'token') { Object.assign(k, b, { s: 0.02, y: 1 }); c.busy = 1; this.fx(8, [b.x, 10, b.z], 120, { dur: 0.7, c: [0.5, 0.42, 0.34], orient: 'cam' }); sfx('lift'); await this.tween(0.34, (v) => { k.x = this.pose(c).x; k.z = b.z; k.s = 1.14 * v; k.y = 1 + 30 * Math.sin(v * PI) * 0.6; k.spin = (1 - v) * 2; }, E.back); c.busy = 0; this.slam(c, 0.3, col); await this.wait(this.next('arrive') ? 0.02 : 0.15); return; }
    this.fx(2, [b.x, 2.2, b.z], 190 + big * 50, { dur: 1.35, orient: 'flat', c: col, c2: [1, 0.95, 0.7], over: -1 }); sfx('sigil'); this.skin(c, e.id, false);
    c.trail = col.map((x) => x * 0.6); await this.fly(c, { dur: 0.36, held: 0, ease: E.in, tilt: 0.12 }); c.trail = null; this.apply(e.s); this.slam(c, big, col); this.st.kick = Math.max(this.st.kick, 0.3 * big); if (big > 1) { if (!this.fast) this.hold = 0.05; this.st.ab = 0.35 * big; this.fx(18, [b.x, 1.4, b.z], 190 + big * 90, { dur: 3, orient: 'flat', c: col, c2: [0.14, 0.06, 0.02], over: -1 }); } if (d.fac === 'R') { this.st.emit(10 * big, () => ({ p: [b.x + RS(36), 6, b.z + RS(46)], v: [RS(16), R(14, 50), RS(16)], size: R(18, 40), grow: 24, c: [0.13, 0.1, 0.1], a: 0.4, life: R(0.8, 1.7), k: 1 })); } else if (d.fac === 'H') this.fx(13, [b.x, 40, b.z], 300 + big * 90, { dur: 1.1, c: [1, 0.8, 0.45], over: 1, a: 0.8 }); this.rise([b.x, 2, b.z], 16 + big * 14, col); if (d.cost >= 7) { this.fx(6, [b.x, 120, b.z], [190, 280], { dur: 1, orient: 'up', c: col, c2: [1, 0.6, 0.3], over: 1 }); this.st.ripple([b.x, 2, b.z], 1); this.fx(0, [b.x, 3, b.z], 480, { dur: 0.8, orient: 'flat', c: col, over: -1 }); }
    if (e.from === 'mist') this.fx(8, [b.x, 8, b.z], 220, { dur: 1.2, c: [0.7, 0.8, 0.9], orient: 'flat' }); await this.wait(0.3);
  }
  async on_equip(e, ap) { let c = this.E.get(e.u); if (c) { c.limbo = 1; } ap(); c = this.E.get(e.u); this.skin(c, e.id, false); await this.fly(c, { dur: 0.38, held: 0, ease: E.in }); this.apply(e.s); const p = this.pos(c); this.slam(c, 0.7, COL[BY_ID[e.id].fac]); sfx(BY_ID[e.id].kind === 'weapon' ? 'steel' : 'sigil'); this.sheen(c, 0.8); this.burst(p, 26, { c: [1, 0.8, 0.4], up: 120, g: 300, size: 3.5 }); if (e.id === 'sunstone' || e.id === 'aurel') { this.fx(13, [p[0], 40, p[2]], 420, { dur: 1.6, c: [1, 0.75, 0.3], over: 1 }); sfx('holy'); this.gem(p); await this.wait(0.7); } await this.wait(0.35); }
  async on_cast(e, ap) {
    const c = this.E.get(e.u), S = SPELL[e.id] || ['motes', [0.8, 0.7, 1], [1, 1, 1]], [how, c1, c2] = S; ap(); this.ctx = { id: e.id, p: e.p, how, c1, c2 }; if (!c) return; const k = c.k, p = this.pos(c); c.limbo = 1; k.burn = c1; this.fx(2, p, 140, { dur: 1, c: c1, c2, over: 1, a: 0.7 });
    if (this.next('aim', 'fizzle')) await this.wait(0.12);
    await this.tween(0.55, (_, t) => { k.diss = t; k.flash = 0.25 * (1 - t); if (Math.random() < 0.8) this.st.emit(3, () => ({ p: [p[0] + RS(36), p[1] + RS(30), p[2] + RS(16)], v: [RS(40), R(20, 90), RS(40)], size: R(3, 8), c: c1, life: R(0.3, 0.8), top: true })); }, E.lin); this.kill(e.u); if (this.next('aim')) return; await this.spell(how, e, c1, c2);
  }
  row(p) { return (this.s ? this.s.p[p].b : []).map((a) => this.E.get(a.u)).filter(Boolean); }
  /** Spells that sweep the table. */
  async spell(how, e, c1, c2) {
    const st = this.st, foe = -this.sd(e.p), rowE = this.row(1 - e.p), rowO = this.row(e.p), m = this.of({ m: 1 });
    if (how === 'wave') {
      sfx('fire'); const all = [...rowE, ...(m ? [m] : [])]; st.shake = 7; for (let i = 0; i < 9; i++) { const x = (i - 4) * 62 * this.sd(e.p); this.fx(3, [x, 34, foe * A + 14], [110, 130], { dur: 1.15, orient: 'up', c: c1, c2, delay: i * 0.045, over: 1 }); }
      if (m) this.fx(3, [0, 34, 14], [130, 140], { dur: 1.1, orient: 'up', c: c1, c2, delay: 0.1, over: 1 }); this.tween(0.8, () => st.emit(5, () => ({ p: [RS(250), 4, foe * A + RS(40)], v: [RS(30), R(60, 200), RS(30)], size: R(3, 9), c: c1, life: R(0.5, 1.1), turb: 120, top: true })), E.lin); await this.wait(0.5); all.forEach((x) => { x.k.burn = c1; });
    } else if (how === 'dawn') {
      sfx('holy'); this.fx(13, [0, 190, -260], 1300, { dur: 2, c: [1, 0.85, 0.5], over: 1 }); this.tween(1.5, (_, t) => { st.flash = Math.sin(t * PI) * 0.3; }, E.lin); this.look('dawn', 0.7); this.camOn = 1; for (const x of [...rowE, ...(m ? [m] : [])]) { const p = this.pos(x); this.fx(6, [p[0], 130, p[2]], [130, 300], { dur: 1.2, orient: 'up', c: c1, c2, delay: R(0.25), over: 1 }); } await this.wait(0.8); sfx('fire');
    } else if (how === 'rain' || how === 'wave2') { sfx(how === 'rain' ? 'holy' : 'fire'); for (const x of [...rowO, this.of({ h: e.p })]) { const p = this.pos(x); this.fx(1, [p[0], 6, p[2]], 170, { dur: 1, orient: 'flat', c: c1, over: -1 }); st.emit(16, () => ({ p: [p[0] + RS(32), R(60, 150), p[2] + RS(40)], v: [0, -90, 0], size: R(2.5, 6), c: Math.random() < 0.6 ? c1 : c2, life: R(0.5, 1.1), turb: 40, top: true })); } await this.wait(0.55); } else if (how === 'wall') { sfx('shield'); for (const x of rowO) { const p = this.pos(x); this.fx(11, [p[0], 22, p[2]], 150, { dur: 1.3, c: c1, over: 1 }); await this.wait(0.06); } await this.wait(0.3); } else if (how === 'fog') {
      sfx('mist'); this.tween(2.2, (_, t) => { st.fogBoost = Math.sin(t * PI) * 1.1; }, E.lin); for (let i = 0; i < 6; i++) this.fx(8, [(i - 2.5) * 95, 20, this.sd(e.p) * A], 220, { dur: 1.7, c: e.id === 'mist' ? [0.72, 0.8, 0.88] : [0.3, 0.26, 0.4], orient: 'flat', delay: i * 0.06 }); await this.wait(0.8);
    } else if (how === 'drums') { for (let i = 0; i < 3; i++) { sfx('slam', 1); st.shake = 9; this.fx(0, [0, 3, this.sd(e.p) * A], 300 + i * 160, { dur: 0.5, orient: 'flat', c: c1, over: -1 }); await this.wait(0.2); } } else if (how === 'shard') { const p = this.pos(this.of({ h: e.p })); sfx('steel'); await this.gem(p, 0.8, 1.2); this.st.chunks([p[0], 60, p[2]], 22, { m: 'gem', s: 0.22, v: 200, up: 200, glow: [0.9, 0.5, 0.1] }); this.fx(12, [p[0], 40, p[2]], 320, { dur: 0.9, c: c1, over: 1 }); this.fx(2, [p[0], 4, p[2]], 260, { dur: 1.4, orient: 'flat', c: c1, c2, over: 0 }); this.burst([p[0], 30, p[2]], 60, { c: c1, up: 140, sp: 200, size: 5 }); await this.wait(0.4); } else {
      const p = this.pos(this.of({ h: e.p })), g = this.show(0.3); sfx(how === 'coins' ? 'coin' : 'heal'); st.emit(how === 'coins' ? 70 : 46, () => ({ p: [g.x + RS(40), g.y + RS(20), g.z + RS(20)], v: [(p[0] - g.x) * R(0.7, 1.6) + RS(60), R(-60, 60), (p[2] - g.z) * R(0.7, 1.6)], g: how === 'coins' ? 260 : 60, size: R(3, 7), c: Math.random() < 0.6 ? c1 : c2, life: R(0.6, 1.1), top: true })); await this.wait(0.35);
    }
  }
  async on_aim(e) {
    const t = this.of(e.r), X = this.ctx; if (!t) return; const p = this.pos(t, 4), from = X && !e.u ? (() => { const s = this.show(0.3); return [s.x, s.y, s.z]; })() : this.pos(this.E.get(e.u) || this.of({ h: e.p }), 20);
    this.fx(15, [p[0], 5, p[2]], 130, { dur: 0.6, orient: 'flat', c: e.r.m || (e.r.u && !this.owns(e.p, e.r.u)) ? [1, 0.3, 0.15] : [0.5, 1, 0.55], over: 1 });
    if (e.u !== null && e.u !== undefined) { const c = { hesk: [1, 0.7, 0.4], torchbearer: TY.Fire, 'corwin-healed': TY.Fire, crownguard: [1, 0.6, 0.3], 'mire-ogre': [1, 0.6, 0.3] }[e.id] || [0.5, 1, 0.55]; const fire = c === TY.Fire; if (fire) sfx('fire'); else if (e.id === 'hesk') sfx('bow'); else sfx('lift'); await this.shoot(from, p, { c, c2: c, arrow: e.id === 'hesk', dur: 0.32, size: fire ? 60 : 34, n: fire ? 6 : 3 }); if (fire) this.fx(3, [p[0], 30, p[2] + 12], [110, 120], { dur: 0.8, orient: 'up', c, c2: [0.9, 0.15, 0.02], over: 1 }); return; }
    if (!X) return; const { how, c1, c2 } = X;
    if (how === 'pillar') { sfx('holy'); this.fx(6, [p[0], 130, p[2]], [150, 300], { dur: 1.1, orient: 'up', c: c1, c2, over: 1 }); this.fx(2, [p[0], 4, p[2]], 170, { dur: 1, orient: 'flat', c: c1, c2, over: 0 }); await this.wait(0.35); this.rise(p, 40, c1, { top: true, v: 130 }); } else if (how === 'bolt') { sfx('holy'); this.fx(9, [0, 210, -250], 260, { dur: 0.7, c: c1, over: 1 }); await this.wait(0.22); await this.shoot([0, 210, -250], p, { c: c1, c2, dur: 0.24, arc: 0, size: 90, n: 10 }); this.fx(12, p, 240, { dur: 0.6, c: c1, over: 1 }); this.st.flash = 0.2; sfx('fire'); } else if (how === 'arrows') { for (let i = 0; i < 5; i++) { sfx('bow'); const q = [p[0] + RS(24), p[1], p[2] + RS(30)], o = [this.sd(e.p) * RS(160), 150, this.sd(e.p) * 260]; const s = this.shoot(o, q, { arrow: true, dur: 0.32, arc: 70, c: c1, c2, n: 1 }).then(() => { this.fx(12, q, 80, { dur: 0.3, c: c1, over: 1 }); }); await this.wait(0.07); if (i === 4) await s; } } else if (how === 'splash') { sfx('splash'); await this.shoot(from, p, { c: c1, c2, size: 46 }); this.burst(p, 50, { c: c1, up: 170, g: 380 }); this.fx(6, [p[0], 90, p[2]], [100, 200], { dur: 0.7, orient: 'up', c: c2, c2: c1, over: 1 }); } else if (how === 'smith') { for (let i = 0; i < 3; i++) { await this.weapon('club', [p[0], 0, p[2]], this.sd(e.p) * -1, c1, 0.85); sfx('steel'); this.st.shake = 5; this.fx(12, [p[0] + RS(14), 12, p[2] + RS(20)], 150, { dur: 0.35, c: c1, over: 1 }); this.burst(p, 18, { c: c2, up: 150, g: 360, size: 3.5 }); await this.wait(0.17); } } else { sfx('heal'); await this.shoot(from, p, { c: c1, c2, size: 44 }); this.rise(p, 30, c1); }
  }
  owns(p, u) { return this.s.p[p].b.some((a) => a.u === u); }
  async on_fizzle(e) { const p = this.pos(this.of({ h: e.p })); this.fx(4, [p[0], 40, p[2]], 160, { dur: 1, c: [0.5, 0.5, 0.55], over: 1 }); this.float([p[0], 50, p[2]], T('No target'), '', 1.1); await this.wait(0.5); }
  async on_hide(e, ap) {
    const c = this.E.get(e.u), i = e.p === this.me ? 0 : 1, sp = this.spot(e.p, 'mist'); sfx('mist'); ap(); this.st.wellB[i] = 1.6; this.fx(8, [sp.x, 12, sp.z], 260, { dur: 1.5, c: [0.75, 0.84, 0.92], orient: 'flat' });
    await this.fly(c, { dur: 0.7, arc: 60, held: 0, tilt: 0.2 }); this.fx(8, [sp.x, 12, sp.z], 170, { dur: 1.2, c: [0.85, 0.92, 1], orient: 'cam' }); this.st.emit(14, () => ({ p: [sp.x + RS(30), 6, sp.z + RS(40)], v: [RS(26), R(4, 20), RS(26)], size: R(24, 50), grow: 18, c: [0.7, 0.78, 0.86], a: 0.35, life: R(0.8, 1.8), k: 1 })); if (e.p !== this.me) this.float([sp.x, 30, sp.z], T('Hides a card'), '', 1.3); await this.wait(0.35);
  }
  async on_unmist(e, ap) {
    const c = this.E.get(e.u), i = e.p === this.me ? 0 : 1; if (!c) return; c.limbo = 1; const own = e.p === this.me, see = !e.trap || own; this.st.wellB[i] = 1.5; sfx('mist'); this.fx(8, this.pos(c, 8), 240, { dur: 1.3, c: [0.75, 0.84, 0.92], orient: 'flat' }); c.home = null; ap(); if (see) this.skin(c, e.id, false);
    if (e.trap) { this.float(this.pos(c, 30), T('Goes back to hand'), '', 1.2); await this.wait(0.5); return; }
    await this.fly(c, { dur: 0.6, to: () => this.show(0.56), held: 1, layer: 60, stay: 1 }); sfx('flip'); this.sheen(c); this.banner(e.bluff ? T(own ? 'Your bluff worked' : 'It was a bluff') : T('Out of the Mist'), e.bluff ? T('Nobody called it') : '', 'low' + (e.bluff && !own ? ' foe' : ''), 1.7); if (e.bluff) sfx('yes'); await this.wait(own ? 0.75 : 1.05);
  }
  async on_back(e, ap) { ap(); const c = this.E.get(e.u); if (!c) return; if (e.p !== this.me) c.k.tex = c.k.tex; sfx('card'); await this.fly(c, { dur: 0.42, arc: 40, layer: 5 }); this.apply(e.s); }
  toDis(e) { return this.spot(e.p, 'dis', { y: 8 }); }
  async on_trash(e, ap) { const c = this.E.get(e.u); if (c) { if (e.full) this.float(this.pos(c, 20), T('No room'), 'bad'); c.limbo = 1; sfx('card'); await this.fly(c, { dur: 0.4, to: this.toDis(e), held: 0, arc: 30 }); c.limbo = 0; } ap(); }
  async on_discard(e, ap) { const c = this.E.get(e.u); if (c) { this.skin(c, e.id, false); c.limbo = 1; sfx('card'); await this.fly(c, { dur: 0.4, to: this.toDis(e), held: 0, arc: 60, tilt: 0.3 }); c.limbo = 0; } ap(); }
  async on_level(e, ap) {
    const c = this.E.get(e.u), o = this.E.get(e.on), d = BY_ID[e.id]; if (!c) return; c.limbo = 1; if (e.p !== this.me) this.skin(c, e.id, false); c.home = null; const b = o ? { ...o.k } : null, p = o ? this.pos(o) : [0, 0, 0]; sfx('lift'); await this.fly(c, { dur: 0.35, to: () => this.show(0.5), held: 1, layer: 60, stay: 1 }); await this.wait(e.p === this.me ? 0.15 : 0.8);
    sfx('sigil'); this.fx(2, [p[0], 3, p[2]], 240, { dur: 1.3, orient: 'flat', c: [1, 0.82, 0.35], c2: [1, 1, 0.8], over: -1 }); if (b) await this.fly(c, { dur: 0.32, to: { ...b, spin: b.spin, y: 6 }, held: 0, ease: E.in, stay: 1 });
    ap(); c.busy = 0; this.slam(c, 1.1, [1, 0.8, 0.35]); this.fx(6, [p[0], 120, p[2]], [150, 270], { dur: 1, orient: 'up', c: [1, 0.85, 0.4], c2: [1, 0.55, 0.2], over: 1 }); this.rise(p, 46, [1, 0.82, 0.35], { v: 110 }); this.float([p[0], 40, p[2]], T('Rise'), 'gold big', 1.4); sfx('buff'); this.sheen(c); await this.wait(0.55);
  }

  solid(o) { const m = { r: [0, 0, 0], s: 1, a: 1, top: 1, ...o }; this.st.solids.push(m); return m; }
  unsolid(m) { const i = this.st.solids.indexOf(m); if (i >= 0) this.st.solids.splice(i, 1); }
  fade(m, d = 0.25, wait = 0) { this.wait(wait).then(() => this.tween(d, (v) => { m.a = 1 - v; }, E.lin)).then(() => this.unsolid(m)); }
  /** A blade, an axe, a club or claws strike a place; resolves on the blow. */
  async weapon(kind, B, dz, col, k = 1) {
    const ry0 = dz > 0 ? 0 : PI, glow = col.map((x) => x * (kind === 'claw' ? 0.16 : 0.3)), side = Math.random() < 0.5 ? 1 : -1; let m, tip;
    if (kind === 'claw') { m = this.solid({ m: 'claw', p: [B[0], 60, B[2] - dz * 80], r: [-0.5, ry0, 0], s: 1.15 * k, glow }); await this.tween(0.15, (v) => { m.p = [B[0] + side * lerp(24, 0, v), lerp(62, 16, v), B[2] - dz * lerp(80, 14, v)]; m.r[0] = lerp(-0.7, 0.35, v); }, E.in); this.tween(0.2, (v) => { m.p = [B[0] - side * 20 * v, lerp(16, 34, v), B[2] + dz * 60 * v]; m.r[0] = 0.35 + v * 0.7; }, E.out); this.fade(m, 0.15, 0.1); return; }
    const P = [B[0], kind === 'club' ? 34 : 44, B[2] - dz * 66]; m = this.solid({ m: kind, p: P, r: [0, ry0, 0], s: (kind === 'club' ? 1.05 : 0.95) * k, glow }); const spark = () => { const d = [Math.sin(m.r[1]) * Math.cos(m.r[0]), -Math.sin(m.r[0]), Math.cos(m.r[1]) * Math.cos(m.r[0])]; tip = d.map((x, i) => m.p[i] + x * 92 * m.s); this.st.emit(3, () => ({ p: tip.map((x) => x + RS(5)), v: [RS(20), RS(20), RS(20)], size: R(4, 10), c: col, life: R(0.12, 0.3), top: true })); };
    if (kind === 'club' && dz < 0) { await this.tween(0.24, (v) => { m.r[0] = lerp(-2.1, 0.3, v); spark(); }, E.in); this.fade(m, 0.2, 0.18); return; }
    const top = dz < 0 && Math.random() < 0.4; if (top) { await this.tween(0.2, (v) => { m.r = [lerp(-1.9, 0.42, v), ry0 + side * 0.25, side * 1.57 * (kind === 'axe' ? 1 : 1)]; spark(); }, E.in); this.fade(m, 0.2, 0.12); return; }
    await this.tween(0.17, (v) => { m.r = [0.34, ry0 + side * lerp(1.5, 0, v), side * 0.25]; spark(); }, E.in); this.tween(0.16, (v) => { m.r[1] = ry0 - side * 1.4 * v; spark(); }, E.out).then(() => this.fade(m, 0.12));
  }
  /** A shield rises in front of a card. dz: the side the blow comes from. */
  async guardUp(p, dz, d = 0.9, col = [0.35, 0.6, 1]) { const m = this.solid({ m: 'shield', p: [p[0], -40, p[2] + dz * 30], r: [-0.25, dz > 0 ? 0 : PI, 0], s: 0.9, glow: col.map((x) => x * 0.6) }); sfx('shield'); await this.tween(0.22, (v) => { m.p[1] = lerp(-40, 48, v); m.r[1] = (dz > 0 ? 0 : PI) + (1 - v) * 2.4; }, E.back); this.wait(d).then(() => this.tween(0.25, (v) => { m.a = 1 - v; m.p[1] = 48 + v * 20; })).then(() => this.unsolid(m)); return m; }
  async spikes(p) { sfx('trap'); const L = []; for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.28, r = i % 2 ? 1 : 0.72; L.push(this.solid({ m: 'spike', p: [p[0] + Math.cos(a) * 40 * r, -70, p[2] + Math.sin(a) * 52 * r], r: [Math.sin(a) * 0.3, 0, -Math.cos(a) * -0.3], s: R(0.8, 1.15), glow: [0.22, 0.05, 0.02], tint: [0.5, 0.52, 0.6], top: 1 })); } this.st.chunks(p, 12); await this.tween(0.16, (v) => { L.forEach((m, i) => { m.p[1] = lerp(-70, -4 - (i % 3) * 6, v); }); }, E.out); this.wait(0.65).then(() => this.tween(0.3, (v) => { for (const m of L) { m.p[1] -= v * 9; m.a = 1 - v; } })).then(() => L.forEach((m) => this.unsolid(m))); }
  async gem(p, d = 1.4, k = 1) { const m = this.solid({ m: 'gem', p: [p[0], 10, p[2]], s: 0.1, glow: [0.9, 0.5, 0.1] }); await this.tween(d, (_, t) => { const u = Math.sin(Math.min(1, t * 1.2) * PI * 0.5); m.p[1] = 14 + 60 * u; m.r[1] = t * 7; m.s = 1.25 * k * u; m.a = t > 0.8 ? (1 - t) * 5 : 1; if (Math.random() < 0.7) this.st.emit(2, () => ({ p: m.p.map((x) => x + RS(14)), v: [RS(40), R(0, 60), RS(40)], size: R(2, 6), c: [1, 0.75, 0.3], life: R(0.3, 0.8), top: true })); }, E.lin); this.unsolid(m); }

  /* ================================================== fighting */
  impact(p, k = 1, c = TY['']) { const st = this.st; sfx('hit', Math.min(1.4, k)); st.shake = Math.max(st.shake, 6 * k); st.kick = Math.max(st.kick, 0.45 * k); st.ab = Math.max(st.ab, k > 0.8 ? 0.7 * k : 0); if (!this.fast) this.hold = Math.max(this.hold || 0, k > 0.7 ? 0.035 + 0.04 * Math.min(k, 1.6) : 0); if (k > 1.05) this.fx(18, [p[0], 1.4, p[2]], 170 + 60 * k, { dur: 2.2, orient: 'flat', c: c.map((x) => x * 1.1), c2: [0.12, 0.05, 0.02], over: -1 }); this.fx(12, p, 120 + 60 * k, { dur: 0.4, c, over: 1 }); this.fx(0, [p[0], 4, p[2]], 130 + 70 * k, { dur: 0.45, orient: 'flat', c, over: 0 }); this.burst(p, 16 + 16 * k, { c, sp: 150 * k, up: 90, size: 4.5 }); st.chunks(p, 4 + 7 * k, { v: 90 + 60 * k, s: 3.2 + 1.6 * k, up: 130 + 60 * k }); if (k > 1.25) st.ripple(p, Math.min(1.2, k * 0.6)); }
  /** The card stands up and faces its enemy. */
  async on_attack(e) {
    const c = this.E.get(e.u), t = this.of(e.r); if (!c || !t) return; const k = c.k, d = BY_ID[e.id], fly = (d.kw || '').includes('flying'), dz = Math.sign(t.k.z - k.z) || 1; ++c.tok; c.busy = 1; c.pin = null; k.layer = 3; const x = k.x, z = k.z, sp = k.spin; sfx(fly ? 'wings' : 'lift'); this.focus(this.pos(c), this.pos(t), { el: 36, t: 0.45 }); this.fx(15, this.pos(t, 4), 140, { dur: 0.7, orient: 'flat', c: [1, 0.25, 0.12], over: 1 }); this.st.solids.length = 0;
    await this.tween(fly ? 0.42 : 0.32, (v) => { k.y = 1 + (fly ? 100 : 46) * v; k.z = z - dz * 12 * v; k.x = x; k.spin = sp * (1 - v); k.pitch = 0.95 * v; k.s = 1.14 * (1 + 0.05 * v); }, E.out);
  }
  async on_strike(e) {
    const c = this.E.get(e.u), t = this.of(e.r); if (!c || !t) return; const k = c.k, d = BY_ID[c.id], kw = d.kw || '', A0 = this.pos(c), B = this.pos(t, 6), dz = Math.sign(B[2] - A0[2]) || 1, sa = this.s.p.flatMap((q) => q.b).find((a) => a.u === e.u), pw = clamp((sa ? sa.atk : 3) / 5, 0.55, 1.7), tok = c.tok;
    if (kw.includes('ranged')) { sfx('bow'); this.tween(0.24, (_, x) => { if (c.tok === tok) { k.z = A0[2] - dz * Math.sin(x * PI) * 14; k.pitch = 0.95 - 0.3 * Math.sin(x * PI); } }, E.lin); await this.shoot([A0[0], A0[1] + 10, A0[2] + dz * 20], B, { arrow: true, stick: 1, dur: 0.26, arc: 34, c: [1, 0.8, 0.5], c2: [0.85, 0.85, 0.8], n: 2 }); this.impact(B, pw * 0.8, [1, 0.75, 0.45]); } else {
      sfx(kw.includes('flying') ? 'wings' : 'swing'); const beast = d.tribe === 'Beast', arm = beast ? 'claw' : ARM[d.id] || (d.tribe === 'Giant' ? 'club' : 'sword'), col = beast ? [1, 0.42, 0.18] : d.fac === 'H' ? [1, 0.82, 0.45] : [1, 0.45, 0.18];
      c.trail = col.map((x) => x * 0.7); this.wait(0.5).then(() => { c.trail = null; }); await this.tween(0.12, (v) => { if (c.tok === tok) { k.z = A0[2] - dz * 20 * v; k.pitch = 0.95 - dz * 0.12 * v; k.y = A0[1] + 8 * v; } }, E.out); A0[2] -= dz * 20; A0[1] += 8;
      this.tween(0.24, (v) => { if (c.tok !== tok) return; k.x = lerp(A0[0], B[0], v * 0.72); k.z = lerp(A0[2], B[2] - dz * 74, v); k.y = lerp(A0[1], 40, v); k.pitch = 0.95 + dz * -0.18 * v; this.st.emit(1, () => ({ p: [k.x + RS(20), 4, k.z + RS(20)], v: [0, 12, 0], size: 40, c: [0.4, 0.3, 0.2], a: 0.3, life: 0.45, k: 1 })); }, E.in); await this.wait(0.08); await this.weapon(arm, B, dz, col, clamp(0.8 + pw * 0.25, 0.9, 1.25));
      if (beast) { sfx('claw'); this.fx(7, [B[0], 14, B[2]], 120 + pw * 30, { dur: 0.5, orient: 'flat', c: col, over: 1, rot: RS(0.5) }); } else { sfx('steel'); this.fx(5, B, 130 + pw * 40, { dur: 0.36, c: col, over: 1, rot: RS(1) + (dz < 0 ? 0 : PI) }); } this.impact(B, pw);
    }
    this.jolt(t, RS(6), dz * 16 * pw, 0.4, 0.35 * pw); this.wait(0.2).then(() => { if (c.tok === tok) this.fly(c, { dur: 0.42 }); });
  }
  /** An ally on watch hits the enemy that attacked its hero. */
  async on_watch(e) {
    const c = this.E.get(e.u), t = this.E.get(e.on); if (!c || !t) return; const p = this.pos(c), d = BY_ID[e.id], B = this.pos(t, 8), dz = Math.sign(B[2] - p[2]) || 1, beast = d.tribe === 'Beast', far = (d.kw || '').includes('ranged'), col = beast ? [1, 0.42, 0.18] : d.fac === 'H' ? [1, 0.82, 0.45] : [1, 0.45, 0.18], pw = clamp(e.n / 5, 0.55, 1.5);
    this.float(this.pos(c, 40), T('On watch'), 'gold', 1.3); this.fx(2, [p[0], 4, p[2]], 170, { dur: 0.8, orient: 'flat', c: [0.5, 0.75, 1], c2: [1, 1, 0.9], over: 1 }); this.sheen(c, 0.5); sfx(far ? 'bow' : 'swing'); this.jolt(c, 0, dz * 26, 0.4, 0.3); await this.wait(0.16);
    if (far) await this.shoot([p[0], 30, p[2]], B, { arrow: true, stick: 1, dur: 0.24, arc: 30, c: [1, 0.8, 0.5], c2: [0.85, 0.85, 0.8], n: 2 }); else { await this.weapon(beast ? 'claw' : ARM[d.id] || (d.tribe === 'Giant' ? 'club' : 'sword'), B, dz, col, clamp(0.8 + pw * 0.25, 0.9, 1.2)); if (beast) { sfx('claw'); this.fx(7, [B[0], 14, B[2]], 150, { dur: 0.5, orient: 'flat', c: col, over: 1, rot: 0.2 }); } else { sfx('steel'); this.fx(5, B, 160, { dur: 0.36, c: col, over: 1, rot: dz < 0 ? 0 : PI }); } } this.impact(B, pw);
  }
  /** The monster turns to whoever made noise. */
  async on_hunt(e) { const m = this.of({ m: 1 }); if (!m || !e.loud) return; sfx('growl'); this.float(this.pos(m, 46), T('It follows the noise'), 'bad big', 1.5); this.pulse(m, 'flash', 0.6, 0.5); for (const p of e.ps) { const h = this.E.get('h' + p); if (h) this.fx(15, this.pos(h, 5), 210, { dur: 0.9, orient: 'flat', c: [1, 0.25, 0.12], over: 1 }); } await this.wait(0.7); }
  async on_swing(e, ap) {
    const w = this.E.get(e.u), t = this.of(e.r); if (!w || !t) return ap(); const h = this.pos(this.of({ h: e.p })), B = this.pos(t, 8), dz = Math.sign(B[2] - h[2]) || 1, arm = e.id === 'battleaxe' ? 'axe' : 'sword', col = arm === 'axe' ? [1, 0.8, 0.45] : [1, 0.45, 0.2]; this.focus(h, B, { el: 38, t: 0.45 }); sfx('lift'); this.sheen(w); this.pulse(w, 'flash', 0.5, 0.4);
    const m = this.solid({ m: arm, p: [w.k.x, 6, w.k.z], r: [-1.57, 0, 0], s: 0.9, glow: col.map((x) => x * 0.5) }); await this.tween(0.36, (v) => { m.p = [lerp(w.k.x, h[0], v), 10 + 60 * v, h[2]]; m.r = [-1.57 - v * 0.3, v * 6.28, 0]; }, E.out); await this.tween(0.2, (v) => { m.p = [lerp(h[0], B[0], v), lerp(70, 50, v), lerp(h[2], B[2] - dz * 80, v)]; m.r[0] = lerp(-1.87, -1.4, v); }, E.in); this.unsolid(m); sfx('swing');
    await this.weapon(arm, B, dz, col, 1.2); sfx('steel'); this.fx(5, B, 190, { dur: 0.4, c: col, over: 1, rot: dz < 0 ? 0 : PI }); this.impact(B, 1.1); this.jolt(t, RS(6), dz * 16, 0.4, 0.35); ap();
  }
  async on_trap(e, ap) {
    const c = this.E.get(e.u) || this.ent(e.u), a = this.E.get(e.on), i = e.p === this.me ? 0 : 1; c.limbo = 1; if (c.fresh) { c.fresh = 0; Object.assign(c.k, this.spot(e.p, 'mist', { flip: PI })); } this.skin(c, e.id, false); this.st.wellB[i] = 1.6; sfx('trap'); this.fx(8, this.pos(c, 10), 260, { dur: 1.1, c: [0.75, 0.84, 0.92], orient: 'flat' }); this.st.shake = 8;
    if (!e.called) { this.banner(T('Snare!'), BY_ID[e.id].name, 'foe low', 1.6); await this.fly(c, { dur: 0.35, to: () => this.show(0.56), held: 1, layer: 60, stay: 1 }); this.sheen(c); await this.wait(0.75); }
    this.fly(c, { dur: 0.4, to: this.toDis(e), held: 0, arc: 30 }).then(() => { c.limbo = 0; this.kill(e.u); }); if (a) { const p = this.pos(a, 6);
      if (e.id === 'shield-faith') { this.guardUp([p[0], 0, p[2]], this.sd(1 - e.p), 0.8, [1, 0.75, 0.3]); this.fx(11, p, 210, { dur: 1.1, c: [1, 0.86, 0.45], over: 1 }); this.fx(0, p, 260, { dur: 0.6, c: [1, 0.85, 0.4], over: 1 }); await this.wait(0.2); } else { await this.spikes([p[0], 0, p[2]]); for (let n = 0; n < 4; n++) { sfx('bow'); this.shoot([p[0] + RS(180), 120, p[2] + RS(130)], [p[0] + RS(16), p[1], p[2] + RS(20)], { arrow: true, dur: 0.22, arc: 10, c: [1, 0.4, 0.2], c2: [0.8, 0.2, 0.1], n: 1 }); await this.wait(0.06); } await this.wait(0.18); this.fx(5, p, 170, { dur: 0.4, c: [1, 0.35, 0.15], over: 1 }); this.impact(p, 1); } }
    ap(); if (a) this.fly(a, { dur: 0.35 });
  }
  async on_redirect(e) { const c = this.E.get(e.u), h = this.E.get('h' + e.p); if (!c || !h) return; this.float(this.pos(h, 40), BY_ID.grizznak.trait[0], 'gold big', 1.4); sfx('lift'); await this.fly(c, { dur: 0.3, to: { ...c.k, x: h.k.x, y: 30, z: h.k.z - this.sd(e.p) * 50, spin: 0 }, arc: 30, stay: 1 }); this.impact(this.pos(c), 0.8); this.wait(0.35).then(() => { if (this.E.get(e.u) === c) this.fly(c, { dur: 0.35 }); }); }
  async on_call(e, ap) {
    const st = this.st, c = this.E.get(e.u), i = e.o === this.me ? 0 : 1; if (!c) return; c.limbo = 1; c.home = null; c.k.tex = null; sfx('call'); this.banner(e.p === this.me ? T('You call it!') : T('{name} calls it!', { name: this.nm(e.p) }), e.o === this.me ? T('Your card in the Mist') : T("{name}'s card in the Mist", { name: this.nm(e.o) }), 'low', 1.5); st.wellB[i] = 2; this.fx(8, this.pos(c, 12), 420, { dur: 1.6, c: [0.75, 0.84, 0.92], orient: 'flat' }); this.focus([SL.mist, 0, Z * this.sd(e.o)], [0, 0, 0], { el: 44, t: 0.8, min: 420 }); this.tween(2.6, (_, t) => { st.fogBoost = Math.sin(t * PI) * 0.5; }, E.lin);
    ap(); await this.fly(c, { dur: 0.6, to: () => ({ ...this.show(0.6), flip: PI }), held: 1, layer: 60, stay: 1 }); await this.tween(0.55, (_, t) => { c.k.wob = t; c.k.tilt = Math.sin(t * 40) * 0.02 * t; }, E.lin); c.k.wob = 0; this.skin(c, e.id, false); sfx('flip'); await this.fly(c, { dur: 0.28, to: () => this.show(0.6), held: 1, layer: 60, stay: 1 });
    const good = e.bluff ? e.p === this.me : e.o === this.me, p = this.pos(c), col = e.bluff ? [1, 0.25, 0.12] : [1, 0.85, 0.4]; this.fx(12, p, 420, { dur: 0.8, c: col, over: 1 }); st.shake = 12; st.flash = 0.18; this.sheen(c); this.banner(T(e.bluff ? 'A bluff!' : 'No bluff!'), T((e.bluff ? e.o : e.p) === this.me ? 'You take {n} damage' : '{name} takes {n} damage', { name: this.nm(e.bluff ? e.o : e.p), n: e.n }), 'low ' + (good ? 'gold' : 'foe'), 2.1); sfx(good ? 'yes' : 'no'); await this.wait(1.05);
    const L = this.of({ h: e.bluff ? e.o : e.p }); await this.shoot(p, this.pos(L, 10), { c: [1, 0.75, 0.25], c2: [1, 0.9, 0.5], dur: 0.3, arc: 10, size: 90, n: 10 }); this.fx(6, [L.k.x, 130, L.k.z], [140, 280], { dur: 0.8, orient: 'up', c: [1, 0.75, 0.3], c2: [1, 0.35, 0.1], over: 1 });
  }
  async on_look(e) { const w = this.of({ h: e.p }); this.fx(9, this.pos(w, 40), 200, { dur: 0.8, c: [1, 0.8, 0.4], over: 1 }); sfx('coin'); if (e.p === this.me) { this.o.onlook && (await this.o.onlook(e)); } else { this.float(this.pos(w, 40), T(e.lantern ? 'Looks at your Mist card' : 'Looks at your hand and Mist'), '', 1.7); await this.wait(1); } }
  async on_steal(e, ap) { const c = this.E.get(e.u); if (c) this.fx(8, this.pos(c, 8), 200, { dur: 1, c: [0.35, 0.28, 0.45], orient: 'flat' }); ap(); sfx('lift'); await this.fly(this.E.get(e.u), { dur: 0.7, arc: 80 }); sfx('coin'); this.float(this.pos(this.E.get(e.u), 30), T('Stolen!'), 'gold big'); await this.wait(0.3); }

  /* ================================================== numbers */
  async on_hit(e, ap) {
    const t = this.of(e.r); if (!t) return ap(); const p = this.pos(t, 10), c = TY[e.typ || ''] || TY[''], hero = e.r.h !== undefined;
    if (!e.n) { this.fx(11, p, 130, { dur: 0.7, c: [0.6, 0.8, 1], over: 1 }); sfx('shield'); this.float([p[0], 34, p[2]], '0', '', 1); ap(); await this.wait(0.2); return; }
    this.float([p[0] + RS(8), 36, p[2]], `\u2212${e.n}`, 'dmg' + (e.n >= 6 ? ' xl' : ''), 1.35); if (e.weak) this.float([p[0], 66, p[2] - 14], T('Fears ' + e.typ), e.typ === 'Fire' ? 'fire' : 'gold', 1.4); this.pulse(t, 'flash', 0.75, 0.3);
    if (e.typ === 'Fire') { this.fx(3, [p[0], 32, p[2] + 14], [100, 110], { dur: 0.7, orient: 'up', c, c2: [0.9, 0.15, 0.02], over: 1 }); this.burst(p, 16, { c, up: 130, g: 0, turb: 100 }); } else if (e.typ === 'Radiant') { this.burst(p, 26, { c, up: 110, g: 30, size: 4 }); this.fx(1, p, 170, { dur: 0.5, c, over: 1 }); } else if (e.typ === 'Curse') { this.fx(4, [p[0], 20, p[2]], 130, { dur: 0.9, c: [0.4, 0.2, 0.7], over: 1 }); this.burst(p, 16, { c, g: 0 }); } else this.burst(p, 12, { c: [1, 0.3, 0.14], up: 90 });
    if (hero) { this.st.shake = Math.max(this.st.shake, 5 + e.n); sfx('hit', 0.6 + e.n * 0.07); if (e.r.h === this.me) this.st.hurt = clamp(0.35 + e.n * 0.07, 0, 1); this.jolt(t, RS(8), 6); if (e.n >= 7) this.st.ripple(p, 1); } else if (!this.ctx) sfx('hit', 0.5); ap(); await this.wait(this.next('hit') ? 0.09 : 0.3);
  }
  async on_heal(e, ap) { const t = this.of(e.r); ap(); if (!t || !e.n) return; const p = this.pos(t, 4), c = [0.4, 1, 0.5]; this.float([p[0], 34, p[2]], `+${e.n}`, 'heal', 1.3); this.rise(p, 22, c); this.fx(1, p, 150, { dur: 0.7, orient: 'flat', c, over: 0 }); sfx('heal'); await this.wait(this.next('heal', 'buff') ? 0.12 : 0.32); }
  async on_buff(e, ap) { const t = this.E.get(e.u); ap(); if (!t) return; const p = this.pos(t, 4), c = [1, 0.8, 0.32]; this.float([p[0], 34, p[2]], [e.da ? T('+{n} Attack', { n: e.da }) : '', e.dh ? T('+{n} health', { n: e.dh }) : ''].filter(Boolean).join('  '), 'gold', 1.35); this.sheen(t, 0.7); this.rise(p, 18, c, { v: 100 }); this.fx(0, [p[0], 3, p[2]], 150, { dur: 0.5, orient: 'flat', c, over: -1 }); sfx('buff'); await this.wait(this.next('buff', 'kw') ? 0.11 : 0.34); }
  async on_kw(e, ap) { const t = this.E.get(e.u); ap(); if (!t) return; const p = this.pos(t, 4); if (e.k === 'guard') { this.guardUp([p[0], 0, p[2]], -Math.sign(p[2]) || 1, 0.7); } else if (e.k === 'hidden') this.fx(8, [p[0], 12, p[2]], 170, { dur: 1.4, c: [0.75, 0.84, 0.92], orient: 'flat' }); this.float([p[0], 54, p[2]], kw(e.k), '', 1.2); await this.wait(0.12); }
  async on_cond(e, ap) { const t = this.E.get(e.u); ap(); if (!t) return; const p = this.pos(t, 4); this.dust(p, 14); this.float([p[0], 48, p[2]], kw('prone'), 'bad', 1.4); sfx('slam', 0.6); await this.wait(0.25); }
  async on_wbuff(e, ap) { ap(); const t = this.of({ w: e.p }); if (!t) return; const p = this.pos(t, 4); this.float([p[0], 34, p[2]], T('+{n} Attack', { n: 2 }), 'gold'); this.burst(p, 24, { c: [1, 0.7, 0.3], up: 150, g: 360, size: 3.5 }); this.sheen(t); sfx('steel'); await this.wait(0.35); }
  async on_help(e) { const a = this.E.get(e.u), b = this.E.get(e.on); if (!a || !b) return; this.jolt(a, 6, 0); sfx('sigil'); await this.shoot(this.pos(a, 10), this.pos(b, 6), { c: [0.7, 0.75, 1], c2: [1, 1, 1], dur: 0.28 }); }
  async on_power(e, ap) {
    const h = this.E.get('h' + e.p), H = BY_ID[e.hero], c = COL[H.fac], p = this.pos(h); ap(); sfx('sigil'); this.float([p[0], 50, p[2]], e.trait ? H.trait[0] : H.power[0], 'gold big', 1.5); this.fx(2, [p[0], 4, p[2]], 230, { dur: 1.1, orient: 'flat', c, c2: [1, 1, 0.8], over: 1 }); this.pulse(h, 'flash', 0.6, 0.5); this.sheen(h); if (!e.trait) { this.fly(h, { dur: 0.5, arc: 30, ease: E.lin }); await this.wait(0.35); }
    const t = this.of(e.r); if (t && t !== h) await this.shoot([p[0], 24, p[2]], this.pos(t, 6), { c, c2: [1, 1, 0.8], dur: 0.28, size: 50 }); else await this.wait(0.15); this.ctx = null;
  }
  async on_rest(e, ap) { ap(); const p = this.pos(this.of({ h: e.p })); this.fx(1, [p[0], 8, p[2]], 200, { dur: 0.9, orient: 'flat', c: [1, 0.6, 0.25] }); this.rise(p, 12, [1, 0.6, 0.25]); this.float([p[0], 40, p[2]], T('Rests'), '', 1); sfx('heal'); await this.wait(0.2); }
  async on_sun(e, ap) { ap(); const c = this.coins['day' + e.p]; this.fx(2, [c.tx, 6, c.tz], 120, { dur: 1.1, orient: 'flat', c: [1, 0.8, 0.35], c2: [1, 1, 0.8], over: 1 }); this.float([c.tx + 20, 30, c.tz], T(e.s.p[e.p].extra ? 'An extra card' : 'Day +2'), 'gold'); sfx('coin'); await this.wait(0.4); }
  async on_bounty(e, ap) {
    const u = `b${e.p}${e.id}`, c = this.E.get(u); if (c) c.limbo = 1; ap(); this.ctx = null; if (!c) return; this.skin(c, e.id, false); sfx('yes'); this.banner(T('Bounty'), BY_ID[e.id].bounty, 'gold low', 2); await this.fly(c, { dur: 0.45, to: () => this.show(0.56), held: 1, layer: 60, stay: 1 }); this.sheen(c); await this.wait(1.05); c.k.burn = [1, 0.8, 0.3]; const p = this.pos(c), h = this.pos(this.of({ h: e.p }));
    await this.tween(0.5, (_, t) => { c.k.diss = t; this.st.emit(3, () => ({ p: [p[0] + RS(34), p[1] + RS(26), p[2]], v: [(h[0] - p[0]) * 1.4, (h[1] - p[1]) * 1.2, (h[2] - p[2]) * 1.4], size: R(3, 8), c: [1, 0.8, 0.35], life: R(0.4, 0.8), top: true })); }, E.lin); this.kill(u);
  }
  async on_slain(e, ap) {
    const c = this.E.get(e.u); if (!c) return ap(); c.limbo = 1; const p = this.pos(c), st = this.st; sfx('growl'); sfx('die'); st.shake = 14; c.busy = 1; ++c.tok; await this.tween(0.45, (_, t) => { c.k.x = p[0] + RS(5) * t; c.k.z = p[2] + RS(5) * t; c.k.flash = t * 0.8; }, E.lin); this.fx(13, [p[0], 30, p[2]], 620, { dur: 1.5, c: [1, 0.8, 0.4], over: 1 }); this.st.chunks(p, 26, { v: 220, up: 240, s: 4.5 }); this.fx(12, [p[0], 16, p[2]], 340, { dur: 0.7, c: [1, 0.7, 0.3], over: 1 }); this.burst(p, 80, { c: [1, 0.65, 0.25], sp: 240, up: 160 }); st.ripple(p, 1.2); st.flash = 0.25; this.dust(p, 26, [0.3, 0.32, 0.4], 50);
    this.banner(T('{name} is slain', { name: BY_ID[e.id].name }), T(e.p === this.me ? 'You take the Bounty at the next Dawn' : '{name} takes the Bounty at the next Dawn', { name: this.nm(e.p) }), 'gold low', 1.9); const k = c.k; this.kill(e.u); ap(); const b = this.E.get(`b${e.p}${e.id}`); if (b) { Object.assign(b.k, { x: k.x, y: 40, z: k.z, s: 1.1 }); await this.wait(0.35); await this.fly(b, { dur: 0.6, arc: 60, turn: 1 }); } await this.wait(0.5);
  }
  async on_die(e, ap) {
    const c = this.E.get(e.u); if (!c) return ap(); c.limbo = 1; ++c.tok; c.busy = 1; const p = this.pos(c), k = c.k; k.burn = this.ctx && this.ctx.how === 'wave' ? [1, 0.4, 0.08] : [1, 0.5, 0.2];
    if (e.to === 'hand') { this.float([p[0], 40, p[2]], T('Runs away!'), '', 1.3); sfx('lift'); c.busy = 0; c.limbo = 0; ap(); await this.fly(this.E.get(e.u), { dur: 0.6, arc: 90, turn: 0 }); return; }
    sfx('die'); c.dead = 1; this.st.chunks(p, 8, { s: 4, up: 150 }); k.layer = 3; const run = this.tween(0.85, (_, t) => { k.shat = 0.001 + t * 0.95; k.diss = Math.max(0, t * 1.5 - 0.5); k.flash = Math.max(0, 0.5 - t * 3); if (t < 0.85) this.st.emit(2, () => ({ p: [p[0] + RS(34), 10, p[2] + RS(46)], v: [RS(24), R(20, 100), RS(24)], g: -20, size: R(2.5, 7), c: k.burn, life: R(0.5, 1.2), turb: 90 })); }, E.lin).then(() => { c.limbo = 0; this.kill(e.u); }); this.st.emit(10, () => ({ p: [p[0] + RS(30), 8, p[2] + RS(40)], v: [RS(20), R(8, 40), RS(20)], size: R(20, 44), grow: 20, c: [0.1, 0.09, 0.1], a: 0.4, life: R(0.7, 1.4), k: 1 }));
    { const s0 = { x: p[0], z: p[2] }, H = (BY_ID[c.id] || {}).fac, f = this.fx(19, [p[0], 30, p[2]], [74, 128], { dur: 1.5, delay: 0.22, orient: 'up', c: H === 'H' ? [1, 0.86, 0.5] : H === 'R' ? [1, 0.45, 0.2] : [0.5, 0.95, 0.85], c2: [0.35, 0.5, 0.9], over: 1 }); f.follow = () => [s0.x + Math.sin(f.t * 7) * 6, 34 + 120 * f.t * f.t + 30 * f.t, s0.z]; } // what leaves the card
    if (this.next('die')) await this.wait(0.14); else await run; const keep = c.limbo; ap(); if (keep) c.home = null;
  }
  async on_win(e, ap) {
    ap(); const st = this.st, lo = e.p < 0 ? [0, 1] : [1 - e.p]; await this.wait(0.35); for (const p of lo) { const h = this.E.get('h' + p); if (!h) continue; h.limbo = 1; h.busy = 1; ++h.tok; const a = this.pos(h), k = h.k; k.burn = [1, 0.4, 0.15]; sfx('die'); st.shake = 18; this.tween(1.7, (_, t) => { k.y = 1 + 50 * E.out(t); k.diss = Math.max(0, t * 1.3 - 0.3); k.flash = t * 0.4; this.st.emit(4, () => ({ p: [a[0] + RS(32), k.y, a[2] + RS(44)], v: [RS(80), R(20, 160), RS(80)], size: R(3, 9), c: [1, 0.5, 0.2], life: R(0.6, 1.6), turb: 90, top: true })); }, E.lin); this.fx(12, [a[0], 30, a[2]], 460, { dur: 1, c: [1, 0.5, 0.2], over: 1 }); st.ripple(a, 1.4); }
    await this.wait(1.1); if (e.p >= 0) { const w = this.pos(this.of({ h: e.p })); this.fx(13, [w[0], 60, w[2]], 900, { dur: 3, c: [1, 0.82, 0.45], over: 1 }); this.rise(w, 70, [1, 0.82, 0.4], { v: 150, w: 60 }); } this.endNight(1.5); this.look('end', 1.6); if (e.p >= 0) this.hourTo(e.p === this.me ? 0.12 : 0.7); sfx(e.p === this.me ? 'win' : 'lose');
    this.banner(T(e.p < 0 ? 'A draw' : e.p === this.me ? 'Victory' : 'Defeat'), e.p < 0 ? T('Both heroes fall') : T('{name} wins the duel', { name: BY_ID[e.s.p[e.p].hero].name }), e.p === this.me ? 'gold' : 'night', 3); await this.wait(2.4);
  }
}
export { SL, Z, A, PI };
