// Mission runner: one active mission at a time, every step type of docs/ARCHITECTURE.md section 8, debrief with stars, and the rhythm of the site day.
// sim.missions.impl:
//   start(id, {restart, force, brief:false})   leave() keeps the progress   abort() drops it   resume()   skip()   panel() mission sheet   finishStep(score, note) test helper
//   active -> {id, mission, index, step, steps} | null   status(m) -> {state:'open|locked|active|paused|done', stars, best, after}   board(role)   next(role)   endDay()
// sim.objective = { text, hint, at:Vector3|null, step (1-based), steps, mission (title), missionId, type, optional, progress:{have, need}|null, action:{label, run}|null } or null,
//   announced with 'objective:change'. at is kept up to date in place while people and machines move. Emit 'objective:open' (or call panel()) when the player taps it.
// Events: mission:start / mission:step { id, mission, step (the step object), index, steps, daily } · mission:done { id, title, role, score, stars, first, daily } · mission:leave { id }
//   day:beat { id, title } · day:end { day, report } · day:start { day, date }
// Step extras on top of the contract: at may be a map place id; any step may have time:'13:00' (the clock moves on to it), learn:[ids], zone (where a missing id would be found), hint.
// Nothing in a mission can lock the player in: an id that does not exist is looked for in floors that are not built yet, then ticked off with a console note, and every step can be skipped.
import * as THREE from '../../vendor/three.js';
import { LEVELS, SITE, ROLES } from '../config.js';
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
  let cur = null, st = null, waiting = null, calm = 0, tick = 0, saveT = 0, open = null, called = '', beat = null, asked = 0, dayT = 0; const seen = new Set(), V = new THREE.Vector3();
  const free = sim.params.has('skip'), rhythm = !free || sim.params.has('daily'); // scripted tests open the site with skip=1 and want no interruptions
  const memo = (id) => state.get('missions')?.[id] || {}, keep = (id, patch) => state.set('missions', { ...(state.get('missions') || {}), [id]: { ...memo(id), ...patch } });
  const note = (text) => console.info(`[mission] ${cur?.m.id || ''} step ${(cur?.i ?? 0) + 1}: ${text}`), score = () => sim.score;
  const who = (id) => { const n = id && sim.npc.get(id), t = TEAM[id]; return n?.name || t ? { id, name: n?.name || t[0], job: n?.job || t?.[1] || sim.cfg.TRADES[n?.trade] || '' } : null; };
  const place = (at) => { if (!at) return null; if (typeof at === 'string') { const p = sim.map?.PLACES?.find((x) => x.id === at); return p ? new THREE.Vector3(...p.at) : null; } if (Array.isArray(at)) return at.every(Number.isFinite) ? new THREE.Vector3(...at) : null; return at.isVector3 ? at.clone() : null; };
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
        if (!st.gone) return; const d = sim.npc.dialogues.get(s.dialogue) || sim.npc.dialogues.get(s.npc); if (d) { note(`${s.npc} is not on site, taking the conversation by radio.`); st.radio = true; whenFree(() => radio(s.npc, typeof d === 'function' ? d(sim, null) : d)); } else auto(`${s.npc} is not on site and has nothing to say.`);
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
      on: { 'app:task': (p) => { const s = st.step; if (p.app !== s.app || (s.task && !st.any && p.task !== s.task)) return; finish(p.score ?? 100, taskOf(s)?.title || null); if (H[cur?.m.steps[cur.i]?.type]?.dialog || !st) ui.toast('Close the tablet when you have read the result.', { icon: 'check' }); }, 'app:open': (p) => { if (p.id === st.step.app) st.opened = true; }, 'app:close': (p) => { if (p.id === st.step.app && st.opened && (!st.step.task || st.any)) finish(); } },
    },
    machine: {
      text: (s) => { const m = sim.machines.get(s.machine); return m ? `Take the seat: ${m.name}` : 'Take the seat'; },
      begin() { const s = st.step, m = sim.machines.get(s.machine); if (!m || !sim.machines.impl) return auto(`no machine ${s.machine}.`); if (s.task && !(m.tasks || []).some((t) => t.id === s.task)) { note(`machine ${s.machine} has no task ${s.task}, any task counts.`); st.any = true; } if (!(m.tasks || []).length) st.sit = true; sim.machines.impl.suggest?.(s.machine, s.task); const p = m.seat && (() => { try { return m.seat(sim); } catch { return null; } })(); st.at = p ? new THREE.Vector3().copy(p) : null; },
      update() { const m = sim.machines.get(st.step.machine); if (sim.machines.active === m) { if (st.at) { st.kept = st.at; st.at = null; } return; } if (st.kept) { st.at = st.kept; st.kept = null; } try { const p = m?.seat?.(sim); if (p && st.at) st.at.copy(p); } catch { /* it keeps its last place */ } },
      on: { 'machine:task': (p) => { const s = st.step; if (p.machine === s.machine && (!s.task || st.any || p.task === s.task)) finish(p.score, sim.machines.get(s.machine)?.tasks?.find((t) => t.id === p.task)?.title); }, 'machine:task-fail': (p) => { if (p.machine === st.step.machine) publish({ hint: 'Stopped: ' + p.reason }); }, 'machine:exit': (p) => { if (p.machine === st.step.machine && st.sit) finish(); } },
    },
    choice: { dialog: true, text: (s) => s.title || 'A decision is waiting for you', begin() { if (!st.step.options?.length) return auto('choice without options.'); ask(choice); } },
    quiz: { dialog: true, text: 'Answer a few questions', begin() { st.qs = (st.step.ids || []).map((id) => sim.knowledge.quiz.get(id) || (note(`no quiz ${id}.`), null)).filter(Boolean); if (!st.qs.length) return auto('no quiz questions.'); ask(quiz); } },
    note: { dialog: true, text: (s) => s.title || 'Read this', begin() { ask(readNote); } },
  };
  // A level is entered where the map puts you; an outdoor item is approached directly
  function entry(there, d) { if (there.code === 'site') return d.pos.clone(); const list = (sim.map?.PLACES || []).filter((p) => p.view === there.code); if (!list.length) return new THREE.Vector3(7.35, LEVELS[there.code].y, 18); const p = sim.player.pos; let b = list[0], bd = 1e9; for (const q of list) { const e = Math.hypot(q.at[0] - p.x, q.at[2] - p.z); if (e < bd) { bd = e; b = q; } } return new THREE.Vector3(...b.at); }
  function release() { if (st?.lent && st.npc) { st.npc.dialogue = st.was; st.lent = false; } }

  // ---- dialogs -------------------------------------------------------------------------------------------
  const fxLine = (fx) => { const k = Object.entries(fx || {}).filter(([, v]) => v); return k.length ? h('p', { class: 'ms-fx' }, k.map(([n, v]) => h('span', { class: v > 0 ? 'up' : 'dn' }, `${KPI_NAME[n] || n} ${v > 0 ? '+' : '\u2212'}${Math.abs(v)}`))) : null; };
  const head = (id, title, kicker) => { const w = who(id); return h('div', { class: 'ms-who' }, ui.hat && h('span', { class: 'ms-hat' }, ui.hat(hatOf(id), '', 46)), h('div', null, w && h('b', null, w.name), w && h('small', null, w.job), !w && kicker && h('small', null, kicker), title && h('h2', null, title))); };
  const hatOf = (id = '') => (/^(hse|firstaid)/.test(id) ? '#1e8f4e' : /^(crane|rig|scaf)/.test(id) ? '#e8590c' : /^(hvac|plumb|medgas|elec|lv|bas|elev)/.test(id) ? '#2563c9' : /^(form|rebar|lab|civil)/.test(id) ? '#f2c230' : /^steel/.test(id) ? '#7a4a25' : /^(fire|spr)/.test(id) ? '#c5281c' : /^(dry|paint|floor|mill|glaze|roof)/.test(id) ? '#8d9498' : /^(owner|icp|arch|eng|struct|insp|cx|med)/.test(id) ? '#22272b' : '#ffffff');
  // Dialog steps open by themselves, and open again a little later if the player puts them away
  function ask(fn) { const mine = st; st.reask = () => whenFree(() => { if (st === mine) fn(); }); st.action = { label: 'Answer now', run: () => { if (st === mine && !st.shown) fn(); } }; publish(); st.reask(); }
  const clearToasts = () => (score()?.hush ? score().hush() : ui.layers.toast.replaceChildren());
  function dialog(o) { const mine = st; st.shown = true; clearToasts(); const m = open = ui.modal({ ...o, class: 'ms-dlg ' + (o.class || ''), onClose: (v) => { if (open === m) open = null; mine.shown = false; o.onClose?.(v); if (st === mine && !mine.done && !mine.finishing) mine.again = 14; } }); return m; }
  function choice() {
    const s = st.step, mine = st, order = cur.shuffle(s.options.map((o, i) => ({ o, i })), cur.i), best = s.options.find((o) => o.best);
    const body = h('div', null, head(s.who, s.title), h('p', { class: 'ms-say' }, s.text), h('div', { class: 'ms-opts' }, order.map(({ o }, k) => h('button', { type: 'button', data: { n: 'ABCDEF'[k], ...(o.best ? { best: 1 } : {}) }, onClick: () => pick(o) }, h('span', null, o.t)))));
    const m = dialog({ body, actions: [], onClose: () => { if (mine.answer) end(); } });
    const end = () => { if (st === mine) finish(mine.answer.score, mine.answer.text, mine.answer.extra); };
    function pick(o) {
      for (const k in o.fx || {}) score()?.kpi(k, o.fx[k], s.title || s.text.slice(0, 60)); if (o.learn) score()?.learn(o.learn); if (o.flag) state.set('flags.' + o.flag, 1); const sum = Object.values(o.fx || {}).reduce((a, b) => a + b, 0), sc = !best ? null : o.best ? 100 : sum > 0 ? 65 : sum < 0 ? 20 : 45; sim.audio.play(o.best || !best ? 'ui-good' : 'click');
      mine.answer = { score: sc, text: o.t, extra: !best || o.best ? null : { better: best.t } }; mine.finishing = true;
      body.replaceChildren(head(s.who, s.title), h('p', { class: 'ms-you' }, o.t), h('p', { class: 'ms-say' }, o.say || 'Noted.'), fxLine(o.fx), best && !o.best ? h('p', { class: 'ms-better' }, h('b', null, 'Stronger answer: '), best.t) : ''); m.actions.replaceChildren(h('button', { class: 'btn btn-primary', type: 'button', onClick: () => m.close('ok') }, 'Carry on')); body.parentElement.scrollTop = 0;
    }
  }
  function readNote() { const s = st.step, mine = st; mine.finishing = false; dialog({ kicker: s.kicker, title: s.title, body: [s.who && head(s.who), ...(String(s.text || '').split('\n\n').map((p) => h('p', { class: 'ms-say' }, p)))].filter(Boolean), actions: [{ label: 'Got it', kind: 'primary', value: 'ok' }], onClose: () => { mine.finishing = true; if (st === mine) finish(); } }); }
  function quiz() {
    const mine = st, qs = st.qs; mine.q ??= 0; mine.right ??= 0; const body = h('div'), m = dialog({ body, actions: [], onClose: () => { if (mine.q >= qs.length && st === mine) finish(mine.right / qs.length * 100, `${mine.right} of ${qs.length} right`); } });
    const show = () => {
      const q = qs[mine.q], order = cur.shuffle(q.options.map((t, i) => ({ t, i })), mine.q + 31), btns = h('div', { class: 'ms-opts' }, order.map(({ t, i }, k) => h('button', { type: 'button', data: { n: 'ABCDEF'[k], i, ...(i === q.answer ? { best: 1 } : {}) }, onClick: () => { const ok = i === q.answer; mine.right += ok ? 1 : 0; if (ok) score()?.learn(q.topic); sim.audio.play(ok ? 'ui-good' : 'fail'); for (const b of btns.children) { b.disabled = true; if (+b.dataset.i === q.answer) b.classList.add('ok'); else if (+b.dataset.i === i) b.classList.add('no'); } mine.q++; if (mine.q >= qs.length) mine.finishing = true; body.append(h('p', { class: 'ms-why' + (ok ? ' ok' : '') }, h('b', null, ok ? 'Right. ' : 'Not quite. '), q.why || '')); m.actions.replaceChildren(h('button', { class: 'btn btn-primary', type: 'button', onClick: () => (mine.q < qs.length ? show() : m.close('ok')) }, mine.q < qs.length ? 'Next question' : 'Carry on')); body.lastChild.scrollIntoView?.({ block: 'nearest' }); } }, h('span', null, t))));
      m.actions.replaceChildren(); body.replaceChildren(h('div', { class: 'ms-steps', 'aria-label': `Question ${mine.q + 1} of ${qs.length}` }, qs.map((_, k) => h('i', { class: k < mine.q ? 'on' : k === mine.q ? 'now' : null }))), h('h2', { class: 'ms-q' }, q.q), btns); body.parentElement.scrollTop = 0;
    }; show();
  }
  // A conversation with somebody who is not standing on the site right now
  function radio(id, dlg) {
    const mine = st, picks = []; let good = 0, scored = 0; const body = h('div'), m = dialog({ body, actions: [], onClose: () => { if (mine.over) finish(scored ? good / scored * 100 : null, who(id)?.name ? `Radio call with ${who(id).name}` : 'Radio call'); else mine.finishing = false; } });
    const apply = (o) => { for (const k in o.fx || {}) score()?.kpi(k, o.fx[k], 'Radio call'); if (o.learn) score()?.learn(o.learn); if (o.flag) state.set('flags.' + o.flag, o.value ?? 1); }, close = () => { mine.over = mine.finishing = true; m.close('ok'); };
    const go = (nid, said) => { const n = dlg?.nodes?.[nid]; if (!n?.say) return close(); apply(n); const list = (n.options || []).filter((o) => { try { return !o.when || o.when(sim, null); } catch { return false; } }); body.replaceChildren(head(id, null, 'On the radio'), said ? h('p', { class: 'ms-you' }, said) : '', h('p', { class: 'ms-say' }, String(typeof n.say === 'function' ? n.say(sim, null) : n.say).replace(/\{name\}/g, state.get('name') || 'boss')), h('div', { class: 'ms-opts' }, (list.length ? list : [{ t: 'Understood. Over and out.', to: 'end' }]).map((o, k) => h('button', { type: 'button', data: { n: 'ABCDEF'[k], ...(o.best ? { best: 1 } : {}) }, onClick: () => { picks.push(o); if (list.some((q) => q.best)) { scored++; if (o.best) good++; } apply(o); o.to && dlg.nodes[o.to]?.say ? go(o.to, o.t) : close(); } }, h('span', null, o.t))))); };
    go(dlg?.start || Object.keys(dlg?.nodes || {})[0]);
  }

  // ---- objective --------------------------------------------------------------------------------------------
  function publish(o = {}) {
    if (!cur || !st) { sim.objective = null; bus.emit('objective:change', null); return; } const s = st.step, d = H[s.type]; if (o.hint != null) st.hint = o.hint;
    sim.objective = { text: s.text || (typeof d?.text === 'function' ? d.text(s) : d?.text) || 'Carry on', hint: st.hint ?? s.hint ?? '', get at() { return this === sim.objective && st ? st.at || null : null; }, step: cur.i + 1, steps: cur.m.steps.length, mission: cur.m.title, missionId: cur.m.id, type: s.type, optional: !!cur.daily, progress: st.need ? { have: Math.min(st.have.size, st.need), need: st.need } : null, action: st.action || null, onTap: () => panel() };
    bus.emit('objective:change', sim.objective);
  }

  // ---- running --------------------------------------------------------------------------------------------------
  const payload = () => ({ id: cur.m.id, mission: cur.m, title: cur.m.title, step: cur.m.steps[cur.i], index: cur.i, steps: cur.m.steps.length, daily: !!cur.daily });
  const persist = () => { if (!cur || cur.daily) return; keep(cur.m.id, { status: 'active', step: cur.i, res: cur.res, kpi0: cur.kpi0, xp0: cur.xp0, logAt: cur.logAt }); state.set('run', cur.m.id); };
  function begin(i) {
    cur.i = i; const step = cur.m.steps[i], d = H[step?.type]; st = { step: step || {}, at: null, t: 0, hint: null }; persist(); if (step?.time && sim.time.minutes % 1440 < mins(step.time)) sim.time.minutes = mins(step.time);
    if (!d) { publish(); bus.emit('mission:step', payload()); return auto(`unknown step type ${step?.type}.`); } if (step.learn) for (const t of [].concat(step.learn)) score()?.learn(t);
    const mine = st; publish(); bus.emit('mission:step', payload()); if (st !== mine) return; d.begin?.(); if (st === mine && !st.done) publish();
  }
  function finish(sc = null, text = '', extra = {}) {
    if (!cur || !st || st.done) return; st.done = true; H[st.step.type]?.end?.(); const s = st.step, d = H[s.type]; cur.res[cur.i] = { t: (d?.dialog && s.title) || s.text || (typeof d?.text === 'function' ? d.text(s) : d?.text) || '', type: s.type, score: sc == null ? null : Math.round(Math.max(0, Math.min(100, sc))), note: text || '', ...(extra || {}) };
    const m = open; if (m && st.shown) { open = null; m.close(null); } if (!d?.dialog && !extra?.auto) sim.audio.play('good'); if (cur.i + 1 < cur.m.steps.length) begin(cur.i + 1); else { st = null; publish(); cur.daily ? endBeat() : whenFree(debrief); }
  }
  function skip() { if (!cur || !st) return false; note('skipped by the player.'); waiting = null; finish(0, 'Skipped', { skipped: true }); return true; }

  const opened = (m) => { const list = sim.missions.list(m.role), i = list.indexOf(m); return free || i <= 0 || !!memo(m.id).done || !!memo(m.id).status || !!memo(list[i - 1].id).done; };
  function status(m) { m = typeof m === 'string' ? sim.missions.get(m) : m; const x = memo(m.id), list = sim.missions.list(m.role), i = list.indexOf(m), isOpen = opened(m); return { state: cur?.m === m ? 'active' : x.status === 'active' ? 'paused' : x.done ? 'done' : isOpen ? 'open' : 'locked', stars: x.stars || 0, best: x.best ?? null, tries: x.tries || 0, step: x.step ?? 0, after: isOpen ? null : list[i - 1]?.title }; }
  const next = (role = state.get('role') || 'project-coordinator') => sim.missions.list(role).find((m) => !memo(m.id).done) || null;

  function start(id, o = {}) {
    const m = sim.missions.get(id); if (!m) { ui.toast('That mission is not on the board.', { kind: 'warn' }); console.info('[mission] unknown mission', id); return false; }
    if (cur?.m === m && !o.restart) { panel(); return true; } if (!o.force && !opened(m)) { ui.toast(`Finish "${status(m).after}" first.`, { title: m.title, icon: 'list' }); return false; }
    if (!m.steps?.length) { console.info('[mission] no steps in', id); return false; }
    if (cur && !cur.daily && cur.m !== m && !o.force) { ui.confirm('Change jobs?', `You are in the middle of "${cur.m.title}". Your progress there is kept.`, 'Change', 'Stay').then((y) => { if (y) start(id, { ...o, force: true }); }); return true; }
    if (cur) leave(true); const old = memo(id), again = !o.restart && old.status === 'active' && old.step < m.steps.length; if (m.time && !again) { const now = sim.time.minutes % 1440, t = mins(m.time); if (now < t || now > t + 20) sim.time.minutes = t; } // a job is always played at its own hour
    cur = { m, i: 0, res: again ? old.res || [] : [], kpi0: again && old.kpi0 ? old.kpi0 : { ...state.get('kpi') }, xp0: again ? old.xp0 ?? 0 : state.get('xp.byRole.' + m.role, 0) || 0, logAt: again ? old.logAt || 0 : sim.score?.log?.[0]?.t ?? 0, seenLog: sim.score?.log?.length || 0, shuffle: shuffler(id) }; if (!again) keep(id, { tries: (old.tries || 0) + 1, res: [], step: 0 }); beat = null;
    const i = again ? old.step : 0; cur.i = i; bus.emit('mission:start', payload()); const mine = cur, go = () => { if (cur === mine && !st) begin(i); }; if (o.brief === false || again) { go(); if (again) ui.toast(`Step ${i + 1} of ${m.steps.length}.`, { title: m.title, icon: 'list' }); } else brief(m, go); return true;
  }
  const ORDERED = /^(\$?[\d.,]+|Part \d|(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day)/; // numbers and weekdays stay in their natural order
  const shuffler = (id) => (list, k) => list.every((x) => ORDERED.test(typeof x.t === 'string' ? x.t : x.o?.label || x.o?.t || '')) ? list : sim.rng(`${id}-${k}`).shuffle(list);
  function leave(quiet) { if (!cur) return false; const was = cur; release(); waiting = null; if (open) { const m = open; open = null; st = null; m.close(null); } if (!was.daily) persist(); st = null; cur = null; if (!was.daily) state.set('run', null); publish(); bus.emit('mission:leave', { id: was.m.id, daily: !!was.daily }); if (!quiet && !was.daily) ui.toast('Your progress is kept. Pick it up again whenever you like.', { title: was.m.title, icon: 'pause' }); return true; }
  function abort() { if (!cur) return false; const { m, daily } = cur; leave(true); if (!daily) keep(m.id, { status: memo(m.id).done ? 'done' : undefined, step: 0, res: [] }); return true; }
  function resume() { const id = state.get('run'); if (cur || !id) return false; if (!sim.missions.get(id)) { state.set('run', null); return false; } return start(id, { force: true, brief: false }); }

  // ---- briefing, mission sheet, debrief --------------------------------------------------------------------------
  const roleName = (r) => ROLES[r]?.name || 'Everyone', stepText = (s) => s.text && s.type !== 'choice' && s.type !== 'note' ? s.text : typeof H[s.type]?.text === 'function' ? H[s.type].text(s) : H[s.type]?.text || '';
  const block = (m, extra = []) => ui.titleBlock({ title: m.title, sub: roleName(m.role), noLabel: 'Job', no: String((sim.missions.list(m.role).indexOf(m) + 1) || 1).padStart(2, '0'), cells: extra });
  const topics = (m) => (m.learn || []).map((id) => sim.knowledge.find(id)).filter(Boolean);
  function brief(m, go) { clearToasts();
    const g = who(m.giver), t = topics(m); let yes = false;
    ui.modal({ class: 'ms-dlg ms-brief', wide: true, body: [block(m, [{ k: 'Starts', v: m.time || clock(sim.time.minutes) }, { k: 'From', v: g?.name || 'Site office' }, { k: 'Steps', v: String(m.steps.length) }, memo(m.id).best != null && { k: 'Your best', v: String(memo(m.id).best) }].filter(Boolean)), g && head(m.giver), h('p', { class: 'ms-say' }, m.brief || ''), h('ol', { class: 'ms-list' }, m.steps.slice(0, 5).map((s) => h('li', null, stepText(s))), m.steps.length > 5 && h('li', { class: 'more' }, `and ${m.steps.length - 5} more`)), t.length > 0 && h('p', { class: 'ms-learn' }, h('b', null, 'You will learn: '), t.map((x) => x.title).join(', '))],
      actions: [{ label: 'Not now', value: 'no' }, { label: 'Start', kind: 'primary', value: 'go', onClick: () => { yes = true; } }], onClose: () => { if (yes) go(); else if (cur?.m === m && !st) { if (!memo(m.id).res?.length) abort(); else leave(); } } });
  }
  function panel() {
    if (!cur) return null; const m = cur.m, s = st?.step, o = sim.objective, at = o?.at, prior = s?.type === 'app' && s.task ? score()?.best(s.app, s.task) : s?.type === 'machine' && s.task ? score()?.bestMachine(s.machine, s.task) : null, near = at && Math.hypot(at.x - sim.player.pos.x, at.z - sim.player.pos.z) < 6; let mdl;
    const act = (label, ic, fn, cls = '') => h('button', { class: 'btn ' + cls, type: 'button', onClick: () => { mdl.close(); setTimeout(fn, 0); } }, icon(ic, 18), label), target = at && { name: o.text.length < 40 ? o.text : m.title, at: [at.x, Math.max(at.y, -5), at.z] };
    mdl = ui.modal({ class: 'ms-dlg ms-panel', wide: true, body: [cur.daily ? h('h2', null, m.title) : block(m), h('ol', { class: 'ms-list' }, m.steps.map((q, i) => { const r = cur.res[i], on = i === cur.i; return h('li', { class: i < cur.i ? (r?.skipped ? 'skip' : 'did') : on ? 'now' : 'todo' }, stepText(q), on && o?.progress ? ` (${o.progress.have} of ${o.progress.need})` : '', i < cur.i && r?.score != null && !r.skipped ? h('em', null, r.score) : ''); })), o?.hint && h('p', { class: 'ms-hint' }, o.hint),
      h('div', { class: 'ms-acts' }, o?.action && act(o.action.label, s.type === 'app' ? 'tablet' : 'chat', o.action.run, 'btn-go'), target && !near && sim.map?.walkTo && act('Show me the way', 'target', () => sim.map.walkTo(target)), target && !near && sim.map?.takeTo && act('Take me there', 'map', () => sim.map.takeTo(target)), prior != null && act(`Use my earlier result (${prior})`, 'check', () => { if (st?.step === s) finish(prior, 'Earlier result'); }))],
      actions: [{ label: cur.daily ? 'Not today' : 'Leave for now', onClick: () => { setTimeout(() => { if (cur?.daily) seen.add(cur.m.id + sim.time.day); leave(); }, 0); } }, { label: 'Skip this step', onClick: () => { setTimeout(() => { if (cur?.m === m && st?.step === s) (cur.daily ? Promise.resolve(true) : ui.confirm('Skip this step?', 'It counts as zero in your score, and two stars is the most you can get.', 'Skip it', 'Keep going')).then((y) => { if (y && st?.step === s) skip(); }); }, 0); } }, { label: 'Back to work', kind: 'primary' }] }); return mdl;
  }
  function total() { const r = cur.res.filter(Boolean), marks = r.filter((x) => x.score != null), sc = marks.length ? Math.round(marks.reduce((a, x) => a + x.score, 0) / marks.length) : 100, skipped = r.filter((x) => x.skipped).length; let stars = sc >= 90 ? 3 : sc >= 70 ? 2 : sc >= 50 ? 1 : 0; if (skipped) stars = Math.min(2, stars); return { sc, stars, skipped }; }
  function debrief() {
    const { m } = cur, { sc, stars, skipped } = total(), old = memo(m.id), first = !old.done, res = cur.res, was = old.best ?? 0;
    if (first && m.kpi && sc >= 50) for (const k in m.kpi) score()?.kpi(k, m.kpi[k] > 0 && sc < 70 ? Math.max(1, Math.round(m.kpi[k] / 2)) : m.kpi[k], m.title); const xp = first ? 40 + Math.round(sc * .8) : Math.round(Math.max(0, sc - was) * .8) + 5; score()?.xp(xp, m.title, { role: m.role });
    keep(m.id, { status: 'done', done: true, role: m.role, best: Math.max(was, sc), stars: Math.max(old.stars || 0, stars), score: sc, step: 0, res: [], doneAt: sim.time.day }); state.set('run', null);
    const k0 = cur.kpi0, log = (score()?.log || []).slice(0, Math.max(0, (score()?.log.length || 0) - (cur.seenLog < 80 ? cur.seenLog : 0))).filter((e) => e.t >= cur.logAt), kpis = (score()?.KPIS || []).map((k) => { const to = state.get('kpi.' + k.id), from = k0[k.id] ?? to, d = Math.round((to - from) * 10) / 10, mine = log.filter((e) => e.key === k.id && Math.sign(e.delta) === Math.sign(d)).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0]; return { ...k, from, to, delta: d, why: mine?.reason }; }).filter((k) => k.delta);
    const d = m.debrief, words = typeof d === 'function' ? d({ score: sc, stars, steps: res }) : d && typeof d === 'object' ? d[stars] ?? (sc >= 70 ? d.good : d.poor ?? d.mixed) ?? d.good ?? '' : d || '', verdict = ['Get help', 'It holds', 'Solid work', 'By the book'][stars], done = { id: m.id, title: m.title, role: m.role, score: sc, stars, first, daily: false };
    const todo = [...topics(m)].sort((a, b) => !!state.get('learned')?.[a.id] - !!state.get('learned')?.[b.id]).slice(0, 3), up = next(m.role), nxt = up && up !== m ? up : null, tips = res.filter((r) => r.better).slice(0, 3); cur = st = null; publish(); bus.emit('mission:done', done); sim.audio.play(stars ? 'mission-done' : 'fail');
    clearToasts(); ui.sheet({ class: 'ms-dlg ms-debrief', wide: true, body: [block(m, [{ k: 'Score', v: String(sc) }, { k: 'Best', v: String(Math.max(was, sc)) }, { k: 'Experience', v: '+' + xp }]), h('div', { class: 'ms-result' }, score()?.ui.stars(stars, 38), ui.stamp(verdict, stars >= 2 ? 'green' : stars ? 'blue' : 'red')), words && h('p', { class: 'ms-say' }, words),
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
    const t = sim.time; if (plan.day !== t.day) plan = { day: t.day, list: beats(t.day) }; const now = t.minutes;
    if (cur && !cur.daily && now > CLOSE) { t.minutes = CLOSE; return; } // the light and the crews stay until the job is done
    if (cur?.daily && now > cur.m.to) { seen.add(cur.m.id + t.day); leave(true); } if (!onSite()) { dayT = 0; return; } if ((dayT += dt) < 1) return;
    if (!cur) { if (now >= CLOSE && now - asked > (asked ? 45 : 0)) { asked = now; endDay(now >= NOISE); return; } const b = plan.list.find((x) => now >= x.from && now < x.to && !seen.has(x.id + t.day)); if (b) { if (called !== b.id + t.day) { called = b.id + t.day; ui.toast(b.call, { title: `${b.clock} ${b.title}`, icon: 'clock', ms: 6500 }); bus.emit('day:beat', { id: b.id, title: b.title }); } offer(b); } }
  }
  function endDay(must = false) {
    if (cur?.daily) leave(true); if (cur) return false; const S = score(); if (!S) { nextDay(); return true; } const n = nextWorkday(sim.time.day, state.get('settings.region')); let go = false;
    S.showDay(S.dayReport(), { dismiss: !must, lines: [{ title: 'Tomorrow', text: tomorrow(sim.time.day) }], actions: [!must && { label: 'Stay a little longer' }, { label: 'Sign and go home', kind: 'primary', onClick: () => { go = true; setTimeout(() => nextDay(n), 0); } }].filter(Boolean) }).promise.then(() => { if (!go && must) nextDay(n); }); return true;
  }
  async function nextDay(n = nextWorkday(sim.time.day, state.get('settings.region'))) {
    const from = sim.time.day; await ui.fade(() => { const report = score()?.closeDay(n); sim.time.day = n; sim.time.minutes = 6 * 60 + 52; asked = 0; seen.clear(); state.set('time', { day: n, minutes: sim.time.minutes }); if (sim.machines.active) sim.machines.exit(); const p = SITE.spawn; sim.player.teleport(p.x, sim.cfg.GRADE + .1, p.z, p.yaw * Math.PI / 180); sim.zones.update(0); bus.emit('day:end', { day: from, report }); }, longDate(n));
    bus.emit('day:start', { day: n, date: longDate(n) }); ui.toast('The gate opens at seven. ' + (sim.weather?.describe?.() ?? ''), { title: longDate(n), icon: 'calendar', ms: 6000 }); state.flush();
  }

  // ---- wiring ----------------------------------------------------------------------------------------------------------
  for (const type of new Set(Object.values(H).flatMap((d) => Object.keys(d.on || {})))) bus.on(type, (p) => { const f = st && !st.done && H[st.step.type]?.on?.[type]; if (f) f(p); });
  bus.on('objective:open', () => panel()); bus.on('boot:play', () => resume()); if (!sim.params.get('time') && state.get('time.day')) { sim.time.day = state.get('time.day'); sim.time.minutes = state.get('time.minutes', 420); }

  return {
    get active() { return cur && { id: cur.m.id, mission: cur.m, index: cur.i, step: cur.m.steps[cur.i], steps: cur.m.steps.length, daily: !!cur.daily, results: cur.res }; }, start, leave, abort, resume, skip, panel, finishStep: (sc, text) => finish(sc, text), status, next, who, endDay, nextDay,
    board: (role = state.get('role') || 'project-coordinator') => sim.missions.list(role).map((m) => ({ ...status(m), id: m.id, title: m.title, brief: m.brief, time: m.time, order: m.order, mission: m })),
    update(dt) {
      if (waiting) { if (!ui.blocking && sim.input.mode !== 'machine') { calm += dt; if (calm > .35) { const f = waiting; waiting = null; f(); } } else calm = 0; }
      if (st && !st.done) { if (st.again && !st.shown && !ui.blocking && (st.again -= dt) <= 0) { st.again = 0; st.reask?.(); } if ((tick += dt) > .2) { const d = tick; tick = 0; st.t += d; const f = H[st.step.type]?.update; if (f) f(d); } }
      if (rhythm) day(dt); if ((saveT += dt) > 10) { saveT = 0; state.set('time', { day: sim.time.day, minutes: Math.round(sim.time.minutes) }); }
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
.ms-list{list-style:none;counter-reset:n;margin:10px 0 12px;padding:0;border-top:1.5px solid var(--ink)}.ms-list li{counter-increment:n;position:relative;padding:8px 40px 8px 34px;border-bottom:1px solid var(--line);line-height:1.35}.ms-list li::before{content:counter(n);position:absolute;left:6px;top:8px;font:700 19px/1.2 var(--head);color:var(--ink-3)}
.ms-list li.more{counter-increment:none;color:var(--ink-2)}.ms-list li.more::before{content:''}.ms-list li.did::before{content:'\\2713';color:var(--green)}.ms-list li.skip::before{content:'\\2013'}.ms-list li.did,.ms-list li.skip,.ms-list li.todo{color:var(--ink-2)}.ms-list li.now{background:var(--hl);font-weight:600}.ms-list li.now::before{color:var(--ink)}
.ms-list em,.ms-done em{position:absolute;right:8px;top:8px;font:700 19px/1.2 var(--head);font-style:normal}
.ms-learn{margin:0;color:var(--ink-2)}.ms-acts{display:flex;flex-wrap:wrap;gap:8px}
.ms-result{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:14px 4px 12px}
.ms-done{list-style:none;margin:0;padding:0}.ms-done li{position:relative;padding:6px 78px 6px 0;border-bottom:1px solid var(--line)}.ms-done small{display:block;font-size:14px;color:var(--ink-2)}.ms-done em{right:0;top:6px;color:var(--green)}.ms-done .weak em{color:var(--red)}.ms-done .skip em{color:var(--ink-3);font-size:17px}
.choice.read{background:var(--hl)}
.ms-debrief .choice,.ms-brief .choice{border-radius:4px}`;
