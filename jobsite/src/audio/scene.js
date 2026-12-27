// What the site sounds like when nobody is playing: who makes noise, where, how often, and how each kind of place colours what you hear.
// audio.js reads these tables. Positions are world metres, so walking toward Level 6 makes the hammers on Level 6 louder.
import { SITE, LEVELS } from '../config.js';

// How open each floor is to the outdoors: 1 = no walls, 0 = sealed. Level 1 to 3 have their glass, Level 4 and 5 are waiting for it.
export const LEAK = [.05, .15, .18, .34, .72, .9];
export const LEAK_TRAILER = .16;

// Regions: [x0, y, z0, x1, z1]. Heights are about where hands and tools are.
const floor = (id) => [2.5, LEVELS[id].y + 1.3, 2, 51.5, 34];
const [px0, pz0, px1, pz1] = SITE.pit, [sx0, sz0, sx1, sz1] = SITE.steelWing, tc = SITE.towerCrane, tr = SITE.gcTrailer.rect;
export const AREAS = {
  b1: floor('b1'), l1: floor('l1'), l2: floor('l2'), l3: floor('l3'), l4: floor('l4'), l5: floor('l5'), l6: floor('l6'),
  pit: [px0 + 4, SITE.pitDepth + 1, pz0 + 4, px1 - 4, pz1 - 4], lip: [px1 - 6, 1, pz1 - 10, px1 + 3, pz1 + 14],
  steel: [sx0, 9.6, sz0, sx1, sz1], steelyard: [sx0, 1, 12, sx1, 30],
  laydown: [SITE.laydown[0] + 4, 1, SITE.laydown[1] + 3, SITE.laydown[2] - 4, SITE.laydown[3] - 3], apron: [-4, 1.5, 41.5, 60, 44.5], gate: [-9, 1.5, 58, -4, 70],
  crane: [tc.x, tc.hookMax + 4, tc.z, tc.x, tc.z], hoist: [SITE.hoist[0], 10, SITE.hoist[1], SITE.hoist[2], SITE.hoist[3]],
  trailer: [tr[0] + 1, 1.5, tr[1] + 1, tr[2] - 1, tr[3] - 1], trailers: [66, 1.5, 58, 100, 68],
  trees: [-70, 6, 90, 120, 104], roofs: [-10, 16, -50, 60, -30], hospitalRoof: [22, 17, -44, 30, -40],
};

// Everything that happens now and then. [sound, area, [shortest, longest gap in seconds], level, options]
//   trades   a worker of this trade in that area makes the noise when one is there       day    'work' (default) | 'light' daylight | 'any'
//   hold     seconds a looping sound runs         path   [[x,y,z],[x,y,z],seconds] it travels     first   seconds before the first one
//   unless   manifest ids: once one of these is loaded and engines of its own are running, this stand-in keeps quiet     not = quiet as soon as it is loaded
export const EMITTERS = [
  // Level 6: carpenters and rebar placers, all day
  ['hammer-burst', 'l6', [5, 13], .8, { trades: ['formwork'] }], ['form-pins', 'l6', [13, 32], .8, { trades: ['formwork'] }], ['saw', 'l6', [12, 30], .8, { trades: ['formwork'] }], ['lumber-drop', 'l6', [18, 46], .9, { trades: ['formwork'] }], ['tie-gun', 'l6', [9, 22], .8, { trades: ['rebar'] }], ['rebar-drop', 'l6', [28, 75], .9, { trades: ['rebar'] }], ['rebar-drop', 'laydown', [50, 120], .8, {}], ['impact-driver', 'l6', [15, 34], .8, { trades: ['formwork', 'scaffold'] }], ['shout', 'l6', [24, 60], .7, { trades: ['formwork', 'rebar', 'crane-rigging'] }], ['whistle', 'l6', [60, 150], .6, { trades: ['crane-rigging'] }],
  // Level 5: stripping and reshoring, fireproofing
  ['hammer-steel', 'l5', [18, 45], .7, { trades: ['formwork'] }], ['lumber-drop', 'l5', [20, 50], .9, { trades: ['formwork'] }], ['form-pins', 'l5', [22, 54], .8, { trades: ['formwork'] }], ['spray', 'l5', [16, 40], .8, { trades: ['fireproofing'] }], ['chain', 'l5', [30, 80], .6, { trades: ['formwork', 'labour'] }], ['clank', 'l5', [12, 34], .8, { trades: ['formwork', 'scaffold'] }],
  // Level 4: everybody is drilling into the ceiling
  ['hammer-drill', 'l4', [8, 19], .8, { trades: ['hvac', 'electrical', 'sprinkler', 'pipefitting', 'plumbing'] }], ['impact-driver', 'l4', [6, 15], .8, { trades: ['hvac', 'electrical'] }], ['pipe-clang', 'l4', [20, 50], .8, { trades: ['plumbing', 'pipefitting', 'sprinkler'] }], ['grinder', 'l4', [18, 44], .7, { trades: ['pipefitting', 'hvac'] }], ['stud-drop', 'l4', [26, 70], .7, { trades: ['electrical', 'hvac'] }], ['ratchet', 'l4', [16, 36], .8, { trades: ['sprinkler', 'pipefitting', 'curtain-wall'] }], ['pin-shot', 'l4', [30, 80], .7, { trades: ['electrical', 'hvac'] }], ['scissor-lift', 'l4', [26, 60], .8, { hold: 3.4, trades: ['hvac', 'electrical', 'sprinkler'] }], ['radio', 'l4', [45, 110], .8, { trades: ['gc', 'curtain-wall'] }],
  // Level 3: studs and board
  ['screw-gun-burst', 'l3', [5, 13], .9, { trades: ['drywall', 'steel-studs'] }], ['chop-saw', 'l3', [16, 38], .8, { trades: ['steel-studs'] }], ['stud-drop', 'l3', [16, 40], .8, { trades: ['steel-studs'] }], ['pin-shot', 'l3', [22, 60], .8, { trades: ['steel-studs'] }], ['impact-driver', 'l3', [10, 26], .7, { trades: ['steel-studs', 'electrical', 'plumbing'] }], ['tape-measure', 'l3', [12, 30], .8, { trades: ['steel-studs', 'drywall'] }], ['hammer', 'l3', [14, 34], .7, { trades: ['electrical', 'plumbing'] }],
  // Level 2: ceilings, booms, medical gas
  ['impact-driver', 'l2', [10, 26], .7, { trades: ['ceilings', 'medical-gas', 'electrical'] }], ['screw-gun', 'l2', [8, 22], .8, { trades: ['ceilings', 'drywall'] }], ['ratchet', 'l2', [14, 36], .8, { trades: ['medical-gas', 'hvac'] }], ['hammer-drill', 'l2', [35, 80], .6, { trades: ['medical-gas', 'medical-equipment'] }], ['vacuum', 'l2', [28, 70], .8, { hold: 6, trades: ['labour'] }], ['clank', 'l2', [18, 48], .6, { trades: ['medical-gas'] }],
  // Level 1: finishers. Quiet, close work
  ['sander', 'l1', [7, 18], .9, { trades: ['drywall', 'painting'] }], ['spray', 'l1', [16, 40], .7, { trades: ['painting'] }], ['door', 'l1', [22, 60], .7, { trades: ['doors'] }], ['screw-gun', 'l1', [12, 30], .8, { trades: ['doors', 'millwork', 'ceilings'] }], ['vacuum', 'l1', [35, 80], .7, { hold: 7, trades: ['labour', 'flooring'] }], ['chop-saw', 'l1', [35, 85], .5, { trades: ['millwork', 'flooring'] }], ['tape-measure', 'l1', [14, 36], .8, { trades: ['flooring', 'millwork'] }], ['voice', 'l1', [16, 44], .8, {}],
  // Basement: pipe, plant and the dock
  ['pipe-clang', 'b1', [18, 46], .7, { trades: ['pipefitting', 'plumbing'] }], ['ratchet', 'b1', [12, 32], .9, { trades: ['pipefitting', 'commissioning'] }], ['clank', 'b1', [14, 38], .7, { trades: ['pipefitting', 'electrical'] }], ['roll-door', 'b1', [80, 190], .8, {}], ['radio', 'b1', [40, 100], .8, { trades: ['commissioning', 'gc', 'electrical'] }], ['door', 'b1', [40, 100], .7, {}],
  // Steel wing
  ['impact-wrench', 'steel', [9, 22], .8, { trades: ['structural-steel'] }], ['hammer-steel', 'steel', [13, 32], .8, { trades: ['structural-steel'] }], ['clank', 'steel', [10, 28], .9, { trades: ['structural-steel'] }], ['chain', 'steelyard', [24, 60], .8, { trades: ['structural-steel', 'crane-rigging'] }], ['shout', 'steel', [30, 80], .7, { trades: ['structural-steel'] }], ['grinder', 'steel', [30, 75], .7, { trades: ['structural-steel'] }], ['whistle', 'steelyard', [70, 160], .6, { trades: ['crane-rigging'] }],
  // The excavation
  ['dig', 'pit', [7, 14], .9, { unless: ['earthworks'] }], ['bucket-clang', 'pit', [18, 44], .9, { unless: ['earthworks'] }], ['dump', 'pit', [26, 60], .8, { unless: ['earthworks'] }], ['backup-alarm', 'pit', [24, 60], .8, { hold: 5, unless: ['earthworks', 'traffic'] }], ['hammer-steel', 'pit', [30, 75], .7, { trades: ['piling-shoring', 'earthworks'] }],
  // Yard, gates and the lift
  ['backup-alarm', 'laydown', [40, 100], .8, { hold: 6, unless: ['traffic'] }], ['lumber-drop', 'laydown', [28, 70], .8, {}], ['clank', 'laydown', [16, 44], .8, {}], ['chain', 'laydown', [30, 80], .8, {}], ['air-brake', 'apron', [30, 80], .8, { unless: ['traffic'] }], ['air-brake', 'gate', [45, 120], .8, { unless: ['traffic'] }], ['truck-horn', 'gate', [180, 420], .6, { first: 70 }], ['hoist-bell', 'hoist', [30, 80], .8, { not: ['hoist'] }], ['hoist-car', 'hoist', [34, 80], .8, { hold: 7, not: ['hoist'] }], ['horn', 'crane', [70, 180], .7, { first: 25 }], ['shout', 'laydown', [45, 120], .6, {}], ['cab-door', 'laydown', [50, 130], .8, {}],
  // Office trailer
  ['typing', 'trailer', [4, 11], .9, { inside: true }], ['phone', 'trailer', [45, 120], .8, { inside: true }], ['plotter', 'trailer', [50, 130], .9, { inside: true }], ['voice', 'trailer', [9, 26], .7, { inside: true }], ['door', 'trailers', [40, 110], .7, {}],
  // The town, which does not care about the schedule
  ['truck-pass', 'gate', [16, 40], .8, { day: 'any', path: [[-88, 1.4, 79.2], [138, 1.4, 79.2], 6.4], flip: true }], ['siren', 'roofs', [170, 420], .8, { day: 'any', first: 110 }], ['horn', 'trees', [90, 260], .35, { day: 'any' }], ['crow', 'trees', [22, 60], .9, { day: 'light' }], ['crow', 'roofs', [40, 110], .9, { day: 'light' }], ['sparrow', 'trailers', [11, 34], .9, { day: 'light' }], ['sparrow', 'laydown', [18, 48], .8, { day: 'light' }],
  ['helicopter', 'hospitalRoof', [260, 520], 1, { day: 'any', first: 75, path: [[210, 95, -190], [50, 26, -45.5], 14] }],
  // The radio on your own vest
  ['radio', 'self', [75, 180], .5, { first: 40 }],
];
// Always running. [sound, position, level, options]
export const FIXED = [
  ['hvac', [26, 17, -42], 1, {}], ['hvac', [2, 14, -48], .7, {}],
  ['generator', [104, .8, 38], .7, { work: true, not: ['yard'] }], ['office-air', [82, 2.4, 52], 1, { inside: true }], ['compressor', [93, .8, 24], .6, { work: true }],
];

// How a kind of place colours sound. wet = how much the room rings. loops = [sound, level], heard everywhere in it. now and then = [sound, gap, level, metres away, options]
export const BEDS = {
  'interior-rough': { wet: .42, extras: [['drip', [5, 16], .8, [3, 9], { wetOnly: true }]] },
  'interior-finish': { wet: .16, loops: [['neg-air', .24]] },
  basement: { wet: .52, loops: [['transformer', .4], ['hvac', .3]], extras: [['drip', [7, 22], .7, [3, 10], {}]] },
  deck: { wet: .035, extras: [['sling-creak', [18, 50], .7, [6, 16], {}]] },
  steel: { wet: .07, extras: [['sling-creak', [22, 60], .6, [8, 18], {}]] },
  yard: { wet: .05 }, pit: { wet: .16 }, street: { wet: .06 },
  office: { wet: .08 }, cab: { wet: .02 },
};
export const BED_ALIAS = { 'interior-finished': 'interior-finish', interior: 'interior-rough', finish: 'interior-finish', rough: 'interior-rough', rooftop: 'deck', roof: 'deck', plant: 'basement', mechanical: 'basement', site: 'yard', exterior: 'yard', excavation: 'pit', trailer: 'office', trailers: 'office', icra: 'interior-finish', hospital: 'interior-finish', city: 'street' };
export const ZONE_BED = { b1: 'basement', l1: 'interior-finish', l2: 'interior-rough', l3: 'interior-rough', l4: 'interior-rough', l5: 'interior-rough', l6: 'deck', steelwing: 'steel', excavation: 'pit', yard: 'yard', trailers: 'office', icra: 'interior-finish' };

// Site hours, in site minutes. The horn goes for the start, coffee, lunch and the end, and the tools stop with it.
export const HORNS = [420, 600, 615, 720, 750, 1050];
export function workLevel(minutes) {
  const m = ((minutes % 1440) + 1440) % 1440;
  if (m < 405 || m >= 1056) return 0; if (m < 420) return .25; if (m < 430) return .45;       // boots on, toolbox talk
  if ((m >= 600 && m < 615) || (m >= 720 && m < 750)) return .06; if (m >= 1038) return .4;   // coffee, lunch, clean up
  return 1;
}
// Workers kneeling, up a ladder or running something: what comes from their hands depends on the trade
export const TRADE_HANDS = { rebar: ['tie-gun', 2.6, 3, .8], electrical: ['impact-driver', 5, 7, .7], 'low-voltage': ['screw-gun', 7, 8, .6], hvac: ['screw-gun', 5, 7, .8], sprinkler: ['ratchet', 4, 6, .8], pipefitting: ['ratchet', 4, 6, .8], plumbing: ['ratchet', 5, 7, .8], 'medical-gas': ['ratchet', 5, 8, .7], formwork: ['hammer', 1.4, 5, .8], 'steel-studs': ['screw-gun', 4, 6, .8], drywall: ['screw-gun', 3, 5, .8], ceilings: ['screw-gun', 6, 8, .7], doors: ['screw-gun', 6, 8, .7], millwork: ['screw-gun', 6, 9, .7], flooring: ['tape-measure', 9, 10, .7], 'structural-steel': ['ratchet', 4, 5, .9], scaffold: ['clank', 4, 7, .7], concrete: ['shovel', 2.6, 2, .7], survey: ['tape-measure', 10, 12, .8], elevators: ['ratchet', 5, 7, .8], 'curtain-wall': ['ratchet', 5, 7, .8] };
