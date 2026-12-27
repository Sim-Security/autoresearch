// What the clock says about pour 14.  node --test tests/pourday.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { sceneAt, FIRST, LATE } from '../src/machines/concrete_live.js';

test('nothing moves before half past four on Thursday', () => {
  assert.equal(sceneAt(1, 420).name, 'tuesday'); assert.equal(sceneAt(2, 1439).name, 'tuesday'); assert.equal(sceneAt(FIRST, 269).name, 'tuesday');
});
test('the first bays are in when the gate opens, three of them at 08:20, all six by 10:45', () => {
  const a = sceneAt(FIRST, 412); assert.equal(a.name, 'pour'); assert.equal(a.fill[0], 1); assert.ok(a.fill[1] > 0 && a.fill[1] < 1); assert.deepEqual(sceneAt(FIRST, 500).fill, [1, 1, 1, 0, 0, 0]); assert.deepEqual(sceneAt(FIRST, 645).fill, [1, 1, 1, 1, 1, 1]);
  let last = 0; for (let m = 270; m < 720; m++) { const s = sceneAt(FIRST, m), sum = s.fill.reduce((p, v) => p + v, 0); assert.ok(sum >= last, 'concrete never comes out again'); last = sum; }
});
test('from noon the slab is there for good, under blankets for a week', () => {
  assert.deepEqual([sceneAt(FIRST, 721).name, sceneAt(FIRST, 721).wet, sceneAt(FIRST, 721).covers], ['done', true, false]); assert.equal(sceneAt(4, 400).covers, true); assert.equal(sceneAt(30, 600).name, 'done'); assert.equal(sceneAt(30, 600).covers, false);
});
test('a cancelled pour happens on the next dry morning', () => { assert.equal(sceneAt(4, 600, LATE).name, 'tuesday'); assert.equal(sceneAt(LATE, 600, LATE).name, 'pour'); assert.equal(sceneAt(9, 600, LATE).name, 'done'); });
