// Working yard: walk every route on foot (street to entrance, hoist, crossing, aisle, bays, gate A), check that each deficiency can be seen from the ground,
// that every board opens, and that the zone stays inside its budget.
//   node tools/play.mjs tests/yard.play.mjs --query "skip=1&fresh=1&q=low&only=structure,materials,sky,terrain,facade,props-site,props-mep,props-interior,props-medical,npc,score,inspect,machines,hoist,yard"
export default async ({ sim, step, log }) => {
  let bad = 0; const ok = (name, c, v = '') => { log((c ? 'PASS ' : 'FAIL ') + name, typeof v === 'string' ? v : JSON.stringify(v)); if (!c) bad++; };
  const routes = {
    'street, turnstile, walkway, main entrance': [[69.05, 75], [69.05, 71.6], [69.05, 69], [69, 62.3], [69, 40], [67.5, 38.75], [47, 38.8], [43, 38.6], [42.9, 37.3]],
    'entrance to the hoist': [[43, 38.7], [34, 38.75], [31, 39.4], [22.5, 39.45]],
    'crossing, aisle, gate A': [[71, 67], [69, 65.6], [69, 64], [66.6, 64], [59.4, 64], [58.8, 59], [50, 59.2], [34, 58.3], [17, 58.4], [2, 58.8], [-1, 62.4], [-5.6, 66], [-6.5, 75]],
    'between the bays, the short cut': [[49.3, 59], [49.3, 56.4], [49.3, 48], [49.2, 44], [49, 40.6], [49, 38.9]],
    'round the truck': [[27.2, 58], [27.15, 53], [26.4, 50.9], [20, 50.7], [16.3, 50.8], [16.1, 45.6]],
    'tool crib and washout': [[17, 58.4], [25.2, 60.9], [25.5, 63.2], [25.6, 66.6]],
    'fuel, block and board bays': [[33, 61.6], [39.4, 61], [39.4, 66.6], [39.9, 67.3], [43.2, 68.7], [49.7, 68.7], [49.6, 61]],
    'break area to the hydrant': [[49.8, 60.9], [53.5, 60.9], [58.6, 62.2], [59.6, 66.4], [57.4, 66.2]],
  };
  await sim(() => { window.__sim.falls = []; window.__sim.bus.on('player:fall', (f) => window.__sim.falls.push(f.height)); });
  for (const [name, pts] of Object.entries(routes)) {
    await sim((p) => { const S = window.__sim; S.goto(p[0], S.terrain.height(p[0], p[1]) + .1, p[1], 0); }, pts[0]); await step(20); let stuck = null, frames = 0;
    for (const p of pts.slice(1)) {
      let hit = false; for (let n = 0; n < 70 && !hit; n++) { // steer again every 12 frames, like a thumb on the stick
        const d = await sim(([x, z]) => { const S = window.__sim, P = S.player.pos, d = Math.hypot(x - P.x, z - P.z); if (d > .4) { S.player.yaw = Math.atan2(-(x - P.x), -(z - P.z)); S.input.synthetic = { move: { x: 0, y: 1 }, sprint: d > 3 }; } else S.input.synthetic = null; return [d, P.x, P.y, P.z]; }, p);
        if (d[0] <= .4) { hit = true; break; } await step(12); frames += 12; stuck = d;
      }
      if (!hit) { ok(name, false, `stuck on the way to ${p} at ${stuck.slice(1).map((v) => v.toFixed(2))}`); stuck = 'x'; break; }
    }
    await sim(() => { window.__sim.input.synthetic = null; }); if (stuck !== 'x') ok(name, true, `${(frames / 60).toFixed(0)} s on foot`);
  }
  ok('no falls', !(await sim(() => window.__sim.falls.length)));

  // every target: a place to stand within 8 m with a clear line from the eyes to the target
  const res = await sim(async () => {
    const S = window.__sim, M = await import('/src/world/yard.js'), T = M.DEFICIENCIES, V = S.player.pos.constructor, out = [];
    for (const d of T) {
      const at = new V(...d.at), e = new V(); let best = null, tried = 0;
      for (const r of [2.6, 3.4, 1.8, 4.4, 5.6, 7]) { for (let i = 0; i < 20 && !best; i++) { const a = i / 20 * Math.PI * 2 + .1, x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r; if (x < -9 || x > 106 || z < 38 || z > 69.8) continue; const y = S.terrain.height(x, z); e.set(x, y + 1.66, z); if (e.distanceTo(at) > 8 || !S.physics.clear(e, at, d.r)) continue; tried++; S.goto(x, y + .02, z, 0); S.step(6); const p = S.player.pos; if (Math.hypot(p.x - x, p.z - z) < .06 && Math.abs(p.y - y) < .12) best = [+x.toFixed(1), +y.toFixed(2), +z.toFixed(1), Math.round(Math.atan2(-(at.x - x), -(at.z - z)) * 180 / Math.PI), +e.distanceTo(at).toFixed(1)]; } if (best) break; }
      out.push([d.id, best, tried, d.answers.filter((q) => q.ok).length === 1 && d.answers.length === 3 && !/[\u2013\u2014]/.test(JSON.stringify(d))]);
    }
    return { out, kinds: T.map((d) => d.kind), errors: S.errors, missing: [...S.props.missing] };
  });
  for (const [id, best, tried, good] of res.out) ok('visible ' + id, best && good, best ? `from [${best.slice(0, 3)}] yaw ${best[3]}, ${best[4]} m` : `no spot, ${tried} tried`);
  ok('14 findings with a good one', res.out.length === 14 && res.kinds.filter((q) => q === 'good').length === 1, String(res.out.length));

  // boards and papers: every one opens a dialog and closes again
  const uses = await sim(async () => { const S = window.__sim, C = await import('/src/world/yard_content.js'), out = []; for (const { id } of C.NOTES) { const it = S.interact.get(id); it?.use(S); const m = document.querySelector('.modal'), t = m?.innerText || ''; out.push([id, t.length, /[\u2013\u2014]/.test(t)]); S.ui.closeTop(); document.querySelectorAll('.modal-wrap').forEach((n) => n.remove()); } return out; });
  for (const [id, n, dash] of uses) ok('opens ' + id, n > 200 && !dash, n + ' characters');
  const crew = await sim(async () => { const S = window.__sim, C = await import('/src/world/yard_content.js'); return { gone: C.people(S.terrain.height.bind(S.terrain)).map((p) => p.id).filter((id) => !S.npc.get(id)), talks: Object.keys(C.TALK).filter((id) => !S.npc.dialogues.has(id)) }; }); ok('crew and dialogues registered', !crew.gone.length && !crew.talks.length, crew);
  ok('no missing props, no errors', !res.missing.length && !res.errors.length, [...res.missing, ...res.errors].join(' | ').slice(0, 600));
  const st = await sim(() => { const z = window.__sim.zones.get('yard'); let m = 0, t = 0; z.detail.traverse((o) => { if (o.isMesh) { m++; const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } }); return { draws: m, tris: Math.round(t), ms: z.stats.ms }; });
  ok('budget: 120k triangles, 40 draw calls', st.draws <= 40 && st.tris <= 120000, st);
  if (bad) throw new Error(bad + ' checks failed');
};
