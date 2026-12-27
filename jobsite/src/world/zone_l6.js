// Level 6: the working top. West of x = 33.6 is concrete: pour 13 (24 September, walls laid out, columns going up) and its infill 13B between
// grid 3 and 5 on the north side (Saturday 3 October, three days old, still under curing blankets). East of it is the formwork deck for
// pour 14 (Thursday 8 October, 05:00). Today is Tuesday: rebar is going down from south to north, so walking the deck
// from north to south shows the order of work: bare ply, sleeves, bottom mat, conduit, chairs, top mat, screed rails.
// Two zones: 'l6-deck' (deck, core forms, guards, colliders) is always there because the whole site sees it. 'l6' is the close-up detail.
// Sleeve positions, openings and the loading bay leave-out follow lift drawing L6-14 in apps/field_layout.js.
import * as THREE from '../../vendor/three.js';
import { LEVELS, PLAN } from '../config.js';
import { timberGuard, stencil, patch } from './structure.js';

const Y = LEVELS.l6.y, D = Y - .3, JOINT = 33.6;                   // slab top, form ply top, construction joint
const MAT = D + .255;                                              // what you stand on when the top mat is tied
const AREA = [JOINT, -.5, 54.5, 36.5], OUT = .8, OUTER = [JOINT, -.5 - OUT, 54.5 + OUT, 36.5 + OUT];
const STAIR = PLAN.stairB, SHAFT = PLAN.mechShaft, LEAVE = [49.5, 5, 54.5, 13.4], WINDOW = [34.4, 18.4, 38.4, 22.8];
const SAG = [47.5, 19.0, 49.9, 21.2], TOP = [33.66, 13.6, 54.44, 36.44], LAND = [44, 8];
const DECK_HOLES = [STAIR, SHAFT], SLAB_HOLES = [...DECK_HOLES, LEAVE], BAYS = 6, BAY = (AREA[3] - AREA[1]) / BAYS;
const DECK_COLS = [36, 45, 54].flatMap((x) => [0, 9, 18, 27, 36].map((z) => [x, z])).filter(([x, z]) => !(x === 54 && z === 9));
const SLEEVES = [[39.6, 4, 'S-01', .055], [40.2, 4, 'S-02', .055], [47.5, 7.6, 'S-03', .08], [48, 25, 'S-04', .055], [48.6, 25, 'S-05', .055], [39, 29, 'S-06', .08], [39.6, 29, 'S-07', .055], [42.5, 33, 'S-08', .055], [47.2, 31.5, 'S-09', .08], [36.2, 20, 'E-01', .07], [36.8, 20, 'E-02', .07], [37.4, 20, 'E-03', .07]];
const HP = Math.PI / 2, ONE = [Infinity, Infinity], N = { cast: false }, HIDE = '+x-x+y-y+z-z', PLANE = new THREE.PlaneGeometry(1, 1), HEX = new THREE.CircleGeometry(1, 6), DISC = new THREE.CircleGeometry(1, 14), SACK = new THREE.SphereGeometry(1, 10, 6), ROLL = new THREE.CylinderGeometry(.16, .16, 1.83, 12);
const C = { orange: '#ff7a1a', yellow: '#f2b705', red: '#c8102e', steel: '#9aa1a6', blue: '#1f5fd6', chalk: '#2f6fd6', white: '#f4f3ee', dark: '#26282a', h20: '#e3b04c', wax: '#d9482b' };
const FORMPLY = ['#efe6da', '#e2d6c6', '#d6cfc6', '#dcd3c6', '#c9beb0', '#ebdfcd', '#c4b9ac', '#e6d3ba'];

// ---------------------------------------------------------------------------------------------------------------- deficiencies
const STONE = 'Cast-in-place concrete, formwork', BAR = 'Concrete reinforcement, placing and tolerances', SITE_SAFETY = 'Site safety plan, work at height';
export const DEFICIENCIES = [
  { id: 'l6-chairs', title: 'Top mat has no chairs and lies on the bottom mat', kind: 'deficiency', category: 'quality', severity: 3, trade: 'rebar', roles: ['qaqc', 'field-coordinator', 'superintendent'], at: [48.7, D + .16, 20.1], r: 1.1,
    look: 'Top mat between the two plank runs, east of stair B.',
    answers: [{ t: 'The chairs are gone and the top mat has dropped onto the bottom mat', ok: true }, { t: 'The mat dips on purpose to make room for a thicker floor finish' }, { t: 'The bars are too small for this slab' }],
    action: 'hold', why: 'Top steel works because it is near the top. Drop it 150 mm and the slab over the columns has lost most of its strength in bending, and nobody can see it once the concrete is in.', fix: 'Ironleaf lifts the mat, sets chairs at the spacing on the placing drawing, and ties it again. Keep foot traffic on the planks. Re-check height with a tape before the engineer walks it.', ref: { spec: BAR } },
  { id: 'l6-lap-short', title: 'Lap splices far too short', kind: 'deficiency', category: 'quality', severity: 3, trade: 'rebar', roles: ['qaqc', 'project-coordinator'], at: [42.6, MAT, 29.2], r: .8,
    look: 'Bar splices in the top mat, grid 5 to 6, just south of the plank run. Compare one row with the next.',
    answers: [{ t: 'These bars overlap about 200 mm; the rows beside them overlap 750', ok: true }, { t: 'Splices are never allowed in a slab' }, { t: 'The bars should be welded, not tied' }],
    action: 'ncr', why: 'A lap passes the pull from one bar to the next through the concrete. Too short and the bars slide past each other before they reach full strength. Six in a row makes a weak line across the slab.', fix: 'Add a splice bar at least one full lap longer on each side, or replace the short bars. The length comes from the lap schedule on the placing drawing, not from habit. Photograph the correction before the pour.', ref: { spec: BAR + ', splices' } },
  { id: 'l6-cover-edge', title: 'Bars touch the edge form, no concrete cover', kind: 'deficiency', category: 'quality', severity: 2, trade: 'rebar', roles: ['qaqc', 'field-coordinator'], at: [48.2, D + .23, 36.4], r: .8,
    look: 'Bar ends and the edge bar along the south edge form. Look at the small grey wheels.',
    answers: [{ t: 'The mat has slid south: bar ends are against the ply and the side spacers are missing', ok: true }, { t: 'The edge form is too low for the slab' }, { t: 'Bar ends must stick out through the form to tie into the curtain wall' }],
    action: 'punch', why: 'Without cover the bar ends rust, stain the slab edge and push the concrete off, right where the curtain wall anchors sit.', fix: 'Pull the mat back, fit side spacers like the ones further along, and check the cover with a tape against the drawing before the edge is signed.', ref: { spec: BAR + ', cover' } },
  { id: 'l6-sleeve-missing', title: 'Sleeve S-02 is not on the deck', kind: 'deficiency', category: 'coordination', severity: 2, trade: 'plumbing', roles: ['field-coordinator', 'project-coordinator', 'vdc', 'qaqc'], at: [40.2, D + .06, 4.0], r: .7,
    look: 'Survey paint on the bare ply beside sleeve S-01. The sleeve drawing is on the board nearby.',
    answers: [{ t: 'The location is painted but the sleeve was never set', ok: true }, { t: 'The paint marks a spot where the deck must not be nailed' }, { t: 'S-01 and S-02 are the same sleeve seen from two drawings' }],
    action: 'punch', why: 'A sleeve costs a few minutes today. After Thursday it is a scan, an engineer\u2019s approval, and a core drill through new rebar.', fix: 'Northfork sets the sleeve on the painted cross, checks it against the sleeve drawing and marks the size on it. The field coordinator counts all twelve before signing: three in every group is not the same as the right three.', ref: { spec: 'Lift drawing L6-14, sleeves' } },
  { id: 'l6-conduit-bunched', title: 'Conduits bunched tight together in the slab', kind: 'deficiency', category: 'coordination', severity: 2, trade: 'electrical', roles: ['field-coordinator', 'qaqc', 'vdc'], at: [36.95, D + .1, 21.9], r: .9,
    look: 'Conduits leaving the electrical room area, going south under the mat.',
    answers: [{ t: 'Nine conduits lie side by side with no gap for concrete between them', ok: true }, { t: 'Conduit is never allowed inside a slab' }, { t: 'They should be on top of the rebar so electricians can reach them' }],
    action: 'hold', why: 'A bundle this wide is a hollow in the middle of the slab. Concrete cannot flow between the pipes or under the bars above, and the slab loses strength exactly where the wall lands.', fix: 'Voltline spreads them out to the spacing the structural notes allow, or the engineer accepts a different route in writing. Fix it now, while the window in the top mat is open.', ref: { spec: 'Structural general notes, embedded conduit' } },
  { id: 'l6-debris', title: 'Sawdust, tie wire and offcuts in the form', kind: 'deficiency', category: 'housekeeping', severity: 2, trade: 'labour', roles: ['superintendent', 'field-coordinator', 'qaqc'], at: [52.9, D + .1, 34.6], r: 1.1,
    look: 'Down through the bars at the south-east corner of the deck.',
    answers: [{ t: 'The form has not been cleaned: this will be cast into the underside of the slab', ok: true }, { t: 'Sawdust is left on purpose so the ply does not stick' }, { t: 'Wind will clear it before Thursday' }],
    action: 'punch', why: 'Everything on the ply ends up in the ceiling of Level 5: rust spots from the wire, soft pockets from the sawdust, holes where the wood rots or falls out.', fix: 'Blow it toward a corner with air, pick it up by hand, and clean again right before the engineer\u2019s walk. Trades that cut on the deck cut over a tarp.', ref: { spec: STONE + ', cleaning before placing' } },
  { id: 'l6-bulkhead', title: 'Bulkhead at the leave-out is not braced', kind: 'deficiency', category: 'quality', severity: 3, trade: 'formwork', roles: ['superintendent', 'field-coordinator', 'qaqc'], at: [49.6, D + .16, 9.4], r: 1.1,
    look: 'West side of the loading bay leave-out, compared with its north and south sides.',
    answers: [{ t: 'The kickers were never installed: wet concrete will push the bulkhead over', ok: true }, { t: 'The strip along the middle of the bulkhead should not be there' }, { t: 'A bulkhead needs no bracing because the rebar holds it' }],
    action: 'hold', why: 'Fresh concrete pushes like a heavy liquid, and the vibrator makes it worse. If this lets go mid-pour, the edge of the slab runs into the leave-out and the crew is chasing it with shovels.', fix: 'Stonepath nails a kicker at every stud, same as the other two sides, and checks the line with a string. The strip in the middle stays: it forms the keyway for the next pour.', ref: { spec: STONE + ', construction joints' } },
  { id: 'l6-joint-congested', title: 'Column joint too congested to place concrete', kind: 'deficiency', category: 'quality', severity: 3, trade: 'rebar', roles: ['qaqc', 'project-coordinator', 'superintendent'], at: [45, MAT + .05, 27], r: .85,
    look: 'Top steel where it crosses the column at grid D/6. Try to picture the vibrator head going in.',
    answers: [{ t: 'The bars are so close that concrete and a vibrator cannot get through', ok: true }, { t: 'There is not enough steel over this column' }, { t: 'Column bars must stop below the slab' }],
    action: 'rfi', why: 'If the stone in the mix cannot pass between the bars, you get a void inside the most heavily loaded joint on the floor. It looks fine from above.', fix: 'Send photos and measured gaps to Brightwater Structural today. Usual answers: spread the bars within the allowed band, bundle them the way the engineer details it, or use a mix with smaller stone here. Not a decision for the crew.', ref: { spec: BAR + ', clear spacing' } },
  { id: 'l6-dowels', title: 'Column dowels without caps', kind: 'hazard', category: 'safety', severity: 3, trade: 'rebar', roles: ['hse', 'superintendent', 'field-coordinator'], at: [18, Y + 1.05, 27], r: .7,
    look: 'Column starter bars at grid D/3, beside the south walkway.',
    answers: [{ t: 'Twelve bar ends at waist height with nothing on them', ok: true }, { t: 'The bars are bent slightly out of plumb' }, { t: 'The bars are too short to splice the next cage' }],
    action: 'stop-work', why: 'Someone trips on a cord here and falls on steel. Every other column on this floor is capped, so this one was missed or somebody borrowed the caps.', fix: 'Ironleaf fits caps rated for impalement now, before the walkway opens again. Keep a pail of them at the top of the stair.', ref: { spec: 'Site safety plan, impalement protection' } },
  { id: 'l6-form-gap', title: 'Open joint in the form ply', kind: 'deficiency', category: 'quality', severity: 2, trade: 'formwork', roles: ['qaqc', 'field-coordinator'], at: [37.0, D + .02, 1.82], r: .8,
    look: 'Joint between two sheets on the bare deck, near the north edge. The joints around it are taped.',
    answers: [{ t: 'The joint is about 35 mm open and will leak cement paste', ok: true }, { t: 'Gaps are left between sheets so the wood can swell' }, { t: 'The tape on the other joints has to come off before the pour' }],
    action: 'punch', why: 'The paste runs out and leaves the stone behind: a honeycombed stripe in the soffit, grout on the Level 5 floor, and possibly on somebody\u2019s head.', fix: 'Fit a filler strip, back it from below, tape it and nail both sheets down. Loose sheet edges are also a trip hazard for the rebar crew.', ref: { spec: STONE + ', tightness' } },
  { id: 'l6-oil-rebar', title: 'Form oil on the reinforcing', kind: 'deficiency', category: 'quality', severity: 2, trade: 'formwork', roles: ['qaqc', 'field-coordinator'], at: [52.2, MAT, 27.0], r: .9,
    look: 'Dark, shiny bars next to the pump sprayer that is lying on its side.',
    answers: [{ t: 'Form release oil has spilled on the bars, so concrete will not grip them', ok: true }, { t: 'New bars are always black and shiny' }, { t: 'It is water and will dry by Thursday' }],
    action: 'punch', why: 'Reinforcing only works if the concrete sticks to it. Light rust is fine and even helps. Oil is not.', fix: 'Wipe and degrease the bars or swap them, and mop up what is on the ply. Oil the forms before the first bar is landed, never after.', ref: { spec: BAR + ', surface condition' } },
  { id: 'l6-shaft-guard', title: 'Only caution tape on one side of the shaft opening', kind: 'hazard', category: 'safety', severity: 3, trade: 'formwork', roles: ['hse', 'superintendent', 'field-coordinator'], at: [34.42, D + .75, 16.0], r: .85,
    look: 'West side of the mechanical shaft blockout, where you step off the elevator lobby.',
    answers: [{ t: 'Three sides have a guardrail, this side has tape: tape does not stop a fall', ok: true }, { t: 'The opening should be filled with concrete on Thursday' }, { t: 'The guardrail on the other sides is too high' }],
    action: 'stop-work', why: 'It is more than 4 m to the mesh on Level 5, and this is the side people walk past. Tape is a message, not a barrier.', fix: 'Close the lobby exit until Stonepath puts the fourth rail up. Whoever took it off to pass material down should have closed the area first.', ref: { spec: SITE_SAFETY + ', openings' } },
  { id: 'l6-tieoff', title: 'Lifeline tied to rebar, anchor post missing', kind: 'hazard', category: 'safety', severity: 3, trade: 'formwork', roles: ['hse', 'superintendent'], at: [39.0, MAT + .15, 35.2], r: .8,
    look: 'Next to the gap in the south guardrail left for the pump hose. Compare the two painted anchor positions.',
    answers: [{ t: 'Anchor 1 is an empty base plate and the retractable is hooked to a tie wire on the mat', ok: true }, { t: 'A retractable lifeline is not allowed on a concrete deck' }, { t: 'The guardrail gap makes the anchors unnecessary' }],
    action: 'stop-work', why: 'A fall arrest anchor has to hold many times a person\u2019s weight. A tied rebar mat holds nothing: it lifts, and the lifeline goes over with the worker.', fix: 'Nobody works at the hose gap until anchor 1 is bolted down, tagged and checked by a competent person. Use anchor 2 in the meantime if the line reaches without swinging.', ref: { spec: SITE_SAFETY + ', fall arrest anchors' } },
  { id: 'l6-toeboard', title: 'No toe board, loose hardware above the mast climber', kind: 'hazard', category: 'safety', severity: 2, trade: 'formwork', roles: ['hse', 'field-coordinator'], at: [55.18, D + .14, 27.1], r: .9,
    look: 'East deck guardrail, level with grid D, and what is lying beside it.',
    answers: [{ t: 'The toe board is missing and clamps and wedges are stored at the edge', ok: true }, { t: 'The guardrail posts lean the wrong way' }, { t: 'The netting must be removed before the pour' }],
    action: 'observation', why: 'The glazing crew works on the mast climber straight below. A form clamp off this edge falls more than 20 m.', fix: 'Clear the hardware into a bucket now, put the toe board and net back, then ask why it was opened.', ref: { spec: 'Site safety plan, falling objects' } },
  { id: 'l6-ply-wind', title: 'Loose plywood at the north edge', kind: 'hazard', category: 'safety', severity: 3, trade: 'formwork', roles: ['hse', 'superintendent', 'field-coordinator'], at: [14.6, Y + .5, 2.0], r: 1.2,
    look: 'Form ply beside the north guardrail. Check the bands, then look at the wind sock.',
    answers: [{ t: 'The bands are cut and nothing holds the top sheets down', ok: true }, { t: 'Plywood has to stand on edge outdoors' }, { t: 'There is too much ply on the slab for its strength' }],
    action: 'stop-work', why: 'A sheet of ply is a sail. The forecast is building all week, and north of this edge is an occupied hospital with an entrance and a helipad.', fix: 'Band it, or stack lumber on it, and move it at least 3 m back from the edge before the crew leaves for coffee. High wind check at the end of every shift.', ref: { spec: 'Site safety plan, high wind procedure' } },
  { id: 'l6-blanket-gap', title: 'Curing blanket blown back', kind: 'deficiency', category: 'quality', severity: 2, trade: 'concrete', roles: ['qaqc', 'superintendent'], at: [26.4, Y + .05, 4.55], r: 1.1,
    look: 'Curing blankets on pour 13B, on the north side between grid 3 and 5.',
    answers: [{ t: 'One blanket has folded back and left three-day-old concrete open to the cold and wind', ok: true }, { t: 'Blankets should come off after one day so the slab can dry' }, { t: 'The blankets are upside down' }],
    action: 'punch', why: 'Concrete gains strength from water and warmth. Last night went down to 3 C. The open patch dries and cools faster than the rest, so it ends up weaker and cracks first.', fix: 'Pull the blanket back, overlap the edges, weight them with lumber and sandbags, and check the maturity logger reading for that area before anyone loads it.', ref: { spec: 'Cast-in-place concrete, curing and cold weather protection' } },
  { id: 'l6-good-slump', title: 'Slump test done properly', kind: 'good', category: 'quality', severity: 1, trade: 'concrete', roles: ['qaqc', 'project-coordinator'], at: [6.2, Y + .25, 30.2], r: .9,
    look: 'Test station for this morning\u2019s column concrete: cone, rod, tape, cylinders and the cure box.',
    answers: [{ t: 'Nothing wrong: flat rigid base, cone beside the sample, slump read to the middle, cylinders labelled and going into a heated box', ok: true }, { t: 'The concrete has slumped, so the truck must be rejected' }, { t: 'Cylinders must be left on the slab so they cure like the building' }],
    action: 'praise', why: 'The slump tells you in two minutes if water was added. The cylinders tell you the strength in 7 and 28 days, but only if they spend the first night level, still and warm.', fix: 'Leave it alone and say thank you. Ask for the reading: 115 mm against a target of 120, plus or minus 30.' },
  { id: 'l6-good-stairb', title: 'Stair opening guarded and signed', kind: 'good', category: 'safety', severity: 1, trade: 'formwork', roles: ['hse', 'field-coordinator'], at: [43.2, Y + .6, 21.62], r: .9,
    look: 'Guardrail around the stair B blockout.',
    answers: [{ t: 'Nothing wrong: rails and toe boards on all sides, a self-closing gate at the landing, bar ends capped', ok: true }, { t: 'The guardrail should be painted red' }, { t: 'A cover would be better than a guardrail on a stair people use' }],
    action: 'praise', why: 'A stair that people use cannot be covered, so it gets a full guard and a gate that closes by itself. This keeps the second way off the deck open.', fix: 'Leave it. Use it as the example when you talk to the crew about the shaft opening ten steps west.' },
];

export default {
  id: 'l6',
  init(sim) {
    sim.props.define('l6-chair', { solids: null, build: chair }); sim.props.define('l6-bolster', { solids: null, build: bolster });
    sim.pour14 = createPour(sim);
    sim.zones.define({ id: 'l6-deck', name: 'Level 6 deck', lazy: false, chunk: ONE, build(k, s) { k.bucket = 'shell'; deck(k); guards(k); blockouts(k); core(k); westColumns(k); shellColliders(k, s); } });
    sim.zones.define({
      id: 'l6', name: 'Level 6', blurb: 'Forms, rebar and the climbing core', lazy: true, chunk: ONE, nearDistance: 45, openTop: true, ambience: 'rooftop', light: { exposure: 1, hemi: 1, sun: 1 },
      // the deck is 300 mm below the slab, inside the Level 5 box too: the smaller volume wins, so this stays a hair smaller than a standard level
      bounds: { min: [-.5, D - .05, -.5], max: [54.5, D + 4.4, 36.5] },
      build(k, s) { this.extra = []; build(k, s, this); },
    });
  },
};

// ---------------------------------------------------------------------------------------------------------------- small helpers
const minus = (r, h) => { const [a, b, c, d] = r, [p, q, s, t] = h; if (p >= c || s <= a || q >= d || t <= b) return [r]; const o = [], z0 = Math.max(b, q), z1 = Math.min(d, t); if (q > b) o.push([a, b, c, q]); if (t < d) o.push([a, t, c, d]); if (p > a) o.push([a, z0, p, z1]); if (s < c) o.push([s, z0, c, z1]); return o; };
const cutRect = (r, holes) => holes.reduce((l, h) => l.flatMap((x) => minus(x, h)), [r]).filter(([a, b, c, d]) => c - a > .02 && d - b > .02);
const spans = (from, to, cuts) => { let s = [[from, to]]; for (const [p, q] of cuts) s = s.flatMap(([a, c]) => (q <= a || p >= c ? [[a, c]] : [[a, p], [q, c]])); return s.filter(([a, c]) => c - a > .06); };
const steps = (a, b, d) => { const n = Math.max(1, Math.round((b - a) / d)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
const inside = (r, x, z, p = 0) => x > r[0] - p && x < r[2] + p && z > r[1] - p && z < r[3] + p;
// Horizontal face, texture shifted at random so neighbouring sheets never repeat
function flat(k, mat, [x0, z0, x1, z1], y, o = {}) {
  const t = k.sim.mats.get(mat).userData.tile || 1, u = o.still ? 0 : k.rand(), v = o.still ? 0 : k.rand(), w = x1 - x0, d = z1 - z0; return k.quad(mat, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { cast: false, ...o, uvRect: [u, v, u + w / t, v + d / t] });
}
const line = (k, x0, z0, x1, z1, y, w = .014, color = C.chalk) => k.geo('paint', PLANE, (x0 + x1) / 2, y, (z0 + z1) / 2, { rx: -HP, ry: Math.atan2(-(z1 - z0), x1 - x0), scale: [Math.hypot(x1 - x0, z1 - z0), w, 1], color, cast: false });
const spot = (k, mat, x, y, z, rx, rz, color, ry = 0) => k.geo(mat, DISC, x, y, z, { rx: -HP, ry, scale: [rx, rz, 1], uvU: rx, uvV: rz, color, cast: false });
const STAINS = [0, 1, 2].map((n) => ({ key: 'l6-stain' + n, px: 100, bg: 'none', custom(g, W, H) { const r = (i) => { const s = Math.sin((i + n * 31) * 127.1) * 43758.5; return s - Math.floor(s); }; for (let i = 0; i < 26; i++) { const a = r(i) * 6.28, d = r(i + 40) * .27, R = (.1 + r(i + 80) * .15) * Math.min(W, H), x = W * (.5 + Math.cos(a) * d), y = H * (.5 + Math.sin(a) * d), f = g.createRadialGradient(x, y, R * .3, x, y, R); f.addColorStop(0, 'rgba(255,255,255,.26)'); f.addColorStop(.75, 'rgba(255,255,255,.12)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, W, H); } } }));
// Soft-edged mark on a floor: damp, dust, cement splash. w, d in metres
const stain = (k, x, y, z, w, d, color, ry = k.rand() * 6) => { const t = STAINS[Math.floor(k.rand() * 3)]; k.sign({ ...t, px: 128 / w }, x, y, z, w, d, { rx: -HP, ry, color }); };
const sack = (k, x, y, z, ry) => { k.geo('fabric', SACK, x, y + .07, z, { ry, scale: [.29, .075, .165], cast: true, color: '#cfc7b0' }); k.geo('fabric', SACK, x + Math.cos(ry) * .3, y + .06, z - Math.sin(ry) * .3, { ry, scale: [.06, .03, .06], cast: false, color: '#bdb49b' }); };
const spray = (k, text, x, y, z, w, h, o = {}) => k.decal({ text, fg: o.fg || C.wax, px: o.px || 120, weight: 800 }, x, y, z, w, h, { ry: o.ry || 0 });
const cross = (k, x, z, y, r, color) => { line(k, x - r, z, x + r, z, y, .022, color); line(k, x, z - r, x, z + r, y + .0005, .022, color); };

// ---------------------------------------------------------------------------------------------------------------- deck formwork
function deck(k) {
  const drops = [36, 45, 54].flatMap((x) => [0, 9, 18, 27, 36].map((z) => [x - 1.2, z - 1.2, x + 1.2, z + 1.2])), under = [...DECK_HOLES, ...drops], q = { cast: true };
  // sheets 2.44 x 1.22, laid in running bond
  for (let j = 0, z = OUTER[1]; z < OUTER[3] - .01; j++, z += 1.22) for (let x = OUTER[0] - (j % 2 ? 1.22 : 0); x < OUTER[2] - .01; x += 2.44) for (const [a, b, c, d] of cutRect([Math.max(OUTER[0], x), z, Math.min(OUTER[2], x + 2.44), Math.min(OUTER[3], z + 1.22)], DECK_HOLES)) {
    const gap = Math.abs(z - (OUTER[1] + 1.22 * 3)) < .01 && a < 37 && c > 37 ? .035 : 0; flat(k, 'ply', [a + .0025, b + .0025 + gap, c - .0025, d - .0025], D, { color: k.rand() < .1 ? '#ffffff' : FORMPLY[Math.floor(k.rand() * FORMPLY.length)] });
  }
  for (const r of cutRect(OUTER, DECK_HOLES)) flat(k, 'ply', r, D - .004, { color: '#3a2a1c' });
  for (const r of cutRect(OUTER, under)) { const [a, b, c, d] = r; k.quad('ply', [a, D - .018, b], [c, D - .018, b], [c, D - .018, d], [a, D - .018, d], { cast: false, color: '#cdb291' }); } // soffit seen from Level 5
  k.slab('ply', OUTER, D, .16, DECK_HOLES, { skip: HIDE, surface: 'wood' });
  for (const [x0, z0, x1, z1] of [[OUTER[0], OUTER[1], OUTER[2], OUTER[1]], [OUTER[2], OUTER[1], OUTER[2], OUTER[3]], [OUTER[0], OUTER[3], OUTER[2], OUTER[3]]]) k.boxMM('ply', x0 - (x0 === x1 ? .001 : 0), D - .018, z0 - (z0 === z1 ? .001 : 0), x1 + .001, D - .001, z1 + .001, { cast: false, color: '#c9ab84' });
  // timber joists on aluminium-yellow bearers
  const oj = { ...q, color: C.h20, skip: '+y' };
  for (const x of steps(OUTER[0] + .1, OUTER[2] - .1, .46)) for (const [a, b] of spans(OUTER[1] + .02, OUTER[3] - .02, under.filter((h) => x > h[0] - .04 && x < h[2] + .04).map((h) => [h[1], h[3]]))) k.boxMM('lumber', x - .04, D - .178, a, x + .04, D - .018, b, oj);
  for (const z of steps(OUTER[1] + .45, OUTER[3] - .45, 1.82)) for (const [a, b] of spans(OUTER[0] + .05, OUTER[2] - .05, under.filter((h) => z > h[1] - .06 && z < h[3] + .06).map((h) => [h[0], h[2]]))) k.boxMM('lumber', a, D - .378, z - .05, b, D - .178, z + .05, { ...oj, color: '#d9a03c' });
  // edge form: ply, two plates and a kicker at every stud, standing on the outrigger
  const edge = (x, z, ry, len) => k.at(x, D, z, ry, () => {
    k.boxMM('ply', 0, 0, 0, len, .3, .019, { ...q, color: '#cba277' }); k.boxMM('lumber', 0, .26, .019, len, .298, .108, { ...q, color: '#e9d6b6' }); k.boxMM('lumber', 0, 0, .019, len, .038, .108, N); k.boxMM('lumber', 0, 0, .44, len, .038, .53, { ...N, color: '#dcc7a4' });
    for (const u of steps(.3, len - .3, .92)) { k.bar('lumber', [u, .25, .07], [u, .03, .46], .038, .089, { cast: true, color: u % .7 > .4 ? '#f3e3c8' : '#d8c19c' }); k.boxMM('lumber', u - .019, .038, .019, u + .019, .26, .1, N); }
    k.collider(len / 2, 0, .02, len, .3, .08, { tag: 'edge-form', surface: 'wood' });
  });
  edge(AREA[0], AREA[3], 0, AREA[2] - AREA[0]); edge(AREA[2], AREA[1], Math.PI, AREA[2] - AREA[0]); edge(AREA[2], AREA[3], HP, AREA[3] - LEAVE[3]); edge(AREA[2], LEAVE[1], HP, LEAVE[1] - AREA[1]);
}
// People cannot jump the guard: a taller invisible fence that only the player feels (crane loads and sight lines pass)
function fence(k, a, b, y, h = 1.95) { const { G } = k.sim.physics, dx = b[0] - a[0], dz = b[1] - a[1]; k.collider((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, Math.hypot(dx, dz), h, .06, { ry: Math.atan2(-dz, dx), tag: 'guardrail', info: { groups: (G.DYNAMIC << 16) | G.PLAYER } }); }
const HOSE = [39.4, 41.1], NOTOE = [25.9, 28.3];
function guards(k) {
  const o = OUT - .06, n = -.5 - o, s = 36.5 + o, e = 54.5 + o, w = JOINT - .1, g = (a, b, leave) => { timberGuard(k, a, b, D, { leave }); if (leave) return; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); k.at(a[0], D, a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => k.quad('debrisNet', [0, .02, -.012], [L, .02, -.012], [L, 1.06, -.012], [0, 1.06, -.012], N)); };
  g([w, -.42], [w, n]); g([w, n], [44, n]); g([44, n], [e, n]); g([e, n], [e, NOTOE[0]]); g([e, NOTOE[0]], [e, NOTOE[1]], ['toe']); g([e, NOTOE[1]], [e, s]); g([e, s], [HOSE[1], s]); g([HOSE[0], s], [w, s]); g([w, s], [w, 36.42]);
  for (const [a, b] of [[[w, n], [e, n]], [[e, n], [e, s]], [[e, s], [w, s]], [[w, n], [w, -.42]], [[w, s], [w, 36.42]]]) fence(k, a, b, D, 2.2);
  // hose opening: two chains on removable posts
  for (const x of [HOSE[0], HOSE[1]]) k.box('metal', x, D, s, .05, 1.15, .05, { color: C.yellow }); for (const y of [.5, 1.02]) for (let i = 0; i < 12; i++) { const u = (i + .5) / 12, x = HOSE[0] + (HOSE[1] - HOSE[0]) * u; k.box('metal', x, D + y - .14 * Math.sin(u * Math.PI), s, .15, .045, i % 2 ? .02 : .045, { ...N, color: i % 2 ? C.red : C.white }); }
  k.collider((HOSE[0] + HOSE[1]) / 2, D, s, HOSE[1] - HOSE[0], 1.1, .06, { tag: 'guardrail' });
}
// Box forms round the openings, with the stair B landing, its guard and gate
function blockouts(k) {
  const q = { cast: true, color: '#c79d70' }, boxForm = (r, inner, sides) => {
    const [a, b, c, d] = r, t = .019 * (inner ? 1 : -1); for (const [s, x0, z0, x1, z1] of [['n', a, b, c, b + t], ['s', a, d, c, d - t], ['w', a, b, a + t, d], ['e', c, b, c - t, d]]) { if (!sides.includes(s)) continue; k.boxMM('ply', Math.min(x0, x1), D, Math.min(z0, z1), Math.max(x0, x1), Y, Math.max(z0, z1), q); const p = inner ? .06 : -.06, ns = s === 'n' || s === 's'; k.box('lumber', (x0 + x1) / 2 + (s === 'w' ? p : s === 'e' ? -p : 0), Y - .04, (z0 + z1) / 2 + (s === 'n' ? p : s === 's' ? -p : 0), ns ? c - a : .089, .038, ns ? .089 : d - b, { cast: true, color: '#ead8ba' }); k.collider((x0 + x1) / 2, D, (z0 + z1) / 2, ns ? c - a : .08, .3, ns ? .08 : d - b, { tag: 'blockout', surface: 'wood' }); }
  };
  boxForm(SHAFT, true, 'nswe'); for (const x of [35.6, 36.9]) k.boxMM('lumber', x, Y - .13, SHAFT[1], x + .038, Y - .041, SHAFT[3], q); k.boxMM('lumber', SHAFT[0], Y - .13, 16, SHAFT[2], Y - .041, 16.038, q);
  boxForm(STAIR, true, 'nswe');
  const [sx0, sz0, sx1, sz1] = SHAFT, p = .05; timberGuard(k, [sx1 + p, sz0 - p], [sx0 - p, sz0 - p], Y - .3); timberGuard(k, [sx1 + p, sz1 + p], [sx1 + p, sz0 - p], Y - .3); timberGuard(k, [sx0 - p, sz1 + p], [sx1 + p, sz1 + p], Y - .3);
  fence(k, [sx0 - .06, sz0 - p], [sx0 - .06, sz1 + p], D, 2.2); for (const [a, b] of [[[sx1 + p, sz0 - p], [sx0 - p, sz0 - p]], [[sx1 + p, sz1 + p], [sx1 + p, sz0 - p]], [[sx0 - p, sz1 + p], [sx1 + p, sz1 + p]]]) fence(k, a, b, D, 2.2);
  // stair B: landing at slab level over the top flight, guard all round, gate on the east side
  const [a, b, c, d] = STAIR, mid = (a + c) / 2, door = [14.9, 15.95]; k.boxMM('ply', a + .02, Y - .04, b + .02, c - .02, Y, 16.08, { solid: true, surface: 'wood', cast: true, color: '#d8b98f' }); for (const x of [a + .35, mid, c - .35]) k.boxMM('lumber', x - .04, D + .001, b + .03, x + .04, Y - .04, 16.06, q);
  timberGuard(k, [c - .1, 16.1], [mid, 16.1], Y); timberGuard(k, [mid, 16.14], [mid, 19.8], Y); timberGuard(k, [a + .02, b + .05], [c - .02, b + .05], Y); timberGuard(k, [a + .05, d], [a + .05, b], Y); timberGuard(k, [c - .02, d - .05], [a + .02, d - .05], Y); timberGuard(k, [c - .05, door[1]], [c - .05, d], Y);
  for (const [q0, q1] of [[[a, d], [a, b]], [[c, d], [a, d]], [[c, door[1]], [c, d]], [[a, b], [c, b]], [[c, 16.1], [mid, 16.1]], [[mid, 16.14], [mid, 19.8]]]) fence(k, q0, q1, Y);
  k.box('metal', c - .02, Y, door[0] - .02, .06, 1.12, .06, { color: C.yellow }); k.box('metal', c - .02, Y, door[1] + .03, .06, 1.12, .06, { color: C.yellow }); k.at(c - .02, Y, door[1], -.42, () => { for (const y of [.18, .55, 1.0]) k.boxMM('metal', .04, y, -.02, 1.0, y + .05, .02, { color: C.yellow }); k.boxMM('metal', .95, .18, -.02, 1.0, 1.05, .02, { color: C.yellow }); }); // gate swung out over the plank run
  // leave-out bulkheads: north and south braced, west one not
  const [lx, lz0, lx1, lz1] = LEAVE, stud = (x, z, ry) => k.at(x, D, z, ry, () => { k.boxMM('lumber', -.019, 0, 0, .019, .28, .089, N); k.bar('lumber', [0, .24, .08], [0, .03, .56], .038, .089, { cast: true, color: '#efdcbc' }); });
  for (const [x, z, ry, len, lean] of [[lx, lz0, 0, lx1 - lx, 0], [lx1, lz1, Math.PI, lx1 - lx, 0], [lx, lz1, HP, lz1 - lz0, .11]]) k.push(x, D, z, ry, lean, 0) && (k.boxMM('ply', 0, 0, 0, len, .11, .019, q), k.boxMM('ply', 0, .19, 0, len, .3, .019, q), k.boxMM('lumber', 0, .105, -.03, len, .195, .012, { cast: true, color: '#e6cfa6' }), k.boxMM('lumber', 0, .262, .019, len, .3, .108, { cast: true, color: '#ead8ba' }), k.pop());
  for (const u of steps(lx + .3, lx1 - .3, .85)) { stud(u, lz0 + .02, 0); stud(u, lz1 - .02, Math.PI); } stud(lx + .03, lz1 - .45, HP);
  k.collider((lx + lx1) / 2, D, lz0, lx1 - lx, .3, .08, { tag: 'bulkhead' }); k.collider((lx + lx1) / 2, D, lz1, lx1 - lx, .3, .08, { tag: 'bulkhead' }); k.collider(lx + .02, D, (lz0 + lz1) / 2, .08, .3, lz1 - lz0, { tag: 'bulkhead' });
}
// Ramp from the slab to the bare ply on the north side
function shellColliders(k) {
  const L = Math.hypot(1.5, .3), a = Math.atan2(.3, 1.5); k.box('ply', JOINT + .74, D + .135, 11.5, L, .025, 1.25, { rz: -a, solid: true, surface: 'wood', cast: true, color: '#e2c497' }); for (let i = 0; i < 5; i++) k.box('lumber', JOINT + .2 + i * .28, Y - .04 - i * .056, 11.5, .03, .02, 1.2, { ...N, rz: -a }); for (const z of [10.95, 12.05]) k.bar('lumber', [JOINT + .02, Y - .1, z], [JOINT + 1.3, D + .03, z], .04, .1, N);
}

// ---------------------------------------------------------------------------------------------------------------- climbing core
const TOPC = Y + 4;
// Wall reinforcing: two curtains. a,b = plan ends of the centre line
function wallBars(k, a, b, t, y0, h, o = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), open = o.gap || [], bar = { cast: true, seg: 4 };
  k.at(a[0], y0, a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => { for (const s of [-1, 1]) {
    const d = s * (t / 2 - .055); for (const u of steps(.06, L - .06, o.v || .22)) { const g = open.find(([p, q]) => u > p && u < q), e = k.rand() * .1; k.pipe('rebar', [u, g ? g[2] : 0, d], [u + (k.rand() - .5) * .03, h - e, d], .0095, bar); }
    for (let v = .25; v < h - (o.free ?? .8); v += o.w || .22) for (const [p, q] of spans(0, L, open.filter((g) => v < g[2]).map((g) => [g[0], g[1]]))) k.pipe('rebar', [p, v, d + s * .016], [q, v, d + s * .016], .0075, bar);
    if (o.cap) k.boxMM('metal', 0, h - .08, d - .035, L, h + .012, d + .035, { color: C.orange, cast: true });
  } });
}
// Joint lines, tie holes and cement stains on a stripped wall face. Local x along the wall, +z out of it
function strippedFace(k, x, z, ry, len, h, door) {
  k.at(x, Y, z, ry, () => {
    for (let u = 1.22; u < len - .2; u += 1.22) for (const [a, b] of spans(0, h, door && u > door[0] && u < door[1] ? [[0, door[2]]] : [])) patch(k, 'concreteRaw', u, a, .014, b - a, .003, '#cfccc6'); patch(k, 'concreteRaw', len / 2, 2.44, len, .013, .0032, '#cbc8c1');
    for (let u = .6; u < len - .2; u += 1.22) for (const v of [.45, 1.5, 2.7, 3.6]) if (!door || u < door[0] - .1 || u > door[1] + .1 || v > door[2] + .1) { const done = k.rand() < .35; k.geo('concreteRaw', HEX, u, v, .004, { scale: done ? .034 : .028, color: done ? '#e9e7e2' : '#6f6c67', cast: false }); if (k.rand() < .4) patch(k, 'concreteRaw', u + .01, v - .5 - k.rand() * .3, .02 + k.rand() * .03, .5, .0036, '#dfdcd5'); }
  });
}
// Working platform on brackets along the south face of the core: planks, guard, net
function platform(k, x0, x1, y, z0, z1, o = {}) {
  const w = z1 - z0, nb = Math.max(2, Math.round((x1 - x0) / 1.7)); for (let i = 0; i < Math.round(w / .24); i++) k.boxMM('lumber', x0 + (i % 2) * .05, y - .04, z0 + i * .24 + .004, x1 - (i % 3) * .04, y, z0 + i * .24 + .234, { cast: true, color: ['#e6d3b1', '#cdb48c', '#dcc7a2', '#bfa884'][(i * 3 + Math.round(y)) % 4] }); k.collider((x0 + x1) / 2, y - .08, (z0 + z1) / 2, x1 - x0, .08, w, { surface: 'wood', tag: 'platform' });
  const st = { cast: true, color: '#c33a28' }; for (let i = 0; i < nb; i++) { const x = x0 + .3 + (x1 - x0 - .6) * i / (nb - 1); if (o.hung) { for (const z of [z0 + .08, z1 - .06]) k.pipe('metal', [x, y - .1, z], [x, o.hung, z], .02, { ...st, seg: 5 }); k.bar('metal', [x, y - .08, z0], [x, y - .08, z1], .08, .08, st); } else { k.bar('metal', [x, y - .1, z0], [x, y - .1, z1], .1, .12, st); k.bar('metal', [x, y - .1, z0 + .05], [x, y - 1.5, z0 + .05], .08, .1, st); k.bar('metal', [x, y - .16, z1 - .15], [x, y - 1.4, z0 + .08], .06, .06, st); } }
  const gap = o.gap; if (gap) { timberGuard(k, [x1, z1], [gap[1], z1], y); timberGuard(k, [gap[0], z1], [x0, z1], y); } else timberGuard(k, [x1, z1], [x0, z1], y); timberGuard(k, [x1, z0], [x1, z1], y); timberGuard(k, [x0, z1], [x0, z0], y);
}
function core(k) {
  const [x0, , , z1] = PLAN.elevatorCore, h = 4, wall = (a, b, t, o) => k.wall('concreteRaw', a, b, Y, h, t, { cast: true, surface: 'concreteRaw', color: '#f3f1ec', ...o });
  // west shaft of the south bank: lift 7 poured Friday, stripped yesterday
  wall([x0, z1 - .15], [25.2, z1 - .15], .3); wall([x0 + .15, 19.6], [x0 + .15, z1 - .3], .3); wall([x0, 19.5], [25.2, 19.5], .2, { openings: [{ at: 2.1, w: 1.3, h: 2.2 }] }); wall([25.05, 19.6], [25.05, z1 - .3], .3);
  strippedFace(k, x0, z1, 0, 4.2, h); strippedFace(k, x0, 19.4, -HP, 3.4, h); strippedFace(k, 25.2, 19.4, Math.PI, 4.2, h, [1.45, 2.75, 2.2]);
  for (const [a, b, t] of [[[x0, z1 - .15], [25.2, z1 - .15], .3], [[x0 + .15, 19.6], [x0 + .15, z1 - .3], .3], [[x0, 19.5], [25.2, 19.5], .2]]) wallBars(k, a, b, t, TOPC - .02, 1.05, { w: .4, free: .3, cap: true, v: .3 });
  stencil(k, 'LEVEL 6', x0 - .006, Y + 2.15, 21.1, 1.7, .5, { ry: -HP }); k.sign({ text: 'LIFT 7\nPOURED FRI 2 OCT 2026', bg: 'none', fg: '#1d1e20', px: 170 }, x0 - .007, Y + 1.5, 20.4, 1.0, .3, { ry: -HP });
  for (const [x, z, ry] of [[22.2, z1, 0], [24.2, z1, 0], [x0, 20.3, -HP]]) k.at(x, Y + 3.05, z, ry, () => { k.box('metal', 0, 0, .004, .2, .25, .01, { ...N, color: '#7a4e3c' }); });
  // climbing brackets hang from the top anchors, trailing platform underneath for patching tie holes
  platform(k, x0 + .02, 25.1, TOPC - .45, z1 + .02, z1 + 1.46); platform(k, x0 + .1, 25.0, Y + 1.5, z1 + .06, z1 + 1.02, { hung: TOPC - .5 });
  k.pipe('metal', [24.5, Y + 1.5, z1 + .75], [24.5, TOPC + .5, z1 + .75], .02, { color: C.yellow, seg: 5 }); k.pipe('metal', [24.86, Y + 1.5, z1 + .75], [24.86, TOPC + .5, z1 + .75], .02, { color: C.yellow, seg: 5 }); for (let v = 1.8; v < 4.4; v += .3) k.pipe('metal', [24.5, Y + v, z1 + .75], [24.86, Y + v, z1 + .75], .012, { ...N, color: C.yellow });
  // middle shaft: gang forms closed both sides, ready to pour
  k.prop('form-panel', 27.12, Y, z1, { ry: Math.PI, w: 3.82, h: 4, label: 'S2 OUT' }); k.boxMM('ply', 25.2, Y, z1 - .32, 29.1, TOPC, z1 - .3, { cast: true, color: '#c49a6c' }); k.boxMM('ply', 25.2, Y, 19.6, 29.0, TOPC, 19.62, { cast: true, color: '#c49a6c' });
  k.boxMM('ply', 29.02, Y, 19.62, 29.1, TOPC, z1 - .3, { cast: true, solid: true, color: '#b98f64' }); for (const v of [.5, 1.6, 2.7, 3.6]) k.boxMM('lumber', 29.1, Y + v, 19.7, 29.19, Y + v + .16, z1 - .35, { cast: true, color: C.h20 }); k.boxMM('ply', 29.0, Y, z1 - .3, 29.12, TOPC, z1, { cast: true });
  k.boxMM('concreteRaw', 25.2, TOPC - .7, z1 - .3, 29.0, TOPC - .66, z1, { cast: false, color: '#55524d' }); wallBars(k, [25.25, z1 - .15], [28.95, z1 - .15], .3, TOPC - .6, 1.55, { w: .3, free: .6, cap: true }); wallBars(k, [25.25, 19.5], [28.95, 19.5], .2, TOPC - .6, 1.55, { w: .3, free: .6, cap: true });
  platform(k, 25.24, 29.0, TOPC - .95, z1 + .32, z1 + 1.44, { gap: [26.72, 27.48] }); k.ladder(27.1, Y, TOPC - .95, z1 + 1.62, 0);
  // east shaft: steel only, boxout and embeds tied in
  wallBars(k, [29.1, z1 - .15], [33, z1 - .15], .3, Y, 4.35); wallBars(k, [32.85, 19.6], [32.85, z1 - .3], .3, Y, 4.35); wallBars(k, [29.1, 19.5], [33, 19.5], .2, Y, 3.0, { gap: [[1.15, 2.45, 2.25]] });
  for (const [a, b, c, d] of [[30.22, 0, 30.26, 2.24], [31.54, 0, 31.58, 2.24], [30.22, 2.2, 31.58, 2.24]]) k.boxMM('ply', a, Y + b, 19.4, c, Y + d, 19.6, { cast: true, color: '#d2ab7e' }); k.bar('lumber', [30.26, Y + .15, 19.5], [31.54, Y + 2.1, 19.5], .038, .089, { cast: true }); k.bar('lumber', [30.26, Y + 1.1, 19.45], [31.54, Y + 1.1, 19.45], .038, .089, { cast: true });
  for (const x of [30.3, 32.1]) k.box('metal', x, Y + 3.05, z1 - .02, .2, .25, .012, { color: '#7a4e3c' }); k.collider(31.05, Y, z1 - .15, 3.9, 4, .3, { tag: 'rebar' }); k.collider(32.85, Y, 21.1, .3, 4, 3.1, { tag: 'rebar' }); k.collider(29.66, Y, 19.5, 1.12, 3, .2, { tag: 'rebar' }); k.collider(32.3, Y, 19.5, 1.4, 3, .2, { tag: 'rebar' });
  for (const [a, b] of [[[32.5, z1 + .02], [32.2, z1 + 1.55]], [[30.3, z1 + .02], [30.3, z1 + 1.8]]]) k.bar('lumber', [a[0], Y + 2.9, a[1]], [b[0], Y + .05, b[1]], .038, .14, { cast: true }); // raker braces on the cage
}

// ---------------------------------------------------------------------------------------------------------------- columns
// Twelve 25M starters with two ties. o: {h, caps, y}
function starters(k, x, z, o = {}) {
  const y = o.y ?? Y, h = o.h || 1.3, s = .225, b = { seg: 5, cast: true, caps: true }; for (const [i, j] of [[-1, -1], [-.33, -1], [.33, -1], [1, -1], [1, -.33], [1, .33], [1, 1], [.33, 1], [-.33, 1], [-1, 1], [-1, .33], [-1, -.33]]) { const e = (k.rand() - .5) * .03, t = h - k.rand() * .05; k.pipe('rebar', [x + i * s, y - .02, z + j * s], [x + i * s + e, y + t, z + j * s + e], .0128, b); if (o.caps !== false) { k.box('plastic', x + i * s + e, y + t - .05, z + j * s + e, .036, .055, .036, { ...N, color: C.orange }); k.box('plastic', x + i * s + e, y + t + .004, z + j * s + e, .078, .016, .078, { cast: true, color: C.orange }); } }
  for (const v of o.ties || [.32, .72]) { const q = s + .02; for (const [p, r] of [[[-q, -q], [q, -q]], [[q, -q], [q, q]], [[q, q], [-q, q]], [[-q, q], [-q, -q]]]) k.pipe('rebar', [x + p[0], y + v, z + p[1]], [x + r[0], y + v, z + r[1]], .0065, { seg: 4, cast: true }); }
  if (o.solid !== false) k.collider(x, y, z, .5, h, .5, { tag: 'rebar' });
}
function westColumns(k) {
  // grid A/1 and B/1 poured this morning-minus-one: stripped, wrapped in poly to keep the water in
  for (const [x, z, tag] of [[0, 0, 'A/1'], [0, 9, 'B/1']]) { k.box('concreteRaw', x, Y, z, .6, 4.1, .6, { cast: true, solid: true, shade: [.86, 1] }); for (const v of [.6, 1.9, 3.2]) k.box('paint', x, Y + v, z, .635, .05, .635, { ...N, color: '#c9c2a0' }); k.box('poly', x, Y + .02, z, .63, 3.9, .63, { cast: false, skip: '+y-y' }); stencil(k, tag, x + .33, Y + 2.05, z, .4, .19, { ry: HP, px: 170 }); starters(k, x, z, { y: Y + 4.1, h: 1.0, solid: false, ties: [.3] }); }
  k.prop('column-form', 0, Y, 18, { h: 3.9, label: 'C1' }); k.prop('column-form', 0, Y, 27, { h: 3.9, label: 'D1' }); k.prop('column-form', 9, Y, 0, { h: 3.9, label: 'A2' }); k.prop('column-form', 9, Y, 27, { h: 3.9, label: 'D2' });
}

// ---------------------------------------------------------------------------------------------------------------- Level 6 detail
function build(k, sim, zone) {
  const kit = (name) => { const kk = new sim.Kit(sim, { zone: 'l6', chunk: ONE, rand: sim.rng('l6-' + name) }); kk.bucket = 'detail'; return kk; };
  for (const [x, z] of [[0, 36], [9, 9], [9, 18], [18, 9]]) k.prop('rebar-column', x, Y, z, { h: 4.3 }); k.prop('form-panel', 27.0, Y, 19.4, { w: 3.6, h: 4, brace: false, label: 'S2 LOBBY' });
  slabMarks(k); blankets(k); westGear(k, sim); hoistSide(k);
  deckMarks(k); edges(k); mats(k); embedded(k); columnsOnDeck(k); planks(k); screeds(k); hoses(k); leaveOut(k); faults(k);
  const st = kit('staging'); staging(st); const g = st.finish(); g.detail.name = 'l6-staging'; zone.extra.push(g.detail, g.shell); sim.pour14._staging(st, g); k.tris += st.tris;
  zone.extra.push(sim.pour14._mesh());
  boards(k, sim); people(k, sim); for (const d of DEFICIENCIES) k.deficiency(d);
}

// Chalk grid, wall layout and room numbers on the young slab
function slabMarks(k) {
  const y = Y + .004, grid = '#b8413a'; for (const [x, n] of [[0, 1], [9, 2], [18, 3], [27, 4]]) { for (const [a, b] of spans(-.3, 36.3, [[x - .5, x - .5], ...(x === 27 ? [[13, 23]] : [])])) line(k, x + .6, a, x + .6, b, y, .012, grid); spray(k, `${n} + 600`, x + .85, y, 11.55, .5, .16, { ry: HP, fg: grid }); }
  for (const [z, n] of [[0, 'A'], [9, 'B'], [18, 'C'], [27, 'D'], [36, 'E']]) for (const [a, b] of spans(-.3, 33.4, z === 18 ? [[9, 12.5], [20.8, 33.2]] : [])) { line(k, a, z - .6, b, z - .6, y + .0004, .012, grid); if (a < 1) spray(k, `${n} - 600`, 2.2, y, z - .75, .5, .16, { fg: grid }); }
  // walls: two chalk lines per partition, tick marks where doors go
  const wall = (x0, z0, x1, z1, doors = []) => { const dx = x1 === x0 ? .062 : 0, dz = dx ? 0 : .062, L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L; for (const [a, b] of spans(0, L, doors.map((d) => [d - .6, d + .6]))) for (const s of [-1, 1]) line(k, x0 + ux * a + dx * s, z0 + uz * a + dz * s, x0 + ux * b + dx * s, z0 + uz * b + dz * s, y, .009, C.chalk); for (const d of doors) { const x = x0 + ux * d, z = z0 + uz * d; line(k, x - ux * .6 - uz * .12, z - uz * .6 - ux * .12, x - ux * .6 + uz * .12, z - uz * .6 + ux * .12, y, .03, C.wax); line(k, x + ux * .6 - uz * .12, z + uz * .6 - ux * .12, x + ux * .6 + uz * .12, z + uz * .6 + ux * .12, y, .03, C.wax); spray(k, 'DR', x, y, z, .3, .16, { fg: C.wax }); } };
  wall(6, 10.2, 18.9, 10.2, [2.45, 9.55]); wall(6, 25.8, 21, 25.8, [2.7, 6.6]); for (const x of [6, 12, 18]) { wall(x, .5, x, 10.1); wall(x, 25.9, x, 35.6); } for (const x of [9.5, 12]) { wall(x, 7.5, x + 2.5, 7.5, [1.25]); wall(x === 12 ? 14.5 : x, 7.5, x === 12 ? 14.5 : x, 10.1); }
  wall(12.9, 12.9, 20.4, 12.9); wall(12.9, 23.1, 20.4, 23.1); wall(12.9, 16.4, 20.4, 16.4, [1.2, 5]); wall(12.9, 19.6, 18.6, 19.6, [1.2]); wall(6, 11.4, 6, 24.6, [3.2, 7.4, 11.0]);
  for (const [t, x, z, w] of [['6101', 3.0, 5.0, 1.5], ['6102', 9.2, 4.6, 1.5], ['6103', 15.2, 5.9, 1.5], ['6121', 3.0, 30.2, 1.4], ['6120', 9.0, 32.6, 1.4], ['6119', 15.0, 30.6, 1.4], ['CARE TEAM 6203', 16.2, 14.4, 2.1], ['MEDS\n6204', 15.3, 19.0, 1.0], ['CLEAN\nUTIL 6205', 16.9, 17.2, 1.2], ['CORRIDOR N', 14.6, 11.5, 1.9], ['CORRIDOR S', 14.0, 24.5, 1.9], ['ELEVATOR LOBBY', 27, 17.4, 2.6], ['WC', 10.75, 8.35, .5], ['WC', 13.25, 8.35, .5]]) spray(k, t, x, y, z, w, t.includes('\n') ? .5 : .3, { fg: t[0] === '6' ? '#c13c22' : C.blue, px: 130 });
  for (const [x, z] of [[6, 3.4], [12, 4.6]]) { cross(k, x + .1, z, y + .001, .2, '#1e8f4e'); spray(k, 'CL HEADWALL', x + .8, y, z - .02, .9, .15, { fg: '#1e8f4e' }); }
  // stub-ups cast into pour 13: washroom sleeves with yellow caps, headwall conduits taped red, elevator lobby fire alarm box
  for (const x of [9.5, 12]) { for (const [dx, dz, r, h, c] of [[1.9, 8.2, .062, .16, '#3a3c40'], [.5, 9.5, .035, .22, '#b86a3c'], [.66, 9.5, .035, .24, '#b86a3c'], [1.05, 9.5, .045, .12, '#3a3c40']]) { k.cyl('metal', x + dx, Y, dz, r, h, { ...N, color: c, seg: 9 }); k.cyl('plastic', x + dx, Y + h - .02, dz, r * 1.12, .03, { ...N, color: C.yellow, seg: 9 }); } const hx = x < 10 ? 6 : 12, hz = x < 10 ? 3.6 : 4.8; for (let i = 0; i < 4; i++) { k.cyl('plastic', hx, Y, hz + i * .1, .014, .3 + (i % 2) * .06, { ...N, color: '#8d9397', seg: 6 }); k.cyl('plastic', hx, Y + .28 + (i % 2) * .06, hz + i * .1, .0155, .05, { ...N, color: C.red, seg: 6 }); } }
  // finish: a damp patch by the hose, trowel burns, boot prints toward the stair
  for (const [x, z, a, b] of [[10.6, 23.7, 2.6, 1.7], [11.9, 24.6, 1.4, 1.0], [24.6, 27.4, 2.4, 1.2], [5.4, 32.6, 2.6, 1.8]]) stain(k, x, y + .001, z, a, b, '#62605c', .4); for (let i = 0; i < 30; i++) { const u = k.rand(), x = 1 + k.rand() * 31, z = u < .4 ? 10.8 + k.rand() * 2.2 : u < .8 ? 23.6 + k.rand() * 2 : 27 + k.rand() * 8; stain(k, x, y - .001, z, .8 + k.rand() * 2.2, .5 + k.rand() * 1.1, ['#8a867f', '#e4e1d9', '#94897a', '#7a766f'][i % 4]); }
  // joint between pour 13 and the three-day-old infill
  for (const [a, b, c, d] of [[19.05, -.4, 19.05, 9.85], [19.05, 9.85, 33.5, 9.85]]) line(k, a, b, c, d, y - .0005, .012, '#8b8781'); spray(k, 'POUR 13B   3 OCT', 21.6, y, 10.3, 1.7, .2, { fg: '#1e8f4e' }); spray(k, 'POUR 13   24 SEP', 16.9, y, 10.75, 1.6, .18, { fg: '#1e8f4e' });
}

// Insulated curing blankets, lapped and weighted. One has blown back.
function blanketGeo(seed, L, W, fold) {
  const nx = 2 * Math.round(L / .36), rows = [-.5, -.475, -.33, -.16, 0, .16, .33, .475, .5], nz = rows.length - 1, P = [], U = [], CC = [], I = [], r = (n) => { const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5; return s - Math.floor(s); };
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const hem = j < 2 || j > nz - 2, end = i === 0 || i === nx, puff = !hem && i % 2 === 1; let x = L * i / nx, z = W * rows[j] + (hem ? Math.sin(x * 1.7 + seed) * .025 : 0), y = hem || end ? .012 + .02 * Math.max(0, Math.sin(x * 2.3 + seed * 2)) : puff ? .062 + r(i * 9 + j) * .03 : .02 + r(i * 5 + j) * .012, c = hem ? 1.0 : puff ? .8 + .16 * r(i * 3 + j) : .52 + .1 * r(i + j * 7);
    if (fold && x > L - fold) { const e = x - (L - fold), a = e / .32; if (a < Math.PI) { x = L - fold + Math.sin(a) * .32; y = .3 - Math.cos(a) * .3 + .01 + r(j) * .03; } else { x = L - fold - (e - Math.PI * .32); y = .46 + r(i + j * 5) * .06 - (e - 1) * .12; } c = hem ? 1 : c * 1.15; }
    P.push(x, y, z); U.push(x, z); c = Math.min(1, c); CC.push(c, c, c);
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j; I.push(a, a + 1, a + nz + 2, a, a + nz + 2, a + nz + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(CC, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function blankets(k) {
  const W = 1.83, tone = ['#8fa0a8', '#6f8693', '#98a19f', '#7b909c', '#a3a79f', '#647d8c', '#8a9aa4'], put = (i, x, z, L, fold) => k.geo('tarp', blanketGeo(i, L, W, fold), x, Y + (i % 2) * .014, z, { cast: false, color: tone[i % 7], ry: (k.rand() - .5) * .025 });
  let i = 0; for (let r = 0; r < 5; r++) { const z = 1.05 + r * 1.74; put(i++, 19.2, z, r === 2 ? 8.6 : 7.6, r === 2 ? 2.6 : 0); if (r < 4) put(i++, r === 2 ? 27.5 : 26.55, z + .05, r === 2 ? 5.8 : 6.8, 0); else put(i++, 27.6, z, 5.6, 0); }
  for (const [x, z, L, ry] of [[22.5, .35, 3.6, .02], [30.2, .3, 3.2, -.03], [20.0, 5.0, 3.4, HP - .04], [30.6, 8.85, 3.6, .02], [23.8, 8.75, 3.0, -.02], [33.2, 5, 3.6, HP], [26.6, 1.95, 2.4, .5]]) k.box('lumber', x, Y + .07, z, L, .038, .089, { ry, cast: true, color: k.rand() < .5 ? '#ecd8b4' : '#cbb389' });
  for (const [x, z, a] of [[26.9, 3.3, .2], [24.0, 3.6, 1.2], [28.9, 7.0, 2.2], [21.4, 7.1, .6], [31.7, 3.5, 1.9], [25.0, 6.9, .9], [27.3, 8.9, .1]]) sack(k, x, Y + .05, z, a);
  for (const [x, z] of [[19.75, 9.35], [20.2, 9.42]]) k.geo('tarp', ROLL, x, Y + .16, z - .1, { rx: HP, ry: .1, cast: true, color: tone[x > 20 ? 1 : 4], scale: [1, .5, 1] });
  // the open patch: pale, dry, with drying cracks
  flat(k, 'concrete', [25.25, 3.75, 27.45, 5.3], Y + .003, { color: '#f4f2ec' }); for (const [a, b, c, d] of [[25.6, 4.1, 26.5, 4.55], [26.5, 4.55, 27.2, 4.4], [26.4, 4.53, 26.7, 5.2]]) line(k, a, b, c, d, Y + .0045, .005, '#6d6a65');
  k.box('plastic', 23.4, Y, 9.98, .2, .1, .15, { cast: true, color: C.yellow }); k.sign({ text: 'P13B-2', bg: '#111', fg: '#7dff9a', px: 500 }, 23.4, Y + .06, 10.056, .13, .05); k.tube('plastic', [[23.33, Y + .03, 9.92], [23.2, Y + .02, 9.7], [23.35, Y + .015, 9.2]], .004, { color: C.red, seg: 4 }); k.box('lumber', 23.75, Y, 9.98, .04, .9, .04, { cast: true }); k.sign({ head: 'POUR 13B', headBg: '#1e8f4e', text: 'Placed Sat 3 Oct. Blankets stay on until Fri 9 Oct. Ask Stonepath first.', border: '#1e8f4e', px: 300 }, 23.75, Y + .78, 10.005, .5, .34);
}

function westGear(k, sim) {
  const horse = (x, z, ry) => k.at(x, Y, z, ry, () => { k.box('lumber', 0, .7, 0, 1.1, .089, .089, { cast: true }); for (const a of [-.42, .42]) for (const s of [-1, 1]) k.bar('lumber', [a, .74, 0], [a + a * .15, 0, s * .28], .038, .089, { cast: true }); });
  // north rooms: layout still open, form ply by the edge, saw station
  k.prop('ply-stack', 11.6, Y, 2.0, { n: 14, form: true, ry: .03 }); k.prop('table-saw', 5.3, Y, 5.6, { ry: .4, guard: true }); for (let i = 0; i < 9; i++) k.box('ply', 5.9 + k.rand() * 1.2, Y + .002, 6.0 + k.rand() * .9, .12 + k.rand() * .4, .018, .08 + k.rand() * .2, { ry: k.rand() * 3, cast: false, color: '#dcb68c' }); stain(k, 5.3, Y + .007, 6.2, 2.4, 1.6, '#ecd19c', .3); stain(k, 5.6, Y + .008, 6.0, 1.3, 1.0, '#f5dfb2', 1.3);
  k.prop('lumber-stack', 2.2, Y, 13.2, { ry: HP, len: 3.66, layers: 9 }); k.prop('garbage-bin', 4.4, Y, 8.6, { label: 'WOOD ONLY', ry: 2 });
  // support strip between stair A and the core: tool crib, power, wind sock, the only seat with a view
  k.prop('gang-box', 13.7, Y, 17.2, { ry: HP }); k.prop('gang-box', 13.7, Y, 18.7, { ry: HP }); k.at(13.7, Y + .84, 17.35, .3, () => { k.cyl('paper', 0, 0, 0, .035, .11, { ...N, r2: .043, color: '#f3efe6', seg: 10 }); k.cyl('plastic', 0, .108, 0, .046, .012, { ...N, color: '#6b3b23', seg: 10 }); }); k.box('paper', 13.6, Y + .84, 16.95, .3, .004, .22, { ...N, ry: .2 }); k.box('cardboard', 13.72, Y + .84, 18.6, .34, .09, .26, { cast: true, ry: -.15 }); k.sign({ text: 'DONUTS', bg: '#f7b7cf', fg: '#7a1f45', px: 260 }, 13.72, Y + .934, 18.6, .3, .2, { rx: -HP, ry: HP });
  k.prop('temp-panel', 19.6, Y, 21.2, { ry: -HP }); k.prop('spider-box', 19.7, Y, 23.6, { ry: -.6 }); k.prop('cooler', 13.5, Y, 20.4, { ry: HP }); k.prop('fire-extinguisher', 20.4, Y, 12.6, { ry: Math.PI }); k.prop('wind-sock', 19.6, Y, 14.2, { h: 3.4 }); k.prop('porta-potty', 13.7, Y, 21.9, { ry: HP });
  k.prop('cord', 0, Y, 0, { pts: [[19.5, 23.4], [20.6, 24.6], [22.5, 24.9], [25, 24.4], [28.5, 24.7], [31.6, 26.4], [31.4, 28.6]] }); k.prop('cord', 0, Y, 0, { color: C.orange, pts: [[19.4, 23.8], [18.4, 25.0], [16.2, 26.2], [12.5, 26.4], [10.4, 28.6]] });
  // south-west: this morning's column pour. bucket, wash tub and the test station
  k.prop('concrete-bucket', 3.0, Y, 33.2, { ry: .5 }); stain(k, 3.6, Y + .006, 32.2, 2.0, 1.3, '#55534f', .5); testStation(k); horse(1.6, 23.4, .2); horse(1.7, 22.0, .1); k.box('ply', 1.65, Y + .789, 22.7, .62, .018, 2.4, { cast: true, ry: .1, color: '#c49a6c' });
  for (let i = 0; i < 4; i++) k.box('ply', 7.0, Y + i * .11, 34.2, 2.4, .1, .62, { cast: true, color: '#b98f68', ry: i * .03 }); k.box('paint', 7.0, Y + .44, 34.2, 2.3, .06, .08, { cast: true, color: '#51718a' });
  // south rooms, grid 3 to 4: cages tied on horses, ready to fly
  horse(20.7, 31.2, HP); horse(23.6, 31.2, HP); horse(20.7, 33.0, HP); horse(23.6, 33.0, HP); k.prop('rebar-column', 24.2, Y + 1.06, 31.2, { rz: HP, h: 4.2, solid: false }); k.prop('rebar-column', 24.2, Y + 1.06, 33.0, { rz: HP, h: 4.2, solid: false }); k.collider(22.1, Y, 31.2, 4.2, 1.3, .6, { tag: 'rebar' }); k.collider(22.1, Y, 33.0, 4.2, 1.3, .6, { tag: 'rebar' }); k.sign({ text: 'C/4  L6-L7\nREADY TO FLY', bg: '#f7c600', px: 300 }, 21.2, Y + 1.5, 31.52, .5, .2);
  k.prop('rebar-bender', 25.6, Y, 28.6, { ry: Math.PI }); k.prop('rebar-bundle', 21.6, Y, 28.6, { len: 6 });
  // gang form lying face up, cleaned and oiled for the east shaft, slings already on
  for (const z of [30.4, 33.6]) k.box('lumber', 30.0, Y, z, 4.2, .1, .1, { cast: true }); k.prop('form-panel', 30.0, Y + .42, 33.9, { rx: -HP, w: 3.9, h: 4, brace: false, label: 'S3 OUT' }); stain(k, 29.3, Y + .425, 31.6, 2.0, 1.4, '#3b2a18', .4); stain(k, 30.6, Y + .426, 32.7, 2.0, 1.2, '#3b2a18', 1.2);
  for (const s of [-1, 1]) k.tube('metal', [[30 + s * 1.25, Y + .4, 29.95], [30 + s * 1.1, Y + .5, 30.6], [30 + s * .5, Y + .44, 31.1], [30.05, Y + .5, 31.3]], .012, { color: '#8a8f92', seg: 5, cast: true }); k.at(30.05, Y + .47, 31.35, 0, () => { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; k.pipe('metal', [Math.cos(a) * .1, 0, Math.sin(a) * .14], [Math.cos(a + .63) * .1, 0, Math.sin(a + .63) * .14], .015, { ...N, color: '#f2b705' }); } });
  k.prop('sling-set', 26.4, Y, 35.2, { ry: Math.PI });
  for (const [x, z] of [[20.8, 24.15], [25.4, 24.2]]) k.dyn('cone', x, Y, z); k.tube('plastic', [[20.8, Y + .62, 24.15], [23.1, Y + .5, 24.2], [25.4, Y + .62, 24.2]], .006, { color: C.yellow, seg: 4 }); k.dyn('bucket', 16.6, Y, 27.6); k.dyn('broom', 6.6, Y, 7.4, { rx: 1.5, ry: .4 }); k.dyn('tool-bag', 10.4, Y, 28.2, { ry: .6 }); void sim;
  k.sign({ text: 'WE FORM IT\nWE POUR IT\nWE STRIP IT\nWE HEAR ABOUT IT', bg: 'none', fg: '#2a2a28', px: 240 }, 13.36, Y + .42, 18.7, .56, .36, { ry: -HP });
}
// Slump cone, rod, tape, air meter, cylinders and the heated cure box
function testStation(k) {
  k.at(6.2, Y, 30.2, .15, () => {
    k.box('galv', 0, 0, 0, .75, .006, .6, { cast: false }); k.cyl('galv', .2, .006, .02, .1, .3, { r2: .05, seg: 16, cast: true, open: true }); for (const s of [-1, 1]) { k.box('galv', .2 + s * .1, .19, .02, .05, .012, .03, N); k.box('galv', .2 + s * .115, .006, .02, .06, .008, .06, N); } k.pipe('metal', [-.38, .312, .05], [.27, .312, 0], .008, { cast: true, color: '#c9cdd0', caps: true });
    // the slumped sample: 115 mm down from the 300 mm cone, read to the middle of the top
    k.geo('concreteWet', new THREE.LatheGeometry([[0, .186], [.05, .184], [.085, .168], [.105, .12], [.118, .06], [.138, .018], [.15, 0]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 18), -.16, .006, .03, { cast: true, color: '#e6e4df' }); k.box('paint', -.16, .19, .028, .018, .125, .002, { ...N, color: C.yellow }); for (let i = 0; i < 5; i++) k.box('paint', -.16, .2 + i * .025, .0295, .018, .002, .001, { ...N, color: '#111' });
    // air meter
    k.cyl('metal', .75, 0, -.15, .11, .2, { color: '#b9bec2', seg: 14, cast: true }); k.cyl('metal', .75, .2, -.15, .115, .05, { color: '#8a9095', seg: 14 }); k.cyl('metal', .75, .25, -.15, .05, .05, { r2: .03, color: '#d9dcde', seg: 10 }); k.cyl('metal', .75, .31, -.12, .055, .02, { rx: HP, color: C.white, seg: 14 }); k.pipe('metal', [.66, .26, -.15], [.84, .26, -.15], .008, N);
    // cylinders, lids on, labelled
    for (let i = 0; i < 6; i++) { const x = -.85 - (i % 3) * .17, z = -.05 + Math.floor(i / 3) * .19; k.cyl('plastic', x, 0, z, .054, .205, { color: '#e9e7e0', seg: 12, cast: true }); k.cyl('plastic', x, .205, z, .058, .014, { color: '#d8262c', seg: 12, cast: false }); k.sign({ text: `COL-${1 + (i >> 1)}\n${i % 2 ? '28 D' : '7 D'}`, bg: '#fff', px: 460 }, x, .11, z + .0555, .07, .06); }
    // cure box
    k.box('plastic', -1.1, 0, -.75, 1.1, .5, .55, { color: '#2f6ea5', cast: true, solid: true }); k.box('plastic', -1.1, .5, -.75, 1.14, .08, .59, { color: C.white, cast: true }); k.sign({ text: 'CURE BOX  16 to 27 C\nLEVEL. DO NOT MOVE OR SIT.', bg: '#fff', px: 300, border: C.blue }, -1.1, .27, -.473, .7, .24); k.box('plastic', -.62, .36, -.47, .09, .06, .02, { ...N, color: '#111' }); k.sign({ text: '21.4', bg: '#0e1a10', fg: '#7dff9a', px: 700 }, -.62, .39, -.458, .07, .035); k.pipe('rubber', [-.6, .02, -.9], [-.2, .01, -1.2], .006, N);
    k.prop('wheelbarrow', 1.7, 0, .5, { ry: -2.5 }); k.at(1.7, .52, .47, -2.5, () => spot(k, 'concreteWet', 0, .1, .12, .27, .36, '#d9d7d1'));
  });
  k.dyn('bucket', 5.2, Y, 31.6); k.dyn('shovel', 7.6, Y, 29.4, { rx: 1.5 }); stain(k, 6.9, Y + .006, 30.9, 1.6, 1.0, '#5a5854', .7);
}
function hoistSide(k) {
  for (let i = 0; i < 9; i++) line(k, 14.9 + i * .52, 36.1, 15.4 + i * .52, 34.4, Y + .005, .07, i % 2 ? '#111' : C.yellow); line(k, 14.7, 34.3, 19.6, 34.3, Y + .0055, .09, C.yellow); spray(k, 'HOIST  KEEP CLEAR', 17.0, Y + .006, 33.95, 2.6, .3, { fg: '#c89a00' });
  for (const [x, z, ry] of [[12.6, 34.9, 0], [12.7, 30.4, HP]]) k.prop('pallet', x, Y, z, { ry, n: 2 }); k.prop('tarp-stack', 10.9, Y, 34.8, { ry: .1 }); k.prop('water-tank', 21.2, Y, 35.2, {}); k.prop('sandbag-pile', 24.0, Y, 35.3, { ry: .1 });
}

// Lines and notes on the ply: bar layout, bay numbers, the crane landing
function deckMarks(k) {
  const y = D + .003; for (let x = 34.6; x < 54; x += 1) for (const [a, b] of spans(-.45, 13.5, x > LEAVE[0] - .02 ? [[LEAVE[1], LEAVE[3]]] : [])) line(k, x, a, x, b, y, .006, '#3d7be0'); for (let z = .5; z < 13.5; z += 1) for (const [a, b] of spans(33.7, 54.4, z > LEAVE[1] && z < LEAVE[3] ? [[LEAVE[0], LEAVE[2]]] : [])) line(k, a, z, b, z, y + .0003, .006, '#3d7be0');
  for (let j = 1; j < 12; j++) { const z = OUTER[1] + 1.22 * j; if (j === 3) { for (const [a, b] of [[33.7, 35.8], [38.3, 54.4]]) line(k, a, z, b, z, y + .0006, .05, '#d8c89e'); continue; } for (const [a, b] of spans(33.7, 54.4, z > LEAVE[1] && z < LEAVE[3] ? [[LEAVE[0], LEAVE[2]]] : [])) line(k, a, z, b, z, y + .0006, .05, '#d8c89e'); }
  spray(k, 'B.M.  15M @ 250  EACH WAY', 36.0, y, 10.25, 2.4, .2, { fg: C.blue }); spray(k, 'BAY 1', 35.4, y, 3.1, 1.1, .4, { fg: '#c13c22' }); spray(k, 'BAY 2', 35.3, y, 7.9, 1.1, .4, { fg: '#c13c22' }); spray(k, '5', 36.55, y, .75, .3, .3, { fg: C.wax }); spray(k, 'A', 37.0, y, .75, .3, .3, { fg: C.wax });
  // landing zone for the rebar bundles: painted only, the crane needs it empty
  const [cx, cz] = LAND, r = [cx - 3.5, cz - 1.75, cx + 3.5, cz + 1.7]; for (const [a, b, c, d] of [[r[0], r[1], r[2], r[1]], [r[0], r[3], r[2], r[3]], [r[0], r[1], r[0], r[3]], [r[2], r[1], r[2], r[3]]]) line(k, a, b, c, d, y + .001, .09, C.wax); cross(k, cx, cz, y + .0012, .35, C.wax); spray(k, 'REBAR LANDING', cx - 1.5, y + .001, r[3] - .3, 2.2, .3, { fg: C.wax }); spray(k, 'MAX 2 500 kg  SPREAD ON DUNNAGE', cx + 1.0, y + .001, r[1] + .28, 2.6, .2, { fg: C.wax });
  k.sign({ text: 'LEAVE-OUT  LOADING BAY\nNO CONCRETE IN POUR 14', bg: 'none', fg: '#c13c22', px: 150 }, 52, y, 6.1, 2.6, .5, { rx: -HP });
  // cement splash, boot dirt and damp left by last night's frost
  for (let i = 0; i < 40; i++) { const x = 34.4 + k.rand() * 19.4, z = k.rand() * 13.2; stain(k, x, D + .0022, z, .7 + k.rand() * 2.2, .5 + k.rand() * 1.3, ['#7d6a52', '#a89c8a', '#8b7a62', '#94887a'][i % 4]); }
}
// Everything fixed to the edge form: grade nails, side spacers, curtain wall embeds
function edges(k) {
  for (const x of steps(34.4, 53.8, 2.42)) for (const [z, ry] of [[36.499, Math.PI], [-.499, 0]]) { k.box('paint', x, Y - .012, z + (ry ? -.004 : .004), .16, .012, .006, { ...N, color: C.wax }); k.sign({ text: 'TOC 22.500', bg: 'none', fg: '#c13c22', px: 260 }, x + .34, Y - .05, z + (ry ? -.006 : .006), .42, .07, { ry }); }
  for (const x of steps(34.2, 54, 1.1)) if (x < 46.6 || x > 49.8) k.cyl('plastic', x, D + .19, 36.462, .036, .016, { ...N, rz: HP, ry: HP, seg: 9, color: '#b9bdb9' }); for (const z of steps(14.2, 36, 1.1)) k.cyl('plastic', 54.462, D + .19, z, .036, .016, { ...N, rz: HP, seg: 9, color: '#b9bdb9' });
  for (let z = 1.5; z < 36; z += 1.5) if (z < 4.6 || z > 13.8) { k.box('metal', 54.28, Y - .075, z, .3, .06, .05, { ...N, color: '#a9b0b4' }); k.box('plastic', 54.28, Y - .014, z, .28, .012, .038, { ...N, color: '#e9f0f4' }); for (const s of [-.1, .1]) k.pipe('metal', [54.28 + s, Y - .075, z], [54.28 + s, Y - .19, z], .008, { ...N, color: '#a9b0b4' }); }
  // joint face of pour 13: keyway, roughened and wetted
  for (const [a, b] of spans(-.5, 36.5, [])) { k.quad('concreteRaw', [JOINT + .004, D, b], [JOINT + .004, D, a], [JOINT + .004, Y - .004, a], [JOINT + .004, Y - .004, b], { cast: false, color: '#c9c5bd' }); k.quad('concreteRaw', [JOINT + .006, D + .105, b], [JOINT + .006, D + .105, a], [JOINT + .006, D + .195, a], [JOINT + .006, D + .195, b], { cast: false, color: '#6a665f' }); }
}

// ---------------------------------------------------------------------------------------------------------------- reinforcing
const cut = (axis, c, holes) => holes.filter((h) => (axis === 'x' ? c > h[1] - .04 && c < h[3] + .04 : c > h[0] - .04 && c < h[2] + .04)).map((h) => (axis === 'x' ? [h[0] - .05, h[2] + .05] : [h[1] - .05, h[3] + .05]));
const ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const dip = (x, z) => .155 * ease(1 + (.0 - Math.max(SAG[0] - x, x - SAG[2], 0)) / .75) * ease(1 + (.0 - Math.max(SAG[1] - z, z - SAG[3], 0)) / .75);
// Bars along one axis at the given cross positions, cut at openings, lapped and staggered from line to line
function bars(k, axis, y, lo, hi, at, o = {}) {
  const r = o.r || .0082, one = { cast: o.cast ?? false, seg: 4 }, P = (t, c) => { const [x, z] = axis === 'x' ? [t, c] : [c, t]; return [x, y - (o.sag ? dip(x, z) : 0), z]; };
  at.forEach((c, i) => {
    const wob = () => (k.rand() - .5) * .022, col = o.color ? o.color(i) : i % 3 ? '#ffffff' : '#e4d8d2';
    for (const [p, q] of spans(o.lo ? o.lo(c, i) : lo, o.hi ? o.hi(c, i) : hi, cut(axis, c, o.holes || []))) {
      const s = o.splice?.(c, i), ps = []; if (s && s.at > p + .5 && s.at < q - .5) ps.push([p, s.at + s.lap / 2], [s.at - s.lap / 2, q]); else { let u = p, L = 4.2 + ((i * 7) % 5) * 1.05; while (q - u > L + 1) { ps.push([u, u + L]); u += L - .75; L = 7.6; } ps.push([u, q]); }
      ps.forEach(([u, v], n) => {
        const cc = c + wob() + (n % 2 ? r * 2.2 : 0), a = u + (n ? 0 : wob()), b = v; if (!o.sag || (axis === 'x' ? cc < SAG[1] - .8 || cc > SAG[3] + .8 : cc < SAG[0] - .8 || cc > SAG[2] + .8)) { k.pipe('rebar', P(a, cc), P(b, cc), r, { ...one, color: col }); } else { const m = axis === 'x' ? [SAG[0] - .8, SAG[2] + .8] : [SAG[1] - .8, SAG[3] + .8], pts = [a, ...steps(m[0], m[1], .35).filter((t) => t > a + .02 && t < b - .02), b]; for (let j = 1; j < pts.length; j++) k.pipe('rebar', P(pts[j - 1], cc), P(pts[j], cc), r, { ...one, color: col }); }
        if (s && ps.length === 2) { const e = n ? u : v; k.pipe('paint', P(e - .03, cc), P(e + .03, cc), r * 1.25, { ...N, seg: 5, color: '#2f7be0' }); }
      });
    }
  });
}
const grid = (a, b, s) => { const o = []; for (let v = a; v < b; v += s) o.push(v); return o; };
function mats(k) {
  const y1 = D + .033, y2 = D + .05, y3 = D + .232, y4 = D + .249, holes = [STAIR, SHAFT]; const [x0, z0, x1, z1] = TOP;
  // bottom mat: complete to the south, still arriving in bay 2 and in the north-east corner
  bars(k, 'x', y1, x0, x1, grid(z0 + .05, z1, .25), { holes, color: (i) => (i % 3 ? '#d6c8c1' : '#c3b3ab') });
  bars(k, 'z', y2, z0, z1, grid(x0 + .08, x1, .25), { holes: [...holes, [LEAVE[0], LEAVE[1], LEAVE[2], LEAVE[3]]], lo: (c, i) => (c > 36.6 && c < LEAVE[0] - .1 ? 10.95 + ((i * 5) % 7) * .06 : z0 - .02 - ((i * 3) % 4) * .1), color: (i) => (i % 3 ? '#d6c8c1' : '#c3b3ab') });
  bars(k, 'x', y1, 36.7, LEAVE[0] - .06, grid(11.15, z0, .25).filter((_, i) => i !== 2 && i !== 3 && i !== 6), {});
  bars(k, 'x', y1, 47.7, 54.42, grid(-.42, LEAVE[1] - .06, .25), {}); bars(k, 'z', y2, -.44, LEAVE[1] - .04, grid(47.8, 54.4, .25), {});
  // top mat. Rows 27.6 to 31 are spliced on one line so good and bad laps sit side by side
  const th = [...holes, WINDOW], splice = (z) => (z > 27.55 && z < 31 ? { at: 42.6 + (z > 28.6 && z < 29.9 ? 0 : .05), lap: z > 28.6 && z < 29.9 ? .2 : .75 } : null);
  bars(k, 'z', y3, z0, z1 - .02, grid(x0 + .1, x1, .2), { holes: th, sag: true, cast: true, hi: (c) => (c > 46.8 && c < 49.6 ? 36.497 : z1 - .03) });
  bars(k, 'x', y4, x0, x1 - .02, grid(z0 + .06, z1 - .1, .2), { holes: th, sag: true, cast: true, splice }); // closest to the eye
  k.pipe('rebar', [x0, y4, 36.41], [46.8, y4, 36.41], .0082, { seg: 5, cast: true }); k.pipe('rebar', [46.75, y4, 36.41], [47.2, y4, 36.484], .0082, { seg: 5, cast: true }); k.pipe('rebar', [47.2, y4, 36.484], [49.6, y4, 36.488], .0082, { seg: 5, cast: true }); k.pipe('rebar', [49.4, y4, 36.41], [x1, y4, 36.41], .0082, { seg: 5, cast: true });
  // column strips: extra top bars over every column except the congested one, which gets far too many
  for (const [x, z] of DECK_COLS) if (z > 13 && !(x === 45 && z === 27) && !(x === 36 && z === 18)) for (let i = -3; i <= 3; i++) { const a = Math.max(x0, x - 1.7), b = Math.min(x1 - .02, x + 1.7), c = x + i * .2 + .1, d = z + i * .2 + .1; if (d < z1 && !cut('x', d, th).some(([p, q]) => p < b && q > a)) k.pipe('rebar', [a, y4, d], [b, y4, d], .0095, { ...N, seg: 4 }); if (c < x1 && c > x0 && !cut('z', c, th).some(([p, q]) => p < z + 1.7 && q > z - 1.7)) k.pipe('rebar', [c, y3, z - 1.7], [c, y3, Math.min(z1 - .03, z + 1.7)], .0095, { ...N, seg: 4 }); }
  // trim bars across the corners of each opening
  for (const h of holes) for (const [cx, cz, s] of [[h[0], h[1], 1], [h[2], h[1], -1], [h[2], h[3], 1], [h[0], h[3], -1]]) for (const o of [.12, .26]) { const ox = cx === h[0] ? -o : o, oz = cz === h[1] ? -o : o; const a = [cx + ox - .62, y4 + .012, cz + oz + .62 * s], b = [cx + ox + .62, y4 + .012, cz + oz - .62 * s]; if (a[2] > z0 && b[2] > z0 && a[0] > x0) k.pipe('rebar', a, b, .0095, { cast: true, seg: 4 }); }
  // tie wire on alternate crossings, only near the walked routes
  for (const x of grid(x0 + .1, x1, .2)) for (const z of grid(z0 + .06, z1 - .1, .2)) { const i = Math.round((x - x0) / .2) + Math.round((z - z0) / .2); if (i % 2 || th.some((h) => inside(h, x, z)) || !((z > 23.2 && z < 30.6) || (Math.abs(x - 46.4) < 2.4 && z < 24) || (Math.abs(x - 40.4) < 1.6 && z > 30))) continue; k.geo('dark', PLANE, x, y4 + .0105 - dip(x, z), z, { rx: -HP, ry: .785 + (k.rand() - .5) * .6, scale: [.034, .005, 1], cast: false }); }
  // chairs under the top mat, bolsters under the bottom one
  for (const x of grid(34.3, 54.3, 1.2)) for (const z of grid(14.2, 36.2, 1.15)) { if (th.some((h) => inside(h, x, z, .08)) || inside(SAG, x, z, .3) || DECK_COLS.some(([a, b]) => Math.hypot(a - x, b - z) < .45)) continue; k.prop('l6-chair', x + (k.rand() - .5) * .14, D, z + (k.rand() - .5) * .14, { inst: true, ry: Math.round(k.rand() * 4) * .4 }); }
  for (const z of grid(11.0, 13.6, .82)) for (const x of grid(37.5, 49, 1.52)) k.prop('l6-bolster', x, D, z, { inst: true, ry: HP }); for (const z of grid(.3, 4.9, .95)) for (const x of grid(48.5, 54, 1.52)) k.prop('l6-bolster', x, D, z, { inst: true, ry: HP }); for (const z of [18.9, 20.2, 21.5]) for (const x of [35.2, 37.0]) k.prop('l6-bolster', x, D, z, { inst: true, ry: HP }); for (const z of [19.4, 20.4]) for (const x of [48, 49.4]) k.prop('l6-bolster', x, D, z, { inst: true, ry: HP });
  for (const [x, z, a] of [[48.1, 19.7, .4], [49.2, 20.6, 1.7], [48.9, 19.4, 2.6], [47.9, 20.9, 1.1]]) k.prop('l6-chair', x, D + .02, z, { rx: 1.45, ry: a, inst: true }); // kicked over
  // walkable surface, with the sagging patch lower
  k.slab('rebar', TOP, MAT, MAT - D, [STAIR, SHAFT, WINDOW, SAG], { skip: HIDE, surface: 'metal' }); k.collider((SAG[0] + SAG[2]) / 2, D, (SAG[1] + SAG[3]) / 2, SAG[2] - SAG[0], .11, SAG[3] - SAG[1], { surface: 'metal' });
}
function chair(k) { const p = (a, b) => k.pipe('metal', a, b, .0038, { ...N, seg: 3, color: '#a7adb2' }); for (const s of [-1, 1]) { p([-.1, .222, s * .03], [.1, .222, s * .03]); for (const e of [-1, 1]) p([e * .1, .222, s * .03], [e * .15, .002, s * .1]); } }
function bolster(k) { k.push(0, 0, 0, HP); k.pipe('metal', [-.76, .0235, 0], [.76, .0235, 0], .003, { ...N, seg: 3, color: '#8b9296' }); for (let i = 0; i < 8; i++) { const x = -.68 + i * .195; k.quad('metal', [x - .035, 0, .02], [x + .035, 0, .02], [x + .006, .024, 0], [x - .006, .024, 0], { ...N, color: '#8b9296' }); k.quad('metal', [x + .035, 0, -.02], [x - .035, 0, -.02], [x - .006, .024, 0], [x + .006, .024, 0], { ...N, color: '#8b9296' }); } k.pop(); }

function columnsOnDeck(k) {
  for (const [x, z] of DECK_COLS) {
    if (x === 45 && z === 9) { k.box('ply', x, D, z, .62, .012, .62, { ...N, color: '#efd9b2' }); for (let i = 0; i < 12; i++) { const a = i < 4 ? [-.225 + i * .15, -.225] : i < 8 ? [-.225 + (i - 4) * .15, .225] : [i % 2 ? -.225 : .225, i < 10 ? -.075 : .075]; k.cyl('plastic', x + a[0], D + .01, z + a[1], .021, .014, { ...N, seg: 8, color: C.orange }); } spray(k, 'B/6 COUPLERS', x, D + .016, z + .42, .9, .14, { fg: C.wax }); continue; } // threaded couplers keep the crane landing clear
    if (x === 54) { starters(k, 53.98, z, { y: D, h: 1.55, ties: [.55, .95] }); continue; } starters(k, x, z, { y: D, h: 1.6, ties: [.6, 1.0] });
  }
  for (const [x, z] of [[27, 0], [27, 9], [18, 0], [18, 18], [27, 27], [27, 36], [18, 36], [9, 36]]) starters(k, x, z); starters(k, 18, 27, { caps: false });
  const tape = (x, z, y) => { k.box('paint', x + .24, y, z + .24, .034, .03, .034, { ...N, color: '#2aa7e0' }); k.sign({ text: '+1000\n23.500', bg: '#2aa7e0', fg: '#fff', px: 700 }, x + .24, y + .07, z + .262, .09, .07); }; for (const [x, z] of [[36, 27], [45, 18], [54, 27], [36, 36], [45, 36]]) tape(x, z, Y + 1);
}

// Conduit, deck boxes and sleeves
function embedded(k) {
  const y = D + .085, blue = { color: '#2f73d8', seg: 5, cast: false }, box = (x, z, c = '#d8742a') => { k.cyl('galv', x, D, z, .055, .1, { ...N, seg: 8 }); k.cyl('plastic', x, D + .1, z, .056, .006, { ...N, seg: 8, color: c }); };
  const runs = [[[37.7, 21.6], [38.8, 23.4], [40.6, 27.6], [40.9, 31.6]], [[37.9, 21.2], [39.4, 22.6], [43.4, 23.9], [47.3, 27.9], [51.2, 29.0]], [[37.9, 19.4], [40.4, 18.6], [40.7, 13.8], [41.6, 11.4], [44.2, 11.9]], [[51.2, 29.0], [52.6, 32.6], [50.2, 34.3]], [[40.9, 31.6], [43.8, 34.0]], [[48.2, 1.2], [50.4, 2.3], [52.9, 1.7]], [[50.4, 2.3], [51.0, 4.6]], [[52.9, 1.7], [53.4, 3.9]], [[45.7, 12.6], [47.0, 11.7], [48.6, 12.9], [52.6, 15.6], [52.9, 19.4]], [[52.9, 19.4], [51.8, 23.6], [51.2, 29.0]]];
  for (const r of runs) k.tube('plastic', r.map(([x, z], i) => [x, y - (i % 2) * .008, z]), .0135, blue); for (const [x, z, c] of [[40.9, 31.6], [51.2, 29.0], [44.2, 11.9], [50.2, 34.3, C.red], [43.8, 34.0], [52.9, 1.7], [50.4, 2.3], [51.0, 4.6], [53.4, 3.9, C.red], [52.9, 19.4], [48.2, 1.2], [47.3, 27.9]]) box(x, z, c);
  // the bundle: nine 41 mm conduits shoulder to shoulder
  for (let i = 0; i < 9; i++) { const x = 36.72 + i * .046; k.tube('plastic', [[36.2 + (i % 3) * .3 + i * .02, D + .42, 19.3 + Math.floor(i / 3) * .1], [36.2 + (i % 3) * .3 + i * .02, D + .09, 19.35 + Math.floor(i / 3) * .1], [x, D + .088, 20.9], [x + .004 * (i % 2), D + .086, 26.4], [x - .5 + i * .3, D + .086, 29.4]], .0215, { color: '#8b949b', seg: 7, cast: true, bend: .16 }); k.cyl('plastic', 36.2 + (i % 3) * .3 + i * .02, D + .42, 19.3 + Math.floor(i / 3) * .1, .024, .03, { ...N, seg: 7, color: C.red }); }
  for (const z of [21.2, 22.3]) k.pipe('dark', [36.68, D + .112, z], [37.14, D + .112, z + .03], .003, N);
  for (const [x, z, id, r] of SLEEVES) {
    cross(k, x, z, D + .0045, .19, C.blue); if (id === 'S-02') { k.sign({ text: 'S-02  Ø 100', bg: 'none', fg: C.blue, px: 420 }, x + .32, D + .006, z + .2, .42, .1, { rx: -HP }); continue; }
    const el = id[0] === 'E'; k.cyl('plastic', x, D, z, r * 1.35, .012, { ...N, seg: 14, color: el ? '#e07a1c' : '#c4202a' }); k.cyl('plastic', x, D + .012, z, r, .305, { seg: 14, color: el ? '#e8862a' : '#d0232d', cast: true }); k.cyl('plastic', x, D + .317, z, r * 1.08, .02, { seg: 14, color: C.yellow, cast: true }); for (const a of [0, 2.1, 4.2]) k.box('metal', x + Math.cos(a) * r * 1.25, D + .012, z + Math.sin(a) * r * 1.25, .012, .012, .012, { ...N, color: '#333' });
    k.sign({ text: id, bg: 'none', fg: '#fff', px: 900 }, x, D + .27, z + r + .002, r * 1.5, .05);
  }
}

function planks(k) {
  // three boards on the mat: people and hoses stay on these
  const run = (x0, z0, x1, z1) => { const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = alongX ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(L / 3.6)); for (let i = 0; i < n; i++) for (let b = 0; b < 3; b++) { const u = (i + .5) * L / n, o = (b - 1) * .252 + (k.rand() - .5) * .016, a = (k.rand() - .5) * .012, l = L / n + .02 - k.rand() * .06; k.box('lumber', alongX ? x0 + u : x0 + o, MAT + .004 + (i % 2) * .002, alongX ? z0 + o : z0 + u, alongX ? l : .238, .04, alongX ? .238 : l, { ry: a, cast: true, skip: '-y', color: ['#d8c29c', '#c2aa82', '#e6d4b2', '#b39b77', '#cdb68e'][Math.floor(k.rand() * 5)] }); } k.collider(alongX ? (x0 + x1) / 2 : x0, MAT, alongX ? z0 : (z0 + z1) / 2, alongX ? L : .78, .045, alongX ? .78 : L, { surface: 'wood', tag: 'plank' }); };
  run(33.62, 25.3, 53.4, 25.3); run(46.4, 13.7, 46.4, 24.9); run(44.8, 15.4, 46.0, 15.4); run(40.4, 25.72, 40.4, 34.6); run(51.4, 13.6, 51.4, 24.9); run(51.4, 25.72, 51.4, 33.2);
  // short ramps off the end of the mat
  for (const [x, z, L] of [[46.4, 13.0, 1.4]]) { const a = Math.atan2(.29, L); k.box('ply', x, D + .13, z, .8, .022, Math.hypot(L, .29), { rx: -a, solid: true, surface: 'wood', cast: true, color: '#d9ba8c' }); for (let i = 1; i < 5; i++) k.box('lumber', x, D + .03 + .27 * i / 5, z - L / 2 + L * i / 5, .76, .02, .03, { ...N, rx: -a }); }
  k.box('lumber', 51.4, D, 13.02, .9, .15, .45, { cast: true, solid: true, surface: 'wood' }); k.boxMM('lumber', 51.0, Y - .002, 13.3, 51.8, Y + .036, 13.75, { cast: true, solid: true, surface: 'wood' });
}
// Pipe screeds on adjustable chairs at the bay lines
function screeds(k) {
  for (const z of [AREA[1] + BAY * 4, AREA[1] + BAY * 5]) { for (let x = 34.1; x < 53.9; x += 3.32) k.pipe('galv', [x + .02, Y + .028, z], [Math.min(54.2, x + 3.3), Y + .028, z], .0242, { cast: true, seg: 7, caps: true }); for (let x = 34.4; x < 54; x += 1.66) { k.pipe('metal', [x, D, z], [x, Y, z], .008, { ...N, color: '#8a9095' }); k.box('metal', x, Y - .004, z, .06, .01, .05, { ...N, color: '#c33a28' }); k.box('metal', x, D, z, .1, .006, .1, { ...N, color: '#8a9095' }); } }
}
// Slickline and the soft end hose laid out for the pump, next to the gap in the guardrail
function hoses(k) {
  const y = MAT + .13; for (let i = 0; i < 3; i++) { const x = 34.7 + i * 1.52; k.pipe('metal', [x, y, 34.3], [x + 1.48, y, 34.3], .068, { cast: true, seg: 10, color: '#c7a52a' }); for (const s of [.02, 1.46]) k.pipe('metal', [x + s - .03, y, 34.3], [x + s + .03, y, 34.3], .088, { cast: true, seg: 10, color: '#50565b' }); k.box('lumber', x + .75, MAT, 34.3, .1, .062, .5, { cast: true }); }
  k.tube('rubber', [[41.0, MAT + .075, 34.9], [42.2, MAT + .07, 34.5], [43.9, MAT + .07, 34.9], [44.4, MAT + .07, 33.6], [42.6, MAT + .07, 32.5], [41.3, MAT + .07, 33.3]], .07, { bend: .7, seg: 9, cast: true, arc: 6 }); k.pipe('metal', [40.95, MAT + .075, 34.92], [41.14, MAT + .075, 34.86], .085, { cast: true, seg: 10, color: '#50565b' });
  k.collider(36.9, MAT, 34.3, 4.6, .22, .18, { tag: 'hose' });
}
// Staged for Thursday inside the leave-out: trowel, floats, vibrators, screed board, cure sprayer
function leaveOut(k) {
  k.at(52.9, D, 8.4, .6, () => { // walk-behind power trowel
    const c = '#d8361e'; for (const y of [.09, .19]) for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, b = a + Math.PI / 10; k.pipe('metal', [Math.cos(a) * .46, y, Math.sin(a) * .46], [Math.cos(b) * .46, y, Math.sin(b) * .46], .009, { cast: true, seg: 5, color: c }); } for (let i = 0; i < 4; i++) { const a = i * HP + .3; k.box('metal', Math.cos(a) * .24, .02, Math.sin(a) * .24, .38, .006, .14, { ry: -a, rx: .1, cast: true, color: '#aeb4b8' }); k.pipe('metal', [0, .2, 0], [Math.cos(a) * .46, .19, Math.sin(a) * .46], .01, { cast: true, color: c }); }
    k.cyl('metal', 0, .1, 0, .09, .16, { cast: true, color: '#50565b' }); k.box('metal', 0, .27, 0, .34, .26, .3, { cast: true, color: '#33383b' }); k.box('metal', 0, .53, .02, .26, .1, .2, { cast: true, color: c }); k.cyl('metal', -.12, .5, -.12, .05, .12, { color: '#1b1c1e' }); k.pipe('metal', [0, .3, .12], [0, .95, 1.15], .022, { cast: true, color: c }); k.pipe('metal', [-.3, .98, 1.18], [.3, .98, 1.18], .015, { cast: true, color: '#1b1c1e' }); for (const s of [-.27, .27]) k.pipe('rubber', [s - .06, .98, 1.18], [s + .06, .98, 1.18], .021, N); k.collider(0, 0, .1, .9, .8, .9, { tag: 'trowel' });
  });
  for (let i = 0; i < 3; i++) k.at(51.0 + i * .13, D, 6.95 + i * .3, .06 * i, () => { k.box('metal', 0, .03, 0, 1.22, .02, .2, { cast: true, color: '#b9bec2' }); k.pipe('metal', [0, .07, 0], [2.9, .1 + i * .02, .05], .017, { cast: true, color: '#cfd3d6' }); k.box('metal', 0, .05, 0, .12, .05, .1, { ...N, color: '#50565b' }); });
  for (let i = 0; i < 3; i++) k.at(53.6, D, 11.0 + i * .62, -.3 + i * .2, () => { k.box('metal', 0, 0, 0, .34, .24, .2, { cast: true, color: C.yellow }); k.pipe('metal', [-.15, .27, 0], [.15, .27, 0], .012, N); k.tube('rubber', [[-.17, .1, 0], [-.5, .04, .06], [-1.0, .03, -.12], [-1.45, .03, .1], [-1.9, .035, .02]], .016, { bend: .2, seg: 6, cast: true }); k.pipe('metal', [-1.9, .035, .02], [-2.22, .035, .05], .024, { cast: true, color: '#c9cdd0', caps: true }); });
  k.box('lumber', 51.7, D, 11.7, .1, .05, 3.0, { cast: true, ry: .1 }); k.box('aluminium', 50.9, D, 11.6, .05, .1, 3.2, { cast: true, ry: -.04 }); k.cyl('plastic', 50.4, D, 12.7, .28, .85, { cast: true, seg: 14, color: '#2f6ea5' }); k.sign({ text: 'CURING COMPOUND\nWHITE PIGMENTED', bg: '#fff', px: 240 }, 50.4, D + .5, 12.985, .36, .22); k.collider(50.4, D, 12.7, .5, .85, .5, {});
  k.prop('gang-box', 51.4, D, 5.55, {}); k.prop('hardhat', 51.1, D + .84, 5.5, { color: C.yellow }); k.prop('work-light', 50.3, D, 5.7, { ry: .5 }); k.prop('work-light', 53.9, D, 5.7, { ry: -.5 }); for (const [x, z] of [[53.2, 6.3], [53.5, 6.6]]) k.cyl('tarp', x, D, z, .16, 1.83, { rz: .05, cast: true, seg: 12, color: '#4d5a63' });
}
// The physical side of the deficiencies that are not built above
function faults(k) {
  // open joint: dark slot, splintered edge
  const z = OUTER[1] + 1.22 * 3; flat(k, 'dark', [35.95, z + .004, 38.2, z + .037], D + .0005, {}); for (let i = 0; i < 9; i++) k.box('ply', 36.1 + i * .23, D, z + .036 + k.rand() * .01, .05 + k.rand() * .06, .006, .008, { ...N, ry: (k.rand() - .5) * .3, color: '#f1dcb4' });
  // tape across the shaft
  const [sx, z0, , z1] = SHAFT; for (const [y, c] of [[.95, C.yellow]]) for (let i = 0; i < 14; i++) { const a = i / 14, b = (i + 1) / 14, s = (t) => D + y - .2 * Math.sin(t * Math.PI), zz = (t) => z0 + (z1 - z0) * t; k.quad('paint', [sx - .05, s(b) - .07, zz(b)], [sx - .05, s(a) - .07, zz(a)], [sx - .05, s(a), zz(a)], [sx - .05, s(b), zz(b)], { ...N, color: i % 3 === 2 ? '#1b1c1e' : c }); k.quad('paint', [sx - .049, s(a) - .07, zz(a)], [sx - .049, s(b) - .07, zz(b)], [sx - .049, s(b), zz(b)], [sx - .049, s(a), zz(a)], { ...N, color: i % 3 === 2 ? '#1b1c1e' : c }); }
  k.bar('lumber', [sx - .3, MAT + .02, 17.2], [sx - .2, MAT + .02, 14.9], .089, .038, { cast: true }); // the rail that came off
  // congested column joint
  for (let i = 0; i < 17; i++) k.pipe('rebar', [45 - .3 + i * .036, D + .262, 25.5], [45 - .3 + i * .036, D + .262, 28.4], .0115, { cast: true, seg: 5, caps: true }); for (let i = 0; i < 15; i++) k.pipe('rebar', [43.5, D + .284, 27 - .27 + i * .038], [46.5, D + .284, 27 - .27 + i * .038], .0115, { cast: true, seg: 5, caps: true });
  // dark, wet bars and the sprayer
  for (const zz of grid(26.3, 27.8, .2)) { const w = .55 + .5 * Math.sin((zz - 26.3) * 2.1); k.pipe('stainless', [51.9 - w, D + .2495, zz - .04], [52.0 + w, D + .2495, zz - .04], .0125, { ...N, seg: 6, color: '#120d09' }); } for (const x of grid(51.9, 52.8, .2)) k.pipe('stainless', [x - .04, D + .232, 26.4], [x - .04, D + .232, 27.7], .0125, { ...N, seg: 6, color: '#120d09' }); for (let i = 0; i < 6; i++) stain(k, 52.1 + (i % 3) * .3, D + .006 + i * .0006, 27.05 - (i % 2) * .3, 2.3 - i * .15, 1.7 - i * .1, '#0a0603', i);
  k.at(53.2, MAT + .1, 26.95, .9, () => { k.cyl('plastic', 0, 0, 0, .1, .42, { rz: HP, cast: true, seg: 12, color: '#c8261e' }); k.cyl('metal', -.42, 0, 0, .035, .08, { rz: HP, cast: true, color: '#d9dcde', seg: 8 }); k.tube('rubber', [[.02, 0, .06], [.2, -.06, .25], [-.1, -.08, .4], [-.4, -.08, .34]], .007, { ...N, seg: 4 }); k.pipe('metal', [-.4, -.08, .34], [-.85, -.08, .3], .006, { ...N, color: '#c9a65a' }); }); k.sign({ text: 'FORM OIL', bg: '#fff', px: 420 }, 53.07, MAT + .204, 27.11, .16, .06, { rx: -HP, ry: .9 });
  // anchors at the hose gap: 2 is bolted down and tagged, 1 is a bare plate with the lifeline tied to the mat
  for (const [x, ok] of [[39.0, false], [41.7, true]]) { k.box('metal', x, MAT + .004, 35.3, .3, .014, .3, { cast: true, color: ok ? '#c33a28' : '#8d5a48' }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) if (ok) k.cyl('metal', x + a * .11, MAT + .018, 35.3 + b * .11, .014, .02, { ...N, seg: 6, color: '#d9dcde' }); else k.geo('dark', HEX, x + a * .11, MAT + .0185, 35.3 + b * .11, { rx: -HP, scale: .014, cast: false }); if (ok) { k.cyl('metal', x, MAT + .018, 35.3, .045, 1.05, { cast: true, seg: 10, color: C.yellow, solid: true }); k.cyl('metal', x, MAT + 1.06, 35.3, .06, .05, { cast: true, seg: 10, color: '#c9cdd0' }); k.pipe('metal', [x - .06, MAT + 1.12, 35.3], [x + .06, MAT + 1.12, 35.3], .014, { color: '#c9cdd0' }); k.sign({ text: 'ANCHOR 2\nINSPECTED 5 OCT', bg: '#1e8f4e', fg: '#fff', px: 420 }, x, MAT + .8, 35.3 - .048, .14, .1, { ry: Math.PI }); } k.sign({ text: ok ? 'ANCHOR 2' : 'ANCHOR 1', bg: '#e9d2a8', fg: '#c13c22', px: 260 }, x, MAT + .035, 34.88, .56, .15, { rx: -HP, ry: Math.PI }); k.box('ply', x, MAT + .012, 34.88, .62, .018, .2, { ...N, color: '#e9d2a8' }); }
  k.at(38.6, MAT + .06, 34.75, .5, () => { k.box('plastic', 0, 0, 0, .22, .1, .3, { cast: true, color: C.yellow }); k.box('plastic', 0, .1, 0, .16, .03, .2, { ...N, color: '#1b1c1e' }); k.pipe('metal', [0, .05, -.15], [.02, .02, -.3], .008, { color: '#d9dcde' }); k.pipe('galv', [.02, .02, -.3], [.16, -.05, -.42], .004, N); k.tube('fabric', [[0, .04, .16], [.3, .0, .5], [.7, .02, .4], [.95, .02, .9]], .01, { ...N, seg: 4, color: '#e0591c' }); }); k.sign({ head: 'STOP', headBg: C.red, text: 'Tie off to a tagged anchor past this line', border: C.red, px: 300 }, HOSE[1] + .32, D + .8, 37.16, .5, .34, { ry: Math.PI });
  // hardware along the open toe
  for (let i = 0; i < 11; i++) { const zz = NOTOE[0] + .15 + i * .2, x = 55.02 + k.rand() * .16; if (i % 3 === 0) { k.box('metal', x, D, zz, .16, .05, .07, { ry: k.rand() * 3, cast: true, color: '#c7a52a' }); k.cyl('metal', x, D + .05, zz, .03, .03, { ...N, seg: 7, color: '#8a9095' }); } else k.box('metal', x, D, zz, .11, .008, .03, { ry: k.rand() * 3, ...N, color: '#9b8f7c' }); } k.box('lumber', 54.9, D, 28.75, .3, .038, .089, { ry: .4, cast: true }); k.cyl('metal', 55.0, D, 28.6, .12, .24, { seg: 12, color: '#50565b', cast: true, open: true });
  // unbanded form ply by the north edge, top sheets lifting
  k.at(14.6, Y, 2.0, 0, () => { for (const x of [-.9, 0, .9]) k.box('lumber', x, 0, 0, .09, .089, 1.2, { cast: true }); for (let i = 0; i < 11; i++) k.box('ply', (k.rand() - .5) * .05, .089 + i * .0186, (k.rand() - .5) * .05, 2.44, .0175, 1.22, { cast: true, color: ['#a8705a', '#b37c62', '#96634e'][i % 3], ry: (k.rand() - .5) * .02 }); k.box('ply', .28, .31, -.18, 2.44, .0175, 1.22, { cast: true, ry: .12, rx: .06, color: '#b8836a' }); k.box('ply', -.2, .37, -.5, 2.44, .0175, 1.22, { cast: true, ry: -.16, rx: .2, color: '#a9745c' }); k.collider(0, 0, 0, 2.4, .36, 1.2, { surface: 'wood' }); for (const x of [-.6, .62]) { k.tube('metal', [[x, .3, .62], [x + .05, .12, .66], [x + .2, .01, .85], [x + .5, .008, .8]], .004, { ...N, seg: 3, color: '#20262b' }); } }); k.box('ply', 17.0, Y + .3, .22, 1.22, .0175, 2.2, { rx: -1.0, cast: true, color: '#b37c62' }); k.box('ply', 12.2, Y + .003, 4.0, 2.44, .0175, 1.22, { ry: .7, cast: true, color: '#b8836a' });
  // debris on the form under the south-east corner
  for (let i = 0; i < 6; i++) stain(k, 52.5 + (i % 3) * .5, D + .005 + i * .0004, 34.3 + (i >> 1) * .5, 1.8, 1.3, i % 2 ? '#f7e2b8' : '#eccf98', i); for (let i = 0; i < 40; i++) { const x = 51.8 + k.rand() * 2.3, zz = 33.4 + k.rand() * 2.7, big = i % 7 === 0; if (i % 2 === 0) k.box(i % 4 ? 'lumber' : 'ply', x, D + .004, zz, big ? .3 + k.rand() * .25 : .08 + k.rand() * .16, i % 4 ? .038 : .018, big ? .089 : .06, { ry: k.rand() * 3, cast: false, color: i % 3 ? '#fff0d0' : '#e8cb98' }); else k.tube('dark', [[x, D + .01, zz], [x + .07, D + .03, zz + .05], [x + .03, D + .015, zz + .14], [x + .15, D + .012, zz + .17], [x + .1, D + .02, zz + .26]], .0042, { ...N, seg: 3 }); } k.cyl('paper', 53.0, D + .035, 35.0, .035, .11, { rz: 1.4, r2: .043, ...N, color: '#f3efe6', seg: 9 }); k.box('plastic', 53.5, D + .004, 34.3, .2, .055, .06, { ...N, ry: .5, color: '#cfe6ef' });
  // unused kickers beside the unbraced bulkhead
  for (let i = 0; i < 6; i++) k.box('lumber', 50.35 + (i % 2) * .1, D + Math.floor(i / 2) * .038, 9.4 + (i % 3) * .05, .6, .037, .089, { ry: .1 + i * .07, cast: true, color: '#efdcbc' }); line(k, 50.05, 5.4, 50.05, 13, D + .004, .006, C.wax);
}
// Loose gear on bays 1 and 2: hidden when the pour starts
function staging(k) {
  k.prop('rebar-bundle', 36.95, D, 8.7, { len: 6 }); k.prop('rebar-bundle', 36.9, D, 9.35, { len: 6, ry: .02 }); easel(k, 37.9, D, 2.55, .25, SLEEVE_BOARD, 1.2, .85); k.prop('l6-bolster', 35, D, 5.4, { ry: .3 });
  for (let i = 0; i < 8; i++) k.prop('l6-bolster', 38.0 + (i % 4) * .05, D + i * .012, 7.3, { ry: HP + .02 * i }); k.cyl('plastic', 38.75, D, 3.3, .055, .32, { cast: true, seg: 12, color: '#d0232d' }); k.cyl('plastic', 38.95, D + .056, 3.55, .055, .32, { rz: HP, cast: true, seg: 12, color: '#d0232d' }); k.prop('tool-bag', 38.5, D, 4.5, { ry: .5 });
  stain(k, 36.6, D + .006, 5.7, 1.6, 1.0, '#f0d4a0', .4); stain(k, 36.8, D + .0065, 5.9, 1.0, .7, '#f7e2b8', 1); for (let i = 0; i < 7; i++) k.box('lumber', 36.3 + k.rand() * .7, D, 5.5 + k.rand() * .5, .1 + k.rand() * .15, .038, .089, { ...N, ry: k.rand() * 3 }); k.prop('cooler', 34.3, D, .4, { ry: HP });
  // bulkhead boards pulled off the pour 13 joint, nails bent over
  for (let i = 0; i < 5; i++) k.box('ply', 34.35, D + i * .021, 6.3, .3, .019, 2.4, { ry: i * .03, cast: true, color: '#b59a7c' }); for (const [x, z] of [[40.1, 5.7], [47.9, 5.6], [40.1, 10.35], [48.2, 10.3]]) k.dyn('cone', x, D, z);
}

// ---------------------------------------------------------------------------------------------------------------- boards and readings
const learn = (sim, ...ids) => { for (const id of ids) sim.score?.learn?.(id); };
const inkText = (g, s, x, y, px, o = {}) => { g.font = `${o.w || 600} ${px}px Barlow, Arial, sans-serif`; g.fillStyle = o.c || '#15181a'; g.textAlign = o.a || 'left'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
const SLEEVE_BOARD = { key: 'l6-sleeves', px: 330, custom(g, W, H) {
  g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, W, H); g.strokeStyle = '#15181a'; g.lineWidth = 2; g.strokeRect(6, 6, W - 12, H - 12); const s = (H * .8) / 37, ox = W * .08, oy = H * .1, X = (x) => ox + (x - AREA[0]) * s, Z = (z) => oy + (z - AREA[1]) * s; g.fillStyle = '#e9ebea'; g.fillRect(X(AREA[0]), Z(AREA[1]), 20.9 * s, 37 * s); g.strokeRect(X(AREA[0]), Z(AREA[1]), 20.9 * s, 37 * s);
  for (const h of SLAB_HOLES) { g.fillStyle = '#fff'; g.fillRect(X(h[0]), Z(h[1]), (h[2] - h[0]) * s, (h[3] - h[1]) * s); g.lineWidth = 1.2; g.strokeRect(X(h[0]), Z(h[1]), (h[2] - h[0]) * s, (h[3] - h[1]) * s); g.beginPath(); g.moveTo(X(h[0]), Z(h[1])); g.lineTo(X(h[2]), Z(h[3])); g.stroke(); } g.fillStyle = '#15181a'; for (const [x, z] of DECK_COLS) g.fillRect(X(x - .4), Z(z - .4), .8 * s, .8 * s);
  g.strokeStyle = '#1d57cf'; g.lineWidth = 2; for (const [x, z] of SLEEVES) { g.beginPath(); g.arc(X(x), Z(z), 4.5, 0, 7); g.stroke(); } g.strokeStyle = '#d92b1c'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(X(39.9), Z(4), 15, 10, 0, 0, 7); g.stroke();
  const tx = W * .5; inkText(g, 'SLEEVES, POUR 14', tx, H * .12, H * .07, { w: 800 }); inkText(g, 'Lift drawing L6-14  Rev 2', tx, H * .19, H * .038); SLEEVES.forEach(([x, z, id, r], i) => { const y = H * (.28 + i * .043); inkText(g, id, tx, y, H * .036, { w: 700 }); inkText(g, `${Math.round((x - 36) * 1000)} E of 5,  ${Math.round(z * 1000)} S of A`, tx + W * .09, y, H * .033); inkText(g, `Ø ${r > .075 ? 150 : r > .06 ? 125 : 100}`, W * .955, y, H * .033, { a: 'right' }); }); inkText(g, 'Count them before you sign.', tx, H * .86, H * .045, { w: 700, c: '#d92b1c' }); inkText(g, 'M. Silva', tx, H * .92, H * .035, { c: '#1d57cf' });
} };
const ITP_BOARD = { key: 'l6-itp', px: 330, custom(g, W, H) {
  g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, W, H); g.fillStyle = '#15181a'; g.fillRect(0, 0, W, H * .15); inkText(g, 'POUR 14  PRE-POUR SIGN-OFF', W * .04, H * .08, H * .075, { w: 800, c: '#fff' }); inkText(g, 'Thu 8 Oct  05:00   210 m3   S35-20   slump 120 +/- 30', W * .04, H * .205, H * .045, { w: 700 });
  ITP.forEach(([a, , ok], i) => { const y = H * (.295 + i * .083); g.strokeStyle = '#b9bdbf'; g.lineWidth = 1; g.beginPath(); g.moveTo(W * .04, y + H * .04); g.lineTo(W * .96, y + H * .04); g.stroke(); inkText(g, a, W * .04, y, H * .043); if (ok) { g.strokeStyle = '#1d57cf'; g.lineWidth = 3; g.beginPath(); g.moveTo(W * .84, y + 3); g.bezierCurveTo(W * .87, y - H * .05, W * .89, y + H * .04, W * .95, y - H * .02); g.stroke(); } else { g.strokeStyle = '#d92b1c'; g.lineWidth = 2; g.strokeRect(W * .84, y - H * .03, W * .11, H * .055); } });
} };
const ITP = [['Shoring and deck to formwork drawings', 'Stonepath, L. Ortega', true], ['Edge form and elevations surveyed', 'Field engineer, B. Lindqvist', true], ['Bottom mat, bays 3 to 6', 'Ironleaf, K. Mensah', true], ['Bottom mat, bays 1 and 2', 'Ironleaf, K. Mensah', false], ['Sleeves counted against L6-14', 'Field coordinator, M. Silva', false], ['In-slab conduit spacing', 'Voltline, S. Gill', false], ['Top mat: chairs, laps, cover', 'Quality, L. Kowalski', false], ['Structural engineer\u2019s review', 'Brightwater, W. Bright, Wed 13:00', false]];
function easel(k, x, y, z, ry, sign, w, h) { k.at(x, y, z, ry, () => { for (const s of [-1, 1]) { k.bar('lumber', [s * w * .42, 0, .1], [s * w * .42, 1.1 + h * .62, -.1], .038, .089, { cast: true }); k.bar('lumber', [s * w * .42, 0, -.62], [s * w * .42, 1.1, -.05], .038, .064, { cast: true }); } k.box('ply', 0, 1.0, 0, w + .1, h + .1, .018, { rx: -.09, cast: true, color: '#d9bd93' }); k.sign(sign, 0, 1.05 + h / 2, .017, w, h, { rx: -.09 }); k.collider(0, 0, -.2, w, 1.7, .5, { tag: 'board' }); }); }
function boards(k, sim) {
  const { h, table, tag } = sim.ui, p = (t) => h('p', null, t), open = (kicker, title, body, ...ids) => { sim.ui.modal({ kicker, title, body }); learn(sim, ...ids); };
  easel(k, 32.5, Y, 26.75, Math.PI + .5, ITP_BOARD, 1.15, .95);
  k.interact({ id: 'l6-itp', at: [32.4, Y + 1.45, 26.55], r: 2.4, label: 'Read the pre-pour sheet', icon: 'clipboard', use: () => open('Inspection and test plan', 'Pour 14 pre-pour sign-off', [p('A hold point is a line in the plan that nobody crosses without a signature. Once the concrete is in, none of this can be looked at again.'), table([{ key: 'a', label: 'Check' }, { key: 'b', label: 'Signed by' }, { key: 'c', label: 'Status', render: (r) => tag(r.c ? 'Signed' : 'Open', r.c ? 'ok' : 'warn') }], ITP.map(([a, b, c]) => ({ a, b, c }))), p('Five open on Tuesday morning is normal. Five open on Wednesday at noon means you phone the plant and move the pour.')], 'process-pre-pour', 'process-inspection-test-plan') });
  k.interact({ id: 'l6-sleeve-drawing', at: [37.9, D + 1.45, 2.6], r: 2.3, label: 'Read the sleeve drawing', icon: 'ruler', use: () => open('Lift drawing L6-14', 'Twelve sleeves, and why you count them', [p('Every pipe and conduit that goes through this floor needs a sleeve before the pour. The drawing gives each one a number and two dimensions from the grid, so anyone with a tape can find it.'), p('S-01 and S-02 are the waste and vent for the washroom of room 6107: 3,600 and 4,200 mm east of grid 5, both 4,000 mm south of grid A. Go and stand there. How many red cans do you see?'), p('Trades sign for their own sleeves. The field coordinator counts all of them, because the one that is missing is the one nobody signed for.')], 'trade-plumbing', 'process-pre-pour') });
  k.interact({ id: 'l6-slump', at: [6.2, Y + .5, 30.3], r: 2.6, label: 'Read the slump', icon: 'ruler', use: () => { sim.ui.choice({ kicker: 'Column concrete, truck 1, 07:10', title: 'How do you read a slump?', text: 'The cone is 300 mm high. It has been lifted off and stands upside down in your mind next to the sample, with the rod laid across it. The specification says 120 mm, plus or minus 30.', options: [{ label: 'Measure how high the pile stands: 185 mm', value: 0 }, { label: 'Measure from the rod down to the middle of the pile: 115 mm', value: 1 }, { label: 'Measure how wide the pile has spread', value: 2 }] }).then((v) => { if (v == null) return; open('Slump test', v === 1 ? '115 mm. Accept the truck.' : 'Not quite. The slump is 115 mm.', [p('Slump is the drop: from the height of the cone down to the displaced centre of the sample. 300 less 185 is 115 mm, inside 90 to 150.'), p('Fill in three layers of equal volume, rod each one 25 times, strike it off, lift straight up in about five seconds, and measure right away. If it shears off to one side, do it again with fresh concrete.'), p('Higher than the limit usually means water was added. Water makes it easy to place and weak when it is hard. Test cylinders from the same sample go in the cure box and get crushed at 7 and 28 days.')], 'trade-concrete', 'process-concrete-testing'); }); } });
  k.interact({ id: 'l6-maturity', at: [23.4, Y + .15, 9.98], r: 2.2, label: 'Read the maturity logger', icon: 'gauge', use: () => open('Pour 13B, sensor P13B-2', 'The slab is 17 C. The air is 6 C.', [p('Two wires were tied to the rebar before the pour. The logger adds up temperature and time and turns them into an estimate of strength, using a curve the lab made for this mix.'), table([{ key: 'a', label: 'Reading' }, { key: 'b', label: 'Value', align: 'right' }], [{ a: 'Age', b: '69 h' }, { a: 'Slab, now', b: '17 C' }, { a: 'Slab, lowest overnight', b: '11 C' }, { a: 'Estimated strength', b: '21 MPa' }, { a: 'Design strength at 28 days', b: '35 MPa' }]), p('The number decides when this bay may carry load, so it saves days. It only speaks for the spot where the wires are. Under a gap in the blankets the real strength is lower.')], 'process-curing', 'trade-concrete') });
  k.sign({ head: 'FORM INSPECTED', headBg: '#1e8f4e', text: 'S2 OUT / LOBBY\nTies torqued 5 Oct 26\nMax pour rate 1.5 m/h\nL. Ortega', border: '#1e8f4e', px: 420 }, 25.95, Y + 1.5, 23.12, .32, .4);
  k.interact({ id: 'l6-wall-form', at: [25.95, Y + 1.5, 23.2], r: 2.3, label: 'Read the form tag', icon: 'clipboard', use: () => open('Climbing core, lift 7', 'Why the tag says 1.5 metres an hour', [p('Fresh concrete pushes on a wall form like a heavy liquid: about 24 kPa for every metre of depth, until the bottom starts to set. Fill this 4 m wall in one go and the lowest ties would see close to four times the push they see after the first metre.'), p('So the pour rate is on the tag. The crew places in layers of about half a metre, goes around the core, vibrates into the layer below, and by the time the top is full the bottom has stiffened.'), p('Walk round the core and you see the whole cycle in four stops: starters on the north side, steel tied on the east shaft, forms closed here, stripped concrete to the west with the climbing platform already hung for lift 8.')], 'trade-formwork', 'process-climbing-core') });
  k.sign({ text: 'P14-T07  15M x 8.5 m\n64 PCS   854 kg\nTOP  LAP 750', bg: '#f7c600', px: 420 }, 39.6, D + .3, 9.62, .3, .16, { ry: .1 });
  k.interact({ id: 'l6-bar-tag', at: [39.5, D + .35, 9.5], r: 2.3, label: 'Read the bar tag', icon: 'list', use: () => open('Bundle P14-T07', 'Everything the crew needs is on the tag', [table([{ key: 'a', label: 'On the tag' }, { key: 'b', label: 'What it means' }], [{ a: 'P14-T07', b: 'Pour 14, top mat, mark 7 on the placing drawing' }, { a: '15M x 8.5 m, 64 pcs', b: '16 mm bars. Count them before you sign the delivery' }, { a: '854 kg', b: 'Weight for the crane. Tess checks it before every pick' }, { a: 'Lap 750', b: 'How far the next bar has to overlap this one' }]), p('Bundles are landed in the order they are placed. Land the top mat first and the crew moves two tonnes by hand to get at the bottom mat.')], 'trade-rebar', 'machine-tower-crane') });
  k.prop('laser-level', 31.8, Y, 28.6, { ry: .8 }); k.at(34.6, MAT, 27.9, .3, () => { k.box('paint', 0, 0, 0, .05, 1.9, .03, { cast: true, color: C.white }); for (let i = 0; i < 9; i++) k.box('paint', 0, .1 + i * .2, .0155, .05, .1, .002, { ...N, color: C.wax }); k.box('plastic', .05, 1.28, .03, .08, .16, .05, { cast: true, color: C.yellow }); k.box('emissive', .05, 1.37, .057, .05, .012, .003, { ...N, color: '#5dff7a' }); k.bar('lumber', [0, 1.2, 0], [.5, 0, -.4], .038, .038, { cast: true }); });
  k.interact({ id: 'l6-laser', at: [34.6, MAT + 1.3, 27.9], r: 2.4, label: 'Check the elevation', icon: 'target', use: () => open('Rotating laser', 'Top of concrete is 22.500, everywhere', [p('Bea set the laser from the benchmark on the core, not from the slab next to it. The beam is one level line over the whole deck. The receiver on this rod beeps when it finds the line, and the foot of the rod is then exactly at 22.500.'), table([{ key: 'a', label: 'Checked today' }, { key: 'b', label: 'Reading', align: 'right' }, { key: 'c', label: 'Off by', align: 'right' }], [{ a: 'Edge form, D/7', b: '22.502', c: '+2 mm' }, { a: 'Edge form, E/6', b: '22.499', c: '-1 mm' }, { a: 'Screed pipe, bay 5', b: '22.497', c: '-3 mm' }, { a: 'Deck, mid-span 5 to 6', b: '22.212', c: '+12 mm' }]), p('The last one is on purpose. The deck is built 12 mm high in the middle of the bay, because it will settle when 500 tonnes of concrete lands on it.')], 'trade-survey', 'trade-formwork') });
  k.interact({ id: 'l6-wind', at: [19.6, Y + 1.5, 14.2], r: 2.6, label: 'Check the wind', icon: 'gauge', use: () => { const w = sim.weather?.windAt?.(25), kph = Math.round(typeof w === 'number' ? w : 18); open('Wind at deck level', `${kph} km/h right now`, [p('A gang form is 16 square metres of ply on a hook. On this job form panels stay on the deck when gusts reach 40 km/h, glass stops at 30, and at 50 the tower crane stops completely.'), p('Wind at the hook is stronger than wind at the gate, so nobody decides from the ground. Walt reads the anemometer on the crane, Tess watches the sock, and either one can call it off.'), p('Wind also decides what happens to loose ply, foam and blankets. Before the last hoist down, somebody walks the deck and ties down everything that can fly.')], 'trade-crane-rigging', 'machine-tower-crane'); } });
}

// ---------------------------------------------------------------------------------------------------------------- crews
function people(k, sim) {
  const form = { trade: 'formwork', look: { hat: '#f2b705', vest: 'orange' } }, rod = { trade: 'rebar', look: { hat: '#f2b705', vest: 'lime' } }, blue = { hat: '#2563b8', vest: 'lime' };
  k.npc({ id: 'form-luis', name: 'Luis Ortega', ...form, role: 'Formwork foreperson', at: [33.0, Y, 25.0], yaw: -100, anim: 'point', talkLine: 'Thursday, five in the morning. Whatever is still open tonight, I want on one list.' });
  k.npc({ id: 'rebar-kofi', name: 'Kofi Mensah', ...rod, role: 'Rebar foreperson', at: [43.4, MAT, 23.3], yaw: -165, anim: 'tablet', talkLine: 'Walk on the planks, please. Every boot on that mat is a chair I set twice.' });
  k.npc({ id: 'rig-tess', name: 'Tess Boudreau', trade: 'crane-rigging', role: 'Lead rigger and signal person', at: [39.4, D, 10.4], yaw: -60, anim: 'signal', look: { hat: C.orange, vest: 'orange', gender: 'f' }, talkLine: 'Stay outside the red box. When I raise a fist, everything stops.' });
  k.npc({ id: 'l6-rod-a', ...rod, at: [52.75, MAT, 21.8], yaw: 60, anim: 'kneel', talkLine: 'Snap tie here, saddle tie at the edge. Six hundred an hour if nobody talks to me.' });
  k.npc({ id: 'l6-rod-b', ...rod, at: [48.1, MAT, 23.3], yaw: 10, anim: 'kneel', talkLine: 'That dip back there? The hoist crew cut across it with a cart.' });
  k.npc({ id: 'l6-rod-c', ...rod, at: [40.4, D, 11.0], anim: 'carry', path: [[40.6, D, 10.9], [45.3, D, 11.5], [48.4, D, 11.7], [48.4, D, 12.3], [44.9, D, 12.3], [40.6, D, 11.9]], pathSpeed: .85, pause: 1.5, talkLine: 'Coming through with steel. Mind the ends.' });
  k.npc({ id: 'l6-carp-a', ...form, ppe: { harness: true }, at: [50.6, D, 36.98], yaw: 90, anim: 'kneel', talkLine: 'Kicker at every stud. The one you skip is the one that opens.' });
  k.npc({ id: 'l6-carp-b', ...form, at: [1.5, Y, 26.8], yaw: 90, anim: 'measure', talkLine: 'Plumb both ways, then grout the bottom. Then she can have her concrete.' });
  k.npc({ id: 'l6-elec', trade: 'electrical', look: blue, at: [36.0, D, 21.9], yaw: -90, anim: 'kneel', talkLine: 'I know, I know. They all want to leave the room by the same door.' });
  k.npc({ id: 'l6-plumb', trade: 'plumbing', look: blue, at: [39.0, D, 4.05], yaw: -90, anim: 'kneel', talkLine: 'Nail the flange, tape the lid, write the number. Next.' });
  k.npc({ id: 'l6-finisher', trade: 'concrete', look: { hat: '#f2b705', vest: 'lime' }, ppe: { harness: true }, at: [22.7, Y + 1.5, 23.32], yaw: 0, anim: 'hammer', talkLine: 'Every tie leaves a hole. I fill them before the platform climbs.' });
  k.npc({ id: 'l6-tech', trade: 'consultant', company: 'Alder Materials Testing', role: 'Concrete technician', at: [6.45, Y, 31.1], yaw: 10, anim: 'kneel', tool: null, look: { hat: '#15181a', vest: 'orange' }, talkLine: 'One hundred and fifteen. That one can stay.' });
  sim.npc.addDialogue('l6-elec', { start: 'a', nodes: {
    a: { say: 'Nine home runs for the electrical room, and the wall is only so wide. You are going to tell me they are too tight.', options: [{ t: 'How far apart does the structural note want them?', to: 'b', best: true, learn: 'trade-electrical', fx: { quality: 1 } }, { t: 'Leave them. Concrete finds its way in.', to: 'c', fx: { quality: -2 } }] },
    b: { say: 'Clear space between them, and not under a bar. I can fan them out if Kofi leaves this window in his top mat open until lunch.', options: [{ t: 'I will ask Kofi to hold the window until noon.', to: 'd', best: true, fx: { team: 2 } }, { t: 'Send your foreperson an email about it.', to: 'e' }] },
    c: { say: 'Then you sign for it. I have cut open a slab for this before, and it looked like Swiss cheese.', options: [{ t: 'Fair. Spread them out before the mat closes.', to: 'b', best: true, fx: { quality: 1 } }] },
    d: { say: 'Give me two hours. Take a photo when I am done, before it all goes grey.', end: true }, e: { say: 'By the time Sunny reads that, the mat is tied shut. Talk to people, it is faster.', end: true } } });
  sim.npc.addDialogue('l6-plumb', { start: 'a', nodes: {
    a: { say: 'S-01 is down. I have two cans left and one drawing. What did they change in revision 2?', options: [{ t: 'S-02 was added beside it. Is that cross yours?', to: 'b', best: true, learn: 'trade-plumbing', fx: { quality: 2 } }, { t: 'Nothing that matters.', to: 'c', fx: { quality: -1 } }] },
    b: { say: 'So that is what the paint is for. My sheet says revision 1. I will set it now, and you get me the new sheet.', options: [{ t: 'Take mine. I will bin the old one.', to: 'd', best: true, fx: { team: 1 } }] },
    c: { say: 'Then somebody painted a cross for fun. Have a look at the board and tell me again.', options: [{ t: 'You are right, S-02 is missing.', to: 'b', best: true }] }, d: { say: 'Old drawings on a deck are how you end up with a core drill.', end: true } } });
  sim.npc.addDialogue('l6-tech', { start: 'a', nodes: {
    a: { say: 'Slump one-fifteen, air two point one, seventeen degrees. Six cylinders. Do you want the ticket?', options: [{ t: 'Yes. What do you check on it first?', to: 'b', best: true, learn: 'trade-concrete' }, { t: 'If the slump is good, that is enough for me.', to: 'c' }] },
    b: { say: 'Mix number and batch time. Right concrete, and young enough. Then water added on site, because drivers like to help.', options: [{ t: 'And who can say no to a truck?', to: 'd', best: true, fx: { quality: 1 } }] },
    c: { say: 'Slump tells you it moves. It does not tell you it is the right mix. Read the ticket.', options: [{ t: 'Show me.', to: 'b', best: true }] }, d: { say: 'I report the numbers. You reject the truck. Decide before it is in the bucket, not after.', end: true } } });
}

// ---------------------------------------------------------------------------------------------------------------- pour 14
// sim.pour14: machines/concrete.js calls setPlaced(fraction, bay). Bays 0..5 run from north to south, each fills from the joint (west) to the east edge.
// setPlaced(f) without a bay spreads f over all six. front(bay) is where the next concrete lands. prepare() finishes the deck for pour day, reset() puts Tuesday back.
function createPour(sim) {
  const placed = new Array(BAYS).fill(0), nx = 44, nz = 74, W = AREA[2] - AREA[0], H = AREA[3] - AREA[1]; let mesh = null, staging = null, finished = null, ready = false;
  const bayRect = (i) => [AREA[0], AREA[1] + BAY * i, AREA[2], AREA[1] + BAY * (i + 1)], tongue = (z) => .45 * Math.sin(z * 1.9) + .28 * Math.sin(z * 4.3 + 1), edgeX = (i, z) => AREA[0] - 1.6 + (W + 3) * placed[i] + (placed[i] > 0 && placed[i] < 1 ? tongue(z) : 0);
  const solid = (x, z) => !SLAB_HOLES.some((h) => inside(h, x, z, .02));
  function build() {
    if (mesh) return mesh; const P = [], NN = [], U = [], CC = [], I = [];
    const lines = (a, b, n, extra) => [...new Set([...steps(a, b, (b - a) / n), ...extra])].filter((v) => v >= a && v <= b).sort((p, q) => p - q), xs = lines(AREA[0], AREA[2], nx, SLAB_HOLES.flatMap((h) => [h[0], h[2]])), zs = lines(AREA[1], AREA[3], nz, SLAB_HOLES.flatMap((h) => [h[1], h[3]])), nzv = zs.length;
    for (const x of xs) for (const z of zs) { const v = .9 + .12 * Math.sin(x * 2.3 + z) * Math.sin(z * 1.7 - x * .6); P.push(x, D - .06, z); NN.push(0, 1, 0); U.push(x / 3, z / 3); CC.push(v, v, v); }
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < nzv - 1; j++) if (solid((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) { const a = i * nzv + j; I.push(a, a + 1, a + nzv + 1, a, a + nzv + 1, a + nzv); }
    const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['normal', NN, 3], ['uv', U, 2], ['color', CC, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3((AREA[0] + AREA[2]) / 2, Y, 18), 24); mesh = new THREE.Mesh(g, sim.mats.get('concreteWet')); mesh.name = 'pour14'; mesh.receiveShadow = true; mesh.visible = false; mesh.matrixAutoUpdate = false; return mesh;
  }
  function shape() {
    build(); const p = mesh.geometry.attributes.position, a = p.array; for (let n = 0; n < p.count; n++) { const x = a[n * 3], z = a[n * 3 + 2], i = Math.max(0, Math.min(BAYS - 1, Math.floor((z - AREA[1]) / BAY - 1e-6))), d = edgeX(i, z) - x, t = placed[i] >= 1 ? 1 : ease(d / 1.3); a[n * 3 + 1] = placed[i] <= 0 ? D - .06 : D - .06 + .36 * t + (t > .98 && placed[i] < 1 ? .012 * Math.sin(x * 5.1) * Math.sin(z * 4.3) * ease((3 - d) / 3) : 0); } p.needsUpdate = true; mesh.geometry.computeVertexNormals(); mesh.visible = placed.some((v) => v > 0);
  }
  const api = {
    area: AREA, bays: BAYS, top: Y, deck: D, volume: 210, placed, bayRect, holes: SLAB_HOLES, shoreHead: D - .378, landing: [LAND[0], D, LAND[1]],
    get total() { return placed.reduce((s, v) => s + v, 0) / BAYS; },
    setPlaced(f, bay) { f = Math.max(0, Math.min(1, +f || 0)); let moved = false; const set = (i, v) => { if (Math.abs(placed[i] - v) < .0015 && v > 0 && v < 1) return; if (placed[i] !== v) { placed[i] = v; moved = true; } }; if (bay == null) { const t = f * BAYS; for (let i = 0; i < BAYS; i++) set(i, Math.max(0, Math.min(1, t - i))); } else if (bay >= 0 && bay < BAYS) set(Math.floor(bay), f); if (!moved) return; if (f > 0) api.prepare(); shape(); sim.bus.emit('pour14:placed', { total: api.total, bay, fraction: f }); },
    front(bay) { const i = Math.max(0, Math.min(BAYS - 1, bay | 0)), z = AREA[1] + BAY * (i + .5); return [Math.max(AREA[0] + .4, Math.min(AREA[2] - .4, edgeX(i, z))), D + .15, z]; },
    prepare() { // pour day: loose gear gone, the missing top steel in place
      if (ready) return; ready = true; sim.zones.ensure('l6'); if (staging) { staging.g.detail.visible = staging.g.shell.visible = false; for (const c of staging.k.colliders) sim.physics.remove(c); staging.k.colliders.length = 0; }
      if (!finished) { const k = new sim.Kit(sim, { zone: 'l6', chunk: ONE, noPhysics: true, rand: sim.rng('l6-finish') }), h = [LEAVE]; bars(k, 'x', D + .033, 33.7, 47.7, grid(-.42, 11.1, .25), { holes: h }); bars(k, 'z', D + .05, -.44, 11, grid(33.8, 47.7, .25), { holes: h }); bars(k, 'z', D + .232, -.44, 13.6, grid(33.76, 54.4, .2), { holes: h }); bars(k, 'x', D + .249, 33.7, 54.4, grid(-.42, 13.6, .2), { holes: h }); const g = k.finish(); finished = g.detail; finished.name = 'l6-finish'; sim.zones.get('l6')?.detail?.add(finished); } finished.visible = true; sim.bus.emit('pour14:ready');
    },
    reset() { placed.fill(0); if (mesh) { shape(); mesh.visible = false; } if (finished) finished.visible = false; if (staging && ready) { staging.g.detail.visible = staging.g.shell.visible = true; } ready = false; },
    _mesh: build, _staging(k, g) { staging = { k, g }; },
  };
  return api;
}
