// LEVEL 5 (y 18). Stripped on Monday 5 October 2026 and standing on reshores.
//
// Story of the day, Tuesday 6 October 2026
//  - Pour 13 above grids 1 to 4 is 12 days old. Its forms came down yesterday and reshores went straight back in to drawing RS-05.
//  - Two areas still stand on their original shoring: pour 13B (north side, grid 3 to 4.7, placed Saturday, three days old) and everything
//    east of the joint at x 33.6, which carries the Level 6 deck for pour 14 on Thursday at 05:00. Nobody touches those.
//  - Stonepath stacks tables and plywood in the south-west bays to fly up for pour 15. Bea lays out the first priority walls: shafts and corridors.
//  - One core is being drilled for the medication room, the riser crew sets pipe in the shaft, Ola sprays the fireproofing mock-up,
//    Queenie runs the test cylinders, and last night's rain dripped in through the shaft opening and the construction joint.
// The Level 6 deck itself (plywood, joists, bearers down to y 21.822) is built by zone_l6.js. This file owns the shoring under it.
//
// Plan (x east, z south): corridor N z 10.2..12.9, corridor S z 23.1..25.8, corridor W x 6..8.7, corridor E x 45.3..48, hoist aisle x 15.2..19 z 26..36.
// Everything inside build() is relative to the slab: k.push(0, Y, 0). Gameplay points use world coordinates through at().
import * as THREE from '../../vendor/three.js';
import { LEVELS } from '../config.js';
import { timberGuard } from './structure.js';

const Y = LEVELS.l5.y, H = 4.2, PI = Math.PI, { sin, cos, abs, min, max, round, hypot, atan2 } = Math;
const W = (x, y, z) => [x, Y + y, z];
const CHALK = '#2f62b8', ORANGE = '#f0561c', PINK = '#f0358f', WHITE = '#f1f1ec', RED = '#cf1f22', GREEN = '#1c8a4a', INK = '#17191b';
const HAND = '"Chalkboard SE","Segoe Print","Comic Sans MS",Barlow,sans-serif', COND = '"Barlow Condensed","Arial Narrow",Arial,sans-serif';

// ---- deficiencies ----------------------------------------------------------------------------------------------------------------------
const D = (id, title, kind, category, severity, trade, roles, at, r, look, answers, action, why, fix, spec) => ({ id, title, kind, category, severity, trade, roles, at, r, look, answers: answers.map((t) => (t[0] === '*' ? { t: t.slice(1), ok: true } : { t })), action, why, fix, ref: { spec } });
export const DEFICIENCIES = [
  D('l5-reshore-removed', 'Reshore taken out of the pattern', 'hazard', 'safety', 3, 'formwork', ['superintendent', 'field-coordinator', 'hse'], W(16.875, .25, 5.6), 1.1,
    'Room 5103, third row in from the north edge. Compare the posts with drawing RS-05.',
    ['The bay is only waiting for paint', '*One post is lying on the slab and its spot in the pattern is empty', 'The posts are too close together for the drywall crew'], 'stop-work',
    'Level 6 is 12 days old and still gaining strength. The posts share its weight, and the weight of the next pour, with the floors below. Take one away and the slab spans further than the engineer checked.',
    'Keep people out of the bay and call Stonepath and the structural engineer. The post goes back on its paint mark, snug and plumb, only after Brightwater says how. Then find out who moved it and why.', 'Reshoring drawing RS-05 and concrete formwork section'),
  D('l5-honeycomb', 'Honeycomb patched before anyone looked at it', 'deficiency', 'quality', 2, 'concrete', ['qaqc', 'project-coordinator', 'field-coordinator'], W(27, .42, 9.36), .7,
    'South face of the column at grid B/4, from the slab to knee height.',
    ['*Voids at the base, half hidden under a skim of patch nobody approved', 'Dirt from the formwork that will wash off', 'A normal cold joint between two pours'], 'ncr',
    'The base of a column carries the most load and holds the lap splice. A skim coat hides how deep the voids go and can fall off later. Nobody can accept what nobody measured.',
    'Raise a non-conformance report with photos and the grid. The engineer decides: chip to sound concrete, look at the bars, then form and pour an approved repair mortar. Stop anyone from patching first.', 'Cast-in-place concrete, surface defects and repair'),
  D('l5-exposed-rebar', 'Bottom bars showing in the soffit', 'deficiency', 'quality', 2, 'rebar', ['qaqc', 'project-coordinator'], W(13.5, 4.14, 5.5), .9,
    'Ceiling of room 5103, about halfway between the corridor and the north wall.',
    ['Lines left by the plywood joints', 'Hanger inserts for the ductwork', '*Reinforcing bars at the surface with no concrete cover'], 'ncr',
    'Cover protects the bars from fire and rust. The fire rating of this floor depends on it. Bars at the soffit mean the chairs were missing or crushed before the pour.',
    'Raise a non-conformance report. Scan around it with a cover meter to find how far it goes and send the readings to the structural engineer for a repair detail. Check the chairs on the pour 14 mat before Thursday.', 'Concrete reinforcement, cover and tolerances'),
  D('l5-core-mark', 'Core marked over the column strip with no scan', 'hazard', 'coordination', 3, 'plumbing', ['project-coordinator', 'field-coordinator', 'qaqc'], W(18.86, .03, 17.2), .8,
    'Pink spray paint on the slab beside column C/3. Look for the scan marks that should go with it.',
    ['The circle is the wrong colour for a water pipe', '*A core is marked tight to the column with no scan, no permit and no engineer sign-off', 'The hole should be bigger so the pipe can move'], 'hold',
    'The heaviest top and bottom bars in the slab cross right here. One core can cut several of them where the slab wants to punch through at the column. The drawing notes say no coring within 900 of a column face.',
    'Paint HOLD across the mark and tell the plumber why. Ask for an RFI with the size and location, scan the slab, and get written approval from Brightwater Structural. Most of the time the hole just moves.', 'Structural general notes, coring and openings'),
  D('l5-midrail', 'Guard at the slab opening has no mid rail', 'hazard', 'safety', 3, 'formwork', ['hse', 'superintendent', 'field-coordinator'], W(17.65, .55, 13.95), .9,
    'Timber guard around the leave-out opening in the care team station, corridor side.',
    ['The top rail is painted the wrong colour', 'The guard is too close to the reshores', '*The mid rail is gone on the corridor side, so a person can go under the top rail'], 'stop-work',
    'The opening goes through to Level 4, a 4.5 m drop onto concrete. A guard only works when every part is there. Someone took the rail to pass material through and never put it back.',
    'Stand there until a carpenter refits the rail, then check the other three sides. If the opening has to be used, the crew ties off and one person watches it.', 'Site safety plan, guards at floor openings'),
  D('l5-hole-cover', 'Hole cover has slid and nobody marked it', 'hazard', 'safety', 3, 'plumbing', ['hse', 'superintendent', 'field-coordinator'], W(12.5, .04, 24.8), .8,
    'Loose piece of plywood on the floor on the south corridor.',
    ['*The plywood is not screwed down or marked, and it has moved off the hole', 'Plywood is not allowed to cover a hole', 'Somebody should throw out the scrap plywood'], 'stop-work',
    'A blank sheet of plywood looks like garbage. The next person picks it up and steps into the hole behind it. That is how most falls through floor holes happen.',
    'Cover it now with plywood wider than the hole, screwed or cleated so it cannot slide, and mark it HOLE, DO NOT REMOVE. The cover beside the total station shows how.', 'Site safety plan, hole covers'),
  D('l5-dowels', 'Dowels with caps missing', 'hazard', 'safety', 3, 'rebar', ['hse', 'field-coordinator'], W(40.9, .74, 22.45), .9,
    'Row of vertical bars for the equipment curb, beside the south corridor.',
    ['The bars are rusty and have to be replaced', '*The last bars have no caps, so a fall there means a bar through the body', 'The bars should be painted orange'], 'stop-work',
    'Bars at this height face anyone who trips on the wet floor beside them. The crew capped half the row and stopped.',
    'Cap every bar with a rated cap or a timber trough before the area opens again. The small caps that only stop scratches do not hold a falling person.', 'Site safety plan, impalement protection'),
  D('l5-standpipe', 'Temporary standpipe valve is blocked', 'hazard', 'safety', 3, 'sprinkler', ['hse', 'superintendent', 'field-coordinator'], W(44.96, 1.3, 19.6), .9,
    'Red pipe on the outside of stair B, east corridor. Try to reach the valve.',
    ['The pipe should be black until it is commissioned', 'The valve is mounted too high', '*Plywood is stacked in front of the valve, so a firefighter cannot connect a hose'], 'observation',
    'During construction this pipe is the only water the fire department has on Level 5. They arrive in smoke, carrying a hose, and have seconds to find the valve.',
    'Move the stack today and paint a keep clear box on the floor. Walk the standpipe on every floor each morning and check that the lowest cap is on and the valve turns.', 'Site fire safety plan, temporary standpipe'),
  D('l5-heater', 'Heater blowing at a tarp, no extinguisher', 'hazard', 'safety', 3, 'fireproofing', ['hse', 'superintendent'], W(23.05, .55, 31.5), 1,
    'Kerosene heater at the west end of the fireproofing mock-up.',
    ['The heater is too small to dry the fireproofing', '*It is half a metre from a loose tarp and there is no fire extinguisher', 'The heater has to be electric on a concrete floor'], 'stop-work',
    'The label says 3 m clear in front. The wind is moving the tarp onto the hot end. The nearest extinguisher is at the other side of the hoist aisle.',
    'Shut it off, let it cool and move it 3 m back. Tie the tarp down or use a flame resistant one, set an extinguisher beside it and give somebody the fire watch.', 'Site fire safety plan, temporary heat'),
  D('l5-propane', 'Propane stored inside the building', 'hazard', 'safety', 3, 'fireproofing', ['hse', 'superintendent'], W(39.9, .7, 20.6), 1,
    'Equipment storage room 5215, next to the electrical room.',
    ['*Propane bottles are stored indoors, loose and with no cage', 'The bottles must lie flat on the floor', 'There should be more bottles so the heater never runs out'], 'stop-work',
    'Propane is heavier than air. A leak runs along the slab, down the shaft and the sleeves, and waits for a spark. One bottle connected to a heater is in use. A row of spares is storage.',
    'Take them down in the hoist with nobody else riding and lock them upright in the outdoor cage. Bring up one bottle at a time for the heater in use.', 'Site fire safety plan, compressed gas storage'),
  D('l5-slurry', 'Core slurry running into the floor drain', 'deficiency', 'environment', 2, 'plumbing', ['field-coordinator', 'qaqc', 'superintendent'], W(16.6, .04, 19.35), .8,
    'Follow the grey trail from the core drill.',
    ['The slurry shows that the bit is worn out', 'It is rainwater and will dry by itself', '*Cement slurry is running into the drain body and will set inside the pipe'], 'observation',
    'Slurry is water and fine cement. It hardens in the trap and the pipe below. Nobody finds out until the drain backs up after the ceilings close. It also must not reach the storm sewer.',
    'Stop drilling, plug the drain, vacuum the slurry and flush the pipe while it is soft. Ring the core with a dam and keep the vacuum on it. Slurry goes in a drum and leaves as waste.', 'Environmental plan, concrete washout and slurry'),
  D('l5-nails', 'Stripped lumber with nails sticking up', 'hazard', 'housekeeping', 2, 'formwork', ['hse', 'superintendent', 'field-coordinator'], W(11.4, .1, 29.4), .9,
    'Loose lumber on the walking line between the stripped tables and the hoist aisle.',
    ['The lumber is too short to use again', 'It should be stacked by colour', '*Boards are lying on the walkway with the nails pointing up'], 'observation',
    'A nail goes through a boot sole and into the foot. It is one of the most common injuries on a stripping crew, and it lands on whoever walks through next.',
    'Pull or bend the nails as each board comes down, then stack it out of the walkway. Set a de-nailing bench and a scrap bin beside the work.', 'Site safety plan, housekeeping'),
  D('l5-edge-net', 'No debris net on the west edge', 'hazard', 'safety', 3, 'formwork', ['hse', 'superintendent'], W(.1, 1.5, 31.4), 1.5,
    'West edge of the slab beside the stripped tables. Compare it with the south edge.',
    ['*The full height net was never hung here, and loose plywood sits at the edge', 'The guardrail is the wrong height for a hospital', 'The net should be on the floor, not at the edge'], 'hold',
    'The crew is moving sheets of plywood in the wind, 18 m above the west walkway. The south and east edges have a full net. Here only the low mesh is up and the new net is still rolled on the floor.',
    'Stop handling sheets on this side, move the loose plywood back from the edge and weigh it down. Hang the net before the tables fly, and check that the walkway below is closed.', 'Site safety plan, falling objects'),
  D('l5-cylinders', 'Test cylinders left on the open slab', 'deficiency', 'quality', 2, 'concrete', ['qaqc', 'project-coordinator'], W(20.1, .14, 35.1), .7,
    'Three small moulds on the slab at the south edge.',
    ['Cylinders must be tested the same day', '*They sit in sun and wind and not in the cure box, so the strength result will mean nothing', 'There should be only one cylinder for each truck'], 'observation',
    'Fresh cylinders need a steady temperature for the first day or two. Hot sun, a cold night or a kick lowers the break. Then you spend a week investigating concrete that was fine, or you strip on a number you cannot trust.',
    'Write the exposure on the set, tell the lab, and move them to the cure box without a knock. Log the box temperature every day. The next set goes straight into the box.', 'Concrete testing, making and curing test cylinders'),
  D('l5-lighting', 'Elevator lobby is dark', 'hazard', 'safety', 2, 'electrical', ['hse', 'field-coordinator', 'superintendent'], W(27, 3.55, 18), 1.6,
    'String of temporary lights in the elevator lobby, between the two banks of shafts.',
    ['The lamps are the wrong colour', '*The light string is dead and its plug is lying on the floor', 'The lobby does not need light until the elevators run'], 'observation',
    'Six open hoistways face this lobby. People cut through it to reach the shaft crew. In the dark they cannot see a missing barricade or a cord on the floor.',
    'Get Voltline to plug it in on its own circuit, test every lamp and tag the plug so nobody borrows it. Close the lobby until it is lit.', 'Site safety plan, temporary lighting'),
  D('l5-ladder', 'Access ladder is not tied off', 'hazard', 'safety', 2, 'fireproofing', ['hse', 'field-coordinator'], W(31.5, 3.5, 27.24), 1,
    'Ladder leaning on the steel beam between grids D/4 and D/5.',
    ['*Nothing holds the ladder at the top or the foot', 'Extension ladders are not allowed on a jobsite', 'The ladder should lean on the column, not on the beam'], 'stop-work',
    'The top rests on a narrow, dusty flange and the feet stand on a damp slab. When it slides sideways nobody can hold it from below, and the person on it has a trowel in one hand.',
    'Take it down until it is tied at the top on both sides with the feet blocked. For work along the whole beam, a rolling scaffold is the right tool. There is one in room 5102.', 'Site safety plan, ladders'),
  D('l5-good-reshore', 'Reshores match the drawing', 'good', 'coordination', 1, 'formwork', ['superintendent', 'field-coordinator', 'qaqc'], W(5.72, 1.7, 17.2), 1.5,
    'Row of posts on the west corridor, in front of the RS-05 drawing.',
    ['The posts block the way to the rooms and should be moved', 'Every second post can come out this week', '*Nothing wrong: spacing, plumb, plates and paint marks all match RS-05'], 'praise',
    'The posts stand plumb on their paint marks, snug to the slab, with the aisle kept open. That is what lets the crew above keep loading Level 6.',
    'Take a photo for the daily log and tell the crew. Good work gets repeated when somebody notices it.', 'Reshoring drawing RS-05'),
  D('l5-good-cover', 'Hole cover done right', 'good', 'safety', 1, 'formwork', ['hse', 'field-coordinator'], W(23.3, .05, 12.25), .8,
    'Plywood cover on the north corridor, beside the sight line of the total station.',
    ['It should be left loose so people can check the hole', '*Nothing wrong: it is oversized, screwed down and marked so nobody lifts it', 'The paint will show through the flooring'], 'praise',
    'It is bigger than the hole, it cannot slide, and anyone can read what is under it.',
    'Leave it alone, and use it to show the plumber what the cover on the south corridor should look like.', 'Site safety plan, hole covers'),
];

// ---- drawing helpers ---------------------------------------------------------------------------------------------------------------------
const UNIT = new THREE.PlaneGeometry(1, 1), FLOOR = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2);
const wall = (k, mat, x, y, z, w, h, o = {}) => k.geo(mat, UNIT, x, y + h / 2, z, { scale: [w, h, 1], uvU: w, uvV: h, cast: false, ...o });
// Paint and chalk are small cells of the sign atlas, so every line in the zone shares one draw call and never fights the slab for depth
// Soft cell: a cloud with a ragged edge, tinted per use (dust, damp concrete, overspray)
function soft(v) { return { key: 'l5soft' + v, px: 176, custom(g, w, h) { let r = 1301 + v * 77; const q = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { const a = q() * 6.283, d = Math.sqrt(q()) * .36, x = w * (.5 + cos(a) * d), y = h * (.5 + sin(a) * d), s = w * (.03 + q() * .11), f = g.createRadialGradient(x, y, 0, x, y, s); f.addColorStop(0, 'rgba(255,255,255,.17)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(x - s, y - s, s * 2, s * 2); } g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { g.globalAlpha = .1 + q() * .3; const a = q() * 6.283, d = Math.sqrt(q()) * .44; g.fillRect(w * (.5 + cos(a) * d), h * (.5 + sin(a) * d), 1 + q() * 1.6, 1 + q() * 1.6); } } }; }
const CELLS = {
  chalk: { key: 'l5chalk', px: 128, custom(g, w, h) { let r = 71; const q = () => (r = (r * 16807) % 2147483647) / 2147483647; g.fillStyle = '#fff'; for (let i = 0; i < 900; i++) { g.globalAlpha = .25 + q() * .5; g.fillRect(q() * w, h * (.28 + q() * .3), 1 + q() * 6, h * .14); } g.globalAlpha = .12; g.fillRect(0, 0, w, h); } },
  soft0: soft(0), soft1: soft(1), soft2: soft(2),
  spray: { key: 'l5spray', px: 128, custom(g, w, h) { let r = 97; const q = () => (r = (r * 16807) % 2147483647) / 2147483647; g.fillStyle = '#fff'; g.globalAlpha = .9; g.fillRect(0, h * .2, w, h * .6); g.globalAlpha = .5; for (let i = 0; i < 240; i++) g.fillRect(q() * w, q() * h, 1.6, 1.6); } },
};
function paint(k, cell, x0, z0, x1, z1, w, color, y = 0) { const L = hypot(x1 - x0, z1 - z0), n = max(1, round(L / 2.6)), ry = atan2(-(z1 - z0), x1 - x0); for (let i = 0; i < n; i++) { const t = (i + .5) / n; k.sign(CELLS[cell], x0 + (x1 - x0) * t, y + .005, z0 + (z1 - z0) * t, L / n, w, { rx: -PI / 2, ry, color }); } }
const spray = (k, a, b, c, d, w, color, y) => paint(k, 'spray', a, b, c, d, w, color, y), snap = (k, a, b, c, d, w = .016) => paint(k, 'chalk', a, b, c, d, w, CHALK);
const word = (k, text, x, z, w, h, o = {}) => k.decal({ text, fg: o.fg || ORANGE, font: HAND, weight: 700, px: o.px || 130 }, x, o.y || 0, z, w, h, { ry: o.ry || 0 });
function circle(k, x, z, r, color, n = 14, w = .035) { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1.05) / n * 2 * PI; spray(k, x + cos(a) * r, z + sin(a) * r, x + cos(b) * r, z + sin(b) * r, w, color); } }
// Irregular flat patch: water, slurry, dust, overspray
function blob(k, mat, x, z, rx, rz, o = {}) {
  const n = o.n || 22, p = [0, 0, 0], uv = [x, z], nor = [0, 1, 0], idx = [], a = k.rand() * 9, b = k.rand() * 9; for (let i = 0; i < n; i++) { const t = i / n * 2 * PI, q = 1 + .16 * sin(t * 3 + a) + .1 * sin(t * 5 + b) + (k.rand() - .5) * .08; p.push(cos(t) * rx * q, 0, -sin(t) * rz * q); uv.push(x + cos(t) * rx, z + sin(t) * rz); nor.push(0, 1, 0); idx.push(0, i + 1, (i + 1) % n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); k.geo(mat, g, x, o.y ?? .003, z, { ry: o.ry || 0, color: o.color, cast: false });
}
let layer = 0; // every stain sits a hair above the last one, so overlapping clouds blend instead of fighting for depth
const stain = (k, x, z, a, b, color, o = {}) => k.sign(CELLS['soft' + (o.v ?? Math.floor(k.rand() * 3))], x, o.y ?? .0008 + (layer++ % 14) * .00026, z, a * 2.3, b * 2.3, { rx: -PI / 2, ry: o.ry || 0, color });
// A tag tied to something: small card with a header band
const tag = (k, x, y, z, head, text, o = {}) => k.sign({ head, headBg: o.headBg || GREEN, headFg: o.headFg || '#fff', text, bg: o.bg || '#f6f4ec', px: 620, headH: .28 }, x, y, z, o.w || .14, o.h || .2, { ry: o.ry || 0, rz: o.rz ?? .05 });

// ---- reshoring pattern (drawing RS-05 is drawn from the same list, so the paper always matches the floor) -------------------------------------
const MISSING = [16.875, 5.6], YOUNG = [19.05, -.45, 33.55, 9.85], HEAD = 3.822; // pour 13B, and the underside of the bearers that carry it
const atDrop = (x, z) => { const dx = abs(x - round(x / 9) * 9), dz = abs(z - round(z / 9) * 9); return dx < 1.28 && dz < 1.28 && !(round(x / 9) === 3 && round(z / 9) === 2); };
function reshores() {
  const out = [], add = (x, z) => { if (!atDrop(x, z) && !(x > 15.1 && x < 19.1 && z > 26) && !(x > YOUNG[0] - .1 && z < 9.7)) out.push([x, z]); }, X = []; for (let i = 0; i < 15; i++) X.push(1.125 + 2.25 * i);
  for (const x of X) for (const z of [1.3, 3.45, 5.6, 7.65, 28.3, 30.45, 32.6, 34.75]) add(x, z);             // rooms, north and south
  for (let i = 0; i < 22; i++) { const x = .75 + 1.5 * i; add(x, 9.9); add(x, 26.1); if (x < 5.9 || (x > 8.9 && x < 12.2)) add(x, 13.15); if (x < 5.9 || (x > 8.9 && x < 20.9)) add(x, 22.85); } // tighter along the aisles
  for (let i = 0; i < 6; i++) add(5.72, 14.65 + 1.5 * i);                                                     // west corridor
  for (const x of [1.125, 3.4]) for (const z of [15.2, 17.5, 19.9]) add(x, z);                              // west rooms
  for (const [x, z] of [[13, 13.35], [15.4, 13.35], [20.3, 13.4], [20.3, 15.6], [13, 20.6], [15.4, 20.9], [20.3, 20.6]]) add(x, z); // support core
  return out;
}

// ---- openings: a slab cannot really be cut from here, so the hole is a window drawn into the floor below (parallax is exact for a box) -------
function holeMesh(list) {
  const p = [], c = [], h = [], idx = []; list.forEach(([x, z, w, d], i) => { for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { p.push(x + a * w / 2, Y + .009, z + b * d / 2); c.push(x, z); h.push(w / 2, d / 2); } const v = i * 4; idx.push(v, v + 1, v + 2, v, v + 2, v + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 2)); g.setAttribute('aH', new THREE.Float32BufferAttribute(h, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    name: 'l5-holes', polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
    vertexShader: 'attribute vec2 aC, aH; varying vec3 vP; varying vec2 vH; varying vec3 vW; void main(){ vW = position; vP = vec3(position.x - aC.x, 0., position.z - aC.y); vH = aH; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vP, vW; varying vec2 vH;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
      void main(){
        vec3 d = normalize(vW - cameraPosition); d.y = min(d.y, -.001); vec2 s = vec2(d.x < 0. ? -1. : 1., d.z < 0. ? -1. : 1.);
        float tx = (s.x * vH.x - vP.x) / (abs(d.x) < 1e-4 ? s.x * 1e-4 : d.x), tz = (s.y * vH.y - vP.z) / (abs(d.z) < 1e-4 ? s.y * 1e-4 : d.z), t = min(tx, tz), y = d.y * t; vec3 c;
        if (y > -.3) { vec3 q = vP + d * t; vec2 u = tx < tz ? vec2(q.z, y) : vec2(q.x, y); float n = n2(u * 60.) * .5 + n2(u * 14.) * .5; c = vec3(.105, .102, .097) * (.72 + .4 * n) * (1. + y * 2.3); if (tx < tz) c *= .86; float b = abs(fract(u.x / .15) - .5); c = mix(c, vec3(.05, .03, .02), step(b, .035) * step(abs(y + .06), .008)); }
        else { float tf = -4.5 / d.y; vec2 q = (vW + d * tf).xz; float dust = n2(q * 1.7) * .5 + n2(q * 9.) * .3; c = vec3(.034, .033, .031) * (.7 + .6 * dust); c *= .75 + .5 * smoothstep(3.5, 0., length(q - floor(q / 7.) * 7. - 3.)); float l = min(abs(q.x - 17.1), abs(q.y - 14.9)); c = mix(c, vec3(.075, .078, .08), step(l, .045)); c *= .82; }
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); m.name = 'l5-holes'; m.matrixAutoUpdate = false; return m;
}

// ---- standing water: a thin sheet that mirrors the soffit, the shaft opening and the sky. The slab above is a plane, so the reflection is exact
// apart from the posts. list: [x, z, a, b, ry, keep] with keep = how much of the floor still shows through the film.
function waterMesh(sim, list, rand) {
  const p = [], e = [], idx = [], N = 60; for (const [x, z, a, b, ry = 0, keep = .72] of list) {
    const v = e.length / 2, s = rand() * 9, q = rand() * 9, C = cos(ry), S = sin(ry); p.push(x, Y + .006, z); e.push(1, keep);
    for (const f of [.74, 1]) for (let i = 0; i < N; i++) { const t = i / N * 2 * PI, r = f * (1 + .17 * sin(t * 3 + s) + .1 * sin(t * 5 + q) + .07 * sin(t * 9 + s * 3) + .045 * sin(t * 16 + q * 2)), u = cos(t) * a * r, w = sin(t) * b * r; p.push(x + u * C + w * S, Y + .006, z - u * S + w * C); e.push(f < 1 ? 1 : 0, keep); }
    for (let i = 0; i < N; i++) { const j = (i + 1) % N, A = v + 1; idx.push(v, A + j, A + i, A + i, A + j, A + N + i, A + j, A + N + j, A + N + i); }
  }
  const g = new THREE.BufferGeometry(), sky = sim.scene.getObjectByName('sky')?.material?.uniforms, rgb = (r, a, b) => ({ value: new THREE.Vector3(r, a, b) }); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'l5-water', transparent: true, premultipliedAlpha: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uHor: sky?.uHor || rgb(.62, .72, .80), uZen: sky?.uZen || rgb(.16, .34, .58) },
    vertexShader: 'attribute vec2 aE; varying vec2 vE; varying vec3 vW; void main(){ vE = aE; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT; uniform vec3 uHor, uZen; varying vec2 vE; varying vec3 vW;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
      void main(){
        vec2 q = vW.xz * 2.2; vec3 n = normalize(vec3((n2(q + uT * .3) - .5) * .007, 1., (n2(q.yx - uT * .25) - .5) * .007)), V = normalize(cameraPosition - vW), R = reflect(-V, n); R.y = max(R.y, .004);
        vec3 Q = vW + R * ((22.2 - vW.y) / R.y), sky = mix(uHor, uZen, 1. - exp(-R.y * 3.6)) * .5, c;
        float side = min(min(Q.x + .5, 54.5 - Q.x), min(Q.z + .5, 36.5 - Q.z)), day = dot(uHor, vec3(.33)), rim = exp(-max(side, 0.) / 2.4);
        if (side < 0.) c = (Q.x > 54.5 || Q.z > 36.5) ? sky * vec3(.52, .66, .56) : sky;
        else if (Q.x > 34.5 && Q.x < 38. && Q.z > 14.5 && Q.z < 17.5) c = sky;
        else if (Q.x < 33.6 && !(Q.x > 19.05 && Q.z < 9.85)) { c = vec3(.052, .048, .043) * (.65 + .7 * n2(Q.xz * .7)) * (.35 + day) * (1. + 2.6 * rim); float a = min(abs(Q.z - 11.6), abs(Q.z - 24.5)), b = (fract((Q.x - 1.1) / 3.) - .5) * 3.; c += vec3(1.7, 1.2, .62) * exp(-(a * a + b * b) * 55.) + vec3(.10, .072, .04) * exp(-(a * a + b * b) * 1.1); }
        else { float j = abs(fract((Q.x - .1) / .46 + .5) - .5) * .46, b = abs(fract((Q.z + .85) / 1.795 + .5) - .5) * 1.795; c = mix(vec3(.17, .105, .035), vec3(.060, .030, .016), step(.04, j) * step(.05, b)) * (.35 + day) * (1. + 2. * rim); }
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float f = 1. - max(dot(n, V), 0.), F = clamp(.08 + 1.35 * f * f * f, 0., .95), e = smoothstep(0., .55, vE.x + (n2(vW.xz * 22.) - .5) * .35);
        gl_FragColor = vec4(gl_FragColor.rgb * F * e, (1. - (1. - F) * vE.y) * e);
      }` })); m.name = 'l5-water'; m.renderOrder = 4; m.matrixAutoUpdate = false; return m;
}

// ---- things only this floor has -----------------------------------------------------------------------------------------------------------
// Timber beams (H20 style) banded in a bundle, along X
function beamBundle(k, x, z, len, rows, cols, ry = 0) {
  k.at(x, 0, z, ry, () => { for (const s of [-.36, .36]) k.box('lumber', s * len, 0, 0, .09, .09, cols * .085 + .1, { cast: false, color: '#c9bda8' });
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const zz = (i - (cols - 1) / 2) * .085, y = .09 + j * .202, dx = (k.rand() - .5) * .1, c = k.rand() < .2 ? '#d9a93e' : '#eebd4c'; k.box('lumber', dx, y, zz, len, .04, .08, { color: c, cast: j === rows - 1 }); k.box('lumber', dx, y + .04, zz, len - .01, .12, .027, { color: '#dcc08a', skip: '+y-y', cast: false }); k.box('lumber', dx, y + .16, zz, len, .04, .08, { color: c, cast: false }); }
    for (const s of [-.3, .3]) k.box('metal', s * len, .08, 0, .03, rows * .202 + .014, cols * .085 + .012, { color: '#3a3f45', cast: false }); k.collider(0, 0, 0, len, .09 + rows * .202, cols * .085 + .05); });
}
// Stripped deck table, lying flat on dollies: aluminium stringers, timber joists, film faced plywood with concrete still on it
function deckTable(k, x, y, z, len, wid, o = {}) {
  k.at(x, y, z, o.ry || 0, () => {
    for (const s of [-1, 1]) for (const q of [0, .15]) k.box('aluminium', 0, q, s * wid * .32, len, .016, .1, { cast: false }); for (const s of [-1, 1]) k.box('aluminium', 0, .01, s * wid * .32, len, .145, .02, { cast: false });
    const n = round(len / .42); for (let i = 0; i <= n; i++) { const xx = -len / 2 + .06 + (len - .12) * i / n; k.box('lumber', xx, .166, 0, .08, .2, wid, { color: '#e9b94a', cast: false }); }
    for (let i = 0; i < round(len / 1.22); i++) { const w = len / round(len / 1.22); k.box('ply', -len / 2 + w * (i + .5), .366, 0, w - .004, .018, wid + .03, { color: ['#8b5a3c', '#946243', '#7f5238'][i % 3], cast: true }); }
    for (let i = 0; i < 7; i++) blob(k, 'concreteRaw', (k.rand() - .5) * len * .8, (k.rand() - .5) * wid * .6, .08 + k.rand() * .3, .05 + k.rand() * .14, { y: .3855, n: 9 }); // slurry skin left from the pour
    k.sign({ text: o.label || 'T-14', fg: '#fff', bg: 'none', px: 220, font: COND, weight: 800 }, len * .28, .28, wid / 2 + .012, .42, .17); k.sign({ text: o.label || 'T-14', fg: '#fff', bg: 'none', px: 220, font: COND, weight: 800 }, -len * .28, .28, -wid / 2 - .012, .42, .17, { ry: PI });
    if (o.dolly) for (const s of [-1, 1]) for (const q of [-1, 1]) { k.cyl('rubber', s * len * .36, -.09, q * wid * .32 + .03, .08, .05, { rx: PI / 2, seg: 10, cast: false }); k.box('paint', s * len * .36, -.05, q * wid * .32, .2, .05, .16, { color: RED, cast: false }); }
    k.collider(0, -.15, 0, len, .54, wid);
  });
}
function cylinderMould(k, x, y, z, label, o = {}) { k.cyl('plastic', x, y, z, .052, .2, { seg: 12, color: '#e8e8e2', cast: false }); k.cyl('plastic', x, y + .195, z, .056, .014, { seg: 12, color: o.lid || '#c43a2a', cast: false }); k.sign({ text: label, bg: '#fff', px: 700, font: HAND }, x, y + .11, z + .0545, .06, .07, { ry: 0 }); }

export default { id: 'l5', init(sim) {
  const LIT = { exposure: 1.16, hemi: 1.05, sun: 1.05 }, DARK = { exposure: .8, hemi: .55, sun: 1.1 };
  let flap = null, base = null, t = 0, wet = [], pool = null;
  const learn = (...ids) => ids.forEach((i) => sim.score?.learn?.(i)), h = (...a) => sim.ui.h(...a), p = (s) => h('p', null, s);

  sim.zones.define({
    id: 'l5', name: 'Level 5', blurb: 'Stripped and standing on reshores', lazy: true, chunk: [1e6, 1e6], nearDistance: 30, ambience: 'interior-rough', light: LIT,
    bounds: { min: [-.5, Y - .05, -.5], max: [54.5, Y + 4.45, 36.5] },

    build(k) {
      const c0 = { cast: false }, posts = reshores(), S = posts.length;
      k.push(0, Y, 0);

      // ---- reshores ------------------------------------------------------------------------------------------------------------------------
      for (const [x, z] of posts) { if (hypot(x - MISSING[0], z - MISSING[1]) < .2) continue; k.prop('shore-post', x, 0, z, { inst: true, h: H, color: (round(x * 3 + z) % 7 < 2 ? '#d8a21a' : '#b8402c'), ry: round(k.rand() * 4) * PI / 2 }); }
      k.prop('shore-post', 17.95, .075, 4.45, { h: H - .9, color: '#b8402c', rz: PI / 2, ry: .22, solid: false, rx: 0 }); k.collider(16.35, 0, 4.8, 3.3, .14, .16, { ry: .22 });
      { const [x, z] = MISSING, q = .16; for (const [a, b, c, d] of [[-q, -q, q, -q], [-q, q, q, q], [-q, -q, -q, q], [q, -q, q, q]]) spray(k, x + a, z + b, x + c, z + d, .03, ORANGE); word(k, 'RS', x + .42, z, .3, .2); }
      wall(k, 'concreteRaw', 0, 0, 0, .001, .001); // keeps the raw concrete batch alive when patches move
      posts.forEach(([x, z], i) => { if (i % 3 === 0 && x > 4 && x < 21 && (z === 9.9 || z === 26.1)) { spray(k, x - .13, z + .16, x + .13, z + .16, .025, ORANGE); spray(k, x + .16, z - .13, x + .16, z + .13, .025, ORANGE); } });
      for (const [x, z, ry] of [[11.25, 9.9, 0], [24.75, 9.9, 0], [5.72, 16.15, PI / 2], [14.25, 26.1, PI], [23.25, 26.1, PI]]) k.at(x, 0, z, ry, () => k.sign({ head: 'RESHORE', headBg: RED, headFg: '#fff', text: 'DO NOT MOVE\nLoad above is on this post', bg: '#fff', px: 420, headH: .34 }, 0, 1.72, .05, .3, .22));

      // ---- soffit: patches of curing compound, tie wire rust, inserts, bottom bars showing ----------------------------------------------------------
      for (let i = 0; i < 26; i++) { const x = 1.5 + k.rand() * 30, z = k.rand() < .5 ? 1 + k.rand() * 11 : 24 + k.rand() * 11; k.sign({ key: 'l5sheen' + i % 3, px: 60, custom(g, w, hh) { const q = g.createRadialGradient(w / 2, hh / 2, 1, w / 2, hh / 2, min(w, hh) / 2); q.addColorStop(0, i % 3 ? 'rgba(255,252,244,.62)' : 'rgba(60,56,50,.4)'); q.addColorStop(1, 'rgba(236,232,220,0)'); g.fillStyle = q; g.fillRect(0, 0, w, hh); } }, x, H - .006, z, 1.6 + k.rand() * 2.2, 1.2 + k.rand() * 1.4, { rx: PI / 2 }); }
      for (let i = 0; i < 60; i++) { const x = 1 + k.rand() * 32, z = i % 2 ? 1 + k.rand() * 11.6 : 23.4 + k.rand() * 12; if (!atDrop(x, z)) k.cyl('plastic', x, H - .012, z, .022, .014, { seg: 7, color: ['#2f7fd0', '#e04a2a', '#f0c020'][i % 3], cast: false }); } // cast-in hanger inserts
      k.sign({ key: 'l5cover', px: 190, custom(g, w, hh) {
        let r = 31; const q = () => (r = (r * 16807) % 2147483647) / 2147483647, edge = (a) => .74 + .13 * sin(a * 3 + 1) + .09 * sin(a * 5) + .05 * sin(a * 11 + 2), path = (f) => { g.beginPath(); for (let i = 0; i <= 80; i++) { const a = i / 80 * 6.283, d = edge(a) * f; g.lineTo(w * (.5 + .5 * cos(a) * d), hh * (.5 + .5 * sin(a) * d)); } g.fill(); };
        g.fillStyle = '#d9d4c8'; g.globalAlpha = .35; path(1.16); g.globalAlpha = .9; g.fillStyle = '#6b665d'; path(1); for (let i = 0; i < 1500; i++) { const a = q() * 6.283, d = Math.sqrt(q()) * edge(a) * .97, s = .8 + q() * 3; g.globalAlpha = .5 + q() * .4; g.fillStyle = ['#3b3732', '#8f887b', '#a89f90', '#57524a', '#b7ae9e'][i % 5]; g.beginPath(); g.ellipse(w * (.5 + .5 * cos(a) * d), hh * (.5 + .5 * sin(a) * d), s, s * (.6 + q() * .4), q() * 3, 0, 7); g.fill(); }
        g.globalAlpha = .4; g.strokeStyle = '#8a4320'; g.lineWidth = 7; for (let i = 0; i < 7; i++) { const x = w * (.2 + i * .1); g.beginPath(); g.moveTo(x, hh * .22); g.lineTo(x, hh * .8); g.stroke(); }
      } }, 13.5, H - .004, 5.5, 2.5, 1.7, { rx: PI / 2 });
      for (let i = 0; i < 7; i++) k.pipe('paint', [12.75 + i * .25, H - .012, 4.98 + (i % 2) * .1], [12.75 + i * .25, H - .012, 6.05 - (i % 3) * .1], .0125, { seg: 6, color: '#b0623a', cast: false }); for (let i = 0; i < 4; i++) k.pipe('paint', [12.65 + (i % 2) * .1, H - .004, 5.08 + i * .28], [14.35 - (i % 3) * .1, H - .004, 5.08 + i * .28], .011, { seg: 6, color: '#9c5432', cast: false });
      k.sign({ text: 'EXPOSED BAR?', fg: PINK, bg: 'none', font: HAND, px: 200 }, 13.5, H - .008, 4.35, 1.7, .34, { rx: PI / 2 });

      layout(k); eastShoring(k); stripping(k); testing(k); mockup(k); coring(k); shafts(k); honeycomb(k, c0); services(k); water(k); boards(k, posts, S);
      k.pop();

      // ---- moving parts --------------------------------------------------------------------------------------------------------------------------
      const g = new THREE.PlaneGeometry(2.3, 2.5, 12, 8).rotateY(PI / 2).toNonIndexed(), n = g.attributes.position.count, col = new Uint8Array(n * 4).fill(255); for (let i = 0; i < n; i++) { col[i * 4] = 40; col[i * 4 + 1] = 92; col[i * 4 + 2] = 160; } g.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
      flap = new THREE.Mesh(g, sim.mats.get('tarp')); flap.position.set(23.62, Y + 1.32, 31.5); flap.castShadow = flap.receiveShadow = true; flap.name = 'l5-tarp'; base = Float32Array.from(g.attributes.position.array); pool = waterMesh(sim, wet, k.rand); this.extra = [flap, pool, holeMesh([[17.65, 14.55, 1.2, .8], [12.36, 24.72, .52, .42]])];

      for (const d of DEFICIENCIES) k.deficiency(d);
      people(k); interactions(k);
    },

    update(dt) {
      const e = sim.player.pos; this.light = e.x > 21.2 && e.x < 32.8 && e.z > 16.5 && e.z < 19.5 ? DARK : LIT;
      t += dt; if (pool) pool.material.uniforms.uT.value = t; if (!flap || hypot(e.x - 23.6, e.z - 31.5) > 26) return; const a = flap.geometry.attributes.position, A = a.array, gust = .6 + .4 * sin(t * .43) * sin(t * .19 + 1);
      for (let i = 0; i < A.length; i += 3) { const y = base[i + 1], z = base[i + 2], loose = (1.25 - y) / 2.5, q = loose * loose * gust; A[i] = base[i] - q * (.16 + .13 * sin(t * 3.1 + z * 2.4 + y * 1.3) + .05 * sin(t * 7.3 - z * 5)); A[i + 1] = y + q * .03 * sin(t * 3.1 + z * 2.4); } a.needsUpdate = true;
    },
  });

  // ================================================================================================================================================
  // Layout: chalk lines, door openings, wall types, room numbers in marking paint, control points, sleeves and floor boxes
  // ================================================================================================================================================
  function layout(k) {
    // One wall: both faces of the track snapped in blue, type every few metres. doors = [centre along the line, width, number]
    const run = (x0, z0, x1, z1, type, doors = [], o = {}) => {
      const L = hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, nx = -uz, nz = ux, tk = o.t || .15, P = (s, d) => [x0 + ux * s + nx * d, z0 + uz * s + nz * d]; let a = 0; const spans = []; for (const [c, w] of doors) { spans.push([a, c - w / 2]); a = c + w / 2; } spans.push([a, L]);
      for (const [s, e] of spans) { if (e - s < .1) continue; for (const d of [-tk / 2, tk / 2]) snap(k, ...P(s, d), ...P(e, d)); if (o.first) for (let q = s + .2; q < e; q += .406 * 2) spray(k, ...P(q, -tk * .22), ...P(q + .001, tk * .22), .02, ORANGE); }
      for (const [c, w, num] of doors) { for (const s of [c - w / 2, c + w / 2]) spray(k, ...P(s, -.16), ...P(s, .16), .028, ORANGE); const q = P(c, o.side ?? .3); if (num) word(k, `DR ${num}\n${round(w * 1000)}`, q[0], q[1], .62, .24, { ry: o.ry || 0 }); }
      for (let s = o.from ?? 1.6; s < L - .4; s += 5.2) if (!doors.some(([c, w]) => abs(c - s) < w / 2 + .3)) { const q = P(s, o.side ?? .3); word(k, type, q[0], q[1], .3, .19, { ry: o.ry || 0, fg: o.first ? ORANGE : CHALK }); }
    };
    // corridor walls first: north line, south line, ends (west of the joint only: nobody can snap a chalk line through the shoring)
    const N = [[9 - .55, 5102, 6], [15 + .55, 5103, 12], [21 - .55, 5104, 18], [27 + .55, 5105, 24]], dN = N.map(([x, n]) => [x - 6, 1.2, n]); run(6, 10.2, 33.4, 10.2, 'P3', dN, { side: .34, first: true });
    run(33.4, 25.8, 6, 25.8, 'P3', [[33.4 - 27.55, 1.2, 5117], [33.4 - 20.45, 1.2, 5118], [33.4 - 15.55, 1.2, 5119], [33.4 - 8.45, 1.2, 5120]].sort((a, b) => a[0] - b[0]), { side: .34, ry: PI, first: true });
    run(6, 25.8, 6, 10.2, 'P3', [[2.6, 1.2, 5122], [6.8, 1.2, 5123], [11.0, 1.2, 5124]], { side: .36, ry: PI / 2 });
    // support core: care team station, medication, clean, soiled, nourishment
    run(8.7, 12.9, 21, 12.9, 'P1', [[2, .9, 5201], [7.6, 3]], { side: .3 }); run(21, 23.1, 8.7, 23.1, 'P1', [[4, .9, 5207], [7.2, .9, 5206], [10.6, 1.5, 5202]], { side: .3, ry: PI }); run(12.3, 16.4, 21, 16.4, 'P1', [[1.5, .9, 5204], [4.8, .9, 5205]], { side: -.3 }); run(15.4, 16.4, 15.4, 23.1, 'P1', [], { from: 5.4 }); run(12.3, 19.6, 18.6, 19.6, 'P1', []); run(18.6, 16.4, 18.6, 23.1, 'P1', [], { from: 5 });
    // demising walls between patient rooms: single control line only, the full layout follows next week
    for (const x of [6, 12, 18, 24, 30]) { snap(k, x, .2, x, 10.1, .012); snap(k, x, 25.9, x, 35.8, .012); } for (const z of [11.7, 15.9, 20.1, 24.3]) snap(k, .2, z, 5.9, z, .012);
    // washroom corners: north rooms against the corridor wall
    for (let i = 0; i < 4; i++) { const x0 = 6 + 6 * i, wx = i % 2 ? x0 : x0 + 3.5; snap(k, wx, 7.5, wx + 2.5, 7.5, .012); snap(k, i % 2 ? wx + 2.5 : wx, 7.5, i % 2 ? wx + 2.5 : wx, 10.1, .012); word(k, 'WC', wx + 1.25, 8.35, .5, .3, { fg: CHALK });
      for (const [a, b, col] of [[.5, 9.5, '#2f6fc4'], [1.05, 9.5, '#2f6fc4'], [1.9, 8.2, '#e0772a']]) { k.cyl('plastic', wx + a, 0, b, a > 1.5 ? .062 : .038, .11, { seg: 10, color: col, cast: false }); k.cyl('fabric', wx + a, .108, b, a > 1.5 ? .064 : .04, .008, { seg: 10, color: '#9aa0a4', cast: false }); } spray(k, wx + 1.9 - .16, 8.2, wx + 1.9 + .16, 8.2, .02, PINK); spray(k, wx + 1.9, 8.04, wx + 1.9, 8.36, .02, PINK); }
    // room numbers: big in marking paint, and a printed card taped to the nearest post
    const rooms = [[3, 5, 5101, 'PATIENT', 0], [9, 5.9, 5102, 'PATIENT', 0], [15, 6.4, 5103, 'PATIENT', 0], [21, 6.4, 5104, 'PATIENT', 0], [27, 6.0, 5105, 'PATIENT', 0], [27, 28.9, 5117, 'MOCK-UP', PI], [21.4, 27.3, 5118, 'PATIENT', PI], [12.2, 28.5, 5119, 'PATIENT', PI], [8.6, 28.9, 5120, 'PATIENT', PI], [3, 26.9, 5121, 'PATIENT', PI], [4.4, 22.4, 5122, 'PATIENT', PI / 2], [4.4, 18.3, 5123, 'PATIENT', PI / 2], [4.4, 13.9, 5124, 'PATIENT', PI / 2],
      [13.9, 15.1, 5203, 'CARE TEAM', 0], [13.5, 19.1, 5204, 'MEDS', 0], [16.7, 17.5, 5205, 'CLEAN UTIL', 0], [13.9, 21.7, 5206, 'SOILED', PI], [17.2, 21.5, 5207, 'NOURISH', PI], [10.2, 22.3, 5202, 'EQUIP', PI], [40, 17.6, 5213, 'LOUNGE', PI / 2], [40.4, 19.4, 5215, 'EQUIP STOR', 0], [36.3, 13.4, 5209, 'HSKG', 0], [39.4, 6.2, 5107, 'PATIENT', 0], [45.2, 6.2, 5108, 'PATIENT', 0], [50.6, 18, 5111, 'PATIENT', -PI / 2], [39.2, 28.2, 5115, 'PATIENT', PI], [45.4, 28.4, 5114, 'PATIENT', PI]];
    for (const [x, z, n, name, ry] of rooms) word(k, `${n}\n${name}`, x, z, 1.15, .62, { ry, px: 105, fg: n === 5117 ? PINK : ORANGE });
    for (const [x, z, n, name, ry] of [[8.25, 9.95, 5102, 'PATIENT ROOM', 0], [15.75, 9.95, 5103, 'PATIENT ROOM', 0], [20.25, 9.95, 5104, 'PATIENT ROOM', 0], [29.25, 9.95, 5105, 'PATIENT ROOM', 0], [29.25, 26.05, 5117, 'PATIENT ROOM', PI], [21.75, 26.05, 5118, 'PATIENT ROOM', PI], [12.75, 26.05, 5119, 'PATIENT ROOM', PI], [6.75, 26.05, 5120, 'PATIENT ROOM', PI], [15.4, 13.31, 5203, 'CARE TEAM STATION', PI], [11.25, 13.11, 5201, 'LINEN', PI]]) { k.sign({ text: `${n}\n${name}`, bg: '#fdfdfb', fg: '#111', px: 330, font: COND }, x, 1.62, z + (ry ? -.052 : .052), .3, .2, { ry, rz: (k.rand() - .5) * .1 }); k.box('fabric', x, 1.70, z + (ry ? -.047 : .047), .36, .03, .004, { color: '#2f7fd0', cast: false }); }
    // control: point with a triangle, offsets, sight line, laser height on the columns
    for (const [x, z, n] of [[17, 11.7, 'CP-5-03'], [30.5, 11.7, 'CP-5-04'], [7.4, 24.4, 'CP-5-01']]) { for (let i = 0; i < 3; i++) { const a = i * 2.094 - PI / 2, b = a + 2.094; spray(k, x + cos(a) * .2, z + sin(a) * .2, x + cos(b) * .2, z + sin(b) * .2, .022, PINK); } k.cyl('metal', x, 0, z, .012, .006, { seg: 8, color: '#d9dcde', cast: false }); word(k, n, x + .55, z + .22, .62, .18, { fg: PINK }); }
    snap(k, 8.8, 11.7, 32.6, 11.7, .012); word(k, '1500 O/S GRID B', 20.4, 11.45, 1.3, .17, { fg: CHALK });
    for (const [x, z] of [[9, 9], [18, 9], [27, 9], [9, 27], [18, 27], [9, 18], [18, 18]]) for (const [dx, dz, ry] of [[0, .302, 0], [0, -.302, PI], [.302, 0, PI / 2], [-.302, 0, -PI / 2]]) { if (x === 27 && dz > 0) continue; k.at(x + dx, 0, z + dz, ry, () => { k.sign(CELLS.chalk, 0, 1.2, .003, .5, .02, { color: CHALK }); k.sign({ text: '+1200', fg: CHALK, bg: 'none', font: HAND, px: 230 }, .14, 1.255, .003, .24, .08); }); }
    // floor boxes and conduit stubs for the care team station, taped shut before the pour
    for (const [x, z] of [[14.2, 14.1], [14.2, 15.6], [16.2, 15.9]]) { k.box('steelGrey', x, 0, z, .3, .012, .3, c1); k.box('fabric', x, .012, z, .34, .002, .05, { color: '#d8a21a', cast: false }); k.box('fabric', x, .012, z, .05, .002, .34, { color: '#d8a21a', cast: false }); word(k, 'FB', x + .34, z, .26, .18, { fg: RED }); }
    for (let i = 0; i < 6; i++) { k.pipe('galv', [12.62 + i * .11, -.02, 14.35], [12.62 + i * .11, .42 + (i % 2) * .05, 14.35], .0135, { seg: 7 }); k.cyl('plastic', 12.62 + i * .11, .42 + (i % 2) * .05, 14.35, .017, .03, { seg: 7, color: '#e0661c', cast: false }); }
    // embedded plates: on columns and in the slab beside the shafts, wiped clean and numbered
    for (const [x, z, ry, n] of [[18, 9.302, 0, 'EP-5-08'], [9.302, 27, PI / 2, 'EP-5-11'], [35.698, 9, -PI / 2, 'EP-5-15'], [36, 26.698, PI, 'EP-5-21']]) k.at(x, 0, z, ry, () => { k.box('steelGrey', 0, 2.35, .004, .3, .3, .012, c1); k.sign({ text: n, fg: '#ffd21a', bg: 'none', font: HAND, px: 300 }, 0, 2.5, .013, .26, .09); });
    for (const [x, z, n] of [[33.3, 14.0, 'EP-5-31'], [33.3, 21.9, 'EP-5-32']]) { k.box('steelGrey', x, 0, z, .3, .008, .3, c1); word(k, n, x, z + .27, .4, .14, { fg: '#e8c21a', ry: -PI / 2 }); }
    k.prop('floor-cover', 23.3, 0, 12.25, { w: .9, d: .7 });
  }
  const c1 = { cast: false };

  // ================================================================================================================================================
  // Loaded shoring: the 13B bay in the north, and everything east of the joint under the Level 6 deck. Heads stop at the bearers.
  // ================================================================================================================================================
  function eastShoring(k) {
    // forms under pour 13B: plywood, joists north to south, bearers east to west (same system and heights as the Level 6 deck)
    const [x0, z0, x1, z1] = YOUNG, drops = [[25.8, -1.2, 28.2, 1.2], [25.8, 7.8, 28.2, 10.2]], over = (a, b, hs) => { let s = [[a, b]]; for (const [p, q] of hs) s = s.flatMap(([c, d]) => (q <= c || p >= d ? [[c, d]] : [[c, p], [q, d]])); return s.filter(([c, d]) => d - c > .06); };
    k.slab('ply', [x0, z0, x1, z1], H - .001, .018, drops, { solid: false, color: '#b08a62', cast: false }); for (let x = x0 + .12; x < x1; x += .46) for (const [a, b] of over(z0, z1, drops.filter((d) => x > d[0] - .05 && x < d[2] + .05).map((d) => [d[1], d[3]]))) k.boxMM('lumber', x - .04, HEAD + .2, a, x + .04, H - .018, b, { color: '#e3b04c', cast: false, skip: '+y' });
    const B = [.4, 2.2, 4, 5.8, 7.6, 9.4]; for (const z of B) for (const [a, b] of over(x0, x1, drops.filter((d) => z > d[1] - .06 && z < d[3] + .06).map((d) => [d[0], d[2]]))) k.boxMM('lumber', a, HEAD, z - .05, b, HEAD + .2, z + .05, { color: '#d9a03c', cast: false });
    // towers sit under two bearers each, single posts pick up the bearers in between
    const T = [], P = []; for (const x of [20.6, 23.8, 30.4]) for (const z of [3.1, 6.7]) T.push([x, z]); for (const x of [20.4, 22.7, 25, 29, 31.2, 33.2]) for (const z of [.4, 9.4]) P.push([x, z]);
    for (const z of [1.84, 5.43, 28.77, 32.36]) for (const x of [36.9, 40.6, 50.6]) T.push([x, z]); for (const z of [14.41, 18, 21.59]) T.push([50.9, z]); T.push([43.9, 5.43], [43.9, 28.77]);
    for (const [x, z] of [[38.75, 4.535], [38.75, 8.125], [42.4, 2.74], [42.4, 8.125], [46.7, 4.535], [46.7, 8.125], [48.3, 13.51], [48.3, 15.31], [48.3, 18.9], [48.3, 22.49], [52.9, 15.31], [52.9, 20.69], [38.75, 27.87], [38.75, 31.46], [42.4, 26.08], [42.4, 31.46], [46.7, 27.87], [46.7, 31.46], [38.75, 13.0], [41.2, 13.51], [38.75, 18.9], [41.2, 18.9], [35.2, 9.92], [35.2, 26.08], [38.2, 9.92], [41, 9.92], [43.4, 9.92], [38.2, 26.08], [41, 26.08], [46.7, 35.05], [46.7, .945], [34, 6.33], [34, 2.74], [34, 31.46]]) P.push([x, z]);
    for (const [x, z] of T) k.prop('shore-frame', x, 0, z, { inst: true, len: 1.8, h: HEAD, ry: PI / 2 }); for (const [x, z] of P) k.prop('shore-post', x, 0, z, { inst: true, h: HEAD, color: '#d8a21a' });
    for (const [x, z, ry, t] of [[35.2, 9.92, 0, 'Checked 5 Oct\nPour 14 east'], [35.2, 26.08, PI, 'Checked 5 Oct\nPour 14 east'], [48.3, 13.51, -PI / 2, 'Checked 5 Oct\nPour 14 east'], [22.7, 9.4, 0, 'Pour 13B, 3 Oct\nStays until released'], [31.2, 9.4, 0, 'Pour 13B, 3 Oct\nStays until released']]) k.at(x, 0, z, ry, () => tag(k, 0, 1.5, .045, 'SHORING', t));
    const keep = (x, z, ry, len, text) => k.at(x, 0, z, ry, () => { k.prop('tape-run', 0, 0, 0, { len, posts: false, text: 'LOADED SHORING   KEEP OUT', color: 'red', y: 1.05 }); if (text) k.sign({ head: 'LOADED SHORING', headBg: RED, headFg: '#fff', text, bg: '#fff', px: 260 }, 0, 1.35, .05, .72, .42); }), E = 'Level 6 deck, pour 14, Thu 8 Oct 05:00\nNo entry. No braces out.', G = 'Pour 13B above, placed Sat 3 Oct\nThree days old. Do not strip.';
    keep(39.6, 9.96, 0, 2.7, E); keep(41.6, 26.04, PI, 1.6, E); keep(48.26, 17.1, -PI / 2, 3.5, E); keep(21.55, 9.44, 0, 2.2, G); keep(23.85, 9.44, 0, 2.2); keep(30.1, 9.44, 0, 2.1, G); keep(32.2, 9.44, 0, 1.9);
  }

  // ================================================================================================================================================
  // South-west: everything that came down, stacked to fly up
  // ================================================================================================================================================
  function stripping(k) {
    deckTable(k, 3.3, .15, 31.5, 4.9, 1.75, { dolly: true, label: 'T-14' }); deckTable(k, 3.36, .53, 31.52, 4.9, 1.75, { label: 'T-15', ry: .01 }); deckTable(k, 3.28, .91, 31.47, 4.9, 1.75, { label: 'T-16', ry: -.012 });
    k.prop('sling-set', 6.35, 0, 33.65, { ry: -.4 }); k.sign({ head: 'FLY UP: POUR 15', headBg: '#1f5fd6', headFg: '#fff', text: '6 tables, 14 kN each\nCrane 1, after pour 14\nRigging checked daily', bg: '#fff', px: 260 }, 5.86, .82, 31.5, .7, .46, { ry: PI / 2 });
    k.prop('ply-stack', 2.6, 0, 29.36, { n: 26, form: true, ry: .02 }); k.prop('ply-stack', 5.3, 0, 29.4, { n: 14, form: true, ry: -.03 }); k.prop('ply-stack', 8.6, 0, 33.7, { n: 20, form: true, ry: .04 }); beamBundle(k, 3.2, 27.2, 3.9, 3, 9); beamBundle(k, 8.2, 31.5, 3.3, 2, 8, .02);
    // post cradle: long timber box with the spare reshores
    k.at(12.2, 0, 34.75 - 1.0, 0, () => { for (const x of [-1.2, 1.2]) { for (const z of [-.45, .45]) k.box('paint', x, 0, z, .06, 1.0, .06, { color: '#2c5f9e', cast: true }); k.box('paint', x, .1, 0, .06, .06, .96, { color: '#2c5f9e', cast: false }); } for (let i = 0; i < 17; i++) { const r = Math.floor(i / 6), y = .2 + r * .075, z = -.36 + (i % 6) * .14 + (r % 2) * .05; k.pipe('paint', [-1.65 + (i % 3) * .06, y, z], [.3, y, z], .03, { seg: 7, color: i % 4 ? '#b8402c' : '#d8a21a', cast: true }); k.pipe('galv', [.3, y, z], [1.6 - (i % 4) * .1, y, z], .023, { seg: 7 }); k.box('paint', -1.66 + (i % 3) * .06, y - .06, z, .008, .12, .12, { color: '#8f3a2a', cast: false }); } k.sign({ text: 'STONEPATH\nSPARE RESHORES', bg: '#2c5f9e', fg: '#fff', px: 260 }, 0, .82, .485, 1.1, .24); k.box('paint', 0, .7, .45, 2.4, .05, .05, { color: '#2c5f9e', cast: false }); k.collider(0, 0, 0, 3.3, .75, 1.0); });
    // nails up: boards on the walking line
    for (const [x, z, L, ry, y] of [[11.3, 29.35, 2.1, .5, 0], [11.75, 29.55, 1.7, -.35, 0], [11.2, 29.1, 1.5, 1.25, .04], [11.9, 29.05, 1.2, .1, .04]]) k.at(x, y, z, ry, () => { k.box('lumber', 0, 0, 0, L, .038, .089, { color: '#d6c6a6', cast: true }); for (let i = 0; i < 6; i++) { const nx = -L / 2 + .1 + (L - .2) * i / 5 + (k.rand() - .5) * .05, nz = (k.rand() - .5) * .05; k.pipe('metal', [nx, .03, nz], [nx + (k.rand() - .5) * .025, .1, nz + (k.rand() - .5) * .025], .0022, { seg: 4, color: '#c9ccce', cast: true }); } blob(k, 'concreteRaw', L * .2, 0, .14, .035, { y: .0395, n: 8 }); });
    k.prop('lumber-stack', 8.1, 0, 27.2, { len: 2.4, layers: 6 }); k.prop('garbage-bin', 14.2, 0, 27.3, { ry: -.3, label: 'WOOD, NAILS OUT' }); k.prop('tool-bag', 10.2, 0, 31.4, { ry: .7 }); k.prop('bucket', 10.75, 0, 31.7, { color: '#e8e3d3' });
    // de-nailing bench
    k.at(10.4, 0, 32.55 - 1.1, 0, () => { for (const x of [-.6, .6]) { k.bar('lumber', [x, 0, -.3], [x, .62, 0], .038, .089, { cast: true }); k.bar('lumber', [x, 0, .3], [x, .62, 0], .038, .089, { cast: true }); } k.box('lumber', 0, .62, 0, 1.6, .038, .24, { cast: true, color: '#e6d3ac' }); k.box('lumber', .1, .66, .02, 1.9, .038, .089, { ry: .06, color: '#cdbb98', cast: true }); k.collider(0, 0, 0, 1.6, .7, .5); });
    // west edge: the net that never went up, sheets leaning in the wind
    k.at(.62, 0, 34.3, .12, () => { k.pipe('debrisNet', [-.05, .16, -1.4], [.05, .16, 1.2], .15, { seg: 12, caps: true, cast: true }); k.pipe('plastic', [-.05, .16, -1.46], [.05, .16, 1.26], .03, { seg: 8, color: '#30343a', caps: true }); for (const z of [-.9, .7]) k.cyl('fabric', 0, .16, z, .158, .04, { rx: PI / 2, seg: 12, color: '#f0c020', cast: false }); k.sign({ head: 'NOT INSTALLED', headBg: ORANGE, headFg: '#fff', text: 'Debris net, west edge\nLift with next crane pick', bg: '#fff', px: 420 }, .17, .3, -.1, .36, .22, { ry: PI / 2, rx: -.35 }); k.collider(0, 0, -.1, .34, .32, 2.8); });
    for (const [x, z, ry] of [[.62, 30.1, .2], [.75, 30.25, .33]]) k.box('ply', x, .003 + (x > .7 ? .02 : 0), z - .6, .9, .018, 1.5, { ry, color: '#9a5a42', cast: true });
    for (let i = 0; i < 46; i++) { const x = 1 + k.rand() * 13, z = 26.6 + k.rand() * 8.8, q = k.rand(); if (q < .45) k.box(q < .2 ? 'lumber' : 'ply', x, .001, z, .05 + k.rand() * .22, .014, .03 + k.rand() * .06, { ry: k.rand() * 3, color: q < .2 ? '#d9c8a6' : '#8a6046', cast: false }); else if (q < .75) k.cyl('plastic', x, .012, z, .014, .03, { rz: PI / 2, ry: k.rand() * 3, seg: 6, color: '#d8d8d2', cast: false }); else k.box('metal', x, .001, z, .07, .003, .004, { ry: k.rand() * 3, color: '#8a8f94', cast: false }); }
    for (const [x, z, a, b] of [[7.2, 30, 2.6, 1.1], [12.4, 31.4, 1.7, 1.3], [4, 34.2, 2.4, .7], [3, 28.3, 2.6, .7], [11.2, 28.8, 2, 1]]) stain(k, x, z, a, b, '#b39a74');
    k.prop('broom', 14.62, .02, 28.32, { rx: -.12, solid: false }); k.prop('fire-extinguisher', 14.4, 0, 26.6, { ry: PI }); k.prop('barricade', 14.55, 0, 32.3, { ry: PI / 2 });
  }

  // ================================================================================================================================================
  // Hoist aisle: cylinders, break results, gang box
  // ================================================================================================================================================
  function testing(k) {
    // cure box: plywood, foam, lid propped open
    k.at(20.35, 0, 31.5, -PI / 2, () => {
      const w = 1.3, d = .66, hh = .52; for (const z of [-.24, .24]) k.box('lumber', 0, 0, z, w, .089, .06, c1); k.box('ply', 0, .089, 0, w, .02, d, { cast: true }); for (const s of [-1, 1]) { k.box('ply', s * (w / 2 - .01), .1, 0, .02, hh, d, { cast: true }); k.box('ply', 0, .1, s * (d / 2 - .01), w, hh, .02, { cast: true }); k.box('plastic', s * (w / 2 - .045), .1, 0, .05, hh - .01, d - .04, { color: '#dfe9ee', cast: false }); k.box('plastic', 0, .1, s * (d / 2 - .045), w - .04, hh - .01, .05, { color: '#dfe9ee', cast: false }); }
      k.push(0, .1 + hh, -d / 2, 0, -1.92); k.box('ply', 0, 0, d / 2, w, .02, d, { cast: true }); k.box('plastic', 0, -.05, d / 2, w - .14, .05, d - .14, { color: '#dfe9ee', cast: false }); k.pop();
      k.box('water', 0, .3, 0, w - .14, .01, d - .14, { cast: false }); for (let i = 0; i < 12; i++) cylinderMould(k, -.45 + (i % 6) * .18, .16, -.12 + Math.floor(i / 6) * .22, i < 6 ? '6C-01' : '6C-02', { lid: i < 6 ? '#c43a2a' : '#2f6fc4' });
      k.sign({ head: 'CURE BOX', headBg: '#1f5fd6', headFg: '#fff', text: '15 to 25 C. Keep the lid shut.\nDo not sit here.', bg: '#fff', px: 420 }, -.2, .36, d / 2 + .002, .6, .3); k.box('plastic', .42, .36, d / 2 + .012, .13, .09, .024, { color: '#22262a', cast: false }); k.sign({ text: '19.4', bg: '#b9cbb0', fg: '#1b241a', px: 700, font: COND }, .42, .41, d / 2 + .0255, .09, .045); k.sign({ text: 'Mon 21  Tue 19\nWed __  Thu __', bg: '#fdfdfb', fg: '#1f3f8a', px: 420, font: HAND }, .42, .25, d / 2 + .002, .2, .12); k.collider(0, 0, 0, w, .62, d); });
    k.prop('cord', 0, 0, 0, { pts: [[20.6, .02, 32.2], [21.1, .012, 32.9], [22.0, .012, 33.4], [22.2, .012, 34.4]], color: '#f07a18' }); k.prop('spider-box', 22.3, 0, 34.75, { ry: .5 });
    // cylinders left out
    for (const [x, z, a] of [[19.9, 35.05, 0], [20.12, 35.15, 0], [20.34, 35.0, 1]]) { if (a) k.at(x, .055, z, .6, () => { k.push(0, 0, 0, 0, PI / 2); cylinderMould(k, 0, -.1, 0, '6C-03'); k.pop(); }); else k.at(x, 0, z, PI, () => cylinderMould(k, 0, 0, 0, '6C-03')); } k.box('ply', 20.12, 0, 35.42, .5, .02, .22, { color: '#d9c3a0', cast: false }); word(k, 'LAB', 20.15, 34.62, .4, .2, { fg: '#1f5fd6', ry: PI });
    // tamping rods, cone, scale: the kit that goes with testing fresh concrete
    k.at(21.9, 0, 30.9, .3, () => { k.cyl('metal', 0, 0, 0, .1, .3, { r2: .05, seg: 14, color: '#c9ced2', open: true, cast: true }); k.box('steelGrey', 0, 0, 0, .4, .004, .4, c1); k.pipe('metal', [.24, .01, -.2], [.26, .01, .4], .008, { seg: 6, color: '#b9bec2' }); k.cyl('metal', .45, 0, .1, .12, .21, { seg: 16, color: '#aeb4b8', cast: true }); k.prop('bucket', -.45, 0, .05, { color: '#f2f2ee' }); });
    k.prop('gang-box', 20.5, 0, 33.75, { ry: -PI / 2, label: 'KESTREL VALE QA', color: '#2a6f4e' }); k.cyl('paper', 20.35, .86, 33.3, .038, .1, { r2: .045, seg: 12, cast: false }); k.cyl('plastic', 20.35, .955, 33.3, .047, .012, { seg: 12, color: '#2a2a2a', cast: false }); k.prop('hardhat', 20.62, .855, 34.0, { ry: 1, color: '#f2f2ee', solid: false });
    // the hoist landing: aisle paint and what may wait there
    for (const x of [15.2, 19.0]) spray(k, x, 26.2, x, 35.9, .07, '#ffd21a'); word(k, 'HOIST AISLE\nKEEP CLEAR', 17.1, 33.6, 2.2, .9, { fg: '#ffd21a', px: 80 }); k.prop('cooler', 22.0, 0, 27.3, { ry: PI }); k.prop('garbage-bin', 22.9, 0, 27.25, { ry: PI + .2, label: 'GARBAGE' });
    k.prop('pallet', 16.1, 0, 27.4, { ry: .06, n: 3 });
  }

  // ================================================================================================================================================
  // Fireproofing mock-up in room 5117
  // ================================================================================================================================================
  function mockup(k) {
    const z = 31.45; for (const x of [24.5, 27.9]) { for (const s of [-.45, .45]) { k.box('lumber', x, 0, z + s, .089, 2.3, .089, { cast: true }); k.bar('lumber', [x, .05, z + s * 1.9], [x, .9, z + s], .038, .089, { cast: true }); } k.box('lumber', x, 2.3, z, .089, .14, 1.1, { cast: true }); k.collider(x, 0, z, .12, 2.4, 1.1); }
    const by = 2.61, prime = (a, b, w, d) => k.ibeam('steelRed', a, b, w, d, { cast: true }); prime([24.2, by, z], [28.2, by, z], .2, .34);
    k.ibeam('fireproof', [24.2, by, z], [26.55, by, z], .285, .41, { tf: .055, tw: .085, cast: true }); for (let i = 0; i < 44; i++) k.sphere('fireproof', 24.25 + k.rand() * 2.4, by + [-.205, .205, -.12, .12][i % 4], z + (i % 4 < 2 ? (k.rand() - .5) * .27 : (k.rand() < .5 ? -.05 : .05)), .012 + k.rand() * .02, { seg: 5, scale: [2.2, .55, 1.5], cast: false }); for (let i = 0; i < 30; i++) { const q = k.rand(); k.sphere('fireproof', 26.5 + q * q * .6, by + [-.17, 0, .1, -.09][i % 4], z + (i % 4 ? (i % 2 ? .012 : -.012) : (k.rand() - .5) * .2), .012 + (1 - q) * .022, { seg: 5, scale: [1.8, 1.1, .8], cast: false }); }
    k.at(29.3, 0, z + .1, .25, () => { k.box('steelGrey', 0, 0, 0, .4, .02, .4, { cast: true }); k.ibeam('steelRed', [0, .02, 0], [0, 1.7, 0], .2, .2, { cast: true }); k.ibeam('fireproof', [0, .02, 0], [0, 1.2, 0], .28, .28, { tf: .055, tw: .08, cast: true }); for (const y of [.45, .8]) { k.pipe('metal', [.0, y, .12], [.0, y, .22], .002, { seg: 4, color: '#d9dcde' }); k.cyl('plastic', 0, y, .15, .025, .004, { rx: PI / 2, seg: 10, color: RED, cast: false }); } tag(k, .02, 1.38, .115, 'MOCK-UP', 'Column 2 h\n38 mm to gauge', { headBg: '#1f5fd6', w: .17, h: .22 }); k.collider(0, 0, 0, .4, 1.7, .4); });
    tag(k, 26.9, 2.2, z - .16, 'MOCK-UP', 'Beam 2 h  33 mm\nArchitect Wed 14:00', { headBg: '#1f5fd6', w: .24, h: .26, ry: PI });
    // enclosure: poly on the back and east, tarp on the windy west end (animated)
    for (const [x0, z0, x1, z1] of [[23.62, 32.68, 26, 32.72], [26, 32.72, 28.2, 32.66], [28.2, 32.66, 30.35, 32.7], [30.36, 30.5, 30.38, 32.68]]) k.quad('poly', [x0, .02, z0], [x1, .02, z1], [x1, 3.05, z1], [x0, 3.05, z0], { cast: false }); k.box('lumber', 27, 3.03, 32.7, 6.9, .038, .06, c1); k.box('lumber', 23.62, 2.55, 31.5, .038, .06, 2.4, c1); for (const q of [30.35, 32.6]) k.box('lumber', 23.62, 0, q + .05, .06, 2.6, .038, { cast: true });
    // pump, hopper, bags, hose
    k.at(29.2, 0, 29.35, 0, () => { k.box('paint', 0, .3, 0, 1.2, .34, .56, { color: '#c46a1c', cast: true }); k.geo('paint', hopper(), -.2, .64, 0, { color: '#d9d4c6', cast: true }); k.cyl('paint', .42, .64, 0, .13, .24, { seg: 12, color: '#3a3f45', cast: true }); for (const s of [-1, 1]) { k.cyl('rubber', -.35, .17, s * .3 - .04, .17, .08, { rx: PI / 2, seg: 14, cast: true }); k.pipe('paint', [.45, .3, s * .2], [.45, 0, s * .2], .025, { color: '#3a3f45' }); } blob(k, 'fireproof', -.1, 0, .3, .2, { y: .92, n: 10 }); k.sign({ text: 'MIXER PUMP 2', bg: 'none', fg: '#fff', px: 260 }, .15, .46, .283, .6, .16); k.collider(0, 0, 0, 1.2, 1, .6); });
    k.prop('pallet', 26.8, 0, 29.35, {}); for (let i = 0; i < 17; i++) { const l = Math.floor(i / 4), q = i % 4; k.box('paper', 26.55 + (q % 2) * .52 + (l % 2) * .02, .15 + l * .125, 29.13 + Math.floor(q / 2) * .42, .5, .12, .4, { ry: (k.rand() - .5) * .08, color: '#e3dccb', cast: true }); } k.sign({ text: 'SPRAYED FIREPROOFING\nCementitious, 20 kg\nKeep dry', bg: 'none', fg: '#8c2a1c', px: 360 }, 26.8, .5, 28.915, .44, .24, { ry: PI }); k.collider(26.8, 0, 29.35, 1.1, .75, .9);
    k.tube('rubber', [[28.6, .4, 29.35], [28.1, .04, 29.6], [27.3, .035, 30.5], [26.6, .035, 31.9], [25.9, .035, 32.4], [26.2, .5, 32.25], [26.25, 1.1, 32.1]], .025, { bend: .25, seg: 7, cast: true });
    stain(k, 25.9, 31.5, 2.1, 1.0, '#c4bfb3'); for (let i = 0; i < 30; i++) k.sphere('fireproof', 24.4 + k.rand() * 4.2, .006, 30.8 + k.rand() * 1.5, .012 + k.rand() * .02, { seg: 5, scale: [1.4, .6, 1.2], cast: false });
    k.prop('temp-heater', 22.62, 0, 31.5, { ry: PI / 2 }); k.prop('cord', 0, 0, 0, { pts: [[22.2, .02, 31.7], [22.0, .012, 32.6], [22.1, .012, 33.9], [22.25, .012, 34.6]], color: '#f0c020' });
    // the steel beam the mock-up stands for: D/4 to D/5, half sprayed
    for (const [a, b, half] of [[27.68, 35.32, true], [36.68, 44.32, false]]) { const m = (a + b) / 2; k.ibeam('steelRed', [a, 3.74, 27], [b, 3.74, 27], .19, .4, { cast: true }); if (half) { k.ibeam('fireproof', [a + .1, 3.74, 27], [m - .5, 3.74, 27], .27, .47, { tf: .055, tw: .08, cast: true }); tag(k, m - .1, 3.72, 27.11, 'BARE STEEL', 'Hangers first, then spray', { headBg: ORANGE, w: .36, h: .2, rz: 0 }); } for (const x of [a, b]) k.box('steelGrey', x + (x === a ? -.03 : .03), 3.45, 27, .02, .56, .36, c1); }
  }
  const hopper = () => { const g = new THREE.CylinderGeometry(.42, .16, .34, 4, 1, true); g.rotateY(PI / 4); g.scale(1, 1, .72); g.translate(0, .17, 0); const i = g.index.array, n = i.length, both = new Uint16Array(n * 2); both.set(i); for (let q = 0; q < n; q += 3) { both[n + q] = i[q]; both[n + q + 1] = i[q + 2]; both[n + q + 2] = i[q + 1]; } g.setIndex(new THREE.BufferAttribute(both, 1)); return g; };

  // ================================================================================================================================================
  // Core drilling in medication room 5204, the opening beside it, and the core that must not happen
  // ================================================================================================================================================
  function coring(k) {
    const x = 14.2, z = 17.7; // approved core with its scan grid: blue = top bars, red = bottom bars, green box = clear to drill
    for (const q of [-.42, -.16, .2, .46]) { spray(k, x + q, z - .62, x + q, z + .62, .014, '#2a5fd0'); spray(k, x - .62, z + q - .03, x + .62, z + q - .03, .014, RED); } for (const [a, b, c, d] of [[-.13, -.16, .17, -.16], [.17, -.16, .17, .14], [.17, .14, -.13, .14], [-.13, .14, -.13, -.16]]) spray(k, x + a, z + b, x + c, z + d, .022, '#1fae54'); word(k, 'SCAN OK 5 OCT', x - .05, z + .78, .9, .16, { fg: '#1fae54' }); word(k, 'C-112  127 DIA', x, z - .78, .9, .15, { fg: PINK });
    k.at(x + .02, 0, z, 0, () => { // rig: base bolted to the slab, column, carriage, motor, bit, feed wheel
      k.box('paint', 0, .03, -.36, .24, .03, .42, { color: '#2b2f33', cast: true }); for (const s of [-1, 1]) for (const q of [-.52, -.2]) k.cyl('metal', s * .09, 0, q, .012, .09, { seg: 6, color: '#c9ccce', cast: false }); k.box('metal', 0, .06, -.36, .06, 1.02, .06, { color: '#d5d9dc', cast: true }); k.bar('paint', [0, .06, -.54], [0, .72, -.38], .03, .03, { color: '#2b2f33' });
      k.box('paint', 0, .62, -.27, .13, .2, .14, { color: '#2b2f33', cast: true }); k.box('paint', 0, .56, -.05, .17, .3, .2, { color: '#c8102e', cast: true }); k.cyl('paint', 0, .86, -.05, .085, .16, { seg: 12, color: '#23272b', cast: true }); k.cyl('metal', 0, .5, 0, .03, .07, { seg: 10, color: '#b9bec2', cast: false }); k.cyl('metal', 0, .02, 0, .0635, .49, { seg: 18, color: '#a9aeb2', cast: true }); k.cyl('metal', 0, .49, 0, .066, .012, { seg: 18, color: '#7d8388', cast: false });
      for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4; k.pipe('metal', [.07, .72, -.27], [.09, .72 + cos(a) * .17, -.27 + sin(a) * .17], .008, { seg: 6, color: '#c9ccce' }); k.sphere('plastic', .09, .72 + cos(a) * .17, -.27 + sin(a) * .17, .018, { seg: 8, color: '#1b1d1f' }); } k.collider(0, 0, -.2, .3, 1.1, .7); });
    k.tube('plastic', [[14.3, .62, 17.6], [14.6, .5, 17.3], [14.9, .02, 17.1], [15.05, .02, 16.7]], .007, { color: '#2f9d4a', bend: .15 }); k.at(15.15, 0, 16.75, .3, () => { k.cyl('metal', 0, 0, 0, .12, .34, { seg: 14, color: '#c9ccce', cast: true }); k.cyl('metal', 0, .34, 0, .12, .06, { r2: .05, seg: 14, color: '#c9ccce', cast: false }); k.pipe('paint', [0, .4, 0], [0, .52, 0], .012, { color: '#1b1d1f' }); k.box('plastic', 0, .52, 0, .14, .02, .025, { color: '#1b1d1f', cast: false }); });
    // slurry vacuum: drum, head, hose left lying short of the core
    k.at(13.0, 0, 18.75, .5, () => { k.cyl('metal', 0, .12, 0, .23, .5, { seg: 18, color: '#c4c9cd', cast: true }); k.cyl('paint', 0, .62, 0, .24, .16, { r2: .19, seg: 18, color: '#e0a81c', cast: true }); k.box('paint', 0, .78, 0, .12, .05, .2, { color: '#23272b', cast: false }); for (let i = 0; i < 4; i++) k.sphere('rubber', cos(i * 1.57 + .78) * .2, .06, sin(i * 1.57 + .78) * .2, .05, { seg: 8 }); k.sign({ text: 'WET ONLY\nSLURRY', bg: '#fff', fg: '#111', px: 300 }, 0, .38, .2315, .24, .14); k.collider(0, 0, 0, .48, .8, .48); });
    k.tube('rubber', [[13.05, .55, 18.55], [13.25, .3, 18.3], [13.5, .035, 18.35], [13.95, .03, 18.7], [14.4, .03, 18.95], [14.7, .03, 18.75]], .024, { bend: .2, seg: 7, cast: true });
    // slurry: ring at the core, trail to the drain
    k.sign({ key: 'l5slurry', px: 210, custom(g, w, h) {
      let r = 11; const q = () => (r = (r * 16807) % 2147483647) / 2147483647, X = (t) => w * (.12 + .78 * t), Z = (t) => h * (.5 + .07 * sin(t * 9) + .05 * sin(t * 21 + 1)), run = (wide, c, al, j) => { g.fillStyle = c; g.globalAlpha = al; for (let i = 0; i <= 90; i++) { const t = i / 90, s = h * wide * (t < .1 ? 1.5 - t * 4 : .8 + .22 * sin(t * 13 + j) + .16 * sin(t * 29) + (t > .92 ? .35 : 0)); g.beginPath(); g.ellipse(X(t) + (q() - .5) * 4, Z(t) + (q() - .5) * h * .03, s * 1.1, s, 0, 0, 7); g.fill(); } };
      run(.235, '#c9c5bb', .10, 0); run(.17, '#b9b6ae', .5, 1); run(.115, '#9f9d97', .55, 2.4); run(.055, '#7f7d78', .5, .7); g.fillStyle = '#b9b6ae'; for (let i = 0; i < 150; i++) { g.globalAlpha = .3 + q() * .5; const t = q(), s = 1 + q() * 2.6; g.beginPath(); g.arc(X(t), Z(t) + (q() - .5) * h * .85, s, 0, 7); g.fill(); }
    } }, 15.42, .0046, 18.6, 3.45, 1.15, { rx: -PI / 2, ry: -.568 }); wet.push([14.4, 17.95, .46, .24, -.57, .92], [15.5, 18.66, .75, .085, -.57, .92], [16.4, 19.22, .4, .13, -.5, .92]);
    k.prop('floor-drain', 16.6, 0, 19.35, {}); word(k, 'FD', 16.6, 19.68, .24, .16, { fg: '#2a5fd0' }); k.cyl('concreteWet', 16.6, .004, 19.35, .055, .006, { seg: 12, color: '#8b8984', cast: false });
    k.at(13.6, 0, 16.75, 0, () => { k.cyl('concreteRaw', 0, 0, 0, .058, .2, { seg: 16, cast: true, color: '#d8d5cf' }); k.cyl('concreteRaw', .17, .058, .02, .058, .24, { rx: PI / 2, ry: .4, seg: 16, cast: true, color: '#d2cfc8' }); });
    // unauthorised mark at C/3
    circle(k, 18.86, 17.2, .14, PINK); spray(k, 18.62, 17.2, 19.1, 17.2, .02, PINK); spray(k, 18.86, 16.96, 18.86, 17.44, .02, PINK); word(k, '200 CORE\nPLBG', 19.42, 17.15, .62, .32, { fg: PINK });
    // leave-out opening for the tube riser: guard on four sides, mid rail gone on the corridor side
    const g = [16.95, 13.95, 18.4, 15.2]; timberGuard(k, [g[2], g[1]], [g[0], g[1]], 0, { leave: ['mid'] }); timberGuard(k, [g[0], g[1]], [g[0], g[3]], 0); timberGuard(k, [g[0], g[3]], [g[2], g[3]], 0); timberGuard(k, [g[2], g[3]], [g[2], g[1]], 0);
    k.box('lumber', 17.7, 0, 13.62, 1.4, .038, .089, { ry: .16, color: '#f6ead8', cast: true }); k.sign({ head: 'OPENING', headBg: RED, headFg: '#fff', text: 'Leave-out for tube riser\nDrops to Level 4', bg: '#fff', px: 300 }, 16.9, .82, 14.6, .5, .3, { ry: -PI / 2 });
    // cover off the hole on the south corridor
    k.box('ply', 12.86, .009, 25.0, .72, .018, .62, { ry: .42, color: '#dcc7a2', cast: true }); k.box('metal', 12.06, .002, 24.4, .05, .004, .005, { ry: .4, cast: false });
  }

  // ================================================================================================================================================
  // Mechanical shaft riser crew, dowels, propane, standpipe
  // ================================================================================================================================================
  function shafts(k) {
    const z = 15.35; for (const [x, r, top] of [[35.05, .084, 3.3], [35.5, .084, 1.15], [36.55, .057, 3.35], [36.95, .057, 1.25]]) { k.pipe('pipeBlack', [x, -.6, z], [x, top, z], r, { seg: 14, cast: true, caps: true }); k.cyl('plastic', x, top, z, r + .006, .03, { seg: 12, color: '#e0301e', cast: false }); for (const s of [-1, 1]) k.box('paint', x, .1, z + s * (r + .008), .46, .06, .012, { color: '#c9a21c', cast: false }); for (const s of [-1, 1]) k.pipe('metal', [x + s * (r + .06), .13, z - r - .03], [x + s * (r + .06), .13, z + r + .03], .008, { seg: 6 }); k.sign({ text: x < 36 ? 'HWS 150' : 'CHWS 100', bg: '#fdfdfb', fg: '#111', px: 500, font: COND }, x, .85, z - r - .004, .13, .05, { ry: PI }); }
    for (const s of [-.17, .17]) { k.box('galv', 36.25, .02, z + s, 3.5, .08, .045, { cast: true }); }
    // next length hanging on the chain fall from a beam across the Level 6 opening
    for (const x of [34.3, 38.25]) k.prop('shore-post', x, 0, z, { inst: true, h: HEAD, color: '#d8a21a' }); k.ibeam('steelGrey', [34.15, HEAD + .1, z], [38.4, HEAD + .1, z], .15, .2, { cast: true }); k.pipe('metal', [35.5, 3.62, z], [35.5, HEAD, z], .012, { color: '#3a3f45' }); k.box('paint', 35.5, 3.4, z, .2, .26, .16, { color: '#e0a81c', cast: true }); k.pipe('metal', [35.5, 3.05, z], [35.5, 3.4, z], .008, { color: '#8a9096' }); k.pipe('pipeBlack', [35.5, 1.28, z], [35.52, 2.9, z], .084, { seg: 14, caps: true, cast: true }); k.tube('fabric', [[35.5, 3.05, z], [35.4, 2.75, z + .05], [35.52, 2.6, z + .095], [35.62, 2.75, z + .05], [35.5, 3.05, z]], .012, { color: '#8a4fbf', bend: .1 }); for (const [dx, y] of [[.09, 1.1], [.13, .9]]) k.pipe('metal', [35.5 + dx, 3.4, z + .05], [35.5 + dx, y, z + .06], .006, { color: '#8a9096' });
    tag(k, 38.04, .82, 15.7, 'LIFT PLAN', 'Riser length 2 of 6\n95 kg', { headBg: '#1f5fd6', ry: PI / 2, w: .2, h: .22, rz: 0 });
    k.prop('pipe-rack', 39.9, 0, 14.2, { len: 3, kind: 'black' }); k.prop('gang-box', 40.6, 0, 16.6, { ry: -PI / 2, label: 'NORTHFORK 11', color: '#1f5c9e', open: true });
    // dowels for the equipment curb
    k.boxMM('concreteRaw', 38.4, 0, 22.28, 41.5, .012, 22.62, { color: '#c9c5bd', cast: false }); for (let i = 0; i < 11; i++) { const x = 38.6 + i * .27, hh = .7 + (i * 7 % 3) * .02; k.pipe('rebar', [x, 0, 22.45], [x + (i % 3 - 1) * .008, hh, 22.45], .0085, { seg: 6, caps: true, cast: true }); if (i < 6) { k.cyl('plastic', x, hh - .05, 22.45, .016, .06, { seg: 8, color: '#ff5a12', cast: false }); k.cyl('plastic', x, hh + .005, 22.45, .036, .016, { seg: 10, color: '#ff5a12', cast: true }); } } word(k, 'EQUIP CURB 200', 39.4, 22.95, 1.2, .2, { ry: PI }); k.collider(39.95, 0, 22.45, 3, .72, .06); for (const [x, q] of [[41.7, 22.1], [41.85, 22.3]]) k.cyl('plastic', x, 0, q, .036, .016, { seg: 10, color: '#ff5a12', cast: false });
    for (const [x, q, ry] of [[39.35, 20.45, 0], [39.8, 20.7, 1], [40.2, 20.4, 2.1], [40.55, 20.75, .4]]) k.prop('propane-bottle', x, 0, q, { big: true, ry });
    // temporary standpipe on the outside of stair B
    const sx = 44.86, sz = 19.6; k.pipe('paint', [sx, 0, sz], [sx, 4.18, sz], .057, { seg: 14, color: '#c4141c', cast: true, solid: true }); for (const y of [.35, 2.2, 3.7]) k.box('galv', sx - .08, y, sz, .17, .04, .16, c1); k.pipe('paint', [sx, 1.3, sz], [sx + .16, 1.3, sz], .038, { seg: 12, color: '#c4141c', caps: true }); k.cyl('metal', sx + .16, 1.3, sz, .05, .09, { rz: -PI / 2, seg: 14, color: '#c8963c', cast: true }); k.cyl('paint', sx + .1, 1.36, sz, .012, .08, { seg: 6, color: '#8a9096', cast: false });
    for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, b = (i + 1) / 8 * 2 * PI; k.pipe('paint', [sx + .1 + cos(a) * .07, 1.44, sz + sin(a) * .07], [sx + .1 + cos(b) * .07, 1.44, sz + sin(b) * .07], .008, { seg: 5, color: '#c4141c' }); } k.cyl('paint', sx, 1.75, sz, .02, .05, { seg: 8, color: '#8a9096', cast: false }); k.cyl('paint', sx + .03, 1.86, sz - .035, .05, .035, { rz: -PI / 2, seg: 16, color: '#e9e9e4', cast: false }); k.sign({ text: '0', bg: '#fff', fg: '#c4141c', px: 700 }, sx + .067, 1.86, sz - .035, .05, .05, { ry: PI / 2 });
    k.sign({ head: 'FIRE', headBg: '#c4141c', headFg: '#fff', text: 'TEMPORARY STANDPIPE\nKeep 1 m clear', bg: '#fff', px: 260 }, 44.72, 2.45, 20.35, .7, .42, { ry: PI / 2 });
    k.prop('ply-stack', 45.52, 0, 19.9, { n: 38, ry: PI / 2 + .03 }); k.prop('lumber-stack', 45.42, 0, 22.4, { len: 1.6, layers: 4, ry: PI / 2 });
  }

  // ================================================================================================================================================
  // Column B/4: honeycomb at the base, partly skimmed over, now on hold
  // ================================================================================================================================================
  function honeycomb(k) {
    k.at(27, 0, 9.303, 0, () => {
      k.sign({ key: 'l5comb', px: 420, custom(g, w, hh) {
        let r = 53; const q = () => (r = (r * 16807) % 2147483647) / 2147483647; const inside = (u, v) => v > 1 - .82 * (.5 + .5 * sin(u * 5.2 + .8)) - .1 * sin(u * 17); // voids climb unevenly from the slab
        for (let i = 0; i < 1500; i++) { const u = q(), v = q(); if (!inside(u, v)) continue; const s = (2 + q() * 7) * w / 230; g.globalAlpha = .75; g.fillStyle = q() < .45 ? '#26231f' : ['#8f8a80', '#a39c8f', '#7b756b', '#b3aa9a'][i % 4]; g.beginPath(); g.ellipse(u * w, v * hh, s, s * (.6 + q() * .4), q() * 3, 0, 7); g.fill(); }
        g.globalAlpha = .96; g.fillStyle = '#c9c6bf'; g.beginPath(); g.moveTo(w * .52, hh); for (let i = 0; i <= 12; i++) g.lineTo(w * (.52 + .46 * i / 12), hh * (.4 + .09 * sin(i * 1.9) + (i < 2 ? .25 : 0))); g.lineTo(w * .98, hh); g.fill(); g.globalAlpha = .4; g.strokeStyle = '#8d8a83'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { const x = w * (.54 + q() * .4), y = hh * (.5 + q() * .45); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 8, x + 34, y + 2); g.stroke(); }
      } }, 0, .29, .002, .56, .56);
      for (const q of [-.17, -.05]) k.pipe('rebar', [q, .03, .001], [q + .004, .3, .001], .009, { seg: 6, color: '#c98a5a' });
      for (const [a, b, c, d] of [[-.29, .68, .29, .7], [-.285, .02, -.29, .68]]) k.at(0, 0, .004, 0, () => { const L = hypot(c - a, d - b); k.sign(CELLS.spray, (a + c) / 2, (b + d) / 2, 0, L, .028, { rz: atan2(d - b, c - a), color: PINK }); });
      k.sign({ text: 'HC-07\nHOLD\nWB 6/10', bg: 'none', fg: PINK, font: HAND, px: 260 }, .02, .96, .004, .5, .44);
    });
    for (let i = 0; i < 26; i++) k.box('concreteRaw', 26.6 + k.rand() * .9, .001, 9.36 + k.rand() * .3, .01 + k.rand() * .03, .008, .01 + k.rand() * .02, { ry: k.rand() * 3, cast: false }); k.prop('bucket', 27.75, 0, 9.7, { color: '#6d7378' }); k.box('metal', 27.62, .385, 9.68, .26, .004, .1, { ry: .5, rz: .1, color: '#c9ccce', cast: false }); k.tube('fabric', [[26.25, .5, 9.55], [26.5, .42, 9.9], [27.2, .4, 10.05], [27.9, .45, 9.95], [28.1, .55, 9.6]], .008, { color: PINK, bend: .3 }); for (const [x, z] of [[26.25, 9.55], [28.1, 9.6]]) k.prop('cone', x, 0, z, {});
  }

  // ================================================================================================================================================
  // Temporary services: power, light, water, fire protection, dead lights in the lobby
  // ================================================================================================================================================
  function services(k) {
    const y = 3.72; for (const [x, z, ry] of [[10.6, 11.6, 0], [19.6, 11.6, 0], [28.6, 11.6, 0], [10.6, 24.5, 0], [19.6, 24.5, 0], [28.6, 24.5, 0], [38.4, 11.6, 0], [38.4, 24.5, 0], [7.3, 17.7, PI / 2], [46.6, 17.7, PI / 2]]) { k.prop('string-lights', x, y, z, { inst: true, len: 9, on: true, ry }); k.light(x, 3.4, z, { intensity: 7, range: 9, color: '#ffe0ae' }); }
    k.prop('string-lights', 27, y - .2, 18, { len: 9, on: false }); k.tube('plastic', [[22.5, 3.85, 18], [21.7, 3.7, 17.4], [21.3, 2.4, 16.75], [21.35, .3, 16.8], [21.7, .012, 17.1], [22.3, .012, 17.3]], .0075, { color: '#f0c020', bend: .3 }); k.box('plastic', 22.36, .001, 17.32, .07, .034, .04, { ry: -.3, color: '#22262a', cast: false }); for (const s of [-.008, .008]) k.box('metal', 22.41, .014, 17.335 + s, .03, .006, .002, c1); k.prop('spider-box', 20.6, 0, 18.9, { ry: PI / 2 });
    k.prop('temp-panel', 10.4, 0, 13.7, { ry: PI }); k.prop('cord', 0, 0, 0, { pts: [[10.6, .3, 13.5], [10.9, .012, 13.0], [12.4, .012, 12.75], [14.0, .012, 12.8], [14.35, .012, 14.8], [14.1, .012, 17.0], [14.05, .3, 17.4]], color: '#f07a18' }); k.prop('cord', 0, 0, 0, { pts: [[10.2, .3, 13.5], [9.6, .012, 13.0], [9.2, .012, 16], [9.05, .012, 20], [9.2, .012, 23.4], [10.6, .012, 25.9]], color: '#f0c020' });
    k.prop('hose-reel', 9.95, 0, 22.1, { ry: PI }); k.prop('fire-extinguisher', 21.05 + .3, 0, 12.75, {}); k.prop('fire-extinguisher', 45.0, 0, 13.6, { ry: PI / 2 }); k.prop('floor-fan', 31.4, 0, 24.7, { ry: PI / 2 });
    // what comes next: shaft wall steel and liner board parked against the core, first duct hangers in the north corridor
    k.prop('stud-bundle', 24.4, 0, 23.22, { len: 3.66 }); k.prop('drywall-stack', 28.7, 0, 23.5, { n: 14, type: 'liner' }); k.sign({ head: 'PLUMBLINE', headBg: '#5a4a9c', headFg: '#fff', text: 'Shaft wall, Level 5\nStarts Thu 8 Oct at 5210', bg: '#fff', px: 300 }, 26.6, 1.35, 22.812, .56, .36);
    for (const [i, x] of [22.6, 25.0, 27.4, 29.8].entries()) { for (const s of [-.55, .55]) { k.pipe('galv', [x, 3.42, 12.3 + s], [x, H, 12.3 + s], .006, { seg: 5 }); k.cyl('galv', x, H - .02, 12.3 + s, .022, .02, { seg: 7, cast: false }); } k.box('galv', x, 3.4, 12.3, .041, .041, 1.3, { cast: true }); if (i !== 2) tag(k, x + .03, 3.28, 12.75, 'NM-11', `Supply duct\nHanger ${i + 1} of 14`, { headBg: '#1f5c9e', ry: -PI / 2, w: .16, h: .2 }); }
    // layout table and the surveyor's kit
    k.prop('plan-table', 15.3, 0, 8.72, { ry: 0 }); k.prop('total-station', 17, 0, 11.7, { ry: PI / 2, h: 1.38 }); k.at(16.1, 0, 12.45, .5, () => { k.box('plastic', 0, 0, 0, .44, .36, .32, { color: '#e0a81c', cast: true }); k.box('plastic', 0, .34, 0, .46, .03, .34, { color: '#23272b', cast: false }); }); for (let i = 0; i < 4; i++) k.cyl('paint', 16.55 + i * .08, 0, 12.6 + (i % 2) * .06, .032, .2, { seg: 10, color: [PINK, ORANGE, PINK, '#2a5fd0'][i], cast: true });
    k.at(30.5, 0, 11.7, 0, () => { k.pipe('paint', [0, .0, 0], [0, 1.72, 0], .012, { seg: 7, color: '#f2f2ee', cast: true }); for (const y of [.3, .9, 1.5]) k.cyl('paint', 0, y, 0, .0135, .3, { seg: 7, color: '#d8241c', cast: false }); k.cyl('paint', 0, 1.72, 0, .045, .1, { seg: 10, color: '#e0a81c', cast: true }); k.cyl('glassDark', -.045, 1.77, 0, .03, .01, { rz: PI / 2, seg: 10, cast: false }); for (const a of [.6, 2.6]) k.pipe('paint', [0, 1.15, 0], [cos(a) * .42, .01, sin(a) * .42], .009, { seg: 6, color: '#2b2f33', cast: true }); k.sign({ text: 'PRISM SET\nDo not touch', bg: '#f7c600', fg: '#111', px: 420 }, -.02, 1.32, 0, .16, .11, { ry: -PI / 2 }); });
    // north rooms: soffit patching off a rolling scaffold, the electricians' first drop, track for the corridor walls
    k.prop('rolling-scaffold', 8.9, 0, 4.52, { tag: 'green' }); stain(k, 8.8, 4.5, 1.7, 1.1, '#d3d0c8'); k.prop('bucket', 7.2, 0, 5.0, { color: '#6d7378' }); k.prop('gang-box', 2.25, 0, 8.75, { label: 'VOLTLINE 03', color: '#c46a1c' }); k.prop('cable-reel', 3.9, 0, 6.7, { ry: .5 }); k.prop('work-light', 10.9, 0, 6.5, { on: true, ry: -2.5 });
    // dust and boot traffic along the corridors
    for (const [x, z, a, b] of [[11, 11.8, 4, .8], [26, 11.9, 4.5, .7], [12, 24.4, 4, .8], [7.4, 18, .8, 4], [46.7, 18, .8, 5], [17, 30, 1.2, 4], [24, 24.5, 5, .9], [15, 18, 2.6, 2]]) stain(k, x, z, a, b, '#c6bdab');
  }

  // ================================================================================================================================================
  // Rain dripped in through the shaft opening and the construction joint overnight
  // ================================================================================================================================================
  function water(k) {
    for (const [x, z, a, b] of [[35.9, 24.7, 2.2, .72], [34.32, 28.7, .5, 1.9], [34.28, 21.2, .42, 1.7], [38.3, 24.1, .75, .34], [34.3, 11.6, .5, 1.0], [33.9, 13.9, .5, .55]]) { stain(k, x, z, a * 1.25, b * 1.3, '#96928a'); wet.push([x, z, a, b]); }
    k.prop('ladder', 31.5, 0, 27.95, { ry: 0, h: 4.05, lean: .2, tied: false }); k.prop('bucket', 39.6, 0, 25.4, { color: '#f0c020' }); k.at(40.2, 0, 25.5, .8, () => { k.cyl('metal', 0, .1, 0, .2, .42, { seg: 16, color: '#c4c9cd', cast: true }); k.cyl('paint', 0, .52, 0, .21, .14, { r2: .16, seg: 16, color: '#1f5c9e', cast: true }); k.tube('rubber', [[.15, .4, .1], [.5, .1, .3], [.9, .03, -.1], [1.3, .03, -.3]], .022, { bend: .2, seg: 7 }); k.collider(0, 0, 0, .42, .66, .42); });
    k.sign({ head: 'CAUTION', headBg: '#f7c600', headFg: '#111', text: 'Wet floor', bg: '#fff', px: 300 }, 33.2, .62, 24.75, .3, .34, { ry: -PI / 2, rx: -.16 }); k.box('plastic', 33.26, .0, 24.75, .02, .82, .32, { rz: .0, color: '#f7c600', cast: true });
  }

  // ================================================================================================================================================
  // Boards and drawings people read: RS-05, break results, level notice
  // ================================================================================================================================================
  function boards(k, posts, count) {
    // RS-05 on the wall of stair A
    k.at(9.292, 0, 19.75, -PI / 2, () => { k.box('ply', 0, 1.0, .012, 1.9, 1.3, .02, { cast: false }); k.sign({ key: 'l5rs05', px: 380, custom(g, w, hh) {
      g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, hh); const s = w * .74 / 56, X = (x) => w * .035 + (x + .5) * s, Z = (z) => hh * .1 + (z + .5) * s, T = (t, x, y, px, c = INK, a = 'left', wt = 700) => { g.font = `${wt} ${px}px ${COND}`; const m = g.measureText(t).width, room = w * .985 - x; if (a === 'left' && x > w * .7 && m > room) g.font = `${wt} ${px * room / m}px ${COND}`; g.fillStyle = c; g.textAlign = a; g.textBaseline = 'middle'; g.fillText(t, x, y); };
      g.fillStyle = '#e9f1da'; for (const [a, b, c, d] of [[0, 10.2, 54, 12.9], [0, 23.1, 54, 25.8], [6, 10.2, 8.7, 25.8], [45.3, 10.2, 48, 25.8], [15.2, 25.8, 19, 36]]) g.fillRect(X(a), Z(b), (c - a) * s, (d - b) * s); g.fillStyle = '#f6dcd2'; g.fillRect(X(19.05), Z(-.5), 14.5 * s, 10.3 * s); g.fillRect(X(33.6), Z(-.5), 20.9 * s, 10.5 * s); g.fillRect(X(33.6), Z(26), 20.9 * s, 10.5 * s); g.fillRect(X(48), Z(10), 6.5 * s, 16 * s);
      g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(X(-.5), Z(-.5), 55 * s, 37 * s); g.lineWidth = 1.4; for (const [a, b, c, d] of [[21, 13.2, 33, 16.6], [21, 19.4, 33, 22.8], [9.3, 14.5, 12.3, 21.5], [41.7, 14.5, 44.7, 21.5], [34.5, 14.5, 38, 17.5]]) g.strokeRect(X(a), Z(b), (c - a) * s, (d - b) * s);
      g.fillStyle = INK; for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) if (!(i === 3 && j === 2)) g.fillRect(X(i * 9) - 2.5, Z(j * 9) - 2.5, 5, 5); g.fillStyle = '#c8102e'; for (const [x, z] of posts) { g.beginPath(); g.arc(X(x), Z(z), 1.9, 0, 7); g.fill(); } g.setLineDash([6, 4]); g.strokeStyle = '#1f5fd6'; g.beginPath(); g.moveTo(X(33.6), Z(-.5)); g.lineTo(X(33.6), Z(36.5)); g.stroke(); g.setLineDash([]);
      T('RESHORING PLAN, LEVEL 5', w * .035, hh * .045, hh * .055, INK, 'left', 800); T('SHORING STAYS, POUR 14', X(44.6), Z(4.6), hh * .03, '#b03a1c', 'center'); T('STAYS', X(44.6), Z(31), hh * .03, '#b03a1c', 'center'); T('STAYS, POUR 13B', X(26.3), Z(4.6), hh * .03, '#b03a1c', 'center'); const L = w * .79; T('RS-05', L, hh * .09, hh * .1, INK, 'left', 800);
      [['Posts: ' + count, INK], ['Rooms 2250 x 2150', INK], ['Aisles 1500', INK], ['Snug, plumb, on paint', INK], ['Aisles stay open', '#3f7a1c'], ['', INK], ['Nothing comes out', RED], ['without a letter from', RED], ['Brightwater Structural', RED]].forEach(([q, c], i) => T(q, L, hh * (.22 + i * .062), hh * .046, c)); g.strokeStyle = INK; g.strokeRect(L - 4, hh * .8, w * .2, hh * .15); T('Sheet reviewed 2 Oct', L + 2, hh * .845, hh * .035); T('W. Bright', L + 6, hh * .905, hh * .05, '#1f5fd6'); g.font = `700 ${hh * .04}px ${HAND}`; g.fillStyle = '#c8102e'; g.fillText('walked Mon 16:30, all in', w * .4, hh * .965);
    } }, 0, 1.65, .024, 1.8, 1.2); });
    // break results: big board on timber legs, facing the hoist aisle
    k.at(20.6, 0, 29.36, -PI / 2, () => { for (const s of [-.82, .82]) { k.bar('lumber', [s, 0, .28], [s, 1.95, .0], .038, .089, { cast: true }); k.bar('lumber', [s, 0, -.42], [s, 1.75, -.03], .038, .089, { cast: true }); } k.push(0, 1.32, .13, 0, -.142); k.box('ply', 0, -.55, -.03, 1.72, 1.12, .018, { cast: true }); k.sign({ key: 'l5breaks', px: 380, custom(g, w, hh) {
      g.fillStyle = '#fdfdfb'; g.fillRect(0, 0, w, hh); g.fillStyle = '#143c6e'; g.fillRect(0, 0, w, hh * .13); const T = (t, x, y, px, c = INK, f = COND, wt = 700) => { g.font = `${wt} ${px}px ${f}`; g.fillStyle = c; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t, x, y); }; T('CYLINDER BREAKS, MPa', w * .02, hh * .07, hh * .1, '#fff', COND, 800);
      const cx = [.02, .36, .53, .7, .85]; ['Pour', 'Cast', '7 day', '28 day', 'Spec'].forEach((q, i) => T(q, w * cx[i], hh * .19, hh * .065, '#46515c')); BREAKS.forEach((r, j) => { const y = hh * (.29 + j * .115); g.fillStyle = j % 2 ? '#eef2f5' : '#fff'; g.fillRect(0, y - hh * .055, w, hh * .11); r.forEach((q, i) => T(q, w * cx[i], y, hh * .078, i > 1 && i < 4 ? '#1f3f9a' : INK, i > 1 && i < 4 ? HAND : COND)); });
      T('Field cured set, pour 13, 4 Oct: 28.1 and 28.9 = 81%', w * .02, hh * .81, hh * .062, '#1c7a3a', HAND); T('Strip at 75% (26.3). Released 4 Oct, W. Bright', w * .02, hh * .91, hh * .062, '#c8102e', HAND);
    } }, 0, 0, -.009, 1.66, 1.04); k.pop(); k.collider(0, 0, 0, 1.7, 1.9, .5); });
    // level notice at the hoist landing
    k.at(14.75, 0, 34.3, .85, () => { for (const s of [-.62, .62]) k.box('lumber', s, 0, -.02, .089, 2.1, .038, { cast: true }); for (const s of [-.62, .62]) k.box('lumber', s, 0, 0, .089, .038, .7, { cast: true }); k.box('ply', 0, .85, .005, 1.4, 1.2, .018, { cast: true }); k.sign({ head: 'LEVEL 5', headBg: '#143c6e', headFg: '#fff', headH: .24, text: 'Stripped Mon 5 Oct. Standing on reshores.\nDo not move a post for any reason.\nMaterial loads: ask Stonepath first.\nEast side: loaded shoring, no entry.\nCoring: scan and permit every time.', bg: '#fff', align: 'left', px: 260 }, 0, 1.45, .016, 1.34, 1.14); k.collider(0, 0, 0, 1.4, 2.1, .1); });
  }
  const BREAKS = [['Level 5 slab, west', '27 Jul', '27.8', '41.2', '35'], ['Level 5 slab, east', '30 Jul', '26.9', '39.6', '35'], ['Level 6 pour 12', '10 Sep', '26.1', '8 Oct', '35'], ['Level 6 pour 13', '24 Sep', '25.4', '22 Oct', '35']];

  // ================================================================================================================================================
  // Crews
  // ================================================================================================================================================
  function people(k) {
    const n = (id, name, trade, x, z, yaw, anim, talkLine, o = {}) => k.npc({ id, name, trade, at: W(x, 0, z), yaw, anim, talkLine, ...o });
    n('layout-bea', 'Bea Lindqvist', 'survey', 16.42, 11.7, -90, 'operate', 'Shaft walls and corridor walls go first. Everybody else measures from those lines, so I close back to two control points before I snap one.', { look: { gender: 'f', hat: '#f4f4f0', age: 41 } });
    n('struct-wes', 'Wes Bright', 'consultant', 26.3, 10.5, -35, 'tablet', 'Somebody patched this before I saw it. Now it has to be opened up again so I can see how deep it goes.', { look: { gender: 'm', hat: '#22262a', vest: 'orange', age: 52 } });
    n('lab-queenie', 'Queenie Doyle', 'labour', 19.45, 31.55, -90, 'kneel', 'The box stays between 15 and 25 degrees. I write it down every morning, even when nobody asks.', { tool: null, look: { gender: 'f', hat: '#f2c500', age: 47 } });
    n('fire-ola', 'Ola Nilsen', 'fireproofing', 26.35, 32.1, 0, 'drill-up', 'This is the sample the architect signs tomorrow. Thickness, bond, how it looks. After that every beam has to match it.', { look: { gender: 'm', hat: '#c4141c', mask: true, outfit: 'coverall', age: 44 } });
    n('l5-patch', 'Emeka Obi', 'concrete', 8.65, 4.5, 90, 'drill-up', 'Grind the fins, fill the big holes, rub the rough spots. A ceiling hides it, but the fireproofing and the hanger guys need it flat.', { at: W(8.65, 2, 4.5), tool: 'grinder', look: { hat: '#f2c500', skin: 6, mask: true } });
    n('l5-strip-a', 'Rui Tavares', 'formwork', 10.4, 32.15, 0, 'hammer', 'Nails out, then stack. If it lands on the floor with the nails in, it finds a boot.', { low: true, look: { hat: '#1f8a4c', age: 50 } });
    n('l5-strip-b', 'Deepa Nair', 'formwork', 10.6, 27.2, -90, 'carry', 'We strip, we reshore, we fly it up. Six tables for pour 15 as soon as the crane is free of pour 14.', { path: [W(10.4, 0, 27.25), W(13.2, 0, 27.25)], pathSpeed: .8, pause: 2.5, look: { gender: 'f', hat: '#1f8a4c' } });
    n('l5-core', 'Jamal Carter', 'plumbing', 14.22, 18.42, 0, 'operate', 'Scan first, permit on the post, water on, vacuum on. The vacuum quit ten minutes ago, I know, I know.', { look: { hat: '#1f5fae', skin: 5 } });
    n('l5-squeegee', 'Mirela Popa', 'labour', 38.9, 24.7, 90, 'sweep', 'All of that dripped in through the joint and the shaft last night. Water, then dust, then water again. That is Level 5.', { look: { gender: 'f', hat: '#f2c500' } });
    n('l5-riser-a', 'Tom Sikora', 'pipefitting', 38.62, 15.0, 90, 'hammer', 'The riser clamp carries the pipe, not the hanger above. Both ears sit on steel or I do not let go of the chain.', { look: { hat: '#1f5fae', age: 38 } });
    n('l5-riser-b', 'Hana Suzuki', 'pipefitting', 35.7, 13.75, 180, 'signal', 'Hold it there. Down ten. Down five. Stop.', { look: { gender: 'f', hat: '#1f5fae' } });
    n('l5-shore', 'Vince Amato', 'formwork', 10, 10.85, -90, 'walk', 'I tap every post on the way past. A snug one rings. A loose one just clunks, and then I get the wrench.', { path: [W(9.8, 0, 10.85), W(21.8, 0, 10.85)], pause: 3, look: { hat: '#1f8a4c', age: 58 } });
  }

  // ================================================================================================================================================
  // Things to read and touch
  // ================================================================================================================================================
  function interactions(k) {
    const show = (title, kicker, body) => sim.ui.modal({ title, kicker, body });
    k.interact({ id: 'l5-rs05', at: W(9.2, 1.6, 19.75), r: 2.6, label: 'Read the reshoring plan', icon: 'doc', use: () => { learn('process-reshoring', 'trade-formwork'); show('RS-05, reshoring plan', 'Drawing on the wall of stair A', [
      p('When the forms come down, posts go straight back in. The new slab is strong enough to hold itself but not the next wet floor above it. The posts pass part of that load down to the floors below.'), p('Three things to check on every post: it stands on its paint mark, it is plumb, and it is snug without lifting the slab. A post that is too tight pushes the slab up and cracks it.'),
      p('The aisles are wider than the rooms on purpose, so crews can walk and pull carts. The posts beside them are closer together to make up for it.'), p('Two areas are red on the plan. Pour 13B was placed on Saturday, so its forms and shoring have not moved. East of the joint the shoring carries the deck for pour 14. RFI-0404 keeps both in place until Wes Bright releases them in writing, after the cylinders break.')]); } });
    k.interact({ id: 'l5-breaks', at: W(20.45, 1.35, 29.36), r: 2.6, label: 'Read the break results', icon: 'list', use: () => { learn('process-concrete-testing', 'trade-concrete'); show('Cylinder breaks', 'Test board, hoist aisle', [
      sim.ui.table([{ key: 0, label: 'Pour' }, { key: 1, label: 'Cast' }, { key: 2, label: '7 day', align: 'right' }, { key: 3, label: '28 day', align: 'right' }], BREAKS), p('Strength in MPa. The slab is specified at 35 MPa, measured at 28 days. The 7 day break is an early warning: a normal mix is at about 65 to 75 percent by then.'),
      p('Lab cylinders sit in a perfect bath. The slab sits in the wind. So to strip early, the crew breaks a second set that was cured beside the slab. For pour 13 that set gave 28.1 and 28.9 MPa on 4 October. The limit was 26.3, so Wes released it.'), p('If a 28 day break comes in low, nobody demolishes anything that day. Check the test first, then ask the engineer. Cores from the slab are the next step.')]); } });
    k.interact({ id: 'l5-curebox', at: W(20.1, .75, 31.75), r: 2.2, label: 'Check the cure box', icon: 'eye', use: () => { learn('process-concrete-testing'); show('Cure box, 19.4 C', 'Sets 6C-01 and 6C-02, Level 6 columns', 'Twelve cylinders, cast yesterday. They stay in this box for the first day or two, then travel to the lab in a padded rack.\n\nThe temperature matters more than people think. Too cold and the break reads low. Too hot and it reads high at 7 days and low at 28.\n\nThe log on the lid says 21 on Monday and 19 this morning. That is a good box. Now count the sets: 6C-03 is not in it.'); } });
    k.interact({ id: 'l5-core-permit', at: W(15.36, 1.4, 16.75), r: 2.4, label: 'Read the coring permit', icon: 'shield', use: () => { learn('process-coring', 'trade-plumbing'); show('Coring permit C-112', 'Medication room 5204, 127 mm core', [
      h('ul', null, ...['Slab scanned from the top, 5 October. Bars are marked on the floor: blue on top, red below.', 'Clear square between the bars is marked in green.', 'No conduit found. Level 4 is taped off below, with a person watching.', 'Approved by Brightwater Structural. More than 900 mm from any column.', 'Water and vacuum running the whole time. Plug catcher below.'].map((s) => h('li', null, s))), p('A scan takes twenty minutes. Hitting a bar takes a review by the engineer. Hitting a live conduit can kill the driller.'), p('Good permit. The vacuum, on the other hand, is not running.')]); } });
    k.interact({ id: 'l5-points', at: W(15.3, 1.05, 9.05), r: 2.3, label: 'Look at the point list', icon: 'list', use: () => { learn('trade-survey', 'process-layout'); show('Layout, Level 5 west', 'Point list for Tuesday', [
      sim.ui.table([{ key: 'p', label: 'Point' }, { key: 'w', label: 'What' }, { key: 'd', label: 'Error', align: 'right' }], [{ p: 'CP-5-03', w: 'Control, station', d: '0 mm' }, { p: 'CP-5-04', w: 'Control, back sight', d: '1 mm' }, { p: '5210-A', w: 'Shaft wall, corner', d: '2 mm' }, { p: 'P3-N1', w: 'Corridor wall, north', d: '1 mm' }, { p: 'DR 5104', w: 'Door centre', d: '2 mm' }]),
      p('Order matters. Shaft walls and the corridor walls go first because they run through every floor and the ducts and pipes are hung from them. Patient room walls follow.'), p('Blue chalk is the edge of the track. Orange paint is what you build: wall type, door number, stud marks. Pink belongs to survey control. If you scuff a line, do not guess it back. Tell Bea.')]); } });
    k.interact({ id: 'l5-sfrm', at: W(29.25, 1.05, 31.35), r: 2.3, label: 'Push the thickness gauge in', icon: 'wrench', use: () => { learn('trade-fireproofing'); show('Gauge reads 40 mm', 'Fireproofing mock-up, column', 'The tag asks for 38 mm on the column for a two hour rating. You take several readings around the section and average them. One good spot proves nothing.\n\nA mock-up settles three arguments early: how thick, how rough, and how it sticks to primed steel. Everybody signs one piece, then the rest of the building has to match it.\n\nTiming is the hard part. Clamps and hangers go on the steel first. If they come later, somebody scrapes the fireproofing off and it has to be patched.'); } });
    k.interact({ id: 'l5-gauge', at: W(45.0, 1.8, 19.55), r: 2.7, label: 'Read the standpipe gauge', icon: 'eye', use: () => { learn('trade-sprinkler', 'process-fire-safety-plan'); show('Gauge reads zero', 'Temporary standpipe, stair B', 'Zero is right. This is a dry standpipe: it stays empty so it cannot freeze, and the fire department pumps water in from the street.\n\nThat only works if every valve on every floor is closed and capped, the connection at the street is clear, and the pipe follows the building up. It should never be more than a floor or so behind the work. Check the fire safety plan for this site.\n\nNow look down. Could you get a hose onto that valve in the dark?'); } });
    k.interact({ id: 'l5-riser-clamp', at: W(38.0, .95, 15.55), r: 2.3, label: 'Look at the riser clamps', icon: 'eye', use: () => { learn('trade-pipefitting'); show('Riser clamps', 'Mechanical shaft 5210', 'Every vertical pipe needs something to stand on. A riser clamp grips the pipe and its two ears rest on steel across the opening. Without it the whole stack hangs from the elbows.\n\nHeating pipes also grow when they get hot. The engineer picks one floor as the anchor and lets the rest slide in guides, so check the drawing before you weld anything solid.\n\nNext in this shaft: pressure test, then insulation, then the two hour shaft wall. The wall closes last, and only after the inspection.'); } });
  }
} };
