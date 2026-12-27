// The arithmetic behind the Safety tasks, against values worked by hand. Run: node --test tests/safety.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { CHART, GROSS, capacity, boomAngle, tipHeight, slingAngle, slingTension, padPressure } from '../src/apps/safety_lift.js';
import { topWidth, stripUsed, ladderReach } from '../src/apps/safety_excavation.js';
import { MATRIX, pressure } from '../src/apps/safety_icra.js';
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('load chart falls with radius and is read at the next longer radius', () => {
  for (let i = 1; i < CHART.length; i++) assert.ok(CHART[i][0] > CHART[i - 1][0] && CHART[i][1] < CHART[i - 1][1]);
  assert.equal(capacity(14), 8900); assert.equal(capacity(14.5), 8050); assert.equal(capacity(30), 0);
});
test('the plan is close to the chart limit and the fix is under 75 percent', () => {
  assert.equal(GROSS, 5200 + 420 + 380);
  near(GROSS / capacity(18), .98, .005); near(GROSS / capacity(14), .67, .005); assert.ok(GROSS / capacity(16) > .75);
});
test('boom geometry', () => { near(boomAngle(18) * 180 / Math.PI, 42.5, .5); near(tipHeight(14), 22.2, .1); });
test('sling tension is the load over legs times the sine of the angle', () => {
  const at = (deg) => { let lo = 1.8, hi = 20; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (slingAngle(m) * 180 / Math.PI < deg) lo = m; else hi = m; } return lo; };
  near(slingTension(at(30)), 5200, 5); near(slingTension(at(60)), 3002, 3); near(slingTension(at(45)), 3677, 4);
  assert.ok(slingTension(2.1) > 3200, 'short slings must overload'); assert.ok(slingTension(3.6) < 3200);
});
test('pad pressure in kPa', () => { near(padPressure(.6), 776.6, 1); near(padPressure(1.5), 124.3, .5); near(padPressure(1) / padPressure(2), 4, 1e-6); });
test('sloping to 1 to 1 does not fit the strip, a trench box does', () => {
  near(topWidth('slope', 1) - topWidth('slope', 0), 4.8, 1e-6); assert.ok(stripUsed('slope', 1, 1) > 8.6); assert.ok(stripUsed('box', 1, 1) < 8.6);
});
test('farthest walk to a ladder along 22 m', () => { assert.equal(ladderReach([]), Infinity); assert.equal(ladderReach([11]), 11); assert.equal(ladderReach([5, 17]), 6); assert.equal(ladderReach([17, 5]), 6); assert.equal(ladderReach([0, 22]), 11); });
test('precaution classes never drop as risk or dust goes up', () => {
  const n = { I: 1, II: 2, III: 3, IV: 4, V: 5 }; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { if (r) assert.ok(n[MATRIX[r][c]] >= n[MATRIX[r - 1][c]]); if (c) assert.ok(n[MATRIX[r][c]] >= n[MATRIX[r][c - 1]]); }
});
test('only a sealed, exhausted room with its ducts closed holds better than -2.5 Pa', () => {
  const best = { wall: 1, air: 1, neg: 1, door: 1 }; assert.ok(pressure(best) <= -2.5);
  assert.ok(pressure({ ...best, neg: undefined }) >= 0); assert.ok(pressure({ ...best, air: 0, wall: 0 }) > -2.5);
});
