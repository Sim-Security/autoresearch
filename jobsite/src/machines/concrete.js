// The pour. A truck-mounted boom pump, ready-mix trucks, the concrete test station and a ride-on trowel. Today is Tuesday: the pump came in for its trial set-up
// and stands folded in the concrete corner west of gate A, a truck washes out into the lined bin and the testing lab collects Saturday's cylinders.
// The playable jobs set the scene for Thursday 8 October, pour 14, and put Tuesday back afterwards:
// Thursday itself comes with the clock: concrete_live.js runs the pour from 04:30 to noon and leaves the finished slab behind.
//   concrete-test  'test-truck'    slump, air, temperature and ticket of truck 7          concrete_test.js
//   concrete-pump  'place-pour14'  hose, heaps, vibrators and cold joints on the L6 deck   concrete_pour.js
//   power-trowel   'finish'        bull float, float, trowel, cure and saw cuts             concrete_finish.js
// sim.concrete = { rig, stage 'tuesday' | 'pour' | 'done', setStage(name), station, live } · emits concrete:stage {stage}
import * as THREE from '../../vendor/three.js';
import { LEVELS } from '../config.js';
import { createRig } from './concrete_rig.js';
import { buildCorner, NOTES, people, DEFICIENCIES } from './concrete_yard.js';
import { createPour } from './concrete_pour.js';
import { createTest } from './concrete_test.js';
import { createFinish } from './concrete_finish.js';
import { createLive } from './concrete_live.js';
export { DEFICIENCIES };

const FLAT = { metal: 'paint', plastic: 'paint', lumber: 'paint', galv: 'paint', rubber: 'paint', fabric: 'paint', ply: 'paint' }, CSS_ID = 'css-concrete'; let C = null;
export default {
  id: 'concrete',
  init(sim) {
    sim.zones.define({ id: 'concrete', name: 'Pump and testing', blurb: 'Two days before pour 14', exterior: true, lazy: false, drawDistance: 120, chunk: [Infinity, Infinity], ambience: 'yard', light: { exposure: 1, hemi: 1, sun: 1 }, bounds: { min: [-34, -1, 60], max: [-10.5, 9, 70] }, build(k) { const buf = k._buf.bind(k); k._buf = (mat, x, z, cast, shell) => buf(FLAT[mat] || mat, x, z, true, shell); C = create(sim, k); C.rig.setStage('tuesday'); } });
  },
  fixed(dt) { C?.fixed(dt); },
  update(dt) { C?.update(dt); },
};

function create(sim, k) {
  if (!document.getElementById(CSS_ID)) document.head.append(sim.ui.h('style', { id: CSS_ID }, CSS));
  const rig = createRig(sim), api = sim.concrete = { rig, stage: 'tuesday', station: null, parked: [], live: null, setStage }; let active = null, live = null;
  // For the practice seats. 'pour': the south road is closed for trucks and Tuesday's crew is off the deck. 'tuesday' gives the site back, as the clock has it
  function setStage(name) {
    const on = name === 'pour', T = sim.traffic; if (live.seat === on) return; live.seat = on; if (T && (on || T.task === 'concrete')) T.task = on ? 'concrete' : null; if (!on) { sim.pour14?.reset?.(); live.home(); return; }
    live.clear(); live.ground(true); api.stage = name; sim.zones.get('l6') && sim.zones.ensure('l6'); sim.pour14?.prepare?.(); live.people(name, true);
    sim.bus.emit('concrete:stage', { stage: name });
  }
  const parts = { sim, rig, api, k, THREE }; buildCorner(k, sim, rig, api); people(k, sim);
  const pour = createPour(parts), test = createTest(parts), finish = createFinish(parts); for (const m of [test, pour, finish]) if (m) sim.machines.add(m.machine); const jobs = [pour, test, finish].filter(Boolean); api._jobs = { pour, test, finish };
  for (const n of NOTES) k.interact({ icon: 'clipboard', ...n, r: n.r ?? 2.4, use(s) { for (const t of n.learn || []) s.score?.learn?.(t); n.use ? n.use(s) : s.ui.modal({ kicker: n.kicker, title: n.title, body: n.body || n.text }); } });
  for (const d of DEFICIENCIES) k.deficiency({ ...d });
  // the other way to the remote: on the deck itself
  sim.interact.add({ id: 'concrete-deck-remote', at: [32.4, LEVELS.l6.y + 1.05, 31.6], r: 2.4, get label() { return api.stage === 'tuesday' ? 'Try the pump remote for Thursday' : 'Try the pump remote'; }, icon: 'crane', when: () => !sim.machines.active, use: () => sim.machines.impl?.open?.('concrete-pump') });
  // what you hear in the corner: the drum turning, and water when he rinses
  let hum = null, rinse = null, broke = false; const at = [-20, 1.6, 62.9];
  function noise() { const p = sim.player.pos, near = api.stage !== 'pour' && Math.hypot(p.x - at[0], p.z - at[2]) < 48; if (near && !hum) { hum = sim.audio?.loop?.('mixer-truck', { pos: at, volume: .3 }); rinse = sim.audio?.loop?.('spray', { pos: at, volume: 0 }); } else if (!near && hum) { hum.stop?.(); rinse?.stop?.(); hum = rinse = null; } rinse?.set?.({ volume: rig.wet ? .3 : 0 }); }
  live = api.live = createLive({ sim, rig, api, k, pour });
  return { rig, fixed(dt) { active = jobs.find((j) => j.machine === sim.machines.active); active?.fixed?.(dt); }, update(dt) { rig.update(dt); active?.update?.(dt); if (active && active !== test) { const z = sim.zones.get('l6'); if (z?.built) z.detail.visible = active === pour; } if (!broke) try { live.update(dt); } catch (e) { broke = true; sim.fault('pour 14', e); } noise(); rig.mud.flush(); } };
}
const CSS = `
.con-plan{background:#fffdf6;border:2px solid var(--ink);border-radius:4px;display:block;width:118px;height:206px}
.con-key{background:var(--paper);border:2px solid var(--ink);border-radius:4px;padding:3px 7px;font:600 13px/1.25 var(--body);max-width:118px}
.con-fin{height:118px}
@media (orientation:landscape){.con-plan{width:96px;height:168px}.con-fin{height:96px}}
`;
