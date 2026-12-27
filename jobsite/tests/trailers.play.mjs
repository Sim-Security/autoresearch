// Site office play-test: in from the green walkway up the steps, through every room, out by the ramp, round the yard and into first aid.
// Every find must be visible to somebody standing where a person can stand, and everything worth touching must be reachable and open something.
//   node tools/play.mjs tests/trailers.play.mjs --query "skip=1&fresh=1&q=low&only=structure,facade,materials,terrain,props-site,props-mep,props-interior,props-medical,npc,score,inspect,yard,trailers"
export default async ({ sim, step, log }) => {
  const bad = [], ok = (name, c, v) => { log((c ? 'PASS ' : 'FAIL ') + name, JSON.stringify(v ?? '')); if (!c) bad.push(name); };
  await sim(() => {
    const S = window.__sim; S.engine.render = () => {}; S.falls = []; S.bus.on('player:fall', (f) => S.falls.push(f.height)); S.goto(69, -.1, 63.4, 0); S.step(20);
    // Steer at walking speed through plan points with a thumb on the stick
    S.steer = (pts, limit = 460, near = .35) => { const p = S.player, stuck = []; for (const [x, z] of pts) { let n = 0; while (Math.hypot(p.pos.x - x, p.pos.z - z) > near && n++ < limit) { p.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); S.input.synthetic = { move: { x: 0, y: 1 }, sprint: false }; S.step(1); } if (n >= limit) { stuck.push([x, z]); break; } } S.input.synthetic = null; return { x: +p.pos.x.toFixed(2), y: +p.pos.y.toFixed(2), z: +p.pos.z.toFixed(2), stuck, zone: S.zones.activeId }; };
    // Where can a person stand? A 0.3 m grid flooded from the walkway, following steps and ramps. Static things only, so nobody walking past changes the answer.
    const V = S.THREE.Vector3, a = new V(), d = new V(), hit = (x, y, z, dx, dy, dz, L) => { const r = S.physics.ray(a.set(x, y, z), d.set(dx, dy, dz), L); return r && !r.body?.isKinematic?.() && !r.body?.isDynamic?.() ? r : null; };
    const G = .3, X0 = 66.9, Z0 = 41.7, NX = 131, NZ = 86, ys = new Float32Array(NX * NZ).fill(NaN), dirs = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
    const open = (x, z, y) => { const g = hit(x, y + .45, z, 0, -1, 0, .9); if (!g || Math.abs(g.point.y - y) > .36) return NaN; const Y = g.point.y; if (hit(x, Y + .3, z, 0, 1, 0, 1.5)) return NaN; for (const h of [.5, 1, 1.5]) for (const [u, w] of dirs) if (hit(x, Y + h, z, u, 0, w, .28)) return NaN; return Y; };
    const start = Math.round((62.7 - Z0) / G) * NX + Math.round((69 - X0) / G), q = [start]; ys[start] = S.player.pos.y; for (let i = 0; i < q.length; i++) { const c = q[i], cx = c % NX, cz = (c / NX) | 0; for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + u, nz = cz + w, n = nz * NX + nx; if (nx < 0 || nz < 0 || nx >= NX || nz >= NZ || !Number.isNaN(ys[n])) continue; const y = open(X0 + nx * G, Z0 + nz * G, ys[c]); if (!Number.isNaN(y)) { ys[n] = y; q.push(n); } } }
    S.spots = q.map((c) => [X0 + (c % NX) * G, ys[c], Z0 + ((c / NX) | 0) * G]);
  });
  await step(10);
  const z = await sim(() => Object.fromEntries(['trailers', 'trailers-firstaid', 'trailers-court'].map((id) => { const Z = window.__sim.zones.get(id); return [id, { built: Z.built, ...Z.stats, meshes: Z.detail.children.length + Z.shell.children.length }]; }))); const T = z.trailers, C = z['trailers-court'];
  ok('zones built within budget', T.built && T.tris <= 160000 && T.meshes <= 70 && C.built && C.tris <= 120000 && C.meshes <= 40, z); const inside = await sim(() => window.__sim.spots.filter((p) => p[1] > .4 && p[1] < .5 && p[0] > 70 && p[0] < 94 && p[2] > 46 && p[2] < 58).length); ok('the office floor is reachable from the walkway', inside > 900, { inside, all: await sim(() => window.__sim.spots.length) });

  const O = (x, zz) => [70 + x, 46 + zz], walk = (from, pts, y) => sim(([f, p, y]) => { const S = window.__sim; S.goto(f[0], y + .05, f[1], 0); S.step(6); return S.steer(p); }, [from, pts, y]);
  const legs = {
    'walkway, steps, front door': [[69, 62.6], [[69.1, 58.8], [70.0, 58.78], [72.2, 58.75], O(2.4, 11.4), O(2.6, 10.2)], -.15, .45], 'entry to the plan table': [O(2.6, 10.2), [O(3.7, 9.1), O(6.2, 9.0), O(9.2, 9.0)], .45, .45], 'floor plans to the coffee': [O(9.2, 9.0), [O(11.4, 9.4), O(11.6, 10.6), O(11.4, 8.9), O(13.9, 8.9), O(14.6, 10.4)], .45, .45],
    'crane board to the meeting room': [O(14.6, 10.4), [O(15.4, 8.3), O(15.3, 6.0), O(17.4, 5.75), O(17.6, 6.9), O(22.9, 6.6), O(23.1, 10.4)], .45, .45], 'out to the VDC desk and the blocked exit': [O(17.6, 6.9), [O(17.5, 5.75), O(15.6, 5.7), O(16.3, 3.6), O(18.2, 3.1), O(20.4, 3.1), O(21.5, 2.7)], .45, .45], 'along the desks': [O(16.3, 3.6), [O(14.4, 3.0), O(10.6, 2.9), O(7.4, 3.0), O(5.3, 3.4)], .45, .45],
    'project manager': [O(5.3, 3.4), [O(4.9, 4.6), O(3.4, 4.75), O(3.36, 3.0), O(3.4, 1.5)], .45, .45], 'first aid room': [O(4.2, 6.0), [O(3.6, 5.0), O(1.75, 5.0)], .45, .45], 'model table and the superintendent': [O(5.2, 7.2), [O(8.0, 6.6), O(8.1, 5.6), O(9.5, 4.4), O(10.2, 5.6), O(12.0, 6.0), O(14.6, 4.6)], .45, .45],
    'out by the ramp': [O(2.6, 10.2), [O(2.4, 11.2), [72.6, 58.8], [76, 58.77], [80, 58.77], [82.4, 58.7], [90.2, 58.7]], .45, -.15], 'round the east end': [[90.2, 58.7], [[92, 58.0], [96.1, 58.4], [97.9, 58.4], [101, 57.8], [104.5, 62], [104.5, 65.3], [101.4, 65.2]], -.15, -.15], 'north side': [[95.6, 58], [[95.9, 52], [95.9, 45.6], [92, 43.3], [81, 43.9], [80.6, 41.5], [72.4, 41.4]], -.15, -.15], 'first aid trailer': [[79.4, 65], [[77.4, 64.13], [75.2, 64.13], [74.9, 62.9], [75.2, 61.7], [77.2, 61.5]], -.15, .45], 'back exit stair': [[95.9, 52.2], [[94.66, 50.9], [94.7, 48.6]], -.15, .45], 'Voltline stair': [[96.95, 58.6], [[96.95, 52.4], [97.0, 51.4]], -.15, 3.45],
  };
  for (const [name, [from, pts, y0, y1]] of Object.entries(legs)) { const p = await walk(from, pts, y0), [x, zz] = pts[pts.length - 1]; ok(name, !p.stuck.length && Math.hypot(p.x - x, p.z - zz) < .6 && Math.abs(p.y - y1) < .16, p); }

  // from inside the office only: looking through the wall behind a board does not count
  const seen = await sim(() => {
    const S = window.__sim, V = S.THREE.Vector3, eye = new V(), at = new V(), out = [];
    for (const D of S.inspect.list((d) => d.id.startsWith('trailers-'))) { at.set(...(D.at.toArray ? D.at.toArray() : D.at)); let best = null, n = 0; for (const [x, y, z] of S.spots) { if (y < .4 || x < 70 || x > 94 || z < 46 || z > 58) continue; eye.set(x, y + 1.66, z); const r = eye.distanceTo(at); if (r > 8 || r < 1.2 || !S.physics.clear(eye, at, D.r)) continue; n++; const score = Math.abs(r - 2.6); if (!best || score < best.score) best = { score, x: +x.toFixed(2), z: +z.toFixed(2), r: +r.toFixed(2), yaw: Math.round(Math.atan2(-(at.x - x), -(at.z - z)) * 180 / Math.PI), pitch: Math.round(Math.atan2(at.y - eye.y, Math.hypot(at.x - x, at.z - z)) * 180 / Math.PI) }; } if (best) delete best.score; out.push({ id: D.id, spots: n, best }); }
    return out;
  }); ok('all 8 finds are registered', seen.length === 8, seen.length); for (const s of seen) ok('can be seen: ' + s.id, s.spots >= 8, s);

  const touch = await sim(async () => {
    const S = window.__sim, V = S.THREE.Vector3, eye = new V(), at = new V(), out = []; for (const it of [...S.interact.items.values()].filter((i) => i.id.startsWith('trailers-'))) {
      const p = typeof it.at === 'function' ? it.at() : it.at; at.set(...(p.toArray ? p.toArray() : p)); let n = 0; for (const [x, y, z] of S.spots) { eye.set(x, y + 1.66, z); if (eye.distanceTo(at) < it.r && S.physics.clear(eye, at, .5)) n++; }
      it.use(S); await new Promise((r) => setTimeout(r, 20)); const m = [...document.querySelectorAll('.modal, .app, .tablet')].pop(), words = m ? m.textContent.length : 0, app = S.ui.openApp?.id || S.ui.openApp || null; S.ui.apps.close?.(); S.ui.closeTop?.(); document.querySelectorAll('.modal-wrap').forEach((e) => e.remove()); out.push({ id: it.id, spots: n, words, app: typeof app === 'string' ? app : app ? 'open' : null });
    } return out;
  }); ok('interactions registered', touch.length >= 25, touch.length); for (const t of touch) ok('can be used: ' + t.id, t.spots > 0 && (t.app || t.words > 60), t);

  const desks = await sim(() => { const S = window.__sim, V = S.THREE.Vector3, eye = new V(), it = S.interact.items.get('trailers-desk'), was = S.state.get('role'), out = {}; for (const r of Object.keys(S.cfg.ROLES)) { S.state.set('role', r); const p = it.at(), at = new V(p.x, p.y, p.z); out[r] = S.spots.filter(([x, y, z]) => { eye.set(x, y + 1.66, z); return eye.distanceTo(at) < it.r && S.physics.clear(eye, at, .5); }).length; } S.state.set('role', was); return out; }); ok('every role can reach its own desk', Object.values(desks).every((n) => n > 3), desks);
  const people = await sim(() => { const S = window.__sim, V = S.THREE.Vector3, need = ['Dana Whitlock', 'Ray Delacroix', 'Grace Mbeki', 'Ife Adeyemi']; /* by name: Ray and Grace have an id of their own here, because they also turn up on other floors */ const mine = S.npc.list.filter((n) => n.zone?.startsWith('trailers')); return { missing: need.filter((i) => !mine.some((n) => n.name === i)), n: mine.length, far: mine.filter((n) => { const p = new V(n.pos.x, n.pos.y + 1.3, n.pos.z); return !S.spots.some(([x, y, z]) => Math.hypot(x - p.x, z - p.z) < 2.4 && S.physics.clear(new V(x, y + 1.66, z), p, .4)); }).map((n) => n.id) }; }); ok('everybody is there and can be talked to', !people.missing.length && !people.far.length, people);
  const falls = await sim(() => window.__sim.falls); ok('nobody fell', falls.length === 0, falls);
  if (bad.length) throw new Error(bad.length + ' failed: ' + bad.join('; '));
};
