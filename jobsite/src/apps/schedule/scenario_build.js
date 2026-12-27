// Lesson 11: from a drawing to a schedule. The file starts empty. The player turns a quantity table into activities, works out each duration, adds the inspection the table leaves out,
// links the work in build order and then buys back the days that are missing. Pure data and logic, like scenarios.js, which hands in its grading helpers.
import { schedule, edit, workdaysBetween, formatDate, cloneProject } from './cpm.js';
import { CALENDARS, COMPANIES } from './hospital.js';

export const LEVEL5 = { start: '2027-05-17', due: '2027-06-25', oneCrew: '2027-07-02' };
/** An empty project: calendars and settings, no work. Also used for "New empty project" in the file list. */
export function emptyProject(name, start, more = {}) {
  return { id: 'EMPTY', name, start, dataDate: start, defaultCal: '5d', calendars: cloneProject(CALENDARS), resources: [], wbs: [{ id: 'P', name, parent: null }], options: { progress: 'retained', critical: { mode: 'tf', threshold: 0 } }, activities: [], relationships: [], ...more };
}

// The table is sorted the way an estimator sorts it, by trade and not by build order. rate is what one crew gets done in a day. max is how many crews the company can send to these four rooms. men is the size of one crew.
export const SCOPE = [
  { key: 'board', noun: 'the board', name: 'Hang board, both sides', qty: 432, unit: 'm² of board', per: 'm²', rate: 54, max: 2, men: 2, trade: 'drywall', phase: 'board', words: /\bboard|gypsum|drywall/i },
  { key: 'tape', noun: 'the taping', name: 'Tape, sand and prime', qty: 432, unit: 'm² of board', per: 'm²', rate: 72, max: 2, men: 3, trade: 'drywall', phase: 'board', words: /\btap(e|ing)\b|\bsand|prime/i },
  { key: 'ceiling', noun: 'the ceilings', name: 'Ceiling grid, tile and diffusers', qty: 104, unit: 'm² of ceiling', per: 'm²', rate: 52, max: 1, men: 3, trade: 'ceilings', phase: 'finishes', words: /ceiling|\bgrid\b/i },
  { key: 'rough', noun: 'the pipes and wires', name: 'Pipe, medical gas and wire in the walls', qty: 56, unit: 'boxes and outlets', per: 'boxes', rate: 8, max: 1, men: 4, trade: 'electrical', phase: 'inwall-rough', words: /rough|\bpipe|medical gas|\bwir(e|ing)\b|conduit/i },
  { key: 'floor', noun: 'the floor', name: 'Flooring and base', qty: 104, unit: 'm² of floor', per: 'm²', rate: 48, max: 1, men: 2, trade: 'flooring', phase: 'finishes', words: /floor/i },
  { key: 'frame', noun: 'the framing', name: 'Frame the walls and set the door frames', qty: 72, unit: 'm of wall', per: 'm', rate: 18, max: 1, men: 2, trade: 'steel-studs', phase: 'framing', words: /fram(e|ing)|\bstuds?\b/i },
  { key: 'head', noun: 'the headwalls', name: 'Headwalls, lights and devices', qty: 4, unit: 'rooms', per: 'rooms', rate: 2, max: 1, men: 3, trade: 'electrical', phase: 'equipment', words: /headwall|device|\blights?\b/i },
];
/** Not in the table on purpose: the player has to notice it. */
export const HOLD = { key: 'inspect', name: 'In-wall inspection and gas pressure test', trade: 'consultant', phase: 'inspection', men: 1, max: 1, words: /inspect|pressure test|hold point/i };
const ORDER = [['frame', 'rough', 'Pipe and wire go through studs, so the studs come first.'], ['board', 'tape', 'Tape needs board to stick to.'], ['tape', 'ceiling', 'Sanding dust gets into everything. Ceiling grid goes up after it.'], ['ceiling', 'floor', 'Ladders and lifts scratch a new floor, so finish overhead first.'], ['floor', 'head', 'Headwalls stand on the finished floor.']];

export const rowOf = (key) => SCOPE.find((s) => s.key === key) || (key === HOLD.key ? HOLD : null);
export const crewsOf = (a) => Math.max(1, a?.crews || 1);
/** Whole days for one line of the table: quantity / (crews x production rate), rounded up. */
export const daysFor = (row, crews = 1) => (row.qty ? Math.ceil(row.qty / (row.rate * crews) - 1e-9) : 1);
/** Which activity does which line. The code set in the form counts first, then the words in the name. One activity per line. */
export function matchScope(p) {
  const out = {}, used = new Set(), all = [HOLD, ...SCOPE]; for (const row of all) { const a = p.activities.find((x) => x.codes?.scope === row.key); if (a) { out[row.key] = a; used.add(a.id); } }
  for (const row of all) if (!out[row.key]) { const a = p.activities.find((x) => !used.has(x.id) && !x.codes?.scope && x.type === 'task' && row.words.test(x.name)); if (a) { out[row.key] = a; used.add(a.id); } }
  return { at: out, spare: p.activities.filter((a) => a.type === 'task' && !used.has(a.id)) };
}

export function buildLesson({ Grade, answer, reaches, looped, state }) {
  const day = (n) => `${n} ${n === 1 ? 'day' : 'days'}`, crew = (n) => `${['no', 'one', 'two', 'three', 'four'][n] || n} ${n === 1 ? 'crew' : 'crews'}`, up = (t) => t[0].toUpperCase() + t.slice(1);
  return {
    id: 'from-drawing', order: 11, title: 'From a drawing to a schedule', level: 'core', minutes: 15, roles: ['scheduler', 'project-coordinator', 'field-coordinator', 'project-manager'], teaches: ['Turning scope into activities', 'Durations from a production rate', 'Hold points', 'Meeting a date with a second crew'],
    brief: 'The hoist is down and the opening behind it is closed. On Level 5 that leaves four patient rooms with nothing in them but a concrete floor. You have a quantity table and an empty schedule. Write the schedule: what gets done, how long each part takes, and what waits for what. The rooms are due on Friday 25 June 2027.',
    documents: [
      { title: 'Quantities, four rooms, Level 5 south', from: 'the estimate, checked against drawing A-507', lines: SCOPE.map((s) => `${s.name}: ${s.qty} ${s.unit}. One crew does ${s.rate} ${s.per} a day.`) },
      { title: 'What Ray says', from: 'Ray Delacroix', lines: ['No wall gets closed before the inspector has looked inside it and the gas lines have held their pressure. He needs one day for the four rooms. That is in nobody\'s quantity table.', 'Ceilings before floors. Headwalls stand on the finished floor.'] },
      { title: 'Who can send more people', lines: ['Plumbline can send a second crew for board and a second crew for taping.', 'Everybody else has one crew for these rooms, and that is all there is space for.'] },
    ],
    goals: ['Make one activity of every line in the quantity table', 'Work out each duration: quantity divided by crews times production rate, rounded up to whole days', 'Add the inspection that is not in the table', 'Link the work in the order it gets built', 'Finish by Friday 25 June 2027'],
    rules: ['Finish-to-start links, no lags', 'No typed-in dates', 'No more crews than the company can send'], hints: ['An example: 100 m of wall at 25 m a day is 4 days for one crew, and 2 days for two crews.', 'Part of a day counts as a whole day. If the sum says 2.2 days, plan 3.', 'Ask of each activity: what has to be there before this can start? On a bare concrete floor only one thing can start.', 'If you are a few days late, look for the longest activity whose company can send a second crew.'],
    tools: ['link', 'add', 'remove', 'duration', 'calendar'], scope: SCOPE,
    questions: [{ id: 'one', text: 'With one crew on everything, on what date are the rooms finished?', type: 'date' }, { id: 'where', text: 'Where does a second crew help the most?', type: 'choice', options: [{ value: 'every', label: 'Everywhere. Twice the people, half the time' }, { value: 'long', label: 'On the longest activity of the chain, if its company has the people' }, { value: 'last', label: 'On the last activity, because it is closest to the finish' }] }],
    start: () => state('from-drawing', emptyProject('Level 5 south, four rooms', LEVEL5.start, { mustFinishBy: LEVEL5.due })),
    check(st) {
      const p = st.project, r = schedule(p), g = new Grade(); if (!r.ok) return looped(r); const { at, spare } = matchScope(p); let work = true;
      for (const s of SCOPE) {
        const a = at[s.key], n = crewsOf(a), need = daysFor(s, n), raw = s.qty / (s.rate * n), sum = `${s.qty} ${s.per} at ${s.rate} a day, ${crew(n)}: ${Number.isInteger(raw) ? day(raw) : `${raw.toFixed(1)} days, so ${need}`}`, ok = !!a && n <= s.max && a.dur >= need && a.dur <= need + 1; if (!ok) work = false;
        g.add('work-' + s.key, ok, 5, `${s.name}. ${sum}.`, !a ? `${s.name}: in the table, not in the schedule yet.` : n > s.max ? `${s.name}: you planned ${crew(n)}, and that company has ${s.max === 1 ? 'one' : s.max} for these rooms.` : a.dur < need ? `${s.name}. ${up(day(a.dur))} is too short. ${sum}.` : `${s.name}. ${up(day(a.dur))} is too long. ${sum}.`, a ? { id: a.id } : { wait: true });
      }
      const hold = at[HOLD.key], before = hold && at.rough && reaches(p, at.rough.id, hold.id), after = hold && at.board && reaches(p, hold.id, at.board.id), held = !!(hold && hold.dur >= 1 && before && after);
      g.add('hold', held, 12, 'The inspector sees the open walls before the board goes on.', !hold ? 'The table lists what gets built. It does not list who has to look at it before the walls are closed.' : !before ? 'The inspection has to wait until everything in the walls is in place.' : !after ? 'The board does not wait for the inspection yet. Close the wall too early and you open it again.' : 'The inspector needs a day.', hold ? { id: hold.id } : { wait: true }); let order = held;
      for (const [a, b, why] of ORDER) { const x = at[a], y = at[b], A = rowOf(a).noun, B = rowOf(b).noun, ok = !!(x && y && reaches(p, x.id, y.id)); if (!ok) order = false; g.add('order-' + a, ok, 3, `${up(A)} first, then ${B}. ${why}`, x && y && reaches(p, y.id, x.id) ? `Your logic puts ${B} before ${A}. ${why}` : `Nothing ties ${B} to ${A} yet.`, x && y ? { id: y.id } : { wait: true }); }
      const e = r.openEnds, some = p.activities.length > 1, tidy = some && e.noPred.length === 1 && e.noSucc.length === 1 && !e.startOpen.length && !e.finishOpen.length; g.add('ends', tidy, 8, 'One start, one end, nothing loose in between.', !some ? 'Nothing is linked yet.' : `${e.noPred.length} activities wait for nothing and ${e.noSucc.length} have nobody waiting for them. A chain has one of each.`, some ? {} : { wait: true });
      const whole = work && order, late = workdaysBetween(p, LEVEL5.due, r.finish); g.add('due', whole && r.finish <= LEVEL5.due, 14, `The rooms are finished on ${formatDate(r.finish)}. Due: ${formatDate(LEVEL5.due)}.`, whole ? `Finished on ${formatDate(r.finish)}, ${late} working ${late === 1 ? 'day' : 'days'} after the due date. Which activity gets much shorter with a second crew?` : 'The finish date means something once all the work is in and linked.', whole ? {} : { wait: true });
      if (p.activities.length) {
        g.add('plain', p.relationships.every((l) => (l.type || 'FS') === 'FS' && !l.lag), 8, 'Plain finish-to-start links.', 'Use finish-to-start links without a lag here. An overlap would need more than one room\'s worth of planning.'); g.add('pins', !p.activities.some((a) => a.constraint || a.constraint2 || a.levelStart || a.actualStart), 8, 'No typed-in dates: the logic sets every date.', 'Take the typed-in dates out. The logic has to give the date.');
        if (spare.length) g.add('extra', false, 3, '', `${spare.map((a) => a.id).join(', ')}: not in the table. If it is real work, say who does it. If not, take it out.`, { must: false }); const twice = SCOPE.filter((s) => crewsOf(at[s.key]) > 1).length; if (whole && twice > 1) g.add('lean', false, 3, '', `${twice} activities have a second crew. The date can be met with one. Every extra crew costs money and floor space.`, { must: false });
      }
      answer(g, st, 'one', LEVEL5.oneCrew, 8, 'Right: 33 working days from 17 May, with two holidays on the way, end on Friday 2 July.'); answer(g, st, 'where', 'long', 8, 'Right: a second crew on two days of work wins one day. On eight days of work it wins four.');
      g.metrics = { finish: p.activities.length ? r.finish : null, activities: p.activities.length, work, order, held, late: whole ? late : null }; return g.end();
    },
    solution: {
      notes: ['Eight activities: frame, rough in, inspect, board, tape, ceiling, floor, headwalls. Seven come from the table, one from knowing how walls get closed.', 'Duration is quantity divided by crews times production rate. Write the sum in the notebook of the activity. When somebody asks "why eight days?", you have the answer.', 'With one crew everywhere the rooms finish on 2 July. That is a week late on the calendar, and four working days. A second board crew turns eight days into four, and that is enough.', 'A production rate is an average, not a promise. After two days of framing, count the metres and correct the rest.'],
      apply(st) {
        const p = st.project, ids = ['frame', 'rough', HOLD.key, 'board', 'tape', 'ceiling', 'floor', 'head']; ids.forEach((key, i) => { const s = rowOf(key), n = key === 'board' ? 2 : 1; edit.addActivity(p, { id: 'A' + (1000 + i * 10), name: s.name, wbs: 'P', dur: daysFor(s, n), ...(n > 1 && { crews: n }), codes: { trade: s.trade, level: 'l5', phase: s.phase, scope: key, resp: COMPANIES[s.trade] || '' }, res: [{ id: s.trade, units: s.men * n }] }); if (i) edit.link(p, 'A' + (990 + i * 10), 'A' + (1000 + i * 10)); });
        st.answers = { one: LEVEL5.oneCrew, where: 'long' }; return st;
      },
    },
  };
}
