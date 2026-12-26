// Tiny event bus. sim.bus.on('inspect:found', fn) -> returns an unsubscribe function.
export function createBus() {
  const map = new Map();
  return {
    on(type, fn) { if (!map.has(type)) map.set(type, new Set()); map.get(type).add(fn); return () => map.get(type)?.delete(fn); },
    once(type, fn) { const off = this.on(type, (p) => { off(); fn(p); }); return off; },
    emit(type, payload) {
      for (const key of [type, '*']) {
        const set = map.get(key); if (!set) continue;
        for (const fn of [...set]) { try { key === '*' ? fn(type, payload) : fn(payload); } catch (e) { console.error('[bus]', type, e); window.__sim?.errors?.push('bus ' + type + ': ' + (e.stack || e)); } }
      }
    },
  };
}
