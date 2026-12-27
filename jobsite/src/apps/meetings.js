// Meetings: six playable meetings. Scripts in meetings_a/b.js, engine in meetings_run.js, faces in meetings_people.js, rooms in meetings_scene.js.
import { CAST, MOODS, portrait, face } from './meetings_people.js';
import { MEETINGS, createRun, clockText, verdict, whoName } from './meetings_run.js';
import { room, table } from './meetings_scene.js';
import { CSS } from './meetings_css.js';
import { addLearning } from './meetings_learn.js';
export const TASKS = MEETINGS.map((m) => ({ id: m.id, title: m.title, brief: m.brief, roles: m.roles }));
const KPI = { oac: 'team', coordination: 'schedule', preinstall: 'quality', kickoff: 'cost', difficult: 'team', closeout: 'quality' };
const WORD = { good: 'Strong', part: 'Partly', poor: 'Weak' }, MARK = { good: 'M4 13l5 5L20 6', part: 'M4 12h16', poor: 'M5 5l14 14M19 5L5 19' };
const clampMood = (v) => Math.max(-2, Math.min(2, Math.round(v)));
export default {
  id: 'meetings',
  init(sim) {
    if (!document.getElementById('css-meetings')) document.head.append(Object.assign(document.createElement('style'), { id: 'css-meetings', textContent: CSS }));
    addLearning(sim.knowledge);
    const get = (k, d) => sim.state.get('apps.meetings.' + k, d), put = (k, v) => sim.state.set('apps.meetings.' + k, v), best = (id) => get('score', {})?.[id] ?? null;
    sim.ui.apps.register({
      id: 'meetings', name: 'Meetings', icon: 'people', group: 'people', order: 20, blurb: 'Run six real meetings: say the right thing, assign the actions, read the minutes', roles: ['project-manager', 'project-coordinator', 'superintendent', 'field-coordinator', 'qaqc', 'scheduler'], tasks: TASKS,
      badge() { const role = sim.state.get('role'); return TASKS.filter((t) => best(t.id) == null && (!role || t.roles.includes(role))).length; },
      mount: (el, ctx) => mount(sim, el, ctx, { get, put, best }),
    });
  },
};

function mount(sim, el, { bar, tools }, { get, put, best }) {
  const { h, icon } = sim.ui, head = bar?.querySelector('h1'), timers = new Set(); let where = 'hub', run = null, seatEls = {}, sayEl = null, rightEl = null, stripEl = null, sceneEl = null, hubTab = 'list';
  const raw = (s, tag = 'span', cls = '') => { const e = h(tag, { class: cls }); e.innerHTML = s; return e.firstElementChild; };
  const calm = () => !!sim.state.get('settings.reducedMotion'), title = (t) => { if (head) head.textContent = t; }, wait = (ms, fn) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); }, hush = () => { for (const t of timers) clearTimeout(t); timers.clear(); };
  const mark = (k) => raw(`<svg class="mt-mark ${k}" viewBox="0 0 24 24" aria-hidden="true"><path d="${MARK[k]}"/></svg>`), btn = (label, onClick, kind = 'primary', x = {}) => h('button', { type: 'button', class: 'btn btn-' + kind, onClick, ...x }, label);
  const words = (t) => String(t).split(/(\([^)]*\))/).filter(Boolean).map((x) => x.startsWith('(') && /[.!]\)$/.test(x) ? h('i', null, x.slice(1, -1) + ' ') : x);
  const seatFace = (id, opt = {}) => raw(face(id, opt));
  const scoreTag = (id) => { const s = best(id); return s == null ? h('span', { class: 'mt-score todo' }, 'To do') : h('span', { class: 'mt-score ' + (s >= 80 ? 'good' : s >= 50 ? 'part' : 'poor'), 'aria-label': 'Best score ' + s }, s); };
  const page = (...kids) => { hush(); const pg = h('div', { class: 'mt-page' }, kids); el.replaceChildren(pg); return pg; };
  const setTools = (...k) => tools?.replaceChildren(...k);

  /* ---------- index ---------- */
  function hub(tab = hubTab) {
    hush(); where = 'hub'; run = null; title('Meetings'); setTools(); hubTab = tab; const role = sim.state.get('role');
    const list = (box) => { const mine = MEETINGS.filter((m) => m.roles.includes(role)), sorted = role ? [...mine, ...MEETINGS.filter((m) => !mine.includes(m))] : MEETINGS;
      box.append(h('p', { class: 'mt-lead' }, 'You run the meeting. Pick what you say, watch the faces, and leave with actions somebody can check.'), h('section', { class: 'mt-sheet' }, sorted.map((m) => h('button', { type: 'button', class: 'mt-row', data: { meeting: m.id }, onClick: () => brief(m.id) }, h('span', { class: 'mt-trio' }, [m.cast[1], m.cast[2], m.cast[0]].map((id) => seatFace(id, { hat: m.hats }))), h('span', null, h('h3', null, m.title), h('p', null, m.brief), h('em', null, `${m.mins} minutes, ${m.cast.length} people`)), scoreTag(m.id))))); };
    const filed = (box) => { const all = get('mins', {}) || {}, ids = MEETINGS.filter((m) => all[m.id]); box.append(...(ids.length ? ids.map((m) => minutesDoc(all[m.id], true)) : [h('p', { class: 'empty' }, 'No minutes yet. They are written while you run a meeting, and the best version is kept here.')])); };
    const guide = (box) => box.append(h('section', { class: 'mt-sheet mt-in mt-guide' }, h('h2', null, 'How to run a meeting on site'), h('ol', null, [['Before', 'Know the two or three things that must be decided. Get the numbers and dates first. Invite only people who can decide or do.'], ['The first minute', 'Say what the meeting is for and when it ends. Then start, even if somebody is late.'], ['Hard questions', 'Answer first, explain second. The number, the cause, the cost, the options.'], ['Everybody talks', 'Ask the quiet ones by name. The person who says nothing is often the one who knows why it won\'t work.'], ['"Should" is not a date', 'Ask what could stop them. Then help with that.'], ['Actions', 'One person, one result, one day. Read them back out loud before anyone leaves.'], ['Afterwards', 'Minutes within a day. Start the next meeting with the open actions.']].map(([b, t]) => h('li', null, h('b', null, b), t)))), h('section', { class: 'mt-sheet mt-in mt-guide' }, h('h2', null, 'Meetings you will sit in'), sim.ui.table([{ key: 'a', label: 'Meeting' }, { key: 'b', label: 'How often' }, { key: 'c', label: 'Who' }], [{ a: 'Daily huddle', b: 'Every morning, 10 minutes', c: 'All forepeople and the superintendent' }, { a: 'Trade coordination', b: 'Weekly', c: 'Forepeople, superintendent, coordinators' }, { a: 'Owner meeting (OAC)', b: 'Weekly or every two weeks', c: 'Owner, architect, engineers, project manager' }, { a: 'Pre-installation', b: 'Before each new type of work', c: 'The trades that touch it, quality' }, { a: 'Subtrade kick-off', b: 'Before a trade starts', c: 'Its foreperson, project manager, safety' }, { a: 'Turnover', b: 'Monthly, then weekly near the end', c: 'Hospital operations, commissioning, mechanical and electrical' }])));
    const tabs = sim.ui.tabs([{ id: 'list', label: 'Meetings', render: (b) => { hubTab = 'list'; list(b); } }, { id: 'filed', label: 'Minutes on file', render: (b) => { hubTab = 'filed'; filed(b); } }, { id: 'guide', label: 'How to run one', render: (b) => { hubTab = 'guide'; guide(b); } }], tab);
    el.replaceChildren(tabs);
  }

  /* ---------- before: read the room and your folder ---------- */
  const facts = (m) => m.folder.map(([t, list]) => [h('h3', null, t), h('ul', null, list.map((x) => h('li', null, x)))]);
  function brief(id) {
    const m = MEETINGS.find((x) => x.id === id) || MEETINGS[0]; where = 'brief'; run = null; title(m.short); setTools(); const b = best(m.id);
    const pg = page(
      h('section', { class: 'mt-sheet' }, h('div', { class: 'mt-tb' }, h('div', null, h('h2', null, m.title), h('p', null, m.when), h('p', null, m.where)), h('div', { class: 'mt-no' }, h('small', null, 'Meeting'), h('b', null, m.no), h('small', null, m.len + ' minutes'))), h('div', { class: 'mt-in' }, h('p', { class: 'mt-lead' }, m.role), h('p', null, h('b', null, 'On the agenda: '), m.agenda.map((a, i) => i ? a.charAt(0).toLowerCase() + a.slice(1) : a).join(', ') + '.'), b != null && h('p', { class: 'mt-fine' }, `Your best run so far: ${b} of 100.`))),
      h('section', { class: 'mt-sheet' }, h('div', { class: 'mt-tb' }, h('div', null, h('h2', null, 'Your notes'), h('p', null, 'Read these first. They stay one tap away during the meeting.'))), h('div', { class: 'mt-in mt-facts' }, h('div', null, facts(m)))),
      h('section', { class: 'mt-sheet' }, h('div', { class: 'mt-tb' }, h('div', null, h('h2', null, 'Who is coming, and what they want'))), h('ul', { class: 'mt-people' }, m.cast.map((c) => h('li', null, seatFace(c, { hat: m.hats }), h('div', null, h('b', null, CAST[c].name), h('small', null, `${CAST[c].job}, ${CAST[c].co}`), h('q', null, m.want[c])))))));
    el.replaceChildren(pg, h('div', { class: 'mt-foot' }, h('p', null, `About ${m.mins} minutes.`), btn(b == null ? 'Start the meeting' : 'Run it again', () => start(m))));
  }

  /* ---------- the meeting ---------- */
  function start(m) {
    const n = (get('runs', {})?.[m.id] || 0) + 1; put('runs.' + m.id, n); run = createRun(m, n * 7919 + m.id.length * 131 + 17); where = 'play'; title(m.short); hush();
    setTools(h('button', { type: 'button', class: 'mt-tool', onClick: notes }, icon('book', 20), 'Notes'));
    seatEls = {}; stripEl = h('div', { class: 'mt-strip' }); sayEl = h('div', { class: 'mt-say', 'aria-live': 'polite' }); rightEl = h('div', { class: 'mt-right' });
    const seats = m.cast.map((id, i) => { const pic = h('span', { style: { display: 'contents' } }), dot = h('i', { class: 'mt-md m0' }); const s = h('button', { type: 'button', class: 'mt-seat', style: { '--bl': (-i * 1.37) + 's' }, data: { who: id }, 'aria-label': `${CAST[id].name}, ${CAST[id].job}`, onClick: () => person(id) }, pic, h('span', { class: 'mt-tent' }, dot, CAST[id].first)); seatEls[id] = { el: s, pic, dot, mood: null }; return s; });
    sceneEl = h('div', { class: 'mt-scene' + (m.table ? '' : ' open') }, raw(room(m.set)), m.table && raw(table()), h('div', { class: 'mt-seats' }, seats));
    el.replaceChildren(h('div', { class: 'mt-play' + (calm() ? ' calm' : '') }, stripEl, h('div', { class: 'mt-left' }, sceneEl, sayEl), rightEl)); faces([]); ask();
  }
  const strip = () => { const m = run.m, item = run.node?.item ?? run.last.item, late = run.clock > run.ends + .5; stripEl.replaceChildren(h('div', { class: 'mt-ag' }, h('b', null, `${item + 1}. ${m.agenda[item]}`), h('div', { class: 'mt-seg' }, m.agenda.map((_, i) => h('i', { class: i === item ? 'on' : i < item ? 'ok' : '' })))), h('div', { class: 'mt-clock' + (late ? ' late' : '') }, h('b', null, clockText(run.clock)), h('small', null, late ? 'Over time' : 'Ends ' + clockText(run.ends)))); };
  const faces = (moved) => { for (const id in seatEls) { const s = seatEls[id], md = clampMood(run.S.moods[id]); if (s.mood !== md) { s.mood = md; s.pic.replaceChildren(raw(portrait(id, { mood: md, hat: run.m.hats }))); s.dot.className = 'mt-md m' + md; s.el.title = MOODS[md]; } s.el.querySelector('.mt-move')?.remove(); const mv = moved.find((x) => x.id === id); if (mv) { const n = Math.min(3, Math.abs(mv.by)); s.el.append(h('span', { class: 'mt-move ' + (mv.by > 0 ? 'up' : 'down'), 'aria-label': mv.by > 0 ? 'Happier' : 'Less happy' }, raw(`<svg viewBox="0 0 14 14"><path d="${mv.by > 0 ? 'M7 1l6 7H9.500v5h-5V8H1z' : 'M7 13L1 6h3.500V1h5v5H13z'}"/></svg>`), n > 1 ? n : '')); } } };
  const speak = (id, text) => {
    for (const k in seatEls) seatEls[k].el.classList.toggle('on', k === id), seatEls[k].el.classList.remove('talk'); const s = seatEls[id].el; const n = run.m.cast.length, i = run.m.cast.indexOf(id); const total = n + .62, at = (i + .81) / total * 100; sayEl.style.setProperty('--at', (n < 5 ? 50 + (at - 50) * Math.min(1, n * 116 / 390) : at) + '%');
    sayEl.replaceChildren(h('b', null, `${CAST[id].name}, ${CAST[id].job.toLowerCase().replace('hse', 'HSE').replace('mep', 'MEP').replace('vdc', 'VDC')}`), h('p', null, words(text))); sayEl.scrollTop = 0;
    if (!calm() && /[a-z]/i.test(String(text).replace(/\([^)]*\)/g, ''))) { s.classList.add('talk'); wait(Math.min(3600, 500 + text.length * 26), () => s.classList.remove('talk')); }
  };
  const right = (...kids) => { rightEl.replaceChildren(...kids.flat(5).filter(Boolean)); rightEl.scrollTop = 0; };
  function ask() { const n = run.node; faces([]); strip(); speak(n.who, n.say); ({ talk: askTalk, act: askAct, order: askOrder, sort: askSort })[n.kind](n); }
  function askTalk(n) { right(h('p', { class: 'mt-ask' }, 'What do you say?'), n.shown.map((o, i) => h('button', { type: 'button', class: 'mt-opt', data: { opt: o.i }, onClick: () => { sim.audio?.play?.('click'); after(run.choose(o)); } }, h('span', null, 'ABCDE'[i]), h('span', null, words(o.t))))); }
  function askAct(n) {
    const sel = {}, ok = btn('Put it in the minutes', () => after(run.act(sel)), 'primary', { disabled: '' }); const field = (label, key, box) => h('div', { class: 'mt-fld' }, h('b', null, label), box);
    const pick = (box, key, v) => (e) => { sel[key] = v; for (const b of box.children) { b.classList.remove('sel'); b.setAttribute('aria-pressed', 'false'); } e.currentTarget.classList.add('sel'); e.currentTarget.setAttribute('aria-pressed', 'true'); ok.toggleAttribute('disabled', !(sel.who && sel.what != null && sel.when != null)); };
    const who = h('div', { class: 'mt-faces' }); who.append(...n.people.map((id) => h('button', { type: 'button', class: 'mt-face', 'aria-pressed': 'false', data: { who: id }, onClick: pick(who, 'who', id) }, id === 'you' ? h('span', { style: { display: 'grid', placeItems: 'center', height: '52px' } }, icon('hand', 34)) : seatFace(id, { hat: run.m.hats }), id === 'you' ? 'You' : CAST[id].first)));
    const opts = (list, key) => { const box = h('div', { class: 'mt-pick' }); box.append(...list.map((x) => h('button', { type: 'button', 'aria-pressed': 'false', data: { [key]: x.i }, onClick: pick(box, key, x.i) }, x.t))); return box; };
    right(h('div', { class: 'mt-form' }, h('header', null, h('b', null, 'Action ' + (run.actions.length + 1)), h('span', null, run.m.no)), field('What', 'what', opts(n.what, 'what')), field('Who', 'who', who), field('By when', 'when', opts(n.when, 'when'))), h('div', { class: 'mt-next' }, ok));
  }
  function askOrder(n) {
    const got = [], items = n.items, box = h('div', { class: 'mt-slots' }), rest = h('div', { class: 'mt-items' }), ok = btn('That is the order', () => after(run.order(got)), 'primary', { disabled: '' });
    const draw = () => { box.replaceChildren(...items.slice(0, Math.min(items.length, got.length + 1)).map((_, i) => { const it = items.find((x) => x.id === got[i]); return it ? h('button', { type: 'button', class: 'mt-slot full', 'aria-label': `Take out ${it.t}`, onClick: () => { got.splice(i, 1); draw(); } }, h('span', null, i + 1), h('span', null, it.t)) : h('div', { class: 'mt-slot' }, h('span', null, i + 1), i === got.length ? 'Tap what comes ' + (i ? 'next' : 'first') : ''); })); rest.replaceChildren(...items.filter((x) => !got.includes(x.id)).map((x) => h('button', { type: 'button', class: 'mt-item', data: { item: x.id }, onClick: () => { got.push(x.id); sim.audio?.play?.('click'); draw(); } }, x.t, x.sub && h('small', null, x.sub)))); ok.toggleAttribute('disabled', got.length < items.length); };
    draw(); right(box, rest, h('div', { class: 'mt-next' }, ok));
  }
  function askSort(n) {
    const s = n.raw.sort, bins = s.items.map(() => null), queue = n.items.map((x) => x.i), box = h('div', { style: { display: 'grid', gap: '8px' } });
    const draw = () => { const i = queue.find((q) => bins[q] == null), left = queue.filter((q) => bins[q] == null).length; box.replaceChildren(...[i != null ? h('p', { class: 'mt-ask' }, `${left} left. Where does this one go?`) : h('p', { class: 'mt-ask' }, 'All sorted. Tap a line to change it.'), i != null && h('div', { class: 'mt-card' }, s.items[i].t), i != null && h('div', { class: 'mt-bins' }, s.bins.map((b, k) => h('button', { type: 'button', class: 'mt-bin', data: { bin: k, item: i }, onClick: () => { bins[i] = k; sim.audio?.play?.('click'); draw(); } }, b))), i == null && h('div', { class: 'mt-next' }, btn('Done', () => after(run.sort(bins)))), h('ul', { class: 'mt-done' }, queue.filter((q) => bins[q] != null).reverse().map((q) => h('li', null, h('button', { type: 'button', 'aria-label': `Change ${s.items[q].t}`, onClick: () => { bins[q] = null; draw(); } }, s.items[q].t, h('b', null, s.bins[bins[q]])))))].filter(Boolean)); };
    draw(); right(box);
  }
  function after(e) {
    hush(); const v = verdict(e.p); sim.audio?.play?.(v === 'good' ? 'good' : v === 'poor' ? 'bad' : 'click'); faces(e.moved); strip(); speak(e.by, e.react);
    const note = e.why && h('div', { class: 'mt-note' }, mark(v), h('div', null, h('b', null, WORD[v]), e.why));
    const list = e.parts ? h('ul', { class: 'mt-res' }, e.parts.map((x) => h('li', null, mark(x.ok ? 'good' : 'poor'), h('div', null, h('b', null, `${x.k}: ${x.got}`), h('small', null, x.why))))) : e.rows ? h('ul', { class: 'mt-res' }, e.rows.map((r) => h('li', null, mark(r.ok ? 'good' : 'poor'), h('div', null, h('b', null, r.t), h('small', null, (r.ok ? '' : `Better: ${e.bins[r.bin]}. `) + r.why))))) : e.answer ? h('ul', { class: 'mt-res' }, e.answer.map((id, i) => h('li', null, mark(e.got[i] === id ? 'good' : 'poor'), h('div', null, h('b', null, `${i + 1}. ${e.names[id]}`), e.got[i] !== id && h('small', null, `You had: ${e.names[e.got[i]]}`))))) : null;
    right(e.you && h('div', { class: 'mt-you' }, h('small', null, 'You said'), words(e.you)), note, list, h('div', { class: 'mt-next' }, btn(e.to === 'end' ? 'Close the meeting' : 'Continue', () => { if (run.next()) ask(); else finish(); }))); rightEl.querySelector('.btn')?.focus?.({ preventScroll: true });
  }
  const notes = () => sim.ui.modal({ title: 'Your notes', class: 'mt-modal', body: h('div', null, facts(run?.m || MEETINGS[0])), actions: [{ label: 'Back to the meeting', kind: 'primary' }] });
  const person = (id) => sim.ui.modal({ title: CAST[id].name, class: 'mt-modal', body: h('div', { class: 'mt-who' }, raw(portrait(id, { mood: clampMood(run.S.moods[id]), hat: run.m.hats })), h('dl', null, h('dt', null, 'Job'), h('dd', null, `${CAST[id].job}, ${CAST[id].co}`), h('dt', null, 'Wants'), h('dd', null, run.m.want[id]), h('dt', null, 'Right now'), h('dd', null, MOODS[clampMood(run.S.moods[id])]))), actions: [{ label: 'Back', kind: 'primary' }] });

  /* ---------- after: result, minutes, debrief ---------- */
  function minutesDoc(r, small) {
    const line = (a, k, t) => a.bad[k] ? [h('del', null, t), h('ins', null, k === 'who' ? whoName(a.fix.who) : a.fix[k])] : t;
    return h('section', { class: 'mt-sheet' }, h('div', { class: 'mt-tb' }, h('div', null, h('h2', null, small ? r.title : 'Minutes'), h('p', null, r.when.replace(/, \d\d:\d\d$/, '') + `, ${clockText(r.start)} to ${clockText(r.end)}`), h('p', null, r.where)), h('div', { class: 'mt-no' }, h('small', null, 'Number'), h('b', null, r.no), h('small', null, 'Issued same day'))), h('div', { class: 'mt-doc' },
      h('h3', null, 'Present'), h('div', { class: 'mt-at' }, h('span', null, 'You, for Kestrel Vale (chair)'), r.cast.map((c) => h('span', null, `${CAST[c].name}, ${CAST[c].co}`))),
      r.items.map((x, i) => [h('h3', null, `${i + 1}. ${x.t}`), h('ul', null, x.lines.map((l) => h('li', null, l)))]),
      h('h3', null, 'Actions'), h('table', { class: 'mt-acts' }, h('thead', null, h('tr', null, h('th', null, 'No.'), h('th', null, 'Action'), h('th', null, 'Who'), h('th', null, 'By'))), h('tbody', null, r.actions.map((a) => h('tr', null, h('td', null, a.n), h('td', null, line(a, 'what', a.what)), h('td', null, line(a, 'who', whoName(a.who))), h('td', null, line(a, 'when', a.when)))))), r.actions.some((a) => !a.ok) && h('p', { class: 'mt-fine', style: { marginTop: '8px' } }, 'Red pen: how the action should have been written.'),
      h('p', { class: 'mt-fine', style: { marginTop: '12px' } }, 'Please send corrections within three working days. After that, these minutes stand.')));
  }
  function finish() {
    hush(); where = 'end'; const m = run.m, res = run.result(), rec = run.record(), was = best(m.id), k = res.score >= 80 ? 'good' : res.score >= 50 ? 'part' : 'poor'; setTools(); title(m.short);
    if (was == null || res.score >= was) { put('score.' + m.id, Math.max(was ?? 0, res.score)); put('mins.' + m.id, JSON.parse(JSON.stringify(rec))); } if (was == null) { sim.score?.kpi?.(KPI[m.id], res.score >= 80 ? 3 : res.score >= 50 ? 1 : -2, m.title); } sim.score?.learn?.(m.topic); sim.score?.learn?.('doc-meeting-minutes'); sim.audio?.play?.(res.score >= 50 ? 'success' : 'bad'); sim.ui.apps.completeTask('meetings', m.id, res.score, { talk: Math.round(res.talk * 100), actions: Math.round(res.action * 100), over: Math.max(0, res.over) });
    const weak = run.log.filter((e) => e.p < .85), worst = weak.slice().sort((a, b) => a.p - b.p)[0], lead = res.score >= 95 ? 'Everybody leaves knowing what happens next, and they would sit down with you again.' : k === 'good' ? 'A good meeting. The debrief shows where one more sentence would have helped.' : k === 'part' ? 'You got through it. Some people left with less than they came for.' : 'People left with more questions than they had before. Read the debrief and run it again.';
    const pct = (x) => Math.round(x * 100);
    const result = (box) => box.append(h('section', { class: 'mt-sheet' }, h('div', { class: 'mt-out' }, h('div', null, h('h2', null, { good: 'Meeting closed', part: 'Meeting closed, with gaps', poor: 'Meeting closed. It shows.' }[k]), h('p', { class: 'mt-lead' }, lead)), h('div', { class: 'mt-stamp ' + k }, h('b', null, res.score), h('span', null, 'of 100'))), h('div', { class: 'mt-bars' }, [['What you said', res.talk], ['Actions', res.action], ['The room', res.room], ['Time', res.time]].map(([t, v]) => h('div', null, h('span', null, t), h('i', { style: { '--v': pct(v) + '%' } }), h('b', null, pct(v))))), res.over > 0 && h('p', { class: 'mt-fine', style: { padding: '0 12px 10px' } }, `You ran ${res.over} minutes over. Weak answers cost time, because people ask again.`),
      h('div', { class: 'mt-final' }, m.cast.map((c) => h('figure', null, raw(portrait(c, { mood: clampMood(run.S.moods[c]), hat: m.hats })), h('figcaption', null, CAST[c].first, h('small', null, MOODS[clampMood(run.S.moods[c])])))))),
    h('section', { class: 'mt-sheet' }, h('div', { class: 'mt-tb', style: { borderBottom: 0 } }, h('div', null, h('h2', null, 'What happened next'))), h('ul', { class: 'mt-after' }, res.after.map((a) => h('li', null, mark(a.good ? 'good' : 'poor'), h('div', null, h('b', null, a.when), a.what))))),
    worst && h('section', { class: 'mt-sheet mt-in' }, h('h3', null, 'If you change one thing'), h('p', null, worst.best ? ['Instead of "', worst.you.length > 90 ? worst.you.slice(0, 86).replace(/\s\S*$/, '') + '...' : worst.you, '" try:'] : worst.kind === 'act' ? 'Write the action so that one person can finish it and anyone can check it.' : 'Go back to this step: ' + worst.say), worst.best && h('p', { class: 'mt-better', style: { border: 0, padding: 0 } }, words(worst.best)), h('p', { class: 'mt-why' }, worst.best ? worst.bestWhy : worst.why || '')));
    const debrief = (box) => box.append(h('p', { class: 'mt-lead' }, weak.length ? `${weak.length} of ${run.log.length} moments could go better. They are open below.` : 'Every answer was strong. Tap a line to read why it worked.'), ...run.log.map((e) => { const kv = verdict(e.p); return h('details', { class: 'mt-deb', open: kv === 'good' ? null : '' }, h('summary', null, mark(kv), h('span', null, h('small', null, e.kind === 'talk' ? `${CAST[e.who].first}: "${short(e.say)}"` : `${m.agenda[e.item]}`), e.kind === 'talk' ? words(e.you) : e.say), raw('<svg class="mt-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>')), h('div', null, e.why && h('p', { class: 'mt-why' }, e.why), e.parts && h('ul', { class: 'mt-res' }, e.parts.map((x) => h('li', null, mark(x.ok ? 'good' : 'poor'), h('div', null, h('b', null, `${x.k}: ${x.got}`), h('small', null, x.why))))), e.answer && e.p < 1 && h('div', { class: 'mt-better' }, h('b', null, 'Right order'), e.answer.map((id) => e.names[id]).join(', then ') + '.'), e.rows && e.p < 1 && h('div', { class: 'mt-better' }, h('b', null, 'Belongs elsewhere'), e.rows.filter((r) => !r.ok).map((r) => h('p', null, `${r.t}: ${e.bins[r.bin]}.`))), e.best && h('div', { class: 'mt-better' }, h('b', null, 'Stronger'), words(e.best)))); }));
    const tabs = sim.ui.tabs([{ id: 'result', label: 'Result', render: result }, { id: 'minutes', label: 'Minutes', render: (b) => b.append(minutesDoc(rec)) }, { id: 'debrief', label: 'Debrief', badge: weak.length || null, render: debrief }]);
    el.replaceChildren(tabs, h('div', { class: 'mt-foot' }, btn('Run it again', () => brief(m.id), 'plain'), btn('All meetings', () => hub('list'))));
  }
  const short = (t) => { const s = String(t).replace(/\([^)]*\)\s*/g, ''); return s.length > 84 ? s.slice(0, 80).replace(/\s\S*$/, '') + '...' : s; };

  hub('list');
  return {
    unmount() { hush(); },
    back() { if (where === 'hub') return false; if (where === 'play') { sim.ui.confirm('Leave the meeting?', 'It is not finished, so nothing is saved.', 'Leave', 'Stay').then((y) => { if (y && where === 'play') hub('list'); }); return true; } hub('list'); return true; },
    startTask(id) { if (MEETINGS.some((m) => m.id === id)) brief(id); else hub('list'); },
    get run() { return run; },
  };
}
