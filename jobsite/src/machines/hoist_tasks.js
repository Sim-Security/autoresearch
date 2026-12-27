// The hoist as a machine with a seat: lever, views, gauges and three jobs. machine id: material-hoist. Tasks: hoist-plan, interlock, level-stops.
import * as THREE from '../../vendor/three.js';
import { CAR, FLOORS, Y, RATED, MAST } from './hoist_mesh.js';
import { CHAIN, REQUESTS } from './hoist_ui.js';

export function createHoistTasks(sim, hoist) {
  const S = hoist.S, V = new THREE.Vector3(), run = () => sim.machines.impl, radio = (who, text, o) => run()?.radio?.(who, text, o), cap = (s) => s[0].toUpperCase() + s.slice(1); let from = null, start = 'l1', T = null;
  const view = (c, x, y, z, yaw, pitch) => { c.position.set(x, y, z); c.rotation.set(pitch, yaw, 0); }, aim = (c, x, y, z, tx, ty, tz) => { c.position.set(x, y, z); c.lookAt(V.set(tx, ty, tz)); };
  const cameras = [
    { id: 'cab', label: 'Lever', get: (c) => view(c, CAR.x + 1.25, hoist.car.position.y + 1.62, CAR.z + .42, 1.0, -.12) },
    { id: 'sill', label: 'Sill', get: (c) => view(c, CAR.x - .78, hoist.car.position.y + 1.6, CAR.z + .6, 0, -.68) },
    { id: 'out', label: 'Over the site', get: (c) => view(c, CAR.x + .2, hoist.car.position.y + 1.75, CAR.z + 1.95, Math.PI * .93, -.16) },
    { id: 'yard', label: 'From the yard', get: (c) => { const y = hoist.car.position.y; aim(c, 9.5, 4.4 + y * .75, 52 + y * .15, 17, y * .92 + 1.4, 37); } },
    { id: 'mast', label: 'Up the mast', get: (c) => aim(c, 13.4, .9, 45.6, 17.1, 13.4, 36.7) },
    { id: 'board', label: 'Run sheet', get: (c) => aim(c, 12.35, 1.42, 38.3, 12.35, 1.38, 37.1) },
    { id: 'level4', label: 'Level 4 gate', get: (c) => aim(c, 14.6, Y('l4') + 2.4, 42.6, 17.1, Y('l4') + .95, 36.6) },
  ];
  const off = () => { const f = hoist.near(); return { f, mm: Math.round((S.y - Y(f)) * 1000) }; };
  function gates() {
    if (S.open > .5 || S.phase === 'open') { S.phase = 'closed'; if (S.at) sim.facade?.setGate?.(S.at, false); hoist.sound('gate'); return; }
    if (Math.abs(S.v) > .01) { radio('Dolores', 'Not while we are moving. Not ever.'); return; } const { f, mm } = off(); if (Math.abs(mm) > 60) { radio('Coach', `You are ${Math.abs(mm)} mm ${mm > 0 ? 'above' : 'below'} ${f.toUpperCase()}. The gate only opens level with a floor.`); return; }
    S.at = f; S.phase = 'open'; if (!S.fault) sim.facade?.setGate?.(f, true); hoist.sound('gate'); sim.bus.emit('hoist:arrive', { level: f, aboard: true });
  }

  // ---- 1. the morning run sheet ------------------------------------------------------------
  const planTask = { id: 'hoist-plan', title: 'Plan the 06:45 rush', brief: 'Fourteen crews and loads want the hoist between 06:45 and 09:00. It does about ten people runs or five material runs an hour. Decide who rides, who walks and who waits.', camera: 'board',
    tips: ['People first, highest floors first.', 'Ask what stops if this load is late. If the answer is nothing, it waits until after nine.', 'Read the size as well as the weight. The car is 4.0 m long and 1.5 m wide inside.'],
    start() { T = { kind: 'plan', plan: { order: [], way: {}, split: false }, result: null, open: null }; setTimeout(sheet, 500); }, stop() { T?.open?.close?.(); T = null; },
    check() { if (T?.kind !== 'plan') return null; const n = T.plan.order.length + Object.keys(T.plan.way).length, r = T.result; if (!r) return { done: false, progress: n / REQUESTS.length * .95, text: n ? `${n} of ${REQUESTS.length} answered. Open the run sheet to go on.` : 'Open the run sheet and answer every request.' }; return { done: true, progress: 1, score: r.score, notes: r.notes.slice(0, 9), text: r.score >= 85 ? 'Ray reads it twice, says nothing, and pins it over the old one. That is praise.' : r.score >= 60 ? 'It works, with a few people standing at the gate who should not be.' : 'At 07:40 there are thirty people in the line and Ray is walking over.' }; } };
  function sheet() { if (T?.kind !== 'plan' || T.result || sim.ui.modalCount) return; T.open = hoist.ui.planner(T.plan, (r) => { if (T) T.result = r; sim.score?.learn?.('machine-material-hoist'); sim.score?.learn?.('trade-hoist'); }); }

  // ---- 2. the hoist will not move -------------------------------------------------------------
  const fault = { id: 'interlock', title: 'The hoist will not move', brief: '06:52. Forty people in line, gates shut, lever up, and nothing happens. Find out why.', par: 240, tips: ['An interlock is not a fault. It is the machine telling you something.', 'Measure in the middle of the chain, then in the middle of what is left.'],
    start() { hoist.reset('l1', { shut: true }); hoist.startFault('l4'); T = { kind: 'fault', stage: 0, t: 0, f: { index: CHAIN.indexOf('Landing gate L4'), tests: [], wrong: 0, read: '' }, pull: 0, lost: [], open: null }; radio('Dolores', 'I have shut everything I can see and she is dead. Try the lever yourself.', { seconds: 6 }); },
    stop() { if (T?.kind !== 'fault') return; T.open?.close?.(); T = null; hoist.clearFault(); S.estop = false; },
    check() {
      if (T?.kind !== 'fault') return null; const t = T, f = t.f, n = f.tests.length; t.t += .1; if (t.fail) return { fail: t.fail };
      if (t.stage === 0) { if (Math.abs(S.lever) > .3 && (t.pull += .1) > .45) { t.stage = 1; t.t = 0; radio('Dolores', 'See? Not even a click. The safety circuit is open somewhere between here and the roof.', { seconds: 6 }); } return { progress: .05, text: 'Push the lever up and see what she does.' }; }
      if (t.stage === 1) { if (t.t > 2.6 && !t.shown) { t.shown = 1; meter(); } return { progress: .15 + Math.min(.3, n * .07), text: n ? 'Keep measuring. The break is between the last 24 V and the first 0 V.' : 'Open the controller and find the open switch.' }; }
      if (t.stage === 2) { if (t.t > .6 && !t.asked) ask(); return { progress: .5, text: 'It is the landing gate on Level 4. Decide what happens now.' }; }
      if (t.stage === 3) { if (t.t > 3.4 && S.fault) { hoist.clearFault(); radio('Level 4', 'Two-by-four is out. Somebody stood it there for an air hose. Gate is down, latched, and I am standing beside it.', { seconds: 7 }); } if (t.t > 8.5) { t.stage = 4; t.t = 0; run()?.setCamera?.('cab'); radio('Dolores', 'Green light. We take her up empty and look at that gate before anybody rides.', { seconds: 6 }); } return { progress: .62, text: 'Watch the gate on Level 4.' }; }
      const up = S.y / Y('l4'), here = S.at === 'l4' && S.phase === 'open' && Math.abs(S.v) < .01; if (!here) return { progress: .65 + Math.min(1, up) * .3, text: S.phase === 'closed' || S.v || S.y > .1 ? `Run up empty to Level 4 and stop level. ${(Y('l4') - S.y).toFixed(1)} m to go, then open the gates.` : 'Gates shut, lever up. Take her to Level 4 empty.' };
      const lost = Math.max(0, n - 5) * 3 + f.wrong * 8 + t.lost.reduce((a, b) => a + b[0], 0), notes = [{ good: n <= 5 && n > 0, text: n ? `Found it in ${n} ${n > 1 ? 'measurements' : 'measurement'}. Halving the chain each time takes four.` : 'You named it without measuring. Lucky, or you looked up.' }, f.wrong ? { good: false, text: `${f.wrong} wrong ${f.wrong > 1 ? 'switches' : 'switch'} named. Each one is somebody walking up the stairs for nothing.` } : { good: true, text: 'Went straight to the right gate.' }, { good: true, text: 'Nobody touched the wire. The gate was cleared, shut, watched and then tested with an empty car.' }, ...t.lost.map(([, text]) => ({ good: false, text }))];
      sim.score?.learn?.('machine-material-hoist'); return { done: true, progress: 1, score: Math.max(20, 100 - lost), notes, text: 'Back in service at 07:04. The hose now runs up the outside of the mast, and there is a new sign on Level 4.' };
    } };
  function meter() { if (T?.kind !== 'fault' || T.stage !== 1 || sim.ui.modalCount) return; T.open = hoist.ui.circuit(T.f, () => { if (T) { T.stage = 2; T.t = 0; } }); }
  async function ask() {
    const t = T; t.asked = 1; const v = await sim.ui.choice({ kicker: 'Landing gate L4 is open', title: 'What now?', text: 'Forty people are watching you.', options: [
      { label: 'Radio Level 4: one person at the gate, clear it, shut it, stay there', sub: 'Then a test run with an empty car', value: 'call' }, { label: 'Jump that contact in the controller', sub: 'Two minutes with a piece of wire, everybody rides', value: 'jump' },
      { label: 'Send somebody up on the car roof to look', sub: 'From there you can see every landing', value: 'roof' }, { label: 'Send everybody up the stairs and call the hoist company', sub: 'They can be here by ten', value: 'wait' }] });
    if (T !== t) return; if (v === 'jump') { t.fail = 'Dolores takes her key out of the panel and calls Ife. With that contact jumped, the car runs while a gate stands open 13 m up. The fault was never the wire.'; sim.score?.kpi?.('safety', -4, 'Tried to bypass a hoist interlock'); return; }
    if (v === 'call') { t.stage = 3; t.t = 0; run()?.setCamera?.('level4'); radio('You', 'Level 4 from the hoist. Your landing gate is open. One person to it, clear it, shut it, and stay there please.', { seconds: 5 }); return; }
    t.lost.push(v === 'roof' ? [15, 'The car is dead, so the roof is not going anywhere. And nobody rides on it.'] : v === 'wait' ? [10, 'A gate is not a breakdown. It costs a phone call, not a morning.'] : [2, 'No decision is also a decision. The line got longer.']); if (v) radio('Dolores', v === 'roof' ? 'She is dead, remember? She cannot go up to show you why she cannot go up.' : 'The hoist company will ask me if the gates are shut. And they are not.', { seconds: 6 }); t.asked = 0; t.t = -2.5;
  }

  // ---- 3. stop level by hand --------------------------------------------------------------------
  const STOPS = ['l3', 'l6', 'l2'];
  const stops = { id: 'level-stops', title: 'Stop level, three floors', brief: 'Automatic levelling is off for the morning test. Take the empty car to Level 3, Level 6 and Level 2 by hand, stop within 25 mm and open the gates.', par: 150, tips: ['Shut the gates first. The interlock does not care who you are.', 'Ease the lever back about a metre before the floor.', 'Use the sill view for the last hand width.'],
    start() { hoist.reset('l1', { shut: false }); T = { kind: 'stops', i: 0, err: [] }; }, stop() { if (T?.kind === 'stops') T = null; },
    check() {
      if (T?.kind !== 'stops') return null; const want = STOPS[T.i], here = S.phase === 'open' && !S.v && S.at === want; if (here && S.open > .9) { const mm = Math.abs(off().mm); T.err.push([want, mm]); if (mm > 25) run()?.penalize?.(Math.min(15, Math.round((mm - 25) / 3) + 3), `${want.toUpperCase()} was ${mm} mm off, enough to stop a cart wheel`, { max: 15 }); radio('Dolores', mm <= 8 ? `${mm} millimetres. You have done this before.` : mm <= 25 ? `${mm} millimetres. A cart will roll over that.` : `${mm} millimetres. That is a step, not a landing.`, { seconds: 4 }); T.i++; }
      if (T.i >= STOPS.length) return { done: true, progress: 1, text: 'Test run finished. Dolores signs the card and lets the first people on.', notes: T.err.map(([id, mm]) => ({ good: mm <= 25, text: `${id.toUpperCase()}: ${mm} mm from the sill` })) }; const d = Y(want) - S.y; return { progress: T.i / 3, text: S.phase === 'open' ? `Shut the gates, then ${d > 0 ? 'up' : 'down'} to Level ${want[1]}.` : `Level ${want[1]}: ${Math.abs(d) > .4 ? `${Math.abs(d).toFixed(1)} m ${d > 0 ? 'up' : 'down'}` : `${Math.round(Math.abs(d) * 1000)} mm ${d > 0 ? 'low' : 'high'}. ${Math.abs(d) < .06 ? 'Stop and open the gates' : 'Inch it'}`}.` };
    } };

  return {
    id: 'material-hoist', name: 'Material hoist', kind: 'hoist', topic: 'machine-material-hoist', icon: 'up', foreman: 'Dolores', enterText: 'Dolores hands you the lever', r: 1.4, seatLabel: 'Take the lever',
    blurb: `Rack and pinion car on the south face. ${RATED.toLocaleString('en-CA')} kg or 20 persons, ${Math.round(Y('l6') - Y('l1'))} m of travel, and it does not move while any gate is open.`,
    seat: () => (S.at ? V2.set(CAR.x + 1.3, S.y + 1.2, CAR.z + .2) : null), cameras, controls: { left: 'Lever', hints: { left: { up: 'Up', down: 'Down' } } },
    buttons: [{ id: 'gates', icon: 'hand', key: 'use', label: () => (S.phase === 'open' ? 'Shut the gates' : 'Open the gates'), press: gates, warn: () => S.phase === 'open' && Math.abs(S.lever) > .1 }, { id: 'sheet', icon: 'list', label: 'Open the run sheet', when: () => T?.kind === 'plan', press: sheet }, { id: 'meter', icon: 'gauge', label: 'Open the controller', when: () => T?.kind === 'fault' && T.stage === 1, press: meter }, { id: 'estop', icon: 'x', label: () => (S.estop ? 'Pull stop out' : 'Emergency stop'), active: () => S.estop, warn: () => S.estop, press: () => { S.estop = !S.estop; if (S.estop) S.v = 0; hoist.sound('clank'); } }],
    enter() { from = S.aboard ? 'car' : 'ground'; if (from === 'ground' && S.at !== 'l1') hoist.reset('l1'); start = S.at; hoist.clearRiders?.(); S.manual = true; S.queue.length = 0; if (S.phase !== 'open') S.phase = S.at ? 'closed' : 'run'; },
    exit() { S.manual = false; S.lever = 0; S.estop = false; S.dead = ''; S.boarding = 0; const same = from === 'ground' && S.at === start; if (S.at && Math.abs(S.y - Y(S.at)) < .005) { S.phase = 'open'; S.v = 0; sim.facade?.setGate?.(S.at, true); } else hoist.reset(hoist.near()); return same ? null : [CAR.x - .5, S.y + .04, CAR.z - .1, 0]; },
    drive(dt, { left, lift }) { S.lever = Math.max(-1, Math.min(1, Math.abs(lift) > .02 ? lift : left.y)); },
    telemetry() { const { f, mm } = off(), why = hoist.broken(); return [{ label: 'Floor', value: Math.abs(mm) <= 60 ? f.toUpperCase() : `${mm > 0 ? '+' : ''}${(mm / 1000).toFixed(1)}`, unit: Math.abs(mm) <= 60 ? `${mm} mm` : `m from ${f.toUpperCase()}`, warn: Math.abs(mm) > 25 && !S.v && S.phase !== 'open' }, { label: 'Speed', value: Math.abs(S.v * 60).toFixed(0), unit: 'm/min' }, { label: 'Load', value: String(Math.round(S.load / 10) * 10), unit: `/ ${RATED} kg`, bar: S.load / RATED, warn: S.load > RATED ? 'stop' : false }, { label: 'Safety chain', value: why ? 'Open' : 'Closed', warn: why ? 'stop' : false }, { label: 'Height', value: S.y.toFixed(1), unit: 'm' }]; },
    coach() { if (Math.abs(S.lever) < .1) return null; if (S.estop) return 'The emergency stop is still pushed in.'; if (S.phase === 'open') return 'The gates are open. Shut them and she will move.'; if (S.fault) return T?.stage === 0 ? null : 'Dead. One contact in the chain is open.'; if (S.y >= Y('l6') + .15 && S.lever > 0) return 'Top limit. The switch stops the car, not your judgement.'; return S.dead ? cap(S.dead) + '.' : null; },
    tasks: [planTask, fault, stops], leave: () => null, mastTop: MAST.top,
  };
}
const V2 = new THREE.Vector3();
