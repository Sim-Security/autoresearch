// Shared headless-browser launcher with a machine-wide slot limit, so many agents can test at once without starving the CPU.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { serve } from './serve.mjs';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright-core'); }
const DIR = '/tmp/jobsite-slots', SLOTS = Number(process.env.JOBSITE_SLOTS || 5); fs.mkdirSync(DIR, { recursive: true }); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function slot() { for (;;) { for (let i = 0; i < SLOTS; i++) { const f = `${DIR}/${i}`; try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); const free = () => { try { if (fs.readFileSync(f, 'utf8') === String(process.pid)) fs.unlinkSync(f); } catch { /* gone */ } }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); }); return free; } catch { try { const pid = Number(fs.readFileSync(f, 'utf8')); try { process.kill(pid, 0); } catch { fs.unlinkSync(f); } } catch { /* raced */ } } } await sleep(400 + Math.random() * 400); } }
// open({size:[w,h], query:'only=l4,structure&skip=1', touch:true}) -> {page, errors, close}
export async function open({ size = [844, 390], dpr = 1, query = 'skip=1', touch = true, timeout = 240000 } = {}) {
  const free = await slot(); const srv = await serve(); const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-vsync'] });
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch }); const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + (e.stack || e))); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|fonts\.g/.test(m.text())) errors.push('console: ' + m.text().slice(0, 600)); });
  const close = async () => { await browser.close().catch(() => {}); srv.close(); free(); };
  try { await page.goto(srv.url + 'index.html?' + query, { waitUntil: 'commit' }); await page.waitForFunction(() => window.__sim?.ready || /could not open/.test(document.getElementById('boot-msg')?.textContent || ''), null, { timeout, polling: 200 }); await page.evaluate(() => { window.__sim.frozen = true; document.getElementById('boot')?.remove(); }); } catch (e) { errors.push('boot: ' + e.message + ' | ' + JSON.stringify(await page.evaluate(() => window.__sim?.errors).catch(() => null))); }
  return { page, errors, close, browser, url: srv.url };
}
