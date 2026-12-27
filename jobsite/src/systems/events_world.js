// What a live event leaves behind on the site: small temporary scenery, built when it is needed and taken away afterwards.
import * as THREE from '../../vendor/three.js';
import { GRADE, LEVELS } from '../config.js';

const G = GRADE;
// id: { at:[x,y,z], zone?: only shown while the player is on that floor, minutes: how long it stays, build(k), move?(group, t, dt, sim) }
const STAGES = {};
export const STAGE_IDS = () => Object.keys(STAGES);

export function createStages(sim) {
  const on = new Map(); const P = new THREE.Vector3();
  function hide(id) { const s = on.get(id); if (!s) return; on.delete(id); s.loop?.stop?.(1); sim.scene.remove(s.group); s.group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) o.geometry.dispose(); }); }
  function show(id) {
    const d = STAGES[id]; if (!d) { console.info('[events] no stage', id); return null; } hide(id); const k = new sim.Kit(sim, { noPhysics: true, rand: sim.rng('stage-' + id) }); try { d.build(k, sim); } catch (e) { sim.fault('event stage ' + id, e); return null; }
    const group = k.group(); group.name = 'event-' + id; group.position.set(...d.at); const s = { d, group, t: 0, until: sim.time.day * 1440 + sim.time.minutes + (d.minutes || 120) }; if (d.sound) s.loop = sim.audio.loop(d.sound[0], { pos: () => group.getWorldPosition(P), volume: d.sound[1] ?? 1 }); sim.scene.add(group); on.set(id, s); update(0); return group;
  }
  function update(dt) { const now = sim.time.day * 1440 + sim.time.minutes; for (const [id, s] of on) { s.t += dt; if (now > s.until || (s.d.seconds && s.t > s.d.seconds)) { hide(id); continue; } s.group.visible = !s.d.zone || sim.zones.activeId === s.d.zone; s.d.move?.(s.group, s.t, dt, sim); } }
  return { show, hide, update, clear() { for (const id of [...on.keys()]) hide(id); }, get active() { return [...on.keys()]; }, at: (id) => STAGES[id]?.at };
}
void G; void LEVELS;
