// How the lifts and loaders move. A Rover is a kinematic chassis with real manners: it follows the ground under its four wheels on springs, steers like
// the axle layout it has, stops when it touches something solid, and tips over an axle when the load moment beats its own weight.
// Loads are ordinary dynamic bodies, carried on the forks by friction alone.
import * as THREE from '../../vendor/three.js';
import { GRADE } from '../config.js';
const { cos, sin, tan, atan, atan2, abs, sign, min, max, PI } = Math, V3 = THREE.Vector3, Q = THREE.Quaternion;
export const clamp = (v, a = -1, b = 1) => max(a, min(b, v)), approach = (v, to, d) => (v < to ? min(to, v + d) : max(to, v - d));
export const wrap = (a) => atan2(sin(a), cos(a));
const E = new THREE.Euler(0, 0, 0, 'YZX'), _q = new Q(), _a = new V3(), _b = new V3(), _r = new Q(), Z = new V3(0, 0, 1), X = new V3(1, 0, 0);

// Overlap tests against the solid world. own = body handles that belong to the machine itself.
export function createProbe(sim) {
  const P = sim.physics, { RAPIER, world, meta, G } = P, shapes = new Map(), ID = { x: 0, y: 0, z: 0, w: 1 };
  const box = (hx, hy, hz) => { const k = hx.toFixed(3) + hy.toFixed(3) + hz.toFixed(3); let s = shapes.get(k); if (!s) shapes.set(k, s = new RAPIER.Cuboid(hx, hy, hz)); return s; };
  const groups = (f) => ((0xffff << 16) | f) >>> 0, SOLID = groups(G.STATIC | G.MACHINE | G.NPC), DYN = groups(G.DYNAMIC);
  return {
    box, hit(pos, quat, hx, hy, hz, own, dynamic = false) {
      const c = world.intersectionWithShape(pos, quat || ID, box(hx, hy, hz), undefined, dynamic ? DYN : SOLID, undefined, undefined, (col) => { const b = col.parent(); if (b && own?.has(b.handle)) return false; const m = meta.get(col.handle); return !(m?.terrain || m?.floor); });
      return c ? { info: meta.get(c.handle) || {}, body: c.parent() } : null;
    },
  };
}

export class Rover {
  // o: { wb, tw, steer:'front|rear|all|skid', max, rev, acc, brake, lock (max wheel angle), turn (rad/s for skid), boxes:[[cx,cy,cz,hx,hy,hz]], floor: fixed floor height or null, soft }
  constructor(sim, probe, o) { this.sim = sim; this.probe = probe; this.o = { max: 1.5, rev: 1, acc: .9, brake: 2.4, lock: .6, turn: 1.4, steerRate: 1.1, soft: 1, ...o }; this.own = new Set(); this.vel = new V3(); this.p = new V3(); this.q = new Q(); this.home = { x: o.x, z: o.z, yaw: o.yaw || 0 }; this.reset(this.home); }
  reset(at = this.home) { Object.assign(this, { x: at.x, z: at.z, yaw: at.yaw || 0, v: 0, w: 0, st: 0, a: 0, lat: 0, dist: 0, turned: 0, dy: 0, vy: 0, pitch: 0, vp: 0, roll: 0, vr: 0, tip: 0, vt: 0, lean: 0, vl: 0, bump: 0, jolt: 0, sunk: 0 }); this.ground(true); this.pose(this.p, this.q); return this; }
  h(x, z) { if (this.o.floor != null) return this.o.floor; const t = this.sim.terrain; return (t?.height ? t.height(x, z) : GRADE) + .008 * sin(x * 5.1 + z * 1.7) * sin(z * 4.3 - x * 2.2); }
  ground(snap) {
    const { wb, tw } = this.o, c = cos(this.yaw), s = sin(this.yaw), H = wb / 2, T = tw / 2, at = (f, r) => this.h(this.x + c * f + s * r, this.z - s * f + c * r); // forward (c,-s), right (s,c)
    const fl = at(H, -T), fr = at(H, T), rl = at(-H, -T), rr = at(-H, T); this.gy = (fl + fr + rl + rr) / 4 - this.sunk; this.gp = atan((fl + fr - rl - rr) / 2 / wb); this.gr = -atan((fr + rr - fl - rl) / 2 / tw); if (snap) { this.y = this.gy; this.pitch = this.gp; this.roll = this.gr; }
  }
  // Would the machine stand in something at this place? extra(x, z, yaw) lets a machine test its forks, bucket or basket too
  blocked(x, z, yaw) { const c = cos(yaw), s = sin(yaw); _r.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw); for (const b of this.o.boxes) { const h = this.probe.hit(_a.set(x + c * b[0] + s * b[2], this.y + b[1], z - s * b[0] + c * b[2]), _r, b[3], b[4], b[5], this.own); if (h) return h; } return this.extra?.(x, z, yaw) || null; }
  step(dt, gas, wheel, k = 1) { // k scales the top speed (creep when raised or loaded)
    const o = this.o, want = gas * (gas > 0 ? o.max : o.rev) * k, rate = abs(want) < abs(this.v) || want * this.v < 0 ? o.brake : o.acc, v0 = this.v; this.v = approach(this.v, want, rate * dt); this.a = (this.v - v0) / dt; this.st = approach(this.st, wheel * o.lock, o.steerRate * dt);
    let w, slip = 0; if (o.steer === 'skid') { this.w = approach(this.w, -wheel * o.turn, 4 * dt); w = this.w; } else { const t = tan(this.st); w = -this.v * t * (o.steer === 'all' ? 2 : 1) / o.wb; slip = o.steer === 'front' ? atan(t / 2) : o.steer === 'rear' ? -atan(t / 2) : 0; }
    this.lat = this.v * w; this.jolt *= .9; if (abs(this.v) > 1e-3 || abs(w) > 1e-3) {
      const yaw = this.yaw + w * dt, dir = this.yaw - slip + w * dt / 2, nx = this.x + cos(dir) * this.v * dt, nz = this.z - sin(dir) * this.v * dt; let hit = this.blocked(nx, nz, yaw);
      if (hit && this.blocked(this.x, this.z, this.yaw)) hit = null; // already touching: let it back out
      if (hit) { this.bump = abs(this.v) + abs(w) * o.wb / 2; this.onBump?.(hit, this.bump); this.v = 0; this.w = 0; } else { this.x = nx; this.z = nz; this.yaw = yaw; this.dist += this.v * dt; this.turned += w * dt; }
    }
    this.settle(dt);
  }
  settle(dt) { // springs under the body, then the two ways to fall over
    const py = this.gy, k = 90 * this.o.soft, d = 7.5 * this.o.soft; this.ground(); const kick = clamp((this.gy - py) / dt, -1.5, 1.5); this.vy += (-k * (this.y - this.gy) - d * (this.vy - kick)) * dt; this.y = clamp(this.y + this.vy * dt, this.gy - .05, this.gy + .06); if (abs(kick) > .25) this.jolt = max(this.jolt, abs(kick));
    const squat = this.a * (this.o.dive ?? .012), sway = clamp(-this.lat * .014, -.05, .05); this.vp += (-k * (this.pitch - this.gp - squat) - d * this.vp) * dt; this.pitch += this.vp * dt; this.vr += (-k * (this.roll - this.gr - sway) - d * this.vr) * dt; this.roll += this.vr * dt;
  }
  // moment and self in kg m about the front axle; side the same for the side line. Returns the angle the machine has tipped to
  topple(dt, over, self, sideOver = 0, sideSelf = 1) {
    const go = (th, v, m, s, I) => { const net = m * (cos(th) + sin(th) * .4) - s * max(.12, cos(th) - sin(th) * 1.1); if (th <= 0 && net <= 0) return [0, 0]; v += net * 9.81 / I * dt; th += v * dt; if (th <= 0) { if (v < -.15) { this.jolt = max(this.jolt, 1.2); this.vy -= .25; } return [0, 0]; } return [th, v]; };
    [this.tip, this.vt] = go(this.tip, this.vt, over, self, self * 3.4); const s = this.lean ? sign(this.lean) : sign(sideOver) || 1; const [l, vl] = go(abs(this.lean), this.vl, sideOver * s, sideSelf, sideSelf * 2.2); this.lean = l * s; this.vl = vl; return max(this.tip, l);
  }
  pose(p = this.p, q = this.q, x = this.x, z = this.z, yaw = this.yaw) {
    E.set(this.roll, yaw, this.pitch, 'YZX'); q.setFromEuler(E); p.set(x, this.y, z);
    if (this.tip) { const H = this.o.wb / 2; _a.set(H, 0, 0).applyQuaternion(q); _q.setFromAxisAngle(Z, -this.tip); p.add(_a); q.multiply(_q); p.sub(_a.set(H, 0, 0).applyQuaternion(q)); }
    if (this.lean) { const T = sign(this.lean) * this.o.tw / 2; _a.set(0, 0, T).applyQuaternion(q); _q.setFromAxisAngle(X, this.lean); p.add(_a); q.multiply(_q); p.sub(_a.set(0, 0, T).applyQuaternion(q)); } return p;
  }
  // chassis space -> world
  world(x, y, z, out = new V3()) { return out.set(x, y, z).applyQuaternion(this.q).add(this.p); }
  local(v, out = new V3()) { return out.copy(v).sub(this.p).applyQuaternion(_q.copy(this.q).invert()); }
  get kmh() { return abs(this.v) * 3.6; }
}

// A thing that can be carried: body pose drives the bone
export class Load {
  constructor(sim, unit, kind, shape, at) { this.sim = sim; this.kind = kind; this.shape = shape; this.unit = unit; this.home = { p: new V3(...at.slice(0, 3)), q: new Q().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, at[3] || 0) }; this.mass = shape.mass; this.t = sim.physics.dynamic(unit.root, { pos: this.home.p, quat: this.home.q, colliders: shape.colliders, tag: 'load:' + kind, linDamp: .08, angDamp: .5 }); this.t.body.userData = this; this.fell = 0; unit.root.position.copy(this.home.p); unit.root.quaternion.copy(this.home.q); }
  get body() { return this.t.body; } get p() { return this.t.cur.p; } get q() { return this.t.cur.q; }
  reset(at) { const b = this.t.body, p = at ? _a.set(at[0], at[1], at[2]) : this.home.p, q = at ? _r.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, at[3] || 0) : this.home.q; b.setTranslation(p, true); b.setRotation(q, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); for (const s of [this.t.prev, this.t.cur]) { s.p.copy(p); s.q.copy(q); } this.t.dirty = 2; this.fell = 0; this.vmax = 0; }
  local(v, out = _b) { return out.copy(v).sub(this.p).applyQuaternion(_q.copy(this.q).invert()); }
  up() { return _b.set(0, 1, 0).applyQuaternion(this.q).y; } yaw() { _b.set(1, 0, 0).applyQuaternion(this.q); return atan2(-_b.z, _b.x); }
  // who is it resting on? { tool, other }
  touching(toolBody) { const w = this.sim.physics.world, b = this.t.body; let tool = false, other = false; for (let i = 0; i < b.numColliders(); i++) { const c = b.collider(i); w.contactPairsWith(c, (o) => { const on = o.parent(); if (on?.handle === toolBody?.handle ? tool : other) return; let n = 0; w.contactPair(c, o, (m) => { n += m.numContacts(); }); if (!n) return; if (on && toolBody && on.handle === toolBody.handle) tool = true; else other = true; }); } return { tool, other }; }
}

