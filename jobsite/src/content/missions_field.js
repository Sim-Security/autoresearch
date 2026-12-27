// Field missions: eight days as Superintendent and eight as Field coordinator, order 1 to 8, easy to hard.
// The writing lives in missions_field_si.js and missions_field_fc.js. This file hands it to the game and moves people around for the scenes.
import { dialogue, tidy, fillCast, createStage, keepTalk } from './missions_field_kit.js';
import { registerLearning } from './missions_field_learn.js';
import * as SI from './missions_field_si.js';
import * as FC from './missions_field_fc.js';
import { LOW } from './missions_field_low.js';
export const MISSIONS = [...SI.MISSIONS.map((m, i) => ({ role: 'superintendent', order: i + 1, ...m })), ...FC.MISSIONS.map((m, i) => ({ role: 'field-coordinator', order: i + 1, ...m }))].map(tidy).map((m) => ({ ...m, debrief: { good: m.debrief, poor: tidy(LOW[m.id]) } }));
export const TALKS = Object.fromEntries(Object.entries({ ...SI.TALKS, ...FC.TALKS }).map(([id, nodes]) => [id, tidy(dialogue(nodes))]));
let stage = null, talks = null;
export default {
  id: 'missions-field',
  init(sim) {
    registerLearning(sim.knowledge); document.head.append(sim.ui.h('style', { id: 'css-missions-field' }, '.ms-debrief .ms-say{white-space:pre-line}')); // debriefs are written in short paragraphs
    for (const [id, d] of Object.entries(TALKS)) sim.npc.addDialogue(id, d);
    for (const m of MISSIONS) sim.missions.add(m);
    sim.bus.on('boot:ready', () => fillCast(sim)); // after every zone and characters/crew.js had their say
    stage = createStage(sim, MISSIONS); talks = keepTalk(sim, MISSIONS);
  },
  update(dt) { stage?.update(dt); talks?.(); },
};
