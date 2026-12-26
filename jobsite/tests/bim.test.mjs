// Model & clash engine: the raw model must clash where intended, the signed-off model must be clean, and the corridor puzzle must be solvable by reasoning.
import test from 'node:test'; import assert from 'node:assert/strict';
import M, { drainAff } from '../src/apps/bim_l4_model.js';
import * as C from '../src/apps/bim_clash.js';
import { CORRIDOR_SET, ADVICE } from '../src/apps/bim_tasks_a.js';
import { ACCESS_SET } from '../src/apps/bim_tasks_b.js';
const ALL = ['hard', 'clearance', 'access']; const pick = (ids) => Object.fromEntries(Object.entries(C.preEdits(M)).filter(([k]) => ids.includes(k)));
const text = (l) => C.groupClashes(l, M).map((g) => `${g.key} n${g.n} ${Math.round((g.worst.depth ?? -g.worst.gap) * 1000)}`).join('; ');
test('segment and box maths', () => {
  const c = (a, b, r) => ({ t: 'c', a, b, r }), I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], b = (c0, h) => ({ t: 'b', c: c0, u: I, h });
  assert.ok(Math.abs(C.separation(c([0, 0, 0], [10, 0, 0], .1), c([5, 1, -5], [5, 1, 5], .2)).s - .7) < 1e-6);
  assert.ok(Math.abs(C.separation(c([0, 1, 0], [10, 1, 0], .1), b([5, 0, 0], [1, .5, 1])).s - .4) < 1e-4);
  assert.ok(Math.abs(C.separation(b([0, 0, 0], [1, 1, 1]), b([3, 0, 0], [1, 1, 1])).s - 1) < 1e-6); assert.ok(Math.abs(C.separation(b([0, 0, 0], [1, 1, 1]), b([1.8, 0, 0], [1, 1, 1])).s + .2) < 1e-6);
  assert.ok(Math.abs(C.separation(b([0, 0, 0], [1, 1, 1]), b([3, 3, 0], [1, 1, 1])).s - Math.SQRT2) < 1e-3);
});
test('signed-off model is clean for hard, 25 mm and access rules', () => { const l = C.runClash(M, {}, { types: ALL }); assert.equal(l.length, 0, text(l)); });
test('raw model carries the RFI-0412 fight', () => { const k = C.groupClashes(C.runClash(M, C.preEdits(M), {}), M).map((g) => g.key); for (const x of ['h:SAN-1|SA-1', 'h:SA-1|CT-1', 'h:SH|HWS', 'h:LT|CB-1', 'h:ST-B4|VAV-B', 'h:SN-A|EA-1']) assert.ok(k.includes(x), x + ' missing in ' + k); });
test('insulation is what makes the tray clash with the duct', () => { const e = C.preEdits(M); assert.ok(C.between(M, e, 'SA-1', 'CT-1').s < -.01); assert.ok(C.between(M, e, 'SA-1', 'CT-1', true).s > 0); });
test('drain falls 1 in 100', () => { assert.equal(drainAff(7) - drainAff(17), 100); });
test('trade advice solves the corridor', () => { const e = pick(CORRIDOR_SET); for (const id of Object.keys(ADVICE)) delete e[id]; assert.equal(C.runClash(M, e, { types: ['hard', 'clearance'] }).length, 0); });
test('priority-order slides solve the corridor without advice', () => {
  const e = pick(CORRIDOR_SET); const go = (id, ax, s, n = 1) => { for (let i = 0; i < n; i++) { const r = C.slideClear(M, e, id, ax, s); assert.ok(r, id + ' cannot slide'); e[id] = { ...e[id], [['dx', 'dy', 'dz'][ax]]: r.off }; } };
  go('SAN-1', 2, -1); go('SA-1', 2, 1, 2); go('EA-1', 2, 1); go('VAV-B', 0, -1); go('SB-A', 1, -1); go('SB-B', 1, -1); go('FP-1', 1, -1); go('HWS', 2, 1); go('CT-1', 1, -1); let hard = C.runClash(M, e, {}); if (hard.some((c) => c.id.includes('CB-1'))) go('CB-1', 1, 1); hard = C.runClash(M, e, {}); assert.equal(hard.length, 0, text(hard) + ' ' + JSON.stringify(e));
});
test('access set has six findings', () => { const l = C.groupClashes(C.runClash(M, ACCESS_SET, { types: ['access'] }), M); assert.equal(C.runClash(M, ACCESS_SET, {}).length, 0, text(C.runClash(M, ACCESS_SET, {}))); assert.ok(l.length >= 6, text(l)); });
test('a duct hung 90 mm low hits the uninstalled branch pipes', () => { const e = { 'SA-1': { jogs: [{ x0: 18, x1: 30, dy: -.09, dz: 0 }] } }; const l = C.runClash(M, e, {}); assert.ok(l.length >= 6, text(l)); });
