// Trade and machine cards: every card is complete, links lead somewhere, the reading fits a phone, and you can stand at every "see it" place.
// node tools/play.mjs tests/knowledge.play.mjs --size 390x844 --query "skip=1&fresh=1&q=low&only=home,content-trades,content-machines"
// With the floors loaded it also checks the places: only=structure,facade,terrain,b1,l1,l2,l3,l4,l5,l6,steelwing,excavation,yard,content-trades,content-machines   and PLACES=1
export default async ({ page, sim, log, shot }) => {
  const ok = (name, c, v) => { log((c ? 'PASS ' : 'FAIL ') + name, v === undefined ? '' : JSON.stringify(v)); if (!c) process.exitCode = 1; };
  const r = await sim(() => {
    const S = window.__sim, k = S.knowledge, bad = [], T = [...k.topics.values()].filter((t) => /^(trade|machine)-/.test(t.id));
    const flat = (t) => [t.title, t.summary, ...t.watchFor, ...t.body.flatMap((b) => [b.h, b.p, ...(b.list || []), ...(b.steps || []), ...(b.table?.rows.flat() || [])])].filter((x) => x != null);
    for (const t of T) {
      const s = flat(t), w = s.join(' ').split(/\s+/).length, list = (h) => t.body.find((b) => b.h === h)?.list || [];
      if (w < 180 || w > 360) bad.push([t.id, 'words', w]); if (s.some((x) => typeof x !== 'string' || !x.trim() || /undefined|\u2014|\u2013|TODO|[^\S ]/.test(x))) bad.push([t.id, 'text']);
      if (t.kind === 'trade' ? list('Check as you walk past').length < 5 || t.body[1].table.rows.length !== 7 : list('Before it starts work').length < 5 || list('How it hurts people').length < 4) bad.push([t.id, 'short list']);
      if (!t.relatesTo.length || t.relatesTo.some((id) => !k.topics.has(id))) bad.push([t.id, 'links', t.relatesTo]); if (t.seeAt?.length !== 3 || !t.levels.length) bad.push([t.id, 'place']);
    }
    const Q = [...k.quiz.values()].filter((q) => q.id.startsWith('call-')); for (const q of Q) if (!k.topics.has(q.topic) || q.options.length !== 4 || !q.options[q.answer] || !q.why) bad.push([q.id, 'quiz']);
    return { bad, trades: T.filter((t) => t.kind === 'trade').length, want: Object.keys(S.cfg.TRADES).length, machines: T.filter((t) => t.kind === 'machine').length, quizzes: Q.length, ids: T.map((t) => t.id) };
  });
  ok('every trade has a card', r.trades === r.want, [r.trades, r.want]); ok('machine cards', r.machines === 23, r.machines); ok('cards complete', r.bad.length === 0, r.bad); log(r.quizzes + ' decisions');

  // A plain reader, only for looking at the length and the tables. The Academy app has its own.
  const read = (id) => sim((i) => {
    const S = window.__sim, { h } = S.ui, t = S.knowledge.topics.get(i); while (S.ui.modalCount) S.ui.closeTop();
    const li = (tag, a) => h(tag, null, a.map((x) => h('li', null, x))); const m = S.ui.sheet({ title: t.title, kicker: t.kind, body: [h('p', null, h('b', null, t.summary)), ...t.body.flatMap((b) => [b.h && h('h3', null, b.h), b.p && h('p', null, b.p), b.list && li('ul', b.list), b.steps && li('ol', b.steps), b.table && S.ui.table(b.table.cols.map((c, n) => ({ key: n, label: c })), b.table.rows)]), h('h3', null, 'Watch for'), li('ul', t.watchFor)] });
    return new Promise((res) => setTimeout(() => { const wide = [...m.el.querySelectorAll('.table-wrap,.modal-body')].filter((e) => e.scrollWidth > e.clientWidth + 1).length; res({ wide, pages: +(m.body.scrollHeight / m.body.clientHeight).toFixed(1) }); }, 60));
  }, id);
  let wide = 0, most = 0; for (const id of r.ids) { const q = await read(id); if (q.wide) { wide++; log('wide', id); } most = Math.max(most, q.pages); } ok('nothing scrolls sideways', wide === 0, { longest: most + ' screens' });
  for (const id of (process.env.CARDS || 'trade-electrical,machine-concrete-pump').split(',')) { await read(id); await page.waitForTimeout(250); await shot('card-' + id); await sim(() => { const b = [...document.querySelectorAll('.modal-body')].pop(); b.scrollTop = b.clientHeight * .9; }); await shot('card-' + id + '-2'); }
  await sim(() => { const S = window.__sim; while (S.ui.modalCount) S.ui.closeTop(); });

  if (process.env.PLACES) {
    const res = await sim(() => {
      const S = window.__sim, seen = new Map(), office = S.modules.has('trailers'); // the site office floor belongs to the trailers module
      for (const t of S.knowledge.topics.values()) if (/^(trade|machine)-/.test(t.id)) { const key = t.seeAt.join(' '); if (!office && t.id === 'trade-gc') continue; if (!seen.has(key)) seen.set(key, { at: t.seeAt, ids: [] }); seen.get(key).ids.push(t.id); }
      const out = []; for (const { at, ids } of seen.values()) { S.player.teleport(at[0], at[1] + .05, at[2], 0); S.step(12); const a = S.player.pos.toArray(); S.step(12); const b = S.player.pos.toArray(); const slid = Math.hypot(b[0] - at[0], b[2] - at[2]), dy = b[1] - at[1]; out.push({ at: at.join(' '), ids: ids.join(','), slid: +slid.toFixed(2), dy: +dy.toFixed(2), fell: +(b[1] - a[1]).toFixed(2), ground: S.player.grounded, zone: S.zones.current?.id ?? S.zones.current }); }
      return out;
    });
    for (const p of res) { const good = p.slid < .6 && Math.abs(p.dy) < .4 && Math.abs(p.fell) < .1; ok('stand at ' + p.at + ' ' + p.ids, good, good ? p.zone : p); }
  }
};
