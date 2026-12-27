// The thinking part of the Academy, without any DOM so it can be tested in node: shelves, search, spaced repetition and mastery.
import { TRADES } from '../config.js';

// ---------- shelves: every knowledge kind gets a sheet prefix, like the sheet index of a drawing set ----------
export const SHELVES = [
  { id: 'trade', name: 'Trades', no: 'T', icon: 'wrench', what: 'Who does the work, what they need first and who follows them' },
  { id: 'process', name: 'Process', no: 'P', icon: 'layers', what: 'How the work is done, from bid to handover' },
  { id: 'role', name: 'Roles', no: 'R', icon: 'hardhat', what: 'What each person on the job is there for' },
  { id: 'machine', name: 'Machines', no: 'M', icon: 'crane', what: 'Cranes, lifts and earthmovers: what they do and how they hurt people' },
  { id: 'document', name: 'Documents', no: 'D', icon: 'doc', what: 'RFIs, submittals, drawings, logs and claims' },
  { id: 'schedule', name: 'Schedule', no: 'S', icon: 'gantt', what: 'Logic, float, look-aheads and recovery' },
  { id: 'safety', name: 'Safety', no: 'HS', icon: 'shield', what: 'What hurts people and what stops it' },
  { id: 'quality', name: 'Quality', no: 'Q', icon: 'check', what: 'Checks, tests and hold points' },
  { id: 'cost', name: 'Cost', no: 'C', icon: 'money', what: 'Budgets, forecasts, changes and claims for payment' },
  { id: 'contract', name: 'Contracts', no: 'K', icon: 'stamp', what: 'Who owes what to whom, and by when' },
  { id: 'system', name: 'Hospital systems', no: 'H', icon: 'air', what: 'Air, gas, power and the outside wall' },
];
const G = (name, ...ids) => ({ name, ids });
// Order inside the big shelves follows the building, not the alphabet
const GROUPS = {
  trade: [G('Ground', 'survey', 'earthworks', 'piling-shoring', 'site-utilities'), G('Structure', 'formwork', 'rebar', 'concrete', 'structural-steel', 'fireproofing'), G('Outside skin', 'masonry', 'waterproofing', 'roofing', 'curtain-wall'), G('Pipe, air and power', 'plumbing', 'hvac', 'pipefitting', 'insulation', 'sprinkler', 'medical-gas', 'electrical', 'low-voltage', 'controls'), G('Inside', 'steel-studs', 'drywall', 'firestopping', 'painting', 'ceilings', 'flooring', 'millwork', 'doors'), G('Hospital and lifts', 'medical-equipment', 'elevators', 'commissioning'), G('Site support', 'crane-rigging', 'hoist', 'scaffold', 'labour'), G('Who runs it', 'gc', 'consultant', 'owner')].map((g) => ({ ...g, ids: g.ids.map((i) => 'trade-' + i) })),
  process: [
    G('Win the job and get ready', 'process-pursuit', 'process-preconstruction', 'process-buyout', 'process-procurement', 'process-permits', 'process-mobilisation', 'process-logistics', 'process-temporary-services', 'process-org-chart'),
    G('Ground and structure', 'process-layout', 'process-excavation', 'process-foundations', 'process-concrete-pour', 'process-curing', 'process-reshoring', 'process-climbing-core', 'process-sleeves', 'process-coring', 'process-steel-erection', 'process-plumbing-the-frame', 'process-metal-deck'),
    G('Fit-out', 'process-mep-coordination', 'process-prefabrication', 'process-in-wall-rough-in', 'process-board-to-paint', 'process-finishes', 'process-protection', 'process-material-handling', 'process-equipment-install', 'process-nitrogen-purge', 'process-shutdown'),
    G('Test and hand over', 'process-flushing', 'process-balancing', 'process-commissioning', 'process-occupancy', 'process-closeout', 'process-meeting-turnover', 'process-warranty'),
    G('Models and layout', 'process-bim-vdc', 'process-clash-resolution', 'process-model-and-field', 'process-model-options', 'process-laser-scanning', 'process-robotic-layout'),
    G('Meetings and mail', 'process-meetings', 'process-meeting-oac', 'process-meeting-coordination', 'process-meeting-preinstall', 'process-meeting-kickoff', 'process-email-triage', 'process-payment-fraud'),
    G('People and place', 'process-first-week', 'process-career-paths', 'process-labour-relations', 'process-respect-on-site', 'process-meeting-deescalation', 'process-environmental', 'process-leed')],
};
export const groupsOf = (kind, topics) => { const by = new Map(topics.map((t) => [t.id, t])), out = (GROUPS[kind] || []).map((g) => ({ name: g.name, topics: g.ids.map((i) => by.get(i)).filter(Boolean) })).filter((g) => g.topics.length), used = new Set(out.flatMap((g) => g.topics.map((t) => t.id))), rest = topics.filter((t) => !used.has(t.id)); if (rest.length) out.push({ name: out.length ? 'More' : null, topics: rest }); return out; };
export const shelfOf = (id) => SHELVES.find((s) => s.id === id) || { id, name: id, no: 'X', icon: 'doc', what: '' };
// Sheet numbers follow the shelf order, so a topic keeps its number as long as nothing before it is added
export function numberSheets(topics) { const out = new Map(); for (const s of new Set([...SHELVES.map((x) => x.id), ...topics.map((t) => t.kind)])) { let n = 0; for (const g of groupsOf(s, topics.filter((t) => t.kind === s))) for (const t of g.topics) out.set(t.id, `${shelfOf(s).no}-${String(++n).padStart(2, '0')}`); } return out; }
export const tradeName = (k) => TRADES[k] || k;

// ---------- search ----------
const STOP = new Set('a about an and any are as at be been but by can could did do does each explain for from get give go had has have how i if in into is it its job just like many make me mean means more much my need of on one or our out please say she he should so some tell than that the their them then there these they thing this to us use was we were what when where which who whom why will with work would you your difference between actually really site'.split(' '));
export const fold = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2019']/g, '');
const SAME = { __proto__: null, labor: 'labour', color: 'colour', mobilization: 'mobilisation', program: 'programme', utilization: 'utilisation', retainage: 'holdback', sub: 'subcontractor', subs: 'subcontractor', forman: 'foreperson', foreman: 'foreperson', foremen: 'foreperson', punchlist: 'punch', snag: 'punch', snags: 'punch', elevator: 'elevator', lift: 'lift', sheetrock: 'drywall', gib: 'drywall', lookahead: 'look', cpm: 'critical', nonconformance: 'ncr', nonconforming: 'ncr' };
export const stem = (w) => { w = SAME[w] || w; if (w.length > 5) w = w.replace(/(ings|ing|ied|ies|ed|es)$/, (m) => (m === 'ies' || m === 'ied' ? 'y' : '')); if (w.length > 3) w = w.replace(/([^s])s$/, '$1'); return w.length > 4 ? w.replace(/e$/, '').replace(/(.)\1$/, '$1') : w; };
export const words = (s) => fold(s).split(/[^a-z0-9]+/).filter(Boolean);
export const keyWords = (s) => { const all = words(s), k = all.filter((w) => !STOP.has(w) && (w.length > 1 || /\d/.test(w))); return k.length ? k : all; };

// The page as a list of short passages, so an answer can quote the right one instead of the whole page
const joined = (l) => l.map((x) => String(x).replace(/[.\s]+$/, '')).join('. ') + '.';
export function passages(t) {
  const out = [{ h: null, text: t.summary, w: 1.3 }];
  for (const b of t.body || []) {
    const h = b.h || null; if (b.p) out.push({ h, text: b.p }); if (b.list) out.push({ h, text: joined(b.list), list: b.list }); if (b.steps) out.push({ h, text: joined(b.steps), list: b.steps, steps: true });
    // Two columns read as question and answer, one passage a row. A wider table only makes sense whole.
    if (b.table) { const { cols = [], rows = [] } = b.table; if (cols.length === 2 || rows[0]?.length === 2) for (const r of rows) out.push({ h: String(r[0]), text: String(r[1]), w: .9 }); else out.push({ h, text: joined(rows.map((r) => r.join(', '))), table: b.table, w: .9 }); }
  }
  if (t.watchFor?.length) out.push({ h: t.watchTitle || 'Watch for', text: joined(t.watchFor), list: t.watchFor, watch: true }); return out.filter((p) => p.text);
}
export function createIndex(kn) {
  const docs = [], df = new Map();
  const add = (w, text, map) => { for (const x of words(text)) { if (STOP.has(x)) continue; const s = stem(x); map.set(s, Math.min(14, (map.get(s) || 0) + w)); } };
  for (const t of kn.topics.values()) { const m = new Map(); add(8, t.title, m); for (const a of t.aka || []) add(6, a, m); add(3, t.summary, m); add(2, t.id.replace(/-/g, ' '), m); for (const b of t.body || []) { if (b.h) add(1.5, b.h, m); } const cap = new Map(); for (const p of passages(t).slice(1)) add(1, p.text, cap); for (const [k, v] of cap) m.set(k, (m.get(k) || 0) + Math.min(3, v)); docs.push({ kind: 'topic', t, m, title: fold(t.title) }); }
  for (const g of kn.glossary.values()) { const m = new Map(); add(9, g.term, m); for (const a of g.aka || []) add(8, a, m); add(1, g.def, m); docs.push({ kind: 'term', g, m, title: fold(g.term), also: (g.aka || []).map(fold) }); }
  for (const d of docs) for (const k of d.m.keys()) df.set(k, (df.get(k) || 0) + 1); const vocab = [...df.keys()].sort(), N = docs.length || 1, idf = (k) => Math.log(1 + N / (df.get(k) || N));
  // live: the last word may be half typed, so it also matches words that begin with it
  function search(q, { live = false, kinds, limit = 40 } = {}) {
    const ks = keyWords(q).map(stem), phrase = fold(q).trim().replace(/\s+/g, ' ').replace(/[?.!]+$/, ''); if (!ks.length || !phrase) return []; const last = words(q).pop() || '';
    const sets = ks.map((k, i) => { const l = [[k, 1]]; if (live && i === ks.length - 1 && last.length > 1) for (const v of vocab) if (v !== k && v.startsWith(last)) l.push([v, .75]); if (!df.has(k) && l.length === 1 && k.length > 4) for (const v of vocab) if (Math.abs(v.length - k.length) < 2 && near(v, k)) l.push([v, .6]); return l; });
    for (let i = 0; i < ks.length - 1; i++) { const both = [ks[i] + ks[i + 1], fold(q).replace(/[^a-z0-9 ]/g, '').split(' ').filter((w) => !STOP.has(w)).slice(i, i + 2).join('')].map(stem).find((k) => df.has(k)); if (both) { sets[i].push([both, 1]); sets[i + 1].push([both, 1]); } } // "fire stopping" and "firestopping" are the same word
    const out = []; for (const d of docs) { if (kinds && !kinds.includes(d.kind)) continue; let s = 0, hit = 0; for (const l of sets) { let b = 0; for (const [k, w] of l) { const v = d.m.get(k); if (v) b = Math.max(b, v * w * idf(k)); } if (b) { hit++; s += b; } } if (!hit) continue; s *= (hit / sets.length) ** 1.6; if (d.title === phrase || d.also?.includes(phrase)) s *= 2.2; else if (phrase.length > 2 && d.title.startsWith(phrase)) s *= 1.5; else if (phrase.length > 3 && d.title.includes(phrase)) s *= 1.25; out.push({ ...d, s, cover: hit / sets.length }); }
    return out.sort((a, b) => b.s - a.s).slice(0, limit);
  }
  return { search, size: docs.length, idf };
}
// One typing mistake: a letter swapped, missing, added or changed
export function near(a, b) { if (a[0] !== b[0]) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2)); }
export function bestPassages(t, q, n = 2) { const ks = new Set(keyWords(q).map(stem)); const l = passages(t).map((p, i) => { const own = new Set(words((p.h ? p.h + ' ' : '') + (p.table ? p.table.cols.join(' ') + ' ' : '') + p.text).map(stem)); let s = 0; for (const k of ks) if (own.has(k)) s += /\d/.test(k) ? 2 : 1; const hs = p.h ? words(p.h).map(stem).filter((w) => ks.has(w)).length : 0; return { ...p, s: (s + hs * .8) * (p.w || 1) - i * .01 }; }); return l.filter((p) => p.s > .5).sort((a, b) => b.s - a.s).slice(0, n); }

// ---------- tap to define ----------
// Everyday words that are also site slang. Underlining each one would turn a page into noise, so they are only found by searching.
const PLAIN = new Set('board boards box call change changes check clean close cover crew cure day deck drawing drawings drop fence field finish finishes float floor gate grade ground hook issue issues job lead level levels lift lifts light line load lock map mark model month mud notice order owner panel paper phase pick plan plans point pour price punch rate report ring risk rock run schedule scope section set shift site skin sketch slab snag spread start step steps stop tail tie tag tape team test tools track trade trades walk water weather week wire work yard zone run-in sheet specs spec date turn follow note cap plate head heads pitch base boxes bay bays similar typical burn burns climb climbs strip enclosure activity activities radius duration durations markup elevation demolition benchmark'.split(' '));
export function createLinker(kn) {
  const by = new Map(), esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  const put = (word, g) => { const w = word.trim(), k = fold(w); if (w.length < 3 && !/^[A-Z0-9&]{2,}$/.test(w)) return; const caps = /^[A-Z0-9&/+-]{2,6}s?$/.test(w); if (!caps && (PLAIN.has(k) || k.length < 4)) return; if (!by.has(caps ? w : k)) by.set(caps ? w : k, g); };
  for (const g of kn.glossary.values()) put(g.term, g); for (const g of kn.glossary.values()) if (g.group !== 'Site talk') for (const a of g.aka || []) if (a.includes(' ') || a.length > 6 || /^[A-Z]{2,}$/.test(a)) put(a, g);
  const keys = [...by.keys()].sort((a, b) => b.length - a.length); if (!keys.length) return (t) => [t]; const re = new RegExp(`(?<![A-Za-z0-9-])(${keys.map(esc).join('|')})(s|es)?(?![A-Za-z0-9-])`, 'gi');
  // -> [string | { text, term }]. `used` keeps a page to one underline per word; `skip` drops words that point at the page itself
  return (text, used = new Set(), skip) => { const out = []; let at = 0; for (const m of String(text).matchAll(re)) { const g = by.get(m[1]) || by.get(fold(m[1])); if (!g || used.has(g.term) || skip?.(g)) continue; if (/^[A-Z0-9&/+-]{2,6}$/.test(g.term) && m[1] !== g.term && fold(m[1]) === fold(g.term)) continue; used.add(g.term); if (m.index > at) out.push(text.slice(at, m.index)); out.push({ text: m[0], term: g }); at = m.index + m[0].length; } if (at < text.length) out.push(text.slice(at)); return out; };
}

// ---------- spaced repetition ----------
// A card is [box, dueDay, seen, right]. Right moves it up one box, and each box waits longer. Wrong sends it back to the start.
export const WAIT = [0, 1, 3, 7, 16, 35], TOP = WAIT.length - 1;
export const dayOf = (ms) => Math.floor((ms - new Date(ms).getTimezoneOffset() * 6e4) / 864e5);
export function answerCard(card, ok, today) {
  const [box, due, seen, right] = card || [0, 0, 0, 0]; if (!ok) return [0, today, seen + 1, right];
  if (card && seen && box > 0 && due > today) return [box, due, seen + 1, right + 1]; // practice ahead of time is fine, but it does not count as remembering
  const next = !card || !seen ? 2 : Math.min(TOP, box + 1); return [next, today + WAIT[next], seen + 1, right + 1];
}
export const isDue = (card, today) => !!card && card[1] <= today;
// 0 not opened, 1 read, 2 learning, 3 solid, 4 mastered
export const LEVEL = ['Not opened', 'Read', 'Learning', 'Solid', 'Mastered'];
export function masteryOf(quizIds, cards, read) { const l = quizIds.map((id) => cards[id]?.[0] || 0), seen = quizIds.some((id) => cards[id]); if (!l.length) return { level: read ? 1 : 0, k: read ? 1 : 0 }; const k = l.reduce((a, b) => a + Math.min(3, b), 0) / (3 * l.length); return { level: k >= .999 ? 4 : k >= .6 ? 3 : seen ? 2 : read ? 1 : 0, k }; }
// Today's review: what is due first, oldest first, then a few new ones from the topics in front of the player
export function reviewDeck({ quiz, cards, today, first = [], max = 10, fresh = 5 }) {
  const due = [...quiz.values()].filter((q) => isDue(cards[q.id], today)).sort((a, b) => cards[a.id][1] - cards[b.id][1] || cards[a.id][0] - cards[b.id][0]).slice(0, max), out = [...due], perTopic = new Map(); let n = 0;
  for (const q of first) { if (out.length >= max || n >= fresh) break; if (cards[q.id] || out.includes(q)) continue; const c = perTopic.get(q.topic) || 0; if (c > 1) continue; perTopic.set(q.topic, c + 1); out.push(q); n++; } return { deck: out, due: due.length, fresh: n };
}
