// Contextual "use" prompts. add({id, at:[x,y,z] | ()=>Vector3, r:2, label:'Open door', icon:'hand', when:()=>bool, use(sim){}, priority, fov, hold:sec})
// The on-screen Use button offers one thing at a time: what is in the middle of the view beats what is merely near, and the person or thing the current job
// is about beats both. Things outside the picture are offered only when nothing better is there. fov below .5 (a dot product) means "from any side I say".
//   current            what the button offers now, or null            wanted(def)  is this what the current job step is about?
//   primary = fn|null  the HUD puts the job's own action on the big button; the E key then runs that instead of current
import * as THREE from '../../vendor/three.js';
const DEG = 180 / Math.PI, wrap = (a) => Math.abs(((a + 540) % 360 + 360) % 360 - 180);
export function createInteract(sim) {
  const items = new Map(); let current = null, auto = 0, t = 0, goal = null;
  // What the job wants right now: the id of an interaction, or a place in the world when the objective was set by hand (the lessons at the gate)
  const want = { id: null, at: null };
  function aim() {
    want.id = want.at = null; const o = sim.objective; if (!o) return; const s = o.missionId ? sim.missions?.impl?.active?.step : null;
    if (s) want.id = s.type === 'talk' ? 'npc:' + (sim.npc.get(s.npc)?.key ?? s.npc) : s.type === 'use' ? s.interact : s.type === 'machine' ? 'machine-' + s.machine : null;
    else if (o.interact) want.id = o.interact; else if (!o.type) { const a = typeof o.at === 'function' ? o.at() : o.at; if (a) { goal ??= new THREE.Vector3(); want.at = Array.isArray(a) ? goal.fromArray(a) : goal.copy(a); } }
  }
  const wanted = (it, p) => !!it && (want.id ? it.id === want.id : !!(want.at && (p ||= api.pos(it)) && Math.hypot(p.x - want.at.x, p.z - want.at.z) < .7 && Math.abs(p.y - want.at.y) < 1.2));
  const api = {
    items, primary: null, get current() { return current; }, get holding() { const h = sim.player.held; return h ? h.def?.label || h.name || 'it' : null; }, wanted(it) { aim(); return wanted(it); },
    add(def) { const id = def.id || 'i' + (++auto); def.id = id; def._p = def.at instanceof Function ? null : new THREE.Vector3(...(Array.isArray(def.at) ? def.at : [def.at.x, def.at.y, def.at.z])); items.set(id, def); return def; }, remove(id) { items.delete(typeof id === 'string' ? id : id?.id); }, get: (id) => items.get(id),
    pos(def) { return def._p || def.at(); },
    use(id) { const it = id ? items.get(id) : current; if (!it) return false; sim.bus.emit('interact:use', it); try { it.use?.(sim, it); } catch (e) { sim.fault('interact ' + it.id, e); } return true; },
    // Smaller is better; Infinity means not on offer. half: degrees from the middle of the picture to its edge
    rate(it, p, eye, half) {
      const pl = sim.player, dx = p.x - eye.x, dz = p.z - eye.z, flat = Math.hypot(dx, dz), dy = p.y - eye.y, feet = eye.y - pl.pos.y; // reach is measured from the body, so a mark on the floor counts like a door handle
      const off = dy > 0 ? dy : p.y > pl.pos.y - .6 ? 0 : -dy - feet, dist = Math.hypot(flat, off), job = wanted(it, p), r = (it.r ?? 2.2) + (job ? .6 : 0); if (dist > r) return Infinity;
      const side = flat < .3 ? 0 : wrap((Math.atan2(-dx, -dz) - pl.yaw) * DEG), tilt = Math.max(0, Math.abs(Math.atan2(dy, Math.max(flat, .3)) - pl.pitch) * DEG - 8) * .4, angle = Math.hypot(side, tilt), cone = Math.max(24, Math.min(30, half * 1.3)); let far = 0;
      if (angle > cone) { if (it.fov != null && it.fov < .5) { const len = Math.hypot(dx, dy, dz) || 1, f = pl.forward; if ((dx * f.x + dy * f.y + dz * f.z) / len < it.fov) return Infinity; far = 1; } else if (angle < half || (job && angle < 60) || dist < .9) far = 4; else return Infinity; }
      return Math.min(angle, 60) / 12 + dist / r - (it.priority || 0) - (job ? 8 : 0) - (it === current ? .3 : 0) + far; // the label does not flicker between two equals
    },
    update(dt) {
      t += dt; if (t > .1) {
        t = 0; let best = null, bs = Infinity; const pl = sim.player, on = sim.input.mode === 'walk' && pl.enabled;
        if (on) {
          aim(); const eye = pl.eyePoint(), cam = sim.camera, half = Math.min(50, Math.atan(Math.tan(cam.fov / 2 / DEG) * cam.aspect) * DEG * .9);
          for (const it of items.values()) { if (it.zone && it.zoneOnly && sim.zones.activeId !== it.zone) continue; const p = api.pos(it); if (!p) continue; const s = api.rate(it, p, eye, half); if (s < bs && (!it.when || it.when(sim))) { bs = s; best = it; } }
          // loose objects you can pick up: one under the crosshair beats somebody at the edge of the picture
          if (!best || (bs > 4 && !pl.held)) { if (pl.held) best = api.drop; else { const h = sim.physics.ray(eye, pl.forward, 2.2, { excludeBody: pl.body }), ud = h?.body?.userData; if (ud?.def?.carry) best = { id: '_grab', label: 'Pick up ' + (ud.def.label || ud.name), icon: 'hand', use: () => pl.grab(ud) }; } }
        }
        if (best?.id !== current?.id || best?.label !== current?.label) { current = best; sim.bus.emit('interact:current', current); }
      }
      if (sim.input.pressed('use')) { if (api.primary) api.primary(); else if (current) api.use(current.id.startsWith('_') ? undefined : current.id); }
      if (sim.input.pressed('grab') && sim.input.mode === 'walk' && sim.player.held) sim.player.drop();
    },
    drop: { id: '_drop', label: 'Put down', icon: 'hand', use: () => sim.player.drop() },
  };
  return api;
}
