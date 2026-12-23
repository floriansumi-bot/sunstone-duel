/* Every sound is made on the spot with WebAudio: no files to load. */
let ac = null, out = null, wet = null, noise = null, muted = false, bed = null;
try { muted = localStorage.getItem('sd-mute') === '1'; } catch { /* storage may be off */ }
export const isMuted = () => muted;
export function mute(m) { muted = m; try { localStorage.setItem('sd-mute', m ? '1' : '0'); } catch { /* */ } if (out) out.gain.setTargetAtTime(m ? 0 : 0.55, ac.currentTime, 0.05); }
export function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = muted ? 0 : 0.55;
    const cp = ac.createDynamicsCompressor(); out.connect(cp).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = ac.createBuffer(2, ac.sampleRate * 2.2, ac.sampleRate); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3.2); }
    const cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = 0.3; wet.connect(cv).connect(out);
    // a quiet bed of wind that grows at night
    const n = ac.createBufferSource(); n.buffer = noise; n.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 320; f.Q.value = 0.6; bed = ac.createGain(); bed.gain.value = 0.012; n.connect(f).connect(bed).connect(out); n.start(); const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 0.09; lg.gain.value = 160; l.connect(lg).connect(f.frequency); l.start(); place(now);
  } catch { ac = null; }
}
/* The sound of a place: a steady bed (fire, water, a mill, something deep) and small sounds now and then. */
let beds = null, now = {}, nextT = 0;
function loop(type, f, q, lfo, depth) { const n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; n.loop = true; n.playbackRate.value = 0.7 + Math.random() * 0.4; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; n.connect(b).connect(g).connect(out); n.start(); if (lfo) { const l = ac.createOscillator(), k = ac.createGain(); l.frequency.value = lfo; k.gain.value = depth; l.connect(k).connect(b.frequency); l.start(); } return g; }
export function place(b) {
  now = b || {}; if (!ac) return; try {
    if (!beds) { beds = { fire: loop('lowpass', 210, 0.6, 0.7, 60), water: loop('bandpass', 700, 0.5, 0.17, 260), mill: loop('lowpass', 420, 0.8, 0.45, 170), deep: loop('lowpass', 85, 2.4, 0.06, 25), murmur: loop('bandpass', 360, 1.6, 0.23, 120) }; setInterval(tick, 400); }
    const V = { fire: 0.1, water: 0.03, mill: 0.075, deep: 0.22, murmur: 0.018 }; for (const k in beds) beds[k].gain.setTargetAtTime((now[k] || 0) * V[k], ac.currentTime, 1.3);
  } catch { /* no sound */ }
}
function tick() {
  if (!ac || muted || ac.state !== 'running' || document.hidden) return; const r = Math.random; if (now.fire) for (let i = 0; i < 3; i++) if (r() < 0.55) hiss(1800 + r() * 2600, { t: r() * 0.4, a: 0.001, d: 0.012 + r() * 0.03, v: 0.03 + r() * 0.07 * now.fire, rev: 0.2 });
  if (now.water && r() < 0.16) tone(420 + r() * 500, { a: 0.01, d: 0.07, v: 0.012, to: 900 + r() * 500, rev: 0.7 });
  if (ac.currentTime < nextT) return; nextT = ac.currentTime + 4 + r() * 7;
  if (now.birds) { const f = 2300 + r() * 1300; for (let i = 0; i < 2 + r() * 3; i++) tone(f * (0.9 + r() * 0.25), { t: i * 0.13, a: 0.01, d: 0.07, v: 0.012, to: f * (0.8 + r() * 0.6), rev: 1 }); }
  if (now.frogs) { if (r() < 0.6) for (let i = 0; i < 3; i++) tone(150 + r() * 14, { t: i * 0.22, a: 0.02, d: 0.09, v: 0.022, type: 'sawtooth', to: 118, rev: 1 }); else { tone(392, { a: 0.08, d: 0.3, v: 0.022, to: 372, rev: 1 }); tone(388, { t: 0.55, a: 0.08, d: 0.7, v: 0.022, to: 350, rev: 1 }); } }
  if (now.mill) { hiss(180, { a: 0.2, d: 0.7, v: 0.05, q: 5, to: 240 }); tone(74, { t: 0.5, a: 0.02, d: 0.25, v: 0.07, to: 58, type: 'triangle' }); }
  if (now.deep && r() < 0.5) for (let i = 0; i < 3; i++) tone(62, { t: i * 0.75, a: 0.004, d: 0.35, v: 0.17, to: 38, rev: 1 });
  if (now.dogs && r() < 0.6) { tone(210, { a: 0.03, d: 0.12, v: 0.018, type: 'sawtooth', to: 130, rev: 1 }); tone(230, { t: 0.24, a: 0.03, d: 0.14, v: 0.018, type: 'sawtooth', to: 125, rev: 1 }); }
}
export const wind = (v) => { if (bed) bed.gain.setTargetAtTime(0.012 + v * 0.06 + (now.wind || 0) * 0.022, ac.currentTime, 1.2); };
function env(g, t, a, d, v) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(v, 0.0002), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function tone(f, { t = 0, a = 0.005, d = 0.3, v = 0.2, type = 'sine', to = 0, rev = 0.5 } = {}) { const T = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, T); if (to) o.frequency.exponentialRampToValueAtTime(to, T + a + d); env(g, T, a, d, v); o.connect(g); g.connect(out); if (rev) { const r = ac.createGain(); r.gain.value = rev; g.connect(r).connect(wet); } o.start(T); o.stop(T + a + d + 0.05); }
function hiss(f, { t = 0, a = 0.005, d = 0.25, v = 0.2, q = 1, to = 0, type = 'bandpass', rev = 0.4 } = {}) { const T = ac.currentTime + t, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, T); if (to) b.frequency.exponentialRampToValueAtTime(to, T + a + d); env(g, T, a, d, v); s.connect(b).connect(g); g.connect(out); if (rev) { const r = ac.createGain(); r.gain.value = rev; g.connect(r).connect(wet); } s.start(T, Math.random()); s.stop(T + a + d + 0.05); }
const bell = (f, v = 0.12, t = 0, d = 1.6) => { tone(f, { t, d, v }); tone(f * 2.76, { t, d: d * 0.5, v: v * 0.4 }); tone(f * 5.4, { t, d: d * 0.25, v: v * 0.2 }); };
const S = {
  card: () => hiss(2600, { d: 0.09, v: 0.12, to: 1500, q: 0.8, rev: 0.1 }),
  flip: () => { hiss(1800, { d: 0.07, v: 0.16, to: 3600, rev: 0.15 }); hiss(900, { t: 0.06, d: 0.06, v: 0.1, rev: 0.1 }); },
  hover: () => hiss(3800, { d: 0.03, v: 0.025, rev: 0 }),
  click: () => tone(520, { d: 0.05, v: 0.06, type: 'triangle', to: 380, rev: 0.1 }),
  lift: () => hiss(500, { a: 0.12, d: 0.25, v: 0.16, to: 1700 }),
  slam: (k = 1) => { tone(95, { d: 0.32, v: 0.5 * k, to: 38 }); hiss(260, { d: 0.22, v: 0.4 * k, type: 'lowpass' }); hiss(2400, { d: 0.1, v: 0.08 * k }); },
  sigil: () => { bell(392, 0.08); bell(587, 0.06, 0.07); bell(784, 0.05, 0.14); },
  swing: () => hiss(700, { a: 0.05, d: 0.18, v: 0.3, to: 3200, q: 1.4 }),
  hit: (k = 1) => { tone(150, { d: 0.16, v: 0.5 * k, to: 46, type: 'triangle' }); hiss(1300, { d: 0.13, v: 0.35 * k, to: 320 }); },
  steel: () => { for (const f of [1870, 2790, 4120]) tone(f, { d: 0.5, v: 0.05, type: 'triangle' }); hiss(5200, { d: 0.09, v: 0.16 }); },
  claw: () => { for (const t of [0, 0.045, 0.09]) hiss(2100, { t, d: 0.09, v: 0.26, to: 700, q: 2 }); },
  bow: () => { tone(210, { d: 0.12, v: 0.25, type: 'sawtooth', to: 90 }); hiss(1500, { t: 0.02, a: 0.03, d: 0.22, v: 0.2, to: 5200 }); },
  fire: () => { hiss(420, { a: 0.1, d: 1.0, v: 0.5, to: 1300, type: 'lowpass' }); for (let i = 0; i < 9; i++) hiss(3200, { t: 0.1 + Math.random() * 0.8, d: 0.03, v: 0.13 }); },
  holy: () => { for (const [i, f] of [523, 659, 784, 1046].entries()) tone(f, { t: i * 0.05, a: 0.05, d: 1.4, v: 0.075, rev: 0.9 }); hiss(6200, { a: 0.1, d: 0.8, v: 0.05 }); },
  heal: () => { for (const [i, f] of [440, 554, 659, 880].entries()) tone(f, { t: i * 0.07, a: 0.02, d: 0.6, v: 0.07 }); },
  buff: () => { tone(300, { d: 0.35, v: 0.12, to: 640, type: 'triangle' }); bell(880, 0.05, 0.12, 0.7); },
  mist: () => { hiss(300, { a: 0.35, d: 1.1, v: 0.35, to: 900, q: 0.7, rev: 0.9 }); tone(196, { a: 0.3, d: 1.2, v: 0.05, to: 185, rev: 1 }); },
  call: () => { tone(110, { a: 0.02, d: 1.1, v: 0.4, to: 104, type: 'sawtooth', rev: 0.8 }); tone(165, { a: 0.02, d: 1.1, v: 0.2, type: 'sawtooth', rev: 0.8 }); hiss(200, { d: 0.5, v: 0.4, type: 'lowpass' }); },
  yes: () => { bell(523, 0.14); bell(659, 0.12, 0.09); bell(988, 0.12, 0.18); },
  no: () => { tone(233, { d: 0.5, v: 0.22, type: 'sawtooth', to: 116 }); tone(220, { d: 0.6, v: 0.2, type: 'square', to: 98 }); },
  trap: () => { S.steel(); S.slam(0.8); },
  shield: () => { bell(330, 0.2, 0, 1.2); tone(660, { d: 0.7, v: 0.1, type: 'triangle' }); },
  die: () => { hiss(900, { a: 0.02, d: 0.7, v: 0.28, to: 160 }); tone(170, { d: 0.6, v: 0.16, to: 55, type: 'triangle' }); },
  dawn: () => { for (const [i, f] of [196, 294, 392, 494, 587].entries()) tone(f, { t: i * 0.11, a: 0.25, d: 1.5, v: 0.07, rev: 0.9 }); for (let i = 0; i < 4; i++) tone(2400 + Math.random() * 900, { t: 0.5 + i * 0.17, d: 0.09, v: 0.03, to: 3300 }); },
  dusk: () => { for (const [i, f] of [392, 330, 262].entries()) tone(f, { t: i * 0.13, a: 0.15, d: 1.0, v: 0.05, rev: 0.9 }); },
  night: () => { tone(330, { a: 0.5, d: 1.7, v: 0.13, to: 247, rev: 1 }); tone(494, { t: 0.18, a: 0.4, d: 1.5, v: 0.06, to: 370, rev: 1 }); tone(55, { a: 0.4, d: 2.4, v: 0.3, rev: 0.6 }); hiss(260, { a: 0.6, d: 1.8, v: 0.22, q: 0.6, rev: 0.8 }); },
  growl: () => { for (let i = 0; i < 3; i++) tone(74 + i * 9, { t: i * 0.05, a: 0.1, d: 0.8, v: 0.24, type: 'sawtooth', to: 46 }); hiss(240, { a: 0.1, d: 0.8, v: 0.4, type: 'lowpass' }); },
  wings: () => { for (let i = 0; i < 4; i++) hiss(500, { t: i * 0.1, a: 0.03, d: 0.08, v: 0.25, to: 260 }); },
  splash: () => { hiss(900, { a: 0.02, d: 0.6, v: 0.4, to: 300 }); hiss(3800, { t: 0.05, d: 0.4, v: 0.12 }); },
  dice: () => { for (let i = 0; i < 6; i++) { const t = 0.12 + i * 0.11 + i * i * 0.012; tone(900 - i * 40 + Math.random() * 200, { t, d: 0.035, v: 0.16, type: 'triangle', rev: 0.2 }); hiss(2600, { t, d: 0.025, v: 0.16, rev: 0.1 }); } },
  coin: () => { bell(1568, 0.06, 0, 0.5); bell(2093, 0.05, 0.06, 0.5); },
  win: () => { [[392, 0], [494, 0.14], [587, 0.28], [784, 0.42], [988, 0.42], [1175, 0.42]].forEach(([f, t]) => tone(f, { t, a: 0.03, d: 1.9, v: 0.12, type: 'triangle', rev: 1 })); },
  lose: () => { [[294, 0], [277, 0.25], [220, 0.5], [147, 0.75]].forEach(([f, t]) => tone(f, { t, a: 0.05, d: 1.4, v: 0.13, type: 'triangle', rev: 1 })); },
  turn: () => { bell(659, 0.1, 0, 0.9); bell(880, 0.09, 0.12, 1.1); },
};
export function sfx(n, k) { if (!ac || muted || !S[n]) return; try { S[n](k); } catch { /* a sound is never worth a crash */ } }
