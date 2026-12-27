// The excavator: joint motion with hydraulic flow and inertia, digging through sim.terrain, soil in the bucket, dumping, leaning when it
// reaches too far, travelling on its tracks, and the scripted digging cycle that runs when nobody is in the seat.
// Angles in the plane of the boom, radians, counter-clockwise seen from the right side: a = boom above horizontal, b = a - stick, c = b - bucket
// is the way the teeth point. stick grows when the arm comes in, bucket grows when the bucket curls.
import * as THREE from '../../vendor/three.js';
import { EX, TRUCK } from './earthworks_mesh.js';
import { aim } from './earthworks_rig.js';
import { shave } from './earthworks_fleet.js';
const { sin, cos, abs, min, max, hypot, atan2, acos, sqrt, sign, PI } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wrap = (a) => atan2(sin(a), cos(a));
const SPEED = { swing: .85, boom: .42, stick: .62, bucket: 1.25, track: 1.05 }, ACCEL = { swing: .95, boom: 1.9, stick: 2.4, bucket: 5, track: 1.1 };
export const KEYS = ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'swing', 'boom', 'stick', 'bucket', 'tl', 'tr', 'fill'];
const DENSITY = 1700;                                              // loose damp till, kg/m3
const JOINTS = ['swing', 'boom', 'stick', 'bucket'], WALL = .1, B = TRUCK.bed;

// Reach and height of the bucket pin and the teeth over the track surface, for a set of joints
export function reach(q, out = {}) { const a = q.boom, b = a - q.stick, c = b - q.bucket, y0 = EX.swingY + EX.foot[1]; out.ex = EX.foot[0] + EX.boom * cos(a); out.ey = y0 + EX.boom * sin(a); out.r = out.ex + EX.stick * cos(b); out.y = out.ey + EX.stick * sin(b); out.c = c; out.tr = out.r + EX.tip * cos(c); out.ty = out.y + EX.tip * sin(c); return out; }
// Joints that put the bucket pin at reach r, height y with the teeth pointing along c
export function solve(r, y, c, out = {}) {
  const dx = r - EX.foot[0], dy = y - EX.swingY - EX.foot[1], L = EX.boom, S = EX.stick, d = clamp(hypot(dx, dy), 3.3, L + S - .12); out.boom = clamp(atan2(dy, dx) + acos(clamp((L * L + d * d - S * S) / (2 * L * d), -1, 1)), EX.boomMin, EX.boomMax); out.stick = clamp(PI - acos(clamp((L * L + S * S - d * d) / (2 * L * S), -1, 1)), EX.stickMin, EX.stickMax);
  let w = out.boom - out.stick - c; while (w > 3.6) w -= PI * 2; while (w < -1.4) w += PI * 2; out.bucket = clamp(w, EX.bucketMin, EX.bucketMax); return out;
}

export function createExcavator(E, unit) {
  const { sim, soil } = E, T = () => sim.terrain, u = unit, b = u.b, H = (x, z) => T()?.height(x, z) ?? E.floor;
  const S = { x: -29.6, y: E.floor, z: 2, yaw: PI / 2, pitch: 0, roll: 0, swing: 0, boom: .5, stick: 1.5, bucket: 1.6, tl: 0, tr: 0, fill: 0 }, P = { ...S }, v = { swing: 0, boom: 0, stick: 0, bucket: 0, tl: 0, tr: 0 }, cmd = { swing: 0, boom: 0, stick: 0, bucket: 0, tl: 0, tr: 0 };
  const L = { lean: 0, leanV: 0, jack: 0, gp: 0, gr: 0, tip: 0, res: 0, pen: 0, gap: 1, pull: false, stall: false, hit: 0, dug: 0, load: 0, over: false, bump: 0 };
  const f = {}, tooth = [V(), V(), V()], prevT = V(), velT = V(), heel = V(), mouth = V(), pts = Array.from({ length: 9 }, () => V()), n1 = V(), n2 = V(), J = new THREE.Matrix4(), keep = {};
  let tick = 0, spill = 0, spillAt = V(), bodies = [], still = 0;

  // ---- pose: joints to bones -------------------------------------------------------------------------------------------
  function pose(q, full) {
    b.root.position.set(q.x, q.y, q.z); b.root.rotation.y = q.yaw; b.body.rotation.x = q.roll; b.body.rotation.z = q.pitch; b.upper.rotation.y = q.swing; b.boom.rotation.z = q.boom; b.stick.rotation.z = -q.stick; b.bucket.rotation.z = -q.bucket; b.spL.rotation.z = -q.tl / .4; b.spR.rotation.z = -q.tr / .4;
    // four-bar: rocker on the stick, link to the ear on the bucket
    const w = -q.bucket, kx = EX.stick + EX.K[0] * cos(w) - EX.K[1] * sin(w) - EX.H[0], ky = EX.K[0] * sin(w) + EX.K[1] * cos(w) - EX.H[1], d = hypot(kx, ky), g = atan2(ky, kx) + acos(clamp((EX.r1 ** 2 + d * d - EX.r2 ** 2) / (2 * EX.r1 * d), -1, 1)), jx = EX.r1 * cos(g), jy = EX.r1 * sin(g); b.rocker.rotation.z = g; b.link.rotation.z = atan2(ky - jy, kx - jx) - g;
    const k = clamp(q.fill / EX.capacity, 0, 1.2); if (k < .03) b.heap.scale.setScalar(1e-4); else b.heap.scale.set(.62 + .42 * k, .35 + .85 * k, .75 + .27 * k); b.heap.position.set(.58, .48 - .3 * k, 0);
    b.root.updateMatrixWorld(true); if (full) { aim(u, 'boomRam'); aim(u, 'stickRam'); aim(u, 'bucketRam'); }
  }
  function sample() { for (let i = 0; i < 3; i++) b.bucket.localToWorld(tooth[i].set(EX.tip, 0, (i - 1) * .42)); b.bucket.localToWorld(heel.set(...EX.heel, 0)); b.bucket.localToWorld(mouth.set(.75, .05, 0)); }

  // ---- hitting the truck ------------------------------------------------------------------------------------------------
  function touching() {
    const t = E.truckAt?.(S.x, S.z); if (!t) return null; const hw = EX.width / 2; let i = 0; for (const s of [-1, 1]) { b.bucket.localToWorld(pts[i++].set(EX.tip, 0, s * hw * .8)); b.bucket.localToWorld(pts[i++].set(1.24, .05, s * hw)); b.bucket.localToWorld(pts[i++].set(.62, .79, s * hw)); b.bucket.localToWorld(pts[i++].set(0, -.1, s * .27)); } b.stick.localToWorld(pts[i++].set(1.7, -.15, 0));
    J.copy(t.unit.b.bed.matrixWorld).invert(); for (const p of pts) { n1.copy(p).applyMatrix4(J); const { x, y, z } = n1; if (x > -.5 && x < B.x1 + .85 && y > -.3 && y < 1.62 && abs(z) < B.half + WALL) { if (y < B.floor - .02) return t; if (abs(z) > B.half && y < B.top) return t; if (x > B.x1 + .02) return t; if (x < 0 && y < .6) return t; } }
    J.copy(t.unit.b.front.matrixWorld).invert(); for (const p of pts) { n1.copy(p).applyMatrix4(J); if (n1.x > -.85 && n1.x < 1.6 && abs(n1.z) < 1.25 && n1.y > .3 && n1.y < 2.85) return t; } return null;
  }

  // ---- one step -----------------------------------------------------------------------------------------------------------
  const ramp = (k, to, dt, a = ACCEL[k] || ACCEL.track) => { const d = to - v[k], up = sign(to) !== sign(v[k]) && v[k] ? 1.5 : 1; v[k] += clamp(d, -a * up * dt, a * up * dt); };
  function step(dt, o = {}) {
    tick++; for (const k of KEYS) P[k] = S[k]; prevT.copy(tooth[1]);
    // pumps: three functions at once share the flow, soil in front of the teeth slows everything but the swing
    const flow = abs(cmd.boom) + abs(cmd.stick) * .9 + abs(cmd.bucket) * .7 + abs(cmd.swing) * .35, share = flow > 1.9 ? 1.9 / flow : 1, grip = 1 - .78 * L.res, heavy = 1 - .3 * clamp(S.fill / EX.capacity), sw = 1 - .35 * clamp((reach(S, f).r - 4) / 5) * heavy;
    ramp('swing', cmd.swing * SPEED.swing * sw * (L.pen > .12 ? .12 : 1), dt, ACCEL.swing * (1.15 - .4 * clamp((f.r - 4) / 5))); ramp('boom', cmd.boom * SPEED.boom * share * grip * (cmd.boom > 0 ? heavy : 1.15), dt); ramp('stick', cmd.stick * SPEED.stick * share * grip, dt); ramp('bucket', cmd.bucket * SPEED.bucket * share * grip, dt); ramp('tl', cmd.tl * SPEED.track, dt, ACCEL.track); ramp('tr', cmd.tr * SPEED.track, dt, ACCEL.track);
    // reaching too far with too much in the bucket: the limiter leaves only the motions that bring it back
    if (L.over && L.pen <= 0) { v.stick = max(v.stick, 0); v.boom = max(v.boom, 0); }
    keep.swing = S.swing; keep.boom = S.boom; keep.stick = S.stick; keep.bucket = S.bucket; S.swing += v.swing * dt;
    for (const [k, lo, hi] of [['boom', EX.boomMin, EX.boomMax], ['stick', EX.stickMin, EX.stickMax], ['bucket', EX.bucketMin, EX.bucketMax]]) { S[k] += v[k] * dt; if (S[k] < lo || S[k] > hi) { S[k] = clamp(S[k], lo, hi); L.bump = abs(v[k]) > .3 ? 1 : L.bump; v[k] = 0; } }
    travel(dt, o); ground(dt); lean(dt); pose(S, false); sample();
    if (!o.virtual) { const t = touching(); if (t) { const sp = abs(v.swing) * f.r + abs(v.boom) * f.r * .5 + abs(v.stick) * 2 + .1; for (const k of JOINTS) { const was = keep[k]; keep[k] = S[k]; S[k] = was; } pose(S, false); if (touching()) { for (const k of JOINTS) { S[k] = keep[k]; v[k] *= .9; } pose(S, false); } /* already in contact: let it work free */ else for (const k of JOINTS) v[k] *= -.12; sample(); if (sim.elapsed - L.hit > 1.2) { L.hit = sim.elapsed; E.onHit?.(t, sp); } } dig(dt); } else { L.pen = o.pen || 0; L.gap = 1; L.pull = false; L.res = o.pen ? .35 : 0; L.stall = false; }
    pour(dt); velT.subVectors(tooth[1], prevT).divideScalar(dt); move(); return S;
  }
  function travel(dt, o) {
    if (abs(v.tl) + abs(v.tr) < .002) return; const fwd = (v.tl + v.tr) / 2, w = (v.tr - v.tl) / EX.gauge, x = S.x, z = S.z, yaw = S.yaw; S.yaw += w * dt; S.x += cos(S.yaw) * fwd * dt; S.z -= sin(S.yaw) * fwd * dt; const [x0, z0, x1, z1] = E.limits;
    if (S.x < x0 || S.x > x1 || S.z < z0 || S.z > z1 || (tick % 5 === 0 && E.blocked(S.x, S.z, S.yaw, 2.2, 1.55, 'ex'))) { S.x = x; S.z = z; S.yaw = yaw; v.tl *= -.2; v.tr *= -.2; if (sim.elapsed - (L.wall || -9) > 3) { L.wall = sim.elapsed; E.say?.('Stop. You cannot go that way.'); } return; } S.tl += v.tl * dt; S.tr += v.tr * dt;
  }
  function ground(dt) { // the tracks bridge small bumps: average the ground under their ends
    const c = cos(S.yaw), s = sin(S.yaw), at = (fx, fz) => H(S.x + c * fx + s * fz, S.z - s * fx + c * fz), a = at(1.6, -1.2), d = at(1.6, 1.2), e = at(-1.6, -1.2), g = at(-1.6, 1.2), y = (a + d + e + g) / 4, k = min(1, dt * 7); S.y += (y - S.y) * (L.set ? k : 1); L.gp += (atan2((a + d - e - g) / 2, 3.2) - L.gp) * (L.set ? k : 1); L.gr += (atan2((a + e - d - g) / 2, 2.4) - L.gr) * (L.set ? k : 1); L.set = true;
  }
  function lean(dt) {
    const load = S.fill * DENSITY, th = S.swing, edge = 1 / sqrt((cos(th) / 1.95) ** 2 + (sin(th) / 1.5) ** 2), m = (load + 1000) * (f.r + .3 - edge) + 900 * ((f.ex + f.r) / 2 - edge) + 1800 * (f.ex * .45 - edge), hold = (EX.kg - 3700) * (edge + .45); L.load = load; L.tip = max(0, m / hold); const air = L.pen <= 0, r = L.tip;
    if (r > 1 && air) { if (!L.over) { L.over = true; E.onTip?.(r); } } else if (r < .93) L.over = false; const want = air ? .006 * r + max(0, r - .82) * .34 : -L.jack, kick = -(v.boom - (L.vb || 0)) / dt * .0016 * clamp(f.r / 6) - (v.stick - (L.vs || 0)) / dt * .0008; L.vb = v.boom; L.vs = v.stick; L.leanV += ((min(want, .085) - L.lean) * 26 - L.leanV * 3.4 + kick * 26) * dt; L.lean = clamp(L.lean + L.leanV * dt, -.07, .1); S.roll = L.gr - L.lean * sin(th); S.pitch = L.gp - L.lean * cos(th);
  }
  function dig(dt) {
    let pen = 0; for (const p of tooth) pen = max(pen, H(p.x, p.z) - p.y); const hp = H(heel.x, heel.z) - heel.y, down = tooth[1].y < prevT.y - 1e-4 || heel.y < H(heel.x, heel.z) - .1, A = T()?.pit?.digArea, soft = A && tooth[1].x > A[0] + .5 && tooth[1].x < A[2] - .5 && tooth[1].z > A[1] + .5 && tooth[1].z < A[3] - .5; L.pen = pen; L.gap = tooth[1].y - H(tooth[1].x, tooth[1].z); L.heel = hp; L.stall = false;
    const c = f.c = S.boom - S.stick - S.bucket + S.pitch, tx = cos(c), ty = sin(c), ox = sin(c), oy = -cos(c); // tooth direction and opening direction in the boom plane
    const cs = cos(S.yaw + S.swing), sn = -sin(S.yaw + S.swing), vr = ((tooth[1].x - prevT.x) * cs + (tooth[1].z - prevT.z) * sn) / dt, vy = (tooth[1].y - prevT.y) / dt, cut = vr * tx + vy * ty, sweep = vr * ox + vy * oy, biting = cut > .02 || sweep > .02; L.pull = biting;
    // pressing the back of the bucket, or digging too deep in one bite: the ground pushes back and the front of the machine comes up
    const limit = soft ? .62 : .05; if ((hp > (soft ? .46 : .06) && down && cmd.boom < 0) || (pen > limit && down)) { S.boom = keep.boom; S.stick = keep.stick; S.bucket = keep.bucket; v.boom = max(0, v.boom) * .5; v.stick *= .4; v.bucket *= .5; L.stall = true; L.jack = min(.05, L.jack + dt * .08); pose(S, false); sample(); } else L.jack = max(0, L.jack - dt * .12);
    L.res += ((pen > 0 ? clamp(.12 + pen * 1.15 + (soft ? 0 : .5)) : 0) - L.res) * min(1, dt * 12);
    if (pen > .012 && soft && biting && tick % 3 === 0) {
      E.onCut?.(tooth[1], pen); const ux = -sn, uz = cs, vol = shave(E, tooth[1].x, tooth[1].z, ux, uz, .6, .27, tooth[1].y, (tooth[2].y - tooth[0].y) / .84 * sign((tooth[2].x - tooth[0].x) * ux + (tooth[2].z - tooth[0].z) * uz), .42).cut;
      if (vol) { const face = sweep > -.05 ? 1 : .25, room = max(0, 1.12 * EX.capacity - S.fill), take = min(room, vol * face); S.fill += take; L.dug += vol; if (vol - take > .01 && tick % 6 === 0) soil.emit(tooth[1], .02, .5); if (tick % 24 === 0) sim.audio.play('dig', { pos: tooth[1], volume: .7 }); }
    }
  }
  function pour(dt) { // soil stays while the opening faces up, then runs out over the lip
    if (S.fill <= 0 || L.pen > .02 || (L.gap < .12 && L.pull)) return; /* in the cut the ground holds it in, and a flat finishing pass drags its shavings along */ const c = S.boom - S.stick - S.bucket + S.pitch, up = -cos(c), rate = up < .58 ? (.58 - up) * 1.9 : S.fill > EX.capacity ? .25 : 0; if (!rate) return; const q = min(S.fill, rate * dt + (S.fill < .06 && up < .3 ? S.fill : 0)); S.fill -= q; b.bucket.localToWorld(n2.set(1.1, -.05, 0)); soil.emit(n2, q, .42); E.onDump?.(n2, q);
    const t = E.truckAt?.(S.x, S.z); if (t && t.receive(n2, q)) return; spill += q; spillAt.copy(n2); if (spill > .12) { T()?.fill?.(spillAt.x, spillAt.z, .95, clamp(spill * .42, .03, .3)); E.onSpill?.(spillAt, spill); spill = 0; }
  }
  // ---- solid parts -----------------------------------------------------------------------------------------------------------
  function solid() {
    const add = (bone, colliders, name) => bodies.push(E.solid(b[bone], colliders, name)); add('body', [{ box: [2.2, .46, .32], at: [0, .46, -1.2] }, { box: [2.2, .46, .32], at: [0, .46, 1.2] }, { box: [.9, .25, .9], at: [0, .7, 0] }], 'excavator'); add('upper', [{ box: [1.35, .56, 1.36], at: [-1.42, .6, 0] }, { box: [.88, .92, .5], at: [.45, 1.0, -.86] }, { box: [.95, .35, .45], at: [.2, .45, .9] }], 'excavator'); add('boom', [{ box: [1.5, .3, .2], at: [1.5, .4, 0] }, { box: [1.6, .3, .2], at: [4.3, .45, 0] }], 'excavator boom'); add('stick', [{ box: [1.9, .22, .18], at: [1.05, .05, 0] }], 'excavator boom'); add('bucket', [{ box: [.62, .4, EX.width / 2], at: [.6, .32, 0] }], 'excavator bucket'); move(true);
  }
  function move(force) { for (const x of bodies) x.sync(force); }

  // ---- working by itself --------------------------------------------------------------------------------------------------------
  const seek = (e, vm, a) => clamp(sign(e) * min(vm, sqrt(2 * a * .55 * abs(e))) / vm, -1, 1), want = {}; let i = 0, t = 0;
  function toward(r, y, c, yaw, k = 1) { solve(r, y, c, want); cmd.boom = k * seek(want.boom - S.boom, SPEED.boom, 1.2); cmd.stick = k * seek(want.stick - S.stick, SPEED.stick, 1.6); cmd.bucket = k * seek(want.bucket - S.bucket, SPEED.bucket, 3); const e = yaw == null ? 0 : wrap(yaw - S.swing); cmd.swing = k * seek(e, SPEED.swing, .7); return abs(want.boom - S.boom) + abs(want.stick - S.stick) + abs(want.bucket - S.bucket) * .4 + abs(e) * 1.2; }
  const D = PI / 180, CYCLE = [['reach', 7.2, 1.7, -102, 0, .3], ['lower', 7.1, 1.12, -106, 0, .1], ['crowd', 4.9, .62, -142, 0, .22], ['curl', 4.9, 1.6, -183, 0, .25], ['lift', 6.2, 4.6, -188, 0, .5], ['swing', 6.1, 4.75, -186, 1, .16], ['dump', 6.2, 4.7, -62, 1, .3], ['back', 6.2, 4.4, -110, 0, .4]];
  function auto(dt, job) { // job: { dig: swing angle, dump: swing angle, truck: may dump now }
    const [name, r, y, c, side, tol] = CYCLE[i]; t += dt; cmd.tl = cmd.tr = 0; const jig = name === 'crowd' || name === 'lower' || name === 'reach' ? job.dig + job.jig : side ? job.dump : job.dig; if (!job.on && (name === 'reach' || i === 0)) { toward(6.6, .72, -118, job.dig, .7); step(dt, { virtual: true }); return 'waiting'; }
    const hold = name === 'dump' && !job.truck, e = toward(r, y, (hold ? -186 : c) * D, jig, .92), deep = name === 'crowd' ? clamp((8 - f.r) / 2) : 0; if (name === 'crowd' || name === 'curl') { const add = EX.capacity * dt * .55; if (name === 'crowd' && S.fill < EX.capacity * .98) S.fill += add; if (tick % 20 === 0) soil.emit(tooth[1], .015, .4); if (t < dt * 1.5) sim.audio.play('dig', { pos: tooth[1], volume: .8 }); }
    step(dt, { virtual: true, pen: name === 'crowd' ? .3 : 0 }); if (!hold && (e < tol || t > 9) && t > (name === 'dump' ? 1.5 : .3)) { t = 0; i = (i + 1) % CYCLE.length; if (i === 0) job.jig = (sim.rng ? E.rand() : .5) * .36 - .18; if (name === 'dump') job.passes = (job.passes || 0) + 1; } return name;
  }
  // start again from the reach, with whatever is in the bucket now
  const calm = () => { for (const k in v) v[k] = 0; for (const k in cmd) cmd[k] = 0; i = S.fill > .4 ? 4 : 0; t = 0; };
  function place(x, z, yaw, j = {}) { Object.assign(S, { x, z, yaw, swing: 0, boom: .62, stick: 1.75, bucket: 1.5, fill: 0 }, j); calm(); L.set = false; L.lean = L.leanV = L.jack = L.res = L.pen = 0; L.over = false; ground(.016); Object.assign(P, S); pose(S, false); sample(); prevT.copy(tooth[1]); f.c = 0; reach(S, f); move(true); }
  return { S, P, v, cmd, L, f, unit: u, tooth, heel, mouth, velT, get spilled() { return spill; }, get bodies() { return bodies; }, pose, step, auto, calm, place, solid, toward, sample, reach: () => reach(S, f), world: (name, x, y, z, out = V()) => b[name].localToWorld(out.set(x, y, z)) };
}
