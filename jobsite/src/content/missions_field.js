// Field missions: eight days as Superintendent and eight as Field coordinator, order 1 to 8, easy to hard.
// The writing lives in missions_field_si.js and missions_field_fc.js. This file hands it to the game and moves people around for the scenes.
import { dialogue, tidy, fillCast, createStage, keepTalk } from './missions_field_kit.js';
import { registerLearning } from './missions_field_learn.js';
import * as SI from './missions_field_si.js';
import * as FC from './missions_field_fc.js';
import { LOW } from './missions_field_low.js';
export const MISSIONS = [...SI.MISSIONS.map((m, i) => ({ role: 'superintendent', order: i + 1, ...m })), ...FC.MISSIONS.map((m, i) => ({ role: 'field-coordinator', order: i + 1, ...m }))].map(tidy).map((m) => ({ ...m, debrief: ending(m) }));
function ending(m) { // one text for a good day, one for a bad day, and for some jobs a last paragraph about what the player did with his hands
  const words = { good: m.debrief, poor: tidy(LOW[m.id]) }, after = SI.AFTER[m.id]; if (!after) return words;
  return Object.assign(({ score, steps }) => [score >= 70 ? words.good : words.poor, tidy(after(steps || []))].filter(Boolean).join('\n\n'), words);
}
export const TALKS = Object.fromEntries(Object.entries({ ...SI.TALKS, ...FC.TALKS }).map(([id, nodes]) => [id, tidy(dialogue(nodes))]));
let stage = null, talks = null;
// Omar knows who has signed his sheet this morning, so the first job never asks for a second signature. Whoever has not, signs while they talk.
function omar(sim) {
  const id = 'mf-fc1-omar', signed = () => sim.state.get('gate.signed') === sim.time.day, talk = () => TALKS[signed() ? id + '-signed' : id];
  Object.defineProperties(talk, { nodes: { get: () => talk().nodes }, start: { get: () => talk().start } }); sim.npc.addDialogue(id, talk);
  sim.bus.on('npc:dialogue-end', (e) => { if (e.dialogue === id && e.picks?.length && !signed()) sim.state.set('gate', { ...(sim.state.get('gate') || {}), signed: sim.time.day }); });
}
// A job that sends somebody to look for a thing makes it that role's business, so the camera's count and the job never disagree. Things arrive with their floor.
function lookers(sim) {
  const who = new Map(); for (const m of sim.missions.map.values()) for (const s of m.steps || []) if (s.type === 'inspect') for (const id of s.ids || []) who.set(id, (who.get(id) || new Set()).add(m.role));
  for (const [id, roles] of who) { const d = sim.inspect.get(id), more = d?.roles?.length ? [...roles].filter((r) => !d.roles.includes(r)) : []; if (more.length) d.roles = [...d.roles, ...more]; }
}
// A step with "off" plays that version after the player has called the thing off.
function callOffs(sim) {
  const off = () => !!sim.missions.impl?.active?.results?.some((r) => /^Cancel\./.test(r?.note || ''));
  for (const m of MISSIONS) for (const s of m.steps) if (s.off) { const on = { text: s.text, options: s.options }; for (const k of ['text', 'options']) Object.defineProperty(s, k, { enumerable: true, configurable: true, get: () => (off() ? s.off : on)[k] }); }
}
export default {
  id: 'missions-field',
  init(sim) {
    registerLearning(sim.knowledge); document.head.append(sim.ui.h('style', { id: 'css-missions-field' }, '.ms-debrief .ms-say{white-space:pre-line}')); // debriefs are written in short paragraphs
    for (const [id, d] of Object.entries(TALKS)) sim.npc.addDialogue(id, d); omar(sim); callOffs(sim);
    for (const m of MISSIONS) sim.missions.add(m);
    sim.bus.on('boot:ready', () => { fillCast(sim); lookers(sim); }); sim.bus.on('zone:built', () => lookers(sim)); // after every zone and characters/crew.js had their say
    // Ray and Grace also have a desk in the site office. Build the floor a step plays on before the runner looks for anybody, so it finds the one who is up there.
    const mine = new Set(MISSIONS.map((m) => m.id)); sim.bus.on('mission:step', ({ id, step }) => { const z = mine.has(id) && step?.zone && sim.zones.get(step.zone); if (z && !z.built) sim.zones.ensure(z); });
    stage = createStage(sim, MISSIONS); talks = keepTalk(sim, MISSIONS);
  },
  update(dt) { stage?.update(dt); talks?.(); },
};
