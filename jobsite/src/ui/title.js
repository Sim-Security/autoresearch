// Title screen: the live site inside a drawing sheet, with the title block where a title block goes, and redline notes that follow the real thing.
// 'boot:title' opens it. Leaving it emits 'boot:play' { mode: 'new' | 'continue' | 'walk' } and sets sim.playMode to the same word.
//   new: a fresh save with role, name and region set, standing outside the pedestrian gate (systems/onboarding.js takes over)      continue: day, time and place restored
//   walk: free walk; no job is picked up and the saved place is left alone      sim.title.open() goes back to the title from the settings app
// While playing (not in free walk) the player's place and the site clock are written to state.pos and state.time every few seconds.
import * as THREE from '../../vendor/three.js';
import { ROLES, SITE, GRADE } from '../config.js';
import { whereAmI } from './hud.js';

// what: the job in one breath. day: what a day looks like. hard: 1..3. lead: who shows you the ropes
const USES = { 'field-coordinator': ['drawings', 'map', 'field', 'rfi'], 'project-coordinator': ['rfi', 'submittals', 'inbox', 'meetings'], hse: ['safety', 'map', 'field', 'meetings'], qaqc: ['quality', 'drawings', 'submittals', 'map'], vdc: ['bim', 'drawings', 'meetings', 'rfi'], scheduler: ['schedule', 'pullplan', 'fourd', 'meetings'], superintendent: ['field', 'pullplan', 'safety', 'schedule'], 'project-manager': ['finance', 'schedule', 'meetings', 'inbox'] };
export const ROLE_INFO = {
  'field-coordinator': { hard: 1, first: true, what: 'You are the eyes of the project. Walk the floors, settle clashes in the ceiling, and get answers to the crews before they stop.', day: [['07:00', 'Stretch and flex, then walk Level 4 with the forepersons'], ['10:30', 'Duct, drain and cable tray want the same space. Sort it out'], ['15:00', 'Check tomorrow\u2019s areas are clear and write the daily log']], lead: 'fc-mateo', name: 'Mateo Silva', said: 'Bring a tape. The drawing is a promise, the floor is the truth.', anim: 'measure' },
  'project-coordinator': { hard: 1, what: 'You keep the paper moving. Submittals, RFIs and drawings reach the field before the work does, or the work waits.', day: [['07:30', 'An RFI is nine days old. Find out who is sitting on it'], ['11:00', 'Mark up a shop drawing before the shop starts cutting'], ['14:00', 'Run the coordination meeting and send the minutes']], lead: 'pc-jun', name: 'Jun Park', said: 'If it is not logged, it did not happen. Log it.', anim: 'tablet' },
  'hse': { hard: 2, what: 'You send 214 people home. Spot what could hurt somebody, stop it, and teach the fix without making enemies.', day: [['06:50', 'Lead the toolbox talk before the first tool starts'], ['09:30', 'An excavation, a hot work permit and a lift, all before coffee'], ['13:40', 'Wind is rising. Decide what the crane does next']], lead: 'hse-ife', name: 'Ife Adeyemi', said: 'Ask them one thing: what could hurt you here?', anim: 'point' },
  'qaqc': { hard: 2, what: 'You prove the work is right before it is covered. Find it, photograph it, name it, and see it closed.', day: [['08:00', 'In-wall inspection on Level 3 before the board goes up'], ['11:30', 'A firestop does not match its tested system. Write it up'], ['15:30', 'Walk the Level 1 punch list with the architect']], lead: 'qc-lena', name: 'Lena Kowalski', said: 'Evidence first. Opinions are free, photographs are not.', anim: 'tablet' },
  'vdc': { hard: 2, what: 'You build it on the screen first. Run clash tests, move the pipe while it is free to move, and get trades to agree.', day: [['08:30', 'Four hundred clashes. Find the twelve that matter'], ['11:00', 'Chair coordination: somebody has to give up 100 mm'], ['15:00', 'Check the Level 4 sleeves against the model on site']], lead: 'vdc-sam', name: 'Sam Tran', said: 'Moving a pipe in the model costs a click. Moving it up there costs a week.', anim: 'tablet' },
  'scheduler': { hard: 3, what: 'You own the dates. Build the logic, find the critical path, and tell people the truth about eleven days late.', day: [['08:00', 'Update actuals and see what moved overnight'], ['10:30', 'A foreperson says two weeks. Ask what it depends on'], ['14:30', 'Build a recovery plan that crews can really work to']], lead: 'sched-grace', name: 'Grace Mbeki', said: 'Every activity has a reason to start. Show me the tie.', anim: 'tablet' },
  'superintendent': { hard: 3, what: 'You run the site. Sequence, access, deliveries, crane time and thirty-one trades who all want the same floor.', day: [['06:30', 'Gate, weather, crane plan, manpower. Then coffee'], ['10:00', 'Two crews, one area. Make the call and live with it'], ['14:00', 'Pour 14 is Thursday at 05:00. Is the deck really ready?']], lead: 'super-ray', name: 'Ray Delacroix', said: 'Sequence and flow. Everything else is somebody making noise.', anim: 'talk' },
  'project-manager': { hard: 3, what: 'You own the outcome. Money, contract, client and team. Every decision costs somebody something.', day: [['08:00', 'Forecast the job: $2.9M of contingency left, or is it?'], ['10:30', 'The owner wants one more operating room. Price it honestly'], ['16:00', 'Sit down with a trade partner who is losing money']], lead: 'pm-dana', name: 'Dana Whitlock', said: 'Give me the number first. Then the story.', anim: 'idle' },
};
const ORDER = Object.keys(ROLE_INFO), HARD = ['', 'Good first job', 'Some site sense helps', 'Everything lands on you'];

// Camera moves: from, to, look from, look to, seconds. note: [anchor in the world, slot x, slot y (0..1 of the picture), heading, line]
const SHOTS = [
  { a: [116, 15, 82], b: [62, 33, 86], la: [40, 17, 14], lb: [34, 13, 16], s: 26, notes: [[[60, 44, 18], .04, .05, 'One tower crane', 'Four trades want it today. You can run it.'], [[26, 23, 22], .5, .72, 'Level 6, pour 14', 'Thursday, 05:00. 210 m\u00b3, if the deck is ready.'], [[86, 9, -2], .56, .06, 'Steel wing', 'Going up bay by bay. Walk the iron.', 1]] },
  { a: [-9, 2.2, 63], b: [8, 6, 57], la: [20, 13, 30], lb: [26, 15, 32], s: 18, notes: [[[17, 14, 38], .05, .06, 'Hoist', 'One car, seven landings, 214 people.'], [[38, 19, 36], .5, .1, 'Curtain wall', 'Glass is three weeks late. Now what?', 1]] },
  { a: [104, 7, 34], b: [92, 13, 27], la: [82, 9, 0], lb: [80, 8, -4], s: 16, notes: [[[80, 13.6, 2], .05, .06, 'Structural steel', 'Bolts, decking and a crew tied off above you.'], [[62, 24, 18], .48, .74, 'Look up', 'Anything the crane carries passes over this yard.', 1]] },
  { a: [64, 41, -10], b: [44, 37, -14], la: [22, 23, 18], lb: [20, 22, 20], s: 16, notes: [[[14, 22.6, 14], .05, .07, 'Seven floors, seven stages', 'Walk down through the building and watch it finish itself.'], [[27, 9, -6], .5, .74, 'Link bridge', 'Patients on the other side. Keep the dust on ours.', 1]] },
  { a: [-54, 11, 52], b: [-34, 9, 47], la: [-22, 1, 6], lb: [-12, 4, 6], s: 16, notes: [[[-30, -4, 6], .06, .72, 'Excavation', 'Five metres deep. Sit in the excavator and dig.'], [[0, 15.4, 20], .5, .06, 'Level 4', 'Duct, drain and tray in one ceiling. Go and find them.', 1]] },
];
const LINE = { x0: 66.2, dx: 1.55, z: 36 };                          // where the eight stand for the role screen

const CSS = `
.tt-root{position:absolute;inset:0;--f:15px;--l:calc(var(--f) + var(--sl));--r:calc(var(--f) + var(--sr));--t:calc(var(--f) + var(--st));--b:calc(var(--f) + var(--sb));pointer-events:none!important;color:var(--ink);transition:opacity .3s;-webkit-text-size-adjust:100%;text-size-adjust:100%}.rs-body,.rs-who{-webkit-text-size-adjust:calc(100%*var(--ts,1));text-size-adjust:calc(100%*var(--ts,1))}.tt-root button,.tt-root input,.tt-root .rs-body{pointer-events:auto}.tt-root.gone{opacity:0}
.tt-frame{position:absolute;inset:0;border:solid var(--paper);border-width:var(--t) var(--r) var(--b) var(--l)}.tt-frame::after{content:'';position:absolute;inset:0;border:2.5px solid var(--ink)}
.tt-z{position:absolute;font:700 13px/15px var(--head);text-align:center}.tt-z i{font-style:normal;position:absolute;transform:translate(-50%,-50%)}
.tt-shut{position:absolute;inset:0;background:var(--night);opacity:0;transition:opacity .4s}.tt-shut.on{opacity:1}
.tt-block{position:absolute;left:var(--l);right:var(--r);bottom:var(--b);background:var(--paper);border:2.5px solid var(--ink);display:flex;flex-direction:column}
.tt-name{margin:0;font:700 min(60px,15.2vw)/.86 var(--head);letter-spacing:-.01em;padding:15px 14px 12px}
.tt-head{display:flex;justify-content:space-between;align-items:stretch;flex:1;min-height:0}.tt-name{flex:1;min-width:0}.tt-plan{flex:none;align-self:center;width:min(122px,31vw);margin-right:12px;text-align:center;font:600 13px/1.2 var(--body);color:var(--ink-2)}.tt-plan svg{width:100%;display:block;overflow:hidden}.tt-plan b{font-weight:600}
.tt-cells{display:grid;grid-template-columns:1fr 62px 104px;margin:0;border-top:1.5px solid var(--ink)}.tt-cells>div{padding:4px 9px 6px;border-left:1.5px solid var(--ink)}.tt-cells>div:first-child{border-left:0;padding-left:14px}.tt-cells dt{font:500 13px/1.2 var(--body);color:var(--ink-2)}.tt-cells dd{margin:0;font:700 15.5px/1.15 var(--body)}
.tt-go{padding:12px;display:grid;gap:8px;grid-template-columns:1fr 1fr;border-top:2.5px solid var(--ink)}.tt-go .btn{min-height:50px;font-size:17px;background:var(--paper);box-shadow:inset 0 0 0 2px var(--ink);color:var(--ink)}.tt-go .btn:active{background:var(--ink);color:#fff}
.tt-go .big{grid-column:1/-1;min-height:62px;background:var(--hl);font:700 27px/1 var(--head);flex-direction:column;gap:3px}.tt-go .big small{font:600 14.5px/1.15 var(--body)}
.tt-tools{position:absolute;right:calc(var(--r) + 9px);top:calc(var(--t) + 9px);display:flex;gap:7px}.tt-tools button{width:44px;height:44px;background:var(--paper);border:2px solid var(--ink);border-radius:5px;display:grid;place-items:center}.tt-tools button:active{background:var(--hl)}
.tt-notes{position:absolute;inset:0;overflow:hidden}.tt-notes svg{position:absolute;inset:0;width:100%;height:100%}.tt-notes path{fill:none;stroke:var(--red);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}.tt-notes .hd{fill:var(--red)}.tt-notes g{opacity:0;transition:opacity .35s}.tt-notes g.on{opacity:1}
.tt-n{position:absolute;width:max-content;max-width:min(176px,46vw);background:var(--paper);border:2.5px solid var(--red);color:var(--red);padding:5px 9px 7px;font:600 15px/1.2 var(--body);opacity:0;transform:translateY(6px);transition:opacity .35s,transform .35s}.tt-n.on{opacity:1;transform:none}.tt-n b{display:block;font:700 21px/1 var(--head);margin-bottom:2px}
.rs-root{position:absolute;left:var(--l);right:var(--r);bottom:var(--b);height:min(62%,560px);background:var(--paper);border:2.5px solid var(--ink);display:flex;flex-direction:column}
.rs-hats{display:grid;grid-template-columns:repeat(8,1fr);border-bottom:2.5px solid var(--ink);flex:none}.rs-hats button{display:grid;justify-items:center;align-content:end;gap:2px;padding:7px 0 5px;min-height:60px;border-left:1px solid var(--line);font:700 15.5px/1 var(--head)}.rs-hats button:first-child{border-left:0}.rs-hats .ui-hat{width:min(40px,88%)!important}.rs-hats [aria-checked=true]{background:var(--hl)}
.rs-body{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:11px 13px 8px}.rs-root h2{font:700 33px/.95 var(--head);margin:0}.rs-hard{display:flex;align-items:center;gap:7px;font:600 14.5px/1.2 var(--body);margin:5px 0 0}.rs-hard i{width:18px;height:9px;border:1.5px solid var(--ink)}.rs-hard i.on{background:var(--ink)}.rs-hard span{margin-left:2px}
.rs-root p{margin:7px 0 8px;line-height:1.36;text-wrap:pretty}.rs-day{margin:0;padding:0;list-style:none;border-top:1.5px solid var(--ink)}.rs-day li{display:grid;grid-template-columns:calc(52px*var(--ts,1)) 1fr;padding:6px 0;border-bottom:1px solid var(--line);font-size:15.5px;line-height:1.28}.rs-day time{font:700 19px/1.05 var(--head)}
.rs-use{display:none}.rs-foot{flex:none;border-top:2.5px solid var(--ink);padding:9px 10px 10px;display:grid;grid-template-columns:1fr 1fr;gap:8px}.rs-foot .ui-input{min-height:46px}.rs-foot .ui-seg button{padding:4px 6px;font-size:15.5px}.rs-foot .btn{grid-column:1/-1;min-height:54px;font:700 24px/1 var(--head)}.rs-foot small{grid-column:1/-1;font-size:14px;line-height:1.3;color:var(--red);font-weight:600}
.rs-back{position:absolute;left:calc(var(--l) + 9px);top:calc(var(--t) + 9px);background:var(--paper);border:2px solid var(--ink);border-radius:5px;min-height:44px;padding:0 13px 0 7px;display:flex;align-items:center;gap:4px;font-weight:700}.rs-back:active{background:var(--hl)}
.rs-who{position:absolute;left:var(--l);bottom:calc(var(--b) + min(62%,560px) - 2px);max-width:calc(100% - var(--l) - var(--r) - 40px);background:var(--ink);color:#fff;padding:7px 12px 8px;font:500 15.5px/1.28 var(--body)}.rs-who b{display:block;font:700 19px/1.1 var(--head);color:var(--hl)}
@media (orientation:landscape){
 .tt-root{--f:14px;--w:312px}.tt-block{left:auto;top:var(--t);width:var(--w)}.tt-name{font-size:min(58px,14.6vh);flex:1;padding:12px 14px 0}.tt-plan{display:none}.tt-cells{grid-template-columns:1fr 1fr}.tt-cells>div:first-child{grid-column:1/-1;border-bottom:1.5px solid var(--ink)}.tt-cells>div:nth-child(2){border-left:0;padding-left:14px}.tt-tools{right:calc(var(--r) + var(--w) + 9px)}
 .rs-root{left:auto;top:var(--t);height:auto;width:min(60%,620px)}.rs-who{bottom:var(--b);max-width:calc(100% - min(60%,620px) - var(--l) - var(--r) + 2px)}
}
@media (orientation:landscape) and (max-height:480px){.tt-cells>div:first-child{display:none}.tt-go{padding:9px;gap:7px}.tt-go .btn{min-height:46px}.tt-go .big{min-height:56px;font-size:25px}.tt-cells>div{padding-top:2px;padding-bottom:3px}.rs-hats button{min-height:52px;padding:5px 0 4px}.rs-hats .ui-hat{width:34px!important}.rs-body{padding:8px 13px 4px;display:grid;grid-template-columns:1fr 1.12fr;gap:0 16px;align-content:start}.rs-day{border-top:0}.rs-root h2{font-size:30px}.rs-foot{grid-template-columns:1fr 1fr 1.25fr;padding:8px}.rs-foot small{grid-row:2;margin-top:-4px}.rs-hard i{width:13px}.rs-foot .btn{grid-area:1/3;min-height:46px;font-size:21px;padding:4px 10px}.rs-day li{font-size:15px;padding:5px 0}.rs-root p{font-size:15.5px;line-height:1.32}}
@media (min-width:1000px) and (min-height:600px){.tt-root{--w:400px;--f:20px}.tt-name{font-size:96px;padding:18px 20px 0;flex:none}.tt-head{flex-direction:column;justify-content:flex-start}.tt-plan{display:block;width:min(230px,21.5vh);margin:auto 20px 10px auto;font-size:14px}.tt-cells>div{padding:8px 20px 10px!important}.tt-cells dt{font-size:14px}.tt-cells dd{font-size:18px}.tt-go{padding:18px;gap:10px}.tt-go .btn{min-height:56px}.tt-go .big{min-height:78px;font-size:34px}.tt-go .big small{font-size:16px}.tt-n{max-width:230px;font-size:16px}.tt-n b{font-size:25px}.rs-body{padding:20px 24px}.rs-root h2{font-size:46px}.rs-root p{font-size:18px;margin:12px 0 16px}.rs-day li{font-size:17px;padding:11px 0;grid-template-columns:calc(70px*var(--ts,1)) 1fr}.rs-day time{font-size:23px}.rs-foot{padding:16px}.rs-hats button{min-height:84px;font-size:18px}.rs-hats .ui-hat{width:52px!important}.rs-foot .btn{min-height:62px;font-size:28px}.rs-use{display:flex;flex-wrap:wrap;gap:12px 24px;align-items:center;padding:20px 0 0;font-size:17px;font-weight:600}.rs-use b{flex-basis:100%;font:700 23px/1 var(--head)}.rs-use span{display:inline-flex;gap:8px;align-items:center}.rs-who{font-size:18px;padding:12px 18px}.rs-who b{font-size:25px}}
`;

export default {
  id: 'title',
  init(sim) {
    const ui = sim.ui, { h, icon } = ui, cam = sim.camera, st = { on: false, view: 'title', shot: 0, t: 0, role: null, crew: [], W: 0, H: 0 };
    document.head.append(h('style', { id: 'css-title', text: CSS }));
    const root = h('div', { class: 'tt-root' }), still = () => !!sim.state.get('settings.reducedMotion') || matchMedia('(prefers-reduced-motion:reduce)').matches;
    const A = new THREE.Vector3(), B = new THREE.Vector3(), L = new THREE.Vector3(), LB = new THREE.Vector3(), v = new THREE.Vector3(), at = new THREE.Vector3(66, 1.5, 40), look = new THREE.Vector3();
    const wake = () => { sim.audio.unlock(); sim.audio.play('ui-tap'); ui.wake(); };

    // ---- the sheet: border with zone letters, like every drawing in the site office
    const frame = h('div', { class: 'tt-frame' }), zones = h('div', { class: 'tt-z', style: { inset: 0 } }), notes = h('div', { class: 'tt-notes' }), shut = h('div', { class: 'tt-shut' });
    function letter() {
      const W = innerWidth, H = innerHeight, f = W >= 1000 && H >= 600 ? 20 : W > H ? 14 : 15, nx = Math.max(4, Math.round(W / 130)), ny = Math.max(3, Math.round(H / 130)), s = getComputedStyle(document.documentElement), n = (k) => parseFloat(s.getPropertyValue(k)) || 0; zones.replaceChildren();
      for (let i = 0; i < nx; i++) for (const y of [f / 2 + n('--st'), H - f / 2 - n('--sb')]) zones.append(h('i', { style: { left: (i + .5) / nx * 100 + '%', top: y + 'px' } }, String(nx - i)));
      for (let i = 0; i < ny; i++) for (const x of [f / 2 + n('--sl'), W - f / 2 - n('--sr')]) zones.append(h('i', { style: { left: x + 'px', top: (i + .5) / ny * 100 + '%' } }, 'ABCDEFGHJK'[ny - 1 - i]));
    }
    // ---- redline notes: the box stays put, the leader follows the thing it names
    let live = [];
    function setNotes(shot) {
      notes.replaceChildren(); const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); notes.append(svg);
      live = (shot?.notes || []).filter((n) => !(n[5] && innerWidth < 700 && innerWidth < innerHeight && shot.notes.indexOf(n) > 1)).map((n, i) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = '<path/><path class="hd"/>'; svg.append(g); const el = h('div', { class: 'tt-n' }, h('b', null, n[3]), n[4]); notes.append(el); return { at: n[0], fx: n[1], fy: n[2], g, el, wait: 1.1 + i * 1.5, w: 0, h: 0 }; });
    }
    function drawNotes(box, left) {
      for (const n of live) {
        if (!n.w) { n.w = n.el.offsetWidth; n.h = n.el.offsetHeight; } const x = box.x + 9 + n.fx * (box.w - 18), y = box.y + 9 + n.fy * (box.h - 18), px = Math.max(box.x + 9, Math.min(x, box.x + box.w - n.w - 9)), py = Math.max(box.y + (n.fy < .3 && px + n.w > box.x + box.w - 160 ? 62 : 9), Math.min(y, box.y + box.h - n.h - 9));
        v.set(...n.at).project(cam); const tx = (v.x * .5 + .5) * st.W, ty = (.5 - v.y * .5) * st.H, ok = v.z < 1 && tx > box.x + 6 && tx < box.x + box.w - 6 && ty > box.y + 6 && ty < box.y + box.h - 6 && !(tx > px - 6 && tx < px + n.w + 6 && ty > py - 6 && ty < py + n.h + 6);
        const on = ok && st.t > n.wait && left > .7; n.el.classList.toggle('on', on); n.g.classList.toggle('on', on); if (!ok) continue; n.el.style.left = px + 'px'; n.el.style.top = py + 'px';
        const right = tx > px + n.w / 2, sx = right ? px + n.w : px, sy = Math.max(py + 12, Math.min(py + n.h - 12, ty)), beside = tx > px + n.w + 14 || tx < px - 14, x0 = beside ? sx : Math.max(px + 14, Math.min(px + n.w - 14, tx)), y0 = beside ? sy : ty > py ? py + n.h : py, ex = beside ? x0 + (right ? 14 : -14) : x0, a = Math.atan2(ty - y0, tx - ex);
        const q = (r, d) => `${(tx - Math.cos(a + d) * r).toFixed(1)} ${(ty - Math.sin(a + d) * r).toFixed(1)}`; n.g.children[0].setAttribute('d', `M${x0.toFixed(1)} ${y0.toFixed(1)}L${ex.toFixed(1)} ${y0.toFixed(1)}L${q(8, 0)}`); n.g.children[1].setAttribute('d', `M${tx.toFixed(1)} ${ty.toFixed(1)}L${q(13, .34)}L${q(13, -.34)}z`);
      }
    }

    // Key plan: where this picture is taken from, as on any drawing sheet
    const box4 = ([x0, z0, x1, z1], a) => `<rect x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}" ${a}/>`, planEl = h('div', { class: 'tt-plan', 'aria-hidden': 'true', html: `<svg viewBox="-62 -64 176 154"><path d="M-62 74H114M-62 88H114" stroke="#7b8288" stroke-width="1"/>${box4(SITE.bounds, 'fill="none" stroke="#7b8288" stroke-width="1.200" stroke-dasharray="6 3"')}${box4(SITE.existingHospital, 'fill="#d3d6d6"')}${box4([24, -27, 30, 0], 'fill="#d3d6d6"')}${box4(SITE.pit, 'fill="none" stroke="#15181a" stroke-width="1.600" stroke-dasharray="4 2.500"')}${box4(SITE.steelWing, 'fill="none" stroke="#15181a" stroke-width="2"')}<path d="M81-16V11M90-16V11M72-7H99M72 2H99" stroke="#15181a" stroke-width="1"/>${box4([0, 0, 54, 36], 'fill="#15181a"')}<circle cx="${SITE.towerCrane.x}" cy="${SITE.towerCrane.z}" r="46" fill="none" stroke="#d92b1c" stroke-width="1.300" stroke-dasharray="7 3"/><circle cx="${SITE.towerCrane.x}" cy="${SITE.towerCrane.z}" r="4" fill="#d92b1c"/><g class="cam"><path d="M0 0L-17-34H17z" fill="#ffe100" fill-opacity=".9" stroke="#15181a" stroke-width="2.200" stroke-linejoin="round"/><circle r="5" fill="#15181a"/></g></svg><b>Key plan</b>`.replace(/(\.\d)00"/g, '$1"') }), camEl = planEl.querySelector('.cam');

    // ---- title
    const says = () => { const s = sim.state.data, p = s.pos, w = p && whereAmI(p), t = s.time || {}, m = Math.floor(t.minutes ?? 420); return `${ROLES[s.role]?.name || 'Your game'}, day ${t.day || 1}, ${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}${w ? ', ' + w.name : ''}`; };
    function tools() {
      const full = ui.canFullscreen && h('button', { type: 'button', 'aria-label': 'Full screen', onClick: async () => { wake(); const want = !ui.isFullscreen; if (!(await ui.fullscreen(want))) { full.remove(); ui.toast('This browser will not go full screen. On an iPhone, add the page to your home screen instead.'); } } }, icon('full', 24));
      return h('div', { class: 'tt-tools' }, ui.apps.get('settings') && h('button', { type: 'button', 'aria-label': 'Settings', onClick: () => { wake(); ui.apps.open('settings', { from: 'title' }); } }, icon('settings', 24)), full);
    }
    function showTitle() {
      st.view = 'title'; clearCrew(); const save = sim.state.hasSave();
      const block = h('div', { class: 'tt-block' }, h('div', { class: 'tt-head' }, h('h1', { class: 'tt-name' }, 'Hospital Jobsite Simulator'), planEl), h('dl', { class: 'tt-cells' }, [['Project', 'Riverbend General Hospital'], ['Sheet', 'G-001'], ['Date', '6 Oct 2026']].map(([k, x]) => h('div', null, h('dt', null, k), h('dd', null, x)))),
        h('div', { class: 'tt-go' }, save ? h('button', { class: 'btn big', type: 'button', onClick: () => { wake(); play('continue'); } }, 'Continue', h('small', null, says())) : h('button', { class: 'btn big', type: 'button', onClick: () => { wake(); showRoles(); } }, 'Start work', h('small', null, 'Pick a job and walk in the gate')),
          save && h('button', { class: 'btn', type: 'button', onClick: () => { wake(); showRoles(); } }, 'New game'), h('button', { class: 'btn', type: 'button', style: save ? null : { gridColumn: '1/-1' }, onClick: () => { wake(); play('walk'); } }, 'Free walk')));
      root.replaceChildren(shut, notes, frame, zones, block, tools()); if (sim.guard?.crashed && !st.told) { st.told = true; setTimeout(() => ui.toast('Last time the site closed by itself, so it now opens with a lighter picture. You can change that in Settings.', { title: 'Lighter picture', icon: 'settings', ms: 9000 }), 1200); } st.block = block; st.shot = 0; st.t = 0; setNotes(SHOTS[0]); letter(); layout();
    }

    // ---- who are you today?
    function showRoles() {
      st.view = 'roles'; notes.replaceChildren(); live = []; shut.classList.remove('on'); const save = sim.state.hasSave(); let role = st.role || (ROLES[sim.state.get('role')] ? sim.state.get('role') : ORDER[0]);
      const body = h('div', { class: 'rs-body' }), who = h('div', { class: 'rs-who' }), go = h('button', { class: 'btn btn-go', type: 'button', onClick: () => { wake(); start(role, name.value.trim().slice(0, 24), region); } }), name = ui.input({ placeholder: 'Your name', value: sim.state.get('name') || '', maxlength: 24, 'aria-label': 'Your name', enterkeyhint: 'done', onKeydown: (e) => { if (e.key === 'Enter') name.blur(); } }); let region = sim.state.get('settings.region') || 'ca';
      const hats = h('div', { class: 'rs-hats', role: 'radiogroup', 'aria-label': 'Role' }, ORDER.map((id) => h('button', { type: 'button', role: 'radio', data: { id }, 'aria-label': ROLES[id].name, onClick: () => { sim.audio.play('ui-tap'); pick(id); } }, ui.hat(id === 'hse' ? '#1fa257' : '#fff', '', 40), ROLES[id].short)));
      const pick = (id) => {
        role = st.role = id; const r = ROLE_INFO[id]; for (const b of hats.children) b.setAttribute('aria-checked', b.dataset.id === id); body.scrollTop = 0;
        body.replaceChildren(h('div', null, h('h2', null, ROLES[id].name), h('div', { class: 'rs-hard', 'aria-label': 'Difficulty ' + r.hard + ' of 3' }, [1, 2, 3].map((n) => h('i', { class: n <= r.hard ? 'on' : null })), h('span', null, HARD[r.hard])), h('p', null, r.what)), h('ol', { class: 'rs-day' }, r.day.map(([t, x]) => h('li', null, h('time', null, t), h('span', null, x)))), h('div', { class: 'rs-use' }, h('b', null, 'In your pocket'), USES[id].map((a) => ui.apps.get(a)).filter(Boolean).map((a) => h('span', null, icon(a.icon || 'dot', 22), a.name))));
        who.replaceChildren(h('b', null, r.name), r.said); go.textContent = 'Start as ' + ROLES[id].name; crewFocus(id);
      };
      const rs = h('div', { class: 'rs-root' }, hats, body, h('div', { class: 'rs-foot' }, name, ui.segmented([{ value: 'ca', label: 'Canada' }, { value: 'us', label: 'United States' }], region, (x) => { region = x; sim.audio.play('ui-tap'); }), save && h('small', null, 'This replaces your saved game.'), go));
      root.replaceChildren(shut, frame, zones, who, rs, h('button', { class: 'rs-back', type: 'button', onClick: () => { wake(); showTitle(); } }, icon('back', 22), 'Back')); st.block = rs; pick(role); at.copy(goal); look.copy(aim); letter(); layout();
    }
    const spot = (id) => { const i = ORDER.indexOf(id); return LINE.x0 + i * LINE.dx; }, goal = new THREE.Vector3(), aim = new THREE.Vector3();
    // Full-detail people are heavy for a phone: only the one you look at and the two beside them are there
    function makeCrew(id = st.role || ORDER[0]) {
      if (!sim.npc.impl) return; const c = ORDER.indexOf(id), near = ORDER.filter((_, i) => Math.abs(i - c) < 2); for (const [k, n] of st.crew) if (!near.includes(k)) sim.npc.impl.remove(n.id); st.crew = st.crew.filter(([k]) => near.includes(k));
      for (const k of near) if (!st.crew.some((e) => e[0] === k)) { const i = ORDER.indexOf(k), r = ROLE_INFO[k], real = sim.npc.get(r.lead); try { st.crew.push([k, sim.npc.spawn({ ...(real ? { look: real.look, role: real.role, seed: real.key } : { look: LOOKS[r.lead], seed: r.lead }), id: 'title-' + r.lead, name: r.name, trade: 'gc', at: [spot(k), GRADE, LINE.z + (i % 2 ? .25 : 0)], yaw: 180, anim: 'idle', solid: false })]); } catch (e) { sim.fault('title crew ' + k, e); } }
    }
    function clearCrew() { for (const [, n] of st.crew) sim.npc.impl?.remove(n.id); st.crew.length = 0; }
    function crewFocus(id) { makeCrew(id); const x = spot(id), wide = innerWidth > innerHeight; const phone = wide && innerHeight < 480; goal.set(x + (wide ? .1 : .25), 1.35, LINE.z + (phone ? 1.95 : wide ? 2.3 : 2.5)); aim.set(x, phone ? 1.3 : wide ? 1.12 : 1.34, LINE.z); for (const [k, n] of st.crew) n.anim = k === id ? ROLE_INFO[k].anim : 'idle'; }

    // ---- picture area and camera shift, so the subject sits in the part of the screen the sheet leaves open
    const box = { x: 0, y: 0, w: 0, h: 0 };
    function layout() { st.W = innerWidth; st.H = innerHeight; const b = st.block.getBoundingClientRect(), f = frame.getBoundingClientRect(), s = getComputedStyle(frame), t = parseFloat(s.borderTopWidth), l = parseFloat(s.borderLeftWidth); box.x = f.left + l; box.y = f.top + t; const wide = st.W > st.H; box.w = (wide ? b.left : f.right - l) - box.x; box.h = (wide ? f.bottom - t : b.top) - box.y; const cx = box.x + box.w / 2, cy = box.y + box.h / 2; cam.setViewOffset(st.W, st.H, st.W / 2 - cx, st.H / 2 - cy, st.W, st.H); for (const n of live) n.w = 0; }
    addEventListener('resize', () => { if (!st.on) return; letter(); setTimeout(() => { if (st.on) { layout(); if (st.view === 'roles') crewFocus(st.role); } }, 60); });
    const ease = (k) => k * k * (3 - 2 * k);
    this.tick = (dt) => {
      if (!st.on) return remember(dt); if (ui.openApp) return; if (cam.view == null || st.W !== innerWidth || st.H !== innerHeight) layout();
      if (st.view === 'roles') { const k = still() ? 1 : 1 - Math.exp(-dt * 5); at.lerp(goal, k); look.lerp(aim, k); cam.position.copy(at); cam.lookAt(look); cam.updateMatrixWorld(); return; }
      const S = SHOTS[st.shot]; st.t += dt; let k = Math.min(1, st.t / S.s); const left = S.s - st.t; if (still()) k = .5; else k = k * .85 + ease(k) * .15;
      cam.position.lerpVectors(A.set(...S.a), B.set(...S.b), k); if (st.shot === 0) { cam.position.x += Math.sin(k * Math.PI) * 9; cam.position.z += Math.sin(k * Math.PI) * 3; } look.lerpVectors(L.set(...S.la), LB.set(...S.lb), k); cam.lookAt(look); cam.updateMatrixWorld(); drawNotes(box, left); camEl.setAttribute('transform', `translate(${cam.position.x.toFixed(1)} ${Math.min(86, cam.position.z).toFixed(1)}) rotate(${(Math.atan2(look.x - cam.position.x, cam.position.z - look.z) * 57.3).toFixed(1)})`);
      shut.classList.toggle('on', left < .42 && !still()); if (left <= 0) { st.shot = (st.shot + 1) % SHOTS.length; st.t = 0; setNotes(SHOTS[st.shot]); }
    };

    // ---- in and out
    function open() { st.on = true; st.leaving = false; sim.time.paused = true; sim.input.setMode('none'); sim.player.enabled = false; ui.hud.visible(false); document.body.classList.add('at-title'); ui.layers.notes.append(root); root.classList.remove('gone'); ui.layers.toast.replaceChildren(); ui.hud.tip(null); showTitle(); this.tick?.(0); }
    const out = () => { st.on = false; clearCrew(); cam.clearViewOffset(); root.remove(); document.body.classList.remove('at-title'); sim.player.enabled = true; sim.time.paused = false; };
    function start(role, name, region) { safe('backup', () => { if (sim.state.hasSave()) sim.cloud?.backup?.('new game'); }); safe('missions', () => sim.missions.impl?.leave?.(true)); sim.state.reset(); for (const k of ['kpi', 'xp', 'found', 'missions', 'badges', 'learned', 'time']) sim.state.set(k, sim.state.get(k)); // tell whoever is listening that the slate is clean
      sim.state.set('role', role); sim.state.set('name', name); sim.state.set('settings.region', region); play('new'); }
    const safe = (what, fn) => { try { return fn(); } catch (e) { sim.fault('start ' + what, e); } };
    async function play(mode) {
      if (st.leaving) return; st.leaving = true; const s = sim.state, t = s.get('time') || {}; sim.playMode = mode; const day = mode === 'new' ? 1 : t.day || 1, date = new Date(Date.UTC(2026, 9, 5 + day)).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }); root.classList.add('gone');
      let gone = false; const enter = () => {
        if (gone) return; gone = true; safe('title', out); const p = mode === 'continue' && s.get('pos'), sp = SITE.spawn, home = () => sim.player.teleport(sp.x, GRADE + .1, sp.z, sp.yaw * Math.PI / 180); sim.time.day = day; sim.time.minutes = mode === 'new' ? 420 : t.minutes ?? 420; safe('sky', () => sim.sky?.setTime?.(sim.time.minutes));
        safe('place', () => { if (p && [p.x, p.y, p.z].every(Number.isFinite)) { const q = sim.map?.safeSpot?.([p.x, p.y, p.z], (p.yaw || 0) * 180 / Math.PI, { reach: 5 }); if (q) sim.player.teleport(q.at[0], q.at[1] + .03, q.at[2], p.yaw || 0); else if (sim.map?.safeSpot) home(); else sim.player.teleport(p.x, p.y + .1, p.z, p.yaw || 0); } else if (mode === 'new') sim.player.teleport(SITE.pedGate.x + .05, GRADE + .15, SITE.pedGate.z + 3.1, 0); else home(); });
        safe('zones', () => sim.zones.update(0)); sim.input.setMode('walk'); ui.hud.visible(true); const run = s.get('run'), M = sim.missions.impl; safe('missions', () => { if (mode === 'walk' || M?.active?.daily) M?.leave?.(true); }); if (mode === 'walk') s.set('run', null); safe('play', () => sim.bus.emit('boot:play', { mode })); if (mode === 'walk' && run) s.set('run', run); // a job half done waits for Continue
      };
      const watch = setTimeout(() => { sim.fault('start', 'the curtain did not open in time'); enter(); ui.layers.fade?.classList.remove('on'); }, 6000);
      try { await ui.fade(enter, date); } catch (e) { sim.fault('start', e); enter(); } clearTimeout(watch); st.leaving = false;
      if (mode === 'walk') ui.toast('Go anywhere, try anything. The jobs wait in your tablet.', { title: 'Free walk', icon: 'walk', ms: 5200 });
    }
    // Remember where the player is. Not on a moving hoist, not in the air, not in free walk
    let rt = 0; function remember(dt) { rt += dt; if (rt < 4) return; rt = 0; const p = sim.player; if (!sim.playMode || sim.playMode === 'walk' || sim.input.mode !== 'walk' || !p.enabled || !p.grounded || p.ladder || p.platform || !sim.state.get('role')) return; const r = (n) => Math.round(n * 100) / 100; sim.state.set('pos', { x: r(p.pos.x), y: r(p.pos.y), z: r(p.pos.z), yaw: r(p.yaw) }); sim.state.set('time', { ...(sim.state.get('time') || {}), day: sim.time.day, minutes: Math.floor(sim.time.minutes) }); }
    sim.title = { open: open.bind(this), get active() { return st.on; }, st, roles: showRoles, play, shots: SHOTS };
    sim.bus.on('boot:title', sim.title.open);
  },
  update(dt) { this.tick?.(dt); },
};
// Used only until characters/crew.js has introduced the real people
const LOOKS = { 'fc-mateo': { hat: '#fff', vest: 'lime', gender: 'm', skin: 3, beard: 2, age: 29 }, 'pc-jun': { hat: '#fff', vest: 'lime', gender: 'm', skin: 2, beard: 0, age: 31, outfit: 'shirt' }, 'hse-ife': { hat: '#1fa257', vest: 'orange', gender: 'f', skin: 7, age: 38 }, 'qc-lena': { hat: '#fff', vest: 'lime', gender: 'f', skin: 1, age: 42, hair: '#b98a52' }, 'vdc-sam': { hat: '#fff', vest: 'orange', gender: 'm', skin: 2, beard: 0, age: 33, outfit: 'hoodie' }, 'sched-grace': { hat: '#fff', vest: 'lime', gender: 'f', skin: 6, age: 47 }, 'super-ray': { hat: '#fff', vest: 'orange', gender: 'm', skin: 2, age: 58, beard: 1, hair: '#b9b4ac', outfit: 'flannel' }, 'pm-dana': { hat: '#fff', vest: 'lime', gender: 'f', skin: 1, age: 45, outfit: 'jacket' } };
