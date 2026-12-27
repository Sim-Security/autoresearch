// Every working diagram in the Academy, and which topic page each one belongs on. The drawings live in three files by subject.
import plan from './academy_diagrams_plan.js';
import flow from './academy_diagrams_flow.js';
import build from './academy_diagrams_build.js';
import { createPen, figure } from './academy_pen.js';

export const DIAGRAMS = [...plan, ...flow, ...build];
export const diagramById = (id) => DIAGRAMS.find((d) => d.id === id);
// A page shows the diagrams that name it. Only a page nobody named falls back to matching words in its title.
export function diagramsFor(topic, find) {
  const named = DIAGRAMS.filter((d) => (d.topics || []).some((id) => find(id)?.id === topic.id)); return named.length ? named : DIAGRAMS.filter((d) => d.match?.test(topic.title)).slice(0, 1);
}
// The first page that exists for a diagram, used for its quiz questions and its "read more" link
export const topicOf = (d, find) => { for (const id of d.topics || []) { const t = find(id); if (t) return t; } return null; };
// A still picture of a diagram for lists. It is drawn from the same code, so it can never be out of date.
export function thumb(d, region = 'ca') { const s = { ...(d.state || {}) }, ctx = { region, us: region === 'us' }, p = createPen(null), hh = typeof d.h === 'function' ? d.h(s, ctx) : d.h; return `<svg viewBox="0 0 ${d.w || 360} ${hh}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${p.defs()}${d.draw(s, p, ctx)}</svg>`; }
// Questions that go with the diagrams. The right answer is written first in the source, so it is moved here, always to the same place for the same question.
export function diagramQuizzes(find) {
  const out = []; for (const d of DIAGRAMS) { const t = topicOf(d, find); if (!t) continue; (d.quiz || []).forEach((q, i) => { const id = `dgm-${d.id}-${i + 1}`, n = q.options.length; let k = 7; for (const c of id) k = (k * 31 + c.charCodeAt(0)) >>> 0; const at = k % n, rest = q.options.filter((_, j) => j !== q.answer); rest.splice(at, 0, q.options[q.answer]); out.push({ id, topic: t.id, cat: 'Diagrams', level: 2, q: q.q, options: rest, answer: at, why: q.why, diagram: d.id }); }); } return out;
}
export { figure };
