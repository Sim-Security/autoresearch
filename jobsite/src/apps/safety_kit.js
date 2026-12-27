// Shared parts for the Safety app: the step runner every task uses, form controls that get marked up like a
// checked drawing, and unit formatting. Task modules receive one `kit` object from createKit().
export function createKit(sim) {
  const { icon } = sim.ui;
  const us = sim.state.get('settings.region', 'ca') === 'us';
  // Written copy carries both unit systems as [[200 mm|8 in]]; the region picks one when it is drawn.
  const loc = (v) => typeof v === 'string' ? v.replace(/\[\[(.+?)\|(.+?)\]\]/g, (_, metric, imperial) => us ? imperial : metric) : Array.isArray(v) ? v.map(loc) : v;
  const h = (tag, props, ...kids) => sim.ui.h(tag, props, ...kids.map(loc));
  const n0 = (v) => Math.round(v).toLocaleString('en-US');
  const units = {
    us,
    mass: (kg) => us ? `${n0(Math.round(kg * 2.20462 / 10) * 10)} lb` : `${n0(Math.round(kg / 10) * 10)} kg`,
    len: (m, d = 1) => us ? `${(m * 3.28084).toFixed(d > 1 ? 1 : 0)} ft` : `${m.toFixed(d)} m`,
    wind: (kmh) => us ? `${Math.round(kmh * 0.621371)} mph` : `${Math.round(kmh)} km/h`,
    press: (kpa) => us ? `${n0(Math.round(kpa * 20.8854 / 10) * 10)} psf` : `${n0(kpa)} kPa`,
    temp: (c) => us ? `${Math.round(c * 9 / 5 + 32)}°F` : `${c}°C`,
  };
  const raw = (html, cls) => { const el = document.createElement('div'); if (cls) el.className = cls; el.innerHTML = html; return el; };
  const svg = (w, hh, inner, o = {}) => { const el = raw(loc(`<svg viewBox="0 0 ${w} ${hh}" class="sf-svg ${o.class || ''}" role="${o.role || 'img'}" aria-label="${o.label || 'Drawing'}" preserveAspectRatio="xMidYMid meet">${inner}</svg>`), 'sf-scene' + (o.wrap ? ' ' + o.wrap : '')); return el; };
  const mark = (good) => h('span', { class: 'sf-mark ' + (good ? 'good' : 'bad'), 'aria-label': good ? 'Right' : 'Wrong' }, icon(good ? 'check' : 'x', 22));

  // A block of form rows. items: [{id, t, sub?, ok, why, missed?}]. check() marks every row and returns {pts,max}.
  function pick({ items, multi = true, onChange, label }) {
    const sel = new Set(); let locked = false; const rows = new Map();
    const paint = () => { for (const [id, r] of rows) { r.btn.setAttribute('aria-checked', sel.has(id)); } onChange?.([...sel]); };
    const el = h('div', { class: 'sf-pick', role: multi ? 'group' : 'radiogroup', 'aria-label': label || 'Options' }, items.map((it) => {
      const why = h('div', { class: 'sf-why' }); const margin = h('span', { class: 'sf-margin' });
      const btn = h('button', { type: 'button', class: 'sf-opt', role: multi ? 'checkbox' : 'radio', 'aria-checked': 'false', data: { pick: it.id }, onClick: () => { if (locked) return; if (multi) sel.has(it.id) ? sel.delete(it.id) : sel.add(it.id); else { sel.clear(); sel.add(it.id); } paint(); } }, h('i', { class: multi ? 'sf-box' : 'sf-dot' }), h('span', null, it.label && h('small', { class: 'lab' }, it.label), it.t, it.sub && h('small', null, it.sub)), margin);
      const row = h('div', { class: 'sf-row' }, btn, why); rows.set(it.id, { btn, why, margin, row, it }); return row;
    }));
    return {
      el, sel, get value() { return multi ? [...sel] : [...sel][0]; },
      check() {
        locked = true; let pts = 0, max = 0; el.classList.add('locked');
        for (const { btn, why, margin, it } of rows.values()) {
          const on = sel.has(it.id); const right = on === !!it.ok;
          if (it.ok) max++; if (on && it.ok) pts++; if (on && !it.ok) pts -= .5;
          if (on || it.ok) { margin.append(mark(on && !!it.ok)); btn.classList.add(on && it.ok ? 'is-good' : on ? 'is-bad' : 'is-missed'); }
          if (it.why && (on || it.ok || !right)) { why.append(h('p', { class: on && it.ok ? 'good' : it.ok ? 'missed' : 'bad' }, it.ok && !on ? (multi ? 'Missed. ' : 'This one. ') : '', it.why)); }
        }
        return { pts: Math.max(0, pts), max };
      },
    };
  }
  // One question, answered by tapping. The reply appears at once. options: [{t, pts 0..1, say}]
  function decide({ q, who, options, onPick }) {
    let done = false; const reply = h('div', { class: 'sf-reply', 'aria-live': 'polite' });
    const btns = options.map((o, i) => h('button', { type: 'button', class: 'sf-opt', data: { pick: o.id || 'o' + i }, onClick: () => {
      if (done) return; done = true; box.classList.add('locked');
      btns.forEach((b, j) => { const p = options[j].pts; if (j === i) { b.classList.add(p >= .8 ? 'is-good' : p > 0 ? 'is-part' : 'is-bad'); b.setAttribute('aria-checked', 'true'); b.lastChild.append(mark(p >= .5)); } else if (p >= 1 && o.pts < 1) { b.classList.add('is-missed'); b.lastChild.append(mark(true)); } else b.classList.add('is-off'); });
      reply.append(h('p', { class: o.pts >= .8 ? 'good' : o.pts > 0 ? 'part' : 'bad' }, o.say)); if (o.pts < 1) { const best = options.find((x) => x.pts >= 1); if (best?.say && best !== o) reply.append(h('p', { class: 'missed' }, best.short || best.say)); }
      onPick?.(o, i); requestAnimationFrame(() => { const end = box.querySelector('.sf-verdict') || (box.nextElementSibling?.matches('.sf-verdict') && box.nextElementSibling); (end || reply).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }); // after the last question the marker's note counts
    } }, h('i', { class: 'sf-dot' }), h('span', null, o.t), h('span', { class: 'sf-margin' })));
    const box = h('div', { class: 'sf-decide' }, who && h('div', { class: 'sf-who' }, who), q && h('p', { class: 'sf-q' }, q), h('div', { class: 'sf-pick' }, btns.map((b) => h('div', { class: 'sf-row' }, b))), reply);
    return { el: box };
  }
  // Sort cards into bins, one card in hand at a time: tap or drag. cards:[{id,t,bin,why}] bins:[{id,name,sub}]
  function sorter({ bins, cards, onChange, handLabel = 'Next card' }) {
    const at = new Map(); let hand = cards[0].id, locked = false; const handEl = h('div', { class: 'sf-hand' }); const slots = new Map();
    const next = () => cards.find((c) => !at.has(c.id))?.id || null;
    const place = (bin) => { if (locked || !hand) return; at.set(hand, bin); hand = next(); draw(); };
    const drag = (el) => { let sx, sy, moved, ghost; const over = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-bin]'); for (const s of slots.values()) s.classList.toggle('over', s === t); return t; };
      el.addEventListener('pointerdown', (e) => { if (locked) return; sx = e.clientX; sy = e.clientY; moved = false; el.setPointerCapture?.(e.pointerId); });
      el.addEventListener('pointermove', (e) => { if (sx == null) return; if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) < 8) return; if (!moved) { moved = true; ghost = el.cloneNode(true); ghost.classList.add('sf-ghost'); ghost.style.width = el.offsetWidth + 'px'; wrap.append(ghost); el.classList.add('lifted'); } const r = wrap.getBoundingClientRect(); ghost.style.transform = `translate(${e.clientX - r.left - el.offsetWidth / 2}px,${e.clientY - r.top - 30}px)`; over(e); });
      const end = (e) => { if (sx == null) return; sx = null; if (moved) { const t = over(e); ghost?.remove(); el.classList.remove('lifted'); for (const s of slots.values()) s.classList.remove('over'); if (t && e.type === 'pointerup') place(t.dataset.bin); } }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); };
    const draw = () => {
      handEl.replaceChildren(); const c = cards.find((x) => x.id === hand); const left = cards.length - at.size;
      if (c) { const card = h('div', { class: 'sf-card' }, c.t); drag(card); handEl.append(h('div', { class: 'sf-cap' }, `${handLabel}, ${cards.length - left + 1} of ${cards.length}. Tap where it belongs.`), card); } else handEl.append(h('div', { class: 'sf-cap' }, locked ? 'Marked.' : 'All placed. Tap a card to move it, or check your work.'));
      for (const [id, s] of slots) { const list = s.querySelector('.sf-in'); list.replaceChildren(...cards.filter((x) => at.get(x.id) === id).map((x) => { const good = x.bin === id || x.also === id; return h('span', { class: 'sf-placed' + (locked ? (good ? ' is-good' : ' is-bad') : '') }, h('button', { type: 'button', onClick: (e) => { if (hand) return; e.stopPropagation(); if (locked) return; at.delete(x.id); hand = x.id; draw(); } }, locked && mark(good), x.t), locked && !good && h('small', null, `Belongs in: ${bins.find((b) => b.id === x.bin).name}. ${x.why || ''}`), locked && good && x.why && h('small', { class: 'ok' }, x.why)); })); }
      onChange?.(at.size, cards.length);
    };
    const wrap = h('div', { class: 'sf-sorter' }, handEl, h('div', { class: 'sf-bins' }, bins.map((b, i) => { const s = h('div', { class: 'sf-bin', data: { bin: b.id }, role: 'button', tabindex: '0', on: { click: () => place(b.id), keydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); place(b.id); } } } }, h('div', { class: 'sf-binhead' }, b.n !== false && h('b', { class: 'sf-n' }, b.n || i + 1), h('span', null, h('b', null, b.name), b.sub && h('small', null, b.sub))), h('div', { class: 'sf-in' })); slots.set(b.id, s); return s; })));
    draw(); return { el: wrap, at, check() { locked = true; hand = null; draw(); wrap.classList.add('locked'); let pts = 0; for (const c of cards) if (at.get(c.id) === c.bin) pts++; else if (at.get(c.id) === c.also) pts += .8; return { pts, max: cards.length }; } };
  }
  // Tap events in order; each tap numbers the next one. items in TRUE order, shown shuffled.
  function sequence({ items, shuffle, onChange, showTime }) {
    const order = []; let locked = false; const list = shuffle.map((i) => items[i]); const rows = new Map();
    const paint = () => { for (const [id, r] of rows) { const i = order.indexOf(id); r.num.textContent = i < 0 ? '' : i + 1; r.btn.setAttribute('aria-checked', i >= 0); } onChange?.(order.length, items.length); };
    const el = h('div', { class: 'sf-pick sf-seq' }, list.map((it) => { const num = h('i', { class: 'sf-num' }), margin = h('span', { class: 'sf-margin' }), why = h('div', { class: 'sf-why' }); const btn = h('button', { type: 'button', class: 'sf-opt', role: 'checkbox', 'aria-checked': 'false', data: { pick: it.id }, onClick: () => { if (locked) return; const i = order.indexOf(it.id); if (i >= 0) order.splice(i); else order.push(it.id); paint(); } }, num, h('span', null, it.t, it.sub && h('small', null, it.sub)), margin); const row = h('div', { class: 'sf-row' }, btn, why); rows.set(it.id, { btn, num, margin, why, row, it }); return row; }));
    return { el, order, reset() { if (!locked) { order.length = 0; paint(); } }, check() { locked = true; el.classList.add('locked'); let pts = 0; items.forEach((it, i) => { const r = rows.get(it.id); const at = order.indexOf(it.id); const good = at === i; if (good) pts++; else if (Math.abs(at - i) === 1) pts += .5; r.margin.append(mark(good)); r.btn.classList.add(good ? 'is-good' : 'is-bad'); r.num.textContent = i + 1; if (showTime && it.time) r.btn.children[1].prepend(h('b', { class: 'sf-time' }, it.time + ' ')); if (it.why) r.why.append(h('p', { class: good ? 'good' : 'missed' }, good ? '' : `You had this at ${at + 1}. `, it.why)); el.append(r.row); }); return { pts, max: items.length }; } };
  }
  function slider({ label, min, max, step = 1, value, fmt = String, onInput, marks }) {
    const out = h('output', { class: 'sf-out' }, fmt(value)); const inp = h('input', { type: 'range', min: String(min), max: String(max), step: String(step), 'aria-label': label }); inp.value = value;
    const set = (v, quiet) => { v = Math.min(max, Math.max(min, Math.round(v / step) * step)); inp.value = v; out.textContent = fmt(+inp.value); if (!quiet) onInput?.(+inp.value); };
    inp.addEventListener('input', () => set(+inp.value));
    const el = h('div', { class: 'sf-slider' }, h('div', { class: 'sf-sl-head' }, h('span', null, label), out), h('div', { class: 'sf-sl-row' }, h('button', { type: 'button', class: 'sf-nudge', 'aria-label': 'Less ' + label, onClick: () => set(+inp.value - step) }, icon('minus', 20)), inp, h('button', { type: 'button', class: 'sf-nudge', 'aria-label': 'More ' + label, onClick: () => set(+inp.value + step) }, icon('plus', 20))), marks && h('div', { class: 'sf-sl-marks' }, marks.map((m) => h('span', null, m))));
    return { el, get value() { return +inp.value; }, set, lock() { inp.disabled = true; el.querySelectorAll('button').forEach((b) => { b.disabled = true; }); } };
  }
  const seg = ({ options, value, onChange, label }) => { const el = h('div', { class: 'sf-seg', role: 'radiogroup', 'aria-label': label || 'Choose' }, options.map((o) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(o.v === value), data: { seg: String(o.v) }, onClick: () => { if (el.dataset.locked) return; for (const b of el.children) b.setAttribute('aria-checked', 'false'); const i = options.indexOf(o); el.children[i].setAttribute('aria-checked', 'true'); api.value = o.v; onChange?.(o.v); } }, o.t))); const api = { el, value, lock() { el.dataset.locked = '1'; } }; return api; };
  // Document pieces
  const titleBlock = (cells) => h('div', { class: 'sf-tb' }, cells.map(([k, v]) => h('div', null, h('small', null, k), h('b', null, v))));
  const field = (k, v) => h('div', { class: 'sf-field' }, h('small', null, k), h('span', null, v));
  const sheet = (o, ...kids) => h('section', { class: 'sf-sheet ' + (o.class || '') }, o.head && h('header', { class: 'sf-sh' }, h('h2', null, o.head), o.sub && h('p', null, o.sub)), ...kids, o.tb && titleBlock(o.tb));
  const stamp = (text, kind = 'red', sub) => h('div', { class: 'sf-stamp ' + kind }, h('b', null, text), sub && h('small', null, sub));
  const note = (kind, ...kids) => h('div', { class: 'sf-note ' + kind }, icon(kind === 'good' ? 'check' : kind === 'bad' ? 'x' : 'chat', 20), h('div', null, ...kids));
  const split = (left, right) => h('div', { class: 'sf-split' }, h('div', { class: 'sf-left' }, left), h('div', { class: 'sf-right' }, right));

  // Run a task: steps are factories called on entry with ctx, so later steps can depend on earlier answers.
  function run(host, task, { onExit, onDone, setTitle }) {
    const ctx = { state: {}, log: [], sim, kit, timers: [] }; let i = -1, cur = null, phase = 'work', dead = false, onward = null;
    const ticks = h('ol', { class: 'sf-ticks', 'aria-label': 'Progress' }, task.steps.map((s, k) => h('li', { title: s.title }, h('span', null, k + 1))));
    const headText = h('div', { class: 'sf-steptitle' }); const hint = h('div', { class: 'sf-hint' }); const btn = h('button', { type: 'button', class: 'btn btn-primary sf-go', data: { go: '1' } }, 'Check');
    const main = h('div', { class: 'sf-main' }); const inner = h('div', { class: 'sf-inner' }); main.append(inner);
    const root = h('div', { class: 'sf-task' }, h('div', { class: 'sf-taskhead' }, headText, ticks), main, h('div', { class: 'sf-foot' }, hint, btn));
    const clean = () => { ctx.timers.forEach(clearInterval); ctx.timers.length = 0; };
    ctx.every = (ms, fn) => { const t = setInterval(fn, ms); ctx.timers.push(t); return () => clearInterval(t); };
    ctx.ready = (ok, text) => { if (phase !== 'work') return; btn.disabled = !ok; hint.textContent = text ?? ''; };
    // Several questions in one step: after an answer the footer button leads on to the next one, so the way on is always in the same place.
    ctx.goOn = (text, fn, label = 'Next') => { if (phase !== 'work') return; onward = fn; btn.disabled = false; btn.replaceChildren(label); hint.textContent = text; };
    const further = () => { const fn = onward; onward = null; btn.disabled = true; btn.replaceChildren(cur.cta || 'Check'); fn(); const q = innerHeight <= 500 && innerWidth < 760 && [...main.querySelectorAll('.sf-decide')].at(-1); if (q) q.scrollIntoView({ block: 'start' }); else main.scrollTop = 0; };
    // result: {pts, max, title, note} -> prints the marker's note and turns the button into Next
    ctx.finish = (r) => {
      if (phase !== 'work' || dead) return; phase = 'done'; clean(); inner.classList.remove('pin'); ctx.log.push({ step: task.steps[i].title, pts: r.pts, max: r.max, note: r.line || r.title });
      ticks.children[i].className = r.pts >= r.max * .75 ? 'good' : r.pts >= r.max * .4 ? 'part' : 'bad';
      const k = r.pts >= r.max * .75 ? 'good' : 'bad'; const el = h('div', { class: 'sf-verdict ' + k }, h('div', { class: 'sf-verdict-h' }, mark(k === 'good'), h('h3', null, r.title)), (Array.isArray(r.note) ? r.note : [r.note]).filter(Boolean).map((t) => t.nodeType ? t : h('p', null, t)));
      const right = inner.classList.contains('has-scene') && inner.querySelector('.sf-right'); if (r.into) r.into.append(el); else (right || inner).prepend(el); btn.disabled = false; btn.className = 'btn btn-go sf-go'; btn.replaceChildren(i === task.steps.length - 1 ? 'See how it turned out' : 'Next'); btn.onclick = next; hint.textContent = '';
      if (r.into) requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })); else main.scrollTop = 0; // marked work reads from the top
    };
    const enter = () => {
      phase = 'work'; onward = null; clean(); const f = task.steps[i]; headText.textContent = f.title; [...ticks.children].forEach((t, k) => t.setAttribute('aria-current', k === i ? 'step' : 'false'));
      btn.className = 'btn btn-primary sf-go'; btn.disabled = false; btn.style.display = ''; inner.replaceChildren(); main.scrollTop = 0; hint.textContent = '';
      cur = f.make(ctx); btn.replaceChildren(cur.cta || 'Check'); inner.append(...[h('div', { class: 'sf-lead' }, (Array.isArray(cur.lead) ? cur.lead : [cur.lead]).filter(Boolean).map((t) => t.nodeType ? t : h('p', null, t))), ...[].concat(cur.body)].filter(Boolean));
      inner.classList.toggle('has-scene', !!cur.scene); inner.classList.toggle('pin', !!cur.pin);
      const right = cur.scene && inner.querySelector('.sf-right'), lead = inner.querySelector('.sf-lead'); if (right && lead.childNodes.length) right.prepend(lead); // the drawing comes first, the words beside or below it
      btn.onclick = () => { if (phase !== 'work') return; if (onward) return further(); const r = cur.check?.(); if (r) ctx.finish(r); }; cur.start?.();
    };
    const next = () => { i++; if (i >= task.steps.length) finish(); else enter(); };
    const finish = () => {
      phase = 'end'; clean(); const max = ctx.log.reduce((a, l) => a + l.max, 0), pts = ctx.log.reduce((a, l) => a + l.pts, 0); const score = Math.max(0, Math.min(100, Math.round(pts / max * 100))); const d = task.debrief(ctx, score);
      headText.textContent = 'Debrief'; ticks.classList.add('sf-hide'); hint.textContent = ''; btn.className = 'btn btn-primary sf-go'; btn.replaceChildren('Back to today'); btn.onclick = () => onExit(); inner.classList.remove('has-scene', 'pin'); main.scrollTop = 0;
      inner.replaceChildren(sheet({ class: 'sf-debrief', tb: [['Document', task.doc], ['Marked by', task.marker || 'Ife Adeyemi, HSE'], ['Date', 'Tue 6 Oct 2026'], ['Score', `${score} of 100`]] },
        h('div', { class: 'sf-dhead' }, h('h2', null, d.head), stamp(d.stamp[0], d.stamp[1], `${score} of 100`)), h('p', { class: 'sf-story' }, d.story), d.extra || null,
        h('h3', null, 'How it was marked'), h('ul', { class: 'sf-marks' }, ctx.log.map((l) => h('li', null, mark(l.pts >= l.max * .75), h('span', null, h('b', null, l.step), h('small', null, l.note)), h('em', null, `${Math.round(l.pts / l.max * 100)}`)))),
        h('h3', null, 'Take this to site'), h('ul', { class: 'sf-take' }, d.take.map((t) => h('li', null, t))), d.ref && h('p', { class: 'sf-ref' }, d.ref)),
      h('div', { class: 'sf-again' }, h('button', { type: 'button', class: 'btn', data: { again: '1' }, onClick: () => { run.again(); } }, 'Do it again')));
      onDone(score, d.head);
    };
    run.again = () => { ctx.state = {}; ctx.log = []; ticks.classList.remove('sf-hide'); [...ticks.children].forEach((t) => { t.className = ''; }); i = -1; next(); };
    setTitle(task.short || task.title); host.append(root); next();
    return { stop() { dead = true; clean(); root.remove(); }, get dirty() { return phase !== 'end' && (i > 0 || phase === 'done'); } };
  }
  const kit = { sim, h, icon, us, units, n0, raw, svg, mark, pick, decide, sorter, sequence, slider, seg, titleBlock, field, sheet, stamp, note, split, run };
  return kit;
}
