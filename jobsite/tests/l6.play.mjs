// Level 6 play-test: walk from stair A across the slab, over the rebar on planks, down to the ply, through the core and out by stair B.
//   node tools/play.mjs tests/l6.play.mjs --query "skip=1&fresh=1&q=low&only=structure,facade,props-site,props-mep,props-interior,npc,inspect,l6"
export default async ({ sim, step, log }) => {
  const bad = []; const ok = (name, c, v) => { log((c ? 'PASS ' : 'FAIL ') + name, JSON.stringify(v ?? '')); if (!c) bad.push(name); }, near = (a, b, d = .08) => Math.abs(a - b) < d;
  await sim(() => { const S = window.__sim; S._render = S.engine.render; S.engine.render = () => {}; S.falls = []; S.bus.on('player:fall', (f) => S.falls.push(f.height));
    S.steer = (pts, limit = 420, close = .3) => { const p = S.player; let stuck = null; for (const [x, z] of pts) { let n = 0; while (Math.hypot(p.pos.x - x, p.pos.z - z) > close && n++ < limit) { p.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); S.input.synthetic = { move: { x: 0, y: 1 }, sprint: false }; S.step(1); } if (n >= limit) { stuck = [x, z]; break; } } S.input.synthetic = null; return { x: +p.pos.x.toFixed(2), y: +p.pos.y.toFixed(2), z: +p.pos.z.toFixed(2), stuck }; }; S.goto(8, 22.52, 15.4, 180); S.step(20); });
  const go = (pts, limit) => sim(([p, l]) => window.__sim.steer(p, l), [pts, limit]), from = (f) => sim((f) => { window.__sim.goto(...f); window.__sim.step(12); }, f);

  // one continuous walk
  let p = await go([[7.6, 15.4], [7.6, 24.3], [17, 24.6], [23, 25.6], [30.6, 25.3], [32.4, 24.6]]); ok('south walk on the slab', near(p.y, 22.5) && !p.stuck, p);
  p = await go([[34.2, 25.3], [40, 25.3], [46.4, 25.3]]); ok('planks over the mat', near(p.y, 22.5) && !p.stuck, p);
  p = await go([[46.4, 20], [46.4, 14.4]]); ok('north along stair B', near(p.y, 22.5) && !p.stuck, p);
  p = await go([[46.4, 11.4], [44, 9.0]]); ok('down to the bare ply at the rebar landing', near(p.y, 22.2) && !p.stuck, p);
  p = await go([[42, 9.6], [38.7, 6.2], [38.9, 5.2]]); ok('sleeves', near(p.y, 22.2) && !p.stuck, p);
  p = await go([[37.4, 7.4], [35.6, 11.5], [32.4, 11.5]]); ok('up the ramp to the slab', near(p.y, 22.5) && !p.stuck, p);
  p = await go([[20, 11.6], [20.1, 17.9], [27, 18], [33.4, 18]]); ok('through the elevator lobby', near(p.y, 22.5, .1) && !p.stuck, p);
  p = await go([[33.7, 24.4], [34.4, 25.3], [51.4, 25.3], [51.4, 20], [51.4, 14.3]]); ok('east plank run', near(p.y, 22.5) && !p.stuck, p);
  p = await go([[51.4, 12.4], [50.8, 9.5]]); ok('down into the leave-out', near(p.y, 22.2) && !p.stuck, p);
  p = await go([[51.4, 12.3], [51.4, 14.6], [51.4, 25.3], [51.4, 32.8]]); ok('back up and to the south-east corner', near(p.y, 22.5) && !p.stuck, p);
  p = await go([[51.4, 25.3], [40.4, 25.3], [40.4, 34.2]]); ok('hose gap', near(p.y, 22.5) && !p.stuck, p);
  // stair B from the deck down to Level 5
  await from([46.3, 22.52, 15.4, 90]); p = await go([[45.4, 15.4], [43.2, 15.35]]); ok('stair B gate and landing', near(p.y, 22.5) && !p.stuck, p); p = await go([[42.45, 15.4], [42.45, 20.9]], 700); ok('stair B down a flight', p.y < 20.6 && p.y > 19.9, p);
  // ladder to the pour platform on the core
  await from([27.1, 22.52, 25.4, 0]); p = await go([[27.1, 23.75]], 460); ok('ladder to the pour platform', near(p.y, 25.55, .12), p);

  // nobody walks or jumps off the deck, into the shaft or off the platform
  const esc = await sim(() => { const S = window.__sim, out = [], pts = []; for (let x = 34.2; x < 55; x += 1.3) pts.push([x, 22.24, .2, 0], [x, 22.5, 35.7, 180]); for (let z = -.8; z < 37; z += 1.3) pts.push([53.7, z > 13.6 ? 22.5 : 22.24, z, -90]); for (const z of [15, 16, 17]) pts.push([33.4, 22.52, z, -90]); for (const [x, z, yaw] of [[40.9, 17, -90], [40.9, 20, -90], [45.4, 18, 90], [45.4, 20.5, 90], [43, 22.4, 0], [43.4, 13.9, 180]]) pts.push([x, 22.5, z, yaw]); for (const x of [25.7, 27.1, 28.5]) pts.push([x, 25.57, 23.8, 180]);
    for (const [x, y, z, yaw] of pts) { S.goto(x, y, z, yaw); S.step(3); const y0 = S.player.pos.y; S.player.yaw = yaw * Math.PI / 180; S.input.synthetic = { move: { x: 0, y: 1 }, sprint: true }; S.step(26); for (const at of [0, 1]) { if (S.player.grounded) { S.player.vel.y = 3.6; S.player.grounded = false; } S.step(20 + at); } S.input.synthetic = null; S.step(14); const q = S.player.pos; if (q.y < 22.0 || q.x > 55.4 || q.z < -1.4 || q.z > 37.4 || (y > 25 && q.y < 25 && q.x > 0)) out.push([x, z, yaw, +q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(2)]); } return out; });
  ok('edges hold', esc.filter((e) => !(e[2] === 180 && Math.abs(e[0] - 27.1) < .1)).length === 0, esc);

  // every deficiency can be seen from somewhere a person can stand, within 8 m
  const seen = await sim(() => { const S = window.__sim, V = S.THREE.Vector3, D = S.inspect.list((d) => /^l6-/.test(d.id)), out = [];
    for (const d of D) { const t = new V(...(Array.isArray(d.at) ? d.at : [d.at.x, d.at.y, d.at.z])); let best = null; for (let r = 1.2; r < 7 && !best; r += .6) for (let i = 0; i < 16 && !best; i++) { const a = i * Math.PI / 8, x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r; if (x < -.1 || x > 55 || z < -.6 || z > 36.8) continue; for (const y of x > 33.6 ? [22.52, 22.24] : [22.52]) { S.goto(x, y, z, 0); S.step(14); const p = S.player.pos; if (!S.player.grounded || Math.hypot(p.x - x, p.z - z) > .12 || p.y < 22.1 || p.y > 22.62) continue; const e = new V(p.x, p.y + 1.66, p.z), dist = e.distanceTo(t); if (dist < 8 && S.physics.clear(e, t, d.r)) { best = [+p.x.toFixed(1), +p.y.toFixed(2), +p.z.toFixed(1), +dist.toFixed(1)]; break; } } } out.push([d.id, best]); } return out; });
  for (const [id, b] of seen) log('  ' + id, JSON.stringify(b)); ok('18 deficiencies, all visible', seen.length === 18 && seen.every(([, b]) => b), seen.filter(([, b]) => !b));

  // the crane landing is clear; pour 14 fills bay by bay and can be put back
  const land = await sim(() => { const S = window.__sim, V = S.THREE.Vector3; let hit = 0; for (let x = 40.8; x <= 47.2; x += .4) for (let z = 6.6; z <= 9.4; z += .4) { const h = S.physics.ray(new V(x, 25, z), new V(0, -1, 0), 4); if (!h || Math.abs(25 - (h.distance ?? h.toi ?? h.dist) - 22.2) > .03) hit++; } return hit; }); ok('rebar landing is flat and empty', land === 0, land);
  const pour = await sim(() => { const S = window.__sim, P = S.pour14, r = { area: P.area, bays: P.bays }; P.setPlaced(.5, 0); r.front = P.front(0).map((v) => +v.toFixed(2)); r.total = +P.total.toFixed(3); const m = S.zones.get('l6').detail.getObjectByName('pour14'), top = () => { const a = m.geometry.attributes.position.array; let n = 0; for (let i = 1; i < a.length; i += 3) if (a[i] > 22.48) n++; return n; }; r.visible = m.visible; r.half = top(); P.setPlaced(1, 0); r.bay = top(); P.setPlaced(1); r.all = top(); r.full = +P.total.toFixed(2); P.reset(); r.reset = m.visible; r.back = S.zones.get('l6').detail.getObjectByName('l6-staging').visible; return r; });
  ok('pour 14', pour.visible && pour.total > .07 && pour.half > 40 && pour.bay > pour.half && pour.all > pour.bay * 4 && pour.full === 1 && !pour.reset && pour.back && pour.front[0] > 42 && pour.front[0] < 46, pour);
  ok('no falls', (await sim(() => window.__sim.falls)).length === 0, await sim(() => window.__sim.falls));
  await sim(() => { window.__sim.engine.render = window.__sim._render; }); await step(2); if (bad.length) throw new Error('failed: ' + bad.join(', '));
};
