// Inspection rules without a browser: marking, place names, back-check outcomes and the list of visible repairs.   node --test tests/inspect.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
import { mark, locate, areaAt, AREAS } from '../src/systems/inspect_rules.js'; import { agreed, fixState, visibleFix } from '../src/systems/inspect.js'; import { FIXES, AGREED } from '../src/systems/inspect_fixes.js';
const src = path.resolve(import.meta.dirname, '../src'), read = (d) => fs.readdirSync(path.join(src, d)).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(src, d, f), 'utf8')).join('\n');
const item = (o) => ({ id: 'x', title: 'Thing', kind: 'hazard', category: 'safety', severity: 2, trade: 'concrete', action: 'conversation', fix: 'Clean the edge.', ...o }), full = (d, o = {}) => ({ what: { ok: true }, action: d.action, trade: d.trade, sev: d.severity, ...o });

test('stopping work for danger is never marked down', () => {
  for (const severity of [2, 3]) for (const action of ['conversation', 'observation', 'punch', 'hold']) { const d = item({ severity, action }), r = mark(d, full(d, { action: 'stop-work' })); assert.equal(r.score, 100); assert.equal(r.slip, null); assert.ok(r.safeSide); assert.ok(!r.fx.some(([k, n]) => k === 'team' && n < 0)); }
  for (const category of ['safety', 'infection-control']) { const d = item({ kind: 'deficiency', category, severity: 1, action: 'observation' }), r = mark(d, full(d, { action: 'stop-work' })); assert.equal(r.slip, null, category); assert.ok(r.score >= 80, category + ' ' + r.score); }
});
test('stopping work for a small quality item or for good work still costs something', () => {
  const q = item({ kind: 'deficiency', category: 'quality', severity: 1, action: 'punch' }), r = mark(q, full(q, { action: 'stop-work' })); assert.equal(r.slip, 'needless-stop'); assert.ok(r.score <= 65);
  const g = item({ kind: 'good', severity: 1, action: 'praise' }), s = mark(g, full(g, { action: 'stop-work' })); assert.equal(s.slip, 'needless-stop'); assert.ok(s.fx.some(([k, n]) => k === 'team' && n < 0));
});
test('leaving a deadly thing running is never a good report', () => { const d = item({ severity: 3, action: 'stop-work' }), r = mark(d, full(d, { action: 'punch' })); assert.equal(r.slip, 'missed-stop'); assert.ok(r.score <= 50); });
test('outside, every named place has a name, and the three metres in front of an edge belong to it', () => {
  assert.equal(locate(68.85, .2, 64.9).text, 'Pedestrian gate'); assert.equal(locate(75, .2, 59).key, 'trailers'); for (const a of AREAS) assert.ok(a.key && a.name, JSON.stringify(a));
  for (const [x, y, z, key] of [[24, 6, -20, 'icra'], [60, .1, 18, 'structure']]) { const a = areaAt(x, y, z); assert.ok(a, `${x} ${z} has no name`); if (key === 'icra') assert.equal(a.key, key); }
  assert.match(locate(20, 13.1, 12).text, /^Level 4, grid/);
});
test('back-check: hazards are never hidden behind a finish, and what is agreed is a repair', () => {
  for (let i = 0; i < 200; i++) for (const o of [{ kind: 'hazard' }, { kind: 'hazard', category: 'housekeeping', trade: 'electrical' }]) for (let r = 0; r < 3; r++) { const f = fixState(item({ id: 'h' + i, ...o }), r); assert.notEqual(f.bad, 'covered'); assert.ok(!/shade/i.test(JSON.stringify(f)), 'h' + i); }
  assert.equal(agreed(item({ fix: 'Stop cutting. Move the saw outside the barrier and vacuum the corridor.' })), 'Move the saw outside the barrier and vacuum the corridor.'); assert.ok(agreed(item({ fix: 'Clean it.' })));
});
test('a repair shows only when it was really made', () => {
  let good = 0, bad = 0; for (let i = 0; i < 300; i++) { const d = item({ id: 'r' + i, kind: 'deficiency', category: 'quality' }), s = fixState(d, 0), v = visibleFix(d, { st: 'ready', round: 0 }); if (s.bad === 'untouched' || s.bad === 'half') { bad++; assert.equal(v, false); } else { good++; assert.equal(v, true); } assert.equal(visibleFix(d, { st: 'open', round: 0 }), false); }
  assert.ok(good && bad); assert.equal(visibleFix(item({ kind: 'good' }), { st: 'closed' }), false);
});
test('what was agreed: written lines belong to real items and read like one', () => {
  const world = read('world') + read('machines') + read('systems'); for (const [id, t] of Object.entries(AGREED)) { assert.ok(world.includes(`'${id}'`), id + ' is not in the world'); assert.match(t, /^[A-Z].{15,150}[.]$/s, id); assert.ok(!t.includes('\u2014')); }
  assert.match(agreed({ id: 'str-hoistway-l5', fix: 'Keep people back.' }), /mid rail/);
});
test('every visible repair belongs to an item in the world, with boxes the right way round', () => {
  const world = read('world') + read('machines') + read('systems'); assert.ok(Object.keys(FIXES).length > 180);
  for (const [id, f] of Object.entries(FIXES)) { assert.ok(world.includes(`'${id}'`), id + ' is not in the world'); for (const c of f.cut || []) assert.ok(c[0] < c[1] && c[2] < c[3] && c[4] < c[5], `${id} cut ${c}`); for (const c of f.add || []) assert.ok(c[1] < c[2] && c[3] < c[4] && c[5] < c[6], `${id} add ${c}`); }
});
