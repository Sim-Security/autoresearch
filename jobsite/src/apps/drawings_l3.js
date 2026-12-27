// Level 3 inpatient floor, set out exactly as src/world/zone_l3.js builds it, so the blue dot on A-103 lands in the right room.
// Bed rooms are 4.5 m wide in mirrored pairs: headwalls back to back on one line, washrooms back to back on the next.
// Local axes of a bed room: u from the headwall wall along the corridor, v from the corridor wall toward the window.
const NX = [8.9, 13.4, 17.9, 22.4, 26.9, 31.4, 35.9, 40.4, 44.9, 49.4], SX = [9, 13.5, 18, 22.5, 27, 31.5, 36, 40.5, 45, 49.5];
const ZN = 10.1, ZS = 25.9, NORTH_FACE = -.2, SOUTH_FACE = 36.2;
export const L3_LINES = { north: NX, south: SX };

export const bedRooms = [];
const add = (n, at, ux, vz, o = {}) => bedRooms.push({ n, kind: 'bed', at, ux, vz, W: 4.5, D: 10.3, side: vz < 0 ? 'N' : 'S', ...o, p: (u, v) => [at[0] + ux * u, at[1] + vz * v] });
for (let i = 0; i < 9; i++) add(101 + i, [NX[i % 2 ? i + 1 : i], ZN], i % 2 ? -1 : 1, -1);
for (let i = 0; i < 6; i++) add(110 + i, [SX[i % 2 ? i + 3 : i + 4], ZS], i % 2 ? 1 : -1, 1);
add(116, [SX[1], ZS], -1, 1); add(117, [SX[2], ZS], -1, 1, { hoist: true }); add(118, [SX[2], ZS], 1, 1, { hoist: true });

// w(a, b, type, openings) adds a wall; openings are measured along it from a
export function buildLevel3(w, rooms, N) {
  const door = (at, width, into, id, o = {}) => ({ at, w: width, hinge: 1, into, id: N(id), ...o });
  for (const r of bedRooms) {
    const P = r.p, id = N(r.n), q = (u1, v1, u2, v2, t, ops) => w(P(u1, v1), P(u2, v2), t, ops);
    q(0, 0, 4.5, 0, 'P3', [{ at: 1.25, w: 1.2, hinge: -1, into: P(1.25, 1), id, entry: true }]);
    q(2.1, 0, 2.1, 2.7, 'P1', [{ at: 1.55, w: .95, hinge: 1, into: P(1.2, 1.55), id: id + 'A', wc: true }]); q(2.1, 2.7, 4.28, 2.7, 'P1'); q(4.28, 0, 4.28, 2.7, 'P1');
    const [x, z] = P(2.25, 4.15); rooms.push({ n: id, name: 'Patient room', x, z, area: 44.1, r });
  }
  // party walls: full depth on headwall lines, stopping at the pipe chase between washrooms on the others
  const chaseN = [1, 3, 5, 7], chaseS = [3, 5, 7];
  NX.forEach((x, i) => w([x, chaseN.includes(i) ? 7.4 : ZN], [x, NORTH_FACE], 'P2')); SX.forEach((x, i) => w([x, chaseS.includes(i) ? 28.6 : ZS], [x, SOUTH_FACE], 'P2'));
  // west side: rooms over the entrance
  w([-.2, ZN], [8.9, ZN], 'P3', [door(7.43, 1.2, [7.23, 9], 100)]); w([-.2, ZS], [9, ZS], 'P3', [door(7.43, 1.2, [7.23, 27], 119)]);
  w([5.9, ZN], [5.9, ZS], 'P3', [door(2.2, 1.2, [5, 12.3], 161), door(7.9, 1.2, [5, 18], 162), door(12.9, 1.2, [5, 23], 163)]); for (const z of [15.4, 20.6]) w([-.2, z], [5.9, z], 'P2');
  // east side: family and staff rooms
  w([48.1, ZN], [48.1, ZS], 'P3', [door(1.45, 1.2, [49, 11.55], 170), door(7.9, 1.05, [49, 18], 171), door(14.25, 1.2, [49, 24.35], 172)]); for (const z of [15.45, 20.65]) w([48.1, z], [54.2, z], 'P2');
  // support strip, west of the elevators
  w([12.4, 16.4], [18.6, 16.4], 'P1'); w([12.4, 19.6], [18.6, 19.6], 'P3'); w([18.6, 16.4], [18.6, 23], 'P1', [door(1.5, 1.05, [17.6, 17.9], 141)]); w([15.5, 19.6], [15.5, 23], 'P1');
  w([12.4, 23], [18.6, 23], 'P3', [door(1.6, 1.05, [14, 22], 143), door(4.6, 1.05, [17, 22], 142)]); w([12.4, 21.5], [12.4, 23], 'P3');
  // and east of them: riser shaft, electrical room, staff room, store
  w([34.5, 14.12], [38.25, 14.12], 'S1'); w([34.5, 14.12], [34.5, 21.5], 'P4', [door(5.88, 1.05, [33.5, 20], 152)]); w([34.5, 17.5], [38.25, 17.5], 'S1'); w([34.5, 18.45], [38.25, 18.45], 'P4'); w([34.5, 21.5], [38.25, 21.5], 'P4');
  w([38.25, 13], [38.25, 23], 'P4'); w([38.25, 13], [41.7, 13], 'P3', [door(2.15, 1.05, [40.4, 14], 150)]); w([38.25, 18.9], [41.7, 18.9], 'P1'); w([38.25, 23], [41.7, 23], 'P3', [door(1.65, 1.05, [39.9, 22], 151)]); w([41.7, 13], [41.7, 14.5], 'P3'); w([41.7, 21.5], [41.7, 23], 'P3');
  for (const [n, name, x, z, area] of [[100, 'Lounge', 4.4, 5, 88.9], [161, 'Exam', 2.9, 12.8, 30.2], [162, 'Therapy', 2.9, 18, 29.6], [163, 'Exam', 2.9, 23.2, 30.2], [119, 'Rehab gym', 4.4, 31, 89.9],
    [170, 'Family lounge', 51.4, 8.4, 76.2], [171, 'Consult', 51.4, 18, 29.6], [172, 'Conference', 51.4, 27.6, 74.6], [140, 'Nurse station', 15.5, 14.9, 20.5], [141, 'Medication', 15.2, 18.1, 18.6], [142, 'Clean utility', 17.05, 21, 9.8], [143, 'Soiled utility', 14.0, 21, 9.9],
    [120, 'Elevator lobby', 27, 18, 33.6], [150, 'Staff lounge', 40, 16, 19], [151, 'Equipment store', 40, 20.7, 13], [152, 'Electrical', 36.3, 19.9, 10.3], [0, 'Mech shaft', 36.3, 16.9, 10.5], [0, 'Pipe chase', 37.35, 18, 3.3]]) rooms.push({ n: N(n), name, x, z, area });
}

export function bedFixtures(m, r) { // bed and headwall, handwash sink, washroom
  const box = (u, v, w, d, lw = .18, o) => { const a = r.p(u, v), b = r.p(u + w, v + d); m.rect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), lw, o); }, round = (u, v, rad, lw = .18) => m.circle(...r.p(u, v), rad, lw);
  box(.1, 5.55, .14, 2.2, .35, { fill: '#5b6266' }); box(.3, 6.15, 2.15, 1, .25); box(.38, 6.27, .45, .76, .13); box(.25, 7.45, .5, .5); box(3.3, 9.1, .8, .8);
  box(2.45, 2.78, .5, .42); round(2.7, 2.99, .13, .13); box(4.0, .85, .22, .5); round(3.72, 1.1, .22); box(2.95, .1, .55, .42); round(3.22, .31, .13, .13); box(3.2, 1.72, 1, .9, .13); round(3.7, 2.17, .06, .13);
}
export function supportFixtures(m) {
  m.poly([[13.2, 14.3], [13.2, 12.85], [17.8, 12.85], [17.8, 14.3], [17.2, 14.3], [17.2, 13.45], [13.8, 13.45], [13.8, 14.3]], .35, { close: true, fill: '#fff' }); for (const x of [14.4, 15.6, 16.8]) m.rect(x - .25, 13.6, .5, .5, .13);
  m.rect(12.5, 18.95, 4.6, .55, .18).rect(12.5, 16.5, 4.6, .55, .18).rect(12.55, 19.7, .6, 1.5, .18).circle(12.85, 20.4, .18, .13).rect(13.6, 19.7, 1.8, .5, .18).rect(16, 19.7, 2.4, .55, .18).circle(17.3, 19.97, .15, .13);
  m.rect(34.65, 18.6, .25, .85, .3).rect(35.0, 21.15, .9, .25, .3).rect(36.2, 21.15, .9, .25, .3).rect(37.85, 18.8, .25, 2.2, .3).rect(40.95, 14.7, .6, 3, .18).circle(41.25, 16.2, .16, .13).circle(39.5, 14.9, .5, .18);
}
