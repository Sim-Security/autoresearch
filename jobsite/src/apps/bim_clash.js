// Clash engine: turns model elements + edits into solids, then runs real geometric tests. Pure JS, no three.js, no DOM.
// Solids are oriented boxes {t:'b', c, u:[3 axes], h:[3 half sizes]} and capsules {t:'c', a, b, r}. Units are metres.
import { FLOOR, CEILING, SYSTEMS } from './bim_l4_model.js';
const AX = { x: 0, y: 1, z: 2 }, D = ['dx', 'dy', 'dz'];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v; const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

// ---- edits -> geometry ------------------------------------------------------
// edits: { id: {dx,dy,dz (metres from the signed-off position), hand, jogs:[{x0,x1,dy,dz}]} }
export function preEdits(model) { const e = {}; for (const el of model.ELEMENTS) if (el.pre) e[el.id] = { ...el.pre }; return e; }
export function offset(model, edits, id, axis, depth = 0) {
  const el = model.byId.get(id); if (!el || depth > 6) return 0; const own = edits[id]?.[D[axis]] || 0; const c = 'xyz'[axis];
  if (el.tie) { const keys = el.path ? el.path.map((_, i) => i) : [0]; const free = keys.filter((i) => !(el.pin?.[i] || '').includes(c)); if (free.length && free.every((i) => (el.tie.pts[i] || '').includes(c))) return offset(model, edits, el.tie.to, axis, depth + 1); }
  return own;
}
// Can the player move this element along this axis at all?
export function canMove(el, axis) { const c = 'xyz'[axis]; if (el.fix) return false; if (axis !== 1 && el.lat !== c && !(el.kind === 'cabinet')) return false; const n = el.path ? el.path.length : 1; for (let i = 0; i < n; i++) if (!(el.pin?.[i] || '').includes(c) && !(el.tie?.pts[i] || '').includes(c)) return true; return false; }
export function points(model, edits, el) {
  const own = edits[el.id] || {};
  let pts = el.path.map((p, i) => p.map((v, a) => { const c = 'xyz'[a]; let o = 0; if ((el.pin?.[i] || '').includes(c)) o = 0; else if ((el.tie?.pts[i] || '').includes(c)) o = offset(model, edits, el.tie.to, a); else o = own[D[a]] || 0; if (a === 0 && el.also?.[i]) o += offset(model, edits, el.also[i], 0); return v + o; }));
  if (own.jogs?.length) pts = applyJogs(pts, own.jogs, el);
  return pts;
}
// A jog is a local offset between x0 and x1 on a run along the corridor: up/down/sideways and back, with 45 degree legs.
function applyJogs(pts, jogs, el) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i]; const along = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]) && Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
    if (along) { const s = Math.sign(b[0] - a[0]); const at = (x) => { const t = (x - a[0]) / (b[0] - a[0]); return add(a, sub(b, a), t); }; const lo = Math.min(a[0], b[0]) + .3, hi = Math.max(a[0], b[0]) - .3;
      for (const j of jogs.slice().sort((p, q) => s * (p.x0 - q.x0))) { const run = Math.max(Math.abs(j.dy || 0), Math.abs(j.dz || 0)); const x0 = clamp(j.x0, lo + run, hi - run), x1 = clamp(j.x1, lo + run, hi - run); if (x1 - x0 < .1) continue; const o = [0, j.dy || 0, j.dz || 0]; const [f, g] = s > 0 ? [x0, x1] : [x1, x0]; out.push(at(f - s * run), add(at(f), o), add(at(g), o), at(g + s * run)); } }
    out.push(b);
  }
  return out;
}
export function boxOf(model, edits, el) { const b = el.box.slice(); for (let a = 0; a < 3; a++) { const c = 'xyz'[a]; b[a] += (el.tie?.pts[0] || '').includes(c) ? offset(model, edits, el.tie.to, a) : (edits[el.id]?.[D[a]] || 0); } return b; }
const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const aabbBox = (x0, y0, z0, x1, y1, z1) => ({ t: 'b', c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], u: I3, h: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2] });
function barSolid(a, b, w, h, e0, e1) { const d = sub(b, a), L = len(d), z = norm(d); const up = Math.abs(z[1]) > .98 ? [0, 0, 1] : [0, 1, 0]; const x = norm(cross(up, z)), y = cross(z, x); const A = add(a, z, -e0), B = add(b, z, e1); return { t: 'b', c: mid(A, B), u: [x, y, z], h: [w / 2, h / 2, (L + e0 + e1) / 2] }; }
// solids(el): insulated body. bare=true drops the insulation.
export function solids(model, edits, el, bare) {
  if (el.box) { const b = boxOf(model, edits, el); return [{ t: 'b', c: [b[0], b[1], b[2]], u: I3, h: [b[3] / 2, b[4] / 2, b[5] / 2] }]; }
  const p = points(model, edits, el), ins = bare ? 0 : el.ins || 0, out = [];
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i]; if (len(sub(b, a)) < 1e-4) continue;
    if (el.d) out.push({ t: 'c', a, b, r: el.d / 2 + ins });
    else { const turn = (u, v, w) => { if (!u || !w) return 0; const p1 = norm([v[0] - u[0], 0, v[2] - u[2]]), p2 = norm([w[0] - v[0], 0, w[2] - v[2]]); return Math.abs(dot(p1, p2)) < .9 && (v[0] - u[0] || v[2] - u[2]) && (w[0] - v[0] || w[2] - v[2]) ? el.w / 2 + ins : 0; }; out.push(barSolid(a, b, el.w + ins * 2, el.h + ins * 2, turn(p[i - 2], a, b), turn(a, b, p[i + 1]))); }
  }
  return out;
}
// Space that must stay empty: VAV controls side, above the tray, under valve handles, in front of and above panels.
export function accessZones(model, edits, el) {
  if (!el.access) return []; const cap = CEILING + .04;
  if (el.kind === 'vav') { const b = boxOf(model, edits, el), hand = edits[el.id]?.hand || el.hand, s = hand === 'E' ? 1 : -1, x0 = b[0] + s * b[3] / 2, x1 = x0 + s * el.access; return [{ name: '900 mm service space at the VAV controls', solid: aabbBox(Math.min(x0, x1), cap, b[2] - .4, Math.max(x0, x1), b[1] + b[4] / 2, b[2] + .4) }]; }
  if (el.access === 'above') { const p = points(model, edits, el); const out = []; for (let i = 1; i < p.length; i++) { const a = add(p[i - 1], [0, el.h / 2 + .15, 0]), b = add(p[i], [0, el.h / 2 + .15, 0]); out.push({ name: '300 mm above the tray for pulling cable', solid: barSolid(a, b, el.w, .3, 0, 0) }); } return out; }
  if (el.access === 'below') { const b = boxOf(model, edits, el); return [{ name: 'reach to the valve handle from the ceiling', solid: aabbBox(b[0] - .25, cap, b[2] - b[5] / 2, b[0] + .25, b[1] - b[4] / 2, b[2] + b[5] / 2) }]; }
  if (el.access === 'panel') { const b = boxOf(model, edits, el), w = Math.max(.75, b[3]) / 2, front = b[2] - b[5] / 2, top = b[1] + b[4] / 2; return [{ name: '1 m working space in front of the panel', solid: aabbBox(b[0] - w, FLOOR, front - 1, b[0] + w, FLOOR + 2.1, front) }, { name: 'dedicated electrical space above the panel', solid: aabbBox(b[0] - b[3] / 2, top, front, b[0] + b[3] / 2, top + 1.8, b[2] + b[5] / 2) }]; }
  return [];
}
export function bounds(s) { if (s.t === 'c') return [0, 1, 2].map((i) => Math.min(s.a[i], s.b[i]) - s.r).concat([0, 1, 2].map((i) => Math.max(s.a[i], s.b[i]) + s.r)); const e = [0, 1, 2].map((i) => Math.abs(s.u[0][i]) * s.h[0] + Math.abs(s.u[1][i]) * s.h[1] + Math.abs(s.u[2][i]) * s.h[2]); return [s.c[0] - e[0], s.c[1] - e[1], s.c[2] - e[2], s.c[0] + e[0], s.c[1] + e[1], s.c[2] + e[2]]; }

// ---- signed separation between two solids: > 0 = clear gap, < 0 = penetration depth ----------
function segSeg(p1, q1, p2, q2) { const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), den = a * e - b * b; let s = den > 1e-12 ? clamp((b * f - c * e) / den, 0, 1) : .5; let t = (b * s + f) / e; if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); } return [add(p1, d1, s), add(p2, d2, t)]; }
const toLocal = (b, p) => { const d = sub(p, b.c); return [dot(d, b.u[0]), dot(d, b.u[1]), dot(d, b.u[2])]; }, toWorld = (b, l) => add(add(add(b.c, b.u[0], l[0]), b.u[1], l[1]), b.u[2], l[2]);
const nearestInBox = (b, p) => { const l = toLocal(b, p); return toWorld(b, [clamp(l[0], -b.h[0], b.h[0]), clamp(l[1], -b.h[1], b.h[1]), clamp(l[2], -b.h[2], b.h[2])]); };
function capBox(c, b) {
  const f = (t) => { const p = add(c.a, sub(c.b, c.a), t); return len(sub(p, nearestInBox(b, p))); }; let lo = 0, hi = 1; for (let i = 0; i < 44; i++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (f(m1) <= f(m2)) hi = m2; else lo = m1; } const t = (lo + hi) / 2, p = add(c.a, sub(c.b, c.a), t), q = nearestInBox(b, p), g = len(sub(p, q));
  if (g > 1e-6) return { s: g - c.r, p, q };
  // axis is inside the box: clip it, then the cheapest way out through any face
  const A = toLocal(b, c.a), B = toLocal(b, c.b); let t0 = 0, t1 = 1; for (let i = 0; i < 3; i++) { const d = B[i] - A[i]; if (Math.abs(d) < 1e-9) continue; let u = (-b.h[i] - A[i]) / d, v = (b.h[i] - A[i]) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); } let out = 1e9; for (let i = 0; i < 3; i++) out = Math.min(out, b.h[i] - Math.min(A[i], B[i]), b.h[i] + Math.max(A[i], B[i])); const m = add(c.a, sub(c.b, c.a), (t0 + t1) / 2); return { s: -(c.r + out), p: m, q: m, span: [add(c.a, sub(c.b, c.a), t0), add(c.a, sub(c.b, c.a), t1)] };
}
function boxBox(a, b) {
  const d = sub(b.c, a.c); let best = 1e9, sep = -1e9; const axes = [...a.u, ...b.u]; for (const i of a.u) for (const j of b.u) { const c = cross(i, j); if (len(c) > .02) axes.push(norm(c)); }
  for (const n of axes) { let r = 0; for (let i = 0; i < 3; i++) r += Math.abs(dot(a.u[i], n)) * a.h[i] + Math.abs(dot(b.u[i], n)) * b.h[i]; const g = Math.abs(dot(d, n)) - r; if (g > sep) sep = g; if (-g < best) best = -g; }
  if (sep <= 0) { const A = bounds(a), B = bounds(b); const lo = [0, 1, 2].map((i) => Math.max(A[i], B[i])), hi = [0, 1, 2].map((i) => Math.min(A[i + 3], B[i + 3])); const m = mid(lo, hi); return { s: -best, p: m, q: m, box: [...lo, ...hi] }; }
  let p = nearestInBox(a, b.c), q = nearestInBox(b, p); for (let i = 0; i < 40; i++) { p = nearestInBox(a, q); q = nearestInBox(b, p); } return { s: len(sub(p, q)), p, q };
}
export function separation(a, b) {
  if (a.t === 'c' && b.t === 'c') { const [p, q] = segSeg(a.a, a.b, b.a, b.b); return { s: len(sub(p, q)) - a.r - b.r, p, q }; }
  if (a.t === 'c') return capBox(a, b); if (b.t === 'c') { const r = capBox(b, a); return { ...r, p: r.q, q: r.p }; } return boxBox(a, b);
}
export function between(model, edits, idA, idB, bare) { let best = { s: 1e9 }; for (const a of solids(model, edits, model.byId.get(idA), bare)) for (const b of solids(model, edits, model.byId.get(idB), bare)) { const r = separation(a, b); if (r.s < best.s) best = r; } return best; }

// ---- rule sets --------------------------------------------------------------
export const RULES = {
  tolerance: { name: 'Tolerance 10 mm', note: 'Overlaps smaller than 10 mm are drafting noise. Installers cannot hang to that accuracy.' },
  hosted: { name: 'Skip fixtures and heads hosted in the ceiling', note: 'Lights, diffusers and heads belong in the ceiling plane.' },
  openings: { name: 'Skip services through stud walls', note: 'Framed openings are tracked on the opening list, not in the clash report.' },
  duplicates: { name: 'Skip reference copies', note: 'The duct model still carries an old copy of the sprinkler main.' },
  wrapped: { name: 'Skip walls against concrete', note: 'Stud walls stop at the columns on site. The model draws them through.' },
};
export const ALL_RULES = Object.fromEntries(Object.keys(RULES).map((k) => [k, true]));
const HOSTED = new Set(['light', 'diffuser', 'ceiling']); const gkey = (id) => id.replace(/^(SH|LT|SR|DF)-.*/, '$1').replace(/^FR-.*/, 'FR').replace(/^CG-.*/, 'CG');
export const isConnected = (a, b) => a.connects?.includes(b.id) || b.connects?.includes(a.id) || a.tie?.to === b.id || b.tie?.to === a.id || Object.values(a.also || {}).includes(b.id) || Object.values(b.also || {}).includes(a.id);
export function noiseKind(a, b, depth) {
  if (a.ref || b.ref) return 'duplicates'; const f = [a, b].find((e) => e.sys === 'framing'), o = f === a ? b : a;
  if (f) return o.sys === 'structure' ? 'wrapped' : o.sys === 'framing' || o.sys === 'ceiling' ? 'skip' : 'openings';
  const c = [a, b].find((e) => e.kind === 'ceiling'); if (c) { const x = c === a ? b : a; return HOSTED.has(x.kind) || x.head || x.id.startsWith('SR') ? 'hosted' : x.sys === 'structure' ? 'skip' : /^(DC|OXY|MA|VAC|TX)-/.test(x.id) ? 'openings' : null; }
  if (depth < .010) return 'tolerance'; return null;
}
const SERVICE = (e) => !['structure', 'framing', 'ceiling'].includes(e.sys);
// Runs the whole test. opts: {rules, types:['hard','clearance','access'], clearance: .025, tolerance: .01, only:Set?}
export function runClash(model, edits, opts = {}) {
  const rules = opts.rules || ALL_RULES, types = opts.types || ['hard'], need = opts.clearance ?? .025, els = [...model.ELEMENTS, ...(opts.extra || [])]; const G = els.map((e) => { const s = solids(model, edits, e).map((x) => ({ x, b: bounds(x) })); return s; }); const out = [], reach = types.includes('clearance') ? need : .0;
  const near = (p, q, m) => p[0] < q[3] + m && p[3] > q[0] - m && p[1] < q[4] + m && p[4] > q[1] - m && p[2] < q[5] + m && p[5] > q[2] - m;
  for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
    const a = els[i], b = els[j]; if (a.sys === 'structure' && b.sys === 'structure') continue; if (isConnected(a, b)) continue; let best = null, box = null;
    for (const p of G[i]) for (const q of G[j]) if (near(p.b, q.b, reach)) { const r = separation(p.x, q.x); if (r.s < 0) { const v = [0, 1, 2].map((k) => Math.max(p.b[k], q.b[k])).concat([0, 1, 2].map((k) => Math.min(p.b[k + 3], q.b[k + 3]))); box = v; } if (!best || r.s < best.s) best = { ...r, box }; }
    if (!best) continue;
    if (best.s < -.0005) { const noise = noiseKind(a, b, -best.s); if (noise === 'skip' || (noise && rules[noise])) continue; if (types.includes('hard') || !SERVICE(a) || !SERVICE(b)) out.push(rec('hard', a, b, best, { depth: -best.s, noise })); }
    else if (types.includes('clearance') && best.s < need - .0005 && SERVICE(a) && SERVICE(b) && !HOSTED.has(a.kind) && !HOSTED.has(b.kind) && !a.ref && !b.ref) out.push(rec('clearance', a, b, best, { gap: Math.max(0, best.s), need }));
  }
  if (types.includes('access')) for (const a of els) for (const z of accessZones(model, edits, a)) { const zb = bounds(z.solid); for (let j = 0; j < els.length; j++) { const b = els[j]; if (b === a || isConnected(a, b) || b.sys === 'ceiling' || b.kind === 'light' || b.kind === 'slab' || b.ref || (b.sys === 'framing' && a.kind !== 'vav')) continue; if (a.access === 'panel' && b.access === 'panel') continue; let best = null; for (const q of G[j]) if (near(zb, q.b, 0)) { const r = separation(z.solid, q.x); if (!best || r.s < best.s) best = { ...r, box: [0, 1, 2].map((k) => Math.max(zb[k], q.b[k])).concat([0, 1, 2].map((k) => Math.min(zb[k + 3], q.b[k + 3]))) }; } if (best && best.s < -.005) out.push(rec('access', a, b, best, { depth: -best.s, zone: z.name })); } }
  return out;
}
function rec(type, a, b, r, x) { return { id: `${type[0]}:${a.id}|${b.id}`, type, a: a.id, b: b.id, group: `${type[0]}:${gkey(a.id)}|${gkey(b.id)}`, at: mid(r.p, r.q), box: r.box, ...x }; }
// One group per root cause: eleven drops hit by one pipe are one problem, not eleven.
export function groupClashes(list, model) { const m = new Map(); for (const c of list) { const k = c.noise === 'openings' ? 'n:openings' : c.noise === 'hosted' ? 'n:hosted:' + ([c.a, c.b].some((i) => /^(LT|DF)/.test(i)) ? 'fixtures' : 'heads') : c.noise === 'wrapped' ? 'n:wrapped' : c.noise === 'duplicates' ? 'n:duplicates' : c.group; let g = m.get(k); if (!g) m.set(k, g = { key: k, type: c.type, noise: c.noise, items: [], els: new Set() }); g.items.push(c); g.els.add(c.a); g.els.add(c.b); } const out = [...m.values()]; for (const g of out) { g.worst = g.items.reduce((w, c) => ((c.depth ?? -c.gap) > (w.depth ?? -w.gap) ? c : w)); g.n = g.items.length; } return out; }
// Nearest neighbours of one element, for the live clearance readout while moving.
export function neighbours(model, edits, id, max = .6) { const el = model.byId.get(id), mine = solids(model, edits, el).map((x) => ({ x, b: bounds(x) })); const out = []; for (const o of model.ELEMENTS) { if (o === el || isConnected(el, o) || o.sys === 'framing' && !['duct', 'pipe', 'tray', 'conduit'].includes(el.kind)) continue; let best = null; for (const s of solids(model, edits, o)) { const b = bounds(s); for (const m of mine) { if (m.b[0] > b[3] + max || m.b[3] < b[0] - max || m.b[1] > b[4] + max || m.b[4] < b[1] - max || m.b[2] > b[5] + max || m.b[5] < b[2] - max) continue; const r = separation(m.x, s); if (!best || r.s < best.s) best = r; } } if (best && best.s < max) out.push({ id: o.id, el: o, s: best.s, p: best.p, q: best.q, noise: best.s < 0 ? noiseKind(el, o, -best.s) : null }); } return out.sort((a, b) => a.s - b.s); }
// ---- priority reasoning ------------------------------------------------------
// Mains go before branches of the same trade, so a tied-in branch ranks half a step lower.
export const rank = (el) => (el.fix || el.kind === 'light' ? 0 : SYSTEMS[el.sys].order + (el.tie ? .5 : 0));
// A sprinkler drop is fixed where it meets the ceiling plan; the armover above it is not.
const rankAt = (n) => (n.el.head ? (Math.abs((n.q || n.p)[2] - 11.55) < .06 || n.id.startsWith('SR') ? 0 : 3) : rank(n.el));
// Slides one element along one axis (10 mm steps, 1200 mm max). Blocked now: stops at the first spot 25 mm clear of everything that
// outranks it. Already clear: goes as far as it can before something that outranks it. Returns {off, mm, skipped} or null.
export function slideClear(model, edits, id, axis, sign, gap = .025) {
  const el = model.byId.get(id), k = D[axis], mine = rank(el), start = edits[id]?.[k] || 0, long = el.path && Math.abs(el.path[el.path.length - 1][0] - el.path[0][0]) > 5; const tail = model.ELEMENTS.filter((o) => o.tie?.to === id || Object.values(o.also || {}).includes(id));
  let skipped = new Set(); const ok = (off) => { skipped = new Set(); const e = { ...edits, [id]: { ...(edits[id] || {}), [k]: off } }; for (const n of neighbours(model, e, id, .06)) { if (n.noise === 'openings' || n.noise === 'hosted' || (n.el.sys === 'framing' && !long)) continue; if (rankAt(n) > mine) { if (n.s < gap) skipped.add(n.id); continue; } if (n.s < gap - .0005) return false; } for (const t of tail) for (const n of neighbours(model, e, t.id, .03)) if (n.el.sys === 'structure' && n.s < .01) return false; return true; };
  const at = (i) => Math.round((start + sign * i * .01) * 1000) / 1000; let i = 1; if (!ok(at(0))) { for (; i <= 120; i++) if (ok(at(i))) return { off: at(i), mm: i * 10, skipped: [...skipped] }; return null; }
  let last = 0; for (; i <= 120; i++) { if (!ok(at(i))) break; last = i; } if (!last) return null; ok(at(last)); return { off: at(last), mm: last * 10, skipped: [...skipped], far: true };
}
