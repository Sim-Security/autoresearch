// Safety app: HSE daily sheet, permits, records, indicators and library, plus nine hands-on tasks (one file each).
import { CSS } from './safety_css.js';
import { createKit } from './safety_kit.js';
import { createPages } from './safety_pages.js';
import * as toolbox from './safety_toolbox.js';
import * as flha from './safety_flha.js';
import * as lockout from './safety_lockout.js';
import * as excavation from './safety_excavation.js';
import * as lift from './safety_lift.js';
import * as hotwork from './safety_hotwork.js';
import * as icra from './safety_icra.js';
import * as investigate from './safety_investigate.js';
import * as emergency from './safety_emergency.js';
const TASKS = [toolbox, flha, lockout, excavation, lift, hotwork, icra, investigate, emergency];
export const metas = TASKS.map((t) => t.meta);
const NAV = [['today', 'Today'], ['permits', 'Permits'], ['records', 'Records'], ['numbers', 'Indicators'], ['library', 'Library']];
const PERMIT_TASKS = ['hot-work', 'excavation', 'critical-lift', 'lockout', 'icra'];

export default { id: 'safety', init(sim) {
  if (!document.getElementById('css-safety')) { const s = document.createElement('style'); s.id = 'css-safety'; s.textContent = CSS; document.head.append(s); }
  const app = sim.ui.apps.register({
    id: 'safety', name: 'Safety', icon: 'shield', group: 'site', order: 24, blurb: 'Hazard assessments, permits, toolbox talks, near misses and the emergency plan',
    badge: () => { const done = sim.state.get('apps.safety.done', {}); return PERMIT_TASKS.filter((id) => !done[id]).length; },
    mount(el, { params, bar }) {
      const { h } = sim.ui; const kit = createKit(sim); let tab = NAV.some(([id]) => id === params.tab) ? params.tab : 'today', runner = null, scroll = 0; const h1 = bar?.querySelector('h1');
      const setTitle = (t) => { if (h1) h1.textContent = t; };
      const hub = (top) => { runner = null; el.classList.remove('sf-in-task'); setTitle('Safety'); const nav = h('div', { class: 'sf-nav', role: 'tablist' }, NAV.map(([id, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(id === tab), data: { tab: id }, onClick: () => { tab = id; hub(true); } }, t))); el.replaceChildren(h('div', { class: 'sf-hub' }, nav, pages[tab]())); el.scrollTop = top ? 0 : scroll; const cur = nav.querySelector('[aria-selected=true]'); if (cur) nav.scrollLeft = cur.offsetLeft - 60; };
      const start = (id) => { const mod = TASKS.find((t) => t.meta.id === id); if (!mod) return; runner?.stop(); if (!runner) scroll = el.scrollTop; el.replaceChildren(); el.classList.add('sf-in-task'); el.scrollTop = 0;
        runner = kit.run(el, mod.create(kit), { setTitle, onExit: () => { runner?.stop(); hub(); }, onDone: (score, detail) => { const best = sim.state.get('apps.safety.done', {})[id]?.score ?? -1; sim.state.set('apps.safety.done.' + id, { score: Math.max(best, score), last: score }); sim.ui.apps.completeTask('safety', id, score, { detail }); } }); };
      const pages = createPages({ kit, app, tasks: metas, openTask: start, rerender: (top) => { if (!top) scroll = el.scrollTop; hub(top); } });
      if (params.doc) { tab = 'library'; pages.setDoc(params.doc); } hub(true);
      return { startTask: start, unmount() { runner?.stop(); }, back() { if (runner) { const r = runner; const leave = () => { r.stop(); hub(); }; if (r.dirty) sim.ui.confirm('Leave this task?', 'Your answers so far will be lost.', 'Leave', 'Keep going').then((v) => { if (v && runner === r) leave(); }); else leave(); return true; } if (pages.back(tab)) { hub(true); return true; } if (tab !== 'today') { tab = 'today'; hub(true); return true; } return false; } };
    },
  });
  app.tasks = metas.map(({ id, title, brief, roles }) => ({ id, title, brief, roles }));
} };
