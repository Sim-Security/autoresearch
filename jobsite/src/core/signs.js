// Every printed thing in the world: safety signs, room numbers, stencils, tags, labels, drawings on walls.
// Prints share atlas pages; all signs on one page share one material = one draw call. A page is only a list of drawing instructions until the
// camera meets it: then it is painted on ONE shared scratch canvas, uploaded, and later thrown away again when nobody has looked at it for a while.
// Phones have very little picture memory, so never keep a canvas per page here.
import * as THREE from '../../vendor/three.js';
const TIERS = { low: { size: 1024, small: .62, large: .44, keep: 4 }, medium: { size: 1024, small: .85, large: .6, keep: 7 }, high: { size: 2048, small: 1, large: 1, keep: 6 } };
export function createSigns(renderer, tier) {
  const T = TIERS[tier] || TIERS.medium, SIZE = T.size, pages = [], groups = new Map(), papers = [], _v = new THREE.Vector3(); let now = 0, frame = 0;
  // Three sizes: full for prints within reach, half for across the yard, a quarter for the far side of the site
  function paper(level) { let q = papers[level]; if (!q) { const c = document.createElement('canvas'); c.width = c.height = SIZE >> level; const g = c.getContext('2d', { willReadFrequently: true }); if (!g) return null; q = papers[level] = { c, g }; } return q; }
  function newPage(group) {
    const tex = new THREE.Texture(); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.flipY = false;
    const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.05, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexColors: true });
    mat.name = 'signs' + pages.length; mat.userData.tile = 1; mat.userData.atlas = true;
    const p = { tex, mat, group, shelves: [], used: 0, ops: [], live: false, stale: false, level: 9, want: 9, seen: 0, paints: 0 }; mat.onBeforeRender = (r, scene, cam, geo, obj) => meet(p, cam, geo, obj); pages.push(p); return p;
  }
  // called for every draw of a page, just before its texture is bound
  function meet(p, cam, geo, obj) {
    p.seen = now; const spots = obj?.userData.spots; let d = 0;
    if (spots) { const { x, y, z } = cam.position; d = 1e9; for (let i = 0; i < spots.length; i += 3) { const a = spots[i] - x, b = spots[i + 1] - y, c = spots[i + 2] - z, q = a * a + b * b + c * c; if (q < d) d = q; } d = Math.sqrt(d); }
    else { const b = obj?.boundingSphere || (obj?.isInstancedMesh ? null : geo?.boundingSphere); if (b && b.radius < 1e4) d = _v.copy(b.center).applyMatrix4(obj.matrixWorld).distanceTo(cam.position) - b.radius; }
    const level = d < 7 ? 0 : d < 24 ? 1 : 2, calm = d < 5.5 ? 0 : d < 20 ? 1 : 2; if (calm < p.want) p.want = calm; if (!p.live || p.stale || level < p.level) paint(p, Math.min(level, p.live ? p.level : 9));
  }
  function paint(p, level) {
    const q = paper(level); if (!q) return; const g = q.g, z = 1 / (1 << level); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, SIZE, SIZE); g.setTransform(z, 0, 0, z, 0, 0);
    for (const o of p.ops) { g.save(); g.translate(o.x, o.y); g.beginPath(); g.rect(0, 0, o.rw, o.rh); g.clip(); g.scale(o.rw / o.w, o.rh / o.h); try { o.draw(g, o.w, o.h); } catch (e) { if (!o.bad) { o.bad = true; globalThis.__sim?.fault?.('sign ' + (o.key || ''), e); } } g.restore(); }
    if (p.live && p.level !== level) p.tex.dispose(); // a texture cannot change size in place
    p.tex.image = q.c; p.tex.needsUpdate = true; p.live = true; p.stale = false; p.level = level; p.paints++;
  }
  const drop = (p) => { p.tex.dispose(); p.live = false; p.level = 9; }, weight = (p) => (p.live ? 1 / (1 << (2 * p.level)) : 0);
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
    // once per frame. Now and then: pages only seen from further off go back to a smaller size, and pages nobody looks at are forgotten, oldest first
    sweep() {
      if (++frame % 20) return; const t = performance.now(), check = t - (this.last || 0) > 2500; now = t; if (!check) return; this.last = t; let held = 0; for (const p of pages) held += weight(p);
      if (held > T.keep * .6) for (const p of pages) if (p.live && p.want < 9 && p.want > p.level) { held -= weight(p); drop(p); }
      for (const p of pages) p.want = 9; if (held <= T.keep) return;
      for (const p of pages.filter((p) => p.live && t - p.seen > 4000).sort((a, b) => a.seen - b.seen)) { held -= weight(p); drop(p); if (held <= T.keep) break; }
    },
    stats: () => ({ pages: pages.length, live: pages.filter((p) => p.live).length, held: +pages.reduce((n, p) => n + weight(p), 0).toFixed(2), paints: pages.reduce((n, p) => n + p.paints, 0), prints: pages.reduce((n, p) => n + p.ops.length, 0) }),
    // Text sign. o: { text, head, bg, fg, headBg, headFg, border, align, font, px } sized w x h metres.
    text(o, wm, hm) {
      const ppm = Math.min(o.px || 220, 900 / Math.max(wm, hm)); const key = 't' + JSON.stringify([o, wm, hm]);
      let fit = null; return this.custom(key, wm * ppm, hm * ppm, (g, w, h) => {
        if (o.bg !== 'none') { g.fillStyle = o.bg || '#fff'; g.fillRect(0, 0, w, h); }
        let top = 0, headSize = 0; const pad = Math.max(3, h * .05);
        if (o.head) { const hh = h * (o.headH || .3); g.fillStyle = o.headBg || '#c8102e'; g.fillRect(0, 0, w, hh); g.fillStyle = o.headFg || '#fff'; let fs = fit?.head || hh * .72; g.font = `800 ${fs}px Barlow, Arial, sans-serif`; while (!fit && g.measureText(o.head).width > w - pad * 2 && fs > 5) { fs *= .93; g.font = `800 ${fs}px Barlow, Arial, sans-serif`; } headSize = fs; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.head, w / 2, hh / 2 + fs * .04); top = hh; }
        if (o.text != null) {
          const weight = o.weight || 700; let fs = fit?.fs || (h - top) * .7, lines = fit?.lines; const fam = o.font || 'Barlow, Arial, sans-serif';
          if (fit) g.font = `${weight} ${fs}px ${fam}`; else for (;;) { g.font = `${weight} ${fs}px ${fam}`; lines = wrap(g, o.text, w - pad * 2); if ((lines.length * fs * 1.12 <= h - top - pad && lines.every((l) => g.measureText(l).width <= w - pad * 2)) || fs < 5) break; fs *= .92; }
          fit = { fs, lines, head: headSize };
          g.fillStyle = o.fg || '#111'; g.textBaseline = 'middle'; const al = o.align || 'center'; g.textAlign = al; const x = al === 'center' ? w / 2 : al === 'right' ? w - pad : pad; const y0 = top + (h - top) / 2 - (lines.length - 1) * fs * .56;
          lines.forEach((l, i) => g.fillText(l, x, y0 + i * fs * 1.12));
        }
        if (o.border) { g.strokeStyle = o.border; g.lineWidth = Math.max(2, h * .03); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth); }
      });
    },
  };
}
