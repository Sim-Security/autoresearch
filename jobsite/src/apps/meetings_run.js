// The meeting engine without any screen: a small state machine the app draws and tests/meetings.test.mjs plays through.
import { oac, coordination, preinstall } from './meetings_a.js';
import { kickoff, difficult, closeout } from './meetings_b.js';
import { CAST } from './meetings_people.js';
export const MEETINGS = [oac, coordination, preinstall, kickoff, difficult, closeout];
export const byFirst = (m, first) => m.cast.find((id) => CAST[id].first.toLowerCase() === first);
export const whoName = (id) => id === 'you' ? 'You' : CAST[id].name;
export const clockText = (min) => String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(Math.round(min) % 60).padStart(2, '0');
export const kindOf = (n) => n.act ? 'act' : n.order ? 'order' : n.sort ? 'sort' : 'talk';
export const rng = (seed) => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const mix = (list, rnd) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const val = (x, S) => typeof x === 'function' ? x(S) : x;
export const verdict = (p) => p >= .85 ? 'good' : p >= .35 ? 'part' : 'poor';

export function createRun(m, seed = 1) {
  const rnd = rng(seed), S = { f: {}, moods: Object.fromEntries(m.cast.map((id) => [id, 0])), mood: (id) => S.moods[id] ?? 0 };
  const main = Object.values(m.nodes).filter((n) => !n.detour).length, unit = m.len * .9 / main;
  const run = { m, S, clock: m.start, ends: m.start + m.len, log: [], actions: [], minutes: m.agenda.map(() => []), id: m.first, node: null, done: false, steps: 0 };
  const shift = (moods) => { const out = []; for (const k in moods || {}) { const id = byFirst(m, k); if (!id) throw new Error(m.id + ': nobody called ' + k); const was = S.moods[id]; S.moods[id] = Math.max(-3, Math.min(3, was + moods[k])); if (moods[k]) out.push({ id, by: moods[k] }); } return out; };
  const note = (item, text) => { if (text) run.minutes[item].push(text); };
  const spend = (p) => { const k = p >= .85 ? 1 : p >= .35 ? 1.3 : 1.7; run.clock += unit * k; };
  const load = () => {
    const raw = m.nodes[run.id]; const n = { id: run.id, raw, kind: kindOf(raw), who: raw.who, item: raw.item, detour: !!raw.detour }; if (raw.mood && !run.steps) for (const k in raw.mood) S.moods[byFirst(m, k)] = raw.mood[k];
    n.say = raw.say ? val(raw.say, S) : raw[n.kind]?.ask;
    if (n.kind === 'talk') { n.opts = val(raw.opts, S).map((o, i) => ({ ...o, t: val(o.t, S), i })); n.shown = mix(n.opts, rnd); }
    if (n.kind === 'act') { n.what = mix(raw.act.what.map((w, i) => ({ i, t: w[0], ok: !!w[1], why: w[2] })), rnd); n.when = mix(raw.act.when.map((w, i) => ({ i, t: w[0], ok: !!w[1], why: w[2] })), rnd); n.people = raw.act.who; }
    if (n.kind === 'order') n.items = mix(raw.order.items, rnd);
    if (n.kind === 'sort') n.items = mix(raw.sort.items.map((x, i) => ({ ...x, i })), rnd);
    run.node = n; run.steps++;
  };
  const push = (e) => { run.log.push(e); spend(e.p); run.last = e; return e; };
  Object.assign(run, {
    // pick an answer: o is an option from node.opts
    choose(o) { const n = run.node; Object.assign(S.f, o.set || {}); note(n.item, o.rec); const moved = shift(o.m); const best = n.opts.reduce((a, b) => b.p > a.p ? b : a); return push({ id: n.id, kind: 'talk', item: n.item, detour: n.detour, who: n.who, say: n.say, you: o.t, p: o.p, why: o.why, by: o.by || n.who, react: o.r, moved, best: o === best || o.p >= best.p ? null : best.t, bestWhy: best.why, to: o.to }); },
    act({ who, what, when }) {
      const n = run.node, a = n.raw.act, w = n.what.find((x) => x.i === what), t = n.when.find((x) => x.i === when), okWho = who === a.ok, right = +okWho + +w.ok + +t.ok, p = right / 3, first = CAST[n.who].first.toLowerCase();
      const parts = [{ k: 'Who', got: whoName(who), ok: okWho, why: okWho ? a.whoWhy : `Better: ${whoName(a.ok)}. ${a.whoWhy}` }, { k: 'What', got: w.t, ok: w.ok, why: w.ok ? 'A thing somebody can check, not a wish.' : w.why + ` Better: "${a.what.find((x) => x[1])[0]}."` }, { k: 'By when', got: t.t, ok: t.ok, why: t.ok ? 'A real day that fits what comes next.' : t.why + ` Better: ${a.when.find((x) => x[1])[0]}.` }];
      run.actions.push({ n: run.actions.length + 1, who, what: w.t, when: t.t, ok: right === 3, fix: right === 3 ? null : { who: a.ok, what: a.what.find((x) => x[1])[0], when: a.when.find((x) => x[1])[0] }, bad: { who: !okWho, what: !w.ok, when: !t.ok }, item: n.item });
      return push({ id: n.id, kind: 'act', item: n.item, who: n.who, say: a.ask, p, parts, by: n.who, react: right === 3 ? a.good : right === 2 ? 'Nearly. I would have understood it, but nobody could check it.' : 'I am not sure what you just wrote down.', moved: shift({ [first]: right === 3 ? 1 : right === 2 ? 0 : -1 }), to: n.raw.to });
    },
    order(ids) {
      const n = run.node, o = n.raw.order, ans = o.answer; let good = 0; for (let i = 0; i < ans.length; i++) for (let j = i + 1; j < ans.length; j++) if (ids.indexOf(ans[i]) < ids.indexOf(ans[j])) good++; const all = ans.length * (ans.length - 1) / 2, share = good / all, p = share === 1 ? 1 : Math.max(0, Math.round((share - .35) * 100) / 100); const r = p === 1 ? o.good : typeof o.bad === 'function' ? o.bad(ids) : o.bad; note(n.item, o.rec);
      return push({ id: n.id, kind: 'order', item: n.item, who: n.who, say: o.ask, got: ids.slice(), answer: ans, names: Object.fromEntries(o.items.map((x) => [x.id, x.t])), p, why: o.why, by: r.by, react: r.r, moved: shift(r.m), to: n.raw.to });
    },
    sort(bins) {
      const n = run.node, s = n.raw.sort; const rows = s.items.map((x, i) => ({ t: x.t, got: bins[i], bin: x.bin, ok: bins[i] === x.bin, why: x.why })), ok = rows.filter((r) => r.ok).length, p = ok === rows.length ? 1 : Math.max(0, Math.round((ok / rows.length - .2) * 100) / 100), r = p >= .6 ? s.good : s.bad; note(n.item, s.rec);
      return push({ id: n.id, kind: 'sort', item: n.item, who: n.who, say: s.ask, rows, bins: s.bins, p, why: s.why, by: r.by, react: r.r, moved: shift(r.m), to: n.raw.to });
    },
    next() { const to = run.last.to; if (to === 'end') { run.done = true; run.node = null; return null; } run.id = to; load(); return run.node; },
    result() {
      const nodes = run.log.filter((e) => e.kind !== 'act' && !e.detour), acts = run.log.filter((e) => e.kind === 'act'); let pts = 0;
      run.log.forEach((e, i) => { if (e.kind === 'act') return; if (e.detour) { pts += Math.min(.5, e.p * .5) * (run.log[i - 1]?.p < .5 ? 1 : 0); } else pts += e.p; });
      const talk = Math.min(1, pts / nodes.length), action = acts.length ? acts.reduce((a, e) => a + e.p, 0) / acts.length : 1, over = run.clock - run.ends, time = over <= .5 ? 1 : Math.max(0, 1 - over / (m.len * .3)), avg = m.cast.reduce((a, id) => a + S.moods[id], 0) / m.cast.length, room = Math.max(0, Math.min(1, (avg + 1.2) / 2));
      const score = Math.round(talk * 65 + action * 20 + time * 5 + room * 10);
      return { score, talk, action, time, room, over: Math.round(over), after: m.after(S).filter(Boolean).map(([when, what, good]) => ({ when, what, good: !!good })) };
    },
    record() { const r = run.result(); return { no: m.no, title: m.title, when: m.when, where: m.where, start: m.start, end: Math.round(run.clock), cast: m.cast.slice(), items: m.agenda.map((t, i) => ({ t, lines: run.minutes[i].slice() })).filter((x) => x.lines.length), actions: run.actions, score: r.score }; },
  });
  load(); return run;
}
