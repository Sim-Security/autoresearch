// The project ledger behind the Cost & change app. Pure data and arithmetic, no DOM, so node tests can prove it ties out.
// Every total on screen is derived from the lists below: change orders and contingency entries feed the subcontracts and budgets,
// the budgets feed the cost report, and the cost report feeds the pay application, the S-curve and the earned value numbers.
export const TODAY = '2026-10-06', PERIOD_END = '2026-09-30', REPORT_NO = 19;
export const GMP = 186000000, OWNER_CONTINGENCY = 6000000;
// Project-specific contract terms used by the tasks.
export const TERMS = { feeOnChanges: .045, subMarkup: .10, siteOverheadPerDay: 19800, holdback: .10, ld: 25000 };

// Subcontracts: [number, company, scope, cost code, original value, lead contact, % complete]
const SUBS = [
  ['SC-001', 'Deepcut Civil', 'Earthworks, shoring and dewatering', '31-000', 7920000, 'Hank Moreau', 92],
  ['SC-002', 'Highline Crane', 'Tower crane, operator and riggers', '01-540', 3180000, 'Walt Jennings', 62],
  ['SC-003', 'Stonepath Concrete', 'Formwork, concrete supply, place and finish', '03-100', 15780000, 'Luis Ortega', 87],
  ['SC-004', 'Ironleaf Reinforcing', 'Reinforcing steel, supply and place', '03-200', 5700000, 'Kofi Mensah', 88],
  ['SC-005', 'Upright Access', 'Hoist, scaffold and swing stage', '01-540', 2640000, 'Manu Silva', 58],
  ['SC-006', 'Northfork Mechanical', 'Plumbing, HVAC, piping and medical gas', '23-000', 27230000, 'Ben Achterberg', 47],
  ['SC-007', 'Voltline Electric', 'Power, lighting and distribution', '26-000', 13965000, 'Sunny Gill', 45],
  ['SC-008', 'Redhawk Steel Erectors', 'Structural steel, diagnostic wing and frames', '05-100', 5310000, 'Jo Lafleur', 66],
  ['SC-009', 'Summit Vertical', 'Six elevators', '14-000', 4200000, 'Gail Stratton', 24],
  ['SC-010', 'Clearline Glazing', 'Curtain wall, windows and entrances', '08-400', 10985000, 'Ana Duarte', 41],
  ['SC-011', 'Drystone Envelope', 'Roofing, waterproofing and air barrier', '07-100', 3050000, 'Abe Fontaine', 38],
  ['SC-012', 'Embergard', 'Fireproofing and firestopping', '07-800', 1900000, 'Ola Nilsen', 44],
  ['SC-013', 'Rainguard Fire Protection', 'Sprinklers, standpipes and fire pump', '21-000', 2300000, 'Pete Kowalchuk', 52],
  ['SC-014', 'Plumbline Interiors', 'Framing, backing, drywall and taping (tower)', '09-200', 8050000, 'Tasha Greene', 54],
  ['SC-015', 'Setpoint Controls', 'Building automation and air balancing support', '25-000', 3100000, 'Marc Dube', 26],
  ['SC-016', 'Signalworks', 'Nurse call, data, security and tube system', '27-000', 4100000, 'Kim Tan', 28],
  ['SC-017', 'Trueline Finishes', 'Ceilings, casework and millwork', '09-500', 4350000, 'Saoirse Byrne', 14],
  ['SC-018', 'Levelbest Floors', 'Sheet vinyl, tile and base', '09-600', 2574000, 'Ivan Petrescu', 17],
  ['SC-019', 'Fresh Coat', 'Painting and wall coverings', '09-600', 1180000, 'Dee Francis', 12],
  ['SC-020', 'Meridian Imaging Install', 'Imaging equipment rigging and installation', '11-000', 1720000, 'Yuki Mori', 9],
  ['SC-021', 'Tern Utilities', 'Water, sanitary, storm and duct banks', '33-000', 1540000, 'Office', 78],
  ['SC-022', 'Carver Selective Demolition', 'Link bridge tie-in and openings', '02-400', 890000, 'Office', 74],
  ['SC-023', 'Latchwork Door & Hardware', 'Doors, frames and hardware supply', '08-100', 1610000, 'Office', 30],
  ['SC-024', 'Fieldmark Testing', 'Concrete, soil, weld and fireproofing tests', '01-900', 780000, 'Office', 66],
  ['SC-025', 'Truepoint Survey', 'Control surveys and monitoring', '01-900', 310000, 'Office', 64],
  ['SC-026', 'Shieldright RF & Lead', 'MRI room RF shield and lead lining', '11-000', 1290000, 'Office', 24],
  ['SC-027', 'Bumperwell Specialties', 'Lockers, washroom accessories, cabinets', '10-000', 1010000, 'Office', 13],
  ['SC-028', 'Stitchline Ironworks', 'Stairs, rails and miscellaneous metals', '05-100', 1490000, 'Office', 58],
  ['SC-029', 'Gatewell Site Services', 'Trailers, fencing, temporary power', '01-500', 1880000, 'Office', 60],
  ['SC-030', 'Clearbarrier Containment', 'Infection control partitions and negative air', '02-400', 460000, 'Office', 62],
  ['SC-031', 'Fernhill Paving & Landscape', 'Paving, curbs and planting', '33-000', 640000, 'Office', 4],
];

// Purchase orders placed directly by Kestrel Vale because the lead time could not wait for a subcontract.
const POS = [
  ['PO-0098', '23-000', 2310000], ['PO-0104', '26-000', 1940000], ['PO-0109', '23-000', 1480000], ['PO-0117', '26-000', 2180000],
  ['PO-0118', '26-000', 640000], ['PO-0125', '23-000', 590000], ['PO-0128', '26-000', 410000],
];

// Approved change orders: [no, date, title, reason, cost code, subcontract, price to owner including 4.5% fee]
const COS = [
  [1, '2025-03-28', 'Buried concrete foundation removed, grid 3-C', 'Site condition', '31-000', 'SC-001', 86400],
  [2, '2025-04-11', 'Contaminated soil disposal, 640 t', 'Site condition', '31-000', 'SC-001', 148200],
  [3, '2025-04-24', 'Reroute old sanitary line under the tower', 'Site condition', '33-000', 'SC-021', 72900],
  [4, '2025-05-08', 'Temporary ambulance route and signals', 'Owner request', '01-500', 'SC-029', 41300],
  [5, '2025-05-22', 'Shoring redesign beside link bridge pier', 'Design change', '31-000', 'SC-001', 118600],
  [6, '2025-06-05', 'Vibration monitoring at existing imaging', 'Owner request', '01-900', 'SC-024', 38500],
  [7, '2025-06-19', 'Added sump and pumped drain, B1', 'Design change', '23-000', 'SC-006', 64700],
  [8, '2025-07-03', 'Slab thickened at MRI bay and magnet route', 'Design change', '03-100', 'SC-003', 96800],
  [9, '2025-07-17', 'Added reinforcing, grid E transfer beam', 'Design change', '03-200', 'SC-004', 58300],
  [10, '2025-07-31', 'Helipad flight path: crane lighting and parking', 'Authority', '01-540', 'SC-002', 33900],
  [11, '2025-08-14', 'Loading dock door type changed', 'Owner request', '08-100', 'SC-023', 21600],
  [12, '2025-08-28', 'Delete stainless drains, B1 stores', 'Credit', '23-000', 'SC-006', -37500],
  [13, '2025-09-11', 'Medical gas source equipment moved, B1', 'Design change', '23-000', 'SC-006', 129400],
  [14, '2025-09-25', 'Generator fuel tank upsized', 'Owner request', '26-000', 'SC-007', 192800],
  [15, '2025-10-09', 'Conduit stubs for the future parkade', 'Owner request', '26-000', 'SC-007', 27600],
  [16, '2025-10-23', 'Elevator cab finishes upgraded, cars 1 to 3', 'Owner request', '14-000', 'SC-009', 54200],
  [17, '2025-11-06', 'Stair A pressurization fan added', 'Authority', '23-000', 'SC-006', 217300],
  [18, '2025-11-20', 'Fire alarm tie-in to existing hospital', 'Design change', '27-000', 'SC-016', 88900],
  [19, '2025-12-04', 'Winter concrete after owner hold, footing F-12', 'Owner request', '03-100', 'SC-003', 61700],
  [20, '2025-12-18', 'Bird-safe glass pattern, north face', 'Owner request', '08-400', 'SC-010', 286500],
  [21, '2026-01-15', 'Nurse station layout change, Levels 3 to 5', 'Owner request', '09-500', 'SC-017', 74600],
  [22, '2026-01-29', 'Level 1 lobby: vinyl tile in place of terrazzo', 'Credit', '09-600', 'SC-018', -118400],
  [23, '2026-02-12', 'Two isolation rooms added, Level 4: air', 'Owner request', '23-000', 'SC-006', 214900],
  [24, '2026-02-12', 'Two isolation rooms added, Level 4: doors', 'Owner request', '08-100', 'SC-023', 38700],
  [25, '2026-02-26', 'Nurse call standard changed', 'Owner request', '27-000', 'SC-016', 156200],
  [26, '2026-03-12', 'Link bridge smoke separation', 'Authority', '02-400', 'SC-022', 47800],
  [27, '2026-03-26', 'Diagnostic wing roof openings, exhaust fans', 'Design change', '05-100', 'SC-008', 52400],
  [28, '2026-04-09', 'MRI quench vent rerouted to roof', 'Design change', '23-000', 'SC-006', 93600],
  [29, '2026-04-23', 'RF shield door swing reversed', 'Owner request', '11-000', 'SC-026', 18900],
  [30, '2026-05-07', 'Operating room ceiling support steel', 'Design change', '05-100', 'SC-028', 159700],
  [31, '2026-05-21', 'Patient lift backing added, 24 rooms', 'Owner request', '09-200', 'SC-014', 83200],
  [32, '2026-06-04', 'Delete wall vinyl in staff corridors', 'Credit', '09-600', 'SC-019', -42600],
  [33, '2026-06-18', 'Tube station added in Emergency', 'Owner request', '27-000', 'SC-016', 61400],
  [34, '2026-07-02', 'Medical gas outlets added, three operating rooms', 'Owner request', '23-000', 'SC-006', 168700],
  [35, '2026-07-16', 'Sprinklers moved for lowered ceilings, Level 1', 'Design change', '21-000', 'SC-013', 29800],
  [36, '2026-07-30', 'Card access added to 31 doors', 'Owner request', '27-000', 'SC-016', 97500],
  [37, '2026-08-20', 'Emergency triage bays revised', 'Owner request', '09-200', 'SC-014', 142900],
  [38, '2026-09-17', 'Emergency power added, imaging and triage', 'Owner request', '26-000', 'SC-007', 318600],
];

// Construction contingency: positive = money returned to contingency, negative = drawn. [date, title, kind, cost code, subcontract]
const DRAWS = [
  ['2025-02-27', 'Earthworks bought under budget', 'Buyout saving', '31-000', null, 180000],
  ['2025-03-20', 'Mechanical bought over budget', 'Buyout loss', '23-000', null, -410000],
  ['2025-04-03', 'Electrical bought under budget', 'Buyout saving', '26-000', null, 265000],
  ['2025-05-15', 'Curtain wall bought over budget', 'Buyout loss', '08-400', null, -385000],
  ['2025-06-12', 'Dewatering past the allowance', 'Field condition', '31-000', 'SC-001', -142000],
  ['2025-09-18', 'Elevator pit waterproofing: in nobody\'s scope', 'Scope gap', '07-100', 'SC-011', -58400],
  ['2025-11-13', 'Fourteen embeds in the wrong place, Level 2', 'Rework', '05-100', 'SC-028', -31200],
  ['2025-12-11', 'Winter heat, Levels 1 to 3, extra six weeks', 'Schedule recovery', '01-500', null, -236000],
  ['2026-01-22', 'Insurance deductible, burst water line, Level 1', 'Field condition', '01-900', null, -100000],
  ['2026-02-05', 'Overtime to recover the slab cycle, core rebar', 'Schedule recovery', '03-200', 'SC-004', -96500],
  ['2026-03-19', 'Access doors for fire dampers: missed at buyout', 'Scope gap', '08-100', 'SC-023', -44700],
  ['2026-04-16', 'Saturday pours after crane wind days', 'Schedule recovery', '03-100', 'SC-003', -188000],
  ['2026-05-28', 'Flooring bought under budget', 'Buyout saving', '09-600', null, 96000],
  ['2026-06-11', 'Noise barriers for the hospital night shift', 'Field condition', '01-500', null, -82000],
  ['2026-06-25', 'Second hoist operator shift', 'Schedule recovery', '01-540', 'SC-005', -124000],
  ['2026-07-09', 'Slab levelling to flooring tolerance, Level 1', 'Rework', '03-100', 'SC-003', -118000],
  ['2026-07-23', 'Level 5 reshoring kept in longer', 'Schedule recovery', '03-100', 'SC-003', -87500],
  ['2026-08-13', 'Tower crane kept two extra months', 'Schedule recovery', '01-540', 'SC-002', -402000],
  ['2026-09-10', 'Temporary enclosure, Levels 4 and 5', 'Schedule recovery', '01-500', null, -335700],
];

// Pending changes: not signed, so none of this money is in the contract yet.
export const PENDING = [
  { no: 39, title: 'Move 14 data drops, Level 3 nurse stations', value: 38400, status: 'Priced. With the owner 21 days', basis: 'Quote' },
  { no: 40, title: 'Level 4 corridor: duct and drain reroute (RFI-0412)', value: 332310, status: 'Work directed in the field. Owner disputes it', basis: 'Quote' },
  { no: 41, title: 'Hybrid imaging operating room, Level 2', value: 1150000, status: 'Rough estimate only. Needs a real price', basis: 'Rough estimate' },
  { no: 42, title: 'Decontamination shower, Emergency', value: 214700, status: 'Priced. Design questions open', basis: 'Quote' },
  { no: 43, title: 'Link bridge night work for infection control', value: 164590, status: 'Priced. Owner reviewing', basis: 'Quote' },
];

// Cost lines: code, name, original budget, other commitments (staff, rentals, premiums), physical % complete, % planned by now,
// cost to date, reported over (under) against the revised budget, and the note the site team wrote beside it.
const LINES = [
  ['01-100', 'Site staff and supervision', 11200000, 11200000, 56, 56, 6328400, 60000, 'Runs with time, not with work. Every month of delay adds about $330,000 here.'],
  ['01-500', 'Site facilities and temporary services', 3750000, 1905000, 62, 60, 2934700, 34800, 'Winter heat and the Level 4 and 5 enclosure are in the budget after two contingency draws.'],
  ['01-540', 'Crane, hoist and scaffold', 6400000, 580000, 60, 58, 4171600, 0, 'Includes the two extra crane months approved in August.'],
  ['01-740', 'Site labour, cleaning and protection', 4200000, 4200000, 52, 54, 2710000, 0, 'Forecast to complete is what is left in the budget.'],
  ['01-900', 'Insurance, bonds, permits and testing', 4500000, 3410000, 74, 74, 3402800, 0, 'Premiums were paid up front, so cost runs ahead of the calendar.'],
  ['02-400', 'Demolition and link bridge tie-in', 1450000, 0, 68, 72, 1018300, 16300, 'Night work at the bridge is running a little long.'],
  ['31-000', 'Earthworks and shoring', 8100000, 0, 92, 94, 7731900, 0, 'Shoring removal and backfill left. No open claims.'],
  ['33-000', 'Site utilities and paving', 2250000, 0, 58, 64, 1318600, -7800, 'Paving is priced for spring 2027.'],
  ['03-100', 'Concrete and formwork', 16100000, 0, 87, 90, 14398200, 123800, 'Over by the winter mix and one failed pump day. Already explained to Dana.'],
  ['03-200', 'Reinforcing steel', 5700000, 0, 88, 91, 5149700, 4700, 'Quantities on Level 6 and the roof match the shop drawings.'],
  ['05-100', 'Structural steel and metals', 6800000, 0, 66, 70, 4659300, 11700, 'Diagnostic wing frame is up to the second lift.'],
  ['07-100', 'Roofing and waterproofing', 3050000, 0, 38, 43, 1183500, 0, 'Roof membrane starts after top-out.'],
  ['07-800', 'Fireproofing and firestopping', 1900000, 0, 44, 50, 852600, 31000, 'Small patching allowance added for late penetrations.'],
  ['08-100', 'Doors, frames and hardware', 2450000, 0, 22, 24, 566400, 7600, 'Installation is not bought yet. Three written quotes in hand, and the middle one is carried.'],
  ['08-400', 'Curtain wall and glazing', 10600000, 0, 41, 52, 4958400, 0, 'Paid for 38 finished units held in the fabricator\'s yard: insured, tagged and transferred to us.'],
  ['09-200', 'Framing, drywall and backing', 9500000, 0, 45, 48, 4536300, 0, 'Diagnostic wing package 09-2B is out to bid. $1,450,000 is carried for it.'],
  ['09-500', 'Ceilings and millwork', 4350000, 0, 14, 16, 624100, 0, 'Level 1 ceilings closing now.'],
  ['09-600', 'Flooring, tile and painting', 3850000, 0, 15, 17, 541900, 0, 'Credits for terrazzo and wall vinyl are in the budget.'],
  ['10-000', 'Specialties and wall protection', 1650000, 0, 8, 10, 131300, -640000, 'Bought out. Saving of $640,000.'],
  ['11-000', 'Medical equipment and shielding', 3400000, 0, 18, 22, 603800, 0, 'Balance is rigging and final connections, priced with Meridian.'],
  ['14-000', 'Elevators', 4200000, 0, 24, 26, 1310000, 0, 'A 30 percent deposit went out with the order, so cost is ahead of progress.'],
  ['21-000', 'Fire protection', 2300000, 0, 52, 56, 1211700, 0, 'On plan.'],
  ['23-000', 'Mechanical and medical gas', 31200000, 0, 47, 50, 15298400, 0, 'Projected final matches the subcontract and purchase orders.'],
  ['25-000', 'Building automation', 3100000, 0, 26, 28, 808300, 0, 'Fixed price. Point list approved.'],
  ['26-000', 'Electrical', 19400000, 0, 45, 47, 8869700, 0, 'Switchgear price is fixed. Its ship date has slipped twice, the price has not.'],
  ['27-000', 'Low voltage and nurse call', 4100000, 0, 28, 31, 1262200, 0, 'On plan.'],
  ['99-100', 'Construction contingency', 5200000, 0, null, null, 0, null, 'Kestrel Vale\'s money for risks inside the GMP. The owner sees every draw.'],
  ['99-900', 'Fee', 5300000, 0, null, null, null, null, 'Earned as the work is earned.'],
];

const sum = (list, f) => list.reduce((t, x) => t + f(x), 0);
const feeSplit = (v) => { const cost = Math.round(v / (1 + TERMS.feeOnChanges)); return { cost, fee: v - cost }; };
export const CHANGES = COS.map(([no, date, title, reason, code, sc, value]) => ({ no, date, title, reason, code, sc, value, ...feeSplit(value) }));
export const CONTINGENCY = (() => { let left = 5200000; return DRAWS.map(([date, title, kind, code, sc, value], i) => ({ no: i + 1, date, title, kind, code, sc, value, left: (left += value) })); })();
export const PURCHASES = POS.map(([no, code, value]) => ({ no, code, value }));
export const SUBCONTRACTS = SUBS.map(([no, company, scope, code, original, lead, pct]) => {
  const changes = sum(CHANGES.filter((c) => c.sc === no), (c) => c.cost) - sum(CONTINGENCY.filter((c) => c.sc === no), (c) => c.value);
  return { no, company, scope, code, original, changes, current: original + changes, lead, pct };
});
export const CONTINGENCY_LEFT = CONTINGENCY[CONTINGENCY.length - 1].left;
export const APPROVED = sum(CHANGES, (c) => c.value);
export const PENDING_TOTAL = sum(PENDING, (c) => c.value);

export const COST_LINES = LINES.map(([code, name, original, other, pct, planned, spent, delta, note]) => {
  const isFee = code === '99-900', isCont = code === '99-100';
  const approved = isFee ? sum(CHANGES, (c) => c.fee) : sum(CHANGES.filter((c) => c.code === code), (c) => c.cost);
  const transfers = isCont ? sum(CONTINGENCY, (c) => c.value) : 0 - sum(CONTINGENCY.filter((c) => c.code === code), (c) => c.value);
  const revised = original + approved + transfers;
  const subs = SUBCONTRACTS.filter((s) => s.code === code), pos = PURCHASES.filter((p) => p.code === code);
  return { code, name, original, approved, transfers, revised, other, committed: sum(subs, (s) => s.current) + sum(pos, (p) => p.value) + other, pct, planned, spent, projected: revised + (delta || 0), note, subs, pos, kind: isFee ? 'fee' : isCont ? 'contingency' : 'work' };
});
export const WORK_LINES = COST_LINES.filter((l) => l.kind === 'work');
const cont = COST_LINES.find((l) => l.kind === 'contingency'), fee = COST_LINES.find((l) => l.kind === 'fee');

// Earned value, from the 26 lines of actual work (no fee, no unspent contingency).
export const EV = (() => {
  const bac = sum(WORK_LINES, (l) => l.revised), ev = Math.round(sum(WORK_LINES, (l) => l.revised * l.pct / 100)), pv = Math.round(sum(WORK_LINES, (l) => l.revised * l.planned / 100)), ac = sum(WORK_LINES, (l) => l.spent);
  const cpi = ev / ac, spi = ev / pv; return { bac, ev, pv, ac, cpi, spi, eac: Math.round(bac / cpi) };
})();
Object.assign(cont, { projected: cont.revised, spent: 0 });
Object.assign(fee, { projected: fee.revised, committed: fee.revised, spent: Math.round(fee.revised * EV.ev / EV.bac) });
for (const l of COST_LINES) { l.toGo = l.projected - l.spent; l.over = l.projected - l.revised; }
export const line = (code) => COST_LINES.find((l) => l.code === code);
export const totals = (lines = COST_LINES) => Object.fromEntries(['original', 'approved', 'transfers', 'revised', 'committed', 'spent', 'toGo', 'projected', 'over'].map((k) => [k, sum(lines, (l) => l[k])]));
export const CONTRACT_NOW = GMP + APPROVED;

// The three lines that do not tell the truth, and what they should say (task "forecast").
export const LABOUR = {
  rate: 70, budgetHours: 60000,
  before: { label: 'To Mar 2026', spent: 21414, earned: 20120 },
  months: [['Apr', 2750, 2145], ['May', 2800, 2020], ['Jun', 2850, 1910], ['Jul', 2900, 1800], ['Aug', 2950, 1650], ['Sep', 3050, 1555]].map(([m, spent, earned]) => ({ m, spent, earned, pf: earned / spent })),
};
LABOUR.spentHours = LABOUR.before.spent + sum(LABOUR.months, (m) => m.spent); LABOUR.earnedHours = LABOUR.before.earned + sum(LABOUR.months, (m) => m.earned); LABOUR.leftHours = LABOUR.budgetHours - LABOUR.earnedHours;
LABOUR.pf = LABOUR.earnedHours / LABOUR.spentHours; { const l3 = LABOUR.months.slice(-3); LABOUR.pf3 = sum(l3, (m) => m.earned) / sum(l3, (m) => m.spent); }
const kRound = (v) => Math.round(v / 1000) * 1000;
LABOUR.finals = { left: line('01-740').revised, budget: kRound(line('01-740').spent + LABOUR.leftHours * LABOUR.rate), actual: kRound(line('01-740').spent + LABOUR.leftHours / LABOUR.pf * LABOUR.rate), trend: kRound(line('01-740').spent + LABOUR.leftHours / LABOUR.pf3 * LABOUR.rate) };
export const SPECIALTY_ITEMS = [
  { name: 'Lockers and benches', value: 268000, bought: true, src: 'SC-027, schedule A, item 1' }, { name: 'Washroom accessories', value: 391000, bought: true, src: 'SC-027, schedule A, item 2' },
  { name: 'Crash rails and corner guards, Levels 1 to 5', value: 318000, bought: false, src: 'SC-027, exclusion 4: "wall protection by others"' }, { name: 'Fire extinguisher cabinets', value: 136000, bought: true, src: 'SC-027, schedule A, item 3' },
  { name: 'Cubicle track and curtains', value: 141000, bought: false, src: 'Not in any subcontract. Budget quote only' }, { name: 'Toilet partitions, staff areas', value: 215000, bought: true, src: 'SC-027, schedule A, item 4' },
  { name: 'Room signs and wayfinding', value: 253000, bought: false, src: 'SC-027, exclusion 7: "signage"' },
];
export const NORTHFORK_CLAIM = 318000;
export const UNBOUGHT = sum(SPECIALTY_ITEMS.filter((i) => !i.bought), (i) => i.value);
export const TRUTH = { '01-740': LABOUR.finals.actual, '10-000': line('10-000').projected + UNBOUGHT, '23-000': line('23-000').projected + NORTHFORK_CLAIM };
export const trueProjected = (l) => TRUTH[l.code] ?? l.projected;
export const TRUE_OVER = sum(COST_LINES, (l) => trueProjected(l) - l.revised);

// Kestrel Vale's own application for payment to the owner, by the same 28 lines.
export const PAYAPP = (() => {
  const completed = Math.round(EV.ev + fee.spent), previous = 90214600, h = TERMS.holdback; const held = Math.round(completed * h), heldPrev = Math.round(previous * h);
  return { no: REPORT_NO, contract: CONTRACT_NOW, original: GMP, changes: APPROVED, completed, previous, thisMonth: completed - previous, held, earnedLessHeld: completed - held, paidBefore: previous - heldPrev, due: completed - held - (previous - heldPrev), balance: CONTRACT_NOW - (completed - held) };
})();

// S-curve. Monthly cumulative share of the cost of the work, Feb 2025 to Dec 2027. Index 19 is Sep 2026 and is taken from the cost report itself.
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS = Array.from({ length: 35 }, (_, i) => { const m = 1 + i; return { i, label: M[m % 12], year: 2025 + Math.floor(m / 12) }; });
export const NOW = 19;
export const CURVE = (() => {
  const planPct = [0, .8, 1.9, 3.3, 5.0, 7.0, 9.3, 11.8, 14.5, 17.4, 20.5, 23.7, 27.0, 30.4, 34.0, 37.8, 41.7, 45.9, 50.4, null, 59.5, 63.9, 68.1, 72.1, 76.0, 79.8, 83.4, 86.7, 89.7, 92.3, 94.5, 96.4, 97.9, 99.1, 100];
  const actPct = [0, .7, 1.7, 3.0, 4.6, 6.5, 8.7, 11.1, 13.8, 16.6, 19.6, 22.7, 25.9, 29.2, 32.8, 36.5, 40.4, 44.6, 49.1, null];
  const earnPct = [0, .7, 1.8, 3.1, 4.8, 6.7, 8.9, 11.4, 14.0, 16.8, 19.8, 22.8, 26.0, 29.2, 32.6, 36.2, 39.9, 44.0, null, null];
  const lagPct = [null, 4.0, 7.9, 11.8, 15.9, 20.2, 24.6, 28.8, 32.7, 36.2, 39.4, 42.2, 44.6, 46.6, 48.1]; // spend added after today, as % of the original plan, stretched to the forecast below
  const plan = planPct.map((p) => p == null ? EV.pv : EV.bac * p / 100), actual = actPct.map((p) => p == null ? EV.ac : EV.bac * p / 100), earned = earnPct.map((p, i) => p != null ? EV.bac * p / 100 : i === NOW ? EV.ev : PAYAPP.previous / (1 + fee.revised / EV.bac));
  const finish = sum(WORK_LINES, trueProjected), last = lagPct[lagPct.length - 1];
  const forecast = MONTHS.map((_, i) => i < NOW ? null : i === NOW ? EV.ac : EV.ac + (finish - EV.ac) * .985 * (lagPct[i - NOW] ?? last) / last); // 1.5% of cost lands after the contract date, with the punch list
  return { plan, actual, earned, forecast, finish };
})();
// Last three and next three months of cash, on the owner contract. Payments arrive about 30 days after certification.
export const CASH = (() => {
  const g = (i) => (i <= NOW ? CURVE.earned[i] : CURVE.earned[NOW] + (CURVE.forecast[i] - CURVE.forecast[NOW])) * (1 + fee.revised / EV.bac);
  return [NOW - 2, NOW - 1, NOW, NOW + 1, NOW + 2, NOW + 3].map((i) => { const billed = g(i) - g(i - 1), received = (g(i - 1) - g(i - 2)) * (1 - TERMS.holdback), c = (k) => k <= NOW ? CURVE.actual[k] : CURVE.forecast[k]; const paidSubs = (c(i - 1) - c(i - 2)) * .7 * (1 - TERMS.holdback) + (c(i) - c(i - 1)) * .3; return { month: MONTHS[i], billed: Math.round(billed), received: Math.round(received), paid: Math.round(paidSubs), net: Math.round(received - paidSubs), future: i > NOW }; });
})();

// Procurement log. need = needed on site; ship = latest ship date; first = first promised ship date; travel in days.
const D = 86400000, day = (s) => Date.parse(s + 'T00:00:00Z');
export const addDays = (s, n) => new Date(day(s) + n * D).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((day(b) - day(a)) / D);
export const PROCUREMENT = [
  { item: 'Main switchgear', ref: 'PO-0117', by: 'Voltline to install', weeks: 52, ordered: '2026-01-09', first: '2027-01-08', ship: '2027-02-19', travel: 3, need: '2027-02-01', note: 'Ship date slipped twice. Permanent power is planned for 15 Mar 2027 and needs six weeks for setting, terminating and testing.', act: 'Visit the factory, ask for split shipment, price a temporary service as plan B.' },
  { item: 'Curtain wall units, Levels 4 and 5', ref: 'SC-010', by: 'Clearline Glazing', weeks: 22, ordered: '2026-04-16', first: '2026-09-17', ship: '2026-10-08', travel: 4, need: '2026-09-21', note: 'Three weeks late from the fabricator. Board on Levels 3 and 4 needs a dry building.', act: 'Temporary enclosure is priced and drawn from contingency. Recover it from Clearline if their subcontract allows.' },
  { item: 'MRI magnet', ref: 'Owner supplied', by: 'Meridian Imaging', weeks: 40, ordered: '2026-04-06', first: '2027-01-11', ship: '2027-01-11', travel: 7, need: '2027-01-18', note: 'Needs the RF shield tested, chilled water running and the wall opening left out on Level 1 east.', act: 'Lock the crane and the route. A magnet with no chilled water boils off its helium.' },
  { item: 'Automatic transfer switches', ref: 'PO-0118', by: 'Voltline to install', weeks: 40, ordered: '2026-01-12', first: '2026-10-19', ship: '2026-10-26', travel: 4, need: '2026-11-23', note: 'One week late, inside the float.', act: 'Keep the weekly call.' },
  { item: 'Emergency generators, two', ref: 'PO-0104', by: 'Voltline to install', weeks: 48, ordered: '2025-06-23', first: '2026-05-25', ship: '2026-05-25', travel: 5, need: '2026-06-15', got: '2026-05-30', note: 'On their pads in B1.', act: 'Start-up needs the fuel system signed off.' },
  { item: 'Air handling units, four', ref: 'PO-0098', by: 'Northfork to install', weeks: 34, ordered: '2025-08-11', first: '2026-04-06', ship: '2026-04-13', travel: 5, need: '2026-04-27', got: '2026-04-18', note: 'All four set. Factory test reports in the submittal file.', act: 'Keep filters bagged until the building is clean.' },
  { item: 'Chillers, two', ref: 'PO-0109', by: 'Northfork to install', weeks: 36, ordered: '2025-08-25', first: '2026-05-04', ship: '2026-05-04', travel: 6, need: '2026-05-25', got: '2026-05-10', note: 'Set in B1, piping being flushed.', act: 'Chilled water must be ready before the magnet lands.' },
  { item: 'Cooling tower', ref: 'PO-0125', by: 'Northfork to install', weeks: 26, ordered: '2026-05-18', first: '2026-11-16', ship: '2026-11-16', travel: 5, need: '2027-01-04', note: 'Goes to the roof after top-out. Needs the tower crane.', act: 'Book hook time now.' },
  { item: 'UPS for imaging and operating rooms', ref: 'PO-0128', by: 'Voltline to install', weeks: 30, ordered: '2026-06-01', first: '2026-12-28', ship: '2026-12-28', travel: 4, need: '2027-02-15', note: 'CO-041 may change the size.', act: 'Ask Priya Roy to confirm the size before the factory cuts steel.' },
  { item: 'RF shield panels, MRI room', ref: 'SC-026', by: 'Shieldright RF & Lead', weeks: 20, ordered: '2026-06-15', first: '2026-11-02', ship: '2026-11-02', travel: 3, need: '2026-11-16', note: 'Two weeks of float.', act: 'Slab must be dry and level before panels go down.' },
  { item: 'Elevator machines and cars', ref: 'SC-009', by: 'Summit Vertical', weeks: 38, ordered: '2026-02-23', first: '2026-11-16', ship: '2026-11-16', travel: 7, need: '2026-12-07', note: 'Hoist cannot come down until elevator 2 is signed over for construction use.', act: 'Confirm shaft dimensions from the survey.' },
  { item: 'Headwalls, 96', ref: 'SC-006', by: 'Northfork Mechanical', weeks: 20, ordered: '2026-07-20', first: '2026-12-07', ship: '2026-12-07', travel: 4, need: '2027-01-11', note: 'Backing must be in the wall before board on Level 3.', act: 'Send the bracket layout to Plumbline this week.' },
  { item: 'Operating room air ceilings', ref: 'SC-006', by: 'Northfork Mechanical', weeks: 18, ordered: '2026-06-29', first: '2026-11-02', ship: '2026-11-02', travel: 4, need: '2026-11-09', note: 'Three days of float. The hybrid room would need a different one.', act: 'Ask the owner to decide on CO-041 before this ships.' },
  { item: 'Lead-lined doors and frames', ref: 'SC-023', by: 'Latchwork', weeks: 16, ordered: '2026-08-10', first: '2026-11-30', ship: '2026-11-30', travel: 3, need: '2026-12-14', note: 'Frames go in with the studs, doors later.', act: 'Ask for frames to ship first.' },
  { item: 'Sheet vinyl flooring', ref: 'SC-018', by: 'Levelbest Floors', weeks: 12, ordered: '2026-08-24', first: '2026-11-16', ship: '2026-11-16', travel: 10, need: '2026-12-14', note: 'One dye lot for Levels 2 and 3.', act: 'Store it warm. Cold vinyl cracks.' },
].map((p) => ({ ...p, float: p.got ? daysBetween(p.got, p.need) : daysBetween(addDays(p.ship, p.travel), p.need), slip: daysBetween(p.first, p.ship), value: PURCHASES.find((x) => x.no === p.ref)?.value }));

// ---------- task data that must tie to the ledger ----------
// CO-041: each subcontractor's quote. Markup is the overhead and profit rate they applied.
export const CO41 = {
  quotes: [
    { id: 'redhawk', by: 'Redhawk Steel', markup: .18, lines: [['frame', 'Support frame above ceiling for the imaging arm, 3.8 t', 118400], ['anchors', 'Plates and anchors into the Level 3 slab', 22600]] },
    { id: 'northfork', by: 'Northfork Mechanical', markup: .10, lines: [['air', 'Bigger supply and return duct, new air ceiling', 164000], ['cool', 'Cooling unit for the equipment room', 138500], ['gas', 'Move medical gas feeds for the booms', 47200], ['ctrl-n', 'Control wiring for the new cooling unit', 19800]] },
    { id: 'voltline', by: 'Voltline Electric', markup: .10, lines: [['feeder', 'Dedicated feeder and panel', 126000], ['ups', 'UPS tie-in and emergency stop circuit', 58700], ['race', 'Floor and ceiling raceways', 44300]] },
    { id: 'setpoint', by: 'Setpoint Controls', markup: .10, lines: [['ctrl-s', 'Points and control wiring, new cooling unit', 21400], ['trend', 'Room pressure and temperature trending', 9600]] },
    { id: 'plumbline', by: 'Plumbline Interiors', markup: .10, lines: [['walls', 'Open and close walls, frame the control window', 52600], ['ceil-p', 'Take down and rehang ceiling grid', 14900]] },
    { id: 'trueline', by: 'Trueline Finishes', markup: .10, lines: [['ceil-t', 'Operating room ceiling: take down, modify, rehang', 38200], ['case', 'Control room casework', 27500]] },
    { id: 'rainguard', by: 'Rainguard', markup: .10, lines: [['heads', 'Move six sprinkler heads, drain and refill', 11300]] },
  ],
  extras: [
    { id: 'arm', t: 'The imaging machine itself', v: 2100000, why: 'The owner buys the machine. You price the room that receives it, and say so in writing.' },
    { id: 'lead', t: 'Lead lining for walls, doors and the control window', v: 94600, ok: true, why: 'X-ray equipment needs shielding designed for the room. No quote mentions it.' },
    { id: 'pad', t: 'Ten percent extra, because the owner can afford it', v: 110000, why: 'Unexplained padding is the fastest way to lose the owner\'s trust in all your prices.' },
    { id: 'patch', t: 'Repair fireproofing and firestopping after the steel goes in', v: 16400, ok: true, why: 'Every clamp and anchor scrapes fireproofing off. Somebody has to put it back.' },
    { id: 'cx', t: 'Air balancing, commissioning and medical gas retest', v: 23800, ok: true, why: 'Move a gas line or change the air and the room must be tested again.' },
    { id: 'l3floor', t: 'New flooring in the Level 3 corridor', v: 31000, why: 'The anchors go into the underside of the Level 3 slab. The floor above is not touched.' },
  ],
  days: { added: 24, float: 15, critical: 9 }, cap: 40000,
};
export function priceCO41({ struck = [], fixMarkup = false, extras = [], days = 0, withFee = true } = {}) {
  let subs = 0; for (const q of CO41.quotes) { const base = sum(q.lines.filter((l) => !struck.includes(l[0])), (l) => l[2]); subs += Math.round(base * (1 + (fixMarkup ? Math.min(q.markup, TERMS.subMarkup) : q.markup))); }
  const add = sum(CO41.extras.filter((e) => extras.includes(e.id)), (e) => e.v), time = days * TERMS.siteOverheadPerDay, cost = subs + add + time, feeV = withFee ? Math.round(cost * TERMS.feeOnChanges) : 0; return { subs, add, time, cost, fee: feeV, total: cost + feeV };
}
export const CO41_PRICE = priceCO41({ struck: ['ctrl-n', 'ceil-p'], fixMarkup: true, extras: ['lead', 'patch', 'cx'], days: CO41.days.critical });

// Plumbline's progress claim no. 14 against SC-014. seen = what a careful walk of the floors shows.
export const CLAIM = (() => {
  const sc = SUBCONTRACTS.find((s) => s.no === 'SC-014');
  const lines = [
    { id: 'mob', t: 'Mobilization, shop drawings, samples', value: 240000, claimed: 100, seen: 100, see: 'Shop drawings approved, mock-up room signed off in May.' },
    { id: 'l1', t: 'Levels B1 and 1: frame, board, tape', value: 1620000, claimed: 100, seen: 100, see: 'Taped, sanded and painted. Only punch items left, and they are covered by holdback.' },
    { id: 'l2', t: 'Level 2: frame, backing, board', value: 1580000, claimed: 95, seen: 95, see: 'Operating room walls closed. Two bulkheads left open for the inspector.' },
    { id: 'l3f', t: 'Level 3: framing and backing', value: 790000, claimed: 100, seen: 85, see: 'Studs up in 27 of 32 rooms. The five east rooms have track on the floor and nothing else.' },
    { id: 'l3b', t: 'Level 3: board and tape', value: 910000, claimed: 45, seen: 20, see: 'One side boarded in the west rooms. No second side and no tape: the in-wall inspection is not done.' },
    { id: 'l4t', t: 'Level 4: layout and top track', value: 180000, claimed: 60, seen: 60, see: 'Top track fixed along the north and west legs. Layout lines snapped everywhere.' },
    { id: 'l4f', t: 'Level 4: framing and board', value: 1390000, claimed: 10, seen: 0, see: 'No studs standing. Ducts and pipe are still going in overhead.' },
    { id: 'l5', t: 'Levels 5 and 6', value: 1340000, claimed: 0, seen: 0, see: 'Level 5 is stripped and reshored. Nothing to claim.' },
    { id: 'co', t: 'Approved changes CO-031 and CO-037', value: sc.changes, claimed: 60, seen: 60, see: 'Triage bays built. Lift backing is in on Level 3 west only, which matches the claim.' },
  ];
  const onSite = 84000, offSite = 126000, prevGross = 3918600, h = TERMS.holdback; const work = (k) => Math.round(sum(lines, (l) => l.value * l[k] / 100));
  const claimedGross = work('claimed') + onSite + offSite, gross = work('seen') + onSite, held = Math.round(gross * h), prevNet = Math.round(prevGross * (1 - h));
  return { sc, no: 14, lines, onSite, offSite, prevGross, prevNet, claimedGross, gross, held, due: gross - held - prevNet, claimedDue: Math.round(claimedGross * .95) - prevNet };
})();

// Bid levelling for package 09-2B, diagnostic wing framing and drywall. in = included, out = excluded, ask = silent or vague. plug = cost to make the bid whole.
export const BIDS = {
  budget: 1450000,
  scope: [
    { id: 'frame', t: 'Studs, board and taping to the drawings' },
    { id: 'backing', t: 'Backing for wall-mounted items' },
    { id: 'head', t: 'Top-of-wall movement joint and firestop at rated walls' },
    { id: 'lead', t: 'Lead-lined board at imaging rooms' },
    { id: 'access', t: 'Scaffold and lifts above 3.6 m' },
    { id: 'doors', t: 'Install access doors supplied by others' },
  ],
  bidders: [
    { id: 'plumbline', name: 'Plumbline Interiors', price: 1486000, letter: ['We include framing, board, taping, backing for all equipment on the backing drawing, top-of-wall joints with firestop, lead-lined board and our own access equipment.', 'We do not include installing access doors.'], ans: { frame: ['in', 0], backing: ['in', 0], head: ['in', 0], lead: ['in', 0], access: ['in', 0], doors: ['out', 9800] } },
    { id: 'harrow', name: 'Harrow Drywall', price: 1312000, letter: ['Our price is to frame, board and tape the diagnostic wing, including installing access doors supplied by others.', 'Not included: blocking or backing of any kind, supply of lead-lined board, scaffold or lifts for work above 3.6 m.'], ans: { frame: ['in', 0], backing: ['out', 104000], head: ['ask', 38000], lead: ['out', 88500], access: ['out', 46000], doors: ['in', 0] } },
    { id: 'corbel', name: 'Corbel Interiors', price: 1352000, letter: ['Complete framing, board and taping with all scaffold and lifts, lead-lined board at imaging, and access doors installed.', 'Backing is included where shown on the architectural drawings.', 'Firestopping is by others.'], ans: { frame: ['in', 0], backing: ['ask', 62000], head: ['out', 38000], lead: ['in', 0], access: ['in', 0], doors: ['in', 0] } },
  ],
};
for (const b of BIDS.bidders) { b.plug = sum(Object.values(b.ans), (a) => a[1]); b.levelled = b.price + b.plug; }

// Backcharge: Levelbest's repair invoice.
export const REPAIR = { lines: [
  { id: 'vinyl', t: 'Remove and replace 14 m² of sheet vinyl', v: 2310, ok: true, why: 'The gouged area, measured by Lena.' },
  { id: 'sub', t: 'Grind and patch the subfloor', v: 460, ok: true, why: 'Shown in the photos.' },
  { id: 'weld', t: 'Heat-weld seams and 4 m of coved base', v: 380, ok: true, why: 'You cannot patch sheet vinyl in a hospital without welding the seams.' },
  { id: 'sat', t: 'Saturday premium', v: 520, ok: true, why: 'Reasonable: the owner\'s walk was on Monday and the crew had no other access.' },
  { id: 'match', t: 'Replace a further 22 m² so the sheen matches', v: 3630, ok: false, why: 'That floor was not damaged. Making someone pay for better than they broke is called betterment.' },
  { id: 'clean', t: 'Clean the corridor before the owner\'s walk', v: 240, ok: false, why: 'Kestrel Vale\'s crew was cleaning that corridor anyway. It was not caused by the damage.' },
], admin: .10, share: .7 };
REPAIR.fair = sum(REPAIR.lines.filter((l) => l.ok), (l) => l.v); REPAIR.total = Math.round(REPAIR.fair * (1 + REPAIR.admin)); REPAIR.rainguard = Math.round(REPAIR.total * REPAIR.share); REPAIR.kestrel = REPAIR.total - REPAIR.rainguard;

// Working-day arithmetic for the notice task. Holidays are the ones the site observes in October 2026.
export function noticeDeadline(region, start = '2026-10-01') { if (region === 'us') return addDays(start, 21); let d = start, n = 0; while (n < 10) { d = addDays(d, 1); const w = new Date(day(d)).getUTCDay(); if (w && w < 6 && d !== '2026-10-12') n++; } return d; }

// Formatting shared by every sheet.
const nf = new Intl.NumberFormat('en-US');
export const $ = (v) => (Math.round(v) < 0 ? '-$' : '$') + nf.format(Math.abs(Math.round(v)));
export const acct = (v) => { const r = Math.round(v) || 0; return r < 0 ? '(' + nf.format(-r) + ')' : nf.format(r); }; // || 0 turns negative zero into zero
export const short = (v) => { const a = Math.abs(v), s = v < 0 ? '-$' : '$'; return a >= 9.95e6 ? s + (a / 1e6).toFixed(1) + 'M' : a >= 9.995e5 ? s + (a / 1e6).toFixed(2) + 'M' : a >= 1000 ? s + Math.round(a / 1000) + 'k' : s + Math.round(a); };
export const date = (s, y = true) => { const [Y, m, d] = s.split('-').map(Number); return d + ' ' + M[m - 1] + (y ? ' ' + Y : ''); };
