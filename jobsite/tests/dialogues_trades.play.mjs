// The trades talk: real people in real zones, every node of every conversation opened by tapping, on a phone upright and on its side.
// Which parts run depends on what is loaded, so that a busy machine can take them one at a time:
//   every line fits    node tools/play.mjs tests/dialogues_trades.play.mjs --query "skip=1&fresh=1&q=low&only=npc,dialogues-trades"
//   Pete on Level 4    ... --query "skip=1&fresh=1&q=low&only=materials,props-site,props-mep,structure,l4,npc,dialogues-trades"
//   Eli and a worker   ... --query "skip=1&fresh=1&q=low&only=materials,props-site,props-mep,props-interior,props-medical,structure,l2,npc,dialogues-trades"
export default async ({ page, sim, step, shot, log }) => {
  const t0 = Date.now(), say = log; log = (...a) => say(((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);
  const ok = (name, c, v) => { log((c ? 'PASS ' : 'FAIL ') + name, v === undefined ? '' : JSON.stringify(v)); if (!c) throw new Error(name); };
  const line = () => page.evaluate(() => [...document.querySelectorAll('.npc-line')].pop()?.textContent), opts = () => page.evaluate(() => [...([...document.querySelectorAll('.npc-opts')].pop()?.children || [])].map((b) => b.textContent)), open = () => page.evaluate(() => !!window.__sim.npc.impl.talking);
  const tap = async (re) => { const list = await opts(), i = list.findIndex((t) => re.test(t)); if (i < 0) throw new Error(`no answer like ${re} in ${JSON.stringify(list)}`); await page.locator('.npc-opts').last().locator('button').nth(i).click({ timeout: 20000 }); await page.waitForTimeout(30); };
  const talk = (id) => sim((id) => { window.__sim.npc.talk(id); }, id); // talk() resolves when the conversation is over, so do not wait for it
  const go = (id, dist = 1.5, turn = 0) => sim(([id, d, turn]) => { const S = window.__sim, n = S.npc.get(id), a = (n.yaw + turn) * Math.PI / 180, x = n.pos.x - Math.sin(a) * d, z = n.pos.z - Math.cos(a) * d; S.goto(x, n.pos.y + .05, z, n.yaw + turn + 180, -2); }, [id, dist, turn]);
  await sim(() => { const S = window.__sim; S.state.set('settings.reducedMotion', true); S.log = []; S.bus.on('npc:dialogue-end', (d) => S.log.push([d.id, d.dialogue, d.best])); for (const id of ['l2', 'l4']) if (S.zones.get(id)) S.zones.ensure(S.zones.get(id)); }); await step(3); const zone = (id) => sim((id) => !!window.__sim.zones.get(id), id); log('started');

  // 1. Pete has his own words about the pipe in front of him. They stay, and lead on to the rest.
  if (await zone('l4')) {
  await go('spr-pete'); await step(8); const cur = await sim(() => window.__sim.interact.current?.label); log('prompt', cur); ok('zone conversation is joined', await sim(() => window.__sim.npc.dialogues.get('l4-pete').joined === true));
  await talk('spr-pete'); await step(12); ok('Pete starts with the test', /1380/.test(await line())); await tap(/work in general/); ok('and goes on', /Red pipe, red hat/.test(await line())); await shot('trade-pete'); await tap(/How is it|What are you putting in/); await tap(/What do you need/); await shot('trade-pete-need'); await tap(/on one sheet/); ok('reaction', /names on it/.test(await line())); await tap(/let you work/); await tap(/See you/); ok('closed', !(await open()));
  ok('promise is kept in the save', await sim(() => { const S = window.__sim; return S.state.get('apps.trades.spr-pete').r === 1 && S.state.get('flags.asked-spr-pete') === 1; }));
  }

  // 2. Eli, by walking up to him and using the prompt
  if (await zone('l2')) {
  await go('medgas-eli', 1.35); await step(8); let p2, from = null; const seen = []; for (const turn of [0, 45, -45, 90, -90, 180]) { await go('medgas-eli', 1.4, turn); await step(12); const l = await sim(() => window.__sim.interact.current?.label); seen.push(turn + ': ' + l); if (/Eli/.test(l || '') && from === null) { from = turn; p2 = l; } } log('prompt by side', seen.join(' | ')); if (from !== null) { await go('medgas-eli', 1.4, from); await step(12); } ok('prompt', /Eli/.test(p2 || ''), p2); await sim(() => { window.__sim.interact.current.use(window.__sim); }); await step(12); ok('Eli', /nitrogen/i.test(await line())); await shot('trade-eli'); await tap(/What do you need/); await tap(/newer drawing/); await tap(/let|close the door|Thank/); await tap(/See you/);
  await sim(() => { window.__sim.time.minutes += 20; }); await talk('medgas-eli'); await step(4); ok('he remembers', /left that wall alone/.test(await line())); await tap(/outlet order/); await shot('trade-eli-back'); await tap(/Level 1/); ok('and is not pleased', /Finished is not the same/.test(await line())); await sim(() => window.__sim.npc.impl.talking.modal.close(null)); await step(4);

  // 3. A worker without a name in the bible
  const w = await sim(() => { const S = window.__sim, n = S.npc.list.find((n) => S.npc.dialogues.get(n.id)?.trade); return n && [n.id, n.trade]; }); ok('a worker has a short talk', !!w, w); const talkers = await sim(() => window.__sim.npc.list.map((n) => [n.id, n.trade, window.__sim.npc.dialogues.get(n.dialogue || n.id)?.trade ? 'talk' : n.dialogue || (window.__sim.npc.dialogues.has(n.id) ? 'own' : 'small talk')].join(' '))); log(talkers.join(' | '));
  await go(w[0]); await step(8); await talk(w[0]); await step(12); await shot('trade-worker'); await sim(() => window.__sim.npc.impl.talking.modal.close(null)); await step(4);
  const barks = await sim((id) => { const S = window.__sim, n = S.npc.get(id), out = []; for (let i = 0; i < 9; i++) { n.barkAt = 0; for (let k = 0; k < 8; k++) S.step(20); out.push(n.talkLine); } return out; }, w[0]); ok('they do not repeat themselves', new Set(barks).size >= 4, barks); await go(w[0], 2.2); await sim((id) => { const n = window.__sim.npc.get(id); n.barkAt = 0; }, w[0]); await step(8); await sim((id) => { const S = window.__sim, n = S.npc.get(id); S.npc.say(id, n.talkLine); }, w[0]); await step(8); await shot('trade-bark');
  }

  // 4. Every node of every conversation, tapped, in both orientations: nothing cut off, nothing too small to hit, always a way out
  if (!(await zone('l2')) && !(await zone('l4'))) for (const [vw, vh] of [[390, 844], [844, 390]]) {
    await page.setViewportSize({ width: vw, height: vh }); await sim(() => window.__sim.engine.resize(true)); await step(2);
    { // one sheet with its slide-in left on, at rest; for the sweep the slide is switched off, or every sheet is caught 24 px low
      const rest = await page.evaluate(async () => { const S = window.__sim, p = S.player.pos, n = S.npc.spawn({ id: 'rest' + innerWidth, name: 'Rest', trade: 'hvac', at: [p.x, p.y, p.z - 1.4], yaw: 180 }); S.step(1); S.npc.talk(n.id, 'hvac-ben'); await new Promise((f) => setTimeout(f, 1200)); const r = S.npc.impl.talking.modal.el.getBoundingClientRect(); S.npc.impl.talking.modal.close(null); S.npc.impl.remove(n.id); return [r.left, r.right, r.top, r.bottom].map(Math.round); }); ok('at rest the sheet is on the screen', rest[0] >= 0 && rest[1] <= vw && rest[2] >= 0 && rest[3] <= vh, rest);
      await page.addStyleTag({ content: '.modal.npc-sheet{animation:none!important}' });
    }
    const r = await page.evaluate(async () => {
      const S = window.__sim, bad = [], out = { talks: 0, nodes: 0, scroll: [], maxLine: 0 }, wait = () => new Promise((f) => setTimeout(f, 0)); S.npc.impl.remove?.('probe'); const p = S.player.pos;
      const n = S.npc.spawn({ id: 'probe' + innerWidth, name: 'Probe', trade: 'hvac', at: [p.x, p.y, p.z - 1.4], yaw: 180, anim: 'idle' }); S.step(2);
      for (const [id, d] of S.npc.dialogues) { if (!(d.npc || d.trade)) continue; if (id !== (d.npc || 'crew-' + d.trade)) continue; out.talks++;
        for (const k of Object.keys(d.nodes)) { S.npc.dialogues.set('one', { ...d, start: k }); S.npc.talk(n.id, 'one'); await wait(); S.npc.impl.talking?.finish?.(); const sheet = S.npc.impl.talking?.modal.el, sc = sheet?.querySelector('.npc-scroll'); if (!sheet) { bad.push(id + '.' + k + ' did not open'); continue; } out.nodes++; const want = d.nodes[k].say, got = sheet.querySelector('.npc-line').textContent; if (typeof want === 'string' && got.trim() !== want.replaceAll('{name}', 'boss').trim()) bad.push(id + '.' + k + ' shows ' + got.slice(0, 40)); out.maxLine = Math.max(out.maxLine, got.length); out.tall = Math.max(out.tall || 0, Math.round(sheet.getBoundingClientRect().height));
          const R = sheet.getBoundingClientRect(), b = [...sheet.querySelectorAll('button')].map((e) => e.getBoundingClientRect()), o = sheet.querySelectorAll('.npc-opts button'); if (R.left < -1 || R.right > innerWidth + 1 || R.bottom > innerHeight + 1) bad.push(id + '.' + k + ' sheet out of screen ' + [R.left, R.right, R.top, R.bottom].map(Math.round)); if (sc.scrollWidth > sc.clientWidth + 1) bad.push(id + '.' + k + ' wide'); if (b.some((q) => q.height && (q.height < 44 || q.width < 44))) bad.push(id + '.' + k + ' small button'); if (!o.length || o.length > 5) bad.push(id + '.' + k + ' answers ' + o.length);
          if (sc.scrollHeight > sc.clientHeight + 2) out.scroll.push(id + '.' + k + ':' + (sc.scrollHeight - sc.clientHeight)); S.npc.impl.talking?.modal.close(null); await wait(); } }
      S.npc.impl.remove(n.id); return { bad, ...out, scroll: out.scroll.length, worst: out.scroll.sort((a, b) => b.split(':')[1] - a.split(':')[1]).slice(0, 6) };
    }); ok(`every line fits ${vw}x${vh}`, !r.bad.length, r);
  }
  if (await zone('l2')) { await page.setViewportSize({ width: 844, height: 390 }); await go('hvac-ben', 1.5); await talk('hvac-ben'); await step(12); await tap(/What do you need/); await shot('trade-landscape'); }
};
