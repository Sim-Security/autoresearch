// Plays the 16 safety and quality missions through the real runner: walking by teleport, talking, choices and quizzes by tapping the buttons,
// findings through the real report sheet, app tasks through completeTask and machine tasks through their event (each app and machine has its own test).
//   node tools/play.mjs tests/missions_safety.play.mjs --out /tmp/x --query "skip=1&fresh=1&q=low"            checks and all missions
//   MS=hse-5,qc-2 SHOTS=1 node tools/play.mjs ...   some missions, with a screenshot of each step (a run may hold the browser for 5 minutes: four missions at a time)
//   WORST=1 ...                                     take the weak answers instead: every mission still has to end, with a low score and advice
import { MISSIONS, TALKS } from '../src/content/missions_safety.js';
const only = (process.env.MS || '').split(',').filter(Boolean), SHOTS = !!process.env.SHOTS, WORST = !!process.env.WORST, PICK = WORST ? ':not([data-best])' : '[data-best]', words = (s) => String(s).trim().split(/\s+/).length;

// A debrief is a text, a function of the result, or one text per result
const spoken = (d) => (typeof d === 'function' ? [0, 60, 95].flatMap((score) => [d({ score, stars: score > 90 ? 3 : 0, steps: [] }), d({ score, stars: score > 90 ? 3 : 0, steps: [{ type: 'machine', score }] })]) : typeof d === 'string' ? [d] : Object.values(d || {}));
export function texts() { // rules that need no browser
  const bad = [], say = (id, t, max) => { if (words(t) > max) bad.push(`${id}: ${words(t)} words: ${t.slice(0, 60)}`); if (/[\u2013\u2014]|\p{Extended_Pictographic}/u.test(t)) bad.push(`${id}: dash or emoji: ${t.slice(0, 60)}`); };
  for (const m of MISSIONS) {
    say(m.id, m.title, 6); say(m.id, m.brief, 45); const last = spoken(m.debrief); if (!last.length || last.some((t) => typeof t !== 'string' || t.length < 200)) bad.push(m.id + ' debrief is missing'); for (const t of last) { if (/[\u2013\u2014']/.test(t)) bad.push(m.id + ' dash or straight quote in debrief'); if (/\byou (helped|gave|held|kept|looked|paid|asked|read|followed|walked|brought)\b/i.test(t)) bad.push(`${m.id}: the debrief says what the player did: ${/.{0,20}\byou (helped|gave|held|kept|looked|paid|asked|read|followed|walked|brought)\b.{0,30}/i.exec(t)[0]}`); } if (m.learn.length < 2 || m.learn.length > 4) bad.push(m.id + ' teaches ' + m.learn.length);
    if (!m.steps.some((s) => s.type === 'choice')) bad.push(m.id + ' has no judgement call');
    for (const [i, s] of m.steps.entries()) {
      const id = `${m.id} step ${i + 1}`; if (s.type !== 'choice') say(id, s.text, 11); else { say(id, s.text, 45); say(id, s.title || '', 11); if (!s.title) bad.push(id + ' no title'); if (s.options.filter((o) => o.best).length !== 1 || s.options.length < 3) bad.push(id + ' options'); for (const o of s.options) { say(id, o.t, 28); say(id, o.say, 45); } }
      if (s.dialogue && !TALKS[s.dialogue]) bad.push(`${id}: no dialogue ${s.dialogue}`);
    }
  }
  const used = new Set(MISSIONS.flatMap((m) => m.steps.map((s) => s.dialogue)));
  for (const [id, d] of Object.entries(TALKS)) { if (!used.has(id)) bad.push('unused dialogue ' + id); const seen = new Set(['end']), walk = (n) => { if (seen.has(n)) return; seen.add(n); const q = d.nodes[n]; if (!q) return bad.push(`${id}: no node ${n}`); say(`${id}.${n}`, q.say, 45); for (const o of q.options) { say(`${id}.${n}`, o.t, 26); walk(o.to); } }; walk(d.start); for (const n in d.nodes) if (!seen.has(n)) bad.push(`${id}: node ${n} is never reached`); const ends = new Set(['end', ...Object.keys(d.nodes).filter((n) => !d.nodes[n].options.length)]); for (let k = 0; k < 20; k++) for (const n in d.nodes) if (d.nodes[n].options.some((o) => ends.has(o.to))) ends.add(n); for (const n in d.nodes) if (!ends.has(n)) bad.push(`${id}: no way out of ${n}`); }
  return bad;
}

export default async ({ page, sim, step, shot, log }) => {
  const problems = texts(); log(`texts: ${MISSIONS.length} missions, ${Object.keys(TALKS).length} conversations, ${problems.length} problems`); problems.forEach((p) => log('  ' + p));
  const plan = MISSIONS.filter((m) => !only.length || only.some((o) => m.id.startsWith(o)));
  // ---- everything a mission points at exists, and a person can stand and get there
  const ids = await sim(async (list) => {
    const s = window.__sim, bad = [], { safeSpot } = await import('/src/apps/map_places.js'); for (const z of new Set(list.flatMap((m) => m.steps.map((q) => q.zone)).filter(Boolean))) s.zones.ensure(z); for (const z of new Set(list.flatMap((m) => m.steps.flatMap((q) => q.ids || [])).map((k) => /^(l[1-6]|b1|icra)-/.exec(k)?.[1]).filter(Boolean))) s.zones.ensure(z); s.step(2);
    for (const m of list) { if (!s.missions.get(m.id)) bad.push('not registered: ' + m.id); if (!s.npc.get(m.giver)) bad.push(m.id + ': no giver ' + m.giver); for (const t of m.learn) if (!s.knowledge.topics.has(t)) bad.push(m.id + ': no topic ' + t);
      for (const [i, q] of m.steps.entries()) { const at = `${m.id} step ${i + 1}: `; if (q.type === 'talk' && !s.npc.get(q.npc)) bad.push(at + 'no person ' + q.npc); if (q.type === 'choice' && q.who && !s.missions.impl.who(q.who)) bad.push(at + 'no person ' + q.who);
        if (q.type === 'use' && !s.interact.get(q.interact)) bad.push(at + 'nothing to use: ' + q.interact); if (q.type === 'app') { const a = s.ui.apps.get(q.app); if (!a || !(a.tasks || []).some((t) => t.id === q.task)) bad.push(at + `no app task ${q.app}/${q.task}`); }
        if (q.type === 'machine') { const a = s.machines.get(q.machine); let p = null; try { p = a?.seat?.(s); } catch { /* no seat */ } if (!a || !(a.tasks || []).some((t) => t.id === q.task)) bad.push(at + `no machine task ${q.machine}/${q.task}`); else if (!p || !s.interact.get('machine-' + q.machine)) bad.push(at + `no seat to take: ${q.machine}`); }
        if (q.type === 'quiz') for (const k of q.ids) if (!s.knowledge.quiz.has(k)) bad.push(at + 'no question ' + k); if (q.type === 'inspect') { for (const k of q.ids || []) { const d = s.inspect.get(k); if (!d) bad.push(at + 'no finding ' + k); } if (!(q.ids || []).some((k) => s.inspect.get(k)?.roles?.includes(m.role))) bad.push(at + `none of the findings is for ${m.role}`); if ((q.ids || []).length < (q.need || 1)) bad.push(at + 'asks for more than there is'); }
        if (q.type === 'goto') { const g = safeSpot(s, q.at, 0, { reach: 2 }), off = g ? Math.hypot(g.at[0] - q.at[0], g.at[2] - q.at[2]) : 99; if (!g || off > .9 || Math.abs(g.at[1] - q.at[1]) > 1.2) bad.push(at + `cannot stand at ${q.at.map((v) => +v.toFixed(1))}, nearest ${g?.at?.map((v) => +v.toFixed(1))}`); } } }
    return bad; }, plan.map((m) => JSON.parse(JSON.stringify(m)))); log(`ids: ${ids.length} problems`); ids.forEach((p) => log('  ' + p)); problems.push(...ids);

  const get = () => sim(() => { const s = window.__sim, a = s.missions.impl.active, o = s.objective; return { id: a?.id, i: a?.index, step: a?.step && JSON.parse(JSON.stringify(a.step)), at: o?.at && [o.at.x, o.at.y, o.at.z], text: o?.text, hint: o?.hint }; });
  const tap = async (css) => { const el = await page.$(css); if (!el) return false; await el.evaluate((b) => b.click()); return true; };
  let done = 0;
  for (const m of plan) {
    const t0 = Date.now(); let guard = 0, last = -1, stuck = 0; const trail = [];
    await sim((id) => { const s = window.__sim; s.missions.impl.abort(); s.missions.impl.start(id, { force: true, restart: true, brief: false }); }, m.id); await step(3);
    for (; guard < 160; guard++) {
      const now = await get(); if (now.id !== m.id) break; const s = now.step, name = `${m.id}-${String(now.i + 1).padStart(2, '0')}-${s.type}`;
      if (now.i !== last) { if (process.env.TRACE) log(`  ${name} at ${((Date.now() - t0) / 1000).toFixed(1)} s`); last = now.i; stuck = 0; trail.push(s.type); } else if (++stuck > 14) { problems.push(`${m.id} step ${now.i + 1} (${s.type}) does not finish: ${now.text} / ${now.hint}`); if (SHOTS) await shot('stuck-' + name); await sim(() => window.__sim.missions.impl.skip()); await step(3); continue; }
      if (s.type === 'goto') { if (stuck === 0 && SHOTS) { await sim(([x, y, z, r]) => window.__sim.goto(x, y + .1, z + r + 1.5, 0, -6), [...s.at, s.r]); await step(4); await shot(name); } await sim(([x, y, z]) => window.__sim.goto(x, y + .1, z, 0), s.at); await step(16); }
      else if (s.type === 'talk') {
        const r = await sim((id) => { const s = window.__sim, n = s.npc.get(id); if (!n || n.hidden) return 'missing'; if (s.ui.blocking) { s.ui.closeTop(); s.step(2); if (s.ui.blocking) return 'something is open: ' + document.querySelector('.modal')?.textContent.slice(0, 80); } const p = n.pos, a = n.yaw * Math.PI / 180; // step up to them the way a player can: on the floor, within reach, tap the prompt
          for (const d of [1.5, 1.2, 1.9, 2.2]) for (const t of [0, .5, -.5, 1, -1, 1.7, -1.7, 2.5, -2.5, 3.1]) { const x = p.x - Math.sin(a + t) * d, z = p.z - Math.cos(a + t) * d; s.goto(x, p.y + .1, z, Math.atan2(x - p.x, z - p.z) * 180 / Math.PI, -4); s.step(8); const y = s.player.pos.y; if (Math.abs(y - p.y) < .7 && s.interact.current?.id === 'npc:' + n.key) return 'ok'; } return 'no prompt, target ' + s.interact.current?.id + ' at ' + [p.x, p.y, p.z].map((v) => v.toFixed(1)); }, s.npc);
        if (r !== 'ok') { if (stuck === 13) problems.push(`${name}: ${s.npc} ${r}`); await step(20); continue; }
        await step(8); await sim(() => window.__sim.interact.use()); await step(6);
        let first = true; const good = Object.values(TALKS[s.dialogue].nodes).flatMap((n) => n.options.filter((o) => o.best).map((o) => o.t));
        for (let k = 0; k < 40 && await page.$('.npc-sheet'); k++) {
          if (first && SHOTS) { await step(20); await page.waitForTimeout(700); await shot(name); } first = false;
          const n = await page.$$eval('.npc-opts button', (b, [good, worst]) => { if (!b.length) return 0; const i = b.findIndex((x) => good.some((t) => x.textContent.includes(t)) !== worst); b[i < 0 ? 0 : i].click(); return b.length; }, [good, WORST]); await step(4); if (!n) await page.waitForTimeout(80);
        }
        await step(30);
      }
      else if (s.type === 'inspect') {
        const r = await sim((q) => { const s = window.__sim, list = (q.ids ? q.ids.map((i) => s.inspect.get(i)) : s.inspect.list((d) => d.zone === q.zone)).filter((d) => d && !s.inspect.found(d.id)); const d = list[0]; if (!d) return 'none left'; s.player.teleport(d.pos.x, d.pos.y, d.pos.z, 0); s.inspect.open(d.id); s.step(4); return d.id; }, s);
        await page.waitForTimeout(60); if (SHOTS && stuck === 0) { await page.waitForTimeout(250); await shot(name); }
        const d = await sim((id) => { const d = window.__sim.inspect.get(id); return d && { action: d.action, trade: d.trade, sev: String(d.severity) }; }, r); if (!d) { await step(16); continue; }
        for (const [q, v] of [['what', 'ok'], ['action', d.action], ['trade', d.trade], ['sev', d.sev]]) await tap(`.in-opt[data-q="${q}"][data-v="${v}"]`) || (q !== 'sev' && await tap(`.in-opt[data-q="${q}"]`));
        if (!await tap('.in-send') && stuck === 0) problems.push(`${name}: could not send the report for ${r}`); await step(2); if (SHOTS && stuck === 0) { await page.waitForTimeout(200); await shot(name + '-after'); } await tap('.in-foot [data-go="on"]'); await step(16);
      }
      else if (s.type === 'use') { const r = await sim((id) => { const s = window.__sim, it = s.interact.get(id); if (!it) return 'missing'; const p = s.interact.pos(it); for (const d of [1.2, .8, 1.7, 2.2]) for (let t = 0; t < 6.2; t += .6) { const x = p.x + Math.sin(t) * d, z = p.z + Math.cos(t) * d, f = (s.levels?.floorAt?.(x, p.y, z)) ?? p.y - 1.4; s.goto(x, f + .1, z, Math.atan2(x - p.x, z - p.z) * 180 / Math.PI, 0); s.step(6); if (s.interact.current?.id === id) return 'ok'; } return 'no prompt'; }, s.interact); if (r !== 'ok' && stuck === 0) problems.push(`${name}: ${s.interact} ${r}`); await sim((id) => { window.__sim.interact.use(id); }, s.interact); await step(5); if (SHOTS) await shot(name); await sim(() => { for (let k = 0; k < 6 && window.__sim.ui.blocking; k++) { const b = [...document.querySelectorAll('.modal .btn, .sheet .btn')].pop(); if (b && k < 2) b.click(); else window.__sim.ui.closeTop(); window.__sim.step(2); } }); await step(16); }
      else if (s.type === 'app') { if (SHOTS) { await sim(() => window.__sim.objective.action?.run()); await step(4); await page.waitForTimeout(350); await shot(name); await sim(() => window.__sim.ui.apps.close?.()); await step(3); } await sim((q) => window.__sim.ui.apps.completeTask(q.app, q.task, 92, {}), s); await step(16); }
      else if (s.type === 'machine') { if (SHOTS) { await sim((q) => { const s = window.__sim, p = s.machines.get(q.machine).seat(s); s.goto(p.x + 3, p.y - 1, p.z + 3, 45, 0); }, s); await step(10); await shot(name); } await sim(([q, score]) => { const b = window.__sim.bus; b.emit('machine:task', { machine: q.machine, task: q.task, score }); b.emit('machine:exit', { machine: q.machine }); }, [s, WORST ? 40 : 92]); await step(16); }
      else if (s.type === 'choice') { if (await page.$('.ms-opts button')) { if (SHOTS) { await page.waitForTimeout(260); await shot(name); } await tap('.ms-opts button' + PICK); await step(2); if (SHOTS) { await page.waitForTimeout(120); await shot(name + '-after'); } await tap('.ms-dlg .btn-primary'); } await step(12); }
      else if (s.type === 'quiz') { for (let k = 0; k < 4 && await page.$('.ms-opts button[data-best]:not(:disabled)'); k++) { await tap(`.ms-opts button${PICK}:not(:disabled)`); await step(2); if (SHOTS && !k) { await page.waitForTimeout(120); await shot(name); } await tap('.ms-dlg .btn-primary'); await step(2); } await step(12); }
      else { await tap('.ms-dlg .btn-primary'); await step(12); }
    }
    await step(14); const end = await sim((id) => ({ ...window.__sim.state.get('missions')[id], sheet: !!document.querySelector('.ms-debrief') }), m.id); if (SHOTS) { await page.waitForTimeout(260); await shot(m.id + '-99-debrief'); } await sim(() => { document.querySelector('.ms-debrief .btn-primary')?.click(); }); await step(6);
    if (end.status !== 'done') problems.push(m.id + ' did not finish'); else done++; log(`${m.id}: ${end.status}, score ${end.score}, ${end.stars} stars, debrief ${end.sheet}, ${guard} rounds, ${((Date.now() - t0) / 1000).toFixed(1)} s | ${trail.join(' ')}`);
  }
  await sim(() => window.__sim.goto(-20, 0, 60, 0)); await step(30); const home = await sim(() => ['ms-theo', 'ms-priyanka', 'ms-devon'].filter((id) => !window.__sim.npc.get(id).hidden)); if (home.length) problems.push('still on stage: ' + home);
  log(`${done} of ${plan.length} missions played to the end, ${problems.length} problems`); problems.forEach((p) => log('PROBLEM ' + p)); if (problems.length) process.exitCode = 1;
};
