// The way on foot, for the HUD: when a wall, a floor or a fence is between you and the target, the marker stands at the next door, stair or corner instead.
//   const guide = createGuide(sim);   guide(slot, target, dt) -> null while you can walk straight at it, or { x, y, z, label, metres }
// slot: any key, one per marker. Answers are kept for most of a second, so this costs a handful of rays a second and nothing per frame.
// Which stair, door, crossing and footpath comes from sim.map.route, so the arrow and the line on the site map say the same. What is added here is the detail
// you need with the building in front of you: the real way out of a room (found with rays), corners cut the way a person cuts them, and the lanes of a stair.
import { LEVELS, PLAN, SITE, GRADE, inRect } from '../config.js';

const IDS = Object.keys(LEVELS), H = 1.2, hyp = Math.hypot;
const [W, N, E, S] = [(PLAN.corridorW[0] + PLAN.corridorW[2]) / 2, (PLAN.corridorN[1] + PLAN.corridorN[3]) / 2, (PLAN.corridorE[0] + PLAN.corridorE[2]) / 2, (PLAN.corridorS[1] + PLAN.corridorS[3]) / 2];
const RING = [[W, N], [E, N], [E, S], [W, S]], LEG = [E - W, S - N, E - W, S - N], SUM = 2 * (LEG[0] + LEG[1]), DOORZ = 15.4;
// up: the lane that starts going up from a floor, down: the lane that comes back to it
const STAIRS = [{ name: 'Stair A', r: PLAN.stairA, out: W + .6, up: PLAN.stairA[0] + .8, down: PLAN.stairA[2] - .8 }, { name: 'Stair B', r: PLAN.stairB, out: E - .6, up: PLAN.stairB[2] - .8, down: PLAN.stairB[0] + .8 }];
// What to call the end of a stretch, by the kind of the stretch that follows it
const NAME = { door: 'Main entrance', office: 'Site office door', aid: 'First aid door', pit: 'Pit stair', tower: 'Stair tower 1', bridge: 'Link bridge', ward: 'Hospital doors', cross: 'Painted crossing' };
// The decks in front of the two trailer doors: rails on two sides, so on the deck there is only the door and the steps
const DECKS = [{ r: [71.1, 57.9, 74, 59.7], hut: SITE.gcTrailer.rect, foot: [69.8, 58.8], door: [72.4, 56.7], name: NAME.office }, { r: [74.2, 63.4, 76.2, 64.85], hut: [73.4, 60.3, 79.4, 63.5], foot: [77.6, 64.2], door: [74.9, 62.2], name: NAME.aid }];
const TOWER = [69.7, -1.2], no = (id) => (id === 'site' ? 1 : IDS.indexOf(id)), yOf = (id) => (id === 'site' ? GRADE : LEVELS[id].y), hall = (z) => z > -.5; // the link bridge is on Level 2, north of the wall
// ---- the ring: a distance along it, and back
const onRing = (s) => { s = ((s % SUM) + SUM) % SUM; for (let i = 0; ; i++) { if (s <= LEG[i] || i === 3) { const a = RING[i], b = RING[(i + 1) % 4], k = s / LEG[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; } s -= LEG[i]; } };
function toRing(x, z) { let best = 0, bd = 1e9, s = 0; for (let i = 0; i < 4; i++) { const a = RING[i], b = RING[(i + 1) % 4], k = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / LEG[i] ** 2)), d = hyp(x - a[0] - (b[0] - a[0]) * k, z - a[1] - (b[1] - a[1]) * k); if (d < bd) { bd = d; best = s + k * LEG[i]; } s += LEG[i]; } return best; }
function along(s1, s2) { // ring points from s1 to s2, the short way round
  let d = ((s2 - s1) % SUM + SUM) % SUM; const back = d > SUM / 2; if (back) d = SUM - d; const out = [onRing(s1)], marks = []; let c = 0; for (const l of LEG) { const k = ((back ? s1 - c : c - s1) % SUM + SUM) % SUM; if (k > .1 && k < d - .1) marks.push([k, c]); c += l; } marks.sort((a, b) => a[0] - b[0]); for (const [, m] of marks) out.push(onRing(m)); out.push(onRing(s2)); return out;
}
const length = (p, list) => { let m = 0, a = p; for (const b of list) { m += hyp(b[0] - a[0], b[1] - a[1]); a = b; } return m; };
const foot = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return [a[0] + dx * k, a[1] + dz * k]; }; // nearest point of a stretch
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

  function plan(P, T) {
    const p = [P.x, P.z], t = [T.x, T.z], flat = hyp(t[0] - p[0], t[1] - p[1]), names = new Set([...String(sim.objective?.hint || '').matchAll(/\bstair ([AB])\b/gi)].map((m) => 'stair ' + m[1].toUpperCase()));
    const r = sim.map?.route?.([P.x, P.y + .05, P.z], [T.x, T.y, T.z], { prefer: names.size === 1 ? [...names][0] : null }); if (!r?.points || r.points.length < 2) return null; const a = r.points[0][0], b = r.points[r.points.length - 1][0];
    // ---- on a stair
    const st = a !== 'site' && STAIRS.find((k) => inRect(k.r, p[0], p[1], -.1)), goalY = b === 'site' ? 0 : LEVELS[b].y;
    if (st) {
      const dy = goalY - P.y, k = Math.floor((P.y + 4.8) / 4.5), ly = -4.5 + 4.5 * k, f = P.y - ly, rest = Math.abs(dy) * 2.7 + 2 + hyp(t[0] - st.out, t[1] - DOORZ); if (inRect(st.r, t[0], t[1], -.1) && Math.abs(T.y - P.y) < 3) return null;
      const flat0 = f < .3, half = f > 1.95 && f < 2.6 && p[1] > 19.3, climbing = Math.abs(p[0] - st.up) < Math.abs(p[0] - st.down); // flat0 = level with a floor, half = on the landing between the flights
      const out = b === 'site' ? 'Level 1' : LEVELS[b].name, lane = (x, z, y, label) => (flat0 && (p[1] > 16.3 && Math.abs(p[0] - x) > .4) ? say([p[0], 15.3], ly, label, rest) : (flat0 || half) && Math.abs(p[0] - x) > .4 ? say([x, half ? 20.6 : 15.3], P.y, label, rest) : say([x, z], y, label, rest)); // round the handrail first, then along the flight
      if (Math.abs(dy) < .5) return say(p[1] > 16.2 ? [p[0], 15.3] : [st.out, DOORZ], goalY, 'Out at ' + out, rest); const label = `${dy > 0 ? 'Up' : 'Down'} to ${out}`;
      if (dy > 0) return !half && f < 2.6 && (flat0 || climbing) ? lane(st.up, 20.6, ly + 2.25, label) : lane(st.down, 15.3, ly + 4.5, label);
      return flat0 ? lane(st.down, 20.6, ly - 2.25, label) : !half && !climbing ? lane(st.down, 20.6, ly + 2.25, label) : lane(st.up, 15.3, ly, label);
    }
    const legs = r.legs, on = (k) => legs[k]?.kind || ''; if (!legs.length || (legs.length === 1 && !on(0) && r.points.length < 3)) return null;
    // ---- outside, and through the doors of the trailers and the building: from point to point
    const upTo = legs.findIndex((l) => l.view !== a), up = P.y > GRADE + .3, name = (k) => (/^(office|aid)$/.test(on(k)) && legs[k].at[1] < GRADE + .3 ? (up ? 'Way out' : null) : NAME[on(k)]), named = (k) => name(k) || name(k + 1) || null; // going out of a trailer its door is the way out
    if (a === 'site') {
      const deck = P.y > GRADE + .25 && P.y < 2 && DECKS.find((k) => inRect(k.r, p[0], p[1])); if (deck) return inRect(deck.hut, t[0], t[1]) ? say(deck.door, P.y, deck.name, r.metres) : say(deck.foot, GRADE, 'Way out', r.metres);
      const list = r.points.filter((q, i, all) => !i || hyp(q[1] - all[i - 1][1], q[2] - all[i - 1][2]) > .1), stop = list.findIndex((q) => q[0] !== 'site'), way = (stop < 0 ? list : list.slice(0, stop + 1)).map((q) => [q[1], q[2]]); let i = 1;
      for (let k = way.length - 1; k > 1; k--) { const q = foot(p, way[k - 1], way[k]); if (hyp(q[0] - p[0], q[1] - p[1]) < 2.4 && !walled(p[0], p[1], q[0], q[1], P.y)) { i = k; break; } } // already on that stretch, or beside it
      while (i < way.length - 1 && hyp(way[i][0] - p[0], way[i][1] - p[1]) < 1.1) i++; if (i === way.length - 1 && stop < 0) return null; const q = way[i];
      if (P.y > 3) return inRect(SITE.steelWing, p[0], p[1], 3.2) && T.y < P.y - 3 && hyp(q[0] - p[0], q[1] - p[1]) > 3 ? say(q, P.y, 'Stair tower 1, down', r.metres) : null; if (T.y > 3 && hyp(TOWER[0] - p[0], TOWER[1] - p[1]) < 3.5) return null; // up on something, or about to climb
      let label = up ? name(0) : null; legs.forEach((l, k) => { if (!label && hyp(l.at[0] - q[0], l.at[2] - q[1]) < 2.6) label = named(k); });
      return say(q, inRect(SITE.pit, ...q, -.5) ? SITE.pitDepth : DECKS.some((k) => inRect(k.hut, ...q, .1) || inRect(k.r, ...q)) ? SITE.gcTrailer.floor : GRADE, label || name(0) || null, r.metres);
    }
    // ---- inside
    const floor = yOf(a), north = r.points.filter((q) => q[0] === a && !hall(q[2])).map((q) => [q[1], q[2]]); // points on the link bridge
    if (!hall(p[1])) { const list = [...north.slice(1), ...(hall(t[1]) || a !== b ? [[25.4, .8], [25.6, 9.4]] : [])]; if (!list.length) return null; const i = lead(p, list, floor); return i >= list.length - 1 && a === b && !hall(t[1]) ? null : say(list[i], floor, hall(t[1]) || a !== b ? 'Back to Level 2' : NAME[on(0)] || null, r.metres); }
    if (upTo >= 0 && /^stair/.test(on(upTo))) {
      const k = STAIRS.find((q) => 'stair ' + q.name.slice(-1) === on(upTo)) || STAIRS[1], n = no(legs[upTo].view) - no(a), label = `${k.name}, ${n > 0 ? 'up' : 'down'} ${Math.abs(n)}`; if (hyp(p[0] - k.out, p[1] - DOORZ) < 1.5) return say([(k.r[0] + k.r[2]) / 2, DOORZ], floor, label, r.metres);
      const list = inside(p, a, [k.out, DOORZ]), i = lead(p, list, floor); return say(list[i], floor, i >= list.length - 2 ? label : null, r.metres);
    }
    if (b === 'site') { const d = r.points.find((q) => q[0] === 'site'), out = [d[1], d[2]], list = [...inside(p, a, [out[0], S]), [out[0], 34.6], [out[0], 38.6]], i = p[1] > S + 1 && Math.abs(p[0] - out[0]) < 1.6 ? list.length - 1 : lead(p, list, floor); return say(list[i], 0, i >= list.length - 3 ? 'Main entrance, out' : null, r.metres); }
    if (!hall(t[1])) { const list = [...inside(p, a, [25.6, 9.4]), [25.4, .8], ...north], i = lead(p, list, floor); return i >= list.length - 1 ? null : say(list[i], floor, i >= list.length - north.length - 3 ? 'Link bridge' : null, r.metres); }
    if (flat < 1.5 || !walled(p[0], p[1], t[0], t[1], floor)) return null; const list = inside(p, a, t), i = lead(p, list, floor); return i >= list.length - 1 ? null : say(list[i], floor, null, length(p, list.slice(i)));
  }
  return function guide(slot, at, dt) {
    let s = slots.get(slot); if (!s) slots.set(slot, s = { t: 0, res: null, fails: 0, x: 1e9, y: 0, z: 0, px: 1e9, py: 0, pz: 0 }); const p = sim.player.pos; s.t -= dt;
    if (s.t > 0 && Math.abs(at.x - s.x) + Math.abs(at.y - s.y) + Math.abs(at.z - s.z) < 2 && Math.abs(p.x - s.px) + Math.abs(p.y - s.py) + Math.abs(p.z - s.pz) < 3) return s.res; // look again when the target moved or you were taken somewhere
    s.t = .6; s.x = at.x; s.y = at.y; s.z = at.z; s.px = p.x; s.py = p.y; s.pz = p.z; if (s.fails > 3) return (s.res = null); try { s.res = plan(p, at); } catch (e) { s.res = null; if (!s.fails++) sim.fault('guide', e); } return s.res;
  };
}
