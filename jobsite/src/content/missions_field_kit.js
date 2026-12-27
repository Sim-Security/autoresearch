// Small writing kit for the field missions: short forms for steps and conversations, checked places to stand, and the people who walk on for a scene.
// A conversation is written as { nodeId: ['what they say', ['player line', 'nextNode', { best, team: 1, flag: ['name', 'value'], learn, when }], ...] }.
import { GRADE } from '../config.js';
const G = GRADE, KPI = ['safety', 'quality', 'schedule', 'cost', 'team'];

// Feet positions, all standable and connected on foot (tests/missions_field.play.mjs floods every level to prove it).
export const AT = {
  gate: [71.2, G, 67.2], crane: [60, G, 24.5], entrance: [43, G, 39.4], hoist: [21.6, G, 38.7], gateA: [-1.4, G, 69.6], laydown: [28.2, G, 57.5],
  b1: [27, -4.5, 11.55], b1South: [30, -4.5, 24.45],
  l1: [30, 0, 11.55], l1Aisle: [21, 0, 4.9], l1South: [30, 0, 24.45], l1Lobby: [42.9, 0, 24.45],
  l2: [9, 4.5, 11.55], l2Rec: [40, 4.5, 24.45],
  l3: [20, 9, 11.55], l3West: [7.35, 9, 13], l3South: [36, 9, 24.45], l3East: [40, 9, 11.55],
  l4: [14, 13.5, 11.55], l4Clash: [30, 13.5, 11.55], l4South: [20, 13.5, 24.45], l4Glass: [29.4, 13.5, 31.5],
  l5: [20, 18, 11.55], l5South: [30, 18, 24.45], l6: [18, 22.5, 11.55], l6Pour: [31, 22.5, 28],
};

// ---- steps ----------------------------------------------------------------------------------------------------------------------------------
export const go = (text, at, hint, o) => ({ type: 'goto', text, at, r: 3.5, hint, ...o });
// Everybody's own floor: a floor is only built when it is needed, and this says which one to build to find them.
const FLOOR = { b1: 'cx-anya sched-grace', l1: 'qc-lena', l2: 'asuper-noor hvac-ben', l3: 'dry-tasha plumb-rosa fc-mateo insp-carl lv-kim l3-boarder-a', l4: 'super-ray spr-pete l4-tin-b me-coord-viktor', l5: 'fire-ola layout-bea struct-wes lab-queenie', l6: 'rig-tess form-luis rebar-kofi l6-plumb' };
const floorOf = (npc) => Object.keys(FLOOR).find((z) => FLOOR[z].split(' ').includes(npc));
export const talk = (npc, dialogue, text, o) => ({ type: 'talk', npc, dialogue, text, ...(floorOf(npc) ? { zone: floorOf(npc) } : {}), ...o });
export const look = (text, ids, need = 1, o) => ({ type: 'inspect', text, ids, need, ...o });
export const use = (interact, text, o) => ({ type: 'use', interact, text, ...o });
export const app = (id, task, text, o) => ({ type: 'app', app: id, task, text, ...o });
export const drive = (machine, task, text, o) => ({ type: 'machine', machine, task, text, ...o });
// who: an npc id, or 'npc-id|Title'. A time in a title moves the clock on to it.
const from = (who) => { const [a, b] = who.includes('|') ? who.split('|') : [null, who], t = b.match(/\b\d\d:\d\d\b/); return { ...(a ? { who: a } : {}), title: b, ...(t ? { time: t[0] } : {}) }; };
export const note = (who, text, o) => ({ type: 'note', ...from(who), text, ...o });
export const quiz = (text, ...ids) => ({ type: 'quiz', text, ids });
// options: ['what you do', 'what happens', { safety: 2, best: true }]
export const choose = (text, who, ...options) => ({ type: 'choice', ...from(who), text, options: options.map(([t, say, o = {}]) => { const { best, ...fx } = o; return { t, say, fx, ...(best ? { best: true } : {}) }; }) });

// ---- conversations --------------------------------------------------------------------------------------------------------------------------
export function dialogue(nodes) {
  const out = {};
  for (const [id, [say, ...options]] of Object.entries(nodes)) out[id] = { say, options: options.map(([t, to = 'end', o = {}]) => {
    const { best, learn, flag, when, ...rest } = o, fx = {}, q = { t, to }; for (const k of KPI) if (rest[k]) fx[k] = rest[k];
    if (Object.keys(fx).length) q.fx = fx; if (best) q.best = true; if (learn) q.learn = learn; if (when) q.when = when; if (flag) { q.flag = 'mf_' + flag[0]; q.value = flag[1]; } return q;
  }), ...(options.length ? {} : { end: true }) };
  return { start: Object.keys(nodes)[0], nodes: out };
}

// Typewriter apostrophes are fine to write and ugly to read.
export function tidy(v) { if (typeof v === 'string') return v.replace(/'/g, '\u2019'); if (Array.isArray(v)) return v.map(tidy); if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, ['say', 't', 'text', 'title', 'brief', 'debrief', 'hint', 'q', 'why', 'options', 'steps', 'nodes', 'summary', 'body', 'h', 'p', 'list', 'watchFor'].includes(k) || (typeof x === 'object' && x && !Array.isArray(x) && k !== 'stage') ? tidy(x) : x])); return v; }

// ---- people ---------------------------------------------------------------------------------------------------------------------------------
// The leads belong to characters/crew.js. If that module is not there yet, these stand in so every mission can still be played.
export const CAST = [
  { id: 'firstaid-omar', name: 'Omar Reyes', trade: 'gc', role: 'First aid and gate', at: [72.6, G, 68.9], yaw: 90, anim: 'idle', look: { hat: '#1e8f4e', vest: 'lime', gender: 'm' }, talkLine: 'Sign in first. I like to know who I am looking for.' },
  { id: 'owner-ruth', name: 'Ruth Calloway', trade: 'owner', role: 'Project director', company: 'Riverbend Health Authority', at: [45.6, G, 40.3], yaw: 160, anim: 'idle', look: { hat: '#1d1f21', vest: 'lime', gender: 'f', age: 57 }, talkLine: 'I read every page. People keep forgetting that.' },
  { id: 'pm-dana', name: 'Dana Whitlock', trade: 'gc', role: 'Project manager', at: [47.4, G, 40.1], yaw: 190, anim: 'tablet', look: { hat: '#ffffff', vest: 'lime', gender: 'f', age: 46 }, talkLine: 'Give me the number first. Then the story.' },
  { id: 'glaze-ana', name: 'Ana Duarte', trade: 'curtain-wall', role: 'Glazing foreperson', at: [28.4, 13.5, 32.8], yaw: 200, anim: 'tablet', look: { hat: '#8b9095', vest: 'orange', gender: 'f', age: 39 }, talkLine: 'Eleven glaziers, four anchors, no glass. Ask me how my week is.' },
];
export function fillCast(sim) { for (const p of CAST) if (!sim.npc.get(p.id)) sim.npc.spawn({ ...p, standIn: true }); }

// ---- staging --------------------------------------------------------------------------------------------------------------------------------
// A step may carry stage: { npcId: [x, y, z, yaw, anim] } or { npcId: null } for somebody who has left. Stages add up from step to step.
// Nobody pops in or out while the player is looking: a short way is walked, a long way waits until the player turns or moves on. Afterwards everybody goes back.
export function createStage(sim, missions) {
  const home = new Map(), want = new Map(); let key = '', wait = 0;
  const seen = (at) => { if (sim.ui.openApp) return false; /* the tablet covers the view */ const p = sim.player.pos, dx = at.x - p.x, dz = at.z - p.z, d = Math.hypot(dx, dz), f = sim.player.forward; return Math.abs(at.y - p.y) < 3 && d < 30 && (d < 2.5 || (dx * f.x + dz * f.z) / d > .3); };
  function put(id, spot) { // true when it is done
    const n = sim.npc.get(id); if (!n) return false; // on a floor that is not built yet
    const from = seen(n.pos) && !n.hidden; if (!home.has(id)) home.set(id, { spot: [n.pos.x, n.pos.y, n.pos.z, n.yaw, n.anim], path: n.path || null });
    if (!spot) { if (from) return false; n.hidden = true; return true; }
    const [x, y, z, yaw = n.yaw, anim = 'idle'] = spot, land = () => { n.yaw = yaw; n.anim = anim; }, far = Math.hypot(n.pos.x - x, n.pos.z - z);
    if (from && far < 14 && Math.abs(n.pos.y - y) < 1 && sim.npc.impl?.walkTo) { n.path = null; sim.npc.impl.walkTo(n.key || id, [x, y, z], anim, land); return true; }
    if ((from || seen({ x, y, z })) && far > .5) return false;
    n.path = null; n.dest = null; n.hidden = false; n.pos.set(x, y, z); n.settled = false; n.zoneOf = undefined; if (n.person) n.person.speed = 0; land(); return true;
  }
  function back(id) { const h = home.get(id), n = sim.npc.get(id); if (!h || !n || !put(id, h.spot)) return false; if (h.path) n.path = h.path; home.delete(id); return true; }
  return {
    get size() { return home.size; }, get pending() { return want.size; },
    update(dt) {
      wait -= dt; if (wait > 0) return; wait = .3; const run = sim.missions.impl?.active; const m = (run && missions.find((q) => q.id === run.id)) || null, step = run?.index | 0;
      const k = m ? m.id + ':' + step : ''; if (k !== key) {
        key = k; const now = {}; if (m) for (let i = 0; i <= Math.min(step, m.steps.length - 1); i++) Object.assign(now, m.steps[i].stage || {});
        want.clear(); for (const id of home.keys()) if (!(id in now)) want.set(id, 'home'); for (const id in now) if (home.get(id)?.now !== String(now[id])) want.set(id, now[id]);
      }
      for (const [id, w] of want) if (w === 'home' ? back(id) : put(id, w)) { if (w !== 'home') home.get(id).now = String(w); want.delete(id); }
    },
  };
}

// When a mission is the first to need a floor, content/dialogues_leads.js gives the people on it their everyday talk one frame after the runner lent them ours. Put ours back, and leave the everyday one behind when the step is over.
export function keepTalk(sim, missions) {
  const mine = new Set(missions.map((m) => m.id)); let n = null, s = null;
  return () => {
    const run = sim.missions.impl?.active, now = run && mine.has(run.id) && run.step?.type === 'talk' ? run.step : null;
    if (n && now !== s) { if (sim.npc.dialogues.has(n.id)) n.dialogue = n.id; n = null; } if (!now?.dialogue) return;
    const q = sim.npc.get(now.npc); if (q?.lead && q.dialogue === q.id) { n = q; s = now; q.dialogue = now.dialogue; }
  };
}
