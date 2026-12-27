import test from 'node:test'; import assert from 'node:assert/strict';
import { packSave, unpackSave, mergeSaves, decide, reconcile, weigh, docPath } from '../src/systems/cloudsave.js';
const S = (o = {}) => ({ v: 1, savedAt: 1000, role: null, name: '', kpi: { safety: 72, quality: 70, schedule: 66, cost: 70, team: 70 }, xp: { total: 0, byRole: {} }, found: {}, missions: {}, learned: {}, badges: {}, apps: {}, settings: { quality: 'auto', region: 'ca' }, ...o });

test('save code survives a round trip, spaces and line breaks', async () => {
  const s = S({ name: 'Zoë 工', role: 'hse', found: Object.fromEntries(Array.from({ length: 200 }, (_, i) => ['l4-item-' + i, { t: i, score: 90 }])) }); const c = await packSave(s);
  assert.match(c, /^RIVERBEND-Z/); assert.deepEqual(await unpackSave('  "' + c.replace(/(.{60})/g, '$1\n') + '" '), s); assert.ok(c.length < JSON.stringify(s).length / 2);
});
test('a damaged or foreign code is refused in words', async () => {
  const c = await packSave(S({ role: 'hse' })); await assert.rejects(unpackSave(c.slice(0, -6)), /missing/); await assert.rejects(unpackSave('hello'), /not a save code/); await assert.rejects(unpackSave(await packSave({ v: 2 })), /different version/);
});
test('document path has an even number of segments', () => assert.equal(docPath('u1').split('/').length % 2, 0));
test('who wins', () => {
  const cloud = { rev: 'r2', savedAt: 2000, data: S({ role: 'hse', xp: { total: 50, byRole: {} } }) };
  assert.equal(decide(S(), null, {}), 'push'); assert.equal(decide(null, cloud, {}), 'take'); assert.equal(decide(S(), cloud, {}), 'take', 'a blank save never hides a cloud one');
  assert.equal(decide(S({ savedAt: 3000, role: 'hse' }), cloud, { rev: 'r2', savedAt: 2000 }), 'push', 'played on since the last sync');
  assert.equal(decide(S({ savedAt: 3000 }), cloud, { rev: 'r2', savedAt: 2000 }), 'push', 'a reset on this device is respected');
  assert.equal(decide(S({ savedAt: 1500, role: 'hse' }), cloud, { rev: 'r1', savedAt: 1500 }), 'take', 'only the other device moved on');
  assert.equal(decide(S({ savedAt: 1800, role: 'hse' }), cloud, { rev: 'r1', savedAt: 1500 }), 'merge'); assert.equal(decide(S({ role: 'hse' }), cloud, {}), 'merge');
});
test('a merge keeps every find, best score and finished job from both', () => {
  const a = S({ savedAt: 5000, role: 'qaqc', xp: { total: 300, byRole: { qaqc: 300 } }, found: { x: { score: 40 }, y: { score: 90 } }, missions: { m1: { status: 'done', best: 70 }, m2: { status: 'active', step: 2 } }, learned: { t1: 1 }, apps: { finance: { tasks: { forecast: { best: 80 } } } } });
  const b = S({ savedAt: 4000, role: 'hse', xp: { total: 260, byRole: { hse: 260 } }, found: { x: { score: 100 }, z: { score: 60 } }, missions: { m1: { status: 'done', best: 95 }, m2: { status: 'done', best: 60 }, m3: { status: 'active', step: 1 }, m4: { status: 'done', best: 88 } }, learned: { t2: 1 }, badges: { b: 1 }, apps: { finance: { tasks: { forecast: { best: 50 }, 'pay-app': { best: 77 } } }, safety: { done: { flha: { score: 90 } } } } });
  const m = mergeSaves(a, b); assert.deepEqual(Object.keys(m.found).sort(), ['x', 'y', 'z']); assert.equal(m.found.x.score, 100); assert.equal(m.missions.m1.best, 95); assert.equal(m.missions.m2.status, 'active', 'the job in hand is left alone'); assert.equal(m.missions.m3.step, 1, 'a half-played job can be picked up here'); assert.equal(m.missions.m4.best, 88);
  assert.equal(m.role, 'qaqc'); assert.deepEqual(m.learned, { t1: 1, t2: 1 }); assert.equal(m.xp.total, 300); assert.equal(m.xp.byRole.hse, 260); assert.equal(m.apps.finance.tasks.forecast.best, 80); assert.equal(m.apps.finance.tasks['pay-app'].best, 77); assert.equal(m.apps.safety.done.flha.score, 90); assert.equal(a.found.x.score, 40, 'inputs are untouched');
});
test('the score keeper\'s own records are united too', () => {
  const a = S({ role: 'hse', missions: { m: { done: 5, stars: 1, best: 60 } }, score: { log: [{ key: 'cost' }], tasks: { 'finance/forecast': 60 }, stats: { found: 4, people: { ray: 1 } }, days: [], today: { day: 1 } } }), b = S({ role: 'hse', missions: { m: { done: 9, stars: 3, best: 95 }, n: { done: 3, stars: 2 } }, score: { log: [], tasks: { 'finance/forecast': 90, 'bim/corridor-l4': 70 }, stats: { found: 2, people: { ife: 1 } }, days: [{ day: 1 }], today: null } });
  const m = mergeSaves(a, b); assert.deepEqual(m.score.tasks, { 'finance/forecast': 90, 'bim/corridor-l4': 70 }); assert.deepEqual(m.score.stats, { found: 4, people: { ray: 1, ife: 1 } }); assert.equal(m.score.days.length, 1); assert.equal(m.score.today.day, 1); assert.equal(m.missions.m.stars, 3); assert.equal(m.missions.n.done, 3);
});
test('a five minute start on a new phone does not bury a long career', () => {
  const local = S({ savedAt: 9000, role: 'hse', found: { n: { score: 80 } }, settings: { quality: 'low', region: 'us' } }), big = S({ role: 'vdc', time: { day: 6 }, kpi: { safety: 90, quality: 88, schedule: 80, cost: 75, team: 82 }, xp: { total: 2400, byRole: {} }, settings: { quality: 'high', region: 'ca' } });
  const r = reconcile(local, { rev: 'r9', savedAt: 8000, data: big }, {}); assert.equal(r.act, 'merge'); assert.equal(r.save.role, 'vdc'); assert.equal(r.save.kpi.safety, 90); assert.equal(r.save.found.n.score, 80); assert.equal(r.save.settings.quality, 'low');
  assert.equal(reconcile(null, { rev: 'r9', savedAt: 8000, data: big }, {}).save.settings.quality, 'auto'); assert.ok(weigh(big) > weigh(local));
});

test('a browser that refuses localStorage does not stop the module from loading', async () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'); // with site data blocked, even naming it throws
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError: access is denied for this document'); } });
  try { const m = await import('../src/systems/cloudsave.js?blocked=1'); assert.equal(m.default.id, 'cloudsave'); assert.equal(typeof m.reconcile, 'function'); } finally { if (was) Object.defineProperty(globalThis, 'localStorage', was); else delete globalThis.localStorage; }
});
