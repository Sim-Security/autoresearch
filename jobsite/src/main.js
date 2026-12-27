// Boot sequence and frame loop.
import * as THREE from '../vendor/three.js';
import * as cfg from './config.js';
import { MODULES } from './manifest.js';
import { createBus } from './core/bus.js';
import { rng } from './core/rng.js';
import { createState } from './core/state.js';
import { createGuard } from './core/guard.js';
import { createPhysics } from './core/physics.js';
import { createMaterials } from './core/materials.js';
import { createSigns } from './core/signs.js';
import { createProps } from './core/props.js';
import { createZones } from './core/zones.js';
import { createEngine } from './core/engine.js';
import { createInput } from './core/input.js';
import { createPlayer } from './core/player.js';
import { createInteract } from './core/interact.js';
import { Kit } from './core/kit.js';
import { createInspect, createNpcs, createMissions, createMachines, createAudio, createKnowledge } from './core/registries.js';
import { createUI } from './ui/ui.js';
const params = new URLSearchParams(location.search);
const sim = window.__sim = { THREE, cfg, Kit, rng, params, errors: [], missing: [], ready: false, modules: new Map(), time: { minutes: 420, day: 1, scale: 1, paused: false }, elapsed: 0 };
sim.fault = (where, e) => { console.error('[' + where + ']', e); if (sim.errors.length < 200) sim.errors.push(where + ': ' + (e?.stack || e)); };
addEventListener('error', (e) => sim.fault('window', e.error || e.message)); addEventListener('unhandledrejection', (e) => sim.fault('promise', e.reason));
const boot = document.getElementById('boot'), bar = document.getElementById('boot-bar'), msg = document.getElementById('boot-msg');
const progress = (k, text) => { if (bar) bar.style.width = Math.round(k * 100) + '%'; if (msg && text) msg.textContent = text; }; sim.progress = progress;
const breathe = () => new Promise((r) => setTimeout(r, 0));
async function start() {
  progress(.02, 'Unloading the truck'); sim.bus = createBus(); sim.state = createState(sim.bus); sim.state.init(); sim.guard = createGuard(); if (sim.guard.crashed && sim.state.get('settings.quality') !== 'auto') sim.state.set('settings.quality', 'auto');
  const only = params.get('only')?.split(','); if (params.get('fresh')) sim.state.reset();
  sim.physics = await createPhysics(); progress(.08, 'Setting control lines');
  const canvas = document.getElementById('view'); sim.engine = createEngine(sim, canvas); Object.assign(sim, { renderer: sim.engine.renderer, scene: sim.engine.scene, camera: sim.engine.camera });
  sim.engine.setQuality(params.get('q') || sim.state.get('settings.quality', 'auto')); sim.mats = createMaterials(sim.engine.quality); sim.signs = createSigns(sim.renderer, sim.engine.qualityName); sim.props = createProps(sim); sim.zones = createZones(sim); sim.input = createInput(sim, document.getElementById('touch')); sim.player = createPlayer(sim); sim.interact = createInteract(sim);
  sim.inspect = createInspect(sim); sim.npc = createNpcs(sim); sim.missions = createMissions(sim); sim.machines = createMachines(sim); sim.audio = createAudio(sim); sim.knowledge = createKnowledge(sim); sim.ui = createUI(sim);
  try { await Promise.race([Promise.all([...[400, 500, 600, 700, 800].map((w) => document.fonts.load(w + ' 20px Barlow')), ...[500, 600, 700].map((w) => document.fonts.load(w + ' 20px "Barlow Condensed"'))]), new Promise((r) => setTimeout(r, 1800))]); } catch { /* fallback fonts */ }
  const list = MODULES.filter((m) => !only || only.includes(m.id)); let n = 0;
  const lost = (e) => /Failed to fetch dynamically|error loading dynamically|Importing a module/i.test(String(e)); // a file did not arrive: ask again before giving it up
  const bring = async (m) => { for (let i = 0; ; i++) { try { return (await import(i ? m.path + '?again=' + i : m.path)).default; } catch (e) { if (!lost(e) || i >= 2) throw e; await new Promise((r) => setTimeout(r, 400 + 900 * i)); } } };
  const loaded = await Promise.all(list.map(async (m) => { try { const mod = await bring(m); progress(.08 + .4 * (++n / list.length)); return { m, mod }; } catch (e) { n++; if (lost(e)) { sim.missing.push(m.id); console.warn('module not loaded:', m.id); } else sim.fault('import ' + m.id, e); return null; } }));
  if (sim.missing.length && !only && window.__again?.()) return progress(.5, 'One more trip for a missing part');
  n = 0; const live = []; const LINES = { structure: 'Pouring slabs', facade: 'Hanging curtain wall', l1: 'Finishing Level 1', towercrane: 'Climbing the tower crane', npc: 'Signing in the trades', schedule: 'Loading the baseline schedule', 'content-trades': 'Printing the drawings' };
  for (const it of loaded.filter(Boolean)) { const { m, mod } = it; if (!mod) { sim.fault('module ' + m.id, 'no default export'); continue; } try { const t0 = performance.now(); await mod.init?.(sim); mod._ms = Math.round(performance.now() - t0); sim.modules.set(m.id, mod); if (mod.update || mod.fixed) live.push([m.id, mod]); } catch (e) { sim.fault('init ' + m.id, e); } progress(.48 + .4 * (++n / loaded.length), LINES[m.id]); if (n % 2) await breathe(); }
  if (sim.missing.includes('structure') || (only && !only.includes('terrain'))) fallbackGround();
  progress(.9, 'Walking the site');
  const pq = params.get('pos')?.split(',').map(Number); const sp = cfg.SITE.spawn; if (pq) sim.player.teleport(pq[0], pq[1], pq[2], (Number(params.get('yaw')) || 0) * Math.PI / 180, (Number(params.get('pitch')) || 0) * Math.PI / 180); else sim.player.teleport(sp.x, cfg.GRADE + .1, sp.z, sp.yaw * Math.PI / 180);
  for (const z of sim.zones.list) if (z.lazy === false || z.exterior || !z.bounds) { sim.zones.ensure(z); await breathe(); }
  sim.physics.step(1 / 60, () => {}); sim.zones.update(0); progress(.93, 'Toolbox talk'); // one step so that rays find everything that was just built
  // Everything the first picture needs goes to the graphics chip a little at a time, with the bar moving, instead of all inside the first frame
  sim.mats.fit(sim.scene); await sim.engine.precompile((k) => { progress(.93 + .03 * k); return breathe(); }); { const kinds = sim.engine.warm(sim.scene, true), all = sim.engine.cold; for (let left = all; left;) { left = sim.engine.warmStep(30, all - left < kinds); progress(.96 + .04 * (1 - left / all)); await breathe(); } }
  if (sim.modules.has('title') && !params.get('skip')) sim.bus.emit('boot:title'); else { sim.input.setMode('walk'); sim.bus.emit('boot:play'); }
  let last = performance.now(), held = 0;
  function tick(now, forced, quiet, drawDt, many) {
    const raw = Math.min(100, now - last); last = now; const dt = Math.min(.05, raw / 1000); sim.elapsed += dt;
    const covered = sim.ui.openApp && !document.body.classList.contains('see-through');
    try {
      if (!sim.time.paused && !sim.ui.blocking) sim.time.minutes += dt * sim.time.scale * .5; // 1 real second = 0.5 site minutes
      if (!sim.ui.blocking) { sim.player.update(dt); sim.physics.step(dt, (h) => { for (const [id, m] of live) if (m.fixed) { try { m.fixed(h, sim); } catch (e) { sim.fault('fixed ' + id, e); m.fixed = null; } } sim.player.fixed(h); }); sim.player.syncCamera(sim.physics.alpha, dt); sim.interact.update(dt); sim.zones.update(dt); }
      for (const [id, m] of live) if (m.update) { try { m.update(dt, sim); } catch (e) { sim.fault('update ' + id, e); m.faults = (m.faults || 0) + 1; if (m.faults > 5) m.update = null; } }
      sim.ui.update(dt); sim.input.endFrame(); sim.signs.sweep(); if (!forced && !quiet) sim.guard.update(dt, sim); if (quiet) { sim.scene.updateMatrixWorld(); sim.camera.updateMatrixWorld(); } else { if (sim.engine.cold) sim.engine.warmStep(covered ? 8 : 4, false, 8); if (!covered || forced) { if (many) sim.signs.look(sim.scene, sim.camera); sim.engine.render(drawDt || dt); sim.signs.work(7); } } if (!forced && !quiet) sim.engine.govern(raw);
    } catch (e) { sim.fault('frame', e); }
  }
  const loop = (t) => { if (!sim.frozen) tick(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  // test hooks (used by tools/)
  sim.step = (frames = 1, dt = 1 / 60) => { for (let i = 0; i < frames; i++) { const end = i === frames - 1; last = performance.now() - dt * 1000; sim.zones.rush = frames > 1; tick(last + dt * 1000, end, !end, Math.min(3, dt * frames), frames > 1); sim.zones.rush = false; } }; // one frame behaves like play; many frames in one go show the finished result
  sim.goto = (x, y, z, yaw = 0, pitch = 0) => { sim.player.teleport(x, y, z, yaw * Math.PI / 180, pitch * Math.PI / 180); sim.zones.update(0); };
  // The graphics chip was taken away. Vertices and pictures live only there, so the way back is a fresh start: by itself, with a lighter picture.
  const again = () => { sim.guard.close(sim); location.reload(); };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); sim.engine.paused = true; sim.state.flush(); sim.guard.lighter(); sim.ui.modal({ title: 'One moment', body: 'Your phone took the graphics memory back. Your progress is saved, and the site is opening again with a lighter picture.', dismiss: false, actions: [{ label: 'Open the site now', kind: 'primary', onClick: again }] }); setTimeout(() => { if (!document.hidden) again(); }, 3500); });
  const hide = () => { sim.state.flush(); sim.guard.close(sim); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); else { last = performance.now(); sim.guard.reopen(sim); } }); addEventListener('pagehide', hide); addEventListener('pageshow', () => sim.guard.reopen(sim));
  progress(1); sim.ready = true; boot?.classList.add('out'); setTimeout(() => boot?.remove(), 600); sim.bus.emit('boot:ready');
  if (!sim.missing.length) window.__landed?.(); else if (!only) sim.ui.modal({ title: 'Part of the site did not arrive', body: 'Your signal dropped while the site was loading, so some jobs, screens or machines are missing.\n\nMove to a better signal and open it again. Your progress is saved.', actions: [{ label: 'Carry on without', value: 0 }, { label: 'Open it again', kind: 'primary', onClick: () => { window.__landed?.(); sim.state.flush(); location.reload(); } }] });
}
function fallbackGround() { const k = new Kit(sim, {}); k.box('dirt', 25, cfg.GRADE - 1, 10, 260, 1, 220, { solid: true }); const g = k.finish(); sim.scene.add(g.detail, g.shell); }
start().catch((e) => { sim.fault('boot', e); if (msg) msg.textContent = 'The site could not open on this device: ' + (e?.message || e) + '. Reload to try again.'; });
