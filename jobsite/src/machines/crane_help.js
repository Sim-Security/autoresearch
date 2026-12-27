// What both cranes need to judge a load fairly: when a touch is a strike, when somebody is under the load, and when the rope is pulling on something other than the load.
const G = 9.81, CLEAR = 3; // seconds a load has to be free of everything before the next touch counts as a new strike
const WHAT = [[/column|beam|steel|metal|galv|rail/i, 'the steel'], [/scaffold|shore|form|wood|ply|lumber|timber/i, 'the formwork'], [/concrete|slab|block|wall/i, 'the concrete'], [/dirt|gravel|earth|asphalt|ground|mud/i, 'the ground']];

// ex, ez: sideways speed this step that our own forces do not explain, ey: upward. Called once per step for the load on the hook.
export function strike(l, side, ey, sup, low, sim) {
  const now = sim.elapsed, busy = sup > .1 || side > .1, lv = Math.hypot(l.vx, l.vz); if (sup > .1 && !(l.down > 0)) l.set = now; l.down = sup > .1 ? 1 : 0;
  const landing = ey > side || sup > .3 || now - (l.set ?? -9) < .5 || (low < .4 && lv < .7 && side < .5), was = l.lastTouch ?? -99; if (busy) l.lastTouch = now;
  if (side <= .16 || l.air <= 1 || landing) return false;                       // setting a load down on timbers always shoves it a little
  if (l.struck && (now - was < CLEAR || !l.moved)) return false;               // same contact, or the load swinging back with nobody on the sticks
  l.struck = true; l.moved = false; return true;
}
// One pass of the load over people is one mistake, however many of them stand there. Returns the person to warn about, or null.
export function under(l, S, list, warned, state, now) { if (!list.length) return null; const fresh = now - (state.last ?? -99) > CLEAR, who = list.find((n) => !warned.has(n)); state.last = now; for (const n of list) warned.add(n); return fresh && who && S.horn >= 8 ? who : null; }

// The load cell shows more than the load weighs: something is holding it. Returns {what, word} once it has lasted, else null.
export function caught(l, S, dt, ph, dirOut, dirSide, hookBody, kgHook) {
  const t = S.tension / G - kgHook, own = l ? l.kg : 0, held = l ? t > own * 1.18 + 180 && l.support < .1 : t > 700; S.caughtT = held ? Math.min(2, (S.caughtT || 0) + dt) : Math.max(0, (S.caughtT || 0) - dt * 2); if (S.caughtT <= 0) S.caught = null; if (S.caughtT < .7 || S.caught) return S.caught; if (l?.fixed) return (S.caught = { what: 'its bolts', way: '', fixed: true });
  const b = l ? l.body : hookBody; let info = null, nx = 0, nz = 0; for (let i = 0; i < b.numColliders(); i++) { const c = b.collider(i); ph.world.contactPairsWith(c, (o) => { ph.world.contactPair(c, o, (m, flip) => { if (!m.numContacts()) return; const n = m.normal(), s = flip ? 1 : -1; nx += n.x * s; nz += n.z * s; info ||= ph.meta.get(o.handle) || {}; }); }); }
  const name = info ? `${info.tag || ''} ${info.surface || ''}` : '', what = WHAT.find(([re]) => re.test(name))?.[1] || (info ? 'the building' : 'something'), side = nx * dirSide.x + nz * dirSide.z, out = nx * dirOut.x + nz * dirOut.z; return (S.caught = { what, way: Math.hypot(nx, nz) < .35 ? '' : Math.abs(side) > Math.abs(out) ? (side > 0 ? 'right' : 'left') : out > 0 ? 'out' : 'in' });
}
