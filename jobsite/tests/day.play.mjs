// The site day: toolbox talk, walk, coordination, wrap-up, the daily report, and the next morning.
// node tools/play.mjs tests/day.play.mjs --query "skip=1&fresh=1&q=low&daily=1&only=structure,npc,machines,score,inspect,missions,hud,map" --size 844x390 --out DIR
export default async ({ page, step, shot, log }) => {
  let bad = 0; const ok = (name, c, v) => { if (!c) bad++; log((c ? 'PASS ' : 'FAIL ') + name, v === undefined ? '' : JSON.stringify(v)); };
  const S = (body, arg) => page.evaluate(([b, x]) => new Function('S', 'x', b)(window.__sim, x), [body, arg]), wait = (ms) => page.waitForTimeout(ms);
  const click = (sel) => page.evaluate((s) => { const e = [...document.querySelectorAll('.modal-wrap:not(.out) ' + s)].pop(); if (!e) return false; e.click(); return true; }, sel);
  const until = async (body, n = 80) => { for (let i = 0; i < n; i++) { if (await S(body)) return true; await step(12); await wait(15); } return false; };
  await S(`window.EV = []; S.bus.on('*', (t, p) => { if (/^(day|mission:done)/.test(t)) EV.push([t, p?.id || p?.day]); }); S.player.godmode = true; S.state.set('role', 'field-coordinator'); S.state.set('onboarded', true); S.time.minutes = 418;`);
  const seen = []; for (const [id, t] of [['day-toolbox', 418], ['day-walk', 545], ['day-coord', 785], ['day-wrap', 935]]) {
    await S(`S.time.minutes = Math.max(S.time.minutes, x)`, t); const came = await until(`return S.missions.impl.active?.id === '${id}'`); ok(id + ' is called', came, await S(`return { a: S.missions.impl.active?.id, m: S.time.minutes, o: S.objective?.text }`)); if (!came) continue; await step(10); if (id === 'day-toolbox') await shot('toolbox-call');
    for (let i = 0; i < 60; i++) { const s = await S(`const a = S.missions.impl.active; return a && a.id === '${id}' ? { t: a.step?.type, at: S.objective?.at?.toArray?.(), dlg: !!document.querySelector('.modal-wrap:not(.out) .ms-dlg'), opts: !!document.querySelector('.modal-wrap:not(.out) .ms-opts button:not(:disabled)') } : null`); if (!s) break; if (s.dlg) { if (s.opts) { await wait(260); if (!seen.includes(id)) { seen.push(id); await shot(id); } await click('.ms-opts [data-best]') || await click('.ms-opts button'); } else await click('.modal-actions .btn-primary'); } else if (s.at) await S(`const f = S.map?.safeSpot?.(x, 0, { reach: 2 })?.at || x; S.player.teleport(f[0], f[1] + .03, f[2], 0)`, s.at); if (!s.dlg && s.t === 'inspect') await S(`S.missions.impl.finishStep(90, 'Two things written down')`); await step(20); await wait(30); }
    ok(id + ' ends', !(await S(`return S.missions.impl.active?.id === '${id}'`)));
  }
  await S(`S.time.minutes = 1051`); const rep = await until(`return !!document.querySelector('.modal-wrap:not(.out) .sc-day')`); ok('daily report at the end of the day', rep); await wait(350); await shot('report'); await page.evaluate(() => { const e = document.querySelector('.modal-wrap:not(.out) .modal-body'); e.scrollTop = 330; }); await shot('report-2');
  await click('.modal-actions .btn-primary'); await wait(2400); await step(20); await wait(500); ok('next working day', await S(`return S.time.day === 2 && S.time.minutes < 440`), await S(`return { d: S.time.day, m: S.time.minutes, saved: S.state.get('time'), days: S.state.get('score.days')?.length }`)); await shot('morning');
  log('events', JSON.stringify(await S('return EV'))); if (bad) throw new Error(bad + ' failed');
};
