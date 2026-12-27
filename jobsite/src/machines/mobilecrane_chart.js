// Numbers of the 60 t rough-terrain crane: sizes, load chart, ground bearing, and whether the boom clears the steel. No three.js in here,
// so the jobs, the cab display, the signs and the tests all read the same figures.
import { SITE, GRADE } from '../config.js';

export const SPEC = {
  x: SITE.mobileCrane.x, z: SITE.mobileCrane.z, lift: .1,          // metres the tyres hang clear of the pad when the crane is up on its jacks
  pivot: [-1.4, 2.72], tail: 3.9,                                    // boom foot pin behind and above the centre of rotation; radius of the counterweight
  boomMin: 10.9, boomMax: 44, angMin: .035, angMax: 1.39, ropeMin: 2.2, throat: .74, // boom length, boom angle, shortest hang under the head
  out: 3.3, half: 2.35, tucked: 1.38, foot: 3.3,                      // outrigger pad centre: fully out, middle pin, stowed; fore and aft position
  hook: 300, rigging: 60, tonnes: 42, cwt: 7, parts: 2, limit: 32,    // kg, kg, crane with counterweight t, t, parts of line, km/h for flying beams
};
// Rated tonnes on fully extended outriggers with the 7 t counterweight, level within 1%. Everything under the boom head counts as load.
const NO = 0, L = [10.9, 19.2, 27.5, 35.8, 44], R = [3, 4, 5, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 36, 40];
const T = [
  [55, 43, 35, 29, 19.5, NO, NO, NO, NO, NO, NO, NO, NO, NO, NO],
  [36, 33, 29, 26, 19, 13.8, 10, 7.6, 5.4, NO, NO, NO, NO, NO, NO],
  [NO, 22, 21, 19.5, 17, 13, 9.9, 7.7, 6.0, 3.9, 2.5, NO, NO, NO, NO],
  [NO, NO, NO, 14, 12.5, 11, 9.3, 7.7, 6.1, 4.1, 2.8, 2.0, 1.4, NO, NO],
  [NO, NO, NO, NO, 9.2, 8.3, 7.4, 6.5, 5.7, 4.2, 3.0, 2.2, 1.6, 1.15, .8],
];
export const CHART = { boom: L, radius: R, tonnes: T };
const lerp = (a, b, t) => a + (b - a) * t, span = (list, v) => { let i = 0; while (i < list.length - 2 && list[i + 1] < v) i++; return [i, Math.max(0, Math.min(1, (v - list[i]) / (list[i + 1] - list[i])))]; };
const column = (i, r) => { const row = T[i], [a, t] = span(R, r), p = row[a], q = row[a + 1]; if (r > R[R.length - 1] + .01) return 0; if (r < R[a]) { const f = row.find((v) => v > 0); return row[0] || f; } if (!p && q) return q; return p && !q ? (t < .05 ? p : p * (1 - t)) : lerp(p, q, t); };
// Between two printed boom lengths the operator uses the lower of the two columns
export function capacity(r, len, o = {}) {
  const [i, t] = span(L, len), a = column(i, r), b = column(i + 1, r); let c = t < .04 ? a : t > .96 ? b : Math.min(a || b, b || a); if (t >= .04 && t <= .96 && !a && b) c = b * t;
  if (o.half) c *= r < 8 ? .8 : r < 14 ? .68 : .5; if (o.cwt === 0) c *= r < 8 ? .85 : r < 14 ? .7 : .56; if (o.tilt > .57) c *= Math.max(.2, 1 - .1 * o.tilt); return c;
}
// Boom angle for a radius, or null when the boom cannot make it
export const angleFor = (r, len) => { const c = (r - SPEC.pivot[0]) / len; if (c > Math.cos(SPEC.angMin)) return null; return Math.min(SPEC.angMax, Math.acos(Math.max(0, c))); };
export const radiusFor = (ang, len) => SPEC.pivot[0] + len * Math.cos(ang);
export const tipFor = (ang, len) => SPEC.pivot[1] + SPEC.lift + len * Math.sin(ang);           // metres above the pad
// Height of the underside of the boom above the pad at a distance from the centre of rotation
export const boomAt = (d, ang, len) => { const s = (d - SPEC.pivot[0]) / Math.cos(ang); return s > len ? null : SPEC.pivot[1] + SPEC.lift + s * Math.sin(ang) - .42 / Math.cos(ang); };

// The lift this crane was hired for: infill beam B3-27, Level 3, between the girders on lines G and K
export const PICK = { mark: 'B3-27', kg: 733, len: 8.94, x: 91.5, z: -11.5, top: 9, d: .457 };
PICK.y = PICK.top - PICK.d / 2; PICK.radius = Math.hypot(PICK.x - SPEC.x, PICK.z - SPEC.z);
export const STEEL = { near: 9.2, top: 9 - GRADE, need: 1 };          // the Level 3 girder on line M: distance from the crane, height over the pad, clearance asked for
export const gross = (kg) => (kg + SPEC.hook + SPEC.rigging) / 1000;   // tonnes the chart has to carry

// ---- ground ------------------------------------------------------------------------------------
export const GROUND = { pad: 150, trench: 75, load: 30 };              // kPa allowed on the compacted pad, kPa over the backfilled storm trench, tonnes on the worst outrigger
export const MATS = [
  { id: 'float', name: 'Steel float only', area: .28, size: '0.6 m round', note: 'What is on the crane already' },
  { id: 'ply', name: 'Two sheets of plywood', area: .6, size: '38 mm thick', note: 'Too thin to spread more than this' },
  { id: 'pad', name: 'Synthetic outrigger pad', area: 2.25, size: '1.5 x 1.5 m', note: 'Two people carry it by the ropes' },
  { id: 'timber', name: 'Timber crane mat', area: 5.76, size: '1.2 x 4.8 m', note: 'Needs a forklift. Bridges a soft strip' },
];
export const pressure = (mat) => (GROUND.load * 9.81) / mat.area;     // kPa under one mat
export const allowed = (corner) => (corner === 2 ? GROUND.trench : GROUND.pad);
// corners: 0 front left, 1 front right, 2 rear left (over the trench), 3 rear right. Front is east.
export const CORNERS = [{ name: 'Front left', sx: 1, sz: -1 }, { name: 'Front right', sx: 1, sz: 1 }, { name: 'Rear left', sx: -1, sz: -1 }, { name: 'Rear right', sx: -1, sz: 1 }];
export const STAND = { x0: SPEC.x - 6.5, x1: SPEC.x + 5, z0: SPEC.z - 5, z1: SPEC.z + 5 };          // the tape round the crane
