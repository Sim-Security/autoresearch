// Level 6 pour 14 (slab east of x = 33.6): sleeve drawing SL-601 Rev 3 against the deck survey of Tuesday 6 October 2026.
// x, z in world metres. dia or w x l in millimetres. deck = what is nailed to the form today; null = not there.
export const POUR = { rect: [33.6, -.5, 54.5, 36.5], columns: [[36, 0], [45, 0], [54, 0], [36, 9], [45, 9], [54, 9], [36, 18], [45, 18], [54, 18], [36, 27], [45, 27], [54, 27], [36, 36], [45, 36], [54, 36]], openings: [['Mech shaft', [34.5, 14.5, 38, 17.5]], ['Stair B', [41.7, 14.5, 44.7, 21.5]]], zones: [['Elec room', [34.5, 18.5, 38, 21.5]]] };
export const NOTES = ['Sleeves to be within 20 mm of the drawing.', 'Sleeve inside diameter: finished pipe plus 50 mm at least, wrap included.', 'Nothing within 600 mm of a column face without written approval from Brightwater Structural.', 'Every sleeve tagged with trade and number.'];
const s = (id, trade, co, use, fin, x, z, size, deck, call, why, cost) => ({ id, trade, co, use, fin, x, z, size, deck, call, why, cost });
const same = (dx = 0, dz = 0, size) => ({ dx, dz, size });
export const SLEEVES = [
  s('P-01', 'sanitary', 'Northfork', '100 sanitary stack', 114, 39.2, 7.4, '200', same(8, -5), 'ok', 'Right size and 9 mm off the mark. Inside the 20 mm allowance.'),
  s('P-02', 'sanitary', 'Northfork', '100 sanitary stack', 114, 48.3, 7.4, '200', same(300, 4), 'move', 'It sits 300 mm east of the drawing. Someone pulled the tape from the wrong side of the column. The stack below is already in, so the sleeve must move.', 2400),
  s('P-03', 'domestic', 'Northfork', '38 cold water, 25 wrap', 91, 39.6, 7.4, '150', same(-6, 10), 'ok', 'Finished pipe is 91, plus 50 is 141. A 150 sleeve works.'),
  s('P-04', 'domestic', 'Northfork', '50 hot water, 25 wrap', 104, 39.95, 7.4, '200', same(5, 3, '150'), 'size', 'A 150 went in where the drawing calls for 200. Finished pipe is 104 and needs 154, so the wrap and firestop will not fit.', 1900),
  s('H-01', 'hydronic', 'Northfork', '65 heating supply, 38 wrap', 149, 43.6, 27.9, '200', same(-12, 7), 'ok', 'Finished pipe is 149. A 200 sleeve gives the 50 it needs.'),
  s('H-02', 'hydronic', 'Northfork', '65 heating return, 38 wrap', 149, 43.95, 27.9, '200', same(15, -4), 'ok', 'It is 16 mm off, inside the 20 mm allowance. Leave it alone.'),
  s('M-01', 'medgas', 'Northfork', '32 oxygen', 35, 46.6, 25.6, '100', same(2, 9), 'ok', 'Oxygen riser is where it should be and big enough.'),
  s('M-02', 'medgas', 'Northfork', '25 medical air', 28, 46.8, 25.6, '100', same(-4, -8), 'ok', 'Medical air riser is right.'),
  s('M-03', 'medgas', 'Northfork', '50 medical vacuum', 54, 47.05, 25.6, '150', null, 'add', 'There is no vacuum sleeve on the deck. Medical gas needs three risers here and has two. Counting risers against sleeves is the fastest check there is.', 2200),
  s('F-01', 'sprinkler', 'Rainguard', '100 standpipe', 114, 41.1, 13.7, '200', same(6, 6), 'ok', 'Standpipe sleeve is right.'),
  s('E-01', 'conduit', 'Voltline', 'Conduit bank box-out', null, 36.2, 20.1, '600 x 300', same(10, -6), 'ok', 'Box-out for the electrical room is the right size and the right way round.'),
  s('E-07', 'conduit', 'Voltline', 'Emergency feeder box-out', null, 36.6, 27, '300 x 300', same(0, 5), 'rfi', 'The deck matches the drawing, and the drawing is the problem. The box-out is 150 mm from the face of column D-5, where the slab carries its highest shear. Only the structural engineer can say yes.', 9000),
  s('V-01', 'hvac', 'Northfork', 'Exhaust duct box-out', null, 49.5, 22.6, '650 x 450', same(4, -3, '450 x 650'), 'turn', 'The box-out was built the wrong way round. The duct is 600 wide east to west. It will not go through a 450 opening.', 6500),
  s('LV-1', 'lowvolt', 'Signalworks', 'Nurse call and data', 60, 37.2, 22.6, '125', same(-9, 2), 'ok', 'Low voltage sleeve is right.'),
  s('D-01', 'sanitary', 'Northfork', '100 roof drain, 25 wrap', 164, 52.6, 13.4, '250', same(11, 9), 'ok', 'Roof drain is wrapped to stop condensation, so finished size is 164. A 250 sleeve works.'),
  { id: 'X-01', trade: 'structure', co: 'Unknown', use: 'Sleeve with no tag', fin: null, x: 50.7, z: 10.9, size: null, deck: { dx: 0, dz: 0, size: '150' }, call: 'owner', why: 'Nobody drew it and nobody tagged it. It is either a missing item on the drawing or a mistake. Ask all four trades today. If no one claims it, it comes out before the pour, because an unused sleeve is a hole in a fire-rated floor.', cost: 1200 },
];
export const CALLS = { ok: 'Good to pour', move: 'Move it', size: 'Swap it for the right size', turn: 'Turn it 90 degrees', add: 'Add the missing sleeve', rfi: 'Hold it and ask the structural engineer', owner: 'Find out whose it is today' };
