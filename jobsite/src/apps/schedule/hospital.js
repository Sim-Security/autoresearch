// The Riverbend schedule: 192 activities, planned from award to substantial completion and statused to the data date.
// Pure data plus small helpers. Dates, money and names follow docs/PROJECT_BIBLE.md. Tests in tests/cpm.test.mjs pin the story dates.
import { TRADES } from '../../config.js';
import { schedule, makeBaseline, calendarOf, dayNum } from './cpm.js';

/** Headline facts, so other apps can quote the schedule without running it. The test suite checks them against the network. */
export const PROJECT = {
  id: 'riverbend', name: 'Riverbend General Hospital, Patient Care Tower', award: '2025-02-03', mobilise: '2025-03-03', dataDate: '2026-10-06', contractFinish: '2027-12-17', forecastFinish: '2028-01-06', projectFloat: -11, firstPatient: '2028-03-14',
  baseline: { toppedOut: '2026-11-27', enclosed: '2027-02-26', permanentPower: '2027-03-15', commissioning: '2027-04-05' }, forecast: { toppedOut: '2026-12-14', enclosed: '2027-03-15', permanentPower: '2027-03-31', commissioning: '2027-04-20' },
  pour14: '2026-10-08', magnetDelivery: '2027-01-18', damagesPerDay: 25000, gmp: 186000000, contingencyBudget: 5200000, activityBudget: 180800000, averageWorkers: 214,
};
/** Handles for the activities the story keeps returning to. */
export const KEY = { contractAward: 'MS-010', pour14: 'ST-L6-50', prePour14: 'ST-L6-40', toppedOut: 'MS-040', enclosed: 'MS-050', permanentPower: 'MS-060', commissioning: 'MS-070', completion: 'MS-100', magnet: 'L1-92', switchgearBuild: 'PC-120', switchgearShip: 'PC-130', curtainWallL4L5: 'PC-330', tempEnclosure: 'EN-310', overheadL4: 'L4-20', boardL3: 'L3-60', airStart: 'CX-020', systemsTest: 'CX-080' };

// Site holidays, used by every calendar except calendar days.
const day = (date, name) => ({ date, name });
export const HOLIDAYS = [
  day('2025-02-17', 'February long weekend'), day('2025-04-18', 'Good Friday'), day('2025-05-19', 'May long weekend'), day('2025-07-01', 'July holiday'), day('2025-08-04', 'August long weekend'), day('2025-09-01', 'Labour Day'), day('2025-10-13', 'October long weekend'), day('2025-12-25', 'Christmas Day'), day('2025-12-26', 'Boxing Day'),
  day('2026-01-01', "New Year's Day"), day('2026-02-16', 'February long weekend'), day('2026-04-03', 'Good Friday'), day('2026-05-18', 'May long weekend'), day('2026-07-01', 'July holiday'), day('2026-08-03', 'August long weekend'), day('2026-09-07', 'Labour Day'), day('2026-10-12', 'October long weekend'), day('2026-12-25', 'Christmas Day'), day('2026-12-28', 'Boxing Day, observed'),
  day('2027-01-01', "New Year's Day"), day('2027-02-15', 'February long weekend'), day('2027-03-26', 'Good Friday'), day('2027-05-24', 'May long weekend'), day('2027-07-01', 'July holiday'), day('2027-08-02', 'August long weekend'), day('2027-09-06', 'Labour Day'), day('2027-10-11', 'October long weekend'), day('2027-12-27', 'Christmas Day, observed'), day('2027-12-28', 'Boxing Day, observed'), day('2028-01-03', "New Year's Day, observed"),
];
/** Calendar ids: 5d site week, 6d with the Saturday permit, 7d calendar days (cure, manufacture, shipping), wx exterior work with planned lost weather days. */
export const CALENDARS = {
  '5d': { name: 'Site, 5-day week', days: [1, 2, 3, 4, 5], holidays: HOLIDAYS }, '6d': { name: 'Site, 6-day week by permit', days: [1, 2, 3, 4, 5, 6], holidays: HOLIDAYS }, '7d': { name: 'Calendar days', days: [0, 1, 2, 3, 4, 5, 6] },
  wx: { name: 'Exterior, 5-day with weather days', days: [1, 2, 3, 4, 5], holidays: HOLIDAYS, weather: { 1: 5, 2: 4, 3: 3, 4: 2, 11: 2, 12: 4 } },
};
export const WBS = [
  ['RB', 'Riverbend Patient Care Tower'], ['RB.MS', 'Milestones'], ['RB.PC', 'Preconstruction and procurement'], ['RB.SF', 'Site and foundations'], ['RB.ST', 'Structure'], ['RB.ST.L1', 'Level 1 slab and columns'], ['RB.ST.L2', 'Level 2 slab and columns'], ['RB.ST.L3', 'Level 3 slab and columns'], ['RB.ST.L4', 'Level 4 slab and columns'], ['RB.ST.L5', 'Level 5 slab and columns'], ['RB.ST.L6', 'Level 6 slab and columns'], ['RB.ST.RF', 'Roof slab'],
  ['RB.EN', 'Envelope'], ['RB.B1', 'Level B1 plant'], ['RB.IN', 'Interiors'], ['RB.IN.L1', 'Level 1 emergency and imaging'], ['RB.IN.L2', 'Level 2 operating rooms'], ['RB.IN.L3', 'Level 3 inpatient'], ['RB.IN.L4', 'Level 4 inpatient'], ['RB.IN.L5', 'Level 5 inpatient'], ['RB.IN.L6', 'Level 6 inpatient'], ['RB.SW', 'Steel diagnostic wing'], ['RB.EL', 'Elevators'], ['RB.CX', 'Commissioning and closeout'],
].map(([id, name]) => ({ id, name, parent: id.includes('.') ? id.slice(0, id.lastIndexOf('.')) : null }));

/** codes.level. 'l1'..'l6' match LEVELS in config.js. For a slab the level is the slab itself; its columns stand on it; reshores stand under it.
 *  codes.levels lists every level an activity touches when there is more than one. 'all' means building-wide work with no single place. */
export const LEVEL_CODES = { site: 'Site', pit: 'Parkade pit', b1: 'Level B1', l1: 'Level 1', l2: 'Level 2', l3: 'Level 3', l4: 'Level 4', l5: 'Level 5', l6: 'Level 6', roof: 'Roof', wing: 'Steel wing', all: 'Whole building' };
/** codes.phase doubles as the element group for the 4D viewer. draw: the group has something to show in the model. color: suggested fill while work is under way. */
export const ELEMENT_GROUPS = {
  milestone: { name: 'Milestone', draw: false }, procure: { name: 'Procurement', draw: false }, inspection: { name: 'Inspection', draw: false }, commissioning: { name: 'Commissioning', draw: false }, closeout: { name: 'Closeout', draw: false }, startup: { name: 'Start-up and balancing', draw: false },
  sitework: { name: 'Site work', draw: true, color: '#8a7a5c' }, excavation: { name: 'Excavation and shoring', draw: true, color: '#9c7a4d' }, foundation: { name: 'Foundations', draw: true, color: '#8f9499' }, crane: { name: 'Tower crane', draw: true, color: '#e0a100' }, hoist: { name: 'Hoist and hoist bay', draw: true, color: '#c98a00' },
  'structure-slab': { name: 'Slab', draw: true, color: '#aab0b4' }, 'structure-vertical': { name: 'Columns and core', draw: true, color: '#7f868b' }, reshore: { name: 'Shores and reshores', draw: true, color: '#d6502a' }, steel: { name: 'Structural steel', draw: true, color: '#8c3b2e' },
  envelope: { name: 'Curtain wall and air barrier', draw: true, color: '#3f86b8' }, 'temp-enclosure': { name: 'Temporary enclosure', draw: true, color: '#d9d4c3' }, roofing: { name: 'Roofing', draw: true, color: '#4d5358' }, 'link-bridge': { name: 'Link bridge', draw: true, color: '#4a7f96' },
  fireproofing: { name: 'Strip-out and fireproofing', draw: true, color: '#b9b2a2' }, layout: { name: 'Layout and top track', draw: true, color: '#1d57cf' }, 'overhead-rough': { name: 'Overhead rough-in', draw: true, color: '#2f7d5b' }, framing: { name: 'Wall framing', draw: true, color: '#9aa7b1' }, 'inwall-rough': { name: 'In-wall rough-in', draw: true, color: '#b0752b' }, board: { name: 'Board, tape and prime', draw: true, color: '#e6e2d8' },
  ceilings: { name: 'Operating room ceilings and booms', draw: true, color: '#7ab0c9' }, finishes: { name: 'Finishes', draw: true, color: '#c9a37a' }, equipment: { name: 'Devices and equipment', draw: true, color: '#6a3fb5' }, plant: { name: 'Mechanical and electrical plant', draw: true, color: '#2d6f8f' }, 'roof-plant': { name: 'Roof air handlers', draw: true, color: '#2d6f8f' }, elevator: { name: 'Elevators', draw: true, color: '#5b5f8a' },
};
/** Who holds the work: codes.resp by trade. */
export const COMPANIES = { formwork: 'Stonepath Concrete', concrete: 'Stonepath Concrete', rebar: 'Ironleaf Reinforcing', 'structural-steel': 'Redhawk Steel Erectors', 'curtain-wall': 'Clearline Glazing', earthworks: 'Deepcut Civil', 'piling-shoring': 'Deepcut Civil', 'site-utilities': 'Deepcut Civil', 'steel-studs': 'Plumbline Interiors', drywall: 'Plumbline Interiors', fireproofing: 'Embergard', firestopping: 'Embergard', hvac: 'Northfork Mechanical', plumbing: 'Northfork Mechanical', pipefitting: 'Northfork Mechanical', 'medical-gas': 'Northfork Mechanical', insulation: 'Northfork Mechanical', electrical: 'Voltline Electric', 'low-voltage': 'Signalworks', controls: 'Setpoint Controls', sprinkler: 'Rainguard Fire Protection', elevators: 'Summit Vertical', painting: 'Fresh Coat', flooring: 'Levelbest Floors', ceilings: 'Trueline Finishes', millwork: 'Trueline Finishes', doors: 'Trueline Finishes', 'crane-rigging': 'Highline Crane', hoist: 'Upright Access', scaffold: 'Upright Access', roofing: 'Drystone Envelope', waterproofing: 'Drystone Envelope', 'medical-equipment': 'Meridian Imaging Install', commissioning: 'Clearpath Commissioning', consultant: 'Halden + Osei Architects', labour: 'Kestrel Vale Constructors', gc: 'Kestrel Vale Constructors', survey: 'Kestrel Vale Constructors', masonry: 'Kestrel Vale Constructors' };
// Crew planning figures for this fictional job: [most people the company can send, planning rate per worker per day].
const CREWS = { labour: [22, 520], gc: [30, 690], survey: [4, 720], 'crane-rigging': [12, 860], hoist: [8, 700], scaffold: [8, 690], 'site-utilities': [12, 700], earthworks: [14, 720], 'piling-shoring': [14, 760], formwork: [24, 740], rebar: [14, 750], concrete: [28, 700], masonry: [6, 720], 'structural-steel': [10, 820], roofing: [14, 690], waterproofing: [8, 680], 'curtain-wall': [20, 760], 'steel-studs': [22, 710], drywall: [20, 700], fireproofing: [10, 680], insulation: [10, 700], ceilings: [12, 690], flooring: [12, 680], millwork: [9, 710], painting: [9, 640], doors: [5, 690], hvac: [20, 790], pipefitting: [18, 810], plumbing: [16, 800], 'medical-gas': [9, 830], sprinkler: [9, 780], electrical: [34, 810], 'low-voltage': [9, 760], controls: [8, 820], elevators: [10, 890], 'medical-equipment': [9, 850], commissioning: [8, 880], consultant: [6, 950] };
export const RESOURCES = Object.entries(CREWS).map(([id, [limit, rate]]) => ({ id, name: TRADES[id], company: COMPANIES[id], limit, rate, unit: 'workers' }));

// One line per activity: id | name | working days (or milestone type), calendar if not 5d | lead trade | level(s) | phase | crew | budget in $1000 | predecessors
const TABLE = `
# RB.MS
MS-010 | Contract award | start-ms | gc | all | milestone | | |
MS-020 | Mobilise to site | start-ms | gc | site | milestone | | | PC-010
MS-040 | Structure topped out | finish-ms | gc | roof | milestone | | | ST-RF-40
MS-050 | Building enclosed (weathertight) | finish-ms | gc | all | milestone | | | EN-450
MS-060 | Permanent power on | finish-ms | electrical | b1 | milestone | | | B1-170
MS-070 | Commissioning starts | start-ms | commissioning | all | milestone | | | CX-020
MS-080 | MRI magnet in place | finish-ms | medical-equipment | l1 | milestone | | | L1-92
MS-090 | All elevators accepted | finish-ms | elevators | all | milestone | | | EL-050
MS-100 | Substantial completion | finish-ms | gc | all | milestone | | | CX-120, CX-090, SF-170, CX-070
# RB.PC
PC-010 | Foundation permit; award shoring, concrete, rebar and crane | 19 | gc | all | procure | 4 | 60 | MS-010
PC-030 | Award main trades: mechanical, electrical, envelope, elevators | 60 | gc | all | procure | 5 | 190 | MS-010
PC-040 | Full building permit | 75 | consultant | all | procure | 3 | 420 | MS-010
PC-050 | Model coordination and sign-off, B1 to L2 | 85 | gc | all | procure | 6 | 510 | PC-030
PC-060 | Model coordination and sign-off, L3 to L6 | 110 | gc | all | procure | 6 | 620 | PC-050
PC-110 | Switchgear submittal, fault study and utility approval | 124 | electrical | b1 | procure | 2 | 95 | PC-030
PC-120 | Build main switchgear (52-week lead) | 364 7d | electrical | b1 | procure | | 2450 | PC-110
PC-130 | Factory test and ship switchgear | 14 7d | electrical | b1 | procure | | 180 | PC-120
PC-210 | AHU-1 and AHU-2 for B1: submittal, build and ship | 270 7d | hvac | b1 | procure | | 1380 | PC-030
PC-230 | Roof AHU-3 and AHU-4: release, build and ship | 270 7d | hvac | roof | procure | | 1620 | PC-060
PC-310 | Curtain wall shop drawings, engineering and mock-up test | 120 | curtain-wall | all | procure | 4 | 640 | PC-030
PC-320 | Fabricate curtain wall units, L1 to L3 | 165 7d | curtain-wall | l1+l2+l3 | procure | | 3500 | PC-310
PC-330 | Fabricate curtain wall units, L4 and L5 | 172 7d | curtain-wall | l4+l5 | procure | | 2480 | PC-320
PC-340 | Fabricate curtain wall units, L6 and closing pieces | 80 7d | curtain-wall | l6 | procure | | 1390 | PC-330
PC-420 | Elevator equipment: submittals, build and ship | 540 7d | elevators | all | procure | | 2540 | PC-030
PC-520 | MRI: site drawings, shielding design, build and ship | 628 7d | medical-equipment | l1 | procure | | 370 | PC-030
PC-620 | Generators: submittal, noise review, build and ship | 485 7d | electrical | b1 | procure | | 2210 | PC-030
PC-710 | Chillers, boilers and pumps: submittal, build and ship | 245 7d | pipefitting | b1 | procure | | 2720 | PC-030
PC-810 | Steel wing shop drawings, mill order and fabrication | 128 | structural-steel | wing | procure | 6 | 1840 | PC-060
PC-920 | Operating room booms, lights and headwalls: submittal, build, ship | 330 7d | medical-equipment | l2 | procure | | 5100 | PC-050
# RB.SF
SF-010 | Fence, trailers, temporary power and infection control barriers | 10 | labour | site | sitework | labour 10, electrical 4 | 620 | MS-020
SF-030 | Relocate live hospital services out of the footprint | 25 | site-utilities | site | sitework | site-utilities 10, electrical 4 | 890 | SF-010
SF-040 | Shoring walls, tower basement | 32 | piling-shoring | b1 | excavation | 12 | 2019 | SF-030
SF-050 | Excavate to basement level | 38 | earthworks | b1 | excavation | 10 | 1320 | SF-040 SS+12, SF-040 FF+5
SF-060 | Bearing surface inspection | 2 | consultant | b1 | inspection | 2 | 8 | SF-050
SF-070 | Tower crane base, erect and certify | 14 | crane-rigging | site | crane | crane-rigging 8, concrete 6 | 460 | SF-060
SF-080 | Footings, core mat and grade beams | 26 | concrete | b1 | foundation | formwork 14, rebar 12, concrete 10 | 2350 | SF-060
SF-090 | Underslab plumbing, electrical and waterproofing | 20 | plumbing | b1 | foundation | plumbing 8, electrical 6, waterproofing 5 | 690 | SF-080
SF-100 | Underslab inspection | 1 | consultant | b1 | inspection | 2 | 5 | SF-090
SF-110 | Basement slab on grade | 9 | concrete | b1 | foundation | concrete 14, rebar 8 | 620 | SF-100
SF-120 | Basement walls, columns and core | 28 | formwork | b1 | structure-vertical | formwork 20, rebar 12, concrete 8 | 2280 | SF-110, SF-070, PC-040
SF-130 | Waterproof and drain basement walls | 15 | waterproofing | b1 | foundation | 7 | 390 | SF-120
SF-140 | Backfill against basement walls | 8 | earthworks | site | sitework | 7 | 210 | SF-130, ST-L1-20
SF-150 | Site water, sewer, storm and electrical duct bank | 50 | site-utilities | site | sitework | site-utilities 10, electrical 4 | 1650 | SF-140
SF-160 | Parkade pit shoring and first-stage excavation | 130 wx | earthworks | pit | excavation | earthworks 6, piling-shoring 4 | 2900 | SF-150
SF-170 | Roads, ambulance apron, paving and planting | 44 wx | earthworks | site | sitework | earthworks 10, labour 8 | 1780 | EN-510, ST-RF-70, SF-160
# RB.ST.L1
ST-L1-10 | Form, shore and reinforce Level 1 slab | 20 | formwork | l1 | structure-slab | formwork 18, rebar 12 | 1480 | SF-120
ST-L1-20 | Inspect and place Level 1 slab, pours 1 to 4 | 4 | concrete | l1 | structure-slab | concrete 14 | 560 | ST-L1-10
ST-L1-30 | Columns, core and stairs, L1 to L2 | 14 | formwork | l1 | structure-vertical | formwork 16, rebar 8, concrete 6 | 900 | ST-L1-20
# RB.ST.L2
ST-L2-10 | Form, shore and reinforce Level 2 slab | 20 | formwork | l2 | structure-slab | formwork 18, rebar 12 | 1510 | ST-L1-30
ST-L2-20 | Inspect and place Level 2 slab, pours 5 and 6 | 4 | concrete | l2 | structure-slab | concrete 14 | 545 | ST-L2-10
ST-L2-30 | Columns, core and stairs, L2 to L3 | 14 | formwork | l2 | structure-vertical | formwork 16, rebar 8, concrete 6 | 890 | ST-L2-20
# RB.ST.L3
ST-L3-10 | Form, shore and reinforce Level 3 slab | 20 | formwork | l3 | structure-slab | formwork 18, rebar 12 | 1490 | ST-L2-30
ST-L3-20 | Inspect and place Level 3 slab, pours 7 and 8 | 4 | concrete | l3 | structure-slab | concrete 14 | 540 | ST-L3-10
ST-L3-30 | Columns, core and stairs, L3 to L4 | 14 | formwork | l3 | structure-vertical | formwork 16, rebar 8, concrete 6 | 880 | ST-L3-20
# RB.ST.L4
ST-L4-10 | Form, shore and reinforce Level 4 slab | 20 | formwork | l4 | structure-slab | formwork 18, rebar 12 | 1480 | ST-L3-30
ST-L4-20 | Inspect and place Level 4 slab, pours 9 and 10 | 4 | concrete | l4 | structure-slab | concrete 14 | 540 | ST-L4-10
ST-L4-30 | Columns, core and stairs, L4 to L5 | 14 | formwork | l4 | structure-vertical | formwork 16, rebar 8, concrete 6 | 880 | ST-L4-20
# RB.ST.L5
ST-L5-10 | Form, shore and reinforce Level 5 slab | 20 | formwork | l5 | structure-slab | formwork 18, rebar 12 | 1480 | ST-L4-30
ST-L5-20 | Inspect and place Level 5 slab, pours 11 and 12 | 4 | concrete | l5 | structure-slab | concrete 14 | 540 | ST-L5-10
ST-L5-30 | Columns, core and stairs, L5 to L6 | 14 | formwork | l5 | structure-vertical | formwork 16, rebar 8, concrete 6 | 880 | ST-L5-20
ST-L5-40 | Cure, strip and reshore under Level 5 slab | 21 7d | formwork | l5 | reshore | formwork 8 | 190 | ST-L5-20
# RB.ST.L6
ST-L6-10 | Form and shore Level 6 deck | 13 | formwork | l6 | structure-slab | formwork 18 | 760 | ST-L5-30
ST-L6-20 | Rebar, sleeves and pour 13, west side | 9 | rebar | l6 | structure-slab | rebar 12, concrete 6, electrical 3 | 690 | ST-L6-10
ST-L6-30 | Rebar, embeds and sleeves, east side | 8 | rebar | l6 | structure-slab | rebar 12, formwork 6, electrical 3 | 380 | ST-L6-20
ST-L6-40 | Pre-pour inspection and sign-offs, pour 14 | 1 | consultant | l6 | inspection | consultant 2, gc 2 | 6 | ST-L6-30
ST-L6-50 | Place and finish pour 14, 210 m3 | 1 | concrete | l6 | structure-slab | concrete 18, formwork 4 | 165 | ST-L6-40
ST-L6-60 | Columns, core and stairs, L6 to roof | 15 | formwork | l6 | structure-vertical | formwork 16, rebar 8, concrete 6 | 900 | ST-L6-50
ST-L6-65 | Early-strength strip and reshore under Level 6, west side | 10 7d | formwork | l6 | reshore | formwork 8 | 95 | ST-L6-20
ST-L6-70 | Cure, strip and reshore under Level 6, east side | 18 7d | formwork | l6 | reshore | formwork 8 | 110 | ST-L6-50
# RB.ST.RF
ST-RF-10 | Form and shore roof deck | 15 | formwork | roof | structure-slab | formwork 18 | 790 | ST-L6-60
ST-RF-20 | Rebar, embeds and sleeves, roof | 13 | rebar | roof | structure-slab | rebar 12, electrical 3, plumbing 2 | 720 | ST-RF-10
ST-RF-30 | Pre-pour inspection and sign-offs, roof | 1 | consultant | roof | inspection | consultant 2, gc 2 | 6 | ST-RF-20
ST-RF-40 | Place roof slab, pours 15 and 16 | 2 | concrete | roof | structure-slab | concrete 18, formwork 4 | 480 | ST-RF-30
ST-RF-50 | Cylinder breaks and release of roof deck | 4 | consultant | roof | inspection | 2 | 8 | MS-040
ST-RF-60 | Cure, strip and reshore under roof slab | 21 7d | formwork | roof | reshore | formwork 8 | 190 | ST-RF-40
ST-RF-70 | Dismantle tower crane | 6 wx | crane-rigging | site | crane | 9 | 240 | EN-230, CX-015
# RB.EN
EN-110 | Exterior studs, sheathing and air barrier, L1 to L3 | 45 wx | steel-studs | l1+l2+l3 | envelope | steel-studs 8, waterproofing 5 | 1180 | ST-L4-20
EN-120 | Exterior studs, sheathing and air barrier, L4 and L5 | 30 wx | steel-studs | l4+l5 | envelope | steel-studs 8, waterproofing 5 | 760 | EN-110, ST-L5-40
EN-130 | Exterior studs, sheathing and air barrier, L6 | 12 wx | steel-studs | l6 | envelope | steel-studs 8, waterproofing 5 | 380 | EN-120, ST-RF-60
EN-210 | Install curtain wall, L1 to L3 | 42 wx | curtain-wall | l1+l2+l3 | envelope | 12 | 1720 | PC-320, EN-110
EN-220 | Install curtain wall, L4 and L5 | 30 wx | curtain-wall | l4+l5 | envelope | 12 | 1160 | PC-330, EN-210, EN-120
EN-230 | Install curtain wall, L6 and parapet closure | 14 wx | curtain-wall | l6 | envelope | 12 | 610 | PC-340, EN-220, EN-130
EN-240 | Field water test of curtain wall | 3 | consultant | all | inspection | consultant 2, curtain-wall 4 | 35 | EN-230
EN-310 | Temporary enclosure, Level 4 perimeter | 6 | labour | l4 | temp-enclosure | labour 8, scaffold 4 | 120 | EN-210
EN-410 | Roof parapets, curbs and drains | 10 | roofing | roof | roofing | roofing 8, plumbing 3 | 310 | ST-RF-50
EN-420 | Roof vapour barrier, insulation and membrane | 27 | roofing | roof | roofing | 12 | 980 | EN-410
EN-430 | Roof flashings and penetrations | 13 | roofing | roof | roofing | 8 | 260 | EN-420
EN-440 | Roof flood test and repairs | 4 | roofing | roof | inspection | roofing 4, consultant 1 | 25 | EN-430
EN-450 | Enclosure inspection and sign-off | 3 | consultant | all | inspection | 3 | 15 | EN-440, EN-240, EN-610, L1-93
EN-510 | Remove hoist and close the hoist bay | 18 wx | hoist | all | hoist | hoist 6, curtain-wall 8 | 420 | EL-030
EN-610 | Link bridge steel, deck, glazing and roof | 95 wx | structural-steel | l2 | link-bridge | structural-steel 4, curtain-wall 5 | 1420 | ST-L3-20
EN-620 | Break through to the hospital under infection control | 15 | labour | l2 | finishes | labour 5, drywall 4, doors 2 | 210 | EN-610, L2-70
# RB.B1
B1-010 | Strip, clean and pour equipment pads | 20 | concrete | b1 | plant | concrete 6, labour 6 | 230 | ST-L2-20
B1-020 | Set chillers, boilers and pumps | 14 | pipefitting | b1 | plant | pipefitting 8, crane-rigging 4 | 520 | PC-710, B1-010
B1-030 | Heating, cooling and domestic water mains | 60 | pipefitting | b1 | plant | pipefitting 12, plumbing 6 | 2700 | B1-020
B1-040 | Set AHU-1 and AHU-2 and main duct | 32 | hvac | b1 | plant | 10 | 1290 | PC-210, B1-010
B1-050 | Fire pump, standpipes and sprinkler mains | 45 | sprinkler | b1 | plant | 7 | 1120 | B1-010
B1-060 | Main electrical room, conduit and bus riser | 95 | electrical | b1 | plant | 12 | 2900 | B1-010
B1-070 | Medical gas and vacuum plant | 35 | medical-gas | b1 | plant | 5 | 980 | B1-030
B1-080 | Insulate piping and duct | 30 | insulation | b1 | plant | 7 | 610 | B1-030, B1-040
B1-090 | Flush, clean and pre-start checks on temporary power | 40 | pipefitting | b1 | startup | pipefitting 6, commissioning 3 | 540 | B1-080
B1-100 | Building automation head end and plant controllers | 55 | controls | b1 | plant | 6 | 1240 | B1-060, B1-040
B1-110 | Set and connect generators | 30 | electrical | b1 | plant | electrical 7, pipefitting 3 | 760 | PC-620, B1-060
B1-120 | Set switchgear and bolt up sections | 9 | electrical | b1 | plant | 8 | 190 | PC-130, B1-060
B1-130 | Pull and terminate feeders and bus riser | 34 | electrical | b1 | plant | 12 | 640 | B1-120
B1-140 | Third-party switchgear test and relay settings | 10 | commissioning | b1 | inspection | commissioning 3, electrical 3 | 95 | B1-130
B1-150 | Dry out and insulation-test the bus riser | 5 | electrical | b1 | startup | 6 | 45 | MS-050, B1-140
B1-160 | Electrical authority inspection | 2 | consultant | b1 | inspection | consultant 1, electrical 2 | 6 | B1-150, SF-150
B1-170 | Utility connects power, energise and check phases | 4 | electrical | b1 | startup | 8 | 85 | B1-160
# RB.IN.L1
L1-10 | Strip, layout and overhead rough-in, L1 | 46 | hvac | l1 | overhead-rough | hvac 9, pipefitting 6, plumbing 5, electrical 7, sprinkler 3 | 2700 | ST-L2-20, PC-050
L1-20 | Frame walls and in-wall rough-in, L1 | 42 | steel-studs | l1 | framing | steel-studs 10, plumbing 5, electrical 7, medical-gas 3 | 2150 | L1-10
L1-40 | In-wall inspection, board, tape and prime, L1 | 32 | drywall | l1 | board | 14 | 1100 | L1-20
L1-50 | Ceilings, flooring, millwork and doors, L1 | 52 | ceilings | l1 | finishes | ceilings 5, flooring 4, millwork 4, painting 4, doors 2 | 2450 | L1-40, EN-210 SS+10
L1-60 | Devices, fixtures and deficiency walk, L1 | 26 | electrical | l1 | equipment | electrical 6, plumbing 3, low-voltage 4 | 1390 | L1-50
L1-90 | MRI room: RF shield, chilled water and floor | 30 | medical-equipment | l1 | equipment | medical-equipment 4, pipefitting 3, electrical 2 | 860 | L1-40
L1-92 | Rig MRI magnet through the east wall opening | 1 | medical-equipment | l1 | equipment | medical-equipment 5, crane-rigging 5 | 95 | PC-520, L1-90
L1-93 | Close the east wall behind the magnet | 8 | masonry | l1 | envelope | masonry 3, curtain-wall 4 | 70 | MS-080
L1-94 | Install and calibrate MRI | 36 | medical-equipment | l1 | equipment | medical-equipment 4, electrical 2 | 570 | L1-93, MS-060
# RB.IN.L2
L2-10 | Strip, layout and overhead rough-in, L2 | 44 | hvac | l2 | overhead-rough | hvac 12, pipefitting 7, plumbing 5, electrical 8, sprinkler 3 | 3250 | ST-L3-20, L1-10
L2-20 | Frame walls and in-wall rough-in, L2 | 40 | steel-studs | l2 | framing | steel-studs 10, plumbing 5, electrical 7, medical-gas 4 | 2280 | L2-10, L1-20
L2-30 | In-wall inspections and pressure tests, L2 | 3 | consultant | l2 | inspection | consultant 2, medical-gas 2 | 20 | L2-20
L2-40 | Board, tape and prime, L2 | 26 | drywall | l2 | board | 14 | 1120 | L2-30, L1-40
L2-50 | Operating room ceilings, booms and lights | 42 | medical-equipment | l2 | ceilings | medical-equipment 6, ceilings 5, electrical 5, hvac 4 | 2350 | L2-40, PC-920
L2-55 | Medical gas outlets, zone valves and tests, L2 | 24 | medical-gas | l2 | equipment | 5 | 520 | L2-40
L2-60 | Flooring, wall protection, doors and devices, L2 | 44 | flooring | l2 | finishes | flooring 6, millwork 4, doors 3, electrical 5, low-voltage 4 | 2260 | L2-50, L2-55
L2-70 | Balance, pressure checks and deficiency walk, L2 | 15 | hvac | l2 | startup | hvac 4, controls 2, gc 2 | 280 | L2-60, MS-070
# RB.IN.L3
L3-10 | Strip, layout and top track, L3 | 14 | steel-studs | l3 | layout | steel-studs 8, survey 2 | 310 | ST-L4-20, PC-060
L3-20 | Overhead rough-in, L3 | 40 | hvac | l3 | overhead-rough | hvac 10, pipefitting 7, plumbing 5, electrical 7, sprinkler 4 | 2520 | L3-10, L2-10
L3-30 | Frame walls, L3 | 30 | steel-studs | l3 | framing | 11 | 720 | L3-20, L2-20
L3-40 | In-wall rough-in, L3 | 24 | electrical | l3 | inwall-rough | electrical 8, plumbing 6, medical-gas 4 | 1120 | L3-30 SS+8, L3-30 FF+4
L3-50 | In-wall inspections and pressure tests, L3 | 3 | consultant | l3 | inspection | consultant 2, medical-gas 2 | 18 | L3-40
L3-60 | Board, tape and prime, L3 | 36 | drywall | l3 | board | 14 | 1090 | L3-50, L2-40, EN-310
L3-80 | Ceilings, flooring, millwork and doors, L3 | 40 | ceilings | l3 | finishes | ceilings 6, flooring 5, millwork 4, painting 5, doors 2 | 1980 | L3-60, L1-50
L3-90 | Headwalls, devices and fixtures, L3 | 18 | electrical | l3 | equipment | electrical 6, plumbing 4, low-voltage 4, medical-gas 2 | 980 | L3-80, PC-920
L3-95 | Balance and deficiency walk, L3 | 10 | hvac | l3 | startup | hvac 4, gc 2 | 150 | L3-90, L2-70
# RB.IN.L4
L4-10 | Strip, layout and top track, L4 | 14 | steel-studs | l4 | layout | steel-studs 8, survey 2 | 310 | ST-L5-40, L3-10
L4-20 | Overhead rough-in, L4 | 40 | hvac | l4 | overhead-rough | hvac 10, pipefitting 7, plumbing 5, electrical 7, sprinkler 4 | 2540 | L4-10, L3-20
L4-30 | Frame walls, L4 | 26 | steel-studs | l4 | framing | 12 | 720 | L4-20, L3-30
L4-40 | In-wall rough-in, L4 | 24 | electrical | l4 | inwall-rough | electrical 8, plumbing 6, medical-gas 4 | 1120 | L4-30 SS+8, L4-30 FF+4, L3-40
L4-50 | In-wall inspections and pressure tests, L4 | 3 | consultant | l4 | inspection | consultant 2, medical-gas 2 | 18 | L4-40
L4-60 | Board, tape and prime, L4 | 34 | drywall | l4 | board | 14 | 1090 | L4-50, L3-60, EN-220
L4-80 | Ceilings, flooring, millwork and doors, L4 | 30 | ceilings | l4 | finishes | ceilings 7, flooring 6, millwork 5, painting 6, doors 3 | 1980 | L4-60, L3-80, MS-070
L4-90 | Headwalls, devices and fixtures, L4 | 18 | electrical | l4 | equipment | electrical 6, plumbing 4, low-voltage 4, medical-gas 2 | 980 | L4-80, L3-90
L4-95 | Balance and deficiency walk, L4 | 10 | hvac | l4 | startup | hvac 4, gc 2 | 150 | L4-90, L3-95
# RB.IN.L5
L5-10 | Strip-out and spray fireproofing, L5 west | 12 | fireproofing | l5 | fireproofing | fireproofing 6, labour 8 | 190 | ST-L6-65, L4-10
L5-15 | Strip-out, fireproofing, layout and top track, L5 east | 13 | fireproofing | l5 | fireproofing | fireproofing 6, steel-studs 6, labour 4, survey 2 | 220 | L5-10, ST-L6-70
L5-20 | Overhead rough-in, L5 | 38 | hvac | l5 | overhead-rough | hvac 10, pipefitting 7, plumbing 5, electrical 7, sprinkler 4 | 2520 | L5-15, L4-20
L5-30 | Frame walls, L5 | 26 | steel-studs | l5 | framing | 12 | 720 | L5-20, L4-30
L5-40 | In-wall rough-in, L5 | 24 | electrical | l5 | inwall-rough | electrical 8, plumbing 6, medical-gas 4 | 1120 | L5-30 SS+8, L5-30 FF+4, L4-40
L5-50 | In-wall inspections and pressure tests, L5 | 3 | consultant | l5 | inspection | consultant 2, medical-gas 2 | 18 | L5-40
L5-60 | Board, tape and prime, L5 | 32 | drywall | l5 | board | 14 | 1090 | L5-50, L4-60, MS-050
L5-80 | Ceilings, flooring, millwork and doors, L5 | 30 | ceilings | l5 | finishes | ceilings 7, flooring 6, millwork 5, painting 6, doors 3 | 1980 | L5-60, L4-80
L5-90 | Headwalls, devices and fixtures, L5 | 18 | electrical | l5 | equipment | electrical 6, plumbing 4, low-voltage 4, medical-gas 2 | 980 | L5-80, L4-90
L5-95 | Balance and deficiency walk, L5 | 10 | hvac | l5 | startup | hvac 4, gc 2 | 150 | L5-90, L4-95
# RB.IN.L6
L6-10 | Remove reshores, layout and top track, L6 | 14 | steel-studs | l6 | layout | steel-studs 8, labour 6, survey 2 | 330 | ST-RF-60, L5-15
L6-20 | Overhead rough-in, L6 | 38 | hvac | l6 | overhead-rough | hvac 10, pipefitting 7, plumbing 5, electrical 7, sprinkler 4 | 2520 | L6-10, L5-20
L6-30 | Frame walls, L6 | 26 | steel-studs | l6 | framing | 12 | 720 | L6-20, L5-30
L6-40 | In-wall rough-in, L6 | 24 | electrical | l6 | inwall-rough | electrical 8, plumbing 6, medical-gas 4 | 1120 | L6-30 SS+8, L6-30 FF+4, L5-40
L6-50 | In-wall inspections and pressure tests, L6 | 3 | consultant | l6 | inspection | consultant 2, medical-gas 2 | 18 | L6-40
L6-60 | Board, tape and prime, L6 | 28 | drywall | l6 | board | 16 | 1090 | L6-50, L5-60
L6-80 | Ceilings, flooring, millwork and doors, L6 | 30 | ceilings | l6 | finishes | ceilings 7, flooring 6, millwork 5, painting 6, doors 3 | 1980 | L6-60, L5-80
L6-90 | Headwalls, devices and fixtures, L6 | 18 | electrical | l6 | equipment | electrical 6, plumbing 4, low-voltage 4, medical-gas 2 | 980 | L6-80, L5-90
L6-95 | Balance and deficiency walk, L6 | 10 | hvac | l6 | startup | hvac 4, gc 2 | 150 | L6-90, L5-95
# RB.SW
SW-010 | Wing foundations and anchor rod survey | 35 wx | concrete | wing | foundation | formwork 6, rebar 4, concrete 5 | 720 | SF-150
SW-020 | Erect steel, first tier | 14 wx | structural-steel | wing | steel | structural-steel 8, crane-rigging 3 | 390 | SW-010, PC-810
SW-030 | Erect steel, second tier and roof | 16 wx | structural-steel | wing | steel | structural-steel 8, crane-rigging 3 | 410 | SW-020
SW-040 | Plumb, final bolting and weld inspection | 8 | structural-steel | wing | inspection | structural-steel 6, consultant 1 | 110 | SW-030
SW-050 | Metal deck, wing slabs and spray fireproofing | 28 wx | concrete | wing | steel | concrete 10, structural-steel 4, fireproofing 4 | 480 | SW-040
SW-070 | Wing roof, walls and glazing | 40 wx | curtain-wall | wing | envelope | curtain-wall 8, roofing 5 | 1380 | SW-050
SW-080 | Wing overhead rough-in | 36 | hvac | wing | overhead-rough | hvac 6, electrical 5, plumbing 4, sprinkler 2 | 1550 | SW-070
SW-085 | Wing partitions, in-wall rough-in and board | 34 | steel-studs | wing | board | steel-studs 6, drywall 6, electrical 3 | 900 | SW-080
SW-090 | Wing finishes, imaging rooms and balancing | 44 | ceilings | wing | finishes | ceilings 4, flooring 4, medical-equipment 4, electrical 4 | 1870 | SW-085, MS-070
# RB.EL
EL-010 | Hoistway handover, pits and divider beams | 10 | elevators | all | elevator | elevators 4, labour 4 | 140 | ST-RF-60, PC-420
EL-020 | Rails, doors and cars 1 and 2 (service) | 42 | elevators | all | elevator | 6 | 760 | EL-010
EL-030 | Adjust and inspect service cars on permanent power | 12 | elevators | all | elevator | 4 | 160 | EL-020, MS-060
EL-040 | Rails, doors and cars 3 to 6 | 44 | elevators | all | elevator | 6 | 1080 | EL-020
EL-050 | Finish, adjust, test and inspect cars 3 to 6 | 40 | elevators | all | elevator | 4 | 210 | EL-040, EL-030
# RB.CX
CX-010 | Commissioning plan, checklists and test scripts | 90 | commissioning | all | commissioning | 2 | 190 | PC-060
CX-015 | Set roof AHU-3 and AHU-4 and connect duct | 24 | hvac | roof | roof-plant | hvac 8, electrical 3, crane-rigging 3 | 420 | PC-230, EN-410, L6-10
CX-020 | Start air handlers on permanent power and run in | 13 | hvac | all | startup | hvac 6, commissioning 3, controls 3 | 150 | MS-060, B1-090, B1-100, CX-010, CX-015
CX-030 | Heating and chilled water functional tests | 20 | commissioning | b1 | commissioning | commissioning 3, controls 3, pipefitting 2 | 170 | MS-070, B1-090
CX-040 | Fire alarm and smoke control verification | 14 | electrical | all | commissioning | electrical 4, controls 2, sprinkler 2 | 160 | L6-90, MS-090, B1-050
CX-050 | Air system and room pressure functional tests | 15 | commissioning | all | commissioning | commissioning 4, controls 3, hvac 3 | 210 | L6-95, CX-030, L2-70, SW-090
CX-060 | Medical gas verification by independent verifier | 10 | medical-gas | all | commissioning | medical-gas 3, commissioning 1 | 85 | L6-90, B1-070, L2-55
CX-070 | Nurse call, security and network acceptance | 14 | low-voltage | all | commissioning | low-voltage 5 | 130 | L6-90, L1-60
CX-080 | Emergency power and integrated systems test | 11 | commissioning | all | commissioning | commissioning 5, electrical 5, controls 3 | 190 | CX-050, CX-040, CX-060, B1-110
CX-090 | Operating manuals, record drawings and staff training | 30 | gc | all | closeout | gc 4, commissioning 2 | 260 | L6-95, L1-94, CX-030
CX-100 | Authority inspections and occupancy permit | 9 | consultant | all | inspection | consultant 3, gc 3 | 60 | CX-080, EN-620
CX-110 | Deficiency review and correction | 19 | gc | all | closeout | gc 4, labour 8, painting 4, drywall 3 | 380 | CX-100, L1-60
CX-120 | Terminal clean and air sampling | 8 | labour | all | closeout | 14 | 190 | CX-110
CX-200 | Site management and general conditions | loe | gc | all | closeout | 22 | 16080 | MS-020 SS, MS-100 FF
CX-210 | Temporary heat and dehumidifiers for finishes, L1 to L3 | loe | hvac | l1+l2+l3 | startup | | 420 | L1-50 SS, CX-020 FF
`;
// Progress to the data date from the daily reports: id: [actual start, actual finish] or [actual start, working days left].
const STATUS = {
  'MS-010': ['2025-02-03', '2025-02-03'], 'MS-020': ['2025-03-03', '2025-03-03'], 'PC-010': ['2025-02-03', '2025-02-28'], 'PC-030': ['2025-02-03', '2025-04-29'],
  'PC-040': ['2025-02-03', '2025-05-29'], 'PC-050': ['2025-04-30', '2025-08-27'], 'PC-060': ['2025-08-28', '2026-01-30'], 'PC-110': ['2025-04-30', '2025-10-27'], 'PC-120': ['2025-10-28', 56],
  'PC-210': ['2025-04-30', '2026-01-18'], 'PC-230': ['2026-01-31', 28], 'PC-310': ['2025-04-30', '2025-10-28'], 'PC-320': ['2025-10-29', '2026-04-04'], 'PC-330': ['2026-04-05', 9],
  'PC-420': ['2025-04-30', 16], 'PC-520': ['2025-04-30', 104], 'PC-620': ['2025-04-30', '2026-08-23'], 'PC-710': ['2025-04-30', '2025-12-21'], 'PC-810': ['2026-02-02', '2026-08-10'],
  'PC-920': ['2025-08-28', '2026-07-11'], 'SF-010': ['2025-03-03', '2025-03-14'], 'SF-030': ['2025-03-17', '2025-04-23'], 'SF-040': ['2025-04-24', '2025-06-09'],
  'SF-050': ['2025-05-12', '2025-07-04'], 'SF-060': ['2025-07-07', '2025-07-08'], 'SF-070': ['2025-07-10', '2025-07-31'], 'SF-080': ['2025-07-09', '2025-08-13'],
  'SF-090': ['2025-08-14', '2025-09-11'], 'SF-100': ['2025-09-12', '2025-09-12'], 'SF-110': ['2025-09-15', '2025-09-25'], 'SF-120': ['2025-09-26', '2025-11-04'],
  'SF-130': ['2025-11-05', '2025-11-24'], 'SF-140': ['2025-12-10', '2025-12-22'], 'SF-150': ['2025-12-23', '2026-03-11'], 'SF-160': ['2026-03-12', 4],
  'ST-L1-10': ['2025-11-05', '2025-12-03'], 'ST-L1-20': ['2025-12-04', '2025-12-09'], 'ST-L1-30': ['2025-12-10', '2025-12-31'], 'ST-L2-10': ['2026-01-02', '2026-01-28'],
  'ST-L2-20': ['2026-01-29', '2026-02-03'], 'ST-L2-30': ['2026-02-04', '2026-02-24'], 'ST-L3-10': ['2026-02-25', '2026-03-30'], 'ST-L3-20': ['2026-03-31', '2026-04-06'],
  'ST-L3-30': ['2026-04-07', '2026-04-24'], 'ST-L4-10': ['2026-04-27', '2026-05-28'], 'ST-L4-20': ['2026-05-29', '2026-06-03'], 'ST-L4-30': ['2026-06-04', '2026-06-23'],
  'ST-L5-10': ['2026-06-24', '2026-07-24'], 'ST-L5-20': ['2026-07-27', '2026-07-30'], 'ST-L5-30': ['2026-07-31', '2026-08-20'], 'ST-L5-40': ['2026-07-31', '2026-08-20'],
  'ST-L6-10': ['2026-08-21', '2026-09-11'], 'ST-L6-20': ['2026-09-14', '2026-09-24'], 'ST-L6-30': ['2026-09-25', 1], 'ST-L6-65': ['2026-09-25', '2026-10-04'],
  'EN-110': ['2026-06-04', '2026-07-30'], 'EN-120': ['2026-08-21', '2026-10-02'], 'EN-210': ['2026-07-31', '2026-09-30'], 'EN-310': ['2026-10-01', 3], 'EN-610': ['2026-04-07', '2026-08-18'],
  'B1-010': ['2026-02-04', '2026-03-03'], 'B1-020': ['2026-03-04', '2026-03-23'], 'B1-030': ['2026-03-24', '2026-06-23'], 'B1-040': ['2026-03-04', '2026-04-15'],
  'B1-050': ['2026-03-04', '2026-05-01'], 'B1-060': ['2026-03-04', '2026-07-28'], 'B1-070': ['2026-06-24', '2026-08-11'], 'B1-080': ['2026-06-24', '2026-08-10'], 'B1-090': ['2026-08-11', 6],
  'B1-100': ['2026-07-29', 10], 'B1-110': ['2026-08-24', 2], 'L1-10': ['2026-02-04', '2026-04-13'], 'L1-20': ['2026-04-14', '2026-06-08'], 'L1-40': ['2026-06-09', '2026-07-24'],
  'L1-50': ['2026-08-17', 19], 'L1-90': ['2026-07-27', '2026-09-03'], 'L2-10': ['2026-04-14', '2026-06-15'], 'L2-20': ['2026-06-16', '2026-08-10'], 'L2-30': ['2026-08-11', '2026-08-13'],
  'L2-40': ['2026-08-14', '2026-09-22'], 'L2-50': ['2026-09-23', 33], 'L2-55': ['2026-09-23', 15], 'L3-10': ['2026-06-04', '2026-06-22'], 'L3-20': ['2026-06-23', '2026-08-17'],
  'L3-30': ['2026-08-18', 6], 'L3-40': ['2026-08-28', 11], 'L4-10': ['2026-08-21', '2026-09-09'], 'L4-20': ['2026-09-10', 23], 'L5-10': ['2026-10-05', 11],
  'SW-010': ['2026-03-12', '2026-05-01'], 'SW-020': ['2026-08-11', '2026-08-27'], 'SW-030': ['2026-08-28', '2026-09-18'], 'SW-040': ['2026-09-21', '2026-10-02'], 'SW-050': ['2026-10-05', 27],
  'CX-010': ['2026-02-06', '2026-07-03'], 'CX-200': ['2025-03-03', null], 'CX-210': ['2026-08-17', null], 'L3-60': ['2026-10-01', 33],
};
/** One-line background for the activities people ask about. */
export const NOTES = {
  'PC-120': 'PO-0117. The factory has moved the ship date twice, five weeks in total. It is already 5 calendar days late against the contract date. It is not on the longest path, which is 11 working days late, so 8 working days separate the two.', 'PC-330': 'Three weeks late from the fabricator. Units for Level 4 and Level 5 are now due on site in mid October.', 'EN-310': 'Rain cover for Level 3 while the Level 4 curtain wall is missing. Board on Level 3 should wait for it.',
  'ST-L6-50': 'Pour 14: 210 m3, 05:00 start on Thursday 8 October. Needs the pre-pour sign-offs, the pump and a weather window.', 'ST-L6-40': 'Formwork, rebar, embeds, sleeves and post-pour shoring plan all signed before the first truck.', 'L3-60': 'The crew started the south rooms on 1 October before the in-wall inspections were closed and before the cover on Level 4 was finished. That is out-of-sequence work.',
  'L1-92': 'The delivery slot is fixed with the vendor, so this start date is a real outside constraint. The east wall stays open until the magnet is in.', 'L1-93': 'The hole the magnet came through. Until it is shut and sealed the building is not enclosed, so the enclosure sign-off waits for it.', 'L1-50': 'Finished before the building has its own air. The floor is dry under the slabs above and runs on temporary heat and dehumidifiers, CX-210. Temperature and humidity are logged every day, and the ceiling, flooring and millwork suppliers have accepted that in writing.', 'L2-50': 'Closed in under Level 3 and on temporary air, CX-210. The boom and ceiling suppliers get the humidity log every week. If the log goes out of range, the ceiling crew stops.', 'L3-80': 'This one runs through the winter before the air handlers start. It holds only with the temporary heat and dehumidifiers of CX-210, a daily log, and the suppliers’ written acceptance. Without them the tiles and cabinets take up water and move.', 'CX-210': 'Stands in for the building’s own air on Levels 1 to 3 until the air handlers run on permanent power. Levels 4 to 6 wait for the real thing.', 'B1-150': 'The bus riser has to be dry before it can be energised, which is why power waits for the building to be enclosed.', 'CX-020': 'Permanent power turns into conditioned air here. Ceilings, flooring and millwork on Levels 4 to 6 wait for it.', 'L4-20': 'Duct, a 200 mm drain and cable tray want the same ceiling space. See RFI-0412.', 'CX-080': 'The building is taken off normal power on purpose to prove that every system comes back in the right order.', 'EN-420': 'Winter roofing. The plan holds only if the deck is dry and the wind stays within the membrane limits.',
};

const LINK = /^(\S+)(?: (FS|SS|FF|SF)([+-]\d+)?)?$/;
function read(withStatus) {
  const activities = [], relationships = []; let wbs = '';
  for (const line of TABLE.trim().split('\n')) {
    if (line[0] === '#') { wbs = line.slice(2); continue; } const [id, name, d, trade, lv, phase, crew, cost, preds] = line.split('|').map((s) => s.trim()), levels = lv.split('+'), a = { id, name, wbs, type: 'task', dur: 0, codes: { trade, level: levels[levels.length - 1], phase, resp: COMPANIES[trade] }, res: [] };
    if (levels.length > 1) a.codes.levels = levels; if (/ms$|^loe$/.test(d)) a.type = d; else { const [n, cal] = d.split(' '); a.dur = +n; if (cal) a.cal = cal; }
    if (crew) a.res = /^\d+$/.test(crew) ? [{ id: trade, units: +crew }] : crew.split(',').map((c) => { const [r, u] = c.trim().split(' '); return { id: r, units: +u }; }); if (cost) a.cost = +cost * 1000; if (id === KEY.magnet) a.constraint = { type: 'SNET', date: PROJECT.magnetDelivery };
    const s = withStatus && STATUS[id]; if (s) { a.actualStart = s[0]; if (typeof s[1] === 'string') a.actualFinish = s[1]; else if (typeof s[1] === 'number') a.remaining = s[1]; } activities.push(a);
    for (const p of preds.split(',').map((x) => x.trim()).filter(Boolean)) { const m = LINK.exec(p); relationships.push({ pred: m[1], succ: id, type: m[2] || 'FS', lag: +(m[3] || 0) }); }
  }
  return { id: PROJECT.id, name: PROJECT.name, start: PROJECT.award, dataDate: withStatus ? PROJECT.dataDate : PROJECT.award, mustFinishBy: PROJECT.contractFinish, defaultCal: '5d', calendars: JSON.parse(JSON.stringify(CALENDARS)), resources: RESOURCES.map((r) => ({ ...r })), wbs: WBS.map((w) => ({ ...w })), options: { progress: 'retained', critical: { mode: 'tf', threshold: 0 } }, activities, relationships };
}
/** The current schedule, statused to 6 October 2026. A fresh copy every call: edit it freely. */
export const buildHospital = () => read(true);
/** The plan as approved at award: same work, no progress. Finishes on the contract date with zero float. */
export const buildBaselineProject = () => read(false);
let baseline = null;
/** The approved baseline (cached). Pass it to variance(), healthCheck(), costCurve() and earnedValue(). */
export function hospitalBaseline() { if (!baseline) { const p = buildBaselineProject(); baseline = makeBaseline(p, schedule(p), { id: 'BL0', name: 'Approved baseline' }); } return baseline; }

/** Activity to model elements: [{ level, group }]. Empty for work that has nothing to draw. */
export function elementsOf(a) { const g = a.codes?.phase; return !ELEMENT_GROUPS[g]?.draw ? [] : (a.codes.levels || [a.codes.level]).map((level) => ({ level, group: g })); }
/** Everything the model needs for one day of the 4D view: { 'l4:overhead-rough': { level, group, pct: 0..1, active: bool, acts: [ids], late: bool } }.
 *  pct is weighted by activity duration. late = the work under way that day is on or below zero float. Works with any scheduled project built from these codes. */
export function progressAt(project, result, iso) {
  const out = {}, t = dayNum(iso) + 1; for (const a of project.activities) { const els = elementsOf(a), r = result.acts[a.id]; if (!els.length || !r) continue; const cal = calendarOf(project, a.cal), n = Math.max(1, cal.between(r.es, r.ef)), f = t >= r.ef ? 1 : t <= r.es ? 0 : cal.between(r.es, t) / n; for (const { level, group } of els) { const e = (out[level + ':' + group] ||= { level, group, pct: 0, active: false, late: false, acts: [], w: 0 }); e.pct += f * n; e.w += n; if (f > 0 && f < 1) { e.active = true; if (r.tf !== null && r.tf <= 0) e.late = true; } e.acts.push(a.id); } }
  for (const k in out) { out[k].pct /= out[k].w; delete out[k].w; } return out;
}
