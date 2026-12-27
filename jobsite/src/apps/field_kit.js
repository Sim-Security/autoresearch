// Shared pieces for the Field office sheets: page frame, title block, review stamp, steppers, conversations, drag helper, time board.
// Pure helpers at the top have no DOM so tests can import them.
export const clock = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;
export const num = (n, d = 0) => Number(n).toLocaleString('en-CA', { minimumFractionDigits: d, maximumFractionDigits: d });
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const span = (min) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`; };
export const verdictOf = (score) => score >= 90 ? { t: 'Approved', c: 'ok' } : score >= 70 ? { t: 'Approved as noted', c: 'noted' } : { t: 'Revise and resubmit', c: 'no' };
const HAT = { gc: '#ffffff', safety: '#2f9e57', mep: '#2f6fe0', concrete: '#ffd21f', crane: '#ff7a1a', steel: '#7a4b26', fire: '#d92b1c', interiors: '#8b9399', guest: '#2b2f33' };
export const PEOPLE = {
  ray: ['Ray Delacroix', 'General superintendent', 'gc'], noor: ['Noor Haddad', 'Assistant superintendent, interiors', 'gc'], mateo: ['Mateo Silva', 'Field coordinator', 'gc'], jun: ['Jun Park', 'Project coordinator', 'gc'], lena: ['Lena Kowalski', 'Quality coordinator', 'gc'], bea: ['Bea Lindqvist', 'Field engineer, survey', 'gc'], grace: ['Grace Mbeki', 'Project scheduler', 'gc'], dana: ['Dana Whitlock', 'Project manager', 'gc'], ife: ['Ife Adeyemi', 'HSE coordinator', 'safety'], omar: ['Omar Reyes', 'First aid and gate', 'safety'],
  luis: ['Luis Ortega', 'Stonepath Concrete', 'concrete'], kofi: ['Kofi Mensah', 'Ironleaf Reinforcing', 'concrete'], ana: ['Ana Duarte', 'Clearline Glazing', 'interiors'], jo: ['Jo Lafleur', 'Redhawk Steel Erectors', 'steel'], ben: ['Ben Achterberg', 'Northfork Mechanical', 'mep'], tasha: ['Tasha Greene', 'Plumbline Interiors', 'interiors'], ola: ['Ola Nilsen', 'Embergard', 'fire'], walt: ['Walt Jennings', 'Tower crane operator', 'crane'], tess: ['Tess Boudreau', 'Lead rigger', 'crane'], sunny: ['Sunny Gill', 'Voltline Electric', 'mep'], ruth: ['Ruth Calloway', 'Owner, project director', 'guest'], lab: ['Lab technician', 'Independent testing lab', 'guest'],
};
const NS = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs || {}) { const v = attrs[k]; if (v == null || v === false) continue; if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v); else el.setAttribute(k, v); }
  const add = (c) => { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(add); else el.append(c.nodeType ? c : document.createTextNode(String(c))); }; kids.forEach(add); return el;
}
// A redline revision cloud around a box, in the units of the drawing it sits on.
export function cloudPath(x0, y0, x1, y1, r) {
  const arcs = (ax, ay, bx, by) => { const len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(len / (r * 1.7))); let s = ''; for (let i = 1; i <= n; i++) s += `A${r} ${r} 0 0 1 ${(ax + (bx - ax) * i / n).toFixed(2)} ${(ay + (by - ay) * i / n).toFixed(2)}`; return s; };
  return `M${x0} ${y0}${arcs(x0, y0, x1, y0)}${arcs(x1, y0, x1, y1)}${arcs(x1, y1, x0, y1)}${arcs(x0, y1, x0, y0)}Z`;
}
// Pointer drag with a tap fallback. h = {start, move, end, cancel, tap}. The element keeps the pointer, so it works outside its own box.
export function draggable(el, hs, slop = 6) {
  el.addEventListener('pointerdown', (e) => {
    if (e.button) return; const x0 = e.clientX, y0 = e.clientY; let on = false; const id = e.pointerId;
    const move = (ev) => { if (ev.pointerId !== id) return; if (!on && Math.hypot(ev.clientX - x0, ev.clientY - y0) > slop) { on = hs.start?.(e) !== false; if (on) { try { el.setPointerCapture(id); } catch { /* pointer already gone */ } } } if (on) { ev.preventDefault(); hs.move?.(ev); } };
    const done = (ev) => { if (ev.pointerId !== id) return; removeEventListener('pointermove', move); removeEventListener('pointerup', done); removeEventListener('pointercancel', done); if (ev.type === 'pointercancel') { if (on) hs.cancel?.(ev); } else if (on) hs.end?.(ev); else hs.tap?.(ev); };
    addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', done); addEventListener('pointercancel', done);
  });
}
export function createFieldKit(sim) {
  const { h, icon } = sim.ui;
  const hat = (kind, size = 30) => svg('svg', { viewBox: '0 0 24 18', width: size, height: size * .75, class: 'fo-hat', 'aria-hidden': 'true' }, svg('path', { d: 'M4 14V11a8 8 0 0116 0v3z', fill: HAT[kind] || HAT.gc, stroke: '#15181a', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }), svg('path', { d: 'M10 8.500V3.500h4v5M2 14.500h20', fill: 'none', stroke: '#15181a', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
  const mark = (v) => svg('svg', { viewBox: '0 0 24 24', class: 'fo-mark ' + (v === true ? 'ok' : v === 'part' ? 'part' : 'no'), width: 26, height: 26, 'aria-label': v === true ? 'Right' : v === 'part' ? 'Partly right' : 'Wrong' }, svg('path', { d: v === true ? 'M4 13.500c2 1.500 3.500 3.500 4.500 6C11 13 15 7.500 21 4' : v === 'part' ? 'M4 14c3-5 5-5 8-2s5 3 8-2' : 'M5 5c4 5 9 10 14 14M19 5C14 9 9 14 5 19' }));
  const k = {
    h, icon, svg, hat, mark, sim,
    btn: (label, onClick, kind = 'plain', ic) => h('button', { class: 'btn btn-' + kind, type: 'button', onClick }, ic && icon(ic, 18), label),
    // A document sheet with a drawing-style title block.
    sheet: (o, ...kids) => h('article', { class: 'fo-sheet' + (o.cls ? ' ' + o.cls : '') }, h('header', { class: 'fo-tb' }, h('div', { class: 'fo-tb-t' }, h('h2', null, o.title), o.sub && h('p', null, o.sub)), o.no && h('div', { class: 'fo-tb-n' }, h('small', null, o.noLabel || 'Sheet'), h('b', null, o.no))), ...kids),
    p: (t, cls) => h('p', { class: cls || null }, t),
    note: (t, who) => h('p', { class: 'fo-note' }, who && h('b', null, who + ': '), t),
    // key/value strip like the cells of a title block
    cells: (list) => h('dl', { class: 'fo-cells' }, list.filter(Boolean).map(([a, b, warn]) => h('div', { class: warn ? 'warn' : null }, h('dt', null, a), h('dd', null, b)))),
    person: (id, extra) => { const p = PEOPLE[id]; return h('div', { class: 'fo-person' }, hat(p[2]), h('div', null, h('b', null, p[0]), h('small', null, extra || p[1]))); },
    steps: (labels, cur, jump) => h('ol', { class: 'fo-steps' }, labels.map((l, i) => h('li', { class: i < cur ? 'done' : i === cur ? 'cur' : null }, h('button', { type: 'button', disabled: !(jump && i < cur), 'aria-label': `Step ${i + 1}, ${l}`, onClick: () => jump?.(i) }, h('i', null, i < cur ? '\u2713' : i + 1), h('span', null, l))))),
    // single choice list; calls onPick(index)
    radios(options, value, onPick) { const el = h('div', { class: 'fo-radios', role: 'radiogroup' }); const draw = (v) => el.replaceChildren(...options.map((o, i) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(i === v), class: 'fo-radio' + (i === v ? ' on' : ''), onClick: () => { draw(i); onPick(i); } }, h('i'), h('span', null, o)))); draw(value); return el; },
    chips(options, value, onPick, cls = '') { const el = h('div', { class: 'fo-chips ' + cls, role: 'radiogroup' }); const draw = (v) => el.replaceChildren(...options.map((o, i) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(i === v), class: 'fo-chip' + (i === v ? ' on' : ''), onClick: () => { draw(i); onPick(i); } }, o))); draw(value); return el; },
    stepper(value, { min = 0, max = 999, step = 1, unit = '', label = '', fmt }, onChange) { let v = value; const out = h('output', null); const draw = () => { out.textContent = (fmt ? fmt(v) : num(v, step % 1 ? 1 : 0)) + (unit ? ' ' + unit : ''); }; const go = (d) => { v = clamp(+(v + d).toFixed(2), min, max); draw(); onChange(v); }; const mk = (d, ic) => { const b = h('button', { type: 'button', 'aria-label': (d < 0 ? 'Less ' : 'More ') + label }, icon(ic, 20)); let t = 0, r = 0; const stop = () => { clearTimeout(t); clearInterval(r); }; b.addEventListener('pointerdown', () => { stop(); t = setTimeout(() => { r = setInterval(() => go(d), 70); }, 420); }); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, stop); b.addEventListener('click', () => go(d)); return b; }; draw(); const el = h('div', { class: 'fo-stepper' }, mk(-step, 'minus'), out, mk(step, 'plus')); el.set = (x) => { v = x; draw(); }; return el; },
    slider(label, value, { min, max, step = 1, fmt }, onInput) { const out = h('output', null, fmt(value)); const inp = h('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value), 'aria-label': label }); inp.value = value; inp.addEventListener('input', () => { out.textContent = fmt(+inp.value); onInput(+inp.value); }); return h('label', { class: 'fo-slider' }, h('span', null, label, out), inp); },
    // Marked-up review: score stamp plus a ticked or crossed line for every point, with the reason.
    review({ title, score, summary, lines, kids }) {
      const v = verdictOf(score); return h('article', { class: 'fo-sheet fo-review' }, h('header', { class: 'fo-review-h' }, h('div', null, h('h2', null, title), summary && h('p', null, summary)), h('div', { class: 'fo-stamp ' + v.c, role: 'img', 'aria-label': `${v.t}, ${score} out of 100` }, h('b', null, v.t), h('span', null, score + ' / 100'))),
        lines && h('ul', { class: 'fo-lines' }, lines.map((l) => h('li', null, mark(l.ok), h('div', null, h('b', null, l.t), l.quote && h('q', null, l.quote), l.why && h('p', null, l.why))))), kids);
    },
    // One conversation at a time. list:[{who, text, options:[{t, s:0..1, re:'reply', why, fx}]}]; done(results[])
    talk(host, list, done, after) {
      const res = []; const run = (i) => {
        const s = list[i]; const opts = h('div', { class: 'fo-replies' }); const box = h('div', { class: 'fo-talk' }, k.person(s.who, s.role), s.kids, h('blockquote', null, s.text), opts);
        opts.append(...s.options.map((o) => h('button', { type: 'button', class: 'fo-reply', onClick: () => {
          res.push({ s: o.s, o, step: s }); const best = s.options.reduce((a, b) => b.s > a.s ? b : a); k.fx(o.fx);
          opts.replaceChildren(h('div', { class: 'fo-said' }, h('p', null, o.t)), h('div', { class: 'fo-after' }, mark(o.s >= .9 ? true : o.s >= .4 ? 'part' : false), h('div', null, o.re && h('p', null, o.re), h('p', { class: 'fo-why' }, o.why), o !== best && o.s < .9 && h('p', { class: 'fo-why' }, h('b', null, 'Stronger answer: '), best.t))), k.btn(i + 1 < list.length ? 'Next' : (after || 'Carry on'), () => { if (i + 1 < list.length) run(i + 1); else done(res); }, 'primary'));
          opts.lastChild.scrollIntoView?.({ block: 'nearest' });
        } }, o.t)));
        host.replaceChildren(h('p', { class: 'fo-count' }, `${i + 1} of ${list.length}`), box); host.closest('.fo-scroll')?.scrollTo?.(0, 0);
      }; run(0);
    },
    // Something wider than the phone: it slides, and a faded edge says so while there is more to see
    xs(child) { const s = h('div', { class: 'fo-xs' }, child), w = h('div', { class: 'fo-xw' }, s), see = () => w.classList.toggle('more', s.scrollWidth - s.clientWidth - s.scrollLeft > 6); s.addEventListener('scroll', see, { passive: true }); new ResizeObserver(see).observe(s); return w; },
    // A strip of chips that all fit does not have to slide, so a finger may pull them any way at once
    still: (tray) => requestAnimationFrame(() => tray.classList.toggle('still', tray.scrollWidth <= tray.clientWidth + 1)),
    fxOn: true, fx(fx) { if (!fx || !k.fxOn) return; for (const key in fx) sim.score?.kpi?.(key, fx[key], 'Field office decision'); },
    timeBoard: (o) => timeBoard(k, o),
  };
  return k;
}
// Vertical time grid with lanes. Blocks can be dragged, or tapped and then dropped with a second tap.
// o: {lanes:[{id,name,sub}], t0, t1, step, rowH, items:[{id,label,sub,dur,cls}], pos:{id:{lane,t}}, locks:[{lane,from,to,label,kind}], hours(t)->text, onChange(), onSelect(item|null), trayLabel, durIn(item,lane)}
function timeBoard(k, o) {
  const { h } = k; const rowH = o.rowH || 15, H = (o.t1 - o.t0) / o.step * rowH; const y = (t) => (t - o.t0) / o.step * rowH; const dur = (it, lane) => o.durIn?.(it, lane) ?? it.dur; let sel = null;
  const tray = h('div', { class: 'fo-tray' }); const cols = new Map(); const wrap = h('div', { class: 'fo-gridwrap' }); const grid = h('div', { class: 'fo-grid', style: { gridTemplateColumns: `${o.gutter || 52}px repeat(${o.lanes.length}, minmax(0,1fr))` } });
  grid.append(h('div', { class: 'fo-gh fo-gh0' }, o.gutterLabel || ''), ...o.lanes.map((l) => h('div', { class: 'fo-gh' }, h('b', null, l.name), l.sub && h('small', null, l.sub))));
  const gut = h('div', { class: 'fo-gut', style: { height: H + 'px' } }); for (let t = o.t0; t < o.t1; t += 60) gut.append(h('span', { style: { top: y(t) + 'px' } }, clock(t), o.hours && h('small', { class: o.hours(t).c || null }, o.hours(t).t))); grid.append(gut);
  for (const l of o.lanes) { const c = h('div', { class: 'fo-lane', data: { lane: l.id }, style: { height: H + 'px', '--hour': 60 / o.step * rowH + 'px' } }); cols.set(l.id, c); grid.append(c); draggable(c, { tap: (e) => { if (sel && !e.target.closest('.fo-block')) putAt(l.id, e.clientY); } }); }
  wrap.append(grid); const snap = (py) => o.t0 + Math.round((py - rowH / 2) / rowH) * o.step;
  // Where a tap puts the block in hand: right behind the block that was tapped or that ended less than 20 minutes before, otherwise in the row under the finger.
  const putAt = (lane, clientY) => {
    const py = clientY - cols.get(lane).getBoundingClientRect().top, raw = o.t0 + py / rowH * o.step; let t = snap(py), near = -1;
    for (const it of o.items) { const p = o.pos[it.id]; if (!p || p.lane !== lane || it.id === sel) continue; const end = p.t + dur(it, lane); if (raw >= p.t && raw < end) { t = end; break; } if (raw >= end && raw < end + 20 && end > near) t = near = end; }
    place(sel, lane, t);
  };
  const place = (id, lane, t) => { const it = o.items.find((i) => i.id === id); if (lane == null) delete o.pos[id]; else o.pos[id] = { lane, t: clamp(t, o.t0, o.t1 - dur(it, lane)) }; select(null); o.onChange?.(id); draw(); };
  const select = (id) => { sel = id; o.onSelect?.(o.items.find((i) => i.id === id) || null); for (const b of el.querySelectorAll('.fo-block')) b.classList.toggle('sel', b.dataset.id === id); el.classList.toggle('placing', !!id); el.classList.toggle('fresh', !!id && !o.pos[id]); };
  const block = (it, placed) => {
    const p = o.pos[it.id], d = dur(it, p?.lane), flag = placed && o.flag?.(it.id); const el = h('button', { type: 'button', class: `fo-block ${it.cls || ''}${placed ? '' : ' loose'}${flag ? ' bad' : ''}${placed && d / o.step * rowH < 40 ? ' thin' : ''}${it.id === sel ? ' sel' : ''}`, data: { id: it.id }, style: placed ? { top: y(p.t) + 1 + 'px', height: d / o.step * rowH - 2 + 'px' } : null }, h('b', null, placed && it.short || it.label), h('small', null, placed ? d < 45 ? clock(p.t) : `${clock(p.t)} to ${clock(p.t + d)}` : it.sub || span(d)));
    let ghost, dx, dy, raf, last; const at = (e) => { for (const [id, c] of cols) { const r = c.getBoundingClientRect(), w = wrap.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX < r.right && e.clientY > w.top) return { lane: id, t: clamp(snap(e.clientY - dy - r.top + rowH / 2), o.t0, o.t1 - dur(it, id)) }; } return null; };
    const hint = h('div', { class: 'fo-drop' }); const paint = () => { const s = at(last); if (!s) { hint.remove(); return; } hint.style.top = y(s.t) + 'px'; hint.style.height = dur(it, s.lane) / o.step * rowH + 'px'; hint.textContent = clock(s.t); cols.get(s.lane).append(hint); };
    draggable(el, {
      // A finger that lands just beside a block is handed to it by the browser. With another block in hand that tap means the free time, not this block
      tap: (e) => { const r = el.getBoundingClientRect(), lane = o.pos[it.id]?.lane; if (sel && sel !== it.id && lane && (e.clientY < r.top || e.clientY > r.bottom)) putAt(lane, e.clientY); else select(sel === it.id ? null : it.id); },
      start: (e) => { const r = el.getBoundingClientRect(); dx = e.clientX - r.left; dy = placed ? e.clientY - r.top : 12; ghost = el.cloneNode(true); ghost.classList.add('ghost'); Object.assign(ghost.style, { width: Math.min(r.width, 150) + 'px', height: Math.min(r.height, 60) + 'px', left: 0, top: 0 }); if (dx > 140) dx = 70; el.closest('.fo').append(ghost); el.classList.add('lift'); select(it.id); last = e;
        let since = 0; // scroll only after the finger rests at the edge, so passing over it on the way in from the tray does nothing
        const loop = (now = 0) => { const w = wrap.getBoundingClientRect(), v = last.clientX < w.left ? 0 : last.clientY > w.bottom - 44 && last.clientY < w.bottom + 80 ? 7 : last.clientY < w.top + 70 && last.clientY > w.top ? -7 : 0; if (!v) since = 0; else if (!since) since = now; else if (now - since > 320) wrap.scrollTop += v; paint(); raf = requestAnimationFrame(loop); }; loop(); },
      move: (e) => { last = e; ghost.style.transform = `translate(${e.clientX - dx}px,${e.clientY - dy}px)`; },
      end: (e) => { cancelAnimationFrame(raf); ghost.remove(); hint.remove(); const s = at(e); if (s) place(it.id, s.lane, s.t); else { const r = tray.getBoundingClientRect(); if (e.clientY < r.bottom + 10) place(it.id, null); else { select(null); draw(); } } },
      cancel: () => { cancelAnimationFrame(raf); ghost.remove(); hint.remove(); select(null); draw(); },
    }); return el;
  };
  function draw() {
    const loose = o.items.filter((i) => !o.pos[i.id]); tray.replaceChildren(h('span', { class: 'fo-tray-l' }, loose.length ? o.trayLabel || 'Drag onto the board' : o.trayEmpty || 'Everything is on the board'), ...loose.map((i) => block(i, false))); k.still(tray);
    for (const [id, c] of cols) { c.replaceChildren(...(o.locks || []).filter((l) => l.lane === id).map((l) => h('div', { class: 'fo-lock ' + (l.kind || ''), style: { top: y(l.from) + 'px', height: (l.to - l.from) / o.step * rowH + 'px' } }, h('span', null, l.label))), ...o.items.filter((i) => o.pos[i.id]?.lane === id).map((i) => block(i, true))); }
  }
  // Tapping the tray with a placed block selected takes it off the board.
  tray.addEventListener('click', (e) => { if (sel && o.pos[sel] && !e.target.closest('.fo-block')) place(sel, null); });
  const el = h('div', { class: 'fo-board' }, tray, o.info, wrap); draw(); el.draw = draw; el.place = place; el.wrap = wrap; el.scrollToTime = (t) => { wrap.scrollTop = y(t); }; return el;
}
