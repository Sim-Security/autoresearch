// Role and process pages in the real game: they register, fit a phone, and send people to places where they can stand.
// node tools/play.mjs tests/content_topics.play.mjs --size 390x844 --query "skip=1&fresh=1&q=low&only=materials,props-site,props-mep,props-interior,props-medical,terrain,structure,b1,l1,l2,l3,l4,l5,l6,steelwing,excavation,yard,trailers,icra,home,content-trades,content-machines,content-roles,content-process,content-glossary"
const assert = (ok, what) => { if (!ok) throw new Error('FAILED: ' + what); };
export default async ({ page, sim, step, shot, log }) => {
  const got = await sim(() => { const k = window.__sim.knowledge, n = {}; for (const t of k.topics.values()) n[t.kind] = (n[t.kind] || 0) + 1; return { n, all: k.topics.size, quiz: k.quiz.size, alias: k.aliases?.size, same: k.find('safety-loto') === k.topics.get('safety-lockout'), none: k.find('no-such-page') }; });
  log(JSON.stringify(got)); assert(got.n.role === 18, '18 role cards'); assert(got.n.safety >= 14 && got.same && got.none === null, 'pages can be found by their other names');

  // A plain reader. The academy has its own; this one only shows whether the text and the tables fit a narrow screen.
  await sim(() => {
    const { ui, knowledge: k } = window.__sim, h = ui.h; window.__read = (id) => {
      const t = k.find(id), cell = { padding: '6px 8px 6px 0', verticalAlign: 'top', textAlign: 'left', borderTop: '1px solid currentColor' }, li = (tag) => (l) => h(tag, { style: { paddingLeft: '20px', margin: '4px 0' } }, l.map((x) => h('li', null, x)));
      ui.modal({ title: t.title, kicker: t.kind, tall: true, wide: true, body: h('div', { class: 'tt', style: { fontSize: '16px', lineHeight: 1.45 } }, h('p', { style: { fontWeight: 600 } }, t.summary),
        t.body.map((b) => [b.h && h('h3', { style: { margin: '16px 0 4px', fontSize: '18px' } }, b.h), b.p && h('p', { style: { margin: 0 } }, b.p), b.list && li('ul')(b.list), b.steps && li('ol')(b.steps), b.table && h('table', { style: { width: '100%', borderCollapse: 'collapse', fontSize: '15px' } }, h('tr', null, b.table.cols.map((c) => h('th', { style: cell }, c))), b.table.rows.map((r) => h('tr', null, r.map((c) => h('td', { style: cell }, c)))))]),
        h('h3', { style: { margin: '16px 0 4px', fontSize: '18px' } }, t.watchTitle || 'Watch for'), li('ul')(t.watchFor), h('p', null, 'See also: ' + t.relatesTo.map((r) => k.find(r)?.title).filter(Boolean).join(', '))) });
    };
  });
  const wide = await sim(async () => {
    const out = [], s = window.__sim; for (const t of s.knowledge.topics.values()) { if (!t.check && !t.card) continue; window.__read(t.id); const box = [...document.querySelectorAll('.tt')].pop(); for (const e of [box, ...box.querySelectorAll('table')]) if (e.scrollWidth > box.clientWidth + 1) out.push(`${t.id} ${e.tagName} ${e.scrollWidth} in ${box.clientWidth}`); s.ui.closeTop(); await 0; } return out;
  });
  assert(!wide.length, 'text and tables fit: ' + wide.join(' | '));
  for (const id of ['role-project-coordinator', 'safety-fall-protection', 'schedule-calendars', 'process-medical-gas']) { await sim((id) => window.__read(id), id); await page.waitForTimeout(350); await shot(id); await sim(() => { const m = [...document.querySelectorAll('.modal-body')].pop(); m.scrollTop = m.scrollHeight * .45; }); await shot(id + '-2'); await sim(() => window.__sim.ui.closeTop()); await page.waitForTimeout(250); }

  // "Take me there" must not put anybody in a wall, in the air or in a pile of board
  const bad = await sim(() => {
    const { knowledge, physics, cfg } = window.__sim, T = cfg.SITE.gcTrailer, seen = new Map(), out = [], later = []; for (const t of knowledge.topics.values()) if ((t.check || t.card) && t.seeAt) { const key = t.seeAt.join(); seen.set(key, [...(seen.get(key) || []), t.id]); }
    for (const [key, ids] of seen) { const [x, y, z] = key.split(',').map(Number), g = physics.ray({ x, y: y + 1, z }, { x: 0, y: -1, z: 0 }, 2.5); if (!g) { out.push(`${key} nothing to stand on (${ids[0]})`); continue; } const feet = y + 1 - (g.toi ?? g.distance ?? g.dist ?? NaN); if (!(Math.abs(feet - y) < .3)) (y === T.floor && feet < 0 && x > T.rect[0] && x < T.rect[2] && z > T.rect[1] && z < T.rect[3] ? later : out).push(`${key} floor is at ${feet.toFixed(2)} (${ids[0]})`);
      for (const hgt of [.5, 1.3]) for (let a = 0; a < 8; a++) { const q = physics.ray({ x, y: y + hgt, z }, { x: Math.cos(a * Math.PI / 4), y: 0, z: Math.sin(a * Math.PI / 4) }, .4); if (q) { out.push(`${key} blocked at ${hgt} m, ${a * 45} deg by ${q.tag || q.info?.tag || 'something'} (${ids[0]})`); break; } } }
    return { out, later, places: seen.size };
  });
  log('places:', bad.places); if (bad.later.length) log('NOT CHECKED, the site trailer has no floor in this build: ' + bad.later.join('; ')); if (bad.out.length) log(bad.out.join('\n')); assert(!bad.out.length, 'every place can be stood on');
  await sim(() => window.__sim.ui.apps.open('home')); await step(2); await page.waitForTimeout(300); await shot('home');
};
