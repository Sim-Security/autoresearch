// Drafting kit for the drawing set and the site map: Pen records a sheet once (paper millimetres), drawPen paints it at any zoom so
// linework stays sharp, SheetView is the pan and pinch canvas.

// ---------------------------------------------------------------- pens and paper
export const INK = '#15181a', GREY = '#a3aaae', WHITE = '#ffffff', RED = '#d92b1c', BLUE = '#1d57cf', GREEN = '#1a8a4c', HL = '#ffe100';
export const STUD = '#e4e7e7', CONC = '#aab0b3', FACE = '"Barlow Condensed","Arial Narrow","Liberation Sans Narrow",sans-serif';
export const W = 841, H = 594, TB = 741; // A1 sheet, title block starts at x = 741
export const A = { x: 62, y: 52, s: 10 }; // where grid 1/A sits on every 1:100 plan sheet, and mm per metre
const CAP = 1.38; // font size that gives a 1 mm cap height
const measureCtx = document.createElement('canvas').getContext('2d');
const textWidth = (s, h, bold) => { measureCtx.font = `${bold ? 700 : 500} 40px ${FACE}`; return measureCtx.measureText(s).width * h * CAP / 40; };
export function wrap(s, h, width, bold) { const out = []; for (const para of String(s).split('\n')) { let line = ''; for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (line && textWidth(t, h, bold) > width) { out.push(line); line = w; } else line = t; } out.push(line); } return out; }

export class Pen {
  constructor() { this.ops = []; this.links = []; this.snaps = []; this.ox = 0; this.oy = 0; this.k = 1; this.tone = null; this.breakBatch = false; }
  // draw inside a local coordinate system: origin on the parent, k = mm per unit
  in(ox, oy, k, fn) { const s = [this.ox, this.oy, this.k]; const X = this.X(ox), Y = this.Y(oy); this.ox = X; this.oy = Y; this.k = k; fn(this); [this.ox, this.oy, this.k] = s; return this; }
  model(fn) { return this.in(A.x, A.y, A.s, fn); }
  X(x) { return this.ox + x * this.k; } Y(y) { return this.oy + y * this.k; }
  op(w, o, fill) {
    const c = (this.tone && !(fill && (o.fill === WHITE))) ? (fill ? (o.fill === STUD || o.fill === CONC ? '#eef0f0' : this.tone) : this.tone) : (fill ? o.fill : o.c || INK);
    const key = (fill ? 'f' : 's' + w + (o.d ? o.d.join() : '')) + c; const last = this.ops[this.ops.length - 1];
    if (last && last.key === key && last.n < 160) { last.n++; return last; }
    const op = { key, n: 1, path: new Path2D(), w, c, d: o.d, fill: !!fill, b: [1e9, 1e9, -1e9, -1e9] }; this.ops.push(op); return op;
  }
  grow(op, x, y) { const b = op.b; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
  poly(pts, w = .25, o = {}) {
    const run = (op) => { pts.forEach(([x, y], i) => { const X = this.X(x), Y = this.Y(y); this.grow(op, X, Y); i ? op.path.lineTo(X, Y) : op.path.moveTo(X, Y); }); if (o.close || op.fill) op.path.closePath(); };
    if (o.fill) run(this.op(0, o, true)); if (w) run(this.op(w, o)); return this;
  }
  line(x1, y1, x2, y2, w, o) { return this.poly([[x1, y1], [x2, y2]], w, o); }
  rect(x, y, w, h, lw = .25, o = {}) { return this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], lw, { ...o, close: true }); }
  arc(x, y, r, a0 = 0, a1 = Math.PI * 2, w = .25, o = {}) {
    const X = this.X(x), Y = this.Y(y), R = r * this.k; const run = (op) => { this.grow(op, X - R, Y - R); this.grow(op, X + R, Y + R); op.path.moveTo(X + Math.cos(a0) * R, Y + Math.sin(a0) * R); op.path.arc(X, Y, R, a0, a1, !!o.ccw); };
    if (o.fill) run(this.op(0, o, true)); if (w) run(this.op(w, o)); return this;
  }
  circle(x, y, r, w, o) { return this.arc(x, y, r, 0, Math.PI * 2, w, o); }
  // h = cap height in mm of paper. a: l c r, base: m (middle) or t (top). mask paints the paper behind the lettering.
  text(s, x, y, h = 2.5, o = {}) {
    const lines = o.wrap ? wrap(s, h, o.wrap, o.b) : String(s).split('\n'); const lead = o.lead ?? 1.72;
    lines.forEach((t, i) => {
      if (!t) return; const X = this.X(x), Y = this.Y(y) + (o.rot ? 0 : i * h * lead + (o.base === 't' ? h * .55 : 0)); const wd = textWidth(t, h, o.b), a = o.a || 'l';
      if (o.mask) { const mx = a === 'c' ? X - wd / 2 : a === 'r' ? X - wd : X; const op = { key: 'mask', path: new Path2D(), fill: true, c: typeof o.mask === 'string' ? o.mask : WHITE, b: o.rot ? [X - h, Y - wd / 2 - 1, X + h, Y + wd / 2 + 1] : [mx - .8, Y - h * .62, mx + wd + .8, Y + h * .62] }; op.path.rect(op.b[0], op.b[1], op.b[2] - op.b[0], op.b[3] - op.b[1]); this.ops.push(op); }
      const half = o.rot ? wd : 0; this.ops.push({ t, X, Y, h, a, bold: !!o.b, rot: o.rot || 0, c: this.tone || o.c || INK, b: [X - wd - half, Y - h - half, X + wd + half, Y + h + half] });
    });
    return this.lastY = this.Y(y) + lines.length * h * lead, this;
  }
  mm(x, y, fn) { return this.in(x, y, 1, fn); } // symbol placed at a model point, drawn in paper mm
  link(x, y, w, h, to) { this.links.push({ x: this.X(x), y: this.Y(y), w: w * this.k, h: h * this.k, ...(typeof to === 'string' ? { sheet: to } : to) }); return this; }
  snap(x, y) { this.snaps.push([this.X(x), this.Y(y)]); return this; }
  hatch(x, y, w, h, step, lw = .13, o = {}) { // 45 degree hatch clipped to a rectangle; step in local units
    const s = o.back ? -1 : 1; for (let t = -h + step / 2; t < w; t += step) { let x0 = t, y0 = 0, x1 = t + h, y1 = h; if (x0 < 0) { y0 = -x0; x0 = 0; } if (x1 > w) { y1 -= x1 - w; x1 = w; } if (y1 > y0) this.line(s > 0 ? x + x0 : x + w - x0, y + y0, s > 0 ? x + x1 : x + w - x1, y + y1, lw, o); } return this;
  }
  cloud(x, y, w, h, o = {}) { // revision cloud: arcs of about 6 mm chord walked clockwise
    const X = this.X(x), Y = this.Y(y), WW = w * this.k, HH = h * this.k; const op = this.op(o.w || .5, { c: o.c || RED }); this.grow(op, X - 3, Y - 3); this.grow(op, X + WW + 3, Y + HH + 3);
    const side = (x0, y0, x1, y1) => { const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / 6)), r = len / n / 2, a = Math.atan2(y1 - y0, x1 - x0); for (let i = 0; i < n; i++) { const t = (i + .5) / n, cx = x0 + (x1 - x0) * t, cy = y0 + (y1 - y0) * t; op.path.moveTo(cx - Math.cos(a) * r, cy - Math.sin(a) * r); op.path.arc(cx, cy, r, a + Math.PI, a); } };
    side(X, Y, X + WW, Y); side(X + WW, Y, X + WW, Y + HH); side(X + WW, Y + HH, X, Y + HH); side(X, Y + HH, X, Y); return this;
  }
  delta(x, y, n, o = {}) { return this.mm(x, y, (p) => { p.poly([[0, -4.2], [4, 2.8], [-4, 2.8]], .4, { close: true, c: o.c || RED, fill: WHITE }).text(String(n), 0, .6, 3.2, { a: 'c', b: true, c: o.c || RED }); }); }
  // dimension string along points on one axis, offset lines handled by the caller
  dimH(xs, y, h = 2.5, o = {}) { for (let i = 0; i < xs.length; i++) { this.mm(xs[i], y, (p) => p.line(0, -2, 0, 2, .13, o).line(-1.3, 1.3, 1.3, -1.3, .5, o)); if (i) { this.line(xs[i - 1], y, xs[i], y, .13, o); this.mm((xs[i - 1] + xs[i]) / 2, y, (p) => p.text(o.t?.[i - 1] ?? mmText(xs[i] - xs[i - 1]), 0, -h * .85, h, { a: 'c', ...o })); } } return this; }
  dimV(ys, x, h = 2.5, o = {}) { for (let i = 0; i < ys.length; i++) { this.mm(x, ys[i], (p) => p.line(-2, 0, 2, 0, .13, o).line(-1.3, 1.3, 1.3, -1.3, .5, o)); if (i) { this.line(x, ys[i - 1], x, ys[i], .13, o); this.mm(x, (ys[i - 1] + ys[i]) / 2, (p) => p.text(o.t?.[i - 1] ?? mmText(ys[i] - ys[i - 1]), -h * .85, 0, h, { a: 'c', rot: -Math.PI / 2, ...o })); } } return this; }
  leader(x1, y1, x2, y2, s, o = {}) { const X1 = this.X(x1), Y1 = this.Y(y1), X2 = this.X(x2), Y2 = this.Y(y2); return this.abs((p) => { const r = X2 >= X1; p.poly([[X1, Y1], [X2, Y2], [X2 + (r ? 3 : -3), Y2]], .18, o); const a = Math.atan2(Y1 - Y2, X1 - X2); p.poly([[X1, Y1], [X1 - Math.cos(a - .3) * 2.4, Y1 - Math.sin(a - .3) * 2.4], [X1 - Math.cos(a + .3) * 2.4, Y1 - Math.sin(a + .3) * 2.4]], 0, { fill: o.c || INK }); p.text(s, X2 + (r ? 4 : -4), Y2, o.h || 2.5, { a: r ? 'l' : 'r', ...o }); }); }
  abs(fn) { const s = [this.ox, this.oy, this.k]; this.ox = this.oy = 0; this.k = 1; fn(this); [this.ox, this.oy, this.k] = s; return this; }
}
export const mmText = (m) => String(Math.round(Math.abs(m) * 1000)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// view: s = css px per mm, x/y = css px of the sheet origin. tint draws everything in one colour (overlay compare).
export function drawPen(ctx, pen, view, w, h, dpr, tint) {
  const s = view.s * dpr, x0 = -view.x / view.s, y0 = -view.y / view.s, x1 = x0 + w / view.s, y1 = y0 + h / view.s; let font = ''; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
  const paper = () => ctx.setTransform(s, 0, 0, s, view.x * dpr, view.y * dpr); let inPaper = false;
  for (const op of pen.ops) {
    const b = op.b; if (b[2] < x0 || b[0] > x1 || b[3] < y0 || b[1] > y1) continue; const c = tint && op.c !== WHITE ? tint : op.c;
    if (op.path) {
      if (!inPaper) { paper(); inPaper = true; }
      if (op.fill) { if (tint && op.c !== WHITE) ctx.globalAlpha = .3; ctx.fillStyle = c; ctx.fill(op.path); ctx.globalAlpha = 1; } else { ctx.strokeStyle = c; ctx.lineWidth = Math.max(op.w, .42 / s); ctx.setLineDash(op.d || []); ctx.stroke(op.path); }
    } else {
      const px = op.h * CAP * s; if (px < 3.2) continue; // lettering too small to read is left off until you zoom in
      if (inPaper) inPaper = false; const f = `${op.bold ? 700 : 500} ${Math.round(px * 4) / 4}px ${FACE}`; if (f !== font) ctx.font = font = f; ctx.fillStyle = c; ctx.textAlign = op.a === 'c' ? 'center' : op.a === 'r' ? 'right' : 'left';
      const X = op.X * s + view.x * dpr, Y = op.Y * s + view.y * dpr; if (op.rot) { const co = Math.cos(op.rot), si = Math.sin(op.rot); ctx.setTransform(co, si, -si, co, X, Y); ctx.fillText(op.t, 0, 0); } else { ctx.setTransform(1, 0, 0, 1, X, Y); ctx.fillText(op.t, 0, 0); }
    }
  }
  ctx.setLineDash([]); ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ---------------------------------------------------------------- pan and zoom canvas (also used by the site map)
// o: { w, h (content size in units), draw(ctx, view, w, h, dpr), over(ctx, view, w, h, dpr), tap(x, y, evt), max, pad }
export class SheetView {
  constructor(host, o) {
    this.host = host; this.o = o; this.view = { s: 1, x: 0, y: 0 }; this.base = document.createElement('canvas'); this.top = document.createElement('canvas'); this.top.style.pointerEvents = 'none'; for (const c of [this.base, this.top]) { Object.assign(c.style, { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', transformOrigin: '0 0', touchAction: 'none' }); host.append(c); }
    this.pt = new Map(); this.cost = 0; this.drawn = { ...this.view }; this.inset = { l: 0, r: 0, t: 0, b: 0 };
    const on = (t, f, opt) => host.addEventListener(t, f, opt); on('pointerdown', (e) => this.down(e)); on('pointermove', (e) => this.move(e)); on('pointerup', (e) => this.up(e)); on('pointercancel', (e) => this.up(e, true)); on('wheel', (e) => { e.preventDefault(); const r = host.getBoundingClientRect(); this.stop(); this.zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * .0016)); }, { passive: false });
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.resize();
  }
  destroy() { this.dead = true; this.ro.disconnect(); cancelAnimationFrame(this.raf); cancelAnimationFrame(this.anim); clearTimeout(this.later); }
  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1); if (!w || !h || (w === this.w && h === this.h && dpr === this.dpr)) return; const c = this.w ? this.toUnits(this.w / 2, this.h / 2) : null, first = !this.w; this.w = w; this.h = h; this.dpr = dpr;
    for (const cv of [this.base, this.top]) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); } if (first || this.fitted) this.fit(); else if (this.goal) { this.stop(); this.view = this.rectView(...this.goal); this.clamp(); this.render(); } else { this.view.x = w / 2 - c[0] * this.view.s; this.view.y = h / 2 - c[1] * this.view.s; this.clamp(); this.render(); }
  }
  toUnits(px, py) { return [(px - this.view.x) / this.view.s, (py - this.view.y) / this.view.s]; }
  toPx(x, y) { return [x * this.view.s + this.view.x, y * this.view.s + this.view.y]; }
  box() { const i = this.inset; return { x: i.l, y: i.t, w: Math.max(40, this.w - i.l - i.r), h: Math.max(40, this.h - i.t - i.b) }; }
  rectView(r, pad = 12) { const b = this.box(), s = Math.min((b.w - pad * 2) / r[2], (b.h - pad * 2) / r[3]); const lim = this.limits(), z = Math.max(lim[0], Math.min(lim[1], s)); return { s: z, x: b.x + b.w / 2 - (r[0] + r[2] / 2) * z, y: b.y + b.h / 2 - (r[1] + r[3] / 2) * z }; }
  limits() { const b = this.box(); const f = Math.min(b.w / this.o.w, b.h / this.o.h); return [f * .92, this.o.max || 14]; }
  fit() { this.stop(); this.goal = null; this.view = this.rectView([0, 0, this.o.w, this.o.h], 8); this.fitted = true; this.render(); }
  // zoom to a rectangle [x, y, w, h] in units
  go(r, o = {}) { const to = this.rectView(r, o.pad ?? 16); this.fitted = false; this.goal = [r, o.pad ?? 16]; if (o.jump) { this.view = to; this.clamp(); this.render(); return; } const from = { ...this.view }, t0 = performance.now(); this.stop(); const c0 = this.box(), mx = c0.x + c0.w / 2, my = c0.y + c0.h / 2; const a = [(mx - from.x) / from.s, (my - from.y) / from.s], b = [(mx - to.x) / to.s, (my - to.y) / to.s];
    const tick = () => { if (this.dead) return; let k = Math.min(1, (performance.now() - t0) / 320); k = k * k * (3 - 2 * k); const s = from.s * Math.pow(to.s / from.s, k); const cx = a[0] + (b[0] - a[0]) * k, cy = a[1] + (b[1] - a[1]) * k; this.view = { s, x: mx - cx * s, y: my - cy * s }; if (k >= 1) { this.view = to; this.render(); } else { this.changed(); this.anim = requestAnimationFrame(tick); } }; this.anim = requestAnimationFrame(tick); }
  stop() { cancelAnimationFrame(this.anim); }
  zoomAt(px, py, f) { const l = this.limits(), s = Math.max(l[0], Math.min(l[1], this.view.s * f)), k = s / this.view.s; this.goal = null; this.view = { s, x: px - (px - this.view.x) * k, y: py - (py - this.view.y) * k }; this.fitted = false; this.clamp(); this.changed(); }
  zoomBy(f) { const b = this.box(); this.stop(); this.zoomAt(b.x + b.w / 2, b.y + b.h / 2, f); }
  clamp() { const b = this.box(), v = this.view, m = 60; v.x = Math.min(b.x + b.w - m, Math.max(b.x + m - this.o.w * v.s, v.x)); v.y = Math.min(b.y + b.h - m, Math.max(b.y + m - this.o.h * v.s, v.y)); }
  local(e) { const r = this.host.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  down(e) { if (e.target.closest('button,.dw-panel,.mp-panel')) return; try { this.host.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } this.stop(); this.pt.set(e.pointerId, this.local(e)); this.moved = this.pt.size > 1 ? true : false; this.t0 = performance.now(); this.p0 = this.local(e); this.vel = [0, 0]; }
  move(e) {
    const prev = this.pt.get(e.pointerId); if (!prev) return; const p = this.local(e); if (!this.moved && Math.hypot(p[0] - this.p0[0], p[1] - this.p0[1]) < 9) return; if (!this.moved) { this.moved = true; this.pt.set(e.pointerId, p); return; }
    if (this.pt.size === 1) { this.view.x += p[0] - prev[0]; this.view.y += p[1] - prev[1]; this.vel = [p[0] - prev[0], p[1] - prev[1]]; this.fitted = false; this.goal = null; this.clamp(); this.changed(); }
    else { const other = [...this.pt].find(([id]) => id !== e.pointerId)[1]; const d0 = Math.hypot(prev[0] - other[0], prev[1] - other[1]) || 1, d1 = Math.hypot(p[0] - other[0], p[1] - other[1]) || 1; this.view.x += (p[0] - prev[0]) / 2; this.view.y += (p[1] - prev[1]) / 2; this.zoomAt((p[0] + other[0]) / 2, (p[1] + other[1]) / 2, d1 / d0); }
    this.pt.set(e.pointerId, p);
  }
  up(e, cancel) {
    if (!this.pt.delete(e.pointerId)) return; if (this.pt.size) return; const p = this.local(e);
    if (!this.moved && !cancel && performance.now() - this.t0 < 700) { const now = performance.now(); if (this.o.doubleTap !== false && this.tapT && now - this.tapT < 280 && Math.hypot(p[0] - this.tapP[0], p[1] - this.tapP[1]) < 30) { this.tapT = 0; const [x, y] = this.toUnits(...p), s = this.view.s * 2.2, b = this.box(); this.go([x - b.w / s / 2, y - b.h / s / 2, b.w / s, b.h / s], { pad: 0 }); return; } this.tapT = now; this.tapP = p; this.o.tap?.(...this.toUnits(...p), e); return; }
    if (this.moved && !cancel && Math.hypot(...this.vel) > 3) { let v = this.vel; const glide = () => { if (this.dead) return; v = [v[0] * .9, v[1] * .9]; this.view.x += v[0]; this.view.y += v[1]; this.clamp(); if (Math.hypot(...v) < .4) return this.render(); this.changed(); this.anim = requestAnimationFrame(glide); }; this.anim = requestAnimationFrame(glide); }
  }
  // While the view moves, slide the last picture with CSS if a full redraw is too slow for this phone, then redraw sharp.
  changed() { if (this.raf) return; this.raf = requestAnimationFrame(() => { this.raf = 0; if (this.dead) return; if (this.cost < 11) return this.render(); const k = this.view.s / this.drawn.s; this.base.style.transform = `translate(${this.view.x - this.drawn.x * k}px,${this.view.y - this.drawn.y * k}px) scale(${k})`; this.overlay(); clearTimeout(this.later); this.later = setTimeout(() => this.render(), 130); }); }
  render() { if (this.dead || !this.w) return; clearTimeout(this.later); const t0 = performance.now(); const c = this.base.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.base.width, this.base.height); this.o.draw(c, this.view, this.w, this.h, this.dpr); this.drawn = { ...this.view }; this.base.style.transform = ''; this.cost = performance.now() - t0; this.overlay(); }
  overlay() { if (this.dead || !this.w) return; const c = this.top.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.top.width, this.top.height); c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); this.o.over?.(c, this.view, this.w, this.h, this.dpr); this.o.onView?.(this.view); }
}
