// Model & clash: a small BIM coordination tool for the Level 4 north corridor. See bim_l4_model.js for the data.
import { MODEL, SYSTEMS } from './bim_l4_model.js';
import { RULES, ALL_RULES, preEdits, runClash, groupClashes } from './bim_clash.js';
import { createSession, money, mm } from './bim_ui.js';
import { createOverlay } from './bim_overlay.js';
import { CSS, CHIP } from './bim_css.js';
import { firstRun, corridor } from './bim_tasks_a.js';
import { clearance, fieldVsModel } from './bim_tasks_b.js';
import { sleeves, signoff } from './bim_tasks_c.js';
import { addKnowledge } from './bim_learn.js';
export const TASKS = [
  { id: 'first-run', title: 'Sort the first clash run', brief: 'Six trades just landed in one model. Run the test, then separate real problems from noise.', roles: ['vdc', 'project-coordinator', 'field-coordinator'], mins: 6, run: firstRun },
  { id: 'corridor-l4', title: 'Clear the Level 4 corridor', brief: 'Drain, duct and tray fight for one ceiling (RFI-0412). Get to zero hard clashes and keep the ceiling at 2750.', roles: ['vdc', 'field-coordinator', 'project-manager'], mins: 10, run: corridor },
  { id: 'clearance', title: 'Room to service it', brief: 'Nothing touches, but can anyone reach the VAV controls, the valves and the panels?', roles: ['vdc', 'field-coordinator', 'qaqc'], mins: 6, run: clearance },
  { id: 'sleeves', title: 'Check the sleeves before pour 14', brief: 'Level 6 pours Thursday at 05:00. Compare the deck survey with the sleeve drawing while a fix is still cheap.', roles: ['field-coordinator', 'project-coordinator', 'superintendent'], mins: 7, run: sleeves },
  { id: 'signoff', title: 'Run the sign-off meeting', brief: 'Set the agenda, hold the line on who signs, and issue a sign-off sheet the shops can build from.', roles: ['vdc', 'project-manager', 'superintendent'], mins: 6, run: signoff },
  { id: 'field-vs-model', title: 'The duct is 90 mm low', brief: 'The laser scan does not match the signed model. Measure it, find out why and decide what happens next.', roles: ['field-coordinator', 'superintendent', 'vdc'], mins: 6, run: fieldVsModel },
];
const STATUS = ['New', 'Active', 'Reviewed', 'Resolved'];
const TRADE_KEYS = ['sanitary', 'hvac', 'sprinkler', 'hydronic', 'domestic', 'medgas', 'tray', 'lowvolt'];
const app = {
  id: 'bim', name: 'Model & clash', icon: 'cube', group: 'plan', order: 24, roles: ['vdc', 'field-coordinator', 'project-coordinator', 'superintendent', 'project-manager'], model: MODEL,
  blurb: 'Fly through the Level 4 ceiling model, run clash tests and settle who moves.',
  tasks: TASKS.map(({ id, title, brief, roles }) => ({ id, title, brief, roles })), badge: () => 0,
  mount(el, { sim, params, tools }) {
    if (!document.getElementById('css-bim')) document.head.append(sim.ui.h('style', { id: 'css-bim', text: CSS + CHIP }));
    const S = createSession(sim, el, app, params), { h, view } = S; let tab = 'tasks', open = null;
    const site = h('button', { type: 'button', class: 'btn', style: { padding: '8px 12px' }, 'aria-label': 'See it on site', onClick: () => seeOnSite() }, S.svg('site', 20), 'On site'); tools.append(site);
    const free = () => { const saved = S.load('edits'); S.rules = { ...ALL_RULES }; S.setEdits(saved || preEdits(MODEL), preEdits(MODEL)); };
    const status = (k) => S.load('status', {})[k] || {}; const setStatus = (k, o) => { const all = { ...S.load('status', {}) }; all[k] = { ...(all[k] || {}), ...o }; S.save('status', all); };
    function seeOnSite() {
      const on = sim.bim.on; sim.ui.modal({ title: 'See the model on site', body: [h('p', null, 'The signed-off Level 4 model is drawn over the real ceiling, in place and to scale. What you see through the slab is what should be there.'), h('p', { class: 'sub' }, 'Look for the main supply duct between grid 3 and grid 4.')], actions: [on && { label: 'Turn it off', onClick: () => { sim.bim.overlay(false); } }, { label: on ? 'Leave it on' : 'Turn it on', onClick: () => { sim.bim.overlay(true); sim.ui.toast('Design model is on for Level 4.', { kind: 'good' }); } }, { label: 'Take me to Level 4', kind: 'primary', onClick: () => { sim.bim.overlay(true); setTimeout(() => sim.bim.goto(), 0); } }].filter(Boolean) });
    }
    // ---- free mode: the working model -------------------------------------------
    function home(which) {
      if (which) tab = which; const was = S.task; S.task = null; S.locked = false; S.onPick = null; S.onMarker = (k) => { const g = S.run?.groups.find((x) => x.key === k); if (g) { tab = 'clashes'; open = g.key; S.focusGroup(g, {}); home(); } }; S.onChange = () => { if (tab === 'element' && S.card) S.card.update(); S.save('edits', S.edits); }; S.onSelect = (id) => { if (id) { tab = 'element'; home(); } }; S.onSlide = null; S.note = '';
      if (was) { S.altStage(null); S.fullPage(null); S.run = null; view.markers = []; view.scan = null; view.sectionScan = null; view.zones = false; view.beyond = undefined; view.dims = []; free(); S.clearFocus(); view.home(); S.drawStage(); }
      const tabs = [['tasks', 'Tasks'], ['clashes', 'Clashes', S.run ? S.run.groups.filter((g) => !g.noise).length : 0], ['element', 'Element']].map(([id, label, badge]) => ({ id, label, badge, on: tab === id, go: () => { open = null; home(id); } }));
      if (tab === 'tasks') S.panel({ tabs, flush: true, body: h('div', null, TASKS.map((t) => { const sc = S.load('tasks.' + t.id, 0); return h('button', { type: 'button', class: 'task', data: { task: t.id }, onClick: () => start(t.id) }, h('span', { class: 'box' }, sc ? S.icon('check', 22) : null), h('span', { style: { flex: 1 } }, h('h3', null, t.title), h('p', null, t.brief)), sc ? h('span', { class: 'sc' }, sc) : h('span', { class: 'sub' }, `${t.mins} min`)); })) });
      else if (tab === 'element') { const id = S.selected; S.card = id ? S.elementCard(id) : null; S.panel({ tabs, body: id ? S.card.node : h('div', null, h('h3', null, 'Nothing selected'), h('p', null, 'Tap any duct, pipe, tray or fixture in the model to see its size, height and what it is close to. Then raise it, lower it or shift it.'), h('p', { class: 'sub' }, 'Section view is best for moving things: you see the whole ceiling space end on.'), h('div', { class: 'btns' }, S.btn('Open section view', 'plain', () => S.setMode('section')))) }); }
      else clashes(tabs);
    }
    S.home = home;
    function clashes(tabs) {
      const R = S.run, sel = open && R?.groups.find((g) => g.key === open);
      if (sel) return detail(tabs, sel);
      const chk = (on, label, fn) => h('button', { type: 'button', class: 'btn', 'aria-pressed': String(on), style: { flex: 1, padding: '6px 4px', background: on ? 'var(--ink)' : '#fff', color: on ? '#fff' : '', border: '2px solid var(--ink)' }, onClick: fn }, label);
      const body = h('div', null, h('div', { style: { padding: '10px 12px', borderBottom: '1px solid var(--line)' } }, h('div', { style: { display: 'flex', gap: '6px' } }, [['hard', 'Hard'], ['clearance', '25 mm gap'], ['access', 'Access']].map(([k, l]) => chk(S.types[k], l, () => { S.types[k] = !S.types[k]; if (!Object.values(S.types).some(Boolean)) S.types.hard = true; home(); }))), h('p', { class: 'sub', style: { margin: '8px 0 0' } }, R ? `Run ${R.n}: ${R.list.length} clashes in ${R.groups.length} groups${S.stale ? '. The model changed since, so run it again.' : '.'}` : 'Hard means two things occupy the same space. The other two find work that fits but cannot be built or serviced.')),
        R && R.groups.length === 0 ? h('p', { class: 'empty' }, 'No clashes with these rules.') : h('div', { class: 'rows' }, (R?.groups || []).map((g) => row(g))), S.gone?.length ? h('ul', { class: 'rows' }, S.gone.map((g) => h('li', null, h('span', { class: 'no green' }, S.icon('check', 18)), h('span', { class: 'grow' }, h('b', null, S.titleOf(g)), h('small', null, 'Resolved in this run'))))) : null);
      S.panel({ tabs, flush: true, keepScroll: true, body, foot: [S.btn(`Rules: ${Object.values(S.rules).filter(Boolean).length} on`, 'plain', rulesSheet), R && S.btn('Report', 'plain', report), S.btn('Run clash test', 'primary', async () => { await S.test(); home(); }, { id: 'run' })] });
    }
    const row = (g) => { const st = status(g.key); return h('button', { type: 'button', data: { g: g.key }, onClick: () => { open = g.key; S.focusGroup(g); home(); } }, S.thumb(g), h('span', { class: 'grow' }, h('b', null, `${g.num}. ${S.titleOf(g)}`), h('small', null, `${g.n > 1 ? g.n + ' places, ' : ''}${S.sizeOf(g)}`), h('small', null, `${st.s || 'New'}${st.trade ? ', ' + SYSTEMS[st.trade].co : ''}`))); };
    function detail(tabs, g) {
      const st = status(g.key), c = g.worst; if (!st.s) setStatus(g.key, { s: 'Active' });
      const card = (id) => { const e = MODEL.byId.get(id); return h('button', { type: 'button', class: 'pick' + (e.fix ? ' no' : ''), onClick: () => { S.select(id); } }, h('b', null, S.sw(e.sys), ' ', id), h('small', null, e.name), h('small', null, SYSTEMS[e.sys].co), h('em', null, e.fix ? 'Fixed' : 'Move this one')); };
      S.panel({ tabs, body: h('div', null, h('h3', null, `${g.num}. ${S.titleOf(g)}`), h('p', { class: 'sub' }, `${g.n > 1 ? g.n + ' places. Worst: ' : ''}${S.sizeOf(g)}, at ${Math.round((c.at[1] - MODEL.FLOOR) * 1000)} above floor.`), h('div', { class: 'pair' }, card(c.a), card(c.b)), h('b', null, 'Status'), h('div', { class: 'seg', style: { margin: '4px 0 12px' } }, STATUS.map((s) => h('button', { type: 'button', 'aria-pressed': String((status(g.key).s || 'Active') === s), onClick: () => { setStatus(g.key, { s }); home(); } }, s))), h('b', null, 'Assigned to'), h('div', { class: 'btns', style: { marginTop: '4px' } }, TRADE_KEYS.filter((k) => [...g.els].some((i) => MODEL.byId.get(i)?.sys === k)).map((k) => h('button', { type: 'button', class: 'btn', style: status(g.key).trade === k ? { background: 'var(--hl)' } : {}, onClick: () => { setStatus(g.key, { trade: k }); home(); } }, `${SYSTEMS[k].person}, ${SYSTEMS[k].name.toLowerCase()}`)))), foot: [S.btn('Back to list', 'plain', () => { open = null; S.clearFocus(); home(); }), S.btn('Section here', 'primary', () => { S.setMode('section'); S.focusGroup(g); })] });
    }
    function rulesSheet() { const body = h('div'); const draw = () => body.replaceChildren(h('p', null, 'Rules keep the report short enough to act on. Each one hides a kind of overlap that is not a coordination problem.'), ...Object.entries(RULES).map(([k, r]) => h('button', { type: 'button', class: 'bim-chk', 'aria-pressed': String(!!S.rules[k]), onClick: () => { S.rules[k] = !S.rules[k]; draw(); } }, h('span', { class: 'bx' }, S.rules[k] ? S.icon('check', 18) : null), h('span', null, h('b', null, r.name), h('small', null, r.note))))); draw(); sim.ui.modal({ title: 'Clash rules', body, actions: [{ label: 'Done', kind: 'primary' }], onClose: () => home() }); }
    function report() {
      const R = S.run; const cell = (l, v) => h('div', null, h('small', null, l), v); sim.ui.modal({ title: 'Clash report', wide: true, body: [h('div', { class: 'bim-title' }, cell('Project', 'Riverbend General Hospital'), cell('Model', 'L4 north corridor, federated'), cell('Report', `CR-L4-${String(R.n).padStart(2, '0')}`), cell('Date', '6 Oct 2026'), cell('Prepared for', 'Kestrel Vale Constructors')), el.clientWidth < 700 ? h('div', null, R.groups.map((g) => h('div', { class: 'bim-rep' }, S.thumb(g), h('div', null, h('b', null, `${g.num}. ${S.titleOf(g)}`), h('small', null, `${g.n > 1 ? g.n + ' places, worst ' : ''}${S.sizeOf(g)}`), h('small', null, h('b', null, status(g.key).s || 'New'), `, ${status(g.key).trade ? SYSTEMS[status(g.key).trade].co : 'not assigned'}`))))) : sim.ui.table([{ key: 'v', label: 'View', render: (g) => S.thumb(g) }, { key: 'n', label: 'Clash', render: (g) => `${g.num}. ${S.titleOf(g)}` }, { key: 'c', label: 'Count', align: 'right', render: (g) => g.n }, { key: 'w', label: 'Worst', render: (g) => S.sizeOf(g) }, { key: 's', label: 'Status', render: (g) => status(g.key).s || 'New' }, { key: 't', label: 'Assigned', render: (g) => (status(g.key).trade ? SYSTEMS[status(g.key).trade].co : 'Not assigned') }], R.groups)], actions: [{ label: 'Close', kind: 'primary' }] });
    }
    function start(id) { const t = TASKS.find((x) => x.id === id); if (!t) return; if (S.task) { S.altStage(null); S.fullPage(null); view.scan = null; view.sectionScan = null; view.zones = false; view.beyond = undefined; view.dims = []; } S.task = id; S.run = null; S.gone = []; view.markers = []; view.box = null; view.setTool(null); view.xray = false; S.types = { hard: true, clearance: false, access: false }; S.rules = { ...ALL_RULES }; S.onPick = S.onMarker = S.onSelect = S.onChange = S.onSlide = null; S.locked = false; S.note = ''; S.clearFocus(); t.run(S); S.drawStage(); }
    S.start = start; S.confirmExit = async () => { if (await sim.ui.confirm('Leave this task?', 'Your moves in this task will be lost. Scores you already earned stay.', 'Leave', 'Stay')) home('tasks'); };
    free(); home(); const kick = setTimeout(() => view.home(), 0);
    return { unmount() { clearTimeout(kick); S.dispose(); }, back() { if (S.task) { S.confirmExit(); return true; } if (open) { open = null; S.clearFocus(); home(); return true; } return false; }, startTask: start, session: S };
  },
};
export default {
  id: 'bim',
  init(sim) { sim.bim = createOverlay(sim); sim.ui.apps.register(app); if (!document.getElementById('css-bim')) document.head.append(sim.ui.h('style', { id: 'css-bim', text: CSS + CHIP })); addKnowledge(sim); },
};
export { app, runClash, groupClashes, money, mm };
