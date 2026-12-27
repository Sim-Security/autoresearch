// Pull plan board: four boards that teach production planning by doing it.
//   pull-l3      pull plan Level 3 east backward from the flag, find the handoffs nobody gave
//   constraints  six-week make-ready: find the constraint, give it one owner and one date, decide what can be committed
//   weekly-ppc   score last week's promises, compute percent plan complete, ask why, find the pattern
//   takt         level the wagons of a takt train and run it through six zones
// Data and judging are pure and exported so node tests can prove every board can be solved.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const tiltOf = (id) => { let n = 7; for (const c of id) n = (n * 31 + c.charCodeAt(0)) % 997; return ((n / 997 - .5) * 2.2).toFixed(2); };

// Paper colour by trade: [paper, fold]. Every sticky also carries its words, so colour is never the only cue.
export const PAPER = {
  hvac: ['#9ccdf5', '#6fa9d8'], sprinkler: ['#ff9d92', '#d9736a'], 'steel-studs': ['#cfc8ee', '#a49bcf'], drywall: ['#cfc8ee', '#a49bcf'],
  'medical-gas': ['#93dfb9', '#65b78f'], plumbing: ['#7fcfd4', '#55a5ab'], electrical: ['#ffc56e', '#d99a3e'], 'low-voltage': ['#eab2ec', '#c085c3'],
  labour: ['#e6dbb4', '#bdb084'], consultant: ['#ffffff', '#c9cdcd'], gc: ['#ffffff', '#c9cdcd'], painting: ['#ffb6cd', '#d98aa3'],
  ceilings: ['#c6e38a', '#9bbb5c'], insulation: ['#f3e2a0', '#cbb86c'], formwork: ['#dcc5a4', '#b39a75'],
};

// Hats follow the site colour code: white Kestrel Vale, green safety, blue mechanical and electrical, yellow concrete and labour,
// orange crane, red fire protection, grey interiors, black visitors, owner, designers.
const HAT = { white: '#fbfbf8', green: '#2f9e5b', blue: '#2f6fd0', yellow: '#f6c81e', grey: '#a3a8ad', red: '#d8402f', orange: '#ee7b22', black: '#2a2e31' };
export const PEOPLE = {
  ben: { name: 'Ben Achterberg', short: 'Ben', job: 'Sheet metal foreperson, Northfork Mechanical', hat: 'blue', skin: '#f0c7a4', beard: '#a0622f' },
  pete: { name: 'Pete Kowalchuk', short: 'Pete', job: 'Sprinkler foreperson, Rainguard', hat: 'red', skin: '#eebf9d', beard: '#8b8f92' },
  tasha: { name: 'Tasha Greene', short: 'Tasha', job: 'Drywall foreperson, Plumbline Interiors', hat: 'grey', skin: '#7a4a2e', hair: '#1f1713' },
  eli: { name: 'Eli Novak', short: 'Eli', job: 'Medical gas foreperson, Northfork Mechanical', hat: 'blue', skin: '#f1ceb0' },
  rosa: { name: 'Rosa Marin', short: 'Rosa', job: 'Plumbing foreperson, Northfork Mechanical', hat: 'blue', skin: '#c98d62', hair: '#2b1a12' },
  sunny: { name: 'Sunny Gill', short: 'Sunny', job: 'Electrical foreperson, Voltline Electric', hat: 'blue', skin: '#b87a4b', beard: '#1d1712' },
  kim: { name: 'Kim Tan', short: 'Kim', job: 'Low voltage foreperson, Signalworks', hat: 'blue', skin: '#ecc59a', hair: '#1b1b1f' },
  queenie: { name: 'Queenie Doyle', short: 'Queenie', job: 'Labour foreperson, Kestrel Vale', hat: 'yellow', skin: '#f0c4a6', hair: '#b4502a' },
  carl: { name: 'Carl Nyberg', short: 'Carl', job: 'Building inspector', hat: 'black', skin: '#f0cbb0', beard: '#d5d6d4' },
  dee: { name: 'Dee Francis', short: 'Dee', job: 'Painting foreperson, Fresh Coat', hat: 'grey', skin: '#8d5a3a', hair: '#2a1c18' },
  saoirse: { name: 'Saoirse Byrne', short: 'Saoirse', job: 'Ceilings foreperson, Trueline Finishes', hat: 'grey', skin: '#f6d6c1', hair: '#c4622d' },
  luis: { name: 'Luis Ortega', short: 'Luis', job: 'Formwork foreperson, Stonepath Concrete', hat: 'yellow', skin: '#c58b5f', beard: '#2a1d16' },
  noor: { name: 'Noor Haddad', short: 'Noor', job: 'Assistant superintendent, interiors', hat: 'white', skin: '#d8a277', hair: '#23180f' },
  ray: { name: 'Ray Delacroix', short: 'Ray', job: 'General superintendent', hat: 'white', skin: '#e9b896', beard: '#c9cbca' },
  grace: { name: 'Grace Mbeki', short: 'Grace', job: 'Project scheduler', hat: 'white', skin: '#6b4027', hair: '#17110e' },
  dana: { name: 'Dana Whitlock', short: 'Dana', job: 'Project manager', hat: 'white', skin: '#f1cdb2', hair: '#7a5230' },
  jun: { name: 'Jun Park', short: 'Jun', job: 'Project coordinator', hat: 'white', skin: '#efcaa2', hair: '#17181a' },
  viktor: { name: 'Viktor Hale', short: 'Viktor', job: 'MEP coordinator', hat: 'white', skin: '#eac3a6', beard: '#5d5148' },
  mateo: { name: 'Mateo Silva', short: 'Mateo', job: 'Field coordinator', hat: 'white', skin: '#cf9a70', beard: '#30231b' },
  ife: { name: 'Ife Adeyemi', short: 'Ife', job: 'HSE coordinator', hat: 'green', skin: '#5f3a24', hair: '#130e0c' },
  helen: { name: 'Helen Marsh', short: 'Helen', job: 'Infection prevention, hospital', hat: 'black', skin: '#f3d3bd', hair: '#c9b48d' },
  tomas: { name: 'Tomas Halden', short: 'Tomas', job: 'Architect, Halden + Osei', hat: 'black', skin: '#eec6aa', beard: '#6e6257' },
  ana: { name: 'Ana Duarte', short: 'Ana', job: 'Curtain wall foreperson, Clearline Glazing', hat: 'grey', skin: '#d6a27c', hair: '#3a2418' },
  yuki: { name: 'Yuki Mori', short: 'Yuki', job: 'Install lead, Meridian Imaging Install', hat: 'black', skin: '#efcda6', hair: '#17181a' },
  walt: { name: 'Walt Jennings', short: 'Walt', job: 'Tower crane operator, Highline Crane', hat: 'orange', skin: '#e7b694', beard: '#dadbd9' },
  anya: { name: 'Anya Petrov', short: 'Anya', job: 'Commissioning agent, Clearpath', hat: 'black', skin: '#f5d8c5', hair: '#8c4b2b' },
};

/* ------------------------------ board 1: pull plan ------------------------------ */
export const PULL = {
  days: 30, maxCrews: 4,
  lanes: [['ben', 'hvac', 'Duct'], ['pete', 'sprinkler', 'Sprinkler'], ['tasha', 'steel-studs', 'Drywall'], ['eli', 'medical-gas', 'Med gas'], ['rosa', 'plumbing', 'Plumbing'], ['sunny', 'electrical', 'Electrical'], ['kim', 'low-voltage', 'Low volt'], ['queenie', 'labour', 'Labour'], ['carl', 'consultant', 'Inspection'], ['dee', 'painting', 'Paint'], ['saoirse', 'ceilings', 'Ceilings']],
  // needs: [giver, what they need, what they say when it comes too late]. has: needs already met today. hidden: nobody brought this sticky.
  work: [
    { id: 'above', by: 'carl', d: 1, k: 'Above', t: 'Above-ceiling inspection', s: 'Above\nceiling', full: 'Above-ceiling inspection, Carl with Lena Kowalski', crew: 0, say: 'Last look before the tiles. I want everything done and nothing hidden.', gives: 'Signed: the ceiling can close',
      needs: [['grid', 'Grid hung, every tile still out', 'Ring me when the grid is up. I am not coming twice.'], ['sprk', 'Sprinkler lines tested', 'No test sheet, no signature.']] },
    { id: 'board', by: 'tasha', d: 3, k: 'Board', t: 'Hang board', full: 'Hang board, both sides, 8 rooms', crew: 6, say: 'Three days, six hands. Read my needs before you walk away from that sticky.', gives: 'Walls closed, screws set',
      needs: [['inwall', 'Walls inspected and signed', 'If I cover that wall before it is signed, I am the one taking it back down.'], ['insul', 'Batts in the walls', 'Once I close it, nobody is getting a batt in there.'], ['enclose', 'Dry, heated rooms', 'Wet board goes in the bin. I am not hanging it beside an open window hole.']] },
    { id: 'duct', by: 'ben', d: 4, k: 'Duct', t: 'Overhead duct', full: 'Hang overhead duct, mains and branches', crew: 4, say: 'Give me an empty floor and I fly. The big stuff goes up before the walls do.', gives: 'Mains up, floor clear for walls', has: ['Hanger inserts in and pull tested'], needs: [] },
    { id: 'grid', by: 'saoirse', d: 2, k: 'Grid', t: 'Ceiling grid', full: 'Ceiling grid, hung and level', crew: 3, say: 'Two days, level to the laser. Tiles stay in the box until Carl has been.', gives: 'Grid in, tiles still out',
      needs: [['paint', 'First coat on the walls', 'Paint on my grid is a replacement, not a touch-up.'], ['sprk', 'Sprinkler lines tested', 'If Pete has a leak, I want to hear about it before my grid is under it.']] },
    { id: 'elec', by: 'sunny', d: 4, k: 'Wire', t: 'In-wall electrical', full: 'In-wall boxes, conduit and wire', crew: 5, say: 'Four days if I get all eight rooms at once. Hand them to me one by one and it is six.', gives: 'Boxes in, conduit open for Kim',
      needs: [['studs', 'Studs standing', 'You have my boxes in before the studs. Nice trick if you can do it.']] },
    { id: 'tape', by: 'tasha', d: 4, k: 'Tape', t: 'Tape and sand', full: 'Tape, three coats, sand', crew: 4, say: 'Mud dries when it dries. Four days, and the heat stays on.', gives: 'Smooth walls, dust swept up',
      needs: [['board', 'Board up, screws set', 'Tape what?']] },
    { id: 'gas', by: 'eli', d: 3, k: 'Gas', t: 'Medical gas pipe', full: 'In-wall medical gas pipe, brazed', crew: 2, say: 'Three days to braze. That is pipe in the wall. It is not a tested system, so do not write that down.', gives: 'Lines brazed, not tested yet',
      needs: [['studs', 'Walls framed, headwalls marked', 'I braze to outlets in a wall. Somebody has to build the wall.']] },
    { id: 'paint', by: 'dee', d: 2, k: 'Prime', t: 'Prime, first coat', full: 'Prime and first coat', crew: 3, say: 'Two days. Final coat comes after the ceiling, so nobody lean a ladder on it and call me.', gives: 'First coat on',
      needs: [['tape', 'Walls sanded and dusted', 'I paint it, Tasha sands it, I paint it again. Who is paying for that?']] },
    { id: 'studs', by: 'tasha', d: 4, k: 'Studs', t: 'Frame walls', full: 'Frame full-height walls, 8 rooms', crew: 6, say: 'Four days for eight rooms. Studs go right to the slab, so I want the big duct up first.', gives: 'Open studs, both sides',
      needs: [['duct', 'Big duct up, so I frame under it', 'Studs first? Then Ben is cutting holes in my walls to get his duct through.']] },
    { id: 'plumb', by: 'rosa', d: 4, k: 'Pipe', t: 'In-wall plumbing', full: 'In-wall water, waste and toilet carriers', crew: 4, say: 'Four days with my own test in it. Water finds every mistake, so I look for them first.', gives: 'Pipe in and tested, wall open',
      needs: [['studs', 'Walls framed', 'I cannot strap pipe to a chalk line.']] },
    { id: 'sprk', by: 'pete', d: 3, k: 'Pipe', t: 'Sprinkler branch', full: 'Sprinkler branch lines and water test', crew: 3, say: 'Three days with the test. I bend around duct. Duct does not bend around me.', gives: 'Lines tested, ready for drops',
      needs: [['duct', 'Duct up first', 'I go in before Ben and I am taking pipe down next week. Swap us.']] },
    { id: 'lv', by: 'kim', d: 2, k: 'Data', t: 'Nurse call, data', full: 'Nurse call and data rough-in', crew: 2, say: 'Two days, labelled at both ends. My cable rides in Sunny\'s conduit.', gives: 'Cable in and labelled',
      needs: [['elec', 'Sunny\'s boxes and conduit', 'I pull cable through Sunny\'s conduit. It has to exist first.']] },
    { id: 'backing', by: 'tasha', d: 1, k: 'Back', t: 'Backing', full: 'Backing for headwalls, handrails and TVs', crew: 2, say: 'One day. Forget it and someone is opening a finished wall to hang a handrail.', gives: 'Solid fixing in the wall',
      needs: [['studs', 'Studs standing', 'Backing screws to studs. No studs, no backing.']] },
    { id: 'enclose', hidden: true, by: 'queenie', d: 3, k: 'Tent', t: 'Temporary enclosure', full: 'Temporary enclosure and heat, east face', crew: 4, say: 'Three days for the frame, the reinforced poly and the heaters. Then nobody cuts a window in it.', gives: 'Dry rooms, heaters running', has: ['East edge guardrail in place'], needs: [] },
    { id: 'inwall', hidden: true, by: 'carl', d: 1, k: 'Insp', t: 'In-wall inspection', s: 'In-wall\ninspection', full: 'In-wall inspection, Carl with Lena Kowalski', crew: 0, say: 'Book me ahead. I look at open walls, not at photos of them.', gives: 'Walls signed, clear to cover',
      needs: [['elec', 'Boxes and wire in', 'I look at a wall once. Everything in it has to be there.'], ['plumb', 'Plumbing in and tested', 'Rosa is still working in that wall. Move me later.'], ['mgtest', 'Medical gas test sheet', 'I need a signed gas test in my hand, not a promise.'], ['lv', 'Nurse call and data in', 'Kim has cable to pull yet. That is not a finished wall.'], ['backing', 'Backing in', 'Where does the headwall fix to? Backing first.']] },
    { id: 'mgtest', hidden: true, by: 'eli', d: 1, k: 'Test', t: 'Gas pressure test', s: 'Gas\ntest', full: 'Medical gas pressure test, walls open', crew: 2, say: 'One day, gauge on, walls open so I can find a leak with my eyes. Then I sign it.', gives: 'Pressure held, test sheet signed',
      needs: [['gas', 'Gas lines brazed', 'There is nothing to test yet.']] },
    { id: 'insul', hidden: true, by: 'tasha', d: 1, k: 'Batts', t: 'Insulation', full: 'Insulation and sound batts', crew: 4, say: 'One day. Batts hide everything, so they go in after the signature.', gives: 'Batts in, ready for board',
      needs: [['inwall', 'Walls signed first', 'Batts cover the pipe. Carl will make me pull them out to look.'], ['enclose', 'Dry rooms', 'A wet batt is garbage. Close that face up first.']] },
  ],
  // Who gives a need that nobody has put on the wall
  find: {
    inwall: { ask: 'Who has to give that?', options: [
      { by: 'tasha', t: 'Check the walls ourselves as we board', d: 1, say: 'Once my board is up the inspector needs X-ray eyes. He will make me take it down.' },
      { by: 'carl', t: 'In-wall inspection, all trades, walls open', d: 1, ok: 1, say: 'Book me ahead, and have every trade finished. I look at open walls, not at photos of them.' },
      { by: 'sunny', t: 'Send photos of the boxes', d: 1, say: 'Photos are good for the record. They do not sign the inspection card.' }] },
    insul: { ask: 'Who puts them in, and when?', options: [
      { by: 'rosa', t: 'Pipe insulation on the water lines', d: 1, say: 'That is insulation on my pipe. It does nothing for noise between two patient rooms.' },
      { by: 'dee', t: 'Acoustic sealant when we paint', d: 1, say: 'I can seal around the edge. That is not a batt in the middle of the wall.' },
      { by: 'tasha', t: 'Insulation and sound batts, after inspection', d: 1, ok: 1, say: 'I will put a crew on that. One day, right after the signature and before the board.' }] },
    enclose: { ask: 'The east face is still open. Who fixes that?', options: [
      { by: 'queenie', t: 'Temporary enclosure and heat, east face', d: 3, ok: 1, say: 'Now you are talking. Three days, framed and sealed, heaters running.' },
      { by: 'ana', t: 'Wait for the permanent curtain wall', d: 10, say: 'My fabricator is three weeks late already. Wait for me and you wait a long time.' },
      { by: 'ben', t: 'Run the new air handlers for heat', d: 1, say: 'Through drywall dust? You will be buying the hospital new filters and cleaning every coil.' }] },
    mgtest: { ask: 'Who gives Carl that sheet?', options: [
      { by: 'anya', t: 'Leave it for commissioning', d: 2, say: 'By then it is behind board and paint. If it leaks, you open every room to find it.' },
      { by: 'eli', t: 'Medical gas pressure test, walls open', d: 1, ok: 1, say: 'I was waiting for someone to ask. Brazed is not tested. One day, walls open, then I sign.' },
      { by: 'pete', t: 'Add it to the sprinkler water test', d: 1, say: 'My test is water. Put water in a medical gas line and you are replacing the line.' }] },
  },
};
const pullById = Object.fromEntries(PULL.work.map((w) => [w.id, w]));
const laneOf = (w) => PULL.lanes.findIndex((l) => l[0] === w.by);
const laneTrade = (w) => PULL.lanes[laneOf(w)][1];

// pos: id -> start day (0 = 30 working days before the flag). found: hidden work the player has uncovered.
export function judgePull(pos, found = []) {
  const known = PULL.work.filter((w) => !w.hidden || found.includes(w.id)), isKnown = (id) => known.some((w) => w.id === id), on = (id) => pos[id] != null;
  const links = [], clashes = [];
  for (const w of known) for (const [giver, text, bad] of w.needs) links.push({ from: giver, to: w.id, text, bad, state: !isKnown(giver) ? 'open' : !on(w.id) || !on(giver) ? 'wait' : pos[giver] + pullById[giver].d > pos[w.id] ? 'late' : 'kept' });
  for (let i = 0; i < known.length; i++) for (let j = i + 1; j < known.length; j++) { const a = known[i], b = known[j]; if (a.by === b.by && on(a.id) && on(b.id) && pos[a.id] < pos[b.id] + b.d && pos[b.id] < pos[a.id] + a.d) clashes.push([a.id, b.id]); }
  const crews = Array.from({ length: PULL.days }, (_, d) => new Set(known.filter((w) => w.crew && on(w.id) && d >= pos[w.id] && d < pos[w.id] + w.d).map((w) => w.by)).size);
  const crowd = crews.map((n, d) => (n > PULL.maxCrews ? d : -1)).filter((d) => d >= 0), placed = known.filter((w) => on(w.id));
  return {
    known, links, clashes, crews, crowd, placed: placed.length, total: known.length, first: placed.length ? Math.min(...placed.map((w) => pos[w.id])) : PULL.days,
    kept: links.filter((l) => l.state === 'kept').length, open: links.filter((l) => l.state === 'open'), late: links.filter((l) => l.state === 'late'),
    ready: placed.length === known.length && links.every((l) => l.state === 'kept') && !clashes.length && !crowd.length,
  };
}

/* ------------------------------ board 2: constraints ------------------------------ */
// bad = index of the line that is not ready (-1 = nothing in the way). Owners and dates carry a grade: 2 right, 1 works but not best, 0 wrong.
const CHECKS = ['Drawings and answers', 'Material', 'People', 'Equipment and access', 'Work before this', 'Permits and inspections'];
export const CONS = {
  weeks: ['12 Oct', '19 Oct', '26 Oct', '2 Nov', '9 Nov', '16 Nov'],
  tasks: [
    { id: 'l4duct', wk: 0, by: 'ben', paper: 'hvac', chip: 'L4 duct', t: 'Hang main supply duct, Level 4 corridor, grid 3 to 5', start: 'Wed 14 Oct', bad: 0,
      ev: ['RFI-0412: duct, 200 mm drain and cable tray share one 1.2 m ceiling space. Open 9 days, no answer.', 'Duct fabricated, on two carts in the yard.', 'Four sheet metal workers confirmed.', 'Two scissor lifts on Level 4, inspected Monday.', 'Hanger inserts in and pull tested.', 'Overhead inspection booked for the 22nd.'],
      log: 'RFI-0412 unanswered: which service moves', why: 'Everything Ben needs is on site except the answer. If the drain wins the space, the duct on those carts is the wrong shape.',
      own: [['ben', 0, 'I asked the question. I cannot answer it too.'], ['viktor', 2, 'Mine. I will put the three routes in front of Priya tomorrow and walk away with one.'], ['jun', 1, 'I will log it and chase it daily. Viktor is the one who can settle which service moves.'], ['ray', 0, 'I can raise my voice at a drain. It will not move.']],
      date: [['Wed', '7 Oct', 0, 'Tomorrow? Priya has not seen the routes. A date nobody believes is not a promise.'], ['Thu', '8 Oct', 2, 'Good. We have the answer in hand when we commit the week on Friday, and Ben keeps two shop days.'], ['Tue', '13 Oct', 0, 'That is the night before the crew starts. If the duct changes, they stand there and watch Ben remake it.']] },
    { id: 'l4ins', wk: 0, by: 'rosa', paper: 'plumbing', chip: 'L4 drill', t: 'Drill and set hanger inserts, Level 4 west', start: 'Tue 13 Oct', bad: -1,
      ev: ['RFI-0398 answered 2 October, sketch attached to the drawing.', '600 inserts and anchors on the floor.', 'Two plumbers, both trained on the drill and dust shroud.', 'Hammer drills, shrouds and vacuums on Level 4.', 'Layout marked and checked. Slab scanned, rebar marked.', 'No permit needed. Noise is inside site hours.'],
      why: 'Every line has evidence behind it: an answer, a count, names, a check. That is a task you can promise.' },
    { id: 'l3box', wk: 0, by: 'sunny', paper: 'electrical', chip: 'L3 boxes', t: 'In-wall boxes and conduit, Level 3 west, rooms 1 to 12', start: 'Tue 13 Oct', bad: 1,
      ev: ['Drawings current, headwall heights confirmed.', 'Boxes on the floor for rooms 1 to 8. Rooms 9 to 12 short-shipped.', 'Crew of five confirmed.', 'Baker scaffolds and cordless tools on the floor.', 'Walls framed in all twelve rooms.', 'In-wall inspection asked for on the 23rd.'],
      log: 'Boxes for rooms 9 to 12 short-shipped', why: 'Eight rooms can start on Tuesday. The other four cannot, whatever the plan says.',
      own: [['jun', 0, 'I can log it, but the order is Voltline\'s. The supplier will not talk to me.'], ['sunny', 2, 'My order, my supplier, my problem. I will get a truck number, not a maybe.'], ['noor', 1, 'I can lean on it. Sunny holds the purchase order, so he should hold the date.'], ['tasha', 0, 'I framed the rooms. What do you want me to do, whittle boxes?']],
      date: [['Thu', '15 Oct', 2, 'Right. The crew reaches room 9 on Friday the 16th. Boxes the day before keeps them moving.'], ['Fri', '16 Oct', 0, 'That is the day they reach room 9. Boxes at ten in the morning means a crew standing around from seven.'], ['Tue', '20 Oct', 0, 'The crew finishes room 8 on Thursday. That leaves them two days with nothing to do.']] },
    { id: 'l6form', wk: 1, by: 'luis', paper: 'formwork', chip: 'L6 forms', t: 'Fly deck formwork for pour 15, Level 6 east', start: 'Tue 20 Oct', bad: 3,
      ev: ['Shoring drawings stamped and on site.', 'Panels and beams in the laydown yard.', 'Crew of twelve confirmed.', 'Tower crane: formwork, rebar and curtain wall all booked 07:00 to 10:00, Tuesday to Thursday.', 'Pour 14 is Thursday 8 October. Strength results due before we load it.', 'Pre-pour checklist started.'],
      log: 'Three trades booked on one crane hook, 07:00 to 10:00', why: 'One hook cannot make three lifts at once. The first trade there works and two crews wait in the wind.',
      own: [['walt', 0, 'I lift what the board says. I do not write the board.'], ['luis', 0, 'I would give the hook to me. Go ask rebar how they feel about that.'], ['mateo', 1, 'I can draw the lift schedule tonight. The trades will only accept it from Ray.'], ['ray', 2, 'Mine. One hook, one list, and I am the one they get to be mad at.']],
      date: [['Wed', '7 Oct', 1, 'Early is fine, but rebar has not given its lift list yet. You will write it twice.'], ['Thu', '15 Oct', 2, 'Good. The hook list is settled before Friday\'s meeting, so everyone promises around the same plan.'], ['Tue', '20 Oct', 0, 'That is start day. Three crews find out at the hook, at seven in the morning.']] },
    { id: 'l2tape', wk: 1, by: 'tasha', paper: 'drywall', chip: 'L2 tape', t: 'Tape and finish, Level 2 corridor, north side', start: 'Mon 19 Oct', bad: -1,
      ev: ['Finish levels marked on the room schedule.', 'Compound and tape on Level 2, kept warm.', 'Crew of four confirmed.', 'Scaffolds on the floor, lights up.', 'Board hung and screws checked by Lena.', 'In-wall inspection signed 1 October.'],
      why: 'Clear a full week early. Remember this one: ready work is worth having in your pocket.' },
    { id: 'link', wk: 2, by: 'queenie', paper: 'labour', chip: 'L2 bridge', t: 'Open the hospital wall at the link bridge, Level 2', start: 'Mon 26 Oct', bad: 5,
      ev: ['Demolition drawing issued for construction.', 'Bins, bags and sticky mats on hand.', 'Crew of three, infection control orientation done.', 'Route from the bridge to the hoist agreed.', 'Barrier walls and door built and sealed.', 'Infection control permit not signed. Negative pressure alarm logged twice last week.'],
      log: 'Infection control permit: pressure alarms', why: 'There are patients on the other side of that wall. Without a signed permit and steady negative pressure, nobody opens it.',
      own: [['helen', 1, 'I sign when the readings hold. Somebody on your side has to make them hold.'], ['queenie', 0, 'I can sweep around the machine. I cannot sign for the hospital.'], ['ife', 2, 'Mine. I will find out why the alarm trips and bring Helen a clean week of readings.'], ['tomas', 0, 'The drawing is issued. The air in the room is not something I can draw.']],
      date: [['Wed', '7 Oct', 0, 'We do not even know why it trips yet. Give Ife time to find it.'], ['Fri', '16 Oct', 2, 'Right. Helen wants to see a clean week before she signs, and that leaves her one.'], ['Fri', '23 Oct', 0, 'Fixed on Friday, open the wall on Monday? Helen has no clean week to look at.']] },
    { id: 'l3board', wk: 3, by: 'tasha', paper: 'drywall', chip: 'L3 board', t: 'Insulate and board, Level 3 east', start: 'Tue 3 Nov', bad: 4,
      ev: ['Wall types and heights confirmed.', 'Board ordered, delivery set for 2 November.', 'Crew of six confirmed.', 'Hoist slot booked for stocking.', 'East face open to the weather. Curtain wall is late and no temporary enclosure is ordered.', 'In-wall inspection to be booked by Noor.'],
      log: 'No temporary enclosure on the east face', why: 'Board, batts and mud all need dry, heated rooms. The curtain wall is late, so something else has to close that face.',
      own: [['ana', 0, 'My units are late from the fabricator. I cannot close that face any sooner.'], ['noor', 2, 'Mine. I will order the poly and heaters and put Queenie\'s crew on it.'], ['queenie', 1, 'I will build it. Somebody has to order it and give me the days, and that is Noor.'], ['tasha', 0, 'I am the one who needs it. That does not make it mine.']],
      date: [['Fri', '9 Oct', 0, 'The material is not even ordered. Three days from now is a wish.'], ['Thu', '15 Oct', 0, 'The heaters are two weeks out. Write that date down and it slips in front of everybody.'], ['Wed', '28 Oct', 2, 'Good. The heaters land, Queenie gets her three days, and the rooms get some heat before the board arrives.']] },
    { id: 'mri', wk: 5, by: 'yuki', paper: 'gc', chip: 'L1 MRI', t: 'Install RF shield panels, MRI room, Level 1', start: 'Mon 16 Nov', bad: 1,
      ev: ['Shield layout agreed with the magnet supplier.', 'Panels not released. Shop drawings with the architect since 22 September. Four weeks to make after approval.', 'Two installers booked from 16 November.', 'Wall opening left out on the east side.', 'Floor recess poured and checked flat.', 'Shield test booked before finishes.'],
      log: 'RF shield shop drawings not returned', why: 'Six weeks away looks far. Four of those weeks belong to the factory, and the factory has not started.',
      own: [['jun', 2, 'Mine. I will call Tomas today, get a return date and send the release the same hour.'], ['yuki', 0, 'I put panels up. I cannot approve my own drawings.'], ['tomas', 1, 'It is in my pile. I need somebody to tell me it is the top of the pile.'], ['dana', 0, 'I will hear about it if it slips. It should not need me yet.']],
      date: [['Fri', '16 Oct', 2, 'Right. Four weeks in the factory from the 16th lands the panels just before the 16th of November.'], ['Fri', '23 Oct', 0, 'Add four weeks and it is 20 November. The installers arrive on the 16th to an empty room.'], ['Fri', '30 Oct', 0, 'Add four weeks. The panels land at the end of November and the installers have gone to another job.']] },
  ],
  // Friday 9 October commitment meeting. best: go | part | back | hold
  release: [
    { task: 'l4ins', best: 'go', news: 'Nothing has changed. Crew, inserts and layout are all still there.', why: { go: 'Clear on every line, so Rosa can promise it. Commit it.', part: 'Nothing is holding any part of it. Breaking it up only costs Rosa a second trip.', back: 'It is due this week and it is ready. Backlog is for work you do not need yet.', hold: 'You are holding ready work. Rosa\'s crew will find something else to do, and it will not be yours.' } },
    { task: 'l4duct', best: 'part', news: 'The answer came Thursday. The drain stays. The duct flattens to 1,200 x 350 either side of grid 4 and the tray moves north. The sections up to the transition are already built. Ben has to make the flat pieces and two transitions, ready Friday the 16th.', why: { go: 'At grid 4 the crew would be waiting for the flat pieces. That is a promise you already know will break.', part: 'Up to the transition nothing changed, so that goes. The flat section waits for its pieces. Smaller promise, kept.', back: 'This duct feeds everything behind it. The clear half should be moving this week.', hold: 'Half of it is ready. Hold all of it and you lose three good days for a few fittings.' } },
    { task: 'l3box', best: 'part', news: 'Sunny has a truck number. Boxes for rooms 9 to 12 land Thursday the 15th.', why: { go: 'Twelve rooms depends on a truck that is still on the road. Promise what you hold in your hand.', part: 'Rooms 1 to 8 are a promise. Rooms 9 to 12 go in the next plan once the boxes are counted.', back: 'Eight rooms are ready and due. They belong in the plan, not behind it.', hold: 'Eight rooms of good work, parked for four rooms of boxes.' } },
    { task: 'l2tape', best: 'back', news: 'Clear, and not due until the 19th. Tasha asks if you want it this week.', why: { go: 'It works, but nobody needs it this week, and it takes tapers off work somebody does need.', part: 'There is nothing to break off. The question is whether anyone needs it yet.', back: 'That is workable backlog: ready, useful, not urgent. If a promise falls over on Wednesday, the crew has somewhere to go.', hold: 'It is ready. Holding it hides good work from the crew that may need it on Wednesday.' } },
    { task: 'link', best: 'hold', news: 'Ife found a torn door seal and replaced it. Two clean days of readings. Queenie\'s crew is free and wants to open the wall early.', why: { go: 'No permit, two days of readings, and patients on the other side. This is how a project gets shut down.', part: 'You cannot open part of a wall into an occupied hospital. The permit covers all of it.', back: 'Backlog means ready to go. This is not ready until Helen signs.', hold: 'Two clean days is not a clean week, and Helen has not signed. A free crew is never the reason to open that wall.' } },
  ],
};
const RELEASE = { go: ['Commit it', 'It goes in next week\'s plan'], part: ['Commit part of it', 'Promise only what is clear'], back: ['Keep as backlog', 'Ready, but not needed yet'], hold: ['Hold it', 'Stays in make-ready'] };

/* ------------------------------ board 3: weekly work plan ------------------------------ */
export const REASONS = { mat: 'Material not at the work', pre: 'Work before it not finished', insp: 'Inspection or approval', info: 'Drawing or answer missing', crew: 'Crew short', wx: 'Weather' };
export const PPC = {
  promises: [
    { id: 'p1', by: 'queenie', paper: 'labour', t: 'Clear and sweep Level 4 west for layout', days: '10000', ev: 'Clear by Monday 14:00, layout started on time. By Wednesday it was dirty again.', done: true, why: 'The promise was a clean floor for layout on Monday, and layout got it. Wednesday\'s mess is a new job.' },
    { id: 'p2', by: 'ben', paper: 'hvac', t: 'Hang 42 m of supply duct, Level 4 corridor', days: '11110', ev: '38 m is up. The last joint is on the floor. Ben says basically done.', done: false, why: 'Basically done is not done. The next crew cannot follow a duct with a gap in it, so it counts as a miss.', reason: 'mat',
      whys: ['We ran out of time on Thursday.', 'Because we lost Wednesday morning. The last cart of duct sat on the ground.', 'Because the hoist was full of drywall until half past ten.'], fix: 'Out of time was the symptom. The duct was on site and could not get upstairs.' },
    { id: 'p3', by: 'rosa', paper: 'plumbing', t: 'Set 12 toilet carriers, Level 3 west', days: '11100', ev: 'Twelve set, bolted and plumb. Lena checked four.', done: true, why: 'Twelve promised, twelve set. Done.' },
    { id: 'p4', by: 'eli', paper: 'medical-gas', t: 'Pressure test medical gas, Level 3 west, zone 1', days: '00010', ev: 'Gauge held. Test sheet signed Thursday 15:10.', done: true, why: 'Held and signed. The paper is part of the work.' },
    { id: 'p5', by: 'pete', paper: 'sprinkler', t: 'Water test branch lines, Level 4 zone 2, witnessed', days: '00001', ev: 'Lines filled and holding. Carl is coming Monday to witness it.', done: false, why: 'The promise said witnessed. The pipe is ready, the promise is not.', reason: 'insp',
      whys: ['Carl was not here on Friday.', 'He was on another site. He got the call on Thursday afternoon.', 'I figured someone in the trailer had booked him.'], fix: 'Nobody owned the booking. An inspection is a task with a person and a date, the same as the pipe.' },
    { id: 'p6', by: 'tasha', paper: 'steel-studs', t: 'Frame rooms 1 to 6, Level 3 west', days: '11111', ev: 'All six framed. Mateo checked two against the layout drawing.', done: true, why: 'Six for six, and checked.' },
    { id: 'p7', by: 'kim', paper: 'low-voltage', t: 'Pull nurse call cable, rooms 1 to 4, Level 3 west', days: '00011', ev: 'Rooms 1 and 2 pulled. Cable reels reached the floor Thursday at 11:00.', done: false, why: 'Two rooms of four. No half marks in this count.', reason: 'mat',
      whys: ['We started late.', 'The reels were not on the floor until eleven on Thursday.', 'They were in the yard since Tuesday. I could not get a turn on the hoist.'], fix: 'The cable was a short hoist ride away for two days. That is material not at the work.' },
    { id: 'p8', by: 'sunny', paper: 'electrical', t: 'Rough in boxes, rooms 1 to 6, Level 3 west', days: '01111', ev: 'Six rooms boxed. Heights checked against the headwall drawing.', done: true, why: 'Six rooms, right heights. Done.' },
    { id: 'p9', by: 'dee', paper: 'painting', t: 'Prime Level 2 corridor, both sides', days: '00110', ev: 'South side primed. North side is still being sanded.', done: false, why: 'One side of two. Dee could not have done more, and it is still a miss. PPC scores the plan, not the person.', reason: 'pre',
      whys: ['The north wall was not ready for me.', 'Tasha\'s last coat was still wet on Wednesday.', 'The heater on that side went off overnight, so the mud did not dry.'], fix: 'The wall before her was not finished. The heater is worth its own line in the log.' },
    { id: 'p10', by: 'luis', paper: 'formwork', t: 'Close deck formwork for pour 14, west half', days: '11110', ev: 'Closed and surveyed Thursday. Bea signed the elevations.', done: true, why: 'Closed, checked and signed.' },
    { id: 'p11', by: 'saoirse', paper: 'ceilings', t: 'Hang ceiling grid, operating room 1, Level 2', days: '01100', ev: 'One bay still open at the end of the week. Everything else is level.', done: false, why: 'One open bay holds up the ceiling inspection for the whole room. Miss.', reason: 'mat',
      whys: ['We were short of main runners for the last bay.', 'They were delivered Tuesday. They were still on the ground.', 'Long bundles need the hoist to themselves, and it was booked solid until Friday.'], fix: 'Delivered to site is not delivered to the work.' },
    { id: 'p12', by: 'tasha', paper: 'drywall', t: 'Stock 120 sheets of board, Level 3 west', days: '01100', ev: '120 sheets on the floor by Wednesday 10:30, stacked flat along the walls.', done: true, why: 'All 120, on time. Keep that 10:30 in mind.' },
  ],
  history: [['24 Aug', 10, 14], ['31 Aug', 9, 14], ['7 Sep', 9, 13], ['14 Sep', 8, 13], ['21 Sep', 8, 13], ['28 Sep', 7, 12]],
  tally: { mat: 12, pre: 6, insp: 4, info: 3, crew: 2, wx: 1 },
  // The twelve material misses: paper, trade, level, day, where the material was waiting
  misses: [['hvac', 'Duct', 'L4', 'Wed', 'Hoist'], ['low-voltage', 'Low volt', 'L3', 'Thu', 'Hoist'], ['ceilings', 'Ceilings', 'L2', 'Wed', 'Hoist'], ['drywall', 'Drywall', 'L3', 'Tue', 'Supplier'], ['hvac', 'Duct', 'L4', 'Tue', 'Hoist'], ['plumbing', 'Plumbing', 'L3', 'Wed', 'Hoist'], ['electrical', 'Electrical', 'L4', 'Thu', 'Hoist'], ['plumbing', 'Plumbing', 'L4', 'Mon', 'Hoist'], ['ceilings', 'Ceilings', 'L2', 'Tue', 'Yard'], ['electrical', 'Electrical', 'L3', 'Wed', 'Hoist'], ['sprinkler', 'Sprinkler', 'L4', 'Thu', 'Hoist'], ['hvac', 'Duct', 'L5', 'Fri', 'Yard']],
};
export const ppcOf = (list) => { const kept = list.filter((p) => p.done).length; return { kept, made: list.length, ppc: Math.round(kept / list.length * 100) }; };

/* ------------------------------ board 4: takt ------------------------------ */
export const TAKT = {
  zones: 6, window: 52, takts: [3, 4, 5], spare: .9, start: [['track', 'hang'], ['duct', 'dins', 'sprk'], ['tray'], ['studs', 'back'], ['plumb', 'gas', 'elec'], ['lv', 'insp'], ['batt', 'board', 'tape'], ['prime']],
  packs: [
    { id: 'track', by: 'tasha', paper: 'steel-studs', t: 'Track', full: 'Layout and top track', d: 1, after: [], no: 'Lines and track come first. Everybody works off them.' },
    { id: 'hang', by: 'ben', paper: 'hvac', t: 'Hangers', full: 'Hangers and supports', d: 1.5, after: ['track'], no: 'I hang off the layout. Lines on the slab first, then hangers.' },
    { id: 'duct', by: 'ben', paper: 'hvac', t: 'Duct', full: 'Duct mains and branches', d: 3, after: ['hang'], no: 'Duct goes on hangers. Ask me how I know.' },
    { id: 'dins', by: 'ben', paper: 'insulation', t: 'Wrap', full: 'Duct insulation', d: 1, after: ['duct'], no: 'Wrap what? The duct has to be up and leak checked first.' },
    { id: 'sprk', by: 'pete', paper: 'sprinkler', t: 'Sprink\u00adler', full: 'Sprinkler mains and branches', d: 1.5, after: ['duct'], no: 'I go in before the duct and I am moving pipe for free. No thanks.' },
    { id: 'tray', by: 'sunny', paper: 'electrical', t: 'Tray', full: 'Cable tray and overhead conduit', d: 2, after: ['duct'], no: 'Tray fits around duct. It does not work the other way.' },
    { id: 'studs', by: 'tasha', paper: 'steel-studs', t: 'Studs', full: 'Full-height studs', d: 2.5, after: ['duct', 'sprk', 'tray'], no: 'Let the overhead crews clear out first. I am not framing around their lifts.' },
    { id: 'back', by: 'tasha', paper: 'steel-studs', t: 'Backing', full: 'Backing for headwalls and rails', d: .5, after: ['studs'], no: 'Backing screws to studs. Studs first.' },
    { id: 'plumb', by: 'rosa', paper: 'plumbing', t: 'Plumb\u00ading', full: 'In-wall plumbing', d: 2, after: ['studs'], no: 'I need a wall to put it in.' },
    { id: 'gas', by: 'eli', paper: 'medical-gas', t: 'Med gas', full: 'In-wall medical gas, brazed and tested', d: 1.5, after: ['studs'], no: 'No framed wall, no headwall, no gas outlets.' },
    { id: 'elec', by: 'sunny', paper: 'electrical', t: 'Elec\u00adtrical', full: 'In-wall boxes, conduit and wire', d: 1.5, after: ['studs'], no: 'Boxes need studs. Every time.' },
    { id: 'lv', by: 'kim', paper: 'low-voltage', t: 'Data', full: 'Nurse call and data', d: 1, after: ['elec'], no: 'I follow Sunny. My cable rides in his conduit.' },
    { id: 'insp', by: 'carl', paper: 'consultant', t: 'Inspect', full: 'In-wall inspection', d: .5, after: ['back', 'plumb', 'gas', 'elec', 'lv'], no: 'Every trade out of the wall, then call me.' },
    { id: 'batt', by: 'tasha', paper: 'drywall', t: 'Batts', full: 'Insulation and sound batts', d: .5, after: ['insp'], no: 'Batts before the inspection? Carl will have me pull every one.' },
    { id: 'board', by: 'tasha', paper: 'drywall', t: 'Board', full: 'Hang board', d: 2.5, after: ['batt', 'dins'], no: 'I am not covering a wall nobody has finished.' },
    { id: 'tape', by: 'tasha', paper: 'drywall', t: 'Tape', full: 'Tape, coat and sand', d: 2.5, after: ['board'], no: 'Board, then tape. In that order since forever.' },
    { id: 'prime', by: 'dee', paper: 'painting', t: 'Prime', full: 'Prime walls', d: 1, after: ['tape'], no: 'Prime wet mud and it peels. Let Tasha finish.' },
  ],
};
const packById = Object.fromEntries(TAKT.packs.map((p, i) => [p.id, { ...p, i }]));
export const taktDays = (wagons, zones, takt) => (wagons + zones - 1) * takt;
const wagonOf = (wagons) => { const at = {}; wagons.forEach((w, i) => w.forEach((id) => { at[id] = i; })); return at; };
export function judgeTakt(wagons, takt) {
  let n = wagons.length; while (n > 1 && !wagons[n - 1].length) n--;
  const at = wagonOf(wagons), load = wagons.map((w) => w.reduce((s, id) => s + packById[id].d, 0)), order = TAKT.packs.filter((p) => p.after.some((q) => at[q] > at[p.id])).map((p) => p.id), over = [], tight = [], thin = [];
  load.forEach((l, i) => { if (i >= n) return; const k = l / takt; if (k > 1.0001) over.push(i); else if (k > TAKT.spare + .0001) tight.push(i); if (k < .5) thin.push(i); });
  const days = taktDays(n, TAKT.zones, takt); return { load, over, tight, thin, order, n, days, late: Math.max(0, days - TAKT.window), ok: !over.length && !order.length && days <= TAKT.window };
}
// Null if the pack may sit in wagon w, otherwise the pack whose foreperson objects
export function taktBlock(wagons, id, w) { const at = wagonOf(wagons); if (packById[id].after.some((q) => at[q] > w)) return packById[id]; return TAKT.packs.find((p) => p.after.includes(id) && at[p.id] < w) || null; }

/* ------------------------------ tasks ------------------------------ */
export const TASKS = [
  { id: 'pull-l3', title: 'Pull plan Level 3 east', short: 'Pull plan, L3 east', brief: 'Pull plan eight patient rooms backward from ready for ceiling close, and find the handoffs nobody gave.', roles: ['superintendent', 'field-coordinator', 'scheduler', 'project-coordinator'], asks: 'What should happen, and in what order?', time: '10 min', who: 'noor',
    say: 'The flag is "ready for ceiling close", thirty working days out. We start at the flag and work back. Every foreperson has a sticky: how long, what they need, what they give.',
    how: [['Start at the flag', 'Ask what has to be true the day before. Drag that sticky up, then ask again.'], ['Match every need', 'Tap a sticky to read it. If nobody on the wall gives what it needs, find who does.'], ['Mind the rooms', 'One crew per trade, and no more than four crews in the eight rooms on any day.']] },
  { id: 'constraints', title: 'Six-week make-ready', brief: 'Screen eight tasks for constraints, give each constraint one owner and one date, then decide what can be committed.', roles: ['project-coordinator', 'field-coordinator', 'superintendent', 'project-manager'], asks: 'What can happen, and what is in the way?', time: '9 min', who: 'noor',
    say: 'The schedule says what should start. My job is to find out what can. Six weeks out there is still time to clear the road. On Monday morning there is not.',
    how: [['Find the constraint', 'Read the check sheet for each task and circle the line that is not ready.'], ['One owner, one date', 'Pick the person who can really clear it, and a date that leaves time to use the answer.'], ['Commit on Friday', 'Only clear work goes in the weekly plan. Part of a task can be clear.']] },
  { id: 'weekly-ppc', title: 'Weekly plan and PPC', brief: 'Score last week\'s twelve promises, compute percent plan complete, ask why, and find the pattern.', roles: ['superintendent', 'field-coordinator', 'project-manager', 'scheduler'], asks: 'What did we promise, and what did we do?', time: '8 min', who: 'ray',
    say: 'Twelve promises last week. I want to know how many were kept, and why the rest were not. I do not care whose fault it is. I care what we fix.',
    how: [['Done or not done', 'No percentages. Either the next crew can use it or they cannot.'], ['Ask why, more than once', 'The first answer is a symptom. Keep asking until you reach something you can change.'], ['Look across weeks', 'One miss is bad luck. The same reason twelve times is how the job is set up.']] },
  { id: 'takt', title: 'Takt train, Level 5', brief: 'Level the wagons and pick a beat so crews flow through six zones with nobody stacked and nobody waiting.', roles: ['superintendent', 'scheduler', 'project-manager'], asks: 'How do we repeat it, zone after zone?', time: '7 min', who: 'grace',
    say: 'Level 5 is twenty-four rooms. I cut it into six zones of four. Every wagon of work gets the same number of days in a zone, then everyone moves one zone over. We have 52 working days.',
    how: [['Pick the beat', 'The takt is how many days each wagon gets in a zone.'], ['Level the wagons', 'Drag work between wagons until no stack goes over the red line.'], ['Leave some spare', 'A wagon at 100 percent has no room for a bad day. Aim for 90 or less.']] },
];
const taskById = Object.fromEntries(TASKS.map((t) => [t.id, t]));
const LESSONS = {
  'pull-l3': ['Pull from the milestone back, and let the person doing the work set the duration.', 'A need with no giver is a hole in the plan. Look hardest for tests, inspections and weather protection, because no trade thinks of them as theirs.', 'Never cover work that has not been tested and signed. Check your project spec and local authority for who has to witness it.'],
  constraints: ['A constraint has one named owner and one date. "Mechanical" is not an owner and "ASAP" is not a date.', 'Set the date from the day you need to use the answer, then take off fabrication and drying time.', 'Commit only what is clear, split what is half clear, and keep some ready work in backlog.'],
  'weekly-ppc': ['PPC is promises kept divided by promises made. Nearly done counts as zero, because the next crew cannot use nearly.', 'PPC measures how good the planning is. Use it to blame people and they will promise less and hide more.', 'Fix the most common reason across trades first. It is usually the way the site runs, not one crew.'],
  takt: ['Total days = (wagons + zones - 1) x takt. Fewer wagons or a shorter beat both shorten the job.', 'The slowest wagon sets the pace, so move work or people to it before you push anyone else.', 'Keep some spare inside each beat. It is what stops one bad day in one zone from reaching all six.'],
};

/* ------------------------------ view helpers ------------------------------ */
let h, icon; // set in init from sim.ui
function face(id, mood = 'flat', size = 44) {
  const p = PEOPLE[id], ink = '#15181a', vest = p.hat === 'orange' || p.hat === 'yellow' ? '#ff8a2b' : '#cfe32f';
  const mouth = { flat: 'M20.5 31.5h7', good: 'M19.500 30.500q4.500 4 9 0', bad: 'M20 32.500q4-3 8 0', talk: 'M21 30.500h6q-.5 3.500-3 3.500t-3-3.500z' }[mood];
  const brow = mood === 'bad' ? 'M17.500 22.500l4 1.300M30.500 22.500l-4 1.300' : 'M17.500 23h4M26.500 23h4';
  const el = document.createElement('span'); el.className = 'pp-face'; el.style.width = el.style.height = size + 'px';
  el.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 48c0-8 7-11 18-11s18 3 18 11z" fill="${vest}" stroke="${ink}" stroke-width="1.5"/><path d="M16 38.500V48M32 38.500V48" stroke="#f3f5f4" stroke-width="3"/>`
    + (p.hair ? `<path d="M12.500 20h23v11q0 6-4 7h-15q-4-1-4-7z" fill="${p.hair}"/>` : '') + `<path d="M15 20h18v8q0 10-9 10t-9-10z" fill="${p.skin}" stroke="${ink}" stroke-width="1.3"/>`
    + (p.beard ? `<path d="M15 27q1.500 2 4 1.500 5-1.500 10 0 2.500.5 4-1.500v2q-1 9-9 9t-9-9z" fill="${p.beard}"/>` : '')
    + `<path d="${brow}" stroke="${ink}" stroke-width="1.3" stroke-linecap="round"/><circle cx="19.700" cy="25.800" r="1.2" fill="${ink}"/><circle cx="28.300" cy="25.800" r="1.2" fill="${ink}"/><path d="${mouth}" fill="${mood === 'talk' ? '#7c2b22' : 'none'}" stroke="${ink}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<path d="M12.500 19.500Q12.500 7 24 7t11.500 12.500z" fill="${HAT[p.hat]}" stroke="${ink}" stroke-width="1.5"/><path d="M21 7.600v9.400M27 7.600v9.400" stroke="${p.hat === 'black' ? '#fff' : ink}" stroke-opacity=".35" stroke-width="1.2"/><path d="M9.500 19.500h29" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/><path d="M9.500 19.500h29" stroke="${HAT[p.hat]}" stroke-width="2" stroke-linecap="round"/></svg>`;
  return el;
}
// One paper note. Used on every board, so a trade always looks the same.
function note(paper, attrs, ...kids) { const [c, d] = PAPER[paper] || PAPER.gc; const { style, class: cls, ...rest } = attrs || {}; return h('div', { ...rest, class: 'pp-st' + (cls ? ' ' + cls : ''), style: { '--c': c, '--d': d, ...style } }, h('div', { class: 'pp-paper' }, kids)); }
function voice() {
  const box = h('div', { class: 'pp-voice', role: 'status', 'aria-live': 'polite' });
  box.say = (id, text, mood = 'talk') => { box.replaceChildren(face(id, mood, 46), h('p', null, h('b', null, PEOPLE[id].short), h('span', null, text))); box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop'); };
  return box;
}
const field = (label, value, cls) => h('div', { class: 'pp-field' + (cls ? ' ' + cls : '') }, h('small', null, label), h('b', null, value));
// A fingertip covers about 44 px. When it lands beside a note that is smaller than that, it still meant the note.
const nearNote = (e, list) => { if (e.pointerType === 'mouse') return null; let best = null, bd = 1e9; for (const el of list) { const r = el.getBoundingClientRect(), px = Math.max(0, 44 - r.width) / 2, py = Math.max(0, 44 - r.height) / 2; if (e.clientX < r.left - px || e.clientX > r.right + px || e.clientY < r.top - py || e.clientY > r.bottom + py) continue; const d = Math.hypot(e.clientX - (r.left + r.right) / 2, e.clientY - (r.top + r.bottom) / 2); if (d < bd) { bd = d; best = el; } } return best; };
// The boards move their own paper. Without this the browser still thinks a flick is a scroll, and swallows the next tap as "stop scrolling".
const ownTouch = (el, mine) => el.addEventListener('touchmove', (e) => { if (e.cancelable && mine()) e.preventDefault(); }, { passive: false });
const capture = (el, id) => { try { el.setPointerCapture(id); } catch { /* pointer already gone, or synthetic */ } };

/* ------------------------------ view: pull plan ------------------------------ */
function viewPull(ctx) {
  const { root } = ctx, D = PULL.days, FLAG = 78, LANES = PULL.lanes.length, RAIL = 66;
  const S = Object.assign({ pos: {}, found: [], read: [], wrong: 0, checks: 0, hints: 0 }, ctx.load('pull-l3'));
  let z = 1, x = 0, y = 0, colW = 46, laneH = 82, sel = null, J = judgePull(S.pos, S.found), fresh = null, locked = false, buffer = null;
  const strip = h('div', { class: 'pp-strip' }), headIn = h('div', { class: 'pp-in' }), railIn = h('div', { class: 'pp-in' }), footIn = h('div', { class: 'pp-in' }), inn = h('div', { class: 'pp-in' }), view = h('div', { class: 'pp-view' }, inn);
  const wall = h('div', { class: 'pp-wall', style: { '--rail': RAIL + 'px' } }, h('div', { class: 'pp-corner' }, h('span', null, 'Days'), h('span', null, 'to flag')), h('div', { class: 'pp-headr' }, headIn), h('div', { class: 'pp-rail' }, railIn), view, h('div', { class: 'pp-footl' }, 'Crews'), h('div', { class: 'pp-foot' }, footIn), h('div', { class: 'pp-zoom' }, [['minus', 'Zoom out', 1 / 1.35], ['plus', 'Zoom in', 1.35]].map(([ic, name, k]) => h('button', { type: 'button', 'aria-label': name, data: { act: ic }, onClick: () => zoomTo(z * k) }, icon(ic, 22)))));
  const talk = voice(), dock = h('div', { class: 'pp-dock' }), box = h('div', { class: 'pp-pull' }, strip, wall, h('div', { class: 'pp-side' }, talk, dock)); root.replaceChildren(box);
  const save = () => ctx.save('pull-l3', S), dur = (id) => pullById[id].d, who = (id) => PEOPLE[pullById[id].by].short, rejudge = () => { J = judgePull(S.pos, S.found); };

  /* geometry: zoom changes the layout, not a CSS scale, so words stay sharp and readable */
  const size = () => ({ w: view.clientWidth, h: view.clientHeight });
  const flagLabel = h('span', null, 'Ready for ceiling close');
  const place = () => { const v = size(); x = clamp(x, 0, Math.max(0, D * colW + FLAG - v.w)); y = clamp(y, 0, Math.max(0, LANES * laneH - v.h)); inn.style.transform = `translate(${-x}px,${-y}px)`; headIn.style.transform = footIn.style.transform = `translateX(${-x}px)`; railIn.style.transform = `translateY(${-y}px)`; flagLabel.style.top = y + Math.min(v.h, LANES * laneH) / 2 + 'px'; flagLabel.style.fontSize = clamp(v.h / 10, 16, 26) + 'px'; };
  const metrics = () => { colW = 46 * z; laneH = Math.max(clamp((ctx.wide && root.clientHeight < 520 ? 62 : 82) * z, 40, 112), Math.min(82, view.clientHeight / LANES)); };
  const minZ = () => clamp((size().w - FLAG) / D / 46, .15, 1);
  const zoomTo = (nz, cx = size().w / 2, cy = size().h / 2) => { const dx = (x + cx) / colW, dy = (y + cy) / laneH; z = clamp(nz, minZ(), 1.7); metrics(); x = dx * colW - cx; y = dy * laneH - cy; drawWall(); };
  let glide = 0;
  const glideTo = (tx, ty) => { cancelAnimationFrame(glide); if (ctx.still) { x = tx; y = ty; return place(); } const x0 = x, y0 = y, t0 = performance.now(); const go = (t) => { const k = clamp((t - t0) / 260, 0, 1), e = 1 - (1 - k) ** 3; x = x0 + (tx - x0) * e; y = y0 + (ty - y0) * e; place(); if (k < 1) glide = requestAnimationFrame(go); }; glide = requestAnimationFrame(go); };
  const laneY = (id) => { const l = laneOf(pullById[id]); return clamp(y, (l + 1) * laneH - size().h + 6, l * laneH - 6); };
  const showSticky = (id) => { const s = S.pos[id]; glideTo(s == null ? x : clamp(x, (s + dur(id)) * colW - size().w + 30, s * colW - 30), laneY(id)); };

  /* the wall */
  function drawHead() {
    const cells = []; for (let w = 0; w < D / 5; w++) cells.push(h('div', { class: 'pp-wk', style: { left: w * 5 * colW + 'px', width: 5 * colW + 'px' } }, colW > 24 ? plural(D / 5 - w, 'week') + ' before' : D / 5 - w + (colW > 11 ? ' wk' : '')));
    if (colW >= 21) for (let d = 0; d < D; d++) cells.push(h('div', { class: 'pp-dn', style: { left: d * colW + 'px', width: colW + 'px' } }, D - d));
    headIn.replaceChildren(...cells, h('div', { class: 'pp-wk pp-fl', style: { left: D * colW + 'px', width: FLAG + 'px' } }, 'Flag'));
    footIn.replaceChildren(...J.crews.flatMap((n, d) => (n ? [h('div', { class: 'pp-cr' + (n > PULL.maxCrews ? ' bad' : ''), style: { left: d * colW + 'px', width: colW + 'px', '--f': colW >= 9 ? 1 : n / PULL.maxCrews } }, colW >= 9 ? n : '')] : [])));
  }
  // What a note says depends on the room it has: full name, short name up the side, then one word, then colour alone.
  const label = (w, wpx, hpx) => {
    if (hpx > 50) return wpx >= 62 ? [w.t, ''] : wpx < 26 ? null : wpx >= 34 ? [w.s || w.t, 'up'] : [w.s ? w.s.split('\n')[0] : w.k, 'up'];
    const need = w.k.length * 6.6 + 11; if (wpx >= w.t.length * 6.8 + 14) return [w.t, 'one']; return wpx >= need ? [w.k, 'one'] : wpx >= 15 && hpx >= need - 5 ? [w.k, 'up'] : null;
  };
  function stickyNode(id) {
    const w = pullById[id], wpx = w.d * colW - 4, hpx = laneH - 9, open = S.read.includes(id) && J.links.some((l) => l.to === id && l.state === 'open'), bad = J.late.some((l) => l.to === id) || J.clashes.some((c) => c.includes(id)), say = label(w, wpx, hpx);
    return note(laneTrade(w), { class: (say ? say[1] : '') + (sel === id ? ' sel' : '') + (bad ? ' bad' : '') + (fresh === id ? ' settle' : '') + (w.crew ? '' : ' hold'), data: { st: id }, tabindex: 0, role: 'button', 'aria-label': `${w.t}, ${plural(w.d, 'day')}, starts day ${D - S.pos[id]}`, style: { left: S.pos[id] * colW + 2 + 'px', top: laneOf(w) * laneH + 5 + 'px', width: wpx + 'px', height: hpx + 'px', '--r': tiltOf(id) * (wpx > 120 ? .5 : 1) + 'deg' } },
      say && h('span', { class: 'pp-t' }, say[0]), wpx >= 62 && hpx > 50 && h('span', { class: 'pp-d' }, plural(w.d, 'day')), open && h('i', { class: 'pp-q' }, '?'));
  }
  function drawLinks() {
    let s = '';
    for (const l of J.links) {
      const late = l.state === 'late'; if (!late && !(l.state === 'kept' && (l.to === sel || l.from === sel))) continue;
      const a = pullById[l.from], b = pullById[l.to], x1 = (S.pos[l.from] + a.d) * colW - 2, y1 = (laneOf(a) + .5) * laneH, x2 = S.pos[l.to] * colW + 1, y2 = (laneOf(b) + .5) * laneH, k = late ? 34 : clamp((x2 - x1) / 2, 14, 60), c = late ? 'late' : 'kept';
      s += `<path d="M${x1} ${y1}C${x1 + k} ${y1} ${x2 - k} ${y2} ${x2 - 5} ${y2}" class="${c}"/><path d="M${x2 - 9} ${y2 - 5}l9 5-9 5z" class="${c}h"/><circle cx="${x1}" cy="${y1}" r="3.5" class="${c}h"/>`;
      if (late) { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; s += `<path d="M${mx - 7} ${my - 7}l14 14M${mx + 7} ${my - 7}l-14 14" class="late"/>`; }
    }
    return h('div', { class: 'pp-links', html: `<svg width="${D * colW + FLAG}" height="${LANES * laneH}">${s}</svg>` });
  }
  function drawWall() {
    metrics(); const H = LANES * laneH, cur = sel ? laneOf(pullById[sel]) : -1; inn.style.setProperty('--cw', colW + 'px'); place();
    const parts = PULL.lanes.map((l, i) => h('div', { class: 'pp-lane' + (cur === i ? ' cur' : ''), style: { top: i * laneH + 'px', height: laneH + 'px', width: D * colW + 'px' } }));
    for (const d of J.crowd) parts.push(h('div', { class: 'pp-crowd', style: { left: d * colW + 'px', width: colW + 'px', height: H + 'px' } }));
    if (buffer) parts.push(h('div', { class: 'pp-buffer', style: { left: buffer.at * colW + 'px', width: buffer.n * colW + 'px', height: H + 'px' } }, h('span', null, `${buffer.n}-day buffer`)));
    parts.push(h('div', { class: 'pp-flag', style: { left: D * colW + 'px', width: FLAG + 'px', height: H + 'px' } }, flagLabel));
    parts.push(...J.known.filter((w) => S.pos[w.id] != null).map((w) => stickyNode(w.id)), drawLinks()); inn.replaceChildren(...parts); drawHead();
    railIn.replaceChildren(...PULL.lanes.map((l, i) => h('div', { class: 'pp-ln' + (cur === i ? ' cur' : ''), style: { top: i * laneH + 'px', height: laneH + 'px', '--c': PAPER[l[1]][0] } }, laneH > 58 && face(l[0], 'flat', 34), h('b', null, l[2])))); fresh = null;
  }
  function drawStrip() {
    const spare = J.placed === J.total ? J.first + (buffer?.n || 0) : null;
    strip.replaceChildren(field('On the wall', `${J.placed}/${J.total}`), field('Handoffs', `${J.kept}/${J.links.length}`), field('Days spare', spare == null ? '-' : spare, spare != null && spare < 1 ? 'red' : ''), h('button', { class: 'btn btn-primary', type: 'button', data: { act: 'walk' }, disabled: locked, onClick: walk }, 'Walk the wall'));
  }

  /* the dock: stickies still in hand, or the card of the selected one */
  function drawDock() {
    if (locked) return; if (sel) return dock.replaceChildren(card(sel)); const left = J.known.filter((w) => S.pos[w.id] == null);
    dock.replaceChildren(h('div', { class: 'pp-trayhead' }, h('b', null, left.length ? `${left.length} still in hand` : 'All on the wall'), h('button', { class: 'pp-link', type: 'button', data: { act: 'hint' }, onClick: hint }, 'Ask Noor')),
      left.length ? h('div', { class: 'pp-tray' }, left.map((w) => note(laneTrade(w), { data: { st: w.id, tray: 1 }, tabindex: 0, role: 'button', 'aria-label': `${w.t}, ${PEOPLE[w.by].short}, ${plural(w.d, 'day')}`, class: w.crew ? '' : 'hold', style: { '--r': tiltOf(w.id) + 'deg' } }, h('span', { class: 'pp-t' }, w.t), h('span', { class: 'pp-d' }, h('b', null, plural(w.d, 'day')), PEOPLE[w.by].short))))
        : h('p', { class: 'pp-hint' }, J.kept === J.links.length ? 'Every need has a giver. Walk the wall with the forepeople.' : 'Some needs are still not met. Tap a sticky to read what it needs.'));
  }
  const MARK = { kept: ['check', 'ok', 'Kept'], late: ['x', 'no', 'Too late'], wait: ['clock', 'wait', 'Not on the wall yet'], open: ['warn', 'no', 'Nobody gives this yet'], has: ['check', 'ok', 'Already done'] };
  function needRow(id, l) {
    const [ic, k, words] = MARK[l.state], sub = l.state === 'open' || l.state === 'has' ? words : `${words}: ${who(l.from)}, ${pullById[l.from].t.toLowerCase()}`;
    return h('li', { class: 'pp-need ' + k }, icon(ic, 20), h('div', null, h('b', null, l.text), h('span', null, sub)), l.state === 'open' && h('button', { class: 'btn btn-go', type: 'button', data: { find: l.from }, onClick: () => finder(id, l.from, l.text) }, 'Who gives it?'));
  }
  function card(id) {
    const w = pullById[id], on = S.pos[id] != null, p = PEOPLE[w.by]; if (!S.read.includes(id)) { S.read.push(id); save(); queueMicrotask(drawWall); }
    const rows = [...(w.has || []).map((text) => ({ text, state: 'has' })), ...J.links.filter((l) => l.to === id)];
    return h('div', { class: 'pp-card' },
      h('div', { class: 'pp-cardhead' }, note(laneTrade(w), { data: on ? {} : { st: id, tray: 1 }, class: 'mini', style: { '--r': '-1deg' } }, h('span', { class: 'pp-t' }, plural(w.d, 'day'))), h('div', null, h('h2', null, w.full), h('p', null, w.crew ? `${p.name}, crew of ${w.crew}` : 'Hold point. Nothing gets covered without it.')), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close card', data: { act: 'close' }, onClick: () => select(null) }, icon('x'))),
      h('div', { class: 'pp-cardbody' }, h('h3', null, 'Needs'), h('ul', null, rows.map((l) => needRow(id, l))), h('h3', null, 'Gives'), h('p', { class: 'pp-gives' }, w.gives)),
      on ? h('div', { class: 'pp-nudge' }, h('button', { class: 'btn', type: 'button', 'aria-label': 'One day earlier', data: { act: 'earlier' }, onClick: () => nudge(id, -1) }, icon('back', 18), 'Earlier'), h('button', { class: 'btn', type: 'button', 'aria-label': 'One day later', data: { act: 'later' }, onClick: () => nudge(id, 1) }, 'Later', h('span', { class: 'pp-flip' }, icon('back', 18))), h('button', { class: 'btn', type: 'button', data: { act: 'down' }, onClick: () => unpin(id) }, 'Take down'))
        : h('p', { class: 'pp-hint' }, 'Drag the sticky up, or tap the day it should start.'));
  }
  const drawAll = () => { rejudge(); drawWall(); drawStrip(); drawDock(); };
  function select(id, quiet) { sel = id; drawAll(); if (!id) return; if (S.pos[id] != null) showSticky(id); else glideTo(x, laneY(id)); if (!quiet) talk.say(pullById[id].by, pullById[id].say); }

  /* moving stickies */
  function react(id) {
    const w = pullById[id], late = J.late.find((l) => l.to === id) || J.late.find((l) => l.from === id), s = S.pos[id];
    if (late) return talk.say(pullById[late.to].by, late.bad, 'bad');
    if (J.clashes.some((c) => c.includes(id))) return talk.say(w.by, 'I have one crew on this floor. They cannot be on two stickies the same day.', 'bad');
    if (w.crew && J.crowd.some((d) => d >= s && d < s + w.d)) return talk.say('ray', 'Five crews in eight rooms. Nobody can set down a ladder. Spread them out.', 'bad');
    talk.say(w.by, w.say, 'good');
  }
  function pin(id, day) { S.pos[id] = clamp(Math.round(day), 0, D - dur(id)); fresh = id; sel = null; save(); drawAll(); react(id); ctx.sound('paper'); }
  function unpin(id) { delete S.pos[id]; sel = null; save(); drawAll(); talk.say(pullById[id].by, 'Fine, I will hold on to it. Tell me when.', 'flat'); }
  function nudge(id, d) { S.pos[id] = clamp(S.pos[id] + d, 0, D - dur(id)); save(); drawAll(); showSticky(id); react(id); }

  /* finger, mouse and pinch */
  const pts = new Map(); let g = null, raf = 0;
  const local = (e) => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, viewBox = () => { const v = view.getBoundingClientRect(), r = root.getBoundingClientRect(); return { l: v.left - r.left, t: v.top - r.top, w: v.width, h: v.height }; };
  function lift(e) {
    const w = pullById[g.id]; [g.px, g.py] = local(e); g.mode = 'drag'; g.w = w.d * colW - 4; g.h = laneH - 9; g.ox = g.tray ? g.w / 2 : clamp(g.gx, 0, g.w); g.oy = (g.tray ? g.h / 2 : clamp(g.gy, 0, g.h)) + (e.pointerType === 'mouse' ? 0 : 34); // a finger must not hide the sticky it holds
    g.ghost = note(laneTrade(w), { class: 'ghost' + (g.w < 62 ? ' up' : '') + (w.crew ? '' : ' hold'), style: { width: g.w + 'px', height: g.h + 'px' } }, h('span', { class: 'pp-t' }, g.w >= 62 ? w.t : w.k), g.w >= 62 && h('span', { class: 'pp-d' }, plural(w.d, 'day')));
    g.snap = h('div', { class: 'pp-snap', style: { top: laneOf(w) * laneH + 3 + 'px', height: laneH - 6 + 'px', width: w.d * colW + 'px' } }, h('span')); root.append(g.ghost); inn.append(g.snap); g.el.classList.add('lifted'); capture(root, e.pointerId);
    glideTo(x, laneY(g.id)); talk.say(w.by, g.tray ? `${plural(w.d, 'day')}. Where do you want me?` : 'Where to now?', 'flat'); drag(); raf = requestAnimationFrame(edge);
  }
  function drag() {
    const { px, py } = g, v = viewBox(); g.ghost.style.transform = `translate(${px - g.ox}px,${py - g.oy}px) rotate(2deg)`;
    g.over = px > v.l - RAIL && px < v.l + v.w + 20 && py - g.oy + g.h > v.t - 40 && py - (g.tray ? 24 : 0) < v.t + v.h + 24; g.day = clamp(Math.round((px - g.ox - v.l + x) / colW), 0, D - dur(g.id));
    g.snap.style.display = g.over ? '' : 'none'; g.snap.style.left = g.day * colW + 'px'; const a = D - g.day, b = a - dur(g.id) + 1; g.snap.firstChild.textContent = a === b ? `Day ${a}` : `Days ${a} to ${b}`;
  }
  function edge() { if (g?.mode !== 'drag') return; const v = viewBox(), dir = !g.over ? 0 : g.px < v.l + 34 ? -1 : g.px > v.l + v.w - 34 ? 1 : 0; if (dir) { x += dir * 7; place(); drag(); } raf = requestAnimationFrame(edge); }
  const dropGhost = () => { g?.ghost?.remove(); g?.snap?.remove(); g?.el?.classList.remove('lifted'); cancelAnimationFrame(raf); };
  function down(e) {
    if (locked || (e.pointerType === 'mouse' && e.button)) return; const inView = view.contains(e.target), st = e.target.closest?.('[data-st]') || (inView && !(sel && S.pos[sel] == null) ? nearNote(e, view.querySelectorAll('[data-st]')) : null); if (!inView && !st) return; cancelAnimationFrame(glide); pts.set(e.pointerId, local(e));
    if (pts.size === 2 && inView && g?.mode !== 'drag') { const [a, b] = [...pts.values()]; g = { mode: 'pinch', d0: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z0: z }; return; } if (g) return;
    const [px, py] = local(e); if (st) { const r = st.getBoundingClientRect(); g = { mode: 'maybe', id: st.dataset.st, tray: !!st.dataset.tray, el: st, sx: px, sy: py, gx: e.clientX - r.left, gy: e.clientY - r.top, pid: e.pointerId }; } else g = { mode: 'pan', sx: px, sy: py, x0: x, y0: y, vx: 0, vy: 0, t: e.timeStamp, pid: e.pointerId, moved: false };
  }
  function move(e) {
    if (!g || !pts.has(e.pointerId)) return; const [px, py] = local(e); pts.set(e.pointerId, [px, py]);
    if (g.mode === 'pinch') { if (pts.size < 2) return; const [a, b] = [...pts.values()], v = viewBox(), cx = (a[0] + b[0]) / 2 - v.l, cy = (a[1] + b[1]) / 2 - v.t; if (g.cx != null) { x -= cx - g.cx; y -= cy - g.cy; } g.cx = cx; g.cy = cy; return zoomTo(g.z0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / g.d0, cx, cy); }
    if (e.pointerId !== g.pid) return;
    if (g.mode === 'maybe') { const dx = Math.abs(px - g.sx), dy = Math.abs(py - g.sy); if (Math.hypot(dx, dy) < 7) return; const along = ctx.wide ? dx < dy : dy < dx; if (g.tray && along && e.pointerType !== 'mouse' && g.el.closest('.pp-tray')) return; return lift(e); } // along the tray = scroll, across it = lift
    if (g.mode === 'drag') { g.px = px; g.py = py; return drag(); }
    const dt = Math.max(1, e.timeStamp - g.t), nx = g.x0 - (px - g.sx), ny = g.y0 - (py - g.sy); if (Math.hypot(px - g.sx, py - g.sy) > 6) g.moved = true; g.vx = .7 * (nx - x) / dt + .3 * g.vx; g.vy = .7 * (ny - y) / dt + .3 * g.vy; g.t = e.timeStamp; x = nx; y = ny; place();
  }
  function up(e) {
    if (!pts.delete(e.pointerId) || !g) return; if (g.mode === 'pinch') { if (!pts.size) g = null; return; } if (e.pointerId !== g.pid) return; const was = g; if (was.mode === 'drag') dropGhost(); g = null; if (e.type === 'pointercancel') return;
    if (was.mode === 'maybe') return select(sel === was.id ? null : was.id);
    if (was.mode === 'drag') { if (was.over) pin(was.id, was.day); else if (!was.tray) unpin(was.id); else { drawAll(); talk.say(pullById[was.id].by, 'Back in the pile, then.', 'flat'); } return; }
    if (!was.moved) { const day = Math.floor((e.clientX - view.getBoundingClientRect().left + x) / colW); if (sel && S.pos[sel] == null && day < D) pin(sel, day); else if (sel) select(null); return; }
    if (ctx.still || e.timeStamp - was.t > 80) return; let { vx, vy } = was, last = performance.now(); const go = (t) => { const dt = Math.min(40, t - last), f = Math.exp(-dt / 180); last = t; x += vx * dt; y += vy * dt; vx *= f; vy *= f; place(); if (Math.hypot(vx, vy) > .02) glide = requestAnimationFrame(go); }; glide = requestAnimationFrame(go);
  }
  const wheel = (e) => { e.preventDefault(); cancelAnimationFrame(glide); if (e.ctrlKey || e.metaKey) { const r = view.getBoundingClientRect(); zoomTo(z * Math.exp(-e.deltaY / 300), e.clientX - r.left, e.clientY - r.top); } else { x += e.shiftKey ? e.deltaY : e.deltaX; y += e.shiftKey ? 0 : e.deltaY; place(); } };
  const key = (e) => { const id = e.target.closest?.('[data-st]')?.dataset.st; if (!id || locked) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(id); } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && S.pos[id] != null) { e.preventDefault(); nudge(id, e.key === 'ArrowLeft' ? -1 : 1); inn.querySelector(`[data-st="${id}"]`)?.focus({ preventScroll: true }); } };
  ownTouch(box, () => g && (g.mode !== 'maybe' || !g.tray)); box.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); view.addEventListener('wheel', wheel, { passive: false }); box.addEventListener('keydown', key);

  /* finding who gives a need */
  function finder(id, need, text) {
    const f = PULL.find[need], reply = h('p', { class: 'pp-reply', role: 'status' });
    const pick = (o, btn) => {
      if (!o.ok) { S.wrong++; save(); btn.disabled = true; btn.classList.add('no'); btn.append(h('em', null, o.say)); reply.textContent = 'Not that one. Ask again.'; return ctx.sound('bad'); }
      S.found.push(need); save(); sh.close(); ctx.sound('good'); rejudge(); select(need, true); talk.say(o.by, o.say, 'good');
    };
    const sh = ctx.sheet({ kicker: `${who(id)} needs: ${text.toLowerCase()}`, title: f.ask, body: h('div', { class: 'pp-give' }, f.options.map((o) => h('button', { class: 'pp-offer', type: 'button', data: o.ok ? { right: 1 } : {}, onClick: (e) => pick(o, e.currentTarget) }, face(o.by, 'flat', 46), h('span', null, h('b', null, o.t), h('small', null, `${PEOPLE[o.by].name}, ${plural(o.d, 'day')}`)))), reply) });
  }
  function hint() {
    S.hints++; save(); const say = (t, id) => { if (id) select(id, true); talk.say('noor', t); };
    if (J.late.length) { const l = J.late[0]; return say(`${who(l.to)} starts before ${who(l.from)} has finished. Look at ${pullById[l.to].t.toLowerCase()}.`, l.to); }
    if (J.clashes.length) return say('One crew is on two stickies at the same time. Slide one of them.', J.clashes[0][0]);
    if (S.pos.above == null) return say('Start at the flag. The day before a ceiling closes, somebody has to look above it and sign. Pin that against the flag.', 'above');
    const next = J.links.filter((l) => S.pos[l.to] != null && S.pos[l.from] == null).sort((a, b) => S.pos[b.to] - S.pos[a.to])[0];
    if (next?.state === 'open') return say(`Read this card again. One of ${who(next.to)}'s needs has nobody giving it.`, next.to);
    if (next) return say(`${who(next.to)} needs "${next.text.toLowerCase()}". That is this one. Finish it before day ${D - S.pos[next.to]}.`, next.from);
    const loose = J.known.find((w) => S.pos[w.id] == null); if (loose) return say('This one is still in your hand. Read who needs what it gives.', loose.id);
    say(J.crowd.length ? 'Too many crews in the rooms on the red days. Slide someone who has spare time.' : 'Looks good from here. Walk the wall with everyone.');
  }

  /* walking the wall: from the flag back, with every foreperson */
  function walk() {
    rejudge(); const inHand = J.total - J.placed; if (inHand) { if (sel) select(null, true); return talk.say('noor', `${inHand === 1 ? 'One sticky is' : inHand + ' stickies are'} still in your hand. Finish the wall, then we walk it.`); }
    if (J.ready) return settle(); S.checks++; const items = [];
    for (const l of J.open) { if (!S.read.includes(l.to)) S.read.push(l.to); items.push([l.to, `Nobody gives "${l.text.toLowerCase()}"`, `${who(l.to)} needs it before ${pullById[l.to].t.toLowerCase()}`]); }
    for (const l of J.late) items.push([l.to, `${pullById[l.to].t} starts too early`, `Still waiting on ${who(l.from)}: ${l.text.toLowerCase()}`]);
    for (const [a, b] of J.clashes) items.push([a, `${who(a)}'s crew is in two places`, `${pullById[a].t} and ${pullById[b].t.toLowerCase()} overlap`]);
    if (J.crowd.length) { const c = J.crowd[0], a = D - c, b = D - J.crowd[J.crowd.length - 1]; items.push([J.known.find((k) => k.crew && S.pos[k.id] <= c && S.pos[k.id] + k.d > c).id, `More than ${PULL.maxCrews} crews in the rooms`, a === b ? `On day ${a}` : `Between day ${a} and day ${b}`]); }
    save(); drawAll(); ctx.sound('bad');
    const sh = ctx.sheet({ kicker: 'Walking back from the flag', title: plural(items.length, 'thing') + ' to fix', body: h('div', { class: 'pp-give' }, items.map(([id, a, b]) => h('button', { class: 'pp-offer', type: 'button', onClick: () => { sh.close(); select(id); } }, face(pullById[id].by, 'bad', 46), h('span', null, h('b', null, a), h('small', null, b))))) });
  }
  function settle() {
    const n = J.first; if (n < 1) return commit(null);
    const opts = [['quiet', 'Give each crew a little extra and say nothing', 'grace', 'Then it is gone by Wednesday. Work fills the time you give it, and I cannot see where it went.', 'bad'], ['gate', 'Keep it as one buffer, right before the board goes up', 'ray', 'Good. That is where a failed inspection lands. After the board is on, every mistake costs double.', 'good'], ['owner', 'Tell the owner we will finish early', 'dana', 'That is not a gift to hand out yet. It is all we have between us and one bad inspection.', 'bad']];
    const sh = ctx.sheet({ dismiss: false, kicker: 'Every handoff is kept', title: `${plural(n, 'day')} to spare. Where ${n === 1 ? 'does it' : 'do they'} go?`, body: h('div', { class: 'pp-give' }, opts.map((o) => h('button', { class: 'pp-offer', type: 'button', data: { buf: o[0] }, onClick: () => { sh.close(); commit(o[0]); talk.say(o[2], o[3], o[4]); } }, h('span', null, h('b', null, o[1])))) ) });
  }
  function commit(k) {
    locked = true; sel = null; const spare = J.first;
    if (k === 'gate') { const at = S.pos.board, moved = { ...S.pos }; for (const w of J.known) if (S.pos[w.id] < at) moved[w.id] = S.pos[w.id] - spare; if (judgePull(moved, S.found).ready) { S.pos = moved; buffer = { at: at - spare, n: spare }; } }
    wall.querySelector('.pp-zoom').remove(); drawAll(); dock.replaceChildren(h('p', { class: 'pp-hint' }, 'Now forward, from the first day to the flag.')); z = minZ(); x = y = 0; drawWall();
    const line = h('div', { class: 'pp-sweep', style: { height: LANES * laneH + 'px' } }), total = ctx.still ? 200 : 3800, t0 = performance.now(), done = new Set(); inn.append(line);
    const go = (t) => { const p = clamp((t - t0) / total, 0, 1), d = p * D; line.style.transform = `translateX(${d * colW}px)`; y = clamp((p - .15) / .7, 0, 1) * Math.max(0, LANES * laneH - size().h); place(); for (const w of J.known) if (!done.has(w.id) && S.pos[w.id] + w.d <= d + .01) { done.add(w.id); inn.querySelector(`[data-st="${w.id}"]`)?.append(h('i', { class: 'pp-ok' }, icon('check', 13))); } if (p < 1) { glide = requestAnimationFrame(go); return; } ctx.sound('good'); ctx.later(finish, ctx.still ? 100 : 900); }; glide = requestAnimationFrame(go);
    function finish() {
      const score = clamp(100 - S.wrong * 5 - Math.min(20, S.checks * 5) - Math.min(8, S.hints) - (k && k !== 'gate' ? 8 : 0) - (spare < 1 ? 6 : 0), 40, 100);
      ctx.finish('pull-l3', score, [['Handoffs kept', `${J.links.length} of ${J.links.length}`], ['Missing work you found', `${S.found.length} of 4`], ['Wrong answers on who gives it', S.wrong], ['Times the wall failed the walk', S.checks], ['Hints from Noor', S.hints], ['Buffer', spare < 1 ? 'None left' : k === 'gate' ? `${plural(spare, 'day')}, before board` : `${plural(spare, 'day')}, not protected`]], ['noor', spare < 1 ? 'It works, with nothing to spare. Pull your loose stickies toward the flag next time and the gap shows up at the front.' : 'The crews wrote that plan, so the crews will defend it. Photograph the wall before someone leans on it.']);
    }
  }
  metrics(); x = y = 1e6; drawAll(); x = y = 1e6; place();
  talk.say('noor', J.placed ? 'Back at the wall. Pick up where you left off.' : 'Start at the flag and work back. What has to be true the day before we close a ceiling?');
  return { resize: () => { if (!locked) drawAll(); }, back() { if (sel && !locked) { select(null); return true; } }, destroy() { cancelAnimationFrame(glide); dropGhost(); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); } };
}

/* ------------------------------ view: constraints ------------------------------ */
function viewCons(ctx) {
  const { root } = ctx, T = CONS.tasks, get = (id) => T.find((t) => t.id === id), S = Object.assign({ done: {}, pts: 0, max: 0, rel: {}, friday: false }, ctx.load('constraints'));
  let cur = T.find((t) => !S.done[t.id])?.id || T[0].id, step = 'spot', tries = 0, owner = null; const talk = voice(), weeks = h('div', { class: 'pp-weeks' }), main = h('div', { class: 'pp-scroll' });
  const bar = h('div', { class: 'pp-act' }), setBar = (b) => bar.replaceChildren(...(b ? [b] : [])); root.replaceChildren(h('div', { class: 'pp-cons' }, weeks, main, h('div', { class: 'pp-base' }, bar, talk))); const save = () => ctx.save('constraints', S), count = () => Object.keys(S.done).length;
  const award = (best) => { S.pts += tries ? (tries > 1 ? 0 : 1) : best; S.max += 2; tries = 0; };
  const jump = (id) => { if (S.friday || step !== 'spot') return; cur = id; tries = 0; draw(); };
  function drawWeeks() {
    weeks.replaceChildren(...CONS.weeks.map((w, i) => h('div', { class: 'pp-week' }, h('b', null, w), T.filter((t) => t.wk === i).map((t) => { const d = S.done[t.id], now = S.friday ? CONS.release.find((q) => !S.rel[q.task])?.task : cur; return note(t.paper, { class: 'chip' + (now === t.id ? ' sel' : '') + (d ? ' marked' : ''), role: 'button', tabindex: 0, 'aria-label': t.t, data: { task: t.id }, onClick: () => jump(t.id), onKeydown: (e) => { if (e.key === 'Enter') jump(t.id); }, style: { '--r': tiltOf(t.id) + 'deg' } }, h('span', { class: 'pp-t' }, t.chip), d && h('i', { class: 'pp-mk ' + (d.clear ? 'ok' : 'no') }, icon(d.clear ? 'check' : 'clock', 13))); }))));
  }
  const head = (t) => h('div', { class: 'pp-taskhead', style: { '--c': PAPER[t.paper][0] } }, h('h2', null, t.t), h('p', null, `${PEOPLE[t.by].name}. Starts ${t.start}.`));
  const go = (label, fn, act) => h('button', { class: 'btn btn-primary pp-next', type: 'button', data: { act }, onClick: fn }, label);
  const logRow = (t, d) => h('div', { class: 'pp-logrow' }, h('h3', null, 'Constraint log entry'), h('dl', null, h('dt', null, 'Constraint'), h('dd', null, t.log), h('dt', null, 'Holds up'), h('dd', null, `${t.chip}, ${t.start}`), h('dt', null, 'Owner'), h('dd', null, PEOPLE[d.own].name), h('dt', null, 'Clear by'), h('dd', { class: 'red' }, d.date)));
  function draw() {
    drawWeeks(); if (S.friday) return friday(); const t = get(cur), d = S.done[cur], parts = [head(t)];
    const sheet = () => h('ol', { class: 'pp-check' }, t.ev.map((e, i) => h('li', null, h('button', { class: 'pp-line' + (d && i === t.bad ? ' circled' : ''), type: 'button', disabled: !!d, data: { line: i }, onClick: (ev) => spot(i, ev.currentTarget) }, h('b', null, CHECKS[i]), h('span', null, e)))));
    if (d) parts.push(d.clear ? h('p', { class: 'pp-verdict ok' }, icon('check', 20), 'Clear. Ready to commit.') : logRow(t, d), sheet());
    else if (step === 'spot') parts.push(h('p', { class: 'pp-ask' }, 'Circle the line that is not ready.'), sheet());
    else if (step === 'own') parts.push(h('div', { class: 'pp-con' }, h('small', null, 'Constraint'), h('b', null, t.log)), h('p', { class: 'pp-ask' }, 'Who owns it? One name.'), h('div', { class: 'pp-people' }, t.own.map((o) => h('button', { class: 'pp-person', type: 'button', data: { own: o[1] }, onClick: (e) => own(o, e.currentTarget) }, face(o[0], 'flat', 48), h('span', null, h('b', null, PEOPLE[o[0]].name), h('small', null, PEOPLE[o[0]].job))))));
    else parts.push(h('div', { class: 'pp-con' }, h('small', null, `Owner: ${PEOPLE[owner].name}`), h('b', null, t.log)), h('p', { class: 'pp-ask' }, 'Cleared by when?'), h('div', { class: 'pp-dates' }, t.date.map((o) => h('button', { class: 'pp-date', type: 'button', data: { date: o[2] }, onClick: (e) => date(o, e.currentTarget) }, h('small', null, o[0]), h('b', null, o[1].split(' ')[0]), h('small', null, o[1].split(' ')[1])))), h('p', { class: 'pp-hint' }, `Today is Tuesday 6 October. The crew starts ${t.start}. The commitment meeting is every Friday.`));
    setBar(d ? count() === T.length ? go('Go to Friday\'s meeting', startFriday, 'friday') : go('Next task', next, 'next') : step === 'spot' ? h('button', { class: 'btn pp-next', type: 'button', data: { act: 'clear' }, onClick: (e) => spot(-1, e.currentTarget) }, 'Nothing in the way') : null);
    main.replaceChildren(h('div', { class: 'pp-col' }, parts)); main.scrollTop = 0;
  }
  const miss = (b, id, text) => { tries++; b.classList.add('no'); b.disabled = true; ctx.sound('bad'); talk.say(id, text, 'bad'); };
  function spot(i, btn) {
    const t = get(cur); if (i !== t.bad) return miss(btn, t.by, i < 0 ? 'I am not promising that yet. Read it again, one of those lines has a hole in it.' : t.bad < 0 ? 'That line is fine, and there is evidence for it. Do not log a constraint just to have one.' : 'That one is ready. Look for a line that is still waiting on somebody.');
    award(2); ctx.sound('good'); if (t.bad < 0) { S.done[cur] = { clear: true }; save(); } else step = 'own'; draw(); talk.say('noor', t.why, t.bad < 0 ? 'good' : 'talk');
  }
  function own(o, btn) { if (!o[1]) return miss(btn, o[0], o[2]); award(o[1]); owner = get(cur).own.find((q) => q[1] === 2)[0]; step = 'date'; ctx.sound('good'); draw(); talk.say(o[0], o[2], o[1] === 2 ? 'good' : 'flat'); }
  function date(o, btn) { if (!o[2]) return miss(btn, 'noor', o[3]); const best = get(cur).date.find((q) => q[2] === 2); award(o[2]); S.done[cur] = { own: owner, date: best[0] + ' ' + best[1] }; step = 'spot'; save(); ctx.sound('stamp'); draw(); talk.say('noor', o[3], o[2] === 2 ? 'good' : 'flat'); }
  function next() { jump(T.find((t) => !S.done[t.id]).id); talk.say(get(cur).by, 'Here is mine. What do you see?', 'flat'); }

  /* Friday: what goes in the weekly work plan */
  function startFriday() { S.friday = true; save(); draw(); talk.say('noor', 'Friday 9 October, 14:00. News on five of them. What do we promise for next week?'); }
  function friday() {
    const r = CONS.release.find((q) => !S.rel[q.task]); drawWeeks(); if (!r) return wrap(); const t = get(r.task), n = Object.keys(S.rel).length; setBar();
    main.replaceChildren(h('div', { class: 'pp-col' }, h('p', { class: 'pp-ask' }, `Commitment meeting, ${n + 1} of ${CONS.release.length}`), head(t), h('div', { class: 'pp-news' }, h('small', null, 'Friday 9 October'), r.news), h('div', { class: 'pp-rel' }, Object.entries(RELEASE).map(([k, [a, b]]) => h('button', { class: 'pp-offer', type: 'button', data: { rel: k, ...(k === r.best ? { right: 1 } : {}) }, onClick: (e) => decide(r, k, e.currentTarget) }, h('span', null, h('b', null, a), h('small', null, b))))))); main.scrollTop = 0;
  }
  function decide(r, k, btn) {
    const right = k === r.best, col = main.firstChild; S.pts += right ? 3 : 0; S.max += 3; S.rel[r.task] = k; save(); ctx.sound(right ? 'good' : 'bad'); if (!right) btn.classList.add('no'); for (const b of col.querySelectorAll('.pp-offer')) b.disabled = true; col.querySelector('[data-right]').classList.add('yes'); talk.say(r.task === 'link' ? 'ife' : 'noor', r.why[k], right ? 'good' : 'bad');
    if (!right) col.append(h('p', { class: 'pp-fixnote' }, h('b', null, `Better: ${RELEASE[r.best][0].toLowerCase()}. `), r.why[r.best])); setBar(go(Object.keys(S.rel).length === CONS.release.length ? 'See the log' : 'Next', friday, 'reln')); if (!right) col.lastChild.scrollIntoView({ block: 'end' });
  }
  function wrap() {
    const rows = T.filter((t) => t.bad >= 0).map((t, i) => ({ n: 'C-0' + (41 + i), t, d: S.done[t.id] })), pct = clamp(Math.round(S.pts / S.max * 100), 30, 100), good = CONS.release.filter((r) => S.rel[r.task] === r.best).length;
    const table = ctx.sim.ui.table([{ label: 'Constraint', render: (r) => h('span', { class: 'pp-logc' }, h('b', null, r.t.log), h('small', null, `${r.n}, holds up ${r.t.chip}`)) }, { label: 'Owner, clear by', render: (r) => h('span', { class: 'pp-logc' }, h('b', null, PEOPLE[r.d.own].name), h('small', { class: 'red' }, r.d.date)) }], rows);
    const end = () => ctx.finish('constraints', pct, [['Tasks screened', `${T.length} of ${T.length}`], ['Logged with an owner and a date', rows.length], ['Right calls on Friday', `${good} of ${CONS.release.length}`], ['Judgement points', `${S.pts} of ${S.max}`]], ['noor', good >= 4 ? 'Read this log out loud every week. Name, date, cleared or not cleared. The dates start getting kept.' : 'Friday is the hard part. If a line is not clear, it is not a promise, however much the schedule wants it.']);
    main.replaceChildren(h('div', { class: 'pp-col wide' }, h('div', { class: 'pp-title' }, h('h2', null, 'Constraint log'), h('p', null, 'Riverbend Patient Care Tower. Six weeks from 12 October 2026. Kept by Noor Haddad.')), table)); setBar(go('Finish', end, 'done')); main.scrollTop = 0;
  }
  draw(); if (S.friday) talk.say('noor', 'We are in Friday\'s meeting. What do we promise?'); else talk.say(get(cur).by, count() ? 'Where were we? This one is mine.' : 'Here is mine. What do you see?', 'flat');
  return { back() { if (step !== 'spot' && !S.friday) { step = 'spot'; tries = 0; draw(); return true; } } };
}

/* ------------------------------ view: weekly work plan ------------------------------ */
function viewPpc(ctx) {
  const { root } = ctx, P = PPC.promises, S = Object.assign({ marks: {}, first: 0, tries: 0, reasons: {}, rfirst: 0, stage: 'score', why: {}, pat: 0 }, ctx.load('weekly-ppc')), save = () => ctx.save('weekly-ppc', S), talk = voice(), form = h('div', { class: 'pp-boxes' }), main = h('div', { class: 'pp-scroll' });
  root.replaceChildren(h('div', { class: 'pp-ppc' }, h('div', { class: 'pp-title row' }, h('div', null, h('h2', null, 'Weekly work plan'), h('p', null, '28 September to 2 October 2026')), form), main, talk));
  const DAYS = ['M', 'T', 'W', 'T', 'F'], days = (p) => h('span', { class: 'pp-days' }, DAYS.map((d, i) => h('i', { class: p.days[i] === '1' ? 'on' : '' }, d))), next = (label, fn, act) => h('button', { class: 'btn btn-primary pp-next', type: 'button', data: { act }, onClick: fn }, label);
  const drawForm = () => form.replaceChildren(...P.map((p) => { const m = S.marks[p.id]; return h('i', { class: m == null ? '' : p.done ? 'ok' : 'no', title: p.t }, m == null ? '' : icon(p.done ? 'check' : 'x', 15)); }));
  const promise = (p, attrs = {}) => note(p.paper, { ...attrs, class: 'big ' + (attrs.class || '') }, h('span', { class: 'pp-t' }, p.t), days(p), h('span', { class: 'pp-d' }, `Promised by ${PEOPLE[p.by].name}`));

  /* 1. done or not done */
  function score() {
    drawForm(); const i = P.findIndex((p) => S.marks[p.id] == null); if (i < 0) { S.stage = 'sum'; save(); return sum(); } const p = P[i], stamp = h('b', { class: 'pp-inkstamp' }), card = promise(p, { class: 'swipe', data: { promise: p.id }, style: { '--r': tiltOf(p.id) + 'deg' } }); card.append(stamp);
    const foot = h('div', { class: 'pp-two' }, h('button', { class: 'btn pp-notdone', type: 'button', data: { mark: 0 }, onClick: () => mark(false) }, icon('x', 20), 'Not done'), h('button', { class: 'btn pp-done', type: 'button', data: { mark: 1 }, onClick: () => mark(true) }, icon('check', 20), 'Done'));
    main.replaceChildren(h('div', { class: 'pp-col deck' }, h('p', { class: 'pp-ask' }, `Promise ${i + 1} of ${P.length}`), h('div', { class: 'pp-under' }, i < P.length - 1 && note(P[i + 1].paper, { class: 'big', style: { '--r': tiltOf(P[i + 1].id) * 1.6 + 1.5 + 'deg' } }), card), h('div', { class: 'pp-news' }, h('small', null, 'Friday walk, 15:30'), p.ev), foot)); main.scrollTop = 0;
    let sx = null, dx = 0, gone = false; const ink = (v, o) => { stamp.textContent = v ? 'Done' : 'Not done'; stamp.className = 'pp-inkstamp ' + (v ? 'ok' : 'no'); stamp.style.opacity = o; };
    ownTouch(card, () => sx != null && Math.abs(dx) > 6); card.addEventListener('pointerdown', (e) => { if (gone) return; sx = e.clientX; capture(card, e.pointerId); }); card.addEventListener('pointermove', (e) => { if (sx == null) return; dx = e.clientX - sx; card.classList.add('held'); card.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`; ink(dx > 0, clamp(Math.abs(dx) / 80, 0, 1)); });
    const rest = (e) => { if (sx == null) return; sx = null; card.classList.remove('held'); if (e.type === 'pointerup' && Math.abs(dx) > 84) return mark(dx > 0); dx = 0; card.style.transform = ''; stamp.style.opacity = 0; }; card.addEventListener('pointerup', rest); card.addEventListener('pointercancel', rest);
    function mark(v) {
      if (gone) return; gone = true; const right = v === p.done; S.marks[p.id] = v; if (right) S.first++; save(); ctx.sound(right ? 'stamp' : 'bad'); card.style.transform = ''; ink(p.done, 1); drawForm(); talk.say('ray', right ? p.why : p.done ? 'Kept is kept. Give them the credit.' : 'One question. Can the next crew start on it?', right ? 'good' : 'bad');
      if (right) { card.classList.add(v ? 'flyr' : 'flyl'); ctx.later(score, ctx.still ? 30 : 460); } else foot.replaceChildren(h('p', { class: 'pp-fixnote' }, h('b', null, p.done ? 'This one was kept. ' : 'This one was not kept. '), p.why), next('Next promise', score, 'nextp'));
    }
  }
  const planTable = () => ctx.sim.ui.table([{ label: 'Done', align: 'center', render: (p) => h('span', { class: p.done ? 'pp-yes' : 'pp-no' }, icon(p.done ? 'check' : 'x', 18)) }, { label: 'Promise', render: (p) => h('span', { class: 'pp-cellp' }, h('i', { style: { background: PAPER[p.paper][0] } }), h('span', null, p.t, h('small', null, days(p)))) }, { label: 'By', render: (p) => PEOPLE[p.by].short }], P);

  /* 2. compute percent plan complete */
  function sum() {
    drawForm(); const truth = ppcOf(P), vals = { kept: '', made: '', ppc: '' }, FIELDS = [['kept', 'Kept'], ['made', 'Made'], ['ppc', 'PPC %']], cells = {}, reply = h('p', { class: 'pp-reply', role: 'status' }); let f = 'kept';
    const paint = () => { for (const [k] of FIELDS) { cells[k].classList.toggle('cur', k === f); cells[k].lastChild.textContent = vals[k] || ' '; } };
    const check = () => {
      S.tries++; const wrong = FIELDS.map(([k]) => k).filter((k) => vals[k] === '' || Number(vals[k]) !== truth[k]); for (const [k] of FIELDS) cells[k].classList.toggle('no', wrong.includes(k));
      if (!wrong.length) { S.stage = 'why'; save(); ctx.sound('good'); why(); return talk.say('ray', `${truth.ppc}. ${truth.kept} kept, ${truth.made} made. Now tell me about the other five.`, 'flat'); }
      save(); ctx.sound('bad'); f = wrong[0]; paint(); reply.textContent = { kept: 'Count the green ticks. Only full ones count, no halves.', made: 'Count every promise in the plan, kept or not.', ppc: 'Kept divided by made, times 100, to the nearest whole number.' }[f];
    };
    const press = (c) => { if (c === 'ok') { const i = FIELDS.findIndex(([k]) => k === f); if (vals[f] && i < 2 && !vals[FIELDS[i + 1][0]]) { f = FIELDS[i + 1][0]; return paint(); } return check(); } cells[f].classList.remove('no'); vals[f] = c === 'del' ? vals[f].slice(0, -1) : (vals[f] + c).slice(0, 3); paint(); };
    const pad = h('div', { class: 'pp-pad' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].map((c) => h('button', { type: 'button', data: { key: c }, class: c === 'ok' ? 'ok' : '', 'aria-label': c === 'del' ? 'Delete' : c === 'ok' ? 'Enter' : c, onClick: () => press(c) }, c === 'del' ? icon('back', 20) : c === 'ok' ? 'Enter' : c)));
    main.replaceChildren(h('div', { class: 'pp-col wide pp-sum' }, h('div', { class: 'pp-calc' }, h('p', { class: 'pp-ask' }, 'Fill in the bottom line of the form.'), h('div', { class: 'pp-eq' }, FIELDS.map(([k, t]) => (cells[k] = h('button', { class: 'pp-cell', type: 'button', onClick: () => { f = k; paint(); } }, h('small', null, t), h('b', null, ' '))))), reply, pad), h('div', null, planTable()))); paint(); main.scrollTop = 0; talk.say('ray', 'Count what was kept, count what was made, and give me the percent.', 'flat');
  }

  /* 3. ask why until it is something we can change */
  function why() {
    drawForm(); const list = P.filter((p) => !p.done), i = list.findIndex((p) => !S.reasons[p.id]); if (i < 0) { S.stage = 'pattern'; save(); return pattern(); } const p = list[i]; let asked = S.why[p.id] || 0, tries = 0;
    const said = h('ol', { class: 'pp-whys' }), ask = h('button', { class: 'btn', type: 'button', data: { act: 'why' }, onClick: () => { asked++; S.why[p.id] = asked; save(); lines(); ctx.sound('tap'); } }), opts = h('div', { class: 'pp-reasons' }, Object.entries(REASONS).map(([k, t]) => h('button', { type: 'button', class: 'pp-reason', data: { reason: k, ...(k === p.reason ? { right: 1 } : {}) }, onClick: (e) => choose(k, e.currentTarget) }, t)));
    const lines = () => { said.replaceChildren(...p.whys.slice(0, asked).map((t) => h('li', null, face(p.by, 'talk', 34), h('span', null, t)))); ask.disabled = asked >= p.whys.length; ask.textContent = asked === 0 ? 'Ask why' : ask.disabled ? 'That is the bottom of it' : 'Ask why again'; };
    const col = h('div', { class: 'pp-why stay' }, h('h3', null, 'Reason for the log'), opts); main.replaceChildren(h('div', { class: 'pp-col wide pp-two2' }, h('div', { class: 'pp-why' }, h('p', { class: 'pp-ask' }, `Miss ${i + 1} of ${list.length}. What really stopped it?`), promise(p, { class: 'small', style: { '--r': '-.6deg' } }), said, ask), col)); lines(); main.scrollTop = 0;
    function choose(k, btn) {
      if (k !== p.reason) { tries++; btn.disabled = true; btn.classList.add('no'); ctx.sound('bad'); return talk.say('ray', asked < p.whys.length ? 'That is a guess. Ask them why again before you write it down.' : 'Listen to the last thing they said. What was missing on the day?', 'bad'); }
      if (!tries) S.rfirst++; S.reasons[p.id] = k; save(); ctx.sound('good'); btn.classList.add('yes'); for (const b of opts.children) b.disabled = true; ask.remove(); talk.say('ray', p.fix, 'good'); col.append(next(i === list.length - 1 ? 'Look across six weeks' : 'Next miss', why, 'nextm')); col.lastChild.scrollIntoView({ block: 'nearest' });
    }
  }

  /* 4. six weeks: the run chart, the reasons, and the pattern inside the longest bar */
  function runChart() {
    const H = PPC.history, W = 340, HH = 150, L = 34, R = 28, T = 18, B = 42, X = (i) => L + 6 + i * (W - L - R - 6) / (H.length - 1), Y = (v) => T + (100 - v) / 100 * (HH - T - B), pc = H.map(([, k, m]) => Math.round(k / m * 100)); let s = '';
    for (const v of [0, 50, 100]) s += `<path d="M${L} ${Y(v)}H${W - 4}" stroke="#d3d6d6"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`; s += `<path d="${pc.map((v, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(v)).join('')}" fill="none" stroke="#15181a" stroke-width="2" stroke-linejoin="round"/>`;
    pc.forEach((v, i) => { s += `<circle cx="${X(i)}" cy="${Y(v)}" r="5" fill="${i === 5 ? '#d92b1c' : '#15181a'}" stroke="#fff" stroke-width="2"/><text x="${X(i)}" y="${Y(v) - 10}" text-anchor="middle" class="b">${v}</text><text x="${X(i)}" y="${HH - 23}" text-anchor="middle">${H[i][0]}</text><text x="${X(i)}" y="${HH - 6}" text-anchor="middle">${H[i][1]} of ${H[i][2]}</text>`; });
    return h('figure', { class: 'pp-fig' }, h('figcaption', null, 'PPC by week, percent. Promises kept of made below.'), h('div', { html: `<svg viewBox="0 0 ${W} ${HH}" role="img" aria-label="PPC falls from ${pc[0]} to ${pc[5]} percent over six weeks">${s}</svg>` }));
  }
  function pattern() {
    drawForm(); const more = h('div', { class: 'pp-more' }), bars = h('div', { class: 'pp-bars' }, Object.entries(PPC.tally).map(([k, n]) => h('button', { type: 'button', class: 'pp-bar', data: { bar: k }, onClick: (e) => openBar(k, e.currentTarget) }, h('span', null, REASONS[k]), h('i', null, h('u', { style: { width: n / PPC.tally.mat * 100 + '%' } })), h('b', null, n)))); let slips = 0;
    main.replaceChildren(h('div', { class: 'pp-col wide pp-pat' }, h('div', null, runChart()), h('div', null, h('h3', null, 'Why 28 promises broke in six weeks'), h('p', { class: 'pp-hint tight' }, 'Tap the bar you would work on first.'), bars), more)); main.scrollTop = 0; talk.say('ray', 'Six weeks, and it is sliding. Where would you put your next hour?', 'flat');
    function openBar(k, btn) { if (k !== 'mat') { slips++; btn.classList.add('no'); btn.disabled = true; ctx.sound('bad'); return talk.say('grace', 'That one is real, but it is not the big one. Start where the count is.', 'bad'); } if (more.childElementCount) return; if (!slips) S.pat++; btn.classList.add('cur'); ctx.sound('tap'); sorter(); }
    function sorter() {
      let by = 1; const lots = h('div', { class: 'pp-sort' }), seg = h('div', { class: 'pp-seg', role: 'group', 'aria-label': 'Sort by' }, [[1, 'Trade'], [2, 'Level'], [3, 'Day'], [4, 'Waiting at']].map(([k, t]) => h('button', { type: 'button', data: { sort: k }, onClick: () => { by = k; lay(); } }, t))), q = h('div', { class: 'pp-give' });
      const chips = PPC.misses.map((m, i) => ({ m, el: note(m[0], { class: 'tiny', style: { '--r': tiltOf('m' + i) + 'deg' } }, h('span', { class: 'pp-t' }, m[1])) }));
      const lay = () => {
        const old = chips.map((c) => (c.el.isConnected ? c.el.getBoundingClientRect() : null)), groups = {}; for (const c of chips) (groups[c.m[by]] ||= []).push(c);
        lots.replaceChildren(...Object.entries(groups).sort((a, b) => b[1].length - a[1].length).map(([k, list]) => h('div', { class: 'pp-grp' }, h('b', null, k, h('em', null, list.length)), h('div', null, list.map((c) => c.el))))); for (const b of seg.children) b.setAttribute('aria-pressed', Number(b.dataset.sort) === by);
        if (!ctx.still) chips.forEach((c, i) => { if (!old[i]) return; const n = c.el.getBoundingClientRect(); c.el.animate([{ transform: `translate(${old[i].left - n.left}px,${old[i].top - n.top}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' }); }); if (by === 4 && !q.childElementCount) ask();
      };
      more.replaceChildren(h('h3', null, 'The twelve material misses'), h('p', { class: 'pp-hint tight' }, 'Sort them different ways until one pile stands out.'), seg, lots, q); lay(); more.scrollIntoView({ block: 'start', behavior: ctx.still ? 'auto' : 'smooth' }); talk.say('ray', 'Same twelve stickies. Sort them until they tell you something.', 'flat');
      const choice = (title, list, then) => { let t = 0; q.replaceChildren(h('h3', null, title), ...list.map((o) => h('button', { class: 'pp-offer', type: 'button', data: o.ok ? { right: 1 } : {}, onClick: (e) => { const b = e.currentTarget; if (!o.ok) { t++; b.disabled = true; b.classList.add('no'); ctx.sound('bad'); return talk.say(o.who, o.say, 'bad'); } if (!t) S.pat++; ctx.sound('good'); talk.say(o.who, o.say, 'good'); then(); } }, h('span', null, h('b', null, o.t))))); };
      const ask = () => choice('What is the pattern?', [
        { t: 'The mechanical trades cannot plan', who: 'rosa', say: 'Sort it by trade again. Seven trades are in that pile. Are we all bad at this?' },
        { t: 'Nine of twelve were on site, waiting for the hoist', ok: 1, who: 'ray', say: 'There it is. Six trades, three floors, one hoist. And who had it until 10:30 on Wednesday? Board stocking.' },
        { t: 'Suppliers keep delivering late', who: 'jun', say: 'One of the twelve was a supplier. Eleven were already inside our fence.' }], fix);
      const fix = () => choice('What do you change on Monday?', [
        { t: 'Tell the trades to bring material up a day earlier', who: 'sunny', say: 'On what? It is the same hoist a day earlier.' },
        { t: 'Add a day to every promise so PPC goes up', who: 'grace', say: 'PPC would go up and the job would slow down. You have hidden the problem and I have lost the days.' },
        { t: 'Run the hoist on booked slots, with board stocking after 15:30', ok: 1, who: 'ray', say: 'Good. One page at the hoist gate, agreed at the weekly meeting. Then watch that bar for three weeks.' }], () => { q.replaceChildren(next('Finish', end, 'done')); q.scrollIntoView({ block: 'nearest' }); });
    }
  }
  function end() {
    const n = P.length, t = ppcOf(P), pts = clamp(Math.round(S.first / n * 40 + (S.tries <= 1 ? 15 : S.tries === 2 ? 10 : 5) + S.rfirst / 5 * 25 + S.pat / 3 * 20), 30, 100);
    ctx.finish('weekly-ppc', pts, [['Promises judged right first time', `${S.first} of ${n}`], ['Percent plan complete', `${t.kept} of ${t.made}, ${t.ppc} percent`], ['Reasons right first time', `${S.rfirst} of 5`], ['Pattern', 'Hoist: 9 of 12'], ['Change for Monday', 'Booked hoist slots']], ['ray', 'Nobody got yelled at, and next week the hoist runs on a list. That is the whole point of the number.']);
  }
  ({ score, sum, why, pattern })[S.stage](); if (S.stage === 'score') talk.say('ray', 'Swipe right for done, left for not done. There is no halfway.', 'flat'); if (S.stage === 'why') talk.say('ray', 'Five misses. Do not settle for the first answer.', 'flat');
  return {};
}

/* ------------------------------ view: takt ------------------------------ */
function viewTakt(ctx) {
  const { root } = ctx, S = Object.assign({ wagons: TAKT.start.map((w) => [...w]), takt: 5, moves: 0, bumps: 0, runs: 0 }, ctx.load('takt')), save = () => ctx.save('takt', S), talk = voice(), BASE = 54;
  let sel = null, g = null, J = judgeTakt(S.wagons, S.takt), locked = false, raf = 0, fresh = null;
  const strip = h('div', { class: 'pp-strip' }), train = h('div', { class: 'pp-train' }), yard = h('div', { class: 'pp-yard' }, train), flow = h('div', { class: 'pp-flow' }), ctl = h('div', { class: 'pp-ctl' }), box = h('div', { class: 'pp-takt' }, strip, yard, h('div', { class: 'pp-tside' }, ctl, flow, talk)); root.replaceChildren(box);
  const lead = (w) => { const m = {}; for (const id of w) m[packById[id].paper] = (m[packById[id].paper] || 0) + packById[id].d; return Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0] || 'gc'; }, inWagon = (id) => S.wagons.findIndex((w) => w.includes(id)), daysText = (d) => `${d} ${d === 1 ? 'day' : 'days'}`;
  function drawStrip() { strip.replaceChildren(field('Finish day', J.days, J.late ? 'red' : 'green'), field('Window', TAKT.window), field('Over the beat', J.over.length, J.over.length ? 'red' : ''), h('button', { class: 'btn btn-primary', type: 'button', data: { act: 'run' }, disabled: locked, onClick: run }, 'Run the train')); }
  function drawCtl() {
    const less = () => { const i = S.wagons.findLastIndex((w) => !w.length); if (i < 0) return talk.say('grace', 'Empty a wagon first. Its work has to go somewhere.', 'bad'); S.wagons.splice(i, 1); save(); draw(); beat(); }, more = () => { S.wagons.push([]); save(); draw(); talk.say('grace', `Every wagon you add costs ${S.takt} days at the end. Use it well.`, 'flat'); };
    ctl.replaceChildren(h('div', null, h('small', null, 'Takt, days per zone'), h('div', { class: 'pp-seg' }, TAKT.takts.map((t) => h('button', { type: 'button', data: { takt: t }, disabled: locked, 'aria-pressed': String(S.takt === t), onClick: () => { S.takt = t; save(); draw(); beat(); } }, t)))),
      h('div', null, h('small', null, 'Wagons'), h('div', { class: 'pp-step' }, h('button', { type: 'button', 'aria-label': 'Remove an empty wagon', data: { act: 'less' }, disabled: locked, onClick: less }, icon('minus', 20)), h('b', null, S.wagons.length), h('button', { type: 'button', 'aria-label': 'Add a wagon', data: { act: 'more' }, disabled: locked || S.wagons.length >= 11, onClick: more }, icon('plus', 20)))));
  }
  const beat = () => talk.say('grace', J.late ? `(${J.n} wagons + 6 zones - 1) x ${S.takt} = ${J.days} days. We have ${TAKT.window}.` : J.over.length ? `${J.days} days fits the window. Now get ${J.over.length === 1 ? 'wagon ' + (J.over[0] + 1) : 'those ' + J.over.length + ' wagons'} under the red line.` : `(${J.n} + 6 - 1) x ${S.takt} = ${J.days} days, and nobody is over. That runs.`, J.late || J.over.length ? 'flat' : 'good');
  // The beat line has to show on top of the stacks, so a name it would strike through moves to clear paper above or below it. A note too short for that (-1) gets its name laid over the line.
  const clearOf = (top, px, p, slim) => { const H = p.d * px - 2, lines = /[\u00ad ]/.test(p.t) && !slim ? 2 : 1, need = lines * 14 + 2, from = slim ? 2 : 8, end = H - (p.d * px > 46 ? 17 : 1), cuts = [[S.takt, 5], [S.takt * TAKT.spare, 3]].map(([v, w]) => [(top - v) * px - w, (top - v) * px + w]).filter(([a, b]) => b > from && a < end).sort((a, b) => a[0] - b[0]), natural = slim ? (H - 13) / 2 : from; if (!cuts.some(([a, b]) => b > natural && a < natural + need - 2)) return null; let at = from; for (const [a, b] of [...cuts, [end, end]]) { if (a - at >= need - 2) return at; at = Math.max(at, b); } return -1; };
  function drawTrain() {
    const px = clamp((yard.clientHeight - BASE - 8) / (Math.max(5.5, S.takt + 1, ...J.load) + .1), 18, 96); train.style.setProperty('--n', S.wagons.length);
    train.replaceChildren(h('div', { class: 'pp-tline', style: { bottom: BASE + S.takt * px + 'px' } }, h('span', null, `${S.takt} days`)), h('div', { class: 'pp-tline spare', style: { bottom: BASE + S.takt * TAKT.spare * px + 'px' } }),
      ...S.wagons.map((w, i) => h('div', { class: 'pp-wagon' + (J.over.includes(i) ? ' over' : ''), data: { wagon: i } }, h('div', { class: 'pp-stack' }, [...w].reverse().map((id, k, all) => { const p = packById[id], y = clearOf(all.slice(k).reduce((n, q) => n + packById[q].d, 0), px, p, p.d * px < 34); return note(p.paper, { class: 'pk' + (sel === id ? ' sel' : '') + (fresh === id ? ' settle' : '') + (p.d * px < 34 ? ' slim' : ''), data: { pk: id }, tabindex: 0, role: 'button', 'aria-label': `${p.full}, ${daysText(p.d)}, wagon ${i + 1}`, style: { height: p.d * px - 2 + 'px', '--r': (p.d < 1 ? .25 : .6) * tiltOf(id) + 'deg' } }, h('span', { class: 'pp-t', data: y === -1 ? { over: 1 } : {}, style: y == null || y < 0 ? {} : { position: 'absolute', left: '3px', right: '3px', top: Math.round(y) + 'px' } }, p.t), p.d * px > 46 && h('span', { class: 'pp-d' }, p.d + ' d')); })), h('div', { class: 'pp-car' }, h('b', null, i + 1), h('span', null, J.load[i] ? Math.round(J.load[i] / S.takt * 100) + '%' : 'empty'))))); fresh = null;
    for (const t of train.querySelectorAll('[data-over]')) { const pk = t.closest('.pk'), wg = pk.closest('.pp-wagon'), a = t.getBoundingClientRect(), b = wg.getBoundingClientRect(); pk.nameTag = h('span', { class: 'pp-t pp-over', 'aria-hidden': 'true', style: { left: Math.round(a.left - b.left) + 'px', top: Math.round(a.top - b.top) + 'px', background: pk.style.getPropertyValue('--c') } }, t.textContent); wg.append(pk.nameTag); }
  }
  // Zones down, working days across. Work longer than the beat runs into the next crew's time, drawn in red.
  function drawFlow(day = null) {
    const W = Math.max(260, flow.clientWidth - 16 || 340), rows = TAKT.zones, L = 24, top = 17, rh = clamp((flow.clientHeight - top - 6) / rows, 17, 34), span = Math.max(TAKT.window, J.days) + 1, X = (d) => L + d / span * (W - L - 4), Yz = (q) => top + q * rh;
    let s = '<defs><pattern id="pp-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#fff"/><path d="M0 0V5" stroke="#d92b1c" stroke-width="5"/></pattern></defs>'; for (let q = 0; q <= rows; q++) s += `<path d="M${L} ${Yz(q)}H${W - 4}" stroke="#d3d6d6"/>`; for (let q = 0; q < rows; q++) s += `<text x="4" y="${Yz(q + .5) + 4.5}">Z${q + 1}</text>`;
    for (let i = 0; i < J.n; i++) { const l = J.load[i]; if (!l) continue; const c = PAPER[lead(S.wagons[i])][0]; for (let q = 0; q < rows; q++) { const st = (i + q) * S.takt; if (day != null && st > day) continue; const w = X(st + Math.min(day == null ? l : Math.min(l, day - st), S.takt)) - X(st); s += `<rect x="${X(st) + .7}" y="${Yz(q) + 2}" width="${Math.max(0, w - 1.4)}" height="${rh - 4}" fill="${c}" stroke="#15181a" stroke-width=".7"/>`; if (w > 11) s += `<text x="${X(st) + w / 2}" y="${Yz(q + .5) + 4.5}" text-anchor="middle" class="b">${i + 1}</text>`; } }
    for (const i of J.over) for (let q = 0; q < rows; q++) { const st = (i + q + 1) * S.takt; if (day == null || st <= day) s += `<rect x="${X(st)}" y="${Yz(q) + 2}" width="${X(i + q + J.load[i]) - X(i + q + S.takt)}" height="${rh - 4}" fill="url(#pp-hatch)" stroke="#d92b1c"/>`; }
    const wx = X(TAKT.window); s += `<path d="M${wx} ${top - 3}V${Yz(rows)}" stroke="#d92b1c" stroke-width="2" stroke-dasharray="5 3"/><text x="${wx - 5}" y="12" text-anchor="end" class="r">Window, day ${TAKT.window}</text><text x="${L}" y="12">Day 0</text>`; if (day != null) s += `<path d="M${X(day)} ${top - 4}V${Yz(rows)}" stroke="#1d57cf" stroke-width="2.5"/>`;
    flow.innerHTML = `<svg width="${W}" height="${Yz(rows) + 3}" role="img" aria-label="Takt plan: ${J.n} wagons through 6 zones finish on day ${J.days}">${s}</svg>`;
  }
  const draw = () => { J = judgeTakt(S.wagons, S.takt); drawStrip(); drawCtl(); drawTrain(); drawFlow(); };
  function moveTo(id, w) {
    const from = inWagon(id), p = packById[id]; sel = null; if (w === from || w < 0) return draw(); const no = taktBlock(S.wagons, id, w);
    if (no) { S.bumps++; save(); draw(); ctx.sound('bad'); return talk.say(no.by, no.no, 'bad'); }
    S.wagons[from] = S.wagons[from].filter((q) => q !== id); S.wagons[w] = [...S.wagons[w], id].sort((a, b) => packById[a].i - packById[b].i); S.moves++; fresh = id; save(); draw(); ctx.sound('paper'); const k = J.load[w] / S.takt;
    if (k > 1.0001) talk.say(p.by, `Wagon ${w + 1} needs ${daysText(J.load[w])} and gets ${S.takt}. The crew behind will walk in on us.`, 'bad'); else if (J.ok && !J.tight.length) beat(); else if (k > TAKT.spare + .0001) talk.say(p.by, 'We fit, with nothing left over. One bad morning and we are late.', 'flat'); else if (J.ok) beat(); else talk.say(p.by, `${p.full}, ${daysText(p.d)}. Works for us in wagon ${w + 1}.`, 'good');
  }
  const wagonAt = (cx) => { let best = -1, bd = 1e9; for (const el of train.querySelectorAll('.pp-wagon')) { const r = el.getBoundingClientRect(), d = Math.abs(cx - (r.left + r.right) / 2); if (d < bd) { bd = d; best = Number(el.dataset.wagon); } } return best; };
  const down = (e) => { if (locked || g) return; const el = nearNote(e, [...train.querySelectorAll('.pk.slim')]) || e.target.closest('[data-pk]'), wg = e.target.closest('[data-wagon]'); if (!el) { if (sel && wg) moveTo(sel, Number(wg.dataset.wagon)); return; } const r = el.getBoundingClientRect(); g = { id: el.dataset.pk, el, sx: e.clientX, sy: e.clientY, oy: e.clientY - r.top, w: Math.max(78, r.width), h: Math.max(40, r.height), pid: e.pointerId, over: -1 }; };
  const move = (e) => {
    if (!g || e.pointerId !== g.pid) return; const rr = root.getBoundingClientRect(); if (!g.ghost) { if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 7) return; const p = packById[g.id]; g.lift = e.pointerType === 'mouse' ? 0 : 30; g.ghost = note(p.paper, { class: 'ghost pk', style: { width: g.w + 'px', height: g.h + 'px' } }, h('span', { class: 'pp-t' }, p.t), h('span', { class: 'pp-d' }, p.d + ' d')); root.append(g.ghost); g.el.nameTag?.remove(); g.el.classList.add('lifted'); capture(root, e.pointerId); }
    g.ghost.style.transform = `translate(${e.clientX - rr.left - g.w / 2}px,${e.clientY - rr.top - g.oy - g.lift}px) rotate(2deg)`; const w = wagonAt(e.clientX); if (w === g.over) return; g.over = w; const no = !!taktBlock(S.wagons, g.id, w); for (const el of train.querySelectorAll('.pp-wagon')) { const hit = Number(el.dataset.wagon) === w; el.classList.toggle('aim', hit && !no); el.classList.toggle('nope', hit && no); }
  };
  const up = (e) => {
    if (!g || e.pointerId !== g.pid) return; const was = g; g = null; was.ghost?.remove(); if (e.type === 'pointercancel') return draw(); if (was.ghost) return moveTo(was.id, was.over);
    if (sel && sel !== was.id) return moveTo(sel, inWagon(was.id)); sel = sel === was.id ? null : was.id; draw(); if (sel) { const p = packById[sel]; talk.say(p.by, `${p.full}, ${daysText(p.d)} in a zone. Tap a wagon to move me.`, 'flat'); }
  };
  const key = (e) => { const id = e.target.closest?.('[data-pk]')?.dataset.pk; if (!id || locked || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault(); moveTo(id, clamp(inWagon(id) + (e.key === 'ArrowLeft' ? -1 : 1), 0, S.wagons.length - 1)); train.querySelector(`[data-pk="${id}"]`)?.focus(); };
  ownTouch(box, () => g); box.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); box.addEventListener('keydown', key);

  /* running it */
  function run() {
    S.runs++; save(); locked = true; sel = null; draw(); const stop = J.over.length ? (Math.min(...J.over) + 1) * S.takt + 1 : J.days, total = ctx.still ? 150 : clamp(stop * 70, 900, 3600), t0 = performance.now();
    const go = (t) => { const p = clamp((t - t0) / total, 0, 1); drawFlow(p * stop); if (p < 1) raf = requestAnimationFrame(go); else arrive(); }; raf = requestAnimationFrame(go);
  }
  function arrive() {
    const free = () => { locked = false; draw(); }, wait = (ms) => (ctx.still ? 60 : ms);
    if (J.over.length) { const i = Math.min(...J.over), a = S.wagons[i].at(-1), b = S.wagons[i + 1]?.[0]; ctx.sound('bad'); talk.say(b ? packById[b].by : 'ray', `Day ${(i + 1) * S.takt}, zone 1. We show up and ${PEOPLE[packById[a].by].short}\'s crew is still in there. Now it is two crews in four rooms.`, 'bad'); return ctx.later(free, wait(1200)); }
    if (J.late) { ctx.sound('bad'); talk.say('grace', `It flows, and it lands on day ${J.days}. The window is ${TAKT.window}. Fewer wagons, or a shorter beat.`, 'bad'); return ctx.later(free, wait(900)); }
    ctx.sound('good'); ctx.later(trouble, wait(500));
  }
  function trouble() {
    const wi = inWagon('insp'), spare = S.takt - J.load[wi];
    const opts = [['anyway', 'Send the next crew in anyway, keep the train moving', 'tasha', 'You want board over a failed wall? Now it is two crews in one zone, and I get to take my own work down.', 'bad'], ['stop', 'Stop the whole train for a day', 'grace', 'Every crew stands still for two rooms. You just made one zone\'s problem everybody\'s.', 'bad'], ['fix', 'Fix it inside this beat, and hold the next crew at the line until it is signed', 'ray', spare >= .5 ? 'That is what the spare time is for. Zone 3 hiccups and the other five never feel it.' : 'Right call. But that wagon has no spare, so Rosa is working late to make it. Leave some room next time.', 'good']];
    const sh = ctx.sheet({ dismiss: false, kicker: `Day ${(wi + 2) * S.takt + Math.ceil(J.load[wi])}, zone 3`, title: 'Two rooms fail the in-wall inspection', body: [h('p', null, 'Rosa has two pipe straps to add and one leak to fix. About half a day, then Carl looks again.'), h('div', { class: 'pp-give' }, opts.map((o) => h('button', { class: 'pp-offer', type: 'button', data: { fix: o[0] }, onClick: () => { sh.close(); talk.say(o[2], o[3], o[4]); ctx.sound(o[4]); ctl.replaceChildren(h('button', { class: 'btn btn-primary pp-next', type: 'button', data: { act: 'done' }, onClick: () => done(o[0]) }, 'See how it went')); } }, h('span', null, h('b', null, o[1])))))] });
  }
  function done(k) {
    const score = clamp(100 - J.tight.length * 4 - Math.min(15, (S.runs - 1) * 5) - Math.min(10, S.bumps * 2) - (k === 'fix' ? 0 : 12) - J.thin.length * 3, 40, 100);
    ctx.finish('takt', score, [['Finish', `Day ${J.days} of ${TAKT.window}`], ['Sum', `(${J.n} + 6 - 1) x ${S.takt} = ${J.days}`], ['Wagons over 90 percent', J.tight.length ? J.tight.map((i) => i + 1).join(', ') : 'None'], ['Fullest wagon', Math.round(Math.max(...J.load) / S.takt * 100) + ' percent'], ['Test runs', S.runs], ['Failed inspection', k === 'fix' ? 'Absorbed in zone 3' : 'Reached the other zones']], ['grace', J.tight.length ? `It runs. ${J.tight.length === 1 ? 'One wagon has' : J.tight.length + ' wagons have'} almost no spare time though, and that is where it will break first. It can be done with every wagon at 90 percent or less.` : 'Every wagon has some air in it and the train lands inside the window. I will even put my name on that one.']);
  }
  draw(); talk.say('grace', S.moves ? 'Your train is where you left it.' : `(8 wagons + 6 zones - 1) x 5 = ${taktDays(8, 6, 5)} days. We have ${TAKT.window}. Change the beat, then level the wagons.`, 'flat');
  return { resize: () => { if (!locked) draw(); }, back() { if (sel) { sel = null; draw(); return true; } }, destroy() { cancelAnimationFrame(raf); g?.ghost?.remove(); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); } };
}

/* ------------------------------ app shell ------------------------------ */
const VIEWS = { 'pull-l3': viewPull, constraints: viewCons, 'weekly-ppc': viewPpc, takt: viewTakt };
// Small drawing of each board for the index
function thumb(id) {
  const r = (x, y, w, hh, k, a = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="${PAPER[k][0]}" stroke="#15181a" stroke-width=".8" transform="rotate(${a} ${x + w / 2} ${y + hh / 2})"/>`; let s = '';
  if (id === 'pull-l3') s = '<path d="M0 17H96M0 34H96M0 51H96" stroke="#d3d6d6"/>' + r(5, 4, 20, 11, 'hvac', -1) + r(27, 21, 17, 11, 'steel-studs', 1) + r(46, 38, 14, 11, 'medical-gas', -2) + r(62, 21, 12, 11, 'drywall', 1) + r(69, 55, 13, 11, 'ceilings', -1) + '<rect x="85" width="11" height="72" fill="#15181a"/><path d="M44 27q6 0 6 10M60 43q5 0 5-9" fill="none" stroke="#1d57cf" stroke-width="1.5"/>';
  if (id === 'constraints') s = '<path d="M16 0V72M32 0V72M48 0V72M64 0V72M80 0V72" stroke="#d3d6d6"/>' + r(2, 8, 12, 12, 'hvac', -2) + r(2, 27, 12, 12, 'plumbing', 1) + r(2, 46, 12, 12, 'electrical', -1) + r(18, 8, 12, 12, 'formwork', 2) + r(34, 8, 12, 12, 'labour', -1) + r(50, 8, 12, 12, 'drywall', 1) + r(82, 8, 12, 12, 'gc', -1) + '<ellipse cx="40" cy="14" rx="10" ry="10" fill="none" stroke="#d92b1c" stroke-width="2"/><ellipse cx="8" cy="52" rx="9" ry="10" fill="none" stroke="#d92b1c" stroke-width="2"/>';
  if (id === 'weekly-ppc') { s = '<path d="M8 6V62H92" stroke="#15181a" stroke-width="1.5" fill="none"/><path d="M16 20L30 26 44 23 58 33 72 33 86 42" fill="none" stroke="#15181a" stroke-width="2"/>'; for (const [x, y] of [[16, 20], [30, 26], [44, 23], [58, 33], [72, 33]]) s += `<circle cx="${x}" cy="${y}" r="3" fill="#15181a"/>`; s += '<circle cx="86" cy="42" r="4.5" fill="#d92b1c"/>'; }
  if (id === 'takt') { s = '<path d="M0 18H96M0 36H96M0 54H96" stroke="#d3d6d6"/>'; ['hvac', 'electrical', 'steel-studs', 'plumbing'].forEach((k, i) => { for (let q = 0; q < 4; q++) s += r(3 + (i + q) * 13, 3 + q * 18, 12, 12, k); }); }
  return h('span', { class: 'pp-thumb', html: `<svg viewBox="0 0 96 72" aria-hidden="true"><rect width="96" height="72" fill="#fff"/>${s}</svg>` });
}
const stampOf = (n) => (n >= 85 ? ['Ready to build', 'ok'] : n >= 65 ? ['Good, with notes', 'mid'] : ['Plan it again', 'no']);
const LEARN = { 'pull-l3': /pull|last-planner/, constraints: /constraint|make-ready|look-?ahead/, 'weekly-ppc': /ppc|weekly-work|last-planner/, takt: /takt/ };

function mount(el, { sim, tools, bar }) {
  const root = h('div', { class: 'pp-root' }), title = bar?.querySelector('h1'), timers = new Set(), saved = (k) => sim.state.get('apps.pullplan.' + k) || {}; el.append(root); let view = null, task = null, sheet = null;
  const ctx = {
    sim, root, get wide() { return root.clientWidth >= 720 && root.clientWidth > root.clientHeight; }, get still() { return !!sim.state.get('settings.reducedMotion') || matchMedia('(prefers-reduced-motion: reduce)').matches; },
    load: (id) => { const s = saved('wip')[id]; return s ? JSON.parse(JSON.stringify(s)) : null; }, save: (id, v) => { const all = { ...saved('wip') }; if (v) all[id] = JSON.parse(JSON.stringify(v)); else delete all[id]; sim.state.set('apps.pullplan.wip', all); },
    sound: (n) => sim.audio.play({ good: 'ui-good', tap: 'ui-tap', bad: 'fail' }[n] || n), later: (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); },
    sheet({ kicker, title: t, body, dismiss = true }) {
      sheet?.close(); const api = { dismiss, close() { wrap.remove(); if (sheet === api) sheet = null; } };
      const wrap = h('div', { class: 'pp-veil', on: { click: (e) => { if (e.target === wrap && dismiss) api.close(); } } }, h('div', { class: 'pp-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': t }, h('header', null, h('div', null, kicker && h('p', { class: 'kicker' }, kicker), h('h2', null, t)), dismiss && h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close', onClick: () => api.close() }, icon('x'))), h('div', { class: 'pp-sheetbody' }, body))); root.append(wrap); sheet = api; return api;
    },
    finish(id, score, rows, [who, line]) {
      sim.state.set('apps.pullplan.best', { ...saved('best'), [id]: Math.max(score, saved('best')[id] || 0) }); ctx.save(id, null); leave(); task = id; for (const t of [...(sim.knowledge?.topics?.keys() || [])]) if (LEARN[id].test(t)) sim.score?.learn?.(t); const [words, k] = stampOf(score); tools?.replaceChildren();
      root.replaceChildren(h('div', { class: 'pp-page' }, h('div', { class: 'pp-result' }, h('div', { class: 'pp-title' }, h('h2', null, taskById[id].title), h('p', null, 'Patient Care Tower. Reviewed 6 October 2026.')), h('div', { class: 'pp-stamp ' + k }, h('b', null, score), h('span', null, words)), h('dl', { class: 'pp-facts' }, rows.map(([a, b]) => [h('dt', null, a), h('dd', null, b)])), h('div', { class: 'pp-quote' }, face(who, score >= 65 ? 'good' : 'flat', 56), h('p', null, h('b', null, PEOPLE[who].name), line)), h('h3', null, 'Take this to site'), h('ul', { class: 'pp-less' }, LESSONS[id].map((t) => h('li', null, t))),
        h('div', { class: 'pp-two' }, h('button', { class: 'btn', type: 'button', data: { act: 'again' }, onClick: () => begin(id) }, 'Do it again'), h('button', { class: 'btn btn-primary', type: 'button', data: { act: 'boards' }, onClick: index }, 'All boards'))))); ctx.sound('stamp'); sim.ui.apps.completeTask('pullplan', id, score, { rows });
    },
  };
  function leave() { sheet?.close(); view?.destroy?.(); view = null; for (const t of timers) clearTimeout(t); timers.clear(); }
  const setTitle = (t) => { if (title) title.textContent = t; };
  function index() {
    leave(); task = null; setTitle('Pull plan board'); tools?.replaceChildren(); const best = saved('best'), wip = saved('wip');
    root.replaceChildren(h('div', { class: 'pp-page' }, h('div', { class: 'pp-index' }, h('div', { class: 'pp-title' }, h('h2', null, 'Four boards, one habit'), h('p', null, 'The schedule says what should happen. The people doing the work decide what can, promise what will, and check what did.')),
      TASKS.map((t) => h('button', { class: 'pp-row', type: 'button', data: { open: t.id }, onClick: () => brief(t.id) }, thumb(t.id), h('span', { class: 'pp-rowt' }, h('b', null, t.title), h('span', null, t.asks), h('small', null, wip[t.id] ? 'Started. Pick up where you left off.' : 'About ' + t.time)), best[t.id] != null && h('span', { class: 'pp-score ' + stampOf(best[t.id])[1] }, h('b', null, best[t.id]), h('small', null, 'best')))))));
  }
  function brief(id) {
    leave(); const t = taskById[id], wip = ctx.load(id); task = id; setTitle(t.short || t.title); tools?.replaceChildren();
    root.replaceChildren(h('div', { class: 'pp-page' }, h('div', { class: 'pp-brief' }, h('div', { class: 'pp-quote' }, face(t.who, 'talk', 64), h('p', null, h('b', null, PEOPLE[t.who].name), t.say)), h('ol', { class: 'pp-how' }, t.how.map(([a, b]) => h('li', null, h('b', null, a), h('span', null, b)))), h('div', { class: 'pp-two' }, wip && h('button', { class: 'btn', type: 'button', data: { act: 'restart' }, onClick: () => { ctx.save(id, null); begin(id); } }, 'Start over'), h('button', { class: 'btn btn-primary', type: 'button', data: { act: 'begin' }, onClick: () => begin(id) }, wip ? 'Carry on' : 'Go to the board')))));
  }
  function begin(id) { leave(); task = id; setTitle(taskById[id].short || taskById[id].title); view = VIEWS[id](ctx); }
  let rw = 0, rh = 0; const fit = () => { root.classList.toggle('wide', ctx.wide); root.classList.toggle('short', root.clientHeight < 430); const w = root.clientWidth, hh = root.clientHeight; if (Math.abs(w - rw) < 2 && Math.abs(hh - rh) < 2) return; rw = w; rh = hh; view?.resize?.(); }, ro = new ResizeObserver(fit); fit(); ro.observe(root); index();
  return {
    unmount() { leave(); ro.disconnect(); }, startTask(id) { if (VIEWS[id]) brief(id); },
    back() { if (sheet) { if (sheet.dismiss) sheet.close(); return true; } if (view?.back?.()) return true; if (task) { index(); return true; } return false; },
  };
}

const CSS = `
.app-pullplan{position:relative;overflow:hidden!important;padding:0!important}
.app-pullplan .pp-root{position:absolute;inset:0;background:var(--sheet)}
.app-pullplan :is(h2,h3,p,ul,ol,dl,dd,figure){margin:0;padding:0;list-style:none}
.app-pullplan h2{font:700 24px/1.08 var(--head)}.app-pullplan h3{font:700 19px/1.15 var(--head)}
.app-pullplan button:disabled{cursor:default}
.app-pullplan .pp-face{display:inline-block;flex:none}.app-pullplan .pp-face svg{display:block;width:100%;height:100%}
.app-pullplan :is(.pp-page,.pp-scroll){overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}.app-pullplan .pp-page{position:absolute;inset:0;padding:14px 14px calc(24px + var(--sb))}
.app-pullplan :is(.pp-index,.pp-brief,.pp-result){max-width:720px;margin:0 auto;background:var(--paper);border:1.5px solid var(--ink);position:relative}
.app-pullplan .pp-title{padding:14px 16px;border-bottom:1.5px solid var(--ink)}.app-pullplan .pp-title p{color:var(--ink-2);margin-top:4px}.app-pullplan .pp-title h2{font-size:28px}
.app-pullplan .pp-row{display:flex;gap:14px;align-items:center;width:100%;text-align:left;padding:14px 16px;border-bottom:1px solid var(--line)}.app-pullplan .pp-row:last-child{border:0}.app-pullplan .pp-row:active{background:#fff8c2}
.app-pullplan .pp-thumb{flex:none;width:96px;height:72px;border:1px solid var(--ink)}.app-pullplan .pp-thumb svg{display:block;width:100%;height:100%}
.app-pullplan .pp-rowt{flex:1;display:grid;gap:3px}.app-pullplan .pp-rowt b{font:700 22px/1.05 var(--head)}.app-pullplan .pp-rowt span{line-height:1.3}.app-pullplan .pp-rowt small{color:var(--ink-2);font-size:14px}
.app-pullplan .pp-score{flex:none;width:52px;text-align:center;border:2px solid;padding:3px 0;transform:rotate(-3deg)}.app-pullplan .pp-score b{display:block;font:700 24px/1 var(--head)}.app-pullplan .pp-score small{font-size:13px;line-height:1;display:block}
.app-pullplan :is(.pp-score,.pp-stamp).ok{color:var(--green);border-color:var(--green)}.app-pullplan :is(.pp-score,.pp-stamp).no{color:var(--red);border-color:var(--red)}.app-pullplan :is(.pp-score,.pp-stamp).mid{color:var(--blue);border-color:var(--blue)}
.app-pullplan .pp-quote{display:flex;gap:12px;padding:16px;align-items:flex-start}.app-pullplan .pp-quote p{font-size:17px;line-height:1.4}.app-pullplan .pp-quote b{display:block;font:700 19px/1.2 var(--head)}
.app-pullplan .pp-how{border-top:1.5px solid var(--ink);counter-reset:n}.app-pullplan .pp-how li{counter-increment:n;padding:12px 16px 12px 52px;position:relative;border-bottom:1px solid var(--line)}.app-pullplan .pp-how li::before{content:counter(n);position:absolute;left:14px;top:12px;width:26px;height:26px;border:2px solid var(--ink);border-radius:50%;display:grid;place-items:center;font:700 17px/1 var(--head)}.app-pullplan .pp-how b{display:block;font:700 19px/1.3 var(--head)}
.app-pullplan .pp-two{display:flex;gap:10px;padding:14px 16px}.app-pullplan .pp-two .btn{flex:1;min-height:50px}
.app-pullplan .pp-result .pp-title{padding-right:152px;min-height:92px}.app-pullplan .pp-stamp{position:absolute;right:14px;top:12px;width:126px;text-align:center;border:3px solid;padding:5px 4px 6px;transform:rotate(-5deg);background:#fff}.app-pullplan .pp-stamp b{display:block;font:700 40px/.95 var(--head)}.app-pullplan .pp-stamp span{font:700 17px/1.05 var(--head)}
.app-pullplan .pp-facts{display:grid;grid-template-columns:1fr auto}.app-pullplan .pp-facts :is(dt,dd){padding:9px 16px;border-bottom:1px solid var(--line);line-height:1.3}.app-pullplan .pp-facts dt{color:var(--ink-2)}.app-pullplan .pp-facts dd{font-weight:600;text-align:right;max-width:190px}
.app-pullplan .pp-result h3{padding:2px 16px 6px}.app-pullplan .pp-less li{padding:8px 16px 8px 42px;position:relative}.app-pullplan .pp-less li::before{content:'';position:absolute;left:19px;top:12px;width:7px;height:13px;border:solid var(--green);border-width:0 3px 3px 0;transform:rotate(40deg)}

.app-pullplan .pp-st{position:relative;filter:drop-shadow(0 1px .5px #0003) drop-shadow(0 4px 3px #0002);transform:rotate(var(--r,0deg));cursor:grab;-webkit-user-select:none;user-select:none}
.app-pullplan .pp-paper{position:absolute;inset:0;background:var(--c);clip-path:polygon(0 0,100% 0,100% calc(100% - 11px),calc(100% - 11px) 100%,0 100%);padding:9px 7px 5px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;color:#15181a}
.app-pullplan .pp-paper::before{content:'';position:absolute;left:0;right:0;top:0;height:6px;background:#0000000f}
.app-pullplan .pp-st::after{content:'';position:absolute;right:0;bottom:0;width:11px;height:11px;background:var(--d);clip-path:polygon(0 0,100% 0,0 100%)}
.app-pullplan .pp-t{font:700 16px/1.02 var(--head);position:relative}.app-pullplan .pp-d{font:600 14px/1.1 var(--body);position:relative}.app-pullplan .pp-d b{display:block;font-weight:700}
.app-pullplan .pp-st.hold .pp-paper{box-shadow:inset 0 0 0 2px var(--ink)}
.app-pullplan .pp-st.up .pp-paper{padding:7px 2px 4px;align-items:center;justify-content:center}.app-pullplan .pp-st.up .pp-t{writing-mode:vertical-rl;transform:rotate(180deg);font-size:14px;line-height:1.05;max-height:100%;white-space:pre-line;text-align:center}
.app-pullplan .pp-st.one .pp-paper{padding:7px 5px 2px;justify-content:center}.app-pullplan .pp-st.one .pp-t{font-size:15px;white-space:nowrap}
.app-pullplan .pp-st.sel{z-index:4}.app-pullplan .pp-st.sel::before{content:'';position:absolute;inset:-5px;background:var(--hl);outline:1.5px solid var(--ink)}
.app-pullplan .pp-st.bad .pp-paper{box-shadow:inset 0 0 0 3px var(--red)}
.app-pullplan .pp-st.lifted{opacity:.25}.app-pullplan .pp-st.ghost{position:absolute;left:0;top:0;z-index:30;pointer-events:none;filter:drop-shadow(0 14px 9px #0005)}
.app-pullplan .pp-st.settle{animation:pp-settle .24s cubic-bezier(.2,.8,.3,1)}@keyframes pp-settle{from{transform:rotate(3deg) scale(1.1);filter:drop-shadow(0 14px 9px #0005)}}
.app-pullplan .pp-q{position:absolute;right:3px;top:3px;width:20px;height:20px;border-radius:50%;background:var(--red);color:#fff;font:700 16px/20px var(--head);text-align:center}.app-pullplan .pp-ok{position:absolute;right:-7px;top:-4px;width:18px;height:18px;border:1.5px solid #fff;display:grid;place-items:center;background:var(--green);color:#fff;border-radius:50%}

.app-pullplan .pp-strip{display:flex;align-items:center;background:var(--paper);border-bottom:1px solid var(--line);padding:6px 8px 6px 2px}.app-pullplan .pp-strip .btn{margin-left:auto;padding:8px 13px;white-space:nowrap}.app-pullplan .pp-strip .btn:disabled{opacity:.4}
.app-pullplan .pp-field{padding:0 9px;border-right:1px solid var(--line)}.app-pullplan .pp-field small{display:block;font-size:13px;line-height:1.15;color:var(--ink-2);white-space:nowrap}.app-pullplan .pp-field b{font:700 21px/1.1 var(--head)}.app-pullplan .pp-field.red b{color:var(--red)}.app-pullplan .pp-field.green b{color:var(--green)}.app-pullplan .pp-field:nth-last-child(2){border:0}
.app-pullplan .pp-voice{display:flex;gap:10px;align-items:center;background:var(--paper);border-top:1.5px solid var(--ink);padding:6px 12px 6px 8px;min-height:70px}.app-pullplan .pp-voice p{font-size:16px;line-height:1.28}.app-pullplan .pp-voice b{margin-right:6px;font:700 17px/1 var(--head)}.app-pullplan .pp-voice.pop .pp-face{animation:pp-pop .3s}@keyframes pp-pop{40%{transform:translateY(-5px)}}
.app-pullplan .pp-pull{position:absolute;inset:0;display:flex;flex-direction:column}
.app-pullplan .pp-wall{flex:1;position:relative;min-height:0;background:var(--paper);--hh:42px;--fh:26px;overflow:hidden}.app-pullplan .pp-in{position:absolute;left:0;top:0;will-change:transform}
.app-pullplan .pp-corner{position:absolute;left:0;top:0;width:var(--rail);height:var(--hh);border-right:1.5px solid var(--ink);border-bottom:1.5px solid var(--ink);display:grid;align-content:center;padding-left:6px;font:600 13px/1.1 var(--body);color:var(--ink-2)}
.app-pullplan .pp-headr{position:absolute;left:var(--rail);right:0;top:0;height:var(--hh);overflow:hidden;border-bottom:1.5px solid var(--ink)}.app-pullplan .pp-wk{position:absolute;top:0;height:21px;border-left:1.5px solid var(--ink);padding:3px 5px 0;font:700 15px/1 var(--head);white-space:nowrap;overflow:hidden}.app-pullplan .pp-wk.pp-fl{background:var(--ink);color:#fff;height:42px;font-size:18px;padding-top:12px}.app-pullplan .pp-dn{position:absolute;top:21px;height:20px;text-align:center;font:600 13px/20px var(--body);color:var(--ink-2);border-left:1px solid var(--line)}
.app-pullplan .pp-rail{position:absolute;left:0;top:var(--hh);bottom:var(--fh);width:var(--rail);overflow:hidden;border-right:1.5px solid var(--ink)}.app-pullplan .pp-ln{position:absolute;left:0;width:var(--rail);display:grid;align-content:center;justify-items:center;gap:1px;border-bottom:1px solid var(--ink-3);background:var(--paper)}.app-pullplan .pp-ln::after{content:'';position:absolute;right:0;top:0;bottom:0;width:6px;background:var(--c);border-left:1px solid #0003}.app-pullplan .pp-ln b{font:700 14px/1 var(--head);padding-right:5px}.app-pullplan .pp-ln.cur{background:var(--hl)}
.app-pullplan .pp-view{position:absolute;left:var(--rail);right:0;top:var(--hh);bottom:var(--fh);overflow:hidden;touch-action:none;cursor:grab}
.app-pullplan .pp-zoom{position:absolute;right:8px;bottom:calc(var(--fh) + 8px);z-index:7;display:flex;background:var(--paper);border:1.5px solid var(--ink)}.app-pullplan .pp-zoom button{width:46px;height:44px;display:grid;place-items:center}.app-pullplan .pp-zoom button+button{border-left:1px solid var(--ink)}.app-pullplan .pp-zoom button:active{background:var(--hl)}
.app-pullplan .pp-lane{position:absolute;left:0;border-bottom:1px solid var(--ink-3);background-image:linear-gradient(90deg,var(--ink-3) 1.5px,transparent 1.5px),linear-gradient(90deg,var(--line) 1px,transparent 1px);background-size:calc(var(--cw)*5) 100%,var(--cw) 100%}.app-pullplan .pp-lane.cur{background-color:#fff6b0}
.app-pullplan .pp-view .pp-st{position:absolute;z-index:2;touch-action:none}.app-pullplan .pp-view .pp-st.sel{z-index:4}.app-pullplan .pp-flag{position:absolute;top:0;background:var(--ink);color:#fff}.app-pullplan .pp-flag span{position:absolute;left:50%;writing-mode:vertical-rl;transform:translate(-50%,-50%) rotate(180deg);font:700 26px/1 var(--head);white-space:nowrap}
.app-pullplan .pp-links{position:absolute;left:0;top:0;pointer-events:none;z-index:5}.app-pullplan .pp-links svg{display:block;overflow:visible}.app-pullplan .pp-links path{fill:none;stroke-width:2.5}.app-pullplan .pp-links .kept{stroke:var(--blue)}.app-pullplan .pp-links .kepth{fill:var(--blue)}.app-pullplan .pp-links .late{stroke:var(--red);stroke-width:3}.app-pullplan .pp-links .lateh{fill:var(--red)}
.app-pullplan .pp-crowd{position:absolute;top:0;background:#d92b1c24}.app-pullplan .pp-buffer{position:absolute;top:0;background:repeating-linear-gradient(135deg,#1a8a4c33 0 5px,transparent 5px 10px);border:solid var(--green);border-width:0 1.5px}.app-pullplan .pp-buffer span{position:absolute;top:26%;left:50%;writing-mode:vertical-rl;transform:translate(-50%,-50%) rotate(180deg);font:700 16px/1 var(--head);color:var(--green);white-space:nowrap;background:#fff;padding:4px 1px;z-index:6}
.app-pullplan .pp-snap{position:absolute;background:var(--hl);z-index:1;border:2px dashed var(--ink)}.app-pullplan .pp-snap span{position:absolute;left:50%;bottom:2px;transform:translateX(-50%);background:var(--ink);color:#fff;font:600 13px/1.2 var(--body);padding:2px 6px;white-space:nowrap}
.app-pullplan .pp-sweep{position:absolute;left:0;top:0;width:3px;background:var(--blue);z-index:6}
.app-pullplan .pp-footl{position:absolute;left:0;bottom:0;width:var(--rail);height:var(--fh);border-right:1.5px solid var(--ink);border-top:1.5px solid var(--ink);font:600 13px/24px var(--body);padding-left:6px;color:var(--ink-2)}.app-pullplan .pp-foot{position:absolute;left:var(--rail);right:0;bottom:0;height:var(--fh);overflow:hidden;border-top:1.5px solid var(--ink)}.app-pullplan .pp-cr{position:absolute;top:0;height:24px;text-align:center;font:700 14px/24px var(--body);background:linear-gradient(#dfe2e2,#dfe2e2) bottom/100% calc(var(--f)*100%) no-repeat;border-right:1px solid #fff}.app-pullplan .pp-cr.bad{background:var(--red);color:#fff}
.app-pullplan .pp-dock{background:var(--sheet);border-top:1px solid var(--line);padding-bottom:var(--sb)}.app-pullplan .pp-trayhead{display:flex;justify-content:space-between;align-items:center;padding:0 6px 0 12px}.app-pullplan .pp-link{min-height:44px;padding:0 10px;color:var(--blue);font-weight:700;text-decoration:underline;text-underline-offset:3px}
.app-pullplan .pp-tray{display:flex;gap:10px;overflow-x:auto;padding:4px 12px 16px;scrollbar-width:none;touch-action:pan-x}.app-pullplan .pp-tray .pp-st{flex:none;width:112px;height:90px;touch-action:pan-x}
.app-pullplan .pp-hint{padding:10px 14px 14px;color:var(--ink-2)}.app-pullplan .pp-hint.tight,.app-pullplan .pp-col>.pp-hint{padding:0}
.app-pullplan .pp-card{background:var(--paper);display:flex;flex-direction:column;max-height:42vh}.app-pullplan .pp-cardhead{display:flex;gap:12px;align-items:center;padding:10px 4px 6px 14px}.app-pullplan .pp-cardhead>div:nth-child(2){flex:1}.app-pullplan .pp-cardhead h2{font-size:21px}.app-pullplan .pp-cardhead p{color:var(--ink-2);font-size:15px;line-height:1.25}.app-pullplan .pp-st.mini{width:58px;height:50px;flex:none;touch-action:none}
.app-pullplan .pp-cardbody{overflow:auto;padding:0 14px 8px;display:grid;gap:4px;overscroll-behavior:contain}.app-pullplan .pp-cardbody h3{margin-top:4px}
.app-pullplan .pp-need{display:flex;gap:10px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line)}.app-pullplan .pp-need>div{flex:1}.app-pullplan .pp-need b{display:block;font-weight:600;line-height:1.2}.app-pullplan .pp-need div span{font-size:14px;color:var(--ink-2);line-height:1.2;display:block}.app-pullplan .pp-need.ok .ico{color:var(--green)}.app-pullplan .pp-need.no .ico,.app-pullplan .pp-need.no div span{color:var(--red);font-weight:600}.app-pullplan .pp-need.wait .ico{color:var(--ink-3)}.app-pullplan .pp-need .btn{padding:8px 12px;flex:none}
.app-pullplan .pp-gives{font-weight:600}.app-pullplan .pp-nudge{display:flex;gap:8px;padding:8px 14px 12px;border-top:1px solid var(--line)}.app-pullplan .pp-nudge .btn{flex:1;padding:8px 6px;white-space:nowrap;gap:4px}.app-pullplan .pp-flip{transform:scaleX(-1);display:inline-grid}
.app-pullplan .wide .pp-pull{display:grid;grid-template:auto 1fr/1fr minmax(276px,30%)}.app-pullplan .wide .pp-side{grid-area:1/2/3/3;display:flex;flex-direction:column;border-left:1.5px solid var(--ink);background:var(--sheet);min-height:0}.app-pullplan .wide .pp-side .pp-voice{border-top:0;border-bottom:1.5px solid var(--ink)}.app-pullplan .wide .pp-dock{flex:1;min-height:0;display:flex;flex-direction:column;border:0}.app-pullplan .wide .pp-tray{flex-wrap:wrap;overflow:hidden auto;align-content:flex-start;touch-action:pan-y;gap:12px}.app-pullplan .wide .pp-tray .pp-st{touch-action:pan-y;width:calc(50% - 6px);height:84px}.app-pullplan .wide .pp-card{max-height:none;flex:1;min-height:0}.app-pullplan .wide .pp-nudge{margin-top:auto}

.app-pullplan .pp-veil{position:absolute;inset:0;background:#0008;z-index:40;display:flex;align-items:flex-end;justify-content:center}.app-pullplan .pp-sheet{background:var(--paper);width:min(620px,100%);max-height:94%;display:flex;flex-direction:column;animation:pp-up .22s cubic-bezier(.2,.8,.3,1)}@keyframes pp-up{from{transform:translateY(40px);opacity:0}}.app-pullplan .pp-sheet header{display:flex;justify-content:space-between;gap:8px;padding:14px 6px 8px 16px}.app-pullplan .pp-sheet h2{font-size:26px}.app-pullplan .pp-sheetbody{overflow:auto;padding:4px 16px calc(18px + var(--sb));display:grid;gap:12px}.app-pullplan .wide .pp-veil{align-items:center}
.app-pullplan .pp-give{display:grid;gap:9px}.app-pullplan .pp-offer{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;text-align:left;border:1.5px solid var(--ink);background:var(--paper);padding:9px 12px;min-height:54px;width:100%}.app-pullplan .pp-offer>span:not(.pp-face){flex:1}.app-pullplan .pp-offer b{display:block;line-height:1.25;font-weight:600}.app-pullplan .pp-offer small{display:block;color:var(--ink-2);font-size:14px;line-height:1.25}.app-pullplan .pp-offer:active{background:#fff8c2}.app-pullplan .pp-offer em{flex-basis:100%;font-style:normal;color:var(--red);font-size:15px;line-height:1.3}.app-pullplan .pp-offer.no{border-color:var(--red)}.app-pullplan .pp-offer.no b{text-decoration:line-through;text-decoration-color:var(--red);text-decoration-thickness:2px}.app-pullplan .pp-offer.yes{border-color:var(--green);box-shadow:inset 0 0 0 2px var(--green)}
.app-pullplan .pp-reply{color:var(--red);font-weight:600}

.app-pullplan :is(.pp-cons,.pp-ppc){position:absolute;inset:0;display:flex;flex-direction:column}.app-pullplan .pp-scroll{flex:1;min-height:0}.app-pullplan :is(.pp-cons,.pp-ppc) .pp-voice{padding-bottom:calc(6px + var(--sb));min-height:78px}
.app-pullplan .pp-weeks{padding:0 3px;display:grid;grid-template-columns:repeat(6,1fr);background:var(--paper);border-bottom:1.5px solid var(--ink)}.app-pullplan .pp-week{border-right:1px solid var(--line);padding:0 4px 8px;display:grid;gap:7px;align-content:start}.app-pullplan .pp-week:last-child{border:0}.app-pullplan .pp-week>b{font:700 15px/1 var(--head);padding:7px 0 0;text-align:center}
.app-pullplan .pp-st.chip{height:44px;cursor:pointer}.app-pullplan .pp-st.chip .pp-paper{padding:9px 4px 3px}.app-pullplan .pp-st.chip .pp-t{font-size:14px;line-height:1}.app-pullplan .pp-st.chip.sel::before{inset:-3px}.app-pullplan .pp-st.marked .pp-paper{clip-path:none}.app-pullplan .pp-st.marked::after{display:none}.app-pullplan .pp-mk{position:absolute;right:0;bottom:0;z-index:2;width:17px;height:17px;display:grid;place-items:center;color:#fff}.app-pullplan .pp-mk.ok{background:var(--green)}.app-pullplan .pp-mk.no{background:var(--red)}
.app-pullplan .pp-col{max-width:640px;margin:0 auto;padding:14px 14px 22px;display:grid;gap:12px}.app-pullplan .pp-col.wide{max-width:980px}.app-pullplan .pp-taskhead{background:var(--c);padding:12px 14px;clip-path:polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)}.app-pullplan .pp-taskhead h2{font-size:23px}.app-pullplan .pp-taskhead p{margin-top:4px;font-weight:500}.app-pullplan .pp-ask{font:700 19px/1.2 var(--head)}
.app-pullplan .pp-check{background:var(--paper);border:1.5px solid var(--ink)}.app-pullplan .pp-check li+li{border-top:1px solid var(--line)}.app-pullplan .pp-line{display:block;width:100%;text-align:left;padding:9px 14px;min-height:48px;position:relative}.app-pullplan .pp-line b{display:block;font-size:14px;color:var(--ink-2);font-weight:600;line-height:1.2}.app-pullplan .pp-line span{line-height:1.32;display:block}.app-pullplan .pp-line:active{background:#fff8c2}.app-pullplan .pp-line.no{opacity:.5}.app-pullplan .pp-line.circled::after{content:'';position:absolute;inset:-3px 2px;border:3px solid var(--red);border-radius:48% 52% 46% 54%/38% 56% 44% 62%;transform:rotate(-.7deg);pointer-events:none}
.app-pullplan .pp-next{width:100%;min-height:50px}.app-pullplan .pp-base{background:var(--paper);border-top:1.5px solid var(--ink)}.app-pullplan .pp-base .pp-voice{border-top:0}.app-pullplan .pp-act:not(:empty){padding:10px 14px 0}.app-pullplan .pp-act .pp-next{border:1.5px solid var(--ink)}.app-pullplan .pp-act .btn:not(.btn-primary){background:var(--paper)}.app-pullplan .pp-logc{display:grid;gap:2px;line-height:1.25}.app-pullplan .pp-logc b{font-weight:600}.app-pullplan .pp-logc small{font-size:14px;color:var(--ink-2)}.app-pullplan .pp-logc small.red{color:var(--red);font-weight:600}.app-pullplan .pp-con{background:var(--paper);border:1.5px solid var(--red);padding:10px 14px}.app-pullplan .pp-con small{font-size:14px;color:var(--red);font-weight:600}.app-pullplan .pp-con b{display:block;font-size:17px;line-height:1.25}
.app-pullplan .pp-people{display:grid;gap:8px;grid-template-columns:1fr 1fr}.app-pullplan .pp-person{background:var(--paper);border:1.5px solid var(--ink);padding:10px;text-align:left;display:grid;gap:4px;justify-items:start;align-content:start}.app-pullplan .pp-person b{display:block;line-height:1.15}.app-pullplan .pp-person small{font-size:14px;line-height:1.2;display:block;color:var(--ink-2)}.app-pullplan :is(.pp-person,.pp-date).no{opacity:.45;border-color:var(--red)}.app-pullplan :is(.pp-person,.pp-date):active{background:#fff8c2}
.app-pullplan .pp-dates{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.app-pullplan .pp-date{background:var(--paper);border:1.5px solid var(--ink);border-top:10px solid var(--red);padding:8px 4px 10px;display:grid;justify-items:center}.app-pullplan .pp-date b{font:700 44px/.95 var(--head)}.app-pullplan .pp-date small{font-size:15px;font-weight:600}
.app-pullplan .pp-verdict{display:flex;gap:8px;align-items:center;font-weight:700}.app-pullplan .pp-verdict.ok{color:var(--green)}.app-pullplan .pp-logrow{background:var(--paper);border:1.5px solid var(--ink)}.app-pullplan .pp-logrow h3{padding:8px 14px;border-bottom:1.5px solid var(--ink)}.app-pullplan .pp-logrow dl{display:grid;grid-template-columns:auto 1fr}.app-pullplan .pp-logrow :is(dt,dd){padding:7px 14px;border-bottom:1px solid var(--line)}.app-pullplan .pp-logrow dt{color:var(--ink-2);border-right:1px solid var(--line)}.app-pullplan .pp-logrow dd{font-weight:600}.app-pullplan .pp-logrow dd.red{color:var(--red)}.app-pullplan .pp-logrow :is(dt,dd):nth-last-child(-n+2){border-bottom:0}
.app-pullplan .pp-news{background:var(--paper);border:1.5px solid var(--ink);padding:10px 14px;line-height:1.38;width:100%}.app-pullplan .pp-news small{display:block;color:var(--ink-2);font-size:14px;font-weight:600}.app-pullplan .pp-rel{display:grid;grid-template-columns:1fr 1fr;gap:9px}.app-pullplan .pp-fixnote{border:1.5px solid var(--red);background:var(--paper);padding:10px 14px;line-height:1.35}
.app-pullplan .pp-col>.pp-title{border:1.5px solid var(--ink);background:var(--paper)}.app-pullplan .table-wrap{border:1.5px solid var(--ink);background:var(--paper)}

.app-pullplan .pp-title.row{display:flex;align-items:center;gap:10px;justify-content:space-between;background:var(--paper);padding:8px 12px}.app-pullplan .pp-title.row h2{font-size:21px;white-space:nowrap}.app-pullplan .pp-title.row p{font-size:14px;margin:0;line-height:1.2}.app-pullplan .pp-boxes{display:grid;grid-template-columns:repeat(6,22px);gap:3px;flex:none}.app-pullplan .pp-boxes i{height:20px;border:1.5px solid var(--ink);display:grid;place-items:center}.app-pullplan .pp-boxes .ok{color:var(--green)}.app-pullplan .pp-boxes .no{color:var(--red)}
.app-pullplan .pp-col.deck{justify-items:center;max-width:440px;overflow:hidden}.app-pullplan .pp-under{position:relative;width:min(310px,88%);height:clamp(190px,31vh,280px);margin:6px 0 10px}.app-pullplan .pp-st.big{position:absolute;inset:0;touch-action:pan-y}.app-pullplan .pp-st.big .pp-paper{padding:20px 16px 14px}.app-pullplan .pp-st.big .pp-t{font-size:27px;line-height:1.04}.app-pullplan .pp-st.big .pp-d{font-size:15px}.app-pullplan .pp-st.big.small{position:relative;inset:auto;height:132px}.app-pullplan .pp-st.big.small .pp-t{font-size:21px}.app-pullplan .pp-st.big.small .pp-paper{padding:14px 14px 10px}
.app-pullplan .pp-st.swipe{transition:transform .2s}.app-pullplan .pp-st.held{transition:none}.app-pullplan .pp-st.flyr{transform:translate(130%,-20px) rotate(16deg)!important;opacity:0;transition:transform .36s .1s,opacity .28s .18s}.app-pullplan .pp-st.flyl{transform:translate(-130%,-20px) rotate(-16deg)!important;opacity:0;transition:transform .36s .1s,opacity .28s .18s}
.app-pullplan .pp-inkstamp{position:absolute;left:50%;top:60%;transform:translate(-50%,-50%) rotate(-9deg);border:4px solid;padding:2px 12px;font:700 38px/1.05 var(--head);opacity:0;white-space:nowrap;background:#fffd;pointer-events:none}.app-pullplan .pp-inkstamp.ok{color:var(--green)}.app-pullplan .pp-inkstamp.no{color:var(--red)}
.app-pullplan .pp-days{display:inline-flex;gap:3px}.app-pullplan .pp-days i{font:600 13px/21px var(--body);width:22px;height:22px;text-align:center;border:1px solid #15181a66;color:#15181aa6}.app-pullplan .pp-days i.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.app-pullplan .pp-col.deck .pp-two{padding:0;width:100%;flex-wrap:wrap}.app-pullplan .pp-col.deck .pp-fixnote{flex-basis:100%}.app-pullplan .pp-notdone{background:#fff;border:2px solid var(--red);color:var(--red)}.app-pullplan .pp-done{background:var(--green);color:#fff}
.app-pullplan .pp-cellp{display:flex;gap:8px;min-width:0;line-height:1.25}.app-pullplan .pp-cellp small{display:block;margin-top:5px}.app-pullplan .pp-cellp>i{flex:none;width:14px;height:14px;margin-top:3px;border:1px solid #0005}.app-pullplan .pp-yes{color:var(--green)}.app-pullplan .pp-no{color:var(--red)}
.app-pullplan .pp-calc{display:grid;gap:10px;align-content:start}.app-pullplan .pp-eq{display:grid;grid-template-columns:repeat(3,1fr);border:1.5px solid var(--ink);background:var(--paper)}.app-pullplan .pp-cell{padding:6px;border-right:1px solid var(--ink)}.app-pullplan .pp-cell:last-child{border:0}.app-pullplan .pp-cell small{font-size:15px;display:block;color:var(--ink-2);line-height:1.2}.app-pullplan .pp-cell b{font:700 34px/1.1 var(--head);display:block;min-height:38px;white-space:pre}.app-pullplan .pp-cell.cur{background:var(--hl)}.app-pullplan .pp-cell.no b{color:var(--red)}
.app-pullplan .pp-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}.app-pullplan .pp-pad button{min-height:46px;background:var(--paper);border:1.5px solid var(--ink);font:700 23px/1 var(--head);display:grid;place-items:center}.app-pullplan .pp-pad button:active{background:var(--hl)}.app-pullplan .pp-pad .ok{background:var(--ink);color:#fff}
.app-pullplan .pp-whys{display:grid;gap:8px}.app-pullplan .pp-whys li{display:flex;gap:8px;align-items:center}.app-pullplan .pp-whys li span:last-child{background:var(--paper);border:1.5px solid var(--ink);padding:7px 12px;line-height:1.3}.app-pullplan .pp-whys li:nth-child(2){margin-left:14px}.app-pullplan .pp-whys li:nth-child(3){margin-left:28px}
.app-pullplan .pp-reasons{display:grid;grid-template-columns:1fr 1fr;gap:8px}.app-pullplan .pp-reason{min-height:48px;padding:7px 10px;background:var(--paper);border:1.5px solid var(--ink);text-align:left;font-weight:600;line-height:1.2}.app-pullplan .pp-reason:active{background:#fff8c2}.app-pullplan .pp-reason.no{border-color:var(--red);color:var(--red);text-decoration:line-through}.app-pullplan .pp-reason.yes{background:var(--green);border-color:var(--green);color:#fff}
.app-pullplan .pp-fig{background:var(--paper);border:1.5px solid var(--ink);padding:10px 10px 6px}.app-pullplan .pp-fig figcaption{font-size:15px;font-weight:600;padding:0 4px;line-height:1.25}.app-pullplan .pp-fig svg{display:block;width:100%}.app-pullplan .pp-fig text{font:500 13px var(--body);fill:var(--ink-2)}.app-pullplan .pp-fig .b{font-weight:700;fill:var(--ink)}.app-pullplan .pp-pat>div{display:grid;gap:10px;align-content:start}
.app-pullplan .pp-bars{background:var(--paper);border:1.5px solid var(--ink)}.app-pullplan .pp-bar{display:grid;grid-template-columns:1fr 26px;gap:2px 8px;width:100%;text-align:left;padding:7px 12px 9px;min-height:48px;border-bottom:1px solid var(--line);align-items:center}.app-pullplan .pp-bar:last-child{border:0}.app-pullplan .pp-bar span{line-height:1.15;grid-column:1/3}.app-pullplan .pp-bar i{height:12px;display:block}.app-pullplan .pp-bar u{display:block;height:100%;background:var(--ink);border-radius:0 4px 4px 0}.app-pullplan .pp-bar b{font:700 18px/1 var(--head)}.app-pullplan .pp-bar.cur{background:var(--hl)}.app-pullplan .pp-bar.no{opacity:.5}
.app-pullplan .pp-seg{display:flex;border:1.5px solid var(--ink);background:var(--paper)}.app-pullplan .pp-seg button{flex:1;min-height:44px;font-weight:600;border-right:1px solid var(--ink);padding:0 6px}.app-pullplan .pp-seg button:last-child{border:0}.app-pullplan .pp-seg [aria-pressed=true]{background:var(--ink);color:#fff}
.app-pullplan .pp-sort{display:grid;gap:8px;background:var(--paper);border:1.5px solid var(--ink);padding:10px 12px 14px}.app-pullplan .pp-grp>b{font:700 17px/1.4 var(--head)}.app-pullplan .pp-grp em{font-style:normal;margin-left:8px;color:var(--red)}.app-pullplan .pp-grp>div{display:flex;flex-wrap:wrap;gap:7px}.app-pullplan .pp-st.tiny{width:62px;height:40px;cursor:default}.app-pullplan .pp-st.tiny .pp-paper{padding:9px 4px 2px}.app-pullplan .pp-st.tiny .pp-t{font-size:14px}
.app-pullplan .pp-why{display:grid;gap:12px;align-content:start}.app-pullplan .pp-more:empty{display:none}.app-pullplan .wide :is(.pp-sum,.pp-pat,.pp-two2){grid-template-columns:1fr 1fr;align-items:start}.app-pullplan .wide .pp-more{grid-column:1/3}.app-pullplan .wide .stay{position:sticky;top:12px}.app-pullplan .wide .pp-col.deck{max-width:860px;grid-template:auto auto 1fr/minmax(260px,320px) 1fr;justify-items:stretch;column-gap:26px}.app-pullplan .wide .deck .pp-ask{grid-area:1/2}.app-pullplan .wide .deck .pp-under{grid-area:1/1/4/2;width:100%;height:196px}.app-pullplan .wide .deck .pp-news{grid-area:2/2;align-self:start}.app-pullplan .wide .deck .pp-two{grid-area:3/2;align-self:start}.app-pullplan .wide .pp-boxes{grid-template-columns:repeat(12,22px)}.app-pullplan .wide .pp-title.row>div:first-child{display:flex;gap:14px;align-items:baseline}
.app-pullplan .wide .pp-cons{display:grid;grid-template:1fr auto/300px 1fr}.app-pullplan .wide .pp-weeks{grid-area:1/1/2/2;grid-template-columns:1fr 1fr 1fr;border-bottom:0;border-right:1.5px solid var(--ink);align-content:start;overflow:auto}.app-pullplan .wide .pp-week{border-bottom:1px solid var(--line);min-height:74px}.app-pullplan .wide .pp-week:nth-child(3n){border-right:0}.app-pullplan .wide .pp-base{grid-area:2/1/3/3;display:flex;flex-direction:row-reverse;align-items:center}.app-pullplan .wide .pp-base .pp-voice{flex:1}.app-pullplan .wide .pp-act:not(:empty){padding:4px 14px;width:260px;flex:none}.app-pullplan .wide :is(.pp-cons,.pp-ppc) .pp-voice{min-height:58px}

.app-pullplan .pp-takt{position:absolute;inset:0;display:flex;flex-direction:column}.app-pullplan .pp-yard{flex:1;min-height:150px;background:var(--paper);position:relative;overflow:auto hidden}.app-pullplan .pp-train{position:absolute;inset:0;min-width:calc(var(--n)*44px + 8px);display:grid;grid-template:100%/repeat(var(--n),1fr);gap:0 3px;padding:0 4px}
.app-pullplan .pp-wagon{display:flex;flex-direction:column;justify-content:flex-end;position:relative}.app-pullplan .pp-wagon.aim{background:var(--hl)}.app-pullplan .pp-wagon.nope{background:#f9cfca}.app-pullplan .pp-stack{display:grid;gap:2px}.app-pullplan .pp-st.pk{touch-action:none}.app-pullplan .pp-st.pk .pp-paper{padding:8px 3px 3px;clip-path:polygon(0 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%)}.app-pullplan .pp-st.pk::after{width:8px;height:8px}.app-pullplan .pp-st.pk .pp-t{font-size:14px;line-height:1;letter-spacing:-.2px}.app-pullplan .pp-st.slim .pp-t{white-space:nowrap}.app-pullplan .pp-st.pk .pp-d{font-size:13px;margin-top:auto}.app-pullplan .pp-st.slim .pp-paper{padding:1px 3px 0;justify-content:center}.app-pullplan .pp-st.slim .pp-paper::before{height:2px}.app-pullplan .pp-st.slim .pp-t{font-size:13px}.app-pullplan .pp-st.ghost.pk .pp-t{font-size:17px}.app-pullplan .pp-st.pk.sel::before{inset:-3px}
.app-pullplan .pp-car{height:44px;margin:2px 0 8px;background:var(--ink);color:#fff;text-align:center;position:relative;padding-top:4px;flex:none}.app-pullplan .pp-car b{font:700 17px/1 var(--head);display:block}.app-pullplan .pp-car span{font:600 13px/1.2 var(--body);display:block}.app-pullplan .pp-car::before,.app-pullplan .pp-car::after{content:'';position:absolute;bottom:-6px;width:10px;height:10px;border-radius:50%;background:#fff;border:3px solid var(--ink)}.app-pullplan .pp-car::before{left:5px}.app-pullplan .pp-car::after{right:5px}.app-pullplan .pp-wagon.over .pp-car{background:var(--red)}.app-pullplan .pp-wagon.over .pp-car::before,.app-pullplan .pp-wagon.over .pp-car::after{border-color:var(--red)}
.app-pullplan .pp-over{position:absolute;z-index:4;pointer-events:none;font-size:14px;line-height:1;letter-spacing:-.2px;max-width:calc(100% - 6px);padding-right:2px}.app-pullplan .pp-tline{position:absolute;left:0;right:0;border-top:3px solid var(--red);z-index:3;pointer-events:none}.app-pullplan .pp-tline span{position:absolute;left:4px;bottom:3px;font:700 14px/1 var(--head);background:var(--red);color:#fff;padding:3px 6px}.app-pullplan .pp-tline.spare{border-top:1.5px dashed var(--red)}
.app-pullplan .pp-tside{border-top:1.5px solid var(--ink);background:var(--paper);display:flex;flex-direction:column}.app-pullplan .pp-ctl{display:grid;grid-template-columns:1.2fr 1fr;gap:12px;padding:8px 12px}.app-pullplan .pp-ctl .pp-next{grid-column:1/3}.app-pullplan .pp-ctl small{font-size:14px;color:var(--ink-2);display:block;padding-bottom:3px;line-height:1.2}.app-pullplan .pp-step{display:flex;border:1.5px solid var(--ink)}.app-pullplan .pp-step button{width:44px;min-height:44px;display:grid;place-items:center}.app-pullplan .pp-step b{flex:1;display:grid;place-items:center;font:700 22px/1 var(--head);border:solid var(--ink);border-width:0 1px}
.app-pullplan .pp-flow{height:166px;padding:2px 8px 0;overflow:hidden}.app-pullplan .pp-flow svg{display:block}.app-pullplan .pp-flow text{font:600 13px var(--body);fill:var(--ink-2)}.app-pullplan .pp-flow .b{font-weight:700;fill:var(--ink)}.app-pullplan .pp-flow .r{font-weight:700;fill:var(--red)}.app-pullplan .pp-tside .pp-voice{padding-bottom:calc(6px + var(--sb));min-height:78px}
.app-pullplan .wide .pp-takt{display:grid;grid-template:auto 1fr/1fr minmax(340px,42%)}.app-pullplan .wide .pp-takt .pp-strip{grid-area:1/1/2/3}.app-pullplan .wide .pp-tside{border-top:0;border-left:1.5px solid var(--ink);min-height:0}.app-pullplan .wide .pp-flow{flex:1;min-height:0;height:auto}.app-pullplan .wide .pp-ctl{padding:6px 12px}
.app-pullplan .short .pp-taskhead{padding:7px 12px 8px}.app-pullplan .short .pp-taskhead h2{font-size:21px}.app-pullplan .short .pp-taskhead p{margin:1px 0 0;line-height:1.3}.app-pullplan .short .pp-col{padding:10px 14px 12px;gap:9px}.app-pullplan .short .pp-con{padding:5px 12px}.app-pullplan .short .pp-con small{display:none}.app-pullplan .short .pp-person{grid-template-columns:38px 1fr;align-items:center;padding:6px 10px}.app-pullplan .short .pp-person .pp-face{width:36px!important;height:36px!important}.app-pullplan .short .pp-date{border-top-width:7px;padding:3px 4px 6px}.app-pullplan .short .pp-date b{font-size:34px}
.app-pullplan .short .pp-pad{grid-template-columns:repeat(6,1fr)}.app-pullplan .short .pp-pad button{font-size:20px}.app-pullplan .short .pp-eq{grid-column:1}.app-pullplan .short .pp-cell b{font-size:28px;min-height:31px}
.app-pullplan .short .pp-pull{grid-template-columns:1fr minmax(300px,36%)}.app-pullplan .short .pp-cardhead{padding:4px 2px 0 14px}.app-pullplan .short .pp-cardhead .mini{display:none}.app-pullplan .short .pp-cardhead h2{font-size:20px}.app-pullplan .short .pp-need.no div span{display:none}.app-pullplan .short .pp-need{padding:4px 0}.app-pullplan .short .pp-fixnote{padding:7px 12px}.app-pullplan .short .pp-next{min-height:46px}.app-pullplan .short .pp-st.big.small{height:92px}.app-pullplan .short .pp-st.big.small .pp-days{display:none}.app-pullplan .short .stay{top:10px}.app-pullplan .short .pp-nudge{padding:6px 10px 8px}.app-pullplan .short .pp-pull .pp-voice{min-height:58px}.app-pullplan .short .pp-pull .pp-voice .pp-face{width:38px!important;height:38px!important}.app-pullplan .short .pp-sheet header{padding:8px 6px 4px 16px}.app-pullplan .short .pp-sheet h2{font-size:23px}.app-pullplan .short .pp-offer{min-height:48px;padding:6px 12px}
@media(prefers-reduced-motion:reduce){.app-pullplan *{animation:none!important;transition:none!important}}
`;

export default {
  id: 'pullplan',
  init(sim) {
    h = sim.ui.h; icon = sim.ui.icon;
    if (!document.getElementById('css-pullplan')) { const s = document.createElement('style'); s.id = 'css-pullplan'; s.textContent = CSS; document.head.append(s); }
    sim.ui.apps.register({ id: 'pullplan', name: 'Pull plan board', icon: 'gantt', group: 'plan', order: 22, blurb: 'Plan with the forepeople: pull plan, make-ready, weekly promises and takt.', roles: ['superintendent', 'field-coordinator', 'project-coordinator', 'project-manager', 'scheduler'], tasks: TASKS.map(({ id, title, brief, roles }) => ({ id, title, brief, roles })), mount });
  },
};
