// Zone registry: lazily builds interiors, shows only what can be seen, tracks where the player is.
// A zone is built in steps so that no frame has to do it all: the geometry, then its materials one by one, then a first drawing in a corner of the canvas
// (shaders and vertices reach the graphics chip) and small versions of its signs. Only then is it shown. Stairs announce the floor they lead to, so it is
// ready on arrival. Jumping straight into a zone still does everything at once.
// define({ id, name, blurb, bounds:{min,max}, exterior:bool, lazy:bool, priority, build(kit, sim), update(dt, sim), visibleFrom:[ids], nearDistance: m (from outside), drawDistance: m, light:{...} })
import { Kit } from './kit.js';
import { rng } from './rng.js';
import * as THREE from '../../vendor/three.js';
import { LEVELS, PLAN, SITE, F2F, inRect } from '../config.js';
export function createZones(sim) {
  const list = [], byId = new Map(); let active = null, work = null, tick = 0; const queue = [], O = () => sim.engine.occluder;
  const dist = (b, p) => Math.hypot(Math.max(b.min[0] - p.x, 0, p.x - b.max[0]), Math.max(b.min[1] - p.y, 0, p.y - b.max[1]), Math.max(b.min[2] - p.z, 0, p.z - b.max[2]));
  const inside = (b, p, pad = 0) => p.x >= b.min[0] - pad && p.x <= b.max[0] + pad && p.y >= b.min[1] - pad && p.y <= b.max[1] + pad && p.z >= b.min[2] - pad && p.z <= b.max[2] + pad;
  const ORDER = Object.keys(LEVELS);
  // On a stair or in the hoist the next floor is a few seconds away. Which one depends on where the feet are and where they are going
  let wasY = 0; function ahead(p) {
    const dy = p.y - wasY; wasY = p.y; if (Math.abs(dy) > 3) return; const stair = inRect(PLAN.stairA, p.x, p.z, .4) || inRect(PLAN.stairB, p.x, p.z, .4), car = inRect(SITE.hoist, p.x, p.z, .6); if (!stair && !car) return;
    const f = (p.y + .05 - LEVELS.b1.y) / F2F, i = Math.floor(f), part = f - i; if (part < .06 && Math.abs(dy) < .02) return; const to = part < .06 ? i + Math.sign(dy) : dy < -.02 ? i : i + 1; if (ORDER[to]) api.prepare(ORDER[to]);
  }
  // finish what is left of a zone that was being built ahead, because somebody is standing in it
  function land(z) { sim.mats.dress(true); z.ready = true; if (work?.z === z) work = null; }
  // How far away is the nearest part of the floor plan that is in the picture? Along a facade that is much further than its nearest corner, which is beside or behind you.
  // Looking steeply up or down the picture is wider than this simple plan view says, so then the plain distance counts
  const look = new THREE.Vector3(); function ahead2d(b, camera) {
    const c = camera.position, e = camera.projectionMatrix.elements; camera.getWorldDirection(look); const flat = Math.hypot(look.x, look.z); if (flat < .8) return 0; const lx = look.x / flat, lz = look.z / flat, cone = Math.cos(Math.min(1.5, Math.atan(1 / e[0] / flat) + .14)); let best = 1e9;
    const W = b.max[0] - b.min[0], D = b.max[2] - b.min[2], n = Math.ceil((W + D) / 2); for (let i = 0; i <= n; i++) for (let k = 0; k < 4; k++) { const t = i / n, x = (k < 2 ? b.min[0] + W * t : k === 2 ? b.min[0] : b.max[0]) - c.x, z = (k < 2 ? (k ? b.max[2] : b.min[2]) : b.min[2] + D * t) - c.z, l = Math.hypot(x, z); if (l < best && (l < 1 || x * lx + z * lz > cone * l)) best = l; }
    return best;
  }
  const api = {
    list, get: (id) => byId.get(id), get active() { return active; }, get activeId() { return active?.id || 'site'; },
    define(z) { z.built = z.ready = false; z.stats = { ms: 0, tris: 0 }; list.push(z); byId.set(z.id, z); return z; },
    // Build now, complete. ahead: only the geometry, the rest follows in step()
    ensure(id, ahead) {
      const z = typeof id === 'string' ? byId.get(id) : id; if (!z) return z; if (z.built) { if (!z.ready && !ahead) land(z); return z; } z.built = true; const i = queue.indexOf(z); if (i >= 0) queue.splice(i, 1); sim.mats.later = !!ahead; const t0 = performance.now(); const kit = new Kit(sim, { zone: z.id, chunk: z.chunk || (z.exterior ? [48, 48] : [28, 20]), rand: rng(z.id) });
      const was = sim.signs.group; sim.signs.group = z.id; try { z.build?.(kit, sim); } catch (e) { console.error('[zone]', z.id, e); sim.errors.push(`zone ${z.id}: ${e.stack || e}`); }
      const { detail, shell } = kit.finish(); sim.signs.group = was; sim.mats.later = false; z.detail = detail; z.shell = shell; z.stats.tris = Math.round(kit.tris); if (z.extra) for (const o of z.extra) detail.add(o); sim.mats.fit(detail); sim.mats.fit(shell); detail.visible = false;
      // detail and shell each sit in a holder that belongs to core/occlude.js: hidden there means "behind something", whatever the zone's own flags say
      for (const g of [detail, shell]) { const h = new THREE.Group(); h.name = z.id + (g === shell ? ':shell' : ''); h.matrixAutoUpdate = false; h.add(g); sim.scene.add(h); h.updateMatrixWorld(true); if (z.bounds && g.children.length > 1) O()?.add(h.name, h, g, z); }
      z.ready = !ahead; if (ahead) work = { z, step: 0 }; else if (sim.ready && z !== active && !api.rush) { sim.engine.warm(detail); sim.signs.prepare(z.id); } z.stats.ms = Math.round(performance.now() - t0); z.onBuilt?.(sim); sim.bus.emit('zone:built', z); return z;
    },
    // Someone is on the way there: build it before they arrive
    prepare(id) { const z = byId.get(id); if (z?.build && !z.built && !queue.includes(z)) queue.push(z); return z; },
    // one small piece of the building work per frame
    rush: false, // tools that jump ahead many frames want the finished floor, not the next step of it
    step() {
      if (api.rush) { while (queue.length) api.ensure(queue.shift()); if (work) land(work.z); return; }
      if (!work) { while (queue.length && queue[0].built) queue.shift(); if (queue.length) api.ensure(queue.shift(), true); return; }
      const { z } = work; if (sim.mats.bare) { sim.mats.dress(); return; }
      if (!work.step) { work.step = 1; sim.engine.warm(z.detail); sim.engine.warm(z.shell); sim.signs.prepare(z.id); return; }
      if (!sim.engine.cold && (sim.signs.prepared(z.id) || ++work.step > 90)) { z.ready = true; work = null; }
    },
    get busy() { return !!work || queue.length > 0; },
    // which zone is this point in? smallest non-exterior bounds win
    at(p) { let best = null, vol = 1e18; for (const z of list) if (z.bounds && inside(z.bounds, p)) { const b = z.bounds, v = (b.max[0] - b.min[0]) * (b.max[1] - b.min[1]) * (b.max[2] - b.min[2]) * (z.exterior ? 1e6 : 1); if (v < vol) { vol = v; best = z; } } return best; },
    distance: (z, p) => dist(z.bounds, p),
    update(dt) {
      const p = sim.player.pos, cam = sim.camera.position; const a = api.at(p);
      if (a !== active) { const from = active; active = a; if (a) { api.ensure(a); sim.bus.emit('zone:enter', { zone: a, from }); } }
      const outside = !active || active.exterior, q = sim.engine.quality, all = sim.engine.showAll;
      // Floors seen from outside. From the ground you only look a few metres past a slab edge, so the higher floors are left empty behind the glass.
      const peek = new Set(); if (outside) {
        const near = []; for (const z of list) { if (!z.bounds || z.exterior || !z.nearDistance) continue; const b = z.bounds, d = dist(b, cam), keep = z.visible ? 1.1 : 1, far = z.nearDistance * (q.near ?? 1) * keep; if (d >= far || ahead2d(b, sim.camera) >= far) continue; const flat = Math.hypot(Math.max(b.min[0] - cam.x, 0, cam.x - b.max[0]), Math.max(b.min[2] - cam.z, 0, cam.z - b.max[2])), off = Math.max(b.min[1] - cam.y, cam.y - b.max[1], 0); if (off > 0 && (z.openTop ? flat / off * keep < 1.5 : 4.2 * flat / off * keep < 7)) continue; if (z.openTop && q.floors > 1) peek.add(z); else near.push([d * (z.visible ? .9 : 1), z]); }
        near.sort((x, y) => x[0] - y[0]); for (const [, z] of near.slice(0, q.floors ?? 2)) peek.add(z);
      }
      for (const z of list) {
        if (!z.bounds) { if (z.built) z.detail.visible = true; continue; }
        const next = !!active && !!z.visibleFrom?.includes(active.id), d = dist(z.bounds, cam); let show = z === active || next || peek.has(z) || (!!z.exterior && (z === active || d < (z.drawDistance ?? 220) * (q.view ?? 1)) && !active?.hidesExterior); // must be a real boolean: three.js draws anything whose visible is not exactly false
        if (all) show = true;
        if (show && !z.ready) { if (z === active) api.ensure(z); else if (!z.built && !queue.includes(z)) queue.push(z); show = z.ready; }
        if (!z.built) continue; z.detail.visible = show; z.visible = show;
        // Things on a floor only need shadows while you are on it, things outside only while you are out there
        const cast = z === active || next || all || (z.exterior && outside); if (z.casts !== cast) { z.casters ||= []; if (!z.casters.length) z.detail.traverse((o) => { if (o.castShadow) z.casters.push(o); }); for (const o of z.casters) o.castShadow = cast; z.casts = cast; }
      }
      if (++tick % 10 === 0) ahead(p); api.step();
      for (const z of list) if (z.built && z.update && (z.visible || z.alwaysUpdate || !z.bounds)) { try { z.update(dt, sim); } catch (e) { sim.fault('zone update ' + z.id, e); z.update = null; } }
    },
  };
  return api;
}
