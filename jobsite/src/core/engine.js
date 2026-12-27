// Renderer, lights, quality scaling and frame loop.
import * as THREE from '../../vendor/three.js';
import { QUALITY } from '../config.js';
import { createOccluder } from './occlude.js';
// Watches the frame times and says what to give up or give back. A steady 30 frames a second is a good phone (or its power saving), not a failing one.
// feed(ms, cut) -> null | 'scale' (the picture size changed) | 'cut' (too slow for this tier: drop the far floors as well) | 'lite' (still slow after the cut: start light next time)
export function createGovernor() {
  let avg, scale, odd, frames, since, calm, wait, raised, cut, slowFor; const reset = () => { avg = 16; scale = 1; odd = frames = since = calm = slowFor = 0; wait = 20000; raised = false; cut = false; };
  reset(); const to = (v) => { scale = Math.round(Math.max(.55, Math.min(1, v)) * 100) / 100; frames = since = calm = 0; };
  return {
    reset, get scale() { return scale; }, get avg() { return avg; },
    feed(ms, canCut) {
      if (ms > avg * 1.8 + 6 && ++odd < 4) return null; if (ms <= avg * 1.8 + 6) odd = 0; // a hitch while a floor is built says nothing about the phone
      avg += (ms - avg) * .05; since += ms; frames++; if (cut === true && avg > 40) { slowFor += ms; if (slowFor > 12000) { cut = 'told'; return 'lite'; } } else slowFor = 0;
      if (since < 2500 || frames < 40) return null;
      if (avg > 37) {
        if (raised) { wait = Math.min(300000, wait * 2); raised = false; } if (canCut && !cut && (avg > 45 || scale <= .55)) { cut = true; to(scale - .1); return 'cut'; }
        if (scale > .55) { to(scale - .1); return 'scale'; } return null;
      }
      if (raised && since > 6000) raised = false; if (scale >= 1) return null;
      if (avg < 20) { to(scale + .05); return 'scale'; } calm = avg <= 34.5 ? calm + ms : 0; if (calm > wait) { to(scale + .1); raised = true; return 'scale'; } return null;
    },
  };
}
export function createEngine(sim, canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#a9c4da'); scene.fog = new THREE.Fog('#b9cbd8', 90, 420); scene.matrixWorldAutoUpdate = true;
  const camera = new THREE.PerspectiveCamera(68, 1, .06, 600); camera.rotation.order = 'YXZ'; scene.add(camera);
  const hemi = new THREE.HemisphereLight('#cfe3f5', '#8a7a66', 1.15); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1da', 2.6); sun.castShadow = true; sun.position.set(40, 60, 30); scene.add(sun, sun.target);
  const S = 34; Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 190 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035;
  const fixtures = [], pool = []; const governor = createGovernor(), occluder = createOccluder(renderer); let q = QUALITY.medium, qName = 'medium', w = 0, h = 0, frame = 0; const sunDir = new THREE.Vector3(.45, .75, .48).normalize(); const lastShadow = new THREE.Vector3(1e9, 0, 0), _f = new THREE.Vector3(), _t = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  let auto = false; const LITE = 'jobsite-lite';
  // Warming up: things are drawn once into a corner of the canvas, a few at a time and before the real picture is drawn over them, so that shaders,
  // textures and vertices are ready when they come into view
  const stage = new THREE.Scene(), lens = camera.clone(), todo = []; stage.matrixWorldAutoUpdate = false; lens.layers.enableAll();
  // How close may the picture begin? As far out as possible, because a very near start costs precision at a distance: boards 15 mm apart flicker through each other from the street.
  // The body keeps walls .28 m away from the eye, so outdoors nothing solid is lost.
  function nearFor() { if (sim.title?.active) return .4; if (sim.machines?.active) return camera.position.y > 12 ? .2 : .1; const z = sim.zones?.active; if (z && !z.exterior) return .06; const t = 1 / camera.projectionMatrix.elements[5], s = t * camera.aspect; return Math.min(.2, .26 / Math.sqrt(1 + t * t + s * s)); }
  const lightState = { exposure: 1, hemi: 1.15, sun: 2.6 };
  const api = {
    renderer, scene, camera, hemi, sun, sunDir, fixtures, paused: false, showAll: false, base: lightState, get quality() { return q; }, get qualityName() { return qName; }, fps: 60, frame: 0, governor,
    setQuality(name) { auto = name === 'auto'; const lamps = q.pointLights, live = frame > 0; if (auto) { const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4; let lite = false; try { lite = !!localStorage.getItem(LITE); } catch { /* no storage here */ } name = lite || mem <= 2 || cores <= 2 ? 'low' : 'medium'; } q = QUALITY[name] || QUALITY.medium; qName = name; camera.far = q.far + 60; sun.shadow.mapSize.set(q.shadow, q.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null; while (pool.length < q.pointLights) { const l = new THREE.PointLight('#ffe2b8', 0, 12, 1.6); pool.push(l); scene.add(l); } pool.forEach((l, i) => { l.visible = i < q.pointLights; }); governor.reset(); api.resize(true); if (live && lamps !== q.pointLights) api.forget(); },
    // Another number of lamps means new shaders for every lit surface: let go of the old ones first, then make the new ones a few at a time
    forget() { const seen = new Set(), drop = (m) => { if (m && !seen.has(m) && (!m.isShaderMaterial || m.lights)) { seen.add(m); m.dispose(); } }; scene.traverse((o) => { for (const m of [].concat(o.material || [])) drop(m); }); sim.mats?.all?.(drop); for (const p of sim.signs?.pages || []) drop(p.mat); api.warm(scene, true); },
    resize(force) { const W = canvas.clientWidth || innerWidth, H = canvas.clientHeight || innerHeight; if (!force && W === w && H === h) return; w = W; h = H; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q.dpr) * governor.scale); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < .75 ? 78 : w / h < 1.2 ? 72 : 64; camera.updateProjectionMatrix(); api.width = w; api.height = h; },
    addFixture(f) { fixtures.push(f); return f; }, removeFixture(f) { const i = fixtures.indexOf(f); if (i >= 0) fixtures.splice(i, 1); },
    // called by quality governor each frame
    govern(ms) {
      const say = governor.feed(ms, auto && q.near > .6); api.fps = 1000 / governor.avg; if (!say) return; if (say === 'lite') { try { localStorage.setItem(LITE, '1'); } catch { /* no storage here */ } return; }
      if (say === 'cut') { const { near, floors, view, shadowEvery, npcFar } = QUALITY.low; q = { ...q, near, floors, view, shadowEvery, npcFar }; } api.resize(true);
    },
    // Queue everything below root. One object of every shader kind goes first, the rest (their vertices) after that. shown: only what is switched on now
    warm(root, shown) { const kinds = new Set(), first = [], rest = []; root[shown ? 'traverseVisible' : 'traverse']((o) => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) return; const k = [].concat(o.material).map((m) => m.uuid).join() + (o.isInstancedMesh ? 'i' : o.isSkinnedMesh ? 's' : '') + (o.geometry.attributes.color?.itemSize || 0); if (kinds.has(k)) rest.push(o); else { kinds.add(k); first.push(o); } }); todo.push(...first, ...rest); return first.length; },
    get cold() { return todo.length; },
    // Phones that can build shaders on the side get all of them at once and wait here, with step(0..1) called so that the page stays alive. Others skip this
    async precompile(step) {
      if (!renderer.extensions.has('KHR_parallel_shader_compile')) return; const seen = new Set(), list = []; scene.traverseVisible((o) => { if (!o.isMesh || Array.isArray(o.material) || seen.has(o.material)) return; seen.add(o.material); list.push(o); });
      const lights = scene.children.filter((o) => o.isLight && o.visible); stage.fog = scene.fog; stage.environment = scene.environment;
      for (let i = 0; i < list.length; i += 4) { stage.children = [...lights, ...list.slice(i, i + 4)]; try { renderer.compile(stage, lens); } catch (e) { console.warn('[precompile]', e); } stage.children = []; await step(i / list.length * .5); }
      for (const t = performance.now(); performance.now() - t < 9000;) { const all = renderer.info.programs, done = all.filter((p) => p.isReady()).length; if (done === all.length) break; await step(.5 + .5 * done / all.length); }
    },
    // Draw the next queued objects for about ms milliseconds. shadows: draw them into the shadow map as well (its shaders). Returns how many are left
    warmStep(ms = 4, shadows = false, most = 1e9) {
      if (!todo.length || api.paused) return 0; const t0 = performance.now(), need = renderer.shadowMap.needsUpdate, lights = scene.children.filter((o) => o.isLight && o.visible); let n = 0;
      stage.fog = scene.fog; stage.environment = scene.environment; lens.copy(camera, false); lens.layers.enableAll(); lens.updateMatrixWorld(); if (sim.signs) sim.signs.hold = true; renderer.setViewport(0, 0, 16, 16);
      try { do { const o = todo.shift(), cull = o.frustumCulled, vis = o.visible; if (!o.geometry || !o.material) continue; o.frustumCulled = false; o.visible = true; stage.children = [...lights, o]; renderer.shadowMap.needsUpdate = shadows; try { renderer.render(stage, lens); } finally { o.frustumCulled = cull; o.visible = vis; } } while (todo.length && ++n < most && performance.now() - t0 < ms); }
      finally { stage.children = []; if (sim.signs) sim.signs.hold = false; renderer.setViewport(0, 0, w, h); renderer.shadowMap.needsUpdate = need || shadows; } return todo.length;
    },
    occluder,
    render(dt) {
      if (api.paused) return; const near = nearFor(); if (Math.abs(camera.near - near) > .004) { camera.near = near; camera.updateProjectionMatrix(); }
      api.frame = ++frame; const cam = camera.position; const zone = sim.zones?.active; const L = zone?.light || {}; const k = 1 - Math.exp(-dt * 2.5);
      renderer.toneMappingExposure += (lightState.exposure * (L.exposure ?? 1) - renderer.toneMappingExposure) * k; hemi.intensity += (lightState.hemi * (L.hemi ?? 1) - hemi.intensity) * k; sun.intensity += (lightState.sun * (L.sun ?? 1) - sun.intensity) * k;
      if (frame % 12 === 1 || frame < 5) { const near = fixtures.map((f) => ({ f, d: (f.x - cam.x) ** 2 + ((f.y - cam.y) * 2.2) ** 2 + (f.z - cam.z) ** 2 })).filter((o) => o.d < 900).sort((a, b) => a.d - b.d).slice(0, q.pointLights); pool.forEach((l, i) => { const f = near[i]?.f; l.userData.f = f; if (f) { l.position.set(f.x, f.y, f.z); l.color.set(f.color); l.distance = f.range; } }); }
      for (const l of pool) { const f = l.userData.f; const target = f ? f.intensity * (f.flicker ? .75 + .25 * Math.sin(frame * .9 + f.x) * Math.sin(frame * 2.3) : 1) * (f.on === false ? 0 : 1) : 0; l.intensity += (target - l.intensity) * .25; }
      // Shadow box: pushed ahead of the camera so the far end of a floor is covered, and snapped to whole shadow texels so edges hold still while walking
      const texel = 2 * S / q.shadow, reach = S * .62; camera.getWorldDirection(_f); _f.y = 0; if (_f.lengthSq() < .01) _f.set(0, 0, 0); else _f.normalize(); _t.copy(cam).addScaledVector(_f, reach);
      _r.set(0, 1, 0).cross(sunDir).normalize(); _u.copy(sunDir).cross(_r); const a = Math.round(_t.dot(_r) / texel / 32) * texel * 32, b = Math.round(_t.dot(_u) / texel / 32) * texel * 32, c = _t.dot(sunDir);
      const moved = Math.abs(a - lastShadow.x) + Math.abs(b - lastShadow.y) > .01; if (frame % q.shadowEvery === 0 || moved || frame < 4) { lastShadow.set(a, b, 0); sun.target.position.set(0, 0, 0).addScaledVector(_r, a).addScaledVector(_u, b).addScaledVector(sunDir, c); sun.position.copy(sun.target.position).addScaledVector(sunDir, 95); renderer.shadowMap.needsUpdate = true; }
      camera.updateMatrixWorld(); occluder.before(camera, renderer.shadowMap.needsUpdate); renderer.info.reset(); renderer.render(scene, camera); occluder.after(camera);
    },
    stats() { const i = renderer.info; return { fps: Math.round(api.fps), calls: i.render.calls, tris: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs?.length, dpr: +renderer.getPixelRatio().toFixed(2), quality: qName, behind: occluder.hidden }; },
  };
  addEventListener('resize', () => api.resize()); return api;
}
