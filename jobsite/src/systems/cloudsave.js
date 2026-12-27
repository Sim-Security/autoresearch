// Cloud mirror of the save, plus the save-code codec the Settings app uses.
//   sim.cloud = { status, lastSync, error, push(), backup(), readBackup(), on(fn) }
//   status: 'off' (no account storage in this view) | 'connecting' | 'on' | 'readonly' | 'paused' | 'lost'
// The save lives in one private document per viewer. Two rules keep progress safe:
//   1. Nothing is written until the store has confirmed what is already there.
//   2. Every push has a revision. A device remembers the last revision it saw, so it can tell "I am ahead" from "another device moved on".
//      When both moved on, the saves are merged: found items, jobs, learning, stickers and practice scores are united and never dropped.
const LOCAL = 'jobsite-save-v1', META = 'jobsite-cloud-v1', BACKUP = 'jobsite-save-backup';
const EVERY = 20000, LIMIT = 230 * 1024;
const plain = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const clone = (o) => JSON.parse(JSON.stringify(o));
const readJSON = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

// ---------- save codes ----------
const crc = (bytes) => { let c = ~0; for (const b of bytes) { c ^= b; for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ((~c) >>> 0).toString(16).padStart(8, '0'); };
const to64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const from64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
const zip = (b) => pipe(b, new CompressionStream('deflate-raw')), unzip = (b) => pipe(b, new DecompressionStream('deflate-raw'));

export async function packSave(save) {
  const raw = new TextEncoder().encode(JSON.stringify(save)); let bytes = raw, mode = 'J';
  if (typeof CompressionStream === 'function') { try { bytes = await zip(raw); mode = 'Z'; } catch { bytes = raw; } }
  return `RIVERBEND-${mode}${crc(raw)}-${to64(bytes)}`;
}
export async function unpackSave(code) {
  const m = /RIVERBEND-([JZ])([0-9a-f]{8})-([A-Za-z0-9_-]+)/.exec(String(code).replace(/\s+/g, ''));
  if (!m) throw new Error('That is not a save code. A save code starts with RIVERBEND.');
  if (m[1] === 'Z' && typeof DecompressionStream !== 'function') throw new Error('This browser is too old to open that code. Try a newer one.');
  let raw; try { raw = from64(m[3]); if (m[1] === 'Z') raw = await unzip(raw); } catch { throw new Error('Part of the code is missing. Copy all of it and paste it again.'); }
  if (crc(raw) !== m[2]) throw new Error('Part of the code is missing or changed. Copy all of it and paste it again.');
  const save = JSON.parse(new TextDecoder().decode(raw)); if (!isSave(save)) throw new Error('That code is from a different version of the simulator.'); return save;
}
export const isSave = (s) => plain(s) && s.v === 1 && plain(s.kpi) && plain(s.settings);

// ---------- comparing and merging ----------
const isDone = (m) => !!m && (!!m.done || m.status === 'done');
export const jobsDone = (s) => Object.values(s?.missions || {}).filter(isDone).length;
// How much would hurt to lose. Used only to pick the base of a merge.
export const weigh = (s) => (!s ? 0 : (s.xp?.total || 0) + 40 * jobsDone(s) + 8 * Object.keys(s.found || {}).length + 4 * Object.keys(s.learned || {}).length + 15 * Object.keys(s.badges || {}).length + (s.role ? 5 : 0));
const fill = (base, extra) => { for (const k in extra) { if (base[k] === undefined || base[k] === null) base[k] = clone(extra[k]); else if (plain(base[k]) && plain(extra[k])) fill(base[k], extra[k]); } return base; };
// The same, but the larger number wins: counters and best scores only ever go up.
const most = (a, b) => { const o = plain(a) ? { ...a } : {}; for (const k in b || {}) o[k] = plain(b[k]) || plain(o[k]) ? most(o[k], b[k]) : Number.isFinite(b[k]) && Number.isFinite(o[k]) ? Math.max(o[k], b[k]) : o[k] ?? b[k]; return o; };
// Everything in `other` that `base` does not have, added to a copy of `base`. Base wins where they disagree, except that best results stay best.
export function mergeSaves(base, other) {
  const out = clone(base); if (!other) return out; const o = clone(other);
  for (const id in o.found || {}) if ((o.found[id]?.score ?? 0) > (out.found?.[id]?.score ?? -1)) (out.found ||= {})[id] = o.found[id];
  for (const id in o.missions || {}) {
    const a = out.missions?.[id], b = o.missions[id]; const m = (out.missions ||= {}); if (!a) { m[id] = b; continue; }
    const keep = a.status !== 'active' && isDone(b) && !isDone(a) ? { ...b } : { ...a }; for (const k of ['best', 'stars', 'bestScore']) if (Number.isFinite(a[k]) || Number.isFinite(b[k])) keep[k] = Math.max(a[k] ?? 0, b[k] ?? 0); if (isDone(b) && b.done) keep.done = a.done || b.done; m[id] = keep;
  }
  out.xp = { ...(out.xp || {}), total: Math.max(out.xp?.total || 0, o.xp?.total || 0), byRole: { ...(out.xp?.byRole || {}) } }; for (const r in o.xp?.byRole || {}) out.xp.byRole[r] = Math.max(out.xp.byRole[r] || 0, o.xp.byRole[r] || 0);
  if (o.score) out.score = { ...most({ tasks: out.score?.tasks, stats: out.score?.stats }, { tasks: o.score.tasks, stats: o.score.stats }), log: out.score?.log || o.score.log || [], days: (out.score?.days?.length || 0) >= (o.score.days?.length || 0) ? out.score?.days || [] : o.score.days, today: out.score?.today ?? null };
  for (const k of ['learned', 'badges', 'apps', 'flags']) if (o[k]) out[k] = fill(out[k] || {}, o[k]);
  if (!out.role) out.role = o.role ?? null; if (!out.name) out.name = o.name || ''; out.onboarded = !!(out.onboarded || o.onboarded); out.ppe = !!(out.ppe || o.ppe); return out;
}
// What to do with this device's save, the cloud document and what this device last saw of the cloud.
export function decide(local, cloud, meta) {
  if (!cloud) return 'push'; if (!local) return 'take';
  if (meta?.rev && meta.rev === cloud.rev) return local.savedAt === meta.savedAt ? 'same' : 'push'; // this device is a direct descendant: a reset counts too
  if (!weigh(local) || (meta?.rev && local.savedAt <= meta.savedAt)) return 'take';
  return 'merge';
}
export function reconcile(local, cloud, meta) {
  const act = decide(local, cloud, meta); if (act === 'push' || act === 'same') return { act, save: local };
  const theirs = clone(cloud.data); theirs.settings = local?.settings ? clone(local.settings) : { ...theirs.settings, quality: 'auto' }; // looks and controls belong to the device
  if (act === 'take') return { act, save: theirs };
  const a = weigh(local), b = weigh(theirs), mine = Math.abs(a - b) <= .1 * Math.max(a, b) ? (local.savedAt || 0) >= (cloud.savedAt || 0) : a > b;
  return { act, save: mine ? mergeSaves(local, theirs) : { ...mergeSaves(theirs, local), settings: theirs.settings } };
}

// ---------- the store ----------
// Path parity matters: a document path has an even number of segments, so the private document is data/users/<id>/save.
export const docPath = (uid) => `data/users/${uid}/save`;
async function connect() {
  const claude = typeof window === 'undefined' ? null : window.claude; if (typeof claude?.use !== 'function') return null;
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return null;
  const uid = await user.id?.(); return uid ? { uid, ref: db.doc(docPath(uid)) } : null;
}
const openBody = async (snap) => { const d = snap.exists ? snap.data() : null; if (!d) return null; let data = null; try { data = d.pack ? await unpackSave(d.pack) : d.data; } catch { data = null; } return isSave(data) ? { rev: d.rev, savedAt: d.savedAt || 0, device: d.device, data } : null; };
// Wait for an answer the store has confirmed. An unconfirmed "nothing here" must never be read as an empty account.
function firstConfirmed(ref, onLater, onDead) {
  return new Promise((resolve, reject) => { let done = false; ref.onSnapshot((snap) => { if (snap.metadata?.fromCache || snap.metadata?.hasPendingWrites) return; if (!done) { done = true; resolve(snap); } else onLater(snap); }, (e) => { if (!done) { done = true; reject(e); } else onDead(e); }); });
}

// Read once at import time, before any module can touch the save and refresh its date.
// With site data blocked, merely naming localStorage throws, typeof included. Only the guarded readers above may touch it
const atStart = (() => { const s = readJSON(LOCAL); return isSave(s) ? s : null; })();
const link = typeof window !== 'undefined' && typeof window.claude?.use === 'function' ? connect().catch(() => null) : null;

export default {
  id: 'cloudsave',
  async init(sim) {
    const subs = new Set(), { state, bus } = sim; let conn = null, meta = readJSON(META) || {}, device = meta.device, playing = false, busy = false, dirty = false, ready = false, last = 0, hold = 0, sent = '';
    if (!device) { device = 'd' + Date.now().toString(36) + Math.floor(performance.now() * 1000 % 46656).toString(36); meta.device = device; }
    const tell = () => { for (const f of [...subs]) { try { f(api); } catch (e) { sim.fault('cloudsave', e); } } };
    const setStatus = (s, error = null) => { if (api.status === s && api.error === error) return; api.status = s; api.error = error; tell(); };
    const remember = (rev, savedAt) => { meta = { device, uid: conn?.uid, rev, savedAt }; writeJSON(META, meta); };
    const print = (save) => JSON.stringify({ ...save, savedAt: 0, pos: null, time: null }); // the clock and your footsteps alone are not worth a write
    const api = sim.cloud = {
      status: link ? 'connecting' : 'off', lastSync: 0, error: null,
      on(fn) { subs.add(fn); return () => subs.delete(fn); },
      // Keep a copy of the save that is about to be replaced, so the player can go back.
      backup(why) { const s = clone(state.data); return weigh(s) > 5 ? writeJSON(BACKUP, { at: Date.now(), why, save: s }) : false; },
      readBackup() { const b = readJSON(BACKUP); return b && isSave(b.save) ? b : null; }, dropBackup() { try { localStorage.removeItem(BACKUP); } catch { /* nothing stored */ } },
      async push(force) {
        if (!ready || busy || (!dirty && !force)) return false; if (Date.now() < hold) return false; const save = clone(state.data), p = print(save); if (p === sent && force !== 'leaving') { dirty = false; return true; }
        busy = true; dirty = false; const rev = Date.now().toString(36) + '-' + device, body = { v: 1, rev, savedAt: save.savedAt || Date.now(), device };
        try {
          if (p.length > LIMIT) body.pack = await packSave(save); else body.data = save;
          api.pending = rev; await conn.ref.set(body); sent = p; last = api.lastSync = Date.now(); remember(rev, body.savedAt); setStatus('on'); tell(); return true;
        } catch (e) {
          dirty = true; const code = e?.code || 'unavailable'; last = Date.now();
          if (code === 'invalid_argument' || code === 'transform_error') { ready = false; setStatus('readonly', code); } else if (['revoked', 'not_granted', 'capability_disabled', 'capability_removed', 'quota_exceeded'].includes(code)) { ready = false; setStatus('lost', code); } else { hold = Date.now() + (code === 'resource_exhausted' ? 90000 : 25000); setStatus('on', code); }
          return false;
        } finally { busy = false; }
      },
    };
    if (!link) return;

    const replace = (save) => { state.load(save); state.flush(); for (const k of Object.keys(state.data)) state.set(k, state.data[k]); if (sim.title?.active) sim.title.open(); if (!sim.params?.get?.('time') && state.get('time.day')) { sim.time.day = state.get('time.day'); sim.time.minutes = state.get('time.minutes', 420); } bus.emit('state:loaded', { from: 'cloud' }); };
    const union = (save) => { const m = mergeSaves(state.data, save); for (const k of ['found', 'missions', 'learned', 'badges', 'xp', 'apps', 'flags', 'score']) if (m[k] && JSON.stringify(m[k]) !== JSON.stringify(state.data[k])) state.set(k, m[k]); };
    const quiet = () => new Promise((r) => { const t = setInterval(() => { if (!sim.ui.blocking && sim.ready && sim.input?.mode !== 'machine') { clearInterval(t); r(); } }, 700); });
    async function offer(cloud, fresh) {
      await quiet(); const s = cloud.data; setStatus('paused');
      const yes = await sim.ui.confirm('Your earlier career is here', `It took a while to arrive. Finished jobs: ${jobsDone(s)}. Finds: ${Object.keys(s.found || {}).length}. Experience: ${s.xp?.total || 0}. What you did just now is added to it.`, 'Load it', 'Not now');
      if (!yes) return; api.backup('cloud'); state.load(fresh); state.flush(); remember(cloud.rev, 0); location.reload();
    }
    const later = async (snap) => {
      const c = await openBody(snap); if (!c || c.rev === meta.rev || c.rev === api.pending || c.device === device) return; // our own write coming back
      if (api.status === 'paused') return; union(c.data); remember(c.rev, 0); // another device is ahead: keep its progress, then carry on from there
    };
    const dead = (e) => { ready = false; setStatus('lost', e?.code || 'unavailable'); };

    const arrive = (async () => {
      conn = await link; if (!conn) return setStatus('off');
      let snap; try { snap = await firstConfirmed(conn.ref, later, dead); } catch (e) { return setStatus('lost', e?.code); }
      const cloud = await openBody(snap), known = meta.uid && meta.uid !== conn.uid ? {} : meta, fresh = !!sim.params?.get?.('fresh');
      const now = playing || !atStart ? clone(state.data) : atStart, local = weigh(now) || now.savedAt ? now : null;
      if (!cloud && snap.exists && (snap.data()?.data || snap.data()?.pack)) return setStatus('paused'); // something is there that this version cannot read: leave it alone
      if (fresh) return setStatus('paused'); // a throwaway run (?fresh=1) never touches the account copy
      const r = reconcile(local, cloud, known); ready = true; setStatus('on'); if (cloud) api.lastSync = cloud.savedAt;
      if (r.act === 'same') sent = print(cloud.data);
      else if (r.act === 'push') dirty = !!state.data.role || !!cloud;
      else if (!playing) { if (local && r.act === 'merge') api.backup('cloud'); replace(r.save); remember(cloud.rev, r.act === 'take' ? state.data.savedAt : 0); dirty = r.act === 'merge'; if (!dirty) sent = print(state.data); }
      else if (weigh(cloud.data) > 100 + 2 * weigh(local)) { ready = false; offer(cloud, r.save); }
      else { union(cloud.data); remember(cloud.rev, 0); dirty = true; }
    })().catch((e) => { sim.fault('cloudsave', e); setStatus('lost'); });

    bus.on('state:saved', () => { dirty = true; }); bus.on('boot:play', () => { playing = true; });
    setInterval(() => { if (!document.hidden && dirty && Date.now() - last >= EVERY) api.push(); }, 2500);
    const leaving = () => { if (ready && state.data.role) { state.flush(); api.push('leaving'); } };
    document.addEventListener('visibilitychange', () => { if (document.hidden) leaving(); }); addEventListener('pagehide', leaving);
    // Give a quick answer the chance to land before the title screen, without ever holding the gate for a slow one.
    await Promise.race([arrive, new Promise((r) => setTimeout(r, 1500))]);
  },
};
