// The in-world HUD: paper instruments on top of the live view. Nothing here decides anything; it shows state and presses input buttons.
//   sim.ui.hud.objective({ text, at:[x,y,z]|()=>Vector3, title?, r?, look? } | null)   the current job: highlighter strip, distance, arrow, marker in the world. Also readable as sim.objective
//        look:true = something to look at, not to walk to: the arrow says which way to turn your head, the marker sits on the thing itself, no distance
//   sim.ui.hud.tip(text, { who, steps:[done, total], action:{label, onClick}, sub, ms }) coaching card, returns {el, close()}      sim.ui.hud.tip(null) clears it
//   sim.ui.hud.highlight('use|inspect|tablet|jump|crouch|torch|place|kpi|look|move'|null, {at})   points at a control. The ring round Use shows only while there is something to use.
//        'look' with at:[x,y,z]|Vector3|()=>Vector3 (else the objective's place, else the tower crane) moves the thumb the way the player has to drag; the coaching card goes to the bottom so that it covers no sky
//   sim.ui.hud.visible(bool)   sim.ui.hud.torch(bool?)   sim.ui.hud.lock(['tablet', ...]|null) hides controls that are not taught yet
//   sim.ui.hud.show('kpi') opens the five-measure sheet. A personal waypoint set in the map ('map:waypoint') shows in blue.
// The big yellow button: when the job asks for the tablet or an answer (objective.action), that is what it does, and whatever stands in front of you gets the
// smaller white button above it. Otherwise it is what stands in front of you. While you carry something there is always a button to put it down.
// Arrow, compass flag and marker lead to the next door, stair or corner when a wall or a floor is in the way (ui/guide.js); the distance in the strip is the whole walk.
import * as THREE from '../../vendor/three.js';
import { LEVELS, GRID, SITE, inRect } from '../config.js';
import { createGuide } from './guide.js';

export const KPIS = [
  { id: 'safety', name: 'Safety', ab: 'Sa', say: 'Hazards found and fixed before they hurt somebody' },
  { id: 'quality', name: 'Quality', ab: 'Qu', say: 'Work that is right the first time and proven with a record' },
  { id: 'schedule', name: 'Schedule', ab: 'Sc', say: 'Crews with a clear area, information and material to work with' },
  { id: 'cost', name: 'Cost', ab: 'Co', say: 'Money spent once, on the right thing, with the paper to show it' },
  { id: 'team', name: 'Team', ab: 'Te', say: 'Trades, owner and designers who pick up when you call' },
];
const RAD = 180 / Math.PI; let PX = 2.4;          // compass scale, pixels per degree; tighter on a narrow strip
const AREAS = [ // outdoor names, first match wins
  [[66.5, 66, 80, 76], 'Pedestrian gate'], [[SITE.trailers[0], SITE.trailers[1], SITE.trailers[2], SITE.trailers[3]], 'Site offices'], [SITE.pit, 'Excavation'], [SITE.pitRamp, 'Excavation ramp'], [SITE.steelWing, 'Steel wing'], [SITE.laydown, 'Laydown yard'],
  [SITE.apron, 'Truck road'], [SITE.roadIn, 'Gate A road'], [SITE.roadOut, 'Gate B road'], [[SITE.towerCrane.x - 6, SITE.towerCrane.z - 6, SITE.towerCrane.x + 6, SITE.towerCrane.z + 6], 'Tower crane base'], [[13, 36.6, 21, 40.5], 'Hoist'], [SITE.street, 'Riverside Drive'], [SITE.existingHospital, 'Existing hospital'],
];
const CRANE = { at: [SITE.towerCrane.x, 34, SITE.towerCrane.z] };
const near = (list, v) => { let b = 0; for (let i = 1; i < list.length; i++) if (Math.abs(list[i] - v) < Math.abs(list[b] - v)) b = i; return b; };
// Where am I, the way people on site say it: level and nearest grid intersection, or the name of the yard
export function whereAmI(p) {
  if (inRect([-1, -1, 55, 37], p.x, p.z)) for (const k in LEVELS) if (p.y > LEVELS[k].y - .6 && p.y < LEVELS[k].y + 3.9) return { id: k, name: LEVELS[k].name, sub: GRID.zNames[near(GRID.z, p.z)] + '-' + GRID.xNames[near(GRID.x, p.x)] };
  const a = AREAS.find(([r]) => inRect(r, p.x, p.z)); return { id: 'site', name: a ? a[1] : p.y > 27 ? 'Up top' : 'Site', sub: '' };
}
const levelOf = (x, y, z) => (inRect([-1, -1, 55, 37], x, z) || y > 3 || y < -2 ? Object.values(LEVELS).reduce((a, l) => (Math.abs(l.y - y) < Math.abs(a.y - y) ? l : a)).name : 'ground level');
const clock = (m) => { m = ((Math.floor(m) % 1440) + 1440) % 1440; return String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

function compassStrip() { // an architect's scale, unrolled: 5 degree ticks, letters every 45
  const NAMES = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }; let s = '';
  for (let d = -180; d < 540; d += 5) { const x = (d + 180) * PX, a = ((d % 360) + 360) % 360, big = a % 45 === 0, mid = a % 15 === 0; s += `<path d="M${x} 37V${big ? 26 : mid ? 30 : 33}" stroke-width="${big ? 2 : 1}"/>`; if (NAMES[a]) s += `<text x="${x}" y="22" class="${a % 90 ? 'm' : a ? 'c' : 'c n'}">${NAMES[a]}</text>`; }
  return `<svg width="${720 * PX}" height="37" viewBox="0 0 ${720 * PX} 37" aria-hidden="true">${s}</svg>`;
}

const CSS = `
.hud{position:absolute;inset:0;pointer-events:none;color:var(--ink);--m:8px;--l:calc(var(--m) + var(--sl));--r:calc(var(--m) + var(--sr));--t:calc(var(--m) + var(--st));--b:calc(14px + var(--sb));transition:opacity .15s}
.hud button{pointer-events:auto;touch-action:none}.ui-open .hud{opacity:0}.ui-open .hud *{pointer-events:none!important}
/* instruments have a fixed face; the strip, the card and the notices follow the text size setting */.hud-top,.hud-keys,.hud-pin{-webkit-text-size-adjust:100%;text-size-adjust:100%}
.hud .p{background:var(--paper);border:2px solid var(--ink);border-radius:5px}
.hud-top{position:absolute;left:var(--l);right:var(--r);top:var(--t);display:flex;gap:6px;height:48px}
.hud-where{padding:2px 10px 0 9px;text-align:left;flex:none;min-width:104px;max-width:150px;overflow:hidden}.hud-where b{display:block;font:700 21px/1.2 var(--head);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hud-where span{display:flex;gap:9px;font:600 14px/1.15 var(--body);font-variant-numeric:tabular-nums;white-space:nowrap;margin-top:-1px}.hud-where span i{font-style:normal}.hud-where span i:empty{display:none}
.hud-comp{flex:1;position:relative;overflow:hidden;height:40px;align-self:start}.hud-comp svg{position:absolute;left:0;top:-1px;will-change:transform;stroke:var(--ink);fill:var(--ink)}.hud-comp text{stroke:none;text-anchor:middle;font:600 13px var(--body);fill:var(--ink-2)}.hud-comp .c{font:700 18px var(--head);fill:var(--ink)}.hud-comp .n{fill:var(--red)}
.hud-comp::after{content:'';position:absolute;left:50%;top:0;margin-left:-6px;border:6px solid transparent;border-top:7px solid var(--red);border-bottom:0}
.hud-comp i{position:absolute;left:50%;bottom:-1px;width:14px;height:14px;margin-left:-7px;background:var(--hl);border:2px solid var(--ink);clip-path:none;transform:translateX(0);will-change:transform}.hud-comp i.w{background:var(--blue);border-radius:50%}
.hud-kpi{flex:none;display:flex;padding:0 3px;height:48px}.hud-kpi div{width:21px;display:grid;grid-template-rows:1fr 15px;justify-items:center;padding-top:5px}.hud-kpi u{display:block;width:9px;position:relative;border:1.5px solid var(--ink);text-decoration:none;background:var(--paper)}.hud-kpi u::after{content:'';position:absolute;left:0;right:0;bottom:0;height:calc(var(--v,.5)*100%);background:var(--ink);transition:height .5s}.hud-kpi .lo u::after{background:var(--red)}.hud-kpi small{font:700 13px/14px var(--head)}
.hud-kpi .fu{animation:kpi-up 1.6s ease-out}.hud-kpi .fd{animation:kpi-dn 1.6s ease-out}@keyframes kpi-up{0%,55%{background:var(--green);color:#fff}}@keyframes kpi-dn{0%,55%{background:var(--red);color:#fff}}
.hud-delta{position:absolute;right:var(--r);top:calc(var(--t) + var(--dy,54px));display:grid;gap:4px;justify-items:end;max-width:min(270px,70vw);z-index:2}.hud-delta div{background:var(--paper);border:2px solid var(--ink);border-radius:5px;padding:3px 9px 4px;font:600 14.5px/1.25 var(--body);animation:toast-in .2s ease-out;transition:opacity .3s}.hud-delta b{font:700 19px/1 var(--head);margin-right:6px}.hud-delta .up b{color:var(--green)}.hud-delta .dn b{color:var(--red)}.hud-delta .out{opacity:0}
.hud-goal{position:absolute;left:var(--l);right:var(--r);top:calc(var(--t) + 54px);background:var(--hl)!important;display:flex;align-items:stretch;min-height:44px;text-align:left;overflow:hidden}.hud-goal .ar{width:42px;display:grid;place-items:center;flex:none;background:var(--ink);color:var(--hl)}.hud-goal .ar .ico{transition:none;will-change:transform}.hud-goal .ar svg{fill:currentColor}.hud-goal .tx{flex:1;margin:6px 10px 7px;align-self:center;font:700 16px/1.2 var(--body);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.hud-goal .di{align-self:center;padding:0 11px 0 4px;text-align:right;font:700 21px/1 var(--head);font-variant-numeric:tabular-nums;white-space:nowrap}.hud-goal .di small{display:block;font:600 13px/1.2 var(--body)}
.hud-goal.way{background:var(--paper)!important}.hud-goal.way .ar{background:var(--blue);color:#fff}
.hud-tip{position:absolute;left:var(--l);right:var(--r);top:calc(var(--t) + var(--ty,54px));background:var(--paper);border:2px solid var(--ink);border-radius:5px;pointer-events:auto;animation:toast-in .22s ease-out;z-index:3}.hud-tip .hd{display:flex;align-items:center;gap:8px;padding:0 6px 0 13px;min-height:42px;margin-bottom:-7px}.hud-tip .hd b{font:700 19px/1 var(--head)}.hud-tip .st{display:flex;gap:4px;flex:1;padding:1px 7px 0 5px}.hud-tip .st i{width:17px;height:9px;border:1.5px solid var(--ink)}.hud-tip .st i.on{background:var(--ink)}.hud-tip .st i.now{background:var(--hl)}
.hud-tip p{margin:0;padding:4px 13px 0;font:600 18px/1.32 var(--body);text-wrap:pretty}.hud-tip .sub{font:500 15px/1.35 var(--body);color:var(--ink-2);padding-top:3px}.hud-tip>:last-child{padding-bottom:11px}.hud-tip .ft{display:flex;gap:8px;padding:8px 10px 10px!important;justify-content:flex-end}.hud-tip .ft button{min-height:44px;padding:8px 16px;border-radius:5px;font-weight:700}.hud-tip .skip{min-height:42px;padding:0 9px;font:600 15.5px/1 var(--body);color:var(--ink-2);text-decoration:underline;text-underline-offset:3px}.hud-tip .ft .go{background:var(--ink);color:#fff;margin-left:auto}
.hud-tip.did{background:var(--green);color:#fff;border-color:var(--ink)}.hud-tip.did .sub{color:#fff}
.hud-dot{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#fff;box-shadow:0 0 0 1.5px #15181acc}.hud-dot.on{width:12px;height:12px;margin:-6px;background:var(--hl);box-shadow:0 0 0 2px var(--ink)}
.hud-pin{position:absolute;left:0;top:0;will-change:transform;opacity:0;transition:opacity .2s}.hud-pin.on{opacity:1}.hud-pin>div{transform:translate(-50%,-100%);display:grid;justify-items:center}.hud-pin b{background:var(--hl);border:2px solid var(--ink);border-radius:4px;padding:1px 8px 2px;font:700 18px/1.15 var(--head);font-variant-numeric:tabular-nums;white-space:nowrap}.hud-pin svg{width:18px;height:13px;margin-top:-2px;display:block}.hud-pin.way b{background:var(--blue);color:#fff}.hud-pin.way path{fill:var(--blue)}
.hud-keys{position:absolute;right:calc(var(--r) + 4px);bottom:var(--b);display:grid;gap:9px;justify-items:end}
.hud-row{display:flex;gap:9px;justify-content:flex-end}
.hud-k{width:64px;height:64px;background:var(--paper);border:2px solid var(--ink);border-radius:7px;display:grid;justify-items:center;align-content:center;gap:1px;font:700 13.5px/1.1 var(--body);position:relative}.hud-k.held,.hud-k.lit{background:var(--hl)}
.hud-s{width:48px;height:48px;border-radius:7px;background:#15181ab3;color:#fff;border:1.5px solid #ffffffd9;display:grid;place-items:center;position:relative}.hud-s.held{background:var(--paper);color:var(--ink)}.hud-s.lit{background:var(--hl);color:var(--ink);border-color:var(--ink)}
.hud-use{min-width:137px;max-width:min(270px,66vw);min-height:68px;border-radius:7px;border:2px dashed #ffffffb3;background:#15181a66;color:#fff;display:flex;align-items:center;justify-content:center;gap:10px;padding:8px 16px 8px 14px;text-align:left;font:700 21px/1.05 var(--head);position:relative;overflow:hidden;transition:background .12s}.hud-use>*{position:relative}
.hud-more{position:absolute;right:0;bottom:calc(100% + 9px);display:grid;gap:7px;justify-items:end}.hud-alt{min-height:48px;max-width:min(270px,66vw);border-radius:7px;border:2px solid var(--ink);background:var(--paper);color:var(--ink);display:flex;align-items:center;gap:8px;padding:6px 14px 6px 10px;text-align:left;font:700 18px/1.08 var(--head)}.hud-alt.held{background:var(--ink);color:#fff}
.hud-use.on{background:var(--hl);color:var(--ink);border:2.5px solid var(--ink);justify-content:flex-start}.hud-use.on.held{background:var(--ink);color:var(--hl)}.hud-use .ho{position:absolute!important;inset:0;background:#15181a40;transform:scaleX(var(--h,0));transform-origin:left}
.hud-ring{position:absolute;inset:-9px;border:4px solid var(--red);border-radius:12px;animation:hud-ring 1s ease-in-out infinite alternate;pointer-events:none}@keyframes hud-ring{from{transform:scale(.97);opacity:1}to{transform:scale(1.05);opacity:.55}}.hud-use:not(.on)~.hud-ring{display:none}
.hud.seek .hud-goal .ar{animation:hud-seek .55s ease-in-out infinite alternate}@keyframes hud-seek{to{background:var(--red);color:#fff}}
.hud-hint{position:absolute;bottom:calc(26vh + var(--sb));width:150px;text-align:center;color:#fff;font:700 17px/1.2 var(--body);text-shadow:0 0 4px #000,0 1px 3px #000}.hud-hint svg{display:block;margin:0 auto 6px;width:110px;height:110px;filter:drop-shadow(0 0 2px #000)}.hud-hint.move{left:calc(14px + var(--sl))}.hud-hint.look{right:calc(20px + var(--sr));bottom:calc(250px + var(--sb))}
.hud-hint .g{animation:drag-up 1.5s ease-in-out infinite}.hud-hint.look .g{animation-name:drag-side}.hud-hint.look.aim .g{animation-name:drag-aim}@keyframes drag-up{0%,15%{transform:translateY(0)}70%,100%{transform:translateY(-26px)}}@keyframes drag-side{0%{transform:translateX(24px)}50%{transform:translateX(-24px)}100%{transform:translateX(24px)}}@keyframes drag-aim{0%,15%{transform:translate(0,0)}70%,100%{transform:translate(var(--ax,0),var(--ay,0))}}
.hud-hint .to{display:none}.hud-hint.aim .to{display:block}.hud-hint.aim .lr{display:none}
.hud.looking .hud-tip{top:auto;bottom:var(--b)}
.lefty .hud-keys{right:auto;left:calc(var(--l) + 4px);justify-items:start}.lefty .hud-row{flex-direction:row-reverse}.lefty .hud-more{right:auto;left:0;justify-items:start}.lefty .hud-hint.move{left:auto;right:calc(14px + var(--sr))}.lefty .hud-hint.look{right:auto;left:calc(20px + var(--sl))}
.no-keys .hud-keys{opacity:.94}
@media (orientation:landscape){
 .hud-top{justify-content:space-between}.hud-comp{flex:none;width:min(300px,32vw);position:absolute;left:50%;transform:translateX(-50%)}
 .hud-goal{right:auto;width:min(390px,46vw)}.hud-tip{right:auto;width:min(360px,44vw)}.hud-hint{bottom:calc(20px + var(--sb))}.hud-hint.look{right:calc(24px + var(--sr));bottom:calc(40px + var(--sb))}.lefty .hud-hint.look{left:calc(24px + var(--sl))}.lefty .hud.looking .hud-tip{left:auto;right:var(--r)}
}
@media (orientation:landscape) and (max-height:430px){.hud-k{width:60px;height:60px}.hud-use{min-height:62px;min-width:129px}.hud-keys,.hud-row{gap:7px}.hud-tip p{font-size:17px;line-height:1.28}.hud-hint svg{width:90px;height:90px}}
@media (min-width:1000px) and (min-height:600px){.hud{--m:16px}.hud-goal,.hud-tip{width:430px}.hud-comp{width:420px}}
.hud kbd{display:none}.has-mouse .hud kbd{display:block;position:absolute;right:-6px;top:-8px;background:var(--ink);color:#fff;font:700 13px/18px var(--body);min-width:18px;padding:0 4px;border-radius:3px;text-align:center}.has-mouse .hud-use kbd{right:4px;top:4px}
.kp{display:grid;gap:0;border-top:2px solid var(--ink);margin-top:4px}.kp>div{display:grid;grid-template-columns:86px 1fr 40px;gap:4px 10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line)}.kp b{font:700 21px/1 var(--head)}.kp strong{font:700 25px/1 var(--head);text-align:right;font-variant-numeric:tabular-nums}.kp p{grid-column:1/-1;margin:0;font-size:15px;line-height:1.3;color:var(--ink-2)}
`;

export default {
  id: 'hud',
  init(sim) {
    const ui = sim.ui, { h, icon, press } = ui, api = ui.hud, st = this.st = { cur: null, lit: null, tip: null, goal: null, way: null, torch: false, hist: [], shown: true, t: 0, locked: new Set() };
    document.head.append(h('style', { id: 'css-hud', text: CSS }));
    const key = (cls, id, ic, label, fn, kb, o) => press(h('button', { class: cls, type: 'button', 'aria-label': label, data: { k: id } }, icon(ic, cls === 'hud-k' ? 28 : 26), cls === 'hud-k' && h('span', null, label), kb && h('kbd', null, kb)), () => { fn(); }, o);
    const go = (name) => () => { sim.audio.play('ui-tap'); sim.input.press(name); };
    // ---- pieces
    const name = h('b', null, 'Site'), grid = h('i'), time = h('i', null, '07:00');
    const where = press(h('button', { class: 'p hud-where', type: 'button', 'aria-label': 'Where you are. Opens the site map', data: { k: 'place' } }, name, h('span', null, grid, time)), () => { if (ui.apps.get('map')) ui.apps.open('map'); });
    const strip = h('div'), mGoal = h('i'), mWay = h('i', { class: 'w' }), comp = h('div', { class: 'p hud-comp', role: 'img', 'aria-label': 'Compass' }, strip, mGoal, mWay); let svg = null;
    const bars = KPIS.map((k) => h('div', { data: { k: k.id } }, h('u'), h('small', null, k.ab)));
    const kpi = press(h('button', { class: 'p hud-kpi', type: 'button', 'aria-label': 'How the job is going', data: { k: 'kpi' } }, bars), () => api.show('kpi'));
    const deltas = h('div', { class: 'hud-delta', 'aria-live': 'polite' });
    const arrow = icon('arrow', 24), gText = h('span', { class: 'tx' }), gDist = h('span', { class: 'di' }), goalEl = press(h('button', { class: 'p hud-goal hidden', type: 'button' }, h('span', { class: 'ar' }, arrow), gText, gDist), () => { sim.audio.play('ui-tap'); sim.bus.emit('hud:objective', st.goal); if (st.goal?.onTap) st.goal.onTap(sim); else if (ui.apps.get('map')) ui.apps.open('map'); });
    const mkPin = (c) => { const d = h('b'), el = h('div', { class: 'hud-pin ' + c }, h('div', null, d, h('div', { html: '<svg viewBox="0 0 18 13"><path d="M1.5 0h15L9 11.5z" fill="#ffe100" stroke="#15181a" stroke-width="2" stroke-linejoin="round"/></svg>' }))); return { el, d, last: '', w: 0, dx: 0 }; }, pin = mkPin('goal'), pinW = mkPin('way');
    const dot = h('div', { class: 'hud-dot' });
    const face = (cls, id, size) => { const ic = h('span', { style: { display: 'grid' } }), tx = h('span'), hold = h('span', { class: 'ho' }), el = h('button', { class: cls, type: 'button', data: { k: id } }, id === 'use' && hold, ic, tx, id === 'use' && h('kbd', null, 'E')); return { el, tx, hold, wear(name, text) { if (ic._i !== name) { ic._i = name; ic.replaceChildren(icon(name, size)); } if (tx.textContent !== text) tx.textContent = text; } }; };
    // What a button does is fixed when the finger goes down: somebody walking past cannot change it under the thumb
    const main = face('hud-use', 'use', 30), more = face('hud-alt hidden', 'near', 24), down = face('hud-alt hidden', 'drop', 24), use = main.el, hold = main.hold; let holdT = 0, hot = null;
    const run = (what) => { if (!what) return refuse(); sim.audio.play('ui-tap'); if (what.item) sim.interact.use(what.item.id[0] === '_' ? undefined : what.item.id); else what.run(); };
    const refuse = () => { sim.audio.play('ui-bad'); ui.toast(st.goal && point(st.goal) ? 'Nothing in reach. Turn to the yellow marker and step closer.' : 'Nothing in reach. Step closer to a person, a sign or a machine.', { icon: 'hand', ms: 2600 }); };
    for (const [b, key] of [[main, 'big'], [more, 'small']]) { b.el.addEventListener('pointerdown', () => { hot = st[key]; if (key === 'big' && hot?.item?.hold) holdT = .0001; }); press(b.el, (e) => { const w = e.type === 'pointerup' ? hot : st[key]; hot = null; if (key === 'big' && w?.item?.hold) return; run(w); }); }
    press(down.el, () => { sim.audio.play('ui-tap'); sim.player.drop(); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) use.addEventListener(t, () => { holdT = 0; hold.style.setProperty('--h', 0); });
    const B = {
      inspect: key('hud-k', 'inspect', 'camera', 'Inspect', go('inspect'), 'F'), tablet: key('hud-k', 'tablet', 'tablet', 'Tablet', () => { sim.audio.play('ui-tap'); if (ui.apps.get('home')) sim.input.press('tablet'); else menu(); }, 'Tab'),
      jump: key('hud-s', 'jump', 'jump', 'Jump', () => sim.input.press('jump'), null, { down: true }), crouch: key('hud-s', 'crouch', 'crouch', 'Crouch', () => sim.input.press('crouch'), 'C'), torch: key('hud-s', 'torch', 'torch', 'Torch', () => api.torch(), 'T'),
    };
    const keys = h('div', { class: 'hud-keys' }, h('div', { class: 'hud-row' }, B.torch, B.crouch, B.jump), h('div', { class: 'hud-row' }, B.inspect, B.tablet), use, h('div', { class: 'hud-more' }, down.el, more.el));
    const top = h('div', { class: 'hud-top' }, where, comp, kpi), root = h('div', { class: 'hud' }, pin.el, pinW.el, dot, top, goalEl, deltas, keys); ui.layers.hud.append(root);
    const named = { use, place: where, kpi, ...B };
    // Until the tablet home screen is installed, the button lists the apps that are
    async function menu() { const list = ui.apps.list().filter((a) => a.id !== 'home'); if (!list.length) { ui.toast('The tablet is still being set up.', { kind: 'warn' }); return; } const id = await ui.choice({ title: 'Tablet', options: list.map((a) => ({ label: a.name, sub: a.blurb, value: a.id, icon: a.icon })) }); if (id) ui.apps.open(id); }

    // ---- public
    Object.assign(api, {
      root,
      objective(o) { sim.objective = o || null; st.goal = undefined; refresh(); },
      highlight(what, o = {}) {
        st.lit?.remove(); st.lit = null; st.litAt = o.at || null; const look = what === 'look'; st.on = what || null; root.classList.toggle('looking', look); if (!what) return;
        if (look || what === 'move') {
          const word = matchMedia('(pointer:fine)').matches ? (look ? 'Drag, or arrow keys' : 'W A S D') : `${!look === !sim.state.get('settings.leftHanded') ? 'Left' : 'Right'} thumb: ${look ? 'look' : 'walk'}`; // left-handed swaps the sides, so it swaps the thumbs
          st.lit = h('div', { class: 'hud-hint ' + what, html: `<svg viewBox="0 0 110 110"><circle cx="55" cy="62" r="36" fill="#15181a55" stroke="#fff" stroke-width="3"/><g stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round">${look ? '<path class="lr" d="M4 62h12M10 55l-7 7 7 7M106 62H94M100 55l7 7-7 7"/><g class="to"><path d="M55 14v-13M47 8l8-8 8 8"/></g>' : '<path d="M55 8v14M47 15l8-8 8 8"/>'}</g><g class="g"><circle cx="55" cy="62" r="17" fill="#ffe100" stroke="#15181a" stroke-width="2.5"/></g></svg>` }, h('span', null, word)); root.append(st.lit); return;
        }
        const el = named[what] || root.querySelector(`[data-k="${what}"]`); if (el) { st.lit = h('span', { class: 'hud-ring' }); (el === use ? wrapRing(el) : el).append(st.lit); } showUse();
      },
      tip(text, o = {}) {
        clearTimeout(st.tipT); st.tip?.remove(); st.tip = null; if (!text) return null;
        const el = h('div', { class: 'hud-tip' + (o.done ? ' did' : ''), role: 'status' }, (o.who || o.steps || o.skip) && h('div', { class: 'hd' }, o.who && h('b', null, o.who), o.steps && h('div', { class: 'st', 'aria-label': `Step ${o.steps[0] + 1} of ${o.steps[1]}` }, Array.from({ length: o.steps[1] }, (_, i) => h('i', { class: i < o.steps[0] ? 'on' : i === o.steps[0] ? 'now' : null }))), o.skip && press(h('button', { class: 'skip', type: 'button' }, o.skip.label || 'Skip'), () => o.skip.onClick?.())), h('p', null, text), o.sub && h('p', { class: 'sub' }, o.sub), o.action && h('div', { class: 'ft' }, press(h('button', { class: 'go', type: 'button' }, o.action.label), () => o.action.onClick?.())));
        root.append(el); st.tip = el; place(); const close = () => { if (st.tip === el) { el.remove(); st.tip = null; place(); } }; if (o.ms) st.tipT = setTimeout(close, o.ms); return { el, close };
      },
      lock(list) { st.locked = new Set(list || []); for (const k in named) named[k].classList.toggle('hidden', st.locked.has(k)); },
      torch(on = !st.torch) { st.torch = !!on; B.torch.classList.toggle('lit', st.torch); sim.audio.play('switch'); if (st.torch) sim.engine.addFixture(lamp); else sim.engine.removeFixture(lamp); return st.torch; },
      show(what) {
        if (what !== 'kpi') return; const k = sim.state.get('kpi') || {}, app = ui.apps.get('career');
        ui.modal({ title: 'How the job is going', kicker: 'Your choices move all five', body: [h('div', { class: 'kp' }, KPIS.map((x) => { const v = Math.round(k[x.id] ?? 0); return h('div', null, h('b', null, x.name), ui.meter(v, 100, v < 45 ? 'bad' : v < 60 ? 'warn' : ''), h('strong', null, v), h('p', null, x.say)); })), st.hist.length > 0 && h('h3', { style: { font: '700 22px/1 var(--head)', margin: '18px 0 8px' } }, 'What moved them'), st.hist.length > 0 && ui.log(st.hist.slice(0, 12).map((e) => ({ when: e.at, who: `${e.name} ${e.d > 0 ? '+' : ''}${e.d}`, text: e.why || '', kind: e.d > 0 ? 'good' : 'bad' })))], actions: [...(app ? [{ label: 'Open career', onClick: () => { setTimeout(() => ui.apps.open('career')); } }] : []), { label: 'Close', kind: 'primary' }] });
      },
    });
    Object.defineProperty(api, 'current', { get: () => st.goal, configurable: true });
    const wrapRing = (el) => { let w = el.parentElement; if (!w.classList.contains('hud-uw')) { w = h('span', { class: 'hud-uw', style: { position: 'relative', display: 'block' } }); el.replaceWith(w); w.append(el); } return w; };
    // One column of notices: objective strip, coaching card, what moved, then toasts. In landscape the last two get the right side to themselves
    const put = {}, setY = (el, k, n) => { if (put[k] !== n) { put[k] = n; el.style.setProperty(k, n + 'px'); } };
    const place = () => { let y = goalEl.classList.contains('hidden') ? 54 : 60 + goalEl.offsetHeight; setY(root, '--ty', y); if (st.tip && st.on !== 'look') y += st.tip.offsetHeight + 6; if (innerWidth > innerHeight) y = 54; setY(root, '--dy', y); setY(document.body, '--hud-y', y + (deltas.firstChild ? deltas.offsetHeight + 6 : 0) + (innerWidth >= 1000 && innerHeight >= 600 ? 16 : 8)); };

    // ---- live values
    const us = () => sim.state.get('settings.region') === 'us', dist = (m) => (us() ? (m * 3.281 < 1000 ? Math.round(m * 3.281 / (m > 15 ? 5 : 1)) * (m > 15 ? 5 : 1) + ' ft' : (m / 1609).toFixed(1) + ' mi') : m < 10 ? Math.max(1, Math.round(m)) + ' m' : Math.round(m) + ' m');
    const v = new THREE.Vector3(), set = (el, t) => { if (el._t !== t) { el._t = t; el.textContent = t; } }, show = (el, on) => { if (el._on !== on) { el._on = on; el.classList.toggle('on', on); } };
    const point = (o) => { const a = o && (typeof o.at === 'function' ? o.at() : o.at || o.pos); if (!a) return null; if (Array.isArray(a)) v.set(a[0], a[1], a[2]); else v.copy(a); return Number.isFinite(v.x) ? v : null; };
    const lamp = { x: 0, y: 0, z: 0, color: '#fff3dc', intensity: 9, range: 15 }, lights = sim.scene.children, ray = { excludeBody: sim.player.body, groups: sim.physics.GROUPS?.solidRay }; let lampAt = 1.5, lampT = 0;
    sim.bus.on('map:waypoint', (w) => { st.way = w?.at ? w : null; refresh(); }); sim.bus.on('objective:change', () => refresh());
    // What the two buttons offer. The job's own action comes first, unless the person or thing in front of you is what the job is about.
    function showUse() {
      const c = st.cur, o = sim.objective, act = o?.action ? { label: o.action.label, icon: o.type === 'app' ? 'tablet' : 'chat', run: o.action.run } : null, item = c ? { item: c, label: c.label, icon: c.icon || 'hand' } : null;
      const big = st.big = act && !(c && sim.interact.wanted(c)) ? act : item || act, small = st.small = big === act ? item : act, carry = sim.interact.holding, on = !!big; sim.interact.primary = act && big === act ? () => run(act) : null;
      use.classList.toggle('on', on); dot.classList.toggle('on', !!c); main.wear(big?.icon || 'hand', on ? big.label + (big.item?.hold ? ' (hold)' : '') : ''); use.setAttribute('aria-label', on ? big.label : 'Nothing to use here');
      const spare = !st.locked.has('use'); more.el.classList.toggle('hidden', !small || !spare); if (small) more.wear(small.icon, small.label); down.el.classList.toggle('hidden', !carry || c?.id === '_drop' || !spare); if (carry) down.wear('down', carry === 'it' ? 'Put it down' : 'Put down the ' + carry);
      root.classList.toggle('seek', st.on === 'use' && !on && !!point(st.goal));
    }
    sim.bus.on('interact:current', (c) => { st.cur = c; showUse(); }); for (const e of ['player:grab', 'player:drop']) sim.bus.on(e, () => showUse());
    sim.bus.on('kpi:change', ({ key: k, delta, reason } = {}) => {
      const i = KPIS.findIndex((x) => x.id === k), d = Math.round(delta); if (i < 0 || !delta) return; paintKpi(); const el = bars[i]; el.classList.remove('fu', 'fd'); void el.offsetWidth; el.classList.add(delta > 0 ? 'fu' : 'fd');
      st.hist.unshift({ at: clock(sim.time.minutes), name: KPIS[i].name, d: d || (delta > 0 ? 1 : -1), why: reason }); st.hist.length = Math.min(st.hist.length, 40);
      const line = h('div', { class: delta > 0 ? 'up' : 'dn' }, h('b', null, `${KPIS[i].name} ${delta > 0 ? '+' : ''}${d || (delta > 0 ? 1 : -1)}`), reason || ''); deltas.append(line); while (deltas.children.length > 2) deltas.firstChild.remove(); place(); setTimeout(() => { line.classList.add('out'); setTimeout(() => { line.remove(); place(); }, 320); }, 3600);
    });
    const paintKpi = () => { const k = sim.state.get('kpi') || {}; KPIS.forEach((x, i) => { const q = Math.max(0, Math.min(100, k[x.id] ?? 0)); bars[i].firstChild.style.setProperty('--v', q / 100); bars[i].classList.toggle('lo', q < 45); bars[i].title = `${x.name} ${Math.round(q)}`; }); }; paintKpi(); sim.state.on('kpi', paintKpi);
    addEventListener('keydown', (e) => { if (e.code === 'KeyT' && !e.repeat && sim.input.mode === 'walk' && !ui.blocking && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) api.torch(); });
    const mode = (m) => root.classList.toggle('hidden', m !== 'walk'); sim.bus.on('input:mode', (e) => mode(e.mode)); mode(sim.input.mode);

    // What the strip shows: the mission objective, or the waypoint you set yourself
    function refresh() {
      const o = sim.objective || null, g = o || st.way; st.goal = o; const on = !!g; goalEl.classList.toggle('hidden', !on); goalEl.classList.toggle('way', !o && on); if (on) { set(gText, (g.text || g.label || g.title || 'Current objective') + (g.progress ? ` (${g.progress.have} of ${g.progress.need})` : '')); goalEl.setAttribute('aria-label', gText.textContent); } const has = !!point(g); goalEl.firstChild.classList.toggle('hidden', !has); gDist.classList.toggle('hidden', !has || !!g.look); showUse(); place();
    }
    let lastPx = 1e9, W = 0; const guide = createGuide(sim);
    // Compass flag and marker in the world. With a wall or a floor in between they stand at the next door, stair or corner. Returns the bearing in degrees relative to the view
    function mark(o, m, p, slot, dt) {
      const at = point(o); if (!at) { m.style.display = 'none'; show(p.el, false); return null; }
      const p0 = sim.player.pos, dy = at.y - p0.y, eyes = !!o.look, way = eyes ? null : guide(slot, at, dt); m.dy = dy; if (Math.abs(dy) > 3) m.lv = levelOf(at.x, at.y, at.z); const flat = Math.hypot(at.x - p0.x, at.z - p0.z); if (way) { m.far = Math.max(way.metres, flat); v.set(way.x, way.y, way.z); } else m.far = flat;
      const dx = v.x - p0.x, dz = v.z - p0.z, far = Math.hypot(dx, dz), rel = ((Math.atan2(dx, -dz) + sim.player.yaw) * RAD % 360 + 540) % 360 - 180, half = W / 2 - 9;
      m.style.display = ''; m.style.transform = `translateX(${Math.max(-half, Math.min(half, rel * PX)).toFixed(1)}px)`;
      // a thing at waist height or above gets its marker just over it, a person or a spot on the floor at head height
      v.y += way ? (way.y - p0.y > 1 ? .9 : 1.75) : eyes ? 0 : o.lift ?? (far > 25 ? 2.6 : o.type === 'use' ? Math.max(.4, 1.9 - Math.max(0, dy)) : 1.9); v.project(sim.camera); const on = v.z < 1 && Math.abs(v.x) < .94 && v.y > -.9 && v.y < .72 && (way ? far > 1 : far > (o.r ?? 2) && !tagged(o, far)); show(p.el, on);
      if (on) { const X = (v.x * .5 + .5) * sim.engine.width, dx = Math.round(Math.max(p.w / 2 + 8 - X, Math.min(0, sim.engine.width - p.w / 2 - 8 - X))); if (dx !== p.dx) { p.dx = dx; p.d.style.transform = `translateX(${dx}px)`; } p.el.style.transform = `translate3d(${X.toFixed(1)}px,${((.5 - v.y * .5) * sim.engine.height).toFixed(1)}px,0)`; const t = eyes ? 'Look here' : way ? way.label || 'This way, ' + dist(m.far) : Math.abs(dy) > 3 ? (dy > 0 ? 'Up to ' : 'Down to ') + m.lv : dist(far); if (t !== p.last) { p.last = t; p.d.textContent = t; p.w = p.d.offsetWidth; } } return rel;
    }
    // Close to a person the name tag says who it is, and the marker would lie on top of it
    function tagged(o, far) { if (o.type !== 'talk' || far > 5.8) return false; const id = sim.missions?.impl?.active?.step?.npc, n = id && sim.npc.get(id); return !!n && (n.d2 == null ? far < 5 : n.d2 < 30 && n.clear !== false); }
    // Which way to turn the head to see a point: degrees to the right and up
    const turn = [0, 0]; function aimAt(at) { const c = sim.camera.position, pl = sim.player; turn[0] = ((Math.atan2(at.x - c.x, -(at.z - c.z)) + pl.yaw) * RAD % 360 + 540) % 360 - 180; turn[1] = (Math.atan2(at.y - c.y, Math.hypot(at.x - c.x, at.z - c.z)) - pl.pitch) * RAD; return turn; }
    // The look lesson: the thumb moves the way it has to be dragged
    function lookHint() {
      const at = st.on === 'look' && st.lit && (point({ at: st.litAt }) || point(sim.objective) || point(CRANE)); if (!at) return st.lit?.classList.remove('aim'); const [side, y] = aimAt(at), up = y * (sim.state.get('settings.invertY') ? -1 : 1), len = Math.hypot(side, up); st.lit.classList.toggle('aim', len > 6);
      if (len > 6) { st.lit.style.setProperty('--ax', (side / len * 30).toFixed(0) + 'px'); st.lit.style.setProperty('--ay', (-up / len * 30).toFixed(0) + 'px'); st.lit.querySelector('.to').setAttribute('transform', `rotate(${(Math.atan2(side, up) * RAD).toFixed(0)} 55 62)`); }
    }
    this.tick = (dt) => {
      if (sim.input.mode !== 'walk' || ui.openApp) return; const pl = sim.player; st.t -= dt;
      const hd = ((-pl.yaw * RAD) % 360 + 360) % 360; if (st.t <= 0 || !svg) { st.t = .2; if (W !== comp.clientWidth || !svg) { W = comp.clientWidth; PX = W < 170 ? 1.6 : 2.4; strip.innerHTML = compassStrip(); svg = strip.firstChild; lastPx = 1e9; } const w = whereAmI(pl.pos); set(name, w.name); set(grid, w.sub); set(time, clock(sim.time.minutes)); if (sim.objective !== st.goal) refresh(); else showUse(); place(); B.crouch.classList.toggle('lit', pl.crouch); lookHint(); }
      const px = W / 2 - (hd + 180) * PX; if (Math.abs(px - lastPx) > .2) { lastPx = px; svg.style.transform = `translate3d(${px.toFixed(1)}px,0,0)`; }
      const a = mark(st.goal, mGoal, pin, 'goal', dt), b = mark(st.way, mWay, pinW, 'way', dt), rel = st.goal ? a : b, mk = st.goal ? mGoal : mWay;
      if (rel != null) { const g = st.goal || st.way; let deg = rel; if (g.look) { const [x, y] = aimAt(point(g)); deg = Math.hypot(x, y) < 5 ? 0 : Math.atan2(x, y) * RAD; } arrow.style.transform = `rotate(${deg.toFixed(0)}deg)`; const up = Math.abs(mk.dy) > 3, txt = dist(mk.far) + (up ? '|' + (mk.dy > 0 ? 'up, ' : 'down, ') + mk.lv : ''); if (gDist._t !== txt) { gDist._t = txt; const [d, l] = txt.split('|'); gDist.replaceChildren(d, l ? h('small', null, l) : ''); } }
      if (holdT > 0 && hot?.item?.hold) { const n = hot.item.hold; holdT += dt; hold.style.setProperty('--h', Math.min(1, holdT / n)); if (holdT >= n) { holdT = 0; hold.style.setProperty('--h', 0); run(hot); } }
      if (st.torch) { // head torch: borrows one of the engine's point lights and keeps it just short of whatever you look at
        lampT -= dt; if (lampT <= 0) { lampT = .1; const hit = sim.physics.ray(sim.camera.position, pl.forward, 6, ray); lampAt = hit ? Math.max(.25, Math.min(3, hit.dist * .55)) : 3; } const c = sim.camera.position; lamp.x += (c.x + pl.forward.x * lampAt - lamp.x) * Math.min(1, dt * 14); lamp.y += (c.y + pl.forward.y * lampAt + .1 - lamp.y) * Math.min(1, dt * 14); lamp.z += (c.z + pl.forward.z * lampAt - lamp.z) * Math.min(1, dt * 14);
        for (const l of lights) if (l.isPointLight && l.userData.f === lamp) l.position.set(lamp.x, lamp.y, lamp.z);
      }
    };
    refresh();
  },
  update(dt) { this.tick?.(dt); },
};
