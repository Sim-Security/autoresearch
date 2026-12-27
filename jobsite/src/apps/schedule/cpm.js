// Critical path engine. Pure JS: no DOM, no three.js, no randomness, same input gives the same dates. Projects are plain JSON so they can be saved, cloned and diffed.
//
// PROJECT   { id, name, start:'2025-02-03', dataDate:'2026-10-06', mustFinishBy?:'2027-12-17', defaultCal:'5d', calendars:{id:def}, activities:[], relationships:[], resources?:[], wbs?:[], options?:{} }
// ACTIVITY  { id, name, wbs, dur, type:'task'|'start-ms'|'finish-ms'|'loe'|'wbs-summary', cal?, codes:{trade,level,phase,resp,area?}, res:[{id,units}], cost?,
//             constraint?:{type,date}, constraint2?, actualStart?, actualFinish?, remaining?, pct?, priority?, levelStart? }
// LINK      { pred, succ, type:'FS'|'SS'|'FF'|'SF', lag:0, lagCal?:'pred'|'succ'|'24h'|calendarId }
// CALENDAR  { name, days:[1,2,3,4,5] (0 = Sunday), holidays:[iso | {date,name}], extra:[iso] (worked days off), weather:{1:5} (lost days planned per month number) }
//
// TIME MODEL Dates are whole days. Inside the engine a date is an "instant": the midnight at the START of that day number. A task that works Monday to Friday has
// ES = Monday and EF = Saturday 00:00, shown as Friday. A start milestone shows the morning of its day, a finish milestone the evening. That is how P6-style tools behave.
// A finish milestone has no work in it, so it keeps the exact instant it is given: a seven day cure that ends on Sunday finishes the milestone on Sunday.

const MS_DAY = 86400000, FAR = 1 << 30;
const isoCache = new Map(), numCache = new Map();
/** ISO date to day number (days since 1970-01-01). */
export function dayNum(iso) {
  let n = numCache.get(iso); if (n !== undefined) return n;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); if (!m) throw new Error('Not an ISO date: ' + iso);
  n = Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / MS_DAY); numCache.set(iso, n); return n;
}
/** Day number to ISO date. */
export function isoDate(n) { let s = isoCache.get(n); if (s === undefined) { s = new Date(n * MS_DAY).toISOString().slice(0, 10); isoCache.set(n, s); } return s; }
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const dayOfWeek = (n) => ((n + 4) % 7 + 7) % 7;
/** '2026-10-06' -> '6 Oct 2026' ('short': '6 Oct', 'dow': 'Tue 6 Oct 2026', 'p6': '06-Oct-26'). */
export function formatDate(iso, style) {
  if (!iso) return ''; const [y, m, d] = iso.split('-').map(Number), mon = MONTHS[m - 1];
  if (style === 'short') return `${d} ${mon}`; if (style === 'p6') return `${String(d).padStart(2, '0')}-${mon}-${String(y).slice(2)}`;
  return (style === 'dow' ? DOW[dayOfWeek(dayNum(iso))] + ' ' : '') + `${d} ${mon} ${y}`;
}
export const addDays = (iso, n) => isoDate(dayNum(iso) + n);
export const calendarDays = (a, b) => dayNum(b) - dayNum(a);

// ---------------------------------------------------------------- calendars
// Two prefix tables make every calendar question O(1): count[d] = working days before d, day[i] = the i-th working day.
// Counts are measured from ORIGIN, so growing the tables never changes a number that was already handed out.
const ORIGIN = 19358; // 2023-01-01
class WorkCalendar {
  constructor(id, def) {
    this.id = id; this.name = def.name || id; this.week = new Set(def.days || [1, 2, 3, 4, 5]);
    this.off = new Set((def.holidays || []).map((h) => dayNum(h.date || h))); this.on = new Set((def.extra || []).map(dayNum)); this.weather = def.weather || null;
    if (!this.week.size) throw new Error('Calendar ' + id + ' has no working days'); this.build(ORIGIN, ORIGIN + 3300);
  }
  build(lo, hi) {
    this.lo = lo; this.hi = hi; const n = hi - lo, work = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const d = lo + i; work[i] = this.on.has(d) || (this.week.has(dayOfWeek(d)) && !this.off.has(d)) ? 1 : 0; }
    if (this.weather) for (let i = 0; i < n;) { // spread each month's planned weather days evenly over its working days, so the same input always gives the same calendar
      const month = +isoDate(lo + i).slice(5, 7), days = []; let j = i; while (j < n && +isoDate(lo + j).slice(5, 7) === month) { if (work[j]) days.push(j); j++; }
      const lost = Math.min(this.weather[month] || 0, days.length); for (let k = 0; k < lost; k++) work[days[Math.floor((k + .5) * days.length / lost)]] = 0; i = j;
    }
    this.count = new Int32Array(n + 1); const day = []; for (let i = 0; i < n; i++) { this.count[i + 1] = this.count[i] + work[i]; if (work[i]) day.push(lo + i); } this.day = Int32Array.from(day); this.zero = this.count[ORIGIN - lo];
  }
  need(t) { if (t - 60 < this.lo || t + 60 > this.hi) this.build(Math.min(this.lo, t - 800), Math.max(this.hi, t + 1600)); }
  at(i) { while (i + this.zero >= this.day.length) this.build(this.lo, this.hi + 2400); while (i + this.zero < 0) this.build(this.lo - 2400, this.hi); return this.day[i + this.zero]; }
  c(t) { this.need(t); return this.count[t - this.lo] - this.zero; }
  isWork(d) { return this.c(d + 1) > this.c(d); }
  next(t) { return this.at(this.c(t)); }                                    // first working day on or after t
  startBy(t) { return this.at(this.c(t + 1) - 1); }                         // last working day on or before t
  endBy(t) { return this.at(this.c(t) - 1) + 1; }                           // latest end-of-working-day at or before t
  endFrom(t) { return this.next(t - 1) + 1; }                               // earliest end-of-working-day at or after t
  add(start, n) { return this.at(this.c(start) + n - 1) + 1; }              // finish instant of n working days begun on start
  sub(finish, n) { return this.at(this.c(finish) - n); }                    // start day of n working days that end at finish
  between(a, b) { return this.c(b) - this.c(a); }                           // working days from instant a to instant b (signed)
  shift(t, lag) { return lag === 0 ? t : lag > 0 ? this.at(this.c(t) + lag - 1) + 1 : this.at(this.c(t) + lag); }
  unshift(t, lag) { return lag === 0 ? t : lag > 0 ? this.at(this.c(t) - lag) : this.at(this.c(t + 1) - 1 - lag); } // latest x with shift(x, lag) <= t
}
const ALL_DAYS = { name: 'Calendar days', days: [0, 1, 2, 3, 4, 5, 6] };
const calCache = new Map();
/** Compiled calendar for a definition (cached by content). */
export function compileCalendar(id, def = ALL_DAYS) { const key = id + JSON.stringify(def); let c = calCache.get(key); if (!c) { if (calCache.size > 60) calCache.clear(); c = new WorkCalendar(id, def); calCache.set(key, c); } return c; }
export function calendarOf(project, id) { const cid = project.calendars?.[id] ? id : project.defaultCal || Object.keys(project.calendars || {})[0]; return compileCalendar(cid || '24h', project.calendars?.[cid]); }
/** Date that is n working days after iso (n = 0 snaps forward to a working day). */
export function addWorkdays(project, iso, n, cal) { const c = calendarOf(project, cal); const s = n >= 0 ? c.next(dayNum(iso)) : c.startBy(dayNum(iso)); return isoDate(c.at(c.c(s) + n)); }
/** Signed working days between two dates: 17 Dec -> 20 Dec (Fri -> Mon) = 1. */
export const workdaysBetween = (project, a, b, cal) => calendarOf(project, cal).between(dayNum(a), dayNum(b));
export const isWorkday = (project, iso, cal) => calendarOf(project, cal).isWork(dayNum(iso));

// ---------------------------------------------------------------- network
export const LINK_TYPES = ['FS', 'SS', 'FF', 'SF'];
export const HARD_CONSTRAINTS = ['MSO', 'MFO', 'SO', 'FO', 'SNLT', 'FNLT'];  // change the float: mandatory dates overrule logic, the others cap the late dates
export const CONSTRAINTS = {
  SNET: { name: 'Start on or after', hard: false, note: 'Holds the early start. Fine for a real external date such as a delivery slot.' }, FNET: { name: 'Finish on or after', hard: false, note: 'Holds the early finish.' },
  SO: { name: 'Start on', hard: true, note: 'Not before this day, and late after it. Logic still counts: if the work before it slips, it slips too and shows negative float.' }, FO: { name: 'Finish on', hard: true, note: 'Not done before this day, and late after it. Logic still counts, so a slip shows as negative float.' },
  SNLT: { name: 'Start on or before', hard: true, note: 'Caps the late start, so it can create negative float.' }, FNLT: { name: 'Finish on or before', hard: true, note: 'Caps the late finish. Used for contract dates.' },
  MSO: { name: 'Mandatory start', hard: true, note: 'Overrules logic. The date stays where you put it even when the work before it is late, so the slip disappears.' }, MFO: { name: 'Mandatory finish', hard: true, note: 'Overrules logic. The finish stays where you put it even when the work before it is late.' },
  ALAP: { name: 'As late as possible', hard: false, note: 'Uses up the free float so the work lands just in time.' }, 'AS-LATE': { name: 'As late as possible', hard: false, note: 'Same as ALAP.' },
};
const KIND = { task: 0, 'start-ms': 1, 'finish-ms': 2, loe: 3, 'wbs-summary': 4 };
export const isMilestone = (a) => a.type === 'start-ms' || a.type === 'finish-ms';
export const linkKey = (l) => `${l.pred}>${l.succ}:${l.type || 'FS'}`;
export const activityOf = (project, id) => project.activities.find((a) => a.id === id);
export const linksInto = (project, id) => project.relationships.filter((l) => l.succ === id);
export const linksOutOf = (project, id) => project.relationships.filter((l) => l.pred === id);

function compile(project) {
  const acts = project.activities, n = acts.length, index = new Map(), issues = [], calById = new Map(), ddIso = project.dataDate || project.start;
  if (!ddIso) throw new Error('Project needs a start or a data date'); const cal = (id) => { let c = calById.get(id); if (!c) { c = calendarOf(project, id); calById.set(id, c); } return c; };
  const net = { n, index, issues, dd: dayNum(ddIso), def: cal(project.defaultCal), day: compileCalendar('24h'), kind: new Uint8Array(n), cals: new Array(n), done: new Uint8Array(n), prog: new Uint8Array(n), as: new Int32Array(n), af: new Int32Array(n), rem: new Int32Array(n), dur: new Int32Array(n), into: new Array(n), out: new Array(n), links: [] };
  for (let i = 0; i < n; i++) {
    const a = acts[i]; if (index.has(a.id)) issues.push({ level: 'error', code: 'duplicate', id: a.id, text: `Activity ID ${a.id} is used twice` }); index.set(a.id, i); net.into[i] = []; net.out[i] = [];
    const k = net.kind[i] = KIND[a.type || 'task'] ?? 0; if (a.cal && !project.calendars?.[a.cal]) issues.push({ level: 'warn', code: 'calendar', id: a.id, text: `${a.id} points at missing calendar "${a.cal}": project calendar used` }); net.cals[i] = cal(a.cal || project.defaultCal);
    let d = k ? (k >= 3 ? a.dur || 0 : 0) : a.dur ?? 0; if (!(d >= 0)) { issues.push({ level: 'error', code: 'duration', id: a.id, text: `${a.id} has an invalid duration` }); d = 0; } net.dur[i] = Math.ceil(d);
    const fin = a.actualFinish || (k === 1 && a.actualStart) || null;
    if (fin) { net.done[i] = 1; const f = dayNum(fin); net.af[i] = k === 1 ? f : f + 1; net.as[i] = k === 1 ? f : k === 2 ? f + 1 : dayNum(a.actualStart || fin); if (!a.actualStart && !k) issues.push({ level: 'warn', code: 'status', id: a.id, text: `${a.id} has an actual finish but no actual start` }); if (net.as[i] > net.af[i]) issues.push({ level: 'error', code: 'status', id: a.id, text: `${a.id} finishes before it starts` }); }
    else if (a.actualStart) { net.prog[i] = 1; net.as[i] = dayNum(a.actualStart); }
    if ((fin && dayNum(fin) >= net.dd) || (a.actualStart && dayNum(a.actualStart) >= net.dd)) issues.push({ level: 'error', code: 'future-actual', id: a.id, text: `${a.id} has an actual date on or after the data date` });
    net.rem[i] = net.done[i] ? 0 : Math.max(0, Math.ceil(a.remaining ?? (net.prog[i] && a.pct ? net.dur[i] * (1 - a.pct / 100) : net.dur[i]))); if (k === 1 || k === 2) net.rem[i] = 0;
  }
  project.relationships.forEach((l, li) => {
    const p = index.get(l.pred), s = index.get(l.succ), t = LINK_TYPES.indexOf(l.type || 'FS'); const r = { li, p, s, t, lag: Math.round(l.lag || 0), cal: null, am: false, skip: false, dead: false };
    if (p === undefined || s === undefined || t < 0) { issues.push({ level: 'error', code: 'link', id: l.succ, text: `Link ${linkKey(l)} points at an activity that does not exist` }); r.dead = true; } else {
      const lc = l.lagCal || project.options?.lagCal || 'pred'; r.cal = lc === 'pred' ? net.cals[p] : lc === 'succ' ? net.cals[s] : lc === '24h' ? net.day : cal(lc);
      r.am = t >= 2 && morning(r, net.kind[p], net.done[p], net.rem[p]);
      if (net.kind[p] >= 3 || net.kind[s] >= 3) r.skip = true; net.into[s].push(r); net.out[p].push(r); // level-of-effort links are followed for dates but never drive
    }
    net.links.push(r);
  });
  return net;
}
function order(net) {
  const { n, into, out } = net, deg = new Int32Array(n), q = []; for (let i = 0; i < n; i++) { for (const r of into[i]) if (!r.skip) deg[i]++; if (!deg[i]) q.push(i); }
  for (let h = 0; h < q.length; h++) for (const r of out[q[h]]) if (!r.skip && --deg[r.s] === 0) q.push(r.s);
  return { seq: q, left: q.length < n ? deg : null };
}
// Every loop is a strongly connected group. Name the shortest circle inside each one.
function loopsIn(net, deg, acts) {
  const inLoop = (i) => deg[i] > 0, num = new Map(), low = new Map(), st = [], on = new Set(), groups = []; let c = 0;
  for (let root = 0; root < net.n; root++) { // Tarjan, iterative so a very long chain cannot overflow the stack
    if (!inLoop(root) || num.has(root)) continue; const work = [[root, 0]];
    while (work.length) {
      const top = work[work.length - 1], v = top[0]; if (top[1] === 0) { num.set(v, c); low.set(v, c++); st.push(v); on.add(v); }
      const outs = net.out[v]; let deeper = false;
      while (top[1] < outs.length) { const r = outs[top[1]++]; if (r.skip || !inLoop(r.s)) continue; if (!num.has(r.s)) { work.push([r.s, 0]); deeper = true; break; } if (on.has(r.s)) low.set(v, Math.min(low.get(v), num.get(r.s))); }
      if (deeper) continue; work.pop(); if (work.length) { const u = work[work.length - 1][0]; low.set(u, Math.min(low.get(u), low.get(v))); }
      if (low.get(v) === num.get(v)) { const g = []; let w; do { w = st.pop(); on.delete(w); g.push(w); } while (w !== v); if (g.length > 1 || net.out[v].some((r) => r.s === v && !r.skip)) groups.push(new Set(g)); }
    }
  }
  return groups.map((g) => {
    let best = null; for (const s of g) { const from = new Map([[s, -1]]), q = [s]; let end = -1; for (let h = 0; h < q.length && end < 0; h++) for (const r of net.out[q[h]]) { if (r.skip || !g.has(r.s)) continue; if (r.s === s) { end = q[h]; break; } if (!from.has(r.s)) { from.set(r.s, q[h]); q.push(r.s); } } if (end < 0) continue; const path = []; for (let v = end; v !== -1; v = from.get(v)) path.unshift(v); if (!best || path.length < best.length) best = path; }
    const ids = best.map((i) => acts[i].id); return { ids, names: best.map((i) => acts[i].name), text: [...ids, ids[0]].join(' > ') };
  });
}
// The two ends of a link: which date of the predecessor counts, and whether it pushes the start or the finish of the successor.
const fromFinish = (t) => t === 0 || t === 2, toStart = (t) => t < 2;
// A link that holds a FINISH can be fed by a morning: "one day before Monday evening" and "the start of Monday" are both Monday 00:00. Work that has to be done by a morning is done the
// evening before, so those pushes are moved back to the end of the successor's last working day. Going backward, the same finish leaves room up to the next working morning.
const morning = (r, kindP, doneP, remP) => r.lag < 0 || (r.lag === 0 && kindP !== 2 && (r.t === 3 || kindP === 1 || (!doneP && remP === 0)));
const pushOf = (r, base, succCal) => { const t = r.cal.shift(base, r.lag); return r.am ? succCal.endBy(t) : t; };
const roomOf = (r, late, succCal) => r.cal.unshift(r.am ? succCal.next(late) : late, r.lag);

// Early dates of one activity from the dates of its predecessors. Shared by the forward pass and the leveler.
function early(net, i, a, o, ES, EF, SR, out) {
  const cal = net.cals[i], k = net.kind[i], started = net.prog[i], floor = net.dd; let s = floor, f = -FAR, why = 'data date';
  for (const r of net.into[i]) {
    if (r.skip) continue; r.off = false; const p = r.p; if (o.progress === 'override' && started && !net.done[p]) { r.off = true; continue; }
    const base = fromFinish(r.t) ? EF[p] : (net.prog[p] && o.ssLagFrom === 'early' ? SR[p] : ES[p]); r.push = pushOf(r, base, cal);
    if (toStart(r.t)) { if (r.push > s) { s = r.push; why = 'logic'; } } else if (r.push > f) f = r.push;
  }
  if (a.levelStart && !started) { const t = dayNum(a.levelStart); if (t > s) { s = t; why = 'leveling'; } }
  let must = null; for (const c of [a.constraint, a.constraint2]) { if (!c) continue; if ((c.type === 'SNET' || c.type === 'SO') && !started) { const t = dayNum(c.date) + (k === 2 ? 1 : 0); if (t > s) { s = t; why = 'constraint'; } } else if (c.type === 'FNET' || c.type === 'FO') { const t = dayNum(c.date) + (k === 1 ? 0 : 1); if (t > f) { f = t; why = 'constraint'; } } else if ((c.type === 'MSO' && !started) || c.type === 'MFO') must = c; }
  const rem = net.rem[i]; let S, E;
  if (k === 2) S = E = Math.max(s, f); // s is never before the data date
  else if (rem === 0) { S = cal.next(Math.max(s, f)); E = S; } else { S = cal.next(s); E = cal.add(S, rem); if (f > E) { E = cal.endFrom(f); S = cal.sub(E, rem); if (why !== 'constraint') why = 'logic'; } }
  out.broken = false; if (must) { const t = dayNum(must.date); let S2, E2; if (must.type === 'MSO') { S2 = k === 2 ? t + 1 : t; E2 = k === 2 || !rem ? S2 : cal.add(cal.next(S2), rem); } else { E2 = k === 1 ? t : t + 1; S2 = k || !rem ? E2 : cal.sub(cal.endBy(E2), rem); } out.broken = S > S2; S = S2; E = E2; why = 'constraint'; }
  out.S = S; out.E = E; out.why = why;
}

/**
 * Schedule a project (the F9 key). Returns { ok, loops, acts:{id:row}, list:[row], rels:[{driving, float, ignored, key}], finish, finishLate, ... }.
 * options: progress 'retained'|'override', critical {mode:'tf', threshold:0} | {mode:'longest'}, floatMode 'finish'|'start'|'min', ssLagFrom 'actual'|'early', openEndsCritical, lagCal.
 */
export function schedule(project, options = {}) {
  const t0 = globalThis.performance?.now?.() ?? 0, o = { progress: 'retained', critical: { mode: 'tf', threshold: 0 }, floatMode: 'finish', ssLagFrom: 'actual', openEndsCritical: false, ...project.options, ...options };
  const acts = project.activities, net = compile(project), { n, into, out, cals, kind, done, prog, rem, dd } = net, { seq, left } = order(net);
  const res = { ok: true, loops: [], issues: net.issues, options: o, dataDate: isoDate(dd), acts: Object.create(null), list: [], rels: [], order: [], calendar: net.def };
  if (left) { res.ok = false; res.loops = loopsIn(net, left, acts); res.ms = (globalThis.performance?.now?.() ?? 0) - t0; return res; }
  const ES = new Int32Array(n), EF = new Int32Array(n), LS = new Int32Array(n), LF = new Int32Array(n), SR = new Int32Array(n), why = new Array(n), broken = new Uint8Array(n), tmp = {};
  // forward pass
  let PF = dd; for (const i of seq) {
    if (kind[i] >= 3) continue; if (done[i]) { ES[i] = SR[i] = net.as[i]; EF[i] = net.af[i]; why[i] = 'actual'; if (EF[i] > PF) PF = EF[i]; continue; }
    early(net, i, acts[i], o, ES, EF, SR, tmp); SR[i] = tmp.S; ES[i] = prog[i] ? net.as[i] : tmp.S; EF[i] = tmp.E; why[i] = tmp.why; broken[i] = tmp.broken ? 1 : 0; if (EF[i] > PF) PF = EF[i];
    for (const r of into[i]) if (!r.skip) { r.drives = !r.off && !done[r.p] && r.push >= dd && (kind[i] === 2 ? r.push === EF[i] : toStart(r.t) || rem[i] === 0 ? cals[i].next(r.push) === SR[i] : cals[i].endFrom(r.push) === EF[i]) && why[i] !== 'constraint'; }
  }
  // backward pass
  const MF = project.mustFinishBy ? dayNum(project.mustFinishBy) + 1 : PF;
  for (let q = seq.length - 1; q >= 0; q--) {
    const i = seq[q]; if (kind[i] >= 3) continue; if (done[i]) { LS[i] = ES[i]; LF[i] = EF[i]; continue; }
    const cal = cals[i]; let f = MF, s = FAR, tied = false;
    for (const r of out[i]) { if (r.skip || r.off || done[r.s]) continue; tied = true; const j = r.s, t = roomOf(r, toStart(r.t) ? LS[j] : LF[j], cals[j]); if (fromFinish(r.t)) { if (t < f) f = t; } else if (!prog[i] && t < s) s = t; }
    if (!tied && o.openEndsCritical) f = EF[i];
    let pin = null; for (const c of [acts[i].constraint, acts[i].constraint2]) { if (!c) continue; const t = c.date ? dayNum(c.date) : 0; if (c.type === 'FNLT' || c.type === 'FO') f = Math.min(f, kind[i] === 1 ? t : t + 1); else if ((c.type === 'SNLT' || c.type === 'SO') && !prog[i]) s = Math.min(s, kind[i] === 2 ? t + 1 : t); else if ((c.type === 'MSO' && !prog[i]) || c.type === 'MFO') pin = c; }
    if (pin) { LS[i] = SR[i]; LF[i] = EF[i]; continue; }
    if (kind[i] === 2) LF[i] = LS[i] = Math.min(f, s); else if (rem[i] === 0) { LF[i] = LS[i] = cal.startBy(Math.min(f, s)); } else { LF[i] = cal.endBy(f); LS[i] = cal.sub(LF[i], rem[i]); if (s < LS[i]) { LS[i] = cal.startBy(s); LF[i] = cal.add(LS[i], rem[i]); } }
  }
  // free float per link and per activity, last to first so "as late as possible" work can slide against dates that are already final
  // am: no work in it and it sits on a morning. held: something waits for its finish. Nothing may slide past the finish of the project.
  const FF = new Int32Array(n);
  for (let q = seq.length - 1; q >= 0; q--) {
    const i = seq[q]; if (kind[i] >= 3 || done[i]) continue; const cal = cals[i], cE = cal.c(EF[i]), cS = cal.c(SR[i]); const am = kind[i] === 1 || (!kind[i] && !rem[i]); let ff = FAR, held = false;
    for (const r of out[i]) { if (r.skip) continue; if (r.off || done[r.s]) { r.float = null; continue; } if (fromFinish(r.t)) held = true; const j = r.s, x = roomOf(r, toStart(r.t) ? SR[j] : EF[j], cals[j]); r.float = kind[i] === 2 || (fromFinish(r.t) && !am) ? cal.c(x) - cE : prog[i] && !fromFinish(r.t) ? null : cal.c(x + 1) - 1 - cS; if (r.float !== null && r.float < ff) ff = r.float; }
    const end = held ? PF : Math.min(PF, MF); ff = Math.min(ff, am ? cal.c(end + 1) - 1 - cS : cal.c(end) - cE); FF[i] = Math.max(0, ff); const ct = acts[i].constraint?.type;
    if ((ct === 'ALAP' || ct === 'AS-LATE') && !prog[i] && FF[i] > 0) { const by = FF[i]; if (rem[i]) { EF[i] = cal.at(cE + by - 1) + 1; SR[i] = ES[i] = cal.sub(EF[i], rem[i]); } else if (kind[i] === 2) SR[i] = ES[i] = EF[i] = cal.at(cE + by - 1) + 1; else SR[i] = ES[i] = EF[i] = cal.at(cS + by); FF[i] = 0; why[i] = 'constraint'; for (const r of out[i]) if (r.float != null) r.float -= by; }
  }
  // level of effort: spans whatever it is tied to, never drives, never critical
  for (let i = 0; i < n; i++) {
    if (kind[i] !== 3) continue; let s = FAR, f = -FAR, ls = FAR, lf = -FAR; const S = (v, l) => { if (v < s) s = v; if (l < ls) ls = l; }, F = (v, l) => { if (v > f) f = v; if (l > lf) lf = l; };
    for (const r of into[i]) { const p = r.p; if (kind[p] >= 3) continue; if (r.t === 0) S(cals[i].next(EF[p]), cals[i].next(LF[p])); else if (r.t === 1) S(ES[p], done[p] || prog[p] ? ES[p] : LS[p]); else if (r.t === 2) F(EF[p], LF[p]); else F(ES[p], LS[p]); }
    for (const r of out[i]) { const j = r.s; if (kind[j] >= 3) continue; if (r.t === 0) F(ES[j], LS[j]); else if (r.t === 1) S(ES[j], LS[j]); else if (r.t === 2) F(EF[j], LF[j]); else S(EF[j], LF[j]); }
    if (net.as[i]) s = ls = net.as[i]; if (s === FAR) s = ls = cals[i].next(dd); if (done[i]) f = lf = net.af[i]; if (f <= s) f = lf = cals[i].add(cals[i].next(s), Math.max(1, net.dur[i])); ES[i] = s; EF[i] = f; LS[i] = ls; LF[i] = lf; SR[i] = Math.max(s, dd); rem[i] = done[i] ? 0 : Math.max(0, cals[i].between(SR[i], f)); why[i] = 'span';
  }
  // rows. A finish milestone can wait until the next working morning, which reads better as the last working evening before it
  for (let i = 0; i < n; i++) if (kind[i] === 2 && !done[i]) { const e = cals[i].endBy(LF[i]); LF[i] = LS[i] = EF[i] <= LF[i] ? Math.max(e, EF[i]) : e; }
  const crit = o.critical || {}, thr = crit.threshold ?? 0; let started = 0, finished = 0, critical = 0;
  for (let i = 0; i < n; i++) {
    const a = acts[i], cal = cals[i], k = kind[i]; if (k === 4) { res.list.push(null); continue; } const zero = k === 1 || (k === 0 && EF[i] === SR[i] && !done[i]);
    let tf = null; if (!done[i]) { const ff = cal.c(LF[i]) - cal.c(EF[i]), sf = cal.c(LS[i]) - cal.c(SR[i]); tf = o.floatMode === 'start' ? sf : o.floatMode === 'min' ? Math.min(sf, ff) : ff; }
    const status = done[i] ? 'complete' : prog[i] ? 'active' : 'planned', last = (x) => isoDate(zero ? x : k === 2 && x <= dd && !done[i] ? dd : x - 1); if (done[i]) finished++; else if (prog[i]) started++;
    const row = { id: a.id, i, kind: a.type || 'task', status, es: ES[i], ef: EF[i], ls: LS[i], lf: LF[i], resume: SR[i], start: isoDate(k === 2 ? EF[i] - 1 < dd && !done[i] ? dd : EF[i] - 1 : ES[i]), finish: last(EF[i]), lateStart: isoDate(k === 2 ? LF[i] - 1 : LS[i]), lateFinish: last(LF[i]), remaining: rem[i], duration: net.dur[i], pct: done[i] ? 100 : prog[i] ? Math.round(a.pct ?? (net.dur[i] ? 100 * Math.max(0, 1 - rem[i] / net.dur[i]) : 0)) : 0, tf, ff: done[i] || k === 3 ? null : FF[i], critical: false, longest: false, why: why[i], broken: !!broken[i], cal: cal.id };
    if (k < 3 && !done[i] && (crit.mode || 'tf') === 'tf' && tf <= thr) row.critical = true; res.list.push(row); res.acts[a.id] = row;
  }
  // longest path: from whatever finishes last, back through the links that actually drive
  const stack = []; for (const i of seq) if (kind[i] < 3 && !done[i] && EF[i] === PF) { res.list[i].longest = true; stack.push(i); }
  while (stack.length) for (const r of into[stack.pop()]) if (!r.skip && r.drives && !res.list[r.p].longest) { res.list[r.p].longest = true; stack.push(r.p); }
  if (crit.mode === 'longest') for (const r of res.list) if (r) r.critical = r.longest;
  // WBS summary bars roll up everything under the same WBS code
  for (let i = 0; i < n; i++) if (kind[i] === 4) { const w = acts[i].wbs, kids = res.list.filter((r, j) => r && kind[j] < 3 && (acts[j].wbs === w || acts[j].wbs?.startsWith(w + '.'))); const es = Math.min(...kids.map((r) => r.es)), ef = Math.max(...kids.map((r) => r.ef)), open = kids.filter((r) => r.tf !== null); res.list[i] = res.acts[acts[i].id] = { id: acts[i].id, i, kind: 'wbs-summary', status: kids.every((r) => r.status === 'complete') ? 'complete' : kids.some((r) => r.status !== 'planned') ? 'active' : 'planned', es, ef, start: kids.length ? isoDate(es) : res.dataDate, finish: kids.length ? isoDate(ef - 1) : res.dataDate, tf: open.length ? Math.min(...open.map((r) => r.tf)) : null, ff: null, critical: false, longest: false, duration: kids.length ? cals[i].between(es, ef) : 0, remaining: 0, pct: 0, why: 'span', cal: cals[i].id }; }
  for (const r of res.list) if (r.critical) critical++;
  res.rels = net.links.map((r) => { const l = project.relationships[r.li]; return { index: r.li, key: linkKey(l), pred: l.pred, succ: l.succ, type: l.type || 'FS', lag: r.lag, driving: !!r.drives, float: r.float ?? null, ignored: !!r.off, dead: r.dead }; });
  res.order = seq.map((i) => acts[i].id); const start = Math.min(...res.list.filter((r) => r.kind !== 'wbs-summary').map((r) => r.es));
  Object.assign(res, { start: n ? isoDate(start) : res.dataDate, finish: isoDate(PF - 1), finishN: PF, mustFinishBy: project.mustFinishBy || null, projectFloat: net.def.between(PF, MF), openEnds: openEnds(project, res), outOfSequence: outOfSequence(project), stats: { activities: n, links: project.relationships.length, complete: finished, active: started, planned: n - finished - started, critical } });
  if (globalThis.performance?.now) res.ms = performance.now() - t0; return res;
}

/** Name every loop without scheduling: [{ids, names, text:'A > B > A'}]. */
export function findLoops(project) { const net = compile(project), { left } = order(net); return left ? loopsIn(net, left, project.activities) : []; }
/** Would this new link close a circle? Returns the ids of the loop it would make, or null. */
export function wouldLoop(project, pred, succ) {
  if (pred === succ) return [pred]; const next = new Map(); for (const l of project.relationships) { if (!next.has(l.pred)) next.set(l.pred, []); next.get(l.pred).push(l.succ); }
  const from = new Map([[succ, null]]), q = [succ]; for (let h = 0; h < q.length; h++) { if (q[h] === pred) { const path = []; for (let v = pred; v !== null; v = from.get(v)) path.unshift(v); return [pred, ...path.slice(0, -1)]; } for (const s of next.get(q[h]) || []) if (!from.has(s)) { from.set(s, q[h]); q.push(s); } } return null;
}
/** Open ends. noPred / noSucc: nothing tied at all. startOpen: only its finish is held (FF/SF in). finishOpen: only its start drives anything (SS/SF out).
 *  The first start milestone and the last finish milestone are allowed to be open and are not listed. */
export function openEnds(project, result) {
  const ends = { noPred: [], noSucc: [], startOpen: [], finishOpen: [] }, into = new Map(), out = new Map(), add = (m, k, v) => (m.get(k) || m.set(k, new Set()).get(k)).add(v), real = project.activities.filter((a) => a.type !== 'loe' && a.type !== 'wbs-summary'), ids = new Set(real.map((a) => a.id));
  for (const l of project.relationships) if (ids.has(l.pred) && ids.has(l.succ)) { add(into, l.succ, l.type || 'FS'); add(out, l.pred, l.type || 'FS'); } // a tie to a level-of-effort bar is not real logic
  const row = (a) => result?.acts[a.id]; let first = null, last = null;
  for (const a of real) { if (!into.has(a.id) && a.type === 'start-ms' && (!first || (row(a)?.es ?? 0) < (row(first)?.es ?? 0))) first = a; if (!out.has(a.id) && a.type === 'finish-ms' && (!last || (row(a)?.ef ?? 0) > (row(last)?.ef ?? 0))) last = a; }
  for (const a of real) {
    const p = into.get(a.id), s = out.get(a.id); if (!p) { if (a !== first) ends.noPred.push(a.id); } else if (![...p].some((t) => t === 'FS' || t === 'SS') && !isMilestone(a)) ends.startOpen.push(a.id);
    if (!s) { if (a !== last) ends.noSucc.push(a.id); } else if (![...s].some((t) => t === 'FS' || t === 'FF') && !isMilestone(a)) ends.finishOpen.push(a.id);
  }
  return ends;
}
/** Work that started or finished before its logic allowed: [{pred, succ, type, text}]. */
export function outOfSequence(project) {
  const by = new Map(project.activities.map((a) => [a.id, a])), out = [], st = (a) => a.actualStart || (isMilestone(a) ? a.actualFinish : null), fi = (a) => a.actualFinish || (a.type === 'start-ms' ? a.actualStart : null);
  for (const l of project.relationships) {
    const p = by.get(l.pred), s = by.get(l.succ); if (!p || !s || p.type === 'loe' || s.type === 'loe' || p.type === 'wbs-summary' || s.type === 'wbs-summary') continue; const type = l.type || 'FS', t = LINK_TYPES.indexOf(type), have = toStart(t) ? st(s) : fi(s); if (!have) continue; const need = fromFinish(t) ? fi(p) : st(p);
    const verb = toStart(t) ? 'started' : 'finished', what = fromFinish(t) ? 'finished' : 'started'; let text = null;
    if (!need) text = `${s.id} ${verb} but ${p.id} has not ${what}`; else { const own = calendarOf(project, s.cal), lc = l.lagCal || project.options?.lagCal || 'pred', cal = lc === 'pred' ? calendarOf(project, p.cal) : lc === 'succ' ? own : lc === '24h' ? compileCalendar('24h') : calendarOf(project, lc), k = KIND[p.type || 'task'], r = { t, cal, lag: Math.round(l.lag || 0) }; r.am = t >= 2 && morning(r, k, true, 0); const base = dayNum(need) + (k === 2 || (fromFinish(t) && k !== 1) ? 1 : 0), when = dayNum(have) + (toStart(t) ? 0 : 1) + (s.type === 'finish-ms' && toStart(t) ? 1 : 0); if (pushOf(r, base, own) > when) text = `${s.id} ${verb} ${formatDate(have, 'short')}, before ${p.id} ${what} ${formatDate(need, 'short')}${l.lag ? ` plus ${l.lag} d lag` : ''}`; }
    if (text) out.push({ pred: p.id, succ: s.id, type, open: !need, text });
  }
  return out;
}
/** Follow driving links from an activity: 'back' answers "why is it this date?", 'forward' answers "who does it push?". Returns ids, nearest first. */
export function trace(result, id, dir = 'back') { const seen = new Set([id]), q = [id]; for (let h = 0; h < q.length; h++) for (const r of result.rels) if (r.driving) { const [a, b] = dir === 'back' ? [r.succ, r.pred] : [r.pred, r.succ]; if (a === q[h] && !seen.has(b)) { seen.add(b); q.push(b); } } return q.slice(1); }
/** The longest path as one ordered chain of ids (first tie wins). */
export function criticalChain(result) { const end = result.list.filter((r) => r.longest).sort((a, b) => b.ef - a.ef || (a.kind === 'finish-ms' ? -1 : 1))[0]; if (!end) return []; const chain = [end.id], into = new Map(); for (const r of result.rels) if (r.driving) (into.get(r.succ) || into.set(r.succ, []).get(r.succ)).push(r.pred); for (let v = end.id; into.has(v);) { const p = into.get(v).slice().sort((a, b) => (result.acts[a].tf ?? 0) - (result.acts[b].tf ?? 0) || result.acts[b].ef - result.acts[a].ef)[0]; chain.unshift(p); v = p; } return chain; }
/** Rank the most critical chains of work into one activity: [{no, float, ids}]. Float is how much later the chain could run before it touches path 1. */
export function floatPaths(result, { to, count = 5 } = {}) {
  const end = to || criticalChain(result).at(-1); if (!end) return []; const into = new Map(); for (const r of result.rels) if (r.float !== null && !r.ignored) (into.get(r.succ) || into.set(r.succ, []).get(r.succ)).push(r); const cum = new Map([[end, 0]]), paths = [];
  const walk = (id, f) => { const ids = [id]; cum.set(id, f); for (let v = id; ;) { const r = (into.get(v) || []).filter((x) => x.driving && !cum.has(x.pred)).sort((a, b) => a.float - b.float)[0]; if (!r) break; cum.set(r.pred, f); ids.unshift(r.pred); v = r.pred; } return ids; };
  paths.push({ no: 1, float: 0, ids: walk(end, 0) });
  while (paths.length < count) { let best = null; for (const [id, f] of cum) for (const r of into.get(id) || []) if (!cum.has(r.pred) && (!best || f + r.float < best.f)) best = { f: f + r.float, id: r.pred }; if (!best) break; paths.push({ no: paths.length + 1, float: best.f, ids: walk(best.id, best.f) }); } return paths;
}

// ---------------------------------------------------------------- schedule log
/** The report you get after pressing F9. Returns { sections:[{title, rows:[[label, value]], items:[text]}], text }. */
export function scheduleLog(project, result) {
  const r = result, o = r.options, s = [], names = (ids) => ids.map((id) => `${id}  ${activityOf(project, id)?.name || ''}`), yes = (v) => (v ? 'Yes' : 'No');
  s.push({ title: 'Scheduling settings', rows: [['Project', project.name], ['Data date', formatDate(r.dataDate, 'p6')], ['Must finish by', project.mustFinishBy ? formatDate(project.mustFinishBy, 'p6') : 'None'], ['Progressed activities use', o.progress === 'override' ? 'Progress override' : 'Retained logic'], ['Critical activities', o.critical?.mode === 'longest' ? 'Longest path' : `Total float <= ${o.critical?.threshold ?? 0} d`], ['Total float', { start: 'Start float', min: 'Smallest of start and finish float' }[o.floatMode] || 'Finish float'], ['Open ends critical', yes(o.openEndsCritical)], ['Default lag calendar', { pred: 'Predecessor', succ: 'Successor', '24h': '24-hour' }[o.lagCal || 'pred'] || o.lagCal]], items: [] });
  if (!r.ok) s.push({ title: 'Errors', rows: [['Loops', r.loops.length]], items: r.loops.map((l) => 'Loop: ' + l.text) }, { title: 'Result', rows: [['Schedule', 'Not calculated: break the loop and run it again']], items: [] });
  else {
    // The first activity has nothing before it and the last one nothing after it. P6-style logs count both, so they are counted here too and named, so nobody goes looking for a fault.
    const bare = (side, listed) => { const tied = new Set(project.relationships.filter((l) => r.acts[l.pred] && r.acts[l.succ] && ![l.pred, l.succ].some((id) => /^(loe|wbs-summary)$/.test(activityOf(project, id).type))).map((l) => l[side])), one = project.activities.find((a) => !/^(loe|wbs-summary)$/.test(a.type || 'task') && !tied.has(a.id) && !listed.includes(a.id)); return [listed.length + (one ? 1 : 0), one && { ok: !listed.length, note: `${listed.length ? 'One of them is' : 'This is'} the ${side === 'succ' ? 'first' : 'last'} one, ${one.id}. That is normal.` }]; };
    const e = r.openEnds, cons = project.activities.filter((a) => a.constraint), hard = project.activities.filter((a) => [a.constraint, a.constraint2].some((c) => c && HARD_CONSTRAINTS.includes(c.type))), neg = r.list.filter((x) => x.tf !== null && x.tf < 0 && x.kind !== 'loe' && x.kind !== 'wbs-summary');
    s.push({ title: 'Statistics', rows: [['Activities', r.stats.activities], ['Not started', r.stats.planned], ['In progress', r.stats.active], ['Completed', r.stats.complete], ['Relationships', r.stats.links], ['Constraints', cons.length], ['Critical activities', r.stats.critical]], items: [] });
    s.push({ title: 'Errors', rows: [['Loops', 0]], items: r.issues.filter((i) => i.level === 'error').map((i) => i.text) });
    s.push({ title: 'Warnings', rows: [['Activities without predecessors', ...bare('succ', e.noPred)], ['Activities without successors', ...bare('pred', e.noSucc)], ['Dangling starts and finishes', e.startOpen.length + e.finishOpen.length], ['Out-of-sequence links', r.outOfSequence.length], ['Hard constraints', hard.length], ['Constraints that break logic', r.list.filter((x) => x.broken).length], ['Activities with negative float', neg.length]], items: [...names(e.noPred).map((t) => 'No predecessor: ' + t), ...names(e.noSucc).map((t) => 'No successor: ' + t), ...names(e.startOpen).map((t) => 'Start not driven: ' + t), ...names(e.finishOpen).map((t) => 'Finish drives nothing: ' + t), ...r.outOfSequence.map((x) => 'Out of sequence: ' + x.text), ...hard.map((a) => { const c = [a.constraint, a.constraint2].find((x) => x && HARD_CONSTRAINTS.includes(x.type)); return `Hard constraint: ${a.id} ${CONSTRAINTS[c.type].name} ${formatDate(c.date, 'p6')}`; }), ...r.issues.filter((i) => i.level === 'warn').map((i) => i.text)] });
    s.push({ title: 'Result', rows: [['Earliest start', formatDate(r.start, 'p6')], ['Latest finish', formatDate(r.finish, 'p6')], ...(project.mustFinishBy ? [['Float to must finish by', `${r.projectFloat} d`]] : []), ['Lowest total float', neg.length ? Math.min(...neg.map((x) => x.tf)) + ' d' : '0 d or more']], items: [] });
  }
  const w = 34; return { sections: s, text: s.map((x) => [x.title, '-'.repeat(x.title.length), ...x.rows.map(([k, v, more]) => k.padEnd(w, '.') + ' ' + v + (more?.note ? '  ' + more.note : '')), ...x.items.map((i) => '  ' + i)].join('\n')).join('\n\n') };
}

// ---------------------------------------------------------------- resources and cost
const spanOf = (row, basis) => (basis === 'late' && row.status === 'planned' ? [row.ls, row.lf] : [row.es, row.ef]);
const mondayOf = (n) => n - (dayOfWeek(n) + 6) % 7;
function bucketer(unit) { return unit === 'month' ? (n) => dayNum(isoDate(n).slice(0, 8) + '01') : unit === 'week' ? mondayOf : (n) => n; }
/** Workers (or any resource unit) per day, rolled up. opts: bucket 'day'|'week'|'month', by 'res'|'trade'|'level'|'area'|'phase', basis 'early'|'late', from, to, filter(activity).
 *  Returns { buckets:[iso], series:{key:{peak, peakDate, limit, max:[], avg:[]}}, total:{...} }. max = busiest day in the bucket, avg = mean over days that have any work. */
export function histogram(project, result, opts = {}) {
  const { bucket = 'week', by = 'res', basis = 'early', filter } = opts, lo = opts.from ? dayNum(opts.from) : Math.min(...result.list.map((r) => r.es)), hi = opts.to ? dayNum(opts.to) + 1 : Math.max(...result.list.map((r) => (basis === 'late' ? Math.max(r.lf ?? r.ef, r.ef) : r.ef))), n = Math.max(1, hi - lo), days = {}, all = new Float64Array(n);
  for (const a of project.activities) { if (!a.res?.length || (filter && !filter(a))) continue; const row = result.acts[a.id], cal = calendarOf(project, a.cal), [s, f] = spanOf(row, basis); for (let d = Math.max(lo, s); d < Math.min(hi, f); d++) if (cal.isWork(d)) for (const u of a.res) { const key = by === 'res' ? u.id : a.codes?.[by] ?? 'none'; (days[key] ||= new Float64Array(n))[d - lo] += u.units; all[d - lo] += u.units; } }
  const key = bucketer(bucket), at = new Map(), buckets = [], slot = new Int32Array(n); for (let d = 0; d < n; d++) { const k = key(lo + d); if (!at.has(k)) { at.set(k, buckets.length); buckets.push(isoDate(k)); } slot[d] = at.get(k); }
  const busy = new Int32Array(buckets.length); for (let d = 0; d < n; d++) if (all[d]) busy[slot[d]]++;
  const roll = (v, limit) => { const max = new Array(buckets.length).fill(0), sum = new Array(buckets.length).fill(0); let peak = 0, pd = lo; for (let d = 0; d < n; d++) { const x = v[d]; sum[slot[d]] += x; if (x > max[slot[d]]) max[slot[d]] = x; if (x > peak) { peak = x; pd = lo + d; } } return { peak, peakDate: isoDate(pd), limit: limit ?? null, max, avg: sum.map((x, b) => (busy[b] ? +(x / busy[b]).toFixed(1) : 0)) }; };
  const lim = new Map((project.resources || []).map((r) => [r.id, r.limit])), series = {}; for (const k in days) series[k] = roll(days[k], by === 'res' ? lim.get(k) : opts.limits?.[k]); return { buckets, bucket, series, total: roll(all) };
}
/** Crowding by work area. limits: number or {area: max workers}. Returns { areas:{key:{limit, peak, peakDate, over:[{from, to, peak, acts, trades}]}}, over: total area-days above the limit }. */
export function stacking(project, result, { by = 'area', limits, from, to, filter } = {}) {
  const load = new Map(); for (const a of project.activities) { const key = a.codes?.[by]; if (!key || !a.res?.length || (filter && !filter(a))) continue; const row = result.acts[a.id], cal = calendarOf(project, a.cal), u = a.res.reduce((t, r) => t + r.units, 0), lo = from ? dayNum(from) : -FAR, hi = to ? dayNum(to) + 1 : FAR; const m = load.get(key) || load.set(key, new Map()).get(key); for (let d = Math.max(lo, row.es); d < Math.min(hi, row.ef); d++) if (cal.isWork(d)) { const c = m.get(d) || m.set(d, { u: 0, acts: [] }).get(d); c.u += u; c.acts.push(a); } }
  const areas = {}; let over = 0; for (const [key, m] of load) { const limit = typeof limits === 'number' ? limits : limits?.[key] ?? Infinity, runs = []; let peak = 0, pd = null, run = null; for (const d of [...m.keys()].sort((a, b) => a - b)) { const c = m.get(d); if (c.u > peak) { peak = c.u; pd = d; } if (c.u > limit) { over++; if (!run || project.calendars && calendarOf(project).between(run.t + 1, d) > 0) runs.push(run = { f: d, t: d, peak: 0, a: new Set(), tr: new Set() }); run.t = d; run.peak = Math.max(run.peak, c.u); c.acts.forEach((a) => { run.a.add(a.id); run.tr.add(a.codes.trade); }); } } areas[key] = { limit, peak, peakDate: pd === null ? null : isoDate(pd), over: runs.map((r) => ({ from: isoDate(r.f), to: isoDate(r.t), peak: r.peak, acts: [...r.a], trades: [...r.tr] })) }; }
  return { areas, over };
}
/** Budget spread evenly over each activity. Returns { buckets, early:[cum], late:[cum], baseline?:[cum], earned: value earned to the data date, total }. */
export function costCurve(project, result, { bucket = 'month', baseline } = {}) {
  const key = bucketer(bucket), sums = { early: new Map(), late: new Map(), baseline: new Map() }; let total = 0, earned = 0;
  const spread = (m, cal, s, f, cost) => { const n = cal.between(s, f); if (n <= 0) { const k = key(s); m.set(k, (m.get(k) || 0) + cost); return; } for (let d = s; d < f; d++) if (cal.isWork(d)) { const k = key(d); m.set(k, (m.get(k) || 0) + cost / n); } };
  for (const a of project.activities) { if (!a.cost) continue; const row = result.acts[a.id], cal = calendarOf(project, a.cal); total += a.cost; earned += a.cost * (a.type === 'loe' ? loePct(row, result) : row.pct / 100); spread(sums.early, cal, row.es, row.ef, a.cost); const [ls, lf] = spanOf(row, 'late'); spread(sums.late, cal, ls, lf, a.cost); const b = baseline?.acts[a.id]; if (b) spread(sums.baseline, cal, dayNum(b.start), dayNum(b.finish) + 1, b.cost ?? a.cost); }
  const ks = [...new Set([...sums.early.keys(), ...sums.late.keys(), ...sums.baseline.keys()])].sort((a, b) => a - b), cum = (m) => { let t = 0; return ks.map((k) => (t += m.get(k) || 0)); }; return { buckets: ks.map(isoDate), early: cum(sums.early), late: cum(sums.late), baseline: baseline ? cum(sums.baseline) : null, earned, total };
}
const loePct = (row, result) => { const dd = dayNum(result.dataDate); return row.ef <= row.es ? 0 : Math.max(0, Math.min(1, (dd - row.es) / (row.ef - row.es))); };

/**
 * Serial resource leveling. Work is placed one activity at a time, most urgent first (activity.priority 1 = first, then lowest float, then late start), on the first day
 * with room for the whole crew. opts: limits {resId:max} (default: project.resources[].limit), areaLimits number|{area:max}, by 'area', withinFloat (never slip past the late start), only(activity).
 * Returns { project (copy with levelStart dates), result, delays:{id: working days}, unresolved:[ids], finishBefore, finishAfter }.
 */
export function level(project, opts = {}) {
  const base = schedule(project, opts.options); if (!base.ok) return { ok: false, loops: base.loops }; const lim = opts.limits || Object.fromEntries((project.resources || []).filter((r) => r.limit).map((r) => [r.id, r.limit])), by = opts.by || 'area', areaLim = (k) => (typeof opts.areaLimits === 'number' ? opts.areaLimits : opts.areaLimits?.[k]);
  const p = cloneProject(project); for (const a of p.activities) delete a.levelStart; const net = compile(p), { seq } = order(net), rank = new Map(seq.map((v, i) => [v, i])), n = net.n, o = base.options, ES = new Int32Array(n), EF = new Int32Array(n), SR = new Int32Array(n), wait = new Int32Array(n), ready = [], used = new Map(), delays = {}, unresolved = [], tmp = {};
  const slots = (i) => { const a = p.activities[i], out = []; for (const u of a.res || []) if (lim[u.id] !== undefined) out.push(['r:' + u.id, u.units, lim[u.id]]); const k = a.codes?.[by], al = k && areaLim(k); if (al !== undefined && a.res?.length) out.push(['a:' + k, a.res.reduce((t, u) => t + u.units, 0), al]); return out; };
  const take = (i, s, f, sl) => { for (let d = s; d < f; d++) if (net.cals[i].isWork(d)) for (const [k, u] of sl) used.set(k + d, (used.get(k + d) || 0) + u); };
  const clash = (i, s, f, sl) => { for (let d = f - 1; d >= s; d--) if (net.cals[i].isWork(d)) for (const [k, u, m] of sl) if ((used.get(k + d) || 0) + u > m) return d; return -1; };
  for (let i = 0; i < n; i++) if (net.kind[i] < 3) { wait[i] = net.into[i].filter((r) => !r.skip).length; if (!wait[i]) ready.push(i); }
  const row = (i) => base.list[i], urgent = (a, b) => (net.done[b] - net.done[a]) || (net.prog[b] - net.prog[a]) || (p.activities[a].priority ?? 50) - (p.activities[b].priority ?? 50) || (row(a).tf ?? 0) - (row(b).tf ?? 0) || row(a).ls - row(b).ls || rank.get(a) - rank.get(b);
  while (ready.length) {
    ready.sort(urgent); const i = ready.shift(), a = p.activities[i], cal = net.cals[i];
    if (net.done[i]) { ES[i] = SR[i] = net.as[i]; EF[i] = net.af[i]; } else {
      early(net, i, a, o, ES, EF, SR, tmp); let S = tmp.S, E = tmp.E; const sl = net.rem[i] && (!opts.only || opts.only(a)) ? slots(i) : [], s0 = S;
      if (sl.length && !net.prog[i]) {
        const cap = opts.withinFloat ? Math.max(row(i).ls, S) : FAR; if (sl.some(([, u, m]) => u > m)) unresolved.push(a.id); else for (let guard = 0; guard < 3000; guard++) { const d = clash(i, S, E, sl); if (d < 0) break; const next = cal.next(d + 1); if (next > cap) { unresolved.push(a.id); S = s0; E = cal.add(S, net.rem[i]); break; } S = next; E = cal.add(S, net.rem[i]); }
        if (S > s0) { a.levelStart = isoDate(S); delays[a.id] = cal.between(s0, S); }
      }
      take(i, S, E, sl); SR[i] = S; ES[i] = net.prog[i] ? net.as[i] : S; EF[i] = E;
    }
    for (const r of net.out[i]) if (!r.skip && --wait[r.s] === 0) ready.push(r.s);
  }
  const result = schedule(p, opts.options); return { ok: true, project: p, result, delays, unresolved: [...new Set(unresolved)], finishBefore: base.finish, finishAfter: result.finish };
}
export function clearLeveling(project) { for (const a of project.activities) delete a.levelStart; return project; }

// ---------------------------------------------------------------- baselines
/** Freeze today's dates. Store the return value: it is plain JSON. */
export function makeBaseline(project, result, { id = 'BL1', name = 'Baseline 1' } = {}) { const acts = {}; for (const a of project.activities) { const r = result.acts[a.id]; if (r) acts[a.id] = { start: r.start, finish: r.finish, dur: a.dur || 0, cost: a.cost || 0, tf: r.tf }; } return { id, name, dataDate: result.dataDate, finish: result.finish, acts }; }
/** Slip against a baseline in working days. Positive = later than planned. Returns { finishSlip, acts:{id:{startSlip, finishSlip, durChange, isNew}}, removed:[ids] }. */
export function variance(project, result, baseline) {
  const acts = {}, seen = new Set(); for (const a of project.activities) { const r = result.acts[a.id], b = baseline.acts[a.id]; seen.add(a.id); if (!r) continue; if (!b) { acts[a.id] = { isNew: true, startSlip: null, finishSlip: null, durChange: null }; continue; } const c = calendarOf(project, a.cal); acts[a.id] = { isNew: false, startSlip: c.between(dayNum(b.start), dayNum(r.start)), finishSlip: c.between(dayNum(b.finish), dayNum(r.finish)), durChange: (a.dur || 0) - b.dur, baseStart: b.start, baseFinish: b.finish }; }
  return { finishSlip: workdaysBetween(project, baseline.finish, result.finish), acts, removed: Object.keys(baseline.acts).filter((id) => !seen.has(id)) };
}
/** Budgeted value view of progress: { bac, pv, ev, spi, sv }. Needs activity costs. */
export function earnedValue(project, result, baseline) { let bac = 0, pv = 0, ev = 0; const dd = dayNum(result.dataDate); for (const a of project.activities) { if (!a.cost) continue; bac += a.cost; const r = result.acts[a.id], b = baseline.acts[a.id]; ev += a.cost * (a.type === 'loe' ? loePct(r, result) : r.pct / 100); if (b) { const c = calendarOf(project, a.cal), s = dayNum(b.start), f = dayNum(b.finish) + 1, n = c.between(s, f); pv += (b.cost || a.cost) * (dd >= f ? 1 : dd <= s ? 0 : n ? c.between(s, dd) / n : 0); } } return { bac, pv, ev, spi: pv ? ev / pv : 1, sv: ev - pv }; }

// ---------------------------------------------------------------- schedule health
/** Limits commonly used for the 14-point schedule assessment. A project spec can set its own: pass overrides to healthCheck. */
export const HEALTH_LIMITS = { missingLogic: 5, leads: 0, lags: 5, fsShare: 90, hardConstraints: 5, highFloat: 5, highFloatDays: 44, negativeFloat: 0, longTasks: 5, longDays: 44, invalidDates: 0, noResources: 0, missedTasks: 5, cpli: .95, bei: .95, testDays: 600 };
/**
 * 14 checks on the unfinished work. Returns { score 0-100, passed, checks:[{no, id, name, value, unit, limit, pass, count, total, items:[{id|link, text}], why, fix}] }.
 * A failed check is a question to answer, not proof that the schedule is wrong.
 */
export function healthCheck(project, result, baseline, limits = {}) {
  const L = { ...HEALTH_LIMITS, ...limits }, checks = []; if (!result.ok) return { score: 0, passed: 0, checks, loops: result.loops };
  const by = new Map(project.activities.map((a) => [a.id, a])), row = (id) => result.acts[id], real = project.activities.filter((a) => a.type !== 'loe' && a.type !== 'wbs-summary'), openA = real.filter((a) => row(a.id).status !== 'complete'), tasks = openA.filter((a) => !isMilestone(a)), isOpen = new Set(openA.map((a) => a.id)), links = project.relationships.filter((l) => isOpen.has(l.succ) && by.get(l.pred)?.type !== 'loe' && by.get(l.pred)), dd = dayNum(result.dataDate), pct = (n, t) => (t ? +(100 * n / t).toFixed(1) : 0);
  const add = (id, name, items, total, limit, why, fix, over = {}) => { const value = over.value ?? pct(items.length, total); checks.push({ no: checks.length + 1, id, name, value, unit: over.unit ?? '%', limit: over.goal ?? (limit === 0 ? 'none' : `${limit}% or less`), pass: over.pass ?? value <= limit, count: items.length, total, items, why, fix }); };
  const hardText = (a) => { const c = [a.constraint, a.constraint2].find((x) => x && HARD_CONSTRAINTS.includes(x.type)); return CONSTRAINTS[c.type].name.toLowerCase() + ' ' + formatDate(c.date); }, floatOf = (a) => { const r = row(a.id); return r.tf < 0 ? r.tf : result.calendar.between(r.ef, r.lf); };
  const lk = (l) => ({ link: linkKey(l), id: l.succ, text: `${l.pred} to ${l.succ}, ${l.type || 'FS'}${l.lag ? (l.lag > 0 ? '+' : '') + l.lag : ''}` }), at = (a, text) => ({ id: a.id, text: `${a.id} ${a.name}${text ? ': ' + text : ''}` }), e = result.openEnds, miss = new Set([...e.noPred, ...e.noSucc]);
  add('logic', 'Missing logic', openA.filter((a) => miss.has(a.id)).map((a) => at(a, e.noPred.includes(a.id) ? (e.noSucc.includes(a.id) ? 'no predecessor or successor' : 'no predecessor') : 'no successor')), openA.length, L.missingLogic, 'An activity with a loose end cannot push the finish date when it slips, so the forecast is too optimistic.', 'Ask what must be done before it can start, and who is waiting for it.');
  add('leads', 'Leads (negative lag)', links.filter((l) => l.lag < 0).map(lk), links.length, L.leads, 'A lead says work starts before its predecessor is done but does not say what makes that possible.', 'Split the predecessor and link from the part that really releases the work.');
  add('lags', 'Lags', links.filter((l) => l.lag > 0).map(lk), links.length, L.lags, 'A lag is time with no name, no owner and no way to report progress.', 'Turn cure, delivery and review time into activities on the right calendar.');
  const notFS = links.filter((l) => (l.type || 'FS') !== 'FS'); add('types', 'Finish-to-start links', notFS.map(lk), links.length, 0, 'Finish-to-start is the easiest logic to check and to defend. Overlaps are real, but each one needs a reason.', 'Keep overlaps for truly continuous work and pair each start-to-start link with a finish-to-finish link.', { value: +(100 - pct(notFS.length, links.length)).toFixed(1), goal: `${L.fsShare}% or more`, pass: 100 - pct(notFS.length, links.length) >= L.fsShare });
  // both numbers are given when the activity counts on another calendar than the schedule: 158 working days is 227 calendar days for a factory
  const floatText = (a) => { const n = floatOf(a), own = row(a.id).tf, day = (x) => (x === 1 ? ' day' : ' days'); return `${n} working${day(n)} of float${own !== n ? `, ${own}${day(own)} on its own calendar` : ''}`; };
  add('hard', 'Hard constraints', openA.filter((a) => [a.constraint, a.constraint2].some((c) => c && HARD_CONSTRAINTS.includes(c.type))).map((a) => at(a, hardText(a))), openA.length, L.hardConstraints, 'Mandatory dates overrule the logic and hide the slip. “Start on”, “finish on” and “on or before” dates do not move the work: they pull the late dates in and show negative float when the logic is later. The check counts both kinds, because both change the float.', 'Replace it with the link that really controls the date. Keep one only for a date that comes from outside, such as the contract.');
  add('high-float', 'High total float', tasks.filter((a) => floatOf(a) > L.highFloatDays).map((a) => at(a, floatText(a))), tasks.length, L.highFloat, `More than ${L.highFloatDays} working days of float often means the real successor is missing.`, 'Look for the activity that will be waiting for this one.');
  const neg = openA.filter((a) => row(a.id).tf < 0); add('negative-float', 'Negative float', neg.map((a) => at(a, row(a.id).tf + ' d')), openA.length, L.negativeFloat, 'Negative float is the number of days the plan is already late against a fixed date.', 'Build a recovery plan or ask for time you are entitled to. Do not hide it by cutting durations.');
  add('long', 'Long activities', tasks.filter((a) => row(a.id).remaining > L.longDays && !/procure/.test(a.codes?.phase || '')).map((a) => at(a, row(a.id).remaining + ' d')), tasks.length, L.longTasks, 'You cannot tell whether a long activity is on time until it is too late to help.', 'Split it by area, floor or step until each piece can be measured in a few weeks.');
  const bad = real.filter((a) => (a.actualStart && dayNum(a.actualStart) >= dd) || (a.actualFinish && dayNum(a.actualFinish) >= dd) || (!a.actualFinish && !a.actualStart && row(a.id).es < dd && row(a.id).status === 'planned' && !isMilestone(a))); add('invalid', 'Invalid dates', bad.map((a) => at(a, 'actual date after the data date, or forecast before it')), real.length, L.invalidDates, 'Actual dates belong before the data date and forecasts after it.', 'Correct the status with the person who did the work.');
  add('resources', 'No crew or cost', tasks.filter((a) => a.dur > 0 && !a.res?.length && !a.cost).map((a) => at(a)), tasks.length, L.noResources, 'Without crews you cannot see that three trades need the same room, or that you are out of electricians.', 'Add the crew size the trade partner has agreed to.');
  const due = baseline ? real.filter((a) => baseline.acts[a.id] && dayNum(baseline.acts[a.id].finish) < dd) : [], missed = due.filter((a) => dayNum(row(a.id).finish) > dayNum(baseline.acts[a.id].finish)); add('missed', 'Finished later than baseline', missed.map((a) => at(a, `planned ${formatDate(baseline.acts[a.id].finish)}, ${row(a.id).status === 'complete' ? 'finished' : 'now'} ${formatDate(row(a.id).finish)}`)), due.length, L.missedTasks, 'Shows whether the team tends to hit the dates it promises.', 'Find the reason that repeats most and fix that one first.');
  const low = Math.min(...tasks.map((a) => row(a.id).tf)), probe = tasks.filter((a) => row(a.id).longest || row(a.id).tf <= 0).sort((a, b) => (row(a.id).status === 'active') - (row(b.id).status === 'active') || row(a.id).es - row(b.id).es)[0]; // the first activity that claims to be critical, so a constraint further down the path is caught
  let moved = 0, want = 0; if (probe) { const q = { ...project, activities: project.activities.map((a) => (a === probe ? { ...a, dur: (a.dur || 0) + L.testDays, remaining: a.remaining === undefined ? undefined : a.remaining + L.testDays } : a)) }; const c = calendarOf(project, probe.cal), r2 = schedule(q, result.options); want = L.testDays - Math.max(0, row(probe.id).tf - low); const end = criticalChain(result).at(-1); moved = c.between(row(end).ef, r2.acts[end].ef); }
  add('path-test', 'Critical path test', probe && Math.abs(moved - want) <= L.testDays * .05 ? [] : probe ? [at(probe)] : [], 1, 0, `Adds ${L.testDays} days to one critical activity. If the last activity does not move by about the same, the path is broken.`, 'Look for a missing link or a hard constraint between that activity and the finish.', { value: moved, unit: 'd', goal: `about ${L.testDays} d`, pass: !!probe && Math.abs(moved - want) <= L.testDays * .05 });
  const cpl = result.calendar.between(dd, result.finishN), tf = project.mustFinishBy ? result.projectFloat : baseline ? workdaysBetween(project, result.finish, baseline.finish) : 0, cpli = cpl > 0 ? (cpl + tf) / cpl : 1; add('cpli', 'Critical path length index', [], 1, 0, `Working days left on the longest path (${cpl}) plus project float (${tf}), divided by the days left. 1.00 is on time.`, 'Below 0.95 the finish date needs a recovery plan, not optimism.', { value: +cpli.toFixed(3), unit: '', goal: L.cpli + ' or more', pass: cpli >= L.cpli });
  const doneN = real.filter((a) => row(a.id).status === 'complete').length, bei = due.length ? doneN / due.length : 1; add('bei', 'Baseline execution index', due.filter((a) => row(a.id).status !== 'complete').map((a) => at(a, 'due ' + formatDate(baseline.acts[a.id].finish))), due.length, 0, `Activities finished (${doneN}) divided by activities the baseline said would be finished by now (${due.length}).`, 'Close the small overdue items. They are often inspections and paperwork.', { value: +bei.toFixed(3), unit: '', goal: L.bei + ' or more', pass: bei >= L.bei });
  const passed = checks.filter((c) => c.pass).length; return { score: Math.round(100 * passed / checks.length), passed, checks };
}

// ---------------------------------------------------------------- time impact analysis
/** Copy of the project with a fragnet in it. FRAGNET { id, title, activities:[], relationships:[], remove?:[{pred, succ, type?}], change?:[{id, set:{}}] }. */
export function insertFragnet(project, frag) { const p = cloneProject(project); for (const c of frag.change || []) { const a = activityOf(p, c.id); if (a) Object.assign(a, c.set); } for (const r of frag.remove || []) p.relationships = p.relationships.filter((l) => !(l.pred === r.pred && l.succ === r.succ && (!r.type || (l.type || 'FS') === r.type))); p.activities.push(...cloneProject(frag.activities || []).map((a) => ({ ...a, fragnet: frag.id }))); p.relationships.push(...cloneProject(frag.relationships || [])); return p; }
/** Prospective time impact: schedule as it stands, insert the event, schedule again, and read the difference in the finish date. */
export function timeImpact(project, frag, options) {
  const before = schedule(project, options), impacted = insertFragnet(project, frag), after = schedule(impacted, options); if (!before.ok || !after.ok) return { ok: false, before, after, project: impacted, loops: after.loops?.length ? after.loops : before.loops };
  const ids = (frag.activities || []).map((a) => a.id), must = project.mustFinishBy, ms = project.activities.filter(isMilestone).filter((a) => before.acts[a.id].status !== 'complete').map((a) => { const b = before.acts[a.id].finish, f = after.acts[a.id].finish; return { id: a.id, name: a.name, before: b, after: f, slip: workdaysBetween(project, b, f) }; });
  return { ok: true, before, after, project: impacted, finishBefore: before.finish, finishAfter: after.finish, delay: workdaysBetween(project, before.finish, after.finish), delayCalendar: calendarDays(before.finish, after.finish), lateBefore: must ? Math.max(0, -before.projectFloat) : null, lateAfter: must ? Math.max(0, -after.projectFloat) : null, milestones: ms, onPath: ids.filter((id) => after.acts[id]?.longest), tied: ids.length > 0 && ids.some((id) => impacted.relationships.some((l) => l.pred === id && !ids.includes(l.succ))), changed: compare(before, after) };
}
/** One summary row per WBS code, parents included, for Gantt bands: { 'RB.ST': { start, finish, tf (lowest open float), pct (weighted by duration), count, open } }. */
export function rollup(project, result) {
  const out = {}; for (const a of project.activities) { const r = result.acts[a.id]; if (!r || !a.wbs || a.type === 'loe' || a.type === 'wbs-summary') continue; const parts = a.wbs.split('.'); for (let k = 1; k <= parts.length; k++) { const id = parts.slice(0, k).join('.'), w = Math.max(r.duration, .01), o = (out[id] ||= { start: r.start, finish: r.finish, tf: null, pct: 0, count: 0, open: 0, w: 0 }); if (r.start < o.start) o.start = r.start; if (r.finish > o.finish) o.finish = r.finish; if (r.tf !== null && (o.tf === null || r.tf < o.tf)) o.tf = r.tf; o.count++; if (r.status !== 'complete') o.open++; o.pct += r.pct * w; o.w += w; } }
  for (const id in out) { out[id].pct = Math.round(out[id].pct / out[id].w); delete out[id].w; } return out;
}
/** Activities whose dates moved between two runs: [{id, start:[before, after], finish:[before, after], tf:[before, after]}]. */
export function compare(a, b) { const out = []; for (const r of b.list) { const q = a.acts[r.id]; if (!q) out.push({ id: r.id, start: [null, r.start], finish: [null, r.finish], tf: [null, r.tf] }); else if (q.start !== r.start || q.finish !== r.finish || q.tf !== r.tf) out.push({ id: r.id, start: [q.start, r.start], finish: [q.finish, r.finish], tf: [q.tf, r.tf] }); } return out; }

// ---------------------------------------------------------------- editing helpers (mutate the project you pass; return {ok, error?})
export const cloneProject = (p) => JSON.parse(JSON.stringify(p));
export const edit = {
  addActivity(p, a) { if (!a.id || activityOf(p, a.id)) return { ok: false, error: a.id ? `Activity ${a.id} already exists` : 'An activity needs an ID' }; p.activities.push({ type: 'task', dur: 5, codes: {}, res: [], ...a }); return { ok: true }; },
  update(p, id, patch) { const a = activityOf(p, id); if (!a) return { ok: false, error: `No activity ${id}` }; if (patch.dur !== undefined && !(patch.dur >= 0)) return { ok: false, error: 'Duration must be zero or more' }; for (const k in patch) if (patch[k] === undefined || patch[k] === null) delete a[k]; else a[k] = patch[k]; return { ok: true }; },
  /** Remove an activity. dissolve: true ties its predecessors to its successors so the chain stays whole. */
  remove(p, id, { dissolve = false } = {}) { if (!activityOf(p, id)) return { ok: false, error: `No activity ${id}` }; const ins = linksInto(p, id), outs = linksOutOf(p, id); p.activities = p.activities.filter((a) => a.id !== id); p.relationships = p.relationships.filter((l) => l.pred !== id && l.succ !== id); if (dissolve) for (const i of ins) for (const o of outs) edit.link(p, i.pred, o.succ); return { ok: true }; },
  link(p, pred, succ, type = 'FS', lag = 0, lagCal) {
    const a = activityOf(p, pred), b = activityOf(p, succ); if (!a || !b) return { ok: false, error: 'Pick two activities that exist' }; if (pred === succ) return { ok: false, error: 'An activity cannot follow itself' }; if (!LINK_TYPES.includes(type)) return { ok: false, error: 'Link type must be FS, SS, FF or SF' };
    const same = p.relationships.find((l) => l.pred === pred && l.succ === succ && (l.type || 'FS') === type); if (same) { same.lag = lag; if (lagCal) same.lagCal = lagCal; return { ok: true, updated: true }; } const loop = a.type === 'loe' || b.type === 'loe' ? null : wouldLoop(p, pred, succ); if (loop) return { ok: false, error: 'That link makes a loop: ' + [...loop, loop[0]].join(' > '), loop }; p.relationships.push({ pred, succ, type, lag, ...(lagCal && { lagCal }) }); return { ok: true };
  },
  unlink(p, pred, succ, type) { const n = p.relationships.length; p.relationships = p.relationships.filter((l) => !(l.pred === pred && l.succ === succ && (!type || (l.type || 'FS') === type))); return { ok: p.relationships.length < n, error: p.relationships.length < n ? undefined : 'No such link' }; },
  constrain(p, id, type, date) { const a = activityOf(p, id); if (!a) return { ok: false, error: `No activity ${id}` }; if (!type) { delete a.constraint; return { ok: true }; } if (!CONSTRAINTS[type]) return { ok: false, error: 'Unknown constraint' }; if (!date && type !== 'ALAP' && type !== 'AS-LATE') return { ok: false, error: 'That constraint needs a date' }; a.constraint = date ? { type, date } : { type }; return { ok: true }; },
  /** Record progress. Rejects the usual mistakes: actual dates in the future, finish before start, a finished activity with days left. */
  status(p, id, { actualStart, actualFinish, remaining, pct } = {}) {
    const a = activityOf(p, id); if (!a) return { ok: false, error: `No activity ${id}` }; const dd = dayNum(p.dataDate || p.start), S = actualStart ?? a.actualStart, F = actualFinish === undefined ? a.actualFinish : actualFinish;
    if ((S && dayNum(S) >= dd) || (F && dayNum(F) >= dd)) return { ok: false, error: `Actual dates must be before the data date, ${formatDate(p.dataDate || p.start)}` }; if (F && !S && a.type === 'task') return { ok: false, error: 'Record the actual start first' }; if (S && F && dayNum(F) < dayNum(S)) return { ok: false, error: 'It cannot finish before it starts' }; if (F && remaining > 0) return { ok: false, error: 'A finished activity has no days left' }; if (!S && remaining !== undefined && remaining !== a.dur) return { ok: false, error: 'Days left only change after the work starts. Change the duration instead' };
    for (const [k, v] of Object.entries({ actualStart: S, actualFinish: F, remaining: F ? undefined : remaining ?? a.remaining, pct: F ? undefined : pct ?? a.pct })) if (v === undefined || v === null || v === '') delete a[k]; else a[k] = v; return { ok: true };
  },
};
