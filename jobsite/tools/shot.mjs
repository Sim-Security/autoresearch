// Screenshots of the running game. The world is frozen; frames are stepped by hand so results are repeatable.
//   node tools/shot.mjs --out DIR [--only a,b,c] [--size 844x390] [--dpr 1] [--q medium] [--hud] [--shots '<json>']
//   shots: [{"name":"corridor","pos":[20,13.5,11.5],"yaw":90,"pitch":-5}, {"name":"gantt","app":"schedule","params":{}}, {"name":"x","eval":"sim.player.crouch=true","steps":30}]
//   pos = FEET position. yaw degrees: 0 north(-Z), 90 west(-X), 180 south(+Z), -90 east(+X). pitch: negative = down. "fly":true ignores physics (free camera).
import fs from 'node:fs'; import path from 'node:path'; import { open } from './browser.mjs';
const a = process.argv.slice(2), get = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }; const out = path.resolve(get('out', '/tmp/shots')); fs.mkdirSync(out, { recursive: true });
let shots = get('shots'); shots = shots ? JSON.parse(shots.startsWith('[') ? shots : fs.readFileSync(shots, 'utf8')) : [{ name: 'shot', pos: (get('pos', '71,0,67')).split(',').map(Number), yaw: Number(get('yaw', 0)), pitch: Number(get('pitch', 0)) }];
const only = get('only'); const q = `skip=1&fresh=1&q=${get('q', 'medium')}` + (only ? '&only=' + only : ''); const t0 = Date.now(); const s = await open({ size: get('size', '844x390').split('x').map(Number), dpr: Number(get('dpr', 1)), query: q, touch: !a.includes('--desktop') });
try {
  if (!a.includes('--hud')) await s.page.evaluate(() => window.__sim.ui?.hud.visible(false));
  for (const sh of shots) {
    const stat = await s.page.evaluate((sh) => {
      const sim = window.__sim; if (!sim?.ready) return null; if (sim.ui.openApp && !sh.keep) sim.ui.apps.close(); if (sh.fly) { sim.player.enabled = false; } else if (sh.pos) sim.player.enabled = true;
      if (sh.pos && !sh.fly) sim.goto(sh.pos[0], sh.pos[1], sh.pos[2], sh.yaw || 0, sh.pitch || 0); if (sh.pos && sh.fly) { sim.player.pos.set(...sh.pos); sim.camera.position.set(...sh.pos); sim.camera.rotation.set((sh.pitch || 0) * Math.PI / 180, (sh.yaw || 0) * Math.PI / 180, 0); sim.camera.updateMatrixWorld(); }
      if (sh.eval) { const r = new Function('sim', sh.eval)(sim); if (r !== undefined) sim._r = r; } if (sh.app) sim.ui.apps.open(sh.app, sh.params || {}); sim.step(sh.steps || 14); return { ...sim.engine.stats(), zone: sim.zones.activeId, result: sim._r };
    }, sh).catch((e) => ({ error: e.message }));
    if (sh.wait) { await s.page.evaluate(() => { window.__sim.frozen = false; }); await s.page.waitForTimeout(sh.wait); await s.page.evaluate(() => { window.__sim.frozen = true; }); }
    const f = path.join(out, (sh.name || 'shot') + '.png'); await s.page.screenshot({ path: f, timeout: 120000 }); console.log(f, JSON.stringify(stat));
  }
  const d = await s.page.evaluate(() => ({ missing: window.__sim.missing, missingProps: [...(window.__sim.props?.missing || [])], errors: window.__sim.errors, zones: window.__sim.zones?.list.filter((z) => z.built).map((z) => `${z.id}:${z.stats.tris}t/${z.stats.ms}ms`) })).catch(() => ({})); console.log('zones', d.zones?.join(' ')); if (d.missingProps?.length) console.log('MISSING PROPS', d.missingProps.join(', ')); if (d.errors?.length) console.log('SIM ERRORS\n' + d.errors.slice(0, 12).map((e) => e.slice(0, 700)).join('\n---\n')); if (s.errors.length) console.log('PAGE ERRORS\n' + s.errors.slice(0, 8).map((e) => e.slice(0, 700)).join('\n---\n'));
} finally { await s.close(); console.log('took', ((Date.now() - t0) / 1000).toFixed(1) + 's'); process.exit(0); }
