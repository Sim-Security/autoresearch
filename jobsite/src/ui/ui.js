// UI layer: DOM on top of the canvas. Builders use sim.ui.* only; look & feel lives in src/ui/styles.css.
import { ICONS } from './icons.js';
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const k in attrs) { const v = attrs[k]; if (v == null || v === false) continue; if (k === 'class') el.className = v; else if (k === 'style' && typeof v === 'object') { for (const p in v) p.startsWith('--') ? el.style.setProperty(p, v[p]) : (el.style[p] = v[p]); } else if (k === 'on') for (const e in v) el.addEventListener(e, v[e]); else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v); else if (k === 'text') el.textContent = v; else if (k === 'html') el.innerHTML = v; else if (k === 'data') Object.assign(el.dataset, v); else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v; else el.setAttribute(k, v === true ? '' : v); }
  const add = (c) => { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(add); else el.append(c.nodeType ? c : document.createTextNode(String(c))); }; kids.forEach(add); return el;
}
export function icon(name, size = 22) { const s = document.createElement('span'); s.className = 'ico'; s.style.width = s.style.height = size + 'px'; s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.dot}</svg>`; return s; }
export function createUI(sim) {
  const root = document.getElementById('ui'); const layers = {}; for (const n of ['hud', 'screen', 'modal', 'toast', 'fade']) { layers[n] = h('div', { class: 'layer layer-' + n }); root.append(layers[n]); }
  const apps = new Map(); let open = null; const modals = [];
  const sync = () => { const block = !!open || modals.length > 0; document.body.classList.toggle('ui-open', block); if (block !== sync.last) { sync.last = block; sim.bus.emit('ui:blocking', block); } };
  const ui = {
    h, icon, root, layers,
    get blocking() { return !!open || modals.length > 0; }, get openApp() { return open?.id || null; },
    toast(text, o = {}) { const el = h('div', { class: 'toast toast-' + (o.kind || 'info'), role: 'status' }, o.icon && icon(o.icon, 20), h('div', null, o.title && h('strong', null, o.title), h('span', null, text))); layers.toast.append(el); while (layers.toast.children.length > 3) layers.toast.firstChild.remove(); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 350); }, o.ms || 3800); return el; },
    // {title, kicker, body: Node|string|Node[], actions:[{label, kind:'primary|danger|plain', value, onClick, keep:true}], wide, dismiss:true, onClose}
    modal(o) {
      let done; const promise = new Promise((r) => { done = r; }); const prevFocus = document.activeElement;
      const close = (v) => { const i = modals.indexOf(rec); if (i < 0) return; modals.splice(i, 1); wrap.classList.add('out'); setTimeout(() => wrap.remove(), 200); sync(); o.onClose?.(v); done(v); prevFocus?.focus?.(); };
      const body = h('div', { class: 'modal-body' }, typeof o.body === 'string' ? o.body.split('\n\n').map((p) => h('p', null, p)) : o.body);
      const acts = h('div', { class: 'modal-actions' }, (o.actions || [{ label: 'Close', kind: 'primary' }]).map((a) => h('button', { class: 'btn btn-' + (a.kind || 'plain'), type: 'button', onClick: async () => { const r = await a.onClick?.(api); if (!a.keep && r !== false) close(a.value ?? a.label); } }, a.icon && icon(a.icon, 18), a.label)));
      const card = h('div', { class: 'modal' + (o.wide ? ' modal-wide' : '') + (o.class ? ' ' + o.class : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title || 'Dialog' }, (o.title || o.kicker) && h('header', { class: 'modal-head' }, h('div', null, o.kicker && h('div', { class: 'kicker' }, o.kicker), o.title && h('h2', null, o.title)), o.dismiss !== false && h('button', { class: 'icon-btn', 'aria-label': 'Close', onClick: () => close(null) }, icon('x'))), body, acts);
      const wrap = h('div', { class: 'modal-wrap', on: { pointerdown: (e) => { if (e.target === wrap && o.dismiss !== false) close(null); } } }, card); layers.modal.append(wrap); const api = { close, el: card, body, actions: acts, promise, then: promise.then.bind(promise) }; const rec = { close, o }; modals.push(rec); sync(); return api;
    },
    closeTop() { const m = modals[modals.length - 1]; if (m) { if (m.o.dismiss !== false) m.close(null); return true; } if (open) { ui.apps.close(); return true; } return false; },
    // options: [{label, sub, value, icon}] -> Promise(value | null)
    choice({ title, kicker, text, options, dismiss = true }) { return new Promise((res) => { const m = ui.modal({ title, kicker, dismiss, body: [text && h('p', null, text), h('div', { class: 'choices' }, options.map((o, i) => h('button', { class: 'choice', type: 'button', onClick: () => { res(o.value ?? i); m.close(); } }, o.icon && icon(o.icon), h('span', null, h('b', null, o.label), o.sub && h('small', null, o.sub)))))], actions: [], onClose: () => res(null) }); }); },
    confirm(title, text, yes = 'Yes', no = 'Cancel') { return ui.modal({ title, body: text, actions: [{ label: no, value: false }, { label: yes, kind: 'primary', value: true }] }).promise.then((v) => v === true); },
    async fade(fn, text) { const el = layers.fade; el.textContent = text || ''; el.classList.add('on'); await new Promise((r) => setTimeout(r, 260)); try { await fn?.(); } finally { await new Promise((r) => setTimeout(r, 120)); el.classList.remove('on'); } },
    tabs(defs, initial) { const body = h('div', { class: 'tab-body' }); const bar = h('div', { class: 'tabs', role: 'tablist' }); let cur = null; const el = h('div', { class: 'tabbed' }, bar, body); el.select = (id) => { const d = defs.find((x) => x.id === id) || defs[0]; cur = d.id; for (const b of bar.children) b.setAttribute('aria-selected', b.dataset.id === cur); body.replaceChildren(); body.scrollTop = 0; d.render(body); }; for (const d of defs) bar.append(h('button', { class: 'tab', role: 'tab', type: 'button', data: { id: d.id }, onClick: () => el.select(d.id) }, d.icon && icon(d.icon, 18), d.label, d.badge && h('em', { class: 'count' }, d.badge))); el.select(initial || defs[0].id); return el; },
    // columns: [{key, label, align, render(row)}]
    table(cols, rows, o = {}) { return h('div', { class: 'table-wrap' }, h('table', { class: 'table' }, h('thead', null, h('tr', null, cols.map((c) => h('th', { style: { textAlign: c.align || 'left' } }, c.label)))), h('tbody', null, rows.map((r) => h('tr', { onClick: o.onRow ? () => o.onRow(r) : null, class: o.onRow ? 'clickable' : null }, cols.map((c) => h('td', { style: { textAlign: c.align || 'left' } }, c.render ? c.render(r) : r[c.key]))))))); },
    meter(value, max = 100, kind = '') { return h('div', { class: 'meter ' + kind, role: 'meter', 'aria-valuenow': Math.round(value) }, h('i', { style: { width: Math.max(0, Math.min(100, value / max * 100)) + '%' } })); },
    tag(text, kind = '') { return h('span', { class: 'tag ' + kind }, text); },
    // Screens: full-screen app host. App = {id, name, icon, group, order, blurb, roles?:[ids], badge?():number, mount(el, {sim, close, params}) -> {unmount?, startTask?(id)}}
    apps: {
      map: apps, list: () => [...apps.values()].sort((a, b) => (a.order ?? 50) - (b.order ?? 50)), register(app) { apps.set(app.id, app); return app; }, get: (id) => apps.get(id),
      open(id, params = {}) { const app = apps.get(id); if (!app) { ui.toast('That app is not installed: ' + id, { kind: 'warn' }); return null; } if (open) ui.apps.close(true); const body = h('div', { class: 'app-body app-' + id }); const bar = h('header', { class: 'app-bar' }, h('button', { class: 'icon-btn', 'aria-label': 'Back', onClick: () => (inst?.back?.() !== true) && (id === 'home' ? ui.apps.close() : ui.apps.open('home')) }, icon('back')), h('h1', null, app.name), h('div', { class: 'app-tools' }), h('button', { class: 'icon-btn', 'aria-label': 'Close tablet', onClick: () => ui.apps.close() }, icon('x'))); const el = h('section', { class: 'app', 'aria-label': app.name }, bar, body); layers.screen.append(el); let inst = null; open = { id, el, app }; sync(); try { inst = app.mount(body, { sim, params, close: () => ui.apps.close(), tools: bar.children[2], bar }) || {}; } catch (e) { sim.fault('app ' + id, e); body.append(h('p', { class: 'empty' }, 'This app hit a problem and could not open.')); inst = {}; } open.inst = inst; sim.bus.emit('app:open', { id, params }); if (params.task) inst.startTask?.(params.task); return inst; },
      close(silent) { if (!open) return; const o = open; open = null; try { o.inst?.unmount?.(); } catch (e) { sim.fault('app close ' + o.id, e); } o.el.remove(); sim.bus.emit('app:close', { id: o.id }); if (!silent) sync(); },
      // Missions wait for this. score 0..100
      completeTask(app, task, score = 100, detail) { sim.bus.emit('app:task', { app, task, score, detail }); },
    },
    hud: { el: layers.hud, visible(v) { layers.hud.classList.toggle('hidden', !v); } },
    update(dt) { ui.onUpdate?.(dt); },
  };
  return ui;
}
