import { ROLES } from '../config.js';
// Persistent player state. One plain JSON object, addressed by dotted path.
//   state.get('kpi.safety'), state.set('role', 'hse'), state.update('xp.total', v => (v||0)+5), state.on('kpi', fn)
// Saved to localStorage (debounced), handed over on hot reload, and mirrored by systems/cloudsave.js when available.
const KEY = 'jobsite-save-v1';
export const DEFAULTS = () => ({
  v: 1, savedAt: 0, role: null, name: '', onboarded: false, ppe: false,
  time: { day: 1, minutes: 7 * 60 },
  pos: null,
  kpi: { safety: 72, quality: 70, schedule: 66, cost: 70, team: 70 },
  xp: { total: 0, byRole: {} },
  found: {},            // deficiency id -> { t, score, correct, action, trade }
  missions: {},         // mission id -> { status:'active'|'done', step, score, best }
  learned: {},          // knowledge topic id -> 1
  badges: {},
  apps: {},             // app id -> any JSON the app wants to keep
  settings: { quality: 'auto', region: 'ca', sound: 0.7, look: 1, invertY: false, leftHanded: false, reducedMotion: false, textSize: 1 },
});
// A value of the wrong kind (a word where a number belongs, a list where an object belongs, nothing at all) never replaces a good default
const plain = (x) => !!x && typeof x === 'object' && !Array.isArray(x), num = (x, lo, hi, d) => (Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : d);
const merge = (a, b) => { if (a == null) return b === undefined ? a : b; if (b == null || typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b) || (typeof b === 'number' && !Number.isFinite(b))) return a; if (!plain(a)) return b; const o = { ...a }; for (const k in b) o[k] = k in a ? merge(a[k], b[k]) : b[k]; return o; };
const only = (o, good) => { for (const k in o) if (!good(o[k])) delete o[k]; };
// Every save goes through here: this phone's, a save code, the copy in the account. A damaged one loses the damaged parts and nothing else
export function clean(save) {
  const d = merge(DEFAULTS(), plain(save) ? save : {}), D = DEFAULTS(), t = d.time, s = d.settings; d.v = 1;
  if (!Object.hasOwn(ROLES, d.role)) d.role = null; if (typeof d.name !== 'string') d.name = ''; t.day = Math.floor(num(t.day, 1, 9999, 1)); t.minutes = num(t.minutes, 0, 1439, D.time.minutes);
  if (!plain(d.pos) || ![d.pos.x, d.pos.y, d.pos.z].every(Number.isFinite)) d.pos = null; else d.pos.yaw = num(d.pos.yaw, -1e4, 1e4, 0);
  for (const k in D.kpi) d.kpi[k] = num(d.kpi[k], 0, 100, D.kpi[k]); d.xp.total = num(d.xp.total, 0, 1e9, 0); only(d.xp.byRole, Number.isFinite); only(d.found, plain); only(d.missions, plain);
  if (!['auto', 'low', 'medium', 'high'].includes(s.quality)) s.quality = D.settings.quality; if (!['ca', 'us'].includes(s.region)) s.region = D.settings.region; s.sound = num(s.sound, 0, 1, D.settings.sound); s.look = num(s.look, .1, 5, 1); s.textSize = num(s.textSize, .8, 1.5, 1); return d;
}
export function createState(bus) {
  let data = DEFAULTS();
  const subs = new Set(); let timer = 0;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  const write = () => { timer = 0; data.savedAt = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage may be unavailable */ } bus?.emit('state:saved', data); };
  const api = {
    get data() { return data; },
    get(path, dflt) { if (!path) return data; let o = data; for (const k of path.split('.')) { if (o == null) return dflt; o = o[k]; } return o === undefined ? dflt : o; },
    set(path, value) {
      const keys = path.split('.'); let o = data; for (let i = 0; i < keys.length - 1; i++) { if (o[keys[i]] == null || typeof o[keys[i]] !== 'object') o[keys[i]] = {}; o = o[keys[i]]; }
      o[keys[keys.length - 1]] = value; if (!timer) timer = setTimeout(write, 600);
      for (const s of [...subs]) if (path.startsWith(s.path) || s.path.startsWith(path)) { try { s.fn(api.get(s.path), path); } catch (e) { console.error(e); } }
      return value;
    },
    update(path, fn) { return api.set(path, fn(api.get(path))); },
    on(path, fn) { const s = { path, fn }; subs.add(s); return () => subs.delete(s); },
    load(obj) { data = clean(obj); },
    init() { const hot = window.claude?.hot?.data?.save; const s = hot || read(); if (plain(s) && s.v === 1) api.load(s); try { window.claude?.hot?.snapshot?.(() => ({ save: data })); } catch { /* not in the viewer */ } },
    hasSave() { return !!data.role; },
    reset() { const keep = data.settings; data = DEFAULTS(); data.settings = keep; write(); },
    flush: write,
  };
  return api;
}
