// Repairs you can see. A zone builds its fault into merged geometry; when the trade has really fixed it, this takes the broken pieces out again and puts
// the right ones in, from the recipe in inspect_fixes.js. It works the same while you play and after a reload.
//   const r = createRepairs(sim, isFixed);  r.sync()      do what has become due (left for later while you are looking straight at the spot)
//   r.apply(id)  do it now        r.has(id)  is there anything to see for this item?        r.done  Set of ids
// Cost: nothing per item but a few numbers. Which triangles belong to a fault is worked out once, when its zone is built, because the vertex arrays are
// dropped after the first upload. All repairs of one zone share one group, so a repaired floor costs a few draw calls, not one per repair.
import * as THREE from '../../vendor/three.js';
import { FIXES } from './inspect_fixes.js';
const PAD = .016, _m = new THREE.Matrix4(), _v = new THREE.Vector3(), IDENTITY = new THREE.Matrix4();
const linear = (c) => (typeof c === 'string' && c[0] === '=' ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c);

export function createRepairs(S, isFixed) {
  const cuts = new Map(), done = new Set(), groups = new Map();
  const boxOf = (d, c) => ({ x0: d.at[0] + c[0] / 100 - PAD, x1: d.at[0] + c[1] / 100 + PAD, y0: d.at[1] + c[2] / 100 - PAD, y1: d.at[1] + c[3] / 100 + PAD, z0: d.at[2] + c[4] / 100 - PAD, z1: d.at[2] + c[5] / 100 + PAD, mat: c[6], id: d.id });
  // Which triangles lie wholly inside the boxes of a recipe? Kept as [first index, how many, ...] per mesh
  function survey(z) {
    const boxes = []; for (const d of S.inspect.items.values()) if (d.zone === z.id) for (const c of FIXES[d.id]?.cut || []) boxes.push(boxOf(d, c)); if (!boxes.length) return;
    const look = (mesh) => {
      const g = mesh.geometry, P = g?.attributes?.position; if (!mesh.isMesh || mesh.isInstancedMesh || !P?.array || (g.index && !g.index.array)) return; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; mesh.updateWorldMatrix(true, false); const moved = !mesh.matrixWorld.equals(IDENTITY); const bb = moved ? b.clone().applyMatrix4(mesh.matrixWorld) : b;
      const near = boxes.filter((q) => q.x1 > bb.min.x && q.x0 < bb.max.x && q.y1 > bb.min.y && q.y0 < bb.max.y && q.z1 > bb.min.z && q.z0 < bb.max.z && (!q.mat || mesh.name.startsWith(q.mat))); if (!near.length) return;
      if (!g.index) g.setIndex([...Array(P.count).keys()]); const p = P.array, ix = g.index.array, W = mesh.matrixWorld, inside = (q, i) => { let x = p[i * 3], y = p[i * 3 + 1], w = p[i * 3 + 2]; if (moved) { _v.set(x, y, w).applyMatrix4(W); x = _v.x; y = _v.y; w = _v.z; } return x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1 && w > q.z0 && w < q.z1; };
      for (let t = 0; t < ix.length; t += 3) for (const q of near) { if (!inside(q, ix[t]) || !inside(q, ix[t + 1]) || !inside(q, ix[t + 2])) continue; let list = cuts.get(q.id); if (!list) cuts.set(q.id, list = []); let e = list.find((o) => o.mesh === mesh); if (!e) list.push(e = { mesh, size: ix.BYTES_PER_ELEMENT, runs: [] }); const r = e.runs, n = r.length; if (n && r[n - 2] + r[n - 1] === t) r[n - 1] += 3; else r.push(t, 3); break; }
    };
    z.detail?.traverse(look); z.shell?.traverse(look);
  }
  // Triangles with three equal corners draw nothing. Before the first upload that is a write to the array, afterwards one to the buffer on the graphics chip
  function wipe({ mesh, size, runs }) {
    const I = mesh.geometry.index; if (I.array) { for (let i = 0; i < runs.length; i += 2) I.array.fill(0, runs[i], runs[i] + runs[i + 1]); I.needsUpdate = true; return; }
    const was = mesh.onAfterRender; mesh.onAfterRender = (renderer, ...rest) => { mesh.onAfterRender = was; const gl = renderer.getContext(); if (gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING)) for (let i = 0; i < runs.length; i += 2) gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, runs[i] * size, new Uint8Array(runs[i + 1] * size)); was?.call(mesh, renderer, ...rest); };
  }
  const zoneOf = (d) => S.zones.get(d.zone);
  // '^material': a finished ceiling is lit from the floor below it, like the ones zone_l1.js builds (bounce)
  function ceiling(k, fn) { const from = new Map(); for (const [key, b] of k.bufs) from.set(key, b.v); fn(); for (const [key, b] of k.bufs) for (let i = (from.get(key) || 0) * 4; i < b.v * 4; i += 4) if (b.nor[i + 1] < -60) { b.nor[i] = 40; b.nor[i + 1] = 118; b.nor[i + 2] = 20; } }
  // Thin pieces throw no shadow: a new ceiling tile or a wall patch would darken itself
  function build(z) {
    const old = groups.get(z.id); if (old) { old.removeFromParent(); old.traverse((o) => o.geometry?.dispose()); groups.delete(z.id); }
    const k = new S.Kit(S, { noPhysics: true }), was = S.signs.group; S.signs.group = z.id; let n = 0;
    for (const id of done) { const d = S.inspect.items.get(id), f = FIXES[id]; if (d?.zone !== z.id || !f || !(f.add || f.more)) continue; n++; k.push(...d.at); for (const [mat, x0, x1, y0, y1, z0, z1, color] of f.add || []) { const o = { color: linear(color), cast: Math.min(x1 - x0, y1 - y0, z1 - z0) < 3 ? false : undefined }, put = (m) => k.boxMM(m, x0 / 100, y0 / 100, z0 / 100, x1 / 100, y1 / 100, z1 / 100, o); mat[0] === '^' ? ceiling(k, () => put(mat.slice(1))) : put(mat); } f.more?.(k, d); k.pop(); }
    if (n) { const g = k.group(); g.name = 'repairs'; z.detail.add(g); groups.set(z.id, g); if (z.casters) { z.casters = z.casters.filter((o) => o.parent !== old); g.traverse((o) => { if (o.castShadow) z.casters.push(o); }); if (!z.casts) for (const o of z.casters) o.castShadow = false; } }
    S.signs.group = was;
  }
  // Bodies that go with the pieces taken out, so that nobody bumps into a pile that is gone
  function bodies(d, f) {
    const W = S.physics.world, gone = []; const B = (f.cut || []).map((c) => boxOf(d, c));
    if (B.length) W.forEachCollider((c) => { if (c.parent() || !c.halfExtents) return; const p = c.translation(), e = c.halfExtents?.(); if (!e || p.x < d.at[0] - 6 || p.x > d.at[0] + 6 || p.z < d.at[2] - 6 || p.z > d.at[2] + 6) return; const r = Math.max(e.x, e.z), s = Math.min(e.x, e.z); if (B.some((q) => !q.mat && p.x - s > q.x0 - .08 && p.x + s < q.x1 + .08 && p.z - s > q.z0 - .08 && p.z + s < q.z1 + .08 && p.y - e.y > q.y0 - .12 && p.y + e.y < q.y1 + .12 && r < Math.max(q.x1 - q.x0, q.z1 - q.z0))) gone.push(c); });
    for (const c of gone) c.setEnabled(false); for (const [x0, x1, y0, y1, z0, z1] of f.solid || []) S.physics.box(d.at[0] + (x0 + x1) / 200, d.at[1] + (y0 + y1) / 200, d.at[2] + (z0 + z1) / 200, (x1 - x0) / 200, (y1 - y0) / 200, (z1 - z0) / 200, null, { tag: 'repair' });
  }
  function make(id, now) {
    const d = S.inspect.items.get(id), z = d && zoneOf(d); if (!d || done.has(id) || (z && !z.built)) return null; done.add(id); const f = FIXES[id];
    try {
      d.repaired?.(S); if (!f) return null; for (const c of cuts.get(id) || []) wipe(c); if (f.cut || f.solid) bodies(d, f);
      for (const [who, set] of Object.entries(f.npc || {})) { const n = S.npc.get(who); if (!n) continue; const { at, ...rest } = set; Object.assign(n, rest); if (at) { n.path = null; n.pos.set(d.at[0] + at[0] / 100, n.pos.y + (at[1] || 0) / 100, d.at[2] + at[2] / 100); } }
      if (f.gone) for (const it of [...S.props.active]) if (f.gone.some((g) => it.name.startsWith(g)) && it.pos().distanceTo(d.pos) < d.r + 1.2) it.remove();
      if (f.inst) z?.detail.traverse((o) => { if (!o.isInstancedMesh || !f.inst.some((g) => o.name.startsWith(g))) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _m); _v.setFromMatrixPosition(_m); if (_v.distanceTo(d.pos) < d.r + .9) { o.setMatrixAt(i, _m.makeScale(0, 0, 0)); o.instanceMatrix.needsUpdate = true; } } });
      if (now && z && (f.add || f.more)) build(z);
    } catch (e) { S.fault('repair ' + id, e); } return z;
  }
  const watched = (d) => { const c = S.camera; if (!zoneOf(d)?.detail?.visible) return false; c.getWorldPosition(_v); if (_v.distanceTo(d.pos) > 16) return false; _v.copy(d.pos).project(c); return _v.z < 1 && Math.abs(_v.x) < 1.15 && Math.abs(_v.y) < 1.15; };
  const api = {
    done, has: (id) => !!FIXES[id] || !!S.inspect.items.get(id)?.repaired, apply(id) { if (isFixed(id)) make(id, true); },
    sync() { for (const id in S.state.get('found') || {}) { if (done.has(id) || !isFixed(id)) continue; const d = S.inspect.items.get(id); if (!d || zoneOf(d)?.built === false || watched(d)) continue; make(id, true); return; } }, // one at a time: a repair is a small build
  };
  S.bus.on('zone:built', (z) => { try { survey(z); let n = 0; for (const id in S.state.get('found') || {}) if (S.inspect.items.get(id)?.zone === z.id && isFixed(id) && make(id, false)) n++; if (n) build(z); } catch (e) { S.fault('repairs ' + z.id, e); } });
  return api;
}
