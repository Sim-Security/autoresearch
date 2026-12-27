// Remembers whether the last visit ended properly. A phone that runs out of memory simply closes the page, so the only witness is a note left in
// localStorage every few seconds: still marked "open" on the next start means it crashed. The game then starts with a lighter picture.
const KEY = 'jobsite-run', LITE = 'jobsite-lite';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* no storage here */ } };
export function createGuard() {
  const was = read(), crashed = !!was?.open && Date.now() - was.t < 20 * 60000; if (crashed) { try { localStorage.setItem(LITE, '1'); } catch { /* no storage here */ } }
  const last = crashed ? { place: was.place, minutes: Math.round((was.t - was.from) / 6000) / 10, tier: was.tier, at: was.t } : was?.last || null; let open = true, t = 0; const from = Date.now();
  const api = {
    crashed, last,
    note(sim) { write({ open, t: Date.now(), from, tier: sim.engine?.qualityName, place: sim.zones?.active?.name || (sim.title?.active ? 'title' : 'site'), last }); },
    update(dt, sim) { if ((t += dt) < 4) return; t = 0; if (open) api.note(sim); },
    close(sim) { open = false; api.note(sim); }, reopen(sim) { open = true; api.note(sim); },
    // the graphics chip gave up while the page lives: come back lighter
    lighter() { try { localStorage.setItem(LITE, '1'); } catch { /* no storage here */ } },
  };
  return api;
}
