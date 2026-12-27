// Words and questions: node --test tests/content.test.mjs
// Counts, unique ids, answer positions, giveaways, the sums behind the number questions, and topic links across src/content/*.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TERMS, TOPIC_FALLBACK, topicFor } from '../src/content/glossary.js';
import { QUIZZES, QUIZ_CATEGORIES } from '../src/content/quizzes.js';
import * as cfg from '../src/config.js';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));
// Anything a content module may touch besides the knowledge base answers politely and does nothing.
const quiet = () => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? function* () {} : quiet()), apply: () => quiet(), construct: () => quiet() });
function fakeSim() {
  const topics = new Map(), quiz = new Map(), glossary = new Map(), missions = new Map();
  const base = { cfg, knowledge: { topics, quiz, glossary, addTopic: (t) => topics.set(t.id, t), addQuiz: (q) => quiz.set(q.id, q), addTerm: (term, def, x) => glossary.set(term.toLowerCase(), { term, def, ...x }) }, missions: { map: missions, add: (m) => { missions.set(m.id, m); return m; }, get: (id) => missions.get(id), list: () => [...missions.values()] } };
  return new Proxy(base, { get: (t, k) => (k in t ? t[k] : quiet()) });
}
const numeric = (q) => q.options.every((o) => /^[-$]?\d/.test(o));
const text = (q) => [q.q, q.why, ...q.options];

test('there is enough of both', () => {
  assert.ok(TERMS.length >= 320, `${TERMS.length} terms`);
  assert.ok(QUIZZES.length >= 220, `${QUIZZES.length} questions`);
  assert.ok(QUIZ_CATEGORIES.length >= 12);
  for (const c of QUIZ_CATEGORIES) assert.ok(QUIZZES.filter((q) => q.cat === c).length >= 8, `${c} is thin`);
  for (const l of [1, 2, 3]) assert.ok(QUIZZES.filter((q) => q.level === l).length >= 30, `level ${l} is thin`);
});

test('the words a first month needs are there', () => {
  const have = new Set(TERMS.flatMap((t) => [t.term, ...t.aka]).map((x) => x.toLowerCase()));
  const need = 'abutment, zone valve, mud, rock, tin knocker, gang box, hot work, go-back, punch, spool, shoot elevation, hold the line, make-ready, rfi, asi, ccd, si, pco, cor, gmp, ntp, ifc, ift, itp, ncr, oac, jha, flha, icra, ilsm, tab, bas, vav, ahu, fcu, mep, rcp, t-bar, ofci, cfci, ld, sov, g702 and g703, cpli, ppc';
  for (const w of need.split(', ')) assert.ok(have.has(w), `missing: ${w}`);
});

test('glossary terms are unique, filled in and short enough for a phone', () => {
  const seen = new Map();
  for (const t of TERMS) {
    assert.ok(t.term.trim() && t.def.trim() && t.topic && t.group, `incomplete: ${t.term}`);
    assert.ok(t.def.length >= 20 && t.def.length <= 270, `${t.term}: ${t.def.length} characters`);
    assert.match(t.def, /[.!?]$/, `${t.term} has no full stop`);
    for (const n of [t.term, ...t.aka]) { assert.ok(n.trim(), `empty name in ${t.term}`); const k = n.toLowerCase(); assert.ok(!seen.has(k), `${n} is in both ${seen.get(k)} and ${t.term}`); seen.set(k, t.term); }
  }
});

test('questions are well formed', () => {
  const ids = new Set(), asked = new Set();
  for (const q of QUIZZES) {
    assert.match(q.id, /^q-[a-z0-9-]+$/); assert.ok(!ids.has(q.id), `double id ${q.id}`); ids.add(q.id);
    assert.ok(!asked.has(q.q + q.options[q.answer]), `same question twice: ${q.id}`); asked.add(q.q + q.options[q.answer]);
    assert.equal(q.options.length, 4, `${q.id} needs four options`);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, `${q.id} has no valid answer`);
    assert.equal(new Set(q.options.map((o) => o.toLowerCase())).size, 4, `${q.id} repeats an option`);
    for (const s of text(q)) assert.ok(typeof s === 'string' && s.trim().length > 0, `${q.id} has an empty string`);
    assert.match(q.q, /[?.]$/, `${q.id} does not end properly`); assert.match(q.why, /[.?!]"?$/, `${q.id}: why has no full stop`);
    assert.ok(q.why.length >= 60, `${q.id}: the explanation is too thin`);
    assert.ok(q.q.length <= 340 && q.why.length <= 340 && q.options.every((o) => o.length <= 90), `${q.id} is too long for a phone`);
    assert.ok(q.topic && q.cat && [1, 2, 3].includes(q.level), `${q.id} is not filed`);
  }
});

test('the answer cannot be guessed from its place or its length', () => {
  const at = [0, 0, 0, 0]; for (const q of QUIZZES) at[q.answer]++;
  for (const n of at) assert.ok(n / QUIZZES.length > .17 && n / QUIZZES.length < .33, `positions ${at}`);
  const words = QUIZZES.filter((q) => !numeric(q)); let longest = 0, shortest = 0;
  for (const q of words) {
    const len = q.options.map((o) => o.length), right = len[q.answer], rest = len.filter((_, i) => i !== q.answer);
    if (right > Math.max(...rest)) longest++; if (right < Math.min(...rest)) shortest++;
    assert.ok(right - Math.max(...rest) <= 10, `${q.id}: the right answer stands out by its length`);
    assert.ok(Math.max(...len) / Math.min(...len) <= 1.5 || Math.max(...len) - Math.min(...len) <= 16, `${q.id}: option lengths ${len}`);
  }
  assert.ok(longest / words.length < .35 && shortest / words.length < .35, `longest ${longest}, shortest ${shortest} of ${words.length}`);
  for (const q of QUIZZES.filter(numeric)) { const v = q.options.map((o) => parseFloat(o.replace(/[$,]/g, ''))); if (!q.options.some((o) => /,/.test(o) && !/\d,\d{3}/.test(o))) assert.deepEqual(v, [...v].sort((a, b) => a - b), `${q.id}: numbers out of order`); }
});

test('house style: no long dashes, no emoji, no brands of the real world', () => {
  for (const [id, list] of [...QUIZZES.map((q) => [q.id, text(q)]), ...TERMS.map((t) => [t.term, [t.term, t.def]])]) for (const s of list) {
    assert.doesNotMatch(s, /[\u2013\u2014\u2026]|\p{Extended_Pictographic}/u, `${id}: ${s}`);
    assert.doesNotMatch(s, /procore|autodesk|primavera|navisworks|revit|bluebeam|caterpillar|liebherr|pcl\b|ellisdon|turner/i, `${id} names a real product or company`);
    assert.doesNotMatch(s, / {2}|\s$|^\s| \/\/ |undefined/, `${id} has stray characters: ${s}`);
  }
});

test('the sums are right', () => {
  const chain = (...paths) => Math.max(...paths.map((p) => p.reduce((a, b) => a + b, 0)));
  const sums = {
    'duct-elevation': 13.5 + .01 + 2.9, 'plenum-height': 4500 - 300 - 2750, 'scale-reading': 64 * 50 / 1000, 'submittal-leadtime': 20 + 2 + 3 + 1,
    'truck-count': Math.ceil(210 / 8), 'truck-spacing': 60 / (40 / 8), 'pour-area': Math.round(24 * 30 * .3 * 1.05), 'cubic-yards': 54 * 60 * 10 / 12 / 27, 'swell': 600 * 1.25 / 15, 'slope-width': 1 + 2 * 2, 'board-takeoff': 24 * 3 * 2 / (1.2 * 3) * 1.1,
    'drain-fall': 18000 * .01, 'plenum-stack': 1450 - (500 + 100 + 200 + 150 + 60), 'hanger-count': 24 / 2.4 + 1, 'air-changes': Math.round(40 * 3 * 20 / 3.6), 'switchgear-lead': 52 + 4 + 2,
    'path-duration': chain([4, 3, 1], [4, 5, 1]), 'float-of-plumbing': chain([4, 3, 1], [4, 5, 1]) - chain([4, 3, 1]), 'path-shift': chain([3, 4, 1], [3, 4, 1, 1]) - chain([3, 4, 1], [3, 2, 1, 1]), 'total-float-sum': 17 - 12, 'free-float': 14 - 10 - 1, 'shared-float': 6 - 4,
    'ss-lag': 3 + 12, 'remaining-duration': 12 / .3 - 12, 'crash-limit': 20 - Math.max(20 - 5, 18), 'takt-time': (8 + 5 - 1) * 4, 'ppc': 18 / 24 * 100, 'cpli': (310 - 11) / 310,
    'change-markup': (120 * 95 + 4600) * 1.15, 'credit-change': (42000 - 30000) * 1.1, 'progress-claim': 840000 * .9 - 540000, 'sov-line': 600000 * .15, 'final-holdback': 2550000 * .1, 'cpi-read': 1.8 / 2, 'eac': 4.5 / .9, 'spi-read': 3.6 / 4, 'productivity': 260 / 400 * 1000 - 500,
    'risk-allowance': 1.2 * .5 + .8 * .25 + 2 * .1, 'ld-cost': 14 * 25000, 'crews-needed': 1440 / (90 * 4), 'fall-clearance': 1.8 + 1.1 + 1.5 + .3 + .9, 'ladder-angle': 4.8 / 4, 'trir': 3 * 200000 / 400000, 'gross-load': 1.5 * 2400 + 450 + 50, 'sling-angle': 1000 / Math.sin(Math.PI / 3),
  };
  for (const [id, want] of Object.entries(sums)) {
    const q = QUIZZES.find((x) => x.id === 'q-' + id); assert.ok(q, id); const got = parseFloat(q.options[q.answer].replace(/[$,]/g, ''));
    assert.ok(Math.abs(got - want) <= Math.max(.006, Math.abs(want) * .001), `${id}: says ${got}, the sum gives ${want}`);
  }
});

test('both modules register everything they hold', () => Promise.all(['glossary', 'quizzes'].map((f) => import(`../src/content/${f}.js`))).then((mods) => {
  const sim = fakeSim(); for (const m of mods) m.default.init(sim);
  assert.equal(sim.knowledge.glossary.size, TERMS.length); assert.equal(sim.knowledge.quiz.size, QUIZZES.length);
  for (const q of sim.knowledge.quiz.values()) assert.ok(q.topic);
  sim.knowledge.topics.set('trade-survey', {}); assert.equal(topicFor(sim.knowledge.topics, 'process-layout'), 'trade-survey'); assert.equal(topicFor(sim.knowledge.topics, 'trade-survey'), 'trade-survey');
}));

// Everything below grows stricter by itself as the other content files arrive.
const files = readdirSync(SRC + 'content').filter((f) => f.endsWith('.js')), has = (f) => files.includes(f + '.js');
const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(dir + f).isDirectory() ? walk(dir + f + '/') : f.endsWith('.js') ? [dir + f] : []));
globalThis.document ??= quiet(); // some content files add their style sheet when they start
async function allContent() {
  const sim = fakeSim(), broken = [];
  // Topics that live in the apps: read from the source, because the apps themselves need a browser.
  for (const f of walk(SRC + 'apps/')) for (const m of readFileSync(f, 'utf8').matchAll(/id:\s*'((?:trade|role|machine|process|doc|system|safety|quality|schedule|cost|contract)-[a-z0-9-]+)'\s*,\s*kind:/g)) sim.knowledge.topics.set(m[1], { id: m[1], from: 'app' });
  for (const f of [...files.filter((x) => !/^(glossary|quizzes)/.test(x)), 'glossary.js', 'quizzes.js']) { try { const mod = await import('../src/content/' + f); await mod.default?.init?.(sim); } catch (e) { broken.push(`${f}: ${e.message}`); } }
  return { sim, broken };
}
const OWNER = { trade: 'trades', role: 'roles', machine: 'machines' }, owned = (id) => has(OWNER[id.split('-')[0]] || 'process');

test('every trade and role has its page once its file is there', async () => {
  const { sim, broken } = await allContent(); assert.deepEqual(broken, []);
  if (has('trades')) for (const k of Object.keys(cfg.TRADES)) assert.ok(sim.knowledge.topics.has('trade-' + k), 'trade-' + k);
  if (has('roles')) for (const k of Object.keys(cfg.ROLES)) assert.ok(sim.knowledge.topics.has('role-' + k), 'role-' + k);
});

test('terms and questions lead to a page that exists', async (t) => {
  const { sim } = await allContent(), { topics, glossary, quiz } = sim.knowledge, lost = new Map(), later = new Set();
  for (const [name, x] of [...glossary, ...quiz]) if (!topics.has(x.topic)) { if ([x.topic, ...(TOPIC_FALLBACK[x.topic] || [])].every(owned)) lost.set(x.topic, (lost.get(x.topic) || []).concat(name)); else later.add(x.topic); }
  if (later.size) t.diagnostic(`waiting for pages: ${[...later].sort().join(', ')}`);
  assert.deepEqual([...lost].map(([id, who]) => `${id} (${who.slice(0, 3).join(', ')})`), []);
});

test('chosen topic ids are spelled like the project spells them', () => {
  const kinds = /^(trade|role|machine|process|doc|system|safety|quality|schedule|cost|contract)-[a-z0-9-]+$/;
  for (const id of new Set([...TERMS, ...QUIZZES].map((x) => x.topic))) {
    assert.match(id, kinds); const [kind] = id.split('-'), rest = id.slice(kind.length + 1);
    if (kind === 'trade') assert.ok(rest in cfg.TRADES, id); else if (kind === 'role') assert.ok(rest in cfg.ROLES, id); else assert.ok(id in TOPIC_FALLBACK || existsSync(SRC + 'content/process.js') || /^(process-meeting|process-email|process-payment|doc-notice)/.test(id), `${id} has no fallback page`);
  }
  for (const [id, chain] of Object.entries(TOPIC_FALLBACK)) assert.match(chain.at(-1), /^(trade|role)-/, `${id} must end on a trade or role page`);
});

test('question ids used elsewhere exist', async (t) => {
  const known = new Set(QUIZZES.map((q) => q.id)), src = walk(SRC).filter((f) => !/content\/quizzes\.js$/.test(f)).map((f) => [f.slice(SRC.length), readFileSync(f, 'utf8')]);
  // A definition is an id followed by its topic. A plain list of ids is a reference.
  const own = new Set(src.flatMap(([, s]) => [...s.matchAll(/(?:id:\s*|\[)'(q-[a-z0-9-]+)'\s*,\s*(?:topic:|'(?:trade|role|machine|process|doc|system|safety|quality|schedule|cost|contract)-)/g)].map((m) => m[1])));
  for (const id of own) assert.ok(!known.has(id), `${id} is defined twice`);
  const { sim } = await allContent(); for (const id of sim.knowledge.quiz.keys()) known.add(id);
  // Apps use q-something for buttons as well, so only missions, dialogues and systems are read as references.
  // missions_safety_hse.js waits for missions_safety.js, which registers its questions.
  const early = (f) => { const parent = f.match(/^content\/(missions_[a-z]+)_/)?.[1]; return parent && !has(parent); }, skipped = src.filter(([f]) => early(f)).map(([f]) => f);
  if (skipped.length) t.diagnostic(`not checked yet: ${skipped.join(', ')}`);
  const lost = src.filter(([f]) => /^(content|systems|characters)\//.test(f) && !early(f)).flatMap(([f, s]) => [...s.matchAll(/'(q-[a-z0-9-]*[a-z0-9])'/g)].filter((m) => !known.has(m[1]) && !own.has(m[1])).map((m) => `${f}: ${m[1]}`));
  assert.deepEqual(lost, []);
});
