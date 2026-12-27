// The chart: activity table and time axis drawn on ONE canvas, so the two halves can never drift apart while you scroll. Only the rows on screen are drawn.
// The view knows nothing about files, lessons or sheets. The app hands it a model and gets taps, link drags and bar moves back through `on`.
//   const v = createGantt(host, on, { still }); v.set({ rows, links, run, dataDate, ... }); v.goto(id); v.zoomTo('week'); v.clientOf(id, 'start'|'finish'|'mid')
// MODEL rows: [{ kind:'band', key, depth, name, count, open, s, f, tf, pct } | { kind:'act', id, a, r, base:{s,f}|null, depth, fresh }], all dates as day numbers.
import { dayNum, isoDate, dayOfWeek, formatDate, isMilestone, linkKey, HARD_CONSTRAINTS } from './cpm.js';

export const SCALES = [{ id: 'day', label: 'Days', px: 30 }, { id: 'week', label: 'Weeks', px: 8.5 }, { id: 'month', label: 'Months', px: 2.6 }, { id: 'quarter', label: 'Quarters', px: .7 }];
export const scaleOf = (px) => (px >= 17 ? 'day' : px >= 5 ? 'week' : px >= 1.5 ? 'month' : 'quarter');
export const INK = { ink: '#15181a', ink2: '#4b5157', ink3: '#7b8288', line: '#d3d6d6', hair: '#e6e9e9', paper: '#ffffff', sheet: '#f1f2f1', off: '#eef0f0', offDeep: '#dfe3e3', red: '#d92b1c', redDark: '#8f1509', hl: '#ffe100', hlSoft: '#fff7ad', green: '#1a8a4c', greenFill: '#b4dcc3', blue: '#1d57cf', base: '#9aa1a6' };
const MIN_PX = .16, MAX_PX = 46, MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], WD = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const F = { id: "600 13px Barlow, system-ui, sans-serif", name: "600 14px Barlow, system-ui, sans-serif", cell: "500 14px Barlow, system-ui, sans-serif", band: "700 17px 'Barlow Condensed', Barlow, system-ui, sans-serif", head: "600 13px Barlow, system-ui, sans-serif", tier: "700 14px 'Barlow Condensed', Barlow, system-ui, sans-serif", tag: "600 13px Barlow, system-ui, sans-serif" };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), HEAD = 46, TIER = 21;

export function createGantt(host, on, { still = () => false } = {}) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), grip = document.createElement('div');
  cv.className = 'sch-cv'; cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', 'Gantt chart. Use the arrow keys to move between activities and Enter to open one.');
  grip.className = 'sch-grip'; grip.setAttribute('role', 'separator'); grip.setAttribute('aria-label', 'Drag to resize the activity table'); grip.innerHTML = '<i></i>'; host.append(cv, grip);
  const m = { rows: [], links: [], cols: [], show: {}, lit: null, sel: null, byId: new Map(), rowH: 44, bandH: 34 };
  const v = { w: 0, h: 0, dpr: 1, split: 150, px: 2.6, left: 0, top: 0, colX: 0, total: 0, t0: 0, t1: 1, stacked: true };
  let raf = 0, tween = null, fling = null, morph = null, drag = null, dead = false, wrote = new Map();

  // ---------------------------------------------------------------- geometry
  const X = (d) => v.split + (d - v.left) * v.px, D = (x) => v.left + (x - v.split) / v.px, bodyH = () => v.h - HEAD, ganttW = () => v.w - v.split;
  const maxTop = () => Math.max(0, v.total - bodyH() + 70), frozenW = () => (v.stacked ? Math.min(v.split, 150) : Math.min(v.split, m.cols.filter((c) => c.frozen).reduce((t, c) => t + c.w, 0)));
  const colsW = () => m.cols.reduce((t, c) => t + (c.frozen ? 0 : c.w), 0), maxCol = () => Math.max(0, colsW() - (v.split - frozenW()));
  const rowAt = (y) => { const t = y - HEAD + v.top; if (y < HEAD || t < 0 || t >= v.total) return null; let a = 0, b = m.rows.length - 1; while (a < b) { const c = (a + b + 1) >> 1; if (m.rows[c].y <= t) a = c; else b = c - 1; } return m.rows[a] || null; };
  const pin = () => { v.top = clamp(v.top, 0, maxTop()); v.colX = clamp(v.colX, 0, maxCol()); const span = ganttW() / v.px, pad = Math.min(span * .5, 200); v.left = clamp(v.left, v.t0 - pad, Math.max(v.t0 - pad, v.t1 + pad - span)); };
  // Bar geometry in day numbers. While a recalculation settles, bars slide from where they were to where they are.
  const geo = (row) => { const r = row.r, o = { s: r.kind === 'finish-ms' ? r.ef : r.es, f: r.kind === 'start-ms' ? r.es : r.ef, m: r.resume ?? r.es }; const from = morph?.from.get(row.id); if (from) { const k = morph.k; o.s = from.s + (o.s - from.s) * k; o.f = from.f + (o.f - from.f) * k; o.m = from.m + (o.m - from.m) * k; } return o; };

  // ---------------------------------------------------------------- text
  const fit = (str, font, w) => { if (w < 8) return ''; const key = font + w + '|' + str; let t = wrote.get(key); if (t !== undefined) return t; if (wrote.size > 4000) wrote = new Map(); g.font = font; t = str; if (g.measureText(str).width > w) { let a = 0, b = str.length; while (a < b) { const c = (a + b + 1) >> 1; if (g.measureText(str.slice(0, c).trimEnd() + '…').width <= w) a = c; else b = c - 1; } t = a ? str.slice(0, a).trimEnd() + '…' : ''; } wrote.set(key, t); return t; };
  const plate = (t, x, y, sel, align = 'left') => { g.font = F.tag; const w = g.measureText(t).width; g.fillStyle = sel ? '#fff9c4' : '#fff'; g.fillRect(align === 'right' ? x - w - 2 : x - 2, y - 8, w + 4, 17); say(t, x, y + 1, F.tag, INK.ink2, 0, align); };
  const say = (str, x, y, font, color, w, align = 'left') => { const t = w ? fit(String(str), font, w) : String(str); g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(t, x, y); };
  const line = (x1, y1, x2, y2, color, w = 1, dash) => { g.strokeStyle = color; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); if (dash) g.setLineDash([]); };
  const box = (x, y, w, h, fill, stroke, lw = 1.5) => { if (fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.strokeRect(x + lw / 2, y + lw / 2, Math.max(0, w - lw), h - lw); } };
  const clip = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };

  // ---------------------------------------------------------------- painting
  function paint() {
    raf = 0; if (dead || !v.w || m.dataDate == null) return; const now = performance.now(); let again = false;
    if (tween) { const k = Math.min(1, (now - tween.t) / tween.ms), e = 1 - (1 - k) ** 3; for (const p in tween.to) v[p] = p === 'px' ? tween.from.px * (tween.to.px / tween.from.px) ** e : tween.from[p] + (tween.to[p] - tween.from[p]) * e; if (tween.keep) v.left = tween.keep.d - (tween.keep.x - v.split) / v.px; if (k >= 1) tween = null; else again = true; }
    if (fling) { const dt = Math.min(40, now - fling.t); fling.t = now; const a = v.left, b = v.top, c = v.colX; v.left -= fling.x * dt / v.px; v.top -= fling.y * dt; v.colX -= fling.c * dt; pin(); const k = Math.exp(-dt / 325); fling.x *= k; fling.y *= k; fling.c *= k; if (Math.hypot(fling.x, fling.y, fling.c) < .03 || (a === v.left && b === v.top && c === v.colX)) fling = null; else again = true; }
    if (morph) { morph.k = Math.min(1, (now - morph.t) / 420); morph.k = 1 - (1 - morph.k) ** 3; if (now - morph.t >= 420) morph = null; else again = true; }
    if (drag?.edge) { v.left += drag.edge[0] / v.px; v.top += drag.edge[1]; again = true; }
    pin(); g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); g.textBaseline = 'middle'; g.fillStyle = INK.paper; g.fillRect(0, 0, v.w, v.h);
    clip(v.split, HEAD, ganttW(), bodyH(), chart); clip(v.split, 0, ganttW(), HEAD, timescale); if (v.split > 4) clip(0, 0, v.split, v.h, table);
    line(v.split - .5, 0, v.split - .5, v.h, INK.ink, 1); line(0, HEAD - .5, v.w, HEAD - .5, INK.ink, 1); if (drag?.mode === 'link') rubber(); else if (drag?.mode === 'bar') lifted();
    on.scroll?.(v); if (again) draw();
  }
  const draw = () => { if (!raf && !dead) raf = requestAnimationFrame(paint); };
  const visible = () => { const out = []; let i = m.rows.indexOf(rowAt(HEAD + .5)); if (i < 0) i = 0; for (; i < m.rows.length && m.rows[i].y - v.top < bodyH(); i++) out.push(m.rows[i]); return out; };

  function ticks(unit, fn) {
    const lo = Math.floor(v.left), hi = Math.ceil(D(v.w)); let d;
    if (unit === 'day') { for (d = lo; d <= hi; d++) fn(d, d + 1); return; } if (unit === 'week') { for (d = lo - (dayOfWeek(lo) + 6) % 7; d <= hi; d += 7) fn(d, d + 7); return; }
    const [y, mo] = isoDate(lo).split('-').map(Number), n = unit === 'year' ? 12 : unit === 'quarter' ? 3 : 1; let k = y * 12 + Math.floor((mo - 1) / n) * n; const at = (q) => dayNum(`${Math.floor(q / 12)}-${String(q % 12 + 1).padStart(2, '0')}-01`); for (let a = at(k); a <= hi; k += n) { const b = at(k + n); fn(a, b, k % 12, Math.floor(k / 12)); a = b; }
  }
  const TIERS = { day: ['month', 'day'], week: ['month', 'week'], month: ['year', 'month'], quarter: ['year', 'quarter'] };
  function timescale() {
    const [big, small] = TIERS[scaleOf(v.px)]; g.fillStyle = INK.sheet; g.fillRect(v.split, 0, ganttW(), HEAD);
    if (small === 'day' && m.cal) ticks('day', (d) => { if (!m.cal.isWork(d)) { g.fillStyle = INK.offDeep; g.fillRect(X(d), TIER, v.px + .5, HEAD - TIER); } });
    ticks(big, (a, b, mo, y) => { const x = Math.max(X(a), v.split), e = X(b), w = e - x - 12; line(X(a) - .5, 0, X(a) - .5, HEAD, INK.ink3); say(big === 'year' ? y : w > 78 ? `${MON[mo]} ${y}` : MON[mo], x + 6, TIER / 2 + 1, F.tier, INK.ink, Math.max(9, w)); });
    line(v.split, TIER + .5, v.w, TIER + .5, INK.line); const cy = (TIER + HEAD) / 2;
    ticks(small, (a, b, mo) => { const x = X(a), w = (b - a) * v.px; line(x - .5, TIER, x - .5, HEAD, INK.line); if (w < 21 && small !== 'day') return; const n = Number(isoDate(a).slice(8)), t = small === 'day' ? (w > 33 ? WD[dayOfWeek(a)] + ' ' + n : n) : small === 'week' ? n : small === 'month' ? (w > 30 ? MON[mo] : MON[mo][0]) : 'Q' + (mo / 3 + 1); if (small === 'day' && w < 19) return; say(t, x + w / 2, cy, F.head, INK.ink2, 0, 'center'); });
    for (const [d, c] of [[m.must, INK.red], [m.dataDate, INK.blue]]) if (d) { const x = X(d); g.fillStyle = c; g.beginPath(); g.moveTo(x - 6, HEAD - 8); g.lineTo(x + 6, HEAD - 8); g.lineTo(x, HEAD); g.fill(); }
  }

  function chart() {
    const rows = visible(), y0 = HEAD - v.top, bottom = v.h, sc = scaleOf(v.px);
    if (m.show.nonwork !== false && m.cal && v.px >= 2) { g.fillStyle = INK.off; const lo = Math.floor(v.left), hi = Math.ceil(D(v.w)); for (let d = lo; d <= hi; d++) if (!m.cal.isWork(d)) { let e = d + 1; while (e <= hi && !m.cal.isWork(e)) e++; g.fillRect(X(d), HEAD, (e - d) * v.px, bodyH()); d = e; } }
    ticks(TIERS[sc][1] === 'day' ? 'week' : TIERS[sc][1], (a) => line(Math.round(X(a)) - .5, HEAD, Math.round(X(a)) - .5, bottom, INK.hair)); ticks(TIERS[sc][0], (a) => line(Math.round(X(a)) - .5, HEAD, Math.round(X(a)) - .5, bottom, INK.line));
    for (const r of rows) { const y = y0 + r.y; if (r.kind === 'band') { g.fillStyle = r.depth ? '#f3f4f4' : '#e2e5e6'; g.fillRect(v.split, y, ganttW(), r.h); } else if (r.id === m.sel) { g.fillStyle = INK.hlSoft; g.globalAlpha = .75; g.fillRect(v.split, y, ganttW(), r.h); g.globalAlpha = 1; const own = m.calOf?.(r.a); if (own && v.px >= 4 && m.show.nonwork !== false) { g.fillStyle = '#e3d98a'; const lo = Math.floor(v.left), hi = Math.ceil(D(v.w)); for (let d = lo; d <= hi; d++) if (!own.isWork(d)) g.fillRect(X(d), y + r.h - 5, v.px, 4); } } line(v.split, y + r.h - .5, v.w, y + r.h - .5, INK.hair); }
    if (m.must) line(X(m.must), HEAD, X(m.must), bottom, INK.red, 1.5, [7, 4]);
    if (m.show.links !== 'none') links(rows);
    for (const r of rows) { const dim = m.lit && r.kind === 'act' && !m.lit.has(r.id); if (dim) g.globalAlpha = .22; r.kind === 'band' ? summary(r, y0 + r.y) : bar(r, y0 + r.y); g.globalAlpha = 1; }
    line(X(m.dataDate), HEAD, X(m.dataDate), bottom, INK.blue, 2); if (m.today && m.today !== m.dataDate) line(X(m.today), HEAD, X(m.today), bottom, INK.ink, 1.5, [2, 3]);
    flags(); const sel = m.byId.get(m.sel); if (sel && on.canLink?.(sel.id) && !drag) handles(sel, y0 + sel.y);
  }
  // Name tags for the vertical lines, along the bottom edge so they never sit on the timescale or the first row.
  function flags() { v.flags = []; let up = 0; const tag = (d, text, color) => { const x = X(d); if (!d || x < v.split - 4 || x > v.w + 4) return; g.font = F.tag; const w = g.measureText(text).width + 14, bx0 = clamp(x - w / 2, v.split + 2, v.w - w - 2), clash = v.flags.some((q) => bx0 < q.x + q.w + 4 && bx0 + w + 4 > q.x), z = v.zoom; let y = v.h - 24 - (clash ? ++up * 24 : 0), bx = bx0; if (z && y < v.h - 26 && bx + w > v.w - z.w) { if (x <= v.w - z.w - 6 && v.w - z.w - w > v.split) bx = v.w - z.w - w - 2; else { y = v.h - z.h - 26; up++; } } g.fillStyle = color; g.fillRect(bx, y, w, 20); say(text, bx + w / 2, y + 10.5, F.tag, '#fff', 0, 'center'); v.flags.push({ x: bx, w, y, kind: color === INK.blue ? 'dataDate' : color === INK.red ? 'must' : 'today' }); }; const short = (d) => formatDate(isoDate(d), 'short'); tag(m.dataDate, m.today === m.dataDate ? `Data date, today ${short(m.dataDate)}` : `${m.ddLabel || 'Data date'} ${short(m.dataDate)}`, INK.blue); if (m.today && m.today !== m.dataDate) tag(m.today, `Today ${short(m.today)}`, INK.ink); tag(m.must, `${m.mustLabel || 'Must finish'} ${short(m.must - 1)}`, INK.red); }

  const shape = (h) => ({ by: Math.round(h * .2), bh: Math.max(10, Math.round(h * .38)) });
  const diamond = (x, cy, s, fill, stroke) => { g.beginPath(); g.moveTo(x, cy - s); g.lineTo(x + s, cy); g.lineTo(x, cy + s); g.lineTo(x - s, cy); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.setLineDash([]); g.stroke(); } };
  function summary(r, y) {
    if (r.s == null) return; const a = X(r.s), b = Math.max(a + 3, X(r.f)), cy = y + r.h / 2 - 2, c = r.tf !== null && r.tf < 0 ? INK.red : INK.ink; g.fillStyle = c; g.fillRect(a, cy - 3, b - a, 5); for (const [x, k] of [[a, 1], [b, -1]]) { g.beginPath(); g.moveTo(x, cy - 3); g.lineTo(x + 7 * k, cy - 3); g.lineTo(x, cy + 8); g.fill(); }
    if (b > v.split && b < v.w - 60) say(formatDate(isoDate(r.f - 1), 'p6'), b + 8, cy + 1, F.tag, INK.ink2);
  }
  function bar(row, y) {
    const { r, a } = row, q = geo(row), { by, bh } = shape(row.h), ty = y + by, cy = ty + bh / 2, x1 = X(q.s), x2 = X(q.f), ms = isMilestone(a), tint = m.colorOf?.(a, r);
    if (row.base && m.show.baseline !== false) { const bs = X(row.base.s), bf = X(row.base.f), yb = ty + bh + Math.max(3, row.h * .1); if (ms) diamond(bs, yb + 2, 5, '#fff', INK.base); else { g.fillStyle = INK.base; g.fillRect(bs, yb, Math.max(2, bf - bs), 5); } }
    if (m.show.float !== false && r.tf !== null && r.lf != null && r.kind !== 'loe' && !row.fresh) { const lx = X(r.lf); if (r.tf > 0) { line(x2, cy, lx, cy, INK.ink2, 2); line(lx - 1, cy - 5, lx - 1, cy + 5, INK.ink2, 2); } else if (r.tf < 0) { line(lx, ty - 3, x2, ty - 3, INK.red, 2, [4, 3]); line(lx, ty - 6, lx, ty + 1, INK.red, 2); } }
    if (ms) { diamond(x1, cy, bh * .55 + 1, r.status === 'complete' ? INK.blue : r.critical ? INK.red : INK.ink); }
    else if (r.kind === 'loe') { g.fillStyle = INK.ink3; g.fillRect(x1, cy - 2, Math.max(2, x2 - x1), 4); g.fillRect(x1, cy - 6, 2, 12); g.fillRect(x2 - 2, cy - 6, 2, 12); }
    else if (r.status === 'complete') box(x1, ty, Math.max(2, x2 - x1), bh, INK.blue);
    else {
      let from = x1; if (r.status === 'active') { const dx = X(Math.min(m.dataDate, q.f)); from = X(q.m); if (dx > x1) box(x1, ty, dx - x1, bh, INK.blue); if (from > dx + 1) line(dx, cy, from, cy, INK.ink, 1.5, [3, 2]); }
      const w = Math.max(3, x2 - from), fill = tint || (r.critical ? INK.red : INK.greenFill), edge = tint ? (r.critical ? INK.red : INK.ink) : r.critical ? INK.redDark : INK.green; box(from, ty, w, bh, fill, w > 4 ? edge : null, tint && r.critical ? 2.5 : 1.5); if (w <= 4) { g.fillStyle = edge; g.fillRect(from, ty, w, bh); }
      if (row.fresh) { g.strokeStyle = INK.blue; g.lineWidth = 2; g.setLineDash([4, 3]); g.strokeRect(from - 2, ty - 2, w + 4, bh + 4); g.setLineDash([]); }
    }
    for (const c of [a.constraint, a.constraint2]) if (c?.date && r.status !== 'complete') { const d = dayNum(c.date) + (/F/.test(c.type) && c.type !== 'FNET' || c.type === 'FNET' ? 1 : 0), x = X(d), col = HARD_CONSTRAINTS.includes(c.type) ? INK.red : INK.blue; line(x, ty - 4, x, ty + bh + 2, col, 2); g.fillStyle = col; g.beginPath(); g.arc(x, ty - 5, 3.5, 0, 7); g.fill(); }
    // off-screen bars leave a signpost at the edge that jumps to them
    const right = Math.max(x2, X(r.lf ?? r.ef) * (m.show.float !== false && r.tf > 0 ? 1 : 0)); row.jump = null;
    if (x2 < v.split + 2 && !ms || ms && x1 < v.split - 6) { row.jump = 'left'; g.fillStyle = INK.ink2; g.beginPath(); g.moveTo(v.split + 6, cy); g.lineTo(v.split + 13, cy - 6); g.lineTo(v.split + 13, cy + 6); g.fill(); plate(formatDate(r.finish, 'p6'), v.split + 18, cy, row.id === m.sel); }
    else if (x1 > v.w - 2) { row.jump = 'right'; g.fillStyle = INK.ink2; g.beginPath(); g.moveTo(v.w - 6, cy); g.lineTo(v.w - 13, cy - 6); g.lineTo(v.w - 13, cy + 6); g.fill(); plate(formatDate(r.start, 'p6'), v.w - 18, cy, row.id === m.sel, 'right'); }
    else { const t = m.label?.(row); if (t) { const lx = Math.max(right, row.id === m.sel && !drag && on.canLink?.(row.id) ? x2 + (ms ? 32 : 24) : 0) + (ms ? bh * .55 + 6 : 7); g.font = F.tag; const full = g.measureText(t).width, long = m.longLabels && v.w - lx > 90; if (full <= v.w - lx - 4 || long) { const tw = Math.min(full, v.w - lx - 4); g.fillStyle = row.id === m.sel ? '#fff9c4' : '#ffffffd8'; g.fillRect(lx - 2, cy - 8, tw + 4, 17); say(t, lx, cy + 1, F.tag, r.critical ? INK.red : INK.ink2, v.w - lx - 4); } } }
  }
  const ends = (row) => { const q = geo(row), y = HEAD - v.top + row.y, { by, bh } = shape(row.h), ms = isMilestone(row.a) ? bh * .55 + 1 : 0; return { s: X(q.s) - ms, f: X(q.f) + ms, y: y + by + bh / 2 }; };
  function route(l) {
    const a = m.byId.get(l.pred), b = m.byId.get(l.succ); if (!a || !b) return null; const p = ends(a), s = ends(b), ty = l.type || 'FS', x1 = ty[0] === 'F' ? p.f : p.s, x2 = ty[1] === 'S' ? s.s : s.f, out = ty[0] === 'F' ? 1 : -1, into = ty[1] === 'S' ? 1 : -1, xa = x1 + 7 * out, xb = x2 - 9 * into, y1 = p.y, y2 = s.y, dn = y2 > y1 ? 1 : -1;
    const direct = into > 0 ? xb >= xa || out < 0 : xb <= xa || out > 0, vx = ty === 'SS' ? Math.min(xa, xb) : ty === 'FF' ? Math.max(xa, xb) : xb, mid = y2 - dn * (b.h * .5 - 1); return { pts: direct ? [[x1, y1], [vx, y1], [vx, y2], [x2, y2]] : [[x1, y1], [xa, y1], [xa, mid], [xb, mid], [xb, y2], [x2, y2]], into, top: Math.min(y1, y2), low: Math.max(y1, y2) };
  }
  function links() {
    v.routes = []; const one = m.show.links === 'sel', all = [];
    for (const l of m.links) { const mine = l.pred === m.sel || l.succ === m.sel, hot = m.lit?.has(l.pred) && m.lit.has(l.succ); if (one && !mine && !hot && !l.fresh) continue; const q = route(l); if (!q || q.low < HEAD - 40 || q.top > v.h + 40) continue; all.push({ l, q, mine, hot }); }
    all.sort((a, b) => a.mine - b.mine);
    for (const { l, q, mine, hot } of all) {
      const c = l.fresh ? INK.blue : l.critical ? INK.red : mine || hot ? INK.ink : INK.ink3, w = mine || hot || l.fresh ? 2 : 1.25; if (m.lit && !hot) g.globalAlpha = .15; else if (!mine && !hot && v.px < 1.5) g.globalAlpha = .45;
      g.strokeStyle = c; g.lineWidth = w; g.setLineDash(l.driving || l.fresh ? [] : [4, 3]); g.lineJoin = 'round'; g.beginPath(); q.pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.setLineDash([]); const [ex, ey] = q.pts[q.pts.length - 1]; g.fillStyle = c; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - 7 * q.into, ey - 4.5); g.lineTo(ex - 7 * q.into, ey + 4.5); g.fill();
      if (mine && (l.type !== 'FS' || l.lag) && v.px > 1.5) { const t = `${l.type}${l.lag ? (l.lag > 0 ? '+' : '') + l.lag : ''}`, p = q.pts[1], n = q.pts[2]; g.font = F.tag; const tw = g.measureText(t).width + 8, lx = p[0] - tw / 2, ly = (p[1] + n[1]) / 2; box(lx, ly - 9, tw, 18, '#fff', c, 1); say(t, p[0], ly + .5, F.tag, c, 0, 'center'); }
      g.globalAlpha = 1; v.routes.push({ l, pts: q.pts });
    }
  }
  const knobs = (row) => { const e = ends(row); return { start: [clamp(e.s - 17, v.split + 12, v.w - 40), e.y], finish: [clamp(e.f + 17, v.split + 40, v.w - 12), e.y] }; };
  // The start handle needs room between the table and the bar. Without it the handle would sit on the bar and steal every drag.
  const roomy = (row, id) => (id === 'start' ? ends(row).s - 26 > v.split : ends(row).f + 8 < v.w);
  function handles(row) { const e = ends(row); if (e.f < v.split || e.s > v.w) return; const k = knobs(row); for (const id in k) { if (!roomy(row, id)) continue; const [x, y] = k[id]; line(id === 'start' ? e.s : e.f, y, x, y, INK.blue, 2); g.beginPath(); g.arc(x, y, 9, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = INK.blue; g.lineWidth = 2.5; g.stroke(); g.beginPath(); g.arc(x, y, 3, 0, 7); g.fillStyle = INK.blue; g.fill(); } }
  const endUnder = (x, y, not) => { const row = rowAt(y); if (!row || row.kind !== 'act' || row.id === not || x < v.split) return null; const e = ends(row); return { id: row.id, end: x <= (e.s + e.f) / 2 ? 'start' : 'finish', row }; };
  const bubble = (text, x, y, color) => { g.font = "700 15px Barlow, system-ui, sans-serif"; const w = g.measureText(text).width + 18, bx = clamp(x - w / 2, 4, v.w - w - 4), by = Math.max(HEAD + 4, y - 58); g.fillStyle = color; g.fillRect(bx, by, w, 28); say(text, bx + w / 2, by + 15, "700 15px Barlow, system-ui, sans-serif", '#fff', 0, 'center'); };
  function rubber() {
    const from = m.byId.get(drag.id); if (!from) return; const e = ends(from), x1 = drag.end === 'start' ? e.s : e.f, over = drag.over; clip(v.split, HEAD, ganttW(), bodyH(), () => { if (over) { const o = ends(over.row); g.fillStyle = INK.blue; g.globalAlpha = .16; g.fillRect(v.split, HEAD - v.top + over.row.y, ganttW(), over.row.h); g.globalAlpha = 1; for (const [k, x] of [['start', o.s], ['finish', o.f]]) { g.beginPath(); g.arc(x, o.y, over.end === k ? 9 : 6, 0, 7); g.fillStyle = over.end === k ? INK.blue : '#fff'; g.fill(); g.strokeStyle = INK.blue; g.lineWidth = 2; g.stroke(); } } line(x1, e.y, drag.x, drag.y, INK.blue, 2.5); g.beginPath(); g.arc(drag.x, drag.y, 7, 0, 7); g.fillStyle = INK.blue; g.fill(); });
    const ty = over ? (drag.end === 'start' ? 'S' : 'F') + (over.end === 'start' ? 'S' : 'F') : ''; bubble(over ? `${ty}: ${drag.id} ${drag.end} to ${over.id} ${over.end}` : `From ${drag.id} ${drag.end}`, drag.x, drag.y, INK.blue);
  }
  function lifted() { const row = m.byId.get(drag.id); if (!row) return; const q = geo(row), y = HEAD - v.top + row.y, { by, bh } = shape(row.h), x = X(q.s + drag.days), w = Math.max(6, (q.f - q.s) * v.px); clip(v.split, HEAD, ganttW(), bodyH(), () => { g.globalAlpha = .75; box(x, y + by - 2, w, bh + 4, INK.hl, INK.ink, 2); g.globalAlpha = 1; }); bubble('Start ' + formatDate(isoDate(q.s + drag.days), 'dow'), x + w / 2, y + by, INK.ink); }

  // ---------------------------------------------------------------- the table half
  function table() {
    g.fillStyle = INK.paper; g.fillRect(0, 0, v.split, v.h); const rows = visible(), y0 = HEAD - v.top, fw = frozenW(), rest = m.cols.filter((c) => !c.frozen), first = m.cols.filter((c) => c.frozen);
    for (const r of rows) {
      const y = y0 + r.y; if (r.kind === 'band') continue; if (r.id === m.sel) { g.fillStyle = INK.hl; g.fillRect(0, y, v.split, r.h); } const dim = m.lit && !m.lit.has(r.id); if (dim) g.globalAlpha = .35;
      if (rest.length && v.split > fw + 8) clip(fw, Math.max(HEAD, y), v.split - fw, r.h, () => { let x = fw - v.colX; for (const c of rest) { if (x + c.w > fw && x < v.split) { const t = c.get(r); if (t) { const right = c.align === 'right'; say(t.text ?? t, right ? x + c.w - 8 : x + 8, y + r.h / 2 + 1, F.cell, t.color || INK.ink, c.w - 14, right ? 'right' : 'left'); } } x += c.w; } });
      clip(0, Math.max(HEAD, y), fw, r.h, () => { const ind = Math.min(r.depth || 0, 3) * 6; if (v.stacked) { const c = r.r.critical ? INK.red : INK.ink2, two = r.h >= 38; if (two) { say(r.id + (r.r.status === 'complete' ? '  done' : ''), 8 + ind, y + 13, F.id, c, fw - 12 - ind); say(r.a.name, 8 + ind, y + 31, F.name, INK.ink, fw - 12 - ind); } else say(r.a.name, 8 + ind, y + r.h / 2 + 1, F.name, INK.ink, fw - 12 - ind); } else { let x = 0; first.forEach((c, i) => { const t = c.get(r); say(t.text ?? t, x + 8 + (i ? 0 : ind), y + r.h / 2 + 1, i ? F.name : F.id, i ? INK.ink : r.r.critical ? INK.red : INK.ink2, c.w - 12 - (i ? 0 : ind)); x += c.w; }); } });
      g.globalAlpha = 1; line(0, y + r.h - .5, v.split, y + r.h - .5, INK.line);
    }
    if (!v.stacked || rest.length && v.split > fw + 8) { let x = fw - v.colX; for (const c of rest) { x += c.w; if (x > fw && x < v.split) line(x - .5, 0, x - .5, v.h, INK.hair); } if (v.split > fw + 2) line(fw - .5, 0, fw - .5, v.h, INK.ink3); }
    for (const r of rows) if (r.kind === 'band') { // bands sit over the columns
      const y = Math.max(HEAD - r.h, y0 + r.y); clip(0, HEAD, v.split, bodyH(), () => { g.fillStyle = r.depth ? '#f3f4f4' : '#e2e5e6'; g.fillRect(0, y, v.split, r.h); const x = 7 + Math.min(r.depth, 3) * 9, cy = y + r.h / 2; g.fillStyle = INK.ink; g.beginPath(); if (r.open) { g.moveTo(x, cy - 3); g.lineTo(x + 10, cy - 3); g.lineTo(x + 5, cy + 4); } else { g.moveTo(x + 1, cy - 5); g.lineTo(x + 8, cy); g.lineTo(x + 1, cy + 5); } g.fill(); const wide = v.split > 230, tail = wide ? 78 : 0; say(r.name, x + 16, cy + 1, F.band, INK.ink, v.split - x - 22 - tail); if (wide) { const neg = r.tf !== null && r.tf < 0; say(r.tf === null ? 'done' : `${r.tf} d`, v.split - 10, cy + 1, F.tag, neg ? INK.red : INK.ink2, 70, 'right'); } line(0, y + r.h - .5, v.split, y + r.h - .5, INK.ink3); });
    }
    g.fillStyle = m.filtered ? INK.hl : INK.sheet; g.fillRect(0, 0, v.split, HEAD); line(0, HEAD - .5, v.split, HEAD - .5, INK.ink);
    if (v.stacked) { say('Activity', 8, 15, F.tier, INK.ink, v.split - 12); say(m.countText || '', 8, 33, F.head, INK.ink2, fw - 12); } else { let x = 0; for (const c of first) { say(c.label, x + 8, 15, F.tier, INK.ink, c.w - 12); x += c.w; } say(m.countText || '', 8, 33, F.head, INK.ink2, fw - 12); }
    if (rest.length && v.split > fw + 8) clip(fw, 0, v.split - fw, HEAD, () => { let x = fw - v.colX; for (const c of rest) { if (x + c.w > fw && x < v.split) { const right = c.align === 'right', two = c.label.split('|'); two.forEach((t, i) => say(t, right ? x + c.w - 8 : x + 8, two.length > 1 ? 15 + i * 17 : 23, F.tier, INK.ink, c.w - 12, right ? 'right' : 'left')); line(x + c.w - .5, 0, x + c.w - .5, HEAD, INK.line); } x += c.w; } });
  }

  // ---------------------------------------------------------------- what is under the finger
  const nearLine = (x, y, p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = dx * dx + dy * dy || 1, t = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / L, 0, 1); return Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy); };
  function hit(x, y) {
    if (y < HEAD) { if (x >= v.split) return { kind: 'timescale', day: Math.floor(D(x)) }; let cx = 0; const fw = frozenW(); if (v.stacked && x < fw) return { kind: 'corner' }; for (const c of m.cols) { if (!c.frozen) continue; if (!v.stacked && x < cx + c.w) return { kind: 'head', col: c.id }; cx += c.w; } cx = fw - v.colX; for (const c of m.cols) if (!c.frozen) { if (x < cx + c.w) return { kind: 'head', col: c.id }; cx += c.w; } return { kind: 'corner' }; }
    for (const f of v.flags || []) if (x > f.x && x < f.x + f.w && y > f.y - 6) return { kind: f.kind };
    const row = rowAt(y); if (!row) return { kind: 'blank' }; if (row.kind === 'band') return { kind: 'band', row }; const o = { kind: 'row', id: row.id, row }; if (x < v.split) { const fw = frozenW(); if (x > fw) { let cx = fw - v.colX; for (const c of m.cols) if (!c.frozen) { if (x < cx + c.w) return { ...o, col: c.id }; cx += c.w; } } return o; }
    if (row.jump === 'left' && x < v.split + 96 || row.jump === 'right' && x > v.w - 96) return { ...o, kind: 'jump' };
    const e = ends(row), q = geo(row), { by, bh } = shape(row.h), low = y - (HEAD - v.top + row.y) > by + bh + 2; if (row.base && low && x > X(row.base.s) - 8 && x < X(row.base.f) + 8) return { ...o, kind: 'baseline' }; if (x > e.s - 8 && x < Math.max(e.f, e.s + 6) + 8) return { ...o, kind: 'bar', part: row.r.status === 'active' && x < X(m.dataDate) ? 'actual' : row.r.status === 'complete' ? 'actual' : 'remaining' };
    const lx = X(row.r.lf ?? q.f); if (row.r.tf && x > Math.min(e.f, lx) - 4 && x < Math.max(e.f, lx) + 6) return { ...o, kind: 'float' }; for (const d of ['dataDate', 'must', 'today']) if (m[d] && Math.abs(X(m[d]) - x) < 10) return { ...o, kind: d }; for (const { l, pts } of v.routes || []) for (let i = 1; i < pts.length; i++) if (nearLine(x, y, pts[i - 1], pts[i]) < 9) return { ...o, kind: 'link', link: l }; if (m.cal && v.px >= 4 && !m.cal.isWork(Math.floor(D(x)))) return { ...o, kind: 'nonwork', day: Math.floor(D(x)) }; return o;
  }

  // ---------------------------------------------------------------- touch
  const pts = new Map(); let track = [], start = null, pinch = null, prevent = false;
  const local = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.addEventListener('touchend', (e) => e.cancelable && e.preventDefault(), { passive: false }); // no ghost click on whatever opens under the finger
  cv.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return; cv.setPointerCapture?.(e.pointerId); const [x, y] = local(e); pts.set(e.pointerId, [x, y]); const moving = !!fling; fling = null; if (tween) { tween = null; }
    if (pts.size === 2) { drag = null; start = null; const [a, b] = [...pts.values()]; pinch = { d: Math.max(20, Math.abs(a[0] - b[0]), Math.hypot(a[0] - b[0], a[1] - b[1]) * .6), px: v.px, day: D((a[0] + b[0]) / 2), y: (a[1] + b[1]) / 2, top: v.top }; draw(); return; }
    if (pts.size > 2) return; start = { x, y, left: v.left, top: v.top, colX: v.colX, table: x < v.split, axis: null, moved: false, stop: moving, t: performance.now() }; track = [[start.t, x, y]];
    const sel = m.byId.get(m.sel); if (sel && y > HEAD && x > v.split) {
      const e = ends(sel), pad = Math.max(0, (24 - (e.f - e.s)) / 2), onBar = rowAt(y)?.id === sel.id && x >= e.s - pad && x <= e.f + pad; if (onBar && on.canMove?.(sel.id)) drag = { mode: 'press', id: sel.id, x, days: 0 };
      else if (on.canLink?.(sel.id)) { const k = knobs(sel); for (const end in k) if (roomy(sel, end) && !(onBar && e.f - e.s > 40) && Math.hypot(k[end][0] - x, k[end][1] - y) < 24) { drag = { mode: 'link', id: sel.id, end, x, y, over: null }; start = null; draw(); return; } }
    }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) { if (e.pointerType === 'mouse') { const [x, y] = local(e), h = hit(x, y); cv.style.cursor = h.kind === 'bar' || h.kind === 'jump' || h.kind === 'band' || x < v.split && h.id ? 'pointer' : 'grab'; } return; }
    const [x, y] = local(e); pts.set(e.pointerId, [x, y]);
    if (pinch && pts.size >= 2) { const [a, b] = [...pts.values()], d = Math.max(20, Math.abs(a[0] - b[0]), Math.hypot(a[0] - b[0], a[1] - b[1]) * .6), mx = (a[0] + b[0]) / 2; v.px = clamp(pinch.px * d / pinch.d, MIN_PX, MAX_PX); v.left = pinch.day - (mx - v.split) / v.px; v.top = pinch.top - ((a[1] + b[1]) / 2 - pinch.y); draw(); on.zoom?.(v.px); return; }
    if (drag?.mode === 'link') { drag.x = x; drag.y = y; drag.over = endUnder(x, y, drag.id); drag.edge = [x > v.w - 26 ? 7 : x < v.split + 22 ? -7 : 0, y > v.h - 26 ? 6 : y < HEAD + 22 ? -6 : 0]; if (!drag.edge[0] && !drag.edge[1]) drag.edge = null; draw(); return; }
    if (drag?.mode === 'press' && Math.abs(x - drag.x) > 6 && Math.abs(x - drag.x) > Math.abs(y - start.y)) drag.mode = 'bar'; if (drag?.mode === 'bar') { drag.days = Math.round((x - drag.x) / v.px); start.moved = true; draw(); return; }
    if (!start) return; const dx = x - start.x, dy = y - start.y; if (!start.moved) { if (Math.hypot(dx, dy) < 8) return; start.moved = true; drag = null; start.axis = Math.abs(dx) > 1.7 * Math.abs(dy) ? 'x' : Math.abs(dy) > 1.7 * Math.abs(dx) ? 'y' : 'xy'; if (start.table && start.axis === 'xy') start.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; start.x = x; start.y = y; return; }
    if (start.axis !== 'y') { if (start.table) v.colX = start.colX - dx; else v.left = start.left - dx / v.px; } if (start.axis !== 'x') v.top = start.top - dy; track.push([performance.now(), x, y]); while (track.length > 2 && track[track.length - 1][0] - track[0][0] > 90) track.shift(); draw();
  });
  const up = (e) => {
    if (!pts.has(e.pointerId)) return; const [x, y] = local(e); pts.delete(e.pointerId); if (pinch) { if (pts.size < 2) { pinch = null; start = null; } return; } const s = start, d = drag; start = null; drag = null; prevent = false;
    if (d?.mode === 'link') { draw(); if (e.type === 'pointerup' && d.over) on.link?.(d.id, d.end, d.over.id, d.over.end); return; } if (d?.mode === 'bar') { draw(); if (e.type === 'pointerup' && d.days) on.move?.(d.id, d.days); return; }
    if (!s || e.type !== 'pointerup') return; if (!s.moved) { if (!s.stop) on.tap?.(hit(x, y)); return; }
    const a = track[0], b = track[track.length - 1], dt = Math.max(1, performance.now() - a[0]); if (performance.now() - b[0] > 70) return; const vx = (b[1] - a[1]) / dt, vy = (b[2] - a[2]) / dt; fling = { t: performance.now(), x: s.axis !== 'y' && !s.table ? vx : 0, c: s.axis !== 'y' && s.table ? vx : 0, y: s.axis !== 'x' ? vy : 0 }; draw();
  };
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, up);
  cv.addEventListener('touchmove', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // Chrome swallows the tap after a flick without this
  cv.addEventListener('wheel', (e) => { e.preventDefault(); fling = tween = null; const [x] = local(e); if (e.ctrlKey || e.metaKey) { const d = D(Math.max(x, v.split)); v.px = clamp(v.px * Math.exp(-e.deltaY * .01), MIN_PX, MAX_PX); v.left = d - (Math.max(x, v.split) - v.split) / v.px; on.zoom?.(v.px); } else { const dx = e.shiftKey ? e.deltaY : e.deltaX; if (x < v.split) v.colX += dx; else v.left += dx / v.px; if (!e.shiftKey) v.top += e.deltaY; } draw(); }, { passive: false });
  cv.addEventListener('keydown', (e) => { const acts = m.rows.filter((r) => r.kind === 'act'), i = acts.findIndex((r) => r.id === m.sel); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const r = acts[clamp(i + (e.key === 'ArrowDown' ? 1 : -1), 0, acts.length - 1)]; if (r) on.select?.(r.id); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); api.pan((e.key === 'ArrowRight' ? .3 : -.3) * ganttW() / v.px); } else if (e.key === 'Enter' && m.sel) { e.preventDefault(); on.tap?.({ kind: 'bar', id: m.sel, row: m.byId.get(m.sel) }); } else if (e.key === '+' || e.key === '=') api.zoomBy(1.5); else if (e.key === '-') api.zoomBy(1 / 1.5); });
  // splitter
  let gx = null; const setGrip = () => { grip.style.transform = `translateX(${v.split}px)`; grip.classList.toggle('flip', v.split < 34); grip.setAttribute('aria-valuenow', Math.round(v.split)); };
  grip.addEventListener('pointerdown', (e) => { e.preventDefault(); grip.setPointerCapture?.(e.pointerId); gx = { x: e.clientX, split: v.split, moved: false }; grip.classList.add('on'); });
  grip.addEventListener('pointermove', (e) => { if (!gx) return; const dx = e.clientX - gx.x; if (Math.abs(dx) > 4) gx.moved = true; if (gx.moved) { api.setSplit(gx.split + dx, true); } });
  for (const t of ['pointerup', 'pointercancel']) grip.addEventListener(t, () => { if (!gx) return; const tap = !gx.moved; gx = null; grip.classList.remove('on'); if (tap) on.gripTap?.(); else { if (v.split < 60) api.setSplit(0, true); on.split?.(v.split); } });
  grip.addEventListener('touchmove', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });

  // ---------------------------------------------------------------- public
  const go = (to, ms = 260, keep) => { fling = null; if (still() || !ms) { Object.assign(v, to); if (keep) v.left = keep.d - (keep.x - v.split) / v.px; tween = null; pin(); } else { const from = {}; for (const k in to) from[k] = v[k]; tween = { t: performance.now(), ms, from, to, keep }; } draw(); };
  const api = {
    el: cv, v, m, hit, draw,
    /** Replace any part of the model. rows get their y offsets here. */
    set(next) { const rows = next.rows; Object.assign(m, next); if (rows) { let y = 0; m.byId = new Map(); for (const r of rows) { r.h = r.kind === 'band' ? m.bandH : m.rowH; r.y = y; y += r.h; if (r.kind === 'act') m.byId.set(r.id, r); } v.total = y; let lo = Infinity, hi = -Infinity; for (const r of rows) { const a = r.kind === 'band' ? r.s : r.r.es, b = r.kind === 'band' ? r.f : Math.max(r.r.ef, r.r.lf ?? 0); if (a != null && a < lo) lo = a; if (b != null && b > hi) hi = b; } if (lo < hi) { v.t0 = Math.min(lo, m.dataDate ?? lo); v.t1 = Math.max(hi, m.must ?? hi); } else if (m.dataDate != null) { v.t0 = m.dataDate; v.t1 = Math.max(m.must ?? 0, m.dataDate + 42); } } draw(); },
    /** Call before set() with new dates: remembers where the bars are now, so they slide to their new place. */
    hold() { if (still()) return; const from = new Map(); for (const [id, row] of m.byId) from.set(id, geo(row)); morph = { from, k: 0, t: performance.now() }; },
    size() { const b = host.getBoundingClientRect(); v.w = Math.round(b.width); v.h = Math.round(b.height); v.dpr = Math.min(3, window.devicePixelRatio || 1); cv.width = Math.round(v.w * v.dpr); cv.height = Math.round(v.h * v.dpr); cv.style.width = v.w + 'px'; cv.style.height = v.h + 'px'; v.split = clamp(v.split, 0, Math.max(0, v.w - 60)); setGrip(); pin(); if (raf) { cancelAnimationFrame(raf); raf = 0; } paint(); },
    setSplit(px, live) { const d = D(v.split); v.split = clamp(Math.round(px), 0, Math.max(0, v.w - 60)); v.left = d; if (!live) pin(); setGrip(); draw(); },
    zoomTo(id) { const s = SCALES.find((x) => x.id === id) || SCALES[2]; api.zoomBy(s.px / v.px); },
    zoomBy(f, at) { const sel = m.byId.get(m.sel); let x = at ?? v.split + ganttW() * .35; if (at == null && sel) { const e = ends(sel), sx = (e.s + e.f) / 2; if (sx > v.split && sx < v.w) x = sx; } else if (at == null) { const dx = X(m.dataDate); if (dx > v.split && dx < v.w) x = dx; } const px = clamp(v.px * f, MIN_PX, MAX_PX); go({ px }, 240, { d: D(x), x }); on.zoom?.(px); },
    /** Show a day at a fraction of the chart width. */
    look(day, at = .25, ms) { go({ left: day - ganttW() * at / v.px }, ms); }, pan(days) { go({ left: v.left + days }); },
    fitAll() { const w = Math.max(60, ganttW() - 70), px = clamp(w / Math.max(5, v.t1 - v.t0), MIN_PX, 30); fling = tween = null; v.px = px; v.left = v.t0 - 14 / px; pin(); on.zoom?.(px); draw(); },
    /** Bring an activity into view, both ways. */
    goto(id, { x = true, ms = 260 } = {}) { const row = m.byId.get(id); if (!row) return false; const to = {}, y = row.y - v.top; if (y < row.h || y > bodyH() - row.h * 2) to.top = clamp(row.y - bodyH() * .35, 0, maxTop()); if (x) { const a = row.r.es, b = row.r.ef, l = D(v.split), r = D(v.w); if (a < l || a > r - 30 / v.px || (b > r && b - a < r - l)) to.left = a - ganttW() * .22 / v.px; } if (Object.keys(to).length) go(to, ms); else draw(); return true; },
    top(y) { v.top = y; pin(); draw(); }, clientOf(id, where = 'mid') { const row = m.byId.get(id); if (!row) return null; const b = cv.getBoundingClientRect(), e = ends(row), k = knobs(row); const x = where === 'start' ? (roomy(row, 'start') ? k.start[0] : e.s + 2) : where === 'finish' ? k.finish[0] : where === 'name' ? v.split / 2 : where === 'left' ? e.s + 2 : where === 'right' ? e.f - 2 : (e.s + e.f) / 2; return { x: b.left + x, y: b.top + e.y }; },
    settle() { if (tween) { Object.assign(v, tween.to); if (tween.keep) v.left = tween.keep.d - (tween.keep.x - v.split) / v.px; } tween = fling = morph = null; if (raf) cancelAnimationFrame(raf); raf = 0; paint(); }, time(n = 60) { const t = performance.now(), y = v.top; for (let i = 0; i < n; i++) { v.top = (i * 37) % Math.max(1, maxTop()); paint(); } const ms = (performance.now() - t) / n; v.top = y; paint(); return ms; },
    x: X, day: D, destroy() { dead = true; if (raf) cancelAnimationFrame(raf); cv.remove(); grip.remove(); },
  };
  return api;
}
export { linkKey };
