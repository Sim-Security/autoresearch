// Writing kit for the VDC and scheduler missions: short forms for steps and conversations, places to stand, and the people who walk on for a scene.
// A conversation is written as { nodeId: ['what they say', ['player line', 'nextNode', { best, team: 1, learn }], ...] }. No options means the talk ends there.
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
// choose({ title, who }, 'the situation', ['what you do', 'what happens', { safety: 2, best: true }], ...)
export const choose = (head, text, ...options) => ({ type: 'choice', ...head, text, options: options.map(([t, say, o = {}]) => { const { best, ...fx } = o; return { t, say, fx, ...(best ? { best: true } : {}) }; }) });

// ---- conversations --------------------------------------------------------------------------------------------------------------------------
// The runner shuffles choices, the talk sheet does not. So the order of answers is turned here, always the same way for the same line.
const turn = (id, list, say) => { let h = 7; for (const c of id + say) h = (h * 31 + c.charCodeAt(0)) >>> 0; const n = list.length, k = n ? (h >>> 5) % n : 0; return [...list.slice(k), ...list.slice(0, k)]; };
export function dialogue(nodes) {
  const out = {};
  for (const [id, [say, ...options]] of Object.entries(nodes)) out[id] = { say, options: turn(id, options, say).map(([t, to = 'end', o = {}]) => {
    const { best, learn } = o, fx = {}, q = { t, to }; for (const k of KPI) if (o[k]) fx[k] = o[k];
    if (Object.keys(fx).length) q.fx = fx; if (best) q.best = true; if (learn) q.learn = learn; return q;
  }) };
  return { start: Object.keys(nodes)[0], nodes: out };
}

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
  const mine = new Map(missions.map((m) => [m.id, m])), home = new Map(), now = new Map(), walking = new Map(), lent = new Map(); let key = '', wait = 0;
  // Some leads exist twice: bareheaded at a desk in the site office, and in a hard hat on the floor. On the floor we want the hard hat.
  // While a step puts somebody somewhere, sim.npc.get(id) answers with that body, so that the runner points at the right one.
  const plain = sim.npc.get.bind(sim.npc), pick = (id) => sim.npc.list.find((o) => o.id === id && !o.gone && o.ppe?.hat !== false) || plain(id); sim.npc.get = (id) => lent.get(id) || plain(id);
  function body(id, m) { let n = pick(id); if (n && n.ppe?.hat !== false) return n; const z = sim.zones.get(m.steps.find((s) => s.npc === id && s.zone)?.zone); if (z && !z.built) { sim.zones.ensure(z); n = pick(id); } return n; }
  // A person only shows on the floor they belong to, so somebody who changes floors changes zone as well
  const place = (n, x, y, z) => { n.dest = null; n.pos.set(x, y, z); n.zone = sim.zones.at(n.pos)?.id ?? n.zone; n.zoneOf = undefined; n.settled = false; if (n.person) n.person.speed = 0; };
  // People walk in a straight line, so they only walk where nothing is in the way
  const open = (n, x, z) => { const d = Math.hypot(x - n.pos.x, z - n.pos.z), dir = { x: (x - n.pos.x) / d, y: 0, z: (z - n.pos.z) / d }; return [.35, 1.1].every((h) => !sim.physics?.ray?.({ x: n.pos.x + dir.x * .45, y: n.pos.y + h, z: n.pos.z + dir.z * .45 }, dir, d - .45, { groups: sim.physics.GROUPS?.solidRay })); };
  // Whoever gets stuck on the way is simply there after a few seconds
  function follow(dt) { for (const [id, w] of walking) { const n = home.get(id)?.n; if (!n || !n.dest) { walking.delete(id); continue; } w.t += dt; const d = Math.hypot(n.pos.x - w.at[0], n.pos.z - w.at[2]); if (d < w.d - .15) { w.d = d; w.still = 0; } else w.still += dt; if (w.still > 3 || w.t > 14) { walking.delete(id); n.onArrive = null; place(n, ...w.at); w.land(); } } }
  function put(id, [x, y, z, yaw, anim = 'idle'], m) {
    const n = body(id, m); if (!n || n.gone) return false; if (!home.has(id)) home.set(id, { n, twins: sim.npc.list.filter((o) => o.id === id && o !== n && !o.hidden), pos: [n.pos.x, n.pos.y, n.pos.z], yaw: n.yaw, anim: n.anim, path: n.path, zone: n.zone, dest: n.dest }); for (const o of home.get(id).twins) o.hidden = true; lent.set(id, n);
    n.path = null; const land = () => { if (yaw != null) n.yaw = yaw; n.anim = anim; }, d = Math.hypot(n.pos.x - x, n.pos.z - z);
    if (Math.abs(n.pos.y - y) < 1 && d > .4 && d < 14 && sim.player.pos.distanceTo(n.pos) < 30 && sim.npc.impl?.walkTo && open(n, x, z)) { walking.set(id, { at: [x, y, z], d, t: 0, still: 0, land }); sim.npc.impl.walkTo(n.key ?? id, [x, y, z], anim, land); } else { walking.delete(id); place(n, x, y, z); land(); }
    return true;
  }
  function restore(id) { const h = home.get(id), n = h?.n; for (const o of h?.twins || []) o.hidden = false; home.delete(id); now.delete(id); walking.delete(id); lent.delete(id); if (!h || !n) return; place(n, ...h.pos); n.zone = h.zone; n.yaw = h.yaw; n.anim = h.anim; n.path = h.path; }
  const stage = {
    get size() { return home.size; },
    update(dt) {
      wait -= dt; if (wait > 0) return; wait = .3; if (walking.size) follow(.3); const a = sim.missions.impl?.active, m = a && mine.get(a.id), k = m ? a.id + ':' + a.index : ''; if (k === key && (!m || ([...now.values()].every((v) => v.done) && ![...home].some(([id, h]) => pick(id) !== h.n)))) return; key = k;
      const want = {}; if (m) for (let i = 0; i <= Math.min(a.index, m.steps.length - 1); i++) Object.assign(want, m.steps[i].stage || {});
      for (const id of [...home.keys()]) if (!want[id] || pick(id) !== home.get(id).n) restore(id);
      for (const id in want) { const s = String(want[id]), v = now.get(id); if (v?.done && v.s === s) continue; now.set(id, { s, done: put(id, want[id], m) }); } // somebody whose floor is not built yet arrives when it is
    },
  };
  // The runner looks for the person right after it announces a step, so everybody has to stand there before that
  sim.bus.on('mission:step', () => stage.update(1)); return stage;
}
