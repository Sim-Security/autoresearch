// One tap must be one press: real touches on the big buttons, on dialogs and beside them.
//   node tools/play.mjs tests/taps.play.mjs --size 390x844 --query "skip=1&fresh=1&q=low"
export default async ({ page, sim, step, shot, log }) => {
  const ok = (name, c, v) => log((c ? 'PASS ' : 'FAIL ') + name, JSON.stringify(v ?? '')), wait = (ms) => page.waitForTimeout(ms);
  await sim(() => { window.__log = []; const S = window.__sim; S.bus.on('app:open', (a) => window.__log.push('open ' + (a?.id || a))); addEventListener('click', (e) => window.__log.push('click ' + (e.target.className || e.target.tagName)), false); });
  const st = () => sim(() => ({ app: window.__sim.ui.apps.current?.id || window.__sim.ui.apps.current || document.querySelector('.app')?.getAttribute('aria-label') || null, modals: document.querySelectorAll('.modal-wrap:not(.out)').length, log: window.__log.splice(0) }));
  const box = (sel, i = 0) => sim(([s, i]) => { const e = [...document.querySelectorAll(s)].filter((x) => x.offsetParent)[i], r = e?.getBoundingClientRect(); return r && { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }, [sel, i]);
  const finger = async (x, y, hold = 70) => { const c = await page.context().newCDPSession(page); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await wait(hold); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(500); await c.detach(); };
  await step(20);
  const tab = await box('[data-k=tablet]'); await finger(tab.x, tab.y); let s = await st(); ok('Tablet opens the tablet home and stays there', /home|tablet/i.test(String(s.app)) && !s.log.some((l) => /career/.test(l)), s); await shot('tablet');
  const tile = await sim(() => { const b = [...document.querySelectorAll('.app button')].find((x) => /drawings/i.test(x.textContent) && x.offsetParent); b?.scrollIntoView({ block: 'center' }); const r = b?.getBoundingClientRect(); return r && { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  if (tile) { await finger(tile.x, tile.y); s = await st(); ok('a tile opens its app', /drawing/i.test(String(s.app)), s); }
  await sim(() => { window.__sim.ui.apps.open('settings'); }); await wait(300); const x = await box('.app [aria-label^=Close], .app [aria-label=Back]'); await st();
  await sim(() => { window.__m = window.__sim.ui.modal({ title: 'Leave this?', body: 'Tap beside me.' }); }); await wait(700); if (x) { await finger(x.x, x.y, 120); s = await st(); ok('a tap beside a dialog closes the dialog only', s.modals === 0 && /setting/i.test(String(s.app)), s); }
  await sim(() => { window.__v = undefined; window.__sim.ui.modal({ title: 'Answer', body: 'Yes or no', actions: [{ label: 'Yes', value: 'yes' }] }).promise.then((v) => { window.__v = v; }); }); await wait(700); const yes = await box('.modal-wrap:not(.out) .modal-actions .btn'); await finger(yes.x, yes.y); ok('a dialog button still works with a finger', (await sim(() => window.__v)) === 'yes', await st());
  // a question that comes up under a finger that is already on its way down is not answered by it
  await sim(() => { window.__sim.ui.apps.close(); window.__v = 'none'; }); await wait(1200); await sim(() => { window.__sim.ui.modal({ title: 'Answer', body: 'Yes or no', actions: [{ label: 'Yes', value: 'yes' }] }).promise.then((v) => { window.__v = v; }); }); await finger(yes.x, yes.y, 30); ok('a tap already on its way is not an answer', (await sim(() => window.__v)) === 'none', await st());
  await finger(yes.x, yes.y); ok('the next tap is', (await sim(() => window.__v)) === 'yes', await st());
  for (const a of ['rfi', 'submittals']) { await sim((a) => window.__sim.ui.apps.open(a), a); await wait(700); const over = await sim(() => [...document.querySelectorAll('.app .tt,.app .rs')].filter((e) => e.offsetParent && getComputedStyle(e).position === 'absolute').length); ok(a + ': the title screen styles stay out', over === 0, over); await shot(a); }
  ok('no errors', !(await sim(() => window.__sim.errors.length)), await sim(() => window.__sim.errors));
};
