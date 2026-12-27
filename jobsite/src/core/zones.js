// Zone registry: lazily builds interiors, shows only what can be seen, tracks where the player is.
// define({ id, name, blurb, bounds:{min,max}, exterior:bool, lazy:bool, priority, build(kit, sim), update(dt, sim), visibleFrom:[ids], nearDistance: m (from outside), drawDistance: m, light:{...} })
import { Kit } from './kit.js';
import { rng } from './rng.js';
export function createZones(sim) {
  const list = [], byId = new Map(); let active = null; const queue = [];
  const dist = (b, p) => Math.hypot(Math.max(b.min[0] - p.x, 0, p.x - b.max[0]), Math.max(b.min[1] - p.y, 0, p.y - b.max[1]), Math.max(b.min[2] - p.z, 0, p.z - b.max[2]));
  const inside = (b, p, pad = 0) => p.x >= b.min[0] - pad && p.x <= b.max[0] + pad && p.y >= b.min[1] - pad && p.y <= b.max[1] + pad && p.z >= b.min[2] - pad && p.z <= b.max[2] + pad;
  const api = {
    list, get: (id) => byId.get(id), get active() { return active; }, get activeId() { return active?.id || 'site'; },
    define(z) { z.built = false; z.stats = { ms: 0, tris: 0 }; list.push(z); byId.set(z.id, z); return z; },
    ensure(id) {
      const z = typeof id === 'string' ? byId.get(id) : id; if (!z || z.built) return z; z.built = true; const t0 = performance.now(); const kit = new Kit(sim, { zone: z.id, chunk: z.chunk || (z.exterior ? [48, 48] : [28, 20]), rand: rng(z.id) });
      try { z.build?.(kit, sim); } catch (e) { console.error('[zone]', z.id, e); sim.errors.push(`zone ${z.id}: ${e.stack || e}`); }
      const { detail, shell } = kit.finish(); z.detail = detail; z.shell = shell; z.stats.tris = Math.round(kit.tris); if (z.extra) for (const o of z.extra) detail.add(o); sim.scene.add(detail, shell); detail.visible = false; z.stats.ms = Math.round(performance.now() - t0); z.onBuilt?.(sim); sim.bus.emit('zone:built', z); return z;
    },
    // which zone is this point in? smallest non-exterior bounds win
    at(p) { let best = null, vol = 1e18; for (const z of list) if (z.bounds && inside(z.bounds, p)) { const b = z.bounds, v = (b.max[0] - b.min[0]) * (b.max[1] - b.min[1]) * (b.max[2] - b.min[2]) * (z.exterior ? 1e6 : 1); if (v < vol) { vol = v; best = z; } } return best; },
    distance: (z, p) => dist(z.bounds, p),
    update(dt) {
      const p = sim.player.pos, cam = sim.camera.position; const a = api.at(p);
      if (a !== active) { const from = active; active = a; if (a) { api.ensure(a); sim.bus.emit('zone:enter', { zone: a, from }); } }
      const outside = !active || active.exterior;
      for (const z of list) {
        if (!z.bounds) { if (z.built) { z.detail.visible = true; } continue; }
        const d = dist(z.bounds, cam); let show = !!(z === active || (active && z.visibleFrom?.includes(active.id)) || (z.exterior && d < (z.drawDistance ?? 220) && !(active?.hidesExterior)) || (outside && !z.exterior && z.nearDistance != null && d < z.nearDistance)); // must be a real boolean: three.js draws anything whose visible is not exactly false
        if (sim.engine.showAll) show = true;
        if (show && !z.built) { if (z === active) api.ensure(z); else if (!queue.includes(z)) queue.push(z); show = z.built; } if (z.built) { z.detail.visible = show; z.visible = show; }
      }
      if (queue.length) api.ensure(queue.shift()); // one deferred build per frame
      for (const z of list) if (z.built && z.update && (z.visible || z.alwaysUpdate || !z.bounds)) { try { z.update(dt, sim); } catch (e) { sim.fault('zone update ' + z.id, e); z.update = null; } }
    },
  };
  return api;
}
