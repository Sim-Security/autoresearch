// VDC and scheduler missions as data: shape, word limits, conversations that always end, choices that do not give themselves away. node --test tests/missions_technical.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { MISSIONS, TALKS } from '../src/content/missions_technical.js';
import { QUIZ, TOPICS } from '../src/content/missions_technical_learn.js';
import { SCENARIOS } from '../src/apps/schedule/scenarios.js';
import { TASKS as BIM } from '../src/apps/bim.js';
const words = (s) => String(s).trim().split(/\s+/).length, TYPES = ['goto', 'talk', 'inspect', 'use', 'app', 'machine', 'choice', 'quiz', 'note'], KPI = ['safety', 'quality', 'schedule', 'cost', 'team'];
const each = (f) => { for (const m of MISSIONS) m.steps.forEach((s, i) => f(s, `${m.id} step ${i + 1} (${s.type})`, m, i)); };
const all = (list) => { if (list.length) assert.fail('\n' + list.join('\n')); };

test('sixteen missions, eight per role, in order', () => { for (const role of ['vdc', 'scheduler']) assert.deepEqual(MISSIONS.filter((m) => m.role === role).map((m) => m.order), [1, 2, 3, 4, 5, 6, 7, 8]); assert.equal(new Set(MISSIONS.map((m) => m.id)).size, 16); assert.equal(new Set(MISSIONS.map((m) => m.title)).size, 16); });
test('every mission has what the contract asks for', () => {
  const bad = []; for (const m of MISSIONS) {
    for (const k of ['title', 'brief', 'giver', 'time', 'debrief', 'kpi']) if (!m[k]) bad.push(`${m.id} has no ${k}`); if (m.learn.length < 2 || m.learn.length > 4) bad.push(m.id + ' learn'); if (m.steps.length < 9 || m.steps.length > 14) bad.push(`${m.id} ${m.steps.length} steps`);
    const kinds = new Set(m.steps.map((s) => s.type)); for (const t of ['choice', 'app', 'talk', 'quiz']) if (!kinds.has(t)) bad.push(`${m.id} has no ${t}`); if (!kinds.has('inspect') && !kinds.has('use')) bad.push(m.id + ' never looks at anything');
    if (words(m.brief) > 45) bad.push(`${m.id} brief ${words(m.brief)}`); if (words(m.debrief) > 150) bad.push(`${m.id} debrief ${words(m.debrief)}`);
  } all(bad);
});
test('objectives stay under 12 words', () => { const bad = []; each((s, w) => { if (!TYPES.includes(s.type)) bad.push(w); if (!['choice', 'note'].includes(s.type) && words(s.text) >= 12) bad.push(`${w}: ${words(s.text)} "${s.text}"`); }); all(bad); });
test('choices: three real options, one best, an answer for each, length does not give it away', () => {
  const bad = [], rank = [0, 0, 0], sum = [0, 0]; let n = 0; each((s, w) => {
    if (s.type !== 'choice') return; n++; if (words(s.text) > 45) bad.push(`${w} text ${words(s.text)}`); if (!s.title) bad.push(w + ' no title'); if (s.options.length !== 3 || s.options.filter((o) => o.best).length !== 1) bad.push(w + ' options');
    for (const o of s.options) { if (words(o.say) > 45 || words(o.say) < 6) bad.push(`${w} say ${words(o.say)} "${o.say.slice(0, 40)}"`); if (words(o.t) > 24) bad.push(`${w} option ${words(o.t)} "${o.t}"`); for (const k in o.fx) if (!KPI.includes(k)) bad.push(w + ' ' + k); }
    const l = s.options.map((o) => o.t.length), b = s.options.find((o) => o.best); rank[[...l].sort((x, y) => y - x).indexOf(b.t.length)]++; sum[0] += b.t.length; sum[1] += s.options.filter((o) => !o.best).reduce((a, o) => a + o.t.length, 0) / 2;
  }); console.log(`${n} choices, best is longest/middle/shortest ${rank}, average length ${Math.round(sum[0] / n)} against ${Math.round(sum[1] / n)}`); all(bad); assert.ok(rank[0] / n < .62, 'the best option is the longest too often: ' + rank);
});
test('conversations: short lines, valid links, every path ends', () => {
  const bad = [], first = [0, 0, 0]; for (const [id, d] of Object.entries(TALKS)) {
    const seen = new Set(), walk = (k, path) => { if (k === 'end') return; if (!d.nodes[k]) return void bad.push(`${id} -> ${k}`); if (path.includes(k)) return void bad.push(`${id} loops at ${k}`); seen.add(k); const n = d.nodes[k]; if (words(n.say) >= 45) bad.push(`${id}.${k} ${words(n.say)} words`); if (n.options.length > 1 && !n.options.some((o) => o.best) && k !== 'a') bad.push(`${id}.${k} no best`); if (k === d.start) { if (n.options.length < 2) bad.push(id + ' starts without a choice'); first[n.options.findIndex((o) => o.best)]++; } for (const o of n.options) { if (words(o.t) > 20) bad.push(`${id}.${k} "${o.t}"`); walk(o.to, [...path, k]); } };
    walk(d.start, []); const lost = Object.keys(d.nodes).filter((k) => !seen.has(k)); if (lost.length) bad.push(`${id} unreachable ${lost}`);
  } console.log('best first answer in position', first); all(bad); assert.ok(Math.max(...first) / Object.keys(TALKS).length < .6, 'best answer sits in one place');
});
test('every conversation is used once, every talk step has one', () => { const used = []; each((s, w) => { if (s.type === 'talk') { assert.ok(TALKS[s.dialogue], w + ' ' + s.dialogue); used.push(s.dialogue); } }); assert.equal(new Set(used).size, used.length); assert.deepEqual([...used].sort(), Object.keys(TALKS).sort()); });
test('schedule and model tasks exist', () => { const ids = { schedule: SCENARIOS.map((s) => s.id), bim: BIM.map((t) => t.id) }; each((s, w) => { if (s.type === 'app' && ids[s.app]) assert.ok(ids[s.app].includes(s.task), w + ' ' + s.task); }); });
test('quiz questions and topics are complete', () => { for (const q of QUIZ) { assert.ok(q.options.length === 3 && q.options[q.answer] && q.why && q.topic, q.id); } const spread = [0, 1, 2].map((i) => QUIZ.filter((q) => q.answer === i).length); assert.ok(Math.min(...spread) >= 3, 'answers ' + spread); for (const t of TOPICS) assert.ok(t.summary && t.body.length && t.watchFor.length, t.id); });
test('plain text: no dashes, no emoji, curly apostrophes', () => { const s = JSON.stringify([MISSIONS, TALKS]), t = s + JSON.stringify([QUIZ, TOPICS]); assert.ok(!/[\u2013\u2014]/.test(t), 'dash'); assert.ok(!/\p{Extended_Pictographic}/u.test(t), 'emoji'); assert.ok(!/[a-z]'[a-z]/.test(s), 'straight apostrophe'); });
