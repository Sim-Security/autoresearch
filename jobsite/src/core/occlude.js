// Leaves out whatever stands completely behind something else: the yard seen from a windowless room, the crane mats seen from the pit floor.
// After the picture is drawn, the graphics chip is asked whether any pixel of a zone's bounding box would have shown ("occlusion query"). The answer comes a
// few frames later. Two empty answers in a row hide the zone; one combined question every other frame watches over everything that is hidden, and shows it
// all again as soon as a single pixel could be seen. Reading an answer costs a phone more than drawing a box, so there are never more than three a frame.
import * as THREE from '../../vendor/three.js';
const _b = new THREE.Box3(), _f = new THREE.Frustum(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
// World box of everything below o. Geometry from the kit knows its box; anything else is measured once or taken from its sphere
export function boxOf(o, out = new THREE.Box3()) {
  out.makeEmpty(); o.traverse((m) => {
    if (!(m.isMesh || m.isPoints || m.isLine) || !m.geometry) return; const g = m.geometry;
    if (m.isInstancedMesh) { if (!m.boundingBox) { if (!g.boundingBox) return; m.computeBoundingBox(); } _b.copy(m.boundingBox); }
    else { if (!g.boundingBox) { if (g.attributes.position?.array) g.computeBoundingBox(); else if (g.boundingSphere) g.boundingBox = g.boundingSphere.getBoundingBox(new THREE.Box3()); else return; } _b.copy(g.boundingBox); }
    if (!_b.isEmpty() && Number.isFinite(_b.min.x)) out.union(_b.applyMatrix4(m.matrixWorld));
  }); return out;
}
export function createOccluder(renderer) {
  const gl = renderer.getContext(), KIND = gl.ANY_SAMPLES_PASSED_CONSERVATIVE, units = [], stage = new THREE.Scene(), cube = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false, toneMapped: false }), sure = mat.clone(); sure.depthTest = false; stage.matrixWorldAutoUpdate = false;
  const lastPos = new THREE.Vector3(1e9, 0, 0), lastDir = new THREE.Quaternion(); let frame = 0, epoch = 0, turn = 0, off = !gl.createQuery || !KIND, checked = -1e9, hidden = 0;
  const free = [], waiting = []; // questions on their way: { q, units, frame, epoch }
  function box(material) { const m = new THREE.Mesh(cube, material); m.matrixAutoUpdate = false; m.frustumCulled = false; stage.add(m); return m; }
  const probe = box(sure);
  // one question about one or more boxes, asked while they are drawn
  function ask(list, meshes) { const q = free.pop() || gl.createQuery(); let left = meshes.length; const first = meshes[0], last = meshes[left - 1]; for (const m of meshes) { m.visible = true; m.onBeforeRender = m.onAfterRender = none; } first.onBeforeRender = () => gl.beginQuery(KIND, q); last.onAfterRender = () => gl.endQuery(KIND); meshes.forEach((m, i) => { m.renderOrder = turn + i * .001; }); turn++; waiting.push({ q, units: list, frame, epoch, probe: first === probe }); }
  const none = () => {}, show = (u) => { u.empty = 0; if (u.hidden) { u.hidden = false; hidden--; u.holder.visible = true; } };
  const api = {
    get off() { return off; }, units, get hidden() { return hidden; }, names: () => units.filter((u) => u.hidden).map((u) => u.name),
    // holder: a group nobody else touches, its visible flag belongs to this file. group: what is inside. moving(): true when parts of it move
    add(name, holder, group, zone) { const u = { name, holder, group, zone, box: boxOf(group), n: group.children.length, mesh: box(mat), hidden: false, empty: 0, asked: -99, pass: 0, moving: !!zone.extra?.length && group === zone.detail }; units.push(u); return u; },
    reset() { epoch++; for (const u of units) show(u); },
    // before the picture is drawn: read answers, decide who takes part. shadows: this frame also draws the shadow map, so whoever throws a shadow has to be there
    before(cam, shadows) {
      frame++; if (off) return; if (cam.position.distanceToSquared(lastPos) > 4 || Math.abs(cam.quaternion.dot(lastDir)) < .94) api.reset(); lastPos.copy(cam.position); lastDir.copy(cam.quaternion); // a jump, not a step
      for (let i = 0; i < waiting.length; i++) {
        const w = waiting[i]; if (frame - w.frame < 2) break; if (!gl.getQueryParameter(w.q, gl.QUERY_RESULT_AVAILABLE)) { if (frame - w.frame > 90) { api.reset(); free.push(...waiting.splice(0).map((x) => x.q)); } break; } // answers come in the order of the questions
        const seen = !!gl.getQueryParameter(w.q, gl.QUERY_RESULT); free.push(w.q); waiting.splice(i--, 1);
        if (w.probe) { if (!seen) { off = true; api.reset(); console.warn('[occlude] this graphics chip gives wrong answers, everything stays drawn'); } continue; }
        if (w.epoch !== epoch) continue; if (w.units.length > 1 || w.units[0].hidden) { if (seen) for (const u of w.units) show(u); } else { const u = w.units[0]; if (seen) { u.empty = 0; u.pass++; } else { u.pass = 0; if (++u.empty > 1 && !u.hidden) { u.hidden = true; hidden++; } } }
      }
      _f.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      for (const u of units) {
        u.live = u.group.visible && u.group.children.length > 0; if (!u.live) { show(u); u.holder.visible = true; continue; }
        if (u.n !== u.group.children.length || (u.moving && (u.hidden || frame - u.asked > 4))) { u.n = u.group.children.length; boxOf(u.group, u.box); }
        const c = cam.position, b = u.box, pad = .5; u.inside = c.x > b.min.x - pad && c.x < b.max.x + pad && c.y > b.min.y - pad && c.y < b.max.y + pad && c.z > b.min.z - pad && c.z < b.max.z + pad; u.view = !u.inside && _f.intersectsBox(b); if (!u.view) show(u); // out of the picture is not the same as hidden behind something
        u.holder.visible = !u.hidden || (shadows && !!u.zone.casts && b.distanceToPoint(c) < 60);
      }
    },
    // after the picture is drawn: ask the next few questions against the finished depth
    after(cam) {
      if (off || waiting.length > 12) return; for (const m of stage.children) m.visible = false; turn = 0;
      const place = (u) => { u.box.getSize(_s).addScalar(.3); u.box.getCenter(u.mesh.position); u.mesh.matrixWorld.compose(u.mesh.position, _q.identity(), _s); };
      if (frame - checked > 600) { checked = frame; cam.getWorldDirection(_s); probe.position.copy(cam.position).addScaledVector(_s, 3); probe.matrixWorld.compose(probe.position, _q.identity(), _s.set(.6, .6, .6)); ask([], [probe]); }
      if (hidden && frame % 2 === 0) { const h = units.filter((u) => u.hidden && u.live); if (h.length) { h.forEach(place); ask(h, h.map((u) => u.mesh)); } }
      const due = units.filter((u) => u.live && u.view && !u.hidden && !waiting.some((w) => w.units[0] === u) && frame - u.asked > (u.empty ? 0 : u.pass > 2 ? 14 : 5)).sort((a, b) => a.asked - b.asked); for (const u of due.slice(0, 2)) { u.asked = frame; place(u); ask([u], [u.mesh]); }
      if (!turn) return; const clear = renderer.autoClear; renderer.autoClear = false; const need = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; try { renderer.render(stage, cam); } finally { renderer.autoClear = clear; renderer.shadowMap.needsUpdate = need; }
    },
  };
  return api;
}
