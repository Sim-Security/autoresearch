// Sky, sun, time of day and weather.
//   sim.weather  what the sky is doing: kind, wind, temperature, wetness, forecast (see createWeather)
//   sim.sky      elevation and azimuth of the sun in degrees, day 0..1, night 0..1, lightsOn (also bus event 'sky:lights' {on}), indoor 0..1
//                (how roofed-over the camera is), setTime(minutes), sunAt(minutes), uniforms (the live sky colours, for glass that reflects them)
// Lighting is written to engine.sunDir, engine.sun.color, engine.hemi and engine.base; the engine multiplies base by zone.light.
// Sky colours are display colours (sRGB, not tone mapped) because three.js applies fog after tone mapping: that is what lets
// the horizon, the haze on distant buildings and scene.fog be exactly the same colour.
import * as THREE from '../../vendor/three.js';
import { GRADE, PLAN, LEVELS, SITE, SLAB, F2F } from '../config.js';

const DEG = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
const vec = (x = 0, y = 0, z = 0, w = 0) => ({ x, y, z, w });      // plain object uniforms: shared by reference with every material
const put = (u, a, k = 1) => { u.x = a[0] * k; u.y = a[1] * k; u.z = a[2] * k; };

// ---- sun ---------------------------------------------------------------------------------------------------------------
// Early October at 50 degrees north, clock time: up about 06:30, highest (36 degrees) at 12:12, down about 17:55, dark by 18:30.
const LAT = 50 * DEG, DECL = -4 * DEG, SOLAR_NOON = 732, LIGHT_MIN = 8 * DEG;
export function sunAt(minutes, out = { x: 0, y: 0, z: 0 }) {
  const H = (minutes - SOLAR_NOON) / 4 * DEG;
  out.x = -Math.cos(DECL) * Math.sin(H);
  out.y = Math.sin(LAT) * Math.sin(DECL) + Math.cos(LAT) * Math.cos(DECL) * Math.cos(H);
  out.z = Math.sin(LAT) * Math.cos(DECL) * Math.cos(H) - Math.cos(LAT) * Math.sin(DECL);
  return out;
}

// Look of a clear sky by sun elevation in degrees. Everything between two rows is blended.
// elevation, zenith, horizon (= fog), glow round the sun, sunlight colour, sunlight, sky light, bounce light, sky light amount, exposure, cloud lit, cloud shaded
const LOOK = [
  [-18, '#070c18', '#171d2c', '#000000', '#b4c5e8', .75, '#8a9cc4', '#5a5b62', 1.12, 1.42, '#222a3c', '#0d121d'],
  [-9, '#0f1c38', '#2c3448', '#3a1c0c', '#b4c5e8', .60, '#92a4cc', '#5f5f64', 1.22, 1.38, '#3d4660', '#161d2e'],
  [-5, '#1d345f', '#625d72', '#8a4018', '#b8c4e0', .22, '#9dadd2', '#6a666a', 1.38, 1.30, '#8f6e76', '#2f3953'],
  [-1.5, '#34588f', '#a98a8c', '#c25a26', '#ff8038', .45, '#a8b6d5', '#7d736c', 1.28, 1.2, '#e79a78', '#6a6480'],
  [2, '#4272ab', '#cba692', '#c4682a', '#ff9a4c', 2.4, '#bcc8e0', '#978a7e', 1.46, 1.22, '#ffc391', '#927f92'],
  [5, '#4679b6', '#cfbca8', '#b06c2c', '#ffb068', 3.3, '#c6d0e4', '#a29280', 1.60, 1.22, '#ffdcb4', '#a493a0'],
  [12, '#4782c6', '#d0d5d3', '#5a4020', '#ffd9a4', 3.15, '#c3d5ee', '#9a8d7c', 1.38, 1.06, '#fff3e0', '#a7b0c0'],
  [24, '#3f7dc8', '#c5d6e3', '#2a2014', '#ffeed4', 3.0, '#cbddf3', '#9a8f80', 1.24, 1, '#ffffff', '#a6b5c8'],
  [40, '#3a77c4', '#bdd2e5', '#1a150c', '#fff4e2', 3.05, '#cfe3f5', '#9c9182', 1.24, 1, '#ffffff', '#a4b4c8'],
].map((r) => r.flatMap((v) => (typeof v === 'string' ? hex(v) : v)));
// offsets into a flattened row
const L = { zen: 1, hor: 4, glow: 7, sun: 10, sunI: 13, sky: 14, ground: 17, hemi: 20, expo: 21, lit: 22, dark: 25 };

// ---- weather kinds -----------------------------------------------------------------------------------------------------
// cover 0..1 low cloud, soft edges, cirrus, grey 0..1 how much the kind's own colours replace the clear sky, sun and sky light multipliers,
// haze start (m) and full haze (share of draw distance), rain or snow amount, snow 0/1, wind and gust km/h at 10 m, temperature offset
const KIND = {
  clear: { label: 'Clear', cover: .30, soft: .20, cirrus: .45, grey: 0, sun: 1, hemi: 1, near: 60, far: 1.1, precip: 0, snow: 0, wind: 9, gust: 17, dT: 0, hor: '#c5d6e3', zen: '#4a80c0', lit: '#ffffff', dark: '#a6b5c8' },
  cloud: { label: 'Overcast', cover: .95, soft: .46, cirrus: 0, grey: .94, sun: .20, hemi: 1.12, near: 45, far: 1.0, precip: 0, snow: 0, wind: 14, gust: 25, dT: -2, hor: '#bfc6ca', zen: '#8f9ba5', lit: '#d3d8db', dark: '#8d979f' },
  wind: { label: 'Windy', cover: .52, soft: .16, cirrus: .8, grey: .14, sun: .96, hemi: 1, near: 50, far: 1.05, precip: 0, snow: 0, wind: 29, gust: 46, dT: -2, hor: '#cbd2d3', zen: '#5b86ba', lit: '#ffffff', dark: '#93a2b4' },
  rain: { label: 'Rain', cover: 1, soft: .55, cirrus: 0, grey: 1, sun: .05, hemi: .98, near: 10, far: .70, precip: .85, snow: 0, wind: 21, gust: 34, dT: -4, hor: '#a3abb0', zen: '#7c868e', lit: '#a2aab0', dark: '#78828a' },
  snow: { label: 'Snow', cover: 1, soft: .6, cirrus: 0, grey: 1, sun: .07, hemi: 1.22, near: 5, far: .52, precip: .8, snow: 1, wind: 13, gust: 24, dT: -7, hor: '#cacfd3', zen: '#b0b7bd', lit: '#cbd0d4', dark: '#b1b8be' },
  fog: { label: 'Fog', cover: 1, soft: .7, cirrus: 0, grey: 1, sun: .16, hemi: 1.08, near: 2, far: .30, precip: 0, snow: 0, wind: 3, gust: 6, dT: -3, hor: '#c2c7c8', zen: '#b6bcbf', lit: '#c3c8ca', dark: '#bac0c2' },
};
export const WEATHER_KINDS = Object.keys(KIND);
const NUM = ['cover', 'soft', 'cirrus', 'grey', 'sun', 'hemi', 'near', 'far', 'precip', 'snow', 'wind', 'gust', 'dT'], COL = ['hor', 'zen', 'lit', 'dark'];
const pack = (k) => [...NUM.map((n) => k[n]), ...COL.flatMap((c) => hex(k[c]))];
const PACKED = Object.fromEntries(Object.entries(KIND).map(([id, k]) => [id, pack(k)]));
const W = Object.fromEntries([...NUM.map((n, i) => [n, i]), ...COL.map((c, i) => [c, NUM.length + i * 3])]);

// ---- forecast ----------------------------------------------------------------------------------------------------------
// Day 1 is Tuesday 6 October 2026. Each day: high, low, plan of [from minute, kind]. Hand written for the first week because the story leans on it
// (a crane wind day, and a Level 6 pour on Thursday with rain arriving after lunch), generated from a seed after that.
const WEEK = {
  1: { hi: 14, lo: 1, plan: [[0, 'clear'], [690, 'wind'], [850, 'rain'], [890, 'wind'], [950, 'clear']], text: 'Clear, calm and 1 C at 07:00, frost on the decks. Wind building through the morning, gusts to 61 km/h at the crane about 13:40, a short shower after 14:00, clearing by 16:00.',
    // the anemometer strip on the crane that day: minute, wind, gust at jib height
    strip: [[420, 14, 22], [540, 20, 31], [660, 28, 42], [780, 36, 47], [820, 48, 61], [870, 44, 58], [930, 30, 43], [1020, 18, 29], [1200, 10, 18]] },
  2: { hi: 11, lo: 4, plan: [[0, 'cloud'], [540, 'wind'], [1020, 'cloud']], text: 'Strong west wind from 09:00. Expect crane hold points most of the day.' },
  3: { hi: 9, lo: 4, plan: [[0, 'cloud'], [870, 'rain']], text: 'Dry and calm to early afternoon, rain from about 14:30.' },
  4: { hi: 7, lo: 3, plan: [[0, 'rain'], [660, 'cloud']], text: 'Rain clearing by 11:00, then overcast.' },
  5: { hi: 6, lo: -2, plan: [[0, 'clear']], text: 'Frost overnight, clear and cold.' },
  6: { hi: 9, lo: 1, plan: [[0, 'cloud'], [780, 'clear']], text: 'Cloud breaking up after lunch.' },
  7: { hi: 10, lo: 2, plan: [[0, 'fog'], [560, 'clear']], text: 'Fog until about 09:20, then clear.' },
  8: { hi: 2, lo: -4, plan: [[0, 'cloud'], [480, 'snow'], [840, 'cloud']], text: 'First flurries of the season from 08:00.' },
};
const dayPlan = (sim, day) => WEEK[day] || (WEEK[day] = makeDay(sim.rng('weather-' + day), day));
function makeDay(r, day) {
  const cold = Math.min(16, (day - 8) * .22), hi = Math.round(r.range(4, 11) - cold), lo = hi - r.int(5, 9);
  const wet = hi <= 2 ? 'snow' : 'rain', a = r.pick(['clear', 'clear', 'cloud', 'cloud', 'fog', wet]), b = r.pick(['clear', 'cloud', 'cloud', 'wind', wet]), at = r.int(17, 28) * 30;
  const say = { clear: 'clear', cloud: 'overcast', wind: 'windy', rain: 'rain', snow: 'snow', fog: 'fog' }, hm = `${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`;
  return { hi, lo, plan: a === b ? [[0, a]] : [[0, a], [at, b]], text: a === b ? `${KIND[a].label} all day.` : `${KIND[a].label} at first, ${say[b]} from about ${hm}.` };
}
const JIB = Math.pow(45 / 10, .2);          // wind at jib height against wind at 10 m
const stripAt = (p, minutes, col) => { const s = p.strip; if (minutes <= s[0][0]) return s[0][col] / JIB; for (let i = 1; i < s.length; i++) if (minutes <= s[i][0]) return mix(s[i - 1][col], s[i][col], (minutes - s[i - 1][0]) / (s[i][0] - s[i - 1][0])) / JIB; return s[s.length - 1][col] / JIB; };
const planKind = (p, minutes) => { let k = p.plan[0][1]; for (const [m, kind] of p.plan) if (minutes >= m) k = kind; return k; };
// Coldest just before dawn, warmest at about 15:00
const tempAt = (p, minutes) => { const t = minutes < 380 ? (minutes + 540) / 920 : minutes < 900 ? 1 - (minutes - 380) / 520 : (minutes - 900) / 920; return mix(p.hi, p.lo, .5 - .5 * Math.cos(clamp(t) * Math.PI)); };
const dateOf = (day) => new Date(Date.UTC(2026, 9, 5 + day)).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(',', '');

// sim.weather. Read it freely, change it with set().
//   kind, label          'clear|cloud|wind|rain|snow|fog'
//   windKph              live wind at 10 m above ground, gusts included (what an anemometer shows right now)
//   gustKph              strongest gust over the last couple of minutes
//   meanKph, windDir     steady wind, and the direction it blows TOWARD in radians (0 = +X east, PI/2 = +Z south)
//   vec                  live wind as {x,y,z} in m/s at 10 m;  windAt(height) live km/h at a height above ground (jib, L6 deck)
//   tempC, precip 0..1, wet 0..1 (ground wetness, lags the rain), snowCover 0..1
//   set(kind, {seconds: blend time (14), instant, minutes: hold for this many site minutes then return to the forecast, windKph, gustKph, tempC, precip})
//   release()            hand control back to the forecast;  forecast: today and the next six days;  hourly(day): 06:00 to 19:00
function createWeather(sim) {
  const from = PACKED.clear.slice(), to = PACKED.clear.slice(), cur = PACKED.clear.slice(); let t = 1, dur = 1, clock = 40, hold = 0, holdDay = 0, tempSet = null, fDay = 0, fc = [];
  const r = sim.rng('wind'), gust = { t0: 0, len: 1, peak: 0, next: 46 };
  const w = {
    kind: 'clear', label: 'Clear', params: cur, windKph: 9, gustKph: 14, meanKph: 9, windDir: .3, vec: vec(2.4, 0, .7), tempC: 4, precip: 0, wet: 0, snowCover: 0, auto: true, autoWet: true,
    get changing() { return t < 1; }, get isSnow() { return cur[W.snow] > .5; },
    windAt(height) { return w.windKph * Math.pow(Math.max(height, 3) / 10, .2); },
    set(kind, o = {}) { if (!KIND[kind]) { console.warn('unknown weather', kind); return w; } w.auto = false; hold = o.minutes ? sim.time.minutes + o.minutes : 0; holdDay = sim.time.day; change(kind, o); return w; },
    release() { w.auto = true; tempSet = null; return w; },
    get forecast() { const d = sim.time.day; if (fDay !== d) { fDay = d; fc = Array.from({ length: 7 }, (_, i) => forecastDay(sim, d + i)); } return fc; },
    hourly(day = sim.time.day) { const p = dayPlan(sim, day); return Array.from({ length: 14 }, (_, i) => { const m = (i + 6) * 60, k = planKind(p, m); return { h: i + 6, kind: k, label: KIND[k].label, tempC: Math.round(tempAt(p, m)), windKph: Math.round(p.strip ? stripAt(p, m, 1) : KIND[k].wind), gustKph: Math.round(p.strip ? stripAt(p, m, 2) : KIND[k].gust), pop: KIND[k].precip ? 80 : k === 'cloud' ? 30 : 5 }; }); },
    describe() { return `${w.label}, ${Math.round(w.tempC)} °C, wind ${Math.round(w.meanKph)} km/h gusting ${Math.round(Math.max(w.gustKph, w.meanKph))}`; },
  };
  function change(kind, o) {
    const was = w.kind; for (let i = 0; i < cur.length; i++) from[i] = cur[i]; const p = PACKED[kind]; for (let i = 0; i < p.length; i++) to[i] = p[i]; const plan = dayPlan(sim, sim.time.day);
    if (w.auto && plan.strip && kind === 'rain') to[W.precip] = .55;         // a passing shower, not a soaking
    if (!to[W.precip]) to[W.snow] = from[W.snow];              // keep flakes as flakes while the last of them fade out
    else if (!from[W.precip]) from[W.snow] = to[W.snow];
    if (o.windKph != null) { to[W.wind] = o.windKph; to[W.gust] = Math.max(o.gustKph ?? o.windKph * 1.6, o.windKph); } else if (o.gustKph != null) to[W.gust] = o.gustKph;
    if (o.precip != null) to[W.precip] = clamp(o.precip); tempSet = o.tempC ?? null; w.kind = kind; w.label = KIND[kind].label; t = 0; dur = Math.max(.01, o.seconds ?? 14);
    if (o.instant) { t = 1; for (let i = 0; i < cur.length; i++) cur[i] = to[i]; w.wet = kind === 'rain' ? 1 : kind === 'fog' ? .3 : 0; w.snowCover = kind === 'snow' ? .8 : 0; w.meanKph = to[W.wind]; w.gustKph = to[W.gust]; w.jumped = true; w.step(0); }
    sim.bus.emit('weather:change', { kind, from: was, label: w.label, weather: w });
  }
  w.step = (dt) => {
    const { minutes, day } = sim.time, plan = dayPlan(sim, day), m = ((minutes % 1440) + 1440) % 1440;
    if (!w.auto && (day !== holdDay || (hold && minutes > hold))) w.release();
    if (w.auto) { const k = planKind(plan, m); if (k !== w.kind) change(k, { seconds: 24 }); }
    if (t < 1) { t = Math.min(1, t + dt / dur); const e = t * t * (3 - 2 * t); for (let i = 0; i < cur.length; i++) cur[i] = mix(from[i], to[i], e); }
    if (w.auto && plan.strip) { cur[W.wind] = stripAt(plan, m, 1); cur[W.gust] = stripAt(plan, m, 2); }
    // wind: a slow wander, gusts that build and die over several seconds, and a little turbulence on top
    clock += dt; const a = clock, slow = .5 * Math.sin(a * .037 + 1.3) + .3 * Math.sin(a * .101 + 4.1) + .2 * Math.sin(a * .233), mean = cur[W.wind] * (1 + .24 * slow);
    if (a > gust.next) { gust.t0 = a; gust.len = 4 + 7 * r(); gust.peak = .55 + .6 * r(); gust.next = a + gust.len + 5 + 20 * r(); }
    const u = (a - gust.t0) / gust.len, env = u < 1 ? Math.sin(Math.PI * Math.pow(u, .7)) ** 2 : 0, turb = .05 * mean * (Math.sin(a * 1.9) + .6 * Math.sin(a * 4.3 + 2));
    w.meanKph = mean; w.windKph = Math.max(0, mean + env * gust.peak * (cur[W.gust] - cur[W.wind]) + turb); w.gustKph = w.windKph > w.gustKph ? w.windKph : Math.max(w.windKph, w.gustKph - dt * (.04 + .004 * w.gustKph));
    w.windDir = .28 + .35 * Math.sin(a * .021 + .6) + .16 * Math.sin(a * .13); const ms = w.windKph / 3.6; w.vec.x = Math.cos(w.windDir) * ms; w.vec.z = Math.sin(w.windDir) * ms;
    const want = tempSet ?? tempAt(plan, m) + cur[W.dT] * (w.auto ? .4 : 1); w.tempC += (want - w.tempC) * Math.min(1, dt * .25);
    w.precip = cur[W.precip]; const raining = cur[W.snow] < .5 ? w.precip : 0, snowing = cur[W.snow] >= .5 ? w.precip : 0;
    const wetTo = raining > .05 ? 1 : w.kind === 'fog' ? .3 : 0; w.wet = clamp(w.wet + (wetTo > w.wet ? dt / 28 * Math.max(.3, raining) : -dt / 200)); w.snowCover = clamp(w.snowCover + (snowing > .05 ? dt / 90 * snowing : -dt / (w.tempC > 1 ? 120 : 900)));
  };
  return w;
}
function forecastDay(sim, day) {
  const p = dayPlan(sim, day), kinds = Array.from({ length: 43 }, (_, i) => planKind(p, 420 + i * 15)), rank = { snow: 6, rain: 5, wind: 4, fog: 3, cloud: 2, clear: 1 };
  const kind = kinds.reduce((a, b) => (rank[b] > rank[a] ? b : a)), wind = Math.round(p.strip ? Math.max(...p.strip.map((r) => r[1])) / JIB : Math.max(...kinds.map((k) => KIND[k].wind))), g = Math.round(p.strip ? Math.max(...p.strip.map((r) => r[2])) / JIB : Math.max(...kinds.map((k) => KIND[k].gust))), wetH = kinds.filter((k) => KIND[k].precip).length / 4;
  return { day, date: dateOf(day), kind, label: KIND[kind].label, text: p.text, highC: p.hi, lowC: p.lo, windKph: wind, gustKph: g, pop: wetH ? 45 + Math.min(45, Math.round(wetH) * 6) : kind === 'cloud' ? 25 : 5, wetHours: wetH, plan: p.plan.map(([at, k]) => ({ at, kind: k })) };
}

// ---- shaders -----------------------------------------------------------------------------------------------------------
// Three additions to three's own material shaders, driven by shared uniforms so they cost no per-material work:
//  1. haze takes on the glow around a low sun, so distant buildings melt into the same light as the sky behind them
//  2. sky light fades with depth into the building: daylight at the slab edge, temporary lighting further in, whichever side you look from
//  3. ground that is open to the sky darkens and shines when wet, holds puddles, and whitens with snow
// The uniforms are only live while the site itself is being drawn, so models shown inside tablet apps are not affected.
const box4 = (r, pad) => vec(r[0] - pad, r[1] - pad, r[2] + pad, r[3] + pad), TR = SITE.gcTrailer;
const site = { siteGlow: { value: vec() }, siteSun: { value: vec(0, 1, 0) }, siteWet: { value: vec() }, siteOut: { value: vec(1, 1, 1) }, siteIn: { value: vec(1, 1, 1) }, siteBox: { value: box4(PLAN.building, .15) }, siteRoom: { value: box4(TR.rect, -.05) } };
const live = { siteGlow: vec(), siteSun: vec(0, 1, 0), siteWet: vec(), siteOut: vec(1, 1, 1), siteIn: vec(1, 1, 1) }, LIVE = Object.keys(live);
const copy = (d, s) => { d.x = s.x; d.y = s.y; d.z = s.z; d.w = s.w; }, OFF = { siteGlow: vec(), siteSun: vec(0, 1, 0), siteWet: vec(), siteOut: vec(1, 1, 1), siteIn: vec(1, 1, 1) };
const GLOW = 'float glowLobe(float s){ float a = s * s; a *= a; return a * (.4 + .6 * a * a); }';
let patched = false;
function patchMaterials() {
  if (patched) return; patched = true; const C = THREE.ShaderChunk, lit = 'defined(USE_FOG) && (defined(STANDARD) || defined(LAMBERT) || defined(PHONG) || defined(TOON))';
  for (const id of ['physical', 'standard', 'lambert', 'phong', 'toon']) Object.assign(THREE.ShaderLib[id].uniforms, site);
  C.fog_pars_fragment += `\n#if ${lit}\nuniform vec3 siteGlow;\nuniform vec3 siteSun;\n${GLOW}\n#endif\n`;
  C.fog_fragment = `#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogT = clamp( ( vFogDepth - fogNear ) / ( fogFar - fogNear ), 0., 1. );
		float fogFactor = mix( 1. - ( 1. - fogT ) * ( 1. - fogT ) * ( 1. - fogT ), fogT * fogT * ( 3. - 2. * fogT ), smoothstep( 4., 40., fogNear ) ); // thick air closes in fast, clear air only shows far away
	#endif
	vec3 hazeColor = fogColor;
	#if ${lit}
		hazeColor = 1. - ( 1. - hazeColor ) * ( 1. - siteGlow * glowLobe( max( - dot( normalize( vViewPosition ), siteSun ), 0.0 ) ) );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeColor, fogFactor );
#endif`;
  C.normalmap_pars_fragment += `
#if defined( STANDARD ) || defined( LAMBERT )
uniform vec4 siteWet, siteBox, siteRoom;
uniform vec3 siteOut, siteIn;
vec3 sitePos; float siteDeep, siteSeam = 1.;
float siteHash( vec2 p ) { p = fract( p * vec2( .1031, .1030 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
float siteNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f *= f * ( 3. - 2. * f ); return mix( mix( siteHash( i ), siteHash( i + vec2( 1, 0 ) ), f.x ), mix( siteHash( i + vec2( 0, 1 ) ), siteHash( i + vec2( 1, 1 ) ), f.x ), f.y ); }
#endif
`;
  const weathering = (std) => `{
	vec3 sp = sitePos = cameraPosition - vViewPosition * mat3( viewMatrix ); // where this pixel is on site
	vec2 ea = min( sp.xz - siteBox.xy, siteBox.zw - sp.xz ), eb = min( sp.xz - siteRoom.xy, siteRoom.zw - sp.xz ); float edge = min( ea.x, ea.y );
	siteDeep = sp.y > ${(LEVELS.l6.y - .1).toFixed(2)} || edge < 0. ? 0. : sp.y < -.2 ? 1. : .3 + .7 * smoothstep( 0., 8., edge );
	// a shadow map leaks a bright line where a wall meets the slab above it. No sun can reach there more than a step in from the edge
	siteSeam = 1. - step( 1.6, edge ) * step( sp.y, ${(LEVELS.l6.y - .1).toFixed(2)} ) * smoothstep( ${(F2F - SLAB - .24).toFixed(2)}, ${(F2F - SLAB - .15).toFixed(2)}, mod( sp.y - ${LEVELS.b1.y.toFixed(2)}, ${F2F.toFixed(2)} ) );
	if ( min( eb.x, eb.y ) > 0. && sp.y > ${(TR.floor - .1).toFixed(2)} && sp.y < ${(TR.floor + TR.h).toFixed(2)} ) siteDeep = 1.;
	#ifndef SITE_OWN_WET
	if ( siteDeep == 0. && siteWet.x + siteWet.y > .01 ) {
		float up = clamp( dot( nonPerturbedNormal, viewMatrix[ 1 ].xyz ), 0., 1. ), wet = siteWet.x * mix( .45, 1., up ), puddle = 0.;
		float n = siteNoise( sp.xz * .42 ) * .62 + siteNoise( sp.xz * 1.7 + 7. ) * .28 + siteNoise( sp.xz * 6.3 ) * .10;
		puddle = siteWet.x * smoothstep( .60, .70, n ) * smoothstep( .985, .998, up ) * ( 1. - siteWet.y ) * ( 1. - smoothstep( 30., 80., vViewPosition.z ) );
		diffuseColor.rgb *= mix( 1., .66, wet ) * mix( 1., .72, puddle );
		${std ? 'roughnessFactor = mix( mix( roughnessFactor, roughnessFactor * .45, wet ), .06, puddle ); normal = normalize( mix( normal, nonPerturbedNormal, puddle ) );' : ''}
		float white = clamp( siteWet.y * 1.7 - n * .8, 0., 1. ) * smoothstep( .55, .85, up );
		diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .80, .83, .87 ), white );
		${std ? 'roughnessFactor = mix( roughnessFactor, .9, white );' : ''}
	}
	#endif
}
`;
  C.lights_physical_fragment = weathering(true) + C.lights_physical_fragment; C.lights_lambert_fragment = weathering(false) + C.lights_lambert_fragment;
  C.lights_fragment_begin = C.lights_fragment_begin.replace('? getShadow( directionalShadowMap', '? siteSeam * getShadow( directionalShadowMap');
  C.lights_fragment_begin += '\n#if ( defined( STANDARD ) || defined( LAMBERT ) ) && defined( RE_IndirectDiffuse )\nirradiance *= mix( siteOut, siteIn, siteDeep );\n#endif\n';
}

const SKY_VERT = `varying vec3 vDir;
void main(){ vec2 p = position.xy; vDir = vec3((p.x + projectionMatrix[2][0]) / projectionMatrix[0][0], (p.y + projectionMatrix[2][1]) / projectionMatrix[1][1], -1.) * mat3(viewMatrix); gl_Position = vec4(p, 1., 1.); }`;
const SKY_FRAG = `uniform vec3 uHor, uZen, uGlow, uSun, uLit, uDark, uSunDir, uMoonDir; uniform vec4 uCloud, uDrift; uniform vec2 uNight; uniform sampler2D uNoise; varying vec3 vDir;
${GLOW}
float hash(vec3 p){ p = fract(p * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
void main(){
  vec3 d = normalize(vDir); float y = max(d.y, 0.), s = max(dot(d, uSunDir), 0.), q = 1. - s;
  vec3 glow = uGlow * glowLobe(s), c = 1. - (1. - mix(uHor, uZen, 1. - exp(-y * 3.6))) * (1. - glow * exp(-y * 3.2));
  if (uNight.x > .02 && d.y > 0.) {
    vec3 g = d * 170., id = floor(g); float h = hash(id); vec3 o = fract(g) - .5;
    c += vec3(.85, .9, 1.) * step(.9965, h) * smoothstep(.34, .05, length(o)) * (.35 + .65 * fract(h * 913.)) * uNight.x * smoothstep(.03, .35, y);
    float m = 1. - dot(d, uMoonDir); c += vec3(.82, .87, .95) * uNight.x * ((1. - smoothstep(.00012, .00016, m)) * .9 + exp(-m * 260.) * .16);
  }
  vec2 p = d.xz / (y + .12); float veil = 0.;
  vec3 sunny = uSun * (exp(-q * 700.) * .55 + exp(-q * 70.) * .22);
  if (d.y > .004) {
    float melt = smoothstep(.004, .13, y);
    if (uCloud.w > .01) { vec2 hp = vec2(p.x * .05 + p.y * .025, p.y * .075 - p.x * .03) + uDrift.zw; float ci = texture2D(uNoise, hp).b * .75 + texture2D(uNoise, hp * 3.1).b * .25; c = mix(c, uLit, smoothstep(.55, 1.05, ci) * uCloud.w * melt * .8); }
    vec2 uv = p * .115 + uDrift.xy; float n = texture2D(uNoise, uv).r, n2 = texture2D(uNoise, uv * 3.7 + uDrift.xy * .6).g, n3 = texture2D(uNoise, uv * 13.1).g;
    float f = n * .66 + n2 * .23 + n3 * .11, th = mix(.80, .02, uCloud.x), a = smoothstep(th, th + uCloud.y, f) * uCloud.z;
    float l = texture2D(uNoise, uv + uSunDir.xz * .03).r * .66 + texture2D(uNoise, (uv + uSunDir.xz * .012) * 3.7 + uDrift.xy * .6).g * .23 + n3 * .11;
    float shade = clamp(.62 + (f - l) * 3.2 - (f - th) * .75 + (1. - a) * .3, 0., 1.);
    vec3 cc = mix(uDark, uLit, shade) + glow * (1. - a * .6) + sunny * (1. - a) * .5;
    a *= melt; veil = a; c = mix(c, cc, a * mix(1., .72, exp(-y * 6.)));
  }
  float open = 1. - veil; c = 1. - (1. - min(c, 1.)) * (1. - clamp(sunny * (.25 + .75 * open * open), 0., 1.)); c = mix(c, max(c, uSun * 1.05), (1. - smoothstep(.000045, .000065, q)) * uNight.y * open * open);
  c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;
  gl_FragColor = vec4(c, 1.);
}`;

// Rain, snow, splashes and wind-blown leaves: one instanced quad. Each drop lives in a box that wraps round the camera, and is hidden
// below the highest solid surface over its position (roof map), so it never falls indoors but is seen falling outside every opening.
const FALL_VERT = `attribute vec4 seed; uniform vec3 uCam, uFall, uVel; uniform vec4 uAmt; uniform float uTime, uPx; uniform sampler2D uRoof; varying vec2 vQ; varying vec4 vC;
float roof(vec2 xz){ return texture2D(uRoof, (floor(xz + .5) + .5) / ${64}.).r; }
vec3 wrap(vec3 p, vec3 box, vec3 c){ return mod(p - c, box) - box * .5 + c; }
void main(){
  vQ = position.xy; float rnd = fract(seed.w * 17.31), kind, keep; vec3 P, X, Y;
  gl_Position = vec4(2., 2., 2., 1.); vC = vec4(0.);
  if (uAmt.y < .5) { kind = seed.w < .16 ? 2. : 0.; } else kind = uAmt.y < 1.5 ? 1. : 3.;
  if (fract(seed.w * 7.13 + .5) > uAmt.x) return;
  if (kind == 2.) {
    float k = uTime * 3.4 + rnd * 9., f = fract(k), id = floor(k); vec2 h = fract(sin(vec2(dot(vec2(seed.x, id), vec2(12.9, 78.2)), dot(vec2(seed.y, id), vec2(39.3, 11.1)))) * 43758.5);
    P = vec3(uCam.x + (h.x - .5) * 17., 0., uCam.z + (h.y - .5) * 17.); P.y = roof(P.xz) + .012; if (abs(P.y - uCam.y) > 9.) return;
    float r = .012 + .034 * f; X = vec3(viewMatrix[0][0], 0., viewMatrix[2][0]); X = normalize(X) * r; Y = vec3(0., r * .9, 0.); P += Y; vC = vec4(uAmt.zzz, .55 * (1. - f)); vQ.y -= f * .35;
  } else {
    bool far = seed.w > .45; vec3 box = far ? vec3(38., 20., 38.) : vec3(14., 10., 14.); float v = .85 + .3 * rnd; if (kind == 1.) box *= .8;
    vec3 c = uCam + vec3(0., far ? 5. : 1.5, 0.); if (kind == 3.) { box.y = far ? 7. : 4.; c.y = uCam.y + .6; }
    P = seed.xyz * box + uFall * v;
    if (kind == 1.) P += vec3(sin(uTime * (.6 + rnd) + seed.x * 40.), 0., cos(uTime * (.5 + rnd) + seed.z * 40.)) * .35;
    if (kind == 3.) P += vec3(0., sin(uTime * (1.1 + rnd * 1.7) + seed.x * 50.) * .5, cos(uTime * (.9 + rnd) + seed.y * 30.) * .6);
    P = wrap(P, box, c); if (P.y < roof(P.xz)) return;
    vec3 to = uCam - P; float dist = length(to), fade = smoothstep(.8, 2.2, dist) * (1. - smoothstep(.36, .5, max(abs(P.x - uCam.x) / box.x, abs(P.z - uCam.z) / box.z)));
    if (kind == 0.) { vec3 ax = normalize(uVel); float w = far ? .0050 : .0032, W = max(w, dist * uPx * .62); X = normalize(cross(ax, to)) * W; Y = ax * (far ? .55 : .30) * (.8 + .5 * rnd); vC = vec4(uAmt.zzz, fade * (far ? .58 : .60) * min(1., pow(w / W, .6))); }
    else {
      float r = kind == 3. ? .022 + .02 * rnd : .010 + .014 * rnd, R = max(r, dist * uPx * .8); vec3 cx = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), cy = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      if (kind == 3.) { float a = uTime * (3. + 5. * rnd) + seed.y * 20.; X = (cx * cos(a) + cy * sin(a)) * R; Y = (cy * cos(a) - cx * sin(a)) * R * abs(cos(a * .7)); vC = vec4(mix(vec3(.62, .36, .12), vec3(.70, .56, .20), fract(rnd * 5.)) * uAmt.z, fade * .95 * min(1., r / R)); }
      else { X = cx * R; Y = cy * R; vC = vec4(vec3(uAmt.z), fade * .92 * min(1., r * 1.6 / R)); }
    }
  }
  vC.w *= uAmt.w; gl_Position = projectionMatrix * viewMatrix * vec4(P + X * position.x + Y * position.y, 1.); vQ = vec2(vQ.x, vQ.y + kind * 10.);
}`;
const FALL_FRAG = `varying vec2 vQ; varying vec4 vC;
void main(){ float k = floor((vQ.y + 5.) / 10.); vec2 q = vec2(vQ.x, vQ.y - k * 10.); float a;
  if (k < .5) a = (1. - q.x * q.x) * smoothstep(-1., .2, q.y) * smoothstep(1., .7, q.y);
  else if (k < 1.5) a = smoothstep(1., .25, length(q));
  else if (k < 2.5) { float r = length(vec2(q.x, q.y + .75)); a = smoothstep(.2, 0., abs(r - .85)) * step(-.8, q.y) * smoothstep(.1, .5, abs(q.x)); }
  else a = 1. - smoothstep(.75, 1., abs(q.x) * .8 + q.y * q.y);
  if (a < .02) discard; gl_FragColor = vec4(vC.rgb, vC.a * a); }`;

// Soft halo on every lamp once the light goes: one instanced, additive draw
const HALO_VERT = `attribute vec4 lamp; attribute vec3 tint; uniform vec3 uH; varying vec2 vQ; varying vec3 vT;
void main(){ vQ = position.xy; vec4 v = viewMatrix * vec4(lamp.xyz, 1.); float dist = -v.z; vT = tint * uH.x * smoothstep(.6, 2.5, dist) * exp(-dist / uH.z); v.xyz -= normalize(v.xyz) * min(.35, dist * .2); v.xy += position.xy * (lamp.w + dist * uH.y); gl_Position = projectionMatrix * v; }`;
const HALO_FRAG = 'varying vec2 vQ; varying vec3 vT; void main(){ float r = dot(vQ, vQ); if (r > 1.) discard; float f = 1. - r; gl_FragColor = vec4(vT * (f * f * f * .30 + .95 * exp(-r * 70.)), 1.); }';

// Reflections outdoors: a small cube of the sky as it is right now, over dim ground and a ring of dark buildings (bare gradients make metal look like plastic)
const ENV_FRAG = `uniform vec3 uHor, uZen, uGlow, uSunDir, uGround; varying vec3 vP;
${GLOW}
void main(){ vec3 d = normalize(vP); float y = max(d.y, 0.), az = atan(d.z, d.x);
  vec3 c = pow(clamp(1. - (1. - mix(uHor, uZen, 1. - exp(-y * 3.6))) * (1. - uGlow * glowLobe(max(dot(d, uSunDir), 0.)) * exp(-y * 3.)), 0., 1.), vec3(2.2));
  float roofs = .05 + .16 * step(.35, fract(az * 1.43 + .2)) * fract(floor(az * 1.43 + .2) * .618) + .07 * step(.5, fract(az * 3.7));
  c = mix(c, uGround * 1.5, .82 * smoothstep(roofs + .03, roofs - .03, d.y)); c = mix(c, uGround, smoothstep(0., -.15, d.y)); gl_FragColor = vec4(c, 1.); }`;

// Tileable cloud texture. R billowing cloud, G fine detail, B streaked high cloud. Channels are equalised so "cover" means share of sky.
function cloudTexture(rnd) {
  const N = 256, out = new Uint8Array(N * N * 4), tmp = new Float32Array(N * N), gx = new Float32Array(512), gy = new Float32Array(512); for (let i = 0; i < 512; i++) { const a = rnd() * Math.PI * 2; gx[i] = Math.cos(a); gy[i] = Math.sin(a); } const perm = new Uint16Array(1024); for (let i = 0; i < 512; i++) perm[i] = perm[i + 512] = Math.floor(rnd() * 512);
  const g = (ix, iy, fx, fy, s) => { const i = perm[ix + s] ^ perm[(iy + s * 3) & 511]; return gx[i] * fx + gy[i] * fy; }, fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const noise = (x, y, px, py, s) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, ax = ((x0 % px) + px) % px, ay = ((y0 % py) + py) % py, bx = (ax + 1) % px, by = (ay + 1) % py, u = fade(fx), v = fade(fy); return mix(mix(g(ax, ay, fx, fy, s), g(bx, ay, fx - 1, fy, s), u), mix(g(ax, by, fx, fy - 1, s), g(bx, by, fx - 1, fy - 1, s), u), v); };
  const layers = [
    (x, y) => { let v = 0, a = 1; for (let o = 0, p = 4; o < 5; o++, p *= 2, a *= .52) { const n = noise(x * p, y * p, p, p, o * 17 + 3); v += a * (o ? .55 - Math.abs(n) * 1.5 : n * 1.9); } return v; },
    (x, y) => { let v = 0, a = 1; for (let o = 0, p = 8; o < 4; o++, p *= 2, a *= .55) v += a * noise(x * p, y * p, p, p, o * 13 + 90); return v; },
    (x, y) => { const q = noise(x * 3, y * 3, 3, 3, 71) * .22; let v = 0, a = 1; for (let o = 0, p = 3; o < 4; o++, p *= 2, a *= .6) v += a * noise(x * p + q * p, (y + q) * p * 4, p, p * 4, o * 19 + 140); return v; },
  ];
  layers.forEach((fn, c) => { let lo = 1e9, hi = -1e9; for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const v = tmp[i] = fn(x / N, y / N); if (v < lo) lo = v; if (v > hi) hi = v; } const bins = new Uint32Array(1024), k = 1023 / (hi - lo); for (let i = 0; i < tmp.length; i++) bins[(tmp[i] - lo) * k | 0]++; let sum = 0; for (let i = 0; i < 1024; i++) { sum += bins[i]; bins[i] = sum; } for (let i = 0; i < tmp.length; i++) out[i * 4 + c] = bins[(tmp[i] - lo) * k | 0] / tmp.length * 255; });
  for (let i = 3; i < out.length; i += 4) out[i] = 255;
  const t = new THREE.DataTexture(out, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// Height of the highest solid surface on a 1 m grid round the camera (cells centred on whole metres, so their edges line up with the slab edge).
// The grid wraps, so walking only costs rays for the new cells. A few cells per frame are rechecked for things that moved.
function createRoofMap(sim) {
  const N = 64, { world, RAPIER, G } = sim.physics, h = new Float32Array(N * N).fill(1e4), id = new Int32Array(N * N).fill(-1), groups = (0xffff << 16) | G.STATIC | G.TERRAIN, ray = new RAPIER.Ray({ x: 0, y: 90, z: 0 }, { x: 0, y: -1, z: 0 });
  const order = []; for (let z = -N / 2; z < N / 2; z++) for (let x = -N / 2; x < N / 2; x++) order.push([x, z]); order.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2);
  const tex = new THREE.DataTexture(h, N, N, THREE.RedFormat, THREE.FloatType); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.needsUpdate = true; let cx = 1e6, cz = 1e6, cur = 0, re = 0;
  const cast = (x, z) => { ray.origin.x = x; ray.origin.z = z; const t = world.castRay(ray, 110, true, undefined, groups); return t ? 90 - t.timeOfImpact : GRADE; };
  return {
    tex, reset() { id.fill(-1); h.fill(1e4); cur = 0; },
    scan(x, z, budget) {
      x = Math.round(x); z = Math.round(z); if (x !== cx || z !== cz) { cx = x; cz = z; cur = 0; } let dirty = false;
      for (; budget > 0 && cur < order.length; cur++) { const X = x + order[cur][0], Z = z + order[cur][1], i = (((Z % N) + N) % N) * N + (((X % N) + N) % N), key = (X + 8192) * 16384 + Z + 8192; if (id[i] === key) continue; id[i] = key; h[i] = cast(X, Z); budget--; dirty = true; }
      if (cur >= order.length) for (let k = 0; k < 3; k++) { re = (re + 1) % 900; const X = x + order[re][0], Z = z + order[re][1], i = (((Z % N) + N) % N) * N + (((X % N) + N) % N), v = cast(X, Z); if (Math.abs(v - h[i]) > .02) { h[i] = v; dirty = true; } }
      if (dirty) tex.needsUpdate = true;
    },
  };
}

// ---- module ------------------------------------------------------------------------------------------------------------
const row = new Array(LOOK[0].length).fill(0), hor = [0, 0, 0], tmpC = [0, 0, 0], cOut = new THREE.Color(), cIn = new THREE.Color(), MOON = new THREE.Vector3(-.42, .62, -.66).normalize();
const INDOOR = { hemi: .80, exposure: 1.02, sky: hex('#fdf5ec'), ground: hex('#a1978c') };      // site temporary lighting: warm, even, the same at 07:00 and at dusk
const DEFAULT_LIGHT = { exposure: 1.26, hemi: 1.02, sun: 1.1 };          // for a floor that does not set its own zone.light
const COUNT = { low: 1400, medium: 2800, high: 4500 };
const S = { trueSun: { x: 0, y: 1, z: 0 }, indoor: 0, indoorTo: 0, inside: .7, held: -99, snap: 3, lastMin: -1, envEl: 99, envKey: -1, envAt: 0, drift: [0, 0, 0, 0], fall: vec(), flicker: 1 };
// The clear-sky colour for this hour with the weather's own colour laid over it, dimmed at night and tinted by the horizon
const blend = { P: null, grey: 0, dim: 1, lift: 1, day: 1 };
function skyColour(out, at, kindAt) {
  const b = blend, top = Math.max(row[L.hor], row[L.hor + 1], row[L.hor + 2], .01), t = .75 + .25 * b.day;
  for (let k = 0; k < 3; k++) tmpC[k] = 1 - Math.pow(1 - clamp(mix(row[at + k], b.P[kindAt + k] * b.dim * mix(row[L.hor + k] / top, 1, t), b.grey)), b.lift);
  put(out, tmpC); return tmpC;
}
let sky, fall, halo, roof, env, u, fu, V = new THREE.Vector3();

export default {
  id: 'sky',
  init(sim) {
    patchMaterials(); const { scene } = sim, weather = sim.weather = createWeather(sim);
    sim.sky = { elevation: 0, azimuth: 0, day: 1, night: 0, indoor: 0, lightsOn: false, sunAt, setTime(minutes) { sim.time.minutes = minutes; }, get haze() { return scene.fog.far; } };
    const noise = cloudTexture(sim.rng('clouds')), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    u = { uHor: { value: vec() }, uZen: { value: vec() }, uGlow: { value: vec() }, uSun: { value: vec() }, uLit: { value: vec() }, uDark: { value: vec() }, uSunDir: { value: S.trueSun }, uMoonDir: { value: MOON }, uCloud: { value: vec() }, uDrift: { value: vec(.10, .76, .3, .1) }, uNight: { value: new THREE.Vector2() }, uNoise: { value: noise }, uFog: { value: vec() } };
    sim.sky.uniforms = u;                    // facade.js reflects this sky in its glass: keep these names
    sky = new THREE.Mesh(tri, new THREE.ShaderMaterial({ uniforms: u, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, depthWrite: false, fog: false, toneMapped: false })); sky.name = 'sky'; sky.renderOrder = 1000;   // last of the opaque things, so hidden sky costs nothing
    // rain, snow, leaves
    roof = createRoofMap(sim); const n = COUNT.high, r = sim.rng('rain'), seed = new Float32Array(n * 4); for (let i = 0; i < seed.length; i++) seed[i] = r();
    const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
    const g = quad(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = 1;
    fu = { uCam: { value: vec() }, uFall: { value: S.fall }, uVel: { value: vec(0, -1, 0) }, uAmt: { value: vec() }, uTime: { value: 0 }, uPx: { value: .002 }, uRoof: { value: roof.tex } };
    fall = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: fu, vertexShader: FALL_VERT, fragmentShader: FALL_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); fall.name = 'precipitation'; fall.renderOrder = 6;
    // lamp halos
    const hg = quad(); hg.setAttribute('lamp', new THREE.InstancedBufferAttribute(new Float32Array(96 * 4), 4)); hg.setAttribute('tint', new THREE.InstancedBufferAttribute(new Float32Array(96 * 3), 3)); hg.instanceCount = 0;
    halo = new THREE.Mesh(hg, new THREE.ShaderMaterial({ uniforms: { uH: { value: vec(0, .004, 200) } }, vertexShader: HALO_VERT, fragmentShader: HALO_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.name = 'lamp halos'; halo.renderOrder = 5; halo.userData.reach = 90;
    for (const m of [sky, fall, halo]) { m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = false; m.raycast = () => {}; scene.add(m); }
    env = createEnv(sim); const before = scene.onBeforeRender, after = scene.onAfterRender;
    scene.onBeforeRender = function (rend, sc, cam, ...a) {
      before?.call(this, rend, sc, cam, ...a); V.set(S.trueSun.x, S.trueSun.y, S.trueSun.z).transformDirection(cam.matrixWorldInverse); live.siteSun.x = V.x; live.siteSun.y = V.y; live.siteSun.z = V.z;      // view space of the camera really used: machines move it after we update
      for (const k of LIVE) copy(site[k].value, live[k]);
    };
    scene.onAfterRender = function (...a) { for (const k of LIVE) copy(site[k].value, OFF[k]); after?.apply(this, a); };
    sim.bus.on('player:teleport', () => { S.snap = 2; }); sim.bus.on('zone:built', (z) => { if (!z.exterior && !z.light) z.light = { ...DEFAULT_LIGHT }; roof.reset(); if (z.id !== 'terrain') return;
      // the ground shader draws its own mud, puddles and snow from sim.weather, so ours stays off it
      for (const o of [z.detail, z.shell, ...(z.extra || [])]) o?.traverse((m) => { if (m.material?.name === 'ground' && !('SITE_OWN_WET' in m.material.defines)) { m.material.defines.SITE_OWN_WET = ''; m.material.needsUpdate = true; } }); });
    const t = sim.params.get('time'), k = sim.params.get('weather'); if (t) { const [h, m] = t.split(':').map(Number); sim.time.minutes = h * 60 + (m || 0); } if (k) weather.set(k, { instant: true });      // ?time=17:30&weather=rain for testing
    this.update(0, sim);
  },
  update(dt, sim) {
    const w = sim.weather, { engine, scene, camera } = sim, P = w.params; w.step(dt); const minutes = ((sim.time.minutes % 1440) + 1440) % 1440; if (Math.abs(minutes - S.lastMin) > 4 || w.jumped) { S.snap = Math.max(S.snap, 1); w.jumped = false; S.envEl = 99; } S.lastMin = minutes;
    // where the sun is
    sunAt(minutes, S.trueSun); const el = Math.asin(S.trueSun.y) / DEG; const day = smooth(-7, 8, el), night = 1 - smooth(-9, -2, el); const K = sim.sky; K.elevation = el; K.azimuth = (Math.atan2(S.trueSun.x, -S.trueSun.z) / DEG + 360) % 360; K.day = day; K.night = night; K.indoor = S.indoor;
    if (Math.abs(minutes - S.held) >= .75) { S.held = minutes;                   // the light moves in steps too small to notice, so shadow edges stay still in between
      if (el > -3.5) { const flat = Math.hypot(S.trueSun.x, S.trueSun.z) || 1, e = Math.max(LIGHT_MIN, el * DEG); engine.sunDir.set(S.trueSun.x / flat * Math.cos(e), Math.sin(e), S.trueSun.z / flat * Math.cos(e)); } else engine.sunDir.copy(MOON); }
    // clear-sky look for this elevation, then the weather's own colours over it
    let i = 0; while (i < LOOK.length - 2 && el > LOOK[i + 1][0]) i++; const a = LOOK[i], b = LOOK[i + 1], f = clamp((el - a[0]) / (b[0] - a[0])); for (let k = 0; k < row.length; k++) row[k] = mix(a[k], b[k], f);
    const grey = P[W.grey], dim = mix(.10, 1, day), lift = 1 + Math.max(0, S.indoor) * .22;                    // looking out from a dim room, outside is a touch overexposed
    blend.P = P; blend.grey = grey; blend.dim = dim; blend.lift = lift; blend.day = day; skyColour(u.uZen.value, L.zen, W.zen); skyColour(u.uLit.value, L.lit, W.lit); skyColour(u.uDark.value, L.dark, W.dark); const c = skyColour(u.uHor.value, L.hor, W.hor); hor[0] = c[0]; hor[1] = c[1]; hor[2] = c[2]; scene.fog.color.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace); if (scene.background?.isColor) scene.background.copy(scene.fog.color);
    const clearK = 1 - grey, low = el > -3.5 ? smooth(-3.4, 1, el) : smooth(-3.6, -7, el) * .9; for (let k = 0; k < 3; k++) tmpC[k] = row[L.glow + k] * clearK * lift; put(u.uGlow.value, tmpC); put(live.siteGlow, tmpC);
    const disc = smooth(-1.2, .3, el) * clearK * clearK; for (let k = 0; k < 3; k++) tmpC[k] = Math.pow(row[L.sun + k], 1 / 2.2); put(u.uSun.value, tmpC, disc); u.uNight.value.set(night * clearK, disc);
    // clouds drift with the wind; broken cloud shades the site now and then
    const wx = w.vec.x * dt * .00042, wz = w.vec.z * dt * .00042, D = u.uDrift.value; D.x -= wx + dt * .0002; D.y -= wz; D.z -= wx * .3 + dt * .00012; D.w -= wz * .3; const cover = P[W.cover]; const C = u.uCloud.value; C.x = cover; C.y = P[W.soft]; C.z = 1; C.w = P[W.cirrus] * mix(.5, 1, day);
    const pass = smooth(.35, .95, .5 + .5 * Math.sin(D.x * 210 + 1) * Math.sin(D.x * 93 + 2.2)), shade = 1 - pass * .5 * clamp((cover - .32) * 5) * clearK; S.flicker += (shade - S.flicker) * Math.min(1, dt * .8);
    // are we under a roof? five rays up, a few times a second
    if (engine.frame % 12 === 0 || S.snap > 0) S.indoorTo = overhead(sim); S.indoor += (S.indoorTo - S.indoor) * (S.snap > 0 ? 1 : Math.min(1, dt * 2)); const inK = S.indoor;
    // lights
    const sunI = row[L.sunI] * P[W.sun] * S.flicker * low, B = engine.base; B.sun = sunI * mix(1, 1.12, inK); const hOut = row[L.hemi] * P[W.hemi], hIn = INDOOR.hemi * mix(.80, 1, day); B.hemi = mix(hOut, hIn, inK); B.exposure = mix(row[L.expo] * mix(1, 1.06, grey * day), INDOOR.exposure * mix(1.12, 1, day), inK);
    engine.sun.color.setRGB(mix(row[L.sun], .9, grey * .6), mix(row[L.sun + 1], .95, grey * .6), mix(row[L.sun + 2], 1, grey * .6), THREE.SRGBColorSpace);
    const hs = engine.hemi, cloudy = grey * day * .8; cOut.setRGB(mix(row[L.sky], .86, cloudy), mix(row[L.sky + 1], .90, cloudy), mix(row[L.sky + 2], .94, cloudy), THREE.SRGBColorSpace); cIn.setRGB(INDOOR.sky[0], INDOOR.sky[1], INDOOR.sky[2], THREE.SRGBColorSpace).lerp(cOut, .28); hs.color.lerpColors(cOut, cIn, inK);
    const warm = inK * .72;
    const snowy = w.snowCover * (1 - inK) * day; hs.groundColor.setRGB(mix(mix(row[L.ground], INDOOR.ground[0], warm), .85, snowy), mix(mix(row[L.ground + 1], INDOOR.ground[1], warm), .88, snowy), mix(mix(row[L.ground + 2], INDOOR.ground[2], warm), .92, snowy), THREE.SRGBColorSpace);
    hs.position.set(mix(engine.sunDir.x * .4, .24, inK), 1, mix(engine.sunDir.z * .4, .15, inK));                 // sky light leans a little to one side so the four walls of a room never read as one flat tone
    // haze. Indoors it starts further away: nobody should lose the end of a corridor
    const farMax = engine.quality.far; scene.fog.near = mix(P[W.near], Math.max(P[W.near], 34), inK); scene.fog.far = Math.min(farMax + 45, mix(P[W.far] * farMax, Math.max(P[W.far] * farMax, 130), inK));
    const F = u.uFog.value; F.x = scene.fog.near; F.y = scene.fog.far; F.z = smooth(4, 40, F.x);
    const dark = day < .62 || (grey > .9 && day < .8); if (dark !== sim.sky.lightsOn) { sim.sky.lightsOn = dark; sim.bus.emit('sky:lights', { on: dark }); }      // cue for light towers, headlights, windows
    const snapped = S.snap > 0; if (snapped) { const Z = sim.zones.active?.light || {}; sim.renderer.toneMappingExposure = B.exposure * (Z.exposure ?? 1); engine.hemi.intensity = B.hemi * (Z.hemi ?? 1); engine.sun.intensity = B.sun * (Z.sun ?? 1); S.snap--; }
    // what sky light outside and deep inside should be, relative to the one ambient light three.js applies to everything
    const zl = sim.zones.active, zh = zl?.light?.hemi ?? 1, now = Math.max(.05, engine.hemi.intensity), kOut = hOut * (!zl || zl.exterior ? zh : 1) / now, zi = zl && !zl.exterior ? zh : mix(1.5, .7, day); S.inside = snapped ? zi : S.inside + (zi - S.inside) * Math.min(1, dt * 2.5); const kIn = hIn * S.inside / now;
    live.siteOut.x = cOut.r / hs.color.r * kOut; live.siteOut.y = cOut.g / hs.color.g * kOut; live.siteOut.z = cOut.b / hs.color.b * kOut; live.siteIn.x = cIn.r / hs.color.r * kIn; live.siteIn.y = cIn.g / hs.color.g * kIn; live.siteIn.z = cIn.b / hs.color.b * kIn;
    engine.sun.shadow.intensity = mix(1, .5, night); engine.sun.shadow.radius = 2;
    // wet and snowy ground
    const wet = live.siteWet; wet.x = w.autoWet ? w.wet : 0; wet.y = w.autoWet ? w.snowCover : 0;
    precipitation(sim, dt, day); halos(sim, night, inK); env.update(el, P);
  },
};

const UP = { x: 0, y: 1, z: 0 }; let upRay = null;
function overhead(sim) {
  const { world, RAPIER, G } = sim.physics, c = sim.camera.position; upRay ||= new RAPIER.Ray({ x: 0, y: 0, z: 0 }, UP); const groups = (0xffff << 16) | G.STATIC; let n = 0;
  for (let i = 0; i < 5; i++) { upRay.origin.x = c.x + (i === 1 ? 2.4 : i === 2 ? -2.4 : 0); upRay.origin.y = c.y + .1; upRay.origin.z = c.z + (i === 3 ? 2.4 : i === 4 ? -2.4 : 0); if (world.castRay(upRay, 40, true, undefined, groups)) n += i ? .15 : .4; }
  const z = sim.zones.active; return n * (!z || z.exterior ? .7 : 1);
}
function precipitation(sim, dt, day) {
  const w = sim.weather, cam = sim.camera.position, snow = w.isSnow, windy = w.precip < .02 ? clamp((w.windKph - 26) / 30) * (w.wet < .3 && cam.y < 9 ? 1 : 0) : 0, amount = Math.max(w.precip, windy); if (sim.engine.frame > 4) fall.visible = amount > .02; if (!fall.visible) return;
  roof.scan(cam.x, cam.z, 160); const A = fu.uAmt.value, v = fu.uVel.value, ms = w.precip > .02 ? 1 : .8; const vy = windy && w.precip < .02 ? -.5 : snow ? -1.15 : -8.6;
  v.x = w.vec.x * ms * (snow ? .55 : windy ? 1 : .5); v.y = vy; v.z = w.vec.z * ms * (snow ? .55 : windy ? 1 : .5); S.fall.x += v.x * dt; S.fall.y += v.y * dt; S.fall.z += v.z * dt; fu.uTime.value = (fu.uTime.value + dt) % 3600;
  A.x = w.precip > .02 ? clamp(w.precip * 1.1) : windy * .10; A.y = w.precip > .02 ? (snow ? 1 : 0) : 2; A.z = w.precip > .02 ? mix(.30, snow ? .97 : .86, day) : mix(.3, 1, day); A.w = w.precip > .02 ? clamp(w.precip * 3) : clamp(windy * 3);
  fu.uCam.value.x = cam.x; fu.uCam.value.y = cam.y; fu.uCam.value.z = cam.z; fu.uPx.value = 2 * Math.tan(sim.camera.fov * DEG / 2) / Math.max(200, sim.renderer.domElement.height); fall.geometry.instanceCount = COUNT[sim.engine.qualityName] || 2800;
}
function halos(sim, night, inK) {
  const uH = halo.material.uniforms.uH.value; uH.x = clamp(night * .95 + inK * .30 + (1 - sim.sky.day) * .35); halo.visible = uH.x > .02 && sim.engine.fixtures.length > 0; if (!halo.visible) return; uH.z = Math.max(60, sim.scene.fog.far * .6);
  if (sim.engine.frame % 20 !== 3 && S.snap < 1) return; const g = halo.geometry, P = g.attributes.lamp, T = g.attributes.tint, c = sim.camera.position; let n = 0, over = false; const R2 = halo.userData.reach ** 2, outside = inK < .5;
  for (const f of sim.engine.fixtures) { if (f.on === false) continue; const d = (f.x - c.x) ** 2 + (f.y - c.y) ** 2 + (f.z - c.z) ** 2; if (d > R2 || (!outside && Math.abs(f.y - c.y) > 5)) continue; if (n === 96) { over = true; break; } const k = clamp((f.intensity || 14) / 22, .35, 1.6); P.setXYZW(n, f.x, f.y, f.z, .32 + .42 * k); V.fromArray(lampColor(f.color)); T.setXYZ(n, V.x * k, V.y * k, V.z * k); n++; }
  halo.userData.reach = clamp(halo.userData.reach * (over ? .82 : n < 60 ? 1.12 : 1), 14, 170); g.instanceCount = n; P.needsUpdate = T.needsUpdate = true;
}
const lampCache = new Map(); const lampColor = (c) => { let v = lampCache.get(c); if (!v) { const k = new THREE.Color(c); v = [k.r, k.g, k.b].map((x) => Math.pow(x, 1 / 2.2)); lampCache.set(c, v); } return v; };

// Keeps the outdoor reflection cube of world/materials.js in step with the sky. It re-bakes when the light has visibly changed, not on a timer.
function createEnv(sim) {
  const pm = new THREE.PMREMGenerator(sim.renderer), sc = new THREE.Scene(), eu = { uHor: u.uHor, uZen: u.uZen, uGlow: u.uGlow, uSunDir: u.uSunDir, uGround: { value: vec(.1, .09, .08) } }; let out = null;
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(5, 32, 16), new THREE.ShaderMaterial({ uniforms: eu, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: ENV_FRAG, side: THREE.BackSide, depthWrite: false, toneMapped: false })));
  return {
    update(el, P) {
      const envs = sim.mats.environments; if (!envs) return; const key = P[W.grey] * 2 + P[W.hor], due = Math.abs(el - S.envEl) > (el < 12 ? 1.6 : 5) || Math.abs(key - S.envKey) > .25; if (!due || (S.snap < 1 && sim.elapsed - S.envAt < 3)) return;
      S.envEl = el; S.envKey = key; S.envAt = sim.elapsed; const g = eu.uGround.value, k = (sim.sky.day * .16 + .012) * P[W.hemi]; g.x = k; g.y = k * .92; g.z = k * .82; const old = out; out = pm.fromScene(sc, 0, .1, 20, { size: sim.engine.qualityName === 'low' ? 64 : 128 }); envs.outdoor = out.texture;
      const z = sim.zones.active; if (!z || z.exterior) sim.mats.setEnvironment?.(out.texture); old?.dispose();
    },
  };
}
