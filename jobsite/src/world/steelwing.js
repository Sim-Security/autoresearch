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
const MILL = ['#e6d8cc', '#f0e4da', '#d6c9bf', '#e4cdbd', '#ece2da'], PRIMER = '#c9b7b0';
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
  { id: 'steelwing-good-splice', title: 'Column splice L12, bolted and marked', kind: 'good', category: 'quality', severity: 1, trade: 'structural-steel', roles: ['qaqc'], at: [80.82, 10.2, 2], r: .55,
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
    for (const q of [a, b, c, d]) { this.p.push(q[0], q[1], q[2]); this.n.push(x / l, y / l, z / l); const s = Array.isArray(t) ? t : [t, t * .95, t * .88]; this.c.push(s[0], s[1], s[2]); } this.u.push(...(uv || [a[0], 0, a[0] + L, 0, a[0] + L, W, a[0], W])); this.i.push(v, v + 1, v + 2, v, v + 2, v + 3); return this;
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
const headGeo = (() => { let g; return () => { if (g) return g; const p = [], n = [], u = [], ix = []; for (let i = 0; i < 4; i++) { const a = i * HP, b = a + HP, v = p.length / 3; for (const [t, y] of [[a, 0], [b, 0], [b, 1], [a, 1]]) { p.push(cos(t), y, -sin(t)); n.push(cos(a + HP / 2), .3, -sin(a + HP / 2)); u.push(t, y); } ix.push(v, v + 1, v + 2, v, v + 2, v + 3); } const v = p.length / 3; for (let i = 0; i < 4; i++) { p.push(cos(i * HP), 1, -sin(i * HP)); n.push(0, 1, 0); u.push(0, 0); } ix.push(v, v + 1, v + 2, v, v + 2, v + 3); g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; }; })(); // square head, back side of a joint
// A bolt through a plate: nut on side `dir`, head on the other side, `grip` metres between the two faces
function bolt(x, y, z, dir, grip = .025, color) { const v = VEC[dir], g = grip / 2; hex(x + v[0] * g, y + v[1] * g, z + v[2] * g, .023, .026, dir, color); K.geo('steelGrey', headGeo(), x - v[0] * g, y - v[1] * g, z - v[2] * g, { ...AIM[(dir[0] === '+' ? '-' : '+') + dir[1]], scale: [.023, .015, .023], color, cast: false }); }
// An empty hole you can see from a few metres: dark disc just proud of the plate on both sides
function hole(x, y, z, dir, grip = .025) { const v = VEC[dir], g = grip / 2 + .001; for (const s of [1, -1]) hex(x + v[0] * g * s, y + v[1] * g * s, z + v[2] * g * s, .017, .0008, s > 0 ? dir : dir[0] === '+' ? '-' + dir[1] : '+' + dir[1], '#0c0c0d'); }
const sign = (t, x, y, z, w, h, ry = 0, o = {}) => K.sign({ bg: 'none', ...(typeof t === 'string' ? { text: t } : t) }, x, y, z, w, h, { ry, ...o });
const board = (t, x, y, z, w, h, ry = 0, back = t) => { K.at(x, y, z, ry, () => { K.box('ply', 0, -h / 2, 0, w, h, .018, {}); sign(t, 0, 0, .0105, w - .02, h - .02); sign(back, 0, 0, -.0105, w - .02, h - .02, PI); }); };
// Piece marks are strokes of paint stick, not printed quads: a decal on a 9 mm web shows through it at a flat angle
function mark(text, x, y, z, ry, w = .86, h = .2, o = {}) {
  const c = new THREE.Color(o.fg || '#f7f5ee'), t = [c.r, c.g, c.b], q = new Quads(), H = h * .72; let sx = H / 6; const wide = text.length * 5.6 * sx; if (wide > w) sx *= w / wide; const pen = max(.012, H * .12); let u = -text.length * 5.6 * sx / 2 + .8 * sx;
  for (const ch of text) { const lean = (R() - .5) * .5, dy = (R() - .5) * .012; for (const run of (FONT[ch] || '').split(' ')) { const P = []; for (let i = 0; i < run.length; i += 2) { const v = +run[i + 1]; P.push([u + (+run[i] + lean * v / 6 + (R() - .5) * .2) * sx, dy + (v / 6 - .5) * H + (R() - .5) * .004]); } for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]], L = hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L * pen / 2, dy2 = (b[1] - a[1]) / L * pen / 2; q.add([a[0] - dx + dy2, a[1] - dy2 - dx, 0], [b[0] + dx + dy2, b[1] + dy2 - dx, 0], [b[0] + dx - dy2, b[1] + dy2 + dx, 0], [a[0] - dx - dy2, a[1] - dy2 + dx, 0], t); } } u += 5.6 * sx; }
  const bk = K.bucket; K.bucket = 'detail'; if (q.i.length) K.geo('paint', q.geometry(), x, y, z, { ry, cast: false }); K.bucket = bk;
}

// Lettering sprayed on the deck. Real strokes that follow ridges and valleys: a printed quad would show through the sheet from below.
const FONT = { A: '0004264440 0242', B: '00063645443303 3342413000', C: '4536160501103041', D: '00062644422000', E: '46060040 0333', F: '460600 0333', G: '45361605011040 404323', H: '0006 4046 0343', I: '2026', J: '4641301001', K: '0006 4602 1340', L: '060040', M: '0006234640', N: '00064046', O: '103041453616050110', P: '00063645443303', Q: '103041453616050110 2240', R: '00063645443303 2340', S: '453616050413334241301001', T: '0646 2620', U: '060110304146', V: '062046', W: '0610234046', X: '0046 0640', Y: '062346 2320', Z: '06460040', 0: '103041453616050110', 1: '152620', 2: '05163645440040', 3: '05163645443313 334241301001', 4: '30360242', 5: '460603334241301001', 6: '36160501103041423303', 7: '064610', 8: '13334445361605041302011030414233', 9: '10304145361605041343', '-': '1333', '+': '1333 2224', '.': '2021', '/': '0046' };
const TURN = { e: (u, v) => [v, u], w: (u, v) => [-v, -u], n: (u, v) => [u, -v], s: (u, v) => [-u, v] };   // reader facing e: up the page is +x, right is +z
function stroke(q, a, b, w, fl, t) { // a, b = [x, z]
  const L = hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, h = w / 2, za = a[1] - dz * h, zb = b[1] + dz * h, xa = a[0] - dx * h, xb = b[0] + dx * h, Z = abs(zb - za) > .01 ? breaks(min(za, zb), max(za, zb)) : null, S = Z ? Z.map((z) => (z - za) / (zb - za)).sort((m, n) => m - n) : [0, 1];
  const at = (s, k) => { const x = xa + (xb - xa) * s - dz * h * k, z = za + (zb - za) * s + dx * h * k; return [x, fl - DK + profile(z) + .004, z]; };
  for (let i = 0; i < S.length - 1; i++) q.add(at(S[i], 1), at(S[i + 1], 1), at(S[i + 1], -1), at(S[i], -1), t);
}
function deckText(o, xc, zc, w, h, fl, look = 'e') {
  const rows = o.text.split('\n'), H = h / rows.length * .78, c = new THREE.Color(o.fg || '#fff'), t = [c.r, c.g, c.b], q = new Quads(), T = TURN[look]; let sx = H / 6; const wide = max(...rows.map((r) => r.length)) * 5.8 * sx; if (wide > w) sx *= w / wide; const pen = max(.014, H * (o.weight ? .13 : .1));
  rows.forEach((row, r) => { let u = -row.length * 5.8 * sx / 2 + .9 * sx; const v0 = (rows.length / 2 - r - 1) * h / rows.length + H * .14; for (const ch of row) { for (const run of (FONT[ch] || '').split(' ')) { const P = []; for (let i = 0; i < run.length; i += 2) { const [x, z] = T(u + (+run[i] + (R() - .5) * .25) * sx, v0 + (+run[i + 1] + (R() - .5) * .2) * H / 6); P.push([xc + x, zc + z]); } for (let i = 0; i < P.length - 1; i++) stroke(q, P[i], P[i + 1], pen * (.9 + R() * .2), fl, t); } u += 5.8 * sx; } });
  if (q.i.length) K.geo('paint', q.geometry(), 0, 0, 0, { cast: false });
}
function deckLine(x0, z0, x1, z1, fl, color, w = .035) { const q = new Quads(), c = new THREE.Color(color), n = max(1, round(hypot(x1 - x0, z1 - z0) / 4)); for (let i = 0; i < n; i++) { const p = (t) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]; stroke(q, p(i / n), p((i + 1) / n), w, fl, [c.r, c.g, c.b]); } K.geo('paint', q.geometry(), 0, 0, 0, { cast: false }); }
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
  const bk = K.bucket; K.bucket = 'detail'; for (let i = 0; i < n; i++) { const y = top - .05 - i * .075, on = o.only ? o.only.includes(i) : i < have; if (axis === 'x') on ? bolt(bx, y, m, d, .026) : hole(bx, y, m, d, .026); else on ? bolt(m, y, bx, d, .026) : hole(m, y, bx, d, .026); } K.bucket = bk;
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
// Column: flanges face east and west, web in the plane of the girders. Three bars, because the kit's I section ignores the web direction when it stands upright
const upright = (x0, y0, z0, x1, y1, z1, color) => { const o = { color, roll: HP }, f = C / 2 - .01; for (const s of [-1, 1]) K.bar('steelGrey', [x0 + s * f, y0, z0], [x1 + s * f, y1, z1], .305, .02, o); K.bar('steelGrey', [x0, y0, z0], [x1, y1, z1], .014, C - .04, o); };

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
      hex(px, by, bz, .031, .004, d, '#84807c'); k.push(px + s * .004, by, bz, 0, 0, 0); const a0 = done ? PI * 2 / 3 : 0; k.geo('steelGrey', hexGeo(), 0, 0, 0, { ry: 0, ...AIM[d], scale: [.024, .024, .024], color: '#55565a', cast: false }); hex(s * .024, 0, 0, .0125, .01, d, '#7b7c80');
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
    if (!bare) for (const [ry, dx, dz] of [[HP, C / 2 + .003, 0], [-HP, -C / 2 - .003, 0]]) mark(NZ[j] + NX[i], x + dx, 1.75, z + dz, ry, .3, .17);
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
  K.box('lumber', 99.38, 9.3, 2.05, .42, .038, .089, { color: '#e4d6bd' }); K.pipe('plastic', [99.46, 9.3, 2.05], [99.46, .42, 2.05], .0024, { seg: 3, color: '#ffe23a' }); K.cyl('steelGrey', 99.46, .3, 2.05, .004, .12, { r2: .02, seg: 8, color: '#c9a75a' }); pail(99.46, PAD, 2.05, '#e8e6de', '#5a5348');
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
let studGeo = null; const stud = (x, z, tos, o = {}) => { if (!studGeo) { const a = new THREE.CylinderGeometry(.0095, .0095, .115, 3, 1, true).translate(0, .0575, 0), b = hexGeo().clone().scale(.0165, .011, .0165).translate(0, .114, 0), c = new THREE.CylinderGeometry(.012, .018, .007, 3, 1, true).translate(0, .0035, 0); studGeo = [a, b, c]; } K.push(x, tos, z, o.ry || 0, o.rx || 0, o.rz || 0); for (const [i, g] of studGeo.entries()) K.geo('steelGrey', g, 0, 0, 0, { color: ['#8f8a85', '#a5a09a', '#4b4744'][i], cast: i === 0 }); K.pop(); };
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
const sleeve = (x, z, fl, r, text, color = '#ffffff') => { const n = 12, q = new Quads(), c = new THREE.Color(color), p = (i) => [x + cos(i / n * PI * 2) * r, z + sin(i / n * PI * 2) * r]; for (let i = 0; i < n; i++) stroke(q, p(i), p(i + 1), .022, fl, [c.r, c.g, c.b]); K.geo('paint', q.geometry(), 0, 0, 0, { cast: false }); if (text) deckText({ text, fg: color }, x - r - .12, z, .62, .15, fl, 'e'); };
const spray = (x, z, y, text, w, h, ry, fg = ORG) => K.decal({ text, fg, px: 130, weight: 800 }, x, y, z, w, h, { ry });
// A scrap of plywood leaned on a column: faces along ry
const leaner = (text, x, y, z, ry, w = .62, h = .42) => K.at(x, y, z, ry, () => { K.push(0, .02, 0, 0, -.2); K.box('ply', 0, 0, 0, w, h, .012, { color: '#efe2c8' }); sign({ text, fg: '#17191b', px: 460, weight: 700 }, 0, h / 2, .0085, w - .06, h - .06); K.pop(); });
function level2() {
  const k = K, y = F2; cable([71.93, -16.1], [71.93, -1.36], y); cable([71.93, .02], [71.93, 11.1], y); cable([72, -16.09], [90, -16.09], y, { gap: [12.05, 14.95] }); cable([90.09, -16], [90.09, 11], y); cable([72, 11.09], [90, 11.09], y);
  // the missing length: cable lying on the deck, clips and turnbuckle still on it
  rope([[84.05, y + .5, -16.06], [84.08, y + .06, -15.98], [84.5, y + .03, -15.6], [85.3, y + .09, -15.35], [86.2, y + .03, -15.5], [86.5, y + .1, -15.2]], .0065, { color: '#dfe3e6', bend: .25, arc: 4 }); rope([[86.95, y + 1.06, -16.06], [86.9, y + .5, -16.02], [86.88, y + .03, -15.9], [86.6, y + .1, -15.75], [86.0, y + .03, -15.8]], .0065, { color: '#dfe3e6', bend: .25, arc: 4 }); k.pipe('galv', [86.0, y + .02, -15.8], [85.72, y + .1, -15.82], .017, { seg: 6, color: '#a9adb0' }); flag(85.3, y + .1, -15.35, .4); flag(86.2, y + .08, -15.5, 1.2);
  // studs, mesh and the beginnings of the pour
  studs(72, 0, T2); studs(72, 1, T2); studs(72, 2, T2); studs(81, 0, T2); studs(81, 1, T2, { beams: [81, 84], until: -.5 }); spots(81, 1, T2, 30, [6]); spots(81, 2, T2); for (let j = 0; j < 3; j++) spots(89.95, j, T2, 30, [0]);
  mesh(72.05, 80.9, -15.95, -11.4, y + .035); mesh(72.05, 80.9, -11.65, -7.2, y + .042); for (let i = 0; i < 40; i++) k.box('concrete', 72.4 + (i % 8) * 1.1, y, -15.5 + floor(i / 8) * 1.9 + R() * .2, .05, .034, .05, { color: '#dcd8cf', cast: false }); meshRoll(79.2, y, 8.8, .06); meshRoll(79.35, y, 9.4, .02, 1.5, .24); mesh(72.05, 77.2, 7.4, 10.9, y + .035);
  for (let i = 0; i < 14; i++) k.pipe('rebar', [77.2, y + .04 + (i % 2) * .006, 7.4 + i * .27], [77.6 + sin(i) * .05, y + .13, 7.4 + i * .27], .0036, { seg: 3, color: '#a9826e', cast: false }); // sprung end of the mesh
  // curtain wall support angle along the west edge, field spliced every 3 m. The splice at z = -10 never got its zinc
  k.boxMM('galv', 71.78, y + .07, -15.9, 71.94, y + .08, -1.5, { color: '#dfe3e5' }); k.boxMM('galv', 71.78, y + .07, -15.9, 71.79, y + .2, -1.5, { color: '#dfe3e5' }); for (const z of [-13, -10, -7.4, -4]) { const bad = z === -10; k.box('steelGrey', 71.86, y + .08, z, .16, .005, .014, { color: bad ? '#5a4030' : '#d7dadc', cast: false }); sign({ key: 'sw-zinc' + bad, px: 420, custom(g, w, h) { const r = SIM.rng('zinc' + bad); const edge = (y0, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h / 2 - y0); for (let x = 0; x <= w; x += 5) g.lineTo(x, h / 2 - y0 + (r() - .5) * h * .06); for (let x = w; x >= 0; x -= 5) g.lineTo(x, h / 2 + y0 + (r() - .5) * h * .06); g.closePath(); g.fill(); }; if (!bad) { edge(h * .36, '#b9bfc3'); edge(h * .3, '#c9ced1'); return; } edge(h * .44, 'rgba(226,220,204,.55)'); edge(h * .33, 'rgba(120,96,82,.8)'); edge(h * .22, '#7a4a30'); edge(h * .1, '#a4532a'); for (let i = 0; i < 60; i++) { g.fillStyle = r() < .6 ? 'rgba(150,72,30,.7)' : 'rgba(70,36,20,.7)'; g.fillRect(w * r(), h * (.25 + r() * .5), 2 + r() * 8, 2 + r() * 8); } } }, 71.862, y + .0862, z, .15, .34, 0, { rx: -HP }); }
  // room names, wall lines, sleeves
  room('W201', 'ECHO LAB', 76.6, 4.2, y); room('W203', 'STRESS TEST', 85.6, 5.4, y); room('W205', 'EP LAB', 85.4, -9.6, y); deckText({ text: 'CORRIDOR  2400 CLEAR', fg: '#ffffff' }, 79.6, -2.6, 2.6, .26, y); for (const z of [-3.9, -1.45]) deckLine(72.2, z, 89.8, z, y, PINK); deckLine(81.6, -15.8, 81.6, -3.9, y, PINK); deckLine(81.6, -1.45, 81.6, 10.8, y, PINK);
  sleeve(83.2, -5.1, y, .1, 'SLV 150 SAN', '#58d06a'); sleeve(83.8, -5.1, y, .06, 'SLV 75 VENT', '#58d06a'); sleeve(84.4, -5.1, y, .06, 'MED GAS', '#6db4ff'); sleeve(78.9, .3, y, .08, 'FP RISER', '#ff5a4a'); deckText({ text: 'GRID 12', fg: ORG }, 81.3, -6.2, .7, .18, y);
  // duct shaft block-out: the deck is boxed, poured round, and only cut when the concrete can carry it
  k.at(86.6, y, -12.6, 0, () => { for (const s of [-1, 1]) { k.box('lumber', 0, 0, s * .47, 1.32, .14, .038, { color: '#e2d2b4' }); k.box('lumber', s * .66, 0, 0, .038, .14, .98, { color: '#e2d2b4' }); } k.collider(0, 0, 0, 1.35, .14, 1); }); deckText({ text: 'DO NOT CUT\nUNTIL POURED', fg: ORG }, 86.6, -12.6, .9, .4, y);
  // walkway over the studs, housekeeping, stud welding gear
  for (const [x, z, ry] of [[73.5, -.75, .01], [75.95, -.72, -.015], [78.4, -.78, .008], [80.8, -.74, 0], [83.3, -.8, .02]]) k.box('ply', x, y + .05, z, 2.42, .019, 1.2, { ry, color: tint('#e6dccb', .15), solid: true, cast: false });
  k.prop('gang-box', 74.2, y, 2.9, { ry: PI, label: 'REDHAWK\nSTUDS + MESH', color: '#7a3b2a' }); k.prop('spider-box', 82.4, y, 1.9, { ry: .4 }); k.prop('fire-extinguisher', 82.6, y, -2.0, { ry: .3 }); drum(73.0, y, 1.6, '#4a5a66', 'STEEL ONLY', HP); k.prop('temp-panel', 89.4, y, -14.2, { ry: -HP });
  for (const [x, z, n] of [[85.2, 1.2, 0], [85.45, .85, 1], [84.8, 1.05, 2]]) { k.box('cardboard', x, y + (n === 1 ? .16 : 0), z, .36, .16, .26, { ry: n * .5, color: '#d8c2a0' }); } sign({ text: '19 x 125\nSHEAR STUDS', fg: '#111', px: 420 }, 85.45, y + .24, .982, .2, .08, .5);
  for (let i = 0; i < 26; i++) { const x = 84 + (R() - .5) * .5, z = -6 + R() * 5.4; k.box('paper', x, F2 - DK + profile(z) + .001, z, .02, .012, .016, { ry: R() * 3, color: '#cfc7b5', cast: false }); } // broken ceramic ferrules
  k.at(86.6, y, 2.6, 2.7, () => { k.box('paint', 0, .1, 0, .75, .62, .5, { color: '#2f5f8f', solid: true }); k.box('paint', 0, .72, 0, .77, .03, .52, { color: '#1b1c1e' }); for (const s of [-1, 1]) k.cyl('rubber', s * .3, .1, .3, .1, .05, { rx: HP, seg: 12 }); k.box('paint', 0, .5, .252, .5, .16, .006, { color: '#101112', cast: false }); sign({ text: 'STUD WELDER  2000 A', bg: '#f2c400', fg: '#111', px: 420 }, 0, .36, .254, .5, .08); });
  rope([[86.4, y + .3, 2.3], [86.2, y + .02, 1.7], [85.9, y + .02, .5], [86.3, y + .02, -.8], [85.2, y + .02, -.35], [84.6, y + .02, -.9], [84.35, y + .5, -.75]], .016, { mat: 'rubber', bend: .3, arc: 4 }); rope([[86.8, y + .3, 2.3], [87.4, y + .02, 1.6], [87.05, y + .02, .6]], .013, { mat: 'rubber', bend: .3, arc: 4 }); k.box('steelGrey', 87.0, y, .5, .12, .05, .05, { color: '#b8793a' });
  k.prop('cord', 82.6, y, -.2, { pts: [[0, 2.0], [-.6, 1.2], [-.2, .2], [-1.4, .5], [-3.2, .35], [-5.5, .42], [-8, .36], [-9.6, .3]], ry: 0 });
  // test bent stud, circled
  stud(78, -4.5 + .11, T2, { rx: .5 }); deckText({ text: 'BEND TEST OK', fg: YEL }, 77.62, -4.4, .8, .13, y); sleeve(78, -4.4, y, .1, '', YEL);
  bolts2(88.6, -8, y); bolts2(73.2, 9.6, y);
  leaner('W201\nECHO LAB', 80.64, y, 2, -HP); leaner('W203\nSTRESS TEST', 81.36, y, 2, HP); leaner('W205 EP LAB\nShaft goes first', 81.36, y, -7, HP); leaner('CORRIDOR\nKeep clear', 72.36, y, 2.02, HP);
  k.push(72.36, y, 7.1, HP, -.27); k.prop('broom', 0, 0, 0, {}); k.pop();
}
// Light versions of two props that turn up all over the wing: a pail filled to the brim and a steel drum for scrap
let pailGeo = null; const pail = (x, y, z, color, fill = '#3a3b3d', o = {}) => { pailGeo ||= new THREE.CylinderGeometry(.15, .13, .36, 12, 1, true).translate(0, .18, 0); K.geo('plastic', pailGeo, x, y, z, { color, cast: true }); K.cyl('plastic', x, y + .345, z, .156, .02, { seg: 12, color, cast: false }); K.cyl('dark', x, y + .362, z, .14, .006, { seg: 12, color: fill, cast: false }); const a = R() * 6; rope([[x + cos(a) * .155, y + .33, z + sin(a) * .155], [x + cos(a + 1.5) * .19, y + .2, z + sin(a + 1.5) * .19], [x - cos(a) * .155, y + .33, z - sin(a) * .155]], .004, { bend: .1, arc: 3, seg: 3 }); if (o.solid !== false) K.collider(x, y, z, .28, .36, .28); };
const drum = (x, y, z, color, text, ry) => { K.cyl('metal', x, y, z, .28, .86, { seg: 16, color, solid: true, cast: true }); for (const h of [.28, .57]) K.cyl('metal', x, y + h, z, .29, .025, { seg: 16, color, cast: false }); K.cyl('dark', x, y + .862, z, .265, .004, { seg: 16, color: '#26282a', cast: false }); for (let i = 0; i < 5; i++) { const a = R() * 6; K.box('galv', x + cos(a) * .1, y + .82, z + sin(a) * .1, .05, .16 + R() * .3, .003, { ry: a, rz: (R() - .5) * .7, color: '#b9bec1', cast: false }); } K.at(x, y, z, ry, () => sign({ text, bg: '#fff', fg: '#111', px: 360 }, 0, .7, .292, .3, .13)); };
// Bolt bucket and keg group with the odd nut on the floor
function bolts2(x, z, y) { const k = K; pail(x, y, z, '#e8a21c'); for (let i = 0; i < 9; i++) hex(x + (R() - .5) * .16, y + .365 + R() * .02, z + (R() - .5) * .16, .02, .03, R() < .6 ? '+y' : '+x', '#5a5b5f'); for (let i = 0; i < 6; i++) hex(x + .2 + R() * .5, y + .002, z + (R() - .5) * .8, .02, .022, '+y', '#66686b'); spud(x + .42, y + .012, z - .3, R() * 3); }
// Spud wrench lying down: open jaw one end, long taper the other
function spud(x, y, z, ry, rx = 0, rz = 0) { const k = K; k.push(x, y, z, ry, rx, rz); k.box('steelGrey', .02, 0, 0, .2, .012, .024, { color: '#6d7074', cast: false }); k.geo('steelGrey', new THREE.CylinderGeometry(.003, .012, .22, 6), .23, .006, 0, { rz: -HP, color: '#83868a', cast: false }); for (const s of [-1, 1]) k.box('steelGrey', -.11, 0, s * .024, .07, .014, .018, { ry: s * -.25, color: '#6d7074', cast: false }); k.pop(); }

function level3() {
  const k = K, y = F3; cable([71.93, -16.1], [71.93, -1.36], y); cable([71.93, .02], [71.93, 11.1], y); cable([72, -16.09], [90, -16.09], y); cable([90.09, -16], [90.09, -12.7], y); cable([90.09, -7.2], [90.09, -7.0], y); cable([72, 11.09], [81, 11.09], y); cable([81.05, -1.2], [81.05, 11], y);
  for (const j of [0, 1, 2]) spots(72, j, T3, 30, [0, 3, 6, 9]); spots(81, 0, T3, 30, [3, 6, 8.95]); spots(81, 1, T3, 18, [3, 6, 8.95]);
  // splices: K11 has no marks, L12 is right, the crew is on K12, M12 is the weld nobody signed for
  boltedSplice(0, 1, 'plain'); boltedSplice(1, 1, 'snug'); boltedSplice(0, 2, 'marked'); boltedSplice(1, 2, 'marked'); weldedSplice(0, 0, 'work'); weldedSplice(1, 0, 'good'); weldedSplice(0, 3, 'good'); weldedSplice(1, 3, 'bad'); for (let j = 0; j < 4; j++) boltedSplice(2, j, 'open'); for (let j = 0; j < 2; j++) boltedSplice(3, j, 'open');
  sign({ text: 'UT OK\nJ12  5 OCT\nR.K.', fg: YEL, px: 420 }, 80.84, 10.5, -16, .2, .2, -HP); sign({ text: 'VT', fg: YEL, px: 420 }, 72.16, 10.42, 11, .14, .1, HP);
  // leading edge: loose last sheet, one corner lifted, no weld marks
  const q = new Quads(); for (let i = 0; i < 3; i++) flute(q, -4.45, 4.45, -.45 + i * FL, 0, .99); k.push(85.65, T3 + .035, -1.12, .028, -.012, .006); k.geo('galv', q.geometry(), 0, 0, 0, { cast: true }); k.collider(0, 0, 0, 8.9, DK, .9, { surface: 'metal' }); k.pop();
  bundle(85.5, T3, .95, 8.8, { n: 7, tag: 'Seq 2  L3\nBundle D3-07\n12 sheets 9.0 m', at: [-4.2, -1.5, 1.5, 4.2], tagRy: PI, straps: [2.6] });
  for (const [x, z, a] of [[84.1, -3.05, .1], [83.4, -4.3, 1.1]]) { const o = { mat: 'dark', bend: .2, arc: 3, seg: 3 }; rope([[x, T3 + DK + .004, z], [x + cos(a) * .5, T3 + DK + .05, z + sin(a) * .3], [x + cos(a) * 1.1, T3 + DK + .006, z + sin(a) * .5]], .007, o); } // cut banding
  // controlled decking zone
  k.at(82.35, y, -4.2, HP, () => k.prop('tape-run', 0, 0, 0, { len: 4.6, text: 'CONTROLLED DECKING ZONE', color: 'caution' })); k.prop('sign-post', 82.2, y, -7.6, { ry: -HP - .15, head: 'DANGER', text: 'Controlled decking zone\nDecking crew only, tied off at the edge' });
  // landing zone for the crane, painted only: nothing stands within three metres
  for (const z of [-12.3, -7.7]) deckLine(87.1, z, 90.1, z, y, ORG, .07); deckLine(87.1, -12.3, 87.1, -7.7, y, ORG, .07); deckText({ text: 'LANDING ZONE', fg: ORG, weight: 800 }, 88.9, -10, 3.1, .42, y); deckText({ text: 'TIE OFF BEFORE YOU GO TO THE EDGE', fg: ORG }, 88.1, -10, 3.4, .2, y); deckText({ text: 'LAND ON 3 BEAMS', fg: ORG }, 87.6, -10, 1.9, .2, y);
  room('W301', 'ENDOSCOPY 1', 76.7, -12, y); room('W303', 'ENDOSCOPY 2', 76.7, 6.2, y); deckText({ text: 'CORRIDOR', fg: '#ffffff' }, 78.6, -1.2, 1.6, .26, y); for (const z of [-2.35, .4]) deckLine(72.2, z, 81, z, y, PINK); deckText({ text: 'W305  RECOVERY BAYS 1 TO 8', fg: PINK }, 84.6, -11.6, 3.2, .3, y); deckLine(81.6, -15.8, 81.6, -7.4, y, PINK); for (let i = 1; i < 4; i++) deckLine(81.6, -15.8 + i * 2.4, 84.2, -15.8 + i * 2.4, y, PINK, .03);
  // welder's corner at J11: screen, blanket, leads up from the ground, rod oven, stubs in a can
  k.at(73.5, y, -14.55, -.75, () => { for (const x of [-.9, .9]) { k.pipe('galv', [x, 0, 0], [x, 1.85, 0], .017, { seg: 6 }); k.box('galv', x, 0, 0, .05, .02, .5); } k.pipe('galv', [-.9, 1.84, 0], [.9, 1.84, 0], .017, { seg: 6 }); k.box('poly', 0, .15, 0, 1.76, 1.66, .006, { color: '#e87a1e' }); k.collider(0, 0, 0, 1.85, 1.85, .06); });
  k.box('fabric', 72.75, y + .002, -15.25, 1.3, .012, 1.3, { ry: .1, color: '#c9b48a', cast: false }); k.prop('fire-extinguisher', 74.7, y, -15.5, { ry: -.4 }); pail(73.3, y, -15.6, '#6d7378', '#1c1c1d'); k.at(74.1, y, -13.4, .6, () => { k.box('paint', 0, 0, 0, .3, .52, .3, { color: '#3d6b4a', solid: true }); sign({ text: 'ROD OVEN\n120 C', bg: '#fff', fg: '#111', px: 420 }, 0, .34, .152, .2, .1); });
  for (const s of [0, 1]) rope([[70.75 - s * .06, .4, -17.45], [71.2, .05, -16.9], [71.55 + s * .06, .3, -16.35 - s * .05], [71.6 + s * .07, 8.9, -16.32 - s * .05], [71.75 + s * .05, y + .3, -16.2], [72.2, y + .04, -15.9 + s * .1], [73.1, y + .03, -15.0 + s * .2], [72.6 + s * .2, y + .03, -15.3]], .012 + s * .001, { mat: 'rubber', bend: .2, arc: 3, seg: 5 });
  // bolt-up station at K12
  bolts2(80.1, -6.05, y); k.prop('spider-box', 79.6, y, -8.2, { ry: 2 }); k.prop('cord', 80.2, y, -7.6, { pts: [[-.5, -.4], [.2, -.6], [.5, 0], [.15, .5], [-.25, .35], [.1, .1], [.35, .3]], color: ORG }); k.prop('gang-box', 78.3, y, 9.9, { ry: PI, label: 'REDHAWK\nBOLT UP', color: '#7a3b2a' }); mug(78.55, y + .84, 9.85); k.prop('tool-bag', 77.4, y, 9.8, { ry: .4 });
  k.box('cardboard', 77.95, y + .84, 9.95, .3, .06, .3, { ry: .2, color: '#d8b78c' }); // breakfast
  k.prop('cooler', 73, y, 3.1, { ry: HP }); drum(73.1, y, 4.0, '#7a3b2a', 'BANDING ONLY', HP); k.prop('first-aid-kit', 73, y, 5, { ry: HP });
  k.prop('lumber-stack', 79.2, y, -13.4, { ry: HP, len: 2.44, layers: 4 }); // dunnage for landings
  leaner('W301\nENDOSCOPY 1', 72.36, y, -7, HP); leaner('W303\nENDOSCOPY 2', 72.36, y, 2, HP); leaner('W305\nRECOVERY', 81.36, y, -16 + .02, HP);
  // a hole that is covered the way it should be, pour stop waiting to go on, leads, and lanyards nobody put away
  k.box('ply', 74.4, y, -9.7, .92, .019, .92, { ry: .04, color: '#eadbbd', solid: true }); k.decal({ text: 'HOLE\nDO NOT MOVE', fg: '#d4481a', px: 260, weight: 800 }, 74.4, y + .02, -9.7, .7, .42, { ry: -HP });
  for (let i = 0; i < 6; i++) k.at(84.4 + (R() - .5) * .1, y + .09 + i * .012, -15.0 + i * .03, 0, () => { k.box('galv', 0, 0, 0, 3.05, .003, .2, { color: '#d4d7d9' }); k.box('galv', 0, 0, -.1, 3.05, .145, .003, { color: '#c6cacc' }); }); for (const x of [83.3, 85.5]) k.box('lumber', x, y, -14.95, .09, .089, .5, { color: '#d9c6a4' }); k.collider(84.4, y, -15, 3.05, .26, .36);
  { const p = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * PI * 6, r = .3 + sin(i) * .025; p.push([75.4 + cos(a) * r, y + .02 + i * .0012, 9.0 + sin(a) * r]); } rope(p, .013, { mat: 'rubber', seg: 4, color: '#3a3d3f' }); }
  for (const [x, z, ry] of [[72.0, -10.2, HP], [72.0, 6.1, HP], [77.9, 11.02, 0]]) rope([[x, y + 1.05, z], [x + .03, y + .7, z + .06], [x + .01, y + .42, z + .12], [x + .05, y + .66, z + .17], [x, y + 1.05, z + .2]], .011, { mat: 'fabric', color: ['#e8352a', '#2f6fb5', '#e2a51e'][R() * 3 | 0], bend: .1, arc: 3, seg: 4 });
  k.push(72.36, y, 8.3, HP, -.27); k.prop('broom', 0, 0, 0, { color: '#2f6fb5' }); k.pop(); k.prop('radio', 78.0, y + .84, 9.7, { ry: 2.7 });
  // new cable on its reel, wedge clips
  k.at(79.4, y, 4.6, .5, () => { k.prop('cable-reel', 0, 0, 0, {}); });
}
const mug = (x, y, z) => { K.cyl('paper', x, y, z, .034, .1, { r2: .042, seg: 10, color: '#f3efe6', cast: false }); K.cyl('plastic', x, y + .1, z, .044, .012, { seg: 10, color: '#2a211c', cast: false }); };
function roofLevel() {
  const k = K; cable([71.95, -5.45], [71.95, 2.02], RF, { posts: [0, 3.6, 7.4] }); cable([81.05, -7], [81.05, 2.02], RF); cable([72, 2.02], [81, 2.02], RF, { posts: [0, 3, 6, 9] }); cable([72, -5.46], [75.35, -5.46], RF, { posts: [0, 3.3] }); cable([76.62, -7.0], [76.62, -5.46], RF, { posts: [0, 1.5] }); cable([76.62, -7.02], [81, -7.02], RF, { posts: [0, 2.2, 4.4] });
  k.ladder(75.98, F3, RF, -5.52, PI); for (const s of [-1, 1]) k.pipe('fabric', [75.98 + s * .2, RF + .12, -5.5], [75.98 + s * .5, RF + .02, -5.3], .008, { color: ORG, cast: false }); board({ text: 'TIE OFF\nON ROOF', bg: '#d21a20', fg: '#fff', px: 300 }, 75.35, F3 + 1.9, -5.42, .34, .26, PI);
  // the bundle that should not be there
  bundle(76.7, 12.965, 6.45, 6.1, { n: 12, dun: 0, tag: 'Roof 38 mm\nBundle R-03\n24 sheets', tilt: -.012, ry: .02 });
  k.prop('sign-post', 74, RF, .6, { ry: PI + .2, head: 'STOP', text: 'Joists not bridged south of line L\nKeep off' , bg: '#fff' }); pail(79.6, RF, -1, '#e8a21c'); for (let z = -5; z < 2; z += .92) for (const x of [73.5, 75, 76.5, 78, 79.5]) spot(x, z + .2, RF); spray(77.2, -2.4, RF, 'ROOF DRAIN RD-2', 1.4, .2, -HP, '#6db4ff');
  k.prop('cord', 78.6, RF, -3.4, { pts: [[-1.6, -1.8], [-1.2, -.6], [.2, .1], [.6, .8], [-.4, 1.1], [-.5, .4]], color: YEL });
}
// ----------------------------------------------------------------------------------------------------------------------------- ground
// Erection plan as the crew has marked it up: sequences coloured in, finished pieces ticked off
const PLAN = { key: 'sw-plan', px: 520, custom(g, w, h) {
  g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12); const X = (i) => w * .1 + i * w * .17, Z = (j) => h * .16 + j * h * .235; g.textAlign = 'center'; g.textBaseline = 'middle';
  const col = ['rgba(80,170,90,.3)', 'rgba(250,200,40,.35)', 'rgba(240,90,60,.3)']; for (let i = 0; i < 3; i++) { g.fillStyle = col[i]; g.fillRect(X(i), Z(0), X(1) - X(0), Z(3) - Z(0)); g.fillStyle = '#111'; g.font = `800 ${h * .045}px Arial`; g.fillText('SEQ ' + (i + 1), (X(i) + X(i + 1)) / 2, Z(3) + h * .035); }
  g.lineWidth = 4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(X(i), Z(0)); g.lineTo(X(i), Z(3)); g.stroke(); g.beginPath(); g.moveTo(X(0), Z(i)); g.lineTo(X(3), Z(i)); g.stroke(); } g.lineWidth = 2; for (let i = 0; i < 3; i++) for (const d of [1, 2]) { const x = X(i) + (X(1) - X(0)) * d / 3; g.beginPath(); g.moveTo(x, Z(0) + 5); g.lineTo(x, Z(3) - 5); g.stroke(); }
  g.font = `700 ${h * .05}px Arial`; for (let i = 0; i < 4; i++) { g.fillStyle = '#fff'; g.beginPath(); g.arc(X(i), h * .075, h * .036, 0, 7); g.fill(); g.lineWidth = 2; g.stroke(); g.fillStyle = '#111'; g.fillText(NX[i], X(i), h * .077); g.fillStyle = '#fff'; g.beginPath(); g.arc(w * .035, Z(i), h * .036, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#111'; g.fillText(NZ[i], w * .035, Z(i)); g.fillRect(X(i) - 6, Z(0) - 6, 12, 12); for (let j = 0; j < 4; j++) g.fillRect(X(i) - 6, Z(j) - 6, 12, 12); }
  g.strokeStyle = '#c8102e'; g.lineWidth = 5; g.beginPath(); g.ellipse((X(2) + X(3)) / 2, (Z(2) + Z(3)) / 2, w * .1, h * .15, 0, 0, 7); g.stroke(); g.fillStyle = '#c8102e'; g.font = `700 ${h * .042}px "Comic Sans MS", Arial`; g.fillText('TODAY', (X(2) + X(3)) / 2, (Z(2) + Z(3)) / 2); g.strokeStyle = '#1c8a4a'; g.lineWidth = 4; for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const x = (X(i) + X(i + 1)) / 2, z = (Z(j) + Z(j + 1)) / 2; g.beginPath(); g.moveTo(x - 12, z); g.lineTo(x - 3, z + 11); g.lineTo(x + 14, z - 14); g.stroke(); }
  g.textAlign = 'left'; g.fillStyle = '#111'; const tx = w * .68; g.font = `800 ${h * .055}px Arial`; g.fillText('E-202', tx, h * .1); g.font = `600 ${h * .032}px Arial`; ['ERECTION PLAN, L2 + L3', 'Riverbend General Hospital', 'Diagnostic wing', '', '1. Piece marks go at the', '   north or east end.', '2. Two bolts each end before', '   the hook lets go.', '3. Plumb before final bolting:', '   1 in 500.', '4. No deck bundle on joists', '   without bridging.', '5. Hook time 07:00 to 11:30.', '   Curtain wall has it after.'].forEach((t, i) => g.fillText(t, tx, h * (.16 + i * .047), w * .3)); g.strokeRect(tx - 8, h * .85, w * .3, h * .1); g.font = `700 ${h * .034}px Arial`; g.fillText('REDHAWK STEEL ERECTORS', tx, h * .885, w * .28); g.fillText('Rev 3   Seq 3   6 Oct 2026', tx, h * .925, w * .28);
} };
function ground() {
  const k = K, y = PAD; k.box('gravel', 85.5, -.45, -2.5, 29.4, .35, 29.4, { solid: true, uv0: 1 });
  // --- foreperson's corner beside the stair: erection plan, bolt chart, coffee
  k.at(70.3, y, 7.6, HP, () => { for (const x of [-.8, .8]) { k.box('lumber', x, 0, 0, .089, 2.05, .038, { color: '#e2d2b4', solid: true }); k.bar('lumber', [x, .05, -.7], [x, 1.2, -.03], .038, .089, { color: '#d9c6a4' }); } k.box('ply', 0, .85, .03, 1.75, 1.15, .019, {}); sign(PLAN, -.08, 1.45, .044, 1.36, .94); sign({ head: 'REDHAWK STEEL', headBg: '#7a2f1f', text: 'Lift plan and permits in box 1\nWind limit 32 km/h for deck\nRadio channel 6', bg: '#fff', px: 360, headH: .24 }, .74, 1.24, .046, .24, .46); k.box('paint', .74, 1.62, .06, .26, .3, .05, { color: '#3d4246' }); });
  k.prop('gang-box', 70.0, y, 5.5, { ry: -HP, label: 'REDHAWK\nBOX 1', color: '#7a3b2a' }); mug(69.95, y + .84, 5.2); k.prop('drawing-roll', 70.0, y + .84, 5.75, { ry: 1.3 }); k.prop('gang-box', 70.1, y, 10.1, { ry: -HP, label: 'REDHAWK\nRIGGING', color: '#7a3b2a', open: true }); k.prop('sling-set', 69.6, y, 12.2, { ry: -.9 }); drum(71.1, y, 11.6, '#4a5a66', 'STEEL ONLY', -.6);
  // --- bolt-up station: kegs by lot, lids on, tension calibrator on a stand
  k.at(75.4, y, -2.4, 0, () => { const L = [['3/4 x 2 1/4', 'LOT K118', 1], ['3/4 x 2 1/4', 'LOT K118', 1], ['3/4 x 2 3/4', 'LOT K121', 0], ['7/8 x 3', 'LOT M044', 1], ['3/4 x 2 3/4', 'LOT K121', 1]]; k.box('lumber', .1, 0, 0, 2.2, .09, .8, { color: '#cdb894', solid: true }); L.forEach(([s, lot, lid], i) => { const x = -.75 + (i % 3) * .55 + (i > 2 ? .22 : 0), z = i > 2 ? .22 : -.2; k.cyl('metal', x, .09, z, .17, .42, { seg: 14, color: ['#3b5d8a', '#3b5d8a', '#8a3b2a', '#3d6b4a', '#8a3b2a'][i], solid: true }); if (lid) k.cyl('metal', x, .51, z, .178, .025, { seg: 14, color: '#2a2c2e' }); else for (let q = 0; q < 14; q++) hex(x + (R() - .5) * .22, .45 + R() * .05, z + (R() - .5) * .22, .02, .03, R() < .5 ? '+y' : '+x', '#55565a'); sign({ text: `A325 ${s}\n${lot}`, bg: '#fff', fg: '#111', px: 460 }, x, .33, z + .173, .16, .1); }); });
  k.at(77.7, y, -3.0, .3, () => { for (const [a, b] of [[-.3, -.2], [.3, -.2], [-.3, .2], [.3, .2]]) k.box('steelGrey', a, 0, b, .06, .86, .06, { color: '#4c5257' }); k.box('steelGrey', 0, .86, 0, .76, .04, .56, { color: '#4c5257' }); k.collider(0, 0, 0, .76, .9, .56); k.cyl('paint', -.1, 1.05, -.06, .13, .11, { rx: HP, seg: 18, color: '#2f6fb5' }); k.box('paint', -.1, .9, 0, .3, .04, .14, { color: '#2f6fb5' }); hex(-.1, 1.05, .055, .03, .035, '+z', '#8b8d90'); k.cyl('paint', .17, 1.14, -.02, .085, .04, { rx: HP, seg: 18, color: '#1b1c1e' }); k.pipe('steelGrey', [.03, 1.05, -.01], [.14, 1.1, -.0], .012, { seg: 6 }); sign({ key: 'sw-gauge', px: 900, custom(g, w, h) { g.fillStyle = '#f8f7f2'; g.beginPath(); g.arc(w / 2, h / 2, w * .48, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 3; for (let i = 0; i <= 20; i++) { const a = PI * (.75 + i * .075), l = i % 5 ? .42 : .37; g.beginPath(); g.moveTo(w / 2 + cos(a) * w * .46, h / 2 + sin(a) * h * .46); g.lineTo(w / 2 + cos(a) * w * l, h / 2 + sin(a) * h * l); g.stroke(); } g.strokeStyle = '#c8102e'; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + cos(PI * 1.35) * w * .4, h / 2 + sin(PI * 1.35) * h * .4); g.stroke(); g.fillStyle = '#111'; g.font = `700 ${h * .14}px Arial`; g.textAlign = 'center'; g.fillText('kN', w / 2, h * .76); } }, .17, 1.14, .0225, .155, .155); spud(-.25, .905, .15, .4); for (let i = 0; i < 5; i++) hex(.05 + i * .06, .9, .17 + (i % 2) * .03, .018, .06, '+y', '#55565a'); sign({ text: 'TENSION CALIBRATOR\nCal due 14 JAN 2027', bg: '#fff', fg: '#111', px: 460 }, .0, .8, .285, .36, .1); });
  k.prop('tool-bag', 78.6, y, -2.6, { ry: 1 }); k.prop('cylinder-cart', 74.0, y, 8.8, { ry: PI }); k.prop('welder', 70.6, y, -17.7, { ry: .1 }); k.prop('spider-box', 73.6, y, .9, { ry: 1.1 }); k.prop('cooler', 73.2, y, 5.4, { ry: HP }); k.prop('fire-extinguisher', 72.9, y, 3.0, { ry: HP });
  // --- fireproofing mock-up, bay J to K: one beam, one girder end and the overspray that comes with it
  const FP = (axis, a, b, at, tos, s) => { const t = .028, u = (x0, x1, y0, y1, w) => axis === 'x' ? k.boxMM('fireproof', x0, y0, at - w / 2, x1, y1, at + w / 2, {}) : k.boxMM('fireproof', at - w / 2, y0, x0, at + w / 2, y1, x1, {}); u(a, b, tos - s.d - t, tos - s.d + s.tf + t, s.b + t * 2); u(a, b, tos - s.d + s.tf + t, tos - s.tf - t, s.tw + t * 2); u(a, b, tos - s.tf - t, tos - .002, s.b + t * 2); }; FP('z', -15.2, -11.2, 75, T2, I); FP('x', 73.6, 77.2, -16, T2, G); k.boxMM('fireproof', 71.815, 2.6, -16.185, 72.185, 3.86, -15.815, {});
  for (let i = 0; i < 60; i++) { const s = .06 + R() * .3, x = 73.4 + R() * 3.6, z = -15.8 + R() * 5.6; k.box('fireproof', x, T2 - .005 - R() * .004, GZ[0] + (floor((z - GZ[0]) / FL) + .7) * FL, s, .004, .1, { cast: false }); } for (let i = 0; i < 26; i++) k.box('fireproof', 74.4 + R() * 1.4, y + .012, -15 + R() * 4.2, .03 + R() * .09, .008 + R() * .03, .03 + R() * .08, { ry: R() * 3, cast: false });
  k.box('poly', 75, y + .004, -13.2, 3.4, .006, 4.8, { ry: .03 }); for (const [x, z] of [[73.4, -15.3], [76.7, -11.1], [73.4, -11.0], [76.7, -15.4]]) k.box('block', x, y + .01, z, .39, .19, .19, { ry: R() * 2 }); board({ head: 'FIREPROOFING MOCK-UP', headBg: '#8c1f22', text: 'Beam, 2 h, 28 mm\nDo not touch before review\nEmbergard, 1 Oct', bg: '#fff', px: 380 }, 75, 2.9, -11.1, 1.0, .5); for (const s of [-1, 1]) k.pipe('rebar', [75 + s * .35, 3.15, -11.1], [75 + s * .08, T2 - I.d, -11.2], .002, { seg: 3 });
  // --- under-slab rough-in: this is where you can already read the rooms
  const stub = (x, z, h, r, color, mat = 'plastic') => { k.pipe(mat, [x, y - .02, z], [x, y + h, z], r, { seg: 9, color }); k.cyl('tarp', x, y + h - .05, z, r + .006, .06, { seg: 9, color: '#d8403a' }); };
  for (const [x, z, h, r, c] of [[84.2, 5.0, .45, .055, '#f2f2ee'], [84.6, 5.05, .4, .03, '#f2f2ee'], [85.3, 5.0, .42, .055, '#f2f2ee'], [87.2, 4.9, .35, .055, '#3f7d4a'], [76.2, 4.6, .4, .055, '#f2f2ee'], [76.6, 4.6, .36, .03, '#f2f2ee']]) stub(x, z, h, r, c); for (let i = 0; i < 6; i++) stub(82.8 + (i % 3) * .1, -4.6 + floor(i / 3) * .1, .5 + (i % 3) * .05, .024, '#8d9296'); for (let i = 0; i < 4; i++) stub(86.8 + i * .11, -10.6, .48 + (i % 2) * .06, .03, '#ff8a1f');
  k.box('lumber', 86.97, y + .3, -10.68, .7, .089, .038, { color: '#e2d2b4' }); for (const x of [86.66, 87.28]) k.box('lumber', x, y - .02, -10.7, .038, .5, .038, { color: '#e2d2b4' });
  const W = '#f5f5f0'; line(81.6, -15.6, 81.6, -3.9, W); line(72.4, -3.9, 89.5, -3.9, W); line(72.4, -1.45, 89.5, -1.45, W); line(81.6, -1.45, 81.6, 10.6, W); line(85.6, -15.6, 85.6, -3.9, W); line(86, -1.45, 86, 10.6, W);
  for (const [t, x, z, w] of [['W101 X-RAY 1', 83.6, -8.8, 1.7], ['W102 X-RAY 2', 87.6, -7, 1.7], ['W104 CONTROL', 74.4, -5.0, 1.7], ['W107 ULTRASOUND', 83.9, 2.2, 2], ['W109 WAITING', 78.5, 6.2, 1.9], ['CORRIDOR', 80, -2.7, 1.3], ['FD', 87.2, 5.3, .3], ['LAV', 84.4, 5.4, .4], ['PANEL LP-W1', 82.9, -5.1, .9], ['TABLE POWER + DATA', 87, -11.1, 1.4]]) spray(x, z, y, t, w, .3, z > 4 ? 0 : -.0, t.length < 5 || /PANEL|TABLE/.test(t) ? '#ff8a1f' : W);
  // the plumber's bench and what the slab crew has already dropped off
  k.at(84.7, y, 8.2, .12, () => { for (const x of [-1, 1]) { for (const s of [-1, 1]) { k.bar('lumber', [x - .02, 0, s * .3], [x, .72, s * .04], .038, .089, { color: '#dcc9a3' }); k.bar('lumber', [x + .3, 0, s * .3], [x + .28, .72, s * .04], .038, .089, { color: '#dcc9a3' }); } k.box('lumber', x + .14, .72, 0, .5, .089, .089, { color: '#cdb894' }); } for (let i = 0; i < 5; i++) k.pipe('plastic', [-1.5 + R() * .1, .866 + (i > 2 ? .1 : 0), -.12 + (i % 3) * .118 + (i > 2 ? .06 : 0)], [1.55 + R() * .1, .866 + (i > 2 ? .1 : 0), -.12 + (i % 3) * .118 + (i > 2 ? .06 : 0)], .055, { seg: 9, color: '#f2f2ee', caps: true }); k.collider(.14, 0, 0, 2.6, 1, .6); for (const [x, c] of [[-.3, '#6a3f8f'], [-.12, '#e6b400']]) { k.cyl('paint', x, 0, .55, .05, .12, { seg: 10, color: c }); k.cyl('metal', x, .12, .55, .03, .02, { seg: 8 }); } });
  board({ head: 'UNDERSLAB ROUGH-IN', headBg: '#17486b', text: 'Water test 8 Oct, 09:00\nNo vapour barrier until signed', bg: '#fff', px: 420 }, 85.9, y + .55, 6.4, .8, .46, 0); for (const s of [-1, 1]) k.box('lumber', 85.9 + s * .3, y, 6.375, .038, .8, .038, { color: '#e2d2b4' });
  k.prop('pallet', 79.2, y, 8.9, { ry: .06 }); for (let i = 0; i < 3; i++) k.cyl('poly', 79.2, y + .28 + (i === 2 ? .23 : 0), 8.62 + (i === 2 ? .14 : i * .28), .135, 1.5, { rz: HP, seg: 14, color: '#f4d24a' }); k.collider(79.2, y, 8.9, 1.5, .7, .9); sign({ text: 'VAPOUR BARRIER 15 MIL\nFor the slab. Not a tarp.', bg: '#fff', fg: '#111', px: 420 }, 79.2, y + .3, 9.055, .5, .16);
  k.prop('laser-level', 82.7, y, -12.9, { ry: .4 }); k.prop('gravel-pile', 87.3, y, -14.3, { ry: .5, r: 1 }); k.push(86.95, y + .22, -13.95, .5, -.16, .1); k.prop('shovel', 0, 0, 0, { solid: false }); k.pop(); k.prop('floor-drain', 87.2, y + .1, 4.9, { covered: true });
  k.prop('total-station', 75.6, GRADE, 12.95, { ry: 2.6 }); k.prop('hardhat', 71.05, y + .86, 5.55, { ry: 1, color: '#7a3b2a' });
  // --- controlled zone round sequence 3: three sides closed, the south side is on the ground
  k.prop('tape-run', 94.5, y - .05, -17.6, { len: 9.5, color: 'danger' }); for (const z of [-12.6, -3.2]) k.at(101.2, y - .05, z, HP, () => k.prop('tape-run', 0, 0, 0, { len: 8.8, color: 'danger' })); k.at(101.2, y - .05, 6.4, HP, () => k.prop('tape-run', 0, 0, 0, { len: 8, color: 'danger' })); for (const [z, l] of [[-11.6, 7.6], [-2.6, 7.4], [6.4, 7.4]]) k.at(88.7, y, z, HP, () => k.prop('tape-run', 0, 0, 0, { len: l, color: 'danger' }));
  k.prop('sign-post', 88.4, y, 1.6, { ry: -HP, head: 'DANGER', text: 'Steel erection overhead\nConnectors at work\nKeep out' });
  const drop = (pts, w = .075) => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], L = hypot(b[0] - a[0], b[1] - a[1]); k.box('plastic', (a[0] + b[0]) / 2, y + .004 + (i % 2) * .008, (a[1] + b[1]) / 2, L + .02, .003, w, { ry: Math.atan2(-(b[1] - a[1]), b[0] - a[0]), rx: (R() - .5) * .3, color: '#d21a20', cast: false }); } }; drop([[89.2, 11.75], [90.1, 11.95], [90.9, 11.7], [91.8, 12.2], [92.9, 12.35], [93.6, 11.9], [93.9, 12.5]]); drop([[95.6, 12.75], [96.5, 12.4], [97.2, 12.8], [98.3, 12.35], [99.4, 12.5], [100.2, 11.9]]);
  k.box('lumber', 92.2, GRADE + .02, 12.55, 1.06, .038, .038, { ry: .5, color: '#e2d2b4' }); k.box('lumber', 97.6, GRADE + .02, 12.2, 1.06, .038, .038, { ry: -.7, color: '#e2d2b4' }); for (let i = 0; i < 3; i++) { k.box('rubber', 96.4, GRADE + .02 + i * .07, 12.9, .36, .03, .36, { ry: i * .3, color: '#26282a' }); k.cyl('plastic', 96.4, GRADE + .05 + i * .07, 12.9, .135, .045, { r2: .125, seg: 12, color: '#ff6a13' }); } k.prop('cone', 96.4, GRADE + .23, 12.9, { ry: .4 }); k.at(95.9, GRADE + .035, 12.0, .7, () => { k.push(0, 0, 0, 0, HP); k.box('aluminium', 0, -.38, 0, .6, .76, .004, {}); k.box('galv', 0, -1.4, .02, .05, 1.8, .04, {}); k.pop(); }); sign({ head: 'DANGER', headBg: '#c4141c', text: 'Steel erection overhead\nKeep out', bg: '#fff', px: 380 }, 95.9, GRADE + .044, 12.0, .56, .7, .7, { rx: -HP });
  // --- deck bundles for sequence 3 on the west side, on dunnage, tarped nothing: they go up this week
  k.at(69.7, GRADE, -10.9, HP, () => { bundle(0, 0, -.7, 9, { n: 8, tag: 'Seq 3  L2\nBundle D2-11', flutes: 3 }); bundle(0, 0, .55, 9, { n: 9, tag: 'Seq 3  L2\nBundle D2-12', flutes: 3 }); bundle(.05, DK + .09 + 9 * .0165, .55, 9, { n: 7, tag: 'Seq 3  L3\nBundle D3-11', flutes: 3 }); });
}
// Next picks on dunnage south-east of the wing, first pick nearest the crane, piece marks readable from the aisle
function laydown() {
  const k = K, T = SIM.terrain?.height, gy = (x, z) => T ? T(x, z) : GRADE; const rows = [[13.6, [['COL M14', C, 1]]], [14.8, [['G2-12', G.d], ['B2-26', I.d]]], [16.1, [['B2-35', I.d], ['B2-36', I.d], ['B2-34', I.d]]], [17.6, [['G3-09', G.d], ['B3-27', I.d]]], [18.9, [['G3-12', G.d], ['B3-28', I.d], ['B3-29', I.d]]]]; let n = 1;
  for (const [z, L] of rows) { const y = max(gy(98.5, z), gy(102, z), gy(105.6, z)), w = L.length * .42; for (const x of [98.6, 102, 105.4]) { k.box('lumber', x, y - .06, z, .14, .2, max(.9, w + .3), { color: tint('#c9b48c', .25) }); k.box('lumber', x + .02, y + .14, z, .09, .04, max(.8, w + .2), { color: tint('#e2d2b4', .2) }); } const t = y + .18; k.collider(102, y, z, 9, .75, w); L.forEach(([m, d, col], i) => { const Z = z + (i - (L.length - 1) / 2) * .4, c = mill(); if (col) { k.ibeam('steelGrey', [97.2, t + .155, Z], [106.6, t + .155, Z], .305, C, { tf: .02, tw: .014, color: c }); k.box('steelGrey', 97.18, t - .1, Z, .038, .52, .52, { color: '#8f867f' }); mark(m, 99.4, t + .155, Z + .01, 0, .9, .18); mark(m, 99.4, t + .155, Z - .01, PI, .9, .18); } else { const s = d > .5 ? G : I; beam('x', 97.6, 106.2, Z, t + d, s, { solid: false, color: c }); for (const [u, q] of [[97.6, 1], [106.2, -1]]) for (let b = 0; b < 4; b++) hole(u + q * .05, t + d - .13 - b * .075, Z, '+z', s.tw); mark(m, 105.1, t + d * .52, Z + s.tw / 2 + .003, 0, .7, .17); mark(m, 105.1, t + d * .52, Z - s.tw / 2 - .003, PI, .7, .17); } });
    sign({ text: 'PICK ' + n++, bg: ORG, fg: '#111', px: 260 }, 97.0, y + .5, z, .3, .16, -HP, { back: true }); k.box('lumber', 97.02, y - .05, z, .038, .66, .038, { color: '#e2d2b4' }); }
  k.prop('sign-post', 96.6, gy(96.6, 20.3), 20.3, { ry: -HP * .6, head: 'STEEL SHAKE-OUT', text: 'Erection order. Do not move, borrow or stack on these.', bg: '#fff' }); k.box('wood', 103.3, gy(103, 20) + .0, 20.1, 1.6, .14, .14, { ry: .4 }); bolts2(100.4, 12.7, GRADE + .01);
}
// ----------------------------------------------------------------------------------------------------------------------------- people
function people() {
  const k = K, S = 'structural-steel', w = (d) => k.npc({ trade: S, ...d });
  w({ id: 'steel-jo', name: 'Jo Lafleur', role: 'Steel foreperson', company: 'Redhawk Steel Erectors', at: [71.35, PAD, 8.15], yaw: 100, anim: 'point', look: { gender: 'f' }, talkLine: 'Sequence 3 today. If it is not on that plan, it does not go up.' });
  // raising gang: two connectors on the steel, one hooker-on at the shake-out
  w({ id: 'steelwing-conn1', name: 'Dale', role: 'Connector', at: [97.85, T3 - .45, -16], yaw: -90, anim: 'sit', tool: 'wrench', floating: true, solid: false, ppe: { harness: true }, talkLine: 'Tied off here, two bolts in, then the hook goes back.' });
  w({ id: 'steelwing-conn2', name: 'Travis', role: 'Connector', at: [95.4, T3, -7], yaw: -75, anim: 'point', tool: null, floating: true, solid: false, ppe: { harness: true }, talkLine: 'Two minutes. I only came across for a drift pin.' });
  w({ id: 'steelwing-hook', name: 'Marisol', role: 'Hooker-on', at: [100.6, GRADE, 15.45], yaw: 20, anim: 'signal', look: { gender: 'f' }, talkLine: 'Next pick is the column. Stay out from between the beams, please.' });
  // bolt-up crew on splice K12
  w({ id: 'steelwing-bolt1', name: 'Kofi A.', role: 'Bolting crew', at: [80.22, F3, -7.1], yaw: -90, anim: 'kneel', tool: 'drill', talkLine: 'Snug the whole joint first. Then mark. Then turn.' });
  w({ id: 'steelwing-bolt2', name: 'Shay', role: 'Bolting crew', at: [81.85, F3, -6.75], yaw: 75, anim: 'hammer', tool: 'wrench', talkLine: 'I hold the head, he turns the nut. Swap at coffee.' });
  // welder and fire watch at J11
  w({ id: 'steelwing-weld', name: 'Bram', role: 'Structural welder', at: [72.72, F3, -15.55], yaw: 60, anim: 'weld', talkLine: 'Do not look at the arc. Look at the weld after.' });
  k.npc({ id: 'steelwing-watch', name: 'Lupe', role: 'Fire watch', trade: S, at: [75.2, F3, -14.7], yaw: 55, anim: 'idle', look: { gender: 'f' }, talkLine: 'Thirty minutes after the last rod, I am still standing here. That is the job.' });
  // decking crew and stud welder
  w({ id: 'steelwing-deck1', name: 'Anton', role: 'Decking crew', at: [84.4, F3, -3.4], yaw: 160, anim: 'kneel', tool: 'drill', talkLine: 'Every sheet gets tacked before the next one comes off the bundle.' });
  w({ id: 'steelwing-deck2', name: 'Ness', role: 'Decking crew', at: [83.6, F3, -13.6], yaw: 180, anim: 'carry', path: [[83.6, F3, -13.6], [83.9, F3, -5.2]], pause: 5, pathSpeed: .9, look: { gender: 'f' }, talkLine: 'Coming through with pour stop. Watch your shins.' });
  w({ id: 'steelwing-stud', name: 'Oleg', role: 'Stud welder', at: [84.55, F2, -1.55], yaw: 40, anim: 'kneel', tool: 'drill', talkLine: 'You want a full ring of weld round the foot. No ring, I hit it with the hammer.' });
  // somebody else's shortcut
  k.npc({ id: 'steelwing-walker', name: 'Perry', trade: 'plumbing', at: [94.7, PAD, 10.4], yaw: 0, anim: 'walk', path: [[94.7, PAD, 14.2], [94.5, PAD, 1.2], [94.6, PAD, -4.5]], pause: 2, pathSpeed: 1, talkLine: 'It is the quick way to the gate. Nobody stopped me.' });
  // what holds the first connector, and what does not hold the second
  k.at(98.84, 10.02, -16, 0, () => { k.box('fabric', 0, -.04, 0, C + .03, .08, C + .03, { color: '#e2a51e' }); k.pipe('galv', [-.17, 0, 0], [-.24, .02, 0], .014, { seg: 6 }); k.box('paint', -.29, -.08, 0, .1, .2, .13, { color: ORG }); }); k.pipe('galv', [98.5, 10.0, -16], [97.72, 9.74, -16], .0035, { seg: 4 });
  const line = (x0, x1, z) => { for (const x of [x0, (x0 + x1) / 2, x1]) { k.box('galv', x, T3, z + .02, .045, 1.05, .045, { color: '#e2a51e' }); k.box('paint', x, T3 - .02, z, .12, .04, G.b + .05, { color: '#3d4246' }); } for (let i = 0; i < 2; i++) k.pipe('galv', [x0 + (x1 - x0) * i / 2, T3 + 1.02, z + .02], [x0 + (x1 - x0) * (i + 1) / 2, T3 + 1.02, z + .02], .0065, { seg: 4 }); flag(x0 + 1.4, T3 + 1.01, z + .02, 0); flag(x1 - 1.6, T3 + 1.01, z + .02, 0); }; line(90.5, 98.5, -7.09); line(90.5, 97.0, -16.09);
  // his own lanyard: from the back ring down and up again to the hip
  rope([[95.27, 10.3, -6.93], [95.12, 10.15, -6.86], [95.1, 9.62, -6.82], [95.22, 9.42, -6.8], [95.33, 9.6, -6.83], [95.38, 9.92, -6.86]], .009, { mat: 'fabric', color: '#e8352a', bend: .12, arc: 4, seg: 5 }); k.box('galv', 95.38, 9.9, -6.86, .03, .08, .02, {});
  // what the connectors work with, left on the flange
  spud(93.0 - .02, T2 - .3, -6.62, -.25, 0, .5); pail(90.6, T3, -16.02, '#6d7378', '#3a3b3d', { solid: false }); k.box('fabric', 98.6, 8.45, -6.6, .22, .3, .16, { color: '#c49a5a' }); k.pipe('galv', [98.6, 8.75, -6.6], [98.66, 9.02, -6.72], .006, { seg: 4 });
}
// ----------------------------------------------------------------------------------------------------------------------- things to read
const T = 'trade-structural-steel';
const READ = [
  { id: 'steelwing-plan', at: [70.6, 1.45, 7.6], r: 2.6, label: 'Read the erection plan', icon: 'doc', learn: ['process-steel-erection', T], title: 'Erection plan E-202, revision 3', kicker: 'Redhawk Steel Erectors',
    body: 'Three colours, three sequences. Sequence 1 is plumbed, bolted and decked. Sequence 2 is being decked. Sequence 3 is what the crane is here for today: column M14 first, then the girders that tie it in, then the infill beams, working away from the finished frame so every new piece has something stiff to lean on.\n\nEvery piece has a mark. B2-31 is beam 31 of Level 2. The mark goes at the north or the east end, so you can tell from the ground whether a beam is the right way round.\n\nWho is next: concrete on Level 2, once the studs, mesh and pour stops are signed off. Then fireproofing from below, before any trade hangs anything.' },
  { id: 'steelwing-anchors', at: [99, .15, 11], r: 2.3, label: 'Check the anchor rod survey', icon: 'target', learn: ['process-anchor-rod-survey', 'trade-survey'], title: 'Pier M14, waiting for its column', kicker: 'Bea Lindqvist, 5 Oct',
    body: 'The plywood is the template that held the four rods while the pier was poured. Bea has measured them: 3 mm east, 2 mm north, height good. The rods are capped so nobody trips and lands on one.\n\nSteel cannot move sideways to suit a bad rod. If the survey comes back out of tolerance it goes to the engineer before the truck is loaded, never to somebody with a torch and a bigger hole.\n\nThe shim packs set the height. They go in before the column, not after.' },
  { id: 'steelwing-guy', at: [82.3, .75, 2.2], r: 2.2, label: 'Read the turnbuckle tag', icon: 'wrench', learn: ['process-plumbing-the-frame', T], title: 'Plumbing cable, line L, 12 to 13', kicker: 'Tag 14, set 2 Oct',
    body: 'Two cables make an X. Tighten one and the frame moves west, tighten the other and it comes back. The surveyor calls it, the ironworker turns it.\n\nReadings on the tag: column L12 is 6 mm east in 10.2 m, column L13 is 9 mm west. The limit is 1 in 500, about 20 mm. Both good.\n\nThe cables stay until the bolts are tensioned, the moment welds are done and the deck is fastened down. Do not take one out because it is in the way of your lift.' },
  { id: 'steelwing-kegs', at: [75.5, .5, -2.4], r: 2.2, label: 'Read the bolt keg labels', icon: 'doc', learn: ['process-high-strength-bolting', T], title: 'Bolt kegs, sorted by lot', kicker: 'A325, tested as sets',
    body: 'Bolt, nut and washer are tested together as one lot and they stay together. Mix lots and the test certificate means nothing.\n\nThe lids matter. These bolts are lightly oiled so the turn goes into stretching the bolt and not into friction. A keg left open in the rain is a keg of bolts that feel tight and are not. One lid is off here. Put it back and say so to the crew.' },
  { id: 'steelwing-calibrator', at: [77.7, 1.05, -3], r: 2, label: 'Tension a test bolt', icon: 'wrench', learn: ['process-high-strength-bolting'], test: true },
  { id: 'steelwing-stud', at: [78, 4.65, -4.4], r: 2.3, label: 'Look at the bent stud', icon: 'eye', learn: ['process-shear-studs', T], title: 'Stud bend test', kicker: 'Level 2, yellow circle',
    body: 'This stud was hit with a hammer on purpose. If the weld ring at the foot is not complete, the inspector bends the stud over by the angle the welding code gives. It stays in place if the weld holds. A bad weld snaps off.\n\nTwo test studs at the start of every shift prove the settings before the first real one. After that you listen: ring means good, thud means look closer.\n\nThe studs lock the slab and the beam together so they work as one deeper member. Without them the beam is not strong enough for the floor it is meant to carry.' },
  { id: 'steelwing-bundle', at: [87.2, 9.4, .95], r: 2.6, label: 'Read the deck bundle tag', icon: 'doc', learn: ['process-metal-deck', 'machine-mobile-crane'], title: 'Bundle D3-07, landed properly', kicker: 'Level 3, line L',
    body: 'This is what a good landing looks like. The bundle runs across four beams, close to the girder on line L, on timbers so the slings come out and the wind has nothing to get under. One band stays on until the last few sheets.\n\nThe tag says where it goes: sequence 2, Level 3, twelve sheets. Bundles are packed in the order the sheets are laid. Land the wrong one and the crew carries nine metre sheets across open steel to sort it out.\n\nThe orange box on line 13 is the next landing zone.' },
  { id: 'steelwing-sfrm', at: [75, 2.4, -11.1], r: 2.6, label: 'Read the fireproofing mock-up', icon: 'doc', learn: ['trade-fireproofing', T], title: 'Fireproofing mock-up', kicker: 'Embergard, 1 Oct',
    body: 'One beam sprayed early so the architect and the inspector can agree on thickness and finish before the crew does the whole wing. It needs 28 mm for two hours. A pin gauge proves it.\n\nThe steel has no primer here for a reason: the spray sticks better to bare mill scale. The roof joists are primed because they will not be sprayed.\n\nLook at the mess on the deck and the gravel. That is why ductwork and wiring stay out until the spray is done, and why clips and hangers go on first. Anything scraped off later has to be patched.' },
  { id: 'steelwing-ut', at: [80.9, 10.45, -15.9], r: 2.4, label: 'Read the weld inspection mark', icon: 'check', learn: ['process-weld-inspection', T], title: 'Splice J12, ultrasonic test passed', kicker: 'Third party inspector, 5 Oct',
    body: 'Yellow paint stick on the column: test method, joint, date, initials. The report with the same joint number is in the quality file. Backing, tabs and lifting lugs are off and the face is ground.\n\nVisual inspection comes first and costs almost nothing. Ultrasonic comes after the weld has cooled, because some cracks turn up hours later.\n\nCompare it with M12 at the south-east corner.' },
];
function reading() {
  for (const d of READ) K.interact({ id: d.id, at: d.at, r: d.r, label: d.label, icon: d.icon, use: (sim) => { for (const t of d.learn) sim.score?.learn?.(t); if (d.test) return calibrate(sim); sim.ui.modal({ title: d.title, kicker: d.kicker, body: d.body }); } });
}
// Tension calibrator: the player turns the nut and stops where they think it is right
function calibrate(sim) {
  const h = sim.ui.h, need = 125, at = (t) => t <= 60 ? t * .75 : 45 + 110 * (1 - Math.exp((60 - t) / 55)); let turn = 0; const val = h('b', { style: { font: '700 34px/1 var(--head)' } }), txt = h('p'), bar = h('div'); // turn in degrees past finger tight, tension in kN
  const show = () => { const kn = round(at(turn)); val.textContent = `${kn} kN at ${turn} degrees`; bar.replaceChildren(sim.ui.meter(kn, 180, kn >= need ? 'good' : '')); txt.textContent = turn === 0 ? 'Finger tight. Nothing is holding yet.' : turn < 60 ? 'Taking up the slack. The plates are still moving.' : turn === 60 ? 'Snug: the plates are touching. This is where the crew draws the match mark.' : kn < need ? 'Past snug, still short of the minimum. By hand it already feels tight.' : turn < 180 ? 'Over the minimum. Keep going to the mark, that is where the margin is.' : turn === 180 ? 'A third of a turn past snug, well over the minimum. Stop here.' : 'More turn hardly adds pull now. The bolt is only stretching.'; };
  show(); sim.ui.modal({ title: 'Tension a test bolt', kicker: '3/4 A325, lot K118. Minimum for the job is 125 kN', body: [h('p', null, 'The calibrator squeezes a bolt from today\'s keg and reads the real pull in it. Every lot is tried here before the crew goes up.'), val, bar, txt], actions: [{ label: 'Turn 30 degrees', keep: true, onClick: () => { turn = min(210, turn + 30); show(); } }, { label: 'Back off', keep: true, onClick: () => { turn = 0; show(); } }, { label: 'Done', kind: 'primary' }] });
}

// ------------------------------------------------------------------------------------------------------------------------------- zone
// Few draw calls: one chunk for the whole wing, and shadows decided per material instead of per piece
const CAST = new Set(['steelGrey', 'steelRed', 'galv', 'paint', 'lumber', 'metal', 'plastic', 'poly']);
export default {
  id: 'steelwing',
  init(sim) {
    sim.zones.define({
      id: 'steelwing', name: 'Diagnostic wing', blurb: 'Structural steel erection', exterior: true, lazy: false, drawDistance: 60, priority: 1, ambience: 'steel',
      bounds: { min: [67.5, -1.5, -18.6], max: [107.2, 17, 20.8] }, light: { exposure: 1, hemi: 1, sun: 1 },
      build(k) {
        K = k; R = k.rand; SIM = sim; const base = k._buf; k._buf = function (mat, x, z, cast, shell) { return base.call(this, mat, 1, 1, CAST.has(mat) && (mat !== 'steelGrey' || cast), shell); };
        try { for (const f of [frame, bases, guys, stairs, level2, level3, roofLevel, ground, laydown, people, reading]) f(); for (const d of DEFICIENCIES) k.deficiency({ ...d }); } finally { K = R = null; }
      },
    });
  },
};
