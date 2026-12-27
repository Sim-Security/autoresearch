// What each finished repair looks like, for inspect_repairs.js. Everything is measured from the item's own `at`, along the world axes.
//   cut   [[x0, x1, y0, y1, z0, z1, material?], ...]   in cm: pieces that lie wholly inside such a box disappear
//   add   [[material, x0, x1, y0, y1, z0, z1, colour], ...]   in cm: plain boxes that appear. A colour with = in front is one read off the model
//   more  (k, d) => ...   anything a box cannot do: kit calls in metres, with the origin at the item
//   npc   { id: { ...changes, at: [x, y, z] in cm from the item } }      gone  names of loose props to take away      inst  names of placed copies to take away
//   solid boxes in cm that stop you, where a gap in a guard has been closed
const GUARD = '=ff3203', TOE = '=e28d01';
const mesh = (k, mat, x0, x1, y0, y1, z0, z1, o = { cast: false }) => (Math.abs(x1 - x0) < .001 ? k.quad(mat, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], o) : k.quad(mat, [x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1], o));
const ladder = (k, x, y0, y1, z, ry = 0, color = '#d8b13a') => k.at(x, y0, z, ry, () => { const h = y1 - y0; for (const u of [-.2, .2]) k.box('paint', u, 0, 0, .05, h, .03, { color }); for (let y = .25; y < h; y += .3) k.box('aluminium', 0, y, 0, .4, .03, .03); });
const cone = (k, x, y, z) => { k.box('rubber', x, y, z, .34, .03, .34, { color: '#1c1c1c' }); k.cyl('plastic', x, y + .03, z, .12, .5, { r2: .03, seg: 12, color: '#ff5a1f' }); };
const cap = (k, x, y, z) => { k.cyl('plastic', x, y, z, .028, .05, { seg: 10, color: '#ff5a1f' }); k.box('plastic', x, y + .05, z, .075, .018, .075, { color: '#ff5a1f' }); };
const tape = (k, a, b, y = .9, color = '#d3202a') => k.bar('plastic', [a[0], y, a[1]], [b[0], y, b[1]], .004, .07, { color, cast: false });
const label = (k, text, x, y, z, w, h, ry, border = '#1a8a4c', head) => k.sign({ head, headBg: border, text, border }, x, y, z, w, h, { ry });

export const FIXES = {
  // ---- structure and facade
  'str-hoistway-l5': { cut: [[-21, 106, -61, -55, 45, 68], [59, 62, -5, -2, -8, -3]], add: [['lumber', -65, 65, -7, 2, -6, -2]], more: (k) => mesh(k, 'snowFence', -.65, .65, -.5, .48, -.065, -.065) },
  'str-honeycomb-l5': { cut: [[-31, 25, -38, 20, -5, 1.6]], add: [['concrete', -31, 25, -37, 19, -2.4, -1.2, '#c9c5bb']] },
  'str-cover-l4': { cut: [[0, 3.5, -101, 41, -43, 41]], add: [['concrete', 1, 2.8, -42, 42, -44, 42, '#c4c0b6']] },
  'str-stair-guard-l4': { more: (k) => k.bar('lumber', [.06, -.93, -2.1], [.06, 1.15, 1.5], .038, .089) },
  'str-starter-caps-l6': { more: (k) => { for (const z of [-.09, .09]) { k.box('lumber', .92, .1, z, 4.1, .038, .13); for (const s of [-.055, .055]) k.box('lumber', .92, .02, z + s, 4.1, .1, .02); } } },
  'fac-toeboard-l5': { cut: [[-73, 20, -21, -10, -79, 89]], add: [['metal', 15, 18, -19, -4, -109, 131, TOE]] },
  'fac-midrail-l6': { add: [['metal', -6, -3, -7, -4, -114, 125, GUARD], ['metal', -6, -3, -59, -44, -114, 125, TOE]], more: (k) => mesh(k, 'chainlink', -.04, -.04, -.5, .48, -1.14, 1.25, { cast: false, color: [255, 114, 50] }), solid: [[-8, 0, -60, 60, -120, 126]] },
  'fac-scaffold-tag': { cut: [[-21, 11, -22, 22, 1, 6.5]], add: [['metal', -21, 11, -22, 22, 4, 6, '#15181a']], more: (k) => k.sign({ head: 'SCAFFOLD SAFE', headBg: '#1a8a4c', text: 'Checked 6 Oct 2026, 11:20. Ties, planks and guards in place. Next check 13 Oct.', border: '#1a8a4c' }, -.05, 0, .028, .3, .42, { ry: Math.PI }) },
  'fac-firestop-l3': { cut: [[-4, 6, -20, -4, -151, -89]], add: [['insulation', -4, 6, -16, -4, -146, 146, '#b9a562'], ['paint', -6, 7, -3.9, -2.2, -146, 146, '#b3261d']], more: (k) => label(k, 'Tested joint. Embergard, 6 Oct', .05, .06, 0, .16, .1, -Math.PI / 2, '#b3261d') },
  'fac-anchor-l4': { add: [['paint', -8, -1, 3.2, 3.8, -8, -6, '#ff7a1a'], ['paint', 1, 8, 5.2, 5.8, -8, -6, '#ff7a1a'], ['metal', 2, 7, -3, 5, -10, -4, '=656d73']] },
  'fac-unit-l3': { cut: [[-63, 65, -88, 90, 2.5, 4], [-50, 10, -53, 41, 2.5, 4], [-53, 29, -83, 41, 2.5, 4]], more: (k) => label(k, 'New glass, 6 Oct', -.5, -.8, -.02, .2, .1, Math.PI) },
  'fac-sealant-l1': { cut: [[-1.5, 6.5, -34, 38, -1.5, 9.5]], add: [['metal', -3, 3, -27, 37, -1, 0, '=0b0d10']] },
  // ---- steel wing
  'steelwing-one-bolt': { cut: [[-17, 28, -12, 14, 9, 25]], add: [['steelGrey', 0, 2, -5, 0, -12, -7], ['steelGrey', 0, 2, -13, -8, -12, -7], ['steelGrey', 0, 2, 10, 14, -12, -7], ['steelGrey', -5, -2, -5, 0, -11, -7, '=252628'], ['steelGrey', -5, -2, 10, 14, -11, -7, '=252628']] },
  'steelwing-anchor-nut': { cut: [[11, 27, -13, -8.5, -16, 28]], add: [['steelGrey', -3, 9, -12, -9, -8, 8, '=4c4742'], ['steelGrey', -1, 7, -4, -3, -1, 7, '=36322d'], ['steelGrey', 0, 6, -3, 0, 0, 6, '=222325']] },
  'steelwing-joist-bundle': { more: (k) => { for (const z of [-1.6, 0, 1.6]) for (const y of [-.24, -.63]) k.bar('steelRed', [-3.1, y, z], [3.1, y, z], .045, .045); for (const x of [-1.5, .05, 1.55]) for (const s of [-1, 1]) k.bar('steelRed', [x, -.24, -1.6 * (s > 0 ? 1 : 0)], [x, -.63, 1.6 * (s > 0 ? 0 : 1)], .03, .03); } },
  'steelwing-cable': { cut: [[-147, 147, -56, 50, 0, 89], [21, 51, -58, -45, 23, 31]], more: (k) => { for (const y of [-.05, .49]) k.pipe('galv', [-1.5, y, -.01], [1.5, y, -.01], .008, { seg: 6, color: '#dfe4e8' }); for (const x of [-.8, 0, .8]) k.box('plastic', x, .4, -.01, .12, .09, .006, { color: '#ff7a1a', cast: false }); } },
  'steelwing-not-tied-off': { cut: [[-31, 0, -60, 27, 5, 21]], more: (k) => { k.tube('fabric', [[0, .25, .1], [.1, .1, -.02], [.16, -.03, -.07]], .012, { seg: 6, color: '#ff2a1a' }); k.box('galv', .16, -.06, -.07, .05, .07, .03); } },
  'steelwing-tension-marks': { more: (k) => { for (const y of [-.27, -.2, -.13, -.08, .08, .13, .2, .27]) for (const z of [-.08, .08]) k.box('paint', .035, y, z, .004, .012, .05, { color: '#ffd400', cast: false }); for (const x of [-.13, -.25]) for (const y of [-.12, .12]) k.box('paint', x, y, -.05, .05, .012, .004, { color: '#ffd400', cast: false }); } },
  'steelwing-weld': { cut: [[4.5, 6.5, -4, 2, -23, 23], [.5, 4.5, -5, 2, -23, -14.5], [.5, 4.5, -5, 2, 14.5, 23]], add: [['steelGrey', 3.2, 4.6, -3.5, 1.5, -15, 15, '=8f8882']] },
  'steelwing-exclusion': { cut: [[37, 159, -92, -86, -155, -12], [82, 178, -88, -85, -94, 4]], more: (k) => { for (const x of [-3, -1, 1]) { cone(k, x, -.86, .1); } tape(k, [-3, .1], [-1, .1], -.42); tape(k, [-1, .1], [1, .1], -.42); tape(k, [1, .1], [1.8, .45], -.42); k.sign({ head: 'DANGER', text: 'Steel moving overhead. Keep out.', border: '#c8102e' }, 0, -.42, .12, .9, .6, { back: true }); }, npc: { 'steelwing-walker': { hidden: true } } },
  'steelwing-loose-sheet': { more: (k) => { for (const x of [-4.6, -3, -1.5, 0, 1.5, 3, 3.6]) for (const z of [-.5, -.2, .2, .5]) k.cyl('dark', x, -.158, z, .02, .006, { seg: 8, color: '#2a211c' }); } },
  'steelwing-field-weld': { cut: [[-12, 5, -6.5, -5, -18, 18]], add: [['paint', -12, 4, -6.4, -5.8, -9, 9, '#c9ced2']] },
  // ---- excavation and gate A
  'exc-no-ladder': { more: (k) => ladder(k, -.4, -1.25, 2.4, -.42, 0) },
  'exc-outside-box': { npc: { 'exc-pipe-out': { hidden: true } } },
  'exc-water': { cut: [[-102, 102, -4, -2, -102, 102]] },
  'exc-silt-fence': { cut: [[-114, 331, -25, -16, -106, 145, 'dirt'], [-7, 30, -23, -13, -236, 266, 'dirt'], [-20, 3, -31, 69, 95, 101], [37, 224, -20, -17, -15, 71]], more: (k) => { mesh(k, 'tarp', -.02, -.02, -.24, .5, -2.35, 2.65, { cast: false, color: '#17191b' }); mesh(k, 'tarp', .02, .02, -.24, .5, 2.65, -2.35, { cast: false, color: '#17191b' }); for (const z of [-1.6, .3, .99, 1.9]) k.box('lumber', -.07, -.3, z, .045, .98, .045); } },
  'exc-gas-locate': { more: (k) => { for (const [x, z] of [[-1.15, -.9], [1.15, -.9], [1.15, .85], [-1.15, .85]]) cone(k, x, .4, z); tape(k, [-1.15, -.9], [1.15, -.9], .82); tape(k, [1.15, -.9], [1.15, .85], .82); tape(k, [1.15, .85], [-1.15, .85], .82); tape(k, [-1.15, .85], [-1.15, -.9], .82); for (const x of [-.7, 0, .7]) k.box('paint', x, -.4, 0, .16, .012, .19, { color: '#1a8a4c' }); } },
  'exc-edge-open': { cut: [[19, 28, -20, 31, -118, 118], [43, 305, -53, -45, -119, 55, 'lumber'], [51, 95, -63, -44, -57, 55]], more: (k) => { for (const z of [-1, 1.1]) k.box('lumber', .23, -.5, z, .09, 1.08, .09); for (const y of [-.02, .46]) k.box('lumber', .2, y, .05, .038, .09, 2.35); k.box('lumber', .2, -.55, .05, .038, .15, 2.35); }, solid: [[16, 28, -55, 58, -115, 125]] },
  'exc-rebar-caps': { more: (k) => { for (const [x, z] of [[.255, .255], [-.255, .255], [-.255, -.255], [.255, -.255], [.36, 0], [0, .36], [-.36, 0], [0, -.36]]) cap(k, x, .43, z); } },
  'exc-lagging': { cut: [[-35, 22, -129, -34, -54, 46]], add: [['lumber', 13, 20, -42, -17, -117, 118], ['lumber', 13, 20, -17, 8, -118, 117], ['lumber', 13, 20, 8, 33, -117, 118], ['lumber', 13, 20, 33, 59, -118, 117]], solid: [[12, 22, -92, 83, -118, 118]] },
  'exc-discharge': { cut: [[40, 63, -47, -24, -301, 16], [-16, 88, -42, -17, -20, 74, 'exc-water']] },
  'exc-mud-road': { cut: [[-184, 172, -9, 0, -350, 350, 'dirt']] },
  'exc-swing': { npc: { 'exc-helper': { hidden: true } }, more: (k) => { for (const [x, z] of [[.45, -1.3], [.5, 0], [.4, 1.4]]) cone(k, x, -.9, z); tape(k, [.45, -1.3], [.5, 0], -.4); tape(k, [.5, 0], [.4, 1.4], -.4); } },
  'ew-pump-cord': { cut: [[-13, 13, -9.5, -4, -3, 3]], more: (k) => { for (const x of [-1.2, 0, 1.2]) { k.box('lumber', x, -.13, -.12, .05, .75, .05); } k.tube('rubber', [[-1.4, .3, -.1], [-1.2, .6, -.1], [-.6, .54, -.1], [0, .6, -.1], [.6, .54, -.1], [1.2, .6, -.1], [2, .36, -.02]], .014, { seg: 6, color: '#ff7a1a' }); } },
  'ew-fuel-can': { cut: [[-43, 67, -26, -23, -31, 60]], add: [['plastic', -32, 32, -26, -24, -27, 27, '#1f2326'], ['plastic', -32, -29, -24, -14, -27, 27, '#1f2326'], ['plastic', 29, 32, -24, -14, -27, 27, '#1f2326'], ['plastic', -29, 29, -24, -14, 24, 27, '#1f2326'], ['plastic', -29, 29, -24, -14, -27, -24, '#1f2326']] },
  // ---- laydown yard and truck road
  'yard-load-zone': { cut: [[-40, 124, -61, 37, -146, 114]], npc: { 'yard-lz-1': { hidden: true }, 'yard-lz-2': { hidden: true } }, more: (k) => { for (const [x, z] of [[-1.3, 1.2], [1.1, 1.2], [1.1, -1.2]]) cone(k, x, -.58, z); tape(k, [-1.3, 1.2], [1.1, 1.2], -.1); tape(k, [1.1, 1.2], [1.1, -1.2], -.1); } },
  'yard-hydrant': { cut: [[-105, 26, -62, 46, -108, 7], [27, 173, -62, -13, -214, 14], [30, 152, -59, -46, -162, -39]] },
  'yard-wet-board': { cut: [[-130, 130, -76, 23, -75, 77]], more: (k) => { k.sign({ head: 'REJECTED', headBg: '#c8102e', text: 'Wet board taken to the bin, 38 sheets. New board lands dry, under a tied sheet.', border: '#c8102e' }, 0, -.1, .02, .8, .5, { back: true }); k.box('lumber', 0, -.75, 0, .06, .5, .04); } },
  'yard-drums': { cut: [[-81, 82, -62, 32, -61, 63], [-1, 25, -14, 8, 8, 10]], more: (k) => { k.box('plastic', 0, -.6, 0, 1.75, .12, 1.4, { color: '#e2b400' }); for (const [x, z] of [[-.42, -.32], [.3, -.32], [-.42, .34], [.3, .34]]) { k.cyl('metal', x, -.48, z, .28, .84, { seg: 18, color: '#2f4f7a' }); k.sign({ head: 'WASTE OIL', headBg: '#c8102e', text: 'Checked 6 Oct', border: '#c8102e' }, x, -.05, z + .285, .24, .18); } } },
  'yard-sling': { cut: [[-6, 12, -14, 16, -2, 6, 'fabric'], [-2, 5, -1, 16, -2, 1, 'paint'], [-6, 5, -2, 38, -2, 1, 'fabric']], more: (k) => { k.box('fabric', 0, -.13, .005, .09, .5, .006, { color: '#1f7a3f', cast: false }); k.box('plastic', 0, .34, -.02, .16, .06, .07, { color: '#1f1f1f' }); k.sign({ text: '2 t\nTAG OK', border: '#1a8a4c' }, 0, .1, .014, .08, .1); } },
  'yard-block-stack': { cut: [[-64, 90, 7.5, 90, -61, 80]] },
  'yard-propane': { cut: [[-26, 6, -71, -12, 44, 76], [19, 51, -71, -12, 64, 96]], npc: { 'yard-smoker-1': { hidden: true }, 'yard-smoker-2': { hidden: true } } },
  'yard-mixed-bin': { cut: [[-113, 73, -25, 28, -121, 50]] },
  'yard-crossing': { gone: ['cone', 'traffic-cone'], inst: ['traffic-cone', 'cone'], more: (k) => { k.prism('concrete', [[-1.38, -.3], [.98, -.3], [.98, .3], [-1.38, .3]], -.42, -.12, {}); k.box('concrete', -.2, -.12, 0, 2.34, .52, .3); k.box('paint', -.2, .1, .152, .6, .14, .004, { color: '#ff7a1a' }); }, solid: [[-140, 100, -42, 60, -30, 30]] },
  'yard-chocks': { more: (k) => { for (const [x, s] of [[-1.18, 1], [-.02, -1]]) k.at(x, -.46, -.2, 0, () => { k.prism('rubber', [[-.14 * s, -.13], [.14 * s, -.13], [.14 * s, .13], [-.14 * s, .13]], 0, .1, { color: '#ffb400' }); k.box('rubber', -.02 * s, .1, 0, .17, .08, .26, { color: '#ffb400' }); }); } },
  'yard-wrong-duct': { more: (k) => k.sign({ head: 'DO NOT UNLOAD', headBg: '#c8102e', text: 'Wrong duct for Level 4. Goes back to the shop.', border: '#c8102e' }, .0, -.01, .075, 1, .3) },
  'yard-washout': { cut: [[-205, 210, -20.5, 3, -117, 97, 'concrete']] },
  'yard-rebar-mud': { cut: [[-294, 325, -18.4, -12, -116, 131, 'rebar']], more: (k) => { for (const x of [-2.2, 0, 2.2]) k.box('lumber', x, -.19, 1.75, .14, .14, 1.3); for (let i = 0; i < 16; i++) k.pipe('rebar', [-2.8, -.02, 1.2 + i * .07], [2.9, -.02, 1.2 + i * .07], .013, { seg: 6 }); } },
  // ---- site offices
  'trailers-exit': { cut: [[-38, 83, -76, 33, -91, 71, 'cardboard'], [20, 32, -64, 23, -79, 60, 'signs'], [-31, -18, -64, -53, 9, 33], [40, 62, -45, 32, -89, 69, 'plastic'], [-18, 10, -46, -44, -10, 30], [-18, 6, -46, -44, -7, 27, 'signs'], [-16, 34, -76, -33, -79, 99], [-56, 0, -76, -16, 42, 115]] },
  'trailers-extinguisher': { cut: [[4, 5.4, -6, 24, -14, 8]], more: (k) => { k.sign({ head: 'CHECKED', headBg: '#1a8a4c', text: '6 Oct 2026\nFull', border: '#1a8a4c' }, .045, .02, -.085, .1, .14, { ry: -Math.PI / 2 }); k.sign({ text: '\u2193 10', border: '#1a8a4c' }, .045, .2, .05, .05, .05, { ry: -Math.PI / 2 }); } },
  'trailers-powerbars': { cut: [[-34, 87, -13, -1.5, -31, 66]], add: [['plastic', -18, 14, -12, -8, 4, 11, '#e7e3d2']], more: (k) => k.tube('plastic', [[-.18, -.1, .075], [-.5, -.115, .2], [-1, -.115, .1], [-1.2, -.05, -.4]], .006, { seg: 5, color: '#e7e3d2' }) },
  'trailers-old-rev': { cut: [[-45, 53, -9, 0.4, -30, 37]], more: (k) => k.sign({ head: 'REVISION 4', headBg: '#1f5fd6', text: 'Marks moved over from revision 3. Current sheet.', border: '#1f5fd6' }, .1, .012, .02, .5, .24, { rx: -Math.PI / 2 }) },
  'trailers-sds': { more: (k) => k.box('paper', -.115, -.06, .125, .22, .012, .2, { color: '#fdfdf8' }) },
  'trailers-heater': { cut: [[-28, 12, -26, 16, 2, 26], [4, 41, -1.5, 13, -5, 32], [8, 38, -26, 6, -4, 30], [-12, 22, -26, -23, 13, 49]] },
  'trailers-alarm': { more: (k) => k.sign({ head: 'TESTED', headBg: '#1a8a4c', text: '6 Oct 2026, 14:30. A. Voss', border: '#1a8a4c' }, 0, -.42, .235, .2, .13, { ry: Math.PI }) },
  // ---- rigging loft and lifts
  'mobilecrane-cut-sling': { cut: [[-5, 4, -31, 51, -12, 14, 'paint'], [-8, 2, -43, -29, -4, 10]] },
  'mobilecrane-loose-strap': { cut: [[-8, 57, -160, 84, -38, 56], [-28, -22, -96, -90, 25, 29]], more: (k) => { k.bar('paint', [.05, -.42, .02], [.05, .32, .02], .05, .004, { color: '#ffcf1a' }); k.bar('paint', [.05, .32, .02], [.05, .32, 2.45], .05, .004, { color: '#ffcf1a' }); } },
  'mobilecrane-oil': { cut: [[-46, 56, -5.8, -3.5, -41, 41]], more: (k) => { k.cyl('dirt', 0, -.055, 0, .42, .006, { seg: 14, color: '#c9b18a' }); k.box('plastic', .1, -.05, .05, .7, .05, .5, { color: '#1f2326' }); } },
  'mobilecrane-no-label': { more: (k) => { k.sign({ head: 'DIESEL', headBg: '#ffcf1a', headColor: '#15181a', text: 'Flammable', border: '#c8102e' }, -.205, -.04, 0, .17, .14, { ry: -Math.PI / 2 }); k.sign({ head: 'DIESEL', headBg: '#ffcf1a', text: 'Flammable', border: '#c8102e' }, -.055, -.04, 0, .17, .14, { ry: Math.PI / 2 }); } },
  'lifts-trailer-legs': { cut: [[2, 26, -36, -26, -15, 24], [-5, 15, -36, -26, -32, -12]], add: [['steelGrey', -38, 26, -27, -23.5, -32, 32, '#6d7276']], more: (k) => { k.box('paint', -.9, -.27, -.05, .3, .9, .3, { color: '#e2b400' }); k.box('paint', -.9, -.27, -.05, .6, .05, .6, { color: '#e2b400' }); k.box('rubber', .62, -.27, -.9, .2, .18, .3, { color: '#ffb400' }); } },
  'lifts-propane': { cut: [[-90, 50, -25, 7, -60, 70]] },
  'lifts-rack-pin': { more: (k) => { k.box('metal', -.01, -.09, -.076, .03, .05, .05, { color: '#ffd400' }); k.box('metal', .03, -.09, -.045, .06, .012, .012, { color: '#ffd400' }); } },
  'lifts-bin-chain': { cut: [[-7, -2, -40, -5, -4, 2]], more: (k) => { k.bar('metal', [-.04, .12, 0], [.4, .32, -.4], .02, .02, { color: '#b9c0c5' }); k.box('metal', .39, .24, -.42, .05, .1, .05, { color: '#ffb400' }); } },
  // ---- hoist
  'hoist-overweight': { cut: [[-119, 189, -3, 30, -107, 20], [34, 116, -1, 21, 15, 19]], more: (k) => k.sign({ head: 'CAR 1 OF 2', headBg: '#1a8a4c', text: '39 sheets, 1,600 kg', border: '#1a8a4c' }, .3, -.12, .185, .6, .22) },
  'hoist-long-pipe': { cut: [[-60, 30, -60, 22, 30, 640, 'plastic'], [-44, 4, -3, 22, 34, 45]] },
  'hoist-cylinders': { more: (k) => { for (const y of [.02, -.28]) k.tube('metal', [[-.26, y, 0], [-.18, y - .02, .24], [.05, y - .03, .36], [.3, y - .02, .34], [.38, y, .02]], .008, { seg: 5, color: '#ffd400' }); for (const [x, z, y] of [[-.125, .06, .7], [.16, .06, .41]]) k.cyl('metal', x, y, z, .055, .14, { seg: 12, color: '#d7dbde' }); } },
  'hoist-enclosure': { cut: [[-158, -14, -57, 55, 72, 93]], add: [['metal', -3, 0, 49, 54, -70, 70, '=e28d01'], ['metal', -3, 0, -56, -51, -70, 70, '=e28d01'], ['metal', -3, -1, -54, -26, -70, 70, '=de2003']], more: (k) => mesh(k, 'chainlink', -.015, -.015, -.28, .5, -.7, .7), solid: [[-6, 2, -56, 100, -70, 70]] },
  'hoist-canopy': { add: [['ply', 13, 120, 13, 16, -69, 68, '#dcc59a'], ['ply', -96, 11, 13, 16, -69, 68, '#e4cfa6']] },
  'hoist-line-road': { cut: [[-67, 65, -61, 93, -44, 47, 'paint'], [-66, -55, -66, -39, -36, 47], [55, 66, -66, -39, -36, 47], [-66, 66, -66, 30, -44, 47, 'metal'], [-66, 66, -66, 30, -44, 47, 'plastic']], more: (k) => { k.box('paint', 0, -.605, -.25, 6, .006, .1, { color: '#1a8a4c', cast: false }); k.box('paint', 0, -.605, .55, 6, .006, .1, { color: '#1a8a4c', cast: false }); } },
  // ---- concrete by gate A, and the street
  'concrete-cold-cylinders': { cut: [[-37, 28, -7, 17, -28, 48]] },
  'concrete-hose-fitting': { cut: [[-9, 21, -6, 25, -14, 14]], more: (k) => k.cyl('paint', .15, .08, 0, .075, .1, { rz: Math.PI / 2, seg: 14, color: '#17191b' }) },
  'concrete-bin-liner': { cut: [[-8, 280, -31, -8, -129, 101], [-5, -1, 2, 71, -8, 42]], more: (k) => k.box('plastic', -.055, .02, .7, .02, .68, 1.8, { color: '#1f6fd0', cast: false }) },
  'concrete-cracked-mat': { cut: [[-121, 19, -18, 2, 2, 33, 'paint'], [-65, -43, -16, 2, 11, 33]], add: [['lumber', -115, 16, -14, -2, 7, 29, '#a77a45']] },
  'concrete-air-bottle': { more: (k) => { k.cyl('metal', .1, -.19, .62, .22, .5, { rx: Math.PI / 2, seg: 16, open: true, color: '#ffcf1a' }); for (let i = 0; i < 4; i++) k.box('metal', .1, -.21 + i * .11, 1.1, .42, .02, .02, { color: '#ffcf1a' }); for (let i = 0; i < 4; i++) k.box('metal', -.07 + i * .11, -.22, 1.1, .02, .42, .02, { color: '#ffcf1a' }); } },
  'traffic-mud': { cut: [[-461, 514, -11, -2, -312, 361, 'signs']] },
  'traffic-plate': { more: (k) => { for (const s of [-1, 1]) { k.prism('asphalt', [[-1.15, s > 0 ? .87 : -1.12], [1.15, s > 0 ? .87 : -1.12], [1.15, s > 0 ? 1.12 : -.87], [-1.15, s > 0 ? 1.12 : -.87]], -.1, -.065, {}); k.prism('asphalt', [[s > 0 ? .94 : -1.3, -.87], [s > 0 ? 1.3 : -.94, -.87], [s > 0 ? 1.3 : -.94, .87], [s > 0 ? .94 : -1.3, .87]], -.1, -.06, {}); } for (const [x, z] of [[-1.05, -.95], [1.05, .95]]) cone(k, x, -.07, z); } },
  'traffic-pallets': { cut: [[-133, 135, -52, 90, -100, 110, 'concrete'], [-133, 135, -52, 90, -100, 110, 'lumber']] },
};
