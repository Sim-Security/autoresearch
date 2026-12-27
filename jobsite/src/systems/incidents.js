// Consequences. A warning always comes first (a shout, a horn, a red band on the side it comes from). Staying in the danger leads to a near miss card.
// A real fall, or being hit, leads to an incident report: what happened, which control failed, the hierarchy of controls, what an investigation would look at,
// one question, and then back to work from first aid with a safety hit. Everything has a cooldown, so it never nags.
//
// sim.incidents:
//   addZone({ id, name:'the red zone under the steel', box:[x0,y0,z0,x1,y1,z1] | at:[x,y,z], r, h, when?():bool, warn:'what is shouted', who:'npc id', grace: seconds (6), text? })   removeZone(id)
//   warn(kind, { who, text, from:Vector3, sound })   nearMiss(kind, ctx)   incident(kind, ctx)   kinds: see incident_cases.js   daysSince   list   enabled
//   ctx: { where, h (metres), thing:'A concrete truck', lift:bool, warned:bool }
// Machines are watched without their help: any moving machine body coming at the player counts. A machine may add hazards() -> [{ at:[x,y,z], r, h, name, text, who }] for a swing radius
//   and state.hook {x,y,z} with state.load, state.loaded or state.cycleKg for something hanging on a hook.
// Emits: safety:warning {kind, text} · safety:heeded {kind} · near-miss {kind, title, n} · incident {kind, title, severity:'lost-time', n, height?} · incident:closed {kind, right}
import * as THREE from '../../vendor/three.js';
import { SITE, GRADE, inRect } from '../config.js';
import { G } from '../core/physics.js';
import { locate, absMinutes } from './inspect_rules.js';
import { CASES, RUNGS } from './incident_cases.js';

const GRACE = 2.5, DAYS = 87, SAFE_PLACE = [66, 40, 108, 73]; // days without a recordable injury on day 1; trailers and gate, where nobody needs a hard hat
const cap = (s) => s[0].toUpperCase() + s.slice(1), low = (s) => s[0].toLowerCase() + s.slice(1);
let sys = null;
export default { id: 'incidents', init(sim) { sys = sim.incidents = create(sim); }, update(dt) { sys.update(dt); } };

function create(sim) {
  const { ui, state, bus } = sim, { h, icon } = ui, ph = sim.physics, { RAPIER, world } = ph, V = () => new THREE.Vector3(); document.head.append(h('style', { id: 'css-incidents' }, CSS));
  const zones = new Map(), cool = new Map(), pend = new Map(), dwell = { edge: 0, live: 0, under: 0, zone: new Map() }, chest = V(), a = V(), b = V(), from = V(), edgeSide = V(), ball = new RAPIER.Ball(6.5), slim = new RAPIER.Cuboid(.12, .4, .5), noTurn = { x: 0, y: 0, z: 0, w: 1 }, turnQ = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0), away = V();
  const MOVERS = ((0xffff << 16) | G.MACHINE | G.DYNAMIC) >>> 0; let grace = 4, scan = 0, slow = 0, ladderT = -9, busy = false, edgeH = 0, inspecting = false, today = 0, ppeT = 0, dropT = -99;
  const band = h('div', { class: 'inc-band' }); ui.layers.notes.append(band); const now = () => sim.elapsed, memo = () => state.get('incidents') || { list: [], ir: 14, nm: 61 };
  const hush = () => (sim.score?.hush ? sim.score.hush() : ui.layers.toast.replaceChildren());
  const ready = (k, seconds) => { if ((cool.get(k) ?? -1e9) + seconds > now()) return false; cool.set(k, now()); return true; };
  const spot = (p) => { const l = locate(p.x, p.y, p.z); return l.grid ? l.text : l.area === 'site' ? 'the edge of the site' : 'the ' + l.area; };
  const us = () => state.get('settings.region') === 'us';

  // ---- warnings ----------------------------------------------------------------------------------------
  function warn(kind, o = {}) {
    if (busy || !ready('warn:' + kind, o.cool ?? 25)) return false; const n = sim.npc.get(o.who), name = o.name || n?.name || sim.missions.impl?.who?.(o.who)?.name || 'Spotter', near = n?.shown && n.person?.pos.distanceTo(sim.player.pos) < 24; if (near) sim.npc.say(o.who, o.text, { ms: 3200 }); sim.audio.play(o.sound || 'shout', { volume: .9 }); if (!near || o.toast) ui.toast(o.text, { title: name, kind: 'warn', icon: 'warn', ms: 3600 });
    try { navigator.vibrate?.([60, 50, 60]); } catch { /* not allowed */ } flash(o.from); bus.emit('safety:warning', { kind, text: o.text }); pend.set(kind, now() + (o.hold ?? 7)); return true;
  }
  // A red hatched band on the side the danger comes from
  function flash(p) { let side = 'all'; if (p) { const t = Math.atan2(-(p.x - sim.player.pos.x), -(p.z - sim.player.pos.z)) - sim.player.yaw, d = Math.atan2(Math.sin(t), Math.cos(t)); side = Math.abs(d) < .7 ? 'top' : Math.abs(d) > 2.35 ? 'bottom' : d > 0 ? 'left' : 'right'; } band.className = 'inc-band'; void band.offsetWidth; band.className = 'inc-band on ' + side; }

  // ---- what happened ----------------------------------------------------------------------------------------
  function record(kind, title, severity, extra) { const s = memo(), near = severity === 'near-miss', n = near ? s.nm + 1 : s.ir + 1; state.set('incidents', { ...s, [near ? 'nm' : 'ir']: n, ...(near ? {} : { last: sim.time.day }), list: [{ n, kind, title, severity, t: Math.round(absMinutes(sim.time)), where: extra.where }, ...s.list].slice(0, 40) }); return n; }
  const caseOf = (kind) => (CASES[kind] ? kind : 'exclusion');
  const daysSince = () => { const s = memo(); return s.last ? Math.max(0, sim.time.day - s.last) : DAYS + sim.time.day - 1; };
  const rungs = (C) => h('ol', { class: 'inc-rungs' }, RUNGS.map(([name, term], i) => { const r = C.ladder[i]; if (!r) return null; const word = { failed: 'Failed', missing: 'Missing', late: 'Not enough alone', ok: 'In place' }[r[1]]; return h('li', { class: r[1], style: { '--i': i } }, h('div', null, h('b', null, name), h('small', null, term)), h('p', null, r[0]), h('em', null, word)); }));
  // One question. Resolves with true when the strongest control was chosen
  function question(C, done) {
    const r = sim.rng(C.title + sim.time.day), opts = r.shuffle(C.ask.options), out = h('div'), list = h('div', { class: 'inc-opts' }, opts.map((o) => h('button', { type: 'button', data: o.best ? { best: 1 } : {}, onClick: (e) => { for (const x of list.children) { x.disabled = true; if (x.dataset.best) x.classList.add('ok'); } if (!o.best) e.currentTarget.classList.add('no'); sim.audio.play(o.best ? 'ui-good' : 'ui-bad'); const w = sim.missions.impl?.who?.(C.who); out.replaceChildren(h('p', { class: 'inc-say' }, w && h('b', null, w.name + ': '), o.say)); done(!!o.best); out.scrollIntoView?.({ block: 'nearest' }); } }, o.t))); return h('div', null, h('h3', null, C.ask.q), list, out);
  }

  // Near miss: a short card, nothing is lost but the lesson is
  function nearMiss(kind, ctx = {}) {
    kind = caseOf(kind); const C = CASES[kind]; if (busy || ui.blocking || !ready('near:' + kind, 240)) return false; if (today !== sim.time.day) { today = sim.time.day; cool.delete('count'); } const count = cool.get('count') || 0; if (count >= 5) return false; cool.set('count', count + 1);
    busy = true; pend.delete(kind); const c = { where: spot(sim.player.pos), h: 4, us: us(), thing: 'Something', ...ctx }, n = record(kind, C.title, 'near-miss', c); bus.emit('near-miss', { kind, title: C.title, n }); sim.score?.kpi?.('safety', -3, 'Near miss: ' + low(C.title)); sim.audio.play('alert'); sim.player.vel.set(0, 0, 0); hush(); let right = null;
    const m = ui.modal({ class: 'inc inc-near', wide: true, dismiss: false, body: [ui.titleBlock({ title: C.title, sub: 'Near miss card', noLabel: 'No.', no: 'NM-' + String(n).padStart(3, '0'), cells: [{ k: 'Where', v: cap(c.where) }, { k: 'Severity', v: 'Nobody hurt' }] }), h('div', { class: 'inc-art', html: C.art(c) }), h('p', { class: 'inc-p' }, C.what(c)), C.could && h('p', { class: 'inc-p' }, C.could), rungs(C), question(C, (ok) => { right = ok; m.actions.replaceChildren(h('button', { class: 'btn btn-primary', type: 'button', onClick: () => m.close() }, 'Back to work')); })].filter(Boolean), actions: [], onClose: () => { busy = false; grace = GRACE + 2; if (right) { sim.score?.kpi?.('safety', 1, 'Named the right control'); sim.score?.xp?.(10, 'Near miss reported'); } bus.emit('incident:closed', { kind, right, near: true }); } }); return true;
  }

  // Lost time incident. Fades out, no fall is shown, and the report takes over
  function incident(kind, ctx = {}) {
    kind = caseOf(kind); const C = CASES[kind]; if (busy) return false; busy = true; pend.clear(); const c = { where: spot(ctx.at || from), h: 3, us: us(), thing: 'A machine', ...ctx }, was = daysSince(), n = record(kind, C.title, 'lost-time', c); sim.player.frozen = true; sim.player.vel.set(0, 0, 0); if (sim.player.held) sim.player.drop();
    sim.audio.play('thud', { volume: 1 }); bus.emit('incident', { kind, title: C.title, severity: 'lost-time', n, height: ctx.h }); sim.score?.kpi?.('safety', -8, C.title); sim.score?.kpi?.('schedule', -2, 'Work stopped after an incident'); sim.score?.kpi?.('team', -1, 'The crew saw it happen');
    hush(); ui.fade(() => new Promise((r) => setTimeout(r, 1300)), 'Everything stops.').then(() => report(C, c, kind, n, was)); return true;
  }
  function report(C, c, kind, n, was) {
    let page = 0, right = null; const body = h('div'), m = ui.modal({ class: 'inc', wide: true, dismiss: false, body, actions: [], onClose: () => back(C, kind, right) });
    const steps = () => h('div', { class: 'inc-steps', 'aria-label': `Page ${page + 1} of 3` }, [0, 1, 2].map((i) => h('i', { class: i < page ? 'on' : i === page ? 'now' : null }))), btn = (label, fn, cls = 'btn-primary') => h('button', { class: 'btn ' + cls, type: 'button', onClick: fn }, label);
    const show = () => {
      if (page === 0) body.replaceChildren(steps(), ui.titleBlock({ title: C.title, sub: 'Incident report, first version', noLabel: 'No.', no: 'IR-' + String(n).padStart(3, '0'), cells: [{ k: 'Where', v: cap(c.where) }, { k: 'Severity', v: 'Lost time', kind: 'red' }, { k: 'Days without injury', v: `${was}, now 0` }] }), h('div', { class: 'inc-art', html: C.art(c) }), h('p', { class: 'inc-p' }, C.what(c)), h('p', { class: 'inc-p' }, h('b', null, 'What failed: '), C.failed + '.'), h('p', { class: 'inc-p' }, 'This is practice, so you will get back up in a moment. On a real site this can mean never coming home again.'));
      else if (page === 1) body.replaceChildren(steps(), h('h2', null, 'What could have stopped it'), h('p', { class: 'inc-p' }, 'Read from the top. The higher the step, the less it depends on somebody paying attention.'), rungs(C), h('h3', null, 'What the investigation will look at'), h('ul', { class: 'inc-ul' }, C.found.map((t) => h('li', null, t))));
      else body.replaceChildren(steps(), h('h2', null, 'What will you change?'), question(C, (ok) => { right = ok; m.actions.replaceChildren(btn('Go to first aid', () => m.close())); }), h('p', { class: 'inc-foot' }, 'You will sometimes hear a fixed number of near misses for every serious accident. Do not rely on it. Report near misses because each one shows you a control that is not holding.'));
      m.actions.replaceChildren(...(page === 2 ? [] : [page > 0 && btn('Back', () => { page--; show(); }, ''), btn(page ? 'What will you change?' : 'Why did it happen?', () => { page++; show(); })].filter(Boolean))); body.parentElement.scrollTop = 0;
    }; show();
  }
  function firstAid() { const o = sim.npc.get('firstaid-omar'), p = o?.person?.pos || o?.pos, at = p ? [p.x, p.y, p.z] : [SITE.spawn.x, GRADE + .1, SITE.spawn.z], s = sim.map?.safeSpot?.(at, 0, { reach: 5 }) || null; return { at: s?.at || [SITE.spawn.x, GRADE + .1, SITE.spawn.z], face: p }; }
  function back(C, kind, right) {
    ui.fade(() => { const f = firstAid(); sim.time.minutes += 40; sim.player.teleport(f.at[0], f.at[1] + .02, f.at[2], f.face ? Math.atan2(-(f.face.x - f.at[0]), -(f.face.z - f.at[2])) : 0); sim.zones.update(0); }, 'First aid, 40 minutes later').then(() => {
      busy = false; grace = 8; sim.player.frozen = false; if (right) sim.score?.kpi?.('safety', 2, 'Chose the control that holds'); sim.score?.xp?.(15, 'Took part in the investigation'); ui.toast(`Omar has looked you over and cleared you. ${C.after || ''}`, { title: 'Back to work', icon: 'plus', ms: 8000 }); bus.emit('incident:closed', { kind, right, near: false }); state.flush();
    });
  }

  // ---- watching ------------------------------------------------------------------------------------------------
  const THING = [[/mixer/, 'A concrete truck'], [/truck|lorry/, 'A truck'], [/excavator|digger/, 'An excavator'], [/dozer/, 'A bulldozer'], [/loader|skid/, 'A loader'], [/telehandler/, 'A telehandler'], [/forklift/, 'A forklift'], [/bucket/, 'The concrete bucket'], [/hook/, 'The crane hook'], [/load/, 'A load on the crane'], [/crane/, 'A crane'], [/hoist/, 'The hoist car'], [/boom|scissor|lift/, 'A lift'], [/roller|compactor/, 'A roller'], [/van|car/, 'A vehicle']];
  const nameOf = (i) => { if (/^(An?|The) /.test(i.label || '')) return i.label; const t = `${i.label || ''} ${i.name || ''} ${i.tag || ''} ${i.machine || ''}`.toLowerCase(); return THING.find(([r]) => r.test(t))?.[1] || 'A machine'; };
  const hits = []; const collect = (col) => { const bd = col.parent(); if (bd && !bd.isFixed() && hits.length < 40) hits.push(col); return true; };
  function movers() {
    hits.length = 0; const p = sim.player.pos; chest.set(p.x, p.y + 1, p.z); world.intersectionsWithShape(chest, noTurn, ball, collect, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, MOVERS); let worst = null;
    for (const col of hits) {
      const bd = col.parent(), info = ph.meta.get(col.handle) || {}; if (/npc|door|gate/.test(info.tag || '') || bd === sim.player.platform?.body) continue; const dyn = bd.isDynamic(); if (dyn && (bd.isSleeping() || bd.mass() < 120 || sim.player.held?.body === bd)) continue;
      const q = col.projectPoint(chest, true)?.point; if (!q) continue; const dx = chest.x - q.x, dz = chest.z - q.z, dy = chest.y - q.y; if (Math.abs(dy) > 1.1) continue; const d = Math.hypot(dx, dz), v = bd.velocityAtPoint(q), sp = Math.hypot(v.x, v.z); if (sp < .8 || (!dyn && sp > 40)) continue; const close = d > .05 ? (v.x * dx + v.z * dz) / d : sp; if (close < .5) continue; const when = (v.x * dx + v.z * dz) / (sp * sp); if (Math.hypot(dx - v.x * when, dz - v.z * when) > .6) continue; // it will pass by
      if (dyn && !/crane|load|hook/.test(info.tag || '') && sp < 1.6) continue; const t = (d - .32) / close; if (!worst || t < worst.t) worst = { t, d, close, v, q, info, hang: /crane|load|hook|bucket/.test(`${info.tag} ${info.name}`) };
    } return worst;
  }
  function loads() { const out = []; for (const m of sim.machines.map.values()) { const s = m.state, k = s?.hook; if (!k || !Number.isFinite(k.x) || m === sim.machines.active || s.vane || /parked|out of service/i.test(s.cycle || '')) continue; if (s.load || s.loaded || s.cycleKg > 200) out.push({ x: k.x, y: k.y - (s.loadDrop ?? 3), z: k.z, r: s.loadR ?? 1.4, name: s.loadName || (s.cycleKg ? 'The concrete bucket' : 'A load') }); } return out; }
  function under() { const p = sim.player.pos; for (const l of loads()) { const up = l.y - p.y - 1.8, d = Math.hypot(l.x - p.x, l.z - p.z); if (up < .4 || d > l.r + 3) continue; a.set(p.x, p.y + 1.75, p.z); if (ph.ray(a, UP, Math.min(up, 60), { groups: ph.GROUPS.solidRay })) continue; return { ...l, d, up: up + 1.8 }; } return null; }
  // Is there an open drop within a metre? A floor that ends, and nothing solid at rail height on the way there. Returns the drop in metres
  const dropAt = (x, y, z) => { const g = ph.ray(a.set(x, y, z), DOWN, 40, { groups: ph.GROUPS.solidRay }); return g ? g.dist - .7 : 40; };
  function edge() {
    const pl = sim.player, p = pl.pos; if (pl.ladders.some((l) => Math.hypot(l.x - p.x, l.z - p.z) < 1.8 && p.y > l.y0 - 1 && p.y < l.y1 + 1)) return 0;
    let sx = 0, sz = 0, worst = 0;
    for (let i = 0; i < 8; i++) {
      const t = i * Math.PI / 4, dx = Math.sin(t), dz = Math.cos(t); const drop = dropAt(p.x + dx * 1.05, p.y + .7, p.z + dz * 1.05); if (drop < 2.4) continue;
      turnQ.setFromAxisAngle(UP, t); b.set(p.x + dx * .62, p.y + .95, p.z + dz * .62); if (world.intersectionWithShape(b, turnQ, slim, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, ph.GROUPS.player, undefined, pl.body)) continue;
      if (dropAt(p.x + dx * 1.05 + dz * .28, p.y + .7, p.z + dz * 1.05 - dx * .28) < 2.4 && dropAt(p.x + dx * 1.05 - dz * .28, p.y + .7, p.z + dz * 1.05 + dx * .28) < 2.4) continue; // a slot nobody fits through, like the well between two stair flights
      sx += dx; sz += dz; worst = Math.max(worst, drop);
    } if (worst) edgeSide.set(p.x + sx, p.y, p.z + sz); return worst;
  }
  const LIVE = /panel|\blive\b|wire|energi[sz]ed|conductor|switchgear|bus ?bar/i; function live() { const p = sim.player.pos; for (const d of sim.inspect.items.values()) { if (!(d.live || (d.trade === 'electrical' && d.category === 'safety' && d.severity === 3 && d.kind !== 'good' && LIVE.test(d.title)))) continue; if (Math.abs(d.pos.y - p.y - 1.1) > 1.7 || Math.hypot(d.pos.x - p.x, d.pos.z - p.z) > .95 || sim.inspect.found(d.id)) continue; return d; } return null; }
  const inside = (z, p) => (z.box ? p.x >= z.box[0] && p.x <= z.box[3] && p.y >= z.box[1] && p.y <= z.box[4] && p.z >= z.box[2] && p.z <= z.box[5] : Math.hypot(p.x - z.at[0], p.z - z.at[2]) < z.r && p.y > z.at[1] - 1 && p.y < z.at[1] + (z.h ?? 4));
  const machineZones = () => { const out = []; for (const m of sim.machines.map.values()) { if (!m.hazards || m === sim.machines.active) continue; try { (m.hazards(sim) || []).forEach((z, i) => out.push({ id: `${m.id}-${i}`, name: 'the swing radius of the ' + low(m.name || 'machine'), warn: 'Get out of the swing radius! The operator cannot see you there.', ...z })); } catch (e) { sim.fault('hazards ' + m.id, e); m.hazards = null; } } return out; };
  function areas(dt) { const p = sim.player.pos; for (const z of [...zones.values(), ...machineZones()]) { let t = dwell.zone.get(z.id) || 0; if ((z.when && !z.when(sim)) || !inside(z, p)) { if (t) dwell.zone.set(z.id, Math.max(0, t - dt * 2)); continue; } if (!t) { warn('zone:' + z.id, { who: z.who, name: z.speaker, text: z.warn || 'That is closed off. Come back out, please.', from: z.at ? a.set(...z.at) : null, cool: 40, toast: true }); } t += dt; dwell.zone.set(z.id, t); if (t > (z.grace ?? 6) + 1) { dwell.zone.set(z.id, 0); nearMiss(z.kind || 'exclusion', { thing: z.name || 'a closed area', text: z.text }); } } }
  function ppe(dt) { const p = sim.player.pos; if (!state.get('onboarded') || state.get('ppe') !== false || !inRect(SITE.bounds, p.x, p.z) || inRect(SAFE_PLACE, p.x, p.z)) { ppeT = 0; return; } if ((ppeT += dt) < .6 || !ready('ppe', 20)) return;
    ui.modal({ class: 'inc inc-ppe', title: 'Hold on, no hard hat', dismiss: false, body: [h('p', { class: 'inc-p' }, h('b', null, 'Omar Reyes: '), 'Nobody goes past this line without a hard hat, vest, safety glasses and boots. That goes for you, for Dana and for the owner.'), h('p', { class: 'inc-p' }, 'It is the last layer of protection, not the first. But it has to be there.')], actions: [{ label: 'Back to the gate', onClick: () => { const s = SITE.spawn; sim.player.teleport(s.x, GRADE + .1, s.z, 0); } }, { label: 'Put it on', kind: 'primary', onClick: () => { state.set('ppe', true); sim.audio.play('hat-clunk'); sim.score?.kpi?.('safety', 1, 'Hard hat, vest, glasses, boots'); } }] }); }

  // ---- events ------------------------------------------------------------------------------------------------------
  bus.on('near-miss', (p) => { if (p && p.n == null) record(p.kind || 'other', p.title || 'Near miss', 'near-miss', { where: spot(sim.player.pos) }); }); // reported by another system, for example a braking truck
  bus.on('player:ladder', () => { ladderT = now(); }); bus.on('player:teleport', () => { grace = Math.max(grace, GRACE); pend.clear(); }); bus.on('inspect:up', () => { inspecting = true; }); bus.on('inspect:down', () => { inspecting = false; }); bus.on('machine:exit', () => { grace = 4; });
  bus.on('player:fall', ({ height, pos }) => {
    if (!api.enabled || grace > 0) return; const f = from, build = [-1.5, -1.5, 55.5, 37.5], pit = inRect(SITE.pit, pos.x, pos.z, 1.5) && pos.y < -1.5; const kind = now() - ladderT < 2.5 ? 'fall-ladder' : pit ? 'fall-pit' : inRect([.3, .3, 53.7, 35.7], f.x, f.z) && inRect([-.3, -.3, 54.3, 36.3], pos.x, pos.z) ? 'fall-hole' : inRect(build, f.x, f.z) || inRect(SITE.steelWing, f.x, f.z, 1) ? 'fall-edge' : 'fall-edge'; incident(kind, { h: height, at: f });
  });
  bus.on('player:land', ({ height }) => { if (!api.enabled || grace > 0 || height < 1.3 || height > 2.4 || now() - dropT < 90) return; dropT = now(); ui.toast(us() ? `You jumped down ${Math.round(height * 3.28)} ft. Take the stair, a ladder or a ramp. Ankles do not forgive that.` : `You jumped down ${height.toFixed(1)} m. Take the stair, a ladder or a ramp. Ankles do not forgive that.`, { title: 'That was a jump', kind: 'warn', icon: 'warn' }); });
  if (sim.modules.has('steelwing') || !sim.params.get('only')) zones.set('steel-erection', { id: 'steel-erection', name: 'the red zone under the steel erection', box: [89.2, GRADE - .5, -17, 100.8, 3.6, 11.2], warn: 'Hey! Out from under the steel! We are bolting up there.', who: 'steel-jo', grace: 7, text: 'Jo\u2019s crew stopped because someone was standing underneath.', when: () => sim.zones.get('steelwing') && sim.time.minutes % 1440 > 420 && sim.time.minutes % 1440 < 1050 });

  const api = {
    enabled: true, warn, nearMiss, incident, CASES, RUNGS, addZone(z) { zones.set(z.id, z); return z; }, removeZone: (id) => { zones.delete(id); dwell.zone.delete(id); }, zones, get daysSince() { return daysSince(); }, get list() { return memo().list; }, get busy() { return busy; }, movers, loads, edge,
    update(dt) {
      if (!api.enabled || busy) return; const pl = sim.player; if (ui.blocking || !pl.enabled || pl.frozen || sim.input.mode !== 'walk') { grace = Math.max(grace, .8); return; } if (grace > 0) { grace -= dt; if (pl.grounded) from.copy(pl.pos); return; }
      if (pl.ladder) ladderT = now(); if (pl.grounded && !pl.ladder) from.copy(pl.pos); for (const [k, t] of pend) if (now() > t) { pend.delete(k); bus.emit('safety:heeded', { kind: k }); }
      if ((scan += dt) > .1) { scan = 0; const w = movers(); if (w) { if (w.d < .42 && w.close > 1.1) { incident('struck', { thing: nameOf(w.info), at: pl.pos, lift: w.hang, warned: pend.has('struck') }); return; } if (w.t < 2.4) { a.set(w.v.x, 0, w.v.z).normalize(); b.set(chest.x - w.q.x, 0, chest.z - w.q.z); const s = a.x * b.z - a.z * b.x, side = V().set(-a.z, 0, a.x).multiplyScalar(s >= 0 ? 1 : -1), right = side.x * Math.cos(pl.yaw) - side.z * Math.sin(pl.yaw), t = nameOf(w.info).replace(/^(An?|The) /, ''); warn('struck', { who: w.hang ? 'rig-tess' : null, name: w.hang ? null : 'Spotter', text: `${cap(t)}! ${Math.abs(right) < .4 ? 'Get back!' : right > 0 ? 'Step right!' : 'Step left!'}`, from: away.set(w.q.x, w.q.y, w.q.z), sound: w.hang ? 'air-horn' : 'truck-horn', cool: 6, hold: 4, toast: true }); } } }
      if ((slow += dt) > .25) {
        const d = slow; slow = 0; const l = under();
        if (l && l.d < l.r + 2.2) { if (warn('under-load', { who: 'rig-tess', text: 'There is a load above you! Out from under it!', sound: 'air-horn', cool: 30, toast: true })) dwell.under = 0; if (l.d < l.r + 1) dwell.under += d; if (dwell.under > 3.5) { dwell.under = 0; nearMiss('under-load', { thing: l.name, h: l.up }); return; } } else dwell.under = Math.max(0, dwell.under - d);
        if (pl.grounded && !pl.ladder && !pl.platform) { const e = edge(); if (e) edgeH = e; dwell.edge = e ? dwell.edge + d : Math.max(0, dwell.edge - d * 2); const pit = inRect(SITE.pit, pl.pos.x, pl.pos.z, 3) && pl.pos.y > -2.5; if (e && dwell.edge > .4) warn(pit ? 'pit-edge' : 'open-edge', { who: pit ? 'civil-hank' : 'hse-ife', name: pit ? 'Hank Moreau' : 'Ife Adeyemi', text: pit ? 'Step back from the edge. The ground there does not hold what it promises.' : 'Open edge. Two steps back, please.', from: edgeSide, cool: 75, hold: 9 }); if (dwell.edge > 9) { dwell.edge = 0; nearMiss(pit ? 'pit-edge' : 'open-edge', { h: Math.min(edgeH, 40) }); return; } }
        const v = !inspecting && live(); if (v) { dwell.live += d; if (dwell.live > 1.6) warn('live', { who: 'elec-sunny', text: 'That one is live! Hands off, two steps back.', from: v.pos, cool: 60, toast: true }); if (dwell.live > 8) { dwell.live = 0; nearMiss('live', {}); return; } } else dwell.live = Math.max(0, dwell.live - d);
        areas(d); ppe(d);
      }
    },
  };
  return api;
}

const CSS = `
.inc-band{position:absolute;inset:0;pointer-events:none!important;opacity:0;--b:repeating-linear-gradient(-45deg,var(--red) 0 12px,#fff 12px 20px)}
.inc-band.on{animation:inc-band 1.5s ease-out}@keyframes inc-band{0%,45%{opacity:1}22%{opacity:.35}100%{opacity:0}}
.inc-band::before,.inc-band::after{content:'';position:absolute;background:var(--b)}
.inc-band.top::before,.inc-band.all::before{left:0;right:0;top:0;height:16px}.inc-band.bottom::before,.inc-band.all::after{left:0;right:0;bottom:0;height:16px}.inc-band.left::before{top:0;bottom:0;left:0;width:16px}.inc-band.right::before{top:0;bottom:0;right:0;width:16px}
.modal.inc h2{font:700 28px/1.06 var(--head);margin:0 0 8px}.modal.inc h3{font:700 22px/1.12 var(--head);margin:14px 0 8px}.inc .modal-body{padding-top:16px}
.inc-p{margin:0 0 10px;font-size:17px;line-height:1.45;text-wrap:pretty}.inc-art{border:1.5px solid var(--ink);margin:12px 0;line-height:0;max-width:560px}.inc-art svg{width:100%;height:auto}
.inc-steps{display:flex;gap:5px;margin-bottom:14px}.inc-steps i{flex:1;height:7px;background:var(--line)}.inc-steps .on{background:var(--ink)}.inc-steps .now{background:var(--red)}
.inc-rungs{list-style:none;margin:10px 0 14px;padding:0;border-top:1.5px solid var(--ink)}
.inc-rungs li{display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:9px 8px 10px calc(8px + var(--i) * 9px);border-bottom:1px solid var(--line)}
.inc-rungs b{display:block;font:700 19px/1.15 var(--head)}.inc-rungs small{font-size:14px;color:var(--ink-2)}.inc-rungs p{grid-column:1/-1;margin:2px 0 0;line-height:1.35}
.inc-rungs em{grid-row:1;grid-column:2;align-self:start;font:700 17px/1.2 var(--head);font-style:normal;padding:1px 8px 2px;border:2px solid currentColor;color:var(--ink-3)}.inc-rungs .failed em{color:var(--red)}.inc-rungs .missing em{color:var(--ink)}.inc-rungs .ok em{color:var(--green)}.inc-rungs .failed{background:#fdeeec}
.inc-ul{margin:0;padding-left:20px}.inc-ul li{margin:5px 0;line-height:1.4}.inc-opts{display:grid;gap:8px}.inc-opts button{text-align:left;min-height:52px;padding:10px 14px;border:2px solid var(--ink);border-radius:4px;background:var(--paper);font:600 16px/1.32 var(--body)}.inc-opts button:active{background:var(--hl)}
.inc-opts button:disabled{color:var(--ink-2);border-color:var(--line);cursor:default}.inc-opts .ok:disabled{border-color:var(--green);color:var(--ink);background:#e8f5ec}.inc-opts .no:disabled{border-color:var(--red)}
.inc-say{margin:12px 0 0;padding:9px 12px;border:1.5px solid var(--ink);line-height:1.42}.inc-foot{margin:16px 0 0;font-size:14px;line-height:1.4;color:var(--ink-2)}
@media (min-width:760px){.inc .modal-body{padding-left:28px;padding-right:28px}}
@media (min-width:640px) and (max-height:560px){.inc .inc-art{float:right;width:46%;margin:12px 0 10px 20px}.inc .inc-art+.inc-p{margin-top:12px}.inc .inc-rungs{clear:both}}
@media (prefers-reduced-motion:reduce){.inc-band.on{animation-duration:2.4s;animation-timing-function:steps(1)}}`;
