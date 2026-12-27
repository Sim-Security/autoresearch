// Cost & change: the project manager's money. Nine sheets derived from one ledger (finance_data.js) and seven tasks.
import { bindUI, h, modal, runTask, memory, remember, addCSS } from './finance_ui.js';
import { desk, report, changes, contingency, subs, payapp, cashflow, procurement, contracts } from './finance_sheets.js';
import setA from './finance_tasks_a.js';
import setB from './finance_tasks_b.js';
import { registerLearning, topicBody } from './finance_learn.js';

const byId = Object.fromEntries([...setA, ...setB].map((t) => [t.id, t]));
const TASKS = ['forecast', 'price-co41', 'pay-app', 'backcharge', 'scope-gap', 'earned-value', 'delay-notice'].map((id) => byId[id]);
const SHEETS = [['desk', 'This month', desk], ['report', 'Cost report', report], ['changes', 'Changes', changes], ['contingency', 'Contingency', contingency], ['subs', 'Subcontracts', subs], ['payapp', 'Pay application', payapp], ['cashflow', 'Cash flow', cashflow], ['procurement', 'Procurement', procurement], ['contracts', 'Contract types', contracts]];

const TASK_CSS = `
& .quote{grid-template-columns:1fr auto;gap:12px}& .quote .v{font-weight:600}& .quote.mk{color:var(--ink-2)}& button.quote.mk{color:var(--ink)}& .quote.struck span{text-decoration:line-through;text-decoration-color:var(--red);text-decoration-thickness:2px;color:var(--ink-2)}& .quote.fixed span{color:var(--red);font-weight:700}& .quote.picked{background:var(--hl)}& .quote:disabled{color:var(--ink);cursor:default}
& .claims{display:grid;gap:10px}@media(min-width:700px){& .claims,& .docs{grid-template-columns:1fr 1fr}}& .claim{align-content:start;background:var(--paper);border:1px solid var(--ink)!important}& .see{font-size:15px;line-height:1.4;color:var(--ink-2)}& .step{display:grid;grid-template-columns:48px 1fr 48px;gap:10px;align-items:center}& .step .icon-btn{border:2px solid var(--ink);width:48px;height:48px}& .step .icon-btn:disabled{border-color:var(--line);color:var(--ink-3)}& .pct{font:700 26px/1 var(--head)}& .cbar{display:block;height:14px;border:1px solid var(--ink);background:var(--paper);position:relative;margin-top:6px}& .cbar i{display:block;height:100%;background:var(--ink)}& .cbar u{position:absolute;top:-4px;bottom:-4px;width:3px;margin-left:-1px;background:var(--red)}
& .docs{display:grid;gap:12px;align-items:start}& .row>.seg{display:flex;justify-self:stretch}& .row>.seg button{flex:1;padding:6px 4px;line-height:1.15}& .sheet>.seg{justify-self:start}& .seg button:disabled{color:var(--ink-2)}& .seg button[aria-pressed=true]:disabled{color:var(--paper)}
& .frow{padding:12px;border-bottom:1px solid var(--line);display:grid;gap:6px}& .frow:last-child{border:0}& .frow.act{box-shadow:inset 0 0 0 2px var(--ink)}& .frow.ok .bigcalc{color:var(--green)}& .frow .slot{color:var(--ink)}& .frow.no .slot{border-color:var(--red)}& .chip b{font:700 20px/1 var(--head);margin-right:4px}
& .see-ev{color:var(--blue);font-weight:600;font-size:15px;min-height:44px;padding:0}
& .vbar{display:grid;gap:4px}& .vbar[aria-pressed=true]{background:var(--hl)}& .vbar:disabled{color:var(--ink)}& .rowhead{width:100%}
& .cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:6px}& .cal-h{text-align:center;font-size:14px;font-weight:600;color:var(--ink-2)}& .cal button{min-height:46px;border:1px solid var(--ink);background:var(--paper);font-weight:600;display:grid;align-content:center;justify-items:center;padding:0;line-height:1.1}& .cal small{font-size:13px;font-weight:500}& .cal .off{background:var(--line);color:var(--ink-2)}& .cal .start{border:2px solid var(--red);color:var(--red)}& .cal .today{border-width:2px}& .cal button[aria-pressed=true]{background:var(--hl);color:var(--ink)}& .cal .due{outline:3px solid var(--green);outline-offset:-1px}& .cal button:disabled{cursor:default}
& .dgrid{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}@media(min-width:700px){& .dgrid{grid-template-columns:repeat(10,1fr)}}& .dcell{border:1px solid var(--ink);background:var(--paper);min-height:92px;padding:6px 3px;display:grid;gap:5px;align-content:start;justify-items:center;font-weight:600;font-size:14px;color:var(--ink)}& .dcell i{width:100%;height:9px;background:transparent}& .dcell .own{background:var(--blue)}& .dcell .us{background:var(--red)}& .dcell em{font-style:normal;font-size:13px;line-height:1.15;text-align:center;min-height:30px;display:grid;align-content:center}& .dcell[data-v=both]{background:var(--hl)}& .dcell[data-v=none]{background:var(--line)}& .dcell.ok{border:2px solid var(--green)}& .dcell.no{border:2px solid var(--red)}& .dcell.no em{color:var(--red);font-weight:700}
@media(max-height:480px){& .run-bar{padding:6px 14px}& .ticks{margin-top:5px}& .run-foot{padding:5px 14px}& .run-body{padding:10px 14px}}
`;

const app = {
  id: 'finance', name: 'Cost & change', icon: 'money', group: 'money', order: 40, blurb: 'Budget, changes, claims and cash for a $186.0M hospital', roles: ['project-manager', 'project-coordinator', 'superintendent'],
  tasks: TASKS.map((t) => ({ id: t.id, title: t.title, brief: t.brief, roles: t.roles, topic: t.topic })),
  badge() { const t = memory().tasks || {}; return TASKS.filter((x) => !t[x.id]).length; },
  mount(el, { sim, params, bar }) {
    let task = null, tabs = null; const title = bar?.querySelector('h1');
    const goto = (id) => tabs?.select(id);
    const showSheets = (id = 'desk') => { task = null; if (title) title.textContent = app.name; tabs = sim.ui.tabs(SHEETS.map(([sid, label, draw]) => ({ id: sid, label, render: (b) => { remember('sheet', sid); el.scrollTop = 0; draw(b, { tasks: TASKS, startTask, goto }); requestAnimationFrame(() => tabs?.querySelector('[aria-selected=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' })); } })), id); el.replaceChildren(tabs); el.scrollTop = 0; };
    const finish = (t, score, run) => {
      const old = memory().tasks?.[t.id], first = !old; remember('tasks', { ...(memory().tasks || {}), [t.id]: { score, best: Math.max(score, old?.best || 0), tries: (old?.tries || 0) + 1 } });
      sim.ui.apps.completeTask('finance', t.id, score, { title: t.title, first, learn: t.topic, kpi: { [t.kpi || 'cost']: score >= 80 ? 3 : score >= 60 ? 1 : -2 }, wrong: run.log.filter((l) => l.got < .99).map((l) => l.what) });
      if (score >= 60) sim.score?.learn?.(t.topic);
      const take = el.querySelector('.take'); take?.append(h('button', { class: 'btn', type: 'button', style: { justifySelf: 'start' }, onClick: () => modal({ title: sim.knowledge.topics.get(t.topic)?.title || t.title, kicker: 'Read more', wide: true, body: topicBody(h, t.topic) }) }, 'Read more on this'));
    };
    function startTask(id) { const t = byId[id]; if (!t) return; tabs = null; if (title) title.textContent = t.short; task = runTask(el, t, { exit: () => showSheets('desk'), done: (score, run) => finish(t, score, run) }); }
    showSheets(params?.sheet && SHEETS.some((s) => s[0] === params.sheet) ? params.sheet : 'desk');
    const off = sim.state.on('settings.region', () => { if (tabs) showSheets(memory().sheet); });
    return { startTask, unmount() { off?.(); }, back() { if (task) return task.back(); if (tabs && memory().sheet !== 'desk') { goto('desk'); return true; } return false; } };
  },
};
export default { id: 'finance', init(sim) { bindUI(sim); addCSS('css-finance-tasks', TASK_CSS); registerLearning(sim.knowledge); sim.ui.apps.register(app); } };
