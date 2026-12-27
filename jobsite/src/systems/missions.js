// Mission runner: one active mission at a time, every step type of docs/ARCHITECTURE.md section 8, debrief with stars, and the rhythm of the site day.
// sim.missions.impl:
//   start(id, {restart, force, brief:false})   leave() keeps the progress   abort() drops it   resume()   skip()   panel() mission sheet   finishStep(score, note) test helper
//   active -> {id, mission, index, step, steps} | null   status(m) -> {state:'open|locked|active|paused|done', stars, best, after}   board(role)   next(role)   endDay()
// sim.objective = { text (short, an instruction), full (the whole text of the step), hint, at:Vector3|null, step (1-based), steps, mission (title), missionId, type, optional, progress:{have, need}|null, action:{label, run}|null } or null,
//   announced with 'objective:change'. at is kept up to date in place while people and machines move. Emit 'objective:open' (or call panel()) when the player taps it.
// Events: mission:start / mission:step { id, mission, step (the step object), index, steps, daily } · mission:done { id, title, role, score, stars, first, daily } · mission:leave { id }
//   day:beat { id, title } · day:end { day, report } · day:start { day, date }
// Step extras on top of the contract: at may be a map place id; any step may have time:'13:00' (the clock moves on to it), learn:[ids], zone (where a missing id would be found), hint,
//   label (what the strip and the job sheet call the step; notes, decisions and quizzes get a short one by themselves).
// An answer is saved the moment it is given, before its points are, so a reload shows its outcome and never pays twice.
// Free walk (sim.playMode === 'walk') leaves the saved clock and day alone and calls nobody to meetings. Starting a job there puts the player back on the clock.
// Nothing in a mission can lock the player in: an id that does not exist is looked for in floors that are not built yet, then ticked off with a console note, and every step can be skipped.
import * as THREE from '../../vendor/three.js';
import { LEVELS, SITE, ROLES, PLAN, GRADE, inRect } from '../config.js';
import { CREWS, locate } from './inspect_rules.js';
import { beats, longDate, nextWorkday, tomorrow } from './daily.js';

const TEAM = { 'pm-dana': ['Dana Whitlock', 'Project Manager'], 'super-ray': ['Ray Delacroix', 'General Superintendent'], 'asuper-noor': ['Noor Haddad', 'Assistant Superintendent'], 'fc-mateo': ['Mateo Silva', 'Field Coordinator'], 'pc-jun': ['Jun Park', 'Project Coordinator'], 'hse-ife': ['Ife Adeyemi', 'HSE Coordinator'], 'qc-lena': ['Lena Kowalski', 'Quality Coordinator'], 'vdc-sam': ['Sam Tran', 'VDC Coordinator'], 'sched-grace': ['Grace Mbeki', 'Project Scheduler'], 'me-coord-viktor': ['Viktor Hale', 'MEP Coordinator'], 'layout-bea': ['Bea Lindqvist', 'Field Engineer'], 'firstaid-omar': ['Omar Reyes', 'First aid attendant'], 'owner-ruth': ['Ruth Calloway', 'Owner\u2019s project director'], 'icp-helen': ['Helen Marsh', 'Infection prevention'], 'arch-tomas': ['Tomas Halden', 'Architect'], 'eng-priya': ['Priya Roy', 'Mechanical engineer'], 'struct-wes': ['Wes Bright', 'Structural engineer'], 'insp-carl': ['Carl Nyberg', 'Building inspector'], 'cx-anya': ['Anya Petrov', 'Commissioning agent'], 'crane-walt': ['Walt Jennings', 'Crane operator'], 'rig-tess': ['Tess Boudreau', 'Lead rigger'] };
for (const t in CREWS) { const [company, id, name] = CREWS[t]; if (!TEAM[id]) TEAM[id] = [name, company]; }
const KPI_NAME = { safety: 'Safety', quality: 'Quality', schedule: 'Schedule', cost: 'Cost', team: 'Team' }, mins = (t) => { const [a, b] = String(t).split(':').map(Number); return a * 60 + (b || 0); }, clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
const CLOSE = 17 * 60 + 30, NOISE = 19 * 60; // end of the working day, end of permitted noise
let run = null;
export default { id: 'missions', init(sim) { run = sim.missions.impl = createRunner(sim); }, update(dt) { run.update(dt); } };

function createRunner(sim) {
  const { bus, state, ui } = sim, { h, icon } = ui; document.head.append(h('style', { id: 'css-missions' }, CSS));
  let cur = null, st = null, waiting = null, calm = 0, tick = 0, saveT = 0, open = null, called = '', beat = null, asked = 0, dayT = 0, dawn = false; const V = new THREE.Vector3();
  const free = sim.params.has('skip'), rhythm = !free || sim.params.has('daily'); // scripted tests open the site with skip=1 and want no interruptions
  const memo = (id) => state.get('missions')?.[id] || {}, keep = (id, patch) => state.set('missions', { ...(state.get('missions') || {}), [id]: { ...memo(id), ...patch } });
  const note = (text) => console.info(`[mission] ${cur?.m.id || ''} step ${(cur?.i ?? 0) + 1}: ${text}`), score = () => sim.score;
  const who = (id) => { const n = id && sim.npc.get(id), t = TEAM[id]; return n?.name || t ? { id, name: n?.name || t[0], job: n?.job || t?.[1] || sim.cfg.TRADES[n?.trade] || '' } : null; };
  const place = (at) => { if (!at) return null; if (typeof at === 'string') { const p = sim.map?.PLACES?.find((x) => x.id === at); return p ? new THREE.Vector3(...p.at) : null; } if (Array.isArray(at)) return at.every(Number.isFinite) ? new THREE.Vector3(...at) : null; return at.isVector3 ? at.clone() : null; };
  // The fixed points of the day that are behind you. Saved, so that a reload does not call the same talk twice
  const strolling = () => sim.playMode === 'walk', seen = { has: (id) => { const b = state.get('beats'); return b?.day === sim.time.day && b.done.includes(id); }, add(id) { if (seen.has(id)) return; const b = state.get('beats'); state.set('beats', { day: sim.time.day, done: [...(b?.day === sim.time.day ? b.done : []), id] }); } };
  // Run fn once nobody is in a dialog, an app, a conversation or a seat
  const whenFree = (fn) => { waiting = fn; calm = 0; };

  // ---- things that may live on a floor that is not built yet ------------------------------------------
  function hunt(look, hint) {
    const v = look(); if (v) return v; if (st.gone) return null; const list = sim.zones.list.filter((z) => !z.built && z.build); if (!list.length) { st.gone = true; return null; }
    const want = st.step.zone || (hint && list.find((z) => hint.startsWith(z.id + '-'))?.id) || cur.m.zone, z = list.find((q) => q.id === want) || list[0]; sim.zones.ensure(z); return look() || null;
  }
  const auto = (why) => { note(why + ' Ticked off.'); if (!cur.daily && !cur.told) { cur.told = true; ui.toast('That step is not possible today, so it was ticked off.', { icon: 'check' }); } finish(null, 'Not possible today', { auto: true }); };

  // ---- step types --------------------------------------------------------------------------------------
  const itemsOf = (s) => (s.ids ? s.ids.map((id) => sim.inspect.get(id)).filter(Boolean) : sim.inspect.list((d) => (!s.zone || d.zone === s.zone || locate(...d.at).code === s.zone) && (!s.category || d.category === s.category) && (!s.kind || d.kind === s.kind) && (!s.roles || s.roles.some((r) => d.roles?.includes(r)))));
  // What a step is called on the strip, the job sheet and the briefing. Speech and long questions stay in their dialog.
  const first = (id) => who(id)?.name.split(' ')[0], low = (t) => t.replace(/^(By|On|Radio)\b/, (w) => w.toLowerCase());
  function label(s) {
    const d = H[s.type], t = s.title || '', p = first(s.who), at = /, (\d\d:\d\d)$/.exec(t)?.[1]; if (s.label) return s.label;
    if (s.type === 'note') return !p ? `Read: ${t || 'a message'}` : (/radio/i.test(t) ? `Listen to ${p} on the radio` : `Read the message from ${p}`) + (at ? ', ' + at : '');
    if (s.type === 'choice') { const place = at || /^(Radio|By|On the)\b/.test(t), ask = place && !p && /(?:^|[.?!]\s+)([A-Z][^.?!\n]{10,58}\?)\s*$/.exec(s.text || '')?.[1]; return ask || `Decide: ${!t ? 'what happens next' : p && place ? `${p}, ${low(t)}` : t}`; } // 'Level 4, 07:10' says where, the question says what
    if (s.type === 'quiz') { const n = (s.ids || []).filter((id) => sim.knowledge.quiz.has(id)).length || 1; return /question/i.test(s.text || '') ? s.text : `Answer ${n} question${n > 1 ? 's' : ''}${s.text ? ': ' + s.text : ''}`; }
    return s.text || (typeof d?.text === 'function' ? d.text(s) : d?.text) || 'Carry on';
  }
  const app = (s) => ui.apps.get(s.app), taskOf = (s) => (Array.isArray(app(s)?.tasks) ? app(s).tasks.find((t) => t.id === s.task) : s.task ? { id: s.task } : null);
  const H = {
    goto: {
      text: 'Go to the marked spot', begin() { st.at = place(st.step.at) || null; if (!st.at && !st.step.npc && !st.step.zone) auto('goto has no usable position.'); },
      update() {
        const s = st.step, p = sim.player.pos; if (!st.at && s.npc) { const n = hunt(() => sim.npc.get(s.npc)); if (n) st.at = new THREE.Vector3().copy(n.person?.pos || n.pos); else if (st.gone) auto(`nobody called ${s.npc}.`); return; }
        if (!st.at) { if (sim.zones.activeId === s.zone) finish(); else if (!sim.zones.get(s.zone)) auto(`no zone ${s.zone}.`); return; }
        const r = s.r ?? 3; if (sim.input.mode !== 'machine' && Math.abs(p.y - st.at.y) < 2.4 && Math.hypot(p.x - st.at.x, p.z - st.at.z) < r) finish();
      },
    },
    talk: {
      text: (s) => `Talk to ${who(s.npc)?.name || 'the crew'}`, begin() { st.look = 0; },
      update() {
        const s = st.step; if (st.npc) { if (st.npc.gone || !sim.npc.get(s.npc)) { release(); st.npc = null; st.at = null; } else { if (st.lent && st.npc.dialogue !== s.dialogue && !sim.npc.impl?.talking) { st.was = st.npc.dialogue; st.npc.dialogue = s.dialogue; } st.at.copy(st.npc.person?.pos || st.npc.pos); return; } }
        if (st.radio) return; const n = hunt(() => { const q = sim.npc.get(s.npc); return q && !q.gone && !q.hidden && sim.npc.impl ? q : null; }, s.npc);
        if (n) { st.npc = n; st.at = new THREE.Vector3().copy(n.person?.pos || n.pos); if (s.dialogue && sim.npc.dialogues.has(s.dialogue)) { st.was = n.dialogue; st.lent = true; n.dialogue = s.dialogue; } else if (s.dialogue) note(`dialogue ${s.dialogue} does not exist, using the everyday talk.`); publish(); return; }
        if (!st.gone) return; const d = sim.npc.dialogues.get(s.dialogue) || sim.npc.dialogues.get(s.npc); if (d) { note(`${s.npc} is not on site, taking the conversation by radio.`); st.radio = true; ask(() => radio(s.npc, typeof d === 'function' ? d(sim, null) : d), 'Answer the radio'); } else auto(`${s.npc} is not on site and has nothing to say.`);
      },
      end: () => release(),
      on: { 'npc:dialogue-end': (p) => { if (p.id !== st.step.npc) return; if (!p.picks?.length) { publish({ hint: 'You walked off in the middle. Go back and finish the conversation.' }); return; } finish(p.scored ? p.best / p.scored * 100 : null, `Spoke with ${who(p.id)?.name || 'them'}`); } },
    },
    inspect: {
      text: 'Find what is wrong and report it',
      begin() { const s = st.step; st.have = new Map(); st.idle = 0; st.scanned = false; if (s.ids) return; const z = sim.zones.get(s.zone); if (s.zone && !z && !LEVELS[s.zone]) return auto(`no zone ${s.zone}.`); if (z && !z.built) st.build = z; },
      // Everything asked for may only exist once its floor is built
      ready() {
        const s = st.step; if (s.ids) { const miss = s.ids.find((id) => !sim.inspect.get(id)); if (miss && !hunt(() => (s.ids.every((id) => sim.inspect.get(id)) ? 1 : null), miss) && !st.gone) return false; } else if (st.build) { if (st.wait == null) { st.wait = 1; return false; } sim.zones.ensure(st.build); st.build = null; }
        const list = st.list = itemsOf(s), had = list.filter((d) => sim.inspect.found(d.id)); if (s.ids && list.length < s.ids.length) note(`unknown deficiency ids: ${s.ids.filter((id) => !sim.inspect.get(id)).join(', ')}.`);
        if (!list.length) { auto('nothing to inspect here.'); return false; } st.need = Math.min(s.need || (s.ids ? s.ids.length : 1), list.length); if (s.ids) for (const d of had) st.have.set(d.id, had && sim.inspect.found(d.id)?.score); else st.need = Math.min(st.need, list.length - had.length);
        st.scanned = true; publish(); return true;
      },
      update(dt) {
        if (!st.scanned && !H.inspect.ready()) return; if (st.have.size >= st.need) { const all = [...st.have.values()].filter(Number.isFinite); finish(all.length ? all.reduce((a, b) => a + b, 0) / all.length : null, st.need ? `${st.have.size} reported` : 'You had already reported these'); return; }
        const p = sim.player.pos, left = st.list.filter((d) => !st.have.has(d.id) && !sim.inspect.found(d.id)); if (!left.length) return void finish(null, 'Everything here is already reported'); let best = left[0], bd = 1e9; for (const d of left) { const q = d.pos.distanceToSquared(p); if (q < bd) { bd = q; best = d; } }
        const here = locate(p.x, p.y, p.z), there = locate(...best.at), inside = here.code === there.code && (here.code !== 'site' || bd < 900); if (inside && !ui.blocking) st.idle += dt;
        const lv = !inside ? 0 : st.idle > 150 ? 2 : st.idle > 70 ? 1 : 0, key = `${inside}|${lv}|${lv ? best.id : there.code}|${st.have.size}`; if (key === st.key) return; st.key = key;
        st.at = !inside ? (st.step.at ? place(st.step.at) : entry(there, best)) : lv === 2 ? best.pos.clone() : null; publish({ hint: inside ? (lv ? `Try near ${there.grid ? 'grid ' + there.grid : 'the ' + there.area}.` : st.step.hint || 'Walk slowly. Look up, look down, look behind things.') : `It is on ${there.level === 'Site' ? 'the site' : there.level}.` });
      },
      on: { 'inspect:found': (p) => { if (!st.scanned || !st.list.some((d) => d.id === p.id)) return; st.have.set(p.id, p.score ?? (p.correct === false ? 30 : 100)); st.idle = 0; st.key = ''; publish(); } },
    },
    use: {
      text: 'Use it', update() { const s = st.step, it = hunt(() => sim.interact.get(s.interact), s.interact); if (it) { const p = sim.interact.pos(it); if (p) (st.at ||= new THREE.Vector3()).copy(p); if (!st.told) { st.told = true; publish(); } } else if (st.gone) auto(`no interaction ${s.interact}.`); },
      on: { 'interact:use': (it) => { if (it.id === st.step.interact) finish(); } },
    },
    app: {
      text: (s) => { const t = s.task && taskOf(s); return t?.title ? `${app(s)?.name}: ${t.title}` : `Open ${app(s)?.name || 'the app'} on your tablet`; }, begin() { const s = st.step; if (!app(s)) return auto(`no app ${s.app}.`); if (s.task && !taskOf(s)) { note(`app ${s.app} has no task ${s.task}, opening the app is enough.`); st.any = true; } st.action = { label: 'Open ' + app(s).name, run: () => ui.apps.open(s.app, { ...(s.params || {}), ...(st.any || !s.task ? {} : { task: s.task }) }) }; },
      on: { 'app:task': (p) => { const s = st.step; if (p.app !== s.app || (s.task && !st.any && p.task !== s.task)) return; finish(p.score ?? 100, taskOf(s)?.title || null); wayBack(); }, 'app:open': (p) => { if (p.id === st.step.app) st.opened = true; }, 'app:close': (p) => { if (p.id === st.step.app && st.opened && (!st.step.task || st.any)) finish(); } },
    },
    machine: {
      text: (s) => { const m = sim.machines.get(s.machine); return m ? `Take the seat: ${m.name}` : 'Take the seat'; },
      begin() { const s = st.step, m = sim.machines.get(s.machine); if (!m || !sim.machines.impl) return auto(`no machine ${s.machine}.`); if (s.task && !(m.tasks || []).some((t) => t.id === s.task)) { note(`machine ${s.machine} has no task ${s.task}, any task counts.`); st.any = true; } if (!(m.tasks || []).length) st.sit = true; sim.machines.impl.suggest?.(s.machine, s.task); const p = m.seat && (() => { try { return m.seat(sim); } catch { return null; } })(); st.at = p ? new THREE.Vector3().copy(p) : null; },
      update() { const m = sim.machines.get(st.step.machine); if (sim.machines.active === m) { if (st.at) { st.kept = st.at; st.at = null; } return; } if (st.kept) { st.at = st.kept; st.kept = null; } try { const p = m?.seat?.(sim); if (p && st.at) st.at.copy(p); } catch { /* it keeps its last place */ } },
      on: { 'machine:task': (p) => { const s = st.step; if (p.machine === s.machine && (!s.task || st.any || p.task === s.task)) finish(p.score, sim.machines.get(s.machine)?.tasks?.find((t) => t.id === p.task)?.title); }, 'machine:task-fail': (p) => { if (p.machine === st.step.machine) publish({ hint: 'Stopped: ' + p.reason }); }, 'machine:exit': (p) => { if (p.machine === st.step.machine && st.sit) finish(); } },
    },
    choice: { dialog: true, text: (s) => s.title || 'A decision is waiting for you', begin() { if (!st.step.options?.length) return auto('choice without options.'); ask(choice, 'Answer now'); } },
    quiz: { dialog: true, text: 'Answer a few questions', begin() { st.qs = (st.step.ids || []).map((id) => sim.knowledge.quiz.get(id) || (note(`no quiz ${id}.`), null)).filter(Boolean); if (!st.qs.length) return auto('no quiz questions.'); ask(quiz, 'Answer now'); } },
    note: { dialog: true, text: (s) => s.title || 'Read this', begin() { ask(readNote, /radio/i.test(st.step.title || '') ? 'Listen' : 'Read it'); } },
  };
  // A level is entered where the map puts you; an outdoor item is approached directly
  function entry(there, d) { if (there.code === 'site') return d.pos.clone(); const list = (sim.map?.PLACES || []).filter((p) => p.view === there.code); if (!list.length) return new THREE.Vector3(7.35, LEVELS[there.code].y, 18); const p = sim.player.pos; let b = list[0], bd = 1e9; for (const q of list) { const e = Math.hypot(q.at[0] - p.x, q.at[2] - p.z); if (e < bd) { bd = e; b = q; } } return new THREE.Vector3(...b.at); }
  function release() { if (st?.lent && st.npc) { st.npc.dialogue = st.was; st.lent = false; } }

  // ---- dialogs -------------------------------------------------------------------------------------------
  const fxLine = (fx) => { const k = Object.entries(fx || {}).filter(([, v]) => v); return k.length ? h('p', { class: 'ms-fx' }, k.map(([n, v]) => h('span', { class: v > 0 ? 'up' : 'dn' }, `${KPI_NAME[n] || n} ${v > 0 ? '+' : '\u2212'}${Math.abs(v)}`))) : null; };
  const head = (id, title, kicker) => { const w = who(id); return h('div', { class: 'ms-who' }, ui.hat && h('span', { class: 'ms-hat' }, ui.hat(hatOf(id), '', 46)), h('div', null, w && h('b', null, w.name), w && h('small', null, w.job), !w && kicker && h('small', null, kicker), title && h('h2', null, title))); };
  const hatOf = (id = '') => (/^(hse|firstaid)/.test(id) ? '#1e8f4e' : /^(crane|rig|scaf)/.test(id) ? '#e8590c' : /^(hvac|plumb|medgas|elec|lv|bas|elev)/.test(id) ? '#2563c9' : /^(form|rebar|lab|civil)/.test(id) ? '#f2c230' : /^steel/.test(id) ? '#7a4a25' : /^(fire|spr)/.test(id) ? '#c5281c' : /^(dry|paint|floor|mill|glaze|roof)/.test(id) ? '#8d9498' : /^(owner|icp|arch|eng|struct|insp|cx|med)/.test(id) ? '#22272b' : '#ffffff');
  // Dialog steps open by themselves, and open again a little later if the player puts them away
  function ask(fn, verb) { const mine = st; st.reask = () => whenFree(() => { if (st === mine) fn(); }); st.action = { label: verb, run: () => { if (st === mine && !st.shown) fn(); } }; publish(); st.reask(); }
  const clearToasts = () => (score()?.hush ? score().hush() : ui.layers.toast.replaceChildren());
  function dialog(o) { const mine = st; st.shown = true; clearToasts(); const m = open = ui.modal({ ...o, class: 'ms-dlg ' + (o.class || ''), onClose: (v) => { if (open === m) open = null; mine.shown = false; o.onClose?.(v); if (st === mine && !mine.done && !mine.finishing) mine.again = 14; } }); return m; }
  // A second tap that was meant for the answer must not press what has just taken its place. Measured by when the finger came up, because a slow phone hands the tap over late
  const settled = (fn) => { const t = performance.now(); return (e) => { if (e?.isTrusted && e.timeStamp - t < 450) return; fn(e); }; };
  const paras = (text, cls = 'ms-say') => String(text || '').split(/\n\s*\n/).filter((p) => p.trim()).map((p) => h('p', { class: cls }, p.trim()));
  const carryOn = (m, label = 'Carry on', fn = () => m.close('ok')) => m.actions.replaceChildren(h('button', { class: 'btn btn-primary', type: 'button', onClick: settled(fn) }, label));
  function choice() {
    const s = st.step, mine = st, order = cur.shuffle(s.options.map((o, i) => ({ o, i })), cur.i), best = s.options.find((o) => o.best);
    const body = h('div'), m = dialog({ body, actions: [], onClose: () => { if (mine.answer) end(); } }), end = () => { if (st === mine) finish(mine.answer.score, mine.answer.text, mine.answer.extra); };
    const given = s.options[cur.res[cur.i]?.pick]; if (given) outcome(given); else body.replaceChildren(head(s.who, s.title), ...paras(s.text), h('div', { class: 'ms-opts' }, order.map(({ o }, k) => h('button', { type: 'button', data: { n: 'ABCDEF'[k], ...(o.best ? { best: 1 } : {}) }, onClick: () => pick(o) }, h('span', null, o.t)))));
    function pick(o) {
      if (mine.answer) return; cur.res[cur.i] = { pick: s.options.indexOf(o) }; if (cur.daily) seen.add(cur.m.id + sim.time.day); else persist(); // on record first, then paid
      for (const k in o.fx || {}) score()?.kpi(k, o.fx[k], s.title || s.text.slice(0, 60)); if (o.learn) score()?.learn(o.learn); if (o.flag) state.set('flags.' + o.flag, 1); sim.audio.play(o.best || !best ? 'ui-good' : 'click'); outcome(o);
    }
    function outcome(o) {
      const sum = Object.values(o.fx || {}).reduce((a, b) => a + b, 0), sc = !best ? null : o.best ? 100 : sum > 0 ? 65 : sum < 0 ? 20 : 45; mine.answer = { score: sc, text: o.t, extra: !best || o.best ? null : { better: best.t } }; mine.finishing = true;
      body.replaceChildren(head(s.who, s.title), h('p', { class: 'ms-you' }, o.t), ...paras(o.say || 'Noted.'), fxLine(o.fx) || '', best && !o.best ? h('p', { class: 'ms-better' }, h('b', null, 'Stronger answer: '), best.t) : ''); carryOn(m); body.parentElement.scrollTop = 0;
    }
  }
  function readNote() { const s = st.step, mine = st; mine.finishing = false; dialog({ kicker: s.kicker, title: s.title, body: [s.who && head(s.who), ...paras(s.text)].filter(Boolean), actions: [{ label: 'Got it', kind: 'primary', value: 'ok' }], onClose: () => { mine.finishing = true; if (st === mine) finish(); } }); }
  function quiz() {
    const mine = st, qs = st.qs, was = cur.res[cur.i]; mine.q ??= Math.min(was?.q || 0, qs.length); mine.right ??= Math.min(was?.right || 0, mine.q); const over = () => finish(mine.right / qs.length * 100, `${mine.right} of ${qs.length} right`); if (mine.q >= qs.length) return over();
    const body = h('div'), m = dialog({ body, actions: [], onClose: () => { if (mine.q >= qs.length && st === mine) over(); } });
    const show = () => {
      const q = qs[mine.q], order = cur.shuffle(q.options.map((t, i) => ({ t, i })), mine.q + 31), mark = settled((e) => {
        const i = +e.currentTarget.dataset.i, ok = i === q.answer; mine.right += ok ? 1 : 0; mine.q++; cur.res[cur.i] = { q: mine.q, right: mine.right }; persist(); if (ok) score()?.learn(q.topic); sim.audio.play(ok ? 'ui-good' : 'fail'); for (const b of btns.children) { b.disabled = true; if (+b.dataset.i === q.answer) b.classList.add('ok'); else if (+b.dataset.i === i) b.classList.add('no'); } if (mine.q >= qs.length) mine.finishing = true;
        body.append(h('p', { class: 'ms-why' + (ok ? ' ok' : '') }, h('b', null, ok ? 'Right. ' : 'Not quite. '), q.why || '')); if (mine.q < qs.length) carryOn(m, 'Next question', show); else carryOn(m); body.lastChild.scrollIntoView?.({ block: 'nearest' });
      }), btns = h('div', { class: 'ms-opts' }, order.map(({ t, i }, k) => h('button', { type: 'button', data: { n: 'ABCDEF'[k], i, ...(i === q.answer ? { best: 1 } : {}) }, onClick: mark }, h('span', null, t))));
      m.actions.replaceChildren(); body.replaceChildren(h('div', { class: 'ms-steps', 'aria-label': `Question ${mine.q + 1} of ${qs.length}` }, qs.map((_, k) => h('i', { class: k < mine.q ? 'on' : k === mine.q ? 'now' : null }))), h('h2', { class: 'ms-q' }, q.q), btns); body.parentElement.scrollTop = 0;
    }; show();
  }
  // A conversation with somebody who is not standing on the site right now
  function radio(id, dlg) {
    const mine = st, was = cur.res[cur.i]?.node ? cur.res[cur.i] : null; let good = was?.good || 0, scored = was?.scored || 0; const body = h('div'), m = dialog({ body, actions: [], onClose: () => { if (mine.over) finish(scored ? good / scored * 100 : null, who(id)?.name ? `Radio call with ${who(id).name}` : 'Radio call'); else mine.finishing = false; } });
    const apply = (o) => { for (const k in o.fx || {}) score()?.kpi(k, o.fx[k], 'Radio call'); if (o.learn) score()?.learn(o.learn); if (o.flag) state.set('flags.' + o.flag, o.value ?? 1); }, close = () => { mine.over = mine.finishing = true; m.close('ok'); }, there = (nid) => (dlg?.nodes?.[nid]?.say ? nid : null);
    const go = (nid, said, again) => {
      const n = dlg.nodes[nid]; if (!again) apply(n); const list = (n.options || []).filter((o) => { try { return !o.when || o.when(sim, null); } catch { return false; } }), say = String(typeof n.say === 'function' ? n.say(sim, null) : n.say).replace(/\{name\}/g, state.get('name') || 'boss');
      const answer = (o) => settled(() => { if (list.some((q) => q.best)) { scored++; if (o.best) good++; } const to = there(o.to); cur.res[cur.i] = { node: to || 'end', said: o.t, good, scored }; persist(); apply(o); if (to) go(to, o.t); else close(); });
      body.replaceChildren(head(id, null, 'On the radio'), said ? h('p', { class: 'ms-you' }, said) : '', ...paras(say), h('div', { class: 'ms-opts' }, (list.length ? list : [{ t: 'Understood. Over and out.', to: 'end' }]).map((o, k) => h('button', { type: 'button', data: { n: 'ABCDEF'[k], ...(o.best ? { best: 1 } : {}) }, onClick: answer(o) }, h('span', null, o.t))))); body.parentElement.scrollTop = 0;
    };
    const from = was ? there(was.node) : there(dlg?.start || Object.keys(dlg?.nodes || {})[0]); if (from) go(from, was?.said, !!was); else close();
  }
  // A finished tablet task leaves its result on the screen. The bar under it says what comes next and leads back; it has a row of its own, so it covers nothing
  function wayBack() { const el = ui.openApp && ui.layers.screen.lastElementChild; if (!el) return; clearToasts(); el.querySelector('.ms-back')?.remove(); el.append(h('div', { class: 'ms-back' }, h('p', null, st ? [h('b', null, 'Next: '), label(st.step)] : 'That was the last step.'), h('button', { class: 'btn btn-primary', type: 'button', onClick: () => ui.apps.close() }, 'Back to the job'))); }

  // ---- objective --------------------------------------------------------------------------------------------
  function publish(o = {}) {
    if (!cur || !st) { sim.objective = null; bus.emit('objective:change', null); return; } const s = st.step; if (o.hint != null) st.hint = o.hint;
    sim.objective = { text: label(s), full: s.text || '', hint: st.hint ?? s.hint ?? '', get at() { return this === sim.objective && st ? st.at || null : null; }, step: cur.i + 1, steps: cur.m.steps.length, mission: cur.m.title, missionId: cur.m.id, type: s.type, optional: !!cur.daily, progress: st.need ? { have: Math.min(st.have.size, st.need), need: st.need } : null, action: st.action || null, onTap: () => panel() };
    bus.emit('objective:change', sim.objective);
  }

  // Height of the floor under a target. A board hangs on a wall and a seat is up in a cab, but the player stands on the ground
  const _d = { x: 0, y: -1, z: 0 };
  function footing(v, type) {
    if (type === 'goto' || type === 'talk') return v.y; if (inRect(PLAN.building, v.x, v.z, .4)) return Object.values(LEVELS).reduce((y, l) => (v.y > l.y - .5 && l.y > y ? l.y : y), LEVELS.b1.y);
    const n = new Map(), r = type === 'machine' ? 2.4 : .8; for (let i = 0; i < 9; i++) { const a = i * Math.PI / 4, k = i < 8 ? r : 0, hit = sim.physics.ray({ x: v.x + Math.cos(a) * k, y: v.y + .3, z: v.z + Math.sin(a) * k }, _d, 4.5, { groups: sim.physics.GROUPS?.solidRay }); if (hit?.normal.y > .85) { const y = Math.round(hit.point.y * 10) / 10; n.set(y, (n.get(y) || 0) + 1); } }
    const list = [...n].sort((a, b) => b[1] - a[1] || a[0] - b[0]); return list.length ? list[0][0] : GRADE;
  }
  // Is the target here, on this floor and on this side of the wall?
  function beside() { const at = st?.at, p = sim.player.pos, s = st?.step; if (!at) return false; if (sim.interact.current && sim.interact.wanted?.(sim.interact.current)) return true; if (Math.hypot(at.x - p.x, at.z - p.z) > 3.5 || Math.abs(footing(at, s.type) - p.y) > 1.5) return false; return sim.physics.clear(sim.player.eyePoint(), V.set(at.x, at.y + (s.type === 'talk' ? 1.3 : s.type === 'goto' ? 1 : 0), at.z), 1.2); }
  // The target as the map wants it (aimOf in apps/map_stand.js): a place name, the floor to stand on, and who or what it is about, so that you arrive in front of it and look at it
  function travel() {
    const s = st.step, v = st.at, y = footing(v, s.type), at = [v.x, Math.max(y, -5.5), v.z], spot = (sim.map?.PLACES || []).find((q) => Math.abs(q.at[1] - y) < 1 && Math.hypot(q.at[0] - v.x, q.at[2] - v.z) < 4), name = spot?.name || locate(v.x, y + .1, v.z).text;
    if (s.type === 'talk') return { name: who(s.npc)?.name || 'the crew', at, kind: 'crew', id: s.npc }; if (s.type === 'machine') return { name: sim.machines.get(s.machine)?.name || 'the machine', at, kind: 'machine', id: s.machine };
    return s.type === 'use' ? { name, at, interact: s.interact } : { name, at, kind: 'goal' };
  }

  // ---- running --------------------------------------------------------------------------------------------------
  const payload = () => ({ id: cur.m.id, mission: cur.m, title: cur.m.title, step: cur.m.steps[cur.i], index: cur.i, steps: cur.m.steps.length, daily: !!cur.daily });
  const persist = (at = cur?.i) => { if (!cur || cur.daily) return; keep(cur.m.id, { status: 'active', step: at, res: cur.res, kpi0: cur.kpi0, xp0: cur.xp0, logAt: cur.logAt }); state.set('run', cur.m.id); };
  function begin(i) {
    cur.i = i; const step = cur.m.steps[i], d = H[step?.type]; st = { step: step || {}, at: null, t: 0, hint: null }; persist(); if (step?.time && sim.time.minutes % 1440 < mins(step.time)) sim.time.minutes = mins(step.time);
    if (!d) { publish(); bus.emit('mission:step', payload()); return auto(`unknown step type ${step?.type}.`); } if (step.learn) for (const t of [].concat(step.learn)) score()?.learn(t);
    const mine = st; publish(); bus.emit('mission:step', payload()); if (st !== mine) return; d.begin?.(); if (st === mine && !st.done) publish();
  }
  function finish(sc = null, text = '', extra = {}) {
    if (!cur || !st || st.done) return; st.done = true; H[st.step.type]?.end?.(); const s = st.step, d = H[s.type]; cur.res[cur.i] = { t: s.type === 'choice' && s.title ? s.title : label(s), type: s.type, score: sc == null ? null : Math.round(Math.max(0, Math.min(100, sc))), note: text || '', ...(extra || {}) };
    const m = open; if (m && st.shown) { open = null; m.close(null); } if (!d?.dialog && !extra?.auto) sim.audio.play('good'); if (cur.i + 1 < cur.m.steps.length) begin(cur.i + 1); else { st = null; persist(cur.i + 1); publish(); cur.daily ? endBeat() : whenFree(debrief); }
  }
  function skip() { if (!cur || !st) return false; note('skipped by the player.'); waiting = null; finish(0, 'Skipped', { skipped: true }); return true; }

  const opened = (m) => { const list = sim.missions.list(m.role), i = list.indexOf(m); return free || i <= 0 || !!memo(m.id).done || !!memo(m.id).status || !!memo(list[i - 1].id).done; };
  function status(m) { m = typeof m === 'string' ? sim.missions.get(m) : m; const x = memo(m.id), list = sim.missions.list(m.role), i = list.indexOf(m), isOpen = opened(m); return { state: cur?.m === m ? 'active' : x.status === 'active' ? 'paused' : x.done ? 'done' : isOpen ? 'open' : 'locked', stars: x.stars || 0, best: x.best ?? null, tries: x.tries || 0, step: x.step ?? 0, after: isOpen ? null : list[i - 1]?.title }; }
  const next = (role = state.get('role') || 'project-coordinator') => sim.missions.list(role).find((m) => !memo(m.id).done) || null;

  // Out of free walk and onto the job: the clock goes back to where the working day stood, and whoever has no role yet gets the one of the job
  function clockOn(m) { const t = state.get('time') || {}; sim.playMode = 'continue'; sim.time.day = t.day || 1; sim.time.minutes = t.minutes ?? 420; if (!state.get('role')) state.set('role', m.role); if (!state.get('onboarded')) { state.set('ppe', true); state.set('onboarded', true); } }
  function start(id, o = {}) {
    const m = sim.missions.get(id); if (!m) { ui.toast('That mission is not on the board.', { kind: 'warn' }); console.info('[mission] unknown mission', id); return false; }
    if (cur?.m === m && !o.restart) { panel(); return true; } if (!o.force && !opened(m)) { ui.toast(`Finish "${status(m).after}" first.`, { title: m.title, icon: 'list' }); return false; }
    if (!m.steps?.length) { console.info('[mission] no steps in', id); return false; }
    if (cur && !cur.daily && cur.m !== m && !o.force) { ui.confirm('Change jobs?', `You are in the middle of "${cur.m.title}". Your progress there is kept.`, 'Change', 'Stay').then((y) => { if (y) start(id, { ...o, force: true }); }); return true; }
    if (cur) leave(true); if (strolling()) clockOn(m); const old = memo(id), again = !o.restart && old.status === 'active' && old.step <= m.steps.length; if (m.time && !again) { const now = sim.time.minutes % 1440, t = mins(m.time); if (now < t || now > t + 20) sim.time.minutes = t; } // a job is always played at its own hour
    cur = { m, i: 0, res: again ? old.res || [] : [], kpi0: again && old.kpi0 ? old.kpi0 : { ...state.get('kpi') }, xp0: again ? old.xp0 ?? 0 : state.get('xp.byRole.' + m.role, 0) || 0, logAt: again ? old.logAt || 0 : sim.score?.log?.[0]?.t ?? 0, seenLog: sim.score?.log?.length || 0, shuffle: shuffler(id) }; if (!again) keep(id, { tries: (old.tries || 0) + 1, res: [], step: 0 }); beat = null;
    const over = again && old.step === m.steps.length, i = over ? old.step - 1 : again ? old.step : 0; cur.i = i; bus.emit('mission:start', payload()); const mine = cur, go = () => { if (cur !== mine || st) return; if (over) whenFree(debrief); else begin(i); }; if (o.brief === false || again) { go(); if (again && !over) ui.toast(`Step ${i + 1} of ${m.steps.length}.`, { title: m.title, icon: 'list' }); } else brief(m, go); return true;
  }
  const ORDERED = /^(\$?[\d.,]+|Part \d|(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day)/; // numbers and weekdays stay in their natural order
  const shuffler = (id) => (list, k) => list.every((x) => ORDERED.test(typeof x.t === 'string' ? x.t : x.o?.label || x.o?.t || '')) ? list : sim.rng(`${id}-${k}`).shuffle(list);
  function leave(quiet) { if (!cur) return false; const was = cur; release(); waiting = null; if (open) { const m = open; open = null; st = null; m.close(null); } if (!was.daily) persist(st || !was.res[was.i]?.t ? was.i : was.i + 1); st = null; cur = null; if (!was.daily) state.set('run', null); publish(); bus.emit('mission:leave', { id: was.m.id, daily: !!was.daily }); if (!quiet && !was.daily) ui.toast('Your progress is kept. Pick it up again whenever you like.', { title: was.m.title, icon: 'pause' }); return true; }
  function abort() { if (!cur) return false; const { m, daily } = cur; leave(true); if (!daily) keep(m.id, { status: memo(m.id).done ? 'done' : undefined, step: 0, res: [] }); return true; }
  function resume() { const id = state.get('run'); if (cur || !id) return false; if (!sim.missions.get(id)) { state.set('run', null); return false; } return start(id, { force: true, brief: false }); }

  // ---- briefing, mission sheet, debrief --------------------------------------------------------------------------
  const roleName = (r) => ROLES[r]?.name || 'Everyone', stepText = label;
  const block = (m, extra = []) => ui.titleBlock({ title: m.title, sub: roleName(m.role), noLabel: 'Job', no: String((sim.missions.list(m.role).indexOf(m) + 1) || 1).padStart(2, '0'), cells: extra });
  const topics = (m) => (m.learn || []).map((id) => sim.knowledge.find(id)).filter((t, i, l) => t && l.findIndex((x) => x?.title === t.title) === i); // a trade and a process may share a name
  function brief(m, go) { clearToasts();
    const g = who(m.giver), t = topics(m); let yes = false;
    ui.modal({ class: 'ms-dlg ms-brief', wide: true, body: [block(m, [{ k: 'Starts', v: m.time || clock(sim.time.minutes) }, { k: 'From', v: g?.name || 'Site office' }, { k: 'Steps', v: String(m.steps.length) }, memo(m.id).best != null && { k: 'Your best', v: String(memo(m.id).best) }].filter(Boolean)), g && head(m.giver), ...paras(m.brief), h('ol', { class: 'ms-list' }, m.steps.slice(0, 5).map((s, i) => h('li', { data: { n: i + 1 } }, stepText(s))), m.steps.length > 5 && h('li', { class: 'more' }, `and ${m.steps.length - 5} more`)), t.length > 0 && h('p', { class: 'ms-learn' }, h('b', null, 'You will learn: '), t.map((x) => x.title).join(', '))],
      actions: [{ label: 'Not now', value: 'no' }, { label: 'Start', kind: 'primary', value: 'go', onClick: () => { yes = true; } }], onClose: () => { if (yes) go(); else if (cur?.m === m && !st) { if (!memo(m.id).res?.length) abort(); else leave(); } } });
  }
  // The step at hand comes first with everything you can do about it, the rest of the job below (beside it on a phone held sideways)
  function panel() {
    if (!cur) return null; clearToasts(); const m = cur.m, s = st?.step, o = sim.objective, prior = s?.type === 'app' && s.task ? score()?.best(s.app, s.task) : s?.type === 'machine' && s.task ? score()?.bestMachine(s.machine, s.task) : null, here = beside(), way = st?.at && !here ? travel() : null; let mdl;
    const act = (text, ic, fn, cls = '') => h('button', { class: 'btn ' + cls, type: 'button', onClick: () => { mdl.close(); setTimeout(fn, 0); } }, icon(ic, 18), text), before = cur.i + (s ? 0 : 1), near = !here ? '' : s.type === 'talk' ? `${first(s.npc) || 'The person'} is right beside you. Look at them and tap the yellow button.` : s.type === 'goto' ? 'A few steps more.' : 'It is right beside you. Look at it and tap the yellow button.';
    const now = s && h('section', { class: 'ms-now' }, h('small', null, `Step ${cur.i + 1} of ${m.steps.length}`), h('b', null, stepText(s), o?.progress ? ` (${o.progress.have} of ${o.progress.need})` : ''), o?.hint && h('p', null, o.hint), near && h('p', null, near),
      h('div', { class: 'ms-acts' }, o?.action && act(o.action.label, s.type === 'app' ? 'tablet' : s.type === 'note' ? 'mail' : 'chat', o.action.run, 'btn-go'), way && sim.map?.walkTo && act('Show me the way', 'target', () => sim.map.walkTo(way), o?.action ? '' : 'btn-go'), way && sim.map?.takeTo && act('Take me there', 'map', () => sim.map.takeTo(way)), prior != null && act(`Use my earlier result (${prior})`, 'check', () => { if (st?.step === s) finish(prior, 'Earlier result'); })));
    const list = h('ol', { class: 'ms-list' + (before > 1 ? ' short' : '') }, before > 1 && h('li', { class: 'fold' }, h('button', { type: 'button', 'aria-expanded': 'false', onClick: (e) => e.currentTarget.setAttribute('aria-expanded', String(!list.classList.toggle('short'))) }, icon('check', 18), h('span', null, `${before} steps done`), icon('down', 18))),
      m.steps.map((q, i) => { const r = cur.res[i], on = !!s && i === cur.i; return h('li', { class: i < before ? (r?.skipped ? 'skip' : 'did') : on ? 'now' : 'todo', data: { n: i + 1 } }, stepText(q), i < before && r?.score != null && !r.skipped ? h('em', null, r.score) : ''); }));
    mdl = ui.modal({ class: 'ms-dlg ms-panel', wide: true, body: [h('div', { class: 'ms-left' }, cur.daily ? h('h2', null, m.title) : block(m), now), (m.steps.length > 1 || !s) && list].filter(Boolean),
      actions: [{ label: cur.daily ? 'Not today' : 'Leave for now', kind: 'quiet', onClick: () => { setTimeout(() => { if (cur?.daily) seen.add(cur.m.id + sim.time.day); leave(); }, 0); } }, s && { label: 'Skip this step', kind: 'quiet', onClick: () => { setTimeout(() => { if (cur?.m === m && st?.step === s) (cur.daily ? Promise.resolve(true) : ui.confirm('Skip this step?', 'It counts as zero in your score, and two stars is the most you can get.', 'Skip it', 'Keep going')).then((y) => { if (y && st?.step === s) skip(); }); }, 0); } }, { label: 'Back to work', kind: 'primary' }].filter(Boolean) }); return mdl;
  }
  function total() { const r = cur.res.filter(Boolean), marks = r.filter((x) => x.score != null), sc = marks.length ? Math.round(marks.reduce((a, x) => a + x.score, 0) / marks.length) : 100, skipped = r.filter((x) => x.skipped).length; let stars = sc >= 90 ? 3 : sc >= 70 ? 2 : sc >= 50 ? 1 : 0; if (skipped) stars = Math.min(2, stars); return { sc, stars, skipped }; }
  function debrief() {
    const { m } = cur, { sc, stars, skipped } = total(), old = memo(m.id), first = !old.done, res = cur.res, was = old.best ?? 0;
    if (first && m.kpi && sc >= 50) for (const k in m.kpi) score()?.kpi(k, m.kpi[k] > 0 && sc < 70 ? Math.max(1, Math.round(m.kpi[k] / 2)) : m.kpi[k], m.title); const xp = first ? 40 + Math.round(sc * .8) : Math.round(Math.max(0, sc - was) * .8) + 5; score()?.xp(xp, m.title, { role: m.role });
    keep(m.id, { status: 'done', done: true, role: m.role, best: Math.max(was, sc), stars: Math.max(old.stars || 0, stars), score: sc, step: 0, res: [], doneAt: sim.time.day }); state.set('run', null);
    const k0 = cur.kpi0, log = (score()?.log || []).slice(0, Math.max(0, (score()?.log.length || 0) - (cur.seenLog < 80 ? cur.seenLog : 0))).filter((e) => e.t >= cur.logAt), kpis = (score()?.KPIS || []).map((k) => { const to = state.get('kpi.' + k.id), from = k0[k.id] ?? to, d = Math.round((to - from) * 10) / 10, mine = log.filter((e) => e.key === k.id && Math.sign(e.delta) === Math.sign(d)).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0]; return { ...k, from, to, delta: d, why: mine?.reason }; }).filter((k) => k.delta);
    const d = m.debrief, words = typeof d === 'function' ? d({ score: sc, stars, steps: res }) : d && typeof d === 'object' ? d[stars] ?? (sc >= 70 ? d.good : d.poor ?? d.mixed) ?? d.good ?? '' : d || '', verdict = ['Get help', 'It holds', 'Solid work', 'By the book'][stars], done = { id: m.id, title: m.title, role: m.role, score: sc, stars, first, daily: false };
    const todo = [...topics(m)].sort((a, b) => !!state.get('learned')?.[a.id] - !!state.get('learned')?.[b.id]).slice(0, 3), up = next(m.role), nxt = up && up !== m ? up : null, tips = res.filter((r) => r.better).slice(0, 3); cur = st = null; publish(); bus.emit('mission:done', done); sim.audio.play(stars ? 'mission-done' : 'fail');
    clearToasts(); ui.sheet({ class: 'ms-dlg ms-debrief', wide: true, body: [block(m, [{ k: 'Score', v: String(sc) }, { k: 'Best', v: String(Math.max(was, sc)) }, { k: 'Experience', v: '+' + xp }]), h('div', { class: 'ms-result' }, score()?.ui.stars(stars, 38), ui.stamp(verdict, stars >= 2 ? 'green' : stars ? 'blue' : 'red')), ...paras(words),
      h('div', { class: 'sc-sec' }, h('h3', null, 'What you did'), h('ol', { class: 'ms-done' }, res.map((r) => r && h('li', { class: r.skipped ? 'skip' : r.score != null && r.score < 60 ? 'weak' : null }, h('span', null, r.t, r.note && r.note !== r.t && h('small', null, r.note)), h('em', null, r.skipped ? 'Skipped' : r.auto ? 'Not needed' : r.score ?? ''))))),
      tips.length > 0 && h('div', { class: 'sc-sec' }, h('h3', null, 'What would have been stronger'), h('ul', null, tips.map((r) => h('li', null, r.better)))), h('div', { class: 'sc-sec' }, h('h3', null, 'What it did to the job'), kpis.length ? score().ui.kpiTable(kpis) : h('p', null, 'The five numbers did not move. The next crew noticed all the same.')),
      todo.length > 0 && h('div', { class: 'sc-sec' }, h('h3', null, 'What to learn next'), h('div', { class: 'choices' }, todo.map((t) => h('button', { class: 'choice', type: 'button', onClick: (e) => { score()?.learn(t.id); if (ui.apps.get('academy')) ui.apps.open('academy', { topic: t.id }); else e.currentTarget.classList.add('read'); } }, icon('book'), h('span', null, h('b', null, t.title), h('small', null, t.summary || '')))))), skipped > 0 && h('p', { class: 'ms-hint' }, 'You skipped a step. Play it again for the third star.')].filter(Boolean),
      actions: [{ label: 'Do it again', icon: 'back', onClick: () => { setTimeout(() => start(m.id, { restart: true, force: true, brief: false }), 0); } }, nxt && { label: 'Next: ' + nxt.title, onClick: () => { setTimeout(() => start(nxt.id), 0); } }, { label: 'Back to the site', kind: 'primary' }].filter(Boolean) });
  }

  // ---- the site day --------------------------------------------------------------------------------------------------
  let plan = { day: 0, list: [] }; const onSite = () => sim.input.mode === 'walk' && !ui.blocking && !sim.machines.active && (state.get('onboarded') || free);
  function offer(b) { cur = { m: b, daily: true, i: 0, res: [], kpi0: {}, shuffle: shuffler(b.id + sim.time.day) }; beat = b; bus.emit('mission:start', payload()); begin(0); }
  function endBeat() { const b = cur.m, key = b.id + sim.time.day, skipped = cur.res.some((r) => r?.skipped), marks = cur.res.filter((r) => r?.score != null), sc = marks.length ? Math.round(marks.reduce((a, r) => a + r.score, 0) / marks.length) : 100; seen.add(key); beat = null; cur = st = null; publish(); if (skipped) return; for (const k in b.fx || {}) score()?.kpi(k, b.fx[k], b.title); score()?.xp(12, b.title); score()?.note?.(b.done); bus.emit('mission:done', { id: b.id, title: b.title, score: sc, stars: 0, daily: true }); }
  function day(dt) {
    const t = sim.time; if (strolling()) { if (t.minutes >= CLOSE && onSite() && !dawn) { dawn = true; ui.fade(() => { t.minutes = 420; }, 'Seven in the morning again').then(() => { dawn = false; }); } return; } // free walk has no meetings and no end, it starts the same day over
    if (plan.day !== t.day) plan = { day: t.day, list: beats(t.day) }; const now = t.minutes;
    if (cur && !cur.daily && now > CLOSE) { t.minutes = CLOSE; return; } // the light and the crews stay until the job is done
    if (cur?.daily && now > cur.m.to) { seen.add(cur.m.id + t.day); leave(true); } if (!onSite()) { dayT = 0; return; } if ((dayT += dt) < 1) return;
    if (!cur) { if (now >= CLOSE && now - asked > (asked ? 45 : 0)) { asked = now; endDay(now >= NOISE); return; } const b = plan.list.find((x) => now >= x.from && now < x.to && !seen.has(x.id + t.day)); if (b) { if (called !== b.id + t.day) { called = b.id + t.day; ui.toast(b.call, { title: `${b.clock} ${b.title}`, icon: 'clock', ms: 6500 }); bus.emit('day:beat', { id: b.id, title: b.title }); } offer(b); } }
  }
  function endDay(must = false) {
    if (cur?.daily) leave(true); if (cur) return false; const S = score(); if (!S) { nextDay(); return true; } const n = nextWorkday(sim.time.day, state.get('settings.region')); let go = false;
    S.showDay(S.dayReport(), { dismiss: !must, lines: [{ title: 'Tomorrow', text: tomorrow(sim.time.day) }], actions: [!must && { label: 'Stay a little longer' }, { label: 'Sign and go home', kind: 'primary', onClick: () => { go = true; setTimeout(() => nextDay(n), 0); } }].filter(Boolean) }).promise.then(() => { if (!go && must) nextDay(n); }); return true;
  }
  async function nextDay(n = nextWorkday(sim.time.day, state.get('settings.region'))) {
    const from = sim.time.day; await ui.fade(() => { const report = score()?.closeDay(n); sim.time.day = n; sim.time.minutes = 6 * 60 + 52; asked = 0; state.set('time', { day: n, minutes: sim.time.minutes }); if (sim.machines.active) sim.machines.exit(); const p = SITE.spawn; sim.player.teleport(p.x, sim.cfg.GRADE + .1, p.z, p.yaw * Math.PI / 180); sim.zones.update(0); bus.emit('day:end', { day: from, report }); }, longDate(n));
    bus.emit('day:start', { day: n, date: longDate(n) }); ui.toast('The gate opens at seven. ' + (sim.weather?.describe?.() ?? ''), { title: longDate(n), icon: 'calendar', ms: 6000 }); state.flush();
  }

  // ---- wiring ----------------------------------------------------------------------------------------------------------
  for (const type of new Set(Object.values(H).flatMap((d) => Object.keys(d.on || {})))) bus.on(type, (p) => { const f = st && !st.done && H[st.step.type]?.on?.[type]; if (f) f(p); });
  bus.on('objective:open', () => panel()); bus.on('boot:play', () => { asked = 0; called = ''; resume(); }); if (!sim.params.get('time') && state.get('time.day')) { sim.time.day = state.get('time.day'); sim.time.minutes = state.get('time.minutes', 420); }

  return {
    get active() { return cur && { id: cur.m.id, mission: cur.m, index: cur.i, step: cur.m.steps[cur.i], steps: cur.m.steps.length, daily: !!cur.daily, results: cur.res }; }, start, leave, abort, resume, skip, panel, finishStep: (sc, text) => finish(sc, text), status, next, who, endDay, nextDay,
    board: (role = state.get('role') || 'project-coordinator') => sim.missions.list(role).map((m) => ({ ...status(m), id: m.id, title: m.title, brief: m.brief, time: m.time, order: m.order, mission: m })),
    update(dt) {
      if (waiting) { if (!ui.blocking && sim.input.mode !== 'machine') { calm += dt; if (calm > .35) { const f = waiting; waiting = null; f(); } } else calm = 0; }
      if (st && !st.done) { if (st.again && !st.shown && !ui.blocking && (st.again -= dt) <= 0) { st.again = 0; st.reask?.(); } if ((tick += dt) > .2) { const d = tick; tick = 0; st.t += d; const f = H[st.step.type]?.update; if (f) f(d); } }
      if (rhythm) day(dt); if ((saveT += dt) > 10) { saveT = 0; if (!strolling()) state.set('time', { day: sim.time.day, minutes: Math.round(sim.time.minutes) }); }
    },
  };
}

const CSS = `
.ms-dlg h2{font:700 28px/1.06 var(--head);margin:0}.ms-dlg .modal-body{padding-top:16px}.ms-dlg .ui-tb{margin-bottom:12px}
.ms-who{display:flex;gap:12px;align-items:center;margin:0 0 10px}.ms-who b{font:700 20px/1.1 var(--head);margin-right:8px}.ms-who small{font-size:14px;color:var(--ink-2)}.ms-who h2{margin-top:4px}.ms-hat{flex:none}
.ms-say{margin:0 0 12px;font-size:17px;line-height:1.45;text-wrap:pretty}.ms-you{margin:0 0 10px;color:var(--blue);font-weight:600}.ms-you::before{content:'You: '}
.ms-opts{display:grid;gap:8px}.ms-opts button{display:grid;grid-template-columns:30px 1fr;align-items:center;text-align:left;min-height:52px;padding:9px 12px 10px 8px;border:2px solid var(--ink);border-radius:4px;background:var(--paper);font:600 16px/1.32 var(--body)}
.ms-opts button::before{content:attr(data-n);font:700 21px/1 var(--head);text-align:center;color:var(--ink-3)}.ms-opts button:active{background:var(--hl)}.ms-opts button:disabled{color:var(--ink-2);border-color:var(--line);cursor:default}
.ms-opts .ok,.ms-opts .ok:disabled{border-color:var(--green);color:var(--ink);background:#e8f5ec}.ms-opts .no,.ms-opts .no:disabled{border-color:var(--red);text-decoration:line-through;text-decoration-color:var(--red)}
.ms-fx{display:flex;flex-wrap:wrap;gap:4px 14px;margin:0 0 10px;font:700 19px/1.2 var(--head)}.ms-fx .up{color:var(--green)}.ms-fx .dn{color:var(--red)}
.ms-better,.ms-hint{margin:0 0 10px;padding:8px 12px;background:#fff8c9;border:1.5px solid var(--ink)}.ms-why{margin:12px 0 0;padding:8px 12px;border:1.5px solid var(--red)}.ms-why.ok{border-color:var(--green)}
.ms-steps{display:flex;gap:5px;margin-bottom:12px}.ms-steps i{flex:1;height:7px;background:var(--line)}.ms-steps .on{background:var(--ink)}.ms-steps .now{background:var(--hl);box-shadow:inset 0 0 0 1.5px var(--ink)}.ms-q{margin-bottom:14px!important;font-size:25px!important}
.ms-list{list-style:none;margin:10px 0 12px;padding:0;border-top:1.5px solid var(--ink)}.ms-list li{position:relative;padding:8px 40px 8px 34px;border-bottom:1px solid var(--line);line-height:1.35}.ms-list li::before{content:attr(data-n);position:absolute;left:6px;top:8px;font:700 19px/1.2 var(--head);color:var(--ink-3)}
.ms-list li.more{color:var(--ink-2)}.ms-list li.more::before{content:''}.ms-list li.did::before{content:'\\2713';color:var(--green)}.ms-list li.skip::before{content:'\\2013'}.ms-list li.did,.ms-list li.skip,.ms-list li.todo{color:var(--ink-2)}.ms-list li.now{background:var(--hl);font-weight:600}.ms-list li.now::before{color:var(--ink)}
.ms-list em,.ms-done em{position:absolute;right:8px;top:8px;font:700 19px/1.2 var(--head);font-style:normal}
.ms-list.short .did,.ms-list.short .skip,.ms-list .now{display:none}.ms-list:not(.short) .fold~.now{display:block}.ms-list .fold{padding:0}.ms-list .fold::before{content:none}
.ms-list .fold button{display:flex;align-items:center;gap:8px;width:100%;min-height:46px;padding:0 8px 0 6px;background:none;border:0;text-align:left;font:600 16px/1.2 var(--body);color:var(--ink-2)}.ms-list .fold span:not(.ico){flex:1}.ms-list .fold .ico:first-child{color:var(--green)}.ms-list .fold [aria-expanded=true] .ico:last-child{transform:rotate(180deg)}
.ms-now{border:2px solid var(--ink);background:var(--hl-2,#fffbe0);padding:10px 12px 12px;margin:0 0 14px;border-radius:4px}.ms-now small{display:block;font:700 15px/1.2 var(--head);letter-spacing:.02em;color:var(--ink-2)}.ms-now>b{display:block;font:600 18px/1.3 var(--body);margin:2px 0 8px;text-wrap:pretty}.ms-now p{margin:0 0 10px;color:var(--ink-2)}
.ms-learn{margin:0;color:var(--ink-2)}.ms-acts{display:flex;flex-wrap:wrap;gap:8px}.ms-acts .btn{flex:1 1 auto;padding-left:10px;padding-right:10px;white-space:nowrap}.ms-now .btn:not(.btn-go){background:var(--paper);box-shadow:inset 0 0 0 2px var(--ink)}.ms-acts:empty{display:none}
.ms-back{flex:none;display:flex;align-items:center;gap:12px;padding:10px max(14px,env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));background:var(--hl);border-top:2px solid var(--ink)}.ms-back p{flex:1;margin:0;font-size:15px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.ms-back .btn{flex:none}
@media (min-width:640px) and (max-height:560px){.ms-opts{grid-template-columns:1fr 1fr}.ms-panel .modal-body{display:grid;grid-template-columns:1.15fr 1fr;gap:0 18px;align-items:start}.ms-left{position:sticky;top:0}.ms-panel .ms-list{margin-top:0}.ms-panel .ms-now{margin-bottom:0}}
.ms-result{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:14px 4px 12px}
.ms-done{list-style:none;margin:0;padding:0}.ms-done li{position:relative;padding:6px 78px 6px 0;border-bottom:1px solid var(--line)}.ms-done small{display:block;font-size:14px;color:var(--ink-2)}.ms-done em{right:0;top:6px;color:var(--green)}.ms-done .weak em{color:var(--red)}.ms-done .skip em{color:var(--ink-3);font-size:17px}
.choice.read{background:var(--hl)}
.ms-debrief .choice,.ms-brief .choice{border-radius:4px}`;
