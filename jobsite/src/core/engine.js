// Renderer, lights, quality scaling and frame loop.
import * as THREE from '../../vendor/three.js';
import { QUALITY } from '../config.js';
export function createEngine(sim, canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#a9c4da'); scene.fog = new THREE.Fog('#b9cbd8', 90, 420); scene.matrixWorldAutoUpdate = true;
  const camera = new THREE.PerspectiveCamera(68, 1, .06, 600); camera.rotation.order = 'YXZ'; scene.add(camera);
  const hemi = new THREE.HemisphereLight('#cfe3f5', '#8a7a66', 1.15); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1da', 2.6); sun.castShadow = true; sun.position.set(40, 60, 30); scene.add(sun, sun.target);
  const S = 34; Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 190 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035;
  const fixtures = [], pool = []; let q = QUALITY.medium, qName = 'medium', w = 0, h = 0, scale = 1, avg = 16, settle = 0, frame = 0; const sunDir = new THREE.Vector3(.45, .75, .48).normalize(); const lastShadow = new THREE.Vector3(1e9, 0, 0), _f = new THREE.Vector3(), _t = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  let auto = false, slow = 0; const LITE = 'jobsite-lite';
  const lightState = { exposure: 1, hemi: 1.15, sun: 2.6 };
  const api = {
    renderer, scene, camera, hemi, sun, sunDir, fixtures, paused: false, showAll: false, base: lightState, get quality() { return q; }, get qualityName() { return qName; }, fps: 60, frame: 0,
    setQuality(name) { auto = name === 'auto'; slow = 0; if (auto) { const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4; let lite = false; try { lite = !!localStorage.getItem(LITE); } catch { /* no storage here */ } name = lite || mem <= 2 || cores <= 2 ? 'low' : 'medium'; } q = QUALITY[name] || QUALITY.medium; qName = name; camera.far = q.far + 60; sun.shadow.mapSize.set(q.shadow, q.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null; while (pool.length < q.pointLights) { const l = new THREE.PointLight('#ffe2b8', 0, 12, 1.6); pool.push(l); scene.add(l); } pool.forEach((l, i) => { l.visible = i < q.pointLights; }); scale = 1; api.resize(true); },
    resize(force) { const W = canvas.clientWidth || innerWidth, H = canvas.clientHeight || innerHeight; if (!force && W === w && H === h) return; w = W; h = H; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q.dpr) * scale); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < .75 ? 78 : w / h < 1.2 ? 72 : 64; camera.updateProjectionMatrix(); api.width = w; api.height = h; },
    addFixture(f) { fixtures.push(f); return f; }, removeFixture(f) { const i = fixtures.indexOf(f); if (i >= 0) fixtures.splice(i, 1); },
    // called by quality governor each frame
    govern(ms) { avg += (ms - avg) * .05; api.fps = 1000 / avg; if (++settle < 90) return; if (avg > 27 && scale > .55) { scale = Math.max(.55, scale - .1); settle = 0; api.resize(true); } else if (avg > 34 && auto && q.near > .6 && ++slow > 2) { const { near, floors, view, shadowEvery, npcFar } = QUALITY.low; q = { ...q, near, floors, view, shadowEvery, npcFar }; settle = 0; try { localStorage.setItem(LITE, '1'); } catch { /* no storage here */ } } else if (avg < 17.5 && scale < 1) { scale = Math.min(1, scale + .05); settle = 0; api.resize(true); } },
    render(dt) {
      if (api.paused) return;
      api.frame = ++frame; const cam = camera.position; const zone = sim.zones?.active; const L = zone?.light || {}; const k = 1 - Math.exp(-dt * 2.5);
      renderer.toneMappingExposure += (lightState.exposure * (L.exposure ?? 1) - renderer.toneMappingExposure) * k; hemi.intensity += (lightState.hemi * (L.hemi ?? 1) - hemi.intensity) * k; sun.intensity += (lightState.sun * (L.sun ?? 1) - sun.intensity) * k;
      if (frame % 12 === 1 || frame < 5) { const near = fixtures.map((f) => ({ f, d: (f.x - cam.x) ** 2 + ((f.y - cam.y) * 2.2) ** 2 + (f.z - cam.z) ** 2 })).filter((o) => o.d < 900).sort((a, b) => a.d - b.d).slice(0, q.pointLights); pool.forEach((l, i) => { const f = near[i]?.f; l.userData.f = f; if (f) { l.position.set(f.x, f.y, f.z); l.color.set(f.color); l.distance = f.range; } }); }
      for (const l of pool) { const f = l.userData.f; const target = f ? f.intensity * (f.flicker ? .75 + .25 * Math.sin(frame * .9 + f.x) * Math.sin(frame * 2.3) : 1) * (f.on === false ? 0 : 1) : 0; l.intensity += (target - l.intensity) * .25; }
      // Shadow box: pushed ahead of the camera so the far end of a floor is covered, and snapped to whole shadow texels so edges hold still while walking
      const texel = 2 * S / q.shadow, reach = S * .62; camera.getWorldDirection(_f); _f.y = 0; if (_f.lengthSq() < .01) _f.set(0, 0, 0); else _f.normalize(); _t.copy(cam).addScaledVector(_f, reach);
      _r.set(0, 1, 0).cross(sunDir).normalize(); _u.copy(sunDir).cross(_r); const a = Math.round(_t.dot(_r) / texel / 32) * texel * 32, b = Math.round(_t.dot(_u) / texel / 32) * texel * 32, c = _t.dot(sunDir);
      const moved = Math.abs(a - lastShadow.x) + Math.abs(b - lastShadow.y) > .01; if (frame % q.shadowEvery === 0 || moved || frame < 4) { lastShadow.set(a, b, 0); sun.target.position.set(0, 0, 0).addScaledVector(_r, a).addScaledVector(_u, b).addScaledVector(sunDir, c); sun.position.copy(sun.target.position).addScaledVector(sunDir, 95); renderer.shadowMap.needsUpdate = true; }
      renderer.info.reset(); renderer.render(scene, camera);
    },
    stats() { const i = renderer.info; return { fps: Math.round(api.fps), calls: i.render.calls, tris: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs?.length, dpr: +renderer.getPixelRatio().toFixed(2), quality: qName }; },
  };
  addEventListener('resize', () => api.resize()); return api;
}
