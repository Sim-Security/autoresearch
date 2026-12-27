// The inspection loop: raise the camera, tap what looks wrong (or right), freeze a photo, write the report, get it marked, check the repair.
// Public API on sim.inspect (also as sim.inspect.impl.*):
//   raise() lower() toggle() up            the viewfinder
//   shoot(x, y)                            take a photo at normalised device coordinates (-1..1); used by taps, the shutter and tests
//   open(id)                               the right sheet for an item: report, back-check or the record in the Quality app
//   report(id) backcheck(id)               one sheet directly
//   progress(zoneId?, role?)               {found, total, known}. zoneId null = whole site. known false = that floor has not been loaded yet and has no list
//   log()                                  found items, newest first: [{id, d, f, no, at, crew}]
//   areas() here()                         counts per area, and the area the player is standing in. Outdoors these are the `key`s of AREAS in inspect_rules.js
//   pen(id)                                the red circle for that photo, as an SVG string
//   photo(id) track(id|null) status(id) isNear(id)
//   seen(id, from)                         could a person whose eyes are at `from` see that item? (for tests)
// When the trade has really fixed something, it changes in the world: inspect_repairs.js takes the broken pieces out and puts the right ones in
// (inspect_fixes.js says which), and an item may also carry repaired(sim), called once, so that a zone can change its own model.
import * as THREE from '../../vendor/three.js';
import { MODULES } from '../manifest.js';
import { LEVELS } from '../config.js';
import { rng } from '../core/rng.js';
import { ACTIONS, SEVERITY, FIX_TIME, NOTHING, TRADES_NAME, actionOf, answerOptions, tradeOptions, crewOf, locate, absMinutes, siteDate, siteClock, mark } from './inspect_rules.js';
import { CSS } from './inspect_css.js';
import { createRepairs } from './inspect_repairs.js'; import { AGREED } from './inspect_fixes.js';

const REACH = 12, FIRST_NO = 232, HINT_AFTER = 75, HINT_FOR = 30, MEM = 60;
const SEE_THROUGH = new Set(['glass', 'chainlink', 'debrisNet', 'snowFence', 'rebar', 'poly']);
const _v = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const buzz = (p) => { try { navigator.vibrate?.(p); } catch { /* not allowed here */ } };
let S = null, el = {}, up = false, zoom = 1, baseFov = 0, setFov = 0, lastYaw = 0, lastPitch = 0, keepSpeed = 0, blockedLast = false;
let pending = null, shotCam = null, sheet = null, tags = null, fixes = null, tracked = null, ready = [], slow = 0, quiet = 0, lastToast = -99, ring = '';
const mem = new Map(), misses = [], hinted = new Set(), catalog = new Map(), offered = { t: 0, zone: null };
const found = () => S.state.get('found') || {};
const item = (id) => S.inspect.items.get(id) || catalog.get(id);
const now = () => absMinutes(S.time);
const noOf = (f) => f?.n || 0;

// ---- which walk sheet an item belongs to: the floor you see it from, or the named place outside. Several zones can share one place ------
const homes = new Map(), SHEET = { earthworks: 'excavation', 'l6-deck': 'l6', linkbridge: 'icra', mobilecrane: 'steelwing', towercrane: 'structure', 'trailers-court': 'trailers', 'trailers-firstaid': 'trailers' };
function home(d) { let z = homes.get(d.id); if (!z) homes.set(d.id, z = LEVELS[d.zone] ? d.zone : locate(...d.at).key || SHEET[d.zone] || d.zone || 'site'); return z; }
function* everything() { for (const d of S.inspect.items.values()) yield d; for (const d of catalog.values()) if (!S.inspect.items.has(d.id)) yield d; }
function progress(zone, role) { let f = 0, n = 0; const F = found(); zone = SHEET[zone] || zone; for (const d of everything()) { if (zone && home(d) !== zone) continue; if (role && d.roles?.length && !d.roles.includes(role)) continue; n++; if (F[d.id]) f++; } return { found: f, total: n, known: n > 0 }; }
// Counts per area for the walk sheets: Map area -> {found, total, cats: {category: [found, total]}}
function areas() { const m = new Map(), F = found(); for (const d of everything()) { const z = home(d); let o = m.get(z); if (!o) m.set(z, o = { found: 0, total: 0, cats: {} }); const c = o.cats[d.category] ||= [0, 0]; o.total++; c[1]++; if (F[d.id]) { o.found++; c[0]++; } } return m; }
// Floors are built only when somebody walks onto them, so read the finding lists of loaded world modules up front. The app can then show honest totals.
async function readCatalog() { for (const m of MODULES) if (m.path.startsWith('./world/') && S.modules.has(m.id)) { try { const mod = await import('.' + m.path); for (const d of mod.DEFICIENCIES || []) if (!catalog.has(d.id)) catalog.set(d.id, { zone: m.id, ...d }); } catch { /* the module already failed at boot and was reported there */ } } S.bus.emit('inspect:catalog'); }

// ---- finding what was tapped -------------------------------------------------------------------------------------------------------------
// A straight look from a to b through glass, mesh and the thin invisible panels that stand in for rails. Many items sit on or in something solid, so a hit
// just in front of b counts as the thing itself when that body is no bigger than a crate, or when b is in the wall and on this side of it.
// A wall between a and b always blocks, however close the item hangs to the back of it.
const OWN = .75;
function sees(a, b, slack) {
  _d.subVectors(b, a); let left = _d.length(); if (left < .1) return true; _d.normalize(); _p.copy(a); const groups = S.physics.GROUPS.solidRay;
  for (let i = 0; i < 6; i++) {
    const h = S.physics.ray(_p, _d, left - .03, { groups }); if (!h) return true; const c = h.collider, e = extents(c), rem = left - h.dist;
    if (SEE_THROUGH.has(h.info.surface) || (h.info.surface == null && e && Math.min(...e) < .07)) { const step = h.dist + .12; left -= step; if (left < .1) return true; _p.addScaledVector(_d, step); continue; }
    if (rem > slack) return false; if (e && Math.max(...e) <= OWN) return true; if (!c.containsPoint(b)) return rem <= .06;
    const out = S.physics.ray(b, _d, 3, { groups, solid: false }); return rem <= (out ? out.dist : 3) + .03;
  }
  return false;
}
function extents(c) { try { const e = c.halfExtents?.(); if (e) return [e.x, e.y, e.z]; const r = c.radius?.(), h = c.halfHeight?.(); return r ? [r, h ?? r, r] : null; } catch { return null; } }
function visible(d, eye) {
  const s = Math.max(.3, d.r); if (sees(eye, d.pos, s)) return true; _r.set(d.pos.z - eye.z, 0, eye.x - d.pos.x).normalize().multiplyScalar(d.r * .6);
  _w.copy(d.pos).add(_r); if (sees(eye, _w, s * .8)) return true; _w.copy(d.pos).sub(_r); if (sees(eye, _w, s * .8)) return true; _w.copy(d.pos); _w.y += d.r * .6; return sees(eye, _w, s * .8);
}
const shown = (d) => { const z = S.zones.get(d.zone); return !z || !!z.detail?.visible; };
// The item under or near a tap. Thumbs are wide, so small targets get at least `pad` pixels of grace.
function find(x, y, pad = 34) {
  const cam = S.camera, W = S.engine.width, H = S.engine.height, k = H / 2 / Math.tan(cam.fov * Math.PI / 360); cam.getWorldPosition(_e); let best = null, bs = 1e9;
  for (const d of S.inspect.items.values()) {
    if (!shown(d)) continue; const dist = _e.distanceTo(d.pos); if (dist - d.r > REACH) continue; _v.copy(d.pos).project(cam); const inside = dist < d.r + .3; if (_v.z > 1 && !inside) continue;
    const px = Math.hypot((_v.x - x) * W / 2, (_v.y - y) * H / 2), rad = d.r * k / Math.max(.4, dist), ok = Math.max(rad * 1.1, Math.min(rad * 2.2, rad + pad), pad * .8); if (inside ? px > H : px > ok) continue;
    const score = px / ok + dist * .02; if (score >= bs) continue; if (!inside && !visible(d, _e)) continue; best = d; bs = score;
  }
  return best;
}
// `wide`: the white button takes whatever is in the middle of the frame, so it needs less aim than a finger on the thing itself
function shoot(x, y, wide = false) {
  if (!up || S.ui.blocking || pending) return null; S.audio.play('camera'); buzz(12); focus(x, y);
  const d = find(x, y, wide ? 80 : 34); if (d) { pending = d; return d.id; }
  // Nothing there. Say so kindly, or say that it is too far away to judge.
  _v.set(x, y, .5).unproject(S.camera); S.camera.getWorldPosition(_e); _v.sub(_e).normalize(); const h = S.physics.ray(_e, _v, 80); const far = !h || h.dist > REACH + .5;
  if (far) { const side = closeBy(); say(side ? `Nothing here. ${side}` : h && h.dist < 60 ? 'Too far away to judge. Walk closer' : 'Nothing to inspect out there', x, y); return null; }
  const t = S.elapsed; misses.push(t); while (misses.length && t - misses[0] > 25) misses.shift();
  if (misses.length >= 6) { misses.length = 0; say('Slow down. Look first, then shoot', x, y, 'bad'); kpi('team', -1, 'Photos of everything and reports of nothing'); buzz([20, 60, 20]); return null; }
  const fine = ['Nothing wrong here', 'That one is fine', 'Looks right', 'Nothing to report here'][misses.length % 4], side = wide && (hunt() || !Object.keys(found()).length) ? closeBy() : null; say(side ? `${fine}. ${side}` : fine, x, y); return null;
}
// Aiming over the top of something that lies at your feet: walking closer would only make it worse, so say which way to turn
function closeBy() {
  const F = found(), cam = S.camera; let best = null, bd = 4.5; cam.getWorldPosition(_e); for (const d of S.inspect.items.values()) { if (F[d.id] || !shown(d)) continue; const s = _e.distanceTo(d.pos); if (s < bd && visible(d, _e)) { bd = s; best = d; } } if (!best) return null;
  _v.copy(best.pos).project(cam); if (_v.z < 1 && Math.abs(_v.x) < 1 && Math.abs(_v.y) < 1) return null; // it is in the picture already
  _v.subVectors(best.pos, _e); const dy = _v.y, flat = Math.hypot(_v.x, _v.z), p = S.player; let turn = Math.atan2(-_v.x, -_v.z) - p.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); if (flat > .7 && Math.abs(turn) > 2) return 'Look behind you'; if (flat > .7 && Math.abs(turn) > .6) return `Look to your ${turn > 0 ? 'left' : 'right'}`;
  return Math.atan2(dy, flat) < p.pitch ? 'Look around your feet' : 'Look above you';
}
const kpi = (key, n, why) => { if (n) S.score?.kpi?.(key, n, why); };

// ---- the photo: one extra render of a small piece of the canvas, aimed at the finding ---------------------------------------------------
function takePhoto(d) {
  const R = S.renderer, E = S.engine, cam = shotCam, w = Math.min(384, E.width), h = Math.round(w * .75), pr = R.getPixelRatio(); cam.near = S.camera.near; cam.far = S.camera.far; S.camera.getWorldPosition(cam.position); const dist = cam.position.distanceTo(d.pos);
  if (dist > .5) cam.lookAt(d.pos); else cam.quaternion.copy(S.camera.quaternion); cam.aspect = w / h; cam.fov = clamp(2 * Math.atan(d.r * 1.9 / Math.max(.5, dist)) * 180 / Math.PI, 16, 66); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const c = document.createElement('canvas'); c.width = 384; c.height = 288; const g = c.getContext('2d'); const was = tags.mesh.visible; tags.mesh.visible = false;
  try { R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.setScissorTest(true); R.render(S.scene, cam); const s = R.domElement; g.drawImage(s, 0, s.height - h * pr, w * pr, h * pr, 0, 0, 384, 288); } catch (e) { S.fault('inspection photo', e); } finally { R.setScissorTest(false); R.setViewport(0, 0, E.width, E.height); tags.mesh.visible = was; }
  const url = c.toDataURL('image/jpeg', .72), t = document.createElement('canvas'); t.width = 72; t.height = 54; t.getContext('2d').drawImage(c, 0, 0, 72, 54); const k = 144 / Math.tan(cam.fov * Math.PI / 360);
  return { url, tiny: t.toDataURL('image/jpeg', .55), r: clamp(d.r * k / Math.max(.5, dist), 46, 104) };
}
const rings = new Map(); // radius of the pen circle on each photo taken since loading
function remember(id, ph) { rings.set(id, ph.r); mem.delete(id); mem.set(id, ph.url); while (mem.size > MEM) mem.delete(mem.keys().next().value); const T = { ...(S.state.get('apps.quality.thumbs') || {}) }; delete T[id]; T[id] = ph.tiny; const ids = Object.keys(T); for (let i = 0; i < ids.length - MEM; i++) delete T[ids[i]]; S.state.set('apps.quality.thumbs', T); }
const photo = (id) => mem.get(id) || S.state.get('apps.quality.thumbs')?.[id] || null;
// A pen circle drawn twice around by hand, a little different for every item
function circle(seed, r) { const q = rng('pen-' + seed), pts = []; for (let i = 0; i <= 30; i++) { const a = -2 + i / 30 * Math.PI * 2.32, k = 1 + (q() - .5) * .07 + i * .002; pts.push([192 + Math.cos(a) * r * 1.08 * k, 144 + Math.sin(a) * r * .94 * k]); } let p = `M${pts[0].map((v) => v.toFixed(1))}`; for (let i = 1; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]]; p += `Q${a.map((v) => v.toFixed(1))} ${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`; } return p; }
const pen = (id, r) => `<svg viewBox="0 0 384 288" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path pathLength="1" d="${circle(id, r || rings.get(id) || 80)}"/></svg>`;
function figure(id, ph, cap, good, dry) { const { h } = S.ui; return h('figure', { class: 'in-photo' + (good ? ' good' : '') + (dry ? ' dry' : '') }, h('img', { src: ph.url, alt: 'Photo of the finding' }), h('div', { class: 'in-ink', html: pen(id, ph.r) }), cap && h('figcaption', null, cap)); }

// ---- the report --------------------------------------------------------------------------------------------------------------------------
function reportSheet(d, ph) {
  if (sheet) return; const { h, icon } = S.ui, at = locate(...d.at), t = now(), n = nextNo(), a = {}; let open = 0; const opts = answerOptions(d), trades = tradeOptions(d); const praise = () => a.action === 'praise';
  const Q = [
    { key: 'what', q: 'What do you see?', ask: opts.map((o) => ({ v: o, t: o.t })), text: () => a.what?.t },
    { key: 'action', q: 'What do you do first?', ask: ACTIONS.map((o) => ({ v: o.id, t: o.t, s: o.s })), text: () => actionOf(a.action).t, cls: 'two' },
    { key: 'trade', q: () => (praise() ? 'Whose work is it?' : 'Who puts it right?'), ask: trades.map((o) => ({ v: o, t: TRADES_NAME(o), s: crewOf(o).company })), text: () => TRADES_NAME(a.trade), cls: 'two' },
    { key: 'sev', q: 'How serious is it?', ask: SEVERITY.map((o) => ({ v: o.n, t: `${o.n}. ${o.t}`, s: o.s })), text: () => SEVERITY[a.sev - 1].t, skip: praise },
  ];
  const list = h('div', { class: 'in-qs' }), foot = h('div', { class: 'in-foot' }); const main = h('div', { class: 'in-main' }, list, foot);
  const body = h('div', { class: 'in-report' }, h('div', { class: 'in-side' }, figure(d.id, ph), h('p', { class: 'in-look' }, d.look)), main);
  const draw = (from) => {
    const qs = Q.filter((q) => !q.skip?.()), left = qs.filter((q) => a[q.key] == null).length; if (open == null && left) open = Q.indexOf(qs.find((q) => a[q.key] == null));
    list.replaceChildren(...qs.map((q, i) => { const on = Q[open] === q, done = a[q.key] != null, name = typeof q.q === 'function' ? q.q() : q.q; if (!on && !done) return h('div', { class: 'in-q wait' }, h('i', null, i + 1), h('span', null, name));
      if (!on) return h('button', { class: 'in-q done', type: 'button', data: { q: q.key }, onClick: () => { open = Q.indexOf(q); draw(); } }, h('i', null, i + 1), h('span', null, h('small', null, name), h('b', null, q.text())), h('em', null, 'Change'));
      return h('div', { class: 'in-q on' }, h('h3', null, h('i', null, i + 1), name), h('div', { class: 'in-opts ' + (q.cls || ''), role: 'radiogroup', 'aria-label': name }, q.ask.map((o, j) => h('button', { type: 'button', role: 'radio', class: 'in-opt', 'aria-checked': String(a[q.key] === o.v), data: { q: q.key, i: j, v: typeof o.v === 'object' ? (o.v.ok ? 'ok' : 'no') : o.v }, onClick: () => { a[q.key] = o.v; if (q.key === 'action' && praise()) delete a.sev; S.audio.play('tick'); buzz(6); open = null; draw(true); } }, h('b', null, o.t), o.s && h('small', null, o.s))))); }));
    body.classList.toggle('mid', a.what != null); const all = left === 0 && open == null; foot.replaceChildren(all ? h('button', { class: 'btn btn-go in-send', type: 'button', onClick: send }, icon('check', 20), 'Send the report') : h('span', { class: 'in-left' }, `${qs.length - left} of ${qs.length} filled in`));
    if (from) requestAnimationFrame(() => (all ? foot : list.querySelector('.in-q.on'))?.scrollIntoView?.({ block: 'nearest' }));
  };
  const send = () => { const res = mark(d, a, hinted.has(d.id)); const f = record(d, a, res, ph, n, t); list.remove(); body.replaceWith(resultView(d, a, res, ph, f)); m.el.classList.add('marked'); m.el.querySelector('.modal-body').scrollTop = 0; S.audio.play('stamp'); setTimeout(() => S.audio.play(res.score >= 70 ? 'success' : res.score >= 40 ? 'tick' : 'fail'), 260); buzz(res.score >= 70 ? [15, 40, 25] : 40); };
  const m = sheet = S.ui.modal({ title: `Field report ${n}`, kicker: `${at.text}, ${siteDate(t)} ${siteClock(t)}`, class: 'in-modal', wide: true, body, actions: [], onClose: () => { sheet = null; again(); } }); draw(); return m;
}
const nextNo = () => { let n = FIRST_NO - 1; for (const f of Object.values(found())) n = Math.max(n, noOf(f)); return n + 1; };
function record(d, a, res, ph, n, t) {
  const good = d.kind === 'good', at = tags.spot(d); const f = { n, t, score: res.score, correct: res.correct, action: a.action, trade: a.trade, sev: a.sev || 0, said: a.what?.i ?? -1, hint: hinted.has(d.id) ? 1 : 0, st: good ? 'closed' : 'open', due: t + (good ? 0 : FIX_TIME[d.severity] || 60) * (d.action === 'rfi' ? 2 : 1), round: 0, tag: at, hist: [[t, good ? 'Recorded as good practice' : 'Reported from the walk']] };
  S.state.set('found', { ...found(), [d.id]: f }); remember(d.id, ph); hinted.delete(d.id); lastFind = d; offered.t = 0; misses.length = 0; ringOff();
  for (const [key, v, why] of res.fx) kpi(key, v, why); if (res.xp) S.score?.xp?.(res.xp, good ? 'Good work recognised' : 'Finding reported');
  S.bus.emit('inspect:found', { id: d.id, correct: res.correct, score: res.score, zone: home(d), kind: d.kind, category: d.category, action: a.action, slip: res.slip }); tags.dirty = true; return f;
}
const KPI = { safety: 'Safety', quality: 'Quality', schedule: 'Schedule', cost: 'Cost', team: 'Team' };
const SLIPS = {
  'missed-stop': 'People were still working next to it while you filled in the form. When somebody can get hurt, stop the work first and write it down after.',
  'needless-stop': 'A whole crew stood still for something that could have waited. Stop work is for danger. Use it freely for that, and keep its weight for the day you need it.',
  'false-alarm': 'You wrote up good work as a problem. Crews remember that. Know what right looks like before you raise the pen.', missed: 'You had it in the frame and signed it off as fine. Look for what is missing as well as what is there.',
};
const SAFE = { observation: 'Here the crew could put it right on the spot, so a conversation would also have done.', punch: 'Once the area is safe, the repair itself is a punch item.', hold: 'A hold on this one step would also have done.', other: 'Once the area is safe, it still needs the paperwork you see under How it gets fixed.' };
const NEXT = {
  praise: (c) => `${c.name} gets the photo for the next toolbox talk. Good work that is noticed gets repeated.`, observation: (c) => `You walk over to ${c.name} and settle it now. The record stays, so you can see whether it comes back.`, punch: (c) => `It is on the list for ${c.company}. They will tell you when it is ready to check.`,
  rfi: () => 'Jun Park sends it as an RFI today, with your photo. The spot stays open until the answer is built.', ncr: (c) => `Lena Kowalski issues the report to ${c.company}. They propose a repair, the designer agrees it, then they fix it.`, reject: (c) => `It is tagged and moved to the quarantine area. ${c.company} sends it back and orders the right one.`,
  hold: (c) => `${c.company} stops at this step. Nothing gets covered or loaded until you release it.`, 'stop-work': () => 'The area is clear and taped off, and Ife Adeyemi is on her way. Work starts again when the danger is gone.',
};
export function refLine(ref, region) { if (!ref) return null; const out = [ref[region === 'us' ? 'us' : 'ca'], ref.spec].filter(Boolean); return out.length ? out : null; }
function verdict(s, good) { return s >= 90 ? [good ? 'Good eye' : 'Good catch', 'green'] : s >= 70 ? ['Reported', 'green'] : s >= 40 ? ['Corrected', 'blue'] : ['Learn from it', 'red']; }
function resultView(d, a, res, ph, f) {
  const { h, icon } = S.ui, good = d.kind === 'good', right = d.answers.find((x) => x.ok), crew = crewOf(d.trade), [word, tone] = verdict(res.score, good), act = actionOf(d.action), mine = actionOf(a.action), refs = refLine(d.ref, S.state.get('settings.region', 'ca'));
  const row = (k, said, ok, truth, note) => h('div', { class: 'in-line ' + (ok ? 'ok' : 'no') }, h('i', null, icon(ok ? 'check' : 'x', 20)), h('div', null, h('small', null, k), ok ? h('b', null, said) : h('del', null, said || 'Left empty'), !ok && h('ins', null, truth), note && h('p', null, note)));
  const part = (k) => res.parts.find((p) => p.key === k);
  const rows = [row('What you saw', a.what?.t, part('what').ok, right?.t), row('First action', mine.t, part('action').ok, act.t, res.safeSide ? `Stopping was the safe side, and nobody is ever marked down for it. ${SAFE[d.action] || SAFE.other}` : part('action').ok ? act.use : `${act.use}${part('action').got ? ' Your choice would still have dealt with it, so it earns part of the points.' : ''}`), row(good ? 'Whose work' : 'Who puts it right', TRADES_NAME(a.trade), part('trade').ok, `${TRADES_NAME(d.trade)}, ${crew.company}`)];
  if (part('sev')) rows.push(row('How serious', a.sev ? SEVERITY[a.sev - 1].t : 'Not rated', part('sev').ok, SEVERITY[d.severity - 1].t, part('sev').ok ? null : SEVERITY[d.severity - 1].s + '.'));
  const close = () => { const s = sheet; s?.close(null); };
  return h('div', { class: 'in-report in-result' }, h('div', { class: 'in-side' }, figure(d.id, ph, null, good, true), h('div', { class: 'in-stamp ' + tone }, h('b', null, word), h('span', null, `${res.score} of 100`)), res.fx.length > 0 && h('ul', { class: 'in-kpi' }, res.fx.map(([k, v, why]) => h('li', { class: v > 0 ? 'up' : 'down' }, h('b', null, `${KPI[k]} ${v > 0 ? '+' : '\u2212'}${Math.abs(v)}`), h('span', null, why)))), f.hint ? h('p', { class: 'in-note' }, 'The hint cost 15 points.') : null),
    h('div', { class: 'in-main' }, h('h3', { class: 'in-title' }, d.title), res.slip && h('p', { class: 'in-slip' }, SLIPS[res.slip]), h('div', { class: 'in-lines' }, rows), h('section', null, h('h4', null, good ? 'Why it is worth copying' : 'Why it matters'), h('p', null, d.why)), h('section', null, h('h4', null, good ? 'What right looks like' : 'How it gets fixed'), h('p', null, d.fix)),
      refs && h('section', null, h('h4', null, 'Where to look it up'), h('ul', { class: 'in-refs' }, refs.map((r) => h('li', null, r)))), h('section', { class: 'in-next' }, h('h4', null, 'What happens now'), h('p', null, NEXT[res.safeSide ? 'stop-work' : d.action](crew)), S.ui.apps.get('quality') && h('p', { class: 'in-note' }, `Number ${f.n} on the deficiency log, and on the tag at the spot.`)),
      h('div', { class: 'in-foot two' }, S.ui.apps.get('quality') && h('button', { class: 'btn', type: 'button', data: { go: 'log' }, onClick: () => { close(); lower(); S.ui.apps.open('quality', { item: d.id }); } }, 'Open the log'), h('button', { class: 'btn btn-primary', type: 'button', data: { go: 'on' }, onClick: close }, 'Keep walking'))));
}

// ---- back-check: the trade says it is done. Is it? ----------------------------------------------------------------------------------------
// What is still wrong, if anything. The words must hold for what stands there: `untouched` and `half` leave the fault in the world, after `next` and
// `covered` it is gone (see visibleFix), and what is wrong then is the run beside it or the missing proof.
const ODD = { photo: ['The new piece is a slightly different shade. The label says it is the same product from a newer batch.', 'There is dust and a boot print on it. The repair underneath is sound.'], paper: ['The date on the tag is written the wrong way round. The photo and the name are there.', 'The photo on the tag is crooked and a little dark, but you can see the finished repair and who did it.'] };
const HIDDEN = new Set(['drywall', 'medical-gas', 'firestopping', 'steel-studs', 'plumbing', 'electrical', 'fire-alarm', 'low-voltage', 'medical-equipment', 'rebar', 'insulation', 'hvac', 'sprinkler', 'pipefitting', 'concrete', 'structural-steel']);
const FIRST_AID = /^(stop|hold|keep|do not|don.t|nobody|no one|machines off|clear|close the (area|line|lobby)|raise|stand there|everybody|leave|block|take the blame|photograph|get (him|them|the)|bring him|barricade|tape it off|tag|pump off|out they|warn|call|send|put the area|then|area|quarantine|issue)\b/i;
export const agreed = (d) => { if (AGREED[d.id]) return AGREED[d.id]; const all = (d.fix || '').split(/(?<=[.!?])\s+/).filter(Boolean); return all.find((t) => t.length > 24 && !FIRST_AID.test(t)) || all[0] || ''; };
export function fixState(d, round = 0) {
  const r = rng(`fix-${d.id}-${round}`), work = d.kind === 'deficiency' || d.kind === 'clash', wrong = ['untouched', 'half', ...(work ? ['next'] : []), ...(work && HIDDEN.has(d.trade) ? ['covered'] : [])]; const bad = round === 0 && r() < .36 ? r.pick(wrong) : null, odd = !bad && r() < .45 ? r.pick(work ? ['photo', 'paper'] : ['paper']) : null; const plan = agreed(d);
  const rows = [
    { k: 'Against your photo', t: bad === 'untouched' ? 'It looks the same as it did in your photo. Somebody has written \u201cdone\u201d on the tag.' : bad === 'half' ? 'There are fresh boot prints and a pencil mark, so somebody was here. What you photographed is still there.' : bad === 'covered' ? 'What you reported is gone. The part that matters lies behind the new work, and you cannot see it any more.' : odd === 'photo' ? r.pick(ODD.photo) : 'The spot in the photo has been worked on. What you reported is gone.' },
    { k: 'Against the agreed fix', t: `${bad === 'half' ? 'They have measured and marked it. The work itself is not done.' : bad === 'untouched' ? 'None of it can be seen.' : bad === 'covered' ? 'The trade says all of it was done.' : 'You go through it point by point and it matches.'} What was agreed: ${plan}` },
    { k: 'Five metres either side', t: bad === 'next' ? 'Only the one with your tag was done. Nobody has looked at the others in the same run, and the crew cannot say if they are the same.' : 'You look at the next few of the same kind. All good.' },
    { k: 'Proof on the tag', t: bad === 'covered' ? 'No photo from before it was closed, and nobody can say who looked.' : bad === 'half' ? 'A name and a date. No photo.' : bad === 'untouched' ? 'A tick and no name.' : odd === 'paper' ? r.pick(ODD.paper) : 'Name, date and a photo of the finished repair.' },
  ];
  const why = { untouched: 'Nothing had changed. A tick in the log is not a repair, and this is why somebody other than the trade does the check.', half: 'Marked out is not repaired. Close it now and the rest becomes your problem at handover.', next: 'One was repaired and the cause may sit in the whole run. Send it back and ask them to check every one of the same kind.', covered: 'Once it is covered, a photo is the only proof. Without one, it gets opened up again. It is cheaper today than after the ceiling is in.' }[bad] || (odd ? 'What caught your eye did not matter. The repair was sound and proven, so the item can be closed.' : 'Fixed, matching, no repeats, and proven. That is all a back-check asks.');
  return { ok: !bad, bad, rows, why };
}
// Is the fault itself gone, so that the world has to show it?
export const visibleFix = (d, f) => { if (!d || !f || d.kind === 'good' || (f.st !== 'ready' && f.st !== 'closed')) return false; const b = fixState(d, f.round || 0).bad; return !b || b === 'next' || b === 'covered'; };
function backSheet(d) {
  if (sheet) return; const { h, icon } = S.ui, f = found()[d.id], crew = crewOf(d.trade), st = fixState(d, f.round || 0), url = photo(d.id); fixes.apply(d.id); const main = h('div', { class: 'in-main' }), near = shown(d) && S.camera.getWorldPosition(_e).distanceTo(d.pos) < 9, now2 = near && (visible(d, _e) || _e.distanceTo(d.pos) < 4) ? takePhoto(d) : null;
  const decide = (close) => {
    const right = close === st.ok, t = now(), F = { ...f, hist: [...(f.hist || []), [t, close ? 'Closed after a back-check' : 'Sent back to the trade']].slice(-8) }; F.back = [...(f.back || []), right ? 1 : 0]; if (close) F.st = 'closed'; else { F.st = 'open'; F.round = (f.round || 0) + 1; F.due = t + 25; }
    S.state.set('found', { ...found(), [d.id]: F }); tags.dirty = true; if (tracked === d.id) track(null); if (right) kpi('quality', 1, close ? 'Repair checked and closed' : 'Bad repair sent back'); else if (close) kpi('quality', -2, 'Closed with the problem still there'); else kpi('team', -1, 'A sound repair was sent back'); if (right) S.score?.xp?.(12, 'Back-check'); 
    S.bus.emit('inspect:back', { id: d.id, closed: close, correct: right }); S.audio.play('stamp'); buzz(right ? [15, 40, 25] : 40); scan();
    main.replaceChildren(h('div', { class: 'in-stamp ' + (right ? 'green' : 'red') }, h('b', null, close ? 'Closed' : 'Sent back'), h('span', null, right ? 'Right call' : 'Wrong call')), h('h3', { class: 'in-title' }, right ? (close ? 'It was really fixed' : 'It was not fixed') : close ? 'It was not fixed' : 'There was nothing wrong with it'), h('p', null, st.why), h('p', { class: 'in-note' }, close ? 'The item is off the open list. The photos stay in the turnover file.' : `${crew.name} has it back and will call when it is ready. The second look counts as much as the first.`), h('div', { class: 'in-foot' }, h('button', { class: 'btn btn-primary', type: 'button', data: { go: 'on' }, onClick: () => sheet?.close(null) }, 'Keep walking')));
  };
  main.append(h('p', { class: 'in-say' }, h('b', null, crew.name), `\u201cNumber ${noOf(f)} is done. Can you close it?\u201d`), h('dl', { class: 'in-find' }, st.rows.map((r) => h('div', null, h('dt', null, r.k), h('dd', null, r.t)))), h('div', { class: 'in-foot two' }, h('button', { class: 'btn btn-danger', type: 'button', data: { back: 'no' }, onClick: () => decide(false) }, icon('back', 18), 'Send it back'), h('button', { class: 'btn btn-primary', type: 'button', data: { back: 'yes' }, onClick: () => decide(true) }, icon('check', 18), 'Close it')));
  sheet = S.ui.modal({ title: d.title, kicker: `Back-check ${noOf(f)}, ${locate(...d.at).text}`, class: 'in-modal', wide: true, actions: [], onClose: () => { sheet = null; }, body: h('div', { class: 'in-report' }, h('div', { class: 'in-side' + (url && now2 ? ' in-pair' : '') }, url && figure(d.id, { url, r: 88 }, `Your photo, ${siteDate(f.t)} ${siteClock(f.t)}`), now2 && h('figure', { class: 'in-photo now' }, h('img', { src: now2.url, alt: 'The same spot now' }), h('figcaption', null, `Now, ${siteClock(now())}`))), main) }); return sheet;
}

const HELP = 'Tap anything that looks wrong, or worth copying';
// The step of the job that asks for finds, if there is one and it is not finished yet
const hunt = () => { const o = S.objective, g = o?.type === 'inspect' ? o.progress : null; return o?.type === 'inspect' && !(g && g.have >= g.need) ? o : null; };
// With the last find reported the camera has done its work. Put it away, so that the next thing to do is on the screen again
let hunting = false; function settle() { if (hunt()) hunting = true; else if (hunting) { hunting = false; lower(); } }

// Show the line at the bottom of the frame once more
function again() { if (!up || !hunt()) return; where(); el.help.style.animation = 'none'; void el.help.offsetWidth; el.help.style.animation = ''; }

// ---- the viewfinder ----------------------------------------------------------------------------------------------------------------------
function build() {
  const { h, icon, press } = S.ui; if (!document.getElementById('css-inspect')) document.head.append(h('style', { id: 'css-inspect', text: CSS }));
  const b = (cls, label, ic, fn) => press(h('button', { type: 'button', class: 'in-b ' + cls, 'aria-label': label }, ic), fn);
  el.where = h('b'); el.count = h('span'); el.flash = h('div', { class: 'in-flash' }); el.focus = h('div', { class: 'in-focus' }); el.say = h('div', { class: 'in-say-at', role: 'status' }); el.zoom = b('in-zoom', 'Zoom', h('span', null, '1x'), () => setZoom(zoom === 1 ? 2 : 1)); el.hint = h('button', { type: 'button', class: 'in-hint hidden' }, icon('target', 20), h('span', null, 'Hint'), h('small', null, 'costs 15 points')); press(el.hint, startHint);
  el.ring = h('div', { class: 'in-ring hidden', html: '<svg viewBox="-60 -60 120 120"><circle r="50"/></svg><b></b>' }); el.shutter = b('in-shutter', 'Take the photo in the middle of the frame', h('i'), () => shoot(0, 0, true));
  el.view = h('div', { class: 'in-view' }, h('div', { class: 'in-frame' }, h('i'), h('i'), h('i'), h('i'), h('s')), el.focus, el.ring, h('div', { class: 'in-top' }, el.where, el.count), el.say, el.help = h('p', { class: 'in-help' }, HELP), el.hint, h('div', { class: 'in-bar' }, b('in-close', 'Put the camera away', icon('x', 26), lower), el.shutter, el.zoom), el.flash);
  el.arrow = h('i', { html: '<svg viewBox="0 0 24 24"><path d="M12 2l8 19-8-5-8 5z"/></svg>' }); el.trackT = h('span'); el.track = h('div', { class: 'in-track hidden' }, el.arrow, el.trackT, press(h('button', { type: 'button', 'aria-label': 'Stop guiding me' }, icon('x', 20)), () => track(null))); el.dot = h('div', { class: 'in-dot hidden' });
  el.layer = h('div', { class: 'layer layer-inspect' }, el.view, el.dot, el.track); S.ui.layers.screen.before(el.layer);
}
let lastFind = null; // the item reported last: while you stand at it, the counter counts where the item is, not where your feet are
function where() {
  const p = S.player.pos, at = locate(p.x, p.y + .5, p.z), role = S.state.get('role'), z = lastFind && lastFind.pos?.distanceTo(p) < 7 ? home(lastFind) : zoneHere(), g = progress(z, role), a = g.total ? g : progress(z), job = hunt(), put = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  put(el.where, at.text); put(el.count, job?.progress ? `${job.progress.have} of ${job.progress.need} for this job` : a.total ? `${g.total && role ? 'Your walk' : 'Found'} ${a.found} of ${a.total}` : ''); put(el.help, job?.text || HELP);
}
const zoneHere = () => { const p = S.player.pos, at = locate(p.x, p.y + .5, p.z), id = S.zones.activeId; return at.key || SHEET[id] || id; };
function raise() { if (up || S.ui.blocking || S.input.mode !== 'walk' || !S.player.enabled) return false; up = true; hunting = false; baseFov = setFov = S.camera.fov; keepSpeed = S.player.speed; S.player.speed = keepSpeed * .62; lastYaw = S.player.yaw; lastPitch = S.player.pitch; setZoom(1); el.view.classList.add('on'); document.body.classList.add('inspecting'); where(); S.audio.play('tick'); S.bus.emit('inspect:up'); return true; }
function lower() { if (!up) return; up = false; el.view.classList.remove('on'); document.body.classList.remove('inspecting'); if (Math.abs(S.camera.fov - setFov) < .01) { S.camera.fov = baseFov; S.camera.updateProjectionMatrix(); } S.player.speed = keepSpeed; ringOff(); S.bus.emit('inspect:down'); }
const toggle = () => (up ? lower() : raise());
function setZoom(z) { zoom = z; el.zoom.firstChild.textContent = z + 'x'; el.zoom.setAttribute('aria-label', `Zoom, now ${z} times`); }
function focus(x, y) { const px = (x + 1) / 2 * S.engine.width, py = (1 - y) / 2 * S.engine.height; el.focus.style.transform = `translate(${px}px,${py}px)`; el.focus.classList.remove('on'); void el.focus.offsetWidth; el.focus.classList.add('on'); }
let sayT = 0; function say(text, x, y, kind = '') { const W = S.engine.width, H = S.engine.height; el.say.textContent = text; el.say.className = 'in-say-at on ' + kind; const w = el.say.offsetWidth; el.say.style.transform = `translate(${clamp((x + 1) / 2 * W - w / 2, 10, W - w - 10).toFixed(0)}px,${clamp((1 - y) / 2 * H + 34, 60, H - 190).toFixed(0)}px)`; clearTimeout(sayT); sayT = setTimeout(() => { el.say.className = 'in-say-at'; }, 1700); }

// ---- hint: warmer and colder --------------------------------------------------------------------------------------------------------------
function startHint() { const p = S.player.pos, z = zoneHere(), role = S.state.get('role'), F = found(); let best = null, bs = 1e9; for (const d of S.inspect.items.values()) { if (F[d.id] || home(d) !== z || !shown(d)) continue; const s = Math.hypot(d.pos.x - p.x, d.pos.y - p.y - 1.6, d.pos.z - p.z) + (role && d.roles?.length && !d.roles.includes(role) ? 12 : 0); if (s < bs) { bs = s; best = d; } } if (!best) { S.ui.toast('You have found everything on this floor.', { kind: 'good' }); return; } hinted.add(best.id); el.ring._id = best.id; quiet = HINT_FOR; ring = ''; el.ring.classList.remove('hidden'); el.hint.classList.add('hidden'); offered.t = 0; S.audio.play('tick'); }
function ringOff() { quiet = 0; el.ring?.classList.add('hidden'); }
function hintFrame(dt) {
  quiet -= dt; const d = S.inspect.items.get(el.ring._id); if (quiet <= 0 || !d || !shown(d)) return ringOff(); S.camera.getWorldPosition(_e); _v.subVectors(d.pos, _e); const dist = _v.length(); _v.normalize(); const ang = _v.dot(S.player.forward);
  const c = clamp((ang + .25) / 1.2, 0, 1) * .6 + clamp(1 - (dist - 2) / 22, 0, 1) * .4, near = dist < REACH && ang > .93, name = near ? 'Hot, look closely' : c > .72 ? 'Warm' : c > .45 ? (dist > REACH ? 'Getting warmer' : 'Look around') : 'Cold';
  el.ring.style.setProperty('--k', (1.35 - c * .75).toFixed(2)); if (name !== ring) { ring = name; el.ring.lastChild.textContent = name; el.ring.dataset.k = near ? 'hot' : c > .72 ? 'warm' : 'cold'; if (near) buzz(20); }
}

// ---- numbered tags hanging at every reported spot, like the tape and tags on a real floor -------------------------------------------------
function createTags() {
  const N = 24, cols = 4, rows = 6, cw = 128, ch = 80, c = document.createElement('canvas'); c.width = cols * cw; c.height = rows * ch; const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 12), uv = new Float32Array(N * 8), idx = []; for (let i = 0; i < N; i++) { const x = i % cols, y = (i / cols) | 0, u0 = x / cols, u1 = (x + 1) / cols, v1 = 1 - y / rows, v0 = 1 - (y + 1) / rows; uv.set([u0, v0, u1, v0, u1, v1, u0, v1], i * 8); const b = i * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, alphaTest: .5, toneMapped: false, side: THREE.DoubleSide })); mesh.frustumCulled = false; mesh.visible = false; mesh.name = 'finding-tags'; S.scene.add(mesh);
  const live = []; let t = 0;
  const paint = () => { g.clearRect(0, 0, c.width, c.height); live.forEach((o, i) => { const x = (i % cols) * cw, y = ((i / cols) | 0) * ch, col = { open: '#d92b1c', ready: '#ffe100', closed: '#1a8a4c' }[o.f.st] || '#d92b1c'; g.fillStyle = '#15181a'; g.fillRect(x + 4, y + 4, cw - 8, ch - 8); g.fillStyle = '#fff'; g.fillRect(x + 8, y + 8, cw - 16, ch - 16); g.fillStyle = col; g.fillRect(x + 8, y + 8, 30, ch - 16); g.fillStyle = o.f.st === 'ready' ? '#15181a' : '#fff'; g.beginPath(); g.arc(x + 23, y + ch / 2, 6, 0, 7); g.fill(); g.fillStyle = '#15181a'; g.font = '700 46px "Barlow Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(noOf(o.f), x + 79, y + ch / 2 + 3); }); tex.needsUpdate = true; };
  const api = {
    mesh, dirty: true,
    // where to hang it: on the surface you photographed, a hand's width towards you
    spot(d) { S.camera.getWorldPosition(_e); _v.subVectors(d.pos, _e); const dist = _v.length() || 1; _v.divideScalar(dist); const h = S.physics.ray(_e, _v, dist, { groups: S.physics.GROUPS.solidRay }); const k = Math.max(.35, Math.min(dist - .12, h && h.dist > dist - d.r - .4 ? h.dist - .07 : dist - d.r * .5)); _w.copy(_e).addScaledVector(_v, k); if (d.r > .35) _w.y -= Math.min(.35, d.r * .45); return [+_w.x.toFixed(2), +_w.y.toFixed(2), +_w.z.toFixed(2)]; },
    update(dt) {
      t -= dt; if (t < 0 || api.dirty) { t = .6; api.dirty = false; const p = S.player.pos, F = found(); let sig = ''; const next = []; for (const id in F) { const f = F[id], d = S.inspect.items.get(id); if (!d || !f.tag || !shown(d)) continue; const s = Math.hypot(f.tag[0] - p.x, f.tag[1] - p.y, f.tag[2] - p.z); if (s < 28) next.push({ id, f, s }); } next.sort((a, b) => a.s - b.s); next.length = Math.min(N, next.length); next.sort((a, b) => a.f.n - b.f.n); for (const o of next) sig += o.f.n + o.f.st; if (sig !== api.sig) { api.sig = sig; live.length = 0; live.push(...next); paint(); geo.setDrawRange(0, live.length * 6); } mesh.visible = live.length > 0; }
      if (!live.length) return; _r.set(1, 0, 0).applyQuaternion(S.camera.quaternion); _u.set(0, 1, 0).applyQuaternion(S.camera.quaternion); S.camera.getWorldPosition(_e);
      for (let i = 0; i < live.length; i++) { const a = live[i].f.tag, k = clamp(Math.hypot(a[0] - _e.x, a[1] - _e.y, a[2] - _e.z) / 5, .62, 2.2), w = .13 * k, hh = .081 * k; for (let j = 0; j < 4; j++) { const sx = j === 1 || j === 2 ? w : -w, sy = j > 1 ? hh : -hh, o = (i * 4 + j) * 3; pos[o] = a[0] + _r.x * sx + _u.x * sy; pos[o + 1] = a[1] + _r.y * sx + _u.y * sy; pos[o + 2] = a[2] + _r.z * sx + _u.z * sy; } } geo.attributes.position.needsUpdate = true;
    },
  };
  return api;
}

// ---- repairs in progress, back-check prompts and the guide arrow --------------------------------------------------------------------------
function scan() { const F = found(), t = now(); let turned = null, n = 0; for (const id in F) { const f = F[id]; if (f.st === 'open' && f.due != null && t >= f.due) { F[id] = { ...f, st: 'ready', hist: [...(f.hist || []), [t, 'Trade says it is ready to check']].slice(-8) }; n++; turned = id; } } if (n) { S.state.set('found', { ...F }); tags.dirty = true; const d = item(turned); if (S.elapsed - lastToast > 25 && d && S.ui.openApp !== 'quality') { lastToast = S.elapsed; const c = crewOf(d.trade); S.ui.toast(n > 1 ? `${n} repairs are ready for you to check.` : `Number ${F[turned].n} is ready for you to check. ${locate(...d.at).text}.`, { title: n > 1 ? 'Ready for review' : c.name, icon: 'check' }); } S.bus.emit('inspect:ready', { id: turned, n }); }
  ready.length = 0; const p = S.player.pos; for (const id in F) if (F[id].st === 'ready' && F[id].tag) { const a = F[id].tag; if (Math.hypot(a[0] - p.x, a[1] - p.y - 1.4, a[2] - p.z) < 5) ready.push(id); } }
let nearest = null; const nearV = new THREE.Vector3(); function nearReady() { nearest = null; let b = 4.2; const e = S.player.pos; for (const id of ready) { const a = found()[id]?.tag; if (!a) continue; const s = Math.hypot(a[0] - e.x, a[1] - e.y - 1.6, a[2] - e.z); if (s < b) { b = s; nearest = id; nearV.set(...a); } } return nearest ? nearV : null; }
function track(id) { tracked = id && found()[id]?.tag ? id : null; el.track.classList.toggle('hidden', !tracked); el.dot.classList.add('hidden'); trackT = 0; if (tracked) S.bus.emit('inspect:track', { id }); return !!tracked; }
let trackT = 0; function trackFrame(dt) {
  const f = found()[tracked]; if (!f) return track(null); const a = f.tag; _v.set(a[0], a[1], a[2]); const cam = S.camera; cam.getWorldPosition(_e); const dist = _e.distanceTo(_v), p = S.player.pos, up2 = locate(...a), here = locate(p.x, p.y + .5, p.z), other = up2.code !== here.code; const yaw = Math.atan2(-(a[0] - p.x), -(a[2] - p.z)) - S.player.yaw; el.arrow.style.transform = `rotate(${(-yaw * 180 / Math.PI).toFixed(0)}deg)`;
  trackT -= dt; if (trackT <= 0) { trackT = .4; el.trackT.textContent = other && up2.code !== 'site' ? `Number ${f.n}: go to ${up2.level}` : `Number ${f.n}: ${dist < 3.5 ? 'right here' : Math.round(dist) + ' m'}`; }
  _v.project(cam); const on = !other && dist < 40 && _v.z < 1 && Math.abs(_v.x) < 1 && Math.abs(_v.y) < 1; el.dot.classList.toggle('hidden', !on); if (on) el.dot.style.transform = `translate(${((_v.x + 1) / 2 * S.engine.width).toFixed(1)}px,${((1 - _v.y) / 2 * S.engine.height).toFixed(1)}px)`;
}
function openItem(id) { const d = item(id), f = found()[id]; if (!d) return null; if (!f) return S.inspect.items.has(id) ? reportSheet(d, takePhoto(d)) : null; if (f.st === 'ready') return backSheet(d); if (S.ui.apps.get('quality')) return S.ui.apps.open('quality', { item: id }); return null; }
const isNear = (id) => { const a = found()[id]?.tag, p = S.player.pos; return !!a && Math.hypot(a[0] - p.x, a[1] - p.y - 1.4, a[2] - p.z) < 7; };

export default {
  id: 'inspect',
  init(sim) {
    S = sim; shotCam = new THREE.PerspectiveCamera(40, 4 / 3, .06, 400); build(); tags = createTags(); fixes = createRepairs(sim, (id) => visibleFix(S.inspect.items.get(id), found()[id]));
    const api = { raise, lower, toggle, get up() { return up; }, shoot, find: (x, y) => find(x, y)?.id || null, open: openItem, report: (id) => { const d = S.inspect.items.get(id); return d ? reportSheet(d, takePhoto(d)) : null; }, backcheck: (id) => { const d = item(id); return d && found()[id] ? backSheet(d) : null; }, progress, photo, track, isNear, item, home, repairs: () => fixes, seen: (id, from) => { const d = S.inspect.items.get(id); return !!d && visible(d, from); }, status: (id) => found()[id]?.st || null, hint: startHint, areas, pen: (id) => pen(id), here: () => zoneHere(),
      log: () => { const F = found(); return Object.keys(F).map((id) => ({ id, d: item(id), f: F[id], no: noOf(F[id]) })).filter((o) => o.d).map((o) => ({ ...o, at: locate(...o.d.at), crew: crewOf(o.d.trade) })).sort((a, b) => b.no - a.no); } };
    sim.inspect.impl = api; for (const k of ['raise', 'lower', 'toggle', 'shoot', 'report', 'backcheck', 'progress', 'photo', 'track', 'isNear', 'log', 'status', 'home', 'areas', 'here', 'pen']) sim.inspect[k] = api[k]; sim.inspect.lookup = item; sim.inspect.open = openItem;
    sim.bus.on('input:inspect', () => { if (!sim.ui.blocking) toggle(); }); sim.bus.on('input:back', () => { if (up && !blockedLast && !sim.ui.blocking) lower(); }); sim.bus.on('app:open', lower); sim.bus.on('machine:enter', lower); sim.bus.on('input:mode', ({ mode }) => { if (mode !== 'walk') lower(); });
    sim.input.onTap((p) => { if (!up || sim.ui.blocking) return false; shoot(p.x, p.y); return true; }); sim.bus.on('zone:enter', () => { offered.t = 0; if (up) where(); }); sim.bus.on('boot:ready', readCatalog);
    sim.interact.add({ id: 'insp-back', at: nearReady, r: 4.2, fov: .8, priority: -.4, label: 'Check the repair', icon: 'check', when: () => !!nearest && !up, use: () => backSheet(item(nearest)) });
  },
  update(dt) {
    if (pending && !S.ui.blocking) { const d = pending; pending = null; const f = found()[d.id]; if (f) { if (f.st === 'ready') backSheet(d); else { S.camera.getWorldPosition(_e); say(f.st === 'closed' ? `Number ${f.n}, closed` : `Number ${f.n} is already on the log`, 0, .1, 'known'); } } else { const ph = takePhoto(d); if (!S.state.get('settings.reducedMotion')) { el.flash.classList.remove('on'); void el.flash.offsetWidth; el.flash.classList.add('on'); } reportSheet(d, ph); } }
    const blocked = S.ui.blocking; blockedLast = blocked; tags.update(dt); if (blocked) return;
    slow -= dt; if (slow < 0) { slow = .5; scan(); fixes.sync(); }
    if (tracked) trackFrame(dt);
    if (up) settle(); if (!up) return;
    // Zoom. If something else set the lens (a rotated phone), take that as the new starting point.
    const cam = S.camera; if (Math.abs(cam.fov - setFov) > .01) baseFov = cam.fov; const goal = baseFov * (zoom === 1 ? .82 : .4); setFov = Math.abs(goal - setFov) < .05 ? goal : setFov + (goal - setFov) * Math.min(1, dt * 11); if (cam.fov !== setFov) { cam.fov = setFov; cam.updateProjectionMatrix(); }
    // A long lens turns more slowly, so aiming stays easy
    const k = .35 + .65 * setFov / baseFov, p = S.player; if (p.yaw !== lastYaw || p.pitch !== lastPitch) { const dy = p.yaw - lastYaw; if (Math.abs(dy) < 1) p.yaw = lastYaw + dy * k; p.pitch = lastPitch + (p.pitch - lastPitch) * k; lastYaw = p.yaw; lastPitch = p.pitch; if (p.enabled) { cam.rotation.x = p.pitch; cam.rotation.y = p.yaw; cam.updateMatrixWorld(); } }
    offered.t += dt; offered.w = (offered.w || 0) - dt; if (offered.w < 0) { offered.w = 1; where(); const g = progress(zoneHere()); el.hint.classList.toggle('hidden', !(offered.t > HINT_AFTER && quiet <= 0 && g.found < g.total)); } if (quiet > 0) hintFrame(dt);
  },
};
