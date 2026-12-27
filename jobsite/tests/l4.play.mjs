// Level 4 play-test: the racetrack and the rooms can be walked, every find can be seen by somebody standing on the slab, and the things worth touching open.
//   node tools/play.mjs tests/l4.play.mjs --query "skip=1&fresh=1&q=low&only=structure,facade,materials,props-site,props-mep,props-interior,props-medical,npc,score,inspect,l4"
export default async ({ sim, step, log }) => {
  const bad = [], ok = (name, c, v) => { log((c ? 'PASS ' : 'FAIL ') + name, JSON.stringify(v ?? '')); if (!c) bad.push(name); };
  await sim(() => {
    const S = window.__sim, Y = 13.5; S.engine.render = () => {}; S.falls = []; S.bus.on('player:fall', (f) => S.falls.push(f.height)); S.goto(7.4, Y + .03, 15.4, 0); S.step(20);
    // Steer at walking speed through plan points with a thumb on the stick
    S.steer = (pts, limit = 460, near = .35) => { const p = S.player, stuck = []; for (const [x, z] of pts) { let n = 0; while (Math.hypot(p.pos.x - x, p.pos.z - z) > near && n++ < limit) { p.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); S.input.synthetic = { move: { x: 0, y: 1 }, sprint: false }; S.step(1); } if (n >= limit) { stuck.push([x, z]); break; } } S.input.synthetic = null; return { x: +p.pos.x.toFixed(2), y: +p.pos.y.toFixed(2), z: +p.pos.z.toFixed(2), stuck }; };
    // Where can a person stand? A 0.3 m grid, flooded from the door of stair A. Static things only, so nobody walking past changes the answer.
    const V = S.THREE.Vector3, a = new V(), d = new V(), hit = (x, y, z, dx, dy, dz, L) => { const r = S.physics.ray(a.set(x, y, z), d.set(dx, dy, dz), L); return r && !r.body?.isKinematic?.() ? r : null; };
    const G = .3, NX = 181, NZ = 121, free = new Uint8Array(NX * NZ), cell = (x, z) => Math.round(z / G) * NX + Math.round(x / G), dirs = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
    const open = (x, z) => { const g = hit(x, Y + .5, z, 0, -1, 0, .7); if (!g || Math.abs(g.point.y - Y) > .06) return false; if (hit(x, Y + .3, z, 0, 1, 0, 1.55)) return false; for (const h of [.3, .9, 1.5]) for (const [u, w] of dirs) if (hit(x, Y + h, z, u, 0, w, .29)) return false; return true; };
    const start = [7.5, 15.3], q = [cell(...start)]; free[q[0]] = 1; for (let i = 0; i < q.length; i++) { const c = q[i], cx = c % NX, cz = (c / NX) | 0; for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + u, nz = cz + w, n = nz * NX + nx; if (nx < 1 || nz < 1 || nx >= NX - 1 || nz >= NZ - 1 || free[n]) continue; if (open(nx * G, nz * G)) { free[n] = 1; q.push(n); } else free[n] = 2; } }
    S.l4grid = { G, NX, NZ, free, count: q.length, at: (x, z) => free[cell(x, z)] === 1 };
  });
  await step(10);
  const z = await sim(() => { const Z = window.__sim.zones.get('l4'); return { built: Z.built, ...Z.stats, meshes: Z.detail.children.length, casting: Z.detail.children.filter((m) => m.castShadow).length, cells: window.__sim.l4grid.count }; }); ok('zone built within budget', z.built && z.tris <= 160000 && z.meshes <= 70, z);

  // the way a visitor walks it: out of stair A, round the corridors, back through the elevator lobby
  const walk = (from, pts) => sim(([f, p]) => { const S = window.__sim; S.goto(f[0], 13.53, f[1], 0); S.step(6); return S.steer(p); }, [from, pts]);
  const legs = {
    'stair A to the north corridor': [[10.6, 15.4], [[8.0, 15.4], [6.6, 15.2], [6.7, 11.7]]], 'north corridor': [[6.7, 11.7], [[14, 11.7], [24, 11.3], [30, 11.2], [40, 11.2], [47, 11.2]]], 'east corridor past stair B': [[47, 11.2], [[47.5, 14.5], [47.5, 20], [46.6, 24.4]]], 'south corridor and round the closed bay': [[46.6, 24.4], [[34, 24.4], [28.6, 24.6], [28.3, 26.7], [25.4, 26.7], [22.0, 26.6], [21.8, 24.4], [10, 24.2], [7.0, 24.3]]], 'west corridor under the scaffold': [[7.0, 24.3], [[6.7, 19.8], [6.7, 12.5]]],
    'lobby and the coordination table': [[33.7, 24], [[33.75, 18], [22, 18], [19.9, 18.6], [17.9, 18.8], [16.2, 17.4]]], 'out through stair B': [[47.5, 13.6], [[45.2, 15.0], [43.4, 15.2]]],
    'north rooms': [[8.6, 11.4], [[8.6, 9.7], [6.6, 7.6], [5, 7], [5.2, 9.6], [12.2, 9.8], [17.6, 9.9], [22.6, 9.9], [24, 5.6], [30, 5], [35, 6], [41.6, 6.6], [45, 7.9], [45.0, 4], [45, 1.6], [48.6, 1.4], [50.5, 5]]], 'south rooms': [[48.6, 26.6], [[47.6, 31], [42, 32.6], [36.2, 33.2], [30.4, 32.8], [29.9, 28], [24.4, 28], [24.2, 32.4], [18.2, 32], [16.6, 29.6], [11.9, 28.4], [6.2, 28.6], [3.4, 26.8]]], 'riser and electrical room': [[40.2, 11.6], [[38.3, 13.9], [38.7, 16.4], [38.9, 19.3], [39.2, 22.4], [40.2, 24.2]]],
  };
  for (const [name, [from, pts]] of Object.entries(legs)) { const p = await walk(from, pts), [x, zz] = pts[pts.length - 1]; ok(name, !p.stuck.length && Math.hypot(p.x - x, p.z - zz) < .6 && Math.abs(p.y - 13.5) < .15, p); }

  // every find: a reachable standing spot within 8 m with a clear line to it
  const seen = await sim(() => {
    const S = window.__sim, g = S.l4grid, V = S.THREE.Vector3, eye = new V(), at = new V(), out = []; const list = S.inspect.list((d) => d.id.startsWith('l4-'));
    for (const D of list) { at.set(...(D.at.toArray ? D.at.toArray() : D.at)); let best = null, n = 0; for (let i = 0; i < g.free.length; i++) { if (g.free[i] !== 1) continue; const x = (i % g.NX) * g.G, z = ((i / g.NX) | 0) * g.G; eye.set(x, 13.5 + 1.66, z); const r = eye.distanceTo(at); if (r > 8 || r < 1.2) continue; if (!S.physics.clear(eye, at, D.r)) continue; n++; const score = Math.abs(r - 3.4); if (!best || score < best.score) best = { score, x: +x.toFixed(2), z: +z.toFixed(2), r: +r.toFixed(2), yaw: Math.round(Math.atan2(-(at.x - x), -(at.z - z)) * 180 / Math.PI), pitch: Math.round(Math.atan2(at.y - eye.y, Math.hypot(at.x - x, at.z - z)) * 180 / Math.PI) }; } if (best) delete best.score; out.push({ id: D.id, spots: n, best }); }
    return out;
  });
  ok('all 20 finds are registered', seen.length === 20, seen.length); for (const s of seen) ok('can be seen: ' + s.id, s.spots >= 8, s);

  // hands on: every interaction can be reached from the slab, and opens something with words in it
  const touch = await sim(() => {
    const S = window.__sim, g = S.l4grid, V = S.THREE.Vector3, eye = new V(), at = new V(), out = []; for (const id of ['l4-board', 'l4-totalstation', 'l4-gauge', 'l4-itp', 'l4-threader', 'l4-rack', 'l4-liftcard', 'l4-sleeves', 'l4-tablet']) {
      const it = S.interact.items.get(id); if (!it) { out.push({ id, missing: true }); continue; } const p = typeof it.at === 'function' ? it.at() : it.at; at.set(...(p.toArray ? p.toArray() : p)); let n = 0; for (let i = 0; i < g.free.length; i++) if (g.free[i] === 1) { eye.set((i % g.NX) * g.G, 15.16, ((i / g.NX) | 0) * g.G); if (eye.distanceTo(at) < it.r && S.physics.clear(eye, at, .5)) n++; }
      it.use(S); const m = document.querySelector('.modal .modal-body'), words = m ? m.textContent.length : 0; S.ui.closeTop(); document.querySelectorAll('.modal-wrap').forEach((e) => e.remove()); out.push({ id, spots: n, words });
    } return out;
  });
  for (const t of touch) ok('can be used: ' + t.id, !t.missing && t.spots > 0 && t.words > 60, t);
  // people keep to the floor plan: no leg of a walking route may pass through anything solid
  const walls = await sim(() => { const S = window.__sim, V = S.THREE.Vector3, out = []; for (const n of S.npc.list.filter((n) => n.path && n.at[1] > 13 && n.at[1] < 17.5)) n.path.forEach((p, i) => { const q = n.path[i + 1] || n.path[0], a = new V(p[0], 14.4, p[p.length - 1]), b = new V(q[0], 14.4, q[q.length - 1]), d = b.clone().sub(a), L = d.length(); if (L < .1) return; const h = S.physics.ray(a, d.divideScalar(L), L); if (h && !h.body?.isKinematic?.()) out.push([n.id, i, p, q]); }); return { walkers: S.npc.list.filter((n) => n.path && n.at[1] > 13 && n.at[1] < 17.5).map((n) => n.id), out }; }); ok('walking crew stay out of the walls', walls.walkers.includes('super-ray') && !walls.out.length, walls);
  const falls = await sim(() => window.__sim.falls); ok('nobody fell', falls.length === 0, falls);
  if (bad.length) throw new Error(bad.length + ' failed: ' + bad.join('; '));
};
