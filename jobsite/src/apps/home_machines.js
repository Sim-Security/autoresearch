// The machines on the tablet home: a tile for every seat on the site, the tasks behind it, and the way into the seat.
import { LEVELS } from '../config.js';
import { viewAt } from './map_ways.js';

// Easy ones first. A machine that is not in the list comes at the end.
const ORDER = ['tower-crane', 'material-hoist', 'flagger', 'excavator', 'concrete-test', 'compactor', 'dozer', 'skid-steer', 'scissor-lift', 'telehandler', 'forklift', 'mobile-crane', 'concrete-pump', 'power-trowel', 'boom-lift'];
const rank = (id) => { const i = ORDER.indexOf(id); return i < 0 ? 99 : i; }, text = (v, m) => (typeof v === 'function' ? v(m) : v) || '';

export const MACHINE_CSS = `
.app-home .hm-seats{background:var(--paper);border-bottom:2px solid var(--ink)}.app-home .hm-seats .hm-g{padding-bottom:3px}.app-home .hm-seats>p{padding:0 16px 9px;font-size:15.5px;line-height:1.3;color:var(--ink-2)}
.app-home .hm-seat{display:grid;grid-template-columns:28px minmax(0,1fr);gap:2px 10px;align-content:start;min-height:92px;padding:10px 10px 10px 16px;box-shadow:1px 1px 0 var(--ink-3);margin:0 1px 1px 0}.app-home .hm-seat:nth-child(even){padding-left:12px}.app-home .hm-seat:active{background:var(--hl)}.has-mouse .app-home .hm-seat:hover{background:#fffbd1}
.app-home .hm-seat b,.app-home .hm-seat small{display:block}.app-home .hm-seat b{font-size:17px;line-height:1.12}.app-home .hm-seat small{font-size:15px;line-height:1.22;color:var(--ink-2);margin-top:3px}.app-home .hm-seat small.s{color:var(--ink);font-weight:600}
.app-home .hm-more{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:50px;padding:8px 14px 8px 16px;font-weight:700;border-top:2px solid var(--ink);margin-top:-1px;position:relative;background:var(--paper)}.app-home .hm-more:active{background:var(--hl)}
.hm-tasks{border-top:2px solid var(--ink);margin-top:12px}.hm-tasks button{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:center;width:100%;min-height:60px;padding:9px 4px 10px;border-bottom:1px solid var(--ink-3);text-align:left}.hm-tasks button:active{background:var(--hl)}.hm-tasks b{font-size:17.5px;line-height:1.15}.hm-tasks small{grid-column:1;font-size:15px;line-height:1.3;color:var(--ink-2)}.hm-tasks em{grid-column:2;grid-row:1/3;font:700 24px/1 var(--head);font-style:normal;text-align:right}.hm-tasks em.no{font:600 15px/1.2 var(--body);color:var(--ink-2)}
@media(min-width:1000px) and (min-height:481px){.app-home .hm-seat{padding-left:18px!important}}
`;

const bestOf = (sim, id, task) => sim.state.get('machines.' + id)?.best?.[task] ?? sim.score?.bestMachine?.(id, task) ?? null;
// Every seat: { id, name, icon, blurb, tasks:[{ id, title, brief, best }], done, best, at, where, metres }
export function machineList(sim) {
  const p = sim.player.pos, mine = viewAt(p.x, p.y, p.z), spots = new Map((sim.map?.machines?.() || []).map((m) => [m.id, m])), all = [...(sim.machines?.map?.values() || [])].filter((m) => m.seat && m.hidden !== true), twice = (n) => all.filter((m) => m.name === n).length > 1;
  return all.map((m) => {
    const at = spots.get(m.id)?.at || null, v = at && viewAt(...at), floor = v && v !== 'site' ? LEVELS[v]?.name : null, metres = at ? Math.round(Math.hypot(at[0] - p.x, at[2] - p.z)) : null, tasks = (m.tasks || []).map((t) => ({ id: t.id, title: text(t.title, m), brief: text(t.brief, m), best: bestOf(sim, m.id, t.id) })), done = tasks.filter((t) => t.best != null);
    return { id: m.id, name: twice(m.name) && floor && !m.name.includes(floor) ? `${m.name}, ${floor}` : m.name, icon: m.icon || 'wrench', blurb: text(m.blurb, m), tasks, done: done.length, best: done.length ? Math.max(...done.map((t) => t.best)) : null, at, metres, where: metres == null ? '' : v !== mine && floor ? floor : metres < 4 ? 'right here' : metres + ' m' };
  }).sort((a, b) => !a.tasks.length - !b.tasks.length || rank(a.id) - rank(b.id));
}
// Walk-up in one go: you stand beside the seat and its sheet with the tasks is open
export async function toSeat(sim, id, task) {
  const M = sim.machines, imp = M?.impl; if (!M?.get(id) || !imp) return false; const sheet = () => { if (task && sim.missions?.impl?.active?.step?.type !== 'machine') imp.suggest?.(id, task); imp.open(id); };
  if (M.active) { if (M.active.id === id) { sim.ui.apps.close(); sheet(); return true; } sim.ui.toast('Park the machine and climb down first.', { title: `You are still in the ${M.active.name[0].toLowerCase() + M.active.name.slice(1)}`, kind: 'warn' }); return false; }
  sim.ui.apps.close(); const m = sim.map?.machines?.().find((x) => x.id === id), ok = m ? await sim.map.takeTo({ ...m, name: M.get(id).name }) : false; if (ok) sheet(); return ok;
}
export function machineSheet(sim, id) {
  const { h, icon } = sim.ui, m = machineList(sim).find((x) => x.id === id); if (!m) return null; const active = sim.machines.active?.id === id; let box; const go = (task) => { box.close(); sim.audio.play('ui-tap'); setTimeout(() => toSeat(sim, id, task), 0); }, next = m.tasks.find((t) => t.best == null) || m.tasks[0];
  box = sim.ui.modal({ kicker: active ? 'You are in this seat' : m.where ? 'Machine, ' + m.where + (/ m$/.test(m.where) ? ' away' : '') : 'Machine', title: m.name, wide: true, body: [h('p', null, m.blurb),
    m.tasks.length ? h('div', { class: 'hm-tasks' }, m.tasks.map((t) => h('button', { type: 'button', data: { task: t.id }, onClick: () => go(t.id) }, h('b', null, t.title), t.brief && h('small', null, t.brief), t.best != null ? h('em', { 'aria-label': 'Best score ' + t.best }, t.best) : h('em', { class: 'no' }, 'Not tried')))) : h('p', null, 'There is no scored task on this one. Take it for a drive and see how it handles.')],
  actions: [{ label: 'Close' }, { label: active ? 'Pick a task' : 'Go to the seat', kind: 'primary', onClick: () => { setTimeout(() => toSeat(sim, id, next?.id), 0); } }] }); return box;
}
// The section on the home page. all: every machine, otherwise the first few and a row that opens the rest
export function seatSection(sim, { all, few, onAll, tap }) {
  const { h, icon } = sim.ui, list = machineList(sim); if (!list.length) return null; const show = all ? list : list.slice(0, few), tasks = list.reduce((n, m) => n + m.tasks.length, 0), done = list.reduce((n, m) => n + m.done, 0);
  const tile = (m, i) => { const next = m.tasks.find((t) => t.best == null), score = m.best == null ? (m.tasks.length ? 'Not tried' : 'No score') : `Best ${m.best}`; return h('button', { class: 'hm-seat' + (show.length % 2 && i === show.length - 1 ? ' wide' : ''), type: 'button', data: { machine: m.id }, 'aria-label': `${m.name}, ${score.toLowerCase()}${m.where ? ', ' + m.where : ''}`, onClick: () => { tap(); machineSheet(sim, m.id); } }, icon(m.icon, 28), h('span', null, h('b', null, m.name.replace(/([A-Z])-(\d)/, '$1\u2060-\u2060$2')), h('small', null, next ? next.title : m.tasks.length ? 'All tasks done' : 'Just drive it'), h('small', { class: 's' }, score + (m.where ? ', ' + m.where : '')))); };
  return h('section', { class: 'hm-seats', 'aria-label': 'Machines' }, h('h2', { class: 'hm-g' }, 'Take the controls'), h('p', null, done ? `You have done ${done} of ${tasks} operator tasks.` : `${list.length} seats and ${tasks} operator tasks. The easy ones come first.`), h('div', { class: 'hm-grid' + (show.length % 3 ? ' two' : '') }, show.map(tile)), list.length > few && h('button', { class: 'hm-more', type: 'button', 'aria-expanded': String(!!all), onClick: () => { tap(); onAll(!all); } }, h('span', null, all ? 'Show fewer' : `Show all ${list.length} machines`), icon(all ? 'up' : 'down', 22)));
}
