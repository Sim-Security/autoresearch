// Live site events: the calls, texts and people at your shoulder that make each day different. Content in events_data*.js, rules in events_rules.js, scenery in events_world.js.
//
// A call rings in a small card at the top of the screen. The player answers, puts it off once, or lets it go, and then somebody else decides.
// Answering opens a short talk: ask first, then decide. Some answers mean going there, and the talk goes on when the player arrives. Consequences move the five KPIs at once,
// and many come back later the same day or the next morning as a message.
// Pace: one call per 4 to 6 real minutes of free walking, five a day at most, never in a machine, a conversation, a dialog, an app or on a ladder.
//
// sim.events:
//   mode 'on' | 'few' | 'off' (kept in settings.events)      list, get(id)      fire(id, {open:true}) rings or opens one now      answer()  putOff()  letGo()
//   active -> { id, state:'ringing|talking' } | null      trip -> { id, at, text } | null      eligible() -> events that could ring now      log, due, openLog()      quiet = true holds everything back
// Bus: event:ring { id, title }   event:answer { id }   event:trip { id, at }   event:done { id, title, pick, best, score, missed }   event:later { id, text }
// URL: ?skip=1 switches the calls off for scripted tests, add &events=1 to have them back. ?event=<id> rings that one as soon as you walk.
import * as THREE from '../../vendor/three.js';
import { EVENTS as FIRST_HALF } from './events_data.js';
import { EVENTS as SECOND_HALF } from './events_data_b.js';
import { fits, choose, gap, worth, index, listOf, PER_DAY } from './events_rules.js';
import { createStages } from './events_world.js';
import { absMinutes } from './inspect_rules.js';
import { dateOf, longDate } from './daily.js';

export const EVENTS = [...FIRST_HALF, ...SECOND_HALF];
const VIA = { radio: { name: 'Radio', icon: 'radio', sound: 'radio', ring: 28 }, phone: { name: 'Phone', icon: 'phone', sound: 'phone', ring: 28 }, text: { name: 'Text message', icon: 'chat', sound: 'ui-tick', ring: 45 }, person: { name: 'Next to you', icon: 'person', sound: 'voice', ring: 28 } };
const KPI = { safety: 'Safety', quality: 'Quality', schedule: 'Schedule', cost: 'Cost', team: 'Team' }, TRIP = 300; // real seconds of walking before somebody else deals with it
const clock = (m) => { m = Math.floor(((m % 1440) + 1440) % 1440); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const shortDate = (abs) => { const [, n, m] = longDate(Math.floor(abs / 1440) + 1).split(' '); return `${n} ${m.slice(0, 3)}`; };
let sys = null;
export default { id: 'events', init(sim) { sys = sim.events = create(sim); }, update(dt) { sys.update(dt); } };

function create(sim) {
  const { ui, state, bus } = sim, { h, icon } = ui, { later, byId } = index(EVENTS), stages = createStages(sim), scripted = sim.params.has('skip') && !sim.params.has('events'); document.head.append(h('style', { id: 'css-events' }, CSS));
  const mem = () => state.get('events') || { seen: {}, due: [], log: [], n: 0 }, keep = (patch) => state.set('events', { ...mem(), ...patch }), mode = () => { const m = state.get('settings.events', 'on'); return m === false ? 'off' : m === true || !m ? 'on' : m; };
  let call = null, talk = null, trip = null, calm = 0, day = sim.time.day, slow = 0, quietFor = 30, again = null, wish = sim.params.get('event'); const rand = () => sim.rng(`events-${sim.time.day}-${mem().n}-${Math.floor(sim.time.minutes)}`)(); let wait = gap(mode(), rand, true);

  // ---- people and places -----------------------------------------------------------------------------
  const HAT = [[/^(hse|firstaid)/, '#1e8f4e'], [/^(crane|rig|scaf)/, '#e8590c'], [/^(hvac|plumb|medgas|elec|lv|bas|elev)/, '#2563c9'], [/^(form|rebar|lab|civil)/, '#f2c230'], [/^steel/, '#7a4a25'], [/^(fire|spr)/, '#c5281c'], [/^(dry|paint|floor|mill|glaze|roof)/, '#8d9498'], [/^(owner|icp|arch|eng|struct|insp|cx|med)/, '#22272b']];
  const who = (f) => { if (f && typeof f === 'object') return { hat: '#8d9498', ...f }; const w = sim.missions.impl?.who?.(f), n = sim.npc.get(f); return { id: f, name: w?.name || n?.name || 'Site office', job: w?.job || '', hat: HAT.find(([r]) => r.test(f || ''))?.[1] || '#ffffff' }; };
  const place = (p) => { if (!p) return null; if (typeof p === 'string') { const q = sim.map?.PLACES?.find((x) => x.id === p); return q ? { at: q.at, name: q.name, id: q.id } : null; } return { at: p.at, name: p.name }; };
  const metres = (m) => (state.get('settings.region') === 'us' ? Math.round(m * 3.281 / 10) * 10 + ' ft' : Math.round(m) + ' m');

  // ---- what an event does to the site ----------------------------------------------------------------
  const DO = {
    weather: (kind, o) => sim.weather?.set?.(kind, o), sound: (name, o) => sim.audio.play(name, o), bark: (id, text) => sim.npc.say(id, text), stage: (id) => stages.show(id), unstage: (id) => stages.hide(id),
    clock: (m) => { const now = sim.time.minutes % 1440; if (now + m < 1045) sim.time.minutes += m; }, flag: (f, v = 1) => state.set('flags.' + f, v),
  };
  const act = (list) => { for (const [verb, ...a] of list || []) { try { DO[verb]?.(...a); } catch (e) { sim.fault('event ' + verb, e); } } };
  const move = (fx, why) => { for (const k in fx || {}) sim.score?.kpi?.(k, fx[k], why); };
  const note = (row) => keep({ log: [{ t: Math.round(absMinutes(sim.time)), ...row }, ...mem().log].slice(0, 60) });
  function plan(list) { const now = absMinutes(sim.time), add = listOf(list).map((a) => (a.day ? { k: a.key, days: a.day } : { k: a.key, at: Math.round(now + (a.in ?? 30)) })); if (add.length) keep({ due: [...mem().due, ...add].slice(-24) }); }

  // ---- which one, and when ------------------------------------------------------------------------------
  const context = () => { const w = sim.weather, m = mem(), now = absMinutes(sim.time); return { min: sim.time.minutes % 1440, day: sim.time.day, weekday: dateOf(sim.time.day).getUTCDay(), weather: w?.kind || 'clear', gust: w?.gustKph || 0, temp: w?.tempC ?? 9, rained: m.rainAt != null && now - m.rainAt < 1200, zone: sim.zones.activeId, role: state.get('role') || 'project-coordinator', kpi: state.get('kpi') || {}, seen: m.seen || {}, flags: state.get('flags') || {}, lastGood: byId.get(m.log.find((x) => !x.later)?.id)?.good }; };
  const free = () => sim.input.mode === 'walk' && !ui.blocking && !sim.machines.active && !sim.time.paused && !sim.player.frozen && !sim.player.ladder && !sim.incidents?.busy;
  const settled = () => scripted || sim.params.has('skip') || state.get('onboarded');
  const today = () => { const t = mem().today; return t?.day === sim.time.day ? t.n : 0; };

  // ---- the card at the top ----------------------------------------------------------------------------------
  const slot = h('div', { class: 'ev-slot' }); ui.layers.notes.append(slot);
  new ResizeObserver(() => { if (slot.firstChild) document.body.style.setProperty('--ev-h', slot.offsetHeight + 8 + 'px'); }).observe(slot); // toasts start under the card
  function card(node) { slot.replaceChildren(...(node ? [node] : [])); document.body.classList.toggle('ev-on', !!node); }
  const hat = (w, size = 42) => h('span', { class: 'ev-hat' }, ui.hat?.(w.hat, '', size));
  function ring(ev, o = {}) {
    const v = VIA[ev.via] || VIA.radio, w = who(ev.from); call = { ev, t: 0, left: v.ring, bell: 0, put: !!o.again }; if (!o.again) { keep({ n: (mem().n || 0) + 1, today: { day: sim.time.day, n: today() + 1 }, seen: { ...mem().seen, [ev.id]: sim.time.day } }); act(ev.do); }
    const line = h('i', { class: 'ev-left' }); call.line = line; draw(); bus.emit('event:ring', { id: ev.id, title: ev.title }); return true;
    function draw() { card(h('div', { class: `ev-call ev-${ev.via || 'radio'}`, role: 'alertdialog', 'aria-label': `${v.name}, ${w.name}: ${ev.title}` }, h('div', { class: 'ev-who' }, hat(w), h('div', null, h('small', null, icon(v.icon, 16), v.name + (o.again ? ', calling again' : '')), h('b', null, w.name), h('span', null, ev.title))), h('div', { class: 'ev-btns' }, ui.press(h('button', { class: 'btn btn-go', type: 'button' }, ev.via === 'text' ? 'Read' : ev.via === 'person' ? 'Listen' : 'Answer'), answer), ui.press(h('button', { class: 'btn btn-plain', type: 'button' }, o.again ? 'Let it go' : 'Not now'), () => (o.again ? letGo() : putOff()))), line)); }
  }
  function ringing(dt) { const c = call, v = VIA[c.ev.via] || VIA.radio; c.t += dt; if ((c.bell -= dt) <= 0 && c.t < v.ring * .75) { c.bell = c.ev.via === 'text' ? 60 : 9; sim.audio.play(v.sound); try { navigator.vibrate?.([90, 60, 90]); } catch { /* not allowed */ } } c.line.style.transform = `scaleX(${Math.max(0, 1 - c.t / c.left)})`; if (c.t > c.left) { if (c.put) letGo(); else putOff(true); } }
  function putOff(quiet) { if (!call) return false; const { ev } = call; if (call.put) return letGo(); call = null; card(null); again = { ev, t: 45 }; if (!quiet) ui.toast('They will try once more in a minute.', { title: 'Not now', icon: 'clock', ms: 3000 }); return true; }
  function letGo() { if (!call) return false; const { ev } = call; call = null; card(null); missed(ev, ev.miss || { say: 'They sorted it out without you.' }); return true; }
  function answer() { if (!call) return false; const { ev } = call; call = null; card(null); bus.emit('event:answer', { id: ev.id }); open(ev, ev); return true; }
  function missed(ev, m, title) { const w = who(m.from || ev.from); move(m.fx, ev.title); act(m.do); plan(m.after); note({ id: ev.id, title: ev.title, who: w.name, text: m.say, missed: true }); ui.toast(m.say, { title: title || 'You missed ' + w.name, icon: 'phone', ms: 7000 }); quietFor = 30; bus.emit('event:done', { id: ev.id, title: ev.title, pick: null, best: false, score: 0, missed: true }); }

  // ---- the talk ------------------------------------------------------------------------------------------------
  function open(ev, scene, o = {}) {
    const v = VIA[scene.via || (o.there ? 'person' : ev.via)] || VIA.radio, w = who(scene.from || ev.from), body = h('div', { class: 'ev' }), order = scene.keep ? scene.options : sim.rng(`${ev.id}-${sim.time.day}-${scene === ev ? 0 : 1}`).shuffle([...scene.options]), asked = new Set(), at = place(o.there ? null : ev.place), text = v === VIA.text;
    const m = ui.modal({ class: 'ev-dlg', body, actions: [], dismiss: false, onClose: () => { talk = null; quietFor = 30; const f = after; after = null; f?.(); } }); talk = { ev, scene, modal: m }; let after = null; if (scene !== ev) act(scene.do);
    const top = () => h('header', { class: 'ev-top' }, hat(w, 52), h('div', null, h('b', null, w.name), h('small', null, w.job)), h('dl', null, h('div', null, h('dt', null, icon(v.icon, 15), v.name), h('dd', null, clock(sim.time.minutes)))));
    const heard = h('div', { class: 'ev-heard' + (text ? ' text' : '') }, h('p', null, scene.say)), asks = h('div', { class: 'ev-asks' }), opts = h('div', { class: 'ev-opts' }, order.map((x, i) => h('button', { type: 'button', data: { n: 'ABCD'[i], i: scene.options.indexOf(x), ...(x.best ? { best: 1 } : {}) }, onClick: () => pick(x) }, h('span', null, x.t))));
    const drawAsks = () => asks.replaceChildren(...(scene.ask || []).filter((q) => !asked.has(q)).map((q) => h('button', { type: 'button', onClick: () => { asked.add(q); heard.append(h('p', { class: 'you' }, q.t), h('p', null, q.say)); sim.audio.play('ui-tap'); drawAsks(); heard.lastChild.scrollIntoView?.({ block: 'nearest' }); } }, icon('chat', 18), h('span', null, q.t))));
    drawAsks(); body.classList.add('two'); body.replaceChildren(top(), h('h2', null, scene.title || ev.title), heard, scene.ask?.length ? asks : '', h('h3', null, 'What do you say?'), opts);
    const button = (label, cls, fn, ic) => h('button', { class: 'btn ' + cls, type: 'button', onClick: () => { after = fn || null; m.close(); } }, ic && icon(ic, 18), label);
    function pick(x) {
      move(x.fx, ev.title); act(x.do); plan(x.after); if (x.flag) state.set('flags.' + x.flag, 1); const parts = [h('p', { class: 'ev-you' }, x.t), h('div', { class: 'ev-heard' + (text ? ' text' : '') }, h('p', null, x.say))]; let acts = [];
      if (x.go) { const g = x.go, p = place(g.at) || { at: [43, -.15, 39.4], name: 'Main entrance' }; body.replaceChildren(top(), h('h2', null, scene.title || ev.title), ...parts, fxLine(x.fx) || '', h('p', { class: 'ev-go' }, icon('walk', 20), h('span', null, g.text))); acts = [button('Take me there', 'btn-plain', () => travel(ev, g, p, true), 'map'), button('Walk there', 'btn-primary', () => travel(ev, g, p), 'walk')]; }
      else if (x.scene) { after = () => open(ev, x.scene, o); m.close(); return; }
      else {
        const sc = worth(x, scene.options), best = scene.options.find((q) => q.best) || scene.options.find((q) => q.go); settle(ev, x, sc, scene, w); const topic = (ev.learn || []).map((id) => sim.knowledge.topics.get(id)).find(Boolean);
        body.replaceChildren(top(), h('h2', null, scene.title || ev.title), ...parts, fxLine(x.fx) || '', best && !x.best && !x.ok ? h('p', { class: 'ev-better' }, h('b', null, 'Stronger answer: '), best.t) : '', x.ok ? h('p', { class: 'ev-better' }, h('b', null, 'Also defensible. '), 'There is more than one good answer here.') : '', scene.why || ev.why ? h('div', { class: 'ev-why' }, h('h3', null, 'What a strong professional does'), h('p', null, scene.why || ev.why)) : '');
        acts = [at && sim.map?.walkTo && button('Show me where', 'btn-plain', () => sim.map.walkTo({ name: at.name, at: at.at, id: at.id }), 'target'), topic && ui.apps.get('academy') && button('Read more', 'btn-plain', () => ui.apps.open('academy', { topic: topic.id }), 'book'), button('Back to work', 'btn-primary')].filter(Boolean);
      }
      body.classList.remove('two'); m.actions.replaceChildren(...acts); body.parentElement.scrollTop = 0; acts[acts.length - 1].focus({ preventScroll: true });
    }
    sim.audio.play(o.there ? 'voice' : text ? 'ui-tap' : 'radio', { volume: .6 }); return m;
  }
  const fxLine = (fx) => { const k = Object.entries(fx || {}).filter(([, n]) => n); return k.length ? h('p', { class: 'ev-fx' }, k.map(([n, d]) => h('span', { class: d > 0 ? 'up' : 'dn' }, `${KPI[n] || n} ${d > 0 ? '+' : '\u2212'}${Math.abs(d)}`))) : null; };
  function settle(ev, x, sc, scene, w) { for (const t of ev.learn || []) sim.score?.learn?.(t); sim.score?.xp?.(8 + Math.round((sc ?? 80) / 10), ev.title); sim.score?.note?.(`${ev.title}: ${x.t}`); note({ id: ev.id, title: ev.title, who: w.name, text: x.t, score: sc }); sim.audio.play(sc == null || sc >= 90 ? 'ui-good' : 'ui-tap'); bus.emit('event:done', { id: ev.id, title: ev.title, pick: scene.options.indexOf(x), best: !!x.best, score: sc, missed: false }); }

  // ---- going to look -----------------------------------------------------------------------------------------------
  function travel(ev, g, p, ride) {
    trip = { ev, g, at: new THREE.Vector3(...p.at), name: p.name || g.text, t: 0, far: h('span') }; bus.emit('event:trip', { id: ev.id, at: p.at }); const target = { name: trip.name, at: p.at, id: p.id };
    const mine = trip, stop = () => { if (trip === mine) endTrip(true); }; if (g.stand) stages.bring(g.scene.from || ev.from, who(g.scene.from || ev.from), g.stand, g.yaw ?? 0);
    card(h('div', { class: 'ev-call ev-trip' }, h('span', { class: 'ev-pin' }, icon('walk', 22)), h('div', null, h('b', null, g.text.replace(/Level (\d)/, 'Level\u00a0$1')), trip.far), sim.map?.takeTo && ui.press(h('button', { class: 'btn btn-go', type: 'button' }, 'Take me'), () => sim.map.takeTo(target)), ui.press(h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'I cannot go' }, icon('x', 22)), stop)));
    if (ride && sim.map?.takeTo) sim.map.takeTo(target); else sim.map?.walkTo?.(target);
  }
  // Set down by "Take me": face the thing, and have a moment to see it before anybody talks
  bus.on('map:arrive', () => { const t = trip, p = sim.player.pos; if (!t?.g.see || Math.hypot(p.x - t.at.x, p.z - t.at.z) > 7) return; t.driven = true; sim.player.lookAt(...t.g.see); sim.player.syncCamera(1, 0); });
  function endTrip(late) { const t = trip; if (!t) return; trip = null; card(null); if (sim.map?.waypoint) sim.map.clear?.(true); if (late) missed(t.ev, t.g.late || { say: 'You did not get there in time. They decided without you.', fx: { team: -1 } }, 'Too late'); else open(t.ev, t.g.scene, { there: true }); }
  function walking(dt) { const t = trip, p = sim.player.pos, d = Math.hypot(p.x - t.at.x, p.z - t.at.z), lv = Math.abs(p.y - t.at.y); t.t += dt; const s = `${metres(Math.max(d, lv > 2.4 ? lv : 0))} away`; if (s !== t.s) t.far.textContent = t.s = s; if (d < (t.g.r || 4.5) && lv < 2.4) { if ((t.here = (t.here || 0) + dt) > (t.driven ? 1.6 : .5)) endTrip(false); } else if (t.t > TRIP) endTrip(true); }

  // ---- messages that come back later -------------------------------------------------------------------------------
  function deliver() {
    const m = mem(), now = absMinutes(sim.time), min = sim.time.minutes % 1440; if (min < 424 || min > 1060) return false; const i = m.due.findIndex((d) => (d.days != null ? d.days <= 0 : now >= d.at)); if (i < 0) return false;
    const a = later.get(m.due[i].k); keep({ due: m.due.filter((_, k) => k !== i) }); if (!a) return true; if (a.event && byId.has(a.event)) { ring(byId.get(a.event)); return true; }
    const w = who(a.from || a.ev.from); move(a.fx, a.ev.title); act(a.do); note({ id: a.ev.id, title: a.ev.title, who: w.name, text: a.say, later: true }); sim.audio.play(a.via === 'text' ? 'ui-tick' : 'radio', { volume: .7 }); ui.toast(a.say, { title: `${w.name}: ${a.ev.title.toLowerCase()}`, icon: 'chat', kind: Object.values(a.fx || {}).some((v) => v < 0) ? 'warn' : 'info', ms: 9000 }); bus.emit('event:later', { id: a.ev.id, text: a.say }); quietFor = 25; return true;
  }
  function newDay() { day = sim.time.day; call = again = null; trip = null; card(null); stages.clear(); keep({ due: mem().due.map((d) => (d.days != null ? { ...d, days: d.days - 1 } : d)) }); wait = gap(mode(), rand, true); }

  // ---- the radio log ---------------------------------------------------------------------------------------------------
  const rows = () => mem().log.map((e) => ({ when: `${shortDate(e.t)} ${clock(e.t)}`, who: `${e.who}: ${e.title}`, text: e.later || e.missed ? e.text : `You: ${e.text}`, kind: e.missed ? 'bad' : e.score >= 90 ? 'good' : null }));
  const modes = () => ui.segmented([{ value: 'on', label: 'All' }, { value: 'few', label: 'Fewer' }, { value: 'off', label: 'Off' }], mode(), (v) => { api.mode = v; });
  const HOW = 'The radio, the phone and people stopping you with something that will not wait. At most one in four minutes.';
  function mountLog(el) { const list = rows(); el.append(h('div', { class: 'ev-log' }, h('section', null, h('h2', null, 'Live calls'), h('p', null, HOW), modes()), h('section', null, h('h2', null, 'What came in'), list.length ? ui.log(list) : h('p', null, 'Nothing yet. The first call comes a few minutes after you start walking.')))); return {}; }
  ui.apps.register({ id: 'radio', name: 'Radio log', icon: 'radio', group: 'site', order: 9, blurb: 'Calls that came in, what you said, and what came of it', mount: (el) => mountLog(el) });
  // The settings app belongs to somebody else. It gets a section of its own there unless it already has one.
  bus.on('app:open', ({ id }) => { if (id !== 'settings') return; const cols = ui.layers.screen.querySelectorAll('.app-settings .st-col'), col = cols[cols.length - 1]; if (!col || ui.layers.screen.querySelector('[data-set=events]')) return; col.prepend(h('section', { class: 'st-sec', data: { set: 'events' } }, h('header', null, h('h2', null, 'Live calls')), h('div', { class: 'st-row' }, h('div', { class: 'st-l' }, h('b', null, 'How often the radio calls you'), h('small', null, HOW)), modes()))); });

  const api = {
    EVENTS, list: EVENTS, get: (id) => byId.get(id), stages, context, eligible: () => EVENTS.filter((e) => fits(e, context())), quiet: false, answer, putOff, letGo,
    get mode() { return mode(); }, set mode(v) { state.set('settings.events', v); wait = gap(v, rand); if (v === 'off') { if (call) { call = null; card(null); } again = null; } },
    get active() { return call ? { id: call.ev.id, state: 'ringing' } : talk ? { id: talk.ev.id, state: 'talking' } : null; }, get trip() { return trip && { id: trip.ev.id, at: trip.at, text: trip.g.text }; }, get log() { return mem().log; }, get due() { return mem().due; }, get wait() { return wait; }, set wait(v) { wait = v; },
    openLog: () => ui.apps.open('radio'),
    fire(id, o = {}) { const ev = byId.get(id); if (!ev || talk) return false; if (call) { call = null; card(null); } if (trip) { trip = null; card(null); } again = null; ring(ev); if (o.open) answer(); return true; },
    deliverAll() { let n = 0; while (n < 40 && deliver()) n++; return n; },
    update(dt) {
      if (sim.time.day !== day) newDay(); stages.update(ui.blocking || sim.time.paused ? 0 : dt); if ((slow += dt) > 3) { slow = 0; const w = sim.weather; if (w?.precip > .25 && !w.isSnow) { const now = Math.round(absMinutes(sim.time)); if (!(now - mem().rainAt < 20)) keep({ rainAt: now }); } }
      if (api.quiet || !free() || !settled()) { calm = 0; return; } calm += dt; if (calm < .8) return; if (trip) return walking(dt); if (call) return ringing(dt);
      if (quietFor > 0) { quietFor -= dt; if (!again && !wish) return; } if (calm < 3) return; if (wish) { const id = wish; wish = null; if (byId.has(id)) { ring(byId.get(id)); return; } }
      if (again) { if ((again.t -= dt) <= 0) { const { ev } = again; again = null; ring(ev, { again: true }); } return; } if (mode() === 'off') return; if (deliver()) return; if (scripted) return;
      if ((wait -= dt) > 0) return; if (today() >= PER_DAY[mode()]) { wait = 60; return; } const ev = choose(EVENTS, context(), rand); wait = ev ? gap(mode(), rand) : 40; if (ev) ring(ev);
    },
  };
  return api;
}

const CSS = `
.ev-slot{position:absolute;left:calc(8px + var(--sl));right:calc(8px + var(--sr));top:calc(var(--st) + var(--hud-y,118px));display:flex;justify-content:center;pointer-events:none}
.ui-open .ev-slot,.no-hud .ev-slot{visibility:hidden}body.ev-on .layer-toast{padding-top:calc(var(--st) + var(--hud-y,118px) + var(--ev-h,150px))}body.ev-on.app-open .layer-toast{padding-top:calc(var(--st) + 62px)}
.ev-call{position:relative;pointer-events:auto;width:min(430px,100%);background:var(--paper);border:2px solid var(--ink);border-radius:5px;overflow:hidden;animation:toast-in .24s cubic-bezier(.2,.9,.3,1.2)}
.ev-who{display:flex;gap:10px;align-items:center;padding:8px 12px 6px 10px}.ev-who>div{min-width:0}.ev-who small{display:flex;align-items:center;gap:5px;font-size:14px;font-weight:600;color:var(--ink-2)}.ev-who b{display:block;font:700 22px/1.08 var(--head)}.ev-who span{line-height:1.25}.ev-hat{flex:none;display:block}
.ev-trip{display:flex;align-items:center;gap:8px;padding:6px 4px 6px 0;min-height:60px}.ev-trip>div{flex:1;min-width:0;line-height:1.2}.ev-trip b{display:block;font:700 18px/1.12 var(--head);text-wrap:balance}.ev-trip div span{font-size:14.5px;color:var(--ink-2);white-space:nowrap}.ev-trip .btn{padding:8px 12px;pointer-events:auto}.ev-trip .icon-btn{pointer-events:auto}.ev-pin{flex:none;width:40px;align-self:stretch;margin:-6px 0;display:grid;place-items:center;background:var(--hl);border-right:2px solid var(--ink)}
.ev-btns{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:2px 10px 12px}.ev-btns .btn{min-height:46px;pointer-events:auto}
.ev-left{position:absolute;left:0;right:0;bottom:0;height:4px;background:var(--red);transform-origin:0 50%}
.ev-dlg h2{font:700 29px/1.05 var(--head);margin:10px 0 10px;text-wrap:balance}.ev-dlg h3{font:700 20px/1.1 var(--head);margin:14px 0 8px}
.ev-top{display:flex;align-items:center;gap:12px;padding:4px 0 10px;border-bottom:2px solid var(--ink)}.ev-top>div{flex:1;min-width:0}.ev-top b{display:block;font:700 23px/1.05 var(--head)}.ev-top small{font-size:15px;color:var(--ink-2)}
.ev-top dl{margin:0;text-align:right;flex:none}.ev-top dt{display:flex;gap:5px;align-items:center;justify-content:flex-end;font-size:14px;color:var(--ink-2)}.ev-top dd{margin:0;font:700 23px/1.1 var(--head)}
.ev-heard p{margin:0 0 9px;font-size:17px;line-height:1.42;text-wrap:pretty}.ev-heard .you,.ev-you{color:var(--blue);font-weight:600}.ev-you{margin:0 0 9px;line-height:1.35}.ev-heard .you::before,.ev-you::before{content:'You: '}
.ev-heard.text p:not(.you){border:2px solid var(--ink);border-radius:5px;padding:9px 12px;background:#fff}
.ev-asks{display:grid;gap:0;border-top:1px solid var(--line)}.ev-asks:empty{display:none}.ev-asks button{display:flex;gap:9px;align-items:center;text-align:left;min-height:46px;padding:6px 2px;color:var(--blue);font:600 16px/1.3 var(--body);border-bottom:1px solid var(--line)}.ev-asks svg{flex:none}.ev-asks button:active{background:var(--hl)}
.ev-opts{display:grid;gap:8px;padding-bottom:12px}.ev-opts button{display:grid;grid-template-columns:30px 1fr;align-items:center;text-align:left;min-height:52px;padding:9px 12px 10px 8px;border:2px solid var(--ink);border-radius:4px;background:var(--paper);font:600 16px/1.32 var(--body)}.ev-opts button::before{content:attr(data-n);font:700 21px/1 var(--head);text-align:center;color:var(--ink-3)}.ev-opts button:active{background:var(--hl)}.has-mouse .ev-opts button:hover{background:#fff9c4}
.ev-fx{display:flex;flex-wrap:wrap;gap:4px 14px;margin:0 0 10px;font:700 20px/1.2 var(--head)}.ev-fx .up{color:var(--green)}.ev-fx .dn{color:var(--red)}
.ev-better{margin:0 0 10px;padding:8px 12px;background:#fff8c9;border:1.5px solid var(--ink)}.ev-why{border-top:2px solid var(--ink)}.ev-why p{margin:0 0 8px;text-wrap:pretty}
.ev-go{display:flex;gap:10px;align-items:center;margin:4px 0 8px;padding:10px 12px;background:var(--hl);border:2px solid var(--ink);font-weight:600}.ev-go svg{flex:none}
.app-radio{background:var(--sheet)}.ev-log{max-width:760px;margin:0 auto;padding:12px;display:grid;gap:12px}.ev-log section{background:var(--paper);border:2px solid var(--ink);padding:14px}.ev-log h2{font:700 26px/1 var(--head);margin:0 0 8px}.ev-log p{margin:0 0 10px}
@media (orientation:landscape) and (max-height:600px){.ev-slot{justify-content:flex-end}.ev-call{width:min(470px,56vw)}.ev-call:not(.ev-trip){display:grid;grid-template-columns:1fr auto;align-items:center}.ev-btns{padding:8px 10px 10px 0}.ev-btns .btn{padding:8px 14px}
 .modal.ev-dlg{width:min(860px,100%)}.ev.two{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:auto auto auto 1fr;column-gap:22px}.ev.two>.ev-top{grid-column:1/3}.ev.two>h2,.ev.two>.ev-heard,.ev.two>.ev-asks{grid-column:1}.ev.two>h3{grid-area:2/2;margin:14px 0 6px}.ev.two>.ev-opts{grid-area:3/2/5/3;align-content:start}}
`;
