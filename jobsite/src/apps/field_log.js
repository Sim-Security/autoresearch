// FO-01 Daily log. The player builds today's log from raw evidence, then sees it used in a claim meeting.
export const STRIP = [['07:00', 1, 14, 22, '0'], ['09:00', 6, 20, 31, '0'], ['11:00', 11, 28, 42, '0'], ['13:00', 13, 36, 47, '0'], ['13:40', 14, 48, 61, '0'], ['14:30', 12, 44, 58, '4'], ['15:30', 11, 30, 43, '0'], ['17:00', 10, 18, 29, '0']];
export const WEATHER = [
  { id: 'temp', label: 'Temperature, low and high', opts: ['6 / 14 C', '1 / 14 C', '1 / 12 C'], ok: 1, why: 'Low 1 C at 07:00, with frost on the decks, high 14 C at 13:40. Temperature decides concrete protection, sealants, paint and fireproofing.' },
  { id: 'gust', label: 'Peak gust and time', opts: ['48 km/h at 13:40', '47 km/h at 13:00', '61 km/h at 13:40'], ok: 2, why: 'Gust, not average, is what stops a crane. 61 km/h at 13:40. The 48 is the average wind at that time.' },
  { id: 'rain', label: 'Rain', opts: ['Showers in the afternoon', '4 mm, 14:10 to 14:50', 'None'], ok: 1, why: 'An amount and a time can be checked against a weather station. "Showers" cannot.' },
  { id: 'effect', label: 'Effect on work', opts: ['Tower crane out of service 13:40 to 15:30 (1 h 50 min)', 'Windy, some delays', 'None'], ok: 0, why: 'Weather only matters in a claim when it is tied to work that stopped, with a start and a finish.' },
];
export const CREWS = [
  ['Stonepath Concrete', 'formwork 24, placing 14', 38, 38], ['Ironleaf Reinforcing', 'rebar 22', 22, 22], ['Plumbline Interiors', 'framers 16, boarders 10, tapers 8', 41, 34], ['Northfork Mechanical', 'sheet metal 22, plumbing 14, piping 10', 46, 46],
  ['Voltline Electric', 'rough-in 23, feeders 8', 29, 31], ['Rainguard Fire Protection', 'sprinkler 9', 9, 9], ['Embergard', 'no signatures', 6, 0], ['All other subcontractors', 'nine companies, 21', 21, 21],
];
export const KINDS = ['Delivery', 'Visitor', 'Equipment', 'Leave out'];
export const GATE = [
  { t: '06:50', x: 'Flatbed, Ironleaf. 14 t of rebar for pour 15, ticket 88214. Offloaded by 07:40.', ok: 0, why: 'Quantity, ticket number and offload time. If the steel is ever said to be late, this ends the argument.' },
  { t: '09:20', x: 'Coffee truck at Gate A, 15 minutes.', ok: 3, why: 'True, but it affects nothing. Padding hides the entries that matter.' },
  { t: '10:15', x: 'Carl Nyberg, building inspector. In-wall plumbing, Level 3 rooms 3110 to 3118. Passed.', ok: 1, why: 'Inspections go under visitors with the area and the result. This one releases board in nine rooms.' },
  { t: '11:05', x: 'Flatbed, Clearline. 6 crates of Level 3 glazing units. Crate 4 has broken glass, refused, noted on ticket 5531.', ok: 0, why: 'Record damage on the ticket and in the log on the day it arrives. After you sign clean, it is yours.' },
  { t: '13:30', x: 'Rental telehandler picked up, off-hire number 2207.', ok: 2, why: 'Off-hire number and time stop the rental meter. Rental companies have billed idle machines for weeks.' },
  { t: '14:15', x: 'Ruth Calloway, owner. Walked Level 3 with Noor Haddad.', ok: 1, why: 'Who walked, when and with whom. If a direction was given on that walk, you need to prove the walk happened.' },
  { t: '16:20', x: "A carpenter's brother dropped off a lunch bag.", ok: 3, why: 'Nothing about the work. Leave it out.' },
];
// Each event: raw notes, then three ways to write it. s = value of the wording.
export const EVENTS = [
  { id: 'wind', head: 'Crane and wind', who: 'walt', raw: 'Radio 13:40. "Gusting sixty-one up here, I am weathervaning her." Back on the hook 15:30. Luis had five form-table flights left. Site limit for any lift is 50.', short: 'the crane shutdown', opts: [
    { t: 'Crane down most of the afternoon because of wind. Lost a lot of time.', s: .3, why: 'Vague. No start, finish, speed or work affected, so nobody can calculate anything from it.' },
    { t: 'Tower crane out of service 13:40 to 15:30, 1 h 50 min. Gust 61 km/h on crane anemometer, site lift limit 50. Five form-table flights not made (Stonepath).', s: 1, why: 'Cause, limit, duration and exactly which work was lost. A stranger could price this entry.' },
    { t: 'Highline shut the crane down too early again. They should be back-charged.', s: 0, why: 'Opinion and blame. The operator was right at 61, and this line would be read aloud against you.' }] },
  { id: 'noshow', head: 'Fireproofing crew', who: 'ola', raw: 'Ola phoned 07:25: crew is held at another project. Six were planned on Level 5 beams, grid D/4 to D/6. Noor emailed a notice at 08:10. Nothing else could go in that area.', short: 'the fireproofing no-show', opts: [
    { t: 'Embergard: 0 of 6 on site. O. Nilsen called 07:25, crew held at another project. Level 5 beams D/4 to D/6 not started. Written notice emailed 08:10.', s: 1, why: 'Planned against actual, the reason they gave, the work affected and the notice. That is the whole delay file in three lines.' },
    { t: 'Embergard let us down again. Clearly this job is not a priority for them.', s: 0, why: 'You do not know their priorities. Write what you saw and what was said.' },
    { t: 'Fireproofing delayed.', s: .3, why: 'By whom, where, for how long and who was told? One more line answers all four.' }] },
  { id: 'rfi', head: 'Level 4 north corridor', who: 'ben', raw: 'Six sheet metal workers at 07:00 for the corridor main. RFI-0412 is open 9 days, no answer. Ben moved them to Level 4 south branch duct at 09:00.', short: 'the idle duct crew', opts: [
    { t: 'Architect is sitting on the RFI and it is costing us thousands.', s: 0, why: 'A guess at motive and an unsupported cost. It also names the wrong thing: the log records effect, the RFI log records the question.' },
    { t: 'Duct crew worked in another area today.', s: .3, why: 'True and useless. It hides that they could not do the planned work and why.' },
    { t: 'Northfork duct crew (6) could not start Level 4 north corridor main, RFI-0412 open 9 days. Moved to Level 4 south at 09:00. 2 h x 6 = 12 crew-hours lost.', s: 1, why: 'Ties crew-hours to a numbered RFI and shows you mitigated by moving them. Both matter when the claim is priced.' }] },
  { id: 'clamp', head: 'Dropped shoring clamp', who: 'ife', raw: 'Shoring clamp came off the Level 6 edge at 10:50, landed on Level 5 near D/5. Nobody there. Tape up 10:52. Ife stopped the stripping crew 20 minutes for a talk.', short: 'the dropped clamp', opts: [
    { t: 'Nothing recorded. Nobody was hurt.', s: 0, why: 'A clamp falling 4.5 m can kill. An unrecorded near miss that surfaces later looks like hiding it.' },
    { t: 'Near miss 10:50. Shoring clamp fell from Level 6 edge to Level 5 at D/5. No one in area, no injury. Area taped 10:52, HSE notified, 20 min stand-down with crew. Near-miss report filed.', s: 1, why: 'Facts, response and a pointer to the report. The investigation belongs in the report, not here.' },
    { t: 'Careless stripper dropped a clamp off Level 6. Ife dealt with it.', s: .2, why: 'It decides fault before anyone investigates, and leaves out time, place and response.' }] },
  { id: 'verbal', head: 'Owner on Level 3', who: 'ruth', raw: 'Ruth Calloway, 14:20, room 3114: "Hold off on that west wall, we may move the lift track." Four framers moved to 3116. Noor sent a confirming email 15:05. Nothing in writing from the owner yet.', short: 'the direction in room 3114', opts: [
    { t: 'R. Calloway, 14:20, room 3114: verbally asked us to hold framing of west wall. No written direction yet. 4 framers moved to 3116. Confirming email sent 15:05, change notice requested.', s: 1, why: 'A verbal hold is still a direction. This entry plus the email is what gets the time and cost recognised.' },
    { t: 'Owner changed her mind on 3114 again.', s: 0, why: 'Not what she said, and it will be read by the owner one day.' },
    { t: 'Stopped framing at 3114 per owner. Extra to follow.', s: .4, why: 'Close, but no time, no name, no crew and no record that you asked for it in writing.' }] },
  { id: 'wet', head: 'Wet drywall', who: 'tasha', raw: '22 sheets of 16 mm board stacked at the open bay, Level 3 E/6. Rain 14:10 to 14:50. The temporary enclosure there is ours and is not up yet. Tagged and pulled 15:40.', short: 'the wet drywall', opts: [
    { t: 'Plumbline left their board by an open bay. Their problem.', s: 0, why: 'The enclosure is the general contractor\u2019s. The log must hold the facts that hurt as well as the ones that help, or nobody trusts the rest.' },
    { t: 'Some board got wet on Level 3.', s: .3, why: 'How many sheets, where, why and what happened to them? Wet board that quietly gets installed becomes a mould claim.' },
    { t: '22 sheets of 16 mm board at Level 3 bay E/6 wet by rain 14:10 to 14:50. Temporary enclosure not yet installed at this bay. Tagged and removed 15:40.', s: 1, why: 'Quantity, place, cause and disposal, including the part that is on us.' }] },
];
export const PHOTOS = [
  { t: '13:41', c: 'Crane display', art: 'gauge', ok: 1, for: 'wind', why: 'Shows the reading and the time.' }, { t: '13:45', c: 'Clouds over the jib', art: 'sky', ok: 0, why: 'Proves there were clouds.' }, { t: '11:12', c: 'Crate 4 and its label', art: 'crate', ok: 1, why: 'Damage and shipping label in one frame.' },
  { t: '10:56', c: 'Clamp, close up', art: 'clampclose', ok: 0, why: 'No scale and no location. It could be anywhere.' }, { t: '10:55', c: 'Clamp, tape, column D/5', art: 'clamp', ok: 1, for: 'clamp', why: 'The grid mark tells you where, the tape shows the response.' }, { t: '12:10', c: 'Crew at lunch', art: 'crew', ok: 0, why: 'Nice for the newsletter.' },
  { t: '14:55', c: 'Wet board at bay E/6', art: 'wet', ok: 1, for: 'wet', why: 'Board, puddle and the open bay behind it.' }, { t: '09:05', c: 'Corridor 4/B, no duct', art: 'corridor', ok: 1, for: 'rfi', why: 'Empty ceiling with a grid mark. Shows what was not done.' }, { t: '14:25', c: 'Room 3114, blurred', art: 'blur', ok: 0, why: 'If you cannot read it now, nobody can in a year. Take it again on the spot.' },
];
export function scoreLog(a) {
  const w = WEATHER.filter((f) => a.weather[f.id] === f.ok).length / WEATHER.length, m = CREWS.filter((c, i) => a.crews[i] === c[3]).length / CREWS.length, g = GATE.filter((x, i) => a.gate[i] === x.ok).length / GATE.length;
  const e = EVENTS.reduce((s, ev) => s + (ev.opts[a.events[ev.id]]?.s || 0), 0) / EVENTS.length, p = Math.max(0, PHOTOS.reduce((s, ph, i) => s + (a.photos.includes(i) ? (ph.ok ? 1 : -1) : 0), 0)) / 5;
  return { w, m, g, e, p, total: Math.round(15 * w + 20 * m + 15 * g + 35 * e + 15 * p) };
}
const EXAMPLE = [
  ['Weather', '4 C at 07:00, 11 C at 14:00. Wind 15, gust 24 km/h. No rain. No time lost.', 'Two temperatures and a gust, even on a good day. A log with weather only on bad days looks written for a claim.'],
  ['Manpower', '212 on site, 14 companies. Embergard 6, Plumbline 41, Northfork 46.', 'Counted from the sign-in sheet, not from the plan.'],
  ['Work done', 'Level 6: deck soffit complete to grid 6, bottom mat started. Level 4: 64 hangers set, south rooms. Level 3: studs complete 3120 to 3124.', 'Quantities and grid lines. "Worked on Level 4" tells nobody anything.'],
  ['Delays', 'Hoist down 09:30 to 10:05 (35 min), door interlock fault. Upright Access repaired. 38 people used stair A. Two board loads moved to 15:30.', 'Start, finish, cause, who fixed it, what moved.'],
  ['Deliveries', 'Rebar 9.2 t, ticket 88190. Duct spools, 14 pieces, Northfork. No damage.', '"No damage" is a fact worth writing. It proves somebody looked.'],
  ['Visitors', 'W. Bright, structural, 11:00 to 11:40, Level 6 rebar walk. Two items, see field review 31.', 'Points to the other record instead of repeating it.'],
  ['Signed', 'N. Haddad, 5 October 2026, 17:20', 'Same day. A log written on Friday for the whole week is a memory, not a record.'],
];
// small drawn scenes for the camera roll
function photoArt(svg, kind) {
  const r = (x, y, w, h, f, o) => svg('rect', { x, y, width: w, height: h, fill: f, ...o }), l = (d, s = '#15181a', w = 1.4, o) => svg('path', { d, fill: 'none', stroke: s, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...o }), t = (x, y, s, f = '#15181a', z = 9) => svg('text', { x, y, fill: f, 'font-size': z, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': 'Barlow Condensed, Barlow, sans-serif' }, s);
  const A = {
    gauge: () => [r(0, 0, 120, 84, '#33393d'), r(16, 14, 88, 44, '#0f1512'), t(60, 45, '61', '#ffb020', 34), t(92, 45, 'km/h', '#ffb020', 9), r(16, 64, 26, 9, '#d92b1c'), t(29, 71, 'WIND', '#fff', 7), r(48, 64, 56, 9, '#555c61'), t(76, 71, 'HOOK 41.2 m', '#e8eaea', 7)],
    sky: () => [r(0, 0, 120, 84, '#a9c0cf'), svg('path', { d: 'M8 40a14 14 0 0126-6 12 12 0 0120 4 10 10 0 012 18H14A9 9 0 018 40zM66 24a11 11 0 0120-4 10 10 0 0117 4 8 8 0 010 14H70a8 8 0 01-4-14z', fill: '#eef2f4' }), l('M0 78L120 58M20 74l6-6M50 69l6-6M80 64l6-6', '#4b5157', 1.6)],
    crate: () => [r(0, 0, 120, 84, '#8f989c'), r(0, 62, 120, 22, '#6d7478'), r(14, 14, 78, 56, '#caa268'), r(20, 20, 66, 44, '#b9d3d8'), l('M50 40l-12-18M50 40l22-14M50 40l-20 18M50 40l8 22M50 40l28 10M42 30l14-3M40 50l14 6', '#fff', 1.6), l('M14 14h78v56H14zM14 14l0 0M53 14v56', '#6d4e26', 2), r(94, 30, 22, 26, '#fff'), t(105, 40, '5531', '#15181a', 8), l('M97 45h16M97 49h16M97 53h10', '#15181a', 1)],
    clampclose: () => [r(0, 0, 120, 84, '#9aa0a2'), l('M34 60c-10-24 14-44 34-30M70 30l18 16M34 60l16 10M88 46L58 72', '#5a4632', 10), svg('circle', { cx: 64, cy: 50, r: 9, fill: '#7b5c3e', stroke: '#3c2f22', 'stroke-width': 3 })],
    clamp: () => [r(0, 0, 120, 50, '#c3c8ca'), r(0, 50, 120, 34, '#a4aaad'), r(78, 0, 22, 54, '#d7dadb'), r(80, 14, 18, 14, '#ffe100'), t(89, 24, 'D/5', '#15181a', 10), l('M0 44L120 36M0 50L120 42', '#d92b1c', 3), l('M40 66c-3-6 4-11 9-8M50 58l5 4M40 66l5 3', '#5a4632', 3.4)],
    crew: () => [r(0, 0, 120, 84, '#d8d2c4'), ...[22, 48, 74, 100].flatMap((x, i) => [svg('circle', { cx: x, cy: 40, r: 7, fill: '#c89a75' }), svg('path', { d: `M${x - 9} 37a9 9 0 0118 0z`, fill: ['#ffd21f', '#fff', '#8b9399', '#ffd21f'][i], stroke: '#15181a', 'stroke-width': .8 }), r(x - 10, 48, 20, 20, i % 2 ? '#ff7a1a' : '#c6e23a')]), r(6, 66, 108, 6, '#8a6a42')],
    wet: () => [r(0, 0, 120, 84, '#b8bdbf'), r(66, 6, 54, 50, '#cfe0ea'), l('M74 10l-3 10M86 14l-3 10M98 8l-3 10M108 20l-3 10M80 30l-3 10M94 34l-3 10', '#5d8bab', 1.4), r(60, 4, 6, 56, '#7b8288'), r(6, 46, 52, 16, '#e6e2d6'), l('M6 50h52M6 54h52M6 58h52', '#a59f8c', 1), r(6, 46, 52, 5, '#a8a087'), svg('ellipse', { cx: 44, cy: 70, rx: 36, ry: 7, fill: '#7fa3b8' }), r(58, 64, 8, 0, '#fff'), t(93, 66, 'E/6', '#15181a', 10)],
    corridor: () => [r(0, 0, 120, 84, '#c9cdcf'), svg('path', { d: 'M0 0L44 30V56L0 84zM120 0L76 30V56l44 28z', fill: '#aeb4b7' }), svg('path', { d: 'M0 84L44 56h32l44 28z', fill: '#8c9396' }), l('M44 30h32v26H44z', '#4b5157'), l('M20 4v10M34 14v8M100 4v10M86 14v8M54 24v5M66 24v5', '#15181a', 1.6), r(92, 34, 20, 13, '#ffe100'), t(102, 44, '4/B', '#15181a', 10)],
    blur: () => [r(0, 0, 120, 84, '#b9b4a9'), ...[0, 1, 2, 3, 4].map((i) => r(8 + i * 5, 12 + i, 88, 60, '#8b877e', { opacity: .16 })), ...[0, 1, 2, 3].map((i) => r(40 + i * 7, 4, 10, 80, '#e8e4da', { opacity: .3 }))],
  }; return svg('svg', { viewBox: '0 0 120 84', class: 'fo-photo-art', 'aria-hidden': 'true' }, A[kind]());
}
export function logDoc(ctx, a) {
  const { h } = ctx; const total = a.crews.reduce((s, n) => s + n, 0); const row = (t, ...kids) => h('tr', null, h('th', null, t), h('td', null, ...kids));
  return ctx.sheet({ title: 'Daily log, Tuesday 6 October 2026', sub: 'Riverbend General Hospital, Patient Care Tower. Kestrel Vale Constructors.', no: '583', noLabel: 'Job day', cls: 'fo-doc' }, h('table', { class: 'fo-form' }, h('tbody', null,
    row('Weather', `${WEATHER[0].opts[a.weather.temp]}. Peak gust ${WEATHER[1].opts[a.weather.gust]}. Rain: ${WEATHER[2].opts[a.weather.rain].toLowerCase()}. ${WEATHER[3].opts[a.weather.effect]}.`),
    row('Manpower', h('b', null, `${total} on site`), h('ul', null, CREWS.map((c, i) => h('li', null, `${c[0]}: ${a.crews[i]}`)))),
    ...['Deliveries', 'Visitors', 'Equipment'].map((n, i) => { const g = GATE.filter((x, j) => a.gate[j] === i); return row(n, g.length ? h('ul', null, g.map((x) => h('li', null, `${x.t} ${x.x}`))) : 'None recorded.'); }),
    row('Work and delays', h('ul', null, EVENTS.map((e) => h('li', null, e.opts[a.events[e.id]].t)))), row('Photos', a.photos.length ? a.photos.map((i) => `${PHOTOS[i].t} ${PHOTOS[i].c}`).join('; ') + '.' : 'None attached.'), row('Signed', '6 October 2026, 17:25'))));
}
export default {
  id: 'log', no: 'FO-01', name: 'Daily log', blurb: 'What happened today, in facts someone can use in two years', icon: 'doc',
  tasks: [{ id: 'daily-log', title: "Write today's daily log", brief: 'Turn a pile of raw notes into a log that would hold up in a claim.', roles: ['field-coordinator', 'superintendent', 'project-coordinator'] }],
  view(ctx) {
    const { h } = ctx; const blank = () => ({ step: 0, weather: {}, crews: CREWS.map((c) => c[2]), gate: {}, events: {}, photos: [] }); let a = blank(); const saved = ctx.load('log');
    const STEPS = ['Weather', 'Manpower', 'Gate', 'Events', 'Photos'];
    const index = () => { ctx.back = null; ctx.show({ title: 'Daily log', body: [
      ctx.sheet({ title: 'Daily log', sub: 'One page, every day, signed the same day.', no: 'FO-01' }, h('div', { class: 'fo-in' },
        h('p', null, 'The daily log is the only record written by someone who was there, on the day. In a delay claim it outranks memory, and usually outranks the schedule.'),
        ctx.person('ray'), h('blockquote', { class: 'fo-q' }, 'Write what you saw, what was said and what the clock said. If you catch yourself typing "again" or "obviously", you are writing an opinion.'))),
      saved && logDoc(ctx, saved),
      ctx.sheet({ title: 'Example: Monday 5 October 2026', sub: 'Written by Noor Haddad. Blue notes show why each line earns its place.', no: '582', noLabel: 'Job day', cls: 'fo-doc' }, h('table', { class: 'fo-form' }, h('tbody', null, EXAMPLE.map(([t, x, why]) => h('tr', null, h('th', null, t), h('td', null, x, h('p', { class: 'fo-blue' }, why))))))),
    ], foot: { status: saved ? `Your log is filed. Best score ${ctx.best('daily-log') ?? 0}.` : 'It is 17:00. The crews are signing out.', actions: [ctx.btn(saved ? 'Write it again' : "Write today's log", () => { a = blank(); step(0); }, 'primary')] } }); };
    const step = (i) => {
      a.step = i; ctx.back = () => { if (i) step(i - 1); else index(); }; const rail = ctx.steps(STEPS, i, step); let body, ready, status;
      const next = ctx.btn(i < 4 ? 'Next' : 'Sign the log', () => i < 4 ? step(i + 1) : claim(), 'primary'); const upd = () => { next.disabled = !ready(); st.textContent = status(); }; const st = h('span');
      if (i === 0) {
        ready = () => WEATHER.every((f) => a.weather[f.id] != null); status = () => `${Object.keys(a.weather).length} of 4 filled in`;
        body = [ctx.sheet({ title: 'Crane anemometer and gate station', sub: 'Tuesday 6 October. Wind at hook height.' }, h('div', { class: 'fo-xs' }, h('table', { class: 'fo-tab num' }, h('thead', null, h('tr', null, ['Time', 'Temp C', 'Wind', 'Gust', 'Rain mm'].map((x) => h('th', null, x)))), h('tbody', null, STRIP.map((r) => h('tr', { class: r[3] > 50 ? 'hot' : null }, r.map((x) => h('td', null, String(x)))))))), h('p', { class: 'fo-in fo-small' }, 'Walt called the crane out of service at 13:40 and back in at 15:30. Rain gauge: 14:10 to 14:50.')),
          ctx.sheet({ title: 'Weather lines' }, h('div', { class: 'fo-in' }, WEATHER.map((f) => h('div', { class: 'fo-field' }, h('b', null, f.label), ctx.radios(f.opts, a.weather[f.id], (v) => { a.weather[f.id] = v; upd(); })))))];
      } else if (i === 1) {
        const tot = h('b', null); const sum = () => { tot.textContent = a.crews.reduce((s, n) => s + n, 0); }; ready = () => true; status = () => 'The log opened with yesterday\u2019s numbers copied in. Fix every line that is wrong.';
        body = [ctx.sheet({ title: 'Manpower', sub: 'Left: today\u2019s sign-in sheet at the gate. Right: what the log says.' }, h('ul', { class: 'fo-crews' }, CREWS.map((c, j) => h('li', null, h('div', null, h('b', null, c[0]), h('small', null, 'Signed in: ' + c[1])), ctx.stepper(a.crews[j], { max: 99, label: c[0] }, (v) => { a.crews[j] = v; sum(); })))), h('p', { class: 'fo-total' }, 'Total on site ', tot))]; sum();
      } else if (i === 2) {
        ready = () => GATE.every((_, j) => a.gate[j] != null); status = () => `${Object.keys(a.gate).length} of ${GATE.length} sorted`;
        body = [h('p', { class: 'fo-lead' }, 'Omar\u2019s gate book has seven lines. Put each one where it belongs, or leave it out.'), ...GATE.map((g, j) => h('section', { class: 'fo-sheet fo-in' }, h('p', null, h('b', null, g.t + '  '), g.x), ctx.chips(KINDS, a.gate[j], (v) => { a.gate[j] = v; upd(); }, 'four')))];
      } else if (i === 3) {
        ready = () => EVENTS.every((e) => a.events[e.id] != null); status = () => `${Object.keys(a.events).length} of ${EVENTS.length} written`;
        body = [h('p', { class: 'fo-lead' }, 'Six things happened. Read the raw notes and choose the entry you would sign your name to.'), ...EVENTS.map((e) => h('section', { class: 'fo-sheet' }, h('header', { class: 'fo-tb' }, h('div', { class: 'fo-tb-t' }, h('h2', null, e.head))), h('div', { class: 'fo-in' }, h('p', { class: 'fo-raw' }, e.raw), ctx.radios(e.opts.map((o) => o.t), a.events[e.id], (v) => { a.events[e.id] = v; upd(); }))))];
      } else {
        ready = () => a.photos.length === 5; status = () => `${a.photos.length} of 5 attached`;
        const tiles = PHOTOS.map((p, j) => { const b = h('button', { type: 'button', class: 'fo-photo', 'aria-pressed': String(a.photos.includes(j)), onClick: () => { const at = a.photos.indexOf(j); if (at >= 0) a.photos.splice(at, 1); else if (a.photos.length < 5) a.photos.push(j); else { ctx.sim.ui.toast('Five photos fit on the page. Take one off first.', { kind: 'warn' }); return; } b.setAttribute('aria-pressed', String(a.photos.includes(j))); upd(); } }, photoArt(ctx.svg, p.art), h('span', null, h('b', null, p.t), ' ' + p.c)); return b; });
        body = [h('p', { class: 'fo-lead' }, 'Nine photos from the day. Attach the five that prove something: what, where and when, readable by a stranger.'), h('div', { class: 'fo-photos' }, tiles)];
      }
      ctx.show({ title: 'Daily log', body: [rail, ...body], foot: { status: st, actions: [next] } }); upd();
    };
    const claim = () => {
      const s = scoreLog(a); ctx.save('log', JSON.parse(JSON.stringify(a))); const pic = (id) => a.photos.some((i) => PHOTOS[i].for === id); const ev = (id) => { const e = EVENTS.find((x) => x.id === id); return e.opts[a.events[id]]; };
      const q = (t, ok, quote, why) => ({ t, ok, quote, why }); const evq = (id, t, withPic) => { const o = ev(id); return q(t, o.s >= .9 ? (withPic && !pic(id) ? 'part' : true) : o.s >= .3 ? 'part' : false, o.t, o.why + (withPic && o.s >= .9 && !pic(id) ? ' A photo with the time and place would have closed it.' : '')); };
      const wOk = WEATHER.filter((f) => a.weather[f.id] === f.ok).length, bad = CREWS.filter((c, i) => a.crews[i] !== c[3]);
      const lines = [evq('wind', 'How long was the crane down, and at what wind speed?', true), evq('noshow', 'Who held up the fireproofing, and were they told in writing?'), evq('rfi', 'Were the duct crew\u2019s lost hours real?', true), evq('verbal', 'Who told you to stop framing in 3114?'), evq('wet', 'Whose open bay soaked the drywall?', true), evq('clamp', 'Did you hide a dropped object?', true),
        q('Is the weather record good enough to check?', wOk === 4 ? true : wOk >= 2 ? 'part' : false, null, wOk === 4 ? 'Every reading matches the strip.' : WEATHER.filter((f) => a.weather[f.id] !== f.ok).map((f) => f.why).join(' ')),
        q('Did you really have that many people?', bad.length ? (bad.length < 2 ? 'part' : false) : true, null, bad.length ? 'These lines do not match the sign-in sheet: ' + bad.map((c) => `${c[0]} (${c[3]} signed in)`).join(', ') + '. One wrong count and the other side asks what else you copied from yesterday.' : '201 tradespeople, every line matches the gate. Copying yesterday would have shown six fireproofers who were never there.'),
        q('Is the gate record clean?', s.g === 1 ? true : s.g > .7 ? 'part' : false, null, s.g === 1 ? 'Ticket numbers, inspection result, off-hire number, and nothing that does not matter.' : GATE.filter((g, i) => a.gate[i] !== g.ok).map((g) => `${g.t}: ${g.why}`).join(' ')),
        q('Do the photos prove anything?', s.p === 1 ? true : s.p > .4 ? 'part' : false, null, a.photos.filter((i) => !PHOTOS[i].ok).map((i) => `${PHOTOS[i].c}: ${PHOTOS[i].why}`).join(' ') || 'Each one shows what, where and when.')];
      const best = ctx.finish('daily-log', s.total, { step: 'claim' }); ctx.back = index;
      ctx.show({ title: 'Claim meeting', body: [h('div', { class: 'fo-scene' }, h('b', null, 'December 2027, fourteen months later'), h('p', null, 'Stonepath is claiming for crane delay. Two lawyers and a claims consultant are at the table. Nobody remembers that Tuesday, so they open your log.')), ctx.review({ title: 'What your log could answer', score: s.total, summary: s.total >= 90 ? 'The questions stop early. The log answers them.' : s.total >= 70 ? 'It mostly holds. The weak lines cost you an hour of argument each.' : 'You end up explaining the log instead of using it.', lines })], foot: { status: `Best score ${best}`, actions: [ctx.btn('Read the filed log', () => ctx.show({ title: 'Filed log', body: [logDoc(ctx, a)], foot: { status: 'Filed 6 October 2026, 17:25', actions: [ctx.btn('Done', () => ctx.hub(), 'primary')] } })), ctx.btn('Done', () => ctx.hub(), 'primary')] } });
    };
    if (ctx.params.start) step(0); else index();
  },
};
