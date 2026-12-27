// Office missions: Project Coordinator (8) and Project Manager (8). The stories live in missions_office_pc.js and missions_office_pm.js.
// This file registers them, together with their conversations, a few quiz questions, and safety nets for things another module may not have loaded.
import PC from './missions_office_pc.js';
import PM from './missions_office_pm.js';
import { QUIZ, TOPICS } from './missions_office_learn.js';

export const MISSIONS = [...PC.missions, ...PM.missions];
export const TALKS = [...PC.talks, ...PM.talks];

// People these stories need who are not built into a floor. characters/crew.js normally places them; if it did not load, a mission would have nobody to talk to.
const CAST = [
  { id: 'pm-dana', name: 'Dana Whitlock', trade: 'gc', role: 'Project manager', at: [79.5, .45, 50.4], yaw: 200, anim: 'tablet', look: { hat: '#ffffff', gender: 'f' } },
  { id: 'pc-jun', name: 'Jun Park', trade: 'gc', role: 'Project coordinator', at: [84.6, .45, 50.6], yaw: 160, anim: 'tablet', look: { hat: '#ffffff' } },
];
function ensureCast(sim) { for (const c of CAST) if (!sim.npc.get(c.id)) sim.npc.spawn({ ...c, look: { ...c.look } }); }

export default {
  id: 'missions-office',
  init(sim) {
    const { knowledge } = sim;
    for (const t of TOPICS) if (!knowledge.topics.has(t.id)) knowledge.addTopic(t);
    for (const q of QUIZ) if (!knowledge.quiz.has(q.id)) knowledge.addQuiz(q);
    for (const [id, d] of TALKS) sim.npc.addDialogue(id, d);
    for (const m of MISSIONS) sim.missions.add(m);
    sim.bus.on('boot:ready', () => ensureCast(sim)); // by now every module has had its chance
  },
};
