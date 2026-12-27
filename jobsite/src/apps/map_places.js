// Named places for the site map and fast travel, plus the search for a safe place to stand next to them.
// `at` is feet position. `yaw` is in degrees like everywhere else: 0 north, 90 west, 180 south, -90 east.
import { LEVELS, GRADE, GRID, PLAN, SITE, inRect } from '../config.js';

const G = GRADE, Y = (id) => LEVELS[id].y;
export const PLACES = [
  // outside
  { id: 'ped-gate', view: 'site', name: 'Pedestrian gate', at: [71.2, G, 67.2], yaw: 0, text: 'Sign in here every day. The sheet at this gate is what the count at the muster point is checked against.' },
  { id: 'gc-trailer', view: 'site', name: 'Site office', at: [82, SITE.gcTrailer.floor, 52], yaw: 0, text: 'Plan table, meeting room and the current drawing set. Mornings start here.' },
  { id: 'entrance', view: 'site', name: 'Main entrance', at: [43, G, 39.4], yaw: 0, text: 'The way into the tower on foot. Hard hat, vest, glasses and boots from here on.' },
  { id: 'hoist-l1', view: 'site', name: 'Hoist, ground landing', at: [12.6, G, 38.9], yaw: -90, text: 'One car serves every floor. Material moves on booked times, people share what is left.' },
  { id: 'pump', view: 'site', name: 'Concrete pump', at: [34.6, G, 39.2], yaw: -120, text: 'The boom reaches pour 14 from here. Trucks queue on the road behind it and are tested before they discharge.' },
  { id: 'crane-base', view: 'site', name: 'Tower crane base', at: [60, G, 24.5], yaw: 0, text: 'Look up before you cross and never stand under the hook. The base fence keeps people off the mast and the power feed.' },
  { id: 'steel-wing', view: 'site', name: 'Steel diagnostic wing', at: [76.5, G, 14.2], yaw: 0, text: 'The frame is going up from west to east. Stay out from under the bay being lifted into.' },
  { id: 'mobile-crane', view: 'site', name: 'Mobile crane', at: [93.5, G, 21], yaw: 90, text: 'Steel is picked from here. Look at the mats under the outriggers and the tape around the counterweight.' },
  { id: 'laydown', view: 'site', name: 'Laydown yard', at: [28.2, G, 57.5], yaw: 0, text: 'Zone A formwork and rebar, zone B prefab, zone C interiors. What arrives without a slot blocks somebody else.' },
  { id: 'gate-a', view: 'site', name: 'Gate A, trucks in', at: [-1.4, G, 69.6], yaw: 90, text: 'Every delivery enters here on a booked slot and drives one way, along the south face.' },
  { id: 'gate-b', view: 'site', name: 'Gate B, trucks out', at: [58.4, G, 69.8], yaw: -90, text: 'The only way out for trucks. Wheels are checked for mud before they reach the street.' },
  { id: 'pit-rim', view: 'site', name: 'Excavation, east rim', at: [-4.6, G, 5], yaw: 90, text: 'Look at how each side of the hole is held back or cut to a slope. Trucks, spoil and people keep back from the edge because their weight pushes on it.' },
  { id: 'pit-ramp', view: 'site', name: 'Excavation ramp', at: [-34, G, 43], yaw: 0, text: 'The way down for trucks and machines only. People use the timber stair in the south-east corner of the pit.' },
  { id: 'excavation', view: 'site', name: 'Excavation, bottom', at: [-32, SITE.pitDepth, 10], yaw: 0, text: 'Five metres down, where the future parkade starts. Know your way out before you start work.' },
  { id: 'muster-1', view: 'site', name: 'Muster point 1', at: [-45, G, 45], yaw: -90, text: 'For everyone west of the hoist. Go to your foreperson and be counted. Nobody goes back in for tools.' },
  { id: 'muster-2', view: 'site', name: 'Muster point 2', at: [95, G, 27], yaw: 90, text: 'For everyone east of the hoist, and the trailers. Forepersons report names, not numbers.' },
  // B1
  { id: 'b1-plant', view: 'b1', name: 'Plant corridor, north', at: [27, Y('b1'), 11.55], yaw: 90, text: 'Pumps, air handling and pipe mains, now being started up. A tag on a valve or a breaker means hands off.' },
  { id: 'b1-south', view: 'b1', name: 'Plant corridor, south', at: [30, Y('b1'), 24.45], yaw: -90, text: 'Service side of the basement. Listen: commissioning is the first time the building makes noise.' },
  { id: 'b1-stair', view: 'b1', name: 'Bottom of stair A', at: [7.35, Y('b1'), 15.4], yaw: -90, text: 'The west way out of the basement.' },
  // L1
  { id: 'l1-main', view: 'l1', name: 'Entrance corridor', at: [42.9, 0, 24.45], yaw: 180, text: 'Level 1 is nearly done. From here on the job is finding what is not right before the owner does.' },
  { id: 'l1-ed', view: 'l1', name: 'Emergency corridor', at: [7.35, 0, 20], yaw: 90, text: 'Patients will arrive on this side, from the ambulance bay on the west face.' },
  { id: 'l1-mri', view: 'l1', name: 'Imaging corridor, MRI end', at: [46.65, 0, 23.6], yaw: -90, text: 'The magnet arrives on 18 January 2027 through an opening left in the east wall. Shield, chilled water and floor have to be ready first.' },
  // L2
  { id: 'l2-or', view: 'l2', name: 'Operating room corridor', at: [12.5, Y('l2'), 11.55], yaw: -90, text: 'Look at the wall beside each operating room door: that is where the gas shut-off for the room goes.' },
  { id: 'l2-bridge', view: 'l2', name: 'Link bridge end', at: [27, Y('l2'), 9.4], yaw: 0, text: 'Patients are on the other side of this barrier. Dust, noise and air pressure are controlled here, all day.' },
  { id: 'l2-south', view: 'l2', name: 'Recovery corridor', at: [40, Y('l2'), 24.45], yaw: 90, text: 'Ceilings are open. This is the last chance to check what is above them.' },
  // L3
  { id: 'l3-north', view: 'l3', name: 'Patient rooms, north', at: [20, Y('l3'), 11.55], yaw: -90, text: 'Framing, pipes, boxes, backing, inspection, then board. Every wall here is somewhere in that order.' },
  { id: 'l3-west', view: 'l3', name: 'Patient rooms, west', at: [7.35, Y('l3'), 22], yaw: 0, text: 'Check the wall before it closes: backing for grab bars and televisions, box heights, pipe supports.' },
  { id: 'l3-south', view: 'l3', name: 'Patient rooms, south', at: [36, Y('l3'), 24.45], yaw: 90, text: 'Board follows the glass. Where the south face is still open, nothing that rain can ruin goes in.' },
  // L4
  { id: 'l4-corridor', view: 'l4', name: 'Overhead rough-in', at: [14, Y('l4'), 11.55], yaw: -90, text: 'Look up: hangers, duct, pipe and tray share 1.45 m between ceiling and slab.' },
  { id: 'l4-clash', view: 'l4', name: 'Clash at grids 4 to 5', at: [30, Y('l4'), 11.55], yaw: -90, text: 'Duct, 200 sanitary and cable tray want the same space. RFI-0412 is open and the hangers here are on hold.' },
  { id: 'l4-landing', view: 'l4', name: 'Hoist landing', at: [17, Y('l4'), 32.6], yaw: 180, text: 'The gate stays shut unless the car is level with the floor. Behind it is a 13 m drop.' },
  // L5
  { id: 'l5', view: 'l5', name: 'Reshores, north', at: [20, Y('l5'), 11.55], yaw: -90, text: 'These posts carry the fresh slab above down through the building. Nobody moves one without the engineer.' },
  { id: 'l5-south', view: 'l5', name: 'Reshores, south', at: [36, Y('l5'), 24.45], yaw: 90, text: 'Forms are stripped and stacked for the next floor. Look at the slab above for honeycombing and cracks.' },
  // L6
  { id: 'l6-deck', view: 'l6', name: 'Level 6 slab', at: [18, Y('l6'), 11.55], yaw: -90, text: 'Pours 12 and 13 are in. Columns for the next lift start here.' },
  { id: 'l6-pour', view: 'l6', name: 'Edge of pour 14', at: [31, Y('l6'), 28], yaw: -90, text: 'Forms and rebar for Thursday, 210 cubic metres. Rebar, sleeves and edge protection are signed off before the pump starts.' },
];
export const placeById = new Map(PLACES.map((p) => [p.id, p]));

// ---- where is a point -----------------------------------------------------
export const isInside = (x, z) => inRect(PLAN.building, x, z, .4);
export function viewAt(x, y, z) { // 'site', or the level a point is on
  if (!isInside(x, z)) return 'site'; let best = 'l1'; for (const id of Object.keys(LEVELS)) if (y > LEVELS[id].y - 1) best = id; return best;
}
const nearest = (arr, v) => arr.reduce((b, g, i) => (Math.abs(g - v) < Math.abs(arr[b] - v) ? i : b), 0);
export const gridName = (x, z) => `${GRID.zNames[nearest(GRID.z, z)]}-${GRID.xNames[nearest(GRID.x, x)]}`;
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const compass = (dx, dz) => COMPASS[(Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) + 8) % 8];

// ---- how to walk there ----------------------------------------------------
const DOOR = [42.9, 37.5], STAIRS = [{ name: 'stair A', line: '2', at: [8, 15.4] }, { name: 'stair B', line: '6', at: [46, 15.4] }], RAMP = [-34, 41];
const inPit = (p) => inRect(SITE.pit, p[0], p[2]) && p[1] < -2;
// Outdoor footpaths. People stay off the truck road except at two crossings, the same rule as sheet C-101.
const NODES = { gate: [69, 68], office: [69, 52], corner: [69, 39.2], east: [57.5, 39.2], door: DOOR, front: [43, 39.2], hoist: [21.5, 39.2], hoistE: [20.4, 40.7], hoistW: [7.6, 40.7], sw: [-2, 39.2], west: [-9.5, 38.6], ramp: RAMP, m1: [-45, 44.5], rim: [-4, 8], crane: [60, 25.5], steel: [76.5, 14.2], east2: [94, 26], yard: [43, 47.6], yardE: [58.4, 64], yardW: [-1.4, 64] };
const PATHS = [['gate', 'office', 'walk'], ['office', 'corner', 'walk'], ['corner', 'east', 'walk'], ['east', 'front', 'walk'], ['front', 'door'], ['front', 'hoist', 'walk'], ['hoist', 'hoistE', 'walk'], ['hoistE', 'hoistW', 'walk'], ['hoistW', 'sw'], ['sw', 'west'], ['west', 'ramp'], ['ramp', 'm1'], ['west', 'rim'], ['sw', 'rim'], ['east', 'crane'], ['crane', 'steel'], ['corner', 'steel'], ['corner', 'east2'], ['steel', 'east2'], ['front', 'yard', 'cross'], ['gate', 'yardE', 'cross'], ['yard', 'yardE'], ['yard', 'yardW']];
const SOLID = [PLAN.building, SITE.pit, SITE.roadIn, SITE.apron, SITE.roadOut, SITE.gcTrailer.rect, [70, 60, 89.5, 64], SITE.steelWing];
const cuts = (r, a, b) => { let t0 = 0, t1 = 1; for (const k of [0, 1]) { const d = b[k] - a[k], lo = r[k] - a[k], hi = r[k + 2] - a[k]; if (Math.abs(d) < 1e-6) { if (lo > 0 || hi < 0) return false; continue; } const u = lo / d, v = hi / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t0 < t1; };
const open = (a, b) => !SOLID.some((r) => !inRect(r, ...a, .1) && !inRect(r, ...b, .1) && cuts(r, a, b));
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function outside(a, b) { // shortest footpath from a to b: [{ p:[x,z], how }]
  if (open(a, b)) return [{ p: b, how: '' }];
  const pts = { ...NODES, A: a, B: b }, edges = PATHS.map(([u, v, how]) => [u, v, how || '']); for (const end of ['A', 'B']) { const near = Object.keys(NODES).filter((n) => open(pts[end], NODES[n])); for (const n of near.length ? near : Object.keys(NODES)) edges.push([end, n, '']); }
  const cost = { A: 0 }, from = {}, done = new Set(); for (;;) {
    let u = null; for (const k of Object.keys(cost)) if (!done.has(k) && (u === null || cost[k] < cost[u])) u = k; if (u === null || u === 'B') break; done.add(u);
    for (const [p, q, how] of edges) { const v = p === u ? q : q === u ? p : null; if (!v) continue; const c = cost[u] + far(pts[u], pts[v]) * (how === 'walk' ? .9 : how === 'cross' ? 1.6 : 1); if (!(v in cost) || c < cost[v]) { cost[v] = c; from[v] = [u, how]; } }
  }
  const out = []; for (let k = 'B'; k !== 'A' && from[k]; k = from[k][0]) out.unshift({ p: pts[k], how: from[k][1] }); return out.length ? out : [{ p: b, how: '' }];
}
export function route(from, to) { // from/to: [x, y, z]. Returns { steps:[text], points:[[view, x, z]], metres }
  const steps = [], a = viewAt(...from), b = viewAt(...to); let at = [from[0], from[2]], view = a, metres = 0; const points = [[view, ...at]];
  const go = (p) => { metres += far(p, at); at = p; points.push([view, ...at]); }, round = (d) => Math.max(1, Math.round(d));
  const walk = (p, last) => { // outdoors, along footpaths
    let green = 0, plain = 0, start = at; const flush = () => { if (green > 4) steps.push(`Follow the walkway for ${round(green)} m.`); if (plain > 4) steps.push(`${steps.length ? 'Then ' : ''}${round(plain)} m ${compass(at[0] - start[0], at[1] - start[1])}.`); green = plain = 0; start = at; };
    for (const leg of outside(at, p)) { if (leg.how === 'cross') { flush(); go(leg.p); steps.push('Cross the truck road. Stop first, and wait until the driver has seen you.'); start = at; continue; } if ((leg.how === 'walk') !== (green > 0) && green + plain) flush(); if (leg.how === 'walk') green += far(leg.p, at); else plain += far(leg.p, at); go(leg.p); } if (last || green || plain > 15) flush();
  };
  const lvl = (id) => (id === 'site' ? 'l1' : id), n = (id) => Math.round((LEVELS[lvl(id)].y + 4.5) / 4.5);
  if (inPit(from) && !inPit(to)) { go(RAMP); steps.push('Up the ramp on the south side of the excavation.'); }
  if (a !== b) {
    if (a === 'site') { walk(DOOR); view = 'l1'; steps.push('In by the main entrance, south face near line 6.'); points.push([view, ...at]); }
    if (n(a) !== n(b)) {
      const s = [...STAIRS].sort((p, q) => far(p.at, at) - far(q.at, at))[0]; go(s.at); view = lvl(b); const d = n(b) - n(a); metres += Math.abs(d) * 12;
      steps.push(`${s.name[0].toUpperCase() + s.name.slice(1)}, by line ${s.line}, ${d > 0 ? 'up' : 'down'} ${Math.abs(d)} level${Math.abs(d) > 1 ? 's' : ''} to ${LEVELS[lvl(b)].name}.`); points.push([view, ...at]);
    }
    if (b === 'site') { go(DOOR); view = 'site'; steps.push('Out by the main entrance, south face near line 6.'); points.push([view, ...at]); }
  }
  const end = [to[0], to[2]];
  if (view === 'site') { if (inPit(to) && !inPit(from)) { walk(RAMP); steps.push('Down the ramp on the south side of the excavation.'); go(end); } else walk(end, true); }
  else { const last = far(end, at); if (last > 1) steps.push(`${steps.length ? 'Then ' : ''}${round(last)} m ${compass(end[0] - at[0], end[1] - at[1])}.`); go(end); }
  return { steps, points, metres };
}

// ---- a safe place to stand ------------------------------------------------
// Floors are built by other modules and get cluttered, so never trust the coordinate: look for clear floor around it.
export function safeSpot(sim, at, yawDeg = 0, o = {}) {
  const { physics: ph, zones } = sim, { RAPIER, world, GROUPS } = ph; const [x, y, z] = at;
  const zone = zones.at({ x, y: y + 1, z }); if (zone) zones.ensure(zone); for (const q of zones.list) if (q.exterior && !q.built) zones.ensure(q);
  ph.step(1 / 60); // new colliders can be queried only after a step
  const shape = new RAPIER.Capsule(.5, .34), turn = { x: 0, y: 0, z: 0, w: 1 }, down = { x: 0, y: -1, z: 0 }, not = sim.player.body, chest = 1.2;
  const floorAt = (px, pz) => { const h = ph.ray({ x: px, y: y + 1.1, z: pz }, down, 1.9, { groups: GROUPS.solidRay }); return h && h.dist > .02 && h.normal.y > .85 ? h.point.y : null; };
  const room = (px, py, pz) => !world.intersectionWithShape({ x: px, y: py + .92, z: pz }, turn, shape, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, GROUPS.player, undefined, not);
  const people = (px, py, pz) => sim.npc.list.some((n) => n.pos && Math.abs(n.pos.y - py) < 1.5 && Math.hypot(n.pos.x - px, n.pos.z - pz) < .9);
  const reach = (px, py, pz) => { const d = Math.hypot(px - x, pz - z); if (d < .1) return true; const h = ph.ray({ x, y: y + chest, z }, { x: (px - x) / d, y: 0, z: (pz - z) / d }, d, { groups: GROUPS.solidRay, solid: false }); return !h || h.dist > d - .05; }; // stay on this side of the wall
  const roads = o.roads ? [] : [SITE.roadIn, SITE.apron, SITE.roadOut];
  const test = (px, pz, strict) => {
    if (y > -1 && y < 1 && roads.some((r) => inRect(r, px, pz, .3))) return null; const f = floorAt(px, pz); if (f == null || Math.abs(f - y) > .7) return null;
    for (const [a, b] of [[.4, 0], [-.4, 0], [0, .4], [0, -.4]]) { const g = floorAt(px + a, pz + b); if (g == null || Math.abs(g - f) > .2) return null; }
    return room(px, f, pz) && !people(px, f, pz) && (!strict || reach(px, f, pz)) ? [px, f, pz] : null;
  };
  let spot = null;
  for (const strict of [true, false]) for (let r = 0; r <= (o.reach || 6) && !spot; r += .4) { const n = r ? Math.max(6, Math.round(r * 7)) : 1; for (let i = 0; i < n && !spot; i++) { const t = i / n * Math.PI * 2 + r; spot = test(x + Math.cos(t) * r, z + Math.sin(t) * r, strict); } }
  if (!spot) return null;
  // do not arrive with your nose against a wall
  const want = yawDeg * Math.PI / 180, view = (t) => ph.ray({ x: spot[0], y: spot[1] + 1.5, z: spot[2] }, { x: -Math.sin(t), y: 0, z: -Math.cos(t) }, 12, { groups: GROUPS.solidRay })?.dist ?? 12; let yaw = want, best = view(want);
  if (best < 2) for (let i = 1; i < 16; i++) { const t = want + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, d = view(t); if (d > best + .8) { best = d; yaw = t; } }
  return { at: spot, yaw };
}
