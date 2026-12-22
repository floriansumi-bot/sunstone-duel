/* The two lanterns of the table: a gothic one in black iron and gold, and a bronze one with a dragon wound around it. Units are millimetres. */
const TAU = Math.PI * 2, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nm = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, mix = (a, b, t) => a + (b - a) * t;
class S {
  constructor() { this.d = []; }
  v(p, n, c, g) { this.d.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], g); }
  tri(a, b, c, col, g = 0) { const n = nm(cr(sub(b, a), sub(c, a))); this.v(a, n, col, g); this.v(b, n, col, g); this.v(c, n, col, g); }
  quad(a, b, c, d, col, g) { this.tri(a, b, c, col, g); this.tri(a, c, d, col, g); }
  /** A smooth skin over a grid of points: f(i, j) gives the point, col may be a colour or a function. wrap: i runs in a circle. */
  skin(nu, nv, f, col, g = 0, wrap = true) {
    const P = [], N = [], C = typeof col === 'function' ? col : () => col, G = typeof g === 'function' ? g : () => g; for (let j = 0; j <= nv; j++) { P.push([]); for (let i = 0; i <= nu; i++) P[j].push(f(i, j)); }
    for (let j = 0; j <= nv; j++) { N.push([]); for (let i = 0; i <= nu; i++) { const i0 = i ? i - 1 : wrap ? nu - 1 : 0, i1 = i < nu ? i + 1 : wrap ? 1 : nu, du = sub(P[j][i1], P[j][i0]), dv = sub(P[Math.min(nv, j + 1)][i], P[Math.max(0, j - 1)][i]); N[j].push(nm(cr(dv, du))); } }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const c = C(i, j), e = G(i, j), q = [[j, i], [j + 1, i], [j + 1, i + 1], [j, i], [j + 1, i + 1], [j, i + 1]]; for (const [y, x] of q) this.v(P[y][x], N[y][x], c, e); }
  }
  /** An outline [radius, height, colour] turned around the axis. sharp keeps each step a crisp edge. */
  turn(pr, seg, col, o = {}) {
    const { rot = 0, x = 0, y = 0, z = 0, flat = false, g = 0 } = o, at = (k, r, h) => { const a = (k / seg) * TAU + rot; return [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]; };
    for (let j = 0; j < pr.length - 1; j++) { const [r0, h0, c = col] = pr[j], [r1, h1] = pr[j + 1], dr = r0 - r1, dh = h1 - h0; for (let i = 0; i < seg; i++) { const a = at(i, r0, h0), b = at(i + 1, r0, h0), e = at(i + 1, r1, h1), d = at(i, r1, h1), n = (k) => { const t = (k / seg) * TAU + rot; return nm([Math.cos(t) * dh, dr, Math.sin(t) * dh]); }, p = n(flat ? i + 0.5 : i), q = n(flat ? i + 0.5 : i + 1); this.v(a, p, c, g); this.v(d, p, c, g); this.v(e, q, c, g); this.v(a, p, c, g); this.v(e, q, c, g); this.v(b, q, c, g); } }
  }
  ball(p, r, col, g = 0, n = 8) { this.skin(n, Math.max(3, n >> 1), (i, j) => { const t = (j / Math.max(3, n >> 1)) * Math.PI, a = (i / n) * TAU; return [p[0] + Math.sin(t) * Math.cos(a) * r, p[1] - Math.cos(t) * r, p[2] + Math.sin(t) * Math.sin(a) * r]; }, col, g); }
  /** A round bar through points; r a number or a function of 0..1. */
  rope(pts, r, col, g = 0, seg = 6) {
    const n = pts.length - 1, R = typeof r === 'function' ? r : () => r; let u = null; const F = pts.map((p, i) => { const t = nm(sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)])); u = u ? nm(add(u, t, -dot(u, t))) : nm(cr(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); return [p, u, cr(t, u), R(i / n)]; });
    this.skin(seg, n, (i, j) => { const [p, a, b, k] = F[j], t = -(i / seg) * TAU; return [0, 1, 2].map((q) => p[q] + (a[q] * Math.cos(t) + b[q] * Math.sin(t)) * k); }, col, g); return F;
  }
}
const IRON = [0.105, 0.105, 0.125], DARK = [0.055, 0.055, 0.07], GOLD = [0.66, 0.43, 0.15], SLATE = [0.1, 0.125, 0.17], WAX = [0.8, 0.68, 0.48];
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

/** A candle that has burned for a while: a soft rim, runs of wax and a wick. */
function candle(b, x, z, y0, h, r, seed) {
  const n = 16, wob = (i) => 1 + 0.09 * Math.sin(i * 2.1 + seed) + 0.06 * Math.sin(i * 3.7 + seed * 2);
  b.skin(n, 7, (i, j) => { const k = i % n, a = (k / n) * TAU, t = [0, 0.05, 0.55, 0.88, 1, 0.985, 0.94, 0.93][j], q = [1.18, 1.02, 1, 1.03, 0.94, 0.74, 0.5, 0][j]; return [x + Math.cos(a) * r * q * wob(k), y0 + h * t + (j > 2 && j < 6 ? Math.sin(k * 1.9 + seed) * 0.35 : 0), z + Math.sin(a) * r * q * wob(k)]; }, WAX, (i, j) => [0.1, 0.16, 0.34, 0.6, 0.85, 1, 1][j]);
  for (let k = 0; k < 4; k++) { const a = seed + k * 1.7, l = h * (0.25 + 0.45 * Math.abs(Math.sin(a * 3))), p = (t) => [x + Math.cos(a) * r * 1.04, y0 + h * 0.96 - l * t, z + Math.sin(a) * r * 1.04]; b.rope(range(5, (i) => p(i / 4)), (t) => 0.42 + 0.5 * t * t, WAX, 0.42, 6); b.ball(p(1), 0.92, WAX, 0.4, 6); }
  b.rope([[x, y0 + h * 0.92, z], [x + 0.12, y0 + h + 1, z], [x + 0.35, y0 + h + 1.9, z]], 0.2, [0.03, 0.025, 0.02], 0, 4);
}

/* ---- the gothic lantern */
const GR = 18.4, AP = GR * Math.cos(Math.PI / 6);
/** A point on side i: s along the side, y up, d outward. */
const side = (i, s, y, d = 0) => { const a = ((i + 0.5) / 6) * TAU, c = Math.cos(a), q = Math.sin(a); return [c * (AP + d) - q * s, y, q * (AP + d) + c * s]; };
/** A pointed arch over the width 2w, from its springing at y0 to its tip at y1. */
const arch = (w, y0, y1, n = 7) => { const h = y1 - y0, R = (w * w + h * h) / (2 * w), a1 = Math.asin(Math.min(1, h / R)), L = range(n + 1, (i) => { const a = (i / n) * a1; return [-(w - R + R * Math.cos(a)), y0 + R * Math.sin(a)]; }); L[n] = [0, y1]; return [...L, ...L.slice(0, n).reverse().map(([s, y]) => [-s, y])]; };
export function gothic() {
  const b = new S(), six = { flat: true };
  // feet, and a stepped plinth
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, x = Math.cos(a) * 20.6, z = Math.sin(a) * 20.6; b.turn([[0, 0], [2.6, 0], [3.3, 1.2], [3, 2.6], [1.8, 3.4], [2.6, 4.4]], 16, GOLD, { x, z }); }
  b.turn([[0, 3.6, IRON], [22.6, 3.6, IRON], [23.8, 4.6, GOLD], [23.8, 5.7, IRON], [21.6, 7.4, IRON], [20.6, 7.8, IRON], [20.6, 10.4, GOLD], [21.7, 11, GOLD], [21.7, 11.9, IRON], [19.6, 13.4, DARK], [0, 13.4, DARK]], 6, IRON, six);
  for (let i = 0; i < 6; i++) { for (let k = -3; k <= 3; k++) b.ball(side(i, k * 2.75, 9.1, 2.0), 0.85, GOLD, 0, 6); }
  // twisted columns
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU, x = Math.cos(a) * GR, z = Math.sin(a) * GR; b.turn([[1.9, 13.2], [2.5, 13.8], [2.5, 14.8], [1.7, 15.6], [1.2, 16.6]], 10, GOLD, { x, z }); b.turn([[1.0, 16], [1.0, 48]], 8, IRON, { x, z });
    for (const s of [0, Math.PI]) b.rope(range(29, (k) => { const t = k / 28, q = t * TAU * 3.5 + s; return [x + Math.cos(q) * 1.05, 16.2 + t * 31.4, z + Math.sin(q) * 1.05]; }), 0.62, s ? GOLD : [0.2, 0.19, 0.2], 0, 5);
    b.turn([[1.2, 47], [1.8, 48], [1.5, 49], [2.7, 50.6], [2.7, 51.6], [0, 51.6]], 10, GOLD, { x, z });
    // pinnacles on the corners
    const X = Math.cos(a) * 21.3, Z = Math.sin(a) * 21.3; b.turn([[1.9, 55.5], [1.9, 60.5], [2.5, 61], [2.5, 61.8], [1.7, 62.2], [0.35, 69.5]], 4, IRON, { x: X, z: Z, flat: true, rot: a }); b.ball([X, 70, Z], 0.85, GOLD, 0, 6);
  }
  // windows: two lancets and a rose under a great pointed arch
  for (let i = 0; i < 6; i++) {
    const to = (P, d = 0) => P.map(([s, y]) => side(i, s, y, d)), A = arch(7.4, 35.5, 48.6), top = 51.6;
    for (let k = 0; k < A.length - 1; k++) { const [p, q] = [A[k], A[k + 1]]; for (const d of [0.7, -0.5]) b.quad(side(i, p[0], p[1], d), side(i, q[0], q[1], d), side(i, q[0], top, d), side(i, p[0], top, d), IRON); }
    for (const s of [-1, 1]) b.quad(side(i, s * 7.4, 14, 0.4), side(i, s * 8.8, 14, 0.4), side(i, s * 8.8, top, 0.4), side(i, s * 7.4, top, 0.4), IRON);
    b.rope(to([[-7.4, 14.2], [-7.4, 24], ...A, [7.4, 24], [7.4, 14.2]], 0.9), 0.62, GOLD, 0, 6);
    b.rope(to([[0, 13.6], [0, 24], [0, 34]], 0.3), 0.6, IRON, 0, 6); for (const s of [-1, 1]) b.rope(to(arch(3.55, 30, 37.6, 5).map(([x, y]) => [x + s * 3.7, y]), 0.3), 0.5, IRON, 0, 6);
    b.rope(range(15, (k) => side(i, Math.cos((k / 14) * TAU) * 2.7, 41.3 + Math.sin((k / 14) * TAU) * 2.7, 0.4)), 0.5, GOLD, 0, 5); for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.785; b.rope(range(7, (m) => { const t = (m / 6) * TAU; return side(i, Math.cos(a) * 1.25 + Math.cos(t) * 0.95, 41.3 + Math.sin(a) * 1.25 + Math.sin(t) * 0.95, 0.3); }), 0.24, GOLD, 0, 4); }
    for (const y of [20.5, 27]) b.rope(to([[-7.2, y], [0, y], [7.2, y]]), 0.34, IRON, 0, 5);
    // a gable with a trefoil above each window
    const g0 = side(i, -8.2, 57, 3.6), g1 = side(i, 8.2, 57, 3.6), g2 = side(i, 0, 69.5, 2.2), h2 = side(i, 0, 66, -7); b.tri(g0, g1, g2, IRON); b.quad(g0, g2, h2, side(i, -8.2, 57, -2), SLATE); b.quad(g1, g2, h2, side(i, 8.2, 57, -2), SLATE);
    b.rope([g0, add(g0, sub(g2, g0), 0.5), g2], 0.62, GOLD, 0, 6); b.rope([g1, add(g1, sub(g2, g1), 0.5), g2], 0.62, GOLD, 0, 6); b.rope([g2, add(g2, [0, 2.6, 0])], (t) => 0.7 - 0.45 * t, GOLD, 0, 6); b.ball(add(g2, [0, 3, 0]), 0.9, GOLD, 0, 6);
    for (const [s, y] of [[-1.35, 60.2], [1.35, 60.2], [0, 62.5]]) b.ball(side(i, s, y, 3.2 - (y - 57) * 0.112), 1.15, [1, 0.56, 0.14], 0.85, 8);
    for (const u of [0.3, 0.6]) for (const e of [g0, g1]) b.ball(add(add(e, sub(g2, e), u), [0, 1.1, 0]), 0.75, GOLD, 0, 5);
  }
  b.turn([[17.6, 51.4, IRON], [21.6, 52.4, IRON], [23.4, 53.6, GOLD], [23.4, 54.9, IRON], [22.4, 55.8, IRON], [20.5, 57, IRON], [0, 57, IRON]], 6, IRON, six);
  // the spire, in rows of slates, with gilded ridges and leaves
  const R = (t) => 18.8 * (1 - t) ** 1.32 + 3.6, Y = (t) => 57 + t * 31, rows = 11; for (let k = 0; k < rows; k++) { const t0 = k / rows, t1 = (k + 1) / rows; b.turn([[R(t0) + 0.15, Y(t0), DARK], [R(t0) + 0.75, Y(t0) - 0.1, k % 2 ? SLATE : [0.125, 0.15, 0.2]], [R(t1) + 0.15, Y(t1)]], 6, SLATE, six); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, P = (t, o = 0.6) => [Math.cos(a) * (R(t) + o), Y(t), Math.sin(a) * (R(t) + o)]; b.rope(range(9, (k) => P(k / 8)), 0.55, GOLD, 0, 5); for (const t of [0.24, 0.42, 0.6, 0.78]) { const p = P(t), o = [Math.cos(a), 0, Math.sin(a)]; b.rope([p, add(add(p, o, 1.5), [0, 0.5, 0]), add(add(p, o, 1.9), [0, 1.8, 0])], (u) => 0.55 * (1 - u * 0.5), GOLD, 0, 5); } }
  b.turn([[4.2, 87.4, GOLD], [5.4, 88.2, GOLD], [5.4, 89.4, IRON], [3.4, 90.6, IRON], [2.2, 92.4, GOLD], [3.1, 94, GOLD], [3.1, 95, GOLD], [1.6, 96.6, GOLD], [1, 98.4, GOLD], [0, 98.4]], 12, IRON);
  b.rope(range(25, (k) => { const a = (k / 24) * TAU; return [Math.sin(a) * 6.4, 104.6 - Math.cos(a) * 6.4, 0]; }), 0.85, GOLD, 0, 7);
  // three candles on a tray
  b.turn([[0, 13.6], [13, 13.6], [14, 14.6], [13.4, 14.9], [12.6, 14.2], [0, 14.2]], 20, [0.5, 0.34, 0.14]);
  candle(b, 0.6, -3.4, 14.2, 10.5, 3.1, 1); candle(b, -4.6, 3.1, 14.2, 6.6, 2.7, 4); candle(b, 4.9, 3.4, 14.2, 4.4, 2.6, 2.5);
  return b.d;
}
export const GOTHIC_FLAMES = [[0.9, 26, -3.4, 13], [-4.3, 22, 3.1, 11], [5.2, 19.8, 3.4, 10.5]];
/** Stained panes: honey below, wine red and lake blue in the arches. */
export function gothicGlass() {
  const b = new S(), H = [1, 0.66, 0.26], RED = [0.95, 0.2, 0.1], BLUE = [0.22, 0.42, 0.95], d = -0.9; for (let i = 0; i < 6; i++) {
    for (const [y0, y1, c, g] of [[14, 20.5, H, 0.5], [20.5, 27, [1, 0.74, 0.36], 0.6], [27, 31.5, H, 0.55]]) for (const [s0, s1] of [[-7.3, 0], [0, 7.3]]) b.quad(side(i, s0, y0, d), side(i, s1, y0, d), side(i, s1, y1, d), side(i, s0, y1, d), c, g);
    for (const s of [-1, 1]) { const A = arch(3.5, 31.5, 37.6, 4); for (let k = 0; k < A.length - 1; k++) b.tri(side(i, s * 3.7, 31.5, d), side(i, s * 3.7 + A[k][0], A[k][1], d), side(i, s * 3.7 + A[k + 1][0], A[k + 1][1], d), i % 2 ? RED : BLUE, 0.75); }
    const O = arch(7.3, 35.5, 48.4, 6); for (let k = 0; k < O.length - 1; k++) b.tri(side(i, 0, 38, d), side(i, O[k][0], O[k][1], d), side(i, O[k + 1][0], O[k + 1][1], d), k % 2 ? [1, 0.6, 0.18] : [0.98, 0.42, 0.12], 0.6);
  } return b.d;
}

/* ---- the dragon lantern */
const BRONZE = [0.3, 0.165, 0.075], OLD = [0.15, 0.092, 0.05], VERD = [0.075, 0.185, 0.145], VERD2 = [0.058, 0.148, 0.12], BELLY = [0.4, 0.29, 0.13], BONE = [0.84, 0.74, 0.52];
const cage = (y) => { const t = Math.max(0, Math.min(1, (y - 14) / 40)); return 14.6 + 4.6 * Math.sin(Math.PI * t) ** 0.8; };
const spin = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
export function dragon() {
  const b = new S();
  // clawed feet
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.5, D = [Math.cos(a), 0, Math.sin(a)], T = [-D[2], 0, D[0]]; b.rope([add([0, 7, 0], D, 16), add([0, 6, 0], D, 21), add([0, 2.6, 0], D, 21.6)], (t) => 2.7 - 0.5 * t, BRONZE, 0, 8); for (const s of [-1, 0, 1]) { const p = add(add([0, 2, 0], D, 21), T, s * 1.1), q = add(add([0, 1.5, 0], D, 24.2), T, s * 2.5), r = add(add([0, 0.2, 0], D, 26), T, s * 3); b.rope([p, q, r], (t) => 1.35 - 1.1 * t, t3(s), 0, 6); } }
  // a moulded foot with a row of gadroons
  b.turn([[0, 4, OLD], [18.6, 4, BRONZE], [20.4, 5, GOLD], [20.8, 6, BRONZE], [20, 7.2, BRONZE], [17.8, 8, OLD]], 36, BRONZE); b.skin(72, 6, (i, j) => { const t = j / 6, a = (i / 72) * TAU, r = mix(18.2, 14.6, t * t) + 1.5 * Math.sin(Math.PI * t) * (0.55 + 0.45 * Math.abs(Math.cos(a * 9))); return spin(a, r, 8 + t * 4.4); }, (i) => (i % 4 === 1 || i % 4 === 2 ? BRONZE : OLD));
  b.turn([[14.6, 12.3, GOLD], [16.4, 13, GOLD], [16.4, 14.2, BRONZE], [15, 15, OLD], [0, 15, OLD]], 36, BRONZE);
  // ribs that swell like a bud, two hoops, and a leaf where they meet
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.rope(range(17, (k) => { const y = 14.4 + k * 2.5; return spin(a, cage(y), y); }), (t) => 0.95 + 0.25 * Math.cos(t * TAU), BRONZE, 0, 7); for (const [y, s] of [[17, 1], [51, -1]]) { const P = range(7, (k) => { const t = k / 6, h = y + s * t * 9; return [spin(a, cage(h) + 0.9 + 0.7 * t * t, h), 2 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)) * (1 - t * 0.35)]; }), T = [-Math.sin(a), 0, Math.cos(a)]; for (let k = 0; k < 6; k++) for (const u of [-1, 1]) b.quad(P[k][0], add(add(P[k][0], T, u * P[k][1]), spin(a, -0.6, 0)), add(add(P[k + 1][0], T, u * P[k + 1][1]), spin(a, -0.6, 0)), P[k + 1][0], GOLD); } }
  for (const y of [26.5, 42]) b.rope(range(41, (k) => spin((k / 40) * TAU, cage(y) + 0.25, y)), 0.62, GOLD, 0, 6);
  b.turn([[14.4, 53.4, OLD], [15.6, 54, GOLD], [17.8, 55.2, GOLD], [18.4, 56.4, BRONZE], [17.6, 57.6, BRONZE], [16.6, 58.2, OLD]], 36, BRONZE);
  // a ribbed onion dome with lit jewels
  const D = [[16.6, 58], [17.4, 60.5], [16.9, 64], [14.8, 68], [11.4, 72], [7.8, 75.5], [5, 79], [3.4, 82.5], [2.7, 85.5]]; b.skin(96, 32, (i, j) => { const t = (j / 32) * (D.length - 1), k = Math.min(D.length - 2, Math.floor(t)), f = t - k, P = (m, q) => D[Math.max(0, Math.min(D.length - 1, m))][q], h = (q) => { const [p0, p1, p2, p3] = [P(k - 1, q), P(k, q), P(k + 1, q), P(k + 2, q)]; return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3); }, a = (i / 96) * TAU; return spin(a, h(0) * (1 - 0.085 * (1 - Math.abs(Math.cos(a * 6))) ** 2 * 1.6), h(1)); }, (i, j) => (j < 1 ? GOLD : i % 8 === 7 || i % 8 === 0 ? [0.5, 0.32, 0.13] : BRONZE));
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * TAU; b.ball(spin(a, 15.9, 62.2), 1.05, [1, 0.42, 0.1], 0.95, 8); b.rope(range(9, (k) => { const q = (k / 8) * TAU, r = 1.45; return [Math.cos(a) * 16.4 - Math.sin(a) * Math.cos(q) * r, 62.2 + Math.sin(q) * r, Math.sin(a) * 16.4 + Math.cos(a) * Math.cos(q) * r]; }), 0.34, GOLD, 0, 5); }
  b.turn([[2.7, 85, GOLD], [4.2, 86, GOLD], [4.2, 87.2, BRONZE], [2.4, 88.4, GOLD], [3, 90, GOLD], [1.5, 91.8, GOLD], [1.2, 93, GOLD], [0, 93]], 14, GOLD); b.rope(range(25, (k) => { const a = (k / 24) * TAU; return [0, 98.6 - Math.cos(a) * 5.8, Math.sin(a) * 5.8]; }), 0.85, GOLD, 0, 7);
  // the dragon: tail at the foot, twice around the cage, neck over the dome
  const turns = 2.06, a0 = 0.34, N = 132, path = range(N + 1, (k) => { const t = k / N, up = Math.max(0, (t - 0.8) / 0.2), y = 15 + 41 * Math.min(1, t / 0.86) ** 1.06 + up * up * 15, r = (y < 56 ? cage(y) + 3 : 20.2) + up * up * 3.2 - 0.4 * (1 - t), a = a0 + turns * TAU * t; return spin(a, r, y); });
  const girth = (t) => (t < 0.6 ? 0.35 + 2.75 * (t / 0.6) ** 0.75 : mix(3.1, 2.05, (t - 0.6) / 0.4)), F = [], sg = 18; let U = null; path.forEach((p, k) => { const t = nm(sub(path[Math.min(N, k + 1)], path[Math.max(0, k - 1)])), o = nm([p[0], 0, p[2]]); U = nm(add(o, t, -dot(o, t))); F.push([p, U, cr(t, U), t]); });
  b.skin(sg, N, (i, j) => { const [p, u, v] = F[j], a = -(i / sg) * TAU, k = girth(j / N) * (1 + 0.06 * ((i + j) % 2 ? 1 : -1) * (Math.cos(a) > -0.3 ? 1 : 0)); return [0, 1, 2].map((q) => p[q] + (u[q] * Math.cos(a) + v[q] * Math.sin(a)) * k); }, (i, j) => { const c = Math.cos(((i + 0.5) / sg) * TAU); return c < -0.35 ? BELLY : (i + j) % 2 ? VERD : VERD2; });
  for (let k = 14; k < N - 3; k += 3) { const [p, u, v, t] = F[k], g = girth(k / N), up = nm(add(u, v, v[1] > 0 ? 0.75 : -0.75)), q = add(p, up, g * 0.86), h = 0.9 + g * 0.72; b.rope([q, add(add(q, up, h * 0.6), t, -h * 0.25), add(add(q, up, h), t, -h * 0.8)], (s) => g * 0.3 * (1 - s) + 0.05, GOLD, 0, 5); }
  // wings, half folded, with bones and skin
  { const k = 90, [p, u, v, t] = F[k], up = [0, 1, 0], out = nm([p[0], 0, p[2]]); for (const s of [-1, 1]) { const T = [t[0] * s, 0, t[2] * s], at = (x, y, o) => add(add(add(p, T, x), up, y), out, o), sh = at(1.2 * s * s, 1.5, 1.8), el = at(8, 12.5, 3.6), tips = [at(20, 10.5, 1.6), at(17.4, 1.5, 0.6), at(11.4, -4.6, 0.9), at(4.6, -5, 1.4)]; b.rope([sh, add(add(sh, sub(el, sh), 0.5), out, 0.9), el], (q) => 1.15 - 0.45 * q, VERD, 0, 7); b.rope([el, add(el, [0, 2.6, 0])], (q) => 0.55 * (1 - q) + 0.05, BONE, 0, 5);
      const ray = tips.map((e) => range(6, (m) => { const q = m / 5; return add(add(el, sub(e, el), q), out, 1.5 * Math.sin(Math.PI * q)); })); for (const r of ray) b.rope(r, (q) => 0.52 * (1 - q) + 0.12, VERD, 0, 5); ray.push(range(6, (m) => add(el, sub(sh, el), m / 5)));
      for (let r = 0; r < ray.length - 1; r++) for (let m = 0; m < 5; m++) { const f = 5, G = (x, q) => { const w = x / f, A = ray[r][q], B = ray[r + 1][q], sag = Math.sin(Math.PI * w) * (q / 5); return add(add(add(A, sub(B, A), w), out, -0.9 * sag), sub(el, add(A, sub(B, A), w)), 0.17 * sag); }; for (let x = 0; x < f; x++) b.quad(G(x, m), G(x + 1, m), G(x + 1, m + 1), G(x, m + 1), m > 3 ? [0.2, 0.055, 0.035] : [0.27, 0.075, 0.042], 0.02); } } }
  // the head, turned to watch the table
  { const [p] = F[N], h = nm(add(nm(sub(path[N], path[N - 5])), [0, -0.45, 0])), out = nm(cr(h, [0, 1, 0])), up = nm(cr(out, h)), at = (x, y, z) => add(add(add(p, h, x), up, y), out, z), sk = [[-1.5, 2, 2, 0], [0.8, 2.6, 2.4, 0.4], [3, 3, 2.6, 0.8], [4.8, 2.6, 2.15, 0.7], [6.8, 1.85, 1.5, 0.3], [8.8, 1.6, 1.25, 0.15], [10.2, 1.35, 1.1, 0.15], [11, 0.5, 0.4, 0]];
    b.skin(12, 7, (i, j) => { const [x, w, H, y] = sk[j], a = -(i / 12) * TAU; return at(x, y + Math.sin(a) * H * (Math.sin(a) < 0 ? 0.5 : 1), Math.cos(a) * w); }, (i, j) => ((i + j) % 2 ? VERD : VERD2)); b.skin(8, 4, (i, j) => { const x = 2 + j * 2, w = [1.9, 1.7, 1.15, 0.9, 0.25][j], a = -(i / 8) * TAU; return at(x, -1.5 - j * 0.42 + Math.sin(a) * 0.62, Math.cos(a) * w); }, VERD2);
    for (const s of [-1, 1]) { b.rope([at(1.6, 2.8, s * 1.7), at(-2, 5, s * 2.9), at(-6, 6.2, s * 3.5), at(-9.4, 8.8, s * 3)], (t) => 0.95 * (1 - t) + 0.1, BONE, 0, 7); b.rope([at(1, 1.2, s * 2.4), at(-1.6, 1.7, s * 4.4), at(-4, 2.6, s * 5.4)], (t) => 0.6 * (1 - t) + 0.06, BONE, 0, 5); b.ball(at(4.5, 2.15, s * 1.75), 0.72, [1, 0.62, 0.08], 1, 8); b.rope([at(2.9, 3.4, s * 1.5), at(4.6, 3.35, s * 1.95), at(6, 2.3, s * 1.6)], 0.42, VERD2, 0, 5); b.ball(at(10, 1.15, s * 0.7), 0.42, VERD, 0, 6); for (const x of [5.6, 7.2, 8.8, 10]) { const w = x < 7 ? 1.45 : 1.1; b.rope([at(x, -0.35, s * w), at(x + 0.15, -1.6, s * w * 0.96)], (t) => 0.26 * (1 - t) + 0.03, BONE, 0, 4); } } }
  candle(b, 0, 0, 15, 7.5, 5.4, 3);
  return b.d;
}
const t3 = (s) => (s ? BRONZE : GOLD);
export const DRAGON_FLAMES = [[0.35, 24.4, 0, 17]];
export function dragonGlass() { const b = new S(); b.skin(32, 12, (i, j) => { const y = 15 + (j / 12) * 38.4; return spin((i / 32) * TAU, cage(y) - 1.3, y); }, (i, j) => (j > 9 || j < 2 ? [1, 0.5, 0.16] : [1, 0.7, 0.32]), 0.5); return b.d; }
