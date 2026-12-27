// Building perimeter, floor by floor. L1 and L2 are glazed and closed, L3 is glazed except the west half of the south face, L4 has back-up
// walls, membrane, anchors and the first units, L5 and L6 are open edges behind barriers. Also: hoist landings, north scaffold, east mast climber.
//
// Each face is drawn in its own local frame: u = metres along the face (left to right seen from OUTSIDE), y = height, d = metres out from
// the slab edge (negative = on the slab). SIDES maps world x/z to u. Units are 1.5 m wide and line up with the 9 m grid.
import * as THREE from '../../vendor/three.js';
import { LEVELS, PLAN, GRADE, SLAB, F2F } from '../config.js';
import { timberGuard, patch } from './structure.js';

const B = PLAN.building, MOD = 1.5, EVERYWHERE = [Infinity, Infinity], N = { cast: false };
const SIDES = {
  S: { x: 0, z: B[3], ry: 0, len: 54 }, N: { x: 54, z: B[1], ry: Math.PI, len: 54 },              // N: u = 54 - x
  E: { x: B[2], z: 36, ry: Math.PI / 2, len: 36 }, W: { x: B[0], z: 0, ry: -Math.PI / 2, len: 36 }, // E: u = 36 - z, W: u = z
};
const world = (s, u, y, d) => { const f = SIDES[s], c = Math.cos(f.ry), n = Math.sin(f.ry); return [f.x + u * c + d * n, y, f.z - u * n + d * c]; };
const on = (kits, s, y, fn) => { const f = SIDES[s], all = Array.isArray(kits) ? kits : [kits]; for (const k of all) k.push(f.x, y, f.z, f.ry); fn(all[0]); for (const k of all) k.pop(); };
const C = { frame: '#c3c9cc', fin: '#eef0ef', warm: '#e6e2d8', clay: '#b56a48', slate: '#59626a', void: '#23272a', galv: '#b9bfc3', orange: '#ff7a1a', yellow: '#f2c40f', red: '#c8102e', pan: '#dfe2e2' };
const HOIST = [PLAN.hoistOpening[0], PLAN.hoistOpening[2]], LINK = [24, 30], ENTRY = [40.5, 46.5], DOORS = [41.4, 44.4], AMB = [19.5, 22.5];
export const LEAVE_OUT = { mri: { side: 'E', u: [4.5, 9], z: [27, 31.5], h: 2.95 }, link: { side: 'N', x: LINK }, entrance: { side: 'S', x: DOORS }, ambulance: { side: 'W', z: AMB } };
const Y = (id) => LEVELS[id].y;

export const DEFICIENCIES = [
  { id: 'fac-toeboard-l5', title: 'Toe board missing on the slab edge', kind: 'hazard', category: 'safety', severity: 2, trade: 'formwork', roles: ['hse', 'superintendent', 'field-coordinator'], at: world('E', 13.2, 18.2, -.25), r: 1,
    look: 'East edge barrier on Level 5, with bolts and offcuts stored beside it.',
    answers: [{ t: 'No toe board on this panel, and loose bolts beside the edge can be kicked over', ok: true }, { t: 'The mesh panel is the wrong colour' }, { t: 'The barrier should stand on the outside of the slab' }],
    action: 'observation', why: 'A bolt dropped from here reaches the ground at about 70 km/h. The mast climber crew and the crane base are right below.', fix: 'Move the loose material back from the edge now, fit the toe board, and check the area below is closed until it is done.', ref: { spec: 'Site safety plan, falling objects' } },
  { id: 'fac-midrail-l6', title: 'Edge barrier panel removed', kind: 'hazard', category: 'safety', severity: 3, trade: 'formwork', roles: ['hse', 'superintendent'], at: world('W', 20.4, 23.1, -.12), r: 1,
    look: 'West edge barrier on Level 6 between two posts.',
    answers: [{ t: 'The mesh panel, mid rail and toe board are gone: only a top rail is left', ok: true }, { t: 'The posts are too far apart to be engineered' }, { t: 'The west side does not need a barrier because nobody works there' }],
    action: 'stop-work', why: 'It is a 23 m fall. Someone took the panel off to pass material through and did not put it back.', fix: 'Keep everyone 2 m back, put the panel back now, and set one controlled loading point so nobody needs to strip the edge again.', ref: { spec: 'Site safety plan, guardrails and edge protection' } },
  { id: 'fac-scaffold-tag', title: 'Scaffold tag out of date', kind: 'hazard', category: 'documentation', severity: 2, trade: 'scaffold', roles: ['hse', 'field-coordinator'], at: world('N', 39.55, 1.3, 3.42), r: .7,
    look: 'Inspection tag at the bottom of the north scaffold stair. Today is 6 October 2026.',
    answers: [{ t: 'The weekly inspection has lapsed: it was due on 28 September', ok: true }, { t: 'A green tag means it never needs another inspection' }, { t: 'The tag should be kept in the site office' }],
    action: 'hold', why: 'The tag is the only proof that a competent person has checked ties, planks and guards since the last windstorm.', fix: 'Stop access and call Upright Access. Their competent person inspects, corrects and signs a new tag before anyone climbs.', ref: { spec: 'Scaffold erection drawing and inspection log' } },
  { id: 'fac-firestop-l3', title: 'Slab edge firestop missing', kind: 'deficiency', category: 'quality', severity: 2, trade: 'firestopping', roles: ['qaqc', 'field-coordinator'], at: world('E', 22.5, 9.02, .04), r: .8,
    look: 'Joint between the Level 3 slab edge and the back of the curtain wall, east side.',
    answers: [{ t: 'The joint is open: mineral wool and firestop spray stop short', ok: true }, { t: 'The gap is a drainage slot for the curtain wall' }, { t: 'The curtain wall is too far from the slab and must be moved in' }],
    action: 'punch', why: 'An open slab edge lets fire and smoke pass from Level 2 to Level 3 behind the finished walls, where nobody will see the gap again.', fix: 'Embergard packs the joint to the tested detail and sprays it, then it is inspected and labelled before the drywall bulkhead covers it.', ref: { spec: 'Firestopping, perimeter joint system' } },
  { id: 'fac-anchor-l4', title: 'Curtain wall anchor bolts not torque marked', kind: 'deficiency', category: 'quality', severity: 2, trade: 'curtain-wall', roles: ['qaqc'], at: world('S', 12, 13.55, -.08), r: .55,
    look: 'Curtain wall anchor bracket on the Level 4 slab edge, south side.',
    answers: [{ t: 'No torque mark on the bolts, and one nut is standing proud', ok: true }, { t: 'The bracket should be welded to the slab edge' }, { t: 'There are too many bolts in the bracket' }],
    action: 'punch', why: 'The paint line proves the bolt was tightened to the specified torque. Each of these brackets carries two units of about 400 kg.', fix: 'Clearline tightens both bolts with a calibrated wrench, paints the witness line and adds the anchor to the log. Check the brackets on both sides too.', ref: { spec: 'Curtain wall shop drawings, anchor detail and torque log' } },
  { id: 'fac-unit-l3', title: 'Cracked glass in an installed unit', kind: 'deficiency', category: 'quality', severity: 2, trade: 'curtain-wall', roles: ['qaqc', 'project-coordinator'], at: world('S', 30.75, 10.7, .2), r: .95,
    look: 'Curtain wall unit on the south side of Level 3, second from the end of the run.',
    answers: [{ t: 'The glass is cracked from the lower corner and needs replacing', ok: true }, { t: 'It is protective film that peels off at handover' }, { t: 'Reflection from the crane mast' }],
    action: 'reject', why: 'A cracked sealed unit has lost its strength and will fog. It is far cheaper to change while the hoisting gear is still on this floor.', fix: 'Photograph and tag it, log it against the unit number, and have Clearline order the replacement now: glass has a long lead time.', ref: { spec: 'Glazed curtain wall, damaged units' } },
  { id: 'fac-sealant-l1', title: 'Gap in the perimeter sealant', kind: 'deficiency', category: 'quality', severity: 1, trade: 'curtain-wall', roles: ['qaqc', 'project-coordinator'], at: world('S', 48, 1.25, .33), r: .7,
    look: 'Vertical joint in the Level 1 curtain wall, east of the main entrance.',
    answers: [{ t: 'The sealant stops part way and the backer rod is hanging out', ok: true }, { t: 'The joint is left open so the wall can drain' }, { t: 'The metal has been scratched by the cleaners' }],
    action: 'punch', why: 'Water finds a gap this size in the first storm and shows up months later as a stain on a finished ceiling.', fix: 'Clean the joint, push the backer rod back to the right depth, seal it and tool the bead. Include it in the water test.', ref: { spec: 'Joint sealants' } },
  { id: 'fac-good-control-zone', title: 'Unit setting area is controlled', kind: 'good', category: 'safety', severity: 1, trade: 'curtain-wall', roles: ['hse', 'superintendent'], at: [32.25, 14.4, 34.1], r: 1.1,
    look: 'Area on Level 4 where a curtain wall unit is being landed at the open edge.',
    answers: [{ t: 'Nothing wrong: warning line, sign, crew tied off and one person giving signals', ok: true }, { t: 'The guardrail must stay up while the unit is landed' }, { t: 'Glaziers should not wear harnesses near a moving load' }],
    action: 'praise', why: 'The guardrail has to come down to land a unit. The crew has replaced it with the next best controls: a line to keep others out, fall arrest for those inside, and clear signals.', fix: 'Leave them to it, stay outside the line, and make sure the guardrail goes back at the end of the shift.' },
];

const F = { near: [], anim: null, gates: null };
// One batch per material: whether it casts a shadow is decided by material here, except for `metal`, which mixes structure and trim.
const CASTS = new Set(['ply', 'lumber', 'tarp', 'concreteRaw', 'sheathing', 'paint']);
function batched(k, shadows = true) { const make = k._buf; k._buf = (mat, x, z, cast, shell) => make.call(k, mat, x, z, shadows && (mat === 'metal' ? cast : CASTS.has(mat)), shell); return k; }
export default {
  id: 'facade',
  init(sim) {
    sim.zones.define({ id: 'facade', name: 'Facade', lazy: false, chunk: EVERYWHERE, build(k, s) { F.near = []; build(k, s, this); }, onBuilt() { this.visible = true; } });
    // sim.facade.setGate('l4', true) opens a landing gate. The gates also open by themselves for any hoist car that stops level with the landing.
    sim.facade = { LEAVE_OUT, SIDES, world, gates: new Map(), setGate(id, open) { const g = this.gates.get(id); if (g) g.want = open ? 1 : 0; return !!g; }, gateOpen(id) { return (this.gates.get(id)?.k ?? 0) > .8; } };
  },
  update(dt, sim) {
    const c = sim.camera.position; for (const n of F.near) n.group.visible = sim.engine.showAll || Math.hypot(Math.max(n.min[0] - c.x, 0, c.x - n.max[0]), Math.max(n.min[1] - c.y, 0, c.y - n.max[1]), Math.max(n.min[2] - c.z, 0, c.z - n.max[2])) < n.reach;
    if (F.anim) { const t = sim.elapsed, w = Math.min(1.6, .5 + (sim.weather?.windKph || 12) / 40); F.anim.rotation.set(Math.sin(t * .92) * .006 * w, Math.sin(t * .31) * .05 * w, Math.sin(t * .77 + 1) * .008 * w); }
    updateGates(dt, sim);
  },
};

function build(k, sim, zone) {
  k.bucket = 'shell'; zone.extra = []; batched(k);
  const G = new sim.Kit(sim, { noPhysics: true, chunk: EVERYWHERE, rand: sim.rng('facade-glass') }), kits = [k, G];
  const near = (id, min, max, reach, fn) => { const d = batched(new sim.Kit(sim, { zone: 'facade', chunk: EVERYWHERE, rand: sim.rng('facade-' + id) }), false); fn(d); k.tris += d.tris; const { detail } = d.finish(); detail.name = 'facade-' + id; zone.extra.push(detail); F.near.push({ group: detail, min, max, reach }); };
  const floor = (id, reach, fn) => near(id, [B[0] - .5, Y(id) - .6, B[1] - .5], [B[2] + .5, Y(id) + 4.4, B[3] + .5], reach, fn);

  enclosedLevels(kits, sim);
  levelThree(kits); levelFour(kits);
  for (const id of ['l5', 'l6']) openEdge(k, id, sim);
  k.sign({ text: 'KESTREL VALE CONSTRUCTORS', bg: '#f4f3ee', fg: '#1d3f6e', px: 40 }, ...world('S', 45.5, 20.9, .3), 13, 1.5, {});
  on(k, 'S', 0, () => { k.boxMM('metal', 34.4, 7.62, .45, 52.6, 8.72, .53, { color: C.slate, cast: true }); for (let u = 36; u < 52; u += 4.5) k.boxMM('metal', u - .04, 7.9, .28, u + .04, 8.4, .46, { ...N, color: C.slate }); k.sign({ text: 'RIVERBEND GENERAL HOSPITAL', bg: C.slate, fg: '#f7f7f3', px: 50 }, 43.5, 8.17, .537, 17.9, 1.02, {}); });
  entrance(kits); ambulanceBay(k); landings(k, sim); scaffold(k); mastClimber(k); miniCrane(k);

  floor('l3', 14, (d) => backup(d, 'l3')); floor('l4', 24, (d) => { backup(d, 'l4'); anchors(d, 'l4'); settingArea(d); }); floor('l5', 14, (d) => { anchors(d, 'l5'); looseItems(d); });
  near('entry', [40, -.2, 36], [49, 4, 40.5], 26, (d) => { sealantGap(d); entranceDetail(d); });
  near('scaffold', world('N', 51.6, GRADE, 3.5), world('N', 34.8, 23.4, 0), 34, scaffoldDetail);
  zone.extra.push(hangingUnit(sim));
  const glazing = glassMaterial(sim), panes = G.group(); panes.name = 'facade-glass'; for (const m of panes.children) { m.material = glazing; m.castShadow = m.receiveShadow = false; m.renderOrder = 3; } zone.extra.push(panes); k.tris += G.tris;
  F.gates = buildGates(sim, zone); crew(k);
  for (const d of DEFICIENCIES) k.deficiency(d);
}

// ---- glass ------------------------------------------------------------------
// Outside faces reflect the live sky (shared with world/sky.js), broken from pane to pane because no two panes sit exactly true. The
// inside faces are ordinary clear glass, so the view out stays open. Vertex colour carries: r = pane width, g = height, b = tint + random.
function glassMaterial(sim) {
  const sky = sim.scene.getObjectByName('sky')?.material?.uniforms, v = (...a) => ({ value: new THREE.Vector4(...a) }), rgb = (h) => ({ value: new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)) });
  const px = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255]), 1, 1); px.needsUpdate = true;
  const own = { uHor: rgb('#cfdde6'), uZen: rgb('#6f9cc8'), uLit: rgb('#f4f6f7'), uGlow: rgb('#403828'), uSunDir: { value: sim.engine.sunDir }, uCloud: v(.4, .2, 1, 0), uDrift: v(0, 0, 0, 0), uFog: v(90, 510, 1, 0), uNoise: { value: px } }, U = {};
  for (const n in own) U[n] = sky?.[n] || own[n];
  return new THREE.ShaderMaterial({
    name: 'facade-glass', transparent: true, depthWrite: true, uniforms: U,
    vertexShader: `attribute vec4 color; varying vec3 vW, vN; varying vec2 vUv; varying vec4 vC;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vUv = uv; vC = color; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uHor, uZen, uLit, uGlow, uSunDir; uniform vec4 uCloud, uDrift, uFog; uniform sampler2D uNoise; varying vec3 vW, vN; varying vec2 vUv; varying vec4 vC;
      float h1(float n){ return fract(sin(n * 91.7) * 4375.5); }
      void main(){
        vec3 V = normalize(cameraPosition - vW), n = normalize(vN), side = normalize(cross(vec3(0., 1., 0.), n)); vec2 q = vUv - .5; float solid = step(.5, vC.b), rnd = fract(vC.b * 13.7);
        n = normalize(n + (side * q.x * (.010 + .012 * rnd) + vec3(0., 1., 0.) * q.y * .014));                       // sealed units bow slightly
        vec3 R = reflect(-V, n); float y = max(R.y, 0.), s = max(dot(R, uSunDir), 0.);
        vec3 sky = mix(uHor, uZen, 1. - exp(-y * 3.6)); sky = 1. - (1. - sky) * (1. - uGlow * s * s * s * s * exp(-y * 3.2));
        vec2 p = R.xz / (y + .12) * .115 + uDrift.xy; float f = texture2D(uNoise, p).r * .72 + texture2D(uNoise, p * 3.7).g * .28, th = mix(.8, .02, uCloud.x); sky = mix(sky, uLit, smoothstep(th, th + uCloud.y, f) * smoothstep(.01, .16, y) * .85);
        float az = atan(R.x, R.z) * 14., b = h1(floor(az)) * .10 + h1(floor(az * .37)) * .07, ground = smoothstep(b + .006, b - .006, R.y); // skyline, then ground
        float day = dot(uHor, vec3(.33)); vec3 town = mix(vec3(.36, .38, .39), vec3(.30, .27, .22), smoothstep(.0, -.25, R.y)) * (.25 + .85 * day) * (.85 + .3 * h1(floor(az) + 3.)); sky = mix(sky, mix(town, uHor, .28), ground);
        float fr = pow(1. - max(dot(n, V), 0.), 4.), refl = mix(.36, .30, solid) + .62 * fr; sky += vec3(1., .93, .8) * pow(s, 900.) * 1.4;
        vec3 body = mix(vec3(.055, .085, .095), mix(vec3(.24, .30, .34), vec3(.30, .35, .38), rnd), solid) * (.3 + .8 * day);
        float a = mix(clamp(.46 + refl * .62, 0., 1.), 1., solid); vec3 c = mix(body, sky, clamp(refl, 0., 1.));
        vec2 e = min(vUv, 1. - vUv) * vC.rg * 4.25; float edge = 1. - smoothstep(.012, .03, min(e.x, e.y)); c = mix(c, vec3(.05, .055, .06), edge * .8); a = max(a, edge);
        float fog = clamp((length(cameraPosition - vW) - uFog.x) / max(1., uFog.y - uFog.x), 0., 1.); c = mix(c, uHor, 1. - (1. - fog) * (1. - fog)); a = max(a, fog); // the same live haze as everything around it
        gl_FragColor = vec4(c, a);
      }`,
  });
}
// One pane: reflective outside face in the glass kit. kind 0 = vision, 1 = back-painted spandrel
function pane(G, u0, u1, y0, y1, d, kind) {
  const w = u1 - u0, h = y1 - y0, a = (G.rand() - .5) * .026 * w / 2, b = (G.rand() - .5) * .022 * h / 2, r = kind ? 140 + G.rand() * 110 : G.rand() * 110;
  G.quad('glassDark', [u0, y0, d - a - b], [u1, y0, d + a - b], [u1, y1, d + a + b], [u0, y1, d - a + b], { uvRect: [0, 0, 1, 1], color: [Math.min(255, w * 60), Math.min(255, h * 60), r], cast: false });
}
const inner = (k, mat, u0, u1, y0, y1, d, color) => k.quad(mat, [u1, y0, d], [u0, y0, d], [u0, y1, d], [u1, y1, d], { cast: false, color });
const bounds = (u0, u1) => { const b = [u0]; for (let i = Math.floor(u0 / MOD) + 1; i * MOD < u1 - .01; i++) b.push(i * MOD); b.push(u1); return b; };

// ---- finished wall types ------------------------------------------------------
// South and east: unitized curtain wall. Rows are relative to the floor. base = bottom of the run (used over openings)
function curtainWall(kits, s, id, u0, u1, o = {}) {
  const [k, G] = kits, base = o.base ?? (id === 'l1' ? 0 : .15), top = 4.65, rows = [.75, 2.95].filter((y) => y > base + .05), b = bounds(u0, u1), wide = u1 - u0;
  on(kits, s, Y(id), () => {
    for (let i = 0; i < b.length - 1; i++) {
      const a = b[i], c = b[i + 1], lines = [base, ...rows, top]; for (let r = 0; r < lines.length - 1; r++) pane(G, a + .02, c - .02, lines[r], lines[r + 1], .24, lines[r + 1] > 3 ? 1 : 0);
      if (base < 2.9) inner(k, 'glass', a, c, base, 2.95, .235); inner(k, 'metal', a, c, 2.95, top, .2, C.pan);
    }
    b.forEach((u, i) => { if (o.open && (i === 0 || i === b.length - 1) && !o.open.includes(i ? 'r' : 'l')) return; k.boxMM('metal', u - .0325, base, .1, u + .0325, top, .235, { ...N, color: C.frame, skip: '+y-y' }); const deep = u % 4.5 === 0 ? .2 : .07; k.boxMM('metal', u - .025, base, .24, u + .025, top, .25 + deep, { ...N, color: C.fin, skip: '-y-z' }); });
    for (const y of [base, ...rows, top]) { k.boxMM('metal', u0, y - .032, .1, u1, y + .032, .235, { ...N, color: C.frame, skip: '+x-x' }); k.boxMM('metal', u0, y - .025, .24, u1, y + .025, .29, { ...N, color: C.fin, skip: '+x-x-z' }); }
    if (base < .2) k.collider((u0 + u1) / 2, 0, .19, wide, F2F, .22, { tag: 'facade' }); if (id === 'l1' && base === 0) k.boxMM('concreteRaw', u0, GRADE - .3, 0, u1, .02, .27, {});
    // slab edge firestop on the floor above: mineral wool below, red spray on top
    const gap = o.noFirestop; for (const [p, q] of gap ? [[u0, gap[0]], [gap[1], u1]] : [[u0, u1]]) k.boxMM('metal', p, F2F - .12, 0, q, F2F - .012, .1, { ...N, color: '#a8322a', skip: '+x-x' });
    if (gap) for (const [u, w, drop] of [[gap[0] + .16, .32, .05], [gap[1] - .3, .6, .03]]) k.box('metal', u, F2F - .12 - drop, .05, w, .1, .085, { ...N, color: '#d9c98a', rz: drop * 2 });
  });
}
// North and west: rainscreen panels over a back-up wall, with 3 m wide windows. Module 0 and 3 of every bay are solid.
const WIN = { sill: .9, head: 2.95 };
const isSolid = (i) => ((i % 3) + 3) % 3 === 0;
function windows(u0, u1) { const w = []; for (let i = Math.floor(u0 / 4.5); i * 4.5 < u1; i++) { const a = i * 4.5 + MOD, c = a + 3; if (a > u0 - .01 && c < u1 + .01) w.push([a, c]); } return w; }
function rainscreen(kits, s, id, u0, u1, o = {}) {
  const [k, G] = kits, base = o.base ?? (id === 'l1' ? .1 : .15), top = 4.65, b = bounds(u0, u1), win = base < 1 ? windows(u0, u1) : [], glazed = (i, j) => win.some(([a, c]) => b[i] >= a - .01 && b[j] <= c + .01), n = Y(id) / F2F;
  on(kits, s, Y(id), () => {
    const panel = (a, c, y0, y1, color) => k.boxMM('paint', a + .008, y0 + .008, .12, c - .008, y1 - .008, .16, { color, skip: '-z' });
    for (let i = 0; i < b.length - 1; i++) {
      const a = b[i], c = b[i + 1], m = Math.round(a / MOD), clay = isSolid(m) && (m / 3 + n * 2) % 4 === 1, main = clay ? C.clay : isSolid(m) ? C.warm : '#dcd9d0';
      if (glazed(i, i + 1)) panel(a, c, base, WIN.sill, C.slate); else for (const [y0, y1] of [[base, 1.55], [1.55, 2.95]]) if (y1 > base + .1) panel(a, c, Math.max(base, y0), y1, main);
      panel(a, c, 2.95, 3.95, main); panel(a, c, 3.95, top, C.slate);
    }
    const back = (a, c, y0, y1) => k.quad('metal', [a, y0, .118], [c, y0, .118], [c, y1, .118], [a, y1, .118], { ...N, color: C.void }); let p = u0; for (const [a, c] of [...win, [u1, u1]]) { if (a > p) back(p, a, base, top); if (c > a) { back(a, c, base, WIN.sill); back(a, c, WIN.head, top); } p = c; }
    for (const [a, c] of win) {
      for (const [p, q] of [[a, a + MOD], [a + MOD, c]]) { pane(G, p + .03, q - .03, WIN.sill + .03, WIN.head - .03, .1, 0); inner(k, 'glass', p, q, WIN.sill, WIN.head, .095); }
      for (const u of [a + .03, a + MOD, c - .03]) k.boxMM('metal', u - .03, WIN.sill, -.02, u + .03, WIN.head, .15, { ...N, color: C.frame, skip: '+y-y' }); for (const y of [WIN.sill + .03, WIN.head - .03]) k.boxMM('metal', a, y - .03, -.02, c, y + .03, .17, { ...N, color: C.frame, skip: '+x-x' });
    }
    if (o.wall !== false) { // finished inside face, solid
      const len = u1 - u0; k.wall('metal', [u0, -.075], [u1, -.075], 0, F2F - SLAB, .15, { cast: false, color: '#ecebe5', openings: [...win.map(([a, c]) => ({ at: (a + c) / 2 - u0, w: c - a, h: WIN.head - WIN.sill, sill: WIN.sill })), ...(o.holes || []).map(([a, c, h]) => ({ at: (a + c) / 2 - u0, w: c - a, h }))] }); if (win.length) k.collider((u0 + u1) / 2, 0, .08, len, F2F, .12, { tag: 'facade' });
    }
    k.boxMM('metal', u0, F2F - .12, 0, u1, F2F - .012, .115, { ...N, color: '#a8322a', skip: '+x-x' });
  });
}
function corners(k, id, list) { for (const [x, z] of list) k.box('metal', x, Y(id) + (id === 'l1' ? 0 : .15), z, .2, id === 'l1' ? 4.65 : 4.5, .2, { ...N, color: C.fin }); }
const CORNER = { nw: [B[0] - .1, B[1] - .1], ne: [B[2] + .18, B[1] - .1], sw: [B[0] - .1, B[3] + .18], se: [B[2] + .18, B[3] + .18] }, LO = -.6;

function enclosedLevels(kits, sim) {
  const [k] = kits;
  for (const id of ['l1', 'l2']) {
    corners(k, id, Object.values(CORNER)); const ground = id === 'l1';
    for (const [a, b] of ground ? [[LO, 15], [19.5, ENTRY[0]], [ENTRY[1], 54.6]] : [[LO, 15], [19.5, 54.6]]) curtainWall(kits, 'S', id, a, b);
    if (ground) { curtainWall(kits, 'S', id, ...ENTRY, { base: 2.95, open: '' }); curtainWall(kits, 'E', id, LO, 4.5); curtainWall(kits, 'E', id, 4.5, 9, { base: 2.95, open: '' }); curtainWall(kits, 'E', id, 9, 36.6); mriOpening(k); } else curtainWall(kits, 'E', id, LO, 36.6, { noFirestop: [21, 24] });
    if (ground) rainscreen(kits, 'N', id, LO, 54.6); else { rainscreen(kits, 'N', id, LO, LINK[0]); rainscreen(kits, 'N', id, ...LINK, { base: 2.95, wall: false }); rainscreen(kits, 'N', id, LINK[1], 54.6); linkClosure(k, sim); }
    if (ground) { rainscreen(kits, 'W', id, LO, AMB[0]); rainscreen(kits, 'W', id, ...AMB, { base: 2.95, wall: false }); rainscreen(kits, 'W', id, AMB[1], 36.6); } else rainscreen(kits, 'W', id, LO, 36.6);
    // hoist bay left out of the finished wall, closed in with painted ply
    on(k, 'S', Y(id), () => { k.boxMM('ply', 19.1, 0, .02, 19.5, F2F, .05, { ...N, solid: true }); k.boxMM('ply', 14.96, 2.45, .02, 19.5, F2F - .3, .05, N); });
  }
}
// Wall over the link bridge opening. If the link bridge module did not load, close the opening so nobody walks out of it.
function linkClosure(k, sim) {
  on(k, 'N', Y('l2'), () => { k.boxMM('metal', LINK[0], 2.95, -.15, LINK[1], F2F - SLAB, 0, { ...N, color: '#ecebe5', solid: true }); });
  if (!sim.modules.has('icra')) on(k, 'N', Y('l2'), () => { k.boxMM('ply', LINK[0], 0, -.1, LINK[1], 2.95, -.06, { solid: true }); k.sign({ head: 'NO ACCESS', text: 'Link bridge opening' }, 27, 1.6, -.12, .9, .5, { ry: Math.PI }); });
}
// Curtain wall left out on Level 1 east so the MRI magnet can be rolled in
function mriOpening(k) {
  on(k, 'E', 0, () => {
    const [a, c] = LEAVE_OUT.mri.u; k.boxMM('ply', a, 0, .1, c, 2.95, .125, { solid: true, color: '#fbf4e6' }); for (let u = a + .04; u <= c; u += .61) k.boxMM('lumber', u - .02, 0, .01, u + .02, 2.95, .1, { ...N, skip: '+y-y' }); for (const y of [0, 1.45, 2.86]) k.boxMM('lumber', a, y, .01, c, y + .09, .1, { ...N, skip: '-z' }); for (const y of [.5, 1.9]) k.boxMM('lumber', a, y, .125, c, y + .14, .165, N);
    k.boxMM('concreteRaw', a, GRADE - .3, 0, c, 0, .27, {}); k.sign({ head: 'MRI DELIVERY OPENING', headBg: '#1f5fd6', text: 'Do not close in. Magnet due 18 January 2027.', border: '#1f5fd6' }, 6.75, 1.35, .135, 1.8, .9);
    k.wall('concreteRaw', [a, .5], [c, .5], GRADE - .1, .15, 1.0, { solid: true });
  });
}

// ---- main entrance and ambulance bay -------------------------------------------
function entrance(kits) {
  const [k, G] = kits;
  on(kits, 'S', 0, () => {
    // parked-open sliding leaves behind fixed sidelites, header with operator, threshold ramp
    for (const [a, c] of [[ENTRY[0], DOORS[0]], [DOORS[1], ENTRY[1]]]) { pane(G, a + .05, c - .05, .1, 2.35, .24, 0); inner(k, 'glass', a, c, .05, 2.4, .235); k.boxMM('metal', a, 0, .17, c, .1, .26, { ...N, color: C.slate }); k.boxMM('metal', a, 1.02, .24, c, 1.07, .27, { ...N, color: C.slate }); k.collider((a + c) / 2, 0, .2, c - a, 2.95, .16, { tag: 'facade' }); }
    for (const [p, q] of [[44.5, 46.0]]) { inner(k, 'glass', p, q, .06, 2.34, .07); for (const u of [p, q]) k.boxMM('metal', u - .03, .02, .05, u + .03, 2.38, .09, { ...N, color: C.slate }); for (const y of [.02, 2.3]) k.boxMM('metal', p, y, .05, q, y + .08, .09, { ...N, color: C.slate }); }
    for (const u of [...ENTRY, ...DOORS]) k.boxMM('metal', u - .04, 0, .1, u + .04, 2.95, .3, { ...N, color: C.slate }); k.boxMM('metal', 40.5, 2.38, .04, 46.5, 2.62, .32, { ...N, color: C.slate, solid: true }); pane(G, 40.55, 46.45, 2.64, 2.92, .24, 0); k.box('metal', 42.9, 2.44, .325, .16, .07, .03, { ...N, color: '#15181a' });
    k.boxMM('concreteRaw', 40.5, GRADE - .3, 0, 46.5, .005, .36, { solid: true, surface: 'concrete' }); k.box('concreteRaw', 43.5, GRADE - .09, 1.05, 6, .12, 1.5, { rx: .1, solid: true, surface: 'concrete' });
    // canopy: two columns, edge beam, timber soffit, ply protection on top while units are being set above
    for (const u of [40.2, 46.8]) { k.cyl('metal', u, GRADE, 3.05, .09, 3.45, { color: C.slate, solid: true, seg: 14 }); k.cyl('metal', u, GRADE, 3.05, .2, .02, { ...N, color: C.slate, seg: 14 }); k.bar('metal', [u, 3.3, .3], [u, 3.3, 3.5], .12, .2, { color: C.slate }); }
    k.boxMM('ply', 39.2, 3.2, .3, 47.8, 3.23, 3.55, { cast: true, color: '#e8b98a' }); for (const [a, b, c, d] of [[39.1, 3.5, 47.9, 3.6], [39.1, .3, 39.2, 3.5], [47.8, .3, 47.9, 3.5]]) k.boxMM('metal', a, 3.16, b, c, 3.56, d, { color: C.fin }); k.boxMM('ply', 39.2, 3.5, .3, 47.8, 3.53, 3.5, { solid: true });
    k.sign({ text: 'MAIN ENTRANCE', bg: C.fin, fg: '#27313a', px: 110 }, 43.5, 3.36, 3.606, 3.6, .3); for (const u of [41.2, 43.5, 45.8]) { k.cyl('emissive', u, 3.19, 1.9, .07, .012, { ...N, color: '#fff3dc', seg: 12 }); } k.light(43.5, 2.9, 1.9, { intensity: 10, range: 9, color: '#fff0d8' });
  });
}
function entranceDetail(k) {
  on(k, 'S', 0, () => {
    k.boxMM('ply', 41.5, .006, -2.4, 44.3, .018, .2, N); k.sign({ head: 'SITE ACCESS', headBg: '#1f5fd6', text: 'Hard hat, vest, glasses and boots past this point. Report to the gate first.', border: '#1f5fd6' }, 45.3, 1.55, .27, .9, .7);
    for (const u of [40.95, 46.1]) k.sign({ text: 'GLASS', bg: '#ffffff', fg: '#c8102e' }, u, 1.9, .268, .2, .07); k.boxMM('metal', 42.6, 3.53, .5, 44.4, 3.6, 3.3, { ...N, color: '#c9a36a' });
  });
}
function ambulanceBay(k) {
  on(k, 'W', 0, () => {
    const [a, c] = AMB, mid = (a + c) / 2; k.boxMM('concreteRaw', mid - 6.8, GRADE - .35, .16, mid + 6.8, -.03, 6.1, { solid: true, surface: 'concrete' }); k.boxMM('concreteRaw', a, GRADE - .35, 0, c, .003, .2, { solid: true, surface: 'concrete' }); for (const u of [mid - 6.6, mid + 6.6]) k.boxMM('metal', u - .05, -.028, .3, u + .05, -.024, 6, { ...N, color: '#f0c419' });
    // doors: two sliding leaves parked open against the wall
    k.boxMM('metal', a, 2.4, -.15, c, 2.95, .14, { ...N, color: C.slate, solid: true }); for (const u of [a - .02, c + .02]) k.boxMM('metal', u - .05, 0, -.15, u + .05, 2.95, .18, { ...N, color: C.slate }); for (const [p, q] of [[a - 1.42, a - .06], [c + .06, c + 1.42]]) { k.boxMM('glass', p, .06, .19, q, 2.32, .2, N); for (const y of [0, 1.0, 2.3]) k.boxMM('metal', p, y, .18, q, y + .08, .215, { ...N, color: C.frame }); for (const u of [p, q - .06]) k.boxMM('metal', u, 0, .18, u + .06, 2.38, .215, { ...N, color: C.frame }); }
    for (const u of [mid - 5.7, mid + 5.7]) { k.box('metal', u, -.03, 5.4, .22, 3.95, .22, { color: C.slate, solid: true }); k.boxMM('metal', u - .1, 3.9, .16, u + .1, 4.3, 5.9, { color: C.slate }); }
    k.boxMM('metal', mid - 6.4, 3.92, .16, mid + 6.4, 3.95, 5.9, { color: '#f2f2ee', solid: true }); for (const [p, q, r, s] of [[mid - 6.5, 5.85, mid + 6.5, 5.95], [mid - 6.5, .16, mid - 6.4, 5.9], [mid + 6.4, .16, mid + 6.5, 5.9]]) k.boxMM('metal', p, 3.86, q, r, 4.46, s, { color: C.red });
    k.sign({ text: 'EMERGENCY', bg: C.red, fg: '#ffffff', px: 100 }, mid, 4.16, 5.957, 4.2, .5); for (const [u, r] of [[mid + 6.507, Math.PI / 2], [mid - 6.507, -Math.PI / 2]]) k.sign({ text: 'EMERGENCY', bg: C.red, fg: '#ffffff', px: 100 }, u, 4.16, 3.1, 4.2, .5, { ry: r }); k.decal({ text: 'AMBULANCE ONLY', fg: '#f0c419', px: 70 }, mid, -.03, 3.6, 5, .9);
    for (const u of [a - .9, a - .15, c + .15, c + .9]) { k.cyl('metal', u, -.03, .85, .08, 1.0, { color: C.yellow, solid: true, seg: 10 }); k.cyl('metal', u, .65, .85, .082, .1, { ...N, color: '#ffffff', seg: 10 }); } for (const u of [mid - 3.8, mid, mid + 3.8]) { k.box('emissive', u, 3.9, 3.1, 1.2, .02, .16, { ...N, color: '#fff3dc' }); } k.light(mid, 3.6, 3, { intensity: 14, range: 12 });
  });
}

// ---- Level 3 and Level 4 ---------------------------------------------------------
const L3_SOUTH = 28.5, L4_SOUTH = [33, 40.5], L4_EAST = 27;
function levelThree(kits) {
  const [k] = kits, id = 'l3', y = Y(id); corners(k, id, [CORNER.nw, CORNER.ne, CORNER.se]);
  curtainWall(kits, 'S', id, L3_SOUTH, 54.6); curtainWall(kits, 'E', id, LO, 36.6); rainscreen(kits, 'N', id, LO, 54.6, { wall: false }); rainscreen(kits, 'W', id, LO, 36.6, { wall: false });
  for (const [s, b] of [['N', 54.5], ['W', 36.5]]) on(k, s, y, () => k.collider((b - .5) / 2, 0, .02, b + .5, F2F, .24, { tag: 'facade' }));
  on(k, 'S', y, () => {
    timberGuard(k, [-.42, -.3], [14.9, -.3], 0); timberGuard(k, [19.1, -.3], [L3_SOUTH - .06, -.3], 0);
    // weather tarps lashed to the slab edge above; two bays are open where units go in next
    const T = [[-.4, 3.4, '#2f6fae', 3.5], [3.2, 7.4, '#2f6fae', 3.3], [7.6, 11.2, '#e8ecec', 2.2], [11.3, 14.8, '#e07a2a', 3.4], [19.3, 23.2, '#2f6fae', 3.4], [23.4, 26.6, '#e8ecec', 1.3]]; for (const [a, c, color, h] of T) tarp(k, a, c, 4.32, h, .05, color);
    k.sign({ head: 'DANGER', text: 'Open edge. Tie off before removing guardrail.', border: C.red }, 10, .78, -.33, .7, .46, { ry: Math.PI });
  });
}
// Hanging sheet with folds, lashed along the top; bottom corners pulled in
function tarp(k, u0, u1, yTop, h, d, color) {
  const w = u1 - u0, nx = Math.max(4, Math.round(w * 1.8)), ny = 5, P = [], U = [], I = [], ph = k.rand() * 6; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = i / nx, v = j / ny, sag = Math.abs(Math.sin(a * Math.PI * Math.round(w / .9))) * .05 * (1 - v) * (j ? .4 : 1); P.push(u0 + a * w + (a < .5 ? 1 : -1) * .1 * v * v * Math.abs(a - .5) * 2, yTop - sag - v * h - (j === ny ? .06 * Math.sin(a * 7 + ph) : 0), d + .05 * v * Math.sin(a * w * 5.2 + ph) + .16 * Math.sin(v * Math.PI) * Math.sin(a * Math.PI) + .03 * Math.sin(a * 23 + v * 4)); U.push(a * w, v * h); if (i && j) { const q = j * (nx + 1) + i; I.push(q - nx - 2, q - 1, q, q - nx - 2, q, q - nx - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); k.geo('tarp', g, 0, 0, 0, { color, cast: true });
  for (let i = 0; i <= 4; i++) k.pipe('metal', [u0 + w * i / 4, yTop, d], [u0 + w * i / 4, yTop + .16, .02], .006, { ...N, seg: 4, color: '#e9e4d4' });
}
function levelFour(kits) {
  const [k] = kits, id = 'l4', y = Y(id), access = [46.5, 48];
  curtainWall(kits, 'S', id, ...L4_SOUTH); curtainWall(kits, 'E', id, L4_EAST, 36.6); corners(k, id, [CORNER.ne]);
  // back-up wall skin on the north and west: membrane, then taped boards, then boards only, then bare studs
  const skin = (s, stages) => on(k, s, y, () => {
    for (const [a, c, kind] of stages) {
      const ops = windows(a, c).map(([p, q]) => ({ at: (p + q) / 2 - a, w: 3, h: WIN.head - WIN.sill, sill: WIN.sill })).concat(s === 'N' && a <= access[0] && c >= access[1] ? [{ at: (access[0] + access[1]) / 2 - a, w: 1.5, h: 2.3 }] : []); if (kind === 'studs') continue;
      k.wall('sheathing', [a, .009], [c, .009], 0, F2F - SLAB, .016, { solid: false, cast: true, openings: ops });
      if (kind === 'taped') for (let v = 1.22; v < 4; v += 1.22) for (const [p, q] of gapsOf(a, c, ops.filter((o) => v > (o.sill || 0) && v < (o.sill || 0) + o.h).map((o) => [a + o.at - o.w / 2, a + o.at + o.w / 2]))) patch(k, 'metal', (p + q) / 2, v - .05, q - p, .1, .0185, '#2d333a');
      if (kind === 'membrane') { let v = 0, n = 0; while (v < F2F - SLAB - .01) { const h = Math.min(.92, F2F - SLAB - v), col = ['#2f6699', '#2a5e90', '#346da2'][n % 3]; const edges = [...new Set([v, v + h, ...ops.flatMap((o) => [o.sill || 0, (o.sill || 0) + o.h])])].filter((e) => e >= v && e <= v + h).sort((p, q) => p - q); for (let e = 0; e < edges.length - 1; e++) { const m = (edges[e] + edges[e + 1]) / 2; for (const [p, q] of gapsOf(a, c, ops.filter((o) => m > (o.sill || 0) && m < (o.sill || 0) + o.h).map((o) => [a + o.at - o.w / 2, a + o.at + o.w / 2]))) patch(k, 'metal', (p + q) / 2, edges[e], q - p, edges[e + 1] - edges[e], .019 + n % 2 * .002, col); } v += h; n++; }
        for (const o of ops) { const u = a + o.at, s0 = o.sill || 0; for (const e of [-1, 1]) k.boxMM('metal', u + e * o.w / 2 - .01, s0, -.12, u + e * o.w / 2 + .01, s0 + o.h, .024, { ...N, color: '#24507a' }); if (s0) k.boxMM('metal', u - o.w / 2, s0 - .01, -.12, u + o.w / 2, s0 + .01, .024, { ...N, color: '#24507a' }); } }
    }
  });
  skin('N', [[LO, 9, 'studs'], [9, 22.5, 'boards'], [22.5, 36, 'taped'], [36, 54.6, 'membrane']]); skin('W', [[LO, 13.5, 'membrane'], [13.5, 22.5, 'taped'], [22.5, 31.5, 'boards'], [31.5, 36.6, 'studs']]);
  on(k, 'N', y, () => { for (const [a, c] of [[LO, access[0]], [access[1], 54.6]]) k.collider((a + c) / 2, 0, -.07, c - a, F2F, .18, { tag: 'facade' }); });
  on(k, 'W', y, () => k.collider(18, 0, -.07, 37.2, F2F, .18, { tag: 'facade' }));
  on(k, 'E', y, () => { timberGuard(k, [-.42, -.3], [L4_EAST - .06, -.3], 0); net(k, -.4, L4_EAST, .15, 1.2, -.22); });
  on(k, 'S', y, () => { timberGuard(k, [-.42, -.3], [14.9, -.3], 0); timberGuard(k, [19.1, -.3], [30, -.3], 0); timberGuard(k, [L4_SOUTH[1] + .06, -.3], [54.4, -.3], 0); k.collider(31.5, 0, -.08, 3.1, 1.6, .1, { tag: 'facade' }); net(k, 40.6, 54.4, .15, 1.2, -.22); });
}
const gapsOf = (a, c, cut) => { let s = [[a, c]]; for (const [p, q] of cut) s = s.flatMap(([m, n]) => (q <= m || p >= n ? [[m, n]] : [[m, p], [q, n]].filter(([i, j]) => j - i > .02))); return s; };
const net = (k, u0, u1, y0, y1, d) => k.quad('debrisNet', [u0, y0, d], [u1, y0, d], [u1, y1, d], [u0, y1, d], { cast: false });

// Studs, tracks and sill guards behind the north and west walls. Seen from inside, and through the rough openings on Level 4.
function backup(k, id) {
  const y = Y(id), h = F2F - SLAB, st = { cast: false, skip: '+y-y' };
  for (const [s, end] of [['N', 54.5], ['W', 36.5]]) on(k, s, y, () => {
    const win = windows(LO, 54.6).filter(([, c]) => c < end), door = id === 'l4' && s === 'N' ? [46.5, 48] : null, open = (u) => win.find(([a, c]) => u > a + .03 && u < c - .03);
    for (const v of [0, h - .04]) k.boxMM('stud', -.5, v, -.15, end, v + .04, -.005, { ...N, skip: '+x-x' });
    for (let u = -.45; u < end; u += .4) { if (door && u > door[0] && u < door[1]) { k.boxMM('stud', u - .02, 2.34, -.148, u + .02, h, -.008, st); continue; } if (open(u)) { k.boxMM('stud', u - .02, .04, -.148, u + .02, WIN.sill, -.008, st); k.boxMM('stud', u - .02, WIN.head, -.148, u + .02, h, -.008, st); } else k.boxMM('stud', u - .02, .04, -.148, u + .02, h, -.008, st); }
    for (const [a, c] of win) { for (const u of [a, c]) k.boxMM('stud', u - .045, .04, -.15, u + .045, h, -.006, st); for (const v of [WIN.sill - .04, WIN.head]) k.boxMM('stud', a, v, -.15, c, v + .04, -.005, { ...N, skip: '+x-x' }); if (id === 'l4') { k.boxMM('lumber', a - .1, 1.06, -.19, c + .1, 1.15, -.152, N); } }
    if (door) { for (const u of door) k.boxMM('stud', u - .045, .04, -.15, u + .045, h, -.006, st); k.boxMM('stud', door[0], 2.3, -.15, door[1], 2.34, -.005, N); }
    // inside face of the boards
    if (id === 'l3') { let p = -.5; for (const [a, c] of [...win, [end, end]]) { if (a > p) inner(k, 'sheathing', p, a, 0, h, -.004, '#cfc9b8'); if (c > a) { inner(k, 'sheathing', a, c, 0, WIN.sill, -.004, '#cfc9b8'); inner(k, 'sheathing', a, c, WIN.head, h, -.004, '#cfc9b8'); } p = c; } }
  });
  if (id === 'l3') { glassDamage(k); on(k, 'S', y, () => { for (let u = 29.25; u < 54; u += 1.5) k.sign({ head: 'UNIT L3-S' + String(Math.round((u - .75) / 1.5) + 1).padStart(2, '0'), headBg: '#27313a', headH: .5, text: 'Clearline Glazing' }, u + .48, 2.7, .23, .24, .12, { ry: Math.PI }); }); }
}
// Cracks running from a chipped lower corner, held with tape until the unit is changed
function glassDamage(k) {
  on(k, 'S', Y('l3'), () => {
    const o = [30.13, .86], d = .232; const rays = [[1.0, .95], [.72, 1.55], [.28, 1.72], [1.25, .35], [.95, .06]]; for (const [du, dv] of rays) { let p = [o[0], o[1]]; for (let i = 1; i <= 4; i++) { const f = i / 4, q = [o[0] + du * f + (k.rand() - .5) * .09, o[1] + dv * f + (k.rand() - .5) * .09]; k.pipe('metal', [p[0], p[1], d], [q[0], q[1], d], .0035, { ...N, seg: 4, color: '#ffffff' }); p = q; } }
    for (const f of [.35, .62]) { let p = null; for (const [du, dv] of rays) { const q = [o[0] + du * f, o[1] + dv * f]; if (p) k.pipe('metal', [p[0], p[1], d], [q[0], q[1], d], .0025, { ...N, seg: 4, color: '#f2f6f6' }); p = q; } }
    for (const [u, v, r] of [[30.55, 1.35, .5], [30.75, 1.9, -.6]]) k.at(u, v, d - .003, 0, () => k.quad('metal', [-.32 * Math.cos(r) + .02 * Math.sin(r), -.32 * Math.sin(r) - .02 * Math.cos(r), 0], [-.32 * Math.cos(r) - .02 * Math.sin(r), -.32 * Math.sin(r) + .02 * Math.cos(r), 0], [.32 * Math.cos(r) - .02 * Math.sin(r), .32 * Math.sin(r) + .02 * Math.cos(r), 0], [.32 * Math.cos(r) + .02 * Math.sin(r), .32 * Math.sin(r) - .02 * Math.cos(r), 0], { ...N, color: '#2f6fae' }));
  });
}
// Bracket, two bolts and a yellow witness line at every unit joint; plain cast-in plates where the brackets are not on yet
function anchors(k, id) {
  const y = Y(id), bracket = (u, bad) => {
    k.boxMM('metal', u - .15, .001, -.26, u + .15, .008, -.02, { ...N, color: '#6e7478', skip: '-y' }); k.boxMM('metal', u - .07, .008, -.2, u + .07, .022, .1, { ...N, color: '#e3e6e7' }); k.boxMM('metal', u - .07, .022, .07, u + .07, .16, .1, { ...N, color: '#e3e6e7' }); k.boxMM('metal', u - .012, .022, -.1, u + .012, .11, .07, { ...N, color: '#d3d7d8' });
    for (const e of [-.045, .045]) { const up = bad && e > 0 ? .028 : 0; k.cyl('metal', u + e, .022, -.15, .026, .005, { ...N, seg: 8, color: '#a9afb3' }); k.cyl('metal', u + e, .027 + up, -.15, .019, .018, { ...N, seg: 6, color: '#8a7a3e' }); k.cyl('metal', u + e, .027, -.15, .009, .05 + up, { ...N, seg: 6, color: '#8a8f92' }); if (!bad) { k.boxMM('metal', u + e - .007, .023, -.21, u + e + .007, .0265, -.12, { ...N, color: '#ffd400' }); k.boxMM('metal', u + e - .007, .044, -.171, u + e + .007, .0475, -.129, { ...N, color: '#ffd400' }); } }
  };
  for (const s of ['S', 'E']) on(k, s, y, () => { for (let u = 0; u <= SIDES[s].len; u += MOD) { if (s === 'S' && u >= HOIST[0] - .1 && u <= HOIST[1] + .1) continue; const fixed = id === 'l4' || (s === 'S' ? u >= L4_SOUTH[0] - 1.6 && u <= L4_SOUTH[1] : u >= L4_EAST); if (fixed) bracket(u, id === 'l4' && s === 'S' && u === 12); else k.boxMM('metal', u - .15, .001, -.3, u + .15, .006, -.06, { ...N, color: '#7c6a5c', skip: '-y' }); } });
}
// Warning line and tie-off points round the bay where the unit is being landed
function settingArea(k) {
  const y = Y('l4'), posts = [[29.7, 36.1], [29.7, 34.1], [32.25, 34.1], [34.9, 34.1], [34.9, 36.1]];
  posts.forEach(([x, z], i) => {
    k.cyl('metal', x, y, z, .16, .03, { ...N, seg: 10, color: '#3a3c40' }); k.cyl('metal', x, y, z, .018, 1.02, { ...N, seg: 6, color: C.orange }); if (!i) return; const [px, pz] = posts[i - 1], L = Math.hypot(x - px, z - pz); k.bar('metal', [px, y + .98, pz], [x, y + .98, z], .008, .008, { ...N, color: '#e9e4d4' });
    for (let f = .25; f < L; f += .45) { const a = f / L, fx = px + (x - px) * a, fz = pz + (z - pz) * a, ux = (x - px) / L * .07, uz = (z - pz) / L * .07; k.quad('tarp', [fx - ux, y + .97, fz - uz], [fx + ux, y + .97, fz + uz], [fx + ux * .2, y + .74, fz + uz * .2], [fx - ux * .2, y + .74, fz - uz * .2], { ...N, color: i % 2 ? '#ff5a1a' : '#ffd400' }); }
    k.collider((x + px) / 2, y, (z + pz) / 2, Math.abs(x - px) + .06, 1.05, Math.abs(z - pz) + .06, { tag: 'warning-line' });
  });
  k.sign({ head: 'CONTROLLED AREA', headBg: '#ff7a1a', text: 'Unit setting in progress. Glaziers only, tied off.', border: '#ff7a1a' }, 33.5, y + .72, 34.07, .7, .44, { ry: Math.PI });
  for (const [x, tx, tz] of [[27.32, 31.3, 35.62], [35.68, 33.3, 35.62]]) { k.box('metal', x, y + 2.3, 36, .05, .1, .1, { ...N, color: C.yellow }); k.tube('metal', [[x, y + 2.3, 36], [(x + tx) / 2, y + 1.75, 35.85], [tx, y + 1.34, tz]], .008, { ...N, bend: .5, color: '#e0442a' }); }
  for (const [x, z, r] of [[30.3, 34.7, .3], [30.6, 34.5, -.4]]) k.at(x, y, z, r, () => { k.box('metal', 0, .02, 0, .5, .05, .09, { ...N, color: '#2b2d30' }); for (const u of [-.17, .17]) k.cyl('metal', u, 0, 0, .08, .025, { ...N, seg: 10, color: '#1b1c1e' }); }); // suction lifters
}
function looseItems(k) {
  on(k, 'E', Y('l5'), () => {
    for (let i = 0; i < 16; i++) k.cyl('metal', 12.3 + k.rand() * 1.8, .012, -.32 - k.rand() * .35, .011, .09, { ...N, seg: 6, rz: Math.PI / 2, ry: k.rand() * 3, color: '#8f8468' }); k.box('ply', 13.6, 0, -.7, .7, .04, .3, { ...N, ry: .4 }); k.box('lumber', 12.6, 0, -.55, .55, .04, .09, { ...N, ry: -.25 }); k.box('lumber', 12.9, .04, -.62, .4, .04, .09, { ...N, ry: .5 }); k.cyl('metal', 13.0, 0, -.95, .14, .3, { ...N, r2: .16, seg: 12, color: '#e8e4da', open: true });
  });
}

// ---- open edges on Levels 5 and 6 -------------------------------------------------
// Clamped steel posts with mesh panels. Runs are [side, u0, u1]; gaps are the hoist landing, the scaffold access and the formwork deck.
const ACCESS = [46.5, 47.7], STRIPPED = 20.4; // STRIPPED = centre of the Level 6 west bay with its panel removed
function openEdge(k, id, sim) {
  const y = Y(id), six = id === 'l6', cut = sim.structure?.L6_POUR_BREAK ?? 33.6;
  const runs = six ? [['S', -.42, 14.9], ['S', 19.1, cut - .1], ['N', 54 - cut + .1, ACCESS[0]], ['N', ACCESS[1], 54.42], ['W', -.42, 36.42]] : [['S', -.42, 14.9], ['S', 19.1, 54.42], ['N', -.42, ACCESS[0]], ['N', ACCESS[1], 54.42], ['E', -.42, 36.42], ['W', -.42, 36.42]];
  for (const [s, a, c] of runs) on(k, s, y, () => {
    const n = Math.max(1, Math.round((c - a) / 2.4)), w = (c - a) / n;
    for (let i = 0; i <= n; i++) { const u = a + w * i; k.box('metal', u, 0, -.12, .05, 1.2, .04, { ...N, color: C.orange, skip: '-y' }); k.boxMM('metal', u - .04, -.34, -.18, u + .04, .02, .03, { ...N, color: '#d8661a' }); }
    for (let i = 0; i < n; i++) {
      const p = a + w * i + .03, q = p + w - .06, m = (p + q) / 2, noToe = id === 'l5' && s === 'E' && m > 12 && m < 14.4, stripped = six && s === 'W' && Math.abs(m - STRIPPED) < 1.2;
      k.boxMM('metal', p, 1.06, -.09, q, 1.1, -.06, { ...N, color: C.orange, skip: '+x-x' }); k.collider(m, stripped ? .95 : 0, -.1, w + .02, stripped ? .2 : 1.15, .08, { tag: 'guardrail' }); if (stripped) continue;
      k.boxMM('metal', p, .53, -.085, q, .56, -.065, { ...N, color: C.orange, skip: '+x-x' }); k.quad('chainlink', [p, .1, -.075], [q, .1, -.075], [q, 1.08, -.075], [p, 1.08, -.075], { ...N, color: '#ffb27a' }); if (!noToe) k.boxMM('metal', p, .01, -.09, q, .16, -.06, { ...N, color: C.yellow, skip: '+x-x' });
    }
    // netting: slab to slab on the two street sides of Level 5, rail height elsewhere
    const tall = !six && (s === 'E' || s === 'S'); if (tall) for (const [p, q] of gapsOf(a, c, s === 'S' ? [[10.4, 14.9], [19, 36]] : [[21.6, 24]])) netWall(k, p, q); else for (const [p, q] of gapsOf(a, c, six && s === 'W' ? [[STRIPPED - 1.2, STRIPPED + 1.2]] : [])) net(k, p, q, .1, 1.12, -.05);
    for (let u = a + 3.2; u < c - 1; u += 9) if (!six || s !== 'W' || Math.abs(u - STRIPPED) > 1.6) k.sign({ head: 'DANGER', text: 'Open edge. Do not remove or climb the barrier.', border: C.red }, u, .8, -.13, .62, .4, { ry: Math.PI });
  });
}
// Full height debris netting, tied top and bottom, bellying out a little in every bay
function netWall(k, u0, u1) {
  const n = Math.max(1, Math.round((u1 - u0) / 2.4)), w = (u1 - u0) / n, d = .06, P = [], U = [], I = [], T = [], fade = Array.from({ length: n }, () => .62 + k.rand() * .38); const cols = n * 2, prof = [[-.25, 0], [1.1, .5], [2.8, 1], [4.24, 0]];
  for (let i = 0; i <= cols; i++) for (const [v, b] of prof) { P.push(u0 + w * i / 2, v, d + (i % 2 ? .13 : .03) * b); U.push(w * i / 2, v); const f = fade[Math.min(n - 1, i >> 1)] * (i % 2 ? 1 : .82); T.push(f, f, f); } for (let i = 0; i < cols; i++) for (let j = 0; j < 3; j++) { const q = i * 4 + j; I.push(q, q + 4, q + 5, q, q + 5, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(T, 3)); g.setIndex(I); g.computeVertexNormals(); k.geo('debrisNet', g, 0, 0, 0, N);
  for (const v of [-.25, 4.22]) k.boxMM('metal', u0, v - .015, d - .015, u1, v + .015, d + .015, { ...N, color: '#26402c', skip: '+x-x' });
}

// ---- hoist landings ------------------------------------------------------------------
function landings(k, sim) {
  for (const id of ['l1', 'l2', 'l3', 'l4', 'l5', 'l6']) {
    const y = Y(id), name = LEVELS[id].name.toUpperCase(), [a, c] = HOIST;
    on(k, 'S', y, () => {
      k.boxMM('metal', a + .05, -.02, -.5, c - .05, .012, .29, { color: '#9aa0a3', solid: true, surface: 'metal' }); for (const u of [a + .5, c - .5, 17]) k.boxMM('metal', u - .05, -.28, -.05, u + .05, -.02, .27, { ...N, color: '#d8661a' });
      for (const u of [a, c]) { k.box('metal', u, -.02, .06, .1, 2.42, .1, { color: C.orange, solid: true }); k.box('metal', u, -.02, GATE_D, .07, id === 'l6' ? 4.25 : 4.2, .07, { color: C.yellow }); k.quad('chainlink', [u, 0, -1.1], [u, 0, .06], [u, 1.95, .06], [u, 1.95, -1.1], N); k.box('metal', u, 0, -1.1, .05, 2.0, .05, { ...N, color: C.orange }); for (const v of [.02, .95, 1.95]) k.boxMM('metal', u - .02, v, -1.1, u + .02, v + .04, .06, { ...N, color: C.orange }); k.collider(u, 0, -.52, .06, 1.95, 1.2, { tag: 'guardrail' }); }
      k.boxMM('metal', a - .05, 2.3, .01, c + .05, 2.4, .11, { color: C.orange }); k.boxMM('metal', a - .03, 4.14, GATE_D - .03, c + .03, 4.2, GATE_D + .03, { ...N, color: C.yellow }); k.boxMM('metal', a, 2.4, .05, c, 2.95, .07, { ...N, color: '#f4f3ee' });
      for (const f of [0, 1]) k.sign({ text: `HOIST LANDING   ${name}`, bg: '#1d1e20', fg: '#ffd400', px: 110 }, 17, 2.675, f ? .076 : .044, 3.7, .42, { ry: f ? 0 : Math.PI });
      k.sign({ head: 'KEEP GATE CLOSED', headBg: C.red, text: 'Gate opens only when the car is level. Stay 2 m back while you wait. Maximum 20 people or 2,700 kg.', border: C.red }, a - .0, 1.45, -.56, .8, .62, { ry: Math.PI / 2 });
      // call station
      k.box('metal', c - .06, 1.15, -.56, .08, .3, .2, { ...N, color: C.yellow }); k.cyl('metal', c - .1, 1.36, -.56, .03, .03, { ...N, rz: Math.PI / 2, seg: 10, color: '#d5281e' }); k.cyl('metal', c - .1, 1.24, -.56, .03, .03, { ...N, rz: Math.PI / 2, seg: 10, color: '#2f9a4a' });
    });
    const at = world('S', 17, y + 1.15, -.35); k.interact({ id: 'fac-gate-' + id, at, r: 2.3, label: 'Hoist gate', icon: 'hand', use: () => useGate(sim, id) });
  }
}
// One counterweighted mesh gate per landing, instanced. It lifts straight up in the post guides, so it never swings into the
// walkway or the column at grid 3/E that stands beside the opening.
function buildGates(sim, zone) {
  const k = batched(new sim.Kit(sim, { noPhysics: true, chunk: EVERYWHERE }), false), w = 3.86, o = { ...N, color: C.yellow }; for (const y of [.06, .95, 1.86]) k.boxMM('metal', -w / 2, y, -.02, w / 2, y + .05, .02, o); for (let i = 0; i <= 4; i++) { const u = -w / 2 + .025 + (w - .05) * i / 4; k.boxMM('metal', u - .02, .06, -.02, u + .02, 1.91, .02, o); } for (const e of [-1, 1]) k.bar('metal', [e * (w / 2 - .06), .1, 0], [0, .93, 0], .02, .03, o); k.quad('chainlink', [-w / 2, .08, 0], [w / 2, .08, 0], [w / 2, 1.88, 0], [-w / 2, 1.88, 0], N); k.box('metal', 0, .9, -.05, .3, .16, .05, { ...N, color: '#c8102e' });
  const ids = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6'], meshes = k.group().children.map((m) => { const im = new THREE.InstancedMesh(m.geometry, m.material, ids.length); im.name = 'facade-gates'; im.receiveShadow = true; im.frustumCulled = false; zone.extra.push(im); return im; });
  ids.forEach((id, i) => sim.facade.gates.set(id, { id, i, y: Y(id), k: 0, want: 0, shown: -1, car: false, collider: null })); return { meshes, t: 0 };
}
const gM = new THREE.Matrix4(), GATE_D = .16, LIFT = 2.15, DOWN = { x: 0, y: -1, z: 0 }, probe = { x: 17, y: 0, z: 38.4 };
function updateGates(dt, sim) {
  if (!F.gates) return; const scan = (F.gates.t += dt) > .3; if (scan) F.gates.t = 0;
  for (const g of sim.facade.gates.values()) {
    if (scan) { // a hoist car is "at the landing" when its floor is level with the slab
      probe.y = g.y + .7; const h = sim.physics.ray(probe, DOWN, .95, { groups: sim.physics.GROUPS.solidRay }), car = !!h && !!h.info.kinematic && Math.abs(h.point.y - g.y) < .16; if (car !== g.car) { g.car = car; g.want = car ? 1 : 0; }
    }
    g.k += Math.sign(g.want - g.k) * Math.min(Math.abs(g.want - g.k), dt * .8);
    if (g.k < .7 && !g.collider) g.collider = sim.physics.box(17, g.y + .97, B[3] + GATE_D, 2, .97, .05, null, { tag: 'hoist-gate' }); else if (g.k >= .75 && g.collider) { sim.physics.remove(g.collider); g.collider = null; }
    if (g.k === g.shown) continue; g.shown = g.k; gM.makeTranslation(17, g.y + g.k * g.k * (3 - 2 * g.k) * LIFT, B[3] + GATE_D); for (const m of F.gates.meshes) { m.setMatrixAt(g.i, gM); m.instanceMatrix.needsUpdate = true; }
  }
}
function useGate(sim, id) {
  const g = sim.facade.gates.get(id); if (!g) return; sim.audio.play('gate');
  if (!g.car && !g.want) { sim.ui.toast?.('The gate is locked. It opens only when the hoist car is level with this landing.'); return; } g.want = g.want ? 0 : 1;
}

// ---- north scaffold --------------------------------------------------------------------
// Tube and coupler, 7 bays of 2.4 m, with an outboard stair tower so every lift can be walked to.
const SC = { u0: 34.8, bays: 7, bay: 2.4, in: .5, out: 1.7, decks: [2, 4.25, 6.5, 8.75, 11, 13.25, 15.5, 17.75, 20, 22.25] }; SC.u1 = SC.u0 + SC.bays * SC.bay;
const TW = { a: 39.6, a2: 40.75, b2: 43.25, b: 44.4, d0: 1.75, mid: 2.525, d1: 3.3 };
function scaffold(k) {
  const tube = (p, q, o = {}) => k.pipe('metal', p, q, .0242, { cast: true, seg: 6, color: C.galv, ...o }), top = SC.decks.at(-1), thin = { cast: false };
  on(k, 'N', 0, () => {
    const us = Array.from({ length: SC.bays + 1 }, (_, i) => SC.u0 + i * SC.bay);
    for (const u of us) { tube([u, GRADE + .05, SC.in], [u, top + .1, SC.in]); tube([u, GRADE + .05, SC.out], [u, top + 1.15, SC.out]); }
    SC.decks.forEach((y, i) => {
      for (const d of [SC.in, SC.out]) tube([SC.u0 - .12, y - .08, d], [SC.u1 + .12, y - .08, d], thin); for (const u of us) tube([u, y - .13, SC.in - .1], [u, y - .13, SC.out + .1], thin);
      const landA = i % 2 === 1, gap = landA ? [TW.a, TW.a2] : [TW.b2, TW.b];
      // five boards per deck, joints staggered so it reads as individual planks
      for (let b = 0; b < 5; b++) { const d = SC.in + .03 + b * .235, cut = SC.u0 + SC.bay * (2 + (b + i) % 3); for (const [p, q] of [[SC.u0 - .15, cut], [cut, cut + SC.bay * 2], [cut + SC.bay * 2, SC.u1 + .15]]) if (q - p > .1) k.boxMM('lumber', p + .01, y - .05, d, q - .01, y, d + .225, { cast: b === 2, color: ['#e9d9c0', '#d9c6a8', '#cdb896', '#f2e6d2'][(b * 3 + i + Math.round(p)) % 4], skip: '+x-x' }); }
      k.collider((SC.u0 + SC.u1) / 2, y - .06, (SC.in + SC.out) / 2, SC.u1 - SC.u0 + .3, .06, SC.out - SC.in + .1, { surface: 'wood', tag: 'scaffold' });
      // outer guard: top rail, mid rail, toe board, broken at the stair landing; end guards both ends
      for (const [p, q] of [[SC.u0, gap[0]], [gap[1], SC.u1]]) { for (const v of [1.06, .55]) tube([p, y + v, SC.out - .05], [q, y + v, SC.out - .05], thin); k.boxMM('lumber', p, y, SC.out - .03, q, y + .15, SC.out, { ...thin, skip: '+x-x' }); k.collider((p + q) / 2, y, SC.out, q - p, 1.12, .06, { tag: 'guardrail' }); }
      for (const u of [SC.u0 - .03, SC.u1 + .03]) { for (const v of [1.06, .55]) tube([u, y + v, SC.in - .05], [u, y + v, SC.out + .05], thin); k.boxMM('lumber', u - .015, y, SC.in, u + .015, y + .15, SC.out, thin); k.collider(u, y, 1.1, .06, 1.12, 1.3, { tag: 'guardrail' }); }
      // face bracing in alternate bays, ledger bracing at the ends
      const y0 = i ? SC.decks[i - 1] : GRADE + .1; for (let b = i % 2; b < SC.bays; b += 3) if (us[b + 1] <= TW.a + .1 || us[b] >= TW.b - .1) tube([us[b], y0, SC.out + .05], [us[b + 1], y - .1, SC.out + .05], thin); for (const u of [SC.u0, SC.u1]) tube([u, i % 2 ? y0 : y - .1, SC.in], [u, i % 2 ? y - .1 : y0, SC.out], thin);
    });
    // hop-up boards across the gap to the open floors, and the step over the unit heads at Level 4
    for (const [id, y] of [['l4', 13.25], ['l5', 17.75], ['l6', 22.25]]) { k.boxMM('lumber', ACCESS[0] - 1.4, y - .05, id === 'l4' ? .33 : .06, ACCESS[1] + 1.4, y, SC.in + .02, { solid: true, surface: 'wood' }); const u = (ACCESS[0] + ACCESS[1]) / 2 + (id === 'l4' ? .15 : 0); if (id === 'l4') { k.bar('ply', [u, y - .01, 1.2], [u, y + .39, .33], 1.2, .03, { solid: true, surface: 'wood' }); for (const e of [-.5, .5]) k.bar('lumber', [u + e, y + .02, .95], [u + e, y + .3, .36], .038, .089, N); k.boxMM('ply', u - .6, y + .39, -.02, u + .6, y + .42, .34, { solid: true, surface: 'wood' }); } else k.boxMM('ply', u - .5, y, -.02, u + .5, y + .13, .42, { solid: true, surface: 'wood' }); }
    // stair tower
    for (const u of [TW.a, TW.a2, TW.b2, TW.b]) { tube([u, GRADE + .05, TW.d1 + .03], [u, top + 1.15, TW.d1 + .03]); if (u !== TW.a && u !== TW.b) tube([u, GRADE + .05, SC.out], [u, top + 1.15, SC.out]); }
    let py = GRADE; SC.decks.forEach((y, i) => {
      const up = i % 2 === 0, d0 = up ? TW.d0 : TW.mid + .025, d1 = up ? TW.mid - .025 : TW.d1, dm = (d0 + d1) / 2, w = d1 - d0, ua = up ? TW.a2 : TW.b2, ub = up ? TW.b2 : TW.a2, rise = y - py, n = 10;
      for (let t = 1; t < n; t++) k.box('metal', ua + (ub - ua) * (t - .5) / n, py + rise * t / n - .03, dm, .23, .03, w - .06, { ...thin, color: '#c9cfd2' }); for (const d of [d0 + .02, d1 - .02]) { k.bar('metal', [ua, py - .06, d], [ub, y - .06, d], .03, .16, { cast: true, color: '#c9cfd2' }); for (const v of [.95, .5]) tube([ua, py + v, d], [ub, y + v, d], { ...thin, color: C.yellow }); }
      const L = Math.hypot(ub - ua, rise), ang = Math.atan2(rise, ub - ua); k.collider((ua + ub) / 2, (py + y) / 2 - .13, dm, L + .1, .1, w + .04, { rz: ang, surface: 'metal' });
      const [la, lb] = up ? [TW.b2, TW.b] : [TW.a, TW.a2]; k.boxMM('metal', la, y - .05, SC.out - .02, lb, y, TW.d1, { cast: true, color: '#aeb4b7', solid: true, surface: 'metal' });
      const end = up ? TW.b : TW.a; for (const v of [1.06, .55]) { tube([la, y + v, TW.d1], [lb, y + v, TW.d1], thin); tube([end, y + v, SC.out], [end, y + v, TW.d1], thin); } k.collider((la + lb) / 2, y, TW.d1 + .02, lb - la, 1.12, .06, { tag: 'guardrail' }); k.collider(end, y, (SC.out + TW.d1) / 2, .06, 1.12, TW.d1 - SC.out, { tag: 'guardrail' });
      py = y;
    });
    // the lane with no flight above the top landing, and full height side guards beside the flights
    for (const v of [1.06, .55]) tube([TW.a2, top + v, SC.out], [TW.a2, top + v, TW.mid], thin); k.collider(TW.a2, top, (SC.out + TW.mid) / 2, .06, 1.12, .8, { tag: 'guardrail' });
    for (const d of [SC.out + .02, TW.mid, TW.d1 + .03]) k.collider((TW.a2 + TW.b2) / 2, GRADE, d, TW.b2 - TW.a2 - .1, top + 1.3, .04, { tag: 'guardrail' });
    // netting and banner on the outer face
    for (let u = TW.b; u < SC.u1 - .1; u += SC.bay) for (const [y0, y1] of [[8.8, 13.2], [13.3, 17.7], [17.8, 23.3]]) k.quad('debrisNet', [u + .03, y0, SC.out + .09], [u + SC.bay - .03, y0, SC.out + .09], [u + SC.bay - .03, y1, SC.out + .09], [u + .03, y1, SC.out + .09], N);
    k.sign({ text: 'UPRIGHT ACCESS', bg: '#ff7a1a', fg: '#ffffff', px: 60 }, 48, 7.4, SC.out + .1, 5.6, .9);
  });
}
function scaffoldDetail(k) {
  on(k, 'N', 0, () => {
    const us = Array.from({ length: SC.bays + 1 }, (_, i) => SC.u0 + i * SC.bay), c = { ...N, color: '#8d8468' }, base = (u, d) => { k.box('lumber', u, GRADE - .01, d, .5, .045, .24, { ...N, color: '#d9c6a8' }); k.box('metal', u, GRADE + .035, d, .15, .008, .15, { ...N, color: '#8a8f92' }); k.cyl('metal', u, GRADE + .04, d, .018, .24, { ...N, seg: 6, color: '#6f757a' }); k.box('metal', u, GRADE + .2, d, .13, .03, .03, { ...N, color: '#d5281e' }); };
    for (const u of us) { base(u, SC.in); base(u, SC.out); } for (const u of [TW.a, TW.a2, TW.b2, TW.b]) base(u, TW.d1 + .03);
    for (const y of SC.decks) for (const u of us) for (const d of [SC.in, SC.out]) k.box('metal', u + .03, y - .15, d + .03, .085, .1, .085, { ...c, skip: '-y' });
    // ties back to the slab edges and through the window reveals
    for (const [y, d] of [[8.62, .1], [13.1, .1], [17.6, 0], [22.1, 0]]) for (let i = 0; i < us.length; i += 2) { const u = us[i] + .12; k.pipe('metal', [u, y, d], [u, y, SC.out + .1], .024, { ...N, color: C.galv, seg: 6 }); k.box('metal', u, y - .08, d, .16, .16, .02, { ...N, color: '#d8661a' }); }
    // tag at the stair foot
    const tag = { key: 'scaf-tag', px: 420, custom(g, W, H) {
      g.fillStyle = '#1f8f4a'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.fillRect(W * .07, H * .3, W * .86, H * .64); g.textAlign = 'center'; g.font = `800 ${H * .1}px Barlow, Arial`; g.fillText('SCAFFOLD', W / 2, H * .13); g.fillText('SAFE TO USE', W / 2, H * .25); g.fillStyle = '#15181a'; g.textAlign = 'left'; g.font = `700 ${H * .05}px Barlow, Arial`;
      [['No.', 'N-02   7 bays'], ['Duty', 'Medium'], ['Inspected', '21 SEP 2026'], ['Next due', '28 SEP 2026'], ['Signed', 'M. Silva']].forEach(([a, b], i) => { g.fillText(a, W * .1, H * (.39 + i * .115)); g.fillText(b, W * .43, H * (.39 + i * .115)); g.fillRect(W * .11, H * (.405 + i * .115), W * .78, 1.5); });
    } };
    k.sign(tag, 39.6, 1.3, TW.d1 + .09, .3, .42, {}); k.box('metal', 39.6, 1.08, TW.d1 + .068, .32, .44, .02, { ...N, color: '#15181a' }); k.sign({ head: 'SCAFFOLD ACCESS', headBg: '#1f5fd6', text: 'One person per flight. Do not remove ties, boards or guards.', border: '#1f5fd6' }, 44.4, 1.4, TW.d1 + .09, .55, .5);
    for (const [u, y, d] of [[50.4, 13.25, 1.3], [50.1, 13.25, 1.35]]) k.cyl('metal', u, y, d, .13, .26, { ...N, seg: 12, color: '#3a3c40' }); for (let i = 0; i < 3; i++) k.cyl('metal', 48.9 + i * .02, 13.39 + (i === 2 ? .22 : 0), 1.0 + (i % 2) * .26, .13, .92, { ...N, rz: Math.PI / 2, seg: 12, color: '#2f6699' }); // membrane rolls
  });
}

// ---- east mast climber -------------------------------------------------------------------
const MAST = { u0: 23, u1: 34, y: 12.2, d0: .5, d1: 1.72, md: 2.1, masts: [25.6, 31.4], top: 17.4 };
function mastClimber(k) {
  const o = { ...N, color: C.yellow }, t = (a, b, r = .02, x = {}) => k.pipe('metal', a, b, r, { ...o, seg: 4, ...x }), { u0, u1, y, d0, d1, md } = MAST;
  on(k, 'E', 0, () => {
    for (const m of MAST.masts) {
      k.box('concreteRaw', m, GRADE - .02, md, 1.5, .1, 1.5, { solid: true }); k.box('metal', m, GRADE + .08, md, 1.1, .24, 1.1, { color: '#3a3c40', solid: true }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { k.bar('metal', [m + a * .4, GRADE + .2, md + b * .4], [m + a * 1.0, GRADE + .2, md + b * 1.0], .08, .08, o); k.cyl('metal', m + a * 1.0, GRADE, md + b * 1.0, .09, .22, { ...N, seg: 8, color: '#55595c' }); }
      const q = .19, P = [[-q, -q], [q, -q], [q, q], [-q, q]]; for (const [a, b] of P) t([m + a, GRADE + .3, md + b], [m + a, MAST.top, md + b], .025, { cast: true }); let n = 0; for (let v = GRADE + .3; v < MAST.top - .1; v += .75, n++) for (let i = 0; i < 4; i++) { const [a, b] = P[i], [c, d] = P[(i + 1) % 4]; t([m + a, v, md + b], [m + c, v + ((n + i) % 2 ? .75 : 0), md + d], .012); if ((n + i) % 2) t([m + a, v, md + b], [m + c, v, md + d], .012); }
      for (const v of [4.4, 8.9, 13.4]) for (const a of [-1, 1]) t([m + a * q, v, md - q], [m + a * .7, v, .1], .024, { color: C.galv }); k.box('metal', m, y - .55, md, .62, 1.25, .62, { color: '#e8a21a', solid: true }); k.box('metal', m + .5, y - .3, md + .1, .36, .5, .4, { ...N, color: '#3a3c40' });
    }
    // platform: truss below, planked deck, guard on three sides, low guard on the wall side
    k.boxMM('metal', u0, y - .06, d0, u1, y, d1, { color: '#b9bfc3', solid: true, surface: 'metal' }); for (const d of [d0 + .1, d1 - .1]) { t([u0, y - .5, d], [u1, y - .5, d], .03, { cast: true }); for (let u = u0, i = 0; u < u1 - .1; u += 1, i++) t([u, y - (i % 2 ? .06 : .5), d], [u + 1, y - (i % 2 ? .5 : .06), d], .016); }
    for (const [d, h] of [[d1, 1.1], [d0 + .02, .95]]) { for (const v of [h, h / 2]) t([u0, y + v, d], [u1, y + v, d], .02); for (let u = u0; u <= u1 + .01; u += 2.2) t([u, y, d], [u, y + h, d], .02); } k.boxMM('metal', u0, y, d1 - .01, u1, y + .15, d1 + .01, { ...o }); net(k, u0, u1, y + .1, y + 1.1, d1 + .02); for (const u of [u0, u1]) for (const v of [1.1, .55]) t([u, y + v, d0], [u, y + v, d1], .02);
    k.box('metal', 24.0, y, 1.35, .6, .5, .4, { ...N, color: '#1f5fd6' }); for (let i = 0; i < 6; i++) k.cyl('metal', 27.6 + (i % 3) * .07, y + (i > 2 ? .062 : 0), 1.3, .03, .24, { ...N, rx: Math.PI / 2, seg: 8, color: '#eceae4' }); k.cyl('metal', 29.4, y, 1.4, .14, .3, { ...N, seg: 12, color: '#f4f3ee' });
    k.sign({ text: 'KEEP CLEAR   WORK OVERHEAD', bg: '#ffd400', fg: '#15181a', px: 80 }, 28.5, y - .28, d1 + .03, 4, .32); k.boxMM('metal', 25.5, 13.6, .3, 29.4, 13.7, .312, { ...N, color: '#f4f3ee' }); // fresh sealant at the stack joint
  });
  // exclusion zone at ground
  for (const [a, b] of [[[57.6, 1.2], [57.6, 13.8]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 2.1); k.at(a[0], GRADE, a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => { for (let i = 0; i <= n; i++) { k.box('metal', i * L / n, 0, 0, .04, 1.05, .04, { ...N, color: C.orange }); k.box('metal', i * L / n, 0, 0, .5, .05, .3, { ...N, color: '#3a3c40' }); } for (const v of [1, .55]) k.boxMM('metal', 0, v, -.01, L, v + .05, .01, { ...N, color: v === 1 ? C.orange : '#f4f3ee' }); k.collider(L / 2, 0, 0, L, 1.05, .1, { tag: 'barricade' }); }); }
}

// ---- unit being set on Level 4 -----------------------------------------------------------
const TIP = { u: 32.25, y: 21.25, d: 1.08 };
// Tracked mini crane on the Level 5 slab, boom out over the edge barrier
function miniCrane(k) {
  const y = Y('l5'), o = { cast: true, color: '#d5281e' }, dk = { ...N, color: '#2b2d30' };
  k.at(TIP.u, y, B[3] - 2.35, 0, () => {
    for (const u of [-.38, .38]) { k.box('metal', u, 0, 0, .22, .34, 1.5, { cast: true, color: '#26262a' }); k.box('metal', u, .1, 0, .24, .14, 1.1, dk); } k.box('metal', 0, .3, -.1, .62, .5, 1.3, { ...o, solid: true }); k.box('metal', 0, .8, -.45, .5, .3, .5, dk); k.cyl('metal', 0, .8, .15, .16, .3, { ...o, seg: 12 });
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { k.bar('metal', [a * .25, .62, b * .4], [a * .95, .5, b * 1.15], .09, .1, o); k.bar('metal', [a * .95, .5, b * 1.15], [a * 1.0, .05, b * 1.22], .06, .06, dk); k.box('ply', a * 1.0, 0, b * 1.22, .4, .04, .4, N); }
    const foot = [0, 1.05, .1], tip = [0, TIP.y - y, 2.35 + TIP.d], at = (f, v = 0) => foot.map((c, i) => c + (tip[i] - c) * f + (i === 1 ? v : 0)); k.bar('metal', at(0), at(.55), .17, .2, o); k.bar('metal', at(.5), at(.8), .13, .15, { cast: true, color: '#f4f3ee' }); k.bar('metal', at(.75), at(1), .09, .11, { cast: true, color: '#c3c9cc' }); k.pipe('metal', [0, .75, .5], at(.38, -.08), .045, { ...N, color: '#c3c9cc' }); k.cyl('metal', -.05, tip[1] - .06, tip[2], .07, .1, { ...N, rz: Math.PI / 2, seg: 12, color: '#3a3c40' }); k.pipe('metal', at(.05, .16), at(1, .08), .006, { ...N, seg: 4, color: '#3a3c40' });
    k.sign({ text: '1.0 t', bg: 'none', fg: '#ffffff' }, .312, .55, 0, .4, .16, { ry: Math.PI / 2 });
  });
}
// The unit itself, one group swinging from the boom tip
function hangingUnit(sim) {
  const k = batched(new sim.Kit(sim, { noPhysics: true, chunk: EVERYWHERE, rand: sim.rng('unit') }), false), w = 1.46, h = 4.5, top = -2.75, o = { ...N, color: C.frame }, wire = { ...N, seg: 4, color: '#3a3c40' };
  k.pipe('metal', [0, 0, 0], [0, -1.75, 0], .011, wire); k.box('metal', 0, -1.98, 0, .12, .24, .08, { ...N, color: C.yellow }); k.tube('metal', [[0, -1.98, 0], [.05, -2.08, 0], [0, -2.14, 0]], .014, { ...N, color: '#55595c' }); for (const u of [-.52, .52]) { k.bar('metal', [0, -2.12, 0], [u, top + .1, 0], .05, .012, { ...N, color: '#3fae5a' }); k.box('metal', u, top - .02, 0, .08, .13, .06, { ...N, color: '#ff7a1a' }); }
  k.push(0, top - h, -.17); for (const u of [-w / 2, w / 2]) { k.boxMM('metal', u - .033, 0, .1, u + .033, h, .235, { ...o, cast: true }); k.boxMM('metal', u - .025, 0, .24, u + .025, h, .32, { ...N, color: C.fin }); } for (const y of [0, .6, 2.8, h - .06]) { k.boxMM('metal', -w / 2, y, .1, w / 2, y + .065, .235, o); k.boxMM('metal', -w / 2, y + .005, .24, w / 2, y + .055, .29, { ...N, color: C.fin }); }
  for (const [a, b, c] of [[.03, .6, 0], [.65, 2.8, 0], [2.85, h - .03, 1]]) { pane(k, -w / 2 + .03, w / 2 - .03, a, b, .24, c); if (!c) inner(k, 'glass', -w / 2, w / 2, a, b, .235); } inner(k, 'metal', -w / 2, w / 2, 2.85, h, .2, C.pan); k.boxMM('metal', -.6, .72, .243, -.2, .78, .246, { ...N, color: '#2f6fae' }); k.pop();
  k.tube('metal', [[-.7, top - h + .1, 0], [-.7, top - h + .1, -.5], [-.95, top - h + .75, -1.75]], .009, { ...N, bend: .4, seg: 5, color: '#ff7a1a' });
  const g = k.group(), glass = glassMaterial(sim); for (const m of g.children) if (m.name === 'glassDark') { m.material = glass; m.castShadow = m.receiveShadow = false; m.renderOrder = 3; } else if (m.name === 'metal') m.castShadow = true;
  const [x, y, z] = world('S', TIP.u, TIP.y, TIP.d); g.position.set(x, y, z); g.name = 'facade-hanging-unit'; F.anim = g; return g;
}
// Sealant stops short in one joint and the backer rod hangs out
function sealantGap(k) {
  on(k, 'S', 0, () => {
    const d = .322; for (const [y0, y1] of [[.05, .98], [1.62, 2.9]]) k.boxMM('metal', 47.968, y0, d, 48.032, y1, d + .006, { ...N, color: '#3b4046' }); k.boxMM('metal', 47.985, .98, d, 48.015, 1.62, d + .002, { ...N, color: '#0c0d0e' }); k.tube('metal', [[48, 1.6, d + .004], [48.01, 1.4, d + .05], [48.05, 1.2, d + .09], [48.03, .92, d + .07]], .008, { ...N, seg: 6, color: '#dfe2e2' }); for (const u of [47.955, 48.045]) k.boxMM('metal', u - .012, .5, d - .002, u + .012, 2.2, d + .003, { ...N, color: '#5aa0d8' });
  });
}

// ---- people ---------------------------------------------------------------------------------
function crew(k) {
  const glaze = { trade: 'curtain-wall', ppe: { harness: true } }, L4 = Y('l4'), L5 = Y('l5'), w = (s, u, y, d) => world(s, u, y, d);
  const team = [
    { id: 'fac-glazier-a', name: 'Paulo Reis', ...glaze, at: [31.3, L4, 35.55], yaw: 200, anim: 'operate', talkLine: 'Down slow. Keep the bottom rail off the stack joint.' }, { id: 'fac-glazier-b', name: 'Mina Sato', ...glaze, at: [33.3, L4, 35.55], yaw: 160, anim: 'operate', talkLine: 'Stay outside the line, please. The edge is open here.' },
    { id: 'fac-signal', name: 'Dev Rana', ...glaze, at: [30.4, L5, 35.4], yaw: 200, anim: 'signal', talkLine: 'Only one person signals the load. Today that is me.' }, { id: 'fac-minicrane', name: 'Greta Holm', ...glaze, at: [33.8, L5, 33.6], yaw: 200, anim: 'operate', talkLine: 'This little crane saves us fighting for tower crane time.' },
    { id: 'fac-sealer-a', name: 'Ivo Marek', ...glaze, at: w('E', 26.6, MAST.y, 1), yaw: 90, anim: 'operate', talkLine: 'Clean, prime, rod, seal, tool. Skip one and it leaks.' }, { id: 'fac-sealer-b', name: 'Tomi Aluko', ...glaze, at: w('E', 29.0, MAST.y, 1), yaw: 90, anim: 'measure' },
    { id: 'fac-membrane-a', name: 'Lou Fenner', trade: 'waterproofing', at: w('N', 49.6, 13.25, .95), yaw: 180, anim: 'operate', talkLine: 'Laps go shingle style, top over bottom, so water always runs out.' }, { id: 'fac-membrane-b', name: 'Sara Quist', trade: 'waterproofing', at: w('N', 37.2, 13.25, 1.1), yaw: 180, anim: 'kneel' },
    { id: 'fac-scaffolder', name: 'Bram Okoye', trade: 'scaffold', at: w('N', 38.4, GRADE, 4.6), yaw: 150, anim: 'idle', talkLine: 'If the tag is not current, nobody goes up. Not even the superintendent.' },
    { id: 'fac-anchor-crew', name: 'Nils Berg', ...glaze, at: [24.2, L4, 35.5], yaw: 180, anim: 'kneel', talkLine: 'Torque it, mark it, log it. No mark means it did not happen.' },
  ];
  for (const p of team) k.npc(p);
}
