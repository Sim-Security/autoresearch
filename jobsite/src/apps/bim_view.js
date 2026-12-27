// The model viewport: one extra WebGL renderer for 3D / plan / walk, a 2D canvas for the section drawing and all annotation.
// Renders only when something changed. Everything is released in dispose().
import * as THREE from '../../vendor/three.js';
import { SYSTEMS, FLOOR } from './bim_l4_model.js';
import { points, boxOf, accessZones, between, canMove, neighbours } from './bim_clash.js';
import { elementGeometry, solidsGeometry } from './bim_mesh.js';
import { drawSection, tag } from './bim_section.js';
const RED = '#d92b1c', INK = '#15181a', HL = '#ffe100', BLUE = '#1d57cf';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const FULL_BOX = { x: [6, 48], y: [13.5, 18.05], z: [-.4, 15.4] };
export function createView(sim, host, model, cb) {
  const h = sim.ui.h;
  const glc = h('canvas', { class: 'bv-gl' }), ov = h('canvas', { class: 'bv-ov' }); host.append(glc, ov);
  let renderer = null; try { renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: false, powerPreference: 'low-power' }); renderer.setClearColor('#f3f4f2'); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; } catch (e) { console.warn('bim: no second WebGL context, section view only', e); }
  const scene = new THREE.Scene(), persp = new THREE.PerspectiveCamera(38, 1, .05, 220), ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100); scene.add(new THREE.HemisphereLight('#ffffff', '#b9b4aa', 2.1)); const sun = new THREE.DirectionalLight('#ffffff', 1.7); sun.position.set(-5, 9, 6); scene.add(sun); const fill = new THREE.DirectionalLight('#dfe8f2', .5); fill.position.set(6, -3, -7); scene.add(fill);
  const g = ov.getContext('2d'); let W = 1, H = 1, dpr = 1, dirty = true, dead = false, raf = 0;
  const v = {
    mode: '3d', edits: {}, selected: null, focusEls: null, group: null, layers: Object.fromEntries(Object.keys(SYSTEMS).map((k) => [k, k === 'framing' || k === 'ceiling' ? 'xray' : 'on'])), xray: false, zones: false, box: null, tool: null, X: 20.4, sec: { cz: 11.55, cy: 16.98, s: 100, oy: 0 }, inset: { t: 0, b: 0, l: 0 }, measure: [], markers: [], dims: [], scan: null, sectionScan: null, last: null, locked: false,
  };
  // ---- materials -------------------------------------------------------------
  const mats = {}; const lam = (k, color, o = {}) => (mats[k] ||= new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...o }));
  const ghost = new THREE.MeshBasicMaterial({ color: '#8d979c', transparent: true, opacity: .09, depthWrite: false, side: THREE.DoubleSide }), ghostWall = new THREE.MeshBasicMaterial({ color: '#c7b184', transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide }), hidden = new THREE.MeshBasicMaterial({ visible: false });
  const ink = new THREE.LineBasicMaterial({ color: '#1c2124', transparent: true, opacity: .62 }), pale = new THREE.LineBasicMaterial({ color: '#6b757a', transparent: true, opacity: .2, depthWrite: false }), slabInk = new THREE.LineBasicMaterial({ color: '#4b5157', transparent: true, opacity: .5 });
  const zoneMat = new THREE.MeshBasicMaterial({ color: HL, transparent: true, opacity: .26, depthWrite: false, side: THREE.DoubleSide }), zoneInk = new THREE.LineBasicMaterial({ color: '#8c7a00' }), hot = new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: .62, depthTest: false }), hotInk = new THREE.LineBasicMaterial({ color: RED, depthTest: false }), boxInk = new THREE.LineBasicMaterial({ color: BLUE });
  const items = new Map(), world = new THREE.Group(), extra = new THREE.Group(); scene.add(world, extra);
  const chain = (el, seen = new Set()) => { if (!el || seen.has(el.id)) return ''; seen.add(el.id); const e = v.edits[el.id] || {}; return `${el.id}${e.dx || 0},${e.dy || 0},${e.dz || 0},${e.hand || ''}${e.jogs ? JSON.stringify(e.jogs) : ''}` + (el.tie ? chain(model.byId.get(el.tie.to), seen) : '') + (el.also ? [...new Set(Object.values(el.also))].map((i) => chain(model.byId.get(i), seen)).join('') : '') + (el.flex ? chain(model.byId.get(el.connects[0]), seen) : ''); };
  function build() { for (const el of model.ELEMENTS) { const sig = chain(el); let it = items.get(el.id); if (it && it.sig === sig) continue; const geo = elementGeometry(model, v.edits, el); if (!it) { it = { el, mesh: new THREE.Mesh(geo.body, ghost), lines: new THREE.LineSegments(geo.edges, ink) }; it.mesh.userData.id = el.id; it.mesh.matrixAutoUpdate = it.lines.matrixAutoUpdate = false; world.add(it.mesh, it.lines); items.set(el.id, it); } else { it.mesh.geometry.dispose(); it.lines.geometry.dispose(); it.mesh.geometry = geo.body; it.lines.geometry = geo.edges; } it.sig = sig; } }
  function look(el) { // on | xray | off for one element right now
    const l = v.layers[el.sys]; if (l === 'off') return 'off'; if (el.kind === 'slab') return 'slab'; if (el.id === v.selected) return 'sel'; if (v.focusEls) return v.focusEls.has(el.id) ? 'on' : 'xray'; if (v.xray) return 'xray'; return l;
  }
  function paint() {
    for (const it of items.values()) {
      const el = it.el, s = look(el), col = SYSTEMS[el.sys].color; it.mesh.visible = it.lines.visible = s !== 'off'; if (s === 'off') continue;
      if (s === 'slab') { it.mesh.visible = false; it.lines.material = v.mode === 'walk' ? slabInk : pale; continue; }
      if (s === 'xray') { it.mesh.material = el.kind === 'ceiling' ? hidden : el.sys === 'framing' ? ghostWall : ghost; it.lines.material = pale; it.mesh.renderOrder = 2; if (v.focusEls && el.sys === 'framing') it.mesh.material = hidden; continue; }
      it.mesh.renderOrder = 0; it.lines.material = ink; it.mesh.material = s === 'sel' ? lam('sel', HL) : el.kind === 'light' ? lam('light', '#f4e4a2') : el.id === 'EA-1' || el.round ? lam('ea', '#7fa9dc') : el.kind === 'ceiling' ? ghost : lam(el.sys, col);
    }
    for (const c of extra.children.slice()) { c.geometry?.dispose(); extra.remove(c); }
    const put = (geo, m, l, order = 3) => { const a = new THREE.Mesh(geo.body, m); a.renderOrder = order; extra.add(a); if (l) { const b = new THREE.LineSegments(geo.edges, l); b.renderOrder = order + 1; extra.add(b); } };
    if (v.zones) { const z = []; for (const el of model.ELEMENTS) if (el.access && el.access !== 'above' && (!v.focusEls || v.focusEls.has(el.id))) for (const a of accessZones(model, v.edits, el)) z.push(a.solid); if (v.focusEls) for (const el of model.ELEMENTS) if (el.access === 'above' && v.focusEls.has(el.id)) for (const a of accessZones(model, v.edits, el)) z.push(a.solid); if (z.length) put(solidsGeometry(z), zoneMat, zoneInk); }
    if (v.group && v.mode !== 'section') { const S = v.group.items.filter((c) => c.box).map((c) => { const b = c.box; return { t: 'b', c: [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], u: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], h: [0, 1, 2].map((i) => Math.max(.012, Math.abs(b[i + 3] - b[i]) / 2)) }; }); if (S.length) put(solidsGeometry(S), hot, hotInk, 8); }
    if (v.scan) { const p = new THREE.BufferGeometry(), pos = [], col = []; const c = new THREE.Color(); for (const s of v.scan) { pos.push(s[0], s[1], s[2]); const d = Math.abs(s[3]); c.set(d > .025 ? RED : d > .013 ? '#c98a00' : '#1a8a4c'); col.push(c.r, c.g, c.b); } p.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); p.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); extra.add(new THREE.Points(p, mats.scan ||= new THREE.PointsMaterial({ size: 3 * dpr, sizeAttenuation: false, vertexColors: true }))); }
    if (v.box && v.tool === 'box') { const b = v.box; const geo = solidsGeometry([{ t: 'b', c: [(b.x[0] + b.x[1]) / 2, (b.y[0] + b.y[1]) / 2, (b.z[0] + b.z[1]) / 2], u: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], h: [(b.x[1] - b.x[0]) / 2 - .002, (b.y[1] - b.y[0]) / 2 - .002, (b.z[1] - b.z[0]) / 2 - .002] }]); extra.add(new THREE.LineSegments(geo.edges, boxInk)); geo.body.dispose(); }
    if (renderer) renderer.clippingPlanes = v.box && v.mode !== 'section' ? [[1, 0, 0, -v.box.x[0]], [-1, 0, 0, v.box.x[1]], [0, 1, 0, -v.box.y[0]], [0, -1, 0, v.box.y[1]], [0, 0, 1, -v.box.z[0]], [0, 0, -1, v.box.z[1]]].map(([a, b, c, d]) => new THREE.Plane(new THREE.Vector3(a, b, c), d)) : [];
  }
  // ---- cameras ---------------------------------------------------------------
  const orb = { t: new THREE.Vector3(24, 16.7, 10.6), th: -.62, ph: .92, r: 13 }, goal = { t: orb.t.clone(), th: orb.th, ph: orb.ph, r: orb.r }, plan = { x: 24, z: 9, s: 40 }, walk = { x: 13, z: 11.55, eye: 1.68, yaw: -Math.PI / 2, pitch: .32, mv: { f: 0, s: 0 } };
  function aim() {
    if (v.mode === 'plan') { const w = W / plan.s / 2, d = H / plan.s / 2; Object.assign(ortho, { left: -w, right: w, top: d, bottom: -d }); ortho.position.set(plan.x, 60, plan.z); ortho.up.set(0, 0, -1); ortho.lookAt(plan.x, 0, plan.z); ortho.updateProjectionMatrix(); ortho.updateMatrixWorld(); return ortho; }
    persp.aspect = W / H; persp.up.set(0, 1, 0);
    if (v.mode === 'walk') { persp.fov = W / H < .9 ? 82 : 66; persp.position.set(walk.x, FLOOR + walk.eye, walk.z); persp.rotation.order = 'YXZ'; persp.rotation.set(walk.pitch, walk.yaw, 0); }
    else { persp.fov = 38; const r = orb.r, s = Math.sin(orb.ph); persp.position.set(orb.t.x + Math.sin(orb.th) * s * r, orb.t.y + Math.cos(orb.ph) * r, orb.t.z + Math.cos(orb.th) * s * r); persp.lookAt(orb.t); }
    persp.updateProjectionMatrix(); persp.updateMatrixWorld(); return persp;
  }
  const fitPlan = () => { plan.s = clamp(Math.min(W / 13, H / 13), 14, 120); };
  // The drawing is centred in the part of the stage the tabs, the note and the slider leave free.
  function fitSection(z = 11.55, y = FLOOR + 3.47, w = 2.95, t = 1.9) { v.sec.cz = z; v.sec.cy = y; v.sec.oy = (v.inset.t - v.inset.b) / 2; v.sec.s = Math.min((W - 8) / w, Math.max(80, H - v.inset.t - v.inset.b) / t); }
  // ---- drawing ----------------------------------------------------------------
  const tmp = new THREE.Vector3(); const proj = (cam, p) => { tmp.set(p[0], p[1], p[2]).project(cam); return [(tmp.x + 1) * W / 2, (1 - tmp.y) * H / 2, tmp.z > -1 && tmp.z < 1]; };
  const bubble = (x, y, t) => { g.beginPath(); g.arc(x, y, 12, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); g.fillStyle = INK; g.font = '700 14px Barlow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + .5); };
  function cloud(x0, y0, x1, y1) { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.max(34, (x1 - x0) / 2 + 14), ry = Math.max(30, (y1 - y0) / 2 + 14), n = Math.max(10, Math.round((rx + ry) / 9)); g.strokeStyle = RED; g.lineWidth = 2.6; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, p = [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry], q = [cx + Math.cos(b) * rx, cy + Math.sin(b) * ry], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], r = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2 * 1.06, s = Math.atan2(p[1] - m[1], p[0] - m[0]); g.beginPath(); g.arc(m[0], m[1], r, s - .12, s + Math.PI + .12); g.stroke(); } }
  let secOut = null;
  function drawOverlay(cam) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if (v.mode === 'section') {
      const dims = v.dims.slice(); if (v.measure.length === 2 && v.last) dims.push({ p: v.last.p, q: v.last.q, text: v.last.text, bad: v.last.bad });
      secOut = drawSection(g, { model, edits: v.edits, X: v.X, W, H, T: v.sec, inset: v.inset, selected: v.selected, visible: (el) => v.layers[el.sys] !== 'off', zones: v.zones, scan: v.sectionScan, dims, beyond: v.beyond, under(px, py) { if (!v.group || v.showCloud === false) return; const hit = v.group.items.find((c) => c.box && c.box[0] - .08 <= v.X && c.box[3] + .08 >= v.X); if (hit) { const b = hit.box; cloud(px(b[2]), py(b[4]), px(b[5]), py(b[1])); } } }); tag(g, 'N', 14, H / 2, { font: '700 15px Barlow, sans-serif' }); tag(g, 'S', W - 14, H / 2, { font: '700 15px Barlow, sans-serif' });
      return;
    }
    if (v.mode !== 'walk') { for (const [n, x] of [['2', 9], ['3', 18], ['4', 27], ['5', 36], ['6', 45]]) { const a = proj(cam, [x, FLOOR, -1.6]), b = proj(cam, [x, FLOOR, 16.6]); if (!a[2] || !b[2]) continue; g.setLineDash([12, 4, 2, 4]); g.strokeStyle = '#8b9296'; g.lineWidth = 1; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]); bubble(b[0], b[1], n); } for (const [n, z] of [['A', 0], ['B', 9]]) { const a = proj(cam, [4.6, FLOOR, z]), b = proj(cam, [49.5, FLOOR, z]); if (!a[2] || !b[2]) continue; g.setLineDash([12, 4, 2, 4]); g.strokeStyle = '#8b9296'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]); bubble(a[0], a[1], n); bubble(b[0], b[1], n); } }
    if (v.mode === 'plan') for (const r of model.ROOMS) { const a = proj(cam, [(r.rect[0] + r.rect[2]) / 2, FLOOR, r.id === '4C-01' ? 12.62 : r.rect[3] - r.rect[1] < 4 ? r.rect[1] + .4 : (r.rect[1] + r.rect[3]) / 2]); if (r.id === '4C-01') a[0] = clamp(W / 2, proj(cam, [8, 0, 0])[0], proj(cam, [46, 0, 0])[0]); tag(g, r.id === '4C-01' ? r.name : r.id, a[0], a[1], { bg: '#ffffffd0' }); }
    v.markers.forEach((m) => { if (v.group && m.key !== v.group.key) return; const a = proj(cam, m.at); if (!a[2]) return; if (v.group) return; g.beginPath(); g.arc(a[0], a[1], m.n ? 13 : 7, 0, 7); g.fillStyle = m.done ? '#1a8a4c' : RED; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = '700 14px Barlow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.n || '', a[0], a[1] + .5); });
    if (v.group) { const c = v.group.worst, b = c.box || [...c.at, ...c.at]; const ps = []; for (const i of [0, 3]) for (const j of [1, 4]) for (const k of [2, 5]) { const x = clamp(b[i], c.at[0] - .5, c.at[0] + .5); ps.push(proj(cam, [x, b[j], b[k]])); } if (ps.every((p) => p[2])) cloud(clamp(Math.min(...ps.map((p) => p[0])), 0, W), clamp(Math.min(...ps.map((p) => p[1])), 0, H), clamp(Math.max(...ps.map((p) => p[0])), 0, W), clamp(Math.max(...ps.map((p) => p[1])), 0, H)); for (const id of [c.a, c.b]) { const at = near(id, c.at), a = proj(cam, at); if (a[2]) tag(g, id, clamp(a[0], 40, W - 40), clamp(a[1] + (id === c.a ? -46 : 50), 16, H - 14), { bg: '#fff', color: INK, font: '700 14px Barlow, sans-serif' }); } }
    if (v.selected && !v.group) { const a = proj(cam, near(v.selected, [v.X, 0, 0])); if (a[2]) tag(g, v.selected, clamp(a[0], 40, W - 40), clamp(a[1] - 24, 14, H - 14), { bg: HL, font: '700 14px Barlow, sans-serif' }); }
    if (v.measure.length) { for (const m of v.measure) { const a = proj(cam, m.p); g.strokeStyle = BLUE; g.lineWidth = 2; g.beginPath(); g.moveTo(a[0] - 8, a[1]); g.lineTo(a[0] + 8, a[1]); g.moveTo(a[0], a[1] - 8); g.lineTo(a[0], a[1] + 8); g.stroke(); } if (v.last) { const a = proj(cam, v.last.p), b = proj(cam, v.last.q); g.strokeStyle = v.last.bad ? RED : BLUE; g.lineWidth = 3; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); tag(g, v.last.text, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 16, { color: v.last.bad ? RED : BLUE, font: '700 14px Barlow, sans-serif' }); } }
  }
  const near = (id, at) => { const el = model.byId.get(id); if (!el) return at; if (el.box) { const b = boxOf(model, v.edits, el); return [0, 1, 2].map((i) => clamp(at[i] || b[i], b[i] - b[i + 3] / 2, b[i] + b[i + 3] / 2)); } const p = points(model, v.edits, el); let best = p[0], d = 1e9; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1; const t = clamp(((at[0] - a[0]) * ab[0] + ((at[1] || a[1]) - a[1]) * ab[1] + ((at[2] || a[2]) - a[2]) * ab[2]) / L, 0, 1), q = [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t], e = Math.hypot(q[0] - at[0], (at[1] ? q[1] - at[1] : 0), (at[2] ? q[2] - at[2] : 0)); if (e < d) { d = e; best = q; } } return best; };
  function render() { const cam = aim(); if (renderer) { glc.style.visibility = v.mode === 'section' ? 'hidden' : 'visible'; if (v.mode !== 'section') renderer.render(scene, cam); } drawOverlay(cam); }
  let prev = performance.now();
  function loop(now) {
    if (dead) return; raf = requestAnimationFrame(loop); const dt = Math.min(.06, (now - prev) / 1000); prev = now; const k = sim.state.get('settings.reducedMotion') ? 1 : 1 - Math.exp(-dt * 9);
    if (v.mode === '3d') { const d = goal.t.distanceTo(orb.t) + Math.abs(goal.th - orb.th) + Math.abs(goal.ph - orb.ph) + Math.abs(goal.r - orb.r); if (d > .002) { orb.t.lerp(goal.t, k); orb.th += (goal.th - orb.th) * k; orb.ph += (goal.ph - orb.ph) * k; orb.r += (goal.r - orb.r) * k; dirty = true; } }
    if (v.mode === 'walk' && (walk.mv.f || walk.mv.s)) { const s = 2.1 * dt, sy = Math.sin(walk.yaw), cy = Math.cos(walk.yaw); walk.x = clamp(walk.x + (-sy * walk.mv.f + cy * walk.mv.s) * s, 6.4, 47.6); walk.z = clamp(walk.z + (-cy * walk.mv.f - sy * walk.mv.s) * s, .6, 12.6); dirty = true; }
    if (dirty) { dirty = false; render(); }
  }
  function resize() { const r = host.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return; const first = W === 1; W = Math.round(r.width); H = Math.round(r.height); dpr = Math.min(2, devicePixelRatio || 1); ov.width = W * dpr; ov.height = H * dpr; ov.style.width = W + 'px'; ov.style.height = H + 'px'; if (renderer) { renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); } fitSection(v.sec.cz, v.sec.cy, v.sec.w || 2.95, v.sec.t || 1.9); if (first) fitPlan(); dirty = true; }
  const ro = new ResizeObserver(resize); ro.observe(host);
  // ---- pointer input -----------------------------------------------------------
  const ptr = new Map(); let gest = null; const ray = new THREE.Raycaster();
  const pos = (e) => { const r = ov.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function pick(x, y) {
    if (v.mode === 'section') { if (!secOut) return null; let best = null, score = 1e9; for (const q of secOut.hits) { const b = q.bb, m = 7; if (x < b[0] - m || x > b[2] + m || y < b[1] - m || y > b[3] + m) continue; let d = 0; if (q.s.t === 'o') d = Math.max(0, Math.hypot(x - (b[0] + b[2]) / 2, y - (b[1] + b[3]) / 2) - (b[2] - b[0]) / 2); if (q.s.t === 'l') { const p = [secOut.px(q.s.a[0]), secOut.py(q.s.a[1])], e = [secOut.px(q.s.b[0]), secOut.py(q.s.b[1])], l = (e[0] - p[0]) ** 2 + (e[1] - p[1]) ** 2 || 1, t = clamp(((x - p[0]) * (e[0] - p[0]) + (y - p[1]) * (e[1] - p[1])) / l, 0, 1); d = Math.max(0, Math.hypot(x - p[0] - t * (e[0] - p[0]), y - p[1] - t * (e[1] - p[1])) - q.s.r * v.sec.s); } if (d > m) continue; const area = (b[2] - b[0]) * (b[3] - b[1]); const sc = d * 60 + Math.sqrt(area) + (q.cut ? 0 : 900) - (q.id === v.selected ? 40 : 0); if (sc < score) { score = sc; best = q; } } return best && { id: best.id, p: [v.X, v.sec.cy + (H / 2 + v.sec.oy - y) / v.sec.s, v.sec.cz + (x - W / 2) / v.sec.s] }; }
    ray.setFromCamera(new THREE.Vector2(x / W * 2 - 1, 1 - y / H * 2), aim()); const L = []; for (const it of items.values()) if (it.mesh.visible && !['xray', 'slab', 'off'].includes(look(it.el))) L.push(it.mesh); const b = v.box; for (const c of ray.intersectObjects(L, false)) { const p = c.point; if (b && (p.x < b.x[0] || p.x > b.x[1] || p.y < b.y[0] || p.y > b.y[1] || p.z < b.z[0] || p.z > b.z[1])) continue; return { id: c.object.userData.id, p: [p.x, p.y, p.z] }; } return null;
  }
  ov.addEventListener('pointerdown', (e) => {
    e.preventDefault(); try { ov.setPointerCapture(e.pointerId); } catch { /* synthetic */ } const p = pos(e); ptr.set(e.pointerId, p); v.touched = true;
    if (ptr.size === 1) { gest = { start: p, last: p, moved: 0, pan: e.button === 2 || e.shiftKey, t: performance.now() }; if (v.mode === 'section' && v.selected && !v.locked && v.tool !== 'measure') { const q = pick(p[0], p[1]); if (q?.id === v.selected) { const el = model.byId.get(v.selected), o = v.edits[el.id] || {}; gest.drag = { el, y: canMove(el, 1), z: canMove(el, 2), dy: o.dy || 0, dz: o.dz || 0, from: p }; } } }
    else if (ptr.size === 2) { const [a, b] = [...ptr.values()]; gest = { two: true, d: Math.hypot(a[0] - b[0], a[1] - b[1]), c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], moved: 99 }; }
  });
  ov.addEventListener('pointermove', (e) => {
    if (!ptr.has(e.pointerId) || !gest) return; const p = pos(e); ptr.set(e.pointerId, p);
    if (gest.two && ptr.size >= 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; zoom(d / gest.d, c); panBy(c[0] - gest.c[0], c[1] - gest.c[1]); gest.d = d; gest.c = c; return; }
    const dx = p[0] - gest.last[0], dy = p[1] - gest.last[1]; gest.last = p; gest.moved += Math.abs(dx) + Math.abs(dy); if (gest.moved < 6) return;
    if (gest.drag) { const q = gest.drag, snap = (m) => Math.round(m * 100) / 100, mx = (p[0] - q.from[0]) / v.sec.s, my = -(p[1] - q.from[1]) / v.sec.s; cb.onDrag?.(q.el.id, { dy: q.y ? snap(q.dy + my) : q.dy, dz: q.z ? snap(q.dz + mx) : q.dz }); return; }
    if (v.mode === '3d' && !gest.pan) { goal.th -= dx * .0075; goal.ph = clamp(goal.ph - dy * .0065, .06, 2.7); orb.th = goal.th; orb.ph = goal.ph; dirty = true; }
    else if (v.mode === 'walk') { walk.yaw += dx * .0052; walk.pitch = clamp(walk.pitch + dy * .0045, -1.1, 1.4); dirty = true; } else panBy(dx, dy);
  });
  const up = (e) => { if (!ptr.has(e.pointerId)) return; const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); const q = gest; if (ptr.size === 0) gest = null; else { const [r] = ptr.values(); gest = { start: r, last: r, moved: 99 }; } if (e.type === 'pointerup' && q && !q.two && q.moved < 8) tap(p[0], p[1]); else if (q?.drag) cb.onDragEnd?.(q.drag.el.id); };
  ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up); ov.addEventListener('contextmenu', (e) => e.preventDefault());
  ov.addEventListener('wheel', (e) => { e.preventDefault(); v.touched = true; zoom(Math.exp(-e.deltaY * .0012), pos(e)); }, { passive: false });
  function panBy(dx, dy) { if (v.mode === '3d') { const s = orb.r / H * .72, r = new THREE.Vector3().setFromMatrixColumn(persp.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(persp.matrixWorld, 1); goal.t.addScaledVector(r, -dx * s).addScaledVector(u, dy * s); goal.t.x = clamp(goal.t.x, 5, 49); goal.t.y = clamp(goal.t.y, 13, 19); goal.t.z = clamp(goal.t.z, -1, 16); orb.t.copy(goal.t); } else if (v.mode === 'plan') { plan.x = clamp(plan.x - dx / plan.s, 5, 49); plan.z = clamp(plan.z - dy / plan.s, -2, 17); } else if (v.mode === 'section') { v.sec.cz = clamp(v.sec.cz - dx / v.sec.s, 0, 15.5); v.sec.cy = clamp(v.sec.cy + dy / v.sec.s, FLOOR, 18); } dirty = true; }
  function zoom(f, c) { if (v.mode === '3d') { goal.r = clamp(goal.r / f, 1.2, 46); orb.r = goal.r; } else if (v.mode === 'plan') plan.s = clamp(plan.s * f, 7, 260); else if (v.mode === 'section') { const s = clamp(v.sec.s * f, 24, 700), z = v.sec.cz + (c[0] - W / 2) / v.sec.s, mid = H / 2 + v.sec.oy, y = v.sec.cy + (mid - c[1]) / v.sec.s; v.sec.cz = z - (c[0] - W / 2) / s; v.sec.cy = y - (mid - c[1]) / s; v.sec.s = s; } else walk.eye = clamp(walk.eye * f, 1.2, 4); dirty = true; }
  function tap(x, y) {
    if (v.tool !== 'measure' && v.mode !== 'section' && !v.group) for (const m of v.markers) { const a = proj(aim(), m.at); if (a[2] && Math.hypot(a[0] - x, a[1] - y) < 20) { cb.onMarker?.(m.key); return; } }
    const q = pick(x, y);
    if (v.tool === 'measure') { if (!q) { v.measure = []; v.last = null; cb.onMeasure?.(null); dirty = true; return; } if (v.measure.length > 1) { v.measure = []; v.last = null; } v.measure.push(q); if (v.measure.length === 2) { const [a, b] = v.measure; if (a.id === b.id) { const d = Math.hypot(...a.p.map((k, i) => k - b.p[i])); v.last = { p: a.p, q: b.p, text: `${Math.round(d * 1000)} mm`, a: a.id, b: b.id, same: true, mm: Math.round(d * 1000) }; } else { const r = between(model, v.edits, a.id, b.id); const mm = Math.round(r.s * 1000); v.last = { p: r.p, q: r.q, text: mm < 0 ? `overlap ${-mm}` : `clear ${mm}`, bad: mm < 0, a: a.id, b: b.id, mm }; } } cb.onMeasure?.(v.last, v.measure); dirty = true; return; }
    cb.onPick?.(q?.id || null, q?.p);
  }
  // ---- public ------------------------------------------------------------------
  Object.defineProperties(v, Object.getOwnPropertyDescriptors({
    dirty() { dirty = true; }, paint() { paint(); dirty = true; }, get size() { return [W, H]; }, walk, get hits() { return secOut?.hits || []; }, project: (p) => (v.mode === 'section' ? [secOut.px(p[2]), secOut.py(p[1])] : proj(aim(), p)),
    setEdits(e) { v.edits = e; build(); paint(); dirty = true; },
    setMode(m) { if (!renderer && m !== 'section') { sim.ui.toast('This phone cannot open a second 3D view. The section view still works.', { kind: 'warn' }); m = 'section'; } v.mode = m; if (m === 'plan') { plan.x = v.X; } if (m === 'walk') { walk.x = clamp(v.X - 3, 7, 46); walk.z = 11.55; } paint(); dirty = true; cb.onMode?.(m); },
    select(id) { v.selected = id; paint(); dirty = true; },
    setX(x) { v.X = clamp(x, 6.2, 47.8); dirty = true; cb.onX?.(v.X); },
    // point the current view at something. at [x,y,z], els ids to keep solid, span = metres to show
    focus({ at, els, group = null, span = 2.6, solid = false }) { v.focusEls = els && !solid ? new Set(els) : null; v.group = group; if (at) { v.setX(at[0]); if (v.mode === 'section') { const inC = at[2] > 10.1 && at[2] < 13; fitSectionTo(inC ? 11.55 : at[2], at[1] < FLOOR + 2.6 ? FLOOR + 2.1 : FLOOR + 3.47, at[1] < FLOOR + 2.6 ? 4.2 : 2.95, at[1] < FLOOR + 2.6 ? 4.4 : 1.9); } goal.t.set(at[0], at[1], at[2]); goal.r = span * (W / H < 1 ? 2.1 / Math.max(.75, W / H) : 1.9); const low = at[1] < FLOOR + 2.95; goal.ph = low ? 1.86 : 1.02; goal.th = at[2] < 10 ? -.75 : -.55; plan.x = at[0]; plan.z = at[2]; plan.s = clamp(Math.min(W, H * 1.15) / (span * 2.1), 40, 260); } paint(); dirty = true; },
    setInset(t, b, l) { const o = v.inset; if (o.t === t && o.b === b && o.l === l) return; v.inset = { t, b, l }; dirty = true; if (o.t === t && o.b === b) return; fitSection(v.sec.cz, v.sec.cy, v.sec.w || 2.95, v.sec.t || 1.9); dirty = true; },
    clearFocus() { v.focusEls = null; v.group = null; paint(); dirty = true; },
    // Swing the 3D camera: th = heading, ph = angle from straight down over the top, r = distance
    look(at, th, ph, r) { goal.t.set(...at); goal.th = th; goal.ph = ph; goal.r = r * (W / H < 1 ? 1.35 : 1); dirty = true; },
    home() { goal.t.set(24, 16.5, 9.6); goal.th = W / H < 1 ? -.95 : -.62; goal.ph = .95; goal.r = W / H < 1 ? 21 : 15; plan.x = 24; plan.z = 8.4; fitPlan(); fitSectionTo(11.55, FLOOR + 3.47, 2.95, 1.9); dirty = true; },
    along() { goal.t.set(23, 16.9, 11.5); goal.th = -1.32; goal.ph = 1.18; goal.r = W / H < 1 ? 24 : 17; dirty = true; },
    snap() { orb.t.copy(goal.t); orb.th = goal.th; orb.ph = goal.ph; orb.r = goal.r; dirty = true; },
    fitSectionTo, setBox(b) { v.box = b; paint(); dirty = true; }, setTool(t) { v.tool = t; v.measure = []; v.last = null; paint(); dirty = true; },
    neighbours: (id) => neighbours(model, v.edits, id),
    // Viewpoint thumbnail of a clash group, copied straight off the GL canvas
    thumb(group, w = 168, hh = 112) { const c = h('canvas', { width: w, height: hh, class: 'bim-thumb' }); if (!renderer) return c; const keep = { focus: v.focusEls, group: v.group, mode: v.mode, sel: v.selected, t: orb.t.clone(), th: orb.th, ph: orb.ph, r: orb.r, box: v.box, tool: v.tool }; v.mode = '3d'; v.focusEls = group.els; v.group = group; v.selected = null; v.box = null; v.tool = null; paint(); const at = group.worst.at, low = at[1] < FLOOR + 2.95; orb.t.set(at[0], at[1], at[2]); orb.r = 4.6; orb.ph = low ? 1.86 : 1.02; orb.th = at[2] < 10 ? -.75 : -.55; const cam = aim(); cam.aspect = w / hh; cam.updateProjectionMatrix(); renderer.setPixelRatio(1); renderer.setSize(w * 2, hh * 2, false); renderer.render(scene, cam); c.getContext('2d').drawImage(glc, 0, 0, w, hh); Object.assign(v, { focusEls: keep.focus, group: keep.group, mode: keep.mode, selected: keep.sel, box: keep.box, tool: keep.tool }); orb.t.copy(keep.t); orb.th = keep.th; orb.ph = keep.ph; orb.r = keep.r; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); paint(); dirty = true; return c; },
    renderNow() { v.snap(); dirty = false; render(); },
    dispose() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); for (const it of items.values()) { it.mesh.geometry.dispose(); it.lines.geometry.dispose(); } for (const c of extra.children) c.geometry?.dispose(); for (const m of [...Object.values(mats), ghost, ghostWall, hidden, ink, pale, slabInk, zoneMat, zoneInk, hot, hotInk, boxInk]) m.dispose(); if (renderer) { renderer.dispose(); renderer.forceContextLoss(); } glc.remove(); ov.remove(); },
  }));
  function fitSectionTo(z, y, w, t) { v.sec.w = w; v.sec.t = t; fitSection(z, y, w, t); dirty = true; }
  resize(); v.setEdits({}); v.home(); v.snap(); raf = requestAnimationFrame(loop);
  return v;
}
