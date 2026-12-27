// The ground: one crack-free adaptive mesh (site, excavation, street, park, river, hills), its blended ground shader, the
// colliders under it, and the site perimeter. Registers sim.terrain = { height, surface, normal, dig, fill, restore, ... }.
import * as THREE from '../../vendor/three.js';
import { SITE, PLAN, GRADE, inRect } from '../config.js';
import { rng } from '../core/rng.js';
import { TABLE } from '../core/materials.js';

// ---------------------------------------------------------------- maths
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const LAT = (() => { const r = rng('ground-lattice'); return Float32Array.from({ length: 65536 }, () => r()); })();
export function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z); let u = x - ix, v = z - iz; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = ix & 255, b = (ix + 1) & 255, c = (iz & 255) << 8, d = ((iz + 1) & 255) << 8;
  return (LAT[a + c] * (1 - u) + LAT[b + c] * u) * (1 - v) + (LAT[a + d] * (1 - u) + LAT[b + d] * u) * v;
}
export const fbm = (x, z) => noise(x, z) * .53 + noise(x * 2.03 + 17.1, z * 2.03 + 5.7) * .29 + noise(x * 4.1 + 3.3, z * 4.1 + 41.9) * .18;
// signed distance to a plan rectangle: negative inside
export const sdRect = (r, x, z) => { const dx = Math.max(r[0] - x, x - r[2]), dz = Math.max(r[1] - z, z - r[3]); return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz); };
// nearest point on a polyline -> writes {d, lat (signed), along}
const near = { d: 0, lat: 0, along: 0 };
export function toLine(pts, x, z) {
  let best = 1e9, run = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az, L = Math.hypot(dx, dz), px = x - ax, pz = z - az;
    const t = clamp((px * dx + pz * dz) / (L * L)), ex = px - dx * t, ez = pz - dz * t, d = Math.hypot(ex, ez);
    if (d < best) { best = d; near.d = d; near.lat = (px * dz - pz * dx) / L; near.along = run + t * L; } run += L;
  }
  return near;
}

// plan rectangle round a polyline plus a margin: a cheap test before toLine()
const boxOf = (pts, m) => [Math.min(...pts.map((p) => p[0])) - m, Math.min(...pts.map((p) => p[1])) - m, Math.max(...pts.map((p) => p[0])) + m, Math.max(...pts.map((p) => p[1])) + m];

// ---------------------------------------------------------------- layout shared with city.js
export const STREET_Y = GRADE, WALK_Y = 0;
export const CITY = {
  river: [[-150, -480], [-172, -300], [-200, -150], [-212, -20], [-206, 90], [-176, 190], [-110, 262], [-10, 306], [130, 322], [330, 318], [540, 300]], riverHalf: 22, riverY: -3.4,
  // near the site the streets are part of the blended ground; further out they are flat ribbons laid over it: [points, half width]
  streets: [[-165, 74, 205, 88], [112, -66, 124, 124]],
  ribbons: [[[[-160, 81], [-480, 81]], 7], [[[200, 81], [530, 81]], 7], [[[118, -60], [118, -480]], 6], [[[118, 118], [118, 530]], 6], [[[-150, -72], [530, -72]], 6], [[[-155, -72], [-155, 76]], 5], [[[-103, 86], [-103, 165]], 5], [[[-103, 165], [530, 165]], 5], [[[245, -480], [245, 530]], 5]],
  // paved ground: blended [rect, layer] and crisp lots [rect, layer]
  paving: [[[-90, 72, 112, 74.6], 5], [[-90, 88, 150, 96], 5], [[126, -66, 150, 74], 5], [[-12, -27, 66, -24.5], 5], [[66, -63, 112, -28], 4]], lots: [[[-30, -64, -13, -26], 4], [[-13, -65, 66, -61], 5], [[-60, 114, 110, 159], 4], [[127, 97, 172, 158], 4], [[127, -62, 160, 72], 5]],
  parkPaths: [[[-60.5, 66], [-78, 58], [-96, 38], [-104, 10], [-98, -22], [-80, -44], [-62, -54]], [[-104, 10], [-128, 4], [-150, -2]], [[-96, 38], [-120, 52], [-138, 66], [-146, 73]], [[-98, -22], [-122, -36], [-150, -50]]],
  parkCircle: [-118, 6, 9],
};
const [PX0, PZ0, PX1, PZ1] = SITE.pit, FLOOR = SITE.pitDepth;
const BENCH = { rise: 2.4, width: 1.2 };                         // 1:1 cut, bench at mid height, 1:1 to grade
export const PIT_CREST = (GRADE - FLOOR) + BENCH.width;          // horizontal distance from the floor edge to the crest
const RAMP = SITE.pitRamp, TRENCH = { x0: 3, x1: 47, z: -9, half: .5, wall: .5, depth: 1.1 };
const ROADS = [
  { id: 'apron', hw: 2.5, crown: .06, rut: .05, pts: [[-10, 43], [66, 43]] },
  { id: 'in', hw: 3.5, crown: .05, rut: .05, pts: [[-6.5, 74], [-6.5, 41.5]] },
  { id: 'out', hw: 3, crown: .05, rut: .05, pts: [[63, 41.5], [63, 74]] },
  { id: 'haul', hw: 3.6, crown: .02, rut: .08, pts: [[-34, 20], [-34, 41], [-31.5, 46.5], [-26, 50.4], [-18, 52], [-5, 52]] },
  { id: 'pit', hw: 3, crown: 0, rut: .06, pts: [[-34, 20], [-34, 9], [-29, 1], [-21, -3]], floor: true },
].map((r) => ({ ...r, box: boxOf(r.pts, r.hw + 1.7) }));
const RIVER_BOX = boxOf(CITY.river, 70);
const BERM = [[-51.6, 45], [-51.8, 66]], HEAP = [-41, 63.5];
const SWALE = { z: -19.2, x0: -5, x1: 67.4, half: 1.5, depth: .42 }, DITCH = { x: -12.4, z0: 57, z1: 69.4, half: 1.2, depth: .34 };
export const BASINS = [[68.4, -19.2], [-12.4, 70.4], [22, 46.4], [52, 46.4], [-3.2, 47.6], [106, 60], [8, 74.42], [92, 74.42], [30, 87.58], [-46, 74.42]];
// standing water: [x, z, half length x, half length z, strength]
const PUDDLES = [[-7.6, 60, .9, 2.6, 1], [-5.4, 49.5, .8, 1.9, 1], [4, 42, 2.4, .7, 1], [33.5, 44, 2.9, .7, 1], [56, 42.2, 2, .7, .9], [63.9, 56, .8, 2.4, 1], [-45.5, -9.5, 3.6, 3, 1.25], [-19, 17.5, 3, 2.2, 1.1], [-31.6, 7, 1.6, 1.4, .95], [-24, 52.8, 2.4, 1, 1], [-20, 38, 2.2, 1.6, .95], [12, 57, 2.4, 1.5, .9], [44, 66, 2.6, 1.3, .9], [68.5, 34, 1.8, 1.4, .95], [58, 31, 2.1, 1.3, .95], [-5, 8, 1.4, 2.2, .95], [16, -5.2, 2.2, .9, .9], [40, -5.6, 1.6, .8, .85], [81, 32, 2.4, 1.3, .9], [98, 36, 1.8, 1.5, .85], [22, 46.4, .9, .9, .75], [52, 46.4, .9, .9, .75], [-9, 27, 1.2, 2, .85]];
// ground that must stay flat because people, machines and props stand on it
const HARD = [[-5, -5, 59, 47], [-10, 40, 66, 74], [0, 46, 58, 70], [66, 41, 106, 71], [68, -18, 103, 15], [77, 11, 95, 29], [53, 11, 67, 25], [-300, 72, 400, 170], [66, -66, 128, 74], [-30, -66, 126, -24], [126, -110, 300, 170], [-150, -140, 300, -62]];

// ---------------------------------------------------------------- shape
const rampLine = (z) => FLOOR + (GRADE - FLOOR) * clamp((z - RAMP[1]) / (RAMP[3] - RAMP[1]));
const rampY = (z) => (rampLine(z - 1.4) + 2 * rampLine(z) + rampLine(z + 1.4)) / 4;
const cut = (d) => d <= 0 ? FLOOR : d < BENCH.rise ? FLOOR + d : d < BENCH.rise + BENCH.width ? FLOOR + BENCH.rise + (d - BENCH.rise) * .06 : FLOOR + d - BENCH.width;
const ridge = (d, top, slope) => { const y = top - d * slope; return y > .5 ? y - .12 * Math.max(0, 1 - d) : y > -.5 ? (y + .5) * (y + .5) * .5 : 0; };  // rounded crest and toe
function groundHeight(x, z) {
  let hard = 1e9; for (const r of HARD) { const d = sdRect(r, x, z); if (d < hard) hard = d; } hard = Math.max(0, hard);
  const site = inRect(SITE.bounds, x, z, 1), a = smooth(0, 6, hard);
  let h = GRADE + (site ? (noise(x * .9, z * .9) - .35) * .022 : 0);
  if (site) h += a * ((fbm(x * .1, z * .1) - .45) * .34 + (fbm(x * .55 + 9, z * .55) - .5) * .09);
  else {
    if (x < -58) h += a * smooth(-60, -80, x) * ((fbm(x * .022, z * .022) - .35) * 2.6);              // park lawn
    const r = Math.hypot(x - 25, z - 25); if (r > 300) h += smooth(290, 500, r) * (6 + 34 * fbm(x * .008 + 3, z * .008)) * mix(.12, 1, smooth(12, 90, Math.min(Math.abs(z - 81), Math.abs(x - 118))));
    const d = inRect(RIVER_BOX, x, z) ? toLine(CITY.river, x, z).d : 1e9; if (d < 70) h = mix(CITY.riverY, h, smooth(CITY.riverHalf, CITY.riverHalf + 16, d));
    if (z > 72 && z < 90) h += .07 * Math.max(0, 1 - ((z - 81) / 7) ** 2); if (x > 111 && x < 125) h = Math.max(h, GRADE + .07 * Math.max(0, 1 - ((x - 118) / 6) ** 2));
    return h;
  }
  // stockpiled soil along the west fence
  const berm = x < -40 ? toLine(BERM, x, z).d : 1e9; if (berm < 9) h += ridge(berm + (fbm(x * .3, z * .3) - .5) * 1.4, 3.3 * (.82 + .3 * noise(x * .35, z * .35) + .1 * Math.sin(z * .9)), .7);
  const heap = Math.hypot(x - HEAP[0], z - HEAP[1]); if (heap < 6) h += ridge(heap + (fbm(x * .4, z * .4 + 8) - .5) * 1.1, 2.1, .66);
  // excavation, benched 1:1, with the truck ramp cut through the south side
  let d = sdRect(SITE.pit, x, z);
  if (d < 9.5 || (x > -46 && x < -22 && z < 42)) {
    const rough = smooth(.2, 1.6, d); d += rough * (fbm(x * .33, z * .33) - .5) * .8;
    const onRamp = z > PZ1 - 1 && z < RAMP[3] + 2, side = Math.max(RAMP[0] - x, x - RAMP[2]);
    if (!onRamp || side > 7) h += .5 * Math.max(0, 1 - ((d - PIT_CREST - 1) / .75) ** 2) * (z > PZ1 ? smooth(4, 7, side) : 1);    // windrow behind the crest
    let p = cut(d) + rough * (fbm(x * .9, z * .9) - .5) * .22 + (d <= 0 ? (noise(x * .5, z * .5) - .4) * .06 : 0);
    if (z > PZ1 - .01) p = Math.min(p, rampY(z) + Math.max(0, side + (fbm(x * .4, z * .4) - .5) * .5 * smooth(.3, 1.5, side)));
    h = Math.min(h, p);
  }
  // utility trench with walk-out ends, spoil kept back from the edge on the north side
  if (z < -5 && z > -15 && x > 0 && x < 62) {
    const e = smooth(TRENCH.x0, TRENCH.x0 + 2.6, x) * smooth(TRENCH.x1, TRENCH.x1 - 2.6, x), q = Math.abs(z - TRENCH.z);
    h = Math.min(h, GRADE - TRENCH.depth * e * (1 - clamp((q - TRENCH.half) / TRENCH.wall)) + .02 * noise(x, z));
    const s = smooth(5, 7, x) * smooth(45, 43, x) * (1 - smooth(23, 24.4, x) * smooth(31, 29.6, x)); if (s > 0) h += ridge(Math.abs(z + 12.1) + (fbm(x * .5, z * .5) - .5) * .7, .95 * s * (.8 + .4 * noise(x * .6, 3)), .75);
    if (x > TRENCH.x1) h += .07 * Math.max(0, 1 - (q / 1.1) ** 2) * smooth(60, 57, x);
  }
  if (Math.abs(z - SWALE.z) < SWALE.half && x > SWALE.x0 && x < SWALE.x1 + 1) h -= SWALE.depth * smooth(SWALE.x0, SWALE.x0 + 3, x) * (.5 + .5 * Math.cos((z - SWALE.z) / SWALE.half * Math.PI));
  if (Math.abs(x - DITCH.x) < DITCH.half && z > DITCH.z0 && z < DITCH.z1 + 1) h -= DITCH.depth * smooth(DITCH.z0, DITCH.z0 + 2, z) * (.5 + .5 * Math.cos((x - DITCH.x) / DITCH.half * Math.PI));
  for (const b of BASINS) { const q = Math.hypot(x - b[0], z - b[1]); if (q < 2) h -= .05 * (1 - smooth(.6, 2, q)); }
  for (const r of ROADS) {
    if (!inRect(r.box, x, z) || (r.floor && z > PZ1)) continue; const n = toLine(r.pts, x, z); if (n.d > r.hw + 1) continue;
    const fade = 1 - smooth(r.hw - .4, r.hw + 1, n.d), l = Math.abs(Math.abs(n.lat) - 1); h += fade * (r.crown * (1 - Math.min(1, (n.d / r.hw) ** 2)) - (l < .5 ? (1 - l * 2) * r.rut * (.55 + .9 * noise(n.along * .28, r.hw * 7 + Math.sign(n.lat))) : 0));
  }
  return h;
}

// ---------------------------------------------------------------- ground types. Order matches the texture layers
export const LAYERS = ['dirt', 'mud', 'gravel', 'grass', 'asphalt', 'concrete'];
const [DIRT, MUD, GRAVEL, GRASS, ASPHALT, CONCRETE] = [0, 1, 2, 3, 4, 5];
const W = new Float32Array(8), T = new Float32Array(3);              // weights[6], puddle, leaf litter; track lateral, along, strength
const lay = (layer, a) => { if (a <= 0) return; if (a > 1) a = 1; for (let i = 0; i < 6; i++) W[i] *= 1 - a; W[layer] += a; };
function groundType(x, z, h) {
  W.fill(0); T.fill(0); const n = fbm(x * .13 + 40, z * .13), m = fbm(x * .5, z * .5 + 11), edge = (r, w, d = 0) => 1 - smooth(-w, w, sdRect(r, x, z) + (m - .5) * 2.2 + d); const site = sdRect(SITE.bounds, x, z);
  if (site < .3) {
    lay(DIRT, 1); lay(MUD, smooth(.5, .68, n) * .85); lay(GRAVEL, smooth(.56, .74, fbm(x * .16, z * .16 + 70)) * .6);
    const weeds = Math.max(smooth(3.6, .4, -site) * smooth(.38, .6, m), x < -40 && z > 41 ? smooth(.42, .68, fbm(x * .22, z * .22 + 5)) * .8 : 0); lay(GRASS, weeds * (z > 71 ? .3 : .95));
    for (const [r, k] of [[[1, 47.5, 56, 68], .94], [[67, 40, 105, 70], .96], [[70, -17, 101, 13], .8], [[78, 12, 94, 28], .95], [[54, 12, 66, 24], .9], [[-4, -4, 58, 40], .62]]) lay(GRAVEL, edge(r, 1.2) * k * (.72 + .5 * m));
    lay(MUD, smooth(.55, .72, fbm(x * .2 + 7, z * .2)) * .55 * (1 - smooth(60, 70, x)));
    const d = sdRect(SITE.pit, x, z); if (d < PIT_CREST + .3 && h < GRADE - .25) { const k = smooth(GRADE - .2, GRADE - .5, h); lay(DIRT, k); lay(MUD, d < .6 ? .3 + .6 * smooth(.35, .6, n) : 0); lay(GRAVEL, d < 0 ? smooth(.6, .72, m) * .4 : 0); }
    if (z < -5 && z > -15 && x > 1 && x < 59) { const q = Math.abs(z - TRENCH.z); if (h < GRADE - .1) { lay(DIRT, 1); lay(GRAVEL, q < .6 && x < 26 ? .9 : 0); lay(MUD, q < .6 && x >= 26 ? .8 : 0); W[6] = q < .3 && ((x > 7 && x < 12) || (x > 31 && x < 40)) ? .55 : 0; } if (z < -10.4 && h > GRADE + .06) lay(DIRT, 1); if (x > 46) lay(DIRT, smooth(1.5, .8, q)); }
    if (Math.abs(z - SWALE.z) < 2.2 && x > SWALE.x0 && x < 70) { lay(GRASS, smooth(2.2, 1.2, Math.abs(z - SWALE.z)) * .75); lay(GRAVEL, smooth(.9, .4, Math.abs(z - SWALE.z)) * .9); W[6] = Math.max(W[6], smooth(.7, .1, Math.abs(z - SWALE.z)) * smooth(18, 50, x) * .75); }
    if (Math.abs(x - DITCH.x) < 1.6 && z > DITCH.z0) { lay(GRAVEL, smooth(1.5, .7, Math.abs(x - DITCH.x))); W[6] = Math.max(W[6], smooth(.8, .1, Math.abs(x - DITCH.x)) * smooth(60, 69, z) * .8); }
    let bestEdge = 1e9; for (const r of ROADS) {
      if (!inRect(r.box, x, z) || (r.floor && z > PZ1)) continue; const e = toLine(r.pts, x, z), q = e.d - r.hw; if (q > 1.6) continue; const k = 1 - smooth(-.5, 1.1, q + (m - .5) * 1.4); lay(GRAVEL, r.floor ? k * .35 : k * (r.id === 'haul' ? .7 : .97)); lay(MUD, k * smooth(.55, .1, Math.abs(Math.abs(e.lat) - 1)) * (.42 + .5 * n));
      if (q < bestEdge) { bestEdge = q; T[0] = e.lat; T[1] = e.along; T[2] = 1 - smooth(-.8, .6, q); }
    }
    if (z > 70 && z < 74 && (Math.abs(x + 6.5) < 4.2 || Math.abs(x - 63) < 3.8)) lay(CONCRETE, smooth(70.4, 71.6, z));
  } else {
    lay(GRASS, 1); W[7] = smooth(.5, .72, fbm(x * .07, z * .07 + 31)) * (x < -58 ? .6 : .3);
    if (x > -62 && z > -26 && z < 74) lay(DIRT, smooth(3, 0, site) * .6);
    for (const [r, l] of CITY.paving) lay(l, 1 - smooth(-.4, .6, sdRect(r, x, z)));
    for (const r of CITY.streets) lay(ASPHALT, 1 - smooth(.2, 1.4, sdRect(r, x, z)));
    const d = inRect(RIVER_BOX, x, z) ? toLine(CITY.river, x, z).d : 1e9; if (d < 60 && !(z > 73 && z < 89)) { lay(DIRT, smooth(44, 30, d) * .5 * m); lay(MUD, smooth(CITY.riverHalf + 7, CITY.riverHalf, d)); } if (d < 60) W[6] = 1 - smooth(CITY.riverHalf - 1, CITY.riverHalf + 6, d);
    const r = Math.hypot(x - 25, z - 25); if (r > 290) { const f = smooth(280, 340, r) * smooth(.36, .5, fbm(x * .02 + 60, z * .02)); lay(MUD, f * .5); W[7] = Math.max(W[7], f * .55); }
  }
  for (const p of PUDDLES) { let q = Math.hypot((x - p[0]) / (p[2] + 1), (z - p[1]) / (p[3] + 1)); if (q > 1.7) continue; q += (fbm(x * .9 + 3, z * .9) - .5) * .7; if (q < 1.3) W[6] = Math.max(W[6], clamp((1.12 - q) * 1.5) * p[4]); }
  if (W[6] > .1 && site < .3) lay(MUD, W[6] * .75);
}

// ---------------------------------------------------------------- adaptive mesh: quadtree cells, triangulated so neighbours of any size share every vertex
const ORG = -487.5, ROOT = 1024, DIG = [-50.5, -14.5, -14.5 + 1, 22.5], CELL = .5, TILE = 6;
const HOLE = PLAN.building;
const line = (x0, z0, x1, z1, s) => [Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), s];
const FEATURES = [
  [...DIG, .5], [PX0 - 7.5, PZ0 - 7.5, PX1 + 7.5, PZ1 + 7.5, 1], [-46, 22, -22, 42, 1], [-35.5, 22, -32.5, 41, .5], [TRENCH.x0 - 1, TRENCH.z - 1.4, TRENCH.x1 + 1, TRENCH.z + 1.4, .5], [4, -14, 46, -10.4, 1],
  [-9, 41.5, 65, 44.5, .5], [-8, 46, -5, 72, .5], [61.5, 46, 64.5, 72, .5], [-10, 40, 66, 46, 1], [-11, 46, -2.5, 72, 1], [59, 46, 67, 72, 1], [SWALE.x0 - 1, SWALE.z - 2.2, SWALE.x1 + 2, SWALE.z + 2.2, 1], [DITCH.x - 1.8, DITCH.z0 - 1, DITCH.x + 1.8, 72, 1], [-58, 42, -35, 70, 1], [-34, 40, -10, 55, 1],
  [SITE.bounds[0], SITE.bounds[1], SITE.bounds[2], SITE.bounds[3], 2], [-90, 72, 140, 75, 2], [-90, 86, 140, 91, 4], [110, -66, 126, 74, 4], [64, -66, 112, -24, 4], [HOLE[0] - 1, HOLE[1] - 1, HOLE[2] + 1, HOLE[3] + 1, 1], [-14, -28, 68, -23, 2],
  ...PUDDLES.map((p) => [p[0] - p[2], p[1] - p[3], p[0] + p[2], p[1] + p[3], .5]),
  ...CITY.river.slice(1).map((b, i) => [...line(...CITY.river[i], ...b, 16)]), [-245, -170, -170, 150, 8], [-150, -80, 300, 180, 16],
];
// does any feature near this cell ask for cells smaller than it?
function tooCoarse(x, z, s) { for (const f of FEATURES) if (f[4] + Math.max(f[0] - x - s, x - f[2], f[1] - z - s, z - f[3], 0) * .75 < s) return true; return false; }
function buildMesh() {
  const child = [], cells = [], cellOf = [], key = new Map(), px = [], pz = []; const id = (x, z) => { const k = Math.round((x - ORG) * 4) * 8192 + Math.round((z - ORG) * 4); let i = key.get(k); if (i === undefined) { i = px.length; key.set(k, i); px.push(x); pz.push(z); } return i; }; const find = (x, z) => key.get(Math.round((x - ORG) * 4) * 8192 + Math.round((z - ORG) * 4));
  // vertices of the diggable grid come first, row by row, so a dig only re-uploads a few rows
  const gx = (DIG[2] - DIG[0]) / CELL + 1, gz = (DIG[3] - DIG[1]) / CELL + 1; for (let j = 0; j < gz; j++) for (let i = 0; i < gx; i++) id(DIG[0] + i * CELL, DIG[1] + j * CELL);
  (function split(n, x, z, s) {
    child[n] = -1; cellOf[n] = -1; const all = x >= HOLE[0] && z >= HOLE[1] && x + s <= HOLE[2] && z + s <= HOLE[3]; if (all) return;
    if (s > CELL && tooCoarse(x, z, s)) { const c = child.length; child[n] = c; child.push(-1, -1, -1, -1); const h = s / 2; split(c, x, z, h); split(c + 1, x + h, z, h); split(c + 2, x, z + h, h); split(c + 3, x + h, z + h, h); return; }
    cellOf[n] = cells.length; cells.push({ x, z, s, v: [id(x, z), id(x, z + s), id(x + s, z + s), id(x + s, z)], ring: null, c: -1 });
  })(0, ORG, ORG, ROOT);
  const edge = (out, ax, az, bx, bz) => { const mx = (ax + bx) / 2, mz = (az + bz) / 2, m = find(mx, mz); if (m === undefined || Math.abs(bx - ax) + Math.abs(bz - az) <= CELL) return; edge(out, ax, az, mx, mz); out.push(m); edge(out, mx, mz, bx, bz); };
  for (const c of cells) { const { x, z, s, v } = c, r = [v[0]]; edge(r, x, z, x, z + s); r.push(v[1]); edge(r, x, z + s, x + s, z + s); r.push(v[2]); edge(r, x + s, z + s, x + s, z); r.push(v[3]); edge(r, x + s, z, x, z); if (r.length > 4) c.ring = r; }
  for (const c of cells) if (c.ring) { c.c = px.length; px.push(c.x + c.s / 2); pz.push(c.z + c.s / 2); }
  const n = px.length, py = new Float32Array(n), w = new Uint8Array(n * 8), trk = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const h = py[i] = groundHeight(px[i], pz[i]); groundType(px[i], pz[i], h); for (let k = 0; k < 8; k++) w[i * 8 + k] = clamp(W[k]) * 255; trk.set(T, i * 3); }
  return { child, cells, cellOf, px: Float32Array.from(px), pz: Float32Array.from(pz), py, w, trk, n, gx, gz };
}
// index list of one cell (counter-clockwise seen from above)
function cellTris(c, out) { const v = c.v; if (c.ring) { const r = c.ring; for (let i = 0; i < r.length; i++) out.push(c.c, r[i], r[(i + 1) % r.length]); } else out.push(v[0], v[1], v[2], v[0], v[2], v[3]); }

// ---------------------------------------------------------------- textures
// Tileable fractal noise field 0..1
export function field(S, cells, oct, seed) {
  const r = rng(seed), out = new Float32Array(S * S); let amp = .5, tot = 0;
  for (let o = 0; o < oct; o++) {
    const c = Math.min(S, cells << o), g = Float32Array.from({ length: c * c }, () => r()), ia = new Int32Array(S), ib = new Int32Array(S), t = new Float32Array(S);
    for (let i = 0; i < S; i++) { const f = i / S * c, k = Math.floor(f), u = f - k; ia[i] = k; ib[i] = (k + 1) % c; t[i] = u * u * (3 - 2 * u); }
    for (let y = 0; y < S; y++) { const a = ia[y] * c, b = ib[y] * c, v = t[y]; for (let x = 0; x < S; x++) { const p = ia[x], q = ib[x], u = t[x]; out[y * S + x] += amp * ((g[a + p] * (1 - u) + g[a + q] * u) * (1 - v) + (g[b + p] * (1 - u) + g[b + q] * u) * v); } }
    tot += amp; amp *= .55;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
// Tileable cell noise: broken stone. Returns {edge: 0 at joints .. 1 in the middle, id: random per stone}
function stones(S, n, seed) {
  const r = rng(seed), px = Float32Array.from({ length: n * n }, () => r() * .9 + .05), py = Float32Array.from({ length: n * n }, () => r() * .9 + .05), pid = Float32Array.from({ length: n * n }, () => r()); const edge = new Float32Array(S * S), id = new Float32Array(S * S), k = n / S;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const fx = x * k, fy = y * k, cx = Math.floor(fx), cy = Math.floor(fy); let a = 9, b = 9, w = 0; for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) { const q = ((j + n) % n) * n + (i + n) % n, dx = i + px[q] - fx, dy = j + py[q] - fy, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; w = q; } else if (d < b) b = d; } edge[y * S + x] = Math.min(1, (Math.sqrt(b) - Math.sqrt(a)) * 2.1); id[y * S + x] = pid[w]; }
  return { edge, id };
}
const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
export function arrayTexture(data, S, layers, aniso) { const t = new THREE.DataArrayTexture(data, S, S, layers); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; t.anisotropy = aniso; t.needsUpdate = true; return t; }
// rgb = colour, a = height (drives blending, bump and puddle edges)
function groundTextures(S, aniso) {
  const data = new Uint8Array(S * S * 4 * 6), base = LAYERS.map((l) => rgb(TABLE[l][0])), N = S * S, lo = field(S, 3, 4, 'g-lo'), hi = field(S, 20, 3, 'g-hi'), lo2 = field(S, 5, 4, 'g-lo2'), r = rng('g-px'); const peb = stones(S, Math.round(S / 11), 'g-peb'), st = stones(S, Math.round(S / 9), 'g-st'), st2 = stones(S, Math.round(S / 21), 'g-st2');
  const put = (l, i, m, h, tr = 1, tg = 1, tb = 1) => { const o = (l * N + i) * 4, b = base[l]; data[o] = clamp(b[0] * m * tr, 0, 255); data[o + 1] = clamp(b[1] * m * tg, 0, 255); data[o + 2] = clamp(b[2] * m * tb, 0, 255); data[o + 3] = clamp(h) * 255; };
  for (let i = 0; i < N; i++) {
    const g = r(), stone = peb.id[i] > .945 ? clamp((peb.edge[i] - .2 - (peb.id[i] - .945) * 12) * 2.4) : 0, clod = 1 - Math.abs(hi[i] * 2 - 1);
    const dh = lo[i] * .5 + hi[i] * .4 + stone * .25; put(DIRT, i, .69 + (lo[i] * .18 + hi[i] * .55) * .72 + (g - .5) * .1 + stone * .12, dh, 1, 1 + stone * .03, .98 + stone * .14);
    const mh = lo2[i] * .62 + clod * .3; put(MUD, i, .66 + mh * .6 + (g - .5) * .03, mh * .9);
    const big = st2.id[i] > .9 && st2.edge[i] > .3, e = big ? st2 : st, id = e.id[i], cover = big ? 1 : id > .22 ? clamp((e.edge[i] - .1 - (1 - id) * .28) * 5) : 0, warm = (id * 37) % 1; // crushed stone bedded in its own fines
    put(GRAVEL, i, mix(.68 + lo2[i] * .24 + hi[i] * .16 + (g - .5) * .14, (.8 + ((id * 91) % 1) * .42) * (.78 + .22 * clamp(e.edge[i] * 2)) + (g - .5) * .06, cover), mix(.16 + hi[i] * .22, .5 + id * .3 + e.edge[i] * .2, cover), mix(1.035, 1 + warm * .06, cover), 1, mix(.93, 1 - warm * .09, cover));
    const spk = g > .93 ? .32 : g < .08 ? -.16 : 0; put(ASPHALT, i, .88 + hi[i] * .14 + (g - .5) * .2 + spk, .45 + (g - .5) * .3 + (hi[i] - .5) * .3);
    put(CONCRETE, i, .92 + lo2[i] * .08 + (g - .5) * .06 + (hi[i] - .5) * .08, .5 + (hi[i] - .5) * .2 + (g - .5) * .1);
  }
  // grass is drawn blade by blade
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }), R = rng('g-grass'); x.fillStyle = '#39461f'; x.fillRect(0, 0, S, S); x.lineCap = 'round'; const u = S / 512;
  for (let i = 0; i < 9000; i++) { const px = R() * S, py = R() * S, a = R() * 6.28, L = (7 + R() * 15) * u, t = i / 9000, v = .5; const dry = R() < .1; x.strokeStyle = dry ? `hsl(${44 + R() * 14} ${26 + R() * 14}% ${22 + t * 19}%)` : `hsl(${68 + R() * 22} ${27 + R() * 13}% ${15 + t * 21 + v * 8}%)`; x.lineWidth = (.9 + R() * 1.3) * u; for (const ox of px < 24 * u ? [0, S] : px > S - 24 * u ? [0, -S] : [0]) for (const oy of py < 24 * u ? [0, S] : py > S - 24 * u ? [0, -S] : [0]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.lineTo(px + ox + Math.cos(a) * L, py + oy + Math.sin(a) * L); x.stroke(); } }
  const im = x.getImageData(0, 0, S, S).data; for (let i = 0; i < N; i++) { const o = (GRASS * N + i) * 4; data[o] = im[i * 4]; data[o + 1] = im[i * 4 + 1]; data[o + 2] = im[i * 4 + 2]; data[o + 3] = Math.min(255, (im[i * 4 + 1] - 40) * 2.1 + 20); }
  // slopes of the gravel (xy) and soil (zw) height fields, for relief under the sun
  const nm = new Uint8Array(N * 4), at = (l, x, y) => data[(l * N + ((y + S) % S) * S + (x + S) % S) * 4 + 3]; for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i += 4) { nm[i] = clamp(128 + (at(GRAVEL, x + 1, y) - at(GRAVEL, x - 1, y)) * .5, 0, 255); nm[i + 1] = clamp(128 + (at(GRAVEL, x, y + 1) - at(GRAVEL, x, y - 1)) * .5, 0, 255); nm[i + 2] = clamp(128 + (at(DIRT, x + 1, y) - at(DIRT, x - 1, y)) * .9, 0, 255); nm[i + 3] = clamp(128 + (at(DIRT, x, y + 1) - at(DIRT, x, y - 1)) * .9, 0, 255); }
  const relief = new THREE.DataTexture(nm, S, S, THREE.RGBAFormat); relief.wrapS = relief.wrapT = THREE.RepeatWrapping; relief.magFilter = THREE.LinearFilter; relief.minFilter = THREE.LinearMipmapLinearFilter; relief.generateMipmaps = true; relief.anisotropy = Math.min(4, aniso); relief.onUpdate = () => { relief.image.data = null; relief.onUpdate = null; }; relief.needsUpdate = true;
  return { layers: arrayTexture(data, S, 6, aniso), relief };
}

// ---------------------------------------------------------------- shader: height-blended layers, tyre tracks, soil strata, wetness and standing water that reflects the sky
const uRain = { value: new THREE.Vector2(1, 0) };       // x: 1 when the scene has no reflection map of its own, y: snow cover
export const sky = { uNight: { value: 0 }, uTime: { value: 0 }, uSky: { value: new THREE.Color('#b9cbd8') }, uZenith: { value: new THREE.Color('#5f8fc4') } };
function groundMaterial(tex, wet) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.name = 'ground'; m.defines.SITE_OWN_WET = ''; const uniforms = { uG: { value: tex.layers }, uN: { value: tex.relief }, uWet: wet, ...sky, uRain };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aW0, aW1; attribute vec3 aTrk; varying vec4 vW0, vW1; varying vec3 vTrk, vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW0 = aW0; vW1 = aW1; vTrk = aTrk; vWp = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray; uniform sampler2DArray uG; uniform sampler2D uN; uniform vec3 uSky, uZenith; uniform vec2 uRain; uniform float uWet; varying vec4 vW0, vW1; varying vec3 vTrk, vWp; float gPud, gWet; vec2 gSlope;`)
      .replace('#include <map_fragment>', `
vec2 P = vWp.xz; float mac = texture(uG, vec3(P * .021 + .11, 0.)).a, mac2 = texture(uG, vec3(P.yx * .0067 + .2, 1.)).a;
vec4 t0 = texture(uG, vec3(P * .21, 0.)), t1 = texture(uG, vec3(P.yx * .17 + .37, 1.)), t2 = texture(uG, vec3(P * .37, 2.)), t3 = texture(uG, vec3(P * .31, 3.)), t4 = texture(uG, vec3(P * .33, 4.)), t5 = texture(uG, vec3(P * .23, 5.));
vec4 a4 = vW0 + .62 * vec4(t0.a, t1.a, t2.a, t3.a) * min(vec4(1.), vW0 * 7.); vec2 a2 = vW1.xy + .62 * vec2(t4.a, t5.a) * min(vec2(1.), vW1.xy * 7.);
float top = max(max(max(a4.x, a4.y), max(a4.z, a4.w)), max(a2.x, a2.y)) - .24; a4 = max(a4 - top, 0.); a2 = max(a2 - top, 0.); float sum = 1. / (dot(a4, vec4(1.)) + a2.x + a2.y);
vec4 g = (t0 * a4.x + t1 * a4.y + t2 * a4.z + t3 * a4.w + t4 * a2.x + t5 * a2.y) * sum; float soil = (a4.x + a4.y + a4.z) * sum; gSlope = (texture2D(uN, P * .37).xy - .5) * a4.z * sum * 1.5 + (texture2D(uN, P * .21).zw - .5) * (a4.x + a4.y * .8 + a4.w * .5) * sum * 1.1;
g.rgb *= mix(1., .72 + mac * .34 + mac2 * .3, .85);
float strata = smoothstep(-.42, -.62, vWp.y) * soil; float band = vWp.y + (mac - .5) * 1.1 + (t1.a - .5) * .12; vec3 clay = mix(vec3(1.36, 1.2, .98), vec3(1.2, 1.26, 1.36), smoothstep(-2.3, -3.1, band)); clay *= .9 + .14 * sin(band * 9.) * sin(band * 3.7 + 1.); g.rgb *= mix(vec3(1.), clay, strata);
g.rgb = mix(g.rgb, mix(vec3(.42, .2, .045), vec3(.5, .34, .06), t2.a) * (.5 + t0.a), clamp(vW1.w * 1.25 - .15 + (t2.a - .55) * 1.1, 0., 1.) * step(.02, vW1.w) * .8 * (a4.w * sum));
float lat = vTrk.x + (mac - .5) * .9, side = abs(abs(lat) - 1.); float rut = (1. - smoothstep(.2, .42, side)) * vTrk.z, tread = smoothstep(.1, .5, sin((vTrk.y + (side - .1) * sign(lat) * .8) * 23.)) * rut * (1. - smoothstep(6., 26., length(vViewPosition)));  g.rgb *= 1. - rut * .24 + tread * .2;
float pool = vW1.z; gPud = smoothstep(.47, .54, pool + (.5 - g.a) * .3 + (mac - .5) * .7 + (uWet - .3) * .35) * step(.03, pool); gWet = clamp(smoothstep(.08, .5, pool) + rut * .35 + smoothstep(.55, .75, mac) * .35 * soil + uWet * .55 * (1. - .4 * a4.w * sum) - .1, 0., 1.);
g.rgb *= mix(1., .58, gWet); g.rgb = mix(g.rgb, g.rgb * .5 + vec3(.05, .043, .032), gPud); float snow = clamp(uRain.y * 1.6 - g.a * .5 - mac * .4 - rut * .5, 0., 1.) * (1. - gPud); diffuseColor.rgb = mix(g.rgb, vec3(.8, .83, .87), snow); gWet *= 1. - snow;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gPud > .5 ? .07 : mix(.97, .64, gWet);')
      .replace('#include <normal_fragment_maps>', `
vec3 upV = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); normal = normalize(normal - ((viewMatrix * vec4(1., 0., 0., 0.)).xyz * gSlope.x + (viewMatrix * vec4(0., 0., 1., 0.)).xyz * gSlope.y));
normal = normalize(mix(normal, upV, gPud));`)
      .replace('#include <emissivemap_fragment>', `
float up = clamp(dot(normalize(vViewPosition), upV), 0., 1.); totalEmissiveRadiance += mix(uSky, uZenith, sqrt(up)) * (.04 + .96 * pow(1. - up, 4.)) * (gPud * .85 + gWet * .05 * (1. - gPud)) * uRain.x;`);
  };
  return m;
}

// Colours that windows, puddles and the river reflect. sky.js stores fog as a display colour, so convert it to light first.
const DAY = new THREE.Color('#3f74b4'), DARK = new THREE.Color('#070b16');
function updateSky(sim, fog, dt) {
  const { uSky, uZenith, uNight, uTime } = sky, s = sim.sky; uTime.value += dt; if (fog) { uSky.value.copy(fog.color); if (s) uSky.value.convertSRGBToLinear(); } uNight.value = s ? s.night : 0; if (!s) return;
  uZenith.value.lerpColors(DARK, DAY, s.day); const k = sim.weather?.kind; if (k && k !== 'clear' && k !== 'wind') uZenith.value.lerp(uSky.value, .8);
}

// ---------------------------------------------------------------- module
const state = { m: null };
export default {
  id: 'terrain',
  init(sim) {
    const mesh = state.m = buildMesh(); const { child, cells, cellOf, px, py, pz } = mesh, P = sim.physics, overlays = [], wet = { value: .3 }, original = py.slice(), originalW = mesh.w.slice();
    const leaf = (x, z) => { let n = 0, cx = ORG, cz = ORG, s = ROOT; if (x < cx || z < cz || x >= cx + s || z >= cz + s) return null; while (child[n] >= 0) { s /= 2; let q = 0; if (x >= cx + s) { q = 1; cx += s; } if (z >= cz + s) { q += 2; cz += s; } n = child[n] + q; } return cellOf[n] < 0 ? null : cells[cellOf[n]]; };
    const tri = { a: 0, b: 0, c: 0, u: 0, v: 0, w: 0 };
    const inTri = (a, b, c, x, z) => { const x0 = px[a], z0 = pz[a], e1x = px[b] - x0, e1z = pz[b] - z0, e2x = px[c] - x0, e2z = pz[c] - z0, d = e1x * e2z - e2x * e1z, qx = x - x0, qz = z - z0; const v = (qx * e2z - e2x * qz) / d, w = (e1x * qz - qx * e1z) / d; if (v < -1e-4 || w < -1e-4 || v + w > 1.0001) return false; tri.a = a; tri.b = b; tri.c = c; tri.u = 1 - v - w; tri.v = v; tri.w = w; return true; };
    const locate = (x, z) => { const c = leaf(x, z); if (!c) return null; const v = c.v; if (c.ring) { for (let i = 0, r = c.ring; i < r.length; i++) if (inTri(c.c, r[i], r[(i + 1) % r.length], x, z)) return tri; } else if (inTri(v[0], v[1], v[2], x, z) || inTri(v[0], v[2], v[3], x, z)) return tri; return null; };
    const over = (x, z) => { for (const o of overlays) if (inRect(o.rect, x, z)) return o; return null; };
    const api = sim.terrain = {
      grade: GRADE, pit: { rect: SITE.pit, floor: FLOOR, crest: PIT_CREST, bench: BENCH, digArea: [DIG[0] + 1, DIG[1] + 1, DIG[2] - 1, DIG[3] - 1] }, trench: TRENCH, basins: BASINS, puddles: PUDDLES, roads: ROADS.map((r) => ({ id: r.id, half: r.hw, pts: r.pts })),
      // 0 = dry ground, 0.3 = the day after rain (default), 1 = pouring
      get wetness() { return wet.value; }, set wetness(v) { wet.value = clamp(v); },
      // walking height. Inside the building footprint this is the Level 1 slab
      height(x, z) { if (inRect(HOLE, x, z)) return 0; const o = overlays.length && over(x, z); if (o) return o.y; const t = locate(x, z); return t ? py[t.a] * t.u + py[t.b] * t.v + py[t.c] * t.w : GRADE; },
      surface(x, z) {
        if (inRect(HOLE, x, z)) return 'concrete'; const o = overlays.length && over(x, z); if (o) return o.surface; const t = locate(x, z); if (!t) return 'dirt'; const { w } = mesh; let best = 0, bw = -1; for (let k = 0; k < 6; k++) { const v = w[t.a * 8 + k] * t.u + w[t.b * 8 + k] * t.v + w[t.c * 8 + k] * t.w; if (v > bw) { bw = v; best = k; } } const p = (w[t.a * 8 + 6] * t.u + w[t.b * 8 + 6] * t.v + w[t.c * 8 + 6] * t.w) / 255; return p > .56 - (wet.value - .3) * .3 ? 'water' : LAYERS[best];
      },
      normal(x, z, out = new THREE.Vector3()) { const t = !inRect(HOLE, x, z) && !(overlays.length && over(x, z)) && locate(x, z); if (!t) return out.set(0, 1, 0); const { a, b, c } = t, ux = px[b] - px[a], uy = py[b] - py[a], uz = pz[b] - pz[a], vx = px[c] - px[a], vy = py[c] - py[a], vz = pz[c] - pz[a]; out.set(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx).normalize(); if (out.y < 0) out.negate(); return out; },
      // raised paving built by other code (kerbs, pads): height() and surface() answer with it
      overlay(rect, y, surface = 'concrete') { overlays.push({ rect, y, surface }); },
      dig: (x, z, r = .9, depth = .3) => reshape(x, z, r, -Math.abs(depth)), fill: (x, z, r = 1.2, height = .3) => reshape(x, z, r, Math.abs(height)), restore,
    };
    // ---- digging: moves vertices of the fine pit grid only, relaxes over-steep faces, returns loose volume moved in m3
    const { gx, gz, w } = mesh; const tiles = new Map(), dirty = new Set(); let rows = null; const lowest = FLOOR - 3.6;
    const touch = (i0, j0, i1, j1) => { for (let j = Math.floor(Math.max(0, j0 - 1) / 12); j <= Math.floor(Math.min(gz - 2, j1) / 12); j++) for (let i = Math.floor(Math.max(0, i0 - 1) / 12); i <= Math.floor(Math.min(gx - 2, i1) / 12); i++) dirty.add(j * 64 + i); rows = rows ? [Math.min(rows[0], j0 - 1), Math.max(rows[1], j1 + 1)] : [j0 - 1, j1 + 1]; };
    function reshape(x, z, r, amount) {
      const fi = (x - DIG[0]) / CELL, fj = (z - DIG[1]) / CELL, n = Math.ceil(r / CELL) + 3, i0 = Math.max(2, Math.floor(fi) - n), i1 = Math.min(gx - 3, Math.ceil(fi) + n), j0 = Math.max(2, Math.floor(fj) - n), j1 = Math.min(gz - 3, Math.ceil(fj) + n); if (i0 > i1 || j0 > j1) return 0; let vol = 0;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = Math.hypot((i - fi) * CELL, (j - fj) * CELL) / r; if (q >= 1.15) continue; const k = j * gx + i, f = 1 - smooth(.45, 1.15, q), y = clamp(py[k] + amount * f * (.88 + .24 * noise(i * .9, j * .9)), lowest, GRADE + 2.2); vol += Math.abs(y - py[k]); py[k] = y; const o = k * 8; for (let e = 0; e < 8; e++) w[o + e] *= 1 - f; w[o + DIRT] += 200 * f; w[o + MUD] += 55 * f; mesh.trk[k * 3 + 2] *= 1 - f; }
      for (let pass = 0; pass < 3; pass++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * gx + i; for (const o of [1, gx]) { const e = k + o, d = py[k] - py[e], over = Math.abs(d) - .62; if (over > 0) { const m = Math.sign(d) * over * .4; py[k] -= m; py[e] += m; } } }
      touch(i0, j0, i1 + 1, j1 + 1); return vol * CELL * CELL * 1.2;
    }
    function restore() { py.set(original); w.set(originalW); for (let k = 0; k < gx * gz; k++) { groundType(px[k], pz[k], py[k]); mesh.trk.set(T, k * 3); } touch(1, 1, gx - 2, gz - 2); }
    // ---- colliders
    const info = { tag: 'terrain', terrain: true, friction: .9, get surface() { const p = sim.player.pos; return api.surface(p.x, p.z); } };
    const collider = (list) => { const idx = [], map = new Map(), pos = [], out = []; for (const c of list) cellTris(c, idx); for (const i of idx) { let k = map.get(i); if (k === undefined) { k = map.size; map.set(i, k); pos.push(px[i], py[i], pz[i]); } out.push(k); } return P._static(P.RAPIER.ColliderDesc.trimesh(Float32Array.from(pos), Uint32Array.from(out)).setFriction(.9), info); };
    const inDig = (c) => c.s === CELL && c.x >= DIG[0] && c.z >= DIG[1] && c.x + c.s <= DIG[2] && c.z + c.s <= DIG[3], fixed = [], byTile = new Map();
    for (const c of cells) if (inDig(c)) { const t = Math.floor((c.z - DIG[1]) / TILE) * 64 + Math.floor((c.x - DIG[0]) / TILE); if (!byTile.has(t)) byTile.set(t, []); byTile.get(t).push(c); } else fixed.push(c);
    collider(fixed); for (const [t, list] of byTile) tiles.set(t, collider(list));
    // solid backing under flat ground, so a fast falling object cannot slip through the thin mesh
    for (const r of [[-7.5, 36.6, 66, 71.5], [55, -4, 67, 36.6], [67, -18, 107, 71.5], [-0.5, -4, 55, -.6], [-7.5, -4, -.6, 36.6]]) P.box((r[0] + r[2]) / 2, GRADE - .95, (r[1] + r[3]) / 2, (r[2] - r[0]) / 2, .75, (r[3] - r[1]) / 2, null, info);
    api._flush = () => { let n = 0; for (const t of dirty) { P.remove(tiles.get(t)); tiles.set(t, collider(byTile.get(t))); dirty.delete(t); if (++n >= 4) break; } };
    api._takeRows = () => { const r = rows; rows = null; return r; };
    sim.zones.define({ id: 'terrain', name: 'Site grounds', exterior: true, lazy: false, chunk: [Infinity, Infinity], build(k) { this.extra = groundMeshes(sim, mesh, wet, api); buildPerimeter(k, sim); } });
  },
  fixed(dt, sim) { sim.terrain._flush(); },
  update(dt, sim) {
    const f = sim.scene.fog; updateSky(sim, f, dt); uRain.value.set(sim.scene.environment ? 0 : 1, sim.weather?.snowCover || 0); if (sim.weather?.wet != null) sim.terrain.wetness = .3 + .7 * sim.weather.wet; const s = state, rows = sim.terrain._takeRows(); if (rows && s.pit) s.pit.refresh(rows[0], rows[1]);
    const z = sim.zones.get('terrain'), c = sim.camera.position; if (z?.built) z.detail.visible = !(c.y < -.6 && inRect(HOLE, c.x, c.z));       // nothing outside can be seen from the basement
  },
};
// ---- render meshes: pit, site, street strip, surroundings
// far streets, car parks and park paths: thin ribbons draped over the ground, much cheaper than refining the mesh under them
function pavingStrips(api) {
  const v = [], i = [], quad = (a, b, c, d) => { const o = v.length; v.push(a, b, c, d); i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const ribbon = (pts, half, layer, off, step) => { const P = []; for (let k = 1; k < pts.length; k++) { const [ax, az] = pts[k - 1], [bx, bz] = pts[k], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / step)); for (let j = k > 1 ? 1 : 0; j <= n; j++) P.push([mix(ax, bx, j / n), mix(az, bz, j / n)]); } let last = null;
    P.forEach(([x, z], k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L * half, nz = (b[0] - a[0]) / L * half, lift = off + Math.max(0, Math.hypot(x - 25, z - 25) - 150) * .0035, y = Math.max(api.height(x, z), api.height(x + nx, z + nz), api.height(x - nx, z - nz), GRADE - .2) + lift, l = [x - nx, y, z - nz, layer], r = [x + nx, y, z + nz, layer]; if (last) quad(last[0], last[1], r, l); last = [l, r]; }); };
  for (const [pts, half] of CITY.ribbons) { ribbon(pts, half + 2.6, CONCRETE, .06, 24); ribbon(pts, half, ASPHALT, .13, 24); } for (const [r, l] of CITY.lots) { const y = GRADE + .05; quad([r[0], y, r[1], l], [r[0], y, r[3], l], [r[2], y, r[3], l], [r[2], y, r[1], l]); }
  const [cx, cz, cr] = CITY.parkCircle; for (const p of [...CITY.parkPaths, Array.from({ length: 25 }, (_, k) => [cx + Math.cos(k / 24 * 6.2832) * cr, cz + Math.sin(k / 24 * 6.2832) * cr])]) ribbon(p, 1.25, CONCRETE, .05, 3); return { v, i };
}
function groundMeshes(sim, mesh, wet, api) {
  const { px, py, pz, w, trk, cells, gx, gz } = mesh, q = sim.engine.quality, mat = groundMaterial(groundTextures(q.tex, q.aniso), wet), groups = { pit: [], site: [], street: [], city: [] };
  for (const c of cells) { const x = c.x + c.s / 2, z = c.z + c.s / 2; groups[x < -6 && x > -58.5 && z > -22.5 && z < 41.5 ? 'pit' : inRect(SITE.bounds, x, z, .5) ? 'site' : z > 0 && Math.abs(x - 25) < 150 ? 'street' : 'city'].push(c); }
  // smooth normals over the whole surface, so chunk borders do not show
  const nor = new Float32Array(mesh.n * 3), all = []; for (const c of cells) cellTris(c, all);
  const addNormal = (a, b, c, put) => { const ux = px[b] - px[a], uy = py[b] - py[a], uz = pz[b] - pz[a], vx = px[c] - px[a], vy = py[c] - py[a], vz = pz[c] - pz[a], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const i of [a, b, c]) if (!put || put(i)) { nor[i * 3] += x; nor[i * 3 + 1] += y; nor[i * 3 + 2] += z; } };
  for (let i = 0; i < all.length; i += 3) addNormal(all[i], all[i + 1], all[i + 2]);
  const enc = (out, i, k) => { const x = nor[i * 3], y = nor[i * 3 + 1], z = nor[i * 3 + 2], l = 127 / (Math.hypot(x, y, z) || 1); out[k * 4] = x * l; out[k * 4 + 1] = y * l; out[k * 4 + 2] = z * l; };
  return Object.entries(groups).map(([name, list]) => {
    const idx = [], map = new Int32Array(mesh.n).fill(-1), src = [], pre = name === 'pit' ? gx * gz : 0; for (let i = 0; i < pre; i++) { map[i] = i; src.push(i); }
    const tris = []; for (const c of list) cellTris(c, tris); for (const i of tris) { if (map[i] < 0) { map[i] = src.length; src.push(i); } idx.push(map[i]); }
    const flat = name === 'city' ? pavingStrips(api) : { v: [], i: [] }, own = src.length; for (const i of flat.i) idx.push(own + i);
    const n = own + flat.v.length, pos = new Float32Array(n * 3), no = new Int8Array(n * 4), w0 = new Uint8Array(n * 4), w1 = new Uint8Array(n * 4), tk = new Float32Array(n * 3);
    const write = (k) => { const i = src[k]; pos[k * 3] = px[i]; pos[k * 3 + 1] = py[i]; pos[k * 3 + 2] = pz[i]; enc(no, i, k); for (let e = 0; e < 4; e++) { w0[k * 4 + e] = w[i * 8 + e]; w1[k * 4 + e] = w[i * 8 + 4 + e]; } tk[k * 3] = trk[i * 3]; tk[k * 3 + 1] = trk[i * 3 + 1]; tk[k * 3 + 2] = trk[i * 3 + 2]; };
    for (let k = 0; k < own; k++) write(k); flat.v.forEach(([x, y, z, l], i) => { const k = own + i; pos.set([x, y, z], k * 3); no[k * 4 + 1] = 127; (l < 4 ? w0 : w1)[k * 4 + l % 4] = 255; }); const g = new THREE.BufferGeometry(), at = { position: [pos, 3], normal: [no, 4, true], aW0: [w0, 4, true], aW1: [w1, 4, true], aTrk: [tk, 3] }; for (const [a, d] of Object.entries(at)) g.setAttribute(a, new THREE.BufferAttribute(...d));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? Uint32Array.from(idx) : Uint16Array.from(idx), 1)); g.computeBoundingSphere(); const o = new THREE.Mesh(g, mat); o.name = 'ground-' + name; o.receiveShadow = true; o.castShadow = name === 'pit'; o.matrixAutoUpdate = false;
    if (name === 'pit') {
      const v = (i, j) => j * gx + i;
      state.pit = { mesh: o, refresh(j0, j1) {
        j0 = Math.max(0, j0); j1 = Math.min(gz - 1, j1); for (let k = j0 * gx; k < (j1 + 1) * gx; k++) nor[k * 3] = nor[k * 3 + 1] = nor[k * 3 + 2] = 0; const put = (i) => i < pre && i >= j0 * gx && i < (j1 + 1) * gx;
        for (let j = Math.max(0, j0 - 1); j <= Math.min(gz - 2, j1); j++) for (let i = 0; i < gx - 1; i++) { addNormal(v(i, j), v(i, j + 1), v(i + 1, j + 1), put); addNormal(v(i, j), v(i + 1, j + 1), v(i + 1, j), put); }
        for (let k = j0 * gx; k < (j1 + 1) * gx; k++) if (k % gx && k % gx < gx - 1 && k >= gx && k < pre - gx) write(k);
        for (const [a, [, s]] of Object.entries(at)) { const b = g.attributes[a]; b.addUpdateRange(j0 * gx * s, (j1 - j0 + 1) * gx * s); b.needsUpdate = true; }
      } };
    }
    return o;
  });
}

// ---------------------------------------------------------------- site perimeter: hoarding, fence, gates, signs, drains, open trench
const BRAND = '#17606c', AMBER = '#f0a72f', PAPER = '#f4f2ea', INK = '#16292f', DANGER = '#c8202b';
// one line of text shrunk to fit `max` pixels
export function print(g, str, x, y, size, o = {}) { const f = () => { g.font = `${o.w || 700} ${size}px ${o.cond === false ? 'Barlow' : '"Barlow Condensed"'}, Barlow, Arial, sans-serif`; }; f(); while (o.max && g.measureText(str).width > o.max && size > 5) { size *= .95; f(); } g.fillStyle = o.c || INK; g.textAlign = o.al || 'left'; g.textBaseline = 'middle'; g.fillText(str, x, y); return size; }
const bird = (g, x, y, s, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + s * .42); g.quadraticCurveTo(x + s * .28, y - s * .05, x + s * .5, y + s * .3); g.quadraticCurveTo(x + s * .72, y - s * .05, x + s, y + s * .42); g.quadraticCurveTo(x + s * .7, y + s * .28, x + s * .56, y + s * .66); g.lineTo(x + s * .5, y + s * .95); g.lineTo(x + s * .44, y + s * .66); g.quadraticCurveTo(x + s * .3, y + s * .28, x, y + s * .42); g.fill(); };
// the finished tower as an architect's illustration
function rendering(g, x, y, w, h) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); const s = g.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, '#7fb0cf'); s.addColorStop(.75, '#e9e4cf'); g.fillStyle = s; g.fillRect(x, y, w, h); const u = w / 100, gy = y + h * .86;
  g.fillStyle = '#9db3b5'; for (const [a, b, c] of [[0, 9, 16], [8, 7, 22], [84, 8, 20], [91, 10, 14]]) g.fillRect(x + a * u, gy - c * u, b * u, c * u); g.fillStyle = '#8f4a36'; g.fillRect(x + 5 * u, gy - 20 * u, 19 * u, 20 * u); g.fillStyle = '#d7e4e6'; for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) g.fillRect(x + (6.6 + i * 2.9) * u, gy - (18.4 - j * 3.8) * u, 1.7 * u, 2.2 * u);
  g.fillStyle = '#3f6f80'; g.fillRect(x + 27 * u, gy - 34 * u, 50 * u, 34 * u); for (let j = 0; j < 7; j++) { g.fillStyle = '#f2efe6'; g.fillRect(x + 26 * u, gy - (35 - j * 4.9) * u, 52 * u, 1.1 * u); for (let i = 0; i < 25; i++) { g.fillStyle = ['#5d93a4', '#7fb1bd', '#4c8192', '#a9cdd0'][(i * 7 + j * 5) % 4]; g.fillRect(x + (27.3 + i * 2) * u, gy - (33.6 - j * 4.9) * u, 1.75 * u, 3.5 * u); } }
  g.fillStyle = '#f2efe6'; g.fillRect(x + 60 * u, gy - 39 * u, 8 * u, 39 * u); g.fillStyle = DANGER; g.fillRect(x + 63.2 * u, gy - 37.5 * u, 1.6 * u, 5 * u); g.fillRect(x + 61.5 * u, gy - 35.8 * u, 5 * u, 1.6 * u); g.fillStyle = '#cfd6cf'; g.fillRect(x + 70 * u, gy - 12 * u, 20 * u, 12 * u); g.fillStyle = '#4c8192'; g.fillRect(x + 71 * u, gy - 10 * u, 18 * u, 6 * u);
  g.fillStyle = '#76875a'; g.fillRect(x, gy, w, h); g.fillStyle = '#c9c5b8'; g.fillRect(x, gy + 3 * u, w, 2.4 * u); for (let i = 0; i < 13; i++) { const tx = x + (3 + i * 7.9) * u, r = (2 + (i * 37 % 10) / 7) * u; g.fillStyle = '#5c4433'; g.fillRect(tx - .25 * u, gy - r, .5 * u, r + u); g.fillStyle = ['#c9772a', '#d9a33a', '#8b9a4a', '#b5512b'][i % 4]; g.beginPath(); g.arc(tx, gy - r * 1.7, r * 1.15, 0, 7); g.fill(); } g.restore();
}
function projectBoard(g, w, h) {
  g.fillStyle = PAPER; g.fillRect(0, 0, w, h); rendering(g, 0, 0, w * .5, h); const x = w * .53, m = w * .44, L = h / 100; print(g, 'Riverbend General Hospital', x, 12 * L, 13 * L, { w: 800, max: m, c: BRAND }); print(g, 'Patient Care Tower', x, 24 * L, 10.5 * L, { max: m }); g.fillStyle = AMBER; g.fillRect(x, 31.5 * L, m, 1.2 * L);
  const rows = [['96 beds, 6 operating rooms, new emergency department', ''], ['Owner', 'Riverbend Health Authority'], ['Construction', 'Kestrel Vale Constructors'], ['Architect', 'Halden + Osei Architects'], ['Structural', 'Brightwater Structural'], ['Mechanical, electrical', 'Tamsin Roy Engineering Group']]; rows.forEach(([a, b], i) => { const y = (39 + i * 7.6) * L; if (!b) { print(g, a, x, y, 5.6 * L, { w: 600, max: m }); return; } print(g, a, x, y, 5 * L, { w: 500, c: '#5b6c70', max: m * .36 }); print(g, b, x + m * .39, y, 5.8 * L, { w: 700, max: m * .61 }); });
  g.fillStyle = BRAND; g.fillRect(w * .5, h * .86, w * .5, h * .14); bird(g, x, h * .885, 9 * L, AMBER); print(g, 'Kestrel Vale Constructors', x + 11 * L, h * .932, 7.4 * L, { c: '#fff', max: m * .6 }); print(g, 'Opening 2028', w * .975, h * .932, 7.4 * L, { c: AMBER, al: 'right', max: m * .3 });
}
const brandBoard = (g, w, h) => { bird(g, h * .1, h * .1, h * .78, AMBER); print(g, 'Kestrel Vale', h * 1.05, h * .36, h * .6, { w: 800, c: '#fff', max: w - h * 1.2 }); print(g, 'Constructors', h * 1.05, h * .79, h * .3, { w: 500, c: '#cfe0df', max: w - h * 1.2 }); };
const PPE = {
  hat(g) { g.beginPath(); g.arc(0, .12, .5, Math.PI, 0); g.fill(); g.fillRect(-.72, .12, 1.44, .15); g.fillRect(-.09, -.5, .18, .3); },
  vest(g) { g.beginPath(); g.moveTo(-.5, -.55); g.lineTo(-.18, -.55); g.lineTo(0, -.1); g.lineTo(.18, -.55); g.lineTo(.5, -.55); g.lineTo(.55, .6); g.lineTo(-.55, .6); g.fill(); g.fillStyle = '#1d5aa6'; g.fillRect(-.56, .1, 1.12, .12); g.fillRect(-.36, -.55, .1, 1.15); g.fillRect(.26, -.55, .1, 1.15); },
  glasses(g) { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * .33, .05, .29, .22, 0, 0, 7); g.fill(); } g.fillRect(-.12, -.06, .24, .1); g.fillRect(-.74, -.1, .16, .1); g.fillRect(.58, -.1, .16, .1); },
  boots(g) { g.beginPath(); g.moveTo(-.34, -.6); g.lineTo(.12, -.6); g.lineTo(.12, .06); g.quadraticCurveTo(.6, .12, .62, .4); g.lineTo(-.34, .4); g.fill(); g.fillRect(-.38, .45, 1.02, .13); },
  gloves(g) { for (let i = 0; i < 4; i++) g.fillRect(-.36 + i * .18, -.6 + Math.abs(i - 1.5) * .08, .15, .6); g.beginPath(); g.moveTo(-.36, -.1); g.lineTo(.34, -.1); g.lineTo(.6, -.28); g.lineTo(.66, -.12); g.lineTo(.34, .3); g.lineTo(.3, .62); g.lineTo(-.32, .62); g.fill(); },
};
function ppeBoard(g, w, h) {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d5aa6'; g.fillRect(0, 0, w, h * .26); print(g, 'PPE required beyond this point', w / 2, h * .135, h * .16, { al: 'center', c: '#fff', max: w * .93 }); const list = [['hat', 'Hard hat'], ['vest', 'Hi-vis vest'], ['glasses', 'Safety glasses'], ['boots', 'Safety boots'], ['gloves', 'Gloves at task']];
  list.forEach(([n, t], i) => { const x = w * (i + .5) / 5, r = Math.min(w * .085, h * .22), y = h * .52; g.fillStyle = '#1d5aa6'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.save(); g.translate(x, y); g.scale(r, r); g.fillStyle = '#fff'; PPE[n](g); g.restore(); print(g, t, x, h * .86, h * .1, { al: 'center', max: w * .18, w: 600 }); });
}
function rulesBoard(g, w, h) {
  g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.fillStyle = BRAND; g.fillRect(0, 0, w, h * .13); print(g, 'Site safety rules', w * .06, h * .068, h * .09, { c: '#fff', max: w * .88 }); const R = ['Report to the site office on arrival', 'No work without an orientation', 'Tie off above 3 m (10 ft)', 'Keep out from under suspended loads', 'Make eye contact before passing equipment', 'Guardrails go back before you leave', 'Report every incident and near miss', 'Hospital next door: control dust and noise'];
  R.forEach((t, i) => { const y = h * (.195 + i * .1); g.fillStyle = AMBER; g.fillRect(w * .06, y - h * .034, h * .068, h * .068); print(g, String(i + 1), w * .06 + h * .034, y + 1, h * .06, { al: 'center', w: 800 }); print(g, t, w * .06 + h * .095, y, h * .055, { w: 600, max: w * .8 }); });
}
const dangerBoard = (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = DANGER; g.fillRect(0, 0, w, h * .4); print(g, 'DANGER', w / 2, h * .21, h * .34, { al: 'center', w: 800, c: '#fff', max: w * .8 }); print(g, 'Construction area', w / 2, h * .57, h * .2, { al: 'center', max: w * .9 }); print(g, 'Keep out. No unauthorised entry.', w / 2, h * .81, h * .15, { al: 'center', w: 600, max: w * .9 }); };
const wayBoard = (g, w, h) => { g.fillStyle = '#1f4f9c'; g.fillRect(0, 0, w, h); g.fillStyle = DANGER; g.fillRect(0, 0, w, h * .46); print(g, 'Emergency', w * .05, h * .24, h * .34, { c: '#fff', max: w * .62, w: 800 }); print(g, 'Main entrance', w * .05, h * .64, h * .2, { c: '#fff', max: w * .6 }); print(g, 'Hospital open during construction', w * .05, h * .86, h * .13, { c: '#fff', w: 500, max: w * .7 }); g.fillStyle = '#fff'; for (const y of [.23, .68]) { const s = h * .13, x = w * .87, cy = h * y; g.beginPath(); g.moveTo(x + s, cy); g.lineTo(x, cy - s); g.lineTo(x, cy - s * .38); g.lineTo(x - s * 1.3, cy - s * .38); g.lineTo(x - s * 1.3, cy + s * .38); g.lineTo(x, cy + s * .38); g.lineTo(x, cy + s); g.fill(); } };
const infoBoard = (g, w, h) => { g.fillStyle = PAPER; g.fillRect(0, 0, w, h); print(g, 'Good neighbour notice', w * .06, h * .13, h * .15, { c: BRAND, w: 800, max: w * .88 }); g.fillStyle = AMBER; g.fillRect(w * .06, h * .22, w * .88, h * .02); ['Site hours 07:00 to 17:30, Monday to Friday', 'Saturday 08:00 to 16:00 by permit', 'Noise limit applies 07:00 to 19:00', 'Questions or concerns: ask at the site office, Gate B', 'Site emergency, day or night: 555-0142'].forEach((t, i) => print(g, t, w * .06, h * (.34 + i * .13), h * .095, { w: 600, max: w * .88 })); };
const careBoard = (g, w, h) => { const c = ['#1b6470', '#e8893a', '#f0c04c', '#7f9f5b', '#c4503a']; g.fillStyle = '#e9e4d2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = w * (i + .5) / 26, k = (i * 53 % 17) / 17, H = h * (.34 + k * .32); g.fillStyle = c[i * 3 % 5]; g.beginPath(); g.roundRect(x - w * .015, h - H, w * .03, H + 20, w * .012); g.fill(); g.fillStyle = ['#8d5a3b', '#d9a47c', '#5f3a26', '#efc8a4'][i * 7 % 4]; g.beginPath(); g.arc(x, h - H - w * .012, w * .0125, 0, 7); g.fill(); } print(g, 'Building better care for Riverbend', w * .5, h * .19, h * .24, { al: 'center', c: BRAND, w: 800, max: w * .9 }); };
const gateBoard = (letter, l1, l2, bg) => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); print(g, letter, w * .2, h * .53, h * .92, { al: 'center', c: '#fff', w: 800 }); print(g, l1, w * .38, h * .34, h * .3, { c: '#fff', w: 800, max: w * .58 }); print(g, l2, w * .38, h * .7, h * .2, { c: '#fff', w: 600, max: w * .58 }); };
function buildPerimeter(k, sim) {
  const G = GRADE, Z = 72, r = k.rand, [bx0, bz0, bx1] = SITE.bounds; const art = (key, draw, x, y, z, w, h, px, ry = 0, o = {}) => k.sign({ custom: draw, key: 'site-' + key, px }, x, y, z, w, h, { ry, ...o });
  // ---- plywood hoarding along the street: painted outside, framed and braced inside
  const hoarding = (x0, x1, windows = []) => {
    const n = Math.max(1, Math.round((x1 - x0) / 2.44)), w = (x1 - x0) / n, H = 2.44;
    for (let i = 0; i < n; i++) {
      const x = x0 + w * (i + .5), t = .93 + r() * .1, c = [28 * t, 112 * t, 126 * t].map((v) => Math.round((v / 255) ** 2.2 * 255)), glass = windows.includes(i), panel = (y0, y1, a, b) => { k.boxMM('paint', a, G + y0, Z - .009, b, G + y1, Z + .009, { color: c, skip: '-z' }); k.quad('ply', [b, G + y0, Z - .01], [a, G + y0, Z - .01], [a, G + y1, Z - .01], [b, G + y1, Z - .01], { cast: false }); };
      if (glass) { panel(0, 1.35, x - w / 2, x + w / 2); panel(2, H, x - w / 2, x + w / 2); panel(1.35, 2, x - w / 2, x - .55); panel(1.35, 2, x + .55, x + w / 2); k.quad('chainlink', [x - .55, G + 1.35, Z], [x + .55, G + 1.35, Z], [x + .55, G + 2, Z], [x - .55, G + 2, Z]); for (const [a, b, d, e] of [[-.62, 1.28, .62, 1.35], [-.62, 2, .62, 2.07], [-.62, 1.35, -.55, 2], [.55, 1.35, .62, 2]]) k.boxMM('paint', x + a, G + b, Z + .009, x + d, G + e, Z + .03, { color: AMBER, cast: false, skip: '-z' }); } else panel(0, H, x - w / 2, x + w / 2);
      k.box('lumber', x - w / 2, G, Z - .07, .09, H - .04, .09, { cast: false, skip: '-y' }); k.bar('lumber', [x - w / 2, G + 1.85, Z - .1], [x - w / 2, G + .14, Z - 1.25], .04, .09, { cast: false }); k.box('concrete', x - w / 2, G, Z - 1.32, .55, .42, .5, { cast: false, skip: '-y' });
    }
    for (const y of [.12, 1.18, 2.24]) k.boxMM('lumber', x0, G + y, Z - .11, x1, G + y + .09, Z - .07, { cast: false, uv0: 1 }); k.boxMM('paint', x0, G + H, Z - .12, x1, G + H + .035, Z + .035, { color: '#e9ecea', cast: false });
    k.boxMM('paint', x0, G + .15, Z + .009, x1, G + .5, Z + .02, { color: '#20292c', cast: false, skip: '-z-x+x' }); k.boxMM('paint', x0, G + 2.3, Z + .009, x1, G + 2.36, Z + .02, { color: AMBER, cast: false, skip: '-z-x+x' });
    k.collider((x0 + x1) / 2, G, Z - .03, x1 - x0, H, .12, { surface: 'ply' }); k.collider((x0 + x1) / 2, G, Z - .85, x1 - x0, .7, 1.5, { surface: 'lumber' });
  };
  hoarding(bx0, -10.35, [13]); hoarding(-2.65, 59.65, [6, 15]); hoarding(66.35, 68.25); hoarding(69.85, bx1, [9]);
  const zf = Z + .045; art('brand', brandBoard, -50, 1.3, zf, 4.6, 1.25, 150); art('care', careBoard, -39, 1.25, zf, 6.4, 1.5, 130); art('ppe', ppeBoard, -30, 1.25, zf, 2.5, 1.5, 200); art('danger', dangerBoard, -13.2, 1.35, zf, 1.6, 1.15, 200); art('ppe', ppeBoard, -16.2, 1.25, zf, 2.5, 1.5, 200); art('brand', brandBoard, -22.5, 1.3, zf, 4.6, 1.25, 150);
  art('way', wayBoard, .6, 1.3, zf, 2.9, 1.3, 170); art('board', projectBoard, 7.8, 1.27, zf, 3.2, 1.6, 150); art('brand', brandBoard, 17.5, 1.3, zf, 4.6, 1.25, 150); art('care', careBoard, 26, 1.25, zf, 6.4, 1.5, 130); art('info', infoBoard, 33.5, 1.28, zf, 2.1, 1.5, 200); art('brand', brandBoard, 41, 1.3, zf, 4.6, 1.25, 150); art('rules', rulesBoard, 48.5, 1.26, zf, 1.35, 1.65, 210); art('way', wayBoard, 53, 1.3, zf, 2.9, 1.3, 170); art('danger', dangerBoard, 57.6, 1.35, zf, 1.6, 1.15, 200);
  art('danger', dangerBoard, 71.2, 1.35, zf, 1.6, 1.15, 200); art('ppe', ppeBoard, 73.9, 1.25, zf, 2.5, 1.5, 200); art('brand', brandBoard, 83, 1.3, zf, 4.6, 1.25, 150); art('care', careBoard, 100, 1.25, zf, 6.4, 1.5, 130);
  // inside faces, for people already on site
  art('rules', rulesBoard, 71.6, 1.35, Z - .13, 1.35, 1.65, 210, Math.PI); art('ppe', ppeBoard, 74.4, 1.3, Z - .13, 2.5, 1.5, 200, Math.PI); art('info', infoBoard, 56.4, 1.3, Z - .13, 2.1, 1.5, 200, Math.PI); art('brand', brandBoard, 30, 1.35, Z - .13, 4.6, 1.25, 150, Math.PI, { back: false });
  // ---- main project board on steel posts, readable from the street
  for (const x of [75.4, 80.6]) { k.box('galv', x, G, 71.35, .16, 6.3, .16, { solid: true }); k.box('concrete', x, G, 71.35, .6, .12, .6); k.bar('galv', [x, 3.6, 71.35], [x, G + .1, 69.9], .1, .1); }
  k.box('paint', 78, 3, 71.47, 6.5, 3.35, .07, { color: '#dfe3e1' }); art('board', projectBoard, 78, 4.68, 71.52, 6.3, 3.15, 150); k.box('paint', 78, 3.35, 71.425, 5.4, 2.6, .02, { color: BRAND }); art('thanks', (g, w, h) => { bird(g, w * .04, h * .16, h * .6, AMBER); print(g, 'Go home safe', w * .3, h * .36, h * .36, { c: '#fff', w: 800, max: w * .66 }); print(g, 'Thank you for your work today', w * .3, h * .7, h * .17, { c: '#cfe0df', w: 500, max: w * .66 }); }, 78, 4.65, 71.4, 5, 2, 130, Math.PI);
  // ---- gates
  const leaf = (x, z, ry, w, cls) => { k.push(x, G + .06, z, ry); const H = 2.25; for (const u of [0, w]) k.pipe('galv', [u, 0, 0], [u, H, 0], .03, { seg: 6 }); for (const y of [0, H / 2, H]) k.pipe('galv', [0, y, 0], [w, y, 0], .024, { seg: 6 }); k.pipe('galv', [0, 0, 0], [w, H / 2, 0], .016, { seg: 4 }); k.quad('chainlink', [0, 0, 0], [w, 0, 0], [w, H, 0], [0, H, 0]); if (cls) k.quad('debrisNet', [.05, .1, .02], [w - .05, .1, .02], [w - .05, H - .1, .02], [.05, H - .1, .02]); k.collider(w / 2, 0, 0, w, H, .08); k.pop(); };
  const post = (x, z, h = 2.75) => { k.cyl('galv', x, G, z, .085, h, { seg: 10, solid: true }); k.sphere('galv', x, G + h, z, .09, { seg: 8 }); };
  for (const [x0, x1, A] of [[-10.2, -2.8, true], [59.8, 66.2, false]]) {
    post(x0, Z); post(x1, Z); const w = (x1 - x0) / 2 - .15; leaf(x0, Z - .1, Math.PI / 2 + .06, w, true); leaf(x1, Z - .1, Math.PI / 2 - .06, w, true);
    const sx = A ? x1 + 1.5 : x0 - 1.5, d = A ? gateBoard('A', 'Deliveries in', 'Report to gate attendant', '#1e7a46') : gateBoard('B', 'Exit only', 'Stop. Watch for pedestrians', DANGER); for (const u of [-1.05, 1.05]) k.box('galv', sx + u, 2, Z - .02, .06, 1.6, .06); k.box('paint', sx, 2.45, Z - .02, 2.4, 1.1, .03, { color: '#e9ecea' }); art(A ? 'gateA' : 'gateB', d, sx, 3, Z + .005, 2.3, 1, 190); art(A ? 'gateA' : 'gateB', d, sx, 3, Z - .045, 2.3, 1, 190, Math.PI);
    art('spd', (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = w * .05; g.strokeRect(w * .04, h * .03, w * .92, h * .94); print(g, 'SITE SPEED', w / 2, h * .17, h * .15, { al: 'center', max: w * .8, w: 800 }); print(g, '10', w / 2, h * .52, h * .52, { al: 'center', w: 800 }); print(g, 'km/h', w / 2, h * .86, h * .14, { al: 'center' }); }, x1 + (A ? .55 : -7.4), 1.6, Z - .14, .6, .8, 200, Math.PI);
  }
  post(68.3, Z, 2.9); post(69.8, Z, 2.9); k.box('galv', 69.05, 2.42, Z, 1.6, .1, .1); k.box('paint', 69.05, 2.52, Z, 1.6, .42, .05, { color: '#1d5aa6' }); for (const s of [0, Math.PI]) art('ped', (g, w, h) => { g.fillStyle = '#1d5aa6'; g.fillRect(0, 0, w, h); print(g, 'Pedestrian gate', w / 2, h * .34, h * .46, { al: 'center', c: '#fff', max: w * .92 }); print(g, 'All visitors sign in', w / 2, h * .76, h * .28, { al: 'center', c: '#fff', w: 500, max: w * .9 }); }, 69.05, 2.73, Z + (s ? -.03 : .03), 1.56, .4, 230, s);
  leaf(68.35, Z - .08, Math.PI / 2, 1.35, false); k.boxMM('concrete', 68.35, G, Z - 1.1, 69.75, G + .07, Z + .2, { solid: true, cast: false }); sim.terrain.overlay([68.35, Z - 1.1, 69.75, Z + .12], G + .07);
  // ---- chain-link fence with privacy mesh on the other three sides. bare = stretches [from, to] in metres without mesh
  const fence = (a, b, bare = []) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 3.05), w = L / n, H = 2.1; k.push(a[0], G, a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]));
    for (let i = 0; i <= n; i++) k.pipe('galv', [i * w, -.1, 0], [i * w, H + .04, 0], .032, { seg: 6 }); k.pipe('galv', [0, H, 0], [L, H, 0], .022, { seg: 5 }); k.pipe('galv', [0, .06, 0], [L, .06, 0], .006, { seg: 3 }); k.quad('chainlink', [0, .03, 0], [L, .03, 0], [L, H, 0], [0, H, 0]);
    for (let i = 0; i < n; i++) { const m = (i + .5) * w; if (bare.some(([p, q]) => m > p && m < q)) continue; const s0 = r() * .05, s1 = r() * .05, t = .82 + r() * .3; k.quad('debrisNet', [i * w + .03, .14 + s0, .035], [(i + 1) * w - .03, .14 + s1, .035], [(i + 1) * w - .03, H - .08 - s1, .035], [i * w + .03, H - .08 - s0, .035], { color: [255 * Math.min(1, t), 255 * Math.min(1, t), 255 * Math.min(1, t)] }); }
    for (let i = 4; i < n; i += 9) { art('danger', dangerBoard, (i + .5) * w, 1.35, .06, .9, .65, 200); art('danger', dangerBoard, (i + .5) * w, 1.35, -.04, .9, .65, 200, Math.PI); } k.collider(L / 2, -.2, 0, L, H + .2, .1, { surface: 'galv' }); k.pop();
  };
  fence([bx0, bz0], [bx1, bz0], [[58, 90], [122, 150]]); fence([bx1, bz0], [bx1, Z], [[30, 48]]); fence([bx0, Z], [bx0, bz0], [[2, 26]]);
  // ---- drains with filter socks, manhole at the end of the new storm line
  const disc = (n, R, rr) => { const p = []; for (let i = 0; i <= n; i++) p.push([Math.cos(i / n * Math.PI * 2) * R, 0, Math.sin(i / n * Math.PI * 2) * R]); return [p, rr]; };
  BASINS.forEach(([x, z], i) => { const y = sim.terrain.height(x, z), street = i > 6; k.push(x, y, z); k.box('concrete', 0, -.2, 0, 1.05, .215, 1.05, { cast: false, skip: '-y' }); k.box('paint', 0, .012, 0, .74, .008, .74, { color: '#0b0c0d', cast: false, skip: '-y' }); for (let j = -3; j <= 3; j++) k.box('paint', j * .108, .015, 0, .05, .022, .74, { color: '#34373a', cast: false, skip: '-y' }); for (const s of [-1, 1]) k.box('paint', 0, .015, s * .36, .74, .024, .05, { color: '#34373a', cast: false, skip: '-y' }); if (!street) { const [p, rr] = disc(12, .86, .1); k.tube('paint', p, rr, { seg: 6, bend: .01, arc: 1, color: '#5d6147', cast: false }); } k.pop(); });
  k.cyl('concrete', 48.6, G - .1, TRENCH.z, .72, .26, { seg: 18, solid: true, cast: false }); k.cyl('paint', 48.6, G + .16, TRENCH.z, .36, .025, { seg: 16, color: '#3a3d40', cast: false });
  // ---- storm line in the open trench: green pipe on gravel bedding, lengths ready to lay, steel plate crossing, orange fence both sides
  const py = G - TRENCH.depth + .13, tz = TRENCH.z; k.pipe('paint', [5.4, py, tz], [26.2, py, tz], .1, { color: '#3f8a4c', seg: 10, cast: false }); for (let x = 5.6; x < 26; x += 4.1) k.pipe('paint', [x, py, tz], [x + .24, py, tz], .125, { color: '#357a42', seg: 10, cast: false, caps: true });
  for (let i = 0; i < 5; i++) { const z = -6.6 + (i % 3) * .24 + (i > 2 ? .12 : 0), y = G + .2 + (i > 2 ? .21 : 0); k.pipe('paint', [13, y, z], [17.1, y, z], .1, { color: '#3f8a4c', seg: 10, open: true }); k.pipe('paint', [13, y, z], [13.24, y, z], .125, { color: '#357a42', seg: 10, cast: false }); } for (const x of [13.7, 16.4]) k.box('lumber', x, G, -6.36, .09, .09, 1.1); k.collider(15, G, -6.36, 4.2, .5, .85, { surface: 'plastic' });
  k.box('paint', 27, G - .005, tz, 2.9, .032, 3, { color: '#5b4a40', solid: true, cast: false, surface: 'metal' }); for (const s of [-1, 1]) k.quad('paint', [27 - 1.45, G + .028, tz + s * 1.42 + .06], [27 + 1.45, G + .028, tz + s * 1.42 + .06], [27 + 1.45, G + .028, tz + s * 1.42 - .06], [27 - 1.45, G + .028, tz + s * 1.42 - .06], { color: AMBER, cast: false }); sim.terrain.overlay([25.55, tz - 1.5, 28.45, tz + 1.5], G + .027, 'metal');
  const snow = (x0, x1, z) => { const n = Math.round((x1 - x0) / 2.6), w = (x1 - x0) / n; for (let i = 0; i <= n; i++) k.pipe('galv', [x0 + i * w, G - .1, z + .02], [x0 + i * w + (r() - .5) * .08, G + 1.25, z + .02], .016, { seg: 4, cast: false }); for (let i = 0; i < n; i++) { const a = x0 + i * w, m = a + w / 2, b = a + w, s = .04 + r() * .07; for (const [p, q, sp, sq] of [[a, m, 0, s], [m, b, s, 0]]) k.quad('snowFence', [p, G + .08 - sp * .4, z], [q, G + .08 - sq * .4, z], [q, G + 1.1 - sq, z], [p, G + 1.1 - sp, z]); } k.collider((x0 + x1) / 2, G, z, x1 - x0, 1.15, .06); };
  snow(3.4, 25.3, -7.5); snow(28.7, 46.6, -7.5); snow(3.4, 25.3, -14); snow(28.7, 46.6, -14);
}
