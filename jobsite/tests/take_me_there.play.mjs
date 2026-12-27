// "Take me there" for every step of every job that has a place, for every machine, and the spot for every deficiency a job asks you to find.
// After each trip: the feet are on a floor that is joined to the gate on foot, nothing leans on you, you look at the person or thing, and its button is the one on offer.
//   node tools/play.mjs tests/take_me_there.play.mjs --size 390x844 --query "skip=1&fresh=1&q=low"        PART=1/2 or PART=2/2 runs half of the jobs, ONLY=si-1,fc-3 a few
export default async ({ page, step, log, shot }) => {
  const S = (body, arg) => page.evaluate(([b, x]) => new Function('S', 'x', b)(window.__sim, x), [body, arg]), [part, parts] = (process.env.PART || '1/1').split('/').map(Number), only = (process.env.ONLY || '').split(',').filter(Boolean); let bad = 0, n = 0, pressed = 0;
  await S(`S.renderer.render0 = S.renderer.render; S.renderer.render = () => {}; if (S.incidents) S.incidents.enabled = false; S.state.set('role', 'project-coordinator'); S.state.set('onboarded', true); S.state.set('ppe', true); for (const z of S.zones.list) S.zones.ensure(z); S.audio.play = () => {}`); await step(5);
  // the ground you can reach on foot from the pedestrian gate, doors as they stand
  const cells = await S(`const { RAPIER, world, GROUPS } = S.physics, shape = new RAPIER.Capsule(.5, .28), q0 = { x: 0, y: 0, z: 0, w: 1 }, G = .2, down = { x: 0, y: -1, z: 0 }, body = S.player.body;
    const floor = (x, y, z) => { const h = S.physics.ray({ x, y: y + .75, z }, down, 1.45, { groups: GROUPS.solidRay, excludeBody: body }); return h && h.dist > .01 && h.normal.y > .6 ? h.point.y : null; }, fits = (x, y, z) => !world.intersectionWithShape({ x, y: y + .84, z }, q0, shape, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, GROUPS.player, undefined, body);
    const seen = new Map(), q = [], has = (i, j, y) => (seen.get(i + ',' + j) || []).some((v) => Math.abs(v - y) < .4), add = (i, j, y) => { if (has(i, j, y)) return; const k = i + ',' + j; (seen.get(k) || seen.set(k, []).get(k)).push(y); q.push([i, j, y]); }; let n = 0; const s = S.cfg.SITE.spawn; add(Math.round(s.x / G), Math.round(s.z / G), floor(s.x, .3, s.z));
    while (q.length && n < 900000) { const [i, j, y] = q.pop(); n++; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b, x = u * G, z = v * G; if (x < -58 || x > 108 || z < -40 || z > 72) continue; const f = floor(x, y, z); if (f == null || f - y > .44 || y - f > .6 || !(fits(x, f + .06, z) || (Math.abs(f - y) > .05 && fits(x, f + .36, z)))) continue; add(u, v, f); } }
    window.JOINED = (p) => { const I = Math.round(p.x / G), J = Math.round(p.z / G); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (has(I + a, J + b, p.y)) return true; return false; }; return n;`); log('floor cells joined to the gate', cells);
  // press the button on the job sheet and catch what it sends to the map
  await S(`window.WAY = async (again) => { const M = S.map, go = M.takeTo; let way = null, d = null; M.takeTo = (t) => { way = t; }; try { d = S.missions.impl.panel(); if (!d) return null; const b = [...document.querySelectorAll('.ms-panel .ms-acts button')].find((e) => e.textContent.includes('Take me there')); if (b) { b.click(); await new Promise((r) => setTimeout(r, 15)); } else d.close(); } finally { M.takeTo = go; }
    if (!way && !again) { const q = S.cfg.SITE.spawn; S.player.teleport(q.x, .1, q.z, 0); await new Promise((r) => setTimeout(r, 60)); return WAY(true); } return way; }`); // already standing beside it: start again from the gate
  await S(`const V = S.THREE.Vector3; window.nap = (ms) => new Promise((r) => setTimeout(r, ms)); S.ui.fade = async (fn) => { await fn(); };
    // go there, let the world run for a moment, then say what is wrong with it
    window.TRIP = async (t, want, o = {}) => {
      const wrong = [], went = await S.map.takeTo(t); if (!went) return { wrong: ['did not go'] }; const p = S.player, a = p.pos.clone(); await nap(o.nap || 240); for (let i = 0; i < 40 && o.who?.dest; i++) await nap(100);/* somebody may still be walking up to you */ const b = p.pos, f = p.forward, P = want && want(); if (Math.hypot(b.x - a.x, b.z - a.z) > .3) wrong.push('slid ' + Math.hypot(b.x - a.x, b.z - a.z).toFixed(2)); if (a.y - b.y > .25) wrong.push('fell ' + (a.y - b.y).toFixed(2)); if (!p.grounded && !o.car) wrong.push('not on a floor');
      if (!o.car && !JOINED(b)) wrong.push('not joined to the gate on foot'); if (S.npc.list.some((n) => n.shown && !n.hidden && Math.abs(n.person.pos.y - b.y) < 1.4 && Math.hypot(n.person.pos.x - b.x, n.person.pos.z - b.z) < .5)) wrong.push('inside somebody');
      if (P) { const d = P.clone().sub(p.eyePoint()), flat = Math.hypot(d.x, d.z), off = Math.abs(((Math.atan2(-d.x, -d.z) - p.yaw) * 180 / Math.PI + 540) % 360 - 180); if (flat > .3 && off > 20) wrong.push('looks ' + off.toFixed(0) + ' degrees away'); if (flat > (o.near ?? 3.4)) wrong.push('still ' + flat.toFixed(1) + ' m away'); }
      if (o.item) { const it = S.interact.current; if (it?.id !== o.item && !(o.car && it?.id === 'hoist-panel')) wrong.push('offers ' + (it ? it.id : 'nothing')); } return { wrong, at: b.toArray().map((v) => +v.toFixed(2)) };
    };`);
  await S('S.frozen = false'); const note = (tag, r) => { n++; if (r.wrong.length) { bad++; log('FAIL', tag, r.wrong.join(', '), JSON.stringify(r.at || '')); } };

  // ---- every machine
  if (part === 1 && !only.length) for (const id of await S('return S.map.machines().map((m) => m.id)')) {
    const r = await S(`return (async () => { S.player.teleport(...S.cfg.SITE.building.slice(0, 1).map(() => 43), .02, 30, 0); await nap(60); let t = S.map.machines().find((m) => m.id === x); for (let i = 0; i < 80 && t.away; i++) { await nap(250); t = S.map.machines().find((m) => m.id === x); } return TRIP(t, () => new S.THREE.Vector3().copy(S.machines.get(x).seat(S) || S.player.pos), { item: 'machine-' + x, car: x === 'material-hoist' }); })()`, id); note('machine ' + id, r); if (process.env.V) log(id, JSON.stringify(r));
  }
  log('machines done', n, 'bad', bad);

  // ---- every step with a place, asked for the way the job sheet asks
  const jobs = await S(`return [...S.missions.map.values()].map((m) => ({ id: m.id, steps: m.steps.map((s) => ({ type: s.type, npc: s.npc, interact: s.interact, machine: s.machine, ids: s.ids, r: s.r })) }))`); const list = only.length ? jobs.filter((j) => only.includes(j.id)) : jobs.filter((_, i) => i % parts === part - 1);
  for (const j of list) {
    const out = await S(`return (async () => { const I = S.missions.impl, out = []; I.start(x.id, { restart: true, force: true, brief: false }); await nap(30);
      for (let i = 0; i < x.steps.length; i++) { const s = x.steps[i]; for (let k = 0; k < 40 && I.active?.index !== i; k++) await nap(25); if (I.active?.index !== i) { out.push([i + 1, s.type, { wrong: ['the job stopped at step ' + (I.active?.index + 1)] }]); break; }
        if (/goto|talk|use|machine/.test(s.type)) { for (let k = 0; k < 60 && !S.objective?.at; k++) await nap(50); const o = S.objective, car = s.machine === 'material-hoist', here = car && !o?.at && S.map.machines().find((m) => m.id === s.machine), at = o?.at || (here && new S.THREE.Vector3(...here.at)); if (!at) out.push([i + 1, s.type, { wrong: ['has no place'] }]); else {
          const sent = await WAY();
          const t = sent || here || { name: o.text, at: [at.x, Math.max(at.y, -5), at.z] }, item = s.type === 'talk' ? 'npc:' + S.npc.get(s.npc)?.key : s.type === 'use' ? s.interact : s.type === 'machine' ? 'machine-' + s.machine : null, spot = at.clone();
          const want = s.type === 'talk' ? () => { const p = S.npc.get(s.npc).person.pos; return new S.THREE.Vector3(p.x, p.y + 1.4, p.z); } : s.type === 'goto' ? null : () => S.interact.pos(S.interact.get(item))?.clone(); const r = await TRIP(t, here?.away ? null : want, { item: here?.away ? null : item, who: s.npc && S.npc.get(s.npc), car }); r.sent = !!sent;
          if (s.type === 'goto' && !(Math.hypot(S.player.pos.x - spot.x, S.player.pos.z - spot.z) < (s.r ?? 3) && Math.abs(S.player.pos.y - spot.y) < 2.4)) r.wrong.push('step would not be done'); out.push([i + 1, s.type + ' ' + (s.npc || s.interact || s.machine || ''), r]); } }
        if (s.type === 'inspect') for (const id of s.ids || []) { const d = S.inspect.get(id); if (!d) continue; const a = S.map.standBy({ name: id, at: d.pos.toArray() }); const wrong = !a ? ['no place to stand'] : [!JOINED(new S.THREE.Vector3(...a.at)) && S.zones.at({ x: a.at[0], y: a.at[1] + 1, z: a.at[2] })?.id !== 'icra' && 'not joined to the gate on foot', Math.hypot(a.at[0] - d.pos.x, a.at[2] - d.pos.z) > 5 && 'too far to see'].filter(Boolean); out.push([i + 1, 'inspect ' + id, { wrong, at: a?.at.map((v) => +v.toFixed(2)) }]); }
        if (i === x.steps.length - 1) I.abort(); else if (I.active?.index === i) I.finishStep(100, 'test'); } return out; })()`, j);
    for (const [i, what, r] of out) { if (r.sent) pressed++; note(`${j.id}/${i} ${what}`, r); }
  }
  log(JSON.stringify(await S('return [S.missing, S.errors]'))); log(`${n} trips, ${pressed} of them sent by the button on the job sheet, ${bad} bad`); if (process.env.SHOT) { await S('S.renderer.render = S.renderer.render0'); await shot('last'); }
  if (bad) throw new Error(bad + ' trips end in the wrong place'); log('PASS take me there');
};
