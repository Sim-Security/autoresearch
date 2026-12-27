// counts every byte the page asks WebGL and 2D canvases for
(() => {
  const M = window.__mem = { buf: 0, tex: 0, rb: 0, nbuf: 0, ntex: 0, peak: 0, canv: 0, lost: 0 }; const P = WebGL2RenderingContext.prototype;
  const bb = new WeakMap(), bt = new WeakMap(), br = new WeakMap(); const st = new WeakMap(); const S = (g) => { let s = st.get(g); if (!s) st.set(g, s = { b: {}, t: {}, u: 0, r: null }); return s; };
  const wrap = (n, f) => { const o = P[n]; P[n] = function (...a) { f(this, a); return o.apply(this, a); }; };
  const up = () => { const t = M.buf + M.tex + M.rb; if (t > M.peak) M.peak = t; };
  wrap('bindBuffer', (g, [t, b]) => { S(g).b[t] = b; }); wrap('bindVertexArray', (g) => { S(g).b[34963] = undefined; });
  const obd = P.bufferData; P.bufferData = function (t, d, u, ...r) { const b = this.getParameter(t === 34962 ? 34964 : t === 34963 ? 34965 : t === 35345 ? 35368 : 34964), n = typeof d === 'number' ? d : (r[1] ? r[1] * d.BYTES_PER_ELEMENT : d?.byteLength) || 0; if (b) { const w = bb.get(b) || 0; if (!w) M.nbuf++; M.buf += n - w; bb.set(b, n); up(); } return obd.call(this, t, d, u, ...r); };
  wrap('deleteBuffer', (g, [b]) => { if (b && bb.has(b)) { M.buf -= bb.get(b); M.nbuf--; bb.delete(b); } });
  const cur = (g, t) => g.getParameter(t === 3553 ? 32873 : t === 34067 || (t >= 34069 && t <= 34074) ? 34068 : t === 35866 ? 35869 : t === 32879 ? 32874 : 32873);
  const BPP = { 6408: 4, 32856: 4, 35907: 4, 34842: 8, 34836: 16, 6403: 1, 33321: 1, 33323: 2, 33325: 2, 33326: 4, 33327: 4, 33328: 8, 33189: 2, 33190: 4, 36012: 4, 35898: 4, 6407: 4, 32849: 4, 36208: 16, 35056: 4, 36013: 8 };
  const add = (g, t, k, n) => { const x = cur(g, t); if (!x) return; const m = bt.get(x) || (M.ntex++, new Map()); const w = m.get(k) || 0; m.set(k, n); M.tex += n - w; bt.set(x, m); up(); };
  const ot = P.texImage2D; P.texImage2D = function (...a) { let w, h; if (a.length >= 9) [w, h] = [a[3], a[4]]; else { const s = a[5]; w = s?.width || s?.videoWidth || 0; h = s?.height || 0; } add(this, a[0], a[0] + ':' + a[1], w * h * (BPP[a[2]] || 4)); return ot.apply(this, a); };
  wrap('texStorage2D', (g, [t, l, f, w, h]) => { let n = 0; for (let i = 0; i < l; i++) n += Math.max(1, w >> i) * Math.max(1, h >> i) * (BPP[f] || 4); add(g, t, 's', n * (t === 34067 ? 6 : 1)); });
  wrap('texStorage3D', (g, [t, l, f, w, h, d]) => { add(g, t, 's', w * h * d * (BPP[f] || 4) * 1.33); });
  wrap('generateMipmap', (g, [t]) => { const x = cur(g, t), m = x && bt.get(x); if (m && !m.has('s') && !m.has('mip')) { const b = m.get(t + ':0') || 0; m.set('mip', b / 3); M.tex += b / 3; up(); } });
  wrap('deleteTexture', (g, [x]) => { const m = x && bt.get(x); if (m) { for (const v of m.values()) M.tex -= v; M.ntex--; bt.delete(x); } });
  const rb = (g, n) => { const x = g.getParameter(36007); if (x) { M.rb += n - (br.get(x) || 0); br.set(x, n); up(); } };
  wrap('renderbufferStorage', (g, [, f, w, h]) => rb(g, w * h * (BPP[f] || 4))); wrap('renderbufferStorageMultisample', (g, [, s, f, w, h]) => rb(g, w * h * Math.max(1, s) * (BPP[f] || 4))); wrap('deleteRenderbuffer', (g, [x]) => { if (x && br.has(x)) { M.rb -= br.get(x); br.delete(x); } });
  const cs = new Set(), oc = document.createElement.bind(document); document.createElement = (n, o) => { const e = oc(n, o); if (String(n).toLowerCase() === 'canvas') { e.__by = (new Error().stack || '').split('\n').slice(2, 7).map((l) => (l.match(/([\w$.]+) ?\(?.*?\/(?:src|vendor)\/([\w\/.]+:\d+)/) || []).slice(1, 3).join('@')).filter(Boolean).join(' < '); cs.add(new WeakRef(e)); M.made = (M.made || 0) + 1; } return e; };
  if (window.OffscreenCanvas) { const O = OffscreenCanvas; window.OffscreenCanvas = class extends O { constructor(w, h) { super(w, h); this.__by = 'offscreen'; cs.add(new WeakRef(this)); } }; }
  M.list = () => [...cs].map((r) => r.deref()).filter(Boolean).map((c) => [c.width + 'x' + c.height, +(c.width * c.height * 4 / 1048576).toFixed(1), c.__by]);
  const tl = M.tlist = new Map(); wrap('texStorage2D', (g, [t, l, f, w, h]) => { const x = cur(g, t); if (x) tl.set(x, [w, h, l, f]); }); wrap('deleteTexture', (g, [x]) => tl.delete(x)); M.texs = () => { const o = {}; for (const [w, h, l, f] of tl.values()) { const k = `${w}x${h} m${l} f${f}`; o[k] = (o[k] || 0) + 1; } return o; };
  // what the screen itself costs: colour and depth for every sample of every live WebGL canvas
  const gls = new Set(), gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { const g = gc.call(this, t, o); if (g && /webgl/.test(t) && !g.__counted) { g.__counted = true; gls.add(new WeakRef(g)); } return g; };
  M.screens = () => { let n = 0; for (const r of gls) { const g = r.deref(); if (!g || g.isContextLost()) { gls.delete(r); continue; } const a = g.getContextAttributes() || {}; n += g.drawingBufferWidth * g.drawingBufferHeight * (a.antialias ? Math.max(4, g.getParameter(g.SAMPLES)) : 1) * 8; } return n; };
  M.canvases = () => { let n = 0, b = 0; for (const r of cs) { const c = r.deref(); if (!c) { cs.delete(r); continue; } n++; b += c.width * c.height * 4; } return [n, b]; };
})();

window.__cells = [];

window.__wasm = []; for (const n of ['instantiate', 'instantiateStreaming']) { const o = WebAssembly[n]; WebAssembly[n] = async function (...a) { const r = await o.apply(this, a); const e = (r.instance || r).exports; for (const k in e) if (e[k] instanceof WebAssembly.Memory) __wasm.push(e[k]); return r; }; }
window.__aud = [0, 0]; { const P = BaseAudioContext.prototype, o = P.createBuffer; P.createBuffer = function (c, n, r) { __aud[0]++; __aud[1] += c * n * 4; return o.call(this, c, n, r); }; }

window.__nodes = { ctx: 0, live: new Set(), lis: 0 }; { const P = BaseAudioContext.prototype; for (const n of Object.getOwnPropertyNames(P)) if (/^create/.test(n) && n !== 'createBuffer' && n !== 'createPeriodicWave') { const o = P[n]; P[n] = function (...a) { const r = o.apply(this, a); if (this instanceof AudioContext) { __nodes.live.add(new WeakRef(r)); } return r; }; } const A = window.AudioContext; window.AudioContext = class extends A { constructor(...a) { super(...a); __nodes.ctx++; } }; const O = window.OfflineAudioContext; window.OfflineAudioContext = class extends O { constructor(...a) { super(...a); __nodes.off = (__nodes.off || 0) + 1; __nodes.offB = (__nodes.offB || 0) + (a[0]?.length ? a[0].length * a[0].numberOfChannels : a[0] * a[1]) * 4; } }; }
__nodes.count = () => { for (const r of __nodes.live) if (!r.deref()) __nodes.live.delete(r); return __nodes.live.size; };
{ const a = EventTarget.prototype.addEventListener, r = EventTarget.prototype.removeEventListener; EventTarget.prototype.addEventListener = function (...x) { if (this === window || this === document) __nodes.lis++; return a.apply(this, x); }; EventTarget.prototype.removeEventListener = function (...x) { if (this === window || this === document) __nodes.lis--; return r.apply(this, x); }; }
