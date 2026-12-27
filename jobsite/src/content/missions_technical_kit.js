// Writing kit for the VDC and scheduler missions: short forms for steps and conversations, places to stand, and the people who walk on for a scene.
// A conversation is written as { nodeId: ['what they say', ['player line', 'nextNode', { best, team: 1, learn, flag: ['name', value], when }], ...] }. No options means the talk ends there.
import { GRADE } from '../config.js';
const G = GRADE, KPI = ['safety', 'quality', 'schedule', 'cost', 'team'];

// Feet positions on finished walking routes. tests/missions_technical.play.mjs walks a flood over every level to prove that each one can be reached.
export const AT = {
  crane: [60, G, 24.5], entrance: [43, G, 39.4], office: [82, .45, 52], laydown: [28.2, G, 57.5],
  b1Elec: [24.6, -4.5, 26.9], b1Plant: [27, -4.5, 11.55], l1Lobby: [42.9, 0, 24.45], l1Mri: [46.65, 0, 23.6],
  l2Or4: [27, 4.5, 11.55], l2South: [40, 4.5, 24.45], l3North: [20, 9, 11.55], l3Above: [30, 9, 11.55], l3West: [7.35, 9, 13], l3South: [36, 9, 24.45],
  l4: [14, 13.5, 11.55], l4Clash: [30, 13.5, 11.55], l4East: [40, 13.5, 11.55], l4Glass: [29.4, 13.5, 31.5], l5: [20, 18, 11.55], l6Core: [24.4, 22.5, 24.6], l6Pour: [31, 22.5, 28], l6North: [38.4, 22.2, 4.6],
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
// choose({ title, who }, 'the situation', ['what you do', 'what happens', { safety: 2, best: true, flag: 'name' }], ...)
export const choose = (head, text, ...options) => ({ type: 'choice', ...head, text, options: options.map(([t, say, o = {}]) => { const { best, flag, ...fx } = o; return { t, say, fx, ...(best ? { best: true } : {}), ...(flag ? { flag: 'mt_' + flag } : {}) }; }) });

// ---- conversations --------------------------------------------------------------------------------------------------------------------------
// The runner shuffles choices, the talk sheet does not. So the order of answers is turned here, always the same way for the same line.
const turn = (id, list, say) => { let h = 7; for (const c of id + say) h = (h * 31 + c.charCodeAt(0)) >>> 0; const n = list.length, k = n ? (h >>> 5) % n : 0; return [...list.slice(k), ...list.slice(0, k)]; };
export function dialogue(nodes) {
  const out = {};
  for (const [id, [say, ...options]] of Object.entries(nodes)) out[id] = { say, options: turn(id, options, say).map(([t, to = 'end', o = {}]) => {
    const { best, learn, flag, when } = o, fx = {}, q = { t, to }; for (const k of KPI) if (o[k]) fx[k] = o[k];
    if (Object.keys(fx).length) q.fx = fx; if (best) q.best = true; if (learn) q.learn = learn; if (when) q.when = when; if (flag) { q.flag = 'mt_' + flag[0]; q.value = flag[1] ?? 1; } return q;
  }) };
  return { start: Object.keys(nodes)[0], nodes: out };
}
export const flagIs = (name, value = 1) => (sim) => sim.state.get('flags.mt_' + name) === value;
export const flagNot = (name, value = 1) => (sim) => sim.state.get('flags.mt_' + name) !== value;

// Typewriter apostrophes are easy to write and ugly to read. Ids and stage directions stay as they are.
const PROSE = new Set(['say', 't', 'text', 'title', 'brief', 'debrief', 'hint', 'who', 'q', 'why', 'options', 'steps', 'nodes', 'summary', 'body', 'h', 'p', 'list', 'watchFor']);
export function tidy(v) {
  if (typeof v === 'string') return v.replace(/'/g, '\u2019'); if (Array.isArray(v)) return v.map(tidy); if (!v || typeof v !== 'object') return v;
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, PROSE.has(k) || (x && typeof x === 'object' && !Array.isArray(x) && k !== 'stage' && k !== 'fx') ? tidy(x) : x]));
}

// ---- people ---------------------------------------------------------------------------------------------------------------------------------
// The leads belong to characters/crew.js. If that module is missing, these stand in so that every mission still has its people.
export const CAST = [
  { id: 'owner-ruth', name: 'Ruth Calloway', trade: 'owner', role: 'Project director', company: 'Riverbend Health Authority', at: [45.6, G, 40.3], yaw: 160, anim: 'idle', look: { hat: '#1d1f21', vest: 'lime', gender: 'f', age: 57 }, talkLine: 'I read every page. People keep forgetting that.' },
  { id: 'pm-dana', name: 'Dana Whitlock', trade: 'gc', role: 'Project manager', at: [47.4, G, 40.1], yaw: 190, anim: 'tablet', look: { hat: '#ffffff', vest: 'lime', gender: 'f', age: 46 }, talkLine: 'Give me the number first. Then the story.' },
  { id: 'glaze-ana', name: 'Ana Duarte', trade: 'curtain-wall', role: 'Glazing foreperson', at: [28.4, 13.5, 32.8], yaw: 200, anim: 'tablet', look: { hat: '#8b9095', vest: 'orange', gender: 'f', age: 39 }, talkLine: 'Eleven glaziers, four anchors, no glass. Ask me how my week is.' },
];
export function fillCast(sim) { for (const p of CAST) if (!sim.npc.get(p.id)) sim.npc.spawn({ ...p, look: { ...p.look }, standIn: true }); }

// ---- staging --------------------------------------------------------------------------------------------------------------------------------
// A step may carry stage: { npcId: [x, y, z, yaw, anim] }. While that mission runs, the person is there from that step on. Afterwards everybody goes back.
export function createStage(sim, missions) {
  const mine = new Map(missions.map((m) => [m.id, m])), home = new Map(), now = new Map(); let key = '', wait = 0;
  // A person only shows on the floor they belong to, so somebody who changes floors changes zone as well
  const place = (n, x, y, z) => { n.dest = null; n.pos.set(x, y, z); n.zone = sim.zones.at(n.pos)?.id ?? n.zone; n.zoneOf = undefined; n.settled = false; if (n.person) n.person.speed = 0; };
  function put(id, [x, y, z, yaw, anim = 'idle']) {
    const n = sim.npc.get(id); if (!n || n.gone) return false; if (!home.has(id)) home.set(id, { pos: [n.pos.x, n.pos.y, n.pos.z], yaw: n.yaw, anim: n.anim, path: n.path, zone: n.zone, dest: n.dest });
    n.path = null; const land = () => { if (yaw != null) n.yaw = yaw; n.anim = anim; }, d = Math.hypot(n.pos.x - x, n.pos.z - z);
    if (Math.abs(n.pos.y - y) < 1 && d > .4 && d < 14 && sim.player.pos.distanceTo(n.pos) < 30 && sim.npc.impl?.walkTo) sim.npc.impl.walkTo(id, [x, y, z], anim, land); else { place(n, x, y, z); land(); }
    return true;
  }
  function restore(id) { const h = home.get(id), n = sim.npc.get(id); home.delete(id); now.delete(id); if (!h || !n) return; place(n, ...h.pos); n.zone = h.zone; n.yaw = h.yaw; n.anim = h.anim; n.path = h.path; }
  return {
    get size() { return home.size; },
    update(dt) {
      wait -= dt; if (wait > 0) return; wait = .3; const a = sim.missions.impl?.active, m = a && mine.get(a.id), k = m ? a.id + ':' + a.index : ''; if (k === key && (!m || [...now.values()].every((v) => v.done))) return; key = k;
      const want = {}; if (m) for (let i = 0; i <= Math.min(a.index, m.steps.length - 1); i++) Object.assign(want, m.steps[i].stage || {});
      for (const id of [...home.keys()]) if (!want[id]) restore(id);
      for (const id in want) { const s = String(want[id]), v = now.get(id); if (v?.done && v.s === s) continue; now.set(id, { s, done: put(id, want[id]) }); } // somebody whose floor is not built yet arrives when it is
    },
  };
}
