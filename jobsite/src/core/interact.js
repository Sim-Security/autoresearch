// Contextual "use" prompts. add({id, at:[x,y,z] | ()=>Vector3, r:2, label:'Open door', icon:'hand', when:()=>bool, use(sim){}, priority, hold:sec})
// The best candidate in reach and roughly in view gets the on-screen Use button.
import * as THREE from '../../vendor/three.js';
export function createInteract(sim) {
  const items = new Map(); let current = null, auto = 0, t = 0; const a = new THREE.Vector3(), d = new THREE.Vector3();
  const api = {
    items, get current() { return current; },
    add(def) { const id = def.id || 'i' + (++auto); def.id = id; def._p = def.at instanceof Function ? null : new THREE.Vector3(...(Array.isArray(def.at) ? def.at : [def.at.x, def.at.y, def.at.z])); items.set(id, def); return def; }, remove(id) { items.delete(typeof id === 'string' ? id : id?.id); }, get: (id) => items.get(id),
    pos(def) { return def._p || def.at(); },
    use(id) { const it = id ? items.get(id) : current; if (!it) return false; sim.bus.emit('interact:use', it); try { it.use?.(sim, it); } catch (e) { sim.fault('interact ' + it.id, e); } return true; },
    update(dt) {
      t += dt; if (t > .1) {
        t = 0; let best = null, bs = 1e9; if (sim.input.mode === 'walk' && sim.player.enabled) { const e = sim.player.eyePoint(); for (const it of items.values()) { const p = api.pos(it); if (!p) continue; a.copy(p); d.subVectors(a, e); const dist = d.length(), r = it.r ?? 2.2; if (dist > r) continue; if (it.zone && it.zoneOnly && sim.zones.activeId !== it.zone) continue; if (it.when && !it.when(sim)) continue; d.divideScalar(dist || 1); const dot = d.dot(sim.player.forward); if (dot < (it.fov ?? .55) && dist > .9) continue; const s = dist * (1.6 - dot) - (it.priority || 0); if (s < bs) { bs = s; best = it; } } }
        // loose objects you can pick up
        if (!best && sim.input.mode === 'walk' && sim.player.enabled) { if (sim.player.held) best = { id: '_drop', label: 'Put down', icon: 'hand', use: () => sim.player.drop() }; else { const e = sim.player.eyePoint(); const h = sim.physics.ray(e, sim.player.forward, 2.2, { excludeBody: sim.player.body }); const ud = h?.body?.userData; if (ud?.def?.carry) best = { id: '_grab', label: 'Pick up ' + (ud.def.label || ud.name), icon: 'hand', use: () => sim.player.grab(ud) }; } }
        if (best?.id !== current?.id || best?.label !== current?.label) { current = best; sim.bus.emit('interact:current', current); }
      }
      if (sim.input.pressed('use') && current) api.use(current.id.startsWith('_') ? undefined : current.id);
    },
  };
  return api;
}
