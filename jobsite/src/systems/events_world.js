// What a live event leaves behind on the site: small temporary scenery and visitors, built when they are needed and taken away afterwards.
import * as THREE from '../../vendor/three.js';
import { GRADE, LEVELS } from '../config.js';

const DOWN = new THREE.Vector3(0, -1, 0), G = GRADE, L2 = LEVELS.l2.y, L3 = LEVELS.l3.y, NONE = { hat: false, vest: false, glasses: false, gloves: false };
// An uneven outline, so a puddle or a hole does not look like a coin
const blob = (k, rx, rz, n = 44, wob = .2) => { const f = [2, 3, 5, 8].map((m) => [m, k.rand() * 6.28, wob / Math.sqrt(m) * (.6 + k.rand() * .8)]), pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = f.reduce((s, [m, p, g]) => s + Math.sin(a * m + p) * g, 1); pts.push([Math.cos(a) * rx * r, Math.sin(a) * rz * r]); } return pts; };
const cone = (k, x, z, ry = 0) => k.prop('cone', x, 0, z, { ry });

// id: { at:[x,y,z], zone?: shown only while the player is on that floor, minutes: how long it stays, build(k)?, move?(group, t, dt, sim), people?: npc definitions, sound?: [name, volume, rate] }
const STAGES = {
  // Rain that came down inside the south wall and ran along the corridor
  puddle: { at: [38.2, L3, 24.7], zone: 'l3', minutes: 420, build(k) {
    k.prism('concreteWet', blob(k, 3.6, 1.0), .001, .004, { cast: false }); k.at(2.4, 0, .25, 0, () => k.prism('concreteWet', blob(k, 1.9, .8), .0015, .005, { cast: false }));
    const wet = (x, z, rx, rz) => k.at(x, 0, z, 0, () => k.prism('water', blob(k, rx, rz), .004, .008, { cast: false, color: '#c9d2d4' })); wet(-.2, .05, 1.9, .5); wet(2.3, .4, 1.05, .34); wet(-2.7, -.1, .42, .17); wet(1.3, 1.0, .4, .16);
    k.prop('bucket', 3.6, 0, .85, { ry: .6 }); for (const s of [-1, 1]) k.box('plastic', -2.9 + s * .11, 0, .6, .3, .62, .025, { ry: Math.PI / 2, rx: s * .2, color: '#ffdd00' }); for (const s of [-1, 1]) k.sign({ text: 'WET FLOOR', bg: '#ffdd00', fg: '#15181a' }, -2.9 + s * .135, .3, .6, .27, .2, { ry: s * Math.PI / 2 });
  } },
  // A dip in the haul road over the storm drain: dark, wet, with a cracked rim, coned off
  'sink-hole': { at: [20.4, G, 43], ground: 1.6, minutes: 420, build(k) {
    k.prism('gravel', blob(k, 2.1, 1.6), .002, .028, { cast: false, color: '#8f867c' }); k.prism('mud', blob(k, 1.55, 1.12), .02, .036, { cast: false, color: '#7d6f62' }); k.prism('dark', blob(k, .82, .58, 40, .26), .03, .042, { cast: false }); k.at(.12, 0, .1, 0, () => k.prism('water', blob(k, .5, .3, 30), .04, .046, { cast: false }));
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + k.rand(), r = 1.05 + k.rand() * .9; k.box('asphalt', Math.cos(a) * r * 1.2, .02, Math.sin(a) * r * .8, .16 + k.rand() * .2, .05 + k.rand() * .05, .12 + k.rand() * .16, { ry: k.rand() * 3, rx: (k.rand() - .5) * .5, color: '#8b8782' }); }
    k.pipe('steelGrey', [.55, .05, -.25], [1.15, 1.35, -.6], .016); for (const [x, z] of [[-2.7, -1.5], [-2.9, 0], [-2.6, 1.6], [0, 2.1], [2.6, 1.6], [2.9, 0], [2.7, -1.5]]) cone(k, x, z, x); k.prop('barricade', -3.9, 0, .1, { ry: Math.PI / 2 });
  }, people: [{ id: 'ev-road-hand', name: 'Pete Doran', trade: 'earthworks', at: [23.4, G, 44.3], yaw: 65, anim: 'shovel', talkLine: 'I put a bar in and it just kept going.' }] },
  // The wrench at the main entrance, taped off
  wrench: { at: [45.7, G + .05, 38.76], minutes: 420, build(k) {
    k.at(0, .012, 0, .7, () => { k.box('steelGrey', 0, 0, 0, .46, .022, .042); k.cyl('steelGrey', .26, 0, 0, .052, .026, { seg: 14 }); for (const s of [-1, 1]) k.box('steelGrey', -.265, 0, s * .036, .1, .026, .03, { ry: s * .32 }); k.box('steelGrey', -.22, 0, 0, .05, .026, .07); });
    k.prism('dark', blob(k, .1, .06, 20), .001, .004, { cast: false }); k.at(.1, 0, .22, .4, () => { for (let i = 0; i < 7; i++) k.box('asphalt', (k.rand() - .5) * .5, 0, (k.rand() - .5) * .3, .03 + k.rand() * .04, .02, .03, { ry: k.rand() * 3 }); });
    for (const x of [-1.25, 1.25]) { for (const z of [-.62, .62]) cone(k, x, z, x + z); k.bar('plastic', [x, .66, -.62], [x, .66, .62], .008, .07, { color: '#e2231a', cast: false }); }
  } },
  // Comes in over the crane from the south east, slows down and settles on the hospital roof
  helicopter: { at: [230, 118, 190], minutes: 70, sound: ['helicopter', 1], build(k) {
    k.sphere('paint', 0, 1.55, 1.3, 1.15, { color: '#d8262c' }); k.box('paint', 0, .75, -.6, 2.05, 1.75, 3.4, { color: '#d8262c' }); k.box('paint', 0, 1.05, -.6, 2.1, .3, 3.42, { color: '#ffffff' }); k.box('glassDark', 0, 1.6, 1.75, 1.7, .75, 1.1, { rx: -.35 }); k.pipe('paint', [0, 2.05, -2.2], [0, 2.35, -7.2], .26, { color: '#d8262c' }); k.box('paint', 0, 2.1, -7.2, .12, 1.7, .8, { color: '#ffffff', rx: -.2 }); k.box('paint', 0, 2.2, -6.6, 1.9, .08, .45, { color: '#d8262c' });
    for (const s of [-1, 1]) { k.pipe('steelGrey', [s * .95, 0, 2], [s * .95, 0, -2.3], .06); k.pipe('steelGrey', [s * .95, 0, 1], [s * .5, .85, .9], .045); k.pipe('steelGrey', [s * .95, 0, -1.3], [s * .5, .85, -1.3], .045); } k.cyl('steelGrey', 0, 2.5, -.5, .14, .6);
    k.at(1.06, 1.2, -.6, Math.PI / 2, () => { k.box('paint', 0, -.3, .01, .2, .6, .02, { color: '#ffffff' }); k.box('paint', 0, -.1, .012, .6, .2, .02, { color: '#ffffff' }); });
  }, parts(sim) { const k = new sim.Kit(sim, { noPhysics: true }); k.box('dark', 0, 0, 0, 10.4, .03, .26); k.box('dark', 0, 0, 0, .26, .03, 10.4); const r = k.group(); r.position.set(0, 3.08, -.5); r.name = 'rotor'; return [r]; },
  move(g, t, dt) { const T = 26, u = Math.min(1, t / T), e = u < 1 ? 1 - Math.pow(1 - u, 1.7) : 1, a = [230, 118, 190], m = [66, 84, 10], b = [50, 19.4, -45.5], q = 1 - e; const at = (i) => q * q * a[i] + 2 * q * e * m[i] + e * e * b[i]; g.position.set(at(0), at(1), at(2)); const dx = 2 * q * (m[0] - a[0]) + 2 * e * (b[0] - m[0]), dz = 2 * q * (m[2] - a[2]) + 2 * e * (b[2] - m[2]); g.rotation.set(u < 1 ? .12 * (1 - u) - .1 * u * (1 - u) * 4 : 0, Math.atan2(dx, dz), 0, 'YXZ'); const r = g.getObjectByName('rotor'); if (r) r.rotation.y += dt * (t < T + 14 ? 34 : Math.max(0, 34 - (t - T - 14) * 4)); } },
  // Somebody's toy, circling the crane mast
  drone: { at: [60, 24, 30], minutes: 60, sound: ['small-engine', .5, 2.3], build(k) {
    k.box('plastic', 0, 0, 0, .3, .12, .42, { color: '#2a2e31' }); k.sphere('glassDark', 0, .0, .2, .07); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { k.bar('plastic', [0, .07, 0], [x * .4, .1, z * .4], .035, .03, { color: '#2a2e31' }); k.cyl('metal', x * .4, .08, z * .4, .035, .08); k.cyl('plastic', x * .4, .17, z * .4, .24, .006, { seg: 16, color: '#9aa1a5' }); k.sphere('emissive', x * .4, .05, z * .4, .035, { color: z > 0 ? '#ff2a1f' : '#2aff5a' }); } k.pipe('plastic', [-.14, 0, -.12], [-.2, -.2, -.12], .012, { color: '#2a2e31' }); k.pipe('plastic', [.14, 0, -.12], [.2, -.2, -.12], .012, { color: '#2a2e31' });
  }, scale: 1.8, move(g, t) { const a = t * .32; g.position.set(60 + Math.cos(a) * 9, 15 + Math.sin(t * .4) * 5, 30 + Math.sin(a) * 7); g.rotation.set(.14, -a, Math.sin(t * 1.3) * .08, 'YXZ'); }, people: [{ id: 'ev-pilot', name: 'Teenager with a remote', trade: 'owner', role: 'Visitor', company: 'Not from site', at: [57.4, G, 70.3], yaw: 0, anim: 'tablet', ppe: NONE, look: { shirt: '#c22a2a', pants: '#2c3e58', height: 1.62 }, talkLine: 'It is only 900 grams. Is that a real crane driver up there?' }] },
  // People who are not from here
  slippers: { at: [26.2, L2, 10.9], zone: 'l2', minutes: 45, people: [{ id: 'ev-visitor', name: 'Mrs Aldous', trade: 'owner', role: 'Visitor', company: 'Not from site', at: [26.2, L2, 10.9], yaw: 90, anim: 'idle', ppe: NONE, look: { gender: 'f', shirt: '#b9a7cf', pants: '#6d6a78', hair: '#d9d7d2', height: 1.57 }, talkLine: 'Excuse me, dear. Is this the way to the children\u2019s ward?' }] },
  donors: { at: [71, G, 69], minutes: 60, people: [['ev-donor-1', 'Mr Ashcroft', 70.2, 69.6, 20, { shirt: '#2e3a52', pants: '#2b2f36' }], ['ev-donor-2', 'Ms Okonkwo', 71.4, 70.1, -10, { gender: 'f', shirt: '#a83f3f', pants: '#23262b' }], ['ev-donor-3', 'Mr Lind', 72.5, 69.7, -30, { shirt: '#d9d4c8', pants: '#5a5245' }]].map(([id, name, x, z, yaw, look], i) => ({ id, name, trade: 'owner', role: 'Visitor', company: 'Not from site', at: [x, G, z], yaw, anim: i ? 'talk' : 'idle', ppe: NONE, look, talkLine: ['I was told there would be a view.', 'Are these shoes going to be a problem?', 'My grandfather was a mason, you know.'][i] })) },
  camera: { at: [69.4, G, 69.8], minutes: 60, build(k) { for (const a of [0, 2.1, 4.2]) k.pipe('dark', [0, 1.35, 0], [Math.cos(a) * .5, 0, Math.sin(a) * .5], .018); k.box('plastic', 0, 1.36, 0, .2, .24, .46, { color: '#26292c' }); k.cyl('dark', 0, 1.44, 0, .001, .001); k.pipe('dark', [0, 1.48, -.22], [0, 1.48, -.42], .06); k.box('paint', .12, 1.4, .02, .01, .14, .24, { color: '#1f5fd6' }); }, people: [{ id: 'ev-reporter', name: 'Reporter, Channel 4', trade: 'owner', role: 'Visitor', company: 'Not from site', at: [70.4, G, 68.9], yaw: 10, anim: 'talk', ppe: NONE, look: { gender: 'f', shirt: '#1f5fd6', pants: '#23262b' }, talkLine: 'Two minutes, that is all we need. Is it true about the 40 million?' }, { id: 'ev-operator', name: 'Camera operator', trade: 'owner', role: 'Visitor', company: 'Not from site', at: [69.3, G, 70.5], yaw: 0, anim: 'operate', ppe: NONE, look: { shirt: '#3a3f44', pants: '#3a3f44' } }] },
  rookie: { at: [15.6, LEVELS.l4.y, 31.4], zone: 'l4', minutes: 180, people: [{ id: 'ev-rookie', name: 'Eddie Marsh', trade: 'hvac', at: [15.6, LEVELS.l4.y, 31.4], yaw: 200, anim: 'idle', look: { height: 1.73 }, talkLine: 'I am just looking for something useful to do.' }] },
};
export const STAGE_IDS = Object.keys(STAGES);

export function createStages(sim) {
  const on = new Map(), P = new THREE.Vector3(), now = () => sim.time.day * 1440 + sim.time.minutes; let lent = null;
  function hide(id) {
    const s = on.get(id); if (!s) return; on.delete(id); s.loop?.stop?.(1); for (const n of s.people) sim.npc.impl?.remove?.(n); if (!s.group) return; sim.scene.remove(s.group); s.group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) o.geometry.dispose(); });
  }
  // The highest ground under it, so a crowned gravel road does not swallow a flat thing
  function level([x, y, z], r) { let top = -Infinity; for (const [i, j] of [[0, 0], [r, 0], [-r, 0], [0, r * .7], [0, -r * .7]]) { const g = sim.physics.ray(P.set(x + i, y + 1.5, z + j), DOWN, 3, { groups: sim.physics.GROUPS.solidRay }); if (g) top = Math.max(top, y + 1.5 - g.dist); } return Number.isFinite(top) ? top + .008 : y; }
  function show(id) {
    const d = STAGES[id]; if (!d) { console.info('[events] no stage', id); return null; } hide(id); const s = { d, group: null, people: [], t: 0, until: now() + (d.minutes || 120) };
    try { if (d.build) { const k = new sim.Kit(sim, { noPhysics: true, rand: sim.rng('stage-' + id) }); d.build(k, sim); const g = s.group = k.group(); if (d.parts) for (const o of d.parts(sim)) g.add(o); g.name = 'event-' + id; g.position.set(...d.at); if (d.ground) g.position.y = level(d.at, d.ground); if (d.scale) g.scale.setScalar(d.scale); g.visible = true; sim.scene.add(g); if (d.sound) s.loop = sim.audio.loop(d.sound[0], { pos: () => P.copy(g.position), volume: d.sound[1] ?? 1, rate: d.sound[2] ?? 1 }); } for (const p of d.people || []) { sim.npc.spawn({ zone: d.zone, ...p }); s.people.push(p.id); } } catch (e) { sim.fault('event stage ' + id, e); }
    on.set(id, s); update(0); return s;
  }
  function update(dt) { const t = now(); for (const [id, s] of on) { s.t += dt; if (t > s.until) { hide(id); continue; } if (s.group) s.group.visible = !s.d.zone || sim.zones.activeId === s.d.zone; s.d.move?.(s.group, s.t, dt, sim); } if (lent && (lent.t -= dt) < 0 && Math.hypot(sim.player.pos.x - lent.at[0], sim.player.pos.z - lent.at[2]) > 18) release(); }
  // The person who called stands there when you arrive. Somebody who works on site walks over and goes back later, anybody else comes from outside.
  function bring(id, w, at, yaw) {
    release(); const n = sim.npc.get(id); if (n && !n.gone && sim.npc.impl) { lent = { id, n, at, t: 40, pos: n.pos.clone(), yaw: n.yaw, anim: n.anim, path: n.path, zone: n.zone, zoneOf: n.zoneOf }; n.path = null; n.dest = null; n.pos.set(...at); n.person?.pos?.copy(n.pos); n.yaw = yaw; n.anim = 'talk'; n.zone = undefined; n.zoneOf = undefined; return id; }
    const key = 'ev-lead'; sim.npc.spawn({ id: key, name: w.name, trade: w.trade || 'gc', at, yaw, anim: 'talk' }); lent = { id: key, at, t: 40, temp: true }; return key;
  }
  function release() { const l = lent; if (!l) return; lent = null; if (l.temp) { sim.npc.impl?.remove?.(l.id); return; } const { n } = l; n.pos.copy(l.pos); n.person?.pos?.copy(l.pos); n.yaw = l.yaw; n.anim = l.anim; n.path = l.path; n.zone = l.zone; n.zoneOf = l.zoneOf; }
  return { show, hide, update, bring, release, clear() { release(); for (const id of [...on.keys()]) hide(id); }, get active() { return [...on.keys()]; }, get lent() { return lent && { id: lent.id, at: lent.at }; } };
}
