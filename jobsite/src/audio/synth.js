// A small sound-synthesis bench. A recipe (see sounds.js) paints impacts, grains and engine pulses into sample tracks and wires them through
// native WebAudio nodes on an OfflineAudioContext, so the browser does the heavy work off the main thread and hands back one AudioBuffer.
//
// Loops join up without a crossfade: every source in a loop repeats exactly every T seconds (oscillators are tuned to whole cycles per loop,
// noise and tracks are T-long loops), so once the filters have settled the output itself repeats every T, and we keep one period of it.
import { rng } from '../core/rng.js';
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const WARM = .9;                    // seconds a loop runs before we start keeping it
const Offline = () => globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
const SLICE = 4;                    // ms of painting before the page gets a turn
export const slices = { longest: 0 };
const port = globalThis.MessageChannel ? new MessageChannel() : null, waiting = []; if (port) port.port1.onmessage = () => waiting.shift()?.(); // a zero timeout waits 4 ms or more, this does not
const nextTask = () => new Promise((ok) => { if (port) { waiting.push(ok); port.port2.postMessage(0); } else setTimeout(ok, 0); });
const rest = (hurry) => (hurry ? nextTask() : new Promise((ok) => setTimeout(ok, 7)));
let noiseCache = new Map();
export const dropCaches = () => { noiseCache = new Map(); };

// white, pink (equal energy per octave) or brown (rumble) noise, 8.5 s, shared by every recipe at that sample rate
const KINDS = ['white', 'pink', 'brown'];
function hiss(kind) {
  const r = rng(kind); if (kind === 'white') return () => r() * 2 - 1; if (kind === 'brown') { let y = 0; return () => { y = y * .996 + (r() * 2 - 1) * .06; return y * 1.6; }; }
  let a = 0, c = 0, e = 0, f = 0; return () => { const w = r() * 2 - 1; a = .997 * a + w * .029591; c = .985 * c + w * .032534; e = .95 * e + w * .048056; f = .85 * f + w * .09; return (a + c + e + f + w * .05) * 2.4; };
}
const shelve = (ctx, kind, d) => { const b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.copyToChannel(d, 0); noiseCache.set(kind + ctx.sampleRate, b); return b; };
function noiseBuffer(ctx, kind) { const b = noiseCache.get(kind + ctx.sampleRate); if (b) return b; const d = new Float32Array(Math.round(ctx.sampleRate * 8.5)), f = hiss(kind); for (let i = 0; i < d.length; i++) d[i] = f(); return shelve(ctx, kind, d); }
// the same, made in slices before a recipe needs it
async function prime(ctx, hurry) { for (const kind of KINDS) { if (noiseCache.has(kind + ctx.sampleRate)) continue; const d = new Float32Array(Math.round(ctx.sampleRate * 8.5)), f = hiss(kind); let t = performance.now(); for (let i = 0; i < d.length;) { const e = Math.min(d.length, i + 6000); for (; i < e; i++) d[i] = f(); if (performance.now() - t > SLICE) { await rest(hurry); t = performance.now(); } } shelve(ctx, kind, d); } }

// T seconds of the same noise with its end blended into its start, so it can go round for ever without a tick
function noiseLoop(ctx, kind, T) {
  const key = `${kind}${ctx.sampleRate}|${T}`; let b = noiseCache.get(key); if (b) return b; const sr = ctx.sampleRate, src = noiseBuffer(ctx, kind).getChannelData(0), n = Math.round(T * sr), x = Math.min(Math.round(sr * .12), src.length - n), d = src.slice(0, n);
  for (let i = 0; i < x; i++) { const k = i / x * Math.PI / 2; d[i] = src[i] * Math.sin(k) + src[n + i] * Math.cos(k); }
  b = ctx.createBuffer(1, n, sr); b.copyToChannel(d, 0); noiseCache.set(key, b); return b;
}

// One strip of samples that recipes paint events into. Painting is only noted down here: Bench.paint() does it later in short slices, so that
// making a long rumble never holds up a frame. In a loop, events that run past the end wrap round to the start.
class Track {
  constructor(s) { this.s = s; this.sr = s.sr; this.r = s.r; this.d = new Float32Array(Math.ceil((s.T || s.end) * s.sr)); this.wrap = !!s.T; }
  _run(at, dur, fn) { const N = this.d.length, i = Math.round(at * this.sr); this.s.ops.push({ d: this.d, i: this.wrap ? ((i % N) + N) % N : Math.max(0, i), n: this.wrap ? Math.ceil(dur * this.sr) : Math.min(Math.ceil(dur * this.sr), N - Math.max(0, i)), fn, wrap: this.wrap }); return this; }
  // damped sine. d = time to fall 60 dB. bend: starts this many times higher and settles (a thump drops in pitch)
  sine(at, f, d, g, { a = 0, bend = 1, bendT = .03, ph = 0 } = {}) { if (f > this.sr * .47) return this; const w = TAU * f / this.sr, k60 = Math.exp(-6.908 / (d * this.sr)), an = a * this.sr, kb = Math.exp(-1 / (bendT * this.sr)); let e = g, p = ph, b = bend - 1; return this._run(at, d * 1.15 + a, (k) => { const v = Math.sin(p) * e * (k < an ? k / an : 1); if (k >= an) e *= k60; p += w * (1 + b); b *= kb; return v; }); }
  // a thump drops in pitch as it lands, and is squared off a little: the overtones let a small speaker suggest the bass it cannot play
  thump(at, f, d, g) { const { sr } = this, k60 = Math.exp(-6.908 / (d * sr)), kb = Math.exp(-1 / (.016 * sr)), w = f / sr, an = .0012 * sr; let e = g * .62, x = 0, b = .9; return this._run(at, d * 1.1, (k) => { const q = Math.sin(TAU * x) * 2.6, v = q / (1 + Math.abs(q)) * e * (k < an ? k / an : 1); e *= k60; x += w * (1 + b); b *= kb; return v; }); }
  // struck object: list of [frequency, level, decay]. spread detunes each strike a little so no two are the same
  modes(at, list, g = 1, spread = .012) { for (const [f, a, d] of list) this.sine(at, f * (1 + (this.r() - .5) * 2 * spread), d * (.88 + this.r() * .24), a * g * (.85 + this.r() * .3)); return this; }
  // noise burst through gentle high and low pass. a = attack, h = hold, d = 60 dB decay
  burst(at, { d = .03, g = 1, lp = 9000, hp = 100, a = .0004, h = 0 } = {}) { const { r, sr } = this, kl = 1 - Math.exp(-TAU * lp / sr), kh = 1 - Math.exp(-TAU * hp / sr), k60 = Math.exp(-6.908 / (d * sr)), an = Math.max(1, a * sr), hn = an + h * sr; let e = g * 1.6, l = 0, l2 = 0, b = 0; return this._run(at, a + h + d * 1.1, (k) => { l += ((r() * 2 - 1) - l) * kl; l2 += (l - l2) * kl; b += (l2 - b) * kh; if (k > hn) e *= k60; return (l2 - b) * e * (k < an ? k / an : 1); }); }
  // noise through a resonance that may slide from f to f2: scrapes, scuffs, squelch, air. Same loudness whatever the width
  ring(at, { f = 1000, f2 = f, q = 3, d = .05, g = 1, a = .001, h = 0 } = {}) {
    const { r, sr } = this, dur = a + h + d, n = dur * sr, k60 = Math.exp(-6.908 / (d * sr)), an = Math.max(1, a * sr), hn = an + h * sr, fr = f2 / f; let y1 = 0, y2 = 0, x1 = 0, x2 = 0, e = g, c = 0, r2 = 0, m = 0;
    return this._run(at, dur * 1.08, (k) => { if ((k & 31) === 0) { const fc = Math.min(sr * .42, f * Math.pow(fr, Math.min(1, k / n))), rr = Math.exp(-Math.PI * fc / q / sr); r2 = rr * rr; c = 2 * rr * Math.cos(TAU * fc / sr); m = (1 - r2) * .5 * Math.min(6, .485 * Math.sqrt(sr * .5 * q / fc)); } const x = r() * 2 - 1, y = c * y1 - r2 * y2 + (x - x2) * m; y2 = y1; y1 = y; x2 = x1; x1 = x; if (k > hn) e *= k60; return y * e * (k < an ? k / an : 1); });
  }
  // sine that slides from f to f2: bubbles die away as they rise; hum:true swells and fades instead (squeaks, birds)
  chirp(at, f, f2, dur, g, { a = .002, h2 = 0, h3 = 0, hum = false } = {}) { const { sr } = this, n = dur * sr, an = a * sr, lr = Math.log(f2 / f); let p = 0; return this._run(at, dur, (k) => { const x = k / n; p += TAU * f * Math.exp(lr * x) / sr; return (Math.sin(p) + h2 * Math.sin(2 * p) + h3 * Math.sin(3 * p)) * g * Math.min(1, k / an) * (hum ? Math.sin(Math.PI * Math.min(1, .1 + x * .9)) : Math.exp(-3.2 * x) * (1 - x)); }); }
  // stick-slip creak: a slow train of little pops ringing a body
  creak(at, dur, f0, f1, body, g) { let t = 0; while (t < dur) { const x = t / dur; this.modes(at + t, body, g * Math.sin(Math.PI * clamp(x * .92 + .06)) * (.5 + this.r() * .8), .03); t += 1 / (f0 + (f1 - f0) * x) * (.8 + this.r() * .4); } return this; }
  // many small events: fn(track, time, 0..1 progress, i). shape bends where they fall: >1 crowds them to the start
  scatter(at, dur, n, fn, shape = 1) { for (let i = 0; i < n; i++) { const x = Math.pow(this.r(), shape); fn(this, at + x * dur, x, i); } return this; }
  // anything else: fn(seconds since at, sample index)
  paint(at, dur, fn) { const { sr } = this; return this._run(at, dur, (k) => fn(k / sr, k)); }
}

export class Bench {
  constructor(ctx, { T = 0, dur, seed, variant = 0 }) { this.ctx = ctx; this.sr = ctx.sampleRate; this.T = T; this.end = T ? T + WARM : dur; this.dur = T || dur; this.v = variant; this.r = rng(seed); this.tracks = []; this.ops = []; this.out = ctx.createGain(); this.out.connect(ctx.destination); }
  rnd(a = 0, b = 1) { return a + (b - a) * this.r(); }
  fq(f) { return this.T ? Math.max(1, Math.round(f * this.T)) / this.T : f; }          // nearest frequency that fits the loop
  gain(v = 1, to = this.out) { const g = this.ctx.createGain(); g.gain.value = v; g.connect(to); return g; }
  filt(type, f, q = .7, to = this.out, db = 0) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = Math.min(f, this.sr * .49); b.Q.value = q; b.gain.value = db; b.connect(to); return b; }
  lp(f, to, q = .7) { return this.filt('lowpass', f, q, to); } hp(f, to, q = .7) { return this.filt('highpass', f, q, to); } bp(f, q, to) { return this.filt('bandpass', f, q, to); } peak(f, q, db, to) { return this.filt('peaking', f, q, to, db); }
  osc(type, f, to, { at = 0, stop = this.end, det = 0 } = {}) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = this.fq(f); if (det && !this.T) o.detune.value = det; o.connect(to); o.start(at); o.stop(stop + .01); return o; }
  // several harmonics at once: [[multiple, level], ...]
  tones(type, f, list, to) { for (const [m, g] of list) if (f * m < this.sr * .47) this.osc(type, f * m, this.gain(g, to)); return to; }
  noise(to, kind = 'white', at = 0) { const s = this.ctx.createBufferSource(); s.buffer = this.T ? noiseLoop(this.ctx, kind, this.T) : noiseBuffer(this.ctx, kind); s.loop = true; s.connect(to); s.start(at, this.rnd(0, this.T || 5)); return s; }
  track(to = this.out) { const t = new Track(this); this.tracks.push([t, to]); return t; }
  drive(k, to = this.out) { const w = this.ctx.createWaveShaper(), n = 513, c = new Float32Array(n), m = Math.tanh(k); for (let i = 0; i < n; i++) c[i] = Math.tanh((i / (n - 1) * 2 - 1) * k) / m; w.curve = c; w.connect(to); return w; }
  // breakpoints [[time, value], ...]: exp:true ramps by ratio (values must stay above 0)
  env(param, pts, exp) { param.setValueAtTime(pts[0][1], pts[0][0]); for (let i = 1; i < pts.length; i++) exp ? param.exponentialRampToValueAtTime(Math.max(1e-5, pts[i][1]), pts[i][0]) : param.linearRampToValueAtTime(pts[i][1], pts[i][0]); return param; }
  lfo(param, f, depth, type = 'sine') { this.osc(type, f, this.gain(depth, param)); return param; }
  // slow irregular movement: three unrelated sines around rate
  wander(param, rate, depth) { for (const [m, g] of [[1, .5], [2.31, .32], [4.17, .2]]) this.lfo(param, rate * m * this.rnd(.85, 1.15), depth * g * (this.r() < .5 ? -1 : 1)); return param; }
  // hurry: something is waiting to be heard. Otherwise leave most of each frame to the game
  async paint(hurry) {
    let t = performance.now(); for (const { d, i, n, fn, wrap } of this.ops) for (let k = 0, p = i; k < n;) { const e = Math.min(n, k + 6000); if (wrap) for (; k < e; k++) { d[p] += fn(k); if (++p === d.length) p = 0; } else for (; k < e; k++) d[i + k] += fn(k); const now = performance.now(); if (now - t > SLICE) { slices.longest = Math.max(slices.longest, now - t); await rest(hurry); t = performance.now(); } } this.ops.length = 0;
  }
  async render(hurry) {
    await this.paint(hurry);
    for (const [t, to] of this.tracks) { const b = this.ctx.createBuffer(1, t.d.length, this.sr); b.copyToChannel(t.d, 0); const s = this.ctx.createBufferSource(); s.buffer = b; s.loop = !!this.T; s.connect(to); s.start(0); }
    const p = this.ctx.startRendering(); const full = p?.then ? await p : await new Promise((ok) => { this.ctx.oncomplete = (e) => ok(e.renderedBuffer); });
    return finish(this.ctx, full, this.T);
  }
}

// Cut the loop out, remove any offset, and bring everything to one working level. Loudness is judged with the bass rolled off, because that is
// what a phone speaker does: a rumble that only measures loud is not loud. One-shots lose some bass and may push into a soft knee, the way
// recorded hits are mastered, so a footstep carries without its first millisecond eating all the headroom.
const LOUD = .24, CEIL = .92, KNEE = .55;
const knee = (v) => { const a = Math.abs(v); return a <= KNEE ? v : Math.sign(v) * (KNEE + (CEIL - KNEE) * (1 - Math.exp(-(a - KNEE) / (CEIL - KNEE)))); };
function finish(ctx, full, T) {
  const sr = full.sampleRate, n = T ? Math.round(T * sr) : full.length, src = full.getChannelData(0), off = T ? full.length - n : 0, d = new Float32Array(n), win = Math.round(sr * .05), kl = 1 - Math.exp(-TAU * 280 / sr), kb = 1 - Math.exp(-TAU * 120 / sr);
  let mean = 0, pk = 0, loud = 0, acc = 0, lo = 0, bass = 0; for (let i = 0; i < n; i++) mean += src[off + i]; mean /= n;
  for (let i = 0; i < n; i++) { let v = src[off + i] - mean; if (!T) { bass += (v - bass) * kb; v -= bass * .55; } d[i] = v; const a = Math.abs(v); if (a > pk) pk = a; lo += (v - lo) * kl; acc += (v - lo) ** 2; if (i % win === win - 1) { loud = Math.max(loud, acc / win); acc = 0; } }
  const k = Math.min((T ? 1.3 : 2.6) / (pk || 1), LOUD / (Math.sqrt(loud) || 1e-3)), out = T ? 0 : Math.min(n >> 2, Math.round(sr * .012));
  for (let i = 0; i < n; i++) { d[i] = knee(d[i] * k); if (i >= n - out) d[i] *= (n - i) / out; else if (!T && i < 24) d[i] *= i / 24; }
  const b = ctx.createBuffer(1, n, sr); b.copyToChannel(d, 0); return b;
}

// Render one recipe. Low-pitched beds and long loops are made at 22 kHz to save memory: they lie under everything else, and a phone speaker is quiet above 11 kHz; if a browser refuses that rate we fall back.
export async function render(name, def, variant = 0, rate = 44100, hurry = false) {
  const C = Offline(); if (!C) throw new Error('no offline audio'); const T = def.loop || 0, secs = T ? T + WARM : def.dur; let ctx = null;
  for (const sr of def.lo ? [rate / 2, rate] : T >= 3 ? [22050, rate] : [rate]) { try { ctx = new C(1, Math.round(secs * sr), sr); break; } catch { /* try the next rate */ } } if (!ctx) throw new Error('offline audio refused');
  await prime(ctx, hurry); const t0 = performance.now(), s = new Bench(ctx, { T, dur: def.dur, seed: name + '#' + variant, variant }); def.build(s, variant); slices.longest = Math.max(slices.longest, performance.now() - t0); return s.render(hurry);
}
// Room response for the shared reverb: a dense early cluster, then a tail that loses its top end as it dies
export function roomImpulse(ctx, seconds = 1.15) {
  const sr = ctx.sampleRate, n = Math.round(seconds * sr), b = ctx.createBuffer(2, n, sr), r = rng('room');
  for (let c = 0; c < 2; c++) { const d = new Float32Array(n); let y = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = .62 * Math.exp(-t * 3.2) + .05; y += ((r() * 2 - 1) - y) * k; d[i] = y * Math.exp(-6.9 * t / seconds) * Math.min(1, t / .006) * .5; } for (let e = 0; e < 9; e++) { const i = Math.round((.007 + r() * .055) * sr); d[i] += (r() < .5 ? -1 : 1) * (.55 - e * .04); } b.copyToChannel(d, c); } return b;
}
