// Sky, light and weather play-test. Checks the numbers other modules rely on, then takes one picture per situation.
//   node tools/play.mjs tests/sky.play.mjs --size 844x390 --out /tmp/sky/shots --query "skip=1&fresh=1&q=medium&only=materials,structure,sky"
// By default it takes the CORE pictures, which fit in one shared-browser slot. SKY_SHOTS=fog,wind,2100 picks others by part of their name.
// Add any exterior or interior modules to --only to judge the light on the real site. Without an interior zone a small mock bay is built on Level 4.
const SHOTS = [
  // name, clock, weather, feet or camera position, yaw, pitch, fly
  ['0700-spawn', '07:00', 'clear', [71, -.13, 67], 0, 3], ['0700-yard', '07:00', 'clear', [20, -.13, 66], -20, 7], ['0700-sunrise', '07:00', 'clear', [-20, 8, 62], -78, 4, true], ['1000-yard', '10:00', 'clear', [70, -.13, 66], 28, 8], ['1300-yard', '13:00', 'clear', [70, -.13, 66], 28, 8], ['1300-aerial', '13:00', 'clear', [84, 34, 84], 38, -18, true],
  ['1730-yard', '17:30', 'clear', [64, -.13, 62], 62, 8], ['1810-dusk', '18:10', 'clear', [64, -.13, 62], 40, 9], ['2100-night', '21:00', 'clear', [64, -.13, 62], 40, 12],
  ['bay-0700', '07:00', 'clear', [42, 13.52, 24.4], -78, -3], ['bay-1300', '13:00', 'clear', [30, 13.52, 24.6], -105, -3], ['bay-1300-north', '13:00', 'clear', [30, 13.52, 24.6], 60, -2], ['bay-dusk', '18:20', 'clear', [30, 13.52, 24.6], -105, -3],
  ['dusk-aerial', '18:20', 'clear', [96, 20, 78], 50, -6, true], ['dusk-tower', '18:20', 'clear', [66, -.13, 58], 42, 14], ['long-0700', '07:00', 'clear', [2, 13.52, 30], -90, -4], ['long-1300', '13:00', 'clear', [2, 13.52, 30], -90, -4],
  ['rain-yard', '11:00', 'rain', [70, -.13, 66], 28, 2], ['rain-ground', '11:00', 'rain', [66, -.13, 60], 40, -24], ['rain-from-bay', '11:00', 'rain', [30, 13.52, 30.5], 180, -8], ['rain-l6', '11:00', 'rain', [14, 22.52, 20], -60, -6],
  ['snow-yard', '14:00', 'snow', [70, -.13, 66], 28, 2], ['snow-from-bay', '14:00', 'snow', [30, 13.52, 30.5], 200, -8], ['fog-yard', '08:00', 'fog', [70, -.13, 66], 28, 4], ['cloud-yard', '12:00', 'cloud', [70, -.13, 66], 28, 8], ['wind-l6', '14:00', 'wind', [14, 22.52, 20], -70, 6],
];
const CORE = ['0700-yard', '1000-yard', '1300-yard', '1730-yard', 'dusk-tower', 'bay-1300', 'rain-yard', 'snow-yard'];
export default async ({ sim, step, shot, log }) => {
  const ok = (name, c, v) => { log((c ? 'PASS ' : 'FAIL ') + name, JSON.stringify(v ?? '')); if (!c) throw new Error(name); };
  const only = process.env.SKY_SHOTS ? process.env.SKY_SHOTS.split(',') : CORE;
  await sim(() => { const S = window.__sim; S.ui?.hud?.visible?.(false); S.events = []; S.bus.on('weather:change', (e) => S.events.push(e.kind)); S.time.scale = 0; });

  // sun: rises in the east, south at midday at about 36 degrees, low in the west at closing time, gone by 18:30
  const sun = await sim(() => [420, 732, 1050, 1110].map((m) => { const s = window.__sim.sky.sunAt(m); return { m, el: +(Math.asin(s.y) * 57.2958).toFixed(1), x: +s.x.toFixed(2), z: +s.z.toFixed(2) }; }));
  ok('07:00 sun is low in the east', sun[0].el > 3 && sun[0].el < 7 && sun[0].x > .9, sun[0]); ok('midday sun is south', sun[1].el > 33 && sun[1].el < 39 && sun[1].z > .7, sun[1]); ok('17:30 sun is low in the west', sun[2].el > 1 && sun[2].el < 6 && sun[2].x < -.9, sun[2]); ok('18:30 is dusk', sun[3].el < -4 && sun[3].el > -8, sun[3]);

  // forecast and the day plan
  const fc = await sim(() => window.__sim.weather.forecast.map((d) => [d.date, d.kind, d.highC, d.gustKph, d.pop])); ok('seven day forecast starts today', fc.length === 7 && fc[0][0] === 'Tue 6 Oct', fc);
  ok('pour day is dry then wet', (await sim(() => window.__sim.weather.forecast[2].plan)).at(-1).kind === 'rain'); ok('hourly', (await sim(() => window.__sim.weather.hourly().length)) === 14);
  const later = await sim(() => { const S = window.__sim; S.time.day = 40; const f = JSON.stringify(S.weather.forecast); S.time.day = 41; void S.weather.forecast; S.time.day = 40; const same = f === JSON.stringify(S.weather.forecast); S.time.day = 1; void S.weather.forecast; return same; }); ok('later days are generated the same way every time', later);

  // wind: ten minutes of it, sampled at 10 Hz
  const wind = async (kind) => sim((kind) => { const w = window.__sim.weather; w.set(kind, { instant: true }); let lo = 1e9, hi = 0, sum = 0, jump = 0, last = w.windKph; for (let i = 0; i < 6000; i++) { w.step(.1); lo = Math.min(lo, w.windKph); hi = Math.max(hi, w.windKph); sum += w.windKph; jump = Math.max(jump, Math.abs(w.windKph - last)); last = w.windKph; } return { lo: +lo.toFixed(1), hi: +hi.toFixed(1), mean: +(sum / 6000).toFixed(1), jump: +jump.toFixed(1), jib: +w.windAt(45).toFixed(1), gust: +w.gustKph.toFixed(1), v: +(Math.hypot(w.vec.x, w.vec.z) * 3.6 - w.windKph).toFixed(3) }; }, kind);
  const calm = await wind('clear'), blow = await wind('wind'); ok('clear day is light wind', calm.mean > 5 && calm.hi < 25 && calm.lo >= 0, calm); ok('windy day gusts past a crane limit', blow.mean > 22 && blow.jib > 20 && blow.hi * 1.35 > 50 && blow.hi < 65 && blow.jump < 8, blow);

  // transitions, holding and release
  const tr = await sim(() => { const S = window.__sim, w = S.weather; w.set('clear', { instant: true }); w.set('rain', { seconds: 10 }); const a = w.precip; for (let i = 0; i < 50; i++) w.step(.1); const b = w.precip, wetMid = w.wet; for (let i = 0; i < 600; i++) w.step(.1); const c = w.precip, wet = w.wet; w.set('clear', { seconds: 5 }); for (let i = 0; i < 100; i++) w.step(.1); const drying = w.wet; w.set('fog', { minutes: 30, instant: true }); S.time.minutes += 31; w.step(.1); const back = w.kind; const events = S.events.slice(-4); S.time.minutes = 820; let jib = 0; for (let i = 0; i < 1200; i++) { w.step(.1); jib += w.windAt(45) / 1200; } S.time.minutes = 420; return { jib, a, b, c, wetMid, wet, drying, back, events }; });
  ok('rain builds smoothly', tr.a === 0 && tr.b > .2 && tr.b < .7 && tr.c > .8, tr); ok('ground gets wet and dries slowly', tr.wet > .95 && tr.drying > .8 && tr.drying < 1); ok('day one matches the crane log: about 48 km/h at the jib at 13:40, plus gusts', tr.jib > 40 && tr.jib < 60, tr.jib); ok('returns to the forecast after a hold', tr.back === 'clear' && tr.events.join() === 'rain,clear,fog,clear', tr.events);

  // a Level 4 bay to light, if no interior zone is loaded
  await sim(() => {
    const S = window.__sim; if (S.zones.get('l4') || !S.modules.has('structure')) return;
    S.zones.define({ id: 'sky-bay', name: 'Mock bay', bounds: { min: [-.5, 13.45, -.5], max: [54.5, 17.95, 36.5] }, nearDistance: 30, light: { exposure: 1.25, hemi: .7, sun: 1 }, build(k) {
      const y = 13.5; k.bar('ductGalv', [10, y + 3.4, 24.4], [47, y + 3.4, 24.4], .9, .45); k.pipe('copper', [10, y + 3.2, 25.4], [47, y + 3.2, 25.4], .03); k.pipe('pipeBlack', [10, y + 3.5, 23.4], [47, y + 3.5, 23.4], .08); for (let x = 12; x < 47; x += 2.4) { k.pipe('galv', [x, y + 3.1, 23.9], [x, y + 4.2, 23.9], .006); k.pipe('galv', [x, y + 3.1, 24.9], [x, y + 4.2, 24.9], .006); }
      for (let x = 9; x < 48; x += .4) k.box('stud', x, y, 26, .04, 3, .09, { cast: true }); k.wall('gypsum', [8.7, 23], [30, 23], y, 3, .12); k.box('lumber', 33, y, 28.5, 2.4, .5, 1.1, { solid: true }); k.box('paint', 36, y, 24, .6, 1.1, .5, { color: '#c8102e' }); k.box('ply', 38.5, y, 28, 1.2, .9, 2.4, {}); k.box('hivis', 34.5, y, 25, .4, 1.7, .25, {});
      for (let x = 11; x < 47; x += 5) for (const z of [24.9, 30]) { k.sphere('emissive', x, y + 2.75, z, .055, { color: '#ffe2b0' }); k.light(x, y + 2.7, z, {}); }
    } });
  });
  for (let i = 0; i < SHOTS.length; i++) {
    const [name, clock, kind, pos, yaw, pitch, fly] = SHOTS[i]; if (only && !only.some((o) => name.includes(o))) continue;
    const st = await sim(([clock, kind, pos, yaw, pitch, fly]) => {
      const S = window.__sim, [h, m] = clock.split(':').map(Number); S.time.minutes = h * 60 + m; S.weather.set(kind, { instant: true }); S.player.enabled = true; S.goto(...pos, yaw, pitch);
      if (fly) { S.player.enabled = false; S.player.pos.set(...pos); S.camera.position.set(...pos); S.camera.rotation.set(pitch * Math.PI / 180, yaw * Math.PI / 180, 0); S.camera.updateMatrixWorld(); }
      S.step(40); const g = S.engine.stats(); return { calls: g.calls, tris: g.tris, zone: S.zones.activeId, indoor: +S.sky.indoor.toFixed(2), exp: +S.renderer.toneMappingExposure.toFixed(2), hemi: +S.engine.hemi.intensity.toFixed(2), sun: +S.engine.sun.intensity.toFixed(2), wet: S.weather.wet };
    }, [clock, kind, pos, yaw, pitch, fly]);
    await shot(name); log(JSON.stringify(st));
  }
};
