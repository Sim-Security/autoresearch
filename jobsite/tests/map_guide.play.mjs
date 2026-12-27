// Follows the blue marker on foot. A job is started and "Show me the way" is pressed with real taps, then somebody walks from marker to marker until the map says they are there.
//   node tools/play.mjs tests/map_guide.play.mjs --size 390x844 --query "skip=1&fresh=1&q=low"        TRIP=0,1 for some of them
export default async ({ page, step, log, shot }) => {
  const S = (body, arg) => page.evaluate(([b, x]) => new Function('S', 'x', b)(window.__sim, x), [body, arg]), ok = (c, what, v) => { log((c ? 'PASS ' : 'FAIL ') + what, v === undefined ? '' : JSON.stringify(v)); if (!c) throw new Error(what); };
  await S(`window.WP = []; S.bus.on('map:waypoint', (e) => WP.push(e)); if (S.incidents) S.incidents.enabled = false; S.state.set('role', 'superintendent'); S.state.set('onboarded', true); S.state.set('ppe', true); S.renderer.render0 = S.renderer.render; for (const z of S.zones.list) if (z.exterior) S.zones.ensure(z)`); await step(10);
  const press = async (sel, wait = 300) => { const b = await S(`const e = [...document.querySelectorAll(x[0])].find((q) => q.getClientRects().length && (!x[1] || q.textContent.includes(x[1]))); if (!e) return null; e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]`, Array.isArray(sel) ? sel : [sel]); if (!b) throw new Error('nothing to press: ' + sel); await page.touchscreen.tap(...b); await page.waitForTimeout(wait); };

  // One person on foot: face the marker, walk, step aside when something is in the way. Stairs are walked in tests/walk.play.mjs, so here they are taken in one go
  await S(`window.FOLLOW = (max) => { const p = S.player, said = []; let last = null, stuck = 0, side = 0, n = 0, stairs = 0, far = 0; S.renderer.render = () => {}; const q = p.pos.clone();
      for (; n < max && S.map.waypoint; n++) { const w = S.map.waypoint, m = w.next || w.at; if (w.step !== last) { said.push(w.step); last = w.step; } const leg = S.map.route(p.pos.toArray(), w.at, { prefer: w.stair }).legs[0];
        if (leg?.kind === 'stair') { stairs++; const e = leg.mark; p.teleport(e[0], e[1] + .05, e[2], p.yaw); S.step(30); continue; }
        const yaw = Math.atan2(-(m[0] - p.pos.x), -(m[2] - p.pos.z)); p.yaw = yaw + side; S.input.synthetic = { move: { x: 0, y: 1 } }; const b = p.pos.clone(); S.step(12); const d = b.distanceTo(p.pos); far += d; if (d < .12) { stuck++; side = (stuck % 8 < 4 ? 1 : -1) * (.6 + (stuck % 4) * .4); S.step(1); } else if (side) { side *= .55; if (Math.abs(side) < .1) { side = 0; } } if (stuck > 60) break; }
      S.input.synthetic = null; S.renderer.render = S.renderer.render0; S.step(2); return { said, stuck, stairs, metres: Math.round(far), there: !S.map.waypoint, at: p.pos.toArray().map((v) => +v.toFixed(1)), left: S.map.waypoint?.at }; }`);

  const trips = [
    { from: [71.2, .1, 67.2, 0], to: 'gc-trailer', must: [/step|door/i] }, { from: [71.2, .1, 67.2, 0], to: 'entrance', must: [/painted crossing/i] }, { from: [43, .1, 39.4, 0], to: 'l4-corridor', must: [/[Ss]tair [AB]/, /4/] }, { from: [30, 13.6, 11.55, 0], to: 'steel-wing', must: [/[Ss]tair/] }, { from: [20, .1, 11.55, 0], to: 'hospital', must: [/bridge/i] }, { from: [71.2, .1, 67.2, 0], to: 'pit-rim', must: [] }, { from: [43, .1, 39.4, 0], to: 'mobile-crane', must: [] },
  ], some = process.env.TRIP?.split(',').map(Number);
  for (const [i, t] of trips.entries()) { if (some && !some.includes(i)) continue; await S(`S.map.clear(true); S.player.teleport(...x.from); S.step(5); S.map.walkTo(x.to)`, t); const r = await S('return FOLLOW(1500)'); log(`${i} ${t.to}: ${r.metres} m on foot, ${r.stairs} stairs, ${r.stuck} bumps`, r.said.join(' / ')); ok(r.there && t.must.every((q) => q.test(r.said.join(' '))), 'the markers lead to ' + t.to, r.there ? undefined : r); }
  if (some) return;

  // The same from a job: tap the task strip, tap "Show me the way"
  await S(`S.player.teleport(43, .1, 41, 0); S.missions.impl.start('fc-1-huddle', { restart: true, force: true, brief: false }) || S.missions.impl.start(S.missions.list('field-coordinator')[0].id, { restart: true, force: true, brief: false })`); await step(20);
  for (let i = 0; i < 12 && !(await S('return !!S.objective?.at && Math.abs(S.objective.at.y - S.player.pos.y) > 3')); i++) { await S('const a = S.missions.impl.active; a && S.missions.impl.finishStep(100, "test"); while (S.ui.modalCount) S.ui.closeTop();'); await step(20); }
  const job = await S('return { text: S.objective.text, hint: S.objective.hint, at: S.objective.at.toArray(), id: S.missions.impl.active.id, step: S.missions.impl.active.index }'); log('job step:', JSON.stringify(job)); await S('WP.length = 0; S.missions.impl.panel()'); await page.waitForTimeout(350); await shot('guide-sheet'); await press(['.ms-panel button', 'Show me the way'], 400); await step(3); await shot('guide-start');
  const w = await S('return { ...S.map.waypoint, toast: S.ui.layers.toast.innerText }'); ok(!/Walk to Walk/.test(w.toast) && /This way/.test(w.toast), 'the message says where to go first', w.toast); ok(Math.hypot(w.next[0] - job.at[0], w.next[1] - job.at[1], w.next[2] - job.at[2]) > 3, 'the marker is on the first leg, not behind the wall', w.next);
  const named = (job.hint || '').match(/[Ss]tair ([AB])/); if (named) ok(w.stair === 'stair ' + named[1], 'the way uses the stair the hint names', w.stair);
  const r = await S('return FOLLOW(1500)'); log(r.said.join(' / ')); ok(r.there || (await S('return S.missions.impl.active?.index')) !== job.step, 'the way ends at the job', r.at); await S('S.step(5)'); await shot('guide-end');
  ok((await S('return S.errors.length')) === 0, 'no errors', await S('return S.errors')); log('PASS guide');
};
