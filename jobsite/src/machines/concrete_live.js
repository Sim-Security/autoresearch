// Pour 14 on its real day. The clock decides what the site looks like: the pump in the corner until Thursday, the pour on the south road and the Level 6 deck
// from 04:30 to noon, a finished slab under curing blankets after that. The only thing kept is the day itself: a "cancel" in the superintendent's go or no go
// moves the pour to Tuesday 13 October. So a saved game comes back right without storing anything about the pour.
// sceneAt() is a plain function of day and minutes. The three practice seats borrow the same pump and deck through sim.concrete.setStage().
import * as THREE from '../../vendor/three.js';
import { LEVELS, GRADE } from '../config.js';
import { MIXER, LEGS } from './concrete_mesh.js';
import { PARKED, SETUP, WASHER, TRUCKS } from './concrete_rig.js';

const { min, max, abs, hypot, sin, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), Y = LEVELS.l6.y, D = Y - .3, TOP = Y + 4.55;
export const FIRST = 3, LATE = 8; // Thursday 8 October, and the next dry morning
// When each bay is filled, in minutes of the day. Walt's bucket does the first two, the boom the other four
const FILL = [[300, 385], [385, 470], [445, 495], [500, 550], [550, 600], [600, 645]], START = 270, FOLD = 690, OVER = 720, SET = 1080;
export function sceneAt(day, minutes, pour = FIRST) {
  const t = (day - pour) * 1440 + minutes; if (t < START) return { name: 'tuesday' };
  if (t >= OVER) return { name: 'done', wet: t < SET, covers: t >= SET && t < 8 * 1440, fill: [1, 1, 1, 1, 1, 1] };
  const fill = FILL.map(([a, b]) => clamp((t - a) / (b - a))), bay = fill.findIndex((f, i) => i > 1 && f > 0 && f < 1); return { name: 'pour', fill, bay, open: 1 - clamp((t - 675) / (FOLD - 675)), t };
}

// Jobs that are about the open deck: while one runs, the deck is open whatever day it is
const DECK = new Set(['l6-chairs', 'l6-lap-short', 'l6-cover-edge', 'l6-sleeve-missing', 'l6-conduit-bunched', 'l6-debris', 'l6-bulkhead', 'l6-joint-congested', 'l6-form-gap', 'l6-oil-rebar', 'l6-bar-tag', 'l6-sleeve-drawing', 'l6-laser']);
const GONE = ['l6-bar-tag', 'l6-sleeve-drawing', 'l6-laser'];
// Where people stand once the deck is full of concrete: [x, y, z, yaw, anim, what they say during the pour, what they say afterwards]
const SPOT = {
  'rebar-kofi': [31.7, Y, 21.6, -90, 'idle', 'Every bar in there is mine, and in an hour nobody will ever see it again.', 'Not one chair moved. My crew is back in the yard, bending column steel for seven.'],
  'rig-tess': [31.4, Y, 12.6, -60, 'signal', null, null],
  'l6-plumb': [31.5, Y, 6.2, -90, 'idle', 'I count my sleeves again while they pour. A sleeve that floats is a core drill later.', 'Twelve sleeves, twelve holes, all where I left them.'],
  'concrete-operator': [32.3, Y, 30.4, -90, 'operate', 'Four sections, one thumb each. Do not talk to me while the hose is over people.', null],
  'concrete-oiler': [29.6, GRADE, 40.6, 180, 'point', 'I watch the hopper and the legs. She watches the hose. Stay behind the cones.', null],
  'concrete-driver': [19.8, GRADE, 40.7, 180, 'idle', 'Eight cubes, ten minutes, and back to the plant before the bridge fills up.', null],
};

export function createLive({ sim, rig, api, k, pour }) {
  const road = [], corner = [], moved = [], off = [], fwd = new THREE.Vector3(), S = { x: 38.5, z: 19.6, cur: 0, load: 24, first: true }; let scene = { name: 'tuesday' }, key = 'tuesday', was = '', wait = 0, slow = 0, wetAt = -99, hold = '', ready = null, floor = null, covers = null, crew = false, asked = '', need = false, hello = 0;
  const l6 = () => sim.zones.get('l6'), P14 = () => sim.pour14, day = () => sim.state.get('pour14.day') || FIRST, inside = (x, z) => { const a = P14()?.area; return !!a && x > a[0] && x < a[2] && z > a[1] && z < a[3]; };

  // ---- solid shapes: the parked ones exist already (the caller hands them over), these are the ones on the road ----
  (function solids() {
    const TAG = { tag: 'pour' }, n = k.colliders.length, g = (x, z) => sim.terrain?.height?.(x, z) ?? GRADE;
    k.at(SETUP.x, GRADE, SETUP.z, SETUP.yaw, () => { k.collider(1.0, .3, 0, 6.3, 2.7, 2.5, TAG); k.collider(-6.2, .3, 0, 8.6, 1.8, 2.45, TAG); k.collider(-5.2, 3.1, 0, 15.6, 1.2, 1.7, TAG); for (const [, , x, z] of LEGS) k.collider(x, 0, z, .7, 1.2, .7, TAG); });
    for (const [x, z, yaw] of TRUCKS.pour) k.at(x, g(x, z), z, yaw, () => { k.collider(5.3, .4, 0, 3.3, 2.6, 2.1, TAG); k.collider(1.0, .3, 0, 5.8, 3.4, MIXER.half * 2 - .08, TAG); k.collider(-2.3, .5, 0, .9, 3.4, 1.7, TAG); });
    road.push(...k.colliders.slice(n)); solid(road, false);
  })();
  function solid(list, on) { for (const c of list) c.setEnabled(on); }

  // ---- people ----------------------------------------------------------------------------------------------------------
  function back() { for (const m of moved) { const n = m.n; n.hidden = m.hidden; if (m.pos) { n.pos.set(...m.pos); n.yaw = m.yaw; n.anim = m.anim; n.path = m.path; n.talkLine = m.line; n.dest = null; n.settled = false; } } moved.length = 0; }
  function people(name, seat) { // a practice seat only wants the deck and the road empty
    back(); if (name === 'tuesday') return; const live = name === 'pour';
    for (const n of sim.npc.list) {
      if (n.concrete || n.hidden) continue; const p = n.pos, deck = n.zone === 'l6' && p.x > 33, spot = seat ? null : SPOT[n.id], apron = live && p.y < 2 && p.x > 16 && p.x < 50 && p.z > 40.6 && p.z < 47; if (!deck && !apron && !(spot && live && !n.zone?.startsWith('l6'))) continue;
      const m = { n, hidden: !!n.hidden }; moved.push(m); if (!spot) { n.hidden = true; continue; } Object.assign(m, { pos: p.toArray(), yaw: n.yaw, anim: n.anim, path: n.path, line: n.talkLine });
      n.path = null; n.dest = null; n.settled = false; p.set(spot[0], spot[1], spot[2]); n.yaw = spot[3]; n.anim = spot[4]; n.talkLine = (live ? spot[5] : spot[6]) || n.talkLine;
    }
    const luis = sim.npc.get('form-luis'); if (luis && seat) { moved.push({ n: luis, hidden: !!luis.hidden }); luis.hidden = true; } else if (luis) { moved.push({ n: luis, hidden: !!luis.hidden, pos: luis.pos.toArray(), yaw: luis.yaw, anim: luis.anim, path: luis.path, line: luis.talkLine }); luis.talkLine = live ? 'Hose leads, vibrators follow. You stay on this side of the joint.' : 'Nobody strips a prop before the cylinders say so.'; }
  }

  // ---- the ground: pump, trucks, the lab table, the road itself ----
  function ground(on) {
    rig.setStage(on ? 'pour' : 'tuesday'); api.station?.move(on ? 'pour' : 'tuesday'); solid(api.parked, !on); solid(road, on); const T = sim.traffic; if (T) { T.closed = on; if (on) try { T.clearSite?.(); } catch { /* traffic keeps its own order */ } }
    for (const [id, x, z] of [['concrete-reach', 38.3, 44.55], ['concrete-hopper', 28.7, 44.4], ['concrete-tag', 42.4, 44.55], ['concrete-ticket', 23.3, 40.9]]) { const it = sim.interact.get(id); if (!it?._p) continue; it.home ||= it._p.clone(); it._p.copy(it.home); if (on) it._p.set(x, GRADE + 1.4, z); }
    S.first = true; S.load = 24; S.cur = 0; rig.feeding = -1; pour.S.leaving = null;
  }

  // ---- the deck. Only touched when Level 6 has been built, and never the reason to build it ----
  function deck() {
    const p = P14(); if (!p || !l6()?.built) return; const open = scene.name === 'tuesday';
    for (const id of GONE) { const it = sim.interact.get(id); if (it) { it.openWhen ??= it.when || (() => true); it.when = open ? it.openWhen : () => false; } } for (const id of DECK) { const d = sim.inspect?.items?.get?.(id); if (d) d.buried = !open; }
    if (open) { if (ready) { p.reset(); ready = null; } if (floor) solid(floor, false); if (covers) covers.visible = false; return; }
    p.prepare(); fill(); const mesh = p._mesh?.(), mat = sim.mats.get(scene.name === 'done' && !scene.wet ? 'concrete' : 'concreteWet'); if (mesh && ready !== mat) { ready = mat; mesh.material = mat; sim.mats.fit?.(mesh); }
    if (scene.name === 'done') { floor ||= slab(p); solid(floor, true); stand(); if (scene.covers) (covers ||= blankets(p)).visible = true; else if (covers) covers.visible = false; } else { if (floor) solid(floor, false); if (covers) covers.visible = false; }
  }
  function fill() { // one rebuild of the surface however many bays changed
    const p = P14(), f = scene.fill; if (!p || !f || !l6()?.built) return; let last = -1; for (let i = 0; i < f.length; i++) if (abs(p.placed[i] - f[i]) > .004 || (f[i] === 1 && p.placed[i] !== 1)) { p.placed[i] = f[i]; last = i; } if (last < 0) return; p.placed[last] = -1; p.setPlaced(f[last], last);
  }
  function slab(p) { // something to stand on: the hardened top, minus the holes
    const kit = new sim.Kit(sim, { zone: 'l6' }), [x0, z0, x1, z1] = p.area, zs = [...new Set([z0, z1, ...p.holes.flatMap((h) => [h[1], h[3]])])].filter((z) => z >= z0 && z <= z1).sort((a, b) => a - b);
    for (let i = 0; i + 1 < zs.length; i++) { const a = zs[i], b = zs[i + 1], cut = p.holes.filter((h) => h[1] < b - .01 && h[3] > a + .01).sort((q, r) => q[0] - r[0]); let x = x0; const put = (to) => { if (to - x > .05) kit.collider((x + to) / 2, Y - .24, (a + b) / 2, to - x, .24, b - a); }; for (const h of cut) { put(min(h[0], x1)); x = max(x, h[2]); } put(x1); }
    return kit.colliders.slice();
  }
  function blankets(p) { // two layers of wet burlap under insulated blankets, in strips from the joint to the edge. One mesh
    const kit = new sim.Kit(sim, { zone: 'l6', chunk: [Infinity, Infinity], noPhysics: true, rand: sim.rng('pour14-covers') }), tone = ['#8fa0a8', '#6f8693', '#98a19f', '#7b909c', '#a3a79f', '#647d8c'], [x0, z0, x1, z1] = p.area, hit = (x, z, a, b) => p.holes.some((h) => x < h[2] + .1 && a > h[0] - .1 && z < h[3] + .1 && b > h[1] - .1);
    let n = 0; for (let z = z0 + .15; z + 1.8 < z1; z += 1.74) for (let i = 0; i < 3; i++) { const L = (x1 - x0 - .5) / 3, x = x0 + .25 + i * L; let a = x, b = x + L + .12; if (hit(a, z, b, z + 1.83)) { const h = p.holes.find((q) => a < q[2] + .1 && b > q[0] - .1 && z < q[3] + .1 && z + 1.83 > q[1] - .1); if (h[0] - a > b - h[2]) b = h[0] - .15; else a = h[2] + .15; } if (b - a < .8) continue; n++; kit.box('tarp', (a + b) / 2, Y + .006 + (n % 2) * .014, z + .915, b - a, .03, 1.83, { color: tone[(n * 5 + i) % 6], cast: false }); }
    for (let i = 0; i < 9; i++) { const x = x0 + 2 + (i % 3) * 7.2, z = z0 + 3.6 + i * 3.7; if (!hit(x - 1.8, z - .1, x + 1.8, z + .1)) kit.box('lumber', x, Y + .05, z, 3.4, .038, .089, { color: '#e2cda6', cast: true, ry: .03 * (i % 3 - 1) }); }
    const g = kit.finish(), root = new THREE.Group(); root.name = 'pour14-covers'; root.add(g.detail, g.shell); l6().detail.add(root); sim.mats.fit?.(root); root.updateMatrixWorld(true); return root;
  }
  function stand() { const p = sim.player, q = p.pos; if (q.y < Y - .06 && q.y > D - .4 && inside(q.x, q.z) && !P14().holes.some((h) => q.x > h[0] && q.x < h[2] && q.z > h[1] && q.z < h[3])) p.teleport(q.x, Y + .02, q.z, p.yaw, p.pitch); }

  // ---- which scene ----
  function holding() {
    if (sim.machines.active?.id === 'flagger' && T0().name === 'pour') return 'road'; const a = sim.missions?.impl?.active; if (!a || a.daily) { asked = ''; return ''; }
    if (asked !== a.id) { asked = a.id; need = !!a.mission?.steps?.some((s) => (s.ids || []).some((id) => DECK.has(id)) || DECK.has(s.interact)); } return need ? 'deck' : '';
  }
  function answer() { // the superintendent's go or no go moves the real pour, as long as it has not begun
    const a = sim.missions?.impl?.active; if (a?.id !== 'si-4-pour-14') return; const t = (d) => (sim.time.day - d) * 1440 + sim.time.minutes, r = a.results?.find((x) => x && /^(Go,|Go\.|Cancel\.|Wes marks|It does not let|Clean and safe)/.test(x.note || '')); if (!r) return;
    const to = /^(Cancel\.|Clean and safe)/.test(r.note) ? LATE : FIRST; if (to !== day() && t(min(to, day())) < START) sim.state.set('pour14', { day: to });
  }
  const T0 = () => sceneAt(sim.time.day, sim.time.minutes, day());
  function seen() { const c = sim.camera; c.getWorldDirection(fwd); return [[32, 43.5], [-25, 65]].some(([x, z]) => { const dx = x - c.position.x, dz = z - c.position.z, d = hypot(dx, dz); return d < 14 || (d < 130 && (dx * fwd.x + dz * fwd.z) / d > .3); }); }
  function look(force) {
    hold = holding(); answer(); const now = hold ? { name: 'tuesday' } : T0(), id = now.name + (now.wet ? ' wet' : '') + (now.covers ? ' covers' : ''); if (id === key && !force) { scene = now; if (now.name === 'done' && floor) stand(); return; }
    if (!force && was && scene.name === 'pour' && now.name === 'done' && now.wet && sim.time.minutes < 840 && seen()) { scene = { ...scene, bay: -1, open: 0, fill: now.fill }; return; } // nobody sees a pump vanish: it drives off behind your back
    const shut = scene.name !== 'tuesday'; scene = now; key = id; const next = now.name; if (api.stage !== next || force) { if (force || (api.stage === 'pour') !== (next === 'pour')) ground(next === 'pour'); api.stage = next; crewOff(); people(next); sim.bus.emit('concrete:stage', { stage: next, live: true }); } deck();
    if (hold === 'deck' && shut && was) sim.ui.toast('This job is set before the pour, so the deck is open again while you do it.', { title: 'Level 6, before pour 14', icon: 'calendar', ms: 6500 }); was = id;
  }
  function crewOff() { if (crew) pour.show(false); crew = false; }

  // ---- while it runs ----
  function run(dt) {
    const pump = rig.pump.group.position, c = sim.camera.position; if (hypot(c.x - pump.x, c.z - pump.z) > 150 || !rig.root.visible) return; const pumping = scene.bay > 1 && scene.open > .9, p = P14(), t = sim.elapsed;
    let x = 39.2, z = 19.4; if (pumping && p) { const f = p.front(scene.bay); x = clamp(f[0] + .5, 34.4, 54); z = f[2] + sin(t * .22) * 2.3; } else if (scene.fill[5] >= 1) { x = 46; z = 38.6; } if (S.first) { S.x = x; S.z = z; } const e = S.first ? 1 : min(1, dt * .5); S.x += clamp(x - S.x, -1.2, 1.2) * e; S.z += clamp(z - S.z, -1.2, 1.2) * e;
    rig.aim(S.x, TOP, S.z, scene.open); rig.pose(); const tip = rig.pump.tip, h = rig.hose; for (let i = 0; i < h.n; i++) { const u = i / (h.n - 1); h.pts[i].set(tip.x + sin(t * .9 + u) * .05 * u, tip.y - u * 4, tip.z + sin(t * .7) * .06 * u); } h.update();
    // a truck every twelve minutes of site time, out of the way for whoever walks there
    rig.feeding = pumping && !pour.S.leaving ? S.cur : pumping ? 1 - pour.S.leaving.i : -1; if (pumping && (S.load -= dt) <= 0 && !pour.S.leaving) { S.load = 24; pour.S.leaving = { i: S.cur, t: 0, slow: 3.2 }; S.cur = 1 - S.cur; }
    if (pour.S.leaving) { const L = pour.S.leaving, tr = rig.trucks[L.i], q = sim.player.pos, ahead = L.t < 4.2 ? q.x > tr.x - 14 && q.x < tr.x + 2 : q.x > tr.x - 2 && q.x < min(28.4, tr.x + 9); if (!(ahead && q.y < 2.5 && abs(q.z - tr.z) < 2)) pour.trucks(dt); }
    const up = l6()?.visible && c.y > 14; if (up !== crew) { crew = up; slow = 0; if (up) pour.show(true, S.x, S.z, S.x - 3.4, S.z + 1); else pour.show(false); } if (up && pumping) { pour.show(true, S.x, S.z, clamp(S.x - 3.4, 34.2, 53), S.z + sin(t * .31) * 1.8); const y = Y + .05; if (rig.mud) for (let i = 0; i < 12; i++) { const u = (i / 12 + t * 2.1) % 1; rig.mud.add(h.pts[h.n - 1].x, h.pts[h.n - 1].y - u * max(.1, h.pts[h.n - 1].y - y), h.pts[h.n - 1].z, .06, .11, .06, i); } } S.first = false;
    if ((slow -= dt) <= 0) { slow = up ? 1 : 6; fill(); const q = sim.player.pos, i = p ? clamp(Math.floor((q.z + .5) / 6.1667), 0, 5) : 0; if (p && q.y > D - .5 && q.y < Y + .2 && inside(q.x, q.z) && scene.fill[i] > 0 && q.x < p.front(i)[0] + .4 && t - wetAt > 25 && !sim.ui.blocking) { wetAt = t; sim.ui.toast('Out of the wet concrete! Every boot print is a patch, and it burns your skin.', { title: 'Luis Ortega', kind: 'warn', icon: 'warn', ms: 6000 }); } }
  }
  sim.bus.on('zone:built', (z) => { if (z?.id === 'l6' && !live.seat) { try { people(scene.name); deck(); } catch (e) { sim.fault('pour 14', e); } } });
  sim.bus.on('day:start', () => { wait = 0; hello = 7; });

  const live = {
    seat: false, get scene() { return scene; }, get day() { return day(); }, get hold() { return hold; },
    // a practice seat takes over: everything of today's scene goes away first
    clear() { crewOff(); if (floor) solid(floor, false); if (covers) covers.visible = false; if (ready) { P14()?.reset(); ready = null; } const m = l6()?.built && P14()?._mesh?.(); if (m) { m.material = sim.mats.get('concreteWet'); sim.mats.fit?.(m); } },
    ground, people, home() { live.clear(); look(true); },
    update(dt) {
      if (live.seat) return; if ((wait -= dt) <= 0) { wait = .5; look(!was && T0().name !== 'tuesday'); was ||= key; } if (scene.name === 'pour') run(dt);
      if (hello > 0 && (hello -= dt) <= 0 && T0().name === 'pour') sim.ui.toast('Pour 14 has been running since five. The south road is closed until noon, so walk round by the hoist.', { title: 'Pour day', icon: 'truck', ms: 7000 });
    },
  };
  return live;
}
