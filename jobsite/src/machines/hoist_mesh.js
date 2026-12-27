// Everything you can see of the material and personnel hoist: mast, ties, enclosure, car, gates, and the ground yard round its base.
// World layout (metres): the car is 4.0 m long and 1.5 m wide inside and stands along the face, x 15.14 to 19.26, z 36.93 to 38.51. People get on
// through the west end at the ground, and off through the north side at every landing (clear opening x 15.3 to 17.55, because the column at grid 3/E
// stands behind the rest). Mast at the east end.
import * as THREE from '../../vendor/three.js';
import { LEVELS, GRADE } from '../config.js';

export const CAR = { x: 17.2, z: 37.72, hx: 2.06, hz: .79, roof: 2.36 };       // half sizes; the car origin is the middle of the floor, on top
export const DOOR = { nx: -.775, nw: 2.25, nz: -.73, wz: 0, ww: 1.3, wx: -2.0, h: 1.98, lift: 2.02 }; // north and west car doors, car coordinates
export const MAST = { x: 19.82, z: 37.72, s: .65, base: -.11, sec: 1.508, n: 19 }; MAST.top = MAST.base + MAST.sec * MAST.n;
export const FENCE = { x0: 14.76, x1: 20.8, z0: 36.86, z1: 39.5, h: 2.25, gate: [37.04, 38.4] };
export const FLOORS = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6'], Y = (id) => LEVELS[id].y;
export const RATED = 2700, PERSONS = 20;
const C = { orange: '#f0641e', yellow: '#f2c40f', red: '#c8102e', galv: '#b9bfc2', pale: '#e6e3da', teal: '#1f6470', dark: '#2b2f33', green: '#2f9a4a', frame: '#d3d6d6' };
const N = { cast: false }, PI = Math.PI, HP = PI / 2, HAND = '"Segoe Print", "Bradley Hand", "Comic Sans MS", Barlow, cursive';
// Fewer draw calls: near-identical materials share a batch, and small batches are not split by shadow casting.
const thrifty = (k, map, split) => { const buf = Object.getPrototypeOf(k)._buf; k._buf = function (mat, wx, wz, cast, shell) { const m = map[mat] || mat; return buf.call(this, m, wx, wz, m === split || /^signs|chainlink|emissive/.test(m) ? cast : true, shell); }; return k; };
const kitOf = (sim) => thrifty(new sim.Kit(sim, { noPhysics: true, chunk: [Infinity, Infinity] }), { aluminium: 'metal', paper: 'plastic', rubber: 'plastic' });

// ---- mast -----------------------------------------------------------------------------
// One 1.508 m section of square mast, bottom centre at the origin, rack on the west face
function section(k, o = {}) {
  const h = MAST.sec, r = MAST.s / 2, c = o.color || C.galv, S = [[-r, -r], [r, -r], [r, r], [-r, r]];
  for (const [x, z] of S) { k.pipe('metal', [x, 0, z], [x, h, z], .038, { color: c, seg: 8, cast: true }); k.box('metal', x, h - .02, z, .11, .04, .11, { ...N, color: c }); if (!o.bare) k.box('metal', x + Math.sign(x) * .035, h - .055, z + Math.sign(z) * .035, .03, .11, .03, { ...N, color: '#8d9599' }); }
  for (let i = 0; i < 4; i++) { const [ax, az] = S[i], [bx, bz] = S[(i + 1) % 4]; for (const y of [.05, h / 2]) k.pipe('metal', [ax, y, az], [bx, y, bz], .02, { ...N, color: c, seg: 5 }); const f = i % 2; for (const [y0, y1] of [[.05, h / 2], [h / 2, h - .03]]) k.pipe('metal', f ? [ax, y0, az] : [bx, y0, bz], f ? [bx, y1, bz] : [ax, y1, az], .015, { ...N, color: c, seg: 5 }); }
  if (!o.noRack) { // the rack the pinions climb: a square bar with teeth cut on its south side
    const X = -r - .055, n = 48, p = h / n, P = [], I = []; k.boxMM('metal', X - .025, 0, -.03, X + .025, h, .012, { ...N, color: '#6f767a', skip: '+y-y' }); for (const y of [.2, h - .2]) k.boxMM('metal', X, y - .05, -.022, -r, y + .05, .004, { ...N, color: '#8d9599' });
    for (let i = 0; i < n; i++) { const v = P.length / 3, y = i * p; for (const [yy, z] of [[y, .012], [y + p * .3, .034], [y + p * .62, .034], [y + p * .92, .012]]) P.push(X - .025, yy, z, X + .025, yy, z); for (let j = 0; j < 3; j++) { const a = v + j * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); k.geo('metal', g, 0, 0, 0, { ...N, color: '#8b9296' });
  }
}
function mast(k) {
  for (let i = 0; i < MAST.n; i++) k.at(MAST.x, MAST.base + i * MAST.sec, MAST.z, 0, () => section(k, i === MAST.n - 1 ? { color: C.red, noRack: true } : { color: ['#b9bfc2', '#aeb5b8', '#c3c8ca', '#b4bbbd'][(i * 7) % 4] }));
  // cable guides on the outside corner every 6 m keep the trailing cable from blowing about
  for (let y = 4.2; y < 24; y += 6) { const x = CAR.x + hxCable.x, z = CAR.z + hxCable.z; k.pipe('metal', [MAST.x - .3, y, MAST.z + .33], [x + .04, y, z + .12], .016, { ...N, color: C.yellow }); k.pipe('metal', [x + .04, y, z - .08], [x + .04, y, z + .2], .016, { ...N, color: C.yellow }); }
  for (const id of FLOORS.slice(1)) tie(k, Y(id) - .15);
  k.box('metal', MAST.x, MAST.top, MAST.z, .75, .05, .75, { ...N, color: C.red });
}
// Two tubes and a diagonal back to plates on the slab edge, at every floor. Without them the mast could not stand higher than about 9 m.
function tie(k, y) {
  const o = { cast: true, color: '#a9b0b3', seg: 8 }, w = { ...N, color: C.orange };
  const r = MAST.s / 2, zf = MAST.z - r - .04, high = y > Y('l5') - 1; // both feet inside the ply bay beside the finished wall; where the edge is still open a third tube goes straight back
  k.pipe('metal', [19.24, y, 36.54], [MAST.x - r, y, zf], .03, o); k.pipe('metal', [19.42, y, 36.54], [MAST.x + r, y, zf], .03, o); if (high) k.pipe('metal', [20.3, y, 36.54], [MAST.x + r, y, zf], .03, o); k.pipe('metal', [MAST.x - r - .12, y, zf], [MAST.x + r + .12, y, zf], .03, o);
  for (const x of high ? [19.33, 20.3] : [19.33]) { k.box('metal', x, y - .12, 36.525, .3, .24, .05, w); k.box('metal', x, y - .05, 36.57, .05, .1, .1, w); for (const [dx, dy] of [[-.06, -.08], [.06, -.08], [-.06, .08], [.06, .08]]) k.cyl('metal', x + dx, y + dy, 36.55, .012, .035, { ...N, rx: HP, seg: 6, color: '#8d9599' }); }
  for (const s of [-1, 1]) k.box('metal', MAST.x + s * r, y - .06, zf + .03, .11, .12, .13, w);
}

// ---- mesh panel with a frame, from a to b on plan --------------------------------------
function panel(k, a, b, y, h, o = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), c = o.color || C.yellow, n = Math.max(1, Math.round(L / (o.bay || 1.6)));
  k.push(a[0], y, a[1], ry); const m = { ...N, color: c }; for (let i = 0; i <= n; i++) k.boxMM('metal', L * i / n - .025, 0, -.025, L * i / n + .025, h, .025, { color: c, cast: true, skip: '-y' });
  for (const v of [o.kick ? .3 : .04, h * .52, h - .05]) k.boxMM('metal', 0, v, -.02, L, v + .045, .02, m); if (o.kick) k.boxMM('metal', 0, .02, -.012, L, .3, .012, { ...N, color: o.kick }); k.quad('chainlink', [0, o.open || .06, 0], [L, o.open || .06, 0], [L, h - .03, 0], [0, h - .03, 0], N);
  if (o.solid !== false) k.collider(L / 2, 0, 0, L, h, .07, { tag: 'hoist-fence' }); k.pop();
}

// ---- lifting gates: base enclosure, car west side, car north side -----------------------
export function buildGate(sim, w, tint, text) {
  const k = kitOf(sim), h = DOOR.h, o = { ...N, color: tint }, a = w / 2; for (const y of [.03, .92, h - .06]) k.boxMM('metal', -a, y, -.02, a, y + .055, .02, o); const n = Math.round(w / .55); for (let i = 0; i <= n; i++) { const x = -a + .022 + (w - .044) * i / n; k.boxMM('metal', x - .02, .03, -.018, x + .02, h, .018, o); }
  k.boxMM('metal', -a + .03, .07, -.008, a - .03, .28, .008, { ...N, color: '#caa21a' }); k.quad('chainlink', [-a, .28, 0], [a, .28, 0], [a, h - .03, 0], [-a, h - .03, 0], N); for (const f of [0, 1]) k.sign({ text, bg: C.yellow, fg: '#15181a', border: '#15181a' }, 0, 1.2, f ? -.026 : .026, .62, .2, { ry: f ? PI : 0, back: true }); k.boxMM('metal', -a + .06, h - .2, -.05, -a + .16, h - .06, .05, { ...N, color: C.red });
  return k.group();
}

// ---- the car ----------------------------------------------------------------------------
export function buildCar(sim) {
  const k = kitOf(sim), { hx, hz, roof } = CAR, o = { ...N, color: C.frame }, cast = { color: C.frame, cast: true };
  // floor: channel frame, cross members, worn plywood deck with chequer plate sills at both doors
  for (const s of [-1, 1]) { k.boxMM('metal', -hx, -.12, s * hz - .04, hx, -.005, s * hz + .04, { ...cast, color: C.orange }); k.boxMM('metal', s * hx - .04, -.12, -hz, s * hx + .04, -.005, hz, { ...cast, color: C.orange }); } for (let i = -1; i <= 1; i++) k.boxMM('metal', -hx, -.11, i * .4 - .03, hx, -.02, i * .4 + .03, { ...N, color: '#8d9599' });
  k.boxMM('ply', -hx + .02, -.02, -hz + .2, hx - .02, 0, hz - .02, { color: '#b9a183', cast: true }); k.boxMM('metal', -hx, -.02, -hz - .09, hx, .004, -hz + .22, { ...N, color: '#9aa1a4' }); k.boxMM('metal', -hx - .06, -.02, DOOR.wz - DOOR.ww / 2, -hx + .2, .005, DOOR.wz + DOOR.ww / 2, { ...N, color: '#9aa1a4' });
  for (let i = 0; i < 26; i++) { const z = -hz - .05 + (i % 3) * .085, x = DOOR.nx - DOOR.nw / 2 + .03 + i * .088; k.box('metal', x, .003, z, .05, .004, .012, { ...N, ry: i % 2 ? .7 : -.7, color: '#c3c8ca' }); }
  // frame
  const post = (x, z, h = roof) => k.box('metal', x, 0, z, .07, h, .07, cast), nx0 = DOOR.nx - DOOR.nw / 2, nx1 = DOOR.nx + DOOR.nw / 2, wz0 = DOOR.wz - DOOR.ww / 2, wz1 = DOOR.wz + DOOR.ww / 2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) post(sx * (hx - .035), sz * (hz - .035)); post(nx1 + .04, -hz + .035); post(-hx + .035, wz1 + .04); post(-hx + .035, wz0 - .04);
  for (const s of [-1, 1]) { k.boxMM('metal', -hx, roof - .1, s * hz - .035, hx, roof, s * hz + .035, cast); k.boxMM('metal', s * hx - .035, roof - .1, -hz, s * hx + .035, roof, hz, cast); }
  // walls: solid to elbow height, mesh above so there is something to look at on the way up
  const lower = (x0, z0, x1, z1, h = 1.02) => { const L = Math.hypot(x1 - x0, z1 - z0); k.push(x0, 0, z0, Math.atan2(-(z1 - z0), x1 - x0)); k.boxMM('metal', 0, .02, -.012, L, h, .012, { color: C.pale, cast: true }); for (const s of [-1, 1]) k.boxMM('metal', 0, .5, s * .0135 - .001, L, .68, s * .0135 + .001, { ...N, color: C.teal }); for (let x = .28; x < L - .05; x += .34) for (const s of [-1, 1]) k.boxMM('metal', x - .012, .02, s * .022 - .01, x + .012, h, s * .022 + .01, { ...N, color: '#d2cfc5' }); k.boxMM('metal', 0, h, -.022, L, h + .045, .022, o); k.pop(); };
  const mesh = (x0, z0, x1, z1, y0 = 1.06) => { k.quad('chainlink', [x0, y0, z0], [x1, y0, z1], [x1, roof - .08, z1], [x0, roof - .08, z0], N); };
  lower(-hx, hz - .02, hx, hz - .02); mesh(-hx, hz - .02, hx, hz - .02); for (const x of [-1.24, -.41, .41, 1.24]) k.box('metal', x, 1.06, hz - .02, .035, roof - 1.12, .035, o);
  lower(hx - .02, hz, hx - .02, -hz, 2.2); for (const [a, b] of [[-hz, wz0], [wz1, hz]]) { lower(-hx + .02, a, -hx + .02, b); mesh(-hx + .02, a, -hx + .02, b); } lower(nx1, -hz + .02, hx, -hz + .02); mesh(nx1, -hz + .02, hx, -hz + .02); k.boxMM('metal', -hx, 0, -hz, nx0, roof, -hz + .04, { ...N, color: C.pale });
  k.pipe('metal', [-hx + .12, .98, hz - .12], [hx - .5, .98, hz - .12], .02, { ...N, color: C.yellow, seg: 8 }); for (const x of [-1.8, -.6, .6, 1.4]) k.pipe('metal', [x, .98, hz - .12], [x, .98, hz - .02], .012, { ...N, color: C.yellow });
  k.boxMM('rubber', -hx + .03, .04, hz - .075, hx - .03, .2, hz - .035, N); k.boxMM('rubber', hx - .075, .04, -hz + .05, hx - .035, .2, hz - .05, N);
  // roof: sheet, hatch, guardrail for erection work, light strip under it
  k.boxMM('metal', -hx, roof, -hz, hx, roof + .03, hz, { color: '#c3c8c8', cast: true }); k.boxMM('metal', -1.5, roof + .03, -.1, -.8, roof + .07, .55, { ...N, color: C.yellow }); k.box('emissive', -.1, roof - .05, .1, 1.9, .03, .1, { ...N, color: '#fff3d6' }); k.box('metal', -.1, roof - .025, .1, 2.0, .025, .16, o);
  for (const y of [.55, 1.08]) { const p = [[hx - .05, -hz + .05], [-hx + .05, -hz + .05], [-hx + .05, hz - .05], [hx - .05, hz - .05]]; for (let i = 0; i < 3; i++) k.pipe('metal', [p[i][0], roof + y, p[i][1]], [p[i + 1][0], roof + y, p[i + 1][1]], .019, { ...N, color: C.yellow, seg: 6 }); } for (const sx of [-1, -.33, .33, 1]) for (const sz of [-1, 1]) for (const [x, z] of [[sx * (hx - .05), sz * (hz - .05)]]) k.pipe('metal', [x, roof, z], [x, roof + 1.1, z], .019, { cast: true, color: C.yellow, seg: 6 });
  drive(k); operatorStation(k);
  // printed matter
  k.sign({ head: 'RATED LOAD', headBg: '#15181a', text: `2,700 kg  or  ${PERSONS} persons\nincluding the operator`, border: '#15181a' }, -.45, 1.72, hz - .06, .78, .42, { ry: PI, back: true }); k.sign({ head: 'PEOPLE OR MATERIAL', headBg: C.red, text: 'Never both in the same car' }, .5, 1.72, hz - .06, .6, .36, { ry: PI, back: true });
  k.sign({ text: 'UPRIGHT ACCESS', bg: 'none', fg: '#ffffff', px: 300 }, 0, .59, hz + .004, 1.5, .15); k.sign({ text: 'UPRIGHT ACCESS   CAR 1', bg: 'none', fg: '#ffffff', px: 300 }, hx + .004, .59, 0, 1.2, .12, { ry: HP }); k.sign({ text: 'CAR 1', bg: 'none', fg: '#15181a', px: 200, weight: 800 }, 0, .28, hz + .004, .9, .24);
  k.sign({ text: 'hold on to the rail,\nnot to Dolores', bg: '#ffe14d', fg: '#24458f', font: HAND, weight: 500 }, -1.4, 1.42, hz - .058, .2, .17, { ry: PI, rz: .06 });
  return k.group();
}
// Two motors, gearboxes and pinions on a plate above the roof, with guide rollers round the mast
function drive(k) {
  const x = CAR.hx + .08, dark = { ...N, color: '#4c5357' }; k.boxMM('metal', x - .02, 2.36, -.42, x + .02, 4.05, .5, { color: C.orange, cast: true }); for (const z of [-.42, .42]) k.boxMM('metal', x - .05, -.1, z - .045, x + .04, 4.1, z + .045, { color: C.orange, cast: true });
  for (const y of [2.82, 3.45]) { k.cyl('metal', x - .06, y, .1, .13, .16, { rz: HP, seg: 14, color: '#3d6f93' }); k.cyl('metal', x - .22, y, .1, .115, .42, { rz: HP, seg: 14, color: '#3d6f93' }); for (let i = 0; i < 6; i++) k.cyl('metal', x - .27 - i * .05, y, .1, .128, .012, { ...N, rz: HP, seg: 14, color: '#335f7f' }); k.cyl('metal', x - .64, y, .1, .12, .05, { ...N, rz: HP, seg: 14, color: C.dark }); k.box('metal', x - .4, y + .1, .1, .16, .09, .12, dark); k.cyl('metal', x + .085, y, .1, .062, .05, { ...N, rz: HP, seg: 14, color: '#8d9599' }); }
  // overspeed safety device: its own pinion, below the motors, touching nothing else
  k.cyl('metal', x - .05, 2.5, .1, .11, .2, { ...N, rz: HP, seg: 12, color: C.red }); k.cyl('metal', x + .085, 2.5, .1, .062, .05, { ...N, rz: HP, seg: 14, color: '#8d9599' });
  for (const y of [.25, 2.2, 3.95]) for (const s of [-1, 1]) { k.box('metal', x + .06, y - .05, s * .42, .16, .1, .06, dark); k.cyl('metal', x + .1, y - .05, s * .42, .05, .1, { ...N, seg: 10, color: '#23272a' }); }
  k.box('metal', .9, 2.39, -.54, .7, .5, .34, { color: '#cdd2d2', cast: true }); k.sign({ head: 'DANGER', text: '600 V', border: C.red }, .9, 2.68, -.366, .2, .16); k.tube('rubber', [[1.15, 2.6, -.35], [1.35, 2.45, -.2], [1.62, 2.8, .0], [1.74, 2.95, .1]], .018, N); k.tube('rubber', [[1.1, 2.5, -.35], [1.3, 2.42, -.15], [1.6, 3.3, .0], [1.74, 3.58, .1]], .018, N);
  k.boxMM('metal', CAR.hx, .0, hxCable.z - .04, hxCable.x + .05, .1, hxCable.z + .04, { ...N, color: C.yellow }); k.box('metal', hxCable.x, -.1, hxCable.z, .1, .22, .08, { ...N, color: C.yellow });
}
export const hxCable = { x: 2.33, z: .66 }, PANEL_Z = .36; // where the trailing cable hangs, and the middle of the operator's panel, car coordinates
function operatorStation(k) {
  const x = CAR.hx - .045, z = PANEL_Z; k.box('metal', x - .06, 1.0, z, .12, .5, .62, { ...N, color: '#cfd3d3' }); k.boxMM('metal', x - .125, 1.02, z - .29, x - .12, 1.48, z + .29, { ...N, color: '#23272a' });
  // face of the panel: floor buttons in a column, lever, emergency stop
  const f = x - .127; for (let i = 0; i < 6; i++) { k.cyl('metal', f, 1.07 + i * .07, z + .2, .02, .02, { ...N, rz: HP, seg: 10, color: '#e9ebeb' }); k.sign({ text: 'L' + (i + 1), bg: 'none', fg: '#fff', px: 400 }, f - .002, 1.08 + i * .07, z + .13, .06, .045, { ry: -HP }); }
  k.box('metal', f - .015, 1.12, z - .04, .04, .1, .09, { ...N, color: '#6f767a' }); k.pipe('metal', [f - .03, 1.17, z - .04], [f - .14, 1.27, z - .04], .011, { ...N, color: '#c3c8ca' }); k.sphere('metal', f - .15, 1.28, z - .04, .028, { ...N, color: '#15181a' }); k.sign({ text: 'UP\n\nDOWN', bg: '#fff', fg: '#15181a', px: 400 }, f - .002, 1.2, z - .13, .07, .16, { ry: -HP });
  k.cyl('metal', f, 1.39, z - .2, .04, .02, { ...N, rz: HP, seg: 14, color: C.yellow }); k.cyl('metal', f - .02, 1.39, z - .2, .028, .03, { ...N, rz: HP, seg: 14, color: C.red });
  // the operator's corner: folding seat, coffee, radio on a hook, card in a sleeve, extinguisher
  k.box('ply', x - .2, .5, z + .1, .3, .03, .36, { ...N }); for (const s of [-.12, .12]) k.pipe('metal', [x - .02, .28, z + .1 + s], [x - .3, .5, z + .1 + s], .01, { ...N, color: '#4c5357' }); k.box('paper', x - .05, 1.5, z + .24, .07, .1, .07, { ...N, color: '#efe6d2' }); k.box('plastic', x - .05, 1.6, z + .24, .075, .012, .075, { ...N, color: '#4a3425' }); k.box('plastic', x - .04, 1.62, z - .24, .04, .15, .06, { ...N, color: '#15181a' }); k.pipe('rubber', [x - .04, 1.76, z - .26], [x - .04, 1.9, z - .26], .006, N);
  k.sign({ head: 'DAILY CHECK', headBg: C.green, text: 'Tue 6 Oct  06:20\nGates  Limits  Brake\nOK  D. Pike', align: 'left', border: '#15181a' }, x - .03, 1.72, z - .02, .24, .2, { ry: -HP });
  k.sign({ head: 'INTERLOCK', headBg: '#1256a8', text: 'Any gate open, car dead.\nFind the gate. Never the wire.' }, x - .03, 1.72, z - .56, .46, .34, { ry: -HP }); k.cyl('metal', x - .1, .36, -.55, .065, .4, { ...N, seg: 12, color: C.red }); k.cyl('metal', x - .1, .76, -.55, .02, .07, { ...N, color: '#15181a' }); k.box('metal', x - .05, .5, -.55, .06, .06, .16, { ...N, color: '#6f767a' });
}
// 1 m of trailing cable, stretched by the module as the car moves
export function buildCable(sim) { const k = kitOf(sim); k.pipe('rubber', [0, 0, 0], [0, 1, 0], .019, { cast: true, seg: 6, color: '#3a3a40' }); return k.group(); }
// The two-by-four and the air hose that hold the Level 4 landing gate up in the interlock story. Origin: slab edge, x 17, top of slab.
export function buildProp(sim) { const k = kitOf(sim); k.box('lumber', .42, 0, .16, .038, .97, .089, { cast: true, rz: .02 }); k.box('lumber', .52, 0, .02, .3, .038, .089, { ...N, ry: .3 }); k.tube('plastic', [[-1.1, .03, -2.6], [-.7, .03, -1.2], [-.15, .03, -.3], [-.12, .035, .2], [-.15, -.5, .34], [-.15, -4, .36]], .014, { ...N, color: '#e0401c', bend: .3 }); return k.group(); }

// ---- ground: base, enclosure, canopy, waiting lines, material, tools ------------------------
export function buildGround(k, sim) {
  thrifty(k, { aluminium: 'metal', galv: 'metal', steelGrey: 'metal', pipeBlack: 'metal', cardboard: 'lumber', fabric: 'plastic', tarp: 'plastic' }, 'metal');
  const G = GRADE; mast(k);
  k.boxMM('concrete', 14.62, -.4, 36.9, 21, MAST.base, 39.64, { solid: true, cast: false }); k.collider(CAR.x, -.13, CAR.z, CAR.hx * 2 - .06, .11, CAR.hz * 2 - .06, { surface: 'metal' }); // catches feet if the car is not there
  for (const sx of [-1.4, 1.4]) for (const sz of [-.45, .45]) k.cyl('rubber', CAR.x + sx, MAST.base, CAR.z + sz, .11, .03, N); k.boxMM('metal', MAST.x - .47, MAST.base, MAST.z - .45, MAST.x + .48, -.02, MAST.z + .45, { ...N, color: '#6f767a' });
  // enclosure: fence, base gate posts, ramp in
  const f = FENCE, [g0, g1] = f.gate; panel(k, [f.x0, f.z1], [f.x1, f.z1], MAST.base, f.h, { kick: C.orange }); panel(k, [f.x0, f.z0], [f.x0, g0 - .05], MAST.base, f.h, { kick: C.orange }); panel(k, [f.x0, g1 + .05], [f.x0, f.z1], MAST.base, f.h, { kick: C.orange }); panel(k, [19.45, f.z0], [f.x1, f.z0], MAST.base, f.h, { kick: C.orange });
  panel(k, [f.x1, f.z0], [f.x1, 38.1], MAST.base, f.h, { kick: C.orange }); eastOpening(k, 38.1, f.z1);
  for (const z of [g0 - .05, g1 + .05]) k.box('metal', f.x0, MAST.base, z, .08, 4.25, .08, { color: C.orange, solid: true }); k.boxMM('metal', f.x0 - .04, 4.06, g0 - .09, f.x0 + .04, 4.16, g1 + .09, { color: C.orange }); k.boxMM('metal', f.x0 - .1, 2.28, g0 - .05, f.x0 - .08, 2.78, g1 + .05, { ...N, color: '#f4f3ee' });
  k.sign({ text: 'HOIST\nPEOPLE 06:45   MATERIAL 07:15', bg: '#1d1e20', fg: '#ffd400', px: 200 }, f.x0 - .104, 2.53, CAR.z, 1.38, .44, { ry: -HP });
  k.bar('metal', [13.85, G - .0, CAR.z], [15.08, -.022, CAR.z], 1.36, .04, { solid: true, surface: 'metal', color: '#8d9599', cast: false }); for (const z of [CAR.z - .66, CAR.z + .66]) k.bar('metal', [13.85, G + .035, z], [15.05, .013, z], .05, .05, { ...N, color: C.yellow });
  const zr = CAR.z + .68; k.quad('metal', [13.85, G - .01, zr], [15.08, G - .01, zr], [15.08, -.03, zr], [13.85, G + .01, zr], { ...N, color: '#6f767a' });
  // signs on the road side and at the gate
  k.sign({ head: 'DANGER', text: 'Hoist way. The car starts without warning. Keep out.', border: C.red }, 16.2, 1.35, f.z1 + .035, 1.1, .7, { back: true }); k.sign({ head: 'KESTREL VALE', headBg: '#1c2f3f', text: 'Hoist bookings: Manu, radio 6\nNo booking, no ride', border: '#1c2f3f' }, 18.2, 1.4, f.z1 + .035, 1.1, .6, { back: true });
  k.sign({ head: 'RATED LOAD', headBg: '#15181a', text: `2,700 kg\n${PERSONS} persons with operator\nCar inside 1.5 x 4.0 m`, border: '#15181a' }, f.x0 - .035, 1.45, 38.73, .5, .62, { ry: -HP, back: true });
  const zc = 39.23; k.box('metal', f.x0 - .07, 1.0, zc, .1, .42, .26, { color: C.yellow }); k.cyl('metal', f.x0 - .12, 1.3, zc, .032, .03, { ...N, rz: HP, seg: 12, color: C.green }); k.cyl('metal', f.x0 - .12, 1.12, zc, .032, .03, { ...N, rz: HP, seg: 12, color: C.red }); k.sign({ text: 'CALL', bg: 'none', fg: '#15181a', px: 300 }, f.x0 - .125, 1.375, zc, .16, .06, { ry: -HP });
  k.sign({ head: 'DAILY CHECK', headBg: C.green, text: 'Tue 6 Oct 2026  06:20\nGates, limits, brake, ties\nSigned D. Pike / M. Silva', border: '#15181a' }, f.x0 - .035, 1.72, zc, .42, .34, { ry: -HP, back: true });
  // coil basket for the trailing cable
  const cx = CAR.x + hxCable.x, cz = CAR.z + hxCable.z; k.cyl('metal', cx, MAST.base, cz, .24, .5, { ...N, open: true, seg: 16, color: C.yellow }); for (let i = 0; i < 4; i++) k.geo('rubber', ring(.19), cx, MAST.base + .06 + i * .05, cz, { ...N, rx: HP, color: '#3a3a40' });
  controller(k); canopy(k); lines(k); material(k); eastYard(k); clutter(k); delete k._buf;
}
let ringG; const ring = (r) => (ringG ||= new THREE.TorusGeometry(r, .02, 6, 18));
// East bay of the enclosure: somebody took the lower half of the panel off to grease the mast and only taped the hole
function eastOpening(k, z0, z1) {
  const x = FENCE.x1, y = MAST.base, h = FENCE.h, L = z1 - z0, o = { ...N, color: C.yellow }; for (const z of [z0, z1]) k.boxMM('metal', x - .025, y, z - .025, x + .025, y + h, z + .025, { color: C.yellow, cast: true }); for (const v of [1.17, h - .05]) k.boxMM('metal', x - .02, y + v, z0, x + .02, y + v + .045, z1, o); k.quad('chainlink', [x, y + 1.2, z1], [x, y + 1.2, z0], [x, y + h, z0], [x, y + h, z1], N);
  k.quad('plastic', [x + .03, y + .78, z1], [x + .03, y + .7, z0], [x + .03, y + .775, z0], [x + .03, y + .855, z1], { ...N, color: C.red }); k.collider(x, y, (z0 + z1) / 2, .07, h, L, { tag: 'hoist-fence' });
  // the missing half leans on the south side, round the corner
  k.push(19.95, y - .02, FENCE.z1 + .2, 0, 0, 0); k.push(0, 0, 0, 0, -.13); for (const v of [.02, 1.08]) k.boxMM('metal', -.7, v, -.02, .7, v + .045, .02, o); for (const u of [-.7, 0, .7]) k.boxMM('metal', u - .02, .02, -.02, u + .02, 1.12, .02, o); k.boxMM('metal', -.7, .04, -.01, .7, .3, .01, { ...N, color: C.orange }); k.quad('chainlink', [-.7, .3, 0], [.7, .3, 0], [.7, 1.1, 0], [-.7, 1.1, 0], N); k.pop(); k.pop();
}
function controller(k) {
  k.push(21.42, GRADE, 37.12, 0); k.box('metal', 0, 0, 0, .1, .75, .1, { ...N, color: '#6f767a' }); k.box('metal', 0, .7, 0, .9, 1.05, .36, { color: '#cfd4d3', cast: true, solid: true }); k.box('metal', 0, 1.75, .02, 1.0, .03, .46, { ...N, color: '#b9bfc0' }); k.boxMM('metal', -.42, .74, .18, .42, 1.71, .19, { ...N, color: '#dde0de' }); k.box('metal', .36, 1.2, .2, .03, .12, .03, { ...N, color: '#15181a' });
  k.sign({ head: 'HOIST CONTROLLER', headBg: '#15181a', text: 'Main isolator inside. Lock out before you climb the mast.' }, -.02, 1.5, .194, .6, .28); for (const [i, c] of [[0, '#5fd35f'], [1, '#e9b41f'], [2, '#7a1a1a']]) { k.cyl('metal', -.24 + i * .16, 1.2, .19, .03, .015, { ...N, rx: HP, seg: 12, color: '#8d9599' }); k.cyl('emissive', -.24 + i * .16, 1.2, .2, .022, .012, { ...N, rx: HP, seg: 12, color: c }); }
  k.sign({ text: 'POWER      DRIVE       FAULT', bg: 'none', fg: '#15181a', px: 300 }, -.08, 1.12, .193, .46, .04); k.pop(); k.tube('rubber', [[21.3, GRADE + .72, 37.2], [21.3, GRADE + .04, 37.34], [21.12, GRADE + .04, 38.6], [20.6, MAST.base + .05, 38.9], [19.7, MAST.base + .05, 38.5]], .022, { ...N, bend: .2 });
}
// Covered way: two sheets of ply are missing over the waiting line
function canopy(k) {
  const x0 = 10.3, x1 = 14.3, z0 = 36.98, z1 = 39.5, h = 2.62, G = GRADE, o = { color: '#a9b0b3', seg: 6, cast: true };
  for (const x of [x0, (x0 + x1) / 2, x1]) for (const z of [z0, z1]) { k.pipe('metal', [x, G, z], [x, h, z], .025, o); k.box('ply', x, G + .0, z, .3, .02, .3, N); k.collider(x, G, z, .1, 2.5, .1); k.boxMM('metal', x - .03, .9, z - .03, x + .03, 1.5, z + .03, { ...N, color: C.yellow }); }
  for (const z of [z0, z1]) { k.pipe('metal', [x0 - .2, h, z], [x1 + .2, h, z], .025, o); k.pipe('metal', [x0, 1.9, z], [x0 + .9, h, z], .02, { ...o, cast: false }); } for (let i = 0; i <= 8; i++) { const x = x0 - .1 + i * .525; k.bar('lumber', [x, h + .07, z0 - .15], [x, h + .07, z1 + .15], .038, .089, { ...N }); }
  for (let i = 0; i < 4; i++) for (const s of [0, 1]) { if (s && (i === 1 || i === 2)) continue; const x = x0 - .15 + i * 1.09; k.boxMM('ply', x, h + .115, z0 - .2 + s * 1.38, x + 1.075, h + .135, z0 + 1.17 + s * 1.38, { cast: true, color: ['#fff', '#e8dcc8', '#f5efe2', '#d9ccb6'][(i + s) % 4] }); }
  k.boxMM('lumber', x0 - .2, h + .02, z1 + .14, x1 + .2, h + .25, z1 + .18, { ...N, color: '#ffb27a' }); k.sign({ text: 'HOIST WAITING AREA   HARD HATS UNDER THE ROOF TOO', bg: '#ffd21a', fg: '#15181a', px: 200 }, (x0 + x1) / 2, h + .135, z1 + .185, 3.6, .2); k.prop('string-lights', (x0 + x1) / 2, h - .32, 37.55, { len: 3.8, on: true, light: false });
}
function lines(k) {
  const G = GRADE; // crane mats and ply over the mud, painted where Queenie wants people to stand
  for (let i = 0; i < 5; i++) for (const s of [0, 1]) { const x = 7.55 + i * 1.23, z = 37.72 + s * 1.0; k.boxMM('ply', x + .01, G - .01, z + .01 * i, x + 1.21, G + .035 + s * .004, z + .98, { ...N, color: ['#a68f70', '#b59c7c', '#8f7b62', '#a08a6d'][(i * 3 + s) % 4], shade: [1, 1] }); }
  k.collider(10.7, G - .02, 38.72, 6.2, .055, 2.0, { surface: 'wood' }); const p = (t, x, z, w, h, o) => k.decal({ text: t, fg: C.orange, px: 130, weight: 800, ...o }, x, G + .046, z, w, h, { ry: -HP });
  p('PEOPLE', 13.3, 38.72, 1.5, .4); p('WAIT HERE', 10.2, 38.72, 1.7, .36); for (const z of [37.8, 39.62]) for (let i = 0; i < 6; i++) k.boxMM('paint', 7.6 + i * 1.02, G + .04, z, 8.3 + i * 1.02, G + .046, z + .07, { ...N, color: C.orange });
  for (let i = 0; i < 5; i++) { const x = 13.6 + i * 1.75; k.prop('cone', x, G, 41.35 + (i % 2) * .06, { ry: i }); } k.prop('sign-post', 21.5, G, 41.45, { ry: HP * .8, head: 'WALK THIS SIDE', headBg: '#1f7a3d', text: 'Trucks pass on the south. Stay inside the cones.' }); k.prop('sign-post', 12.7, G, 41.4, { ry: -HP, head: 'WALK THIS SIDE', headBg: '#1f7a3d', text: 'Round the hoist, inside the cones.' });
  board(k);
}
// The run sheet: the most argued-over sheet of plywood on site
function board(k) {
  const x = 12.35, z = 37.12, G = GRADE; for (const s of [-1.12, 1.12]) k.box('lumber', x + s, G, z - .05, .089, 2.35, .089, { cast: true }); k.boxMM('ply', x - 1.2, .72, z, x + 1.2, 2.02, z + .02, { color: '#fff', cast: true, solid: true }); k.boxMM('metal', x - 1.23, 2.02, z - .02, x + 1.23, 2.06, z + .22, { ...N, color: C.orange });
  const rows = [['06:45', 'PEOPLE ONLY', 'all', 'everybody'], ['07:15', 'Pour 14 chairs, embeds', 'L6', 'Luis'], ['07:25', 'Duct, 2 cars', 'L4', 'Ben'], ['07:50', 'C. Nyberg, inspection', 'L4', 'Lena'], ['07:55', 'Fireproofing bags', 'L5', 'Ola'], ['08:05', 'Propane, rides alone', 'L5', 'Queenie'], ['08:15', 'Rail brackets', 'L5', 'Gail'], ['09:00', 'Board, 4 cars', 'L3', 'Tasha'], ['15:30', 'Garbage down', '', 'Queenie']];
  k.sign({ key: 'hoist-run-sheet', px: 420, custom: (g, w, h) => {
    g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, h); g.fillStyle = '#15181a'; g.fillRect(0, 0, w, h * .13); g.fillStyle = '#ffd400'; g.font = `800 ${h * .085}px "Barlow Condensed", Arial`; g.textBaseline = 'middle'; g.fillText('HOIST RUN SHEET', w * .02, h * .07); g.textAlign = 'right'; g.fillText('TUE 6 OCT 2026', w * .98, h * .07); g.textAlign = 'left';
    const cols = [.02, .15, .62, .74], rh = h * .089; g.fillStyle = '#15181a'; g.font = `700 ${rh * .5}px Barlow, Arial`; ['TIME', 'WHAT', 'FLOOR', 'WHO'].forEach((t, i) => g.fillText(t, w * cols[i], h * .165)); g.strokeStyle = '#9aa1a4'; g.lineWidth = 1.5;
    rows.forEach((r, i) => { const y = h * .235 + i * rh; g.beginPath(); g.moveTo(0, y - rh * .5); g.lineTo(w, y - rh * .5); g.stroke(); g.font = `600 ${rh * .66}px ${HAND}`; g.fillStyle = i === 0 ? '#c8102e' : '#24458f'; r.forEach((t, j) => g.fillText(t, w * cols[j], y)); }); for (const c of cols.slice(1)) { g.beginPath(); g.moveTo(w * (c - .012), h * .13); g.lineTo(w * (c - .012), h); g.stroke(); }
    g.strokeStyle = '#c8102e'; g.lineWidth = 4; g.beginPath(); g.moveTo(w * .03, h * .235 + 7 * rh); g.lineTo(w * .37, h * .235 + 6.9 * rh); g.stroke(); g.save(); g.translate(w * .4, h * .235 + 7 * rh); g.rotate(-.08); g.fillStyle = '#c8102e'; g.font = `700 ${rh * .74}px ${HAND}`; g.fillText('15:30! RD', 0, 0); g.restore(); } }, x, 1.38, z + .024, 2.1, 1.2);
  k.sign({ text: 'NM-061: wrench off L5 yesterday, 1.4 m from a labourer. TOOLS TIED OFF. Ife', bg: '#ffe14d', fg: '#c8102e', font: HAND, weight: 600 }, x - 1.36, 1.62, z + .04, .42, .36, { rz: .05, back: true }); k.sign({ text: 'Who took the pallet jack???', bg: '#9fe0ff', fg: '#24458f', font: HAND, weight: 600 }, x + .92, .86, z + .03, .3, .2, { rz: -.06 });
}
// What a few hundred mornings leave behind
function clutter(k) {
  const G = GRADE, cup = (x, y, z, c = '#efe6d2') => { k.cyl('paper', x, y, z, .034, .095, { ...N, r2: .042, seg: 10, color: c }); k.cyl('plastic', x, y + .093, z, .043, .01, { ...N, seg: 10, color: '#f7f6f2' }); };
  // shelf of abandoned coffee between the run sheet and the gate
  k.boxMM('lumber', 13.66, 1.0, 36.93, 14.24, 1.038, 37.12, { cast: true }); [[13.74, 0], [13.84, 1], [13.99, 0], [14.12, 2]].forEach(([x, c], i) => cup(x, 1.038, 37.0 + (i % 2) * .05, ['#efe6d2', '#b5432e', '#dfe8ea'][c])); k.box('paint', 14.17, 1.038, 37.07, .1, .025, .06, { ...N, ry: .5, color: '#c9a24a' }); k.sign({ text: 'THIS SHELF IS NOT A GARBAGE CAN.  Q.', bg: '#ffffff', fg: C.red, font: HAND, weight: 700 }, 13.95, .86, 37.125, .5, .2, { rz: -.03, back: true });
  // how long the interlock lesson lasts
  for (const x of [9.84, 10.4]) k.box('lumber', x, G, 37.03, .038, 2.02, .038, { cast: true }); k.sign({ key: 'hoist-tally', px: 420, custom: (g, w, h) => {
    g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8102e'; g.fillRect(0, 0, w, h * .34); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${h * .098}px "Barlow Condensed", Arial`; ['DAYS SINCE SOMEBODY', 'PROPPED THE', 'LEVEL 4 HOIST GATE'].forEach((t, i) => g.fillText(t, w / 2, h * (.075 + i * .1))); g.fillStyle = '#24458f'; g.font = `700 ${h * .3}px ${HAND}`;
    [['2', .16], ['1', .36], ['3', .56]].forEach(([t, x]) => g.fillText(t, w * x, h * .6)); g.strokeStyle = '#c8102e'; g.lineWidth = w * .016; for (const x of [.16, .36, .56]) { g.beginPath(); g.moveTo(w * (x - .08), h * .7); g.lineTo(w * (x + .08), h * .5); g.stroke(); } g.fillStyle = '#c8102e'; g.font = `800 ${h * .42}px ${HAND}`; g.fillText('0', w * .81, h * .6); g.fillStyle = '#24458f'; g.font = `600 ${h * .085}px ${HAND}`; g.fillText('Record: 3, Labour Day', w / 2, h * .9); } }, 10.12, 1.45, 37.056, .72, .78, { back: true });
  // lunch boxes keep a place in line, and nobody questions it
  [[9.95, '#2f5fa8'], [10.42, '#c8102e'], [10.86, '#2b2f31']].forEach(([x, c], i) => { const z = 37.98 + (i % 2) * .06, y = G + .035; k.box('plastic', x, y, z, .3, .2, .2, { cast: true, color: c, ry: (i - 1) * .2 }); k.box('plastic', x, y + .2, z, .31, .045, .21, { ...N, color: i === 1 ? '#fff' : '#d8dbdc', ry: (i - 1) * .2 }); k.box('plastic', x, y + .25, z, .16, .02, .03, { ...N, color: '#1b1d1f', ry: (i - 1) * .2 }); });
  k.prop('hardhat', 10.86, G + .3, 37.98, { ry: -1.4, color: '#f3f3ef' }); k.sign({ text: 'Back in 5. This is a person.', bg: '#fff7a8', fg: '#24458f', font: HAND, weight: 600 }, 10.86, .06, 38.1, .24, .14, { rx: -.12 });
  // mud on the ply: the only honest record of how many people really use this gate
  const boots = { key: 'hoist-boots', bg: 'none', px: 130, custom: (g, w, h) => { for (let i = 0; i < 22; i++) { const x = w * (.03 + i * .044), y = h * (.5 + (i % 2 ? .17 : -.17) + Math.sin(i * 1.7) * .16), a = .85 - i * .03; g.save(); g.translate(x, y); g.rotate(Math.sin(i * 2.3) * .2); g.fillStyle = `rgba(190,163,126,${a})`; g.beginPath(); g.ellipse(w * .012, 0, w * .022, h * .055, 0, 0, 7); g.fill(); g.fillRect(-w * .026, -h * .04, w * .017, h * .08); g.restore(); } } };
  k.decal(boots, 9.9, G + .044, 38.85, 4.4, .95); k.decal(boots, 9.7, G + .044, 38.2, 4.4, .8); k.decal(boots, 16.3, .006, 38.5, 2.2, .9);
  // strapping, wedges and a cut banding clip nobody will ever own up to
  for (let i = 0; i < 9; i++) { const x = 3.6 + k.rand() * 4, z = 39.05 + k.rand() * .5, a = k.rand() * 3; k.tube('rubber', [[x, G + .012, z], [x + Math.cos(a) * .22, G + .05 + k.rand() * .05, z + Math.sin(a) * .22], [x + Math.cos(a + .7) * .5, G + .012, z + Math.sin(a + .7) * .4]], .006, { ...N, seg: 4, color: i % 3 ? '#1b1d1f' : '#e8b93a' }); } for (let i = 0; i < 6; i++) k.box('lumber', 4 + k.rand() * 3.4, G, 39.0 + k.rand() * .5, .09, .038, .2 + k.rand() * .2, { ...N, ry: k.rand() * 3 });
  k.at(7.72, G, 36.96, .15, () => { k.push(0, 0, 0, 0, -.09, 0); k.prop('shovel', 0, 0, 0, {}); k.prop('broom', .52, 0, 0, { color: '#1f5fa8' }); k.pop(); });
  // first two loads of the day, already on pallets
  k.prop('pallet', -.1, G, 38.4, { n: 1 }); for (let i = 0; i < 9; i++) k.box('paper', -.47 + (i % 3) * .37 + (i > 5 ? .02 : 0), G + .15 + (i > 5 ? .28 : 0), 38.18 + (i % 6 > 2 && i < 6 ? .4 : i > 5 ? .1 : 0), .35, .27, .38, { cast: true, color: '#b98d5c' }); for (let i = 0; i < 5; i++) k.box('metal', .27, G + .43 + i * .014, 38.62, .3, .012, .2, { ...N, ry: i * .05, color: '#8d9498' }); for (const x of [-.3, .1]) k.boxMM('plastic', x, G + .7, 38.08, x + .02, G + .705, 38.48, { ...N, color: '#1b1d1f' });
  k.collider(-.1, G, 38.4, 1.15, .72, .95); k.sign({ head: 'POUR 14', headBg: C.red, text: 'Chairs + embeds, L6.\nTouch this and you walk. Kofi', align: 'left' }, -.12, .36, 38.8, .4, .26, { back: true });
  k.prop('pallet', -1.6, G, 38.4, { n: 1 }); for (let l = 0; l < 5; l++) for (let i = 0; i < 4; i++) k.box('paper', -1.6 + (i % 2 ? .29 : -.29), G + .15 + l * .125, 38.4 + (i > 1 ? .24 : -.24), .56 - (l % 2) * .02, .12, .45, { cast: true, ry: (k.rand() - .5) * .07, color: ['#d9d2c0', '#cfc7b4', '#e0dacb'][(l + i) % 3] });
  k.collider(-1.6, G, 38.4, 1.15, .8, .95); k.sign({ head: 'FIREPROOFING', headBg: '#24458f', text: '40 bags, L5. Keep dry.\nRain is not a mixer. Ola', align: 'left' }, -1.6, .42, 38.885, .42, .27, { back: true }); k.quad('tarp', [-2.2, G + .78, 37.9], [-1.55, G + .78, 37.9], [-1.62, G + .79, 38.75], [-2.18, G + .78, 38.85], { ...N, color: '#1f5fa8' }); k.quad('tarp', [-2.2, G + .78, 37.9], [-2.18, G + .78, 38.85], [-2.27, G + .2, 38.9], [-2.3, G + .25, 37.85], { ...N, color: '#1f5fa8' });
  // the pallet jack from the note on the run sheet
  k.at(24.55, G, 38.1, .05, () => { for (const z of [-.19, .19]) { k.box('paint', .62, .075, z, 1.2, .045, .15, { cast: true, color: '#e0b414' }); k.cyl('rubber', 1.12, .04, z - .03, .04, .06, { ...N, rx: HP, seg: 10, color: '#c9c3b2' }); } k.box('paint', -.05, .1, 0, .2, .3, .5, { cast: true, color: '#e0b414' }); k.cyl('metal', -.14, .1, 0, .05, .34, { ...N, seg: 12, color: '#3b4043' }); for (const z of [-.07, .07]) k.cyl('rubber', -.14, .09, z - .025, .09, .05, { ...N, rx: HP, seg: 14 }); k.bar('paint', [-.16, .4, 0], [-.5, 1.18, 0], .05, .03, { cast: true, color: '#1b1d1f' }); k.pipe('rubber', [-.5, 1.2, -.15], [-.5, 1.2, .15], .02, N); k.sign({ text: 'BORROWED. Back by lunch. T.M.', bg: '#fff', fg: '#15181a', font: HAND, border: '#15181a' }, -.05, .27, .258, .3, .17, { back: true }); }); k.collider(24.95, G, 38.1, 1.7, .5, .56);
}
function material(k) {
  const G = GRADE; // the west yard: what is waiting for a car
  k.prop('drywall-stack', 5.55, G, 38.0, { n: 78, len: 3.05 }); k.sign({ head: 'NORTHSTAR SUPPLY', headBg: '#24458f', text: 'Board 5/8 X   78 sheets\nNET 3,150 kg\nFor: L3 via hoist', border: '#24458f', align: 'left' }, 5.0, .42, 38.64, .5, .34, { back: true }); k.sign({ text: 'GOES UP AS IS   T.', bg: 'none', fg: C.red, font: HAND, px: 300 }, 5.95, .4, 38.625, .8, .16, { rz: .04 });
  k.prop('duct-stack', 2.6, G, 38.1, { ry: .06 }); k.sign({ text: 'L4 CORRIDOR S\n07:25 HOIST  2 CARS\nNorthfork', bg: '#fff', fg: '#15181a', border: '#1f5fd6' }, 2.6, .55, 38.85, .4, .26, { back: true });
  // long pipe on two dollies
  for (const x of [-.9, 2.9]) { k.box('lumber', x, G + .16, 37.12, .5, .05, .5, { cast: true }); for (const [a, b] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) k.cyl('rubber', x + a, G + .08, 37.12 + b, .07, .045, { ...N, rx: HP, seg: 12, color: '#8a2a22' }); } for (let i = 0; i < 6; i++) k.pipe('pipeBlack', [-2.05 + (i % 2) * .03, G + .272 + (i > 3 ? .1 : 0), 36.98 + (i > 3 ? (i - 4) * .12 + .06 : i * .115)], [4.05 + (i % 2) * .03, G + .272 + (i > 3 ? .1 : 0), 36.98 + (i > 3 ? (i - 4) * .12 + .06 : i * .115)], .055, { cast: true, seg: 10, color: '#34383b' }); k.collider(1, G, 37.12, 6.1, .5, .55); k.sign({ text: '6.1 m LENGTHS\nHOIST TO L4', bg: '#ffe14d', fg: '#15181a', border: '#15181a' }, 1.0, .3, 37.5, .46, .24, { rx: -.35, back: true });
  k.prop('cylinder-cart', 9.05, G + .03, 37.4, { secured: false, ry: .3 }); k.sign({ text: 'L4 BRAZING. FIRST CAR', bg: '#fff', fg: C.red, font: HAND }, 9.05, .62, 37.66, .3, .16, { ry: .3 });
  k.prop('garbage-bin', 7.1, G, 37.25, { label: 'L3 WASTE' }); k.prop('drywall-cart', 7.95, G, 40.05, { n: 0, ry: .05 });
}
function eastYard(k) {
  const G = GRADE; // two spare mast sections on dunnage, tie parts, tool box, and yesterday's near miss still taped off
  for (const x of [22.25, 23.35]) k.box('lumber', x, G, 37.35, .09, .09, 1.7, { cast: true }); for (const [i, z] of [[0, 36.98 + .0], [1, 37.72]]) k.at(22.05, G + .43, z + .02, 0, () => { k.push(0, 0, 0, 0, 0, -HP); section(k, { color: i ? '#c3c8ca' : '#aab1b4', bare: true }); k.pop(); }); k.collider(22.8, G, 37.36, 1.6, .85, 1.5);
  k.sign({ head: 'NEXT JUMP', headBg: C.orange, text: 'Sections 20 to 22. After pour 14 strips.' }, 22.8, .28, 38.14, .5, .28, { back: true });
  k.prop('gang-box', 24.9, G, 37.0, { label: 'UPRIGHT ACCESS', color: '#c5551a' }); k.box('paper', 24.65, G + .9, 37.05, .075, .1, .075, { ...N, color: '#efe6d2' });
  const X = 27.4, Z = 37.75, c = [[X - .95, Z - .7], [X + .95, Z - .7], [X + .95, Z + .75], [X - .95, Z + .75]]; for (const [x, z] of c) k.prop('cone', x, G, z, {}); for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; k.quad('plastic', [a[0], G + .52, a[1]], [b[0], G + .5, b[1]], [b[0], G + .575, b[1]], [a[0], G + .595, a[1]], { ...N, color: C.red }); k.quad('plastic', [b[0], G + .5, b[1]], [a[0], G + .52, a[1]], [a[0], G + .595, a[1]], [b[0], G + .575, b[1]], { ...N, color: C.red }); }
  k.geo('paint', new THREE.TorusGeometry(.3, .018, 4, 24), X, G + .03, Z, { ...N, rx: HP, color: '#ff4fa0' }); k.decal({ text: 'NM-061\n14:10  5 OCT', fg: '#ff4fa0', px: 200, weight: 800 }, X + .02, G + .03, Z + .5, .9, .3); k.sign({ text: 'Do not move anything.\nI A. 5 Oct', bg: '#fff', fg: '#15181a', border: C.red }, X - .95, G + .8, Z + .76, .3, .2);
}
