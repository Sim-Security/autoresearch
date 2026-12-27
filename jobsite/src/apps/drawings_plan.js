// The sheet list, title block, shared symbols, and the Level 3 and 4 floor model that every trade draws over.
import { bedRooms, buildLevel3, bedFixtures, supportFixtures } from './drawings_l3.js';
import { GRID, PLAN, COL } from '../config.js';
import { Pen, INK, GREY, WHITE, BLUE, STUD, CONC, W, H, TB, A } from './drawings_pen.js';

// ---------------------------------------------------------------- the set
export const DISC = { G: 'General', C: 'Civil and logistics', S: 'Structural', A: 'Architectural', M: 'Mechanical', P: 'Plumbing', E: 'Electrical', FP: 'Fire protection', MG: 'Medical gas' };
const FIRM = { G: 'Halden + Osei\nArchitects', A: 'Halden + Osei\nArchitects', C: 'Kestrel Vale\nConstructors', S: 'Brightwater\nStructural', M: 'Tamsin Roy\nEngineering Group', P: 'Tamsin Roy\nEngineering Group', E: 'Tamsin Roy\nEngineering Group', FP: 'Rainguard\nFire Protection', MG: 'Tamsin Roy\nEngineering Group' };
const IFC = { n: 0, d: '3 Mar 2025', t: 'Issued for construction' };
export const SHEETS = [
  { id: 'G-001', t: 'Cover sheet and drawing index', scale: 'As noted', revs: [IFC, { n: 1, d: '9 Mar 2026', t: 'Index update' }, { n: 2, d: '29 Sep 2026', t: 'Index update, SI-031' }] },
  { id: 'C-101', t: 'Site logistics plan', scale: '1:250', mpm: 4, revs: [IFC, { n: 1, d: '12 May 2025', t: 'Tower crane erected' }, { n: 2, d: '8 Dec 2025', t: 'Hoist and trailers added' }, { n: 3, d: '14 Sep 2026', t: 'Steel wing crane, gate B' }] },
  { id: 'S-104', t: 'Level 4 framing plan', scale: '1:100', mpm: 10, level: 'l4', revs: [IFC, { n: 1, d: '18 Aug 2025', t: 'Shaft openings revised' }, { n: 2, d: '2 Feb 2026', t: 'Sleeves coordinated' }] },
  { id: 'S-106', t: 'Level 6 slab and pour plan', scale: '1:100', mpm: 10, level: 'l6', revs: [IFC, { n: 1, d: '2 Feb 2026', t: 'Sleeves coordinated' }, { n: 2, d: '21 Sep 2026', t: 'Pour strip added' }] },
  { id: 'A-103', t: 'Level 3 floor plan', scale: '1:100', mpm: 10, level: 'l3', revs: [IFC, { n: 1, d: '18 Aug 2025', t: 'Shaft openings revised' }, { n: 2, d: '9 Mar 2026', t: 'Door schedule, SI-019' }] },
  { id: 'A-104', t: 'Level 4 floor plan', scale: '1:100', mpm: 10, level: 'l4', revs: [IFC, { n: 1, d: '18 Aug 2025', t: 'Shaft openings revised' }, { n: 2, d: '9 Mar 2026', t: 'Door schedule, SI-019' }, { n: 3, d: '15 Jun 2026', t: 'Millwork, SI-025' }, { n: 4, d: '29 Sep 2026', t: 'User group changes, SI-031' }] },
  { id: 'A-311', t: 'Wall section at curtain wall', scale: '1:20', mpm: 50, revs: [IFC, { n: 1, d: '9 Mar 2026', t: 'Slab edge fire seal' }] },
  { id: 'A-501', t: 'Wall types and details', scale: '1:5', mpm: 200, revs: [IFC, { n: 1, d: '9 Mar 2026', t: 'Head of wall detail' }] },
  { id: 'A-603', t: 'Level 3 reflected ceiling plan', scale: '1:100', mpm: 10, level: 'l3', revs: [IFC, { n: 1, d: '9 Mar 2026', t: 'Lift tracks added' }] },
  { id: 'M-104', t: 'Level 4 ductwork plan', scale: '1:100', mpm: 10, level: 'l4', revs: [IFC, { n: 1, d: '2 Feb 2026', t: 'Coordinated main sizes' }, { n: 2, d: '24 Aug 2026', t: 'Damper tags' }] },
  { id: 'P-104', t: 'Level 4 plumbing plan', scale: '1:100', mpm: 10, level: 'l4', revs: [IFC, { n: 1, d: '2 Feb 2026', t: 'Sanitary main sized' }] },
  { id: 'E-104', t: 'Level 4 power plan', scale: '1:100', mpm: 10, level: 'l4', revs: [IFC, { n: 1, d: '2 Feb 2026', t: 'Tray route' }, { n: 2, d: '24 Aug 2026', t: 'Panel 4C circuits' }] },
  { id: 'FP-104', t: 'Level 4 sprinkler plan', scale: '1:100', mpm: 10, level: 'l4', revs: [IFC, { n: 1, d: '24 Aug 2026', t: 'Shop drawing, reviewed' }] },
  { id: 'MG-102', t: 'Level 2 medical gas plan', scale: '1:100', mpm: 10, level: 'l2', revs: [IFC, { n: 1, d: '18 Aug 2025', t: 'Zone valves relocated' }] },
];
for (const s of SHEETS) { s.disc = s.id.split('-')[0]; s.rev = s.revs[s.revs.length - 1].n; s.date = s.revs[s.revs.length - 1].d; }
export const byId = new Map(SHEETS.map((s) => [s.id, s]));
export const DRAFT = {}; // sheet id -> (pen, rev) => void, filled in below
export const cache = new Map();
export function sheetPen(id, rev) { const s = byId.get(id), r = rev ?? s.rev, key = id + '/' + r; if (!cache.has(key)) { const p = new Pen(); frame(p, s, r); DRAFT[id](p, r); cache.set(key, p); } return cache.get(key); }

function frame(p, s, rev) {
  p.rect(0, 0, W, H, 0, { fill: WHITE }).rect(20, 10, 811, 574, .7).line(TB, 10, TB, 584, .7);
  for (let i = 1; i < 8; i++) { const x = 20 + i * 811 / 8; p.line(x, 6, x, 10, .25).line(x, 584, x, 588, .25); } for (let i = 1; i < 6; i++) { const y = 10 + i * 574 / 6; p.line(16, y, 20, y, .25).line(831, y, 835, y, .25); }
  for (let i = 0; i < 8; i++) p.text(String(i + 1), 20 + (i + .5) * 811 / 8, 5.5, 2.2, { a: 'c' }); 'ABCDEF'.split('').forEach((c, i) => p.text(c, 12, 10 + (i + .5) * 574 / 6, 2.2, { a: 'c' }));
  const x = TB + 5, r = (y) => p.line(TB, y, 831, y, .35);
  p.text(FIRM[s.disc], x, 19, 6.2, { b: true, lead: 1.45 }); r(38);
  p.text('Owner', x, 43, 2.2).text('Riverbend Health Authority', x, 48, 3.4, { b: true }); r(53);
  p.text('Project', x, 58, 2.2).text('Riverbend General Hospital\nPatient Care Tower', x, 63.5, 4.2, { b: true, lead: 1.5 }); r(76);
  p.text('Construction manager', x, 81, 2.2).text('Kestrel Vale Constructors', x, 86, 3.4, { b: true }); r(91);
  p.text('Seal', x, 96, 2.2); p.circle(TB + 45, 124, 22, .5).circle(TB + 45, 124, 16, .25); p.text('SEALED COPY\nON FILE', TB + 45, 121.5, 2.9, { a: 'c', b: true }); const n = 26; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.line(TB + 45 + Math.cos(a) * 17.5, 124 + Math.sin(a) * 17.5, TB + 45 + Math.cos(a) * 20.5, 124 + Math.sin(a) * 20.5, .13); } r(152);
  p.text('Do not scale printed copies. Check the figured\ndimensions and report conflicts before work starts.', x, 158, 2.3); r(168);
  // revisions read bottom up, newest on top, like a real title block
  p.text('No.', x, 173, 2.2, { b: true }).text('Revision', x + 10, 173, 2.2, { b: true }).text('Date', 826, 173, 2.2, { a: 'r', b: true }); r(177); const shown = s.revs.filter((q) => q.n <= rev).slice().reverse();
  for (let i = 0; i < 7; i++) { const y = 184 + i * 9, q = shown[i]; if (q) { p.text(String(q.n), x + 2.5, y, 2.8, { a: 'c', b: true }).text(q.t, x + 10, y, 2.6).text(q.d, 826, y, 2.4, { a: 'r' }); if (i === 0 && q.n) p.mm(x + 2.5, y, (m) => m.poly([[0, -4.6], [4.2, 2.8], [-4.2, 2.8]], .3, { close: true })); } p.line(TB, y + 4.5, 831, y + 4.5, .13); }
  p.line(x + 8, 168, x + 8, 242.5, .13); r(242.5);
  // issue stamp
  p.in(TB + 45, 278, 1, (m) => { m.rect(-36, -11, 72, 22, .9, { c: BLUE }).rect(-34.2, -9.2, 68.4, 18.4, .25, { c: BLUE }).text(s.disc === 'FP' ? 'REVIEWED' : 'ISSUED FOR CONSTRUCTION', 0, -3, 4.6, { a: 'c', b: true, c: BLUE }).text(shown[0].d, 0, 4, 3.4, { a: 'c', c: BLUE }); }); p.text('Site copy. Destroy or mark earlier\nrevisions superseded.', TB + 45, 298, 2.6, { a: 'c' }); r(310);
  p.text('Key plan', x, 315, 2.2); p.in(TB + 14, 326, 1.12, (m) => { m.rect(0, 0, 54, 36, .35).rect(21, 13.2, 12, 9.6, .25, { fill: CONC }); for (const g of GRID.x) m.line(g, 0, g, 36, .09); for (const g of GRID.z) m.line(0, g, 54, g, .09); }); north(p, TB + 76, 386, 7, true); r(398);
  const f = [['Scale', s.scale], ['Date', shown[0].d], ['Drawn', { G: 'TH', A: 'KM', C: 'MS', S: 'WB', M: 'PR', P: 'PR', E: 'DL', FP: 'PK', MG: 'PR' }[s.disc]], ['Checked', { G: 'NO', A: 'TH', C: 'RD', S: 'JT', M: 'TR', P: 'TR', E: 'TR', FP: 'PR', MG: 'TR' }[s.disc]], ['Project no.', 'RGH-2025-07'], ['Sheet size', 'A1 (841 x 594)']];
  f.forEach(([a, b], i) => { const cx = x + (i % 2) * 43, y = 404 + Math.floor(i / 2) * 13; p.text(a, cx, y, 2.2).text(b, cx, y + 5, 3, { b: true }); }); r(438); 
  p.text('Sheet title', x, 444, 2.2).text(s.t, x, 452, 6, { b: true, wrap: 80, lead: 1.5 }); r(478);
  p.text('Sheet number', x, 484, 2.2).text(s.id, TB + 45, 512, 22, { a: 'c', b: true }); r(540); p.text('Revision', x, 546, 2.2).text(String(rev), TB + 45, 561, 14, { a: 'c', b: true });
}
export function north(p, x, y, r, small) { p.in(x, y, r, (m) => { m.circle(0, 0, 1, .25).poly([[0, -1.35], [.42, .75], [0, .4], [-.42, .75]], .25, { close: true }).poly([[0, -1.35], [0, .4], [-.42, .75]], 0, { fill: m.tone || INK }); }); p.text('N', x, y - r * 1.35 - (small ? 2.6 : 3.6), small ? 3 : 4.5, { a: 'c', b: true }); }
export function viewTitle(p, x, y, n, t, scale, len = 150) { p.circle(x, y, 7, .5).text(String(n), x, y, 5, { a: 'c', b: true }).line(x + 7, y, x + len, y, .5).text(t, x + 11, y - 4.2, 5.4, { b: true }).text('Scale ' + scale, x + 11, y + 4, 3); }
export function scaleBar(p, x, y, mpm, step, n) { for (let i = 0; i < n; i++) { p.rect(x + i * step * mpm, y, step * mpm, 2, .25, i % 2 ? {} : { fill: INK }); p.text(String(i * step), x + i * step * mpm, y - 2.8, 2.4, { a: 'c' }); } p.text(n * step + ' m', x + n * step * mpm, y - 2.8, 2.4, { a: 'c' }); }
export function gridLines(p, o = {}) { // columns 1..7 across the top, A..E down the left, with dimension strings
  p.model((m) => {
    for (let i = 0; i < 7; i++) { const x = GRID.x[i]; m.line(x, -2.6, x, 37.4, .13, { d: [7, 1.6, 1.6, 1.6], c: GREY }); }
    for (let i = 0; i < 5; i++) { const z = GRID.z[i]; m.line(-2.6, z, 55.4, z, .13, { d: [7, 1.6, 1.6, 1.6], c: GREY }); }
  });
  p.model((m) => {
    GRID.x.forEach((x, i) => { m.circle(x, -3.1, .5, .35, { fill: WHITE }).text(GRID.xNames[i], x, -3.1, 5, { a: 'c', b: true }); }); GRID.z.forEach((z, i) => { m.circle(-3.1, z, .5, .35, { fill: WHITE }).text(GRID.zNames[i], -3.1, z, 5, { a: 'c', b: true }); });
    if (o.dims !== false) { m.dimH(GRID.x, -1.5); m.dimV(GRID.z, -1.5); m.dimH([0, 54], 37.9); }
  });
}
export function notes(p, x, y, w, title, list, o = {}) { p.text(title, x, y, 4.4, { b: true }); y += 7.5; list.forEach((t, i) => { const n = o.key ? o.key[i] : i + 1 + '.'; if (o.key) p.poly([[-2.6, -2.4], [2.6, -2.4], [3.6, 0], [2.6, 2.4], [-2.6, 2.4], [-3.6, 0]].map(([a, b]) => [x + 3.6 + a, y + b]), .25, { close: true }).text(String(n), x + 3.6, y, 2.6, { a: 'c', b: true }); else p.text(n, x, y, 3); p.text(t, x + (o.key ? 9 : 6), y, 3, { wrap: w - (o.key ? 9 : 6) }); y = p.lastY + 1.8; }); return y; }
export function grid2(p, x, y, cols, rows, rh = 6, h = 2.5) { // small schedule: cols [{t, w, a}]
  rh *= 1.15; h *= 1.12; cols = cols.map((c) => ({ ...c, w: c.w * 1.15 }));
  const w = cols.reduce((s, c) => s + c.w, 0); p.rect(x, y, w, rh * (rows.length + 1), .35); p.line(x, y + rh, x + w, y + rh, .35); let cx = x; cols.forEach((c, i) => { if (i) p.line(cx, y, cx, y + rh * (rows.length + 1), .13); p.text(c.t, cx + 1.5, y + rh / 2, h, { b: true }); rows.forEach((r, j) => p.text(r[i], c.a === 'r' ? cx + c.w - 1.5 : cx + 1.5, y + rh * (j + 1.5), h, { a: c.a || 'l' })); cx += c.w; }); rows.forEach((_, j) => j && p.line(x, y + rh * (j + 1), x + w, y + rh * (j + 1), .13)); return y + rh * (rows.length + 1);
}
export const keynote = (p, x, y, n) => p.mm(x, y, (m) => m.poly([[-2.6, -2.4], [2.6, -2.4], [3.6, 0], [2.6, 2.4], [-2.6, 2.4], [-3.6, 0]], .25, { close: true, fill: WHITE }).text(String(n), 0, 0, 2.6, { a: 'c', b: true }));
// section or detail bubble: tap to jump. dir = angle the section looks toward
export function mark(p, x, y, n, sheet, o = {}) { p.mm(x, y, (m) => { if (o.dir != null) { const a = o.dir, c = Math.cos, s = Math.sin; m.poly([[c(a) * 9, s(a) * 9], [c(a + 1.05) * 6.2, s(a + 1.05) * 6.2], [c(a - 1.05) * 6.2, s(a - 1.05) * 6.2]], 0, { fill: BLUE }); } m.circle(0, 0, 6, .35, { fill: WHITE, c: BLUE }).line(-6, 0, 6, 0, .25, { c: BLUE }).text(String(n), 0, -2.7, 3.2, { a: 'c', b: true, c: BLUE }).text(sheet, 0, 2.6, 2.7, { a: 'c', b: true, c: BLUE }).link(-8, -8, 16, 16, { sheet, rect: o.rect }); }); }
// where each wall type and detail sits on A-501
export const TYPE_AT = { P1: [28, 16, 226, 104], P2: [28, 124, 226, 108], P3: [28, 236, 226, 108], P4: [28, 348, 226, 114], S1: [28, 466, 226, 112], head: [262, 16, 238, 278], base: [262, 300, 238, 278] };
export function typeTag(p, x, y, t) { p.mm(x, y, (m) => m.poly([[0, -4], [4.6, 0], [0, 4], [-4.6, 0]], .25, { close: true, fill: WHITE, c: BLUE }).text(t, 0, 0, 2.6, { a: 'c', b: true, c: BLUE }).link(-6, -6, 12, 12, { sheet: 'A-501', rect: TYPE_AT[t] })); }

// ---------------------------------------------------------------- the inpatient floors
const T = { P1: .124, P2: .156, P3: .156, P4: .188, S1: .121, C3: .3, C2: .2 };
// Level 4 rooms are drafted in local axes: u along the corridor, v away from it
const roomAxes = [];
export function patientRooms() {
  if (roomAxes.length) return roomAxes; let n = 102; const add = (o) => roomAxes.push({ n: n++, ...o }); // same numbers as the door signs: 4102 to 4110 north, 4111 to 4119 south
  add({ kind: 'corner', at: [0, 11.7], ux: 1, vz: -1, W: 6, D: 11.7, side: 'N' });
  for (let i = 0; i < 7; i++) { const flip = i % 2 === 0; add({ kind: 'std', at: [flip ? 12 + 6 * i : 6 + 6 * i, 10.2], ux: flip ? -1 : 1, vz: -1, W: 6, D: 10.2, side: 'N' }); }
  add({ kind: 'corner', at: [54, 11.7], ux: -1, vz: -1, W: 6, D: 11.7, side: 'N' });
  add({ kind: 'corner', at: [54, 24.3], ux: -1, vz: 1, W: 6, D: 11.7, side: 'S' });
  for (let i = 6; i >= 0; i--) { const flip = i % 2 === 0; add({ kind: 'std', at: [flip ? 12 + 6 * i : 6 + 6 * i, 25.8], ux: flip ? -1 : 1, vz: 1, W: 6, D: 10.2, side: 'S', i }); }
  add({ kind: 'corner', at: [0, 24.3], ux: 1, vz: 1, W: 6, D: 11.7, side: 'S' });
  for (let i = 2; i >= 0; i--) add({ kind: 'end', at: [6, 11.7 + 4.2 * i], uz: 1, vx: -1, W: 4.2, D: 6, side: 'W' });
  for (let i = 0; i < 3; i++) add({ kind: 'end', at: [48, 11.7 + 4.2 * i], uz: 1, vx: 1, W: 4.2, D: 6, side: 'E' });
  for (const r of roomAxes) r.p = (u, v) => r.uz ? [r.at[0] + r.vx * v, r.at[1] + r.uz * u] : [r.at[0] + r.ux * u, r.at[1] + r.vz * v];
  return roomAxes;
}
// walls: [x1, z1, x2, z2, type, [openings {at, w, side, hinge, id, kind}]]; `at` measured from the first point
function floorModel(L, rev) {
  const walls = [], doors = [], rooms = [], w = (a, b, t, ops = []) => walls.push({ a, b, t, ops }); const N = (n) => L * 1000 + n; const v4 = L === 4 && rev >= 4;
  if (L === 3) { buildLevel3(w, rooms, N); return finish({ L, rev, walls, doors, rooms, N, v4, beds: bedRooms }); }
  for (const r of patientRooms()) {
    const P = r.p, id = N(r.n), q = (u1, v1, u2, v2, t, ops) => w(P(u1, v1), P(u2, v2), t, ops);
    const door = (at, wd, o) => ({ at, w: wd, ...o });
    if (r.kind === 'std') { q(0, 0, 6, 0, 'P3', [door(3.55, 1.2, { hinge: 1, into: P(3.55, 1), id, entry: true })]); q(2.5, 0, 2.5, 2.7, 'P1', [door(1.75, .95, { hinge: 1, into: P(3.4, 1.75), id: id + 'A', wc: true })]); q(0, 2.7, 2.5, 2.7, 'P1'); }
    if (r.kind === 'end') { q(0, 0, 4.2, 0, 'P3', [door(3.2, 1.2, { hinge: 1, into: P(3.2, 1), id, entry: true })]); q(2.2, 0, 2.2, 2.2, 'P1', [door(1.35, .9, { hinge: 1, into: P(3.1, 1.35), id: id + 'A', wc: true })]); q(0, 2.2, 2.2, 2.2, 'P1'); }
    if (r.kind === 'corner') { q(4.2, 1.5, 6, 1.5, 'P3', [door(.9, 1.2, { hinge: 1, into: P(5.1, 2.5), id, entry: true })]); q(4.2, 0, 4.2, 1.5, 'P3'); q(2.5, 0, 2.5, 2.7, 'P1', [door(1.9, .95, { hinge: 1, into: P(3.4, 1.9), id: id + 'A', wc: true })]); q(0, 2.7, 2.5, 2.7, 'P1'); }
    const [cx, cz] = r.kind === 'end' ? P(3.25, 3.9) : P(3.9, r.kind === 'std' ? 7.9 : 8.2); rooms.push({ n: id, name: v4 && r.n === 109 ? 'Isolation room' : 'Patient room', x: cx, z: cz, area: r.kind === 'end' ? 24.1 : r.kind === 'std' ? 59.6 : 65.2, r });
  }
  // demising walls run full height, corridor to curtain wall
  for (const x of [6, 12, 18, 24, 30, 36, 42, 48]) { w([x, 10.2], [x, -.2], 'P2'); w([x, 25.8], [x, 36.2], 'P2'); }
  for (const z of [11.7, 15.9, 20.1, 24.3]) { w([-.2, z], [6, z], 'P2'); w([48, z], [54.2, z], 'P2'); }
  // support strip
  const D = (at, wd, o) => ({ at, w: wd, ...o }); const medE = v4 ? 16 : 15.4;
  w([8.7, 12.9], [12.3, 12.9], 'P1', [D(2.2, .95, { hinge: 1, into: [10.9, 14], id: N(201) })]); w([8.7, 12.9], [8.7, 14.5], 'P1'); w([8.7, 21.5], [8.7, 23.1], 'P1'); w([8.7, 23.1], [12.3, 23.1], 'P1', [D(2.2, .95, { hinge: 1, into: [10.9, 22], id: N(202) })]); w([8.7, 14.5], [9.3, 14.5], 'P1'); w([8.7, 21.5], [9.3, 21.5], 'P1');
  w([12.3, 12.9], [12.3, 14.5], 'P1'); w([12.3, 21.5], [12.3, 23.1], 'P1'); w([12.3, 16.4], [18.6, 16.4], 'P1', [D(1.6, .95, { hinge: -1, into: [13.9, 17.4], id: N(204), reader: true })]); w([medE, 16.4], [medE, 19.6], 'P1'); w([12.3, 19.6], [18.6, 19.6], 'P3'); w([15.4, 19.6], [15.4, 23.1], 'P1');
  w([18.6, 16.4], [18.6, 23.1], 'P1', [D(1.6, 1.2, { hinge: 1, into: [17.6, 18], id: N(205) })]); w([12.3, 23.1], [18.6, 23.1], 'P3', [v4 ? D(2.2, 1.2, { hinge: 1, into: [14.5, 22], id: N(206) }) : D(.95, .95, { hinge: -1, into: [13.2, 22], id: N(206) }), D(4.7, .95, { hinge: 1, into: [17, 22], id: N(207) })]);
  w([34.5, 12.9], [34.5, 23.1], 'P4', [D(7.3, 1.2, { hinge: 1, into: [33.5, 20.2], id: N(212) })]); w([34.5, 12.9], [41.7, 12.9], 'P1', [D(1.75, .95, { hinge: 1, into: [36.2, 13.7], id: N(209) }), D(5.4, .95, { hinge: 1, into: [39.9, 14], id: N(213) })]); w([38, 12.9], [38, 23.1], 'P4');
  w([34.5, 14.5], [38, 14.5], 'S1'); w([34.5, 17.5], [38, 17.5], 'S1'); w([34.5, 18.5], [38, 18.5], 'P4'); w([34.5, 21.5], [38, 21.5], 'P4'); w([34.5, 23.1], [41.7, 23.1], 'P1', [D(1.75, .95, { hinge: 1, into: [36.2, 22.2], id: N(214) }), D(5.4, 1.2, { hinge: 1, into: [39.9, 22], id: N(215) })]); w([38, 18.2], [41.7, 18.2], v4 ? 'P3' : 'P1');
  w([41.7, 12.9], [45.3, 12.9], 'P1', [D(1.4, .95, { hinge: 1, into: [43.1, 13.9], id: N(216) })]); w([45.3, 12.9], [45.3, 14.5], 'P1'); w([45.3, 21.5], [45.3, 23.1], 'P1'); w([41.7, 23.1], [45.3, 23.1], 'P1', [D(1.4, .95, { hinge: 1, into: [43.1, 22.1], id: N(217) })]); w([41.7, 12.9], [41.7, 14.5], 'P1'); w([41.7, 21.5], [41.7, 23.1], 'P1'); w([44.7, 14.5], [45.3, 14.5], 'P1'); w([44.7, 21.5], [45.3, 21.5], 'P1');
  if (v4) w([45.5, 7.5], [42, 7.5], 'P3', [D(1.35, 1.2, { hinge: 1, into: [44.1, 6.4], id: N(109) + 'B' })]); // isolation room gains an anteroom
  const R = (n, name, x, z, area) => rooms.push({ n: N(n), name, x, z, area }); R(201, 'Linen', 10.1, 13.6, 5.5); R(202, 'Equipment', 10, 22.5, 5.5); R(203, 'Care team station', 15.5, 14.9, 21.4); R(204, 'Medication', 13.85, 18.5, v4 ? 11.4 : 9.6); R(205, 'Clean utility', v4 ? 17.2 : 16.9, 18.95, v4 ? 8 : 9.8); R(206, 'Soiled utility', 13.8, 20.6, 10.4); R(207, 'Nourishment', 17, 20.6, 10.8); R(208, 'Elevator lobby', 27, 18, 33.6); R(209, 'Housekeeping', 37.1, 13.45, 5.2); R(210, 'Mech shaft', 36.25, 16.9, 10.5); R(211, 'Pipe chase', 37.2, 18, 3.3); R(212, 'Electrical', 36.25, 19.4, 10.2); R(213, 'Staff lounge', 39.8, 16.8, 18.9); R(214, 'Storage', 37.1, 22.5, 5.2); R(215, 'Equipment storage', 39.8, 20.4, 17.6); R(216, 'Comms', 44.3, 13.7, 5.1); R(217, 'Linen', 44.3, 22.5, 5.1);
  return finish({ L, rev, walls, doors, rooms, N, v4, beds: patientRooms() });
}
function finish(f) { // resolve every opening to a point, a direction and the side it swings to
  for (const q of f.walls) { const dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], len = Math.hypot(dx, dz), a = [dx / len, dz / len]; q.len = len; q.dir = a; q.ops.sort((m, n) => m.at - n.at); for (const o of q.ops) { o.c = [q.a[0] + a[0] * o.at, q.a[1] + a[1] * o.at]; o.dir = a; const nn = [-a[1], a[0]]; o.s = Math.sign((o.into[0] - o.c[0]) * nn[0] + (o.into[1] - o.c[1]) * nn[1]) || 1; o.nn = nn; f.doors.push(o); } }
  return f;
}
const models = new Map(); export const floor = (L, rev) => { const k = L + '/' + (rev >= 4 ? 4 : 3); if (!models.has(k)) models.set(k, floorModel(L, rev)); return models.get(k); };

// concrete that is on every level: columns, shear core, stairs
export function structureWalls() { const [x0, z0, x1, z1] = PLAN.elevatorCore, out = []; const w = (a, b, t, ops = []) => { const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz); out.push({ a, b, t, len, dir: [dx / len, dz / len], ops }); }; const cx = PLAN.elevatorShafts.slice(0, 3).map((s) => (s[0] + s[2]) / 2), dr = cx.map((c) => ({ at: c - x0, w: 1.3, lift: true }));
  w([x0, z0 + .15], [x1, z0 + .15], 'C3'); w([x0, z1 - .15], [x1, z1 - .15], 'C3'); w([x0, 16.5], [x1, 16.5], 'C2', dr); w([x0, 19.5], [x1, 19.5], 'C2', dr.map((d) => ({ ...d }))); for (const x of [x0 + .15, 25.05, 28.95, x1 - .15]) { w([x, z0], [x, 16.4], 'C3'); w([x, 19.6], [x, z1], 'C3'); }
  for (const [r, west] of [[PLAN.stairA, true], [PLAN.stairB, false]]) { const d = [{ at: 15.4 - r[1], w: 1.05, stair: true }]; w([r[0], r[1] + .1], [r[2], r[1] + .1], 'C2'); w([r[0], r[3] - .1], [r[2], r[3] - .1], 'C2'); w([r[0] + .1, r[1]], [r[0] + .1, r[3]], 'C2', west ? d : []); w([r[2] - .1, r[1]], [r[2] - .1, r[3]], 'C2', west ? [] : d); } return out; }
export const isCol = (x, z) => !(x === 27 && z === 18);
export function drawWalls(m, walls, o = {}) { // stroke every piece, then fill every piece: junctions clean themselves up
  const piece = []; for (const q of walls) { const t = T[q.t] / 2, [dx, dz] = q.dir; let from = 0; const cut = (s, e) => { if (e - s < .02) return; const s1 = s === 0 ? s - (o.square ? 0 : t) : s, e1 = e === q.len ? e + (o.square ? 0 : t) : e; piece.push([q, [[q.a[0] + dx * s1 - dz * t, q.a[1] + dz * s1 + dx * t], [q.a[0] + dx * e1 - dz * t, q.a[1] + dz * e1 + dx * t], [q.a[0] + dx * e1 + dz * t, q.a[1] + dz * e1 - dx * t], [q.a[0] + dx * s1 + dz * t, q.a[1] + dz * s1 - dx * t]]]); }; for (const d of q.ops) { cut(from, d.at - d.w / 2); from = d.at + d.w / 2; } cut(from, q.len); }
  for (const [q, pts] of piece) m.poly(pts, o.lw || (q.t[0] === 'C' ? .7 : .5), { close: true }); for (const [q, pts] of piece) m.poly(pts, 0, { fill: q.t[0] === 'C' ? CONC : q.t === 'P4' || q.t === 'S1' ? '#c4caca' : q.t === 'P3' ? '#d8dddd' : STUD });
}
export function drawDoor(m, d) { const [ax, az] = d.dir, n = [d.nn[0] * d.s, d.nn[1] * d.s], h = d.hinge * d.w / 2, H0 = [d.c[0] + ax * h, d.c[1] + az * h], end = [H0[0] + n[0] * d.w, H0[1] + n[1] * d.w], other = [d.c[0] - ax * h, d.c[1] - az * h]; m.line(H0[0], H0[1], end[0], end[1], .4); const a0 = Math.atan2(n[1], n[0]), a1 = Math.atan2(other[1] - H0[1], other[0] - H0[0]); let da = a1 - a0; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; m.arc(H0[0], H0[1], d.w, a0, a1, .13, { ccw: da < 0 }); }
function drawStair(m, r, west) { const a = west ? r[0] + .8 : r[2] - .8, c = west ? r[2] - .8 : r[0] + .8; for (let i = 0; i <= 12; i++) { const z = 16.1 + i * .3; m.line(a - .65, z, a + .65, z, .13).line(c - .65, z, c + .65, z, .13); } m.line((a + c) / 2, 16.1, (a + c) / 2, 19.7, .25); m.line(a, 16.2, a, 19.3, .18).mm(a, 19.3, (q) => q.poly([[0, 0], [-1, -2.4], [1, -2.4]], 0, { fill: INK })); m.text('UP', a, 15.75, 2, { a: 'c' }).text('DN', c, 15.75, 2, { a: 'c' }); }
export function drawShell(m) { // slab edge, curtain wall, columns, core, stairs, shafts
  const b = PLAN.building; m.rect(b[0], b[1], b[2] - b[0], b[3] - b[1], .35).rect(b[0] + .15, b[1] + .15, b[2] - b[0] - .3, b[3] - b[1] - .3, .18).rect(b[0] + .3, b[1] + .3, b[2] - b[0] - .6, b[3] - b[1] - .6, .35); for (let x = 0; x <= 54; x += 1.5) m.line(x, b[1], x, b[1] + .3, .25).line(x, b[3] - .3, x, b[3], .25); for (let z = 0; z <= 36; z += 1.5) m.line(b[0], z, b[0] + .3, z, .25).line(b[2] - .3, z, b[2], z, .25);
  drawWalls(m, structureWalls(), { square: true }); for (const x of GRID.x) for (const z of GRID.z) if (isCol(x, z)) m.rect(x - COL / 2, z - COL / 2, COL, COL, .35, { fill: '#5b6266' });
  for (const s of PLAN.elevatorShafts) m.line(s[0], s[1], s[2], s[3], .13).line(s[2], s[1], s[0], s[3], .13).rect((s[0] + s[2]) / 2 - .9, (s[1] + s[3]) / 2 - .8, 1.8, 1.6, .18); drawStair(m, PLAN.stairA, true); drawStair(m, PLAN.stairB, false); const s = PLAN.mechShaft; m.line(s[0] + .1, s[1] + .1, s[2] - .1, s[3] - .1, .13).line(s[2] - .1, s[1] + .1, s[0] + .1, s[3] - .1, .13);
}
function patientFixtures(m, r, flip) { // bed, headwall, washroom, sink
  const P = (u, v) => r.p(u, v), box = (u, v, w, d, lw = .18, o) => { const a = P(u, v), b = P(u + w, v + d); m.rect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), lw, o); }; const c = (u, v, rr, lw = .18) => { const a = P(u, v); m.circle(a[0], a[1], rr, lw); };
  const end = r.kind === 'end', W0 = end ? 4.2 : 6, wd = end ? 2.2 : 2.5, bv = end ? 3.9 : r.kind === 'std' ? 5.4 : 6.4; const bu = flip ? W0 - .1 : .1, bx = (u, v, w, d, lw, o) => box(flip ? bu - u - w : bu + u, v, w, d, lw, o);
  bx(.0, bv - 1.1, .14, 2.2, .35, { fill: '#5b6266' }); bx(.2, bv - .5, 2.15, 1, .25); bx(.28, bv - .38, .45, .76, .13); const a = P(flip ? bu - 2.35 : bu + 2.35, bv - .5), b = P(flip ? bu - 1.3 : bu + 1.3, bv + .5); m.line(a[0], a[1], b[0], b[1], .13); if (!end) { bx(.2, bv + .75, .5, .5, .18); box(W0 - 1.1, r.D - 1.7, .85, .9, .18); }
  // washroom: toilet, sink, shower
  box(.12, .15, .9, .9, .13); c(.57, .6, .06, .13); box(.12, 1.35, .22, .5, .18); { const q = P(.62, 1.6); m.circle(q[0], q[1], .22, .18); } box(wd - 1.05, .14, .55, .45, .18); c(wd - .78, .37, .13, .13); if (end) return; box(W0 - .55, 1.1, .45, .55, .18); c(W0 - .33, 1.37, .14, .13);
}
export function drawFloor(p, L, rev, o = {}) {
  const f = floor(L, rev);
  p.model((m) => {
    if (o.fixtures !== false) { if (L === 3) { f.beds.forEach((r) => bedFixtures(m, r)); supportFixtures(m); } else { for (const r of f.beds) patientFixtures(m, r, f.v4 && r.n === 114); drawSupport(m, f); } }
    drawWalls(m, f.walls); drawShell(m); for (const d of f.doors) drawDoor(m, d);
    if (o.rooms !== false) for (const r of f.rooms) { const small = r.area < 6; if (r.name === 'Pipe chase' || r.name === 'Mech shaft') { m.text(r.name, r.x, r.z, 1.9, { a: 'c', mask: true }); continue; } m.text(r.name, r.x, r.z - (small ? .16 : .22), small ? 1.9 : 2.5, { a: 'c', b: !small, mask: !!o.mask }); m.mm(r.x, r.z + (small ? .18 : .26), (q) => { const wd = small ? 8 : 10.5; q.rect(-wd / 2, -1.9, wd, 3.8, .2, { fill: WHITE }).text(String(r.n), 0, 0, small ? 1.9 : 2.5, { a: 'c', b: true }); if (o.areas && !small) q.text(r.area.toFixed(1) + ' m\u00b2', 0, 4.2, 2, { a: 'c' }); }); }
  });
  return f;
}
function drawSupport(m, f) { const mE = f.v4 ? 16 : 15.4;
  // care team counter facing the corridor
  m.poly([[12.9, 13], [18, 13], [18, 13.6], [13.5, 13.6], [13.5, 15.3], [12.9, 15.3]], .35, { close: true, fill: WHITE }).poly([[13.05, 13.15], [17.85, 13.15]], .13).rect(17.2, 14.2, .5, .5, .13).rect(14.4, 14, .5, .5, .13).rect(15.8, 14, .5, .5, .13);
  m.rect(12.4, 19.0, mE - 12.5, .5, .18).rect(mE - .6, 16.9, .5, 2.1, .18).rect(16.2 + (f.v4 ? .3 : 0), 16.5, 2.2 - (f.v4 ? .3 : 0), .5, .18).rect(12.4, 19.7, .6, 1.6, .18).circle(12.7, 20.4, .18, .13).rect(16, 19.7, 2.5, .6, .18).circle(17.6, 20, .15, .13);
  m.rect(35, 14.1, .5, .35, .18).rect(34.65, 18.65, .25, 1.1, .3).rect(34.95, 21.15, .9, .25, .3).rect(36.1, 21.15, .9, .25, .3).rect(37.65, 18.8, .25, 2.2, .3); m.rect(38.2, 17.4, 3.3, .6, .18).circle(39.7, 15.6, .55, .18).rect(38.2, 18.4, 3.3, .8, .13); if (f.v4) m.rect(38.3, 12.4, .55, .45, .25).circle(38.58, 12.65, .15, .18); }
export const related = (p, x, y, title, list) => { p.text(title, x, y, 4.4, { b: true }); list.forEach(([id, t], i) => { const yy = y + 10 + i * 8.6; p.text(id, x, yy, 4, { b: true, c: BLUE }).text(t, x + 23, yy, 3.3).link(x - 2, yy - 4.2, 100, 8.4, id); }); };
