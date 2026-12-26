// Cast-in-place concrete frame: slabs, columns, shear core, stairs, basement walls. Always built, always solid.
import { LEVELS, GRID, PLAN, SLAB, EDGE, COL, F2F } from '../config.js';
const L6_POUR_BREAK = 33.6; // slab at Level 6 is poured west of this line; zone_l6 builds the formwork deck to the east
const STAIR = { z0: 14.5, z1: 21.5, land: 16.1, mid: 19.7, t: .2 };
export function stairHole(r) { return [r[0] + .15, STAIR.land, r[2] - .15, r[3] - .15]; }
export function slabHoles() { return [...PLAN.elevatorShafts, stairHole(PLAN.stairA), stairHole(PLAN.stairB), PLAN.mechShaft]; }
export const skipColumn = (x, z) => x === 27 && z === 18;
export default {
  id: 'structure',
  init(sim) { sim.zones.define({ id: 'structure', name: 'Structure', lazy: false, chunk: [30, 20], build }); sim.structure = { L6_POUR_BREAK, slabHoles, stairHole, STAIR, skipColumn }; },
};
function build(k) {
  k.bucket = 'shell'; const b = PLAN.building, ids = Object.keys(LEVELS), holes = slabHoles();
  ids.forEach((id, i) => {
    const y = LEVELS[id].y, h = F2F - SLAB;
    if (id === 'b1') k.slab('concreteFloor', b, y, .4, [], { surface: 'concrete' }); else if (id === 'l6') k.slab('concrete', [b[0], b[1], L6_POUR_BREAK, b[3]], y, SLAB, holes.filter((r) => r[0] < L6_POUR_BREAK), { surface: 'concrete' }); else k.slab('concrete', b, y, SLAB, holes, { surface: 'concrete' });
    if (id === 'l6') return;
    for (const x of GRID.x) for (const z of GRID.z) if (!skipColumn(x, z)) k.box('concreteRaw', x, y, z, COL, h, COL, { solid: true });
    // shear core
    const [x0, z0, x1, z1] = PLAN.elevatorCore, t = .3, m = t / 2, cx = PLAN.elevatorShafts.slice(0, 3).map((s) => (s[0] + s[2]) / 2); const doors = cx.map((c) => ({ at: c - x0, w: 1.3, h: 2.2 }));
    k.wall('concreteRaw', [x0, z0 + m], [x1, z0 + m], y, h, t); k.wall('concreteRaw', [x0, z1 - m], [x1, z1 - m], y, h, t); k.wall('concreteRaw', [x0, 16.5], [x1, 16.5], y, h, .2, { openings: doors }); k.wall('concreteRaw', [x0, 19.5], [x1, 19.5], y, h, .2, { openings: doors });
    for (const x of [x0 + m, 25.05, 28.95, x1 - m]) { k.wall('concreteRaw', [x, z0 + t], [x, 16.4], y, h, .3); k.wall('concreteRaw', [x, 19.6], [x, z1 - t], y, h, .3); }
    // stairs
    for (const [r, west] of [[PLAN.stairA, true], [PLAN.stairB, false]]) stair(k, r, west, y, h);
  });
  // basement retaining walls
  const y = LEVELS.b1.y; for (const [p, q] of [[[b[0], b[1] + .15], [b[2], b[1] + .15]], [[b[0], b[3] - .15], [b[2], b[3] - .15]], [[b[0] + .15, b[1]], [b[0] + .15, b[3]]], [[b[2] - .15, b[1]], [b[2] - .15, b[3]]]]) k.wall('concreteRaw', p, q, y, F2F - SLAB, .3);
}
function stair(k, r, west, y, h) {
  const [x0, z0, x1, z1] = r, t = STAIR.t, m = t / 2; const door = { at: 15.4 - z0, w: 1.05, h: 2.15 }; const full = F2F - SLAB;
  k.wall('concreteRaw', [x0, z0 + m], [x1, z0 + m], y, h, t); k.wall('concreteRaw', [x0, z1 - m], [x1, z1 - m], y, h, t); k.wall('concreteRaw', [x0 + m, z0], [x0 + m, z1], y, h, t, west ? { openings: [door] } : {}); k.wall('concreteRaw', [x1 - m, z0], [x1 - m, z1], y, h, t, west ? {} : { openings: [door] });
  const w = 1.3, a = west ? x0 + .15 + w / 2 : x1 - .15 - w / 2, c = west ? x1 - .15 - w / 2 : x0 + .15 + w / 2, rise = F2F / 26, run = (STAIR.mid - STAIR.land) / 12;
  for (let i = 0; i < 12; i++) { k.box('concrete', a, y + rise * i - .12 + (i ? 0 : .12), STAIR.land + run * (i + .5), w, rise + (i ? .12 : 0), run + .001); k.box('concrete', c, y + F2F / 2 + rise * i - .12, STAIR.mid - run * (i + .5), w, rise + .12, run + .001); }
  k.boxMM('concrete', x0 + .15, y + F2F / 2 - .2, STAIR.mid, x1 - .15, y + F2F / 2, z1 - .15, { solid: true });
  const len = Math.hypot(STAIR.mid - STAIR.land, F2F / 2), ang = Math.atan2(F2F / 2, STAIR.mid - STAIR.land), dy = .1; // smooth ramps under the treads
  k.collider(a, y + F2F / 4 - dy - .02, (STAIR.land + STAIR.mid) / 2, w, .2, len + .1, { rx: -ang, surface: 'concrete' }); k.collider(c, y + F2F * .75 - dy - .02, (STAIR.land + STAIR.mid) / 2, w, .2, len + .1, { rx: ang, surface: 'concrete' });
  // handrails
  const mid = (a + c) / 2; for (const [x, s] of [[a + (west ? w / 2 : -w / 2), 0], [c + (west ? -w / 2 : w / 2), 1]]) for (const o of [.95, .5]) k.pipe('steelGrey', [x, y + (s ? F2F / 2 : 0) + o, s ? STAIR.mid : STAIR.land], [x, y + (s ? F2F : F2F / 2) + o, s ? STAIR.land : STAIR.mid], .021);
  k.collider(mid, y, (STAIR.land + STAIR.mid) / 2, .04, full, STAIR.mid - STAIR.land, {});
}
