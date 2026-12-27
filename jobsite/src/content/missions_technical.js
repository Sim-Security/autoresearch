// Technical missions: eight days as VDC coordinator and eight as project scheduler, order 1 to 8, easy to hard.
// The writing lives in missions_technical_vdc.js and missions_technical_sch.js, what they teach in missions_technical_learn.js.
import { dialogue, tidy, fillCast, createStage } from './missions_technical_kit.js';
import { registerLearning } from './missions_technical_learn.js';
import * as VDC from './missions_technical_vdc.js';
import * as SCH from './missions_technical_sch.js';
export const MISSIONS = [...VDC.MISSIONS.map((m, i) => ({ role: 'vdc', order: i + 1, ...m })), ...SCH.MISSIONS.map((m, i) => ({ role: 'scheduler', order: i + 1, ...m }))].map(tidy);
export const TALKS = Object.fromEntries(Object.entries({ ...VDC.TALKS, ...SCH.TALKS }).map(([id, nodes]) => [id, tidy(dialogue(nodes))]));
let stage = null;
export default {
  id: 'missions-technical',
  init(sim) {
    for (const [id, d] of Object.entries(TALKS)) sim.npc.addDialogue(id, d);
    for (const m of MISSIONS) sim.missions.add(m);
    registerLearning(sim.knowledge);
    sim.bus.on('boot:ready', () => { registerLearning(sim.knowledge); fillCast(sim); }); // by now every module has had its say
    stage = createStage(sim, MISSIONS);
  },
  update(dt) { stage?.update(dt); },
};
