// Lifts and loaders you can drive: scissor lift (Level 4, and a low one in the Level 1 lobby), articulating boom lift at the east wall,
// telehandler, forklift and skid steer in the east lot.
//   lifts_mesh.js, lifts_mesh_load.js  pictures (rigid bones)      lifts_drive.js  chassis, springs, tipping, loads      lifts_site.js  the lot, people, paper
//   lifts_access.js  scissor and boom                              lifts_loaders.js  telehandler, forklift, skid steer
// sim.lifts = { scissor, scissorL1, boom, tele, fork, skid, boards, crate, junk, LOT }. Each machine has { S (state), rv (chassis), machine, reset() }.
// Machine ids and tasks: scissor-lift: scissor-precheck · scissor-lift-l1 (free use) · boom-lift: boom-harness · telehandler: telehandler-pallets
//   · forklift: forklift-certified · skid-steer: skid-cleanup
import * as THREE from '../../vendor/three.js';
import { Rig } from './earthworks_rig.js';
import { buildScissor, buildBoom, SCISSOR } from './lifts_mesh.js';
import { buildTele, buildFork, buildSkid, buildBoard, buildCrate, buildJunk, BOARD, CRATE } from './lifts_mesh_load.js';
import { createProbe, Load } from './lifts_drive.js';
import { createScissor, createBoom } from './lifts_access.js';
import { createLoader, teleTasks, forkTasks, skidTasks } from './lifts_loaders.js';
import { LOT, PAD_Y, DEFICIENCIES, buildLot, people, readables, junkPlan, junkShape, boardShape, crateShape } from './lifts_site.js';
import { GRADE } from '../config.js';
export { DEFICIENCIES, LOT };

const Y4 = 13.5, ROD = [38.6, 17.16, 11.55];                                    // the loose end of the next trapeze in the Level 4 corridor
let L = null;
export default {
  id: 'lifts',
  init(sim) {
    L = sim.lifts = create(sim);
    sim.zones.define(L.zone = { id: 'lifts', name: 'East lot', blurb: 'Lifts, loaders and the test pad', exterior: true, lazy: false, drawDistance: 170, chunk: [Infinity, Infinity], bounds: { min: [64.2, -.7, 21.2], max: [106.4, 6, 38] }, ambience: 'site',
      build(k) { buildLot(k, sim); people(k); readables(k, sim); for (const d of DEFICIENCIES) k.deficiency(d); L.cones = LOT.cones.map(([x, z]) => { const y = sim.terrain?.height?.(x, z) ?? PAD_Y, c = k.dyn('cone', x, max(y, PAD_Y) + .005, z); c.home = c.pos().clone(); return c; }); L.ready = true; for (const m of L.outside) m.reset(); } });
  },
  fixed(dt) { L.fixed(dt); },
  update(dt) { L.update(dt); },
};
const { max } = Math;

function create(sim) {
  const probe = createProbe(sim), opts = { shared: [''] }, out = new Rig(sim, opts), up4 = new Rig(sim, opts), up1 = new Rig(sim, opts), rand = sim.rng('lifts');
  const U = { boom: buildBoom(out), tele: buildTele(out), fork: buildFork(out), skid: buildSkid(out) }, dy = LOT.trailer.deck + BOARD.bunk + BOARD.hy + .004;
  const boardsAt = LOT.boards.map((x) => [x, dy, (LOT.trailer.z0 + .12 + BOARD.hz), 0]), crateAt = [LOT.crate[0], PAD_Y + CRATE.deck + CRATE.hy + .006, LOT.crate[1], 0], junkAt = junkPlan(rand);
  const uB = boardsAt.map((_, i) => buildBoard(out, 'board' + i, i)), uC = buildCrate(out, 'crate', { head: 'SPRINKLER HEADS', bg: '#b3201a', text: 'Rainguard   640 kg\nKeep upright. Do not drop.' }), uJ = junkAt.map((j, i) => buildJunk(out, 'junk' + i, j[0]));
  out.build(sim.scene);
  const u4 = buildScissor(up4, 'sc4', { no: 'UA-23', defects: true }), set = buildTrapeze(up4); up4.build(sim.scene); set.root.position.set(...ROD); const u1 = buildScissor(up1, 'sc1', { no: 'UA-07', color: '#2f7f5b', stuff: false }); buildSheets(up1); up1.build(sim.scene);

  const boards = boardsAt.map((at, i) => new Load(sim, uB[i], 'board', boardShape(), at)), crate = new Load(sim, uC, 'crate', crateShape(), crateAt), junk = junkAt.map((j, i) => new Load(sim, uJ[i], 'junk', junkShape(j[0]), j.slice(1)));
  const scissor = createScissor(sim, probe, { id: 'scissor-lift', name: 'Scissor lift', unit: u4, at: [31.7, Y4, 10.9, 0], zone: 'l4', target: ROD, defects: true, max: 4.6, over: [[40.2, 11.2, 47.8, 12.9, 17.18], [27.4, 10.6, 30.7, 12.7, 17.1]], blurb: 'Electric, 0.81 m wide, 227 kg on the deck. It goes straight up and down, and that is the danger: the slab does not move.', onFixed: () => {}, onFit: (v) => { set.fit = v; }, onStop: () => {} });
  const scissorL1 = createScissor(sim, probe, { id: 'scissor-lift-l1', name: 'Scissor lift, Level 1', unit: u1, at: LOBBY.at, zone: 'l1', max: 1.55, sheets: LOBBY.sheets, blurb: 'UA-07, parked in the lobby for the last ceiling tiles. The floor under it is finished: stay on the protection sheets, and watch your hat on the grid.', over: LOBBY.over });
  const boom = createBoom(sim, probe, { unit: U.boom, at: LOT.boom, target: LOT.anchor, mats: LOT.mats, onDone() {} });
  const tele = createLoader(sim, probe, { id: 'telehandler', kind: 'tele', kindName: 'telehandler', name: 'Telehandler', unit: U.tele, at: [LOT.tele.x, LOT.tele.z, LOT.tele.yaw], loads: boards, foreman: 'Kev', blurb: 'A forklift with an arm: 3,600 kg up close, 800 kg at 5 m. All four wheels steer. The chart decides, not the engine.', inspection: ['forks', 'tire', 'hose', 'belt', 'alarm', 'leak', 'chart', 'extinguisher'], tasks: teleTasks(sim, { slots: LOT.slots, yaw: Math.PI / 2, start: LOT.tele }) });
  const knocked = () => L.cones.reduce((n, c) => { const t = c.track.cur, h = c.home; return n + (t.p.distanceTo(h) > .35 || Math.abs(1 - 2 * (t.q.x ** 2 + t.q.z ** 2)) < .85 ? 1 : 0); }, 0);
  const fork = createLoader(sim, probe, { id: 'forklift', kind: 'fork', kindName: 'forklift', name: 'Forklift', unit: U.fork, at: [LOT.fork.x, LOT.fork.z, LOT.fork.yaw], loads: [crate], foreman: 'Harriet', blurb: '2,500 kg at 600 mm, on hard level ground. It steers with the back wheels, so the tail goes where you did not look.', inspection: ['forks', 'tire', 'hose', 'belt', 'alarm', 'leak', 'extinguisher'], tasks: forkTasks(sim, { start: LOT.fork, shelf: [LOT.rack.x, LOT.rack.z, 0, PAD_Y + LOT.rack.y + CRATE.deck + CRATE.hy], gates: LOT.gates, stop: LOT.stop, park: [LOT.fork.x, LOT.fork.z], cones: knocked, reset() { for (const c of L.cones) { c.setPose(c.home, new THREE.Quaternion()); c.body.setLinvel({ x: 0, y: 0, z: 0 }, true); c.body.setAngvel({ x: 0, y: 0, z: 0 }, true); } } }) });
  const bin = LOT.bin, skid = createLoader(sim, probe, { id: 'skid-steer', kind: 'skid', kindName: 'loader', name: 'Skid steer', unit: U.skid, at: [LOT.skid.x, LOT.skid.z, LOT.skid.yaw], loads: junk, foreman: 'Queenie', blurb: 'Turns on the spot, carries 900 kg, sees nothing behind it. The most borrowed key on the site.', inspection: ['pins', 'tire', 'hose', 'belt', 'alarm', 'leak', 'extinguisher'], tasks: skidTasks(sim, { start: LOT.skid, bin: [bin.x0 - .05, bin.z0, bin.x1, bin.z1], top: bin.h, junk }) });
  const lifts2 = [scissor, scissorL1], outside = [boom, tele, fork, skid], all = [scissor, scissorL1, ...outside], active = () => all.find((m) => sim.machines.active === m.machine); for (const m of all) sim.machines.add(m.machine);
  sim.npc.spawn({ id: 'lifts-l4-spotter', name: 'Tomasz Wolny', trade: 'hvac', zone: 'l4', at: [36.2, Y4, 7.9], yaw: 200, anim: 'signal', talkLine: 'One nut. Forty people waiting for a corridor, and it comes down to one nut.' });
  const drawAll = () => { for (const m of all) m.draw(); }; drawAll();
  const api = { zone: null, scissor, scissorL1, boom, tele, fork, skid, outside, all, boards, crate, junk, cones: [], LOT, ROD, probe, trapeze: set, rigs: { out, up4, up1 }, ready: false,
    fixed(dt) { if (active()) return; scissor.ride(dt); scissorL1.ride(dt); },
    update(dt) {
      const m = active(); if (m) m.draw(); else for (const x of lifts2) if (x.S.goal !== undefined || x.moved) { x.moved = x.S.goal !== undefined; x.draw(); } const z4 = sim.zones.get('l4'), z1 = sim.zones.get('l1'); up4.visible(z4 ? !!z4.visible : true); up1.visible(z1 ? !!z1.visible : true); const on = !api.zone?.built || api.zone.visible || outside.includes(m); out.visible(on); if (on) out.settle(); up4.settle(); up1.settle();
      const k = set.fit ? 0 : 1; if (set.k !== k) { set.k = k; set.b.bar.rotation.x = k * .045; set.show('nut', !k); set.show('wire', !!k); }
    } };
  return api;
}
const LOBBY = { at: [44.2, 0, 31.5, Math.PI / 2], sheets: [[42.9, 27.2, 45.6, 35.4]], over: [[36, 27, 46.4, 35.6, 3.2]] };

// Hardboard over the finished lobby floor, taped at the joints: the lane this lift may use
function buildSheets(rig) {
  const [x0, z0, x1, z1] = LOBBY.sheets[0], u = rig.unit('sheets', 5); u.part('root', (k) => { const nx = 2, nz = 4, w = (x1 - x0) / nx, d = (z1 - z0) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = x0 + (i + .5) * w, z = z0 + (j + .5) * d; k.box('ply', x, .001, z, w - .006, .006, d - .006, { ry: (k.rand() - .5) * .006, color: j % 2 ? '#a98a64' : '#b1936c', cast: false, skip: '-y' }); } for (let j = 1; j < nz; j++) k.box('plastic', (x0 + x1) / 2, .0072, z0 + j * d, x1 - x0, .0008, .06, { color: '#2c6fb3', cast: false }); k.box('plastic', (x0 + x1) / 2, .0074, (z0 + z1) / 2, .06, .0008, z1 - z0, { color: '#2c6fb3', cast: false }); k.sign({ text: 'LIFT LANE   SHEETS ONLY', fg: '#fff', bg: '#c8102e', px: 260 }, x0 + .09, .0092, (z0 + z1) / 2, 1.5, .13, { ry: -Math.PI / 2, rx: -Math.PI / 2 }); }); return u;
}

// The next trapeze for the prefabricated racks: one end has its nut, the other hangs in tie wire. Origin = the end that needs the nut
function buildTrapeze(rig) {
  const u = rig.unit('trap', 2.5), top = 17.7 - ROD[1], w = 1.25; u.part('root', (k) => { for (const z of [0, w]) { k.pipe('galv', [0, -.12, z], [0, top, z], .0065, { seg: 6 }); k.box('galv', 0, top - .012, z, .07, .012, .07); k.cyl('metal', 0, top - .03, z, .013, .016, { seg: 6, color: '#c6cccf' }); } k.box('plastic', .012, -.42, 0, .004, .2, .11, { color: '#ff7a1a', cast: false }); k.sign({ head: 'HOLD', headBg: '#ff7a1a', text: 'R7-12\nnut missing', bg: '#fff', px: 700 }, -.016, -.32, 0, .11, .2, { ry: -Math.PI / 2, back: 'plastic' }); k.sign({ text: 'R7-12 NUT', bg: '#fff', px: 700 }, .0165, -.32, 0, .11, .1, { ry: Math.PI / 2 }); k.pipe('rust', [0, -.12, 0], [0, -.23, 0], .0025, { seg: 4 }); });
  u.bone('bar', 'root', [0, -.05, w]); u.part('bar', (k) => { k.box('galv', 0, -.041, -w / 2, .041, .041, w + .16); k.box('dark', 0, -.0415, -w / 2, .022, .002, w + .1, { cast: false }); k.box('galv', 0, -.05, 0, .05, .006, .05); k.cyl('metal', 0, -.062, 0, .013, .012, { seg: 6, color: '#c6cccf' }); });
  u.bone('nut', 'root'); u.part('nut', (k) => { k.box('galv', 0, -.1, 0, .05, .006, .05); k.cyl('metal', 0, -.113, 0, .013, .013, { seg: 6, color: '#c6cccf' }); k.box('paint', .012, -.12, 0, .004, .03, .012, { color: '#f2c40f' }); }); u.bone('wire', 'root'); u.part('wire', (k) => { k.tube('rust', [[0, .1, 0], [.04, .0, .02], [0, -.13, .02], [-.04, 0, .02], [0, .12, 0]], .003, { bend: .04 }); }); return u;
}
export { SCISSOR };
