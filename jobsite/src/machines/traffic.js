// Site traffic. Trucks come off Riverside Drive at gate A, sign in, follow the one-way road, back into the unloading bay with a spotter's room behind them,
// wait for the flagger at the painted crossing and turn right out of gate B. Around them: public cars, a bus, cyclists, an ambulance and now and then a helicopter.
// Vehicles are kinematic and look ahead along their own path, so they stop for each other, for people and for the player. Models: traffic_mesh.js, roads: traffic_paths.js,
// the playable flagger: traffic_flagger.js, words: traffic_content.js.
//
// sim.traffic: vehicles[] · send(kind, {at:[x,z], through:true (no unloading), task}) · callAmbulance() · callHelicopter() · air {phase, eta, pos} · road {blocked, oneWay} · paddle null|'stop'|'slow' · holdA bool · counts()
// Emits: near-miss {kind:'vehicle', title} · traffic:arrive|unload|leave {kind, load} · helicopter:inbound {eta} · helicopter:landed · helicopter:clear · ambulance:inbound
import * as THREE from '../../vendor/three.js';
import { GRADE } from '../config.js';
import { createFleet, PAINTS } from './traffic_mesh.js';
import { Pen, Path, penAt, dodge } from './traffic_paths.js';
import { DEFICIENCIES, LOADS, TICKETS, buildScenery, notes } from './traffic_content.js';
import { addFlagger } from './traffic_flagger.js';
export { DEFICIENCIES };

const { hypot, sqrt, abs, min, max, floor, PI, sin, cos, atan2, sign } = Math, G = GRADE, clamp = (v, a, b) => max(a, min(b, v));
const WB = 79.2, EB = 82.8, START = 290, END = -300, SITE_V = 2.8, STOPLINE = 60.02, GATE_B = 71.9, GATE_A = 63.5, HOLD = 58.4, BAY = 37, BACK = 6.5, WBASE = 5.6;
const NAME = { flat: 'A flat deck truck', box: 'A box truck', mixer: 'A ready-mix truck', dump: 'A dump truck', bin: 'A bin truck', bus: 'The bus', ambulance: 'An ambulance', cyclist: 'A cyclist', van: 'A van', sedan: 'A car', suv: 'A car', pickup: 'A pickup' };
let T = null;
export default { id: 'traffic', init(sim) { T = sim.traffic = create(sim); }, fixed(h) { T.fixed(h); }, update(dt) { T.update(dt); } };

function create(sim) {
  const rng = sim.rng('traffic'), R = (a = 0, b = 1) => a + (b - a) * rng(), pick = (a) => a[floor(rng() * a.length)], ph = sim.physics, fleet = createFleet(sim), V3 = THREE.Vector3, bus = sim.bus;
  const roster = [], roads = {}, look = { x: 0, z: 0 }, A = { x: 0, z: 0 }, B = { x: 0, z: 0 }, pose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, steer: 0 }, me = { x: 0, z: 0, on: false }, frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere(), eul = new THREE.Euler(0, 0, 0, 'YZX'), quat = new THREE.Quaternion(), vec = new V3(), one = new V3(1, 1, 1), PARK = new V3(0, -200, 0);
  let ready = false, clock = 0, scan = 0, nextTruck = 20, nextCar = 0, nextBike = 5, nextBus = 25, nextAmb = R(70, 120), nextAir = R(200, 300), hornAt = -99, missAt = -99, engine = null, alarm = null, seq = 0, bay = null, spur = null, held = 0, heap = null, heapAmt = 0, heapT = 0, kitSet = null, near = [];
  const api = { vehicles: roster, road: { blocked: 0, oneWay: true, spur: true }, air: { phase: 'none', eta: 0, pos: new V3(0, -200, 0), t: 0 }, paddle: null, holdA: false, task: null, closed: false, fleet, pedsAtCrossing: () => false };

  // ---- ground ------------------------------------------------------------------------------------------------
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function H(x, z) { if (z > 73.9 && z < 88 && (x < -88 || x > 190)) { const y = G + .07 * max(0, 1 - ((z - 81) / 7) ** 2); return x > 0 ? y + .13 * smooth(194, 204, x) : x < -176 ? G - .12 + .12 * smooth(-180, -176, x) : y + .13 * (1 - smooth(-164, -156, x)) * smooth(-180, -174, x); } return sim.terrain?.height?.(x, z) ?? G; }

  // ---- roads -------------------------------------------------------------------------------------------------
  const slow = (x, z) => (z < 78.6 ? SITE_V : z < 78.95 ? 6 : 10.5), siteLimit = (x, z) => (z > 78.95 ? 10.5 : slow(x, z)), OPT = { limit: siteLimit, lat: .9, dec: .8 }, CAR = { limit: () => 11.5, lat: 1.6, dec: 1.6 };
  const entry = () => new Pen(START, WB, -1, 0).fwd(START - 3).arc(9.5);
  const toBay = (pen) => pen.fwd(43 - pen.x).shift(6.2, 2.05).fwd(6.6).arc(7.2);
  function survey() { // where do trucks fit today? Looks at everything solid that the other trades left on the road
    const shape = new ph.RAPIER.Cuboid(.7, 1.45, 1.26), q = { x: 0, y: 0, z: 0, w: 1 }, p = { x: 0, y: 0, z: 0 }, fits = (x, z, yaw) => { p.x = x; p.z = z; p.y = H(x, z) + 1.85; q.y = sin(yaw / 2); q.w = cos(yaw / 2); return !!ph.world.intersectionWithShape(p, q, shape, undefined, ph.GROUPS.solidRay, undefined, undefined, (c) => { const g = ph.meta.get(c.handle)?.tag; return g !== 'npc' && g !== 'pour'; }); }; // the pump of a pour day is gone by noon
    const main = toBay(entry().fwd(17.7).arc(9)).fwd(STOPLINE - 52.2).p, P0 = new Path(main), d = dodge(main, P0.find(-6.5, 69), P0.len, fits); api.road.blocked = d.blocked; api.road.clutter = [];
    const last = d.pts[d.pts.length - 1], done = new Pen(last[0], last[1], 0, 1, d.pts); done.shift(GATE_B - .2 - last[1], last[0] - 63).arc(7.5).fwd(done.x - END); roads.main = new Path(done.p, OPT);
    roads.out = roads.main.find(63, STOPLINE);
    if (d.blocked > 2.5) { api.road.oneWay = false; let k = 0; const M = roads.main; for (let s = M.find(6, 43); s < M.len; s += .5) { M.at(s, A); M.at(s + .5, B); if (fits(A.x, A.z, atan2(-(B.z - A.z), B.x - A.x))) { k = s; break; } } api.road.stopAt = k; } // the road is closed further on
    // haul road spur: nose in, reverse round the corner, tip, pull out
    const a = entry().fwd(69.7 - 41.2), PA = new Path(a.p, OPT), rear = PA.back(PA.len, WBASE), b = penAt(rear); b.arc(5.2).fwd(9.6); let hit = 0; const PB = new Path(b.p); for (let s = WBASE; s < PB.len; s += 1) { PB.at(s, A); PB.at(s - 1, B); if (fits(A.x, A.z, atan2(-(A.z - B.z), A.x - B.x))) { hit++; api.road.clutter.push([A.x, A.z]); } }
    const c = penAt(new Path(b.p).back(PB.len, WBASE)); c.shift(20.5, -9).fwd(35 - c.x); const PC = new Path(c.p); for (let s = WBASE; s < PC.len; s += 1) { PC.at(s, A); PC.at(s - 1, B); if (fits(A.x, A.z, atan2(-(A.z - B.z), A.x - B.x))) { hit++; api.road.clutter.push([A.x, A.z]); } } api.road.spur = hit < 2 && api.road.oneWay; roads.nose = PA; roads.tip = new Path(b.p, { limit: () => 1.3, dec: .5 });
    const j = roads.main.find(35, 43), tail = []; for (let s = j + .5; s < roads.main.len; s += .5) { roads.main.at(s, A); tail.push([A.x, A.z]); } roads.pull = new Path([...c.p, ...tail], OPT);
    // streets
    roads.wb = new Path([[START, WB], [END, WB]], CAR); roads.eb = new Path([[END, EB], [START, EB]], CAR); roads.bikeW = new Path([[START, 77.15], [END, 77.15]], { limit: () => 5.6 }); roads.bikeE = new Path([[END, 84.6], [START, 84.6]], { limit: () => 5.2 });
    roads.turnN = new Path(new Pen(END, EB, 1, 0).fwd(111 - END).arc(9.6, -1).fwd(200).p, CAR); roads.fromN = new Path(new Pen(115.2, -66, 0, 1).fwd(66 + 71.6).arc(7.6).fwd(107.6 - END).p, CAR);
    const am = new Pen(END, EB, 1, 0).fwd(111 - END).arc(9.6, -1).fwd(73.2 + 33.4).arc(6.6, -1).fwd(114 - 90).arc(5.6).fwd(3).arc(5.6).fwd(24.6).arc(6, 1).fwd(121).arc(7, 1).fwd(400); roads.amb = new Path(am.p, { limit: (x, z) => (z > 74 ? 13.5 : z > -30 ? 11 : 5.5), lat: 2.2, dec: 2 });
  }
  function truckLegs(kind) {
    const M = roads.main, stops = [{ s: M.find(17, WB), k: 'street' }, { s: M.find(-6.5, GATE_A), k: 'gateA' }, { s: M.find(-6.5, HOLD), k: 'hold' }];
    if (kind === 'dump' && api.road.spur) { const c = roads.pull; return [{ p: roads.nose, stops: stops.concat({ s: roads.nose.len - .6, k: 'swap' }) }, { p: roads.tip, rev: true, from: WBASE, stops: [{ s: roads.tip.len - .6, k: 'tip' }] }, { p: c, from: WBASE + .6, stops: [{ s: c.find(63, STOPLINE), k: 'cross' }, { s: c.find(63, GATE_B), k: 'gateB' }] }]; }
    const x = api.road.oneWay ? BAY : (M.at(max(30, api.road.stopAt - 5), A), A.x), sU = api.road.oneWay ? M.find(x + BACK, 43.2, M.find(0, 44)) : api.road.stopAt - 4.5;
    if (!api.road.oneWay) { const pts = M.back(sU, sU - M.find(3, 43)), pen = penAt(pts); pen.fwd(pen.x + 19); const rv = new Path(pts, { limit: () => 1.5, dec: .5 }), o = penAt(rv.back(rv.len, WBASE)); o.fwd(-13.5 - o.x).arc(7).fwd(71.7 - o.z).arc(7.5).fwd(o.x - END); const out = new Path(o.p, OPT); return [{ p: M, stops: stops.concat({ s: sU, k: 'unload' }) }, { p: rv, rev: true, from: WBASE, stops: [{ s: rv.len - .6, k: 'swap' }] }, { p: out, from: WBASE, stops: [{ s: out.find(-6.5, 71.4), k: 'gateB' }] }]; }
    if (kind === 'box' || kind === 'bin') return [{ p: M, stops: stops.concat({ s: sU - BACK, k: 'unload' }, { s: roads.out, k: 'cross' }, { s: M.find(63, GATE_B), k: 'gateB' }) }];
    const back = new Path(M.back(sU, BACK + WBASE), { limit: () => 1.25, dec: .4 }); return [{ p: M, stops: stops.concat({ s: sU, k: 'swap' }) }, { p: back, rev: true, from: WBASE, stops: [{ s: back.len - .5, k: 'unload' }] }, { p: M, from: sU - BACK + .5, stops: [{ s: roads.out, k: 'cross' }, { s: M.find(63, GATE_B), k: 'gateB' }] }];
  }

  // ---- the vehicles ---------------------------------------------------------------------------------------------
  function add(kind, o = {}) {
    const I = fleet.size(kind), v = { id: roster.length, kind, I, paint: o.paint, coat: o.coat, load: o.load, active: false, legs: null, leg: 0, s: 0, v: 0, a: 0, lat: 0, latTo: 0, M: new THREE.Matrix4(), roll: 0, steer: 0, spin: R(0, 6), tilt: 0, full: 1, brake: false, hazard: false, reverse: false, night: false, flash: false, turn: 0, clock: R(0, 9), x: 0, y: -200, z: 0, yaw: 0, pitch: 0, c: 1, sn: 0, gap: 1e9, block: null, blockV: 0, stopped: 0, wait: 0, stop: 0, body: null, prio: o.prio ?? 1, vmax: o.vmax ?? 99, ignore: null, ignoreT: 0, truck: !!I.truck, half: I.half, cap: 0, name: NAME[kind] };
    const h2 = (I.h - .35) / 2, L2 = (I.front - I.rear) / 2, cx = (I.front + I.rear) / 2, col = kind === 'flat' ? [{ box: [(3.4 - I.rear) / 2, .6, 1.23], at: [(3.4 + I.rear) / 2, .95, 0] }, { box: [(I.front - 3.4) / 2, h2, 1.2], at: [(I.front + 3.4) / 2, h2 + .35, 0] }] : [{ box: [L2, h2, I.half], at: [cx, h2 + .35, 0] }];
    v.body = ph.kinematic(null, { pos: PARK, colliders: col, tag: 'vehicle', info: { label: v.name, name: v.name, vehicle: kind } }); v.body.body.setEnabled(false); roster.push(v); return v;
  }
  const byKind = (k) => roster.find((v) => v.kind === k && !v.active), P = (v) => v.legs[v.leg];
  function launch(v, legs, s, o = {}) { v.legs = legs; v.leg = 0; v.s = s; v.stop = 0; v.v = o.v ?? legs[0].p.limit(s) * .8; v.active = true; v.lat = v.latTo = 0; v.hazard = v.reverse = v.flash = v.brake = false; v.tilt = 0; v.full = o.full ?? 1; v.wait = 0; v.stopped = 0; v.turn = 0; v.block = null; v.gap = 1e9; v.no = ++seq; v.st = ''; v.task = !!o.task; v.trip = o.trip || null; while (v.stop < legs[0].stops.length && legs[0].stops[v.stop].s < s) v.stop++; place(v, s, pose); return v; }
  function retire(v) { v.active = false; v.y = -200; if (v.on) { v.on = false; v.body.move(PARK); v.body.body.setEnabled(false); } if (bay === v) bay = null; if (spur === v) spur = null; }
  // position of the vehicle when its leading axle is at s
  function place(v, s, o) {
    const l = P(v), L = v.I.L, p = l.p; p.at(s, A); p.at(s - L, B); if (s < L) { p.at(0, B); p.at(1, look); const dx = look.x - B.x, dz = look.z - B.z; B.x -= dx * (L - s); B.z -= dz * (L - s); } let f = A, r = B; if (l.rev) { f = B; r = A; } let dx = f.x - r.x, dz = f.z - r.z; const d = hypot(dx, dz) || 1; dx /= d; dz /= d; o.x = r.x - dz * v.lat; o.z = r.z + dx * v.lat; o.c = dx; o.sn = dz; o.yaw = atan2(-dz, dx); const y0 = H(o.x, o.z), y1 = H(o.x + dx * L, o.z + dz * L); o.y = y0; o.pitch = atan2(y1 - y0, L);
    p.at(l.rev ? s - L - .4 : s - .4, A); p.at(l.rev ? s - L + .4 : s + .4, B); let tx = B.x - A.x, tz = B.z - A.z; if (l.rev) { tx = -tx; tz = -tz; } const st = atan2(-tz, tx) - o.yaw; o.steer = clamp(atan2(sin(st), cos(st)), -.7, .7); return o;
  }

  // ---- looking ahead ----------------------------------------------------------------------------------------
  const laneClear = (z, x0, x1, not) => { for (const o of roster) if (o.active && o !== not && abs(o.z - z) < 2.4 && o.x + o.I.front > x0 && o.x - o.I.front < x1 && (o.v > .4 || (o.x > x0 + 4 && o.x < x1 - 4))) return false; return true; };
  const inBox = (x, z, b) => x > b[0] && x < b[2] && z > b[1] && z < b[3], CROSS = [59.6, 62.7, 66.4, 65.3], WALKB = [58.6, 71.6, 67.4, 74.4], WALKA = [-11, 71.6, -2, 74.4], ZEBRA = [74.6, 73.2, 79.4, 88.8];
  function people(b, skip) { if (me.on && inBox(me.x, me.z, b)) return true; for (const n of near) if (n.key !== skip && inBox(n.person.pos.x, n.person.pos.z, b)) return true; return false; }
  function perceive(v) {
    const l = P(v), p = l.p, over = l.rev ? -v.I.rear : v.I.front - v.I.L, D = 3.5 + v.v * 1.1 + v.v * v.v / (v.truck ? 2.4 : 5), s0 = v.s + over; let gap = 1e9, who = null, ov = 0;
    for (const o of roster) {
      if (o === v || !o.active || (v.ignore === o && clock < v.ignoreT)) continue; if ((o.flash || v.flash) && v.c * o.c + v.sn * o.sn < -.5) continue; const ddx = o.x - v.x, ddz = o.z - v.z; if (ddx * ddx + ddz * ddz > (D + 14) ** 2) continue;
      for (let d = .3; d < D && d < gap; d += 1) { p.at(min(p.len, s0 + d), look); const hx = -v.sn, hz = v.c, x = look.x + hx * v.lat - o.x, z = look.z + hz * v.lat - o.z, lx = x * o.c + z * o.sn, lz = -x * o.sn + z * o.c, cr = abs(v.c * o.c + v.sn * o.sn), sr = sqrt(max(0, 1 - cr * cr)), px = v.half * sr + .1, pz = v.half * cr + (v.flash ? .02 : .16); if (lx > o.I.rear - px && lx < o.I.front + px && abs(lz) < o.half + pz) { gap = d; who = o; ov = max(0, o.v * (v.c * o.c + v.sn * o.sn) * (l.rev ? -1 : 1) * (P(o).rev ? -1 : 1)); break; } }
    }
    const reach = v.half + .55, test = (x, z, n) => { const ddx = x - v.x, ddz = z - v.z; if (ddx * ddx + ddz * ddz > (D + 9) ** 2) return; for (let d = 0; d < D && d < gap; d += .5) { p.at(min(p.len, s0 + d), look); if (hypot(look.x - v.sn * v.lat - x, look.z + v.c * v.lat - z) < reach) { gap = max(0, d - .5); who = n; ov = 0; break; } } };
    if (me.on) test(me.x, me.z, me); if (v.truck || v.kind === 'ambulance') for (const n of near) if (v.ignore !== n || clock > v.ignoreT) test(n.person.pos.x, n.person.pos.z, n);
    // public crosswalk
    if (!v.truck && !v.flash && abs(v.sn) < .2 && v.z > 75 && v.zebra) { const d = (v.c > 0 ? 74.2 - v.x - v.I.front : v.x - v.I.front - 79.8); if (d > 0 && d < gap && v.v * v.v / 6 < d + .5) { gap = d; who = me; ov = 0; } }
    v.gap = gap; v.block = who; v.blockV = ov;
  }

  // ---- what trucks do at each stop. Returns true to go on ----------------------------------------------------------
  const siteTrucks = (z0, z1) => { let n = 0; for (const o of roster) if (o.active && o.truck && o.x < 0 && o.x > -14 && o.z > z0 && o.z < z1) n++; return n; }, talk = (id, text) => { const n = sim.npc.get(id); if (n?.shown && n.person.pos.distanceTo(sim.camera.position) < 16) sim.npc.say(id, text, { ms: 3000 }); };
  const WORK = {
    street(v) { return v.wait > .3 && siteTrucks(56, 79) === 0; },
    gateA(v, first) { if (first) { bus.emit('traffic:arrive', { kind: v.kind, load: v.load }); talk('yard-gate-a', pick(['Booking number? Good. Ten kilometres an hour, please.', 'You are four minutes early. I will allow it.', 'Straight on, then right. Stop where the lines tell you.', 'Hard hat and vest if you get out. Which you will not.'])); } return !api.holdA && v.wait > (v.task ? 1.5 : 6); },
    hold(v) { if (v.kind === 'dump' && api.road.spur) { if (spur || (bay && !clearRoad(-3, 12))) return false; spur = v; return true; } if (v.task) return true; if ((bay && bay !== v) || spur) return false; if (!api.road.oneWay && roster.some((o) => o !== v && o.active && o.truck && P(o).stops.some((q) => q.k === 'unload'))) return !bay; bay = v; return true; },
    turn(v) { return v.wait > 25 || (laneClear(WB, 106, 150, v) && laneClear(77.15, 110, 136, v)); }, // left across the oncoming lane
    merge(v) { return v.wait > 30 || (v.wait > .5 && laneClear(WB, 98, 148, v)); }, // out of the side street, after the cars on Riverside Drive
    swap(v) { return v.wait > 1.6; },
    unload(v, first) { if (first) { v.hazard = true; v.st = 'unload'; v.need = v.kind === 'mixer' ? 48 : R(30, 46); dress(v); bus.emit('traffic:unload', { kind: v.kind, load: v.load }); } if (v.kind === 'mixer') v.full = max(0, 1 - v.wait / v.need); if (v.wait < v.need) return false; if (v.kind === 'flat' && v.full && v.wait < v.need + 25 && seen(v)) return false; if (v.kind === 'flat' && !seen(v)) v.full = 0; v.hazard = false; v.st = ''; undress(v); return true; },
    tip(v, first) { if (first) { v.hazard = true; v.st = 'tip'; bus.emit('traffic:unload', { kind: 'dump', load: 'gravel' }); if (heapAmt < .1) heapT = 0; } const w = v.wait, up = smooth(2, 11, w) * (1 - smooth(19, 26, w)), was = v.full; v.tilt = up * .82; if (w > 6.5) v.full = max(0, 1 - (w - 6.5) / 6); if (was > .98 && v.full <= .98) sim.audio.play('dump', { pos: [v.x, v.y + 1, v.z], volume: .9 }); if (v.full < 1) heapAmt = max(heapAmt, (1 - v.full)); if (w < 27) return false; v.hazard = false; v.st = ''; v.tilt = 0; return true; },
    cross(v) { if (spur === v) spur = null; if (bay === v) bay = null; if (v.wait < 2.2) return false; if (api.task) return api.paddle === 'slow'; if (people(CROSS, 'yard-flagger')) { v.wait = min(v.wait, 1.4); return false; } if (!streetOk(v, 7)) return false; if (v.wait < 3) return false; talk('yard-flagger', pick(['Out you go. Slowly.', 'Clear! Go ahead.', 'Trucks first, then you.'])); return true; },
    gateB(v) { if (bay === v) bay = null; if (spur === v) spur = null; if (!(v.wait > .8 && !people(v.x < 0 ? WALKA : WALKB) && streetOk(v, api.task ? 4.5 : 6.5))) return false; bus.emit('traffic:leave', { kind: v.kind, load: v.load }); return true; },
  };
  const clearRoad = (x0, x1) => !roster.some((o) => o.active && o.truck && o.z < 50 && o.x + 8 > x0 && o.x - 3 < x1), streetOk = (v, t) => { const x = v.x < 0 ? -14 : 55; return laneClear(WB, x - 4, x + 12 + 9.5 * t, v) && laneClear(77.15, x - 4, x + 8 + 5 * t, v) && !roster.some((o) => o.active && o.flash && o.z > 76 && o.x > x - 150 && o.x < x + 25); };
  const seen = (v) => { ball.center.set(v.x, v.y + 1.5, v.z); ball.radius = 6; return frustum.intersectsSphere(ball) && ball.center.distanceTo(sim.camera.position) < 90; };
  function dress(v) { if (!kitSet) return; vec.set(v.x, v.y, v.z); kitSet.position.copy(vec); kitSet.rotation.y = v.yaw; kitSet.visible = true; } function undress() { if (kitSet) kitSet.visible = false; }

  // ---- one physics step ----------------------------------------------------------------------------------------
  function drive(v, h) {
    const l = P(v), stop = l.stops[v.stop], vm = min(l.p.limit(v.s), l.p.limit(v.s + v.v * .6), v.vmax, v.slow || 99), dec = v.truck ? 1.1 : v.kind === 'cyclist' ? 1.4 : 2.4; let want = vm, d = 1e9;
    if (stop) { d = stop.s - v.s; want = min(want, sqrt(max(0, 2 * dec * .75 * (d - .02)))); if (d < .12 || (d < .4 && v.v < .12)) { if (v.v > .02) { v.v = 0; } const first = v.wait === 0; v.wait += h; v.parked = true; if (WORK[stop.k]?.(v, first) ?? true) { v.wait = 0; v.stop++; v.parked = false; } } else v.parked = false; } else v.parked = false;
    const gap = v.gap - (v.block === me ? 1.3 : v.truck ? 1.7 : 1.2); if (v.gap < 1e8) want = min(want, sqrt(max(0, v.blockV * v.blockV + 2 * dec * .8 * max(0, gap)))); if (v.gap < 1e8 && gap < 0) want = 0;
    let a = clamp((want - v.v) / .35, -(v.gap < 1e8 && gap < v.v * v.v / (2 * dec) ? (v.truck ? 4.5 : 7) : dec * 1.5), v.truck ? (v.z > 78.5 ? 1.1 : .6) : v.kind === 'cyclist' ? .7 : 1.7); if (v.parked) a = 0; v.v = max(0, v.v + a * h); if (v.v < .015 && want < .02) v.v = 0; v.a += (a - v.a) * min(1, h * 6); v.gap -= v.gap < 1e8 ? max(0, v.v - v.blockV) * h : 0; v.s += v.v * h; v.lat += clamp(v.latTo - v.lat, -h * 1.1, h * 1.1) * min(1, v.v + (v.slow ? .6 : 0)); v.brake = v.a < -.35 || (v.v < .05 && !v.hazard); v.reverse = !!l.rev && (v.v > .02 || !v.parked); v.dir = l.rev ? -1 : 1;
    v.roll += v.v * h / v.I.r * v.dir; if (v.kind === 'mixer') v.spin += h * (v.st === 'unload' ? -1.5 : .42); v.turn = 0; if (!v.truck) { if (v.turnAt && abs(v.x - v.turnAt) < 24 && v.z > 74) v.turn = -1; } else if (!l.rev) { const k = l.p.k[clamp(floor((v.s + 7) * 2), 0, l.p.n - 1)]; if (v.z > 66 && abs(k) > .03) v.turn = k > 0 ? 1 : -1; }
    if (l.rev ? !stop : v.s >= l.p.len - .6) { if (v.leg < v.legs.length - 1) next(v); else retire(v); } else if (v.leg < v.legs.length - 1 && !stop) next(v);
  }
  function next(v) { v.leg++; const l = P(v); v.s = l.from ?? v.I.L; v.v = 0; v.stop = 0; v.wait = 0; v.gap = 1e9; v.block = null; }
  // who is at the front of the queue; a knot is a queue that ends at its own tail
  const root = (v) => { let b = v.block; for (let i = 0; i < 8 && b && b !== v && b.block; i++) b = b.block; return b; }, knot = (v) => root(v) === v;
  function react(v) { // horn, near misses, impatience
    if (v.v < .06 && v.block && !v.parked) v.stopped += .1; else if (v.v > .5) v.stopped = 0; const b = v.block; if (!b) return;
    if (b === me) { if (!me.warned && v.gap < 9 && v.v > .5 && clock - hornAt > 5) { hornAt = clock; horn(v); } if (v.stopped > 4 && clock - hornAt > 7) { hornAt = clock; horn(v); if (rng() < .5 && v.truck) sim.ui.toast(pick(['You are standing in the truck road. The green line is over there.', 'I can wait. The concrete behind me cannot.', 'Is this a walkway now?']), { title: 'Truck driver', kind: 'warn', icon: 'truck', ms: 3200 }); }
      if (v.v > 1.3 && v.gap < max(1.1, v.v * .55) && clock - missAt > 45) { missAt = clock; hornAt = clock; horn(v); const title = v.truck ? 'A truck braked hard for a person on the road' : v.kind === 'cyclist' ? 'A cyclist swerved for a person on the road' : 'A car braked hard for a person on the street'; bus.emit('near-miss', { kind: 'vehicle', title, vehicle: v.kind }); sim.score?.kpi?.('safety', -2, title); sim.ui.toast('That was close. Walk on the green line and cross where the flagger can see you.', { title: 'Near miss', kind: 'bad', icon: 'warn', ms: 5200 }); } }
    else if (b.person) { if (v.stopped > 6 && !b.moved) { horn(v); b.moved = true; } if (v.stopped > 14) { v.ignore = b; v.ignoreT = clock + 9; b.moved = false; v.stopped = 0; } }
    else if (v.stopped > 14 && knot(v) && (v.prio > b.prio || (v.prio === b.prio && v.id < b.id))) { v.ignore = b; v.ignoreT = clock + 6; v.stopped = 0; }
    else if (v.stopped > 90 && !b.parked && root(v) !== me) { v.ignore = b; v.ignoreT = clock + 8; v.stopped = 0; }
  }
  const horn = (v) => { if (v.kind === 'cyclist') return sim.audio.play('ui-good', { pos: [v.x, 1.2, v.z], volume: .5 }); sim.audio.play(v.truck || v.kind === 'bus' ? 'truck-horn' : 'horn', { pos: [v.x, v.y + 1.4, v.z], volume: v.truck ? .8 : .6 }); };
  function fixed(h) {
    if (!ready) return; clock += h; api.clock = clock; const pl = sim.player; me.on = pl.enabled !== false && !sim.machines?.active; me.x = pl.pos.x; me.z = pl.pos.z; if (pl.pos.y > 1.5 || pl.pos.y < -2) me.on = false; if ((scan += h) >= .1) { scan = 0; near.length = 0; for (const n of sim.npc.list) if (n.shown && n.person && !n.hidden && n.person.pos.z > 40 && n.person.pos.y < 1.2) near.push(n); let z = me.on && inBox(me.x, me.z, ZEBRA); if (!z) me.curb = 0; else if (me.z < 74.7 || me.z > 87.2) z = (me.curb = (me.curb || 0) + .1) < 12; // nobody waits for ever for a person who stands at the curb and looks at his phone
      for (const v of roster) if (v.active) { v.zebra = z; perceive(v); react(v); } }
    for (const v of roster) if (v.active) { v.clock += h; drive(v, h); if (!v.active) continue; const p = place(v, v.s, pose); v.x = p.x; v.y = p.y; v.z = p.z; v.yaw = p.yaw; v.pitch = p.pitch; v.c = p.c; v.sn = p.sn; v.steer += (p.steer - v.steer) * min(1, h * 5);
      const d = hypot(v.x - pl.pos.x, v.z - pl.pos.z), on = d < (v.on ? 46 : 40); if (on !== v.on) { v.on = on; v.body.body.setEnabled(on); if (on) { quat.setFromEuler(eul.set(0, v.yaw, v.pitch)); vec.set(v.x, v.y, v.z); for (const q of [v.body.prev, v.body.cur]) { q.p.copy(vec); q.q.copy(quat); } v.body.body.setTranslation(vec, true); v.body.move(vec, quat); } else v.body.move(PARK); } else if (on) { quat.setFromEuler(eul.set(0, v.yaw, v.pitch)); vec.set(v.x, v.y, v.z); v.body.move(vec, quat); } }
  }

  // ---- who comes when ---------------------------------------------------------------------------------------------
  const minutes = () => sim.time.minutes % 1440, siteOpen = () => { const m = minutes(); return m > 385 && m < 1035 && !(m > 478 && m < 508); }, rush = () => { const m = minutes(); return m < 330 || m > 1350 ? .16 : (m > 390 && m < 560) || (m > 930 && m < 1110) ? 1.35 : 1; };
  const count = (f) => { let n = 0; for (const v of roster) if (v.active && f(v)) n++; return n; }, free = (z, x) => !roster.some((o) => o.active && abs(o.z - z) < 1.6 && abs(o.x - x) < 26);
  function send(kind, o = {}) { const v = byKind(kind); if (!v) return null; if (v.kind === 'flat') v.load = o.load || pick(Object.keys(LOADS)); const M = roads.main, legs = o.through ? [{ p: M, stops: [{ s: M.find(17, WB), k: 'street' }, { s: M.find(-6.5, GATE_A), k: 'gateA' }, { s: roads.out, k: 'cross' }, { s: M.find(63, GATE_B), k: 'gateB' }] }] : truckLegs(kind), at = o.at && o.through && !api.road.oneWay ? [55, 45.1] : o.at, s = at ? legs[0].p.find(at[0], at[1], legs[0].p.find(-6.5, 69)) : 0; return launch(v, legs, max(s, 0), { v: o.at ? 0 : undefined, ...o }); }
  function schedule(dt) {
    if ((nextTruck -= dt) < 0) { nextTruck = R(48, 85); if (!api.task && siteOpen() && count((v) => v.truck && (v.z < 74 || v.x > 0)) < 3 && free(WB, START)) { const m = minutes(), list = api.closed ? (api.road.spur ? ['dump'] : []) : m < 460 ? ['dump', 'flat', 'dump', 'box'] : m > 840 ? ['box', 'bin', 'flat'] : ['mixer', 'flat', 'dump', 'box', 'mixer', 'bin']; for (let i = 0; i < 4 && list.length; i++) if (send(pick(list))) break; } }
    if ((nextCar -= dt) < 0) { nextCar = R(2.2, 7.5) / rush(); if (count((v) => v.car) < (sim.engine.quality?.npcFar < 40 ? 7 : 11)) { const all = roster.filter((v) => v.car && !v.active); if (all.length) { const v = pick(all), r = rng(), k = r < .42 ? 'wb' : r < .82 ? 'eb' : r < .92 ? 'turnN' : 'fromN', p = roads[k]; p.at(0, look); if (free(look.z, look.x)) { v.paint = pick(PAINTS); v.vmax = R(9.6, 12.2); v.turnAt = k === 'turnN' ? 105 : 0; launch(v, [{ p, stops: k === 'fromN' ? [{ s: p.find(115.2, 69), k: 'merge' }] : k === 'turnN' ? [{ s: p.find(104.5, EB), k: 'turn' }] : [] }], 0); } } } }
    if ((nextBike -= dt) < 0) { nextBike = R(14, 40) / rush(); const v = byKind('cyclist'), p = rng() < .5 ? roads.bikeW : roads.bikeE; if (v && minutes() > 330 && minutes() < 1260) { p.at(0, look); if (free(look.z, look.x)) { v.vmax = R(4.3, 6.2); v.coat = pick(['#d6e22a', '#c4472a', '#2c5f8a', '#3a3f45', '#e0dccf', '#7a8f3c']); launch(v, [{ p, stops: [] }], 0); } } }
    if ((nextBus -= dt) < 0) { nextBus = R(95, 150); const v = byKind('bus'); if (v && free(EB, END)) { v.vmax = 9.5; launch(v, [{ p: roads.eb, stops: [{ s: roads.eb.find(-50, EB), k: 'bus' }] }], 0); } }
    if (!api.task && (nextAmb -= dt) < 0) { nextAmb = R(220, 380); ambulance(); } if (!api.task && (nextAir -= dt) < 0) { nextAir = R(480, 800); if (siteOpen()) heli(); }
  }
  WORK.bus = (v, first) => { if (first) sim.audio.play('air-brake', { pos: [v.x, 1, v.z], volume: .5 }); v.latTo = 0; return v.wait > 9; }; WORK.er = (v, first) => { if (first) { v.flash = false; } return v.wait > 40; };
  function ambulance() { const v = byKind('ambulance'); if (!v) return null; launch(v, [{ p: roads.amb, stops: [{ s: roads.amb.find(84.4, -46.6), k: 'er' }, { s: roads.amb.len - 400 - 11 - 5.5, k: 'merge' }] }], roads.amb.find([-210, -250, -180, -280].find((x) => free(EB, x)) ?? -210, EB)); v.flash = true; v.latTo = v.lat = -1.55; v.sirenT = 0; v.back = false; bus.emit('ambulance:inbound', {}); return v; }
  // siren: cars going the same way pull over, oncoming cars keep right, and nobody enters the junction (x 108 to 124) while the ambulance is about to turn left there
  function yieldAll(dt) { const a = roster.find((v) => v.kind === 'ambulance' && v.active); if (a) { if (a.flash) { if ((a.sirenT -= dt) <= 0) { a.sirenT = 10.6; sim.audio.play('siren', { pos: () => [a.x, 1.8, a.z], volume: .7 }); } if (a.z < 73) a.latTo = 0; } else a.latTo = 0; } for (const v of roster) if (v.active && v !== a && (!v.truck || v.z > 78.6)) { const d = a?.flash && v.z > 75 ? a.x - v.x : 1e9, eb = v.c > 0, c = eb && d > -48 && d < 6 && abs(v.sn) < .2; if (c) { v.latTo = v.kind === 'cyclist' ? .55 : .85; v.slow = 3; } else { const opp = d < 25 && d > -60 && v.c < -.8; if (v.kind !== 'bus') v.latTo = opp && v.kind !== 'cyclist' ? .5 : 0; v.slow = opp ? 5 : 0; const j = a?.flash && a.z > 76 && a.x > 30 && a.x < 121 && v.c < -.8 && v.z > 76 ? v.x - v.I.front - 124.5 : -99; if (j > -1 && j < 45) v.slow = max(.04, sqrt(1.6 * max(0, j))); else if (j > -30 && j < 0) v.slow = 0; } } }

  // ---- helicopter ------------------------------------------------------------------------------------------------
  const pad = () => sim.city?.helipad || { x: 50, y: 25.9, z: -45.5 }, airV = { M: new THREE.Matrix4(), spin: 0, clock: 0 };
  function heli() { const a = api.air; if (a.phase !== 'none') return; a.phase = 'called'; a.t = 0; a.eta = 40; bus.emit('helicopter:inbound', { eta: 40 }); const text = 'Helicopter inbound to the hospital pad. Hook up, jib clear of the north side, no slewing until it is down.'; if (sim.machines?.active?.id === 'towercrane' || sim.machines?.active?.id === 'tower-crane') sim.machines.impl.radio('Tess', text, { urgent: 1, seconds: 8 }); else if (sim.zones.active?.exterior !== false && !sim.machines?.active) sim.ui.toast(text, { title: 'Site radio', icon: 'radio', ms: 5600 }); sim.npc.get('rig-tess')?.shown && sim.npc.say('rig-tess', 'Helicopter. Everything stays where it is.', { ms: 4000 }); }
  function fly(dt) {
    const a = api.air; if (a.phase === 'none') return; a.t += dt; airV.clock += dt; const p = pad(), t = a.t, W = a.pos; let rate = 1, bank = 0, nose = 0;
    if (a.phase === 'called') { a.eta = 40 - t; if (t > 16) { a.phase = 'in'; a.t = 0; a.noise = 0; } return; }
    const up = 1.42;
    if (a.phase === 'in') { const u = clamp(t / 24, 0, 1), e = 1 - (1 - u) ** 2.4; W.set(p.x - 190 * (1 - e), p.y + up + 7 + 62 * (1 - smooth(0, .92, u)), p.z - 330 * (1 - e)); if (u >= 1) W.y = p.y + up + 7 * (1 - smooth(24, 30, t)); else W.y = p.y + up + 7 + 62 * (1 - smooth(0, 1, u)); airV.yaw = atan2(330, 190) * -1; nose = .1 * smooth(.45, .9, u) * (1 - smooth(24, 28, t)); bank = .05 * sin(t * .9); if (t > 30.5) { a.phase = 'down'; a.t = 0; bus.emit('helicopter:landed', {}); } }
    else if (a.phase === 'down') { W.set(p.x, p.y + up, p.z); rate = t < 8 ? 1 - t * .06 : t > 48 ? .52 + (t - 48) * .06 : .52; if (t > 56) { a.phase = 'out'; a.t = 0; a.noise = 0; } }
    else { const u = clamp((t - 5) / 22, 0, 1), e = u ** 2; W.set(p.x + 60 * e, p.y + up + 9 * smooth(0, 6, t) + 85 * e, p.z - 380 * e); airV.yaw += clamp(PI / 2 - .16 - airV.yaw, -dt * .6, dt * .6); nose = -.16 * smooth(0, .3, u); if (t > 27) { a.phase = 'none'; W.set(0, -200, 0); bus.emit('helicopter:clear', {}); return; } }
    if (a.phase !== 'down' && (a.noise -= dt) <= 0) { a.noise = 13; sim.audio.play('helicopter', { pos: () => W, volume: 1 }); } airV.spin += dt * 34 * rate; airV.M.compose(W, quat.setFromEuler(eul.set(bank, airV.yaw, nose)), one); fleet.drawAir(airV);
  }

  // ---- drawing -------------------------------------------------------------------------------------------------------
  const F = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, steer: 0 };
  function update(dt) {
    if (!ready) return; const cam = sim.camera, c = cam.position, back = (1 - clamp(ph.alpha, 0, 1)) / 60, night = (sim.sky?.night ?? 0) > .25 || minutes() < 420 && (sim.sky?.day ?? 1) < .5; schedule(sim.ui.blocking ? 0 : dt); yieldAll(dt); cam.updateMatrixWorld(); frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let truck = null, td = 70, rev = null, rd = 80; const under = c.y < -.8 && sim.zones.active && !sim.zones.active.exterior;
    if (!under) for (const v of roster) { if (!v.active) continue; const d = hypot(v.x - c.x, v.z - c.z); if (v.truck || v.kind === 'bus') { if (d < td) { td = d; truck = v; } if (v.reverse && d < rd) { rd = d; rev = v; } } ball.center.set(v.x + v.c * 2, v.y + 1.5, v.z + v.sn * 2); ball.radius = v.truck || v.kind === 'bus' ? 8 : 4; if (d > 330 || !frustum.intersectsSphere(ball)) continue; place(v, v.s - v.v * back, F); v.M.compose(vec.set(F.x, F.y, F.z), quat.setFromEuler(eul.set(0, F.yaw, F.pitch)), one); v.night = night; fleet.draw(v, d < 120); }
    fly(sim.ui.blocking ? 0 : dt); fleet.flush(); api.drawPaddle?.(dt);
    if (heap) { heapT += dt; if (heapT > 150 && heapAmt > 0 && !spur) heapAmt = max(0, heapAmt - dt * .03); heap.visible = heapAmt > .03; heap.scale.set(.6 + heapAmt * .4, max(.05, heapAmt), .6 + heapAmt * .4); }
    // two loops for the whole fleet: the nearest engine and the nearest backup alarm
    if (truck) { const o = { pos: [truck.x, truck.y + 1.1, truck.z], load: clamp(.12 + max(0, truck.a) * .8 + truck.v * .07 + (truck.kind === 'mixer' && truck.st ? .5 : 0) + (truck.st === 'tip' ? .5 : 0), 0, 1), volume: .55 }; if (!engine) engine = sim.audio.loop('truck', o); else engine.set(o); } else if (engine) { engine.stop(.6); engine = null; }
    if (rev) { const o = { pos: [rev.x - rev.c * 2, rev.y + .9, rev.z - rev.sn * 2], volume: .55 }; if (!alarm) alarm = sim.audio.loop('backup-alarm', o); else alarm.set(o); } else if (alarm) { alarm.stop(.05); alarm = null; }
  }

  // ---- set up --------------------------------------------------------------------------------------------------------
  for (const [k, o] of [['flat', { paint: '#1f4a78', load: 'rebar' }], ['flat', { paint: '#9a2a20', load: 'board' }], ['box', { paint: '#f0efe9' }], ['mixer', { paint: '#17606c' }], ['mixer', { paint: '#e9e6dc' }], ['dump', { paint: '#c9851c' }], ['dump', { paint: '#2b4d3a' }], ['bin', { paint: '#3a4046' }], ['ambulance', { prio: 4, vmax: 14 }], ['bus', { prio: 2 }]]) add(k, o);
  for (const k of ['sedan', 'suv', 'pickup', 'sedan', 'van', 'suv', 'sedan', 'suv', 'pickup', 'van', 'sedan']) { const v = add(k, { prio: 2 }); v.car = true; } for (const p of ['#c23b22', '#20262b', '#3c7d8c', '#e4b400']) add('cyclist', { paint: p, prio: 2 });
  sim.scene.add(fleet.root);
  const zone = { id: 'traffic', name: 'Riverside Drive', blurb: 'Street and gates', exterior: true, lazy: false, drawDistance: 200, build(k, s) { const x = buildScenery(k, s, H); for (const d of DEFICIENCIES) k.deficiency({ ...d }); zone.extra = [x.set, x.heap]; kitSet = x.set; heap = x.heap; kitSet.visible = heap.visible = false; } }; sim.zones.define(zone);
  Object.assign(api, { fixed, update, send, H, callAmbulance: () => ambulance() || roster.find((v) => v.kind === 'ambulance' && v.active), callHelicopter: heli, launch, retire, truckLegs, roads, horn, people, CROSS, counts: () => ({ active: count(() => true), trucks: count((v) => v.truck), bodies: count((v) => v.on), calls: fleet.calls }), unloading: () => roster.find((v) => v.active && (v.st === 'unload' || v.st === 'tip')) || null, clearSite() { for (const v of roster) if (v.active && v.truck) retire(v); bay = spur = null; undress(); } });
  notes(sim, api, H); addFlagger(sim, api, H);
  const begin = () => { if (ready) return; try { survey(); ready = true; } catch (e) { sim.fault?.('traffic roads', e); return; }
    // the day is already running when the player walks in
    if (siteOpen() && !api.closed) { const v = send('flat', { load: 'rebar' }); const legs = v.legs; v.leg = min(1, legs.length - 1); v.s = legs[v.leg].stops[0].s - (legs[v.leg].rev ? .1 : 6); v.stop = 0; v.v = 0; bay = v; const w = send('mixer', { at: [-6.5, 66.5] }); if (w) w.v = 1; }
    for (const [k, u] of [['wb', .42], ['wb', .3], ['eb', .5], ['eb', .62], ['wb', .7]]) { const v = pick(roster.filter((q) => q.car && !q.active)); if (v) { v.paint = pick(PAINTS); v.vmax = R(9.6, 12.2); launch(v, [{ p: roads[k], stops: [] }], roads[k].len * u); } } const b = byKind('cyclist'); b.vmax = 5; launch(b, [{ p: roads.bikeW, stops: [] }], roads.bikeW.len * .36); };
  // colliders can only be found after the physics has stepped, so the road survey waits for two steps
  let tries = 0, from = -1; bus.on('boot:ready', () => { from = ph.steps; }); const lateStart = () => { if (from >= 0 ? ph.steps - from >= 2 : ++tries > 90) begin(); }; const f0 = api.fixed; api.fixed = (h) => { if (!ready) lateStart(); f0(h); };
  return api;
}
