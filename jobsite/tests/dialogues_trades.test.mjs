// The words of the trades: complete, reachable, short enough for a phone, in house style.   node --test tests/dialogues_trades.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { TRADES } from '../src/config.js'; import { CARDS } from '../src/content/trades.js'; import mod, { PEOPLE, CREW, treeOf, crewTree, owes } from '../src/content/dialogues_trades.js';
const IDS = 'form-luis rebar-kofi steel-jo glaze-ana civil-hank dry-tasha fire-ola hvac-ben plumb-rosa medgas-eli elec-sunny lv-kim bas-marc spr-pete elev-gail paint-dee floor-ivan mill-saoirse crane-walt rig-tess scaf-manu roof-abe lab-queenie med-yuki'.split(' ');
const words = (s) => s.trim().split(/\s+/).length, KPI = ['safety', 'quality', 'schedule', 'cost', 'team'];
const all = { ...Object.fromEntries(Object.entries(PEOPLE).map(([id, p]) => [id, treeOf(id, p)])), ...Object.fromEntries(Object.keys(CREW).map((t) => ['crew-' + t, crewTree(t)])) };
const says = (n) => (n.lines || [n.say]).filter((s) => typeof s === 'string');
test('everybody in the bible talks, every trade has lines', () => {
  assert.deepEqual(Object.keys(PEOPLE).sort(), [...IDS].sort()); const bible = fs.readFileSync(new URL('../docs/PROJECT_BIBLE.md', import.meta.url), 'utf8'); for (const id of IDS) assert.ok(bible.includes(id), id);
  assert.deepEqual(Object.keys(CREW).sort(), Object.keys(TRADES).sort()); for (const [t, c] of Object.entries(CREW)) { assert.ok(c.bark.length >= 6, t); assert.ok(c.talk.asks.length >= 2, t); assert.equal(new Set(c.bark).size, c.bark.length); }
});
test('every foreperson covers the six subjects', () => { for (const [id, p] of Object.entries(PEOPLE)) { for (const k of ['now', 'need', 'back', 'block', 'craft', 'tell']) assert.ok(p[k]?.q && p[k]?.a, id + ' ' + k); assert.ok(p.craft.more?.length, id + ' trick'); assert.equal(p.hi.length, 3); assert.ok(p.bark.length >= 3); for (const k of ['need', 'back']) { assert.equal(p[k].ask.length, 3, id); assert.equal(p[k].ask.filter((a) => a[2] === 1).length, 1, id + ' one best'); } } });
test('links lead somewhere and everything can be reached', () => {
  for (const [id, d] of Object.entries(all)) { const seen = new Set([d.start]), q = [d.start]; while (q.length) { const n = d.nodes[q.pop()]; for (const o of n.options) { assert.ok(d.nodes[o.to], `${id}: ${o.to}`); if (!seen.has(o.to)) { seen.add(o.to); q.push(o.to); } } } assert.equal(seen.size, Object.keys(d.nodes).length, id); }
});
test('length, style, topics and scores', () => {
  const seen = new Map(); for (const [id, d] of Object.entries(all)) for (const [k, n] of Object.entries(d.nodes)) {
    for (const s of says(n)) { assert.ok(words(s) <= 45, `${id}.${k} has ${words(s)} words`); assert.ok(!/[\u2013\u2014\u{1F300}-\u{1FAFF}]/u.test(s), `${id}.${k} dash or emoji`); assert.ok(!seen.has(s), `${id}.${k} repeats ${seen.get(s)}`); seen.set(s, id + '.' + k); assert.ok(/[.!?"]$/.test(s), `${id}.${k} ends oddly`); }
    if (n.learn) assert.ok(CARDS[n.learn.replace('trade-', '')], n.learn); for (const o of n.options) { assert.ok(words(o.t) <= 24, `${id}.${k}: ${words(o.t)} ${o.t}`); if (o.fx) for (const f of Object.keys(o.fx)) assert.ok(KPI.includes(f), f); }
  }
  for (const c of [...Object.values(CREW), ...Object.values(PEOPLE)]) for (const b of c.bark) assert.ok(words(b) <= 16 && !/[\u2013\u2014]/.test(b), b);
});
test('a decision cannot be read off its shape: the best answer is not the longest, the shortest or the first one', () => {
  const place = [0, 0, 0], size = [0, 0, 0]; let n = 0;
  for (const [id, d] of Object.entries(all)) for (const [k, v] of Object.entries(d.nodes)) { const o = v.options; if (!o.some((x) => x.best)) continue; n++; const b = o.findIndex((x) => x.best), len = o.map((x) => x.t.length), L = [...len].sort((x, y) => x - y); place[b]++; size[L.indexOf(len[b])]++; assert.ok(L[2] <= L[0] * 2.4, `${id}.${k}: ${len}`); }
  assert.ok(n > 60); for (const c of [...place, ...size]) assert.ok(c > n * .18 && c < n * .5, `place ${place}, shortest to longest ${size}`);
});
// A stand-in for the game: enough to walk through conversations the way characters/npc.js does
function world() {
  let data = { talked: {} }; const get = (p) => p.split('.').reduce((o, k) => o?.[k], data), set = (p, v) => { const ks = p.split('.'), l = ks.pop(); let o = data; for (const k of ks) o = o[k] ??= {}; o[l] = v; };
  const dialogues = new Map(), sim = { time: { day: 1, minutes: 420 }, state: { get, set }, npc: { list: [], dialogues, addDialogue: (id, d) => dialogues.set(id, d) } };
  const talk = (n) => { const d = dialogues.get(n.dialogue || n.id); let cur; const go = (id) => { cur = id; const N = d.nodes[id]; N.do?.(sim, n); }; go(d.start); return { get id() { return cur; }, say: () => { const s = d.nodes[cur].say; return typeof s === 'function' ? s(sim, n) : s; }, options: () => d.nodes[cur].options.filter((o) => !o.when || o.when(sim, n)).slice(0, 5), pick(re) { const o = this.options().find((x) => (typeof re === 'function' ? re(x) : re.test(x.t))); assert.ok(o, `${n.id}.${cur}: nothing like ${re}`); o.do?.(sim, n); if (o.flag) set('flags.' + o.flag, 1); go(o.to); return this; }, close() { set('talked.' + n.id, 1); } }; };
  return { sim, talk };
}
test('a full talk with every foreperson: always a way out, a promise, then the second talk', () => {
  const { sim, talk } = world(); mod.init(sim);
  for (const id of IDS) {
    const n = { id }, p = PEOPLE[id], c = talk(n); assert.equal(c.say(), p.hi[0]); const kinds = new Set(); let guard = 0;
    while (c.id !== 'bye' && guard++ < 40) { const o = c.options(); assert.ok(o.length >= 1 && o.length <= 5); assert.ok(c.id === 'need' || c.id === 'back' || o.at(-1).to === 'bye', `${id}.${c.id} has no way out`); kinds.add(c.id); c.pick((x) => (c.id === 'need' ? x.best : x === o[0])); }
    for (const k of ['now', 'need', 'block', 'craft', 'tell', 'craft1']) assert.ok(kinds.has(k), id + ' ' + k); assert.ok(!kinds.has('back')); c.close(); assert.equal(sim.state.get('flags.asked-' + id), 1);
    let d = talk(n); assert.equal(owes(sim, id), false); assert.equal(d.say(), p.hi[1]); assert.ok(!d.options().some((o) => ['need', 'back'].includes(o.to))); sim.time.minutes += 16; assert.equal(owes(sim, id), true); d = talk(n); assert.equal(d.say(), p.hi[2]); d.pick((o) => o.to === 'back').pick((o) => o.best); assert.equal(sim.state.get('flags.kept-' + id), 1); d.close(); assert.equal(talk(n).say(), p.hi[1]); assert.ok(!talk(n).options().some((o) => ['need', 'back'].includes(o.to)));
  }
});
test('a poor answer can be put right later', () => { const { sim, talk } = world(); mod.init(sim); const n = { id: 'steel-jo' }; talk(n).pick((o) => o.to === 'need').pick((o) => o.to === 'need3'); assert.ok(!talk(n).options().some((o) => o.to === 'need')); sim.time.minutes += 50; assert.ok(!owes(sim, n.id)); assert.ok(talk(n).options().some((o) => o.to === 'need')); });
test('workers get a voice, zones keep theirs', () => {
  const { sim, talk } = world(), own = { start: 'x', nodes: { x: { say: 'Look at this pipe.', options: [{ t: 'Which pipe?', to: 'y' }] }, y: { say: 'That one.', options: [{ t: 'Thanks.', to: 'end' }] } } };
  sim.npc.dialogues.set('l4-pete', own); sim.npc.dialogues.set('l6-elec', own); const L = sim.npc.list; L.push({ id: 'spr-pete', trade: 'sprinkler', dialogue: 'l4-pete', talkLine: 'Test is on.', barkAt: 0 }, { id: 'l6-elec', trade: 'electrical', barkAt: 0 }, { id: 'w1', trade: 'hvac', talkLine: 'Mine.', barkAt: 0 }, { id: 'w2', trade: 'hvac', barkAt: 0 }, { id: 'pm-dana', trade: 'gc', talkLine: 'Numbers first.', barkAt: 0 });
  mod.init(sim); const D = sim.npc.dialogues; assert.equal(D.get('l6-elec'), own); assert.ok(D.get('w1').trade === 'hvac' && !D.has('w2') && !D.has('pm-dana'));
  const c = talk(L[0]); assert.equal(c.say(), 'Look at this pipe.'); c.pick(/work in general/); assert.equal(c.say(), PEOPLE['spr-pete'].hi[0]); c.pick((o) => o.to === 't:now').pick((o) => o.to === 't:need').pick((o) => o.best); assert.equal(c.options().at(-1).to, 't:bye');
  const w = L[2], heard = []; assert.ok(L[3].talkLine); for (let i = 1; i < 12; i++) { heard.push(w.talkLine); w.barkAt = i * 60; mod.update(2); } assert.equal(heard[0], 'Mine.'); assert.equal(new Set(heard).size, CREW.hvac.bark.length + 1); w.talkLine = 'Event!'; mod.update(2); assert.equal(w.talkLine, 'Event!'); for (let i = 0; i < 20; i++) { w.barkAt = 5000 + i; mod.update(2); } assert.equal(L[4].talkLine, 'Numbers first.');
  const late = { id: 'late', trade: 'doors', barkAt: 0 }; L.push(late); mod.update(2); assert.ok(D.has('late') && late.talkLine);
});
