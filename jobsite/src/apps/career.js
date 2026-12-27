// Career: who you are on this site, the jobs you can take, what moved your numbers, what you know and what you did today.
// It also keeps the record. The bus says what happened; this module writes it down under state 'apps.career':
//   log: [{d, m, k, t, s?, id?}]   kpi: [{d, m, k, x, v, r}]   tasks: {'app.task': {best, n}}   places: {zone: 1}
// Helpers for other modules are exported below (home.js uses them): roleInfo, jobOf, currentJob, nextJobs, stepLine, startJob, practiceFor, personOf, rankOf, siteDate, clockOf, loadFaces.
import { ROLES } from '../config.js';
import { CSS } from './career_css.js';
import { mountCareer } from './career_view.js';
import { machineList } from './home_machines.js';

// ---------- what each role is ----------
// owns: four things only this person keeps straight · day: a normal day · slip: what goes wrong when it is done badly · lead: who shows you the ropes
export const ROLE_INFO = {
  'project-coordinator': { lead: 'pc-jun', boss: 'Dana Whitlock, Project Manager', topic: 'role-project-coordinator', one: 'Keeps the paper ahead of the work: questions answered, shop drawings approved and material ordered before a crew needs them.',
    owns: ['RFIs: written, chased and closed', 'Submittals and the long-lead log', 'The current drawings, in every hand on site', 'Minutes and action items'], slip: 'A question nobody chases becomes a crew standing still.',
    day: [['07:00', 'Walk the floor where this week\'s questions come from'], ['09:00', 'Clear the RFI and submittal logs: who has the ball?'], ['11:00', 'Chase the designers by phone, then confirm it in writing'], ['13:30', 'Coordination meeting. Minutes go out the same day'], ['15:30', 'Issue the new revision and pull the old sheets']] },
  'field-coordinator': { lead: 'fc-mateo', boss: 'Ray Delacroix, General Superintendent', topic: 'role-field-coordinator', one: 'Runs the next two weeks on the floor: who works where, what they need, and what is in their way.',
    owns: ['The look-ahead and the morning huddle', 'Layout, access, hoist and deliveries', 'Areas ready for the next trade', 'The daily log, with photos'], slip: 'An area that is almost ready costs more than one that is not.',
    day: [['06:45', 'Walk the floors before the crews start'], ['07:15', 'Huddle with the forepersons: who is where, what is blocking'], ['10:00', 'Clear one blocker: access, layout or material'], ['13:00', 'Book tomorrow\'s hoist and crane'], ['16:00', 'Daily log, headcount and photos']] },
  'superintendent': { lead: 'super-ray', boss: 'Dana Whitlock, Project Manager', topic: 'role-superintendent', one: 'Decides how the building gets built: the order of work, the crews, the crane and the clock.',
    owns: ['Sequence and flow between the trades', 'Safe work, and the call to stop it', 'Weekly promises from every foreperson', 'Crane, hoist and site logistics'], slip: 'Stack three trades in one corridor and all three slow down.',
    day: [['06:30', 'Weather, crane and whatever happened overnight'], ['07:00', 'Toolbox talk and the gate'], ['09:30', 'Walk the critical path from the top floor down'], ['13:00', 'Foreperson meeting: what will be finished by Friday?'], ['16:30', 'Set up tomorrow']] },
  'project-manager': { lead: 'pm-dana', boss: 'Kestrel Vale head office', topic: 'role-project-manager', one: 'Answers for the money, the contract and the promise to the owner.',
    owns: ['The budget and the final cost forecast', 'Changes, notices and claims', 'Trust with the owner and the designers', 'What could hurt the job next month'], slip: 'Bad news told late costs twice.',
    day: [['07:30', 'Walk the job with the superintendent'], ['09:00', 'Cost report: what changed since last week, and why'], ['11:00', 'Price and settle a change'], ['14:00', 'Owner meeting'], ['16:00', 'Forecast, notices and long-lead items']] },
  'hse': { lead: 'hse-ife', boss: 'Ray Delacroix on site, and the head office safety director', topic: 'role-hse', one: 'Helps every crew see what could hurt them, and stops the work when it will.',
    owns: ['Hazard assessments and permits', 'Orientation and toolbox talks', 'Inspections, near misses and investigations', 'The emergency plan'], slip: 'A form signed in the trailer never stopped anybody falling.',
    day: [['06:45', 'Overnight reports, weather and the permits for today'], ['07:00', 'Toolbox talk with one crew'], ['08:30', 'Walk the high-risk work: edges, lifts, digging, hot work'], ['13:00', 'Follow up a near miss with the people who saw it'], ['15:30', 'Close out hazards and set tomorrow\'s permits']] },
  'qaqc': { lead: 'qc-lena', boss: 'Dana Whitlock, Project Manager', topic: 'role-qaqc', one: 'Checks the work against the drawings while it can still be fixed cheaply.',
    owns: ['Inspection and test plans', 'Hold points, before anything is covered', 'Non-conformances and the deficiency list', 'Mock-ups, tests and photo evidence'], slip: 'Once the board is on, the wall has to come down to prove a point.',
    day: [['07:15', 'Check what gets covered up today'], ['08:30', 'First-work inspection with a new crew'], ['10:30', 'Pre-pour or in-wall inspection, and sign or hold'], ['13:30', 'Close non-conformances with the trades'], ['15:30', 'File photos and test results by location']] },
  'vdc': { lead: 'vdc-sam', boss: 'Dana Whitlock, Project Manager', topic: 'role-vdc', one: 'Builds the hospital in the model first, so that pipes and ducts argue on a screen and not on a ladder.',
    owns: ['The combined model and the clash log', 'Coordination meetings and sign-off', 'Sleeve and installation drawings', 'Layout points and as-built capture'], slip: 'A clash the model missed is found by a pipefitter with a saw.',
    day: [['07:30', 'Check yesterday\'s installed work against the model'], ['09:00', 'Load new trade models and run the clash test'], ['10:30', 'Sort the clashes: real, minor, already solved'], ['13:00', 'Coordination meeting: one floor, every trade'], ['15:30', 'Issue sleeve drawings and layout points']] },
  'scheduler': { lead: 'sched-grace', boss: 'Dana Whitlock, Project Manager', topic: 'role-scheduler', one: 'Keeps the plan honest: what drives the end date, what has room, and what slipped.',
    owns: ['The baseline and the monthly update', 'The critical path and the float', 'The link from the plan to next week\'s work', 'Delay records, while people remember'], slip: 'A schedule with no logic is a list of hopes.',
    day: [['07:30', 'Walk the critical work and see the real progress'], ['09:30', 'Update actual dates and remaining durations'], ['11:00', 'Recalculate, then ask why the end date moved'], ['13:30', 'Look-ahead with the superintendent'], ['15:30', 'Write up a delay with its cause and its effect']] },
};
export const roleInfo = (id) => (ROLES[id] ? { id, ...ROLES[id], ...ROLE_INFO[id] } : null);
export const hatColor = (role) => (role === 'hse' ? '#2f9e57' : '#ffffff');
export const KPIS = [['safety', 'Safety', 'Hazards seen and dealt with before anyone is hurt'], ['quality', 'Quality', 'Work that matches the drawings the first time'], ['schedule', 'Schedule', 'Crews flowing, with nobody waiting for you'], ['cost', 'Cost', 'Money spent on building, not on fixing'], ['team', 'Team', 'How far people trust what you tell them']];

// ---------- people ----------
let CAST = {}, HATS = {}, faceSvg = null, bustSvg = null;
export async function loadFaces() { if (faceSvg) return; try { const m = await import('./meetings_people.js'); CAST = m.CAST || {}; HATS = m.HATS || {}; faceSvg = m.face; bustSvg = m.portrait; } catch { /* names still work without the portraits */ } }
export function personOf(sim, id) { if (!id) return null; const c = CAST[id], n = sim.npc.get(id); if (!c && !n) return null; return { id, name: c?.name || n?.name || '', job: c?.job || n?.role || '', co: c?.co || '', hat: HATS[c?.hat] || '#fff', face: c && faceSvg ? faceSvg(id, { hat: true }) : '', bust: c && bustSvg ? bustSvg(id, { hat: true, mood: 1 }) : '' }; }

// ---------- dates, ranks, jobs ----------
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function siteDate(day = 1) { const d = new Date(Date.UTC(2026, 9, 5 + Math.max(1, day))); const w = DAYS[d.getUTCDay()], m = MONTHS[d.getUTCMonth()]; return { weekday: w, date: `${d.getUTCDate()} ${m}`, long: `${w} ${d.getUTCDate()} ${m} ${d.getUTCFullYear()}`, short: `${w.slice(0, 3)} ${d.getUTCDate()} ${m.slice(0, 3)}` }; }
export const clockOf = (min) => { const m = ((Math.floor(min) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
// Ranks belong to a role: five steps, named and priced by systems/score.js. The fallback only matters while that module is missing.
const LADDER = [[0, 'First day'], [220, 'Finding your feet'], [600, 'Trusted with a floor'], [1200, 'Runs the building'], [2200, 'Sent to the hard ones']];
export function rankOf(sim, role = sim.state.get('role')) {
  const r = role && sim.score?.rank?.(role), list = role && sim.score?.ranks?.(role); if (r && list?.length) return { i: r.index, name: r.name, xp: r.xp, from: r.from, to: r.to, k: r.progress, next: r.next, list: list.map((x) => ({ name: x.name, xp: x.xp })) };
  const xp = role ? sim.state.get('xp.byRole.' + role, 0) || 0 : 0; let i = 0; LADDER.forEach(([at], k) => { if (xp >= at) i = k; }); const to = LADDER[i + 1]?.[0] ?? null; return { i, name: LADDER[i][1], xp, from: LADDER[i][0], to, k: to == null ? 1 : (xp - LADDER[i][0]) / (to - LADDER[i][0]), next: LADDER[i + 1]?.[1] || null, list: LADDER.map(([x, name]) => ({ xp: x, name })) };
}

const MARK = { done: 'done', active: 'active', paused: 'paused', locked: 'locked', open: 'open' };
// One job as the mission engine sees it: {state: open|locked|active|paused|done, done, best, stars, step, after}
export function jobOf(sim, id) {
  const st = sim.state.get('missions')?.[id] || {}, done = !!st.done || st.status === 'done'; let x = null; try { x = sim.missions.impl?.status?.(id); } catch { x = null; }
  return { state: MARK[x?.state] || (st.status === 'active' ? 'active' : done ? 'done' : 'open'), done, best: st.best ?? (done ? st.score ?? null : null), stars: st.stars ?? x?.stars ?? 0, step: st.step || 0, after: x?.after || null };
}
export function starsOf(sim, id) { return jobOf(sim, id).stars || 0; }
// What the player is on right now, or null. daily: a beat of the site day such as the toolbox talk, not a job of the role.
export function currentJob(sim) {
  const imp = sim.missions.impl, a = imp?.active; if (!imp) return null; const id = a?.id || Object.entries(sim.state.get('missions') || {}).find(([k, m]) => !imp.status && m?.status === 'active' && sim.missions.get(k))?.[0], m = a?.mission || sim.missions.get(id); if (!m) return null;
  const steps = m.steps || [], step = Math.max(0, Math.min(steps.length - 1, a?.index ?? jobOf(sim, id).step)); return { id, m, step, of: steps.length, now: steps[step] || null, daily: !!a?.daily };
}
// Open jobs of a role, the half-finished ones first, then in order. Locked jobs come last and carry job.after.
export function nextJobs(sim, role = sim.state.get('role')) { if (!role || !sim.missions.impl) return []; const rank = { paused: 0, open: 1, locked: 2 }; return sim.missions.list(role).map((m) => ({ m, j: jobOf(sim, m.id) })).filter((x) => x.j.state in rank).sort((a, b) => rank[a.j.state] - rank[b.j.state]).map((x) => ({ ...x.m, job: x.j })); }
// One line for a step, without giving away the question that comes with it.
export function stepLine(sim, s) { if (!s) return ''; if (s.type === 'choice') return s.title || 'Make a call'; if (s.type === 'quiz') return `Answer ${s.ids?.length > 1 ? s.ids.length + ' questions' : 'a question'}`; if (s.type === 'note') return s.title || ''; if (s.text) return s.text; if (s.type === 'talk') return `Talk to ${personOf(sim, s.npc)?.name || 'the crew'}`; if (s.type === 'app') return `Open ${sim.ui.apps.get(s.app)?.name || 'the tablet'}`; if (s.type === 'machine') return `Take the seat: ${sim.machines.get(s.machine)?.name || 'the machine'}`; return { goto: 'Go to the marked spot', inspect: 'Find what is wrong and report it', use: 'Use it' }[s.type] || ''; }
export async function startJob(sim, id) {
  const m = sim.missions.get(id), imp = sim.missions.impl, now = currentJob(sim); if (!m) return false; if (!imp) { sim.ui.toast('Jobs are still being handed out. Try again in a moment.', { kind: 'warn' }); return false; }
  const shut = () => { while (sim.ui.modalCount) { const n = sim.ui.modalCount; sim.ui.closeTop(); if (sim.ui.modalCount === n) break; } sim.ui.apps.close(); };
  if (now?.id === id) { shut(); return true; } const j = jobOf(sim, id); if (j.state === 'locked') { sim.ui.toast(`Finish "${j.after}" first.`, { title: m.title, icon: 'lock' }); return false; }
  if (now && !now.daily && !(await sim.ui.confirm('Change jobs?', `You are on step ${now.step + 1} of ${now.of} in "${now.m.title}". Your place there is kept.`, 'Change', 'Stay on it'))) return false;
  if (m.role && m.role !== sim.state.get('role') && ROLES[m.role]) takeRole(sim, m.role, true); shut(); imp.start(id, { force: true, brief: false }); return true; // the tablet has already shown the brief
}
export function takeRole(sim, role, silent) { if (!ROLES[role] || sim.state.get('role') === role) return; const from = sim.state.get('role'); sim.state.set('role', role); sim.bus.emit('role:change', { role, from }); if (!silent) { sim.audio.play('ui-good'); sim.ui.toast('Report to ' + (personOf(sim, ROLE_INFO[role].lead)?.name || 'the site office') + '.', { title: 'You are now the ' + ROLES[role].name, icon: 'hardhat' }); } }
// Tasks to practise, unfinished first: app tasks for this role and the operator tasks on the machines (those have `machine` instead of `app`), one of each in turn. A task counts as done when the career record or the app's own store has a score for it.
export function practiceFor(sim, role = sim.state.get('role')) {
  const seen = sim.state.get('apps.career.tasks') || {}, own = (a, t) => { const s = sim.state.get('apps.' + a) || {}; for (const k of ['tasks', 'done', 'score', 'scores']) { const v = s[k]?.[t]; if (v != null && v !== false) return typeof v === 'object' ? v.best ?? v.score ?? 0 : Number(v); } return null; };
  const out = []; for (const app of sim.ui.apps.list()) for (const t of app.tasks || []) { if (!t?.id || !t.title) continue; const score = seen[app.id + '.' + t.id]?.best ?? own(app.id, t.id); out.push({ app: app.id, appName: app.name, icon: app.icon, task: t.id, title: t.title, brief: t.brief || '', score, mine: !t.roles || !role || t.roles.includes(role) }); }
  out.sort((a, b) => (b.mine - a.mine) || ((a.score != null) - (b.score != null))); const fresh = (t) => t.mine && t.score == null, seats = machineList(sim).flatMap((m) => m.tasks.map((t) => ({ app: null, machine: m.id, appName: m.name, icon: m.icon, task: t.id, title: t.title, brief: t.brief, score: t.best, mine: true })));
  const a = out.filter(fresh), b = seats.filter(fresh), first = []; for (let i = 0; i < Math.max(a.length, b.length); i++) first.push(...[a[i], b[i]].filter(Boolean)); return [...first, ...out.filter((t) => t.mine && t.score != null), ...seats.filter((t) => t.score != null), ...out.filter((t) => !t.mine)];
}

// ---------- stickers ----------
const nice = (id) => { const t = String(id).replace(/[-_]+/g, ' '); return t[0].toUpperCase() + t.slice(1); };
export function badgesOf(sim) { const got = sim.state.get('badges') || {}, src = sim.score?.badges, list = Array.isArray(src) ? src.map((b) => ({ ...b, on: !!(b.done || got[b.id]) })) : []; for (const id in got) if (got[id] && !list.some((b) => b.id === id)) list.push({ id, name: nice(id), group: 'Other', icon: 'star', how: '', why: '', goal: 1, have: 1, on: true }); return list; }

export const KIND = { role: ['Roles', 'What each seat is there for'], trade: ['Trades', 'Who does what, in what order'], process: ['How work is done', 'From layout to handover'], schedule: ['Scheduling', 'Logic, float and look-aheads'], safety: ['Safety', 'What hurts people and what stops it'], quality: ['Quality', 'Checks, tests and hold points'], system: ['Hospital systems', 'Air, water, gas and power'], machine: ['Machines', 'Cranes, lifts and earthmovers'], document: ['Documents', 'RFIs, submittals and logs'], cost: ['Cost', 'Budgets, changes and claims'], contract: ['Contracts', 'Who owes what to whom'] };

export default {
  id: 'career',
  async init(sim) {
    const { state, bus } = sim; if (!document.getElementById('css-career')) document.head.append(sim.ui.h('style', { id: 'css-career', text: CSS })); await loadFaces();
    // ---- the record
    const stamp = () => ({ d: sim.time.day, m: Math.floor(sim.time.minutes) }), get = () => state.get('apps.career') || {};
    const write = (e) => { const log = [...(get().log || []), { ...stamp(), ...e }]; state.set('apps.career.log', log.length > 260 ? log.slice(-240) : log); };
    const title = (id) => sim.missions.get(id)?.title || nice(id), idOf = (p) => (typeof p === 'string' ? p : p?.id || p?.mission?.id || p?.mission);
    bus.on('mission:start', (p) => { const id = idOf(p); if (id && !p?.daily && !(get().log || []).slice(-60).some((e) => e.k === 'start' && e.id === id && e.d === sim.time.day)) write({ k: 'start', t: 'Started: ' + title(id), id }); });
    bus.on('mission:done', (p) => { const id = idOf(p); if (id && p?.daily) write({ k: 'ok', t: 'Attended: ' + (p.title || nice(id)) }); else if (id) write({ k: 'job', t: 'Finished: ' + title(id), id, s: p?.score ?? jobOf(sim, id).best ?? undefined }); });
    bus.on('inspect:found', (p) => { const d = sim.inspect.get(p?.id); if (d) write({ k: d.kind === 'good' ? 'ok' : 'find', t: (p.correct === false ? 'Looked at: ' : d.kind === 'good' ? 'Checked and correct: ' : 'Found: ') + d.title, id: p.id, s: p.score }); });
    bus.on('app:task', (p) => { if (!p?.app || !p.task) return; const key = p.app + '.' + p.task, was = get().tasks?.[key], app = sim.ui.apps.get(p.app); state.set('apps.career.tasks', { ...(get().tasks || {}), [key]: { best: Math.max(was?.best ?? 0, p.score ?? 0), n: (was?.n || 0) + 1 } }); write({ k: 'task', t: `${app?.name || nice(p.app)}: ${app?.tasks?.find((t) => t.id === p.task)?.title || nice(p.task)}`, id: key, s: p.score }); });
    bus.on('machine:task', (p) => { if (p?.machine) write({ k: 'machine', t: `${sim.machines.get(p.machine)?.name || nice(p.machine)}: ${sim.machines.get(p.machine)?.tasks?.find((t) => t.id === p.task)?.title || nice(p.task || 'task')}`, s: p.score }); });
    bus.on('zone:enter', (p) => { const z = typeof p === 'string' ? p : p?.zone; const id = typeof z === 'object' ? z?.id : z; if (!id || get().places?.[id]) return; state.set('apps.career.places', { ...(get().places || {}), [id]: 1 }); const zone = sim.zones.get?.(id); if (zone?.name) write({ k: 'place', t: `First time ${/^level/i.test(zone.name) ? 'on ' : 'at '}${zone.name}${zone.blurb ? ': ' + zone.blurb[0].toLowerCase() + zone.blurb.slice(1) : ''}` }); });
    bus.on('incident', (p) => write({ k: 'incident', t: p?.title || p?.text || 'Incident on site' }));
    bus.on('kpi:change', (p) => { if (!p?.key || !p.delta) return; queueMicrotask(() => { const list = get().kpi || [], last = list[list.length - 1], now = stamp(), v = Math.round(p.value ?? state.get('kpi.' + p.key, 0)); const same = last && last.k === p.key && last.r === p.reason && last.d === now.d && now.m - last.m < 3; const next = same ? [...list.slice(0, -1), { ...last, x: last.x + p.delta, v }] : [...list, { ...now, k: p.key, x: p.delta, v, r: p.reason || '' }]; state.set('apps.career.kpi', next.length > 220 ? next.slice(-200) : next); }); });
    state.on('learned', (v, path) => { const id = path.startsWith('learned.') ? path.slice(8) : null, t = id && sim.knowledge.topics.get(id); if (t && !(get().log || []).some((e) => e.k === 'learn' && e.id === id)) write({ k: 'learn', t: 'Learned: ' + t.title, id }); });
    state.on('badges', (v, path) => { const id = path.startsWith('badges.') ? path.split('.')[1] : null; if (id && !(get().log || []).some((e) => e.k === 'badge' && e.id === id)) write({ k: 'badge', t: 'New sticker: ' + (badgesOf(sim).find((b) => b.id === id)?.name || nice(id)), id }); });
    bus.on('rank:up', (p) => write({ k: 'rank', t: 'Promoted: ' + (p?.rank || rankOf(sim).name) }));
    sim.career = { roleInfo, currentJob: () => currentJob(sim), nextJobs: (r) => nextJobs(sim, r), startJob: (id) => startJob(sim, id), takeRole: (r) => takeRole(sim, r), practiceFor: (r) => practiceFor(sim, r), rankOf: () => rankOf(sim), log: write };
    sim.ui.apps.register({ id: 'career', name: 'Your career', icon: 'hardhat', group: 'system', order: 10, blurb: 'Jobs, roles, rank, scores and what you did today', mount: mountCareer });
  },
};
