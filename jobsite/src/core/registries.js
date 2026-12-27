// Data registries that exist from the first millisecond, so any module can register content in any order.
// The matching system module (systems/*.js, characters/npc.js, audio/audio.js) attaches behaviour later by assigning `.impl`.
import * as THREE from '../../vendor/three.js';
export function createInspect(sim) {
  const items = new Map();
  return {
    items, impl: null,
    // Deficiency schema: see docs/ARCHITECTURE.md section 7
    add(d) { if (!d.id) throw new Error('deficiency needs id'); if (items.has(d.id)) console.warn('duplicate deficiency id', d.id); d.pos = new THREE.Vector3(...d.at); d.r = d.r ?? .7; items.set(d.id, d); return d; },
    get: (id) => items.get(id), list: (f) => [...items.values()].filter(f || (() => true)),
    found: (id) => sim.state.get('found')?.[id],
    openInspect(...a) { return this.impl?.open?.(...a); },
  };
}
export function createNpcs(sim) {
  const list = [], byId = new Map();
  return {
    list, impl: null,
    spawn(def) { const n = { ...def, pos: new THREE.Vector3(...def.at) }; list.push(n); if (n.id) byId.set(n.id, n); this.impl?.onSpawn?.(n); return n; },
    get: (id) => byId.get(id), say(id, text, o) { return this.impl?.say?.(id, text, o); }, talk(id, dialogue) { return this.impl?.talk?.(id, dialogue); },
    dialogues: new Map(), addDialogue(id, d) { this.dialogues.set(id, d); },
  };
}
export function createMissions() { const map = new Map(); return { map, impl: null, add(m) { map.set(m.id, m); return m; }, get: (id) => map.get(id), list: (role) => [...map.values()].filter((m) => !role || m.role === role).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), start(id, o) { return this.impl?.start(id, o); } }; }
export function createMachines() { const map = new Map(); return { map, impl: null, active: null, add(m) { map.set(m.id, m); return m; }, get: (id) => map.get(id), enter(id, task) { return this.impl?.enter(id, task); }, exit() { return this.impl?.exit(); } }; }
export function createAudio() { return { impl: null, play(name, o) { this.impl?.play(name, o); }, loop(name, o) { return this.impl?.loop(name, o) || { set() {}, stop() {} }; }, ambience(name) { this.impl?.ambience(name); }, unlock() { this.impl?.unlock?.(); } }; }
// Knowledge base: content modules fill it; the Academy app, quizzes, glossary links and mentor read it.
export function createKnowledge() { const topics = new Map(), quiz = new Map(), glossary = new Map(), aliases = new Map(); return { topics, quiz, glossary, aliases, find: (id) => topics.get(id) || topics.get(aliases.get(id)), addTopic(t) { topics.set(t.id, t); }, addQuiz(q) { quiz.set(q.id, q); }, addTerm(term, def, extra) { glossary.set(term.toLowerCase(), { term, def, ...extra }); } }; }
