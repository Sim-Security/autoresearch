// Builds drawable geometry for one model element: a shaded body plus ink edge lines. Used by the app viewport and the on-site overlay.
import * as THREE from '../../vendor/three.js';
import { solids, points, boxOf } from './bim_clash.js';
import { FLOOR, CEILING } from './bim_l4_model.js';
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
class Builder {
  constructor() { this.pos = []; this.nor = []; this.idx = []; this.line = []; }
  box(c, u, h, o = {}) {
    const at = (i, j, k) => [0, 1, 2].map((a) => c[a] + u[0][a] * h[0] * i + u[1][a] * h[1] * j + u[2][a] * h[2] * k);
    if (!o.linesOnly) for (let n = 0; n < 3; n++) for (const s of [1, -1]) { const p = (n + 1) % 3, q = (n + 2) % 3, base = this.pos.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const e = [0, 0, 0]; e[n] = s; e[p] = a; e[q] = b; this.pos.push(...at(e[0], e[1], e[2])); this.nor.push(u[n][0] * s, u[n][1] * s, u[n][2] * s); } this.idx.push(...(s > 0 ? [base, base + 1, base + 2, base, base + 2, base + 3] : [base, base + 2, base + 1, base, base + 3, base + 2])); }
    if (!o.noLines) for (const [a, b] of [[[-1, -1], 0], [[1, -1], 0], [[1, 1], 0], [[-1, 1], 0]]) { void b; this.line.push(...at(-1, a[0], a[1]), ...at(1, a[0], a[1]), ...at(a[0], -1, a[1]), ...at(a[0], 1, a[1]), ...at(a[0], a[1], -1), ...at(a[0], a[1], 1)); }
  }
  aabb(x0, y0, z0, x1, y1, z1, o) { this.box([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], I3, [Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2], o); }
  frame(a, b) { const z = V(b).sub(V(a)).normalize(); const up = Math.abs(z.y) > .95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0); const x = up.cross(z).normalize(), y = z.clone().cross(x); return { x, y, z }; }
  cyl(a, b, r, seg = 14, o = {}) {
    const { x, y } = this.frame(a, b), base = this.pos.length / 3; const n = seg;
    for (const p of [a, b]) for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), d = [x.x * c + y.x * s, x.y * c + y.y * s, x.z * c + y.z * s]; this.pos.push(p[0] + d[0] * r, p[1] + d[1] * r, p[2] + d[2] * r); this.nor.push(...d); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.idx.push(base + i, base + j, base + n + i, base + j, base + n + j, base + n + i); }
    if (o.caps !== false) for (const [e, p, s] of [[0, a, -1], [1, b, 1]]) { const z = V(b).sub(V(a)).normalize().multiplyScalar(s), k = this.pos.length / 3; this.pos.push(...p); this.nor.push(z.x, z.y, z.z); for (let i = 0; i < n; i++) { const q = (base + e * n + i) * 3; this.pos.push(this.pos[q], this.pos[q + 1], this.pos[q + 2]); this.nor.push(z.x, z.y, z.z); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.idx.push(k, s > 0 ? k + 1 + i : k + 1 + j, s > 0 ? k + 1 + j : k + 1 + i); } }
    if (o.rings !== false) for (const p of [a, b]) this.ring(p, x, y, r, n);
  }
  ring(p, x, y, r, n) { for (let i = 0; i < n; i++) for (const k of [i, i + 1]) { const t = k / n * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; this.line.push(p[0] + x.x * c + y.x * s, p[1] + x.y * c + y.y * s, p[2] + x.z * c + y.z * s); } }
  ball(p, r) { const g = new THREE.SphereGeometry(r, 12, 8), base = this.pos.length / 3; const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { this.pos.push(P.getX(i) + p[0], P.getY(i) + p[1], P.getZ(i) + p[2]); this.nor.push(N.getX(i), N.getY(i), N.getZ(i)); } for (let i = 0; i < g.index.count; i++) this.idx.push(base + g.index.getX(i)); g.dispose(); }
  out() {
    const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); body.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); body.setIndex(this.idx); body.computeBoundingSphere();
    const edges = new THREE.BufferGeometry(); edges.setAttribute('position', new THREE.Float32BufferAttribute(this.line, 3)); return { body, edges };
  }
}
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function pipeRun(m, p, r, o = {}) {
  for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], L = dist(a, b); if (L < .004) continue; m.cyl(a, b, r, o.seg || (r > .07 ? 18 : 12), { rings: i === 1 || i === p.length - 1, caps: i === 1 || i === p.length - 1 }); if (i < p.length - 1) m.ball(b, r * 1.02);
    if (o.couple && L > o.couple) { const n = Math.floor(L / o.couple); for (let k = 1; k <= n; k++) { const t = k / (n + 1), w = .035 / L; m.cyl(lerp(a, b, t - w), lerp(a, b, t + w), r * (o.fat || 1.16), 14); } } }
}
// {body, edges}: THREE.BufferGeometry in world coordinates
export function elementGeometry(model, edits, el) {
  const m = new Builder(); const S = solids(model, edits, el);
  if (el.kind === 'duct') {
    for (const s of S) m.box(s.c, s.u, s.h); // finished size, wrap included; tape seams or flanges every 1.5 m
    const p = points(model, edits, el); for (let i = 1; i < p.length; i++) { const L = dist(p[i - 1], p[i]), n = Math.floor(L / 1.5), s = S[i - 1]; if (!s) continue; for (let k = 1; k < n; k++) { const c = lerp(p[i - 1], p[i], k / n); m.box(c, s.u, [s.h[0] + (el.ins ? .001 : .02), s.h[1] + (el.ins ? .001 : .02), el.ins ? .0005 : .015], { linesOnly: !!el.ins, noLines: false }); } }
  } else if (el.kind === 'pipe') {
    const p = points(model, edits, el), r = el.d / 2 + (el.ins || 0); pipeRun(m, p, r, { couple: el.round ? 1.2 : el.id === 'FP-1' ? 3 : el.id === 'SAN-1' ? 3 : 0, fat: el.round ? 1.05 : 1.14 });
    if (el.head) { const e = p[p.length - 1]; m.cyl([e[0], e[1] - .02, e[2]], [e[0], e[1] - .008, e[2]], .042, 16); m.cyl([e[0], e[1] + .02, e[2]], [e[0], e[1] + .05, e[2]], .024, 10); }
  } else if (el.kind === 'tray') {
    const p = points(model, edits, el); for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], { x, y, z } = m.frame(a, b), L = dist(a, b), u = [[x.x, x.y, x.z], [y.x, y.y, y.z], [z.x, z.y, z.z]]; for (const s of [-1, 1]) { const c = lerp(a, b, .5).map((v, k) => v + u[0][k] * s * (el.w / 2 - .01)); m.box(c, u, [.01, el.h / 2, L / 2]); } const n = Math.round(L / .3); for (let k = 0; k <= n; k++) { const c = lerp(a, b, k / n).map((v, j) => v - u[1][j] * (el.h / 2 - .02)); m.box(c, u, [el.w / 2 - .02, .008, .013]); } }
  } else if (el.kind === 'conduit') {
    const p = points(model, edits, el), r = el.h / 2 - .001, gap = (el.w - el.h) / (el.n - 1); for (let i = 1; i < p.length; i++) { const { x } = m.frame(p[i - 1], p[i]); for (let k = 0; k < el.n; k++) { const o = -el.w / 2 + el.h / 2 + gap * k, off = (q) => [q[0] + x.x * o, q[1] + x.y * o, q[2] + x.z * o]; pipeRun(m, [off(p[i - 1]), off(p[i])], r, { couple: 3, fat: 1.12 }); } }
  } else if (el.box) {
    const b = boxOf(model, edits, el), [x, y, z, sx, sy, sz] = b, X0 = x - sx / 2, X1 = x + sx / 2, Y0 = y - sy / 2, Y1 = y + sy / 2, Z0 = z - sz / 2, Z1 = z + sz / 2;
    if (el.kind === 'ceiling') { const y0 = CEILING, mod = sx > 20 ? 1.2 : .6; for (let i = X0; i <= X1 + .01; i += .6) m.line.push(i, y0, Z0, i, y0, Z1); for (let k = Z0; k <= Z1 + .01; k += mod === 1.2 ? sz / 4 : .6) m.line.push(X0, y0, k, X1, y0, k); m.aabb(X0, y0, Z0, X1, y0 + .015, Z1, { noLines: true }); }
    else if (el.kind === 'light') { m.aabb(X0, Y0, Z0, X1, Y1, Z1); m.line.push(X0, Y1, Z0, X1, Y1, Z1, X0, Y1, Z1, X1, Y1, Z0); }
    else if (el.kind === 'diffuser') { m.aabb(X0, Y0, Z0, X1, Y0 + .03, Z1); m.cyl([x, Y0 + .03, z], [x, Y1, z], .11, 14); if (el.flex) { const lp = model.byId.get(el.connects[0]), c = points(model, edits, lp), f = el.flex.map((q) => q.slice()); f[0][0] = c[0][0]; f[0][1] = c[0][1] - .1; pipeRun(m, f, .095, { couple: .18, fat: 1.08 }); } }
    else if (el.kind === 'vav') { const hand = edits[el.id]?.hand || el.hand, s = hand === 'E' ? 1 : -1; m.aabb(X0, Y0, Z0, X1, Y1, Z1); const cx = s > 0 ? X1 : X0; m.aabb(cx, Y0 + .05, z - .22, cx + s * .11, Y1 - .05, z + .22); m.cyl([x, y, Z1], [x, y, Z1 + .12], .125, 16); m.aabb(X0 + .08, Y0 + .04, Z0 - .12, X1 - .08, Y1 - .04, Z0); }
    else if (el.kind === 'valve') { m.cyl([x - .03, y, z], [x + .03, y, z], .085, 18); m.cyl([x, y, z], [x, Y0 + .012, z], .012, 8); m.aabb(x - .02, Y0, z - .012, x + .22, Y0 + .012, z + .012); }
    else if (el.kind === 'panel') { m.aabb(X0, Y0, Z0, X1, Y1, Z1); m.aabb(X0 + .03, Y0 + .04, Z0 - .008, X1 - .03, Y1 - .04, Z0); m.aabb(X0 + .05, y - .06, Z0 - .025, X0 + .08, y + .06, Z0 - .008); }
    else m.aabb(X0, Y0, Z0, X1, Y1, Z1);
  }
  return m.out();
}
// Same thing for a plain list of solids (access zones, overlap volumes)
export function solidsGeometry(list) { const m = new Builder(); for (const s of list) if (s.t === 'b') m.box(s.c, s.u, s.h); else m.cyl(s.a, s.b, s.r); return m.out(); }
export const floorY = FLOOR;
