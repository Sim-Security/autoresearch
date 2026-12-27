// How a large general contractor runs a hospital, from the first go / no-go meeting to the last warranty call.
// The pages live in process_*.js by phase. This file registers them, plus one check question per page.
import win from './process_win.js';
import build from './process_build.js';
import fitout from './process_fitout.js';
import finish from './process_finish.js';
import plan from './process_plan.js';

export const TOPICS = [...win, ...build, ...fitout, ...finish, ...plan];
// Other ids that mean the same page, so older links and other people's modules still land somewhere.
export const ALIASES = Object.fromEntries(TOPICS.flatMap((t) => (t.aka || []).map((a) => [a, t.id])));
export const QUIZZES = TOPICS.filter((t) => t.check).map((t) => ({ id: 'q-' + t.id, topic: t.id, ...t.check }));

// An app may already have a page with the same id, written next to its own tasks. That one wins.
export function register(kb, topics, quizzes, aliases) {
  for (const t of topics) if (!kb.topics.has(t.id)) kb.addTopic(t);
  for (const q of quizzes) if (!kb.quiz.has(q.id)) kb.addQuiz(q);
  kb.aliases ||= new Map(); for (const a in aliases) if (!kb.topics.has(a)) kb.aliases.set(a, aliases[a]);
  kb.find ||= (id) => kb.topics.get(id) || kb.topics.get(kb.aliases.get(id)) || null; // topic for an id or for one of its other names
}
export default { id: 'content-process', init(sim) { register(sim.knowledge, TOPICS, QUIZZES, ALIASES); } };
