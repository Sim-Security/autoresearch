// The account copy, against a stand-in for window.claude that lives in this script so it survives reloads.
// node tools/play.mjs tests/cloudsave.play.mjs --query "fresh=1&q=low&only=structure,sky,score,cloudsave,home,career,settings"
const assert = (ok, what) => { if (!ok) throw new Error('FAILED: ' + what); };
export default async ({ page, sim, shot, log }) => {
  const box = { doc: null, writes: [], mode: 'ok' };
  await page.exposeFunction('__fakeGet', () => ({ doc: box.doc, mode: box.mode })); await page.exposeFunction('__fakeSet', (path, body) => { if (box.mode === 'denied') return 'invalid_argument'; box.writes.push({ path, at: Date.now(), body }); box.doc = body; return null; });
  await page.addInitScript(() => {
    const subs = []; window.__fakeEmit = (d) => subs.forEach((f) => f(d)); const freeze = (o) => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
    const snap = (d, fromCache) => ({ exists: !!d, data: () => (d ? freeze(JSON.parse(JSON.stringify(d))) : undefined), metadata: { fromCache, hasPendingWrites: false } });
    window.claude = { async use(name) {
      const { mode } = await window.__fakeGet(); if (mode === 'null') return null; if (mode === 'throws') throw new Error('no such thing'); if (mode === 'slow') await new Promise((r) => setTimeout(r, 6000));
      if (name === 'user') return { id: async () => 'u_test' };
      return { doc(path) { if (path.split('/').length % 2) throw new TypeError('odd path'); return {
        onSnapshot(ok, bad) { const f = (d) => ok(snap(d, false)); subs.push(f); ok(snap(null, true)); window.__fakeGet().then((r) => setTimeout(() => f(r.doc), 60)); return () => {}; },
        async get() { return snap((await window.__fakeGet()).doc, false); }, async set(body) { const e = await window.__fakeSet(path, JSON.parse(JSON.stringify(body))); if (e) throw Object.assign(new Error(e), { code: e }); } }; } };
    } };
  });
  const base = page.url().replace(/fresh=1&?/, ''), load = async (mode = 'ok', wipe) => { box.mode = mode; if (wipe) await sim(() => { for (const k of Object.keys(localStorage)) if (/^jobsite/.test(k)) localStorage.removeItem(k); window.__wiped = true; }); const t = Date.now(); await page.goto(wipe ? base + '&fresh=1' : base, { waitUntil: 'commit' }); await page.waitForFunction(() => window.__sim?.ready, null, { timeout: 90000, polling: 100 }); await sim(() => { window.__sim.frozen = true; document.getElementById('boot')?.remove(); }); return Date.now() - t; };
  // wiping: the page may write its save again while it is being left, so clear it from an empty page state
  const device = async (mode) => { await page.goto(base.replace(/\/[^/]*$/, '/package.json'), { waitUntil: 'commit' }).catch(() => {}); await page.evaluate(() => localStorage.clear()); return load(mode); };
  const S = (k) => sim((k) => window.__sim.state.get(k), k), cloud = () => sim(() => ({ status: window.__sim.cloud.status, last: window.__sim.cloud.lastSync, error: window.__sim.cloud.error }));

  await device('ok'); await page.waitForFunction(() => window.__sim.cloud.status === 'on'); assert(!box.writes.length, 'nothing is written for a player who has done nothing');
  await sim(() => { const s = window.__sim; s.bus.emit('boot:play', {}); s.state.set('role', 'hse'); s.state.set('missions.a', { done: true, stars: 2, best: 80 }); s.state.set('found.x', { t: 1 }); s.state.flush(); });
  await page.waitForFunction(() => window.__sim.cloud.lastSync > 0, null, { timeout: 8000 }); assert(box.writes.length === 1 && box.writes[0].path === 'data/users/u_test/save', 'first copy goes to the private document: ' + box.writes[0]?.path);
  for (let i = 0; i < 4; i++) { await sim((i) => { window.__sim.state.set('found.y' + i, { t: i }); window.__sim.state.flush(); }, i); await page.waitForTimeout(1500); } assert(box.writes.length === 1, 'busy play does not write more often than every 20 s: ' + box.writes.length);
  await sim(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await page.waitForTimeout(300); assert(box.writes.length === 2 && box.doc.data.found.y3, 'leaving the page saves at once'); log('writes', box.writes.length, 'bytes', JSON.stringify(box.doc).length);

  await device('ok'); await page.waitForTimeout(400); assert(await S('role') === 'hse' && (await S('missions.a'))?.stars === 2, 'a new device takes the career from the account'); log('new device', JSON.stringify(await cloud()));
  // The other device goes further while this one also plays offline: nothing is lost on either side
  await sim(() => { const s = window.__sim; s.bus.emit('boot:play', {}); s.state.set('missions.local', { done: true, stars: 3, best: 95 }); s.state.flush(); }); await load('null'); assert((await cloud()).status === 'off', 'no account: quiet'); await sim(() => { window.__sim.state.set('found.offline', { t: 2 }); window.__sim.state.flush(); });
  const other = JSON.parse(JSON.stringify(box.doc)); other.rev = 'r-other'; other.device = 'd-other'; other.savedAt = Date.now() + 5000; other.data.savedAt = other.savedAt; other.data.missions.a.stars = 3; other.data.missions.far = { done: true, stars: 1, best: 55 }; box.doc = other;
  await load('ok'); await page.waitForTimeout(500); const m = await S('missions'), f = await S('found'); assert(m.local?.stars === 3 && m.far && m.a.stars === 3 && f.offline && f.x, 'both sides survive: ' + JSON.stringify([m, f])); assert(await sim(() => !!window.__sim.cloud.readBackup()), 'the replaced save can be brought back'); await sim(() => window.__sim.ui.apps.open('settings')); await page.getByText('Your save').scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await shot('cloud-merged');
  // Local is newer: an older cloud never wins
  await page.waitForFunction(() => window.__sim.cloud.lastSync > 0); const old = JSON.parse(JSON.stringify(box.writes[0].body)); old.rev = 'r-old'; old.device = 'd-old'; box.doc = old; await load('ok'); await page.waitForTimeout(500); assert((await S('missions')).local && (await S('missions')).far, 'an older copy never overwrites newer progress');
  // A copy from another version of the game, or a damaged one, is left alone
  const keep = box.doc, n = box.writes.length; box.doc = { v: 1, rev: 'r-next', device: 'd-next', savedAt: 9, data: { v: 2, role: 'hse' } }; await load('ok'); await page.waitForTimeout(400); await sim(() => { window.__sim.state.set('found.w', { t: 1 }); window.__sim.state.flush(); }); await page.waitForTimeout(3500); assert((await cloud()).status === 'paused' && box.writes.slice(n).every((w) => w.body.rev !== 'r-next') && box.doc.rev === 'r-next', 'an unreadable copy is never overwritten'); box.doc = keep;
  // Awkward stores
  const ms = await load('slow'); assert((await cloud()).status === 'connecting', 'a slow account does not hold the gate'); log('ready with a slow account after', ms, 'ms'); await page.waitForFunction(() => window.__sim.cloud.status === 'on', null, { timeout: 15000 });
  await load('throws'); await page.waitForTimeout(200); assert((await cloud()).status === 'off', 'a refusing host is quiet'); assert(!(await sim(() => window.__sim.errors.length)), 'and leaves no error');
  await load('denied'); await sim(() => { window.__sim.state.set('found.z', { t: 9 }); window.__sim.state.flush(); }); await page.waitForFunction(() => window.__sim.cloud.status === 'readonly', null, { timeout: 30000 }); assert(await S('found.z'), 'view only: the device still saves'); log('all good');
};
