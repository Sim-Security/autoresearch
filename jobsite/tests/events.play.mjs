// Live site events in the real page: the card, the talk, going to look, every event with every option, later messages, putting off, pacing and the off switch.
// node tools/play.mjs tests/events.play.mjs --query "skip=1&fresh=1&q=low&only=structure,terrain,npc,machines,score,inspect,missions,events,sky,hud,map,settings,home,audio" --out DIR
// EVENTS=crane-wind,sink-hole picks some of them for part 3
export default async ({ page, step, shot, log }) => {
  const ok = (name, c, v) => { log((c ? 'PASS ' : 'FAIL ') + name, v === undefined ? '' : JSON.stringify(v)); if (!c) process.exitCode = 1; };
  const S = (body, arg) => page.evaluate(([b, x]) => new Function('S', 'x', b)(window.__sim, x), [body, arg]), wait = (ms) => page.waitForTimeout(ms);
  const until = async (body, what, n = 40) => { for (let i = 0; i < n; i++) { if (await S(body)) return true; await step(10); await wait(15); } ok('never happened: ' + what, false); return false; };
  await S(`window.EV = []; S.bus.on('*', (t, p) => { if (/^event:/.test(t)) EV.push([t, p?.id, p?.score]); }); S.state.set('onboarded', true); S.goto(71, .1, 60, 0)`); await step(30);
  // 1 the card
  await S(`S.events.fire('crane-wind')`); await step(70); await shot('1-card'); const c = await page.evaluate(() => { const r = document.querySelector('.ev-call')?.getBoundingClientRect(), b = [...document.querySelectorAll('.ev-btns button')].map((x) => Math.round(x.getBoundingClientRect().height)); return { r: r && [r.left, r.top, r.right, r.bottom].map(Math.round), b, w: innerWidth }; });
  ok('the card rings on screen with buttons a thumb can hit', c.r && c.r[0] >= 0 && c.r[2] <= c.w && c.b.every((x) => x >= 44), c); ok('the weather follows the event', await S(`return S.weather?.kind === 'wind' || !S.weather`));
  await page.touchscreen.tap(...await page.evaluate(() => { const r = document.querySelector('.ev-btns .btn-go').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })); await wait(350); ok('a tap answers it', await S(`return S.events.active?.state === 'talking'`)); await shot('2-talk');
  await page.click('.ev-asks button'); await wait(120); await shot('3-asked'); await page.click('.ev-opts button[data-best]'); await wait(120); await shot('4-result'); ok('the result shows the reason and the numbers', await S(`return !!document.querySelector('.ev-why') && !!document.querySelector('.ev-fx')`)); await page.click('.ev-dlg .modal-actions .btn-primary'); await wait(300); await step(4);
  // 2 go and look
  await S(`S.events.fire('sink-hole')`); await step(70); await S(`S.events.answer()`); await wait(300); await page.click('.ev-opts button[data-i="0"]'); await wait(100); await shot('5-go'); await page.click('.ev-dlg .modal-actions .btn-primary'); await wait(300); await step(20); await shot('6-trip');
  const t = await S(`return S.events.trip && { at: S.events.trip.at.toArray(), text: S.events.trip.text }`); ok('the trip has a place', !!t, t); if (t) { await S(`S.player.teleport(x[0] + 3.6, x[1] + .1, x[2] - 3.4, 2.6)`, t.at); await step(10); await until(`return S.events.active?.state === 'talking'`, 'arriving opens the second talk'); await wait(300); await shot('7-there'); await page.click('.ev-opts button[data-best]'); await wait(80); await page.click('.ev-dlg .modal-actions .btn-primary'); await wait(300); }
  // 3 every event, every option, through the real buttons
  const only = process.env.EVENTS?.split(','); const list = (await S(`return S.events.list.map((e) => e.id)`)).filter((id) => !only || only.includes(id));
  const res = await S(`
    const out = { events: 0, options: 0, trips: 0, asks: 0, later: 0, bad: [] }, E = S.events, q = (s) => [...document.querySelectorAll(s)].filter((x) => !x.closest('.modal-wrap.out')), top = () => q('.ev-dlg').pop();
    const done = () => { const b = q('.ev-dlg .modal-actions .btn-primary').pop(); b ? b.click() : out.bad.push('no way out of ' + id); }; let id = '';
    for (id of x) {
      const ev = E.get(id); out.events++;
      const play = (path) => { // path: option index per scene
        S.state.set('kpi', { safety: 72, quality: 70, schedule: 66, cost: 70, team: 70 }); if (!E.fire(id, { open: true })) { out.bad.push(id + ' did not open'); return; } let sc = ev;
        for (let d = 0; d < path.length; d++) {
          const box = top(); if (!box) { out.bad.push(id + ' no dialog at ' + path); return; } if (box.querySelectorAll('.ev-opts button').length !== sc.options.length) out.bad.push(id + ' options missing');
          for (const a of [...box.querySelectorAll('.ev-asks button')]) { box.querySelector('.ev-asks button')?.click(); out.asks++; } if (box.querySelector('.ev-asks button')) out.bad.push(id + ' a question stays');
          const o = sc.options[path[d]]; box.querySelector('.ev-opts button[data-i="' + path[d] + '"]').click(); if (o.go) { out.trips++; done(); const t = E.trip; if (!t) { out.bad.push(id + ' no trip'); return; } S.player.teleport(t.at.x, t.at.y + .05, t.at.z, 0); for (let i = 0; i < 8 && E.trip; i++) E.update(.5); if (!top()) { out.bad.push(id + ' arrival opens nothing'); return; } sc = o.go.scene; } else if (o.scene) sc = o.scene; else done();
        } if (E.active) out.bad.push(id + ' still open after ' + path);
      };
      const walk = (sc, pre) => sc.options.forEach((o, i) => { const p = [...pre, i]; if (o.go) walk(o.go.scene, p); else if (o.scene) walk(o.scene, p); else { play(p); out.options++; } }); walk(ev, []);
      E.fire(id); E.putOff(); E.fire(id); for (let i = 0; i < 2; i++) { E.letGo(); }                                                    // let it go
      S.time.day += 4; S.time.minutes = 600; E.update(0); for (let i = 0; i < 4; i++) S.events.update(0); const due = E.due; S.state.set('events', { ...S.state.get('events'), due: due.map((d) => ({ ...d, days: d.days == null ? null : 0, at: 0 })) }); out.later += E.deliverAll(); if (E.due.length) out.bad.push(id + ' leaves messages behind'); if (E.active) { E.answer(); E.modalClose?.(); }
    } S.ui.layers.toast.replaceChildren(); return out;`, list);
  ok(`every event and every option (${list.length})`, !res.bad.length, { ...res, bad: res.bad.slice(0, 12) }); await wait(400);
  // 4 put off, called again, gone
  await S(`S.time.minutes = 600; S.goto(71, .1, 60, 0); EV.length = 0; S.events.fire('copper-theft'); S.events.putOff()`); ok('put off: the card goes', await S(`return !S.events.active`)); await S(`for (let i = 0; i < 160 && !S.events.active; i++) S.events.update(.5)`); ok('they call again', await S(`return S.events.active?.id === 'copper-theft'`)); await step(4); await shot('8-again'); await S(`for (let i = 0; i < 90; i++) S.events.update(.5)`); ok('no answer: somebody else decides', await S(`return EV.some((e) => e[0] === 'event:done' && e[2] === 0) && !S.events.active`)); await step(4); await shot('9-missed');
  // 5 the off switch, the log and the settings row
  await S(`S.ui.apps.open('radio')`); await wait(300); await shot('10-log'); await S(`S.ui.apps.close(); S.ui.apps.open('settings')`); await wait(300); ok('settings has the switch', await S(`const e = document.querySelector('[data-set=events]'); e?.scrollIntoView(); return !!e`)); await shot('11-settings'); await page.click('[data-set=events] .ui-seg button:last-child'); ok('off is remembered', await S(`return S.state.get('settings.events') === 'off' && S.events.mode === 'off'`)); await S(`S.ui.apps.close(); S.events.mode = 'on'`);
};
