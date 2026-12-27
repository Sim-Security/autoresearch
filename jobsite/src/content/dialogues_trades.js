// Conversations with the trade forepersons and operators of the bible, and lines for every other worker on site.
// The words live in dialogues_trades_a.js (structure, envelope, lifting, labour), dialogues_trades_b.js (interiors, services, equipment)
// and dialogues_trades_crew.js (six or more barks and a short talk per trade). This file turns them into dialogue trees.
//
// Dialogue id = npc id ('form-luis'). Node ids: a (greeting), now, need, back, block, craft, tell, bye, and <node>1..n for what follows from them.
// need = the foreperson asks the player for something real. back = the same matter some time later: it opens once the player has made a promise.
//   state apps.trades.<npc id> = { r: 1 | .5 | 0 how good the answer was, at: site minutes, done: 1 after the second talk }
//   flags.asked-<npc id> = 1 after a good promise, flags.kept-<npc id> = 1 after a good second talk.
import { PEOPLE_A } from './dialogues_trades_a.js';
import { PEOPLE_B } from './dialogues_trades_b.js';
import { CREW } from './dialogues_trades_crew.js';

export const PEOPLE = { ...PEOPLE_A, ...PEOPLE_B };
export { CREW };

const TOPICS = ['now', 'need', 'back', 'block', 'craft', 'tell'], WAIT = 15; // site minutes before an answer can be asked for: about half a minute of play
const heard = new Set(); // what has been said in the conversation that is open now
const clockOf = (sim) => sim.time.day * 1440 + sim.time.minutes;
const saved = (sim, id) => sim.state.get('apps.trades.' + id);

/** Is the second talk open: was something promised, not settled yet, and has some time passed? */
export const owes = (sim, id) => { const s = saved(sim, id); return !!(s && s.r > 0 && !s.done && PEOPLE[id]?.back && clockOf(sim) - s.at >= WAIT); };
const canAsk = (sim, id) => { const s = saved(sim, id); return !s || (s.r === 0 && clockOf(sim) - s.at >= WAIT * 3); };
const ready = (sim, id, p, key) => p[key] && !heard.has(key) && (key === 'need' ? canAsk(sim, id) : key === 'back' ? owes(sim, id) : key === 'tell' ? heard.size > 0 : true);

// The words list the best answer first. On the phone it stands anywhere, but always in the same place for the same question, so nobody learns to tap the top one.
const mixed = (key, list) => { const h = [...key].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261), o = [...list], out = []; let n = (h ^ (h >>> 13)) >>> 0; while (o.length) { out.push(...o.splice(n % o.length, 1)); n = Math.floor(n / 7); } return out; };

export function treeOf(id, p) {
  const nodes = {}, bye = { t: p.leave || 'Thanks. I will let you work.', to: 'bye' };
  // The subjects still open, never more than fit on a phone. The sheet shows five answers and the last one is always the way out.
  const topics = (room) => TOPICS.filter((k) => p[k]).map((k) => ({ t: p[k].q, to: k, when: (sim) => ready(sim, id, p, k) && TOPICS.filter((x) => ready(sim, id, p, x)).indexOf(k) < room }));
  const mark = (k, extra) => (sim, n) => { heard.add(k); extra?.(sim, n); };
  const [first, again, owed] = p.hi;
  nodes.a = { say: (sim) => (owes(sim, id) && owed ? owed : sim.state.get('talked')?.[id] ? again || first : first), lines: p.hi, do: () => heard.clear(), options: [...topics(4), bye] };
  for (const k of ['now', 'block', 'craft', 'tell']) {
    const s = p[k]; if (!s) continue; const more = s.more || [], follow = more.map(([q], i) => ({ t: q, to: k + (i + 1), when: () => !heard.has(k + (i + 1)) }));
    const next = [...follow, ...topics(4 - Math.min(2, more.length)), bye];
    nodes[k] = { say: s.a, do: mark(k), options: next, ...(k === 'craft' ? { learn: p.learn } : {}) };
    more.forEach(([, a], i) => { nodes[k + (i + 1)] = { say: a, do: mark(k + (i + 1)), options: next }; });
  }
  for (const k of ['need', 'back']) {
    const s = p[k]; if (!s) continue; nodes[k] = { say: s.a, do: mark(k), options: [] };
    s.ask.forEach(([t, reply, r, fx], i) => {
      const to = k + (i + 1); nodes[to] = { say: reply, options: [...topics(4), bye] };
      nodes[k].options.push({ t, to, fx, best: r === 1, ...(r === 1 ? { flag: (k === 'need' ? 'asked-' : 'kept-') + id, ...(k === 'back' ? { xp: 15 } : {}) } : {}),
        do: (sim) => sim.state.set('apps.trades.' + id, k === 'need' ? { r, at: clockOf(sim) } : { ...saved(sim, id), done: 1, kept: r }) });
    });
    nodes[k].options = mixed(id + k, nodes[k].options);
  }
  nodes.bye = { say: p.bye, options: [], end: true };
  return { start: 'a', npc: id, nodes };
}

/** Short talk for a worker without a name in the bible: an opening, two or three questions, sometimes a small decision. */
export function crewTree(trade, c = CREW[trade]) {
  const nodes = {}, seen = new Set(), bye = { t: 'Thanks. Back to it.', to: 'bye' }, asks = c.talk.asks, left = () => asks.map(([q], i) => ({ t: q, to: 'q' + (i + 1), when: () => !seen.has(i) }));
  const pick = c.talk.pick, last = pick ? [{ t: pick.q, to: 'pick', when: (sim) => !sim.state.get('apps.trades.crew.' + trade) }] : [];
  nodes.a = { say: c.talk.open, do: () => seen.clear(), options: [...left(), ...last, bye] };
  asks.forEach(([, a], i) => { nodes['q' + (i + 1)] = { say: a, do: () => seen.add(i), options: [...left(), ...last, bye], ...(i ? {} : { learn: 'trade-' + trade }) }; });
  if (pick) { nodes.pick = { say: pick.a, options: mixed(trade, pick.ask.map(([t, , r, fx], i) => ({ t, to: 'p' + (i + 1), fx, best: r === 1, do: (sim) => sim.state.set('apps.trades.crew.' + trade, r || .1) }))) }; pick.ask.forEach(([, reply], i) => { nodes['p' + (i + 1)] = { say: reply, options: [...left(), bye] }; }); }
  nodes.bye = { say: c.talk.bye, options: [], end: true };
  return { start: 'a', trade, nodes };
}

// Kestrel Vale's own team, the owner and the designers: their words belong to dialogues_leads.js
const LEAD = /^(pm|super|asuper|fc|pc|hse|qc|vdc|sched|me-coord|layout|firstaid|owner|icp|arch|eng|struct|insp|cx)-/;

// A mission borrows a person by putting its own conversation in n.dialogue for a while (systems/missions.js). That one is not ours to add to; the person is looked at again once it is over.
const lent = (sim, id) => !!id && (/^m[a-z]-/.test(id) || !!sim.missions?.active?.step?.dialogue && sim.missions.active.step.dialogue === id);

/** A zone may give a foreperson a conversation about the thing in front of them. Keep it, and open the way to the rest from there. */
function join(own, tree) {
  const nodes = {}, to = (o) => ({ ...o, to: o.to && 't:' + o.to }); for (const [k, v] of Object.entries(own.nodes)) nodes[k] = v;
  for (const [k, v] of Object.entries(tree.nodes)) if (k !== 'a') nodes['t:' + k] = { ...v, options: v.options.map(to) };
  const start = own.start || Object.keys(own.nodes)[0], a = own.nodes[start]; nodes[start] = { ...a, do: (sim, n) => { a.do?.(sim, n); heard.clear(); }, options: [...(a.options || []).slice(0, 3), { t: 'Can I ask about your work in general?', to: 't:a' }] };
  nodes['t:a'] = { ...tree.nodes.a, options: tree.nodes.a.options.map(to) }; return { ...own, start, joined: true, nodes };
}

export default {
  id: 'dialogues-trades',
  init(sim) {
    this.trees = {}; for (const [id, p] of Object.entries(PEOPLE)) { const t = treeOf(id, p); this.trees[id] = t; sim.npc.addDialogue(id, t); }
    for (const t of Object.keys(CREW)) sim.npc.addDialogue('crew-' + t, crewTree(t));
    const met = new WeakSet(), voice = new WeakMap(), count = {}; let T = 0;
    // Somebody new on site: zones are built when the player first gets close, so people keep arriving
    const arrive = (n) => {
      const p = PEOPLE[n.id], crew = CREW[n.trade], given = n.dialogue; if (lent(sim, given)) return; met.add(n);
      if (p && given && given !== n.id) { const own = sim.npc.dialogues.get(given); if (own?.nodes && !own.joined) sim.npc.dialogues.set(given, join(own, this.trees[n.id])); }
      else if (!p && crew && !given && n.id && !LEAD.test(n.id) && !sim.npc.dialogues.has(n.id)) { const i = count[n.trade] = (count[n.trade] ?? -1) + 1; if (i % 2 === 0) sim.npc.dialogues.set(n.id, sim.npc.dialogues.get('crew-' + n.trade)); } // every other worker keeps the small talk in npc.js, so two neighbours do not say the same thing
      const more = p?.bark || (LEAD.test(n.id || '') ? null : crew?.bark); if (more) { const o = [...n.id || n.trade].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7); voice.set(n, { list: more, i: o % more.length, own: n.talkLine, now: n.talkLine, at: n.barkAt || 0 }); if (!n.talkLine) this.next(n, voice.get(n)); }
    };
    // Their own line first, then the others in turn. A line set by somebody else (a mission, an event) is respected and becomes the new first line.
    this.next = (n, v) => { v.i = (v.i + 1) % (v.list.length + (v.own ? 1 : 0)); n.talkLine = v.now = v.i < v.list.length ? v.list[v.i] : v.own; };
    this.update = (dt) => {
      const list = sim.npc.list; for (const n of list) if (!met.has(n)) arrive(n); // every frame, so that a new person is greeted before a mission borrows them
      if ((T -= dt) > 0) return; T = 1;
      for (const n of list) { const v = voice.get(n); if (!v) continue; if (n.talkLine !== v.now) { v.own = v.now = n.talkLine; v.at = n.barkAt; } else if (n.barkAt !== v.at) { v.at = n.barkAt; this.next(n, v); } }
    };
    this.arrive = arrive; for (const n of sim.npc.list) arrive(n);
  },
};
