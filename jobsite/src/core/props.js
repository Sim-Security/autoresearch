// Prop library runtime. Prop FILES (src/world/props_*.js) call sim.props.define(); zones call kit.prop() / kit.dyn().
//   define('pallet', { size:[1.2,.15,1.0], mass:22, build(k,o){ k.box('lumber',...) }, solids:[[x,y,z,sx,sy,sz], ...] | 'box' | null | (o)=>[...], carry:true })
//   build() draws around the origin: x,z centred, y=0 at the floor, front faces +Z.
import * as THREE from '../../vendor/three.js';
import { Kit } from './kit.js';
import { rng } from './rng.js';
export function createProps(sim) {
  const defs = new Map(), protos = new Map(), pools = new Map(), missing = new Set();
  const optKey = (name, o) => { const { ry, rx, rz, inst, solid, zone, vel, ...r } = o; delete r.tag; return name + JSON.stringify(r); };
  const solidsOf = (d, o) => { let s = typeof d.solids === 'function' ? d.solids(o) : d.solids; if (s === 'box' || (s === undefined && d.size)) { const z = typeof d.size === 'function' ? d.size(o) : d.size; s = [[0, 0, 0, z[0], z[1], z[2]]]; } return s || []; };
  const fallback = { size: [.5, .5, .5], build(k) { k.box('plastic', 0, 0, 0, .5, .5, .5, { color: '#ff00ff' }); } };
  const def = (name) => { const d = defs.get(name); if (!d) { if (!missing.has(name)) { missing.add(name); console.warn('[props] missing prop:', name); } return fallback; } return d; };
  // merged geometry per material for instancing
  function proto(name, o) { const key = optKey(name, o); let p = protos.get(key); if (!p) { const k = new Kit(sim, { noPhysics: true, chunk: [Infinity, Infinity], rand: rng(name) }); const d = def(name), was = sim.signs.group; sim.signs.group = 'props'; d.build(k, { rand: rng(name), ...o }); sim.signs.group = was; const { detail, shell } = k.finish(); p = { key, parts: [...detail.children, ...shell.children].map((m) => ({ geometry: m.geometry, material: m.material, cast: m.castShadow })), solids: solidsOf(d, o), def: d }; protos.set(key, p); } return p; }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
  // Growable InstancedMesh pool for dynamic props of one prototype
  function pool(p) { let q = pools.get(p.key); if (!q) { q = { p, cap: 0, n: 0, free: [], meshes: [] }; pools.set(p.key, q); } return q; }
  function grow(q) { const cap = Math.max(16, q.cap * 2), old = q.meshes; q.meshes = q.p.parts.map((part, i) => { const m = new THREE.InstancedMesh(part.geometry, sim.mats.twin(part.material, sim.mats.kindOf({ isInstancedMesh: true, geometry: part.geometry })), cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = part.cast; m.receiveShadow = true; m.frustumCulled = false; for (let j = 0; j < cap; j++) m.setMatrixAt(j, HIDE); if (old[i]) { for (let j = 0; j < q.cap; j++) { old[i].getMatrixAt(j, M); m.setMatrixAt(j, M); } sim.scene.remove(old[i]); old[i].dispose(); } m.count = q.n; sim.scene.add(m); return m; }); q.cap = cap; }
  const setAt = (q, i, m) => { for (const k of q.meshes) { k.setMatrixAt(i, m); k.instanceMatrix.needsUpdate = true; } };
  const api = {
    defs, missing, active: new Set(),
    define(name, d) { defs.set(name, d); }, has: (n) => defs.has(n), names: () => [...defs.keys()], proto,
    place(kit, name, x, y, z, o = {}) {
      const d = def(name); kit.push(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0); const oo = { rand: kit.rand || rng(name + x.toFixed(2) + z.toFixed(2)), ...o };
      if (o.inst && !kit.noPhysics) { const p = proto(name, o); let g = kit.inst.get(p.key); if (!g) { g = { p, mats: [] }; kit.inst.set(p.key, g); } g.mats.push(kit.M.clone()); } else d.build(kit, oo);
      if (o.solid !== false) for (const s of solidsOf(d, o)) kit.collider(s[0], s[1], s[2], s[3], s[4], s[5], { ry: s[6] || 0, tag: o.tag || 'prop:' + name, surface: d.surface }); kit.pop();
    },
    buildInstances(g, group) { for (const part of g.p.parts) { const m = new THREE.InstancedMesh(part.geometry, sim.mats.twin(part.material, sim.mats.kindOf({ isInstancedMesh: true, geometry: part.geometry })), g.mats.length); g.mats.forEach((mm, i) => m.setMatrixAt(i, mm)); m.castShadow = part.cast; m.receiveShadow = true; m.computeBoundingSphere(); m.matrixAutoUpdate = false; m.name = g.p.key; group.add(m); } },
    // Dynamic rigid-body prop. Returns {name, body, pos(), remove(), setPose(p,q), carried}
    spawn(name, x, y, z, o = {}) {
      const p = proto(name, o), d = p.def, q = pool(p); let i = q.free.pop(); if (i === undefined) { i = q.n++; if (i >= q.cap) grow(q); for (const m of q.meshes) m.count = q.n; }
      const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')); const cy = d.com ?? (() => { const s = p.solids[0]; return s ? s[1] + s[4] / 2 : .1; })(); // body origin at centre of mass so it tumbles properly
      const cols = (d.colliders ? d.colliders(o) : p.solids.map((s) => ({ box: [s[3] / 2, s[4] / 2, s[5] / 2], at: [s[0], s[1] + s[4] / 2 - cy, s[2]], q: s[6] ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s[6]) : undefined }))); const off = new THREE.Vector3(0, -cy, 0);
      const pos = new THREE.Vector3(x, y, z).add(new THREE.Vector3(0, cy, 0)); const t = sim.physics.dynamic(null, { pos, quat, colliders: cols, mass: o.mass ?? d.mass ?? 10, tag: 'dyn:' + name, sleep: o.sleep ?? true, ccd: o.ccd, linDamp: d.linDamp, angDamp: d.angDamp });
      const item = { name, def: d, body: t.body, track: t, zone: o.zone, carried: false, opts: o, com: cy, pos: () => t.cur.p, remove() { sim.physics.removeBody(t); setAt(q, i, HIDE); q.free.push(i); api.active.delete(item); }, setPose(pp, qq) { t.body.setTranslation(pp, true); if (qq) t.body.setRotation(qq, true); } };
      const tmp = new THREE.Vector3(), tq = new THREE.Quaternion(), to = new THREE.Vector3(); t.onMove = (a, b, k) => { tq.slerpQuaternions(a.q, b.q, k); tmp.lerpVectors(a.p, b.p, k).add(to.copy(off).applyQuaternion(tq)); setAt(q, i, M.compose(tmp, tq, S)); };
      setAt(q, i, M.compose(P.copy(pos).add(to.copy(off).applyQuaternion(quat)), Q.copy(quat), S)); t.body.userData = item; api.active.add(item); if (o.vel) t.body.setLinvel(o.vel, true); return item;
    },
  };
  return api;
}
