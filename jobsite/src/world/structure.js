// Cast-in-place concrete frame: slabs, columns with drop panels, shear core, stairs, basement walls.
// The frame itself (the `shell`) is always drawn and always solid. Close-up detail (form joints, tie holes, stencils, handrails,
// hoistway barricades, stair lights) is built per level and only drawn when the camera is near that level.
import * as THREE from '../../vendor/three.js';
import { LEVELS, GRID, PLAN, SLAB, COL, F2F } from '../config.js';

const L6_POUR_BREAK = 33.6; // slab at Level 6 is poured west of this line; zone_l6 builds the formwork deck to the east
const STAIR = { z0: 14.5, z1: 21.5, land: 16.1, mid: 19.7, t: .2 };
const IDS = Object.keys(LEVELS), CLEAR = F2F - SLAB, EVERYWHERE = [Infinity, Infinity]; // one chunk: fewest draw calls
const ROUGH = new Set(['b1', 'l3', 'l4', 'l5']);     // levels where the outside of the core is still bare concrete
const OPEN = new Set(['l4', 'l5', 'l6']);          // levels you can see into from outside
const TIMBER = new Set(['l4', 'l5']);                // levels whose stairs still have temporary timber rails
const DOOR = { at: 15.4, w: 1.05, h: 2.15 }, HOISTWAY = { w: 1.3, h: 2.2 };
const WALL_T = { core: .3, lobby: .2 };

export function stairHole(r) { return [r[0] + .15, STAIR.land, r[2] - .15, r[3] - .15]; }
export function slabHoles() { return [...PLAN.elevatorShafts, stairHole(PLAN.stairA), stairHole(PLAN.stairB), PLAN.mechShaft]; }
export const skipColumn = (x, z) => x === 27 && z === 18;
const shaftX = PLAN.elevatorShafts.slice(0, 3).map((s) => (s[0] + s[2]) / 2);
const columns = () => GRID.x.flatMap((x, i) => GRID.z.map((z, j) => ({ x, z, tag: `${GRID.zNames[j]}/${GRID.xNames[i]}` }))).filter((c) => !skipColumn(c.x, c.z));

export const DEFICIENCIES = [
  { id: 'str-hoistway-l5', title: 'Hoistway barricade has no mid rail', kind: 'hazard', category: 'safety', severity: 3, trade: 'elevators', roles: ['hse', 'superintendent', 'field-coordinator'], at: [27, 18.6, 16.62], r: .8,
    look: 'Barricade across the centre hoistway opening on the north bank, Level 5.',
    answers: [{ t: 'The mid rail and mesh are gone, so a person can go through under the top rail', ok: true }, { t: 'The sign should be on the inside of the shaft' }, { t: 'The opening is too narrow for the elevator entrance frame' }],
    action: 'stop-work', why: 'The shaft drops six levels to the pit. With no mid rail a person who trips or crouches goes straight under the top rail.', fix: 'Keep people back, refit the mid rail, mesh and toe board now, then find out who removed them and why. Only the elevator contractor opens a hoistway barricade, and it goes back before they leave.', ref: { spec: 'Site safety plan, floor and wall openings' } },
  { id: 'str-honeycomb-l5', title: 'Honeycombing at the base of a column', kind: 'deficiency', category: 'quality', severity: 2, trade: 'concrete', roles: ['qaqc', 'field-coordinator'], at: [36, 18.42, 27.32], r: .7,
    look: 'Base of the column at grid D/5 on Level 5, south face, forms stripped last week.',
    answers: [{ t: 'Voids and loose stone: the concrete was not consolidated at the base', ok: true }, { t: 'Normal form texture that the painter will cover' }, { t: 'Efflorescence from rainwater on the slab' }],
    action: 'ncr', why: 'Honeycombing at a column base cuts the bearing area and leaves the bars without cover, exactly where the load is highest.', fix: 'Raise a non-conformance report with photos and grid reference. The structural engineer decides on the repair: usually chip to sound concrete, inspect the bars, then form and pour an approved repair mortar.', ref: { spec: 'Cast-in-place concrete, surface defects and repair' } },
  { id: 'str-cover-l4', title: 'Reinforcing exposed, too little concrete cover', kind: 'deficiency', category: 'quality', severity: 2, trade: 'rebar', roles: ['qaqc', 'project-coordinator'], at: [20.98, 14.8, 14.75], r: .8,
    look: 'West end of the elevator core wall on Level 4, about chest height.',
    answers: [{ t: 'Bars are showing at the face: the cage was against the form with no cover', ok: true }, { t: 'Rust from a form tie that will wash off' }, { t: 'Bars left out on purpose to splice the next wall' }],
    action: 'ncr', why: 'Cover protects steel from fire and corrosion. Bars at the face mean the spacers were missing or knocked off, and the rest of that wall may be the same.', fix: 'Raise a non-conformance report, scan the wall with a cover meter to find how far it goes, and send the readings to the structural engineer for a repair detail. Check spacers on the next cage before the form closes.', ref: { spec: 'Concrete reinforcement, cover and tolerances' } },
  { id: 'str-stair-guard-l4', title: 'Stair guard has no top rail', kind: 'hazard', category: 'safety', severity: 2, trade: 'formwork', roles: ['hse', 'superintendent'], at: [43.2, 15.55, 18.2], r: .9,
    look: 'Temporary guard on the open side of stair B, Level 4 up to the half landing.',
    answers: [{ t: 'Only the mid rail is there: the top rail has been taken off', ok: true }, { t: 'Timber rails are never allowed on a stair' }, { t: 'The stair needs a second light on this flight' }],
    action: 'stop-work', why: 'This is the main way up for every trade. The open side drops to the flight below and people carry material with both hands.', fix: 'Close the flight or post someone until the carpenters put the top rail back. Permanent rails follow the floor, so ask when this stair gets its steel.', ref: { spec: 'Site safety plan, temporary stairs and guards' } },
  { id: 'str-starter-caps-l6', title: 'Starter bars with no impalement protection', kind: 'hazard', category: 'safety', severity: 2, trade: 'rebar', roles: ['hse', 'field-coordinator'], at: [23.1, 23.6, 13.35], r: 1.1,
    look: 'Starter bars for the elevator core wall, Level 6 north side, beside the walkway.',
    answers: [{ t: 'The protective channel is missing on this run and the bar ends are exposed', ok: true }, { t: 'The bars are too short to lap with the next lift' }, { t: 'Starter bars must be bent flat until the wall is formed' }],
    action: 'observation', why: 'A fall onto exposed vertical bar is fatal. The rest of the core is protected, which shows the crew knows the rule and missed a run.', fix: 'Ironleaf fits the protective channel or rated caps before anyone works beside the wall. Mushroom caps made only for scratches do not count.', ref: { spec: 'Site safety plan, impalement protection' } },
  { id: 'str-good-hoistway-l3', title: 'Hoistway barricade is complete', kind: 'good', category: 'safety', severity: 1, trade: 'elevators', roles: ['hse', 'field-coordinator'], at: [23.1, 9.6, 16.62], r: .8,
    look: 'Barricade across the west hoistway opening on the north bank, Level 3.',
    answers: [{ t: 'Nothing wrong: top rail, mid rail, toe board, mesh and sign are all there', ok: true }, { t: 'It needs a second top rail' }, { t: 'The toe board should be removed to let water drain' }],
    action: 'praise', why: 'Every part has a job: the rails stop a person, the toe board and mesh stop tools, the sign says what is behind it.', fix: 'Leave it alone and use it as the example when you talk about the others.' },
];

export default {
  id: 'structure',
  init(sim) {
    sim.zones.define({ id: 'structure', name: 'Structure', lazy: false, chunk: EVERYWHERE, build(k, s) { build(k, s, this); } });
    // A zone that installs its own elevator entrances can call sim.structure.noBarricade.add('l1') from init()
    sim.structure = { L6_POUR_BREAK, slabHoles, stairHole, STAIR, skipColumn, noBarricade: new Set(), detail: [] };
  },
  update(dt, sim) {
    const c = sim.camera.position, b = PLAN.building, out = Math.hypot(Math.max(b[0] - c.x, 0, c.x - b[2]), Math.max(b[1] - c.z, 0, c.z - b[3]));
    for (const d of sim.structure.detail) { const dy = c.y - d.y; d.group.visible = sim.engine.showAll || (out < 1 ? dy > -2.4 && dy < 6.4 : OPEN.has(d.id) ? out < 18 && dy > -7 && dy < 9 : out < 7 && dy > -.5 && dy < 4.4); }
  },
};

function build(k, sim, zone) {
  k.bucket = 'shell'; zone.extra = [];
  const detail = (id, fn) => {
    const d = new sim.Kit(sim, { zone: 'structure', chunk: EVERYWHERE, rand: sim.rng('structure-' + id) }); fn(d); k.tris += d.tris;
    const { detail: group } = d.finish(); group.name = 'structure-' + id; zone.extra.push(group); sim.structure.detail.push({ id, y: LEVELS[id].y, group });
  };
  frame(k);
  topOfCore(k);
  for (const id of IDS) detail(id, (d) => { if (id === 'l6') levelSixDetail(d); else levelDetail(d, id, sim); });
  for (const d of DEFICIENCIES) k.deficiency(d);
}

// ---- small geometry -------------------------------------------------------
// Flat-shaded tapered prism through rings [{y, s (side), c (chamfer), v (brightness)}], for chamfered columns and capitals.
function loft(rings) {
  const P = [], N = [], U = [], C = [], I = [], outline = ({ s, c }) => { const h = s / 2; return [[-h + c, h], [h - c, h], [h, h - c], [h, -h + c], [h - c, -h], [-h + c, -h], [-h, -h + c], [-h, h - c]]; };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  for (let r = 0; r < rings.length - 1; r++) {
    const lo = rings[r], hi = rings[r + 1], A = outline(lo), B = outline(hi); let run = 0;
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8, q = [[A[i], lo], [A[j], lo], [B[j], hi], [B[i], hi]].map(([p, g]) => [p[0], g.y, p[1], g.v]), w = Math.hypot(A[j][0] - A[i][0], A[j][1] - A[i][1]);
      n.crossVectors(a.set(q[1][0] - q[0][0], 0, q[1][2] - q[0][2]), b.set(q[3][0] - q[0][0], q[3][1] - q[0][1], q[3][2] - q[0][2])).normalize();
      const v = P.length / 3; q.forEach(([x, y, z, g], t) => { P.push(x, y, z); N.push(n.x, n.y, n.z); C.push(g, g, g); U.push(run + (t === 1 || t === 2 ? w : 0), y); }); I.push(v, v + 1, v + 2, v, v + 2, v + 3); run += w;
    }
  }
  const g = new THREE.BufferGeometry(); for (const [name, arr, size] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(arr, size)); g.setIndex(I); return g;
}
const PLANE = new THREE.PlaneGeometry(1, 1), HEX = new THREE.CircleGeometry(1, 6);
// Rectangle on the local z = d plane facing +Z; x centre, y bottom
export const patch = (k, mat, x, y, w, h, d, color) => k.geo(mat, PLANE, x, y + h / 2, d, { scale: [w, h, 1], uvU: w, uvV: h, color, cast: false });
const JOINT = '#cfccc7', KICK = '#e2dfda'; // tints multiply the concrete colour, so they stay close to white

// Lift joints on a formed wall face: the kicker at the floor and the pour joint under the slab. Panel joints, tie holes and bug holes are
// already in the concreteRaw texture. Local +X along the wall, +Z out of it. skip = [[x0,y0,x1,y1]] openings
function formedFace(k, x, y, z, ry, len, h, skip = [], o = {}) {
  k.at(x, y, z, ry, () => {
    const row = (v, t, color) => { let x0 = 0; for (const s of skip.filter((s) => v > s[1] && v < s[3]).sort((a, b) => a[0] - b[0])) { if (s[0] > x0 + .05) patch(k, 'concreteRaw', (x0 + s[0]) / 2, v, s[0] - x0, t, .0025, color); x0 = s[2]; } if (len > x0 + .05) patch(k, 'concreteRaw', (x0 + len) / 2, v, len - x0, t, .0025, color); };
    row(.09, .02, KICK); if (o.top !== false) row(h - .05, .03, JOINT);
  });
}
// Ragged flat patch for spalls, voids and stains. rx, ry = half size, rough = how uneven the outline is
function blob(k, mat, x, y, rx, ry, d, color, rough = .3) {
  const n = 24, P = [0, 0, 0], I = [], N = [0, 0, 1], U = [0, 0]; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = 1 - rough * k.rand(), sq = (v) => Math.sign(v) * Math.abs(v) ** .6; P.push(sq(Math.cos(a)) * rx * (1 - rough * k.rand()), sq(Math.sin(a)) * ry * (1 - (1 - q) * Math.min(1, rx / ry * 1.5)), 0); N.push(0, 0, 1); U.push(Math.cos(a) * rx, Math.sin(a) * ry); I.push(0, i + 1, (i + 1) % n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); k.geo(mat, g, x, y, d, { cast: false, color });
}
// Spray stencil: heavy condensed letters with bridges cut through them and a little overspray
export function stencil(k, text, x, y, z, w, h, o = {}) {
  const fg = o.fg || '#1d1e20', key = `st|${text}|${w}|${h}|${fg}`;
  k.sign({ key, px: o.px || 150, custom(g, W, H) {
    let fs = H * .92; g.font = `800 ${fs}px "Barlow Condensed", Barlow, Arial, sans-serif`; const m = g.measureText(text).width; if (m > W * .94) fs *= W * .94 / m; g.font = `800 ${fs}px "Barlow Condensed", Barlow, Arial, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; g.globalAlpha = .88; g.fillText(text, W / 2, H * .53);
    const tw = g.measureText(text).width, n = Math.max(3, text.length); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = .95; for (let i = 0; i < n; i++) g.fillRect(W / 2 - tw / 2 + tw * (i + .5) / n - fs * .018, 0, fs * .036, H);
    let r = text.length * 97 + 13; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; g.globalAlpha = .5; for (let i = 0; i < 90; i++) g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 2);
  } }, x, y, z, w, h, o);
}
// Timber guardrail between two plan points: posts, top rail, mid rail, toe board and a collider. leave = parts to leave out: 'top' 'mid' 'toe'
export function timberGuard(k, a, b, y, o = {}) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), leave = o.leave || [], n = Math.max(1, Math.round(L / 2.3)), c = { cast: false };
  k.at(a[0], y, a[1], Math.atan2(-dz, dx), () => {
    for (let i = 0; i <= n; i++) k.box('lumber', Math.min(L - .045, Math.max(.045, L * i / n)), 0, 0, .089, 1.09, .038, { ...c, skip: '-y', color: i % 2 ? '#f2e6d4' : '#ffffff' });
    if (!leave.includes('top')) k.boxMM('lumber', 0, 1.0, .019, L, 1.089, .057, c); if (!leave.includes('mid')) k.boxMM('lumber', 0, .5, .019, L, .589, .057, { ...c, color: '#f6ead8' }); if (!leave.includes('toe')) k.boxMM('lumber', 0, 0, .019, L, .14, .057, { ...c, skip: '-y', color: '#efe0c8' });
    if (o.solid !== false) k.collider(L / 2, 0, .02, L, 1.12, .07, { tag: 'guardrail' });
  });
}

// ---- the frame (always drawn) ---------------------------------------------
function frame(k) {
  const b = PLAN.building, holes = slabHoles();
  const shaft = loft([{ y: 0, s: COL, c: .022, v: .74 }, { y: .32, s: COL, c: .022, v: .97 }, { y: 3.55, s: COL, c: .022, v: 1 }]);
  const capital = loft([{ y: 3.55, s: COL, c: .022, v: .97 }, { y: 4.06, s: 1.3, c: .05, v: .8 }]);
  IDS.forEach((id) => {
    const y = LEVELS[id].y, h = CLEAR;
    if (id === 'b1') k.slab('concreteFloor', b, y, .4, [], { surface: 'concrete' }); else if (id === 'l6') k.slab('concrete', [b[0], b[1], L6_POUR_BREAK, b[3]], y, SLAB, holes.filter((r) => r[0] < L6_POUR_BREAK), { surface: 'concrete' }); else k.slab('concrete', b, y, SLAB, holes, { surface: 'concrete' });
    if (id === 'l6') return;
    for (const { x, z } of columns()) {
      k.geo('concreteRaw', shaft, x, y, z); k.collider(x, y, z, COL, h, COL, { surface: 'concreteRaw' });
      if (!besideShaft(x, z)) k.geo('concreteRaw', capital, x, y, z);
      const d = dropPanel(x, z); k.boxMM('concreteRaw', d[0], y + h - .14, d[1], d[2], y + h, d[3], { skip: '+y', cast: false, color: '#f4f3f1' });
    }
    core(k, y, h);
    for (const [r, west] of [[PLAN.stairA, true], [PLAN.stairB, false]]) stair(k, r, west, y, h);
  });
  // hoistways: no daylight gets in, so the bare shaft faces are darkened from pit to top
  const yb = LEVELS.b1.y, H = LEVELS.l6.y - SLAB - yb, dim = '#8c8a87', lining = (x, z, ry, w) => k.at(x, yb, z, ry, () => patch(k, 'concreteRaw', 0, 0, w, H, .004, dim));
  for (const [x0, z0, x1, z1] of PLAN.elevatorShafts) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; lining(x0, cz, Math.PI / 2, z1 - z0); lining(x1, cz, -Math.PI / 2, z1 - z0); if (z0 < 18) lining(cx, z0, 0, x1 - x0); else lining(cx, z1, Math.PI, x1 - x0); }
  // stair walls run past the slab edge
  for (const r of [PLAN.stairA, PLAN.stairB]) for (const id of ['l1', 'l2', 'l3', 'l4', 'l5']) { const y = LEVELS[id].y, o = { cast: false, skip: '+y-y' }; k.boxMM('concreteRaw', r[0] + .14, y - SLAB, STAIR.land, r[0] + .2, y, r[3] - .15, o); k.boxMM('concreteRaw', r[2] - .2, y - SLAB, STAIR.land, r[2] - .14, y, r[3] - .15, o); k.boxMM('concreteRaw', r[0] + .15, y - SLAB, r[3] - .2, r[2] - .15, y, r[3] - .14, o); }
  // basement retaining walls
  const y = LEVELS.b1.y; for (const [p, q] of [[[b[0], b[1] + .15], [b[2], b[1] + .15]], [[b[0], b[3] - .15], [b[2], b[3] - .15]], [[b[0] + .15, b[1]], [b[0] + .15, b[3]]], [[b[2] - .15, b[1]], [b[2] - .15, b[3]]]]) k.wall('concreteRaw', p, q, y, CLEAR, .3);
  // mesh cast into the mechanical shaft opening on every level: stops a long fall until the risers go through
  for (const id of ['l1', 'l2', 'l3', 'l4', 'l5']) { const s = PLAN.mechShaft, my = LEVELS[id].y - .06; k.quad('chainlink', [s[0], my, s[3]], [s[2], my, s[3]], [s[2], my, s[1]], [s[0], my, s[1]], { cast: false, color: '#b9aea4' }); k.collider((s[0] + s[2]) / 2, my - .05, (s[1] + s[3]) / 2, s[2] - s[0], .06, s[3] - s[1], { surface: 'metal' }); }
}
const besideShaft = (x, z) => z === 18 && (x === 9 || x === 45 || x === 36);
// 2.4 m square drop panel, trimmed at the slab edge, the stair shafts and the mechanical shaft
function dropPanel(x, z) {
  const b = PLAN.building, r = [Math.max(b[0], x - 1.2), Math.max(b[1], z - 1.2), Math.min(b[2], x + 1.2), Math.min(b[3], z + 1.2)];
  if (z === 18 && x === 9) r[2] = PLAN.stairA[0]; if (z === 18 && x === 45) r[0] = PLAN.stairB[2]; if (z === 18 && x === 36) r[1] = PLAN.mechShaft[3]; return r;
}
function core(k, y, h) {
  const [x0, z0, x1, z1] = PLAN.elevatorCore, t = WALL_T.core, m = t / 2, lt = WALL_T.lobby, doors = shaftX.map((c) => ({ at: c - x0, ...HOISTWAY }));
  k.wall('concreteRaw', [x0, z0 + m], [x1, z0 + m], y, h, t); k.wall('concreteRaw', [x0, z1 - m], [x1, z1 - m], y, h, t);
  k.wall('concreteRaw', [x0, 16.5], [x1, 16.5], y, h, lt, { openings: doors }); k.wall('concreteRaw', [x0, 19.5], [x1, 19.5], y, h, lt, { openings: doors });
  for (const x of [x0 + m, 25.05, 28.95, x1 - m]) { k.wall('concreteRaw', [x, z0 + t], [x, 16.4], y, h, .3); k.wall('concreteRaw', [x, 19.6], [x, z1 - t], y, h, .3); }
}
// Plan dimensions of one stair: a = first flight (going south), c = second flight (coming back north)
function stairDims(r, west) { const w = 1.3; return { w, a: west ? r[0] + .15 + w / 2 : r[2] - .15 - w / 2, c: west ? r[2] - .15 - w / 2 : r[0] + .15 + w / 2, mid: (r[0] + r[2]) / 2, rise: F2F / 26, run: (STAIR.mid - STAIR.land) / 12 }; }
function stair(k, r, west, y, h) {
  const [x0, z0, x1, z1] = r, t = STAIR.t, m = t / 2, door = { ...DOOR, at: DOOR.at - z0 }, { w, a, c, mid, rise, run } = stairDims(r, west);
  k.wall('concreteRaw', [x0, z0 + m], [x1, z0 + m], y, h, t); k.wall('concreteRaw', [x0, z1 - m], [x1, z1 - m], y, h, t); k.wall('concreteRaw', [x0 + m, z0], [x0 + m, z1], y, h, t, west ? { openings: [door] } : {}); k.wall('concreteRaw', [x1 - m, z0], [x1 - m, z1], y, h, t, west ? {} : { openings: [door] });
  for (let i = 0; i < 12; i++) { k.box('concrete', a, y + rise * i, STAIR.land + run * (i + .5), w, rise, run + .001, { skip: '-y+z' }); k.box('concrete', c, y + F2F / 2 + rise * i, STAIR.mid - run * (i + .5), w, rise, run + .001, { skip: '-y-z' }); }
  // sloping waist slab under the steps and the low stringer wall between the flights
  const slope = Math.atan2(rise, run), waist = .19, top = rise * 12, oy = waist / 2 * Math.cos(slope), oz = waist / 2 * Math.sin(slope);
  k.bar('concrete', [a, y - oy, STAIR.land + oz], [a, y + top - oy, STAIR.mid + oz], w, waist); k.bar('concrete', [c, y + F2F / 2 - oy, STAIR.mid - oz], [c, y + F2F / 2 + top - oy, STAIR.land - oz], w, waist);
  const s = a < c ? -1 : 1; k.bar('concrete', [mid + s * .026, y + rise + .02, STAIR.land + .04], [mid + s * .026, y + rise + top + .02, STAIR.mid + .02], .05, .34, { color: '#f1efec' }); k.bar('concrete', [mid - s * .026, y + F2F / 2 + rise + .02, STAIR.mid], [mid - s * .026, y + F2F / 2 + rise + top - .08, STAIR.land + .1], .05, .34, { color: '#f1efec' });
  k.boxMM('concrete', x0 + .15, y + F2F / 2 - .2, STAIR.mid, x1 - .15, y + F2F / 2, z1 - .15, { solid: true });
  const len = Math.hypot(STAIR.mid - STAIR.land, F2F / 2), ang = Math.atan2(F2F / 2, STAIR.mid - STAIR.land), dy = .1; // smooth ramps under the treads
  k.collider(a, y + F2F / 4 - dy - .02, (STAIR.land + STAIR.mid) / 2, w, .2, len + .1, { rx: -ang, surface: 'concrete' }); k.collider(c, y + F2F * .75 - dy - .02, (STAIR.land + STAIR.mid) / 2, w, .2, len + .1, { rx: ang, surface: 'concrete' });
  k.collider(mid, y, (STAIR.land + STAIR.mid) / 2, .04, h, STAIR.mid - STAIR.land - .5, {}); // stops short of the landings, where the flights are level, so nobody snags on its end
}

// ---- Level 6: the working top ----------------------------------------------
// Every core and stair wall line, as [x1, z1, x2, z2, thickness, gaps along the line]
function wallLines() {
  const [x0, z0, x1, z1] = PLAN.elevatorCore, m = .15, doors = shaftX.map((c) => [c - x0 - HOISTWAY.w / 2, c - x0 + HOISTWAY.w / 2]);
  const out = [[x0, z0 + m, x1, z0 + m, .3], [x0, z1 - m, x1, z1 - m, .3], [x0, 16.5, x1, 16.5, .2, doors], [x0, 19.5, x1, 19.5, .2, doors]];
  for (const x of [x0 + m, 25.05, 28.95, x1 - m]) out.push([x, z0 + .4, x, 16.3, .3], [x, 19.7, x, z1 - .4, .3]);
  for (const [r, west] of [[PLAN.stairA, true]]) { const d = [[DOOR.at - r[1] - DOOR.w / 2, DOOR.at - r[1] + DOOR.w / 2]]; out.push([r[0], r[1] + .1, r[2], r[1] + .1, .2], [r[0], r[3] - .1, r[2], r[3] - .1, .2], [r[0] + .1, r[1], r[0] + .1, r[3], .2, west ? d : null], [r[2] - .1, r[1], r[2] - .1, r[3], .2, west ? null : d]); }
  return out;
}
const BARE = { z: 13.35, from: .15, to: 4.15 }; // the run of core starters with no protective channel (str-starter-caps-l6)
function topOfCore(k) {
  const y = LEVELS.l6.y, bar = { cast: false, seg: 4 };
  for (const [xa, za, xb, zb, t, gaps] of wallLines()) {
    const L = Math.hypot(xb - xa, zb - za), open = gaps || [], inGap = (u) => open.some(([p, q]) => u > p - .05 && u < q + .05), bare = za === BARE.z && zb === BARE.z;
    k.at(xa, y, za, Math.atan2(-(zb - za), xb - xa), () => {
      const runs = []; let u0 = 0; for (const [p, q] of open) { runs.push([u0, p]); u0 = q; } runs.push([u0, L]);
      for (const side of [-1, 1]) {
        const d = side * (t / 2 - .06); for (let u = .1; u < L; u += .3) if (!inGap(u)) { const lean = (k.rand() - .5) * .05; k.pipe('rebar', [u, -.02, d], [u + lean, 1.12 + k.rand() * .12, d + lean * .4], .0095, bar); }
        for (const [p, q] of runs) {
          for (const v of [.3, .75]) k.pipe('rebar', [p + .04, v, d + side * .014], [q - .04, v, d + side * .014], .007, bar);
          const cap = (c0, c1) => { if (c1 - c0 > .1) k.boxMM('metal', c0, 1.16, d - .035, c1, 1.25, d + .035, { color: '#ff7a1a', cast: false }); };
          if (bare) { cap(p, Math.max(p, BARE.from)); cap(Math.max(p, BARE.to), q); } else cap(p, q);
        }
      }
      for (const [p, q] of runs) { k.collider((p + q) / 2, 0, 0, q - p, 1.2, t, { tag: 'rebar' }); patch2(k, (p + q) / 2, q - p, t); }
    });
  }
  // stub column cages are left to the Level 6 crew; dowels cross the pour break
  for (let z = -.2; z < 36.4; z += .3) k.pipe('rebar', [L6_POUR_BREAK - .02, y - .15, z], [L6_POUR_BREAK + .55, y - .15, z], .0095, bar);
  // Protective decks over the six hoistways
  for (const s of PLAN.elevatorShafts) {
    k.boxMM('ply', s[0] - .02, y - .02, s[1] - .02, s[2] + .02, y + .02, s[3] + .02, { solid: true, surface: 'wood' }); k.boxMM('lumber', s[0], y - .2, s[1] + .7, s[2], y - .02, s[1] + .78, { cast: false }); k.boxMM('lumber', s[0], y - .2, s[3] - .78, s[2], y - .02, s[3] - .7, { cast: false });
  }
  // Stair B hole is in the formwork deck area; stair A comes up through the slab
  const [hx0, hz0] = stairHole(PLAN.stairA), d = stairDims(PLAN.stairA, true); timberGuard(k, [hx0 + .06, hz0 - .05], [d.mid, hz0 - .05], y, {}); timberGuard(k, [d.mid, hz0 + .02], [d.mid, STAIR.mid + .1], y, {});
}
// Roughened construction joint on the slab where the wall will stand
const patch2 = (k, u, len, t) => k.geo('concreteRaw', PLANE, u, .004, 0, { rx: -Math.PI / 2, scale: [len, t, 1], uvU: len, uvV: t, color: '#b5b1aa', cast: false });

function levelSixDetail(k) {
  const y = LEVELS.l6.y;
  for (const s of PLAN.elevatorShafts) k.decal({ text: 'HOLE BELOW\nDO NOT REMOVE COVER', fg: '#d5281e' }, (s[0] + s[2]) / 2, y + .02, (s[1] + s[3]) / 2, 2.3, .8, { ry: 0 });
  stencil(k, 'STAIR A', 10.8, y + .012, 13.7, 1.3, .36, { rx: -Math.PI / 2, fg: '#d5281e' });
  soffitJoints(k, 'l6'); slabEdge(k, 'l6');
}

// ---- close-up detail per level ---------------------------------------------
function levelDetail(k, id, sim) {
  const y = LEVELS[id].y, rough = ROUGH.has(id);
  for (const { x, z, tag } of columns()) {
    // kicker and pour joints around the shaft
    for (const [v, t, d, color] of [[.075, .018, .303, KICK], [3.54, .014, .3025, JOINT]]) for (let f = 0; f < 4; f++) k.at(x, y, z, f * Math.PI / 2, () => patch(k, 'concreteRaw', 0, v, COL - .04, t, d, color));
    if (rough) { stencil(k, tag, x, y + 2.05, z + .306, .4, .19, { px: 170 }); stencil(k, tag, x + .306, y + 2.05, z, .4, .19, { px: 170, ry: Math.PI / 2 }); }
  }
  soffitJoints(k, id); if (id === 'l4' || id === 'l5') slabEdge(k, id);
  coreDetail(k, id, y, rough, sim); hoistRails(k, id, y);
  for (const [r, west, name] of [[PLAN.stairA, true, 'A'], [PLAN.stairB, false, 'B']]) stairDetail(k, r, west, name, id, y, rough);
  if (rough && id !== 'b1') shaftGuard(k, y);
  if (id === 'l5') honeycomb(k, 36, y, 27.3); if (id === 'l4') lowCover(k, 21, y, 14.75);
}
// Ply sheet joints printed on the soffit of the slab above, and the pour break line
function soffitJoints(k, id) {
  if (id === 'b1') return; const y = LEVELS[id].y - SLAB - .002, b = PLAN.building, x1 = id === 'l6' ? L6_POUR_BREAK : b[2], solid = [PLAN.elevatorCore, PLAN.stairA, PLAN.stairB, PLAN.mechShaft];
  const spans = (from, to, cut) => { let s = [[from, to]]; for (const [p, q] of cut) s = s.flatMap(([a, c]) => (q <= a || p >= c ? [[a, c]] : [[a, p], [q, c]].filter(([m, n]) => n - m > .05))); return s; };
  const strip = (x, z, w, d, color = '#d9d6d0') => k.geo('concrete', PLANE, x, y, z, { rx: Math.PI / 2, scale: [w, d, 1], uvU: w, uvV: d, color, cast: false });
  for (let x = b[0] + 2.44; x < x1 - .2; x += 2.44) for (const [p, q] of spans(b[1], b[3], solid.filter((r) => x > r[0] && x < r[2]).map((r) => [r[1], r[3]]))) strip(x, (p + q) / 2, .012, q - p);
  for (let z = b[1] + 1.22; z < b[3] - .2; z += 1.22) for (const [p, q] of spans(b[0], x1, solid.filter((r) => z > r[1] && z < r[3]).map((r) => [r[0], r[2]]))) strip((p + q) / 2, z, q - p, .01);
  if (id !== 'l6') for (const [p, q] of [[b[1], b[3]]]) strip(L6_POUR_BREAK, (p + q) / 2, .04, q - p, '#c2beb8');
}
// Edge form joints and a drip of grout below the slab edge on the floors where the edge is still open
function slabEdge(k, id) {
  const y = LEVELS[id].y - SLAB, b = PLAN.building;
  for (const [x, z, ry, len] of [[b[0], b[3], 0, id === 'l6' ? L6_POUR_BREAK - b[0] : b[2] - b[0]], [b[2], b[1], Math.PI, id === 'l6' ? 0 : b[2] - b[0]], [b[2], b[3], Math.PI / 2, id === 'l6' ? 0 : b[3] - b[1]], [b[0], b[1], -Math.PI / 2, b[3] - b[1]]]) {
    if (!len) continue; k.at(x, y, z, ry, () => { for (let u = 2.44; u < len - .2; u += 2.44) patch(k, 'concreteRaw', u, 0, .014, SLAB, .003, JOINT); });
  }
}
function coreDetail(k, id, y, rough, sim) {
  const [x0, z0, x1, z1] = PLAN.elevatorCore, W = x1 - x0, h = CLEAR, doorSkip = shaftX.map((c) => [c - x0 - .7, 0, c - x0 + .7, 2.25]), mirror = doorSkip.map(([a, b, c, d]) => [W - c, b, W - a, d]).reverse();
  if (rough) {
    formedFace(k, x1, y, z0, Math.PI, W, h); formedFace(k, x0, y, z1, 0, W, h);                                                   // north and south faces
    for (const z of [z0, 19.4]) { formedFace(k, x0, y, z, -Math.PI / 2, 3.4, h); formedFace(k, x1, y, z + 3.4, Math.PI / 2, 3.4, h); } // west and east ends
    formedFace(k, x0, y, 16.6, 0, W, h, doorSkip); formedFace(k, x1, y, 19.4, Math.PI, W, h, mirror);                               // lobby
    const lv = LEVELS[id].name.replace('Level ', 'LEVEL '); stencil(k, lv, x0 - .006, y + 2.15, 21.1, 1.7, .5, { ry: -Math.PI / 2 }); stencil(k, lv, x1 + .006, y + 2.15, 14.9, 1.7, .5, { ry: Math.PI / 2 }); stencil(k, lv, 25.05, y + 2.75, 16.606, 1.7, .5); stencil(k, lv, 28.95, y + 2.75, 19.394, 1.7, .5, { ry: Math.PI });
    // cast-in embed plates for elevator, tray and pipe supports, and wall sleeves
    for (const [x, z, ry] of [[22.2, z0, Math.PI], [26.4, z0, Math.PI], [31.6, z0, Math.PI], [22.4, z1, 0], [27.6, z1, 0], [31.5, z1, 0], [x0, 14.0, -Math.PI / 2], [x1, 21.8, Math.PI / 2]]) embed(k, x, y + 3.05, z, ry);
    for (const [x, z, ry, r] of [[23.7, z0, Math.PI, .08], [24.05, z0, Math.PI, .055], [30.2, z1, 0, .08], [x1, 20.4, Math.PI / 2, .1]]) k.at(x, y + 3.35, z, ry, () => { k.cyl('metal', 0, 0, -.02, r, .045, { rx: Math.PI / 2, seg: 10, open: true, color: '#8b9094', cast: false }); k.geo('concreteRaw', HEX, 0, 0, .004, { scale: r * .94, color: '#4a4845', cast: false }); });
    // slab sleeves by the electrical room, capped until the trades use them
    if (id !== 'b1') for (let i = 0; i < 5; i++) { const r = i % 2 ? .055 : .08; k.cyl('metal', 34.75, y, 18.9 + i * .42, r, .06, { seg: 10, open: true, color: '#a9afb3', cast: false }); k.cyl('metal', 34.75, y + .055, 18.9 + i * .42, r * 1.06, .012, { seg: 10, color: '#f2c40f', cast: false }); }
  }
  if (sim.structure.noBarricade.has(id)) return;
  shaftX.forEach((cx, i) => { barricade(k, cx, y, 16.5, 0, id, id === 'l5' && i === 1); barricade(k, cx, y, 19.5, Math.PI, id, false); });
}
function embed(k, x, y, z, ry) { k.at(x, y, z, ry, () => { k.box('metal', 0, 0, .003, .2, .25, .01, { color: '#7a4e3c', cast: false, skip: '-z' }); for (const [u, v] of [[-.07, .03], [.07, .03], [-.07, .22], [.07, .22]]) k.geo('concreteRaw', HEX, u, v, .0095, { scale: .009, color: '#6b5a50', cast: false }); }); }
// Hoistway opening protection. Rough floors get rails, mesh, toe board and sign; finished floors get a locked solid closure.
function barricade(k, x, y, z, ry, id, broken) {
  const w = HOISTWAY.w, h = HOISTWAY.h, c = { cast: false };
  k.at(x, y, z, ry, () => {
    if (!ROUGH.has(id) || id === 'b1') {
      const paint = id === 'b1' ? null : '#eceae4'; if (paint) k.box('metal', 0, 0, .06, w, h, .03, { ...c, color: paint, skip: '-y' }); else k.box('ply', 0, 0, .06, w, h, .03, { ...c, skip: '-y' });
      for (const u of [-w / 2 + .05, w / 2 - .05]) k.box('lumber', u, 0, .02, .09, h, .04, c); k.box('lumber', 0, 1.05, .085, w - .1, .089, .03, c); k.box('metal', .42, 1.2, .08, .16, .07, .025, { ...c, color: '#55595c' }); k.box('metal', .46, 1.1, .1, .05, .07, .025, { ...c, color: '#d9a520' });
      k.sign({ head: 'DANGER', text: 'Open hoistway behind this panel. Elevator mechanics only.', border: '#c8102e' }, 0, 1.62, .079, .5, .36); k.collider(0, 0, .06, w, h, .08, { tag: 'barricade' }); return;
    }
    for (const u of [-w / 2 + .045, w / 2 - .045]) k.box('lumber', u, 0, .04, .089, 1.18, .038, { ...c, skip: '-y' });
    k.box('lumber', 0, 1.03, .08, w, .089, .038, c); k.box('lumber', 0, 0, .08, w, .14, .038, { ...c, skip: '-y' });
    if (!broken) { k.box('lumber', 0, .53, .08, w, .089, .038, c); k.quad('snowFence', [-w / 2, .1, .055], [w / 2, .1, .055], [w / 2, 1.08, .055], [-w / 2, 1.08, .055], c); } else { k.bar('lumber', [-.2, .02, .75], [1.05, .02, .62], .089, .038, c); k.box('metal', w / 2 - .045, .56, .062, .01, .01, .03, { ...c, color: '#888' }); }
    k.sign({ head: 'DANGER', text: 'Open hoistway', border: '#c8102e' }, 0, .84, .101, .46, .3); k.collider(0, 0, .06, w, 1.15, .1, { tag: 'barricade' });
  });
}
// Elevator guide rails and brackets, installed up to Level 3 so far
function hoistRails(k, id, y) {
  if (id === 'l4' || id === 'l5') return; for (const s of PLAN.elevatorShafts) for (const x of [s[0] + .07, s[2] - .07]) { const z = (s[1] + s[3]) / 2 + .2; k.box('metal', x, y - (id === 'b1' ? 0 : SLAB), z, .09, F2F - (id === 'b1' ? SLAB : 0), .07, { color: '#8a8f92', cast: false }); k.box('metal', x, y + 2, z, .14, .12, .3, { color: '#a4522f', cast: false }); }
}
function shaftGuard(k, y) {
  const [x0, z0, x1, z1] = PLAN.mechShaft, o = .1; timberGuard(k, [x1 + o, z0 - o], [x0 - o, z0 - o], y); timberGuard(k, [x0 - o, z0 - o], [x0 - o, z1 + .08], y); timberGuard(k, [x1 + o, z1 + .08], [x1 + o, z0 - o], y); timberGuard(k, [x0 - o, z1 + .08], [35.68, z1 + .08], y); timberGuard(k, [36.32, z1 + .08], [x1 + o, z1 + .08], y);
  k.sign({ head: 'DANGER', text: 'Shaft opening. Keep guard in place.', border: '#c8102e' }, x0 - o - .06, y + .8, (z0 + z1) / 2, .5, .34, { ry: -Math.PI / 2 });
}
function stairDetail(k, r, west, name, id, y, rough) {
  const [x0, z0, x1, z1] = r, t = STAIR.t, h = CLEAR, { w, a, c, mid, rise, run } = stairDims(r, west), half = F2F / 2, n = { cast: false }, timber = TIMBER.has(id), side = Math.sign(c - a), next = LEVELS[IDS[IDS.indexOf(id) + 1]].name.toUpperCase(), here = LEVELS[id].name.toUpperCase();
  // nosings
  for (let i = 0; i <= 12; i++) { const c1 = timber ? '#c9c5bd' : '#f0c419'; for (const [x, v, z, s] of [[a, y + rise * (i + 1), STAIR.land + run * i, -1], [c, y + half + rise * (i + 1), STAIR.mid - run * i, 1]]) k.box('metal', x, v - .03, z - s * .02, w - .16, .033, .046, { ...n, color: c1, skip: s < 0 ? '-y+x-x+z' : '-y+x-x-z' }); }
  // formed faces: outside where bare, inside everywhere
  const dz = [DOOR.at - z0 - .56, 0, DOOR.at - z0 + .56, 2.2], L = z1 - z0, dm = [L - dz[2], 0, L - dz[0], 2.2];
  if (rough) { formedFace(k, x1, y, z0, Math.PI, x1 - x0, h); formedFace(k, x0, y, z1, 0, x1 - x0, h); formedFace(k, x0, y, z0, -Math.PI / 2, L, h, west ? [dz] : []); formedFace(k, x1, y, z1, Math.PI / 2, L, h, west ? [] : [dm]); }
  formedFace(k, x0 + t, y, z1 - t, Math.PI / 2, L - 2 * t, h, west ? [[L - 2 * t - (dz[2] - t), 0, L - 2 * t - (dz[0] - t), 2.2]] : [], { top: false }); formedFace(k, x1 - t, y, z0 + t, -Math.PI / 2, L - 2 * t, h, west ? [] : [[dz[0] - t, 0, dz[2] - t, 2.2]], { top: false });
  // stencils: floor name opposite the door, direction arrows on the half landing, stair name outside the door
  const fx = west ? x1 - t - .006 : x0 + t + .006, fr = west ? -Math.PI / 2 : Math.PI / 2; stencil(k, here, fx, y + 1.95, 15.4, 1.25, .42, { ry: fr }); stencil(k, `STAIR ${name}`, fx, y + 1.52, 15.4, .8, .24, { ry: fr });
  stencil(k, `${here} \u2193`, a, y + half + 1.7, z1 - t - .006, 1.0, .24, { ry: Math.PI }); stencil(k, `${next} \u2191`, c, y + half + 1.7, z1 - t - .006, 1.0, .24, { ry: Math.PI });
  if (rough) stencil(k, `STAIR ${name}`, west ? x0 - .006 : x1 + .006, y + 2.45, 15.4, 1.1, .3, { ry: west ? -Math.PI / 2 : Math.PI / 2 });
  // rails. each flight: [wall x, open side x, start z, start y, end z, end y]
  const wallA = a - side * (w / 2 - .12), wallC = c + side * (w / 2 - .12), up = rise * 12;
  const flights = [[wallA, mid - side * .06, STAIR.land, y + rise, STAIR.mid, y + rise + up, 0], [wallC, mid + side * .06, STAIR.mid, y + half + rise, STAIR.land, y + half + rise + up, 1]];
  for (const [wx, ox, zs, ys, ze, ye, f] of flights) {
    const at = (p, v) => [zs + (ze - zs) * p, ys + (ye - ys) * p + v], broken = id === 'l4' && name === 'B' && !f;
    const rail = (x, v, r2, color) => { const [z0r, y0r] = at(0, v), [z1r, y1r] = at(1, v); if (timber) k.bar('lumber', [x, y0r, z0r], [x, y1r, z1r], .038, .089, n); else k.pipe('metal', [x, y0r, z0r], [x, y1r, z1r], r2, { ...n, seg: 8, color }); };
    const paint = id === 'b1' ? '#e8b71a' : '#4a4f54'; if (!broken) rail(ox, .95, .021, paint); rail(ox, .5, .014, paint); if (!timber) rail(ox, .22, .01, paint);
    for (const p of [.03, .35, .68, .97]) { const [z, v] = at(p, -.1); if (timber) k.box('lumber', ox - Math.sign(ox - mid) * .04, v, z, .038, 1.08, .089, n); else k.box('metal', ox, v, z, .03, 1.05, .03, { ...n, color: paint }); }
    // wall side handrail
    const g = Math.sign(wx - mid), [zh, yh] = at(-.02, .9), [zi, yi] = at(1.0, .9); if (timber) k.bar('lumber', [wx, yh, zh], [wx, yi, zi], .038, .089, n); else k.pipe('metal', [wx, yh, zh], [wx, yi, zi], .019, { ...n, seg: 8, color: paint });
    for (const p of [.08, .5, .92]) { const [z, v] = at(p, .84); k.box('metal', wx + g * .04, v, z, .09, .02, .02, { ...n, color: '#6d7276' }); k.box('metal', wx + g * .078, v - .03, z, .006, .08, .06, { ...n, color: '#6d7276' }); }
  }
  // lights: linear fixtures where the stair is finished, caged temporary lamps on a cord above
  const spots = [[mid, y + 2.72, z0 + t, 0], [mid, y + half + 2.3, z1 - t, Math.PI]];
  for (const [x, v, z, ry] of spots) k.at(x, v, z, ry, () => {
    if (!timber) { k.box('metal', 0, 0, .04, 1.24, .1, .08, { ...n, color: '#eef0ee' }); k.box('emissive', 0, .012, .083, 1.16, .072, .012, { ...n, color: '#fff3d6' }); }
    else { k.sphere('emissive', 0, 0, .1, .045, { ...n, seg: 8, color: '#ffe9b0' }); for (let i = 0; i < 4; i++) k.at(0, 0, .1, i * Math.PI / 2, () => k.pipe('metal', [.05, -.07, 0], [.05, .09, 0], .004, { ...n, color: '#e8b71a' })); k.cyl('metal', 0, .06, .1, .035, .06, { ...n, color: '#e8b71a', seg: 8 }); k.tube('metal', [[0, .12, .1], [.1, .3, .03], [1.05, .22, .02], [1.05, .05, .02]], .008, { ...n, seg: 4, color: '#e8b71a' }); }
    k.light(0, -.1, .35, { color: timber ? '#ffd9a0' : '#fff0d8', intensity: 9, range: 9 });
  });
}
// Voids and loose aggregate where the vibrator never reached. z = the south face of the column.
function honeycomb(k, x, y, z) {
  const stone = new THREE.IcosahedronGeometry(1, 0), n = { cast: false }, cu = -.02, cv = .33;
  blob(k, 'concreteRaw', x + cu, y + cv, .27, .27, z + .003, '#e9e4dc', .22); blob(k, 'concreteRaw', x + cu, y + cv, .235, .235, z + .0045, '#8d8780', .35);
  for (let i = 0; i < 150; i++) { const a = k.rand() * Math.PI * 2, q = Math.sqrt(k.rand()), u = cu + Math.cos(a) * q * .205, v = cv + Math.sin(a) * q * .205, s = .008 + k.rand() * k.rand() * .022; k.geo('concreteRaw', stone, x + u, y + v, z + .002, { ...n, scale: [s, s * .85, s * .6], rx: k.rand() * 3, ry: k.rand() * 3, rz: k.rand() * 3, color: ['#ffffff', '#efe8dc', '#d6d1c8', '#f6eee0', '#c4beb4'][i % 5] }); }
  for (const u of [-.14, .08]) k.pipe('rebar', [x + u, y + .2, z + .002], [x + u + .008, y + .47, z + .002], .011, n);
  for (let i = 0; i < 14; i++) { const s = .007 + k.rand() * .014; k.geo('concreteRaw', stone, x + (k.rand() - .5) * .5, y + s * .6, z + .03 + k.rand() * .16, { ...n, scale: s, color: '#f4ecdf' }); }
}
// Bars showing at the face with rust running down from them. x = the west face of the core.
function lowCover(k, x, y, z) {
  const n = { cast: false }; k.at(x, y, z, -Math.PI / 2, () => {
    for (const [u, v, h] of [[-.32, .98, .62], [-.02, 1.12, .5], [.29, 1.02, .42]]) {
      for (let i = 0; i < 4; i++) { const w = .012 + k.rand() * .022, len = .3 + k.rand() * .55, c = u + (k.rand() - .5) * .07; k.quad('concreteRaw', [c - w * .3, v - len, .0028 + i * .0003], [c + w * .3, v - len, .0028 + i * .0003], [c + w, v + .06, .0028 + i * .0003], [c - w, v + .06, .0028 + i * .0003], { ...n, color: ['#e2b48c', '#cf9264', '#edcdaf', '#b9784c'][i] }); }
      blob(k, 'concreteRaw', u, v + h / 2, .1, h / 2 + .08, .0045, '#d9d2c7', .4); blob(k, 'concreteRaw', u, v + h / 2, .062, h / 2 + .03, .0055, '#a89b8c', .3); k.pipe('rebar', [u - .004, v, .004], [u + .006, v + h, .003], .011, { ...n, seg: 6, color: '#ffc9a0' });
    }
    blob(k, 'concreteRaw', .13, 1.34, .26, .07, .005, '#c9c0b3', .4); k.pipe('rebar', [-.04, 1.34, .006], [.32, 1.345, .006], .009, { ...n, seg: 6, color: '#ffc9a0' });
  });
}
