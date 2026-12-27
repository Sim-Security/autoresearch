// The way there on foot: one graph of footpaths, doors, stairs and corridors, cut into the legs a person on site would tell you.
//   route(from, to, { sim, prefer }) -> { steps:[text], points:[[view, x, z]], metres, stair, legs:[{ kind, text, at:[x,y,z], mark:[x,y,z], view, metres }] }
// from and to are feet positions. `at` is where a leg ends. `mark` is the next thing to walk to on it: a corner, a door, the foot or the head of a stair.
// People stay off the truck road. There is one painted crossing, at gate B, with a flagger. prefer: 'stair A' | 'stair B' when a hint has already named one.
import { LEVELS, GRADE, PLAN, SITE, inRect } from '../config.js';

const G = GRADE, OF = SITE.gcTrailer.floor, PIT = SITE.pitDepth, L2 = LEVELS.l2.y, LV = Object.keys(LEVELS);
export const AID = [73.4, 60.3, 79.4, 63.5]; // the first aid trailer, see trailers.js
export const BRIDGE = [20, -35.5, 34.6, -.5]; // link bridge and hospital corridor, both on the Level 2 floor, see icra.js

// ---- where is a point -----------------------------------------------------
export const isInside = (x, z) => inRect(PLAN.building, x, z, .4);
export const onBridge = (x, y, z) => y > L2 - 1 && y < L2 + 4.3 && inRect(BRIDGE, x, z) && (z < -26.9 || inRect([23.7, -28, 30.3, -.5], x, z));
export function viewAt(x, y, z) { // 'site', or the level a point is on
  if (onBridge(x, y, z)) return 'l2'; if (!isInside(x, z)) return 'site'; let best = 'l1'; for (const id of LV) if (y > LEVELS[id].y - 1) best = id; return best;
}
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const compass = (dx, dz) => COMPASS[(Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) + 8) % 8];

// ---- the graph --------------------------------------------------------------
const nodes = [], ids = new Map(), edges = [];
const node = (id, x, y, z, o) => { const n = { i: nodes.length, id, x, y, z, view: viewAt(x, y, z), hard: false, to: [], ...o }; nodes.push(n); ids.set(id, n); return n; };
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const link = (a, b, kind, len) => { a = ids.get(a); b = ids.get(b); const m = len ?? far(a, b); edges.push([a, b, kind]); a.to.push({ n: b, kind, m }); b.to.push({ n: a, kind, m }); };
const chain = (kind, ...list) => list.reduce((a, b) => (link(a, b, kind), b));
for (const [id, x, z, hard] of [
  ['gate', 69, 66.8], ['bend', 69, 59.6], ['corner', 69, 39.4], ['east', 57.5, 38.9], ['front', 43, 38.9], ['door', 42.9, 37.4, 1], ['hoist', 24, 39.1], ['hoistE', 20.4, 40.4], ['hoistM', 12.4, 40.35], ['hoistN', 11.2, 39.3], ['hoistW', 7.4, 39.2], ['sw', -2, 39.3],
  ['west', -9, 38], ['gap', -12.2, 39.9], ['haul', -20.6, 43.8], ['ramp', -34, 43], ['m1', -44.8, 44.6], ['pitTop', -15.2, 32.4, 1], ['rimS', -3.2, 37.6], ['rim', -3.2, 6.8], ['rimN', -3.2, -4.6], ['pitNE', -8.8, -6], ['pitN', -8.8, -18.2],
  ['craneS', 61.6, 32], ['craneW', 61.2, 28.8], ['crane', 60, 24.6], ['bE', 55.7, 21.6], ['bNE', 55.6, -1.2], ['bN', 38, -1.6], ['bN2', 26, -5.6], ['bNW', 6, -6], ['mid', 68.4, 17.6], ['steelA', 72.4, 34.4], ['steelB', 73.4, 27.4], ['steelC', 74, 19.2], ['steel', 76.4, 14.2], ['towerS', 71.6, 5.6], ['towerE', 71.6, 3.2], ['tower', 69.7, -1.2, 1],
  ['court', 76, 40.9], ['lifts', 88, 29.7], ['east2', 94.2, 28.6], ['mobile', 94.2, 21.4], ['back1', 82.4, 43.5], ['back2', 95.4, 44.6], ['back3', 96.3, 49], ['back4', 94.8, 58.5], ['back5', 85, 58.6], ['step', 70.1, 58.9, 1], ['aidW', 72.6, 65.6], ['aidS', 76.6, 65.7], ['aidFoot', 77.5, 64.3, 1], ['talks', 85.6, 66.4], ['talksE', 91.4, 66.6],
  ['crossE', 67.2, 64.2, 1], ['crossW', 59, 64.2, 1], ['yE', 58.4, 61.8], ['gateB', 58.4, 69], ['y1', 56.3, 60.8], ['y2', 41.2, 60.8], ['y3', 40.2, 60], ['y4', 31.2, 60], ['y5', 28.4, 58.8], ['y6', 10.8, 58.4], ['y7', 6.4, 58.8], ['y8', 3.6, 61.6], ['y9', 1, 62.2], ['gateA', .4, 66], ['yard1', 53.4, 57.2], ['yard2', 48, 53.6], ['yard3', 48, 50.4], ['yard', 43, 47.6],
]) node(id, x, G, z, { hard: !!hard });
node('stepTop', 72.4, OF, 58.7, { hard: true }); node('office', 72.5, OF, 56.7, { hard: true }); node('aidTop', 74.8, OF, 64, { hard: true }); node('aid', 74.8, OF, 62.6, { hard: true });
node('pitFoot', -15.2, PIT, 19, { hard: true }); node('pitMid', -20, PIT, 12); node('steel2', 72.2, 4.6, -.8, { hard: true }); node('steel3', 72.2, 9.1, -.8, { hard: true });
chain('walk', 'gate', 'bend', 'corner', 'east', 'front', 'hoist'); chain('walk', 'hoist', 'hoistE', 'hoistM', 'hoistN', 'hoistW'); chain('', 'hoistW', 'sw', 'west', 'gap', 'haul', 'ramp', 'm1'); chain('', 'sw', 'rimS', 'rim', 'rimN', 'pitNE', 'pitN'); chain('', 'west', 'pitTop'); chain('', 'west', 'rimS'); chain('', 'rimN', 'bNW', 'bN2', 'bN', 'bNE', 'bE', 'crane');
chain('', 'corner', 'craneS', 'craneW', 'crane', 'mid', 'steel'); chain('', 'craneS', 'east'); chain('', 'corner', 'steelA', 'steelB', 'steelC', 'steel'); chain('', 'mid', 'towerS', 'towerE', 'tower'); chain('', 'mid', 'steelC'); chain('', 'steel', 'towerS');
chain('', 'corner', 'court', 'lifts', 'east2', 'mobile'); chain('', 'court', 'steelA'); chain('', 'court', 'back1', 'back2', 'back3', 'back4', 'back5', 'stepTop'); chain('', 'bend', 'step'); chain('office', 'step', 'stepTop', 'office');
chain('', 'gate', 'aidW', 'aidS', 'talks', 'talksE'); link('aidS', 'aidFoot', ''); chain('aid', 'aidFoot', 'aidTop', 'aid'); link('gate', 'crossE', ''); link('bend', 'crossE', ''); link('crossE', 'crossW', 'cross'); chain('', 'crossW', 'yE', 'y1', 'y2', 'y3', 'y4', 'y5', 'y6', 'y7', 'y8', 'y9', 'gateA'); link('crossW', 'gateB', ''); chain('', 'y1', 'yard1', 'yard2', 'yard3', 'yard');
link('pitTop', 'pitFoot', 'pit', 16); link('pitFoot', 'pitMid', ''); link('tower', 'steel2', 'tower', 14); link('steel2', 'steel3', 'tower', 14);
// inside: the ring corridor and the two stairs on every level
const NW = [7.35, 11.55], SE = [46.65, 24.45], lane = (l) => (l === 'l4' ? 12.15 : NW[1]); // on Level 4 the scissor lift stands in the north half of the corridor
for (const l of LV) {
  const y = LEVELS[l].y; for (const [id, x, z, hard] of [['nw', NW[0], lane(l)], ['n', 25.6, lane(l)], ['ne', SE[0], lane(l)], ['bd', SE[0], 15.3], ['se', ...SE], ['sd', 42.9, SE[1]], ['sw', NW[0], SE[1]], ['ad', NW[0], 15.3], ['A', 10, 15.4, 1], ['B', 44, 15.4, 1]]) node(l + id, x, y, z, { view: l, hard: !!hard, stair: hard ? 'stair ' + id : null });
  chain('hall', l + 'nw', l + 'n', l + 'ne', l + 'bd', l + 'se', l + 'sd', l + 'sw', l + 'ad', l + 'nw'); link(l + 'ad', l + 'A', 'hall'); link(l + 'bd', l + 'B', 'hall');
}
for (const [a, b] of [['b1', 'l1'], ['l1', 'l2'], ['l2', 'l3'], ['l3', 'l4'], ['l4', 'l5'], ['l5', 'l6']]) for (const s of 'AB') link(a + s, b + s, 'stair ' + s, 13);
chain('door', 'front', 'door', 'l1sd');
node('brIn', 25.6, L2, 9.4); node('brDoor', 25.4, L2, -1, { hard: true }); node('br1', 26.6, L2, -7.6); node('br2', 26.8, L2, -20.8); node('br3', 26.8, L2, -26.2, { hard: true }); node('ante', 27.1, L2, -29, { hard: true }); node('ward', 27.4, L2, -31.9);
chain('bridge', 'l2n', 'brIn', 'brDoor', 'br1', 'br2'); chain('hall', 'br2', 'br3'); chain('ward', 'br3', 'ante', 'ward');
// the lanes between the desks in the site office
const DESKS = [['oS', 74.2, 54.8], ['oSE', 81.5, 54.7], ['oX', 81.5, 51.9], ['oW', 74.5, 51.6], ['oD0', 73.6, 50.6], ['oD1', 73.35, 49], ['oD', 73.35, 47.2], ['oNW', 74.9, 49.5], ['oN', 79, 49.5], ['oM', 79, 51.8], ['oN2', 84.6, 49.5], ['oNE', 89.8, 49.6], ['oE', 85, 51.7], ['oE2', 87.6, 51.7], ['oEE', 93.1, 52], ['oSW', 93.1, 56.5]].map(([id, x, z]) => node(id, x, OF, z, { hard: true }));
chain('in', 'office', 'oS', 'oSE', 'oX', 'oE', 'oE2', 'oEE', 'oSW'); chain('in', 'oS', 'oW', 'oD0', 'oD1', 'oD'); chain('in', 'oW', 'oNW', 'oN', 'oN2', 'oNE'); chain('in', 'oX', 'oM', 'oN');
export const GRAPH = { nodes, edges };
// Steps with a rail beside them. Whoever is on them goes on up or down, nobody climbs over the rail
const STEPS = [[[70.4, 57.9, 74, 59.5], (y) => y > G + .06, 'step', 'stepTop', 'office'], [[74.2, 63.6, 77, 64.8], (y) => y > G + .06, 'aidFoot', 'aidTop', 'aid'], [[-16, 19.6, -14.5, 31.4], (y) => y > PIT + .15, 'pitTop', 'pitFoot', 'pit'], [[68.8, -5.4, 71.6, -1.2], (y) => y > G + .15 && y < 4.3, 'tower', 'steel2', 'tower']];
const onSteps = (p) => p.view === 'site' && STEPS.find(([r, on]) => inRect(r, p.x, p.z) && on(p.y));

// ---- getting from a point onto the graph -----------------------------------------
const SOLID = [PLAN.building, SITE.pit, SITE.roadIn, SITE.apron, SITE.roadOut, SITE.gcTrailer.rect, [70, 60, 89.5, 64], SITE.steelWing, [66.9, 59, 67.9, 63]];
const cuts = (r, a, b) => { let t0 = 0, t1 = 1; for (const [p, q, lo0, hi0] of [[a.x, b.x, r[0], r[2]], [a.z, b.z, r[1], r[3]]]) { const d = q - p, lo = lo0 - p, hi = hi0 - p; if (Math.abs(d) < 1e-6) { if (lo > 0 || hi < 0) return false; continue; } t0 = Math.max(t0, Math.min(lo / d, hi / d)); t1 = Math.min(t1, Math.max(lo / d, hi / d)); } return t0 < t1; };
const open = (a, b) => !SOLID.some((r) => !inRect(r, a.x, a.z, .1) && !inRect(r, b.x, b.z, .1) && cuts(r, a, b));
const inPit = (p) => inRect(SITE.pit, p.x, p.z) && p.y < -2, inOffice = (p) => inRect(SITE.gcTrailer.rect, p.x, p.z) && p.y > 0, inAid = (p) => inRect(AID, p.x, p.z) && p.y > 0, onSteel = (p) => inRect(SITE.steelWing, p.x, p.z, 3.2) && p.y > 3;
const stairOf = (p) => (inRect(PLAN.stairA, p.x, p.z, .25) ? 'A' : inRect(PLAN.stairB, p.x, p.z, .25) ? 'B' : null);
export const stairAt = (at) => { const s = viewAt(...at) !== 'site' && stairOf({ x: at[0], z: at[2] }); return s ? 'stair ' + s : null; };
const region = (p) => (p.view === 'site' ? (inPit(p) ? 'pit' : inOffice(p) ? 'office' : inAid(p) ? 'aid' : onSteel(p) ? (p.y > 7 ? 'steel3' : 'steel2') : 'site') : p.z < -.4 ? (p.z < -30.4 ? 'ward' : p.z < -27.2 ? 'ante' : 'bridge') : p.view);
function clear(sim, a, b) { // can you see from one to the other at waist height? Without the world loaded nobody knows, so no
  if (!sim?.physics) return false; if (a.view !== 'site' && sim.zones && !sim.zones.get(a.view)?.built) return false; const d = far(a, b); if (d < .6) return true; const u = { x: (b.x - a.x) / d, y: 0, z: (b.z - a.z) / d };
  for (const h of [.6, 1.3]) { const hit = sim.physics.ray({ x: a.x, y: Math.max(a.y, b.y) + h, z: a.z }, u, d, { groups: sim.physics.GROUPS.solidRay, excludeBody: sim.player?.body }); if (hit && hit.dist < d - .5) return false; } return true;
}
// Can somebody at `from` walk straight to `to`, on the same floor?
export const straightTo = (sim, from, to) => { const a = { x: from[0], y: from[1], z: from[2], view: viewAt(...from) }, b = { x: to[0], y: to[1], z: to[2], view: viewAt(...to) }; return Math.abs(a.y - b.y) < .8 && !onSteps(a) === !onSteps(b) && open(a, b) && clear(sim, a, b); };
const HALLS = [['x', NW[1], NW[0], SE[0], ['nw', 'n', 'ne']], ['x', SE[1], NW[0], SE[0], ['sw', 'sd', 'se']], ['z', NW[0], NW[1], SE[1], ['nw', 'ad', 'sw']], ['z', SE[0], NW[1], SE[1], ['ne', 'bd', 'se']]];
const GREEN = [[68.1, 38, 69.9, 70.9], [31.4, 38, 68.1, 39.7], [21.2, 38.7, 31.4, 40.2]]; // the painted walkway, see yard.js
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), OUTSIDE = nodes.filter((n) => n.view === 'site' && n.y < 0 && n.y > -1);
function join(p, make, add, sim) { // connects p to the graph with add(a, b, kind, metres)
  const up = onSteps(p); if (up) { for (const id of [up[2], up[3]]) { const n = ids.get(id); add(p, n, up[4], far(p, n) + Math.abs(p.y - n.y) * .5); } return; }
  const r = region(p), near = (list, kind = '', f = 1.15) => { for (const n of list) add(p, n, !kind && GREEN.some((g) => inRect(g, p.x, p.z, .9) && inRect(g, n.x, n.z)) ? 'walk' : kind, far(p, n) * f + Math.abs(p.y - n.y) * .5); };
  if (r === 'pit') return near([ids.get('pitFoot'), ids.get('pitMid')]); if (r === 'office') { const l = [ids.get('office'), ...DESKS].sort((a, b) => far(p, a) - far(p, b)), seen = l.slice(0, 7).filter((n) => clear(sim, p, n)); return near(seen.length ? seen.slice(0, 4) : l.slice(0, 2), 'in'); }
  if (r === 'aid' || r === 'steel2' || r === 'steel3' || r === 'ante' || r === 'ward') return near([ids.get(r)]);
  if (r === 'bridge') return near([ids.get('brDoor'), ids.get('br1'), ids.get('br2'), ids.get('br3')].filter((n) => far(p, n) < 14.5), 'hall');
  if (r === 'site') { const seen = OUTSIDE.filter((n) => open(p, n)).sort((a, b) => far(p, a) - far(p, b)).slice(0, 6); return near(seen.length ? seen : [...OUTSIDE].sort((a, b) => far(p, a) - far(p, b)).slice(0, 3)); }
  const s = stairOf(p), y = LEVELS[r].y; if (s && p.y - y > .5) { const i = LV.indexOf(r); add(p, ids.get(r + s), 'stair ' + s, (p.y - y) * 3); if (LV[i + 1]) add(p, ids.get(LV[i + 1] + s), 'stair ' + s, (y + 4.5 - p.y) * 3); return; }
  if (s) { add(p, ids.get(r + s), 'hall', far(p, ids.get(r + s))); add(p, ids.get(r + (s === 'A' ? 'ad' : 'bd')), 'hall', far(p, ids.get(r + (s === 'A' ? 'ad' : 'bd')))); return; } // out by its door
  if (r === 'l1' && inRect([37, 25, 49, 37], p.x, p.z)) for (const id of ['door', 'l1sd']) add(p, ids.get(id), 'door', far(p, ids.get(id)));
  if (r === 'l2' && p.z < 10.2 && p.x > 22 && p.x < 29.5) for (const id of ['brIn', 'brDoor']) if (clear(sim, p, ids.get(id))) add(p, ids.get(id), 'bridge', far(p, ids.get(id)));
  for (const [ax, c0, lo, hi, on] of HALLS) { const c = ax === 'x' && c0 === NW[1] ? lane(r) : c0, q = ax === 'x' ? make(clamp(p.x, lo, hi), y, c) : make(c, y, clamp(p.z, lo, hi)); q.view = r; q.hall = r + ax + c; add(p, q, 'hall', far(p, q) * (clear(sim, p, q) ? 1.3 : 2.4)); for (const k of on) add(q, ids.get(r + k), 'hall', far(q, ids.get(r + k))); }
}
function path(from, to, o) { // [{ n, kind }] from the first point to the last, or null
  let no = nodes.length; const extra = new Map(), pt = (x, y, z) => ({ i: no++, x, y, z, view: viewAt(x, y, z) }), add = (a, b, kind, m) => { for (const [p, q] of [[a, b], [b, a]]) (extra.get(p) || extra.set(p, []).get(p)).push({ n: q, kind, m }); };
  const a = pt(...from), b = pt(...to), halls = []; const make = (x, y, z) => { const q = pt(x, y, z); halls.push(q); return q; }; join(a, make, add, o.sim); const mine = halls.splice(0); join(b, make, add, o.sim); for (const p of mine) for (const q of halls) if (p.hall === q.hall) add(p, q, 'hall', far(p, q));
  const ra = region(a), rb = region(b), same = ra === rb, stairs = lv(a.view) !== lv(b.view);
  if (same && !onSteps(a) && !onSteps(b) && !(stairOf(a) && Math.abs(a.y - b.y) > 1.5) && (ra === 'site' ? open(a, b) && (far(a, b) < 9 || clear(o.sim, a, b)) : ra === 'pit' || ra === 'aid' || ra === 'ward' || ra === 'ante' || ra.startsWith('steel') || far(a, b) < 3 || clear(o.sim, a, b))) add(a, b, ra === 'site' || ra === 'pit' ? '' : ra === 'office' ? 'in' : 'hall', far(a, b));
  // A stair near the target beats one near you: the climb is the same, and the last stretch is the part you can get lost in.
  const lb = lv(b.view), w = (e, n) => e.m * (e.kind === 'walk' ? .9 : 1) * (stairs && e.kind === 'hall' && n.view === lb && lv(a.view) !== lb ? 1.7 : 1) + (e.kind === 'cross' ? 6 : 0) + (o.prefer && e.kind.startsWith('stair ') && e.kind !== o.prefer ? 40 : 0);
  const cost = new Map([[a, 0]]), prev = new Map(), done = new Set(); for (;;) {
    let u = null, best = Infinity; for (const [n, c] of cost) if (c < best && !done.has(n)) { best = c; u = n; } if (!u) return null; if (u === b) break; done.add(u);
    for (const list of [u.to, extra.get(u)]) if (list) for (const e of list) { const c = best + w(e, u); if (c < (cost.get(e.n) ?? Infinity)) { cost.set(e.n, c); prev.set(e.n, { from: u, e }); } }
  }
  const out = []; for (let n = b; n !== a;) { const p = prev.get(n); out.unshift({ n, kind: p.e.kind, m: p.e.m }); n = p.from; } return [{ n: a, kind: null, m: 0 }, ...out];
}
const lv = (id) => (id === 'site' ? 'l1' : id), num = (id) => LV.indexOf(lv(id));

// ---- words ------------------------------------------------------------------
const round = (d) => Math.max(1, Math.round(d)), cap = (s) => s[0].toUpperCase() + s.slice(1), LINE = { 'stair A': '2', 'stair B': '6' };
function straight(pts, e) { // drops the points that lie on a straight line; doors and stairs always stay
  if (pts.length < 3) return pts; const a = pts[0], b = pts[pts.length - 1], d = far(a, b); let k = 0, m = 0; for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], q = p.hard ? 99 : d < .1 ? far(a, p) : Math.abs((b.x - a.x) * (a.z - p.z) - (a.x - p.x) * (b.z - a.z)) / d; if (q > m) { m = q; k = i; } }
  return m < e ? [a, b] : [...straight(pts.slice(0, k + 1), e).slice(0, -1), ...straight(pts.slice(k), e)];
}
const heading = (pts) => { const out = []; let last = null; for (let i = 1; i < pts.length; i++) { if (far(pts[i], pts[i - 1]) < 5 && pts.length > 2) continue; const c = compass(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); if (c !== last) out.push(last = c); } return out.length ? (out.length > 3 ? [out[0], out[1], out[out.length - 1]] : out).join(', then ') : compass(pts[pts.length - 1].x - pts[0].x, pts[pts.length - 1].z - pts[0].z); };
export function route(from, to, o = {}) {
  const line = path(from, to, o) || [{ n: { x: from[0], y: from[1], z: from[2], view: viewAt(...from) }, kind: null, m: 0 }, { n: { x: to[0], y: to[1], z: to[2], view: viewAt(...to) }, kind: '', m: Math.hypot(to[0] - from[0], to[2] - from[2]) }];
  const legs = [], points = [[line[0].n.view, line[0].n.x, line[0].n.z]]; let metres = 0, cur = null, stair = null;
  for (let i = 1; i < line.length; i++) {
    const { n, kind, m } = line[i], p = line[i - 1].n; if (p.view !== n.view) points.push([n.view, p.x, p.z]); points.push([n.view, n.x, n.z]); if (kind.startsWith('stair ')) stair = kind; const len = kind.startsWith('stair ') || kind === 'pit' || kind === 'tower' ? m : far(p, n); metres += len;
    if (!cur || cur.kind !== kind) legs.push(cur = { kind, pts: [p], metres: 0 }); cur.pts.push(n); cur.metres += len;
  }
  // a couple of steps between two real legs is not an instruction of its own
  for (let i = legs.length - 1; i >= 0; i--) { const l = legs[i], next = legs[i + 1]; if (!/^(walk|hall|in|)$/.test(l.kind)) continue; if (next && l.metres < (next.kind.startsWith('stair') || next.kind === 'bridge' ? 2.5 : 5)) { next.pts = [...l.pts.slice(0, -1), ...next.pts]; next.metres += l.metres; legs.splice(i, 1); } else if (!next && l.metres < 1.5 && legs.length > 1) { const q = legs[i - 1]; q.pts.push(...l.pts.slice(1)); legs.splice(i, 1); } }
  const goal = line[line.length - 1].n; legs.forEach((l, i) => {
    const a = l.pts[0], z = l.pts[l.pts.length - 1], pts = straight(l.pts, l.kind === 'hall' ? 1 : 1.4), next = legs[i + 1], m = round(l.metres), dir = heading(pts), last = i === legs.length - 1, then = i ? 'Then ' : ''; l.at = [z.x, z.y, z.z]; l.view = z.view;
    const mark = l.kind.startsWith('stair ') || l.kind === 'tower' ? z : pts.slice(1).find((p, k, all) => k === all.length - 1 || Math.hypot(p.x - a.x, p.z - a.z) > (p.hard || all[k + 1].hard ? .8 : 1.7)); /* right up to the foot of the steps or the doorway */ l.mark = [mark.x, mark.y, mark.z];
    l.text = l.kind === 'walk' ? `Follow the marked walkway for ${m} m, ${dir}.` : l.kind === 'cross' ? 'Cross the truck road at the painted crossing. Stop first, and wait until the flagger waves you over.'
      : l.kind === 'door' ? (z.view === 'l1' ? 'In by the main entrance, south face near line 6.' : 'Out by the main entrance, south face near line 6.')
      : l.kind === 'office' ? (z.id === 'office' || inOffice(z) ? 'Up the steps on the south side and in at the front door.' : 'Out at the front door and down the steps.')
      : l.kind === 'aid' ? (inAid(z) ? 'Up the steps on the south side of the first aid trailer and in at the door.' : 'Out at the door and down the steps.')
      : l.kind === 'pit' ? `${z.y < -2 ? 'Down' : 'Up'} the timber stair in the south-east corner of the pit.` : l.kind === 'tower' ? `Stair tower 1, on the west side of the steel, ${z.y > a.y ? 'up' : 'down'} to ${z.y > 7 ? 'the third floor of the wing' : z.y > 3 ? 'the second floor of the wing' : 'the ground'}.`
      : l.kind === 'bridge' ? (z.z < a.z ? 'North through the plywood door and out on the link bridge.' : 'Back along the link bridge and in through the plywood door.') : l.kind === 'ward' ? (z.z < a.z ? 'Open door 1 at the north end, shut it behind you, then open door 2. Behind it is the hospital corridor.' : 'Back through door 2 and door 1 onto the bridge. One at a time.')
      : l.kind.startsWith('stair ') ? (() => { const up = z.y > a.y, n = Math.abs(num(z.view) - num(l.pts.find((p) => p.stair)?.view || a.view)), name = LEVELS[z.view].name, on = stairOf(a) && Math.abs(a.y - LEVELS[a.view].y) > .5; return on ? `Stay on ${l.kind}, ${up ? 'up' : 'down'} to ${name}.` : `${cap(l.kind)}, by line ${LINE[l.kind]}, ${up ? 'up' : 'down'} ${n} level${n > 1 ? 's' : ''} to ${name}.`; })()
      : next?.kind.startsWith('stair ') ? `${then}${m} m ${dir} to ${next.kind}, by line ${LINE[next.kind]}.` : next?.kind === 'door' ? `${then}${m} m ${dir} to the main entrance.` : `${then}${m} m ${dir}${l.kind === 'hall' && m > 12 && !last ? ' along the corridor' : ''}.`;
  });
  if (metres < 1.2 && legs.length < 2) legs.length = 0; const out = legs.map(({ kind, text, at, mark, view, metres: q }) => ({ kind, text, at, mark, view, metres: q }));
  return { steps: out.map((l) => l.text), points, metres, legs: out, stair, goal: [goal.x, goal.y, goal.z] };
}
