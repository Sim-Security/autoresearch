// Everything in the pit that is not the excavator: loose soil, track shoes, the two dump trucks and their haul, the dozer with its blade,
// the roller with its pass counter, the wheel loader on the stockpile.
import * as THREE from '../../vendor/three.js';
import { EX, TRUCK, DOZER, ROLLER, LOADER, shoe } from './earthworks_mesh.js';
import { aim } from './earthworks_rig.js';
const { sin, cos, abs, min, max, hypot, atan2, PI, floor, round, sqrt, sign } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wrap = (a) => atan2(sin(a), cos(a)), near = (v, to, d) => (v < to ? min(to, v + d) : max(to, v - d));

// Bring the grid points under an edge to its height. (cx,cz) = middle of the edge, (ux,uz) = along it, y0/slope = height there and how it
// changes per metre. The terrain grid has a point every 0.5 m and a radius of .42 moves exactly one of them, so repeated passes never dig too deep.
const CUT = { cut: 0, laid: 0, deep: 0 };
export function shave(E, cx, cz, ux, uz, half, reach, y0, slope, maxCut, room = 0) {
  const T = E.sim.terrain, R = half + reach, ax = Math.ceil((cx - R) * 2), bx = Math.floor((cx + R) * 2), az = Math.ceil((cz - R) * 2), bz = Math.floor((cz + R) * 2); CUT.cut = CUT.laid = CUT.deep = 0;
  for (let i = ax; i <= bx; i++) for (let j = az; j <= bz; j++) { const x = i / 2, z = j / 2, dx = x - cx, dz = z - cz, t = dx * ux + dz * uz; if (abs(t) > half || abs(dx * uz - dz * ux) > reach || !E.canDig(x, z)) continue; const d = T.height(x, z) - y0 - slope * t; if (d > .012) { CUT.deep = max(CUT.deep, d); CUT.cut += T.dig(x, z, .42, min(d * .9, maxCut)); } else if (d < -.012 && room - CUT.laid > .02) CUT.laid += T.fill(x, z, .42, min(-d * .9, .3, (room - CUT.laid) / .33)); }
  return CUT;
}

// ---- loose soil: a few dozen clods in one draw call ------------------------------------------------------------------------------
export function createSoil(sim, scene, seed = 'soil') {
  const N = 84, g = new THREE.IcosahedronGeometry(1, 0), P = g.attributes.position, R = sim.rng(seed); for (let i = 0; i < P.count; i++) { const n = .78 + .3 * abs(sin(P.getX(i) * 5.1 + P.getY(i) * 3.7 + P.getZ(i) * 8.3)); P.setXYZ(i, P.getX(i) * n, P.getY(i) * n * .8, P.getZ(i) * n); }
  g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.count * 3).fill(.82), 3)); const mesh = new THREE.InstancedMesh(g, sim.mats.get('dirt'), N); mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.name = 'earthworks-clods'; mesh.count = 0; mesh.visible = false; scene.add(mesh);
  const c = Array.from({ length: N }, () => ({ p: V(), v: V(), r: 0, a: 0, w: 0, life: 0, bed: null })), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = V(); let head = 0, debt = 0;
  return { mesh,
    emit(p, m3, spread = .4) { debt += m3 * 46; let n = min(7, floor(debt)); debt = min(3, debt - n); while (n-- > 0) { const o = c[head++ % N]; o.p.set(p.x + (R() - .5) * spread * 2, p.y - R() * .25, p.z + (R() - .5) * spread * 2); o.v.set((R() - .5) * 1.1, -.4 - R() * .8, (R() - .5) * 1.1); o.r = .035 + R() * R() * .13; o.a = R() * 6; o.w = (R() - .5) * 9; o.life = 2.4; } },
    update(dt, floorAt) { let n = 0; for (const o of c) { if (o.life <= 0) continue; o.life -= dt; o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt); const y = floorAt(o.p) + o.r * .5; if (o.p.y < y) { o.p.y = y; if (o.v.y < -1.5) { o.v.y *= -.18; o.v.x *= .5; o.v.z *= .5; o.life = min(o.life, .9); } else { o.v.set(0, 0, 0); o.w = 0; } } o.a += o.w * dt; const k = o.r * clamp(o.life * 3); M.compose(o.p, q.setFromEuler(e.set(o.a, o.a * .7, 0)), s.set(k, k, k)); mesh.setMatrixAt(n++, M); } mesh.count = n; mesh.visible = n > 0; if (n) mesh.instanceMatrix.needsUpdate = true; },
  };
}

// ---- track shoes of the excavator and the dozer, one draw call ----------------------------------------------------------------------
export function createShoes(sim, scene, ex, dz) {
  const sets = [{ b: ex.b.body, half: 1.72, r: .43, y: .46, z: -EX.gauge / 2, w: 1, n: 49 }, { b: ex.b.body, half: 1.72, r: .43, y: .46, z: EX.gauge / 2, w: 1, n: 49 }, { b: dz.b.body, half: 1.22, r: .39, y: .41, z: -DOZER.gauge / 2, w: .93, n: 39 }, { b: dz.b.body, half: 1.22, r: .39, y: .41, z: DOZER.gauge / 2, w: .93, n: 39 }], total = sets.reduce((a, s) => a + s.n, 0);
  const m = new THREE.InstancedMesh(shoe(sim), sim.mats.get('paint'), total); m.name = 'earthworks-shoes'; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); const L = new THREE.Matrix4(), M = new THREE.Matrix4(), last = sets.map(() => [1e9, 1e9, 1e9, 1e9, 1e9]); let base = 0; for (const s of sets) { s.base = base; base += s.n; s.len = 4 * s.half + 2 * PI * s.r; }
  function lay(i, run) { // run = metres the chain has moved
    const s = sets[i], B = s.b.matrixWorld.elements, k = last[i]; if (abs(run - k[0]) < .002 && abs(B[12] - k[1]) < .002 && abs(B[13] - k[2]) < .002 && abs(B[14] - k[3]) < .002 && abs(B[0] - k[4]) < 1e-4) return false; k[0] = run; k[1] = B[12]; k[2] = B[13]; k[3] = B[14]; k[4] = B[0]; const pitch = s.len / s.n;
    for (let j = 0; j < s.n; j++) { // clockwise from the bottom front: the lower run goes back relative to the machine
      let d = ((j * pitch + run) % s.len + s.len) % s.len, x, y, a; const f = 2 * s.half, c = PI * s.r; if (d < f) { x = -s.half + d; y = s.r; a = 0; y -= .05 * sin(d / f * PI) * (1 + .3 * sin(d * 5)); } else if (d < f + c) { const t = (d - f) / s.r; x = s.half + sin(t) * s.r; y = cos(t) * s.r; a = -t; } else if (d < 2 * f + c) { x = s.half - (d - f - c); y = -s.r; a = PI; } else { const t = (d - 2 * f - c) / s.r; x = -s.half - sin(t) * s.r; y = -cos(t) * s.r; a = PI - t; }
      const ca = cos(a), sa = sin(a), px = pitch / .19; L.set(ca * px, -sa, 0, x, sa * px, ca, 0, s.y + y, 0, 0, s.w, s.z, 0, 0, 0, 1); M.multiplyMatrices(s.b.matrixWorld, L); m.setMatrixAt(s.base + j, M); } return true;
  }
  return { mesh: m, update(ex, dz) { let d = lay(0, ex.tl); d = lay(1, ex.tr) || d; d = lay(2, dz.tl) || d; d = lay(3, dz.tr) || d; if (d) m.instanceMatrix.needsUpdate = true; } };
}

// ---- solid boxes that follow a bone ----------------------------------------------------------------------------------------------------
export function solidFactory(sim, mine) {
  const p = V(), q = new THREE.Quaternion(), s = V();
  return (bone, colliders, name, vehicle = name) => { bone.matrixWorld.decompose(p, q, s); const k = sim.physics.kinematic(null, { pos: p, quat: q, colliders, tag: 'vehicle', info: { name, label: name[0] === 'e' ? 'An ' + name : 'A ' + name, vehicle, surface: 'metal' } }); mine.add(k.body.handle); if (k.twin) mine.add(k.twin.handle); const l = [1e9, 0, 0, 0, 0, 0, 0]; let idle = 0;
    return { k, sync(force) { bone.matrixWorld.decompose(p, q, s); const d = abs(p.x - l[0]) + abs(p.y - l[1]) + abs(p.z - l[2]) + abs(q.x - l[3]) + abs(q.y - l[4]) + abs(q.z - l[5]) + abs(q.w - l[6]); if (d < 1e-5 && !force) { if (++idle > 3) return; } else idle = 0; l[0] = p.x; l[1] = p.y; l[2] = p.z; l[3] = q.x; l[4] = q.y; l[5] = q.z; l[6] = q.w; k.move(p, q); } }; };
}

// ---- a smooth line on the ground, sampled every 0.4 m ------------------------------------------------------------------------------------------
export class Line {
  constructor(pts) {
    const out = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[min(pts.length - 1, i + 2)], n = max(4, floor(hypot(c[0] - b[0], c[1] - b[1]) / .25)); for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); } } out.push(pts[pts.length - 1]);
    const S = [0]; for (let i = 1; i < out.length; i++) S.push(S[i - 1] + hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1])); this.len = S[S.length - 1]; this.d = .4; this.n = floor(this.len / this.d) + 1; this.x = new Float32Array(this.n); this.z = new Float32Array(this.n); this.v = new Float32Array(this.n);
    for (let i = 0, j = 1; i < this.n; i++) { const s = i * this.d; while (j < S.length - 1 && S[j] < s) j++; const t = (s - S[j - 1]) / (S[j] - S[j - 1] || 1); this.x[i] = out[j - 1][0] + (out[j][0] - out[j - 1][0]) * t; this.z[i] = out[j - 1][1] + (out[j][1] - out[j - 1][1]) * t; }
    for (let i = 0; i < this.n; i++) { const a = max(0, i - 4), b = min(this.n - 1, i + 4), t1 = atan2(this.z[i] - this.z[a], this.x[i] - this.x[a]), t2 = atan2(this.z[b] - this.z[i], this.x[b] - this.x[i]), k = i < 2 || i > this.n - 3 ? 0 : abs(wrap(t2 - t1)) / (max(1, b - a) * this.d / 2); this.v[i] = sqrt(1.1 / max(.02, k)); }
  }
  at(s, o) { const f = s / this.d; if (f <= 0) { const x = this.x[0], z = this.z[0], d = hypot(this.x[1] - x, this.z[1] - z); o.x = x + (this.x[1] - x) / d * s; o.z = z + (this.z[1] - z) / d * s; return o; } const i = min(this.n - 2, floor(f)), t = min(f - i, 1.6); o.x = this.x[i] + (this.x[i + 1] - this.x[i]) * t; o.z = this.z[i] + (this.z[i + 1] - this.z[i]) * t; return o; }
  limit(s) { return this.v[clamp(round(s / this.d), 0, this.n - 1)]; }
}

// ---- dump truck ------------------------------------------------------------------------------------------------------------------------------------
const WB = TRUCK.joint + TRUCK.bogie, A1 = {}, A2 = {}, A3 = {}, tmp = V(), tmpM = new THREE.Matrix4();
export function createTruck(E, unit, no) {
  const { sim } = E, b = unit.b, H = E.height; const S = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, art: 0, rp: 0, rr: 0, bed: 0, load: 0, hx: 0, spin: 0 }, P = { ...S }; let bodies = [];
  const t = { no, unit, S, P, leg: 'load', line: null, rev: false, s: 0, v: 0, state: 'load', wait: 0, stopped: 0, clock: 0, want: 0, alarm: null, held: '' };
  function pose(q, full) {
    b.root.position.set(q.x, q.y, q.z); b.root.rotation.y = q.yaw; b.front.rotation.x = q.roll; b.front.rotation.z = q.pitch; b.rear.rotation.y = q.art; b.rear.rotation.z = q.rp; b.rear.rotation.x = q.rr; b.bed.rotation.z = q.bed; b.bed.position.y = TRUCK.bed.hinge[1]; for (const n of ['w0', 'w1', 'w2', 'w3', 'w4', 'w5']) b[n].rotation.z = -q.spin / TRUCK.r;
    const k = q.load / TRUCK.capacity; if (k < .02) b.heap.scale.setScalar(1e-4); else b.heap.scale.set(min(1, .5 + k * .55), min(1.12, .2 + k * .92), min(1, .62 + k * .45)); b.heap.position.x = 1.55 + clamp(q.hx, -.6, .6) * (1 - min(1, k)); b.root.updateMatrixWorld(true); if (full) aim(unit, 'bedRam');
  }
  function place() { // front axle at s (at s - wheelbase when backing), body bends at the joint
    const l = t.line, f = t.rev ? t.s - WB : t.s, r = t.rev ? t.s : t.s - WB, j = t.rev ? f + TRUCK.joint : f - TRUCK.joint; l.at(f, A1); l.at(j, A2); l.at(r, A3); let fx = A1.x - A2.x, fz = A1.z - A2.z, d = hypot(fx, fz) || 1; fx /= d; fz /= d; let rx = A2.x - A3.x, rz = A2.z - A3.z; d = hypot(rx, rz) || 1; rx /= d; rz /= d; S.yaw = P.yaw + wrap(atan2(-fz, fx) - P.yaw); S.art = wrap(atan2(-rz, rx) - S.yaw); S.x = A2.x + fx * TRUCK.joint; S.z = A2.z + fz * TRUCK.joint;
    const y0 = (H(S.x - fz * .95, S.z + fx * .95) + H(S.x + fz * .95, S.z - fx * .95)) / 2, yr = (H(A3.x - rz * .95, A3.z + rx * .95) + H(A3.x + rz * .95, A3.z - rx * .95)) / 2, y1 = y0 + (yr - y0) * TRUCK.joint / WB; const k = t.snap ? 1 : .18; S.y += (y0 - S.y) * k; S.pitch += (atan2(y0 - y1, TRUCK.joint) - S.pitch) * k; S.rp += (0 - S.rp) * k; const rl = atan2(H(S.x + fz * .95, S.z - fx * .95) - H(S.x - fz * .95, S.z + fx * .95), 1.9); S.roll += (rl * .7 - S.roll) * k; t.snap = false;
  }
  t.pose = pose; t.go = (line, rev, state) => { t.line = line; t.rev = rev; t.s = rev ? WB : WB; t.v = 0; t.state = state; t.clock = 0; };
  t.park = (line, rev, s, state) => { t.line = line; t.rev = rev; t.s = s; t.v = 0; t.state = state; t.clock = 0; t.snap = true; P.yaw = S.yaw; place(); Object.assign(P, S); pose(S); for (const x of bodies) x.sync(true); };
  // drives along its line; stops for people and for whoever is in the way
  t.drive = (dt, end, vmax) => { const left = end - t.s, stop = E.ahead(t); t.held = stop || ''; let to = left < .06 ? 0 : min(vmax, t.line.limit(t.s), t.line.limit(t.s + 3), sqrt(max(0, left) * 1.5)); if (stop) to = 0; t.v = near(t.v, to, (to < t.v ? 2.6 : .9) * dt); const ds = min(t.v * dt, max(0, left)); t.s += ds; S.spin += t.rev ? -ds : ds; if (ds || t.snap) place(); return left < .1; };
  t.begin = () => { for (const k in S) P[k] = S[k]; };
  t.finish = () => { pose(S); for (const x of bodies) x.sync(); };
  t.solid = () => { const { half, top, x1 } = TRUCK.bed; bodies = [E.solid(b.front, [{ box: [.65, .5, .66], at: [.8, 1.2, 0] }, { box: [.62, .9, .74], at: [-.16, 1.85, 0] }, { box: [.85, .42, 1.22], at: [0, .72, 0] }], 'dump truck'), E.solid(b.rear, [{ box: [1.75, .35, 1.2], at: [-2.1, .6, 0] }], 'dump truck'), E.solid(b.bed, [{ box: [1.7, .08, half], at: [1.5, 0, 0] }, { box: [1.65, top / 2, .06], at: [1.55, top / 2, half + .05] }, { box: [1.65, top / 2, .06], at: [1.55, top / 2, -half - .05] }, { box: [.06, .5, half], at: [x1 + .3, 1.1, 0] }], 'dump truck')]; };
  // soil falling at p. true when it lands in the body
  t.receive = (p, q) => { tmpM.copy(b.bed.matrixWorld).invert(); tmp.copy(p).applyMatrix4(tmpM); const B = TRUCK.bed; if (tmp.x < -.1 || tmp.x > B.x1 + .5 || abs(tmp.z) > B.half + .05 || tmp.y < 0) return false; const room = TRUCK.capacity * TRUCK.up - S.load; S.load += min(q, max(0, room)); S.hx += (tmp.x - 1.55 - S.hx) * min(1, q * 1.5); if (q > room) { E.overfill?.(t, q - max(0, room)); return false; } return true; };
  return t;
}
// Two trucks between the bay beside the excavator and the stockpile at the west fence. One empty comes down only when the loaded one is off the ramp.
export function createHaul(E, trucks) {
  const { sim } = E, L = {
    back: new Line([[-43.2, 5.3], [-40.5, 5.4], [-37.9, 5.0], [-35.9, 3.6], [-35.05, 1.2], [-35, -2.5]]), up: new Line([[-35, -2.5], [-35, 1.2], [-34.8, 5], [-34.2, 11], [-34, 20], [-34, 31], [-34, 41], [-34.7, 46.5], [-35.2, 50.5], [-33.6, 55], [-30.4, 57.2], [-27.4, 57.4]]),
    tip: new Line([[-27.4, 57.4], [-31.2, 57.5], [-33.8, 58.9], [-34.85, 61.6], [-34.9, 66]]), down: new Line([[-34.9, 66], [-34.9, 62], [-35.2, 57.5], [-35.3, 52.5], [-35, 47], [-34.2, 42], [-34, 31], [-34, 20], [-34.4, 13], [-36.2, 8], [-39.6, 5.7], [-43.2, 5.3]]) }; // sampled lines: the reversing ones start one wheelbase early
  const api = { trucks, lines: L, bay: null, closed: false, called: false, loads: 0, onArrive: null, onLeave: null, top: 0 }; let s0 = 0; const A = {}; for (s0 = 0; s0 < L.down.len; s0 += .4) if (L.down.at(s0, A).z < 44 && s0 > 8) break; api.top = s0; let up0 = 0; for (; up0 < L.up.len; up0 += .4) if (L.up.at(up0, A).z > 47) break;
  const other = (t) => trucks[0] === t ? trucks[1] : trucks[0], say = (n, t, v = .8) => sim.audio.play(n, { pos: [t.S.x, t.S.y + 1.5, t.S.z], volume: v });
  api.reset = (load = 0) => { const [a, b] = trucks; a.S.bed = b.S.bed = 0; a.S.load = load; b.S.load = 0; a.park(L.back, true, L.back.len, 'load'); b.park(L.down, false, WB, 'hold'); api.bay = a; };
  api.step = (dt) => {
    for (const t of trucks) {
      t.begin(); t.clock += dt; const S = t.S, o = other(t), rev = t.state === 'back' || t.state === 'reverse';
      if (t.state === 'hold') { if (api.closed) { /* nobody comes down while the pad is dug up */ } else if (o.state === 'top' || (api.called && api.bay === null)) { if (o.state === 'top' || o.state === 'hold') t.go(L.down, false, 'down'); } }
      else if (t.state === 'down') { if (t.drive(dt, L.down.len, 4.2)) { if (t.clock > .5) { t.wait += dt; if (t.wait > .9) { t.wait = 0; t.go(L.back, true, 'back'); t.s = WB + .3; } } } }
      else if (t.state === 'back') { if (t.drive(dt, L.back.len, 1.5)) { t.state = 'load'; t.clock = 0; api.bay = t; api.called = false; say('truck-horn', t, .5); api.onArrive?.(t); } }
      else if (t.state === 'load') { if (S.load >= TRUCK.capacity * .94 || t.send) { t.wait += dt; if (t.wait > 1.6) { t.wait = 0; t.send = false; say('truck-horn', t, .5); t.go(L.up, false, 'up'); api.bay = null; api.loads++; api.onLeave?.(t); } } }
      else if (t.state === 'up') { if (t.drive(dt, L.up.len, 3.6)) { t.state = 'top'; t.clock = 0; } }
      else if (t.state === 'top') { if (o.state !== 'hold' && (o.state !== 'down' || o.s > api.top + 6) && t.clock > 1) { t.go(L.tip, true, 'reverse'); } }
      else if (t.state === 'reverse') { if (t.drive(dt, L.tip.len, 1.5)) { t.state = 'tip'; t.clock = 0; } }
      else if (t.state === 'tip') { const up = t.clock < 9; S.bed = near(S.bed, up ? -1.02 : 0, (up ? .16 : .24) * dt); if (S.bed < -.45 && S.load > 0) { if (S.load > TRUCK.capacity * .8) say('dump', t, .9); const q = min(S.load, 2.2 * dt); S.load -= q; if (sim.elapsed % .1 < .03) { t.unit.b.bed.localToWorld(tmp.set(-.6, .4, 0)); E.soil.emit(tmp, .05, .7); } } if (!up && S.bed > -.01) { S.bed = 0; S.load = 0; S.hx = 0; t.state = 'hold'; t.clock = 0; t.line = L.down; t.rev = false; t.s = WB; t.snap = true; } }
      if (t.v < .05 && t.held && t.stopped++ === 40) say('truck-horn', t, .7); if (!t.held) t.stopped = 0; t.reversing = rev && t.v > .03; t.finish();
    }
  };
  api.truckAt = (x, z) => { const t = api.bay; return t && t.state === 'load' && hypot(t.S.x - x, t.S.z - z) < 15 ? t : null; };
  return api;
}

// ---- dozer ------------------------------------------------------------------------------------------------------------------------------------------------
export function createDozer(E, unit) {
  const { sim, soil } = E, b = unit.b, H = E.height, S = { x: -40, y: E.floor, z: -3.6, yaw: PI, pitch: 0, roll: 0, arm: .1, tilt: 0, tl: 0, tr: 0, pile: 0 }, P = { ...S }, L = { v: 0, w: 0, va: 0, edge: 0, set: false, grade: null, auto: false, push: 0 }, cmd = { drive: 0, steer: 0, lift: 0, tilt: 0 }, pts = Array.from({ length: 7 }, () => V()), prev = V(), p6 = V(), p7 = V(); let bodies = [], tick = 0;
  function pose(q, full) { b.root.position.set(q.x, q.y, q.z); b.root.rotation.y = q.yaw; b.body.rotation.x = q.roll; b.body.rotation.z = q.pitch; b.arm.rotation.z = q.arm; b.blade.rotation.z = -q.arm * .6; b.blade.rotation.x = q.tilt; const k = q.pile / DOZER.capacity; if (k < .02) b.pile.scale.setScalar(1e-4); else { b.pile.scale.set(.35 + k * .65, .3 + k * .75, .78 + k * .28); b.pile.position.set(.34 + k * .2, -.4 + .28 * k, 0); } b.root.updateMatrixWorld(true); if (full) aim(unit, 'liftRam'); }
  const edgeAt = () => { for (let i = 0; i < 7; i++) b.blade.localToWorld(pts[i].set(.22, -.42, (i - 3) * .48)); return pts[3]; };
  function settle(dt) { const c = cos(S.yaw), s = sin(S.yaw), at = (fx, fz) => H(S.x + c * fx + s * fz, S.z - s * fx + c * fz), a = at(1.2, -.95), d = at(1.2, .95), e = at(-1.2, -.95), g = at(-1.2, .95), k = L.set ? min(1, dt * 5) : 1; L.set = true; S.y += ((a + d + e + g) / 4 - S.y) * k; S.pitch += (atan2((a + d - e - g) / 2, 2.4) - S.pitch) * k; S.roll += (atan2((a + e - d - g) / 2, 1.9) - S.roll) * k; }
  function step(dt, o = {}) {
    tick++; for (const k in S) P[k] = S[k]; const slow = 1 - .55 * clamp(S.pile / DOZER.capacity) - .3 * L.push; L.v = near(L.v, cmd.drive * (cmd.drive > 0 ? 1.7 * slow : 2.1), 2.2 * dt); L.w = near(L.w, -cmd.steer * .62, 2.4 * dt); const x = S.x, z = S.z, yaw = S.yaw; S.yaw += L.w * dt; S.x += cos(S.yaw) * L.v * dt; S.z -= sin(S.yaw) * L.v * dt; const m = E.limits; if (S.x < m[0] || S.x > m[2] || S.z < m[1] || S.z > m[3] || (!o.virtual && tick % 5 === 0 && (abs(L.v) > .05 || abs(L.w) > .05) && E.blocked(S.x, S.z, S.yaw, 2.2, 1.45, 'dozer'))) { S.x = x; S.z = z; S.yaw = yaw; L.v *= -.1; L.w = 0; if (sim.elapsed - (L.wall || -9) > 3) { L.wall = sim.elapsed; if (!o.virtual) E.say?.('Hold it. Something is in the way there.'); } } S.tl += (L.v - L.w * -.98) * dt; S.tr += (L.v + L.w * .98) * dt; settle(dt);
    // blade: by hand, or held at grade by the laser on the mast
    let lift = cmd.lift; if (L.auto && L.grade != null && abs(lift) < .1) lift = clamp((L.grade - L.edge) * 9, -1, 1); L.va = near(L.va, lift * .36, 1.8 * dt); S.arm = clamp(S.arm + L.va * dt, -.24, .5); S.tilt = near(S.tilt, clamp(S.tilt + cmd.tilt * .16 * dt, -.12, .12), .16 * dt); pose(S); const mid = edgeAt(); L.edge = mid.y; L.push *= 1 - min(1, dt * 4);
    if (!o.virtual && L.v > .05) work(mid); else if (o.virtual) S.pile = near(S.pile, o.pile || 0, dt * .8); if (L.v < -.05 && S.pile > 0) { drop(S.pile, .55); S.pile = 0; } prev.copy(mid); for (const x of bodies) x.sync();
  }
  const drop = (q, r) => { if (q > .05 && E.canDig(pts[3].x, pts[3].z)) for (let i = 1; i < 7; i += 2) sim.terrain.fill(pts[i].x, pts[i].z, r + .25, clamp(q * .22, .02, .22)); };
  function work(mid) { // cut what stands above the edge, leave soil where the ground is below it
    if (tick % 4) return; const { cut, laid } = shave(E, mid.x, mid.z, sin(S.yaw), cos(S.yaw), 1.56, .3, mid.y, (pts[6].y - pts[0].y) / 2.88, .5, S.pile); S.pile = clamp(S.pile + cut - laid, 0, DOZER.capacity * 1.3); if (cut > .02) { L.push = min(1, L.push + cut * 1.6); soil.emit(pts[(tick / 4 | 0) % 7], .03, .4); } if (S.pile > DOZER.capacity) for (const i of [0, 6]) { p6.copy(pts[i]).addScaledVector(p7.set(sin(S.yaw), 0, cos(S.yaw)), i ? .45 : -.45); const x = round(p6.x * 2) / 2, z = round(p6.z * 2) / 2; if (E.canDig(x, z)) S.pile -= sim.terrain.fill(x, z, .42, .12); } E.onSpread?.(cut, laid);
  }
  function place(x, z, yaw, o = {}) { Object.assign(S, { x, z, yaw, arm: .1, tilt: 0, pile: 0 }, o); L.v = L.w = L.va = 0; L.set = false; settle(1); Object.assign(P, S); pose(S); edgeAt(); prev.copy(pts[3]); for (const q of bodies) q.sync(true); }
  const solid = () => { bodies = [E.solid(b.body, [{ box: [1.65, .48, 1.25], at: [0, .48, 0] }, { box: [.65, .45, .56], at: [1, 1.35, 0] }, { box: [.74, .9, .64], at: [-.3, 1.85, 0] }], 'dozer'), E.solid(b.blade, [{ box: [.2, .55, 1.55], at: [.05, .15, 0] }], 'dozer')]; };
  return { S, P, L, cmd, unit, pts, pose, step, place, solid };
}

// ---- roller ------------------------------------------------------------------------------------------------------------------------------------------------
// Pad: a grid that remembers every pass of the drum. density in percent of the laboratory maximum
export class Pad {
  constructor(rect, cell = .5) { this.rect = rect; this.c = cell; this.nx = round((rect[2] - rect[0]) / cell); this.nz = round((rect[3] - rect[1]) / cell); this.n = this.nx * this.nz; this.pass = new Float32Array(this.n); this.dens = new Float32Array(this.n); this.base = new Float32Array(this.n); this.seen = new Int32Array(this.n); this.clear(); }
  clear(d = 84) { this.pass.fill(0); this.dens.fill(d); this.seen.fill(-9); }
  index(x, z) { const i = floor((x - this.rect[0]) / this.c), j = floor((z - this.rect[1]) / this.c); return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i; }
  each(fn) { for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) fn(j * this.nx + i, this.rect[0] + (i + .5) * this.c, this.rect[1] + (j + .5) * this.c); }
}
export function createRoller(E, unit) {
  const { sim } = E, b = unit.b, H = E.height, S = { x: -42, y: E.floor, z: .2, yaw: PI, art: 0, fp: 0, rp: 0, fr: 0, spin: 0, shake: 0 }, P = { ...S }, L = { v: 0, vib: false, set: false, run: 0, ground: 0, dir: 1 }, cmd = { drive: 0, steer: 0 }; let bodies = [], tick = 0, passNo = 0, lastDir = 0; const d0 = V();
  function pose(q) { b.root.position.set(q.x, q.y + (q.shake ? sin(sim.elapsed * 190) * .006 : 0), q.z); b.root.rotation.y = q.yaw; b.front.rotation.y = q.art / 2; b.rear.rotation.y = -q.art / 2; b.front.rotation.z = q.fp; b.rear.rotation.z = q.rp; b.front.rotation.x = q.fr; b.rear.rotation.x = q.fr; b.drum.rotation.z = -q.spin / ROLLER.r; b.w0.rotation.z = b.w1.rotation.z = -q.spin / ROLLER.tyre; b.root.updateMatrixWorld(true); }
  function settle(dt) { const f = S.yaw + S.art / 2, r = S.yaw - S.art / 2, fx = S.x + cos(f) * ROLLER.drum, fz = S.z - sin(f) * ROLLER.drum, rx = S.x + cos(r) * ROLLER.rear, rz = S.z - sin(r) * ROLLER.rear, px = sin(f), pz = cos(f), a = H(fx - px * .8, fz - pz * .8), c = H(fx + px * .8, fz + pz * .8), yf = (a + c) / 2, yr = H(rx, rz), k = L.set ? min(1, dt * 7) : 1, ym = yr + (yf - yr) * (-ROLLER.rear / (ROLLER.drum - ROLLER.rear)); L.set = true; S.y += (ym - S.y) * k; S.fp += (atan2(yf - ym, ROLLER.drum) - S.fp) * k; S.rp += (atan2(ym - yr, -ROLLER.rear) - S.rp) * k; S.fr += (atan2(a - c, 1.6) - S.fr) * k; }
  function step(dt, o = {}) {
    tick++; for (const k in S) P[k] = S[k]; L.v = near(L.v, cmd.drive * 2.3, 1.5 * dt); S.art = near(S.art, clamp(-cmd.steer * .62, -.62, .62), .55 * dt); const x = S.x, z = S.z, yaw = S.yaw; S.yaw += L.v * 2 * sin(S.art / 2) / (ROLLER.drum - ROLLER.rear) * dt * 1.02; S.x += cos(S.yaw) * L.v * dt; S.z -= sin(S.yaw) * L.v * dt; const m = E.limits; if (S.x < m[0] || S.x > m[2] || S.z < m[1] || S.z > m[3] || (!o.virtual && tick % 5 === 0 && abs(L.v) > .05 && E.blocked(S.x, S.z, S.yaw, 2.5, 1.2, 'roller'))) { S.x = x; S.z = z; S.yaw = yaw; L.v *= -.1; if (!o.virtual && sim.elapsed - (L.wall || -9) > 3) { L.wall = sim.elapsed; E.say?.('Stop. Not that way.'); } }
    S.spin += L.v * dt; S.shake = L.vib ? 1 : 0; settle(dt); pose(S); if (!o.virtual && E.pad) roll(dt); for (const q of bodies) q.sync();
  }
  function roll(dt) { // cells under the drum. A new pass starts when the drum has left the cell or changed direction
    const pad = E.pad, f = S.yaw + S.art / 2; d0.set(S.x + cos(f) * ROLLER.drum, 0, S.z - sin(f) * ROLLER.drum); const px = sin(f), pz = cos(f), dir = sign(round(L.v * 4)); if (dir && dir !== lastDir) { passNo++; lastDir = dir; } if (abs(L.v) < .08) { if (L.vib) E.onDwell?.(dt); return; } const fast = clamp((abs(L.v) - 1.5) / .8);
    for (let u = -ROLLER.w / 2 + .15; u <= ROLLER.w / 2 - .1; u += .3) { const i = pad.index(d0.x + px * u, d0.z + pz * u); if (i < 0 || pad.seen[i] === passNo) continue; pad.seen[i] = passNo; pad.pass[i]++; const top = E.maxDensity ?? 101, gain = (L.vib ? .36 : .1) * (1 - .55 * fast); pad.dens[i] += (top - pad.dens[i]) * gain; if (pad.pass[i] > 9 && L.vib) pad.dens[i] -= .5; if (L.vib && E.canDig(d0.x, d0.z) && tick % 4 === 0) sim.terrain.dig(d0.x + px * u, d0.z + pz * u, .55, .008); } if (L.vib && fast > .5) E.onFast?.(dt);
  }
  function place(x, z, yaw) { Object.assign(S, { x, z, yaw, art: 0 }); L.v = 0; L.vib = false; L.set = false; settle(1); Object.assign(P, S); pose(S); passNo++; for (const q of bodies) q.sync(true); }
  const solid = () => { bodies = [E.solid(b.front, [{ box: [.78, .72, 1.12], at: [1.52, .76, 0] }, { box: [.4, .3, .5], at: [.4, .75, 0] }], 'roller'), E.solid(b.rear, [{ box: [1.2, .55, 1.1], at: [-1.35, .75, 0] }, { box: [.68, .9, .74], at: [-.28, 1.9, 0] }, { box: [.8, .45, .7], at: [-1.7, 1.3, 0] }], 'roller')]; };
  return { S, P, L, cmd, unit, pose, step, place, solid };
}

// ---- wheel loader: heaps up what the trucks tip, from the west side. East of the tip stands the parked concrete pump. Always scripted ------------------------------------------------------------
export function createLoader(E, unit) {
  const { sim } = E, b = unit.b, H = E.height, S = { x: -43, y: 0, z: 68.5, yaw: 0, art: 0, pitch: 0, arm: -.62, scoop: .62, fill: 0, spin: 0 }, P = { ...S }; let bodies = [], i = 0, t = 0, v = 0; const X = [-45.2, -41.4];
  function pose(q, full) { b.root.position.set(q.x, q.y, q.z); b.root.rotation.y = q.yaw; b.root.rotation.z = q.pitch; b.front.rotation.y = q.art / 2; b.rear.rotation.y = -q.art / 2; b.arm.rotation.z = q.arm; b.scoop.rotation.z = q.scoop; b.heap.scale.setScalar(q.fill < .03 ? 1e-4 : .35 + q.fill * .65); b.heap.position.set(.42, -.22 + .4 * q.fill, 0); for (const n of ['w0', 'w1', 'w2', 'w3']) b[n].rotation.z = -q.spin / LOADER.r; b.root.updateMatrixWorld(true); if (full) aim(unit, 'liftRam'); }
  const STEPS = [['in', X[1], -.62, .62, 0], ['crowd', X[1] + .9, -.56, .95, 1], ['raise', X[1] + .9, .42, .52, 1], ['tip', X[1] + .9, .42, -.75, 0], ['level', X[1] + .4, .3, -.1, 0], ['out', X[0], -.52, .62, 0], ['wait', X[0], -.6, .62, 0]];
  function step(dt) { for (const k in S) P[k] = S[k]; t += dt; const [name, x, arm, sc, fill] = STEPS[i], stop = E.near(S.x + (x > S.x ? 3.8 : -3.2), S.z, 3.2) || (name === 'in' && E.tipping()), e = x - S.x, to = stop ? 0 : sign(e) * min(name === 'crowd' ? .5 : 2.2, sqrt(abs(e) * 1.4)); v = near(v, abs(e) < .05 ? 0 : to, 1.4 * dt); S.x += v * dt; S.spin += v * dt; S.z += (68.5 - S.z) * min(1, abs(v) * dt); S.art = .08 * sin(S.x * .8) * clamp(abs(v)); S.arm = near(S.arm, arm, .42 * dt); S.scoop = near(S.scoop, sc, .8 * dt); S.fill = near(S.fill, fill, name === 'tip' ? .9 * dt : .5 * dt); if (name === 'tip' && S.fill > .05 && t * 10 % 1 < .3) { b.scoop.localToWorld(tmp.set(1.1, -.3, 0)); E.soil.emit(tmp, .03, .9); }
    const a = H(S.x - 1.4, S.z), c = H(S.x + 1.5, S.z); S.y += ((a + c) / 2 - S.y) * min(1, dt * 6); S.pitch += (atan2(c - a, 2.9) - S.pitch) * min(1, dt * 6); if (abs(e) < .1 && abs(S.arm - arm) < .02 && abs(S.scoop - sc) < .03 && t > (name === 'wait' ? 6 : .4)) { i = (i + 1) % STEPS.length; t = 0; if (STEPS[i][0] === 'tip') sim.audio.play('dump', { pos: [S.x + 2, 2, S.z], volume: .5 }); } api.reversing = STEPS[i][0] === 'out' && abs(v) > .2; pose(S); for (const q of bodies) q.sync(); }
  const solid = () => { bodies = [E.solid(b.front, [{ box: [1.1, .55, 1.24], at: [1.2, .75, 0] }], 'wheel loader'), E.solid(b.rear, [{ box: [1.35, .6, 1.24], at: [-1.45, .75, 0] }, { box: [.7, .95, .72], at: [-.28, 2.0, 0] }], 'wheel loader'), E.solid(b.scoop, [{ box: [.6, .5, 1.3], at: [.45, .05, 0] }], 'wheel loader')]; };
  const api = { S, P, unit, pose, step, solid, reversing: false, place() { S.y = P.y = H(S.x, S.z); pose(S); for (const q of bodies) q.sync(true); } }; return api;
}
