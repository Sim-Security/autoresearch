// Every printed thing in the world: safety signs, room numbers, stencils, tags, labels, drawings on walls.
// Prints share atlas pages; all signs on one page share one material = one draw call. A page is only a list of drawing instructions until the
// camera meets it: then it is painted on ONE shared scratch canvas, uploaded, and later thrown away again when nobody has looked at it for a while.
// Phones have very little picture memory, so never keep a canvas per page here.
import * as THREE from '../../vendor/three.js';
const TIERS = { low: { size: 1024, small: .62, large: .44, keep: 5 }, medium: { size: 1024, small: .85, large: .6, keep: 9 }, high: { size: 2048, small: 1, large: 1, keep: 8 } };
export function createSigns(renderer, tier) {
  const T = TIERS[tier] || TIERS.medium, SIZE = T.size, pages = [], groups = new Map(); let frame = 0, scratch = null, G = null;
  function paper() { if (!scratch) { scratch = document.createElement('canvas'); scratch.width = scratch.height = SIZE; G = scratch.getContext('2d', { willReadFrequently: true }); } return G; }
  function newPage(group) {
    const tex = new THREE.Texture(); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.flipY = false;
    const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.05, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexColors: true });
    mat.name = 'signs' + pages.length; mat.userData.tile = 1; mat.userData.atlas = true;
    const p = { tex, mat, group, shelves: [], used: 0, ops: [], live: false, stale: false, seen: -1, paints: 0 }; mat.onBeforeRender = () => meet(p); pages.push(p); return p;
  }
  // called for every draw of a page, just before its texture is bound
  function meet(p) { p.seen = frame; if (!p.live || p.stale) paint(p); }
  function paint(p) {
    const g = paper(); if (!g) return; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, SIZE, SIZE);
    for (const o of p.ops) { g.save(); g.translate(o.x, o.y); g.beginPath(); g.rect(0, 0, o.rw, o.rh); g.clip(); g.scale(o.rw / o.w, o.rh / o.h); try { o.draw(g, o.w, o.h); } catch (e) { if (!o.bad) { o.bad = true; globalThis.__sim?.fault?.('sign ' + (o.key || ''), e); } } g.restore(); }
    p.tex.image = scratch; p.tex.needsUpdate = true; p.live = true; p.stale = false; p.paints++;
  }
  const drop = (p) => { p.tex.dispose(); p.live = false; };
  // shelves: each cell goes on the tightest shelf that has room, else a new shelf, else a new page of the same group
  function alloc(group, w, h) {
    let set = groups.get(group); if (!set) groups.set(group, set = { pages: [], cache: new Map() }); let best = null, bp = null;
    for (const p of set.pages) for (const s of p.shelves) if (s.h >= h && s.h <= h * 1.35 + 6 && s.x + w <= SIZE && (!best || s.h < best.h)) { best = s; bp = p; }
    if (!best) { bp = set.pages.find((p) => p.used + h <= SIZE); if (!bp) for (const p of set.pages) for (const s of p.shelves) if (s.h >= h && s.x + w <= SIZE && (!best || s.h < best.h)) { best = s; bp = p; } if (!bp) set.pages.push(bp = newPage(group)); if (!best) { best = { y: bp.used, h, x: 0 }; bp.used += h; bp.shelves.push(best); } }
    const r = { p: bp, x: best.x + 2, y: best.y + 2 }; best.x += w; return r;
  }
  const wrap = (g, text, max) => { const out = []; for (const para of String(text).split('\n')) { let line = ''; for (const word of para.split(' ')) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > max && line) { out.push(line); line = word; } else line = t; } out.push(line); } return out; };
  return {
    pages, size: SIZE,
    group: '', // zone being built: its prints share pages, so a floor you have left can be forgotten as a whole
    // draw(g, w, h) paints into a cell of w x h pixels. It runs later, and again whenever the page is needed after a break, so it must not depend on
    // anything that changes. Returns {mat, uv:[u0,v0,u1,v1]}. key makes identical signs share a cell.
    custom(key, w, h, draw) {
      const group = this.group || (globalThis.__sim?.ready ? 'late' : ''); const known = key && groups.get(group)?.cache.get(key); if (known) return known;
      const big = Math.max(w, h), k = Math.min(1, (SIZE - 8) / big, big <= 256 ? T.small : Math.max(T.large, 256 * T.small / big)), rw = Math.max(4, Math.ceil(w * k)), rh = Math.max(4, Math.ceil(h * k));
      const { p, x, y } = alloc(group, rw + 4, rh + 4); p.ops.push({ key, x, y, w, h, rw, rh, draw }); p.stale = p.live;
      const out = { mat: p.mat, uv: [x / SIZE, y / SIZE, (x + rw) / SIZE, (y + rh) / SIZE] }; if (key) groups.get(group).cache.set(key, out); return out;
    },
    // once per frame: forget pages nobody has looked at, oldest first, when more are held than the budget allows
    sweep() { frame++; if (frame % 90) return; let live = pages.filter((p) => p.live); if (live.length <= T.keep) return; live = live.filter((p) => frame - p.seen > 240).sort((a, b) => a.seen - b.seen).slice(0, live.length - T.keep); for (const p of live) drop(p); },
    stats: () => ({ pages: pages.length, live: pages.filter((p) => p.live).length, paints: pages.reduce((n, p) => n + p.paints, 0), prints: pages.reduce((n, p) => n + p.ops.length, 0) }),
    // Text sign. o: { text, head, bg, fg, headBg, headFg, border, align, font, px } sized w x h metres.
    text(o, wm, hm) {
      const ppm = Math.min(o.px || 220, 900 / Math.max(wm, hm)); const key = 't' + JSON.stringify([o, wm, hm]);
      return this.custom(key, wm * ppm, hm * ppm, (g, w, h) => {
        if (o.bg !== 'none') { g.fillStyle = o.bg || '#fff'; g.fillRect(0, 0, w, h); }
        let top = 0; const pad = Math.max(3, h * .05);
        if (o.head) { const hh = h * (o.headH || .3); g.fillStyle = o.headBg || '#c8102e'; g.fillRect(0, 0, w, hh); g.fillStyle = o.headFg || '#fff'; let fs = hh * .72; g.font = `800 ${fs}px Barlow, Arial, sans-serif`; while (g.measureText(o.head).width > w - pad * 2 && fs > 5) { fs *= .93; g.font = `800 ${fs}px Barlow, Arial, sans-serif`; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.head, w / 2, hh / 2 + fs * .04); top = hh; }
        if (o.text != null) {
          const weight = o.weight || 700; let fs = (h - top) * .7; let lines; const fam = o.font || 'Barlow, Arial, sans-serif';
          for (;;) { g.font = `${weight} ${fs}px ${fam}`; lines = wrap(g, o.text, w - pad * 2); if ((lines.length * fs * 1.12 <= h - top - pad && lines.every((l) => g.measureText(l).width <= w - pad * 2)) || fs < 5) break; fs *= .92; }
          g.fillStyle = o.fg || '#111'; g.textBaseline = 'middle'; const al = o.align || 'center'; g.textAlign = al; const x = al === 'center' ? w / 2 : al === 'right' ? w - pad : pad; const y0 = top + (h - top) / 2 - (lines.length - 1) * fs * .56;
          lines.forEach((l, i) => g.fillText(l, x, y0 + i * fs * 1.12));
        }
        if (o.border) { g.strokeStyle = o.border; g.lineWidth = Math.max(2, h * .03); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth); }
      });
    },
  };
}
