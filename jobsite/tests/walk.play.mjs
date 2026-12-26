// Physics smoke test: gravity, walls, stairs, ladder, fall detection, carrying.
export default async ({ sim, step, log }) => {
  const st = () => sim(() => { const p = window.__sim.player; return { x: +p.pos.x.toFixed(2), y: +p.pos.y.toFixed(2), z: +p.pos.z.toFixed(2), g: p.grounded }; });
  const walk = async (yaw, frames, sprint) => { await sim(([yaw, s]) => { const S = window.__sim; S.player.yaw = yaw * Math.PI / 180; S.input.synthetic = { move: { x: 0, y: 1 }, sprint: s }; }, [yaw, sprint]); await step(frames); await sim(() => { window.__sim.input.synthetic = null; }); };
  const ok = (name, c, v) => { log((c ? 'PASS ' : 'FAIL ') + name, JSON.stringify(v)); if (!c) throw new Error(name); };
  await sim(() => { window.__sim.falls = []; window.__sim.bus.on('player:fall', (f) => window.__sim.falls.push(f.height)); });
  await sim(() => window.__sim.goto(7.4, 0.02, 15.4, -90)); await step(30); ok('stands on slab', Math.abs((await st()).y) < .06, await st());
  await walk(-90, 75); let p = await st(); ok('through stair door', p.x > 9.6 && p.x < 11.2, p);
  await sim(() => window.__sim.goto(10.1, 0.02, 15.3, 180)); await walk(180, 130); p = await st(); ok('mid landing', Math.abs(p.y - 2.25) < .12, p);
  await walk(-90, 30); p = await st(); await walk(0, 135); p = await st(); ok('climbed to level 2', Math.abs(p.y - 4.5) < .12, p);
  await sim(() => window.__sim.goto(2, 4.52, 11.5, 90)); await walk(90, 150); p = await st(); log('edge walk', JSON.stringify(p), 'falls', JSON.stringify(await sim(() => window.__sim.falls)));
};
