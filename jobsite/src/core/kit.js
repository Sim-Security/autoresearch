// Geometry kit. Zones describe the world with these calls; everything is merged into a handful of draw calls per zone.
// CONVENTION: for upright things x,z = centre and y = BOTTOM. Rotations in radians. UVs are generated in metres.
import * as THREE from '../../vendor/three.js';
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _c = new THREE.Color(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();
const ONE = [255, 255, 255], LAP = .002; // metres by which neighbouring pieces of one wall or slab overlap
const _l = new Float64Array(3), _h = new Float64Array(3), _d = new Float64Array(3);
const colorCache = new Map(); function forget() { this.array = null; }
export function lin(color) { if (color == null) return ONE; if (Array.isArray(color)) return color; let c = colorCache.get(color); if (!c) { _c.set(color); c = [Math.round(_c.r * 255), Math.round(_c.g * 255), Math.round(_c.b * 255)]; colorCache.set(color, c); } return c; }
const raw = (a, n) => a && a.itemSize === n && !a.isInterleavedBufferAttribute && !a.normalized && a.array instanceof Float32Array;
class Buf {
  constructor() { this.cap = 1024; this.icap = 1536; this.v = 0; this.i = 0; this.pos = new Float32Array(this.cap * 3); this.nor = new Int8Array(this.cap * 4); this.uv = new Float32Array(this.cap * 2); this.col = new Uint8ClampedArray(this.cap * 4); this.idx = new Uint32Array(this.icap); }
  room(v, i) {
    if (this.v + v > this.cap) { while (this.v + v > this.cap) this.cap *= 2; for (const [k, n] of [['pos', 3], ['nor', 4], ['uv', 2], ['col', 4]]) { const a = new this[k].constructor(this.cap * n); a.set(this[k]); this[k] = a; } }
    if (this.i + i > this.icap) { while (this.i + i > this.icap) this.icap *= 2; const a = new Uint32Array(this.icap); a.set(this.idx); this.idx = a; }
  }
  // Every print of a sign mesh as [x, y, z, half its diagonal, texels per metre], so that signs.js knows how near and how sharp it really is
  spots(size) {
    const n = Math.floor(this.v / 4), a = new Float32Array(n * 5), P = this.pos, U = this.uv;
    for (let i = 0; i < n; i++) { const p = i * 12, u = i * 8, w = Math.hypot(P[p + 3] - P[p], P[p + 4] - P[p + 1], P[p + 5] - P[p + 2]), d = Math.hypot(P[p + 6] - P[p], P[p + 7] - P[p + 1], P[p + 8] - P[p + 2]), t = Math.hypot(U[u + 2] - U[u], U[u + 3] - U[u + 1]) * size / w; for (let c = 0; c < 3; c++) a[i * 5 + c] = (P[p + c] + P[p + 6 + c]) / 2; a[i * 5 + 3] = d / 2; a[i * 5 + 4] = t > 15 && t < 1200 ? t : 150; }
    return a;
  }
  geometry(keep) {
    const g = new THREE.BufferGeometry(), n = this.v;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor.slice(0, n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(this.uv.slice(0, n * 2), 2)); g.setAttribute('color', new THREE.BufferAttribute(this.col.slice(0, n * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? this.idx.slice(0, this.i) : new Uint16Array(this.idx.subarray(0, this.i)), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); if (!keep) { for (const k in g.attributes) g.attributes[k].onUpload(forget); g.index.onUpload(forget); } return g;
  }
}
// 6 faces: normal axis, sign, u axis, v axis
const FACES = [[0, 1, 2, 1, -1], [0, -1, 2, 1, 1], [1, 1, 0, 2, 1], [1, -1, 0, 2, -1], [2, 1, 0, 1, 1], [2, -1, 0, 1, -1]];
export class Kit {
  // opts: {sim, zone, chunk:[metresX, metresZ], solid:boolean default}. Vertex arrays are dropped after upload: set kit.keep = true before finish()/group() to change vertices later
  constructor(sim, opts = {}) { this.sim = sim; this.zone = opts.zone || null; this.chunk = opts.chunk || [40, 40]; this.bufs = new Map(); this.stack = []; this.M = new THREE.Matrix4(); this.identity = true; this.colliders = []; this.inst = new Map(); this.tris = 0; this.noPhysics = !!opts.noPhysics; this.rand = opts.rand; this.bucket = 'detail'; }
  // ---- transform stack -----------------------------------------------------
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { this.stack.push(this.M.clone()); _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(1, 1, 1)); this.M.multiply(_m); this.identity = false; return this; }
  pop() { this.M.copy(this.stack.pop()); this.identity = this.stack.length === 0; return this; }
  at(x, y, z, ry, fn) { this.push(x, y, z, ry || 0); fn(this); this.pop(); return this; }
  world(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.M); }   // local -> world point
  _buf(mat, wx, wz, cast, shell) { const cx = Math.floor(wx / this.chunk[0]), cz = Math.floor(wz / this.chunk[1]); const key = `${shell ? 'shell' : this.bucket}|${mat}|${cx}|${cz}|${cast ? 1 : 0}`; let b = this.bufs.get(key); if (!b) { b = new Buf(); b.mat = mat; b.cast = cast; b.shell = !!shell || this.bucket === 'shell'; this.bufs.set(key, b); } return b; }
  _tile(mat) { if (mat.startsWith?.('signs')) return 1; return typeof mat === 'string' ? (this.sim.mats.get(mat).userData.tile || 1) : 1; }
  _collide(halfs, center, q, o, type = 'box') {
    if (this.noPhysics) { this.colliders.push({ type, halfs, center: center.clone(), q: q.clone() }); return; }
    const info = { zone: this.zone, tag: o.tag, surface: o.surface || o._mat, ...(o.info || {}) };
    const c = type === 'cyl' ? this.sim.physics.cylinder(center.x, center.y, center.z, halfs[0], halfs[1], q, info) : this.sim.physics.box(center.x, center.y, center.z, halfs[0], halfs[1], halfs[2], q, info); this.colliders.push(c); return c;
  }
  // ---- primitives ----------------------------------------------------------
  // o: {ry,rx,rz,color,solid,cast,shell,uv,shade:[bottom,top],skip:'+x-x+y-y+z-z',tag,surface}
  box(mat, x, y, z, sx, sy, sz, o = {}) {
    _m.compose(_p.set(x, y + sy / 2, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), _s.set(1, 1, 1)); if (!this.identity) _m.premultiply(this.M);
    this._box(mat, _m, sx, sy, sz, o);
    if (o.solid) { const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); _m.decompose(p, q, s); o._mat = mat; this._collide([sx / 2, sy / 2, sz / 2], p, q, o); }
    return this;
  }
  boxMM(mat, x0, y0, z0, x1, y1, z1, o) { return this.box(mat, (x0 + x1) / 2, Math.min(y0, y1), (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), o); }
  _box(mat, m, sx, sy, sz, o) {
    const e = m.elements, cast = o.cast ?? Math.max(sx, sy, sz) > .3, b = this._buf(mat, e[12], e[14], cast, o.shell), t = this._tile(mat) / (o.uv || 1), c = lin(o.color), sh = o.shade; b.room(24, 36);
    const h = _h, S = _d; h[0] = sx / 2; h[1] = sy / 2; h[2] = sz / 2; S[0] = sx; S[1] = sy; S[2] = sz; let v = b.v, i = b.i; const { pos, nor, uv, col, idx } = b; const ox = ((e[12] * 7.3 + e[14] * 3.1) % 1), oy = ((e[13] * 5.7 + e[12] * 1.9) % 1);
    const ou = o.uv0 ? 0 : (S[0] + S[2] > 2 ? 0 : ox);
    for (let f = 0; f < 6; f++) {
      const [na, ns, ua, va, us] = FACES[f], turn = mat === 'lumber' && S[va] > S[ua]; /* wood grain runs along the piece */ if (o.skip && o.skip.includes((ns > 0 ? '+' : '-') + 'xyz'[na])) continue;
      const nx = e[na * 4] * ns * 127, ny = e[na * 4 + 1] * ns * 127, nz = e[na * 4 + 2] * ns * 127;
      for (let k = 0; k < 4; k++) {
        const a = (k === 0 || k === 3 ? -1 : 1), d = (k < 2 ? -1 : 1); _l[na] = ns * h[na]; _l[ua] = a * us * h[ua]; _l[va] = (na === 1 ? -d : d) * h[va]; const l0 = _l[0], l1 = _l[1], l2 = _l[2];
        const vi = v + k, p3 = vi * 3; pos[p3] = e[0] * l0 + e[4] * l1 + e[8] * l2 + e[12]; pos[p3 + 1] = e[1] * l0 + e[5] * l1 + e[9] * l2 + e[13]; pos[p3 + 2] = e[2] * l0 + e[6] * l1 + e[10] * l2 + e[14];
        nor[vi * 4] = nx; nor[vi * 4 + 1] = ny; nor[vi * 4 + 2] = nz; const uu = (a * .5 + .5) * S[ua] / t, vv = (d * .5 + .5) * S[va] / t; uv[vi * 2] = (turn ? vv : uu) + ou; uv[vi * 2 + 1] = (turn ? uu : vv) + (S[1] > 1 ? 0 : oy);
        const g = sh ? (l1 < 0 ? sh[0] : sh[1]) : 1; col[vi * 4] = c[0] * g; col[vi * 4 + 1] = c[1] * g; col[vi * 4 + 2] = c[2] * g; col[vi * 4 + 3] = 255;
      }
      idx[i++] = v; idx[i++] = v + 1; idx[i++] = v + 2; idx[i++] = v; idx[i++] = v + 2; idx[i++] = v + 3; v += 4;
    }
    this.tris += (i - b.i) / 3; b.v = v; b.i = i;
  }
  // Any indexed/non-indexed BufferGeometry, transformed. o: {ry,rx,rz,scale,color,cast,shell,uvScale (metres per uv unit)}
  geo(mat, geometry, x = 0, y = 0, z = 0, o = {}) {
    const sc = o.scale ?? 1; _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), Array.isArray(sc) ? _s.set(...sc) : _s.set(sc, sc, sc)); if (!this.identity) _m.premultiply(this.M); return this._geo(mat, geometry, _m, o);
  }
  _geo(mat, geometry, m, o = {}) {
    const P = geometry.attributes.position, N = geometry.attributes.normal, U = geometry.attributes.uv, C = geometry.attributes.color, I = geometry.index, n = P.count, ni = I ? I.count : n;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere(); const e = m.elements; const cast = o.cast ?? geometry.boundingSphere.radius > .2; const b = this._buf(mat, e[12], e[14], cast, o.shell); b.room(n, ni); _nm.getNormalMatrix(m); const c = lin(o.color), tl = this._tile(mat), us = (o.uvU ?? o.uvScale ?? 1) / tl, vs = (o.uvV ?? o.uvScale ?? 1) / tl; const { pos, nor, uv, col, idx } = b, v0 = b.v; const flip = m.determinant() < 0;
    if (raw(P, 3) && raw(N, 3) && raw(U, 2) && !C) { // the usual case, straight from array to array
      const p = P.array, q = N.array, w = U.array, f = _nm.elements, r = c[0], g = c[1], bl = c[2], su = o.rawUV ? 1 : us, sv = o.rawUV ? 1 : vs;
      for (let k = 0; k < n; k++) {
        const a = k * 3, d = (v0 + k) * 3, h = (v0 + k) * 4, t = (v0 + k) * 2, x = p[a], y = p[a + 1], z = p[a + 2]; pos[d] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[d + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[d + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        const i = q[a], j = q[a + 1], l = q[a + 2], nx = f[0] * i + f[3] * j + f[6] * l, ny = f[1] * i + f[4] * j + f[7] * l, nz = f[2] * i + f[5] * j + f[8] * l, m = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nor[h] = nx * m; nor[h + 1] = ny * m; nor[h + 2] = nz * m;
        uv[t] = w[k * 2] * su; uv[t + 1] = w[k * 2 + 1] * sv; col[h] = r; col[h + 1] = g; col[h + 2] = bl; col[h + 3] = 255;
      }
    } else for (let k = 0; k < n; k++) {
      const v = v0 + k; _p.fromBufferAttribute(P, k).applyMatrix4(m); pos[v * 3] = _p.x; pos[v * 3 + 1] = _p.y; pos[v * 3 + 2] = _p.z; if (N) { _n.fromBufferAttribute(N, k).applyMatrix3(_nm).normalize(); nor[v * 4] = _n.x * 127; nor[v * 4 + 1] = _n.y * 127; nor[v * 4 + 2] = _n.z * 127; }
      if (o.rawUV && U) { uv[v * 2] = U.getX(k); uv[v * 2 + 1] = U.getY(k); } else if (U) { uv[v * 2] = U.getX(k) * us; uv[v * 2 + 1] = U.getY(k) * vs; }
      const r = C ? C.getX(k) : 1, g = C ? C.getY(k) : 1, bl = C ? C.getZ(k) : 1; col[v * 4] = c[0] * r; col[v * 4 + 1] = c[1] * g; col[v * 4 + 2] = c[2] * bl; col[v * 4 + 3] = 255;
    }
    let i = b.i; if (I) for (let k = 0; k < ni; k += 3) { idx[i++] = v0 + I.getX(k); idx[i++] = v0 + I.getX(k + (flip ? 2 : 1)); idx[i++] = v0 + I.getX(k + (flip ? 1 : 2)); } else for (let k = 0; k < ni; k += 3) { idx[i++] = v0 + k; idx[i++] = v0 + k + (flip ? 2 : 1); idx[i++] = v0 + k + (flip ? 1 : 2); }
    b.v += n; b.i = i; this.tris += ni / 3; return this;
  }
  _cached(key, make) { const c = (Kit.cache ||= new Map()); let g = c.get(key); if (!g) { g = make(); c.set(key, g); } return g; }
  // Vertical cylinder, y = bottom. o: {r2 (top radius), seg, open, solid, ...}
  cyl(mat, x, y, z, r, h, o = {}) {
    const seg = o.seg || (r > .3 ? 20 : r > .08 ? 12 : 8), r2 = o.r2 ?? r; const g = this._cached(`c${r.toFixed(4)}|${r2.toFixed(4)}|${h.toFixed(3)}|${seg}|${o.open ? 1 : 0}`, () => { const g = new THREE.CylinderGeometry(r2, r, h, seg, 1, !!o.open); const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * Math.PI * 2 * r, U.getY(i) * h); g.translate(0, h / 2, 0); return g; });
    this.geo(mat, g, x, y, z, o); if (o.solid) { _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), _s.set(1, 1, 1)); if (!this.identity) _m.premultiply(this.M); const p = new THREE.Vector3(0, h / 2, 0).applyMatrix4(_m), q = new THREE.Quaternion().setFromRotationMatrix(_m); o._mat = mat; this._collide([Math.max(r, r2), h / 2], p, q, o, 'cyl'); } return this;
  }
  // Straight round member between two points: pipe, rebar, conduit, rod, handrail
  pipe(mat, a, b, r, o = {}) {
    const A = _p.set(...a).clone(), d = new THREE.Vector3(...b).sub(A), L = d.length(); if (L < 1e-4) return this; const seg = o.seg || (r > .15 ? 16 : r > .04 ? 10 : r > .012 ? 6 : 4); const g = this._cached(`p${seg}${o.caps ? 1 : 0}`, () => { const g = new THREE.CylinderGeometry(1, 1, 1, seg, 1, !o.caps); g.translate(0, .5, 0); return g; });
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(L)); const m = _m2.compose(A, q, new THREE.Vector3(r, L, r)); if (!this.identity) m.premultiply(this.M);
    this._geo(mat, g, m, { ...o, cast: o.cast ?? r > .05, uvU: 2 * Math.PI * r, uvV: L });
    if (o.solid) { const c = new THREE.Vector3(...a).lerp(new THREE.Vector3(...b), .5).applyMatrix4(this.M); const qw = new THREE.Quaternion().setFromRotationMatrix(this.M).multiply(q); o._mat = mat; this._collide([r, L / 2], c, qw, o, 'cyl'); } return this;
  }
  // Poly-line pipe with elbows: pts [[x,y,z],...]
  tube(mat, pts, r, o = {}) {
    const bend = o.bend ?? r * 2.2, P = pts.map((p) => new THREE.Vector3(...p)); const path = [P[0]];
    for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1], b = P[i], c = P[i + 1]; const d1 = a.clone().sub(b), d2 = c.clone().sub(b); const k = Math.min(bend, d1.length() * .48, d2.length() * .48); d1.setLength(k).add(b); d2.setLength(k).add(b); const n = o.arc || (r > .03 ? 5 : 3); for (let j = 0; j <= n; j++) { const t = j / n; path.push(new THREE.Vector3().addScaledVector(d1, (1 - t) * (1 - t)).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(d2, t * t)); } } path.push(P[P.length - 1]);
    const seg = o.seg || (r > .15 ? 14 : r > .04 ? 9 : 6); const n = path.length, pos = [], nor = [], uvs = [], idx = []; const T = path.map((p, i) => path[Math.min(i + 1, n - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize()); let N = new THREE.Vector3(0, 1, 0); if (Math.abs(T[0].y) > .9) N.set(1, 0, 0); N.cross(T[0]).normalize(); let L = 0;
    for (let i = 0; i < n; i++) { if (i) { L += path[i].distanceTo(path[i - 1]); const ax = T[i - 1].clone().cross(T[i]); const s = ax.length(); if (s > 1e-5) N.applyAxisAngle(ax.divideScalar(s), Math.asin(Math.min(1, s))); N.addScaledVector(T[i], -N.dot(T[i])).normalize(); } const B = T[i].clone().cross(N); for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); const x = N.x * c + B.x * s, y = N.y * c + B.y * s, z = N.z * c + B.z * s; pos.push(path[i].x + x * r, path[i].y + y * r, path[i].z + z * r); nor.push(x, y, z); uvs.push(j / seg * r * 6.283, L); if (i && j) { const a0 = (i - 1) * (seg + 1) + j - 1, b0 = a0 + 1, c0 = i * (seg + 1) + j - 1, d0 = c0 + 1; idx.push(a0, b0, c0, b0, d0, c0); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); return this.geo(mat, g, 0, 0, 0, { cast: r > .05, ...o });
  }
  // Box-section member between two points (duct, tray, beam, stud, plank). w = horizontal width, h = depth. a,b = centreline.
  bar(mat, a, b, w, h, o = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); if (L < 1e-4) return this; const z = d.divideScalar(L); const up = Math.abs(z.y) > .98 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0); const x = up.clone().cross(z).normalize(); const y = z.clone().cross(x); const m = new THREE.Matrix4().makeBasis(x, y, z); if (o.roll) m.multiply(_m.makeRotationZ(o.roll)); const c = A.add(B).multiplyScalar(.5); m.setPosition(c); if (!this.identity) m.premultiply(this.M);
    this._box(mat, m, w, h, L, { ...o, uv0: 1 }); if (o.solid) { const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); o._mat = mat; this._collide([w / 2, h / 2, L / 2], p, q, o); } return this;
  }
  // I/W section between two points, w = flange width, d = depth
  ibeam(mat, a, b, w, d, o = {}) { const tf = o.tf || d * .05 + .006, tw = o.tw || w * .05 + .005; const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), z = B.clone().sub(A).normalize(); const up = Math.abs(z.y) > .98 ? (o.ref ? new THREE.Vector3(...o.ref) : new THREE.Vector3(0, 0, 1)) : new THREE.Vector3(0, 1, 0); const x = up.clone().cross(z).normalize(), y = z.clone().cross(x).multiplyScalar(d / 2 - tf / 2); const off = (v, s) => [v.x + y.x * s, v.y + y.y * s, v.z + y.z * s]; this.bar(mat, off(A, 1), off(B, 1), w, tf, { ...o, solid: false }); this.bar(mat, off(A, -1), off(B, -1), w, tf, { ...o, solid: false }); this.bar(mat, a, b, tw, d - tf * 2, { ...o, solid: false }); if (o.solid) { const L = A.distanceTo(B); const m = new THREE.Matrix4().makeBasis(x, y.clone().normalize(), z); m.setPosition(A.clone().add(B).multiplyScalar(.5)); m.premultiply(this.M); const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); o._mat = mat; this._collide([w / 2, d / 2, L / 2], p, q, o); } return this; }
  sphere(mat, x, y, z, r, o = {}) { const seg = o.seg || (r > .3 ? 18 : 10); return this.geo(mat, this._cached('s' + seg, () => new THREE.SphereGeometry(1, seg, Math.max(6, seg >> 1))), x, y, z, { ...o, scale: o.scale ? o.scale.map((s) => s * r) : r }); }
  // Free quad, corners counter-clockwise seen from the front
  quad(mat, p0, p1, p2, p3, o = {}) { const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1), d = new THREE.Vector3(...p3); const u = b.clone().sub(a), w = d.clone().sub(a), n = u.clone().cross(w).normalize(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...p0, ...p1, ...p2, ...p3], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => [n.x, n.y, n.z]), 3)); const U = o.uvRect || [0, 0, u.length(), w.length()]; g.setAttribute('uv', new THREE.Float32BufferAttribute([U[0], U[1], U[2], U[1], U[2], U[3], U[0], U[3]], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return this.geo(mat, g, 0, 0, 0, o.uvRect ? { ...o, rawUV: true } : o); }
  // Extruded polygon. pts [[x,z],...] in plan, from y0 to y1; holes = [[[x,z],...],...]
  prism(mat, pts, y0, y1, o = {}) { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))); for (const h of o.holes || []) s.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z)))); const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return this.geo(mat, g, 0, y0, 0, o); }
  // ---- building helpers ----------------------------------------------------
  // Slab with rectangular holes. rect [x0,z0,x1,z1], yTop = walking surface, t thickness. Solid by default.
  slab(mat, rect, yTop, t, holes = [], o = {}) {
    const xs = [...new Set([rect[0], rect[2], ...holes.flatMap((h) => [h[0], h[2]])])].filter((x) => x >= rect[0] && x <= rect[2]).sort((a, b) => a - b), zs = [...new Set([rect[1], rect[3], ...holes.flatMap((h) => [h[1], h[3]])])].filter((z) => z >= rect[1] && z <= rect[3]).sort((a, b) => a - b);
    const inHole = (x, z) => holes.some((h) => x > h[0] && x < h[2] && z > h[1] && z < h[3]); const done = new Set();
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { if (done.has(i + ',' + j) || inHole((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) continue; let i2 = i; while (i2 + 1 < xs.length - 1 && !done.has((i2 + 1) + ',' + j) && !inHole((xs[i2 + 1] + xs[i2 + 2]) / 2, (zs[j] + zs[j + 1]) / 2)) i2++; let j2 = j; for (;;) { if (j2 + 1 >= zs.length - 1) break; let ok = true; for (let a = i; a <= i2; a++) if (done.has(a + ',' + (j2 + 1)) || inHole((xs[a] + xs[a + 1]) / 2, (zs[j2 + 1] + zs[j2 + 2]) / 2)) { ok = false; break; } if (!ok) break; j2++; } for (let a = i; a <= i2; a++) for (let b = j; b <= j2; b++) done.add(a + ',' + b); this.boxMM(mat, xs[i] - (i ? LAP : 0), yTop - t, zs[j] - (j ? LAP : 0), xs[i2 + 1] + (i2 + 2 < xs.length ? LAP : 0), yTop, zs[j2 + 1] + (j2 + 2 < zs.length ? LAP : 0), { solid: true, uv0: 1, ...o }); }
    return this;
  }
  // Straight wall from [x1,z1] to [x2,z2]. y bottom, h height, t thickness. openings: [{at: metres along to opening CENTRE, w, h, sill}]. Solid by default.
  wall(mat, a, b, y, h, t, o = {}) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx); const op = { solid: true, uv0: 1, ...o }; delete op.openings; const ops = (o.openings || []).slice().sort((p, q) => p.at - q.at);
    // Pieces that only touch leave pinholes of background along the joint, so sills and lintels reach LAP into the wall beside them
    this.push(a[0], y, a[1], ry); let x = 0; const seg = (x0, x1, y0, y1, lap = 0) => { if (x1 - x0 > .005 && y1 - y0 > .005) this.boxMM(mat, x0 - (x0 > .01 ? lap : 0), y0, -t / 2, x1 + (x1 < L - .01 ? lap : 0), y1, t / 2, op); };
    for (const p of ops) { const l = p.at - p.w / 2, r = p.at + p.w / 2, s = p.sill || 0; seg(x, l, 0, h); seg(l, r, 0, s, LAP); seg(l, r, s + p.h, h, LAP); x = r; } seg(x, L, 0, h); this.pop(); return this;
  }
  collider(x, y, z, sx, sy, sz, o = {}) { _m.compose(_p.set(x, y + sy / 2, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), _s.set(1, 1, 1)); if (!this.identity) _m.premultiply(this.M); const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); _m.decompose(p, q, s); this._collide([sx / 2, sy / 2, sz / 2], p, q, o); return this; }
  // Printed panel (safety sign, label, drawing, stencil). Centre x,y,z; faces +Z before rotation. t = text options, see core/signs.js; or {custom:(g,w,h)=>{}, key}
  sign(t, x, y, z, w, h, o = {}) {
    const S = this.sim.signs, s = t.custom ? S.custom(t.key || null, w * (t.px || 256), h * (t.px || 256), t.custom) : S.text(typeof t === 'string' ? { text: t } : t, w, h); this.push(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0); const [u0, v0, u1, v1] = s.uv;
    this.quad(s.mat.name, [-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], { uvRect: [u0, v1, u1, v0], cast: false, color: o.color }); if (o.back) this.box(o.back === true ? 'aluminium' : o.back, 0, -h / 2, -.006, w, h, .008, { cast: false }); this.pop(); return this;
  }
  // Flat marking on a floor (spray paint, layout, stencil). rotation about vertical
  decal(t, x, y, z, w, h, o = {}) { return this.sign({ bg: 'none', ...(typeof t === 'string' ? { text: t } : t) }, x, y + .006, z, w, h, { ry: o.ry || 0, rx: -Math.PI / 2, ...o }); }
  // ---- props, people, gameplay hooks --------------------------------------
  // Static prop from the prop library, merged into this zone. o: {ry, inst:true (GPU instance: use for >4 copies), solid:false to skip colliders, ...prop options}
  prop(name, x, y, z, o = {}) { this.sim.props.place(this, name, x, y, z, o); return this; }
  // Dynamic prop: real rigid body the player and machines can push, carry, knock over.
  dyn(name, x, y, z, o = {}) { const p = this.world(x, y, z); return this.sim.props.spawn(name, p.x, p.y, p.z, { zone: this.zone, ...o }); }
  // Climbable ladder. Visual comes from the 'ladder' prop unless visual:false. Climb from y0 to y1; ry = direction the climber faces.
  ladder(x, y0, y1, z, ry = 0, o = {}) { if (o.visual !== false) this.sim.props.place(this, o.prop || 'ladder', x, y0, z, { ry, h: y1 - y0 + 1.0, ...o }); const p = this.world(x, y0, z); this.sim.player.addLadder({ x: p.x, z: p.z, y0: p.y, y1: p.y + (y1 - y0), ry, zone: this.zone }); return this; }
  // Light fixture: the engine assigns the few real point lights to the nearest fixtures.
  light(x, y, z, o = {}) { const p = this.world(x, y, z); this.sim.engine.addFixture({ x: p.x, y: p.y, z: p.z, color: o.color || '#ffe2b8', intensity: o.intensity ?? 14, range: o.range ?? 11, zone: this.zone, flicker: o.flicker }); return this; }
  interact(def) { if (def.zone === undefined) def.zone = this.zone; return this.sim.interact.add(def); } // the object itself is kept, so `get label()` stays live
  deficiency(def) { return this.sim.inspect.add({ zone: this.zone, ...def }); }
  npc(def) { return this.sim.npc.spawn({ zone: this.zone, ...def }); }
  // ---- output --------------------------------------------------------------
  // Builds meshes: returns {detail: THREE.Group, shell: THREE.Group}
  finish() {
    const detail = new THREE.Group(), shell = new THREE.Group();
    for (const b of this.bufs.values()) { if (!b.v) continue; const signMat = this.sim.signs.pages.find((p) => p.mat.name === b.mat)?.mat; const mesh = new THREE.Mesh(b.geometry(this.keep), signMat || this.sim.mats.get(b.mat)); mesh.name = b.mat; if (mesh.material.userData.atlas) { const s = b.spots(this.sim.signs.size); if (this.noPhysics) { let t = 0; for (let i = 4; i < s.length; i += 5) t = Math.max(t, s[i]); mesh.geometry.userData.texels = t; } else mesh.userData.spots = s; } mesh.castShadow = b.cast && !mesh.material.transparent; mesh.receiveShadow = !mesh.material.isMeshBasicMaterial; mesh.matrixAutoUpdate = false; if (mesh.material.transparent) mesh.renderOrder = 2; (b.shell ? shell : detail).add(mesh); }
    this.bufs.clear(); for (const [, g] of this.inst) this.sim.props.buildInstances(g, detail); this.inst.clear(); return { detail, shell };
  }
  // For machines / characters: one Group with merged meshes (no chunks, no physics). Use new Kit(sim,{noPhysics:true}).
  group() { this.chunk = [Infinity, Infinity]; const { detail, shell } = this.finish(); while (shell.children.length) detail.add(shell.children[0]); return detail; }
}
