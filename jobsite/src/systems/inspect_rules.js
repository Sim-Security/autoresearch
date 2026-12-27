// The judgement behind an inspection: what each first action means, who fixes what, and how a report is marked.
// Pure data and functions, no DOM and no three.js, so it can be unit tested and reused by the Quality app.
import { LEVELS, GRID, SITE, TRADES, inRect } from '../config.js';
import { rng } from '../core/rng.js';

// Lightest to heaviest. `s` is the line under the choice, `use` is the longer explanation in the feedback.
export const ACTIONS = [
  { id: 'praise', t: 'Good practice', s: 'It is right. Record it as the example', use: 'Good practice is for work you want to see again. Record it, tell the crew, and use the photo at the next toolbox talk.' },
  { id: 'observation', t: 'Observation', s: 'Settle it with the crew now and write it down', use: 'An observation is a conversation with a record. Use it when the crew can put it right on the spot.' },
  { id: 'punch', t: 'Punch item', s: 'Small repair with a trade and a date', use: 'A punch item is small work that has to be finished or repaired. It needs a trade, a date and somebody to check it.' },
  { id: 'rfi', t: 'RFI', s: 'The drawings conflict or say nothing. Ask the designer', use: 'An RFI is a question to the designer. Use it when the answer is not yours or the trade\u2019s to give.' },
  { id: 'ncr', t: 'Non-conformance', s: 'Built against the contract. The repair must be agreed', use: 'An NCR records work that does not meet the contract when the repair is not obvious or needs the designer\u2019s agreement.' },
  { id: 'reject', t: 'Reject material', s: 'Tag it, take it off site, do not install it', use: 'Reject is for material that is wrong or damaged before it is built in. Tag it so nobody picks it up by mistake.' },
  { id: 'hold', t: 'Hold point', s: 'The next step waits until this is checked', use: 'A hold keeps the next crew from covering or loading something that is not right. The rest of the floor keeps working.' },
  { id: 'stop-work', t: 'Stop work', s: 'Someone can get hurt now. Clear the area', use: 'Stop work is for danger that will not wait. Anyone on site may call it, and nobody is ever in trouble for calling it in good faith.' },
];
export const TRADES_NAME = (t) => TRADES[t] || 'General contractor';
export const actionOf = (id) => ACTIONS.find((a) => a.id === id) || ACTIONS[1];
export const SEVERITY = [
  { n: 1, t: 'Minor', s: 'Looks or small finish. Nobody is hurt and nothing is delayed' },
  { n: 2, t: 'Major', s: 'It will fail, cost rework or hurt somebody later if it stays' },
  { n: 3, t: 'Critical', s: 'Life safety, structure, patients, or about to be covered' },
];
export const NOTHING = 'Nothing is wrong: this is how it should look';

// Partial credit when the first action is not the best one but would still get the problem dealt with
const NEAR = {
  observation: { punch: .6, hold: .3, 'stop-work': .35, ncr: .2 }, punch: { observation: .5, ncr: .5, hold: .4, reject: .2 }, rfi: { ncr: .5, hold: .6, punch: .1 }, ncr: { hold: .6, rfi: .5, reject: .5, punch: .35 },
  reject: { ncr: .6, hold: .5, punch: .2 }, hold: { ncr: .5, 'stop-work': .5, rfi: .4, punch: .3 }, 'stop-work': { hold: .4, observation: .25 }, praise: { observation: .5 },
};
export const PARTS = { what: 40, action: 30, trade: 15, sev: 15 };

// Trades that plausibly touch the same work, for the three wrong answers in "who fixes it"
const RELATED = {
  survey: ['formwork', 'steel-studs', 'gc', 'concrete'], earthworks: ['piling-shoring', 'site-utilities', 'labour', 'concrete'], 'piling-shoring': ['earthworks', 'structural-steel', 'concrete', 'formwork'], 'site-utilities': ['plumbing', 'earthworks', 'electrical', 'labour'],
  formwork: ['rebar', 'concrete', 'scaffold', 'labour', 'crane-rigging'], rebar: ['formwork', 'concrete', 'structural-steel', 'labour'], concrete: ['formwork', 'rebar', 'waterproofing', 'labour'], 'structural-steel': ['crane-rigging', 'fireproofing', 'formwork', 'scaffold'],
  fireproofing: ['firestopping', 'structural-steel', 'drywall', 'insulation'], masonry: ['concrete', 'drywall', 'waterproofing', 'steel-studs'], waterproofing: ['roofing', 'curtain-wall', 'concrete', 'insulation'], roofing: ['waterproofing', 'curtain-wall', 'hvac', 'labour'],
  'curtain-wall': ['waterproofing', 'structural-steel', 'steel-studs', 'crane-rigging'], 'steel-studs': ['drywall', 'doors', 'electrical', 'millwork'], drywall: ['steel-studs', 'painting', 'firestopping', 'ceilings'], firestopping: ['drywall', 'plumbing', 'insulation', 'fireproofing'],
  painting: ['drywall', 'flooring', 'doors', 'millwork'], flooring: ['painting', 'millwork', 'concrete', 'labour'], millwork: ['doors', 'drywall', 'flooring', 'plumbing'], ceilings: ['drywall', 'electrical', 'sprinkler', 'hvac'],
  doors: ['drywall', 'millwork', 'painting', 'steel-studs'], plumbing: ['pipefitting', 'medical-gas', 'sprinkler', 'insulation'], hvac: ['insulation', 'controls', 'pipefitting', 'electrical'], pipefitting: ['plumbing', 'insulation', 'hvac', 'controls'],
  insulation: ['hvac', 'pipefitting', 'plumbing', 'firestopping'], sprinkler: ['plumbing', 'pipefitting', 'ceilings', 'electrical'], electrical: ['low-voltage', 'controls', 'hvac', 'medical-gas'], 'low-voltage': ['electrical', 'controls', 'ceilings', 'medical-equipment'],
  controls: ['electrical', 'hvac', 'low-voltage', 'commissioning'], 'medical-gas': ['plumbing', 'pipefitting', 'medical-equipment', 'electrical'], elevators: ['electrical', 'structural-steel', 'formwork', 'hoist'], 'medical-equipment': ['medical-gas', 'electrical', 'structural-steel', 'low-voltage'],
  'crane-rigging': ['structural-steel', 'hoist', 'formwork', 'scaffold'], scaffold: ['hoist', 'formwork', 'curtain-wall', 'labour'], hoist: ['scaffold', 'crane-rigging', 'elevators', 'labour'], labour: ['gc', 'drywall', 'scaffold', 'concrete'],
  gc: ['labour', 'consultant', 'scaffold', 'drywall'], commissioning: ['controls', 'hvac', 'electrical', 'consultant'], consultant: ['gc', 'owner', 'commissioning', 'survey'], owner: ['gc', 'consultant', 'medical-equipment', 'commissioning'],
};
export function tradeOptions(d) { const r = rng('trade-' + d.id), near = (RELATED[d.trade] || ['gc', 'labour', 'drywall', 'electrical']).filter((t) => t !== d.trade && TRADES[t]); return r.shuffle([d.trade, ...r.shuffle(near).slice(0, 3)]); }
// Every item offers "nothing is wrong", so a good item cannot be spotted by reading the options
export function answerOptions(d) { const list = d.answers.map((a, i) => ({ t: a.t, ok: !!a.ok, i })); if (d.kind !== 'good') list.push({ t: NOTHING, ok: false, i: -1, fine: true }); return rng('answers-' + d.id).shuffle(list); }

// Company, foreperson id and name for each trade
export const CREWS = {
  formwork: ['Stonepath Concrete', 'form-luis', 'Luis Ortega'], concrete: ['Stonepath Concrete', 'form-luis', 'Luis Ortega'], rebar: ['Ironleaf Reinforcing', 'rebar-kofi', 'Kofi Mensah'], 'structural-steel': ['Redhawk Steel Erectors', 'steel-jo', 'Jo Lafleur'], 'curtain-wall': ['Clearline Glazing', 'glaze-ana', 'Ana Duarte'],
  earthworks: ['Deepcut Civil', 'civil-hank', 'Hank Moreau'], 'piling-shoring': ['Deepcut Civil', 'civil-hank', 'Hank Moreau'], 'site-utilities': ['Deepcut Civil', 'civil-hank', 'Hank Moreau'], 'steel-studs': ['Plumbline Interiors', 'dry-tasha', 'Tasha Greene'], drywall: ['Plumbline Interiors', 'dry-tasha', 'Tasha Greene'],
  fireproofing: ['Embergard', 'fire-ola', 'Ola Nilsen'], firestopping: ['Embergard', 'fire-ola', 'Ola Nilsen'], hvac: ['Northfork Mechanical', 'hvac-ben', 'Ben Achterberg'], insulation: ['Northfork Mechanical', 'hvac-ben', 'Ben Achterberg'], plumbing: ['Northfork Mechanical', 'plumb-rosa', 'Rosa Marin'], pipefitting: ['Northfork Mechanical', 'plumb-rosa', 'Rosa Marin'], 'medical-gas': ['Northfork Mechanical', 'medgas-eli', 'Eli Novak'],
  electrical: ['Voltline Electric', 'elec-sunny', 'Sunny Gill'], 'low-voltage': ['Signalworks', 'lv-kim', 'Kim Tan'], controls: ['Setpoint Controls', 'bas-marc', 'Marc Dube'], sprinkler: ['Rainguard Fire Protection', 'spr-pete', 'Pete Kowalchuk'], elevators: ['Summit Vertical', 'elev-gail', 'Gail Stratton'], painting: ['Fresh Coat', 'paint-dee', 'Dee Francis'], flooring: ['Levelbest Floors', 'floor-ivan', 'Ivan Petrescu'],
  ceilings: ['Trueline Finishes', 'mill-saoirse', 'Saoirse Byrne'], millwork: ['Trueline Finishes', 'mill-saoirse', 'Saoirse Byrne'], doors: ['Trueline Finishes', 'mill-saoirse', 'Saoirse Byrne'], 'crane-rigging': ['Highline Crane', 'rig-tess', 'Tess Boudreau'], hoist: ['Upright Access', 'scaf-manu', 'Manu Silva'], scaffold: ['Upright Access', 'scaf-manu', 'Manu Silva'],
  roofing: ['Drystone Envelope', 'roof-abe', 'Abe Fontaine'], waterproofing: ['Drystone Envelope', 'roof-abe', 'Abe Fontaine'], masonry: ['Stonepath Concrete', 'form-luis', 'Luis Ortega'], labour: ['Kestrel Vale crew', 'lab-queenie', 'Queenie Doyle'], 'medical-equipment': ['Meridian Imaging Install', 'med-yuki', 'Yuki Mori'],
  survey: ['Kestrel Vale', 'layout-bea', 'Bea Lindqvist'], gc: ['Kestrel Vale', 'super-ray', 'Ray Delacroix'], commissioning: ['Clearpath Commissioning', 'cx-anya', 'Anya Petrov'], consultant: ['Halden + Osei Architects', 'arch-tomas', 'Tomas Halden'], owner: ['Riverbend Health Authority', 'owner-ruth', 'Ruth Calloway'],
};
export const crewOf = (trade) => { const c = CREWS[trade] || CREWS.gc; return { company: c[0], id: c[1], name: c[2], trade: TRADES[trade] || 'General contractor' }; };

// Outdoor places, first match wins. THE list of names: the HUD, the camera, the reports and the walk sheets all read it, so one spot has one name.
// { r: [x0,z0,x1,z1], name, key: which walk sheet it counts on, y?: [from, to], short?: for narrow places, area?: the name inside a sentence after "the" }
export const AREAS = [
  { r: [20, -36, 34.6, -19], y: [3, 9], name: 'Infection control barrier', short: 'Hospital barrier', key: 'icra' }, { r: [24, -19, 30, -.5], y: [3, 9], name: 'Link bridge', key: 'icra' },
  { r: [66.5, 62.5, 80, 76], name: 'Pedestrian gate', key: 'trailers' }, { r: SITE.trailers, name: 'Site offices', key: 'trailers' }, { r: [6, 36.6, 21, 40.5], name: 'Hoist', key: 'hoist' }, { r: [-36, -20, -11, -12.3], y: [-4, 6], name: 'Storm trench', key: 'excavation' },
  { r: SITE.pit, name: 'Excavation', key: 'excavation' }, { r: SITE.pitRamp, name: 'Excavation ramp', key: 'excavation' }, { r: SITE.steelWing, name: 'Steel wing', key: 'steelwing' }, { r: [77, 11, 97, 21.5], name: 'Steel crane pad', key: 'steelwing' }, { r: SITE.laydown, name: 'Laydown yard', key: 'yard' },
  { r: SITE.apron, name: 'Truck road', key: 'yard' }, { r: SITE.roadIn, name: 'Gate A road', key: 'yard' }, { r: SITE.roadOut, name: 'Gate B road', key: 'yard' }, { r: [SITE.towerCrane.x - 6, SITE.towerCrane.z - 6, SITE.towerCrane.x + 6, SITE.towerCrane.z + 6], name: 'Tower crane base', key: 'structure' },
  { r: [55, 21.5, 107, 41], name: 'Equipment yard', key: 'lifts' }, { r: [-34, 60, -10.5, 72], name: 'Concrete testing', key: 'concrete', area: 'concrete testing area' }, { r: [SITE.street[0], 72.4, SITE.street[2], SITE.street[3]], name: 'Riverside Drive', key: 'traffic', area: 'sidewalk on Riverside Drive' },
  { r: SITE.existingHospital, name: 'Existing hospital', key: 'icra' }, { r: [-2, -12, 56, -.5], name: 'North scaffold', key: 'facade' }, { r: [-58, 22, -10, 72], name: 'West fence', key: 'excavation' },
];
export function areaAt(x, y, z) { for (const pad of [0, 3]) { const a = AREAS.find((a) => inRect(a.r, x, z, pad) && (!a.y || (y >= a.y[0] && y <= a.y[1]))); if (a) return a; } return null; }
// Where something is, the way it is written on a deficiency log: level and nearest grid lines, or a named area outside. `key` is the walk sheet it belongs to
export function locate(x, y, z) {
  if (inRect([-2.5, -2.5, 56.5, 38.5], x, z)) {
    let code = 'l6'; for (const id in LEVELS) if (y >= LEVELS[id].y - .4 && y < LEVELS[id].y + 4.1) code = id; if (y < LEVELS.b1.y) code = 'b1';
    const near = (list, v) => list.reduce((b, g, i) => (Math.abs(g - v) < Math.abs(list[b] - v) ? i : b), 0); const grid = `${GRID.zNames[near(GRID.z, z)]}/${GRID.xNames[near(GRID.x, x)]}`;
    return { code, level: LEVELS[code].name, short: code.toUpperCase(), grid, text: `${LEVELS[code].name}, grid ${grid}`, key: code };
  }
  const a = areaAt(x, y, z), cap = a?.name || 'Site'; return { code: 'site', level: cap, short: 'Site', grid: '', text: cap, area: a ? a.area || (/^(Link|Ped|Inf|Exist|Truck|Tower|Steel|Storm|Lay|Conc|Equip|North|West|Site|Hoist|Exc)/.test(cap) ? cap[0].toLowerCase() + cap.slice(1) : cap) : 'site', key: a?.key || null };
}

// Site clock: absolute minutes since midnight of day 1 (Tuesday 6 October 2026)
export const absMinutes = (time) => ((time.day || 1) - 1) * 1440 + time.minutes;
const WD = ['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon'], MD = [31, 30, 31], MN = ['Oct', 'Nov', 'Dec'];
export function siteDate(abs) { const n = Math.floor(abs / 1440); let d = 6 + n, m = 0; while (m < 2 && d > MD[m]) { d -= MD[m]; m++; } if (d < 1) return `${WD[((n % 7) + 7) % 7]} ${30 + d} Sep`; return `${WD[((n % 7) + 7) % 7]} ${d} ${MN[m]}`; }
export function siteClock(abs) { const t = Math.floor(((abs % 1440) + 1440) % 1440); return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; }
// Minutes until a trade says it is fixed, by severity
export const FIX_TIME = { 1: 100, 2: 60, 3: 25 };

// Something that can kill or badly hurt a person. Stopping work for one of these is never marked down
export const canHurt = (d) => d.kind !== 'good' && (d.category === 'safety' || d.kind === 'hazard') && d.severity >= 2;
const careful = (d) => d.kind !== 'good' && (d.category === 'safety' || d.category === 'infection-control' || (d.kind === 'hazard' && d.severity >= 2));

// Mark one report. a = { what: option from answerOptions, action, trade, sev }. hinted = a hint was used on this item
export function mark(d, a, hinted = false) {
  const good = d.kind === 'good', parts = []; const add = (key, got, max) => parts.push({ key, got, max, ok: got >= max * .99 });
  add('what', a.what?.ok ? PARTS.what : 0, PARTS.what); const safeSide = a.action === 'stop-work' && d.action !== 'stop-work' && canHurt(d);
  const near = Math.max(NEAR[d.action]?.[a.action] || 0, a.action === 'stop-work' && careful(d) ? .6 : 0);
  add('action', a.action === d.action || safeSide ? PARTS.action : Math.round(PARTS.action * near), PARTS.action); add('trade', a.trade === d.trade ? PARTS.trade : 0, PARTS.trade);
  // There is no severity to judge on good work, so it is marked out of the other three
  if (!good) add('sev', a.sev === d.severity ? PARTS.sev : Math.abs((a.sev || 0) - d.severity) === 1 && a.sev ? Math.round(PARTS.sev * .4) : 0, PARTS.sev);
  const max = parts.reduce((s, p) => s + p.max, 0); let score = Math.round(parts.reduce((s, p) => s + p.got, 0) / max * 100); if (hinted) score = Math.max(0, score - 15);
  const correct = !!a.what?.ok, fx = [], key = d.category === 'safety' || d.category === 'housekeeping' ? 'safety' : d.category === 'schedule' ? 'schedule' : 'quality';
  if (score >= 80) fx.push([key, good ? 1 : d.severity, good ? 'Good work recognised' : 'Good catch: ' + d.title]); else if (score >= 50) fx.push([key, 1, 'Reported: ' + d.title]);
  let slip = null;
  if (d.action === 'stop-work' && a.action !== 'stop-work') { const n = a.action === 'hold' ? -1 : -3; fx.push(['safety', n, 'A danger was left running']); slip = 'missed-stop'; }
  else if (a.action === 'stop-work' && d.action !== 'stop-work' && d.action !== 'hold' && d.severity < 3 && !careful(d)) { fx.push(['team', good ? -4 : d.severity === 1 ? -3 : -2, 'Work stopped for something that did not need it']); slip = 'needless-stop'; }
  else if (good && !a.what?.ok) { fx.push(['team', -1, 'Good work written up as a problem']); slip = 'false-alarm'; }
  else if (!good && a.what?.fine) { fx.push([key, -1, 'Walked past a problem']); slip = 'missed'; }
  // A wrong call about danger is never a good report, however well the rest is filled in
  const cap = { 'missed-stop': a.action === 'hold' ? 65 : 50, 'needless-stop': 65, 'false-alarm': 40, missed: 25 }[slip]; if (cap != null) score = Math.min(score, cap);
  return { parts, score, correct, fx, slip, safeSide, xp: Math.round((good ? 12 : 10 + d.severity * 10) * score / 100) };
}
