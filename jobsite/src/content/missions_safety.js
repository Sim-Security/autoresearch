// Safety and quality missions: eight days as HSE coordinator, eight as Quality coordinator, easy to hard.
// The writing lives in missions_safety_hse.js and missions_safety_qc.js, what they teach in missions_safety_learn.js.
// This file hands them to the game and puts the right people in the right place while one of them is running.
import { GRADE as G, LEVELS } from '../config.js';
import { HSE } from './missions_safety_hse.js';
import { QC } from './missions_safety_qc.js';
import { registerLearning } from './missions_safety_learn.js';

// Typewriter apostrophes are easy to write and ugly to read
const curl = (v) => (typeof v === 'string' ? v.replace(/'/g, '\u2019') : Array.isArray(v) ? v.map(curl) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, curl(x)])) : v);
const nodes = (def) => ({ start: Object.keys(def)[0], nodes: Object.fromEntries(Object.entries(def).map(([id, [say, ...options]]) => [id, { say, options: options.map(([t, to = 'end', extra]) => ({ t, to, ...extra })), ...(options.length ? {} : { end: true }) }])) });
// Interiors are built when somebody walks in. This says on which floor to look for a person or a finding whose id does not tell.
const FLOOR = { 'qc-lena': 'l1', 'arch-tomas': 'l1', 'paint-dee': 'l1', 'mill-saoirse': 'l1', 'asuper-noor': 'l2', 'icp-helen': 'l2', 'medgas-eli': 'l2', 'dry-tasha': 'l3', 'lv-kim': 'l3', 'insp-carl': 'l3', 'plumb-rosa': 'l3', 'super-ray': 'l4', 'struct-wes': 'l5', 'fire-ola': 'l5', 'form-luis': 'l6', 'rebar-kofi': 'l6' };
const floorOf = (id = '') => FLOOR[id] || /^(l[1-6]|b1)-/.exec(id)?.[1];
const steps = (list) => list.map((s) => { const zone = s.zone || floorOf(s.npc || s.interact || (s.ids || []).find((id) => floorOf(id))); return zone ? { ...s, zone } : s; });
const withRole = (role) => ({ talk, stage, minutes, ...m }) => ({ role, ...m, steps: steps(m.steps) });
export const MISSIONS = [...HSE.map(withRole('hse')), ...QC.map(withRole('qaqc'))].map(curl);
export const TALKS = Object.fromEntries([...HSE, ...QC].flatMap((m) => Object.entries(m.talk || {}).map(([id, d]) => [id, curl(nodes(d))])));
const STAGE = new Map([...HSE, ...QC].filter((m) => m.stage).map((m) => [m.id, m.stage]));

// These people exist only in our stories. They stay out of sight until their mission calls them.
export const EXTRAS = [
  { id: 'ms-theo', name: 'Theo Baptiste', trade: 'plumbing', role: 'New helper', company: 'Northfork Mechanical', at: [73.7, G, 62.9], yaw: 140, anim: 'idle', ppe: { glasses: false }, look: { gender: 'm', skin: 3, age: 20, hat: '#1f5c9e' } },
  { id: 'ms-priyanka', name: 'Priyanka Das', trade: 'labour', role: 'Labourer', company: 'Kestrel Vale Constructors', at: [22.6, G, 38.9], yaw: -90, anim: 'idle', look: { gender: 'f', skin: 3, age: 28 } },
  { id: 'ms-devon', name: 'Devon Price', trade: 'formwork', role: 'Second-year apprentice', company: 'Stonepath Concrete', at: [21.5, LEVELS.l5.y, 29.7], yaw: 180, anim: 'idle', look: { gender: 'm', skin: 1, age: 21 } },
];
// Leads who belong to other modules. If nobody has put them on site, these stand in so that every mission can be played.
export const STAND_INS = [
  { id: 'hse-ife', name: 'Ife Adeyemi', trade: 'gc', role: 'HSE coordinator', company: 'Kestrel Vale Constructors', at: [44.4, G, 38.9], yaw: 180, anim: 'tablet', look: { hat: '#1e8f4e', gender: 'f', skin: 4, age: 41 }, talkLine: 'What could hurt you here? Ask it before the job does.' },
  { id: 'firstaid-omar', name: 'Omar Reyes', trade: 'gc', role: 'First aid and gate', company: 'Kestrel Vale Constructors', at: [70.5, G, 64.95], yaw: 200, anim: 'tablet', look: { hat: '#1e8f4e', gender: 'm', skin: 2, age: 45 }, talkLine: 'Sign in first. I like to know who I am looking for.' },
  { id: 'civil-hank', name: 'Hank Moreau', trade: 'earthworks', role: 'Earthworks foreperson', company: 'Deepcut Civil', at: [-5.4, G, 7.0], yaw: -60, anim: 'point', look: { gender: 'm', skin: 0, age: 58, beard: 1 }, talkLine: 'The hole is where I left it. I check anyway.' },
];

// stage cues: [{ from: step index, who: { npcId: [x, y, z, yaw, anim, { follow: true }] } }]. Everybody goes home when the mission ends or is put aside.
function createStage(sim) {
  const home = new Map(); let key = '', wait = 0, want = {};
  const flat = (a, b) => Math.hypot(a.x - b[0], a.z - b[2]);
  for (const e of ['mission:start', 'mission:step']) sim.bus.on(e, (p) => show(p?.id, p?.index | 0)); // before the runner starts to look for the next person
  for (const e of ['mission:done', 'mission:leave']) sim.bus.on(e, () => show());
  const show = (id, step) => { const k = id && STAGE.has(id) ? id + ':' + step : ''; if (k !== key) { key = k; wait = 0; apply(k ? STAGE.get(id) : [], step); } };
  function remember(n) { if (!home.has(n.id)) home.set(n.id, { at: [n.pos.x, n.pos.y, n.pos.z], yaw: n.yaw, anim: n.anim, path: n.path, zone: n.zone, hidden: n.hidden }); }
  function place(n, [x, y, z, yaw = n.yaw, anim = 'idle']) { n.dest = null; n.pos.set(x, y, z); n.yaw = yaw; n.anim = anim; n.settled = false; n.zoneOf = undefined; if (n.person) n.person.speed = 0; }
  function sendHome(id) { const n = sim.npc.get(id), h = home.get(id); home.delete(id); if (!n || !h) return; n.path = h.path; n.zone = h.zone; n.hidden = h.hidden; place(n, [...h.at, h.yaw, h.anim]); }
  function apply(cues, step) {
    want = { ...(cues.filter((c) => c.from <= step).pop()?.who || {}) }; for (const id of [...home.keys()]) if (!want[id]) sendHome(id);
    for (const id of Object.keys(want)) {
      const n = sim.npc.get(id); if (!n) continue; remember(n); const spot = want[id], follow = spot[5]?.follow, was = n.hidden; n.path = null; n.zone = undefined; n.hidden = false;
      if (follow && !was && flat(n.pos, [sim.player.pos.x, 0, sim.player.pos.z]) < 25) { n.zoneOf = undefined; continue; } // comes along, see update
      const close = !was && Math.abs(n.pos.y - spot[1]) < 1 && flat(n.pos, spot) < 14; if (flat(n.pos, spot) < .4 && Math.abs(n.pos.y - spot[1]) < 1) { n.yaw = spot[3] ?? n.yaw; n.anim = spot[4] || 'idle'; n.zoneOf = undefined; } else if (close && sim.npc.impl?.walkTo) sim.npc.impl.walkTo(id, spot.slice(0, 3), spot[4] || 'idle', () => { n.yaw = spot[3] ?? n.yaw; }); else place(n, spot);
    }
  }
  return {
    get moved() { return [...home.keys()]; },
    update(dt) {
      wait -= dt; if (wait > 0 || !key) return; wait = .3;
      // A follower keeps three steps behind you, and is simply there if you got away (stairs, the map)
      const p = sim.player.pos; for (const id in want) { const spot = want[id]; if (!spot[5]?.follow) continue; const n = sim.npc.get(id); if (!n || sim.npc.impl?.talking) continue; const d = flat(n.pos, [p.x, 0, p.z]), there = flat(p, spot) < 9 && Math.abs(p.y - spot[1]) < 2;
        if (there) { if (flat(n.pos, spot) > 16 || Math.abs(n.pos.y - spot[1]) > 1) place(n, spot); else if (flat(n.pos, spot) > .6) sim.npc.impl?.walkTo(id, spot.slice(0, 3), 'idle', () => { n.yaw = spot[3] ?? n.yaw; }); }
        else if (d > 3.4 && d < 30 && Math.abs(n.pos.y - p.y) < 1.2) { const f = sim.player.forward, l = Math.hypot(f.x, f.z) || 1; sim.npc.impl?.walkTo(id, [p.x - f.x / l * 1.9, p.y, p.z - f.z / l * 1.9], 'idle'); } }
    },
  };
}

let stage = null;
export default {
  id: 'missions-safety',
  init(sim) {
    registerLearning(sim.knowledge);
    for (const [id, d] of Object.entries(TALKS)) sim.npc.addDialogue(id, d);
    for (const p of EXTRAS) if (!sim.npc.get(p.id)) sim.npc.spawn({ ...p, hidden: true });
    for (const m of MISSIONS) sim.missions.add(m);
    sim.bus.on('boot:ready', () => { for (const p of STAND_INS) if (!sim.npc.get(p.id)) sim.npc.spawn({ ...p, standIn: true }); }); // after every other module had its say
    stage = createStage(sim);
  },
  update(dt) { stage?.update(dt); },
};
