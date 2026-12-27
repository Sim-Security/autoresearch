// Shared headless-browser launcher with a machine-wide slot limit, so many agents can test at once without starving the CPU.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { serve } from './serve.mjs';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright-core'); }
const DIR = '/tmp/jobsite-slots', SLOTS = Number(process.env.JOBSITE_SLOTS || 5); fs.mkdirSync(DIR, { recursive: true }); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const HOLD = Number(process.env.JOBSITE_HOLD || 300) * 1000; // a script may keep a browser this long
// First come, first served: wait with a ticket, and only the oldest living ticket may take a free slot.
async function slot() {
  const qd = DIR + '-queue'; fs.mkdirSync(qd, { recursive: true }); const me = `${String(Date.now()).padStart(15, '0')}-${process.pid}`, ticket = `${qd}/${me}`; fs.writeFileSync(ticket, ''); const drop = () => { try { fs.unlinkSync(ticket); } catch { /* gone */ } }; process.on('exit', drop);
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(1));
  for (;;) {
    const line = fs.readdirSync(qd).sort(); for (const t of line) { if (t === me) break; if (!alive(Number(t.split('-')[1]))) try { fs.unlinkSync(`${qd}/${t}`); } catch { /* raced */ } }
    if (fs.readdirSync(qd).sort()[0] === me) for (let i = 0; i < SLOTS; i++) { const f = `${DIR}/${i}`; try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); const free = () => { try { if (fs.readFileSync(f, 'utf8') === String(process.pid)) fs.unlinkSync(f); } catch { /* gone */ } }; process.on('exit', free); drop(); setTimeout(() => { console.log(`STOPPED: this script held a shared browser for ${HOLD / 1000}s. Split it into shorter scripts.`); process.exit(3); }, HOLD).unref(); return free; } catch { try { if (!alive(Number(fs.readFileSync(f, 'utf8')))) fs.unlinkSync(f); } catch { /* raced */ } } }
    await sleep(250 + Math.random() * 150);
  }
}
// open({size:[w,h], query:'only=l4,structure&skip=1', touch:true}) -> {page, errors, close}
export async function open({ size = [844, 390], dpr = 1, query = 'skip=1', touch = true, timeout = 240000 } = {}) {
  const free = await slot(); const srv = await serve(); const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-vsync'] });
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch }); const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + (e.stack || e))); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|fonts\.g/.test(m.text())) errors.push('console: ' + m.text().slice(0, 600)); });
  const close = async () => { await browser.close().catch(() => {}); srv.close(); free(); };
  try { await page.goto(srv.url + 'index.html?' + query, { waitUntil: 'commit' }); await page.waitForFunction(() => window.__sim?.ready || /could not open/.test(document.getElementById('boot-msg')?.textContent || ''), null, { timeout, polling: 200 }); await page.evaluate(() => { window.__sim.frozen = true; document.getElementById('boot')?.remove(); }); } catch (e) { errors.push('boot: ' + e.message + ' | ' + JSON.stringify(await page.evaluate(() => window.__sim?.errors).catch(() => null))); }
  return { page, errors, close, browser, url: srv.url };
}
