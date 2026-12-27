// The boom pump: you hold the remote and place bays 4, 5 and 6 of pour 14 on the Level 6 deck.
// The concrete is a height field of half-metre cells. What comes out of the hose heaps up at about 1:3 until the vibrators get to it, then it runs flat.
// One second of play is 54 seconds of pour, so 40 cubic metres an hour looks like work and a cold joint is 100 seconds away.
import * as THREE from '../../vendor/three.js';
import { LEVELS } from '../config.js';
import { Line, clamp, lerp, ease } from './concrete_mesh.js';

const { min, max, abs, hypot, sin, cos, PI, round, floor } = Math, D = LEVELS.l6.y - .3, SPEED = 54, X0 = 33.6, Z0 = 18, CELL = .5, NX = 42, NZ = 37, SUB = 2, FULL = .3, N = NX * NZ, STAIR = [41.7, 14.5, 44.7, 21.5];
export const RULES = { heap: .6, fail: .95, joint: 90, warn: 60, gap: [1.6, 7], drop: 1, bay: 6.1667, first: 3 };
const bayOf = (j) => clamp(floor((Z0 + (j + .5) * CELL + .5) / RULES.bay), 3, 5);

// ---- the wet slab ---------------------------------------------------------------------------------------------------------
export class Slab {
  constructor(sim) {
    this.h = new Float32Array(N); this.v = new Float32Array(N); this.t = new Float32Array(N); this.m = new Float32Array(N); this.block = new Uint8Array(N); this.done = [0, 0, 0]; this.free = [0, 0, 0]; this.joint = new Uint8Array(N); this.k = [0, 0, 0]; this.edge = [0, 0, 0]; this.peak = 0; this.peakAt = 0; this.row = new Uint8Array(NZ);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + (i + .5) * CELL, z = Z0 + (j + .5) * CELL, c = j * NX + i; if (x > STAIR[0] && x < STAIR[2] && z < STAIR[3]) this.block[c] = 1; else this.free[bayOf(j) - 3]++; }
    const nx = this.vx = NX * SUB + 1, nz = this.vz = NZ * SUB + 1, n = nx * nz, P = this.P = new Float32Array(n * 3), Q = new Float32Array(n * 3), C = new Float32Array(n * 3).fill(1), U = new Float32Array(n * 2), I = []; this.ci = new Int16Array(n * 4); this.cw = new Float32Array(n * 4); this.rough = new Float32Array(n);
    for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
      const q = b * nx + a, u = a / SUB - .5, w = b / SUB - .5, i0 = floor(u), j0 = floor(w), fu = u - i0, fw = w - j0; P[q * 3] = X0 + a / SUB * CELL; P[q * 3 + 1] = D - .012; P[q * 3 + 2] = Z0 + b / SUB * CELL; Q[q * 3 + 1] = 1; U[q * 2] = P[q * 3] / 3; U[q * 2 + 1] = P[q * 3 + 2] / 3; let sum = 0;
      for (let k = 0; k < 4; k++) { const i = clamp(i0 + (k & 1), 0, NX - 1), j = clamp(j0 + (k >> 1), 0, NZ - 1), c = j * NX + i, g = this.block[c] ? 0 : ((k & 1) ? fu : 1 - fu) * ((k >> 1) ? fw : 1 - fw); this.ci[q * 4 + k] = c; this.cw[q * 4 + k] = g; sum += g; } for (let k = 0; k < 4; k++) this.cw[q * 4 + k] = sum ? this.cw[q * 4 + k] / sum : 0;
      const x = P[q * 3], z = P[q * 3 + 2]; this.rough[q] = .5 * sin(x * 5.1 + sin(z * 3.3) * 1.7) * sin(z * 4.7 + sin(x * 2.9) * 1.4) + .5 * sin(x * 11.3 + z * 3.1) * sin(z * 12.7 - x * 2.3); if (a && b && !this.block[floor((b - 1) / SUB) * NX + floor((a - 1) / SUB)]) { const o = q - nx - 1; I.push(o, q - 1, q, o, q, o + 1); }
    }
    const g = this.g = new THREE.BufferGeometry(); for (const [k, d, s, dyn] of [['position', P, 3, 1], ['normal', Q, 3, 1], ['color', C, 3, 1], ['uv', U, 2, 0]]) { const at = new THREE.BufferAttribute(d, s); if (dyn) at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at); } g.setIndex(I); this.mesh = new THREE.Mesh(g, sim.mats.get('concreteWet')); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.visible = false; this.mesh.name = 'concrete-slab';
  }
  clear() { this.h.fill(0); this.v.fill(0); this.t.fill(0); this.m.fill(0); this.joint.fill(0); this.done.fill(0); this.k.fill(0); this.start = 20; this.peak = 0; }
  at(x, z) { const i = floor((x - X0) / CELL), j = floor((z - Z0) / CELL); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; }
  top(x, z) { const c = this.at(x, z); return D + (c < 0 ? FULL : this.h[c]); }
  pour(x, z, vol) { // cubic metres at one spot. Returns the part that missed the forms
    const i0 = floor((x - X0) / CELL), j0 = floor((z - Z0) / CELL), bad = (i, j) => i < 0 || i >= NX || j >= NZ || (j < 0 ? j < -8 : this.block[j * NX + i]); let W = 0, miss = 0; if (bad(i0, j0) || (x > STAIR[0] && x < STAIR[2] && z < STAIR[3])) return vol; for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) if (!bad(i, j)) W += weight(x, z, i, j);
    for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) { if (bad(i, j) || j < 0) continue; const q = weight(x, z, i, j) / W * vol, c = j * NX + i; const d = q / (CELL * CELL), H = this.h[c]; this.t[c] = this.t[c] * H / (H + d); this.v[c] = this.v[c] * H / (H + d); this.h[c] = H + d; this.row[j] = 1; }
    return miss;
  }
  vibrate(x, z, r, k) { // the pokers: consolidates and liquefies what is under them. Returns the fraction of wet cells that still needed it
    const a = floor((x - r - X0) / CELL), b = floor((z - r - Z0) / CELL), n = round(r * 2 / CELL) + 1; let need = 0, wet = 0; for (let j = max(0, b); j <= min(NZ - 1, b + n); j++) for (let i = max(0, a); i <= min(NX - 1, a + n); i++) { const c = j * NX + i, d = hypot(X0 + (i + .5) * CELL - x, Z0 + (j + .5) * CELL - z); if (d > r || this.h[c] < .08 || this.block[c]) continue; wet++; if (this.v[c] < 1) need++; const f = 1 - .45 * d / r; this.v[c] = min(4, this.v[c] + k * f); this.m[c] = 1; } return wet ? need / wet : 0;
  }
  step(dt, minutes) {
    const { h, v, t, m, block } = this; let lo = 0, hi = -1; for (let j = 0; j < NZ; j++) if (this.row[j]) { if (hi < 0) lo = j; hi = j; } lo = max(0, lo - 1); hi = min(NZ - 1, hi + 1);
    for (let pass = 0; pass < 2 && hi >= 0; pass++) for (let j = lo; j <= hi; j++) for (let i = 0; i < NX; i++) { const c = j * NX + i; if (block[c]) continue; for (let e = 0; e < 2; e++) { if (e ? j === NZ - 1 : i === NX - 1) continue; const n = e ? c + NX : c + 1; if (block[n] || (h[c] === 0 && h[n] === 0)) continue; const d = h[c] - h[n], old = clamp((max(t[c], t[n]) - 45) / 60), s = lerp(.17 + old * .12, min(h[c], h[n]) < .25 ? .075 : .012, max(m[c], m[n])), a = d > 0 ? c : n, b = d > 0 ? n : c, q = (abs(d) - s) * .23; if (q <= 0) continue; const H = h[b]; v[b] = (v[b] * H + v[a] * q) / (H + q); t[b] = (t[b] * H + t[a] * q) / (H + q); h[a] -= q; h[b] = H + q; } }
    this.k.fill(0); this.edge.fill(0); this.peak = 0; const start = (this.start += minutes);
    for (let j = 0; j < NZ; j++) { const b = bayOf(j) - 3; this.row[j] = 0; for (let i = 0; i < NX; i++) { const c = j * NX + i; if (block[c]) continue; const H = h[c]; if (H > .001) this.row[j] = 1; if (H > .02) t[c] += minutes; m[c] = max(0, m[c] - dt * 1.4); if (H > this.peak) { this.peak = H; this.peakAt = c; } if (H >= .265 && v[c] >= .6) this.k[b]++; if (this.done[b]) continue; const dry = H < .1, up = c - NX, own = !dry && ((i && !block[c - 1] && h[c - 1] < .1) || (i < NX - 1 && !block[c + 1] && h[c + 1] < .1) || (j && !block[up] && h[up] < .1) || (j < NZ - 1 && !block[c + NX] && h[c + NX] < .1)); if (own && t[c] > this.edge[b]) { this.edge[b] = t[c]; this.edgeAt = c; } if (j === 0 && dry && start > this.edge[b]) { this.edge[b] = start; this.edgeAt = c; } } }
  }
  level(b, rate) { for (let j = 0; j < NZ; j++) if (bayOf(j) === b) for (let i = 0; i < NX; i++) { const c = j * NX + i; if (this.block[c]) continue; this.h[c] += (FULL - this.h[c]) * rate; if (this.v[c] < 1) this.v[c] = min(1, this.v[c] + rate); } }
  volume(b) { let s = 0; for (let c = 0; c < N; c++) if (b == null || bayOf(floor(c / NX)) === b) s += this.h[c]; return s * CELL * CELL; }
  draw() {
    const { P, ci, cw, h, v, t, rough, vx: nx, vz: nz } = this, G = this.g.attributes, Q = G.normal.array, C = G.color.array, n = nx * nz;
    for (let q = 0; q < n; q++) { let H = 0, B = 0, T = 0; for (let k = q * 4, e = k + 4; k < e; k++) { const w = cw[k], c = ci[k]; if (!w) continue; H += h[c] * w; B += (v[c] > 1 ? 1 : v[c]) * w; T += t[c] * w; } const sunk = this.done[bayOf(min(NZ - 1, floor(q / nx / SUB))) - 3] ? .02 : 0, raw = 1 - B, y = H < .012 ? -.012 : H + rough[q] * min(1, H * 6) * (.006 + .05 * raw) - sunk; P[q * 3 + 1] = D + y; const s = (.9 + rough[q] * .1 * (.3 + raw)) * (1 - .12 * B), o = clamp((T - 35) / 60) * (1 - .5 * B); C[q * 3] = s * (1 + .3 * o); C[q * 3 + 1] = s * (1 + .24 * o); C[q * 3 + 2] = s * (1 + .1 * o); }
    for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) { const q = b * nx + a, l = a ? q - 1 : q, r = a < nx - 1 ? q + 1 : q, u = b ? q - nx : q, d = b < nz - 1 ? q + nx : q, x = P[l * 3 + 1] - P[r * 3 + 1], z = P[u * 3 + 1] - P[d * 3 + 1], y = CELL / SUB * 2, L = 1 / hypot(x, y, z); Q[q * 3] = x * L; Q[q * 3 + 1] = y * L; Q[q * 3 + 2] = z * L; } G.position.needsUpdate = G.normal.needsUpdate = G.color.needsUpdate = true;
  }
}
const weight = (x, z, i, j) => { const d = hypot(X0 + (i + .5) * CELL - x, Z0 + (j + .5) * CELL - z); return Math.exp(-d * d / .22) + 1e-4; };

// ---- the job ------------------------------------------------------------------------------------------------------------------
export function createPour({ sim, rig, api }) {
  let slab = null, whip = null, crew = null, plan = null; const S = {}, V3 = THREE.Vector3, R = () => sim.machines.impl, prev = Array.from({ length: rig.hose.n }, () => new V3()), a = new V3(), eye = new V3(), aim = new V3(), end = rig.hose.pts[rig.hose.n - 1], SEG = 4 / (rig.hose.n - 1), TOP = D + FULL + 4.55;
  const say = (text, o) => R().radio('Luis Ortega', text, o), blip = (n, v = .5, pos = null) => sim.audio?.play(n, { volume: v, pos });
  function reset() {
    slab ||= new Slab(sim); if (!slab.mesh.parent) rig.root.add(slab.mesh); whip ||= new Line(sim, 'paint', 7, .022, 6, '#1d1f20'); if (!whip.mesh.parent) rig.root.add(whip.mesh); slab.clear(); slab.mesh.visible = whip.mesh.visible = true;
    Object.assign(S, { x: 38.5, z: 20.2, vx: 0, vz: 0, tx: 38.5, tz: 20.2, cx: 36.6, cz: 21.6, manual: 0, on: false, ready: 0, need: true, out: 40, flow: 0, left: 8, truck: 14, used: 0, spill: 0, clock: 500, time: 0, open: S.open ?? 0, told: {}, hold: 0, held: false, heap: 0, over: 0, joints: 0, finish: [0, 0, 0], fail: null, swap: 0, near: 0, late: 0, whipT: 0, stroke: 0, idle: 0, warnHeap: 0 });
    const P = sim.pour14; if (P) for (let i = 0; i < 6; i++) P.setPlaced(i < 3 ? 1 : 0, i); for (const [i, s] of [[0, 8.1], [1, 4.8]]) { const t = rig.trucks[i]; t.home ??= s; } rig.feeding = 0; for (const p of prev) p.set(0, 0, 0); S.first = true; slab.draw(); people(true);
  }
  function people(on) {
    if (!crew) { const mk = (id, name, o) => { const n = sim.npc.spawn({ id: 'concrete-' + id, name, trade: 'concrete', zone: 'concrete', at: [36, D + .1, 30], solid: false, hidden: true, ...o }); n.concrete = true; n.goal = [36, D + .1, 30]; return n; }; crew = { hose: mk('hose', 'Vadim Sokolov', { anim: 'operate', tool: null, talkLine: 'When he says stand clear, I am already gone.' }), va: mk('vib-a', 'Rafa Moreno', { anim: 'sweep', tool: null }), vb: mk('vib-b', 'Tola Adeyemi', { anim: 'sweep', tool: null }), ra: mk('rake-a', 'Dov Lerner', { anim: 'shovel', tool: 'shovel' }), rb: mk('rake-b', 'Liv Prado', { anim: 'sweep', tool: 'shovel' }), boss: mk('boss', 'Luis Ortega', { anim: 'signal', tool: null, at: [32.7, D + .3, 28], yaw: -90 }) }; }
    for (const k in crew) { crew[k].hidden = !on; crew[k].dest = null; } if (on) { send(crew.hose, S.x - .8, S.z + .5, 1); send(crew.va, S.cx, S.cz, 1); send(crew.vb, S.cx + 1.6, S.cz + .6, 1); send(crew.ra, S.x + 1.6, S.z + 1.2, 1); send(crew.rb, S.cx + 3, S.cz + 1, 1); }
  }
  function send(n, x, z, jump) { // people stay on the deck, out of the stair and out of the way of the hose
    x = clamp(x, X0 + .3, 54.1); z = clamp(z, 14, 36.1); if (x > STAIR[0] - .4 && x < STAIR[2] + .4 && z < STAIR[3] + .4) z = STAIR[3] + .5; const y = D + .13; if (jump) { n.pos.set(x, y, z); n.dest = null; n.goal[0] = x; n.goal[1] = y; n.goal[2] = z; return; } const p = n.person?.pos || n.pos, d = hypot(n.goal[0] - x, n.goal[2] - z); if (d > .7 || (!n.dest && hypot(p.x - x, p.z - z) > .9)) { n.goal[0] = x; n.goal[1] = y; n.goal[2] = z; n.destAnim = n.anim === 'walk' ? n.destAnim : n.anim; n.dest = n.goal; } n.pathSpeed = clamp(hypot(p.x - x, p.z - z) * .9, .8, 3.4);
  }
  // ---- controls ----
  function toggle() {
    if (S.on) { S.on = false; S.need = true; blip('ui-tick'); return; } if (S.hold > 0) { say('No concrete at the hopper yet. Use the time: vibrate that edge.', { seconds: 4 }); return; }
    if (S.need && S.ready <= 0) { S.whipT = 1.5; R().penalize(15, 'Started the pump with people at the hose', { kpi: 'safety', max: 30 }); say('Whoa! Vadim is still on the hose! Stand clear first, every time you start!', { urgent: 1, seconds: 6 }); blip('thud', .8); } S.on = true; S.need = false; S.idle = 0; blip('ui-good');
  }
  function clear() { S.ready = 6; send(crew.hose, S.x - 4.2, S.z + 1.2); send(crew.ra, S.x + 4.4, S.z + 1.4); blip('radio', .5); if (!S.told.clear) { S.told.clear = 1; say('Hose is clear, nobody within four metres. Go ahead.', { seconds: 4 }); } }
  function rate() { S.out = S.out === 40 ? 60 : S.out === 60 ? 20 : 40; blip('ui-tick'); }
  // ---- each physics step ----
  function drive(dt, stick) {
    if (!slab) return; const L = stick.left, C = stick.right, sp = 1.75, max2 = 54.35, acc = min(1, dt * 3.2); S.vx += (L.x * sp - S.vx) * acc; S.vz += (-L.y * sp - S.vz) * acc; S.tx = clamp(S.tx + S.vx * dt, X0 + .3, max2 + .9); S.tz = clamp(S.tz + S.vz * dt, 16.6, 37.1); S.x = end.x; S.z = end.z;
    if (hypot(C.x, C.y) > .15) { S.manual = 3; S.cx += C.x * 2.6 * dt; S.cz -= C.y * 2.6 * dt; } else if ((S.manual -= dt) <= 0) autoCrew(dt); S.cx = clamp(S.cx, X0 + .5, 54.1); S.cz = clamp(S.cz, Z0 + .3, 36.2); if (S.cx > STAIR[0] - .3 && S.cx < STAIR[2] + .3 && S.cz < STAIR[3] + .3) S.cz = STAIR[3] + .3;
  }
  function autoCrew(dt) { // on their own they work toward the oldest concrete nearby that has not been vibrated, not as fast as you could send them
    let best = -1, score = 1e9; for (let c = (S.scan = ((S.scan | 0) + 1) % 3); c < N; c += 3) { if (slab.h[c] < .12 || slab.v[c] >= .9 || slab.block[c]) continue; const x = X0 + (c % NX + .5) * CELL, z = Z0 + (floor(c / NX) + .5) * CELL, dh = hypot(x - S.x, z - S.z), d = hypot(x - S.cx, z - S.cz) + (dh < 1.7 && S.on ? 6 : 0) - slab.t[c] * .05; if (d < score) { score = d; best = c; } } if (best < 0) return;
    const x = X0 + (best % NX + .5) * CELL - S.cx, z = Z0 + (floor(best / NX) + .5) * CELL - S.cz, d = hypot(x, z); if (d > .5) { S.cx += x / d * 1.75 * dt; S.cz += z / d * 1.75 * dt; }
  }
  function hose(dt) {
    const p = rig.hose.pts, tip = rig.pump.tip, n = p.length; if (S.first || p[0].distanceToSquared(tip) > 25) { S.first = false; for (let i = 0; i < n; i++) { p[i].copy(tip); p[i].y -= i * SEG; prev[i].copy(p[i]); } }
    for (let i = 1; i < n; i++) { a.copy(p[i]); p[i].x += (p[i].x - prev[i].x) * .982; p[i].y += (p[i].y - prev[i].y) * .982 - 9.8 * dt * dt; p[i].z += (p[i].z - prev[i].z) * .982; prev[i].copy(a); }
    if (S.on) { S.stroke += dt * S.out / 40 * .75; if (S.stroke > 1) { S.stroke -= 1; const k = .012 * S.out / 40; p[n - 1].x += sin(S.time * 3.1) * k; p[n - 1].z += cos(S.time * 2.3) * k; p[n - 2].y += .01; if (sim.elapsed % 1 < .5) blip('pump-stroke', .3); } } if (S.whipT > 0) { S.whipT -= dt; const w = S.whipT * .09; p[n - 1].x += sin(S.time * 31) * w; p[n - 1].z += cos(S.time * 23) * w; p[n - 1].y += abs(sin(S.time * 17)) * w * .6; }
    for (let k = 0; k < 7; k++) { p[0].copy(tip); for (let i = 1; i < n; i++) { a.subVectors(p[i], p[i - 1]); const d = a.length() || 1, f = (d - SEG) / d; if (i === 1) p[1].addScaledVector(a, -f); else { p[i - 1].addScaledVector(a, f * .5); p[i].addScaledVector(a, -f * .5); } } } const y = slab.top(p[n - 1].x, p[n - 1].z) + .3; if (p[n - 1].y < y) p[n - 1].y = y;
  }
  function fixed(dt) {
    if (!slab || !slab.mesh.visible) return; if (S.open < 1) { S.open = min(1, S.open + dt / 3.2); } rig.aim(S.tx, TOP, S.tz, ease(S.open)); rig.pose(); hose(dt); if (S.fail) return; S.time += dt; const running = R()?.task || S.practice; if (!running) return; S.run = 1; const min60 = dt * SPEED / 60; S.clock += min60; S.ready -= dt; S.swap = max(0, S.swap - dt);
    // supply: eight cubic metres a truck, two trucks at the hopper, and one that gets stuck
    const want = S.on && S.hold <= 0 ? S.out / 3600 * SPEED : 0; S.flow += (want - S.flow) * min(1, dt * 5); const q = S.flow * dt; if (q > 0) { S.used += q; S.left -= q; const miss = slab.pour(end.x, end.z, q); S.spill += miss; if (miss > q * .5) spilled(); }
    if (S.left <= 0) { S.left += 8; S.truck++; rig.feeding = 1 - max(0, rig.feeding); S.leaving = { i: 1 - rig.feeding, t: 0 }; blip('truck-horn', .25); if (!S.late && total() > .38) { S.late = 1; S.hold = 15; S.on = false; S.need = true; say(`Truck ${S.truck} is stuck at gate A, a delivery is in his way. Fourteen minutes. Close up that edge while you wait.`, { seconds: 7 }); } }
    if (S.hold > 0) { S.hold -= dt; if (S.hold <= 0) say(`Truck ${S.truck} is on the hopper. Stand clear, then start.`, { seconds: 5 }); }
    const need = slab.vibrate(S.cx, S.cz, 1.45, dt * 2.6); slab.vibrate(S.cx + 1.5, S.cz + .5, 1.2, dt * 2.2); slab.step(dt, min60); S.gap = hypot(S.cx - S.x, S.cz - S.z); S.busy = need;
    // what goes wrong
    if (S.gap < 1.1 && S.on) { S.near += dt; if (S.near > 1.2) { S.near = -4; R().penalize(4, 'Swung the hose into the vibrator crew', { kpi: 'safety', max: 12 }); say('Mind the crew. Keep that hose two metres off them.', { seconds: 4 }); } } else S.near = max(0, S.near - dt);
    const pk = slab.peak; if (pk > RULES.heap) { S.over += dt; if (S.over > .5 && S.warnHeap <= 0) { S.warnHeap = 5; R().penalize(8, 'Piled the concrete too high on the forms', { kpi: 'quality', max: 32 }); say(`Spread it out! That heap is ${round(pk * 1000)} deep, twice what the deck is shored for!`, { urgent: 1, seconds: 5 }); } } else S.over = 0; S.warnHeap -= dt; if (pk > RULES.fail) { S.fail = 'The shoring under the heap gave way and the deck dropped 80 mm. Everybody walked off, and the pour stops here until the engineer has looked at it.'; S.on = false; blip('thud', 1); say('Deck is moving! Everybody off! Pump off!', { urgent: 1, seconds: 7 }); return; }
    for (let b = 0; b < 3; b++) {
      if (slab.done[b]) continue; const e = slab.edge[b], bay = b + 4; if (e > RULES.warn && !S.told['w' + b]) { S.told['w' + b] = 1; say(`Edge in bay ${bay} is an hour old. Get fresh concrete on it.`, { seconds: 5 }); } if (e > RULES.joint) { S.joints++; S.told['j' + b] = 1; R().penalize(12, 'Cold joint: an open edge stood longer than 90 minutes', { kpi: 'quality', max: 36 }); say(`Bay ${bay}, that edge has set. That is a cold joint. Lena wants it roughened and photographed.`, { urgent: 1, seconds: 6 }); for (let c = 0; c < N; c++) if (slab.t[c] > RULES.joint * .8) { slab.t[c] = 5; slab.joint[c] = 1; } slab.start = min(slab.start, 5); }
      const f = slab.k[b] / slab.free[b]; if (f > .955) S.finish[b] += dt; if (S.finish[b] > 0) { slab.level(b + 3, min(1, dt * 1.6)); if (S.finish[b] > 1.8) { slab.done[b] = 1; S.over2 = (S.over2 || 0); slab.level(b + 3, 1); sim.pour14?.setPlaced(1, b + 3); blip('success', .5); say(b < 2 ? `Bay ${bay} is full and struck off. Keep moving.` : 'Last bay is in. Pump off, and wash out.', { seconds: 4 }); } }
    }
  }
  const total = () => slab ? (slab.k[0] + slab.k[1] + slab.k[2] + 0) / (slab.free[0] + slab.free[1] + slab.free[2]) : 0;
  function spilled() { if ((S.told.spill || -9) > S.time - 6) return; S.told.spill = S.time; const st = end.z < 21.8; R().penalize(10, st ? 'Poured concrete down stair B' : 'Poured concrete over the edge', { kpi: 'safety', max: 30 }); say(st ? 'You are over the stair! That is going down to the basement!' : 'Over the edge! There are people down there!', { urgent: 1, seconds: 5 }); }
  // ---- each frame ----
  function update(dt) {
    if (!slab || !slab.mesh.visible) return; rig.hose.update(); if ((S.f = (S.f | 0) + 1) % 2) slab.draw(); const y = slab.top(end.x, end.z);
    if (S.flow > .02) for (let i = 0; i < 16; i++) { const u = (i / 16 + S.time * 2.3) % 1, w = .055 + .02 * sin(i * 5); rig.mud.add(end.x + sin(i * 9) * .03 * u, end.y - u * max(.1, end.y - y), end.z + cos(i * 7) * .03 * u, w, w * 1.9, w, i); } if (S.flow > .02) for (let i = 0; i < 12; i++) { const u = (i / 12 + S.time * 1.1) % 1, r = u * .75, t = i * 2.4; rig.mud.add(end.x + cos(t) * r, slab.top(end.x + cos(t) * r, end.z + sin(t) * r) + .015, end.z + sin(t) * r, .09 * (1 - u * .5), .05, .09 * (1 - u * .5), i); }
    rig.feeding = S.flow > .02 || S.run ? max(0, rig.feeding) : rig.feeding; trucks(dt);
    if (crew && S.time) { if (S.ready <= 0) { send(crew.hose, S.x - .75, S.z + .55); send(crew.ra, S.x + 1.8, S.z + 1.3); } send(crew.va, S.cx - .3, S.cz + .5); send(crew.vb, S.cx + 1.7, S.cz + 1.1); send(crew.rb, S.cx + 3.4, S.cz + 1.2); for (const k of ['hose', 'ra', 'va', 'vb', 'rb']) if (!crew[k].dest) { const p = crew[k].pos, tx = k === 'hose' || k === 'ra' ? S.x : S.cx, tz = k === 'hose' || k === 'ra' ? S.z : S.cz; crew[k].yaw = Math.atan2(-(tx - p.x), -(tz - p.z)) * 180 / PI; } }
    if (whip && crew) { const p = whip.pts, o = crew.va.person?.pos || crew.va.pos, by = sin(S.time * 2.2) * .5 + .5; p[0].set(o.x - .16, o.y + 1.28, o.z); p[6].set(S.cx + sin(S.time * .9) * .3, slab.top(S.cx, S.cz) - .12 + by * .3, S.cz - .25 + cos(S.time * .7) * .2); for (let i = 1; i < 6; i++) { const u = i / 6; p[i].lerpVectors(p[0], p[6], u); p[i].y += sin(u * PI) * (.22 - .1 * by); p[i].x += sin(u * PI) * .12; } whip.update(); }
    if (S.pumpS) { S.pumpS.set?.({ volume: S.on ? .5 : .16, pos: end }); S.pourS?.set?.({ volume: S.flow > .02 ? .5 : 0, pos: end }); S.vibS?.set?.({ volume: S.busy > 0 || S.manual > 0 ? .35 : .12 }); } if (plan && (S.pt = (S.pt || 0) - dt) <= 0) { S.pt = .14; drawPlan(); }
  }
  function trucks(dt) { // the empty one pulls out, the next one backs in
    const L = S.leaving; if (!L) return; L.t += dt; const t = rig.trucks[L.i], home = L.i ? [25.7, 45.25] : [25.7, 42.5], out = L.t < 4.2 ? ease(L.t / 4.2) : 1 - ease((L.t - 4.2) / 4.6); t.x = home[0] - 34 * out; t.moved = true; if (L.t > 8.8) { t.x = home[0]; S.leaving = null; }
  }
  // ---- the plan in the corner ----
  function drawPlan() {
    const g = plan.g, w = plan.c.width, H = plan.c.height, sx = w / 20.9, sz = (H - 0) / 37, X = (x) => (x - X0) * sx, Z = (z) => (z + .5) * sz; g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, H); g.fillStyle = '#b9bdb8'; g.fillRect(0, 0, w, Z(18)); const cw = CELL * sx + .7, ch = CELL * sz + .7;
    for (let c = 0; c < N; c++) { if (slab.h[c] < .06) continue; const x = X0 + (c % NX) * CELL, z = Z0 + floor(c / NX) * CELL, h = slab.h[c], v = slab.v[c], b = bayOf(floor(c / NX)) - 3; g.fillStyle = slab.done[b] ? '#b9bdb8' : slab.joint[c] ? '#7a3fae' : h > .5 ? '#c8102e' : v < .6 ? (slab.t[c] > 30 ? '#e07a1a' : '#f0c12e') : h < .25 ? '#a9cbe0' : '#6f7f86'; g.fillRect(X(x), Z(z), cw, ch); }
    g.fillStyle = '#fffdf6'; for (const o of sim.pour14?.holes || []) { g.strokeStyle = '#15181a'; g.lineWidth = 2; g.fillRect(X(o[0]), Z(o[1]), (o[2] - o[0]) * sx, (o[3] - o[1]) * sz); g.strokeRect(X(o[0]), Z(o[1]), (o[2] - o[0]) * sx, (o[3] - o[1]) * sz); }
    g.strokeStyle = 'rgba(21,24,26,.45)'; g.lineWidth = 1.5; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * H / 6); g.lineTo(w, i * H / 6); g.stroke(); } g.font = '700 25px Barlow, Arial, sans-serif'; g.textBaseline = 'middle';
    for (let i = 0; i < 6; i++) { const y = (i + .5) * H / 6, b = i - 3, e = b >= 0 ? slab.edge[b] : 0; g.textAlign = 'left'; g.fillStyle = '#15181a'; g.fillText('Bay ' + (i + 1), 8, y - 13); if (b < 0 || slab.done[b]) { g.font = '600 21px Barlow, Arial, sans-serif'; g.fillText('done', 8, y + 13); } else if (e > 1) { g.fillStyle = e > RULES.warn ? '#c8102e' : e > 45 ? '#a35400' : '#15181a'; g.font = '700 23px Barlow, Arial, sans-serif'; g.fillText(round(e) + ' min', 8, y + 13); } g.font = '700 25px Barlow, Arial, sans-serif'; }
    g.fillStyle = '#17606c'; g.beginPath(); g.moveTo(X(S.cx), Z(S.cz) - 10); g.lineTo(X(S.cx) + 10, Z(S.cz) + 8); g.lineTo(X(S.cx) - 10, Z(S.cz) + 8); g.fill(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.beginPath(); g.arc(X(S.x), Z(S.z), 10, 0, 7); g.stroke(); g.fillStyle = '#c8102e'; g.fill();
  }
  const hhmm = () => { const m = floor(S.clock || 0); return `${String(floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  const machine = {
    id: 'concrete-pump', name: 'Boom pump', kind: 'pump', topic: 'machine-concrete-pump', icon: 'crane', r: 3, seatLabel: 'Take the pump remote', enterText: 'Thursday 8 October, 08:20', foreman: 'Luis Ortega', blurb: 'Fifty-eight metre class. You walk the deck with the remote on your belt and four sections of boom follow your thumbs. Thursday it stands on the south road for pour 14.',
    seat: () => a.set(rig.pump.group.position.x - 2, rig.pump.group.position.y + 1.2, rig.pump.group.position.z + 1.9),
    controls: { left: 'Hose', right: 'Vibrators', hints: { left: { up: 'North', down: 'South', left: 'West', right: 'East' }, right: { up: 'North', down: 'South', left: 'West', right: 'East' } } },
    buttons: [{ id: 'pump', label: () => (S.on ? 'Pump off' : 'Pump on'), icon: 'bolt', key: 'use', press: toggle, active: () => S.on, warn: () => S.hold > 0 }, { id: 'clear', label: 'Stand clear', icon: 'people', key: 'grab', press: clear, active: () => S.ready > 0, warn: () => S.need && !S.on && S.ready <= 0 }, { id: 'rate', label: () => S.out + ' m³/h', icon: 'gauge', key: 'jump', press: rate }],
    cameras: [
      { id: 'deck', label: 'Deck', fov: 52, get(c) { eye.set(clamp(S.x + 2.4, 35, 53.5), D + 8.6, S.z + 9.4); aim.set(S.x, D + .8, S.z - .6); follow(c); } },
      { id: 'top', label: 'Plan', fov: 50, get(c) { eye.set(44, D + 25, 32); aim.set(44, D, 26.5); follow(c); } },
      { id: 'boom', label: 'Boom', fov: 55, get(c) { eye.set(71, 27, 58); aim.set(42, 17, 33); follow(c); } },
      { id: 'hopper', label: 'Hopper', fov: 55, get(c) { eye.set(33.2, 5.6, 38.9); aim.set(27.4, 1.7, 43.9); follow(c); } }],
    overlay: { mount(el) { const c = document.createElement('canvas'); c.className = 'con-plan'; c.width = 236; c.height = 412; el.append(c); plan = { c, g: c.getContext('2d') }; S.pt = 0; }, unmount() { plan = null; } },
    enter() { S.open = 0; api.setStage('pour'); S.practice = true; reset(); S.cut = true; S.pumpS = sim.audio?.loop?.('pump-truck', { pos: [42, D + 3, 30], volume: .16 }); S.pourS = sim.audio?.loop?.('concrete-pour', { pos: [38, D, 20], volume: 0 }); S.vibS = sim.audio?.loop?.('vibrator', { pos: [38, D, 22], volume: 0 }); },
    exit() { for (const k of ['pumpS', 'pourS', 'vibS']) { S[k]?.stop?.(); S[k] = null; } people(false); slab.mesh.visible = whip.mesh.visible = false; S.practice = false; rig.feeding = -1; api.setStage('tuesday'); },
    drive, telemetry: () => [{ label: 'Deepest heap', value: round((slab?.peak || 0) * 1000), unit: 'mm', bar: (slab?.peak || 0) / .7, warn: slab?.peak > RULES.heap ? 'stop' : slab?.peak > .48 ? 'warn' : false }, { label: 'Oldest open edge', value: round(max(...(slab?.edge || [0]))), unit: 'min', bar: max(...(slab?.edge || [0])) / RULES.joint, warn: max(...(slab?.edge || [0])) > RULES.warn ? 'stop' : max(...(slab?.edge || [0])) > 45 ? 'warn' : false }, { label: 'Hose to crew', value: (S.gap || 0).toFixed(1), unit: 'm', warn: S.gap < 1.6 || S.gap > 8 ? 'warn' : false }, { label: S.hold > 0 ? 'Next truck in' : 'Truck ' + S.truck, value: S.hold > 0 ? round(S.hold * SPEED / 60) : max(0, S.left).toFixed(1), unit: S.hold > 0 ? 'min' : 'm³' }],
    coach() {
      if (!slab || S.fail) return null; const e = max(...slab.edge); if (S.hold > 0) return `No truck for ${round(S.hold * SPEED / 60)} minutes. Send the vibrators along the open edge.`; if (!S.on) return S.ready > 0 ? 'Clear. Start the pump.' : 'Press Stand clear, then start the pump. Every time.'; if (slab.peak > .5) return 'Heap getting high. Keep the hose moving.'; if (e > 55) return `Fresh concrete against the ${round(e)} minute old edge.`; if (S.gap > 8) return 'The vibrators are far behind. Slow down or send them closer.'; if (S.time < 25) return 'Slow, steady passes from side to side, about 300 mm deep.'; const b = [0, 1, 2].find((i) => !slab.done[i]); return b == null ? null : `Bay ${b + 4}: ${round(slab.k[b] / slab.free[b] * 100)} percent placed and vibrated.`;
    },
    leave: () => (S.on ? 'The pump is still running and nobody would be holding the remote.' : null),
    inspection: [
      { id: 'grate', item: 'Hopper grate', check: 'The grate over the agitator is down and locked', ok: 'Down, latched, and the agitator stops when you lift it.', bad: 'The grate is tied up with wire so the concrete runs faster. The agitator takes an arm off without slowing down.', critical: true },
      { id: 'pads', item: 'Outrigger pads', check: 'All four legs fully out, on timber, clear of trenches and the edge of the excavation', ok: 'Four legs, four mats, level to one degree.', bad: 'Rear left leg stands on the backfilled storm trench without a mat. That leg carries 25 tonnes when the boom swings over it.', critical: true },
      { id: 'pipe', item: 'Delivery pipe and clamps', check: 'Pipe wall gauged this month, every clamp pinned', ok: 'Gauged on 1 October, 5 mm left at the elbows. Pins in all clamps.', bad: 'A clamp on the second elbow has no safety pin. At 80 bar it opens and the pipe swings.', critical: true },
      { id: 'hose', item: 'End hose', check: 'Four metres of rubber, no metal fitting on the free end, safety strap on', ok: 'Plain rubber end, strap tight.', bad: 'Someone has left a steel coupling on the end of the hose. When the hose whips, that is a club.', critical: true },
      { id: 'remote', item: 'Remote and stop button', check: 'Stop button kills the pump and the boom', ok: 'Both dead in a second.', bad: 'The stop button only stops the boom. The pump keeps going.', critical: true }],
    tasks: [{
      id: 'place-pour14', title: 'Pour 14, bays 4 to 6', par: 300, camera: 'deck', brief: 'Thursday, 08:20. Walt\'s bucket filled bays 1 and 2 where the boom cannot reach, and bay 3 is in. Place 113 cubic metres in bays 4, 5 and 6: about 300 mm deep, never a heap over 600. Keep the vibrators two to seven metres behind the hose, and never let an open edge get older than 90 minutes.',
      tips: ['Stand clear, then pump on. Do it again after every stop, because air in the line makes the hose jump.', 'Start against bay 3. That edge is already 20 minutes old.', 'Sweep from side to side and work back toward the pump, so the open edge stays short.', 'Yellow on the plan is not vibrated yet. Leave the right stick alone and the crew finds its own work, slowly.'],
      start() { reset(); S.practice = false; say('Fresh against bay 3 first. Stand clear, then start.', { seconds: 6 }); }, stop() { S.practice = true; S.on = false; S.need = true; },
      check() {
        if (S.fail) return { done: true, fail: S.fail, progress: total(), text: 'Pour stopped' }; const t = total(), done = slab.done[0] && slab.done[1] && slab.done[2]; if (!done) return { progress: t, text: `${hhmm()}  ·  ${round(S.used)} of 113 m³` };
        const waste = max(0, S.used - 113), pct = waste / 113 * 100; S.on = false; return { done: true, progress: 1, text: 'Pour 14 is in', score: clamp(100 - max(0, pct - 6) * 1.5, 55, 100), tip: S.joints ? 'A cold joint is a line where two days of concrete meet inside one pour. Shorter open edges beat faster pumping.' : 'Next comes the wait. The finishers cannot start before the bleed water has gone.',
          notes: [{ good: !S.joints, text: S.joints ? `${S.joints} cold joint${S.joints > 1 ? 's' : ''}. The engineer will ask for them to be roughened.` : 'No cold joint. Every open edge got fresh concrete in time.' }, { good: pct <= 8, text: `${round(S.used)} m³ pumped for 113 m³ of slab${pct > 8 ? '. The extra was shovelled off and washed out.' : '.'}` }, { good: S.spill < .1, text: S.spill < .1 ? 'Nothing over the edge.' : `${S.spill.toFixed(1)} m³ went where it should not.` }, { good: true, text: `Finished at ${hhmm()}, ${S.truck} trucks.` }] };
      } }],
  };
  const follow = (c) => { if (S.cut || c.position.distanceToSquared(eye) > 400) { c.position.copy(eye); S.look = (S.look || new V3()).copy(aim); S.cut = false; } else { c.position.lerp(eye, .07); S.look.lerp(aim, .1); } c.lookAt(S.look); };
  return { machine, fixed, update, S, get slab() { return slab; } };
}
