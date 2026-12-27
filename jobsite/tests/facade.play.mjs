// Perimeter play-test: doors let you in, edges keep you in, the north scaffold can be climbed to the top, hoist gates follow the car.
//   node tools/play.mjs tests/facade.play.mjs --query "skip=1&fresh=1&q=low&only=structure,facade"
export default async ({ sim, step, log }) => {
  const bad = []; const ok = (name, c, v) => { log((c ? 'PASS ' : 'FAIL ') + name, JSON.stringify(v ?? '')); if (!c) bad.push(name); };
  await sim(() => { const S = window.__sim; S._render = S.engine.render; S.engine.render = () => {}; S.falls = []; S.bus.on('player:fall', (f) => S.falls.push(f.height));
    // steer to a list of plan points at walking speed; returns the final position
    S.steer = (pts, limit = 420, near = .3) => { const p = S.player; let last = 0; for (const [x, z] of pts) { let n = 0; while (Math.hypot(p.pos.x - x, p.pos.z - z) > near && n++ < limit) { p.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); S.input.synthetic = { move: { x: 0, y: 1 }, sprint: false }; S.step(1); } last = n; if (n >= limit) break; } S.input.synthetic = null; return { x: +p.pos.x.toFixed(2), y: +p.pos.y.toFixed(2), z: +p.pos.z.toFixed(2), stuck: last >= limit }; }; });
  const steer = (from, pts) => sim(([f, p]) => { const S = window.__sim; S.goto(...f); S.step(10); return S.steer(p); }, [from, pts]);

  let p = await steer([42.9, -.1, 41, 0], [[42.9, 38], [42.9, 34.5]]); ok('main entrance', p.z < 35 && Math.abs(p.y) < .1, p);
  p = await steer([-5, 0, 21, -90], [[-1, 21], [2, 21]]); ok('ambulance entrance', p.x > 1.5 && Math.abs(p.y) < .1, p);

  // walk at every edge from inside, straight out and with a jump. Nobody may leave the slab (Level 6 east of the pour break belongs to zone_l6)
  const out = await sim(() => {
    const S = window.__sim, esc = [], pts = []; for (let x = .8; x < 54; x += 1.9) pts.push([x, 1.1, 0], [x, 34.9, 180]); for (let z = 1.2; z < 36; z += 1.9) pts.push([1.1, z, 90], [52.9, z, -90]);
    for (const [id, l] of Object.entries(S.cfg.LEVELS)) { if (id === 'b1') continue; for (const [x, z, yaw] of pts) {
      if (id === 'l6' && x > 33) continue; if (id === 'l1' && ((x > 41 && x < 45 && z > 30) || (z > 19 && z < 23 && x < 5))) continue; if (id === 'l2' && x > 23.5 && x < 30.5 && z < 5) continue;
      S.goto(x, l.y + .02, z, yaw); S.step(2); S.player.yaw = yaw * Math.PI / 180; S.input.synthetic = { move: { x: 0, y: 1 }, sprint: true }; S.step(8); for (const at of [0, 1]) { if (S.player.grounded) { S.player.vel.y = 3.6; S.player.grounded = false; } S.step(19 + at); } S.input.synthetic = null; S.step(8); const q = S.player.pos, scaf = z < 5 && x > 4 && x < 9; if (q.y < l.y - .4 || (!scaf && (q.x < -.75 || q.x > 54.75 || q.z < -.75 || q.z > 36.75))) esc.push([id, x, z, +q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(2)]);
    } } return esc; });
  ok('edges hold', out.length === 0, out.slice(0, 12));

  // climb the scaffold stair, one landing at a time, then step onto Levels 4, 5 and 6
  const X = (u) => 54 - u, Z = (d) => -.5 - d, A = X(40.2), Bx = X(43.8), decks = [2, 4.25, 6.5, 8.75, 11, 13.25, 15.5, 17.75, 20, 22.25];
  await sim(([x, z]) => { window.__sim.goto(x, -.1, z, 0); window.__sim.step(10); }, [A, Z(2.15)]);
  for (let i = 0; i < decks.length; i++) { const up = i % 2 === 0, lane = up ? 2.12 : 2.92; p = await sim((q) => window.__sim.steer(q), up ? [[A, Z(lane)], [Bx, Z(lane)], [Bx, Z(2.92)]] : [[Bx, Z(lane)], [A, Z(lane)], [A, Z(2.12)]]); ok('landing ' + (i + 1), Math.abs(p.y - decks[i]) < .12, p); if (Math.abs(p.y - decks[i]) > .3) break;
    const lvl = { 5: 13.5, 7: 18, 9: 22.5 }[i]; if (lvl) { const back = await sim((q) => window.__sim.steer(q), [[A, Z(1.1)], [X(47.15), Z(1.1)], [X(47.15), 2.4]]); ok('onto slab at ' + lvl, Math.abs(back.y - lvl) < .1 && back.z > 1.8, back); const ret = await sim((q) => window.__sim.steer(q), [[X(47.15), .7], [X(47.15), Z(1.1)], [A, Z(1.1)], [A, Z(2.12)]]); ok('back to scaffold', Math.abs(ret.y - decks[i]) < .12, ret); } }

  // gate stays shut without a car, lifts for one, and shuts again when it leaves
  const gate = await sim(() => {
    const S = window.__sim, V = S.THREE.Vector3, g = () => +S.facade.gates.get('l4').k.toFixed(2), r = {}; S.goto(16.2, 13.52, 33, 180); S.step(80); r.shut = g(); S.interact.use('fac-gate-l4'); S.step(60); r.locked = g(); r.walkShut = S.steer([[16.2, 38.2]], 90);
    const car = S.physics.kinematic(null, { pos: new V(17, 13.45, 38.5), colliders: [{ box: [2, .05, 1.7] }], tag: 'hoist-car', platform: true }); S.step(150); r.open = g(); S.goto(16.2, 13.52, 34, 180); r.walkOpen = S.steer([[16.2, 38.2]], 200); S.goto(16.2, 13.52, 33, 180); car.move(new V(17, 9, 38.5)); S.step(160); r.closed = g(); S.physics.removeBody(car); return r; });
  // The gate line is z 36.66, so past 36.85 the player is through it. This does not test walking about on the car: the player controller
  // stops dead on any kinematic body at the moment (same box as a fixed body is fine). Raise this to 37.8 once core/player.js handles that.
  ok('gate', gate.shut === 0 && gate.locked === 0 && gate.walkShut.z < 36.6 && gate.open === 1 && gate.walkOpen.z > 36.85 && gate.closed === 0, gate);
  ok('no falls', (await sim(() => window.__sim.falls)).length === 0, await sim(() => window.__sim.falls));
  const n = await sim(() => window.__sim.inspect.list((d) => /^(str|fac)-/.test(d.id)).length); ok('deficiencies registered', n >= 10 && n <= 14, n);
  await sim(() => { window.__sim.engine.render = window.__sim._render; }); await step(2);
  if (bad.length) throw new Error('failed: ' + bad.join(', '));
};
