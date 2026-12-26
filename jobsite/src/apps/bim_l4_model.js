// Level 4 north corridor + patient rooms 4-05 and 4-06: the coordinated design model, as plain data.
// Shared by the "Model & clash" app, the on-site x-ray overlay and world/zone_l4.js. No three.js in here.
//
// WORLD metres, same axes as src/config.js: +X east, -Z north, Y up. Level 4 floor y = 13.5, L5 soffit y = 17.7.
// Heights in this file are authored in millimetres above finished floor (AFF): y = 13.5 + aff / 1000.
//
// ELEMENT
//   path  [[x,y,z],...]  CENTRELINE of a run, in the SIGNED-OFF position (what should be built)
//   w,h   rectangular duct / tray / conduit bank: width and depth of bare metal, metres    (use k.bar(mat, a, b, w, h))
//   d     round pipe outside diameter, bare, metres                                          (use k.pipe / k.tube with r = d / 2)
//   ins   insulation thickness, metres (add to every side; not installed yet on Level 4 on day 1)
//   box   [cx,cy,cz, sx,sy,sz] for equipment, fixtures, walls and slabs (cy is the CENTRE)
//   pre   {dx,dy,dz,hand} offset from the signed-off position back to the raw, uncoordinated design model (app only)
//   field {x:[from,to], dy?, note?} what is physically hung on day 1. Missing = not started. x is the installed stretch.
//   tie   {to, pts:{index:'yz'}} those points follow another element when it moves (take-offs, drops)
//   also  {index:id} those points follow the x of another element (a branch follows its VAV box)
//   pin   {index:'xyz'} those points never move (set by the reflected ceiling plan, the shaft or the floor above)
//
// FIELD STORY: SA-1 was hung from a superseded print between x = 18 and x = 30 and sits 90 mm low (FIELD_LOW).
// The ceiling between x = 30 and the shaft is still open because RFI-0412 is not answered.
export const FLOOR = 13.5, SOFFIT = 17.7, CEILING = 16.25;
export const CORRIDOR = { x: [6, 48], z: [10.2, 12.9], clear: [10.275, 12.825] };
export const FIELD_LOW = { el: 'SA-1', x: [18, 30], dy: -0.09 };
export const ROOMS = [
  { id: '4-05', name: 'Patient room 4-05', rect: [18, 0, 24, 10.2] },
  { id: '4-06', name: 'Patient room 4-06', rect: [24, 0, 30, 10.2] },
  { id: '4E-12', name: 'Electrical closet 4E-12', rect: [38.55, 12.9, 41.25, 15.1] },
  { id: '4C-01', name: 'North corridor', rect: [6, 10.2, 48, 12.9] },
];
// Who owns what. order = coordination priority on this job (0 never moves). who = npc id of the foreperson who signs.
export const SYSTEMS = {
  structure: { name: 'Structure', color: '#a3a7a8', trade: 'consultant', co: 'Brightwater Structural', who: 'struct-wes', person: 'Wes Bright', order: 0 },
  ceiling: { name: 'Ceiling grid', color: '#cfd4d2', trade: 'ceilings', co: 'Trueline Finishes', who: 'mill-saoirse', person: 'Saoirse Byrne', order: 0 },
  lighting: { name: 'Light fixtures', color: '#d9a400', trade: 'electrical', co: 'Voltline Electric', who: 'elec-sunny', person: 'Sunny Gill', order: 0 },
  framing: { name: 'Stud walls', color: '#c7b184', trade: 'steel-studs', co: 'Plumbline Interiors', who: 'dry-tasha', person: 'Tasha Greene', order: 0 },
  sanitary: { name: 'Sanitary drain', color: '#7b5536', trade: 'plumbing', co: 'Northfork Mechanical', who: 'plumb-rosa', person: 'Rosa Marin', order: 1 },
  hvac: { name: 'Ductwork', color: '#2f74c9', trade: 'hvac', co: 'Northfork Mechanical', who: 'hvac-ben', person: 'Ben Achterberg', order: 2 },
  sprinkler: { name: 'Sprinkler', color: '#cf2a1e', trade: 'sprinkler', co: 'Rainguard Fire Protection', who: 'spr-pete', person: 'Pete Kowalchuk', order: 3 },
  hydronic: { name: 'Heating water', color: '#e27a16', trade: 'pipefitting', co: 'Northfork Mechanical', who: 'plumb-rosa', person: 'Rosa Marin', order: 4 },
  domestic: { name: 'Domestic water', color: '#1c9a68', trade: 'plumbing', co: 'Northfork Mechanical', who: 'plumb-rosa', person: 'Rosa Marin', order: 5 },
  medgas: { name: 'Medical gas', color: '#8b46b0', trade: 'medical-gas', co: 'Northfork Mechanical', who: 'medgas-eli', person: 'Eli Novak', order: 6 },
  tray: { name: 'Cable tray', color: '#0b8794', trade: 'electrical', co: 'Voltline Electric', who: 'elec-sunny', person: 'Sunny Gill', order: 7 },
  conduit: { name: 'Conduit', color: '#4aa3ad', trade: 'electrical', co: 'Voltline Electric', who: 'elec-sunny', person: 'Sunny Gill', order: 8 },
  lowvolt: { name: 'Low voltage', color: '#5b6b8c', trade: 'low-voltage', co: 'Signalworks', who: 'lv-kim', person: 'Kim Tan', order: 9 },
};
export const aff = (y) => Math.round((y - FLOOR) * 1000);          // world y -> mm above finished floor
export const yOf = (mm) => +(FLOOR + mm / 1000).toFixed(4);
const P = (x, mm, z) => [x, yOf(mm), z];
const B = (x, mmBottom, z, sx, syMM, sz) => [x, yOf(mmBottom + syMM / 2), z, sx, syMM / 1000, sz];
export const ELEMENTS = [];
const add = (id, sys, name, o) => { ELEMENTS.push({ id, sys, name, ins: 0, ...o }); };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
// Drain falls 1 in 100 toward the shaft: centreline height at any x along SAN-1
export const drainAff = (x) => 4010 - (x - 7) * 10;
export const LIGHT_X = range(12, (i) => +(7.8 + 3.6 * i).toFixed(2));
export const HEAD_X = range(11, (i) => +(9.6 + 3.6 * i).toFixed(2));

// ---- structure (never moves) ------------------------------------------------
const S = 'Cast-in-place concrete. The structural engineer owns it and it is already poured.';
add('ST-S5', 'structure', 'Level 5 slab over corridor', { kind: 'slab', box: B(27, 4200, 12.6, 42, 300, 4.8), fix: S, spec: '300 flat plate, soffit 4200 AFF' });
add('ST-S5R', 'structure', 'Level 5 slab over rooms', { kind: 'slab', box: B(24, 4200, 5.1, 12.6, 300, 10.2), fix: S, spec: '300 flat plate, soffit 4200 AFF' });
for (const [i, x] of [[2, 9], [3, 18], [4, 27], [5, 36], [6, 45]]) add('ST-B' + i, 'structure', `Column B-${i}`, { kind: 'column', box: B(x, 0, 9, .6, 4200, .6), fix: S, spec: '600 x 600 column' });
add('ST-A3', 'structure', 'Column A-3', { kind: 'column', box: B(18, 0, 0, .6, 4200, .6), fix: S, spec: '600 x 600 column' });
add('ST-A4', 'structure', 'Column A-4', { kind: 'column', box: B(27, 0, 0, .6, 4200, .6), fix: S, spec: '600 x 600 column' });
add('ST-CORE', 'structure', 'Elevator core, north wall', { kind: 'corewall', box: B(27, 0, 13.35, 12, 4200, .3), fix: S, spec: '300 shear wall, grid 3+3000 to 4+6000' });
// ---- stud walls: full height to the deck, 92 mm studs with board both sides = 150 ----------
const FW = 'The wall line is fixed by the architectural plan. Services pass through framed openings.';
add('FR-N', 'framing', 'Corridor wall, north side', { kind: 'wall', box: B(27, 0, 10.2, 42, 4200, .15), fix: FW, spec: '92 stud, 1 h rated, to deck' });
add('FR-S', 'framing', 'Corridor wall, south side', { kind: 'wall', box: B(27, 0, 12.9, 42, 4200, .15), fix: FW, spec: '92 stud, 1 h rated, to deck' });
for (const [n, x] of [['A', 18], ['B', 24], ['C', 30]]) add('FR-' + n, 'framing', 'Room dividing wall', { kind: 'wall', box: B(x, 0, 5.06, .15, 4200, 10.1), fix: FW, spec: '92 stud, sound rated, to deck' });
add('FR-E1', 'framing', 'Closet 4E-12, west wall', { kind: 'wall', box: B(38.5, 0, 14, .1, 4200, 2.1), fix: FW, spec: '92 stud to deck' });
add('FR-E2', 'framing', 'Closet 4E-12, east wall', { kind: 'wall', box: B(41.3, 0, 14, .1, 4200, 2.1), fix: FW, spec: '92 stud to deck' });
add('FR-E3', 'framing', 'Closet 4E-12, back wall', { kind: 'wall', box: B(39.9, 0, 15.1, 2.9, 4200, .15), fix: FW, spec: '92 stud to deck' });
// ---- ceilings, lights: set by the reflected ceiling plan ------------------------------------
const RCP = 'Set by the architect\'s reflected ceiling plan (RCP). Moving it needs an RFI to Halden + Osei, not a coordination move.';
add('CG-1', 'ceiling', 'Corridor ceiling at 2750', { kind: 'ceiling', box: B(27, 2750, 11.55, 42, 40, 2.55), fix: 'The 2750 ceiling is in the owner\'s functional program. Services fit above it, not the other way round.', spec: 'Lay-in grid 600 x 1200, 2750 AFF' });
add('CG-A', 'ceiling', 'Room 4-05 ceiling at 2750', { kind: 'ceiling', box: B(21, 2750, 5.2, 5.85, 40, 9.8), fix: RCP, spec: 'Lay-in grid 600 x 600, 2750 AFF' });
add('CG-B', 'ceiling', 'Room 4-06 ceiling at 2750', { kind: 'ceiling', box: B(27, 2750, 5.2, 5.85, 40, 9.8), fix: RCP, spec: 'Lay-in grid 600 x 600, 2750 AFF' });
LIGHT_X.forEach((x, i) => add('LT-' + String(i + 1).padStart(2, '0'), 'lighting', 'Corridor light fixture', { kind: 'light', box: B(x, 2752, 11.55, 1.2, 98, .6), fix: RCP, spec: 'Recessed 600 x 1200, 100 deep' }));
for (const [r, x] of [['A', 21], ['B', 27]]) for (const [n, z] of [[1, 3], [2, 6]]) add(`LT-${r}${n}`, 'lighting', 'Room light fixture', { kind: 'light', box: B(x, 2752, z, 1.2, 98, .6), fix: RCP, spec: 'Recessed 600 x 1200, 100 deep' });
// ---- sanitary: gravity, 1 % fall, slopes east to the shaft -----------------------------------
add('SAN-1', 'sanitary', '200 sanitary main', { kind: 'pipe', d: .219, lat: 'z', slope: 1, path: [P(7, 4010, 10.45), P(37.4, 3706, 10.45), P(37.4, 3661, 15.2)], pin: { 2: 'xz', 0: 'x', 1: 'x' }, pre: { dz: .85 }, field: { x: [7, 30] }, cost: 900, spec: '200 cast iron, falls 1 % (10 mm per metre) east to the shaft' });
add('SN-A', 'sanitary', '100 drain from room 5-05 above', { kind: 'pipe', d: .114, lat: 'x', slope: 2, path: [P(19.3, 4200, 8), P(19.3, 3950, 8), P(19.3, 3901, 10.45)], tie: { to: 'SAN-1', pts: { 1: 'y', 2: 'yz' } }, pin: { 0: 'xyz', 1: 'xz', 2: 'x' }, connects: ['ST-S5R'], field: { x: [19, 20] }, cost: 350, spec: '100 cast iron, falls 2 % to the main', fix: 'Set by the washroom on the floor above. Its fall follows the main.' });
add('SN-B', 'sanitary', '100 drain from room 5-06 above', { kind: 'pipe', d: .114, lat: 'x', slope: 2, path: [P(28.7, 4200, 8), P(28.7, 3856, 8), P(28.7, 3807, 10.45)], tie: { to: 'SAN-1', pts: { 1: 'y', 2: 'yz' } }, pin: { 0: 'xyz', 1: 'xz', 2: 'x' }, connects: ['ST-S5R'], field: { x: [28, 29] }, cost: 350, spec: '100 cast iron, falls 2 % to the main', fix: 'Set by the washroom on the floor above. Its fall follows the main.' });
// ---- ductwork -------------------------------------------------------------------------------
add('SA-1', 'hvac', 'Main supply duct', { kind: 'duct', w: 1.0, h: .4, ins: .05, lat: 'z', path: [P(35.3, 3870, 15.2), P(35.3, 3870, 12.15), P(7.5, 3870, 12.15)], pin: { 0: 'xz', 1: 'x', 2: 'x' }, pre: { dz: -.6 }, field: { x: [9, 30], dy: -.09, low: [18, 30], note: 'hung, sealed, not wrapped; 90 mm low between x 18 and x 30' }, cost: 2400, spec: '1000 x 400 galvanized, 50 wrap (1100 x 500 finished)' });
add('EA-1', 'hvac', 'Main exhaust duct', { kind: 'duct', w: .5, h: .3, lat: 'z', path: [P(36.2, 3950, 15.2), P(36.2, 3950, 11.2), P(10, 3950, 11.2)], pin: { 0: 'xz', 1: 'x', 2: 'x' }, pre: { dz: -.46 }, field: { x: [12, 30] }, cost: 1500, spec: '500 x 300 galvanized, bare' });
add('SA-2', 'hvac', 'Supply duct, east leg', { kind: 'duct', w: .6, h: .3, ins: .05, lat: 'z', path: [P(47.2, 3900, 12.15), P(39.2, 3900, 12.15)], cost: 1100, field: { x: [40, 47.2] }, spec: '600 x 300 galvanized, 50 wrap, fed from the east riser' });
const SB = '300 x 150 galvanized, 25 wrap (350 x 200 finished)';
add('SB-A', 'hvac', 'Branch to VAV 4-05', { kind: 'duct', w: .3, h: .15, ins: .025, path: [P(20.4, 3760, 11.7), P(20.4, 3640, 11.4), P(20.4, 3640, 9.7)], tie: { to: 'SA-1', pts: { 0: 'yz', 1: 'z' } }, pin: { 2: 'z' }, also: { 0: 'VAV-A', 1: 'VAV-A', 2: 'VAV-A' }, pre: { dy: .13 }, connects: ['SA-1', 'VAV-A'], field: { x: [20, 21] }, cost: 450, spec: SB });
add('SB-B', 'hvac', 'Branch to VAV 4-06', { kind: 'duct', w: .3, h: .15, ins: .025, path: [P(25.7, 3745, 11.7), P(25.7, 3575, 11.4), P(25.7, 3575, 9.7)], tie: { to: 'SA-1', pts: { 0: 'yz', 1: 'z' } }, pin: { 2: 'z' }, also: { 0: 'VAV-B', 1: 'VAV-B', 2: 'VAV-B' }, pre: { dy: .195 }, connects: ['SA-1', 'VAV-B'], cost: 450, spec: SB });
add('VAV-A', 'hvac', 'VAV box, room 4-05', { kind: 'vav', box: B(20.4, 3445, 9.2, .6, 350, 1.0), lat: 'x', hand: 'E', access: .9, connects: ['SB-A', 'LP-A', 'HS-A', 'HR-A'], field: { x: [20, 21] }, cost: 600, spec: 'Terminal unit 600 x 1000 x 350, right-hand controls' });
add('VAV-B', 'hvac', 'VAV box, room 4-06', { kind: 'vav', box: B(25.7, 3400, 9.2, .6, 350, 1.0), lat: 'x', hand: 'W', access: .9, connects: ['SB-B', 'LP-B', 'HS-B', 'HR-B'], pre: { dx: 1.2, hand: 'E' }, cost: 600, spec: 'Terminal unit 600 x 1000 x 350' });
add('LP-A', 'hvac', 'Low pressure duct 4-05', { kind: 'duct', w: .35, h: .2, ins: .025, lat: 'x', path: [P(20.4, 3620, 8.7), P(20.4, 3620, 4.4)], tie: { to: 'VAV-A', pts: { 0: 'xy', 1: 'xy' } }, connects: ['VAV-A', 'HS-A', 'HR-A', 'DF-A1', 'DF-A2'], cost: 300, spec: '350 x 200 galvanized, 25 wrap' });
add('LP-B', 'hvac', 'Low pressure duct 4-06', { kind: 'duct', w: .35, h: .2, ins: .025, lat: 'x', path: [P(25.7, 3575, 8.7), P(25.7, 3575, 4.4)], tie: { to: 'VAV-B', pts: { 0: 'xy', 1: 'xy' } }, connects: ['VAV-B', 'HS-B', 'HR-B', 'DF-B1', 'DF-B2'], cost: 300, spec: '350 x 200 galvanized, 25 wrap' });
for (const [r, x, lx] of [['A', 21, 20.4], ['B', 27, 25.7]]) for (const [n, z] of [[1, 4.5], [2, 7.6]]) add(`DF-${r}${n}`, 'hvac', 'Supply diffuser', { kind: 'diffuser', box: B(x, 2752, z, .6, 90, .6), fix: RCP, connects: ['LP-' + r], spec: '600 x 600 lay-in diffuser, flex connection', flex: [P(lx, 3540, z), P(x, 3300, z), P(x, 2842, z)] });
add('TX-A', 'hvac', 'Washroom exhaust 4-05', { kind: 'pipe', round: 1, d: .15, lat: 'x', path: [P(18.9, 2790, 9.55), P(18.9, 3640, 9.55), P(18.9, 3640, 11.2), P(18.9, 3820, 11.2)], tie: { to: 'EA-1', pts: { 2: 'z', 3: 'yz' } }, pin: { 0: 'xyz', 1: 'xz', 2: 'x', 3: 'x' }, connects: ['EA-1', 'CG-A'], cost: 250, spec: '150 round spiral, bare' });
add('TX-B', 'hvac', 'Washroom exhaust 4-06', { kind: 'pipe', round: 1, d: .15, lat: 'x', path: [P(29.1, 2790, 9.55), P(29.1, 3570, 9.55), P(29.1, 3570, 11.2), P(29.1, 3820, 11.2)], tie: { to: 'EA-1', pts: { 2: 'z', 3: 'yz' } }, pin: { 0: 'xyz', 1: 'xz', 2: 'x', 3: 'x' }, connects: ['EA-1', 'CG-B'], cost: 250, spec: '150 round spiral, bare' });
// ---- sprinkler ------------------------------------------------------------------------------
add('FP-1', 'sprinkler', '100 sprinkler main', { kind: 'pipe', d: .114, lat: 'z', path: [P(7, 3300, 10.42), P(47, 3300, 10.42)], pre: { dy: .58 }, field: { x: [7, 30] }, cost: 700, spec: '100 steel, grooved' });
HEAD_X.forEach((x, i) => add('SH-' + String(i + 1).padStart(2, '0'), 'sprinkler', 'Corridor sprinkler drop and head', { kind: 'pipe', head: 1, d: .033, lat: 'z', path: [P(x, 3300, 10.42), P(x, 3480, 10.42), P(x, 3480, 11.55), P(x, 2762, 11.55)], tie: { to: 'FP-1', pts: { 0: 'yz', 1: 'z' } }, pin: { 2: 'xz', 3: 'xyz' }, connects: ['FP-1'], cost: 80, spec: '25 steel armover and drop, concealed pendent head' }));
for (const [r, x, pre] of [['A', 22.2, -1.0], ['B', 27.9, 0]]) {
  add('FB-' + r, 'sprinkler', `Sprinkler branch, room ${r === 'A' ? '4-05' : '4-06'}`, { kind: 'pipe', d: .042, lat: 'x', path: [P(x, 3300, 10.42), P(x, 3300, 2.6)], tie: { to: 'FP-1', pts: { 0: 'yz', 1: 'y' } }, connects: ['FP-1', `SR-${r}1`, `SR-${r}2`], pre: pre ? { dx: pre } : undefined, cost: 150, spec: '32 steel branch line' });
  for (const [n, z] of [[1, 2.7], [2, 7]]) add(`SR-${r}${n}`, 'sprinkler', 'Room sprinkler drop and head', { kind: 'pipe', head: 1, d: .033, lat: 'x', path: [P(x, 3300, z), P(x + .001, 3300, z), P(x + .001, 2762, z)], tie: { to: 'FB-' + r, pts: { 0: 'xy', 1: 'y' } }, pin: { 1: 'xz', 2: 'xyz' }, connects: ['FB-' + r], cost: 60, spec: '25 steel drop, concealed pendent head' });
}
// ---- piping rack: hydronic, domestic, medical gas. All bottoms ride one shared trapeze line --------
add('HWS', 'hydronic', '65 heating supply', { kind: 'pipe', d: .073, ins: .038, lat: 'z', path: [P(7, 3350, 11.75), P(47, 3350, 11.75)], pre: { dz: -.2 }, field: { x: [7, 16] }, cost: 650, spec: '65 steel, 38 insulation (149 finished)' });
add('HWR', 'hydronic', '65 heating return', { kind: 'pipe', d: .073, ins: .038, lat: 'z', path: [P(7, 3350, 11.925), P(47, 3350, 11.925)], pre: { dz: -.2 }, field: { x: [7, 16] }, cost: 650, spec: '65 steel, 38 insulation (149 finished)' });
for (const [n, x, z] of [['S', 36.72, 11.75], ['R', 36.97, 11.925]]) add(`HW${n}-R`, 'hydronic', `Heating ${n === 'S' ? 'supply' : 'return'} from the shaft`, { kind: 'pipe', d: .073, ins: .038, lat: 'x', path: [P(x, 3350, z), P(x, 3510, z), P(x, 3510, 15.2)], tie: { to: 'HW' + n, pts: { 0: 'yz', 1: 'z' } }, pin: { 0: 'x', 1: 'x', 2: 'xz' }, connects: ['HWS', 'HWR'], cost: 300, spec: '65 steel, 38 insulation' });
for (const [r, s, xs, xe] of [['A', 'S', 19.95, 20.18], ['A', 'R', 19.8, 20.18], ['B', 'S', 26.15, 25.92], ['B', 'R', 26.3, 25.92]]) { const z0 = s === 'S' ? 11.75 : 11.925, z1 = s === 'S' ? 8.55 : 8.4; add(`H${s}-${r}`, 'hydronic', `Reheat ${s === 'S' ? 'supply' : 'return'} to VAV ${r === 'A' ? '4-05' : '4-06'}`, { kind: 'pipe', d: .022, ins: .025, lat: 'x', path: [P(xs, 3350, z0), P(xs, 3525, z0), P(xs, 3525, z1), P(xe, 3525, z1)], tie: { to: 'HW' + s, pts: { 0: 'yz', 1: 'z' } }, also: { 0: 'VAV-' + r, 1: 'VAV-' + r, 2: 'VAV-' + r, 3: 'VAV-' + r }, connects: ['HWS', 'HWR', 'VAV-' + r, 'LP-' + r, `H${s === 'S' ? 'R' : 'S'}-${r}`], cost: 180, spec: '20 copper, 25 insulation (72 finished)' }); }
add('VG-1', 'hydronic', 'Heating isolation valve', { kind: 'valve', box: B(33, 3262, 11.75, .22, 176, .17), access: 'below', connects: ['HWS', 'HWR'], tie: { to: 'HWS', pts: { 0: 'yz' } }, lat: 'x', cost: 120, spec: '65 butterfly valve, handle to the underside' });
add('DCW', 'domestic', '50 domestic cold water', { kind: 'pipe', d: .054, ins: .025, lat: 'z', path: [P(7.5, 3350, 12.1), P(47, 3350, 12.1)], field: { x: [7.5, 14] }, cost: 420, spec: '50 copper, 25 insulation (104 finished)' });
add('DHW', 'domestic', '50 domestic hot water', { kind: 'pipe', d: .054, ins: .025, lat: 'z', path: [P(7.5, 3350, 12.235), P(47, 3350, 12.235)], cost: 420, spec: '50 copper, 25 insulation (104 finished)' });
add('DHR', 'domestic', '25 hot water recirculation', { kind: 'pipe', d: .028, ins: .025, lat: 'z', path: [P(7.5, 3350, 12.36), P(47, 3350, 12.36)], pre: { dz: -.037 }, cost: 300, spec: '25 copper, 25 insulation (78 finished)' });
for (const [r, x] of [['A', 18.45], ['B', 29.55]]) add('DC-' + r, 'domestic', `Cold water to washroom ${r === 'A' ? '4-05' : '4-06'}`, { kind: 'pipe', d: .022, ins: .025, lat: 'x', path: [P(x, 3350, 12.1), P(x, 3525, 12.1), P(x, 3525, 9.75), P(x, 2400, 9.75)], tie: { to: 'DCW', pts: { 0: 'yz', 1: 'z' } }, connects: ['DCW'], cost: 160, spec: '20 copper, 25 insulation (72 finished)' });
add('DC-C', 'domestic', 'Cold water to housekeeping', { kind: 'pipe', d: .028, ins: .025, lat: 'x', path: [P(38.68, 3350, 12.1), P(38.68, 3525, 12.1), P(38.68, 3525, 15.6)], tie: { to: 'DCW', pts: { 0: 'yz', 1: 'z' } }, pin: { 2: 'z' }, connects: ['DCW'], pre: { dx: .62 }, cost: 220, spec: '25 copper, 25 insulation (78 finished)' });
for (const [id, nm, d, z] of [['OXY', 'Oxygen', .035, 12.46], ['MA', 'Medical air', .028, 12.54], ['VAC', 'Medical vacuum', .054, 12.64]]) add(id, 'medgas', `${nm} main`, { kind: 'pipe', d, lat: 'z', path: [P(7.5, 3350, z), P(47, 3350, z)], cost: 380, spec: `${id === 'VAC' ? 50 : id === 'OXY' ? 32 : 25} copper, cleaned and capped, brazed` });
for (const [r, dir, x0] of [['A', -1, 23.8], ['B', 1, 24.2]]) [['OXY', 'oxygen', 12.46], ['MA', 'medical air', 12.54], ['VAC', 'vacuum', 12.64]].forEach(([id, nm, z], i) => { const x = +(x0 + dir * i * .1).toFixed(2); add(`${id}-${r}`, 'medgas', `Headwall ${nm} ${r === 'A' ? '4-05' : '4-06'}`, { kind: 'pipe', d: .022, lat: 'x', path: [P(x, 3350, z), P(x, 3525, z), P(x, 3525, 5 + i * .1), P(x, 1500, 5 + i * .1)], tie: { to: id, pts: { 0: 'yz', 1: 'z' } }, connects: ['OXY', 'MA', 'VAC'], cost: 160, spec: '20 copper, cleaned and capped, brazed' }); });
// ---- electrical ------------------------------------------------------------------------------
add('CT-1', 'tray', '450 cable tray', { kind: 'tray', w: .45, h: .1, lat: 'z', access: 'above', path: [P(7, 3080, 10.85), P(47, 3080, 10.85)], pre: { dy: .53, dz: .35 }, field: { x: [7, 24] }, cost: 800, spec: 'Ladder tray 450 x 100, keep 300 clear above for pulling cable' });
add('CB-1', 'conduit', 'Emergency power conduit bank', { kind: 'conduit', n: 4, w: .34, h: .06, lat: 'z', path: [P(7, 3350, 11.28), P(47, 3350, 11.28)], pre: { dy: -.51 }, field: { x: [7, 20] }, cost: 700, spec: 'Four 53 EMT on strut' });
add('CD-7', 'conduit', 'Fire alarm conduit crossing', { kind: 'pipe', d: .034, lat: 'x', path: [P(33.7, 2960, 11.0), P(33.7, 2960, 12.72)], pre: { dx: -.7 }, connects: ['CT-1'], cost: 60, spec: '27 EMT' });
add('PNL-1', 'conduit', 'Panel 4LP-1', { kind: 'panel', box: B(39.3, 500, 14.945, .6, 1500, .16), access: 'panel', fix: 'Wall and feeder are set. The panel stays; the space in front stays clear.', spec: '225 A panelboard, 600 wide' });
add('PNL-2', 'conduit', 'Panel 4EP-1', { kind: 'panel', box: B(40.2, 500, 14.945, .6, 1500, .16), access: 'panel', fix: 'Wall and feeder are set. The panel stays; the space in front stays clear.', spec: '225 A emergency panelboard, 600 wide' });
add('LV-1', 'lowvolt', 'Nurse call cabinet', { kind: 'cabinet', box: B(40.95, 900, 13.35, .5, 900, .6), lat: 'x', pre: { dx: -.55, dz: .75 }, cost: 250, spec: 'Wall cabinet 600 x 900 x 500 deep' });
export const byId = new Map(ELEMENTS.map((e) => [e.id, e]));
export const MODEL = { id: 'L4-NC', rev: 'Coordination set Rev D', FLOOR, SOFFIT, CEILING, CORRIDOR, ROOMS, SYSTEMS, ELEMENTS, FIELD_LOW, byId };
export default MODEL;
