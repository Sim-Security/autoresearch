// Academy: the learning library on the tablet. It reads sim.knowledge (topics, quizzes, glossary) and never writes content.
//   open:  sim.ui.apps.open('academy', { topic:'trade-hvac' } | { kind:'safety' } | { diagram:'cpm' } | { tab:'today|library|story|diagrams|words' } | { search:'float' } | { stage:'structure' })
//   other modules: sim.academy.search(q), .define(word), .mastery(topicId), .openTopic(id), .due(), .link(text)
// Saved under state 'apps.academy': cards {quizId:[box, dueDay, seen, right]}, words (same shape), units {role: {n: score}}, story {at, asks:{stage:0|1}}, dg {id:1}, last [topicIds]
import { LEVELS, ROLES } from '../config.js';
import { CSS } from './academy_css.js';
import { DIAGRAMS, diagramById, diagramsFor, diagramQuizzes, topicOf, thumb, figure } from './academy_diagrams.js';
import { SHELVES, shelfOf, groupsOf, numberSheets, createIndex, createLinker, keyWords, stem, fold, answerCard, isDue, dayOf, reviewDeck, masteryOf, LEVEL, WAIT } from './academy_learn.js';
import { STAGES, NOW_STAGES, PATHS, buildingArt } from './academy_story.js';

const NAV = [['today', 'Today'], ['library', 'Library'], ['story', 'The build'], ['diagrams', 'Diagrams'], ['words', 'Words']];
const DG_GROUPS = [['schedule', 'Time'], ['documents', 'Paper'], ['cost', 'Money'], ['contracts', 'Contracts'], ['roles', 'People'], ['building', 'The building'], ['machines', 'Lifting'], ['safety', 'Safety'], ['quality', 'Quality']];
const TASKS = [
  { id: 'daily-review', title: 'Ten questions from memory', brief: 'Do today\'s review in the Academy. Questions you miss come back sooner.', roles: Object.keys(ROLES) },
  { id: 'story', title: 'How a hospital gets built', brief: 'Walk the fifteen stages from bid to warranty and make the call at each one.', roles: Object.keys(ROLES) },
  { id: 'path-check', title: 'Pass a unit on your path', brief: 'Read a unit on the path for your role, then answer its check.', roles: Object.keys(ROLES) },
  { id: 'word-sprint', title: 'Ten words of site talk', brief: 'Match ten definitions to the word people really use.', roles: Object.keys(ROLES) },
];
const plural = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`, hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
const mixed = (list, seed) => list.map((x, i) => [hash(seed + i + (x.id || x.term || x)), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const lv = (l) => (l === 'site' ? 'Outside' : l === 'all' ? 'Every level' : LEVELS[l]?.name || l);

// ---------- the service behind the app ----------
function createService(sim) {
  const kn = sim.knowledge; let c = null; const S = sim.state, get = (k, d) => S.get('apps.academy.' + k) ?? d, set = (k, v) => S.set('apps.academy.' + k, v);
  const api = {
    now: () => Date.now(), get today() { return dayOf(api.now()); },
    // Built on first use, and again if a module adds content later
    get lib() {
      const n = kn.topics.size * 1e4 + kn.glossary.size; if (c?.n === n) return c; for (const q of diagramQuizzes((id) => kn.find(id))) if (!kn.quiz.has(q.id)) kn.addQuiz(q);
      const topics = [...kn.topics.values()], byTopic = new Map(); for (const q of kn.quiz.values()) { const t = kn.find(q.topic); if (!t) continue; if (!byTopic.has(t.id)) byTopic.set(t.id, []); byTopic.get(t.id).push(q); }
      return (c = { n, topics, byTopic, no: numberSheets(topics), index: createIndex(kn), link: createLinker(kn) });
    },
    get, set, cards: () => get('cards', {}), find: (id) => kn.find(id),
    search: (q, o) => api.lib.index.search(q, o),
    define(word) { const k = fold(word), g = kn.glossary.get(String(word).toLowerCase()) || [...kn.glossary.values()].find((x) => fold(x.term) === k || (x.aka || []).some((a) => fold(a) === k)); return g || null; },
    link: (text, used, skip) => api.lib.link(text, used, skip),
    quizOf: (id) => api.lib.byTopic.get(kn.find(id)?.id) || [],
    read: (id) => !!S.get('learned')?.[id],
    mastery(id) { return masteryOf(api.quizOf(id).map((q) => q.id), api.cards(), api.read(id)); },
    markRead(id) { const t = kn.find(id); if (!t || api.read(t.id)) return false; if (sim.score?.learn) sim.score.learn(t.id); else S.set('learned', { ...(S.get('learned') || {}), [t.id]: 1 }); return true; },
    answer(q, ok, store = 'cards') { const all = get(store, {}); const card = answerCard(all[q.id], ok, api.today); set(store, { ...all, [q.id]: card }); return card; },
    path: (role) => PATHS[role] || PATHS['project-coordinator'],
    // Topics in front of the player, nearest first: the job in hand, the current unit, what was read lately
    front() { const role = S.get('role'), out = [], add = (id) => { const t = kn.find(id); if (t && !out.includes(t)) out.push(t); }; let m = null; try { m = sim.career?.currentJob?.()?.m; } catch { /* career is optional */ } (m?.learn || []).forEach(add); [...get('last', [])].reverse().slice(0, 4).forEach(add); const u = api.unitNow(role); if (u) u.topics.forEach(add); for (const x of api.path(role)) x.topics.forEach(add); return out; },
    unitNow(role = S.get('role')) { const p = api.path(role), done = get('units', {})[role || 'project-coordinator'] || {}; const i = p.findIndex((u, n) => !(done[n] >= 70)); return i < 0 ? null : { ...p[i], i }; },
    deck(max = 10) { const read = new Set(Object.keys(S.get('learned') || {})), front = api.front(), first = []; for (const t of [...front.filter((x) => read.has(x.id)), ...front.filter((x) => !read.has(x.id))]) first.push(...mixed(api.quizOf(t.id), 'd').sort((a, b) => (a.level || 1) - (b.level || 1))); return reviewDeck({ quiz: kn.quiz, cards: api.cards(), today: api.today, first, max }); },
    due() { const t = api.today; return Object.entries(api.cards()).filter(([id, x]) => kn.quiz.has(id) && isDue(x, t)).length; },
    openTopic: (id) => sim.ui.apps.open('academy', { topic: id }),
  };
  return api;
}

// ---------- the app ----------
function mount(el, { sim, params = {}, close, bar, tools }) {
  const { ui, state } = sim, { h, icon } = ui, A = sim.academy, L = A.lib, head = bar?.querySelector('h1'), region = state.get('settings.region') || 'ca';
  let stack = [], page = null, watch = null; const tap = (n = 'ui-tap') => sim.audio.play(n);
  const sheet = (title, note, ...kids) => h('section', { class: 'ac-s' }, title && h('header', null, h('h2', null, title), note && h('span', null, note)), kids);
  const squares = (id) => { const m = A.mastery(id); return h('span', { class: 'ac-lv l' + m.level, role: 'img', 'aria-label': LEVEL[m.level] }, [1, 2, 3, 4].map((i) => h('i', { class: i <= m.level ? 'on' : null }))); };
  const topicRow = (t, sub = t.summary) => h('button', { class: 'ac-row', type: 'button', data: { topic: t.id }, onClick: () => { tap(); go('topic', t.id); } }, h('em', null, L.no.get(t.id)), h('span', null, h('b', null, t.title), sub && h('small', null, sub)), squares(t.id));
  const ticks = (list) => h('div', { class: 'ac-ticks', 'aria-hidden': 'true' }, list.map((k) => h('i', { class: k || null })));

  // ----- words you can tap
  const showTerm = (g) => { tap(); const t = g.topic && A.find(g.topic); const m = ui.modal({ class: 'academy-m', title: g.term, kicker: g.group || 'Glossary', body: [h('p', { class: 'def' }, g.def), g.aka?.length > 0 && h('p', { class: 'also' }, 'You may also hear: ' + g.aka.join(', ') + '.')], actions: [t && !(stack.at(-1)?.[0] === 'topic' && stack.at(-1)[1] === t.id) && { label: `Read: ${t.title}`, icon: 'book', onClick: () => go('topic', t.id) }, { label: 'Got it', kind: 'primary' }].filter(Boolean) }); return m; };
  const rich = (text, used, skip) => A.link(String(text), used, skip).map((x) => (typeof x === 'string' ? x : h('span', { class: 'ac-term', role: 'button', tabindex: '0', data: { term: x.term.term }, onClick: () => showTerm(x.term), onKeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showTerm(x.term); } } }, x.text)));
  const marked = (text, ks) => { if (!ks.length) return text; const out = []; for (const w of String(text).split(/([A-Za-z0-9]+)/)) out.push(/^[A-Za-z0-9]/.test(w) && ks.some((k) => stem(fold(w)) === k || (k.length > 1 && fold(w).startsWith(k))) ? h('mark', null, w) : w); return out; };

  // ----- questions
  // One question on paper. done(ok) runs after the answer; `more` are extra buttons under the reason.
  function question(q, { kicker, onAnswer, more, options = q.options, answer = q.answer }) {
    const box = h('div', { class: 'ac-q', data: { quiz: q.id || '' } }, kicker && h('div', { class: 'k' }, kicker), h('h2', null, String(q.q).replace(/ \/\/ /g, '\n'))), list = h('div', { class: 'ac-opts' });
    options.forEach((t, i) => list.append(h('button', { class: 'ac-opt', type: 'button', data: { i: String(i), ok: i === answer ? '1' : '0' }, onClick: () => {
      const ok = i === answer; [...list.children].forEach((b, j) => { b.disabled = true; b.classList.add(j === answer ? 'y' : j === i ? 'n' : 'z'); b.firstChild.replaceChildren(...(j === answer ? [icon('check', 16)] : j === i ? [icon('x', 16)] : [])); }); tap(ok ? 'ui-good' : 'ui-bad');
      const go2 = onAnswer?.(ok, i); const why = h('div', { class: 'ac-why ' + (ok ? 'y' : 'n'), role: 'status' }, h('b', null, ok ? 'Right' : 'Not quite'), q.why || null, go2?.note && h('p', { style: { marginTop: '6px', color: 'var(--ink-2)', fontSize: '15px' } }, go2.note)); box.append(why); const bs = (typeof more === 'function' ? more(ok) : more) || []; if (bs.filter(Boolean).length) box.append(h('div', { class: 'ac-go' }, bs)); requestAnimationFrame(() => box.lastElementChild?.scrollIntoView({ block: 'nearest', behavior: 'auto' }));
    } }, h('i'), h('span', null, t)))); box.append(list); return box;
  }
  const comesBack = (card) => (card[0] === 0 ? 'This one comes back today, then again tomorrow.' : `You will see this again in ${plural(Math.max(1, card[1] - A.today), 'day')}.`);
  // A run of questions. Missed ones come round once more at the end, because the second try is where the learning is.
  function run({ title, ids, list, store = 'cards', task, onDone, again }) {
    const qs = list || ids.map((i) => sim.knowledge.quiz.get(i)).filter(Boolean), n = qs.length, res = qs.map(() => ''), queue = qs.map((q, i) => ({ q, i })), missed = []; let at = 0;
    const draw = () => {
      const cur = queue[at]; if (!cur) return finish(); const retry = cur.i < 0, t = A.find(cur.q.topic), last = () => at + 1 >= queue.length;
      const next = h('button', { class: 'btn btn-primary', type: 'button', data: { act: 'next' }, onClick: () => { tap(); at++; draw(); } }, 'Next');
      const box = question(cur.q, { kicker: retry ? 'One you missed. Try it again.' : [t?.title, `${at + 1} of ${n}`].filter(Boolean).join(', '), onAnswer: (ok) => { const c = A.answer(cur.q, ok, store); if (!retry) { res[cur.i] = ok ? 'y' : 'n'; if (!ok) { missed.push(cur.q); queue.push({ q: cur.q, i: -1 }); } } bar2.replaceChildren(...ticks(res.map((r, j) => r || (j === at + 1 ? 'c' : ''))).children); if (last()) next.textContent = 'See how you did'; return { note: comesBack(c) }; }, more: () => [t && store === 'cards' && h('button', { class: 'btn', type: 'button', onClick: () => peek(t) }, icon('book', 18), 'Read the page'), next] });
      const bar2 = ticks(res.map((r, j) => r || (j === at ? 'c' : ''))); put(h('div', { class: 'ac read' }, bar2, box), true);
    };
    const finish = () => {
      const right = res.filter((x) => x === 'y').length, score = n ? Math.round(right / n * 100) : 0; onDone?.(score, right); if (task) ui.apps.completeTask('academy', task, score, { right, of: n }); tap(score >= 70 ? 'ui-good' : 'ui-tap');
      const topics = [...new Set(missed.map((q) => A.find(q.topic)).filter(Boolean))];
      put(h('div', { class: 'ac read' }, ticks(res), h('div', { class: 'ac-q ac-res' }, h('div', { class: 'k' }, title), h('div', { class: 'big' }, `${right} of ${n}`), h('p', null, score === 100 ? 'All of them. They come back later and further apart each time, so you keep them.' : score >= 70 ? 'Solid. The ones you missed come back first.' : 'Now you know what to read. Missing a question and then reading the answer is the fastest way to learn it.'), h('div', { class: 'ac-go', style: { width: '100%' } }, again && h('button', { class: 'btn', type: 'button', onClick: () => { tap(); again(); } }, icon('refresh', 18), 'Again'), h('button', { class: 'btn btn-primary', type: 'button', data: { act: 'done' }, onClick: () => { tap(); back(); } }, 'Done'))), topics.length > 0 && store === 'cards' && sheet('Read these', null, topics.map((t) => topicRow(t)))), true);
    };
    draw();
  }
  // Look at a page without losing the place in a quiz
  const peek = (t) => { tap(); const used = new Set(); ui.modal({ class: 'academy-m', title: t.title, kicker: `${L.no.get(t.id)} ${shelfOf(t.kind).name}`, wide: true, tall: true, body: h('div', { class: 'app-academy' }, h('div', { class: 'ac-body', style: { border: 0, padding: 0 } }, h('p', null, h('b', null, t.summary)), blocks(t, used))), actions: [{ label: 'Back to the question', kind: 'primary' }] }); A.markRead(t.id); };

  // ----- topic page
  function blocks(t, used) {
    const skip = (g) => fold(g.term) === fold(t.title), R = (x) => rich(x, used, skip);
    return (t.body || []).map((b) => [b.h && h('h3', null, b.h), b.p && h('p', null, R(b.p)), b.list && h('ul', null, b.list.map((x) => h('li', null, R(x)))), b.steps && h('ol', null, b.steps.map((x) => h('li', null, R(x)))), b.table && h('div', { class: 'ac-tw' }, h('table', { class: 'ac-t' + (b.table.cols?.length === 2 ? ' k' : '') }, b.table.cols && h('thead', null, h('tr', null, b.table.cols.map((c) => h('th', null, c)))), h('tbody', null, (b.table.rows || []).map((r) => h('tr', null, r.map((c, i) => h('td', null, i ? R(String(c)) : String(c))))))))]);
  }
  const see = (name, at, id) => { tap(); close(); if (sim.map?.walkTo) sim.map.walkTo({ name, at, id }); else { sim.bus.emit('map:waypoint', { at, label: name, id: id || null }); ui.toast('Follow the blue marker.', { title: 'Walk to ' + name, icon: 'target' }); } };
  function diagram(d, o = {}) { return h('section', { class: 'ac-dg' }, h('header', null, h('h2', null, d.title), h('p', null, d.sub)), figure(d, { region, onTry: () => usedDg(d), onPart: () => usedDg(d) }), o.after); }
  const usedDg = (d) => { const g = A.get('dg', {}); if (!g[d.id]) A.set('dg', { ...g, [d.id]: 1 }); };
  const PAGES = {
    topic(id) {
      const t = A.find(id); if (!t) return h('div', { class: 'ac read' }, ui.empty({ icon: 'book', title: 'That page is not in the library yet', text: 'Search for the word instead.', action: h('button', { class: 'btn btn-primary', type: 'button', onClick: () => go('library') }, 'Open the library') }));
      const shelf = shelfOf(t.kind), used = new Set(), qs = A.quizOf(t.id), all = diagramsFor(t, A.find), home = all.find((d) => topicOf(d, A.find) === t) || (all.length && !t.body?.length ? all[0] : null), dgs = all.filter((d) => d !== home), m = A.mastery(t.id), same = groupsOf(t.kind, L.topics.filter((x) => x.kind === t.kind)).flatMap((g) => g.topics), next = same[same.indexOf(t) + 1];
      const lastSeen = A.get('last', []); if (lastSeen.at(-1) !== t.id) A.set('last', [...lastSeen.filter((x) => x !== t.id), t.id].slice(-12));
      const acts = h('div', { class: 'ac-act' }, t.seeAt && h('button', { class: 'btn btn-go', type: 'button', data: { act: 'see' }, onClick: () => see(t.title, t.seeAt, t.id) }, icon('pin', 20), 'See it on site'), qs.length > 0 && h('button', { class: 'btn btn-plain', type: 'button', data: { act: 'quiz' }, onClick: () => { tap(); go('quiz', { title: t.title, ids: mixed(qs, 't' + A.today).slice(0, 8).map((q) => q.id) }); } }, icon('help', 20), 'Test yourself'), ui.apps.get('mentor') && h('button', { class: 'btn btn-plain', type: 'button', data: { act: 'mentor' }, onClick: () => { tap(); ui.apps.open('mentor', { topic: t.id }); } }, icon('chat', 20), 'Ask a mentor'));
      const end = h('div', { class: 'ac-end' }, h('p', null, A.read(t.id) ? 'You have read this page.' : 'End of the page.'), next && h('button', { class: 'btn', type: 'button', onClick: () => { tap(); swap('topic', next.id); } }, 'Next: ' + next.title, icon('right', 18)));
      const one = mixed(qs, 'one' + A.today).sort((a, b) => (A.cards()[a.id]?.[0] || 0) - (A.cards()[b.id]?.[0] || 0))[0];
      page = h('div', { class: 'ac read' }, ui.titleBlock({ title: t.title, sub: t.summary, no: L.no.get(t.id), cells: [{ k: 'Shelf', v: shelf.name }, t.levels?.length && { k: 'On this site', v: t.levels.map(lv).join(', ') }, { k: 'You', v: LEVEL[m.level], kind: m.level === 4 ? 'green' : null }].filter(Boolean) }), acts, home && diagram(home),
        h('div', { class: 'ac-body' }, blocks(t, used)), dgs.slice(0, home ? 2 : 1).map((d) => diagram(d)), t.watchFor?.length > 0 && h('div', { class: 'ac-watch' }, h('h3', null, t.watchTitle || 'Watch for'), h('ul', null, t.watchFor.map((x) => h('li', null, rich(x, used))))),
        one && h('div', null, h('h2', { style: { fontSize: '25px', margin: '4px 2px 8px' } }, 'Check yourself'), question(one, { onAnswer: (ok) => ({ note: comesBack(A.answer(one, ok)) }), more: () => qs.length > 1 && [h('button', { class: 'btn', type: 'button', onClick: () => { tap(); go('quiz', { title: t.title, ids: mixed(qs.filter((q) => q !== one), 't' + A.today).slice(0, 8).map((q) => q.id) }); } }, plural(Math.min(8, qs.length - 1), 'more question'))] })), t.relatesTo?.length > 0 && sheet('Goes with', null, t.relatesTo.map((i) => A.find(i)).filter((x, i, a) => x && x !== t && a.indexOf(x) === i).map((x) => topicRow(x))), end);
      watch?.disconnect(); watch = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { watch?.disconnect(); if (A.markRead(t.id)) end.firstChild.textContent = 'You have read this page. It now counts for your path.'; } }, { root: el }); setTimeout(() => end.isConnected && watch?.observe(end), 900); return page;
    },

    // ----- today
    today() {
      const role = state.get('role'), d = A.deck(), day = A.today, ans = A.get('day', {}), did = ans.d === day ? ans.n : 0, cards = Object.values(A.cards()), nextDue = cards.map((x) => x[1]).filter((x) => x > day).sort((a, b) => a - b)[0];
      const start = () => { tap(); go('quiz', { title: 'Today\'s review', ids: d.deck.map((q) => q.id), task: 'daily-review', onDone: () => { const w = A.get('day', {}); A.set('day', { d: A.today, n: (w.d === A.today ? w.n : 0) + d.deck.length }); } }); };
      const rest = did >= 10 && !d.due; const hero = h('section', { class: 'ac-hero' }, h('h2', null, d.due ? `${plural(d.due, 'question')} due today` : rest ? 'Done for today' : cards.length ? 'Learn something new' : 'Ten minutes a day'),
        h('p', null, d.due ? 'Answer from memory before you look. That is the part that makes it stick.' : rest ? `Good. ${nextDue ? `The next ones come back in ${plural(nextDue - day, 'day')}. ` : ''}Read a page on your path, or go and look at the real thing.` : cards.length ? `Nothing is due. Here are ${plural(d.deck.length, 'new question')} on the work in front of you.` : 'A few questions about the work in front of you. What you miss comes back the same day and again tomorrow. What you know waits longer each time.'), d.deck.length > 0 && ticks(d.deck.map((_, i) => (i < d.due ? 'y' : ''))), d.deck.length > 0 && h('button', { class: 'btn ' + (rest ? '' : 'btn-primary'), type: 'button', data: { act: 'review' }, onClick: start }, rest ? 'A few more anyway' : `Start, ${plural(d.deck.length, 'question')}`));
      const st = A.get('story', {}), sn = STAGES.findIndex((s) => s.id === st.at), si = sn < 0 ? 6 : sn, asked = Object.keys(st.asks || {}).length;
      const story = sheet('How a hospital gets built', asked ? `${asked} of ${STAGES.length} calls made` : 'From bid to warranty', h('button', { type: 'button', data: { act: 'story' }, style: { display: 'block', width: '100%', borderTop: '2px solid var(--ink)' }, onClick: () => { tap(); go('story'); }, 'aria-label': 'Open the guided build' }, h('div', { html: buildingArt(si) }), h('div', { class: 'ac-row', style: { gridTemplateColumns: '34px 1fr 22px', borderTop: '1px solid var(--line)' } }, h('em', { style: { fontSize: '30px', color: 'var(--ink)' } }, si + 1), h('span', null, h('b', null, STAGES[si].t), h('small', null, sn < 0 ? 'Where this job stands today' : 'Where you stopped')), icon('right', 22))));
      const seen = A.get('dg', {}), pick = [...DIAGRAMS.filter((x) => !seen[x.id]), ...DIAGRAMS].slice(0, 4); const dgs = sheet('Try a working diagram', `${DIAGRAMS.length} of them`, h('div', { class: 'ac-grid', style: { gridTemplateColumns: 'repeat(2,minmax(0,1fr))' } }, pick.map(dgThumb)));
      const recent = A.get('last', []).slice(-4).reverse().map(A.find).filter(Boolean);
      return h('div', { class: 'ac two' }, h('div', { class: 'ac-col' }, finder(), hero, pathSheet(role)), h('div', { class: 'ac-col' }, story, dgs, recent.length > 0 && sheet('Read lately', null, recent.map((t) => topicRow(t)))));
    },

    // ----- library
    library(q) {
      const shelves = SHELVES.map((s) => { const l = L.topics.filter((t) => t.kind === s.id); return { s, l, got: l.filter((t) => A.read(t.id)).length }; }).filter((x) => x.l.length), total = L.topics.length, got = L.topics.filter((t) => A.read(t.id)).length;
      const list = sheet('Sheet index', `${got} of ${total} read`, shelves.map(({ s, l, got }) => h('button', { class: 'ac-row ac-shelf', type: 'button', data: { shelf: s.id }, onClick: () => { tap(); go('shelf', s.id); } }, icon(s.icon, 26), h('span', null, h('b', null, s.name), h('small', null, s.what)), h('span', null, `${got} / ${l.length}`, h('u', null, h('i', { style: { width: got / l.length * 100 + '%' } })))))); list.children[1]?.style.setProperty('border-top', '2px solid var(--ink)');
      const need = L.topics.map((t) => [t, A.mastery(t.id)]).filter(([, m]) => m.level === 2).sort((a, b) => a[1].k - b[1].k).slice(0, 5).map(([t]) => t);
      return h('div', { class: 'ac two' }, h('div', { class: 'ac-col wide' }, finder(q)), h('div', { class: 'ac-col' }, list), h('div', { class: 'ac-col' }, need.length > 0 && sheet('Shaky', 'You missed questions here', need.map((t) => topicRow(t))), sheet('How the squares work', null, h('div', { class: 'ac-pad' }, h('div', { style: { display: 'grid', gap: '9px' } }, [['Read', 'You reached the end of the page.', 1], ['Learning', 'You have started on its questions.', 2], ['Solid', 'You mostly remember it after a few days.', 3], ['Mastered', 'You still know it a week later.', 4]].map(([a, b, n]) => h('div', { style: { display: 'grid', gridTemplateColumns: '24px 1fr', gap: '10px', alignItems: 'center' } }, h('span', { class: 'ac-lv l' + n }, [1, 2, 3, 4].map((i) => h('i', { class: i <= n ? 'on' : null }))), h('p', { style: { lineHeight: 1.35 } }, h('b', null, a + '. '), b))))))));
    },
    shelf(kind) { const s = shelfOf(kind), l = L.topics.filter((t) => t.kind === kind); return h('div', { class: 'ac read' }, h('section', { class: 'ac-s' }, h('header', null, h('h2', null, s.name), h('span', null, `${l.filter((t) => A.read(t.id)).length} of ${l.length} read`)), h('p', { class: 'ac-pad' }, s.what + '.'), groupsOf(kind, l).map((g, i) => [g.name ? h('h3', { class: 'ac-sub' }, g.name) : i === 0 && h('div', { style: { borderTop: '2px solid var(--ink)' } }), g.topics.map((t) => topicRow(t))]))); },
    quiz(o) { run({ ...o, again: () => swap('quiz', o) }); return page; },

    // ----- the build
    story(id) {
      const st = A.get('story', {}), want = id || st.at, i = Math.max(0, STAGES.findIndex((s) => s.id === want)), s = STAGES[i], asks = st.asks || {}; if (st.at !== s.id) A.set('story', { ...st, at: s.id });
      const hop = (n) => { tap(); swap('story', STAGES[n].id); }, dg = diagramById(s.dg), order = mixed(s.ask.options, s.id);
      const strip = h('div', { class: 'ac-strip' }, STAGES.map((x, n) => h('button', { type: 'button', class: [asks[x.id] != null && 'd', NOW_STAGES.includes(x.id) && 't'].filter(Boolean).join(' ') || null, 'aria-current': n === i ? 'step' : null, 'aria-label': `${n + 1}. ${x.t}${NOW_STAGES.includes(x.id) ? ', happening now' : ''}`, data: { stage: x.id }, onClick: () => hop(n) }, n + 1)));
      const nav = () => h('div', { class: 'ac-go' }, i > 0 && h('button', { class: 'btn', type: 'button', onClick: () => hop(i - 1) }, icon('left', 18), 'Back'), i < STAGES.length - 1 ? h('button', { class: 'btn btn-primary', type: 'button', data: { act: 'next' }, onClick: () => hop(i + 1) }, 'Next: ' + STAGES[i + 1].t, icon('right', 18)) : h('button', { class: 'btn btn-primary', type: 'button', data: { act: 'end' }, onClick: () => { tap(); go('today'); } }, 'Back to today'));
      const answered = (ok) => { const now = A.get('story', {}), a = { ...(now.asks || {}) }; if (a[s.id] == null) a[s.id] = ok ? 1 : 0; A.set('story', { ...now, asks: a }); strip.children[i].classList.add('d'); const l = Object.values(a); if (l.length === STAGES.length && !now.done) { A.set('story.done', 1); ui.apps.completeTask('academy', 'story', Math.round(l.filter(Boolean).length / l.length * 100), { right: l.filter(Boolean).length, of: l.length }); ui.toast('You have made the call at all fifteen stages.', { title: 'Bid to warranty', kind: 'good' }); } };
      const live = NOW_STAGES.includes(s.id);
      return h('div', { class: 'ac ac-build' }, h('div', { class: 'ac-art' }, h('div', { html: buildingArt(i), style: { display: 'contents' } }), strip), h('div', { class: 'ac-stage' },
        h('header', null, h('h2', null, `${i + 1}. ${s.t}`), h('p', null, s.when), s.now && h('p', { class: 'late' }, `Planned ${s.plan}. Today's forecast: ${s.now}.`), live && h('p', { style: { fontWeight: 500 } }, ui.mark('Going on right now, on 6 October 2026.'))),
        h('section', null, h('p', null, rich(s.what, new Set())), h('p', { style: { marginTop: '8px', color: 'var(--ink-2)' } }, 'Led by: ' + s.lead + '.')), h('section', { class: 'ac-you' }, h('h3', null, 'What a coordinator does now'), h('p', null, s.you)), h('section', { class: 'ac-trap' }, h('h3', null, 'Where it goes wrong'), h('p', null, s.trap)),
        h('section', null, h('h3', null, 'Before you move on'), h('ul', { class: 'ac-gate' }, s.gate.map((x) => h('li', null, x)))), h('section', null, h('h3', { style: { marginBottom: '8px' } }, 'Your call'), question({ id: 'story-' + s.id, q: s.ask.q, why: s.ask.why }, { options: order, answer: order.indexOf(s.ask.options[0]), onAnswer: answered })),
        nav(), h('div', { class: 'ac-links' }, s.see && h('button', { class: 'ac-row', type: 'button', data: { act: 'see' }, onClick: () => see(s.see.name, s.see.at, 'stage-' + s.id) }, h('em', null, icon('pin', 22)), h('span', null, h('b', null, 'See it on site'), h('small', null, 'Puts a marker on ' + s.see.name)), icon('right', 20)), dg && h('button', { class: 'ac-row', type: 'button', onClick: () => { tap(); go('diagram', dg.id); } }, h('em', null, icon('ruler', 22)), h('span', null, h('b', null, dg.title), h('small', null, 'Working diagram')), icon('right', 20)), s.topics.map(A.find).filter(Boolean).map((t) => topicRow(t)))));
    },

    // ----- diagrams
    diagrams() { const seen = A.get('dg', {}); return h('div', { class: 'ac' }, h('section', { class: 'ac-s' }, h('header', null, h('h2', null, 'Working diagrams'), h('span', null, `${DIAGRAMS.filter((d) => seen[d.id]).length} of ${DIAGRAMS.length} tried`)), h('p', { class: 'ac-pad' }, 'Slide, switch and tap the parts. Each one shows a single idea you will meet on site.'), DG_GROUPS.map(([g, name]) => { const l = DIAGRAMS.filter((d) => d.group === g); return l.length > 0 && [h('h3', { class: 'ac-sub' }, name), h('div', { class: 'ac-grid' }, l.map(dgThumb))]; }))); },
    diagram(id) {
      const d = diagramById(id); if (!d) return PAGES.diagrams(); const t = topicOf(d, A.find), next = DIAGRAMS[(DIAGRAMS.indexOf(d) + 1) % DIAGRAMS.length], qs = [...sim.knowledge.quiz.values()].filter((q) => q.diagram === d.id);
      return h('div', { class: 'ac', style: { maxWidth: '1020px' } }, diagram(d), qs.map((q) => question(q, { kicker: 'What would you say?', onAnswer: (ok) => ({ note: comesBack(A.answer(q, ok)) }) })), t && sheet('Read more', null, topicRow(t)), h('div', { class: 'ac-end' }, h('p'), h('button', { class: 'btn', type: 'button', onClick: () => { tap(); swap('diagram', next.id); } }, 'Next: ' + next.title, icon('right', 18))));
    },

    // ----- words
    words(o = {}) {
      const all = [...sim.knowledge.glossary.values()].sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' })), groups = [...new Set(all.map((g) => g.group).filter(Boolean))].sort(); let group = o.group || A.get('group', ''), q = '';
      const cards = A.get('words', {}), known = Object.values(cards).filter((x) => x[0] >= 2).length, listEl = h('div');
      const row = (g) => { const b = h('div', { class: 'ac-w', role: 'button', tabindex: '0', 'aria-expanded': 'false', data: { word: g.term } }, h('b', null, g.term), g.aka?.length > 0 && h('span', null, '  ' + g.aka.slice(0, 3).join(', '))); const flip = () => { tap(); const on = b.classList.toggle('open'); b.setAttribute('aria-expanded', String(on)); if (!on) return b.querySelectorAll('p,a').forEach((x) => x.remove()); const t = g.topic && A.find(g.topic); b.append(h('p', null, g.def)); if (t) b.append(h('a', { role: 'button', tabindex: '0', onClick: (e) => { e.stopPropagation(); tap(); go('topic', t.id); } }, 'Read: ' + t.title)); }; b.addEventListener('click', flip); b.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target === b) flip(); }); return b; };
      const draw = () => { const l = (q ? A.search(q, { live: true, kinds: ['term'], limit: 60 }).map((r) => r.g) : all).filter((g) => !group || g.group === group); let letter = ''; const kids = []; for (const g of l) { const c = /[a-z]/i.test(g.term[0]) ? g.term[0].toUpperCase() : '#'; if (!q && c !== letter) { letter = c; kids.push(h('h3', { class: 'ac-sub', data: { letter: c } }, c)); } kids.push(row(g)); } listEl.replaceChildren(...(kids.length ? kids : [h('p', { class: 'ac-pad', style: { paddingTop: '14px', borderTop: '2px solid var(--ink)' } }, 'No word like that here. Try the library search, or ask a mentor.')])); const have = new Set(kids.map((k) => k.dataset?.letter)); [...az.children].forEach((b) => { b.disabled = !have.has(b.textContent); }); };
      const az = h('div', { class: 'ac-az' }, [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'].map((c) => h('button', { type: 'button', onClick: () => { tap(); const t = listEl.querySelector(`[data-letter="${c === '#' ? '\\#' : c}"]`); if (t) el.scrollTop += t.getBoundingClientRect().top - el.getBoundingClientRect().top - 50; } }, c)));
      const sel = h('select', { class: 'ac-sel', 'aria-label': 'Group of words' }, h('option', { value: '' }, `All ${all.length} words`), groups.map((g) => h('option', { value: g, selected: g === group }, `${g} (${all.filter((x) => x.group === g).length})`))); sel.value = group; sel.addEventListener('change', () => { group = sel.value; A.set('group', group); draw(); });
      const sprint = () => { tap(); const pool = (group ? all.filter((g) => g.group === group) : all).filter((g) => g.def.length < 230), due = A.today, c = A.get('words', {}); const order = mixed(pool, 'w' + due + Object.keys(c).length).sort((a, b) => rankW(c['w-' + a.term], due) - rankW(c['w-' + b.term], due)).slice(0, 10); go('quiz', { title: 'Ten words', store: 'words', task: 'word-sprint', list: order.map((g) => wordQuiz(g, all)) }); };
      const inp = finderInput('Find a word', (v) => { q = v; draw(); }); draw();
      return h('div', { class: 'ac read' }, inp, h('section', { class: 'ac-hero' }, h('h2', null, 'Ten words of site talk'), h('p', null, known ? `You know ${plural(known, 'word')} so far. Read what it means and pick the word people say.` : 'Read what it means and pick the word people really say. Two minutes, standing in the hoist line.'), h('button', { class: 'btn btn-primary', type: 'button', data: { act: 'sprint' }, onClick: sprint }, 'Start')), h('section', { class: 'ac-s' }, h('div', { style: { padding: '12px 14px' } }, sel), az, listEl));
    },
  };
  const rankW = (c, due) => (!c ? 1 : c[1] <= due ? 0 : 2 + c[0]);
  // A definition becomes a question: hide the word itself, offer three neighbours from the same group
  function wordQuiz(g, all) { const mask = [g.term, ...(g.aka || [])].sort((a, b) => b.length - a.length).map((x) => x.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')); const q = g.def.replace(new RegExp(`(?<![A-Za-z])(${mask.join('|')})(s|es)?(?![A-Za-z])`, 'gi'), '_____'), near = mixed(all.filter((x) => x !== g && x.group === g.group && !(g.aka || []).includes(x.term) && x.topic !== g.topic), g.term), far = mixed(all.filter((x) => x !== g && x.group === g.group), g.term); const opts = [...new Set([...near, ...far])].slice(0, 3).map((x) => x.term), at = hash(g.term) % 4; opts.splice(at, 0, g.term); return { id: 'w-' + g.term, topic: g.topic, q, options: opts, answer: at, why: g.def }; }

  // ----- shared pieces
  const dgThumb = (d) => h('button', { class: 'ac-thumb', type: 'button', data: { dgm: d.id }, onClick: () => { tap(); go('diagram', d.id); } }, h('span', { html: thumb(d, region) }), h('b', null, d.title, A.get('dg', {})[d.id] && icon('check', 18)));
  function finderInput(ph, onText, value = '') { const inp = h('input', { type: 'search', placeholder: ph, 'aria-label': ph, enterkeyhint: 'search', autocomplete: 'off', spellcheck: 'false', value }), x = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Clear', onClick: () => { inp.value = ''; fire(); inp.focus(); } }, icon('x', 20)); let tm = 0; const fire = () => { x.style.display = inp.value ? '' : 'none'; onText(inp.value.trim()); }; inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(fire, 90); }); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(tm); fire(); inp.blur(); } }); x.style.display = value ? '' : 'none'; return h('div', { class: 'ac-find' }, icon('search', 22), inp, x); }
  // Search sits on Today and in the Library. Results replace what is under it, so there is no extra page to come back from.
  function finder(value = '') {
    const out = h('div', { class: 'ac-col', style: { gap: '14px' } }), wrap = h('div', { class: 'ac-col', style: { gap: '6px' } });
    const hits = (q) => {
      const host = wrap.closest('.ac'), on = q.length > 1; if (host) host.classList.toggle('finding', on); wrap.classList.toggle('on', on); for (const c of host ? [...host.querySelectorAll(':scope>.ac-col>*, :scope>.ac-col')] : []) if (!c.contains(wrap) && c !== wrap && !wrap.contains(c)) c.classList.toggle('hidden', on); tries.classList.toggle('hidden', on); if (!on) return out.replaceChildren(); A.set('q', q);
      const r = A.search(q, { live: true, limit: 60 }), top = r[0]?.s || 1, good = r.filter((x) => x.s > top * .08), topics = good.filter((x) => x.kind === 'topic').slice(0, 14), terms = good.filter((x) => x.kind === 'term').slice(0, 6), ks = keyWords(q).map(stem);
      if (!good.length) return out.replaceChildren(ui.empty({ icon: 'search', title: 'Nothing on that yet', text: 'Try one shorter word, or ask a mentor in your own words.', action: ui.apps.get('mentor') && h('button', { class: 'btn btn-primary', type: 'button', onClick: () => ui.apps.open('mentor', { ask: q }) }, 'Ask a mentor') }));
      out.replaceChildren(...[terms.length && sheet('Words', null, terms.map(({ g }, i) => h('button', { class: 'ac-w', type: 'button', data: { word: g.term }, onClick: () => showTerm(g) }, h('b', null, marked(g.term, ks)), i < 2 ? h('p', null, g.def) : h('span', null, '  ' + g.def.slice(0, 64).replace(/\s\S*$/, '') + ' ...')))), topics.length && sheet('Pages', plural(topics.length, 'page'), topics.map(({ t }) => { const row = topicRow(t); row.querySelector('b').replaceChildren(...[].concat(marked(t.title, ks))); row.querySelector('small').replaceChildren(...[].concat(marked(snippet(t, ks), ks))); return row; }))].filter(Boolean));
    };
    const tries = h('div', { class: 'ac-try' }, ['critical path', 'firestop', 'holdback', 'lift plan'].map((x) => h('button', { type: 'button', onClick: () => { tap(); const i = wrap.querySelector('input'); i.value = x; hits(x); wrap.querySelector('.icon-btn').style.display = ''; } }, x))); wrap.append(finderInput('Search every page and word', hits, value), tries, out); if (value) queueMicrotask(() => hits(value)); return wrap;
  }
  const snippet = (t, ks) => { let best = t.summary, s0 = 0; const say = (x) => { let s = 0; const own = new Set(keyWords(x).map(stem)); for (const k of ks) if (own.has(k) || [...own].some((w) => w.startsWith(k))) s++; if (s > s0) { s0 = s; best = x; } }; say(t.summary); for (const b of t.body || []) { if (b.p) for (const x of b.p.split(/(?<=[.?!]) /)) say(x); for (const x of b.list || b.steps || []) say(x); for (const r of b.table?.rows || []) say(r.join(': ')); } return best; };
  function pathSheet(role) {
    const key = PATHS[role] ? role : 'project-coordinator', all = A.get('units', {}), done = all[key] || {}, now = A.unitNow(key), units = PATHS[key]; let open = now?.i ?? -1; const ol = h('ol', { class: 'ac-units' });
    const draw = () => ol.replaceChildren(...units.map((u, i) => { const ts = u.topics.map(A.find).filter(Boolean), got = ts.filter((t) => A.read(t.id)).length, sc = done[i], on = i === open; return h('li', { class: on ? 'on' : null }, h('button', { class: 'ac-unit', type: 'button', 'aria-expanded': String(on), data: { unit: String(i) }, onClick: () => { tap(); open = on ? -1 : i; draw(); } }, h('em', null, i + 1), h('span', null, h('b', null, u.t), h('small', null, u.why)), sc >= 70 ? h('span', { class: 'ok' }, icon('check', 24)) : h('small', null, `${got} / ${ts.length}`)), on && h('div', { class: 'ac-unit-b' }, ts.map((t) => topicRow(t)), h('button', { class: 'btn ' + (got === ts.length ? 'btn-primary' : ''), type: 'button', data: { act: 'unit-check' }, onClick: () => { tap(); const pool = ts.map((t) => mixed(A.quizOf(t.id), 'u' + A.today)), ids = []; for (let k = 0; ids.length < 8 && k < 6; k++) for (const l of pool) if (l[k] && ids.length < 8) ids.push(l[k].id); go('quiz', { title: u.t, ids, task: 'path-check', onDone: (score) => { const a = A.get('units', {}); const m = { ...(a[key] || {}) }; const before = m[i] || 0; m[i] = Math.max(before, score); A.set('units', { ...a, [key]: m }); if (score >= 70 && before < 70) { sim.score?.xp?.(20, 'Passed a unit: ' + u.t); ui.toast(units[i + 1] ? 'Next unit: ' + units[i + 1].t : 'That was the last unit on this path.', { title: 'Unit passed', kind: 'good' }); } } }); } }, sc != null ? `Take the check again. Best: ${sc}%` : got === ts.length ? 'Take the check' : 'Skip ahead and take the check'))); })); draw();
    const passed = units.filter((_, i) => done[i] >= 70).length; return sheet('Your path', `${ROLES[key].name}, ${passed} of ${units.length} units`, ol);
  }

  // ----- moving around
  const TOP = { topic: 'library', shelf: 'library', quiz: null, diagram: 'diagrams' }; let tab = 'today';
  // A phone on its side is only 390 px high, so the tabs move up into the title bar
  const flat = matchMedia('(orientation:landscape) and (max-height:480px)'), place = () => { const n = nav(); el.querySelector(':scope>.ac-nav')?.remove(); tools.replaceChildren(); (flat.matches ? tools : el).prepend(n); }; flat.addEventListener('change', place);
  function put(node, top) { page = node; el.replaceChildren(node); place(); if (top) el.scrollTop = 0; return node; }
  function nav() { return h('div', { class: 'ac-nav', role: 'tablist' }, NAV.map(([id, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(id === tab), data: { tab: id }, onClick: () => { tap(); if (stack.length === 1 && stack[0][0] === id) { el.scrollTop = 0; return; } stack = []; go(id); } }, t))); }
  function show(name, arg, y = 0) { watch?.disconnect(); watch = null; const k = name in TOP ? TOP[name] : name; if (k) tab = k; if (head) head.textContent = 'Academy'; const node = (PAGES[name] || PAGES.today)(arg); if (name !== 'quiz') put(node, true); if (y) el.scrollTop = y; }
  function go(name, arg) { if (stack.length) stack.at(-1)[2] = el.scrollTop; stack.push([name, arg, 0]); if (stack.length > 30) stack.splice(1, 1); show(name, arg); }
  function swap(name, arg) { stack.pop(); stack.push([name, arg, 0]); show(name, arg); }
  function back() { stack.pop(); const p = stack.at(-1); if (!p) { stack = [['today', undefined, 0]]; show('today'); return; } show(...p); }

  const kind = params.kind && SHELVES.some((s) => s.id === params.kind) ? params.kind : null;
  if (params.topic) { stack = [['library', undefined, 0]]; go('topic', params.topic); } else if (params.diagram) { stack = [['diagrams', undefined, 0]]; go('diagram', params.diagram); } else if (kind) { stack = [['library', undefined, 0]]; go('shelf', kind); } else if (params.search) go('library', params.search); else if (params.stage) go('story', params.stage); else go(NAV.some(([id]) => id === params.tab) ? params.tab : 'today');
  return {
    go, swap, get at() { return stack.at(-1)?.slice(0, 2); }, unmount() { flat.removeEventListener('change', place); watch?.disconnect(); }, back() { if (stack.length > 1) { back(); return true; } if (stack[0]?.[0] !== 'today') { stack = [['today', undefined, 0]]; show('today'); return true; } return false; },
    startTask(id) { if (id === 'story') { stack = [['today', undefined, 0]]; go('story', A.get('story', {}).done ? undefined : STAGES.find((s) => (A.get('story', {}).asks || {})[s.id] == null)?.id); } else if (id === 'word-sprint') { stack = [['today', undefined, 0]]; go('words'); } else { stack = []; go('today'); } },
  };
}

export default {
  id: 'academy',
  init(sim) {
    if (!document.getElementById('css-academy')) document.head.append(sim.ui.h('style', { id: 'css-academy', text: CSS })); sim.academy = createService(sim);
    sim.ui.apps.register({ id: 'academy', name: 'Academy', icon: 'cap', group: 'learn', order: 1, blurb: 'Every trade, document and test on this job, with diagrams you can move', tasks: TASKS, badge: () => { const n = Object.keys(sim.academy.cards()).length ? sim.academy.due() : 0; return n; }, mount: (el, o) => mount(el, o) });
  },
};
