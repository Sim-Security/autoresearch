// Score: five KPIs, experience and ranks per role, badges, and the record of the day. API: sim.score.
//   kpi(key, delta, reason) -> what was applied      xp(n, reason, {role})      learn(topicId) -> true if new      badge(id) -> true if new
//   KPIS, RANKS, badges (definitions with .done, .have, .goal), log (reasons, newest first), rank(role), ranks(role), overall(), stats
//   tasks: best(app, task), hush() (clear messages before opening a dialog), today, day report: dayReport(), closeDay(next), showDay(report, actions)
// Emits kpi:change {key, delta, reason, value} · xp:change {delta, reason, role, total, roleXp} · rank:up {role, rank, index} · badge:earned {id, name} · learn {topic}
//
// Who awards what: the apps field, meetings, inbox, rfi, submittals and quality move the KPIs themselves. For every other app the first finished
// task moves one KPI here. Whatever the app, if it called kpi() in the same breath as completeTask() nothing is added, so points never count twice.
// Finance suggests its change in detail.kpi and calls learn() itself, so detail.learn is ignored.
import { siteDate, absMinutes } from './inspect_rules.js';

export const KPIS = [
  { id: 'safety', name: 'Safety', icon: 'shield', low: 'People have started to look over their shoulder. One more shortcut and somebody gets hurt.', high: 'Crews stop each other before you have to. That is what a good site feels like.' },
  { id: 'quality', name: 'Quality', icon: 'check', low: 'Work is being covered before anyone looks at it. The deficiency list at the end will be long.', high: 'Things get built once. Inspectors have stopped bringing a flashlight.' },
  { id: 'schedule', name: 'Schedule', icon: 'calendar', low: 'Crews arrive and there is nothing ready for them. Float is going out of the door.', high: 'The next crew has a clear floor on the day it was promised.' },
  { id: 'cost', name: 'Cost', icon: 'money', low: 'Contingency is paying for things nobody wrote down.', high: 'No surprises in the monthly report, which is all Dana ever asks for.' },
  { id: 'team', name: 'Team', icon: 'people', low: 'Forepeople have stopped telling you things. You will hear bad news late.', high: 'Forepeople call you before it is a problem. Protect that.' },
];
const KEYS = new Set(KPIS.map((k) => k.id));
export const STEPS = [0, 220, 600, 1200, 2200]; // experience needed for each rank
export const RANKS = {
  'project-coordinator': ['Project Coordinator I', 'Project Coordinator II', 'Senior Project Coordinator', 'Assistant Project Manager', 'Project Manager'],
  'field-coordinator': ['Field Coordinator I', 'Field Coordinator II', 'Senior Field Coordinator', 'Assistant Superintendent', 'Superintendent'],
  'superintendent': ['Assistant Superintendent', 'Superintendent I', 'Superintendent II', 'Senior Superintendent', 'General Superintendent'],
  'project-manager': ['Assistant Project Manager', 'Project Manager I', 'Project Manager II', 'Senior Project Manager', 'Project Executive'],
  'hse': ['HSE Coordinator I', 'HSE Coordinator II', 'Senior HSE Coordinator', 'HSE Manager', 'Regional HSE Manager'],
  'qaqc': ['Quality Coordinator I', 'Quality Coordinator II', 'Senior Quality Coordinator', 'Quality Manager', 'Regional Quality Manager'],
  'vdc': ['VDC Coordinator I', 'VDC Coordinator II', 'Senior VDC Coordinator', 'VDC Manager', 'Regional VDC Manager'],
  'scheduler': ['Scheduler I', 'Scheduler II', 'Senior Scheduler', 'Planning Manager', 'Regional Planning Manager'],
};
// Which KPI a finished task moves, for apps that do not move one themselves
const KPI_OF = { bim: 'quality', drawings: 'quality', schedule: 'schedule', fourd: 'schedule', pullplan: 'schedule', safety: 'safety', finance: 'cost' };
const OWN = new Set(['field', 'meetings', 'inbox', 'rfi', 'submittals', 'quality']);

// have(c) returns how far along you are towards goal. c: { best(app, task), n(stat), size(stat), finds, state }
const all = (app, tasks, min) => (c) => tasks.filter((t) => c.best(app, t) >= min).length;
const B = (id, group, icon, name, how, why, goal, have, uses) => ({ id, group, icon, name, how, why, goal, have, uses });
export const BADGES = [
  B('first-find', 'Safety', 'eye', 'Eyes open', 'Report your first finding.', 'The site only knows what somebody writes down.', 1, (c) => c.n('found')),
  B('stop-work', 'Safety', 'hand', 'Stop means stop', 'Call a stop when a stop is the right call.', 'Everybody on site has the right to stop work. Few use it early enough.', 1, (c) => c.n('stops')),
  B('credit', 'Safety', 'star', 'Catch them doing it right', 'Recognise three examples of good work.', 'What you praise on Monday you see again on Tuesday.', 3, (c) => c.n('praised')),
  B('walk-around', 'Safety', 'wrench', 'Walk around it first', 'Judge a full pre-use inspection correctly on three machines.', 'Most machine defects are visible before the engine starts, to anyone who looks.', 3, (c) => c.size('inspected')),
  B('permits', 'Safety', 'doc', 'Permit holder', 'Score 80 on hot work, lockout and excavation entry.', 'A permit is a conversation with a signature. The conversation is the part that protects people.', 3, all('safety', ['hot-work', 'lockout', 'excavation'], 80), [['safety', 'hot-work'], ['safety', 'lockout'], ['safety', 'excavation']]),
  B('counted', 'Safety', 'people', 'Everyone counted', 'Score 80 on the emergency drill.', 'At a muster point a name matters more than a number.', 1, all('safety', ['emergency'], 80), [['safety', 'emergency']]),
  B('say-it', 'Safety', 'chat', 'Say what went wrong', 'Get to the cause behind the cause of the near miss at the hoist.', 'If the cause you found is a person, you stopped looking too early.', 1, all('safety', ['investigate'], 80), [['safety', 'investigate']]),
  B('step-back', 'Safety', 'warn', 'Heard and moved', 'Get out of the way when you are warned, five times.', 'A shout is the last control that still works. It only works if you move.', 5, (c) => c.n('heeded')),
  B('clean-days', 'Safety', 'shield', 'Five clean days', 'Close five days without an incident.', 'A quiet week is made of small decisions nobody notices.', 5, (c) => c.n('cleanDays')),
  B('toolbox', 'Safety', 'clock', 'Seven o\u2019clock', 'Attend five morning toolbox talks.', 'Ten minutes at seven decide how the next ten hours go.', 5, (c) => c.n('toolbox')),

  B('punch-25', 'Quality', 'list', 'Full notebook', 'Report 25 findings.', 'A list is only useful when it says what, where, who and by when.', 25, (c) => c.n('found')),
  B('sharp', 'Quality', 'target', 'Right the first time', 'Get finding, action, trade and severity right on eight reports.', 'A vague report gets ignored. An exact one gets fixed before lunch.', 8, (c) => c.n('perfect')),
  B('ceiling', 'Quality', 'up', 'Before the ceiling closes', 'Find eight items on Levels 2 to 4.', 'Above a closed ceiling every mistake costs ten times as much to reach.', 8, (c) => ['l2', 'l3', 'l4'].reduce((n, z) => n + (c.stats.byZone?.[z] || 0), 0)),
  B('floor-clear', 'Quality', 'check', 'Floor walked clean', 'Find every item on one level.', 'Knowing one floor completely teaches you what to look for on all the others.', 1, (c) => c.floorsClear()),
  B('shop', 'Quality', 'doc', 'Read before you stamp', 'Score 85 on the door shop drawing review.', 'What you miss on a shop drawing arrives on a truck twelve weeks later.', 1, all('submittals', ['review-shop'], 85), [['submittals', 'review-shop']]),

  B('pour', 'Schedule', 'cube', 'Pour day', 'Score 80 planning and running pour 14.', 'Concrete does not wait. Everything that can be decided before the first truck should be.', 1, all('field', ['pour-plan'], 80), [['field', 'pour-plan']]),
  B('planner', 'Schedule', 'gantt', 'Ask the last planner', 'Score 70 on all four pull plan boards.', 'The person who runs the crew knows what the crew can promise.', 4, all('pullplan', ['pull-l3', 'constraints', 'weekly-ppc', 'takt'], 70), [['pullplan', 'pull-l3'], ['pullplan', 'constraints'], ['pullplan', 'weekly-ppc'], ['pullplan', 'takt']]),
  B('path', 'Schedule', 'chart', 'On the critical path', 'Score 80 on three schedule tasks.', 'Know which day matters before you argue about it.', 3, (c) => c.count('schedule', 80), [['schedule']]),
  B('hook', 'Schedule', 'crane', 'Hook time', 'Score 80 on the crane plan for pour day.', 'One crane serves everybody. Whoever plans the hook plans the job.', 1, all('field', ['crane-day'], 80), [['field', 'crane-day']]),

  B('forecast', 'Cost', 'money', 'No surprises', 'Score 80 on the cost forecast.', 'Bad news in October is a plan. The same news in March is a problem.', 1, all('finance', ['forecast'], 80), [['finance', 'forecast']]),
  B('notice', 'Cost', 'mail', 'Notice in time', 'Score 80 on the delay notice.', 'A fair claim sent late can be worth nothing.', 1, all('finance', ['delay-notice'], 80), [['finance', 'delay-notice']]),
  B('ledger', 'Cost', 'chart', 'The whole ledger', 'Finish all seven cost tasks with 60 or more.', 'Every number on the cost report started as somebody\u2019s decision on the floor.', 7, (c) => c.count('finance', 60), [['finance']]),

  B('clash', 'Coordination', 'cube', 'Clash free', 'Score 85 on the Level 4 corridor.', 'Moving a duct on a screen takes a minute. Moving it on Level 4 takes a crew and a week.', 1, all('bim', ['corridor-l4'], 85), [['bim', 'corridor-l4']]),
  B('question', 'Coordination', 'chat', 'One clear question', 'Score 85 writing an RFI.', 'A designer can answer one clear question in a day. Five unclear ones take a month.', 1, all('rfi', ['write-rfi'], 85), [['rfi', 'write-rfi']]),
  B('room', 'Coordination', 'people', 'Ran the room', 'Score 80 in three different meetings.', 'A meeting is worth what gets done after it.', 3, (c) => c.count('meetings', 80), [['meetings']]),

  B('names', 'People', 'people', 'First names', 'Talk with 25 different people.', 'You hear about problems from people who know your name.', 25, (c) => c.size('people')),
  B('trades', 'People', 'hardhat', 'Every trade', 'Talk with people from 15 trades.', 'Each trade sees a different building. You need all of them.', 15, (c) => c.size('trades')),
  B('levels', 'People', 'map', 'Basement to deck', 'Set foot on all seven levels.', 'Seven floors, seven stages. Walking down is watching the job get finished.', 7, (c) => Object.keys(c.stats.zones || {}).filter((z) => /^(b1|l[1-6])$/.test(z)).length),
  B('boots', 'People', 'dot', 'Boots, not email', 'Walk ten kilometres on site.', 'Nobody ever ran a floor from a chair.', 10, (c) => Math.floor((c.stats.metres || 0) / 1000)),

  B('first-lift', 'Machines', 'crane', 'First lift', 'Land a load with the tower crane.', 'That is what 214 people wait for every morning.', 1, (c) => (c.keys('machine:tower-crane/').some((k) => !k.endsWith('/signals')) ? 1 : 0)),
  B('seat', 'Machines', 'crane', 'Seat time', 'Finish a task on four different machines.', 'You plan a lift better once you have felt a load swing.', 4, (c) => new Set(c.keys('machine:').map((k) => k.split('/')[0])).size),
  B('operator', 'Machines', 'play', 'Smooth hands', 'Score 90 on any five machine tasks.', 'Good operators look slow. They only move once.', 5, (c) => c.keys('machine:').filter((k) => c.tasks[k] >= 90).length),

  B('notes', 'Learning', 'book', 'Field notes', 'Read or learn 40 topics.', 'Nobody expects you to know it. They expect you to have looked it up.', 40, (c) => Object.keys(c.state.get('learned') || {}).length),
  B('by-the-book', 'Learning', 'star', 'By the book', 'Finish five missions with three stars.', 'Do it properly once and it becomes the way you do it.', 5, (c) => c.missions().filter((m) => m.stars === 3).length),
  B('two-hats', 'Learning', 'hardhat', 'More than one hat', 'Finish missions in three different roles.', 'The best coordinators have done, or at least watched, the other jobs.', 3, (c) => new Set(c.missions().map((m) => m.role)).size),
  B('whole-role', 'Learning', 'check', 'Know the job', 'Finish every mission of one role.', 'Start to finish, one chair. Now you know what to ask of the person in it.', 1, (c) => c.rolesDone()),
  B('senior', 'Learning', 'up', 'Moving up', 'Reach the fourth rank in any role.', 'Promotion on site is simple: people already bring you the problems.', 4, (c) => Math.max(...Object.keys(RANKS).map((r) => c.rank(r).index + 1))),
  B('balanced', 'Learning', 'target', 'Five in balance', 'Close a day with all five indicators at 75 or more.', 'Anybody can buy schedule with safety. The job is to hold all five.', 1, (c) => c.n('balancedDays')),
];

const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v)), CAP = 80;
const newDay = (sim) => ({ day: sim.time.day, kpi: { ...sim.state.get('kpi') }, xp: sim.state.get('xp.total', 0), metres: 0, found: 0, right: 0, tasks: [], machines: [], missions: [], people: 0, learned: 0, incidents: [], nearMisses: [], warnings: 0, toolbox: false, beats: [], notes: [], rep: {} }); // rep: how often each good deed counted today, kept in the save so that a reload does not start the count again

export default {
  id: 'score',
  init(sim) {
    const { state, bus } = sim, css = sim.ui.h('style', { id: 'css-score' }, CSS); document.head.append(css);
    const S = (k, d) => state.get('score.' + k, d); if (!state.get('score.tasks')) state.set('score', { log: [], tasks: {}, stats: {}, days: [], today: null });
    let dirty = true, wait = 0, flush = 0, metres = 0, lastOut = -1e9, lastXpOut = -1e9, own = 0; const names = new Map(BADGES.map((b) => [b.id, b]));
    const today = () => { let t = S('today'); if (!t || t.day !== sim.time.day) { t = newDay(sim); state.set('score.today', t); } return t; };
    // Free walk counts what you find, learn and practise. The five numbers, the day and its report stay as the working day left them
    const strolling = () => sim.playMode === 'walk', patchDay = (p) => strolling() ? null : state.set('score.today', { ...today(), ...p }), push = (k, v) => patchDay({ [k]: [...(today()[k] || []), v] });
    const bump = (k, d = 1) => { state.set('score.stats.' + k, (S('stats.' + k, 0) || 0) + d); dirty = true; }, mark = (set, id) => { if (S(`stats.${set}`)?.[id]) return false; state.set('score.stats.' + set, { ...(S('stats.' + set) || {}), [id]: 1 }); dirty = true; return true; };
    const role = () => state.get('role') || 'project-coordinator';
    const byUs = (fn) => { own++; try { return fn(); } finally { own--; } };

    // ---- the five numbers --------------------------------------------------------------
    // The same good deed counts twice a day at most, and above 90 every step is one point: the last ten are the slow ones.
    function kpi(key, delta, reason = '') {
      if (!own) lastOut = performance.now(); if (!KEYS.has(key) || !Number.isFinite(delta) || !delta) { if (!KEYS.has(key)) console.warn('unknown KPI', key, reason); return 0; } if (strolling()) return 0;
      const was = state.get('kpi.' + key, 70); if (delta > 0) { const k = `${key}|${reason}`, rep = today().rep || {}, n = (rep[k] || 0) + 1; if (n > 2) return 0; patchDay({ rep: { ...rep, [k]: n } }); if (was >= 90) delta = Math.min(1, delta); }
      const now = Math.round(clamp(was + delta) * 10) / 10, d = Math.round((now - was) * 10) / 10; if (!d) return 0; state.set('kpi.' + key, now);
      state.set('score.log', [{ t: Math.round(absMinutes(sim.time)), key, delta: d, reason, value: now }, ...(S('log') || [])].slice(0, CAP)); dirty = true; bus.emit('kpi:change', { key, delta: d, reason, value: now }); return d;
    }
    function rank(r = role()) { const xp = state.get('xp.byRole.' + r, 0) || 0, list = RANKS[r] || RANKS['project-coordinator']; let i = 0; while (i < STEPS.length - 1 && xp >= STEPS[i + 1]) i++; const to = STEPS[i + 1] ?? null; return { role: r, index: i, name: list[i], next: list[i + 1] || null, xp, from: STEPS[i], to, progress: to == null ? 1 : (xp - STEPS[i]) / (to - STEPS[i]) }; }
    function xp(n, reason = '', o = {}) {
      if (!own) lastXpOut = performance.now(); n = Math.round(n); if (!(n > 0)) return 0; const r = o.role || role(), was = rank(r); state.set('xp.total', (state.get('xp.total', 0) || 0) + n); state.set('xp.byRole.' + r, was.xp + n); const now = rank(r); dirty = true;
      bus.emit('xp:change', { delta: n, reason, role: r, total: state.get('xp.total'), roleXp: now.xp }); if (now.index > was.index) { bus.emit('rank:up', { role: r, rank: now.name, index: now.index }); sim.audio.play('success'); news('You are now ' + now.name + '.', { title: 'Promoted', kind: 'good', icon: 'hardhat', ms: 6500 }); } return n;
    }
    function learn(id) { if (!id) return false; if (Array.isArray(id)) return id.map(learn).some(Boolean); if (state.get('learned')?.[id]) return false; state.set('learned', { ...(state.get('learned') || {}), [id]: 1 }); patchDay({ learned: today().learned + 1 }); byUs(() => xp(4, 'Learned something new')); bus.emit('learn', { topic: id }); return true; }
    // Promotions and badges come one at a time and only while you look at the site: not over a dialog, a sheet, an app, a conversation, the camera or the controls of a machine.
    // When one of those opens, the message goes away, and comes back later if nobody had time to read it. hush() does that and clears all other messages too
    const queue = []; let fresh = null; const news = (text, o) => queue.push({ text, o }), busy = () => sim.ui.blocking || !!sim.npc.impl?.talking || !!sim.inspect.impl?.up || !!sim.machines.active, hold = () => { if (!fresh) return; if (fresh.el.isConnected && sim.elapsed - fresh.at < 3) queue.unshift(fresh.item); fresh.el.remove(); fresh = null; }, hush = () => { hold(); sim.ui.layers.toast.replaceChildren(); };
    bus.on('ui:blocking', (on) => on && hold()); bus.on('inspect:up', hold); bus.on('machine:enter', hold);
    function badge(id) { const b = names.get(id); if (!b) { console.warn('unknown badge', id); return false; } if (state.get('badges')?.[id]) return false; state.set('badges', { ...(state.get('badges') || {}), [id]: Math.round(absMinutes(sim.time)) || 1 }); byUs(() => xp(25, 'Badge: ' + b.name)); push('notes', 'Earned the badge ' + b.name); sim.audio.play('success'); news(b.why, { title: 'Badge: ' + b.name, kind: 'good', icon: b.icon, ms: 7000 }); bus.emit('badge:earned', { id, name: b.name }); return true; }

    // ---- what badges can ask about ------------------------------------------------------
    const ctx = {
      state, rank, get stats() { return S('stats') || {}; }, get tasks() { return S('tasks') || {}; }, n: (k) => S('stats.' + k, 0) || 0, size: (k) => Object.keys(S('stats.' + k) || {}).length, best: (app, task) => ctx.tasks[app + '/' + task] ?? -1,
      count: (app, min) => ctx.keys(app + '/').filter((k) => ctx.tasks[k] >= min).length, keys: (p) => Object.keys(ctx.tasks).filter((k) => k.startsWith(p)),
      missions: () => Object.entries(state.get('missions') || {}).filter(([, m]) => m.done).map(([id, m]) => ({ id, stars: m.stars || 0, role: sim.missions.get(id)?.role || m.role })),
      rolesDone: () => Object.keys(RANKS).filter((r) => { const l = sim.missions.list(r); return l.length > 1 && l.every((m) => state.get('missions')?.[m.id]?.done); }).length,
      floorsClear: () => { const per = {}; for (const d of sim.inspect.items.values()) if (d.zone && d.kind !== 'good') { const p = per[d.zone] ||= [0, 0]; p[0]++; if (sim.inspect.found(d.id)) p[1]++; } return Object.values(per).filter(([n, f]) => n >= 6 && f === n).length; },
    };
    const have = (b) => { try { return Math.max(0, b.have(ctx) || 0); } catch (e) { sim.fault('badge ' + b.id, e); return 0; } };

    // ---- a finished task ---------------------------------------------------------------
    // Ledger of best scores: experience is paid for improvement only, a KPI moves on the first finish only
    function credit(key, score, label, after) { const was = S('tasks')?.[key]; score = clamp(Math.round(score ?? 100)); if (was == null || score > was) state.set('score.tasks', { ...(S('tasks') || {}), [key]: score }); byUs(() => xp((Math.max(score, was ?? 0) - (was ?? 0)) * .4, label)); dirty = true; if (was == null) byUs(() => after?.(score)); return was; }
    const taskName = (app, id) => (sim.ui.apps.get(app)?.tasks || []).find?.((t) => t.id === id)?.title || sim.ui.apps.get(app)?.name || app;
    bus.on('app:task', ({ app, task, score, detail }) => {
      const at = performance.now(), title = taskName(app, task); push('tasks', { app, task, title, score: Math.round(score ?? 100) });
      setTimeout(() => { // let the app finish its own calls first
        const itself = OWN.has(app) || Math.abs(lastOut - at) < 60; credit(app + '/' + task, score, title, (s) => {
          if (itself) return; const own_ = detail?.kpi; if (own_ && typeof own_ === 'object') { if (detail.first !== false) for (const k in own_) kpi(k, own_[k], title); return; }
          const key = KPI_OF[app]; if (key) kpi(key, s >= 85 ? 3 : s >= 60 ? 1 : s < 40 ? -1 : 0, title);
        });
      }, 0);
    });
    bus.on('machine:task', ({ machine, task, score }) => { const m = sim.machines.get(machine), t = m?.tasks?.find((x) => x.id === task)?.title || task; push('machines', { machine, task, title: t, score: Math.round(score) }); const itself = performance.now() - lastOut < 60; credit(`machine:${machine}/${task}`, score, t, (s) => { if (s >= 70 && !itself) kpi('schedule', s >= 90 ? 2 : 1, 'Good work on the ' + (m?.name || machine).toLowerCase()); }); });
    bus.on('machine:inspection', ({ machine, score }) => { if (score >= 100 && mark('inspected', machine)) byUs(() => xp(10, 'Walk-around done properly')); });
    bus.on('inspect:found', (p) => {
      const at = performance.now(), d = sim.inspect.get(p.id), good = d?.kind === 'good', z = d?.zone || 'site'; const t = today(); patchDay({ found: t.found + 1, right: t.right + (p.correct !== false ? 1 : 0) }); dirty = true;
      if (p.correct !== false) { bump(good ? 'praised' : 'found'); if (!good) bump('byZone.' + z); if (d?.action === 'stop-work' && (p.action ?? 'stop-work') === 'stop-work' && (p.score ?? 0) >= 70) bump('stops'); if ((p.score ?? 0) >= 95) bump('perfect'); }
      setTimeout(() => { if (Math.abs(lastXpOut - at) < 60) return; byUs(() => { xp(8 + (p.score ?? 60) * .2, 'Reported: ' + (d?.title || p.id)); if (Math.abs(lastOut - at) > 60 && p.correct !== false) kpi(d?.category === 'safety' ? 'safety' : d?.category === 'schedule' ? 'schedule' : 'quality', d?.severity || 1, 'Reported: ' + (d?.title || p.id)); }); }, 0);
    });
    bus.on('npc:talk', ({ id, trade }) => { if (mark('people', id)) { patchDay({ people: today().people + 1 }); byUs(() => xp(3, 'Met somebody new')); } if (trade) mark('trades', trade); });
    bus.on('zone:enter', ({ zone }) => { if (zone?.id) mark('zones', zone.id); });
    bus.on('player:step', () => { metres += .78; });
    bus.on('safety:warning', () => patchDay({ warnings: today().warnings + 1 })); bus.on('safety:heeded', () => bump('heeded'));
    bus.on('incident', (p) => push('incidents', { title: p.title, severity: p.severity })); bus.on('near-miss', (p) => push('nearMisses', { title: p.title }));
    bus.on('mission:done', (p) => { if (p.daily) { if (p.id === 'day-toolbox') { bump('toolbox'); patchDay({ toolbox: true }); } if (p.id !== 'day-toolbox') push('beats', { 'day-walk': 'morning walk', 'day-coord': 'coordination', 'day-wrap': 'wrap-up' }[p.id] || p.title); return; } push('missions', { id: p.id, title: p.title, score: p.score, stars: p.stars }); dirty = true; });

    // ---- the day -------------------------------------------------------------------------
    function dayReport() {
      const t = today(), k = state.get('kpi'), log = (S('log') || []).filter((e) => Math.floor(e.t / 1440) + 1 === t.day), row = (x) => { const mine = log.filter((e) => e.key === x.id).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)); return { ...x, from: t.kpi[x.id] ?? k[x.id], to: k[x.id], delta: Math.round((k[x.id] - (t.kpi[x.id] ?? k[x.id])) * 10) / 10, why: mine[0]?.reason || '', reasons: mine.slice(0, 4) }; };
      const rows = KPIS.map(row), sum = rows.reduce((s, r) => s + r.delta, 0), done = t.missions.length * 3 + t.tasks.length * 2 + t.machines.length * 2 + t.right + (t.toolbox ? 1 : 0) + (t.beats?.length || 0);
      const grade = t.incidents.length ? 'Hard day' : sum >= 8 || done >= 12 ? 'Strong day' : sum >= 0 && done >= 3 ? 'Solid day' : sum < -4 ? 'Uphill day' : 'Quiet day'; return { ...t, metres: Math.round((t.metres || 0) + metres), date: siteDate((t.day - 1) * 1440), xpGained: state.get('xp.total', 0) - t.xp, kpis: rows, sum, grade, weather: sim.weather?.label || sim.weather?.current?.label || '', rank: rank() };
    }
    // Files today's report and opens a new day on the calendar. missions.js decides when.
    function closeDay(next = sim.time.day + 1) {
      const r = dayReport(); if (!r.incidents.length) bump('cleanDays'); if (KPIS.every((k) => state.get('kpi.' + k.id) >= 75)) bump('balancedDays'); bump('days');
      state.set('score.days', [...(S('days') || []), { day: r.day, date: r.date, grade: r.grade, kpi: { ...state.get('kpi') }, found: r.found, missions: r.missions.length, tasks: r.tasks.length + r.machines.length, metres: r.metres, incidents: r.incidents.length }].slice(-30)); bump('metres', metres); metres = 0; sim.time.day = next; state.set('score.today', newDay(sim)); return r;
    }
    const { h, icon } = sim.ui, signed = (d) => (d > 0 ? '+' : d < 0 ? '\u2212' : '') + Math.abs(d);
    // Five rows: where each number stood, where it stands, and the biggest reason. rows as in dayReport().kpis
    const kpiTable = (rows, o = {}) => h('div', { class: 'sc-kpis' }, rows.map((r) => h('div', { class: 'sc-kpi' + (r.delta > 0 ? ' up' : r.delta < 0 ? ' dn' : '') }, h('span', { class: 'n' }, icon(r.icon, 20), r.name), h('span', { class: 'b', role: 'img', 'aria-label': `${r.name} ${Math.round(r.to)} of 100` }, h('i', { style: { width: Math.min(r.from, r.to) + '%' } }), h('u', { style: { left: Math.min(r.from, r.to) + '%', width: Math.abs(r.to - r.from) + '%' } })), h('b', null, Math.round(r.to)), h('em', null, r.delta ? signed(r.delta) : ''), !o.short && r.delta !== 0 && r.why && h('small', null, r.why))));
    const stars = (n, size = 26) => h('span', { class: 'sc-stars', role: 'img', 'aria-label': `${n} of 3 stars` }, [0, 1, 2].map((i) => { const s = icon('star', size); if (i < n) s.classList.add('on'); return s; }));
    function dayBody(r, lines = []) {
      const did = [r.beats?.length && `Attended: ${r.beats.join(', ')}.`, r.missions.length && `${r.missions.map((m) => m.title).join(', ')}: done.`, r.found && `${r.found} finding${r.found > 1 ? 's' : ''} reported, ${r.right} right.`, r.tasks.length && `Office: ${[...new Set(r.tasks.map((t) => `${t.title} (${t.score})`))].slice(0, 5).join(', ')}.`, r.machines.length && `In the seat: ${[...new Set(r.machines.map((t) => `${t.title} (${t.score})`))].slice(0, 4).join(', ')}.`, r.people && `Met ${r.people} ${r.people > 1 ? 'people' : 'person'} for the first time.`, r.learned && `${r.learned} new topic${r.learned > 1 ? 's' : ''} in your notes.`, r.metres > 200 && `${(r.metres / 1000).toFixed(1)} km on foot.`].filter(Boolean);
      const safe = [...r.incidents.map((i) => i.title + '.'), ...r.nearMisses.map((i) => 'Near miss: ' + i.title + '.')]; if (!safe.length) safe.push(r.warnings ? `No incidents. You were warned ${r.warnings} time${r.warnings > 1 ? 's' : ''} and nobody got hurt.` : 'No incidents, no near misses.');
      return [sim.ui.titleBlock({ title: 'Daily report', sub: 'Riverbend General Hospital, Patient Care Tower', noLabel: 'Day', no: r.day, cells: [{ k: 'Date', v: r.date }, { k: 'Written by', v: state.get('name') || r.rank.name }, { k: 'Toolbox talk', v: r.toolbox ? 'Attended' : 'Not attended' }] }),
        h('div', { class: 'sc-sec' }, h('h3', null, 'Work done'), did.length ? h('ul', null, did.map((x) => h('li', null, x))) : h('p', null, 'You looked around and got your bearings. That counts on a site this size.')),
        h('div', { class: 'sc-sec' + (r.incidents.length ? ' bad' : '') }, h('h3', null, 'Safety'), h('ul', null, safe.map((x) => h('li', null, x)))),
        h('div', { class: 'sc-sec' }, h('h3', null, 'Where the job stands'), kpiTable(r.kpis), low(r.kpis)), ...lines.map((l) => h('div', { class: 'sc-sec' }, h('h3', null, l.title), h('p', null, l.text)))];
    }
    const low = (rows) => { const w = [...rows].sort((a, b) => a.to - b.to)[0], t = [...rows].sort((a, b) => b.to - a.to)[0]; return h('p', { class: 'sc-word' }, w.to < 62 ? `${w.name} ${Math.round(w.to)}. ${w.low}` : t.to >= 80 ? `${t.name} ${Math.round(t.to)}. ${t.high}` : 'Nothing is on fire. Keep walking the floors and keep your word.'); };
    const showDay = (r = dayReport(), o = {}) => { hush(); const [top, ...rest] = dayBody(r, o.lines); return sim.ui.sheet({ class: 'sc-day', wide: true, dismiss: o.dismiss, body: [top, h('div', { class: 'sc-grade' }, sim.ui.stamp(r.grade, r.incidents.length || r.sum < -4 ? 'red' : r.sum >= 0 ? 'green' : 'blue', { sub: `${r.xpGained} XP today` })), ...rest], actions: o.actions }); };

    sim.score = {
      KPIS, RANKS, STEPS, BADGES, kpi, xp, learn, badge, rank, ranks: (r = role()) => (RANKS[r] || []).map((name, i) => ({ name, xp: STEPS[i], reached: rank(r).index >= i })), value: (k) => state.get('kpi.' + k, 70),
      get kpis() { return KPIS.map((k) => ({ ...k, value: state.get('kpi.' + k.id, 70) })); }, get log() { return S('log') || []; }, get stats() { return { ...(S('stats') || {}), metres: (S('stats.metres', 0) || 0) + metres }; }, get today() { return today(); }, get days() { return S('days') || []; },
      overall: () => Math.round(KPIS.reduce((s, k) => s + state.get('kpi.' + k.id, 70), 0) / KPIS.length), best: (app, task) => S('tasks')?.[app + '/' + task] ?? null, bestMachine: (m, task) => S('tasks')?.[`machine:${m}/${task}`] ?? null,
      get badges() { return BADGES.map((b) => ({ id: b.id, group: b.group, icon: b.icon, name: b.name, how: b.how, why: b.why, goal: b.goal, have: Math.min(b.goal, have(b)), done: state.get('badges')?.[b.id] || 0, uses: b.uses })); }, note: (text) => push('notes', text),
      dayReport, closeDay, showDay, ui: { kpiTable, stars, dayBody, signed }, count: bump, hush,
    };
    this.update = (dt) => {
      if (queue.length && !busy() && !fresh?.el.isConnected) { const item = queue.shift(); fresh = { item, at: sim.elapsed, el: sim.ui.toast(item.text, item.o) }; } else if (fresh && busy()) hold();
      if ((flush += dt) > 20 && metres > 0) { flush = 0; bump('metres', metres); patchDay({ metres: (today().metres || 0) + metres }); metres = 0; }
      if (!dirty || (wait -= dt) > 0) return; dirty = false; wait = 1; const got = state.get('badges') || {}; for (const b of BADGES) if (!got[b.id] && have(b) >= b.goal) { badge(b.id); dirty = true; break; } // one at a time, so each can be read
    };
  },
};

const CSS = `
.sc-kpis{display:grid;gap:9px;margin:6px 0}
.sc-kpi{display:grid;grid-template-columns:104px 1fr 34px 40px;align-items:center;gap:0 10px;font-size:16px}
.sc-kpi .n{display:flex;align-items:center;gap:7px;font-weight:600}
.sc-kpi .b{position:relative;height:14px;border:1.5px solid var(--ink);background:var(--paper);overflow:hidden}
.sc-kpi .b i{position:absolute;inset:0 auto 0 0;background:var(--ink)}.sc-kpi .b u{position:absolute;top:0;bottom:0;background:var(--line);min-width:0}
.sc-kpi.up .b u{background:var(--green)}.sc-kpi.dn .b u{background:repeating-linear-gradient(-45deg,var(--red) 0 3px,var(--paper) 3px 6px)}
.sc-kpi b{font:700 22px/1 var(--head);text-align:right}.sc-kpi em{font:700 19px/1 var(--head);font-style:normal;color:var(--ink-3)}.sc-kpi.up em{color:var(--green)}.sc-kpi.dn em{color:var(--red)}
.sc-kpi small{grid-column:2/-1;font-size:14px;line-height:1.3;color:var(--ink-2);padding-top:2px}
.sc-stars{display:inline-flex;gap:3px}.sc-stars .ico{color:var(--ink-3)}.sc-stars .ico.on{color:var(--ink)}.sc-stars .ico.on svg{fill:var(--hl)}
.sc-sec{border-top:1.5px solid var(--ink);padding:10px 0 12px}.sc-sec h3{font:700 21px/1.1 var(--head);margin:0 0 5px}.sc-sec p{margin:0 0 6px}.sc-sec ul{margin:0;padding-left:20px}.sc-sec li{margin:2px 0}.sc-sec.bad h3{color:var(--red)}.sc-word{color:var(--ink-2);margin-top:8px!important}
.sc-day .modal-body{padding-top:16px;position:relative}.sc-day .ui-tb{margin-bottom:12px}.sc-grade{float:right;margin:6px 4px 6px 14px}
@media (min-width:760px){.sc-day .modal-body{padding-left:28px;padding-right:28px}}
@media (max-width:420px){.sc-kpi{grid-template-columns:98px 1fr 30px 36px;gap:0 8px}}`;
