// The look of every surface: shared tiling noise, one painter per material, and the reflection environments.
// core/materials.js owns the TABLE and builds the THREE materials; it calls paint() here the first time a material is used.
// Conventions: 1 texture repeat = `tile` metres. Row 0 of the arrays is v = 0 (bottom of a wall). Colours are painted in sRGB 0..1,
// heights in millimetres, roughness absolute 0..1. Everything wraps, so every texture tiles without a seam.
import * as THREE from '../../vendor/three.js';
import { rng } from '../core/rng.js';

const TAU = Math.PI * 2;
const sm = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const hash = (a, b = 0) => { let t = Math.imul(a + 374761393, 668265263) ^ Math.imul(b + 1274126177, 2246822519); t = Math.imul(t ^ (t >>> 13), 1274126177); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };

// ---- shared noise ---------------------------------------------------------------------------------------------------
// Cubic B-spline interpolation of a periodic random lattice: smooth, isotropic, no grid artefacts, about 1.5 ms per octave at 512.
function taps(N, p) { const i = new Int32Array(N), w = new Float32Array(N * 4); for (let x = 0; x < N; x++) { const f = x * p / N, k = Math.floor(f), t = f - k, t2 = t * t, t3 = t2 * t; i[x] = k; w[x * 4] = (1 - 3 * t + 3 * t2 - t3) / 6; w[x * 4 + 1] = (4 - 6 * t2 + 3 * t3) / 6; w[x * 4 + 2] = (1 + 3 * t + 3 * t2 - 3 * t3) / 6; w[x * 4 + 3] = t3 / 6; } return { i, w }; }
function octave(out, N, px, py, amp, R) {
  const L = new Float32Array(px * py); for (let i = 0; i < L.length; i++) L[i] = (R() * 2 - 1) * amp;
  const X = taps(N, px), Y = taps(N, py), T = new Float32Array(py * N);
  for (let j = 0; j < py; j++) { const o = j * px; for (let x = 0; x < N; x++) { const k = X.i[x], q = x * 4; T[j * N + x] = L[o + (k + px - 1) % px] * X.w[q] + L[o + k] * X.w[q + 1] + L[o + (k + 1) % px] * X.w[q + 2] + L[o + (k + 2) % px] * X.w[q + 3]; } }
  for (let y = 0; y < N; y++) { const k = Y.i[y], q = y * 4, a = ((k + py - 1) % py) * N, b = k * N, c = ((k + 1) % py) * N, d = ((k + 2) % py) * N, w0 = Y.w[q], w1 = Y.w[q + 1], w2 = Y.w[q + 2], w3 = Y.w[q + 3], o = y * N; for (let x = 0; x < N; x++) out[o + x] += T[a + x] * w0 + T[b + x] * w1 + T[c + x] * w2 + T[d + x] * w3; }
}
function normalise(a) { let m = 0, s = 0; for (let i = 0; i < a.length; i++) m += a[i]; m /= a.length; for (let i = 0; i < a.length; i++) { a[i] -= m; s += a[i] * a[i]; } s = 1 / Math.sqrt(s / a.length); for (let i = 0; i < a.length; i++) a[i] *= s; return a; }
const LAYERS = { // [cells across u, cells across v, amplitude]; every field ends up with mean 0 and standard deviation 1
  cloud: [[3, 3, 1], [6, 6, .62], [12, 12, .4], [24, 24, .27], [48, 48, .18], [96, 96, .12]],
  slow: [[2, 2, 1], [4, 4, .6], [7, 7, .28]],                // broad smooth swells for folds in sheets and cloth
  mid: [[14, 14, 1], [28, 28, .7], [56, 56, .5], [112, 112, .36]],
  fine: [[60, 60, 1], [120, 120, .95]],
  grain: [[3, 64, 1], [5, 120, .9], [9, 250, .8]],       // streaks that run along u
  figure: [[2, 6, 1], [4, 13, .4], [9, 28, .12]],        // slow stretched swells: contour lines of this look like cut timber
};
const fieldSets = new Map();
function fields(N) {
  let F = fieldSets.get(N); if (F) return F; F = { N }; fieldSets.set(N, F);
  const lazy = (name, make) => Object.defineProperty(F, name, { configurable: true, get() { const v = make(); Object.defineProperty(F, name, { value: v }); return v; } });
  for (const name in LAYERS) lazy(name, () => { const a = new Float32Array(N * N), R = rng('field-' + name); for (const [px, py, amp] of LAYERS[name]) octave(a, N, Math.min(px, N), Math.min(py, N), amp, R); return normalise(a); });
  lazy('white', () => { const a = new Float32Array(N * N), R = rng('field-white'); for (let i = 0; i < a.length; i++) a[i] = (R() * 2 - 1) * 1.73; return a; });
  // 16 x 16 jittered cells: d1 = distance to nearest point, edge = distance to the cell border, id = cell number, dx/dy = offset from the point (all in cells)
  lazy('cells', () => {
    const G = 16, c = N / G, R = rng('field-cells'), P = new Float32Array(G * G * 2); for (let i = 0; i < P.length; i++) P[i] = .12 + R() * .76;
    const d1 = new Float32Array(N * N), edge = new Float32Array(N * N), id = new Uint8Array(N * N), dx = new Float32Array(N * N), dy = new Float32Array(N * N);
    for (let y = 0; y < N; y++) { const fy = y / c, gy = Math.floor(fy); for (let x = 0; x < N; x++) { const fx = x / c, gx = Math.floor(fx); let a = 9, b = 9, k = 0, ax = 0, ay = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const n = ((gy + j) & 15) * G + ((gx + i) & 15), ox = fx - (gx + i + P[n * 2]), oy = fy - (gy + j + P[n * 2 + 1]), d = ox * ox + oy * oy; if (d < a) { b = a; a = d; k = n; ax = ox; ay = oy; } else if (d < b) b = d; } const o = y * N + x; a = Math.sqrt(a); d1[o] = a; edge[o] = Math.sqrt(b) - a; id[o] = k; dx[o] = ax; dy[o] = ay; } }
    return { d1, edge, id, dx, dy };
  });
  return F;
}
export const releaseNoise = () => { fieldSets.clear(); pools.clear(); if (scratch) { scratch.c.width = scratch.c.height = 1; scratch = null; } };

// ---- the surface being painted ----------------------------------------------------------------------------------------
const pools = new Map(); let scratch = null;
class Surface {
  constructor(N) { this.N = N; this.M = N - 1; const n = N * N; this.r = new Float32Array(n); this.g = new Float32Array(n); this.b = new Float32Array(n); this.h = new Float32Array(n); this.q = new Float32Array(n); }
  begin(tile, base, rough) { this.tile = tile; this.P = this.N / tile; this.mm = tile * 1000 / this.N; const c = rgb(base); this.r.fill(c[0]); this.g.fill(c[1]); this.b.fill(c[2]); this.h.fill(0); this.q.fill(rough); this.usesHeight = false; return this; }
  each(fn) { const { N } = this; for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) fn(i, x, y); }
  mul(i, v) { this.r[i] *= v; this.g[i] *= v; this.b[i] *= v; }
  warm(i, k) { this.r[i] *= 1 + k; this.b[i] *= 1 - k; }
  to(i, c, a) { if (a <= 0) return; this.r[i] += (c[0] - this.r[i]) * a; this.g[i] += (c[1] - this.g[i]) * a; this.b[i] += (c[2] - this.b[i]) * a; }
  set(i, c, v = 1) { this.r[i] = c[0] * v; this.g[i] = c[1] * v; this.b[i] = c[2] * v; }
  // Draw with a 2D canvas in METRES (origin top left, y down, so text reads the right way up on a wall) and lay the result over the surface.
  // relief: mm of height where the ink is opaque; rough: roughness of the ink
  ink(draw, { alpha = 1, relief = 0, rough = null } = {}) {
    const { N, r, g, b, h, q } = this; if (!scratch) { const c = document.createElement('canvas'); scratch = { c, g: c.getContext('2d', { willReadFrequently: true }) }; }
    if (scratch.c.width !== N) scratch.c.width = scratch.c.height = N; const G = scratch.g; G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1; G.clearRect(0, 0, N, N); G.setTransform(this.P, 0, 0, this.P, 0, 0); G.lineCap = 'round'; G.lineJoin = 'round'; draw(G, this);
    const d = G.getImageData(0, 0, N, N).data, whole = new Uint32Array(d.buffer), k = alpha / 255;
    for (let y = 0; y < N; y++) { let s = (N - 1 - y) * N * 4, i = y * N; for (let x = 0; x < N; x++, s += 4, i++) { if (whole[s >> 2] === 0) continue; const a = d[s + 3] * k; r[i] += (d[s] / 255 - r[i]) * a; g[i] += (d[s + 1] / 255 - g[i]) * a; b[i] += (d[s + 2] / 255 - b[i]) * a; h[i] += relief * a; if (rough !== null) q[i] += (rough - q[i]) * a; } }
  }
  // Repeat a drawing on the opposite edges when it crosses the border. rad = how far it reaches from (x, y), metres.
  wrap(G, x, y, rad, fn) { const T = this.tile; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i * T, Y = y + j * T; if (X < -rad || X > T + rad || Y < -rad || Y > T + rad) continue; G.save(); G.translate(X, Y); fn(G); G.restore(); } }
  // Scatter n dots. size [min,max] radius in metres, colours picked at random
  dots(G, R, n, size, colors, alpha = 1, squash = 1) { const T = this.tile; for (let i = 0; i < n; i++) { const r = size[0] + (size[1] - size[0]) * R() ** 2, x = R() * T, y = R() * T, c = colors[Math.floor(R() * colors.length)], a = R() * TAU; G.globalAlpha = alpha * (.5 + .5 * R()); G.fillStyle = c; this.wrap(G, x, y, r, (g) => { g.beginPath(); g.ellipse(0, 0, r, r * (1 - (1 - squash) * R()), a, 0, TAU); g.fill(); }); } G.globalAlpha = 1; }
  // Wandering line: hairline crack, crease, scratch
  crack(G, R, x, y, dir, len, width, color, alpha = 1, wander = .5) { const step = len / 26, pts = [[0, 0]]; let a = dir, px = 0, py = 0; for (let i = 0; i < 26; i++) { a = mix(a, dir, .15) + (R() - .5) * wander; px += Math.cos(a) * step; py += Math.sin(a) * step; pts.push([px, py]); } G.strokeStyle = color; G.globalAlpha = alpha; this.wrap(G, x, y, len, (g) => { for (let i = 1; i < pts.length; i++) { g.lineWidth = width * (.45 + .75 * hash(i, Math.round(x * 991))); g.beginPath(); g.moveTo(...pts[i - 1]); g.lineTo(...pts[i]); g.stroke(); } }); G.globalAlpha = 1; }
  // ---- output
  albedo(o) { // alpha carries roughness for lit materials, or coverage for see-through ones
    const { N, r, g, b, q } = this, px = new Uint32Array(N * N), byte = (v) => (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + .5) | 0); if (o.shade) this.shade(o.shade);
    for (let i = 0; i < px.length; i++) px[i] = byte(r[i]) | byte(g[i]) << 8 | byte(b[i]) << 16 | byte(q[i]) << 24; return new Uint8Array(px.buffer);
  }
  shade(k) { const { N, M, r, g, b, h } = this, s = k / this.mm; for (let y = 0; y < N; y++) { const u = ((y + 1) & M) * N, d = ((y - 1) & M) * N; for (let x = 0; x < N; x++) { let v = 1 - (h[u + x] - h[d + x]) * s - (h[y * N + ((x + 1) & M)] - h[y * N + ((x - 1) & M)]) * s * .5; v = v < .55 ? .55 : v > 1.35 ? 1.35 : v; const i = y * N + x; r[i] *= v; g[i] *= v; b[i] *= v; } } } // baked relief when there is no normal map
  hollow(k) { const { N, M, r, g, b, h } = this; for (let y = 0; y < N; y++) { const u = ((y + 2) & M) * N, d = ((y - 2) & M) * N, c = y * N; for (let x = 0; x < N; x++) { const i = c + x; let v = 1 + (4 * h[i] - h[u + x] - h[d + x] - h[c + ((x + 2) & M)] - h[c + ((x - 2) & M)]) * k; v = v < .5 ? .5 : v > 1.25 ? 1.25 : v; r[i] *= v; g[i] *= v; b[i] *= v; } } } // darken pits, lighten crests
  normals() { const { N, M, h } = this, out = new Uint8Array(N * N * 4), s = 1 / (2 * this.mm); for (let y = 0, k = 0; y < N; y++) { const u = ((y + 1) & M) * N, d = ((y - 1) & M) * N, c = y * N; for (let x = 0; x < N; x++, k += 4) { const nx = (h[c + ((x - 1) & M)] - h[c + ((x + 1) & M)]) * s, ny = (h[d + x] - h[u + x]) * s, l = 127 / Math.sqrt(nx * nx + ny * ny + 1); out[k] = nx * l + 128; out[k + 1] = ny * l + 128; out[k + 2] = l + 128; out[k + 3] = 255; } } return out; }
}

// ---- painters ---------------------------------------------------------------------------------------------------------
const FONT = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif';
const label = (G, text, x, y, size, color, rot = 0, weight = 700) => { G.save(); G.translate(x, y); G.rotate(rot); G.scale(size / 100, size / 100); G.font = `${weight} 100px ${FONT}`; G.textBaseline = 'middle'; G.textAlign = 'center'; G.fillStyle = color; G.fillText(text, 0, 0); G.restore(); };

// Boards 1.22 x 2.44 m standing side by side in a 2.44 m tile, the second one staggered by half a height.
function boards(s, F, R, o) {
  const { cloud, mid, white } = F, { N, M } = s; const edge = rgb(o.edge);
  s.each((i, x, y) => {
    const j = ((y + 201) & M) * N + ((x + 87) & M); s.mul(i, 1 + cloud[i] * .012 + mid[j] * (o.mottle ?? .009) + white[i] * (o.speck ?? .012)); const X = x * s.mm % 1220, col = x * s.mm < 1220 ? 0 : 1, Y = (y * s.mm + col * 1220) % 2440; s.mul(i, col ? 1.012 : .99);
    const e = Math.min(X, 1220 - X), v = Math.min(Y, 2440 - Y); s.mul(i, 1 - .055 * (1 - sm(4, 55, e))); s.h[i] -= 1.4 * (1 - sm(2, 55, e)); if (e < 3.2 || v < 2.6) { s.to(i, edge, .8); s.h[i] -= 2; }
  });
  s.ink((G) => {
    const screw = (x, y) => { G.fillStyle = o.dimple || '#8f8f88'; G.globalAlpha = .5; G.beginPath(); G.arc(x, y, .0085, 0, TAU); G.fill(); G.globalAlpha = 1; G.fillStyle = o.screw || '#3a3c3e'; G.beginPath(); G.arc(x, y, .0046, 0, TAU); G.fill(); };
    if (!o.noScrews) for (let c = 0; c < 2; c++) for (const [dx, pitch] of [[.014, .203], [.4067, .305], [.8133, .305], [1.206, .203]]) for (let y = .05; y < 2.44; y += pitch) screw(c * 1.22 + dx + (R() - .5) * .008, y + (R() - .5) * .025);
    for (const [text, x, y, size, a] of o.print || []) { G.globalAlpha = a; label(G, text, x, y, size, o.inkColor || '#5b6b7c', -Math.PI / 2); } G.globalAlpha = 1;
    s.dots(G, R, o.scuffs ?? 26, [.004, .03], ['#8d8a82', '#a59f92', '#6e6a62'], .13, .3);
    G.strokeStyle = '#4a4d55'; G.lineWidth = .003; G.globalAlpha = .45; for (const x of [.4067, 1.22 + .8133]) { G.beginPath(); G.moveTo(x + .012, .02); G.lineTo(x + .012, .09); G.stroke(); } // stud layout ticks
  });
}
const PAINT = {
  // ---- concrete family
  concrete(s, F, R) {
    const { cloud, mid, fine, white } = F, { N, M } = s, stain = rgb('#74706b'), pale = rgb('#c3c1bc');
    s.each((i, x, y) => { const j = ((y + 190) & M) * N + ((x + 77) & M), k = cloud[j]; s.mul(i, 1 + cloud[i] * .02 + mid[j] * .022 + fine[i] * .022 + white[i] * .016); s.warm(i, k * .005); s.to(i, stain, .1 * sm(.9, 2.4, k + mid[i] * .5)); s.to(i, pale, .13 * sm(1.1, 2.3, -k + mid[i] * .4)); s.h[i] = mid[i] * .3 + fine[i] * .16; });
    s.ink((G) => {
      for (let i = 0; i < 46; i++) { const x = R() * 3, y = R() * 3, r = .25 + R() * .5, a = R() * TAU; G.strokeStyle = R() < .5 ? '#d8d5cf' : '#6f6b66'; G.lineWidth = .02 + R() * .05; G.globalAlpha = .035; s.wrap(G, x, y, r, (g) => { g.beginPath(); g.arc(0, 0, r, a, a + 1.1 + R()); g.stroke(); }); }
      s.dots(G, R, 210, [.003, .0085], ['#5f5c58', '#6d6963', '#54514d'], .75); s.dots(G, R, 34, [.006, .02], ['#d9d6cf', '#cfccc5'], .5, .5);
      s.crack(G, R, .7, 1.1, .5, 1.5, .0045, '#55514c', .5, .7); s.crack(G, R, 2.3, 2.5, 2.2, .9, .004, '#5b5752', .4, .9);
    });
  },
  // Straight off the form: 1.2 m panel joints with fins, cone tie holes on a 600 grid, bug holes, lift line, water runs
  concreteRaw(s, F, R) {
    const { cloud, mid, fine, white, grain } = F, { N, M } = s, dark = rgb('#6b6660'), pale = rgb('#c7c4bc'), rust = rgb('#8a5a38'); const tone = [1.028, .967];
    s.each((i, x, y) => {
      const j = ((y + 140) & M) * N + ((x + 260) & M), X = x * s.mm, Y = y * s.mm, e = Math.min(X % 1200, 1200 - X % 1200), v = Math.min(Y, 2400 - Y), run = grain[x * N + ((y >> 2) & M)], lift = Y - 1420 - cloud[x] * 34 - mid[x] * 9;
      s.mul(i, tone[X < 1200 ? 0 : 1] * (1 + cloud[i] * .036 + mid[j] * .017 + fine[i] * .022 + white[i] * .016 + grain[x * N + y] * .01)); s.warm(i, cloud[j] * .011);
      s.to(i, dark, .2 * sm(.5, 2.2, run + cloud[j] * .7) + .24 * sm(70, 0, lift) * sm(-14, 0, lift) + .17 * sm(1.1, 2.2, cloud[j])); s.to(i, pale, .4 * sm(26, 3, e + mid[i] * 5) + .3 * sm(20, 2, v + mid[i] * 4) + .16 * sm(.8, 2.2, -cloud[j])); if (e < 2.6 || v < 2.6) { s.to(i, dark, .62); s.h[i] += 1.4; }
      s.h[i] += mid[i] * .16 + fine[i] * .14 + (lift < 0 ? .5 * sm(-60, 0, lift) : 0) + (X < 1200 ? .5 : 0);
      const tx = (X + 300) % 600 - 300 - 0, cx = Math.abs((X % 600) - 300), cy = Y % 600 - 300; if (cx < 11 && cy < 0 && hash(X / 600 | 0, Y / 600 | 0) > .55 && tx) s.to(i, rust, .2 * sm(-190, -10, cy) * sm(11, 4, cx + mid[i] * 2));
    });
    s.ink((G) => { s.dots(G, R, 360, [.0024, .0095], ['#4d4a46', '#5a5651', '#46433f'], .85, .75); for (let i = 0; i < 90; i++) { const x = 1.75 + (R() + R() - 1) * .28, y = 2.33 - R() * R() * .2; G.fillStyle = '#4b4844'; G.globalAlpha = .7; s.wrap(G, x, y, .01, (g) => { g.beginPath(); g.arc(0, 0, .002 + R() * .006, 0, TAU); g.fill(); }); } }, { relief: -1.6 });
    s.ink((G) => {
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const x = .3 + a * .6, y = 2.4 - .3 - b * .6, plug = hash(a, b) < .3; G.globalAlpha = .5; G.fillStyle = '#c9c6bf'; G.beginPath(); G.arc(x, y, .023, 0, TAU); G.fill(); G.globalAlpha = 1; G.fillStyle = plug ? '#87837c' : '#35332f'; G.beginPath(); G.arc(x, y, .0165, 0, TAU); G.fill(); if (!plug) { G.fillStyle = '#1e1c1a'; G.beginPath(); G.arc(x, y - .003, .009, 0, TAU); G.fill(); G.strokeStyle = '#b9b6ae'; G.lineWidth = .003; G.beginPath(); G.arc(x, y, .0165, .3, 2.8); G.stroke(); } }
    }, { relief: -4 });
    s.hollow(.05);
  },
  // Power-trowelled floor: burnished swirl, dust, drips, boot scuffs and lift tyre marks. The roughness variation does the work.
  concreteFloor(s, F, R) {
    const { cloud, mid, fine, white } = F, { N, M } = s, dust = rgb('#cbc7be'), damp = rgb('#7f7b76');
    s.each((i, x, y) => { const j = ((y + 90) & M) * N + ((x + 301) & M), c = cloud[i], k = cloud[j]; s.mul(i, 1 + c * .05 + mid[j] * .022 + fine[i] * .014 + white[i] * .012); s.warm(i, k * .012); const d = sm(.35, 1.9, k + mid[i] * .45), w = sm(1.2, 2.3, -k); s.to(i, dust, d * .36); s.to(i, damp, w * .28); s.q[i] = .47 + mid[i] * .05 + c * .035 + d * .3 - w * .1; });
    s.ink((G) => { for (let i = 0; i < 80; i++) { const x = R() * 4, y = R() * 4, r = .32 + R() * .34, a = R() * TAU, n = 2 + Math.floor(R() * 4); G.strokeStyle = R() < .55 ? '#5c5955' : '#dcd9d3'; s.wrap(G, x, y, r + .05, (g) => { for (let k = 0; k < n; k++) { g.lineWidth = .006 + .02 * hash(i, k); g.globalAlpha = .05 + .05 * hash(k, i); g.beginPath(); g.arc(0, 0, r - k * .035, a, a + .9 + hash(i, 9) * 1.6); g.stroke(); } }); } }, { rough: .3 });
    s.ink((G) => {
      for (const o of [0, .74]) { G.strokeStyle = '#3d3b39'; G.lineWidth = .09; G.globalAlpha = .075; s.wrap(G, 1.1, 2 + o, 3, (g) => { g.beginPath(); g.moveTo(-2.4, .5); g.bezierCurveTo(-.8, .3, .3, -.5, 2.6, -.2); g.stroke(); }); }
      for (let i = 0; i < 26; i++) { G.strokeStyle = '#33312f'; G.lineWidth = .006 + R() * .02; G.globalAlpha = .2; const a = R() * TAU, l = .04 + R() * .16; s.wrap(G, R() * 4, R() * 4, .3, (g) => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a) * l * .5, Math.sin(a) * l * .5 + .02, Math.cos(a) * l, Math.sin(a) * l); g.stroke(); }); }
      s.crack(G, R, .4, 3.1, -.5, 2.6, .005, '#4c4945', .55, .6); s.crack(G, R, 3.1, .7, 1.9, 1.3, .004, '#54504b', .45, .8);
    });
    s.ink((G) => { s.dots(G, R, 130, [.003, .017], ['#e9e7e1', '#dedbd3', '#f1efe9'], .85, .5); s.dots(G, R, 22, [.004, .014], ['#7c6a55', '#4f4b47'], .6, .6); for (let i = 0; i < 9; i++) { const x = R() * 4, y = R() * 4; s.wrap(G, x, y, .1, (g) => { for (let k = 0; k < 9; k++) { g.fillStyle = '#e6e3dc'; g.globalAlpha = .7; g.beginPath(); g.arc((hash(i, k) - .5) * .17, (hash(k, i) - .5) * .17, .002 + hash(i * 7, k) * .008, 0, TAU); g.fill(); } }); } }, { rough: .85 });
  },
  concreteWet(s, F, R) { // just placed: strike-off ridges, stone telegraphing through the paste, bleed water standing in the lows
    const { cloud, mid, fine, white, cells } = F, { N, M } = s, dry = rgb('#8f8d88'), water = rgb('#565655');
    s.each((i, x, y) => {
      const wx = x * 3 + mid[i] * 7 + fine[i] * 3 | 0, wy = y * 3 + mid[(i + 4001) % (N * N)] * 7 | 0, k = (wy & M) * N + (wx & M), h = hash(cells.id[k] + (wx >> 9) * 300 + (wy >> 9) * 77, 5), stone = h > .74 ? sm(.52, .1, cells.d1[k]) * (h - .5) * 2 : 0;
      const ridge = Math.sin(TAU * (y / N * 19 + cloud[i] * .4 + mid[i] * .1)); s.h[i] = mid[i] * 1.5 + fine[i] * .85 + ridge * .8 + stone * 2.6 + cloud[i] * 1.6; const lo = sm(-.6, -3, s.h[i]);
      s.mul(i, 1 + cloud[i] * .05 + mid[i] * .05 + fine[i] * .05 + white[i] * .025 + stone * .07); s.to(i, dry, .45 * sm(1.4, 5, s.h[i])); s.to(i, water, .45 * lo); s.q[i] = mix(.56 + white[i] * .03 + mid[i] * .04, .13, lo); s.h[i] *= mix(1, .3, lo);
    });
    s.ink((G) => { for (let i = 0; i < 14; i++) { const x = R() * 3, y = R() * 3, r = .6 + R() * .5, a = R() * TAU; G.strokeStyle = i & 1 ? '#a5a39d' : '#4b4a48'; G.lineWidth = .012; G.globalAlpha = .28; s.wrap(G, x, y, r, (g) => { g.beginPath(); g.arc(0, 0, r, a, a + 1.2); g.stroke(); }); } s.dots(G, R, 90, [.003, .01], ['#8e8b85', '#6b6966', '#575552'], .45, .4); }, { relief: .8 }); s.hollow(.02);
  },
  // ---- timber and board
  // Film of release oil, grey paste, plugs and a nailing pattern on two 1.22 x 2.44 sheets
  ply(s, F, R) {
    const { cloud, mid, fine, white, grain, figure } = F, { N, M } = s, late = rgb('#94673a'), oil = rgb('#7c5930'), paste = rgb('#aaa79f');
    s.each((i, x, y) => {
      const X = x * s.mm, Y = y * s.mm, sh = X < 1220 ? 0 : 1, yy = (y + sh * 170) & M, f = figure[((x * 2 + sh * 97) & M) * N + yy] * 2.1 + grain[((x + 31 * sh) & M) * N + yy] * .1 + mid[i] * .03, band = .5 + .5 * Math.sin(f * 11), j = ((y + 60) & M) * N + ((x + 210) & M);
      s.mul(i, (sh ? 1.035 : .97) * (1 + cloud[i] * .025 + white[i] * .018 + grain[x * N + y] * .035)); s.to(i, late, .34 * band ** 3 + .05 * sm(.8, 2, grain[x * N + yy]));
      s.to(i, oil, .42 * sm(.5, 1.9, cloud[j] + mid[i] * .3)); s.to(i, paste, .5 * sm(.85, 1.9, -cloud[j] + mid[j] * .5 + fine[i] * .2)); const e = Math.min(X % 1220, 1220 - X % 1220), v = Math.min(Y, 2440 - Y), d = Math.min(e, v); s.mul(i, 1 - .13 * sm(45, 3, d + mid[i] * 8)); if (d < 2.6) s.set(i, [.16, .12, .09]);
    });
    s.ink((G) => {
      for (let i = 0; i < 9; i++) { const x = .1 + R() * 2.24, y = R() * 2.44, l = .035 + R() * .03; G.globalAlpha = .75; s.wrap(G, x, y, .1, (g) => { g.fillStyle = '#d3ad74'; g.strokeStyle = '#6f4c29'; g.lineWidth = .0035; g.beginPath(); g.ellipse(0, 0, l * .38, l, 0, 0, TAU); g.fill(); g.stroke(); }); }
      for (let i = 0; i < 7; i++) { const x = R() * 2.44, y = R() * 2.44; s.wrap(G, x, y, .05, (g) => { for (let k = 4; k > 0; k--) { g.globalAlpha = .4; g.fillStyle = k % 2 ? '#5d3c20' : '#8a5f35'; g.beginPath(); g.ellipse(0, 0, .005 * k, .009 * k, .1, 0, TAU); g.fill(); } }); }
      for (let c = 0; c < 2; c++) for (const [dx, p] of [[.022, .305], [.61, .61], [1.198, .305]]) for (let y = .03; y < 2.44; y += p) { const x = c * 1.22 + dx + (R() - .5) * .012, yy = y + (R() - .5) * .03; G.globalAlpha = .55; G.fillStyle = '#6b4a2a'; G.beginPath(); G.arc(x, yy, .0095, 0, TAU); G.fill(); G.globalAlpha = 1; G.fillStyle = '#55585a'; G.beginPath(); G.arc(x, yy, .0055, 0, TAU); G.fill(); G.fillStyle = '#1f1f1f'; G.fillRect(x - .0022, yy - .0022, .0044, .0044); }
      s.dots(G, R, 120, [.003, .018], ['#b4b1a9', '#9e9b94', '#c2bfb7'], .7, .5); G.globalAlpha = .4; G.strokeStyle = '#26323f'; G.lineWidth = .003; G.beginPath(); G.moveTo(0, .92); G.lineTo(2.44, .92); G.stroke(); // chalk line
    });
  },
  lumber(s, F, R) { // spruce: growth lines along u, knots that bend them, mill stamp, dirt
    const { cloud, mid, white, grain, figure } = F, { N, M } = s, late = rgb('#a5743c'), grey = rgb('#a69a88'); const T = 1.2, knots = Array.from({ length: 11 }, () => [R() * T, R() * T, .007 + R() * .012]);
    const bend = new Float32Array(N * N); for (const [kx, ky, kr] of knots) for (let j = -26; j <= 26; j++) for (let i = -60; i <= 60; i++) { const dx = i / 60 * kr * 9, dy = j / 26 * kr * 5, x = Math.round((kx + dx) * s.P) & M, y = Math.round((ky + dy) * s.P) & M; bend[y * N + x] = Math.sign(dy || 1) * Math.exp(-(dx * dx) / (kr * kr * 7)) * Math.exp(-Math.abs(dy) / (kr * 1.7)) * 1.6; }
    s.each((i, x, y) => { const f = y / N * 118 + figure[i] * 3.4 - bend[i] * 2.2, l = (.5 + .5 * Math.sin(TAU * f)) ** 3, j = ((y + 133) & M) * N + ((x + 40) & M); s.mul(i, 1 + cloud[i] * .03 + figure[j] * .035 + white[i] * .02 + grain[i] * .045); s.to(i, late, .3 * l + .1 * sm(.6, 2, grain[j])); s.to(i, grey, .3 * sm(.6, 2.2, cloud[j] + mid[i] * .3)); });
    s.ink((G) => { for (const [x, y, r] of knots) s.wrap(G, x, T - y, .05, (g) => { for (let k = 5; k > 0; k--) { g.globalAlpha = .5; g.fillStyle = k % 2 ? '#573518' : '#8b5a2c'; g.beginPath(); g.ellipse(0, 0, r * k / 5 * 1.25, r * k / 5, .2, 0, TAU); g.fill(); } }); for (let i = 0; i < 5; i++) { G.globalAlpha = .4; label(G, i % 2 ? 'S-P-F  No.2  KD-HT' : 'SPF  STUD  S-DRY', R() * 1, .1 + i * .24, .022, '#3b2a3c'); } for (let i = 0; i < 12; i++) s.crack(G, R, R() * T, R() * T, 0, .1 + R() * .2, .0022, '#5f3f20', .5, .05); s.dots(G, R, 40, [.002, .01], ['#a9a69e', '#6f5a40'], .45, .4); });
  },
  osb(s, F, R) {
    const { cloud, white, fine } = F, tones = ['#d3ac6c', '#c79c58', '#b5874a', '#dcb97d', '#a77a40', '#cda362', '#e0c088', '#96692f'];
    s.ink((G) => { for (let i = 0; i < 2300; i++) { const x = R() * 1.22, y = R() * 1.22, l = .03 + R() * .08, w = .008 + R() * .018, a = (R() + R() - 1) * 1.5 + (R() < .3 ? 1.57 : 0), t = tones[Math.floor(R() * tones.length)], sk = (R() - .5) * .02; s.wrap(G, x, y, .1, (g) => { g.rotate(a); g.globalAlpha = .9; g.fillStyle = '#5f4120'; g.beginPath(); g.moveTo(-l / 2, -w / 2 + .0022); g.lineTo(l / 2, -w / 2 + sk + .0022); g.lineTo(l / 2 - sk, w / 2 + .0026); g.lineTo(-l / 2 + sk, w / 2 + .0026); g.fill(); g.fillStyle = t; g.beginPath(); g.moveTo(-l / 2, -w / 2); g.lineTo(l / 2, -w / 2 + sk); g.lineTo(l / 2 - sk, w / 2); g.lineTo(-l / 2 + sk, w / 2); g.fill(); g.globalAlpha = .25; g.strokeStyle = '#7a5427'; g.lineWidth = .0014; g.beginPath(); g.moveTo(-l * .4, w * .1); g.lineTo(l * .4, w * .1); g.stroke(); }); } });
    s.each((i) => s.mul(i, .97 + cloud[i] * .03 + fine[i] * .025 + white[i] * .03));
  },
  wood(s, F) { // clear-coated flat-cut veneer, grain running up the door
    const { cloud, mid, white, grain, figure } = F, { N, M } = s, late = rgb('#7d4f28'), pale = rgb('#c2935f');
    s.each((i, x, y) => { const leaf = Math.floor(x / N * 3), yy = (y + leaf * 170) & M, f = figure[((x + 61 * leaf) & M) * N + yy], b = (.5 + .5 * Math.sin(f * 17 + grain[x * N + y] * .5)) ** 2, fl = grain[((x * 2) & M) * N + ((y * 3) & M)]; s.mul(i, (.985 + leaf * .016) * (1 + cloud[i] * .025 + white[i] * .014 + grain[x * N + y] * .05)); s.to(i, late, .24 * b * (.6 + .4 * sm(-1, 1, mid[i])) + .3 * sm(1, 2.2, fl)); s.to(i, pale, .16 * (1 - b)); s.q[i] = .42 + mid[i] * .02 + .1 * sm(1, 2.2, fl); });
  },
  gypsum(s, F, R) { boards(s, F, R, { edge: '#6e6c66', print: [['FIRE RATED  TYPE X  15.9 mm (5/8 in)', 1.165, 1.2, .034, .5], ['GYPSUM WALLBOARD  TYPE X', 2.385, .5, .034, .45], ['LOT 0926  B2', 2.385, 1.75, .026, .4]] }); },
  gypsumGreen(s, F, R) { boards(s, F, R, { edge: '#5f6d5c', inkColor: '#3f5c49', print: [['MOULD + MOISTURE RESISTANT  TYPE X', 1.165, 1.2, .034, .55], ['WET AREA BOARD  15.9 mm', 2.385, .5, .034, .5]] }); },
  sheathing(s, F, R) { // yellow glass-mat boards: fibre mat texture, repeated stencil, screws with bright heads
    const { white, fine, grain } = F, { N } = s; boards(s, F, R, { edge: '#6f5714', mottle: .02, speck: .035, screw: '#d5d8da', dimple: '#8f7424', inkColor: '#2f2a18', print: [['GLASS-MAT SHEATHING  EXTERIOR', .2, .62, .046, .7], ['TYPE X  15.9 mm', .2, 1.75, .046, .7], ['THIS SIDE OUT', 1.42, .62, .046, .7], ['GLASS-MAT SHEATHING  EXTERIOR', 1.42, 1.75, .046, .7]] });
    const pale = rgb('#efd27a'); s.each((i, x, y) => { s.to(i, pale, .07 * sm(.8, 2.2, grain[i]) + .07 * sm(.8, 2.2, grain[x * N + y]) + .1 * sm(1.1, 1.6, white[i])); s.mul(i, 1 + fine[i] * .025 + white[i] * .015); });
  },
  shaftliner(s, F, R) {
    const { cloud, mid, white } = F; s.each((i, x) => { const X = x * s.mm, e = Math.min(X, 600 - X); s.mul(i, (1 + cloud[i] * .014 + mid[i] * .012 + white[i] * .014) * (1 - .1 * sm(22, 3, e))); if (e < 2.4) s.set(i, [.25, .28, .33]); });
    s.ink((G) => { G.globalAlpha = .6; label(G, 'SHAFT LINER  25.4 mm (1 in)', .06, .3, .024, '#31455c', -Math.PI / 2); s.dots(G, R, 9, [.003, .012], ['#dcdcd6', '#6f7d8d'], .3, .5); });
  },
  taped(s, F, R) { // first coats of mud over joints and screw rows, paper still showing between
    const { cloud, mid, fine, white, grain } = F, { N, M } = s, mud = rgb('#eeece5'), wet = rgb('#d3d0c6');
    s.each((i, x, y) => {
      const X = x * s.mm, Y = y * s.mm, j = ((y + 99) & M) * N + ((x + 201) & M), col = X < 1220 ? 0 : 1, e = Math.min(X % 1220, 1220 - X % 1220), Yb = (Y + col * 1220) % 2440, v = Math.min(Yb, 2440 - Yb), wob = mid[j] * 13 + fine[i] * 5; const tone = 1 + cloud[i] * .01 + mid[j] * .01 + white[i] * .011;
      const m = Math.max(sm(128, 104, e + wob * .8), sm(205, 170, v + wob * 1.3) * .95), ridge = sm(5, 0, Math.abs(e - 74 + mid[j] * 6)) * .5; s.mul(i, tone); s.to(i, mud, m * (.93 + grain[x * N + y] * .035)); s.to(i, wet, m * .25 * sm(.8, 2, cloud[j])); s.h[i] = m * 1.1 + ridge * .3; if (e < 26) s.mul(i, 1 - .025 * sm(26, 22, e));
    });
    s.ink((G) => { for (let c = 0; c < 2; c++) for (const dx of [.4067, .8133]) for (let y = .05; y < 2.44; y += .305) { const x = c * 1.22 + dx + (R() - .5) * .014, yy = y + (R() - .5) * .03, a = (R() - .5) * .7, w = .024 + R() * .012, h = .042 + R() * .02; s.wrap(G, x, yy, .1, (g) => { g.rotate(a); g.fillStyle = '#efede6'; g.globalAlpha = .92; g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, TAU); g.fill(); g.globalAlpha = .5; g.beginPath(); g.ellipse(.004, h * .7, w * .8, h * .55, 0, 0, TAU); g.fill(); g.strokeStyle = '#c9c6bb'; g.lineWidth = .0022; g.globalAlpha = .6; g.beginPath(); g.moveTo(-w * .85, -h * .5); g.lineTo(-w * .85, h * .5); g.stroke(); }); } s.dots(G, R, 14, [.003, .012], ['#f2f0ea'], .7, .5); }, { relief: .6 });
  },
  // ---- tintable coatings: average close to white so vertex tints read true
  paint(s, F) { const { cloud, mid, fine, white } = F; s.each((i) => { s.mul(i, .972 + cloud[i] * .006 + mid[i] * .004 + fine[i] * .011 + white[i] * .007); s.h[i] = fine[i] * .05; }); },
  metal(s, F, R) {
    const { cloud, mid, fine, white } = F, { N, M } = s; s.each((i, x, y) => { const j = ((y + 77) & M) * N + ((x + 31) & M); s.mul(i, .955 + cloud[i] * .012 + fine[i] * .007 + white[i] * .006 - .02 * sm(1.1, 2.4, cloud[j] + mid[i] * .4)); s.q[i] = .42 + cloud[j] * .04 + mid[i] * .025; });
    s.ink((G) => { for (let i = 0; i < 26; i++) s.crack(G, R, R(), R(), R() * TAU, .03 + R() * .16, .0018, R() < .75 ? '#ffffff' : '#a9a7a3', .14, .08); s.dots(G, R, 12, [.002, .006], ['#aaa49d', '#bab4ac'], .09, .4); }, { rough: .6 });
  },
  plastic(s, F) { const { cloud, fine, white } = F; s.each((i) => { s.mul(i, .968 + cloud[i] * .008 + white[i] * .006); s.q[i] = .5 + fine[i] * .03 + cloud[i] * .03; }); },
  fabric(s, F) { const { cloud, slow, white } = F; s.each((i, x, y) => { const t = ((x + y) & 3) < 2 ? .035 : -.035; s.mul(i, .95 + t + ((x & 1) ? .012 : -.012) + white[i] * .022 + cloud[i] * .012 + slow[i] * .02); }); },
  skin(s, F) { const { cloud, mid, white } = F; s.each((i) => { s.mul(i, .972 + cloud[i] * .01 + white[i] * .008); const k = mid[i] * .012 + .012; s.g[i] *= 1 - k; s.b[i] *= 1 - k * 1.2; }); },
  rubber(s, F, R) { const { cloud, mid, white } = F, dust = rgb('#7b766d'); s.each((i) => { s.mul(i, 1 + mid[i] * .06 + white[i] * .06); s.to(i, dust, .06 + .07 * sm(-1, 2.2, cloud[i] + mid[i] * .6)); }); s.ink((G) => { for (let i = 0; i < 16; i++) s.crack(G, R, R() * .5, R() * .5, R() * TAU, .02 + R() * .06, .0016, '#77746e', .3, .1); }); },
  dark(s, F) { const { cloud, mid, white } = F, dust = rgb('#5c5a56'); s.each((i) => { s.mul(i, 1 + mid[i] * .05 + white[i] * .05); s.to(i, dust, .13 * sm(.4, 2.2, cloud[i])); }); },
  white(s, F) { const { cloud, mid, fine } = F; s.each((i) => { s.mul(i, .985 + cloud[i] * .007 + fine[i] * .004); s.q[i] = .42 + cloud[i] * .04 + mid[i] * .02; }); },
  // ---- metals
  galv(s, F, R) { spangle(s, F, 3, .075, .1); s.ink((G) => { for (let i = 0; i < 12; i++) s.crack(G, R, R(), R(), R() * TAU, .05 + R() * .2, .0025, '#eef1f2', .4, .05); s.dots(G, R, 9, [.004, .016], ['#e6e8e6', '#8a8c88'], .3, .4); }, { rough: .5 }); },
  stud(s, F, R) { spangle(s, F, 4, .05, .08); s.ink((G) => { for (let i = 0; i < 10; i++) s.crack(G, R, R() * .6, R() * .6, (R() - .5) * .3 + (i & 1) * 1.57, .05 + R() * .2, .0016, '#edf0f1', .35, .03); s.dots(G, R, 6, [.003, .009], ['#7f8486', '#e3e5e4'], .3, .4); }, { rough: .52 }); },
  ductGalv(s, F, R) { // large spangle, a seam every 1.2 m with grey sealant smeared over it
    spangle(s, F, 2, .07, .1); const { mid, fine } = F, seal = rgb('#8d9294'); s.each((i, x, y) => { const X = x * s.mm, Y = y * s.mm, e = Math.min(X, 1200 - X); const m = sm(30, 20, e + mid[i] * 5); s.to(i, seal, m * .8); s.q[i] = mix(s.q[i], .72, m); s.h[i] = m * (1 + fine[i] * .5); if (e < 3) { s.mul(i, .8); s.h[i] += 2; } if (Math.min(Y, 1200 - Y) < 3) s.mul(i, .84); });
    s.ink((G) => { for (let i = 0; i < 20; i++) s.crack(G, R, R() * 1.2, R() * 1.2, R() * TAU, .04 + R() * .22, .0022, R() < .7 ? '#f2f5f6' : '#7d8285', .4, .06); s.dots(G, R, 12, [.004, .02], ['#dfe1df'], .25, .4); }, { rough: .55 });
  },
  deck(s, F) { // 38 mm composite deck: six 150 mm flutes per 0.9 m, running along v
    spangle(s, F, 4, .05, .09); const { cloud, mid } = F, { N } = s, dk = rgb('#585d60');
    s.each((i, x, y) => { const p = (x * 900 / N) % 150, up = sm(56, 73, p) * sm(150, 133, p), wall = up * (1 - up) * 4; s.h[i] = up * 24; s.mul(i, mix(1.03, .7, up) * (1 - wall * .22)); s.to(i, dk, .12 * sm(.6, 2, cloud[i])); const groove = Math.min(Math.abs(p - 28), Math.abs(p - 103)); if (groove < 3) { s.h[i] -= 1.5; s.mul(i, .93); } if (x * 900 / N < 3) s.mul(i, .55); s.q[i] += mid[i] * .02; if (Math.abs(p - 103) < 9 && (y * 900 / N) % 75 < 26) s.h[i] += 1.6; });
  },
  steelRed(s, F, R) { const { cloud, mid, fine, white } = F, { N, M } = s, chalk = rgb('#9c6f62'), rust = rgb('#58301f'); s.each((i, x, y) => { const j = ((y + 120) & M) * N + ((x + 55) & M); s.mul(i, 1 + cloud[i] * .045 + mid[i] * .03 + fine[i] * .025 + white[i] * .025); s.to(i, chalk, .3 * sm(.4, 2.2, cloud[j])); s.to(i, rust, .3 * sm(1.3, 2.3, -cloud[j] + mid[i] * .4)); }); s.ink((G) => { for (let i = 0; i < 13; i++) s.crack(G, R, R(), R(), R() * TAU, .03 + R() * .1, .003, R() < .4 ? '#93908d' : '#4a2a1e', .4, .1); s.dots(G, R, 26, [.002, .008], ['#4c2c20', '#8d7469'], .4, .4); }); },
  steelGrey(s, F, R) { const { cloud, mid, fine, white } = F; s.each((i) => { s.mul(i, 1 + cloud[i] * .045 + mid[i] * .025 + fine[i] * .02 + white[i] * .015); s.q[i] = .55 + cloud[i] * .05 + mid[i] * .04; }); s.ink((G) => { for (let i = 0; i < 14; i++) s.crack(G, R, R(), R(), R() * TAU, .03 + R() * .14, .003, '#b9bdc0', .4, .08); s.dots(G, R, 14, [.002, .008], ['#6a4a36', '#c9ccce'], .45, .5); }); },
  rebar(s, F) { // pipe UVs: u around, v along. Transverse ribs every 9.4 mm, mill scale and flash rust
    const { cloud, mid, fine, white } = F, { N, M } = s, scale = rgb('#45383a'), bright = rgb('#9c6440'); s.each((i, x, y) => { const j = ((y + 60) & M) * N + ((x + 111) & M), a = (y * 32 / N + Math.sin(x / N * TAU * 6) * .16) % 1, rib = sm(.24, .1, Math.abs(((a + 1) % 1) - .5)); s.h[i] = rib * 1.3 + mid[i] * .1; s.mul(i, (.86 + rib * .3) * (1 + mid[i] * .08 + fine[i] * .07 + white[i] * .04)); s.to(i, scale, .45 * sm(.1, 1.7, cloud[i])); s.to(i, bright, .42 * sm(.2, 1.8, -cloud[j] + mid[i] * .4)); });
  },
  rust(s, F) { const { cloud, mid, fine, white, grain } = F, { N, M } = s, dk = rgb('#3f2a20'), or = rgb('#a0673c'); s.each((i, x, y) => { const j = ((y + 40) & M) * N + ((x + 150) & M); s.mul(i, 1 + mid[i] * .09 + fine[i] * .07 + white[i] * .05); s.to(i, dk, .6 * sm(0, 1.8, cloud[i] + mid[j] * .5)); s.to(i, or, .5 * sm(.2, 1.9, mid[j] * .7 - cloud[j]) + .16 * sm(.8, 2, grain[x * N + y])); }); },
  stainless(s, F, R) { const { cloud, grain, white } = F, { N, M } = s; s.each((i, x, y) => { const g = grain[i] * .6 + grain[((y * 3) & M) * N + ((x + 77) & M)] * .5; s.mul(i, .99 + g * .028 + white[i] * .01 + cloud[i] * .008); s.q[i] = .27 + g * .035 + cloud[i] * .03; }); s.ink((G) => s.dots(G, R, 7, [.008, .02], ['#aab0b3'], .12, .5), { rough: .42 }); },
  aluminium(s, F, R) { const { cloud, grain, white, mid } = F; s.each((i) => { s.mul(i, .98 + grain[i] * .016 + white[i] * .008 + cloud[i] * .012); s.q[i] = .36 + grain[i] * .02 + mid[i] * .025; }); s.ink((G) => { for (let i = 0; i < 10; i++) s.crack(G, R, R(), R(), R() * TAU, .04 + R() * .1, .002, '#fafcfc', .35, .06); }); },
  copper(s, F, R) { const { cloud, mid, white, grain } = F, { N, M } = s, tarn = rgb('#6b3d24'), pink = rgb('#d79a78'); s.each((i, x, y) => { const j = ((y + 30) & M) * N + ((x + 60) & M), t = sm(.1, 1.9, cloud[i] + mid[j] * .4); s.mul(i, 1 + white[i] * .015 + grain[x * N + y] * .03); s.to(i, tarn, .1 * t); s.to(i, pink, .22 * sm(.5, 2, -cloud[j])); s.q[i] = .27 + t * .16 + mid[i] * .03; }); s.ink((G) => s.dots(G, R, 8, [.004, .012], ['#5c3320', '#7d8f7c'], .3, .4), { rough: .6 }); },
  pipeBlack(s, F) { const { cloud, mid, fine, white, grain } = F, { N } = s, gr = rgb('#5b5a59'), rust = rgb('#6a4630'); s.each((i, x, y) => { s.mul(i, 1 + mid[i] * .08 + fine[i] * .05 + white[i] * .04 + grain[x * N + y] * .05); s.to(i, gr, .28 * sm(.5, 2, cloud[i])); s.to(i, rust, .2 * sm(1.4, 2.4, -cloud[i] + mid[i] * .3)); s.q[i] = .5 + cloud[i] * .06 + mid[i] * .05; }); },
  castIron(s, F) { const { cloud, mid, fine, white } = F, br = rgb('#5e4c40'); s.each((i) => { s.h[i] = mid[i] * .35 + fine[i] * .35; s.mul(i, 1 + fine[i] * .1 + mid[i] * .07 + white[i] * .06); s.to(i, br, .3 * sm(.7, 2.2, cloud[i])); }); },
  foil(s, F, R) { // foil-scrim-kraft jacket: soft crumple, long wrinkles and the diamond scrim pressing through
    const { cells: c, slow, cloud, mid, white } = F, { N, M } = s; s.each((i, x, y) => {
      const wx = (x + mid[i] * 4) & M, wy = (y + cloud[i] * 5) & M, a = wy * N + wx, k = ((wy * 2) & M) * N + ((wx * 2) & M), p = c.id[a], b = c.id[k] + 256, wr = sm(.16, 0, Math.abs(slow[i] * .8 + cloud[i] * .35)) + sm(.12, 0, Math.abs(slow[(i + 7000) % (N * N)] - .4 + cloud[i] * .3)) * .7;
      s.h[i] = (c.dx[a] * (hash(p, 1) - .5) + c.dy[a] * (hash(p, 2) - .5)) * 3.6 + (c.dx[k] * (hash(b, 1) - .5) + c.dy[k] * (hash(b, 2) - .5)) * 1.3 + slow[i] * 3 + cloud[i] * .7 + mid[i] * .12 + wr * 1.5;
      const u = x / N * 40, v = y / N * 40, d = Math.min(Math.abs(((u + v) % 1) - .5), Math.abs(((u - v + 80) % 1) - .5)), t = sm(.14, .04, d); s.h[i] += t * .3; s.mul(i, .965 + (hash(p, 3) - .5) * .04 + white[i] * .008 - t * .06); s.q[i] = .28 + hash(b, 4) * .07 + t * .09; });
  },
  // ---- soft and sprayed
  insulation(s, F, R) { // glass-fibre batt: soft tufts under a tangle of fibres
    const { cloud, mid, fine, white } = F, { N, M } = s, deep = rgb('#cf8697'), pale = rgb('#f7dfe2'); s.each((i, x, y) => { const j = ((y + 70) & M) * N + ((x + 44) & M), tuft = mid[i] * .75 + cloud[j] * .35; s.h[i] = tuft * 3.4 + fine[i] * .3; s.mul(i, 1 + fine[i] * .025 + white[i] * .025); s.to(i, deep, .5 * sm(.1, -1.9, tuft)); s.to(i, pale, .4 * sm(.1, 1.8, tuft)); });
    s.ink((G) => { for (let i = 0; i < 1700; i++) { const x = R() * .6, y = R() * .6, a = R() * TAU, l = .015 + R() * .05, b = (R() - .5) * .05; G.globalAlpha = .26; G.strokeStyle = R() < .6 ? '#fdeef0' : '#c07a8d'; G.lineWidth = .0012; s.wrap(G, x, y, .07, (g) => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a) * l * .5 + b, Math.sin(a) * l * .5 - b, Math.cos(a) * l, Math.sin(a) * l); g.stroke(); }); } }, { relief: .5 }); s.hollow(.014);
  },
  mineralwool(s, F, R) {
    const { mid, fine, white, grain, cloud } = F, dk = rgb('#6f6642'), lt = rgb('#c9bf8f'); s.each((i) => { s.h[i] = grain[i] * 1.3 + mid[i] * 1.6; s.mul(i, 1 + fine[i] * .05 + white[i] * .06 + cloud[i] * .03); s.to(i, dk, .45 * sm(.2, 2, -grain[i] + mid[i] * .4)); s.to(i, lt, .35 * sm(.5, 2, grain[i])); });
    s.ink((G) => { for (let i = 0; i < 420; i++) { const x = R() * .6, y = R() * .6, l = .02 + R() * .05; G.globalAlpha = .3; G.strokeStyle = R() < .5 ? '#d8cfa2' : '#5f5636'; G.lineWidth = .0012; s.wrap(G, x, y, .08, (g) => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, (R() - .5) * .012, l, (R() - .5) * .01); g.stroke(); }); } });
  },
  fireproof(s, F) { // cementitious spray: lumps on lumps, overspray speckle
    const { cells: c, mid, fine, white, cloud } = F, { N, M } = s, sh = rgb('#625f5a'), lt = rgb('#b7b3ab'); const wrap2 = N * N - 1; s.each((i, x, y) => { const wx = mid[(i + 5003) & wrap2] * 5 + fine[i] * 2, wy = mid[(i + 20011) & wrap2] * 5 + fine[(i + 777) & wrap2] * 2, a = ((y + wy) & M) * N + ((x + wx) & M), b = ((y * 3 + wx * 2) & M) * N + ((x * 3 + wy * 2) & M), big = sm(.62, .05, c.d1[a]) * hash(c.id[a], 3), small = sm(.6, .1, c.d1[b]) * hash(c.id[b], 4); s.h[i] = big * 9 + small * 4.2 + mid[i] * 2 + fine[i] * 1.1 + white[i] * .25; s.mul(i, 1 + white[i] * .055 + fine[i] * .05 + cloud[i] * .045); s.to(i, lt, .35 * sm(3.5, 9, s.h[i])); s.to(i, sh, .4 * sm(1.6, -3, s.h[i])); }); s.hollow(.014);
  },
  firestop(s, F, R) { const { mid, cloud, white, grain } = F; s.each((i) => { s.h[i] = mid[i] * .5 + grain[i] * .5; s.mul(i, 1 + mid[i] * .05 + cloud[i] * .05 + white[i] * .02 + grain[i] * .04); }); s.ink((G) => { for (let i = 0; i < 10; i++) s.crack(G, R, R() * .3, R() * .3, (R() - .5) * .5, .05 + R() * .1, .003, '#7f1812', .3, .1); s.dots(G, R, 12, [.001, .003], ['#d8463c', '#e9e2d6'], .5); }); },
  // ---- sheets, nets, glass (alpha = coverage)
  tarp(s, F, R) { // woven poly tarp: slack billows and the grid of creases from being folded in the packet
    const { slow, cloud, mid, white, figure } = F, { N, M } = s; s.each((i, x, y) => { const cx = Math.abs(((x * 3 / N + slow[y * N] * .012 + .5) % 1 + 1) % 1 - .5), cy = Math.abs(((y * 3 / N + slow[x] * .012 + .5) % 1 + 1) % 1 - .5), cr = Math.max(sm(.02, 0, cx) * ((x * 3 / N + .5 | 0) & 1 ? 1 : -1), sm(.02, 0, cy)); s.h[i] = slow[i] * 13 + figure[((x * 2) & M) * N + y] * 2.2 + cloud[i] * 1.3 + mid[i] * .2 + cr * 3.2; s.mul(i, .955 + ((((x >> 1) ^ (y >> 1)) & 1) ? .018 : -.018) + white[i] * .012 + slow[i] * .014 + Math.abs(cr) * .025); });
    s.ink((G) => { for (let i = 0; i < 7; i++) s.crack(G, R, R() * 1.5, R() * 1.5, R() * TAU, .1 + R() * .25, .004, '#ffffff', .3, .25); }, { relief: 1.2 });
  },
  poly(s, F, R) { // 6 mil sheeting: hanging drapes, pack creases, dust haze
    const { slow, cloud, mid, figure, white } = F, { N, M } = s; s.each((i, x, y) => { const d = figure[((x * 2 + 40) & M) * N + y] + slow[i] * .35, e = figure[((x * 5) & M) * N + ((y + 130) & M)] * .5 + slow[i] * .3, cx = Math.abs((x * 4 / N + .5) % 1 - .5), cy = Math.abs((y * 2 / N + .5) % 1 - .5), cr = Math.max(sm(.012, 0, cx), sm(.006, 0, cy)); const crest = sm(.7, 2.1, d) * .75 + sm(.9, 1.7, e) * .35; s.h[i] = d * 13 + e * 5 + slow[i] * 6 + cloud[i] * .7 + cr * 2.4; s.mul(i, .95 + crest * .05); s.q[i] = .6 + crest * .28 + cr * .16 + cloud[i] * .035 + mid[i] * .012 + white[i] * .01; });
    s.ink((G) => { for (let i = 0; i < 16; i++) s.crack(G, R, R() * 2, R() * 2, 1.57 + (R() - .5) * 1.4, .15 + R() * .5, .005, '#ffffff', .4, .22); }, { relief: 2, rough: 1 });
  },
  shrinkwrap(s, F) { const { cloud, grain, mid } = F, { N, M } = s; s.each((i, x, y) => { const d = ((y * 2 + x) & M) * N + ((x + (y >> 1)) & M), t = sm(.5, 2.1, grain[d]), u = sm(.18, 0, Math.abs(cloud[i] + mid[i] * .2)); s.h[i] = grain[d] * .9 + cloud[i] * 3; s.mul(i, .95 + t * .06); s.q[i] = .5 + t * .4 + u * .35 + cloud[i] * .05; }); },
  glass(s, F, R) { const { cloud, mid, grain } = F, { N, M } = s; s.each((i, x, y) => { const j = ((y + 121) & M) * N + ((x + 18) & M); s.q[i] = .72 + .16 * sm(.4, 2.2, cloud[i]) + .1 * sm(1, 2.4, grain[x * N + y]) + mid[j] * .015; }); s.ink((G) => s.dots(G, R, 60, [.003, .009], ['#e8ecec'], .5, .5), { rough: 1 }); },
  glassDark(s, F) { const { cloud, mid, slow } = F; s.each((i) => { s.h[i] = slow[i] * 9; s.mul(i, 1 + cloud[i] * .03); s.q[i] = .07 + .05 * sm(.4, 2, cloud[i] + mid[i] * .3); }); },
  chainlink(s) { // 53 mm mesh: eight diamonds per 0.6 m, each wire hooks its neighbour at the knuckle
    const { N } = s, n = 8, w = .062; s.each((i, x, y) => { const u = x / N * n, v = y / N * n, wob = Math.sin(v * TAU) * .02, a = Math.abs(((u + v + wob) % 1 + 1) % 1 - .5), b = Math.abs(((u - v - wob) % 1 + 1) % 1 - .5), d = Math.min(a, b) * .7071, e = sm(w * .72, w * .38, d), k = 1 - Math.min(1, d / (w * .6)); s.q[i] = e; s.mul(i, .5 + .62 * k + (a < b ? .05 : -.05)); }); },
  debrisNet(s, F) { const { N } = s, { cloud, white } = F; s.each((i, x, y) => { const p = N / 64, a = Math.abs((x % p) - p / 2) / p, b = Math.abs((y % p) - p / 2) / p, hem = sm(26, 18, Math.min(y, N - y) * s.mm); const k = Math.max(sm(.24, .4, a), sm(.24, .4, b)); s.q[i] = Math.max(.42 + .58 * k, hem) + cloud[i] * .03; s.mul(i, .82 + k * .25 + white[i] * .03 + cloud[i] * .03 + hem * .1); }); },
  snowFence(s, F) { const { N } = s, { white } = F; s.each((i, x, y) => { const cy = 5, cx = 8, row = Math.floor(y * cy / N), u = ((x * cx / N + (row & 1) * .5) % 1) - .5, v = ((y * cy / N) % 1) - .5, d = Math.pow(Math.abs(u) / .33, 3) + Math.pow(Math.abs(v) / .37, 3); s.q[i] = sm(.85, 1.15, d); s.mul(i, 1.02 - .22 * sm(1.7, 1, d) + white[i] * .02); }); },
  // ---- ground
  dirt(s, F, R) { // graded subsoil: clods, fines, a few stones, a faint dozer track
    const { cloud, mid, fine, white, cells: c } = F, { N, M } = s, dry = rgb('#a3917a'), wet = rgb('#54453a'); s.each((i, x, y) => { const j = ((y + 77) & M) * N + ((x + 191) & M), wx = x * 7 + fine[i] * 5 | 0, wy = y * 7 + fine[j] * 5 | 0, k = (wy & M) * N + (wx & M), clod = sm(.6, .05, c.d1[k]) * Math.max(0, hash(c.id[k] + (wx >> 9) * 300 + (wy >> 9) * 77, 4) - .4) * sm(-.8, 1.4, mid[i] + cloud[j]) * 1.7, tr = Math.sin(TAU * (y / N * 34)) * sm(.13, .1, Math.abs(((x / N + Math.sin(y / N * TAU) * .025 + 1) % 1) - .31)) * sm(-.6, 1.2, cloud[i]); s.h[i] = mid[i] * 7 + cloud[i] * 9 + fine[i] * 5 + white[i] * 1.2 + clod * 17 + tr * 6; s.mul(i, 1 + mid[i] * .055 + fine[i] * .075 + white[i] * .06 + clod * .1 + tr * .05); s.to(i, dry, .55 * sm(.1, 2, cloud[j] + mid[i] * .3)); s.to(i, wet, .5 * sm(.3, 2, -cloud[j] - mid[i] * .3)); });
    s.ink((G) => { s.dots(G, R, 190, [.006, .026], ['#9a9389', '#847a6d', '#6a6056', '#aaa195', '#5c5248'], .8, .45); }, { relief: 9 }); s.hollow(.004);
  },
  // Two lugged tyre ruts along v with standing water in the bottom
  mud(s, F, R) {
    const { cloud, mid, fine, white } = F, { N, M } = s, pud = rgb('#3a3129'), dry = rgb('#7d6549');
    s.each((i, x, y) => {
      const u = x / N, v = y / N, w = Math.sin(v * TAU) * .018 + Math.sin(v * TAU * 2 + 1) * .008, j = ((y + 33) & M) * N + ((x + 260) & M); let rut = 0, lug = 0, berm = 0; for (const c of [.24, .62]) { const a = (u - c - w) / .062, A = Math.abs(a); if (A < 1.9) { rut = Math.max(rut, sm(1.12, .82, A + mid[i] * .05)); berm = Math.max(berm, sm(1, 1.25, A) * sm(1.9, 1.3, A)); if (A < 1) lug = sm(-.3, .4, Math.sin(TAU * (v * 30 + (a < 0 ? .5 : 0) + A * .8)) + mid[i] * .28 + fine[i] * .12) * sm(1.7, .2, Math.abs(cloud[j])) * sm(1, .85, A) * sm(.06, .2, A); } }
      const ground = cloud[i] * 13 + mid[i] * 11 + fine[i] * 5; let H = ground * (1 - rut * .75) + berm * 30 - rut * 44 + lug * 20; const wet = Math.max(sm(-32, -50, H + cloud[j] * 14), sm(-22, -34, ground + cloud[j] * 4) * (1 - rut)), damp = sm(12, -30, H);
      s.mul(i, 1 + mid[i] * .07 + fine[i] * .06 + white[i] * .035 + lug * .08); s.to(i, dry, .55 * sm(4, 40, H)); s.to(i, pud, .4 * damp + .5 * wet); s.q[i] = mix(mix(.86, .5, damp), .07, wet); s.h[i] = mix(H, -40, wet) * .9;
    });
    s.ink((G) => s.dots(G, R, 110, [.008, .028], ['#85796a', '#6f6152', '#94897a'], .8, .5), { relief: 10, rough: .7 }); s.hollow(.0028);
  },
  gravel(s, F) { // 20 to 40 mm clear stone in two layers
    const { cells: c, mid, white, cloud, fine } = F, { N, M } = s, tones = ['#a09d96', '#8b8983', '#75736e', '#aeaaa1', '#94887b', '#6e7074', '#b8b3a8', '#837a6e'].map(rgb), gap = rgb('#3f3b36');
    s.each((i, x, y) => { const a = ((y * 5) & M) * N + ((x * 5) & M), b = ((y * 3 + 90) & M) * N + ((x * 3 + 50) & M), top = hash(c.id[b], 21) > .7 && c.d1[b] < .36, k = top ? b : a, id = c.id[k] + (top ? 300 : 0) + ((x * 5 >> 9) * 17 + (y * 5 >> 9) * 31) * (top ? 0 : 1), d = top ? c.d1[k] / .36 : c.d1[k] / .62, dome = Math.max(0, 1 - d) * .45 + Math.sqrt(Math.max(0, 1 - d * d)) * .55, tilt = c.dx[k] * (hash(id, 6) - .5) + c.dy[k] * (hash(id, 7) - .5); s.h[i] = dome * (top ? 20 : 12) + (top ? 10 : 0) + tilt * 14 + fine[i] * .8; s.set(i, tones[Math.floor(hash(id, 2) * 8)], (.78 + dome * .3 + hash(id, 9) * .16) * (1 + mid[i] * .03 + white[i] * .05 + cloud[i] * .03)); s.to(i, gap, .85 * sm(.45, .1, dome) * (top ? .7 : 1)); });
  },
  sand(s, F, R) { const { cloud, mid, fine, white } = F; s.each((i, x, y) => { const rip = Math.sin(TAU * (y / s.N * 14 + cloud[i] * .5)); s.h[i] = mid[i] * 5 + cloud[i] * 6 + fine[i] * 1.6 + rip * 2; s.mul(i, 1 + cloud[i] * .035 + mid[i] * .03 + white[i] * .06 + fine[i] * .025 + rip * .012); }); s.ink((G) => s.dots(G, R, 120, [.004, .014], ['#8c7a58', '#e6d8b6', '#6f6248'], .7, .5), { relief: 4 }); },
  asphalt(s, F, R) { // worn aggregate, fine cracking, tyre polish. Patches and sealed joints belong in the terrain: they would repeat here
    const { cloud, mid, fine, white } = F, { N, M } = s, pol = rgb('#7b7b7a'), oil = rgb('#2c2c2e'); s.each((i, x, y) => { const j = ((y + 77) & M) * N + ((x + 141) & M), w = white[i]; s.h[i] = w * 1.5 + fine[i] * 1.6 + cloud[i] * 2; s.mul(i, 1 + fine[i] * .06 + w * .06 + cloud[i] * .05 + (w > 1.4 ? .26 : 0)); const u = x / N, tr = Math.max(sm(.1, .02, Math.abs(u - .3)), sm(.1, .02, Math.abs(u - .72))); s.to(i, pol, .24 * tr + .2 * sm(.5, 2.2, cloud[j])); s.to(i, oil, .22 * sm(1.3, 2.6, mid[j] * .5 - cloud[j])); });
    s.ink((G) => { s.crack(G, R, .4, .8, .3, 2.2, .016, '#232325', .7, .6); s.crack(G, R, 1.4, 4.2, -1.2, 1.7, .013, '#232325', .65, .7); s.crack(G, R, 2.6, 3, .8, 1.5, .01, '#242426', .6, .9); s.crack(G, R, 3.3, 3.6, 2.4, 1, .008, '#242426', .6, 1); s.crack(G, R, .8, 2.4, 1.2, .9, .008, '#242426', .55, 1); s.dots(G, R, 60, [.005, .016], ['#8b8a86', '#a29f98', '#46474a'], .4, .5); }, { relief: -3 });
  },
  grass(s, F, R) { // rough site grass: clumps, straw, thin spots where people cut the corner
    const { cloud, mid, fine, white } = F, { N, M } = s, dry = rgb('#a19a72'), deep = rgb('#434c31'), soil = rgb('#6d5f4d'); s.each((i, x, y) => { const j = ((y + 77) & M) * N + ((x + 99) & M); s.mul(i, .94 + mid[i] * .07 + fine[i] * .12 + white[i] * .12); s.to(i, deep, .27 * sm(0, 2, -mid[i] - fine[i] * .5)); s.to(i, dry, .45 * sm(.1, 2, cloud[j] + mid[i] * .3)); s.to(i, soil, .6 * sm(1.4, 2.3, -cloud[j] + mid[j] * .4)); s.h[i] = mid[i] * 10 + fine[i] * 9; });
    s.ink((G) => { const cs = ['#7a8656', '#8b9366', '#5a6541', '#a09c74', '#6f7a4d', '#4a5536', '#aea985']; for (let i = 0; i < 5200; i++) { const a = -1.57 + (R() - .5) * 2.4, l = .035 + R() * .06; G.strokeStyle = cs[Math.floor(R() * R() * cs.length)]; G.globalAlpha = .5; G.lineWidth = .011; const x = R() * 6, y = R() * 6, X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; G.beginPath(); G.moveTo(x, y); G.lineTo(X, Y); if (Y < 0) { G.moveTo(x, y + 6); G.lineTo(X, Y + 6); } G.stroke(); } }, { relief: 5 });
  },
  water(s, F) { const { cloud, slow } = F, { N, M } = s; s.each((i, x, y) => { const j = ((y * 3 + 9) & M) * N + ((x * 3 + 70) & M), k = ((y * 7 + 60) & M) * N + ((x * 6 + 200) & M); s.h[i] = slow[i] * 7 + slow[j] * 6 + slow[k] * 3.4; s.mul(i, 1 + cloud[i] * .05); s.q[i] = .94 + cloud[i] * .03; }); },
  // ---- masonry
  brick(s, F, R) { const c = ['#8a5040', '#965b48', '#784334', '#9d6853', '#694036', '#8d5446', '#7f4a39'].map(rgb); units(s, F, 6, 18, 10, 5, c, '#a8a196', .055, .06); s.ink((G) => s.dots(G, R, 80, [.002, .008], ['#4b271d', '#c0a595', '#5c3226'], .6, .4)); s.hollow(.012); },
  block(s, F, R) { const c = ['#a7a59e', '#aeaca5', '#9f9d96', '#a39f98', '#b2b0a9'].map(rgb), { white, fine } = F; units(s, F, 4, 8, 10, 4, c, '#bab7af', .035, .06); s.each((i) => { const p = sm(1.15, 1.6, white[i] * .8 + fine[i] * .55); s.mul(i, 1 - p * .3); s.h[i] -= p * 1.6; }); s.ink((G) => s.dots(G, R, 60, [.003, .012], ['#d2cfc6', '#8a867e'], .45, .4)); },
  stone(s, F) { const { cloud, mid, white } = F, { N, M } = s, c = ['#b8b2a6', '#c0baad', '#afa99d', '#bcb4a4'].map(rgb), vein = rgb('#8d8577'); units(s, F, 2, 4, 7, 2.5, c, '#7e786c', .02, .03); s.each((i, x, y) => { const j = ((y + 88) & M) * N + ((x + 300) & M); s.to(i, vein, .28 * sm(.12, 0, Math.abs(cloud[j] + mid[i] * .22)) + .08 * sm(.8, 2, mid[j])); s.mul(i, 1 + white[i] * .02 + cloud[i] * .025); }); },
  tile(s, F) { // glazed 300 x 150 wall and wet-room tile, 3 mm epoxy grout
    const { cloud, mid, white } = F; units(s, F, 2, 4, 3, 1.2, ['#e6e8e8', '#e9ebea', '#e3e6e6'].map(rgb), '#a9aba8', .008, .008, .16, .8); s.each((i) => { s.h[i] = s.h[i] * .45 + cloud[i] * .05; s.mul(i, 1 + white[i] * .004); s.q[i] += mid[i] * .012; }); },
  // ---- interior finishes
  vinyl(s, F, R) { const { cloud, mid, white } = F; s.each((i, x) => { s.mul(i, 1 + cloud[i] * .012 + white[i] * .01); s.q[i] = .34 + cloud[i] * .035 + mid[i] * .015; if (Math.min(x, s.N - x) * s.mm < 4) { s.mul(i, .9); s.q[i] = .5; } }); s.ink((G) => { const c = ['#a9b8b8', '#dfe6e5', '#93a7aa', '#e9eeec', '#b8c1bd', '#7f979c']; for (let i = 0; i < 3000; i++) { const x = R() * 2, y = R() * 2, r = .003 + R() * .008, a = R() * TAU; G.fillStyle = c[Math.floor(R() * c.length)]; G.globalAlpha = .62; G.beginPath(); G.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); G.lineTo(x + Math.cos(a + 1.9) * r * .8, y + Math.sin(a + 1.9) * r * .8); G.lineTo(x + Math.cos(a + 3.3) * r, y + Math.sin(a + 3.3) * r); G.lineTo(x + Math.cos(a + 4.8) * r * .6, y + Math.sin(a + 4.8) * r * .6); G.fill(); } }); },
  terrazzo(s, F, R) { const { cloud, white } = F; s.ink((G) => { const c = ['#f3efe6', '#a59b8c', '#857c70', '#d9c9ad', '#6d6a66', '#b7a48a', '#efe6d4', '#93867a']; for (let i = 0; i < 4200; i++) { const x = R() * 2, y = R() * 2, r = .003 + R() * R() * .014, a = R() * TAU; G.fillStyle = c[Math.floor(R() * c.length)]; G.globalAlpha = .9; s.wrap(G, x, y, r, (g) => { g.beginPath(); for (let k = 0; k < 5; k++) g.lineTo(Math.cos(a + k * 1.257) * r * (.65 + .35 * hash(i, k)), Math.sin(a + k * 1.257) * r * (.65 + .35 * hash(k, i))); g.fill(); }); } }); s.ink((G) => { G.fillStyle = '#b9b7ae'; for (const k of [0, 1, 2]) { G.fillRect(k - .002, 0, .004, 2); G.fillRect(0, k - .002, 2, .004); } }, { rough: .38 }); s.each((i) => { s.mul(i, 1 + cloud[i] * .015 + white[i] * .012); s.q[i] += cloud[i] * .03; }); },
  carpet(s, F) { const { cloud, mid, white, grain } = F, { N, M } = s, a = rgb('#6f8291'), b = rgb('#2f3843'); s.each((i, x, y) => { const X = x * 2 / N, Y = y * 2 / N, turn = ((X | 0) + (Y | 0)) & 1, t = turn ? grain[((x * 2) & M) * N + y] : grain[((y * 2) & M) * N + x], loop = ((turn ? y : x) & 3) < 2 ? .05 : -.05; s.mul(i, 1 + loop + white[i] * .1 + mid[i] * .03 + cloud[i] * .02); s.to(i, a, .4 * sm(.5, 1.9, t)); s.to(i, b, .45 * sm(.5, 1.9, -t)); if (Math.min(X % 1, 1 - X % 1, Y % 1, 1 - Y % 1) < .006) s.mul(i, .78); }); },
  ceilingTile(s, F, R) { const { mid, fine, white } = F; s.each((i) => s.mul(i, 1 + mid[i] * .006 + fine[i] * .012 + white[i] * .012)); s.ink((G) => { for (let i = 0; i < 330; i++) { const x = R() * .61, y = R() * .61, l = .006 + R() * .022, a = (R() - .5) * 1.1, w = .0012 + R() * .0016; G.strokeStyle = '#8f8b82'; G.globalAlpha = .55 + R() * .35; G.lineWidth = w; s.wrap(G, x, y, .03, (g) => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a) * l * .5 + .003, Math.sin(a) * l * .5 - .003, Math.cos(a) * l, Math.sin(a) * l); g.stroke(); }); } s.dots(G, R, 1500, [.0006, .0014], ['#8d897f', '#a19d93'], .85); }, { relief: -1 }); },
  cardboard(s, F, R) { const { cloud, mid, fine, white } = F, { N } = s; s.each((i, x, y) => { s.mul(i, 1 + Math.sin(x / N * TAU * 64) * .02 + cloud[i] * .016 + mid[i] * .015 + fine[i] * .02 + white[i] * .025); }); s.ink((G) => { for (let i = 0; i < 8; i++) s.crack(G, R, R(), R(), R() * TAU, .05 + R() * .15, .004, '#8a6538', .3, .15); s.dots(G, R, 20, [.004, .02], ['#8e6a3e', '#d0a878'], .22, .4); }); },
  paper(s, F) { const { mid, white } = F; s.each((i) => s.mul(i, .995 + mid[i] * .006 + white[i] * .008)); },
  hivis(s, F) { mesh(s, F); }, hivisOrange(s, F) { mesh(s, F); },
};
function mesh(s, F) { const { slow, cloud, white } = F; s.each((i, x, y) => { const hole = ((x + ((y >> 2) & 1) * 2) & 3) < 1 && (y & 3) < 2; s.mul(i, 1 - (hole ? .16 : 0) + white[i] * .015 + slow[i] * .022 + cloud[i] * .008); }); }
// Zinc spangle: every crystal has its own brightness, roughness and faint feathering
function spangle(s, F, k, amt, rough) {
  const { cells: c, cloud, white } = F, { N, M } = s, q0 = s.q[0], n = 256 * k * k, tone = new Float32Array(n), dull = new Float32Array(n), cs = new Float32Array(n), sn = new Float32Array(n); for (let i = 0; i < n; i++) { const t = hash(i, 2) * TAU; tone[i] = (hash(i, 1) - .5) * amt * 2; dull[i] = q0 + (hash(i, 3) - .5) * rough * 2; cs[i] = Math.cos(t) * 26; sn[i] = Math.sin(t) * 26; }
  s.each((i, x, y) => { const X = x * k, Y = y * k, j = (Y & M) * N + (X & M), id = c.id[j] + 256 * ((X / N | 0) + (Y / N | 0) * k); s.mul(i, 1 + tone[id] + Math.sin(c.dx[j] * cs[id] + c.dy[j] * sn[id]) * amt * .22 + cloud[i] * .014 + white[i] * .01 - (c.edge[j] < .05 ? amt * .4 : 0)); s.q[i] = dull[id] + cloud[i] * .03; });
}
// Running bond: cols x rows units, joint in mm, joint depth in mm
function units(s, F, cols, rows, joint, depth, tones, mortar, vary, grainy, qUnit, qJoint) {
  const { mid, fine, white, cloud } = F, { N } = s, m = rgb(mortar), W = s.tile * 1000 / cols, H = s.tile * 1000 / rows, pick = Array.from({ length: rows * cols }, (_, i) => ({ t: tones[Math.floor(hash(i, 3) * tones.length)], v: 1 + (hash(i, 5) - .5) * vary * 2 }));
  s.each((i, x, y) => {
    const Y = y * s.mm, row = Math.floor(Y / H) % rows, X = x * s.mm + (row & 1) * W / 2, col = Math.floor(X / W) % cols, fx = X % W, fy = Y % H, d = Math.min(fx, W - fx, fy, H - fy) - joint / 2, wob = joint > 5 ? mid[i] * .7 : 0, e = sm(-1.1, 1.8, d + wob); const { t, v } = pick[row * cols + col];
    s.set(i, t, v * (1 + fine[i] * grainy * .5 + white[i] * grainy * .4 + mid[i] * grainy * .4)); if (e < 1) s.to(i, m, 1 - e); s.h[i] = -depth * (1 - e) + (joint > 5 ? fine[i] * .25 + mid[i] * .3 : 0); if (e < 1) s.mul(i, 1 + (1 - e) * (fine[i] * .05 + cloud[i] * .03 - .06)); if (qUnit) s.q[i] = mix(qJoint, qUnit, e);
  });
}

// Paint one material. o: { size, tile, base, rough, normal:bool, shade:number } -> { albedo, normal } RGBA byte arrays, size x size
export function paint(name, o) {
  const fn = PAINT[name]; if (!fn) return null; let s = pools.get(o.size); if (!s) pools.set(o.size, s = new Surface(o.size));
  fn(s.begin(o.tile, o.base, o.rough), fields(o.size), rng('mat-' + name)); const normal = o.normal ? s.normals() : null; return { albedo: s.albedo({ shade: o.normal ? 0 : o.shade }), normal };
}
// One small texture shared by all large surfaces. r: slow drift that hides tiling, g: a second drift for gloss, b: close-up grit
export function paintGrime(size = 256) { const F = fields(size), d = new Uint8Array(size * size * 4), { cloud, mid, fine, white } = F, M = size - 1; for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) { const j = ((y + 90) & M) * size + ((x + 141) & M), c = (v) => Math.max(0, Math.min(255, 127.5 + v * 46)); d[i * 4] = c(cloud[i] + mid[i] * .2); d[i * 4 + 1] = c(cloud[j]); d[i * 4 + 2] = c(fine[i] * .75 + white[i] * .55 + mid[i] * .35); d[i * 4 + 3] = 255; } return d; }

// ---- reflections --------------------------------------------------------------------------------------------------------
// Two tiny scenes baked once into PMREM cube maps: open site under a bright sky, and a bare floor with daylight at the slab edge.
// Radiance is in the same units as the engine's hemisphere light, so metals sit at the right brightness beside matt surfaces.
export function buildEnvironments(renderer, size = 128) {
  const junk = []; const box = (sc, x, y, z, sx, sy, sz, c, k = 1, side = THREE.FrontSide) => { const g = new THREE.BoxGeometry(sx, sy, sz), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side, toneMapped: false, fog: false }), o = new THREE.Mesh(g, m); o.position.set(x, y, z); sc.add(o); junk.push(g, m); return o; };
  const dome = (sc, colorAt) => { const g = new THREE.SphereGeometry(80, 40, 40), P = g.attributes.position, C = new Float32Array(P.count * 3), c = new THREE.Color(); for (let i = 0; i < P.count; i++) { colorAt(c, P.getX(i) / 80, P.getY(i) / 80, P.getZ(i) / 80); C.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false, fog: false }); sc.add(new THREE.Mesh(g, m)); junk.push(g, m); };
  const zen = new THREE.Color('#5f8fc4'), hor = new THREE.Color('#dfe8ee'), gnd = new THREE.Color('#8a7a66'), warm = new THREE.Color('#fff0d8');
  const out = new THREE.Scene(); dome(out, (c, x, y, z) => { if (y >= 0) { c.copy(hor).lerp(zen, sm(0, .75, y)).multiplyScalar(mix(.95, .6, sm(0, .8, y))); const s = Math.max(0, x * .45 + y * .75 + z * .48); c.lerp(warm, .6 * s ** 24).multiplyScalar(1 + 2.4 * s ** 40 + .35 * s ** 5); } else c.copy(gnd).multiplyScalar(mix(.5, .3, sm(0, .5, -y))); });
  // low skyline only: anything tall would cut a hard edge across every polished floor and puddle
  box(out, 6, 0, -46, 34, 13, 8, '#8f8c86', .42); for (let i = 0; i < 2; i++) box(out, 6, 1 + i * 3.2, -41.8, 34, 1.7, .6, '#2f3436', .35); box(out, -48, 0, 6, 8, 11, 30, '#a79f92', .4); box(out, 50, 0, 12, 8, 7, 24, '#c9c5bc', .5); box(out, 33, 14, -30, .7, 40, .7, '#d8a01c', .5); for (const [x, z, c] of [[-18, 30, '#b8532a'], [14, 36, '#2f5f8a'], [30, 26, '#d8d4cb']]) box(out, x, 0, z, 7, 4, 3, c, .4);
  const ins = new THREE.Scene(); dome(ins, (c) => c.set('#94918b').multiplyScalar(.7)); box(ins, 0, -1.7, 0, 60, .1, 60, '#a5a29b', .7); box(ins, 0, 2.9, 0, 60, .1, 60, '#94918b', .44);
  for (const [x, z, sx, sz] of [[0, -22, 44, .2], [0, 24, 44, .2], [-26, 0, .2, 40], [30, 2, .2, 30]]) box(ins, x, .85, z, sx, 2.7, sz, '#dfeaf2', z < 0 ? 1.5 : 1.05); for (let i = -2; i <= 2; i++) for (const z of [-9, 9]) box(ins, i * 9 + 3, .6, z, .8, 4.4, .8, '#8f8c86', .55); box(ins, -9, .6, -3, 9, 4.4, .3, '#c9c7c0', .62); box(ins, 12, .6, 4, .3, 4.4, 9, '#b9b6ae', .6);
  for (const [x, z] of [[-6, 2], [0, -4], [5, 3], [11, -3], [-13, -2]]) box(ins, x, 2.7, z, 1.4, .06, .35, '#ffe9c8', 7);
  const gen = new THREE.PMREMGenerator(renderer), res = { outdoor: gen.fromScene(out, 0, .1, 200, { size }).texture, indoor: gen.fromScene(ins, 0, .1, 200, { size }).texture }; gen.dispose(); junk.forEach((d) => d.dispose()); return res;
}

// ---- module: bakes reflections at boot, then keeps them matched to where the player is and how bright the day is --------------
let sim, envs, baked, inside = null, level = -1, qName = '', idle = 0, painted = -1;
const cube = (q) => (q === 'low' ? 64 : 128);
export default {
  id: 'materials',
  init(s) { sim = s; qName = sim.engine.qualityName; envs = buildEnvironments(sim.renderer, cube(qName)); baked = envs.outdoor; sim.mats.environments = envs; this.update(0); },
  update(dt) {
    if (sim.engine.qualityName !== qName) { // changed in the settings while playing
      const was = cube(qName); qName = sim.engine.qualityName; sim.mats.adopt(sim.engine.quality);
      if (cube(qName) !== was) { const next = buildEnvironments(sim.renderer, cube(qName)), live = envs.outdoor !== baked; envs.indoor = next.indoor; baked = next.outdoor; if (!live) envs.outdoor = baked; inside = null; }
    }
    const a = sim.zones.active, indoors = !!a && !a.exterior; if (indoors !== inside) { inside = indoors; sim.mats.setEnvironment(indoors ? envs.indoor : envs.outdoor); }
    // sky.js may swap in a cube baked from the live sky, which already has the brightness of the hour in it
    const h = sim.engine.hemi.intensity, k = indoors ? Math.min(1.4, h / .6) : envs.outdoor === baked ? h / 1.15 : 1; if (Math.abs(k - level) > .01) { level = k; sim.mats.setEnvironmentLevel(k); }
    sim.mats.drift(dt); if (painted !== sim.mats.painted) { painted = sim.mats.painted; idle = 0; } else if ((idle += dt) > 25 && idle < 1e6) { idle = 1e9; releaseNoise(); } // give the noise memory back once zones stop building
  },
};
