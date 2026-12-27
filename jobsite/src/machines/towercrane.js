// Hammerhead tower crane TC-1 (Highline Crane): 62 m jib, 8 t, 2 part line. Geometry is in towercrane_mesh.js, jobs in towercrane_tasks.js.
//
// The hoist rope is a stiff one-way spring between the trolley and the hook block, and each sling leg is another one between the block and the
// load. Block and load are Rapier bodies, so the load swings, twists, lands, tips over and hits things like the real one. Forces go in as
// impulses before the physics step (semi-implicit), which keeps a light block above a heavy load stable at 60 Hz.
// With nobody in the seat the crane flies the concrete bucket on a small built-in pendulum without rigid bodies, or parks itself in high wind.
//
// Angles: slew 0 = jib to the east, growing = turning right (clockwise from above). Everything others may read is in machine.state.
import * as THREE from '../../vendor/three.js';
import { SITE, GRADE, LEVELS, inRect } from '../config.js';
import { SPEC, CHART, WIND, LOADS, capacity, buildStatic, buildSlew, buildTrolley, buildHook, buildCables, buildLoad, buildWindParts } from './towercrane_mesh.js';
import { createScope, CSS } from './towercrane_signals.js';
import { createTasks } from './towercrane_tasks.js';
import { strike, under, caught } from './crane_help.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v)), PI2 = Math.PI * 2, G = 9.81;
const wrap = (a) => { a %= PI2; return a > Math.PI ? a - PI2 : a < -Math.PI ? a + PI2 : a; }, near = (v, to, step) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step)), UP = V(0, 1, 0), DOWN = V(0, -1, 0);
const HOOK_KG = 520, K = 3e5, C = 9000;                              // hook block mass, rope and jib stiffness N/m, rope damping
const MAX = { slew: .078, trolley: 1.45, hoist: 1.35, hoistHeavy: .85 }, ACC = { slew: .0135, trolley: .42, hoist: .95 };
const NO_FLY = [SITE.bounds[0], SITE.bounds[1], SITE.bounds[2], SITE.bounds[3]]; // the hook stays inside the site fence: hospital north, street south
export const TIES = [LEVELS.l5.y - .15];
const TRAVEL = 36;                                                  // hook height that clears everything on Level 6

let crane = null;
export default {
  id: 'towercrane',
  init(sim) {
    document.head.append(sim.ui.h('style', { id: 'css-towercrane' }, CSS));
    sim.zones.define({ id: 'towercrane', name: 'Tower crane', lazy: false, chunk: [Infinity, Infinity], build(k) { buildStatic(k, sim, TIES); } });
    crane = createCrane(sim); sim.machines.add(crane.machine); sim.towercrane = crane;
  },
  fixed(dt) { crane.fixed(dt); },
  update(dt) { crane.update(dt); },
};

function createCrane(sim) {
  const { h } = sim.ui, ph = sim.physics, scene = sim.scene, home = 2.45;
  // Live state. Metres, seconds, radians, kilograms, km/h.
  const S = {
    mode: 'cycle', slew: home, slewV: 0, trolley: 22, trolleyV: 0, rope: SPEC.anchor - TRAVEL, ropeV: 0, lean: 0, hook: V(), hookV: V(), anchor: V(), radius: 22, height: TRAVEL, tension: 0, tonnes: 0, capacity: 8, pct: 0,
    load: null, loadId: null, swing: 0, swingOut: 0, swingSide: 0, swingVo: 0, swingVs: 0, wind: 12, gust: 14, windDir: .3, limit: WIND.any, vane: false, fine: false, busy: 0, horn: 9,
    warn: false, lockout: false, upper: false, slack: false, zone: '', foul: false, hits: 0, cycle: '', override: null,
  };
  // ---- parts -------------------------------------------------------------------
  const slewG = buildSlew(sim), trolleyG = buildTrolley(sim), hookG = new THREE.Group(), hookIn = buildHook(sim), wind = buildWindParts(sim); slewG.name = 'tower-crane'; slewG.position.set(SPEC.x, 0, SPEC.z); slewG.rotation.order = 'YXZ'; slewG.add(trolleyG, wind.cups, wind.sock); wind.cups.position.set(-.35, 58.92, .75); wind.sock.position.set(-.35, 59.9, 0); hookG.add(hookIn); scene.add(slewG, hookG);
  const ropes = buildCables(sim, 11); scene.add(ropes.mesh); const ROPE = 0, LEG = 2, TAG = 6, POUR = 8, LASER = 9; for (let i = 0; i < 2; i++) ropes.color(i, '#2f3234'); for (let i = LEG; i < TAG; i++) ropes.color(i, '#7d8488'); for (let i = TAG; i < POUR; i++) ropes.color(i, '#f0c419'); ropes.color(POUR, '#8b8880'); ropes.color(LASER, '#ff3b1f'); ropes.color(10, '#ff3b1f');
  const cycleLoad = buildLoad(sim, 'bucket'); cycleLoad.visible = false; scene.add(cycleLoad); for (const o of [slewG, hookG, ropes.mesh, cycleLoad]) o.userData.crane = true;
  const was = { slew: S.slew, trolley: S.trolley, hook: V(), load: V() }, R = { slew: S.slew, trolley: S.trolley, hook: V(), c: 1, s: 0, throat: V() }; // previous step, and what is drawn
  const stick = { slew: 0, trolley: 0, hoist: 0, turn: 0 }; let body = null, track = null, loads = [], serial = 0, tasks = null, aim = null, sound = {}, foulT = 0, peopleT = 0, warned = new Set(), cabPitch = -.5, cabYaw = 0, beep = 0, pouring = false;
  const a1 = V(), a2 = V(), a3 = V(), a4 = V(), tv = V(), q1 = new THREE.Quaternion(), dirOut = V(), dirSide = V(), anchorV = V(), vHook = V(), pHook = V(), qh = new THREE.Quaternion();
  const run = () => sim.machines.impl, radio = (who, text, o) => run()?.radio?.(who, text, o), penal = (...a) => run()?.penalize?.(...a);
  const frame = () => { const c = Math.cos(S.slew), s = Math.sin(S.slew); dirOut.set(c, 0, s); dirSide.set(-s, 0, c); S.anchor.set(SPEC.x + c * S.trolley, SPEC.anchor - S.trolley * S.lean, SPEC.z + s * S.trolley); anchorV.copy(dirOut).multiplyScalar(S.trolleyV).addScaledVector(dirSide, S.slewV * S.trolley); };
  frame(); S.hook.copy(S.anchor).y -= S.rope; was.hook.copy(S.hook);

  // ---- weather ------------------------------------------------------------------
  function readWind(dt) {
    const o = S.override, w = sim.weather, live = o ? o.kph : w?.windAt ? w.windAt(48) : 13 + 4 * Math.sin(sim.elapsed * .11) + 3 * Math.sin(sim.elapsed * .37); S.windDir = o?.dir ?? w?.windDir ?? .3; S.wind += (live - S.wind) * Math.min(1, dt * 1.5); S.gust = Math.max(S.wind, S.gust - dt * .25); S.limit = WIND[S.load?.def.wind || 'any'];
  }

  // ---- drive: joystick targets with ramps, limits and interlocks --------------------------------
  const seek = (err, v, a) => Math.sign(err) * Math.min(v, Math.sqrt(2 * a * .7 * Math.abs(err)));
  function motion(dt) {
    const k = S.fine ? .3 : 1, heavy = S.pct > .5, soft = S.fine ? .6 : 1; let vs = stick.slew * MAX.slew * k, vt = stick.trolley * MAX.trolley * k, vh = stick.hoist * (heavy ? MAX.hoistHeavy : MAX.hoist) * k;
    // rated capacity limiter: warns at 85%, at 100% only motions that reduce the load moment still work
    S.warn = S.pct >= .85; if (S.pct >= 1) S.lockout = true; else if (S.pct < .97) S.lockout = false; if (S.lockout) { vt = Math.min(0, vt); vh = Math.min(0, vh); }
    // hoist limits: block to trolley (two-blocking) and slack rope
    S.upper = S.rope <= SPEC.ropeMin + .02; if (vh > 0) vh = Math.min(vh, Math.max(0, (S.rope - SPEC.ropeMin) * 1.1)); if (S.rope <= SPEC.ropeMin) vh = Math.min(0, vh); S.slack = S.tension < HOOK_KG * G * .3 && S.rope - S.hook.distanceTo(S.anchor) > .5; if (S.slack) vh = Math.max(0, vh);
    if (vt > 0) vt = Math.min(vt, Math.max(0, (SPEC.rMax - S.trolley) * .9)); if (vt < 0) vt = Math.max(vt, Math.min(0, (SPEC.rMin - S.trolley) * .9));
    // zone limits: the trolley point may not leave the site
    S.zone = ''; if (!S.vane) { const t = 1.6, px = SPEC.x + Math.cos(S.slew + vs * t) * (S.trolley + vt * t), pz = SPEC.z + Math.sin(S.slew + vs * t) * (S.trolley + vt * t), out = (x, z) => (z < NO_FLY[1] ? NO_FLY[1] - z : 0) + (z > NO_FLY[3] ? z - NO_FLY[3] : 0) + (x > NO_FLY[2] ? x - NO_FLY[2] : 0), now = out(S.anchor.x, S.anchor.z), then = out(px, pz); if (then > 0 && then >= now) { const oS = out(SPEC.x + Math.cos(S.slew + vs * t) * S.trolley, SPEC.z + Math.sin(S.slew + vs * t) * S.trolley); if (oS > 0 && oS >= now) vs = 0; if (vt > 0) vt = 0; S.zone = pz < NO_FLY[1] ? 'hospital' : pz > NO_FLY[3] ? 'street' : 'property line'; } }
    if (S.vane) { const v = S.wind * 1.19 / 3.6, d = wrap(S.windDir - S.slew); S.slewV += (2.6e-5 * v * v * Math.sin(d) * (Math.abs(d) > 3 ? 1.6 : 1) - S.slewV * .22) * dt; S.slewV = clamp(S.slewV, -.06, .06); } else { const a = ACC.slew * soft * (Math.sign(vs) !== Math.sign(S.slewV) && S.slewV ? 1.7 : 1) * (S.zone ? 2.4 : 1); S.slewV = near(S.slewV, vs, a * dt); }
    S.trolleyV = near(S.trolleyV, vt, ACC.trolley * soft * dt); S.ropeV = near(S.ropeV, -vh, (vh && Math.sign(vh) === -Math.sign(S.ropeV || vh * -1) ? ACC.hoist : 1.7) * dt);
    was.slew = S.slew; was.trolley = S.trolley; S.slew += S.slewV * dt; S.trolley = clamp(S.trolley + S.trolleyV * dt, SPEC.rMin, SPEC.rMax); S.rope = Math.max(SPEC.ropeMin - .05, S.rope + S.ropeV * dt); S.lean += (clamp(S.tonnes * S.trolley / 160, 0, 1.2) * .0042 - S.lean) * Math.min(1, dt * 2.5); frame();
  }

  // ---- rope and slings on rigid bodies ---------------------------------------------------------
  function windPush(b, m, area, y, dt) { if (area < .05) return; const v = S.wind * Math.pow(Math.max(y, 3) / 48, .16) / 3.6, f = Math.min(.6125 * v * v * area, m * 9) * dt; tv.set(Math.cos(S.windDir) * f, 0, Math.sin(S.windDir) * f); b.applyImpulse(tv, true); return f; }
  function bodies(dt) {
    const p = body.translation(), v = body.linvel(); pHook.set(p.x, p.y, p.z); vHook.set(v.x, v.y, v.z); a1.subVectors(pHook, S.anchor); const d = a1.length(), over = d - S.rope; a1.divideScalar(d || 1); let T = 0;
    if (over > 0) { T = Math.max(0, K * over + C * (a2.subVectors(vHook, anchorV).dot(a1) - S.ropeV)); a2.copy(a1).multiplyScalar(-Math.min(T, 4e5) * dt); body.applyImpulse(a2, true); }
    windPush(body, HOOK_KG, .5, p.y, dt); S.tension = T;
    for (const l of loads) {
      const b = l.body, lp = b.translation(), lv = b.linvel(), lq = b.rotation(), lw = b.angvel();
      // what the ground and other objects did to it in the last step: anything our own forces do not explain
      if (l.primed) { const ex = lv.x - l.vx, ey = lv.y - l.vy, ez = lv.z - l.vz, side = Math.hypot(ex, ez), sup = clamp(ey / (G * dt), 0, 3); l.support += (sup - l.support) * .16; if (l.hooked && ey > .1 && l.support < .6) l.touch = Math.max(l.touch, ey); if (l.support > .5) { l.grounded += dt; if (l.grounded > .35 && l.touch) { l.impact = l.touch; l.touch = 0; } } else l.grounded = 0; if (l.hooked && strike(l, side, ey, sup, lp.y - l.def.size[1] / 2 - l.floor, sim)) hit(l, side); l.air = l.support < .1 ? l.air + dt : 0; }
      l.primed = true; l.vx = lv.x; l.vy = lv.y - G * dt; l.vz = lv.z; if (!l.hooked) continue; let fx = 0, fy = 0, fz = 0;
      const k = clamp(l.kg * 70, 2.5e4, 5.6e5) * 4 / l.lugs.length, c = Math.min(l.kg * 3, 3400) * (l.lugs.length < 3 ? 1.5 : 1); q1.set(lq.x, lq.y, lq.z, lq.w); a4.set(pHook.x, pHook.y, pHook.z);
      for (const g of l.lugs) { a1.copy(g).applyQuaternion(q1); a2.set(lp.x + a1.x - a4.x, lp.y + a1.y - a4.y, lp.z + a1.z - a4.z); const L = a2.length(), ext = L - l.reach; if (ext <= 0) continue; a2.divideScalar(L); const vr = (lv.x + lw.y * a1.z - lw.z * a1.y - v.x) * a2.x + (lv.y + lw.z * a1.x - lw.x * a1.z - v.y) * a2.y + (lv.z + lw.x * a1.y - lw.y * a1.x - v.z) * a2.z, f = Math.max(0, k * ext + c * vr) * dt; a3.copy(a2).multiplyScalar(-f); tv.set(lp.x + a1.x, lp.y + a1.y, lp.z + a1.z); b.applyImpulseAtPoint(a3, tv, true); fx += a3.x; fy += a3.y; fz += a3.z; a3.negate(); body.applyImpulse(a3, true); }
      const w = l.support > .5 ? 0 : windPush(b, l.kg, l.area, lp.y, dt) || 0; l.vx += (fx + Math.cos(S.windDir) * w) / l.kg; l.vy += fy / l.kg; l.vz += (fz + Math.sin(S.windDir) * w) / l.kg;
      // tag lines: the crew can turn a load and take the spin out of it, best when it is low
      const low = lp.y - l.floor < 9, I = l.kg * (l.def.size[0] ** 2 + l.def.size[2] ** 2) / 12; if (l.support < .3) { tv.set(0, I * (stick.turn * .16 - lw.y * (low ? .9 : .35)) * dt, 0); b.applyTorqueImpulse(tv, true); }
    }
    S.hook.copy(pHook); S.hookV.copy(vHook);
  }
  function hit(l, dv) { S.hits++; sim.audio.play('thud', { volume: clamp(dv, .2, 1) }); radio('Tess', dv > .8 ? 'Stop! You hit it hard. Hold it there.' : 'You touched something. Stop and come back.', { urgent: 1 }); penal(dv > .8 ? 18 : 8, 'Load struck something', { kpi: 'safety' }); sim.bus.emit('crane:hit', { load: l.id, speed: dv }); }

  // ---- scripted pendulum: block and load as one point mass -----------------------------------------
  function pendulum(dt) {
    const p = S.hook, v = S.hookV; a1.subVectors(p, S.anchor); const d = a1.length(), over = d - S.rope; a1.divideScalar(d || 1); v.y -= G * dt; let T = 0; if (over > 0) { T = Math.max(0, 260 * over + 16 * (a2.subVectors(v, anchorV).dot(a1) - S.ropeV)); v.addScaledVector(a1, -T * dt); } const w = S.wind / 3.6, f = .0011 * w * w; v.x += Math.cos(S.windDir) * f * dt; v.z += Math.sin(S.windDir) * f * dt; v.multiplyScalar(1 - .05 * dt); p.addScaledVector(v, dt); S.tension = T * (HOOK_KG + (S.cycleKg || 0)); if (p.y < S.floorY) { p.y = S.floorY; v.y = Math.max(0, v.y); v.x *= .9; v.z *= .9; }
  }

  // ---- unattended cycle: bucket from the fill station to column D/2 on Level 6 and back ----------------------
  const REACH = .74 + LOADS.bucket.leg + 1.2 + 1.175, cyc = { i: 0, t: 0, a: null, b: null, wait: 0 };
  const PLAN = [['fill', 'Filling the bucket', 24], ['up', 'Hoisting'], ['go', 'Flying to column D/2'], ['down', 'Lowering to the form'], ['pour', 'Placing concrete', 22], ['up', 'Hoisting clear'], ['back', 'Coming back for more'], ['land', 'Landing the bucket']];
  function cycle(dt) {
    if (!cyc.a) { cyc.a = findSpot([24, 46.4, 44, 60], [34, 48.6], 1.3, 1.3) || { x: 34, y: GRADE, z: 48.6 }; cyc.b = { x: 9, y: LEVELS.l6.y + 3.95, z: 27 }; cyc.pa = polar(cyc.a); cyc.pb = polar(cyc.b); cyc.i = 0; cyc.t = 0; }
    const min = sim.time.minutes % 1440, off = min < 415 || min > 1055, windy = S.gust > WIND.any || (S.vane && S.gust > WIND.any - 10), [name, text, wait] = PLAN[cyc.i], A = cyc.pa, B = cyc.pb; stick.turn = 0; cyc.t += dt; S.cycle = text; S.floorY = -9;
    const slewTo = (a) => { const e = wrap(a - S.slew); S.fine = false; stick.slew = seek(e, MAX.slew * .62, ACC.slew) / MAX.slew; return Math.abs(e) < .012 && Math.abs(S.slewV) < .003; }, trolleyTo = (r) => { const e = r - S.trolley; stick.trolley = seek(e, MAX.trolley * .6, ACC.trolley) / MAX.trolley; return Math.abs(e) < .15; }, hookTo = (y) => { const e = y - (S.anchor.y - S.rope); stick.hoist = seek(e, MAX.hoist * .62, ACC.hoist) / MAX.hoist; return Math.abs(e) < .06; }, next = () => { cyc.i = (cyc.i + 1) % PLAN.length; cyc.t = 0; };
    stick.slew = stick.trolley = stick.hoist = 0; if ((windy || off) && cyc.i !== 0) { if (name !== 'land' && cyc.i < 5) { cyc.i = 5; cyc.t = 0; } }
    if ((windy || off) && cyc.i === 0) { S.cycle = windy ? 'Out of service, wind' : 'Parked for the night'; cycleLoad.userData.on = false; const up = hookTo(42), inn = trolleyTo(9); S.vane = up && inn; return; }
    S.vane = false; cycleLoad.userData.on = true; if (name === 'fill') { slewTo(A.a); trolleyTo(A.r); hookTo(cyc.a.y + REACH - .05); S.floorY = cyc.a.y + REACH - .02; S.cycleKg = 320 + 1680 * clamp(cyc.t / 14, 0, 1); if (cyc.t > wait) next(); } else if (name === 'up') { if (hookTo(TRAVEL)) next(); } else if (name === 'go') { const s = slewTo(B.a), t = trolleyTo(B.r); if (s && t && cyc.t > 4) next(); } else if (name === 'down') { slewTo(B.a); trolleyTo(B.r); if (hookTo(cyc.b.y + REACH + .5) && cyc.t > 3) next(); } else if (name === 'pour') { slewTo(B.a); trolleyTo(B.r); hookTo(cyc.b.y + REACH + .5); S.cycleKg = 2000 - 1680 * clamp((cyc.t - 4) / 14, 0, 1); pouring = cyc.t > 4 && cyc.t < 18; if (cyc.t > wait) next(); } else if (name === 'back') { const s = slewTo(A.a), t = trolleyTo(A.r); if (s && t && cyc.t > 4) next(); } else if (name === 'land') { slewTo(A.a); trolleyTo(A.r); S.floorY = cyc.a.y + REACH - .02; if (hookTo(cyc.a.y + REACH - .05)) next(); }
  }
  const polar = (p) => ({ a: Math.atan2(p.z - SPEC.z, p.x - SPEC.x), r: Math.hypot(p.x - SPEC.x, p.z - SPEC.z) });

  // ---- loads on the ground -------------------------------------------------------------------------
  const RAY = { groups: ph.GROUPS.solidRay }, ground = (x, z, from = 45) => { const r = ph.ray({ x, y: from, z }, DOWN, from + 12, RAY); return r ? r.point.y : GRADE; };
  // Nearest clear, flat patch to `want` inside rect that fits a half size of hx x hz. Works whatever the yard crew has put there.
  function findSpot(rect, want, hx, hz, o = {}) {
    const R3 = ph.RAPIER, shape = new R3.Cuboid(hx + .5, 1.3, hz + .5), id = { x: 0, y: 0, z: 0, w: 1 }, list = []; for (let x = rect[0] + hx; x <= rect[2] - hx; x += 1.25) for (let z = rect[1] + hz; z <= rect[3] - hz; z += 1.25) list.push([x, z, (x - want[0]) ** 2 + (z - want[1]) ** 2]); list.push([want[0], want[1], -1]); list.sort((p, q) => p[2] - q[2]);
    for (const [x, z] of list) { const ys = [[0, 0], [-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([u, v]) => ground(x + u, z + v)), y = Math.max(...ys); if (y - Math.min(...ys) > .16 || (o.maxY != null && y > o.maxY) || (o.minY != null && y < o.minY)) continue; if (loads.some((l) => { const p = l.body.translation(); return Math.abs(p.x - x) < hx + l.def.size[0] / 2 + .8 && Math.abs(p.z - z) < hz + l.def.size[2] / 2 + .8 && Math.abs(p.y - y) < 4; })) continue; if (ph.world.intersectionWithShape({ x, y: y + 1.45, z }, id, shape, undefined, ph.GROUPS.solidRay)) continue; return { x, y, z }; } return null;
  }
  function spawn(id, x, y, z, yaw = 0, o = {}) {
    const def = LOADS[id], group = buildLoad(sim, id), [sx, sy, sz] = def.size, kg = o.kg ?? def.kg, cols = [{ box: [sx / 2, sy / 2, sz / 2], mass: kg * .9, friction: .85 }]; if (def.foot) { const [fx, fy, fz, ox, oz] = def.foot; for (const s of ox ? [-1, 1] : [1]) cols.push({ box: [fx, fy, fz], at: [s * ox, -sy / 2 + fy, oz], mass: kg * (ox ? .05 : .1), friction: .85 }); } else cols[0].mass = kg;
    const quat = new THREE.Quaternion().setFromAxisAngle(UP, yaw), t = ph.dynamic(group, { pos: V(x, y + sy / 2 + .03, z), quat, colliders: cols, linDamp: .015, angDamp: .45, tag: 'crane-load', sleep: false, info: { surface: 'metal' } }); scene.add(group); group.position.set(x, y + sy / 2 + .03, z); group.quaternion.copy(quat);
    const l = { id, uid: ++serial, def, name: def.name, kg, group, track: t, body: t.body, lugs: def.lugs.map((g) => V(...g)), reach: 0, area: def.size[1] * Math.max(sx, sz) * def.cd * .8, hooked: false, support: 1, grounded: 1, air: 0, touch: 0, impact: 0, hitT: 0, floor: y, vx: 0, vy: 0, vz: 0, primed: false, home: { x, y, z } }; loads.push(l); return l;
  }
  function remove(l) { if (S.load === l) S.load = null; ph.removeBody(l.track); scene.remove(l.group); l.group.traverse((m) => m.geometry?.dispose()); loads = loads.filter((x) => x !== l); }
  const clear = () => { while (loads.length) remove(loads[0]); S.load = null; S.loadId = null; };
  function setMass(l, kg) { l.kg = kg; const n = l.body.numColliders(); for (let i = 0; i < n; i++) l.body.collider(i).setMass(kg / n); l.body.recomputeMassPropertiesFromColliders(); if (l.def.empty) l.group.userData.fill?.((kg - l.def.empty) / (l.def.kg - l.def.empty)); }
  const topOf = (l) => l.body.translation().y + l.def.size[1] / 2, bottomOf = (l) => l.body.translation().y - l.def.size[1] / 2;
  // The load the riggers could reach with the hook where it is now. reason explains why not.
  function candidate() { let best = null, bd = 6; const p = S.hook; for (const l of loads) { const q = l.body.translation(), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = l; } } if (!best) return { reason: 'No load under the hook. Bring the hook over one first.' }; const gap = p.y - SPEC.throat - topOf(best), top = best.lugs[0].y - best.def.size[1] / 2 + legHeight(best); if (bd > 1.7) return { l: best, reason: `The hook is ${bd.toFixed(1)} m off. Riggers do not pull a hook sideways.` }; if (gap > top + .35) return { l: best, reason: `Lower the hook ${(gap - top).toFixed(1)} m more.` }; if (gap < -.2) return { l: best, reason: 'The block is too low. Raise it a little.' }; return { l: best, ok: true }; }
  const legHeight = (l) => { const g = l.lugs[0]; return Math.sqrt(Math.max(.1, l.def.leg ** 2 - g.x ** 2 - g.z ** 2)); };
  function hookOn(l, instant) { l.hooked = true; l.reach = Math.hypot(l.lugs[0].x, l.lugs[0].z, legHeight(l) + SPEC.throat); l.touch = l.impact = 0; l.air = 0; S.load = l; S.loadId = l.id; if (!instant) S.busy = 1.4; sim.bus.emit('crane:hook', { load: l.id }); sim.audio.play('clank'); }
  function hookBtn() {
    if (S.busy > 0) return; if (S.load) { const l = S.load; if (l.support < .8) { radio('Tess', 'It is still on the rope. Set it down and give me slack.', { seconds: 3 }); return; } l.hooked = false; S.load = null; S.loadId = null; S.busy = .8; sim.audio.play('clank'); sim.bus.emit('crane:unhook', { load: l.id, impact: l.impact }); return; }
    const c = candidate(); if (c.ok) { hookOn(c.l); radio('Tess', `${c.l.name}, ${(c.l.kg / 1000).toFixed(1)} tonnes. Slings are on. Take the slack slowly.`); } else radio('Tess', c.reason, { seconds: 4 });
  }

  // ---- seat ------------------------------------------------------------------------------------
  function place(slew, trolley, hookY) { S.slew = was.slew = slew; S.trolley = was.trolley = trolley; S.slewV = S.trolleyV = S.ropeV = 0; S.lean = 0; frame(); S.rope = SPEC.anchor - hookY; S.hook.set(S.anchor.x, S.anchor.y - S.rope, S.anchor.z); S.hookV.set(0, 0, 0); was.hook.copy(S.hook); if (body) { body.setTranslation(S.hook, true); body.setLinvel({ x: 0, y: 0, z: 0 }, true); track.prev.p.copy(S.hook); track.cur.p.copy(S.hook); hookG.position.copy(S.hook); } }
  function enter() {
    S.mode = 'player'; S.vane = false; S.fine = false; S.busy = 0; cycleLoad.visible = false; pouring = false; stick.slew = stick.trolley = stick.hoist = stick.turn = 0; S.floorY = -9; if (S.anchor.y - S.rope < 33) S.rope = S.anchor.y - TRAVEL; frame(); S.hook.set(S.anchor.x, S.anchor.y - S.rope, S.anchor.z);
    track = ph.dynamic(hookG, { pos: S.hook, colliders: [{ box: [.36, .42, .17], mass: HOOK_KG }], linDamp: .02, angDamp: 1, tag: 'crane-hook', sleep: false }); body = track.body; body.setEnabledRotations(false, false, false, true); S.steps = 0; S.yard = false; S.hits = 0; warned = new Set(); pass.last = -99; S.caught = null; S.caughtT = 0; for (const n of ['slew', 'hoist', 'trolley']) sound[n] = sim.audio.loop('crane-' + n, { volume: 0 }); sim.zones.get('l6-deck') && sim.zones.ensure('l6-deck');
  }
  // Everything the crane can pick, set out where there is room, for driving without a task
  function yard() { if (S.yard) return; S.yard = true; const put = (id, rect, want, yaw = 0) => { const s = LOADS[id].size, w = yaw ? s[2] : s[0], d = yaw ? s[0] : s[2], p = findSpot(rect, want, w / 2, Math.max(d / 2, id === 'panel' ? 1.5 : 0), { maxY: 1 }); if (p) spawn(id, p.x, p.y, p.z, yaw); }; const EAST = [63.6, 10, 73, 39], LAY = [18, 47, 57, 68.5]; put('test', EAST, [67, 27]); put('block', EAST, [68, 32]); put('crate', LAY, [50, 52]); put('beam', LAY, [40, 57]); put('panel', LAY, [32, 52]); put('rebar', LAY, [44, 50]); put('bucket', LAY, [34, 48.6]); }
  function exit() {
    clear(); ph.removeBody(track); track = body = null; S.mode = 'cycle'; S.override = null; S.vane = false; S.fine = false; setAim(null); tasks.reset(); cyc.i = 5; cyc.t = 0; S.hookV.set(0, 0, 0); if (cyc.a) S.cycleKg = 320; for (const n in sound) sound[n]?.stop?.(); sound = {}; run()?.cut?.('Climbing down'); return [SPEC.x, GRADE, SPEC.z + 5, Math.PI];
  }

  // ---- fixed step -----------------------------------------------------------------------------
  function fixed(dt) {
    readWind(dt); S.busy = Math.max(0, S.busy - dt); S.horn += dt; was.hook.copy(S.hook); if (S.mode === 'cycle') { if (++S.steps < 8 || !(S.steps >= 0)) { S.steps = S.steps || 0; return; } if (!S.far) cycle(dt); else stick.slew = stick.trolley = stick.hoist = 0; } else { S.steps++; if (S.steps === 4 && !run()?.task) yard(); }
    if (S.busy > 0 || (S.vane && S.mode === 'player')) { stick.slew = stick.trolley = 0; if (S.busy > 0) stick.hoist = 0; } if (S.far) return; motion(dt); if (body) bodies(dt); else pendulum(dt);
    // load moment, from rope tension like the real load cell, smoothed the way the display is
    const t = Math.max(0, S.tension / G - HOOK_KG) / 1000; S.tonnes += ((t < .06 ? 0 : t) - S.tonnes) * Math.min(1, dt * 2.6); a1.subVectors(S.hook, S.anchor); S.swingOut = a1.dot(dirOut); S.swingSide = a1.dot(dirSide); S.swing = Math.hypot(S.swingOut, S.swingSide); a2.subVectors(S.hookV, anchorV); S.swingVo = a2.dot(dirOut); S.swingVs = a2.dot(dirSide); S.radius = Math.max(3, S.trolley + Math.max(0, S.swingOut)); S.capacity = capacity(S.radius); S.pct = S.tonnes / S.capacity; S.height = S.hook.y - SPEC.throat - GRADE; if (body) watch(dt);
  }
  // Things a good crew would shout about
  function watch(dt) {
    const l = S.load; if ((foulT -= dt) < 0) { foulT = .25; const was2 = S.foul; tv.subVectors(S.hook, S.anchor); const d = tv.length() - 1.2; S.foul = d > 1 && !!ph.ray(S.anchor, tv.normalize(), d, { groups: ph.GROUPS.solidRay }); if (S.foul && !was2) penal(6, 'Hoist rope against the building', { kpi: 'safety' }); if (l) { a3.copy(l.body.translation()); const g = ph.ray(a3, DOWN, 60, { groups: ph.GROUPS.solidRay }); l.floor = g ? g.point.y : GRADE; } }
    if (S.wind > S.limit && l && l.support < .1) { S.over = (S.over || 0) + dt; if (S.over > 8) { S.over = 0; penal(10, 'Flying a load above the wind limit', { kpi: 'safety' }); } } else S.over = 0;
    if ((peopleT -= dt) < 0) { peopleT = .5; if (l && l.support < .1) { const p = l.body.translation(), low = p.y - l.def.size[1] / 2, below = []; for (const n of sim.npc.list) { const q = n.pos; if (!q || n.trade === 'crane-rigging' || Math.abs(q.x - p.x) > 1.6 + l.def.size[0] / 3 || Math.abs(q.z - p.z) > 1.6 + l.def.size[2] / 3 || low - q.y < 2.6 || q.y < l.floor - 1) continue; below.push(n); } const n = under(l, S, below, warned, pass, sim.elapsed); if (n) { penal(6, 'Load over people without a warning', { kpi: 'safety', max: 24 }); radio('Tess', `${n.name || 'Somebody'} is under your load. Horn, then wait.`, { urgent: 1 }); } } }
    const had = S.caught, c = caught(l, S, dt, ph, dirOut, dirSide, body, HOOK_KG); if (c && !had) radio('Tess', `Stop hoisting. ${l ? 'The load' : 'The hook block'} is caught on ${c.what}.`, { urgent: 1 }); if (l && (stick.slew || stick.trolley || stick.hoist)) l.moved = true;
    if (S.warn && (beep -= dt) < 0) { beep = S.lockout ? .45 : 1.1; sim.audio.play('crane-alarm', { rate: S.lockout ? 1.3 : 1, volume: .5 }); }
  }

  // ---- drawing --------------------------------------------------------------------------------
  function update(dt) {
    const c = sim.camera.position, d = Math.hypot(c.x - SPEC.x, c.z - SPEC.z); S.far = S.mode === 'cycle' && (d > 330 || (sim.zones.active && !sim.zones.active.exterior && ['b1', 'l1', 'l2'].includes(sim.zones.active.id)));
    const k = ph.alpha; R.slew = was.slew + (S.slew - was.slew) * k; R.trolley = was.trolley + (S.trolley - was.trolley) * k; R.c = Math.cos(R.slew); R.s = Math.sin(R.slew); slewG.rotation.set(0, -R.slew, -S.lean); trolleyG.position.set(R.trolley, SPEC.jibY, 0); if (!body && cycleLoad.visible) cycleLoad.userData.fill(((S.cycleKg || 0) - 320) / 1680); if (body) R.hook.copy(hookG.position); else { R.hook.lerpVectors(was.hook, S.hook, k); hookG.position.copy(R.hook); }
    wind.cups.rotation.y += dt * S.wind * .5; wind.sock.rotation.set(0, R.slew - S.windDir + Math.sin(sim.elapsed * 1.7) * .12, -clamp(1.35 - S.wind / 34, .04, 1.35) + Math.sin(sim.elapsed * 3.1) * .03);
    // the block hangs in line with its rope, square to the jib
    const y = SPEC.anchor - .02 - R.trolley * S.lean, ax = SPEC.x + R.c * R.trolley, az = SPEC.z + R.s * R.trolley; a1.set(ax - R.hook.x, y - R.hook.y, az - R.hook.z).normalize(); q1.setFromUnitVectors(UP, a1); qh.setFromAxisAngle(UP, -R.slew); hookIn.quaternion.copy(q1).multiply(qh); R.throat.set(0, -.86, 0).applyQuaternion(hookIn.quaternion).add(R.hook);
    for (const s of [0, 1]) { const o = s ? .34 : -.34; a2.set(ax + R.c * o, y - .1, az + R.s * o); a3.set(s ? .3 : -.3, .1, 0).applyQuaternion(hookIn.quaternion).add(R.hook); ropes.set(ROPE + s, a2, a3, d > 90 ? .028 : .014); }
    drawLoad(); if (sound.slew) { sound.slew.set({ volume: Math.min(.5, Math.abs(S.slewV) * 8), rate: .7 + Math.abs(S.slewV) * 6 }); sound.hoist.set({ volume: Math.min(.6, Math.abs(S.ropeV) * .5), rate: .7 + Math.abs(S.ropeV) * .5 }); sound.trolley.set({ volume: Math.min(.35, Math.abs(S.trolleyV) * .3), rate: .8 + Math.abs(S.trolleyV) * .3 }); } if (body) tasks.update(dt);
  }
  function drawLoad() {
    let g = null, lugs = null; if (S.load) { g = S.load.group; lugs = S.load.lugs; } else if (!body) { cycleLoad.visible = !!cycleLoad.userData.on; if (cycleLoad.visible) { g = cycleLoad; cycleLoad.position.set(0, -(REACH - 1.175), 0).applyQuaternion(q1).add(R.hook); cycleLoad.quaternion.copy(q1); lugs = LUG1; } }
    for (let i = 0; i < 4; i++) { if (!lugs || i >= lugs.length) { ropes.hide(LEG + i); continue; } a2.copy(lugs[i]).applyQuaternion(g.quaternion).add(g.position); ropes.set(LEG + i, a2, R.throat, .016); }
    const tag = S.load && S.load.support < .3 && S.load.id !== 'bucket'; for (let i = 0; i < 2; i++) { if (!tag) { ropes.hide(TAG + i); continue; } const s = S.load.def.size; a2.set((i ? .46 : -.46) * s[0], -.3 * s[1], 0).applyQuaternion(g.quaternion).add(g.position); a3.copy(a2); a3.y -= Math.min(5, Math.max(.4, a2.y - S.load.floor - .1)); a3.x -= S.hookV.x * .35; a3.z -= S.hookV.z * .35; ropes.set(TAG + i, a2, a3, .012); }
    if (pouring && g) { a2.set(0, -.75, 0).applyQuaternion(g.quaternion).add(g.position); a3.copy(a2); a3.y -= S.load ? Math.min(4, Math.max(.5, a2.y - S.load.floor)) : 1.6; ropes.set(POUR, a3, a2, .1); } else ropes.hide(POUR);
    // plumb laser from the hook to whatever is under it, only for the operator
    if (body && run()?.camera !== 'cab' && !S.blind) { const l = S.load, low = l ? g.position.y - l.def.size[1] / 2 : R.hook.y - .95, f = l ? l.floor : S.floorAt ?? GRADE; a2.set(l ? g.position.x : R.hook.x, low, l ? g.position.z : R.hook.z); a3.copy(a2); a3.y = f; if (low - f > .3) ropes.set(LASER, a3, a2, .02); else ropes.hide(LASER); a2.copy(a3); a2.y += .03; ropes.set(10, a3, a2, .28); if (!l && sim.engine.frame % 10 === 0) S.floorAt = ground(R.hook.x, R.hook.z, R.hook.y - 1.2); } else { ropes.hide(LASER); ropes.hide(10); }
  }
  const LUG1 = [V(0, 1.2, 0)], pass = {};

  // ---- operator's view of it ---------------------------------------------------------------------
  function setAim(t) { aim = t; } // {x, y (surface), z, label}
  const off = { side: 0, out: 0, turn: 0, dr: 0, dy: 0 };
  function toward(t = aim) { if (!t) return null; const l = S.load, p = l ? l.body.translation() : S.hook, dx = t.x - S.anchor.x, dz = t.z - S.anchor.z, pt = polar(t); off.out = dx * dirOut.x + dz * dirOut.z; off.side = dx * dirSide.x + dz * dirSide.z; off.turn = wrap(pt.a - S.slew); off.dr = pt.r - S.trolley; off.dist = Math.hypot(t.x - p.x, t.z - p.z); off.dy = (l ? p.y - l.def.size[1] / 2 : p.y - SPEC.throat) - t.y; return off; }
  function guide(t = aim) { const o = toward(t); if (!o) return ''; const out = [], deg = Math.abs(o.turn) * 57.3; if (deg > 8) out.push(`slew ${o.turn > 0 ? 'right' : 'left'} ${Math.round(deg)}°`); else if (Math.abs(o.side) > .5) out.push(`${o.side > 0 ? 'right' : 'left'} ${Math.abs(o.side).toFixed(1)} m`); const r = deg > 8 ? o.dr : o.out; if (Math.abs(r) > .5) out.push(`trolley ${r > 0 ? 'out' : 'in'} ${Math.abs(r).toFixed(1)} m`); return out.length ? out.join(', ') : ''; }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1), at = (x, y, z, o) => o.set(SPEC.x + x * R.c - z * R.s, y, SPEC.z + x * R.s + z * R.c);
  const scope = createScope(h, sim);
  const machine = {
    id: 'tower-crane', imperial: true, name: 'Tower crane TC-1', kind: 'tower crane', topic: 'machine-tower-crane', icon: 'crane', foreman: 'Walt', enterText: 'Climbing 46 m of ladder', seatLabel: 'Climb to the crane cab',
    blurb: '62 m jib, 8 tonnes close in, 2.1 tonnes at the tip. Everything heavy on this job hangs from this one hook. Two sticks move it. The third thing that moves is the load, and that one you have to earn.',
    seat: () => seat, r: 3.2, state: S, chart: CHART, limits: WIND,
    controls: { left: 'Slew / Trolley', right: 'Hoist', hints: { left: { up: 'Out', down: 'In', left: 'Left', right: 'Right' }, right: { up: 'Up', down: 'Down', left: 'Turn', right: 'Turn' } } },
    buttons: [{ id: 'hook', key: 'use', icon: 'hand', label: () => (S.load ? 'Unhook' : 'Hook on'), when: () => !S.noHook, active: () => (S.load ? S.load.grounded > .4 : !!candidate().ok), press: hookBtn }, { id: 'pour', icon: 'down', label: 'Pour', hold: true, when: () => S.load?.id === 'bucket', press: () => { S.pour = true; }, release: () => { S.pour = false; } }, { id: 'fine', icon: 'target', label: 'Fine', active: () => S.fine, press: () => { S.fine = !S.fine; } }, { id: 'horn', key: 'jump', icon: 'speaker', label: 'Horn', press: () => { S.horn = 0; sim.audio.play('horn'); } }, { id: 'vane', key: 'grab', when: () => !S.load || S.load.support > .5 || S.gust > 38 || S.vane, label: () => (S.vane ? 'Slew brake on' : 'Weathervane'), active: () => S.vane, warn: () => S.gust > WIND.any && !S.vane, press: () => { if (S.load && S.load.support < .5) { radio('Walt', 'Not with a load on the hook. Land it first.', { seconds: 4 }); return; } S.vane = !S.vane; } }],
    cameras: [
      { id: 'load', label: 'Load', orbit: true, fov: 58, get(cam, _s, look) { // close to the mast the straight-back view would stand inside it: go round to the side, and never nearer than 3 m
        const l = S.load, g = l ? l.group.position : R.hook, D = (l ? 11 + l.def.size[0] * .6 : 11) / look.zoom, near = clamp((16 - Math.hypot(g.x - SPEC.x, g.z - SPEC.z)) / 4, 0, 1), a = R.slew + Math.PI + near * near * (3 - 2 * near) * .85 - look.yaw, p = clamp(.62 - look.pitch, .05, 1.45), t = a4.set(g.x, g.y + (l ? 1 : -.4), g.z); let x = t.x + Math.cos(a) * Math.cos(p) * D, z = t.z + Math.sin(a) * Math.cos(p) * D; const mx = x - SPEC.x, mz = z - SPEC.z, md = Math.hypot(mx, mz) || .01, y = Math.max(t.y + Math.sin(p) * D, GRADE + 1.4); if (md < 3.4 && y < SPEC.jibY + 1) { x = SPEC.x + mx / md * 3.4; z = SPEC.z + mz / md * 3.4; } cam.position.set(x, y, z); cam.lookAt(t); } },
      { id: 'cab', label: 'Cab', fov: 70, get(cam) { at(SPEC.eye[0], SPEC.eye[1] - S.lean * 2, SPEC.eye[2], cam.position); const g = R.hook, dx = g.x - cam.position.x, dz = g.z - cam.position.z, r = Math.hypot(dx, dz), ty = clamp(Math.atan2(g.y - 1 - cam.position.y, r), -1.12, -.12) + .1, yaw = -R.slew - Math.PI / 2, side = wrap(Math.atan2(-dx, -dz) - yaw); cabPitch += (ty - cabPitch) * .05; cabYaw += (clamp(side, -.5, .5) - cabYaw) * .05; const w = Math.min(1, S.wind / 60) * .0025; cam.rotation.set(cabPitch + Math.sin(sim.elapsed * 1.9) * w, yaw + cabYaw + Math.sin(sim.elapsed * 1.3) * w, 0); } },
      { id: 'trolley', label: 'Hook camera', look: false, fov: 40, get(cam) { at(R.trolley, SPEC.jibY - .9, .02, cam.position); const len = Math.max(6, cam.position.y - (S.load ? S.load.floor : S.floorAt ?? 0)); this.fov = clamp(2 * Math.atan(8.5 / len) * 57.3, 22, 62); cam.up.set(R.c, 0, R.s); a4.copy(cam.position); a4.y -= 10; cam.lookAt(a4); cam.up.copy(UP); } },
      { id: 'signal', label: 'Signal person', fov: 62, get(cam) { const t = aim || S.load?.group.position || R.hook, e = polar(t), f = S.sigY ??= ground(t.x, t.z), x = t.x + Math.cos(e.a + 2.2) * 9, z = t.z + Math.sin(e.a + 2.2) * 9; if (sim.engine.frame % 20 === 0 || sigAt !== t) { sigAt = t; const y = ground(x, z, (aim ? aim.y : f) + 5); S.sigY = Math.abs(y - (aim ? aim.y : y)) > 1.5 ? (aim ? aim.y : y) : y; } cam.position.set(x, S.sigY + 1.7, z); a4.copy(S.load?.group.position || R.hook); cam.lookAt(a4); } },
      { id: 'site', label: 'Whole crane', orbit: true, fov: 55, get(cam, _s, look) { const a = 1.15 - look.yaw, p = clamp(.16 - look.pitch, -.05, 1.2), D = 88 / look.zoom; a4.set(SPEC.x - 12, 27, SPEC.z); cam.position.set(a4.x + Math.cos(a) * Math.cos(p) * D, Math.max(2, a4.y + Math.sin(p) * D), a4.z + Math.sin(a) * Math.cos(p) * D); cam.lookAt(a4); } },
    ],
    enter, exit, drive(dt, s) { const f = (v) => Math.sign(v) * Math.abs(v) ** 1.5; stick.slew = f(s.left.x); stick.trolley = f(s.left.y); stick.hoist = f(s.right.y); stick.turn = f(s.right.x); if (tasks.gate) tasks.gate(stick, dt); },
    leave: () => (S.load && S.load.support < .5 ? 'There is a load on the hook. An operator never leaves the seat with a load in the air. Set it down and unhook first.' : null),
    telemetry() { const w = S.gust >= S.limit ? 'stop' : S.gust >= S.limit * .8 ? 'warn' : false; return [{ label: 'Capacity', value: Math.round(S.pct * 100), unit: '%', bar: S.pct, warn: S.lockout ? 'stop' : S.warn ? 'warn' : false }, { label: 'Load', value: S.tonnes.toFixed(2), unit: 't' }, { label: 'Radius', value: S.radius.toFixed(1), unit: 'm' }, { label: 'Hook', value: S.height.toFixed(1), unit: 'm', warn: S.upper }, { label: 'Wind', value: Math.round(S.wind), unit: 'km/h', warn: w }, { label: 'Chart', value: S.capacity.toFixed(2), unit: 't' }]; },
    coach() {
      if (S.caught) return `${S.load ? 'The load is' : 'The block is'} caught on ${S.caught.what}, that is why the gauge jumps. Lower until the rope goes light${{ left: ', slew left a little', right: ', slew right a little', in: ', trolley in a little', out: ', trolley out a little' }[S.caught.way] || ''}, then lift again.`; if (S.lockout) return 'Overload lockout. Only trolley in and lower still work. Bring it closer to the mast.'; if (S.foul) return 'The rope is against the building. Go back the way you came.'; if (S.load && S.gust > S.limit) return `Gusts are over ${S.limit} km/h, the limit for this load. Land it.`; if (S.warn) return `${Math.round(S.pct * 100)}% of chart. The chart falls as the radius grows, so do not trolley out.`; if (S.zone) return `Zone limit. The hook does not go over the ${S.zone}.`; if (S.upper && stick.hoist > .1) return 'Upper limit. The block is right under the trolley.'; if (S.slack && stick.hoist < -.1) return 'The rope is slack. Do not pile it on the load.';
      if (S.swing > 2.2 && S.load) return 'Big swing. Let go of everything, wait for the load to run away from you, then follow it and stop above it.'; if (S.vane && Math.abs(stick.slew) > .2) return 'The slew brake is released and the wind is steering. Press the button to take it back.'; return tasks.coach?.() || null;
    },
    overlay: { mount(el) { el.append(scope.el); tasks.mount(el); }, update(dt) { scope.el.classList.toggle('hidden', !!S.blind || !!S.noScope); scope.draw(dt, S, aim ? toward() : null); }, unmount() { tasks.unmount(); } },
    inspection: ['bolts', 'rope', 'hook', 'limit', 'anemometer', 'chart', 'tag', 'extinguisher'], tasks: [],
  };
  let sigAt = null; const seat = V(SPEC.x, GRADE + 1.35, SPEC.z + 3.55), api = { S, sim, R, stick, SPEC, WIND, machine, place, spawn, remove, clear, findSpot, ground, hookOn, candidate, setMass, setAim, toward, guide: (t) => cap(guide(t)), polar, topOf, bottomOf, radio, penal, legHeight, TRAVEL, get loads() { return loads; }, set pouring(v) { pouring = v; }, fixed, update, get aim() { return aim; }, get job() { return tasks.job; }, inside: (r, p, pad) => inRect(r, p.x, p.z, pad) };
  tasks = createTasks(api); machine.tasks = tasks.list; return api;
}
