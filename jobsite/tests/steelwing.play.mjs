// Steel wing: walks the ground route, the stair tower to both levels, the decks and the roof ladder with synthetic input,
// checks the cables stop you at the edge, and proves every deficiency can be seen from a place you can stand on, within 8 m.
// node tools/play.mjs tests/steelwing.play.mjs --query "skip=1&fresh=1&q=low&only=structure,materials,sky,terrain,props-site,props-mep,npc,steelwing"
const PAD = -.1, F2 = 4.576, F3 = 9.076, RF = 13.02;
const fail = (m) => { throw new Error(m); };
export default async ({ sim, step, shot, log }) => {
  const at = () => sim(() => { const p = window.__sim.player.pos; return [p.x, p.y, p.z]; });
  await sim(() => { const s = window.__sim; s.zones.update(0); s.frozen = true; s._draw = s.engine.render; s.engine.render = () => {}; }); // walking needs no pictures
  const built = await sim(() => { const z = window.__sim.zones.get('steelwing'); return { built: !!z?.built, faults: window.__sim.errors.filter((e) => /steelwing/.test(JSON.stringify(e))) }; });
  if (!built.built) fail('zone steelwing did not build'); if (built.faults.length) fail('steelwing faults: ' + JSON.stringify(built.faults).slice(0, 400));

  // walk through way points with the stick pushed forward, turning toward the next one
  const go = async (name, pts, { max = 1500, tol = .45 } = {}) => {
    const r = await sim(([pts, max, tol]) => {
      const s = window.__sim; let n = 0, stuck = 0, last = [s.player.pos.x, s.player.pos.y, s.player.pos.z];
      for (const [i, w] of pts.entries()) for (;;) {
        const p = s.player.pos, dx = w[0] - p.x, dz = w[1] - p.z; if (Math.hypot(dx, dz) < tol && (w[2] === undefined || Math.abs(p.y - w[2]) < .35)) break;
        s.player.yaw = Math.atan2(-dx, -dz); s.input.synthetic = { move: { x: 0, y: 1 } }; s.step(4); n += 4;
        const q = s.player.pos, d = Math.hypot(q.x - last[0], q.y - last[1], q.z - last[2]); if (n % 40 === 0) { stuck = d < .12 ? stuck + 1 : 0; last = [q.x, q.y, q.z]; }
        if (stuck > 2 || n > max * pts.length) { s.input.synthetic = null; return { ok: false, i, at: [q.x, q.y, q.z] }; }
      }
      s.input.synthetic = null; s.step(6); return { ok: true, n, at: [s.player.pos.x, s.player.pos.y, s.player.pos.z] };
    }, [pts, max, tol]);
    if (!r.ok) fail(`${name}: stuck on the way to point ${r.i} ${JSON.stringify(pts[r.i])} at ${r.at.map((v) => v.toFixed(2))}`); log(`${name}: ${r.n} frames, now at ${r.at.map((v) => v.toFixed(2))}`); return r.at;
  };
  const level = (name, p, y) => { if (Math.abs(p[1] - y) > .3) fail(`${name}: expected height ${y}, got ${p[1].toFixed(2)}`); };
  const goto = (x, y, z, yaw = 0) => sim(([x, y, z, yaw]) => { const s = window.__sim; s.goto(x, y, z, yaw, 0); s.step(20); }, [x, y, z, yaw]);

  // --- ground: gate side, plan board, bolt station, mock-up, under sequence 3, shake-out yard
  await goto(66, 0, 14, -60);
  await go('ground route', [[73.4, 13.2], [73.6, 7.4], [76.6, 1.2], [79.2, -3.2], [77.8, -9.2], [84, -9.5], [87.2, -2.7], [87.2, 9.4], [87.4, 12.6], [91.4, 13.4], [94.6, 12.0], [94.6, 4], [97.2, -5.4], [94.8, 3], [94.9, 13.2], [96.0, 15.4]]);
  // --- stair tower: both storeys on foot, both landings step on to the deck
  await goto(69.7, 0, 1.6, 0);
  level('Level 2', await go('stairs to Level 2', [[69.7, -.2], [69.67, -2.0], [69.67, -4.7], [70.82, -4.7], [70.82, -3.4], [70.82, -.75, F2], [73, -.75, F2]]), F2);
  level('Level 2', await go('Level 2 route', [[80.2, -.75], [83, -3], [83.4, -10], [84.6, -14.4], [87.9, -13.8], [88.6, -5], [88.4, 5], [82.2, 8.8], [77.6, 5.8], [73, -.7]]), F2);
  level('Level 3', await go('stairs to Level 3', [[70.82, -.68], [69.67, -.7], [69.67, -2.0], [69.67, -4.7], [70.82, -4.7], [70.82, -3.4], [70.82, -.75, F3], [73, -.75, F3]]), F3);
  level('Level 3', await go('Level 3 route', [[78, -3.4], [77.9, -9.8], [84.8, -8.6], [88.4, -9.6], [88.2, -4.6], [84.6, -8.4], [78.2, -9.6], [77.6, -3], [76.2, 1], [77.8, 8.6], [74.6, 6.4], [73.2, -.7]]), F3);
  await go('walk to the roof ladder', [[74.3, -4.6], [74.4, -6.9], [75.9, -6.9]], { tol: .3 });
  // --- ladder: stand north of it, walk south into it and keep walking
  const up = await sim(() => { const s = window.__sim; s.player.yaw = Math.PI; let top = 0; for (let i = 0; i < 260; i++) { s.input.synthetic = { move: { x: 0, y: 1 } }; s.step(4); top = Math.max(top, s.player.pos.y); if (s.player.pos.y > 12.9 && !s.player.ladder && i % 5 === 0) break; } s.input.synthetic = null; s.step(20); return [s.player.pos.x, s.player.pos.y, s.player.pos.z, top]; });
  log('ladder top at', up.map((v) => v.toFixed(2)).join(', ')); if (up[1] < RF - .35) fail('ladder does not reach the roof: ' + up); level('roof', await go('roof route', [[78.5, -3.4], [79.6, 1.2], [76.4, 1.2]]), RF);

  // --- edges: push against every kind of edge and stay on the deck
  for (const [name, x, y, z, tx, tz] of [['L2 east cable', 88.8, F2, 4, 96, 4], ['L2 south cable', 84, F2, 9.8, 84, 16], ['L3 west cable', 73.2, F3, -9, 66, -9], ['L3 cable on line 12', 79.9, F3, 5, 86, 5], ['roof east cable', 80, RF, -2, 86, -2], ['roof south cable', 74.2, RF, .8, 74.2, 6]]) {
    await goto(x, y, z); const p = await sim(([tx, tz]) => { const s = window.__sim; for (let i = 0; i < 40; i++) { const p = s.player.pos; s.player.yaw = Math.atan2(-(tx - p.x), -(tz - p.z)); s.input.synthetic = { move: { x: 0, y: 1 } }; s.step(4); } s.input.synthetic = null; return [s.player.pos.x, s.player.pos.y, s.player.pos.z]; }, [tx, tz]);
    if (p[1] < y - .4) fail(`${name}: fell off at ${p.map((v) => v.toFixed(2))}`);
  }
  log('edges hold');

  // --- every target: somewhere to stand within 8 m with a clear line of sight
  const seen = await sim(([levels]) => {
    const s = window.__sim, out = []; const list = s.inspect.list().filter((d) => d.id.startsWith('steelwing-'));
    const V = s.camera.position.constructor; const stand = []; const step = 1.1;
    const [G, L2, L3, R] = levels, areas = [[G, 69.6, 106, -17.6, 19.5], [L2, 72.4, 89.6, -15.6, 10.6], [L3, 72.4, 89.6, -15.6, -7.4], [L3, 72.4, 80.6, -7.4, 10.6], [L3, 81.6, 89.6, -7.2, -1.9], [R, 72.4, 80.6, -4.9, 1.6]]; // only floors the routes above really reach, never a beam
    for (const [y, x0, x1, z0, z1] of areas) for (let x = x0; x <= x1; x += step) for (let z = z0; z <= z1; z += step) stand.push([x, y, z]);
    const D = new V(0, -1, 0), W = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => new V(x, 0, z));   // solid floor underfoot and room for a body
    const ok = (x, y, z) => { const eye = new V(x, y + 1.66, z), h = s.physics.ray(eye, D, 2.2); if (!h || Math.abs(h.point.y - y) > .3) return null; const w = new V(x, y + 1, z); return W.some((d) => s.physics.ray(w, d, .3)) ? null : eye; };
    for (const d of list) {
      const a = Array.isArray(d.at) ? d.at : [d.at.x, d.at.y, d.at.z], t = new V(...a), r = d.r || .5; let best = null;
      const near = stand.map((p) => [Math.hypot(p[0] - a[0], p[1] + 1.66 - a[1], p[2] - a[2]), p]).filter((p) => p[0] < 8 && p[0] > .7).sort((p, q) => p[0] - q[0]);
      for (const [dist, p] of near) { const eye = ok(...p); if (!eye) continue; if (s.physics.clear(eye, t, r)) { best = [dist, p]; break; } }
      out.push({ id: d.id, best });
    }
    return out;
  }, [[PAD, F2, F3, RF]]);
  for (const o of seen) log(o.best ? `seen ${o.id} from ${o.best[1].map((v) => v.toFixed(1))} at ${o.best[0].toFixed(1)} m` : `NOT SEEN ${o.id}`);
  if (seen.length < 13) fail('expected 13 targets, found ' + seen.length); const blind = seen.filter((o) => !o.best); if (blind.length) fail('cannot be seen: ' + blind.map((o) => o.id).join(', '));

  // --- things to read open and close, the calibrator turns
  const reads = await sim(() => {
    const s = window.__sim, L = [...s.interact.items.values()].filter((i) => /^steelwing-/.test(i.id)), bad = []; let kn = '';
    for (const i of L) { s.interact.use(i.id); if (!s.ui.blocking) { bad.push(i.id + ' opened nothing'); continue; } const card = document.querySelector('.layer-modal .modal-wrap:not(.out) .modal'); if ((card?.textContent.length || 0) < 120) bad.push(i.id + ' is nearly empty'); if (/[\u2014\u2013]/.test(card?.textContent || '')) bad.push(i.id + ' has a dash'); if (i.id === 'steelwing-calibrator') { const b = card.querySelector('.modal-actions button'); for (let q = 0; q < 5; q++) b.click(); kn = card.querySelector('b')?.textContent; } s.ui.closeTop(); if (s.ui.blocking) bad.push(i.id + ' did not close'); }
    return { n: L.length, bad, kn };
  }); log('calibrator reads', reads.kn); if (!/^1[2-9]\d kN/.test(reads.kn)) fail('calibrator does not reach tension: ' + reads.kn);
  log(`${reads.n} things to read`, reads.bad.join('; ') || 'all open'); if (reads.n < 8) fail('interactions missing: ' + reads.n); if (reads.bad.length) fail(reads.bad.join('; '));
  await sim(() => { const s = window.__sim; s.engine.render = s._draw; }); await goto(76, F2, .6, -50); await shot('steelwing-l2'); await sim(() => { const s = window.__sim; s.interact.use('steelwing-calibrator'); for (let q = 0; q < 6; q++) document.querySelector('.layer-modal .modal-actions button').click(); s.step(2); }); await shot('steelwing-calibrator'); await sim(() => window.__sim.ui.closeTop()); log('at end', (await at()).map((v) => v.toFixed(1)).join(', '));
};
