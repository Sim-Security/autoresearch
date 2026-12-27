// How a large general contractor runs a hospital, from the first go / no-go meeting to the last warranty call.
// The pages live in process_*.js by phase. This file registers them, plus one check question per page.
import win from './process_win.js';
import build from './process_build.js';
import fitout from './process_fitout.js';
import finish from './process_finish.js';
import plan from './process_plan.js';
import paper from './process_paper.js';
import safety from './process_safety.js';
import people from './process_people.js';

export const TOPICS = [...win, ...build, ...fitout, ...finish, ...plan, ...paper, ...safety, ...people];
// Other ids that mean the same page, so older links and other people's modules still land somewhere.
export const ALIASES = {
  ...Object.fromEntries(TOPICS.flatMap((t) => (t.aka || []).map((a) => [a, t.id]))),
  // other names for pages that the finance and submittal apps bring along
  'contract-delivery-methods': 'contract-types', 'process-delivery-methods': 'contract-types', 'process-backcharge': 'cost-backcharge', 'process-cost-control': 'cost-forecast', 'schedule-earned-value': 'cost-earned-value', 'process-change': 'process-change-order', 'schedule-delay': 'contract-delay-claims', 'schedule-procurement': 'process-procurement',
};
// Authors tend to put the right answer second. This moves it around, always the same way for the same question. Lists of numbers keep their order.
export function spread(c) {
  if (c.options.every((o) => /^\W?\d/.test(o))) return c;
  let n = 0; for (const ch of c.q) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
  const k = n % c.options.length, options = c.options.map((_, i) => c.options[(i + k) % c.options.length]); return { ...c, options, answer: options.indexOf(c.options[c.answer]) };
}
export const QUIZZES = TOPICS.filter((t) => t.check).map((t) => ({ id: 'q-' + t.id, topic: t.id, ...spread(t.check) }));

// An app may already have a page with the same id, written next to its own tasks. That one wins.
export function register(kb, topics, quizzes, aliases) {
  for (const t of topics) if (!kb.topics.has(t.id)) kb.addTopic(t);
  for (const q of quizzes) if (!kb.quiz.has(q.id)) kb.addQuiz(q);
  kb.aliases ||= new Map(); for (const a in aliases) if (!kb.topics.has(a)) kb.aliases.set(a, aliases[a]);
  kb.find ||= (id) => kb.topics.get(id) || kb.topics.get(kb.aliases.get(id)) || null; // topic for an id or for one of its other names
}
export default { id: 'content-process', init(sim) { register(sim.knowledge, TOPICS, QUIZZES, ALIASES); } };
