// Material and personnel hoist (Upright Access) on the south face. Geometry in hoist_mesh.js, floor panel and paper work in hoist_ui.js,
// jobs in hoist_tasks.js.
//
// The car is a kinematic body that the player walks on and rides. Doors are bodies of their own that lift straight up. Nothing moves unless the
// whole safety chain is closed: both car doors, the base gate and the landing gates of facade.js. That chain is the lesson of the machine.
//   sim.hoist.call('l4')          send the car to a floor            sim.hoist.aboard        is the player in the car
//   sim.hoist.S                   live state { y, v, at, phase, queue, fault, ... }          sim.hoist.reset('l1')   put the car somewhere at once
//   sim.hoist.startFault()        a landing gate is propped open on Level 4 and the car is dead; clearFault() ends it. Pulling the lumber out by hand
//                                 (interact 'hoist-prop-l4') reports machine:task { machine:'material-hoist', task:'interlock' } like the seated job does.
import * as THREE from '../../vendor/three.js';
import { CAR, DOOR, MAST, FENCE, FLOORS, Y, RATED, PANEL_Z, hxCable, buildCar, buildGate, buildCable, buildProp, buildGround } from './hoist_mesh.js';
import { createHoistUi } from './hoist_ui.js';
import { createHoistTasks } from './hoist_tasks.js';
import { DEFICIENCIES, OP, people, readables } from './hoist_people.js';
export { DEFICIENCIES };

export const VMAX = 1.1, ACC = .62, DOOR_V = .85;                              // m/s, m/s2, door travels per second
const clamp = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v)), TOP = Y('l6') + .18, FAULT_LIFT = .45;
let hoist = null;
export default {
  id: 'hoist',
  init(sim) {
    hoist = createHoist(sim); sim.hoist = hoist; sim.machines.add(hoist.machine);
    sim.zones.define(hoist.zone = { id: 'hoist', name: 'Hoist', blurb: 'One car for every floor', exterior: true, lazy: false, drawDistance: 220, chunk: [Infinity, Infinity], bounds: { min: [-2.5, -.5, 36.62], max: [29.2, 29.5, 41.6] }, ambience: 'site',
      build(k) { buildGround(k, sim); for (const d of DEFICIENCIES) k.deficiency(d); people(k, sim, hoist); readables(k, sim, hoist); hoist.zone.extra = hoist.parts; } });
    sim.bus.on('boot:ready', () => { if (!sim.knowledge.topics.has(TOPIC.id)) sim.knowledge.addTopic(TOPIC); }); // only when the knowledge base brings no page of its own
  },
  fixed(dt) { hoist.fixed(dt); },
  update(dt) { hoist.update(dt); },
};

function createHoist(sim) {
  const ph = sim.physics, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  // y = height of the car floor, open = 0..1 door travel, load in kg including people
  const S = { y: 0, v: 0, at: 'l1', phase: 'open', open: 1, base: 1, queue: [], manual: false, lever: 0, estop: false, load: 0, held: 0, fault: null, aboard: false, idle: 0, trips: 0, dead: '' };
  // ---- bodies and pictures ---------------------------------------------------------
  const car = buildCar(sim), doorN = buildGate(sim, DOOR.nw, '#f2c40f', 'KEEP HANDS CLEAR'), doorW = buildGate(sim, DOOR.ww, '#f2c40f', 'KEEP HANDS CLEAR'), gate = buildGate(sim, DOOR.ww + .02, '#f0641e', 'CAR NOT HERE'), cable = buildCable(sim), prop = buildProp(sim), screen = createScreen(sim);
  prop.position.set(17, Y('l4'), 36.5); prop.visible = false; cable.position.set(CAR.x + hxCable.x, .3, CAR.z + hxCable.z); car.add(screen.mesh); const parts = [car, doorN, doorW, gate, cable, prop, screen.base];
  const { hx, hz, roof } = CAR, wall = (x0, z0, x1, z1, h = roof) => ({ box: [Math.max(.03, Math.abs(x1 - x0) / 2), h / 2, Math.max(.03, Math.abs(z1 - z0) / 2)], at: [(x0 + x1) / 2, h / 2, (z0 + z1) / 2] }), n0 = DOOR.nx - DOOR.nw / 2, n1 = DOOR.nx + DOOR.nw / 2, w0 = DOOR.wz - DOOR.ww / 2, w1 = DOOR.wz + DOOR.ww / 2, q90 = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2);
  const kin = ph.kinematic(car, { pos: V(CAR.x, 0, CAR.z), platform: true, tag: 'hoist-car', info: { surface: 'metal' }, colliders: [{ box: [hx, .06, hz + .04], at: [0, -.06, -.04], friction: 1 }, { box: [hx, .04, hz], at: [0, roof + .04, 0] }, wall(-hx, hz - .03, hx, hz - .03), wall(hx - .03, -hz, hx - .03, hz), wall(-hx + .03, -hz, -hx + .03, w0), wall(-hx + .03, w1, -hx + .03, hz), wall(-hx, -hz + .03, n0, -hz + .03), wall(n1, -hz + .03, hx, -hz + .03), { box: [.12, .25, .31], at: [hx - .12, 1.25, PANEL_Z] }] });
  const leaf = (obj, w, q, y = 0, x = 0, z = 0) => ph.kinematic(obj, { pos: V(x, y, z), quat: q, tag: 'hoist-gate', colliders: [{ box: [w / 2, DOOR.h / 2, .03], at: [0, DOOR.h / 2, 0] }] });
  const bN = leaf(doorN, DOOR.nw, null, 0, CAR.x + DOOR.nx, CAR.z + DOOR.nz), bW = leaf(doorW, DOOR.ww, q90, 0, CAR.x + DOOR.wx, CAR.z + DOOR.wz), bB = leaf(gate, DOOR.ww, q90, 0, FENCE.x0, CAR.z + DOOR.wz);
  const p = V(), ease = (k) => k * k * (3 - 2 * k);
  let shownY = null, shownO = null, shownB = null;
  function place() { // bodies follow the numbers; nothing is sent to the physics while the car stands still
    const o = ease(S.open) * DOOR.lift, w = S.at === 'l1' ? o : 0, b = ease(S.base) * DOOR.lift;
    if (S.y !== shownY) kin.move(p.set(CAR.x, S.y, CAR.z)); if (S.y !== shownY || o !== shownO) { bN.move(p.set(CAR.x + DOOR.nx, S.y + o, CAR.z + DOOR.nz)); bW.move(p.set(CAR.x + DOOR.wx, S.y + w, CAR.z + DOOR.wz), q90); } if (b !== shownB) bB.move(p.set(FENCE.x0, MAST.base + b, CAR.z + DOOR.wz), q90); shownY = S.y; shownO = o; shownB = b;
  }

  // ---- who is on it, who is in the way ------------------------------------------------
  const pl = sim.player, inCar = (q, m = 0) => Math.abs(q.x - CAR.x) < hx - .05 + m && Math.abs(q.z - CAR.z) < hz - .02 + m && q.y > S.y - .45 && q.y < S.y + 2.2;
  const inGate = () => { const q = pl.pos; if (!pl.enabled || Math.abs(q.y - S.y) > .9) return false; return (q.x > CAR.x + n0 - .3 && q.x < CAR.x + n1 + .3 && q.z > 36.32 && q.z < CAR.z + DOOR.nz + .36) || (S.at === 'l1' && Math.abs(q.z - CAR.z) < DOOR.ww / 2 + .25 && q.x > FENCE.x0 - .36 && q.x < CAR.x + DOOR.wx + .36); };
  function weigh() { let kg = 90; if (S.aboard || S.manual) kg += 95; for (const it of sim.props.active) { const q = it.pos(); if (inCar(q)) kg += it.body.mass(); } for (const id of riders) { const n = sim.npc.get(id); if (n && !n.hidden && inCar(n.pos)) kg += 95; } S.load = kg; }
  const riders = [];

  // ---- landing gates, shared with facade.js -----------------------------------------------
  const F = () => sim.facade, gk = (id) => F()?.gates?.get(id)?.k ?? 0, setGate = (id, v) => { if (S.fault?.at !== id) F()?.setGate?.(id, v); };
  const shut = (id) => { const g = F()?.gates?.get(id); return !g || g.k < .04; };
  // The chain, in the order the wire runs. The first open contact is the one that stops the car.
  function broken() {
    if (S.estop) return 'Emergency stop is pushed in'; if (S.open > .01) return 'Car gate is open'; if (S.base > .01) return 'Base gate is open'; if (S.load > RATED) return `Overload: ${Math.round(S.load)} kg`;
    for (const id of FLOORS) if (!shut(id)) return `Landing gate open${S.aboard || S.manual ? '' : ' at ' + id.toUpperCase()}`; return '';
  }

  // ---- movement ----------------------------------------------------------------------
  function arrive(id) { S.y = Y(id); S.v = 0; S.at = id; S.phase = 'open'; S.trips++; S.idle = 0; if (S.queue[0] === id) S.queue.shift(); setGate(id, true); sound('bell'); sim.bus.emit('hoist:arrive', { level: id, aboard: S.aboard }); }
  const near = () => FLOORS.reduce((a, b) => (Math.abs(Y(b) - S.y) < Math.abs(Y(a) - S.y) ? b : a));
  function call(id, o = {}) {
    if (!FLOORS.includes(id)) return false; if (S.fault && !o.force) { sim.audio.play('ui-bad'); return false; }
    if (S.phase === 'open' && S.at === id) { S.queue.length = 0; return true; } if (o.first) S.queue = [id, ...S.queue.filter((x) => x !== id)].slice(0, 6); else if (!S.queue.includes(id)) S.queue.push(id); if (o.only) S.queue = [id]; S.byPlayer = o.auto ? S.byPlayer : true; return true;
  }
  function drive(to, dt) { // velocity ramps up, holds, and lands on the floor without a bump
    const d = to - S.y, v = Math.sign(d) * Math.min(VMAX, Math.sqrt(2 * ACC * .8 * Math.abs(d)) + .012); S.v += clamp(v - S.v, -ACC * dt * (Math.abs(v) < Math.abs(S.v) ? 2 : 1), ACC * dt * (Math.abs(v) < Math.abs(S.v) ? 2 : 1)); const n = S.y + S.v * dt; if ((to - n) * d <= 0 || Math.abs(to - n) < .003) { S.y = to; return true; } S.y = n; return false;
  }
  function fixed(dt) {
    S.aboard = pl.enabled && inCar(pl.pos); const under = pl.enabled && Math.abs(pl.pos.x - CAR.x) < hx && Math.abs(pl.pos.z - CAR.z) < hz && pl.pos.y < S.y - .5 && pl.pos.y > S.y - 2.6;
    const opening = S.phase === 'open', want = opening ? 1 : 0, was = S.y;
    if (want < S.open && S.boarding > 0) S.held = 0; else if (want < S.open && inGate()) { S.held += dt; if (S.held > .4) { S.held = -3; sound('shout'); sim.ui.toast(S.aboard ? 'Step in, away from the gate. The operator will not shut it on you.' : 'You are standing in the gateway. Step on or step back.', { kind: 'warn' }); } } else { if (S.held < 0) S.held = Math.min(0, S.held + dt); else S.held = 0; S.open = clamp(S.open + Math.sign(want - S.open) * DOOR_V * dt, opening ? S.open : want, opening ? 1 : S.open); }
    S.base = S.at === 'l1' ? S.open : Math.max(0, S.base - DOOR_V * dt);
    if (S.manual) { // lever in hand
      const go = Math.abs(S.lever) > .05 && !under ? S.lever * VMAX : 0, why = go || S.v ? broken() : ''; S.dead = go ? why : ''; const v = why ? 0 : go, k = ACC * dt * (Math.abs(v) < Math.abs(S.v) ? 1.8 : 1), slow = Math.sqrt(2 * ACC * Math.max(0, S.v > 0 ? TOP - S.y : S.y)) + .01; S.v += clamp(clamp(v, -Math.max(slow, .01), Math.max(slow, .01)) - S.v, -k, k); if (S.dead) S.v = 0; if (Math.abs(S.v) < .004 && !go) S.v = 0;
      S.y = clamp(S.y + S.v * dt, 0, TOP); if (S.y <= 0 || S.y >= TOP) S.v = S.y <= 0 ? Math.max(0, S.v) : Math.min(0, S.v); if (S.v) { S.phase = 'run'; S.at = null; } const f = near(); if (!S.v && S.phase === 'run') S.at = Math.abs(Y(f) - S.y) < .06 ? f : null;
    } else if (S.phase === 'open') { if (S.queue.length) { if (S.queue[0] === S.at) S.queue.shift(); else if (S.open >= 1 || S.idle > .5) { S.phase = 'shut'; S.idle = 0; if (S.at) setGate(S.at, false); } } else if (S.at) S.idle += dt; }
    else if (S.phase === 'shut') { const why = broken(); if (!S.queue.length) { S.phase = 'open'; if (S.at) setGate(S.at, true); } else if (!why) { S.phase = 'run'; S.from = S.at; S.at = null; S.dead = ''; sound('bell'); sim.bus.emit('hoist:depart', { from: S.from, to: S.queue[0], aboard: S.aboard }); } else if (S.open < .01) S.dead = why; }
    else if (S.phase === 'run') { const to = S.queue[0] || near(), why = broken(); if (why || (under && S.v < 0)) { S.v = 0; S.dead = why || 'Somebody is under the car'; } else { S.dead = ''; if (drive(Y(to), dt)) arrive(to); } }
    place();
    // never leave a rider behind: if anything ever separates the player from the floor, put them back on it
    if (S.aboard && S.y !== was && pl.pos.y < S.y - .28) pl.teleport(pl.pos.x, S.y + .04, pl.pos.z, pl.yaw, pl.pitch);
  }

  // ---- things that happen by themselves --------------------------------------------------
  const rand = sim.rng('hoist-service'); let wait = 14, tick = 0, told = 0, motor = null; const P = V();
  const sound = (name, o) => sim.audio.play(name === 'bell' ? 'hoist-bell' : name, { at: P.set(CAR.x, S.y + 1.2, CAR.z), ...o });
  function service() { // between calls the operator keeps working: people up, empties down
    if (S.manual || S.fault || S.queue.length || S.phase !== 'open' || S.aboard || sim.machines.active) { return; } const q = pl.pos, close = Math.abs(q.y - S.y) < 1 && Math.hypot(q.x - 16.4, q.z - (S.at === 'l1' ? CAR.z : 35.8)) < 6.5; if (close) { S.idle = Math.min(S.idle, wait - 7); return; }
    if (S.idle < wait) return; wait = 13 + rand() * 12; const up = ['l6', 'l4', 'l5', 'l3', 'l6', 'l4']; call(S.at === 'l1' ? (rand() < .4 && api.fetch?.()) || up[rand() * up.length | 0] : rand() < .72 ? 'l1' : (rand() < .6 && api.fetch?.()) || up[rand() * up.length | 0], { auto: true }); S.byPlayer = false;
  }
  // the landing gate answers to anything flat at floor height, and the car roof is flat too: keep every gate shut except the one the car floor is level with
  const gateFix = () => { const gates = F()?.gates; if (!gates) return; for (const [id, g] of gates) { if (S.fault?.at === id) { if (Math.abs(g.want - FAULT_LIFT) > .01) g.want = FAULT_LIFT; } else if (g.want > 0 && !(S.at === id && S.phase === 'open') && g.car && Y(id) > S.y - .5 && Y(id) < S.y + 5) g.want = 0; } };
  const lang = (id) => (id ? id.toUpperCase() : '');
  function update(dt) {
    gateFix(); if ((tick += dt) > .25) { api.step?.(tick); tick = 0; weigh(); service(); calls(); screen.draw(S, near()); }
    const y = car.position.y; cable.scale.y = Math.max(.05, y - .4); const n = Math.abs(S.v) / VMAX; if (n > .02 && sim.camera.position.distanceToSquared(car.position) < 4900) { motor ||= sim.audio.loop('hoist-car', { volume: 0, at: car.position }); motor.set?.({ volume: .12 + n * .4, rate: .7 + n * .35, at: car.position }); } else if (motor) { motor.stop(); motor = null; }
    const op = sim.npc.get('hoist-op'); if (op) { op.hidden = S.manual; op.pos.set(CAR.x + OP[0], y, CAR.z + OP[1]); } for (const id of riders) { const r = sim.npc.get(id); if (r && r.riding) r.pos.set(CAR.x + r.riding[0], y, CAR.z + r.riding[1]); }
    if (S.aboard && S.dead && S.phase !== 'open' && !S.manual && sim.elapsed - told > 9) { told = sim.elapsed; sim.ui.toast(`${S.dead}. The car will not move until it is shut.`, { kind: 'warn', title: 'Interlock' }); }
    ui.update(dt);
  }

  // ---- call points: one per landing and one at the base gate ---------------------------------
  const points = [];
  function calls() { for (const c of points) { const coming = S.queue.includes(c.level), d = Math.abs(S.y - Y(c.level)); c.def.label = S.fault ? 'Call the hoist' : coming ? `Hoist coming, ${Math.max(3, Math.round(d / VMAX + 4))} s` : 'Call the hoist'; } }
  for (const id of FLOORS) { const w = { level: id }; w.def = { id: 'hoist-call-' + id, at: [16.35, Y(id) + 1.25, 36.1], r: 2.5, fov: .3, priority: 1.5, icon: 'up', label: 'Call the hoist', when: () => !(S.at === id && S.phase === 'open') && Math.abs(pl.pos.y - Y(id)) < 1.2 && pl.pos.z < 36.7, use: () => press(id) }; points.push(w); sim.interact.add(w.def); }
  { const w = { level: 'l1' }; w.def = { id: 'hoist-call-base', at: [14.55, 1.2, 39.2], r: 2.6, fov: .3, priority: 1.5, icon: 'up', label: 'Call the hoist', when: () => !(S.at === 'l1' && S.phase === 'open') && pl.pos.y < 1 && pl.pos.z > 36.7 && pl.pos.x < 15, use: () => press('l1') }; points.push(w); sim.interact.add(w.def); }
  function press(id) {
    sound('ui-tap'); if (S.fault) { sim.ui.toast('No answer from the car. The safety circuit is open: one of the landing gates is not shut. Walk the landings and find it.', { kind: 'warn', title: 'Hoist is dead', ms: 7000 }); sim.score?.learn?.(TOPIC.id); return; }
    if (S.queue.includes(id)) { sim.ui.toast('Already on its way. Pressing again does not make it faster. Everybody tries.'); return; } call(id, { first: !S.byPlayer }); const s = Math.round(Math.abs(S.y - Y(id)) / VMAX + 5); sim.ui.toast(`Car is at ${lang(S.at || near())}. About ${s} seconds. Stand back from the gate.`); calls();
  }
  sim.interact.add({ id: 'hoist-panel', at: () => (S.aboard ? P2.copy(pl.pos).setY(pl.pos.y + 1.4) : null), r: 3, fov: -2, priority: 6, label: 'Hoist panel', icon: 'up', when: () => S.aboard, use: () => ui.panel() }); const P2 = V();
  sim.interact.add({ id: 'hoist-prop-l4', at: () => P3.set(17.2, Y(S.fault?.at || 'l4') + .7, 36.3), r: 2.6, priority: 5, label: 'Pull the two-by-four out', icon: 'hand', when: () => !!S.fault && prop.visible && Math.abs(pl.pos.y - Y(S.fault.at)) < 1.2, use: () => { const foot = !sim.machines.active, { t0, at } = S.fault; clearFault(); sound('lumber-drop'); if (foot) onFoot(t0, at); } }); const P3 = V();
  function onFoot(t0, at) {
    const h = sim.ui.h; sim.score?.learn?.(TOPIC.id); sim.score?.kpi?.('safety', 2, 'Found the propped landing gate'); sim.bus.emit('machine:task', { machine: 'material-hoist', task: 'interlock', score: 100, done: true, onFoot: true, seconds: Math.round(sim.elapsed - (t0 || sim.elapsed)) });
    sim.ui.modal({ title: 'Gate shut, circuit closed', kicker: `Level ${at[1]} landing`, body: [h('p', null, 'The gate drops, the switch clicks and the green light comes back on in the car. Somebody ran an air hose through the landing and stood a two-by-four under the gate so it would stay up.'), h('p', null, `It stopped forty people from getting to work. It also left a hole in the edge of the floor with a ${Math.round(Y(at))} m drop behind it. The dead hoist was the good part.`), h('p', null, 'Next: find whose hose it is, give them a proper way to run it, and tell the crew why the wire is never the fix.')] });
  }
  function startFault(at = 'l4') { S.fault = { at, t0: sim.elapsed }; S.queue.length = 0; prop.visible = true; prop.position.y = Y(at); if (S.phase === 'open' && S.at === at) reset('l1'); return S.fault; }
  function clearFault() { const f = S.fault; if (!f) return; S.fault = null; prop.visible = false; S.dead = ''; const g = F()?.gates?.get(f.at); if (g) g.want = S.at === f.at && S.phase === 'open' ? 1 : 0; sound('gate'); }
  function reset(id = 'l1', o = {}) { const rider = S.aboard ? pl.pos.clone().sub(P2.set(0, S.y, 0)) : null; if (S.at) setGate(S.at, false); S.y = Y(id); S.v = 0; S.queue.length = 0; S.at = id; S.phase = o.shut ? 'closed' : 'open'; S.open = o.shut ? 0 : 1; S.base = id === 'l1' ? S.open : 0; S.idle = 0; S.dead = ''; if (!o.shut) { setGate(id, true); sim.bus.emit('hoist:arrive', { level: id, aboard: !!rider, reset: true }); } shownY = shownO = shownB = null; place(); if (rider) pl.teleport(rider.x, S.y + .04, rider.z, pl.yaw, pl.pitch); }

  const api = { S, zone: null, parts, car, call, press, reset, startFault, clearFault, broken, near, riders, weigh, CAR, FLOORS, get y() { return S.y; }, get level() { return S.at; }, get aboard() { return S.aboard; }, get moving() { return S.v !== 0; }, fixed, update, sound };
  const ui = createHoistUi(sim, api); api.ui = ui; api.machine = createHoistTasks(sim, api); place(); return api;
}

// Floor display, one picture shown in the car and over the base gate
function createScreen(sim) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }); mat.name = 'hoist-display'; let was = '';
  const plane = (w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat), mesh = plane(.26, .13), base = plane(.5, .25); mesh.position.set(CAR.hx - .175, 1.4, PANEL_Z + .06); mesh.rotation.y = -Math.PI / 2; base.position.set(FENCE.x0 - .11, 2.93, CAR.z); base.rotation.y = -Math.PI / 2;
  return { mesh, base, draw(S, near) { const s = `${near.toUpperCase()}|${S.fault || S.estop ? 'X' : S.v > .02 ? 'U' : S.v < -.02 ? 'D' : '-'}`; if (s === was) return; was = s; const [l, d] = s.split('|'); g.fillStyle = '#0d1210'; g.fillRect(0, 0, 128, 64); g.fillStyle = d === 'X' ? '#ff4a2e' : '#ffb21f'; g.font = '800 50px "Barlow Condensed", Arial'; g.textBaseline = 'middle'; g.fillText(l, 14, 35); g.beginPath(); if (d === 'U') { g.moveTo(84, 44); g.lineTo(100, 18); g.lineTo(116, 44); } else if (d === 'D') { g.moveTo(84, 20); g.lineTo(100, 46); g.lineTo(116, 20); } else if (d === 'X') g.rect(84, 28, 32, 9); g.fill(); tex.needsUpdate = true; } };
}

const TOPIC = {
  id: 'machine-material-hoist', kind: 'machine', title: 'Material and personnel hoist', summary: 'A rack and pinion elevator on the outside of the building. It carries people and pallets to every floor until the real elevators work.',
  body: [{ h: 'How it climbs', p: 'A toothed rack is bolted to the mast. Motors on the car turn pinions that walk up the rack. There is no rope. A separate pinion turns the overspeed safety device, which grips by itself if the car ever drops too fast.' }, { h: 'What holds it up', p: 'The mast stands on a concrete base and is tied back to a slab at regular heights. The top section has no rack, so the car cannot climb off the end.' }, { h: 'The interlock', p: 'Every gate has a switch, and all the switches are wired in one chain. One open gate anywhere, on the car, at the base or on a landing, and the car is dead. That is why the first question is always which gate, never which wire.' }, { h: 'Running it as a manager', list: ['People first: get every crew to its floor before starting time', 'Then what the critical work is waiting for', 'Bulk material and garbage outside the peaks', 'One name, one floor and one time for each booking', 'A crew at the landing to pull the load off, or the car waits'] }],
  watchFor: ['A landing gate tied or propped open', 'People riding with material', 'Loads without a weight ticket', 'Material left in the landing'], relatesTo: ['trade-hoist', 'trade-labour', 'trade-crane-rigging'], seeAt: [13, -.15, 38.5], levels: ['l1', 'l2', 'l3', 'l4', 'l5', 'l6'],
};
