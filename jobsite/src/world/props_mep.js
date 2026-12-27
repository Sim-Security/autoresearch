// Mechanical, electrical, plumbing, fire protection and medical gas props.
//
// HOW TO PLACE THEM (applies to every prop in this file)
//   Runs     duct, cable-tray, conduit-rack, pipe-bundle, mep-rack, vav, damper, valve, backflow: length runs along X.
//   Hung     y = 0 is the underside of the item. `rod` = clear height from the TOP of the item up to the slab soffit, so
//            y + item height + rod = soffit. Heights: duct, duct-elbow, damper h (.4), vav .36, flex-duct .47, cable-tray .1, conduit-rack .1, mep-rack 1.2, highbay .25.
//            Duct, tray and vav: the hanger strut sits just below y = 0, so butted lengths line up. Rack props include the strut.
//   Hangers  trapeze and clevis are only the hanger, so their `rod` is the whole distance from y = 0 up to the soffit.
//            They face +Z, so the pipe or duct they carry runs along Z. Pass axis:'x' when it runs along X.
//   In-line  valve and clevis: y = 0 is the underside of the pipe, so the pipe centreline is at y = r. Pass centre:true to put the origin on the centreline.
//   Wall     back is at z = 0 and y = 0 is the bottom of the item: panelboard vfd jbox receptacle wall-switch thermostat fire-alarm-panel
//            fire-hose-cabinet medgas-zone-valve medgas-outlets medgas-alarm. hand-sink scrub-sink mop-sink toilet: back at z = 0, y = 0 is the FLOOR.
//   Ceiling  diffuser grille troffer downlight: y = 0 is the ceiling plane, the trim shows a few mm below it.
//            smoke-detector camera-dome sprinkler-head exit-sign highbay: y = 0 is the bottom. Pass ceiling:true to give the ceiling height as y instead.
//   Floor    everything else: centred on x,z. Pass pad:.1 to stand it on a concrete housekeeping pad.
//   region:'ca'|'us' overrides the player's region for medical gas colours, exit signs and voltages.
// Lit fixtures only look lit: call k.light() for real light.
import * as THREE from '../../vendor/three.js';
const PI = Math.PI, H = PI / 2;
let SIM = null;
const DEFS = {};
const add = (name, def) => { DEFS[name] = def; };
const region = (o) => (o.region || SIM?.state?.get('settings.region') || 'ca') === 'us' ? 'us' : 'ca';
const C = { gray: '#b4b8b5', dkgray: '#6d7376', char: '#3a3d40', black: '#1d1f21', pit: '#101112', white: '#eeeeea', red: '#b3161d', blue: '#2b5f8c', navy: '#27455f', green: '#2f7d4c', yellow: '#efb810', orange: '#e8701a', brass: '#b9923f', bronze: '#9a7440', cream: '#d6d2c4', jacket: '#eceae2' };

// ---- drawing pen: a Kit wrapper that keeps one shadow setting per prop, so a prop never splits a material into two draw calls
class Pen {
  constructor(k, o, cast) { if (k.noPhysics && k.chunk[0] >= 1e8) k.chunk = [Infinity, Infinity]; /* origin-centred prototypes must not straddle a chunk line */ this.k = k; this.o = o; this.cast = cast; this.rand = o.rand || (() => .5); }
  _(o) { return { cast: this.cast, ...o }; }
  box(m, x, y, z, sx, sy, sz, o) { this.k.box(m, x, y, z, sx, sy, sz, this._(o)); return this; }
  mm(m, x0, y0, z0, x1, y1, z1, o) { this.k.boxMM(m, x0, y0, z0, x1, y1, z1, this._(o)); return this; }
  cyl(m, x, y, z, r, h, o) { this.k.cyl(m, x, y, z, r, h, this._(o)); return this; }
  pipe(m, a, b, r, o) { this.k.pipe(m, a, b, r, this._(o)); return this; }
  rodX(m, x, y, z, r, len, o) { this.k.pipe(m, [x - len / 2, y, z], [x + len / 2, y, z], r, this._({ caps: 1, ...o })); return this; }
  rodZ(m, x, y, z, r, len, o) { this.k.pipe(m, [x, y, z - len / 2], [x, y, z + len / 2], r, this._({ caps: 1, ...o })); return this; }
  tube(m, pts, r, o) { this.k.tube(m, pts, r, this._(o)); return this; }
  bar(m, a, b, w, h, o) { this.k.bar(m, a, b, w, h, this._(o)); return this; }
  ball(m, x, y, z, r, o) { this.k.sphere(m, x, y, z, r, this._(o)); return this; }
  quad(m, a, b, c, d, o) { this.k.quad(m, a, b, c, d, this._(o)); return this; }
  prism(m, pts, y0, y1, o) { this.k.prism(m, pts, y0, y1, this._(o)); return this; }
  geo(m, g, x, y, z, o) { this.k.geo(m, g, x, y, z, this._(o)); return this; }
  sign(t, x, y, z, w, h, o) { if (t.custom) t = { ...t, key: `mep:${t.key}|${w.toFixed(3)}|${h.toFixed(3)}` }; if (o?.back) { this.box('metal', x, y - h / 2, z - .006, w, h, .008, { color: '#c4c9cb' }); o = { ...o, back: undefined }; } this.k.sign(t, x, y, z, w, h, o); return this; }
  at(x, y, z, ry, fn, rx = 0, rz = 0) { this.k.push(x, y, z, ry, rx, rz); fn(this); this.k.pop(); return this; }
}
const cache = new Map();
const cached = (key, make) => { let g = cache.get(key); if (!g) cache.set(key, g = make()); return g; };
const meshGeo = (pos, nor, uv, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; };
const around = (n, fn, a0 = 0) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * PI * 2; fn(Math.cos(a), Math.sin(a), a, i); } };

// Closed profile [[z,y],...] (counter-clockwise with z to the right) extruded along X, centred, flat shaded.
function section(p, mat, id, pts, len, x, y, z, o = {}) {
  const g = cached(`x${id}|${len.toFixed(3)}|${o.nocap ? 1 : 0}`, () => {
    const P = [], N = [], U = [], I = [], n = pts.length, h = len / 2; let run = 0;
    pts.forEach((a, i) => { const b = pts[(i + 1) % n], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1e-6, v = P.length / 3; P.push(-h, a[1], a[0], h, a[1], a[0], h, b[1], b[0], -h, b[1], b[0]); for (let k = 0; k < 4; k++) N.push(0, -dz / l, dy / l); U.push(0, run, len, run, len, run + l, 0, run + l); run += l; I.push(v, v + 1, v + 2, v, v + 2, v + 3); });
    if (!o.nocap) { const tri = THREE.ShapeUtils.triangulateShape(pts.map(([a, b]) => new THREE.Vector2(a, b)), []); for (const s of [-1, 1]) { const v = P.length / 3; for (const [a, b] of pts) { P.push(s * h, b, a); N.push(s, 0, 0); U.push(a, b); } for (const [a, b, c] of tri) s < 0 ? I.push(v + a, v + b, v + c) : I.push(v + a, v + c, v + b); } }
    return meshGeo(P, N, U, I);
  });
  return p.geo(mat, g, x, y, z, o);
}
// Revolved profile [[r,y],...] listed bottom to top on the outside. Edges sharper than 35 degrees stay crisp.
function lathe(p, mat, x, y, z, prof, o = {}) {
  const seg = o.seg || 16;
  const g = cached(`l${seg}|${JSON.stringify(prof)}`, () => {
    const P = [], N = [], U = [], I = [], S = []; for (let i = 0; i < prof.length - 1; i++) { const dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.hypot(dr, dy) || 1e-6; S.push([dy / l, -dr / l, l]); }
    const soft = (a, b) => (b && a[0] * b[0] + a[1] * b[1] > .82 ? [a[0] + b[0], a[1] + b[1]] : a); const rm = Math.max(...prof.map((q) => q[0])); let run = 0;
    S.forEach((s, i) => { const v = P.length / 3, a = prof[i], b = prof[i + 1]; for (const [q, n, t] of [[a, soft(s, S[i - 1]), run], [b, soft(s, S[i + 1]), run + s[2]]]) { const l = Math.hypot(n[0], n[1]); for (let j = 0; j <= seg; j++) { const w = j / seg * PI * 2, c = Math.cos(w), d = Math.sin(w); P.push(q[0] * c, q[1], q[0] * d); N.push(n[0] / l * c, n[1] / l, n[0] / l * d); U.push(w * rm, t); } } run += s[2]; for (let j = 0; j < seg; j++) { const A = v + j, B = v + seg + 1 + j; if (a[0] > 1e-5) I.push(A, B, A + 1); if (b[0] > 1e-5) I.push(A + 1, B, B + 1); } });
    return meshGeo(P, N, U, I);
  });
  return p.geo(mat, g, x, y, z, o);
}
const latheX = (p, mat, x, y, z, prof, o = {}) => lathe(p, mat, x, y, z, prof, { ...o, rz: -H }); // profile's y becomes +X
const ring = (p, mat, x, y, z, R, r, o = {}) => p.geo(mat, cached(`t${R}|${r}|${o.seg || 12}|${o.arc || 0}|${o.rs || 4}`, () => { const g = new THREE.TorusGeometry(R, r, o.rs || 4, o.seg || 12, o.arc || PI * 2); g.rotateX(H); return g; }), x, y, z, o); // lies flat, axis Y
// Quads with a slightly raised centre: the "cross-broken" look of sheet metal, and pillowed insulation.
function facets(quads, raise) { // UVs start at each panel's first corner
  const P = [], N = [], U = [], I = []; const v3 = (a) => new THREE.Vector3(...a);
  for (const q of quads) { const [a, b, c, d] = q.map(v3); const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(), m = a.clone().add(b).add(c).add(d).multiplyScalar(.25).addScaledVector(n, raise), u = b.clone().sub(a).normalize(), w = n.clone().cross(u); for (const [s, t] of [[a, b], [b, c], [c, d], [d, a]]) { const k = P.length / 3, f = t.clone().sub(s).cross(m.clone().sub(s)).normalize(); for (const e of [s, t, m]) { P.push(e.x, e.y, e.z); N.push(f.x, f.y, f.z); U.push(e.clone().sub(a).dot(u), e.clone().sub(a).dot(w)); } I.push(k, k + 1, k + 2); } }
  return meshGeo(P, N, U, I);
}
// Swept round section whose radius follows rad(i): corrugated flex duct, braided hose, wavy cable bundles.
function ribbed(p, mat, pts, r, pitch, amp, o = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), false, 'catmullrom', .5), n = Math.max(4, Math.round(curve.getLength() / pitch) * 2), seg = o.seg || 8, fr = curve.computeFrenetFrames(n, false), P = [], N = [], U = [], I = [], v = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < n; i++) for (const e of [0, 1]) { const j = i + e, c = curve.getPointAt(j / n), R = r * (j % 2 ? 1 : 1 - amp), tilt = (i % 2 ? 1 : -1) * Math.min(1.2, amp * r / (pitch / 2) * 1.2); for (let s = 0; s <= seg; s++) { const a = s / seg * PI * 2; d.copy(fr.normals[j]).multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[j], Math.sin(a)); v.copy(c).addScaledVector(d, R); P.push(v.x, v.y, v.z); d.addScaledVector(fr.tangents[j], tilt).normalize(); N.push(d.x, d.y, d.z); U.push(a * r, j * pitch / 2); if (e && s) { const A = P.length / 3 - 1 - (seg + 1), B = A + seg + 1; I.push(A - 1, A, B - 1, A, B, B - 1); } } }
  return p.geo(mat, meshGeo(P, N, U, I), 0, 0, 0, o);
}

// ---- printed things -------------------------------------------------------
const font = (g, px, w = 700) => { g.font = `${w} ${px}px "Barlow Condensed", Barlow, Arial, sans-serif`; };
function put(g, text, x, y, px, o = {}) { let s = px; font(g, s, o.w); while (o.max && g.measureText(text).width > o.max && s > 4) { s *= .94; font(g, s, o.w); } g.fillStyle = o.fg || '#111'; g.textAlign = o.al || 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y); }
const fill = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const art = (key, px, custom) => ({ key, px, custom });
// Pipe services. Water, fire, air and gas follow the common ASME A13.1 idea; medical gases differ by country, so read the project spec.
export const SERVICES = {
  chws: ['CHILLED WATER SUPPLY', '#0f7a3c', '#fff'], chwr: ['CHILLED WATER RETURN', '#0f7a3c', '#fff'], hws: ['HEATING WATER SUPPLY', '#0f7a3c', '#fff'], hwr: ['HEATING WATER RETURN', '#0f7a3c', '#fff'], cws: ['CONDENSER WATER SUPPLY', '#0f7a3c', '#fff'], cwr: ['CONDENSER WATER RETURN', '#0f7a3c', '#fff'],
  dcw: ['DOMESTIC COLD WATER', '#0f7a3c', '#fff'], dhw: ['DOMESTIC HOT WATER', '#0f7a3c', '#fff'], dhwr: ['DOMESTIC HOT WATER RETURN', '#0f7a3c', '#fff'], san: ['SANITARY DRAIN', '#0f7a3c', '#fff'], storm: ['STORM DRAIN', '#0f7a3c', '#fff'], cond: ['CONDENSATE DRAIN', '#0f7a3c', '#fff'],
  spr: ['SPRINKLER WATER', '#c0141c', '#fff'], fire: ['FIRE PROTECTION WATER', '#c0141c', '#fff'], gas: ['NATURAL GAS', '#f6c500', '#111'], fuel: ['DIESEL FUEL', '#6b3f1d', '#fff'], ca: ['COMPRESSED AIR', '#1256a8', '#fff'],
};
// Medical gas identification: Canada and the US use different colours, and yellow means a different gas in each.
export const MEDGAS = {
  ca: { o2: ['OXYGEN', '#fbfbf8', '#111'], air: ['MEDICAL AIR', '#111', '#fff', 'split'], vac: ['VACUUM', '#ffd21f', '#111'] },
  us: { o2: ['OXYGEN', '#00843d', '#fff'], air: ['MEDICAL AIR', '#ffd21f', '#111'], vac: ['VACUUM', '#fbfbf8', '#111'] },
};
export const service = (key, reg) => MEDGAS[reg || region({})][key] || SERVICES[key] || [String(key).toUpperCase(), '#0f7a3c', '#fff'];
function paintService(g, w, h, s, dir) {
  fill(g, s[1], 0, 0, w, h); const a = h * .9; if (s[3]) { fill(g, '#fff', 0, 0, a * 1.35, h); fill(g, '#fff', w - a * 1.35, 0, a * 1.35, h); } g.strokeStyle = s[1] === '#fbfbf8' ? '#111' : s[2]; g.lineWidth = Math.max(1, h * .05); g.strokeRect(g.lineWidth, g.lineWidth, w - g.lineWidth * 2, h - g.lineWidth * 2);
  const arrow = (x) => { const d = dir * a * .42, c = h / 2; g.fillStyle = s[3] ? '#111' : s[2]; g.beginPath(); g.moveTo(x + d, c); g.lineTo(x, c - h * .32); g.lineTo(x, c - h * .13); g.lineTo(x - d, c - h * .13); g.lineTo(x - d, c + h * .13); g.lineTo(x, c + h * .13); g.lineTo(x, c + h * .32); g.fill(); };
  arrow(a * .68); arrow(w - a * .68); put(g, s[0], w / 2, h * .54, h * .72, { fg: s[2], max: w - a * 3 });
}
// Wrap-around pipe marker with flow arrows. Pipe runs along local X through (x,y,z) with outside radius r.
// o: {dir:1|-1 flow along +X or -X, tilt: radians the text turns down toward a person below, len, axis:'x'|'y'|'z', region}
export function pipeLabel(k, key, x, y, z, r, o = {}) {
  const kit = k.k || k, s = service(key, o.region), hh = o.h || Math.min(.11, Math.max(.024, r * 1.35)), L = o.len || hh * (3.4 + s[0].length * .36), R = r + .0012, a = Math.min(1.45, hh / 2 / R), dir = o.dir || 1; const S = kit.sim.signs, px = Math.min(1300, 40 / hh), c = S.custom(`mep:svc${s.join()}|${dir}|${hh.toFixed(3)}|${L.toFixed(3)}`, L * px, hh * px, (g, w, h) => paintService(g, w, h, s, dir));
  const [u0, v0, u1, v1] = c.uv, n = a > .7 ? 6 : 3, P = [], N = [], U = [], I = []; for (let i = 0; i <= n; i++) { const t = i / n, f = -a + 2 * a * t - (o.tilt || 0), sy = Math.sin(f), cz = Math.cos(f), v = v1 + (v0 - v1) * t; P.push(-L / 2, R * sy, R * cz, L / 2, R * sy, R * cz); N.push(0, sy, cz, 0, sy, cz); U.push(u0, v, u1, v); if (i) { const b = i * 2; I.push(b - 2, b - 1, b + 1, b - 2, b + 1, b); } }
  kit.push(x, y, z, (o.ry || 0) + (o.axis === 'z' ? -H : 0), 0, o.axis === 'y' ? H : 0); kit.geo(c.mat.name, meshGeo(P, N, U, I), 0, 0, 0, { rawUV: true, cast: false }); kit.pop(); return L;
}
const plate = (text, o = {}) => ({ text, bg: o.bg || '#151617', fg: o.fg || '#fff', px: o.px || 700, border: o.border });
const dial = (frac, unit) => art(`dial${frac}${unit}`, 1100, (g, w, h) => { g.clearRect(0, 0, w, h); const c = w / 2; g.fillStyle = '#fdfdfa'; g.beginPath(); g.arc(c, c, c * .97, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = w * .02; for (let i = 0; i <= 20; i++) { const a = PI * .75 + i / 20 * PI * 1.5, l = i % 5 ? .8 : .7; g.beginPath(); g.moveTo(c + Math.cos(a) * c * .9, c + Math.sin(a) * c * .9); g.lineTo(c + Math.cos(a) * c * l, c + Math.sin(a) * c * l); g.stroke(); } const a = PI * .75 + frac * PI * 1.5; g.strokeStyle = '#c0141c'; g.lineWidth = w * .045; g.beginPath(); g.moveTo(c - Math.cos(a) * c * .2, c - Math.sin(a) * c * .2); g.lineTo(c + Math.cos(a) * c * .74, c + Math.sin(a) * c * .74); g.stroke(); put(g, unit, c, h * .73, h * .17); });
const vents = (rows, bg = '#b4b8b5', cols = 1) => art(`vent${rows}${bg}${cols}`, 300, (g, w, h) => { g.clearRect(0, 0, w, h); const s = h / rows, cw = w / cols; for (let c = 0; c < cols; c++) for (let i = 0; i < rows; i++) { fill(g, '#17191a', c * cw + cw * .06, i * s + s * .22, cw * .88, s * .42); fill(g, 'rgba(255,255,255,.35)', c * cw + cw * .06, i * s + s * .64, cw * .88, s * .1); } });
const arcFlash = () => art('arcflash', 900, (g, w, h) => { fill(g, '#fff', 0, 0, w, h); fill(g, '#f07f1a', 0, 0, w, h * .24); put(g, 'WARNING', w / 2, h * .13, h * .2, { w: 800 }); put(g, 'ARC FLASH AND SHOCK HAZARD', w / 2, h * .34, h * .11, { max: w * .94 }); ['Appropriate PPE required', 'Incident energy  8 cal/cm2', 'Working distance  455 mm', 'Shock boundary  1.0 m', 'Study date  2026-09'].forEach((t, i) => put(g, t, w * .05, h * (.47 + i * .105), h * .085, { al: 'left', w: 600, max: w * .9 })); g.strokeStyle = '#111'; g.lineWidth = Math.max(1, h * .015); g.strokeRect(1, 1, w - 2, h - 2); });
const danger = (text) => ({ head: 'DANGER', text, headBg: '#c0141c', bg: '#fff', fg: '#111', border: '#111', px: 600 });
const screen = (key, lines, o = {}) => art('scr' + key, o.px || 900, (g, w, h) => { fill(g, o.bg || '#0d2430', 0, 0, w, h); fill(g, o.bar || '#1c6f93', 0, 0, w, h * .17); put(g, lines[0], w / 2, h * .09, h * .13, { fg: '#fff', max: w * .92 }); lines.slice(1).forEach((l, i) => { const y = h * (.3 + i * (.66 / Math.max(1, lines.length - 1))); const [a, b, c] = l.split('|'); put(g, a, w * .06, y, h * .115, { fg: '#cfe3ea', al: 'left', w: 600, max: w * .5 }); if (b) put(g, b, w * .94, y, h * .13, { fg: c || '#7fe08d', al: 'right', max: w * .42 }); }); });
const roundTag = (text, c = '#c9a44c', fg = '#111') => art('tag' + text + c, 1400, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = c; g.beginPath(); g.arc(w / 2, h / 2, w * .48, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = w * .03; g.beginPath(); g.arc(w / 2, h / 2, w * .43, 0, 7); g.stroke(); fill(g, '#222', w * .45, h * .1, w * .1, h * .09); const [a, b] = text.split(' '); put(g, a, w / 2, h * (b ? .42 : .55), h * .27, { max: w * .74, fg }); if (b) put(g, b, w / 2, h * .68, h * .27, { max: w * .7, fg }); });

// ---- shared hardware ------------------------------------------------------
const GALV = { color: '#d4d9dc' }, STEEL = '#9aa3a8';
const STRUT = [[-.0205, 0], [-.011, 0], [-.011, .005], [-.016, .005], [-.016, .037], [.016, .037], [.016, .005], [.011, .005], [.011, 0], [.0205, 0], [.0205, .041], [-.0205, .041]];
const STRUT_UP = STRUT.map(([z, y]) => [z, .041 - y]).reverse();
// Strut channel, y = bottom. along:'x'|'z'|'y'; up:true turns the open side up.
const strut = (p, x, y, z, len, o = {}) => section(p, 'galv', o.up ? 'su' : 'sd', o.up ? STRUT_UP : STRUT, len, x, y, z, { ry: o.along === 'z' ? H : o.ry || 0, rz: o.along === 'y' ? H : 0, color: o.color });
// Threaded rod through a strut whose underside is at y: square washers and nuts both sides, anchor at the soffit.
function rod(p, x, z, y, top, thick = .041) {
  p.pipe('galv', [x, y - .032, z], [x, top + .03, z], .0055, { seg: 4, color: '#9ea5a9' }); for (const [a, s, h] of [[-.005, .04, .005], [-.015, .02, .01], [thick, .04, .005], [thick + .005, .02, .01]]) p.box('galv', x, y + a, z, s, h, s, { ...GALV, skip: a < 0 ? '+y' : '-y' });
  p.box('galv', x, top - .022, z, .026, .022, .026, { color: '#8d9498', skip: '+y' });
}
// Trapeze across a run that goes along X: strut along Z at x, rods `span` apart.
const hang = (p, x, y, span, top) => { strut(p, x, y, 0, span + .1, { along: 'z' }); for (const s of [-1, 1]) rod(p, x, s * span / 2, y, top); };
const spots = (len, max = 2.4) => { const n = Math.max(1, Math.ceil(len / max - .01)); return Array.from({ length: n }, (_, i) => -len / 2 + len * (i + .5) / n); };
// Bolted flange pair, pipe along X. n bolts.
function flange(p, mat, x, y, z, r, o = {}) {
  const R = o.R || r * 1.5 + .022, t = o.t || .013 + r * .05, n = o.n ?? 6, c = { color: o.color, seg: o.seg || 12 }; if (o.pair) for (const s of [-1, 1]) p.rodX(mat, x + s * (t * .5 + .003), y, z, R, t, c); else p.rodX(mat, x, y, z, R, t, c);
  const b = (r + R) / 2 + .004, l = (o.pair ? t * 2 : t) + .03; around(n, (cy, cz, ang) => p.bar(o.bolt || 'galv', [x - l / 2, y + cy * b, z + cz * b], [x + l / 2, y + cy * b, z + cz * b], .015, .015, { color: '#aab0b3', roll: ang, skip: o.full ? undefined : '-y' }), PI / Math.max(1, n));
}
const flangeY = (p, mat, x, y, z, r, o) => p.at(x, y, z, 0, () => flange(p, mat, 0, 0, 0, r, o), 0, H);
const flangeZ = (p, mat, x, y, z, r, o) => p.at(x, y, z, -H, () => flange(p, mat, 0, 0, 0, r, o));
// Grooved coupling on a pipe along X
function coupling(p, x, y, z, r, o = {}) { const c = { color: o.color || '#8e1016' }; p.rodX('metal', x, y, z, r + .012, .05, { ...c, seg: 12 }); for (const s of [-1, 1]) { p.box('metal', x, y - .011, z + s * (r + .022), .05, .022, .03, c); p.pipe('galv', [x, y - .024, z + s * (r + .026)], [x, y + .024, z + s * (r + .026)], .006, { seg: 4 }); } }
// Handwheel, axis Y, centre at x,y,z
function wheel(p, x, y, z, R, o = {}) { const c = { color: o.color || C.red }; ring(p, 'metal', x, y, z, R, R * .095, { ...c, seg: 12, rs: 3 }); for (const a of [0, PI / 3, PI * 2 / 3]) p.bar('metal', [x - Math.cos(a) * R, y, z - Math.sin(a) * R], [x + Math.cos(a) * R, y, z + Math.sin(a) * R], R * .14, R * .07, { ...c, skip: '+z-z' }); p.cyl('metal', x, y - R * .1, z, R * .16, R * .24, { ...c, seg: 5 }); }
// Dial gauge facing +Z on a short stem that drops to y - drop
function gauge(p, x, y, z, r = .045, o = {}) { lathe(p, 'metal', x, y, z - .027, [[+r.toFixed(4), 0], [+r.toFixed(4), .03], [0, .03]], { rx: H, color: C.black, seg: 12 }); p.sign(dial(o.v ?? .45, o.unit || 'kPa'), x, y, z + .0045, r * 1.86, r * 1.86); if (o.drop) { p.pipe('metal', [x, y - r, z - .012], [x, y - r - o.drop, z - .012], .007, { color: C.brass }); p.box('metal', x, y - r - o.drop * .6, z - .012, .022, .022, .022, { color: C.brass }); } }
const FIN = (() => { const a = []; for (let i = 0; i < 18; i++) { const t = -i / 18 * PI * 2, d = PI / 18; for (const [e, r] of [[-.3, 1], [.3, 1], [.7, .86], [1.3, .86]]) a.push([Math.cos(t - e * d) * r, Math.sin(t - e * d) * r]); } return a.reverse(); })();
// TEFC motor with its shaft toward +X. x,y,z = centre of the body, r = body radius, L = body length.
function motor(p, x, y, z, r, L, o = {}) {
  const c = { color: o.color || '#4e6c82' }; section(p, 'metal', `fin${r}`, FIN.map(([a, b]) => [a * r, b * r]), L * .62, x + L * .04, y, z, { ...c, nocap: true });
  latheX(p, 'metal', x + L * .33, y, z, [[r * 1.02, 0], [r * 1.02, L * .04], [r * .8, L * .1], [0, L * .13]], { ...c, seg: 12 }); latheX(p, 'metal', x - L * .5, y, z, [[0, 0], [r * .9, 0], [r * 1.03, L * .03], [r * 1.03, L * .23]], { ...c, seg: 12 });
  p.sign(vents(5, 'x', 1), x - L * .502, y, z, r * 1.1, r * 1.1, { ry: -H }); p.rodX('metal', x + L * .57, y, z, r * .15, L * .16, { seg: 6, color: STEEL });
  for (const s of [-1, 1]) p.box('metal', x + s * L * .2, y - r * 1.18, z, L * .12, r * .55, r * 1.7, c); p.box('metal', x - L * .05, y - r * .3, z + r * 1.12, L * .3, r * .7, r * .5, c); ring(p, 'metal', x + L * .05, y + r * 1.12, z, r * .16, r * .05, { ...c, rx: H, seg: 7, rs: 3 });
  p.sign(art('mplate', 700, (g, w, h) => { fill(g, '#c9cdd0', 0, 0, w, h); for (let i = 0; i < 6; i++) fill(g, '#444', w * .07, h * (.14 + i * .14), w * (.4 + (i * 37 % 5) * .1), h * .05); }), x - L * .05, y + r * .06, z + r * 1.372, L * .2, r * .4);
}
// Liquid-tight flexible conduit
const whip = (p, pts, r = .013) => p.tube('plastic', pts, r, { color: '#5b6064', bend: .16, arc: 2, seg: 5 });
// Spring vibration isolator, top at y + h
function spring(p, x, y, z, h, r = .035) { p.box('metal', x, y, z, r * 3.4, .012, r * 3.4, { color: C.char }); const k = (h - .012) / 5; lathe(p, 'metal', x, y + .012, z, [[r, 0], [r * .62, k], [r, k * 2], [r * .62, k * 3], [r, k * 4], [r * .7, k * 5]], { color: '#d8a21c', seg: 5 }); }
// Double-wall equipment door proud of a +Z face. (x,y) bottom-left corner
function door(p, x, y, z, w, h, o = {}) { p.box('metal', x + w / 2, y, z, w, h, o.t || .03, { color: o.color, skip: '-z' }); const hx = o.left ? x + .05 : x + w - .05; if (o.handle !== false) for (const f of o.handles || [.5]) { p.box('metal', hx, y + h * f - .06, z + .015 + (o.t || .03) / 2, .024, .12, .03, { color: C.black, skip: '-z' }); } if (o.hinges !== false) { const ox = o.left ? x + w - .012 : x + .012; for (const f of [.14, .86]) p.cyl('metal', ox, y + h * f - .05, z + .022, .011, .1, { seg: 6, color: C.char }); } }
const box3 = (w, h, d) => [[0, 0, 0, w, h, d]];
const wallSolid = (w, h, d) => [[0, 0, d / 2, w, h, d]];

// ==== AIR SIDE =============================================================
const SHEET = 'ductGalv';
const LIP = .032;
// Duct joint ring (TDC flanges bolted at the corners) around a w x h section, plane at x. y = 0 at the underside of the sheet.
function tdc(p, x, w, h, o = {}) {
  const t = o.t || .024, c = { color: '#c2c9cd' }; const a = w / 2 + LIP; p.mm(SHEET, x - t / 2, h, -a, x + t / 2, h + LIP, a, { ...c, skip: '-y' }); p.mm(SHEET, x - t / 2, -LIP, -a, x + t / 2, 0, a, { ...c, skip: '+y' }); for (const s of [-1, 1]) p.mm(SHEET, x - t / 2, 0, s * w / 2, x + t / 2, h, s * a, { ...c, skip: s > 0 ? '-z+y-y' : '+z+y-y' });
  if (o.lite) return; for (const sz of [-1, 1]) for (const y of [-LIP * .5, h + LIP * .5]) p.bar(SHEET, [x - t / 2 - .012, y, sz * (w / 2 + LIP * .5)], [x + t / 2 + .012, y, sz * (w / 2 + LIP * .5)], .016, .016, { color: '#8f979b' });
  for (const s of [-1, 1]) for (const f of o.cleats || [.5]) p.box(SHEET, x, s > 0 ? h + LIP - .012 : -LIP - .003, (f - .5) * w, t + .012, .015, .11, { color: '#9aa2a6' });
}
// Brushed sealant either side of a joint
function mastic(p, x, w, h, sides) { const c = { color: '#83878a' }, e = .0035, j = () => .026 + p.rand() * .016; for (const s of sides) { const a = x + s * .012, q = [j(), j(), j(), j(), j()].map((d) => a + s * d), W = w / 2 + e; const P = [[-e, W], [h + e, W], [h + e, -W], [-e, -W], [-e, W]]; for (let i = 0; i < 4; i++) { const [y0, z0] = P[i], [y1, z1] = P[i + 1]; const A = [a, y0, z0], B = [q[i], y0, z0], D = [q[i + 1], y1, z1], E2 = [a, y1, z1]; s > 0 ? p.quad('plastic', A, B, D, E2, c) : p.quad('plastic', B, A, E2, D, c); } } }
const ductQuads = (x0, x1, w, h, e = 0) => { const a = w / 2 + e, b = -e, t = h + e; return [[[x0, b, a], [x1, b, a], [x1, t, a], [x0, t, a]], [[x1, b, -a], [x0, b, -a], [x0, t, -a], [x1, t, -a]], [[x0, t, a], [x1, t, a], [x1, t, -a], [x0, t, -a]], [[x0, b, -a], [x1, b, -a], [x1, b, a], [x0, b, a]]]; };
// Looking into an open duct end. s = -1 for the -X end.
function ductEnd(p, x, w, h, s, film, deep = .5) {
  const a = w / 2, d = x - s * deep; if (film) { p.box('plastic', x + s * .014, -.01, 0, .006, h + .02, w + .02, { color: '#5f9fd0', skip: s > 0 ? '-x' : '+x' }); return; }
  const c = { color: '#6f767a' }; const I = [[[x, 0, -a], [x, 0, a], [d, 0, a], [d, 0, -a]], [[x, h, a], [x, h, -a], [d, h, -a], [d, h, a]], [[x, 0, a], [x, h, a], [d, h, a], [d, 0, a]], [[x, h, -a], [x, 0, -a], [d, 0, -a], [d, h, -a]]]; for (const q of I) p.quad(SHEET, ...(s < 0 ? q : [q[1], q[0], q[3], q[2]]), c);
  const e = [[d, 0, a], [d, 0, -a], [d, h, -a], [d, h, a]]; p.quad('plastic', ...(s > 0 ? e : [e[1], e[0], e[3], e[2]]), { color: C.pit });
}
const AIR = { SA: ['SUPPLY AIR', '#1256a8'], RA: ['RETURN AIR', '#0f7a3c'], EA: ['EXHAUST AIR', '#8a5a14'], OA: ['OUTSIDE AIR', '#5a3d8a'] };
const ductTag = (o, w, h, n) => art(`dt${o}${w}${h}${n}`, 700, (g, W, Q) => { fill(g, '#fbfbf7', 0, 0, W, Q); fill(g, AIR[o][1], 0, 0, W, Q * .28); put(g, AIR[o][0], W / 2, Q * .15, Q * .24, { fg: '#fff', max: W * .9 }); put(g, `PC ${n}`, W * .05, Q * .45, Q * .22, { al: 'left', w: 800 }); put(g, `${Math.round(w * 1000)} x ${Math.round(h * 1000)}`, W * .05, Q * .68, Q * .2, { al: 'left', max: W * .55 }); put(g, 'LEVEL 4  TDC', W * .05, Q * .87, Q * .14, { al: 'left', w: 600 }); let x = W * .62; for (let i = 0; x < W * .95; i++) { const t = 1 + (i * 7 % 3); fill(g, '#111', x, Q * .4, t, Q * .45); x += t + 1 + (i % 2); } });
const flowArrow = (o) => art('flow' + o, 260, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#1a1a1a'; g.lineWidth = h * .1; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * .62, h * .5); g.lineTo(w * .95, h * .47); g.moveTo(w * .86, h * .2); g.lineTo(w * .95, h * .47); g.lineTo(w * .85, h * .75); g.stroke(); put(g, o, w * .3, h * .54, h * .9, { w: 700, fg: '#1a1a1a' }); });
const chamfer = (w, h, e, c) => { const a = w / 2 + e, b = -e, t = h + e; return [[-a + c, b], [a - c, b], [a, b + c], [a, t - c], [a - c, t], [-a + c, t], [-a, t - c], [-a, b + c]]; };
const LAG = .038;
function ductShell(p, len, w, h, o) {
  const n = Math.max(1, Math.round(len / 1.5)), L = len / n, x0 = -len / 2, wr = o.wrap === true ? 1 : Math.min(1, +o.wrap || 0), xw = x0 + len * wr, key = `${w}|${h}`;
  const bare = []; for (let i = 0; i < n; i++) { const a = x0 + i * L, b = a + L; if (b > xw + .01) bare.push([Math.max(a, xw - .05), b]); }
  for (const [a, b] of bare) p.geo(SHEET, cached(`dq${key}|${(b - a).toFixed(3)}`, () => facets(ductQuads((a - b) / 2, (b - a) / 2, w, h), o.lite ? 0 : Math.min(.011, Math.min(w, h) * .022))), (a + b) / 2, 0, 0, { uvU: 1.2 / (b - a) }); // one texture tile per section: its sealed seam falls under the flange
  if (wr < 1) p.mm(SHEET, Math.max(x0, xw), h - .001, w / 2 - .018, -x0, h + .008, w / 2 + .006, { color: '#aab2b6', skip: '-y' }); // longitudinal lock seam
  for (let i = 0; i <= n; i++) { const x = x0 + i * L; if (x < xw - .02 || (wr === 1 && i === n)) continue; const e = i === 0 ? 1 : i === n ? -1 : 0; tdc(p, x + e * .006, w, h, { t: e ? .012 : .024, lite: o.lite, cleats: w > .7 ? [.25, .75] : [.5] }); if (!o.lite) mastic(p, x, w, h, e ? [e] : [-1, 1]); }
  if (wr > 0) {
    const cf = Math.min(.035, h * .12); section(p, 'foil', `lag${key}`, chamfer(w, h, LAG, cf), len * wr, x0 + len * wr / 2, 0, 0, { nocap: true }); const bands = []; for (let x = x0; x < xw - .02; x += L) bands.push(x === x0 ? x + .04 : x); bands.push(xw - .04);
    for (const x of bands) section(p, 'foil', `tape${key}`, chamfer(w, h, LAG + .004, cf), .078, x, 0, 0, { color: '#f4f6f6' }); p.mm('foil', x0, h * .5 - .035, w / 2 + LAG, xw, h * .5 + .035, w / 2 + LAG + .003, { color: '#f4f6f6', skip: '-z-x+x' });
    if (wr < 1) { const a = w / 2, e = LAG - .002; for (const [y0, z0, y1, z1] of [[h, -a - e, h + e, a + e], [-e, -a - e, 0, a + e], [0, a, h, a + e], [0, -a - e, h, -a]]) p.mm('plastic', xw - .01, y0, z0, xw + .012, y1, z1, { color: '#cdb869' }); }
  }
  if (o.ends !== false) { ductEnd(p, x0, w, h, -1, o.capped); ductEnd(p, -x0, w, h, 1, o.capped); }
}
add('duct', {
  size: (o) => [o.len ?? 3, (o.h ?? .4), (o.w ?? .6)], solids: null, cast: true,
  // extra: capped (plastic film on open ends), service SA|RA|EA|OA, spacing (max hanger spacing), lite, wrap may be 0..1 for partly insulated
  build(p, o) {
    const len = o.len ?? 3, w = o.w ?? .6, h = o.h ?? .4, sv = AIR[o.service] ? o.service : 'SA'; ductShell(p, len, w, h, o); const z = w / 2 + (o.wrap ? LAG : 0) + .006, n = 100 + Math.round((len * 37 + w * 910 + h * 530) % 89);
    if (!o.lite) { const s = Math.min(1, h / .3), at = len > 1.6 ? -len / 2 + .42 : -len * .2; if (!o.wrap) p.sign(ductTag(sv, w, h, n), at, h * .62, z, .24 * s, .13 * s); p.sign(flowArrow(sv), len > 1.6 ? len / 2 - .55 : len * .22, h * .45, z, .42 * s, .13 * s); }
    if (o.rod) { const y = o.wrap ? -LAG : 0, joints = Array.from({ length: Math.max(1, Math.round(len / 1.5)) + 1 }, (_, i) => -len / 2 + i * len / Math.max(1, Math.round(len / 1.5))); for (let x of spots(len, o.spacing)) { if (joints.some((j) => Math.abs(j - x) < .1)) x += .22; hang(p, x, y - .041, w + (o.wrap ? .2 : .13), h + o.rod); } }
  },
});
add('duct-elbow', {
  // Radius elbow in plan: enters at x = -w (flow toward +X), leaves at z = +w. Centrelines cross at the origin.
  size: (o) => [(o.w ?? .6) * 1.5, o.h ?? .4, (o.w ?? .6) * 1.5], solids: null, cast: true,
  build(p, o) {
    const w = o.w ?? .6, h = o.h ?? .4, e = o.wrap ? LAG : 0, mat = o.wrap ? 'foil' : SHEET, n = 7, ri = w / 2 - e, ro = w * 1.5 + e, y0 = -e, y1 = h + e, R = w;
    p.geo(mat, cached(`el${w}|${h}|${e}`, () => { const P = [], N = [], U = [], I = []; const v = (r, a, y, nx, ny, nz, u, t) => { P.push(-R + r * Math.sin(a), y, R - r * Math.cos(a)); N.push(nx, ny, nz); U.push(u, t); }; for (let i = 0; i < n; i++) { const a = i / n * H, b = (i + 1) / n * H; for (const [r, s] of [[ro, 1], [ri, -1]]) { const k = P.length / 3; for (const [t, y] of [[a, y0], [b, y0], [b, y1], [a, y1]]) v(r, t, y, s * Math.sin(t), 0, -s * Math.cos(t), r * t, y); s > 0 ? I.push(k, k + 2, k + 1, k, k + 3, k + 2) : I.push(k, k + 1, k + 2, k, k + 2, k + 3); } for (const [y, s] of [[y1, 1], [y0, -1]]) { const k = P.length / 3; for (const [r, t] of [[ri, a], [ro, a], [ro, b], [ri, b]]) v(r, t, y, 0, s, 0, r * Math.sin(t), r * Math.cos(t)); s > 0 ? I.push(k, k + 2, k + 1, k, k + 3, k + 2) : I.push(k, k + 1, k + 2, k, k + 2, k + 3); } } return meshGeo(P, N, U, I); }), 0, 0, 0);
    for (const [x, z, ry] of [[-R, 0, 0], [0, R, -H]]) p.at(x, 0, z, ry, () => { const s = ry ? -1 : 1; if (o.wrap) section(p, 'foil', `tape${w}|${h}`, chamfer(w, h, LAG + .004, Math.min(.035, h * .12)), .078, s * .04, 0, 0, { color: '#f4f6f6' }); else { tdc(p, s * .006, w, h, { t: .012 }); mastic(p, 0, w, h, [s]); } if (o.ends !== false) ductEnd(p, 0, w, h, -s, o.capped, .1); });
    if (!o.wrap) for (const r of [ri, ro]) for (let i = 0; i < n; i++) { const a = i / n * H, b = (i + 1) / n * H; p.bar(SHEET, [-R + r * Math.sin(a), h + .003, R - r * Math.cos(a)], [-R + r * Math.sin(b), h + .003, R - r * Math.cos(b)], .02, .01, { color: '#aab2b6', skip: '-y+z-z' }); }
    if (o.rod) p.at(-R + w * .7071, 0, R - w * .7071, -PI / 4, () => hang(p, 0, -.041 - e, w + (o.wrap ? .2 : .13), h + o.rod));
  },
});
add('duct-stack', {
  size: [3.1, 1.35, 1.5], mass: 420, cast: true,
  build(p) {
    for (const x of [-1.1, 0, 1.1]) p.box('lumber', x, 0, 0, .09, .09, 1.45);
    const put1 = (x, y, z, L, w, h, sv, n, film = true, ry = 0) => p.at(x, y + LIP, z, ry, () => { p.geo(SHEET, cached(`dq${w}|${h}|${L.toFixed(3)}`, () => facets(ductQuads(-L / 2, L / 2, w, h), .009)), 0, 0, 0, { uvU: 1.2 / L }); for (const s of [-1, 1]) { tdc(p, s * (L / 2 - .006), w, h, { t: .012, lite: true }); ductEnd(p, s * L / 2, w, h, s, film); } p.mm(SHEET, -L / 2, h, w / 2 - .02, L / 2, h + .008, w / 2 + .006, { color: '#aab2b6' }); p.sign(ductTag(sv, w, h, n), -L / 2 + .3, h * .6, w / 2 + .012, .24, .13); });
    put1(-.78, .09, .33, 1.5, .7, .4, 'SA', 117); put1(.78, .09, .33, 1.5, .7, .4, 'SA', 118); put1(-.78, .09, -.42, 1.5, .5, .4, 'RA', 206); put1(.78, .09, -.42, 1.5, .5, .4, 'RA', 207, false);
    put1(-.72, .56, .28, 1.5, .6, .35, 'SA', 121); put1(.8, .56, .28, 1.42, .6, .35, 'SA', 122); put1(-.3, .985, .24, 1.5, .45, .3, 'EA', 131, true, .06);
    p.at(-.5, .56, -.4, .12, () => { for (let i = 0; i < 5; i++) { p.box(SHEET, 0, i * .012, -.1 + i * .008, .9, .01, .5, { color: i % 2 ? '#b9c0c4' : '#d6dcdf' }); } }); // loose cleats and flat stock
    for (const x of [-1.25, -.3, .35, 1.25]) { p.mm('plastic', x - .009, .09, .725, x + .009, .56, .73, { color: C.black }); p.mm('plastic', x - .009, .535, -.7, x + .009, .54, .72, { color: C.black }); }
  },
});
add('vav', {
  // Air enters the round collar at -X and leaves at +X. Controls and reheat piping face +Z.
  size: [1.35, .36, .72], solids: null, cast: true,
  build(p, o) {
    const w = .5, h = .36; p.geo(SHEET, cached('vavbox', () => facets(ductQuads(-.45, .45, w, h), .006)), 0, 0, 0, { uvU: 1.2 / .9 }); p.box(SHEET, -.449, 0, 0, .004, h, w, { color: '#b5bcc0' }); p.box(SHEET, .449, 0, 0, .004, h, w, { color: '#b5bcc0' });
    p.pipe(SHEET, [-.69, h / 2, 0], [-.45, h / 2, 0], .125, { seg: 16 }); p.rodX('plastic', -.67, h / 2, 0, .12, .004, { color: C.pit, seg: 16 }); p.pipe(SHEET, [-.625, h / 2, 0], [-.61, h / 2, 0], .131, { seg: 16, color: '#aab2b6' }); p.bar(SHEET, [-.6, h / 2 - .12, 0], [-.6, h / 2 + .12, 0], .012, .02); // flow cross
    p.at(.55, 0, 0, 0, () => { p.box(SHEET, 0, .02, 0, .2, h - .04, w - .02, { color: '#cfd5d8' }); for (const s of [-1, 1]) p.box(SHEET, s * .1, -.004, 0, .012, h + .008, w + .03, { color: '#aab2b6' }); for (let i = 0; i < 4; i++) p.tube('copper', [[0, .045 + i * .075, w / 2 - .01], [0, .045 + i * .075, w / 2 + .025], [0, .085 + i * .075, w / 2 + .025], [0, .085 + i * .075, w / 2 - .01]], .008, { bend: .018, arc: 1, seg: 4 }); });
    ductEnd(p, .66, w - .04, h - .06, 1);
    for (const [y, x, s] of [[.09, .5, 0], [.27, .6, 1]]) { p.tube('copper', [[x, y, w / 2 - .02], [x, y, w / 2 + .09], [x, y + (s ? .16 : .34), w / 2 + .09]], .011, { bend: .02, seg: 5, arc: 2 }); p.box('metal', x, y + (s ? .08 : .1), w / 2 + .09, .034, .045, .034, { color: C.brass }); } p.box('plastic', .5, .24, w / 2 + .12, .07, .06, .08, { color: '#d8dadb' }); // reheat valve and actuator
    p.box('metal', -.08, .05, w / 2 + .055, .36, .27, .11, { color: '#c6cbcd' }); p.sign(screen('vav', ['BOX CONTROLLER', 'Flow|210 L/s', 'Damper|46 %', 'Reheat|0 %']), -.14, .215, w / 2 + .1125, .12, .08); p.sign(plate(o.tag || 'VAV-4-17', { bg: '#fff', fg: '#111' }), .02, .11, w / 2 + .1125, .13, .045); p.sign(danger('24 V and 120 V inside'), -.17, .1, w / 2 + .1125, .1, .06);
    p.box('plastic', -.33, .12, w / 2 + .05, .1, .12, .09, { color: '#33383c' }); p.rodZ('galv', -.33, .18, w / 2 + .1, .008, .06, { seg: 6 }); for (const [c, d] of [['#c43a32', 0], ['#2b6fc0', .02]]) p.tube('plastic', [[-.6, h / 2 + .125, .02 + d], [-.6, h + .04, .06 + d], [-.3, h + .035, w / 2 + .03 + d], [-.2, .32, w / 2 + .06]], .004, { color: c, bend: .05, seg: 4, arc: 1 });
    p.sign(flowArrow('SA'), .3, .2, w / 2 + .004, .24, .08); if (o.rod) for (const x of [-.36, .36]) hang(p, x, -.041, w + .12, h + o.rod);
  },
});
add('flex-duct', {
  // Insulated flexible duct through pts [[x,y,z],...]; r = outside radius
  size: [1.6, .5, .5], solids: null, cast: true,
  build(p, o) {
    const pts = o.pts || [[-.8, .3, 0], [-.45, .3, 0], [-.05, .24, .14], [.35, .34, .06], [.62, .32, 0], [.7, .1, 0], [.7, 0, 0]], r = o.r || .125; ribbed(p, 'foil', pts, r, .08, .11, { seg: 8 });
    const end = (a, b) => { const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize().multiplyScalar(.07), A = [a[0], a[1], a[2]]; p.pipe('foil', [A[0] - d.x * .3, A[1] - d.y * .3, A[2] - d.z * .3], [A[0] + d.x, A[1] + d.y, A[2] + d.z], r * 1.02, { seg: 12, color: '#f2f4f4' }); p.pipe('plastic', [A[0] + d.x * .35, A[1] + d.y * .35, A[2] + d.z * .35], [A[0] + d.x * .5, A[1] + d.y * .5, A[2] + d.z * .5], r * 1.05, { seg: 12, color: C.black }); };
    end(pts[0], pts[1]); end(pts[pts.length - 1], pts[pts.length - 2]);
    if (o.rod) { const m = pts[Math.floor(pts.length / 2)]; p.box('galv', m[0], m[1] - r - .006, m[2], .04, .004, r * 1.6, GALV); for (const s of [-1, 1]) p.bar('galv', [m[0], m[1] - r, m[2] + s * r * .8], [m[0], Math.max(...pts.map((q) => q[1])) + r + o.rod, m[2] + s * r * .35], .025, .002, GALV); }
  },
});
// Four sloped faces from an outer square (half a0 at y0) to an inner one (half a1 at y1), visible from below
const cone4 = (p, mat, a0, y0, a1, y1, o) => { for (let i = 0; i < 4; i++) p.at(0, 0, 0, i * H, () => p.quad(mat, [-a1, y1, a1], [a1, y1, a1], [a0, y0, a0], [-a0, y0, a0], o)); };
add('diffuser', {
  size: (o) => [o.size ?? .6, .25, o.size ?? .6], solids: null, cast: false,
  build(p, o) {
    const s = (o.size ?? .6) / 2 - .003, c = { color: '#f1f1ec' }, f = s * .93; for (const [a, b, d, e] of [[-s, f, s, s], [-s, -s, s, -f], [-s, -f, -f, f], [f, -f, s, f]]) p.mm('plastic', a, -.005, b, d, .012, e, c);
    for (let i = 0; i < 4; i++) { const a = f * (1 - i * .235); cone4(p, 'plastic', a, i ? -.004 - i * .001 : 0, a - f * .2, .05, { ...c, color: i % 2 ? '#e6e6e1' : '#f3f3ee' }); if (i) cone4(p, 'plastic', a - f * .19, .052, a + .001, -.004 - i * .001, { color: '#c9c9c4' }); } p.mm('plastic', -f, .055, -f, f, .06, f, { color: '#2a2c2d', skip: '+y' });
    p.box('galv', 0, .006, 0, f * 2.02, .124, f * 2.02, { color: '#cfd4d6', skip: '-y' }); p.cyl('galv', 0, .13, 0, Math.min(.125, s * .55), .11, { seg: 14, open: true }); ring(p, 'galv', 0, .2, 0, Math.min(.125, s * .55), .005, { seg: 14 });
    if (o.film) p.mm('plastic', -s * .98, -.009, -s * .98, s * .98, -.007, s * .98, { color: '#5f9fd0' });
  },
});
add('grille', {
  // Ceiling egg-crate return by default. wall:true makes a louvred wall grille facing +Z (back at z = 0, y = 0 bottom).
  size: (o) => (o.wall ? [o.w ?? .6, o.h ?? .3, .03] : [o.w ?? .6, .12, o.d ?? .6]), solids: null, cast: false,
  build(p, o) {
    const c = { color: '#f1f1ec' };
    if (o.wall) { const w = o.w ?? .6, h = o.h ?? .3, b = .028; for (const [x0, y0, x1, y1] of [[-w / 2, 0, w / 2, b], [-w / 2, h - b, w / 2, h], [-w / 2, b, -w / 2 + b, h - b], [w / 2 - b, b, w / 2, h - b]]) p.mm('plastic', x0, y0, 0, x1, y1, .012, c); p.mm('plastic', -w / 2 + b, b, .001, w / 2 - b, h - b, .003, { color: C.pit }); const n = Math.round((h - b * 2) / .02); for (let i = 0; i < n; i++) p.box('plastic', 0, b + (i + .3) * (h - 2 * b) / n, .008, w - b * 2, .003, .017, { ...c, rx: .6, skip: '+x-x' }); for (const s of [-1, 1]) p.rodZ('galv', s * (w / 2 - b / 2), h / 2, .012, .004, .004, { seg: 6 }); return; }
    const w = o.w ?? .6, d = o.d ?? .6, b = .025; for (const [x0, z0, x1, z1] of [[-w / 2, -d / 2, w / 2, -d / 2 + b], [-w / 2, d / 2 - b, w / 2, d / 2], [-w / 2, -d / 2 + b, -w / 2 + b, d / 2 - b], [w / 2 - b, -d / 2 + b, w / 2, d / 2 - b]]) p.mm('plastic', x0, -.005, z0, x1, .01, z1, c);
    const nx = 15, nz = Math.round(nx * d / w); for (let i = 1; i < nx; i++) p.box('plastic', -w / 2 + b + (w - 2 * b) * i / nx, -.001, 0, .003, .016, d - b * 2, { ...c, skip: '+y+z-z' }); for (let i = 1; i < nz; i++) p.box('plastic', 0, -.0005, -d / 2 + b + (d - 2 * b) * i / nz, w - b * 2, .016, .003, { color: '#e2e2dd', skip: '+y+x-x' });
    p.mm('plastic', -w / 2 + b, .06, -d / 2 + b, w / 2 - b, .064, d / 2 - b, { color: C.pit }); p.box('galv', 0, .012, 0, w - .03, .1, d - .03, { color: '#cfd4d6', skip: '-y' });
  },
});
add('damper', {
  // Fire/smoke damper in a sleeve, airflow along X, actuator on the +Z side.
  size: (o) => [.5, o.h ?? .4, (o.w ?? .6) + .3], solids: null, cast: true,
  build(p, o) {
    const w = o.w ?? .6, h = o.h ?? .4, L = .5, a = w / 2; for (const q of [[[-L / 2, 0, a], [L / 2, h, a + .003]], [[-L / 2, 0, -a - .003], [L / 2, h, -a]], [[-L / 2, h, -a], [L / 2, h + .003, a]], [[-L / 2, -.003, -a], [L / 2, 0, a]]]) p.mm(SHEET, ...q[0], ...q[1]);
    const n = Math.max(2, Math.round(h / .13)), open = o.open === false ? 0 : 1; for (let i = 0; i < n; i++) { const y = h * (i + .5) / n; p.at(0, y, 0, 0, () => { p.box('galv', 0, -.004, 0, h / n * .97, .008, w - .03, { color: '#aeb6ba', rz: open ? (i % 2 ? .18 : -.18) : H * .96 }); p.rodZ('galv', 0, 0, 0, .008, w, { seg: 6 }); }); } p.bar('galv', [-.05, h * .16, a - .03], [-.05, h * .84, a - .03], .006, .02, { color: '#888f93' });
    const m = a + .003; for (const x of [-.09, .09]) { for (const [y0, y1] of [[h, h + .045], [-.045, 0]]) p.mm('galv', x - .003, y0, -m - .045, x + .003, y1, m + .045, GALV); for (const s of [-1, 1]) p.mm('galv', x - .003, 0, s * m, x + .003, h, s * (m + .045), GALV); }
    p.box('metal', .18, h * .3, m + .1, .13, .24, .12, { color: '#d27a1c' }); p.box('galv', .18, h * .3 - .02, m + .02, .17, .28, .04, GALV); p.rodZ('galv', .18, h * .3 + .19, m + .05, .009, .1, { seg: 6 }); p.sign(plate('120 V FAIL CLOSED', { bg: '#fff', fg: '#111' }), .18, h * .3 + .07, m + .1615, .11, .04); whip(p, [[.18, h * .3 + .24, m + .1], [.18, h + .12, m + .1], [.3, h + .2, m + .02]], .011);
    p.sign({ head: 'FIRE / SMOKE DAMPER', text: 'FSD-4-06  Access panel required  Do not block', headBg: '#c0141c', bg: '#fff', fg: '#111', border: '#c0141c', px: 520 }, -.17, h * .5, m + .003, .14, .15); p.sign(flowArrow('SA'), 0, h * .84, m + .003, .2, .06);
    if (o.rod) for (const x of [-.2, .2]) hang(p, x, -.044, w + .15, h + o.rod);
  },
});
add('trapeze', {
  size: (o) => [o.w ?? 1, o.rod ?? .8, .05], solids: null, cast: false,
  build(p, o) { const w = o.w ?? 1, top = o.rod ?? .8; const go = () => { strut(p, 0, 0, 0, w + .1); for (const s of [-1, 1]) rod(p, s * w / 2, 0, 0, top); for (const y of o.tiers || []) { strut(p, 0, y, 0, w + .1); for (const s of [-1, 1]) for (const [a, q] of [[-.012, .012], [.041, .012]]) p.box('galv', s * w / 2, y + a, 0, .032, q, .032, GALV); } }; o.axis === 'x' ? p.at(0, 0, 0, H, go) : go(); },
});
add('clevis', {
  size: (o) => [(o.r ?? .06) * 2 + .03, o.rod ?? .6, .04], solids: null, cast: false,
  // extra: shield (galvanized saddle under pipe insulation), centre, axis
  build(p, o) {
    const r = o.r ?? .06, top = (o.rod ?? .6) + (o.centre ? r : 0), w = Math.max(.025, r * .32), t = .004, n = 6, c = { color: '#c3cacd' }; const go = () => {
      for (let i = 0; i < n; i++) { const a = PI + i / n * PI, b = PI + (i + 1) / n * PI, A = [Math.cos(a) * (r + t / 2), r + Math.sin(a) * (r + t / 2), 0], B = [Math.cos(b) * (r + t / 2), r + Math.sin(b) * (r + t / 2), 0]; p.at(0, 0, 0, 0, () => p.bar('galv', A, B, w, t, { ...c, skip: '+z-z' })); }
      const yb = r * 2 + .018, yt = yb + r * .55 + .02; for (const s of [-1, 1]) { p.box('galv', s * (r + t / 2), r, 0, t, yb - r + .02, w, c); p.box('galv', s * (r - t * .6), yb - .02, 0, t, yt - yb - r * .2 + .02, w, { color: '#aeb6ba' }); p.bar('galv', [s * (r - t * .6), yt - r * .2, 0], [s * .018, yt, 0], w, t, { color: '#aeb6ba' }); p.rodX('galv', s * (r + .009), yb, 0, .009, .01, { seg: 6, color: '#8f979b' }); }
      p.box('galv', 0, yt - t / 2, 0, .04, t, w, { color: '#aeb6ba' }); p.pipe('galv', [-r - .012, yb, 0], [r + .012, yb, 0], .005, { seg: 4 }); p.pipe('galv', [0, yt - .03, 0], [0, top, 0], .0055, { seg: 4, color: '#9ea5a9' }); for (const y of [yt + t / 2, yt - .016]) p.box('galv', 0, y, 0, .02, .012, .02, GALV); p.box('galv', 0, top - .022, 0, .026, .022, .026, { color: '#8d9498' });
      if (o.shield) for (let i = 0; i < 6; i++) { const a = PI * 1.15 + i / 6 * PI * .7, b = PI * 1.15 + (i + 1) / 6 * PI * .7; p.bar('galv', [Math.cos(a) * (r + .001), r + Math.sin(a) * (r + .001), 0], [Math.cos(b) * (r + .001), r + Math.sin(b) * (r + .001), 0], .3, .002, { ...c }); }
    }; p.at(0, o.centre ? -r : 0, 0, o.axis === 'x' ? H : 0, go);
  },
});

// ==== PIPING AND CENTRAL PLANT =============================================
const IRON = '#39434a';
// Brass tag on a bead chain
const tag = (p, x, y, z, text) => { p.pipe('metal', [x, y + .055, z], [x, y + .012, z + .004], .0016, { seg: 4, color: C.brass }); p.sign(roundTag(text), x, y - .012, z + .005, .05, .05, { rz: .08 }); };
// Valve with its centreline on the origin, pipe along X. Returns half its face-to-face length.
function valveAt(p, kind, r, o = {}) {
  const small = r < .032, col = o.color || (o.fire ? C.red : small ? C.bronze : IRON), c = { color: col }, big = { n: o.n ?? (r > .07 ? 8 : 4), color: col, seg: 12, full: !o.wafer }; let half = small ? r * 2.6 + .012 : r * 1.7 + .05;
  const ends = () => { if (small) for (const s of [-1, 1]) p.rodX('metal', s * (half - r * .55), 0, 0, r * 1.45, r * 1.1, { ...c, seg: 6 }); else for (const s of [-1, 1]) flange(p, 'metal', s * (half - .012), 0, 0, r, { ...big, t: .03 }); };
  if (kind === 'butterfly') {
    half = .03 + r * .12; p.rodX('metal', 0, 0, 0, r * 1.62, half * 1.5, { ...c, seg: 12 }); if (!o.wafer) for (const s of [-1, 1]) flange(p, 'metal', s * half, 0, 0, r, { ...big, t: .02, color: IRON }); p.cyl('metal', 0, r * 1.4, 0, r * .28 + .01, r * .9 + .03, { ...c, seg: 8 }); const y = r * 2.3 + .03;
    if (r > .07 && o.lever !== true) { p.box('metal', 0, y, .02, .085, .07, .11, { color: '#54636d' }); p.rodZ('metal', .0, y + .035, .12, .008, .1, { seg: 6, color: STEEL }); p.at(0, y + .035, .17, 0, () => wheel(p, 0, 0, 0, r * .95, { color: o.wheel }), H); p.box('metal', 0, y + .07, .02, .05, .012, .05, { color: C.yellow }); }
    else { p.box('metal', 0, y, 0, .07, .008, .07, { color: '#8b949a' }); p.bar('metal', [0, y + .02, 0], [r * 2.6 + .06, y + .035, 0], .024, .01, { color: C.black }); p.bar('metal', [r * 1.2, y + .034, 0], [r * 2.6 + .07, y + .042, 0], .03, .02, { color: o.wheel || C.red }); }
    if (o.tag !== false) tag(p, -.05, y - .03, .035, o.tag || 'CHW 12'); return half;
  }
  if (kind === 'ball') {
    p.rodX('metal', 0, 0, 0, r * 1.75, r * 2.4, { ...c, seg: 12 }); half = r * 2.4; ends(); p.cyl('metal', 0, r * 1.5, 0, r * .55, r * .9, { ...c, seg: 6 }); const y = r * 2.45, on = o.closed ? 0 : 1; p.at(0, y, 0, on ? 0 : H, () => { p.box('metal', r * 1.4, 0, 0, r * 3.6, .004, r * .9, { color: STEEL }); p.bar('plastic', [r * 1.6, .004, 0], [r * 5.4, .012 + r * .3, 0], r * 1.15, .012, { color: o.wheel || '#1b5fb3' }); p.cyl('metal', 0, .003, 0, r * .4, .008, { seg: 6, color: STEEL }); }); if (o.tag !== false) tag(p, 0, -r * 1.75 - .05, .004, o.tag || 'HW 27'); return half;
  }
  if (kind === 'check') { latheX(p, 'metal', -half, 0, 0, [[r, 0], [r * 1.2, half * .4], [r * 1.65, half * .9], [r * 1.55, half * 1.3], [r * 1.1, half * 1.8], [r, half * 2]], c); ends(); p.cyl('metal', 0, r * 1.1, 0, r * 1.25, r * .5, { ...c, seg: 12 }); p.cyl('metal', 0, r * 1.6, 0, r * 1.55, r * .28, { ...c, seg: 12 }); around(6, (a, b) => p.box('galv', a * r * 1.32, r * 1.86, b * r * 1.32, r * .2, r * .14, r * .2)); p.sign(art('arrow', 500, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#f4f4ee'; g.fillRect(0, h * .36, w * .6, h * .28); g.beginPath(); g.moveTo(w * .55, 0); g.lineTo(w, h * .5); g.lineTo(w * .55, h); g.fill(); }), 0, 0, r * 1.68, r * 1.5, r * .5); if (o.tag !== false) tag(p, half * .5, r * 1.2, r * 1.3, o.tag || 'CHW 13'); return half; }
  if (kind === 'balancing') { p.rodX('metal', 0, 0, 0, r * 1.35, r * 4, { ...c, seg: 10 }); half = r * 2.9; ends(); p.at(0, 0, 0, 0, () => { p.cyl('metal', 0, r * .6, 0, r * .85, r * 1.8, { ...c, seg: 8 }); p.cyl('plastic', 0, r * 2.4, 0, r * 1.15, r * 1.5, { color: '#c9331f', seg: 12 }); p.cyl('plastic', 0, r * 3.9, 0, r * .8, r * .2, { color: C.white, seg: 12 }); }, 0, -.6); for (const s of [-1, 1]) p.at(s * r * .9, r * .9, r * .6, 0, () => { p.cyl('metal', 0, 0, 0, r * .24, r * 1.1, { color: C.brass, seg: 6 }); p.cyl('plastic', 0, r * 1.1, 0, r * .3, r * .5, { color: s > 0 ? '#2456b0' : '#c9331f', seg: 6 }); }, .6); if (o.tag !== false) tag(p, 0, -r * 1.35 - .05, .004, o.tag || 'BV 08'); return half; }
  // gate, globe and control share a globular body with a bolted bonnet
  latheX(p, 'metal', -half, 0, 0, [[r, 0], [r * 1.12, half * .35], [r * 1.5, half * .75], [r * 1.5, half * 1.25], [r * 1.12, half * 1.65], [r, half * 2]], { ...c, seg: small ? 8 : 12 }); ends(); const b = r * 1.3, e = Math.max(r, .02);
  lathe(p, 'metal', 0, 0, 0, [[r * 1.05, 0], [r * 1.0, b + e * .4], [r * 1.5, b + e * .4], [r * 1.5, b + e * .9], [r * .75, b + e * .95], [r * .5, b + e * 1.8], [r * .62, b + e * 1.85], [r * .62, b + e * 2.15], [0, b + e * 2.15]], { ...c, seg: small ? 7 : 10 }); if (!small) around(6, (a, d) => p.box('galv', a * r * 1.28, b + e * .9, d * r * 1.28, e * .2, e * .16, e * .2, { skip: '-y' })); const y = b + e * 2.15;
  if (kind === 'control') { p.cyl('metal', 0, y, 0, .009, .09, { seg: 6, color: STEEL }); for (const s of [-1, 1]) p.box('metal', s * e * .55, y - .02, 0, .012, .11, .03, { color: '#8b949a' }); p.box('plastic', 0, y + .085, 0, .12, .17, .1, { color: '#e4e4de' }); p.box('plastic', 0, y + .255, 0, .1, .02, .085, { color: '#d8641c' }); p.sign(plate(o.tag || 'TCV-4-06', { bg: '#fff', fg: '#111' }), 0, y + .2, .052, .1, .035); p.sign(art('stroke', 700, (g, w, h) => { fill(g, '#222', 0, 0, w, h); fill(g, '#d8641c', w * .3, h * .35, w * .4, h * .08); for (let i = 0; i < 9; i++) fill(g, '#fff', w * .1, h * (.08 + i * .1), w * .18, h * .02); }), 0, y + .13, .052, .025, .07); whip(p, [[.06, y + .12, 0], [.13, y + .12, 0], [.15, y + .26, -.03]], .009); return half; }
  const wy = kind === 'globe' || small ? y + e * 1.1 : y + e * 2.3; if (!small && kind !== 'globe') for (const s of [-1, 1]) p.bar('metal', [s * e * .62, y - e * .3, 0], [s * e * .42, wy, 0], e * .22, e * .3, c); if (!small && kind !== 'globe') p.cyl('metal', 0, wy - e * .2, 0, e * .5, e * .4, { ...c, seg: 8 });
  p.cyl('metal', 0, y, 0, Math.max(.005, e * .13), wy - y + (kind === 'globe' || o.closed || small ? e * .4 : e * 2.4), { seg: 6, color: STEEL }); wheel(p, 0, wy, 0, Math.max(.035, e * 1.55), { color: o.wheel }); if (o.tag !== false) tag(p, e * .75, wy - e * .8, e * .6, o.tag || (kind === 'globe' ? 'HW 14' : 'CHW 11')); return half;
}
add('valve', {
  size: (o) => { const r = o.r ?? .05; return [r * 5 + .1, r * 8, r * 3.4 + .05]; }, solids: null, cast: true,
  // kind: gate ball butterfly check globe control balancing. extra: closed, fire (red), tag text, centre
  build(p, o) { const r = o.r ?? .05; p.at(0, o.centre ? 0 : r, 0, 0, () => valveAt(p, o.kind || 'gate', r, o)); },
});
// Insulated riser with a painted jacket, pipe along Y
function lagged(p, x, z, y0, y1, r, key, o = {}) { const R = r + (o.lag ?? .035); p.cyl('metal', x, y0 - .06, z, r, .08, { color: IRON, seg: 12, open: true }); lathe(p, 'plastic', x, y0, z, [[0, 0], [R, 0], [R, +(y1 - y0).toFixed(3)]], { color: C.jacket, seg: 12 }); p.pipe('plastic', [x, y0 - .012, z], [x, y0 + .023, z], R + .004, { color: '#cfcdc4', seg: 12 }); if (key) pipeLabel(p, key, x, o.at ?? (y0 + y1) / 2, z, R + .001, { axis: 'y', dir: o.dir || 1, h: .07, region: p.o.region }); }
// Twin-sphere rubber flexible connector along Y
const flexConn = (p, x, y, z, r, L = .2) => { lathe(p, 'plastic', x, y, z, [[r, 0], [r * 1.42, L * .26], [r * 1.1, L * .5], [r * 1.42, L * .74], [r, L]], { color: C.black, seg: 10 }); for (const s of [-1, 1]) p.pipe('galv', [x + s * (r * 1.5 + .03), y - .05, z], [x + s * (r * 1.5 + .03), y + L + .05, z], .007, { seg: 4 }); };
function inertiaBase(p, L, W, o = {}) { const y = .07, t = .19; p.box('concrete', 0, y + .01, 0, L - .06, t, W - .06, { skip: '-y' }); for (const s of [-1, 1]) { p.box('metal', 0, y, s * (W / 2 - .02), L, t, .035, { color: o.color || '#2f3438' }); p.box('metal', s * (L / 2 - .02), y, 0, .035, t, W - .04, { color: o.color || '#2f3438' }); for (const x of [-L * .36, L * .36]) { p.box('metal', x, y + t * .72, s * (W / 2 + .045), .13, .016, .14, { color: '#2f3438' }); spring(p, x, .0, s * (W / 2 + .055), y + t * .72); } } return y + t + .01; }
add('pump', {
  // End-suction base-mounted pump. Both flanged risers end at y = riser (2.4): suction at x = .8, discharge at x = .34, pipe r = .084.
  size: (o) => [2.1, o.riser ?? 2.4, 1.05], solids: (o) => [[0, 0, 0, 2.1, .95, .95], [.57, .95, 0, .75, (o.riser ?? 2.4) - .95, .3]], mass: 950, cast: true,
  build(p, o) {
    const c = { color: o.color || C.blue }, top = o.riser ?? 2.4, r = .084, y0 = inertiaBase(p, 2.1, .86), cy = .67, sv = o.svc || 'chw', S = sv + 's';
    p.box('metal', -.16, y0, 0, 1.5, .045, .5, { ...c, skip: '-y' }); p.box('metal', -.62, y0 + .045, 0, .48, .16, .34, { ...c, skip: '-y' }); motor(p, -.62, cy, 0, .17, .62, { color: o.motor }); whip(p, [[-.65, cy - .06, .24], [-.65, cy - .06, .42], [-.65, .3, .52], [-.65, .02, .58]]);
    p.box('metal', -.14, y0 + .045, 0, .2, cy - y0 - .045, .22, { color: C.orange, skip: '-y+y' }); p.rodX('metal', -.14, cy, 0, .11, .2, { color: C.orange, seg: 10 }); p.sign(plate('DO NOT OPERATE WITHOUT GUARD', { bg: '#efb810', fg: '#111' }), -.14, cy - .1, .1115, .16, .05);
    latheX(p, 'metal', -.02, cy, 0, [[.03, -.03], [.075, 0], [.09, .02], [.09, .13], [.11, .16], [.17, .2], [.22, .22]], { ...c, seg: 10 }); p.box('metal', .08, y0 + .04, 0, .1, cy - y0 - .1, .16, c); p.box('metal', .06, cy + .085, .0, .026, .05, .026, { color: C.brass, skip: '-y' });
    latheX(p, 'metal', .21, cy, 0, [[0, 0], [.2, 0], [.265, .045], [.285, .11], [.265, .175], [.13, .235]], { ...c, seg: 14 }); for (const z of [-1, 1]) p.box('metal', .33, y0 + .04, z * .16, .12, cy - y0 - .2, .08, c); p.cyl('metal', .34, cy + .2, 0, r * 1.12, .19, { ...c, seg: 12, open: true }); p.box('metal', .34, cy + .15, 0, .2, .14, .13, { ...c, skip: '-y' });
    p.pipe('metal', [.42, cy, 0], [.56, cy, 0], r * 1.15, { ...c, seg: 12 }); flange(p, 'metal', .565, cy, 0, r, { ...c, t: .034 }); flangeY(p, 'metal', .34, cy + .39, 0, r, { ...c, t: .034 });
    // suction diffuser on an adjustable foot
    latheX(p, 'metal', .58, cy, 0, [[r * 1.1, 0], [r * 1.5, .1], [r * 1.55, .36]], { color: IRON, seg: 14 }); flange(p, 'metal', .955, cy, 0, r * 1.3, { color: IRON, t: .035, n: 5 }); p.box('metal', .985, cy - .03, 0, .05, .06, .06, { color: IRON, skip: '-x' }); p.cyl('metal', .8, cy + .05, 0, r * 1.15, .3, { color: IRON, seg: 12, open: true }); flangeY(p, 'metal', .8, cy + .39, 0, r, { color: IRON, t: .034 }); p.cyl('galv', .8, y0, 0, .022, cy - y0 - .1, { seg: 7, open: true }); p.box('galv', .8, y0, 0, .14, .012, .14); p.box('galv', .8, y0 + .08, 0, .055, .02, .055);
    const fy = cy + .41, L = .19; for (const x of [.34, .8]) { flexConn(p, x, fy, 0, r, L); flangeY(p, 'metal', x, fy + L + .015, 0, r, { color: IRON, t: .034 }); }
    // triple-duty valve on the discharge, butterfly on the suction
    const v = fy + L + .03; lathe(p, 'metal', .34, v, 0, [[r, 0], [r * 1.65, .13], [r * 1.65, .22], [r, .36]], { color: IRON, seg: 12 }); p.at(.34, v + .18, .06, 0, () => { p.cyl('metal', 0, 0, 0, r * .8, .13, { color: IRON, seg: 8, open: true }); p.cyl('metal', 0, .13, 0, r * .95, .025, { color: IRON, seg: 8 }); p.cyl('metal', 0, .15, 0, .012, .07, { seg: 6, color: STEEL }); p.box('metal', 0, .2, 0, .05, .02, .05, { color: C.red }); }, .85); flangeY(p, 'metal', .34, v + .375, 0, r, { color: IRON, t: .034 });
    p.at(.8, v + .06, 0, 0, () => valveAt(p, 'butterfly', r, { tag: 'CHW 21', wafer: true }), 0, H); lagged(p, .34, 0, v + .42, top, r, S, { dir: 1 }); lagged(p, .8, 0, v + .17, top, r, S.replace(/s$/, 'r'), { dir: -1, at: v + .62 });
    gauge(p, .34, v + .1, r * 1.65 + .06, .04, { v: .62 }); p.pipe('metal', [.34, v + .1, r * 1.65 - .04], [.34, v + .1, r * 1.65 + .04], .008, { color: C.brass, seg: 4 }); gauge(p, .69, fy - .1, r + .1, .04, { v: .3 }); p.tube('copper', [[.8, fy - .1, .06], [.8, fy - .1, r + .08], [.7, fy - .1, r + .08]], .006, { seg: 4 });
    p.sign(plate(o.tag || 'P-3', { px: 420 }), -.62, .165, .4115, .2, .1); p.sign(plate({ chw: 'CHILLED WATER PUMP', hw: 'HEATING WATER PUMP', cw: 'CONDENSER WATER PUMP' }[sv] || 'PUMP', { px: 420 }), -.2, .165, .4115, .5, .08);
  },
});
add('chiller', {
  // Water-cooled centrifugal. Nozzles rise from the +X water boxes: evaporator z = -.48, condenser z = +.48, both x = 1.62 / 1.92, r = .1, top y = 1.75.
  size: [4.5, 2.35, 1.95], solids: [[0, 0, 0, 4.5, 1.35, 1.95], [-.1, 1.35, 0, 2.6, 1.0, 1.2]], mass: 7200, cast: true,
  build(p, o) {
    const c = { color: o.color || '#8c9ba3' }, L = 3.3, ye = .82, yc = .74, k = { color: C.black };
    for (const [z, y, r, col] of [[-.48, ye, .43, k], [.48, yc, .4, c]]) {
      p.pipe('metal', [-L / 2, y, z], [L / 2, y, z], r, { ...col, seg: 20 }); for (const s of [-1, 1]) { const x = s * L / 2; p.box('metal', x, .05, z, .05, y + r + .02, .9, c); p.pipe('metal', [x + s * .02, y, z], [x + s * .4, y, z], r * .93, { ...c, seg: 16 }); latheX(p, 'metal', x + s * .4, y, z, s > 0 ? [[r * 1.04, 0], [r * 1.04, .035], [r * .72, .12], [0, .16]] : [[0, -.16], [r * .72, -.12], [r * 1.04, -.035], [r * 1.04, 0]], { ...c, seg: 14 }); around(6, (a, b) => p.bar('galv', [x + s * .36, y + a * r * .985, z + b * r * .985], [x + s * .45, y + a * r * .985, z + b * r * .985], .022, .022, { skip: s > 0 ? '-z' : '+z' })); p.box('metal', x - s * .1, 0, z, .5, .05, .5, { color: C.char }); }
      const key = z < 0 ? 'chw' : 'cw'; for (const [dx, d] of [[.12, -1], [.3, 1]]) { const x = L / 2 + dx, z1 = z + (dx > .2 ? .14 : -.14), rr = .085; p.cyl('metal', x, y + r * .7, z1, rr, 1.75 - y - r * .7, { ...c, seg: 12 }); flangeY(p, 'metal', x, 1.735, z1, rr, { ...c, t: .03 }); pipeLabel(p, key + (d > 0 ? 's' : 'r'), x, 1.5, z1, rr, { axis: 'y', dir: d, h: .05, len: .42 }); }
    }
    p.box('metal', .3, ye + .38, -.48, .5, .1, .3, k); // compressor, motor, suction and discharge
    const cy = 1.72, cz = -.05; latheX(p, 'metal', -.02, cy, cz, [[0, 0], [.2, .0], [.36, .06], [.41, .15], [.36, .25], [.17, .5]], { ...c, seg: 16 }); p.sign(vents(6, 'm'), -.92, cy, cz, .3, .3, { ry: -H }); latheX(p, 'metal', -.9, cy, cz, [[0, 0], [.24, 0], [.29, .04], [.29, .08]], { ...c, seg: 16 }); section(p, 'metal', 'fin.28', FIN.map(([a, b]) => [a * .28, b * .28]), .72, -.44, cy, cz, { ...c, nocap: true }); latheX(p, 'metal', -.1, cy, cz, [[.3, 0], [.3, .05], [.22, .1]], { ...c, seg: 16 }); p.box('metal', -.45, cy - .46, cz, .8, .2, .3, c); p.box('metal', -.45, cy + .24, cz, .3, .12, .26, c);
    p.tube('metal', [[.46, cy, cz], [.98, cy, cz], [.98, cy - .15, -.48], [.98, ye + .4, -.48]], .15, { ...k, bend: .3, seg: 12 }); p.tube('metal', [[.15, cy + .1, .3], [.15, cy + .1, .5], [.15, yc + .38, .5]], .1, { ...c, bend: .16, seg: 10 }); p.box('metal', .15, cy - .02, .28, .22, .22, .12, c);
    p.tube('metal', [[-.9, yc - .3, .3], [-.9, .3, 0], [-.9, ye - .36, -.4]], .045, { ...k, bend: .12, seg: 8 }); p.box('metal', -.9, .22, 0, .12, .16, .16, { color: C.brass }); // liquid line and expansion valve
    for (const x of [-1.1, -.95]) { p.cyl('metal', x, yc + .39, .48, .025, .14, { color: C.brass, seg: 6 }); p.tube('copper', [[x, yc + .53, .48], [x, 2.2, .48], [x - .1, 2.33, .48]], .017, { bend: .06, seg: 6 }); }
    p.box('metal', -1.0, 1.0, .86, .62, .72, .16, { color: C.cream }); p.box('metal', -1.0, .52, .84, .08, .5, .08, { color: C.char }); p.box('plastic', -1.0, 1.32, .945, .46, .32, .02, { color: C.black }); p.sign(screen('chl' + (o.tag || ''), [`${o.tag || 'CH-1'}   RUNNING`, 'Leaving chilled|5.6 C', 'Entering chilled|11.9 C', 'Leaving condenser|34.8 C', 'Load|63 %'], { px: 520 }), -1.0, 1.48, .957, .42, .28); p.rodZ('metal', -.78, 1.13, .95, .03, .03, { color: C.red, seg: 12 }); p.sign(plate('EMERGENCY STOP', { bg: '#efb810', fg: '#111' }), -.92, 1.13, .9425, .14, .04);
    p.box('metal', .45, .42, .93, .78, 1.55, .3, { color: C.cream }); p.sign(vents(9, 'c'), .45, .6, 1.0815, .6, .22); p.sign(vents(5, 'c'), .45, 1.82, 1.0815, .6, .14); p.box('metal', .74, 1.15, 1.09, .03, .2, .03, k); p.sign(arcFlash(), .3, 1.55, 1.0815, .2, .15); p.sign(plate('VARIABLE SPEED DRIVE', { px: 500 }), .5, 1.36, 1.0815, .34, .05); p.box('metal', .45, .32, .88, .5, .12, .16, { color: C.char }); whip(p, [[.45, 1.96, .93], [.45, 2.1, .9], [-.1, 2.12, .5], [-.4, 2.05, .0]], .03);
    p.sign(plate(o.tag || 'CH-1', { px: 300 }), -.32, .78, .885, .42, .2); p.sign(plate('REFRIGERANT R-513A  310 kg', { bg: '#f4f4ee', fg: '#111', px: 400 }), 1.15, .82, .886, .4, .08); p.sign(danger('Rotating equipment. Starts automatically.'), -1.45, .9, .866, .2, .15);
  },
});
add('boiler', {
  // Condensing boiler. Supply and return leave the back at y = 1.45 and .55; flue rises at the back to y = riser (2.7).
  size: [1.35, 2.0, 1.5], solids: [[0, 0, -.12, .9, 1.92, 1.3]], mass: 780, cast: true,
  build(p, o) {
    const w = .86, d = 1.2, h = 1.9, c = { color: o.color || '#c9cdcb' }, z = d / 2 - .1, top = o.riser ?? 2.7; p.box('metal', 0, .06, -.1, w, h - .06, d, c); p.box('metal', 0, 0, -.1, w - .06, .07, d - .06, { color: C.char }); p.box('metal', 0, .1, z, w - .03, 1.12, .035, { color: '#2f4d63' }); p.box('metal', 0, 1.24, z, w - .03, .62, .035, c); p.sign(vents(7, 'b'), 0, .24, z + .0195, .5, .16); for (const s of [-1, 1]) p.box('metal', s * .34, .7, z + .02, .02, .14, .025, { color: C.black });
    p.box('plastic', 0, 1.42, z + .02, .44, .3, .02, { color: C.black }); p.sign(screen('blr' + (o.tag || ''), [`${o.tag || 'B-2'}   FIRING 42 %`, 'Supply|60.1 C', 'Return|44.8 C', 'Flue|49 C', 'Flame|OK'], { px: 520 }), 0, 1.57, z + .0315, .4, .26); p.rodZ('metal', .33, 1.62, z + .025, .022, .03, { color: C.red, seg: 10 }); p.rodZ('emissive', .33, 1.5, z + .022, .01, .014, { color: '#38d15f', seg: 8 }); p.sign(plate(o.tag || 'B-2', { px: 420 }), -.25, 1.1, z + .0195, .2, .1); p.sign({ head: 'WARNING', text: 'Hot surfaces. Carbon monoxide hazard. Keep vent clear.', headBg: '#f07f1a', headFg: '#111', bg: '#fff', border: '#111', px: 600 }, .22, 1.08, z + .0195, .22, .14); for (const y of [.5, 1.23]) p.box('metal', w / 2 + .003, y, -.1, .006, .02, d - .1, { color: '#9aa09f' });
    p.cyl('stainless', -.18, h, -.5, .1, top - h, { seg: 16 }); ring(p, 'stainless', -.18, h + .3, -.5, .102, .008, { seg: 14 }); p.sign(plate('VENT', { bg: '#fff', fg: '#111' }), -.18, h + .5, -.397, .12, .05); p.tube('plastic', [[.2, h, -.5], [.2, h + .3, -.5], [.2, h + .36, -.72]], .075, { color: '#e9e8e2', bend: .12, seg: 12 }); p.box('stainless', .2, h, -.5, .19, .03, .19); p.box('stainless', -.18, h, -.5, .24, .03, .24);
    for (const [y, s, k] of [[1.45, 1, 'hws'], [.55, -1, 'hwr']]) { flangeZ(p, 'metal', 0, y, -.72, .05, { color: IRON, n: 4 }); p.tube('plastic', [[0, y, -.74], [0, y, -.86], [s * .26, y, -.86], [s * .26, top, -.86]], .075, { color: C.jacket, bend: .1, seg: 12 }); pipeLabel(p, k, s * .26, 2.1, -.86, .076, { axis: 'y', dir: s, h: .055, ry: 0 }); }
    // gas train on the +X side
    p.tube('metal', [[.62, top, -.45], [.62, .95, -.45], [.62, .95, -.1], [.62, .78, .1], [.42, .78, .1]], .022, { color: C.yellow, bend: .04, seg: 8 }); p.at(.62, 1.5, -.45, 0, () => valveAt(p, 'ball', .021, { tag: 'GAS 03', wheel: '#efb810' }), 0, H); p.at(.62, .95, -.28, H, () => { p.box('metal', 0, -.04, 0, .1, .08, .08, { color: '#8a9298' }); p.cyl('metal', 0, .03, 0, .07, .03, { color: '#8a9298', seg: 14 }); p.cyl('metal', 0, .06, 0, .025, .07, { color: '#8a9298', seg: 8 }); }); pipeLabel(p, 'gas', .62, 2.05, -.45, .022, { axis: 'y', dir: -1, h: .045 });
    p.tube('plastic', [[-.3, .16, .45], [-.55, .16, .45], [-.55, .05, .45], [-.55, .05, -.2]], .016, { color: '#e9e8e2', bend: .03, seg: 6 }); p.box('plastic', -.55, .0, .2, .16, .12, .34, { color: '#dcdcd4' }); p.sign(plate('CONDENSATE NEUTRALIZER', { bg: '#fff', fg: '#111' }), -.55, .07, .3715, .14, .04); gauge(p, .3, 1.85, -.86, .04, { v: .4, unit: 'kPa' });
  },
});
add('ahu', {
  // Air flows from -X (outside air and return) to +X (supply collar at y centre 1.3). Doors, gauges and coil connections face +Z.
  size: (o) => [(o.len ?? 6) + .5, 2.45, 2.1], solids: (o) => [[0, 0, 0, o.len ?? 6, 2.35, 1.9]], mass: (3200), cast: true,
  build(p, o) {
    const L = o.len ?? 6, D = 1.9, y0 = .24, h = 2.1, x0 = -L / 2, z = D / 2, c = { color: o.color || '#d7dad8' }, post = { color: '#aeb5b8' }; p.box('metal', 0, y0, 0, L - .02, h, D - .03, c);
    for (const s of [-1, 1]) { p.box('metal', 0, .1, s * (z - .04), L, .14, .07, { color: C.char }); p.box('metal', 0, y0, s * (z - .025), L, .06, .055, post); p.box('metal', 0, y0 + h - .06, s * (z - .025), L, .06, .055, post); for (const x of [-L * .42, 0, L * .42]) spring(p, x, 0, s * (z - .04), .1, .032); for (const x of [-L * .46, L * .46]) ring(p, 'metal', x, .17, s * (z + .01), .04, .01, { rx: H, seg: 7, rs: 3, color: C.yellow }); } for (const s of [-1, 1]) p.box('metal', s * (L / 2 - .025), .1, 0, .07, .14, D - .1, { color: C.char });
    const S = [['MIXING', .17], ['FILTERS', .17], ['COILS', .25], ['SUPPLY FAN', .27], ['DISCHARGE', .14]]; let x = x0; const X = {}; for (const [n, f] of S) { X[n] = [x, x + L * f]; x += L * f; } for (const n in X) { const a = X[n][0]; for (const s of [-1, 1]) p.box('metal', a + (a === x0 ? .03 : 0), y0 + .06, s * (z - .025), .06, h - .12, .055, post); p.box('metal', a + (a === x0 ? .03 : 0), y0 + h - .01, 0, .06, .025, D, post); } for (const s of [-1, 1]) p.box('metal', -x0 - .03, y0 + .06, s * (z - .025), .06, h - .12, .055, post);
    const label = (t, a, y = y0 + h - .13) => p.sign(plate(t, { px: 380 }), a, y, z - .012, .42, .07);
    // doors with latches and lit viewports
    for (const [n, w] of [['MIXING', .56], ['FILTERS', .6], ['SUPPLY FAN', .66]]) { const [a, b] = X[n], ww = Math.min(w, b - a - .16), m = (a + b) / 2 - ww / 2; door(p, m, y0 + .14, z - .008, ww, h - .42, { color: '#e4e6e3', handles: [.25, .5, .75] }); label(n, (a + b) / 2); if (n !== 'FILTERS') { p.box('metal', m + ww / 2, 1.55, z + .008, .26, .26, .012, { color: C.black }); p.box('emissive', m + ww / 2, 1.58, z + .012, .2, .2, .01, { color: n === 'SUPPLY FAN' ? '#ffe9b8' : '#5a6a70' }); } }
    { const [a, b] = X.FILTERS, m = (a + b) / 2 + .02; for (const [d, t] of [[-.1, 'PRE'], [.1, 'FINAL']]) { p.box('plastic', m + d, 1.62, z + .02, .13, .15, .03, { color: '#f0f0ea' }); gauge(p, m + d, 1.7, z + .045, .055, { v: t === 'PRE' ? .3 : .55, unit: 'Pa' }); p.tube('plastic', [[m + d, 1.63, z + .03], [m + d, 1.5, z + .035], [m + d * 2.2, 1.42, z + .02]], .004, { color: t === 'PRE' ? '#c43a32' : '#2b6fc0', bend: .03, seg: 4 }); } p.sign({ head: 'FILTERS', text: 'Pre MERV 8   Final MERV 14   Change at 250 Pa', headBg: '#1256a8', bg: '#fff', border: '#1256a8', px: 500 }, m, 1.2, z + .0245, .34, .2); }
    // coil connections, drain trap, vents
    { const [a, b] = X.COILS, w = b - a; label('HEATING / COOLING COILS', (a + b) / 2); p.box('metal', (a + b) / 2, y0 + .12, z - .012, w - .12, h - .36, .02, { color: '#dfe2df' }); for (const [f, sv, r] of [[.22, 'hw', .028], [.62, 'chw', .045]]) for (const [y, s] of [[.75, 's'], [1.75, 'r']]) { const px = a + w * f + (s === 'r' ? w * .14 : 0), R = r + .025; p.rodZ('metal', px, y, z + .01, R + .02, .02, { color: C.black, seg: 12 }); p.tube('plastic', [[px, y, z], [px, y, z + .16], [px, 2.42, z + .16]], R, { color: sv === 'hw' ? C.jacket : C.black, bend: .07, seg: 10 }); if (sv === 'chw') p.cyl('plastic', px, y + .16, z + .16, R + .006, 2.42 - y - .16, { color: C.jacket, seg: 12 }); pipeLabel(p, sv + s, px, s === 's' ? 1.35 : 2.08, z + .16, R + (sv === 'chw' ? .006 : 0), { axis: 'y', dir: s === 's' ? -1 : 1, h: .045, len: .4 }); }
      const t = a + w * .42; p.tube('copper', [[t, y0 + .1, z - .02], [t, y0 + .1, z + .1], [t, .06, z + .1], [t + .14, .06, z + .1], [t + .14, .2, z + .1], [t + .3, .2, z + .1], [t + .3, .02, z + .1]], .016, { bend: .025, seg: 6 }); p.sign(plate('DRAIN TRAP', { bg: '#fff', fg: '#111' }), t + .02, .32, z + .004, .14, .035); }
    // fan section drive, disconnect, supply collar
    { const [a, b] = X['SUPPLY FAN'], [d0, d1] = X.DISCHARGE, m = (d0 + d1) / 2; p.box('metal', m, 1.15, z + .08, Math.min(.42, d1 - d0 - .1), .72, .2, { color: '#4a5257' }); p.sign(screen('ahuv', ['SUPPLY FAN VFD', 'Speed|47.5 Hz', 'Motor|18.2 A'], { px: 700 }), m, 1.68, z + .1815, .2, .13); p.sign(arcFlash(), m, 1.32, z + .1815, .2, .15); whip(p, [[m, 1.15, z + .08], [m, .95, z + .08], [b - .08, .92, z + .04]], .014); p.sign(danger('Fan starts automatically. Lock out before opening.'), (a + b) / 2, 1.05, z + .0245, .26, .17); label('DISCHARGE', m); }
    const xe = L / 2; p.box('plastic', xe + .06, .85, 0, .12, .92, 1.3, { color: C.black }); p.box(SHEET, xe + .16, .82, 0, .1, .98, 1.36, { color: '#cfd5d8' }); ductEnd(p, xe + .213, 1.3, .001, 1); p.at(0, .85, 0, 0, () => ductEnd(p, xe + .214, 1.28, .9, 1, false, .05)); p.box('metal', -xe - .03, .5, 0, .08, 1.5, 1.5, { color: '#aeb5b8' }); for (let i = 0; i < 9; i++) p.box('metal', -xe - .075, .55 + i * .16, 0, .012, .14, 1.4, { rz: .55, color: '#d3d8da' }); p.box('metal', -xe - .06, .8, z - .1, .12, .2, .1, { color: '#d27a1c' });
    p.sign(plate(o.tag || 'AHU-2', { px: 300 }), (X.DISCHARGE[0] + X.DISCHARGE[1]) / 2, .6, z - .012, Math.min(.56, L * .105), Math.min(.2, L * .038)); p.sign(art('afl', 200, (g, w, hh) => { g.clearRect(0, 0, w, hh); g.fillStyle = '#1256a8'; g.fillRect(0, hh * .3, w * .8, hh * .4); g.beginPath(); g.moveTo(w * .75, 0); g.lineTo(w, hh / 2); g.lineTo(w * .75, hh); g.fill(); put(g, 'AIR FLOW', w * .4, hh * .52, hh * .32, { fg: '#fff' }); }), (X.MIXING[0] + X.MIXING[1]) / 2, .75, z + .0245, .4, .14); p.tube('galv', [[X.MIXING[0] + .1, 2.36, z - .06], [xe - .1, 2.36, z - .06]], .012, { seg: 6 });
  },
});
add('cooling-tower', {
  // Induced-draft tower. Hot water in at the top (x = -1.2, y 2.75, back), cold water out at the basin (x = 1.2, y .45, front).
  size: [3.4, 4.3, 3.4], solids: [[0, 0, 0, 3.4, 3.4, 3.4]], mass: 4100, cast: true,
  build(p, o) {
    const W = 3.2, h0 = .35, hb = .75, ht = 3.1, a = W / 2, c = { color: '#c3c9c8' }; for (const x of [-1.3, 0, 1.3]) p.box('metal', x, .12, 0, .16, .24, W, { color: C.char }); for (const x of [-1.3, 1.3]) for (const z of [-1.4, 1.4]) spring(p, x, 0, z, .12, .05);
    p.box('galv', 0, h0, 0, W + .06, hb - h0, W + .06, c); p.box('galv', 0, hb, 0, W + .12, .05, W + .12, c); p.box('plastic', 0, hb + .04, 0, W - .24, ht - hb - .1, W - .24, { color: '#30383b' });
    for (const x of [-1, 1]) for (const z of [-1, 1]) p.box('galv', x * (a - .05), hb, z * (a - .05), .1, ht - hb, .1, c); for (const s of [-1, 1]) { p.box('galv', 0, hb, s * a, .08, ht - hb, .05, c); p.box('galv', s * a, hb, 0, .05, ht - hb, W, c); for (let i = 0; i < 9; i++) p.box('galv', 0, hb + .1 + i * .235, s * (a - .04), W - .2, .012, .2, { rx: s * .75, color: '#d3d9d8', skip: '+x-x' }); }
    for (const s of [-1, 1]) for (const f of [-.5, .5]) { p.box('galv', s * (a + .03), hb + .15, f * W / 2, .012, ht - hb - .3, W * .44, { color: '#cdd3d2' }); } p.box('galv', a + .045, hb + .25, .8, .03, 1.5, .7, { color: '#dce1e0' }); for (const y of [1.3, 1.9]) p.box('metal', a + .07, y, 1.07, .03, .12, .03, { color: C.black });
    p.box('galv', 0, ht, 0, W + .08, .1, W + .08, c); lathe(p, 'galv', 0, ht + .1, 0, [[1.34, 0], [1.2, .12], [1.16, .4], [1.2, .62]], { ...c, seg: 28 }); lathe(p, 'plastic', 0, ht + .1, 0, [[1.18, .6], [1.14, .4], [1.18, .1]], { seg: 28, color: '#4a5254' }); p.cyl('plastic', 0, ht + .1, 0, 1.18, .02, { seg: 28, color: '#1a1d1e' });
    for (let i = 0; i < 6; i++) p.at(0, ht + .42, 0, i * PI / 3, () => p.box('metal', .62, 0, 0, .98, .016, .26, { rx: .42, color: '#cdd2d4' })); p.cyl('metal', 0, ht + .32, 0, .16, .2, { color: '#50636f', seg: 12 }); for (const r of [.3, .58, .86, 1.12]) ring(p, 'galv', 0, ht + .73, 0, r, .009, { seg: 20, rs: 3 }); for (let i = 0; i < 6; i++) p.at(0, ht + .725, 0, i * PI / 6, () => p.box('galv', 0, 0, 0, 2.42, .012, .012)); // fan guard
    // ladder, guardrail
    for (const s of [-1, 1]) p.pipe('metal', [-.7 + s * .22, .1, a + .2], [-.7 + s * .22, ht + 1.1, a + .2], .024, { color: C.yellow, seg: 6 }); for (let i = 0; i < 13; i++) p.pipe('metal', [-.92, .32 + i * .24, a + .2], [-.48, .32 + i * .24, a + .2], .012, { color: C.yellow, seg: 5 }); for (const [x0, z0, x1, z1] of [[-a, -a, a, -a], [a, -a, a, a], [-a, -a, -a, a], [-a, a, -1.0, a], [-.4, a, a, a]]) for (const y of [.55, 1.07]) p.pipe('metal', [x0, ht + .1 + y, z0], [x1, ht + .1 + y, z1], .019, { color: C.yellow, seg: 5 }); for (const [x, z] of [[-a, -a], [a, -a], [a, a], [-a, a], [0, -a], [a, 0], [-a, 0], [0, a]]) p.pipe('metal', [x, ht + .1, z], [x, ht + 1.17, z], .019, { color: C.yellow, seg: 5 });
    // piping
    p.tube('plastic', [[-1.2, .3, -a - .42], [-1.2, 2.7, -a - .42], [-1.2, 2.7, -a + .1]], .11, { color: C.jacket, bend: .25, seg: 12 }); pipeLabel(p, 'cwr', -1.2, 1.4, -a - .42, .111, { axis: 'y', ry: PI, h: .09 }); p.tube('plastic', [[1.2, .5, a - .1], [1.2, .5, a + .5], [1.2, .02, a + .5]], .13, { color: C.jacket, bend: .2, seg: 12 }); flangeZ(p, 'metal', 1.2, .5, a + .08, .1, { color: IRON, n: 8 }); p.tube('copper', [[.4, .62, a], [.4, .62, a + .3], [.4, .02, a + .3]], .02, { bend: .05 }); p.at(.4, .4, a + .3, 0, () => valveAt(p, 'ball', .02, { tag: false }), 0, H);
    p.sign(plate(o.tag || 'CT-1', { px: 220 }), .5, 2.72, a + .04, .7, .3); p.sign({ head: 'CAUTION', text: 'Treated water. Do not drink. Respirator zone during cleaning.', headBg: '#f2c500', headFg: '#111', bg: '#fff', border: '#111', px: 320 }, -1.25, 1.75, a + .05, .4, .3); p.sign(plate('FAN: LOCK OUT BEFORE ENTRY', { bg: '#c0141c', px: 300 }), a + .062, 2.05, .8, .5, .1, { ry: H });
  },
});
add('expansion-tank', {
  size: [.66, 1.75, .66], solids: [[0, 0, 0, .6, 1.7, .6]], mass: 140, cast: true,
  build(p, o) {
    const c = { color: o.color || '#8f1f24' }; lathe(p, 'metal', 0, .22, 0, [[0, 0], [.14, .015], [.25, .07], [.3, .16], [.3, 1.18], [.25, 1.3], [.14, 1.37], [0, 1.385]], { ...c, seg: 16 }); lathe(p, 'metal', 0, 0, 0, [[.27, 0], [.27, .02], [.2, .03], [.2, .3]], { ...c, seg: 14 }); for (const y of [.42, 1.3]) lathe(p, 'metal', 0, y, 0, [[.3035, 0], [.3035, .018]], { ...c, seg: 16 });
    p.cyl('metal', 0, 1.6, 0, .022, .06, { color: C.brass, seg: 6 }); p.cyl('plastic', 0, 1.655, 0, .026, .03, { color: C.black, seg: 8 }); p.sign(plate(o.tag || 'ET-1', { px: 420 }), 0, 1.18, .306, .22, .11); p.sign(art('etplate', 520, (g, w, h) => { fill(g, '#d5d8d9', 0, 0, w, h); put(g, 'BLADDER EXPANSION TANK', w / 2, h * .13, h * .12, { max: w * .94 }); ['Volume 300 L', 'Pre-charge 83 kPa', 'Max 860 kPa  115 C', 'Check pre-charge with', 'system side drained'].forEach((t, i) => put(g, t, w * .06, h * (.32 + i * .15), h * .1, { al: 'left', w: 600 })); }), 0, .86, .306, .2, .18);
    p.tube('metal', [[0, .24, .0], [0, .12, 0], [0, .12, .42], [0, .75, .42]], .021, { color: IRON, bend: .05, seg: 8 }); p.at(0, .5, .42, 0, () => valveAt(p, 'ball', .02, { tag: 'HW 31', wheel: C.red }), 0, H); p.tube('metal', [[0, .3, .42], [.1, .3, .42], [.1, .4, .42]], .012, { color: C.brass, bend: .02, seg: 6 }); gauge(p, .1, .46, .43, .036, { v: .35 });
  },
});
add('heat-exchanger', {
  // Plate and frame. Four nozzles on the front (+Z) of the fixed frame at x +-.17, y .38 and 1.28, r .05, face z = .62.
  size: [.62, 1.65, 1.35], solids: [[0, 0, -.05, .6, 1.6, 1.15]], mass: 640, cast: true,
  build(p, o) {
    const c = { color: o.color || '#1e5a94' }, zf = .42; p.box('metal', 0, .04, zf, .56, 1.56, .05, c); p.box('metal', 0, .04, -.12, .56, 1.5, .045, c); for (const s of [-1, 1]) p.box('metal', s * .22, 0, zf, .1, .05, .16, c); p.box('metal', 0, .0, -.58, .12, 1.6, .06, c); p.box('metal', 0, 0, -.58, .3, .03, .16, c);
    p.pipe('stainless', [0, 1.57, zf], [0, 1.57, -.58], .025, { seg: 8 }); p.pipe('stainless', [0, .13, zf], [0, .13, -.58], .022, { seg: 8 }); // carrying bars
    const n = 22, z0 = -.095, z1 = zf - .027; for (let i = 0; i < n; i++) p.box('stainless', 0, .17, z0 + (z1 - z0) * (i + .5) / n, .46 + (i % 2) * .012, 1.32, (z1 - z0) / n * .62, { skip: '+z-z', color: i % 2 ? '#ffffff' : '#c2c8cb' }); p.box('plastic', 0, .185, (z0 + z1) / 2, .452, 1.29, z1 - z0, { color: '#17191a', skip: '+z-z' });
    for (const s of [-1, 1]) for (const y of [.2, .5, .83, 1.16, 1.46]) { p.pipe('galv', [s * .262, y, zf + .1], [s * .262, y, -.3], .011, { seg: 5 }); for (const z of [zf + .035, -.155]) p.rodZ('galv', s * .262, y, z, .021, .024, { seg: 6 }); }
    for (const [x, y, k, d] of [[-.17, 1.28, 'chws', 1], [-.17, .38, 'chwr', -1], [.17, 1.28, 'cwr', -1], [.17, .38, 'cws', 1]]) { p.rodZ('metal', x, y, zf + .1, .052, .16, { ...c, seg: 12 }); flangeZ(p, 'metal', x, y, zf + .185, .05, { ...c, n: 4, t: .02 }); }
    p.sign(plate(o.tag || 'HX-1', { px: 420 }), 0, .92, zf + .0265, .24, .11); p.sign(art('hxp', 520, (g, w, h) => { fill(g, '#d5d8d9', 0, 0, w, h); ['PLATE HEAT EXCHANGER', 'Plates 86   Area 22 m2', 'Tighten A = 512 mm max', 'Isolate and drain first'].forEach((t, i) => put(g, t, w / 2, h * (.16 + i * .23), h * .16, { max: w * .92, w: i ? 600 : 800 })); }), 0, .76, zf + .0265, .24, .12);
  },
});
add('water-heater', {
  size: [.75, 2.1, .75], solids: [[0, 0, 0, .68, 1.75, .68]], mass: 260, cast: true,
  build(p, o) {
    const c = { color: o.color || '#d3d6d2' }, r = .33; lathe(p, 'metal', 0, .1, 0, [[r, 0], [r, 1.52], [r * .94, 1.6], [0, 1.64]], { ...c, seg: 18 }); lathe(p, 'metal', 0, 0, 0, [[r + .06, 0], [r + .06, .05], [r + .045, .05]], { color: '#9aa2a4', seg: 16 }); for (let i = 0; i < 3; i++) p.cyl('metal', Math.cos(i * 2.1) * .24, .02, Math.sin(i * 2.1) * .24, .025, .09, { color: C.char, seg: 6 }); for (const y of [.5, 1.35]) lathe(p, 'metal', 0, y, 0, [[r + .003, 0], [r + .003, .014]], { color: '#8d9495', seg: 18 });
    p.box('metal', 0, .2, r + .035, .2, .26, .11, { color: C.char }); p.rodZ('metal', 0, .37, r + .1, .026, .03, { color: C.red, seg: 8 }); p.sign(plate('OFF  PILOT  ON', { px: 600 }), 0, .44, r + .0915, .14, .03); p.tube('metal', [[.06, .3, r + .05], [.45, .3, r + .05], [.45, 2.1, r + .05]], .013, { color: C.yellow, bend: .03, seg: 6 }); pipeLabel(p, 'gas', .45, 1.3, r + .05, .013, { axis: 'y', dir: -1, h: .03 }); p.box('metal', .2, .27, r + .05, .05, .06, .06, { color: '#8a9298' });
    p.cyl('stainless', 0, 1.74, 0, .075, .36, { seg: 12 }); p.cyl('metal', 0, 1.7, 0, .11, .05, { color: '#9aa2a4', seg: 12 });
    for (const [x, k, d] of [[-.2, 'dcw', -1], [.2, 'dhw', 1]]) { p.cyl('copper', x, 1.68, 0, .014, .42, { seg: 8 }); p.cyl('metal', x, 1.72, 0, .021, .05, { color: C.brass, seg: 6 }); pipeLabel(p, k, x, 1.95, 0, .014, { axis: 'y', dir: d, h: .032, len: .26 }); } p.at(-.2, 1.84, 0, 0, () => valveAt(p, 'ball', .014, { tag: false, wheel: '#1b5fb3' }), 0, H);
    p.rodX('metal', r + .02, 1.5, 0, .016, .07, { color: C.brass, seg: 6 }); p.box('metal', r + .07, 1.475, 0, .05, .06, .035, { color: C.brass }); p.box('metal', r + .09, 1.54, 0, .07, .006, .015, { color: '#c4cacc' }); p.tube('copper', [[r + .07, 1.48, 0], [r + .07, .16, 0]], .012, { seg: 6 }); p.sign(plate('RELIEF DRAIN', { bg: '#fff', fg: '#111' }), r + .07, .9, .014, .07, .02, { rz: H }); // temperature and pressure relief
    p.sign(plate(o.tag || 'DHW-1', { px: 420 }), 0, 1.25, r + .003, .22, .1); p.sign({ head: 'WARNING', text: 'Water stored at 60 C. Mixing valve required downstream.', headBg: '#f07f1a', headFg: '#111', bg: '#fff', border: '#111', px: 600 }, 0, 1.0, r + .003, .18, .13);
  },
});

// ==== ELECTRICAL ===========================================================
const volts = (o) => (region(o) === 'ca' ? { hv: '347/600 V', lv: '120/208 V', ph: ['#c0141c', '#1c1d1f', '#1f58b8'] } : { hv: '277/480 V', lv: '120/208 V', ph: ['#1c1d1f', '#c0141c', '#1f58b8'] }); // common phase colours; the project spec governs
const lamp = (p, x, y, z, col, on = true, r = .011) => { p.rodZ('metal', x, y, z, r * 1.45, .014, { color: C.black, seg: 6 }); p.rodZ(on ? 'emissive' : 'plastic', x, y, z + .009, r, .012, { color: on ? col : '#3a3d3f', seg: 6 }); };
const emt = (p, x, z, y0, y1, r = .0135) => { p.pipe('galv', [x, y0, z], [x, y1, z], r, { seg: 7 }); p.cyl('galv', x, y0, z, r * 1.45, .03, { seg: 6, color: '#8e969a' }); };
add('vfd', {
  // Wall drive. conduit = metres of EMT drawn below it. stand:true mounts it on a floor-standing strut frame (then y = 0 is the floor and z is centred).
  size: (o) => (o.stand ? [.7, 1.75, .5] : [.42, .86, .3]), solids: (o) => (o.stand ? box3(.7, 1.75, .45) : wallSolid(.42, .86, .3)), mass: 60, cast: true,
  build(p, o) {
    const go = () => {
      p.box('metal', 0, 0, .125, .4, .86, .25, { color: o.color || '#5b656b' }); p.box('metal', 0, .24, .255, .37, .59, .015, { color: '#707b81' }); p.sign(vents(5, 'v'), 0, .12, .2515, .3, .13); p.box('plastic', 0, .56, .265, .16, .2, .02, { color: C.black }); p.sign(screen('vfd' + (o.tag || ''), [`${(o.tag || 'P-3').replace(/^VFD\s*/, '')} DRIVE`, 'Speed|42.0 Hz', 'Amps|11.6', 'Mode|AUTO'], { px: 800 }), 0, .695, .2765, .135, .09); for (let i = 0; i < 4; i++) p.rodZ('plastic', -.045 + i * .03, .6, .277, .009, .006, { color: ['#2f9e4f', '#c0141c', '#d9dbd8', '#d9dbd8'][i], seg: 8 });
      p.box('metal', .21, .34, .13, .03, .16, .06, { color: C.char }); p.box('metal', .235, .43, .16, .03, .12, .03, { color: C.red }); p.sign(arcFlash(), -.09, .36, .2635, .15, .11); p.sign(plate(o.tag || 'VFD P-3', { px: 600 }), 0, .815, .2635, .2, .035); p.sign(plate('MAY START AUTOMATICALLY', { bg: '#efb810', fg: '#111' }), .1, .32, .2635, .13, .03); for (let i = 0; i < 5; i++) p.box('metal', -.16 + i * .08, .86, .11, .012, .025, .2, { color: '#4a5358' });
    };
    if (!o.stand) { go(); if (o.conduit) for (const x of [-.1, .1]) emt(p, x, .12, -o.conduit, .0, .017); return; }
    for (const x of [-.25, .25]) { strut(p, x, .85, -.12, 1.7, { along: 'y' }); p.box('galv', x, 0, -.1, .12, .01, .3); p.bar('galv', [x, .02, .1], [x, .6, -.1], .035, .035); } for (const y of [.86, 1.55]) strut(p, 0, y, -.1, .66); p.at(0, .84, -.07, 0, go); emt(p, -.1, .05, .02, .86, .017); emt(p, .1, .05, .02, .86, .017);
  },
});
// Two columns of breakers drawn as strips plus real toggles. blanks = positions left open.
function breakers(p, y0, rows, z, o = {}) {
  const pitch = .0262, h = rows * pitch, blank = o.blank ?? -1; for (const s of [-1, 1]) {
    p.box('plastic', s * .062, y0, z, .086, h, .05, { color: '#1b1c1e', skip: '-z' }); p.sign(art(`brk${s}${rows}`, 900, (g, w, H2) => { const q = H2 / rows; fill(g, '#1b1c1e', 0, 0, w, H2); for (let i = 0; i < rows; i++) { fill(g, '#3a3c3f', 0, i * q, w, q * .06); fill(g, '#e9e9e4', s < 0 ? w * .06 : w * .62, i * q + q * .25, w * .32, q * .5); put(g, i % 5 === 3 ? '30' : i % 7 === 5 ? '15' : '20', s < 0 ? w * .22 : w * .78, i * q + q * .52, q * .5); } }), s * .062, y0 + h / 2, z + .0258, .086, h);
    for (let i = 0; i < rows; i++) { const y = y0 + h - (i + .5) * pitch, n = i * 2 + (s < 0 ? 1 : 2); if (n === blank) { p.box('plastic', s * .062, y - pitch / 2, z + .022, .084, pitch * .96, .008, { color: '#000' }); continue; } const off = (i * 5 + (s > 0 ? 3 : 0)) % 13 === 4; p.box('plastic', s * (off ? .078 : .052), y - .006, z + .031, .016, .012, .014, { color: off ? '#4a4c4f' : '#0c0d0e', skip: '-z' }); }
  } return h;
}
add('panelboard', {
  // open:true swings the door to show the breakers. cover:false removes the dead front: live parts exposed. conduit = metres of EMT drawn above the tub. blank = breaker number missing its filler plate.
  size: [.56, 1.3, .16], solids: wallSolid(.56, 1.3, .16), mass: 48, cast: true,
  build(p, o) {
    const W = .52, h = 1.26, d = .145, c = { color: o.color || C.gray }, V = volts(o), rows = 18, hb = rows * .0262, by = .36, t = .012; const name = o.tag || 'LP-4B';
    if (o.conduit) for (let i = 0; i < 5; i++) emt(p, -.18 + i * .09, .07, h, h + o.conduit, i === 0 ? .021 : .0135);
    if (o.cover === false) {
      for (const [x0, y0, x1, y1] of [[-W / 2, 0, -W / 2 + t, h], [W / 2 - t, 0, W / 2, h], [-W / 2, 0, W / 2, t], [-W / 2, h - t, W / 2, h]]) p.mm('metal', x0, y0, 0, x1, y1, d, { color: '#a9afac' }); p.box('metal', 0, 0, .004, W, h, .008, { color: '#8f9693' }); p.box('metal', 0, by - .08, .03, .2, hb + .3, .035, { color: '#6c7376' });
      for (let i = 0; i < 3; i++) { p.box('copper', -.045 + i * .045, by - .05, .052, .022, hb + .16, .006, { skip: '-z' }); } breakers(p, by, rows, .078, { blank: o.blank }); p.box('plastic', 0, by + hb + .06, .075, .13, .17, .075, { color: '#1b1c1e' }); p.box('plastic', 0, by + hb + .13, .118, .03, .05, .03, { color: '#0c0d0e' }); p.sign(plate('MAIN 225 A', { px: 700 }), 0, by + hb + .085, .1135, .09, .025);
      for (let i = 0; i < 3; i++) p.tube('plastic', [[-.045 + i * .045, by + hb + .22, .075], [-.045 + i * .045, by + hb + .3, .075], [-.19 + i * .02, h - .1, .07], [-.19 + i * .02, h - .01, .07]], .0095, { color: V.ph[i], bend: .05, seg: 6, arc: 2 });
      p.box('metal', -.2, .1, .045, .022, .4, .02, { color: '#cfd4d6' }); p.box('metal', .2, .1, .045, .022, .3, .02, { color: C.brass }); // neutral and ground bars
      for (let i = 0; i < rows; i += 1) for (const s of [-1, 1]) { if ((i + (s > 0 ? 1 : 0)) % 2) continue; const y = by + hb - (i + .5) * .0262, x = s * (.16 + (i % 4) * .017), up = i < rows * .62; p.tube('plastic', [[s * .105, y, .085], [x, y + (up ? .01 : -.01), .1 - (i % 3) * .012], [x, up ? h - .02 : .06 + (i % 3) * .03, .08]], .0034, { color: V.ph[i % 3], bend: .03, seg: 3, arc: 1 }); }
      for (let i = 0; i < 6; i++) { p.tube('plastic', [[-.188, .14 + i * .045, .055], [-.225 + (i % 3) * .008, .2 + i * .045, .09], [-.235 + (i % 3) * .01, h - .02, .06]], .0034, { color: '#eeeeea', bend: .05, seg: 3, arc: 1 }); if (i < 4) p.tube('plastic', [[.188, .14 + i * .06, .055], [.235, .2 + i * .05, .08], [.235, h - .02, .05 + i * .01]], .0034, { color: '#1f8a3f', bend: .05, seg: 3, arc: 1 }); } return;
    }
    p.box('metal', 0, 0, d / 2, W, h, d, c); p.box('metal', 0, -.018, d + .002, W + .04, h + .036, .006, { color: '#bfc4c1' }); for (const x of [-1, 1]) for (const y of [.03, .63, 1.23]) p.rodZ('galv', x * (W / 2 - .02), y, d + .006, .006, .006, { seg: 6 });
    const dw = .4, dh = .98, dy = .14, z = d + .005; const leaf = () => { p.box('metal', dw / 2, 0, .004, dw, dh, .008, { color: '#c3c8c5' }); };
    if (!o.open) { p.at(-dw / 2, dy, z, 0, leaf); p.rodZ('stainless', dw / 2 - .03, dy + dh / 2, z + .01, .014, .012, { seg: 10 }); p.sign(plate(`${name}  ${V.lv}  3PH 4W`, { px: 600, bg: o.emergency ? '#c0141c' : undefined }), 0, dy + dh - .07, z + .009, .27, .05); p.sign(arcFlash(), .08, .82, z + .009, .15, .115); p.sign(danger('Electrical hazard. Authorized personnel only.'), -.09, .82, z + .009, .13, .1); p.sign(plate('Fed from DP-4A, Elec room 4-120', { bg: '#fff', fg: '#111' }), 0, dy + dh - .125, z + .009, .24, .025); return; }
    p.box('metal', 0, dy, z - .002, dw - .01, dh, .004, { color: '#aeb4b1' }); breakers(p, by - .02, rows, d + .0, { blank: o.blank }); p.box('plastic', 0, by + hb + .06, d + .01, .11, .13, .04, { color: '#1b1c1e' }); p.box('plastic', 0, by + hb + .11, d + .04, .028, .045, .03, { color: '#0c0d0e' }); p.sign(plate('MAIN 225 A', { px: 700 }), 0, by + hb + .08, d + .0305, .08, .02);
    p.at(-dw / 2, dy, z, -2.0, () => { leaf(); p.sign(art('sched' + name, 620, (g, w, hh) => { fill(g, '#fdfdf8', 0, 0, w, hh); put(g, `PANEL ${name}  ${V.lv}`, w / 2, hh * .045, hh * .045); g.strokeStyle = '#666'; g.lineWidth = 1; for (let i = 0; i <= 18; i++) { const y = hh * (.09 + i * .049); g.beginPath(); g.moveTo(w * .04, y); g.lineTo(w * .96, y); g.stroke(); if (i < 18) for (const s of [0, 1]) { put(g, String(i * 2 + 1 + s), w * (s ? .54 : .08), y + hh * .026, hh * .026, { w: 600 }); put(g, ['Lights rm 40' + (i % 9), 'Recept rm 41' + (i % 9), 'Nurse station', 'Corridor', 'Spare'][(i * 3 + s * 2) % 5], w * (s ? .59 : .13), y + hh * .026, hh * .027, { al: 'left', w: 600, fg: '#123a7a', max: w * .34 }); } } }), dw / 2, .5, -.0015, .28, .62, { ry: PI }); });
  },
});
add('switchgear', {
  // n sections, each .8 wide. Front faces +Z. Section 1 holds the main breaker and utility meter.
  size: (o) => [(o.n ?? 4) * .8, 2.35, 1.5], solids: (o) => box3((o.n ?? 4) * .8, 2.3, 1.45), mass: 2600, cast: true,
  build(p, o) {
    const n = o.n ?? 4, w = .8, D = 1.45, zf = D / 2, L = n * w, x0 = -L / 2, c = { color: o.color || C.gray }, face = { color: '#c4c8c5' }, V = volts(o); p.box('metal', 0, .08, -.01, L, 2.2, D - .02, { color: '#8f9592' }); p.box('metal', 0, 0, 0, L - .02, .08, D - .06, { color: C.black }); p.box('metal', 0, 2.27, 0, L, .025, D, c); for (const s of [-1, 1]) { p.box('metal', s * (L / 2 + .004), .08, -.01, .012, 2.2, D - .02, c); for (const x of [-L / 2 + .12, L / 2 - .12]) ring(p, 'galv', x, 2.33, s * (D / 2 - .15), .03, .009, { rx: H, seg: 8, rs: 3 }); }
    const panel = (x, y, h, key) => { p.box('metal', x, y + .008, zf - .004, w - .024, h - .016, .02, { ...face, skip: '-z' }); if (key) for (const f of h > .3 ? [.2, .8] : [.5]) p.box('metal', x + w / 2 - .045, y + h * f - .011, zf + .008, .022, .022, .012, { color: C.black, skip: '-z' }); };
    const breaker = (x, y, big, open) => { const bw = big ? .4 : .31, bh = big ? .44 : .33, z = zf + .006; p.box('plastic', x, y, z + .012, bw, bh, .035, { color: '#202225', skip: '-z' }); p.box('plastic', x, y + bh * .06, z + .032, bw * .86, bh * .86, .012, { color: '#4b5156', skip: '-z' }); p.box('plastic', x - bw * .24, y + bh * .12, z + .05, bw * .16, bh * .5, .03, { color: '#17181a', skip: '-z' }); const zt = z + .0385;
      p.sign(art(`brkface${big ? 1 : 0}${open ? 1 : 0}`, 620, (g, W, Q) => { g.clearRect(0, 0, W, Q); fill(g, '#0d2430', 0, 0, W, Q * .44); fill(g, '#1c6f93', 0, 0, W, Q * .09); put(g, big ? 'MAIN 4000 A' : 'FEEDER 800 A', W / 2, Q * .048, Q * .075, { fg: '#fff' }); (big ? ['A  1874', 'B  1902', 'C  1851'] : open ? ['A  0', 'B  0', 'C  0'] : ['A  212', 'B  220', 'C  208']).forEach((t, i) => put(g, t, W * .1, Q * (.16 + i * .105), Q * .1, { al: 'left', fg: '#7fe08d' })); fill(g, open ? '#1d8a45' : '#c0141c', W * .1, Q * .5, W * .8, Q * .12); put(g, open ? 'OPEN' : 'CLOSED', W / 2, Q * .565, Q * .11, { fg: '#fff' }); fill(g, '#efb810', W * .1, Q * .65, W * .8, Q * .11); put(g, 'CHARGED', W / 2, Q * .71, Q * .1); for (const [q, c2] of [[.3, '#c0141c'], [.7, '#1d8a45']]) { g.fillStyle = c2; g.beginPath(); g.arc(W * q, Q * .9, Q * .075, 0, 7); g.fill(); } }), x + bw * .14, y + bh * .51, zt, bw * .46, bh * .74); lamp(p, x + w * .33, y + bh * .75, z + .012, '#ff4a3a', !open); lamp(p, x + w * .33, y + bh * .55, z + .012, '#38d15f', open); };
    const bus = (x, y, bw, bh) => p.box('metal', x, y, zf + .008, bw, bh, .006, { color: '#c0141c', skip: '-z' }); // mimic one-line
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + .5) * w; if (i) p.box('metal', x - w / 2, .08, zf - .006, .008, 2.19, .03, { color: '#7c8380' }); panel(x, .09, .2); p.sign(vents(5, 's'), x, .19, zf + .0075, .56, .13); panel(x, 2.0, .26); p.sign(vents(5, 's'), x, 2.13, zf + .0075, .56, .14);
      if (i === 0) { panel(x, .3, .5, 1); panel(x, .81, .72, 1); breaker(x - .04, .93, true); panel(x, 1.54, .45, 1); p.box('plastic', x - .12, 1.65, zf + .02, .19, .19, .03, { color: C.black }); p.sign(screen('mtr' + region(o), ['POWER METER', 'V L-L|' + (region(o) === 'ca' ? '601' : '481'), 'kW|1684', 'PF|0.96', 'Hz|60.0'], { px: 650 }), x - .12, 1.745, zf + .036, .165, .165); for (let k = 0; k < 4; k++) { p.box('plastic', x + .06 + k * .05, 1.7, zf + .02, .03, .07, .035, { color: '#26282a' }); p.box('plastic', x + .06 + k * .05, 1.735, zf + .042, .012, .03, .012, { color: '#c0141c' }); } p.sign(plate(o.tag || 'MSB-1', { px: 380 }), x - .1, 1.92, zf + .0075, .32, .09); p.sign(plate(`${V.hv}  4000 A  3PH 4W`, { px: 500 }), x + .2, 1.92, zf + .0075, .26, .04); p.sign(arcFlash(), x + .2, .56, zf + .0075, .24, .18); p.sign(danger('Hazardous voltage. Will cause severe injury or death.'), x - .16, .56, zf + .0075, .24, .18); bus(x + .31, 1.25, .014, .75); bus(x + .24, 1.25, .15, .014); }
      else { for (let j = 0; j < 3; j++) { const y = .3 + j * .5666; panel(x, y, .556, 1); if (o.space && i === n - 1 && j === 2) { p.sign(plate('SPACE', { px: 500 }), x, y + .28, zf + .0075, .2, .06); continue; } breaker(x - .05, y + .12, false, (i * 3 + j) % 7 === 5); p.sign(plate([['CH-1', 'CH-2', 'AHU-1/2'], ['ATS-LS', 'ATS-CR', 'ATS-EQ'], ['DP-2A', 'DP-4A', 'MRI-1'], ['ELEV 1-3', 'ELEV 4-6', 'SPARE']][(i - 1) % 4][j], { px: 600, bg: i === 2 ? '#c0141c' : undefined }), x - .05, y + .5, zf + .0075, .24, .045); } p.sign(arcFlash(), x + .285, .38, zf + .0075, .13, .1); }
      bus(x + (i ? 0 : .15), 1.995, i ? w : w / 2 + .1, .014);
    }
  },
});
add('transformer', {
  size: [1.0, 1.35, .82], solids: box3(1.0, 1.35, .8), mass: 610, cast: true,
  build(p, o) {
    const W = .94, D = .74, c = { color: o.color || '#9da3a2' }, V = volts(o); for (const x of [-.38, .38]) for (const z of [-.3, .3]) p.box('plastic', x, 0, z, .1, .04, .1, { color: C.black }); p.box('metal', 0, .04, 0, W, 1.24, D, c); p.box('metal', 0, 1.27, 0, W + .06, .045, D + .06, c); p.box('metal', 0, 1.23, 0, W - .1, .05, D - .1, { color: C.black });
    for (const s of [-1, 1]) { p.box('metal', 0, .1, s * D / 2, W - .06, 1.1, .02, { color: '#a9afae' }); p.sign(vents(10, 't', 2), 0, .3, s * (D / 2 + .0115), .72, .3, { ry: s > 0 ? 0 : PI }); p.sign(vents(6, 't', 2), 0, 1.08, s * (D / 2 + .0115), .72, .16, { ry: s > 0 ? 0 : PI }); for (const x of [-.42, .42]) for (const y of [.14, 1.16]) p.rodZ('galv', x, y, s * (D / 2 + .013), .009, .01, { seg: 6 }); p.sign(vents(8, 't'), s * (W / 2 + .0015), .3, 0, .5, .26, { ry: s * H }); ring(p, 'galv', s * .3, 1.34, 0, .025, .008, { rx: H, seg: 8, rs: 3 }); }
    p.sign(plate(o.tag || 'T-4A', { px: 420 }), -.24, .84, D / 2 + .0115, .26, .11); p.sign(arcFlash(), .26, .82, D / 2 + .0115, .2, .15); p.sign(art('xfp' + region(o), 620, (g, w, h) => { fill(g, '#d5d8d9', 0, 0, w, h); ['DRY TYPE TRANSFORMER', '112.5 kVA   3 PH   60 Hz', `HV ${region(o) === 'ca' ? '600' : '480'} V delta`, 'LV 208Y/120 V', 'Impedance 4.6 %', 'Clearance 150 mm all sides'].forEach((t, i) => put(g, t, w * .05, h * (.12 + i * .155), h * .11, { al: 'left', w: i ? 600 : 800, max: w * .9 })); }), -.2, .63, D / 2 + .0115, .3, .2); p.sign(danger('Hot surface and electrical hazard. Keep vents clear.'), .26, .62, D / 2 + .0115, .2, .15);
    whip(p, [[W / 2, .5, -.2], [W / 2 + .14, .5, -.2], [W / 2 + .14, 1.2, -.2]], .025); whip(p, [[-W / 2, .5, -.2], [-W / 2 - .14, .5, -.2], [-W / 2 - .14, 1.2, -.2]], .032); p.tube('copper', [[-.3, .1, -D / 2], [-.3, .1, -D / 2 - .1], [-.3, .02, -D / 2 - .1], [-.3, .02, -D / 2 - .25]], .006, { seg: 4, bend: .03 });
  },
});
add('genset', {
  // Open diesel generator on a sub-base fuel tank. Radiator at -X, alternator at +X. Exhaust flange up at x = -.2, y 2.35.
  size: [4.4, 2.35, 1.6], solids: [[0, 0, 0, 4.4, 1.95, 1.4]], mass: 6400, cast: true,
  build(p, o) {
    const c = { color: o.color || '#3f6b4f' }, dk = { color: '#2d3235' }, z = .62; p.box('metal', .1, 0, 0, 4.1, .46, 1.3, { color: '#2b2f32' }); for (const s of [-1, 1]) for (const y of [.02, .42]) p.box('metal', .1, y, s * .66, 4.1, .035, .04, { color: '#3b4144' }); p.sign({ text: 'DIESEL FUEL 3,400 L   SECONDARY CONTAINMENT', bg: '#6b3f1d', fg: '#fff', px: 260 }, .9, .24, .6515, 1.5, .11); p.sign(plate(o.tag || 'GEN-1', { px: 280 }), -.6, .24, .6515, .5, .2);
    for (const s of [-1, 1]) p.box('metal', .1, .46, s * .42, 3.9, .14, .1, { color: '#3b4144' }); for (const x of [-1.2, .1, 1.5]) for (const s of [-1, 1]) p.box('plastic', x, .6, s * .42, .16, .06, .12, { color: C.black });
    // engine
    p.box('metal', -.25, .62, 0, 1.75, .3, .46, dk); p.box('metal', -.25, .88, 0, 1.8, .5, .7, c); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) p.box('metal', -.98 + i * .29, 1.36, s * .2, .25, .2, .24, { ...c, rx: s * .18 }); p.pipe('metal', [-1.1, 1.3, s * .4], [.55, 1.3, s * .4], .055, { color: '#6d4636', seg: 8 }); p.box('metal', -.9, 1.0, s * .4, .28, .22, .1, dk); for (const x of [-.45, -.25]) p.cyl('metal', x, .78, s * .43, .055, .26, { color: s > 0 ? '#e8e6df' : '#d6a51a', seg: 10 }); }
    for (const s of [-1, 1]) { p.pipe('metal', [.2, 1.72, s * .26], [.72, 1.72, s * .26], .15, { color: '#1d1f21', caps: 1, seg: 12 }); p.pipe('metal', [.72, 1.72, s * .26], [.76, 1.72, s * .26], .155, { color: C.orange, caps: 1, seg: 12 }); p.tube('metal', [[.2, 1.72, s * .26], [-.02, 1.72, s * .26], [-.1, 1.5, s * .1]], .06, { color: '#1d1f21', bend: .1, seg: 8 }); }
    p.cyl('metal', -.2, 1.5, 0, .075, .45, { color: '#6d4636', seg: 12 }); ribbed(p, 'stainless', [[-.2, 1.95, 0], [-.2, 2.05, 0], [-.2, 2.15, 0], [-.2, 2.29, 0]], .085, .05, .16, { seg: 10 }); flangeY(p, 'metal', -.2, 2.32, 0, .075, { color: '#6d4636', n: 6 });
    // radiator with fan and guard
    p.box('metal', -1.95, .46, 0, .3, 1.5, 1.36, dk); p.box('plastic', -2.105, .6, 0, .012, 1.22, 1.2, { color: '#111315' }); for (let i = 0; i < 9; i++) p.box('metal', -2.115, .66 + i * .135, 0, .01, .02, 1.2, { color: '#4a5155', skip: '+x' }); p.box('metal', -1.95, 1.96, 0, .24, .1, 1.0, dk); p.cyl('metal', -1.95, 2.05, .3, .045, .05, { color: C.brass, seg: 8 }); latheX(p, 'metal', -1.8, 1.18, 0, [[.6, 0], [.56, .12], [.56, .2]], { ...dk, seg: 20 }); for (let i = 0; i < 6; i++) p.at(-1.62, 1.18, 0, 0, () => p.at(0, 0, 0, 0, () => p.box('metal', 0, .1, 0, .03, .42, .13, { color: '#d9dcd9', ry: .5 }), i * PI / 3)); p.rodX('metal', -1.45, 1.18, 0, .07, .5, { ...dk, seg: 10 }); for (const r of [.24, .42, .58]) ring(p, 'metal', -1.53, 1.18, 0, r, .007, { rz: H, seg: 16, rs: 3, color: C.yellow }); for (let i = 0; i < 4; i++) p.at(-1.53, 1.18, 0, 0, () => p.box('metal', 0, -.58, 0, .01, 1.16, .012, { color: C.yellow }), i * PI / 4);
    for (const s of [-1, 1]) p.tube('plastic', [[-1.8, s > 0 ? 1.75 : .78, s * .4], [-1.45, s > 0 ? 1.75 : .78, s * .4], [-1.12, s > 0 ? 1.32 : .92, s * .25]], .05, { color: C.black, bend: .14, seg: 8 });
    // alternator
    latheX(p, 'metal', .66, 1.12, 0, [[.36, 0], [.42, .08], [.42, .98], [.38, 1.06], [.2, 1.1], [0, 1.1]], { ...c, seg: 18 }); p.sign(vents(8, 'g'), 1.5, 1.12, .4215, .24, .3); p.sign(vents(8, 'g'), .82, 1.12, .4215, .14, .3); p.box('metal', 1.15, .6, 0, .7, .14, .6, dk); p.box('metal', 1.2, 1.5, 0, .7, .36, .56, c); p.box('metal', .55, .7, 0, .16, .8, .74, dk);
    // control panel, battery, piping
    p.box('metal', 1.95, .46, 0, .1, .9, .5, dk); p.box('metal', 1.95, 1.3, 0, .34, .62, .72, { color: '#d9dcd9' }); p.sign(screen('gen', ['GENERATOR   READY IN AUTO', 'Battery|27.2 V', 'Coolant|49 C', 'Fuel|94 %', 'Last test|2026-10-01'], { px: 520 }), 1.88, 1.7, .3615, .28, .19); p.rodZ('metal', 2.04, 1.44, .37, .03, .03, { color: C.red, seg: 12 }); p.sign(danger('Starts without warning. Hearing protection required.'), 1.9, 1.44, .3615, .18, .13); p.box('metal', 1.95, .3 + .16, z, .4, .05, .34, { color: C.char }); for (const s of [-1, 1]) { p.box('plastic', 1.95 + s * .1, .5, z, .18, .22, .28, { color: C.black }); for (const q of [-1, 1]) p.cyl('metal', 1.95 + s * .1, .72, z + q * .08, .012, .02, { color: '#c9cdd0', seg: 6 }); } p.tube('plastic', [[1.85, .74, z - .08], [1.7, .8, z - .1], [.75, .7, z - .1], [.55, .8, .42]], .014, { color: '#c0141c', bend: .08, seg: 5 });
    p.tube('metal', [[.4, .46, -.6], [.4, .8, -.6], [-.45, .8, -.6], [-.45, .85, -.45]], .014, { color: C.black, bend: .04, seg: 6 }); p.cyl('metal', 1.6, .46, -.52, .03, .5, { color: '#8a9298', seg: 8 }); p.cyl('metal', 1.6, .95, -.52, .045, .05, { color: '#8a9298', seg: 8 });
  },
});
add('ats', {
  // branch: 'LIFE SAFETY' | 'CRITICAL' | 'EQUIPMENT'
  size: [.92, 2.1, .6], solids: box3(.92, 2.1, .58), mass: 380, cast: true,
  build(p, o) {
    const c = { color: o.color || C.gray }, z = .28, V = volts(o), b = o.branch || 'LIFE SAFETY'; p.box('metal', 0, 0, 0, .88, .07, .5, { color: C.black }); p.box('metal', 0, .07, 0, .9, 2.02, .54, c); p.box('metal', 0, .11, z - .005, .84, 1.93, .03, { color: '#c4c8c5' }); for (const y of [.35, 1.05, 1.75]) p.cyl('metal', -.43, y, z + .005, .012, .1, { color: C.char, seg: 6 }); p.box('metal', .36, 1.0, z + .025, .03, .2, .03, { color: C.black }); p.sign(vents(6, 'a'), 0, .24, z + .0115, .6, .14);
    p.box('plastic', 0, 1.42, z + .015, .3, .24, .02, { color: C.black }); p.sign(screen('ats' + region(o), ['TRANSFER SWITCH', 'Source 1|600 V'.replace('600', region(o) === 'ca' ? '600' : '480'), 'Source 2|0 V|#9aa7ad', 'Load on|SOURCE 1'], { px: 600 }), 0, 1.54, z + .0265, .27, .2);
    p.sign(art('mimic', 380, (g, w, h) => { fill(g, '#e9ebe8', 0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = h * .035; const L = (a) => { g.beginPath(); a.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h))); g.stroke(); }; L([[.2, .2], [.2, .5], [.5, .72], [.5, .92]]); L([[.8, .2], [.8, .45]]); put(g, 'NORMAL', w * .2, h * .1, h * .13); put(g, 'EMERGENCY', w * .8, h * .1, h * .13); put(g, 'LOAD', w * .68, h * .86, h * .13); }), 0, 1.18, z + .0115, .5, .24); lamp(p, -.15, 1.13, z + .012, '#38d15f', true, .014); lamp(p, .15, 1.13, z + .012, '#ff4a3a', false, .014); lamp(p, 0, 1.075, z + .012, '#ffffff', true, .012);
    p.sign(plate(o.tag || `ATS-${b.split(' ').map((s) => s[0]).join('')}`, { px: 420, bg: '#c0141c' }), -.12, 1.9, z + .0115, .4, .1); p.sign(plate(`${b} BRANCH  ${V.hv}`, { px: 500, bg: '#c0141c' }), 0, 1.79, z + .0115, .56, .05); p.sign(arcFlash(), -.2, .74, z + .0115, .24, .18); p.sign(danger('Two sources of power. Isolate both before opening.'), .16, .74, z + .0115, .24, .18); p.rodZ('metal', -.22, .98, z + .02, .022, .03, { color: C.char, seg: 10 }); p.sign(plate('TEST   AUTO', { px: 600 }), -.22, 1.025, z + .0115, .12, .025);
  },
});
add('ups', {
  size: [1.5, 2.0, .92], solids: box3(1.5, 2.0, .9), mass: 1300, cast: true,
  build(p, o) {
    const z = .43, k = { color: '#24282b' }; for (const [x, w] of [[-.4, .68], [.35, .8]]) { p.box('metal', x, .06, 0, w - .01, 1.92, .86, k); p.box('metal', x, 0, 0, w - .08, .06, .8, { color: '#0d0e0f' }); p.box('metal', x, .1, z, w - .04, 1.84, .025, { color: '#2f3438' }); p.sign(vents(22, 'u', 2), x, .56, z + .014, w - .16, .8); p.sign(vents(8, 'u', 2), x, 1.78, z + .014, w - .16, .22); p.box('metal', x + w * .4, 1.12, z + .02, .02, .16, .03, { color: '#c9cdd0' }); p.box('metal', x, 1.985, 0, w * .6, .015, .5, { color: '#0d0e0f' }); }
    p.box('plastic', .35, 1.3, z + .02, .34, .26, .02, { color: '#0d0e0f' }); p.sign(screen('ups' + (o.tag || ''), [`${o.tag || 'UPS-1'}  ONLINE  100 kVA`, 'Input|OK', 'Battery|100 %', 'Runtime|14 min', 'Load|46 %'], { px: 520 }), .35, 1.43, z + .0315, .31, .22); for (let i = 0; i < 4; i++) lamp(p, .14, 1.38 + i * .045, z + .02, i < 3 ? '#38d15f' : '#ffb020', i < 3, .008); p.sign(plate(o.tag || 'UPS-1', { px: 420 }), .35, 1.64, z + .014, .24, .07); p.sign(plate('BATTERY CABINET', { px: 420 }), -.4, 1.64, z + .014, .32, .05); p.sign(danger('Energized with input breaker open. Battery hazard.'), -.4, 1.42, z + .014, .24, .18); p.sign(arcFlash(), -.4, 1.2, z + .014, .2, .15);
  },
});
// Ladder tray body with rungs, splice plates and cables. y = 0 at the underside of the side rails.
const CABLE = ['#2a62b8', '#2a62b8', '#232527', '#2a62b8', '#cfd1cd', '#232527', '#e07b1f', '#2a62b8', '#7d8488', '#232527', '#2f8f4d', '#cfd1cd'];
const LADDER = { color: '#e6eaec' };
function tray(p, len, w, fillK, o = {}) {
  const h = .1, a = w / 2; const RAIL = [[0, 0], [.022, 0], [.022, .004], [.004, .004], [.004, h - .004], [.022, h - .004], [.022, h], [0, h]]; section(p, 'galv', 'rail', RAIL, len, 0, 0, a - .004, LADDER); section(p, 'galv', 'rail', RAIL, len, 0, 0, -a + .004, { ry: PI, ...LADDER });
  const n = Math.round(len / (len > 6 ? .3 : .23)); for (let i = 0; i < n; i++) p.box('galv', -len / 2 + (i + .5) * len / n, .012, 0, .028, .016, w - .01, { color: '#c4c9cb', skip: '+z-z' }); if (o.splice !== false) for (const s of [-1, 1]) for (const x of len > 2.4 ? [-len / 2 + .1] : []) { p.box('galv', x, .02, s * (a + .021), .2, .06, .005, { color: '#b2b8bb' }); for (const d of [-.05, .05]) p.box('galv', x + d, .042, s * (a + .027), .014, .014, .01); }
  const R = p.rand, total = Math.round(26 * fillK * w / .45), rows = Math.max(1, Math.round((w - .06) / .034)); for (let i = 0; i < total; i++) { const r = .0075 + R() * .0065, lay = Math.floor(i / rows), z0 = -a + .035 + (i % rows + .3 + R() * .4) * (w - .07) / rows, y = .028 + r + lay * .021, pts = [], m = i + rows * 1.5 < total ? 1 : Math.max(2, Math.round(len / (len > 6 ? 5 : 1.5))); for (let j = 0; j <= m; j++) pts.push([-len / 2 + j / m * len, y + (R() - .5) * .008, Math.max(-a + .02, Math.min(a - .02, z0 + (j === 0 || j === m ? 0 : (R() - .5) * .03)))]); p.tube('plastic', pts, r, { color: CABLE[Math.floor(R() * CABLE.length)], bend: .3, seg: 4, arc: 1 }); }
  if (fillK > .15) for (let x = -len / 2 + .5; x < len / 2; x += len > 6 ? 2.4 : 1.2) p.box('plastic', x, .034 + Math.ceil(total / rows) * .021, 0, .018, .006, w - .1, { color: C.black, skip: '-y' }); if (o.ground !== false) { p.pipe('copper', [-len / 2, h - .02, a + .03], [len / 2, h - .02, a + .03], .0055, { seg: 5 }); for (let x = -len / 2 + .4; x < len / 2; x += 1.5) p.box('metal', x, h - .034, a + .028, .025, .028, .022, { color: C.brass }); }
}
add('cable-tray', {
  // extra: w (.45), spacing, ground:false leaves off the bonding conductor
  size: (o) => [o.len ?? 3, .1, (o.w ?? .45) + .06], solids: null, cast: true,
  build(p, o) { const len = o.len ?? 3, w = o.w ?? .45; tray(p, len, w, o.fill === true ? 1 : o.fill ?? .5, o); p.sign(plate(o.tag || 'DATA / LOW VOLTAGE ONLY', { bg: '#1256a8', px: 520 }), len * .5 - 1.5, .05, w / 2 + .0015 + .018, .34, .04); if (o.rod) for (const x of spots(len, o.spacing ?? 2.4)) hang(p, x, -.041, w + .14, .1 + o.rod); },
});
add('conduit-rack', {
  // n EMT conduits strapped to a strut trapeze. Tubes rest at y = .041.
  size: (o) => [o.len ?? 3, .08, (o.n ?? 5) * .075 + .1], solids: null, cast: true,
  build(p, o) {
    const len = o.len ?? 3, n = o.n ?? 5, w = n * .075 + .06, xs = spots(len, o.spacing ?? 2.4); const R = [.0275, .021, .021, .0135, .0135, .021, .0275, .0135]; for (let i = 0; i < n; i++) { const r = R[i % 8], z = -w / 2 + .03 + (i + .5) * .075, y = .041 + r; p.pipe('galv', [-len / 2, y, z], [len / 2, y, z], r, { seg: 8, caps: 1, color: i % 5 === 4 ? '#c65046' : undefined }); const xc = -len * .5 + .5 + (i * .37 % 1) * Math.max(.3, len - 1.2); p.rodX('galv', xc, y, z, r * 1.28, .06, { seg: 7, color: '#8e969a' }); for (const x of xs) { p.pipe('galv', [x - .015, y, z], [x + .015, y, z], r * 1.13, { seg: 7, color: '#aab2b6' }); p.box('galv', x, y + r, z, .014, .014, .014, { color: '#8e969a', skip: '-y' }); } }
    for (const x of xs) o.rod ? hang(p, x, 0, w + .02, .1 + o.rod) : strut(p, x, 0, 0, w + .1, { along: 'z' }); p.sign(plate('LP-4B  1,3,5', { bg: '#fff', fg: '#111' }), .2, .041 + R[(n - 1) % 8], -w / 2 + .03 + (n - .5) * .075 + R[(n - 1) % 8] + .001, .16, .022);
  },
});
add('jbox', {
  // cover:false leaves the cover off and the splices exposed. s = box size (.2)
  size: (o) => [o.s ?? .2, o.s ?? .2, .1], solids: null, cast: false,
  build(p, o) {
    const s = o.s ?? .2, d = .09, t = .004, V = volts(o); for (const [x, y, sx, sy] of [[-s / 2 + t / 2, 0, t, s], [s / 2 - t / 2, 0, t, s], [0, 0, s, t], [0, s - t, s, t]]) p.box('galv', x, y, d / 2, sx, sy, d); p.box('galv', 0, 0, .002, s, s, .004, { color: '#a8b0b4' }); for (const x of [-.25, .25]) { p.cyl('galv', x * s, s, d / 2, .02, .016, { seg: 6, color: '#8e969a' }); if (o.conduit) p.pipe('galv', [x * s, s, d / 2], [x * s, s + o.conduit, d / 2], .0135, { seg: 7 }); } p.rodX('galv', s / 2 + .008, s * .4, d / 2, .02, .016, { seg: 6, color: '#8e969a' });
    if (o.cover === false) { for (let i = 0; i < 6; i++) { const x = -s * .32 + (i % 3) * s * .32, y = s * (i < 3 ? .34 : .62), c = [...V.ph, '#eeeeea', '#1f8a3f', V.ph[0]][i]; for (const q of [-1, 1]) p.tube('plastic', [[(i % 2 ? .25 : -.25) * s + q * .006, s - .005, .04], [x + q * .02, y + .06, .055 + (i % 3) * .01], [x + q * .003, y + .015, .08]], .0028, { color: c, bend: .03, seg: 4, arc: 2 }); p.at(x, y + .012, .08, 0, () => lathe(p, 'plastic', 0, 0, 0, [[0, 0], [.006, .003], [.0095, .024]], { color: i % 2 ? '#c0141c' : '#efb810', seg: 7 }), -.5); } return; }
    p.box('galv', 0, -.003, d + .0015, s + .006, s + .006, .003); for (const x of [-1, 1]) for (const y of [-1, 1]) p.rodZ('galv', x * s * .42, s / 2 + y * s * .42, d + .004, .005, .003, { seg: 6, color: '#7f878b' }); p.sign(art('jb', 700, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#16181a'; g.font = `700 ${h * .36}px "Barlow Condensed", Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h / 2); g.rotate(-.06); g.fillText('LP-4B', 0, -h * .2); g.fillText('12, 14, 16', 0, h * .2); g.restore(); }), 0, s * .55, d + .004, s * .7, s * .34);
  },
});

// ==== FIRE PROTECTION ======================================================
// Toothed deflector plate, flat, seen from both sides
const deflector = (p, mat, x, y, z, R, r, o) => p.geo(mat, cached(`df${R}`, () => { const P = [], N = [], U = [], I = [], n = 24; for (const s of [-1, 1]) { const c = P.length / 3; P.push(0, s * .0007, 0); N.push(0, s, 0); U.push(0, 0); for (let i = 0; i <= n; i++) { const a = (i + (i % 2 ? .18 : -.18)) / n * PI * 2, q = i % 4 < 2 ? R : r; P.push(Math.cos(a) * q, s * .0007, Math.sin(a) * q); N.push(0, s, 0); U.push(q, a); if (i) s > 0 ? I.push(c, c + i + 1, c + i) : I.push(c, c + i, c + i + 1); } } return meshGeo(P, N, U, I); }), x, y, z, o);
add('sprinkler-head', {
  // kind: pendent | upright | sidewall | concealed. y = 0 is the lowest point (pendent: the deflector). drop = pipe drawn above. cap:true keeps the orange shipping cap on; painted:true shows a head ruined by overspray.
  size: (o) => ({ upright: [.07, .11, .07], sidewall: [.08, .06, .09], concealed: [.085, .004, .085] }[o.kind] || [.075, .052, .075]), solids: null, cast: false,
  build(p, o) {
    const kind = o.kind || 'pendent', m = o.painted ? 'plastic' : 'metal', c = { color: o.painted ? '#ecebe5' : o.finish === 'brass' ? C.brass : '#cfd4d6' }, bulb = o.painted ? '#e4d9d4' : '#c8141c';
    // head drawn deflector-down with the deflector at y = 0 and the thread at y = .056
    const head = () => { deflector(p, m, 0, .001, 0, .0165, .0105, c); p.cyl(m, 0, .001, 0, .0048, .009, { ...c, seg: 5, open: true }); for (const s of [-1, 1]) { p.bar(m, [s * .004, .009, 0], [s * .013, .02, 0], .006, .005, { ...c, skip: '+z-z' }); p.bar(m, [s * .013, .019, 0], [s * .012, .042, 0], .006, .005, { ...c, skip: '+z-z' }); } p.cyl(m, 0, .04, 0, .0145, .009, { ...c, seg: 6 }); p.cyl(m, 0, .049, 0, .0095, .02, { ...c, seg: 6, open: true }); p.cyl('plastic', 0, .0095, 0, .0036, .031, { color: bulb, seg: 5, open: true }); if (o.cap) lathe(p, 'plastic', 0, -.004, 0, [[0, 0], [.017, .001], [.019, .006], [.019, .046]], { color: '#f07818', seg: 10 }); };
    if (kind === 'upright') { p.cyl('metal', 0, 0, 0, .021, .035, { color: C.red, seg: 8 }); p.at(0, .1, 0, 0, head, PI); return; }
    if (kind === 'sidewall') { p.at(0, .03, .085, 0, () => { head(); p.box(m, 0, -.002, -.016, .036, .0015, .024, { ...c }); }, -H); p.rodZ('plastic', 0, .03, .004, .038, .008, { color: '#ecebe6', seg: 14 }); return; }
    if (kind === 'concealed') { lathe(p, 'plastic', 0, 0, 0, [[0, 0], [.037, 0], [.041, .003], [.041, .005]], { color: '#f1f1ec', seg: 20 }); p.cyl('galv', 0, .006, 0, .03, .05, { seg: 12 }); p.cyl('metal', 0, .056, 0, .0165, o.drop ?? .12, { color: C.red, seg: 8 }); return; }
    head(); lathe(p, 'metal', 0, .044, 0, [[.0145, 0], [.032, .0045], [.036, .008]], { color: o.painted ? '#ecebe5' : '#dfe3e4', seg: 14 }); p.cyl('metal', 0, .056, 0, .0168, o.drop ?? .12, { color: C.red, seg: 7, open: true }); p.cyl('metal', 0, .056 + (o.drop ?? .12) - .025, 0, .022, .03, { color: C.red, seg: 7 });
  },
});
add('sprinkler-riser', {
  // Wet riser: control valve with tamper switch, alarm check, gauges, flow switch, main drain. Pipe r = .084 from floor to `riser` (2.7).
  size: (o) => [.95, o.riser ?? 2.7, .7], solids: (o) => [[0, 0, 0, .4, o.riser ?? 2.7, .4]], mass: 380, cast: true,
  build(p, o) {
    const r = .084, top = o.riser ?? 2.7, c = { color: C.red }; p.cyl('metal', 0, 0, 0, r, top, { ...c, seg: 14 }); flangeY(p, 'metal', 0, .1, 0, r, { ...c, n: 8, t: .035 }); for (const y of [.38, .78, 1.52, 2.2]) p.at(0, y, 0, .4, () => coupling(p, 0, 0, 0, r), 0, H);
    p.at(0, .58, 0, 0, () => valveAt(p, 'butterfly', r, { fire: true, wafer: true, tag: 'FP 01' }), 0, H); p.box('metal', -.3, .53, .06, .1, .13, .08, { color: '#c9cdd0' }); p.sign(plate('TAMPER', { bg: '#c0141c' }), -.3, .6, .1015, .08, .025); whip(p, [[-.3, .66, .06], [-.3, 1.0, .06], [-.42, 1.4, -.05], [-.42, top, -.05]], .01);
    lathe(p, 'metal', 0, .92, 0, [[r, 0], [r * 1.5, .03], [r * 1.5, .06], [r * 1.35, .08], [r * 1.75, .2], [r * 1.75, .32], [r * 1.3, .42], [r * 1.5, .44], [r * 1.5, .48], [r, .5]], { ...c, seg: 14 }); p.rodZ('metal', 0, 1.17, r * 1.8, r * 1.15, .04, { ...c, seg: 12 }); around(6, (a, b) => p.rodZ('galv', a * r * .95, 1.17 + b * r * .95, r * 1.8 + .025, .011, .014, { seg: 6 })); p.sign(plate('ALARM CHECK VALVE', { bg: '#c0141c', px: 600 }), 0, 1.17, r * 1.8 + .0215, .13, .03); // alarm check
    const brass = { color: C.brass, seg: 6, bend: .025 }; p.tube('metal', [[.12, 1.02, .05], [.27, 1.02, .05], [.27, 1.72, .05], [.08, 1.72, .02]], .011, brass); p.tube('metal', [[.12, 1.32, .05], [.27, 1.32, .05]], .011, brass); gauge(p, .27, 1.12, .12, .05, { v: .58 }); gauge(p, .27, 1.46, .12, .05, { v: .62 }); for (const y of [1.12, 1.46]) p.rodZ('metal', .27, y, .075, .008, .06, { color: C.brass, seg: 6 }); for (const y of [1.22, 1.6]) { p.box('metal', .27, y, .05, .035, .05, .035, { color: C.brass }); p.box('metal', .31, y + .02, .05, .05, .01, .014, c); }
    p.cyl('metal', .4, 1.0, -.02, .05, .3, { ...c, seg: 10 }); p.box('metal', .4, 1.38, -.02, .09, .11, .08, { color: '#c0141c' }); p.pipe('metal', [.4, 1.3, -.02], [.4, 1.38, -.02], .01, { color: C.brass }); p.tube('metal', [[.27, 1.04, .05], [.27, .93, .04], [.4, .93, -.02], [.4, 1.01, -.02]], .009, brass); // retard chamber and pressure switch
    p.box('metal', -.17, 1.9, .02, .12, .16, .1, c); p.rodX('metal', -.1, 1.96, .02, .03, .06, { ...c, seg: 8 }); p.sign(plate('FLOW SWITCH', { bg: '#fff', fg: '#111' }), -.17, 1.98, .0715, .1, .025); whip(p, [[-.17, 2.06, .02], [-.17, 2.2, .02], [-.3, 2.3, -.05], [-.42, 2.36, -.05]], .01);
    p.tube('metal', [[0, .3 + .5, .06], [0, .8, .26], [.2, .8, .26], [.2, .02, .26]], .03, { ...c, bend: .07, seg: 9 }); p.at(.2, .6, .26, 0, () => valveAt(p, 'globe', .028, { color: C.brass, tag: false }), 0, H); p.sign(plate('MAIN DRAIN', { bg: '#c0141c', px: 600 }), .2, .34, .2915, .02 + .035, .16); pipeLabel(p, o.svc || 'spr', 0, 2.45, 0, r, { axis: 'y', dir: 1, h: .08, len: .46 });
    p.sign({ head: 'SPRINKLER CONTROL VALVE', text: `${o.zone || 'LEVEL 4 WEST'}  Keep open. Impairment tag required to close.`, headBg: '#c0141c', bg: '#fff', border: '#c0141c', px: 520 }, -.34, .3, .1, .26, .18, { back: true }); p.pipe('galv', [-.34, .39, .095], [-.34, .5, .095], .002, { seg: 4 }); for (const y of [.25, 2.05]) p.box('galv', 0, y, -r - .06, .3, .041, .1, GALV);
  },
});
add('fire-pump', {
  // Horizontal split-case pump and controller. Suction flange z = -.6, discharge flange z = +.6, both x = .95, y = .78, r = .1.
  size: [3.5, 1.95, 1.35], solids: [[.55, 0, 0, 2.3, 1.1, .8], [-1.35, 0, 0, .75, 1.95, .55]], mass: 2400, cast: true,
  build(p, o) {
    const c = { color: C.red }, cy = .78; p.box('concrete', .55, 0, 0, 2.4, .12, .95); for (const s of [-1, 1]) p.box('metal', .55, .12, s * .3, 2.2, .14, .09, c); for (const x of [-.5, .1, .6, 1.3, 1.6]) p.box('metal', x, .13, 0, .08, .12, .55, c); p.box('metal', .55, .25, 0, 2.2, .015, .68, c);
    p.box('metal', .0, .265, 0, .7, .22, .5, c); motor(p, 0, cy, 0, .25, .86, { color: C.red }); p.box('metal', .6, .265, 0, .22, cy - .265, .2, { color: C.orange }); p.rodX('metal', .6, cy, 0, .105, .22, { color: C.orange, seg: 14 }); p.sign(plate('DO NOT OPERATE WITHOUT GUARD', { bg: '#efb810', fg: '#111' }), .6, cy - .16, .1015, .18, .05);
    latheX(p, 'metal', .74, cy, 0, [[.05, -.02], [.085, 0], [.085, .08], [.15, .11], [.25, .14], [.29, .2], [.25, .27], [.15, .3], [.085, .33], [.085, .41], [.04, .43]], { ...c, seg: 18 }); p.box('metal', .95, cy - .018, 0, .5, .036, .62, c); for (const x of [.74, .87, 1.03, 1.16]) for (const s of [-1, 1]) p.cyl('galv', x, cy + .018, s * .28, .014, .03, { seg: 6 }); for (const s of [-1, 1]) p.box('metal', .95 + s * .17, .265, 0, .07, cy - .4, .34, c);
    for (const s of [-1, 1]) { p.rodZ('metal', .95, cy - .06, s * .4, .115, .36, { ...c, seg: 14 }); flangeZ(p, 'metal', .95, cy - .06, s * .59, .1, { ...c, n: 8, t: .035 }); } p.at(.95, cy + .29, 0, 0, () => { p.cyl('metal', 0, 0, 0, .012, .1, { color: C.brass, seg: 6 }); p.box('metal', 0, .09, 0, .05, .06, .05, { color: C.brass }); }); // air release
    for (const [x, z, v, y] of [[1.28, .2, .7, cy + .32], [.66, .2, .25, cy + .36]]) { gauge(p, x, y, z, .055, { v }); p.tube('copper', [[x, y - .05, z - .01], [x, cy + .1, z - .01], [.95, cy + .06, .26]], .006, { seg: 4, bend: .04 }); } p.sign(plate(o.tag || 'FP-1  FIRE PUMP', { bg: '#fff', fg: '#c0141c', px: 420 }), .15, .195, .346, .7, .085); p.sign(plate('3785 L/min  860 kPa  1780 rpm', { bg: '#fff', fg: '#111', px: 500 }), 1.15, .195, .346, .6, .06);
    // controller
    const x = -1.35, z = .25; p.box('metal', x, 0, 0, .7, .08, .44, { color: C.black }); p.box('metal', x, .08, 0, .72, 1.85, .5, c); p.box('metal', x, .13, z, .66, 1.75, .02, { color: '#c4222a' }); p.box('plastic', x, 1.35, z + .01, .36, .26, .02, { color: C.black }); p.sign(screen('fpc', ['FIRE PUMP CONTROLLER', 'Mode|AUTO', 'Pressure|862 kPa', 'Source|NORMAL', 'Phase|OK'], { px: 520 }), x, 1.48, z + .0215, .33, .22); for (let i = 0; i < 4; i++) lamp(p, x - .2 + i * .13, 1.24, z + .012, i === 0 ? '#38d15f' : '#ff4a3a', i === 0, .013); p.box('metal', x + .28, .86, z + .02, .05, .3, .05, { color: C.black }); p.rodZ('metal', x - .12, 1.08, z + .02, .032, .03, { color: '#1d8a45', seg: 12 }); p.rodZ('metal', x + .06, 1.08, z + .02, .032, .03, { color: C.black, seg: 12 }); p.sign(plate('START           STOP', { bg: '#c4222a', px: 600 }), x - .03, 1.02, z + .0115, .3, .035); p.sign(arcFlash(), x - .14, .7, z + .0115, .24, .18); p.sign(plate('FIRE PUMP CONTROLLER', { bg: '#fff', fg: '#c0141c', px: 420 }), x, 1.77, z + .0115, .5, .07); p.sign(vents(6, 'f'), x, .28, z + .0115, .5, .14); p.tube('copper', [[x + .36, .5, .1], [-.75, .5, .1], [-.75, .32, .38], [.7, .32, .4], [.7, .6, .4], [.95, cy - .06, .4]], .008, { seg: 4, bend: .06 }); whip(p, [[x + .36, .75, -.05], [-.7, .75, -.05], [-.62, .7, .28], [-.1, cy - .05, .37]], .024);
  },
});
add('fire-alarm-panel', {
  size: [.52, .78, .13], solids: wallSolid(.52, .78, .13), mass: 20, cast: true,
  build(p, o) {
    p.box('metal', 0, 0, .055, .52, .78, .11, { color: C.red }); p.box('metal', 0, .015, .112, .5, .75, .008, { color: '#c4222a' }); p.box('plastic', 0, .4, .114, .4, .3, .01, { color: C.black }); p.sign(screen('facp' + (o.trouble ? 't' : ''), o.trouble ? ['1 TROUBLE  0 ALARM', 'Loop 4|OPEN|#ffc23a', 'Device|SD-4-118|#ffc23a', 'Time|07:12'] : ['SYSTEM NORMAL', 'Alarms|0', 'Troubles|0', 'Time|07:12'], { px: 800 }), -.05, .6, .1205, .26, .15); p.sign(art('fkeys', 800, (g, w, h) => { fill(g, '#1b1c1e', 0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { fill(g, '#d9dbd8', w * (.06 + i * .32), h * (.05 + j * .245), w * .25, h * .18); put(g, '123456789*0#'[j * 3 + i], w * (.185 + i * .32), h * (.145 + j * .245), h * .14); } }), .14, .6, .1205, .09, .13);
    for (const [i, col, on, t] of [[0, '#38d15f', 1, 'POWER'], [1, '#ff3a2c', 0, 'ALARM'], [2, '#ffc23a', o.trouble, 'TROUBLE'], [3, '#ffc23a', 0, 'SUPV']]) { lamp(p, -.15 + i * .1, .465, .122, col, !!on, .008); p.sign(plate(t, { px: 700, bg: '#1b1c1e' }), -.15 + i * .1, .435, .1205, .08, .016); } p.rodZ('stainless', .215, .3, .12, .012, .012, { seg: 10 }); p.sign(plate('FIRE ALARM CONTROL PANEL', { bg: '#c4222a', px: 600 }), 0, .735, .1175, .4, .04); p.sign({ text: 'Do not silence without authorization. Call the fire watch.', bg: '#fff', fg: '#111', px: 700 }, 0, .22, .1175, .32, .08);
    if (o.bypass) p.sign({ head: 'BYPASS IN EFFECT', text: 'Level 4 smoke detectors. Fire watch posted. Restore by 15:30.', headBg: '#efb810', headFg: '#111', bg: '#fffbe0', border: '#111', px: 700 }, .05, .1, .119, .24, .13, { rz: .04 });
  },
});
add('fire-hose-cabinet', {
  size: [.76, .94, .24], solids: wallSolid(.76, .94, .24), mass: 34, cast: true,
  build(p, o) {
    const W = .76, h = .94, d = .22, t = .012, c = { color: '#e9e9e4' }; for (const [x0, y0, x1, y1] of [[-W / 2, 0, -W / 2 + t, h], [W / 2 - t, 0, W / 2, h], [-W / 2 + t, 0, W / 2 - t, t], [-W / 2 + t, h - t, W / 2 - t, h]]) p.mm('metal', x0, y0, 0, x1, y1, d, c); p.box('metal', 0, 0, .004, W, h, .008, { color: '#dcdcd6' }); for (const [x0, y0, x1, y1] of [[-W / 2, 0, -W / 2 + .045, h], [W / 2 - .045, 0, W / 2, h], [-W / 2 + .045, 0, W / 2 - .045, .045], [-W / 2 + .045, h - .045, W / 2 - .045, h]]) p.mm('metal', x0, y0, d, x1, y1, d + .016, { color: C.red }); p.mm('glass', -W / 2 + .045, .045, d + .004, W / 2 - .045, h - .045, d + .009, { skip: '-z+x-x+y-y' }); p.box('stainless', W / 2 - .025, h * .45, d + .02, .018, .12, .022);
    p.pipe('metal', [-.2, h - t, .1], [-.2, .8, .1], .026, { color: C.red, seg: 8 }); p.at(-.2, .76, .1, 0, () => valveAt(p, 'globe', .024, { color: C.brass, tag: false }), 0, H); p.box('metal', -.12, .66, .1, .44, .025, .05, { color: C.red }); for (let i = 0; i < 8; i++) p.tube('plastic', [[-.3 + i * .05, .66, .1], [-.3 + i * .05, .13 + (i % 2) * .02, .1], [-.27 + i * .05, .13 + (i % 2) * .02, .1], [-.27 + i * .05, .66, .1]], .0155, { color: i % 2 ? '#e6e2d4' : '#d8d3c2', bend: .014, seg: 4, arc: 1 }); p.pipe('metal', [.06, .3, .14], [.06, .14, .17], .018, { r2: .01, color: C.brass, seg: 8, caps: 1 });
    lathe(p, 'metal', .24, .06, .115, [[0, 0], [.07, 0], [.075, .02], [.075, .4], [.055, .46], [.025, .48], [.025, .5]], { color: '#c4141c', seg: 12 }); p.box('metal', .24, .56, .125, .035, .05, .09, { color: C.black }); p.box('metal', .24, .61, .14, .025, .012, .13, { color: '#c9cdd0' }); p.tube('plastic', [[.26, .57, .13], [.315, .53, .14], [.32, .24, .15]], .009, { color: C.black, bend: .05, seg: 5 }); p.sign(plate('ABC DRY CHEMICAL', { bg: '#fff', fg: '#c0141c', px: 700 }), .24, .3, .1912, .09, .11); p.sign({ text: 'FIRE HOSE', bg: '#c0141c', fg: '#fff', px: 400 }, 0, h - .022, d + .0165, .3, .036);
  },
});

// ==== MEDICAL GAS ==========================================================
const gasStation = (key, reg) => MEDGAS[reg][key];
const gasSign = (key, reg, sub) => { const s = gasStation(key, reg); return art(`gas${s.join()}${sub || ''}`, 900, (g, w, h) => { fill(g, s[1], 0, 0, w, h); if (s[3]) { fill(g, '#fff', 0, 0, w, h * .18); fill(g, '#fff', 0, h * .82, w, h * .18); } g.strokeStyle = '#555'; g.lineWidth = 1; g.strokeRect(.5, .5, w - 1, h - 1); put(g, s[0], w / 2, h * (sub ? .4 : .53), h * (sub ? .4 : .58), { fg: s[2], max: w * .92 }); if (sub) put(g, sub, w / 2, h * .72, h * .2, { fg: s[2], w: 600, max: w * .9 }); }); };
add('medgas-zone-valve', {
  // order O2, medical air, vacuum. closed: 'o2'|'air'|'vac' turns that lever. stubs = metres of copper drawn above. rooms = label text. swapped:true puts the wrong labels on two valves.
  size: [.78, .44, .12], solids: null, mass: 14, cast: true,
  build(p, o) {
    const W = .78, h = .44, d = .1, t = .006, reg = region(o), keys = o.gases || ['o2', 'air', 'vac']; for (const [x0, y0, x1, y1] of [[-W / 2, 0, -W / 2 + t, h], [W / 2 - t, 0, W / 2, h], [-W / 2, 0, W / 2, t], [-W / 2, h - t, W / 2, h]]) p.mm('metal', x0, y0, 0, x1, y1, d, { color: '#d9dcda' }); p.box('metal', 0, 0, .003, W, h, .006, { color: '#e9ebe8' }); for (const [x0, y0, x1, y1] of [[-W / 2 - .02, -.02, -W / 2 + .025, h + .02], [W / 2 - .025, -.02, W / 2 + .02, h + .02], [-W / 2 + .025, -.02, W / 2 - .025, .022], [-W / 2 + .025, h - .022, W / 2 - .025, h + .02]]) p.mm('stainless', x0, y0, d, x1, y1, d + .008);
    keys.forEach((k, i) => { const x = (i - (keys.length - 1) / 2) * .23, shut = o.closed === k, lab = o.swapped ? { air: 'vac', vac: 'air' }[k] || k : k; p.pipe('copper', [x, h * .4, .05], [x, h + (o.stubs || 0), .05], .0145, { seg: 6 }); p.tube('copper', [[x, h * .42, .05], [x, .09, .05], [x + .07, .09, .05], [x + .07, h + (o.stubs || 0), .035]], .0145, { bend: .028, seg: 6, arc: 2 }); p.box('metal', x, h * .46, .05, .045, .07, .045, { color: C.brass }); p.cyl('metal', x, h * .44, .05, .021, .1, { color: C.brass, seg: 6 }); p.rodZ('stainless', x, h * .46 + .035, .078, .008, .02, { seg: 6 }); p.at(x, h * .46 + .035, .088, 0, () => p.box('metal', 0, -.012, 0, .02, .125, .007, { color: gasStation(k, reg)[1] }), 0, shut ? H : 0);
      p.box('metal', x, h * .8, .05, .03, .03, .03, { color: C.brass }); gauge(p, x, h * .84, .088, .031, { v: k === 'vac' ? .7 : .5, unit: k === 'vac' ? 'kPa vac' : 'kPa' }); p.sign(gasSign(lab, reg), x - .003, .055, .0935, .2, .05); p.sign(plate(o.rooms || 'ROOMS 401 TO 412', { bg: '#fff', fg: '#111', px: 700 }), x - .003, .15, .0665, .11, .03); });
    p.mm('glass', -W / 2 + .025, .022, d - .002, W / 2 - .025, h - .022, d + .002, { skip: '-z+x-x+y-y' }); p.sign({ text: 'MEDICAL GAS SHUTOFF VALVES   CLOSE ONLY IN EMERGENCY', bg: '#c0141c', fg: '#fff', px: 500 }, 0, h - .001, d + .0095, .6, .032); ring(p, 'stainless', W / 2 - .08, h * .5, d + .008, .018, .003, { rx: H, seg: 10, rs: 3 });
  },
});
add('medgas-outlets', {
  // extra: gases (list), capped (dust covers on)
  size: (o) => [(o.gases?.length || 4) * .135 + .09, .2, .06], solids: null, cast: false,
  build(p, o) {
    const keys = o.gases || ['o2', 'air', 'vac', 'vac'], reg = region(o), W = keys.length * .135 + .09; p.box('stainless', 0, 0, .006, W, .2, .012); keys.forEach((k, i) => { const x = (i - (keys.length - 1) / 2) * .135, s = gasStation(k, reg); p.box('plastic', x, .018, .015, .118, .164, .008, { color: s[1], skip: '-z' }); p.sign(gasSign(k, reg), x, .155, .0195, .112, .034); const face = (mat, z, pr, col) => lathe(p, mat, x, .085, z, pr, { rx: H, seg: 12, color: col }); face('metal', .018, [[.036, 0], [.036, .013], [.028, .015]], STEEL); face('plastic', .018, [[.028, .014], [.015, .014]], s[1]); if (o.capped) face('plastic', .03, [[.025, 0], [.024, .022], [0, .024]], '#e2483a'); else { face('metal', .031, [[.015, 0], [.015, .007], [.0085, .007]], STEEL); face('plastic', .031, [[.0085, .005], [0, .005]], C.pit); for (const q of [-1, 1]) p.box('plastic', x + q * .021, .082, .0355, .006, .006, .002, { color: C.pit }); } p.box('metal', x, .024, .021, .03, .018, .008, { color: STEEL }); });
    for (const s of [-1, 1]) for (const y of [.02, .18]) p.rodZ('metal', s * (W / 2 - .015), y, .0125, .004, .003, { seg: 6, color: '#8a9196' });
  },
});
add('medgas-manifold', {
  size: [3.1, 2.1, .62], solids: box3(3.1, 1.9, .55), mass: 900, cast: true,
  build(p, o) {
    const reg = region(o), key = o.gas || 'o2', s = gasStation(key, reg), body = { color: reg === 'us' ? '#1b7a43' : '#e9e9e4' }; for (const y of [.55, 1.15]) strut(p, 0, y, -.24, 3.0, {}); for (const x of [-1.45, -.42, .42, 1.45]) p.box('galv', x, 0, -.24, .041, 2.0, .041, GALV); p.box('metal', 0, 0, -.02, 3.05, .025, .5, { color: '#4a5257' });
    for (const side of [-1, 1]) { for (let i = 0; i < 4; i++) { const x = side * (.56 + i * .27); lathe(p, 'metal', x, .025, 0, [[.108, 0], [.116, .02], [.116, 1.28], [.09, 1.38], [.036, 1.44]], { ...body, seg: 12 }); p.box('metal', x, 1.48, 0, .035, .09, .035, { color: C.brass }); p.cyl('metal', x, 1.57, 0, .03, .02, { color: side < 0 ? '#1d1f21' : C.red, seg: 8 }); p.tube('copper', [[x, 1.52, .02], [x, 1.52, .1], [x - side * .05, 1.66, .13], [x + side * .03, 1.74, .04], [x, 1.84, -.12]], .0055, { seg: 4, bend: .06, arc: 1 }); p.box('metal', x, 1.8, -.16, .035, .07, .035, { color: C.brass }); p.sign(gasSign(key, reg), x, 1.0, .1175, .13, .05); if (o.tagged !== false) p.sign(plate(side < 0 ? 'IN USE' : 'FULL', { bg: side < 0 ? '#efb810' : '#fff', fg: '#111', px: 700 }), x + .03, 1.36, .105, .05, .07, { rz: .1, rx: -.3 }); }
      p.pipe('copper', [side * .3, 1.86, -.16], [side * 1.46, 1.86, -.16], .014, { seg: 8 }); if (o.chain !== false) for (const y of [.62, 1.2]) p.tube('metal', [[side * .43, y, -.2], [side * .46, y - .02, .13], [side * .95, y - .035, .135], [side * 1.44, y - .02, .13], [side * 1.46, y, -.2]], .006, { color: '#c4cacc', bend: .05, seg: 4, arc: 2 }); p.pipe('copper', [side * .3, 1.86, -.16], [side * .22, 1.7, -.12], .014, { seg: 8 }); }
    p.box('metal', 0, .95, -.1, .62, .78, .24, { color: C.cream }); p.sign(screen('man' + key, [`${s[0]} MANIFOLD`, 'Left bank|IN USE', 'Right bank|READY', 'Line|345 kPa'], { px: 560 }), 0, 1.54, .0215, .34, .2); lamp(p, -.24, 1.5, .022, '#38d15f', true, .013); lamp(p, .24, 1.5, .022, '#ffc23a', false, .013); for (const [x, v] of [[-.19, .35], [0, .5], [.19, .85]]) gauge(p, x, 1.3, .045, .055, { v }); p.sign(gasSign(key, reg, 'MANIFOLD M-1'), 0, 1.08, .0215, .5, .13); p.pipe('copper', [0, 1.73, -.1], [0, 2.1, -.1], .021, { seg: 8 }); pipeLabel(p, key, 0, 1.92, -.1, .021, { axis: 'y', dir: 1, h: .034, len: .24, region: reg });
    p.sign({ head: 'DANGER', text: key === 'o2' ? 'OXYGEN  No smoking  No open flame  No oil or grease' : `${s[0]}  Compressed gas  Keep all cylinders chained`, headBg: '#c0141c', bg: '#fff', border: '#111', px: 420 }, 0, .72, -.2, .5, .28, { back: true });
  },
});
add('medgas-alarm', {
  // alarm: 'o2'|'air'|'vac' puts that module in alarm
  size: [.36, .27, .06], solids: null, cast: false,
  build(p, o) {
    const reg = region(o); p.box('stainless', 0, 0, .004, .36, .27, .008); p.box('metal', 0, .012, .018, .33, .246, .024, { color: '#e7e8e4' }); ['o2', 'air', 'vac'].forEach((k, i) => { const x = (i - 1) * .105, bad = o.alarm === k; p.box('plastic', x, .09, .032, .096, .15, .006, { color: C.black }); p.sign(gasSign(k, reg), x, .222, .0355, .094, .026); p.sign(art(`mga${k}${bad ? 1 : 0}`, 1000, (g, w, h) => { fill(g, '#14080a', 0, 0, w, h); put(g, k === 'vac' ? (bad ? '32' : '68') : bad ? '248' : '345', w / 2, h * .44, h * .62, { fg: bad ? '#ff4433' : '#ff7a3c' }); put(g, k === 'vac' ? 'kPa vac' : 'kPa', w / 2, h * .86, h * .2, { fg: '#caa' }); }), x, .172, .0355, .08, .05); [['HIGH', '#ff3a2c', 0], ['NORMAL', '#38d15f', !bad], ['LOW', '#ff3a2c', bad]].forEach(([t, col, on], j) => { p.box(on ? 'emissive' : 'plastic', x - .03, .129 - j * .013, .036, .009, .006, .003, { color: on ? col : '#3a3d3f' }); p.sign(plate(t, { px: 900, bg: '#1d1f21' }), x + .012, .132 - j * .013, .0355, .05, .011); }); });
    p.sign({ text: 'MEDICAL GAS AREA ALARM', bg: '#e7e8e4', fg: '#111', px: 700 }, 0, .074, .0305, .28, .018); for (const [x, c, t] of [[-.07, '#c9cdd0', 'TEST'], [.07, '#c9cdd0', 'SILENCE']]) { p.rodZ('plastic', x, .045, .034, .011, .008, { color: c, seg: 10 }); p.sign(plate(t, { px: 900, bg: '#e7e8e4', fg: '#111' }), x, .026, .0305, .06, .012); }
  },
});

// ==== PLUMBING =============================================================
add('floor-drain', {
  // kind 'square'; covered:true shows the protective cover and tape used during construction
  size: [.26, .02, .26], solids: null, cast: false,
  build(p, o) {
    if (o.covered) { p.box('plastic', 0, .001, 0, .34, .004, .34, { color: '#2e6fb5', ry: .1 }); for (const a of [0, H]) p.at(0, .005, 0, a + .1, () => p.box('plastic', 0, 0, .15, .46, .001, .05, { color: '#c9ccca' })); p.sign({ text: 'DRAIN PROTECTED  DO NOT DUMP', bg: '#fff', fg: '#c0141c', px: 500 }, 0, .0062, 0, .22, .08, { rx: -H, rz: .1 }); return; }
    const sq = o.kind === 'square', grid = art('drain' + (sq ? 's' : 'r'), 900, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#0c0d0e'; if (sq) for (let i = 0; i < 8; i++) for (const s of [0, 1]) g.fillRect(w * (.07 + s * .45), h * (.08 + i * .108), w * .41, h * .055); else for (let r = 1; r < 5; r++) { const n = r * 6; for (let i = 0; i < n; i++) { const a = i / n * PI * 2; g.beginPath(); g.arc(w / 2 + Math.cos(a) * w * .105 * r, h / 2 + Math.sin(a) * w * .105 * r, w * .032, 0, 7); g.fill(); } } });
    if (sq) { p.box('stainless', 0, 0, 0, .25, .004, .25, { color: '#aab0b3' }); p.box('stainless', 0, .002, 0, .22, .004, .22); } else { lathe(p, 'metal', 0, -.01, 0, [[.128, 0], [.128, .012], [.122, .014], [.106, .014], [.104, .008]], { color: '#b8a878', seg: 24 }); p.cyl('stainless', 0, 0, 0, .104, .006, { seg: 24 }); }
    p.sign(grid, 0, .0068, 0, .205, .205, { rx: -H }); for (const s of [-1, 1]) p.cyl('metal', s * .094, .0055, 0, .006, .003, { seg: 6, color: '#7f878b' });
  },
});
add('backflow', {
  // Reduced-pressure backflow assembly on stands. Pipe r = .054, centreline y = .8, ends at x = +-1.0.
  size: [2.0, 1.45, .55], solids: [[0, 0, 0, 1.9, 1.1, .4]], mass: 170, cast: true,
  build(p, o) {
    const r = .054, y = .8, c = { color: '#2458a0' }; for (const s of [-1, 1]) { p.at(s * .62, y, 0, 0, () => valveAt(p, 'gate', r, { color: '#2458a0', tag: s < 0 ? 'DCW 01' : 'DCW 02', n: 4 })); p.rodX('metal', s * .88, y, 0, r, .24, { color: IRON, seg: 10 }); p.cyl('galv', s * .88, .01, 0, .024, y - r - .04, { seg: 8 }); p.box('galv', s * .88, 0, 0, .16, .012, .16); p.box('galv', s * .88, y - r - .035, 0, .12, .03, .1, GALV); }
    latheX(p, 'metal', -.47, y, 0, [[r, 0], [r * 1.4, .06], [r * 1.9, .16], [r * 1.9, .36], [r * 1.35, .44], [r * 1.35, .5], [r * 1.9, .58], [r * 1.9, .78], [r * 1.4, .88], [r, .94]], { ...c, seg: 14 }); for (const x of [-.21, .2]) p.at(x, y + .05, 0, 0, () => { p.cyl('metal', 0, 0, 0, r * 1.5, .11, { ...c, seg: 12 }); p.cyl('metal', 0, .11, 0, r * 1.9, .025, { ...c, seg: 12 }); around(6, (a, b) => p.box('galv', a * r * 1.6, .135, b * r * 1.6, .016, .012, .016, { skip: '-y' })); });
    p.box('metal', 0, y - .16, .0, .13, .13, .13, c); lathe(p, 'metal', 0, y - .3, 0, [[.05, 0], [.05, .03], [.11, .06], [.11, .1], [.07, .14]], { ...c, seg: 12 }); p.cyl('metal', 0, y - .35, 0, .04, .06, { ...c, seg: 10 }); lathe(p, 'metal', 0, y - .5, 0, [[.03, 0], [.03, .04], [.08, .1], [.08, .11], [.074, .11], [.03, .05]], { color: '#c9cdd0', seg: 12 }); p.pipe('copper', [0, .04, 0], [0, y - .48, 0], .027, { seg: 8 }); // relief valve over an air gap
    for (const x of [-.72 + .36, -.02, .3]) { p.rodZ('metal', x, y + .03, .115, .009, .06, { color: C.brass, seg: 6 }); p.box('metal', x, y + .015, .15, .022, .03, .025, { color: C.brass }); p.box('plastic', x, y + .045, .15, .006, .012, .03, { color: '#c9331f' }); } p.tube('copper', [[-.3, y + .02, .1], [-.2, y - .1, .14], [-.05, y - .22, .12]], .005, { seg: 4 });
    for (const [x, l] of [[.42, .13], [-.42, .16]]) p.pipe('metal', [x, y - .06, .05], [x, y - l, .098], .0018, { seg: 4, color: STEEL }); p.sign(roundTag('RPBP 01', '#e9e9e4'), .42, y - .16, .1, .07, .07); p.sign(art('bftest', 620, (g, w, h) => { fill(g, '#fff3b8', 0, 0, w, h); fill(g, '#1256a8', 0, 0, w, h * .2); put(g, 'BACKFLOW TEST RECORD', w / 2, h * .11, h * .14, { fg: '#fff', max: w * .92 }); [['Date', '2026-09-18'], ['Check 1', '55 kPa'], ['Relief', '21 kPa'], ['Result', 'PASS']].forEach(([a, b], i) => { put(g, a, w * .07, h * (.32 + i * .17), h * .12, { al: 'left', w: 600 }); put(g, b, w * .93, h * (.32 + i * .17), h * .12, { al: 'right' }); }); }), -.42, y - .22, .1, .15, .13, { rz: -.06 }); pipeLabel(p, 'dcw', -.88, y, 0, r + .001, { h: .04, len: .2 });
  },
});
add('toilet-carrier', {
  // In-wall carrier: face of the fixture coupling at z = +.12, waste centre y = .2. Copper flush supply stub at y = .75.
  size: [.86, 1.2, .3], solids: box3(.5, 1.0, .2), mass: 42, cast: true,
  build(p) {
    const c = { color: '#23272a' }; for (const s of [-1, 1]) { p.box('metal', s * .2, 0, 0, .05, .62, .06, c); p.box('metal', s * .2, 0, .02, .09, .014, .26, c); for (const z of [-.07, .11]) p.cyl('galv', s * .2, .012, z, .012, .018, { seg: 6 }); } p.box('metal', 0, .56, 0, .45, .05, .06, c); p.box('metal', 0, .1, .055, .34, .28, .025, c);
    p.rodZ('castIron', 0, .2, 0, .056, .2, { seg: 12 }); p.rodZ('plastic', 0, .2, .115, .062, .05, { color: '#1d8a45', seg: 14 }); for (const x of [-.09, .09]) for (const y of [.14, .3]) { p.rodZ('galv', x, y, .13, .007, .16, { seg: 5 }); p.rodZ('galv', x, y, .075, .016, .014, { seg: 6 }); p.rodZ('plastic', x, y, .16, .014, .014, { color: '#d8b23c', seg: 6 }); }
    p.rodX('castIron', .02, .2, -.02, .056, .86, { seg: 12 }); p.rodX('stainless', .32, .2, -.02, .062, .08, { seg: 12 }); for (const d of [-.022, .022]) p.box('metal', .32 + d, .255, -.02, .014, .02, .03, { color: '#8a9196' }); p.pipe('castIron', [-.12, .22, -.02], [-.12, 1.2, -.02], .028, { seg: 8 }); p.cyl('stainless', -.12, .5, -.02, .033, .06, { seg: 10 });
    p.tube('copper', [[.14, 1.2, 0], [.14, .75, 0], [.14, .75, .13]], .0145, { bend: .03, seg: 8 }); p.rodZ('plastic', .14, .75, .14, .018, .03, { color: '#e2483a', seg: 8 }); p.bar('galv', [-.24, .8, .03], [.24, .8, .03], .02, .04, GALV); p.box('metal', .14, .78, .02, .04, .04, .05, { color: C.brass }); p.sign(plate('RATED 340 kg  Level and shim before anchoring', { bg: '#efb810', fg: '#111', px: 700 }), 0, .35, .0685, .2, .04);
  },
});
const CHINA = { color: '#f4f4f0' };
add('toilet', {
  // Wall-hung bowl with exposed flush valve. Back z = 0, y = 0 floor. seat:false leaves the seat off. bagged:true = covered during construction.
  size: [.4, 1.1, .68], solids: [[0, .1, .34, .38, .35, .66]], mass: 28, cast: true,
  build(p, o) {
    p.geo('plastic', cached('bowl', () => { const N = 18, rows = [[.17, .15, .19, .05], [.2, .11, .2, .1], [.26, .14, .25, .02], [.34, .172, .3, 0], [.4, .182, .315, 0], [.415, .182, .315, 0], [.418, .135, .235, .0], [.36, .115, .19, .0], [.29, .06, .1, -.02]]; const P = [], U = [], I = []; rows.forEach(([y, a, b, back], i) => { for (let j = 0; j <= N; j++) { const t = j / N * PI * 2, x = Math.sin(t) * a, z = .345 + Math.cos(t) * b * (Math.cos(t) < 0 ? .85 : 1) - back; P.push(x, y, z); U.push(j / N, y); if (i && j) { const q = i * (N + 1) + j, r = q - N - 1; I.push(r - 1, r, q, r - 1, q, q - 1); } } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }), 0, 0, 0, CHINA);
    p.box('plastic', 0, .17, .09, .27, .2, .18, CHINA); p.box('plastic', 0, .33, .085, .34, .08, .17, CHINA); p.box('plastic', 0, .295, .32, .1, .003, .16, { color: '#9fb9c2' }); for (const s of [-1, 1]) for (const y of [.21, .33]) p.rodX('plastic', s * .137, y, .05, .014, .01, { ...CHINA, seg: 6 });
    if (o.bagged) { p.box('plastic', 0, .42, .34, .4, .004, .62, { color: '#cfe0e6' }); p.sign({ text: 'NOT IN SERVICE  DO NOT USE', bg: '#fff', fg: '#c0141c', px: 500 }, 0, .4255, .36, .26, .14, { rx: -H }); } else if (o.seat !== false) { const seat = cached('seat', () => { const g = new THREE.TorusGeometry(.143, .034, 4, 16, PI * 1.72); g.rotateZ(-H + PI * .14); g.rotateX(H); return g; }); p.geo('plastic', seat, 0, .43, .345, { scale: [1.08, .42, 1.72], color: '#1c1d1f' }); for (const s of [-1, 1]) p.box('stainless', s * .075, .42, .105, .035, .025, .04); }
    const v = .72; p.rodZ('stainless', .11, v, .04, .013, .08, { seg: 8 }); p.rodZ('stainless', .11, v, .006, .03, .012, { seg: 12 }); p.rodX('stainless', .07, v, .08, .02, .1, { seg: 10 }); lathe(p, 'stainless', 0, v - .03, .08, [[.022, 0], [.034, .012], [.036, .06], [.03, .075], [0, .086]], { seg: 12 }); p.pipe('stainless', [0, .42, .08], [0, v - .02, .08], .015, { seg: 8 }); p.cyl('stainless', 0, .405, .08, .028, .025, { seg: 10 }); p.pipe('stainless', [0, v + .01, .11], [0, v - .005, .19], .007, { seg: 6, caps: 1 }); p.rodX('stainless', .125, v, .08, .018, .025, { seg: 6, color: '#a4abaf' });
  },
});
const gooseneck = (p, x, y, z, hh, reach, r = .011) => { p.cyl('stainless', x, y, z, .024, .016, { seg: 8 }); p.tube('stainless', [[x, y, z], [x, y + hh, z], [x, y + hh, z + reach], [x, y + hh - .09, z + reach]], r, { bend: reach * .48, arc: 3, seg: 6 }); p.cyl('stainless', x, y + hh - .115, z + reach, .014, .03, { seg: 6 }); };
const trap = (p, x, y, z) => { p.tube('stainless', [[x, y, z], [x, y - .2, z], [x, y - .2, z - .09], [x, y - .11, z - .09], [x, y - .11, .0]], .019, { bend: .044, arc: 2, seg: 7 }); p.cyl('stainless', x, y - .1, z, .026, .025, { seg: 7 }); p.rodZ('stainless', x, y - .11, .005, .04, .01, { seg: 12 }); };
add('hand-sink', {
  // Clinical hand-wash basin. Back z = 0, y = 0 floor, rim at y = .87. dispensers:false leaves out soap and towel.
  size: [.52, 1.6, .52], solids: [[0, .6, .25, .5, .32, .48]], mass: 24, cast: true,
  build(p, o) {
    lathe(p, 'plastic', 0, .68, .27, [[0, 0], [.1, .005], [.18, .06], [.225, .13], [.24, .19], [.215, .185], [.18, .09], [0, .045]], { ...CHINA, seg: 18, scale: [1.06, 1, 1.0] }); p.box('plastic', 0, .74, .06, .5, .135, .12, CHINA); p.box('plastic', 0, .87, .012, .5, .1, .024, CHINA); p.cyl('stainless', 0, .725, .27, .024, .006, { seg: 12 }); gooseneck(p, 0, .875, .065, .24, .15);
    for (const s of [-1, 1]) { p.cyl('stainless', s * .1, .875, .065, .018, .035, { seg: 6 }); p.box('stainless', s * .1 + s * .035, .905, .09, .022, .008, .13, { ry: s * .5 }); p.tube('stainless', [[s * .1, .74, .06], [s * .1, .55, .06], [s * .1, .55, .0]], .007, { seg: 5, bend: .02, arc: 1 }); p.rodZ('stainless', s * .1, .55, .03, .015, .04, { seg: 6 }); } trap(p, 0, .7, .27);
    if (o.dispensers !== false) { p.box('plastic', -.13, 1.22, .05, .12, .22, .1, { color: '#e9ebea' }); p.box('plastic', -.13, 1.2, .07, .07, .03, .08, { color: '#5b6468' }); p.sign(plate('SOAP', { bg: '#1256a8', px: 600 }), -.13, 1.36, .1015, .07, .03); p.box('plastic', .14, 1.2, .065, .24, .32, .13, { color: '#d5d9da' }); p.box('paper', .14, 1.17, .075, .15, .05, .006, { color: '#ffffff' }); p.sign(plate('TOWELS', { bg: '#1256a8', px: 600 }), .14, 1.44, .1315, .09, .03); }
  },
});
add('scrub-sink', {
  // Two-bay surgical scrub sink. Back z = 0, y = 0 floor.
  size: [1.56, 1.5, .62], solids: [[0, .45, .29, 1.56, .6, .58]], mass: 95, cast: true,
  build(p) {
    const L = 1.5, S = [[0, .56], [.44, .56], [.58, .76], [.58, .97], [.55, .97], [.5, .8], [.13, .7], [.11, 1.03], [.045, 1.06], [.045, 1.42], [0, 1.42]]; section(p, 'stainless', 'scrub', S, L, 0, 0, 0); const E = [[0, .56], [.44, .56], [.59, .76], [.59, .985], [.11, 1.06], [.055, 1.44], [0, 1.44]]; for (const x of [-L / 2 - .008, 0, L / 2 + .008]) x === 0 ? p.bar('stainless', [0, .74, .14], [0, .82, .5], .012, .14) : section(p, 'stainless', 'scrubend', E, .018, x, 0, 0, { color: '#e4e8ea' });
    p.box('stainless', 0, .1, .02, L * .7, .46, .04, { color: '#dde2e4' }); for (const x of [-.6, .6]) p.box('stainless', x, 0, .06, .06, .56, .06);
    for (const s of [-1, 1]) { const x = s * .38; p.rodZ('stainless', x, 1.24, .055, .032, .02, { seg: 14 }); p.tube('stainless', [[x, 1.24, .05], [x, 1.24, .13], [x, 1.33, .2], [x, 1.33, .27], [x, 1.2, .28]], .012, { bend: .06, arc: 2, seg: 7 }); p.cyl('stainless', x, 1.165, .28, .028, .04, { r2: .014, seg: 12 }); p.box('plastic', x + .17, 1.17, .055, .07, .1, .025, { color: C.black }); p.sign(screen('scrub', ['SCRUB', '3:00'], { px: 800 }), x + .17, 1.235, .069, .056, .05); p.rodZ('plastic', x + .17, 1.185, .07, .007, .006, { color: '#7a1518', seg: 8 }); p.box('plastic', x - .18, 1.12, .085, .08, .16, .08, { color: '#e9ebea' }); p.pipe('stainless', [x - .18, 1.13, .12], [x - .18, 1.08, .17], .007, { seg: 6 }); p.cyl('stainless', x, .738, .3, .03, .008, { seg: 14, rx: -.26 }); p.box('stainless', x, .45, .33, .26, .13, .02, { color: '#cfd5d7', rx: -.1 }); p.sign(plate('KNEE', { px: 600, bg: '#dfe3e4', fg: '#333' }), x, .52, .345, .06, .025); trap(p, x, .56, .24); }
    p.sign({ text: 'SURGICAL SCRUB   HANDS FREE', bg: '#1256a8', fg: '#fff', px: 500 }, 0, 1.38, .0465, .42, .045);
  },
});
add('mop-sink', {
  size: [.66, 1.75, .64], solids: [[0, 0, .32, .64, .3, .62]], mass: 85, cast: true,
  build(p) {
    const c = { color: '#c3beb2' }, W = .64, h = .26, t = .055; for (const [x0, z0, x1, z1] of [[-W / 2, .01, W / 2, .01 + t], [-W / 2, W - t, W / 2, W], [-W / 2, .01 + t, -W / 2 + t, W - t], [W / 2 - t, .01 + t, W / 2, W - t]]) { p.mm('terrazzo', x0, 0, z0, x1, h, z1, c); p.mm('stainless', x0, h, z0, x1, h + .006, z1); } p.mm('terrazzo', -W / 2 + t, 0, .01 + t, W / 2 - t, .05, W - t, c); p.cyl('stainless', 0, .05, .32, .05, .006, { seg: 14 }); p.cyl('plastic', 0, .054, .32, .03, .004, { color: C.pit, seg: 10 });
    p.box('stainless', 0, h + .006, .004, W, .95, .006); const y = .95; for (const s of [-1, 1]) { p.rodZ('stainless', s * .1, y, .03, .016, .06, { seg: 6 }); p.rodZ('stainless', s * .1, y, .01, .03, .008, { seg: 12 }); p.cyl('stainless', s * .1, y + .015, .07, .012, .03, { seg: 5, open: true }); p.box('metal', s * .1 + s * .02, y + .045, .07, .07, .012, .016, { color: s < 0 ? '#c0141c' : '#1f58b8' }); } p.rodX('stainless', 0, y, .07, .018, .24, { seg: 7 }); p.cyl('metal', 0, y + .01, .07, .02, .07, { color: C.brass, seg: 8 }); p.tube('stainless', [[0, y, .07], [0, y, .24], [0, y - .06, .25]], .012, { bend: .03, seg: 8 }); p.bar('stainless', [0, y + .12, .01], [0, y + .01, .22], .012, .006); p.box('stainless', 0, y - .015, .2, .02, .03, .012);
    p.tube('rubber', [[0, y - .06, .25], [.01, .72, .28], [.12, .5, .2], [.25, .62, .06], [.25, .85, .04], [.2, .75, .06], [.17, .42, .22]], .013, { bend: .1, arc: 2, seg: 6 }); p.box('metal', 0, 1.55, .02, .5, .04, .03, { color: '#aeb5b8' }); for (const x of [-.16, 0, .16]) p.box('plastic', x, 1.53, .05, .04, .07, .04, { color: C.black }); p.pipe('wood', [-.16, 1.7, .05], [-.16, .72, .07], .012, { seg: 6 }); p.box('plastic', -.16, .69, .07, .14, .05, .04, { color: '#2b5f8c' }); lathe(p, 'fabric', -.16, .36, .08, [[.06, 0], [.085, .08], [.065, .25], [.04, .34]], { color: '#c9c3b2', seg: 9 });
  },
});

// ==== DATA, LIGHTING AND DEVICES ===========================================
const rackFace = (kind) => art('rk' + kind, 520, (g, w, h) => { fill(g, kind === 'patch' ? '#17191b' : '#22262a', 0, 0, w, h); if (kind === 'patch') { for (let i = 0; i < 24; i++) { fill(g, '#050506', w * (.06 + i * .0375 + Math.floor(i / 6) * .006), h * .42, w * .026, h * .38); fill(g, '#e8e8e4', w * (.06 + i * .0375 + Math.floor(i / 6) * .006), h * .16, w * .026, h * .16); } } else if (kind === 'switch') { for (let r = 0; r < 2; r++) for (let i = 0; i < 24; i++) { const x = w * (.05 + i * .034 + Math.floor(i / 6) * .006), y = h * (.18 + r * .36); fill(g, '#050506', x, y, w * .025, h * .26); fill(g, (i * 7 + r * 3) % 5 ? '#3fe06a' : '#ffb020', x, y - h * .07, w * .009, h * .06); } fill(g, '#0b0c0d', w * .9, h * .2, w * .07, h * .6); } else { for (let i = 0; i < 8; i++) { fill(g, '#0d0f10', w * (.04 + i * .1), h * .14, w * .09, h * .72); fill(g, '#3a4046', w * (.045 + i * .1), h * .2, w * .08, h * .12); fill(g, '#36c6ff', w * (.05 + i * .1), h * .74, w * .012, h * .06); } fill(g, '#3fe06a', w * .88, h * .3, w * .02, h * .12); fill(g, '#36c6ff', w * .93, h * .3, w * .02, h * .12); } });
add('server-rack', {
  // Four-post rack. empty:true leaves only the frame and one patch panel (not yet populated).
  size: [.64, 2.06, 1.0], solids: box3(.62, 2.05, .95), mass: 310, cast: true,
  build(p, o) {
    const W = .6, D = .92, hh = 2.02, k = { color: '#1b1d1f' }, zf = D / 2; for (const x of [-1, 1]) for (const z of [-1, 1]) p.box('metal', x * (W / 2 - .02), 0, z * (zf - .02), .04, hh, .04, k); for (const y of [0, hh - .04]) { for (const z of [-1, 1]) p.box('metal', 0, y, z * (zf - .02), W, .04, .04, k); for (const x of [-1, 1]) p.box('metal', x * (W / 2 - .02), y, 0, .04, .04, D, k); } for (const x of [-1, 1]) for (const z of [-1, 1]) p.cyl('metal', x * .24, -.0, z * .38, .02, .03, { color: '#8a9196', seg: 6 });
    const U = .0445; let y = .1; const unit = (kind, n, color) => { p.box('metal', 0, y, kind === 'patch' ? zf - .06 : 0, .485, U * n - .003, kind === 'patch' ? .06 : D * .78, { color: color || '#2a2e31' }); const z = kind === 'patch' ? zf - .029 : D * .39 + .0015; if (kind !== 'blank') p.sign(rackFace(kind), 0, y + U * n / 2 - .0015, z, .48, U * n - .005); const y0 = y; y += U * n; return [y0 + U * n / 2, z]; };
    const P = [], S = []; if (!o.empty) { unit('blank', 3, '#3a3e41'); y += U * .4; for (let i = 0; i < 6; i++) unit('server', 2); y += U; unit('server', 4); unit('server', 4); y += U; for (let i = 0; i < 4; i++) unit('server', 1); unit('blank', 1); S.push(unit('switch', 1)); } else y = 1.62; P.push(unit('patch', 1)); if (!o.empty) { y += U * 1.2; P.push(unit('patch', 1)); S.push(unit('switch', 1)); y += U * 1.2; P.push(unit('patch', 1)); P.push(unit('patch', 1)); S.push(unit('switch', 1)); }
    if (!o.empty) { for (let i = 0; i < 16; i++) { const a = P[i % P.length], b = S[i % S.length], s = i % 2 ? 1 : -1, x0 = s * (.03 + (i % 8) * .024), x1 = s * (.05 + ((i * 3) % 8) * .02), sag = .05 + (i % 4) * .012; p.tube('plastic', [[x0, a[0], a[1]], [x0 + s * .02, a[0] - .01, a[1] + sag], [s * .245, (a[0] + b[0]) / 2, a[1] + sag * .8], [x1 + s * .02, b[0], b[1] + sag], [x1, b[0], b[1]]], .0034, { color: ['#2a62b8', '#2a62b8', '#e8c21a', '#2f8f4d'][i % 4], bend: .05, seg: 4, arc: 1 }); }
      for (const s of [-1, 1]) { p.tube('plastic', [[s * .23, .2, -zf + .07], [s * .24, 1.2, -zf + .05], [s * .2, 1.9, -zf + .08], [s * .2, 2.35, -zf + .1]], .032, { color: s > 0 ? '#2a62b8' : '#232629', bend: .12, seg: 7, arc: 2 }); for (const q of [.5, .95, 1.4, 1.8]) p.box('plastic', s * .232, q, -zf + .06, .075, .018, .075, k); } p.box('plastic', .27, .3, -zf + .05, .05, 1.4, .05, { color: '#0e0f10' }); p.sign(art('pdu', 200, (g, w, h) => { fill(g, '#0e0f10', 0, 0, w, h); for (let i = 0; i < 18; i++) { fill(g, '#2c3033', w * .2, h * (.02 + i * .054), w * .6, h * .036); fill(g, '#c0141c', w * .35, h * (.03 + i * .054), w * .3, h * .012); } }), .27, 1.0, -zf + .0235, .044, 1.36, { ry: PI }); }
    p.sign(plate(o.tag || 'TR-4A  RACK 02', { px: 500 }), 0, hh - .02, zf + .0015, .3, .032); p.tube('plastic', [[-.27, .3, zf - .02], [-.33, .2, zf - .02], [-.33, .01, zf - .1]], .006, { color: '#1f8a3f', seg: 4, bend: .05 });
  },
});
const LENS = (on) => (on ? ['emissive', '#fff7e8'] : ['plastic', '#dfe2e2']);
add('troffer', {
  // 1.2 x .6 recessed light, long side along X. on lights the lenses. size: [long, wide]
  size: (o) => [o.size?.[0] ?? 1.2, .1, o.size?.[1] ?? .6], solids: null, cast: false,
  build(p, o) {
    const a = (o.size?.[0] ?? 1.2) / 2 - .004, b = (o.size?.[1] ?? .6) / 2 - .004, f = .022, c = { color: '#f3f3ef' }, [m, col] = LENS(o.on); for (const [x0, z0, x1, z1] of [[-a, -b, a, -b + f], [-a, b - f, a, b], [-a, -b + f, -a + f, b - f], [a - f, -b + f, a, b - f]]) p.mm('plastic', x0, -.005, z0, x1, .006, z1, c); const q = b - f; p.mm('plastic', -a + f, -.001, -.045, a - f, .008, .045, c);
    for (const s of [-1, 1]) { p.quad(m, [-a + f, .001, s > 0 ? q : -.045], [-a + f, .02, s > 0 ? (q + .045) / 2 : -(q + .045) / 2], [a - f, .02, s > 0 ? (q + .045) / 2 : -(q + .045) / 2], [a - f, .001, s > 0 ? q : -.045], { color: col }); p.quad(m, [-a + f, .02, s > 0 ? (q + .045) / 2 : -(q + .045) / 2], [-a + f, .001, s > 0 ? .045 : -q], [a - f, .001, s > 0 ? .045 : -q], [a - f, .02, s > 0 ? (q + .045) / 2 : -(q + .045) / 2], { color: col }); }
    p.box('galv', 0, .008, 0, a * 2 - .03, .08, b * 2 - .03, { color: '#d9dddf', skip: '-y' }); p.box('galv', a * .5, .088, 0, .1, .04, .1, { color: '#b9c0c4' }); p.tube('galv', [[a * .5 + .05, .11, 0], [a * .5 + .2, .13, .05], [a * .5 + .22, .32, .08]], .011, { bend: .08, seg: 6, color: '#a9b0b4' });
  },
});
add('highbay', {
  // Round LED high-bay. y = 0 lens, `rod` = length of cable and cord above it.
  size: (o) => [.34, .25 + (o.rod || .012), .34], solids: null, cast: true,
  build(p, o) {
    const [m, col] = LENS(o.on); lathe(p, 'metal', 0, 0, 0, [[.13, .004], [.155, 0], [.165, .02], [.165, .045], [.12, .07], [.075, .08], [.075, .15], [.05, .165], [0, .167]], { color: '#2b2f32', seg: 20 }); lathe(p, m, 0, .003, 0, [[0, 0], [.132, .002]], { color: col, seg: 20 }); for (let i = 0; i < 12; i++) p.at(0, .05, 0, i * PI / 6, () => p.box('metal', .11, 0, 0, .075, .055, .005, { color: '#2b2f32', skip: '-y' })); p.box('metal', 0, .165, 0, .07, .05, .07, { color: '#2b2f32' }); ring(p, 'metal', 0, .235, 0, .022, .005, { rx: H, seg: 8, color: '#c9cdd0' }); const top = .25 + (o.rod || 0); if (o.rod) { p.pipe('galv', [0, .25, 0], [0, top, 0], .004, { seg: 4 }); p.tube('plastic', [[.03, .2, 0], [.05, .25 + o.rod * .15, .02], [.012, .25 + o.rod * .6, .01], [.012, top, .01]], .005, { color: C.black, bend: .08, seg: 4 }); p.box('galv', 0, top - .02, 0, .1, .02, .1, GALV); }
  },
});
add('downlight', {
  size: [.17, .12, .17], solids: null, cast: false,
  build(p, o) { const [m, col] = LENS(o.on); lathe(p, 'plastic', 0, -.004, 0, [[.066, .006], [.068, 0], [.084, .001], [.085, .004]], { color: '#f3f3ef', seg: 20 }); lathe(p, 'metal', 0, 0, 0, [[.067, 0], [.052, .052]].reverse(), { color: '#e2e4e3', seg: 20 }); lathe(p, m, 0, .05, 0, [[0, 0], [.055, .001]], { color: col, seg: 18 }); p.cyl('galv', 0, .004, 0, .076, .1, { color: '#c6ccd0', seg: 14, open: true }); p.cyl('galv', 0, .1, 0, .076, .006, { color: '#c6ccd0', seg: 14 }); p.box('galv', .11, .06, 0, .1, .05, .07, { color: '#b9c0c4' }); },
});
const RUNNER = art('runner', 760, (g, w, h) => { // white pictogram, green shows through from the lit panel behind
  g.clearRect(0, 0, w, h); const s = h, X = w - s * 1.06; const at = (x, y) => [X + x * s, y * s]; g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; g.fillRect(X + s * .56, s * .1, s * .4, s * .8); g.globalCompositeOperation = 'destination-out'; g.fillRect(X + s * .63, s * .17, s * .26, s * .73); g.lineWidth = s * .16; const body = () => { const line = (...q) => { g.beginPath(); q.forEach((a, i) => (i ? g.lineTo(...at(...a)) : g.moveTo(...at(...a)))); g.stroke(); }; line([.44, .36], [.37, .56]); line([.37, .56], [.5, .68], [.46, .86]); line([.37, .56], [.27, .72], [.12, .76]); line([.43, .37], [.28, .42], [.21, .55]); line([.44, .37], [.55, .48], [.66, .45]); g.beginPath(); g.arc(...at(.5, .21), s * .055 + g.lineWidth * .12, 0, 7); g.fill(); }; body(); g.globalCompositeOperation = 'source-over'; g.lineWidth = s * .085; body();
  g.lineWidth = s * .09; g.beginPath(); g.moveTo(X - s * .02, s * .5); g.lineTo(X - s * .54, s * .5); g.moveTo(X - s * .33, s * .28); g.lineTo(X - s * .56, s * .5); g.lineTo(X - s * .33, s * .72); g.stroke(); });
const EXIT = art('exitus', 760, (g, w, h) => { fill(g, '#f3f3ee', 0, 0, w, h); g.globalCompositeOperation = 'destination-out'; g.font = `800 ${h * .8}px "Barlow Condensed", Barlow, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText('EXIT', w * .55, h * .54); g.beginPath(); g.moveTo(w * .14, h * .28); g.lineTo(w * .045, h * .5); g.lineTo(w * .14, h * .72); g.fill(); g.globalCompositeOperation = 'source-over'; });
add('exit-sign', {
  // Canada: green running figure. US: red EXIT. Double-sided under a ceiling canopy, or wall:true (back z = 0). The arrow points to the viewer's left on both faces.
  size: (o) => (o.wall ? [.36, .2, .05] : [.36, .235, .07]), solids: null, cast: false,
  build(p, o) {
    const us = region(o) === 'us', w = .34, h = .19, z0 = o.wall ? .024 : 0, glow = { color: us ? '#ff2a1e' : '#0d9a4f' }; p.box('plastic', 0, 0, z0, w + .016, h + .012, .04, { color: '#f3f3ef' }); for (const s of o.wall ? [1] : [1, -1]) { p.box(o.off ? 'plastic' : 'emissive', 0, .006, z0 + s * .0205, w, h, .002, { ...(o.off ? { color: us ? '#6e211c' : '#1f5c3b' } : glow), skip: s > 0 ? '-z' : '+z' }); p.sign(us ? EXIT : RUNNER, 0, .006 + h / 2, z0 + s * .0225, w + (us ? .006 : 0), h + (us ? .006 : 0), { ry: s > 0 ? 0 : PI }); } if (!o.wall) { p.box('plastic', 0, h + .012, 0, .05, .018, .03, { color: '#f3f3ef' }); p.box('plastic', 0, h + .028, 0, .2, .017, .07, { color: '#f3f3ef' }); } if (o.lamps) for (const s of [-1, 1]) { p.box('plastic', s * .22, .06, z0, .1, .06, .05, { color: '#f3f3ef' }); p.rodZ('emissive', s * .23, .09, z0 + .03, .024, .012, { color: '#fffbe8', seg: 10 }); }
  },
});
add('smoke-detector', {
  // bagged:true = dust cover still on (correct during construction, wrong at turnover)
  size: [.13, .062, .13], solids: null, cast: false,
  build(p, o) {
    if (o.bagged) { lathe(p, 'plastic', 0, 0, 0, [[0, 0], [.05, .001], [.06, .008], [.064, .055], [.068, .056], [.068, .06]], { color: '#f0701a', seg: 18 }); p.sign(art('dust', 900, (g, w, h) => { g.clearRect(0, 0, w, h); put(g, 'REMOVE BEFORE', w / 2, h * .36, h * .2, { fg: '#fff', max: w * .9 }); put(g, 'COMMISSIONING', w / 2, h * .62, h * .2, { fg: '#fff', max: w * .9 }); }), 0, -.0012, 0, .085, .05, { rx: H }); return; }
    const c = { color: '#f3f3ef' }; lathe(p, 'plastic', 0, 0, 0, [[0, 0], [.024, .001], [.036, .008], [.036, .012]], { ...c, seg: 14 }); p.cyl('plastic', 0, .011, 0, .034, .012, { color: '#23272a', seg: 14 }); for (let i = 0; i < 8; i++) p.at(0, .01, 0, i * PI / 4, () => p.box('plastic', .036, 0, 0, .012, .015, .004, { ...c, skip: '+y-y-x' })); lathe(p, 'plastic', 0, .021, 0, [[.03, .004], [.046, 0], [.052, .024], [.063, .026], [.064, .041]], { ...c, seg: 16 }); p.box('emissive', .043, .0185, .0, .006, .004, .004, { color: '#ff3a2c' });
  },
});
add('camera-dome', {
  size: [.15, .1, .15], solids: null, cast: false,
  build(p) { lathe(p, 'glassDark', 0, 0, 0, [[0, 0], [.024, .004], [.043, .018], [.053, .04], [.054, .052]], { seg: 16 }); lathe(p, 'plastic', 0, .048, 0, [[.053, .002], [.062, 0], [.072, .012], [.074, .05]], { color: '#f1f1ee', seg: 18 }); for (const a of [.6, 2.7, 4.8]) p.cyl('metal', Math.cos(a) * .066, .05, Math.sin(a) * .066, .003, .004, { seg: 5, color: '#8a9196' }); },
});
const cover = (p, w, h, o = {}) => { p.box(o.steel ? 'stainless' : 'plastic', 0, 0, .002, w, h, .004, { color: o.color }); p.box(o.steel ? 'stainless' : 'plastic', 0, .002, .0045, w - .005, h - .004, .003, { color: o.color, skip: '-z' }); };
add('receptacle', {
  // Hospital-grade duplex (green dot). red:true = emergency branch. gfci, live:false, missing:true (plate missing)
  size: [.07, .115, .02], solids: null, cast: false,
  build(p, o) {
    const col = o.red ? '#c2161d' : o.color || '#f1f0ea', dk = { color: '#17181a' }; const face = () => { for (const y of [.034, .081]) { p.box('plastic', 0, y - .014, .007, .034, .028, .005, { color: col, skip: '-z' }); for (const s of [-1, 1]) p.box('plastic', s * .0065, y, .0095, .0022, s < 0 ? .0085 : .007, .001, dk); p.box('plastic', 0, y - .0095, .0095, .005, .0055, .001, dk); } p.box('plastic', .0115, .0905, .0098, .004, .004, .001, { color: '#18a04a' }); };
    if (o.missing) { p.box('galv', 0, .003, .001, .056, .109, .002, { color: C.pit }); for (const s of [-1, 1]) { p.box('galv', s * .0275, .003, .003, .0025, .109, .005, GALV); p.box('galv', 0, s < 0 ? .003 : .1095, .003, .056, .0025, .005, GALV); for (const y of [.036, .077]) p.box('metal', s * .0185, y, .004, .004, .008, .006, { color: s < 0 ? '#c9ced1' : C.brass }); } p.box('plastic', 0, .021, .003, .033, .073, .006, { color: '#26282a' }); p.box('metal', 0, .0045, .0068, .013, .106, .0012, { color: '#c4a24a' }); face(); p.tube('plastic', [[.018, .036, .005], [.0235, .03, .008], [.022, .012, .004]], .0016, { color: '#c0141c', bend: .004, seg: 4 }); return; }
    cover(p, .07, .115, { steel: true });
    face(); p.rodZ('metal', 0, .0575, .0065, .0033, .002, { seg: 6, color: '#8a9196' });
    if (o.gfci) { p.box('plastic', 0, .053, .008, .02, .004, .004, { color: '#c2161d' }); p.box('plastic', 0, .058, .008, .02, .004, .004, dk); } if (o.label !== false) p.sign(plate(o.circuit || (o.red ? 'CR-4B 12' : 'LP-4B 7'), { bg: '#fff', fg: '#111', px: 1500 }), 0, .1085, .0065, .04, .008);
  },
});
add('wall-switch', {
  size: [.07, .115, .02], solids: null, cast: false,
  build(p, o) { const n = o.n || 1, w = .024 + n * .046; cover(p, w, .115, { steel: true }); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .046; p.box('plastic', x, .026, .0065, .033, .063, .004, { color: '#e9e8e2', skip: '-z' }); p.box('plastic', x, .029, .009, .028, .057, .005, { color: '#f4f3ee', rx: i % 2 ? .07 : -.07, skip: '-z' }); for (const y of [.013, .102]) p.rodZ('metal', x, y, .0065, .0032, .002, { seg: 6, color: '#8a9196' }); if (o.sensor) p.ball('plastic', x, .075, .011, .009, { color: '#d6dadb', seg: 8 }); } },
});
add('thermostat', {
  size: [.085, .125, .03], solids: null, cast: false,
  build(p, o) { p.box('plastic', 0, 0, .012, .085, .125, .024, { color: '#f1f1ec' }); p.box('plastic', 0, .002, .025, .078, .121, .003, { color: '#f7f7f3', skip: '-z' }); p.sign(art('tstat', 1300, (g, w, h) => { fill(g, '#b9c9b4', 0, 0, w, h); put(g, '21.5', w * .44, h * .47, h * .62); put(g, 'C', w * .82, h * .32, h * .28); put(g, 'RH 42 %', w * .5, h * .87, h * .18, { w: 600 }); }), 0, .085, .0272, .06, .04); for (const s of [-1, 1]) p.rodZ('plastic', s * .016, .042, .028, .008, .004, { color: '#cfd4d2', seg: 10 }); p.sign(art('tarrow', 1300, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#333'; for (const [x, d] of [[.27, 1], [.73, -1]]) { g.beginPath(); g.moveTo(w * (x - .1), h * (.5 + d * .2)); g.lineTo(w * (x + .1), h * (.5 + d * .2)); g.lineTo(w * x, h * (.5 - d * .25)); g.fill(); } }), 0, .042, .0305, .06, .014); p.sign(plate(o.tag || 'RM 412', { bg: '#fff', fg: '#111', px: 1000 }), 0, .014, .0272, .035, .01); },
});

// ==== PREFABRICATED RACKS AND MATERIAL =====================================
const cap = (p, x, y, z, r, s, color) => { p.pipe('plastic', [x - s * .035, y, z], [x + s * .012, y, z], r * 1.08, { seg: 8, color }); latheX(p, 'plastic', x + s * .012, y, z, s > 0 ? [[r * 1.08, 0], [0, .002]] : [[0, -.002], [r * 1.08, 0]], { seg: 8, color }); };
add('mep-rack', {
  // Prefabricated corridor rack, 1.9 wide (Z) x 1.2 high. Two tiers: insulated duct, medical gas and sprinkler above; chilled and heating water, conduit and cable tray below.
  // Hung with rod, or dolly:true to show it on casters waiting for the lift.
  size: (o) => [o.len ?? 6, 1.2 + (o.dolly ? .32 : 0), 1.95], solids: (o) => (o.rod !== undefined ? [] : box3(o.len ?? 6, 1.2 + (o.dolly ? .32 : 0), 1.95)), mass: 1450, cast: true,
  build(p, o) {
    const len = o.len ?? 6, W = 1.9, HH = 1.16, mid = .56, reg = region(o), draw = () => {
      const xs = spots(len, 2.05); for (const x of xs) { for (const y of [0, mid, HH]) strut(p, x, y, 0, W, { along: 'z', up: y > 0 }); for (const s of [-1, 1]) { p.box('galv', x - .021, 0, s * (W / 2 - .03), .041, HH + .041, .041, { ...GALV, skip: '+y-y' }); for (const y of [.02, mid + .02, HH + .02]) p.box('galv', x + .005, y - .045, s * (W / 2 - .03), .012, .09, .09, { color: '#b2babe', skip: '+y-y' }); if (o.rod !== undefined) { p.pipe('galv', [x + .04, -.04, s * (W / 2 - .03)], [x + .04, 1.23 + o.rod, s * (W / 2 - .03)], .0075, { seg: 5, color: '#9ea5a9' }); for (const y of [-.018, HH + .043]) p.box('galv', x + .04, y, s * (W / 2 - .03), .034, .016, .034, GALV); p.box('galv', x + .04, 1.2 + o.rod - .025, s * (W / 2 - .03), .04, .025, .04, { color: '#8d9498' }); } } }
      const t2 = mid + .041; p.at(0, t2 + LAG, -.36, 0, () => ductShell(p, len, .84, .4, { wrap: true, lite: true, capped: true, ends: true })); p.sign(flowArrow('SA'), -len * .3, t2 + .25, -.36 + .42 + LAG + .006, .36, .12);
      const L = (key, y, z, R, x, dir) => pipeLabel(p, key, x, y, z, R, { tilt: .5, dir, region: reg }); const run = (mat, y, z, r, color, ends = '#e2483a') => { p.pipe(mat, [-len / 2, y, z], [len / 2, y, z], r, { seg: r > .05 ? 12 : 8, color }); for (const s of [-1, 1]) if (ends) cap(p, s * len / 2, y, z, r, s, ends); };
      [['o2', .24, .0143], ['air', .32, .0111], ['vac', .41, .0175]].forEach(([k, z, r], i) => { run('copper', t2 + .02 + r, z, r, undefined, '#2b6fc0'); for (const x of [-len * .22, len * .28]) L(k, t2 + .02 + r, z, r, x + i * .1, 1); for (const x of xs) p.box('plastic', x, t2 - .002, z, .03, .022, .034, { color: '#3b4a7a', skip: '-y' }); }); run('metal', t2 + .057, .72, .057, C.red); L('spr', t2 + .057, .72, .057, len * .12, 1); p.at(-len * .28, t2 + .057, .72, 0, () => coupling(p, 0, 0, 0, .057));
      [['chws', -.8, .05, 1], ['chwr', -.54, .05, -1], ['hws', -.31, .032, 1], ['hwr', -.12, .032, -1]].forEach(([k, z, r, d], i) => { const R = r + .036; p.pipe('plastic', [-len / 2 + .16, .043 + R, z], [len / 2 - .16, .043 + R, z], R, { seg: 12, caps: 1, color: C.jacket }); p.pipe('metal', [-len / 2, .043 + R, z], [len / 2, .043 + R, z], r, { seg: 10, color: IRON }); for (const s of [-1, 1]) cap(p, s * len / 2, .043 + R, z, r, s, i < 2 ? '#2b6fc0' : '#e2483a'); L(k, .043 + R, z, R, -len * .18 + i * .14, d); for (const x of xs) p.box('galv', x, .0415, z, .3, .004, R * 1.1, GALV); });
      for (let i = 0; i < 4; i++) p.pipe('galv', [-len / 2, .041 + .0175, .06 + i * .07], [len / 2, .041 + .0175, .06 + i * .07], i % 2 ? .0135 : .0175, { seg: 7, color: i === 3 ? '#c65046' : undefined }); p.at(0, .041, .62, 0, () => tray(p, len, .45, .22, { ground: false, splice: false }));
      p.sign({ head: 'PREFAB RACK  L4-CN-03', text: `Mass 1450 kg   Lift at 4 points   Pressure tested 2026-10-02   ${len} m`, headBg: '#1256a8', bg: '#fff', border: '#1256a8', px: 460 }, xs[0] + .3, HH - .12, W / 2 - .02, .42, .2, { back: true });
    };
    if (o.dolly) { p.at(0, .32, 0, 0, draw); for (const x of [-len * .36, len * .36]) { p.box('metal', x, .2, 0, .12, .12, 1.7, { color: C.yellow, skip: '-y+y' }); for (const s of [-1, 1]) { p.box('metal', x, .15, s * .7, .12, .05, .1, { color: C.char }); p.rodZ('rubber', x, .08, s * .7, .08, .05, { seg: 12 }); p.rodZ('metal', x, .08, s * .7, .035, .056, { seg: 6, color: '#c9cdd0' }); } } } else draw();
  },
});
const PIPE_KIND = { steel: ['pipeBlack', undefined, '#e2483a', '100 mm SCH 40 BLACK STEEL'], copper: ['copper', undefined, '#2b6fc0', '54 mm TYPE L COPPER'], medgas: ['copper', undefined, '#1d8a45', 'CLEANED FOR OXYGEN SERVICE  KEEP CAPPED'], sprinkler: ['metal', C.red, '#e8e2d2', '100 mm SCH 10 SPRINKLER'], cast: ['castIron', undefined, '#d8b23c', '100 mm CAST IRON DWV'], pvc: ['plastic', '#e9e8e2', '#2b6fc0', '100 mm PVC DWV'], conduit: ['galv', undefined, null, '27 mm EMT'] };
add('pipe-bundle', {
  // kind: steel copper medgas sprinkler cast pvc conduit. capped:false leaves the ends open (wrong for medical gas).
  size: (o) => { const r = o.r ?? .057; return [o.len ?? 6, .09 + r * 5.6, r * 8.4 + .1]; }, solids: (o) => { const r = o.r ?? .057; return box3(o.len ?? 6, .09 + r * 5.6, r * 8.2); }, mass: 460, cast: true,
  build(p, o) {
    const len = o.len ?? 6, r = o.r ?? .057, [mat, color, capc, text] = PIPE_KIND[o.kind] || PIPE_KIND.steel, y0 = .089, xs = [-len * .38, 0, len * .38]; for (const x of xs) p.box('lumber', x, 0, 0, .089, y0, r * 8 + .24); const rows = [[4, 0], [3, 1], [4, 2]]; const P = []; for (const [n, j] of rows) for (let i = 0; i < n; i++) P.push([y0 + r + j * r * 1.735, (i - (n - 1) / 2) * r * 2.004]); P.forEach(([y, z], i) => { const off = ((i * 37) % 7 - 3) * .012; p.pipe(mat, [-len / 2 + off, y, z], [len / 2 + off, y, z], r, { seg: 10, color }); for (const s of [-1, 1]) if (o.capped !== false && capc) cap(p, s * len / 2 + off, y, z, r, s, capc); else latheX(p, 'plastic', s * (len / 2 - .004) + off, y, z, s > 0 ? [[r * .94, 0], [0, .001]] : [[0, -.001], [r * .94, 0]], { seg: 8, color: C.pit }); });
    const top = y0 + r * 5.47, w = r * 4.03; for (const x of [-len * .3, len * .3]) { for (const s of [-1, 1]) { p.box('galv', x, y0 + r * .9, s * w, .032, r * 3.7, .002, { color: '#59616a' }); } p.box('galv', x, top + .001, 0, .032, .002, r * 6.1, { color: '#59616a' }); p.box('galv', x, y0 - .002, 0, .032, .002, r * 6.4, { color: '#59616a' }); } p.sign({ head: 'NORTHFORK MECHANICAL', text: `${text}   ${P.length} x ${len} m   DELIVER TO LEVEL 4`, headBg: '#1256a8', bg: '#fff', border: '#111', px: 420 }, -len * .3 + .24, y0 + r * 2.7, w + .004, .3, .17);
  },
});

// ---- registration ---------------------------------------------------------
const FROM_CEILING = new Set(['smoke-detector', 'camera-dome', 'sprinkler-head', 'exit-sign', 'highbay']);
export const NAMES = Object.keys(DEFS);
export default {
  id: 'props-mep', names: NAMES,
  init(sim) {
    SIM = sim; sim.mep = { SERVICES, MEDGAS, service, pipeLabel, names: NAMES };
    for (const [name, d] of Object.entries(DEFS)) {
      const size = (o) => (typeof d.size === 'function' ? d.size(o) : d.size), raw = (o) => (d.solids === null ? [] : typeof d.solids === 'function' ? d.solids(o) : d.solids || box3(...size(o)));
      sim.props.define(name, {
        ...d, size,
        solids: d.solids === null ? null : (o) => { const s = raw(o); if (!o.pad) return s; const z = size(o); return [[0, 0, 0, z[0] + .3, o.pad, z[2] + .3], ...s.map((q) => [q[0], q[1] + o.pad, ...q.slice(2)])]; },
        // hung items have no static collider, but still need a body when they are craned, carried or dropped
        ...(d.solids === null ? { com: .1, colliders: (o) => { const z = size(o); return [{ box: [z[0] / 2, z[1] / 2, z[2] / 2], at: [0, z[1] / 2 - .1, d.wall ? z[2] / 2 : 0] }]; } } : {}),
        build(k, o) {
          const p = new Pen(k, o, d.cast ?? true), dy = (o.pad || 0) - (o.ceiling && FROM_CEILING.has(name) ? size(o)[1] : 0);
          if (o.pad) { const z = size(o); p.box('concrete', 0, 0, 0, z[0] + .3, o.pad, z[2] + .3); }
          dy ? p.at(0, dy, 0, 0, () => d.build(p, o)) : d.build(p, o);
        },
      });
    }
  },
};
