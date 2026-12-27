// Ground truth checks: height() agrees with the colliders, no cracks round the building, gates are walkable, digging works.
//   node tools/play.mjs tests/terrain.play.mjs --query "skip=1&fresh=1&q=low&only=structure,terrain,city"   (bare frame)
//   node tools/play.mjs tests/terrain.play.mjs --query "skip=1&fresh=1&q=low"                                (everything loaded)
export default async ({ sim, step, log, shot }) => {
  const ok = (name, c, v) => { log((c ? 'PASS ' : 'FAIL ') + name, JSON.stringify(v ?? '')); if (!c) throw new Error(name); };
  const at = () => sim(() => { const p = window.__sim.player; return { x: +p.pos.x.toFixed(2), y: +p.pos.y.toFixed(2), z: +p.pos.z.toFixed(2), g: p.grounded, s: p.surface }; });
  const go = async (x, y, z, yaw, frames) => { await sim(([x, y, z, yaw]) => { window.__sim.goto(x, y, z, yaw); }, [x, y, z, yaw]); await step(12); await sim(() => { window.__sim.input.synthetic = { move: { x: 0, y: 1 }, sprint: false }; }); await step(frames); await sim(() => { window.__sim.input.synthetic = null; }); return at(); };
  const r = await sim(() => {
    const S = window.__sim, T = S.terrain, R = S.rng('probe'), bad = []; let worst = 0, n = 0, t0 = performance.now(); const groups = (0xffff << 16) | S.physics.G.TERRAIN;
    S.physics.step(1 / 60);
    for (let i = 0; i < 6000; i++) { const x = -88 + R() * 210, z = -60 + R() * 150; if (S.cfg.inRect(S.cfg.PLAN.building, x, z, .05)) continue; if (x > 25 && x < 29 && z > -11 && z < -7) continue; const h = S.physics.ray({ x, y: 60, z }, { x: 0, y: -1, z: 0 }, 90, { groups }); const y = T.height(x, z); if ([0, -.08, .05].some((o) => Math.abs(y - o) < 1e-6)) continue; /* raised paving is a separate collider */ n++; const d = h ? Math.abs(h.point.y - y) : 9; if (d > .02) bad.push([+x.toFixed(1), +z.toFixed(1), +y.toFixed(2), h && +h.point.y.toFixed(2)]); else worst = Math.max(worst, d); }
    const t1 = performance.now(); let q = 0; for (let i = 0; i < 100000; i++) q += T.height(-50 + (i % 317) * .3, -20 + (i % 211) * .4); return { n, bad: bad.length, sample: bad.slice(0, 5), worst, ms: +(t1 - t0).toFixed(1), usPerHeight: +((performance.now() - t1) / 100).toFixed(2), q: q !== 0 };
  }); ok('height() matches the collider', r.bad === 0, r);
  // The bare frame is open on every side. With the facade in place people use its two entrances
  const closed = await sim(() => !!window.__sim.zones.get('facade')), ways = closed ? [['south entrance', 42.3, 40, 0], ['west ambulance entrance', -4, 21, -90]] : [['south', 30, 40, 0], ['north', 40, -3.6, 180], ['west', -4, 12, -90], ['east', 58, 12, 90], ['corner', -2.5, 39, -45]];
  for (const [n, x, z, yaw] of ways) { const p = await go(x, -.1, z, yaw, 130); ok('grade to Level 1 slab, ' + n, Math.abs(p.y) < .05 && await sim(([x, z]) => window.__sim.cfg.inRect(window.__sim.cfg.PLAN.building, x, z), [p.x, p.z]), p); }
  let p = await go(69.05, -.1, 68, 180, 150); ok('out of the pedestrian gate onto the sidewalk', p.z > 73 && p.y > -.2, p);
  p = await go(-6.5, -.1, 66, 180, 200); ok('through gate A to the street', p.z > 74.5, p);
  p = await go(20, 0, 73.1, 90, 200); ok('along the covered walkway', p.x < 12 && p.y > -.2 && p.y < .1 && Math.abs(p.z - 73.1) < .3, p);
  p = await go(6, -1.2, -9, 90, 200); ok('walk out of the trench at its end', p.y > -.4, p);
  p = await go(-34, -.1, 41, 0, 420); ok('down the truck ramp to the pit floor', p.y < -4.8 && p.y > -5.3, p);
  p = await go(27, -.1, -5, 0, 160); ok('over the steel plate', p.z < -10.5, p);
  p = await go(33, -.1, -2.4, 0, 200); ok('orange fence keeps people off the trench edge', p.z > -7.6, p);
  const d = await sim(() => { const T = window.__sim.terrain, a = T.height(-30, 0), t0 = performance.now(); let v = 0; for (let i = 0; i < 10; i++) v += T.dig(-30, 0, 1, .2); const t1 = performance.now(); return { a, v: +v.toFixed(2), ms: +((t1 - t0) / 10).toFixed(3), b: T.height(-30, 0) }; });
  await step(3); const e = await sim(() => { const S = window.__sim, h = S.physics.ray({ x: -30.1, y: 5, z: .1 }, { x: 0, y: -1, z: 0 }, 30); return { ray: +h.point.y.toFixed(2), height: +S.terrain.height(-30.1, .1).toFixed(2) }; }); ok('digging lowers mesh, height() and collider together', d.b < d.a - .8 && Math.abs(e.ray - e.height) < .02, { ...d, ...e });
  const c = await sim(() => { const S = window.__sim, t0 = performance.now(); for (let i = 0; i < 20; i++) { S.terrain.dig(-26, 3, 1, .1); S.terrain._flush(); } return +((performance.now() - t0) / 20).toFixed(2); }); ok('dig + collider rebuild under 4 ms', c < 4, c);
  await sim(() => { const T = window.__sim.terrain; for (let i = 0; i < 5; i++) { T.dig(-22, 6 + i * .9, 1.1, .7); T.fill(-18, 6 + i * .8, 1.6, .35); } window.__sim.goto(-25, -5, 12, -30, -20); }); await step(5); await shot('dig');
  await sim(() => window.__sim.terrain.restore()); await step(12); const back = await sim(() => window.__sim.terrain.height(-30, 0)); ok('restore() puts the ground back', Math.abs(back - d.a) < .001, back);
};
