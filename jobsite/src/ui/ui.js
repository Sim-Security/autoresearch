// UI layer: DOM on top of the canvas. Builders use sim.ui.* only; look & feel lives in src/ui/styles.css.
// Everything a module may call:
//   h(tag, attrs, ...children) · icon(name, size) · toast(text, {title, kind:'good|bad|warn', icon, ms, now}) · modal({...}) · sheet({...}) tall modal · choice({...}) · confirm(...)
//   tabs(defs, initial) · table(cols, rows, {onRow}) · meter(value, max, kind) · tag(text, 'red|green|blue|hl') · fade(fn, text)
//   titleBlock({title, sub, no, noLabel, cells:[{k, v, kind}]}) drawing title block · log([{when, who, text, kind}]) · stamp(text, 'red|green|blue', {sub, tilt})
//   cloud(content, n) revision cloud with delta n · delta(n) revision triangle · mark(text) highlighter · empty({icon, title, text, action})
//   field(label, control, hint) · segmented([{value, label, sub}], value, onChange) · toggle(on, onChange, label) · range({min, max, step, value, onInput, format, label}) · input({...})
//   hat(colour, code, size) hard hat with a sticker · press(el, fn) button handler that also works while the other thumb is on the stick
//   spent() call it when you act on pointerup yourself, so that the click which follows does not press what you have just opened
//   A message that comes by itself while a screen or a dialog is open waits until it closes; one that answers a tap, a warning or now:true shows at once, at the bottom
//   fullscreen(on?) and wake(): only from a click, failures are caught · apps.* · hud.* (see ui/hud.js)
import { ICONS } from './icons.js';

// Room 3-107 and mock-up stay on one line: an invisible joiner after the hyphen forbids the break and changes nothing you can see
const RAW = /^(style|script|textarea|option|title)$/i, glue = (s) => (s.includes('-') ? s.replace(/(\d-)(?=\d)|(\bmock-)(?=up)/gi, '$&\u2060') : s);
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k]; if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') { for (const p in v) p.startsWith('--') ? el.style.setProperty(p, v[p]) : (el.style[p] = v[p]); }
    else if (k === 'on') for (const e in v) el.addEventListener(e, v[e]);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'text') el.textContent = v; else if (k === 'html') el.innerHTML = v; else if (k === 'data') Object.assign(el.dataset, v);
    else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v; else el.setAttribute(k, v === true ? '' : v);
  }
  const add = (c) => { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(add); else el.append(c.nodeType ? c : document.createTextNode(RAW.test(tag) ? String(c) : glue(String(c)))); }; kids.forEach(add); return el;
}
export function icon(name, size = 22) { const s = document.createElement('span'); s.className = 'ico'; s.style.width = s.style.height = size + 'px'; s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.dot}</svg>`; return s; }

// One tap, one press. After a finger lifts the browser still sends a click to whatever is under it by then, which may be a screen that the same tap has
// just opened. `spent()` uses up that click; the guard also drops any click that lands in another screen than the one the finger went down on.
let used = 0, lastTap = -1e4, lastAct = -1e4; export function spent() { used = performance.now() + 450; }
const scopeOf = (n) => n?.closest?.('.modal-wrap,.app,.tt-root,.layer') || n?.ownerDocument?.body || null;
function tapGuard() {
  let from = null, at = 0; const drop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  for (const t of ['pointerdown', 'click', 'keydown']) addEventListener(t, () => { lastAct = performance.now(); }, true);
  addEventListener('pointerdown', (e) => { used = 0; from = scopeOf(e.target); at = lastTap = performance.now(); }, true);
  addEventListener('click', (e) => { if (!e.detail || !e.isTrusted) return; if (performance.now() < used) { used = 0; return drop(e); } if (from && performance.now() - at < 1500 && scopeOf(e.target) !== from) drop(e); }, true);
}

// A click is not sent for a second finger while the first one is steering, so HUD buttons listen to the pointer itself.
export function press(el, fn, o = {}) {
  let id = null; const off = () => { id = null; el.classList.remove('held'); };
  el.addEventListener('pointerdown', (e) => { if (e.button > 0) return; e.preventDefault(); e.stopPropagation(); id = e.pointerId; el.classList.add('held'); if (o.down) fn(e); });
  el.addEventListener('pointerup', (e) => { if (e.pointerId !== id) return; const b = el.getBoundingClientRect(), pad = 18; off(); if (!o.down && e.clientX > b.left - pad && e.clientX < b.right + pad && e.clientY > b.top - pad && e.clientY < b.bottom + pad) { spent(); fn(e); } });
  el.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  for (const t of ['pointercancel', 'lostpointercapture']) el.addEventListener(t, off);
  el.addEventListener('click', (e) => { if (e.detail === 0) fn(e); }); // keyboard and scripted clicks only
  el.addEventListener('contextmenu', (e) => e.preventDefault()); return el;
}

const HAT = (c, code) => `<svg viewBox="0 0 64 44" aria-hidden="true"><path d="M9 33C9 17 18 6 32 6s23 11 23 27z" fill="${c}" stroke="#15181a" stroke-width="2.500" stroke-linejoin="round"/><path d="M26 6.600V3.800h12v2.800M22 32V16M42 32V16" fill="none" stroke="#15181a" stroke-width="2.500" stroke-linecap="round"/><path d="M3 33.500c0-1 .800-1.800 1.800-1.800h54.400c1 0 1.800.800 1.800 1.800C61 37.500 56 40 48 40H16C8 40 3 37.500 3 33.500z" fill="${c}" stroke="#15181a" stroke-width="2.500" stroke-linejoin="round"/>${code ? `<rect x="19.500" y="15" width="25" height="13" rx="1.500" fill="#fff" stroke="#15181a" stroke-width="1.500"/><text x="32" y="25.300" text-anchor="middle" font-family="'Barlow Condensed',sans-serif" font-weight="700" font-size="11.500" fill="#15181a">${code}</text>` : ''}</svg>`;

export function createUI(sim) {
  tapGuard();
  const root = document.getElementById('ui'), layers = {};
  for (const n of ['hud', 'notes', 'screen', 'modal', 'toast', 'fade']) { layers[n] = h('div', { class: 'layer layer-' + n }); root.append(layers[n]); }
  const apps = new Map(), modals = []; let open = null, lock = null, wantLock = false, noLock = false, serial = 0; const waiting = [];
  const sync = () => { const block = !!open || modals.length > 0; document.body.classList.toggle('ui-open', block); document.body.classList.toggle('app-open', !!open); seat(); if (block !== sync.last) { sync.last = block; sim.bus.emit('ui:blocking', block); if (!block && waiting.length) setTimeout(later, 500); } };
  // Messages keep off the headline of what you are reading: at the bottom while a screen or a tall dialog is open, else at the top
  const seat = () => { const top = modals[modals.length - 1]?.card; layers.toast.classList.toggle('low', open || top ? innerWidth > innerHeight || !top || top.offsetHeight > innerHeight - 190 : false); layers.toast.classList.toggle('flat', !!open && !top); };
  const later = () => { if (open || modals.length || document.body.classList.contains('at-title')) return; const m = waiting.shift(); if (!m) return; if (performance.now() - m.t < 120000) ui.toast(m.text, m.o); if (waiting.length) setTimeout(later, 2600); };
  const still = () => !!sim.state?.get('settings.reducedMotion');
  const focusables = (el) => [...el.querySelectorAll('button,input,select,textarea,[tabindex="0"]')].filter((x) => !x.disabled && x.offsetParent !== null);

  const ui = {
    h, icon, press, root, layers,
    get blocking() { return !!open || modals.length > 0; }, get openApp() { return open?.id || null; }, get modalCount() { return modals.length; },

    // ---- messages -------------------------------------------------------------
    toast(text, o = {}) {
      const ic = o.icon || { good: 'check', bad: 'x', warn: 'warn' }[o.kind];
      const el = h('div', { class: 'toast toast-' + (o.kind || 'info'), role: 'status' }, ic && h('i', { class: 'toast-i' }, icon(ic, 20)), h('div', { class: 'toast-t' }, o.title && h('strong', null, o.title), h('span', null, text)));
      if ((open || modals.length) && !o.now && !/bad|warn/.test(o.kind) && performance.now() - lastAct > 2500) { if (!waiting.some((m) => m.text === text)) waiting.push({ text, o, t: performance.now() }); if (waiting.length > 3) waiting.shift(); return el; }
      seat(); const same = [...layers.toast.children].find((x) => x.textContent === el.textContent && !x.classList.contains('out')); if (same) same.remove();
      layers.toast.append(el); while (layers.toast.children.length > (innerHeight > 600 && innerWidth > innerHeight ? 3 : 2)) layers.toast.firstChild.remove(); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 350); }, o.ms || Math.max(3800, 1600 + String(text).length * 45)); return el;
    },
    // {title, kicker, body: Node|string|Node[], actions:[{label, kind:'primary|danger|plain|go', value, onClick, keep:true}], wide, tall, dismiss:true, onClose}
    modal(o) {
      let done; const promise = new Promise((r) => { done = r; }), prevFocus = document.activeElement, tid = 'dlg' + (++serial);
      const close = (v) => { const i = modals.indexOf(rec); if (i < 0) return; modals.splice(i, 1); wrap.classList.add('out'); setTimeout(() => wrap.remove(), 200); sync(); o.onClose?.(v); done(v); if (prevFocus && prevFocus !== document.body && prevFocus.isConnected) prevFocus.focus?.({ preventScroll: true }); };
      const body = h('div', { class: 'modal-body' }, typeof o.body === 'string' ? o.body.split('\n\n').map((p) => h('p', null, p)) : o.body);
      const acts = h('div', { class: 'modal-actions' }, (o.actions || [{ label: 'Close', kind: 'primary' }]).map((a) => h('button', { class: 'btn btn-' + (a.kind || 'plain'), type: 'button', onClick: async () => { const r = await a.onClick?.(api); if (!a.keep && r !== false) close(a.value ?? a.label); } }, a.icon && icon(a.icon, 18), a.label)));
      const card = h('div', { class: 'modal' + (o.wide ? ' modal-wide' : '') + (o.tall ? ' modal-tall' : '') + (o.class ? ' ' + o.class : ''), role: 'dialog', 'aria-modal': 'true', tabindex: '-1', ...(o.title ? { 'aria-labelledby': tid } : { 'aria-label': 'Dialog' }) }, (o.title || o.kicker) && h('header', { class: 'modal-head' }, h('div', null, o.kicker && h('div', { class: 'kicker' }, o.kicker), o.title && h('h2', { id: tid }, o.title)), o.dismiss !== false && h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close', onClick: () => close(null) }, icon('x'))), body, acts);
      let onWrap = false; const wrap = h('div', { class: 'modal-wrap' + (o.tall ? ' tall' : ''), on: { pointerdown: (e) => { onWrap = e.target === wrap; }, click: (e) => { if (e.target === wrap && onWrap && o.dismiss !== false) close(null); } } }, card);
      if (performance.now() - lastTap > 500) { const t0 = performance.now(); wrap.addEventListener('click', (e) => { if (e.isTrusted && e.detail && performance.now() - t0 < 350) { e.stopPropagation(); e.preventDefault(); } }, true); } // it came up by itself: a tap that was already on its way is not an answer
      layers.modal.append(wrap); const api = { close, el: card, body, actions: acts, promise, then: promise.then.bind(promise) }; const rec = { close, o, card }; modals.push(rec); sync(); card.focus({ preventScroll: true }); return api;
    },
    sheet(o) { return ui.modal({ ...o, tall: true }); },
    closeTop() { const m = modals[modals.length - 1]; if (m) { if (m.o.dismiss !== false) m.close(null); return true; } if (open) { ui.apps.close(); return true; } return false; },
    // options: [{label, sub, value, icon}] -> Promise(value | null)
    choice({ title, kicker, text, options, dismiss = true }) { return new Promise((res) => { const m = ui.modal({ title, kicker, dismiss, body: [text && h('p', null, text), h('div', { class: 'choices' }, options.map((o, i) => h('button', { class: 'choice', type: 'button', onClick: () => { res(o.value ?? i); m.close(); } }, o.icon && icon(o.icon), h('span', null, h('b', null, o.label), o.sub && h('small', null, o.sub)))))], actions: [], onClose: () => res(null) }); }); },
    confirm(title, text, yes = 'Yes', no = 'Cancel', o = {}) { return ui.modal({ title, body: text, actions: [{ label: no, value: false }, { label: yes, kind: o.danger ? 'danger' : 'primary', value: true }] }).promise.then((v) => v === true); },
    async fade(fn, text) { const el = layers.fade; el.textContent = text || ''; el.classList.add('on'); await new Promise((r) => setTimeout(r, 260)); try { await fn?.(); } finally { await new Promise((r) => setTimeout(r, 120)); el.classList.remove('on'); } },

    // ---- document parts -------------------------------------------------------
    tabs(defs, initial) {
      const body = h('div', { class: 'tab-body' }), bar = h('div', { class: 'tabs', role: 'tablist' }); let cur = null; const el = h('div', { class: 'tabbed' }, bar, body);
      el.select = (id) => { const d = defs.find((x) => x.id === id) || defs[0]; cur = d.id; for (const b of bar.children) { const on = b.dataset.id === cur; b.setAttribute('aria-selected', on); if (on && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: b.offsetLeft - bar.clientWidth / 2 + b.offsetWidth / 2, behavior: still() ? 'auto' : 'smooth' }); } body.replaceChildren(); body.scrollTop = 0; d.render(body); };
      for (const d of defs) bar.append(h('button', { class: 'tab', role: 'tab', type: 'button', data: { id: d.id }, onClick: () => el.select(d.id) }, d.icon && icon(d.icon, 18), d.label, d.badge && h('em', { class: 'count' }, d.badge)));
      el.select(initial || defs[0].id); return el;
    },
    // columns: [{key, label, align, render(row)}]
    table(cols, rows, o = {}) { cols = cols.map((c, i) => (typeof c === 'object' ? c : { label: c, render: (r) => (Array.isArray(r) ? r[i] : r[c]) })); return h('div', { class: 'table-wrap' }, h('table', { class: 'table' }, h('thead', null, h('tr', null, cols.map((c) => h('th', { style: { textAlign: c.align || 'left' } }, c.label)))), h('tbody', null, rows.map((r) => h('tr', { onClick: o.onRow ? () => o.onRow(r) : null, class: o.onRow ? 'clickable' : null }, cols.map((c) => h('td', { style: { textAlign: c.align || 'left' } }, c.render ? c.render(r) : r[c.key]))))))); },
    meter(value, max = 100, kind = '') { return h('div', { class: 'meter ' + kind, role: 'meter', 'aria-valuenow': Math.round(value), 'aria-valuemin': 0, 'aria-valuemax': max }, h('i', { style: { width: Math.max(0, Math.min(100, value / max * 100)) + '%' } })); },
    tag(text, kind = '') { return h('span', { class: 'tag ' + kind }, text); },
    titleBlock({ title, sub, no, noLabel = 'Sheet', cells = [], lead }) { return h('div', { class: 'ui-tb' }, h('div', { class: 'ui-tb-h' }, lead, h('div', { class: 'ui-tb-t' }, h('h2', null, title), sub && h('p', null, sub)), no != null && h('div', { class: 'ui-tb-n' }, h('small', null, noLabel), h('b', null, no))), cells.length > 0 && h('dl', { class: 'ui-tb-c' }, cells.map((c) => h('div', { class: c.kind || null }, h('dt', null, c.k), h('dd', null, c.v))))); },
    log(rows) { return h('ol', { class: 'ui-log' }, rows.map((r) => h('li', { class: r.kind || null }, h('time', null, r.when), h('div', null, r.who && h('b', null, r.who), h('p', null, r.text))))); },
    stamp(text, kind = 'red', o = {}) { return h('div', { class: 'ui-stamp ' + kind, style: { '--tilt': (o.tilt ?? -4) + 'deg' } }, h('b', null, text), o.sub && h('small', null, o.sub)); },
    delta(n, label) { return h('span', { class: 'ui-delta', 'aria-label': label || null }, String(n)); },
    cloud(content, n) { return h('div', { class: 'ui-cloud' }, n != null && ui.delta(n), content); },
    mark(text) { return h('mark', { class: 'ui-hl' }, text); },
    empty({ icon: ic, title, text, action }) { return h('div', { class: 'ui-empty' }, ic && icon(ic, 40), title && h('h3', null, title), text && h('p', null, text), action); },
    hat(color = '#fff', code = '', size = 48) { return h('span', { class: 'ui-hat', style: { width: size + 'px' }, html: HAT(/^#[0-9a-f]{3,8}$/i.test(color) ? color : '#fff', String(code).replace(/[^A-Za-z0-9 /]/g, '').slice(0, 4)) }); },

    // ---- form controls --------------------------------------------------------
    field(label, control, hint) { const id = control.id || 'f' + (++serial); const plain = /INPUT|SELECT|TEXTAREA/.test(control.tagName); if (plain) control.id = id; else control.setAttribute('aria-label', label); return h('div', { class: 'ui-field' }, h('div', { class: 'ui-field-l' }, h(plain ? 'label' : 'span', plain ? { for: id } : null, label), hint && h('small', null, hint)), control); },
    segmented(options, value, onChange) { const el = h('div', { class: 'ui-seg', role: 'radiogroup' }); el.set = (v) => { for (const b of el.children) b.setAttribute('aria-checked', String(b.dataset.v) === String(v)); }; for (const o of options) el.append(h('button', { type: 'button', role: 'radio', data: { v: o.value }, onClick: () => { el.set(o.value); onChange?.(o.value); } }, o.icon && icon(o.icon, 18), h('span', null, o.label, o.sub && h('small', null, o.sub)))); el.set(value); return el; },
    toggle(on, onChange, label) { const el = h('button', { class: 'ui-switch', type: 'button', role: 'switch', 'aria-checked': String(!!on), 'aria-label': label || null, onClick: () => { const v = el.getAttribute('aria-checked') !== 'true'; el.setAttribute('aria-checked', String(v)); onChange?.(v); } }, h('i')); return el; },
    range({ min = 0, max = 1, step = .01, value = 0, onInput, onChange, format = (v) => v, label }) { const out = h('output', null, format(value)), inp = h('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value), 'aria-label': label || null }); const fill = () => inp.style.setProperty('--k', (inp.value - min) / (max - min)); inp.addEventListener('input', () => { out.textContent = format(+inp.value); fill(); onInput?.(+inp.value); }); inp.addEventListener('change', () => onChange?.(+inp.value)); fill(); return h('div', { class: 'ui-range' }, inp, out); },
    input(attrs = {}) { return h('input', { class: 'ui-input', type: 'text', autocomplete: 'off', spellcheck: 'false', ...attrs }); },

    // ---- device ---------------------------------------------------------------
    get isFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); },
    get canFullscreen() { const d = document.documentElement; return !!(d.requestFullscreen || d.webkitRequestFullscreen) && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true); },
    // Resolves true when the page ends up in the state asked for. Call it from a click only.
    async fullscreen(on = !ui.isFullscreen) {
      try {
        const d = document.documentElement; if (on === ui.isFullscreen) return true;
        if (!on) { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); return true; }
        if (!ui.canFullscreen) return false; await (d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen()); return true;
      } catch { return false; }
    },
    // Keeps the screen on while you play. The browser drops the lock when the page is hidden, so it is asked for again on return.
    async wake() { wantLock = true; try { if (noLock || !navigator.wakeLock || lock || document.hidden) return !!lock; if (document.featurePolicy?.allowsFeature?.('screen-wake-lock') === false) { noLock = true; return false; } lock = await navigator.wakeLock.request('screen'); lock.addEventListener?.('release', () => { lock = null; }); return true; } catch (e) { lock = null; if (e?.name === 'NotAllowedError' && !document.hidden) noLock = true; return false; } }, // a page that may not do this is not asked again

    // ---- tablet ---------------------------------------------------------------
    // Screens: full-screen app host. App = {id, name, icon, group, order, blurb, roles?:[ids], badge?():number, mount(el, {sim, close, params}) -> {unmount?, startTask?(id)}}
    apps: {
      map: apps, list: () => [...apps.values()].sort((a, b) => (a.order ?? 50) - (b.order ?? 50)), register(app) { apps.set(app.id, app); return app; }, get: (id) => apps.get(id),
      open(id, params = {}) {
        const app = apps.get(id); if (!app) { ui.toast('That app is not installed: ' + id, { kind: 'warn' }); return null; } if (open) ui.apps.close(true);
        const body = h('div', { class: 'app-body app-' + id }); let inst;
        const bar = h('header', { class: 'app-bar' }, h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Back', onClick: () => (inst?.back?.() !== true) && (id === 'home' || !apps.has('home') || params.from === 'title' ? ui.apps.close() : ui.apps.open('home')) }, icon('back')), h('h1', null, app.name), h('div', { class: 'app-tools' }), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close tablet', onClick: () => ui.apps.close() }, icon('x')));
        const el = h('section', { class: 'app', 'aria-label': app.name }, bar, body); layers.screen.append(el); open = { id, el, app }; sync();
        try { inst = app.mount(body, { sim, params, close: () => ui.apps.close(), tools: bar.children[2], bar }) || {}; } catch (e) { sim.fault('app ' + id, e); body.append(h('p', { class: 'empty' }, 'This app hit a problem and could not open.')); inst = {}; }
        if (open?.el !== el) return inst; open.inst = inst; sim.bus.emit('app:open', { id, params }); if (params.task) inst.startTask?.(params.task); return inst;
      },
      close(silent) { if (!open) return; const o = open; open = null; try { o.inst?.unmount?.(); } catch (e) { sim.fault('app close ' + o.id, e); } o.el.remove(); sim.bus.emit('app:close', { id: o.id }); if (!silent) sync(); },
      // Missions wait for this. score 0..100
      completeTask(app, task, score = 100, detail) { sim.bus.emit('app:task', { app, task, score, detail }); },
    },
    hud: { el: layers.hud, visible(v) { layers.hud.classList.toggle('hidden', !v); document.body.classList.toggle('no-hud', !v); }, objective() {}, highlight() {}, tip() {} }, // the rest is filled in by ui/hud.js
    update(dt) { ui.onUpdate?.(dt); },
  };

  // Text size scales text only where the browser supports it (phones), so drag and pinch maths in the apps stay exact. Elsewhere the reading surfaces are zoomed.
  const applySettings = () => {
    const s = sim.state?.get('settings') || {}, ts = s.textSize || 1, R = document.documentElement, B = document.body;
    R.style.setProperty('--ts', ts); B.classList.toggle('still', !!s.reducedMotion); B.classList.toggle('lefty', !!s.leftHanded);
    if (ts !== 1 && ui._adjust == null) { const p = h('span', { style: { position: 'absolute', visibility: 'hidden', whiteSpace: 'nowrap', font: '16px sans-serif' } }, 'measure this line of text'); B.append(p); const a = p.offsetWidth; p.style.webkitTextSizeAdjust = p.style.textSizeAdjust = '200%'; ui._adjust = p.offsetWidth > a * 1.3; p.remove(); }
    R.style.webkitTextSizeAdjust = R.style.textSizeAdjust = ui._adjust && ts !== 1 ? ts * 100 + '%' : '100%'; B.classList.toggle('ts-zoom', ts !== 1 && !ui._adjust);
  };
  sim.state?.on('settings', applySettings); applySettings(); ui.applySettings = applySettings;
  if (matchMedia('(pointer:fine)').matches) document.body.classList.add('has-mouse');
  document.addEventListener('visibilitychange', () => { if (!document.hidden && wantLock) ui.wake(); });

  sim.bus.on('input:back', () => { if (ui.blocking) ui.closeTop(); });
  // Tab opens and shuts the tablet. Inside a dialog it moves between the controls, as everywhere else.
  sim.bus.on('input:tablet', () => {
    if (modals.length) { const list = focusables(modals[modals.length - 1].card); if (list.length) list[(list.indexOf(document.activeElement) + 1) % list.length].focus(); return; }
    if (open) ui.apps.close(); else if (sim.input.mode !== 'none' && apps.has('home')) ui.apps.open('home');
  });
  return ui;
}
