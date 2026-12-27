// When may a live event ring, which one is it today, and what is an answer worth. Pure functions, tested by tests/events.test.mjs.
// when: { time:[from,to] site minutes, day:[first,last], weekday:[1..5], weather:[kinds], gust:[min,max] km/h at 10 m, temp:[min,max] C, rained:true (last 20 hours),
//         zone:[ids], away:[zone ids], role:[ids], kpi:{team:[lo,hi]}, after:[event ids], flag:'name' }
export const HOURS = [430, 1010]; // 07:10 to 16:50: nobody starts a new problem at the gate
export const GAP = { on: [240, 360], few: [540, 720], off: [Infinity, Infinity] }; // real seconds of free walking between two calls
export const FIRST = [170, 260], PER_DAY = { on: 5, few: 3, off: 0 }, REST = 14; // days before the same call may come again
const between = (v, r) => v >= (r[0] ?? -Infinity) && v <= (r[1] ?? Infinity);

// c: { min, day, weekday, weather, gust, temp, rained, zone, role, kpi:{}, seen:{id:day}, flags:{} }
export function fits(ev, c) {
  const q = ev.when || {}; if (!between(c.min, q.time || HOURS)) return false;
  if (q.day && !between(c.day, q.day)) return false; if (q.weekday && !q.weekday.includes(c.weekday)) return false;
  if (q.weather && !q.weather.includes(c.weather)) return false; if (q.gust && !between(c.gust, q.gust)) return false; if (q.temp && !between(c.temp, q.temp)) return false; if (q.rained && !c.rained) return false;
  if (q.zone && !q.zone.includes(c.zone)) return false; if (q.away && q.away.includes(c.zone)) return false; if (q.role && !q.role.includes(c.role)) return false;
  if (q.kpi) for (const k in q.kpi) if (!between(c.kpi?.[k] ?? 70, q.kpi[k])) return false;
  if (q.after && !q.after.every((id) => c.seen?.[id] != null)) return false; if (q.flag && !c.flags?.[q.flag]) return false; return true;
}
const SPECIFIC = ['weekday', 'gust', 'temp', 'rained', 'zone', 'kpi', 'after', 'flag'];
// The more a call belongs to this weather, this role or this moment, the likelier it is
export function weight(ev, c) {
  if (!fits(ev, c)) return 0; const was = c.seen?.[ev.id]; if (was != null && (ev.once || c.day - was < REST)) return 0;
  let w = ev.weight ?? 1; if (was != null) w *= .25; if (ev.roles?.includes(c.role)) w *= 2.4; const q = ev.when || {}; for (const k of SPECIFIC) if (q[k]) w *= 1.8; if (q.weather && q.weather.length < 3) w *= 1.8; if (ev.good && c.lastGood) w *= .3; return w;
}
export function choose(list, c, rand) {
  const all = list.map((ev) => [ev, weight(ev, c)]).filter((x) => x[1] > 0); if (!all.length) return null; let r = rand() * all.reduce((a, x) => a + x[1], 0); for (const [ev, w] of all) if ((r -= w) <= 0) return ev; return all[all.length - 1][0];
}
export function gap(mode, rand, first) { const [a, b] = first && mode === 'on' ? FIRST : GAP[mode] || GAP.on; return a === Infinity ? a : a + (b - a) * rand(); }
// 0..100. ok marks an answer that is as defensible as the best one
export function worth(o, options) { if (!options.some((x) => x.best || x.go)) return null; if (o.best) return 100; if (o.ok) return 90; const s = Object.values(o.fx || {}).reduce((a, b) => a + b, 0); return s > 0 ? 65 : s < 0 ? 20 : 45; }
// Every scene of an event, the first one and the ones you only reach by going to look
export function* scenes(ev) { const todo = [ev]; while (todo.length) { const s = todo.shift(); yield s; for (const o of s.options || []) { if (o.go?.scene) todo.push(o.go.scene); if (o.scene) todo.push(o.scene); } } }
export const listOf = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
// Later messages get a stable key, so a saved game can still deliver them: 'crane-wind#0'
export function index(list) { const later = new Map(), byId = new Map(); for (const ev of list) { byId.set(ev.id, ev); let n = 0; const add = (x) => { for (const a of listOf(x)) { a.key = `${ev.id}#${n++}`; a.ev = ev; later.set(a.key, a); } }; for (const s of scenes(ev)) for (const o of s.options || []) { add(o.after); if (o.go?.late) add(o.go.late.after); } add(ev.miss?.after); } return { later, byId }; }
