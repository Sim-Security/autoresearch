// Level 5: walk the main loop on foot from stair A to the hoist landing and back, and check that every deficiency can be seen from the floor.
//   node tools/play.mjs tests/l5.play.mjs --query "skip=1&fresh=1&q=low&only=structure,materials,sky,terrain,facade,props-site,props-mep,props-interior,props-medical,npc,score,inspect,l5,l6"
export default async ({ sim, step, log }) => {
  let bad = 0; const ok = (name, c, v = '') => { log((c ? 'PASS ' : 'FAIL ') + name, typeof v === 'string' ? v : JSON.stringify(v)); if (!c) bad++; };
  const routes = {
    'stair A, north corridor, stair B': [[10.9, 15.4], [8, 15.4], [7.4, 11.4], [14.6, 10.9], [22, 10.9], [24.6, 12], [32.6, 12.4], [37, 11.6], [45.2, 12], [46.9, 15.4], [43.6, 15.4]],
    'stair B, east and south corridors, hoist landing': [[43.6, 15.4], [46.9, 15.4], [47.1, 21], [47, 24.6], [42, 23.6], [36.6, 23.8], [32.8, 25.4], [26.6, 25.2], [20, 24.6], [18.1, 26.4], [17.4, 31], [17.1, 35.4]],
    'hoist landing, stripping bay, west corridor, stair A': [[17.1, 35.4], [17.4, 27.6], [15.4, 24.8], [9.7, 24.2], [9.6, 28.2], [7.3, 30.2], [7, 28.4], [6.9, 24.6], [7.3, 19], [8, 15.4], [10.9, 15.4]],
    'north rooms and the empty post': [[8, 13.6], [8.3, 11.4], [12.4, 8.8], [14.6, 6.6], [17.9, 6.6], [17.8, 3], [12.4, 2.4], [11.2, 6.4], [6.4, 6.7], [7.3, 11.4]],
    'elevator lobby to the shaft': [[20.2, 18], [22, 18], [32, 18], [33.8, 17.2], [33.8, 13.4], [38.4, 13.8]],
  };
  await sim(() => { window.__sim.falls = []; window.__sim.bus.on('player:fall', (f) => window.__sim.falls.push(f.height)); });
  for (const [name, pts] of Object.entries(routes)) {
    await sim((p) => window.__sim.goto(p[0], 18.02, p[1], 0), pts[0]); await step(20); let stuck = null, frames = 0;
    for (const p of pts.slice(1)) {
      let hit = false; for (let n = 0; n < 60 && !hit; n++) { // steer again every 12 frames, like a thumb on the stick
        const d = await sim(([x, z]) => { const S = window.__sim, P = S.player.pos, d = Math.hypot(x - P.x, z - P.z); if (d > .35) { S.player.yaw = Math.atan2(-(x - P.x), -(z - P.z)); S.input.synthetic = { move: { x: 0, y: 1 }, sprint: false }; } else S.input.synthetic = null; return [d, P.x, P.y, P.z]; }, p);
        if (d[0] <= .35) { hit = true; break; } await step(12); frames += 12; stuck = d;
      }
      if (!hit) { ok(name, false, `stuck on the way to ${p} at ${stuck.slice(1).map((v) => v.toFixed(2))}`); stuck = 'x'; break; }
    }
    await sim(() => { window.__sim.input.synthetic = null; }); if (stuck !== 'x') ok(name, true, `${(frames / 60).toFixed(0)} s on foot`);
  }
  const y = await sim(() => window.__sim.player.pos.y); ok('still on Level 5, no falls', Math.abs(y - 18) < .1 && !(await sim(() => window.__sim.falls.length)), { y: +y.toFixed(2) });

  // every target: a place to stand within 8 m with a clear line from the eyes to the target
  const res = await sim(async () => {
    const S = window.__sim, M = await import('/src/world/zone_l5.js'), T = M.DEFICIENCIES, V = S.player.pos.constructor, out = [];
    for (const d of T) {
      const at = new V(...d.at), e = new V(); let best = null, tried = 0;
      for (const r of [2.6, 3.4, 1.8, 4.4, 5.6, 7]) { for (let i = 0; i < 20 && !best; i++) { const a = i / 20 * Math.PI * 2 + .1, x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r; if (x < .4 || x > 53.6 || z < .4 || z > 35.6) continue; e.set(x, 19.66, z); if (e.distanceTo(at) > 8 || !S.physics.clear(e, at, d.r)) continue; tried++; S.goto(x, 18.02, z, 0); S.step(6); const p = S.player.pos; if (Math.hypot(p.x - x, p.z - z) < .06 && Math.abs(p.y - 18) < .06) best = [+x.toFixed(1), +z.toFixed(1), Math.round(Math.atan2(-(at.x - x), -(at.z - z)) * 180 / Math.PI), +e.distanceTo(at).toFixed(1)]; } if (best) break; }
      out.push([d.id, best, tried, d.answers.filter((q) => q.ok).length === 1 && d.answers.length === 3]);
    }
    return { out, kinds: T.map((d) => d.kind), errors: S.errors, missing: [...S.props.missing] };
  });
  for (const [id, best, tried, good] of res.out) ok('visible ' + id, best && good, best ? `from [${best[0]}, 18, ${best[1]}] yaw ${best[2]}, ${best[3]} m` : `no spot, ${tried} tried`);
  ok('between 12 and 18 deficiencies with 1 or 2 good ones', res.out.length >= 12 && res.out.length <= 18 && res.kinds.filter((q) => q === 'good').length === 2, String(res.out.length));

  // interactions: every one is reachable, opens a dialog, and closes again
  const uses = await sim(() => { const S = window.__sim, out = []; for (const id of ['l5-rs05', 'l5-breaks', 'l5-curebox', 'l5-core-permit', 'l5-points', 'l5-sfrm', 'l5-gauge', 'l5-riser-clamp']) { const it = S.interact.get(id); it.use(S); const m = document.querySelector('.modal'), t = m?.innerText || ''; out.push([id, t.length, /[\u2013\u2014]/.test(t)]); S.ui.closeTop(); document.querySelectorAll('.modal-wrap').forEach((n) => n.remove()); } return out; });
  for (const [id, n, dash] of uses) ok('opens ' + id, n > 200 && !dash, n + ' characters');
  ok('no missing props, no errors', !res.missing.length && !res.errors.length, [...res.missing, ...res.errors].join(' | ').slice(0, 600));
  const st = await sim(() => { const z = window.__sim.zones.get('l5'); let m = 0, t = 0; z.detail.traverse((o) => { if (o.isMesh) { m++; const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } }); return { draws: m, tris: Math.round(t), ms: z.stats.ms }; });
  ok('budget: 160k triangles, 70 draw calls', st.draws <= 70 && st.tris <= 160000, st);
  if (bad) throw new Error(bad + ' checks failed');
};
