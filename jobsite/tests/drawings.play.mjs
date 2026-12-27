// Plays all four drawing tasks to completion with real taps on the sheet and real buttons.
export default async ({ page, sim, log, shot, step }) => {
  const ok = (name, c, v) => { log((c ? 'PASS ' : 'FAIL ') + name, v === undefined ? '' : JSON.stringify(v)); if (!c) throw new Error(name); };
  const wait = (ms) => page.waitForTimeout(ms);
  await sim(() => { const S = window.__sim; S.done = {}; S.bus.on('app:task', (e) => { S.done[e.app + '/' + e.task] = e.score; }); S.ui.apps.open('drawings', { sheet: 'G-001' }); });
  const inst = (fn, arg) => page.evaluate(([f, a]) => { const I = window.__sim.drawings.open; return new Function('I', 'a', 'return (' + f + ')(I, a)')(I, a); }, [fn.toString(), arg]);
  // tap a point given in sheet millimetres; zoom there first so a thumb could really hit it
  const tapAt = async (x, y, zoom = 60) => { await wait(330); const p = await inst((I, [x2, y2, z]) => { I.view.go([x2 - z / 2, y2 - z / 2, z, z], { jump: true }); const r = I.view.host.getBoundingClientRect(), q = I.view.toPx(x2, y2); return [q[0] + r.left, q[1] + r.top]; }, [x, y, zoom]); await page.mouse.click(p[0], p[1]); await wait(60); };
  const text = () => page.locator('.dw-panel').innerText(); const btn = async (t) => { const b = page.locator('.dw-panel button', { hasText: t }).first(); await b.scrollIntoViewIfNeeded(); await b.click(); await wait(80); };
  const M = (x, z) => [62 + x * 10, 52 + z * 10]; const D = await page.evaluate(async () => { const m = await import('/src/apps/drawings.js'), d = m.DRAWING_DATA; return { hunt: d.HUNT.map((h) => ({ sheet: h.sheet, hit: h.hit })), changes: d.CHANGES.map((c) => ({ hit: c.hit, opts: c.opts, title: c.title })), field: d.FIELD.map((f) => ({ first: f.first, sheet: f.sheet, steps: f.steps })), doors: d.northDoors().map((q) => [q.c[0] + q.nn[0] * q.s * .3, q.c[1] + q.nn[1] * q.s * .3]) }; }).catch((e) => { log('import', String(e)); return null; });
  ok('task data loads', !!D && D.hunt.length === 8 && D.changes.length === 6 && D.doors.length === 14, D && [D.hunt.length, D.changes.length, D.doors.length]);
  const mid = (b) => [b.x + b.w / 2, b.y + b.h / 2];

  // links: tap the index row, then a section mark, then Back
  await tapAt(560, 43 + 4 * 11.2, 120); ok('index row opens A-103', (await inst((I) => I.sheet)) === 'A-103'); await tapAt(...M(34.9, 34.7)); ok('section mark jumps to A-311', (await inst((I) => I.sheet)) === 'A-311'); await page.click('.app-bar .icon-btn[aria-label="Back"]'); ok('back returns', (await inst((I) => I.sheet)) === 'A-103');
  // measure a known bay
  await page.click('.dw-bar button:has-text("Measure")'); await tapAt(...M(26.9, 10.1), 160); await tapAt(...M(26.9, -.2), 160); ok('measure snaps to 10.30 m', /10\.3 m/.test(await text()), (await text()).slice(0, 60)); await shot('dw-measure'); await page.click('.dw-bar button:has-text("Measure")');

  // 1. treasure hunt, with one wrong tap to see the coaching
  await inst((I) => I.startTask('read-plan')); await page.click('.dw-panel button:has-text("Open the sheets")'); await page.click('.dw-sheet:has-text("S-104")'); await tapAt(...M(18, 18)); ok('wrong column is named', /C-3/.test(await text())); await shot('dw-hunt-wrong');
  for (let i = 0; i < 8; i++) { const h = D.hunt[i]; await inst((I, id) => I.show(id), h.sheet); await wait(60); await tapAt(...mid(h.hit), 90); const t = await text(); ok('question ' + (i + 1), /Next question|See your score/.test(t), t.slice(0, 70)); if (i === 5) await shot('dw-hunt-right'); await btn(i < 7 ? 'Next question' : 'See your score'); }
  ok('read-plan done', (await sim(() => window.__sim.done['drawings/read-plan'])) > 85, await sim(() => window.__sim.done)); await shot('dw-hunt-done');

  // 2. revision compare
  await inst((I) => I.startTask('compare-rev')); await wait(500); await shot('dw-compare-start');
  for (let i = 0; i < 6; i++) { const c = D.changes[i]; await tapAt(...mid(c.hit), 110); if (i === 0 || i === 5) await shot('dw-change-' + i); const names = await page.evaluate((o) => o.map(([k, v]) => [window.__sim.cfg.TRADES[k], v]), c.opts); for (const [n, v] of names) if (v) await btn(n); await btn('Notify them'); ok('change ' + (i + 1), /Keep looking|Issue the revision/.test(await text()), c.title); await btn(i < 5 ? 'Keep looking' : 'Issue the revision'); }
  await btn('Email everyone'); ok('bad distribution is explained', /which line is theirs/.test(await text())); await btn('Pull the old prints'); ok('compare-rev done', (await sim(() => window.__sim.done['drawings/compare-rev'])) >= 90, await sim(() => window.__sim.done)); await shot('dw-compare-done');

  // 3. takeoff
  await inst((I) => I.startTask('takeoff')); for (const d of D.doors) await tapAt(...M(...d), 150); await shot('dw-doors'); await btn('Check the count'); ok('14 doors', /14 doors/.test(await text()), (await text()).slice(0, 120)); await btn('On to drywall');
  await tapAt(...M(26.9, 10.1), 130); await tapAt(...M(26.9, -.2), 130); await btn('Check it'); ok('height is questioned', /A-501/.test(await text())); await btn('See P2 on A-501'); ok('jumps to P2', (await inst((I) => I.sheet)) === 'A-501'); await shot('dw-p2'); await btn('Back to A-103'); await btn('4.20'); const f = page.locator('.dw-field'); await f.nth(1).locator('button', { hasText: '2' }).click(); await f.nth(2).locator('button', { hasText: '2' }).click(); await shot('dw-drywall'); await btn('Check it'); ok('drywall area', /173 m/.test(await text()), (await text()).slice(0, 120)); await btn('On to ductwork');
  await tapAt(...M(36.25, 14.5), 200); await tapAt(...M(36.25, 11), 200); await tapAt(...M(20.25, 11), 200); await inst((I) => I.view.go([62 + 185, 52 + 85, 215, 85], { jump: true })); await shot('dw-duct'); await btn('Check it'); ok('duct length', /19\.5 m on centreline/.test(await text())); await btn('On to concrete');
  for (const q of [[34.8, -.5], [54.5, -.5], [54.5, 36.5], [34.8, 36.5]]) await tapAt(...M(...q), 260); await btn('300'); await btn('Deduct Mechanical shaft'); await btn('Deduct Stair B'); await inst((I) => I.view.go([62 + 325, 52 - 12, 236, 390], { jump: true })); await shot('dw-pour'); await btn('Check it'); ok('volume', /212 m|211 m/.test(await text()), (await text()).slice(0, 60)); await btn('Order 250'); await btn('Book 210 with a balance'); ok('takeoff done', (await sim(() => window.__sim.done['drawings/takeoff'])) > 80, await sim(() => window.__sim.done)); await shot('dw-takeoff-done');

  // 4. redlines
  await inst((I) => I.startTask('redline')); const first = { mark: 'Mark it on', raise: 'Send it back', submittal: 'Send it to submittals' };
  for (let i = 0; i < D.field.length; i++) { const n = D.field[i]; await btn(first[n.first]); if (n.first === 'mark') { await wait(400); for (const s of n.steps) { await btn({ del: 'Red', add: 'Green', note: 'Blue' }[s.pen]); if (s.pen === 'note') { if (i === 0) await btn(s.opts.find((o) => o[1])[0]); if (i === 0) await shot('dw-redline-note'); await btn(s.opts.find((o) => !o[1])[0]); } else await tapAt(...M(...s.at), 120); } } const t = await text(); ok('field note ' + (i + 1), /Next note|See your score/.test(t), t.slice(0, 60)); if (i === 0 || i === 2) { await wait(200); await shot('dw-redline-' + i); } await btn(i < 4 ? 'Next note' : 'See your score'); }
  ok('redline done', (await sim(() => window.__sim.done['drawings/redline'])) > 80, await sim(() => window.__sim.done)); await shot('dw-redline-done');

  // pinch and drag do not count as taps
  const s0 = await inst((I) => I.view.view.s); const box = await page.locator('.dw-stage').boundingBox(); await page.mouse.move(box.x + 150, box.y + 150); await page.mouse.wheel(0, -400); await wait(80); ok('wheel zooms', (await inst((I) => I.view.view.s)) > s0); await step(2);
  await sim(() => window.__sim.ui.apps.close()); ok('closes cleanly', (await sim(() => window.__sim.ui.openApp)) === null);
};
