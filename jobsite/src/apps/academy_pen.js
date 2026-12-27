// The drafting kit behind every Academy diagram: pen helpers that return SVG strings, and `figure()`, which puts one
// diagram on the page with its controls, a live reading, and a numbered key. Tap a part or its key line: both light up.
import { h, icon } from '../ui/ui.js';

export const INK = '#15181a', INK2 = '#4b5157', INK3 = '#7b8288', LINE = '#d3d6d6', RED = '#d92b1c', BLUE = '#1d57cf', GREEN = '#1a8a4c', HL = '#ffe100', PAPER = '#fff', SHEET = '#f1f2f1';
const n1 = (v) => Math.round(v * 10) / 10;
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

let uid = 0;
export function createPen(sel) {
  const id = 'dg' + (++uid), url = (k) => `url(#${id}-${k})`;
  const attrs = (o = {}) => `fill="${o.f || 'none'}" stroke="${o.c || INK}" stroke-width="${o.w ?? 1.5}"${o.d ? ` stroke-dasharray="${o.d}"` : ''}${o.cap ? ` stroke-linecap="${o.cap}"` : ''}${o.op != null ? ` opacity="${o.op}"` : ''}${o.k ? ` class="${o.k}"` : ''}`;
  const p = {
    id, url,
    // Text. s size, w weight, a anchor, f colour, h true for the condensed heading face
    t: (x, y, s, o = {}) => `<text x="${n1(x)}" y="${n1(y)}" font-size="${o.s || 14}" font-weight="${o.w || 500}" fill="${o.f || INK}"${o.a ? ` text-anchor="${o.a}"` : ''}${o.h ? ' class="hd"' : ''}${o.r ? ` transform="rotate(${o.r} ${n1(x)} ${n1(y)})"` : ''}>${esc(s)}</text>`,
    tl: (x, y, lines, o = {}) => lines.map((l, i) => p.t(x, y + i * (o.lh || 16), l, o)).join(''),
    l: (x1, y1, x2, y2, o) => `<path d="M${n1(x1)} ${n1(y1)}L${n1(x2)} ${n1(y2)}" ${attrs(o)}/>`,
    r: (x, y, w, h_, o) => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(Math.max(0, w))}" height="${n1(Math.max(0, h_))}" ${attrs(o)}/>`,
    c: (x, y, r, o) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" ${attrs(o)}/>`,
    p: (d, o) => `<path d="${d}" stroke-linejoin="round" ${attrs(o)}/>`,
    // An arrow along a polyline of [x,y] points
    arrow(pts, o = {}) {
      const [a, b] = pts.slice(-2), an = Math.atan2(b[1] - a[1], b[0] - a[0]), s = o.head || 8, c = o.c || INK; const bx = b[0] - Math.cos(an) * s * .8, by = b[1] - Math.sin(an) * s * .8;
      const body = pts.slice(0, -1).map((q, i) => `${i ? 'L' : 'M'}${n1(q[0])} ${n1(q[1])}`).join('') + `L${n1(bx)} ${n1(by)}`, w = (t) => `${n1(b[0] - Math.cos(an + t) * s)} ${n1(b[1] - Math.sin(an + t) * s)}`;
      return p.p(body, { w: 1.8, ...o, f: 'none' }) + `<path d="M${n1(b[0])} ${n1(b[1])}L${w(.45)}L${w(-.45)}Z" fill="${c}"/>`;
    },
    // Dimension line with drafting ticks
    dim(x1, y1, x2, y2, label, o = {}) { const hor = Math.abs(y2 - y1) < Math.abs(x2 - x1), k = 4, c = o.c || INK2, tick = (x, y) => p.l(x - k, y + k, x + k, y - k, { c, w: 1.5 }); return p.l(x1, y1, x2, y2, { c, w: 1 }) + tick(x1, y1) + tick(x2, y2) + (label ? (hor ? p.t((x1 + x2) / 2, y1 - 5, label, { a: 'middle', s: 13, f: c, w: 600, ...o.text }) : p.t(x1 + 7, (y1 + y2) / 2 + 5, label, { s: 13, f: c, w: 600, ...o.text })) : ''); },
    // A tappable part. Shapes inside with k:'hl' take the highlighter when the part is selected.
    part: (k, inner) => `<g class="pt${sel === k ? ' on' : ''}" data-k="${k}">${inner}</g>`,
    // Numbered balloon with a leader to the thing it names
    num: (k, n, x, y, to) => `<g class="pt${sel === k ? ' on' : ''}" data-k="${k}">${to ? p.l(x, y, to[0], to[1], { w: 1.2 }) + p.c(to[0], to[1], 2.4, { f: INK, w: 0 }) : ''}${p.c(x, y, 11, { f: PAPER, w: 1.6, k: 'hl' })}${p.t(x, y + 4.8, n, { a: 'middle', s: 14, w: 700 })}<circle cx="${n1(x)}" cy="${n1(y)}" r="20" fill="transparent"/></g>`,
    box: (x, y, w, h_, lines, o = {}) => p.r(x, y, w, h_, { f: PAPER, w: 1.6, k: 'hl', ...o }) + p.tl(x + (o.pad ?? 8), y + h_ / 2 - ((lines.length - 1) * (o.lh || 16)) / 2 + 5, lines, { s: 14, w: 600, lh: o.lh, f: o.tf, ...o.text }),
    man: (x, y, s = 1, c = INK) => `<g transform="translate(${n1(x)} ${n1(y)}) scale(${s})"><path d="M-3 0l1-14h4l1 14M-5-22h10l1 11h-3l-1-6h-4l-1 6h-3z" fill="${c}"/><circle cx="0" cy="-27" r="3.700" fill="${c}"/><path d="M-5-28.500h10M-3.500-29a3.500 3.500 0 017 0" stroke="${c}" stroke-width="1.500" fill="${c}"/></g>`,
    defs: () => `<defs>
<pattern id="${id}-conc" width="22" height="18" patternUnits="userSpaceOnUse"><rect width="22" height="18" fill="#e4e6e5"/><path d="M4 5l3 4h-5zM15 12l4 1-3 3z" fill="none" stroke="#8d9498" stroke-width=".9"/><circle cx="13" cy="4" r=".9" fill="#8d9498"/><circle cx="6" cy="14" r=".9" fill="#8d9498"/></pattern>
<pattern id="${id}-earth" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#ece8e0"/><path d="M0 8l8-8M4 12L16 0M8 16l8-8" stroke="#a39a8a" stroke-width="1"/></pattern>
<pattern id="${id}-ins" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#f7f1da"/><path d="M0 12C0 4 6 4 6 0M6 12c0-8 6-8 6-12" fill="none" stroke="#a08d4a" stroke-width="1.100"/></pattern>
<pattern id="${id}-wool" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#dfe0dc"/><path d="M0 2q2 2 4 0t4 0M0 6q2 2 4 0t4 0" fill="none" stroke="#777e80" stroke-width=".9"/></pattern>
<pattern id="${id}-brick" width="26" height="16" patternUnits="userSpaceOnUse"><rect width="26" height="16" fill="#f0ddd4"/><path d="M0 0L26 16M-13 0L13 16M13 0L39 16" stroke="#b8705a" stroke-width="1"/></pattern>
<pattern id="${id}-diag" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v7" stroke="${INK3}" stroke-width="1.600"/></pattern>
<pattern id="${id}-red" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v8" stroke="${RED}" stroke-width="1.800" opacity=".55"/></pattern>
<pattern id="${id}-steel" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#fff"/><path d="M0 0v5M2 0v5" stroke="${INK2}" stroke-width=".8"/></pattern></defs>`,
  };
  return p;
}

const CSS = `
.dgm{margin:0;background:var(--paper);border:1.5px solid var(--ink);display:grid;grid-template-columns:minmax(0,1fr);align-content:start}
.dgm-sheet{padding:10px 8px 6px;max-width:560px;width:100%;margin:0 auto}
.dgm svg{display:block;width:100%;height:auto;font-family:var(--body);touch-action:manipulation}
.dgm svg .hd{font-family:var(--head)}
.dgm svg text{pointer-events:none}
.dgm .pt{cursor:pointer}.dgm .pt.on .hl{fill:var(--hl)}
.dgm-say{margin:0;padding:10px 14px;border-top:1px solid var(--line);font-size:16px;line-height:1.4;min-height:66px}
.dgm-say b{font-weight:700}.dgm-say.bad b{color:var(--red)}.dgm-say.good b{color:var(--green)}
.dgm-ctl{border-top:1px solid var(--line);padding:6px 14px 10px;display:grid;gap:4px}
.dgm [hidden]{display:none!important}
.dgm-seg{display:flex;border:1.5px solid var(--ink);margin:6px 0 2px;background:var(--paper)}
.dgm-seg button{flex:1 1 0;text-align:center!important;min-height:44px;padding:4px 4px;font-weight:600;font-size:15px;line-height:1.1;border-right:1px solid var(--ink)}.dgm-seg button:last-child{border-right:0}
.dgm-seg button[aria-pressed=true]{background:var(--ink);color:#fff}
.dgm-range label{display:flex;justify-content:space-between;gap:10px;font-size:15px;padding-top:4px}.dgm-range output{font-weight:700;white-space:nowrap}
.dgm-range input{-webkit-appearance:none;appearance:none;display:block;width:100%;height:44px;margin:-4px 0 -6px;background:none;cursor:pointer;touch-action:pan-y}
.dgm-range input::-webkit-slider-runnable-track{height:6px;background:linear-gradient(var(--ink),var(--ink)) 0/100% 2px no-repeat;background-position:center}
.dgm-range input::-moz-range-track{height:2px;background:var(--ink)}
.dgm-range input::-webkit-slider-thumb{-webkit-appearance:none;width:26px;height:32px;margin-top:-13px;border-radius:3px;background:var(--hl);border:2px solid var(--ink)}
.dgm-range input::-moz-range-thumb{width:22px;height:28px;border-radius:3px;background:var(--hl);border:2px solid var(--ink)}
.dgm-key{list-style:none;margin:0;padding:0;border-top:1.5px solid var(--ink)}
.dgm-key li{border-bottom:1px solid var(--line)}.dgm-key li:last-child{border-bottom:0}
.dgm-key button{width:100%;min-height:46px;display:grid;grid-template-columns:26px minmax(0,1fr) 20px;gap:10px;align-items:center;text-align:left;padding:6px 12px;font-weight:600;line-height:1.25}
.dgm-key button i{font:700 15px/22px var(--body);width:25px;height:25px;border:1.6px solid var(--ink);border-radius:50%;text-align:center}
.dgm-key button .ico{color:var(--ink-3);transition:transform .15s}.dgm-key li.on button .ico{transform:rotate(180deg)}
.dgm-key li.on button i{background:var(--hl)}
.dgm-key p{margin:0;padding:0 14px 12px 48px;line-height:1.42}
.dgm-key p+p{margin-top:-6px}
@media (min-width:820px){.dgm.side{grid-template-columns:minmax(0,1.15fr) minmax(280px,1fr)}.dgm.side .dgm-main{border-right:1.5px solid var(--ink)}.dgm.side .dgm-key{border-top:0;align-self:start}}
@media (min-width:640px) and (max-width:1100px) and (max-height:560px){.dgm.side{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.dgm.side .dgm-main{border-right:1.5px solid var(--ink)}.dgm.side .dgm-key{border-top:0;align-self:start}.dgm.side .dgm-sheet{max-width:400px}}`;
const CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

// d: a diagram definition (see academy_diagrams.js). o: { region, onPart(k), onTry() }
export function figure(d, o = {}) {
  if (!document.getElementById('css-dgm')) document.head.append(h('style', { id: 'css-dgm' }, CSS));
  const s = { ...(d.state || {}) }, ctx = { region: o.region || 'ca', get us() { return this.region === 'us'; } }; let sel = null;
  const sheet = h('div', { class: 'dgm-sheet' }), say = h('p', { class: 'dgm-say', 'aria-live': 'polite' }), ctl = h('div', { class: 'dgm-ctl' }), key = h('ol', { class: 'dgm-key' });
  const call = (f) => (typeof f === 'function' ? f(s, ctx) : f);
  const paint = () => { const p = createPen(sel); sheet.innerHTML = `<svg viewBox="0 0 ${d.w || 360} ${call(d.h)}" role="img" aria-label="${esc(d.title)}. ${esc(d.sub)}">${p.defs()}${d.draw(s, p, ctx)}</svg>`; };
  const read = () => { if (!d.say) return; const r = d.say(s, ctx), v = typeof r === 'string' ? { t: r } : r; say.className = 'dgm-say ' + (v.k || ''); const [head, ...rest] = v.t.split('|'); say.replaceChildren(...(rest.length ? [h('b', null, head + ' '), rest.join('|')] : [head])); };
  const keys = () => call(d.key) || [];
  const drawKey = () => key.replaceChildren(...keys().map((k, i) => { const on = sel === k.k; return h('li', { class: on ? 'on' : '' }, h('button', { type: 'button', 'aria-expanded': String(on), data: { key: k.k }, onClick: () => pick(on ? null : k.k) }, h('i', null, k.n || i + 1), h('span', null, k.t), h('span', { class: 'ico', style: { width: '20px', height: '20px' }, html: CHEV })), on && [].concat(k.p).map((t) => h('p', null, t))); }));
  const pick = (k, scroll) => { sel = k; paint(); drawKey(); if (k) { o.onPart?.(k); if (scroll) { const li = key.querySelector('li.on'); li?.scrollIntoView({ block: 'nearest', behavior: 'auto' }); } } };
  let tried = false; const changed = () => { if (!tried) { tried = true; o.onTry?.(); } paint(); read(); if (typeof d.key === 'function') drawKey(); };
  const controls = () => { const list = call(d.controls) || []; ctl.replaceChildren(...list.map((c) => {
    if (c.type === 'seg') return h('div', { class: 'dgm-seg', role: 'group', 'aria-label': c.label }, c.options.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(s[c.key] === v), data: { v }, onClick: () => { s[c.key] = v; c.onSet?.(s); controls(); changed(); } }, t)));
    const fmt = c.fmt || String, out = h('output', null, fmt(s[c.key], s)); const inp = h('input', { type: 'range', min: String(c.min), max: String(c.max), step: String(c.step || 1), value: String(s[c.key]), 'aria-label': c.label, data: { ctl: c.key }, onInput: () => { s[c.key] = Number(inp.value); out.textContent = fmt(s[c.key], s); changed(); } }); return h('div', { class: 'dgm-range' }, h('label', null, h('span', null, c.label), out), inp);
  })); ctl.hidden = !list.length; };
  sheet.addEventListener('click', (e) => { const g = e.target.closest('[data-k]'); if (g) pick(g.dataset.k === sel ? null : g.dataset.k, true); });
  controls(); paint(); read(); drawKey();
  const main = h('div', { class: 'dgm-main' }, sheet, d.say && say, ctl);
  return h('figure', { class: 'dgm side', data: { dgm: d.id } }, main, keys().length > 0 && key);
}
export { h, icon };
