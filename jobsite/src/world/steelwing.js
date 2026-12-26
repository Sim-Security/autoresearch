// SITE.steelWing: the steel framed diagnostic wing, caught in the middle of erection. Grid lines 11 to 14 run west to east, J to M north to south.
// Sequence 1 (11 to 12) is plumbed, bolted, decked and studded. Sequence 2 (12 to 13) is being decked. Sequence 3 (13 to 14) is going up today.
// The frame, deck and cables are in the shell so the wing reads from the far side of the site; everything small is detail.
//   Mobile crane (another file) stands at SITE.mobileCrane. East of x = 82 nothing here rises more than 1.3 m above L3, and the landing zone round [90, 9.2, -10] stays clear.
import * as THREE from '../../vendor/three.js';
import { GRADE } from '../config.js';
const { PI, sin, cos, abs, min, max, round, hypot, floor } = Math, HP = PI / 2;
const GX = [72, 81, 90, 99], GZ = [-16, -7, 2, 11], NX = ['11', '12', '13', '14'], NZ = ['J', 'K', 'L', 'M'];
const PAD = -.10;                                   // compacted gravel under the future slab on grade
const T2 = 4.5, T3 = 9, TR = 12.9, DK = .076;       // top of steel per level, deck depth
export const F2 = T2 + DK, F3 = T3 + DK, RF = 13.02; // walking surfaces
const SPL = 10.2;                                   // column splice, 1.2 m above the L3 steel so the perimeter cable has something to tie to
const G = { d: .61, b: .23, tf: .019, tw: .012 }, I = { d: .457, b: .19, tf: .016, tw: .01 }, C = .31;
const MILL = ['#a79a90', '#b4a89e', '#9a8f88', '#a89487', '#b0a6a0'], PRIMER = '#c9b7b0';
const YEL = '#f2c400', ORG = '#ff6a13', PINK = '#ff4fa0', WHT = '#f4f3ee';

// ------------------------------------------------------------------------------------------------------------------------- deficiencies
export const DEFICIENCIES = [
  { id: 'steelwing-one-bolt', title: 'Beam released with one bolt per end', kind: 'deficiency', category: 'safety', severity: 3, trade: 'structural-steel', roles: ['hse', 'superintendent', 'field-coordinator'], at: [93, 4.24, -6.78], r: .6,
    look: 'Level 2, infill beam B2-31 just east of grid 13, where it meets the girder on line K. The crane hook has gone back for the next piece.',
    answers: [{ t: 'Only one bolt in each end, and the crane has already let go', ok: true }, { t: 'The beam is upside down' }, { t: 'The connection plate should be welded, not bolted' }],
    action: 'stop-work', why: 'With one bolt the beam can roll about that bolt when somebody steps on it. Two bolts per connection, drawn up wrench tight, is the minimum before the hook comes off a solid web beam.',
    fix: 'Nobody goes on the beam. Bring the hook back or clamp it, fill a second hole at both ends, snug tighten, then let go.', ref: { us: 'OSHA 1926.756(a)(1)', ca: 'Provincial OHS regulation and the erector\'s procedure', spec: 'Erection procedure, sequence 3' } },
  { id: 'steelwing-anchor-nut', title: 'Anchor rod nut and shim missing', kind: 'deficiency', category: 'quality', severity: 3, trade: 'structural-steel', roles: ['qaqc', 'superintendent'], at: [99.17, .1, -6.83], r: .5,
    look: 'Base plate of column K14. Look at each of the four corners, then compare with the column one grid west.',
    answers: [{ t: 'One rod has no nut and the shim pack under that corner is gone', ok: true }, { t: 'The rods stick up too far' }, { t: 'The base plate should sit straight on the concrete' }],
    action: 'hold', why: 'A free standing column is held up by its four anchor rods and the shims under the plate until the frame is tied in. Take one corner away and wind or a bumped load can tip it.',
    fix: 'Guy the column, put the shim pack back, run the nut down with its plate washer, and check the plumb again before any more steel hangs on it.', ref: { us: 'OSHA 1926.755(a): minimum four anchor rods per column', spec: 'S-101 base plate detail' } },
  { id: 'steelwing-plumb', title: 'Column L14 is out of plumb', kind: 'deficiency', category: 'quality', severity: 2, trade: 'structural-steel', roles: ['qaqc', 'field-coordinator', 'scheduler'], at: [99.25, 1.4, 2.05], r: .9,
    look: 'Column L14. A plumb line hangs from an arm near the top. Compare the gap at the bottom with the 150 mm written on the tape.',
    answers: [{ t: 'The column leans: the gap at the string is far more than 150 mm', ok: true }, { t: 'The column is twisted, grid 14 should face north' }, { t: 'The string is too long to give a true reading' }],
    action: 'hold', why: 'The usual limit is 1 in 500, about 20 mm in 10 m. This one is several times that, so the L3 girder will not fit and forcing it locks the error into the frame.',
    fix: 'Slacken the east guy, pull on the west turnbuckle, shim the base and measure again both ways. Plumb first, then final bolting.', ref: { us: 'AISC 303, erection tolerances', ca: 'CSA S16, erection tolerances' } },
  { id: 'steelwing-joist-bundle', title: 'Deck bundle on unbridged joists', kind: 'deficiency', category: 'safety', severity: 3, trade: 'structural-steel', roles: ['hse', 'superintendent', 'qaqc'], at: [76.5, 13.12, 6.4], r: 1.3,
    look: 'Roof, bay L to M. A bundle of roof deck has been landed on the open web joists.',
    answers: [{ t: 'It sits at mid span on joists that have no bridging yet', ok: true }, { t: 'Roof deck should never be landed by crane' }, { t: 'The bundle should be set on edge to save space' }],
    action: 'stop-work', why: 'A joist without bridging is a thin blade: it has almost no strength sideways. Two tonnes at mid span can roll it over and take the bundle, and anyone under it, down to Level 3.',
    fix: 'Clear the area below, take the load back on the hook, install and anchor all bridging, then land bundles within 300 mm of the girder.', ref: { us: 'OSHA 1926.757(e), landing loads on joists', spec: 'Joist supplier erection drawing' } },
  { id: 'steelwing-cable', title: 'Perimeter cable missing', kind: 'hazard', category: 'safety', severity: 3, trade: 'structural-steel', roles: ['hse', 'superintendent'], at: [85.5, 5.15, -16.08], r: 1.25,
    look: 'Level 2, north edge between grids 12 and 13. Follow the perimeter cable from post to post.',
    answers: [{ t: 'Both cables are down between two posts, leaving an open 4.6 m drop', ok: true }, { t: 'The posts are too close together' }, { t: 'The cable should be yellow rope' }],
    action: 'stop-work', why: 'Everyone on this floor reads the cable as the edge. A gap in it is worse than no cable, because people lean and back up without looking.',
    fix: 'Keep people back, restring both lines at 1070 and 535 mm, tighten with the turnbuckle and flag them. Whoever takes a cable down for a pick stays there until it is back up.', ref: { us: 'OSHA 1926.760(a)(2)', ca: 'Provincial OHS regulation, guardrails' } },
  { id: 'steelwing-loose-sheet', title: 'Deck sheet left unsecured', kind: 'deficiency', category: 'safety', severity: 3, trade: 'structural-steel', roles: ['hse', 'superintendent', 'field-coordinator'], at: [86.4, 9.16, -1.12], r: 1,
    look: 'Level 3, the last deck sheet at the leading edge south of line K. Look for the weld marks the other sheets have.',
    answers: [{ t: 'It has been laid but not welded or pinned to the beams', ok: true }, { t: 'The flutes run the wrong way' }, { t: 'The sheet is too long for the bay' }],
    action: 'stop-work', why: 'A loose sheet looks like a floor and works like a trap door. Wind can also lift it: a full sheet in a gust will cut whatever it hits.',
    fix: 'Lay it, align it and tack it down right away, both ends and at each beam. If the wind is too strong to lay it, band it back onto the bundle.', ref: { us: 'OSHA 1926.754(e)(5)', spec: 'Deck installation drawings' } },
  { id: 'steelwing-not-tied-off', title: 'Connector not tied off', kind: 'hazard', category: 'safety', severity: 3, trade: 'structural-steel', roles: ['hse', 'superintendent'], at: [95.4, 10.05, -7], r: .8,
    look: 'The connector standing on the L3 girder on line K, east of the deck edge. Follow his lanyard.',
    answers: [{ t: 'His lanyard is clipped to his own harness, not to the lifeline', ok: true }, { t: 'Connectors are not allowed to stand on beams' }, { t: 'He needs a second hard hat strap' }],
    action: 'stop-work', why: 'He is 9 m up with a lifeline at arm\'s length. A harness that is not hooked to anything only makes the body easier to find.',
    fix: 'Get him to stop, sit and clip on before anything else. Then ask Jo why: usually the lifeline is in the wrong place for the work.', ref: { us: 'OSHA 1926.760(b), connectors', ca: 'Provincial OHS regulation, fall protection' } },
  { id: 'steelwing-tension-marks', title: 'Splice bolts have no tension marks', kind: 'deficiency', category: 'quality', severity: 2, trade: 'structural-steel', roles: ['qaqc'], at: [72.18, 10.2, -7], r: .55,
    look: 'Level 3, column splice K11 beside the stair. Compare the nuts with the splice at L12.',
    answers: [{ t: 'There are no match marks, so nobody can show the bolts were turned past snug', ok: true }, { t: 'There are too many bolts in the plate' }, { t: 'The nuts should be on the inside of the flange' }],
    action: 'hold', why: 'A snug bolt and a fully tensioned bolt look the same. The paint line across nut, bolt end and plate, put on at snug, is the proof of turn. Without it the inspector cannot accept the joint.',
    fix: 'Back the bolts to snug, mark them, turn them the specified amount and have the bolting inspector watch. Do not paint marks on afterwards.', ref: { us: 'RCSC specification, turn-of-nut method', ca: 'CSA S16, turn-of-nut method' } },
  { id: 'steelwing-piece-mark', title: 'Beam erected end for end', kind: 'deficiency', category: 'quality', severity: 2, trade: 'structural-steel', roles: ['qaqc', 'field-coordinator', 'vdc'], at: [92.96, 4.27, -8.3], r: .75,
    look: 'Level 2 infill beam B2-29, first beam east of grid 13, north bay. Compare where the piece mark is with its neighbour B2-30.',
    answers: [{ t: 'The mark is at the south end, so the beam is turned end for end', ok: true }, { t: 'The number should have been B2-92' }, { t: 'Piece marks have to be ground off after erection' }],
    action: 'ncr', why: 'The mark goes at the north or east end on every erection plan here. Turned around, the shop fitted connection plate for the duct shaft header faces west, away from the header it is meant to hold.',
    fix: 'Take it down and turn it while the crane is on this sequence. Tomorrow the deck covers it, and then it is a field weld with an engineer\'s detail.', ref: { spec: 'Erection plan E-202, general notes' } },
  { id: 'steelwing-weld', title: 'Splice weld with backing left and visible defects', kind: 'deficiency', category: 'quality', severity: 2, trade: 'structural-steel', roles: ['qaqc'], at: [80.82, 10.21, 11], r: .5,
    look: 'Level 3, welded column splice M12. The welder has packed up and moved on.',
    answers: [{ t: 'Backing bar and run-off tabs are still on, and there are pinholes and undercut in the weld', ok: true }, { t: 'A column splice may never be welded on site' }, { t: 'The weld should have been painted before it cooled' }],
    action: 'ncr', why: 'The detail for this frame calls for the backing and tabs to come off. What is left makes a notch where a crack can start, and the holes and undercut fail a visual before anyone gets out the ultrasonic set.',
    fix: 'Remove backing and tabs, gouge back to sound metal, reweld to the approved procedure and grind smooth. Visual first, then ultrasonic.', ref: { us: 'AWS D1.1, visual acceptance', ca: 'CSA W59, visual acceptance', spec: 'S-501 moment frame splice' } },
  { id: 'steelwing-exclusion', title: 'Open access under steel erection', kind: 'hazard', category: 'safety', severity: 3, trade: 'structural-steel', roles: ['hse', 'superintendent', 'project-manager'], at: [94.6, .75, 12.45], r: 1.5,
    look: 'The south side of sequence 3 at ground level. Connectors are working overhead.',
    answers: [{ t: 'The barricade is down and people are walking under the connectors', ok: true }, { t: 'The cones are the wrong colour for steel work' }, { t: 'The gravel has not been compacted' }],
    action: 'stop-work', why: 'A dropped bolt from 9 m goes through a hard hat. Beams that are held by two bolts are not a roof.',
    fix: 'Close the line on all four sides, put the sign back up, and give the other trades a marked way around. No one below while steel is moving.', ref: { us: 'OSHA 1926.759(b)', ca: 'Provincial OHS regulation, overhead hazards' } },
  { id: 'steelwing-field-weld', title: 'Field weld on galvanized steel left bare', kind: 'deficiency', category: 'quality', severity: 1, trade: 'structural-steel', roles: ['qaqc', 'field-coordinator'], at: [71.9, 4.72, -10], r: .5,
    look: 'Level 2, west edge. The galvanized support angle for the curtain wall has a field splice every 3 m. Compare them.',
    answers: [{ t: 'This splice weld is bare and rusting, the others have zinc-rich paint', ok: true }, { t: 'Galvanized steel cannot be welded' }, { t: 'The angle should have been one 27 m length' }],
    action: 'punch', why: 'Welding burns the zinc off. This angle ends up in a cold, damp spot behind the curtain wall where nobody will see the rust again.',
    fix: 'Wire brush to bright metal and apply zinc-rich repair paint to the specified thickness before the edge is covered.', ref: { us: 'ASTM A780, repair of galvanized coatings', spec: 'Galvanizing repair, metals section' } },
  { id: 'steelwing-good-splice', title: 'Column splice L12, bolted and marked', kind: 'good', category: 'quality', severity: 1, trade: 'structural-steel', roles: ['qaqc'], at: [81.18, 10.2, 2], r: .55,
    look: 'Level 3, bolted column splice L12. Count the bolts and look at the paint on each nut.',
    answers: [{ t: 'Every hole is filled and every nut shows a full third of a turn from its mark. Good work', ok: true }, { t: 'The marks show the nuts have worked loose' }, { t: 'There should be a weld around the plate as well' }],
    action: 'praise', why: 'The line on the plate shows where the nut was at snug. The line on the nut has moved a third of a turn, so the turn was done and can be checked years from now.',
    fix: 'Nothing to fix. Sign the bolting log, take a photo and tell the crew it was seen.', ref: { us: 'RCSC specification, turn-of-nut method', ca: 'CSA S16, turn-of-nut method' } },
];

// --------------------------------------------------------------------------------------------------------------------------- small tools
// Free quads collected into one geometry: deck sheets, paint that follows the flutes, bundles
class Quads {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  add(a, b, c, d, t = 1, uv = null) {
    const v = this.p.length / 3, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], x = e[1] * f[2] - e[2] * f[1], y = e[2] * f[0] - e[0] * f[2], z = e[0] * f[1] - e[1] * f[0], l = hypot(x, y, z) || 1, L = hypot(...e), W = hypot(...f);
    for (const q of [a, b, c, d]) { this.p.push(q[0], q[1], q[2]); this.n.push(x / l, y / l, z / l); const s = Array.isArray(t) ? t : [t, t, t]; this.c.push(s[0], s[1], s[2]); } this.u.push(...(uv || [a[0], 0, a[0] + L, 0, a[0] + L, W, a[0], W])); this.i.push(v, v + 1, v + 2, v, v + 2, v + 3); return this;
  }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
// Composite deck profile. Flutes run east-west, 300 mm apart, and line up over the whole wing because every bay starts on a grid line.
const FL = .3, PROF = [[0, DK], [.118, DK], [.158, 0], [.262, 0]], VALLEY = .21;
const profile = (z) => { const t = (((z - GZ[0]) % FL) + FL) % FL; return t <= .118 ? DK : t < .158 ? DK * (1 - (t - .118) / .04) : t <= .262 ? 0 : DK * (t - .262) / .038; };
const breaks = (z0, z1) => { const out = [z0]; for (let f = floor((z0 - GZ[0]) / FL); f <= (z1 - GZ[0]) / FL; f++) for (const [d] of PROF) { const z = GZ[0] + f * FL + d; if (z > z0 + .002 && z < z1 - .002) out.push(z); } out.push(z1); return out; };
function flute(q, x0, x1, z, y, t, both = true) {
  const P = [...PROF, [FL, DK]].map(([d, h]) => [z + d, y + h]);
  for (let i = 0; i < 4; i++) { const [za, ya] = P[i], [zb, yb] = P[i + 1], s = t * [1, .86, .74, .9][i]; q.add([x0, yb, zb], [x1, yb, zb], [x1, ya, za], [x0, ya, za], s); if (both) { const e = .004; q.add([x0, ya - e, za], [x1, ya - e, za], [x1, yb - e, zb], [x0, yb - e, zb], t * .62); } }
}
let K = null, R = null, SIM = null;                  // the kit, random stream and sim of the build in progress
const tint = (hex, amt = .12) => { const c = new THREE.Color(hex).multiplyScalar(1 - amt + R() * amt); return '#' + c.getHexString(); };
const mill = () => MILL[floor(R() * MILL.length)];
const hexGeo = (() => { let g; return () => { if (g) return g; const p = [], n = [], u = [], ix = []; for (let i = 0; i < 6; i++) { const a = i * PI / 3, b = a + PI / 3, m = a + PI / 6, v = p.length / 3; for (const [t, y] of [[a, 0], [b, 0], [b, 1], [a, 1]]) { p.push(cos(t), y, -sin(t)); n.push(cos(m), 0, -sin(m)); u.push(t, y); } ix.push(v, v + 1, v + 2, v, v + 2, v + 3); } const v = p.length / 3; for (let i = 0; i < 6; i++) { p.push(cos(i * PI / 3), 1, -sin(i * PI / 3)); n.push(0, 1, 0); u.push(cos(i), sin(i)); } for (let i = 1; i < 5; i++) ix.push(v, v + i, v + i + 1); g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; }; })();
const AIM = { '+x': { rz: -HP }, '-x': { rz: HP }, '+z': { rx: HP }, '-z': { rx: -HP }, '+y': {}, '-y': { rx: PI } };
const VEC = { '+x': [1, 0, 0], '-x': [-1, 0, 0], '+z': [0, 0, 1], '-z': [0, 0, -1], '+y': [0, 1, 0], '-y': [0, -1, 0] };
const hex = (x, y, z, r, h, dir, color = '#6b6c6e') => K.geo('steelGrey', hexGeo(), x, y, z, { ...AIM[dir], scale: [r, h, r], color, cast: false });
// A bolt through a plate: nut on side `dir`, head on the other side, `grip` metres between the two faces
function bolt(x, y, z, dir, grip = .025, color) { const v = VEC[dir], g = grip / 2; hex(x + v[0] * g, y + v[1] * g, z + v[2] * g, .023, .026, dir, color); hex(x - v[0] * g, y - v[1] * g, z - v[2] * g, .023, .016, dir[0] === '+' ? '-' + dir[1] : '+' + dir[1], color); }
// An empty hole you can see from a few metres: dark disc just proud of the plate on both sides
function hole(x, y, z, dir, grip = .025) { const v = VEC[dir], g = grip / 2 + .001; for (const s of [1, -1]) hex(x + v[0] * g * s, y + v[1] * g * s, z + v[2] * g * s, .017, .0008, s > 0 ? dir : dir[0] === '+' ? '-' + dir[1] : '+' + dir[1], '#0c0c0d'); }
const sign = (t, x, y, z, w, h, ry = 0, o = {}) => K.sign({ bg: 'none', ...(typeof t === 'string' ? { text: t } : t) }, x, y, z, w, h, { ry, ...o });
const mark = (text, x, y, z, ry, w = .62, h = .15, o = {}) => sign({ text, fg: o.fg || '#f7f5ee', px: 190, weight: 700 }, x, y, z, w, h, ry, o); // piece mark in paint stick

// Text or lines sprayed on the deck: follows ridges and valleys. look: the direction the reader faces ('n','s','e','w')
function deckText(t, xc, zc, w, h, fl, look = 'e') {
  const S = SIM.signs.text({ bg: 'none', px: 130, ...t }, w, h), [u0, v0, u1, v1] = S.uv, along = look === 'e' || look === 'w', zs = along ? w : h, xs = along ? h : w, z0 = zc - zs / 2, z1 = zc + zs / 2, x0 = xc - xs / 2, x1 = xc + xs / 2, q = new Quads(), B = breaks(z0, z1);
  const uv = (x, z) => { const fx = (x - x0) / (x1 - x0), fz = (z - z0) / (z1 - z0); const [a, b] = look === 'e' ? [fz, fx] : look === 'w' ? [1 - fz, 1 - fx] : look === 'n' ? [fx, 1 - fz] : [1 - fx, fz]; return [u0 + (u1 - u0) * a, v1 + (v0 - v1) * b]; };
  for (let i = 0; i < B.length - 1; i++) { const a = B[i], b = B[i + 1], ya = fl - DK + profile(a) + .004, yb = fl - DK + profile(b) + .004; q.add([x0, yb, b], [x1, yb, b], [x1, ya, a], [x0, ya, a], 1, [...uv(x0, b), ...uv(x1, b), ...uv(x1, a), ...uv(x0, a)]); }
  K.geo(S.mat.name, q.geometry(), 0, 0, 0, { rawUV: true, cast: false });
}
function deckLine(x0, z0, x1, z1, fl, color, w = .035) {
  const q = new Quads(), c = new THREE.Color(color), t = [c.r, c.g, c.b], h = w / 2, B = abs(z1 - z0) > w ? breaks(min(z0, z1), max(z0, z1)) : breaks(z0 - h, z0 + h), xa = abs(z1 - z0) > w ? x0 - h : min(x0, x1), xb = abs(z1 - z0) > w ? x0 + h : max(x0, x1);
  for (let i = 0; i < B.length - 1; i++) { const a = B[i], b = B[i + 1], ya = fl - DK + profile(a) + .003, yb = fl - DK + profile(b) + .003; q.add([xa, yb, b], [xb, yb, b], [xb, ya, a], [xa, ya, a], t); } K.geo('paint', q.geometry(), 0, 0, 0, { cast: false });
}
const line = (x0, z0, x1, z1, color, w = .05) => K.boxMM('paint', min(x0, x1) - (x0 === x1 ? w / 2 : 0), PAD, min(z0, z1) - (z0 === z1 ? w / 2 : 0), max(x0, x1) + (x0 === x1 ? w / 2 : 0), PAD + .006, max(z0, z1) + (z0 === z1 ? w / 2 : 0), { color, skip: '-y' }); // marking paint on the gravel
const rope = (pts, r, o = {}) => K.tube(o.mat || 'galv', pts, r, { seg: o.seg || 4, arc: 1, bend: .02, ...o });
const sag = (a, b, drop, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - drop * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; });
const flag = (x, y, z, ry, color = ORG) => { const a = .1 + R() * .06, d = R() * .05; K.at(x, y, z, ry, () => K.quad('plastic', [0, -a - d, .012], [.035, -a, -.01 + d], [.035, 0, 0], [0, 0, 0], { color, cast: false })); K.at(x, y, z, ry + PI, () => K.quad('plastic', [-.035, -a, -.01 + d], [0, -a - d, .012], [0, 0, 0], [-.035, 0, 0], { color, cast: false })); };

// --------------------------------------------------------------------------------------------------------------------------- the frame
// Wide flange beam along x (or z). c0, c1: how far the top flange is coped back at each end
function beam(axis, a, b, at, tos, s, o = {}) {
  const color = o.color || mill(), mat = o.mat || 'steelGrey', k = K, put = (u0, u1, y0, y1, w, skip) => axis === 'x' ? k.boxMM(mat, u0, y0, at - w / 2, u1, y1, at + w / 2, { color, uv0: 1, skip }) : k.boxMM(mat, at - w / 2, y0, u0, at + w / 2, y1, u1, { color, uv0: 1, skip });
  put(a + (o.c0 || 0), b - (o.c1 || 0), tos - s.tf, tos, s.b); put(a, b, tos - s.d, tos - s.d + s.tf, s.b); put(a, b, tos - s.d + s.tf, tos - s.tf, s.tw, '+y-y');
  if (o.solid !== false) { const c = (a + b) / 2, L = b - a; if (axis === 'x') k.collider(c, tos - s.d, at, L, s.d, s.b, { surface: 'metal' }); else k.collider(at, tos - s.d, c, s.b, s.d, L, { surface: 'metal' }); }
}
// Shear tab with bolts. axis: beam direction, u = face it is welded to, dir = +1/-1 the way the beam runs from there
function tab(axis, u, dir, at, tos, s, o = {}) {
  const n = o.n || (s === G ? 5 : 4), len = o.len || .115, ph = n * .075 + .03, top = tos - s.tf - .075, side = o.side || 1, off = side * (s.tw / 2 + .006), y0 = top - ph, bx = u + dir * (len - .045), have = o.have ?? n;
  const u0 = min(u, u + dir * len), u1 = max(u, u + dir * len); if (axis === 'x') K.boxMM('steelGrey', u0, y0, at + off - .006, u1, top, at + off + .006, { color: '#8f8a86', uv0: 1 }); else K.boxMM('steelGrey', at + off - .006, y0, u0, at + off + .006, top, u1, { color: '#8f8a86', uv0: 1 });
  const d = (side > 0 ? '+' : '-') + (axis === 'x' ? 'z' : 'x'), m = at + side * (s.tw / 2 + .012) / 2 - side * s.tw / 4 + side * .0025;
  for (let i = 0; i < n; i++) { const y = top - .05 - i * .075, on = o.only ? o.only.includes(i) : i < have; if (axis === 'x') on ? bolt(bx, y, m, d, .026) : hole(bx, y, m, d, .026); else on ? bolt(m, y, bx, d, .026) : hole(m, y, bx, d, .026); }
}
function girder(i, iz, tos, o = {}) {
  const x0 = GX[i] + C / 2 + .013, x1 = GX[i + 1] - C / 2 - .013, z = GZ[iz]; beam('x', x0, x1, z, tos, G, o);
  tab('x', x0 - .013, 1, z, tos, G, { have: o.b0, len: .125 }); tab('x', x1 + .013, -1, z, tos, G, { have: o.b1, len: .125 });
  if (o.moment) for (const [u, d] of [[x0, 1], [x1, -1]]) for (const y of [tos - G.tf, tos - G.d]) { K.box('steelGrey', u - d * .005, y - .002, z, .024, G.tf + .008, G.b, { color: '#6d6a68', cast: false }); K.box('steelGrey', u + d * .012, y - .012, z, .03, .01, G.b + .06, { color: '#8d8a87', cast: false }); K.box('dark', u + d * .05, y === tos - G.tf ? y - .03 : y + G.tf, z, .05, .03, G.tw + .003, { cast: false }); }
  if (o.mk) mark(o.mk, x1 - 1.0, tos - .3, z + G.tw / 2 + .003, 0); if (o.mk) mark(o.mk, x1 - 1.0, tos - .3, z - G.tw / 2 - .003, PI);
}
// Beam between columns along a number line: runs to an extended tab welded to the column web
function tie(ix, j, tos, o = {}) {
  const z0 = GZ[j] + C / 2 + .03, z1 = GZ[j + 1] - C / 2 - .03, x = GX[ix]; beam('z', z0, z1, x, tos, I, o); tab('z', GZ[j] + .01, 1, x, tos, I, { len: C / 2 + .12, have: o.b0, side: o.side }); tab('z', GZ[j + 1] - .01, -1, x, tos, I, { len: C / 2 + .12, have: o.b1, side: o.side }); if (o.mk) mark(o.mk, x - I.tw / 2 - .003, tos - .24, z0 + 1.1, -HP);
}
// Infill beam between girders: coped at the top so its flange can meet the girder flange
function infill(x, j, tos, o = {}) {
  const z0 = GZ[j] + G.tw / 2 + .012, z1 = GZ[j + 1] - G.tw / 2 - .012; beam('z', z0, z1, x, tos, I, { ...o, c0: G.b / 2, c1: G.b / 2 }); const t = { len: G.b / 2 + .05, side: o.side || -1 };
  tab('z', z0 - .012, 1, x, tos, I, { ...t, have: o.b0, only: o.only0 }); tab('z', z1 + .012, -1, x, tos, I, { ...t, have: o.b1, only: o.only1 }); if (o.mk) { if (o.wrongEnd) mark(o.mk, x - I.tw / 2 - .003, tos - .24, z1 - 1.3, -HP); else mark(o.mk, x - I.tw / 2 - .003, tos - .24, z0 + 1.3, -HP); }
}
const upright = (x0, y0, z0, x1, y1, z1, color, o = {}) => K.ibeam('steelGrey', [x0, y0, z0], [x1, y1, z1], .305, C, { ref: [1, 0, 0], tf: .02, tw: .014, color, ...o });

function frame() {
  const k = K; k.bucket = 'shell';
  // columns. L14 leans: 170 mm over its height, well past 1 in 500
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    if (i === 3 && j === 3) continue; const x = GX[i], z = GZ[j], lean = i === 3 && j === 2, dx = lean ? .17 : 0, dz = lean ? .05 : 0, c = mill();
    upright(x, .058, z, x + dx, SPL - .004, z + dz, c); k.collider(x + dx / 2, PAD, z + dz / 2, C, SPL - PAD, C, { rz: -Math.atan2(dx, SPL), surface: 'metal' });
    if (i < 2) { upright(x, SPL + .004, z, x, TR + .02, z, mill()); k.collider(x, SPL, z, C, TR - SPL, C, { surface: 'metal' }); }
    for (const t of i < 3 ? [T2, T3] : []) for (const y of [t - .02, t - G.d + .005]) for (const s of [-1, 1]) k.box('steelGrey', x, y, z + s * .08, C - .04, .014, .14, { color: '#8b8580', cast: false }); // continuity plates
  }
  // Level 2: complete to line 13. East of it everything but the south bay and one infill
  let n = 1; const id = (l) => `B${l}-${String(n++).padStart(2, '0')}`;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { if (i === 2 && j === 3) continue; const c = i === 2; girder(i, j, T2, { mk: `G2-${String(i + 1 + j * 3).padStart(2, '0')}`, moment: !c && (j === 0 || j === 3), b0: c ? 3 : 5, b1: c ? 2 : 5 }); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { if (i === 3 && j === 2) continue; tie(i, j, T2, { mk: id(2), b0: i === 3 ? 2 : 4, b1: i === 3 ? 2 : 4, side: i === 0 ? 1 : -1 }); }
  for (let i = 0; i < 2; i++) for (const d of [3, 6]) for (let j = 0; j < 3; j++) infill(GX[i] + d, j, T2, { mk: id(2) });
  infill(93, 0, T2, { mk: 'B2-29', wrongEnd: true, b0: 2, b1: 2 }); infill(96, 0, T2, { mk: 'B2-30', b0: 2, b1: 2 }); infill(93, 1, T2, { mk: 'B2-31', only0: [1], only1: [2] });
  // Level 3
  n = 1; for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { if (i === 2 && j > 1) continue; const c = i === 2; girder(i, j, T3, { mk: `G3-${String(i + 1 + j * 3).padStart(2, '0')}`, moment: i === 0 && (j === 0 || j === 3), b0: c ? 3 : 5, b1: c ? 2 : 5 }); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { if (i === 3 && j > 0) continue; tie(i, j, T3, { mk: id(3), b0: i > 1 ? 2 : 4, b1: i > 1 ? 2 : 4, side: i === 0 ? 1 : -1 }); }
  for (let i = 0; i < 2; i++) for (const d of [3, 6]) for (let j = 0; j < 3; j++) infill(GX[i] + d, j, T3, { mk: id(3), b0: i ? 2 : 4, b1: i ? 2 : 4 });
  infill(93, 0, T3, { mk: 'B3-25', b0: 2, b1: 2 }); infill(96, 0, T3, { mk: 'B3-26', b0: 2, b1: 2 });
  // the two shop plates for the duct shaft header face each other only if both beams are the right way round
  for (const [x, s] of [[93, -1], [96, -1]]) { k.box('steelGrey', x + s * .075, T2 - .4, -11.5, .13, .3, .012, { color: '#8f8a86' }); for (const y of [.33, .25, .17]) hole(x + s * .1, T2 - y, -11.5, '+z', .013); }
  // Roof over sequence 1 only
  for (let j = 0; j < 4; j++) { const x0 = GX[0] + C / 2 + .013, x1 = GX[1] - C / 2 - .013; beam('x', x0, x1, GZ[j], TR, I); tab('x', x0 - .013, 1, GZ[j], TR, I); tab('x', x1 + .013, -1, GZ[j], TR, I); }
  for (const i of [0, 1]) for (let j = 0; j < 3; j++) tie(i, j, TR, { side: i ? -1 : 1 });
  joists(); decks(); k.bucket = 'detail';
}
// Open web steel joists. The middle one of the south bay has rolled under the bundle
function joists() {
  const k = K, D = .5, top = 12.98; for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) {
    const x = GX[0] + 1.5 + i * 1.5, z0 = GZ[j], z1 = GZ[j + 1], south = j === 2, roll = south ? [0, -.05, .13, .09, 0][i] : 0, bow = south ? [.0, .02, .05, .03, 0][i] : 0, c = tint(PRIMER, .1); const at = (z, y) => { const t = (z - z0) / 9, s = sin(PI * t); return [x + roll * s * (top - y) / D, y - bow * s, z]; };
    const N = south ? 6 : 1; for (let q = 0; q < N; q++) { const a = z0 + 9 * q / N, b = z0 + 9 * (q + 1) / N, a2 = max(a, z0 + .45), b2 = min(b, z1 - .45); for (const s of [-1, 1]) { const p = (z, y) => { const v = at(z, y); v[0] += s * .022; return v; }; k.bar('steelRed', p(a, top - .018), p(b, top - .018), .036, .036, { color: c, skip: '-y' }); k.bar('steelRed', p(a2, top - D + .018), p(b2, top - D + .018), .036, .036, { color: c }); } }
    const P = 14, w = (9 - .5) / P; for (let q = 0; q < P; q++) { const a = z0 + .25 + q * w; k.pipe('steelRed', at(a, q % 2 ? top - D + .02 : top - .02), at(a + w, q % 2 ? top - .02 : top - D + .02), .009, { seg: 4, color: c, cast: false }); }
    for (const z of [z0, z1]) k.box('steelRed', x, TR, z + (z === z0 ? .08 : -.08), .12, .062, .13, { color: c });
    k.collider(x, top - .12, (z0 + z1) / 2, .09, .12, 8.9, { surface: 'metal' });
  }
  // bridging: two rows of angle top and bottom, bolted off to the frame, north and middle bays only
  for (const j of [0, 1]) for (const z of [GZ[j] + 3, GZ[j] + 6]) { for (const y of [top - .045, top - D + .045]) k.box('steelRed', 76.5, y, z, 8.9, .03, .03, { color: '#b9a49c', cast: false }); for (let i = 0; i < 4; i += 3) { const x = GX[0] + 1.5 + i * 1.5; k.bar('steelRed', [x, top - .05, z + .04], [x + 1.5, top - D + .05, z + .04], .03, .03, { color: '#b9a49c', cast: false }); k.bar('steelRed', [x, top - D + .05, z + .06], [x + 1.5, top - .05, z + .06], .03, .03, { color: '#b9a49c', cast: false }); } }
}
function deckBay(q, x0, x1, z0, n, tos) { for (let i = 0; i < n; i++) { const s = floor(i / 3), t = .93 + ((s * 37 + round(x0) * 13 + round(tos)) % 7) * .011; flute(q, x0, x1, z0 + i * FL, tos, t); } }
function decks() {
  const k = K, q = new Quads(), solid = (x0, x1, z0, z1, tos) => k.collider((x0 + x1) / 2, tos, (z0 + z1) / 2, x1 - x0, DK, z1 - z0, { surface: 'metal' }); const E = .15;
  for (const j of [0, 1, 2]) { deckBay(q, GX[0] - E, GX[1], GZ[j], 30, T2); deckBay(q, GX[1], GX[2] + E, GZ[j], 30, T2); deckBay(q, GX[0] - E, GX[1], GZ[j], 30, T3); } deckBay(q, GX[1], GX[2] + E, GZ[0], 30, T3); deckBay(q, GX[1], GX[2] + .02, GZ[1], 18, T3);
  solid(GX[0] - E, GX[2] + E, GZ[0] - E, GZ[3] + E, T2); solid(GX[0] - E, GX[1] + .1, GZ[0] - E, GZ[3] + E, T3); solid(GX[1] + .1, GX[2] + E, GZ[0] - E, -1.6, T3);
  k.geo('galv', q.geometry(), 0, 0, 0, { cast: true });
  // roof deck: 38 mm, middle bay, left open at the ladder. Texture carries the flutes here
  const roof = (x0, z0, x1, z1) => { k.box('deck', (x0 + x1) / 2, 12.982, (z0 + z1) / 2, z1 - z0, RF - 12.982, x1 - x0, { ry: HP, cast: true, uv0: 1 }); k.collider((x0 + x1) / 2, 12.98, (z0 + z1) / 2, x1 - x0, .04, z1 - z0, { surface: 'metal' }); }; roof(72 - .1, -5.4, 81.1, 2.05); roof(76.6, -7.05, 81.1, -5.4);
  // pour stop: bent plate, 150 mm overhang
  const stop = (x0, z0, x1, z1, tos) => { const X = x0 === x1, s = X ? (x0 < 76 ? -1 : 1) : (z0 < 0 ? -1 : 1); if (X) { k.boxMM('galv', x0 - .002, tos, z0, x0 + .002, tos + .145, z1, { color: '#c9cdd0' }); k.boxMM('galv', min(x0, x0 - s * .2), tos - .001, z0, max(x0, x0 - s * .2), tos + .003, z1, { color: '#c9cdd0' }); } else { k.boxMM('galv', x0, tos, z0 - .002, x1, tos + .145, z0 + .002, { color: '#c9cdd0' }); k.boxMM('galv', x0, tos - .001, min(z0, z0 - s * .2), x1, tos + .003, max(z0, z0 - s * .2), { color: '#c9cdd0' }); } };
  const w = 72 - E, e = 90 + E, N = -16 - E, S = 11 + E; for (const t of [T2, T3]) { stop(w, N, w, S, t); stop(w, N, e, N, t); } stop(w, S, e, S, T2); stop(e, N, e, S, T2); stop(w, S, 81, S, T3); stop(e, N, e, -7, T3);
}
// Perimeter cable from a to b ([x, z]) on posts clamped to the edge. gap: [t0, t1] metres along the line where the cable is down
function cable(a, b, fl, o = {}) {
  const k = K, L = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, ry = Math.atan2(-dz, dx), at = (t, y) => [a[0] + dx * t, y, a[1] + dz * t], posts = o.posts || Array.from({ length: max(1, round(L / 3)) + 1 }, (_, i) => i * L / max(1, round(L / 3)));
  for (const t of posts) { const p = at(t, 0); if (GX.some((x) => abs(x - p[0]) < .3) && GZ.some((z) => abs(z - p[2]) < .3) && fl < 12) continue; k.box('galv', p[0], fl - .06, p[2], .05, 1.2, .05, { ry }); k.box('galv', p[0], fl - .075, p[2], .16, .03, .14, { ry }); }
  const runs = o.gap ? [[0, o.gap[0]], [o.gap[1], L]] : [[0, L]]; k.bucket = 'shell';
  for (const [u, v] of runs) { if (v - u < .2) continue; for (const y of [1.07, .535]) { const n = max(1, round((v - u) / 3)); for (let i = 0; i < n; i++) k.pipe('galv', at(u + (v - u) * i / n, fl + y - (i ? .012 : 0)), at(u + (v - u) * (i + 1) / n, fl + y - (i < n - 1 ? .012 : 0)), .0065, { seg: 4, color: '#dfe3e6' }); } }
  k.bucket = 'detail'; for (const [u, v] of runs) { if (v - u < .2) continue; for (let t = u + 1 + R() * .5; t < v - .3; t += 1.7 + R() * .8) { const p = at(t, fl + 1.06); flag(...p, ry + (R() - .5) * .5, R() < .8 ? ORG : YEL); } const m = (u + v) / 2; k.collider(...at(m, fl), v - u, 1.12, .07, { ry }); }
}
// ------------------------------------------------------------------------------------------------------------------------- column splices
const WELD = (bad) => ({ key: 'sw-weld-' + (bad ? 'bad' : 'good'), px: 640, custom(g, w, h) {
  const r = SIM.rng('weld' + bad); g.fillStyle = '#6f6863'; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${bad ? '120,62,30' : '60,58,56'},${r() * .22})`; g.fillRect(r() * w, r() * h, 2 + r() * 16, 1 + r() * 3); }
  const y0 = h * .34, y1 = h * .66; const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, 'rgba(40,50,80,0)'); grd.addColorStop(.3, 'rgba(46,52,84,.75)'); grd.addColorStop(.5, 'rgba(120,90,50,.8)'); grd.addColorStop(.7, 'rgba(46,52,84,.75)'); grd.addColorStop(1, 'rgba(40,50,80,0)'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.fillStyle = bad ? '#8a8580' : '#a9a7a3'; g.beginPath(); g.moveTo(0, y0); for (let x = 0; x <= w; x += 6) g.lineTo(x, y0 + (bad ? sin(x * .09) * h * .05 + (r() - .5) * h * .05 : sin(x * .4) * h * .008)); for (let x = w; x >= 0; x -= 6) g.lineTo(x, y1 + (bad ? cos(x * .07) * h * .06 + (r() - .5) * h * .05 : sin(x * .4) * h * .008)); g.closePath(); g.fill();
  g.lineWidth = 1.2; for (let x = -10; x < w; x += bad ? 7 + r() * 9 : 5) { g.strokeStyle = r() < .5 ? 'rgba(40,38,36,.65)' : 'rgba(235,232,226,.5)'; g.beginPath(); g.arc(x - h * .1, (y0 + y1) / 2, h * .2, -1, 1); g.stroke(); }
  if (bad) { g.strokeStyle = '#15110f'; g.lineWidth = 4; for (const [a, b] of [[.12, .34], [.52, .78]]) { g.beginPath(); for (let x = a * w; x < b * w; x += 5) g.lineTo(x, y0 - 1 + sin(x * .09) * h * .05 + r() * 2); g.stroke(); } g.fillStyle = '#0b0a09'; for (const [cx, n] of [[.3, 7], [.63, 11], [.86, 4]]) for (let i = 0; i < n; i++) { g.beginPath(); g.arc((cx + (r() - .5) * .1) * w, h * (.42 + r() * .16), 2 + r() * 3, 0, 7); g.fill(); } g.fillStyle = 'rgba(60,40,26,.85)'; for (let i = 0; i < 7; i++) g.fillRect(r() * w, y0 + r() * h * .3, 8 + r() * 20, 3 + r() * 5); for (let i = 0; i < 40; i++) { g.fillStyle = r() < .5 ? '#b9b4ad' : '#3a342f'; g.beginPath(); g.arc(r() * w, r() < .5 ? r() * y0 : y1 + r() * (h - y1), 1 + r() * 2.4, 0, 7); g.fill(); } }
} });
// kind: 'marked' | 'plain' | 'snug' (half done, crew on it) | 'open' (waiting for the next tier)
function boltedSplice(i, j, kind) {
  const k = K, x = GX[i], z = GZ[j], open = kind === 'open', h = .3;
  for (const s of [-1, 1]) { const fx = x + s * (C / 2 + .011); k.box('steelGrey', fx, SPL - h, z, .02, h * 2, .28, { color: '#98918b', uv0: 1 });
    for (const dz of [-.08, .08]) for (const y of [-.24, -.16, -.08, .08, .16, .24]) { const d = s > 0 ? '+x' : '-x', px = fx + s * .01, by = SPL + y, bz = z + dz; if (open && y > 0) { hex(px, by, bz, .017, .0008, d, '#0c0c0d'); continue; } const done = kind === 'marked' || (kind === 'snug' && y < 0);
      k.cyl('steelGrey', px, by, bz, .03, .004, { seg: 10, ...AIM[d], color: '#84807c', cast: false }); k.push(px + s * .004, by, bz, 0, 0, 0); const a0 = done ? PI * 2 / 3 : 0; k.geo('steelGrey', hexGeo(), 0, 0, 0, { ry: 0, ...AIM[d], scale: [.024, .024, .024], color: '#55565a', cast: false }); k.cyl('steelGrey', s * .024, 0, 0, .0125, .01, { seg: 8, ...AIM[d], color: '#7b7c80', cast: false });
      if (kind === 'marked' || kind === 'snug') { k.box('paint', -s * .0025, .028, 0, .002, .032, .008, { color: YEL, cast: false }); k.push(0, 0, 0, 0, a0); k.box('paint', s * .0252, .011, 0, .002, .016, .008, { color: YEL, cast: false }); k.box('paint', s * .035, .0, 0, .002, .012, .007, { color: YEL, cast: false }); k.pop(); } k.pop(); } }
  for (const s of [-1, 1]) { k.box('steelGrey', x, SPL - .2, z + s * .014, .2, .4, .012, { color: '#98918b' }); for (const y of [-.12, .12]) for (const dx of [-.05, .05]) { if (open && y > 0) hole(x + dx, SPL + y, z + s * .014, '+z', .013); else hex(x + dx, SPL + y, z + s * .02, .021, .02, s > 0 ? '+z' : '-z', '#5a5b5f'); } }
}
function weldedSplice(i, j, kind) {
  const k = K, x = GX[i], z = GZ[j], bad = kind === 'bad';
  for (const s of [-1, 1]) { const f = x + s * (C / 2 + .003); k.box('steelGrey', x + s * (C / 2 - .008), SPL - .011, z, .026, .022, .305, { color: bad ? '#7a746e' : '#a3a09b' }); sign(WELD(bad), f + s * .003, SPL, z, .3, .1, s * HP);
    if (bad) { for (const e of [-1, 1]) { k.box('steelGrey', x + s * (C / 2 - .004), SPL - .03, z + e * .185, .032, .046, .062, { color: '#8a6a55', rx: e * .06 }); k.box('rust', x + s * (C / 2 - .004), SPL + .012, z + e * .19, .02, .01, .03, { cast: false }); } k.box('steelGrey', x + s * (C / 2 - .032), SPL - .022, z, .012, .044, .44, { color: '#a2714f' }); } }
  // erection lugs on the web: cut off once the weld is accepted
  if (kind !== 'good') for (const s of [-1, 1]) for (const dx of [-.055, .055]) { k.box('steelGrey', x + dx, SPL - .17, z + s * .075, .012, .34, .1, { color: '#8f8883' }); for (const y of [-.1, .1]) hex(x + dx + .006, SPL + y, z + s * .085, .02, .02, '+x', '#5a5b5f'); }
  else for (const s of [-1, 1]) for (const dx of [-.055, .055]) k.box('dark', x + dx, SPL - .17, z + s * .009, .016, .34, .003, { color: '#8a8480', cast: false });
}
// --------------------------------------------------------------------------------------------------------------------- column bases, guys
function bases() {
  const k = K; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = GX[i], z = GZ[j], done = i < 3, bare = i === 3 && j === 3, bad = i === 3 && j === 1; k.box('concrete', x, -.7, z, .9, .68, .9, { solid: true, color: tint('#f2efe8', .08) }); k.box('concreteRaw', x, -.021, z, .9, .002, .9, { cast: false });
    if (!bare) k.box('steelGrey', x, .02, z, .52, .038, .52, { color: '#8f867f' }); if (done) k.box('concrete', x, -.02, z, .6, .044, .6, { color: '#cfccc4' });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const X = x + a * .2, Z = z + b * .2, miss = bad && a > 0 && b > 0; k.pipe('galv', [X, -.02, Z], [X, bare ? .24 : .165, Z], .0135, { seg: 8, color: '#b0b3b5' }); if (bare) { hex(X, .015, Z, .028, .026, '+y', '#77797c'); k.cyl('plastic', X, .2, Z, .022, .06, { seg: 8, color: ORG }); continue; } if (miss) continue; k.box('steelGrey', X, .058, Z, .08, .01, .08, { color: '#7f7a75', cast: false }); hex(X, .068, Z, .027, .028, '+y', '#66686b'); if (!done) for (let q = 0; q < 3; q++) k.box('steelGrey', x + a * .13, -.02 + q * .0135, z + b * .13, .11, .012, .08, { ry: (R() - .5) * .3, color: ['#b3aea8', '#94908b', '#a39d97'][q], cast: false }); }
    if (bad) { hex(x + .34, -.018, z + .3, .027, .028, '+y', '#66686b'); for (let q = 0; q < 2; q++) k.box('steelGrey', x + .36, -.02 + q * .013, z + .08, .11, .012, .08, { ry: .6 + q, color: '#a39d97', cast: false }); k.box('steelGrey', x + .37, -.02, z + .39, .08, .01, .08, { ry: .3, color: '#8a857f', cast: false }); }
    if (!bare) for (const [ry, dx, dz] of [[HP, C / 2 + .003, 0], [-HP, -C / 2 - .003, 0]]) sign({ text: NZ[j] + NX[i], fg: '#ffffff', px: 200 }, x + dx, 1.75, z + dz, .3, .16, ry);
  }
  // template still on the last pier, with the survey written on it
  k.box('ply', 99, .05, 11, .56, .019, .56, {}); sign({ text: 'M14  +3E  -2N\nEL OK  5 OCT  BL', fg: '#15181a', px: 420 }, 99, .071, 11, .4, .2, 0, { rx: -HP });
  for (let i = 0; i < 4; i++) for (const z of [GZ[0], GZ[3]]) if (i < 3) k.boxMM('concrete', GX[i] + .45, -.6, z - .17, GX[i + 1] - .45, -.05, z + .17, { solid: true, color: '#e6e2da' }); for (let j = 0; j < 3; j++) for (const x of [GX[0], GX[3]]) k.boxMM('concrete', x - .17, -.6, GZ[j] + .45, x + .17, -.05, GZ[j + 1] - .45, { solid: true, color: '#e6e2da' });
}
// Guy wire with a turnbuckle near the low end
function guy(lo, hi, o = {}) {
  const k = K, a = new THREE.Vector3(...lo), d = new THREE.Vector3(...hi).sub(a), L = d.length(); d.normalize(); const at = (t) => a.clone().addScaledVector(d, t).toArray(), t0 = o.at || 1.1, open = o.open || .28;
  k.pipe('galv', at(0), at(t0), .0065, { seg: 5 }); if (o.slack) rope(sag(at(t0 + open + .3), hi, o.slack, 8), .0065); else k.pipe('galv', at(t0 + open + .3), hi, .0065, { seg: 5 });
  k.pipe('galv', at(t0), at(t0 + .15), .01, { seg: 6 }); k.pipe('galv', at(t0 + open + .15), at(t0 + open + .3), .01, { seg: 6 }); const n = new THREE.Vector3(-d.z, 0, d.x).normalize().multiplyScalar(.022); for (const s of [-1, 1]) { const p = at(t0 + .12), q = at(t0 + open + .18); k.pipe('galv', [p[0] + n.x * s, p[1], p[2] + n.z * s], [q[0] + n.x * s, q[1], q[2] + n.z * s], .009, { seg: 6, color: '#a9adb0' }); } for (const t of [t0 + .12, t0 + open + .18]) { const p = at(t); k.pipe('galv', at(t - .02), at(t + .02), .03, { seg: 6, caps: true, color: '#a9adb0' }); void p; }
  for (const t of [t0 - .25, t0 + open + .5]) for (let q = 0; q < 3; q++) k.pipe('steelGrey', at(t + q * .06), at(t + q * .06 + .02), .015, { seg: 5, caps: true, color: '#77797c' }); for (let t = 2.1; t < min(L, 5); t += .9) { const p = at(t); if (p[1] < 2.6) flag(p[0], p[1], p[2], Math.atan2(-d.z, d.x)); }
  if (o.anchor) { k.box('concrete', lo[0], GRADE - .3, lo[2], .8, .62, .8, { solid: true, color: '#ddd8ce' }); k.box('steelGrey', lo[0], GRADE + .32, lo[2], .12, .06, .03, { color: '#8f8a86' }); }
}
function guys() {
  const lug = (x, y, z) => K.box('steelGrey', x, y - .05, z, .1, .1, .014, { color: '#8f8a86' });
  // plumbing cables, sequence 2: an X on line L and one on line 13
  guy([81.3, .16, 2.18], [89.75, 4.02, 2.18]); guy([89.7, .16, 2.27], [81.25, 4.02, 2.27], { at: 1.3, open: .22 }); guy([89.82, .16, -15.6], [89.82, 4.1, -7.3], { at: 1.2 }); guy([89.74, .16, -7.4], [89.74, 4.1, -15.7], { at: 1.0, open: .34 });
  // sequence 3: guys to deadmen. The west guy on L14 has gone slack
  guy([104.6, .2, 2], [99.33, 8.6, 2.05], { anchor: true, at: 1.4 }); guy([99.25, .16, -6.7], [99.2, 7.8, 1.8], { slack: .5, at: 1.3, open: .4 }); guy([104.4, .2, -7], [99.18, 8.6, -7], { anchor: true, at: 1.4 }); guy([98.8, .16, -7.3], [98.8, 7.6, -15.8], { at: 1.2 }); guy([104.2, .2, -16], [99.18, 8.6, -16], { anchor: true, at: 1.3 });
  for (const [x, y, z] of [[89.75, 4.02, 2.18], [81.25, 4.02, 2.27]]) lug(x, y, z);
  // plumb line on L14, on the side it leans to: 150 mm clear at the arm, about twice that at the tape
  K.box('lumber', 99.38, 9.3, 2.05, .42, .038, .089, { color: '#e4d6bd' }); K.pipe('plastic', [99.46, 9.3, 2.05], [99.46, .42, 2.05], .0024, { seg: 3, color: '#ffe23a' }); K.cyl('steelGrey', 99.46, .3, 2.05, .004, .12, { r2: .02, seg: 8, color: '#c9a75a' }); K.prop('bucket', 99.46, PAD, 2.05, {});
  K.box('paint', 99.32, 1.42, 2.075, .29, .026, .003, { color: YEL, cast: false }); sign({ text: '150 AT TOP', bg: YEL, fg: '#111', px: 420 }, 99.33, 1.35, 2.078, .26, .07); sign({ text: '150 AT TOP', bg: YEL, fg: '#111', px: 420 }, 99.33, 1.35, 2.07, .26, .07, PI);
}
// ------------------------------------------------------------------------------------------------------------------------ stair tower
// System scaffold stair on the west side: two flights a storey, always arriving at the south landing next to the deck
const ST = { x0: 69.15, x1: 70.2, x2: 70.3, x3: 71.35, z0: -5.3, z1: -4.1, z2: -1.3, z3: -.05 };
function stairs() {
  const k = K, S = ST, t = .05; const flight = (x0, x1, za, zb, ya, yb) => { // za low end, zb high end
    const cx = (x0 + x1) / 2, w = x1 - x0, n = 12, rise = (yb - ya) / n, run = (zb - za) / (n - 1), len = hypot(zb - za, yb - ya), a = Math.atan2(yb - ya, abs(zb - za)), s = zb < za ? 1 : -1;
    for (let i = 0; i < n - 1; i++) { const y = ya + rise * (i + 1), z = za + run * (i + .5); k.box('galv', cx, y - .03, z, w - .06, .03, abs(run) + .015, { color: '#c2c6c8' }); k.box('paint', cx, y - .001, z - run * .5 + run * .06, w - .06, .003, .03, { color: YEL, cast: false }); }
    for (const x of [x0 + .025, x1 - .025]) { k.bar('galv', [x, ya - .02, za], [x, yb - .02, zb], .035, .2, {}); for (const h of [1.05, .55]) k.pipe('galv', [x, ya + h, za], [x, yb + h, zb], .021, { seg: 7 }); }
    k.collider(cx, (ya + yb) / 2 - .06 / cos(a) - .05, (za + zb) / 2, w, .1, len, { rx: s * a, surface: 'metal' });
  };
  const land = (x0, x1, za, zb, y) => { k.boxMM('galv', x0, y - .05, za, x1, y, zb, { color: '#b9bec1', solid: true, surface: 'metal' }); for (const z of [za + .02, zb - .02]) k.pipe('galv', [x0, y - .1, z], [x1, y - .1, z], .024, { seg: 7 }); };
  const rail = (a, b, y) => { for (const h of [1.05, .55]) k.pipe('galv', [a[0], y + h, a[1]], [b[0], y + h, b[1]], .021, { seg: 7 }); k.bar('lumber', [a[0], y + .07, a[1]], [b[0], y + .07, b[1]], .025, .13, { color: '#dcc9a3' }); };
  const lv = [PAD, F2, F3]; for (let i = 0; i < 2; i++) { const a = lv[i], b = lv[i + 1], m = (a + b) / 2; flight(S.x0, S.x1, S.z2, S.z1, a, m); land(S.x0, S.x3, S.z0, S.z1, m); flight(S.x2, S.x3, S.z1, S.z2, m, b); land(S.x0, S.x3 + .52, S.z2, S.z3, b); rail([S.x0, S.z0], [S.x3, S.z0], m); rail([S.x0, S.z0], [S.x0, S.z1], m); rail([S.x3, S.z0], [S.x3, S.z1], m); rail([S.x0, S.z3], [S.x3 + .45, S.z3], b); rail([S.x0, S.z2], [S.x0, S.z3], b); k.collider((S.x1 + S.x2) / 2, a, -2.7, .06, b - a + 1, 2.1, {}); }
  rail([S.x0, S.z2], [S.x1, S.z2], F3); k.collider((S.x0 + S.x1) / 2, F3, S.z2, 1.05, 1.1, .05, {});
  for (const x of [S.x0 - .03, S.x3 + .03]) for (const z of [S.z0 - .03, S.z1, S.z2, S.z3 + .03]) { k.pipe('galv', [x, PAD + .1, z], [x, 10.3, z], .024, { seg: 8 }); k.cyl('steelGrey', x, PAD + .04, z, .018, .1, { seg: 6 }); k.box('lumber', x, PAD, z, .23, .038, .23, { color: '#d9c6a4' }); }
  for (let y = 1; y < 9; y += 2) for (const x of [S.x0 - .05]) k.pipe('galv', [x, y - .9, S.z1], [x, y + 1.1, S.z2], .017, { seg: 6 }); for (const y of [4.2, 8.7]) for (const z of [-1.1, -4.6]) k.pipe('galv', [S.x3, y, z], [72, y, z], .024, { seg: 7 });
  // walls that keep feet on the tower
  k.collider(S.x0 - .03, PAD, (S.z0 + S.z3) / 2, .05, 10.4, S.z3 - S.z0); k.collider(70.25, PAD, S.z0 - .03, 2.3, 10.4, .05); k.collider(S.x3 + .03, PAD, (S.z0 + S.z2) / 2, .05, 10.4, S.z2 - S.z0); k.collider(70.5, 2.2, S.z3 + .03, 2.75, 8.1, .05);
  sign({ head: 'STAIR TOWER 1', headBg: '#1c8a4a', text: 'Safe to use. Inspected 6 Oct 06:40\nM. Silva, Upright Access\nLight duty, 10 people', bg: '#fff', px: 420, headH: .3 }, S.x0 - .06, 1.5, S.z3 - .5, .42, .34, -HP, { back: true }); sign({ text: 'ACCESS TO LEVEL 2 AND 3 ONLY\nHARNESS BEYOND THE CABLE', bg: '#fff', fg: '#111', border: '#111', px: 300 }, 70.72, 2.35, S.z3 + .07, .9, .3, 0, { back: true });
}
// ------------------------------------------------------------------------------------------------------------------------ on the deck
let studGeo = null; const stud = (x, z, tos, o = {}) => { if (!studGeo) { const a = new THREE.CylinderGeometry(.0095, .0095, .115, 5, 1, true).translate(0, .0575, 0), b = new THREE.CylinderGeometry(.016, .016, .01, 6).translate(0, .12, 0), c = new THREE.CylinderGeometry(.013, .016, .006, 5, 1, true).translate(0, .003, 0); studGeo = [a, b, c]; } K.push(x, tos, z, o.ry || 0, o.rx || 0, o.rz || 0); for (const [i, g] of studGeo.entries()) K.geo('steelGrey', g, 0, 0, 0, { color: ['#8f8a85', '#a5a09a', '#4b4744'][i], cast: false }); K.pop(); };
const spot = (() => { let g; return (x, z, y) => { g ||= new THREE.CircleGeometry(.014, 6).rotateX(-HP); K.geo('dark', g, x, y + .002, z, { color: '#6b5648', cast: false, scale: .8 + R() * .5 }); }; })();
// Studs over every beam of a bay: one per flute on the infills, alternate flutes on the girders
function studs(x0, j, tos, o = {}) {
  const z0 = GZ[j]; for (const x of o.beams || [x0, x0 + 3, x0 + 6]) for (let i = 0; i < 30; i++) { const z = z0 + i * FL + VALLEY; if (abs(z - z0) < .2 || abs(z - z0 - 9) < .2 || (o.until && z > o.until)) { spot(x, z, tos); continue; } stud(x + (R() - .5) * .012, z + (R() - .5) * .03, tos, { rx: (R() - .5) * .05 }); }
  if (o.girder !== false) for (let x = x0 + .5; x < x0 + 8.7; x += .6) stud(x, z0 + VALLEY - (R() < .5 ? 0 : 0), tos, { rz: (R() - .5) * .05 });
}
const spots = (x0, j, tos, n = 30, dx = [0, 3, 6]) => { for (const d of dx) for (let i = 0; i < n; i++) spot(x0 + d + (R() - .5) * .02, GZ[j] + i * FL + VALLEY, tos); };
function mesh(x0, x1, z0, z1, y) {
  const k = K, S = .152, r = .0036, c = '#b98f78', o = { seg: 3, color: c, cast: false }; for (let z = z0; z <= z1; z += S) k.pipe('rebar', [x0, y + (R() - .5) * .006, z], [x1, y + (R() - .5) * .006, z], r, o); for (let x = x0; x <= x1; x += S) k.pipe('rebar', [x, y + .006, z0], [x, y + .006, z1], r, o);
}
function meshRoll(x, y, z, ry, L = 1.5, rad = .26) { const k = K; k.push(x, y + rad, z, ry); const n = 16; for (let q = 0; q < 3; q++) for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + q * .13, r = rad * (1 - q * .16); k.pipe('rebar', [-L / 2, sin(a) * r, cos(a) * r], [L / 2, sin(a) * r, cos(a) * r], .0036, { seg: 3, color: '#a9826e', cast: false }); } for (let i = 0; i <= 10; i++) { const p = [], X = -L / 2 + L * i / 10; for (let a = 0; a <= 14; a++) { const t = a / 14 * PI * 2; p.push([X, sin(t) * rad, cos(t) * rad]); } for (let a = 0; a < 14; a++) k.pipe('rebar', p[a], p[a + 1], .0036, { seg: 3, color: '#a9826e', cast: false }); } k.pop(); }
// Nested sheets on dunnage. L along x. o: {n sheets, wide: flutes, tag, straps, y0}
function bundle(x, y, z, L, o = {}) {
  const k = K, n = o.n || 9, f = o.flutes || 3, q = new Quads(), W = f * FL, gap = .0165, y0 = y + (o.dun ?? .09); k.push(x, 0, z, o.ry || 0, 0, o.tilt || 0);
  for (let s = 0; s < n; s++) { const dx = (R() - .5) * .03, dz = (R() - .5) * .006, t = .88 + R() * .1; for (let i = 0; i < f; i++) { const P = [...PROF, [FL, DK]].map(([d, h]) => [d - W / 2 + i * FL + dz, y0 + h + s * gap]); for (let a = 0; a < 4; a++) { const [za, ya] = P[a], [zb, yb] = P[a + 1]; if (s === n - 1) q.add([-L / 2 + dx, yb, zb], [L / 2 + dx, yb, zb], [L / 2 + dx, ya, za], [-L / 2 + dx, ya, za], t * [1, .86, .74, .9][a]); if (s === 0) q.add([-L / 2 + dx, ya, za], [L / 2 + dx, ya, za], [L / 2 + dx, yb, zb], [-L / 2 + dx, yb, zb], .5); for (const e of [-1, 1]) { const X = e * L / 2 + dx, g = gap * .62; q.add(...(e > 0 ? [[X, ya, za], [X, ya + g, za], [X, yb + g, zb], [X, yb, zb]] : [[X, yb, zb], [X, yb + g, zb], [X, ya + g, za], [X, ya, za]]), t * .8); } } } for (const e of [-1, 1]) { const Z = e * W / 2 + dz, Y = y0 + DK + s * gap; q.add(...(e > 0 ? [[-L / 2 + dx, Y - .03, Z], [L / 2 + dx, Y - .03, Z], [L / 2 + dx, Y, Z], [-L / 2 + dx, Y, Z]] : [[L / 2 + dx, Y - .03, Z], [-L / 2 + dx, Y - .03, Z], [-L / 2 + dx, Y, Z], [L / 2 + dx, Y, Z]]), t * (s % 2 ? .95 : .72)); } }
  k.geo('galv', q.geometry(), 0, 0, 0, { cast: true }); const H = DK + n * gap; if (o.dun !== 0) for (const X of o.at || [-L * .36, 0, L * .36]) k.box('lumber', X, y, 0, .09, o.dun ?? .09, W + .25, { color: tint('#d9c6a4', .2) });
  for (const X of o.straps || [-L * .3, L * .3]) { for (const e of [-1, 1]) k.box('dark', X, y0, e * (W / 2 + .003), .032, H, .002, { cast: false }); k.box('dark', X, y0 + H, 0, .032, .002, W + .008, { cast: false }); } if (o.tag) { sign({ head: 'REDHAWK STEEL', headBg: '#7a2f1f', text: o.tag, bg: '#fff', px: 420 }, L * .2, y0 + H + .008, .05, .3, .2, o.tagRy || 0, { rx: -HP }); } k.collider(0, y, 0, L, H + (o.dun ?? .09), W, { surface: 'metal' }); k.pop();
}
// Paint bucket marks, room names and sleeves sprayed on the deck so the next trades know what goes where
const room = (num, name, x, z, fl, look = 'e') => { deckText({ text: num, fg: PINK, weight: 800 }, x, z, 1.5, .5, fl, look); const d = look === 'e' ? [-.45, 0] : look === 'w' ? [.45, 0] : look === 'n' ? [0, .45] : [0, -.45]; deckText({ text: name, fg: PINK }, x + d[0], z + d[1], 1.9, .26, fl, look); };
const sleeve = (x, z, fl, r, text, color = '#ffffff') => { const n = 14; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, b = a + PI * 2 / n; const A = [x + cos(a) * r, z + sin(a) * r], B = [x + cos(b) * r, z + sin(b) * r]; const y = (p) => fl - DK + profile(p[1]) + .004; K.bar('paint', [A[0], y(A), A[1]], [B[0], y(B), B[1]], .025, .003, { color, cast: false }); } deckText({ text, fg: color }, x, z + r + .32, .55, .12, fl, 'e'); };
const spray = (x, z, y, text, w, h, ry, fg = ORG) => K.decal({ text, fg, px: 130, weight: 800 }, x, y, z, w, h, { ry });
