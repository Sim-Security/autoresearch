// The leads' conversations in the real game: attached by themselves, played through the real sheet, effects counted once, nothing cut off on a phone.
// node tools/play.mjs tests/dialogues_leads.play.mjs --query "skip=1&fresh=1&q=low&only=structure,materials,props-site,props-mep,props-interior,npc,score,b1,l4,dialogues-leads,content-trades,content-process,content-roles,content-quizzes,missions,finance,meetings,bim,rfi,inbox,submittals"
export default async ({ page, sim, step, shot, log }) => {
  const bad = [], ok = (name, c, v) => { log((c ? 'PASS ' : 'FAIL ') + name, v === undefined ? '' : JSON.stringify(v)); if (!c) bad.push(name); };
  await sim(async () => { const S = window.__sim; S.draw = S.engine.render; S.engine.render = () => {}; S.ends = []; S.bus.on('npc:dialogue-end', (e) => S.ends.push(e)); S.leads = (await import('/src/content/dialogues_leads.js')).PEOPLE; S.goto(24.2, 13.53, 11.6, -80, -4); }); await step(30);

  // the zone gave Viktor a local conversation; the lead's own one takes over and keeps it as a question
  const v = await sim(() => { const n = window.__sim.npc.get('me-coord-viktor'); return { d: n?.dialogue, site: n?.siteTalk, job: n?.job }; }); ok('people who arrive with a floor get their conversation', v.d === 'me-coord-viktor' && v.site === 'l4-viktor' && v.job === 'MEP coordinator', v);
  const use = await sim(() => { const S = window.__sim, it = S.interact.items.get('npc:me-coord-viktor'); it.use(S); return !!document.querySelector('.npc-sheet'); }); ok('tapping the person opens it', use);
  await sim(() => { window.__sim.engine.render = window.__sim.draw; }); await page.waitForTimeout(1500); await step(45); await shot('leads-intro');
  await page.click('.npc-opts button:nth-child(1)'); await page.waitForTimeout(1800); await step(4); await shot('leads-menu');
  await page.click('.npc-opts button:nth-child(2)'); await page.waitForTimeout(1200); await step(4); await shot('leads-site');
  await page.click('.npc-btns button:last-child'); await page.waitForTimeout(200); await step(30); await shot('leads-bark'); await sim(() => { window.__sim.engine.render = () => {}; });

  // everybody, start to finish, for two different players
  const run = await sim(() => {
    const S = window.__sim, out = [], sheet = () => S.npc.impl.talking?.modal.el, text = () => sheet().querySelector('.npc-line').textContent, who = Object.keys(S.leads);
    who.forEach((id, i) => { if (!S.npc.get(id)) S.npc.spawn({ id, name: id === 'owner-ruth' ? 'Ruth Calloway' : id, trade: 'gc', at: id === 'owner-ruth' ? [13.5, 13.5, 11.2] : [12 + i, 13.5, 24.4], yaw: 180, look: { gender: 'f', hat: '#24282b', age: 58 } }); }); S.step(2);
    const play = (id, which, pickOf) => { // talk until the goodbye, always taking option pickOf(n) where there is a choice and the next open question in the menu
      S.npc.talk(id, which); const seen = [], tall = []; let n = 0; while (sheet() && n++ < 60) {
        const b = [...sheet().querySelectorAll('.npc-opts button')], box = sheet().querySelector('.npc-scroll'); seen.push(text()); tall.push([Math.round(box.scrollHeight - box.clientHeight), b.length, text().slice(0, 40)]); if (b.some((e) => e.getBoundingClientRect().height < 44)) out.push({ id, small: true });
        const bye = b.at(-1).classList.contains('npc-bye'), at = bye ? 0 : Math.min(pickOf(seen.length), b.length - 1); b[at].click();
      } return { nodes: seen.length, seen, over: tall.sort((a, b) => b[0] - a[0])[0] };
    };
    for (const role of ['project-coordinator', 'superintendent']) { S.state.set('role', role); for (const id of who) {
      const k0 = S.state.get('kpi.team'), a = play(id, role === 'superintendent' ? id + '-intro' : undefined, () => 0), k1 = S.state.get('kpi.team'), b = play(id, undefined, () => 0), k2 = S.state.get('kpi.team'), c = play(id, id + '-day', (n) => n % 3);
      out.push({ id, role, first: a.nodes, again: b.nodes, other: c.nodes, team: k1 - k0, twice: k2 - k1, over: a.over, starts: [a.seen[0].slice(0, 30), b.seen[0].slice(0, 30)] });
    } } return { out, err: S.errors.length, talked: Object.keys(S.state.get('talked')).length };
  });
  for (const r of run.out) ok(`${r.id} as ${r.role}`, r.first >= 9 && r.again >= 8 && r.twice === 0 && !r.small && r.starts[0] !== r.starts[1], r); ok('no errors, everybody remembered', !run.err && run.talked === 20, { err: run.err, talked: run.talked });
  const over = run.out.filter((r) => r.over?.[0] > 0).map((r) => r.over); log('needs scrolling at 390x844:', over.length, JSON.stringify(over.slice(0, 8)));

  // the game answers back: a finished task changes what people say, once
  const live = await sim(() => { const S = window.__sim, say = (id) => { S.npc.talk(id); const e = S.npc.impl.talking.modal.el, t = e.querySelector('.npc-line').textContent; e.querySelector('.npc-btns button:last-child').click(); return t; }; S.ui.apps.completeTask('rfi', 'chase', 90); return ['pc-jun', 'eng-priya', 'me-coord-viktor'].map((id) => [say(id), say(id)]); });
  ok('a finished task is noticed, one time', live.every(([a, b]) => a !== b) && /0412/.test(live[0][0]) && /grid 4/.test(live[1][0]) && /drain/.test(live[2][0]), live.map((x) => x.map((s) => s.slice(0, 50))));

  // a mission that borrows somebody keeps its own conversation until it gives the person back
  const lend = await sim(() => { const S = window.__sim, was = S.npc.get('pm-dana'); if (was) S.npc.impl.remove('pm-dana'); const n = S.npc.spawn({ id: 'pm-dana', name: 'Dana Whitlock', trade: 'gc', at: [14, 13.5, 24.4], yaw: 0, dialogue: 'mo-test' }); S.step(3); const a = n.dialogue; n.dialogue = undefined; S.step(3); return [a, n.dialogue, n.job]; }); ok('borrowed people come back', lend[0] === 'mo-test' && lend[1] === 'pm-dana' && lend[2] === 'Project manager', lend);

  // which knowledge topics do these conversations point at, and do they exist?
  const learn = await sim(() => { const S = window.__sim, ids = new Set(); const eat = (v) => { if (Array.isArray(v)) v.forEach(eat); else if (typeof v === 'function') { try { eat(v({ did: () => false, found: () => false, count: () => 0, kpi: () => 70, pour: 'before' })); eat(v({ did: () => true, found: () => false, count: () => 0, kpi: () => 70, pour: 'after' })); } catch { /* text only */ } } else if (v && typeof v === 'object') for (const k in v) k === 'learn' && typeof v[k] !== 'object' ? ids.add(v[k]) : k === 'learn' ? Object.values(v[k]).flat().forEach((x) => typeof x === 'string' && ids.add(x)) : eat(v[k]); }; eat(S.leads); return { have: [...ids].filter((t) => S.knowledge.topics.has(t)), miss: [...ids].filter((t) => !S.knowledge.topics.has(t)), learned: Object.keys(S.state.get('learned')).length }; }); log('topics', JSON.stringify(learn)); ok('conversations teach something', learn.learned >= 10, learn.learned);

  // a reply, seen on the screen: the owner's question, and the longest set of choices
  await page.setViewportSize({ width: 390, height: 844 }); await sim(() => { const S = window.__sim; S.engine.render = S.draw; S.engine.resize(true); const n = S.npc.get('owner-ruth'); S.goto(n.pos.x + .2, n.pos.y + .05, n.pos.z + 1.7, 0, -4); S.step(4); S.npc.talk('owner-ruth', 'owner-ruth-day'); S.npc.impl.talking.pick(0); }); await step(40); await page.waitForTimeout(1600); await step(2); await shot('leads-owner'); await sim(() => window.__sim.npc.impl.talking.pick(1)); await page.waitForTimeout(1600); await step(2); await shot('leads-owner-reply'); await sim(() => window.__sim.npc.impl.talking.modal.close(null));

  // landscape phone
  await page.setViewportSize({ width: 844, height: 390 }); await sim(() => { const S = window.__sim; S.engine.render = S.draw; S.engine.resize(true); S.goto(24.2, 13.53, 11.6, -80, -4); S.npc.talk('vdc-sam', 'vdc-sam-day'); }); await step(50); await page.waitForTimeout(1500); await step(4); await shot('leads-landscape');
  if (bad.length) throw new Error(bad.length + ' failed: ' + bad.join('; '));
};
