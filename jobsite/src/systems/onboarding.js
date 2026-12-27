// First morning at the pedestrian gate with Omar Reyes: get dressed, look, walk, sign in, report one planted hazard, open the tablet. Under 90 seconds, skippable at any point.
// Then Tess asks for a hand with the tower crane: one real lift, or 'Later'.
// Starts on 'boot:play' when state.onboarded is false, for a new game and for Continue alike (or with ?onboard=1); never in free walk. The lesson you are in is saved
// (state.gate = { step, signed: day }), so closing the game half way brings you back to it. Afterwards a card offers the next job until it is taken or put away. Emits 'onboarding:step' { id, index } and 'onboarding:done' { skipped, seconds }.
// The gate set piece is always there: interact 'gate-signin', deficiency 'gate-nails', npc 'firstaid-omar' (spawned here only when characters/crew.js has not).
// sim.onboarding.start() / .skip() / .active / .step
import * as THREE from '../../vendor/three.js';
import { SITE, GRADE, ROLES } from '../config.js';
import { locate } from './inspect_rules.js';

const DESK = [71.55, 69.3], OMAR = [72.6, 68.9], BOARDS = [68.85, 64.9], OPENING = [69.05, GRADE, 70.9], TABLE = [69.7, GRADE, 69.4]; // the way in goes through the middle of the gate first, then along the table
export const DEFICIENCIES = [{
  id: 'gate-nails', title: 'Boards with nails sticking up on the walkway', kind: 'hazard', category: 'housekeeping', severity: 2, trade: 'labour', roles: Object.keys(ROLES), at: [BOARDS[0], GRADE + .15, BOARDS[1]], r: .9,
  look: 'Three lengths of stripped 2x4 lying across the path between the gate and the site offices.',
  answers: [{ t: 'Nails are pointing up where people walk', ok: true }, { t: 'The lumber is the wrong grade for formwork' }, { t: 'Lumber must be stacked on dunnage off wet ground' }],
  action: 'observation', why: 'A nail goes through a boot sole in one step. This is the only path from the gate, so all 214 people walk over it twice a day.', fix: 'Pull the nails or bend them flat, move the boards to the wood bin, and thank whoever does it. Labour can do it in two minutes.',
}];

// ---- what goes on, and what does not
const KIT = [
  { id: 'hat', name: 'Hard hat', ok: 'No cracks, straps in good order.', y: 30 }, { id: 'glasses', name: 'Safety glasses', ok: 'Side shields, clean enough to see through.', y: 60 }, { id: 'vest', name: 'Hi-vis vest', ok: 'Done up. A truck driver sees the stripes, not you.', y: 135 }, { id: 'gloves', name: 'Gloves', ok: 'Cut resistant. In your pocket until you handle something.', y: 196 },
  { id: 'boots', name: 'Safety boots', ok: { ca: 'Green triangle patch: steel toe and a sole a nail cannot get through.', us: 'ASTM F2413 on the tongue label: the toe is protected.' }, y: 312 },
];
const WRONG = [{ id: 'cap', name: 'Ball cap', no: 'Keeps the sun off. Stops nothing that falls.' }, { id: 'shades', name: 'Sunglasses', no: 'Not impact rated, and it is dark on Level 3.' }, { id: 'runners', name: 'Running shoes', no: 'One nail and you are my first patient of the day.' }];
const TRAY = ['cap', 'vest', 'shades', 'boots', 'hat', 'runners', 'glasses', 'gloves'];
const S = 'fill="none" stroke="#15181a" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"', Y = '#ffe100';
const ART = { // each 60 x 48, same pen as the drawings
  hat: `<path d="M12 31c0-13 8-21 18-21s18 8 18 21z" fill="#fff"/><path d="M12 31c0-13 8-21 18-21s18 8 18 21M26 11V8h8v3M23 30V17M37 30V17M7 31.5h46c0 4-6 6-12 6H16c-5 0-9-2-9-6z"/>`,
  glasses: `<path d="M7 18l5-3h36l5 3v6M13 18h15v7c0 4-3 7-7.5 7S13 29 13 25zM32 18h15v7c0 4-3 7-7.5 7S32 29 32 25zM28 20h4"/>`,
  vest: `<path d="M20 6l-8 7 3 11v18h30V24l3-11-8-7-10 13z" fill="${Y}"/><path d="M30 19v23M15 28h30M15 35h30"/>`,
  gloves: `<path d="M9 42V28l-5-6c-1-3 2-5 4-3l4 4V11c0-3 4-3 4 0v-3c0-3 4-3 4 0v3c0-3 4-3 4 0v5c0-3 4-2 4 0v14l-2 12zM9 36h17"/><path d="M34 42V28l-2-9c0-3 3-4 4-1l2 5V11c0-3 4-3 4 0v-3c0-3 4-3 4 0v3c0-3 4-3 4 0v5c0-3 4-2 4 0v14l-2 12zM34 36h17"/>`,
  boots: `<path d="M16 6h15v17l17 7c3 1 4 4 4 8H16z" fill="#c79a5b"/><path d="M16 6h15v17l17 7c3 1 4 4 4 8v4H14v-4h38M16 38V6M31 12h-6M31 17h-6M34 24l-4 4"/><path d="M19 13l4 7h-8z" fill="#1a8a4c" stroke-width="1.5"/>`,
  cap: `<path d="M12 30c0-13 8-19 18-19s17 7 17 17c6 0 10 3 11 6-10 0-14-3-24-3-9 0-15 2-22-1zM30 11c-3 6-4 12-3 19"/>`,
  shades: `<path d="M8 18h44M10 18c0 9 2 13 9 13s9-4 9-13zM32 18c0 9 2 13 9 13s9-4 9-13z" fill="#15181a"/>`,
  runners: `<path d="M8 20c4 3 9 3 13 0l14 10c6 1 15 0 16 8H8z"/><path d="M8 34h43M22 25l5-4M27 28l4-4"/>`,
};
const pic = (id) => `<svg viewBox="0 0 60 48" aria-hidden="true"><g ${S}>${ART[id]}</g></svg>`.replace(/\.500/g, '.5');
// You, front elevation. Groups named p-<id> are hidden until you put them on
const FIGURE = `<svg viewBox="0 0 170 340" aria-hidden="true"><g ${S}>
<path d="M66 150l-4 84-4 76h20l8-74 8 74h20l-4-76-4-84z" fill="#c9d2da"/><path d="M58 310c-9 3-13 7-13 13h33v-13zM114 310c9 3 13 7 13 13H94v-13z" fill="#fff"/>
<path d="M70 86c-14 2-22 8-24 20l-9 60 -3 26 12 2 4-24 10-34v26h52v-26l10 34 4 24 12-2-3-26-9-60c-2-12-10-18-24-20l-16 8z" fill="#fff"/><path d="M34 192c-3 8-2 14 1 17 4 3 9 1 11-15M138 192c3 8 2 14-1 17-4 3-9 1-11-15" fill="#fff"/>
<path d="M78 74v14l8 6 8-6V74" fill="#fff"/><path d="M66 46c0-16 8-25 20-25s20 9 20 25c0 20-9 33-20 33S66 66 66 46z" fill="#fff"/><path d="M66 44c0-18 8-26 20-26s20 8 20 26c-2-9-5-12-8-13-8 3-18 2-24 0-4 2-7 5-8 13z" fill="#15181a" class="hair"/><path d="M80 63c4 3 8 3 12 0M78 48v1M94 48v1"/>
<g class="p-boots"><path d="M57 288h22v34H42c0-9 5-12 15-15zM115 288H93v34h37c0-9-5-12-15-15z" fill="#c79a5b"/><path d="M42 322h37M93 322h37M61 295h18M61 302h18M93 295h18M93 302h18"/><path d="M50 311l3.5 6h-7z" fill="#1a8a4c" stroke-width="1.2"/></g>
<g class="p-vest"><path d="M70 85l-14 8 4 38v34h52v-34l4-38-14-8-16 28z" fill="${Y}"/><path d="M60 134h52v9H60zM60 150h52v8H60zM68 87l3 46h8l-6-45M104 87l-3 46h-8l6-45" fill="#d8dcdc" stroke-width="1.6"/><path d="M86 113v52"/></g>
<g class="p-gloves"><path d="M33 184l14 2-2 14c-2 11-12 14-14 7-2-5-1-13 2-23zM139 184l-14 2 2 14c2 11 12 14 14 7 2-5 1-13-2-23z" fill="#d7561f"/></g>
<g class="p-glasses"><path d="M66 42h40M69 43h15v6c0 4-3 6-7.5 6S69 53 69 49zM88 43h15v6c0 4-3 6-7.5 6S88 53 88 49z" fill="#cfe6f2"/></g>
<g class="p-hat"><path d="M60 33c0-17 11-26 26-26s26 9 26 26z" fill="#fff"/><path d="M60 33c0-17 11-26 26-26s26 9 26 26M81 8V4h10v4M75 32V14M97 32V14"/><path d="M53 33.5h66c0 4-8 6.5-16 6.5H69c-8 0-16-2.5-16-6.5z" fill="#fff"/></g>
</g></svg>`.replace(/\.500/g, '.5');

const CSS = `
.pp{position:relative;display:grid;grid-template-columns:minmax(118px,.8fr) 1fr;gap:0 6px;border:2px solid var(--ink)}.pp-fig{display:grid;place-items:end center;padding:8px 0 0 4px}.pp-fig svg{height:min(33vh,300px);width:auto;max-width:100%;display:block}
.pp-lead{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;fill:none;stroke:var(--ink);stroke-width:1.3}.pp-lead circle{fill:var(--ink)}
.pp-cap{grid-column:1/-1;border-top:2px solid var(--ink);display:flex;align-items:center;gap:9px;padding:5px 9px;font-size:14.5px;line-height:1.1}.pp-cap i{width:25px;height:25px;border:2px solid var(--ink);border-radius:50%;display:grid;place-items:center;font:700 16px/1 var(--head)}.pp-cap b{font:700 19px/1 var(--head);flex:1}.pp-cap span{color:var(--ink-2)}
.pp-fig [class^=p-]{opacity:0;transform:translateY(-16px);transition:transform .28s cubic-bezier(.3,1.5,.5,1),opacity .12s}.pp-fig .on{opacity:1!important;transform:none!important}.pp-fig .hathair .hair{opacity:0}
.pp-list{list-style:none;margin:0;padding:6px 8px 6px 0;display:grid;grid-auto-rows:1fr;background:var(--paper)}.pp-list li{display:grid;grid-template-columns:26px 1fr;gap:8px;padding:3px 0;align-items:center;line-height:1.2;font-size:14.5px;color:var(--ink-2)}.pp-list b{display:block;font:700 19px/1.05 var(--head);color:var(--ink)}.pp-list i{width:26px;height:26px;border:2px solid var(--ink);border-radius:50%;display:grid;place-items:center;font:700 15px/1 var(--head);font-style:normal;color:var(--ink);background:var(--paper)}.pp-list .on i{background:var(--green);border-color:var(--green);color:#fff}
.pp-tray{-webkit-text-size-adjust:calc(100%*min(var(--ts,1),1.1));text-size-adjust:calc(100%*min(var(--ts,1),1.1));display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-top:10px}.pp-tray button{border:2px solid var(--ink);border-radius:5px;min-height:74px;background:#fff;display:grid;justify-items:center;align-content:center;gap:2px;font:600 13.5px/1.1 var(--body);padding:4px 2px 6px}.pp-tray button:active{background:var(--hl)}.pp-tray svg{width:52px;height:42px;display:block}.pp-tray .gone{opacity:.16;border-style:dashed}.pp-tray .no{border-color:var(--red);color:var(--red);animation:pp-no .3s}@keyframes pp-no{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.pp-say{margin:10px 0 2px!important;min-height:4.05em;font-weight:600;font-size:16.5px;line-height:1.35}.pp-say.no{color:var(--red)}
.modal.pp-m{width:min(560px,100%)}.pp-m .modal-body{padding-top:8px}
@media (orientation:landscape) and (max-height:560px){.modal.pp-m{width:min(800px,100%)}.pp-m .modal-head{padding-top:8px}.pp-m .modal-body{display:grid;grid-template-columns:1fr .92fr;gap:0 14px;align-content:start}.pp{grid-row:1/3}.pp-tray{margin-top:0;align-content:start}.pp-say{grid-column:2;margin:6px 0 0!important}.pp-fig svg{height:min(43vh,250px)}.pp-m .modal-actions{padding:6px 18px 10px}.pp-m .modal-body{padding-bottom:4px}.pp-m .modal-actions .btn-quiet{min-height:36px}.pp-list b{font-size:18px}.pp-tray button{min-height:62px}.pp-tray svg{width:46px;height:36px}}
@media (min-width:1000px) and (min-height:600px){.modal.pp-m{width:620px}.pp-list li{font-size:16px}.pp-list b{font-size:21px}.pp-tray button{font-size:15px;min-height:86px}}
.sg table{width:100%;border-collapse:collapse;border:2px solid var(--ink)}.sg td,.sg th{border:1px solid var(--ink);padding:7px 8px;text-align:left;font-size:15px;line-height:1.2}.sg th{font-weight:700;background:var(--sheet)}.sg .you td{background:var(--hl);font-weight:700;height:44px}.sg .you .s{font:700 22px/1 var(--head);color:var(--blue)}
`;

export default {
  id: 'onboarding',
  init(sim) {
    const ui = sim.ui, { h } = ui, me = this, _d = new THREE.Vector3(), _c = new THREE.Vector3(SITE.towerCrane.x, 34, SITE.towerCrane.z); document.head.append(h('style', { id: 'css-onboarding', text: CSS }));
    const run = { on: false, i: -1, t: 0, t0: 0, hold: 0 }; let set = null, boards = null, card0 = null, offer = null; const gate = (patch) => sim.state.set('gate', { ...(sim.state.get('gate') || {}), ...patch }), signed = () => sim.state.get('gate.signed') === sim.time.day, lefty = () => !!sim.state.get('settings.leftHanded');
    const floor = (x, z) => { const g = sim.physics.ray({ x, y: 3, z }, { x: 0, y: -1, z: 0 }, 5); return g ? g.point.y : GRADE; };

    // ---- the desk at the gate, and the boards nobody has picked up
    function build() {
      if (set) return; const k = new sim.Kit(sim, { zone: 'site', chunk: [Infinity, Infinity], rand: sim.rng('gate') }), y = floor(...DESK); const has = (n) => sim.props.has(n);
      k.push(DESK[0], y, DESK[1], -Math.PI / 2 - .12); if (has('folding-table')) k.prop('folding-table', 0, 0, 0); else { k.box('plastic', 0, .7, 0, 1.5, .04, .7, { color: '#e8eaea' }); for (const a of [-.65, .65]) for (const b of [-.28, .28]) k.box('metal', a, 0, b, .03, .7, .03, { color: '#8a9094' }); k.collider(0, 0, 0, 1.5, .74, .7); }
      const T = .745; k.box('paint', -.34, T, .06, .27, .012, .38, { color: '#7a4a2a', ry: .08 }); k.sign({ key: 'gate-sheet', px: 900, custom: sheetArt }, -.34, T + .0145, .06, .23, .33, { rx: -Math.PI / 2, ry: .08 }); k.box('steelGrey', -.34 + .013, T + .012, -.11, .1, .018, .03, { ry: .08 }); k.pipe('plastic', [-.15, T + .006, .16], [-.11, T + .006, .02], .005, { color: '#1d57cf' });
      k.box('plastic', .4, T, -.05, .42, .3, .2, { color: '#f2f4f2' }); k.sign({ custom: cross, key: 'gate-cross', px: 500 }, .4, T + .16, .052, .2, .2); k.box('plastic', .4, T + .3, -.05, .14, .03, .03, { color: '#30363a' });
      k.pop(); const g = k.finish(); set = new THREE.Group(); set.add(g.detail, g.shell); sim.scene.add(set);
      if (!sim.state.get('found.gate-nails')) {
        const b = new sim.Kit(sim, { noPhysics: true, rand: sim.rng('boards') }), by = floor(...BOARDS);
        for (const [x, z, len, ry, lift, n] of [[0, 0, 2.3, .12, 0, 6], [.16, .3, 1.7, -.34, .04, 4], [-.3, -.34, 1.95, .5, 0, 5]]) b.at(BOARDS[0] + x, by + lift, BOARDS[1] + z, ry, (q) => { q.box('lumber', 0, 0, 0, len, .038, .089, { color: '#e2c79c', rz: lift ? .02 : 0 }); q.box('concrete', len * .2, .0385, 0, len * .24, .002, .07); for (let i = 0; i < n; i++) { const a = -len / 2 + .12 + (len - .24) * i / (n - 1), t = (b.rand() - .5) * .5; q.pipe('galv', [a, .03, (i % 2 ? .02 : -.02)], [a + t * .03, .03 + .072, (i % 2 ? .02 : -.02) + t * .02], .0034, { seg: 5, cast: true }); } });
        boards = b.group(); sim.scene.add(boards);
      }
      if (!sim.npc.get('firstaid-omar')) sim.npc.spawn({ id: 'firstaid-omar', name: 'Omar Reyes', trade: 'gc', role: 'First aid and gate', at: [OMAR[0], floor(...OMAR), OMAR[1]], yaw: 90, anim: 'idle', look: { hat: '#1fa257', vest: 'lime', gender: 'm', skin: 3, beard: 1, age: 44, outfit: 'longsleeve' } });
    }
    const sheetArt = (g, w, H) => { g.fillStyle = '#fdfdfb'; g.fillRect(0, 0, w, H); g.fillStyle = '#15181a'; g.font = `700 ${H * .07}px "Barlow Condensed", Arial`; g.fillText('Daily sign-in', w * .06, H * .09); g.strokeStyle = '#15181a'; g.lineWidth = 1; for (let i = 0; i < 13; i++) { g.beginPath(); g.moveTo(w * .06, H * (.14 + i * .066)); g.lineTo(w * .94, H * (.14 + i * .066)); g.stroke(); } g.strokeStyle = '#1d57cf'; g.lineWidth = 1.6; const r = sim.rng('ink'); for (let i = 0; i < 8; i++) { g.beginPath(); let x = w * .1; const y = H * (.185 + i * .066); g.moveTo(x, y); while (x < w * (.36 + r() * .16)) { x += w * .02; g.lineTo(x, y + (r() - .5) * H * .035); } g.stroke(); } };
    const cross = (g, w, H) => { g.fillStyle = '#1a8a4c'; g.fillRect(0, 0, w, H); g.fillStyle = '#fff'; g.fillRect(w * .4, H * .16, w * .2, H * .68); g.fillRect(w * .16, H * .4, w * .68, H * .2); };
    for (const d of DEFICIENCIES) if (!sim.inspect.get(d.id)) sim.inspect.add({ zone: 'site', ...d });
    sim.interact.add({ id: 'gate-signin', at: [DESK[0], GRADE + .85, DESK[1]], r: 2.9, fov: .5, get label() { return signed() ? 'Read the sign-in sheet' : 'Sign in'; }, icon: 'pencil', get priority() { return signed() ? -.4 : .8; }, use: () => signIn(),
      when: () => { const s = sim.missions?.impl?.active?.step; return !!set && !(s?.type === 'talk' && s.npc === 'firstaid-omar'); } }); // sent to talk to Omar, you talk to Omar

    const who = () => sim.state.get('name') || 'You', role = () => ROLES[sim.state.get('role')]?.name || 'Visitor';
    function signIn() {
      const m = Math.floor(sim.time.minutes), t = (x) => String(x / 60 | 0).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'), sig = h('td', { class: 's' }, signed() ? who() : '');
      const dlg = ui.modal({ title: 'Daily sign-in', kicker: 'Pedestrian gate, ' + new Date(Date.UTC(2026, 9, 5 + sim.time.day)).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }), class: 'sg', body: [h('table', null, h('tr', null, ['Time', 'Name', 'Company', 'Sign'].map((x) => h('th', null, x))), [['06:41', 'T. Boudreau', 'Highline Crane', 'Tess B'], ['06:44', 'K. Mensah', 'Ironleaf', 'K.M.'], ['06:52', 'B. Achterberg', 'Northfork', 'Ben A']].map((r) => h('tr', null, r.map((x, i) => h('td', { class: i === 3 ? 's' : null, style: i === 3 ? { font: '600 18px/1 var(--head)', color: 'var(--blue)' } : null }, x)))), h('tr', { class: 'you' }, h('td', null, t(m)), h('td', null, who()), h('td', null, 'Kestrel Vale'), sig))],
        actions: [signed() ? { label: 'Close', kind: 'primary' } : { label: 'Sign here', kind: 'go', icon: 'pencil', keep: true, onClick: () => { if (signed()) return; gate({ signed: sim.time.day }); sig.textContent = who(); sim.audio.play('paper'); setTimeout(() => dlg.close(true), 520); } }] });
    }

    // ---- getting dressed
    function dress() {
      const on = new Set(), region = sim.state.get('settings.region') === 'us' ? 'us' : 'ca', fig = h('div', { html: FIGURE }), say = h('p', { class: 'pp-say', 'aria-live': 'polite' }, `Morning${sim.state.get('name') ? ', ' + sim.state.get('name') : ''}. I am Omar, first aid and gate. Five things on before you step in. Take them off the rack.`);
      const lead = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); lead.setAttribute('class', 'pp-lead'); fig.className = 'pp-fig';
      const list = h('ol', { class: 'pp-list' }, KIT.map((k, i) => h('li', { data: { k: k.id } }, h('i', null, i + 1), h('div', null, h('b', null, k.name))))), wear = (k) => { on.add(k.id); fig.querySelector('.p-' + k.id).classList.add('on'); if (k.id === 'hat') fig.firstChild.classList.add('hathair'); const li = list.querySelector(`[data-k="${k.id}"]`); li.classList.add('on'); li.firstChild.replaceChildren(ui.icon('check', 15)); };
      const tray = h('div', { class: 'pp-tray' }, TRAY.map((id) => { const good = KIT.find((k) => k.id === id), bad = WRONG.find((k) => k.id === id); const b = h('button', { type: 'button', data: { k: id }, html: pic(id), onClick: () => { if (on.has(id)) return; b.classList.remove('no'); void b.offsetWidth; say.classList.toggle('no', !!bad); if (bad) { b.classList.add('no'); say.textContent = bad.no; sim.audio.play('ui-bad'); return; } wear(good); b.classList.add('gone'); say.textContent = typeof good.ok === 'string' ? good.ok : good.ok[region]; sim.audio.play('ui-good'); if (on.size === KIT.length) ready(); } }); b.append((good || bad).name); return b; }));
      const m = ui.modal({ title: 'Dress for the site', kicker: 'Omar Reyes, first aid and gate', class: 'pp-m', dismiss: false, body: [h('div', { class: 'pp' }, lead, fig, list, h('div', { class: 'pp-cap' }, h('i', null, '1'), h('b', null, 'You, front elevation'), h('span', null, 'Full size'))), tray, say], actions: [{ label: 'Skip orientation', kind: 'quiet', onClick: () => { finish(true); } }] });
      // keynote leaders from each number to the place it goes
      const HOOK = { hat: [112, 26], glasses: [103, 46], vest: [112, 125], gloves: [140, 200], boots: [112, 300] }, leaders = () => { const b = lead.getBoundingClientRect(), s = fig.firstChild.getBoundingClientRect(), k = Math.min(s.width / 170, s.height / 340); if (!b.width) return; const ox = s.left + s.width / 2 - 85 * k - b.left, oy = s.bottom - 340 * k - b.top; lead.innerHTML = KIT.map((q) => { const c = list.querySelector(`[data-k="${q.id}"] i`).getBoundingClientRect(), x = c.left - b.left - 1, y = c.top + c.height / 2 - b.top, [hx, hy] = HOOK[q.id]; const X = ox + hx * k, Yy = oy + hy * k; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}h-12L${X.toFixed(1)} ${Yy.toFixed(1)}"/><circle cx="${X.toFixed(1)}" cy="${Yy.toFixed(1)}" r="2.6"/>`; }).join(''); }; const watch = new ResizeObserver(leaders); watch.observe(list); watch.observe(fig); m.promise.then(() => watch.disconnect());
      const ready = () => { say.textContent = 'That is a person I will not see in my first aid room today. In you come.'; tray.replaceChildren(h('div', { style: { gridColumn: '1/-1', display: 'grid', placeItems: 'center', minHeight: '120px' } }, ui.stamp('Fit for site', 'green', { sub: 'Gate, 6 Oct 2026', tilt: -5 }))); m.actions.replaceChildren(h('button', { class: 'btn btn-go', type: 'button', style: { flex: 1 }, onClick: () => { sim.state.set('ppe', true); m.close(); next(); } }, 'Walk in')); m.actions.firstChild.focus({ preventScroll: true }); };
      return m;
    }

    // ---- lessons out on the ground. check() is asked every frame
    const mouse = () => matchMedia('(pointer:fine)').matches, facing = (v, deg) => { _d.copy(v).sub(sim.camera.position).normalize(); return _d.dot(sim.player.forward) > Math.cos(deg * Math.PI / 180); };
    const CRANE = 'tower-crane', LIFTS = ['test-block-down', 'first-pick', 'signals'], lift = () => LIFTS.find((id) => sim.machines.get(CRANE)?.tasks?.some((t) => t.id === id));
    const STEPS = [
      { id: 'look', say: 'Look around first, always. Find the tower crane, up and to your left.', sub: () => (mouse() ? 'Drag with the mouse or use the arrow keys.' : `Drag anywhere on the ${lefty() ? 'left' : 'right'} side of the screen.`), hint: 'look', lock: ['use', 'inspect', 'tablet', 'jump', 'crouch', 'torch'], check: (dt) => { run.hold = facing(_c, 17) ? run.hold + dt : 0; return run.hold > .3; }, did: 'There she is. Never stand under what she is carrying.' },
      { id: 'walk', say: 'Now come in through the gate and over to my table.', sub: () => (mouse() ? 'W A S D to walk. Shift to hurry.' : `Put your ${lefty() ? 'right' : 'left'} thumb down and push. Push further to hurry.`), hint: 'move', goal: { text: 'Walk to Omar\u2019s table', at: () => (sim.player.pos.z > 71.3 ? OPENING : TABLE), r: .8 }, lock: ['use', 'inspect', 'tablet', 'jump', 'crouch', 'torch'], check: () => Math.hypot(sim.player.pos.x - TABLE[0], sim.player.pos.z - TABLE[2]) < 1.3 && sim.player.pos.z < 71, did: 'Good. Eyes up when you walk, phone down.' },
      { id: 'use', say: 'Sign the sheet. If the alarm goes, this is how I know who to look for.', live: () => sim.interact.current?.id === 'gate-signin', sub: () => (run.live ? 'Now tap the yellow button.' : 'Go up to the table. The big button turns yellow when you can use something.'), hint: 'use', goal: { text: 'Sign in at the table', at: [DESK[0], GRADE + .8, DESK[1]], r: .5, lift: .45, interact: 'gate-signin' }, lock: ['inspect', 'tablet', 'jump', 'crouch', 'torch'], begin: () => gate({ signed: 0 }), check: () => signed() && !ui.blocking, did: 'You are on the count now.' },
      { id: 'inspect', say: 'Now earn your hat. Something on the path to the offices will put a person in my first aid room.', when: () => !sim.state.get('found.gate-nails'), live: () => Math.hypot(sim.player.pos.x - BOARDS[0], sim.player.pos.z - BOARDS[1]) < 3.6, sub: () => (run.live ? 'Look down at the boards, tap Inspect, then tap the boards.' : 'Walk up the path to the yellow marker.'), hint: () => (run.live ? 'inspect' : null), goal: { text: 'Find what is wrong on the path', at: [BOARDS[0], GRADE + .1, BOARDS[1]], r: 1.2, lift: .3 }, lock: ['tablet', 'jump', 'crouch', 'torch'], check: () => !!run.found && !ui.blocking, did: 'That is the whole job, right there. See it, say it, get it fixed.' },
      { id: 'tablet', say: 'Last thing. The office is in your pocket: drawings, schedule, map, messages.', sub: 'Open the tablet, have a look, then close it.', hint: 'tablet', lock: [], when: () => ui.apps.list().length > 0, begin: () => { run.opened = false; }, check: () => run.opened && !ui.openApp && !ui.blocking, did: null },
      // Something to hold on to before the paperwork: the test block, from the seat of the tower crane. LIFTS: the first one this crane knows is used
      { id: 'crane', who: 'Tess Boudreau, on the radio', say: 'Walt has the test block ready under the hook. Come up and bring it down for me.', sub: 'You sit in the cab, the radio talks you through it. About two minutes.', lock: [], when: () => { const m = sim.machines.get(CRANE); if (!m || !sim.machines.impl || !lift()) return false; try { return !m.blocked?.(sim); } catch { return false; } }, begin: () => { run.lift = 'asked'; run.lifted = false; }, action: { label: 'Take the crane', onClick: () => goUp() }, skip: { label: 'Later', onClick: () => { run.lift = null; next(); } }, check: () => run.lift === 'back' && !ui.blocking, did: () => (run.lifted ? 'That is what 214 people wait for every morning.' : 'It looks easy from down here. The seat is yours whenever you want it.'), wait: 3.4 },
    ];
    function next() {
      ui.hud.highlight(null); run.i++; run.t = 0; run.hold = 0; while (STEPS[run.i]?.when && !STEPS[run.i].when()) run.i++; const s = STEPS[run.i]; if (!s) return finish(false); gate({ step: s.id });
      s.begin?.(); run.live = !!s.live?.(); ui.hud.lock(s.lock); sim.objective = null; ui.hud.objective(s.goal ? { ...s.goal } : null); card(s); ui.hud.highlight(val(s.hint)); speak(s.say); sim.bus.emit('onboarding:step', { id: s.id, index: run.i });
    }
    const val = (x) => (typeof x === 'function' ? x() : x) || null;
    const speak = (t) => { const n = sim.npc.get('firstaid-omar'); if (n?.person) { n.person.talk = Math.min(5, t.length / 15); sim.audio.play('voice', { at: n.person.pos, vol: .5 }); } };
    const card = (s) => { card0 = ui.hud.tip(s.say, { who: s.who || 'Omar', steps: [run.i, STEPS.length], sub: val(s.sub), action: s.action, skip: s.skip || { label: 'Skip', onClick: () => finish(true) } }); };
    function passed(s) { if (sim.inspect.impl?.up) sim.inspect.impl.lower(); const did = val(s.did); run.wait = did ? s.wait || 1.7 : .1; ui.hud.highlight(null); ui.hud.objective(null); sim.audio.play('ui-good'); if (did) { if (!s.who) speak(did); ui.hud.tip(did, { who: s.who || 'Omar', done: true, steps: [run.i + 1, STEPS.length] }); } }
    // Up to the cab and back to where you stood. A first try costs nothing: the five numbers are put back as they were
    function goUp() { if (run.lift !== 'asked') return; run.lift = 'up'; const p = sim.player; run.back = [p.pos.x, p.pos.y + .03, p.pos.z, p.yaw]; run.kpi = { ...sim.state.get('kpi') }; ui.hud.tip(null); ui.fade(() => { if (!run.on || !sim.machines.impl.enter(CRANE, lift())) run.lift = 'back'; }, 'Up to the cab'); }
    sim.bus.on('machine:task', (e) => { if (run.lift === 'up' && e.machine === CRANE) run.lifted = true; });
    sim.bus.on('machine:exit', () => { if (run.lift !== 'up') return; run.lift = 'back'; if (run.kpi) sim.state.set('kpi', run.kpi); run.kpi = null; sim.player.teleport(...run.back); sim.zones.update(0); });

    // The next job stays on offer until it is taken or put away. Other messages may push the card aside for a while
    const nextJob = () => { const M = sim.missions?.impl, a = M?.active; return M && !(a && !a.daily) && sim.playMode !== 'walk' ? M.next?.() : null; };
    function waits(m) { const n = sim.npc.get(m.giver), w = sim.missions.impl.who?.(m.giver), L = n && !n.gone && n.pos ? locate(n.pos.x, n.pos.y, n.pos.z) : null; return w ? `${w.name} is waiting ${!L ? 'for you' : L.code === 'site' ? 'at the ' + (L.area || 'gate') : 'on ' + L.level}.` : 'The next job is ready when you are.'; }
    function offerJob(text, who) { const m = nextJob(); if (!m) { if (text) ui.hud.tip(text, { who, ms: 6500 }); return; } offer = { m, text: [text, waits(m)].filter(Boolean).join(' '), who, t: 0 }; showOffer(); }
    function showOffer() { const o = offer, drop = () => { offer = null; ui.hud.tip(null); }; o.tip = ui.hud.tip(o.text, { who: o.who, skip: { label: 'Not now', onClick: drop }, action: { label: 'Start: ' + o.m.title, onClick: () => { drop(); sim.missions.impl.start(o.m.id); } } }); }
    function minding(dt) { if (!offer || (offer.t += dt) < .4) return; offer.t = 0; const up = offer.tip?.el?.isConnected; if (nextJob() !== offer.m) { if (up) ui.hud.tip(null); offer = null; } else if (!up && !ui.blocking && !sim.machines.active && !document.querySelector('.hud-tip')) showOffer(); }

    function start() {
      if (run.on) return; build(); offer = null; Object.assign(run, { on: true, i: -1, wait: 0, lift: null, found: !!sim.state.get('found.gate-nails'), t0: sim.elapsed, prev: sim.objective || null }); const n = sim.npc.get('firstaid-omar'); if (n && Math.hypot(n.pos.x - OMAR[0], n.pos.z - OMAR[1]) > 7) { run.home = { at: n.pos.clone(), yaw: n.yaw, path: n.path }; n.path = null; n.pos.set(OMAR[0], floor(...OMAR), OMAR[1]); n.yaw = 90; n.settled = false; }
      const at = sim.state.get('ppe') && !sim.params.get('onboard') ? STEPS.findIndex((s) => s.id === sim.state.get('gate.step')) : -1; // already dressed: carry on with the lesson you were in
      if (at < 2) sim.player.teleport(SITE.pedGate.x + .05, floor(SITE.pedGate.x, SITE.pedGate.z + 3) + .05, SITE.pedGate.z + 3.1, 0, 0); else if (Math.hypot(sim.player.pos.x - TABLE[0], sim.player.pos.z - TABLE[2]) > 12) sim.player.teleport(TABLE[0], floor(TABLE[0], TABLE[2]) + .05, TABLE[2], 0, 0); sim.zones.update(0);
      if (at >= 0) { run.i = at - 1; next(); return; } ui.hud.lock(['use', 'inspect', 'tablet', 'jump', 'crouch', 'torch', 'kpi']); dress();
    }
    function finish(skipped) {
      if (!run.on) return; run.on = false; run.lift = null; const s = Math.round(sim.elapsed - run.t0); sim.state.set('onboarded', true); sim.state.set('ppe', true); gate({ step: null }); ui.hud.highlight(null); ui.hud.lock(null); ui.hud.objective(run.prev); ui.hud.tip(null); if (run.home) { const n = sim.npc.get('firstaid-omar'), H = run.home; run.home = null; if (n) sim.npc.impl?.walkTo(n.id, [H.at.x, H.at.y, H.at.z], n.anim, () => { n.path = H.path; }); }
      if (skipped && sim.player.pos.z > 71.5) sim.player.teleport(SITE.spawn.x, GRADE + .1, SITE.spawn.z, SITE.spawn.yaw * Math.PI / 180);
      const o = skipped ? 'Straight to work, then. Your tablet has everything I would have shown you.' : 'You are good to go.'; if (!skipped) speak(o); offerJob(o, 'Omar'); sim.bus.emit('onboarding:done', { skipped: !!skipped, seconds: s });
    }

    // Reporting works through the inspection system. Until that is installed, ask the question here
    const reported = (id) => { if (id !== 'gate-nails') return; run.found = true; if (boards) { const b = boards; boards = null; setTimeout(() => { sim.scene.remove(b); b.traverse((m) => m.geometry?.dispose()); }, run.on ? 9000 : 20000); } };
    sim.bus.on('inspect:found', (e) => reported(e?.id)); sim.bus.on('app:open', () => { run.opened = true; });
    sim.bus.on('inspect:up', () => { if (run.on && STEPS[run.i]?.id === 'inspect' && Math.hypot(sim.player.pos.x - BOARDS[0], sim.player.pos.z - BOARDS[1]) < 5) run.ease = .8; }); // the camera opens on the boards, not on the horizon above them
    sim.bus.on('input:inspect', async () => {
      if (sim.inspect.impl || !run.on || STEPS[run.i]?.id !== 'inspect' || ui.blocking) return; const d = DEFICIENCIES[0]; _d.set(...d.at); if (sim.player.pos.distanceTo(_d) > 4.5 || !facing(_d, 28)) { ui.toast('Get closer and look straight at it.', { icon: 'camera' }); return; }
      sim.audio.play('camera'); const a = await ui.choice({ title: 'What is wrong here?', text: d.look, options: [d.answers[1], d.answers[0], d.answers[2]].map((x) => ({ label: x.t, value: x })) }); if (!a) return; if (!a.ok) { ui.toast('Look again. What would hurt you if you walked straight over it?', { kind: 'warn' }); return; } await ui.modal({ title: d.title, body: [h('p', null, d.why), h('p', null, h('b', null, 'What to do: '), d.fix)], actions: [{ label: 'Report it', kind: 'go' }] }).promise; sim.state.update('found', (f) => ({ ...(f || {}), [d.id]: { t: Math.floor(sim.time.minutes), score: 100, correct: true, action: d.action, trade: d.trade } })); sim.bus.emit('inspect:found', { id: d.id, correct: true, score: 100 });
    });
    // Coming straight in without the title, the ground has only just been made: give physics a few frames before asking how high it is
    let due = 0, back = 0; const fresh = () => !sim.state.get('onboarded'), play = (mode) => { build(); offer = null; if (sim.params.get('onboard') || (fresh() && (mode === 'new' || (mode === 'continue' && sim.state.get('role'))))) start(); else if (mode === 'continue') back = 4; };
    sim.bus.on('boot:play', (e) => { if (e?.mode) play(e.mode); else due = 4; });

    me.tick = (dt) => {
      if (due && !--due) play(); if (back && !--back) offerJob('', 'Next job'); minding(dt);
      if (set) { const near = Math.abs(sim.camera.position.x - DESK[0]) < 60 && Math.abs(sim.camera.position.z - DESK[1]) < 60; set.visible = near; if (boards) boards.visible = near; }
      if (!run.on || run.i < 0) return; if (run.wait > 0) { run.wait -= dt; if (run.wait <= 0) next(); return; } const s = STEPS[run.i]; if (!s) return; run.t += dt; if (s.check(dt)) return passed(s);
      if (s.live && s.live() !== run.live) { run.live = !run.live; const p = card0?.el?.querySelector('.sub'); if (p) p.textContent = val(s.sub); ui.hud.highlight(val(s.hint)); }
      if (run.ease > 0 && sim.inspect.impl?.up) { run.ease -= dt; const p = sim.player, y = p.yaw, x = p.pitch, k = Math.min(1, dt * 7); p.lookAt(BOARDS[0], GRADE + .1, BOARDS[1]); const d = Math.atan2(Math.sin(p.yaw - y), Math.cos(p.yaw - y)); p.yaw = y + d * k; p.pitch = x + (p.pitch - x) * k; }
    };
    sim.onboarding = { start, skip: () => finish(true), get active() { return run.on; }, get step() { return STEPS[run.i]?.id || (run.on ? 'dress' : null); }, steps: STEPS.map((s) => s.id), signIn, run };
  },
  update(dt) { this.tick?.(dt); },
};
