// Geometry of the tower crane, its trolley, hook block and the loads it flies. Slewing parts are modelled in a local frame whose origin is the
// crane centreline at world y = 0: +x runs out along the jib, +z is the operator's right hand side, y is the real height above datum.
import * as THREE from '../../vendor/three.js';
import { SITE, GRADE } from '../config.js';

const { x: X, z: Z } = SITE.towerCrane;
export const SPEC = { x: X, z: Z, jib: SITE.towerCrane.jib, mast: 45.65, jibY: 48.6, anchor: 48.1, ropeMin: 1.55, throat: .74, rMin: 3.6, rMax: 60.5, eye: [1.62, 48.02, 1.92] };
// Rated capacity, 62 m jib, 2 part line: [radius m, tonnes]. Matches the logistics drawing C-101 and the laydown planner.
export const CHART = [[20, 8.0], [25, 6.5], [30, 5.4], [35, 4.5], [40, 3.8], [45, 3.2], [50, 2.8], [55, 2.45], [62, 2.1]];
export function capacity(r) { if (r <= CHART[0][0]) return CHART[0][1]; for (let i = 1; i < CHART.length; i++) if (r <= CHART[i][0]) { const [a, p] = CHART[i - 1], [b, q] = CHART[i]; return p + (q - p) * (r - a) / (b - a); } return CHART[CHART.length - 1][1]; }
export const WIND = { glass: 30, forms: 40, any: 50 }; // gust limits at the hook, km/h

const Y = '#f0b20a', YD = '#d79c06', GR = '#5d656a', DK = '#26292c', LG = '#c9cdcd', WH = '#eeede6', RD = '#c8202c', OR = '#f26a1b', CO = '#a8a49a', GRATE = '#767d80';
const SOLID = new Set(['paint', 'concrete', 'rebar', 'ply', 'lumber', 'block', 'steelRed', 'concreteRaw']);
// one batch per material: whether it casts is decided by the material, not by each bar, which halves the draw calls
const batch = (k) => { const make = k._buf; k._buf = (mat, x, z, c, shell) => make.call(k, mat, x, z, SOLID.has(mat), shell); return k; };
const kit = (sim, seed) => batch(new sim.Kit(sim, { noPhysics: true, rand: sim.rng(seed) }));
const tint = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };
const P = 'paint', rod = (k, a, b, r = .04, color = Y, seg = 6) => k.pipe(P, a, b, r, { color, seg }), sq = (k, a, b, w, color = Y, h = w) => k.bar(P, a, b, w, h, { color });

// Load chart board, drawn once and used at the mast base and in the cab
const chartSign = { key: 'tc-chart', px: 420, custom: (g, w, h) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#15181a'; g.fillRect(0, 0, w, h * .15); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${h * .072}px "Barlow Condensed", Arial`; g.fillText('TC-1  LOAD CHART', w / 2, h * .055); g.font = `600 ${h * .042}px Barlow, Arial`; g.fillText('Jib 62 m, 2 part line', w / 2, h * .115);
  g.fillStyle = '#15181a'; g.font = `700 ${h * .05}px Barlow, Arial`; g.fillText('Radius m', w * .28, h * .19); g.fillText('Capacity t', w * .72, h * .19); g.font = `700 ${h * .062}px Barlow, Arial`; const H = h * .068; CHART.forEach(([r, t], i) => { const y = h * .225 + H * i; if (i % 2 === 0) { g.fillStyle = '#eceeee'; g.fillRect(w * .04, y, w * .92, H); } g.fillStyle = '#15181a'; g.fillText(String(r), w * .28, y + H * .54); g.fillText(t.toFixed(t % .1 ? 2 : 1), w * .72, y + H * .54); });
  g.fillStyle = '#ffe100'; g.fillRect(0, h * .85, w, h * .15); g.fillStyle = '#15181a'; g.font = `700 ${h * .04}px Barlow, Arial`; g.fillText('Between lines use the longer radius', w / 2, h * .895); g.fillText('Rigging counts as load', w / 2, h * .95); g.strokeStyle = '#15181a'; g.lineWidth = Math.max(2, w * .012); g.strokeRect(1, 1, w - 2, h - 2);
} };

// ---- mast, footing, enclosure and building tie (static, in the zone kit, always visible) ------------------
export function buildStatic(k, sim, ties) {
  batch(k); k.bucket = 'shell'; const y0 = GRADE + .35, H = 3.03, N = 15, s = 1, top = y0 + H * N; k.push(X, 0, Z);
  k.box('concrete', 0, GRADE - .5, 0, 6.2, .85, 6.2, { solid: true }); k.boxMM(P, -3.1, y0 - .001, -3.1, 3.1, y0 + .002, -2.98, { color: '#ffd400' });
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { k.box(P, a, y0, b, .2, SPEC.mast - y0, .2, { color: Y, uv0: 1 }); k.box(P, a, y0, b, .62, .05, .62, { color: GR }); for (const [u, v] of [[-.22, -.22], [.22, -.22], [.22, .22], [-.22, .22]]) k.cyl(P, a + u, y0 + .05, b + v, .03, .1, { seg: 5, color: GR }); }
  const F = [[[-s, -s], [s, -s]], [[s, -s], [s, s]], [[s, s], [-s, s]], [[-s, s], [-s, -s]]];
  for (let i = 0; i < N; i++) {
    const y = y0 + i * H, c = i % 5 === 4 ? YD : Y; for (const [j, [a, b]] of F.entries()) {
      const p = (i + j) % 2 ? a : b, r = (i + j) % 2 ? b : a; rod(k, [p[0], y + .08, p[1]], [r[0], y + H / 2, r[1]], .046, c); rod(k, [r[0], y + H / 2, r[1]], [p[0], y + H - .08, p[1]], .046, c); sq(k, [a[0], y + H - .05, a[1]], [b[0], y + H - .05, b[1]], .09, c); if (!(i % 3)) sq(k, [a[0], y + H / 2, a[1]], [b[0], y + H / 2, b[1]], .07, c); }
    if (i) for (const [a] of F) { k.box(P, a[0], y - .24, a[1], .29, .48, .29, { color: YD }); k.box(P, a[0] * 1.17, y - .16, a[1], .05, .32, .1, { color: GR }); k.box(P, a[0], y - .16, a[1] * 1.17, .1, .32, .05, { color: GR }); } // sleeve joints and their pins
  }
  // offset ladders with a landing every second section
  for (let i = 0; i < 8; i++) { const a = y0 + (i ? i * H * 2 - .9 : 0), b = Math.min(top, y0 + (i + 1) * H * 2 + .25), x = i % 2 ? .42 : -.42, z = -.62; for (const u of [-.2, .2]) k.box(P, x + u, a, z, .035, b - a, .06, { color: LG, uv0: 1 }); for (let y = a + .25; y < b; y += .3) rod(k, [x - .2, y, z], [x + .2, y, z], .014, LG, 4); if (i) { const y = a; k.box(P, 0, y, -.05, 1.85, .05, 1.8, { color: GRATE }); k.box(P, x, y + .051, -.62, .7, .01, .55, { color: DK }); for (const u of [-.88, .88]) rod(k, [u, y + 1, -.9], [u, y + 1, .85], .022, LG, 5); rod(k, [-.88, y + 1, .85], [.88, y + 1, .85], .022, LG, 5); } }
  k.tube(P, [[2.9, y0 + .06, 1.4], [1.14, y0 + .06, .8], [1.14, y0 + .6, .75], [1.14, top - .4, .75]], .035, { color: DK, seg: 6 }); // power feed
  // enclosure, gate on the south side
  const R = 3.5, h = 2.1, posts = []; for (let i = 0; i <= 3; i++) { const u = -R + i * R * 2 / 3; posts.push([u, -R], [u, R]); if (i && i < 3) posts.push([-R, u], [R, u]); }
  for (const [x, z] of posts) k.pipe(P, [x, GRADE, z], [x, GRADE + h, z], .032, { color: LG, seg: 6 });
  for (const [a, b] of [[[-R, -R], [R, -R]], [[R, -R], [R, R]], [[-R, R], [-R, -R]], [[-R, R], [-R / 3, R]], [[R / 3, R], [R, R]], [[-R / 3 + .04, R], [R / 3 - .04, R]]]) { for (const y of [.08, h - .03]) rod(k, [a[0], GRADE + y, a[1]], [b[0], GRADE + y, b[1]], .021, LG); k.quad('chainlink', [a[0], GRADE + .08, a[1]], [b[0], GRADE + .08, b[1]], [b[0], GRADE + h - .03, b[1]], [a[0], GRADE + h - .03, a[1]], {}); const L = Math.hypot(b[0] - a[0], b[1] - a[1]); k.collider((a[0] + b[0]) / 2, GRADE, (a[1] + b[1]) / 2, a[1] === b[1] ? L : .08, h, a[1] === b[1] ? .08 : L, { tag: 'fence' }); }
  k.box(P, R / 3 - .16, GRADE + 1, R + .03, .12, .16, .06, { color: '#c9a227' }); // padlock hasp
  k.box(P, 2.55, y0, 1.7, .5, 1.5, .7, { color: '#6f777b' }); k.box(P, 2.28, y0 + .25, 1.7, .03, 1.1, .56, { color: '#7f888c' }); k.box(P, 2.25, y0 + .9, 1.9, .05, .2, .06, { color: RD }); // main disconnect
  const f = R + .045, sg = (t, x, y, w, hh) => { k.box(P, x, GRADE + y - hh / 2, f - .012, w, hh, .012, { color: LG }); k.sign(t, x, GRADE + y, f, w, hh); };
  sg(chartSign, 2.35, 1.16, 1.12, 1.45); sg({ head: 'TOWER CRANE TC-1', headBg: '#15181a', text: 'Highline Crane\nOperator: Walt Jennings\nLead rigger: Tess Boudreau\nRadio channel 4', bg: '#fff', align: 'left', px: 520, headH: .22 }, -2.35, 1.42, 1.5, .86); sg({ head: 'DANGER', text: 'Authorised persons only', bg: '#fff', border: RD, px: 420 }, 0, 1.45, .8, .5);
  sg({ head: 'STOP LIFTING AT', headBg: OR, text: 'Glass and panels 30 km/h\nForms 40 km/h\nEverything 50 km/h\nGust at the hook', bg: '#fff', align: 'left', px: 520, headH: .22 }, -2.35, .55, 1.5, .76);
  k.pop(); k.collider(X, GRADE, Z, 2.3, SPEC.mast - GRADE, 2.3, { tag: 'mast' });
  // tie frames: a collar round the mast and three struts to brackets on the slab edge
  for (const y of ties) {
    k.push(X, y, Z); for (const [a, b] of F) { sq(k, [a[0] * 1.24, 0, a[1] * 1.24], [b[0] * 1.24, 0, b[1] * 1.24], .2, GR, .24); } for (const [a] of F) k.box(P, a[0] * 1.24, -.2, a[1] * 1.24, .34, .4, .34, { color: tint(GR, .8) });
    const W = 54.52 - X; for (const [a, b] of [[[-1.24, -1.24], [W, -4]], [[-1.24, 1.24], [W, 4]], [[-1.24, 1.24], [W, -4]]]) { k.pipe(P, [a[0], 0, a[1]], [b[0], 0, b[1]], .085, { color: GR, seg: 8 }); const d = Math.hypot(b[0] - a[0], b[1] - a[1]), t = .5 / d; k.pipe(P, [b[0] + (a[0] - b[0]) * t, 0, b[1] + (a[1] - b[1]) * t], [b[0] + (a[0] - b[0]) * t * 2.2, 0, b[1] + (a[1] - b[1]) * t * 2.2], .055, { color: LG, seg: 8 }); }
    for (const z of [-4, 4]) { k.box(P, W + .03, -.17, z, .06, .34, .7, { color: tint(GR, .85) }); k.box(P, W + .16, -.12, z, .26, .24, .1, { color: GR }); for (const u of [-.25, .25]) for (const v of [-.1, .1]) k.cyl(P, W + .06, v, z + u, .025, .05, { rz: -Math.PI / 2, seg: 5, color: LG }); } k.pop();
  }
}

// ---- everything that turns ----------------------------------------------------------------
export function buildSlew(sim) {
  const k = kit(sim, 'tc-slew'), J = SPEC.jibY, T = SPEC.mast;
  k.cyl(P, 0, T, 0, 1.32, .16, { seg: 28, color: GR }); k.cyl(P, 0, T + .16, 0, 1.18, .16, { seg: 28, color: LG }); k.cyl(P, 0, T + .32, 0, 1.3, .2, { seg: 28, color: GR }); for (const [x, z] of [[1.05, .8], [-1.05, -.8]]) { k.cyl(P, x, T + .1, z, .17, .85, { seg: 10, color: OR }); k.cyl(P, x, T + .95, z, .1, .12, { seg: 8, color: DK }); } // slew ring and drives
  const b = T + .52; k.box(P, 0, b, 0, 2.3, .28, 2.3, { color: Y }); for (const x of [-.9, .9]) for (const z of [-.9, .9]) k.box(P, x, b + .28, z, .2, J + 1.4 - b - .28, .2, { color: Y });
  for (const z of [-.9, .9]) { rod(k, [-.9, b + .4, z], [.9, J - .1, z], .05); rod(k, [.9, J + .1, z], [-.9, J + 1.3, z], .05); sq(k, [-.9, J, z], [.9, J, z], .16); sq(k, [-.9, J + 1.4, z], [.9, J + 1.4, z], .16); } for (const x of [-.9, .9]) { sq(k, [x, J, -.9], [x, J, .9], .16); sq(k, [x, J + 1.4, -.9], [x, J + 1.4, .9], .16); }
  // tower head
  const ax = -.35, ay = 57.2, foot = [[-.9, -.9], [.9, -.9], [.9, .9], [-.9, .9]], L = (t, [x, z]) => [x + (ax + Math.sign(x) * .16 - x) * t, J + 1.4 + (ay - J - 1.4) * t, z + (Math.sign(z) * .16 - z) * t];
  for (const p of foot) sq(k, L(0, p), L(1, p), .15); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const p = foot[j], q = foot[(j + 1) % 4], a = i / 5, c = (i + 1) / 5; rod(k, L(c, p), L(c, q), .034); rod(k, (i + j) % 2 ? L(a, p) : L(a, q), (i + j) % 2 ? L(c, q) : L(c, p), .034); }
  k.box(P, ax, ay - .1, 0, .62, .5, .5, { color: YD }); for (const z of [-.12, .12]) k.cyl(P, ax, ay + .16, z - .04, .24, .08, { rx: Math.PI / 2, seg: 14, color: GR }); for (const u of [-.2, .2]) k.box(P, ax - .55, J + 1.5, u, .03, ay - J - 1.4, .05, { color: LG }); for (let y = J + 1.8; y < ay; y += .3) rod(k, [ax - .55, y, -.2], [ax - .55, y, .2], .013, LG, 4); // sheaves and ladder
  rod(k, [ax, ay + .4, 0], [ax, ay + 3, 0], .035, LG); rod(k, [ax, ay + 1.4, 0], [ax, ay + 1.4, .75], .02, LG); rod(k, [ax, ay + 1.4, .75], [ax, ay + 1.7, .75], .02, LG); k.cyl(P, ax, ay + 3, 0, .09, .05, { seg: 8, color: DK }); k.sphere('emissive', ax, ay + 3.13, 0, .1, { seg: 8, color: '#ff2a1a' });
  // jib: triangular truss, 30 bays, coloured tip
  const n = 30, x0 = 1.0, dx = 2.05, W = .65, B = J, U = J + 1.38, tip = x0 + n * dx; const col = (i) => (i >= n - 4 ? ((i >> 1) % 2 ? WH : RD) : Y);
  for (const z of [-W, W]) { k.boxMM(P, x0 - .1, B - .08, z - .075, x0 + (n - 4) * dx, B + .08, z + .075, { color: Y }); for (let i = n - 4; i < n; i++) k.boxMM(P, x0 + i * dx, B - .08, z - .075, x0 + (i + 1) * dx, B + .08, z + .075, { color: col(i) }); }
  k.boxMM(P, .9, U - .08, -.08, x0 + (n - 4) * dx, U + .08, .08, { color: Y }); for (let i = n - 4; i < n - 1; i++) k.boxMM(P, x0 + i * dx, U - .08, -.08, x0 + (i + 1) * dx, U + .08, .08, { color: col(i) });
  for (let i = 0; i < n; i++) { const a = x0 + i * dx, m = a + dx / 2, e = a + dx, c = col(i), last = i === n - 1; for (const z of [-W, W]) { rod(k, [a, B, z], last ? [a, U, 0] : [m, U, 0], .036, c); if (!last) rod(k, [m, U, 0], [e, B, z], .036, c); } sq(k, [a, B, -W], [a, B, W], .08, c, .07); rod(k, [a, B, i % 2 ? -W : W], [e, B, i % 2 ? W : -W], .026, c); if (i % 5 === 0 && i) { for (const z of [-W, W]) k.box(P, a, B - .15, z, .34, .3, .2, { color: YD }); k.box(P, m, U - .13, 0, .34, .26, .2, { color: YD }); } }
  sq(k, [tip, B, -W], [tip, B, W], .16, RD); k.box(P, tip + .1, B - .3, 0, .3, .6, .34, { color: RD }); rod(k, [tip - dx, U, 0], [tip, B, -W], .05, RD); rod(k, [tip - dx, U, 0], [tip, B, W], .05, RD); k.cyl(P, tip, B + .1, 0, .05, .5, { seg: 6, color: DK }); k.sphere('emissive', tip, B + .68, 0, .08, { seg: 8, color: '#ff2a1a' });
  for (const [y, z] of [[B + .42, -.14], [B + .42, .14], [B + .16, -.32], [B + .16, .32]]) k.pipe(P, [.4, y, z], [tip, y, z], .011, { color: '#3a3d40', seg: 3 }); // hoist and trolley ropes
  for (let r = 10; r <= 60; r += 10) for (const s of [-1, 1]) { k.box(P, r, B - .02, s * (W + .1), .86, .5, .02, { color: DK }); k.sign({ text: String(r), bg: '#fff', fg: '#111', border: '#111', px: 260, weight: 800 }, r, B + .23, s * (W + .114), .82, .46, { ry: s > 0 ? 0 : Math.PI }); }
  for (const x of [9.2, 29.7]) { k.box(P, x, B - .5, -W - .16, .42, .3, .2, { color: LG, rx: -.35 }); rod(k, [x, B - .2, -W - .16], [x, B, -W], .02, GR); } // work lights
  // pendants, with their pinned joints
  const pend = (a, c, r) => { k.pipe(P, a, c, r, { color: GR, seg: 6 }); for (const t of [.33, .66]) { const m = a.map((v, i) => v + (c[i] - v) * t), d = a.map((v, i) => v + (c[i] - v) * (t + .012)); sq(k, m, d, r * 3.4, DK); } };
  for (const z of [-.12, .12]) { pend([ax + .2, ay + .16, z], [x0 + 10.5 * dx, U + .1, z], .034); pend([ax + .2, ay + .24, z], [x0 + 21.5 * dx, U + .1, z], .034); pend([ax - .2, ay + .2, z], [-12.4, J + .3, z * 7.5], .04); } for (const x of [x0 + 10.5 * dx, x0 + 21.5 * dx]) k.box(P, x, U, 0, .3, .24, .36, { color: YD });
  counterJib(k, J); cab(k); return k.group();
}
function counterJib(k, J) {
  const E = -16.1, D = J + .2; for (const z of [-.95, .95]) k.ibeam(P, [-.8, J, z], [E, J, z], .24, .42, { color: Y, tf: .03, tw: .03 }); for (let x = -2.4; x > E; x -= 1.95) { sq(k, [x, J, -.95], [x, J, .95], .12, Y, .16); rod(k, [x, J - .1, -.95], [x + 1.95, J - .1, .95], .03, Y); } sq(k, [E, J, -.95], [E, J, .95], .2, Y, .42);
  k.boxMM(P, -11.9, D, -1.15, -.95, D + .045, 1.15, { color: GRATE }); // deck
  for (const z of [-1.2, 1.2]) { for (let x = -1; x > -12.2; x -= 1.55) rod(k, [x, D - .1, z], [x, D + 1.1, z], .022, Y, 5); for (const y of [.56, 1.1]) rod(k, [-1, D + y, z], [-12, D + y, z], .022, Y, 5); k.boxMM(P, -12, D, z - .012, -1, D + .13, z + .012, { color: Y }); }
  // hoist winch
  k.at(-8.5, D + .045, 0, 0, () => { k.box(P, 0, 0, 0, 1.7, .14, 1.9, { color: GR }); for (const z of [-.72, .5]) k.cyl(P, 0, .68, z, .56, .05, { rx: Math.PI / 2, seg: 18, color: OR }); k.cyl(P, 0, .68, -.68, .4, 1.18, { rx: Math.PI / 2, seg: 18, color: '#4a4d4f' }); for (let i = 0; i < 9; i++) k.cyl(P, 0, .68, -.64 + i * .126, .43, .062, { rx: Math.PI / 2, seg: 14, color: '#55595b', open: true }); k.box(P, 0, .14, .72, .8, 1.05, .34, { color: OR }); k.cyl(P, -.72, .62, -.55, .24, .95, { rx: Math.PI / 2, seg: 12, color: '#3f6fa0' }); k.box(P, .5, .14, -.86, .3, .9, .1, { color: OR }); });
  k.pipe(P, [-8.2, D + 1.1, 0], [-.35, J + 1.7, 0], .011, { color: '#3a3d40', seg: 3 });
  // control cabinets
  for (const [i, x] of [-3.2, -4.25, -5.3].entries()) { k.box(P, x, D + .045, .62, .95, 1.75, .6, { color: '#d9dcda' }); k.box(P, x, D + .1, .306, .86, 1.6, .02, { color: '#cfd3d1' }); k.box(P, x + .33, D + .85, .29, .04, .2, .03, { color: DK }); if (!i) k.box(P, x - .2, D + 1.3, .29, .16, .16, .02, { color: '#ffd400' }); } k.box(P, -6.4, D + .045, -.6, .8, .7, .7, { color: GR }); k.box(P, -2.6, D + .045, -.7, .55, .5, .4, { color: RD });
  // counterweight slabs hanging between the beams
  for (let i = 0; i < 6; i++) { const x = -12.75 - i * .56, h = 2.95 + (i % 2) * .06, c = tint(CO, .9 + k.rand() * .16); k.box(P, x, J - h + .5, 0, .5, h, 1.6, { color: c, shade: [.82, 1] }); k.box(P, x, J + .42, 0, .5, .16, 2.3, { color: c }); for (const z of [-.45, .45]) rod(k, [x, J + .56, z], [x, J + .74, z], .025, GR, 5); } for (const s of [-1, 1]) k.sign({ text: '6 x 2.9 t', bg: 'none', fg: '#33302b', px: 200, weight: 800 }, -14.15, J - .9, s * .81, 1.7, .42, { ry: s > 0 ? 0 : Math.PI });
  for (const s of [-1, 1]) { k.box(P, -7.4, D + .16, s * 1.25, 6.2, 1.12, .03, { color: '#15181a' }); k.sign({ text: 'HIGHLINE CRANE', bg: '#15181a', fg: '#ffd400', px: 110, weight: 800 }, -7.4, D + .72, s * 1.272, 6.1, 1.04, { ry: s > 0 ? 0 : Math.PI }); }
}
function cab(k) {
  const x0 = .98, x1 = 2.92, z0 = 1.18, z1 = 2.66, y = 46.55, h = 2.24, w = WH, t = .055, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, fr = DK, xf = x1 - .34; // the front glass leans out at the top
  sq(k, [.2, y - .06, 1.0], [x1 - .3, y - .06, 1.0], .16, Y); for (const x of [.4, 1.9]) sq(k, [x, y - .08, .9], [x, y - .08, z1], .12, Y); // brackets off the turntable
  k.boxMM(P, x0, y - .06, z0, xf, y, z1, { color: GR }); k.boxMM(P, x0 - .05, y + h, z0 - .06, x1 + .12, y + h + .09, z1 + .06, { color: w }); k.boxMM(P, x0 + .1, y + h + .09, z0 + .25, x0 + 1.05, y + h + .42, z1 - .25, { color: LG }); k.boxMM(P, x0 + .16, y + h + .15, z0 + .235, x0 + .99, y + h + .36, z0 + .25, { color: DK }); // floor, roof, air conditioner
  for (const z of [z0, z1]) { k.box(P, x0, y, z, t, h, t, { color: fr }); sq(k, [xf, y, z], [x1, y + h, z], t, fr); k.box(P, xm - .08, y, z, t, h, t, { color: fr }); sq(k, [x0, y + h - .03, z], [x1, y + h - .03, z], t, fr); sq(k, [x0, y + .03, z], [xf, y + .03, z], t, fr); }
  for (const [x, v] of [[xf, y + .02], [x1, y + h - .03]]) sq(k, [x, v, z0], [x, v, z1], t, fr); const mid = (v) => xf + (x1 - xf) * v / h; sq(k, [mid(.78), y + .78, z0], [mid(.78), y + .78, z1], .04, fr);
  k.boxMM(P, x0 - .02, y, z0, x0 + .02, y + h, z1, { color: w }); for (const z of [z0, z1]) k.boxMM(P, x0, y + .04, z - .02, xm - .1, y + (z === z0 ? h : .95), z + .02, { color: w }); k.boxMM(P, x0 + .2, y + .06, z0 - .05, x0 + .82, y + 1.98, z0 - .02, { color: Y }); k.box(P, x0 + .74, y + 1, z0 - .08, .1, .04, .04, { color: DK }); // back, door
  const pane = (a, b, c, d) => k.quad('glass', a, b, c, d, { cast: false }); for (const [z, f] of [[z0, 1], [z1, 0]]) { const q = [[xm, y + .04, z], [xf, y + .04, z], [x1, y + h - .05, z], [xm, y + h - .05, z]]; pane(...(f ? q.reverse() : q)); } pane([x0, y + .95, z1], [xm, y + .95, z1], [xm, y + h - .05, z1], [x0, y + h - .05, z1]); pane([xf, y + .04, z1], [xf, y + .04, z0], [x1, y + h - .05, z0], [x1, y + h - .05, z1]);
  // chair, armrest consoles, joysticks, screen
  k.box(P, 1.5, y, zm, .5, .28, .42, { color: DK }); k.box(P, 1.52, y + .28, zm, .54, .13, .52, { color: '#33373a' }); k.box(P, 1.24, y + .38, zm, .13, .74, .5, { color: '#33373a', rz: .12 }); k.box(P, 1.17, y + 1.13, zm, .09, .2, .28, { color: '#2a2d30', rz: .12 });
  for (const s of [-1, 1]) { const z = zm + s * .4; k.box(P, 1.68, y + .3, z, .62, .26, .17, { color: '#4a5054' }); k.box(P, 1.8, y + .56, z, .34, .03, .19, { color: DK }); k.cyl(P, 1.84, y + .59, z, .016, .15, { seg: 6, color: '#111' }); k.sphere(P, 1.84, y + .77, z, .036, { seg: 8, color: s > 0 ? RD : '#222' }); for (let i = 0; i < 4; i++) k.cyl(P, 1.68 + (i % 2) * .05, y + .59, z - .05 + (i >> 1) * .09, .014, .012, { seg: 6, color: ['#1a8a4c', '#ffd400', RD, '#eee'][i] }); }
  k.box(P, 2.42, y + .62, z1 - .2, .05, .3, .4, { color: DK, ry: .35 }); k.sign({ key: 'tc-lmi', px: 700, custom: (g, w2, h2) => { g.fillStyle = '#0d1a14'; g.fillRect(0, 0, w2, h2); g.fillStyle = '#7dff9e'; g.font = `700 ${h2 * .3}px Barlow, Arial`; g.fillText('61%', w2 * .06, h2 * .36); g.font = `600 ${h2 * .15}px Barlow, Arial`; g.fillText('R 36.8 m   2.65 t', w2 * .06, h2 * .62); g.fillStyle = '#ffe100'; g.fillRect(w2 * .06, h2 * .75, w2 * .54, h2 * .12); } }, 2.392, y + .77, z1 - .21, .34, .24, { ry: -Math.PI / 2 + .35 });
  rod(k, [2.4, y, z1 - .2], [2.42, y + .62, z1 - .2], .018, DK); k.sign(chartSign, x1 - .42, y + 1.35, z0 + .05, .3, .39, { ry: 0 }); k.box(P, 2.1, y, z0 + .16, .22, .3, .16, { color: RD }); k.cyl(P, 1.32, y + .62, z1 - .12, .035, .1, { seg: 8, color: '#eee' }); k.box(P, 2.0, y + 1.72, z1 - .1, .16, .24, .07, { color: DK });
  rod(k, [x0 + .1, y + h + .5, z0 - .04], [x1, y + h + .5, z0 - .04], .016, LG, 5);
}

export function buildTrolley(sim) { // origin: jib bottom chord, centre of the trolley
  const k = kit(sim, 'tc-trolley'), w = .8; for (const z of [-w, w]) { sq(k, [-.85, -.16, z], [.85, -.16, z], .1, OR, .18); for (const x of [-.7, .7]) k.cyl(P, x, 0, z * .82 - .05, .1, .1, { rx: Math.PI / 2, seg: 10, color: GR }); }
  for (const x of [-.85, 0, .85]) sq(k, [x, -.22, -w], [x, -.22, w], .1, OR); for (const x of [-.34, .34]) { k.cyl(P, x, -.42, -.045, .21, .09, { rx: Math.PI / 2, seg: 14, color: GR }); for (const z of [-.09, .09]) k.box(P, x, -.62, z, .16, .42, .025, { color: OR }); }
  k.box(P, -1.75, -.85, .1, 1.5, .04, .8, { color: GRATE }); for (const [x, z] of [[-2.48, -.28], [-2.48, .48], [-1.02, -.28], [-1.02, .48]]) rod(k, [x, -.85, z], [x, .02, z], .02, OR, 5); for (const z of [-.28, .48]) rod(k, [-2.48, -.35, z], [-1.02, -.35, z], .018, OR, 5); rod(k, [-2.48, -.35, -.28], [-2.48, -.35, .48], .018, OR, 5); return k.group(); // maintenance basket
}
export function buildHook(sim) { // origin: centre of mass of the block. Ropes leave at x = +-.3, y = .1
  const k = kit(sim, 'tc-hook'); for (const z of [-.13, .13]) { k.box(P, 0, -.22, z, .74, .62, .035, { color: Y }); for (let i = 0; i < 3; i++) k.box(P, -.24 + i * .24, -.21, z * 1.16, .09, .56, .008, { color: DK, rz: .5 }); k.box(P, 0, -.32, z * 1.35, .5, .26, .06, { color: YD }); }
  k.cyl(P, 0, .1, -.06, .3, .12, { rx: Math.PI / 2, seg: 20, color: GR }); k.cyl(P, 0, .1, -.19, .055, .38, { rx: Math.PI / 2, seg: 8, color: LG }); k.box(P, 0, -.44, 0, .22, .16, .24, { color: GR }); k.cyl(P, 0, -.56, 0, .055, .14, { seg: 8, color: LG });
  k.tube(P, [[0, -.5, 0], [0, -.62, 0], [-.13, -.72, 0], [-.13, -.88, 0], [0, -.96, 0], [.13, -.88, 0], [.135, -.78, 0]], .042, { color: OR, seg: 8, bend: .09, arc: 4 }); rod(k, [.0, -.63, 0], [.125, -.79, 0], .014, LG, 5); k.sign({ text: '8 t', bg: '#15181a', fg: '#ffd400', px: 500, weight: 800 }, 0, -.19, .172, .22, .13); return k.group();
}

// Ropes, slings, tag lines, the concrete stream and the plumb laser: one instanced cylinder, one draw call
export function buildCables(sim, n) {
  const g = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true); g.translate(0, .5, 0); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); const mesh = new THREE.InstancedMesh(g, sim.mats.get(P), n); mesh.frustumCulled = false; mesh.castShadow = true; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.name = 'crane-ropes';
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), d = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), zero = new THREE.Matrix4().makeScale(0, 0, 0), c = new THREE.Color(); for (let i = 0; i < n; i++) { mesh.setMatrixAt(i, zero); mesh.setColorAt(i, c.set('#fff')); }
  return { mesh, color(i, hex) { mesh.setColorAt(i, c.set(hex)); mesh.instanceColor.needsUpdate = true; }, set(i, a, b, r) { d.subVectors(b, a); const L = d.length(); if (L < .001) return this.hide(i); q.setFromUnitVectors(up, d.divideScalar(L)); mesh.setMatrixAt(i, m.compose(a, q, s.set(r, L, r))); mesh.instanceMatrix.needsUpdate = true; }, hide(i) { mesh.setMatrixAt(i, zero); mesh.instanceMatrix.needsUpdate = true; } };
}

// ---- loads ---------------------------------------------------------------------------------
// size [x,y,z] is the solid; origin of the group = centre of mass = centre of that box. lugs are sling points, leg = sling length.
const fromProp = (sim, k, name, opts, fallback) => { if (sim.props.has(name)) k.prop(name, 0, 0, 0, { solid: false, ...opts }); else fallback(); };
export const LOADS = {
  test: { name: 'Test block', kg: 2000, size: [1.1, .8, .9], leg: 1.6, wind: 'any', cd: 1.1, make(k) { k.box('concrete', 0, 0, 0, 1.1, .8, .9); for (const x of [-.5, .5]) k.box(P, x, 0, 0, .12, .802, .904, { color: '#ffd400' }); for (const x of [-.38, .38]) for (const z of [-.28, .28]) k.tube(P, [[x - .06, .78, z], [x - .06, .9, z], [x + .06, .9, z], [x + .06, .78, z]], .013, { color: GR, bend: .05 }); for (const s of [0, Math.PI]) k.sign({ text: 'TEST 2.0 t', bg: 'none', fg: '#111', px: 420, weight: 800 }, 0, .42, s ? -.455 : .455, .8, .26, { ry: s }); }, lugs: [[-.38, .5, -.28], [.38, .5, -.28], [.38, .5, .28], [-.38, .5, .28]] },
  rebar: { name: 'Rebar, 2 bundles', kg: 1890, size: [6.5, .26, .62], leg: 3.4, wind: 'any', cd: 1.2, make(k) { // 25M x 6.5 m, 37 bars a bundle: the L6 landing takes 2 500 kg
    const d = .0266, L = 6.5; for (const cz of [-.16, .16]) { for (let r = 0; r < 7; r++) { const n = 7 - Math.abs(r - 3); for (let i = 0; i < n; i++) { const j = (k.rand() - .5) * .12, y = .13 + (r - 3) * d * 1.02, z = cz + (i - (n - 1) / 2) * d * 1.16, edge = r === 0 || r === 6 || i === 0 || i === n - 1; k.pipe('rebar', [-L / 2 + j, y, z], [L / 2 + j, y, z], .0128, { seg: edge ? 5 : 3, caps: !edge ? false : true, color: tint('#ffffff', .8 + k.rand() * .2) }); } } for (const x of [-2.7, -1.3, 0, 1.3, 2.7]) k.cyl('rebar', x, .13, cz, .098, .02, { rz: Math.PI / 2, seg: 10, open: true, color: '#777' }); k.box(P, 2.95, .1, cz + .1, .12, .08, .004, { color: '#ffd400' }); }
    for (const x of [-1.6, 1.6]) for (const u of [-.03, .03]) k.cyl(P, x + u, .13, 0, .29, .02, { rz: Math.PI / 2, seg: 12, open: true, color: '#8f9396' }); }, lugs: [[-1.6, .14, -.2], [1.6, .14, -.2], [1.6, .14, .2], [-1.6, .14, .2]] },
  panel: { name: 'Form panel, 4.9 x 3.0 m', kg: 980, size: [4.88, 3, .34], leg: 3.2, foot: [2.1, .05, .8, 0, -.62], wind: 'forms', cd: 1.3, make(k, sim) { k.push(0, 0, .08); fromProp(sim, k, 'form-panel', { w: 4.88, h: 3, label: 'WP-7B' }, () => { k.box('ply', 0, 0, 0, 4.88, 3, .02); for (let i = 0; i < 9; i++) k.box('lumber', -2.3 + i * .575, 0, -.08, .05, 3, .11); for (const y of [.4, 1.5, 2.6]) k.box(P, 0, y, -.17, 4.7, .12, .08, { color: RD }); }); k.pop(); }, lugs: [[-1.56, 1.6, 0], [1.56, 1.6, 0]] },
  bucket: { name: 'Concrete bucket, 0.7 m3', kg: 2000, empty: 320, size: [1.15, 2.35, 1.15], leg: .85, wind: 'any', cd: .9, make(k, sim) { fromProp(sim, k, 'concrete-bucket', {}, () => { k.cyl(P, 0, .4, 0, .2, .6, { r2: .58, seg: 18, color: Y }); k.cyl(P, 0, 1, 0, .58, .74, { seg: 18, color: Y }); k.tube(P, [[-.6, 1.5, 0], [-.6, 2.2, 0], [0, 2.4, 0], [.6, 2.2, 0], [.6, 1.5, 0]], .03, { color: GR }); }); }, lugs: [[0, 1.2, 0]] },
  block: { name: 'Pallet of block in a cage', kg: 1650, size: [1.3, 1.5, 1.26], leg: 1.9, wind: 'any', cd: 1.1, make(k, sim) { fromProp(sim, k, 'block-pallet', { n: 6, full: true }, () => { k.box('lumber', 0, 0, 0, 1.22, .14, 1.18); k.box('block', 0, .14, 0, 1.2, 1.2, 1.17); }); const a = .66, b = .64; for (const x of [-a, a]) for (const z of [-b, b]) k.box(P, x, 0, z, .05, 1.5, .05, { color: OR }); for (const y of [.03, .75, 1.47]) { for (const x of [-a, a]) sq(k, [x, y, -b], [x, y, b], .045, OR); for (const z of [-b, b]) sq(k, [-a, y, z], [a, y, z], .045, OR); } for (const x of [-a, a]) for (const z of [-b, b]) k.box(P, x, 1.5, z, .02, .12, .1, { color: DK }); k.sign({ text: 'SWL 2 000 kg', bg: '#fff', px: 300 }, 0, .75, b + .03, .6, .12); }, lugs: [[-.66, .84, -.64], [.66, .84, -.64], [.66, .84, .64], [-.66, .84, .64]] },
  crate: { name: 'Curtain wall crate, 2 units', kg: 1180, size: [3.3, 2.3, .95], leg: 2.6, wind: 'glass', cd: 1.3, make(k) { for (const x of [-1.6, -.55, .55, 1.6]) for (const z of [-.44, .44]) k.box('lumber', x, 0, z, .09, 2.3, .06); for (const y of [.02, .7, 1.45, 2.2]) for (const z of [-.47, .47]) k.box('lumber', 0, y, z, 3.3, .1, .025); for (const x of [-1.6, 1.6]) { for (const y of [.1, 1.1, 2.1]) k.box('lumber', x, y, 0, .05, .1, .9); } k.box('lumber', 0, 0, 0, 3.3, .1, .9); for (const z of [-.2, .2]) { k.box(P, 0, .14, z, 2.9, 2.0, .05, { color: '#8d9aa2' }); for (const x of [-1.45, 0, 1.45]) k.box(P, x, .12, z, .07, 2.06, .13, { color: '#dfe3e4' }); for (const y of [.12, 2.1]) k.box(P, 0, y, z, 2.95, .07, .13, { color: '#dfe3e4' }); } k.sign({ text: 'CLEARLINE  L4-S-17/18\nGLASS  THIS WAY UP', bg: '#fff', fg: '#111', px: 260 }, .6, 1.12, .485, 1.0, .34); k.sign({ text: 'GLASS', bg: RD, fg: '#fff', px: 260 }, -1.0, 1.12, .485, .6, .3); }, lugs: [[-1.05, 1.15, -.44], [1.05, 1.15, -.44], [1.05, 1.15, .44], [-1.05, 1.15, .44]] },
  beam: { name: 'Steel beam, W610 x 9 m', kg: 1130, size: [9, .61, .24], leg: 4.4, foot: [.3, .1, .3, 2.6, 0], wind: 'any', cd: 1.4, make(k) { k.ibeam('steelRed', [-4.5, .305, 0], [4.5, .305, 0], .23, .61); for (const x of [-4.49, 4.49]) for (const y of [.12, .23, .34, .45]) k.cyl(P, x + (x < 0 ? .08 : -.08), y, -.012, .014, .024, { rx: Math.PI / 2, seg: 6, color: DK }); for (const x of [-2.2, 2.2]) for (const u of [-.03, .03]) k.box(P, x + u, -.01, 0, .02, .64, .26, { color: '#8f9396' }); k.sign({ text: 'B-214  N', bg: 'none', fg: '#fff', px: 220, weight: 800 }, 3.3, .3, .02, .8, .2); }, lugs: [[-2.2, .32, 0], [2.2, .32, 0]] },
};
export function buildLoad(sim, id) { const d = LOADS[id], k = kit(sim, 'tc-' + id); k.keep = id === 'bucket'; k.push(0, -d.size[1] / 2, 0); d.make(k, sim); k.pop(); const g = k.group(); if (id === 'bucket') sinking(g, d.size[1] / 2); return g; }
// The concrete in the bucket is a grey disc 1.44 to 1.5 m up. userData.fill(1..0) lets it sink to the gate, narrowing with the cone.
function sinking(group, half) {
  const list = []; group.traverse((m) => { const p = m.geometry?.attributes.position; if (!p) return; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + half, z = p.getZ(i); if (y > 1.43 && y < 1.51 && Math.hypot(x, z) < .557) list.push([p, i, x, y, z]); } }); let last = 1;
  group.userData.fill = (f) => { f = Math.max(0, Math.min(1, f)); if (Math.abs(f - last) < .03 && f > 0 && f < 1) return; last = f; const drop = (1 - f) * .92; for (const [p, i, x, y, z] of list) { const h = y - drop, s = h > 1 ? 1 : Math.max(.3, (.16 + (h - .46) * .75) / .56); p.setXYZ(i, x * s, h - half, z * s); p.needsUpdate = true; } };
}
// Timbers and corner marks where a load is set down
export function buildZone(sim, w, l, label) {
  const k = kit(sim, 'tc-zone'), a = w / 2, b = l / 2, c = OR; for (const x of [-a, a]) for (const z of [-b, b]) { k.box(P, x - Math.sign(x) * .3, .004, z, .6, .006, .09, { color: c }); k.box(P, x, .004, z - Math.sign(z) * .3, .09, .006, .6, { color: c }); }
  if (label) k.decal({ text: label, fg: OR, weight: 800, px: 150 }, 0, .01, b + .35, Math.min(2.4, w), .4); return k.group();
}
export function buildDunnage(sim, len) { const k = kit(sim, 'tc-dun'); for (const x of len > 4 ? [-len * .3, 0, len * .3] : [-len * .32, len * .32]) k.box('lumber', x, 0, 0, .1, .1, 1.5); return k.group(); }
export function buildWindParts(sim) { // cups and sock turn on their own
  const c = kit(sim, 'tc-cups'); for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; rod(c, [0, 0, 0], [Math.cos(a) * .2, 0, Math.sin(a) * .2], .009, LG, 4); c.sphere(P, Math.cos(a) * .22, 0, Math.sin(a) * .22, .062, { seg: 6, color: DK }); }
  const s = kit(sim, 'tc-sock'), n = 6, seg = 8, L = 1.7, r0 = .2, r1 = .1; for (let i = 0; i < n; i++) { const x0 = .06 + L * i / n, a = r0 + (r1 - r0) * i / n, b = r0 + (r1 - r0) * (i + 1) / n; s.cyl(P, x0, 0, 0, a, L / n, { r2: b, seg, open: true, rz: -Math.PI / 2, color: i % 2 ? WH : OR }); } return { cups: c.group(), sock: s.group() };
}
