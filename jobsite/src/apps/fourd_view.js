// The model stage: its own small WebGL renderer, one camera, and a 2D canvas on top for notes.
// Every piece is one instance with its own arrival and removal days, so moving through time only changes a uniform. Nothing is rebuilt while you scrub.
// It draws only when something changed, and gives everything back in dispose().
import * as THREE from '../../vendor/three.js';
import { SITE, GRADE, GRID } from '../config.js';
import { buildPieces, workFront, WORK, LOOK, MO, FLOOR_Y, LV_NAMES, HOLE, HOLE_Y, PIT_Y, BOARD, CRANE } from './fourd_model.js';
import { dayNum } from './schedule/cpm.js';

export const DAY0 = dayNum('2025-01-01');
const INK = '#15181a', RED = '#d92b1c', HL = '#ffe100', BLUE = '#1d57cf';
const { sin, cos, PI, max, min, hypot, floor, round, abs, atan2 } = Math, clamp = (v, a, b) => max(a, min(b, v));
const hash = (n) => { const s = sin(n * 12.9898 + 4.137) * 43758.5453; return s - floor(s); };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mixc = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);

// ------------------------------------------------------------------ shader: time, floors, colour, pencil edges
const VERT = `
attribute vec3 iP; attribute vec3 iS; attribute vec4 iQ; attribute vec4 iC; attribute vec4 iW; attribute vec4 iT; attribute vec4 iU; attribute vec4 iM;
uniform float uT, uVar, uCut, uEx, uSel, uTrade, uGlow, uGhost, uSlew, uReach, uDrop, uCar; uniform vec2 uAxis;
varying vec3 vCol; varying vec3 vGlow; varying vec2 vF; varying vec2 vZ; varying float vKind; varying float vUp;
vec3 f4N;
float f4on(vec4 t){ return smoothstep(t.x, t.y, uT) * (1. - smoothstep(t.z, t.w, uT)); }
vec3 f4rot(vec3 v){ return v + 2. * cross(iQ.xyz, cross(iQ.xyz, v) + iQ.w * v); }
vec3 f4pos(){
  vec4 tm = uVar < .5 ? iT : iU; float k = f4on(tm), lv = iM.z, grp = floor(iM.w / 10. + .001), mo = iM.w - grp * 10.;
  if (uGhost > .5) { float a = f4on(iT), b = f4on(iU); k = uGhost < 1.5 ? step(.5, b) * step(a, .5) : step(.5, a) * step(b, .5); if (iW.a > .4) k = 0.; mo = 4.; }
  float c = lv < -.5 ? 1. : clamp(uCut + 1. - lv, 0., 1.); vec3 q = position * iS;
  if (mo < .5) q.y = (position.y + .5) * iS.y * k - .5 * iS.y; else if (mo < 1.5) q.y += (1. - k) * (1. - k) * 7.; else if (mo < 2.5) q.x = (position.x + .5) * iS.x * k - .5 * iS.x; else if (mo < 3.5) q.z = (position.z + .5) * iS.z * k - .5 * iS.z; else { k = smoothstep(.35, .9, k); q *= k; }
  if (mo > .5 && mo < 1.5) q.xz *= smoothstep(0., .3, k);
  f4N = f4rot(normalize(normal / max(iS, vec3(.02)) * min(iS.x, min(iS.y, iS.z)) + normal * .0001)); vec3 p = f4rot(q);
  if (grp > .5 && grp < 4.5) { vec3 o = iP; if (grp > 1.5) o.x += uReach; if (grp > 2.5 && grp < 3.5) o.y -= uDrop; if (grp > 3.5) { p.y = p.y * uDrop; o.y -= uDrop * .5; } o += p; float s = sin(uSlew), cc = cos(uSlew); vec2 d = o.xz - uAxis; o.xz = uAxis + vec2(d.x * cc + d.y * s, d.y * cc - d.x * s); f4N.xz = vec2(f4N.x * cc + f4N.z * s, f4N.z * cc - f4N.x * s); p = o; }
  else p += iP;
  if (grp > 4.5) p.y += uCar * (1. + uEx / 4.5);
  if (lv > -.5) p.y += lv * uEx + (1. - c) * 9.;
  // colour: full strength while it is being worked on, then it settles back to card
  float live = step(tm.x, uT) * step(uT, tm.y + 1.5), out_ = step(tm.z, uT), settle = smoothstep(tm.y + 1., tm.y + 16., uT); vec3 done = pow(iC.rgb, vec3(2.2)), work = pow(iW.rgb, vec3(2.2)); vCol = mix(work, done, settle * (1. - out_)); vGlow = vec3(0.);
  if (iW.a > .99) vCol = done;
  float f = floor(iM.y / 100. + .001), crit = uVar < .5 ? mod(f, 2.) : floor(f / 2.), tr = iM.y - f * 100.;
  if (crit > .5 && live > .5 && uGlow > .5) { vCol = mix(vCol, vec3(.62, .03, .012), .72); vGlow = vec3(.34, .012, .004); }
  if (uTrade > -.5 && abs(tr - uTrade) > .5 && uGhost < .5) { vCol = mix(vCol, vec3(.86), .82); vGlow *= 0.; }
  if (uSel > -.5 && abs(iM.x - uSel) < .5) { vCol = vec3(1., .72, .0); vGlow = vec3(.2, .13, 0.); }
  if (uGhost > .5) vCol = uGhost < 1.5 ? vec3(.75, .03, .015) : vec3(.02, .35, .12);
  vKind = floor(iC.a * 255. + .5); vec3 an = abs(normal); vZ = an.x > .7 ? iS.zy : an.y > .7 ? iS.xz : iS.xy; vF = uv * vZ; if (vKind > 99.5) { vKind -= 100.; vZ = vec2(1e4, vZ.y); } vUp = f4N.y;
  if (vKind > 8.5) { vKind = 7.; if (position.y > .27 && uGhost < .5) vCol = uTrade > -.5 && abs(tr - uTrade) > .5 ? vec3(.8) : vec3(.95, .68, .06); }
  if (k <= .002 || c <= .002) return vec3(0., -9e4, 0.);
  return p; }
`;
const FRAG = `
varying vec3 vCol; varying vec3 vGlow; varying vec2 vF; varying vec2 vZ; varying float vKind; varying float vUp; uniform float uInk;
float f4bar(float x, float period, float w, float fw){ float d = abs(fract(x / period) - .5) * period; float a = 1. - smoothstep(w - fw * .5, w + fw * .5, d); return mix(a, 2. * w / period, smoothstep(period * .3, period * .7, fw)); }
vec3 f4color(){ vec3 c = vCol; vec2 fw = max(fwidth(vF), vec2(1e-4)); float side = 1. - step(.5, abs(vUp));
  if (vKind > 1.5 && vKind < 2.5) c *= 1. - .42 * f4bar(vF.x, .62, .09, fw.x) * side;
  else if (vKind > 2.5 && vKind < 3.5) c = mix(c * 1.35, c * .5, max(f4bar(vF.x, .9, .1, fw.x), f4bar(vF.y, .9, .1, fw.y)));
  else if (vKind > 4.5 && vKind < 5.5) { float w = f4bar(vF.x + 1.5, 3., .95, fw.x) * f4bar(vF.y + .2, 3.5, .85, fw.y) * side; c = mix(c, vec3(.36, .44, .5), w * .75); }
  else if (vKind > 5.5 && vKind < 6.5) c *= 1. - .16 * f4bar(vF.y + .3 * sin(vF.x * .35), 1.05, .2, fw.y) * side;
  else if (vKind > 7.5 && vKind < 8.5) c = mix(c, c * .62, f4bar(vF.x + vF.y, 1.8, .3, fw.x + fw.y));
  return c; }
float f4edge(){ if (vKind > 3.5 && vKind < 4.5) return 0.; vec2 fw = max(fwidth(vF), vec2(1e-5)), e = min(vF, vZ - vF) / fw, n = vZ / fw; float a = (1. - smoothstep(.35, 1.15, e.x)) * smoothstep(3., 9., n.x), b = (1. - smoothstep(.35, 1.15, e.y)) * smoothstep(3., 9., n.y); return max(a, b) * (vKind > 6.5 ? .35 : 1.); }
`;
const patch = (mat, U, depth) => { mat.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT);
  if (depth) { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = f4pos();'); return; }
  s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 f4p = f4pos(); vec3 objectNormal = f4N;').replace('#include <begin_vertex>', 'vec3 transformed = f4p;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG).replace('#include <color_fragment>', 'diffuseColor.rgb = f4color();').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vGlow + (vKind > 3.5 && vKind < 4.5 ? vCol * .8 : vec3(0.));').replace('#include <opaque_fragment>', 'outgoingLight *= 1. - f4edge() * uInk;\n#include <opaque_fragment>'); };
mat.customProgramCacheKey = () => 'f4' + (depth ? 'd' : ''); return mat; };

/** A growable set of instances of one shape. */
function batch(base, cap) {
  const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, base.attributes[k]);
  const A = { iP: new Float32Array(cap * 3), iS: new Float32Array(cap * 3), iQ: new Float32Array(cap * 4), iC: new Uint8Array(cap * 4), iW: new Uint8Array(cap * 4), iT: new Float32Array(cap * 4), iU: new Float32Array(cap * 4), iM: new Float32Array(cap * 4) };
  for (const k in A) g.setAttribute(k, new THREE.InstancedBufferAttribute(A[k], A[k].length / cap, k === 'iC' || k === 'iW')); g.instanceCount = 0;
  return { g, A, cap, n: 0, items: [], touch() { for (const k in A) g.attributes[k].needsUpdate = true; g.instanceCount = this.n; } };
}
/** Little person of the model shop: a tapered body and a hard hat. 1.8 m, feet at y = -.5 of a unit cube. */
function personGeometry() {
  const pos = [], nor = [], uv = [], idx = []; const add = (geo, m) => { geo.applyMatrix4(m); const at = pos.length / 3; pos.push(...geo.attributes.position.array); nor.push(...geo.attributes.normal.array); uv.push(...geo.attributes.uv.array); for (const i of geo.index ? geo.index.array : Array.from({ length: geo.attributes.position.count }, (_, i) => i)) idx.push(at + i); geo.dispose(); };
  add(new THREE.CylinderGeometry(.42, .26, .76, 7, 1), new THREE.Matrix4().makeTranslation(0, -.12, 0)); add(new THREE.SphereGeometry(.24, 7, 5), new THREE.Matrix4().compose(new THREE.Vector3(0, .39, 0), new THREE.Quaternion(), new THREE.Vector3(1.15, .5, 1.15)));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}

// ------------------------------------------------------------------ the board the model stands on: a printed site plan
function planTexture(K) {
  const [x0, z0, x1, z1] = BOARD, c = document.createElement('canvas'); c.width = round((x1 - x0) * K); c.height = round((z1 - z0) * K); const g = c.getContext('2d'); g.fillStyle = '#ece9e0'; g.fillRect(0, 0, c.width, c.height); g.scale(K, K); g.translate(-x0, -z0);
  const line = (pts, w = .12, col = '#8b9195', dash = []) => { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); g.setLineDash([]); }, rect = (r, col, stroke) => { g.fillStyle = col; g.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); if (stroke) line([[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]], [r[0], r[1]]], .16, stroke); };
  const text = (t, x, z, s, col = '#6e757a', a = 0, al = 'center') => { g.save(); g.translate(x, z); g.rotate(a); g.fillStyle = col; g.font = `600 ${s}px "Barlow Condensed", sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, 0, 0); g.restore(); };
  for (let i = 0; i < 12; i++) { g.strokeStyle = '#dcd8cc'; g.lineWidth = .12; g.beginPath(); for (let x = x0; x <= x1; x += 4) { const z = z0 + i * 12 + sin(x * .045 + i * .8) * 4.5 + cos(x * .021 - i) * 3; x === x0 ? g.moveTo(x, z) : g.lineTo(x, z); } g.stroke(); }
  rect([x0, 74, x1, z1], '#dcdcd6'); line([[x0, 74], [x1, 74]], .2); line([[x0, 76.2], [x1, 76.2]], .14, '#a9aeb0', [2, 1.4]);
  rect(SITE.apron, '#dfdbcf', '#a9a69a'); rect(SITE.roadIn, '#dfdbcf', '#a9a69a'); rect(SITE.roadOut, '#dfdbcf', '#a9a69a'); rect([-3, 40.6, 60, 45.4], '#dfdbcf'); rect(SITE.laydown, '#e7e3d6', '#b1ac9c'); g.save(); g.beginPath(); g.rect(SITE.laydown[0], SITE.laydown[1], SITE.laydown[2] - SITE.laydown[0], SITE.laydown[3] - SITE.laydown[1]); g.clip(); for (let i = -30; i < 60; i += 3) line([[i, 69], [i + 22, 47]], .07, '#cbc6b6'); g.restore(); rect(SITE.trailers, '#e7e5dd', '#b1ac9c');
  line([[SITE.bounds[0], SITE.bounds[1]], [SITE.bounds[2], SITE.bounds[1]], [SITE.bounds[2], SITE.bounds[3]], [SITE.bounds[0], SITE.bounds[3]], [SITE.bounds[0], SITE.bounds[1]]], .16, '#8b9195', [1.6, .7, .3, .7]);
  GRID.x.forEach((x, i) => { line([[x, 1], [x, 46.3]], .09, '#8b9195', [2.4, .6, .4, .6]); g.beginPath(); g.arc(x, 47.8, 1.5, 0, 7); g.fillStyle = '#fbfaf5'; g.fill(); g.lineWidth = .16; g.strokeStyle = '#4b5157'; g.stroke(); text(GRID.xNames[i], x, 47.9, 2.1, '#2c3338'); });
  GRID.z.forEach((z, i) => { line([[53, z], [66.2, z]], .09, '#8b9195', [2.4, .6, .4, .6]); g.beginPath(); g.arc(67.7, z, 1.5, 0, 7); g.fillStyle = '#fbfaf5'; g.fill(); g.lineWidth = .16; g.strokeStyle = '#4b5157'; g.stroke(); text(GRID.zNames[i], 67.7, z + .1, 2.1, '#2c3338'); });
  const crane = SITE.towerCrane; g.beginPath(); g.setLineDash([2, 1.2]); g.arc(crane.x, crane.z, 58, 0, 7); g.strokeStyle = '#c9a22e'; g.lineWidth = .16; g.stroke(); g.setLineDash([]);
  text('Laydown', 28, 70.6, 2.4); text('Gate A, in', -6.5, 71.4, 1.9); text('Gate B, out', 63, 71.4, 1.9); text('Site offices', 82, 44, 2); text('Steel wing', 85.5, 13.6, 2.2); text('Future parkade', -32, -16.6, 2.4); text('Riverbend General Hospital, operating', 27, -25, 1.9); text('Tower crane reach, 58 m', 95, 65.5, 1.5, '#a5831f');
  g.save(); g.translate(-50, 60); g.strokeStyle = '#4b5157'; g.lineWidth = .25; g.beginPath(); g.arc(0, 0, 3.4, 0, 7); g.stroke(); g.fillStyle = '#4b5157'; g.beginPath(); g.moveTo(0, -4.8); g.lineTo(1.3, 2.4); g.lineTo(0, 1.2); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, -4.8); g.lineTo(-1.3, 2.4); g.lineTo(0, 1.2); g.closePath(); g.stroke(); g.restore(); text('N', -50, 53.2, 2.6, '#4b5157');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.onUpdate = () => { t.onUpdate = null; c.width = c.height = 0; }; return t; // on the graphics card now, so the phone need not keep the drawing too
}
function boardGroup(keep, K) {
  const [x0, z0, x1, z1, yb] = BOARD, grp = new THREE.Group(), r = (s, a) => { s.moveTo(a[0], a[1]); s.lineTo(a[2], a[1]); s.lineTo(a[2], a[3]); s.lineTo(a[0], a[3]); s.closePath(); return s; };
  const shape = r(new THREE.Shape(), [x0, z0, x1, z1]); shape.holes.push(r(new THREE.Path(), HOLE), r(new THREE.Path(), SITE.pit), r(new THREE.Path(), [SITE.pitRamp[0], SITE.pitRamp[1] - .01, SITE.pitRamp[2], SITE.pitRamp[3]]));
  // the pit and its ramp share an edge, so the ramp is cut as its own hole a hair away from the pit
  const top = new THREE.ShapeGeometry(shape), p = top.attributes.position, uv = top.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getY(i); uv.setXY(i, (x - x0) / (x1 - x0), 1 - (z - z0) / (z1 - z0)); p.setXYZ(i, x, GRADE, z); } const ix = top.index.array; for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } top.computeVertexNormals(); { const n = top.attributes.normal; if (n.getY(0) < 0) { for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } top.computeVertexNormals(); } }
  const map = planTexture(K), M = (o) => { const m = new THREE.MeshLambertMaterial(o); keep.push(m); return m; }; keep.push(map, top); const mesh = (g, m, rec = true) => { const a = new THREE.Mesh(g, m); a.receiveShadow = rec; a.matrixAutoUpdate = false; grp.add(a); keep.push(g); return a; }; mesh(top, M({ map }));
  // cut edge of the board: laminated card
  const quads = (list, col, m) => { const pos = [], cl = [], C = new THREE.Color(); for (const [a, b, ya, yb2] of list) { const n = max(1, round((yb2 - ya) / .85)); for (let i = 0; i < n; i++) { const y = ya + (yb2 - ya) * i / n, w = ya + (yb2 - ya) * (i + 1) / n; C.set(m(i, n)); const v = [[a[0], y, a[1]], [b[0], y, b[1]], [b[0], w, b[1]], [a[0], y, a[1]], [b[0], w, b[1]], [a[0], w, a[1]]]; for (const q of v) { pos.push(...q); cl.push(C.r, C.g, C.b); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals(); return mesh(g, M({ vertexColors: true, side: THREE.DoubleSide, color: col })); };
  const ring = (a, lo, hi) => [[[a[0], a[1]], [a[2], a[1]], lo, hi], [[a[2], a[1]], [a[2], a[3]], lo, hi], [[a[2], a[3]], [a[0], a[3]], lo, hi], [[a[0], a[3]], [a[0], a[1]], lo, hi]];
  quads(ring([x0, z0, x1, z1], yb, GRADE), '#fff', (i) => (i % 2 ? '#d8c6a3' : '#c9b48b')); quads([...ring(HOLE, HOLE_Y, GRADE), ...ring(SITE.pit, PIT_Y, GRADE).filter((_, i) => i !== 2), [[SITE.pit[0], SITE.pit[3]], [SITE.pitRamp[0], SITE.pit[3]], PIT_Y, GRADE], [[SITE.pitRamp[2], SITE.pit[3]], [SITE.pit[2], SITE.pit[3]], PIT_Y, GRADE]], '#fff', (i, n) => (i >= n - 1 ? '#a8a077' : i % 2 ? '#c2a77c' : '#b49768'));
  const flat = (x0, z0, x1, z1, y0, y1, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, z0, x0, y1, z1, x1, y1, z1, x0, y0, z0, x1, y1, z1, x1, y0, z0], 3)); g.computeVertexNormals(); mesh(g, M({ color: col, side: THREE.DoubleSide })); }; flat(...HOLE, HOLE_Y, HOLE_Y, '#bfa276'); flat(...SITE.pit, PIT_Y, PIT_Y, '#bfa276'); flat(SITE.pitRamp[0], SITE.pitRamp[1], SITE.pitRamp[2], SITE.pitRamp[3], PIT_Y, GRADE, '#c9ad80');
  // table with a soft shadow under the board
  const sc = document.createElement('canvas'); sc.width = sc.height = 256; const sg = sc.getContext('2d'); sg.fillStyle = '#fff'; sg.fillRect(0, 0, 256, 256); sg.filter = 'blur(11px)'; sg.fillStyle = '#8d8f8c'; sg.fillRect(50, 56, 164, 156); sg.filter = 'none'; const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace; st.onUpdate = () => { st.onUpdate = null; sc.width = sc.height = 0; }; keep.push(st); const W = x1 - x0, D = z1 - z0, sh = new THREE.PlaneGeometry(W * 1.56, D * 1.6); sh.rotateX(-PI / 2); sh.translate((x0 + x1) / 2, yb - .02, (z0 + z1) / 2); const sm = new THREE.MeshBasicMaterial({ map: st, blending: THREE.MultiplyBlending, transparent: true, depthWrite: false, premultipliedAlpha: true }); keep.push(sm); mesh(sh, sm, false);
  return grp;
}

export function createStage(sim, host, cb) {
  const h = sim.ui.h, cv = h('canvas', { class: 'f4-gl', 'aria-hidden': 'true' }), ov = h('canvas', { class: 'f4-ov' }); host.append(cv, ov); const g = ov.getContext('2d'), keep = [];
  const Q = sim.engine?.qualityName || 'medium', DPR = min(window.devicePixelRatio || 1, Q === 'low' ? 1.25 : Q === 'medium' ? 1.5 : 2.5), SHADOW = Q === 'high' ? 2048 : 1024, PLAN = Q === 'high' ? 11 : 6;
  let R = null; try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'low-power' }); R.setClearColor('#e4e6e3'); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false; } catch (e) { console.warn('4D build: no second WebGL context', e); R = null; }
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 20, 1400); scene.add(new THREE.HemisphereLight('#ffffff', '#d9d5cc', 1.8)); const sun = new THREE.DirectionalLight('#fff9f0', 1.9); sun.castShadow = true; sun.shadow.mapSize.set(SHADOW, SHADOW); sun.shadow.bias = -.0006; sun.shadow.normalBias = .25; scene.add(sun, sun.target);
  const U = { uT: { value: 0 }, uVar: { value: 0 }, uCut: { value: 7 }, uEx: { value: 0 }, uSel: { value: -1 }, uTrade: { value: -1 }, uGlow: { value: 1 }, uGhost: { value: 0 }, uInk: { value: .5 }, uSlew: { value: .9 }, uReach: { value: 34 }, uDrop: { value: 14 }, uCar: { value: 0 }, uAxis: { value: new THREE.Vector2(CRANE.x, CRANE.z) } };
  const lam = patch(new THREE.MeshLambertMaterial({ color: '#fff' }), U), glassM = patch(new THREE.MeshLambertMaterial({ color: '#fff', transparent: true, opacity: .58, depthWrite: false }), U), depthM = patch(new THREE.MeshDepthMaterial(), U, true), ghostU = { ...U, uGhost: { value: 1 }, uInk: { value: .7 } }, aheadU = { ...U, uGhost: { value: 2 }, uInk: { value: .7 } }, ghostM = patch(new THREE.MeshLambertMaterial({ transparent: true, opacity: .42, depthWrite: false }), ghostU), aheadM = patch(new THREE.MeshLambertMaterial({ transparent: true, opacity: .42, depthWrite: false }), aheadU); keep.push(lam, glassM, depthM, ghostM, aheadM);
  const shapes = [new THREE.BoxGeometry(1, 1, 1), new THREE.CylinderGeometry(.5, .5, 1, 12), new THREE.IcosahedronGeometry(.5, 1), personGeometry()]; keep.push(...shapes);
  const pieces = R ? buildPieces() : [], sets = { box: [], glass: [], cyl: [], ball: [] }; for (const p of pieces) (p.sh === 1 ? sets.cyl : p.sh === 2 ? sets.ball : p.k === LOOK.glass ? sets.glass : sets.box).push(p);
  const B = {}, ghosts = new THREE.Group(); ghosts.visible = false; const addMesh = (geo, m, o = {}) => { const a = new THREE.Mesh(geo, m); a.frustumCulled = false; a.matrixAutoUpdate = false; a.castShadow = !!o.cast; a.receiveShadow = !!o.rec; a.customDepthMaterial = depthM; a.renderOrder = o.order || 0; (o.to || scene).add(a); return a; };
  if (R) {
    for (const [k, sh] of [['box', 0], ['glass', 0], ['cyl', 1], ['ball', 2]]) { const b = B[k] = batch(shapes[sh], sets[k].length || 1); keep.push(b.g); b.items = sets[k]; b.n = sets[k].length; addMesh(b.g, k === 'glass' ? glassM : lam, { cast: k !== 'glass', rec: k !== 'glass', order: k === 'glass' ? 5 : 0 }); if (k !== 'ball') { addMesh(b.g, ghostM, { to: ghosts, order: 8 }); addMesh(b.g, aheadM, { to: ghosts, order: 8 }); } }
    B.plate = batch(shapes[0], 260); B.man = batch(shapes[3], 300); keep.push(B.plate.g, B.man.g); addMesh(B.plate.g, lam, { rec: true }); addMesh(B.man.g, lam, { cast: true }); scene.add(ghosts, boardGroup(keep, PLAN));
    const table = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshBasicMaterial({ color: '#e4e6e3' })); table.rotation.x = -PI / 2; table.position.set(25, BOARD[4] - .04, 15); keep.push(table.geometry, table.material); scene.add(table);
  }

  // ---------------------------------------------------------------- schedule to days
  let acts = [], idx = new Map(), tradeIdx = new Map(), runs = [null, null], W = 1, H = 1, dirty = 3, dead = false, raf = 0, prev = performance.now();
  const critOf = (r) => (r && (r.tf === null || r.tf === undefined ? null : r.tf <= 0)); const span = (run, spare, id) => run.acts[id] || spare?.acts[id] || null;
  const flags = (id) => { const a = runs[0]?.acts[id], b = runs[1]?.acts[id], cb = critOf(b) ? 1 : 0, ca = critOf(a); return (ca === null ? cb : ca ? 1 : 0) + cb * 2; };
  const days = (p, run, spare, out, at) => { const a = p.act && span(run, spare, p.act), b = p.out && span(run, spare, p.out), put = (r, w, i, none) => { if (!r) { out[at + i] = none; out[at + i + 1] = none + 1; return; } const s = r.es - DAY0, d = max(.8, r.ef - r.es), x = s + d * w[0]; out[at + i] = x; out[at + i + 1] = max(x + .3, s + d * w[1]); }; put(a, p.a, 0, p.act ? 1e6 : -1e6); put(b, p.o, 2, 1e6); };
  function write(b, i, p) { const { A } = b, q = p.q || [0, 0, 0, 1], c = rgb(p.c), w = rgb(p.w || p.c); A.iP.set(p.p, i * 3); A.iS.set(p.s, i * 3); A.iQ.set(q, i * 4); A.iC.set([...c, p.k + (p.sh ? 100 : 0)], i * 4); A.iW.set([...w, p.act || p.out ? (p.ghost === false ? 255 * .5 : 0) : 255], i * 4); const own = p.act || p.out; A.iM.set([own ? idx.get(own) ?? -5 : -5, (tradeIdx.get(p.tr) ?? tradeIdx.get(acts[idx.get(own)]?.codes.trade) ?? 99) + 100 * (own ? flags(own) : 0), p.lv, p.mo], i * 4); }
  /** Point the model at two scheduled versions of the job. run and plan come from cpm.schedule(). spare supplies activities a what-if has deleted. */
  function load(project, run, plan, spare) {
    acts = project.activities; idx = new Map(acts.map((a, i) => [a.id, i])); tradeIdx = new Map(); for (const a of acts) for (const t of [a.codes.trade, ...(a.res || []).map((r) => r.id)]) if (!tradeIdx.has(t)) tradeIdx.set(t, tradeIdx.size); for (const p of pieces) if (p.tr && !tradeIdx.has(p.tr)) tradeIdx.set(p.tr, tradeIdx.size); runs = [run, plan];
    for (const k of ['box', 'glass', 'cyl', 'ball']) { const b = B[k]; if (!b) continue; b.items.forEach((p, i) => { write(b, i, p); days(p, run, spare, b.A.iT, i * 4); days(p, plan, run, b.A.iU, i * 4); }); b.touch(); } crowd(); poke();
  }

  // ---------------------------------------------------------------- crews: where they are standing today
  const people = (a) => (a.res || []).reduce((n, r) => n + r.units, 0), live = (v, t = U.uT.value + DAY0) => { const run = runs[v]; if (!run) return []; const out = []; for (const a of acts) { const r = run.acts[a.id]; if (r && a.type === 'task' && r.es <= t && t < r.ef) out.push({ a, r, f: (t - r.es) / max(1, r.ef - r.es) }); } return out; };
  function crowd() {
    if (!B.plate || !runs[0]) return; let n = 0, m = 0; const pl = B.plate, mn = B.man, t = U.uT.value, both = v.mode === 'split' || v.mode === 'ghost' ? [0, 1] : [v.mode === 'plan' ? 1 : 0]; v.fronts = [[], []];
    for (const vi of both) for (const x of live(vi)) {
      const list = workFront(x.a, x.f), ph = x.a.codes.phase, mine = v.trade && x.a.res?.some((r) => r.id === v.trade), col = mine ? v.tradeColor : WORK[ph] || '#77838b', own = mine ? v.trade : x.a.codes.trade, i = idx.get(x.a.id);
      if (list.length) v.fronts[vi].push({ ...x, rect: list[floor(list.length / 2)], lv: list[0].lv }); if (vi === 1 && v.mode === 'ghost') continue;
      const times = (b, at) => { const on = [-1e6, 0, 1e6, 1e6 + 1], off = [1e6, 1e6 + 1, 2e6, 2e6 + 1]; b.A.iT.set(vi === 0 ? on : off, at * 4); b.A.iU.set(vi === 1 ? on : off, at * 4); }, crit = mine ? 0 : x.r.tf === null ? flags(x.a.id) : x.r.tf <= 0 ? 3 : 0;
      for (const r of list) { if (n >= pl.cap) break; const inset = .35 + (i % 3) * .5; write(pl, n, { sh: 0, p: [(r.x0 + r.x1) / 2, r.y + .16 + (i % 5) * .02, (r.z0 + r.z1) / 2], s: [r.x1 - r.x0 - inset * 2, .12, r.z1 - r.z0 - inset * 2], c: col, w: col, k: 8, act: x.a.id, ghost: false, lv: r.lv, mo: 4, tr: own }); pl.A.iM[n * 4 + 1] = (tradeIdx.get(own) ?? 99) + 100 * crit; pl.A.iW.set([...rgb(col), 128], n * 4); times(pl, n); n++; }
      let q = 0; for (const res of list.length ? x.a.res || [] : []) for (let u = 0; u < min(14, res.units); u++, q++) { if (m >= mn.cap) break; const r = list[floor(hash(i * 31 + q * 7) * list.length)], s = i * 17.3 + q * 3.1, ph2 = t / 5 + hash(s) * 3, b = floor(ph2), e = ph2 - b, k = e * e * (3 - 2 * e), at = (o) => hash(s + o) * (1 - k) + hash(s + o + 1.7) * k, px = r.x0 + .8 + at(b * 5.1) * (r.x1 - r.x0 - 1.6), pz = r.z0 + .8 + at(b * 5.1 + 40) * (r.z1 - r.z0 - 1.6), c = `#${mixc(rgb((res.id === v.trade && v.tradeColor) || WORK_OF[res.id] || col), [18, 22, 25], .12).map((z) => round(z).toString(16).padStart(2, '0')).join('')}`; write(mn, m, { sh: 3, p: [px, r.y + 1.25, pz], s: [1.2, 2.4, 1.2], c, w: c, k: 9, act: x.a.id, ghost: false, lv: r.lv, mo: 4, tr: res.id }); mn.A.iM[m * 4 + 1] = (tradeIdx.get(res.id) ?? 99); mn.A.iW.set([...rgb(c), 128], m * 4); times(mn, m); m++; }
    }
    pl.n = n; mn.n = m; pl.touch(); mn.touch();
  }

  // ---------------------------------------------------------------- state and motion
  const v = { mode: 'now', T: 0, cut: 7, ex: 0, sel: null, trade: null, notes: [], playing: false, fronts: [[], []], labels: true, insets: { l: 0, r: 0, t: 0, b: 0 } }, goal = { cut: 7, ex: 0 };
  const orb = { t: new THREE.Vector3(30, 9, 14), th: .62, ph: 1.08, r: 300 }, to = { t: orb.t.clone(), th: orb.th, ph: orb.ph, r: orb.r }, hook = { slew: 2.4, reach: 34, drop: 14, clock: 0 };
  const poke = (n = 2) => { dirty = max(dirty, n); }; let shade = true;
  /** What each view has to hold: a box in metres, a direction, and how much spare room to leave. */
  const boxOf = (name) => { const top = goal.cut, ex = goal.ex, roofY = FLOOR_Y[top] + ex * top, hi = top < 7 ? roofY + 4 : 31 + ex * 7; return { corner: { b: [-2, ex ? -3 : -1, -2, 56, hi, 41], th: .62, ph: ex ? 1.16 : 1.1 }, site: { b: [-58, -4, -40, 108, 24, 74], th: .5, ph: .84 }, south: { b: [-3, 0, 0, 57, hi, 40], th: 0, ph: 1.44 }, north: { b: [-2, 0, -27, 56, hi, 38], th: PI + .55, ph: 1.02 }, plan: { b: [-2, roofY, -2, 56, roofY + 1, 38], th: 0, ph: .06 }, floor: { b: [-1, roofY, -1, 55, roofY + 3.4, 37], th: .4, ph: .7 }, crane: { b: [0, 0, 0, 66, 53, 40], th: .75, ph: 1.22 }, wing: { b: [70, 0, -18, 101, 14, 13], th: .35, ph: 1.02 }, pit: { b: [-52, -5, -16, -12, 2, 42], th: -.3, ph: .8 }, dig: { b: [-4, -5, -4, 58, 1, 40], th: .5, ph: .82 }, hoist: { b: [4, 0, 26, 38, 28, 42], th: .3, ph: 1.2 } }[name]; };
  function frameBox({ b, th, ph }, pad = .97) { // smallest distance at which all eight corners sit inside the free part of the stage
    const two = v.mode === 'split', side = two && W > H * 1.15, w = side ? W / 2 : W, hh = two && !side ? H / 2 : H, t = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], k = two ? { l: 0, r: 40, t: 16, b: 4 } : v.insets, ty = Math.tan(cam.fov * PI / 360), tx = ty * w / hh, fx = max(.3, (w - k.l - k.r) / w), fy = max(.3, (hh - k.t - k.b) / hh), s = sin(ph), c = cos(ph), back = [sin(th) * s, c, cos(th) * s], right = [cos(th), 0, -sin(th)], up_ = [-sin(th) * c, s, -cos(th) * c]; let r = 0;
    for (let i = 0; i < 8; i++) { const p = [b[i & 1 ? 3 : 0] - t[0], b[i & 2 ? 4 : 1] - t[1], b[i & 4 ? 5 : 2] - t[2]], dot = (q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], z = dot(back); r = max(r, z + abs(dot(right)) / (tx * fx), z + abs(dot(up_)) / (ty * fy)); } return { t, r: r * pad };
  }
  /** Named views, framed to the shape of the stage, so they fit a phone held either way. */
  function look(name, { snap = false } = {}) {
    const V = boxOf(name); if (!V) return; const f = frameBox(V); v.view = name; to.t.set(...f.t); const turn = 2 * PI; to.th = V.th + turn * round((orb.th - V.th) / turn); to.ph = V.ph; to.r = f.r; if (snap || still()) { orb.t.copy(to.t); orb.th = to.th; orb.ph = to.ph; orb.r = to.r; } poke();
  }
  const still = () => !!sim.state.get('settings.reducedMotion');
  function aim(w = W, hh = H) { cam.aspect = w / hh; const k = v.insets, s = sin(orb.ph); cam.position.set(orb.t.x + sin(orb.th) * s * orb.r, orb.t.y + cos(orb.ph) * orb.r, orb.t.z + cos(orb.th) * s * orb.r); cam.up.set(0, 1, 0); cam.lookAt(orb.t); if (w === W && hh === H && (k.l || k.r || k.t || k.b)) cam.setViewOffset(W, H, (k.r - k.l) / 2, (k.b - k.t) / 2, W, H); else cam.clearViewOffset(); cam.near = max(5, orb.r * .3); cam.far = orb.r + 1200; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
  function craneTo(dt) {
    const up = live(v.mode === 'plan' ? 1 : 0).filter((x) => HOOKED.has(x.a.codes.phase) && !['SF-070', 'ST-RF-70', 'EN-210', 'EN-110'].includes(x.a.id)), x = up[0], fr = x && workFront(x.a, x.f)[0]; let tx = 28, tz = 56, y = 4; if (fr && !(v.playing && hook.clock % 3.4 < 1.5)) { tx = (fr.x0 + fr.x1) / 2; tz = (fr.z0 + fr.z1) / 2; y = fr.y + 5; } else if (!fr) { tx = CRANE.x - 26; tz = CRANE.z - 44; y = 34; }
    hook.clock += dt; const dx = tx - CRANE.x, dz = tz - CRANE.z, a = atan2(-dz, dx), k = 1 - Math.exp(-dt * 3); let d = (a - hook.slew) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; const rr = clamp(hypot(dx, dz), 5, CRANE.jib - 3), dd = clamp(CRANE.top - y, 6, 44), was = hook.slew + hook.reach + hook.drop; hook.slew += d * k; hook.reach += (rr - hook.reach) * k; hook.drop += (dd - hook.drop) * k; U.uSlew.value = hook.slew; U.uReach.value = hook.reach; U.uDrop.value = hook.drop; return abs(hook.slew + hook.reach + hook.drop - was) > .004;
  }
  function tick(now) {
    if (dead) return; raf = requestAnimationFrame(tick); const dt = min(.25, (now - prev) / 1000); prev = now; if (cb.frame?.(min(.1, dt), now)) poke(1);
    const k = still() ? 1 : 1 - Math.exp(-dt * 7), near = (a, b) => abs(a - b) < .002 ? b : a + (b - a) * k; let mv = false; for (const [u, key] of [['uCut', 'cut'], ['uEx', 'ex']]) if (U[u].value !== goal[key]) { U[u].value = near(U[u].value, goal[key]); mv = shade = true; }
    if (orb.t.distanceTo(to.t) > .01 || abs(orb.th - to.th) + abs(orb.ph - to.ph) > .0005 || abs(orb.r - to.r) > .05) { orb.t.lerp(to.t, k); orb.th = near(orb.th, to.th); orb.ph = near(orb.ph, to.ph); orb.r = near(orb.r, to.r); mv = true; }
    if (dirty || v.playing) { if (craneTo(dt)) { mv = shade = true; } const hi = max(0, ...live(v.mode === 'plan' ? 1 : 0).map((x) => (x.a.codes.level in LEVEL_Y ? LEVEL_Y[x.a.codes.level] : 0))); const car = v.playing ? hi * (.5 - .5 * cos(now / 900)) : hi; if (abs(U.uCar.value - car) > .01) { U.uCar.value += (car - U.uCar.value) * min(1, dt * 5); mv = true; } }
    if (mv) poke(1); if (!dirty) return; dirty--; draw();
  }
  function draw() {
    if (R) {
      sun.position.set(-62 + 27, 118, 92); sun.target.position.set(30, 4, 14); const c = sun.shadow.camera, ex = U.uEx.value; const s = 78 + ex * 2.6; if (c.right !== s) { c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 5; c.far = 420; c.updateProjectionMatrix(); }
      const pass = (vi) => { U.uVar.value = vi; if (shade || v.mode === 'split') R.shadowMap.needsUpdate = true; R.render(scene, cam); }; ghosts.visible = v.mode === 'ghost';
      if (v.mode === 'split') { const side = W > H * 1.15, w = side ? W / 2 : W, hh = side ? H : H / 2; R.setScissorTest(true); aim(w, hh); for (const [vi, x, y] of side ? [[1, 0, 0], [0, w, 0]] : [[1, 0, hh], [0, 0, 0]]) { R.setViewport(x, y, w, hh); R.setScissor(x, y, w, hh); pass(vi); } R.setScissorTest(false); R.setViewport(0, 0, W, H); }
      else { aim(); pass(v.mode === 'plan' ? 1 : 0); } shade = v.playing;
    } else aim();
    overlay();
  }

  // ---------------------------------------------------------------- notes over the model
  const tv = new THREE.Vector3(), lift = (lv) => (lv >= 0 ? lv * U.uEx.value : 0), proj = (x, y, z) => { tv.set(x, y, z).project(cam); return [(tv.x + 1) * W / 2, (1 - tv.y) * H / 2, tv.z < 1]; };
  let tags = [];
  function overlay() {
    g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H); tags = []; const label = (t, x, y, o = {}) => { g.font = `${o.w || 700} ${o.s || 15}px "Barlow Condensed", sans-serif`; const w = g.measureText(t).width + 10; g.fillStyle = o.bg || '#fff'; g.fillRect(x, y - 10, w, 20); g.lineWidth = 1.5; g.strokeStyle = o.line || INK; g.strokeRect(x, y - 10, w, 20); g.fillStyle = o.ink || INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t, x + 5, y + .5); return w; };
    if (v.mode === 'split') { const side = W > H * 1.15; g.fillStyle = INK; if (side) g.fillRect(W / 2 - 1, 0, 2, H); else g.fillRect(0, H / 2 - 1, W, 2); const x2 = side ? W / 2 + 10 : 10, y1 = 74, y2 = side ? y1 : H / 2 + 20; label('Planned', 10, y1, { s: 17 }); label('Forecast', x2, y2, { s: 17, bg: HL }); return; }
    if (!v.labels) return; const m = v.insets;
    // drawing notes: at most one line each, stacked down the edges, a leader to the work
    const list = v.notes.map((n) => { const y = n.y + lift(n.lv); if (n.lv > goal.cut) return null; const p = proj(n.x, y, n.z); return p[2] && p[0] > -40 && p[0] < W + 40 && p[1] > -20 && p[1] < H + 20 ? { ...n, p } : null; }).filter(Boolean);
    const left = [], right = []; for (const n of list.sort((a, b) => a.p[0] - b.p[0])) (left.length <= (list.length - 1) / 2 && n.p[0] < W * .55 ? left : right).push(n);
    for (const [col, side] of [[left, 0], [right, 1]]) { col.sort((a, b) => a.p[1] - b.p[1]); let y0 = side ? 24 : 72; const n = col.length, foot = H - (side ? 16 : 70); col.forEach((o, i) => { g.font = '700 15px "Barlow Condensed", sans-serif'; const w = min(W * .48, g.measureText(o.text).width + 16), y = max(y0, min(o.p[1] - 26, foot - (n - 1 - i) * 26)), x = side ? W - m.r - 8 - w : 8; y0 = y + 26; const ex = side ? x : x + w; g.strokeStyle = o.sel ? INK : o.crit ? RED : INK; g.lineWidth = 1.4; g.beginPath(); g.moveTo(ex, y); g.lineTo(ex + (side ? -10 : 10), y); g.lineTo(o.p[0], o.p[1]); g.stroke(); g.beginPath(); g.arc(o.p[0], o.p[1], 3.4, 0, 7); g.fillStyle = o.crit ? RED : INK; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.stroke();
      g.fillStyle = o.sel ? HL : '#fff'; g.fillRect(x, y - 11, w, 22); g.fillStyle = o.crit ? RED : o.color; g.fillRect(x, y - 11, 6, 22); g.strokeStyle = o.crit ? RED : INK; g.lineWidth = 1.5; g.strokeRect(x, y - 11, w, 22); g.save(); g.beginPath(); g.rect(x, y - 11, w - 3, 22); g.clip(); g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(o.text, x + 11, y + .5); g.restore(); tags.push({ x, y: y - 14, w, h: 28, id: o.id }); }); }
    // floor names on whichever corner of the building is furthest left on screen
    const corners = [[-.5, 36.5], [54.5, 36.5], [54.5, -.5], [-.5, -.5]].map(([x, z]) => [x, z, proj(x, 10, z)[0]]).sort((a, b) => a[2] - b[2])[0], t = U.uT.value; let lastY = 1e9; for (let l = 0; l <= min(7, goal.cut); l++) { if (l === 0 && !v.ex) continue; if (t < (v.slabDay?.[l] ?? 1e9)) continue; const [x, y, ok] = proj(corners[0], FLOOR_Y[l] + lift(l) + .4, corners[1]); if (!ok || lastY - y < 13 || y < m.t || y > H - 8 || x < 30 || tags.some((q) => x - 40 < q.x + q.w && x > q.x && y + 9 > q.y && y - 9 < q.y + q.h)) continue; lastY = y; g.font = '700 14px "Barlow Condensed", sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = '#eef0ee'; g.strokeText(LV_NAMES[l], x - 9, y); g.fillStyle = '#4b5157'; g.fillText(LV_NAMES[l], x - 9, y); g.strokeStyle = '#4b5157'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x - 1, y); g.stroke(); }
  }

  // ---------------------------------------------------------------- touch: turn, pinch, pan, tap
  const ptr = new Map(); let gest = null, moved = 0, down = 0;
  const zoomBy = (k) => { to.r = clamp(to.r * k, 60, frameBox(boxOf('site')).r * 1.6); poke(); }; const pan = (dx, dy) => { const s = orb.r * Math.tan(cam.fov * PI / 360) * 2 / H, rx = cos(orb.th), rz = -sin(orb.th), up = sin(orb.ph), fw = cos(orb.ph); to.t.x -= rx * dx * s + sin(orb.th) * dy * s * fw; to.t.z -= rz * dx * s + cos(orb.th) * dy * s * fw; to.t.y += dy * s * up; to.t.set(clamp(to.t.x, -50, 105), clamp(to.t.y, -8, 70 + goal.ex * 7), clamp(to.t.z, -40, 70)); poke(); };
  ov.addEventListener('pointerdown', (e) => { ov.setPointerCapture?.(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) { moved = 0; down = performance.now(); } else moved = 99; gest = null; e.preventDefault(); });
  ov.addEventListener('pointermove', (e) => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (ptr.size === 1) { moved += abs(dx) + abs(dy); if (moved < 7) return; if (e.shiftKey || e.buttons === 2) pan(dx, dy); else { to.th -= dx * .0072; to.ph = clamp(to.ph - dy * .0056, .05, 1.5); v.view = null; if (!still()) { orb.th += (to.th - orb.th) * .5; orb.ph += (to.ph - orb.ph) * .5; } poke(); } return; }
    const [a, b] = [...ptr.values()], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = hypot(a[0] - b[0], a[1] - b[1]), an = atan2(b[1] - a[1], b[0] - a[0]); if (gest) { zoomBy(gest.d / max(10, d)); pan(mid[0] - gest.mid[0], mid[1] - gest.mid[1]); let tw = an - gest.an; if (abs(tw) < .5) to.th += tw; } gest = { mid, d, an }; });
  const up = (e) => { if (!ptr.delete(e.pointerId)) return; gest = null; if (e.type === 'pointerup' && ptr.size === 0 && moved < 7 && performance.now() - down < 600) { const b = ov.getBoundingClientRect(); cb.tap?.(pick(e.clientX - b.left, e.clientY - b.top)); } };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) ov.addEventListener(t, up); ov.addEventListener('contextmenu', (e) => e.preventDefault()); ov.addEventListener('wheel', (e) => { e.preventDefault(); zoomBy(Math.exp(e.deltaY * .0012)); }, { passive: false });
  const ray = new THREE.Raycaster(), inv = new THREE.Quaternion(), o3 = new THREE.Vector3(), d3 = new THREE.Vector3(), nd = new THREE.Vector2();
  /** What is under a point of the stage: { id } of the activity that owns the nearest visible piece, or null. */
  function pick(px, py) {
    const tag = tags.find((q) => px >= q.x && px <= q.x + q.w && py >= q.y && py <= q.y + q.h); if (tag) return { id: tag.id, note: true }; if (!R) return null;
    let vi = v.mode === 'plan' ? 1 : 0, w = W, hh = H; if (v.mode === 'split') { const side = W > H * 1.15; w = side ? W / 2 : W; hh = side ? H : H / 2; if (side) { vi = px < w ? 1 : 0; px %= w; } else { vi = py < hh ? 1 : 0; py %= hh; } } aim(w, hh); nd.set(px / w * 2 - 1, 1 - py / hh * 2); ray.setFromCamera(nd, cam); const { origin: o, direction: d } = ray.ray, t = U.uT.value; let best = 1e9, hit = null;
    for (const k of ['box', 'glass', 'cyl', 'ball', 'plate', 'man']) { const b = B[k]; if (!b) continue; const { A } = b, Tm = vi ? A.iU : A.iT; for (let i = 0; i < b.n; i++) { const j = i * 4; if (A.iM[j] < 0 || t < (Tm[j] + Tm[j + 1]) / 2 || t > (Tm[j + 2] + Tm[j + 3]) / 2) continue; const lv = A.iM[j + 2]; if (lv > goal.cut || A.iM[j + 3] >= 10 && A.iM[j + 3] < 50) continue; const i3 = i * 3; o3.set(o.x - A.iP[i3], o.y - A.iP[i3 + 1] - lift(lv), o.z - A.iP[i3 + 2]); d3.copy(d); if (A.iQ[j + 3] < .9999) { inv.set(-A.iQ[j], -A.iQ[j + 1], -A.iQ[j + 2], A.iQ[j + 3]); o3.applyQuaternion(inv); d3.applyQuaternion(inv); } let a = -1e9, c = 1e9; for (const [q, r, s] of [[o3.x, d3.x, A.iS[i3]], [o3.y, d3.y, A.iS[i3 + 1]], [o3.z, d3.z, A.iS[i3 + 2]]]) { const hs = s / 2 + (k === 'man' ? .3 : 0), u = 1 / (r || 1e-9); let m = (-hs - q) * u, n = (hs - q) * u; if (m > n) { const z = m; m = n; n = z; } a = max(a, m); c = min(c, n); } if (a <= c && c > 0 && a < best) { best = a; hit = A.iM[j]; } } }
    // the turning part of the crane is not in the list, so test its mast line and jib on screen
    return hit === null || hit < 0 || !acts[hit] ? null : { id: acts[hit].id };
  }

  function size() { if (dead) return; const w = host.clientWidth, hh = host.clientHeight; if (!w || !hh || (w === W && hh === H)) return; const first = W === 1; W = w; H = hh; if (R) { R.setPixelRatio(DPR); R.setSize(W, H, false); } ov.width = round(W * DPR); ov.height = round(H * DPR); if (first) look('corner', { snap: true }); else if (v.view) look(v.view); poke(); }
  const ro = new ResizeObserver(size); ro.observe(host); size(); raf = requestAnimationFrame(tick); document.fonts?.ready?.then?.(() => !dead && poke()); const lost = (e) => { e.preventDefault(); cb.lost?.(); }; cv.addEventListener('webglcontextlost', lost);
  return {
    v, orb, to, U, load, look, live, pick, poke, zoomBy, people, ok: !!R, pieces, get size() { return [W, H]; }, get info() { return R ? { calls: R.info.render.calls, tris: R.info.render.triangles, frames: R.info.render.frame, pieces: pieces.length } : null; }, proj: (x, y, z, lv = -1) => { aim(); return proj(x, y + lift(lv), z); },
    set(T) { const t = T - DAY0; if (t === U.uT.value) return; U.uT.value = t; v.T = T; crowd(); shade = true; poke(2); }, mode(m) { v.mode = m; if (v.view) look(v.view); crowd(); shade = true; poke(2); }, cut(n) { goal.cut = v.cut = n; if (v.view === 'plan' || v.view === 'floor') look(v.view); poke(2); }, explode(m) { goal.ex = v.ex = m; if (v.view) look(v.view); poke(2); },
    select(id) { v.sel = id; U.uSel.value = id && idx.has(id) ? idx.get(id) : -1; poke(); }, trade(id, color) { v.trade = id; v.tradeColor = color || '#1c8a58'; U.uTrade.value = id ? tradeIdx.get(id) ?? 98 : -1; crowd(); poke(); }, glow(on) { U.uGlow.value = on ? 1 : 0; poke(); }, notes(list) { v.notes = list; poke(1); }, play(on) { v.playing = on; shade = true; poke(2); }, redraw() { shade = true; poke(2); },
    dispose() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); cv.removeEventListener('webglcontextlost', lost); for (const k of keep) k.dispose?.(); sun.shadow.map?.dispose?.(); if (R) { R.dispose(); R.forceContextLoss(); } cv.remove(); ov.remove(); },
  };
}
const LEVEL_Y = { l1: 0, l2: 4.5, l3: 9, l4: 13.5, l5: 18, l6: 22.5 }, HOOKED = new Set(['structure-slab', 'structure-vertical', 'reshore', 'envelope', 'roof-plant', 'roofing', 'link-bridge']);
const WORK_OF = { hvac: '#1c8a58', pipefitting: '#2f6fd0', plumbing: '#5a7f8f', electrical: '#e08c1a', sprinkler: '#d2362a', 'medical-gas': '#8d5bd0', 'low-voltage': '#c04fa0', formwork: '#d29a3a', rebar: '#9c4a34', concrete: '#6d767c', 'steel-studs': '#6a8bab', drywall: '#b7935a', 'curtain-wall': '#2c7fc4', 'crane-rigging': '#ee7a1c', labour: '#d9b400' };
