// The tablet home, the career book and the settings, used the way a thumb would use them.
// node tools/play.mjs tests/home.play.mjs --dpr 2 --query "fresh=1&q=low&only=structure,sky,npc,score,missions,inspect,cloudsave,home,map,schedule,pullplan,bim,drawings,rfi,submittals,finance,field,safety,meetings,inbox,career,settings,content-trades,content-process,missions-office"
const assert = (ok, what) => { if (!ok) throw new Error('FAILED: ' + what); };
export default async ({ page, sim, step, shot, log }) => {
  const app = (a, p = {}) => sim(([a, p]) => { window.__sim.ui.apps.open(a, p); window.__sim.step(1); }, [a, p]).then(() => page.waitForTimeout(350));
  const tap = (q) => page.locator(q).first().tap({ timeout: 8000 }), openApp = () => sim(() => window.__sim.ui.openApp?.id || window.__sim.ui.openApp || document.querySelector('.app')?.className.match(/app-([\w-]+)/)?.[1] || null);
  // Small type, small targets, sideways scroll: measured on what is really on the screen
  const audit = async (name) => {
    const r = await sim(() => {
      const root = [...document.querySelectorAll('.modal')].pop() || document.querySelector('.app'), out = { small: [], tiny: [], wide: [] }; if (!root) return { small: ['nothing is open'], tiny: [], wide: [] };
      const label = (e) => `${e.tagName.toLowerCase()}.${e.getAttribute('class') || ''} "${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24)}"`;
      for (const b of root.querySelectorAll('button, a, select, input, textarea')) { const q = b.getBoundingClientRect(); if (!q.width) continue; const hit = b.closest('label')?.getBoundingClientRect() || q; if (Math.max(q.height, hit.height) < 43.5 || Math.max(q.width, hit.width) < 43.5) out.small.push(`${label(b)} ${Math.round(q.width)}x${Math.round(q.height)}`); }
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const e = w.currentNode.parentElement; if (!w.currentNode.textContent.trim() || e.closest('svg, style') || !e.getClientRects().length) continue; const px = parseFloat(getComputedStyle(e).fontSize); if (px < 13) out.tiny.push(`${label(e)} ${px}`); }
      for (const e of [document.documentElement, ...root.querySelectorAll('*')]) if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && ['auto', 'scroll'].includes(getComputedStyle(e).overflowX) && !e.matches('.cr-nav, textarea')) out.wide.push(`${label(e)} ${e.scrollWidth}>${e.clientWidth}`);
      return out;
    });
    for (const k in r) if (r[k].length) log(`${name}: ${k}: ${[...new Set(r[k])].slice(0, 8).join(' | ')}`); assert(!r.small.length && !r.tiny.length && !r.wide.length, name + ' is easy to read and to hit');
  };

  // Before a role is chosen the home screen asks for one
  await app('home'); await audit('home without a role'); assert(await sim(() => document.querySelectorAll('.hm-roles button').length) === 8, 'eight roles on offer');
  await sim(() => { window.__sim.state.set('role', 'project-coordinator'); window.__sim.state.set('name', 'Robin'); }); await app('home'); await audit('home');

  // Every registered app is on the home screen once, every tile opens, and back comes home
  const ids = await sim(() => window.__sim.ui.apps.list().map((a) => a.id).filter((id) => id !== 'home')), tiles = await sim(() => [...document.querySelectorAll('.hm-app')].map((b) => b.dataset.app));
  assert(JSON.stringify([...ids].sort()) === JSON.stringify([...tiles].sort()), `tiles match apps: ${ids} / ${tiles}`);
  for (const id of tiles) { await app('home'); await page.locator(`.hm-app[data-app="${id}"]`).tap(); await step(1); assert(await sim((id) => !!document.querySelector('.app-' + id)?.textContent.trim(), id), `${id} opens with something in it`); }
  log('tiles opened:', tiles.length);

  // Every seat on the site has a tile under the job card. A tap shows its tasks, one more tap and you stand at the seat with that task marked on its sheet
  if (await sim(() => window.__sim.machines?.map.size)) {
    await app('home'); const few = await page.locator('.hm-seat').count(); await tap('.hm-more'); await page.waitForTimeout(100); await audit('home with every machine'); const seats = await sim(() => ({ tiles: [...document.querySelectorAll('.hm-seat')].map((b) => b.dataset.machine), all: [...window.__sim.machines.map.values()].filter((m) => m.seat && !m.hidden).map((m) => m.id) }));
    assert(few < seats.tiles.length && JSON.stringify([...seats.tiles].sort()) === JSON.stringify([...seats.all].sort()), `a tile for every machine: ${seats.tiles}`); assert(seats.tiles[0] === 'tower-crane', 'the hand signals come first'); assert(await sim(() => document.querySelector('.hm-hero').compareDocumentPosition(document.querySelector('.hm-seats')) & 4 && document.querySelector('.hm-seats').compareDocumentPosition(document.querySelector('.hm-apps')) & 4), 'the machines come after the job and before the apps');
    for (const id of ['tower-crane', 'excavator']) {
      await app('home'); if (!(await page.locator(`.hm-seat[data-machine="${id}"]`).count())) await tap('.hm-more'); await tap(`.hm-seat[data-machine="${id}"]`); await page.waitForTimeout(300); const n = await page.locator('.hm-tasks button').count(); assert(n === (await sim((id) => window.__sim.machines.get(id).tasks.length, id)), `${id}: every task is on the sheet`); await audit('tasks of the ' + id); const task = await page.locator('.hm-tasks button b').nth(1).innerText();
      await sim(() => { window.__sim.frozen = false; }); await page.locator('.hm-tasks button').nth(1).tap(); await page.waitForFunction(() => document.querySelector('.mc-sheet .want'), null, { timeout: 30000, polling: 200 }); await sim(() => { window.__sim.frozen = true; }); await step(3);
      const r = await sim((id) => { const s = window.__sim, q = s.interact.pos(s.interact.get('machine-' + id)); return { want: document.querySelector('.mc-sheet .want b').textContent, far: Math.hypot(q.x - s.player.pos.x, q.z - s.player.pos.z), app: s.ui.openApp }; }, id); assert(r.want === task && r.far < 3 && !r.app, `${id}: at the seat with "${task}" marked ${JSON.stringify(r)}`); await sim(() => window.__sim.ui.closeTop());
    }
    await sim(() => window.__sim.state.set('machines.tower-crane.best', { signals: 82 })); await app('home'); assert(/Best 82/.test(await page.locator('.hm-seat[data-machine="tower-crane"]').innerText()) && /First pick/.test(await page.locator('.hm-seat[data-machine="tower-crane"]').innerText()), 'the tile shows the best score and the next task'); await sim(() => window.__sim.state.set('machines.tower-crane.best', undefined));
    assert(await sim(() => { const t = window.__sim.career.practiceFor(); return t.slice(0, 6).some((x) => x.machine && x.task) && t.slice(0, 6).some((x) => x.app); }), 'practice offers machines as well as apps'); log('machines on the home page:', seats.tiles.length);
  }

  // An optional beat of the site day never takes the place of the job that is waiting
  await sim(() => { const s = window.__sim; s.ui.apps.close(); s.state.set('onboarded', true); s.input.setMode('walk'); s.step(150); }); if (await sim(() => window.__sim.missions.impl.active?.daily)) { await app('home'); assert(await page.getByText('On now, if you like').count(), 'the toolbox talk is offered below the job'); await audit('home with a site-day beat'); await tap('.hm-then'); await page.waitForTimeout(400); assert(await page.locator('.ms-panel').count(), 'its row opens the mission sheet'); await sim(() => window.__sim.ui.closeTop()); } else log('no beat of the site day was on');

  // One tap on the big button starts the job; asking twice does not restart it
  await app('home'); await tap('.hm-main'); await step(3); const first = await sim(() => window.__sim.missions.impl.active?.id); assert(first, 'one tap starts the first job');
  await sim(() => { while (window.__sim.ui.modalCount) window.__sim.ui.closeTop(); window.__sim.missions.impl.finishStep(90, 'test'); }); await step(3); await app('home'); assert(/step 2 of/.test(await page.locator('.hm-k').innerText()), 'the hero follows the step'); await audit('home during a job');
  for (const tab of ['you', 'jobs', 'scores', 'learning', 'log']) { await app('career', { tab }); await audit('career ' + tab); }
  await app('career', { tab: 'jobs' }); const lock = page.locator('.cr-job.lock'), shut = await lock.count(); await (shut ? lock : page.locator('.cr-job')).first().tap(); await step(1); if (shut) assert(await page.getByText('Opens after').count(), 'a locked job says what opens it'); else log('with skip=1 every job is open'); await audit('job sheet'); await sim(() => window.__sim.ui.closeTop());

  // Settings change the game, not just the screen
  await app('settings'); await audit('settings');
  const was = await sim(() => ({ ...window.__sim.state.get('settings') })); await page.getByRole('radio', { name: 'United States' }).or(page.getByRole('button', { name: 'United States' })).first().tap(); assert(await sim(() => window.__sim.state.get('settings.region')) === 'us', 'region changes'); assert(/OSHA/.test(await page.locator('.st-tab').innerText()), 'rules follow the region');
  await sim((r) => window.__sim.state.set('settings.region', r), was.region || 'ca');
  await page.getByText('Largest', { exact: true }).tap(); await step(2); await page.waitForTimeout(100); await shot('largest-settings'); for (const a of ['home', 'career', 'settings']) { await app(a); assert(await sim(() => document.documentElement.scrollWidth <= innerWidth + 1), a + ' at the largest text has no sideways scroll'); if (a === 'home') await shot('largest-home'); } await page.getByText('Normal', { exact: true }).first().tap();

  // Save code: out, a bad one is refused in words, a good one brings the career back
  await page.getByText('Copy a save code').tap(); await page.waitForTimeout(300); const code = await page.locator('textarea.st-code').inputValue(); assert(/^RIVERBEND-[ZJ][0-9a-f]+-/.test(code), 'a save code: ' + code.slice(0, 30)); await audit('save code'); await sim(() => window.__sim.ui.closeTop());
  await page.getByText('Load a save code').tap(); await page.getByLabel('Paste a save code').fill(code.slice(0, -9)); await page.waitForTimeout(300); const bad = await page.locator('.st-msg').last().innerText(); assert(bad.length > 10 && await page.getByText('Load this save').isDisabled(), 'a broken code is refused'); log('broken code says:', bad); await sim(() => window.__sim.ui.closeTop());
  const boot = () => page.waitForFunction(() => window.__sim?.ready, null, { timeout: 60000, polling: 200 }).then(() => sim(() => { window.__sim.frozen = true; document.getElementById('boot')?.remove(); }));
  const url = page.url().replace(/fresh=1&?/, ''); await sim((u) => history.replaceState(null, '', u), url);
  await tap('.app-settings .st-red'); await page.getByText('Start over', { exact: true }).last().tap(); await page.waitForTimeout(400); await boot(); assert(!(await sim(() => window.__sim.state.get('role'))), 'reset clears the career');
  await app('settings'); await page.getByText('Load a save code').scrollIntoViewIfNeeded(); await shot('after-reset'); await page.getByText('Load a save code').tap(); await page.getByLabel('Paste a save code').fill(code); await page.waitForTimeout(300); log('good code says:', await page.locator('.st-msg').last().innerText()); await page.getByText('Load this save').tap(); await page.waitForTimeout(400); await boot();
  assert(await sim(() => window.__sim.state.get('role')) === 'project-coordinator' && await sim((id) => window.__sim.state.get('missions')?.[id]?.step === 1, first), 'the save code brings the role and the half-finished job back'); await app('home'); await shot('after-load'); log('all good');
};
