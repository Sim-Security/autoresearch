// Riding scripted platforms: walk, bump the walls, go up, down, sideways and round on a moving car.
export default async ({ sim, step, log }) => {
  await sim(() => { const S = window.__sim; const g = new S.THREE.Group(); S.scene.add(g); window.P = { x: 40, y: .1, vy: 0, vx: 0, w: 0, yaw: 0 }; const q = new S.THREE.Quaternion(), up = new S.THREE.Vector3(0, 1, 0);
    P.k = S.physics.kinematic(g, { pos: new S.THREE.Vector3(40, .1, 6), colliders: [{ box: [1.5, .1, 2] }, { box: [.05, 1, 2], at: [1.45, 1.1, 0] }, { box: [.05, 1, 2], at: [-1.45, 1.1, 0] }], platform: true, tag: 'lift' });
    const f = S.player.fixed; S.player.fixed = (h) => { P.y += P.vy * h; P.x += P.vx * h; P.yaw += P.w * h; q.setFromAxisAngle(up, P.yaw); P.k.move(new S.THREE.Vector3(P.x, P.y, 6), q); f(h); }; S.goto(40, .25, 7, 0); });
  const st = () => sim(() => ({ p: window.__sim.player.pos.toArray().map((v) => +v.toFixed(2)), g: window.__sim.player.grounded, P: [P.x.toFixed(2), P.y.toFixed(2)] }));
  const walk = (x, y) => sim(([x, y]) => { window.__sim.input.synthetic = x || y ? { move: { x, y } } : null; }, [x, y]); const set = (o) => sim((o) => Object.assign(P, o), o);
  const ok = (name, c, v) => { log((c ? 'PASS ' : 'FAIL ') + name, JSON.stringify(v)); if (!c) throw new Error(name); }; let a, b; const near = (x, y, e = .15) => Math.abs(x - y) < e;
  await step(30); a = await st(); await walk(0, 1); await step(40); b = await st(); ok('walks on a still car', a.p[2] - b.p[2] > 1.2 && b.g, b); await walk(1, 0); await step(120); b = await st(); ok('car wall stops the player', near(b.p[0], 41.1, .08), b);
  await walk(0, 0); await set({ vy: 1 }); await step(120); b = await st(); ok('carried up', near(b.p[1], +b.P[1] + .12), b); await walk(0, -1); await step(40); a = b; b = await st(); ok('walks while going up', b.p[2] - a.p[2] > 1.2, b); await walk(0, 0); await set({ vy: -1 }); await step(120); b = await st(); ok('carried down without falling', near(b.p[1], +b.P[1] + .12) && b.g, b);
  a = b; await set({ vy: 0, vx: 1 }); await step(120); b = await st(); ok('carried sideways', near(b.p[0] - a.p[0], 2), b); await set({ vx: 0, w: .5 }); a = await sim(() => window.__sim.player.yaw); await step(120); const y = await sim(() => window.__sim.player.yaw); ok('turns with the car', near(y - a, 1), y - a);
};
