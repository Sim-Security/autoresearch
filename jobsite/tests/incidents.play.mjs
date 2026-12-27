// Consequences: a driving truck, the open edge, a fall, a hanging load, a closed zone and live parts. Warning first, then the near miss or the report.
// node tools/play.mjs tests/incidents.play.mjs --query "skip=1&fresh=1&q=low&only=structure,terrain,npc,machines,score,inspect,missions,incidents,hud,map" --out DIR
export default async ({ page, step, shot, log }) => {
  const ok = (name, c, v) => { log((c ? 'PASS ' : 'FAIL ') + name, v === undefined ? '' : JSON.stringify(v)); };
  const S = (body, arg) => page.evaluate(([b, x]) => new Function('S', 'x', b)(window.__sim, x), [body, arg]);
  const click = (sel) => page.evaluate((s) => { const e = [...document.querySelectorAll(s)].filter((x) => !x.closest('.modal-wrap.out')).pop(); if (!e) throw new Error('nothing to click: ' + s); e.click(); }, sel);
  const run = async (n, stop) => { for (let i = 0; i < n / 2; i++) { await step(8); if (stop && await S(stop)) return (i + 1) * 8 / 60; } return 0; };
  const ev = async () => S('return EV.splice(0)'), up = `return !!document.querySelector('.modal-wrap:not(.out) .inc')`, wait = (ms) => page.waitForTimeout(ms);
  const finishNear = async () => { await click('.inc-opts [data-best]'); await wait(60); await click('.inc .btn-primary'); await wait(400); await step(4); };
  await S(`window.EV = []; S.bus.on('*', (t, p) => { if (/^(safety|near-miss|incident)/.test(t)) EV.push([t, p?.kind, (p?.text || p?.title || '').slice(0, 80)]); }); S.player.godmode = false;
    const T = S.THREE, V = (x, y, z) => new T.Vector3(x, y, z), g = new T.Group(), m = new T.Mesh(new T.BoxGeometry(2.4, 2.4, 6), new T.MeshLambertMaterial({ color: 0xe8b21a })); m.position.y = 1.3; g.add(m); S.scene.add(g); g.position.set(75, 0, 10);
    window.TRUCK = S.physics.kinematic(g, { pos: V(75, 0, 10), tag: 'machine', colliders: [{ box: [1.2, 1.2, 3], at: [0, 1.3, 0] }], info: { name: 'dump truck' } }); window.TV = 0; window.TP = V(75, 0, 10); S.modules.set('test-truck', { id: 'test-truck' });
    const f0 = S.physics.world.step.bind(S.physics.world); S.physics.world.step = (...a) => { if (window.TV) { TP.z += TV / 60; TRUCK.move(TP); } return f0(...a); };`);
  // 1 the truck comes, the player steps aside
  await S(`S.goto(75, .1, 45, 0); TP.z = 18; TV = 5; EV.length = 0`); await run(120, `return EV.some((e) => e[0] === 'safety:warning')`); await shot('truck-warning'); const w1 = await ev(); ok('a truck driving at you: horn and shout first', w1[0]?.[1] === 'struck', w1); ok('no incident yet', !(await S(up)));
  await S(`S.player.teleport(82, .1, 45, 0); TV = 0; TP.z = 10`); await run(150); const h = await ev(); ok('stepping aside counts as heeded or clears quietly', !h.some((e) => e[0] === 'incident'), h);
  // 2 stay in its path
  await S(`S.goto(75, .1, 45, 0); TP.z = 20; TV = 5`); const t2 = await run(160, `return EV.some((e) => e[0] === 'incident')`); await S(`TV = 0`); const w2 = await ev(); ok('staying in the path ends in an incident after a warning', w2.some((e) => e[0] === 'incident' && e[1] === 'struck'), { t2, w2 });
  await wait(2600); await step(2); await shot('struck-1'); await click('.inc .btn-primary'); await wait(80); await shot('struck-2'); await page.evaluate(() => { document.querySelector('.modal.inc .modal-body, .inc .modal-body').scrollTop = 500; }); await shot('struck-2b'); await click('.inc .btn-primary'); await wait(80); await shot('struck-3'); await click('.inc-opts button:not([data-best])'); await wait(80); await shot('struck-3b'); await click('.inc .btn-primary'); await wait(2600); await step(4);
  await shot('first-aid'); ok('back on your feet at first aid with a safety hit', await S(`return !S.player.frozen && !S.ui.blocking && S.state.get('kpi.safety') < 70`), await S(`return { p: S.player.pos.toArray().map((v) => +v.toFixed(1)), kpi: S.state.get('kpi'), days: S.incidents.daysSince, inc: S.state.get('incidents') }`)); await ev();
  // 3 parked truck: standing against it is fine
  await S(`TP.z = 30; TRUCK.move(TP); S.goto(75, .1, 34, 0)`); await run(60); ok('standing next to a parked machine is quiet', !(await ev()).length);
  // 4 open slab edge: probe with a temporary slab
  await S(`const p = S.physics; const T = S.THREE; for (const [x, y, z, a, b, c] of [[80, 5, 60, 3, .1, 3]]) { p.box(x, y, z, a, b, c, null, { surface: 'concrete' }); const m = new T.Mesh(new T.BoxGeometry(a * 2, b * 2, c * 2), new T.MeshLambertMaterial({ color: 0x9a9d9e })); m.position.set(x, y, z); S.scene.add(m); } S.goto(80, 5.12, 60, 0)`);
  await run(60); ok('middle of a slab is quiet', !(await ev()).length); await S(`S.goto(80, 5.12, 57.6, 0)`); const t4 = await run(140, `return EV.some((e) => e[0] === 'safety:warning')`), w4 = await ev(); ok('open edge: warning', w4[0]?.[1] === 'open-edge', { t4, w4 }); await shot('edge-warning');
  const t4b = await run(260, up); await wait(400); await shot('edge-near'); ok('lingering: near miss card', t4b > 3, { t4b, ev: await ev() }); await finishNear(); await S(`S.goto(80, 5.12, 60, 0)`); await run(60);
  // 5 fall from it
  await S(`EV.length = 0; S.goto(80, 5.12, 57.6, 0, 0)`); await run(50); await S(`S.input.forward = 1; S.player.teleport(80, 5.2, 56.2, 0); `); const t5 = await run(120, `return EV.some((e) => e[0] === 'incident')`); log('fall events', JSON.stringify(await ev()), t5);
  await S(`S.incidents.enabled && !document.querySelector('.inc') && null`);
  await wait(2600); if (await S(up)) { await shot('fall-1'); await click('.inc .btn-primary'); await wait(50); await click('.inc .btn-primary'); await wait(50); await click('.inc-opts [data-best]'); await wait(50); await click('.inc .btn-primary'); await wait(2600); await step(4); } else ok('a fall opens the report', false);
  // 6 load, 7 zone, 8 PPE
  await S(`S.machines.map.set('t-crane', { id: 't-crane', state: { hook: { x: 90, y: 14, z: 45 }, load: true, loadName: 'A bundle of rebar' } }); S.goto(90, .1, 45, 0); EV.length = 0`); const t6 = await run(200, up), w6 = await ev(); await wait(400); await shot('load-near'); ok('hanging load: warning, then near miss', w6[0]?.[1] === 'under-load' && w6.some((e) => e[0] === 'near-miss'), { t6, w6 }); await finishNear(); await S(`S.machines.map.delete('t-crane')`);
  await S(`S.incidents.addZone({ id: 'tz', name: 'the crane swing area', at: [100, 0, 45], r: 3, warn: 'Out of the swing area!' }); S.goto(100, .1, 45, 0); EV.length = 0`); await run(40, `return EV.length`); await S(`S.player.teleport(106, .1, 45, 0)`); await run(160); const w7 = await ev(); ok('zone: warn, leave, heeded, no card', w7[0]?.[0] === 'safety:warning' && !w7.some((e) => e[0] === 'near-miss'), w7); await S(`S.incidents.removeZone('tz')`);
  await S(`S.state.set('onboarded', true); S.state.set('ppe', false); S.goto(60, .1, 45, 0)`); await run(60, up); await wait(300); await shot('ppe'); ok('no hard hat past the gate', await S(up)); await click('.inc .btn-primary'); await wait(300); ok('hat is on', await S(`return S.state.get('ppe') === true`));
  log('state', JSON.stringify(await S(`return { inc: S.state.get('incidents'), kpi: S.state.get('kpi') }`)));
};
