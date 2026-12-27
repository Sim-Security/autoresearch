// Runs every operable machine: seat prompts, start sheet, walk-around inspection, controls, cameras, gauges, coaching, tasks and scores.
// A machine is a plain object given to sim.machines.add({...}) as described in docs/ARCHITECTURE.md section 8. Everything below is OPTIONAL
// on top of that contract; a machine that only follows the contract gets the full interface too:
//   buttons (or controls.buttons): [{ id, label | ()=>label, icon, hold, key:'use|jump|grab', press(sim), release(sim), active():bool, when():bool, warn():bool }]
//   controls.hints: { left:{up,down,left,right}, right:{...} }     words printed round the thumb pads
//   cameras[n]: { fov, look:false (no drag to look), orbit:true (get(camera, sim, look) uses look.yaw/pitch/zoom itself) }
//   imperial: true converts its gauges and lines to ft, lb and mph when the region is the United States (units.js)
//   telemetry()[n]: { unit, bar:0..1, warn: true | 'warn' | 'stop' }   coach(sim) -> 'one line of advice right now' | null
//   overlay: { mount(el, sim), update(dt, sim), unmount() }        machine specific instrument, top right corner
//   inspection: ['rope', {...}] items for the walk-around (see machines_walk.js)      enterText, icon, foreman, blocked(sim) -> reason | null
//   walkWords: { title, name, todo, tag, ask, skipped, ready, miss, caught, cried, fine }   other words for a post that is not a machine (WALK below)
//   leave(sim) -> reason to stay in the seat | null                tasks[n]: { par: seconds, stop(sim), camera: id, lockCamera: true }
//   task.check() may add { tip, notes:[{good, text}] }; score defaults to 100 minus penalties and lost time
// For machines: sim.machines.impl.penalize(points, reason, {kpi}), .radio(who, text, {urgent, seconds}), .setCamera(id), .startTask(id), .stopTask(), .task
// For apps:     sim.machines.enter(id, taskId) sits straight down; sim.machines.impl.open(id) shows the start sheet; .suggest(id, taskId) marks a task
import * as THREE from '../../vendor/three.js';
import { CSS } from './machines_css.js';
import { plan } from './machines_walk.js';
import { isUS, toUS, cellUS } from './units.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), UP = new THREE.Vector3(0, 1, 0), RIGHT = new THREE.Vector3(1, 0, 0), ZERO = { x: 0, y: 0 };
// What the walk-around sheet says. A post without wheels or levers brings its own words in walkWords.
const WALK = { title: 'Pre-use walk-around', name: 'Walk-around', todo: 'Five things to look at before you touch a lever', tag: 'Tag it out', ask: 'Who walked round this machine?', skipped: 'Started a machine without a walk-around', ready: 'Signed, ready for service',
  miss: (n) => `You signed for a machine with ${n === 1 ? 'a defect' : 'two defects'}. The mechanic caught it on the second look. Your name is on the card.`, caught: 'Out of service for 12 minutes while the mechanic fixes it. That is what the walk-around is for.', cried: 'The mechanic came out for nothing, but nobody was ever hurt by asking.', fine: 'Nothing wrong today, and now you know it instead of hoping it.' };
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let runner = null;
export default {
  id: 'machines',
  init(sim) { runner = sim.machines.impl = createRunner(sim); },
  fixed(dt) { runner.fixed(dt); },
  update(dt) { runner.update(dt); },
};

function createRunner(sim) {
  const { h, icon } = sim.ui, reg = sim.machines, bus = sim.bus;
  const layer = h('div', { class: 'layer layer-machine' }); sim.ui.root.insertBefore(layer, sim.ui.layers.screen); document.head.append(h('style', { id: 'css-machines' }, CSS));
  const look = { yaw: 0, pitch: 0, zoom: 1, idle: 9 }, stick = { left: { x: 0, y: 0 }, right: { x: 0, y: 0 }, lift: 0 }, q = new THREE.Quaternion();
  let m = null, back = null, ui = null, cam = null, run = null, known = 0, clock = 0, faults = 0, wanted = null, msg = null, seated = 0, flaw = null, drew = '', thumbs = null;

  // Calls into someone else's machine never take the game down
  const T = (s, x = m) => (x?.imperial && isUS(sim) ? toUS(s) : s); // cranes and lifts read in feet, pounds and mph in the United States
  const call = (fn, ...a) => { try { return fn?.apply(m, a); } catch (e) { if (faults++ < 6) sim.fault('machine ' + m?.id, e); return undefined; } };
  const memo = (id) => sim.state.get('machines.' + id) || {}, save = (id, patch) => sim.state.set('machines.' + id, { ...memo(id), ...patch });
  const kpi = (key, d, why) => { try { sim.score?.kpi?.(key, d, why); } catch (e) { sim.fault('machine kpi', e); } };
  const buttonsOf = (x) => x.buttons || x.controls?.buttons || [];

  // ---- seats -------------------------------------------------------------------
  function seats() { // machines register at any time, so look for new ones
    if (reg.map.size === known) return; known = reg.map.size;
    for (const x of reg.map.values()) { const id = 'machine-' + x.id; if (sim.interact.get(id) || !x.seat) continue; sim.interact.add({ id, at: () => { try { return x.seat(sim); } catch { return null; } }, r: x.r ?? 2.6, label: x.seatLabel || 'Operate ' + (x.name || x.id).toLowerCase(), icon: x.icon || 'crane', machine: x.id, when: () => !m && x.hidden !== true, use: () => sheet(x.id) }); }
  }

  // ---- sitting down and getting up ------------------------------------------------
  function enter(id, taskId) {
    const next = reg.get(id); if (!next) { sim.ui.toast('That machine is not on site today.', { kind: 'warn' }); return false; }
    if (m === next) { if (taskId) startTask(taskId); return true; } if (m) leave();
    const no = next.blocked?.(sim); if (no) { sim.ui.toast(no, { kind: 'warn', icon: 'warn' }); return false; }
    if (sim.ui.openApp) sim.ui.apps.close(); if (sim.player.held) sim.player.drop();
    const p = sim.player; back = { x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw }; m = reg.active = next; faults = 0; seated = 0; msg = null;
    p.enabled = false; p.vel.set(0, 0, 0); p.body.setEnabled(false); const c = m.controls || {}; sim.input.virtualLift = 0; sim.input.setMode('machine', { left: c.left, right: c.right, lift: c.lift });
    call(m.enter, sim); build(); setCamera(m.cameras?.[0]?.id); sim.ui.hud.visible(false); cut(m.enterText || 'Climbing in'); const w = memo(id).walk; flaw = w?.day === sim.time.day && !w.told ? w.flaw : null;
    m.sound && (ui.sound = sim.audio.loop(m.sound, { volume: .4 })); bus.emit('machine:enter', { machine: id }); if (taskId) startTask(taskId); return true;
  }
  function leave() {
    if (!m) return false; stopTask(true); const was = m, to = call(m.exit, sim); ui.sound?.stop?.(); call(m.overlay?.unmount); ui.root.remove(); ui = cam = null; m = reg.active = null;
    sim.input.virtualLift = 0; const p = sim.player; p.body.setEnabled(true); p.enabled = true; sim.engine.resize(true); sim.ui.hud.visible(true); sim.input.setMode('walk');
    if (Array.isArray(to)) p.teleport(to[0], to[1], to[2], to[3] ?? 0); else p.teleport(back.x, back.y, back.z, back.yaw); bus.emit('machine:exit', { machine: was.id }); return true;
  }
  async function askLeave() {
    if (!m) return; const why = call(m.leave, sim) || (run ? 'The task is not finished. If you get up now it does not count.' : null); if (!why) return leave();
    const v = await sim.ui.modal({ title: 'Leave the seat?', body: why, actions: [{ label: 'Get up anyway', value: 'go' }, { label: 'Stay', kind: 'primary', value: 'stay' }] }).promise; if (v === 'go') leave();
  }
  function cut(text) { const el = h('div', { class: 'mc-cut' }, text); layer.append(el); setTimeout(() => el.classList.add('out'), 550); setTimeout(() => el.remove(), 1200); }

  // ---- interface -------------------------------------------------------------------
  function build() {
    const c = m.controls || {}, hints = c.hints || {}; drew = '';
    const pad = (side) => { const x = hints[side] || {}; return h('div', { class: 'mc-pad ' + side[0] }, h('div', { class: 'rg' }), c[side] && h('span', { class: 'nm' + (hints[side] ? ' q' : '') }, c[side]), x.up && h('span', { class: 'u' }, x.up), x.down && h('span', { class: 'd' }, x.down), x.left && h('span', { class: 'lt' }, x.left), x.right && h('span', { class: 'rt' }, x.right)); };
    ui = { gauges: h('div', { class: 'mc-g', role: 'group', 'aria-label': 'Gauges' }), cells: [], left: h('div', { class: 'mc-left' }), over: h('div', { class: 'mc-over' }), L: c.left ? pad('left') : null, R: c.right ? pad('right') : null, say: h('div', { class: 'mc-say hidden', role: 'status' }) };
    ui.camera = h('button', { class: 'mc-b cam', type: 'button', 'aria-label': 'Change view', onClick: nextCamera }, icon('camera', 20), h('span')); ui.out = h('button', { class: 'mc-b', type: 'button', onClick: askLeave, 'aria-label': 'Leave the seat' }, icon('back', 20), h('span', { class: 'wide' }, 'Get out')); ui.timer = h('em'); ui.text = h('p'); ui.bar = h('i'); ui.name = h('span');
    ui.card = h('button', { class: 'mc-task hidden', type: 'button', 'aria-label': 'Current task, tap to fold', onClick: () => ui.card.classList.toggle('shut') }, h('div', { class: 'hd' }, ui.name, ui.timer), ui.text, h('div', { class: 'pr' }, ui.bar)); ui.left.append(ui.card, ui.say);
    ui.btns = buttonsOf(m).map((b) => {
      const act = b.press || b.onPress || b.action || b.use || b.run || b.onClick, down = () => { el.classList.add('held'); call(act, sim); }, up = () => { if (!el.classList.contains('held')) return; el.classList.remove('held'); call(b.release || b.onRelease, sim); };
      const label = h('span'), el = h('button', { class: 'mc-b', type: 'button', on: b.hold ? { pointerdown: down, pointerup: up, pointerleave: up, pointercancel: up, contextmenu: (e) => e.preventDefault() } : { click: () => call(act, sim) } }, b.icon && icon(b.icon, 18), label); return { b, el, label, act };
    });
    ui.lift = c.lift ? slider(c.lift) : null;
    ui.root = h('div', { class: 'mc' + (c.lift ? ' has-lift' : '') }, lookPad(), ui.gauges, ui.L, ui.R, ui.lift, h('div', { class: 'mc-acts' }, ui.btns.map((x) => x.el)), ui.left, ui.over,
      h('div', { class: 'mc-top' }, ui.out, h('button', { class: 'mc-b', type: 'button', onClick: () => sheet(m.id), 'aria-label': 'Tasks' }, icon('list', 20), h('span', { class: 'wide two' }, 'Tasks')), h('div', { class: 'mc-sp' }), sim.ui.apps.get('home') && h('button', { class: 'mc-b', type: 'button', 'aria-label': 'Tablet', onClick: () => sim.ui.apps.open('home') }, icon('tablet', 20)), ui.camera));
    layer.append(ui.root); call(m.overlay?.mount, ui.over, sim); gauges(); buttons();
  }
  function slider(label) {
    const knob = h('i'), el = h('div', { class: 'mc-lift', role: 'slider', 'aria-label': label }, h('span', null, label), knob); let id = null;
    const set = (v) => { sim.input.virtualLift = v; knob.style.top = `calc(${50 - v * 38}% - 17px)`; }, at = (e) => { const b = el.getBoundingClientRect(), v = clamp(1 - (e.clientY - b.top) / b.height) * 2 - 1; set(Math.abs(v) < .14 ? 0 : clamp((v - Math.sign(v) * .14) / .72, -1, 1)); };
    el.addEventListener('pointerdown', (e) => { id = e.pointerId; try { el.setPointerCapture(id); } catch { /* synthetic */ } at(e); }); el.addEventListener('pointermove', (e) => { if (e.pointerId === id) at(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, (e) => { if (e.pointerId === id) { id = null; set(0); } }); return el;
  }
  function lookPad() { // drag the view above the thumbs to look around, pinch or wheel to zoom, double tap to recentre
    const el = h('div', { class: 'mc-look' }), pts = new Map(); let gap = 0, tapped = 0;
    el.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { el.setPointerCapture(e.pointerId); } catch { /* synthetic */ } gap = 0; const now = performance.now(); if (now - tapped < 300) { look.yaw = look.pitch = 0; look.zoom = 1; } tapped = now; });
    el.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; look.idle = 0; if (pts.size === 1) { look.yaw -= dx * .005; look.pitch = clamp(look.pitch - dy * .005, -1.3, 1.3); } else { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (gap) look.zoom = clamp(look.zoom * d / gap, .6, 4); gap = d; } });
    for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, (e) => { pts.delete(e.pointerId); gap = 0; }); el.addEventListener('wheel', (e) => { look.zoom = clamp(look.zoom * Math.exp(-e.deltaY * .0015), .6, 4); look.idle = 0; }, { passive: true }); return el;
  }
  function gauges() {
    let list = call(m.telemetry, sim) || []; if (m.imperial && isUS(sim)) list = list.map(cellUS);
    if (list.length !== ui.cells.length) { ui.cells = list.map((_, i) => { const l = h('small'), v = h('span'), u = h('i'), el = h('div', { class: 'mc-c' }, l, h('b', null, v, u)); if (i > 4) el.classList.add('xtra'); return { el, l, v, u, s: '' }; }); ui.gauges.replaceChildren(...ui.cells.map((x) => x.el)); ui.gauges.classList.toggle('hidden', !list.length); }
    list.forEach((t, i) => { const c = ui.cells[i], warn = t.warn === 'stop' ? 'stop' : t.warn ? 'warn' : '', k = t.bar == null ? '' : clamp(t.bar).toFixed(2), s = `${t.label}|${t.value}|${t.unit || ''}|${warn}|${k}`; if (s === c.s) return; c.s = s; c.l.textContent = t.label; c.v.textContent = t.value; c.u.textContent = t.unit || ''; c.el.classList.toggle('warn', warn === 'warn'); c.el.classList.toggle('stop', warn === 'stop'); c.el.classList.toggle('bar', k !== ''); if (k !== '') c.el.style.setProperty('--k', k); });
    const g = ui.gauges.offsetHeight + 'px'; if (g !== ui.gh) { ui.gh = g; ui.root.style.setProperty('--gh', g); }
  }
  // Under a thumb the drawn pad moves to where the thumb came down and lends its words to the stick there, so there is only ever one stick per hand.
  function hold() {
    thumbs ||= ['left', 'right'].map((s) => document.querySelector('.stick-' + s)); [ui.L, ui.R].forEach((el, i) => {
      if (!el) return; const on = !!thumbs[i]?.classList.contains('on'); if (on === el.classList.contains('held')) return; el.classList.toggle('held', on); el.style.cssText = ''; const words = [...el.querySelectorAll('span')]; for (const w of words) w.style.margin = ''; if (!on) return;
      const [x, y] = (thumbs[i].style.transform.match(/-?[\d.]+/g) || [0, 0]).map(Number), a = thumbs[i].parentNode.getBoundingClientRect(), b = ui.root.getBoundingClientRect(), W = b.width, H = b.height; el.style.cssText = `left:${x + a.left - b.left - 66}px;top:${y + a.top - b.top - 66}px;right:auto;bottom:auto`;
      for (const w of words) { const r = w.getBoundingClientRect(), dx = Math.max(6 - r.left, 0) - Math.max(r.right - W + 6, 0), dy = -Math.max(r.bottom - H + 4, 0); if (dx || dy) w.style.margin = `${dy}px 0 ${-dy}px ${dx}px`; if (dx && w.classList.contains('lt')) w.style.margin = `${dy}px ${-dx}px ${-dy}px 0`; }
    });
  }
  function buttons() {
    for (const { b, el, label } of ui.btns) { const t = typeof b.label === 'function' ? call(b.label, sim) : b.label; if (label.textContent !== t) label.textContent = t || ''; el.classList.toggle('hidden', b.when ? !call(b.when, sim) : false); el.classList.toggle('on', !!(b.active && call(b.active, sim))); el.classList.toggle('hot', !!(b.warn && call(b.warn, sim))); }
  }

  // ---- cameras ---------------------------------------------------------------------
  function setCamera(id) { const list = m?.cameras || []; cam = list.find((c) => c.id === id) || list[0] || null; look.yaw = look.pitch = 0; look.zoom = 1; if (ui) { ui.camera.lastChild.textContent = cam?.label || ''; ui.camera.classList.toggle('hidden', list.length < 2); } }
  function nextCamera() { if (run?.t.lockCamera) { say('Coach', 'No other view on this one. Work from the calls.', { seconds: 3 }); return; } const list = m.cameras || []; setCamera(list[(list.indexOf(cam) + 1) % list.length]?.id); }
  // Runs right before rendering, after every module has moved its parts, so the view never lags the machine
  function placeCamera(dt) {
    if (!m || !cam || sim.player.enabled) return; const c = sim.camera; look.idle += dt; if (!cam.orbit && look.idle > 2.5 && (look.yaw || look.pitch)) { const k = Math.exp(-dt * 2.2); look.yaw *= k; look.pitch *= k; if (Math.abs(look.yaw) + Math.abs(look.pitch) < .002) look.yaw = look.pitch = 0; }
    call(cam.get, c, sim, look); if (!cam.orbit && cam.look !== false && (look.yaw || look.pitch)) { c.quaternion.premultiply(q.setFromAxisAngle(UP, look.yaw)); c.quaternion.multiply(q.setFromAxisAngle(RIGHT, look.pitch)); }
    const a = sim.engine.width / sim.engine.height || 1, fov = (cam.fov || (a < .75 ? 78 : a < 1.2 ? 72 : 64)) / (cam.orbit ? 1 : look.zoom); if (Math.abs(c.fov - fov) > .01) { c.fov = fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(); sim.player.pos.set(c.position.x, c.position.y - 1.6, c.position.z);
  }
  const render = sim.engine.render; sim.engine.render = (dt) => { placeCamera(dt); render(dt); };

  // ---- messages: radio first, then live coaching, then the task's tips ----------------------
  function say(who, text, o = {}) { text = T(text); msg = { who, text, tip: o.tip, urgent: o.urgent, t: o.seconds ?? clamp(text.length * .075, 3, 9), radio: !o.tip }; }
  function messages(dt) {
    if (msg && (msg.t -= dt) <= 0) msg = null;
    if (!msg?.radio) { const live = call(m.coach, sim); if (live) { if (msg?.text !== T(live)) say('Coach', live, { tip: 1, seconds: 2.5 }); else msg.t = 2.5; } else if (!msg && run?.t.tips?.length && (run.tipIn -= dt) <= 0) { say('Tip', run.t.tips[run.tip++ % run.t.tips.length], { tip: 1, seconds: 8 }); run.tipIn = run.tip < run.t.tips.length ? 7 : 26; } }
    const s = msg ? msg.who + '|' + msg.text : ''; if (s !== drew) { drew = s; ui.say.classList.toggle('hidden', !msg); if (msg) { ui.say.className = 'mc-say' + (msg.tip ? ' tip' : '') + (msg.urgent ? ' urgent' : ''); ui.say.replaceChildren(h('b', null, msg.who), msg.text); if (msg.radio) sim.audio.play('radio', { volume: .5 }); } }
  }

  // ---- tasks -----------------------------------------------------------------------
  function startTask(id) {
    if (!m) return false; const t = (m.tasks || []).find((x) => x.id === id); if (!t) { sim.ui.toast('That task is not set up on this machine.', { kind: 'warn' }); return false; } stopTask(true);
    ui.out.classList.remove('on'); run = { t, time: 0, lost: new Map(), tip: 0, tipIn: 3, next: 0, best: memo(m.id).best?.[id] }; call(t.start, sim); if (t.camera) setCamera(t.camera); ui.card.classList.remove('hidden', 'shut'); ui.name.textContent = T(t.title); ui.text.textContent = T(t.brief || ''); ui.bar.style.width = '0%'; bus.emit('machine:task-start', { machine: m.id, task: id }); return true;
  }
  function stopTask(quiet) { if (!run) return; const { t } = run; run = null; call(t.stop, sim); ui?.card.classList.add('hidden'); if (!quiet && m) bus.emit('machine:task-stop', { machine: m.id, task: t.id }); }
  function penalize(points, reason, o = {}) { if (o.kpi) kpi(o.kpi, -Math.max(1, Math.round(points / 5)), reason); if (!run) return; const p = run.lost.get(reason) || { points: 0, n: 0 }; if (p.points < (o.max ?? 30)) p.points += points; p.n++; run.lost.set(reason, p); }
  function step(dt) {
    run.time += dt; if ((run.next -= dt) > 0) return; run.next = .1; const r = call(run.t.check, sim); if (!r || !run) return;
    const line = T(r.text); if (line && ui.text.textContent !== line) ui.text.textContent = line; ui.bar.style.width = Math.round(clamp(r.progress ?? 0) * 100) + '%'; const tm = mmss(run.time); if (ui.timer.textContent !== tm) ui.timer.textContent = tm; if (r.tip && !msg) say('Tip', r.tip, { tip: 1 }); if (r.fail || r.done) finish(r);
  }
  function finish(r) {
    const now = sim.missions?.impl?.active, s = now?.step, ours = !r.fail && s?.type === 'machine' && s.machine === id0() && (!s.task || s.task === run.t.id || !(m.tasks || []).some((x) => x.id === s.task));
    const { t, time, lost, best } = run, id = m.id, list = [...lost].map(([reason, p]) => ({ good: false, text: `${reason}${p.n > 1 ? ` (${p.n} times)` : ''}`, points: Math.round(p.points) })); let score = 0;
    if (!r.fail) { if (r.score == null && t.par && time > t.par * 1.15) list.push({ good: false, text: `Took ${mmss(time)}. A steady operator does it in ${mmss(t.par)}`, points: Math.round(clamp((time / t.par - 1.15) * 18, 1, 15)) }); score = Math.round(clamp((r.score ?? 100) - list.reduce((s, x) => s + x.points, 0), 0, 100)); }
    stopTask(true); if (!r.fail) { save(id, { best: { ...(memo(id).best || {}), [t.id]: Math.max(best ?? 0, score) } }); bus.emit('machine:task', { machine: id, task: t.id, score, done: true }); } else bus.emit('machine:task-fail', { machine: id, task: t.id, reason: r.fail });
    const word = r.fail ? 'Stopped' : score >= 90 ? 'Clean work' : score >= 70 ? 'Good enough' : 'Rough', rows = [...(r.notes || []), ...list], next = (m.tasks || []).find((x) => x.id !== t.id && memo(id).best?.[x.id] == null); sim.audio.play(r.fail ? 'fail' : 'success');
    const go = (fn) => ({ onClick: () => { setTimeout(fn, 0); } });
    sim.ui.modal({ kicker: m.name, title: T(t.title), class: 'mc-sheet', body: [h('div', { class: 'mc-stamp' + (r.fail || score < 50 ? ' bad' : score < 85 ? ' mid' : '') }, r.fail ? word : `${word}, ${score}`, !r.fail && h('small', null, best != null && best > score ? `Your best is ${best}` : best != null && score > best ? `New best, up from ${best}` : `Time ${mmss(time)}`)), h('p', null, T(r.fail || r.text || '')), rows.length > 0 && h('table', { class: 'mc-log' }, h('tbody', null, rows.map((x) => h('tr', null, h('td', { class: x.good ? 'y' : 'n' }, icon(x.good ? 'check' : 'x', 20)), h('td', null, T(x.text)), h('td', null, x.points ? '-' + x.points : '')))))],
      actions: r.fail ? [{ label: 'Keep operating' }, { label: 'Try again', kind: 'primary', ...go(() => startTask(t.id)) }] : ours ? [{ label: score < 85 ? 'Do it again' : 'Keep operating', ...(score < 85 ? go(() => startTask(t.id)) : {}) }, { label: 'Get out, back to the job', kind: 'primary', ...go(leave) }] : [{ label: 'Get out', ...go(leave) }, { label: score < 85 ? 'Do it again' : 'Keep operating', ...(score < 85 ? go(() => startTask(t.id)) : {}) }, next && { label: 'Next: ' + next.title, kind: 'primary', ...go(() => startTask(next.id)) }].filter(Boolean) });
    // The job waits on the ground and the objective strip is off while you sit, so the card says it instead
    if (ours) { ui.name.textContent = 'Climb down to go on'; ui.text.textContent = `This part of "${now.mission.title}" is done. The next step starts when you get out.`; ui.timer.textContent = ''; ui.bar.style.width = '100%'; ui.card.classList.remove('hidden', 'shut'); ui.out.classList.add('on'); }
  }
  const id0 = () => m?.id;

  // ---- start sheet and walk-around ---------------------------------------------------------
  const walked = (id) => { const w = memo(id).walk; return w && w.day === sim.time.day ? w : null; };
  function sheet(id) {
    const x = reg.get(id); if (!x) return; const W = { ...WALK, ...x.walkWords }, w = walked(id), best = memo(id).best || {}, here = m === x; let modal;
    const go = async (task) => { modal.close(); if (!here && !walked(id) && !(await walk(x))) return; enter(id, task); };
    const row = (t) => h('button', { type: 'button', class: wanted?.machine === id && wanted.task === t.id ? 'want' : null, onClick: () => go(t.id) }, h('b', null, T(t.title, x)), h('small', null, T(t.brief, x)), h('em', null, best[t.id] != null ? best[t.id] : icon('play', 20)));
    modal = sim.ui.modal({ kicker: here ? 'Pick the next job' : 'Machine', title: x.name, wide: true, class: 'mc-sheet', body: [h('p', null, T(x.blurb || '', x)), !here && h('div', { class: 'mc-walk' + (w ? ' done' : '') }, h('div', null, h('b', null, W.name + (w ? (w.skipped ? ' skipped' : ' signed today') : ' not done today')), h('small', null, w ? (w.skipped ? 'Whatever is wrong with it, you will find out later.' : `${w.right} of 5 judged right`) : W.todo)), !w && h('button', { class: 'btn btn-go', type: 'button', onClick: async () => { modal.close(); await walk(x); sheet(id); } }, 'Do it now')), (x.tasks || []).length > 0 && h('div', { class: 'mc-list' }, x.tasks.map(row))],
      actions: [x.topic && sim.knowledge.topics.has(x.topic) && sim.ui.apps.get('academy') && { label: 'How it works', icon: 'book', onClick: () => { setTimeout(() => sim.ui.apps.open('academy', { topic: x.topic }), 0); } }, here && run ? { label: 'Drop this task', onClick: () => stopTask() } : null, here ? { label: 'Back to work', kind: 'primary' } : { label: 'Just operate it', kind: 'primary', onClick: () => { go(); return false; } }].filter(Boolean) }); return modal;
  }
  // Resolves true when the operator may start
  function walk(x) {
    return new Promise((res) => {
      const five = plan(x, sim.rng(`walk-${x.id}-${sim.time.day}`)), said = [], W = { ...WALK, ...x.walkWords }; let i = 0, ok = false; const body = h('div'), modal = sim.ui.modal({ kicker: x.name, title: W.title, class: 'mc-sheet', body, actions: [], onClose: () => res(ok) });
      const steps = () => h('div', { class: 'mc-steps' }, five.map((_, k) => h('i', { class: k < i ? 'on' : k === i ? 'now' : null })));
      const pick = (bad) => { said.push(bad); i++; i < five.length ? ask() : sum(); };
      const ask = () => { const it = five[i]; body.replaceChildren(steps(), h('div', { class: 'art', html: it.art ? it.art(it.defective) : '' }), h('h3', null, it.item), h('p', null, it.check), ...(it.art ? [] : [h('p', null, it.defective ? it.bad : it.ok)]), h('div', { class: 'two' }, h('button', { class: 'btn', type: 'button', onClick: () => pick(true) }, icon('warn', 18), W.tag), h('button', { class: 'btn btn-primary', type: 'button', onClick: () => pick(false) }, icon('check', 18), 'Good to use')));
        modal.actions.replaceChildren(i === 0 ? h('button', { class: 'btn', type: 'button', onClick: () => { const bad = five.find((v) => v.defective); save(x.id, { walk: { day: sim.time.day, skipped: true, right: 0, flaw: bad ? { item: bad.item, bad: bad.bad } : null } }); kpi('safety', -2, W.skipped); ok = true; modal.close(); } }, 'Skip it') : ''); };
      const sum = () => {
        const right = five.filter((v, k) => v.defective === said[k]).length, missed = five.filter((v, k) => v.defective && !said[k]), caught = five.filter((v, k) => v.defective && said[k]), cried = five.filter((v, k) => !v.defective && said[k]);
        if (right === 5) kpi('safety', 1, 'Proper walk-around'); if (missed.length) kpi('safety', -2, 'Signed off a defect'); if (caught.length) sim.time.minutes += 12;
        const line = missed.length ? W.miss(missed.length) : caught.length ? W.caught : cried.length ? W.cried : W.fine;
        body.replaceChildren(h('div', { class: 'mc-stamp' + (missed.length ? ' bad' : right < 5 ? ' mid' : '') }, `${right} of 5`, h('small', null, missed.length ? 'Defect missed' : W.ready)), h('p', null, line), h('table', { class: 'mc-log' }, h('tbody', null, five.map((v, k) => h('tr', null, h('td', { class: v.defective === said[k] ? 'y' : 'n' }, icon(v.defective === said[k] ? 'check' : 'x', 20)), h('td', null, h('b', null, v.item), h('small', null, v.defective ? v.bad : v.ok)))))));
        save(x.id, { walk: { day: sim.time.day, right } }); bus.emit('machine:inspection', { machine: x.id, score: right * 20, missed: missed.length }); ok = true; modal.actions.replaceChildren(h('button', { class: 'btn btn-primary', type: 'button', onClick: () => modal.close() }, 'Sign the card'));
      };
      ask();
    });
  }

  bus.on('input:back', () => { if (m && !sim.ui.blocking) askLeave(); }); bus.on('input:crouch', () => { if (m && !sim.ui.blocking) nextCamera(); });
  for (const k of ['use', 'jump', 'grab']) bus.on('input:' + k, () => { if (!m || sim.ui.blocking) return; const x = ui.btns.find((y) => y.b.key === k && !y.el.classList.contains('hidden')); if (x) call(x.act, sim); });
  for (const e of ['mission:step', 'mission:start']) bus.on(e, (p) => { const s = p?.step?.type ? p.step : null; if (s?.type === 'machine') wanted = { machine: s.machine, task: s.task }; });

  return {
    get active() { return m; }, get task() { return run?.t.id || null; }, get taskTime() { return run?.time || 0; }, get camera() { return cam?.id || null; }, get seconds() { return seated; }, look, stick,
    enter, exit: leave, askLeave, leave, cut, open: sheet, walk: (id) => walk(reg.get(id)), startTask, stopTask, penalize, setCamera, radio: say, suggest(machine, task) { wanted = { machine, task }; }, penalties: () => (run ? [...run.lost] : []),
    fixed(dt) {
      if (!m) return; const s = sim.input, on = seated > .3; const a = on ? s.sticks.left : ZERO, b = on ? s.sticks.right : ZERO; stick.left.x = a.x || 0; stick.left.y = a.y || 0; stick.right.x = b.x || 0; stick.right.y = b.y || 0; stick.lift = on ? s.liftAxis : 0; call(m.drive, dt, stick, sim); if (faults > 5) { sim.ui.toast('This machine has a fault. Tagged out.', { kind: 'bad' }); leave(); }
    },
    update(dt) {
      seats(); if (!m || sim.ui.blocking) return; seated += dt; clock += dt; if (clock > .12) { clock = 0; gauges(); buttons(); } call(m.overlay?.update, dt, sim); messages(dt);
      hold();
      if (flaw && seated > 40) { say(m.foreman || 'Mechanic', `Stop a minute. ${flaw.bad} ${m.walkWords?.ask || WALK.ask}`, { urgent: 1, seconds: 8 }); penalize(12, 'Walk-around missed a defect', { kpi: 'safety' }); save(m.id, { walk: { ...memo(m.id).walk, told: true } }); flaw = null; }
      if (run) step(dt);
    },
  };
}
