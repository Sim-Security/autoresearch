// Excavation: walk every route on foot (rim, wall top, trench by ladder, foot bridge, stair, footings, rig, sump, ramp, haul road), check that each deficiency can be seen
// from somewhere a person can stand, that every reading opens, that the crew is there and that the zone stays inside its budget.
//   node tools/play.mjs tests/excavation.play.mjs --query "skip=1&fresh=1&q=low&only=structure,materials,sky,terrain,facade,props-site,props-mep,props-interior,props-medical,npc,score,inspect,excavation"
export default async ({ sim, step, log }) => {
  let bad = 0; const ok = (name, c, v = '') => { log((c ? 'PASS ' : 'FAIL ') + name, typeof v === 'string' ? v : JSON.stringify(v)); if (!c) bad++; };
  const routes = {
    'over the windrow, viewpoint, along the wall top': [[-3.2, 4.3], [-7, 4.3], [-12, 4.3], [-10, 6], [-9.6, 9], [-9.3, 16], [-9, 24], [-9, 27]],
    'rim to the trench, bridge, spoil side': [[-9.6, 1.5], [-11.8, -6], [-12, -12.9], [-16.5, -13.1], [-20, -13], [-20, -15.1], [-20, -17.5], [-16.6, -16.9]],
    'south side of the trench to the gas main': [[-20, -12.9], [-23.4, -12.9], [-28, -12.8], [-29.1, -13.2]],
    'stair down, past the hole in the wall': [[-15.2, 33.2], [-15.2, 30.5], [-15.2, 26], [-15.2, 19.6], [-15.4, 16.9], [-16.5, 16], [-16.4, 13]],
    'walkway along the wall to the corner': [[-16.4, 13], [-15.9, 9], [-15.7, 4], [-17.6, -1], [-18, -10.4], [-34, -10.6]],
    'between the footings': [[-15.6, 19], [-18.2, 19.7], [-22.9, 19.9], [-23.1, 16.4], [-23.6, 15.2], [-23.1, 14.1], [-22.9, 10], [-28.3, 10.4], [-28.2, 16], [-30.4, 19]],
    'stair up': [[-15.6, 18.6], [-15.2, 19.6], [-15.2, 24], [-15.2, 29], [-15.2, 32.8]],
    'round the wall mock-up': [[-15.2, 33.2], [-13.1, 34], [-13.1, 36.7], [-17, 37.1], [-20.4, 36.6], [-20.4, 33.8], [-20.3, 32.1], [-27.5, 32.2], [-27.6, 39], [-22, 39.8]],
    'ramp, pit floor, undercut, sump': [[-34, 43], [-34, 30], [-34, 20], [-33, 9], [-37, 4], [-39, -4], [-46.8, -2], [-46, -7.2], [-44, -9.6]],
    'round the rig to the caissons': [[-36.2, 8], [-36.3, 18.6], [-36, 8], [-43, 7.6], [-47.1, 9.3], [-47.4, 12.4], [-47.6, 14.4], [-47.6, 16.8]],
    'haul road, silt fence, hose, gate A': [[-34, 43], [-31, 46.4], [-28.6, 53], [-43, 53.4], [-37, 57.5], [-27, 56.6], [-14.6, 57.6], [-10.6, 59.6], [-6.5, 62], [-6.5, 75]],
  };
  await sim(() => { window.__sim.falls = []; window.__sim.bus.on('player:fall', (f) => window.__sim.falls.push(+f.height.toFixed(2))); if (window.__sim.incidents) window.__sim.incidents.enabled = false; });
  const walk = async (name, pts, y) => {
    await sim(([p, y]) => { const S = window.__sim; S.goto(p[0], (y ?? S.terrain.height(p[0], p[1])) + .25, p[1], 0); }, [pts[0], y]); await step(24); let stuck = null, frames = 0;
    for (const p of pts.slice(1)) {
      let hit = false; for (let n = 0; n < 60 && !hit; n++) { // steer again every 12 frames, like a thumb on the stick
        const d = await sim(([x, z]) => { const S = window.__sim, P = S.player.pos, d = Math.hypot(x - P.x, z - P.z); if (d > .4) { S.player.yaw = Math.atan2(-(x - P.x), -(z - P.z)); S.input.synthetic = { move: { x: 0, y: 1 }, sprint: d > 3 }; } else S.input.synthetic = null; return [d, P.x, P.y, P.z]; }, p);
        if (d[0] <= .4) { hit = true; break; } await step(12); frames += 12; stuck = d;
      }
      if (!hit) { ok(name, false, `stuck on the way to ${p} at ${stuck.slice(1).map((v) => v.toFixed(2))}`); stuck = 'x'; break; }
    }
    await sim(() => { window.__sim.input.synthetic = null; }); if (stuck !== 'x') ok(name, true, `${(frames / 60).toFixed(0)} s on foot`);
  };
  for (const [name, pts] of Object.entries(routes)) await walk(name, pts);
  // the ladder in the good box, both ways, and along the pipe to the open cut
  const at = () => sim(() => { const p = window.__sim.player.pos; return [p.x, p.y, p.z]; }), push = async (yaw, n, y = 1) => { await sim(([a, y]) => { const S = window.__sim; S.player.yaw = a * Math.PI / 180; S.input.synthetic = { move: { x: 0, y } }; }, [yaw, y]); await step(n); await sim(() => { window.__sim.input.synthetic = null; }); await step(6); };
  await sim(() => { const S = window.__sim; S.goto(-12.3, S.terrain.height(-12.3, -15.02) + .1, -15.02, 90); }); await step(20); await push(90, 260); let p = await at(); ok('ladder down into the trench', p[1] < -2.2, p.map((v) => +v.toFixed(2)));
  await walk('trench floor, box to open cut', [[p[0], p[2]], [-16.5, -14.9], [-19.5, -14.9]], -2.55); await walk('back to the ladder', [[-19.5, -14.9], [-15, -14.95]], -2.55); await push(-90, 330); p = await at(); ok('ladder up and out', p[1] > -.5 && p[0] > -13.6, p.map((v) => +v.toFixed(2)));
  const falls = await sim(() => window.__sim.falls); ok('no falls', !falls.length, falls);

  // every target: a place to stand within 8 m with a clear line from the eyes to the target
  const res = await sim(async () => {
    const S = window.__sim, M = await import('/src/world/excavation.js'), T = M.DEFICIENCIES, V = S.player.pos.constructor, out = [];
    for (const d of T) {
      const at = new V(...d.at), e = new V(); let best = null, tried = 0;
      for (const r of [2.6, 3.4, 1.8, 4.4, 5.6, 7]) { for (let i = 0; i < 20 && !best; i++) { const a = i / 20 * Math.PI * 2 + .1, x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r, y = S.terrain.height(x, z); e.set(x, y + 1.66, z); if (e.distanceTo(at) > 8 || Math.abs(e.y - at.y) > 3 || !S.physics.clear(e, at, d.r)) continue; tried++; S.goto(x, y + .06, z, 0); S.step(10); const p = S.player.pos; if (Math.hypot(p.x - x, p.z - z) < .1 && Math.abs(p.y - y) < .3) best = [+x.toFixed(1), +p.y.toFixed(2), +z.toFixed(1), Math.round(Math.atan2(-(at.x - x), -(at.z - z)) * 180 / Math.PI), +e.distanceTo(at).toFixed(1)]; } if (best) break; }
      out.push([d.id, best, tried, d.answers.filter((q) => q.ok).length === 1 && d.answers.length === 3 && !/[\u2013\u2014]/.test(JSON.stringify(d))]);
    }
    return { out, n: T.length, good: T.filter((d) => d.kind === 'good').length, errors: S.errors, missing: [...S.props.missing] };
  });
  for (const [id, best, tried, good] of res.out) ok('visible ' + id, best && good, best ? `from [${best.slice(0, 3)}] yaw ${best[3]}, ${best[4]} m` : `no spot, ${tried} tried`);
  ok('fourteen or more to find, some of them good', res.n >= 14 && res.good >= 1, [res.n, res.good]);

  // everything that can be read opens a window with a real text in it
  const uses = await sim(async () => { const S = window.__sim, M = await import('/src/world/excavation.js'), out = []; for (const { id } of M.READ) { const it = S.interact.get(id); it?.use(S); const t = document.querySelector('.modal')?.innerText || ''; out.push([id, t.length, /[\u2013\u2014]/.test(t)]); S.ui.closeTop(); document.querySelectorAll('.modal-wrap').forEach((n) => n.remove()); } return out; });
  for (const [id, n, dash] of uses) ok('opens ' + id, n > 200 && !dash, n + ' characters');
  const crew = await sim(async () => { const M = await import('/src/world/excavation.js'); return M.CREW.map((c) => [c.id, !!window.__sim.npc.get(c.id)]); }); ok('crew of twelve', crew.length === 12 && crew.every((c) => c[1]), crew.filter((c) => !c[1]));
  const st = await sim(() => { const S = window.__sim, z = S.zones.list.find((q) => q.id === 'excavation'); let calls = 0, tris = 0; z.detail.traverse((o) => { if (o.isMesh) { calls++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } }); return { calls, tris: Math.round(tris), ms: z.stats.ms, errors: S.errors, missing: [...S.props.missing] }; });
  ok('budget', st.tris <= 120000 && st.calls <= 40, st); ok('no errors, no missing props', !st.errors.length && !st.missing.length, [st.errors.slice(0, 3), st.missing]); if (bad) throw new Error(bad + ' checks failed');
};
