// Every printed thing in the world: safety signs, room numbers, stencils, tags, labels, drawings on walls.
// Prints share atlas pages; all signs on one page share one material = one draw call. A page is only a list of drawing instructions until the
// camera meets it. Then it is painted on ONE shared scratch canvas, a few milliseconds a frame and nearest page first, uploaded, and later forgotten
// again when nobody has looked at it for a while. Until its turn comes an unpainted page draws nothing. Phones have very little picture memory, so
// the pages held never add up to more than `keep` full ones, and there is never a canvas per page here.
import * as THREE from '../../vendor/three.js';
const TIERS = { low: { size: 1024, small: .62, large: .44, keep: 4 }, medium: { size: 1024, small: .85, large: .6, keep: 7 }, high: { size: 2048, small: 1, large: 1, keep: 6 } };
export function createSigns(renderer, tier) {
  const T = TIERS[tier] || TIERS.medium, SIZE = T.size, STEP = SIZE / 8, pages = [], groups = new Map(), _v = new THREE.Vector3(), _f = new THREE.Frustum(), _p = new THREE.Matrix4();
  let now = 0, last = 0, turn = -1, K = 500, frame = 0, paper = null, job = null, rev = 0, looks = -1;
  function newPage(group) {
    const tex = new THREE.Texture(); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.flipY = false;
    const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.05, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexColors: true });
    mat.name = 'signs' + pages.length; mat.userData.tile = 1; mat.userData.atlas = true;
    const p = { tex, mat, group, shelves: [], used: 0, ops: [], live: false, stale: false, prep: false, level: 9, rows: 0, want: 9, ask: 9, near: 0, relax: 9, wait: 0, drawn: -9, seen: 0, paints: 0 }; mat.onBeforeRender = (r, scene, cam, geo, obj) => meet(p, cam, geo, obj); pages.push(p); return p;
  }
  // ---- how sharp does a page have to be? ----
  // K = screen pixels one metre covers at one metre away. A print with t texels to the metre seen from d metres has t * d / K texels to the pixel at full size,
  // so a banner of 13 m keeps its sharper sizes much further out than a door number does.
  function closest(p, cam, geo, obj) { // smallest d * t of all prints in this mesh
    const { x, y, z } = cam.position, spots = obj.userData.spots; let best = 1e9;
    if (spots) { for (let i = 0; i < spots.length; i += 5) { const a = spots[i] - x, b = spots[i + 1] - y, c = spots[i + 2] - z, d = Math.max(.4, Math.sqrt(a * a + b * b + c * c) - spots[i + 3]), q = d * spots[i + 4]; if (q < best) best = q; if (d < p.near) p.near = d; } return best; }
    let d = 1e9; const t = geo.userData.texels || 150;
    if (obj.isInstancedMesh) { const m = obj.instanceMatrix.array; for (let i = 0, n = obj.count * 16; i < n; i += 16) { if (!m[i] && !m[i + 1] && !m[i + 2]) continue; const a = m[i + 12] - x, b = m[i + 13] - y, c = m[i + 14] - z, q = a * a + b * b + c * c; if (q < d) d = q; } d = Math.sqrt(d); }
    else if (obj.isSkinnedMesh) { for (const b of obj.skeleton.bones) d = Math.min(d, _v.setFromMatrixPosition(b.matrixWorld).distanceTo(cam.position)); d -= 1.5; }
    else { const b = geo.boundingSphere; d = b ? _v.copy(b.center).applyMatrix4(obj.matrixWorld).distanceTo(cam.position) - b.radius : 0; }
    d = Math.max(.4, d); if (d < p.near) p.near = d; return d * t;
  }
  // called for every draw of a page, just before its texture is bound
  function meet(p, cam, geo, obj) {
    if (api.hold) return;
    const first = mark(p, cam, geo, obj, renderer.info.render.frame);
    if (first && cam !== globalThis.__sim?.camera && (!p.live || p.stale || p.ask < p.level)) { job = null; if (begin(p, Math.min(p.ask, p.level))) { run(Infinity); finish(false); } } // a photo has no next frame to wait for: paint on the spot
  }
  function mark(p, cam, geo, obj, id) {
    if (id !== turn) { turn = id; const rt = renderer.getRenderTarget(); K = (rt ? rt.height : renderer.domElement.height) * cam.projectionMatrix.elements[5] / 2; }
    const first = p.drawn !== id; p.seen = now; if (first) { p.drawn = id; p.ask = 9; p.near = 1e9; } const r = closest(p, cam, geo, obj) / K, level = r < 1.8 ? 0 : r < 5 ? 1 : 2, calm = r < 2.4 ? 0 : r < 6.5 ? 1 : 2; if (level < p.ask) p.ask = level; if (calm < p.want) p.want = calm; return first;
  }
  // ---- painting ----
  const weigh = (rows, level) => rows / SIZE / (1 << (2 * level)), weight = (p) => (p.live ? weigh(p.rows, p.level) : 0), held = () => { let n = 0; for (const p of pages) n += weight(p); return n; };
  const drop = (p) => { p.tex.dispose(); p.tex.version = 0; p.live = false; p.level = 9; }; // version 0: three.js must not upload whatever is on the scratch canvas by then
  const rowsOf = (p) => Math.min(SIZE, Math.ceil(p.used / STEP) * STEP); // only the part of a page that is in use costs memory
  function begin(p, level) {
    if (!paper) { const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); if (!g) return false; paper = { c, g }; }
    const rows = rowsOf(p); paper.c.width = SIZE >> level; paper.c.height = rows >> level; job = { p, level, rows, i: 0, n: p.ops.length }; return true; // a new size also wipes the canvas
  }
  function run(until) {
    const { p, level } = job, g = paper.g, z = 1 / (1 << level);
    while (job.i < job.n) { const o = p.ops[job.i++]; g.setTransform(z, 0, 0, z, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.save(); g.translate(o.x, o.y); g.beginPath(); g.rect(0, 0, o.rw, o.rh); g.clip(); g.scale(o.rw / o.w, o.rh / o.h); try { o.draw(g, o.w, o.h); } catch (e) { for (let k = 0; k < 6; k++) g.restore(); if (!o.bad) { o.bad = true; globalThis.__sim?.fault?.('sign ' + (o.key || ''), e); } } g.restore(); if (performance.now() > until) break; }
    return job.i >= job.n;
  }
  function finish(upload) {
    const { p, level, rows, n } = job; job = null; if (p.live && (p.level !== level || p.rows !== rows)) p.tex.dispose(); // a texture cannot change size in place
    p.tex.image = paper.c; p.tex.repeat.set(1, SIZE / rows); p.tex.needsUpdate = true; if (upload) renderer.initTexture(p.tex); p.live = true; p.stale = p.ops.length > n; p.prep = false; p.level = level; p.rows = rows; p.relax = 9; p.paints++;
  }
  // The sharpest size that fits under the limit. Pages out of sight make room, the longest unseen first; a page that only wants to be sharper leaves alone what was seen a moment ago
  function grant(p, level) {
    const all = held() - weight(p), rows = rowsOf(p), out = pages.filter((q) => q.live && q !== p && q.drawn !== turn && (!p.live || now - q.seen > 1500)).sort((a, b) => a.seen - b.seen);
    for (let L = level; L < 2; L++) { let over = all + weigh(rows, L) - T.keep; let k = 0; while (over > 0 && k < out.length) over -= weight(out[k++]); if (over <= 0) { for (let i = 0; i < k; i++) drop(out[i]); return L; } }
    let over = all + weigh(rows, 2) - T.keep; for (const q of out) { if (over <= 0) break; over -= weight(q); drop(q); } return 2;
  }
  function next() {
    let best = null, rank = 1e9; for (const p of pages) { if (!p.ops.length) continue; let r; if (p.drawn === turn) { if (!p.live) r = p.near; else if (p.stale) r = 1e3 + p.near; else if (p.ask < p.level && now > p.wait) r = 2e3 + p.near; else if (p.relax < 9 && p.relax > p.level) r = 5e3; else continue; } else if (p.prep && !p.live) r = 4e3; else continue; if (r < rank) { rank = r; best = p; } }
    if (!best) return false; const p = best, seen = p.drawn === turn;
    if (!seen) return begin(p, 2); if (rank === 5e3) return begin(p, p.relax); const L = grant(p, p.live && !p.stale ? p.ask : Math.min(p.ask, p.level)); if (p.live && !p.stale && L >= p.level) { p.wait = now + 800; return next(); } return begin(p, L);
  }
  // ---- layout ----
  // shelves: each cell goes on the tightest shelf that has room, else a new shelf, else a new page of the same group
  function alloc(group, w, h) {
    let set = groups.get(group); if (!set) groups.set(group, set = { pages: [], cache: new Map() }); let best = null, bp = null;
    for (const p of set.pages) for (const s of p.shelves) if (s.h >= h && s.h <= h * 1.35 + 6 && s.x + w <= SIZE && (!best || s.h < best.h)) { best = s; bp = p; }
    if (!best) { bp = set.pages.find((p) => p.used + h <= SIZE); if (!bp) for (const p of set.pages) for (const s of p.shelves) if (s.h >= h && s.x + w <= SIZE && (!best || s.h < best.h)) { best = s; bp = p; } if (!bp) set.pages.push(bp = newPage(group)); if (!best) { best = { y: bp.used, h, x: 0 }; bp.used += h; bp.shelves.push(best); } }
    const r = { p: bp, x: best.x + 2, y: best.y + 2 }; best.x += w; return r;
  }
  // Word widths scale with the letter height, so every word is measured once, at 100 px, and the right size is found by arithmetic
  const fonts = new Map(), font = (weight, px, fam) => `${weight} ${px}px ${fam}`;
  function ruler(g, weight, fam) { const k = weight + fam; let m = fonts.get(k); if (!m) fonts.set(k, m = new Map()); return (s) => { let w = m.get(s); if (w === undefined) { g.font = font(weight, 100, fam); w = g.measureText(s).width / 100; m.set(s, w); } return w; }; }
  function layout(text, size, max, width) { const lines = [], gap = width(' '); let wide = 0; for (const para of String(text).split('\n')) { let line = '', w = 0; for (const word of para.split(' ')) { const k = width(word), t = line ? w + gap + k : k; if (line && t * size > max) { lines.push(line); if (w > wide) wide = w; line = word; w = k; } else { line = line ? line + ' ' + word : word; w = t; } } lines.push(line); if (w > wide) wide = w; } return { lines, wide: wide * size }; }
  // Lettering painted before the web font arrived is painted once more when it is there
  try { document.fonts.addEventListener('loadingdone', (e) => { if (e.fontfaces?.length && !e.fontfaces.some((f) => /barlow/i.test(f.family))) return; rev++; fonts.clear(); for (const p of pages) if (p.live) p.stale = true; if (job) job = null; }); } catch { /* no font loading events here */ }
  const api = {
    pages, size: SIZE, keep: T.keep, hold: false, // hold: something is only being warmed up, nobody is looking
    group: '', // zone being built: its prints share pages, so a floor you have left can be forgotten as a whole
    // draw(g, w, h) paints into a cell of w x h pixels. It runs later, and again whenever the page is needed after a break, so it must not depend on
    // anything that changes. Returns {mat, uv:[u0,v0,u1,v1]}. key makes identical signs share a cell.
    custom(key, w, h, draw) {
      const group = this.group || (globalThis.__sim?.ready ? 'late' : ''); const known = key && groups.get(group)?.cache.get(key); if (known) return known;
      const big = Math.max(w, h), k = Math.min(1, (SIZE - 8) / big, big <= 256 ? T.small : Math.max(T.large, 256 * T.small / big)), rw = Math.max(4, Math.ceil(w * k)), rh = Math.max(4, Math.ceil(h * k));
      const { p, x, y } = alloc(group, rw + 4, rh + 4); p.ops.push({ key, x, y, w, h, rw, rh, draw }); p.stale = p.live;
      const out = { mat: p.mat, uv: [x / SIZE, y / SIZE, (x + rw) / SIZE, (y + rh) / SIZE] }; if (key) groups.get(group).cache.set(key, out); return out;
    },
    // Paint for about `ms` milliseconds: called once per drawn frame. Returns true while there is more to do
    work(ms) {
      now = performance.now(); const until = now + ms; for (;;) { if (!job && !next()) return false; const from = performance.now(); if (from > until && from > now + 1) return true; if (run(until)) { if (performance.now() > now + ms * .6 && job.n > 2 && !job.held) { job.held = true; return true; } finish(true); } else return true; } // the upload is the heaviest single step: give it a fresh frame when this one is spent
    },
    // everything this view needs, at once and before it is drawn: for tools that jump somewhere and look at one frame
    look(scene, cam) { looks--; cam.updateMatrixWorld(); _f.setFromProjectionMatrix(_p.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); scene.traverseVisible((o) => { const m = o.material; if (!m?.userData?.atlas || (o.frustumCulled && !_f.intersectsObject(o))) return; const p = pages.find((q) => q.tex === m.map); if (p) mark(p, cam, o.geometry, o, looks); }); while (api.work(1e6)); },
    // a floor is about to be entered: small versions of its pages first, so that nothing is blank on arrival
    prepare(group) { for (const p of groups.get(group)?.pages || []) if (!p.live) p.prep = true; }, prepared: (group) => !(groups.get(group)?.pages || []).some((p) => p.prep && !p.live),
    // once per frame. Now and then: pages only seen from further off go back to a smaller size, and pages nobody looks at are forgotten, oldest first
    sweep() {
      if (++frame % 20) return; const t = performance.now(), check = t - last > 2500; now = t; if (!check) return; last = t; let n = held();
      if (n > T.keep * .6) for (const p of pages) if (p.live && p.want < 9 && p.want > p.level) p.relax = p.want;
      for (const p of pages) p.want = 9; for (const p of pages.filter((p) => p.live && t - p.seen > (n > T.keep ? 4000 : 45000)).sort((a, b) => a.seen - b.seen)) { if (n <= T.keep * .5) break; n -= weight(p); drop(p); }
    },
    stats: () => ({ pages: pages.length, live: pages.filter((p) => p.live).length, held: +held().toFixed(2), keep: T.keep, paints: pages.reduce((n, p) => n + p.paints, 0), prints: pages.reduce((n, p) => n + p.ops.length, 0), waiting: pages.filter((p) => p.drawn === turn && (!p.live || p.stale)).length }),
    // Text sign. o: { text, head, bg, fg, headBg, headFg, border, align, font, px } sized w x h metres.
    text(o, wm, hm) {
      const ppm = Math.min(o.px || 220, 900 / Math.max(wm, hm)); const key = 't' + JSON.stringify([o, wm, hm]);
      let fit = null; return this.custom(key, wm * ppm, hm * ppm, (g, w, h) => {
        if (o.bg !== 'none') { g.fillStyle = o.bg || '#fff'; g.fillRect(0, 0, w, h); }
        if (fit?.rev !== rev) fit = null; let top = 0, headSize = fit?.head || 0; const pad = Math.max(3, h * .05), HEAD = 'Barlow, Arial, sans-serif';
        if (o.head) { const hh = h * (o.headH || .3); g.fillStyle = o.headBg || '#c8102e'; g.fillRect(0, 0, w, hh); g.fillStyle = o.headFg || '#fff'; if (!headSize) { headSize = hh * .72; const wide = ruler(g, 800, HEAD)(o.head); while (wide * headSize > w - pad * 2 && headSize > 5) headSize *= .93; } g.font = font(800, headSize, HEAD); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.head, w / 2, hh / 2 + headSize * .04); top = hh; }
        if (o.text != null) {
          const weight = o.weight || 700, fam = o.font || HEAD; let fs = fit?.fs || (h - top) * .7, lines = fit?.lines;
          if (!lines) { const width = ruler(g, weight, fam); for (;;) { const r = layout(o.text, fs, w - pad * 2, width); lines = r.lines; if ((lines.length * fs * 1.12 <= h - top - pad && r.wide <= w - pad * 2) || fs < 5) break; fs *= .92; } }
          fit = { fs, lines, head: headSize, rev }; g.font = font(weight, fs, fam);
          g.fillStyle = o.fg || '#111'; g.textBaseline = 'middle'; const al = o.align || 'center'; g.textAlign = al; const x = al === 'center' ? w / 2 : al === 'right' ? w - pad : pad; const y0 = top + (h - top) / 2 - (lines.length - 1) * fs * .56;
          lines.forEach((l, i) => g.fillText(l, x, y0 + i * fs * 1.12));
        }
        if (o.border) { g.strokeStyle = o.border; g.lineWidth = Math.max(2, h * .03); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth); }
      });
    },
  };
  return api;
}
