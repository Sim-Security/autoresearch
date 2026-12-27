// Rigid skinning for a fleet of machines. Every moving part is a bone, and all parts of a machine are merged into one skinned mesh per
// material, so an excavator with thirty moving parts costs as many draw calls as a parked car.
//   const rig = new Rig(sim); const m = rig.unit('ex'); m.bone('upper', 'root', [0, 1.06, 0]); m.part('upper', (k) => k.box(...)); rig.build(scene);
// Geometry is written in bone space. Bones rest unrotated. Afterwards move m.b.upper like any THREE object.
import * as THREE from '../../vendor/three.js';
const ID = new THREE.Matrix4();

class Unit {
  constructor(rig, id, r) { this.rig = rig; this.id = id; this.b = {}; this.rest = {}; this.root = this.bone('root'); this.sphere = new THREE.Sphere(new THREE.Vector3(), r); }
  bone(name, parent, at = [0, 0, 0]) {
    const b = new THREE.Bone(), up = parent ? this.rest[parent] : [0, 0, 0]; b.name = this.id + ':' + name; b.position.set(...at); b.rotation.order = 'YXZ'; b.index = this.rig.bones.length; this.rig.bones.push(b); this.b[name] = b;
    this.rest[name] = [up[0] + at[0], up[1] + at[1], up[2] + at[2]]; if (parent) this.b[parent].add(b); return b;
  }
  // fn(kit) draws in the space of the bone. o.merge: draw into the meshes shared by the whole fleet
  part(name, fn) { this.rig._part(this, this.b[name].index, this.rest[name], fn); return this; }
  show(name, on) { const s = on ? 1 : 1e-4, b = this.b[name]; if (b.scale.x !== s) b.scale.setScalar(s); }
}

export class Rig {
  constructor(sim, { shared = ['glass', 'metal', 'emissive', 'dirt', 'signs'], swap = {} } = {}) { this.sim = sim; this.bones = []; this.units = []; this.kits = new Map(); this.shared = shared; this.swap = swap; this.meshes = []; this.tris = 0; }
  unit(id, radius = 5) { const u = new Unit(this, id, radius); this.units.push(u); return u; }
  _kit(key) {
    let k = this.kits.get(key); if (k) return k; const sim = this.sim, K = sim.Kit; k = new K(sim, { noPhysics: true, chunk: [Infinity, Infinity] }); k.rand = sim.rng('rig' + key); k.tag = []; k.bone = 0; this.kits.set(key, k); return k;
  }
  _part(unit, bone, rest, fn) {
    // one kit per unit, one for the fleet: the proxy sends every primitive to the right one
    const own = this._kit(unit.id), all = this._kit('*'), K = this.sim.Kit.prototype, rig = this, share = (m) => rig.shared.some((s) => m.startsWith(s));
    for (const k of [own, all]) { k.push(...rest); k._buf = function (mat, wx, wz, cast, shell) { const b = K._buf.call(this, mat, 0, 0, true, false); b.runs ||= []; const last = b.runs[b.runs.length - 1]; if (!last || last[1] !== bone) b.runs.push([b.v, bone]); return b; }; }
    const swap = (m) => rig.swap[m] || m, face = Object.create(own); // the face the drawing code sees
    face._box = (mat, m, a, b, c, o) => { mat = swap(mat); return K._box.call(share(mat) ? all : own, mat, m, a, b, c, o); }; face._geo = (mat, g, m, o) => { mat = swap(mat); K._geo.call(share(mat) ? all : own, mat, g, m, o); return face; };
    face.push = (...a) => { own.push(...a); return face; }; face.pop = () => { own.pop(); return face; }; face.at = (x, y, z, ry, f) => { own.push(x, y, z, ry || 0); f(face); own.pop(); return face; }; Object.defineProperty(face, 'identity', { get: () => own.identity }); Object.defineProperty(face, 'M', { get: () => own.M });
    fn(face); for (const k of [own, all]) k.pop();
  }
  // Site dirt in the vertex colours: mud up to the knees of the machine, dust on whatever faces the sky, more on what touches soil
  grime(b) {
    if (b.mat !== 'paint' && b.mat !== 'metal') return; const at = this.at ||= this.bones.map((o) => { const u = this.units.find((x) => o.name.startsWith(x.id + ':')), n = o.name.slice(u.id.length + 1); return [...u.rest[n], /^(bucket|blade|scoop|drum|w\d|link)$/.test(n) ? 1 : 0]; }), mud = [38, 25, 14], dust = [112, 92, 66];
    for (let r = 0; r < b.runs.length; r++) { const [from, bone] = b.runs[r], to = b.runs[r + 1]?.[0] ?? b.v, [ox, oy, oz, soil] = at[bone]; for (let v = from; v < to; v++) { const x = b.pos[v * 3] + ox, y = b.pos[v * 3 + 1] + oy, z = b.pos[v * 3 + 2] + oz, up = b.nor[v * 4 + 1] / 127, n = .5 + .5 * Math.sin(x * 3.1 + Math.sin(z * 4.3 + y * 2.2) * 1.9) * Math.sin(z * 2.7 + x * 1.3 + 1.7), low = soil ? .42 : Math.max(0, 1 - y / 1.35), m = Math.min(.82, (low ** 1.25) * (.4 + .75 * n)), d = up > .35 ? .1 + .2 * n : .05 * n; for (let c = 0; c < 3; c++) { let q = b.col[v * 4 + c]; q += (dust[c] - q) * d; q += (mud[c] - q) * m; b.col[v * 4 + c] = q; } } }
  }
  build(scene) {
    const sim = this.sim; for (const u of this.units) scene.add(u.root); scene.updateMatrixWorld(true); const skeleton = this.skeleton = new THREE.Skeleton(this.bones);
    for (const [key, k] of this.kits) for (const b of k.bufs.values()) {
      if (!b.v) continue; this.grime(b); const g = b.geometry(), si = new Uint16Array(b.v * 4), sw = new Uint8Array(b.v * 4); for (let r = 0; r < b.runs.length; r++) { const [from, bone] = b.runs[r], to = b.runs[r + 1]?.[0] ?? b.v; for (let v = from; v < to; v++) { si[v * 4] = bone; sw[v * 4] = 255; } }
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); const page = sim.signs.pages.find((p) => p.mat.name === b.mat)?.mat, mat = page || sim.mats.get(b.mat), m = new THREE.SkinnedMesh(g, mat);
      m.name = `earthworks-${key}-${b.mat}`; m.matrixAutoUpdate = false; m.bindMode = 'detached'; m.bind(skeleton, ID); m.castShadow = !page && !mat.transparent && b.mat !== 'emissive'; m.receiveShadow = !mat.isMeshBasicMaterial; if (mat.transparent) m.renderOrder = 2; const u = this.units.find((x) => x.id === key); m.boundingSphere = u ? u.sphere : (this.sphere ||= new THREE.Sphere(new THREE.Vector3(), 60)); scene.add(m); this.meshes.push(m); this.tris += b.i / 3;
    }
    this.kits.clear(); return this;
  }
  // call after moving bones, before rendering: culling follows the machines
  settle() { const all = this.sphere, c = new THREE.Vector3(); let n = 0; for (const u of this.units) { const p = u.root.position; u.sphere.center.set(p.x, p.y + 1.5, p.z); c.add(p); n++; } if (all && n) { all.center.copy(c.divideScalar(n)); let r = 0; for (const u of this.units) r = Math.max(r, all.center.distanceTo(u.root.position) + u.sphere.radius); all.radius = r; } }
  visible(on) { for (const m of this.meshes) m.visible = on; }
}

// ---- small shapes the kit does not have, all in a vertical x,y plane with z as thickness -------------------------------------------------
// Side profile extruded from z0 to z1. A small bevel catches the light like a welded edge.
export function plate(k, mat, pts, z0, z1, o = {}) {
  const b = o.bevel || 0, s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); for (const h of o.holes || []) s.holes.push(new THREE.Path().absarc(h[0], h[1], h[2], 0, Math.PI * 2, true));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.002, z1 - z0 - b * 2), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 8 }); k.geo(mat, g, 0, 0, z0 + b, { cast: true, ...o }); g.dispose();
}
// Round bar along z: pins, bosses, wheels, drums
export const pin = (k, mat, x, y, z0, z1, r, o = {}) => k.pipe(mat, [x, y, z0], [x, y, z1], r, { caps: true, seg: o.seg || (r > .25 ? 24 : r > .08 ? 12 : 8), ...o });
// Surface of revolution round the z axis: rows [[z, r], ...]
export function lathe(k, mat, rows, x, y, z, o = {}) { const g = new THREE.LatheGeometry(rows.map(([a, r]) => new THREE.Vector2(r, a)), o.seg || 20); g.rotateX(Math.PI / 2); if (o.flip) { g.scale(1, 1, -1); const i = g.index.array; for (let n = 0; n < i.length; n += 3) { const t = i[n]; i[n] = i[n + 1]; i[n + 1] = t; } } k.geo(mat, g, x, y, z, o); g.dispose(); }
// Four-sided loft between two rectangles: [x, y0, y1, z0, z1] rows. Hoods, counterweights, tapered booms
export function loft(k, mat, rows, o = {}) {
  const pos = [], idx = [], uv = []; const quad = (a, b, c, d) => { const v = pos.length / 3; pos.push(...a, ...b, ...c, ...d); const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]); uv.push(0, 0, w, 0, w, h, 0, h); idx.push(v, v + 1, v + 2, v, v + 2, v + 3); };
  const c = rows.map(([x, y0, y1, z0, z1, zt0 = z0, zt1 = z1]) => [[x, y0, z0], [x, y0, z1], [x, y1, zt1], [x, y1, zt0]]);
  for (let i = 0; i < c.length - 1; i++) for (let j = 0; j < 4; j++) quad(c[i][j], c[i][(j + 1) % 4], c[i + 1][(j + 1) % 4], c[i + 1][j]); const e = c.length - 1; quad(c[0][3], c[0][2], c[0][1], c[0][0]); quad(c[e][0], c[e][1], c[e][2], c[e][3]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); k.geo(mat, g, 0, 0, 0, { cast: true, ...o }); g.dispose();
}
// Tyre with lugs and a dished rim, axle along z. side = +1 when the outside faces +z
export function tyre(k, r, w, side, o = {}) {
  const h = w / 2, R = o.color || '#202123', rim = o.rim || '#d9a514', rr = r * .56; lathe(k, 'paint', [[-h * .8, rr], [-h, r * .72], [-h * .93, r * .93], [-h * .7, r * .97], [h * .7, r * .97], [h * .93, r * .93], [h, r * .72], [h * .8, rr]], 0, 0, 0, { color: R, seg: o.seg || 22, cast: true });
  const n = o.lugs ?? 18; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? .5 : 0)) / n * Math.PI * 2; k.push(Math.cos(a) * r * .975, Math.sin(a) * r * .975, s * h * .48); k.box('paint', 0, -r * .026, 0, r * .052, r * .052 + .02, h * .98, { rz: a, color: '#2a2b2d', cast: false, skip: '' }); k.pop(); }
  lathe(k, 'paint', [[-h * .5, 0], [-h * .5, rr * .98], [h * .74, rr], [h * .8, rr * .96], [h * .7, rr * .9], [h * .34, rr * .82], [h * .3, r * .22], [h * .62, r * .2], [h * .62, 0]], 0, 0, 0, { color: rim, seg: 18, cast: false, flip: side < 0 });
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; pin(k, 'paint', Math.cos(a) * r * .33, Math.sin(a) * r * .33, side * h * .28, side * h * .38, .02, { color: '#8a6a18', seg: 6, cast: false }); }
}
// Hydraulic ram: barrel bone at the base pin, rod bone at the far pin, each drawn along its own +x towards the other
export function ram(unit, name, parent, at, child, to, o) {
  const { r = .07, L, rod = L, z = [0], hose = true } = o; unit.bone(name + 'B', parent, [at[0], at[1], 0]); unit.bone(name + 'R', child, [to[0], to[1], 0]);
  unit.part(name + 'B', (k) => { for (const s of z) { pin(k, 'paint', 0, 0, s - r * .9, s + r * .9, r * 1.05, { color: o.color, seg: 12 }); k.pipe('paint', [0, 0, s], [L - .02, 0, s], r, { seg: 12, color: o.color || '#e0a911' }); k.pipe('paint', [L - r * 1.5, 0, s], [L, 0, s], r * 1.13, { seg: 12, caps: true, color: '#1f2022' }); if (hose) { k.pipe('paint', [r * 1.4, r * 1.12, s], [L - r * 1.8, r * 1.12, s], .013, { seg: 5, color: '#2b2d2f', cast: false }); k.box('paint', r * 1.4, r * .8, s, .06, r * .5, .05, { color: '#2b2d2f', cast: false }); k.box('paint', L - r * 1.9, r * .8, s, .06, r * .5, .05, { color: '#2b2d2f', cast: false }); } } });
  unit.part(name + 'R', (k) => { for (const s of z) { pin(k, 'paint', 0, 0, s - r * .85, s + r * .85, r, { color: '#303234', seg: 12 }); k.pipe('metal', [r * .7, 0, s], [rod, 0, s], r * .58, { seg: 12, color: '#e6eaec', cast: true }); } }); return { name, L, rod };
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Matrix4();
// Turn both halves of a ram to face each other. Returns its length pin to pin. Works in the plane of the parent bone.
export function aim(unit, name) {
  const b = unit.b[name + 'B'], r = unit.b[name + 'R'], up = b.parent; M.copy(up.matrixWorld).invert(); r.parent.localToWorld(A.copy(r.position)).applyMatrix4(M); B.subVectors(A, b.position); const a = Math.atan2(B.y, B.x); b.rotation.z = a; b.updateMatrix(); b.updateMatrixWorld(true);
  M.copy(r.parent.matrixWorld).invert(); up.localToWorld(A.copy(b.position)).applyMatrix4(M); A.sub(r.position); r.rotation.z = Math.atan2(A.y, A.x); r.updateMatrix(); r.updateMatrixWorld(true); return Math.hypot(B.x, B.y);
}
