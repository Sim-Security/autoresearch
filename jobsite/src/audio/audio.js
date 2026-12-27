// Site sound. Everything you hear is synthesised here in the browser: recipes in sounds.js, the bench that renders them in synth.js, who makes noise where in scene.js.
//   sim.audio.play(name, { pos, volume = 1, rate = 1, delay, pan })     one shot. pos: [x,y,z], Vector3 or (seconds) => either. No pos = in your own hands.
//   sim.audio.loop(name, { pos, volume, rate, load }) -> { set({ pos, volume, rate, load }), stop(fadeSeconds) }     keeps running until stopped
//        load 0..1 is how hard an engine works (excavator, truck, crane ...). Leave it out and it follows rate: about .8 idling, 1.5 flat out.
//   sim.audio.ambience(name)     colour of the place (see BEDS in scene.js). Zones set it by themselves; a call holds until the next zone change.
//   sim.audio.unlock()           called on the first tap or key by this module
// volume multiplies a level that already suits the sound, so 1 is right for most things. Unknown names are ignored. NAMES lists the real ones, ALIAS the spare ones.
// Bus events give footsteps, landings, stings, tablet and score sounds for free, and loose props clatter when they land.
import { SOUNDS, MIXES, ALIAS, FOOT, DROP, DROP_BY, HUMS, HANDS, NAMES as LIST } from './sounds.js';
import { render, roomImpulse, dropCaches, slices } from './synth.js';
import { AREAS, EMITTERS, FIXED, BEDS, BED_ALIAS, ZONE_BED, LEAK, LEAK_TRAILER, HORNS, TRADE_HANDS, workLevel } from './scene.js';
import { SITE, LEVELS, inRect } from '../config.js';
export const NAMES = LIST;
export const resolve = (n) => (SOUNDS[n] || MIXES[n] ? n : ALIAS[n] || (/^step-/.test(n) ? FOOT[n.slice(5)] || 'step-concrete' : null));

const CAP = 20, STRIPS = 26, LOOPS = 12, SAME = 3, FLOOR = .005, CROWD = 1.5;      // voices at once, channel strips, running loops, loops of one kind, too quiet to bother with, how far other people's work stands out
const STING = { 'ui-good': 1, 'ui-bad': 1, 'ui-done': 2, 'kpi-up': 0, 'kpi-down': 0, success: 3, fail: 3, 'mission-done': 4 };
const BONE = { 'hammer-drill': 1.7, 'hammer-drill-loop': 1.7, 'pin-shot': 1.5, 'hammer-steel': 1.4, 'hammer-burst': 1.2, thud: 1.4, 'lumber-drop': 1.4, 'rebar-drop': 1.4, 'stud-drop': 1.2, vibrator: 1.3 }; // drilling and dropping go through concrete, voices do not
const TRAILER = SITE.gcTrailer.rect, L6 = LEVELS.l6.y - .1;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + (b - a) * Math.random(); // sound may use Math.random: nothing is built from it

// ======== the bank: renders recipes when the page is idle, keeps the recent ones ===============================================
function createBank(sim) {
  const has = new Map(), jobs = new Map(), broken = new Set(), stats = { rendered: 0, ms: 0, longest: 0, evicted: 0 }; let busy = false, bytes = 0, tick = 0, quiet = 0;
  const low = () => sim.engine?.qualityName === 'low' || (navigator.deviceMemory || 4) <= 2, budget = () => (low() ? 16 : sim.engine?.qualityName === 'high' && (navigator.deviceMemory || 0) >= 6 ? 34 : 20) * 1048576, able = !!(globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext);
  const idle = (fn, urgent) => (urgent ? setTimeout(fn, 0) : globalThis.requestIdleCallback ? requestIdleCallback(fn, { timeout: 900 }) : setTimeout(fn, 60));
  function trim() { if (bytes <= budget()) return; for (const [k, e] of [...has].sort((a, b) => a[1].used - b[1].used)) { if (e.def.bus === 'ui' || tick - e.used < 12) continue; has.delete(k); bytes -= e.size; stats.evicted++; if (bytes <= budget() * .85) break; } }
  async function run() {
    let best = null; for (const j of jobs.values()) if (!best || j.pri > best.pri) best = j; if (!best) { busy = false; clearTimeout(quiet); quiet = setTimeout(() => { if (!jobs.size) dropCaches(); }, 25000); return; }
    jobs.delete(best.key); const t0 = performance.now();
    try { const p = render(best.name, SOUNDS[best.name], best.v, low() ? 32000 : 44100, best.pri >= 3); const b = await p, size = b.length * 4; has.set(best.key, { b, size, used: ++tick, def: SOUNDS[best.name] }); bytes += size; stats.rendered++; stats.ms += performance.now() - t0; stats.longest = +slices.longest.toFixed(1); trim(); for (const fn of best.then) fn(b); }
    catch (e) { broken.add(best.key); console.warn('[audio] could not make', best.key, e); }
    next();
  }
  function next() { let hot = false; for (const j of jobs.values()) if (j.pri >= 3) { hot = true; break; } setTimeout(() => idle(run, hot), hot ? 0 : 30); }
  return {
    stats, able, get mb() { return bytes / 1048576; }, get size() { return has.size; }, get pending() { return jobs.size; },
    get(name, v) { const e = has.get(name + '#' + v); if (e) { e.used = ++tick; return e.b; } return null; },
    // a take that is ready, not the same as last time when there is a choice; -1 if there is none yet
    pick(name, last, odd) { const n = SOUNDS[name].v; let got = -1, seen = 0; for (let v = 0; v < n; v++) if (has.has(name + '#' + v) && (v !== last || n === 1) && (odd == null || v % 2 === odd)) { if (Math.random() * ++seen < 1) got = v; } return got < 0 && last != null && has.has(name + '#' + last) && (odd == null || last % 2 === odd) ? last : got; },
    // ask for the next take not rendered yet. then(buffer) runs when it is ready
    want(name, pri, then, odd) { if (!able) return false; const n = SOUNDS[name].v; for (let v = 0; v < n; v++) { const key = name + '#' + v; if (has.has(key) || broken.has(key) || (odd != null && v % 2 !== odd)) continue; let j = jobs.get(key); if (!j) { j = { key, name, v, pri, then: [] }; jobs.set(key, j); } j.pri = Math.max(j.pri, pri); if (then) j.then.push(then); if (!busy) { busy = true; next(); } return true; } return false; },
  };
}

// ======== the desk: context, busses, limiter, room, and a fixed set of channel strips ===========================================
function createDesk(sim) {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; let ctx = null, D = null; const strips = [];
  function build() {
    if (ctx || !AC) return ctx; try { ctx = new AC({ latencyHint: 'interactive' }); } catch { try { ctx = new AC(); } catch { return null; } }
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* iPhone only: mix with the player's own music and obey the silent switch */ }
    const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const clip = ctx.createWaveShaper(), n = 1025, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1), a = Math.abs(x); c[i] = Math.sign(x) * (a < .7 ? a : .7 + .28 * (1 - Math.exp(-(a - .7) / .28))); } clip.curve = c; clip.connect(ctx.destination);
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -11; lim.knee.value = 7; lim.ratio.value = 14; lim.attack.value = .003; lim.release.value = .2; lim.connect(clip);
    const master = gain(0, lim), ui = gain(1, master), duckF = ctx.createBiquadFilter(); duckF.type = 'lowpass'; duckF.frequency.value = 20000; duckF.Q.value = .4; const duck = gain(1, master); duckF.connect(duck); const world = gain(1, duckF), send = gain(1), wet = gain(.9, duckF);
    if (sim.engine?.qualityName !== 'low') { const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 160; const cv = ctx.createConvolver(); cv.buffer = roomImpulse(ctx); send.connect(hp); hp.connect(cv); cv.connect(wet); }
    D = { master, ui, world, duck, duckF, send, wet, lim, clip };
    for (let i = 0; i < STRIPS; i++) {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .3; f.frequency.value = 20000; const g = gain(0), s = gain(0, send); f.connect(g); g.connect(s); let p, pan;
      if (ctx.createStereoPanner) { p = ctx.createStereoPanner(); pan = (v, t) => (t ? p.pan.setTargetAtTime(v, ctx.currentTime, t) : p.pan.setValueAtTime(v, ctx.currentTime)); } else { p = ctx.createPanner(); p.panningModel = 'equalpower'; pan = (v) => p.setPosition(v, 0, -Math.sqrt(1 - v * v)); }
      g.connect(p); strips.push({ f, g, p, s, pan, src: null, voice: null, to: null, freeAt: 0, was: { g: 0, c: 0, p: 0, w: 0 } });
    }
    return ctx;
  }
  const t = () => ctx.currentTime;
  return {
    strips, build, get ctx() { return ctx; }, get d() { return D; }, able: !!AC, now: () => (ctx ? ctx.currentTime : 0),
    free() { for (const s of strips) if (!s.src && s.freeAt <= t()) return s; return null; }, used() { let n = 0; for (const s of strips) if (s.src) n++; return n; },
    start(s, voice, buffer, { loop, offset = 0, delay = 0, rate = 1, fade = 0, level, cut, pan, wet }) {
      const at = t() + delay, bus = voice.def.bus === 'ui' ? D.ui : D.world, src = ctx.createBufferSource(); if (s.to !== bus) { if (s.to) s.p.disconnect(); s.p.connect(bus); s.to = bus; }
      s.was.g = level; s.was.c = cut; s.was.p = pan; s.was.w = wet; src.buffer = buffer; src.loop = !!loop; src.playbackRate.value = rate; src.connect(s.f); s.src = src; s.voice = voice; s.f.frequency.cancelScheduledValues(0); s.f.frequency.setValueAtTime(cut, t()); s.s.gain.cancelScheduledValues(0); s.s.gain.setValueAtTime(wet, t()); s.pan(pan, 0);
      s.g.gain.cancelScheduledValues(0); if (fade) { s.g.gain.setValueAtTime(0, at); s.g.gain.setTargetAtTime(level, at, fade / 3); } else s.g.gain.setValueAtTime(level, t());
      src.onended = () => { if (s.src === src) { src.disconnect(); s.src = null; if (s.voice) s.voice.strip = null; s.voice = null; } }; src.start(at, loop ? offset : 0); return s;
    },
    // only what really changed: a standing player costs nothing, and long-running loops do not pile up automation
    move(s, level, cut, pan, wet, k = .06) { const n = t(), q = s.was; if (Math.abs(level - q.g) > q.g * .015 + 1e-4) s.g.gain.setTargetAtTime(q.g = level, n, k); if (Math.abs(cut - q.c) > q.c * .02) s.f.frequency.setTargetAtTime(q.c = cut, n, k); if (Math.abs(pan - q.p) > .008) s.pan(q.p = pan, k * .7); if (Math.abs(wet - q.w) > q.w * .04 + .002) s.s.gain.setTargetAtTime(q.w = wet, n, k); },
    // fade out and hand the strip back
    stop(s, fade = .03) { const src = s.src; if (!src) return; const n = t(); s.g.gain.cancelScheduledValues(0); s.g.gain.setTargetAtTime(0, n, fade / 4); src.onended = null; try { src.stop(n + fade * 1.3); } catch { /* it never started */ } setTimeout(() => { try { src.disconnect(); } catch { /* already gone */ } }, fade * 1300 + 120); s.freeAt = n + fade * 1.3 + .01; s.src = null; if (s.voice) s.voice.strip = null; s.voice = null; },
  };
}

export default {
  id: 'audio',
  init(sim) {
    const bank = createBank(sim), desk = createDesk(sim), { bus, state } = sim;
    let level = 0, open = false, clock = 0, t20 = 0, t5 = 0, bed = BEDS.yard, bedName = 'yard', held = '', space = -1, side = 1, workNow = 1, lastUi = -1, lastSting = -9, stingRank = 0, stingV = null, turn = 0, lastStamp = -9, minuteWas = null, snap = false;
    const recent = new Array(48).fill(''), last = new Map(), take = new Map(), loops = new Set(), voices = new Set(), hums = [], ear = { x: 0, y: 1.6, z: 0, rx: 1, rz: 0, fx: 0, fz: -1, cab: false };
    const running = () => open && level > 0 && desk.ctx && desk.ctx.state === 'running';

    // ---- where things are, and what stands between -----------------------------------------------------------------------------
    // -1 outdoors (Level 6 is a roof with no walls), 0..5 = B1..L5, 20 = the office trailer
    const spaceOf = (x, y, z) => (x > -.6 && x < 54.6 && z > -.6 && z < 36.6 && y > -4.7 && y < L6 ? clamp(Math.floor((y + 4.55) / 4.5), 0, 5) : y < 3.4 && y > 0 && inRect(TRAILER, x, z) ? 20 : -1);
    const floorOf = (s, x, y, z) => (s < 0 && y > L6 && x > -.6 && x < 54.6 && z > -.6 && z < 36.6 ? 6 : s); // for what comes through the slab, the open deck counts as a floor
    const leakAt = (s, x, z) => (s < 0 || s === 6 ? 1 : s === 20 ? LEAK_TRAILER : LEAK[s] * clamp(1.08 - Math.min(x, 54 - x, z, 36 - z) / 26, .45, 1)); // the core of a floor hears less of outdoors than the slab edge does
    const P = { x: 0, y: 0, z: 0 }, A = { x: 0, y: 0, z: 0 }, out = { g: 1, cut: 20000, pan: 0, wet: 0, d: 0 };
    function read(p, t = 0) { if (typeof p === 'function') p = p(t); if (!p) return false; if (Array.isArray(p)) { P.x = p[0]; P.y = p[1]; P.z = p[2]; } else { const q = p.pos && p.x === undefined ? p.pos : p; P.x = q.x; P.y = q.y; P.z = q.z; } return P.x === P.x && P.y === P.y && P.z === P.z && P.x !== undefined; }
    // walls and slabs between a source and the ear: v.og = level kept, v.oc = cutoff that gets through
    function occlude(v) {
      const s = floorOf(spaceOf(v.x, v.y, v.z), v.x, v.y, v.z), here = floorOf(space, ear.x, ear.y, ear.z); let g = 1, c = 20000;
      if (s !== here) { if (s >= 0 && here >= 0 && s < 20 && here < 20) { const n = Math.abs(s - here), b = BONE[v.name] || 1; g = Math.min(.8, .34 * b * Math.pow(.56, n - 1)); c = 1500 * b / n; } else { const k = leakAt(s, v.x, v.z) * leakAt(here, ear.x, ear.z); g = .14 + .86 * k; c = 480 * Math.pow(36, k); } }
      else if (sim.physics?.clear) { const d = Math.hypot(v.x - ear.x, v.y - ear.y, v.z - ear.z); if (d > 2.5 && d < 140 && !ear.cab) { A.x = v.x; A.y = v.y; A.z = v.z; let clear = true; try { clear = sim.physics.clear(ear, A, Math.min(1.4, d * .4)); } catch { /* physics is mid step */ } if (!clear) { g = here < 0 ? .5 : .62; c = here < 0 ? 1900 : 2600; } } }
      v.og = g; v.oc = c;
    }
    // level, cutoff, pan and room for one voice, into `out`
    function hear(v) {
      const def = v.def; if (def.bus === 'ui') { out.g = 1; out.cut = 20000; out.pan = v.pan || 0; out.wet = 0; return out; }
      if (!v.placed) { out.g = 1; out.cut = v.cut || 20000; out.pan = v.pan || 0; out.wet = def.bus === 'air' ? 0 : bed.wet * .5; return out; }
      const dx = v.x - ear.x, dy = v.y - ear.y, dz = v.z - ear.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), ref = def.ref, max = def.max; out.d = d; if (d >= max) { out.g = 0; return out; }
      const e = clamp((d / max - .55) / .45), flat = Math.hypot(dx, dz) || .01, behind = clamp(-(dx * ear.fx + dz * ear.fz) / flat), near = d / (d + 1.1);
      out.g = (d <= ref ? 1 : ref / (ref + .85 * (d - ref))) * (1 - e * e * (3 - 2 * e)) * v.og * (1 - .12 * behind) * (ear.cab ? .6 : 1);
      out.cut = Math.max(180, Math.min(v.oc, 20000 / (1 + Math.pow(d / 45, 1.35)), ear.cab ? 2600 : 20000) * (1 - .45 * behind * near));
      out.pan = clamp((dx * ear.rx + dz * ear.rz) / (d || 1) * .88 * near, -.9, .9); out.wet = bed.wet * Math.min(2.4, .35 + d / 9); return out;
    }

    // ---- one shots -------------------------------------------------------------------------------------------------------------
    // room for one more? take the least important, quietest voice if every place is taken
    function strip(def, est) {
      const want = def.pri + est; if (desk.used() < CAP) { const s = desk.free(); if (s) return s; } let low = null, v0 = want; for (const s of desk.strips) if (s.src && s.voice && !s.voice.looped) { const v = s.voice.def.pri + s.voice.now; if (v < v0) { v0 = v; low = s; } } if (low) { voices.delete(low.voice); desk.stop(low, .02); } return low ? desk.free() : null;
    }
    function fire(name, def, o, buffer) {
      if (!running()) return null; const loose = def.bus === 'ui' || def.pri >= 5 ? 0 : 1, v = { name, def, x: 0, y: 0, z: 0, placed: false, og: 1, oc: 20000, pan: o.pan || 0, cut: o.cut, vol: o.vol * (1 + loose * rnd(-.16, .12)), now: 0, strip: null, looped: false, born: desk.now() + (o.delay || 0), fn: typeof o.pos === 'function' ? o.pos : null };
      if (o.pos && read(o.pos, 0)) { v.x = P.x; v.y = P.y; v.z = P.z; v.placed = true; occlude(v); } const h = hear(v); v.now = h.g * v.vol * def.vol; if (v.now < FLOOR * .6 && !v.fn) return null; const s = strip(def, v.now); if (!s) return null;
      v.strip = desk.start(s, v, buffer, { delay: o.delay || 0, rate: (o.rate || 1) * (1 + loose * rnd(-.035, .035)), level: v.now, cut: h.cut, pan: h.pan, wet: h.wet }); voices.add(v); recent[turn++ % 48] = name; return v;
    }
    const norm = (o) => ({ pos: o.pos ?? o.at ?? o.position ?? null, vol: clamp(+(o.volume ?? o.vol ?? o.gain ?? 1) || 0, 0, 3), rate: clamp(+(o.rate ?? 1) || 1, .25, 4), load: o.load, delay: o.delay || 0, pan: o.pan, cut: o.cut, wait: o.wait, hold: o.hold });
    // the person standing at P, so that a voice suits its owner
    const speaker = () => { let got = null, best = 1; for (const n of sim.npc?.list || []) { const q = n.person?.pos || n.pos; if (!q) continue; const d = Math.abs(q.x - P.x) + Math.abs(q.z - P.z); if (d < best && Math.abs(q.y - P.y) < 2.4) { best = d; got = n; } } return got?.person?.look; };
    function play(raw, opt) {
      try {
        const name = resolve(raw); if (!name || !running()) return null; const def = SOUNDS[name], o = norm(opt || {}); if (!def || def.loop) return hold(name, o); const now = desk.now(), rank = STING[name];
        if (now - (last.get(name) ?? -9) < def.gap) return null; if (rank != null && now - lastSting < (stingRank > 2 ? .9 : .22)) { if (rank <= stingRank) return null; if (stingV?.strip) desk.stop(stingV.strip, .04); } if (o.vol <= 0) return null; // one verdict at a time: the bigger one wins
        if (o.pos && def.bus !== 'ui') { if (!read(o.pos, 0)) o.pos = null; else { const d = Math.hypot(P.x - ear.x, P.y - ear.y, P.z - ear.z); if (typeof o.pos !== 'function' && (d > def.max || def.vol * o.vol * def.ref / Math.max(def.ref, d) < FLOOR)) return null; if (typeof o.pos !== 'function') o.pos = [P.x, P.y, P.z]; } } // copy it: callers reuse their vectors
        let odd = null; if (name === 'voice' && o.pos) { const l = speaker(); if (l) { odd = l.woman ? 1 : 0; o.rate *= .92 + (l.voice ?? .5) * .16; } }
        last.set(name, now); if (def.bus === 'ui') lastUi = performance.now(); if (name === 'stamp') lastStamp = now; if (rank != null) { lastSting = now; stingRank = rank; }
        const v = bank.pick(name, take.get(name), odd); if (v >= 0) { take.set(name, v); if (def.v > 1) bank.want(name, 0); const f = fire(name, def, o, bank.get(name, v)); if (rank != null) stingV = f; return f; }
        const late = o.wait ?? (def.bus === 'ui' ? .4 : /^step|^land|^jump/.test(name) ? .16 : .7); bank.want(name, def.bus === 'ui' || late < .3 ? 4 : 3, (b) => { if (desk.now() - now <= late) { take.set(name, 0); fire(name, def, o, b); } }, odd); return null;
      } catch (e) { sim.fault?.('audio play ' + raw, e); return null; }
    }

    // ---- loops -----------------------------------------------------------------------------------------------------------------
    // A handle owns one part per layer. Parts are only real voices while they can be heard and there is room for them.
    const loadOf = (l) => clamp(l.load ?? (l.rate - .75) / .75), rateOf = (l) => (l.load == null && l.mix ? 1 + (l.rate - 1) * .35 : l.rate);
    function loop(raw, opt) {
      let name = resolve(raw); const o = norm(opt || {}), L = { name, vol: o.vol, rate: o.rate, load: o.load, mix: null, fn: null, placed: false, x: 0, y: 0, z: 0, parts: [], dead: false, until: Infinity, again: 0 };
      if (!name) return { set() { return this; }, stop() {}, get playing() { return false; } }; if (SOUNDS[name] && !SOUNDS[name].loop && SOUNDS[name + '-loop']) name = L.name = name + '-loop';
      const put = (p) => { if (p == null) return; L.fn = typeof p === 'function' ? p : null; if (read(p, 0)) { L.x = P.x; L.y = P.y; L.z = P.z; L.placed = true; } }; put(o.pos);
      if (MIXES[name]) { L.mix = MIXES[name]; for (const m of L.mix) L.parts.push({ name: m.name, def: SOUNDS[m.name], m }); } else L.parts.push({ name, def: SOUNDS[name], m: null }); L.pulse = !L.mix && !SOUNDS[name].loop;
      for (const p of L.parts) Object.assign(p, { L, x: L.x, y: L.y, z: L.z, placed: L.placed, og: 1, oc: 20000, pan: o.pan || 0, cut: o.cut, vol: 1, now: 0, est: 0, strip: null, looped: true, seenAt: -9, jit: 1 + rnd(-.012, .012) }); loops.add(L);
      const h = { set(s = {}) { put(s.pos ?? s.at ?? s.position); const vv = s.volume ?? s.vol ?? s.gain; if (vv != null) L.vol = clamp(+vv || 0, 0, 3); if (s.rate != null) L.rate = clamp(+s.rate || 1, .25, 4); if (s.load != null) L.load = s.load; if (s.cut != null) for (const p of L.parts) p.cut = s.cut; return h; }, stop(fade = .25) { L.dead = true; L.fade = fade; }, get playing() { return !L.dead && L.parts.some((p) => p.strip); }, L }; return h;
    }
    // play() on something that loops keeps it running for a moment; playing it again in the same place only extends it
    function hold(name, o) {
      const secs = o.hold ?? SOUNDS[name]?.hold ?? 2.2, at = o.pos && read(o.pos, 0), x = P.x, y = P.y, z = P.z; for (const L of loops) if (L.held && !L.dead && L.name === name && (!at || Math.hypot(L.x - x, L.y - y, L.z - z) < 1.6)) { L.until = clock + secs; L.vol = o.vol; return L; }
      if (o.vol <= 0) return null; const h = loop(name, o), L = h.L; L.held = true; L.until = clock + secs; L.fade = .18; t5 = 1; return L;
    }
    const rank = []; const byRank = (a, b) => b.order - a.order, count = new Map();
    function runLoops() {
      rank.length = 0; count.clear();
      for (const L of loops) {
        if (clock > L.until) L.dead = true; if (L.fn && read(L.fn, clock)) { L.x = P.x; L.y = P.y; L.z = P.z; } if (L.dead) { for (const p of L.parts) if (p.strip) desk.stop(p.strip, L.fade ?? .25); loops.delete(L); continue; }
        if (L.pulse) { if (clock > L.again) { const d = SOUNDS[L.name]; L.again = clock + d.dur * rnd(1.02, 1.25); play(L.name, { pos: L.placed ? [L.x, L.y, L.z] : null, volume: L.vol, rate: L.rate }); } continue; }
        const load = loadOf(L); for (const p of L.parts) {
          p.x = L.x; p.y = L.y; p.z = L.z; p.placed = L.placed; p.vol = L.vol * (p.m ? p.m.gain(load) : 1); p.rate = clamp((p.m ? p.m.rate(rateOf(L), load) : L.rate) * p.jit, .2, 4); let q = p.vol * p.def.vol; if (q > FLOOR && p.placed) { const d = Math.hypot(p.x - ear.x, p.y - ear.y, p.z - ear.z); q = d >= p.def.max ? 0 : q * p.def.ref / Math.max(p.def.ref, d); if (q > FLOOR && clock - p.seenAt > (p.strip ? .8 : .4)) { p.seenAt = clock + rnd(0, .2); occlude(p); } } p.est = q > FLOOR ? p.vol * p.def.vol * hear(p).g : 0;
          if (p.est > FLOOR * (p.strip ? .7 : 1.15)) { p.order = p.def.pri * .5 + Math.min(1.5, p.est * 6) + (p.strip ? .12 : 0) + (p.placed ? 0 : 1); rank.push(p); } else if (p.strip) desk.stop(p.strip, .35);
        }
      }
      rank.sort(byRank); let n = 0; for (const p of rank) {
        const c = (count.get(p.name) || 0) + 1, ok = n < LOOPS && c <= SAME; if (!ok) { if (p.strip) desk.stop(p.strip, .3); continue; } n++; count.set(p.name, c); if (p.strip) { if (Math.abs(p.rate - p.sent) > .004) p.strip.src.playbackRate.setTargetAtTime(p.sent = p.rate, desk.now(), .09); bank.get(p.name, 0); continue; }
        const b = bank.get(p.name, 0); if (!b) { bank.want(p.name, p.placed ? 2 : 1); continue; } const s = strip(p.def, 1); if (!s) continue; const h = hear(p); p.now = h.g * p.vol * p.def.vol; p.sent = p.rate; p.strip = desk.start(s, p, b, { loop: true, offset: Math.random() * b.duration, rate: p.rate, fade: p.L.held ? .12 : .5, level: p.now, cut: h.cut, pan: h.pan, wet: h.wet });
      }
    }
    // twenty times a second: follow the ear and anything that moves
    function track(k) {
      for (const v of voices) { if (!v.strip) { voices.delete(v); continue; } if (!v.placed) continue; if (v.fn && read(v.fn, Math.max(0, desk.now() - v.born))) { v.x = P.x; v.y = P.y; v.z = P.z; if (Math.random() < .12) occlude(v); } const h = hear(v); v.now = h.g * v.vol * v.def.vol; desk.move(v.strip, v.now, h.cut, h.pan, h.wet, k); }
      for (const L of loops) for (const p of L.parts) if (p.strip) { const h = hear(p); p.now = h.g * p.vol * p.def.vol; desk.move(p.strip, p.now, h.cut, h.pan, h.wet, k); }
    }

    // ---- the place you are in --------------------------------------------------------------------------------------------------
    function setBed(name) { const n = BEDS[name] ? name : BED_ALIAS[name] || 'yard'; if (n === bedName && bed === BEDS[n]) return; bedName = n; bed = BEDS[n]; for (const l of local) l.stop(1.2); local.length = 0; for (const [s, v] of bed.loops || []) local.push(loop(s, { volume: v, pan: rnd(-.3, .3), cut: 5200 })); extras.length = 0; for (const [s, gap, v, away, o] of bed.extras || []) extras.push({ s, gap, v, away, o, next: clock + rnd(gap[0] * .5, gap[1]) }); }
    const local = [], extras = [];
    function findBed() { if (sim.machines?.active) return 'cab'; const a = sim.zones?.active, s = space; if (a && !a.exterior) return a.ambience || ZONE_BED[a.id] || (s >= 0 && s < 6 ? ['basement', 'interior-finish', 'interior-rough', 'interior-rough', 'interior-rough', 'interior-rough'][s] : 'yard'); if (s === 20) return 'office'; if (s >= 0) return ['basement', 'interior-finish'][s] || 'interior-rough'; if (inRect(SITE.pit, ear.x, ear.z, -1) && ear.y < 0) return 'pit'; if (ear.y > L6 && ear.x < 55) return 'deck'; if (a?.ambience) return a.ambience; return ear.z > SITE.street[1] - 1 ? 'street' : 'yard'; }
    const air = {}; for (const n of ['wind', 'wind-high', 'rain-ground', 'rain-deck', 'city']) air[n] = loop(n, { volume: 0 });
    const setAir = (n, v, cut) => { const L = air[n].L; L.vol += (v - L.vol) * .25; if (L.vol < .001 && v < .001) L.vol = 0; for (const p of L.parts) p.cut = cut; };
    function weather() {
      const w = sim.weather, kph = w ? (ear.y > 6 && w.windAt ? w.windAt(clamp(ear.y, 2, 70)) : w.windKph ?? 12) : 13 + 5 * Math.sin(clock * .31) + 3 * Math.sin(clock * .83), k = leakAt(space, ear.x, ear.z) * (ear.cab ? .3 : 1), cut = clamp(420 * Math.pow(40, k), 300, 17000), high = clamp((ear.y - 3) / 28), rain = w && !w.isSnow ? clamp(w.precip ?? 0) : 0, snow = w?.snowCover > .35 ? .6 : 1;
      setAir('wind', Math.pow(clamp(kph / 60, 0, 1.15), 1.5) * (.12 + .88 * k) * (1 + .5 * high), cut); setAir('wind-high', clamp((kph - 19) / 38) * k * k * clamp(.12 + high * 1.1), cut);
      const roof = space === 20 ? .95 : ear.cab ? .8 : space === 5 ? .5 : space < 0 && ear.y > 4 ? .75 : space >= 3 ? .25 * k : 0; setAir('rain-ground', Math.pow(rain, .7) * (space < 0 ? 1 : k * .85), cut); setAir('rain-deck', Math.pow(rain, .7) * roof, space === 20 || ear.cab ? 4200 : Math.max(cut, 1400)); setAir('city', .5 * (.3 + .7 * k) * (.85 + .35 * high) * snow * (workNow < .3 ? .8 : 1), cut * .8 * snow);
    }

    // ---- other people's noise --------------------------------------------------------------------------------------------------
    const crew = EMITTERS.map(([name, area, gap, vol, o = {}]) => ({ name, area, r: AREAS[area], gap, vol, o, next: o.first ?? rnd(.4, gap[1]) }));
    const fixed = FIXED.map(([name, p, v, o]) => ({ h: loop(name, { pos: p, volume: v }), v, o })); let machinesNear = 0;
    const loaded = (list) => !!list && list.some((m) => sim.modules?.has(m));
    // has another module got its own engine running? then the stand-ins keep quiet
    const engines = () => { let n = 0; for (const L of loops) if (!L.held && L.mix && L.placed && L.vol > 0) n++; return n; };
    // a real worker of the right trade in that area, but not one you are standing beside
    function someone(e) {
      const list = sim.npc?.list, T = e.o.trades, r = e.r; if (!list || !T) return null; let got = null, n = 0;
      for (const p of list) { const q = p.pos; if (!q || p.hidden || !T.includes(p.trade) || q.x < r[0] - 2.5 || q.x > r[3] + 2.5 || q.z < r[2] - 2.5 || q.z > r[4] + 2.5 || Math.abs(q.y + 1.3 - r[1]) > 3.4 || Math.hypot(q.x - ear.x, q.z - ear.z) < 7) continue; if (Math.random() * ++n < 1) got = p; }
      return got;
    }
    function busySite() {
      const minutes = (sim.time?.minutes ?? 540) % 1440; workNow = workLevel(minutes); const light = sim.sky ? sim.sky.day ?? 1 : minutes > 420 && minutes < 1100 ? 1 : 0; if (minuteWas != null) for (const h of HORNS) if (minuteWas < h && minutes >= h && minutes - minuteWas < 20) play('air-horn', { pos: [SITE.hoist[0] - 4, 5, SITE.hoist[3] + 6], volume: .7, wait: 3 }); minuteWas = minutes;
      for (const f of fixed) { const on = (!f.o.work || workNow > .2) && (!f.o.inside || space === 20) && !loaded(f.o.not); f.h.set({ volume: on ? f.v : 0 }); }
      let live = 0; for (const v of voices) if (v.crowd && v.strip) live++; machinesNear = engines();
      for (const e of crew) {
        if (clock < e.next) continue; const { o } = e, rate = o.day === 'any' ? 1 : o.day === 'light' ? light : workNow; if (rate < .05) { e.next = clock + rnd(3, 9); continue; } e.next = clock + rnd(e.gap[0], e.gap[1]) / Math.max(.2, rate); if (live >= 6 || (o.inside && space !== 20) || loaded(o.not) || (machinesNear && loaded(o.unless))) continue;
        if (e.area === 'self') { if (!sim.machines?.active && !sim.ui?.blocking) play(e.name, { volume: e.vol, pan: -.25, wait: 4 }); continue; }
        const def = SOUNDS[e.name]; let pos; if (o.path) { const back = o.flip && Math.random() < .5, a = o.path[back ? 1 : 0], b = o.path[back ? 0 : 1], T = o.path[2], dz = back ? 3.6 : 0; pos = (t) => { const k = Math.min(1, t / T); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k) + dz]; }; let near = 1e9; for (let k = 0; k <= 1; k += .125) near = Math.min(near, Math.hypot(lerp(a[0], b[0], k) - ear.x, lerp(a[1], b[1], k) - ear.y, lerp(a[2], b[2], k) - ear.z)); if (near > def.max * .75) continue; }
        else { const who = someone(e), r = e.r; if (who) pos = [who.pos.x, who.pos.y + 1.2, who.pos.z]; else { let x, z, tries = 0; do { x = rnd(r[0], r[3]); z = rnd(r[2], r[4]); } while (++tries < 5 && Math.hypot(x - ear.x, z - ear.z) < 11); if (tries === 5) continue; pos = [x, r[1], z]; } const d = Math.hypot(pos[0] - ear.x, pos[1] - ear.y, pos[2] - ear.z); if (d > def.max || e.vol * def.vol * def.ref / Math.max(def.ref, d) < FLOOR * 1.4) continue; }
        const v = o.hold ? hold(resolve(e.name), norm({ pos, volume: e.vol * CROWD, hold: o.hold * rnd(.7, 1.3) })) : play(e.name, { pos, volume: e.vol * CROWD * rnd(.7, 1.05), wait: 6 }); if (v && !v.held) { v.crowd = true; live++; }
      }
      for (const x of extras) if (clock > x.next) { x.next = clock + rnd(x.gap[0], x.gap[1]); if (x.o.wetOnly && !(sim.weather?.wet > .25)) continue; const a = rnd(0, 6.283), d = rnd(x.away[0], x.away[1]); play(x.s, { pos: [ear.x + Math.cos(a) * d, ear.y + rnd(-1, 1.5), ear.z + Math.sin(a) * d], volume: x.v, wait: 5 }); }
    }

    // ---- people close enough to watch: the noise follows their hands and feet ------------------------------------------------------
    const walkers = [null, null]; const busyHands = new WeakMap();
    function nearCrew() {
      walkers[0] = walkers[1] = null; let d0 = 81, d1 = 81; const list = sim.npc?.list; if (!list || sim.ui?.openApp) return;
      for (const n of list) {
        const p = n.pos; if (!p || n.hidden || n.shown === false) continue; const q = n.person?.pos || p, dx = q.x - ear.x, dy = q.y + 1.5 - ear.y, dz = q.z - ear.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 700 || Math.abs(dy) > 3.2) continue;
        if (n.person?.speed > .4 && d2 < 81) { if (d2 < d0) { d1 = d0; walkers[1] = walkers[0]; d0 = d2; walkers[0] = n; } else if (d2 < d1) { d1 = d2; walkers[1] = n; } continue; }
        const an = n.anim, H = an === 'talk' ? (d2 < 200 ? TALK : null) : an in HANDS && HANDS[an] ? HANDS[an] : an === 'kneel' || an === 'ladder' || an === 'operate' ? TRADE_HANDS[n.trade] : null; if (!H) continue; let at = busyHands.get(n); if (at === undefined) { busyHands.set(n, clock + rnd(.3, H[1] + H[2])); continue; } if (clock < at || (an !== 'talk' && workNow < .05)) continue;
        busyHands.set(n, clock + H[1] + Math.random() * H[2]); play(H[0], { pos: [q.x, q.y + (an === 'kneel' || an === 'shovel' || an === 'sweep' ? .4 : an === 'drill-up' ? 2.3 : 1.4), q.z], volume: H[3], wait: 1.5 });
      }
    }
    const TALK = ['voice', 2.6, 5, .7], strideOf = new WeakMap();
    function theirSteps(dt) { for (const n of walkers) if (n?.person) { const s = (strideOf.get(n) || 0) + n.person.speed * dt; if (s > .74) { strideOf.set(n, 0); const p = n.person.pos, sp = spaceOf(p.x, p.y + 1, p.z), surf = sp >= 0 && sp < 20 ? 'concrete' : sp === -1 && p.y < 1 && sim.terrain?.surface ? sim.terrain.surface(p.x, p.z) : 'concrete'; play(FOOT[surf] || 'step-concrete', { pos: [p.x, p.y, p.z], volume: .8 }); } else strideOf.set(n, s); } }

    // ---- loose things landing ------------------------------------------------------------------------------------------------------
    const lastV = new WeakMap(), landing = (it) => resolve(it.def?.sound || DROP[it.name] || DROP_BY[it.def?.surface]) || (it.body?.mass?.() > 25 ? 'thud' : 'clank');
    this.fixed = (h) => {
      if (!running() || !sim.props?.active) return; for (const it of sim.props.active) {
        const t = it.track; if (!t || !t.awake || !t.dirty) continue; const c = t.cur.p, p = t.prev.p, dx = c.x - ear.x, dz = c.z - ear.z; if (dx * dx + dz * dz > 900) continue; const vx = (c.x - p.x) / h, vy = (c.y - p.y) / h, vz = (c.z - p.z) / h; let v = lastV.get(it); if (!v) { lastV.set(it, v = { x: vx, y: vy, z: vz, at: -9 }); continue; }
        const j = Math.hypot(vx - v.x, vy - v.y, vz - v.z); v.x = vx; v.y = vy; v.z = vz; if (j < (it.carried ? 6 : 1.1) || j > 60 || clock - v.at < .11) continue; v.at = clock; play(landing(it), { pos: [c.x, c.y, c.z], volume: clamp((j - .6) / 5, .08, 1.1), rate: rnd(.94, 1.07) });
      }
    };

    // ---- your own body, and the game's events -------------------------------------------------------------------------------------
    const outdoors = () => space < 0 && sim.player.pos.y < 1.2;
    function step(e) {
      side = -side; const w = sim.weather, surf = e?.surface, ladder = surf === 'ladder', vol = sim.player.crouch ? .5 : e?.sprint ? 1.25 : .9; let name = FOOT[surf] || 'step-concrete'; if (outdoors() && !ladder) { if (w?.snowCover > .35) name = 'step-snow'; else if (w?.wet > .45 && name === 'step-dirt') name = 'step-mud'; }
      if (bank.pick(name) < 0 && name !== 'step-concrete' && bank.pick('step-concrete') >= 0) { bank.want(name, 4); play('step-concrete', { volume: vol * .8, pan: side * .12 }); } else play(name, { volume: vol, pan: side * .12, rate: e?.sprint ? 1.04 : 1 });
      if (space < 0 && w && !w.isSnow && w.wet > .6 && !ladder && Math.random() < .5) play('step-water', { volume: .32 * w.wet, pan: side * .12 }); // puddles
    }
    const on = (ev, fn) => bus.on(ev, (p) => { try { fn(p || {}); } catch (e) { sim.fault?.('audio ' + ev, e); } });
    on('player:step', step); on('player:jump', () => play('jump')); on('player:land', (e) => { play('land', { volume: clamp(.35 + (e.height || .5) * .3, .4, 1.4) }); if (e.height > 1.6) play('hat-clunk', { volume: .5, delay: .06 }); }); on('player:ladder', () => play('step-ladder')); on('player:grab', (it) => { play('grab'); bank.want(landing(it), 1); }); on('player:fall', () => play('thud', { volume: .9 })); on('player:teleport', () => { snap = true; });
    // a field report has its own stamp and verdict, so the bus only speaks up if the sheet did not
    on('inspect:found', (e) => { const t = desk.now(); setTimeout(() => { if (lastSting < t - .05 && lastStamp < t - .05) play(e.correct === false ? 'ui-bad' : 'ui-good'); }, 340); }); on('app:open', () => play('tablet-open')); on('app:close', () => play('tablet-close'));
    on('mission:start', () => play('ui-done')); on('mission:step', () => play('ui-good', { delay: .05 })); on('mission:done', (e) => { if (e.daily) play((e.score ?? 100) >= 50 ? 'success' : 'ui-done'); else if (e.stars !== 0) play('mission-done'); }); on('rank:up', () => play('mission-done')); on('incident', () => play('alert'));
    on('kpi:change', (e) => { const d = +e.delta || 0; if (Math.abs(d) >= 1) play(d > 0 ? 'kpi-up' : 'kpi-down', { delay: .42 }); });
    on('zone:enter', (e) => { held = ''; ambience(); if (e.zone?.id && !e.zone.exterior) for (const c of crew) if (c.area === e.zone.id) bank.want(c.name, 0); }); on('weather:change', () => { t5 = 1; }); on('machine:enter', () => { play('cab-door'); held = ''; ambience(); }); on('machine:exit', () => { play('cab-door'); held = ''; ambience(); }); on('npc:talk', (e) => { const n = sim.npc.get(e.id); if (n) play('voice', { pos: n.person?.head || n.pos, volume: .8 }); }); on('map:waypoint', () => play('pen')); on('ui:blocking', duck);
    // Every button ticks, unless the code behind it already made a sound of its own
    document.addEventListener('click', (e) => { if (!running() || !e.target?.closest?.('button,a,[role=button],[role=tab],[role=option],summary,label')) return; const t = performance.now(); setTimeout(() => { if (lastUi < t - 4) play('ui-tick'); }, 0); }, { capture: true, passive: true });

    function ambience(name) { held = name || ''; setBed(held || findBed()); }
    // reading the tablet or talking to somebody pushes the site into the background
    function duck() { const D = desk.d; if (!D) return; const app = sim.ui?.openApp && !document.body.classList.contains('see-through'), busy = sim.ui?.blocking, k = app ? .34 : busy ? .6 : 1, c = app ? 1500 : busy ? 7000 : 20000; if (duck.k === k) return; duck.k = k; D.duck.gain.setTargetAtTime(k, desk.now(), .18); D.duckF.frequency.setTargetAtTime(c, desk.now(), .18); }

    // ---- on, off, hidden ---------------------------------------------------------------------------------------------------------
    function wake() { const c = desk.ctx; if (!c || c.state === 'closed') return; const go = open && level > 0 && !document.hidden; try { const p = go ? (c.state !== 'running' ? c.resume() : null) : c.state === 'running' ? c.suspend() : null; p?.catch?.(() => {}); } catch { /* the browser said not yet */ } }
    function setLevel(v) { v = clamp(+v || 0); const was = level; level = v; const D = desk.d; if (!D) return; if (v > 0) wake(); D.master.gain.cancelScheduledValues(0); D.master.gain.setTargetAtTime(v > 0 ? Math.pow(v, 1.5) * 1.6 : 0, desk.now(), was ? .05 : .25); if (!v) setTimeout(() => { if (!level) wake(); }, 350); }
    function unlock() { if (!desk.able) return false; if (!desk.ctx) { if (!desk.build()) return false; open = true; setLevel(level); duck.k = null; duck(); setBed(bedName); const b = desk.ctx.createBuffer(1, 1, 22050), s = desk.ctx.createBufferSource(); s.buffer = b; s.connect(desk.ctx.destination); s.start(0); } open = true; wake(); return true; } // the one silent sample is what older iPhones need to believe the tap
    level = clamp(+(state?.get('settings.sound', .7) ?? .7) || 0); state?.on('settings.sound', (v) => setLevel(v ?? .7));
    for (const ev of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) addEventListener(ev, () => { if (!open || (desk.ctx && desk.ctx.state !== 'running' && level > 0)) unlock(); }, { capture: true, passive: true });
    document.addEventListener('visibilitychange', wake); addEventListener('pagehide', () => { try { desk.ctx?.suspend()?.catch?.(() => {}); } catch { /* closing anyway */ } }); addEventListener('pageshow', wake);

    // Props that hum: note where the zones put them
    if (sim.props?.place) { const place = sim.props.place, m = new sim.THREE.Vector3(); sim.props.place = function (kit, name, x, y, z, o = {}) { const r = place.call(this, kit, name, x, y, z, o), H = HUMS[name] || (name === 'light-tower' ? ['generator', .55] : null); if (H && !kit.noPhysics && !o.empty && !o.off && o.on !== false) { m.set(x, y + .8, z).applyMatrix4(kit.M); const p = [m.x, m.y, m.z]; if (!hums.some((h) => h.name === name && Math.hypot(h.p[0] - p[0], h.p[1] - p[1], h.p[2] - p[2]) < 1)) hums.push({ name, p, v: H[1], h: loop(H[0], { pos: p, volume: name === 'light-tower' && !sim.sky?.lightsOn ? 0 : H[1] }) }); } return r; }; }
    on('sky:lights', (e) => { for (const h of hums) if (h.name === 'light-tower') h.h.set({ volume: e.on ? h.v : 0 }); });

    // Have the everyday sounds ready before the first tap
    const warm = () => { for (const n of ['ui-tap', 'ui-tick', 'tablet-open', 'tablet-close', 'ui-good', 'ui-bad', 'step-gravel', 'step-dirt', 'step-concrete', 'camera', 'success']) bank.want(n, 1); for (const n of ['city', 'wind', 'step-gravel', 'step-concrete', 'step-dirt', 'paper', 'stamp', 'pen', 'hat-clunk', 'fail', 'land', 'grab', 'plastic', 'clank', 'thud', 'voice']) bank.want(n, 0); }; if (level > 0) bus.once('boot:ready', () => setTimeout(warm, 300));

    // ---- every frame ------------------------------------------------------------------------------------------------------------
    this.update = (dt) => {
      clock += dt; if (!running()) return; const e = sim.camera.matrixWorld.elements, n = Math.hypot(e[0], e[2]) || 1, f = Math.hypot(e[8], e[10]) || 1; ear.x = e[12]; ear.y = e[13]; ear.z = e[14]; ear.rx = e[0] / n; ear.rz = e[2] / n; ear.fx = -e[8] / f; ear.fz = -e[10] / f; ear.cab = !!sim.machines?.active; space = spaceOf(ear.x, ear.y, ear.z);
      t20 += dt; t5 += dt; if (snap) { snap = false; for (const L of loops) for (const p of L.parts) p.seenAt = -9; t5 = 1; track(.01); }
      if (t5 >= .2) { t5 = 0; if (!held) setBed(findBed()); weather(); duck(); busySite(); nearCrew(); runLoops(); }
      if (t20 >= .05) { track(.06); theirSteps(t20); t20 = 0; }
    };

    sim.audio.impl = {
      play, loop, ambience, unlock, names: NAMES, recent, has: (n) => !!resolve(n), get unlocked() { return !!desk.ctx; }, get running() { return !!running(); },
      stats: () => ({ state: desk.ctx?.state || 'none', running: !!running(), level, voices: desk.used(), oneShots: voices.size, loops: loops.size, playing: desk.strips.filter((s) => s.src).map((s) => s.voice?.name), levels: desk.strips.filter((s) => s.src && s.voice).map((s) => s.voice.name + ' ' + s.voice.now.toFixed(3)), bed: bedName, space, work: workNow, hums: hums.length, buffers: bank.size, mb: +bank.mb.toFixed(1), pending: bank.pending, ...bank.stats }),
      probe: (name) => { let b = null; for (const s of desk.strips) if (s.src && s.voice?.name === name && (!b || s.voice.now > b.level)) b = { level: +s.voice.now.toFixed(4), cut: Math.round(hear(s.voice).cut), pan: +hear(s.voice).pan.toFixed(2) }; return b; },
      // for tests and the settings screen: how loud is the output right now?
      meter() { const c = desk.ctx; if (!c) return { rms: 0, peak: 0 }; if (!this.an) { this.an = c.createAnalyser(); this.an.fftSize = 8192; desk.d.clip.connect(this.an); this.buf = new Float32Array(8192); } this.an.getFloatTimeDomainData(this.buf); let s = 0, p = 0; for (const v of this.buf) { s += v * v; p = Math.max(p, Math.abs(v)); } return { rms: Math.sqrt(s / 8192), peak: p }; },
    };
    setBed('yard');
  },
};
