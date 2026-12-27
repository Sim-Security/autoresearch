// Role and process pages: complete, linked, within length, plain text. node --test tests/content_topics.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
import { createKnowledge } from '../src/core/registries.js';
import process_, { TOPICS as PROC, QUIZZES as PQ, ALIASES } from '../src/content/process.js';
import roles, { TOPICS as ROLES_, QUIZZES as RQ, CARDS } from '../src/content/roles.js';
import trades from '../src/content/trades.js'; import machines from '../src/content/machines.js'; import { TERMS } from '../src/content/glossary.js'; import { ROLES } from '../src/config.js';
import { registerLearning } from '../src/apps/finance_learn.js';
const SRC = new URL('../src/', import.meta.url).pathname, KINDS = ['trade', 'machine', 'role', 'process', 'document', 'system', 'safety', 'quality', 'schedule', 'cost', 'contract'];
const kb = createKnowledge(); registerLearning(kb); for (const m of [trades, machines, roles, process_]) m.init({ knowledge: kb, bus: { on() {}, emit() {} } });
const text = (t) => { const o = [t.summary]; for (const b of t.body) { if (b.h) o.push(b.h); if (b.p) o.push(b.p); for (const l of [b.list, b.steps]) if (l) o.push(...l); if (b.table) { o.push(...b.table.cols); for (const r of b.table.rows) o.push(...r); } } o.push(...t.watchFor); return o; };
const words = (t) => text(t).join(' ').split(/\s+/).filter(Boolean).length;
const idsIn = (re) => { const out = new Map(); const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (p.endsWith('.js') && !/content\/(roles|process\w*|glossary)\.js$/.test(p)) for (const m of fs.readFileSync(p, 'utf8').matchAll(re)) out.set(m[1], f.name); } }; walk(SRC); return out; };
const OTHERS = new Set([...idsIn(/id: ?'([a-z]+-[a-z0-9-]+)', ?kind:/g).keys()]); // pages that apps register themselves

test('ids are unique, kinds and blocks follow the contract', () => {
  const all = [...PROC, ...ROLES_]; assert.equal(new Set(all.map((t) => t.id)).size, all.length); assert.ok(PROC.length >= 45);
  for (const t of all) { assert.ok(KINDS.includes(t.kind), t.id); assert.ok(t.title && t.summary && t.body.length >= 3 && t.watchFor.length >= 2 && t.relatesTo.length >= 3, t.id);
    for (const b of t.body) { assert.ok(b.p || b.list || b.steps || b.table, t.id + ' empty block'); if (b.table) for (const r of b.table.rows) assert.equal(r.length, b.table.cols.length, `${t.id}: row "${r[0]}"`); } }
});
test('length: process pages 150 to 320 words, role pages 350 to 700', () => { const bad = [...PROC.filter((t) => words(t) < 150 || words(t) > 320), ...ROLES_.filter((t) => words(t) < 350 || words(t) > 700)].map((t) => t.id + ' ' + words(t)); assert.deepEqual(bad, []); });
test('plain text: no em dashes, emoji, tracked capitals or leftovers', () => { for (const t of [...PROC, ...ROLES_]) for (const s of [...text(t), t.title]) { assert.ok(typeof s === 'string', t.id); assert.ok(!/[\u2013\u2014]|\p{Extended_Pictographic}|TODO|undefined|  /u.test(s), t.id + ': ' + s.slice(0, 80)); assert.ok(!/\s$|^\s/.test(s), t.id + ' stray space: ' + s); } });
test('every link leads somewhere', () => { const bad = []; for (const t of [...PROC, ...ROLES_]) for (const r of t.relatesTo) if (!kb.topics.has(r) && !OTHERS.has(r)) bad.push(`${t.id} -> ${r}`); assert.deepEqual(bad, []); });
test('other names do not hide a real page', () => { for (const a in ALIASES) { assert.ok(!PROC.some((t) => t.id === a), a); assert.ok(kb.find(a), a); } });
test('pages wanted by the glossary and by other modules exist', () => {
  const want = [...new Set(TERMS.map((t) => t.topic)), ...idsIn(/['@]((?:process|doc|role|quality|safety|schedule|cost|contract|system)-[a-z0-9-]+)['\s]/g).keys()], miss = [...new Set(want)].filter((id) => !/^machine-|^trade-|^safety-board$/.test(id) && !kb.find(id) && !OTHERS.has(id)); assert.deepEqual(miss, []);
});
test('questions: one right answer, a reason, right answers spread out', () => {
  const q = [...PQ, ...RQ], pos = [0, 0, 0, 0]; assert.equal(PQ.length, PROC.length); assert.equal(RQ.length, ROLES_.length);
  for (const x of q) { assert.equal(x.options.length, 4, x.id); assert.equal(new Set(x.options).size, 4, x.id); assert.ok(x.answer >= 0 && x.answer < 4 && x.why.length > 20, x.id); pos[x.answer]++; } assert.ok(pos.every((n) => n / q.length > .12 && n / q.length < .42), pos.join());
});
test('every role in the game has a card', () => { for (const k in ROLES) assert.ok(CARDS[k] && kb.topics.has('role-' + k), k); for (const k of ['estimator', 'construction-manager', 'general-superintendent', 'foreperson', 'architect', 'engineer', 'commissioning-agent', 'building-inspector', 'infection-preventionist', 'owners-rep']) assert.ok(kb.topics.has('role-' + k), k); });
test('days run forward', () => { for (const k in CARDS) { const m = CARDS[k].day.map(([t]) => +t.slice(0, 2) * 60 + +t.slice(3)); assert.ok(m.every((v, i) => !i || v > m[i - 1]), k); } });
