// Shared canvas atlas for every printed thing in the world: safety signs, room numbers, stencils, tags, labels, drawings on walls.
// All signs on one page share one material = one draw call.
import * as THREE from '../../vendor/three.js';
const SIZE = 2048;
export function createSigns(renderer) {
  const pages = []; const cache = new Map();
  function newPage() {
    const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d'); g.clearRect(0, 0, SIZE, SIZE);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.flipY = false;
    const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexColors: true });
    mat.name = 'signs' + pages.length; mat.userData.tile = 1; mat.userData.atlas = true;
    const p = { c, g, tex, mat, x: 0, y: 0, row: 0 }; pages.push(p); return p;
  }
  function alloc(w, h) {
    w = Math.min(SIZE, Math.ceil(w)) + 4; h = Math.min(SIZE, Math.ceil(h)) + 4;
    let p = pages[pages.length - 1] || newPage();
    if (p.x + w > SIZE) { p.x = 0; p.y += p.row; p.row = 0; }
    if (p.y + h > SIZE) p = newPage();
    const r = { p, x: p.x + 2, y: p.y + 2, w: w - 4, h: h - 4 }; p.x += w; p.row = Math.max(p.row, h); return r;
  }
  const wrap = (g, text, max) => { const out = []; for (const para of String(text).split('\n')) { let line = ''; for (const word of para.split(' ')) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > max && line) { out.push(line); line = word; } else line = t; } out.push(line); } return out; };
  return {
    pages,
    // draw(g, w, h) paints into a cell of w x h pixels. Returns {mat, uv:[u0,v0,u1,v1]}. key makes identical signs share a cell.
    custom(key, w, h, draw) {
      if (key && cache.has(key)) return cache.get(key);
      const r = alloc(w, h); const { g } = r.p; g.save(); g.translate(r.x, r.y); g.beginPath(); g.rect(0, 0, r.w, r.h); g.clip(); draw(g, r.w, r.h); g.restore(); r.p.tex.needsUpdate = true;
      const out = { mat: r.p.mat, uv: [r.x / SIZE, r.y / SIZE, (r.x + r.w) / SIZE, (r.y + r.h) / SIZE] }; if (key) cache.set(key, out); return out;
    },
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
