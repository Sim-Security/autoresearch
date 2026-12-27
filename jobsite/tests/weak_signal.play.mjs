// A file that gets lost on the way must not cost the player a part of the game.
//   node tools/play.mjs tests/weak_signal.play.mjs --size 390x844 --query "fresh=1&q=low&only=materials"
export default async ({ page, log }) => {
  const ok = (n, c, v) => log((c ? 'PASS ' : 'FAIL ') + n, JSON.stringify(v ?? '')), base = page.url().split('?')[0];
  const visit = async (name, file, times, check, wait = 60000) => {
    const p = await page.context().newPage(); let hits = 0; await p.route((u) => u.pathname.endsWith(file), (r) => (hits++ < times ? r.abort('connectionreset') : r.continue()));
    await p.goto(base + '?fresh=1&q=low', { waitUntil: 'commit' }); let v; const t0 = Date.now(); for (;;) { await p.waitForTimeout(500); v = await p.evaluate(check).catch(() => null); if (v?.done || Date.now() - t0 > wait) break; }
    ok(name, v?.done && v.good, { ...v, hits, s: Math.round((Date.now() - t0) / 1000) }); await p.close();
  };
  const ready = () => window.__sim?.ready && { done: true, good: !__sim.missing.length && !!__sim.missions.impl && __sim.title?.active, missing: __sim.missing, tries: sessionStorage.getItem('jobsite-tries') };
  await visit('one lost file is fetched again', '/src/systems/missions.js', 2, ready);
  await visit('a lost core file opens the page again by itself', '/src/core/kit.js', 2, ready);
  await visit('a lost part of an app comes back too', '/src/apps/field_kit.js', 3, ready);
  await visit('no signal at all: the page says so and offers a button', '/src/core/kit.js', 999, () => { const b = document.querySelector('#boot-msg button'); return b && { done: true, good: /did not arrive/.test(b.parentNode.textContent) }; });
};
