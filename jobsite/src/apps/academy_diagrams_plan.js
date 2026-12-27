// Diagrams about time and money measured against time.
import { INK, INK2, INK3, LINE, RED, BLUE, GREEN, HL, PAPER, clamp } from './academy_pen.js';
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* ---------- critical path ---------- */
const NET = { A: { t: 'Frame walls', x: 4, y: 96 }, B: { t: 'Electrical', x: 129, y: 8, after: ['A'] }, C: { t: 'Plumbing', x: 129, y: 184, after: ['A'] }, D: { t: 'Inspect', x: 254, y: 96, after: ['B', 'C'] }, E: { t: 'Hang board', x: 254, y: 200, after: ['D'] } };
// Forward and backward pass. Day 0 is the morning work starts; a finish of 5 means the end of day 5.
export function pass(dur) {
  const r = {}, ids = Object.keys(NET); for (const i of ids) { const es = Math.max(0, ...(NET[i].after || []).map((q) => r[q].ef)); r[i] = { es, ef: es + dur[i], d: dur[i] }; } const end = Math.max(...ids.map((i) => r[i].ef));
  for (const i of [...ids].reverse()) { const next = ids.filter((q) => NET[q].after?.includes(i)); r[i].lf = next.length ? Math.min(...next.map((q) => r[q].ls)) : end; r[i].ls = r[i].lf - r[i].d; r[i].tf = r[i].ls - r[i].es; } r.end = end; return r;
}
const cpm = {
  id: 'cpm', title: 'Critical path network', group: 'schedule', h: 272, sub: 'Closing one stretch of wall on Level 3. The red chain sets the finish date.', topics: ['schedule-critical-path', 'schedule-cpm', 'process-scheduling', 'role-scheduler'], match: /critical[- ]path|\bcpm\b/i, state: { e: 4 },
  draw(s, p) {
    const r = pass({ A: 5, B: s.e, C: 6, D: 1, E: 5 }), W = 102, H = 64, crit = (i) => r[i].tf === 0, link = (a, b, pts) => p.arrow(pts, { c: crit(a) && crit(b) ? RED : INK2, w: crit(a) && crit(b) ? 2.8 : 1.6 });
    const node = (i) => { const { t, x, y } = NET[i], v = r[i], c = crit(i) ? RED : INK, cell = (k, cx, cy, w, val, o = {}) => p.part(k, p.r(cx, cy, w, 20, { w: 0, f: PAPER, k: 'hl' }) + p.t(cx + w / 2, cy + 15, val, { a: 'middle', s: 14, w: 700, ...o }));
      return p.r(x, y, W, H, { f: PAPER, w: 0 }) + cell('early', x, y, 34, v.es) + cell('dur', x + 34, y, 34, v.d + 'd', { f: INK2, w: 600 }) + cell('early', x + 68, y, 34, v.ef) + cell('late', x, y + 44, 34, v.ls) + cell('float', x + 34, y + 44, 34, v.tf, { f: v.tf ? GREEN : RED }) + cell('late', x + 68, y + 44, 34, v.lf) + p.t(x + W / 2, y + 37, t, { a: 'middle', s: 16, w: 600, h: true }) + p.l(x, y + 20, x + W, y + 20, { w: 1, c: INK3 }) + p.l(x, y + 44, x + W, y + 44, { w: 1, c: INK3 }) + [34, 68].map((q) => p.l(x + q, y, x + q, y + 20, { w: 1, c: INK3 }) + p.l(x + q, y + 44, x + q, y + H, { w: 1, c: INK3 })).join('') + p.r(x, y, W, H, { c, w: crit(i) ? 2.8 : 1.6 }); };
    return p.part('path', link('A', 'B', [[55, 96], [55, 40], [128, 40]]) + link('A', 'C', [[55, 160], [55, 216], [128, 216]]) + link('B', 'D', [[231, 40], [305, 40], [305, 95]]) + link('C', 'D', [[231, 216], [243, 216], [243, 128], [253, 128]]) + link('D', 'E', [[305, 160], [305, 199]])) + Object.keys(NET).map(node).join('') + p.t(4, 242, 'Finish', { s: 13, f: INK2 }) + p.t(4, 266, 'day ' + r.end, { s: 26, w: 700, h: true });
  },
  say(s) { const f = pass({ A: 5, B: s.e, C: 6, D: 1, E: 5 }), g = 6 - s.e; return g > 0 ? `Plumbing is critical.|Electrical has ${plural(g, 'day')} of float: it can slip that much and board still ends on day ${f.end}.` : g === 0 ? `Two critical paths.|Electrical and plumbing now tie. A slip in either one moves the finish.` : { k: 'bad', t: `The critical path moved.|Electrical runs the job now and plumbing has ${plural(-g, 'day')} of float. The finish slid to day ${f.end}.` }; },
  controls: [{ type: 'range', key: 'e', label: 'Electrical in the wall takes', min: 2, max: 10, fmt: (v) => plural(v, 'day') }],
  key: [
    { k: 'early', t: 'Early start and early finish', p: 'Top corners. Work left to right: start as soon as everything before it is done. Where two chains meet, the later one wins.' },
    { k: 'dur', t: 'Duration', p: 'Top middle, in working days. Ask the foreperson who will do the work. A duration nobody on site agreed to is a guess.' },
    { k: 'late', t: 'Late start and late finish', p: 'Bottom corners. Work right to left from the finish date: the latest it can happen without hurting the end.' },
    { k: 'float', t: 'Total float', p: 'Bottom middle. Late start minus early start. Zero means critical.' },
    { k: 'path', t: 'The critical path', p: 'The longest chain through the network, so the shortest time the job can take. Spend your morning walk on red work first, and on work with one or two days of float next: it is red next week.' }],
  quiz: [{ q: 'Work on the critical path finishes two days late. Work with five days of float finishes three days late. What happens to the finish date?', options: ['It moves two days', 'It moves three days', 'It moves five days', 'Nothing, the float covers both'], answer: 0, why: 'Critical work has no float, so its two days go straight to the end. The other three days fit inside five days of float.' }],
};

/* ---------- float ---------- */
const float = {
  id: 'float', title: 'Free float and total float', group: 'schedule', h: 236, sub: 'Cable tray and cable pulling run beside the critical duct work. Slide the tray late and watch what gets hit first.', topics: ['schedule-float'], match: /\bfloat\b/i, state: { d: 0 },
  draw(s, p) {
    const U = 16.4, X = (d) => 10 + d * U, y1 = 34, y2 = 88, y3 = 142, H = 30, st = s.d, tray1 = st + 4, pull = Math.max(7, tray1), pullEnd = pull + 5, fin = Math.max(16, pullEnd), late = fin - 16; let o = '';
    for (let d = 0; d <= 21; d++) o += p.l(X(d), 26, X(d), 184, { c: LINE, w: d % 5 ? .6 : 1.2 }); for (let d = 0; d <= 20; d += 5) o += p.t(X(d), 200, d === 5 ? 'day 5' : d, { s: 13, f: INK2, a: d ? 'middle' : 'start' });
    if (tray1 < 7) o += p.part('free', p.r(X(tray1), y1, X(7) - X(tray1), H, { f: '#fff3a0', c: INK3, d: '4 3', w: 1, k: 'hl' })); if (pullEnd < 16) o += p.part('total', p.r(X(pullEnd), y2, X(16) - X(pullEnd), H, { f: p.url('diag'), c: INK3, d: '4 3', w: 1 }));
    const bar = (a, b, y, t, c) => p.r(X(a), y, X(b) - X(a), H, { f: c, w: 0 }) + p.t(X(a) + 6, y + 20, t, { f: '#fff', w: 600, s: 14 });
    o += p.part('tray', bar(st, tray1, y1, 'Tray', st > 7 ? RED : BLUE)) + p.part('pull', bar(pull, pullEnd, y2, 'Pull cable', late ? RED : INK)) + p.part('crit', bar(0, 16, y3, 'Duct, pipe, insulation: critical', RED));
    o += p.arrow([[X(tray1), y1 + 15], [X(tray1) + 0, y1 + H + 6], [X(pull) - 9, y1 + H + 6], [X(pull) - 9, y2 + 15], [X(pull), y2 + 15]], { w: 1.4 });
    o += p.part('fin', p.l(X(16), 14, X(16), 184, { c: INK3, w: 1.2, d: '3 3' }) + p.p(`M${X(fin)} 8l8 8-8 8-8-8z`, { f: late ? RED : INK, w: 0 }) + (late ? p.l(X(fin), 24, X(fin), 184, { c: RED, w: 1.8 }) : '') + p.t(X(fin) - 13, 20, 'Ceilings start', { a: 'end', s: 14, w: 600 }));
    return o + p.t(10, 226, st <= 3 ? `Free float left: ${3 - st}` : 'Free float left: 0', { s: 17, w: 600, h: true, f: st > 3 ? RED : INK }) + p.t(350, 226, `Total float left: ${7 - st}`, { s: 17, w: 600, h: true, a: 'end', f: st > 7 ? RED : INK });
  },
  say(s) { const d = s.d; return d <= 3 ? { t: d ? `Nobody notices.|The tray is ${plural(d, 'day')} late and eats its own free float. Cable pulling still starts on time.` : 'All on plan.|The tray can slip three days before it bothers anyone, and seven before it moves the ceilings.', k: 'good' } : d <= 7 ? { t: `You are spending someone else\'s float.|Cable pulling starts ${plural(d - 3, 'day')} late. The ceiling date still holds, but the electrician has lost the cushion.` } : { k: 'bad', t: `The ceiling date moved ${plural(d - 7, 'day')}.|All the float is gone, so this chain is now the critical path.` }; },
  controls: [{ type: 'range', key: 'd', label: 'Tray starts late by', min: 0, max: 11, fmt: (v) => plural(v, 'day') }],
  key: [
    { k: 'tray', t: 'Cable tray', p: 'Four days of work. It could start any time in the first week.' }, { k: 'free', t: 'Free float', p: 'Days an activity can slip without moving the very next activity. This is the only float a foreperson can use without a phone call.' }, { k: 'pull', t: 'Pull cable', p: 'It waits for the tray, and also for the electrical room on day 7. That second tie is what gives the tray its free float.' },
    { k: 'total', t: 'Total float', p: 'Days an activity can slip without moving the finish. It belongs to the whole chain, not to one trade. Once the first trade uses it, it is gone for everybody after.' }, { k: 'crit', t: 'The critical chain', p: 'No float at all. Every day lost here is a day lost at the end.' }, { k: 'fin', t: 'Ceilings start', p: 'Both chains must be finished and inspected before a ceiling can close. That is what makes this date worth guarding.' }],
  quiz: [{ q: 'The tray crew says "relax, we have seven days of float". What do you check first?', options: ['Whose float it is: the chain after them needs it too', 'Nothing, seven days is plenty', 'Whether the tray is on the critical path today', 'If the tray crew can work Saturday'], answer: 0, why: 'Total float is shared by the whole chain. If the tray uses it all, cable pulling starts with none.' }],
};

/* ---------- relationship types ---------- */
const REL = {
  fs: { n: 'Finish to start', a: 'Pour the slab', b: 'Strip the forms', lag: 'days of cure', d: 3, t: (l) => `Stripping starts ${l ? plural(l, 'day') + ' after' : 'as soon as'} the pour is done.`, why: 'The common one. Use it unless you can say out loud why it is wrong.' },
  ss: { n: 'Start to start', a: 'Hang the duct', b: 'Insulate the duct', lag: 'days head start', d: 2, t: (l) => `Insulators follow ${plural(l, 'day')} behind the start of the duct crew.`, why: 'Two crews moving down the same corridor. It says nothing about the finish, so if the first crew stalls the schedule won\'t show it. Tie the finishes as well.' },
  ff: { n: 'Finish to finish', a: 'Install devices', b: 'Test each room', lag: 'days after', d: 1, t: (l) => `Testing can start early, but it can't end until ${l ? plural(l, 'day') + ' after ' : ''}the last device is in.`, why: 'For work that trails other work to the end: testing, cleaning, as-builts.' },
  sf: { n: 'Start to finish', a: 'Permanent heat', b: 'Rent the temporary heat', lag: 'days of overlap', d: 2, t: (l) => `The rental can't end until ${l ? plural(l, 'day') + ' after ' : ''}permanent heat starts.`, why: 'Rare. Mostly for handing over from something temporary to something permanent. If you see many of these in a schedule, ask why.' },
};
const relate = {
  id: 'relationship', title: 'The four schedule ties', group: 'schedule', h: 190, sub: 'A tie says which end of one activity controls which end of the next. Lag is waiting time built into the tie.', topics: ['schedule-logic', 'schedule-relationships'], match: /relationship type|logic tie|finish[- ]to[- ]start|\blag\b/i, state: { r: 'fs', l: 3 },
  draw(s, p) {
    const U = 21.4, X = (d) => 8 + d * U, q = REL[s.r], a0 = s.r === 'sf' ? 6 : 1, da = 5, db = 5, a1 = a0 + da, l = s.l, H = 32, ya = 44, yb = 130; const b0 = { fs: a1 + l, ss: a0 + l, ff: a1 + l - db, sf: a0 + l - db }[s.r], b1 = b0 + db; let o = '';
    for (let d = 0; d <= 16; d++) o += p.l(X(d), 34, X(d), 176, { c: LINE, w: d % 5 ? .6 : 1.2 }); const ax = s.r[0] === 'f' ? a1 : a0, bx = s.r[1] === 'f' ? b1 : b0;
    o += p.t(8, 20, q.n, { s: 22, w: 700, h: true }) + p.r(X(a0), ya, da * U, H, { f: INK, w: 0 }) + p.t(X(a0) + 7, ya + 21, q.a, { f: '#fff', w: 600, s: 14 }) + p.r(X(b0), yb, db * U, H, { f: PAPER, c: BLUE, w: 2 });
    const wide = q.b.length * 7 > db * U - 8; o += p.t(wide ? (b1 > 9 ? X(b1) : X(b0)) : X(b0) + 7, wide ? yb + H + 16 : yb + 21, q.b, { w: 600, s: 14, f: BLUE, a: wide && b1 > 9 ? 'end' : 'start' });
    const mid = ya + H + 28; if (l) o += p.r(Math.min(X(ax), X(bx)), mid - 9, Math.abs(X(bx) - X(ax)), 18, { f: HL, w: 0 }) + p.t(Math.max(X(ax), X(bx)) + 9, mid + 5, 'lag ' + l, { s: 14, w: 700 });
    return o + p.c(X(ax), ya + H, 4.5, { f: RED, w: 0 }) + p.arrow([[X(ax), ya + H], [X(ax), mid], [X(bx), mid], [X(bx), yb]], { c: RED, w: 2.4, head: 10 });
  },
  say(s) { return `${REL[s.r].t(s.l)}|${REL[s.r].why}`; },
  controls: [{ type: 'seg', key: 'r', label: 'Type of tie', options: [['fs', 'FS'], ['ss', 'SS'], ['ff', 'FF'], ['sf', 'SF']], onSet: (s) => { s.l = REL[s.r].d; } }, { type: 'range', key: 'l', label: 'Lag', min: 0, max: 5, fmt: (v, s) => (v ? `${v} ${v === 1 ? REL[s.r].lag.replace(/^days/, 'day') : REL[s.r].lag}` : 'none') }],
  key: [],
  quiz: [{ q: 'Commissioning a room may begin before the last thermostat is in, but can\'t end until after it. Which tie is that?', options: ['Finish to finish', 'Finish to start', 'Start to start', 'Start to finish'], answer: 0, why: 'The finish of one controls the finish of the other. Starts are free to overlap.' }],
};

/* ---------- S-curve: shaped to the project's own cost report for September 2026 ---------- */
const M_END = 34.5, NOWM = 19.9, sig = (x) => 1 / (1 + Math.exp(-.165 * (x - 19.15))), S0 = sig(0), S1 = sig(M_END), planned = (m) => clamp((sig(clamp(m, 0, M_END)) - S0) / (S1 - S0), 0, 1), lagOf = (m) => .62 * clamp((m - 9) / (NOWM - 9), 0, 1) ** 1.3, earned = (m) => planned(m - lagOf(m)), forecast = (m) => planned(M_END * (m - .62) / (M_END + .65 - .62));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], monthName = (m) => `${MON[m % 12]} ${2025 + Math.floor(m / 12)}`;
const scurve = {
  id: 's-curve', title: 'The S-curve', group: 'schedule', h: 268, sub: 'Share of the work in place, month by month, on the tower. Slow start, steep middle, slow finish.', topics: ['schedule-s-curve', 'cost-cash-flow', 'cost-forecast'], match: /s-curve|cash ?flow/i, state: { m: 20 },
  draw(s, p) {
    const X = (m) => 38 + m * 8.8, Y = (v) => 222 - v * 200, line = (f, a, b) => { let d = ''; for (let m = a; m <= b + .001; m += .5) d += `${d ? 'L' : 'M'}${X(m).toFixed(1)} ${Y(f(m)).toFixed(1)}`; return d; }; let o = '';
    for (let v = 0; v <= 1; v += .25) o += p.l(38, Y(v), 352, Y(v), { c: LINE, w: 1 }) + p.t(33, Y(v) + 5, Math.round(v * 100), { a: 'end', s: 13, f: INK2 }); o += p.t(38, 12, 'percent of the budget earned', { s: 13, f: INK2 }); for (const [m, t] of [[-.1, '2025'], [11, '2026'], [23, '2027'], [35, '2028']]) o += p.l(X(m), 222, X(m), 227, { w: 1.2 }) + p.t(X(m), 241, t, { s: 13, f: INK2, a: m < 0 ? 'start' : m > 30 ? 'end' : 'middle' });
    let e = line((m) => planned(m + 1.7), 0, M_END - 1), l = ''; for (let m = M_END; m >= 0; m -= .5) l += `L${X(m).toFixed(1)} ${Y(planned(m - 1.9)).toFixed(1)}`; o += p.part('band', p.p(e + l + 'Z', { f: '#eceeee', w: 0, k: 'hl' }));
    o += p.part('plan', p.p(line(planned, 0, M_END), { c: INK, w: 2 })) + p.part('fc', p.p(line(forecast, NOWM, M_END + .7), { c: BLUE, w: 2, d: '6 4' })) + p.part('earn', p.p(line(earned, 0, NOWM), { c: RED, w: 3.4 })) + p.l(X(NOWM), 22, X(NOWM), 222, { c: INK3, w: 1, d: '3 3' }) + p.t(X(NOWM) + 5, 216, 'data date', { s: 13, f: INK2 });
    const m = Math.min(s.m, NOWM), a = earned(m), b = planned(m), back = m - lagOf(m); o += p.part('gap', p.l(X(m), Y(b), X(m), Y(a), { c: RED, w: 3 }) + p.l(X(back), Y(a), X(m), Y(a), { c: RED, w: 3 }) + p.c(X(m), Y(a), 5.5, { f: HL, w: 2 }));
    return o + p.t(X(21.5), Y(.83), 'Planned', { s: 14, w: 600, a: 'end' }) + p.t(X(26.5), Y(.68), 'Forecast', { s: 14, w: 600, f: BLUE }) + p.t(X(8), Y(.3), 'Earned', { s: 14, w: 600, f: RED });
  },
  say(s) { const m = Math.min(s.m, NOWM), a = earned(m) * 100, b = planned(m) * 100, d = Math.round(lagOf(m) * 21); return { t: `End of ${monthName(s.m)}: ${a.toFixed(1)}% earned, ${b.toFixed(1)}% planned.|${b - a < .3 ? 'On the line.' : `The gap up and down is work not done. The gap sideways is time: about ${d} working days behind the plan.`}`, k: b - a > 1.5 ? 'bad' : '' }; },
  controls: [{ type: 'range', key: 'm', label: 'Read the curve at the end of', min: 3, max: 20, fmt: (v) => monthName(v) }],
  key: [
    { k: 'plan', t: 'Planned', p: 'Budget spread over the baseline schedule. Flat at the start (mobilising), steep in the middle (every trade on site), flat at the end (deficiencies and testing).' }, { k: 'earn', t: 'Earned', p: 'The budget value of work you can touch today. Not money spent, and not what was invoiced.' }, { k: 'gap', t: 'The two gaps', p: 'Read it both ways. Straight up shows how much work is missing. Straight across shows how long ago you should have been here. The curve counts dollars, so its days never match the critical path exactly: that says 11 days late.' },
    { k: 'fc', t: 'Forecast', p: 'From the data date to the end. If the forecast is steeper than anything the job has managed so far, someone is hoping.' }, { k: 'band', t: 'The early and late band', p: 'The same work, all started early or all started late. A healthy job stays inside it. On the late edge there is no float left.' }],
  quiz: [{ q: 'The earned curve sits below the planned curve. What does the horizontal gap between them tell you?', options: ['How far behind in time the job is', 'How far over budget the job is up to today', 'How much contingency is left', 'How much the owner owes'], answer: 0, why: 'Across is time, up is work. Over budget needs a third line: what the work actually cost.' }],
};

/* ---------- earned value ---------- */
const PV = 100.1, BAC = 181.1, ev = {
  id: 'earned-value', title: 'Earned value on one page', group: 'cost', h: 276, sub: 'Three numbers for the tower at the end of September 2026, in millions. Move two of them and see what the month means.', topics: ['cost-earned-value', 'schedule-earned-value'], match: /earned value/i, state: { e: 95, a: 96.6 },
  draw(s, p) {
    const Y = (v) => 222 - (v - 70) * 4.6, bx = [16, 62, 108], cpi = s.e / s.a, spi = s.e / PV; let o = p.l(8, 222, 152, 222, { w: 1.5 }); const bar = (k, i, v, c, t) => p.part(k, p.r(bx[i], Y(v), 36, 222 - Y(v), { f: c, w: 1.5, k: c === PAPER ? 'hl' : '' }) + p.t(bx[i] + 18, Y(v) - 6, v.toFixed(1), { a: 'middle', s: 15, w: 700, h: true }) + p.t(bx[i] + 18, 239, t, { a: 'middle', s: 14, w: 700 }));
    o += bar('pv', 0, PV, PAPER, 'PV') + bar('ev', 1, s.e, RED, 'EV') + bar('ac', 2, s.a, INK, 'AC') + p.t(8, 262, 'Bars start at 70', { s: 13, f: INK2 });
    const qx = 186, qy = 34, Q = 164, cx = qx + Q / 2, cy = qy + Q / 2, px = clamp(cx + (spi - 1) * 520, qx + 6, qx + Q - 6), py = clamp(cy - (cpi - 1) * 520, qy + 6, qy + Q - 6);
    o += p.part('quad', p.r(qx, qy, Q, Q, { f: PAPER, w: 1.5, k: 'hl' }) + p.r(qx, cy, Q / 2, Q / 2, { f: p.url('red'), w: 0 }) + p.l(cx, qy, cx, qy + Q, { w: 1 }) + p.l(qx, cy, qx + Q, cy, { w: 1 }) + [['late', 'under', qx + 8, qy + 18], ['early', 'under', cx + 8, qy + 18], ['late', 'over', qx + 8, qy + Q - 26], ['early', 'over', cx + 8, qy + Q - 26]].map(([a, b, x, y]) => p.tl(x, y, [a, b + ' cost'], { s: 13, f: INK2, lh: 15 })).join(''));
    return o + p.t(qx, 22, 'CPI up, SPI across', { s: 13, f: INK2 }) + p.c(px, py, 8, { f: HL, w: 2.4 }) + p.t(qx, 224, 'CPI', { s: 14, f: INK2 }) + p.t(qx + 30, 225, cpi.toFixed(2), { s: 24, w: 700, h: true, f: cpi < .995 ? RED : INK }) + p.t(qx + 86, 224, 'SPI', { s: 14, f: INK2 }) + p.t(qx + 114, 225, spi.toFixed(2), { s: 24, w: 700, h: true, f: spi < .995 ? RED : INK }) + p.t(qx, 256, (BAC / cpi).toFixed(0) === BAC.toFixed(0) ? `Ends near $${BAC.toFixed(0)}M, as planned` : `Ends near $${(BAC / cpi).toFixed(0)}M, not $${BAC.toFixed(0)}M`, { s: 13, w: 600 });
  },
  say(s) { const c = s.e / s.a, q = s.e / PV, C = c < .995, Q = q < .995; return { k: C || Q ? 'bad' : 'good', t: `${C && Q ? 'Behind, and costing more.' : C ? 'On time, but paying for it.' : Q ? 'Behind, but not over cost.' : 'Ahead on both.'}|Each dollar spent bought ${Math.round(c * 100)} cents of planned work, and ${Math.round(q * 100)}% of the work due by now is in place.` }; },
  controls: [{ type: 'range', key: 'e', label: 'Work in place (EV)', min: 82, max: 112, step: .5, fmt: (v) => `$${v.toFixed(1)}M` }, { type: 'range', key: 'a', label: 'Cost of that work (AC)', min: 82, max: 112, step: .2, fmt: (v) => `$${v.toFixed(1)}M` }],
  key: [
    { k: 'pv', n: 'P', t: 'PV, planned value', p: 'Budget of the work the baseline said would be done by now.' }, { k: 'ev', n: 'E', t: 'EV, earned value', p: 'Budget of the work really in place. Get it by walking the floors, not from invoices.' }, { k: 'ac', n: 'A', t: 'AC, actual cost', p: 'What that same work cost, including invoices that haven\'t arrived yet.' },
    { k: 'quad', n: 'Q', t: 'CPI and SPI', p: ['CPI is EV divided by AC. SPI is EV divided by PV. Under 1.00 is bad for both.', 'SPI does not know the critical path. You can earn plenty of dollars on easy work while the job slips, so always read it beside the float.'] }],
  quiz: [{ q: 'EV is $95M, PV is $100M, AC is $97M. What is the job telling you?', options: ['Behind schedule and over cost', 'Behind schedule and under cost', 'Ahead of schedule and over cost', 'Ahead of schedule and under cost'], answer: 0, why: 'SPI is 95/100 = 0.95 and CPI is 95/97 = 0.98. Both are under 1.00.' }],
};

/* ---------- takt ---------- */
const CARS = [['O', 'Overhead', INK, '#fff'], ['F', 'Framing', '#c9cdcf', INK], ['W', 'In the wall', BLUE, '#fff'], ['I', 'Inspect', HL, INK], ['B', 'Board', PAPER, INK], ['P', 'Paint', GREEN, '#fff']], ZN = 5;
export function takt(slip) { const at = {}; for (let z = 0; z < ZN; z++) CARS.forEach((c, i) => { const plan = z + i, late = i > 4 ? z >= 1 : i === 4 && z >= 1; at[z + ':' + i] = { from: plan + (late ? slip : 0) }; }); return at; }
const taktD = {
  id: 'takt', title: 'The takt train', group: 'schedule', h: 278, sub: 'Six crews move through five zones, one zone each per beat. No crew stacks on another, and no zone sits empty.', topics: ['process-takt', 'schedule-takt'], match: /\btakt\b/i, state: { slip: 0 },
  draw(s, p) {
    const C = 23.6, R = 34, x0 = 50, y0 = 30, at = takt(s.slip); let o = p.t(x0, 16, 'Beat, 5 days each', { s: 13, f: INK2 }); for (let c = 0; c <= 13; c++) o += p.l(x0 + c * C, y0, x0 + c * C, y0 + ZN * R, { c: LINE, w: 1 }); for (let z = 0; z <= ZN; z++) o += p.l(x0, y0 + z * R, x0 + 13 * C, y0 + z * R, { c: LINE, w: 1 });
    for (let z = 0; z < ZN; z++) { o += p.t(6, y0 + z * R + 22, 'Zone ' + (z + 1), { s: 13, w: 600 }); if (s.slip && z >= 1) { const a = z + 4; o += p.part('gap', p.r(x0 + a * C, y0 + z * R + 3, s.slip * C, R - 6, { f: p.url('red'), c: RED, w: 1 })); } CARS.forEach(([L, , f, tc], i) => { const v = at[z + ':' + i], x = x0 + v.from * C; o += p.part('c' + i, p.r(x + 1.5, y0 + z * R + 3, C - 3, R - 6, { f, w: 1.4, k: f === PAPER ? 'hl' : '' }) + p.t(x + C / 2, y0 + z * R + 22, L, { a: 'middle', s: 14, w: 700, f: tc })); }); }
    const end = ZN + 5 + s.slip, ex = x0 + end * C; o += p.l(x0 + 10 * C, y0 - 4, x0 + 10 * C, y0 + ZN * R + 10, { w: 1.6, d: '4 3' }) + (s.slip ? p.l(ex, y0 - 4, ex, y0 + ZN * R + 10, { w: 2.4, c: RED }) : ''); for (let c = 0; c < 13; c += 1) o += p.t(x0 + c * C + C / 2, y0 + ZN * R + 16, c + 1, { a: 'middle', s: 13, f: INK2 });
    return o + CARS.map(([L, t, f, tc], i) => { const x = 8 + (i % 3) * 118, y = 244 + Math.floor(i / 3) * 25; return p.part('c' + i, p.r(x, y - 13, 18, 18, { f, w: 1.4, k: f === PAPER ? 'hl' : '' }) + p.t(x + 9, y + 1, L, { a: 'middle', s: 13, w: 700, f: tc }) + p.t(x + 24, y + 1, t, { s: 14 })); }).join('');
  },
  say(s) { return s.slip ? { k: 'bad', t: `One crew slips ${plural(s.slip, 'beat')}, everybody behind it waits.|The board crew stalls in Zone 2 and the painters stand still. The train arrives ${s.slip * 5} working days late.` } : { k: 'good', t: 'The train is running.|Five zones plus six crews, less one, is 10 beats. The painters know today which morning they start in Zone 5.' }; },
  controls: [{ type: 'range', key: 'slip', label: 'Board crew falls behind by', min: 0, max: 3, fmt: (v) => (v ? plural(v, 'beat') : 'nothing') }],
  key: (s) => [{ k: 'c4', n: 'B', t: 'A wagon', p: 'One crew with everything it does in a zone, sized to fit one beat. Work that does not fit is split or given more people. Work that is too light is joined to a neighbour.' }, { k: 'c3', n: 'I', t: 'Inspection rides the train', p: 'Give the inspection its own wagon. Hidden work that waits for a stamp is the usual reason board stalls.' }, s.slip > 0 && { k: 'gap', n: '!', t: 'The hole', p: 'A zone with nobody in it, or a crew with nowhere to go. Trains keep small buffers of time or a spare zone so one bad day does not travel.' }].filter(Boolean),
  quiz: [{ q: 'Eight zones, six wagons, a beat of four days. How long does the train take?', options: ['52 days', '192 days', '56 days', '32 days'], answer: 0, why: 'Zones plus wagons less one: 8 + 6 - 1 = 13 beats. 13 x 4 = 52 working days.' }],
};

/* ---------- planning horizons ---------- */
const HZ = [['master', 'Master schedule', 'the whole job', 'Grace, monthly'], ['phase', 'Pull plan', 'one phase, 3 months', 'Forepersons, on the wall'], ['six', 'Make-ready', 'next 6 weeks', 'Noor and Mateo, weekly'], ['week', 'Weekly work plan', 'next week, by day', 'Forepersons, Thursday'], ['day', 'Daily huddle', 'today', 'Everybody, 07:00']];
const horizon = {
  id: 'horizons', title: 'From master schedule to this morning', group: 'schedule', h: 306, sub: 'Five plans, each zoomed further in. Work only moves down when nothing stands in its way.', topics: ['schedule-lookahead', 'process-pull-planning', 'process-last-planner', 'schedule-weekly-plan'], match: /look-?ahead|pull plan|weekly work plan|last planner/i,
  draw(s, p) {
    return HZ.map(([k, t, span, who], i) => { const y = 6 + i * 60, w = 350 - i * 34, x = 5 + i * 17; const next = i < 4 ? p.p(`M${x} ${y + 46}L${x + 17} ${y + 60}M${x + w} ${y + 46}L${x + w - 17} ${y + 60}`, { c: INK3, w: 1.2, d: '3 3' }) : ''; return next + p.part(k, p.r(x, y, w, 46, { f: i === 4 ? INK : PAPER, w: 1.8, k: i === 4 ? '' : 'hl' }) + p.t(180, y + 20, t, { a: 'middle', s: 18, w: 700, h: true, f: i === 4 ? '#fff' : INK }) + p.t(180, y + 37, i < 3 ? `${span}. ${who}` : i === 3 ? span : who, { a: 'middle', s: 13, f: i === 4 ? '#fff' : INK2 })); }).join('');
  },
  key: [
    { k: 'master', t: 'Master schedule', p: 'The contract dates and the critical path. It says what must happen and roughly when. It can\'t tell a crew where to stand tomorrow.' }, { k: 'phase', t: 'Pull plan', p: 'The trades build it backwards from a milestone, each saying what they need from the one before. You learn more in that hour than from a month of reports.' }, { k: 'six', t: 'Make-ready, six weeks out', p: 'Look at each task and ask what would stop it: a drawing, an RFI, material, an inspection, access, people. Each answer gets a name and a date. This is most of a coordinator\'s real job.' },
    { k: 'week', t: 'Weekly work plan', p: 'Promises, not wishes. Only work with nothing in its way goes on it. On Friday count the promises kept: that is percent plan complete (PPC).' }, { k: 'day', t: 'Daily huddle', p: 'Ten minutes standing up. Who is where, what changed overnight, what could hurt someone, who needs the hoist.' }],
  quiz: [{ q: 'A task is due in five weeks and its submittal is not approved. Where should that show up?', options: ['On the six-week make-ready list, with a name and a date', 'On next week\'s work plan', 'In the daily huddle, on the morning the crew is meant to start it', 'Nowhere until the task is late'], answer: 0, why: 'Six weeks out there is still time to fix it. On the weekly plan it is already a broken promise.' }],
};
export default [cpm, float, relate, horizon, taktD, scurve, ev];
