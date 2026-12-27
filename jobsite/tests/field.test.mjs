// Field office rules: the sums and checkers behind each board, without a browser.   node --test tests/field.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
const at = (n) => import('../src/apps/field_' + n + '.js');

test('crane day: the published plan is clean, and each trap is caught', async () => {
  const { checkCrane, GOOD_DAY } = await at('crane'); const bad = (patch) => checkCrane({ ...GOOD_DAY, ...patch });
  assert.deepEqual(checkCrane(GOOD_DAY), []); assert.ok(bad({ glass: { lane: 'T', t: 840 } }).length, 'glass in the wind'); assert.ok(bad({ rebar: { ...GOOD_DAY.glass } }).length, 'two loads on one hook');
});
test('site logistics: the solution passes every rule and the street does not', async () => {
  const { checkSite, scoreSite, GOOD_SITE, START, ITEMS } = await at('laydown'); const good = checkSite(GOOD_SITE);
  assert.ok(good.every((r) => r.ok), JSON.stringify(good.filter((r) => !r.ok))); assert.ok(scoreSite(good, 0) === 100); assert.ok(checkSite(START).filter((r) => !r.ok).length > 5);
  for (const a of ITEMS) for (const b of ITEMS) if (a.id < b.id) { const p = START[a.id], q = START[b.id]; assert.ok(Math.abs(p.x - q.x) >= (a.w + b.w) / 2 || Math.abs(p.z - q.z) >= (a.d + b.d) / 2, `${a.id} and ${b.id} start on top of each other`); }
});
test('look-ahead: one good plan for each region, with and without the holiday', async () => {
  const { checkLook, GOOD_CA, START } = await at('lookahead'); assert.deepEqual(checkLook(GOOD_CA, 5), []); assert.deepEqual(checkLook(GOOD_CA, -1), []); assert.ok(checkLook(START, 5).length >= 10);
});
test('layout: strings A and B close, string C is 50 short', async () => { const { STRINGS, closes } = await at('layout'); assert.deepEqual(STRINGS.map(closes), [0, 0, -50]); });
test('pour 14: volume, and what truck spacing does to it', async () => {
  const { volume, simPour, NEED } = await at('pour'); assert.ok(Math.abs(volume(new Set(['stair', 'shaft', 'bay'])) - 209.94) < .05, String(volume(new Set(['stair', 'shaft', 'bay'])))); assert.equal(NEED, 210);
  const run = (space, trucks) => simPour({ space, trucks, order: 218 }); assert.ok(run(12, 8).end < 11.5 * 60, 'steady loop is done before the boom must fold'); assert.ok(run(20, 4).end > 14 * 60, 'thin loop runs into the afternoon'); assert.ok(run(8, 14).waitMax > 40 && run(8, 14).ageMax > 120, 'too many trucks queue on the street');
});
