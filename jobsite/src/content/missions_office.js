// Office missions: Project Coordinator (8) and Project Manager (8). The stories and their conversations live in missions_office_pc.js and missions_office_pm.js.
import { SITE } from '../config.js';
import PC from './missions_office_pc.js';
import PM from './missions_office_pm.js';
import { QUIZ } from './missions_office_learn.js';

export const MISSIONS = [...PC.missions, ...PM.missions];
export const TALKS = [...PC.talks, ...PM.talks]; // [id, dialogue]

// Dana and Jun have a desk in the site office. A mission that meets them there lists them in `desk`. Whoever is somewhere else on site comes in for it and goes back afterwards,
// but never while the player is looking. The move in happens behind the briefing, otherwise somebody who walks straight to the office would find it empty.
// Someone who is in the office already stays where they are.
const DESK = { 'pm-dana': [79.5, .45, 50.4, 200], 'pc-jun': [82.6, .45, 48.7, 170] };
export function createDesks(sim) {
  const away = new Map(); let ids = [], t = 0, covered = false; const [x0, z0, x1, z1] = SITE.trailers;
  const seen = (x, y, z) => { const p = sim.player.pos, f = sim.player.forward, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (Math.abs(y - p.y) > 4 || d > 40) return false; return covered ? d < 6 : d < 3 || (dx * f.x + dz * f.z) / d > .3; };
  const put = (n, [x, y, z, yaw], path = null) => { if (seen(n.pos.x, n.pos.y, n.pos.z) || seen(x, y, z)) return false; n.path = path; n.dest = null; n.pos.set(x, y, z); n.yaw = yaw; n.settled = false; n.zoneOf = undefined; return true; };
  return {
    want(list = [], hidden = false) { ids = list.filter((id) => DESK[id]); if (hidden) { covered = true; t = 0; this.update(0); covered = false; } }, get away() { return [...away.keys()]; },
    update(dt) {
      if ((t -= dt) > 0) return; t = .3;
      for (const id of ids) { const n = sim.npc.get(id); if (!n || n.hidden || away.has(id)) continue; const { x, y, z } = n.pos; if (x > x0 && x < x1 && z > z0 && z < z1) continue; const home = { at: [x, y, z, n.yaw], path: n.path }; if (put(n, DESK[id])) away.set(id, home); }
      for (const [id, h] of away) if (!ids.includes(id)) { const n = sim.npc.get(id); if (!n || put(n, h.at, h.path)) away.delete(id); }
    },
  };
}

// Ray and Grace are also seen in the site office first thing in the morning. These conversations belong to the floor they talk about, so that floor has to be there before the runner looks for them.
const FLOOR = { 'super-ray': 'l4', 'sched-grace': 'b1' };
function openFloor(sim, step) { const z = step?.type === 'talk' && sim.zones.get(FLOOR[step.npc]); if (z && !z.built) sim.zones.ensure(z); }

let desks = null;
export default {
  id: 'missions-office',
  init(sim) {
    for (const q of QUIZ) if (!sim.knowledge.quiz.has(q.id)) sim.knowledge.addQuiz(q);
    for (const [id, d] of TALKS) sim.npc.addDialogue(id, d);
    for (const m of MISSIONS) sim.missions.add(m);
    desks = createDesks(sim); const ours = new Set(MISSIONS); for (const e of ['mission:start', 'mission:step']) sim.bus.on(e, (p) => { const mine = ours.has(p.mission); desks.want(mine ? p.mission.desk : [], e === 'mission:start'); if (mine && e === 'mission:step') openFloor(sim, p.step); }); for (const e of ['mission:done', 'mission:leave']) sim.bus.on(e, () => desks.want());
  },
  update(dt) { desks?.update(dt); },
};
