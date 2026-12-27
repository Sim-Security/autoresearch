// Where to stand. Floors are built by other modules and get cluttered, so no coordinate is trusted: every spot is looked for in the loaded world.
//   safeSpot(sim, at, yawDeg, { reach, roads }) -> { at:[x,y,z], yaw } | null    clear floor next to a point. The point may be a sign on the wall: the floor under it counts.
//   aimOf(sim, t) -> { kind:'person'|'thing'|'machine'|'goal'|'look'|'place', item, point, feet, r }    what a target is about, whoever asked for it
//   arrive(sim, t) -> { at, yaw, pitch, aim, ok } | null    free on your feet, facing it, near enough that its button is the one on offer. ok: that was all checked
import { LEVELS, SITE, GRADE, inRect } from '../config.js';
import { viewAt, isInside, onBridge, GRAPH } from './map_ways.js';

const RAD = 180 / Math.PI, ROADS = [SITE.roadIn, SITE.apron, SITE.roadOut], HALL = [7.35, 11.55, 46.65, 24.45], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DOWN = { x: 0, y: -1, z: 0 }, UPRIGHT = { x: 0, y: 0, z: 0, w: 1 }, EYE = 1.66;
export const xyz = (v) => { const a = v ? (Array.isArray(v) ? v : [v.x, v.y, v.z]) : null; return a && a.every(Number.isFinite) ? a : null; };
const covered = (x, y, z) => isInside(x, z) || onBridge(x, y, z), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

function probe(sim) { // questions about the solid world
  const { physics: ph } = sim, { RAPIER, world, GROUPS } = ph, not = sim.player.body, shapes = {}; const cap = (r) => (shapes[r] ||= new RAPIER.Capsule(.84 - r, r));
  const ray = (a, u, d, o) => ph.ray({ x: a[0], y: a[1], z: a[2] }, u, d, { groups: GROUPS.solidRay, excludeBody: not, ...o });
  const floorAt = (x, z, base, slack = .4) => { const h = ray([x, base + 1.05, z], DOWN, 1.05 + slack + .05); return h && h.dist > .02 && h.normal.y > .85 && Math.abs(h.point.y - base) <= slack ? h.point.y : null; };
  const room = (x, f, z, r = .34) => !world.intersectionWithShape({ x, y: f + .92, z }, UPRIGHT, cap(r), RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, GROUPS.player, undefined, not);
  const level = (x, f, z) => [[.4, 0], [-.4, 0], [0, .4], [0, -.4]].every(([a, b]) => { const g = floorAt(x + a, z + b, f); return g != null && Math.abs(g - f) <= .2; });
  const people = (x, f, z, gap = .9) => sim.npc.list.some((n) => { const p = n.person?.pos || n.pos; return p && !n.hidden && Math.abs(p.y - f) < 1.5 && Math.hypot(p.x - x, p.z - z) < gap; });
  const between = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (d < .05) return null; const h = ray(a, { x: (b[0] - a[0]) / d, y: (b[1] - a[1]) / d, z: (b[2] - a[2]) / d }, d); return h && h.dist < d - .07 ? d - h.dist : null; }; // how far short of b something solid stops you
  const drop = (x, y, z) => { const h = ray([x, y, z], DOWN, 12); return h ? h.dist - .7 : 12; };
  const ledge = (x, f, z) => { for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4, u = { x: Math.sin(t), y: 0, z: Math.cos(t) }; if (drop(x + u.x * 1.05, f + .7, z + u.z * 1.05) >= 2.4 && ![.5, .95, 1.1].some((h) => ray([x, f + h, z], u, 1.05))) return true; } return false; }; // an open edge within a step
  // Can you walk away from here, or is it a cage, a trench without a ladder or the back of a desk? You have to be able to reach a corridor or one of the footpaths in map_ways.js.
  const G = .45, good = new Set(), poor = new Set(), key = (i, j, y) => i + ',' + j + ',' + Math.round(y / 1.2);
  const roomy = (x, f, z) => {
    const v = viewAt(x, f, z), indoors = v !== 'site' && !onBridge(x, f, z), marks = GRAPH.nodes.filter((n) => n.view === v && Math.abs(n.y - f) < 1.3 && Math.hypot(n.x - x, n.z - z) < 60).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, 5);
    const way = (px, pz) => { let d = 99; for (const m of marks) d = Math.min(d, Math.hypot(px - m.x, pz - m.z)); if (indoors) { const cx = clamp(px, HALL[0], HALL[2]), cz = clamp(pz, HALL[1], HALL[3]); d = Math.min(d, Math.hypot(px - HALL[0], pz - cz), Math.hypot(px - HALL[2], pz - cz), Math.hypot(px - cx, pz - HALL[1]), Math.hypot(px - cx, pz - HALL[3])); } return d; };
    const i0 = Math.round(x / G), j0 = Math.round(z / G), open = [[i0, j0, f, way(x, z)]], seen = new Set([key(i0, j0, f)]); let n = 0, yes = false;
    while (open.length) { let m = 0; for (let k = 1; k < open.length; k++) if (open[k][3] < open[m][3]) m = k; const [i, j, y, d] = open.splice(m, 1)[0], k0 = key(i, j, y); if (d < 1 || good.has(k0)) { yes = true; break; } if (poor.has(k0) || ++n > 700) break;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const px = (i + a) * G, pz = (j + b) * G, g = floorAt(px, pz, y, .45); if (g == null || !(room(px, g, pz, .28) || (Math.abs(g - y) > .05 && room(px, g + .3, pz, .28))) || !room((i + a / 2) * G, Math.max(g, y) + .05, (j + b / 2) * G, .28)) continue; const k = key(i + a, j + b, g); if (seen.has(k)) continue; seen.add(k); open.push([i + a, j + b, g, way(px, pz)]); } }
    for (const k of seen) (yes ? good : poor).add(k); return yes;
  };
  return { ray, floorAt, room, level, people, between, ledge, roomy };
}
function wake(sim, [x, y, z]) { // the floors around a point have to exist before anybody can stand on them
  const { zones } = sim; let did = false; const need = (q) => { if (q && !q.built) { zones.ensure(q); did = true; } }; need(zones.at({ x, y: y + .6, z })); need(zones.at({ x, y: y - .8, z })); const v = viewAt(x, y, z); if (v !== 'site' && !onBridge(x, y, z)) need(zones.get(v)); for (const q of zones.list) if (q.exterior) need(q);
  sim.physics.step(1 / 60); return did; // new colliders can be asked about only after a step
}
// Which floor belongs to a point: the storey floor indoors, else the ground most of the casts around it agree on. Best guess first.
function floors(sim, P, [x, y, z], feet) {
  const out = [], put = (v) => { if (Number.isFinite(v) && !out.some((q) => Math.abs(q - v) < .15)) out.push(v); };
  if (covered(x, y, z)) {
    const id = viewAt(x, y, z), L = LEVELS[id].y; if (feet) { if (Math.abs(y - L) < .45) { put(y); put(L); } else { put(L); put(y); } return out; }
    if (y < L - .02) { const ids = Object.keys(LEVELS), low = LEVELS[ids[ids.indexOf(id) - 1]]; if (y > L - .4) put(L); if (low) put(low.y); } put(L); return out;
  }
  if (feet) { put(y); if (y < GRADE - .3 && y > -3.6) put(GRADE); return out; } // somebody down in the trench is spoken to from the edge
  const hits = []; for (const r of [.9, 1.6, 2.4]) for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4 + r, h = P.ray([x + Math.cos(t) * r, y + .3, z + Math.sin(t) * r], DOWN, 5.6); if (h && h.dist > .02 && h.normal.y > .85) hits.push(h.point.y); }
  const by = []; for (const f of hits.sort((a, b) => a - b)) { const g = by[by.length - 1]; if (g && f - g[g.length - 1] < .2) g.push(f); else by.push([f]); } by.sort((a, b) => b.length - a.length || a[0] - b[0]); for (const g of by) if (g.length > 2) put(g[g.length >> 1]); if (!out.length) put(Math.abs(y - GRADE) < 1.6 ? GRADE : y); if (y < GRADE - .2 && y > -3.6) put(GRADE); return out; // things in a trench are looked at from the edge
}

export function safeSpot(sim, at, yawDeg = 0, o = {}) {
  wake(sim, at); const P = probe(sim), [x, y, z] = at, inside = covered(x, y, z), slack = inside ? .4 : .7, reach = o.reach || 6, bases = floors(sim, P, at, false); if (!inside && !bases.some((b) => Math.abs(b - y) < .3)) bases.push(y);
  const seen = (px, f, pz, base) => { const d = Math.hypot(px - x, pz - z); return d < .1 || !P.between([x, base + 1.2, z], [px, f + 1.2, pz]); }; // stay on this side of the wall
  const test = (px, pz, base, strict) => {
    if (inside !== covered(px, base + .5, pz) && (strict || inside)) return null; if (!o.roads && base > -1 && base < 1 && ROADS.some((r) => inRect(r, px, pz, .3))) return null; const f = P.floorAt(px, pz, base, slack); if (f == null || f > y + .45 || !P.level(px, f, pz)) return null;
    return P.room(px, f, pz) && !P.people(px, f, pz) && (!strict || (seen(px, f, pz, base) && !P.ledge(px, f, pz))) ? [px, f, pz] : null;
  };
  let spot = null; for (const strict of [true, false]) for (const base of bases) for (let r = 0; r <= reach && !spot; r += .4) { const n = r ? Math.max(6, Math.round(r * 7)) : 1; for (let i = 0; i < n && !spot; i++) { const t = i / n * Math.PI * 2 + r; spot = test(x + Math.cos(t) * r, z + Math.sin(t) * r, base, strict); } }
  return spot && { at: spot, yaw: outlook(P, spot, yawDeg / RAD) };
}
function outlook(P, spot, want) { // do not arrive with your nose against a wall
  const view = (t) => P.ray([spot[0], spot[1] + 1.5, spot[2]], { x: -Math.sin(t), y: 0, z: -Math.cos(t) }, 12)?.dist ?? 12; let yaw = want, best = view(want);
  if (best < 2) for (let i = 1; i < 16; i++) { const t = want + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, d = view(t); if (d > best + .8) { best = d; yaw = t; } } return yaw;
}

// ---- what is this target? --------------------------------------------------------
export function aimOf(sim, t) {
  const it = sim.interact, at = xyz(t.at), step = sim.missions?.impl?.active?.step;
  const person = (id) => { const n = id && sim.npc.get(id), p = n && (n.person?.pos || n.pos); if (!p) return null; const low = n.anim === 'kneel' || n.anim === 'sit', to = n.dest && Math.hypot(n.dest[0] - p.x, n.dest[2] - p.z) < 14 ? n.dest : null, q = to || [p.x, p.y, p.z]; return { kind: 'person', n, item: n.hidden ? null : it.get('npc:' + n.key), feet: [...q], point: [q[0], q[1] + (low ? .95 : 1.35), q[2]], look: low ? .9 : 1.5, r: 2.5 }; };
  const thing = (def) => { const p = def && xyz(it.pos(def)); return p && { kind: 'thing', item: def, point: p, r: def.r ?? 2.2 }; };
  const machine = (id) => { const m = sim.machines.get(id); let p = null; try { p = xyz(m?.seat?.(sim)); } catch { /* not built yet */ } return p && { kind: 'machine', m, item: it.get('machine-' + id), point: p, r: m.r ?? 2.6 }; };
  if (t.kind === 'crew') return person(t.id) || { kind: 'place', point: at }; if (t.kind === 'machine' && t.id) return machine(t.id) || { kind: 'place', point: at }; if (t.interact) { const a = thing(it.get(t.interact)); if (a) return a; }
  const goal = xyz(sim.objective?.at); if (step && goal && (t.kind === 'goal' || t.kind === 'walk' || !t.kind) && Math.hypot(goal[0] - at[0], goal[2] - at[2]) < 1.5 && Math.abs(goal[1] - at[1]) < 2) { // it came from the job in hand
    const a = step.type === 'talk' ? person(step.npc) : step.type === 'use' ? thing(it.get(step.interact)) : step.type === 'machine' ? machine(step.machine) : null; if (a) return a;
    if (step.type === 'inspect' && (step.ids || []).some((id) => { const p = sim.inspect?.get?.(id)?.pos; return p && Math.hypot(p.x - at[0], p.y - at[1], p.z - at[2]) < .5; })) return { kind: 'look', point: at, r: 4.5 };
    return { kind: 'goal', point: at, r: step.r ?? 3 };
  }
  if (!t.kind && t.yaw == null) { let best = null, bd = 1.2; for (const def of it.items.values()) { if (/^ladder|^_/.test(def.id)) continue; const p = xyz(it.pos(def)); if (!p || Math.hypot(p[0] - at[0], p[2] - at[2]) > .7 || p[1] < at[1] - .4 || p[1] > at[1] + 1.8) continue; const d = Math.hypot(p[0] - at[0], (p[1] - at[1]) * .5, p[2] - at[2]); if (d < bd) { bd = d; best = def; } } if (best) return best.id.startsWith('npc:') ? person(best.id.slice(4)) : best.machine ? machine(best.machine) : thing(best); return { kind: 'look', point: at, r: 5 }; }
  return { kind: 'place', point: at };
}
const facing = (from, to) => ({ yaw: Math.atan2(-(to[0] - from[0]), -(to[2] - from[2])), pitch: Math.max(-1.1, Math.min(1.2, Math.atan2(to[1] - from[1] - EYE, Math.max(.2, flat(from, to))))) });

// Would the big button offer this item to somebody standing at `at` and looking that way?
export function offered(sim, item, at, yaw, pitch) {
  const it = sim.interact, pl = sim.player; if (!item || !it.rate) return !!item; const keep = [pl.pos.x, pl.pos.y, pl.pos.z, pl.yaw, pl.pitch], cam = sim.camera, half = Math.min(50, Math.atan(Math.tan(cam.fov / 2 / RAD) * cam.aspect) * RAD * .9); let best = null, bs = Infinity;
  try {
    pl.pos.set(...at); pl.yaw = yaw; pl.pitch = pitch; it.wanted(item); const eye = pl.eyePoint(); eye.y = at[1] + EYE;
    for (const def of it.items.values()) { const p = it.pos(def); if (!p || Math.abs(p.x - at[0]) > 6 || Math.abs(p.z - at[2]) > 6 || Math.abs(p.y - at[1]) > 5) continue; const s = it.rate(def, p, eye, half); if (!(s < bs)) continue; if (def !== item) { if (def.id.startsWith('npc:')) { if (sim.npc.get(def.id.slice(4))?.hidden) continue; } else { try { if (def.when && !def.when(sim)) continue; } catch { continue; } } } bs = s; best = def; }
  } catch (e) { sim.fault?.('map offered', e); } finally { pl.pos.set(keep[0], keep[1], keep[2]); pl.yaw = keep[3]; pl.pitch = keep[4]; }
  return best === item || (best?.id === 'hoist-panel' && item.id === 'machine-material-hoist'); // the panel in the car has the lever on it
}

// People are drawn with the floor they belong to. A job can stand somebody on open ground while they still count as crew of Level 6, and then nobody sees them there.
export function belong(sim, n) {
  const b = n?.zone && sim.zones.get(n.zone)?.bounds, p = n?.person?.pos || n?.pos; if (!b || !p) return; if (p.x > b.min[0] - 2 && p.x < b.max[0] + 2 && p.y > b.min[1] - 2 && p.y < b.max[1] + 2 && p.z > b.min[2] - 2 && p.z < b.max[2] + 2) return;
  n.zone = sim.zones.at({ x: p.x, y: p.y + .3, z: p.z })?.id ?? null; n.zoneOf = undefined;
}
// Jobs move people to where a step needs them ({ stage: { id: [x, y, z, yaw, anim] } }), but only while the player looks elsewhere. The picture is black now, so whoever is still on the old spot goes there
export async function settle(sim, n) {
  const run = sim.missions?.impl?.active, steps = (run?.mission || run?.m)?.steps || []; let s = null; for (let i = 0; i <= Math.min(run?.index ?? -1, steps.length - 1); i++) for (const id in steps[i].stage || {}) if (sim.npc.get(id) === n) s = steps[i].stage[id];
  const there = () => Math.hypot(n.pos.x - s[0], n.pos.z - s[2]) < .5 && Math.abs(n.pos.y - s[1]) < .6; if (!Array.isArray(s) || s[5]?.follow || there()) return;
  for (let k = 0; k < 6 && !there(); k++) await new Promise((r) => setTimeout(r, 70)); if (there()) return; // the job had a look in the meantime and remembers where this person belongs
  n.path = null; n.dest = null; n.hidden = false; n.pos.set(s[0], s[1], s[2]); n.settled = false; if (n.person) n.person.speed = 0; if (s[3] != null) n.yaw = s[3]; n.anim = s[4] || 'idle'; n.person?.pos.copy(n.pos); n.zoneOf = undefined; belong(sim, n);
}
export function arrive(sim, t) {
  const a = aimOf(sim, t), deg = t.yaw ?? sim.player.yaw * RAD; if (!a.point) return null; if (a.n) belong(sim, a.n);
  if (a.kind === 'place' || a.kind === 'goal') {
    const s = safeSpot(sim, a.point, deg, { reach: a.kind === 'goal' ? Math.max(.8, Math.min(a.r - .5, 3)) : t.kind === 'pin' ? 4 : 6 }) || safeSpot(sim, a.point, deg, { reach: 6 }); if (!s) return null; let yaw = s.yaw, pitch = 0; const P = probe(sim);
    if (a.kind === 'goal') { const f = nextThing(sim, P, s.at); if (f) ({ yaw, pitch } = facing(s.at, f)); } else if (t.yaw == null && t.kind !== 'pin' && flat(s.at, a.point) > .5 && flat(s.at, a.point) < 8) yaw = outlook(P, s.at, facing(s.at, a.point).yaw);
    return { at: s.at, yaw, pitch, aim: a, ok: true };
  }
  wake(sim, a.feet || a.point); const P = probe(sim), c = a.point, from = a.feet || c, inside = covered(...from), zone = sim.zones.at({ x: c[0], y: c[1], z: c[2] }); let half = null;
  const ideal = a.kind === 'person' ? 1.45 : a.kind === 'machine' ? Math.max(.7, Math.min(1.9, a.r * .65)) : a.kind === 'look' ? 1.5 : Math.max(.75, Math.min(1.3, a.r * .6)), max = a.kind === 'look' ? 3.6 : a.r + .35;
  for (const base of floors(sim, P, from, !!a.feet)) {
    const list = []; for (let r = a.kind === 'person' ? .95 : .35; r <= max; r += .22) { const n = Math.max(8, Math.round(r * 11)); for (let i = 0; i < n; i++) { const q = i / n * Math.PI * 2 + r * 2, x = c[0] + Math.cos(q) * r, z = c[2] + Math.sin(q) * r;
      if (inside !== covered(x, base + .5, z)) continue; const f = P.floorAt(x, z, base, inside ? .4 : .6); if (f == null || (a.kind !== 'person' && f > c[1] + (a.kind === 'look' && !inside ? 3.4 : .3)) || !P.level(x, f, z) || !P.room(x, f, z) || P.people(x, f, z, .8)) continue;
      const short = P.between([x, f + EYE, z], [c[0], c[1] + (a.feet ? .1 : 0), c[2]]), own = a.kind === 'person' ? .45 : a.kind === 'machine' ? 1.6 : .5; let s = Math.abs(r - ideal) * 1.3 + (short == null ? 0 : short < own ? 2.2 : a.kind === 'machine' ? 6 : a.kind === 'look' && !inside ? 12 : 99); if (s > 90) continue;
      if (a.kind === 'person') { const w = (a.n.yaw || 0) / RAD; s += (1 + (Math.sin(w) * Math.cos(q) + Math.cos(w) * Math.sin(q))) * .6; } if (f < 1 && f > -1 && !inside && ROADS.some((k) => inRect(k, x, z, .3))) s += 6; if (P.ledge(x, f, z)) s += 4; if (zone && sim.zones.at({ x, y: f + 1, z }) !== zone) s += 1.5; list.push({ at: [x, f, z], s }); } }
    list.sort((p, q) => p.s - q.s); let tries = 0;
    for (const k of list) { if (++tries > 40) break; const f = facing(k.at, a.look ? [from[0], from[1] + a.look, from[2]] : c), seen = !a.item || offered(sim, a.item, k.at, f.yaw, f.pitch); if (!seen && half) continue; if (!P.roomy(...k.at)) continue; const out = { at: k.at, ...f, aim: a, ok: seen }; if (seen) return out; half = out; }
  }
  if (half) return half; const s = safeSpot(sim, from, deg, { reach: 6 }); return s && { at: s.at, ...facing(s.at, c), aim: a, ok: false };
}
function nextThing(sim, P, at) { // after a walk the next step is usually about somebody or something close by: look at that
  const run = sim.missions?.impl?.active, list = (run?.mission || run?.m)?.steps, s = list?.[(run.index ?? run.i) + 1]; if (!s) return null; let p = null; if (s.type === 'talk') { const n = sim.npc.get(s.npc), q = n && (n.person?.pos || n.pos); p = q && [q.x, q.y + 1.4, q.z]; } else if (s.type === 'use') { const d = sim.interact.get(s.interact); p = d && xyz(sim.interact.pos(d)); }
  return p && flat(p, at) > .5 && flat(p, at) < 11 && Math.abs(p[1] - at[1]) < 4 && P.between([at[0], at[1] + EYE, at[2]], p) == null ? p : null;
}
