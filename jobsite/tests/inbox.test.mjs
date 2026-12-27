// Pure data test: node tests/inbox.test.mjs
import assert from 'node:assert';
import { MESSAGES, OTHERS, TRIGGERS, TRIAGE, FIVE, SLOTS, NOTICE, dueAt } from '../src/apps/inbox_data.js';
import { scoreTriage, scoreNotice, sender } from '../src/apps/inbox.js';
import { CAST } from '../src/apps/meetings_people.js';
const ROLES = ['project-manager', 'project-coordinator', 'field-coordinator', 'superintendent', 'hse', 'qaqc', 'vdc', 'scheduler'], KPI = ['safety', 'quality', 'schedule', 'cost', 'team'], ids = new Set();
const texts = (o, out = []) => { if (typeof o === 'string') out.push(o); else if (Array.isArray(o)) o.forEach((x) => texts(x, out)); else if (o && typeof o === 'object') Object.values(o).forEach((x) => texts(x, out)); return out; };
for (const t of [...texts(MESSAGES), ...texts(TRIAGE), ...texts(NOTICE)]) assert(!/[\u2013\u2014\u{1F300}-\u{1FAFF}]/u.test(t), 'dash or emoji: ' + t);
for (const m of MESSAGES) {
  assert(!ids.has(m.id), 'twice: ' + m.id); ids.add(m.id); assert(CAST[m.from] || OTHERS[m.from], m.id + ' sender'); assert(sender(m.from).name); assert(m.for.length && m.for.every((r) => ROLES.includes(r)), m.id + ' roles'); assert(['email', 'text'].includes(m.ch)); assert(m.at ? dueAt(m) >= 0 : m.on || m.then, m.id + ' never arrives');
  if (!m.junk) { assert(m.replies.length >= 1, m.id + ' has no replies'); assert(m.replies.some((r) => r.p >= .85), m.id + ' has no strong reply'); } for (const r of m.replies) { assert(r.t && r.r && r.why && r.p >= 0 && r.p <= 1, m.id + ' reply'); for (const k in r.kpi || {}) assert(KPI.includes(k)); if (r.then) assert(MESSAGES.find((x) => x.id === r.then)?.then, m.id + ' -> ' + r.then); }
}
for (const t of TRIGGERS) assert(MESSAGES.find((m) => m.id === t.id)?.on, 'trigger ' + t.id); for (const m of MESSAGES) if (m.on) assert(TRIGGERS.some((t) => t.id === m.id), m.id + ' has no trigger'); for (const m of MESSAGES) if (m.then) assert(MESSAGES.some((x) => x.replies.some((r) => r.then === m.id)));
for (const r of ROLES) { const n = MESSAGES.filter((m) => m.for.includes(r)).length; assert(n >= 12, `${r} only gets ${n}`); assert(MESSAGES.filter((m) => m.at && dueAt(m) <= 420 && m.for.includes(r)).length >= 3); }
// ten minutes: the best plan fits, the obvious wrong ones do not score
assert.equal(TRIAGE.length, 12); const COST = { delegate: .5, later: .25, file: 0 }; const plan = (order, f) => { let t = 0; const done = {}; for (const m of order) { if (t >= 10) break; t += .25; const d = f(m), c = d.act === 'now' ? m.now : COST[d.act]; done[m.id] = { ...d, at: t, over: t + c > 10.01 }; t += c; } return { ...scoreTriage(done), t, n: Object.keys(done).length }; };
const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1])[0][0], best = (m) => m.best === 'delegate' ? { act: 'delegate', who: top(m.who) } : m.best === 'later' ? { act: 'later', slot: m.slot.indexOf(1) } : { act: m.best }, byWeight = TRIAGE.slice().sort((a, b) => b.w - a.w);
const A = plan(byWeight, best), B = plan(TRIAGE, () => ({ act: 'now' })), C = plan(TRIAGE, () => ({ act: 'file' })), D = plan(TRIAGE, () => ({ act: 'delegate', who: 'pc-jun' })), E = plan(TRIAGE, () => ({ act: 'later', slot: 1 })), F = plan(TRIAGE.slice().sort((a, b) => a.at < b.at ? 1 : -1), best), G = scoreTriage({});
assert.equal(A.score, 100); assert(A.t <= 10, 'best plan takes ' + A.t); assert(F.score >= 80, 'reading from the top, good decisions: ' + F.score); for (const x of [B, C, D, E, G]) assert(x.score < 55, 'lazy plan scores ' + x.score); for (const m of TRIAGE) for (const [id] of FIVE) if (m.who) assert(m.who[id] != null, m.id + ' ' + id); assert.equal(SLOTS.length, 4);
// the notice
const pick = (f) => Object.fromEntries([...NOTICE.slots.map((s) => [s.id, f(s.opts)]), ['subject', f(NOTICE.subject)], ['to', f(NOTICE.to)], ['time', f(NOTICE.time)], ['before', f(NOTICE.before)]]); const hi = (o) => o.findIndex((x) => x[1] === 1), lo = (o) => o.reduce((a, x, i) => x[1] < o[a][1] ? i : a, 0);
assert.equal(scoreNotice({ cut: NOTICE.draft.map((d) => !d.keep), pick: pick(hi) }).score, 100); assert(scoreNotice({ cut: NOTICE.draft.map(() => false), pick: pick(lo) }).score < 15); assert(scoreNotice({ cut: NOTICE.draft.map(() => true), pick: pick(hi) }).score < 90);
console.log(`ok: ${MESSAGES.length} messages (${MESSAGES.filter((m) => m.at).length} timed, ${MESSAGES.filter((m) => m.on).length} from events, ${MESSAGES.filter((m) => m.then).length} consequences). ` + ROLES.map((r) => `${r} ${MESSAGES.filter((m) => m.for.includes(r)).length}`).join(', '));
console.log(`triage: best ${A.score} in ${A.t} min, top down ${F.score}, all now ${B.score}, all filed ${C.score}, all to Jun ${D.score}, all later ${E.score}, nothing ${G.score}`);
