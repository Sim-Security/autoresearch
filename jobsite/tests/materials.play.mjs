// Material gallery and checks. Every name in TABLE gets a panel (2.4 m), a sphere and a label, then is measured on its own.
//   node tools/play.mjs tests/materials.play.mjs --size 1400x860 --query "skip=1&fresh=1&q=medium&only=materials" --out /tmp/materials/shots
// MAT_VIEWS=wall,close:brick,floor:mud picks the pictures (default: the wall, sunlit and indoors).
export default async ({ page, sim, shot, log }) => {
  const ok = (name, pass, v) => { log((pass ? 'PASS ' : 'FAIL ') + name, v === undefined ? '' : JSON.stringify(v)); if (!pass) throw new Error(name); };
  const views = (process.env.MAT_VIEWS || 'wall').split(',');
  const made = await sim(() => {
    const S = window.__sim, { THREE, Kit } = S; S.player.enabled = false; S.scene.fog.near = 400; S.scene.fog.far = 900; S.ui.hud?.visible?.(false);
    const names = S.mats.names, cols = 12, k = new Kit(S, { noPhysics: true, chunk: [1e9, 1e9] }); const at = {}; const TINT = { paint: '#ffffff', metal: '#e0a81c', plastic: '#2f6fb5', fabric: '#3b4a63', tarp: '#2b62a8', skin: '#c98f6b', emissive: '#ffe2b8' };
    names.forEach((n, i) => {
      const c = i % cols, r = Math.floor(i / cols), x = c * 2.7, y = (5 - r) * 3.1; at[n] = [x, y + 1.35, 0];
      k.boxMM(n, x - 1.2, y, -.06, x + 1.2, y + 2.4, 0, { color: TINT[n], uv0: 1 }); k.sphere(n, x + .72, y + .5, .5, .42, { color: TINT[n], seg: 28 }); k.sign({ text: n, bg: '#ffffff', fg: '#15181a' }, x, y + 2.55, .02, 2.2, .26);
    });
    k.boxMM('concreteRaw', -2, -.6, -4.2, 34, 19.5, -4, {}); const g = k.group(); g.position.set(100, 0, -100); g.traverse((o) => { o.matrixAutoUpdate = true; }); S.scene.add(g);
    S.gallery = { at, look(x, y, z, yaw, pitch, fov) { S.player.pos.set(100 + x, y, z - 100); S.camera.position.set(100 + x, y, z - 100); S.camera.rotation.set(pitch * Math.PI / 180, yaw * Math.PI / 180, 0); if (fov) { S.camera.fov = fov; S.camera.updateProjectionMatrix(); } S.camera.updateMatrixWorld(); } };
    return { stats: S.mats.stats(), n: names.length, tex: S.engine.quality.tex };
  });
  log('first use, wall clock', JSON.stringify(made));
  // Script cost of painting the whole table from nothing, in CPU time of the page's main thread: wall clock would also count whatever else the machine is doing
  const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.setTimeDomain', { timeDomain: 'threadTicks' }).catch(() => {}); await cdp.send('Performance.enable', { timeDomain: 'threadTicks' }); const cpu = async () => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value * 1000;
  const t0 = await cpu(), wall = await sim(async () => { const { paint, releaseNoise } = await import('/src/world/materials.js'), { TABLE } = await import('/src/core/materials.js'), S = window.__sim, Q = S.engine.quality.tex, t = performance.now(); releaseNoise(); for (const [n, [base, rough, , tile, x = {}]] of Object.entries(TABLE)) if (!x.emissive) paint(n, { size: Math.max(128, Q * (x.res || 1)), tile, base, rough, normal: !!x.n && Q > 256, shade: x.n ? .3 : 0 }); return Math.round(performance.now() - t); }), used = Math.round(await cpu() - t0);
  ok('all textures under 1.2 s of script time', used > 50 && used < 1200, { cpuMs: used, wallMs: wall });
  // Measure: each material fills a small target twice, white vertex colours then red ones
  const seen = await sim(() => {
    const S = window.__sim, { THREE } = S, R = S.renderer, N = 48, rt = new THREE.WebGLRenderTarget(N, N, { colorSpace: THREE.SRGBColorSpace }), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 10); cam.position.z = 3; sc.background = new THREE.Color('#406080'); sc.add(new THREE.HemisphereLight('#cfe3f5', '#8a7a66', 1.15)); const sun = new THREE.DirectionalLight('#fff1da', 2.6); sun.position.set(1, 2, 3); sc.add(sun);
    const g = new THREE.PlaneGeometry(2, 2); const uv = g.attributes.uv; const mesh = new THREE.Mesh(g); sc.add(mesh); const px = new Uint8Array(N * N * 4), out = {};
    const paintAll = (r, gr, b) => { const c = new Uint8Array(4 * 4); for (let i = 0; i < 4; i++) c.set([r, gr, b, 255], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); };
    const read = () => { R.setRenderTarget(rt); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, N, N, px); R.setRenderTarget(null); let m = [0, 0, 0], s = 0; for (let i = 0; i < px.length; i += 4) for (let k = 0; k < 3; k++) m[k] += px[i + k]; m = m.map((v) => v / (N * N)); for (let i = 0; i < px.length; i += 4) s += Math.abs(px[i] + px[i + 1] + px[i + 2] - m[0] - m[1] - m[2]); return { m: m.map(Math.round), dev: +(s / (N * N * 3)).toFixed(2) }; };
    mesh.visible = false; const empty = read(); mesh.visible = true;
    for (const n of S.mats.names) { const mat = S.mats.get(n); mesh.material = mat; for (let i = 0; i < 4; i++) uv.setXY(i, i & 1 ? .8 : 0, i < 2 ? .8 : 0); uv.needsUpdate = true; paintAll(255, 255, 255); const a = read(); paintAll(255, 40, 40); const b = read(); out[n] = { m: a.m, dev: a.dev, red: b.m, type: mat.type.replace('Mesh', '').replace('Material', ''), map: !!mat.map, normal: !!mat.normalMap, tile: mat.userData.tile }; }
    rt.dispose(); return { empty, out };
  });
  const bad = []; for (const [n, v] of Object.entries(seen.out)) { const d = Math.max(...v.m.map((c, i) => Math.abs(c - seen.empty.m[i]))); if (d < 3) bad.push(n + ' looks like nothing was drawn'); if (Math.max(...v.m) < 8) bad.push(n + ' is black'); if (n !== 'emissive' && (!v.map || v.dev < .25)) bad.push(n + ' has no visible texture ' + v.dev); if (!(v.red[1] < v.m[1] - 1.5 || v.red[2] < v.m[2] - 1.5) && !['glass', 'chainlink'].includes(n)) bad.push(n + ' ignores vertex colours'); if (!(v.tile > 0)) bad.push(n + ' has no tile size'); }
  log('measured', Object.entries(seen.out).map(([n, v]) => `${n} ${v.type[0]}${v.normal ? 'n' : ''} ${v.m.join('/')} ±${v.dev}`).join(' | ')); ok('every material draws, has texture and takes vertex colours', !bad.length, bad);
  ok('sign pages resolve by name', await sim(() => { const S = window.__sim, p = S.signs.pages[0]; return S.mats.get(p.mat.name) === p.mat; }));
  // Seams: the step across the tile border must be no bigger than the biggest step somewhere inside the tile
  const seams = await sim(async () => { const { paint } = await import('/src/world/materials.js'), { TABLE } = await import('/src/core/materials.js'), out = []; for (const [n, [base, rough, , tile, x = {}]] of Object.entries(TABLE)) { if (x.emissive) continue; const N = 256, d = paint(n, { size: N, tile, base, rough, normal: false, shade: 0 }).albedo; for (const dir of [0, 1]) { const step = new Float64Array(N); for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const p = dir ? a * N + b : b * N + a, q = dir ? ((a + 1) % N) * N + b : b * N + (a + 1) % N; for (let c = 0; c < 4; c++) step[a] += Math.abs(d[p * 4 + c] - d[q * 4 + c]); } const inner = Math.max(...step.slice(0, N - 1)); if (step[N - 1] > inner * 1.25) out.push(`${n} ${dir ? 'v' : 'u'} ${(step[N - 1] / inner).toFixed(2)}`); } } return out; });
  ok('textures tile without a seam', !seams.length, seams);
  const programs = await sim(() => window.__sim.renderer.info.programs.length); log('shader programs', programs);
  // Changing quality in the settings repaints live and keeps the same material objects
  const swap = await sim(() => { const S = window.__sim, m = S.mats.get('brick'), was = S.engine.qualityName, info = () => [S.mats.get('brick').map.image.width, !!S.mats.get('brick').normalMap]; const a = info(); S.engine.setQuality(was === 'low' ? 'medium' : 'low'); S.step(3); const b = info(), mb = S.mats.stats().megabytes; S.engine.setQuality(was); S.step(3); return { a, b, c: info(), same: m === S.mats.get('brick'), mb }; });
  ok('quality switch repaints', swap.same && swap.a[0] !== swap.b[0] && swap.a[1] !== swap.b[1] && swap.a[0] === swap.c[0] && swap.a[1] === swap.c[1], swap);
  // Pictures
  for (const v of views) {
    const [kind, name] = v.split(':');
    const r = await sim(({ kind, name }) => {
      const S = window.__sim, G = S.gallery; const p = name ? G.at[name] : null; if (name && !p) return 'no such material ' + name;
      S.mats.setEnvironment(S.mats.environments[kind === 'indoor' ? 'indoor' : 'outdoor']); S.scene.background.set(kind === 'indoor' ? '#6d6a66' : '#a9c4da');
      if (kind === 'wall' || kind === 'indoor') G.look(14.85, 9.2, 24.5, 0, 0, 50); else if (kind === 'top') G.look(14.85, 14.1, 11.5, 0, 0, 50); else if (kind === 'mid') G.look(14.85, 7.8, 11.5, 0, 0, 50); else if (kind === 'low') G.look(14.85, 1.7, 11.5, 0, 0, 50); else if (kind === 'close') G.look(p[0], p[1] - .1, 2.6, 0, 0, 54); else if (kind === 'near') G.look(p[0] - .3, p[1] + .2, .75, 0, 0, 60);
      if (kind === 'floor') { if (!G.floor) { G.floor = new S.THREE.Group(); S.scene.add(G.floor); } G.floor.clear(); const k = new S.Kit(S, { noPhysics: true, chunk: [1e9, 1e9] }); k.boxMM(name, 100, -.3, 60, 160, 0, 120, {}); G.floor.add(k.group()); S.player.pos.set(130, 0, 112); S.camera.position.set(130, 1.65, 112); S.camera.rotation.set(-.3, .2, 0); S.camera.fov = 64; S.camera.updateProjectionMatrix(); S.camera.updateMatrixWorld(); }
      S.step(6); const t = S.engine.stats(); return `${t.calls} calls ${t.tris} tris ${t.textures} textures ${t.programs} programs`;
    }, { kind, name });
    log(v, r); await shot('mat-' + v.replace(':', '-'));
  }
};
