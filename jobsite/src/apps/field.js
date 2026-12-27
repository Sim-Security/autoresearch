// Field office: the superintendent's and field coordinator's desk. Nine sheets, each one a working document with a task in it.
import { createFieldKit, verdictOf } from './field_kit.js';
import { CSS } from './field_css.js';
import log from './field_log.js';
import crane from './field_crane.js';
import laydown from './field_laydown.js';
import lookahead from './field_lookahead.js';
import manpower from './field_manpower.js';
import layout from './field_layout.js';
import pour from './field_pour.js';
import protect, { photos } from './field_protect.js';
const VIEWS = [log, crane, laydown, lookahead, manpower, layout, pour, protect, photos];
export const TASKS = VIEWS.flatMap((v) => v.tasks.map((t) => ({ ...t, view: v.id })));
const KPI = { 'daily-log': 'quality', 'crane-day': 'schedule', deliveries: 'schedule', laydown: 'safety', lookahead: 'schedule', 'trade-day': 'team', 'layout-check': 'quality', 'pour-plan': 'quality', protection: 'quality', 'photo-record': 'quality' };
export default {
  id: 'field',
  init(sim) {
    if (!document.getElementById('css-field')) document.head.append(Object.assign(document.createElement('style'), { id: 'css-field', textContent: CSS }));
    const best = (id) => sim.state.get('apps.field.score', {})[id] ?? null;
    sim.ui.apps.register({
      id: 'field', name: 'Field office', icon: 'hardhat', group: 'site', order: 20, blurb: 'Daily log, crane, deliveries, look-ahead, manpower, layout and pours', roles: ['superintendent', 'field-coordinator', 'project-coordinator', 'project-manager'], tasks: TASKS,
      badge() { const role = sim.state.get('role'); return TASKS.filter((t) => best(t.id) == null && (!role || t.roles.includes(role))).length; },
      mount(el, { params, bar }) {
        const k = createFieldKit(sim), { h } = k; const scroll = h('div', { class: 'fo-scroll' }), foot = h('div', { class: 'fo-foot' }); el.append(h('div', { class: 'fo' }, scroll, foot)); const timers = new Set(); let where = null; const head = bar?.querySelector('h1');
        const ctx = {
          ...k, params: {}, back: null, best,
          show({ title, body, foot: f, fit }) { if (head) head.textContent = title || 'Field office'; scroll.className = 'fo-scroll' + (fit ? ' fit' : ''); scroll.replaceChildren(...body.flat(9).filter(Boolean)); scroll.scrollTop = 0; foot.parentNode.classList.toggle('big', big()); room.disconnect(); foot.replaceChildren(...(f ? [h('div', { class: 'fo-status' }, f.status), h('div', { class: 'fo-acts' }, f.actions)] : [])); for (const c of foot.children) room.observe(c); },
          go(id, p = {}) { stopAll(); const v = VIEWS.find((x) => x.id === id) || VIEWS[0]; where = v.id; ctx.params = p; ctx.back = null; const first = v.tasks.find((t) => t.id === p.start) || v.tasks[0]; ctx.fxOn = k.fxOn = best(first.id) == null; v.view(ctx); },
          hub() { stopAll(); where = null; ctx.back = null; hub(); },
          every(ms, fn) { const t = setInterval(() => { try { fn(); } catch (e) { clearInterval(t); sim.fault('field office', e); } }, ms); timers.add(t); return t; }, stop(t) { clearInterval(t); timers.delete(t); },
          load: (key, d) => { const v = sim.state.get('apps.field.' + key); return v == null ? d ?? null : JSON.parse(JSON.stringify(v)); }, save: (key, v) => sim.state.set('apps.field.' + key, JSON.parse(JSON.stringify(v))),
          finish(task, score, detail) { const was = best(task), top = Math.max(was ?? 0, score); sim.state.set('apps.field.score.' + task, top); if (was == null) { const d = score >= 90 ? 3 : score >= 70 ? 1 : -1; sim.score?.kpi?.(KPI[task], d, TASKS.find((t) => t.id === task).title); } k.fxOn = false; sim.audio?.play?.(score >= 70 ? 'success' : 'fail'); sim.ui.apps.completeTask('field', task, score, detail); return top; },
          scoreTag(task) { const s = best(task); return s == null ? h('span', { class: 'fo-res todo' }, 'To do') : h('span', { class: 'fo-res ' + verdictOf(s).c, title: verdictOf(s).t }, s); },
        };
        const big = () => (sim.state.get('settings.textSize') || 1) >= 1.15; const room = new ResizeObserver(() => { const f = foot.firstChild, a = foot.lastChild; if (f) foot.parentNode.style.setProperty('--acts', f.offsetHeight + a.offsetHeight + 40 + 'px'); });
        const stopAll = () => { for (const t of timers) clearInterval(t); timers.clear(); };
        const hub = () => {
          const role = sim.state.get('role'); const next = VIEWS.find((v) => v.tasks.some((t) => best(t.id) == null && (!role || t.roles.includes(role)))); const done = TASKS.filter((t) => best(t.id) != null).length;
          ctx.show({ title: 'Field office', body: [
            h('section', { class: 'fo-day' }, h('div', { class: 'fo-day-h' }, h('div', null, h('h2', null, 'Tuesday 6 October 2026'), h('p', null, 'Patient Care Tower, job day 583')), ctx.hat('gc', 40)), ctx.cells([['On site', '214 people'], ['Next pour', 'Thu 05:00, 210 m3'], ['Wind now', '18, gust 29 km/h'], ['Tasks done', `${done} of ${TASKS.length}`]])),
            h('nav', { class: 'fo-index', 'aria-label': 'Sheet index' }, VIEWS.map((v) => { const s = v.tasks.map((t) => best(t.id)); const got = s.filter((x) => x != null); const tag = got.length < s.length ? h('span', { class: 'fo-res todo' }, got.length ? `${got.length} of ${s.length}` : 'To do') : ctx.scoreTag(v.tasks.reduce((a, b) => best(a.id) <= best(b.id) ? a : b).id); return h('button', { type: 'button', class: 'fo-ix' + (v === next ? ' mine' : ''), data: { view: v.id }, onClick: () => ctx.go(v.id) }, h('span', { class: 'fo-ix-n' }, v.no), h('span', null, h('b', null, v.name), h('small', null, v.blurb)), tag); })),
            next && h('p', { class: 'fo-key' }, h('i'), role ? 'Next one for your role' : 'Start here'),
          ] });
        };
        const startTask = (id) => { const t = TASKS.find((x) => x.id === id); if (t) ctx.go(t.view, { start: id }); };
        if (params.view) ctx.go(params.view); else hub();
        return { unmount() { stopAll(); room.disconnect(); }, startTask, back() { if (ctx.back) { const b = ctx.back; b(); return true; } if (where) { ctx.hub(); return true; } return false; } };
      },
    });
  },
};
