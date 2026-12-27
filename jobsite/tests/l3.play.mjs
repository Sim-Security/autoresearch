// Level 3 play-test: both corridors and the rooms can be walked, every find can be seen by somebody standing on the slab, every card opens, and the crew keep out of the walls.
//   node tools/play.mjs tests/l3.play.mjs --query "skip=1&fresh=1&q=low&only=structure,facade,materials,props-site,props-mep,props-interior,props-medical,npc,score,inspect,l3"
export default async ({ sim, step, log }) => {
  const bad = [], ok = (name, c, v) => { log((c ? 'PASS ' : 'FAIL ') + name, JSON.stringify(v ?? '')); if (!c) bad.push(name); };
  await sim(() => {
    const S = window.__sim, Y = 9; S.engine.render = () => {}; S.falls = []; S.bus.on('player:fall', (f) => S.falls.push(f.height)); S.goto(7.6, Y + .03, 15.4, 0); S.step(20);
    // Steer at walking speed through plan points with a thumb on the stick
    S.steer = (pts, limit = 460, near = .35) => { const p = S.player, stuck = []; for (const [x, z] of pts) { let n = 0; while (Math.hypot(p.pos.x - x, p.pos.z - z) > near && n++ < limit) { p.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); S.input.synthetic = { move: { x: 0, y: 1 }, sprint: false }; S.step(1); } if (n >= limit) { stuck.push([x, z]); break; } } S.input.synthetic = null; return { x: +p.pos.x.toFixed(2), y: +p.pos.y.toFixed(2), z: +p.pos.z.toFixed(2), stuck }; };
    // Where can a person stand? A 0.2 m grid, flooded from the door of stair A. Moving machines and people do not count.
    const V = S.THREE.Vector3, a = new V(), d = new V(), hit = (x, y, z, dx, dy, dz, L) => { const r = S.physics.ray(a.set(x, y, z), d.set(dx, dy, dz), L); return r && !r.body?.isKinematic?.() ? r : null; };
    const G = .2, NX = 273, NZ = 183, free = new Uint8Array(NX * NZ), cell = (x, z) => Math.round(z / G) * NX + Math.round(x / G), dirs = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
    const open = (x, z) => { const g = hit(x, Y + .5, z, 0, -1, 0, .7); if (!g || Math.abs(g.point.y - Y) > .08) return false; if (hit(x, Y + .3, z, 0, 1, 0, 1.55)) return false; for (const h of [.3, .9, 1.5]) for (const [u, w] of dirs) if (hit(x, Y + h, z, u, 0, w, .29)) return false; return true; };
    const q = [cell(7.6, 15.4)]; free[q[0]] = 1; for (let i = 0; i < q.length; i++) { const c = q[i], cx = c % NX, cz = (c / NX) | 0; for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + u, nz = cz + w, n = nz * NX + nx; if (nx < 1 || nz < 1 || nx >= NX - 1 || nz >= NZ - 1 || free[n]) continue; if (open(nx * G, nz * G)) { free[n] = 1; q.push(n); } else free[n] = 2; } }
    S.l3grid = { G, NX, NZ, free, count: q.length, near: (x, z, r = .5) => { for (let i = 0; i < free.length; i++) if (free[i] === 1 && Math.hypot((i % NX) * G - x, ((i / NX) | 0) * G - z) <= r) return true; return false; } };
  });
  await step(10);
  const z = await sim(() => { const Z = window.__sim.zones.get('l3'); return { built: Z.built, ...Z.stats, meshes: Z.detail.children.length + Z.shell.children.length, casting: Z.detail.children.filter((m) => m.castShadow).length, cells: window.__sim.l3grid.count, missing: [...(window.__sim.props?.missing || [])] }; }); ok('zone built within budget', z.built && z.tris <= 160000 && z.meshes <= 70 && !z.missing.length, z);

  // every room can be entered on foot from stair A
  const rooms = { '3-100 lounge': [4.5, 4], '3-101': [12.4, 4.4], '3-102': [14.8, 1.4], '3-103': [19.4, 7], '3-104': [24, 4], '3-105': [29, 3.6], '3-106': [33.4, 5.4], '3-107': [38.4, 4.3], '3-108': [42, 4], '3-109 mock-up': [47.4, 5], '3-109 ensuite': [47.8, 8.8], '3-103 ensuite': [21, 8.4], '3-104 ensuite': [23.9, 8.6], '3-106 ensuite': [33, 8.4], '3-108 ensuite': [41.8, 8.8], '3-110': [24.6, 31], '3-111': [29.4, 29.6], '3-112': [33.6, 32], '3-113': [38, 30], '3-114': [43, 30.4], '3-115': [47, 32], 'hoist bay': [18, 29], 'rehab gym': [4.5, 31], 'framing shop': [4, 17], 'nurse station': [15.6, 14.4], 'med room': [15.6, 18], 'soiled utility': [13.6, 22.2], 'clean utility': [17, 22], 'staff room': [40.6, 14.6], 'equipment store': [40, 22], 'elevator lobby': [27, 18], '3-170 lounge': [51, 11.6], '3-171 consult': [50.4, 18.4], '3-172 conference': [50, 24.4], 'stair B door': [45.2, 15.3] };
  const lost = await sim((R) => Object.entries(R).filter(([, [x, zz]]) => !window.__sim.l3grid.near(x, zz)).map(([k]) => k), rooms); ok('every room can be reached on foot', !lost.length, lost);

  // the way a visitor walks it, west to east on the north leg and back on the south leg
  const walk = (from, pts) => sim(([f, p]) => { const S = window.__sim; S.goto(f[0], 9.03, f[1], 0); S.step(6); return S.steer(p); }, [from, pts]);
  const legs = {
    'out of stair A': [[10.4, 15.4], [[8.0, 15.4], [7.4, 11.7]]], 'north corridor': [[7.4, 11.7], [[13, 11.9], [24, 11.4], [34, 11.4], [41, 11.3], [46.9, 11.6]]], 'east corridor past stair B': [[46.9, 11.6], [[47.3, 14.4], [47.3, 18], [46.8, 24.4]]], 'south corridor': [[46.8, 24.4], [[40, 24.6], [32.4, 24.6], [29.2, 24.7], [20, 24.5], [8, 24.4]]], 'past the cutting station': [[8, 24.4], [[7.4, 20], [7.4, 13]]],
    'room 3-102 through its door': [[16.75, 11.4], [[16.75, 9], [16.5, 7.2], [16.2, 6.2], [14.6, 6.0]]], 'room 3-104 and its ensuite': [[25.65, 11.4], [[25.65, 9], [25.6, 8.55], [23.9, 8.55]]], 'room 3-105': [[28.15, 11.4], [[28.15, 9], [28.6, 6]]], 'room 3-108': [[43.65, 11.4], [[43.65, 9], [43.3, 6], [42.4, 3]]], 'mock-up room': [[46.15, 11.6], [[46.15, 9], [46.0, 6.6], [48.0, 5]]], 'mock-up ensuite': [[46.15, 8.6], [[47.8, 8.6]]],
    'utility rooms': [[14, 24], [[14, 22.3], [14, 24], [17, 24], [17, 22]]], 'passage, med room and lobby': [[19.9, 24], [[19.9, 17.2], [17.3, 17.04], [16, 17.9], [17.3, 17.04], [19.8, 17.04], [22.4, 18], [31.6, 18], [33.7, 18]]], 'hoist bay': [[19.6, 26], [[17.2, 28.6], [18.6, 31.6]]], 'room 3-113 past the cord': [[37.0, 24], [[37.5, 25.2], [37.8, 27.2], [38, 28.8], [38, 30.4]]], 'crew table': [[46.8, 24.4], [[49.4, 24.4], [50, 27.4]]], 'out through stair B': [[47.3, 13], [[45.15, 13.6], [45.15, 15.35], [43.3, 15.35]]],
  };
  for (const [name, [from, pts]] of Object.entries(legs)) { const p = await walk(from, pts), [x, zz] = pts[pts.length - 1]; ok(name, !p.stuck.length && Math.hypot(p.x - x, p.z - zz) < .6 && Math.abs(p.y - 9) < .2, p); }

  // every find: a reachable standing spot within 8 m with a clear line to it
  const seen = await sim(() => {
    const S = window.__sim, g = S.l3grid, V = S.THREE.Vector3, eye = new V(), at = new V(), out = []; const list = S.inspect.list((d) => d.id.startsWith('l3-'));
    for (const D of list) { at.set(...(D.at.toArray ? D.at.toArray() : D.at)); let best = null, n = 0; for (let i = 0; i < g.free.length; i++) { if (g.free[i] !== 1) continue; const x = (i % g.NX) * g.G, zz = ((i / g.NX) | 0) * g.G; eye.set(x, 9 + 1.66, zz); const r = eye.distanceTo(at); if (r > 8 || r < 1) continue; if (!S.physics.clear(eye, at, D.r)) continue; n++; const score = Math.abs(r - 2.6); if (!best || score < best.score) best = { score, x: +x.toFixed(2), z: +zz.toFixed(2), r: +r.toFixed(2), yaw: Math.round(Math.atan2(-(at.x - x), -(at.z - zz)) * 180 / Math.PI), pitch: Math.round(Math.atan2(at.y - eye.y, Math.hypot(at.x - x, at.z - zz)) * 180 / Math.PI) }; } if (best) delete best.score; out.push({ id: D.id, spots: n, best }); }
    return out;
  });
  ok('all 18 finds are registered', seen.length === 18, seen.length); for (const s of seen) ok('can be seen: ' + s.id, s.spots >= 8, s);

  // hands on: every interaction is in reach from the slab and opens something with words in it
  const touch = await sim(async () => {
    const S = window.__sim, g = S.l3grid, V = S.THREE.Vector3, eye = new V(), at = new V(), out = []; for (const id of ['read-layout', 'itp', 'gauge', 'medgas', 'load-sign', 'moisture', 'firestop-label', 'takt', 'mockup']) {
      const it = S.interact.items.get('l3-' + id); if (!it) { out.push({ id, missing: true }); continue; } const p = typeof it.at === 'function' ? it.at() : it.at; at.set(...(p.toArray ? p.toArray() : p)); let n = 0; for (let i = 0; i < g.free.length; i++) if (g.free[i] === 1) { eye.set((i % g.NX) * g.G, 10.66, ((i / g.NX) | 0) * g.G); if (eye.distanceTo(at) < it.r && S.physics.clear(eye, at, .5)) n++; }
      it.use(S); await new Promise((r) => setTimeout(r, 30)); const m = document.querySelector('.modal'), words = m ? m.textContent.length : 0; S.ui.closeTop?.(); document.querySelectorAll('.modal-wrap').forEach((e) => e.remove()); out.push({ id, spots: n, words });
    } return out;
  });
  for (const t of touch) ok('can be used: ' + t.id, !t.missing && t.spots > 0 && t.words > 120, t);

  // people keep to the floor plan: no leg of a walking route passes through anything solid, and nobody stands inside a wall
  const crew = await sim(() => { const S = window.__sim, V = S.THREE.Vector3, on = S.npc.list.filter((n) => n.at[1] > 8.5 && n.at[1] < 12.9), out = [], ray = (a, d, L) => { const h = S.physics.ray(a, d, L); return h && !h.body?.isKinematic?.() ? h : null; };
    for (const n of on) if (n.path) n.path.forEach((p, i) => { const q = n.path[i + 1] || n.path[0], a = new V(p[0], 9.9, p[p.length - 1]), b = new V(q[0], 9.9, q[q.length - 1]), d = b.clone().sub(a), L = d.length(); if (L > .1 && ray(a, d.divideScalar(L), L)) out.push([n.id, i, p, q]); }); else for (let k = 0; k < 8; k++) { const h = ray(new V(n.at[0], 10.3, n.at[2]), new V(Math.cos(k * .785), 0, Math.sin(k * .785)), .16); if (h) { out.push([n.id, 'too close', +h.point.x.toFixed(2), +h.point.z.toFixed(2)]); break; } } return { ids: on.map((n) => n.id), out }; });
  ok('crew stay out of the walls', crew.ids.length >= 12 && !crew.out.length, crew);
  const falls = await sim(() => window.__sim.falls); ok('nobody fell', falls.length === 0, falls);
  if (bad.length) throw new Error(bad.length + ' failed: ' + bad.join('; '));
};
