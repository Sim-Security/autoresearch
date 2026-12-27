// Small writing kit for the field missions: short forms for steps and conversations, checked places to stand, and the people who walk on for a scene.
// A conversation is written as { nodeId: ['what they say', ['player line', 'nextNode', { best, team: 1, flag: ['name', 'value'], learn, when }], ...] }.
import { GRADE } from '../config.js';
const G = GRADE, KPI = ['safety', 'quality', 'schedule', 'cost', 'team'];

// Feet positions, all standable and connected on foot (tests/missions_field.play.mjs floods every level to prove it).
export const AT = {
  gate: [71.2, G, 67.2], crane: [60, G, 24.5], entrance: [43, G, 39.4], hoist: [21.6, G, 38.7], gateA: [-1.4, G, 69.6], laydown: [28.2, G, 57.5],
  b1: [27, -4.5, 11.55], b1South: [30, -4.5, 24.45],
  l1: [30, 0, 11.55], l1Aisle: [23.2, 0, 7.6], l1South: [30, 0, 24.45], l1Lobby: [42.9, 0, 24.45],
  l2: [9, 4.5, 11.55], l2Rec: [40, 4.5, 24.45],
  l3: [20, 9, 11.55], l3West: [7.35, 9, 13], l3South: [36, 9, 24.45], l3East: [40, 9, 11.55],
  l4: [14, 13.5, 11.55], l4Clash: [30, 13.5, 11.55], l4South: [20, 13.5, 24.45], l4Glass: [29.4, 13.5, 31.5],
  l5: [20, 18, 11.55], l5South: [30, 18, 24.45], l6: [18, 22.5, 11.55], l6Pour: [31, 22.5, 28],
};

// ---- steps ----------------------------------------------------------------------------------------------------------------------------------
export const go = (text, at, hint, o) => ({ type: 'goto', text, at, r: 3.5, hint, ...o });
export const talk = (npc, dialogue, text, o) => ({ type: 'talk', npc, dialogue, text, ...o });
export const look = (text, ids, need = 1, o) => ({ type: 'inspect', text, ids, need, ...o });
export const use = (interact, text, o) => ({ type: 'use', interact, text, ...o });
export const app = (id, task, text, o) => ({ type: 'app', app: id, task, text, ...o });
export const drive = (machine, task, text, o) => ({ type: 'machine', machine, task, text, ...o });
export const note = (title, text, o) => ({ type: 'note', title, text, ...o });
export const quiz = (text, ...ids) => ({ type: 'quiz', text, ids });
// options: ['what you do', 'what happens', { safety: 2, best: true }]
export const choose = (text, who, ...options) => ({ type: 'choice', text, who, options: options.map(([t, say, o = {}]) => { const { best, ...fx } = o; return { t, say, fx, ...(best ? { best: true } : {}) }; }) });

// ---- conversations --------------------------------------------------------------------------------------------------------------------------
export function dialogue(nodes) {
  const out = {};
  for (const [id, [say, ...options]] of Object.entries(nodes)) out[id] = { say, options: options.map(([t, to = 'end', o = {}]) => {
    const { best, learn, flag, when, ...rest } = o, fx = {}, q = { t, to }; for (const k of KPI) if (rest[k]) fx[k] = rest[k];
    if (Object.keys(fx).length) q.fx = fx; if (best) q.best = true; if (learn) q.learn = learn; if (when) q.when = when; if (flag) { q.flag = 'mf_' + flag[0]; q.value = flag[1]; } return q;
  }), ...(options.length ? {} : { end: true }) };
  return { start: Object.keys(nodes)[0], nodes: out };
}
export const flagIs = (name, ...values) => (sim) => values.includes(sim.state.get('flags.mf_' + name));

// Typewriter apostrophes are fine to write and ugly to read.
export function tidy(v) { if (typeof v === 'string') return v.replace(/'/g, '\u2019'); if (Array.isArray(v)) return v.map(tidy); if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, ['say', 't', 'text', 'title', 'brief', 'debrief', 'hint', 'who', 'q', 'why', 'options', 'steps', 'nodes', 'summary', 'body', 'h', 'p', 'list', 'watchFor'].includes(k) || (typeof x === 'object' && x && !Array.isArray(x) && k !== 'stage') ? tidy(x) : x])); return v; }

// ---- people ---------------------------------------------------------------------------------------------------------------------------------
// The leads belong to characters/crew.js. If that module is not there yet, these stand in so every mission can still be played.
export const CAST = [
  { id: 'firstaid-omar', name: 'Omar Reyes', trade: 'gc', role: 'First aid and gate', at: [72.9, G, 65.6], yaw: 150, anim: 'tablet', look: { hat: '#1e8f4e', vest: 'lime', gender: 'm' }, talkLine: 'Sign in first. I like to know who I am looking for.' },
  { id: 'owner-ruth', name: 'Ruth Calloway', trade: 'owner', role: 'Project director', company: 'Riverbend Health Authority', at: [45.6, G, 40.3], yaw: 160, anim: 'idle', look: { hat: '#1d1f21', vest: 'lime', gender: 'f', age: 57 }, talkLine: 'I read every page. People keep forgetting that.' },
  { id: 'pm-dana', name: 'Dana Whitlock', trade: 'gc', role: 'Project manager', at: [47.4, G, 40.1], yaw: 190, anim: 'tablet', look: { hat: '#ffffff', vest: 'lime', gender: 'f', age: 46 }, talkLine: 'Give me the number first. Then the story.' },
  { id: 'glaze-ana', name: 'Ana Duarte', trade: 'curtain-wall', role: 'Glazing foreperson', at: [28.4, 13.5, 32.8], yaw: 200, anim: 'tablet', look: { hat: '#8b9095', vest: 'orange', gender: 'f', age: 39 }, talkLine: 'Eleven glaziers, four anchors, no glass. Ask me how my week is.' },
];
export function fillCast(sim) { for (const p of CAST) if (!sim.npc.get(p.id)) sim.npc.spawn({ ...p, standIn: true }); }

// ---- staging --------------------------------------------------------------------------------------------------------------------------------
// A step may carry stage: { npcId: [x, y, z, yaw, anim] }. People walk there when the player could see them, otherwise they are simply there. Everybody goes back afterwards.
export function createStage(sim, missions) {
  const home = new Map(), set = new Map(); let key = '', wait = 0;
  const near = (n, at) => Math.abs(n.pos.y - at[1]) < 1 && Math.hypot(n.pos.x - at[0], n.pos.z - at[2]) < 14 && sim.player.pos.distanceTo(n.pos) < 30;
  function put(id, spot) {
    const n = sim.npc.get(id); if (!n) return false; const [x, y, z, yaw = n.yaw, anim = 'idle'] = spot;
    if (!home.has(id)) home.set(id, { spot: [n.pos.x, n.pos.y, n.pos.z, n.yaw, n.anim], path: n.path });
    n.path = null; const land = () => { n.yaw = yaw; n.anim = anim; };
    if (near(n, spot) && sim.npc.impl?.walkTo) sim.npc.impl.walkTo(id, [x, y, z], anim, land); else { n.dest = null; n.pos.set(x, y, z); n.settled = false; n.zoneOf = undefined; if (n.person) n.person.speed = 0; land(); }
    return true;
  }
  function restore(id) { const h = home.get(id), n = sim.npc.get(id); home.delete(id); set.delete(id); if (!h || !n) return; n.dest = null; n.pos.set(...h.spot.slice(0, 3)); n.yaw = h.spot[3]; n.anim = h.spot[4]; n.path = h.path; n.settled = false; n.zoneOf = undefined; }
  return {
    get size() { return home.size; },
    update(dt) {
      wait -= dt; if (wait > 0) return; wait = .3; const all = sim.state.get('missions') || {}; let m = null, step = 0;
      for (const q of missions) if (all[q.id]?.status === 'active') { m = q; step = all[q.id].step | 0; break; }
      const k = m ? m.id + ':' + step : ''; if (k === key && !set.size) return; const want = {};
      if (m) for (let i = 0; i <= Math.min(step, m.steps.length - 1); i++) Object.assign(want, m.steps[i].stage || {});
      if (k !== key) { key = k; for (const id of [...home.keys()]) if (!want[id]) restore(id); for (const id in want) { const s = String(want[id]); if (set.get(id) !== s && home.get(id)?.now !== s) set.set(id, s); } }
      for (const [id, s] of set) if (put(id, want[id] || [])) { home.get(id).now = s; set.delete(id); } // someone on a floor that is not built yet arrives when it is
    },
  };
}
