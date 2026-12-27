// Route for tools/memory.mjs: title, role screen, start of a job, then a free walk through every zone, then the 4D build
export default async ({ page, sim, report, wait }) => {
  const press = (re) => page.locator('button', { hasText: re }).first().click({ timeout: 30000 });
  await wait(3000); await report('title'); await press(/^Start work/); await wait(3000); await report('role screen'); await press(/^Back/); await wait(1500); await press(/^Free walk/); await wait(5000); await report('free walk');
  for (const [n, x, y, z] of [['yard', 50, 0, 58], ['lobby', 43, .1, 30], ['L1', 25, .1, 15], ['L2', 30, 4.6, 20], ['L3', 30, 9.1, 12], ['L4', 30, 13.6, 12], ['L5', 30, 18.1, 12], ['L6', 30, 22.6, 20], ['B1', 30, -4.4, 20], ['pit', -20, 0, 30], ['steel', 76, .1, 14], ['trailer', 80, 1, 55], ['spawn', 71, 0, 67]]) { await sim((a) => window.__sim.goto(...a), [x, y, z, 30, 0]); await wait(4000); await report(n); }
  // the most a phone ever has to hold: the 4D build opened on top of a site that was walked completely
  await sim(() => window.__sim.ui.apps.open('fourd', { date: '2026-10-06' })); await wait(6000); await report('4D open'); await sim(() => window.__sim.ui.apps.close()); await wait(3000); await report('4D closed');
  const e = await sim(() => window.__sim.errors); if (e.length) console.log('ERRORS', e.slice(0, 5));
};
