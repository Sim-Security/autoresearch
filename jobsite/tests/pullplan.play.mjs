// Plays all four pull plan boards to the end with real taps, swipes, drags and a pinch, the way a person on a phone would.
//   node tools/play.mjs tests/pullplan.play.mjs --size 390x844 --query "skip=1&fresh=1&q=low&only=pullplan,home" --out DIR   (BOARD=takt plays one board only)
import { PPC, TAKT } from '../src/apps/pullplan.js';
const WALL = { above: 29, grid: 27, paint: 25, tape: 21, board: 18, insul: 17, inwall: 16, mgtest: 15, lv: 14, elec: 10, plumb: 11, gas: 11, backing: 10, studs: 6, sprk: 6, enclose: 13, duct: 2 };
const only = process.env.BOARD, plays = (id) => !only || only === id;
export default async ({ page, sim, shot: snap, log }) => {
  const shot = async (n) => { await page.waitForTimeout(260); await snap(n); };
  const ok = (name, c, v = '') => { log((c ? 'PASS ' : 'FAIL ') + name, v === '' ? '' : JSON.stringify(v)); if (!c) throw new Error(name); };
  const cdp = await page.context().newCDPSession(page), wait = (ms) => page.waitForTimeout(ms), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const boxOf = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'center', inline: 'nearest' }); const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; }, sel);
  const tap = async (sel) => { const b = await boxOf(sel); if (!b) throw new Error('nothing to tap: ' + sel); await page.touchscreen.tap(b.cx, b.cy); await wait(60); };
  const drag = async (from, to, steps = 8) => { await touch('touchStart', [from]); for (let i = 1; i <= steps; i++) await touch('touchMove', [[from[0] + (to[0] - from[0]) * i / steps, from[1] + (to[1] - from[1]) * i / steps]]); };
  const drop = async () => { await touch('touchEnd', []); await wait(60); };
  const text = (sel) => page.evaluate((s) => document.querySelector(s)?.textContent || '', sel), count = (sel) => page.evaluate((s) => document.querySelectorAll(s).length, sel);
  const small = () => page.evaluate(() => { const bad = new Set(); for (const e of document.querySelectorAll('.app-pullplan *')) { if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 13) bad.add(e.className + ':' + f); } for (const b of document.querySelectorAll('.app-pullplan button')) { const r = b.getBoundingClientRect(); if (r.width && r.height < 43.5) bad.add('short button ' + (b.className || b.textContent) + ' ' + Math.round(r.height)); } if (document.documentElement.scrollWidth > innerWidth) bad.add('page scrolls sideways'); return [...bad]; });
  const results = {}; await sim(() => { window.__done = []; window.__ev = []; for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'click']) addEventListener(t, (e) => { window.__ev.push(`${t} ${Math.round(e.clientX)},${Math.round(e.clientY)} ${e.target.className || e.target.tagName}`); window.__ev.splice(0, window.__ev.length - 8); }, true); window.__sim.bus.on('app:task', (e) => window.__done.push(e)); });
  const begin = async (id) => { await sim((id) => window.__sim.ui.apps.open('pullplan', { task: id }), id); await tap('[data-act=begin]'); await wait(100); }, finished = async (id) => { const e = await sim(() => window.__done.at(-1)); ok(id + ' reports its score', e?.app === 'pullplan' && e.task === id, { score: e?.score }); results[id] = e.score; await shot(id + '-result'); ok(id + ' result: type and targets', !(await small()).length, await small()); };

  /* index */
  await sim(() => window.__sim.ui.apps.open('pullplan')); ok('index lists four boards', (await count('.pp-row')) === 4); ok('index: type and targets', !(await small()).length, await small()); await shot('index');

  /* 1. pull plan */
  if (plays('pull-l3')) {
  await begin('pull-l3'); const dayPx = () => page.evaluate(() => parseFloat(document.querySelector('.pp-lane').style.width) / 30);
  const pin = async (id, day) => { // drag from the tray, scrolling the wall by holding near its edge when the day is out of view
    await page.evaluate((id) => document.querySelector(`.pp-tray [data-st=${id}]`).scrollIntoView({ inline: 'center', block: 'center' }), id); await wait(60); const s = await boxOf(`.pp-tray [data-st=${id}]`), v = await boxOf('.pp-view'), wide = await page.evaluate(() => !!document.querySelector('.pp-root.wide')), cy = v.y + v.h / 2 + 20;
    await drag([s.cx, s.cy], wide ? [s.cx - 60, s.cy] : [s.cx, s.cy - 60], 4); let x = v.x + v.w / 2; await touch('touchMove', [[x, cy]]);
    for (let n = 0; n < 200; n++) { await wait(45); const at = await page.evaluate(() => { const g = document.querySelector('.pp-snap'), m = new DOMMatrix(getComputedStyle(document.querySelector('.pp-view .pp-in')).transform); return { day: Math.round(parseFloat(g.style.left) / (parseFloat(document.querySelector('.pp-lane').style.width) / 30)), off: -m.m41 }; }); if (at.day === day) break; const cw = await dayPx(), want = x + (day - at.day) * cw, lo = v.x + 38, hi = v.x + v.w - 38; if (want > lo && want < hi) { x = want; await touch('touchMove', [[x, cy]]); } else { x = want <= lo ? v.x + 12 : v.x + v.w - 12; await touch('touchMove', [[x, cy]]); await wait(120); x = v.x + v.w / 2; await touch('touchMove', [[x, cy]]); } }
    if (id === 'board') await shot('pull-drag'); await drop();
  };
  const at = (id) => sim((id) => window.__sim.state.get('apps.pullplan.wip')['pull-l3'].pos[id], id);
  await tap('[data-act=hint]'); ok('Noor points at the first sticky', /flag/.test(await text('.pp-voice'))); await tap('[data-act=close]');
  for (const id of ['above', 'grid', 'paint', 'tape', 'board']) { await pin(id, WALL[id]); ok('pinned ' + id, (await at(id)) === WALL[id], await at(id)); } await shot('pull-mid');
  await sim(() => window.__sim.ui.apps.close()); await wait(120); await drag([200, 300], [240, 340], 3); await drop(); await wait(900); await sim(() => window.__sim.ui.apps.open('pullplan', { task: 'pull-l3' })); ok('leaving keeps the wall', /Carry on/.test(await text('[data-act=begin]')) && (await count('[data-act=restart]')) === 1); await tap('[data-act=begin]'); await wait(150); ok('resumes with five stickies up', (await count('.pp-view [data-st]')) === 5, await count('.pp-view [data-st]'));
  await tap('[data-act=walk]'); ok('cannot walk with stickies in hand', /in your hand/.test(await text('.pp-voice')));
  await sim(() => document.querySelector('.pp-view [data-st=board]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))); await wait(350); ok('card opens with three open needs', (await count('[data-find]')) === 3); await shot('pull-card');
  for (const need of ['inwall', 'insul', 'enclose']) { await tap(`[data-find=${need}]`); if (need === 'inwall') { await tap('.pp-offer:not([data-right])'); ok('a wrong giver explains why', /X-ray/.test(await text('.pp-sheet'))); await shot('pull-find'); } await tap('.pp-offer[data-right]'); await tap('[data-act=close]'); await sim(() => document.querySelector('.pp-view [data-st=board]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))); await wait(320); }
  await tap('[data-act=close]'); await pin('inwall', WALL.inwall); await sim(() => document.querySelector('.pp-view [data-st=inwall]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))); await wait(320); await tap('[data-find=mgtest]'); await tap('.pp-offer[data-right]'); await tap('[data-act=close]'); ok('all four missing stickies found', (await sim(() => window.__sim.state.get('apps.pullplan.wip')['pull-l3'].found.length)) === 4);
  for (const id of ['studs', 'gas', 'mgtest', 'elec', 'lv', 'plumb', 'backing', 'insul', 'enclose', 'duct']) await pin(id, WALL[id]); await pin('sprk', 1); ok('sprinkler before duct is called out', /Ben/.test(await text('.pp-voice')), await text('.pp-voice')); await shot('pull-late');
  await tap('[data-act=walk]'); ok('the walk lists what is broken', /to fix/.test(await text('.pp-sheet'))); await shot('pull-walk'); await tap('.pp-offer'); await wait(320); for (let i = 0; i < 5; i++) await tap('[data-act=later]'); ok('nudged into place', (await at('sprk')) === 6, await at('sprk')); await tap('[data-act=close]');
  const v = await boxOf('.pp-view'), w0 = await dayPx(); await touch('touchStart', [[v.cx - 30, v.y + 8], [v.cx + 30, v.y + 8]]); for (let i = 1; i <= 6; i++) await touch('touchMove', [[v.cx - 30 + i * 3, v.y + 8], [v.cx + 30 - i * 3, v.y + 8]]); await touch('touchEnd', []); ok('pinch zooms out', (await dayPx()) < w0 * .8, [w0, await dayPx()]); await wait(80); await shot('pull-overview'); ok('pull: type and targets', !(await small()).length, await small());
  await tap('[data-act=walk]'); ok('asks where the spare goes', /to spare/.test(await text('.pp-sheet'))); await tap('[data-buf=gate]'); await wait(2600); await shot('pull-commit'); await wait(3200); await finished('pull-l3');
  }

  /* 2. constraints */
  if (plays('constraints')) {
  await begin('constraints'); const lines = [0, -1, 1, 3, -1, 5, 4, 1];
  for (let i = 0; i < lines.length; i++) { if (i === 0) { await tap('[data-line="1"]'); ok('a ready line is refused', /ready/.test(await text('.pp-voice'))); } if (lines[i] < 0) await tap('[data-act=clear]'); else { await tap(`[data-line="${lines[i]}"]`); if (i === 0) { await shot('cons-owner'); ok('owner: type and targets', !(await small()).length, await small()); } await tap('[data-own="2"]'); if (i === 0) await shot('cons-date'); await tap('[data-date="2"]'); if (i === 0) await shot('cons-log'); } await tap(i < lines.length - 1 ? '[data-act=next]' : '[data-act=friday]'); }
  for (let i = 0; i < 5; i++) { if (i === 1) { await tap('[data-rel=go]'); ok('overcommitting is explained', /Better/.test(await text('.pp-fixnote'))); await shot('cons-friday'); } else await tap('[data-rel][data-right]'); await tap('[data-act=reln]'); }
  await shot('cons-table'); await tap('[data-act=done]'); await finished('constraints');
  }

  /* 3. weekly plan */
  if (plays('weekly-ppc')) {
  await begin('weekly-ppc');
  for (const [i, p] of PPC.promises.entries()) { if (i === 1) { await tap('[data-mark="1"]'); ok('basically done is not done', /not kept/.test(await text('.pp-fixnote'))); await shot('ppc-wrong'); await tap('[data-act=nextp]'); continue; } if (i === 2) { const b = await boxOf('.swipe'); await drag([b.cx, b.cy], [b.cx + 70, b.cy]); await shot('ppc-swipe'); await touch('touchMove', [[b.cx + 130, b.cy]]); await drop(); } else await tap(`[data-mark="${p.done ? 1 : 0}"]`); await wait(560); }
  ok('all twelve scored', (await count('.pp-boxes .ok')) === 7 && (await count('.pp-boxes .no')) === 5); for (const k of '7k12k5') await tap(k === 'k' ? '[data-key=ok]' : `[data-key="${k}"]`); await shot('ppc-calc'); await tap('[data-key="8"]'); ok('calc: type and targets', !(await small()).length, await small()); await tap('[data-key=ok]');
  for (let i = 0; i < 5; i++) { for (let k = 0; k < 3; k++) await tap('[data-act=why]'); if (i === 0) await shot('ppc-why'); await tap('[data-reason][data-right]'); await tap('[data-act=nextm]'); }
  await shot('ppc-pattern'); await tap('[data-bar=mat]'); await wait(500); await tap('[data-sort="2"]'); await wait(450); await tap('[data-sort="4"]'); await wait(450); await shot('ppc-sort'); ok('pattern: type and targets', !(await small()).length, await small()); await tap('.pp-more .pp-offer[data-right]'); await tap('.pp-more .pp-offer[data-right]'); await tap('[data-act=done]'); await finished('weekly-ppc');
  }

  /* 4. takt */
  if (plays('takt')) {
  await begin('takt'); const move = async (id, w, snap) => { const a = await boxOf(`[data-pk=${id}]`), b = await boxOf(`[data-wagon="${w}"]`); await drag([a.cx, a.cy], [b.cx, a.cy - 10]); if (snap) await shot(snap); await drop(); };
  await tap('[data-act=run]'); await wait(1000); await shot('takt-stacked'); await wait(2600); ok('running it broken shows two crews', /two crews/.test(await text('.pp-voice')), await text('.pp-voice')); await tap('[data-takt="4"]'); await move('board', 3); ok('board before inspection is refused', (await sim(() => window.__sim.state.get('apps.pullplan.wip').takt.bumps)) === 1, await text('.pp-voice'));
  for (const [id, w] of [['tape', 7], ['sprk', 2], ['dins', 3], ['back', 4], ['elec', 4], ['plumb', 5]]) await move(id, w, id === 'elec' ? 'takt-drag' : null); await shot('takt-level'); ok('takt: type and targets', !(await small()).length, await small()); ok('level at 52 days', /52/.test(await text('.pp-field.green')) && !(await count('.pp-wagon.over')), await text('.pp-strip'));
  await tap('[data-act=run]'); ok('the train is running', await page.evaluate(() => document.querySelector('[data-act=run]').disabled), await page.evaluate(() => window.__ev)); await page.waitForSelector('[data-fix]', { timeout: 15000 }); await shot('takt-trouble'); await tap('[data-fix=fix]'); await tap('[data-act=done]'); await finished('takt');

  }

  await tap('[data-act=boards]'); await shot('index-done'); ok('index shows the scores', (await count('.pp-score')) === (only ? 1 : 4), results); ok('nothing left half done', (await sim(() => Object.keys(window.__sim.state.get('apps.pullplan.wip')).length)) === 0); await sim(() => window.__sim.ui.apps.close()); void TAKT;
};
