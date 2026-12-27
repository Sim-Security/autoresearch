// Puts every question and its explanation on a phone-sized card, measures the fit, and answers a sample from each category by touch.
// node tools/play.mjs tests/content.play.mjs --size 390x844 --query "skip=1&fresh=1&q=low&only=home,content-trades,content-machines,content-roles,content-process,content-glossary,content-quizzes[&]" [--out DIR]
export default async ({ page, sim, shot, log }) => {
  const ok = (n, c, v) => { log((c ? 'PASS ' : 'FAIL ') + n, v === undefined ? '' : JSON.stringify(v)); if (!c) throw new Error(n); };
  const count = await sim(() => { const k = window.__sim.knowledge; return { terms: k.glossary.size, quiz: k.quiz.size, topics: k.topics.size, lost: [...k.quiz.values(), ...k.glossary.values()].filter((x) => k.topics.size && !k.topics.has(x.topic)).map((x) => x.topic).filter((x, i, a) => a.indexOf(x) === i) }; });
  ok('words and questions are registered', count.terms >= 320 && count.quiz >= 220, count);
  // All of them, without waiting for animations: does the card fit, does any line run out of its button?
  const fit = await sim(async () => {
    const S = window.__sim, { QUIZZES } = await import('./src/content/quizzes.js'), wide = [], small = [], scroll = []; let tallest = ['', 0];
    for (const q of QUIZZES) {
      S.ui.choice({ kicker: q.cat, title: 'Quick check', text: q.q, options: q.options.map((label, value) => ({ label, value })) });
      const w = [...document.querySelectorAll('.modal-wrap')].at(-1), body = w.querySelector('.modal-body');
      for (const e of w.querySelectorAll('.choice, p')) if (e.scrollWidth > e.clientWidth + 1) wide.push(q.id);
      for (const e of w.querySelectorAll('.choice')) if (e.getBoundingClientRect().height < 44) small.push(q.id);
      const over = body.scrollHeight - body.clientHeight; if (over > 2) scroll.push(q.id); if (over > tallest[1]) tallest = [q.id, over]; w.remove();
    }
    return { cards: QUIZZES.length, wide, small, scroll: scroll.length, tallest };
  });
  ok('no text runs out of its box', !fit.wide.length, fit.wide.slice(0, 5)); ok('every answer is big enough for a thumb', !fit.small.length, fit.small.slice(0, 5)); log('cards that scroll', JSON.stringify({ of: fit.cards, scroll: fit.scroll, tallest: fit.tallest }));
  if (innerTall(page)) ok('in portrait hardly any card needs scrolling', fit.scroll <= 6, fit.scroll);
  await sim(() => { for (const w of document.querySelectorAll('.modal-wrap')) w.remove(); const S = window.__sim; S.ui.blocking && S.ui.closeAll?.(); });
  // A sample by touch: question, tap, explanation, close.
  const sample = ['rcp-mirror', 'plenum-stack', 'rfi-aging', 'cold-joint', 'plumb-frame', 'swell', 'temp-enclosure', 'type-x', 'drain-fall', 'energize', 'tie-in-oxygen', 'pressure-log-gap', 'find-critical', 'risk-allowance', 'bid-level', 'ccd-purpose', 'loto-remove', 'sling-angle', 'ncr-or-punch', 'cx-order', 'inspector-late', 'two-problems'];
  const shots = new Set(['plenum-stack', 'find-critical', 'risk-allowance', 'inspector-late', 'loto-remove', 'two-problems']); let right = 0;
  for (const id of sample) {
    await sim((id) => { const S = window.__sim, q = S.knowledge.quiz.get('q-' + id); window.__pick = null; S.ui.choice({ kicker: q.cat, title: 'Quick check', text: q.q, options: q.options.map((label, value) => ({ label, value })) }).then((v) => { window.__pick = v; S.ui.modal({ kicker: v === q.answer ? 'Right' : 'Not quite', title: q.options[q.answer], body: q.why, actions: [{ label: 'Got it', kind: 'primary', value: true }] }); }); }, id);
    await page.waitForTimeout(240); if (shots.has(id)) await shot('q-' + id);
    const n = await sim((id) => window.__sim.knowledge.quiz.get('q-' + id).answer, id); const b = page.locator('.modal-wrap:not(.out) .choice').nth(n); await b.scrollIntoViewIfNeeded(); await b.tap(); await page.waitForTimeout(280); right += (await sim(() => window.__pick)) === n;
    if (id === 'find-critical' || id === 'loto-remove') await shot('why-' + id);
    await page.locator('.modal-wrap:not(.out) .btn-primary').tap(); await page.waitForTimeout(230);
  }
  ok('sample answered by touch', right === sample.length, right);
  ok('nothing is left open', await page.locator('.modal-wrap:not(.out)').count() === 0);
};
const innerTall = (page) => { const v = page.viewportSize(); return v.height > v.width; };
