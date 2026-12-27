// World constants. Metres, Y up. +X = east, -Z = north. THE single source of truth for coordinates.
export const GRID = { x: [0, 9, 18, 27, 36, 45, 54], z: [0, 9, 18, 27, 36], xNames: ['1', '2', '3', '4', '5', '6', '7'], zNames: ['A', 'B', 'C', 'D', 'E'] };
export const GRADE = -0.15;             // exterior ground elevation around the building
export const SLAB = 0.30;               // slab thickness; slab TOP is at the level elevation
export const F2F = 4.5;                 // floor to floor
export const CEIL = 2.75;               // finished ceiling height above floor
export const COL = 0.6;                 // square column size
export const EDGE = 0.5;                // slab projects this far past the perimeter grid lines
export const LEVELS = {
  b1: { y: -4.5, name: 'Level B1', stage: 'Mechanical, electrical & loading dock: commissioning' },
  l1: { y: 0, name: 'Level 1', stage: 'Emergency & imaging: finishes and deficiency walk' },
  l2: { y: 4.5, name: 'Level 2', stage: 'Operating rooms: ceilings, booms, medical gas' },
  l3: { y: 9, name: 'Level 3', stage: 'Inpatient: framing, in-wall rough-in, board' },
  l4: { y: 13.5, name: 'Level 4', stage: 'Overhead MEP rough-in, hangers, layout, curtain wall' },
  l5: { y: 18, name: 'Level 5', stage: 'Reshoring, fireproofing, strip-out' },
  l6: { y: 22.5, name: 'Level 6', stage: 'Formwork, rebar and concrete placement' },
};
// Rectangles are [x0, z0, x1, z1]
export const PLAN = {
  building: [-0.5, -0.5, 54.5, 36.5],
  corridorN: [6.0, 10.2, 48.0, 12.9],     // racetrack corridor, north leg
  corridorS: [6.0, 23.1, 48.0, 25.8],     // south leg
  corridorW: [6.0, 10.2, 8.7, 25.8],      // west cross corridor
  corridorE: [45.3, 10.2, 48.0, 25.8],    // east cross corridor
  roomsN: [0, 0, 54, 10.2],               // perimeter rooms (patient rooms ~6 m modules)
  roomsS: [0, 25.8, 54, 36],
  roomsW: [0, 10.2, 6.0, 25.8],
  roomsE: [48.0, 10.2, 54, 25.8],
  support: [8.7, 12.9, 45.3, 23.1],       // interior support strip (contains cores)
  elevatorCore: [21, 13.2, 33, 22.8],     // concrete shear core, 0.3 walls
  elevatorShafts: [                       // clear openings through every slab
    [21.3, 13.5, 24.9, 16.4], [25.2, 13.5, 28.8, 16.4], [29.1, 13.5, 32.7, 16.4],
    [21.3, 19.6, 24.9, 22.5], [25.2, 19.6, 28.8, 22.5], [29.1, 19.6, 32.7, 22.5]],
  elevatorLobby: [21, 16.6, 33, 19.4],    // open at x=21 and x=33
  stairA: [9.3, 14.5, 12.3, 21.5],        // door in WEST wall at z 14.9..15.9
  stairB: [41.7, 14.5, 44.7, 21.5],       // door in EAST wall at z 14.9..15.9
  mechShaft: [34.5, 14.5, 38.0, 17.5],    // slab opening for risers
  elecRoom: [34.5, 18.5, 38.0, 21.5],     // sleeves, no big opening
  hoistOpening: [15, 36.5, 19, 36.5],     // south slab edge, landings on every level
};
export const SITE = {
  bounds: [-58, -22, 108, 72],            // site fence line
  building: [0, 0, 54, 36],
  hoist: [15, 36.8, 19, 40.2],            // material/personnel hoist car footprint
  towerCrane: { x: 60, z: 18, hookMax: 46, jib: 62, counterJib: 16 },
  apron: [-8, 40.5, 65, 45.5],            // one-way truck road along the south face, traffic runs west -> east
  roadIn: [-10, 40.5, -3, 72],            // gate A in (x -10..-3, z = 72), runs north to the apron
  roadOut: [60, 40.5, 66, 72],            // apron east end, runs south to gate B out
  gateA: { x: -6.5, z: 72 }, gateB: { x: 63, z: 72 }, pedGate: { x: 69, z: 72 },
  pump: { x: 40, z: 43 },                 // concrete boom pump set up here
  laydown: [0, 47, 57, 69],
  pit: [-50, -14, -14, 22], pitDepth: -5, // open excavation; ramp on the south side
  pitRamp: [-38, 22, -30, 40],            // slopes from -5 at z=22 up to grade at z=40
  steelWing: [72, -16, 99, 11],           // structural steel diagnostic wing, 3 x 3 bays of 9 m, levels at 0, 4.5, 9
  mobileCrane: { x: 86, z: 20 },
  trailers: [67, 42, 104, 69],
  gcTrailer: { rect: [70, 46, 94, 58], floor: 0.45, h: 2.7 },
  existingHospital: [-12, -60, 66, -27],  // occupied hospital to the north (outside the fence)
  linkBridge: { x: [24, 30], y: 4.5, z: [-27, -0.5] },
  street: [-90, 74, 140, 88],
  spawn: { x: 71, z: 67, yaw: 35 },       // degrees; 0 looks north (-Z), 35 shows the arch, the tower and the crane together
};
export const ROLES = {
  'project-coordinator': { name: 'Project Coordinator', short: 'PC', color: '#1f5fd6' },
  'field-coordinator': { name: 'Field Coordinator', short: 'FC', color: '#d6502a' },
  'superintendent': { name: 'Superintendent', short: 'SI', color: '#15181a' },
  'project-manager': { name: 'Project Manager', short: 'PM', color: '#6a3fb5' },
  'hse': { name: 'HSE Coordinator', short: 'HSE', color: '#1e8f4e' },
  'qaqc': { name: 'Quality Coordinator', short: 'QC', color: '#c22d5e' },
  'vdc': { name: 'VDC / BIM Coordinator', short: 'VDC', color: '#0e8c97' },
  'scheduler': { name: 'Project Scheduler', short: 'SCH', color: '#a86a00' },
};
export const TRADES = {
  'survey': 'Survey & layout', 'earthworks': 'Earthworks', 'piling-shoring': 'Piling & shoring', 'site-utilities': 'Site utilities',
  'formwork': 'Formwork carpenters', 'rebar': 'Reinforcing steel', 'concrete': 'Concrete placing & finishing', 'structural-steel': 'Structural steel',
  'fireproofing': 'Fireproofing', 'masonry': 'Masonry', 'waterproofing': 'Waterproofing & air barrier', 'roofing': 'Roofing', 'curtain-wall': 'Curtain wall & glazing',
  'steel-studs': 'Steel stud framing', 'drywall': 'Drywall & taping', 'firestopping': 'Firestopping', 'painting': 'Painting', 'flooring': 'Flooring & tile',
  'millwork': 'Millwork', 'ceilings': 'Acoustic ceilings', 'doors': 'Doors & hardware', 'plumbing': 'Plumbing', 'hvac': 'Sheet metal / HVAC', 'pipefitting': 'Mechanical piping',
  'insulation': 'Mechanical insulation', 'sprinkler': 'Fire protection', 'electrical': 'Electrical', 'low-voltage': 'Low voltage & nurse call', 'controls': 'Building automation',
  'medical-gas': 'Medical gas', 'elevators': 'Elevators', 'medical-equipment': 'Medical equipment', 'crane-rigging': 'Crane & rigging', 'scaffold': 'Scaffold', 'hoist': 'Hoist',
  'labour': 'Site labour', 'gc': 'General contractor', 'commissioning': 'Commissioning', 'consultant': 'Architect / engineer', 'owner': 'Owner / hospital',
};
export const QUALITY = {
  low: { dpr: 1.0, shadow: 1024, shadowEvery: 6, pointLights: 2, far: 260, aniso: 2, tex: 256, npcFar: 35, near: .6, floors: 1, view: .6 },
  medium: { dpr: 1.5, shadow: 1536, shadowEvery: 3, pointLights: 3, far: 380, aniso: 4, tex: 512, npcFar: 55, near: .85, floors: 2, view: .85 },
  high: { dpr: 2.0, shadow: 2048, shadowEvery: 2, pointLights: 4, far: 520, aniso: 8, tex: 512, npcFar: 90, near: 1.1, floors: 4, view: 1.4 },
};
export const inRect = (r, x, z, pad = 0) => x >= r[0] - pad && x <= r[2] + pad && z >= r[1] - pad && z <= r[3] + pad;
