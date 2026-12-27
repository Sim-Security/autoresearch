// Shapes for the pour: boom pump (chassis, legs, turret, four boom sections), ready-mix trucks, the end hose and the concrete test station.
// Vehicle space: +X forward, +Z the right-hand side, y 0 on the ground. Pump origin = slewing axis. Mixer origin = middle of the rear axles.
// Everything rigid is merged into one 'paint' mesh per moving part, so the whole pump costs about a dozen draw calls.
import * as THREE from '../../vendor/three.js';

const { PI, sin, cos, min, max, sqrt, acos, atan2, hypot } = Math, HP = PI / 2, N = { cast: false };
const FLAT = { metal: 'paint', plastic: 'paint', lumber: 'paint', galv: 'paint', rubber: 'paint' };
export const COL = { boom: '#ece8dc', band: '#c8401f', cab: '#23527c', frame: '#24282b', dark: '#1b1d1f', steel: '#a4abaf', chrome: '#cdd3d6', grey: '#7f888c', teal: '#17606c', white: '#e6e6df', pipe: '#8d9498', tyre: '#1c1d1f', lime: '#c4d22b' };
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

// One rigid part. Shadow casters and small bits share a mesh: fewer draw calls beats a perfect shadow list.
export function part(sim, seed, fn) {
  const k = new sim.Kit(sim, { noPhysics: true, chunk: [Infinity, Infinity], rand: sim.rng('concrete-' + seed) }), buf = k._buf.bind(k); k._buf = (mat, x, z, cast, shell) => buf(FLAT[mat] || mat, x, z, true, shell); fn(k);
  const g = k.group(); g.name = 'concrete-' + seed; g.userData.tris = Math.round(k.tris); for (const m of g.children) m.matrixAutoUpdate = false; return g;
}
const profile = (k, mat, pts, z0, z1, o = {}) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: z1 - z0, bevelEnabled: false }); k.geo(mat, g, 0, 0, z0, o); };
const both = (fn) => { fn(1); fn(-1); };
const pane = (k, s, a, b, c, d, mat = 'glassDark', o = N) => { const f = ([x, y, z]) => [x, y, z * s]; if (s > 0) k.quad(mat, f(a), f(b), f(c), f(d), o); else k.quad(mat, f(b), f(a), f(d), f(c), o); };
function wheel(k, x, z, r, twin) { // tyre, rim, hub and nuts. z = middle of the tyre
  const s = Math.sign(z), w = twin ? .56 : .3; k.cyl('rubber', x, r, z - s * w / 2, r, w, { rx: s * HP, seg: 18, color: COL.tyre }); const f = z + s * w / 2; k.cyl('paint', x, r, f - s * .05, r * .62, .06, { rx: s * HP, seg: 14, color: '#c9ced0', cast: false }); k.cyl('paint', x, r, f, r * .24, twin ? .02 : .09, { rx: s * HP, seg: 10, color: twin ? '#5b6265' : '#dadfe1', cast: false });
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; k.box('paint', x + cos(a) * r * .42, r + sin(a) * r * .42 - .02, f + s * .015, .04, .04, .04, { color: '#4a4f52', cast: false }); }
}

// ------------------------------------------------------------------------------------------------ the pump
// 58 m class: four sections, 53.8 m from the slewing axis to the tip when flat out. Sections nest side by side when folded.
export const BOOM = { len: [12.4, 12.2, 12.6, 16.6], off: [-.6, -.12, .32, .68], w: [.5, .42, .36, .28], h: [[.74, .62], [.6, .48], [.5, .38], [.42, .2]], y: 3.55, hose: 4.0, reach: 53.8 };
export const FOLDED = [0, PI, PI, PI];                                                  // relative angles, boom lying back along the truck
export const LEGS = [[.8, 1.02, 4.7, 5.25], [.8, -1.02, 4.7, -5.25], [-1.7, 1.02, -4.1, 5.25], [-1.7, -1.02, -4.1, -5.25]]; // hinge x,z -> foot x,z
export function pumpChassis(sim) {
  return part(sim, 'pump-chassis', (k) => {
    const c = COL.cab, f = { color: COL.frame }; for (const x of [2.75, 1.05]) both((s) => wheel(k, x, s * 1.08, .52)); for (const x of [-4.9, -6.25, -7.6]) both((s) => wheel(k, x, s * .98, .52, true));
    both((s) => { k.boxMM('paint', -10.2, .78, s * .36, 3.9, 1.06, s * .46, f); k.box('paint', -2.9, .5, s * 1.0, 1.3, .5, .42, { color: '#454b4e' }); k.box('paint', -3.6, .98, s * 1.0, .1, .12, .46, { color: COL.steel, cast: false }); });
    for (const x of [2.75, 1.05, -4.9, -6.25, -7.6]) k.box('paint', x, .44, 0, .16, .16, 1.9, { color: COL.dark, cast: false });
    // cab over engine
    profile(k, 'paint', [[1.72, 1.02], [1.72, 2.95], [1.95, 3.06], [3.55, 3.02], [3.98, 2.1], [4.1, 1.72], [4.1, .62], [3.42, .62], [3.28, .95], [2.98, 1.16], [2.52, 1.16], [2.22, .95], [2.12, .62], [1.72, .62]], -1.22, 1.22, { color: c });
    both((s) => { pane(k, s, [2.35, 1.86, 1.226], [3.86, 1.86, 1.226], [3.52, 2.78, 1.226], [2.35, 2.78, 1.226]); pane(k, s, [1.8, 2.0, 1.226], [2.2, 2.0, 1.226], [2.2, 2.7, 1.226], [1.8, 2.7, 1.226]); k.box('paint', 2.28, 1.1, s * 1.226, .014, 1.75, .01, { color: '#152c44', cast: false }); k.box('paint', 2.5, 1.74, s * 1.24, .18, .04, .03, { color: COL.chrome, cast: false }); k.box('paint', 3.72, 2.05, s * 1.42, .1, .62, .22, { color: COL.dark }); k.bar('paint', [3.6, 2.7, s * 1.2], [3.72, 2.68, s * 1.42], .03, .03, { color: COL.dark, cast: false }); k.box('paint', 2.75, .3, s * 1.1, .5, .06, .3, { color: COL.steel, cast: false }); });
    k.quad('glassDark', [4.02, 1.98, 1.1], [4.02, 1.98, -1.1], [3.62, 2.86, -1.1], [3.62, 2.86, 1.1], N); k.box('paint', 4.12, .5, 0, .16, .34, 2.44, { color: '#33383b' }); k.box('paint', 4.115, 1.2, 0, .02, .42, 1.5, { color: '#152c44', cast: false }); for (let i = 0; i < 4; i++) k.box('paint', 4.13, 1.25 + i * .09, 0, .012, .03, 1.42, { color: COL.steel, cast: false }); both((s) => k.box('emissive', 4.2, .6, s * .92, .02, .14, .3, { color: '#f4efd8', cast: false })); k.box('paint', 2.7, 3.05, 0, .5, .06, 1.7, { color: '#fff', cast: false }); both((s) => { k.cyl('paint', 2.0, 3.06, s * .8, .07, .14, { seg: 10, color: '#ff9a1f' }); });
    // pedestal, deck, tanks and catwalk
    k.box('paint', -.1, .62, 0, 2.6, .74, 2.05, { color: '#3a4043' }); k.box('paint', 0, 1.36, 0, 1.7, .9, 1.5, { color: COL.boom }); both((s) => k.bar('paint', [-.8, 1.4, s * .9], [-.2, 2.25, s * .55], .14, .2, { color: COL.boom })); k.cyl('paint', 0, 2.22, 0, .8, .14, { seg: 24, color: '#5d6568' }); k.cyl('paint', 0, 2.36, 0, .7, .1, { seg: 24, color: COL.steel });
    k.box('paint', -5.3, 1.06, 0, 7.6, .07, 2.3, { color: '#6b7376' }); both((s) => { k.boxMM('paint', -8.8, 1.13, s * 1.16, -1.5, 1.5, s * 1.2, { color: COL.boom, cast: false }); for (let i = 0; i < 6; i++) k.box('paint', -8.4 + i * 1.3, 1.13, s * 1.14, .05, .9, .05, { color: COL.lime }); k.bar('paint', [-8.45, 2.02, s * 1.14], [-1.85, 2.02, s * 1.14], .045, .045, { color: COL.lime }); });
    k.cyl('paint', -2.3, 1.95, -.1, .42, 1.6, { rz: HP, rx: 0, seg: 16, color: '#dfe3e1' }); k.box('paint', -2.6, 1.13, .75, 1.5, .8, .55, { color: '#4c5356' }); k.box('paint', -2.6, 1.13, -.75, 1.5, .62, .5, { color: '#dfe3e1' }); // water tank, hydraulic tank, toolbox
    both((s) => { k.pipe('paint', [-4.0, 1.42, s * .24], [-7.7, 1.36, s * .24], .16, { seg: 14, color: '#767f83' }); k.pipe('paint', [-7.7, 1.36, s * .24], [-9.4, 1.24, s * .24], .125, { seg: 14, color: COL.steel }); for (const x of [-4.1, -5.9, -7.6]) k.box('paint', x, 1.14, s * .24, .14, .42, .44, { color: '#565e61' }); }); // twin pumping cylinders
    k.box('paint', -7.9, 1.12, 0, .5, .52, 1.0, { color: '#bfc6c9' }); // water box
    // hopper with grate, agitator motor and the S-tube outlet
    profile(k, 'paint', [[-9.3, 1.12], [-9.15, 1.86], [-11.05, 1.72], [-10.55, .78], [-9.6, .72]], .92, 1.0, { color: COL.boom }); profile(k, 'paint', [[-9.3, 1.12], [-9.15, 1.86], [-11.05, 1.72], [-10.55, .78], [-9.6, .72]], -1.0, -.92, { color: COL.boom });
    k.quad('paint', [-11.05, 1.72, -.95], [-10.55, .78, -.95], [-10.55, .78, .95], [-11.05, 1.72, .95], { color: COL.boom }); k.quad('paint', [-11.02, 1.72, .95], [-10.52, .78, .95], [-10.52, .78, -.95], [-11.02, 1.72, -.95], { color: '#9b958a' }); k.box('paint', -9.24, 1.12, 0, .06, .76, 1.9, { color: COL.boom }); k.box('paint', -10.1, .7, 0, 1.0, .06, 1.9, { color: '#8f897d' });
    for (let i = 0; i < 13; i++) k.bar('paint', [-9.2, 1.86, -.84 + i * .14], [-11.0, 1.73, -.84 + i * .14], .012, .05, { color: '#5b6265', cast: false }); for (let i = 0; i < 3; i++) k.bar('paint', [-9.5 - i * .55, 1.85 - i * .038, -.92], [-9.5 - i * .55, 1.85 - i * .038, .92], .012, .05, { color: '#5b6265', cast: false }); k.box('paint', -11.12, 1.55, 0, .1, .2, 2.05, { color: COL.band }); k.cyl('paint', -10.0, 1.2, 1.0, .14, .3, { rx: HP, seg: 12, color: '#33383b' }); k.box('rubber', -11.14, .62, 0, .03, .5, 1.9, { color: '#26282a', cast: false });
    // delivery line from the S-tube up to the turret
    k.tube('paint', [[-9.2, 1.06, 0], [-8.6, 1.06, .0], [-8.3, 1.62, .0], [-1.2, 1.7, .55], [-.2, 1.7, .55], [0, 1.95, .0], [0, 2.5, 0]], .078, { bend: .28, color: COL.pipe, seg: 9 }); for (const x of [-7.2, -5.2, -3.2]) k.pipe('paint', [x, 1.62 + (x + 8.3) * .011, (x + 8.3) * .077], [x + .1, 1.62 + (x + 8.4) * .011, (x + 8.4) * .077], .105, { seg: 9, color: COL.dark, caps: true });
    // control valve bank on the right side, ladder, number plate, tail lamps
    k.box('paint', -1.75, .66, 1.12, .8, .55, .1, { color: '#dfe3e1' }); for (let i = 0; i < 6; i++) k.pipe('paint', [-2.05 + i * .12, 1.21, 1.14], [-2.05 + i * .12, 1.36, 1.2], .012, { seg: 5, color: i ? COL.dark : '#c8102e' }); both((s) => { k.box('emissive', -11.14, 1.3, s * .85, .02, .1, .2, { color: '#a01818', cast: false }); });
    both((s) => k.sign({ text: 'HIGHMARK PUMPING', bg: 'none', fg: '#f3f1e8', px: 150, weight: 800 }, 2.9, 1.42, s * 1.232, 2.0, .24, { ry: s > 0 ? 0 : PI })); k.sign({ text: 'KEEP OUT\nfrom under the boom', head: 'DANGER', px: 260 }, -3.2, 1.55, 1.21, .7, .5, {}); k.sign({ text: 'Hands out of the hopper. Grate stays down while the engine runs.', head: 'WARNING', headBg: '#ff7a14', headFg: '#111', px: 260 }, -10.2, 1.3, 1.004, .62, .42, {});
  });
}
export function pumpTurret(sim) { // turns with the boom: +X is where the boom points
  return part(sim, 'pump-turret', (k) => {
    k.cyl('paint', 0, 2.46, 0, .62, .16, { seg: 22, color: '#4d5558' }); both((s) => profile(k, 'paint', [[-.62, 2.6], [.75, 2.6], [.5, 3.1], [.3, 3.75], [-.3, 3.75], [-.55, 3.2]], BOOM.off[0] + s * .33 - .035, BOOM.off[0] + s * .33 + .035, { color: COL.boom })); k.box('paint', .05, 2.6, -.3, 1.3, .24, 1.2, { color: COL.boom }); k.pipe('paint', [0, BOOM.y, BOOM.off[0] - .42], [0, BOOM.y, BOOM.off[0] + .42], .1, { seg: 12, color: COL.steel, caps: true });
    k.tube('paint', [[0, 2.5, 0], [0, 3.0, .1], [.0, BOOM.y, .1], [0, BOOM.y, -.24]], .078, { bend: .2, color: COL.pipe, seg: 9 }); k.box('paint', -.75, 2.62, -.3, .3, .3, .5, { color: '#33383b' });
  });
}
export function boomSection(sim, i) {
  const L = BOOM.len[i], w = BOOM.w[i], [h0, h1] = BOOM.h[i], side = i % 2 ? -1 : 1;
  return part(sim, 'boom-' + i, (k) => {
    const c = COL.boom; profile(k, 'paint', [[-.28, -h0 * .32], [.5, -h0 / 2], [L * .5, -(h0 + h1) / 4 - .02], [L - .5, -h1 / 2], [L + .24, -h1 * .34], [L + .24, h1 * .34], [L - .5, h1 / 2], [.5, h0 / 2], [-.28, h0 * .32]], -w / 2, w / 2, { color: c });
    for (const x of [0, L]) { const r = lerp(h0, h1, x / L) * .36; k.pipe('paint', [x, 0, -w / 2 - .07], [x, 0, w / 2 + .07], r, { seg: 14, color: x ? COL.band : c, caps: true }); k.pipe('paint', [x, 0, -w / 2 - .1], [x, 0, w / 2 + .1], r * .45, { seg: 10, color: COL.steel, caps: true }); }
    for (const [a, b] of [[L - 2.1, L - 1.7], [L - 1.4, L - 1.0]]) k.box('paint', (a + b) / 2, -h1 / 2 - .012, 0, b - a, h1 + .05, w + .012, { color: COL.band, cast: false }); for (let x = 2.6; x < L - 2.4; x += 2.6) k.box('paint', x, -lerp(h0, h1, x / L) / 2 - .008, 0, .06, lerp(h0, h1, x / L) + .016, w + .016, { color: '#d6d1c3', cast: false });
    // delivery pipe on its brackets, with a clamp every three metres
    const z = side * (w / 2 + .12), y = -.04; k.tube('paint', [[0, 0, z], [.3, y, z], [L - .3, y, z], [L, 0, z]], .07, { color: COL.pipe, seg: 8, bend: .16 }); for (let x = .9; x < L - .4; x += (L - 1.4) / Math.round((L - 1.4) / 3)) { k.pipe('paint', [x - .05, y, z], [x + .05, y, z], .1, { seg: 8, color: COL.dark, caps: true }); k.box('paint', x + .2, y - .06, side * (w / 2 + .03), .06, .1, .1, { color: COL.grey, cast: false }); }
    if (i < 3) k.box('paint', L - .55, h1 / 2, 0, .5, .16, .14, { color: c }); if (i) { k.box('paint', .55, h0 / 2, 0, .5, .18, .14, { color: c }); }
    if (i === 0) both((s) => k.sign({ text: 'HIGHMARK 58', bg: 'none', fg: COL.band, px: 120, weight: 800 }, 6.2, 0, s * (w / 2 + .012), 4.4, .5, { ry: s > 0 ? 0 : PI })); if (i === 3) { k.pipe('paint', [L, .0, z], [L, -.35, z - side * .1], .08, { seg: 9, color: COL.pipe }); k.box('emissive', L - .7, -.2, 0, .3, .08, .16, { color: '#fff4d0', cast: false }); k.box('paint', L + .02, .2, 0, .06, .3, .06, { color: '#ff7a14' }); }
  });
}
// All four legs in one mesh. out = set up on timber mats with the jacks down, otherwise folded against the truck for the road
export function pumpLegs(sim, out) {
  return part(sim, 'pump-legs-' + (out ? 'out' : 'in'), (k) => {
    LEGS.forEach(([hx, hz, fx, fz], i) => {
      const L = hypot(fx - hx, fz - hz), yaw = out ? atan2(-(fz - hz), fx - hx) : hx > 0 ? PI + (hz > 0 ? -.03 : .03) : PI, len = out ? L : 2.6;
      k.at(hx, 0, hz * (out ? 1 : 1.04), yaw, () => {
        k.pipe('paint', [0, .72, 0], [0, 1.34, 0], .17, { seg: 12, color: COL.dark, caps: true }); k.bar('paint', [0, 1.04, 0], [min(len, L * .58), 1.04, 0], out ? .34 : .26, .42, { color: COL.boom }); if (out) k.bar('paint', [L * .5, 1.04, 0], [L + .12, 1.04, 0], .24, .3, { color: '#d9d4c6' });
        k.box('paint', out ? L * .55 : len - .3, .8, 0, .1, .48, out ? .4 : .3, { color: COL.band, cast: false }); k.cyl('paint', len, out ? .42 : .62, 0, .12, out ? .86 : .72, { seg: 12, color: COL.boom });
      });
      if (!out) return; k.at(fx, 0, fz, .04 * fx, () => { for (let j = 0; j < 6; j++) k.box('paint', -.55 + j * .22, 0, 0, .2, .1, 1.3, { color: ['#b08a5a', '#a07b4e', '#b99566', '#9a744a'][(j + i) % 4] }); k.cyl('paint', 0, .1, 0, .36, .05, { seg: 18, color: COL.dark }); k.cyl('paint', 0, .15, 0, .16, .06, { seg: 12, color: COL.steel }); k.cyl('paint', 0, .2, 0, .075, .3, { seg: 10, color: COL.chrome }); });
    });
  });
}
// Boom angles that bring the tip d metres out and h metres above the boom hinge. The first two sections stand up outside the building,
// the last two reach over it. Returns relative angles; out.d is the distance really reached.
const REACH2 = BOOM.len[2] + BOOM.len[3];
export function solveBoom(d, h, out) {
  const [a, b, c, e] = BOOM.len, t = clamp((d - 8) / 26), jx = lerp(2.2, 7.05, t), jy = lerp(21.4, 22.5, t), R = hypot(jx, jy), a1 = atan2(jy, jx) + acos(clamp((a * a + R * R - b * b) / (2 * a * R), -1, 1)), a2 = atan2(jy - a * sin(a1), jx - a * cos(a1));
  let dx = d - jx, dy = h - jy, D = hypot(dx, dy); const far = REACH2 - .06; out.short = 0; if (D > far) { const nx = sqrt(max(0, far * far - dy * dy)); out.short = dx - nx; dx = nx; D = far; } D = max(D, e - c + .15);
  const a3 = atan2(dy, dx) + acos(clamp((c * c + D * D - e * e) / (2 * c * D), -1, 1)), a4 = atan2(dy - c * sin(a3), dx - c * cos(a3)); out.d = jx + dx; out.r[0] = a1; out.r[1] = a2 - a1; out.r[2] = a3 - a2; out.r[3] = a4 - a3; return out;
}

// ------------------------------------------------------------------------------------------------ ready-mix truck
export const MIXER = { front: 7.0, rear: -2.5, half: 1.24, drum: { x: 3.0, y: 1.98, tilt: .2, len: 5.0 }, spout: [-2.15, 2.28, 0] };
export function mixerBody(sim) {
  return part(sim, 'mixer-body', (k) => {
    const c = COL.white, t = COL.teal; both((s) => { k.boxMM('paint', -2.1, .72, s * .36, 6.6, 1.0, s * .46, { color: COL.frame }); wheel(k, 5.65, s * 1.02, .5); }); for (const x of [-.7, .68, 2.05]) both((s) => wheel(k, x, s * .95, .5, true));
    profile(k, 'paint', [[3.75, .95], [3.75, 2.75], [3.95, 2.92], [4.95, 2.88], [5.4, 2.06], [6.72, 1.86], [6.9, 1.6], [6.9, .95], [6.24, .8], [6.1, 1.04], [5.65, 1.16], [5.2, 1.04], [5.06, .8]], -1.02, 1.02, { color: c }); both((s) => { profile(k, 'paint', [[4.95, .74], [5.1, 1.16], [5.4, 1.32], [5.95, 1.3], [6.35, 1.05], [6.45, .74], [6.24, .74], [5.98, 1.08], [5.34, 1.1], [5.14, .74]], s > 0 ? .78 : -1.22, s > 0 ? 1.22 : -.78, { color: t }); pane(k, s, [4.05, 1.98, 1.03], [5.28, 1.98, 1.03], [4.9, 2.72, 1.03], [4.05, 2.72, 1.03]); k.box('paint', 5.2, 1.95, s * 1.34, .1, .58, .22, { color: COL.dark }); k.bar('paint', [5.0, 2.5, s * 1.02], [5.2, 2.5, s * 1.32], .025, .025, { color: COL.dark, cast: false }); k.box('paint', 4.3, 1.8, s * 1.04, .16, .04, .03, { color: COL.dark, cast: false }); k.box('paint', 4.6, .42, s * 1.0, .8, .06, .34, { color: COL.steel, cast: false }); k.cyl('paint', 3.1, .62, s * 1.0, .27, .9, { rz: -HP, seg: 12, color: s > 0 ? COL.chrome : '#33383b' }); });
    k.quad('glassDark', [5.42, 2.08, .94], [5.42, 2.08, -.94], [4.99, 2.8, -.94], [4.99, 2.8, .94], N); k.box('paint', 6.96, .5, 0, .14, .34, 2.3, { color: COL.chrome }); k.box('paint', 6.91, 1.02, 0, .02, .56, 1.0, { color: '#3c4245', cast: false }); both((s) => { k.box('emissive', 6.92, 1.1, s * .78, .02, .18, .28, { color: '#f4efd8', cast: false }); k.box('emissive', -2.12, .84, s * .92, .02, .12, .3, { color: '#a01818', cast: false }); });
    k.cyl('paint', 3.62, 1.05, .86, .07, 2.5, { seg: 9, color: COL.chrome }); // stack
    // drum pedestals, water tank, side catwalk with fenders
    profile(k, 'paint', [[3.55, 1.0], [3.5, 1.9], [3.15, 1.95], [2.75, 1.0]], -.55, .55, { color: c }); profile(k, 'paint', [[-1.85, 1.0], [-1.7, 1.95], [-1.3, 1.95], [-.85, 1.0]], -.8, .8, { color: c }); both((s) => { k.cyl('paint', -1.5, 1.95, s * .5, .12, .16, { rx: HP, seg: 10, color: '#53585a' }); profile(k, 'paint', [[-1.55, 1.05], [-1.4, 1.3], [-.9, 1.4], [2.3, 1.4], [2.75, 1.28], [2.9, 1.05]], s > 0 ? .72 : -1.22, s > 0 ? 1.22 : -.72, { color: t }); k.sign({ text: 'Riverbend Ready Mix', bg: 'none', fg: '#ffffff', px: 130, weight: 800 }, .7, 1.22, s * 1.226, 2.6, .25, { ry: s > 0 ? 0 : PI }); }); k.cyl('paint', 3.3, 1.6, -.82, .24, .95, { seg: 14, color: '#d9dddb' });
    // charge hopper over the drum mouth, ladder, collector and first chute, folded extensions on the fender
    profile(k, 'paint', [[-2.75, 3.62], [-2.55, 4.0], [-1.95, 3.98], [-2.05, 3.4], [-2.45, 3.3]], -.5, .5, { color: c }); both((s) => { k.bar('paint', [-1.75, 1.6, s * .68], [-2.4, 3.6, s * .46], .07, .07, { color: c }); }); for (let i = 0; i < 9; i++) k.box('paint', -2.35, .8 + i * .3, .95, .04, .03, .36, { color: COL.steel, cast: false }); both((s) => k.box('paint', -2.35, .7, .95 + s * .18, .04, 2.8, .035, { color: COL.steel })); k.box('paint', -2.1, 2.75, .92, .55, .04, .5, { color: COL.steel });
    both((s) => k.quad('paint', [-2.0, 2.95, s * .46], [-2.55, 2.85, s * .4], [-2.4, 2.2, s * .17], [-1.95, 2.25, s * .17], { color: '#9aa2a5' })); k.quad('paint', [-2.62, 2.9, .44], [-2.62, 2.9, -.44], [-2.42, 2.2, -.18], [-2.42, 2.2, .18], { color: '#9aa2a5' }); k.quad('paint', [-2.6, 2.9, -.44], [-2.6, 2.9, .44], [-2.4, 2.2, .18], [-2.4, 2.2, -.18], { color: '#7f888b' }); k.pipe('paint', [-2.2, 1.2, 0], [-2.2, 2.1, 0], .09, { seg: 10, color: '#53585a' });
    k.box('paint', -2.2, .5, 0, .12, .2, 2.2, { color: '#33383b' }); k.sign({ text: 'Riverbend Ready Mix', bg: '#e6e6df', fg: '#17606c', px: 150, weight: 800 }, -2.77, 3.72, 0, .9, .2, { ry: -HP, rx: .4 });
  });
}
export function mixerDrum(sim) { // modelled along +X from the gearbox (x 0) to the mouth, turns about its own axis
  return part(sim, 'mixer-drum', (k) => {
    const prof = [[0, .42], [.1, .62], [1.1, 1.06], [1.7, 1.2], [2.7, 1.2], [4.2, .8], [4.85, .56], [5.0, .5]], rows = 26, seg = 22, pos = [], col = [], uv = [], idx = [], at = (x) => { let i = 1; while (i < prof.length - 1 && prof[i][0] < x) i++; const [a, r0] = prof[i - 1], [b, r1] = prof[i]; return r0 + (r1 - r0) * (x - a) / (b - a); }, tc = new THREE.Color(COL.teal), wc = new THREE.Color('#e9e8e0');
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= seg; j++) { const x = i / rows * 5.0, a = j / seg * PI * 2, r = at(x), t = ((a / (PI * 2) + x / 2.4) % 1 + 1) % 1, q = t < .22 ? tc : wc, grime = x > 4 ? .72 : 1; pos.push(x, cos(a) * r, sin(a) * r); col.push(q.r * grime, q.g * grime, q.b * grime); uv.push(x, a); }
    for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + 1, c = a + seg + 1; idx.push(a, b, c, b, c + 1, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); k.geo('paint', g, 0, 0, 0); k.pipe('paint', [-.35, 0, 0], [.05, 0, 0], .3, { seg: 14, color: '#4b5154', caps: true }); k.pipe('paint', [3.82, 0, 0], [3.98, 0, 0], .93, { seg: 22, color: '#8f979a' }); k.pipe('paint', [4.93, 0, 0], [4.99, 0, 0], .47, { seg: 16, color: '#2d2f30', caps: true });
  });
}
// Discharge chute hanging from the collector: +X is where it points. long = with the two extension pieces hung on
export function mixerChute(sim, long) {
  return part(sim, 'mixer-chute' + (long ? '-long' : ''), (k) => { const run = (a, b, w, c) => { k.bar('paint', a, b, w * .7, .025, { color: c }); both((s) => { k.push(0, 0, 0); k.bar('paint', [a[0], a[1] + .07, a[2] + s * w * .42], [b[0], b[1] + .07, b[2] + s * w * .42], .025, .17, { color: c, roll: s * .5 }); k.pop(); }); }; run([-.1, .05, 0], [1.05, -.42, 0], .52, '#a9b0b3'); if (long) { run([1.0, -.42, 0], [1.95, -.8, 0], .5, '#bcc2c4'); } k.pipe('paint', [.7, -.33, 0], [0, -.95, 0], .035, { seg: 6, color: '#53585a' }); k.box('paint', .4, -.13, 0, .7, .02, .3, { rz: -.39, color: '#8e8b83', cast: false }); });
}

// ------------------------------------------------------------------------------------------------ moving lines
// A round line through points that move every frame (hose, vibrator whip). No allocation after construction.
export class Line {
  constructor(sim, mat, n, r, seg = 7, color = '#26282a') {
    const m = this.m = (n - 1) * 1 + 1; this.n = n; this.seg = seg; this.r = r; const P = new Float32Array(m * (seg + 1) * 3), Nn = new Float32Array(m * (seg + 1) * 3), C = new Float32Array(m * (seg + 1) * 3), U = new Float32Array(m * (seg + 1) * 2), I = [], c = new THREE.Color(color);
    for (let i = 0; i < m; i++) for (let j = 0; j <= seg; j++) { const v = i * (seg + 1) + j; C[v * 3] = c.r; C[v * 3 + 1] = c.g; C[v * 3 + 2] = c.b; U[v * 2] = j / seg; U[v * 2 + 1] = i * .4; if (i && j) { const a = v - seg - 2, b = a + 1, d = v - 1; I.push(a, b, d, b, v, d); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I); this.mesh = new THREE.Mesh(g, sim.mats.get(mat)); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.pts = Array.from({ length: n }, () => new THREE.Vector3()); this.T = new THREE.Vector3(); this.A = new THREE.Vector3(1, 0, 0); this.B = new THREE.Vector3(); this.scale = 1;
  }
  update() {
    const { pts, n, seg, r, T, A, B } = this, P = this.mesh.geometry.attributes.position, Q = this.mesh.geometry.attributes.normal; A.set(1, 0, 0);
    for (let i = 0; i < n; i++) { T.subVectors(pts[min(n - 1, i + 1)], pts[max(0, i - 1)]).normalize(); if (Math.abs(A.dot(T)) > .96) A.set(0, 0, 1); A.addScaledVector(T, -A.dot(T)).normalize(); B.crossVectors(T, A); for (let j = 0; j <= seg; j++) { const a = j / seg * PI * 2, c = cos(a), s = sin(a), x = A.x * c + B.x * s, y = A.y * c + B.y * s, z = A.z * c + B.z * s, v = (i * (seg + 1) + j) * 3; P.array[v] = pts[i].x + x * r; P.array[v + 1] = pts[i].y + y * r; P.array[v + 2] = pts[i].z + z * r; Q.array[v] = x; Q.array[v + 1] = y; Q.array[v + 2] = z; } }
    P.needsUpdate = Q.needsUpdate = true;
  }
}
// Falling lumps of concrete or drops of water, one draw call
export class Lumps {
  constructor(sim, mat, cap, color = null) { const g = new THREE.IcosahedronGeometry(1, 1), n = g.attributes.position.count, P = g.attributes.position; for (let i = 0; i < n; i++) { const k = 1 + .16 * sin(P.getX(i) * 9 + P.getY(i) * 7) * cos(P.getZ(i) * 8); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * k); } g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); const m = this.mesh = new THREE.InstancedMesh(g, sim.mats.get(mat), cap); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.count = 0; this.cap = cap; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.S = new THREE.Vector3(); this.P = new THREE.Vector3(); this.n = 0; if (color) { const c = new THREE.Color(color); for (let i = 0; i < cap; i++) m.setColorAt(i, c); } }
  add(x, y, z, sx, sy, sz, spin = 0) { if (this.n >= this.cap) return; this.mesh.setMatrixAt(this.n++, this.M.compose(this.P.set(x, y, z), this.Q.setFromEuler(this.E.set(spin, spin * 1.7, 0)), this.S.set(sx, sy, sz))); }
  flush() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (this.n) this.mesh.instanceMatrix.needsUpdate = true; this.n = 0; }
}

// ------------------------------------------------------------------------------------------------ test station
// Table with slump cone, rod, air meter, thermometer and clipboard; wheelbarrow with the sample; curing box; six fresh cylinders. Faces +Z.
export function stationParts(sim) {
  const table = part(sim, 'station', (k) => {
    k.box('ply', 0, .84, 0, 1.9, .028, .8, { color: '#d9c39b' }); for (const x of [-.8, .8]) for (const z of [-.32, .32]) k.box('paint', x, 0, z, .05, .84, .05, { color: '#c9a87a' }); k.box('paint', 0, .3, -.32, 1.6, .06, .04, { color: '#c9a87a' });
    // air meter: aluminium pot with a clamped lid, gauge and hand pump
    k.at(.55, .868, -.05, 0, () => { k.cyl('paint', 0, 0, 0, .125, .2, { seg: 18, color: '#c3c9cc' }); k.cyl('paint', 0, .2, 0, .15, .03, { seg: 18, color: '#767e82' }); for (let i = 0; i < 4; i++) { const a = i * HP + .7; k.box('paint', cos(a) * .15, .14, sin(a) * .15, .03, .12, .03, { color: '#33383b', cast: false }); } k.cyl('paint', 0, .23, 0, .06, .1, { seg: 12, color: '#c5ccce' }); k.cyl('paint', 0, .36, .02, .062, .04, { rx: HP * .7, seg: 16, color: '#22262a' }); k.cyl('paint', 0, .366, .056, .052, .006, { rx: HP * .7, seg: 16, color: '#f7f6ef', cast: false }); k.pipe('paint', [.07, .28, 0], [.2, .3, 0], .014, { seg: 6, color: '#c8102e' }); });
    k.box('paint', -.7, .868, .1, .24, .012, .33, { ry: .2, color: '#6b4a2b' }); k.sign({ text: 'Truck 7\nMix S35-20\nSlump\nAir\nTemp', bg: '#fffdf4', fg: '#22303f', align: 'left', px: 420 }, -.7, .883, .1, .21, .29, { rx: -HP, ry: 0 }); k.cyl('paint', -.35, .868, -.2, .045, .11, { seg: 12, color: '#f3f1ea' }); k.cyl('paint', -.35, .978, -.2, .047, .012, { seg: 12, color: '#5a3a22' }); k.box('paint', -.05, .868, .22, .34, .035, .06, { ry: .1, color: '#c9a87a' }); k.pipe('paint', [.15, .885, -.3], [.4, .885, -.26], .006, { seg: 5, color: COL.steel }); k.box('paint', .4, .872, -.26, .07, .03, .05, { color: '#f0a72f' });
    k.sign({ text: 'Alder Materials Testing', bg: '#1f3f35', fg: '#f3f1e8', px: 200, weight: 700 }, 0, .72, .405, 1.5, .2, {});
  });
  const plate = part(sim, 'plate', (k) => { k.box('paint', 0, 0, 0, .62, .03, .62, { color: '#8d9598' }); k.box('paint', 0, .03, 0, .6, .004, .6, { color: '#a7aeb1', cast: false }); });
  const cone = part(sim, 'cone', (k) => { k.cyl('paint', 0, 0, 0, .104, .3, { r2: .054, seg: 24, open: true, color: '#b9c0c3' }); k.cyl('paint', 0, .0, 0, .1, .299, { r2: .05, seg: 24, open: true, color: '#6e767a' }); both((s) => { k.box('paint', s * .14, 0, 0, .12, .008, .08, { color: '#9aa2a5' }); k.tube('paint', [[s * .085, .19, 0], [s * .15, .19, 0], [s * .15, .24, 0], [s * .072, .24, 0]], .007, { bend: .02, color: '#3a3f42', seg: 5 }); }); });
  const rod = part(sim, 'rod', (k) => { k.pipe('paint', [0, 0, 0], [0, .6, 0], .008, { seg: 8, color: COL.chrome, caps: true }); k.sphere('paint', 0, 0, 0, .009, { seg: 8, color: COL.chrome }); });
  const box = part(sim, 'curing', (k) => {
    k.box('paint', 0, .1, 0, 1.5, .62, .8, { color: '#2f6f9c' }); k.box('paint', 0, .72, 0, 1.54, .07, .84, { color: '#dfe5e8' }); for (const x of [-.6, .6]) k.box('paint', x, 0, 0, .12, .1, .8, { color: '#c9a87a' }); k.box('paint', .76, .3, .1, .03, .16, .22, { color: '#22262a' }); k.box('emissive', .778, .37, .1, .004, .05, .12, { color: '#ff5b30', cast: false }); k.sign({ text: 'Site curing. Keep between 15 and 25 C. Do not move for 24 hours.', head: 'TEST CYLINDERS', headBg: '#2f6f9c', px: 240 }, 0, .43, .403, 1.1, .4, {}); k.sign({ text: '19 C', bg: '#c9e0b8', fg: '#1c3318', px: 420 }, .778, .46, .1, .16, .07, { ry: HP });
  });
  return { table, plate, cone, rod, box };
}
export function cylinders(k, x, y, z, n, label, o = {}) { // plastic moulds with lids and a strip of tape
  for (let i = 0; i < n; i++) { const a = x + (i % 3) * .19 + (i > 2 ? .05 : 0), b = z + Math.floor(i / 3) * .2; if (o.tipped === i) { k.cyl('paint', a, y + .056, b + .3, .055, .2, { rx: HP, ry: .6, seg: 14, color: '#d9dcdc' }); continue; } k.cyl('paint', a, y, b, .052, .2, { seg: 14, color: '#d9dcdc' }); k.cyl('paint', a, y + .2, b, .056, .014, { seg: 14, color: o.lid || '#e8b32a' }); if (label) k.sign({ text: label + '-' + (i + 1), bg: '#fffef2', fg: '#1d2a4a', px: 520 }, a, y + .12, b + .0535, .075, .04, {}); }
}
