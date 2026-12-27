// The way on foot, for the HUD: when a wall, a floor or a fence is between you and the target, the marker stands at the next door, stair or corner instead.
//   const guide = createGuide(sim);   guide(slot, target, dt) -> null while you can walk straight at it, or { x, y, z, label, metres }
// slot: any key, one per marker. Answers are kept for most of a second, so this costs a handful of rays a second and nothing per frame.
// Indoors every floor has the same ring corridor with the two stairs on it (docs/ARCHITECTURE.md section 2). Outdoors the footpaths come from sim.map.route.
import { LEVELS, PLAN, SITE, GRADE, inRect } from '../config.js';

const IDS = Object.keys(LEVELS), H = 1.2, hyp = Math.hypot;
const [W, N, E, S] = [(PLAN.corridorW[0] + PLAN.corridorW[2]) / 2, (PLAN.corridorN[1] + PLAN.corridorN[3]) / 2, (PLAN.corridorE[0] + PLAN.corridorE[2]) / 2, (PLAN.corridorS[1] + PLAN.corridorS[3]) / 2];
const RING = [[W, N], [E, N], [E, S], [W, S]], LEG = [E - W, S - N, E - W, S - N], SUM = 2 * (LEG[0] + LEG[1]), DOORZ = 15.4;
// up: the lane that starts going up from a floor, down: the lane that comes back to it
const STAIRS = [{ name: 'Stair A', r: PLAN.stairA, out: W + .6, up: PLAN.stairA[0] + .8, down: PLAN.stairA[2] - .8 }, { name: 'Stair B', r: PLAN.stairB, out: E - .6, up: PLAN.stairB[2] - .8, down: PLAN.stairB[0] + .8 }];
const ENTRY = [[42.9, 38.8], [42.9, 34.6], [42.9, S]], GATE = [[SITE.pedGate.x + .05, SITE.pedGate.z + 1.3], [SITE.pedGate.x + .05, SITE.pedGate.z - 1.3]];
const HUTS = [ // site trailers you can walk into: how to get to the door, over the steps, and in
  { rect: SITE.gcTrailer.rect, floor: SITE.gcTrailer.floor, name: 'Site office door', way: [[69.5, 58.8], [72.4, 58.8], [72.4, 56.7]] },
  { rect: [73.4, 60.3, 79.4, 63.5], floor: SITE.gcTrailer.floor, name: 'First aid door', way: [[77.4, 64.15], [74.9, 64.1], [74.9, 62.2]] },
];
const BRIDGE = [SITE.linkBridge.x[0], SITE.linkBridge.z[0], SITE.linkBridge.x[1], SITE.linkBridge.z[1]], ROADS = [SITE.apron, SITE.roadIn, SITE.roadOut];

export function levelAt(x, y, z) { // a level id, or 'site'
  if (inRect(BRIDGE, x, z) && Math.abs(y - SITE.linkBridge.y) < 3) return 'l2';
  if (!inRect(PLAN.building, x, z, .4)) return 'site'; let best = IDS[0]; for (const id of IDS) if (y > LEVELS[id].y - .35) best = id; return best;
}
const no = (id) => (id === 'site' ? 1 : IDS.indexOf(id)), yOf = (id) => (id === 'site' ? GRADE : LEVELS[id].y);
// ---- the ring: a distance along it, and back
const onRing = (s) => { s = ((s % SUM) + SUM) % SUM; for (let i = 0; ; i++) { if (s <= LEG[i] || i === 3) { const a = RING[i], b = RING[(i + 1) % 4], k = s / LEG[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; } s -= LEG[i]; } };
function toRing(x, z) { let best = 0, bd = 1e9, s = 0; for (let i = 0; i < 4; i++) { const a = RING[i], b = RING[(i + 1) % 4], k = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / LEG[i] ** 2)), d = hyp(x - a[0] - (b[0] - a[0]) * k, z - a[1] - (b[1] - a[1]) * k); if (d < bd) { bd = d; best = s + k * LEG[i]; } s += LEG[i]; } return best; }
function along(s1, s2) { // ring points from s1 to s2, the short way round
  let d = ((s2 - s1) % SUM + SUM) % SUM; const back = d > SUM / 2; if (back) d = SUM - d; const out = [onRing(s1)], marks = []; let c = 0; for (const l of LEG) { const k = ((back ? s1 - c : c - s1) % SUM + SUM) % SUM; if (k > .1 && k < d - .1) marks.push([k, c]); c += l; } marks.sort((a, b) => a[0] - b[0]); for (const [, m] of marks) out.push(onRing(m)); out.push(onRing(s2)); return out;
}
const length = (p, list) => { let m = 0, a = p; for (const b of list) { m += hyp(b[0] - a[0], b[1] - a[1]); a = b; } return m; };
const near = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return hyp(p[0] - a[0] - dx * k, p[1] - a[1] - dz * k); };
// Which point of a fixed little path comes next for somebody standing at p
const nextOf = (p, list, reach = .9) => { for (let i = list.length - 2; i >= 0; i--) if (near(p, list[i], list[i + 1]) < reach && hyp(p[0] - list[i + 1][0], p[1] - list[i + 1][1]) > .8) return i + 1; return hyp(p[0] - list[list.length - 1][0], p[1] - list[list.length - 1][1]) < .8 ? -1 : 0; };

export function createGuide(sim) {
  const ph = sim.physics, from = { x: 0, y: 0, z: 0 }, dir = { x: 0, y: 0, z: 0 }, slots = new Map(), links = new Map();
  // Is there a wall between two points of the same floor? Columns, posts, stacks and other things you simply walk around do not count.
  function walled(x0, z0, x1, z1, floor) {
    const len = hyp(x1 - x0, z1 - z0); if (len < .3) return false; dir.x = (x1 - x0) / len; dir.z = (z1 - z0) / len; from.y = floor + H; let at = 0;
    for (let i = 0; i < 7; i++) {
      from.x = x0 + dir.x * at; from.z = z0 + dir.z * at; const hit = ph.ray(from, dir, len - at - .22, { groups: ph.GROUPS.solidRay }); if (!hit) return false; const c = hit.collider, e = c.halfExtents?.(), y = c.translation().y;
      if (!e) return hit.dist > .01; const wide = Math.max(e.x, e.z), thin = Math.min(e.x, e.z), gone = len - at - hit.dist; // a wall is tall, wide and thin; the thing the target sits in is none of these
      if (e.y > .7 && wide > .5 && y + e.y > floor + 1.7 && (thin < .23 || gone > 1.3)) return true; at += hit.dist + Math.max(.3, thin * 2); if (at > len - .3) return false;
    } return false;
  }
  // Where a place opens on to the corridor: the nearest point of the ring that can be seen from it
  function link(x, z, level) {
    const s0 = toRing(x, z), floor = yOf(level), q0 = onRing(s0); if (hyp(q0[0] - x, q0[1] - z) < 1.7) return s0; const key = `${level}|${Math.round(x)}|${Math.round(z)}|${!!sim.zones.get(level)?.built}`, was = links.get(key); if (was && sim.elapsed - was.t < 6) return was.s;
    let best = s0, bd = 1e9; for (let i = 0; i < 25; i++) { const s = s0 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 1.1, q = onRing(s), d = hyp(q[0] - x, q[1] - z); if (d < bd && !walled(x, z, q[0], q[1], floor)) { bd = d; best = s; } } if (links.size > 60) links.clear(); links.set(key, { s: best, t: sim.elapsed }); return best;
  }
  const inside = (p, level, q) => [...along(link(p[0], p[1], level), link(q[0], q[1], level)), q];
  // The farthest point of a path that can be seen from here, so corners are cut the way a person cuts them
  function lead(p, list, floor) { let i = list.length - 1; for (; i > 0; i--) if (!walled(p[0], p[1], list[i][0], list[i][1], floor)) break; while (i < list.length - 1 && hyp(list[i][0] - p[0], list[i][1] - p[1]) < 1.3) i++; return i; }
  const say = (q, y, label, metres) => ({ x: q[0], y, z: q[1], label, metres });

  function outdoors(p, y, q, label) { // along the footpaths; null = straight there
    let list = null; if (p[1] > SITE.bounds[3] + .5 !== q[1] > SITE.bounds[3] + .5) { const way = p[1] > SITE.bounds[3] ? GATE : [...GATE].reverse(), i = nextOf(p, way); if (i >= 0) return say(way[i], GRADE, 'Pedestrian gate', length(p, way.slice(i).concat([q]))); }
    let r = null; try { r = sim.map?.route?.([p[0], y, p[1]], [q[0], GRADE, q[1]]); } catch { r = null; } if (r) list = r.points.map((k) => [k[1], k[2], k[0]]).filter((k) => hyp(k[0] - p[0], k[1] - p[1]) > 2.2);
    const crosses = ROADS.some((k) => cut(k, p, q)); if (!list?.length || (list.length === 1 && !crosses)) return label ? say(q, GRADE, label, hyp(q[0] - p[0], q[1] - p[1])) : null;
    const last = hyp(list[0][0] - q[0], list[0][1] - q[1]) < .5; return last && !label ? null : say(list[0], inRect(SITE.pit, list[0][0], list[0][1]) ? SITE.pitDepth : GRADE, last ? label : null, r.metres);
  }
  function plan(P, T) {
    const p = [P.x, P.z], t = [T.x, T.z], a = levelAt(P.x, P.y + .1, P.z), b = levelAt(T.x, T.y, T.z), flat = hyp(t[0] - p[0], t[1] - p[1]);
    // ---- on a stair
    const st = STAIRS.find((k) => inRect(k.r, p[0], p[1], -.1)), goalY = b === 'site' ? 0 : LEVELS[b].y;
    if (st && a !== 'site') {
      const dy = goalY - P.y, k = Math.floor((P.y + 4.8) / 4.5), ly = -4.5 + 4.5 * k, f = P.y - ly, rest = Math.abs(dy) * 2.7 + 2 + hyp(t[0] - st.out, t[1] - DOORZ); if (inRect(st.r, t[0], t[1], -.1) && Math.abs(T.y - P.y) < 3) return null;
      if (Math.abs(dy) < .5) return say([st.out, DOORZ], goalY, b === 'site' ? 'Out at Level 1' : 'Out at ' + LEVELS[b].name, rest); const label = `${dy > 0 ? 'Up' : 'Down'} to ${b === 'site' ? 'Level 1' : LEVELS[b].name}`, half = f > 1.9 && f < 2.6 && p[1] > 19.4, climbing = Math.abs(p[0] - st.up) < Math.abs(p[0] - st.down); // half = on the landing between the flights
      if (dy > 0) return f < 1.9 || (f < 2.6 && !half && climbing) ? say([st.up, 20.5], ly + 2.25, label, rest) : say([st.down, 15.3], ly + 4.5, label, rest);
      return f < .3 ? say([st.down, 20.5], ly - 2.25, label, rest) : f > 2.6 || (!half && !climbing) ? say([st.down, 20.5], ly + 2.25, label, rest) : say([st.up, 15.3], ly, label, rest);
    }
    // ---- trailers
    const hp = a === 'site' && HUTS.find((k) => inRect(k.rect, p[0], p[1])), ht = b === 'site' && T.y < GRADE + 3 && HUTS.find((k) => inRect(k.rect, t[0], t[1], .05));
    if (hp && hp !== ht) { const way = [...hp.way].reverse(); return say(way[0], hp.floor, 'Way out', length(p, way) + hyp(t[0] - way[2][0], t[1] - way[2][1])); } if (hp && hp === ht) return null;
    if (a === 'site') {
      if (P.y > 3 || (b === 'site' && T.y > GRADE + 3.2)) return null; // up on something, or the target is
      if (!inRect(SITE.pit, p[0], p[1])) for (const k of HUTS) { const i = nextOf(p, k.way); if (k === ht && i >= 0 && near(p, k.way[0], k.way[1]) < 1) return say(k.way[i], i ? k.floor : GRADE, k.name, length(p, k.way.slice(i).concat([t]))); if (k !== ht && i > 0 && P.y > GRADE + .3) return say(k.way[0], GRADE, 'Way out', length(p, [k.way[0], t])); }
      if (ht) return outdoors(p, P.y, ht.way[0], ht.name); if (b === 'site') return flat < 3 ? null : outdoors(p, P.y, t);
      const i = nextOf(p, ENTRY); return i > 0 && P.y > -1 ? say(ENTRY[i], 0, 'Main entrance', length(p, [ENTRY[i], t])) : outdoors(p, P.y, ENTRY[0], 'Main entrance');
    }
    // ---- inside
    const floor = yOf(a);
    if (no(a) !== no(b)) {
      const end = b === 'site' ? ENTRY[2] : t; let pick = null; for (const k of STAIRS) { const list = inside(p, a, [k.out, DOORZ]), m = length(p, list) + length([k.out, DOORZ], along(toRing(k.out, DOORZ), toRing(...end))); if (!pick || m < pick.m) pick = { k, list, m }; }
      const { k, list } = pick, d = no(b) - no(a), label = `${k.name}, ${d > 0 ? 'up' : 'down'} ${Math.abs(d)}`, m = pick.m + Math.abs(d) * 12; if (hyp(p[0] - k.out, p[1] - DOORZ) < 1.5) return say([(k.r[0] + k.r[2]) / 2, DOORZ], floor, label, m); const i = lead(p, list, floor); return say(list[i], floor, i >= list.length - 2 ? label : null, m);
    }
    if (b === 'site') { const list = [...inside(p, a, ENTRY[2]), ENTRY[1], ENTRY[0]], here = nextOf(p, [ENTRY[2], ENTRY[1], ENTRY[0]], 1.4), i = here > 0 ? list.length - 3 + here : lead(p, list, 0); return say(list[i], 0, i >= list.length - 3 ? 'Main entrance, out' : null, length(p, list.slice(i).concat([t]))); }
    if (flat < 1.5 || !walled(p[0], p[1], t[0], t[1], floor)) return null; const list = inside(p, a, t), i = lead(p, list, floor); return i >= list.length - 1 ? null : say(list[i], floor, null, length(p, list.slice(i)));
  }
  return function guide(slot, target, dt) {
    let s = slots.get(slot); if (!s) slots.set(slot, s = { t: 0, res: null, x: 1e9, y: 0, z: 0, fails: 0 }); s.t -= dt; if (s.t > 0 && Math.abs(target.x - s.x) + Math.abs(target.y - s.y) + Math.abs(target.z - s.z) < 2) return s.res;
    s.t = .6; s.x = target.x; s.y = target.y; s.z = target.z; if (s.fails > 3) return (s.res = null); try { s.res = plan(sim.player.pos, target); } catch (e) { s.res = null; if (!s.fails++) sim.fault('guide', e); } return s.res;
  };
}
// Does the straight line from a to b go over this piece of road, with neither end standing on it?
function cut(r, a, b) { if (inRect(r, a[0], a[1]) || inRect(r, b[0], b[1])) return false; let t0 = 0, t1 = 1; for (const k of [0, 1]) { const d = b[k] - a[k], lo = r[k] - a[k], hi = r[k + 2] - a[k]; if (Math.abs(d) < 1e-6) { if (lo > 0 || hi < 0) return false; continue; } const u = lo / d, v = hi / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t0 < t1; }
