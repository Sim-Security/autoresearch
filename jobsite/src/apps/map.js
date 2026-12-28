// Site map: where you are, where things are, what stage each floor is at, how to walk somewhere, and fast travel.
// While somebody is being guided 'map:waypoint' { at, label, id, goal, step } says what to walk to next: `at` is the next corner, door or stair, `goal` the end,
// `step` the instruction in words. It comes again each time that changes, and { at:null } when it is over. API: sim.map.
import { LEVELS, PLAN, SITE, GRID, GRADE, TRADES, inRect } from '../config.js';
import { Pen, drawPen, SheetView, INK, WHITE, RED, BLUE, GREEN, HL, FACE } from './drawings_pen.js';
import { floor, drawWalls, drawDoor, drawShell } from './drawings_plan.js';
import { PLACES, placeById, viewAt, gridName, isInside, onBridge, route, safeSpot, arrive, aimOf, BRIDGE } from './map_places.js';
import { offered, xyz, belong, settle } from './map_stand.js';
import { stairAt, straightTo } from './map_ways.js';
export { PLACES, safeSpot };

const LV = ['l6', 'l5', 'l4', 'l3', 'l2', 'l1', 'b1'], ORDER = ['site', ...LV];
// content units: the site at 4 per metre, floors at 10 per metre, so line weights match the drawing set
const VIEWS = { site: { x: -62, z: -36, w: 172, h: 122, k: 4, name: 'Site', stage: 'Tower, steel wing, excavation and yard' } };
for (const id of LV) VIEWS[id] = { x: -4, z: -4, w: 62, h: 44, k: 10, name: LEVELS[id].name, stage: LEVELS[id].stage };
Object.assign(VIEWS.l2, { z: -37, h: 77, main: [0, 330, 620, 440] }); // the link bridge and the hospital corridor are on this floor too. `main` is what you see first
const AREAS = [ // outdoor areas on the stages list
  { id: 'wing', name: 'Steel wing', stage: 'Frame going up, west to east', place: 'steel-wing', rect: SITE.steelWing },
  { id: 'pit', name: 'Excavation', stage: 'Digging and shoring for the future parkade', place: 'excavation', rect: SITE.pit },
  { id: 'yard', name: 'Yard and gates', stage: 'Deliveries by booked slot', place: 'laydown', rect: [-10, 40.5, 66, 72] },
];
const LABELS = { site: [['Patient care tower', 27, 12], ['Existing hospital, occupied', 6, -31], ['Steel wing', 85.5, -3], ['Excavation', -32, -4], ['Laydown yard', 28, 63], ['Trailers', 88, 66], ['Riverside Drive', 22, 80], ['Link bridge, Level 2', 27, -14]] };
const BRIDGE_LABELS = [['Link bridge', 27, -11], ['Clean room', 27, -28.8], ['Hospital', 27.5, -34.9]], LEVEL_LABELS = [['Elevators', 27, 18], ['Stair A', 10.8, 19.6], ['Stair B', 43.2, 19.6], ['Shaft', 36.2, 16], ['Hoist', 17, 38.4]];

const CSS = `
.app-map [hidden]{display:none!important}
.app-map{position:relative;overflow:hidden!important;padding-bottom:0!important;display:flex;flex-direction:column;background:#dfe3e0}
.app-map .mp-stage{position:relative;flex:1;min-height:0;overflow:hidden;touch-action:none;background:#dfe3e0}
.app-map .mp-lifts{position:absolute;left:8px;top:8px;width:52px;display:flex;flex-direction:column;background:var(--paper);border:1.5px solid var(--ink);max-height:calc(100% - 16px)}
.app-map .mp-lifts button{position:relative;flex:1 1 44px;min-height:38px;font:700 20px/1 var(--head);border-bottom:1px solid var(--line);padding:0}
.app-map .mp-lifts button:last-child{border-bottom:0}.app-map .mp-lifts button:first-child{font-size:17px}
.app-map .mp-lifts button[aria-pressed=true]{background:var(--hl)}
.app-map .mp-lifts i{position:absolute;right:4px;top:4px;width:10px;height:10px;border-radius:50%;background:var(--blue);border:1.5px solid #fff}
.app-map .mp-lifts u{position:absolute;right:4px;bottom:4px;width:9px;height:9px;background:var(--red);border:1.5px solid #fff}
.app-map .mp-zoom{position:absolute;right:8px;top:8px;display:grid;background:var(--paper);border:1.5px solid var(--ink)}
.app-map .mp-zoom button{width:44px;height:44px;display:grid;place-items:center}.app-map .mp-zoom button+button{border-top:1px solid var(--line)}
.app-map .mp-panel{background:var(--paper);border-top:2px solid var(--ink);flex:none;height:46%;display:flex;flex-direction:column}
.app-map .mp-head{flex:none;padding:10px 14px 8px;display:flex;gap:8px;align-items:flex-start}.app-map .mp-head>div{flex:1}
.app-map .mp-head b{display:block;font:700 24px/1.05 var(--head)}.app-map .mp-head span{display:block;font-size:15px;line-height:1.35;color:var(--ink-2)}
.app-map .mp-head .icon-btn{margin:-4px -8px -4px 0}
.app-map .mp-tabs{flex:none;display:flex;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.app-map .mp-tabs button{flex:1;min-height:44px;font-weight:600;border-bottom:4px solid transparent;border-top:4px solid transparent;color:var(--ink-2)}
.app-map .mp-tabs button[aria-selected=true]{color:var(--ink);border-bottom-color:var(--ink)}
.app-map .mp-body{flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;padding-bottom:var(--sb)}
.app-map .mp-row{width:100%;display:flex;gap:10px;align-items:center;text-align:left;min-height:52px;padding:7px 14px;border-bottom:1px solid var(--line)}
.app-map .mp-row>span{flex:1}.app-map .mp-row b{display:block;font-weight:600;line-height:1.25}.app-map .mp-row small{display:block;font-size:14px;line-height:1.3;color:var(--ink-2)}
.app-map .mp-row em{font-style:normal;font-size:15px;font-weight:600;white-space:nowrap;color:var(--ink-2)}
.app-map .mp-row.now{background:var(--hl)}.app-map .mp-row.now small,.app-map .mp-row.now em{color:var(--ink)}
.app-map .mp-row strong{font:700 24px/1 var(--head);width:34px;flex:none}
.app-map .mp-key{flex:none;width:16px;height:16px;border-radius:50%;background:var(--ink)}.app-map .mp-key.goal{background:var(--red);border-radius:0}.app-map .mp-key.machine{background:var(--orange);border-radius:0}.app-map .mp-key.crew{width:12px;height:12px;margin:0 2px;background:#5b6266}.app-map .mp-key.walk{background:var(--hl);border:3px solid var(--ink)}
.app-map .mp-sub{padding:12px 14px 4px;font:700 18px/1.1 var(--head)}
.app-map .mp-info{padding:0 14px 14px;display:grid;gap:10px;align-content:start}.app-map .mp-info p{margin:0}
.app-map .mp-go{display:flex;gap:8px;flex-wrap:wrap}.app-map .mp-go .btn{flex:1 1 150px;min-height:48px}
.app-map .mp-steps{margin:0;padding:10px 0 0;list-style:none;border-top:1px solid var(--line);display:grid;gap:4px;counter-reset:s}
.app-map .mp-steps li{counter-increment:s;padding-left:24px;position:relative;line-height:1.35}.app-map .mp-steps li::before{content:counter(s);position:absolute;left:0;font-weight:700}
.app-map .mp-steps li.sum{padding-left:0;font-weight:600;counter-increment:none}.app-map .mp-steps li.sum::before{content:none}
.app-map .mp-none{padding:14px;margin:0;color:var(--ink-2)}
@media (orientation:landscape) and (max-height:560px){.app-map .mp-lifts{overflow-y:auto;touch-action:pan-y;overscroll-behavior:contain;scrollbar-width:none}.app-map .mp-lifts button{flex:none;height:44px;touch-action:pan-y}.app-map{flex-direction:row}.app-map .mp-panel{height:auto;width:min(340px,42%);border-top:0;border-left:2px solid var(--ink)}.app-map .mp-lifts{top:4px;max-height:calc(100% - 8px)}}
@media (min-width:1000px) and (min-height:561px){.app-map{flex-direction:row}.app-map .mp-panel{height:auto;width:400px;border-top:0;border-left:2px solid var(--ink)}}`;

// ---- drawing the plans ----------------------------------------------------
function draftSite(p) {
  const R = (r, w, o) => p.rect(r[0], r[1], r[2] - r[0], r[3] - r[1], w, o), v = VIEWS.site;
  R([v.x, v.z, v.x + v.w, v.z + v.h], 0, { fill: '#e6e9e4' }); R([v.x, SITE.street[1], v.x + v.w, SITE.street[3]], 0, { fill: '#c9cecf' }); p.line(v.x, 81, v.x + v.w, 81, .6, { d: [10, 7], c: WHITE });
  const eh = SITE.existingHospital; R([eh[0], v.z, eh[2], eh[3]], .6, { fill: '#ccd2d4', c: '#7b8288' }).hatch(eh[0], v.z, eh[2] - eh[0], eh[3] - v.z, 3, .18, { c: '#b4bcbf' });
  R(SITE.bounds, .9, { d: [5, 2], c: '#6f767b' }); for (const r of [SITE.roadIn, SITE.apron, SITE.roadOut]) R(r, 0, { fill: '#d3cbb9' }); p.poly([[-6.5, 69], [-6.5, 43], [63, 43], [63, 69]], .7, { c: '#8d8168', d: [6, 4] });
  for (const [x, z, a] of [[-6.5, 56, 0], [28, 43, Math.PI / 2], [63, 58, Math.PI]]) p.in(x, z, 1, (m) => { const c = Math.cos(a), s = Math.sin(a), q = (u, w) => [u * c - w * s, u * s + w * c]; m.poly([q(0, -1.9), q(1.3, .9), q(-1.3, .9)], 0, { fill: '#8d8168' }); });
  R(SITE.laydown, 0, { fill: '#dbd9cf' }); for (const [a, b] of [[0, 18], [18, 38], [38, 57]]) p.rect(a + .5, SITE.laydown[1] + .5, b - a - 1, 21, .4, { d: [4, 2], c: '#8b8f8c' });
  R(SITE.pit, .8, { fill: '#c9b592', c: '#6c5a3c' }); const q = SITE.pit; p.rect(q[0] + 3, q[1] + 3, q[2] - q[0] - 6, q[3] - q[1] - 6, .3, { fill: '#b9a37c', c: '#8a7753' }); R(SITE.pitRamp, .5, { fill: '#c9b592', c: '#6c5a3c' }); for (let z = 24; z < 40; z += 2) p.line(SITE.pitRamp[0], z, SITE.pitRamp[2], z, .2, { c: '#8a7753' });
  R(SITE.trailers, .3, { d: [4, 2], c: '#8b8f8c' }); R(SITE.gcTrailer.rect, .6, { fill: WHITE }); p.rect(70, 60, 9, 4, .5, { fill: WHITE }).rect(80.5, 60, 9, 4, .5, { fill: WHITE });
  const s = SITE.steelWing; R(s, .5, { fill: '#e9e2dc', c: '#8a3b22' }); for (let i = 0; i <= 3; i++) p.line(s[0] + i * 9, s[1], s[0] + i * 9, s[3], .9, { c: '#8a3b22' }).line(s[0], s[1] + i * 9, s[2], s[1] + i * 9, .9, { c: '#8a3b22' });
  const lb = SITE.linkBridge; p.rect(lb.x[0], lb.z[0], 6, lb.z[1] - lb.z[0], .5, { fill: '#dfe4e5' }); const t = SITE.towerCrane; p.circle(t.x, t.z, t.jib, .4, { d: [6, 4], c: '#6f8fd6' });
  R(PLAN.building, 1.4, { fill: WHITE }); for (const x of GRID.x) for (const z of GRID.z) p.rect(x - .35, z - .35, .7, .7, 0, { fill: '#9aa2a6' }); R(PLAN.elevatorCore, .3, { fill: '#c6cccf' }); R(PLAN.stairA, .3, { fill: '#dfe3e4' }); R(PLAN.stairB, .3, { fill: '#dfe3e4' });
  R(SITE.hoist, .6, { fill: HL }); p.rect(t.x - 1.2, t.z - 1.2, 2.4, 2.4, .7, { fill: WHITE }).line(t.x - 1.2, t.z - 1.2, t.x + 1.2, t.z + 1.2, .4).line(t.x + 1.2, t.z - 1.2, t.x - 1.2, t.z + 1.2, .4);
  p.poly([[69, 72], [69, 39], [19.5, 39]], .9, { d: [3, 2], c: GREEN }); for (const [x, w] of [[-6.5, 7], [63, 6], [69, 2.2]]) p.line(x - w / 2, 72, x + w / 2, 72, 1.8, { c: HL });
}
function builtWalls(sim, id, y = LEVELS[id].y, rect = PLAN.building) { // cut the real building at 1.3 m above the floor: every solid box that crosses the cut
  const z = sim.zones.get(id); if (!z?.built) return null; const out = [], T = sim.physics.RAPIER.ShapeType, meta = sim.physics.meta, q = new sim.THREE.Quaternion(), e = new sim.THREE.Euler();
  sim.physics.world.forEachCollider((c) => {
    if (c.isSensor() || c.shape.type !== T.Cuboid || meta.get(c.handle)?.zone !== id) return; const body = c.parent(); if (body && !body.isFixed()) return; const p = c.translation(), h = c.shape.halfExtents; if (p.y + h.y < y + .5 || p.y - h.y > y + 1.3) return;
    if (!inRect(rect, p.x, p.z, .6)) return; const r = c.rotation(); e.setFromQuaternion(q.set(r.x, r.y, r.z, r.w), 'YXZ'); if (Math.abs(e.x) > .15 || Math.abs(e.z) > .15 || h.x * h.z > 60) return; const thin = Math.min(h.x, h.z), long = Math.max(h.x, h.z);
    out.push({ x: p.x, z: p.z, hx: h.x, hz: h.z, ry: e.y, wall: thin < .22 && long > .3 && p.y + h.y > y + 2 && p.y - h.y < y + 1.1 });
  });
  return out;
}
const walls = (p, list) => { for (const pass of [0, 1]) for (const b of list) { if (!!b.wall !== !!pass) continue; const c = Math.cos(b.ry), s = Math.sin(b.ry), q = (u, v) => [b.x + u * c + v * s, b.z - u * s + v * c]; p.poly([q(-b.hx, -b.hz), q(b.hx, -b.hz), q(b.hx, b.hz), q(-b.hx, b.hz)], b.wall ? 0 : .18, { close: true, fill: b.wall ? '#4b5157' : '#e3e7e6', c: '#a9b1b4' }); } };
function draftLevel(p, sim, id) {
  const R = (r, w, o) => p.rect(r[0], r[1], r[2] - r[0], r[3] - r[1], w, o); R([-4, id === 'l2' ? -37 : -4, 58, 40], 0, { fill: '#dfe3e0' }); R(PLAN.building, 0, { fill: WHITE });
  if (id === 'l2') { R([24, -27.3, 30, -.5], 0, { fill: '#edf0ec' }); R([24.2, -30.45, 30.2, -27.3], 0, { fill: '#e4ece6' }); R([BRIDGE[0], -33.45, BRIDGE[2], -30.45], 0, { fill: '#e8eef2' }); }
  for (const c of [PLAN.corridorN, PLAN.corridorS, PLAN.corridorW, PLAN.corridorE]) R(c, 0, { fill: '#edf0ec' }); R(PLAN.elevatorLobby, 0, { fill: '#edf0ec' });
  if (id === 'l6') p.rect(33.6, -.5, 20.9, 37, 0, { fill: '#efe3cb' }).hatch(33.6, -.5, 20.9, 37, 1.6, .2, { c: '#cdb88c' }).line(33.6, -.5, 33.6, 36.5, .7, { d: [6, 3], c: RED });
  for (const x of GRID.x) p.line(x, -2.2, x, 37, .15, { d: [6, 1.5, 1, 1.5], c: '#b4bcbf' }); for (const z of GRID.z) p.line(-2.2, z, 55, z, .15, { d: [6, 1.5, 1, 1.5], c: '#b4bcbf' });
  const real = builtWalls(sim, id); if (id === 'l2') { const more = builtWalls(sim, 'icra', LEVELS.l2.y, BRIDGE); if (more) walls(p, more); else R([24, -27.3, 30, -.5], .6, { c: '#4b5157' }); R([24.2, -30.45, 30.2, -27.3], .6, { c: '#4b5157' }); p.line(22.6, -30.45, 32.4, -30.45, .8).line(22.6, -33.45, 32.4, -33.45, .8); }
  if (real && real.length > 6) walls(p, real);
  else if (id === 'l3' || id === 'l4') { const f = floor(id === 'l3' ? 3 : 4, id === 'l3' ? 2 : 4); drawWalls(p, f.walls); for (const d of f.doors) drawDoor(p, d); }
  R(SITE.hoist, .5, { fill: HL }); drawShell(p);
}

// ---- the app --------------------------------------------------------------
const objective = (sim) => { const o = sim.objective, at = xyz(o?.at || o?.pos); return at ? { kind: 'goal', name: o.text || o.label || o.title || 'Current objective', at } : null; };
const under = (x, y, z) => (viewAt(x, y, z) !== 'site' ? LEVELS[viewAt(x, y, z)].y : inRect(SITE.pit, x, z) && y < -2 ? SITE.pitDepth : GRADE); // the floor below a seat
// Every machine with a seat, `at` on the floor. The hoist car has no floor of its own between two landings: then it is the gate at the bottom.
export const machinesOf = (sim) => [...sim.machines.map.values()].map((m) => { let p = null; try { p = xyz(m.seat?.(sim)); } catch { /* not built yet */ } const at = p ? [p[0], under(...p), p[2]] : m.id === 'material-hoist' ? [...placeById.get('hoist-l1').at] : null; return at && { kind: 'machine', id: m.id, name: m.name, at, text: m.blurb, away: !p }; }).filter(Boolean);
const crewOf = (sim) => sim.npc.list.filter((n) => n.name && n.pos && !n.hidden).map((n) => ({ kind: 'crew', id: n.id || n.key || n.name, name: n.name, trade: TRADES[n.trade] || n.role || 'Crew', at: xyz(n.pos) }));

function mountMap(el, { sim, params }) {
  const { h, icon } = sim.ui; if (!document.getElementById('css-map')) document.head.append(h('style', { id: 'css-map', text: CSS }));
  const me = () => xyz(sim.player.pos), pens = new Map(); let view = null, sel = null, tab = 'places', hits = [], alive = true;
  const stage = h('div', { class: 'mp-stage' }), panel = h('div', { class: 'mp-panel' }); el.append(stage, panel);
  const U = (x, z) => { const v = VIEWS[view]; return [(x - v.x) * v.k, (z - v.z) * v.k]; }, W = (ux, uy) => { const v = VIEWS[view]; return [ux / v.k + v.x, uy / v.k + v.z]; };
  const pen = (id) => { const key = id + (sim.zones.get(id)?.built ? '+' : '') + (id === 'l2' && sim.zones.get('icra')?.built ? '+' : ''); if (!pens.has(key)) { const v = VIEWS[id], p = new Pen(); p.in(-v.x * v.k, -v.z * v.k, v.k, (m) => (id === 'site' ? draftSite(m) : draftLevel(m, sim, id))); pens.set(key, p); } return pens.get(key); };
  const lifts = h('div', { class: 'mp-lifts', role: 'group', 'aria-label': 'Level' }, ORDER.map((id) => h('button', { type: 'button', data: { v: id }, 'aria-label': VIEWS[id].name, onClick: () => { sim.audio.play('ui-tap'); choose(null); setView(id); } }, id === 'site' ? 'Site' : id === 'b1' ? 'B1' : id[1])));
  const zoom = h('div', { class: 'mp-zoom' }, h('button', { type: 'button', 'aria-label': 'Zoom in', onClick: () => map.zoomBy(1.5) }, icon('plus')), h('button', { type: 'button', 'aria-label': 'Zoom out', onClick: () => map.zoomBy(1 / 1.5) }, icon('minus')), h('button', { type: 'button', 'aria-label': 'Show where I am', onClick: () => { choose(null); setView(viewAt(...me()), true); } }, icon('target')));
  view = VIEWS[params.view] ? params.view : params.place && placeById.has(params.place) ? placeById.get(params.place).view : viewAt(...me());
  const dims = () => ({ w: VIEWS[view].w * VIEWS[view].k, h: VIEWS[view].h * VIEWS[view].k });

  const here = (t) => viewAt(...t.at) === view;
  const targets = () => { const o = objective(sim), w = sim.map.waypoint; return [...(w ? [{ kind: 'walk', name: w.label, at: w.at, id: w.id }] : []), ...(o ? [o] : []), ...PLACES.map((p) => ({ kind: 'place', ...p })), ...machinesOf(sim), ...crewOf(sim)]; };
  const same = (a, b) => a && b && a.kind === b.kind && a.name === b.name;
  const map = new SheetView(stage, { ...dims(), max: 9, draw: (c, v, w, hh, dpr) => drawPen(c, pen(view), v, w, hh, dpr), over, tap }); stage.append(lifts, zoom); map.inset = { l: 60, r: 0, t: 0, b: 0 };

  function over(c, v, w, hh) { // markers and lettering stay one size on screen, whatever the zoom
    const P = (x, z) => { const [a, b] = U(x, z); return [a * v.s + v.x, b * v.s + v.y]; }, boxes = [[0, 0, 62, 8 + lifts.offsetHeight], [w - 58, 0, w, 200]]; hits = []; c.lineJoin = c.lineCap = 'round'; c.textBaseline = 'middle';
    const free = (b) => b[0] > 2 && b[2] < w - 2 && b[1] > 2 && b[3] < hh - 2 && !boxes.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
    const dots = [], named = new Set(); const label = (t, x, y, r, o = {}) => { if (o.centre && named.has(t)) return; // the place of that name has its label already
      c.font = `${o.w || 600} ${o.px || 14}px ${o.face || 'Barlow, system-ui, sans-serif'}`; const tw = c.measureText(t).width + 8, th = 19; const crowd = ([a, b]) => dots.filter((d) => d[0] > a - 4 && d[0] < a + tw + 4 && d[1] > b - 4 && d[1] < b + th + 4).length; const spots = o.centre ? [[0, 0], [0, -20], [0, 20], [-tw * .7, 0], [tw * .7, 0], [tw * .7, 20], [-tw * .7, 20], [0, -38], [0, 38]].map(([a, b]) => [x - tw / 2 + a, y - th / 2 + b]).sort((p, q) => crowd(p) - crowd(q)) : [[x + r + 3, y - th / 2], [x - r - 3 - tw, y - th / 2], [x - tw / 2, y - r - 4 - th], [x - tw / 2, y + r + 4]]; const s = spots.find(([a, b]) => free([a, b, a + tw, b + th])) || (o.must && spots[0]); if (!s) return; named.add(t); boxes.push([s[0], s[1], s[0] + tw, s[1] + th]); if (o.bg !== null) { c.fillStyle = o.bg || '#ffffffe8'; c.fillRect(s[0], s[1], tw, th); } c.textAlign = 'left'; if (o.bg === null) { c.lineWidth = 4; c.strokeStyle = '#ffffffd0'; c.strokeText(t, s[0] + 4, s[1] + th / 2 + 1); } c.fillStyle = o.c || INK; c.fillText(t, s[0] + 4, s[1] + th / 2 + 1); };
    // the way there
    const wp = sim.map.waypoint, at = me(), mine = viewAt(...at);
    if (wp) { const pts = route(at, wp.at, { sim, prefer: wp.stair }).points.filter((q) => q[0] === view); if (pts.length > 1) { c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(...P(q[1], q[2])) : c.moveTo(...P(q[1], q[2])))); c.lineWidth = 7; c.strokeStyle = WHITE; c.stroke(); c.lineWidth = 4; c.strokeStyle = BLUE; c.setLineDash([2, 9]); c.stroke(); c.setLineDash([]); } }
    const all = targets().filter(here).map((t) => { const [x, y] = P(t.at[0], t.at[2]); return { t, x, y, on: same(t, sel) }; }); const rank = { crew: 0, machine: 1, place: 2, goal: 3, walk: 4 }; all.sort((a, b) => a.on - b.on || rank[a.t.kind] - rank[b.t.kind]); const [youX, youY] = mine === view ? P(at[0], at[2]) : [-999, -999];
    for (const m of all) {
      const { t, x, y, on } = m; hits.push(m); c.lineWidth = 2; c.strokeStyle = WHITE;
      if (t.kind === 'crew') { m.r = 6; if (!on) dots.push([x, y]); c.globalAlpha = !on && Math.hypot(x - youX, y - youY) < 16 ? .25 : 1; c.beginPath(); c.arc(x, y, on ? 9 : 5, 0, 7); c.fillStyle = on ? HL : '#5b6266'; c.strokeStyle = on ? INK : WHITE; c.fill(); c.stroke(); c.globalAlpha = 1; }
      if (t.kind === 'machine') { m.r = 9; c.beginPath(); c.rect(x - 8, y - 8, 16, 16); c.fillStyle = on ? HL : '#e8590c'; c.strokeStyle = on ? INK : WHITE; c.fill(); c.stroke(); }
      if (t.kind === 'place') { m.r = on ? 12 : 8; c.beginPath(); c.arc(x, y, m.r, 0, 7); c.fillStyle = on ? HL : INK; c.strokeStyle = on ? INK : WHITE; c.lineWidth = on ? 3 : 2; c.fill(); c.stroke(); if (on) { c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fillStyle = INK; c.fill(); } }
      if (t.kind === 'goal') { m.r = 12; c.beginPath(); c.moveTo(x, y + 2); c.lineTo(x, y - 24); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.moveTo(x, y - 25); c.lineTo(x + 18, y - 19); c.lineTo(x, y - 12); c.closePath(); c.fillStyle = RED; c.fill(); c.lineWidth = 1.5; c.stroke(); c.beginPath(); c.arc(x, y, 4, 0, 7); c.fillStyle = INK; c.fill(); }
      if (t.kind === 'walk') { m.r = 14; c.beginPath(); c.arc(x, y, 13, 0, 7); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.arc(x, y, 8, 0, 7); c.fillStyle = HL; c.fill(); }
      if (t.kind !== 'crew') boxes.push([x - m.r, y - m.r, x + m.r, y + m.r]);
    }
    if (mine === view) { const [x, y] = P(at[0], at[2]); c.save(); c.translate(x, y); c.rotate(-sim.player.yaw); c.fillStyle = 'rgba(29,87,207,.3)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 36, -Math.PI / 2 - .5, -Math.PI / 2 + .5); c.fill(); c.restore(); c.beginPath(); c.arc(x, y, 9, 0, 7); c.fillStyle = BLUE; c.fill(); c.lineWidth = 3; c.strokeStyle = WHITE; c.stroke(); boxes.push([x - 11, y - 11, x + 11, y + 11]); label('You', x, y, 11, { w: 700, c: WHITE, bg: BLUE, must: true }); }
    for (const kind of ['walk', 'goal', 'place', 'machine', 'crew']) for (const m of [...all].reverse()) if (m.t.kind === kind && m.on) label(m.t.name, m.x, m.y, m.r, { w: 700, bg: HL, must: true });
    for (const kind of ['walk', 'goal', 'place', 'machine']) for (const m of all) if (m.t.kind === kind && !m.on) label(m.t.name, m.x, m.y, m.r, kind === 'place' ? {} : { w: 700, c: kind === 'goal' ? RED : INK });
    if (v.s * VIEWS[view].k > 22) for (const m of all) if (m.t.kind === 'crew' && !m.on) label(m.t.name, m.x, m.y, 6, { px: 13, w: 500 });
    for (const [t, x, z] of view === 'site' ? LABELS.site : view === 'l2' ? [...LEVEL_LABELS, ...BRIDGE_LABELS] : LEVEL_LABELS) label(t, ...P(x, z), 0, { centre: true, face: FACE, px: 16, w: 700, c: '#4b5157', bg: null });
    if (view !== 'site') { c.font = `700 15px ${FACE}`; c.textAlign = 'center'; const top = P(0, -3), left = P(-3, 0); GRID.x.forEach((x, i) => bubble(c, P(x, 0)[0], Math.max(14, top[1]), GRID.xNames[i], w, hh)); GRID.z.forEach((z, i) => bubble(c, Math.max(76, left[0]), P(0, z)[1], GRID.zNames[i], w, hh)); }
    { const m = VIEWS[view].k * v.s, L = [1, 2, 5, 10, 20, 50].filter((q) => q * m < 110).pop() || 1, x1 = w - 12, y1 = hh - 12; c.fillStyle = '#ffffffd8'; c.fillRect(x1 - L * m - 6, y1 - 20, L * m + 12, 28); c.lineWidth = 2; c.strokeStyle = INK; c.beginPath(); c.moveTo(x1 - L * m, y1 - 4); c.lineTo(x1 - L * m, y1); c.lineTo(x1, y1); c.lineTo(x1, y1 - 4); c.stroke(); c.font = '600 13px Barlow, system-ui, sans-serif'; c.fillStyle = INK; c.textAlign = 'center'; c.fillText(L + ' m', x1 - L * m / 2, y1 - 9); }
    { const x = w - 30, y = 172; c.beginPath(); c.moveTo(x, y - 14); c.lineTo(x + 7, y + 8); c.lineTo(x, y + 3); c.lineTo(x - 7, y + 8); c.closePath(); c.fillStyle = INK; c.fill(); c.lineWidth = 2; c.strokeStyle = WHITE; c.stroke(); c.font = `700 15px ${FACE}`; c.textAlign = 'center'; c.fillStyle = INK; c.fillText('N', x, y + 18); }
  }
  function bubble(c, x, y, t, w, hh) { if (x < 70 || x > w - 60 || y < 10 || y > hh - 30) return; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fillStyle = WHITE; c.fill(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke(); c.fillStyle = INK; c.fillText(t, x, y + 1); }

  function tap(ux, uy) {
    const [px, py] = map.toPx(ux, uy); let best = null, bd = 22; for (const m of hits) { const d = Math.hypot(m.x - px, m.y - (m.t.kind === 'goal' ? 8 : 0) - py) - (m.t.kind === 'crew' ? 0 : 5); if (d < bd) { bd = d; best = m; } }
    if (best) { sim.audio.play('ui-tap'); return choose(best.t); }
    const [x, z] = W(ux, uy); if (view === 'site' && isInside(x, z)) { sim.audio.play('ui-tap'); return setView('l1'); } // tap the tower to go inside
    const over = view === 'l2' && onBridge(x, LEVELS.l2.y, z), ok = over || (view === 'site' ? inRect(SITE.bounds, x, z, -1) : inRect(PLAN.building, x, z, -.4)); if (!ok) return choose(null);
    const y = view === 'site' ? (inRect(SITE.pit, x, z) ? SITE.pitDepth : -.15) : LEVELS[view].y; choose({ kind: 'pin', name: view === 'site' ? 'Point on site' : over ? 'Point on the bridge' : 'Near ' + gridName(x, z), at: [x, y, z] });
  }

  // ---- panel
  const metres = (t) => route(me(), t.at).metres, dist = (m) => (m < 4 ? 'Here' : m < 95 ? Math.round(m) + ' m' : Math.round(m / 10) * 10 + ' m');
  const KEY = { place: '', goal: 'goal', machine: 'machine', crew: 'crew', walk: 'walk', pin: '' };
  const row = (t, sub) => h('button', { type: 'button', class: 'mp-row', data: { id: t.id || t.kind }, onClick: () => { sim.audio.play('ui-tap'); choose(t); } }, h('i', { class: 'mp-key ' + KEY[t.kind] }), h('span', null, h('b', null, t.name), sub && h('small', null, sub)), h('em', null, dist(metres(t))));
  const found = (rect, id) => { const items = [...sim.inspect.items.values()].filter((d) => (id ? viewAt(d.pos.x, d.pos.y, d.pos.z) === id : inRect(rect, d.pos.x, d.pos.z, 2) && viewAt(d.pos.x, d.pos.y, d.pos.z) === 'site')); return { n: items.filter((d) => sim.inspect.found(d.id)).length, of: items.length }; };
  function draw() {
    const v = VIEWS[view], mine = viewAt(...me()); for (const b of lifts.children) { const id = b.dataset.v; b.setAttribute('aria-pressed', String(id === view)); b.querySelectorAll('i,u').forEach((q) => q.remove()); if (id === mine) b.append(h('i', { title: 'You are here' })); const o = objective(sim); if (o && viewAt(...o.at) === id) b.append(h('u', { title: 'Objective' })); }
    if (sel) return details(); const top = panel.querySelector('.mp-body')?.scrollTop || 0;
    const head = h('div', { class: 'mp-head' }, h('div', null, h('b', null, v.name), h('span', null, v.stage)));
    const tabs = h('div', { class: 'mp-tabs', role: 'tablist' }, [['places', 'Places'], ['stages', 'Stages'], ['people', 'Crew']].map(([id, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(tab === id), onClick: () => { tab = id; sim.audio.play('ui-tap'); draw(); panel.querySelector('.mp-body').scrollTop = 0; } }, t)));
    const body = h('div', { class: 'mp-body' }); body.append(...{ places, stages, people }[tab]().filter(Boolean)); panel.replaceChildren(head, tabs, body); body.scrollTop = top;
  }
  function places() {
    const o = objective(sim), w = sim.map.waypoint, list = PLACES.filter((p) => p.view === view).map((p) => ({ kind: 'place', ...p })), mach = machinesOf(sim).filter(here);
    return [w && row({ kind: 'walk', id: w.id, name: w.label, at: w.at }, 'You are walking here'), o && row(o, 'Objective, ' + VIEWS[viewAt(...o.at)].name), ...list.map((p) => row(p)), ...(mach.length ? [h('div', { class: 'mp-sub' }, 'Machines'), ...mach.map((m) => row(m))] : [])];
  }
  function stages() {
    const f = (r) => (r.of ? h('em', null, `${r.n} of ${r.of} found`) : null);
    return [...LV.map((id) => h('button', { type: 'button', class: 'mp-row' + (id === view ? ' now' : ''), onClick: () => { sim.audio.play('ui-tap'); setView(id); } }, h('strong', null, id === 'b1' ? 'B1' : 'L' + id[1]), h('span', null, h('b', null, LEVELS[id].stage)), f(found(null, id)))),
      ...AREAS.map((a) => h('button', { type: 'button', class: 'mp-row', onClick: () => { sim.audio.play('ui-tap'); choose({ kind: 'place', ...placeById.get(a.place) }); } }, h('span', null, h('b', null, a.name), h('small', null, a.stage)), f(found(a.rect)))),
      h('p', { class: 'mp-none' }, 'The schedule is compressed for training, so every floor stands at a different stage. Walk down from Level 6 and you walk forward through the job. Found counts are deficiencies you have spotted.')];
  }
  function people() {
    const crew = crewOf(sim).filter(here), by = new Map(); for (const c of crew) (by.get(c.trade) || by.set(c.trade, []).get(c.trade)).push(c);
    if (!crew.length) return [h('p', { class: 'mp-none' }, view === 'site' || sim.zones.get(view)?.built ? 'Nobody is signed in here right now.' : 'Crew show up once you have been on this floor.')];
    return [...by].sort((a, b) => b[1].length - a[1].length).flatMap(([t, list]) => [h('div', { class: 'mp-sub' }, `${t}, ${list.length}`), ...list.slice(0, 12).map((c) => row(c))]);
  }
  function details() {
    const t = sel, r = route(me(), t.at, { sim, prefer: t.kind === 'goal' ? hinted(sim) : null }), v = viewAt(...t.at), near = r.metres < 4, seated = sim.input.mode === 'machine', mins = Math.max(1, Math.round(r.metres / 75)), walking = same({ ...t, kind: 'walk' }, { kind: 'walk', name: sim.map.waypoint?.label });
    const where = VIEWS[v].name + (v === 'site' || onBridge(...t.at) ? '' : ', near ' + gridName(t.at[0], t.at[2])) + (t.kind === 'crew' ? '. ' + t.trade : '');
    const go = h('div', { class: 'mp-go' }, walking ? h('button', { class: 'btn', type: 'button', onClick: () => { sim.map.clear(); draw(); map.overlay(); } }, 'Stop guiding me') : h('button', { class: 'btn', type: 'button', disabled: near || seated || null, onClick: () => sim.map.walkTo(t) }, 'Walk me there'), h('button', { class: 'btn btn-primary', type: 'button', disabled: near || seated || null, onClick: () => sim.map.takeTo(t) }, 'Take me there'));
    const steps = near ? [h('li', { class: 'sum' }, 'You are here.')] : [...r.steps.map((s) => h('li', null, s)), h('li', { class: 'sum' }, `About ${dist(r.metres)}, ${mins} min on foot.`)];
    panel.replaceChildren(h('div', { class: 'mp-head' }, h('div', null, h('b', null, t.name), h('span', null, where)), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Back to the list', onClick: () => choose(null) }, icon('x'))), h('div', { class: 'mp-body' }, h('div', { class: 'mp-info' }, t.text && h('p', null, t.text), seated && h('p', null, 'You are in a machine. Park it and climb down first.'), go, h('ol', { class: 'mp-steps' }, steps))));
  }

  // ---- state
  function setView(id, centre) {
    const changed = id !== view; view = id; Object.assign(map.o, dims()); const small = stage.clientWidth < 620;
    if (id === 'site' && small && !sel) { const p = viewAt(...me()) === 'site' ? me() : [30, 0, 30]; const x = Math.max(-20, Math.min(70, p[0])), z = Math.max(-2, Math.min(52, p[2])), [a, b] = U(x - 38, z - 38); map.go([a, b, 76 * 4, 76 * 4], { jump: true, pad: 0 }); } else if (changed || centre) { if (VIEWS[id].main && !(centre && onBridge(...me()))) map.go(VIEWS[id].main, { jump: true, pad: 8 }); else map.fit(); } draw(); map.render(); lifts.querySelector('[aria-pressed=true]')?.scrollIntoView?.({ block: 'nearest' });
  }
  function choose(t) { sel = t; if (t) { const v = viewAt(...t.at); if (v !== view) setView(v); const b = map.box(), [ux, uy] = U(t.at[0], t.at[2]), [px, py] = map.toPx(ux, uy); if (px < b.x + 50 || px > b.x + b.w - 70 || py < 40 || py > b.h - 40) { const s = map.view.s; map.go([ux - b.w / s / 2, uy - b.h / s / 2, b.w / s, b.h / s], { pad: 0 }); } } draw(); map.overlay(); }
  setView(view, true); if (params.tab) { tab = params.tab; draw(); } if (placeById.has(params.place)) choose({ kind: 'place', ...placeById.get(params.place) });
  const inst = { map, get view() { return view; }, get sel() { return sel; }, setView, choose, tap, toPx: (x, z) => map.toPx(...U(x, z)), refresh() { if (alive) map.overlay(); }, back() { if (!sel) return false; choose(null); return true; }, unmount() { alive = false; map.destroy(); sim.map.open = null; } };
  sim.map.open = inst; return inst;
}

// The job's own hint may name a stair. Then that is the one we send you to, so that the map and the job sheet say the same thing.
const hinted = (sim) => { const names = new Set([...String(sim.objective?.hint || '').matchAll(/\bstair ([AB])\b/gi)].map((m) => 'stair ' + m[1].toUpperCase())); return names.size === 1 ? [...names][0] : null; };
const jobKey = (o) => (o?.missionId ? o.missionId + ':' + o.step : null), nearBy = (a, b, d) => a && b && Math.hypot(a[0] - b[0], a[2] - b[2]) < d && Math.abs(a[1] - b[1]) < 2.4;
const frames = (n) => new Promise((done) => { let t = setTimeout(done, 60 * n); const go = () => (n-- > 0 ? requestAnimationFrame(go) : (clearTimeout(t), done())); go(); }); // does not hang when the tab is in the background

export default {
  id: 'map',
  init(sim) {
    let on = null; // the walk you are on: { t, job, follow(), said, next, wait }
    const here = () => xyz(sim.player.pos), say = (text, title) => sim.ui.toast(text, { title, icon: 'target', ms: 6500 });
    function guide(first) { // where are we on the way, and what comes next?
      const w = api.waypoint, p = here(); const to = on.follow?.(); if (to) { if (Math.hypot(to[0] - w.at[0], to[2] - w.at[2]) > 1) on.rest = null; w.at = to; } w.stair = stairAt(p) || w.stair; const r = route(p, w.at, { sim, prefer: w.stair }), leg = r.legs[0]; w.stair ||= r.stair; if (!leg) return r; const key = leg.kind + leg.text.replace(/\d+ m\b/g, '');
      const moved = !w.next || Math.hypot(w.next[0] - leg.mark[0], w.next[2] - leg.mark[2]) > .6 || Math.abs(w.next[1] - leg.mark[1]) > .6, fresh = on.said !== key; if (fresh && !first && ++on.wait < 2) return r; // it has to hold for two looks, or it flickers at a corner
      if (moved && w.next && on.rest != null) { const d = Math.hypot(p[0] - w.next[0], p[2] - w.next[2]); if (d > 1 && r.metres > d + on.rest - 2.5 && straightTo(sim, p, w.next)) return r; } // two ways are as good as each other: stay with the one you were told
      if (moved) on.rest = /^(stair|tower|pit)/.test(leg.kind) ? null : route(leg.mark, w.at, { sim, prefer: w.stair }).metres; on.wait = 0; w.next = leg.mark; w.step = leg.text; if (moved || fresh) sim.bus.emit('map:waypoint', { at: [...leg.mark], label: w.label, id: w.id, goal: [...w.at], step: leg.text });
      if (fresh) { const turn = on.kind !== leg.kind; on.said = key; on.kind = leg.kind; if (!first && !sim.ui.blocking && (turn || sim.elapsed - on.told > 7)) { on.told = sim.elapsed; say(leg.text, w.title); } } return r; // a new corner on the same path is shown by the marker, it does not need a message each time
    }
    const api = sim.map = {
      PLACES, places: PLACES, open: null, waypoint: null, route: (a, b, o) => route(a, b, { sim, ...o }), safeSpot: (at, yaw, o) => safeSpot(sim, at, yaw, o), standBy: (t) => arrive(sim, typeof t === 'string' ? placeById.get(t) : t), machines: () => machinesOf(sim),
      // t: a place id, or { name, at:[x,y,z], id?, kind?:'crew'|'machine'|'goal', title? }. The way is told leg by leg and follows somebody who walks off
      walkTo(t) {
        t = typeof t === 'string' ? placeById.get(t) : t; if (!t) return false; const o = sim.objective, job = nearBy(xyz(o?.at), t.at, 1.5) ? jobKey(o) : null, a = aimOf(sim, t), [x, y, z] = t.at;
        const feet = a.feet || (a.kind === 'machine' ? [x, under(...a.point), z] : a.kind === 'thing' ? [x, under(x, y - .1, z), z] : [x, y, z]); // signs hang on walls, but you walk to the floor under them
        on = { t, job, wait: 0, told: sim.elapsed, follow: a.kind === 'person' ? () => { belong(sim, a.n); return a.n.hidden ? null : xyz(a.n.person?.pos || a.n.pos); } : null };
        api.waypoint = { at: [...feet], label: t.name, id: t.id || null, title: t.title || (job || t.kind === 'goal' ? 'This way' : 'Walk to ' + t.name), stair: job ? hinted(sim) : null }; const r = guide(true); if (!api.waypoint.next) sim.bus.emit('map:waypoint', { at: [...feet], label: t.name, id: t.id || null, goal: [...feet] });
        if (sim.ui.openApp === 'map') sim.ui.apps.close(); say(r.steps[0] || 'You are there.', api.waypoint.title); return true;
      },
      clear(silent) { if (!api.waypoint) return; api.waypoint = null; on = null; if (!silent) sim.bus.emit('map:waypoint', { at: null }); },
      async takeTo(t) {
        t = typeof t === 'string' ? placeById.get(t) : t; if (!t) return false; if (sim.input.mode === 'machine') { sim.ui.toast('Park the machine and climb down first.', { kind: 'warn' }); return false; } let ok = false, s = null;
        await sim.ui.fade(async () => {
          if (sim.ui.openApp === 'map') sim.ui.apps.close(); const who = aimOf(sim, t).n; if (who) await settle(sim, who);
          for (let k = 0; k < 4; k++) { // people get into position when nobody is looking, so look again before the picture comes back
            const n = arrive(sim, t); if (!n) break; s = n; ok = true; if (s.aim.n) hold(s.aim.n); sim.player.teleport(s.at[0], s.at[1] + .02, s.at[2], s.yaw, s.pitch); sim.zones.update(0); if (!s.aim.item && !s.aim.n) break; await frames(3); const a = aimOf(sim, t); if (k < 3 && a.point && Math.hypot(...a.point.map((v, i) => v - s.aim.point[i])) < .4 && (!s.ok || offered(sim, a.item, here(), sim.player.yaw, sim.player.pitch))) break;
          }
          if (!ok) return; if (api.waypoint && nearBy(api.waypoint.at, t.at, 3)) api.clear(); sim.bus.emit('map:arrive', { id: t.id || null, label: t.name });
        }, t.name);
        if (!ok) sim.ui.toast('There is no clear floor to stand on there right now. Pick a spot nearby.', { kind: 'warn' }); else if (t.kind === 'machine' && s.aim.kind === 'place') sim.ui.toast('It is between two floors right now. Wait here until it is back.', { title: t.name, icon: 'clock' }); return ok;
      },
    };
    const hold = (n) => { if (n.path?.length) n.wait = Math.max(n.wait || 0, 12); }; // somebody on their rounds stops for you
    sim.ui.apps.register({ id: 'map', name: 'Site map', icon: 'map', group: 'site', order: 1, blurb: 'Where you are, what is where, and the way there', mount: mountMap });
    sim.bus.on('zone:built', () => { if (api.open) api.open.refresh(); });
    this.walk = () => {
      const w = api.waypoint; if (!w) return; if (on.job && jobKey(sim.objective) !== on.job) return api.clear(); // that step is done, by whatever way
      if (nearBy(here(), w.at, 3) && Math.abs(here()[1] - w.at[1]) < 2) { api.clear(); sim.audio.play('ui-good'); sim.ui.toast('You are there.', { title: w.label, icon: 'check', kind: 'good' }); return; } if (sim.input.mode === 'walk' && !sim.ui.blocking) guide(false);
    };
  },
  update(dt, sim) {
    const api = sim.map; if (sim.input.pressed('map') && !sim.ui.blocking && sim.input.mode !== 'none') sim.ui.apps.open('map');
    this.t = (this.t || 0) + dt; if (this.t < .4) return; this.t = 0; if (api.open) return api.open.refresh(); if (api.waypoint) this.walk();
  },
};
