// Engine tests use small networks worked out by hand. Hospital and scenario tests pin the story numbers in docs/PROJECT_BIBLE.md.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../src/apps/schedule/cpm.js';
const { schedule, edit, activityOf } = C, eq = assert.equal;
const cals = { '5d': { name: '5-day', days: [1, 2, 3, 4, 5], holidays: ['2026-10-12'] }, '6d': { name: '6-day', days: [1, 2, 3, 4, 5, 6] }, '7d': { name: '7-day', days: [0, 1, 2, 3, 4, 5, 6] } };
// links: 'A>B', 'A>B SS+2', 'A>B FF-1'
const net = (start, cal, acts, links, extra = {}) => ({ id: 'T', name: 'Test', start, dataDate: start, defaultCal: cal, calendars: cals, activities: acts.map(([id, dur, more]) => ({ id, name: 'Activity ' + id, wbs: 'W', dur, type: 'task', codes: {}, res: [], ...more })), relationships: links.map((s) => { const m = /^(\S+)>(\S+)(?: (FS|SS|FF|SF)([+-]\d+)?)?$/.exec(s); return { pred: m[1], succ: m[2], type: m[3] || 'FS', lag: +(m[4] || 0) }; }), ...extra });
const dates = (r, id) => `${r.acts[id].start} ${r.acts[id].finish}`, late = (r, id) => `${r.acts[id].lateStart} ${r.acts[id].lateFinish}`;
const classic = () => net('2026-06-01', '7d', [['A', 3], ['B', 4], ['C', 2], ['D', 5], ['E', 6], ['F', 1]], ['A>B', 'A>C', 'B>D', 'C>E', 'D>F', 'E>F']);

test('classic six activity network: early, late, total and free float', () => {
  const r = schedule(classic()); eq(r.ok, true);
  eq(dates(r, 'A'), '2026-06-01 2026-06-03'); eq(dates(r, 'B'), '2026-06-04 2026-06-07'); eq(dates(r, 'C'), '2026-06-04 2026-06-05'); eq(dates(r, 'D'), '2026-06-08 2026-06-12'); eq(dates(r, 'E'), '2026-06-06 2026-06-11'); eq(dates(r, 'F'), '2026-06-13 2026-06-13');
  eq(late(r, 'C'), '2026-06-05 2026-06-06'); eq(late(r, 'E'), '2026-06-07 2026-06-12'); assert.deepEqual('ABCDEF'.split('').map((x) => r.acts[x].tf), [0, 0, 1, 0, 1, 0]); assert.deepEqual('ABCDEF'.split('').map((x) => r.acts[x].ff), [0, 0, 0, 0, 1, 0]);
  assert.deepEqual(C.criticalChain(r), ['A', 'B', 'D', 'F']); eq(r.finish, '2026-06-13'); eq(r.projectFloat, 0);
  assert.deepEqual(C.floatPaths(r, { count: 2 }), [{ no: 1, float: 0, ids: ['A', 'B', 'D', 'F'] }, { no: 2, float: 1, ids: ['C', 'E'] }]);
});
test('mixed calendars: work, seven day cure, weekend and holiday', () => {
  const p = net('2026-10-01', '5d', [['POUR', 3], ['CURE', 4, { cal: '7d' }], ['STRIP', 2]], ['POUR>CURE', 'CURE>STRIP']), r = schedule(p);
  eq(dates(r, 'POUR'), '2026-10-01 2026-10-05'); eq(dates(r, 'CURE'), '2026-10-06 2026-10-09'); eq(dates(r, 'STRIP'), '2026-10-13 2026-10-14');
  eq(r.acts.CURE.tf, 3); eq(r.acts.POUR.tf, 3); // cure could run 9 to 12 Oct over the long weekend, so the pour could end Thursday 8 Oct: Tue, Wed, Thu
  eq(r.acts.POUR.longest && r.acts.CURE.longest && r.acts.STRIP.longest, true); // float is not zero, but this is still the longest path
});
test('SS and FF with lag: continuous work is held at both ends', () => {
  const p = net('2026-10-01', '5d', [['P', 5], ['Q', 2]], ['P>Q SS+1', 'P>Q FF+1']), r = schedule(p);
  eq(dates(r, 'P'), '2026-10-01 2026-10-07'); eq(dates(r, 'Q'), '2026-10-07 2026-10-08'); eq(r.acts.P.tf, 0); eq(r.acts.Q.tf, 0); eq(r.rels.find((x) => x.type === 'FF').driving, true); eq(r.rels.find((x) => x.type === 'SS').driving, false);
});
test('leads, SF links and lag calendars', () => {
  let r = schedule(net('2026-06-01', '5d', [['A', 5], ['B', 3]], ['A>B FS-2'])); eq(dates(r, 'B'), '2026-06-04 2026-06-08'); eq(r.acts.A.tf, 0);
  r = schedule(net('2026-06-01', '5d', [['A', 5], ['B', 3], ['Z', 6]], ['A>B SF+4', 'A>Z'])); eq(dates(r, 'B'), '2026-06-02 2026-06-04');
  const p = net('2026-06-04', '5d', [['A', 2], ['B', 1]], ['A>B FS+3']); eq(schedule(p).acts.B.start, '2026-06-11'); // Mon Tue Wed, then Thursday
  p.relationships[0].lagCal = '24h'; eq(schedule(p).acts.B.start, '2026-06-09'); // Sat Sun Mon
  p.relationships[0].lagCal = '6d'; eq(schedule(p).acts.B.start, '2026-06-10'); // Sat Mon Tue
});
test('milestones show the evening before or the morning after', () => {
  const r = schedule(net('2026-06-01', '5d', [['A', 5], ['FIN', 0, { type: 'finish-ms' }], ['GO', 0, { type: 'start-ms' }], ['B', 1]], ['A>FIN', 'FIN>GO', 'GO>B'])); eq(r.acts.FIN.finish, '2026-06-05'); eq(r.acts.GO.start, '2026-06-08'); eq(dates(r, 'B'), '2026-06-08 2026-06-08'); eq(r.acts.FIN.tf, 0); eq(r.acts.GO.tf, 0);
});
test('a finish milestone keeps the evening it is given, also on a Saturday or Sunday', () => {
  let r = schedule(net('2026-06-01', '5d', [['CURE', 7, { cal: '7d' }], ['M', 0, { type: 'finish-ms' }], ['STRIP', 2]], ['CURE>M', 'M>STRIP'])); eq(dates(r, 'CURE'), '2026-06-01 2026-06-07'); eq(r.acts.M.finish, '2026-06-07'); eq(dates(r, 'STRIP'), '2026-06-08 2026-06-09'); eq(r.acts.CURE.tf, 0); eq(r.acts.M.tf, 0); eq(r.acts.M.lateFinish, '2026-06-07'); eq(r.acts.CURE.longest, true); eq(r.rels[0].driving && r.rels[1].driving, true);
  r = schedule(net('2026-06-01', '5d', [['A', 6, { cal: '6d' }], ['M', 0, { type: 'finish-ms' }]], ['A>M'])); eq(r.acts.M.finish, '2026-06-06'); eq(r.finish, '2026-06-06'); eq(r.acts.A.tf, 0);
  r = schedule(net('2026-06-01', '5d', [['A', 5], ['M', 0, { type: 'finish-ms', constraint: { type: 'SNET', date: '2026-06-10' } }]], ['A>M'])); eq(r.acts.M.finish, '2026-06-10'); eq(r.acts.A.tf, 3);
});
test('leads and start-to-finish links that hold a finish mean the evening before', () => {
  let r = schedule(net('2026-06-01', '5d', [['A', 6], ['B', 2]], ['A>B FF-1'])); eq(dates(r, 'A'), '2026-06-01 2026-06-08'); eq(dates(r, 'B'), '2026-06-04 2026-06-05'); eq(r.rels[0].float, 0); eq(r.rels[0].driving, true); eq(r.acts.A.tf, 0); eq(r.acts.B.tf, 1); // one working day before Monday evening is Friday evening
  r = schedule(net('2026-06-01', '5d', [['X', 5], ['A', 3], ['B', 2]], ['X>A', 'A>B SF'])); eq(r.acts.A.start, '2026-06-08'); eq(dates(r, 'B'), '2026-06-04 2026-06-05'); eq(r.rels[1].float, 0);
  r = schedule(net('2026-06-01', '5d', [['A', 7, { cal: '7d' }], ['B', 1]], ['A>B FF'])); eq(r.acts.A.finish, '2026-06-07'); eq(dates(r, 'B'), '2026-06-08 2026-06-08'); // work that ends on Sunday still holds a five day crew until Monday
  const p = net('2026-06-01', '5d', [['A', 6, { actualStart: '2026-06-01', actualFinish: '2026-06-08' }], ['B', 2, { actualStart: '2026-06-04', actualFinish: '2026-06-05' }], ['C', 1]], ['A>B FF-1', 'B>C']); p.dataDate = '2026-06-10'; eq(schedule(p).outOfSequence.length, 0);
});
test('free float: a start-to-start tie does not free the finish', () => {
  const r = schedule(net('2026-06-01', '5d', [['A0', 3], ['A1', 7], ['A2', 1]], ['A0>A2 FS+1', 'A1>A2 SS'])); eq(dates(r, 'A1'), '2026-06-01 2026-06-09'); eq(dates(r, 'A2'), '2026-06-05 2026-06-05'); eq(r.acts.A1.tf, 0); eq(r.acts.A1.ff, 0);
});
test('4,000 random activities: late dates and free float are the last day that does no harm, and one day more does', () => {
  let seed = 11; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), pick = (a) => a[Math.floor(rnd() * a.length)]; let n = 0;
  while (n < 4000) {
    const N = 3 + Math.floor(rnd() * 5), acts = [], links = new Set(); for (let i = 0; i < N; i++) { const type = rnd() < .12 ? 'finish-ms' : rnd() < .1 ? 'start-ms' : 'task'; acts.push(['A' + i, type === 'task' ? 1 + Math.floor(rnd() * 7) : 0, { type, cal: pick(['5d', '5d', '6d', '7d']) }]); for (let k = 0; k < 2 && i; k++) if (rnd() < .8) { const g = pick([0, 0, 0, 1, 2, -1, -2]); links.add(`A${Math.floor(rnd() * i)}>A${i} ${pick(['FS', 'FS', 'SS', 'FF', 'SF'])}${g < 0 ? g : '+' + g}`); } }
    const p = net('2026-06-01', '5d', acts, [...links]), r = schedule(p); for (const a of p.activities) {
      n++; const x = r.acts[a.id], cal = C.calendarOf(p, a.cal), ms = a.type === 'finish-ms', hold = (d) => { const q = C.cloneProject(p); activityOf(q, a.id).constraint = ms ? { type: 'FNET', date: C.isoDate(d - 1) } : { type: 'SNET', date: C.isoDate(d) }; return schedule(q); }, late0 = ms ? x.lf : x.ls, after = (k) => (ms ? (k ? cal.at(cal.c(x.ef) + k - 1) + 1 : x.ef) : cal.at(cal.c(x.resume) + k)), same = (q) => q.finishN === r.finishN && r.list.every((y) => y.id === a.id || (q.acts[y.id].es === y.es && q.acts[y.id].ef === y.ef)), t = () => a.id + ' ' + JSON.stringify([p.activities.map((y) => [y.id, y.type, y.dur, y.cal]), [...links]]);
      assert.ok(x.tf >= 0 && x.ff <= x.tf, t()); eq(hold(late0).finishN, r.finishN, t()); assert.ok(hold(ms ? cal.next(late0) + 1 : cal.next(late0 + 1)).finishN > r.finishN, t()); assert.ok(same(hold(after(x.ff))) && !same(hold(after(x.ff + 1))), t());
    }
  }
});
test('must finish by gives negative float on the whole path', () => {
  const p = net('2026-06-01', '5d', [['A', 5], ['B', 5], ['C', 2]], ['A>B', 'A>C'], { mustFinishBy: '2026-06-10' }), r = schedule(p); eq(r.finish, '2026-06-12'); eq(r.acts.A.tf, -2); eq(r.acts.B.tf, -2); eq(r.acts.C.tf, 1); eq(r.projectFloat, -2);
  eq(schedule(p, { critical: { mode: 'tf', threshold: 1 } }).acts.C.critical, true); eq(schedule(p, { critical: { mode: 'longest' } }).acts.C.critical, false);
});
test('constraints: soft, hard, mandatory and as late as possible', () => {
  const base = (c, id = 'B') => { const p = net('2026-06-01', '5d', [['A', 5], ['B', 5], ['C', 1]], ['A>B', 'B>C']); activityOf(p, id).constraint = c; return schedule(p); };
  let r = base({ type: 'SNET', date: '2026-06-10' }); eq(r.acts.B.start, '2026-06-10'); eq(r.acts.A.tf, 2); eq(r.acts.A.ff, 2); eq(r.acts.A.longest, false);
  r = base({ type: 'FNET', date: '2026-06-16' }); eq(dates(r, 'B'), '2026-06-10 2026-06-16');
  r = base({ type: 'FNLT', date: '2026-06-10' }); eq(r.acts.B.finish, '2026-06-12'); eq(r.acts.B.tf, -2); eq(r.acts.A.tf, -2); eq(r.acts.C.tf, 0);
  r = base({ type: 'SNLT', date: '2026-06-04' }); eq(r.acts.A.tf, -2);
  r = base({ type: 'SO', date: '2026-06-10' }); eq(dates(r, 'B'), '2026-06-10 2026-06-16'); eq(r.acts.B.tf, 0); eq(r.acts.A.tf, 2); r = base({ type: 'SO', date: '2026-06-03' }); eq(r.acts.B.start, '2026-06-08'); eq(r.acts.B.tf, -3); eq(r.acts.A.tf, -3); eq(r.acts.B.broken, false); // start on respects the logic, mandatory start does not
  r = base({ type: 'FO', date: '2026-06-16' }); eq(dates(r, 'B'), '2026-06-10 2026-06-16'); eq(r.acts.B.tf, 0); r = base({ type: 'FO', date: '2026-06-10' }); eq(dates(r, 'B'), '2026-06-08 2026-06-12'); eq(r.acts.B.tf, -2);
  r = base({ type: 'MSO', date: '2026-06-03' }); eq(dates(r, 'B'), '2026-06-03 2026-06-09'); eq(r.acts.B.broken, true); eq(r.acts.A.tf, -3); eq(r.finish, '2026-06-10');
  r = base({ type: 'MFO', date: '2026-06-19' }); eq(dates(r, 'B'), '2026-06-15 2026-06-19');
  const p = net('2026-06-01', '5d', [['A', 5], ['X', 1], ['Y', 1], ['B', 1]], ['A>B', 'X>Y', 'Y>B']); for (const id of ['X', 'Y']) activityOf(p, id).constraint = { type: 'ALAP' }; r = schedule(p); eq(r.acts.Y.start, '2026-06-05'); eq(r.acts.X.start, '2026-06-04');
});
test('loops are found and named, and refused before they are made', () => {
  const p = classic(); p.relationships.push({ pred: 'F', succ: 'C', type: 'FS', lag: 0 }); const r = schedule(p); eq(r.ok, false); eq(r.loops.length, 1); eq(r.loops[0].ids.length, 3); assert.deepEqual([...r.loops[0].ids].sort(), ['C', 'E', 'F']); assert.match(r.loops[0].text, /^(C > E > F > C|E > F > C > E|F > C > E > F)$/); assert.match(C.scheduleLog(p, r).text, /Loop: /);
  const q = classic(), e = edit.link(q, 'F', 'A'); eq(e.ok, false); assert.match(e.error, /^That link makes a loop: F > A > (B|C) > (D|E) > F$/); eq(q.relationships.length, 6);
});
test('progress: retained logic waits, progress override does not, and out of sequence is reported', () => {
  const p = net('2026-06-08', '5d', [['A', 5, { actualStart: '2026-06-08', remaining: 3 }], ['B', 5, { actualStart: '2026-06-11', remaining: 4 }], ['C', 2]], ['A>B', 'B>C']); p.dataDate = '2026-06-15'; let r = schedule(p);
  eq(r.acts.A.finish, '2026-06-17'); eq(r.acts.B.start, '2026-06-11'); eq(r.acts.B.finish, '2026-06-23'); eq(r.outOfSequence.length, 1); eq(r.outOfSequence[0].text, 'B started but A has not finished'); eq(r.acts.A.tf, 0);
  r = schedule(p, { progress: 'override' }); eq(r.acts.B.finish, '2026-06-18'); eq(r.finish, '2026-06-22'); eq(r.acts.A.tf, 3); eq(r.rels[0].ignored, true);
});
test('status: completed work, percent to remaining, bad entries are refused', () => {
  const p = net('2026-06-01', '5d', [['A', 10], ['B', 4], ['C', 3]], ['A>B', 'B>C']); p.dataDate = '2026-06-15'; eq(edit.status(p, 'A', { actualFinish: '2026-06-12' }).ok, false); eq(edit.status(p, 'A', { actualStart: '2026-06-16' }).ok, false); eq(edit.status(p, 'A', { actualStart: '2026-06-02', actualFinish: '2026-06-12' }).ok, true);
  eq(edit.status(p, 'B', { remaining: 1 }).ok, false); let r = schedule(p); eq(dates(r, 'B'), '2026-06-15 2026-06-18'); eq(r.acts.A.tf, null); eq(r.acts.A.pct, 100); p.activities[0] = { ...p.activities[0], actualFinish: undefined, pct: 80 }; r = schedule(p); eq(r.acts.A.remaining, 2); eq(r.acts.A.finish, '2026-06-16'); eq(r.outOfSequence.length, 0);
});
test('level of effort spans the work and never drives', () => {
  const p = net('2026-06-01', '5d', [['A', 5], ['B', 5], ['GC', 1, { type: 'loe' }], ['SUM', 0, { type: 'wbs-summary' }]], ['A>B', 'A>GC SS', 'B>GC FF']); const r = schedule(p); eq(dates(r, 'GC'), '2026-06-01 2026-06-12'); eq(r.acts.GC.critical, false); eq(r.finish, '2026-06-12'); eq(dates(r, 'SUM'), '2026-06-01 2026-06-12'); eq(r.acts.B.tf, 0);
});
test('open ends and dangling activities', () => {
  const p = net('2026-06-01', '5d', [['S', 0, { type: 'start-ms' }], ['A', 5], ['B', 5], ['C', 5], ['X', 2], ['E', 0, { type: 'finish-ms' }]], ['S>A', 'A>B SS+2', 'B>C FF+1', 'C>E', 'X>E']); const r = schedule(p); assert.deepEqual(r.openEnds, { noPred: ['X'], noSucc: [], startOpen: ['C'], finishOpen: ['A'] });
  const g = net('2026-06-01', '5d', [['A', 5], ['M', 0, { type: 'finish-ms' }], ['B', 5], ['E', 0, { type: 'finish-ms' }], ['GC', 0, { type: 'loe' }]], ['A>M', 'A>B', 'B>E', 'A>GC SS', 'E>GC FF']); assert.deepEqual(schedule(g).openEnds.noSucc, ['M']); // a level-of-effort tie does not close an open end
  const q = net('2026-06-01', '5d', [['A', 10], ['B', 2]], []); eq(schedule(q).acts.B.tf, 8); eq(schedule(q, { openEndsCritical: true }).acts.B.tf, 0);
});
test('weather calendar removes the planned number of days each month', () => {
  const w = C.compileCalendar('w', { name: 'Winter', days: [1, 2, 3, 4, 5], weather: { 1: 5, 2: 4 } }), d = C.dayNum; eq(w.between(d('2026-01-01'), d('2026-02-01')), 22 - 5); eq(w.between(d('2026-02-01'), d('2026-03-01')), 20 - 4); eq(w.between(d('2026-03-01'), d('2026-04-01')), 22);
});
test('calendar tables grow without changing earlier answers', () => { const c = C.compileCalendar('grow', { days: [1, 2, 3, 4, 5] }), d = C.dayNum; const a = c.c(d('2026-01-05')); c.c(d('2045-01-01')); c.c(d('2001-01-01')); eq(c.c(d('2026-01-05')), a); eq(c.between(d('2001-01-01'), d('2001-01-08')), 5); eq(c.at(a), d('2026-01-05')); });
test('histogram and stacking count crews on working days only', () => {
  const p = net('2026-06-04', '5d', [['A', 4, { codes: { area: 'N', trade: 'hvac' }, res: [{ id: 'hvac', units: 6 }] }], ['B', 2, { codes: { area: 'N', trade: 'electrical' }, res: [{ id: 'elec', units: 5 }] }]], []); const r = schedule(p), h = C.histogram(p, r, { bucket: 'day' }); assert.deepEqual(h.total.max, [11, 11, 0, 0, 6, 6]); eq(h.series.hvac.peak, 6);
  const wk = C.histogram(p, r, { bucket: 'week', by: 'trade' }); assert.deepEqual(wk.buckets, ['2026-06-01', '2026-06-08']); assert.deepEqual(wk.series.electrical.max, [5, 0]); const s = C.stacking(p, r, { limits: 8 }); eq(s.over, 2); assert.deepEqual(s.areas.N.over, [{ from: '2026-06-04', to: '2026-06-05', peak: 11, acts: ['A', 'B'], trades: ['hvac', 'electrical'] }]);
});
test('leveling delays the work with the most float first', () => {
  const R = (n) => ({ res: [{ id: 'elec', units: n }] }), p = net('2026-06-01', '5d', [['A', 5, R(4)], ['B', 3, R(4)], ['C', 2, R(4)], ['END', 1]], ['A>END', 'B>END', 'C>END'], { resources: [{ id: 'elec', limit: 8 }] }); const l = C.level(p); assert.deepEqual(l.delays, { C: 3 }); eq(l.result.finish, '2026-06-08'); eq(l.finishBefore, l.finishAfter); eq(C.histogram(l.project, l.result).series.elec.peak, 8);
  p.resources[0].limit = 4; const h = C.level(p); eq(h.result.acts.END.start, '2026-06-15'); const w = C.level(p, { withinFloat: true }); eq(w.result.finish, '2026-06-08'); eq(w.unresolved.length > 0, true); p.activities[0].priority = 99; eq(C.level(p).result.acts.A.start, '2026-06-08');
});
test('baseline variance: positive slip means later', () => {
  const p = classic(), r = schedule(p), bl = C.makeBaseline(p, r); activityOf(p, 'B').dur = 6; edit.addActivity(p, { id: 'N', name: 'New', dur: 1 }); const v = C.variance(p, schedule(p), bl); eq(v.finishSlip, 2); eq(v.acts.B.durChange, 2); eq(v.acts.D.startSlip, 2); eq(v.acts.C.finishSlip, 0); eq(v.acts.N.isNew, true);
});
test('schedule log: the first and the last activity are counted and explained, a real open end is not hidden behind them', () => {
  const p = net('2026-06-01', '5d', [['S', 0, { type: 'start-ms' }], ['A', 5], ['E', 0, { type: 'finish-ms' }]], ['S>A', 'A>E']), row = (label) => C.scheduleLog(p, schedule(p)).sections.find((s) => s.title === 'Warnings').rows.find((r) => r[0] === label);
  let r = row('Activities without predecessors'); eq(r[1], 1); eq(r[2].ok, true); eq(r[2].note, 'This is the first one, S. That is normal.'); eq(row('Activities without successors')[2].note, 'This is the last one, E. That is normal.');
  edit.addActivity(p, { id: 'X', name: 'Loose', dur: 2 }); r = row('Activities without predecessors'); eq(r[1], 2); eq(r[2].ok, false); eq(r[2].note, 'One of them is the first one, S. That is normal.'); assert.match(C.scheduleLog(p, schedule(p)).text, /No predecessor: X/);
});
test('health: high float gives the working days and the days on the activity calendar', () => {
  const p = net('2026-06-01', '5d', [['A', 100], ['F', 7, { cal: '7d' }], ['E', 0, { type: 'finish-ms' }]], ['A>E', 'F>E']), r = schedule(p), h = C.healthCheck(p, r, null).checks.find((c) => c.id === 'high-float'); eq(r.acts.A.finish, '2026-10-19'); eq(r.acts.F.tf, 134); eq(h.items[0].text, 'F Activity F: 95 working days of float, 134 days on its own calendar'); // F ends Sun 7 Jun. Nineteen full weeks to 9 Oct are 95 days, 13 to 16 Oct four more, then Mon 19 Oct
});
test('time impact analysis separates new delay from existing delay', () => {
  const p = net('2026-06-01', '5d', [['A', 10], ['B', 4], ['END', 0, { type: 'finish-ms' }]], ['A>END', 'B>END'], { mustFinishBy: '2026-06-10' }), frag = { id: 'F', activities: [{ id: 'F1', name: 'Extra', dur: 8, codes: {}, res: [] }], relationships: [{ pred: 'B', succ: 'F1' }, { pred: 'F1', succ: 'END' }], remove: [{ pred: 'B', succ: 'END' }] }; const t = C.timeImpact(p, frag);
  eq(t.finishBefore, '2026-06-12'); eq(t.finishAfter, '2026-06-16'); eq(t.delay, 2); eq(t.delayCalendar, 4); eq(t.lateBefore, 2); eq(t.lateAfter, 4); assert.deepEqual(t.onPath, ['F1']); eq(p.activities.length, 3); // six days of float took the first part of the event
});
test('health check finds each planted fault', () => {
  const p = net('2026-06-01', '5d', [['S', 0, { type: 'start-ms' }], ['A', 60, { cost: 1 }], ['B', 5, { cost: 1, constraint: { type: 'MSO', date: '2026-08-24' } }], ['C', 2], ['X', 1, { cost: 1 }], ['E', 0, { type: 'finish-ms' }]], ['S>A', 'A>B', 'B>C FS-1', 'C>E FS+3', 'S>X'], { mustFinishBy: '2026-08-28' }), r = schedule(p), h = C.healthCheck(p, r, C.makeBaseline(p, r)), k = Object.fromEntries(h.checks.map((c) => [c.id, c]));
  eq(h.checks.length, 14); for (const id of ['logic', 'leads', 'lags', 'hard', 'negative-float', 'long', 'resources', 'path-test', 'high-float']) eq(k[id].pass, false, id); for (const id of ['invalid', 'missed', 'types']) eq(k[id].pass, true, id);
  const ok = classic(); ok.activities.forEach((a) => (a.cost = 1)); const g = C.healthCheck(ok, schedule(ok), null); eq(g.checks.find((c) => c.id === 'path-test').value, 600); eq(g.checks.find((c) => c.id === 'path-test').pass, true);
});
test('editing helpers and date helpers', () => {
  const p = classic(); eq(edit.remove(p, 'B', { dissolve: true }).ok, true); eq(p.relationships.some((l) => l.pred === 'A' && l.succ === 'D'), true); eq(edit.link(p, 'A', 'D', 'SS', 2).ok, true); eq(edit.unlink(p, 'A', 'D', 'SS').ok, true); eq(edit.unlink(p, 'A', 'D', 'SS').ok, false); eq(edit.constrain(p, 'D', 'MSO').ok, false); eq(edit.update(p, 'D', { dur: -1 }).ok, false);
  const q = { calendars: cals, defaultCal: '5d' }; eq(C.addWorkdays(q, '2026-10-09', 1), '2026-10-13'); eq(C.addWorkdays(q, '2026-10-13', -1), '2026-10-09'); eq(C.workdaysBetween(q, '2026-10-09', '2026-10-13'), 1);
});
test('400 activities recalculate in under 15 ms', () => {
  let seed = 7; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), acts = [], links = []; for (let i = 0; i < 400; i++) { acts.push(['N' + i, 1 + Math.floor(rnd() * 15), { cal: ['5d', '6d', '7d'][i % 3] }]); for (let k = 0; k < 2 && i; k++) links.push(`N${Math.max(0, i - 1 - Math.floor(rnd() * 25))}>N${i} ${['FS', 'FS', 'FS', 'SS+2', 'FF+1'][Math.floor(rnd() * 5)]}`); }
  const p = net('2026-06-01', '5d', acts, [...new Set(links)]); for (let i = 0; i < 20; i++) schedule(p); const t = []; for (let i = 0; i < 15; i++) { const a = performance.now(); schedule(p); t.push(performance.now() - a); } t.sort((a, b) => a - b); assert.ok(t[7] < 15, `median ${t[7].toFixed(2)} ms`); console.log('  median recalc', t[7].toFixed(2), 'ms');
  // property check on a big network: no link is ever violated and nothing on the longest path has more float than the minimum
  const r = schedule(p); for (const l of p.relationships) { const a = r.acts[l.pred], b = r.acts[l.succ], c = C.calendarOf(p, activityOf(p, l.pred).cal); assert.ok(c.shift(l.type === 'FS' || l.type === 'FF' ? a.ef : a.es, l.lag) <= (l.type === 'FS' || l.type === 'SS' ? b.es : b.ef), C.linkKey(l)); } for (const x of r.list) { assert.ok(x.tf >= 0, x.id + ' ' + x.tf); assert.ok(x.ff <= x.tf + 3, `${x.id} ff ${x.ff} tf ${x.tf}`); }
});

// ------------------------------------------------------------------ Riverbend schedule
import * as H from '../src/apps/schedule/hospital.js'; import * as S from '../src/apps/schedule/scenarios.js'; import { TRADES } from '../src/config.js';
import * as B from '../src/apps/schedule/scenario_build.js';
const hosp = () => { const p = H.buildHospital(); return { p, r: schedule(p) }; };
test('hospital: clean network with valid codes', () => {
  const { p, r } = hosp(); eq(r.ok, true); eq(r.issues.length, 0); eq(p.activities.length, 192); eq(p.relationships.length, 299); // texts elsewhere quote these two numbers eq(new Set(p.activities.map((a) => a.id)).size, p.activities.length); eq(Object.values(r.openEnds).flat().length, 0);
  const wbs = new Set(p.wbs.map((w) => w.id)); for (const a of p.activities) { assert.ok(H.LEVEL_CODES[a.codes.level] && H.ELEMENT_GROUPS[a.codes.phase] && TRADES[a.codes.trade] && wbs.has(a.wbs), a.id); for (const x of a.res) assert.ok(TRADES[x.id] && x.units > 0, a.id); if (a.actualStart) assert.ok(a.actualStart < p.dataDate, a.id); if (a.actualFinish) assert.ok(a.actualFinish < p.dataDate && a.actualFinish >= a.actualStart, a.id); for (const l of a.codes.levels || []) assert.ok(H.LEVEL_CODES[l], a.id); }
  eq(p.activities.filter((a) => a.constraint).map((a) => a.id).join(), H.KEY.magnet); eq(p.activities.reduce((t, a) => t + (a.cost || 0), 0), H.PROJECT.activityBudget); eq(H.PROJECT.activityBudget + H.PROJECT.contingencyBudget, H.PROJECT.gmp);
});
test('hospital: contract date, forecast and milestones match the project facts', () => {
  const { p, r } = hosp(), b = H.hospitalBaseline(), f = H.PROJECT; eq(b.finish, f.contractFinish); eq(r.finish, f.forecastFinish); eq(r.projectFloat, f.projectFloat); eq(C.workdaysBetween(p, f.contractFinish, r.finish), 11); eq(p.dataDate, f.dataDate);
  for (const k in f.baseline) { eq(b.acts[H.KEY[k]].finish, f.baseline[k], 'baseline ' + k); eq(r.acts[H.KEY[k]].finish, f.forecast[k], 'forecast ' + k); } eq(r.acts[H.KEY.pour14].start, f.pour14); eq(r.acts[H.KEY.magnet].start, f.magnetDelivery); eq(schedule(H.buildBaselineProject()).projectFloat, 0);
  const chain = C.criticalChain(r); for (const id of [H.KEY.pour14, H.KEY.toppedOut, H.KEY.enclosed, H.KEY.permanentPower, H.KEY.commissioning, H.KEY.completion]) assert.ok(chain.includes(id), id); for (const id of chain) eq(r.acts[id].tf, -11, id); assert.ok(!chain.includes(H.KEY.switchgearBuild)); eq(r.outOfSequence.length, 2);
});
test('hospital: crews on site, element map and roll-up', () => {
  const { p, r } = hosp(); const h = C.histogram(p, r, { bucket: 'day', from: '2026-09-08', to: '2026-10-05' }), wd = h.total.max.filter((n) => n > 60); const avg = wd.reduce((a, b) => a + b, 0) / wd.length; assert.ok(Math.abs(avg - H.PROJECT.averageWorkers) < 2, String(avg));
  const now = H.progressAt(p, r, H.PROJECT.dataDate), end = H.progressAt(p, r, r.finish); for (const k in now) { const g = now[k]; assert.ok(H.LEVEL_CODES[g.level] && H.ELEMENT_GROUPS[g.group].draw && g.pct >= 0 && g.pct <= 1, k); } assert.ok(now['l3:framing'].pct > .5 && now['l3:framing'].pct < 1); assert.ok(Object.values(end).filter((g) => g.pct === 1).length > 60);
  const top = C.rollup(p, r); eq(top.RB.finish, r.finish); eq(top.RB.tf, -11); const rows = p.activities.filter((a) => a.type !== 'loe'); eq(top.RB.count, rows.length); eq(top.RB.open, rows.filter((a) => r.acts[a.id].status !== 'complete').length); assert.ok(top['RB.IN.L6'].start >= top['RB.IN'].start);
});

// ------------------------------------------------------------------ practice scenarios
const start = (id) => S.startScenario(id), check = S.checkScenario, line = (res, key) => res.messages.find((m) => m.key === key), IDS = ['basics', 'logic-types', 'open-ends', 'calendar', 'constraint-abuse', 'update', 'recover-10', 'trade-stack', 'tia-co41', 'switchgear-late', 'from-drawing', 'sandbox'];
test('hospital: the magnet opening is closed before the envelope is signed off, and its notes quote the schedule', () => {
  const { p, r } = hosp(), a = r.acts; assert.ok(a['L1-92'].finish < a['L1-93'].start && a['L1-93'].finish < a['EN-450'].finish && a['L1-93'].finish < a['MS-050'].finish, 'wall behind the magnet'); assert.ok(p.relationships.some((l) => l.pred === 'L1-93' && l.succ === 'EN-450'));
  eq(a['PC-120'].tf, -5); eq(a['B1-140'].ff, 8); eq(activityOf(p, 'CX-210').type, 'loe'); assert.ok(a['CX-210'].start <= a['L1-50'].start); for (const id in H.NOTES) assert.ok(activityOf(p, id), id);
  eq(r.finish, '2028-01-06'); eq(r.projectFloat, -11);
});
test('scenarios: every task starts at zero, the expert answer scores 100, state survives saving', () => {
  assert.deepEqual(S.SCENARIOS.map((s) => s.id), IDS); for (const s of S.SCENARIOS) {
    const st = s.start(), a = check(st); eq(st.scenario, s.id); eq(a.done, false, s.id); eq(a.score, 0, s.id + ' start'); assert.ok(a.messages.length && s.brief && s.goals.length && s.tools.length && s.hints.length, s.id); assert.deepEqual(JSON.parse(JSON.stringify(st)), st); if (s.id === 'sandbox') continue;
    const x = S.solveScenario(s.id), b = check(JSON.parse(JSON.stringify(x))); eq(b.done, true, s.id + ' ' + b.messages.filter((m) => m.ok === false).map((m) => m.text).join(' | ')); eq(b.score, 100, s.id); assert.ok(s.solution.notes.length >= 2 && s.rules.length); for (const q of s.questions) { assert.ok(q.text && q.type); if (q.options) assert.ok(q.options.some((o) => o.value === x.answers[q.id])); } eq(check(s.start()).score, 0, s.id + ' start is fresh');
  }
});
test('scenarios: player text has no em dash, emoji or broken values', () => {
  const seen = []; const walk = (v) => (typeof v === 'string' ? seen.push(v) : v && typeof v === 'object' ? Object.values(v).forEach(walk) : 0); for (const s of S.SCENARIOS) { walk(s); walk(check(s.start())); walk(check(S.solveScenario(s.id))); } walk(H.NOTES); walk(H.buildHospital().activities.map((a) => a.name)); for (const t of seen) assert.ok(!/[\u2013\u2014]|\p{Extended_Pictographic}|undefined|NaN|\[object/u.test(t), t);
});
test('basics: wrong order and wrong link type are caught', () => {
  const st = S.solveScenario('basics'); edit.unlink(st.project, 'R30', 'R40'); edit.unlink(st.project, 'R20', 'R30'); edit.link(st.project, 'R20', 'R40'); edit.link(st.project, 'R40', 'R30'); edit.unlink(st.project, 'R40', 'R50'); edit.link(st.project, 'R30', 'R50'); const a = check(st); eq(a.done, false); eq(line(a, 'order-R30').ok, false);
  const s2 = S.solveScenario('basics'); s2.project.relationships[2].type = 'SS'; eq(line(check(s2), 'type').ok, false); const s3 = S.solveScenario('basics'); s3.project.relationships.push({ pred: 'R70', succ: 'R10', type: 'FS', lag: 0 }); eq(line(check(s3), 'loop').ok, false);
});
test('logic types: start-to-start alone and leads do not pass', () => {
  const st = S.solveScenario('logic-types'); edit.unlink(st.project, 'K30', 'K40', 'FF'); eq(line(check(st), 'pair-K30').ok, false); const s2 = start('logic-types'); for (const l of s2.project.relationships) l.lag = -6; const a = check(s2); eq(a.done, false); eq(line(a, 'lead').ok, false);
});
test('open ends: tying everything to the milestone is not a repair', () => {
  const st = start('open-ends'), p = st.project; for (const id of ['E50', 'E120', 'E110']) edit.link(p, id, 'E150'); edit.link(p, 'E00', 'E45'); edit.link(p, 'E00', 'E90'); st.answers.why = 'truth'; const a = check(st); eq(a.done, false); eq(line(a, 'clean').ok, true); eq(a.messages.filter((m) => m.key.startsWith('fix-') && m.ok).length, 0);
});
test('open ends: done before Christmas on paper, in January once the work is tied in', () => {
  const a = start('open-ends').project, b = S.solveScenario('open-ends').project; eq(schedule(a).finish, '2026-12-18'); eq(schedule(b).finish, '2027-01-12'); eq(a.dataDate, '2026-10-06');
  // By hand: 3+8+6+6+6+7+6+3 = 45, then the headwalls: two days behind the start of the floor plus six = 8. 53 working days from 6 October, holiday on the 12th, end on Friday 18 December. Tied in: 3+8+6+6+2+2+6+7+6+1+3+7+6+4 = 67.
  eq(C.workdaysBetween(a, '2026-10-06', '2026-12-18') + 1, 53); eq(C.workdaysBetween(b, '2026-10-06', '2027-01-12') + 1, 67);
});
test('calendar: the lag can be fixed on the link, for the whole file, or with an activity of its own', () => {
  const file = (cal) => { const st = S.solveScenario('calendar'); edit.link(st.project, 'W10', 'W20', 'FS', 3); delete st.project.relationships.find((l) => l.succ === 'W20').lagCal; st.project.options.lagCal = cal; return check(st); };
  for (const cal of ['24h', '7d']) { const a = file(cal); eq(a.done, true, cal); eq(a.score, 100); } eq(line(file('pred'), 'lag').ok, false); eq(line(file('succ'), 'lag').ok, false);
  const st = S.solveScenario('calendar'), p = st.project; edit.addActivity(p, { id: 'W15', name: 'Forms stay on', dur: 3, cal: '7d' }); edit.link(p, 'W10', 'W15'); edit.link(p, 'W15', 'W20'); delete p.relationships.find((l) => l.pred === 'W10' && l.succ === 'W20').lagCal; assert.match(line(check(st), 'lag').text, /old link with its lag/);
});
const BUILD = [['frame', 4], ['rough', 7], ['inspect', 1], ['board', 8], ['tape', 6], ['ceiling', 2], ['floor', 3], ['head', 2]];
test('from a drawing: durations come from quantity, crews and production rate', () => {
  for (const [key, d] of BUILD) eq(B.daysFor(B.rowOf(key), 1), d, key); eq(B.daysFor(B.rowOf('board'), 2), 4); eq(B.daysFor(B.rowOf('tape'), 2), 3); eq(B.daysFor(B.rowOf('floor'), 2), 2);
  const st = start('from-drawing'); eq(st.project.activities.length, 0); eq(schedule(st.project).ok, true); eq(check(st).score, 0);
  // built by hand with names only, one crew on everything: 33 working days from 17 May over two holidays is Friday 2 July
  const p = st.project; BUILD.forEach(([key, d], i) => { edit.addActivity(p, { id: 'X' + i, name: B.rowOf(key).name, dur: d }); if (i) edit.link(p, 'X' + (i - 1), 'X' + i); }); eq(schedule(p).finish, B.LEVEL5.oneCrew); st.answers = { one: '2027-07-02', where: 'long' };
  let a = check(st); eq(a.done, false); eq(line(a, 'due').ok, false); assert.match(line(a, 'due').text, /4 working days/); for (const m of a.messages) if (m.key !== 'due') eq(m.ok, true, m.key + ' ' + m.text);
  Object.assign(activityOf(p, 'X3'), { dur: 4, crews: 2 }); a = check(st); eq(schedule(p).finish, B.LEVEL5.due); eq(a.done, true); eq(a.score, 100);
});
test('from a drawing: shortcuts to the date are caught', () => {
  const t = (fn) => { const st = S.solveScenario('from-drawing'); fn(st.project); return check(st); }, bad = (a, key) => { eq(a.done, false, key); eq(line(a, key).ok, false, key); };
  let a = t((p) => { delete activityOf(p, 'A1030').crews; }); bad(a, 'work-board'); assert.match(line(a, 'work-board').text, /4 days is too short/); a = t((p) => Object.assign(activityOf(p, 'A1010'), { dur: 4, crews: 2 })); bad(a, 'work-rough'); bad(t((p) => { activityOf(p, 'A1060').dur = 2; }), 'work-floor'); bad(t((p) => { activityOf(p, 'A1040').dur = 9; }), 'work-tape');
  bad(t((p) => edit.remove(p, 'A1020', { dissolve: true })), 'hold'); bad(t((p) => { edit.link(p, 'A1010', 'A1030'); edit.unlink(p, 'A1020', 'A1030'); }), 'hold'); bad(t((p) => edit.link(p, 'A1040', 'A1050', 'FS', -2)), 'plain'); bad(t((p) => edit.constrain(p, 'A1000', 'SNET', '2027-05-17')), 'pins'); bad(t((p) => edit.unlink(p, 'A1060', 'A1070')), 'ends');
  a = t((p) => { edit.unlink(p, 'A1050', 'A1060'); edit.unlink(p, 'A1040', 'A1050'); edit.link(p, 'A1040', 'A1060'); edit.link(p, 'A1060', 'A1050'); edit.unlink(p, 'A1060', 'A1070'); edit.link(p, 'A1050', 'A1070'); }); assert.match(line(a, 'order-ceiling').text, /puts the floor before the ceilings/);
  a = t((p) => Object.assign(activityOf(p, 'A1040'), { dur: 3, crews: 2 })); eq(a.done, true); assert.ok(a.score < 100 && a.score >= 90, String(a.score)); a = t((p) => edit.addActivity(p, { id: 'A2000', name: 'Move the site office', dur: 3 })); eq(line(a, 'extra').ok, false);
});
test('calendar: a cure activity instead of the lag is accepted, putting everything on seven days is not', () => {
  const st = S.solveScenario('calendar'), p = st.project; edit.unlink(p, 'W10', 'W20'); edit.addActivity(p, { id: 'W15', name: 'Forms stay on', dur: 3, cal: '7d', codes: {}, res: [] }); edit.link(p, 'W10', 'W15'); edit.link(p, 'W15', 'W20'); eq(check(st).done, true); const s2 = S.solveScenario('calendar'); s2.project.activities.forEach((a) => (a.cal = '7d')); eq(check(s2).done, false);
});
test('constraints: removing the pins without adding logic does not pass', () => {
  const st = start('constraint-abuse'); for (const id of ['M40', 'M50', 'M60', 'M80']) edit.constrain(st.project, id, null); eq(check(st).done, false); const s2 = S.solveScenario('constraint-abuse'); edit.constrain(s2.project, 'M30', null); eq(line(check(s2), 'slot').ok, false);
});
test('update: ninety percent, future finish and override are caught', () => {
  let st = S.solveScenario('update'); activityOf(st.project, 'U30').remaining = 1; eq(line(check(st), 'fact-U30').ok, false); st = S.solveScenario('update'); Object.assign(activityOf(st.project, 'U65'), { actualFinish: '2026-10-07' }); let a = check(st); eq(line(a, 'fact-U65').ok, false); eq(line(a, 'future').ok, false);
  st = S.solveScenario('update'); st.project.options.progress = 'override'; a = check(st); eq(a.done, false); eq(a.metrics.finish, '2026-10-27');
});
test('recovery: shortcuts, crowding and wasted money', () => {
  const run = (...ids) => { const st = start('recover-10'); st.measures = ids; st.answers.worth = 'yes'; return check(st); };
  let a = run('skip-flood', 'cut-ist', 'rolling-list'); eq(a.done, false); eq(line(a, 'scope').ok, false); a = run('two-floors'); eq(line(a, 'days').ok, true); eq(line(a, 'crews').ok, false); a = run('roof-zones', 'l6-stack'); eq(line(a, 'crowd').ok, false); a = run('l5-ot', 'l1-ot'); eq(a.metrics.recovered, 0); eq(line(a, 'idle').ok, false);
  a = run('roof-crew', 'roof-mats', 'roof-zones'); eq(a.metrics.enclosedRecovered, 12); eq(a.metrics.recovered, 8); a = run('l6-sat', 'rolling-list'); eq(line(a, 'early').ok, false); const st = S.solveScenario('recover-10'); activityOf(st.project, 'CX-110').dur = 2; eq(line(check(st), 'hand').ok, false); assert.deepEqual(S.measureEffect(start('recover-10'), 'gear-shift'), { alone: 0, extra: 0 });
});
test('trade stacking can be solved by hand, one corner a week', () => {
  const st = start('trade-stack'), p = st.project; ['NW', 'NE', 'SE', 'SW'].forEach((k, i, all) => { if (i) for (const x of ['-P', '-T']) edit.link(p, all[i - 1] + x, k + x); edit.link(p, k + '-P', k + '-E'); edit.link(p, k + '-P', k + '-G'); }); const a = check(st); eq(a.done, true, a.messages.filter((m) => m.ok === false).map((m) => m.text).join(' | ')); p.activities.find((x) => x.id === 'NW-E').res[0].units = 2; eq(line(check(st), 'same').ok, false);
});
test('time impact: an inflated fragnet is rejected and the change earns only its own days', () => {
  const ok = S.solveScenario('tia-co41'), a = check(ok); eq(a.metrics.delay, 6); assert.ok(!a.metrics.onPath.includes('CO41-75')); const big = S.solveScenario('tia-co41'); big.fragnet.relationships.push({ pred: 'CO41-90', succ: 'L2-70', type: 'FS', lag: 0 }); eq(line(check(big), 'test').ok, false); ok.answers.kind = 'all'; eq(check(ok).done, false);
});
test('switchgear: the need date is the last date that holds, and skipping the test fails', () => {
  const need = S.switchgearNeedDate(), arrive = (n) => { const p = H.buildHospital(), a = activityOf(p, 'PC-130'); a.dur += n; if (a.remaining !== undefined) a.remaining += n; const r = schedule(p); return [r.acts['PC-130'].finish, r.finish]; }, slack = C.calendarDays(schedule(H.buildHospital()).acts['PC-130'].finish, need);
  eq(arrive(slack)[0], need); eq(arrive(slack)[1], H.PROJECT.forecastFinish); assert.ok(arrive(slack + 1)[1] > H.PROJECT.forecastFinish, String(arrive(slack + 1)));
  const st = start('switchgear-late'); st.measures = ['skip-test']; eq(line(check(st), 'scope').ok, false); st.measures = ['temp-power']; eq(line(check(st), 'budget').ok, false); st.measures = ['crash-l4']; eq(line(check(st), 'idle').ok, false);
});
