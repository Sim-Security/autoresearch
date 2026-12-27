// The cross-section drawing: a live 2D cut through the corridor, looking east. North is left, south is right.
// Cut items are drawn solid in trade colour with an ink outline, insulation as a lighter ring, work beyond the cut in pale lines.
import { SYSTEMS, FLOOR, SOFFIT } from './bim_l4_model.js';
import { solids, points, bounds, isConnected, noiseKind, accessZones } from './bim_clash.js';
const INK = '#15181a', RED = '#d92b1c', HL = '#ffe100';
export const FONT = '600 13px Barlow, system-ui, sans-serif';
const mix = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(v + (255 - v) * k); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
let hatch = null, speck = null;
function patterns(c) {
  if (hatch) return; const h = document.createElement('canvas'); h.width = h.height = 10; let g = h.getContext('2d'); g.strokeStyle = RED; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-2, 12); g.lineTo(12, -2); g.moveTo(-7, 7); g.lineTo(7, -7); g.moveTo(3, 17); g.lineTo(17, 3); g.stroke(); hatch = c.createPattern(h, 'repeat');
  const s = document.createElement('canvas'); s.width = s.height = 46; g = s.getContext('2d'); g.fillStyle = '#c9cccb'; g.fillRect(0, 0, 46, 46); g.fillStyle = '#7c8284'; let a = 7; for (let i = 0; i < 34; i++) { a = (a * 73 + 41) % 997; const x = a % 46, y = (a * 7) % 46; g.fillRect(x, y, 1.4, 1.4); if (i % 6 === 0) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y + 2); g.lineTo(x + 2, y + 5); g.closePath(); g.strokeStyle = '#7c8284'; g.lineWidth = .8; g.stroke(); } } speck = c.createPattern(s, 'repeat');
}
// Shapes of one element at the cut x = X. Coordinates in model metres (z right, y up).
function shapes(model, edits, el, X, beyond) {
  const out = [], push = (s) => out.push({ el, ...s });
  const sol = solids(model, edits, el), bare = el.ins ? solids(model, edits, el, true) : null;
  sol.forEach((s, i) => {
    const b = bounds(s), cut = b[0] <= X && b[3] >= X; if (!cut && !(b[0] > X && b[0] < X + beyond)) return; const depth = Math.max(0, b[0] - X);
    if (s.t === 'c') {
      const d = [s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]], L = Math.hypot(...d) || 1, along = Math.abs(d[0]) / L > .5;
      if (along) { const t = Math.max(0, Math.min(1, (X - s.a[0]) / d[0])); push({ t: 'o', cut, depth, z: s.a[2] + d[2] * t, y: s.a[1] + d[1] * t, r: s.r, ri: bare ? bare[i].r : null }); }
      else push({ t: 'l', cut, depth, a: [s.a[2], s.a[1]], b: [s.b[2], s.b[1]], r: s.r, ri: bare ? bare[i].r : null });
    } else {
      const along = Math.abs(s.u[2][0]) > .5 && !el.box; let z = s.c[2], y = s.c[1]; if (along) { const t = (X - s.c[0]) / s.u[2][0]; z += s.u[2][2] * t; y += s.u[2][1] * t; push({ t: 'r', cut, depth, z0: z - s.h[0], z1: z + s.h[0], y0: y - s.h[1], y1: y + s.h[1], ins: el.ins || 0, along }); }
      else if (el.box) push({ t: 'r', cut, depth, z0: b[2], z1: b[5], y0: b[1], y1: b[4], ins: 0 });
      else { const A = s.u[2], h = s.h; const e = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [s.c[2] + A[2] * h[2] * p + s.u[1][2] * h[1] * q, s.c[1] + A[1] * h[2] * p + s.u[1][1] * h[1] * q]); push({ t: 'p', cut, depth, pts: e }); }
    }
  });
  return out;
}
// opts: {model, edits, X, beyond, visible(el), selected, zones, scan, W, H, T:{cz,cy,s}, labels, dims:[{p,q,text,bad}], ghostBelowCeiling}
export function drawSection(g, o) {
  patterns(g); const { model, edits, X, W, H, T } = o; const px = (z) => W / 2 + (z - T.cz) * T.s, py = (y) => H / 2 + (T.oy || 0) - (y - T.cy) * T.s; const hits = [];
  g.save(); g.fillStyle = '#fbfbf9'; g.fillRect(0, 0, W, H); g.lineJoin = 'round';
  const all = []; for (const el of model.ELEMENTS) if (o.visible(el)) all.push(...shapes(model, edits, el, X, el.sys === 'structure' && el.kind !== 'slab' ? .6 : o.beyond ?? 2.2));
  const order = (s) => (s.cut ? 0 : 100 + s.depth) + (s.el.sys === 'structure' ? 6 : s.el.sys === 'framing' ? 7 : s.el.sys === 'ceiling' ? 5 : s.t === 'l' ? 3 : 0) - (s.el.id === o.selected ? 5 : 0); all.sort((a, b) => order(b) - order(a));
  const path = (s, inset = 0) => { g.beginPath(); if (s.t === 'o') g.arc(px(s.z), py(s.y), Math.max(1.5, (s.r - inset) * T.s), 0, 7); else if (s.t === 'r') g.rect(px(s.z0 + inset), py(s.y1 - inset), (s.z1 - s.z0 - inset * 2) * T.s, (s.y1 - s.y0 - inset * 2) * T.s); else if (s.t === 'p') { s.pts.forEach((p, i) => (i ? g.lineTo(px(p[0]), py(p[1])) : g.moveTo(px(p[0]), py(p[1])))); g.closePath(); } else { const x0 = px(s.a[0]), y0 = py(s.a[1]), x1 = px(s.b[0]), y1 = py(s.b[1]), L = Math.hypot(x1 - x0, y1 - y0) || 1, w = Math.max(1.2, (s.r - inset) * T.s), nx = -(y1 - y0) / L * w, ny = (x1 - x0) / L * w; g.moveTo(x0 + nx, y0 + ny); g.lineTo(x1 + nx, y1 + ny); g.lineTo(x1 - nx, y1 - ny); g.lineTo(x0 - nx, y0 - ny); g.closePath(); } };
  for (const s of all) {
    const el = s.el, col = SYSTEMS[el.sys].color, sel = el.id === o.selected; path(s);
    if (el.sys === 'structure') { g.fillStyle = s.cut ? speck : '#e6e8e7'; g.fill(); g.lineWidth = s.cut ? 2 : 1; g.strokeStyle = s.cut ? INK : '#a9afb1'; g.stroke(); }
    else if (el.sys === 'framing') { g.fillStyle = s.cut ? '#efe7d2' : '#f6f2e6'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = s.cut ? '#6d6243' : '#cfc7ae'; g.stroke(); if (s.cut && s.t === 'r') { path(s, .016); g.lineWidth = .8; g.stroke(); } }
    else if (el.kind === 'ceiling') { g.fillStyle = '#dfe3e1'; g.fill(); g.lineWidth = 1; g.strokeStyle = '#5c6468'; g.stroke(); }
    else if (!s.cut) { g.fillStyle = mix(col, .86); g.fill(); g.lineWidth = 1; g.strokeStyle = mix(col, .45); g.stroke(); }
    else {
      const ins = el.ins || 0; if (ins && s.t !== 'p') { g.fillStyle = mix(col, .66); g.fill(); g.setLineDash([3, 2]); g.lineWidth = 1.2; g.strokeStyle = INK; g.stroke(); g.setLineDash([]); path(s, ins); }
      if (el.kind === 'tray' && s.t === 'r') { g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = col; g.beginPath(); g.moveTo(px(s.z0) + 1.5, py(s.y1)); g.lineTo(px(s.z0) + 1.5, py(s.y0) - 1.5); g.lineTo(px(s.z1) - 1.5, py(s.y0) - 1.5); g.lineTo(px(s.z1) - 1.5, py(s.y1)); g.stroke(); g.fillStyle = INK; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(px(s.z0 + .05 + i * .07), py(s.y0 + .03), Math.max(1.6, .014 * T.s), 0, 7); g.fill(); } }
      else if (el.kind === 'conduit' && s.t === 'r') { for (let i = 0; i < el.n; i++) { g.beginPath(); g.arc(px(s.z0 + el.h / 2 + i * (el.w - el.h) / (el.n - 1)), py((s.y0 + s.y1) / 2), Math.max(2, (el.h / 2 - .002) * T.s), 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 1; g.strokeStyle = INK; g.stroke(); } }
      else { g.fillStyle = el.kind === 'light' ? '#fff3b8' : col; g.fill(); g.lineWidth = 1.4; g.strokeStyle = INK; g.stroke(); if (el.kind === 'light') { g.beginPath(); g.moveTo(px(s.z0), py(s.y0)); g.lineTo(px(s.z1), py(s.y1)); g.moveTo(px(s.z1), py(s.y0)); g.lineTo(px(s.z0), py(s.y1)); g.lineWidth = .8; g.stroke(); } if (el.kind === 'duct' && s.along) { g.beginPath(); g.moveTo(px(s.z0 + ins), py(s.y0 + ins)); g.lineTo(px(s.z1 - ins), py(s.y1 - ins)); g.lineWidth = .8; g.strokeStyle = '#fff9'; g.stroke(); } }
    }
    if (sel) { path(s, -.012); g.lineWidth = 7; g.strokeStyle = HL; g.stroke(); path(s, -.004); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); }
    if (el.head && s.cut && s.t === 'l') { const e = s.b; if (Math.abs(e[1] - (FLOOR + 2.762)) < .01) { g.fillStyle = col; g.beginPath(); g.moveTo(px(e[0]) - 8, py(e[1]) + 3); g.lineTo(px(e[0]) + 8, py(e[1]) + 3); g.lineTo(px(e[0]), py(e[1]) - 7); g.closePath(); g.fill(); } }
    if (!['structure', 'framing', 'ceiling'].includes(el.sys)) hits.push({ id: el.id, cut: s.cut, s, bb: s.t === 'o' ? [px(s.z - s.r), py(s.y + s.r), px(s.z + s.r), py(s.y - s.r)] : s.t === 'r' ? [px(s.z0), py(s.y1), px(s.z1), py(s.y0)] : (() => { const P = s.t === 'p' ? s.pts : [s.a, s.b], r = s.t === 'l' ? s.r : 0; const xs = P.map((p) => px(p[0])), ys = P.map((p) => py(p[1])); return [Math.min(...xs) - r * T.s, Math.min(...ys) - r * T.s, Math.max(...xs) + r * T.s, Math.max(...ys) + r * T.s]; })() });
  }
  // access zones
  if (o.zones) for (const el of model.ELEMENTS) if (el.access && o.visible(el)) for (const z of accessZones(model, edits, el)) { const b = bounds(z.solid); if (b[0] > X || b[3] < X) continue; g.fillStyle = '#ffe10055'; g.strokeStyle = '#a58f00'; g.lineWidth = 1.2; g.setLineDash([6, 4]); const r = [px(b[2]), py(b[4]), (b[5] - b[2]) * T.s, (b[4] - b[1]) * T.s]; g.fillRect(...r); g.strokeRect(...r); g.setLineDash([]); }
  // overlaps between cut shapes, hatched in red pen
  const cut = all.filter((s) => s.cut && s.el.sys !== 'framing' && s.el.kind !== 'ceiling'); let bad = 0; const quick = (s) => s.t === 'o' ? [s.z - s.r, s.y - s.r, s.z + s.r, s.y + s.r] : s.t === 'r' ? [s.z0, s.y0, s.z1, s.y1] : (() => { const P = s.t === 'p' ? s.pts : [s.a, s.b], r = s.r || 0; return [Math.min(...P.map((p) => p[0])) - r, Math.min(...P.map((p) => p[1])) - r, Math.max(...P.map((p) => p[0])) + r, Math.max(...P.map((p) => p[1])) + r]; })();
  for (let i = 0; i < cut.length; i++) for (let j = i + 1; j < cut.length; j++) { const a = cut[i], b = cut[j]; if (a.el === b.el || (a.el.sys === 'structure' && b.el.sys === 'structure') || isConnected(a.el, b.el)) continue; const p = quick(a), q = quick(b), dx = Math.min(p[2], q[2]) - Math.max(p[0], q[0]), dy = Math.min(p[3], q[3]) - Math.max(p[1], q[1]); if (dx <= .004 || dy <= .004) continue; if (noiseKind(a.el, b.el, Math.min(dx, dy))) continue; bad++; g.save(); path(a); g.clip(); path(b); g.clip(); g.fillStyle = '#ffffffb0'; g.fillRect(0, 0, W, H); g.fillStyle = hatch; g.fillRect(0, 0, W, H); g.restore(); g.save(); path(a); g.clip(); path(b); g.lineWidth = 3; g.strokeStyle = RED; g.stroke(); g.restore(); g.save(); path(b); g.clip(); path(a); g.lineWidth = 3; g.strokeStyle = RED; g.stroke(); g.restore(); }
  // laser scan returns, as crosses
  if (o.scan) { g.lineWidth = 1.4; for (const p of o.scan) if (Math.abs(p[0] - X) < .22) { const d = Math.abs(p[3]); g.strokeStyle = d > .025 ? RED : d > .013 ? '#b87900' : '#1a8a4c'; const x = px(p[2]), y = py(p[1]); g.beginPath(); g.moveTo(x - 2.5, y - 2.5); g.lineTo(x + 2.5, y + 2.5); g.moveTo(x + 2.5, y - 2.5); g.lineTo(x - 2.5, y + 2.5); g.stroke(); } }
  // level lines and ruler
  g.font = FONT; g.textBaseline = 'middle'; const level = (mm, name, y = py(FLOOR + mm / 1000)) => { if (y < 14 || y > H - (o.inset?.b || 0) - 4) return; g.strokeStyle = '#1d57cf'; g.lineWidth = 1; g.setLineDash([10, 4, 2, 4]); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.setLineDash([]); tag(g, `${name} ${mm}`, 6, y, { color: '#1d57cf', align: 'left' }); };
  level(4200, 'Soffit'); level(2750, 'Ceiling'); if (py(FLOOR) < H) level(0, 'Floor');
  const dimLines = () => { for (const d of o.dims || []) { const x0 = px(d.p[2]), y0 = py(d.p[1]), x1 = px(d.q[2]), y1 = py(d.q[1]); if (Math.hypot(x1 - x0, y1 - y0) < 3 && !d.bad) continue; g.strokeStyle = d.bad ? RED : '#1d57cf'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); for (const [x, y] of [[x0, y0], [x1, y1]]) { g.beginPath(); g.moveTo(x - 4, y + 4); g.lineTo(x + 4, y - 4); g.stroke(); } tag(g, d.text, (x0 + x1) / 2 + 8, (y0 + y1) / 2, { color: d.bad ? RED : '#1d57cf', align: 'left' }); } };
  o.under?.(px, py);
  if (o.labels !== false) labels(g, hits, o, W, H, py);
  if (o.selected) selDims(g, all, o, quick, px, py); dimLines(); g.restore(); return { hits, bad, px, py };
}
// Clear distance from the selected item to whatever is nearest above, below, north and south of it at this cut.
function selDims(g, all, o, quick, px, py) {
  const mine = all.filter((s) => s.cut && s.el.id === o.selected); if (!mine.length) return; const me = mine.map(quick).reduce((a, b) => (Math.abs(b[2] - b[0]) * Math.abs(b[3] - b[1]) > Math.abs(a[2] - a[0]) * Math.abs(a[3] - a[1]) ? b : a)); const el = mine[0].el; const best = {};
  for (const s of all) { if (!s.cut || s.el === el || isConnected(s.el, el)) continue; const q = quick(s), oz = [Math.max(me[0], q[0]), Math.min(me[2], q[2])], oy = [Math.max(me[1], q[1]), Math.min(me[3], q[3])]; const put = (k, gap, line) => { if (gap > .0005 && gap < .9 && (!best[k] || gap < best[k].gap)) best[k] = { gap, line }; };
    if (oz[1] - oz[0] > .003) { const z = (oz[0] + oz[1]) / 2; put('up', q[1] - me[3], [z, me[3], z, q[1]]); put('down', me[1] - q[3], [z, me[1], z, q[3]]); } if (oy[1] - oy[0] > .003) { const y = (oy[0] + oy[1]) / 2; put('north', me[0] - q[2], [me[0], y, q[2], y]); put('south', q[0] - me[2], [me[2], y, q[0], y]); } }
  for (const k in best) { const { gap, line } = best[k], bad = gap < .0245, x0 = px(line[0]), y0 = py(line[1]), x1 = px(line[2]), y1 = py(line[3]); g.strokeStyle = bad ? RED : '#1d57cf'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); for (const [x, y] of [[x0, y0], [x1, y1]]) { g.beginPath(); g.moveTo(x - 4, y + 4); g.lineTo(x + 4, y - 4); g.stroke(); } const v = k === 'up' || k === 'down'; tag(g, String(Math.round(gap * 1000)), (x0 + x1) / 2 + (v ? 6 : 0), (y0 + y1) / 2 - (v ? 0 : 14), { color: bad ? RED : '#1d57cf', align: v ? 'left' : 'center', font: '700 14px Barlow, sans-serif' }); }
}
export function tag(g, text, x, y, { color = INK, align = 'center', bg = '#fffffff0', font = FONT, pad = 4 } = {}) { g.font = font; const w = g.measureText(text).width + pad * 2; let x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2; g.fillStyle = bg; g.fillRect(x0, y - 9, w, 18); g.fillStyle = color; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, x0 + pad, y + .5); return [x0, y - 9, x0 + w, y + 9]; }
// Leader-line labels: big shapes carry their name inside, small ones are tagged in rows above the slab line or below the ceiling.
function labels(g, hits, o, W, H, py) {
  const seen = new Set(), list = []; for (const h of hits.slice().reverse()) { if (!h.cut || seen.has(h.id)) continue; seen.add(h.id); if (h.bb[2] < 4 || h.bb[0] > W - 4 || h.bb[3] < 4 || h.bb[1] > H - 4) continue; list.push(h); }
  // Three label bands: in the slab for high work, under the pipe layer for mid work, below the ceiling for low work
  g.font = FONT; list.sort((a, b) => a.bb[0] - b.bb[0]); const lo = (o.inset?.l || 0) + 11, hi = H - (o.inset?.b || 0) - 11, mid = (y) => y > py(FLOOR + 3.7) && y < py(FLOOR + 2.95), rows = { top: [], mid: [], low: [] };
  const small = (h) => h.bb[2] - h.bb[0] <= g.measureText(h.id).width + 18 || h.bb[3] - h.bb[1] <= 22, cyOf = (h) => (h.bb[1] + h.bb[3]) / 2; const base = { top: Math.max(lo, py(SOFFIT) - 16), mid: Math.max(0, ...list.filter((h) => small(h) && mid(cyOf(h)) && h.s.t !== 'l').map((h) => h.bb[3])) + 18, low: Math.min(hi, py(FLOOR + 2.75) + 24) };
  for (const h of list) {
    const text = h.id, w = g.measureText(text).width + 8, cx = Math.max(4, Math.min(W - 4, (h.bb[0] + h.bb[2]) / 2)), cy = cyOf(h), sel = h.id === o.selected;
    if (!small(h)) { tag(g, text, cx, cy, { bg: sel ? HL : '#fffffff0' }); continue; }
    const band = cy <= py(FLOOR + 3.7) ? 'top' : mid(cy) ? 'mid' : 'low', R = rows[band], up = band === 'top', dir = up ? -1 : 1; const x0 = Math.max(4, Math.min(W - w - 4, cx - w / 2)); let r = 0; while (R[r] !== undefined && R[r] > x0 - 4) r++; const y = base[band] + dir * r * 20; if (y > hi + 1 || y < lo - 1 || (band === 'mid' && y > py(FLOOR + 2.75) - 10 && py(FLOOR + 2.75) < hi)) continue;
    R[r] = x0 + w; g.strokeStyle = sel ? INK : '#5c6468'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, up ? h.bb[1] : h.bb[3]); g.lineTo(cx, y - dir * 9); g.stroke(); tag(g, text, x0 + w / 2, y, { bg: sel ? HL : '#fffffff0', color: INK });
  }
}
