// The moving equipment of the pour: one boom pump and three ready-mix trucks, placed anywhere on the ground, plus falling concrete and wash water.
// rig.setStage('tuesday' | 'pour') moves everything between today's parking spot beside gate A and Thursday's set-up on the south road.
import * as THREE from '../../vendor/three.js';
import { SITE, GRADE } from '../config.js';
import { BOOM, FOLDED, MIXER, COL, Line, Lumps, pumpChassis, pumpTurret, boomSection, pumpLegs, mixerBody, mixerDrum, mixerChute, solveBoom, clamp, lerp, ease } from './concrete_mesh.js';

const { PI, sin, cos, min, max, abs, hypot, atan2, sqrt } = Math, G = GRADE, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
export const PARKED = { x: -28.3, z: 67.3, yaw: PI };                                   // Tuesday: concrete corner west of gate A, backed in, nose to the west
export const SETUP = { x: SITE.pump.x, z: SITE.pump.z, yaw: 0 };                        // Thursday: on the closed south road, hopper to the west
export const WASHER = [-22, 62.9, PI], WASHBIN = [-17.15, 62.9];
// [x, z, yaw, long chute, chute swing, drum speed rad/s (minus = discharge)]
export const TRUCKS = { tuesday: [[...WASHER, 1, 0, .5], null, null], pour: [[25.7, 42.5, PI + .015, 0, 0, -1.5], [25.7, 45.25, PI + .13, 0, -.1, .55], [-6.5, 60, PI / 2, 0, 0, .55]] };

export function createRig(sim) {
  const root = new THREE.Group(); root.name = 'concrete'; sim.scene.add(root);
  // ---- pump ----------------------------------------------------------------------------------
  const pump = new THREE.Group(), turret = new THREE.Group(), legsIn = pumpLegs(sim, false), legsOut = pumpLegs(sim, true), sections = []; pump.add(pumpChassis(sim), legsIn, legsOut, turret); turret.add(pumpTurret(sim)); root.add(pump);
  let parent = turret; for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.add(boomSection(sim, i)); g.position.set(i ? BOOM.len[i - 1] : 0, i ? 0 : BOOM.y, BOOM.off[i] - (i ? BOOM.off[i - 1] : 0)); parent.add(g); sections.push(g); parent = g; }
  const tipLocal = V(BOOM.len[3], -.35, -.18), hose = new Line(sim, 'paint', 11, .085, 9, '#2a2c2e'); root.add(hose.mesh);
  // hydraulic rams: barrel and rod per joint
  const rg = new THREE.CylinderGeometry(1, 1, 1, 10); rg.translate(0, .5, 0); rg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(rg.attributes.position.count * 3).fill(1), 3)); const rams = new THREE.InstancedMesh(rg, sim.mats.get('paint'), 8); rams.frustumCulled = false; rams.castShadow = true; rams.name = 'concrete-rams'; for (let i = 0; i < 8; i++) rams.setColorAt(i, new THREE.Color(i % 2 ? '#dfe4e6' : '#3a4144')); root.add(rams);
  const RAM = [[turret, [.62, 2.86, BOOM.off[0]], 0, [2.5, -.36, 0]], [sections[0], [BOOM.len[0] - 2.9, .42, 0], 1, [1.5, .36, 0]], [sections[1], [BOOM.len[1] - 2.7, .34, 0], 2, [1.4, .3, 0]], [sections[2], [BOOM.len[2] - 2.4, .3, 0], 3, [1.3, .26, 0]]];
  const a = V(), b = V(), d = V(), q = new THREE.Quaternion(), s = V(), M = new THREE.Matrix4();
  function drawRams() { RAM.forEach(([pa, la, j, lb], i) => { a.set(...la).applyMatrix4(pa.matrixWorld); b.set(...lb).applyMatrix4(sections[j].matrixWorld); d.subVectors(b, a); const L = d.length() || 1; q.setFromUnitVectors(UP, d.divideScalar(L)); const r = [.11, .1, .085, .07][i]; rams.setMatrixAt(i * 2, M.compose(a, q, s.set(r, L * .56, r))); rams.setMatrixAt(i * 2 + 1, M.compose(a.addScaledVector(d, L * .5), q, s.set(r * .55, L * .5, r * .55))); }); rams.instanceMatrix.needsUpdate = true; }
  const P = { group: pump, turret, sections, hose, yaw: PI, r: FOLDED.slice(), tip: V(), out: false, dirty: true, stroke: 0, bounce: 0 }, sol = { r: [0, 0, 0, 0], d: 0, short: 0 };
  function place(at, out) { pump.position.set(at.x, sim.terrain?.height?.(at.x, at.z) ?? G, at.z); if (out) pump.position.y = G; pump.rotation.y = at.yaw; legsIn.visible = !out; legsOut.visible = !!out; P.out = !!out; P.dirty = true; }
  function pose() { turret.rotation.y = P.yaw; for (let i = 0; i < 4; i++) sections[i].rotation.z = P.r[i]; root.updateMatrixWorld(true); P.tip.copy(tipLocal).applyMatrix4(sections[3].matrixWorld); drawRams(); P.dirty = false; }
  // Bring the end of section 4 over world point x,y,z. Returns how many metres short it is.
  function aim(x, y, z, open = 1) {
    const dx = x - pump.position.x, dz = z - pump.position.z, R = max(3, hypot(dx, dz)), off = BOOM.off[3] - .18, dd = sqrt(max(1, R * R - off * off)); solveBoom(dd, y + .35 - pump.position.y - BOOM.y, sol);
    const yaw = atan2(-dz, dx) + atan2(off, dd) - pump.rotation.y; P.want = yaw; for (let i = 0; i < 4; i++) { const u = ease((open * 2.1 - i * .37) / 1); P.r[i] = lerp(FOLDED[i], sol.r[i], u); } P.yaw = lerp(PI, nearest(yaw, PI), ease(open * 1.4 - .3)); P.dirty = true; return sol.short;
  }
  const nearest = (v, to) => v + Math.round((to - v) / (2 * PI)) * 2 * PI;
  function strapHose() { // folded: the end hose lies along the last section
    pose(); const L = BOOM.len[3]; for (let i = 0; i < hose.n; i++) { const t = i / (hose.n - 1); a.set(L - t * 3.7 + (t < .12 ? .12 : 0), -.35 + (t < .1 ? -.02 : .12) - sin(t * PI) * .06, -.2 - (t > .1 ? .06 : 0)).applyMatrix4(sections[3].matrixWorld); hose.pts[i].copy(a); } hose.update();
  }

  // ---- ready-mix trucks: three of each part ----------------------------------------------------------
  const inst = (src, cap) => src.children.map((m) => { const x = new THREE.InstancedMesh(m.geometry, m.material, cap); x.frustumCulled = false; x.castShadow = m.castShadow; x.receiveShadow = true; x.name = src.name; x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(x); return x; });
  const bodyI = inst(mixerBody(sim), 3), drumI = inst(mixerDrum(sim), 3), shortI = inst(mixerChute(sim, false), 3), longI = inst(mixerChute(sim, true), 3), D = MIXER.drum;
  const trucks = [0, 1, 2].map((i) => ({ i, on: false, x: 0, z: 0, y: G, yaw: 0, long: 0, swing: 0, rate: .5, spin: i * 2, M: new THREE.Matrix4(), chute: V(), chuteDir: V(), moved: true })), E = new THREE.Euler(), one = V(1, 1, 1), HIDE = new THREE.Matrix4().makeScale(0, 0, 0), M2 = new THREE.Matrix4();
  function drawTrucks(dt) {
    let any = false; for (const t of trucks) { if (t.on) t.spin += t.rate * dt; any = any || t.on || t.moved; } if (!any) return;
    for (const t of trucks) {
      const i = t.i; if (!t.on) { if (t.moved) for (const m of [...bodyI, ...drumI, ...shortI, ...longI]) { m.setMatrixAt(i, HIDE); m.instanceMatrix.needsUpdate = true; } t.moved = false; continue; }
      if (t.moved) { t.M.compose(a.set(t.x, t.y, t.z), q.setFromEuler(E.set(0, t.yaw, 0)), one); M.compose(a.set(MIXER.spout[0], MIXER.spout[1], 0), q.setFromEuler(E.set(0, PI + t.swing, 0)), one).premultiply(t.M); for (const m of bodyI) { m.setMatrixAt(i, t.M); m.instanceMatrix.needsUpdate = true; } for (const m of shortI) { m.setMatrixAt(i, t.long ? HIDE : M); m.instanceMatrix.needsUpdate = true; } for (const m of longI) { m.setMatrixAt(i, t.long ? M : HIDE); m.instanceMatrix.needsUpdate = true; } t.chute.set(t.long ? 1.95 : 1.05, t.long ? -.8 : -.42, 0).applyMatrix4(M); t.chuteDir.set(1, -.4, 0).transformDirection(M); t.moved = false; }
      M.compose(a.set(D.x, D.y, 0), q.setFromEuler(E.set(0, PI, -D.tilt, 'YZX')), one).premultiply(t.M); M2.makeRotationX(t.spin); M.multiply(M2); for (const m of drumI) { m.setMatrixAt(i, M); m.instanceMatrix.needsUpdate = true; }
    }
  }
  function setTruck(i, d) { const t = trucks[i]; t.moved = true; t.on = !!d; if (!d) return; [t.x, t.z, t.yaw, t.long, t.swing, t.rate] = d; t.y = sim.terrain?.height?.(t.x, t.z) ?? G; }

  // ---- streams -------------------------------------------------------------------------------------------
  const mud = new Lumps(sim, 'concreteWet', 90), water = new Lumps(sim, 'water', 40); root.add(mud.mesh, water.mesh); let clock = 0;
  // concrete running down a chute and falling h metres
  function chuteFlow(t, h, into, k = 1) { for (let i = 0; i < 9; i++) { const u = ((i / 9 + clock * 1.1) % 1); into.add(t.chute.x - t.chuteDir.x * (1 - u) * .9, t.chute.y + .03 - t.chuteDir.y * (1 - u) * .9, t.chute.z - t.chuteDir.z * (1 - u) * .9 + sin(i * 7) * .05, .12 * k, .035 * k, .09 * k, i); } for (let i = 0; i < 9; i++) { const u = ((i / 9 + clock * 1.9) % 1); into.add(t.chute.x + t.chuteDir.x * u * .3 + sin(i * 5) * .03, t.chute.y - u * u * h, t.chute.z + t.chuteDir.z * u * .3 + cos(i * 3) * .04, .055 * k, .1 * k, .055 * k, i * 2); } }
  let stage = '', washing = true, far = false;
  const api = {
    root, pump: P, trucks, hose, mud, water, sol, aim, place, pose, setTruck, get stage() { return stage; }, washing: true, feeding: 0,
    setStage(name) {
      stage = name; TRUCKS[name].forEach((d, i) => setTruck(i, d)); if (name === 'tuesday') { place(PARKED, false); P.r = FOLDED.slice(); P.yaw = PI; strapHose(); } else { place(SETUP, true); P.r = FOLDED.slice(); P.yaw = PI; P.dirty = true; } api.feeding = 0; drawTrucks(0);
    },
    update(dt) {
      clock += dt; const c = sim.camera.position, near = stage === 'tuesday' ? hypot(c.x + 22, c.z - 65) : hypot(c.x - SETUP.x, c.z - SETUP.z); far = near > 150 || !!sim.zones.active?.hidesExterior; root.visible = !far; if (far) return; drawTrucks(dt); if (P.dirty) pose();
      if (stage === 'tuesday' && near < 70) { const w = (sin(clock * .23) > -.55); api.wet = w; if (w) chuteFlow(trucks[0], trucks[0].chute.y - G - .45, water, .75); } else if (stage === 'pour' && api.feeding >= 0) chuteFlow(trucks[api.feeding], trucks[api.feeding].chute.y - G - 1.55, mud); water.flush();
    },
  };
  return api;
}
