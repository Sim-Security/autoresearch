// One open schedule: the project itself, a what-if copy, or a lesson. Holds the edits, undo, the last calculation, the layout, and what gets saved.
// Editing and calculating are separate on purpose, as in the real tools: an edit marks the file "not calculated" until F9 runs (or automatic scheduling is on).
import { schedule, scheduleLog, makeBaseline, edit, activityOf, isMilestone, calendarOf, compileCalendar, dayNum, isoDate, addDays, formatDate, linkKey, variance, workdaysBetween, cloneProject, CONSTRAINTS } from './cpm.js';
import { buildHospital, hospitalBaseline, WBS, LEVEL_CODES, ELEMENT_GROUPS } from './hospital.js';
import { TRADES } from '../../config.js';
import { getScenario, viewProject } from './scenarios.js';
import { emptyProject } from './scenario_build.js';

const PATH = 'apps.schedule', WBS_NAME = new Map(WBS.map((w) => [w.id, w.name]));
export const money = (n) => '$' + Math.round(n || 0).toLocaleString('en-US');
export const plural = (n, w) => `${n} ${w}${Math.abs(n) === 1 ? '' : 's'}`;

// ------------------------------------------------------------------ saving only what changed
const sameJSON = (a, b) => JSON.stringify(a) === JSON.stringify(b), relKey = (l) => `${linkKey(l)}|${l.lag || 0}|${l.lagCal || ''}`;
export function pack(st, base) {
  const p = st.project, was = new Map(base.activities.map((a) => [a.id, a])), acts = {}, now = new Set(); for (const a of p.activities) { now.add(a.id); if (!was.has(a.id) || !sameJSON(was.get(a.id), a)) acts[a.id] = a; }
  const have = new Set(p.relationships.map(relKey)), had = new Set(base.relationships.map(relKey)), head = {}; for (const k of ['dataDate', 'mustFinishBy', 'options']) if (!sameJSON(p[k], base[k])) head[k] = p[k] ?? null;
  return cloneProject({ acts, gone: base.activities.filter((a) => !now.has(a.id)).map((a) => a.id), add: p.relationships.filter((l) => !had.has(relKey(l))), cut: [...had].filter((k) => !have.has(k)), head, ...(st.measures?.length && { measures: st.measures }), ...(Object.keys(st.answers || {}).length && { answers: st.answers }), ...(st.fragnet && (st.fragnet.activities.length || st.fragnet.relationships.length) && { fragnet: st.fragnet }) });
}
export function unpack(k, st) {
  if (!k) return st; const p = st.project, c = cloneProject(k), gone = new Set(c.gone), cut = new Set(c.cut); p.activities = p.activities.filter((a) => !gone.has(a.id)).map((a) => c.acts[a.id] || a); const have = new Set(p.activities.map((a) => a.id)); for (const id in c.acts) if (!have.has(id)) p.activities.push(c.acts[id]);
  p.relationships = p.relationships.filter((l) => !cut.has(relKey(l))).concat(c.add || []); Object.assign(p, c.head); if (c.measures) st.measures = c.measures; if (c.answers) st.answers = c.answers; if (c.fragnet) st.fragnet = c.fragnet; return st;
}

// ------------------------------------------------------------------ columns, filters, groups, layouts
const p6 = (iso) => formatDate(iso, 'p6'), num = (v) => (v == null ? '' : String(v));
const dated = (row, which) => { const a = row.a, r = row.r, act = which === 'start' ? r.status !== 'planned' : r.status === 'complete'; return p6(r[which]) + (act ? ' A' : a.constraint?.date && (which === 'start') === /^S|^MS/.test(a.constraint.type) ? '*' : ''); };
const red = (row, text) => ({ text, color: row.r.critical ? '#d92b1c' : '#15181a' });
export const COLUMNS = [
  { id: 'id', label: 'ID', w: 84, frozen: true, get: (x) => x.id }, { id: 'name', label: 'Activity name', w: 250, frozen: true, get: (x) => x.a.name },
  { id: 'od', label: 'Orig|dur', name: 'Original duration', w: 56, align: 'right', get: (x) => num(x.a.type === 'loe' ? x.r.duration : x.a.dur) }, { id: 'rd', label: 'Rem|dur', name: 'Remaining duration', w: 56, align: 'right', get: (x) => num(x.r.remaining) }, { id: 'pct', label: '% done', name: 'Duration % complete', w: 66, align: 'right', get: (x) => x.r.pct + '%' },
  { id: 'start', label: 'Start', w: 112, get: (x) => red(x, dated(x, 'start')) }, { id: 'finish', label: 'Finish', w: 112, get: (x) => red(x, dated(x, 'finish')) }, { id: 'tf', label: 'Total|float', name: 'Total float', w: 56, align: 'right', get: (x) => red(x, num(x.r.tf)) }, { id: 'ff', label: 'Free|float', name: 'Free float', w: 56, align: 'right', get: (x) => num(x.r.ff) },
  { id: 'ls', label: 'Late|start', name: 'Late start', w: 90, get: (x) => (x.r.tf === null ? '' : p6(x.r.lateStart)) }, { id: 'lf', label: 'Late|finish', name: 'Late finish', w: 90, get: (x) => (x.r.tf === null ? '' : p6(x.r.lateFinish)) },
  { id: 'bls', label: 'Baseline|start', name: 'Baseline start', w: 90, get: (x) => (x.base ? p6(x.base.start) : '') }, { id: 'blf', label: 'Baseline|finish', name: 'Baseline finish', w: 90, get: (x) => (x.base ? p6(x.base.finish) : '') }, { id: 'var', label: 'Finish|slip', name: 'Finish variance', w: 60, align: 'right', get: (x) => (x.slip == null ? '' : { text: (x.slip > 0 ? '+' : '') + x.slip, color: x.slip > 0 ? '#d92b1c' : x.slip < 0 ? '#1a8a4c' : '#15181a' }) },
  { id: 'trade', label: 'Trade', w: 150, get: (x) => TRADES[x.a.codes?.trade] || '' }, { id: 'resp', label: 'Company', name: 'Responsible company', w: 170, get: (x) => x.a.codes?.resp || '' }, { id: 'level', label: 'Level', w: 96, get: (x) => LEVEL_CODES[x.a.codes?.level] || '' }, { id: 'crew', label: 'Crew', name: 'Crew size', w: 56, align: 'right', get: (x) => num((x.a.res || []).reduce((t, r) => t + r.units, 0) || null) },
  { id: 'cal', label: 'Calendar', w: 80, get: (x) => x.a.cal || x.dcal }, { id: 'con', label: 'Constraint', w: 170, get: (x) => (x.a.constraint ? CONSTRAINTS[x.a.constraint.type].name + (x.a.constraint.date ? ' ' + p6(x.a.constraint.date) : '') : '') }, { id: 'pred', label: 'Predecessors', w: 170, get: (x) => x.preds() }, { id: 'succ', label: 'Successors', w: 170, get: (x) => x.succs() }, { id: 'cost', label: 'Budget', w: 100, align: 'right', get: (x) => (x.a.cost ? money(x.a.cost) : '') },
];
export const QUICK = [
  { id: 'todo', label: 'Not finished', text: 'Hides the history', test: (x) => x.r.status !== 'complete' }, { id: 'critical', label: 'Critical', text: 'At or under the critical float limit', test: (x) => x.r.critical }, { id: 'longest', label: 'Longest path', text: 'The one chain that sets the finish', test: (x) => x.r.longest }, { id: 'near', label: 'Near critical', text: '10 days of float or less', test: (x) => x.r.tf !== null && x.r.tf <= 10 },
  { id: 'look', label: 'Next 3 weeks', text: 'Working or starting in the look-ahead', test: (x, c) => x.r.status !== 'complete' && x.r.es < c.dd + 21 && x.r.ef > c.dd && x.a.type !== 'loe' }, { id: 'active', label: 'In progress', text: 'Started, not finished', test: (x) => x.r.status === 'active' }, { id: 'open', label: 'Open ends', text: 'Missing a predecessor or successor', test: (x, c) => c.ends.has(x.id) }, { id: 'pinned', label: 'Constrained', text: 'Carries a typed-in date', test: (x) => !!(x.a.constraint || x.a.constraint2 || x.a.levelStart) },
  { id: 'oos', label: 'Out of sequence', text: 'Ran ahead of its logic', test: (x, c) => c.oos.has(x.id) }, { id: 'ms', label: 'Milestones', text: 'Dates only, no duration', test: (x) => isMilestone(x.a) }, { id: 'buy', label: 'Procurement', text: 'Submittals, fabrication, shipping', test: (x) => x.a.codes?.phase === 'procure' }, { id: 'late', label: 'Behind baseline', text: 'Finishes later than the approved plan', test: (x) => x.slip > 0 },
];
export const GROUPS = [{ id: 'wbs', label: 'WBS' }, { id: 'level', label: 'Level' }, { id: 'trade', label: 'Trade' }, { id: 'phase', label: 'Phase' }, { id: 'none', label: 'No groups' }];
export const SORTS = [{ id: 'start', label: 'Start' }, { id: 'finish', label: 'Finish' }, { id: 'tf', label: 'Total float' }, { id: 'id', label: 'Activity ID' }];
const look = (name, note, o) => ({ name, note, group: 'wbs', sort: 'start', quick: [], level: '', trade: '', text: '', cols: ['od', 'start', 'finish', 'tf'], scale: 'month', show: { links: 'sel', float: true, baseline: true, nonwork: true }, label: 'finish', color: 'path', ...o });
export const LAYOUTS = {
  full: look('Full schedule', 'Everything, by work breakdown structure', {}), path: look('Critical path', 'The chain that sets the finish date, in order', { group: 'none', quick: ['longest'], show: { links: 'all', float: true, baseline: true, nonwork: true } }), look3: look('Next 3 weeks', 'What the field can start or finish now, by level', { group: 'level', quick: ['look'], scale: 'week', cols: ['rd', 'start', 'finish', 'tf', 'resp'], label: 'trade' }),
  trade: look('By trade partner', 'Remaining work for each trade', { group: 'trade', quick: ['todo'], cols: ['od', 'start', 'finish', 'tf', 'crew'] }), slip: look('Baseline variance', 'Today against the approved plan', { quick: ['todo'], cols: ['blf', 'finish', 'var', 'tf'] }), buy: look('Long lead items', 'Procurement still open', { group: 'none', quick: ['buy', 'todo'], cols: ['finish', 'tf', 'resp', 'var'] }), ends: look('Logic review', 'Predecessors, successors and typed-in dates', { quick: ['todo'], cols: ['pred', 'succ', 'con', 'tf'], show: { links: 'all', float: true, baseline: false, nonwork: true } }),
};
export const LESSON_LAYOUT = look('Lesson', '', { group: 'none', sort: 'start', scale: 'week', show: { links: 'all', float: true, baseline: true, nonwork: true }, label: 'finish' });

export function createDoc(sim, changed) {
  const store = sim.state.get(PATH) || {}, keep = (k, v) => { store[k] = v; clearTimeout(timer); timer = setTimeout(flush, 500); }, flush = () => { clearTimeout(timer); timer = 0; sim.state.set(PATH, store); }; let timer = 0, base = null, lastEdit = null;
  const d = {
    store, keep, flush, key: null, lesson: null, st: null, p: null, run: null, was: null, stale: false, loops: null, undone: [], redone: [], view: null, closed: new Set(), lit: null, only: null, sel: null, auto: false, bl: null, checks: 0, hints: 0,
    get today() { return addDays('2026-10-06', (sim.state.get('time.day', 1) || 1) - 1); }, get isLesson() { return !!d.lesson; }, get blank() { return !d.lesson && !!d.file().blank; }, get name() { return d.lesson ? d.lesson.title : d.file().name; },
    files() { return { current: { name: 'Riverbend, current update' }, ...(store.files || {}) }; }, file(k = d.key) { return d.files()[k] || { name: 'Schedule' }; },

    /** What a file is compared with when it is saved: the hospital, or an empty page for a project the player started. */
    baseOf(key) { const f = d.files()[key]; return f?.blank ? emptyProject(f.name, f.start) : buildHospital(); },
    /** key: 'current', a copy id, or 'lesson:<scenario id>'. */
    open(key, { fresh = false } = {}) {
      if (d.key) d.save(true); const les = key.startsWith('lesson:') ? getScenario(key.slice(7)) : null; if (!les && !d.files()[key]) key = 'current'; d.key = key; d.lesson = les; const st = les ? les.start() : { scenario: null, project: d.baseOf(key), measures: [], answers: {}, fragnet: null }; base = cloneProject(st.project); d.first = schedule(base);
      const saved = les ? (fresh ? null : store.wip?.[les.id]) : (store.files || {})[key]?.pack || (key === 'current' ? store.current : null); d.st = unpack(saved?.pack || saved, st); d.hints = les && !fresh ? saved?.hints || 0 : 0; d.checks = les && !fresh ? saved?.checks || 0 : 0; d.undone = []; d.redone = []; lastEdit = null; d.sel = null; d.lit = null; d.only = null; d.closed = new Set(les ? [] : store.closed || []); d.was = null; d.run = null;
      d.auto = les ? les.id === 'trade-stack' || les.tools.some((t) => ['measures', 'fragnet'].includes(t)) : !!store.auto; const big = les && base.activities.length > 60; d.view = d.blank ? cloneProject(LESSON_LAYOUT) : les && !big ? { ...cloneProject(LESSON_LAYOUT), group: les.id === 'trade-stack' ? 'area' : 'none' } : les ? { ...cloneProject(LAYOUTS.full), quick: ['todo'], ...(les.id === 'tia-co41' && { level: 'l2' }) } : { ...cloneProject(LAYOUTS.full), layout: 'full', ...cloneProject(store.view || {}) };
      if (big && d.lesson.tools.includes('measures')) Object.assign(d.view, { group: 'none', quick: ['near'], show: { links: 'sel', float: true, baseline: true, nonwork: true } });
      d.pickBaseline(); d.calc(); return d;
    },
    baselines() { if (d.lesson) return [{ id: 'start', name: 'Where the lesson started' }]; if (d.blank) return [{ id: 'start', name: 'The empty page' }, ...(store.bl?.[d.key] || [])]; return [{ id: 'BL0', name: 'Approved baseline' }, { id: 'start', name: 'Last official update' }, ...(store.bl?.[d.key] || [])]; },
    pickBaseline(id) { if (id && !d.lesson) keep('blId', { ...(store.blId || {}), [d.key]: id }); const want = id || (d.lesson ? 'start' : store.blId?.[d.key] || (d.blank ? 'start' : 'BL0')); const own = (store.bl?.[d.key] || []).find((b) => b.id === want); d.bl = d.lesson || want === 'start' ? makeBaseline(base, d.first, { id: 'start', name: d.lesson ? 'Where the lesson started' : d.blank ? 'The empty page' : 'Last official update' }) : own || (d.blank ? makeBaseline(base, d.first, { id: 'start', name: 'The empty page' }) : hospitalBaseline()); return d.bl; },
    addBaseline(name) { const list = store.bl?.[d.key] || [], b = makeBaseline(d.p, d.run, { id: 'BL' + (Math.max(0, ...list.map((x) => +x.id.slice(2))) + 1), name }); keep('bl', { ...(store.bl || {}), [d.key]: [...list, b].slice(-3) }); d.pickBaseline(b.id); return b; }, dropBaseline(id) { keep('bl', { ...(store.bl || {}), [d.key]: (store.bl?.[d.key] || []).filter((b) => b.id !== id) }); if (d.bl.id === id) d.pickBaseline(d.blank ? 'start' : 'BL0'); },
    save(now) {
      if (!d.key || d.frozen) return; const k = pack(d.st, base), dirty = Object.keys(k.acts).length || k.gone.length || k.add.length || k.cut.length || Object.keys(k.head).length || k.measures || k.answers || k.fragnet;
      if (d.lesson) { if (d.lesson.id !== 'sandbox') keep('wip', { ...(store.wip || {}), [d.lesson.id]: dirty ? { pack: k, hints: d.hints, checks: d.checks } : undefined }); } else if (d.key === 'current') keep('current', dirty ? k : null); else keep('files', { ...store.files, [d.key]: { ...store.files[d.key], pack: k } }); if (now) flush();
    },
    get base() { return base; },
    /** Record progress. null for actualStart clears it all. */
    status(id, patch) { return d.edit('Update ' + id, (st, p) => { if (patch.actualStart === null) return edit.update(p, id, { actualStart: null, actualFinish: null, remaining: null, pct: null }); if (patch.actualFinish === null) { const r = edit.update(p, id, { actualFinish: null, remaining: patch.remaining ?? 1 }); return r; } return edit.status(p, id, patch); }); },
    constrain(id, type, date, second) { return d.edit('Constraint on ' + id, (st, p) => { if (!second) return edit.constrain(p, id, type || null, date); return edit.update(p, id, { constraint2: type ? { type, ...(date && { date }) } : null }); }); },

    /** Run the engine. Returns what moved, for the message. */
    calc() {
      const old = d.run, p = d.p = viewProject(d.st), r = schedule(p); if (!r.ok) { d.loops = r.loops; d.log = scheduleLog(p, r); d.stale = true; if (!d.run) d.run = d.first; changed('loop'); return { ok: false, loops: r.loops }; }
      d.loops = null; d.was = old; d.run = r; d.stale = false; d.log = scheduleLog(p, r); let moved = 0; if (old) for (const x of r.list) { const q = x && old.acts[x.id]; if (x && (!q || q.start !== x.start || q.finish !== x.finish)) moved++; } const slip = old ? workdaysBetween(p, old.finish, r.finish) : 0; changed('calc'); return { ok: true, first: !!old && !old.list.length, moved, slip, from: old?.finish, to: r.finish };
    },
    /** Every change goes through here, so undo, saving and the F9 light always work. fn returns {ok, error} or nothing. */
    edit(label, fn, { silent = false } = {}) {
      const before = JSON.stringify(d.st), r = fn(d.st, d.st.project) || { ok: true }; if (!r.ok) return r; if (JSON.stringify(d.st) === before) return r; const now = Date.now(); if (!(lastEdit && lastEdit.label === label && now - lastEdit.t < 1200)) { d.undone.push({ label, st: before }); if (d.undone.length > 40) d.undone.shift(); } lastEdit = { label, t: now }; d.redone = [];
      d.p = viewProject(d.st); if (!silent) { d.stale = true; if (d.auto) d.calc(); else changed('edit'); } else changed('answer'); d.save(); return r;
    },
    swap(from, to) { const s = from.pop(); if (!s) return null; to.push({ label: s.label, st: JSON.stringify(d.st) }); d.st = JSON.parse(s.st); lastEdit = null; d.p = viewProject(d.st); d.stale = true; if (d.auto) d.calc(); else changed('edit'); d.save(); return s.label; }, undo: () => d.swap(d.undone, d.redone), redo: () => d.swap(d.redone, d.undone),

    // ---- what this file lets you do
    can(what, id) {
      if (d.frozen) return false; if (!d.lesson) return true; const t = d.lesson.tools, frag = !!id && d.isFrag(id), has = (x) => t.includes(x), mine = !id || has('duration') || !base.activities.some((a) => a.id === id); return what === 'link' ? has('link') || has('fragnet') : what === 'unlink' ? has('link') || has('remove') || has('fragnet') : what === 'delete' ? (has('add') && has('remove') && mine) || frag : what === 'duration' ? has(what) || frag || (!!id && has('add') && mine) : what === 'calendar' ? has(what) || frag : what === 'name' || what === 'codes' || what === 'crew' ? has('add') && mine : has(what);
    },
    isFrag: (id) => !!d.st.fragnet?.activities.some((a) => a.id === id),
    act: (id) => activityOf(d.p, id), row: (id) => d.run?.acts[id] || null,
    set(id, patch, label = 'Change ' + id) { return d.edit(label, (st, p) => { const f = st.fragnet?.activities.find((a) => a.id === id); if (f) { for (const k in patch) if (patch[k] == null) delete f[k]; else f[k] = patch[k]; return { ok: true }; } const a = activityOf(p, id); if (!a) return { ok: false, error: 'That activity comes from a recovery measure. Change the measure instead.' }; return edit.update(p, id, patch); }); },
    /** force adds a link even when it closes a loop, which real tools allow until you press F9. */
    link(pred, succ, type = 'FS', lag = 0, lagCal, { force = false, was } = {}) {
      if (!d.can('link')) return { ok: false, error: 'Links are locked in this lesson.' }; return d.edit(was ? `Change link ${pred} to ${succ}` : `Link ${pred} to ${succ}`, (st, p) => {
        const drop = (list) => list.filter((l) => !(was && l.pred === pred && l.succ === succ && (l.type || 'FS') === was)); const f = st.fragnet, own = f && d.lesson?.tools.includes('fragnet');
        if (own) { if (!d.isFrag(pred) && !d.isFrag(succ)) return { ok: false, error: 'The current schedule stays as it is, so one end of the link has to be a change activity.' }; const t = cloneProject(d.p); t.relationships = drop(t.relationships); const r = edit.link(t, pred, succ, type, lag, lagCal); if (!r.ok) return r; f.relationships = drop(f.relationships).filter((l) => !(l.pred === pred && l.succ === succ && (l.type || 'FS') === type)); f.relationships.push({ pred, succ, type, lag, ...(lagCal && { lagCal }) }); return r; }
        const keepRels = p.relationships; p.relationships = drop(p.relationships); const r = edit.link(p, pred, succ, type, lag, lagCal); if (r.ok) { const l = p.relationships.find((x) => x.pred === pred && x.succ === succ && (x.type || 'FS') === type); if (l && !lagCal) delete l.lagCal; return r; } if (r.loop && force) { p.relationships.push({ pred, succ, type, lag, ...(lagCal && { lagCal }) }); return { ok: true, looped: true }; } p.relationships = keepRels; return r;
      });
    },
    unlink(l) { return d.edit(`Delete link ${l.pred} to ${l.succ}`, (st, p) => { const f = st.fragnet, hit = (x) => x.pred === l.pred && x.succ === l.succ && (x.type || 'FS') === (l.type || 'FS'); if (f && d.lesson?.tools.includes('fragnet')) { if (!f.relationships.some(hit)) return { ok: false, error: 'That link belongs to the current schedule. Leave it alone so the comparison stays fair.' }; f.relationships = f.relationships.filter((x) => !hit(x)); return { ok: true }; } return edit.unlink(p, l.pred, l.succ, l.type || 'FS'); }); },
    remove(id, dissolve) { return d.edit(dissolve ? `Dissolve ${id}` : `Delete ${id}`, (st, p) => { const f = st.fragnet; if (d.isFrag(id)) { f.activities = f.activities.filter((a) => a.id !== id); f.relationships = f.relationships.filter((l) => l.pred !== id && l.succ !== id); return { ok: true }; } return edit.remove(p, id, { dissolve }); }); },
    linksIn: (id) => d.p.relationships.filter((l) => l.succ === id), linksOut: (id) => d.p.relationships.filter((l) => l.pred === id), rel: (l) => (d.stale ? null : d.run.rels.find((r) => r.key === linkKey(l))) || d.run.rels.find((r) => r.key === linkKey(l)) || null,

    // ---- rows for the chart
    compute() {
      const p = d.p, run = d.run, vw = d.view, bl = d.bl, dd = dayNum(p.dataDate || p.start), e = run.openEnds, ctx = { dd, ends: new Set([...e.noPred, ...e.noSucc, ...e.startOpen, ...e.finishOpen]), oos: new Set(run.outOfSequence.map((x) => x.succ)) }, slips = bl ? variance(p, run, bl).acts : {}, words = vw.text.trim().toLowerCase();
      const ins = new Map(), outs = new Map(), code = (l, id) => id + ((l.type || 'FS') !== 'FS' || l.lag ? ` ${l.type || 'FS'}${l.lag ? (l.lag > 0 ? '+' : '') + l.lag : ''}` : ''); for (const l of p.relationships) { (ins.get(l.succ) || ins.set(l.succ, []).get(l.succ)).push(code(l, l.pred)); (outs.get(l.pred) || outs.set(l.pred, []).get(l.pred)).push(code(l, l.succ)); }
      const all = []; for (const a of p.activities) {
        let r = run.acts[a.id], fresh = false; if (!r) { fresh = true; const cal = calendarOf(p, a.cal), es = a.type === 'finish-ms' ? cal.next(dd) + 1 : cal.next(dd), ef = isMilestone(a) ? es : cal.add(es, Math.max(1, a.dur || 1)); r = { id: a.id, kind: a.type || 'task', status: 'planned', es, ef, ls: es, lf: ef, resume: es, start: isoDate(es), finish: isoDate(Math.max(es, ef - 1)), lateStart: isoDate(es), lateFinish: isoDate(ef - 1), remaining: a.dur || 0, duration: a.dur || 0, pct: 0, tf: 0, ff: 0, critical: false, longest: false, why: 'new' }; }
        const b = bl?.acts[a.id]; all.push({ kind: 'act', id: a.id, a, r, fresh, dcal: p.defaultCal, slip: slips[a.id]?.finishSlip ?? null, base: b ? { start: b.start, finish: b.finish, s: a.type === 'finish-ms' ? dayNum(b.finish) + 1 : dayNum(b.start), f: a.type === 'start-ms' ? dayNum(b.start) : dayNum(b.finish) + 1 } : null, preds: () => (ins.get(a.id) || []).join(', '), succs: () => (outs.get(a.id) || []).join(', ') });
      }
      const tests = vw.quick.map((id) => QUICK.find((q) => q.id === id)).filter(Boolean), les9 = d.lesson?.id === 'tia-co41', shown = all.filter((x) => d.only ? d.only.has(x.id) : x.fresh || d.isFrag(x.id) || (tests.every((t) => t.test(x, ctx)) && (!vw.level || x.a.codes?.level === vw.level || x.a.codes?.levels?.includes(vw.level) || les9 && /^CX-0/.test(x.id)) && (!vw.trade || x.a.codes?.trade === vw.trade) && (!words || `${x.id} ${x.a.name} ${x.a.codes?.resp || ''}`.toLowerCase().includes(words))));
      const by = { start: (a, b) => a.r.es - b.r.es || a.r.ef - b.r.ef, finish: (a, b) => a.r.ef - b.r.ef || a.r.es - b.r.es, tf: (a, b) => (a.r.tf ?? 9999) - (b.r.tf ?? 9999) || a.r.es - b.r.es, id: (a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }) }[vw.sort] || (() => 0); if (!(d.lesson && d.stale && d.order)) { shown.sort(by); } else { const at = new Map(d.order.map((id, i) => [id, i])); shown.sort((a, b) => (at.get(a.id) ?? 1e6) - (at.get(b.id) ?? 1e6)); }
      const rows = []; if (vw.group === 'none') rows.push(...shown); else {
        const bands = new Map(), put = (key, name, depth, x) => { let b = bands.get(key); if (!b) bands.set(key, b = { kind: 'band', key, name, depth, count: 0, s: null, f: null, tf: null, kids: [], parent: null }); b.count++; if (b.s === null || x.r.es < b.s) b.s = x.r.es; if (b.f === null || x.r.ef > b.f) b.f = x.r.ef; if (x.r.tf !== null && x.a.type !== 'loe' && (b.tf === null || x.r.tf < b.tf)) b.tf = x.r.tf; return b; };
        for (const x of shown) { if (vw.group === 'wbs') { const parts = (x.a.wbs || 'other').split('.'); let b = null; for (let k = 1; k <= parts.length; k++) { const id = parts.slice(0, k).join('.'), q = put(id, WBS_NAME.get(id) || p.wbs?.find((w) => w.id === id)?.name || id, k - 1, x); q.parent = b?.key ?? null; b = q; } b.kids.push(x); x.depth = parts.length - 1; } else { const c = x.a.codes || {}, k = c[vw.group] ?? 'none', name = { level: LEVEL_CODES[k], trade: TRADES[k], phase: ELEMENT_GROUPS[k]?.name, area: { NW: 'North-west rooms', NE: 'North-east rooms', SE: 'South-east rooms', SW: 'South-west rooms' }[k] || 'Whole floor' }[vw.group] || 'Other'; put(vw.group + ':' + k, name, 1, x).kids.push(x); x.depth = 1; } }
        const order = vw.group === 'wbs' ? [...(p.wbs || []).map((w) => w.id), ...bands.keys()] : vw.group === 'level' ? [...Object.keys(LEVEL_CODES).map((k) => 'level:' + k), ...bands.keys()] : vw.group === 'area' ? ['NW', 'NE', 'SE', 'SW', 'none'].map((k) => 'area:' + k) : [...bands.values()].sort((a, b) => a.s - b.s).map((b) => b.key); const hidden = (b) => { for (let k = b.parent; k; k = bands.get(k)?.parent) if (d.closed.has(k)) return true; return false; };
        for (const k of new Set(order)) { const b = bands.get(k); if (!b || hidden(b)) continue; b.open = !d.closed.has(k); rows.push(b); if (b.open) rows.push(...b.kids); }
      }
      d.order = shown.map((x) => x.id); d.shown = shown.length; d.total = all.length; d.filtered = shown.length < all.length;
      const fresh = new Set(run.rels.map((r) => r.key)), rel = new Map(run.rels.map((r) => [r.key, r])), links = p.relationships.map((l) => { const r = rel.get(linkKey(l)), a = run.acts[l.pred], b = run.acts[l.succ]; return { ...l, type: l.type || 'FS', driving: !!r?.driving, critical: !!(r?.driving && a?.critical && b?.critical), fresh: !fresh.has(linkKey(l)), float: r?.float ?? null }; });
      const now = dayNum(d.today), ahead = dd > now; // a project that starts later has no history yet: its line is the project start, and today is off the page
      return { rows, links, run, dataDate: dd, ddLabel: ahead ? 'Project start' : 'Data date', today: ahead ? null : now, must: p.mustFinishBy ? dayNum(p.mustFinishBy) + 1 : null, mustLabel: d.lesson?.id === 'trade-stack' ? 'Ceilings start after' : d.lesson?.scope ? 'Rooms due' : d.blank ? 'Must finish' : 'Contract finish', cal: calendarOf(p), calOf: (a) => calendarOf(p, a.cal), filtered: d.filtered, countText: d.filtered ? `${d.shown} of ${d.total}` : `${d.total} in total` };
    },
    setView(patch, layout) { Object.assign(d.view, patch, { layout: layout ?? (('quick' in patch || 'group' in patch || 'cols' in patch) ? null : d.view.layout) }); if (!d.lesson && !d.blank) keep('view', { ...d.view }); changed('view'); },
    toggleBand(key) { d.closed.has(key) ? d.closed.delete(key) : d.closed.add(key); if (!d.lesson) keep('closed', [...d.closed]); changed('view'); },
    notes: (id) => store.notes?.[d.lesson ? d.key : 'current']?.[id] || [], addNote(id, text) { const k = d.lesson ? d.key : 'current', all = store.notes || {}; keep('notes', { ...all, [k]: { ...(all[k] || {}), [id]: [...(all[k]?.[id] || []), { when: d.today, text }] } }); },
    addFile(name, from = d) { const id = 'copy-' + (Math.max(0, ...Object.keys(store.files || {}).map((k) => +k.slice(5) || 0)) + 1); keep('files', { ...(store.files || {}), [id]: { name, made: d.today, ...(from.blank && { blank: true, start: base.start }), pack: pack(from.st, base) } }); return id; },
    /** A project with nothing in it: calendars, a start date and an empty page. */
    addEmpty(name, start) { const id = 'copy-' + (Math.max(0, ...Object.keys(store.files || {}).map((k) => +k.slice(5) || 0)) + 1); keep('files', { ...(store.files || {}), [id]: { name, made: d.today, blank: true, start, pack: null } }); return id; }, dropFile(id) { const f = { ...store.files }; delete f[id]; keep('files', f); },
    /** Project and dates of another saved file, without opening it. */
    peek(key) { if (key === d.key) return { p: d.p, run: d.run, name: d.name }; const st = unpack(key === 'current' ? store.current : (store.files || {})[key]?.pack, { scenario: null, project: d.baseOf(key), measures: [], answers: {}, fragnet: null }), p = viewProject(st), run = schedule(p); return { p, run, name: d.files()[key].name }; },
    reset() { const k = d.key; d.key = null; if (d.lesson) { const w = { ...(store.wip || {}) }; delete w[d.lesson.id]; keep('wip', w); } else if (k === 'current') keep('current', null); else keep('files', { ...store.files, [k]: { ...store.files[k], pack: null } }); d.open(k, { fresh: true }); },
  };
  return d;
}
export { compileCalendar };
