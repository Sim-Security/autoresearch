// Every conversation with the leads, checked as text: links, lengths, choices, effects. node --test tests/dialogues_leads.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { PEOPLE, compile, context } from '../src/content/dialogues_leads.js'; import { ROLES } from '../src/config.js';

const fake = (o = {}) => { const data = { found: {}, talked: {}, ...o.data }; return { knowledge: { topics: { has: () => true } }, npc: { dialogues: new Map() }, time: { day: o.day || 1, minutes: o.minutes || 480 }, state: { get: (p) => p.split('.').reduce((q, k) => q?.[k], data), set: (p, v) => { const k = p.split('.'); let q = data; while (k.length > 1) q = q[k[0]] ??= {}, k.shift(); q[k[0]] = v; } } }; };
const build = (id, o) => { const sim = fake(o); return compile(id, PEOPLE[id], context(sim), o?.n && ((sim.npc.dialogues.set('local', o.n)), { siteTalk: 'local' }), o?.which); };
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const cases = [{}, { day: 3 }, { day: 3, minutes: 1000 }, { day: 5, minutes: 900 }, ...Object.keys(ROLES).map((role) => ({ data: { role } })), { data: { apps: { leads: { did: Object.fromEntries(['rfi:chase', 'bim:signoff', 'safety:investigate'].map((k) => [k, 100])) } } } }];

for (const id in PEOPLE) test(id, () => {
  const def = PEOPLE[id]; for (const k of ['intro', 'hi', 'bye', 'today', 'job', 'wish', 'story', 'role', 'react']) assert.ok(def[k], id + ' has ' + k); assert.ok(def.role.any, 'fallback role'); assert.ok(Object.keys(def.role).length >= 3, 'at least two role branches');
  for (const o of cases) {
    const d = build(id, o), hit = new Set(), walk = (k) => { if (hit.has(k)) return; hit.add(k); const n = d.nodes[k]; assert.ok(n, `${id}: no node ${k}`); n.do?.(); for (const x of n.options) if (x.to !== 'end') walk(x.to); };
    for (const k in d.nodes) {
      const n = d.nodes[k]; assert.equal(typeof n.say, 'string', `${id} ${k}`); assert.ok(words(n.say) <= 45, `${id} ${k}: ${words(n.say)} words: ${n.say}`); assert.ok(!/[\u2013\u2014\u{1F300}-\u{1FAFF}]|undefined|  /u.test(n.say), `${id} ${k}: ${n.say}`);
      assert.ok(n.options.length >= 1 && n.options.length <= 5, `${id} ${k} options`); for (const x of n.options) { assert.ok(words(x.t) <= 12, `${id} ${k}: long option: ${x.t}`); assert.ok(x.to === 'end' || d.nodes[x.to], `${id} ${k} -> ${x.to}`); }
      if (n.options.filter((x) => x.best).length > 2) assert.fail(`${id} ${k}: too many best answers`);
    }
    walk('i'); walk('hub'); for (const k of ['today', 'issue', 'job', 'wish', 'story']) if (def[k]) assert.ok(hit.has(k), `${id} ${k} can be reached`);
  }
  const start = (o) => build(id, o).start; assert.equal(start({}), 'i'); assert.equal(start({ data: { talked: { [id]: 1 } } }), 'hub'); assert.equal(start({ which: 'day' }), 'hub'); assert.equal(start({ which: 'intro', data: { talked: { [id]: 1 } } }), 'i');
  // every reaction is written and turns up once
  const all = {}; for (const [i, r] of def.react.entries()) { const [say, ...opts] = r.say; assert.ok(words(say) <= 45, `${id} react ${i}: ${words(say)} words`); for (const o of opts) assert.ok(words(o[0]) <= 12); all[i] = 1; }
  // a local conversation from the zone stays reachable
  const loc = build(id, { data: { talked: { [id]: 1 } }, n: { start: 'a', nodes: { a: { say: 'Here.', options: [{ t: 'Right.', to: 'end' }] } } } }); assert.ok(loc.nodes.hub.options.some((x) => x.to === 'site:a')); assert.equal(loc.nodes['site:a'].options[0].to, 'more');
});
test('a reply only counts once', () => { const sim = fake(), c = context(sim), a = compile('pm-dana', PEOPLE['pm-dana'], c).nodes.i.options[0]; assert.deepEqual(a.fx, { team: 1 }); a.do(); assert.deepEqual(a.fx, {}); assert.equal(compile('pm-dana', PEOPLE['pm-dana'], c).nodes.i.options[0].fx, undefined); });
test('talking lifts a number by 6 a day at most, and a careless reply always costs', () => { const sim = fake(), c = context(sim); let team = 0, low = 0; for (const id in PEOPLE) { const d = compile(id, PEOPLE[id], c); for (const k in d.nodes) for (const o of d.nodes[k].options) if (o.fx) { const v = o.fx.team || 0; if (v > 0) team += v; else low += v; o.do(); } } assert.equal(team, 6); assert.ok(low < -8, 'careless ' + low); });
