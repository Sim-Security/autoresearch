// Mobile crane MC-2: a 60 t rough-terrain crane that erects the diagnostic wing. Numbers in mobilecrane_chart.js, drawing in
// mobilecrane_mesh.js, the ground around it in mobilecrane_site.js, the three jobs in mobilecrane_tasks.js.
//
// Hook physics is the tower crane's: the hoist rope is a stiff one-way spring from the boom head to the block, every sling leg another one from
// the block to the load, and block and load are Rapier bodies pushed by impulses. What moves the rope's upper end is different here: slewing,
// boom angle and boom length. With nobody in the seat the crane flies one beam to the wing and back on a small pendulum without rigid bodies.
//
// Angles: slew 0 = boom to the east, growing = turning right (clockwise from above). Everything others may read is in machine.state.
import * as THREE from '../../vendor/three.js';
import { GRADE } from '../config.js';
import { SPEC, CHART, PICK, STAND, capacity, angleFor } from './mobilecrane_chart.js';
import { buildCrane, buildLoad, LOADS } from './mobilecrane_mesh.js';
import { defineSite, NEXT, TEST } from './mobilecrane_site.js';
import { createTasks, CSS } from './mobilecrane_tasks.js';
import { buildHook, buildCables } from './towercrane_mesh.js';
import { createScope, CSS as SCOPE_CSS } from './towercrane_signals.js';
import { strike, under, caught } from './crane_help.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v)), PI2 = Math.PI * 2, G = 9.81, UP = V(0, 1, 0), DOWN = V(0, -1, 0);
const wrap = (a) => { a %= PI2; return a > Math.PI ? a - PI2 : a < -Math.PI ? a + PI2 : a; }, near = (v, to, step) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));
const HOOK_KG = SPEC.hook, K = 2.2e5, C = 6500;                       // block mass, rope and boom stiffness N/m, rope damping
const MAX = { ang: .021, len: .24, hoist: 1.25, heavy: .7 }, ACC = { ang: .012, len: .2, hoist: .9 };
const TRAVEL = 18.2;                                                  // hook height with the beam above every column splice and lifeline

let crane = null;
export default {
  id: 'mobilecrane',
  init(sim) {
    const st = (id, text) => document.getElementById(id) || document.head.append(sim.ui.h('style', { id }, text)); st('css-towercrane', SCOPE_CSS); st('css-mobilecrane', CSS);
    defineSite(sim, () => crane); crane = createCrane(sim); sim.machines.add(crane.machine); sim.mobilecrane = crane;
  },
  fixed(dt) { crane.fixed(dt); },
  update(dt) { crane.update(dt); },
};

function createCrane(sim) {
  const { h } = sim.ui, ph = sim.physics, scene = sim.scene, polar = (p) => ({ a: Math.atan2(p.z - SPEC.z, p.x - SPEC.x), r: Math.hypot(p.x - SPEC.x, p.z - SPEC.z) }), A0 = polar(NEXT);
  // Live state. Metres, seconds, radians, kilograms, km/h.
  const S = {
    mode: 'cycle', slew: A0.a, slewV: 0, ang: angleFor(A0.r, SPEC.boomMax), angV: 0, len: SPEC.boomMax, lenV: 0, rope: 20, ropeV: 0, hook: V(), hookV: V(), anchor: V(), radius: A0.r, tip: 40, height: 10, tension: 0, tonnes: 0, capacity: 0, pct: 0,
    lift: SPEC.lift, pitch: 0, roll: 0, tilt: 0, ext: [1, 1, 1, 1], jack: [.37, .37, .24, .37], half: false, cwt: SPEC.cwt, level: true,
    load: null, loadId: null, swing: 0, swingOut: 0, swingSide: 0, swingVo: 0, swingVs: 0, wind: 12, gust: 14, windDir: .3, limit: 50, fine: false, busy: 0, horn: 9, warn: false, lockout: false, upper: false, slack: false, foul: false, hits: 0, cycle: '', override: null, hold: false, goto: null, levelLuff: true, steps: 0,
  };
  // ---- parts -------------------------------------------------------------------
  const body3d = buildCrane(sim), hookG = new THREE.Group(), hookIn = buildHook(sim); hookIn.scale.setScalar(.82); hookIn.traverse((o) => { if (o.material?.name?.startsWith('signs')) o.visible = false; }); hookG.add(hookIn); scene.add(hookG); for (const m of body3d.rig.meshes) m.userData.crane = true;
  const ropes = buildCables(sim, 12); scene.add(ropes.mesh); ropes.mesh.name = 'mobilecrane-ropes'; const ROPE = 0, LEG = 2, TAG = 6, LINE = 8, LASER = 10; for (let i = 0; i < 2; i++) ropes.color(i, '#2f3234'); for (let i = LEG; i < TAG; i++) ropes.color(i, '#7d8488'); for (let i = TAG; i < LINE; i++) ropes.color(i, '#f0c419'); ropes.color(LINE, '#2f3234'); ropes.color(LINE + 1, '#2f3234'); ropes.color(LASER, '#ff3b1f'); ropes.color(LASER + 1, '#ff3b1f');
  const idleBeam = buildLoad(sim, 'beam'), idleTest = buildLoad(sim, 'test'); scene.add(idleBeam, idleTest); for (const o of [hookG, ropes.mesh, idleBeam, idleTest]) o.userData.crane = true;
  const BEAM = LOADS.beam, legH = Math.sqrt(BEAM.leg ** 2 - 2.1 ** 2), REACH = SPEC.throat + legH + BEAM.size[1]; // hook to underside of the beam
  const upperG = new THREE.Group(), tail = ph.kinematic(upperG, { pos: V(SPEC.x, GRADE + SPEC.lift, SPEC.z), quat: new THREE.Quaternion(), platform: true, tag: 'mobile-crane-upper', colliders: [{ box: [.6, .62, 1.4], at: [-3.25, 2.35, 0] }, { box: [2.2, .4, .85], at: [-.3, 2.1, 0] }, { box: [.88, .95, .46], at: [.9, 2.36, -1.07] }] });
  const was = { slew: S.slew, ang: S.ang, len: S.len, hook: V(), lift: S.lift, pitch: 0, roll: 0 }, R = { slew: S.slew, ang: S.ang, len: S.len, hook: V(), throat: V(), tip: V(), ext: S.ext, jack: S.jack, lift: S.lift, pitch: 0, roll: 0, c: 1, s: 0 };
  const stick = { slew: 0, ang: 0, hoist: 0, turn: 0, len: 0 }; let body = null, track = null, loads = [], serial = 0, tasks = null, aim = null, sound = null, foulT = 0, peopleT = 0, warned = new Set(), beep = 0, pass = {}, cabPitch = .2, cabYaw = 0, pull = null, holdT = 0;
  const a1 = V(), a2 = V(), a3 = V(), a4 = V(), tv = V(), q1 = new THREE.Quaternion(), qh = new THREE.Quaternion(), dirOut = V(), dirSide = V(), anchorV = V(), vHook = V(), pHook = V();
  const run = () => sim.machines.impl, radio = (who, text, o) => run()?.radio?.(who, text, o), penal = (...a) => run()?.penalize?.(...a);
  const frame = () => { const c = Math.cos(S.slew), s = Math.sin(S.slew), ca = Math.cos(S.ang), sa = Math.sin(S.ang), r = SPEC.pivot[0] + S.len * ca; dirOut.set(c, 0, s); dirSide.set(-s, 0, c); S.anchor.set(SPEC.x + c * r, GRADE + S.lift + SPEC.pivot[1] + S.len * sa - .3, SPEC.z + s * r); S.tip = S.anchor.y; anchorV.copy(dirOut).multiplyScalar(S.lenV * ca - S.len * sa * S.angV).addScaledVector(dirSide, S.slewV * r).addScaledVector(UP, S.lenV * sa + S.len * ca * S.angV); return r; };
  frame(); S.rope = S.anchor.y - TRAVEL; S.hook.copy(S.anchor).y -= S.rope; was.hook.copy(S.hook);

  function readWind(dt) { const o = S.override, w = sim.weather, live = o ? o.kph : w?.windAt ? w.windAt(26) : 11 + 4 * Math.sin(sim.elapsed * .11) + 3 * Math.sin(sim.elapsed * .37); S.windDir = o?.dir ?? w?.windDir ?? .3; S.wind += (live - S.wind) * Math.min(1, dt * 1.5); S.gust = Math.max(S.wind, S.gust - dt * .25); S.limit = S.load?.def.wind || 50; }

  // ---- drive: stick targets with ramps, limits and interlocks ------------------------------------------
  const seek = (err, v, a) => Math.sign(err) * Math.min(v, Math.sqrt(2 * a * .7 * Math.abs(err))), slewMax = () => clamp(2.1 / Math.max(8, S.radius), .055, .2);
  function motion(dt) {
    was.slew = S.slew; was.ang = S.ang; was.len = S.len; was.lift = S.lift; was.pitch = S.pitch; was.roll = S.roll;
    if (S.goto) { const g = S.goto; S.slew += clamp(wrap(g.slew - S.slew), -.9 * dt, .9 * dt); S.ang = near(S.ang, g.ang, .5 * dt); S.len = near(S.len, g.len, 11 * dt); S.slewV = S.angV = S.lenV = S.ropeV = 0; frame(); S.rope = near(S.rope, Math.max(SPEC.ropeMin, g.hang ?? S.anchor.y - g.y), 24 * dt); hang(); if (Math.abs(wrap(g.slew - S.slew)) < .001 && Math.abs(S.ang - g.ang) < .001 && Math.abs(S.len - g.len) < .01) g.there = true; return; }
    const k = S.fine ? .3 : 1, soft = S.fine ? .6 : 1, air = S.load && S.load.support < .5; let vs = stick.slew * slewMax() * k, va = -stick.ang * MAX.ang * k, vh = stick.hoist * (S.pct > .4 ? MAX.heavy : MAX.hoist) * k, vl = stick.len * MAX.len * k;
    // rated capacity limiter: warns at 85%. At 100% only motions that make the load moment smaller still work
    S.warn = S.pct >= .85; if (S.pct >= 1) S.lockout = true; else if (S.pct < .97) S.lockout = false; if (S.lockout) { va = Math.max(0, va); vh = Math.min(0, vh); vl = Math.min(0, vl); } S.telLock = !!(air && stick.len); if (air) vl = 0;
    if (S.hold) vs = va = 0; if (S.foul === 'boom') va = Math.max(0, va);
    if (va > 0) va = Math.min(va, Math.max(0, (SPEC.angMax - S.ang) * 1.2)); if (va < 0) va = Math.max(va, Math.min(0, (.3 - S.ang) * 1.2)); if (vl > 0) vl = Math.min(vl, Math.max(0, SPEC.boomMax - S.len)); if (vl < 0) vl = Math.max(vl, Math.min(0, SPEC.boomMin - S.len));
    const a = ACC; S.slewV = near(S.slewV, vs, slewMax() * (S.hold ? .9 : .2) * soft * dt); S.angV = near(S.angV, va, a.ang * soft * dt); S.lenV = near(S.lenV, vl, a.len * dt);
    // the rope is one length: telescoping out pulls the block up. Level luff pays it in or out so the hook keeps its height when the boom moves
    let vr = -vh; const rise = S.levelLuff ? S.len * Math.cos(S.ang) * S.angV : 0, gap = S.rope - SPEC.ropeMin; S.upper = gap <= .03; if (vr < 0) vr = Math.max(vr, Math.min(0, -gap * 1.1)); if (S.upper) { S.lenV = Math.min(0, S.lenV); if (rise < 0) S.angV = 0; }
    S.slack = S.tension < HOOK_KG * G * .3 && S.rope - S.hook.distanceTo(S.anchor) > .5; if (S.slack) vr = Math.min(0, vr); S.ropeV = near(S.ropeV, vr, (vh ? a.hoist : 1.5) * dt);
    S.slew += S.slewV * dt; S.ang = clamp(S.ang + S.angV * dt, SPEC.angMin, SPEC.angMax); S.len = clamp(S.len + S.lenV * dt, SPEC.boomMin, SPEC.boomMax); S.rope = Math.max(SPEC.ropeMin - .05, S.rope + (S.ropeV + rise - S.lenV / SPEC.parts) * dt); S.ropeRate = S.ropeV + rise - S.lenV / SPEC.parts; frame();
  }
  function hang() { S.hook.set(S.anchor.x, S.anchor.y - S.rope, S.anchor.z); S.hookV.set(0, 0, 0); if (body) { body.setTranslation(S.hook, true); body.setLinvel({ x: 0, y: 0, z: 0 }, true); } }

  // ---- rope and slings on rigid bodies, as on the tower crane --------------------------------------------
  function windPush(b, m, area, y, dt) { if (area < .05) return 0; const v = S.wind * Math.pow(Math.max(y, 3) / 26, .16) / 3.6, f = Math.min(.6125 * v * v * area, m * 9) * dt; tv.set(Math.cos(S.windDir) * f, 0, Math.sin(S.windDir) * f); b.applyImpulse(tv, true); return f; }
  function bodies(dt) {
    const p = body.translation(), v = body.linvel(); pHook.set(p.x, p.y, p.z); vHook.set(v.x, v.y, v.z); a1.subVectors(pHook, S.anchor); const d = a1.length(), over = d - S.rope; a1.divideScalar(d || 1); let T = 0;
    if (over > 0) { T = Math.max(0, K * over + C * (a2.subVectors(vHook, anchorV).dot(a1) - S.ropeRate)); a2.copy(a1).multiplyScalar(-Math.min(T, 3e5) * dt); body.applyImpulse(a2, true); } windPush(body, HOOK_KG, .35, p.y, dt); S.tension = T;
    for (const l of loads) {
      const b = l.body, lp = b.translation(), lv = b.linvel(), lq = b.rotation(), lw = b.angvel();
      if (l.primed && !l.fixed) { const ex = lv.x - l.vx, ey = lv.y - l.vy, ez = lv.z - l.vz, side = Math.hypot(ex, ez), sup = clamp(ey / (G * dt), 0, 3); l.support += (sup - l.support) * .16; if (l.hooked && ey > .1 && l.support < .6) l.touch = Math.max(l.touch, ey); if (l.support > .5) { l.grounded += dt; if (l.grounded > .35 && l.touch) { l.impact = l.touch; l.touch = 0; } } else l.grounded = 0; if (l.hooked && !l.pulled && strike(l, side, ey, sup, lp.y - l.def.size[1] / 2 - l.floor, sim)) hit(l, side); l.air = l.support < .1 ? l.air + dt : 0; }
      l.primed = true; l.vx = lv.x; l.vy = lv.y - G * dt; l.vz = lv.z; if (!l.hooked) continue; let fx = 0, fy = 0, fz = 0;
      const n = l.lugs.length, k = clamp(l.kg * 70, 2.5e4, 5.6e5) * 4 / n, c = Math.min(l.kg * 3, 3000) * (n < 3 ? 1.5 : 1); q1.set(lq.x, lq.y, lq.z, lq.w); a4.copy(pHook);
      for (const g of l.lugs) { a1.copy(g).applyQuaternion(q1); a2.set(lp.x + a1.x - a4.x, lp.y + a1.y - a4.y, lp.z + a1.z - a4.z); const L = a2.length(), ext = L - l.reach; if (ext <= 0) continue; a2.divideScalar(L); const vr = (lv.x + lw.y * a1.z - lw.z * a1.y - v.x) * a2.x + (lv.y + lw.z * a1.x - lw.x * a1.z - v.y) * a2.y + (lv.z + lw.x * a1.y - lw.y * a1.x - v.z) * a2.z, f = Math.max(0, k * ext + c * vr) * dt; a3.copy(a2).multiplyScalar(-f); tv.set(lp.x + a1.x, lp.y + a1.y, lp.z + a1.z); if (!l.fixed) b.applyImpulseAtPoint(a3, tv, true); fx += a3.x; fy += a3.y; fz += a3.z; a3.negate(); body.applyImpulse(a3, true); }
      if (l.fixed) continue; const w = l.support > .5 ? 0 : windPush(b, l.kg, l.area, lp.y, dt); l.vx += (fx + Math.cos(S.windDir) * w) / l.kg; l.vy += fy / l.kg; l.vz += (fz + Math.sin(S.windDir) * w) / l.kg;
      const low = lp.y - l.floor < 9, I = l.kg * (l.def.size[0] ** 2 + l.def.size[2] ** 2) / 12; l.pulled = false;
      if (pull && l === S.load && l.support < .5) { // the connectors have it by the ends: they pull it over the holes and square it up
        l.pulled = true; const ax = clamp(2.6 * (pull.x - lp.x) - 2.4 * lv.x, -.9, .9), az = clamp(2.6 * (pull.z - lp.z) - 2.4 * lv.z, -.9, .9), e = yawErr(lq, pull.yaw); tv.set(ax * l.kg * dt, 0, az * l.kg * dt); b.applyImpulse(tv, true); l.vx += ax * dt; l.vz += az * dt; tv.set(0, I * clamp(3 * e - 3 * lw.y, -.8, .8) * dt, 0); b.applyTorqueImpulse(tv, true);
      } else if (l.support < .3) { tv.set(0, I * (stick.turn * .16 - lw.y * (low ? .9 : .35)) * dt, 0); b.applyTorqueImpulse(tv, true); }
    }
    S.hook.copy(pHook); S.hookV.copy(vHook);
  }
  const yawErr = (q, yaw) => { const a = 2 * Math.atan2(q.y, q.w); let d = yaw - a; d -= Math.PI * Math.round(d / Math.PI); return d; };
  function hit(l, dv) { S.hits++; sim.audio.play('thud', { volume: clamp(dv, .2, 1) }); radio('Renzo', dv > .8 ? 'Stop! You hit the steel hard. Hold it there.' : 'You touched something. Stop, then come back off it.', { urgent: 1 }); penal(dv > .8 ? 18 : 8, 'Load struck something', { kpi: 'safety' }); sim.bus.emit('crane:hit', { load: l.id, speed: dv }); }
  // block and load as one point mass, for the unattended cycle
  function pendulum(dt) { const p = S.hook, v = S.hookV; a1.subVectors(p, S.anchor); const d = a1.length(), over = d - S.rope; a1.divideScalar(d || 1); v.y -= G * dt; let T = 0; if (over > 0) { T = Math.max(0, 260 * over + 16 * (a2.subVectors(v, anchorV).dot(a1) - (S.ropeRate || 0))); v.addScaledVector(a1, -T * dt); } const w = S.wind / 3.6, f = .001 * w * w; v.x += Math.cos(S.windDir) * f * dt; v.z += Math.sin(S.windDir) * f * dt; v.multiplyScalar(1 - .1 * dt); p.addScaledVector(v, dt); S.tension = T * (HOOK_KG + (S.cycleKg || 0)); }

  // ---- unattended cycle: one beam from the timbers by the shake-out yard to Level 3 and back --------------------------
  const cyc = { i: 0, t: 0, at: 'yard' }, pa = A0, pb = polar(PICK), SETY = PICK.top - PICK.d; // underside of the beam when it is in
  const PLAN = [['rig', 'Slinging the next beam'], ['test', 'Test lift'], ['up', 'Hoisting'], ['go', 'Flying the beam to Level 3'], ['down', 'Lowering to the connectors'], ['set', 'Connectors have it'], ['bolt', 'Two bolts in each end'], ['slack', 'Taking the slings off'], ['clear', 'Hoisting clear'], ['back', 'Back for the next piece'], ['wait', 'Next piece']];
  const seen = (x, y, z, r) => { ball.center.set(x, y, z); ball.radius = r; return a1.copy(ball.center).sub(sim.camera.position).length() < 140 && fr.intersectsSphere(ball); }, ball = new THREE.Sphere(), fr = new THREE.Frustum(), pm = new THREE.Matrix4();
  function cycle(dt) {
    const min = sim.time.minutes % 1440, off = min < 420 || min > 930, windy = S.gust > SPEC.limit, name = PLAN[cyc.i][0]; S.cycle = PLAN[cyc.i][1]; cyc.t += dt; S.resting = off;
    const to = (p, k = .75) => { const e = wrap(p.a - S.slew), er = p.r - S.radius0, m = slewMax(); stick.slew = seek(e, m * k, m * .2) / m; const tang = Math.max(6, S.len * Math.sin(S.ang)); stick.ang = clamp(er / tang * 1.1 / MAX.ang, -1, 1) * .9; return Math.abs(e) < .006 && Math.abs(er) < .12 && Math.abs(S.slewV) < .002; }, hookTo = (y, k = .7) => { const e = y - (S.anchor.y - S.rope); stick.hoist = seek(e, MAX.hoist * k, ACC.hoist) / MAX.hoist; return Math.abs(e) < .05; }, next = () => { cyc.i = (cyc.i + 1) % PLAN.length; cyc.t = 0; };
    stick.slew = stick.ang = stick.hoist = stick.turn = stick.len = 0; const low = NEXT.y + REACH, set = SETY + REACH; S.cycleKg = cyc.at === 'hook' ? PICK.kg : 0;
    if ((off || windy) && (cyc.at !== 'hook')) { S.cycle = windy && !off ? 'Stopped, wind over the limit for steel' : 'Shut down for the day'; if (cyc.i < 2 || cyc.i > 7) { hookTo(TRAVEL + 4); return; } }
    if (name === 'rig') { to(pa); hookTo(low + .02); if (cyc.t > 14) { cyc.at = 'hook'; next(); } } else if (name === 'test') { to(pa); hookTo(low + .5, .25); if (cyc.t > 7) next(); } else if (name === 'up') { to(pa); if (hookTo(TRAVEL)) next(); } else if (name === 'go') { hookTo(TRAVEL); if (to(pb) && cyc.t > 4) next(); } else if (name === 'down') { to(pb); if (hookTo(set + .9) && cyc.t > 3) next(); }
    else if (name === 'set') { to(pb); if (cyc.t > 4 && hookTo(set, .16) && cyc.t > 8) { next(); cyc.at = 'steel'; } } else if (name === 'bolt') { to(pb); hookTo(set); if (cyc.t > 26) next(); } else if (name === 'slack') { to(pb); hookTo(set - .35, .2); if (cyc.t > 9) next(); } else if (name === 'clear') { to(pb); if (hookTo(TRAVEL)) next(); } else if (name === 'back') { hookTo(TRAVEL); if (to(pa) && cyc.t > 4) next(); } else if (name === 'wait') { to(pa); hookTo(low + 1.6); if (cyc.t > 5 && ((!seen(PICK.x, PICK.y, PICK.z, 5) && !seen(NEXT.x, NEXT.y, NEXT.z, 5)) || cyc.t > 240)) { cyc.at = 'yard'; next(); } }
  }

  // ---- loads ------------------------------------------------------------------------------------------
  const ground = (x, z, from = 30) => { const r = ph.ray({ x, y: from, z }, DOWN, from + 12, { groups: ph.GROUPS.solidRay }); return r ? r.point.y : GRADE; };
  function spawn(id, x, y, z, yaw = 0) { // y = underside
    const def = LOADS[id], group = buildLoad(sim, id), [sx, sy, sz] = def.solid || def.size, kg = def.kg, cols = [{ box: [sx / 2, sy / 2, sz / 2], mass: kg * (def.foot ? .9 : 1), friction: .85 }]; if (def.foot) { const [fx, fy, fz, ox] = def.foot; for (const s of [-1, 1]) cols.push({ box: [fx, fy, fz], at: [s * ox, -sy / 2 + fy, 0], mass: kg * .05, friction: .85 }); }
    const quat = new THREE.Quaternion().setFromAxisAngle(UP, yaw), pos = V(x, y + sy / 2 + .02, z), t = ph.dynamic(group, { pos, quat, colliders: cols, linDamp: .015, angDamp: .45, tag: 'crane-load', sleep: false, info: { surface: 'metal' } }); scene.add(group); group.position.copy(pos); group.quaternion.copy(quat);
    const l = { id, uid: ++serial, def, name: def.name, kg, group, track: t, body: t.body, lugs: def.lugs.map((g) => V(...g)), reach: 0, area: def.size[1] * def.size[0] * def.cd * .8, hooked: false, fixed: false, support: 1, grounded: 1, air: 0, touch: 0, impact: 0, hitT: 0, floor: y, vx: 0, vy: 0, vz: 0, primed: false, pulled: false }; loads.push(l); return l;
  }
  function remove(l) { if (S.load === l) S.load = null; ph.removeBody(l.track); scene.remove(l.group); l.group.traverse((m) => m.geometry?.dispose()); loads = loads.filter((x) => x !== l); }
  const clear = () => { while (loads.length) remove(loads[0]); S.load = null; S.loadId = null; pull = null; };
  const topOf = (l) => l.body.translation().y + l.def.size[1] / 2, bottomOf = (l) => l.body.translation().y - l.def.size[1] / 2, legHeight = (l) => { const g = l.lugs[0]; return Math.sqrt(Math.max(.1, l.def.leg ** 2 - g.x ** 2 - g.z ** 2)); };
  // The load the riggers could reach with the hook where it is now. reason explains why not.
  function candidate() { let best = null, bd = 6; const p = S.hook; for (const l of loads) { if (l.fixed) continue; const q = l.body.translation(), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = l; } } if (!best) return { reason: 'Nothing under the hook. Bring it over a load first.' }; const gap = p.y - SPEC.throat - topOf(best), top = best.lugs[0].y - best.def.size[1] / 2 + legHeight(best); if (bd > 1.5) return { l: best, reason: `The hook is ${bd.toFixed(1)} m off. We do not drag a load sideways.` }; if (gap > top + .35) return { l: best, reason: `Lower the hook ${(gap - top).toFixed(1)} m more.` }; if (gap < -.2) return { l: best, reason: 'The block is too low. Raise it a little.' }; return { l: best, ok: true }; }
  function hookOn(l, instant) { l.hooked = true; l.reach = Math.hypot(l.lugs[0].x, l.lugs[0].z, legHeight(l) + SPEC.throat); l.touch = l.impact = 0; l.air = 0; S.load = l; S.loadId = l.id; if (!instant) S.busy = 1.2; sim.bus.emit('crane:hook', { load: l.id }); sim.audio.play('clank'); }
  function unhook() { const l = S.load; if (!l) return; l.hooked = false; S.load = null; S.loadId = null; S.busy = .8; sim.audio.play('clank'); sim.bus.emit('crane:unhook', { load: l.id, impact: l.impact }); }
  function hookBtn() {
    if (S.busy > 0) return; if (S.load) { const l = S.load, no = tasks.mayUnhook?.(l); if (no) { radio('Renzo', no, { seconds: 4 }); return; } if (l.fixed ? S.tension > HOOK_KG * G + l.kg * G * .25 : l.support < .8) { radio('Renzo', l.fixed ? 'There is still weight on the slings. Lower a little.' : 'It is still on the rope. Set it down and give me slack.', { seconds: 3 }); return; } unhook(); return; }
    const c = candidate(); if (c.ok) { hookOn(c.l); radio('Renzo', `${c.l.name}, ${c.l.kg} kg. Slings are on, tag line is on. Take the slack slowly.`); } else radio('Renzo', c.reason, { seconds: 4 });
  }

  // ---- seat ------------------------------------------------------------------------------------
  function place(o) { if (o.slew != null) S.slew = was.slew = o.slew; if (o.len != null) S.len = was.len = o.len; if (o.r != null) S.ang = angleFor(o.r, S.len) ?? S.ang; if (o.ang != null) S.ang = o.ang; was.ang = S.ang; S.slewV = S.angV = S.lenV = S.ropeV = S.ropeRate = 0; frame(); if (o.hook != null) S.rope = Math.max(SPEC.ropeMin, S.anchor.y - o.hook); hang(); was.hook.copy(S.hook); if (track) { track.prev.p.copy(S.hook); track.cur.p.copy(S.hook); hookG.position.copy(S.hook); } }
  const standing = () => { S.lift = SPEC.lift; S.pitch = S.roll = S.tilt = 0; S.half = false; S.cwt = SPEC.cwt; for (let i = 0; i < 4; i++) { S.ext[i] = 1; S.jack[i] = i === 2 ? .24 : .37; } S.goto = null; showMats(null); showTape(true); };
  function enter() {
    S.mode = 'player'; S.fine = false; S.busy = 0; S.hold = false; stick.slew = stick.ang = stick.hoist = stick.turn = stick.len = 0; standing(); if (S.anchor.y - S.rope < 12) S.rope = S.anchor.y - TRAVEL; frame(); hang(); S.steps = 0; S.stock = false; S.hits = 0; warned = new Set(); pass.last = -99; S.caught = null; S.caughtT = 0; body3d.seat(true);
    track = ph.dynamic(hookG, { pos: S.hook, colliders: [{ box: [.3, .36, .15], mass: HOOK_KG }], linDamp: .03, angDamp: 1, tag: 'crane-hook', sleep: false }); body = track.body; body.setEnabledRotations(false, false, false, true); sim.zones.get('steelwing') && sim.zones.ensure('steelwing');
  }
  function stock() { S.stock = true; spawn('beam', NEXT.x, NEXT.y, NEXT.z, Math.PI / 2); spawn('test', TEST.x, TEST.y, TEST.z, .1); }
  function exit() { clear(); ph.removeBody(track); track = body = null; S.mode = 'cycle'; S.override = null; S.fine = false; setAim(null); tasks.reset(); standing(); body3d.seat(false); cyc.i = 9; cyc.t = 0; cyc.at = 'yard'; place({ r: clamp(S.radius, 8, 32), len: SPEC.boomMax, hook: TRAVEL }); run()?.cut?.('Climbing down'); return [91.9, GRADE, 20.6, -Math.PI / 2]; }

  // ---- fixed step -----------------------------------------------------------------------------
  function fixed(dt) {
    if (S.far) return; readWind(dt); S.busy = Math.max(0, S.busy - dt); S.horn += dt; was.hook.copy(S.hook); S.steps++; S.radius0 = SPEC.pivot[0] + S.len * Math.cos(S.ang);
    if (S.mode === 'cycle') cycle(dt); else if (S.steps === 4 && !run()?.task && !S.stock) stock(); if (S.busy > 0) stick.slew = stick.ang = stick.hoist = stick.len = 0;
    // nobody turns the crane while a person stands inside the swing of the counterweight
    if ((holdT -= dt) < 0) { holdT = .2; const p = sim.player.pos, on = S.mode === 'cycle' && Math.hypot(p.x - SPEC.x, p.z - SPEC.z) < SPEC.tail + 1 && p.y < 4; if (on && !S.hold && !S.told) { S.told = true; sim.npc.impl?.say?.('mobilecrane-signal', 'Stop the swing! You are inside the tape. The counterweight does not see you. Step out.'); sim.score?.learn?.('machine-mobile-crane'); } S.hold = on; }
    motion(dt); if (body) { if (!S.goto) bodies(dt); else S.tension = 0; } else pendulum(dt); q1.setFromAxisAngle(UP, -S.slew); tail.move(a1.set(SPEC.x, GRADE + S.lift, SPEC.z), q1);
    const t = Math.max(0, S.tension / G - HOOK_KG) / 1000; S.tonnes += ((t < .05 ? 0 : t) - S.tonnes) * Math.min(1, dt * 2.6); a1.subVectors(S.hook, S.anchor); S.swingOut = a1.dot(dirOut); S.swingSide = a1.dot(dirSide); S.swing = Math.hypot(S.swingOut, S.swingSide); a2.subVectors(S.hookV, anchorV); S.swingVo = a2.dot(dirOut); S.swingVs = a2.dot(dirSide);
    S.radius = Math.max(3, SPEC.pivot[0] + S.len * Math.cos(S.ang) + Math.max(0, S.swingOut)); S.capacity = capacity(S.radius, S.len, { half: S.half, cwt: S.cwt, tilt: S.tilt }); S.gross = S.goto ? 0 : S.tonnes + (SPEC.hook + SPEC.rigging) / 1000; S.pct = S.gross / Math.max(.05, S.capacity); S.height = S.hook.y - SPEC.throat - GRADE; if (body && !S.goto) watch(dt);
  }
  // Things a good crew would shout about
  function watch(dt) {
    const l = S.load; if ((foulT -= dt) < 0) {
      foulT = .25; const old = S.foul; tv.subVectors(S.hook, S.anchor); const d = tv.length() - 1.2; S.foul = d > 1 && ph.ray(S.anchor, tv.normalize(), d, { groups: ph.GROUPS.solidRay }) ? 'rope' : false;
      const ca = Math.cos(S.ang), sa = Math.sin(S.ang); a1.set(SPEC.x, GRADE + S.lift + SPEC.pivot[1], SPEC.z).addScaledVector(dirOut, SPEC.pivot[0] + 7 * ca + .45 * sa).addScaledVector(UP, 7 * sa - .45 * ca); a2.copy(dirOut).multiplyScalar(ca).addScaledVector(UP, sa); if (S.len > 11 && ph.ray(a1, a2, S.len - 7.5, { groups: ph.GROUPS.solidRay })) S.foul = 'boom'; if (S.foul && !old && !S.quiet) { penal(S.foul === 'boom' ? 15 : 6, S.foul === 'boom' ? 'Boom against the steel' : 'Hoist rope against the steel', { kpi: 'safety' }); }
      if (l) { a3.copy(l.body.translation()); const g = ph.ray(a3, DOWN, 60, { groups: ph.GROUPS.solidRay }); l.floor = g ? g.point.y : GRADE; }
    }
    if (S.wind > S.limit && l && l.support < .1) { S.over = (S.over || 0) + dt; if (S.over > 8) { S.over = 0; penal(10, 'Flying a load above the wind limit', { kpi: 'safety' }); } } else S.over = 0;
    if ((peopleT -= dt) < 0) { peopleT = .5; if (l && l.support < .1) { const p = l.body.translation(), low = p.y - l.def.size[1] / 2, below = []; for (const n of sim.npc.list) { const q = n.pos; if (!q || n.floating || /signal|hook|rigger/.test(n.id || '') || Math.abs(q.x - p.x) > 1.4 + l.def.size[2] || Math.abs(q.z - p.z) > 1.2 + l.def.size[0] / 2 || low - q.y < 2.6 || q.y < l.floor - 1) continue; below.push(n); } const n = under(l, S, below, warned, pass, sim.elapsed); if (n) { penal(6, 'Load over people without a warning', { kpi: 'safety', max: 18 }); radio('Renzo', `${n.name || 'Somebody'} is under your load. Horn, then wait.`, { urgent: 1 }); } } }
    const had = S.caught, c = caught(l, S, dt, ph, dirOut, dirSide, body, HOOK_KG); if (c && !had) radio('Renzo', c.fixed ? 'Stop hoisting. The bolts are in, you are pulling on the building.' : `Stop hoisting. ${l ? 'The load' : 'The hook block'} is caught on ${c.what}.`, { urgent: 1 }); if (l && (stick.slew || stick.ang || stick.hoist || stick.len)) l.moved = true;
    if (S.warn && (beep -= dt) < 0) { beep = S.lockout ? .45 : 1.1; sim.audio.play('crane-alarm', { rate: S.lockout ? 1.3 : 1, volume: .5 }); }
  }

  // ---- mats and tape are bones of the crane's own meshes, so a job can put them down one by one ------------------------
  function showMats(list) { body3d.mats?.(list || ['pad', 'pad', 'timber', 'pad']); }
  function showTape(on, dist = 5) { body3d.tape?.(on, dist); }

  // ---- drawing --------------------------------------------------------------------------------
  function update(dt) {
    const c = sim.camera.position, d = Math.hypot(c.x - SPEC.x, c.z - SPEC.z), za = sim.zones.active; S.far = S.mode === 'cycle' && (d > 330 || (za && !za.exterior && ['b1', 'l1', 'l2'].includes(za.id))); const vis = !S.far; if (vis !== S.vis) { S.vis = vis; body3d.rig.visible(vis); hookG.visible = ropes.mesh.visible = vis; }
    if (!vis) { idleBeam.visible = idleTest.visible = false; sound?.stop?.(1); sound = null; return; } fr.setFromProjectionMatrix(pm.multiplyMatrices(sim.camera.projectionMatrix, sim.camera.matrixWorldInverse));
    const k = ph.alpha, mix = (a, b) => a + (b - a) * k; R.slew = mix(was.slew, S.slew); R.ang = mix(was.ang, S.ang); R.len = mix(was.len, S.len); R.lift = mix(was.lift, S.lift); R.pitch = mix(was.pitch, S.pitch); R.roll = mix(was.roll, S.roll); R.c = Math.cos(R.slew); R.s = Math.sin(R.slew); body3d.pose(R); if (body) R.hook.copy(hookG.position); else { R.hook.lerpVectors(was.hook, S.hook, k); hookG.position.copy(R.hook); }
    const r = SPEC.pivot[0] + R.len * Math.cos(R.ang), y = GRADE + R.lift + SPEC.pivot[1] + R.len * Math.sin(R.ang) - .3; R.tip.set(SPEC.x + R.c * r, y, SPEC.z + R.s * r); a1.copy(R.tip).sub(R.hook).normalize(); q1.setFromUnitVectors(UP, a1); qh.setFromAxisAngle(UP, -R.slew); hookIn.quaternion.copy(q1).multiply(qh); R.throat.set(0, -.7, 0).applyQuaternion(hookIn.quaternion).add(R.hook);
    const thick = d > 90 ? .026 : .013; for (const s of [0, 1]) { const o = s ? .2 : -.2; a2.set(R.tip.x + R.c * o, y + .1, R.tip.z + R.s * o); a3.set(o * 1.2, .08, 0).applyQuaternion(hookIn.quaternion).add(R.hook); ropes.set(ROPE + s, a2, a3, thick); }
    for (const s of [0, 1]) { const o = s ? .09 : -.09, u = Math.cos(R.ang), w = Math.sin(R.ang), at3 = (l, v, t) => { const q = SPEC.pivot[0] + l * u - v * w; return t.set(SPEC.x + R.c * q - R.s * o, GRADE + R.lift + SPEC.pivot[1] + l * w + v * u, SPEC.z + R.s * q + R.c * o); }; ropes.set(LINE + s, at3(-.6, .5, a2), at3(R.len - .62, .46, a3), .011); }
    drawLoad(); const idle = S.mode === 'cycle'; idleTest.visible = idle; if (idle) { idleTest.position.set(TEST.x, TEST.y + .4, TEST.z); idleTest.rotation.y = .1; }
    const work = clamp(Math.abs(S.slewV) / .06 * .5 + Math.abs(S.ropeV) * .6 + Math.abs(S.angV) / .021 * .6 + Math.abs(S.lenV) * 2 + (S.effort || 0)), on = !(idle && S.resting) && d < 160; if (on && !sound) sound = sim.audio.loop('mobile-crane', { pos: V(SPEC.x, 1.5, SPEC.z), volume: .55, load: 0 }); if (!on && sound) { sound.stop?.(1); sound = null; } sound?.set({ load: work, rate: .92 + work * .16 }); if (body) tasks.update(dt);
  }
  const LUG = BEAM.lugs.map((g) => V(...g)), YAW = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 2);
  function drawLoad() {
    let g = null, lugs = null; const idle = !body; idleBeam.visible = idle; if (S.load) { g = S.load.group; lugs = S.load.lugs; } else if (idle) { if (cyc.at === 'hook') { idleBeam.quaternion.copy(q1).multiply(YAW); idleBeam.position.set(0, -(REACH - PICK.d / 2), 0).applyQuaternion(q1).add(R.hook); } else { idleBeam.quaternion.copy(YAW); if (cyc.at === 'steel') idleBeam.position.set(PICK.x, PICK.y, PICK.z); else idleBeam.position.set(NEXT.x, NEXT.y + PICK.d / 2, NEXT.z); } const n = PLAN[cyc.i][0]; if (cyc.at === 'hook' || n === 'rig' || n === 'bolt' || (n === 'slack' && cyc.t < 6)) { g = idleBeam; lugs = LUG; } }
    for (let i = 0; i < 4; i++) { if (!lugs || i >= lugs.length) { ropes.hide(LEG + i); continue; } a2.copy(lugs[i]).applyQuaternion(g.quaternion).add(g.position); ropes.set(LEG + i, a2, R.throat, .013); }
    const fly = g && (S.load ? S.load.support < .3 && !S.load.fixed && S.load.id === 'beam' : cyc.at === 'hook'), fl = S.load ? S.load.floor : GRADE; for (let i = 0; i < 2; i++) { if (!fly) { ropes.hide(TAG + i); continue; } a2.set(i ? 4.1 : -4.1, -.2, 0).applyQuaternion(g.quaternion).add(g.position); a3.copy(a2); a3.y -= Math.min(6, Math.max(.4, a2.y - fl - .1)); a3.x -= S.hookV.x * .35; a3.z -= S.hookV.z * .35; ropes.set(TAG + i, a2, a3, .011); }
    if (body && run()?.camera !== 'cab' && !S.blind && !S.goto) { const l = S.load, low = l ? g.position.y - l.def.size[1] / 2 : R.hook.y - .85, f = l ? l.floor : S.floorAt ?? GRADE; a2.set(l ? g.position.x : R.hook.x, low, l ? g.position.z : R.hook.z); a3.copy(a2); a3.y = f; if (low - f > .3) ropes.set(LASER, a3, a2, .018); else ropes.hide(LASER); a2.copy(a3); a2.y += .03; ropes.set(LASER + 1, a3, a2, .26); if (!l && sim.engine.frame % 10 === 0) S.floorAt = ground(R.hook.x, R.hook.z, R.hook.y - 1.2); } else { ropes.hide(LASER); ropes.hide(LASER + 1); }
  }

  // ---- operator's view of it ---------------------------------------------------------------------
  function setAim(t) { aim = t; } // {x, y (surface), z}
  const off = { side: 0, out: 0, turn: 0, dr: 0, dy: 0, dist: 0 };
  function toward(t = aim) { if (!t) return null; const l = S.load, p = l ? l.body.translation() : S.hook, dx = t.x - S.anchor.x, dz = t.z - S.anchor.z, pt = polar(t); off.out = dx * dirOut.x + dz * dirOut.z; off.side = dx * dirSide.x + dz * dirSide.z; off.turn = wrap(pt.a - S.slew); off.dr = pt.r - S.radius0; off.dist = Math.hypot(t.x - p.x, t.z - p.z); off.dy = (l ? p.y - l.def.size[1] / 2 : p.y - SPEC.throat) - t.y; return off; }
  function guide(t = aim) { const o = toward(t); if (!o) return ''; const out = [], deg = Math.abs(o.turn) * 57.3; if (deg > 6) out.push(`slew ${o.turn > 0 ? 'right' : 'left'} ${Math.round(deg)}°`); else if (Math.abs(o.side) > .4) out.push(`${o.side > 0 ? 'right' : 'left'} ${Math.abs(o.side).toFixed(1)} m`); const r = deg > 6 ? o.dr : o.out; if (Math.abs(r) > .4) out.push(`boom ${r > 0 ? 'down' : 'up'}, ${Math.abs(r).toFixed(1)} m ${r > 0 ? 'further out' : 'closer'}`); return out.join(', '); }
  const local = (x, y, z, o) => o.set(SPEC.x + x * R.c - z * R.s, GRADE + R.lift + y, SPEC.z + x * R.s + z * R.c), orbit = (cam, look, t, D, yaw, pitch, lo = GRADE + 1.2) => { const a = yaw - look.yaw, p = clamp(pitch - look.pitch, -.1, 1.45); D /= look.zoom; cam.position.set(t.x + Math.cos(a) * Math.cos(p) * D, Math.max(t.y + Math.sin(p) * D, lo), t.z + Math.sin(a) * Math.cos(p) * D); cam.lookAt(t); };
  const aside = (cam, D) => { if (!S.form) return; if (cam.aspect > 1) cam.translateX(D * .3); else cam.translateY(-D * .19); }; // make room for the form
  const scope = createScope(h, sim), seat = V(SPEC.x + 3.3, GRADE + 1.3, SPEC.z + .3), ease = V();
  const machine = {
    id: 'mobile-crane', imperial: true, name: 'Mobile crane MC-2', kind: 'mobile crane', topic: 'machine-mobile-crane', icon: 'crane', foreman: 'Dov', enterText: 'Three points of contact, up to the cab', seatLabel: 'Climb into the crane',
    blurb: '60 tonnes on the nameplate, 1.6 tonnes at the reach we need. It stands on four feet you have to trust, and its chart changes with every metre of boom. Set it up right and the picking is the easy part.',
    seat: () => seat, r: 2.6, state: S, chart: CHART, limits: { beam: SPEC.limit, any: 50 },
    controls: { left: 'Slew / Boom', right: 'Hoist', lift: 'Telescope', hints: { left: { up: 'Boom down', down: 'Boom up', left: 'Left', right: 'Right' }, right: { up: 'Up', down: 'Down', right: 'Turn' } } },
    buttons: [{ id: 'hook', key: 'use', icon: 'hand', label: () => (S.load ? 'Unhook' : 'Hook on'), when: () => !S.noHook, active: () => (S.load ? (S.load.fixed ? tasks.job?.stage !== 'bolt' : S.load.grounded > .4) : !!candidate().ok), press: hookBtn }, { id: 'fine', icon: 'target', label: 'Fine', when: () => !S.noHook, active: () => S.fine, press: () => { S.fine = !S.fine; } }, { id: 'horn', key: 'jump', icon: 'speaker', label: 'Horn', when: () => !S.goto, press: () => { S.horn = 0; sim.audio.play('horn'); } }, { id: 'luff', key: 'grab', label: 'Level luff', when: () => !S.noHook, active: () => S.levelLuff, press: () => { S.levelLuff = !S.levelLuff; } }, ...['a', 'b'].map((q) => ({ id: 'job-' + q, icon: () => tasks.button?.(q)?.icon, label: () => tasks.button?.(q)?.label || '', hold: true, when: () => !!tasks.button?.(q), press: () => tasks.button?.(q)?.press?.(), release: () => tasks.button?.(q)?.release?.() }))],
    cameras: [
      { id: 'load', label: 'Load', orbit: true, fov: 58, get(cam, _s, look) { const l = S.load, g = l ? l.group.position : R.hook; a4.set(g.x, g.y + (l ? 1.4 : -.4), g.z); orbit(cam, look, a4, l ? 13 : 11, R.slew + Math.PI + .62, .5); } },
      { id: 'cab', label: 'Cab', fov: 74, get(cam) { local(.72, 2.68, -1.07, cam.position); const g = R.hook, dx = g.x - cam.position.x, dz = g.z - cam.position.z, yaw = -R.slew - Math.PI / 2, ty = clamp(Math.atan2(g.y - cam.position.y, Math.hypot(dx, dz)), -.5, 1.05), side = wrap(Math.atan2(-dx, -dz) - yaw); cabPitch += (ty - cabPitch) * .06; cabYaw += (clamp(side, -.6, .6) - cabYaw) * .05; cam.rotation.set(cabPitch, yaw + cabYaw, 0); } },
      { id: 'hook', label: 'Boom head camera', look: false, fov: 40, get(cam) { cam.position.copy(R.tip); cam.position.y -= .9; const len = Math.max(6, cam.position.y - (S.load ? S.load.floor : S.floorAt ?? 0)); this.fov = clamp(2 * Math.atan(8.5 / len) * 57.3, 22, 62); cam.up.set(R.c, 0, R.s); a4.copy(cam.position); a4.y -= 10; cam.lookAt(a4); cam.up.copy(UP); } },
      { id: 'signal', label: 'Signal person', orbit: true, fov: 62, get(cam, _s, look) { const g = S.load?.group.position || R.hook, up = g.z < 9; ease.set(up ? 88.4 : 92.6, up ? PICK.top + 1.75 : GRADE + 1.7, up ? -9.2 : 17.2); cam.position.copy(ease); a4.copy(g); if (up) a4.y = clamp(a4.y, PICK.top - .4, PICK.top + 14); cam.lookAt(a4); cam.rotateOnWorldAxis(UP, look.yaw); cam.rotateX(look.pitch); } },
      { id: 'site', label: 'Whole crane', orbit: true, fov: 55, get(cam, _s, look) { a4.set((SPEC.x + R.tip.x) / 2, R.tip.y * .42, (SPEC.z + R.tip.z) / 2); const D = Math.max(20, R.tip.y * 1.5) * (cam.aspect < 1 ? 1.25 : 1); orbit(cam, look, a4, D, R.slew + 1.75, .12, 2); aside(cam, D); } },
      { id: 'stand', label: 'Outriggers', orbit: true, fov: 52, get(cam, _s, look) { a4.set(SPEC.x, GRADE + 1.1, SPEC.z); const D = cam.aspect < 1 ? 21 : 13.5; orbit(cam, look, a4, D, -.5, .5); aside(cam, D); } },
    ],
    enter, exit, drive(dt, s) { const f = (v) => Math.sign(v) * Math.abs(v) ** 1.5; stick.slew = f(s.left.x); stick.ang = f(s.left.y); stick.hoist = f(s.right.y); stick.turn = f(s.right.x); stick.len = f(s.lift || 0); tasks.gate?.(stick, dt); },
    leave: () => (S.load && !S.load.fixed && S.load.support < .5 ? 'There is a load on the hook. An operator never leaves the seat with a load in the air. Set it down and unhook first.' : S.load?.fixed ? 'The slings are still on the beam. Give slack and unhook first.' : null),
    telemetry() {
      const own = tasks.telemetry?.(); if (own) return own; const w = S.gust >= S.limit ? 'stop' : S.gust >= S.limit * .8 ? 'warn' : false;
      return [{ label: 'Of chart', value: Math.round(Math.min(9.99, S.pct) * 100), unit: '%', bar: Math.min(1, S.pct), warn: S.lockout ? 'stop' : S.warn ? 'warn' : false }, { label: 'Gross', value: (S.gross || 0).toFixed(2), unit: 't' }, { label: 'Radius', value: S.radius.toFixed(1), unit: 'm' }, { label: 'Hook', value: S.height.toFixed(1), unit: 'm', warn: S.upper }, { label: 'Wind', value: Math.round(S.wind), unit: 'km/h', warn: w }, { label: 'Chart', value: S.capacity.toFixed(2), unit: 't' }, { label: 'Boom', value: S.len.toFixed(1), unit: 'm' }];
    },
    coach() {
      if (S.caught) return S.caught.fixed ? 'The beam is bolted in and you are lifting the building. Lower until the slings go slack.' : `${S.load ? 'The load is' : 'The block is'} caught on ${S.caught.what}, that is why the gauge jumps. Lower until the rope goes light${{ left: ', slew left a little', right: ', slew right a little', in: ', boom up a little', out: ', boom down a little' }[S.caught.way] || ''}, then lift again.`; if (S.lockout) return 'Overload lockout. Only boom up and lower still work. Bring it closer to you.'; if (S.foul === 'boom') return 'The boom is against the steel. Boom up now.'; if (S.foul) return 'The rope is against the steel. Go back the way you came.'; if (S.load && !S.load.fixed && S.gust > S.limit) return `Gusts are over ${S.limit} km/h, the limit for flying beams. Land it.`; if (S.warn) return `${Math.round(S.pct * 100)}% of chart. Booming down makes it worse, booming up makes it better.`;
      if (S.telLock) return 'No telescoping with a load in the air on this chart. Set the boom length first, then pick.'; if (S.upper && (stick.hoist > .1 || stick.len > .1)) return 'Two-block alarm: the hook is right under the boom head. Pay out rope before you go further.'; if (S.slack && stick.hoist < -.1 && !tasks.job) return 'The rope is slack. Do not pile it on the load.'; if (S.swing > 2 && S.load && !S.load.fixed) return 'Big swing. Let go of everything, wait for the load to run away from you, then follow it and stop above it.'; return tasks.coach?.() || null;
    },
    overlay: { mount(el) { el.append(scope.el); tasks.mount(el); }, update(dt) { scope.el.classList.toggle('hidden', !!S.blind || !!S.noScope); scope.draw(dt, S, aim ? toward() : null); }, unmount() { tasks.unmount(); } },
    inspection: ['outrigger', 'hook', 'rope', 'chart', 'hose', 'tire', 'leak', 'tag'], tasks: [],
  };
  const api = { S, sim, R, stick, SPEC, machine, place, spawn, remove, clear, ground, hookOn, unhook, candidate, setAim, toward, guide: (t) => { const s = guide(t); return s.charAt(0).toUpperCase() + s.slice(1); }, polar, topOf, bottomOf, legHeight, radio, penal, yawErr, showMats, showTape, standing, stage: body3d, TRAVEL, STAND, cyc, PLAN, set pull(v) { pull = v; }, get pull() { return pull; }, get loads() { return loads; }, get aim() { return aim; }, get job() { return tasks.job; }, fixed, update };
  tasks = createTasks(api); machine.tasks = tasks.list; showMats(null); showTape(true); return api;
}
