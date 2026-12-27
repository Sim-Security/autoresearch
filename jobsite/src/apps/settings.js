// Settings: every control takes effect while you hold it, and says in plain words what it changes.
import { packSave, unpackSave, jobsDone, weigh } from '../systems/cloudsave.js';
import { ROLES } from '../config.js';

const CSS = `
.app-settings{background:var(--sheet)}
.app-settings .st{max-width:1120px;margin:0 auto;padding:12px 12px 28px;display:grid;gap:12px;align-items:start}
.app-settings h2{font:700 26px/1 var(--head);margin:0}.app-settings p{margin:0}
.app-settings button{font-family:inherit}
.app-settings .st-sec{background:var(--paper);border:2px solid var(--ink)}
.app-settings .st-sec>header{padding:12px 14px 11px;border-bottom:2px solid var(--ink);display:flex;justify-content:space-between;align-items:baseline;gap:12px}
.app-settings .st-sec>header span{font-size:15px;color:var(--ink-2);text-align:right}
.app-settings .st-row{padding:12px 14px;border-top:1px solid var(--line);display:grid;gap:10px}
.app-settings header+.st-row{border-top:0}
.app-settings .st-row.line{grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px 16px}
.app-settings .st-l b{display:block;font-weight:700;line-height:1.25}.app-settings .st-l small{display:block;font-size:15px;line-height:1.35;color:var(--ink-2);margin-top:2px}
.app-settings .ui-range input{touch-action:pan-y}
.app-settings .st-btns{display:flex;flex-wrap:wrap;gap:8px}.app-settings .st-btns .btn{flex:1 1 130px;border-radius:4px;padding:10px 12px}
.app-settings .st-red{box-shadow:inset 0 0 0 2px var(--red);background:var(--paper);color:var(--red)}
.app-settings .ui-seg button{padding:6px 4px}
.app-settings .st-spec{border:1px solid var(--line);padding:10px 12px;display:grid;gap:4px;font-size:16px}
.app-settings .st-spec b{font:700 1.45em/1.05 var(--head)}
.app-settings .st-tab{border-collapse:collapse;width:100%;font-size:15px}.app-settings .st-tab td,.app-settings .st-tab th{padding:7px 8px 7px 0;border-top:1px solid var(--line);text-align:left;vertical-align:top;line-height:1.3}.app-settings .st-tab tr:first-child>*{border-top:0}.app-settings .st-tab th{font-weight:500;color:var(--ink-2);width:38%}.app-settings .st-tab td{font-weight:600}
.app-settings .st-phone{display:block;width:100%;max-width:330px;height:auto;margin:0 auto}
.app-settings .st-dl{display:grid;grid-template-columns:repeat(3,1fr);border:1px solid var(--ink)}.app-settings .st-dl div{padding:7px 10px 8px;border-left:1px solid var(--ink)}.app-settings .st-dl div:first-child{border-left:0}.app-settings .st-dl dt{font-size:14px;color:var(--ink-2);line-height:1.2}.app-settings .st-dl dd{margin:0;font:700 24px/1.05 var(--head)}
.app-settings .st-where{display:grid;gap:7px}.app-settings .st-where div{display:grid;grid-template-columns:24px minmax(0,1fr);gap:8px;align-items:start;line-height:1.35}.app-settings .st-where .ico{margin-top:-1px}.app-settings .st-where .yes{color:var(--green)}.app-settings .st-where .no{color:var(--ink-3)}
.st-code{width:100%;min-height:120px;max-height:32vh;border:1.5px solid var(--ink);border-radius:0;padding:10px;font:500 14px/1.4 ui-monospace,Menlo,Consolas,monospace;word-break:break-all;resize:none;background:var(--paper);color:var(--ink);-webkit-user-select:text;user-select:text;display:block}
.st-msg{min-height:24px;margin-top:10px;font-weight:600;line-height:1.35}.st-msg.bad{color:var(--red)}.st-msg.good{color:var(--green)}
.st-code:focus-visible{outline:3px solid var(--blue);outline-offset:0}
@media(min-width:760px){.app-settings .st{grid-template-columns:1fr 1fr;padding:14px 14px 28px}.app-settings .st-col{display:grid;gap:12px;align-content:start}}
@media(max-width:759px){.app-settings .st-col{display:contents}}
`;
const pct = (v) => Math.round(v * 100) + '%';
const QUAL = { auto: 'Picks a level that suits this device', low: 'Softest picture, coolest phone, longest battery', medium: 'Sharper edges and closer shadows', high: 'For recent phones and computers. Uses the most battery' };
const RULES = { ca: [['Duct size', '1000 x 400 mm'], ['Wind', '32 km/h, 6 °C'], ['Money kept back', 'Holdback, 10%'], ['Contracts', 'CCDC forms'], ['Safety law', 'Provincial OHS rules']], us: [['Duct size', '40 x 16 in'], ['Wind', '20 mph, 43 °F'], ['Money kept back', 'Retainage, 10%'], ['Contracts', 'AIA forms'], ['Safety law', 'OSHA rules']] };

function mount(el, { sim, tools }) {
  const { h, icon } = sim.ui, S = (k, d) => sim.state.get('settings.' + k, d), put = (k, v) => sim.state.set('settings.' + k, v), offs = []; let timer = 0;
  const tap = () => sim.audio.play('ui-tap');
  // ---- parts
  const label = (t, sub) => h('div', { class: 'st-l' }, h('b', null, t), sub && h('small', null, sub));
  const line = (t, sub, control) => h('div', { class: 'st-row line' }, label(t, sub), control);
  const block = (t, sub, ...kids) => h('div', { class: 'st-row' }, label(t, sub), ...kids);
  const seg = (name, options, value, fn) => { const box = sim.ui.segmented(options.map(([v, t]) => ({ value: v, label: t })), value, (v) => { tap(); fn(v); }); box.setAttribute('aria-label', name); return box; };
  const sw = (name, on, fn) => sim.ui.toggle(on, (v) => { tap(); fn(v); }, name);
  const range = (name, { min, max, step, value, format }, live, end) => sim.ui.range({ min, max, step, value, format, label: name, onInput: live, onChange: end });
  const btn = (t, fn, kind = 'btn-plain', ic) => h('button', { class: 'btn ' + kind, type: 'button', onClick: fn }, ic && icon(ic, 18), t);
  const sec = (title, side, ...rows) => h('section', { class: 'st-sec' }, h('header', null, h('h2', null, title), side && h('span', null, side)), rows);

  // ---- picture
  const qText = h('small'), live = h('dl', { class: 'st-dl' }), cell = (k, v) => h('div', null, h('dt', null, k), h('dd', null, v));
  const drawLive = () => { const e = sim.engine; live.replaceChildren(...[cell('Running at', { low: 'Low', medium: 'Medium', high: 'High' }[e.qualityName] || 'Medium'), cell('Frames / sec', Math.round(e.fps) || 60), cell('Sharpness', pct(Math.min(1, (e.renderer.getPixelRatio?.() || 1) / Math.min(devicePixelRatio || 1, 2)))), sim.guard?.last && cell('Last time it closed by itself', `${sim.guard.last.place}, after ${sim.guard.last.minutes} min on ${sim.guard.last.tier}`)].filter(Boolean)); qText.textContent = QUAL[S('quality', 'auto')]; };
  const fs = h('div'); const drawFs = () => fs.replaceChildren(sim.ui.canFullscreen ? line('Fill the whole screen', 'Hides the browser bars', sw('Fill the whole screen', sim.ui.isFullscreen, async (v) => { const ok = await sim.ui.fullscreen(v); if (!ok) { sim.ui.toast('This browser keeps its bars. On an iPhone, add the page to your home screen instead.', { kind: 'warn' }); drawFs(); } })) : '');
  const picture = sec('Picture', null, h('div', { class: 'st-row' }, h('div', { class: 'st-l' }, h('b', null, 'Quality'), qText), seg('Quality', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], S('quality', 'auto'), (v) => { put('quality', v); sim.engine.setQuality(v); drawLive(); }), live), fs,
    line('Reduce motion', 'No camera bob, no sliding screens', sw('Reduce motion', S('reducedMotion'), (v) => put('reducedMotion', v))));

  // ---- controls
  const phone = h('div'); const drawPhone = () => {
    const L = !!S('leftHanded'), inv = !!S('invertY'); const thumb = (x, name, sub) => `<circle cx="${x}" cy="92" r="26" fill="none" stroke="#15181a" stroke-width="1.500" stroke-dasharray="4 3"/><circle cx="${x + 7}" cy="85" r="11" fill="#15181a"/><text x="${x}" y="30" text-anchor="middle" font-family="'Barlow Condensed',sans-serif" font-weight="700" font-size="22">${name}</text><text x="${x}" y="47" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="500" font-size="13.500">${sub}</text>`;
    const walk = thumb(L ? 224 : 76, 'Walk', 'anywhere on this side'), look = thumb(L ? 76 : 224, 'Look', inv ? 'push up to look down' : 'push up to look up');
    phone.innerHTML = `<svg class="st-phone" viewBox="0 0 300 138" role="img" aria-label="${L ? 'Right' : 'Left'} thumb walks, ${L ? 'left' : 'right'} thumb looks around" fill="#15181a"><rect x="2" y="2" width="296" height="134" rx="16" fill="#fff" stroke="#15181a" stroke-width="2.500"/><path d="M150 12V126" stroke="#7b8288" stroke-dasharray="10 4 2 4" fill="none"/>${walk}${look}</svg>`;
  };
  const controls = sec('Controls', null, h('div', { class: 'st-row' }, phone), line('Left-handed', 'Swaps the two thumbs', sw('Left-handed', S('leftHanded'), (v) => { put('leftHanded', v); drawPhone(); })),
    block('Look speed', 'How far the view turns when you drag', range('Look speed', { min: .3, max: 2.5, step: .1, value: S('look', 1), format: (v) => v.toFixed(1) + 'x' }, (v) => put('look', v))), line('Flip up and down', 'Push up to look down, like an aircraft', sw('Flip up and down', S('invertY'), (v) => { put('invertY', v); drawPhone(); })));

  // ---- sound
  let before = S('sound', .7) || .7; const volBox = h('div'); const drawVol = () => volBox.replaceChildren(range('Sound', { min: 0, max: 1, step: .05, value: S('sound', .7), format: (v) => (v ? pct(v) : 'Off') }, (v) => put('sound', v), (v) => { if (v) { before = v; sim.audio.unlock(); sim.audio.play('ui-good'); } mute.textContent = v ? 'Mute' : 'Turn on'; }));
  const mute = btn(S('sound', .7) ? 'Mute' : 'Turn on', () => { const v = S('sound', .7) ? 0 : before; put('sound', v); drawVol(); mute.textContent = v ? 'Mute' : 'Turn on'; if (v) { sim.audio.unlock(); sim.audio.play('ui-good'); } });
  drawVol(); const sound = sec('Sound', null, block('Volume', 'Machines, voices, wind and the two-way radio', volBox, h('div', { class: 'st-btns' }, mute, btn('Play a test sound', () => { sim.audio.unlock(); if (!S('sound', .7)) { put('sound', before); drawVol(); mute.textContent = 'Mute'; } sim.audio.play('success'); }, 'btn-plain', 'speaker'))));

  // ---- region
  const rules = h('table', { class: 'st-tab' }); const drawRules = () => rules.replaceChildren(h('tbody', null, RULES[S('region', 'ca') === 'us' ? 'us' : 'ca'].map(([a, b]) => h('tr', null, h('th', { scope: 'row' }, a), h('td', null, b)))));
  const region = sec('Where you build', null, block('Units, contracts and rules', 'Screens that are already open change the next time you open them', seg('Region', [['ca', 'Canada'], ['us', 'United States']], S('region', 'ca'), (v) => { put('region', v); drawRules(); }), rules));

  // ---- reading
  const spec = h('div', { class: 'st-spec' }, h('b', null, 'Level 4 corridor ceiling'), h('span', null, 'The main supply duct, the sanitary drain and the cable tray all want the same 1.2 m.'));
  const reading = sec('Text', null, block('Text size', null, seg('Text size', [['0.9', 'Small'], ['1', 'Normal'], ['1.15', 'Large'], ['1.3', 'Largest']], String(S('textSize', 1)), (v) => { put('textSize', +v); }), spec));

  // ---- save
  const where = h('div', { class: 'st-where' }), undoBox = h('div'); const row = (ok, t) => h('div', null, h('span', { class: ok ? 'yes' : 'no' }, icon(ok ? 'check' : 'minus', 24)), h('span', null, t));
  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago'; };
  const canStore = (() => { try { localStorage.setItem('jobsite-probe', '1'); localStorage.removeItem('jobsite-probe'); return true; } catch { return false; } })();
  function drawWhere() {
    const c = sim.cloud, st = c?.status || 'off'; const text = { on: c?.lastSync ? 'Copied to your account ' + ago(c.lastSync) + '. Open the game on another device and carry on.' : 'Your account copy is made as soon as you start a job.', connecting: 'Looking for a copy in your account.', readonly: 'Your account can view this page but not save to it. Use a save code to move devices.', paused: 'The copy in your account is being kept as it was.', lost: 'Your account cannot be reached right now. This device still saves.', off: 'No account copy here. Use a save code to move to another device.' }[st];
    where.replaceChildren(row(canStore, canStore ? 'Saved on this device as you play.' : 'This browser does not let the page save. Copy a save code before you leave.'), row(st === 'on' && !!c?.lastSync, text));
    const b = c?.readBackup?.(); undoBox.replaceChildren(b ? block('Go back to the save you had', `${{ import: 'Replaced by a save code', reset: 'Cleared', cloud: 'Merged with your account' }[b.why] || 'Replaced'} ${ago(b.at)}. ${sum(b.save)}`, h('div', { class: 'st-btns' }, btn('Bring it back', async () => { if (await sim.ui.confirm('Bring back the earlier save?', 'It replaces the save you have now.', 'Bring it back')) { sim.cloud.dropBackup(); swap(b.save); } }))) : '');
  }
  const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const sum = (s) => `${s.role ? ROLES[s.role]?.name || 'Career' : 'No role yet'}, day ${s.time?.day || 1}, ${many(jobsDone(s), 'job')} done, ${many(Object.keys(s.found || {}).length, 'find')}, ${s.xp?.total || 0} XP.`;
  const swap = (save) => { sim.state.load(save); sim.state.flush(); location.reload(); };
  async function exportCode() {
    sim.state.flush(); const code = await packSave(sim.state.data); const ta = h('textarea', { class: 'st-code', readonly: true, 'aria-label': 'Save code', onFocus: (e) => e.target.select() }); ta.value = code; const msg = h('div', { class: 'st-msg', role: 'status' });
    const copy = async () => { let ok = false; try { await navigator.clipboard.writeText(code); ok = true; } catch { try { ta.focus(); ta.select(); ok = document.execCommand('copy'); } catch { ok = false; } } msg.className = 'st-msg ' + (ok ? 'good' : ''); msg.textContent = ok ? 'Copied. Paste it into a note or a message to yourself.' : 'Press and hold the code, choose Select all, then Copy.'; if (!ok) { ta.focus(); ta.select(); } return false; };
    sim.ui.modal({ title: 'Your save code', body: [h('p', null, 'Everything you have done, in one line of text. Keep it somewhere safe, or paste it into this game on another device.'), ta, msg], actions: [{ label: 'Close' }, { label: 'Copy the code', kind: 'primary', keep: true, onClick: copy }] });
  }
  function importCode() {
    const ta = h('textarea', { class: 'st-code', placeholder: 'RIVERBEND-', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Paste a save code' }), msg = h('div', { class: 'st-msg', role: 'status' }); let save = null, go = null, turn = 0;
    const read = async () => { const my = ++turn; save = null; if (!ta.value.trim()) { msg.textContent = ''; go.disabled = true; return; } try { const s = await unpackSave(ta.value); if (my !== turn) return; save = s; msg.className = 'st-msg good'; msg.textContent = 'Good code. ' + sum(s); } catch (e) { if (my !== turn) return; msg.className = 'st-msg bad'; msg.textContent = e.message; } go.disabled = !save; };
    ta.addEventListener('input', read);
    const m = sim.ui.modal({ title: 'Load a save code', body: [h('p', null, 'Paste the whole code. It replaces the save on this device, and you can still go back to that one afterwards.'), ta, msg], actions: [{ label: 'Cancel' }, { label: 'Load this save', kind: 'primary', keep: true, onClick: () => { if (!save) return; sim.cloud?.backup?.('import'); swap(save); } }] }); go = m.actions.lastChild; go.disabled = true; m.read = read; ta.focus({ preventScroll: true });
  }
  async function reset() {
    const n = weigh(sim.state.data) > 5; if (!(await sim.ui.confirm('Start over from day one?', n ? `This clears your career: ${sum(sim.state.data)} Your settings stay as they are.` : 'There is no progress to lose yet. Your settings stay as they are.', 'Start over', 'Keep my career', { danger: true }))) return;
    sim.cloud?.backup?.('reset'); sim.state.reset(); location.reload();
  }
  const save = sec('Your save', null, h('div', { class: 'st-row' }, where), block('Move it to another device', 'A save code is your whole career as text', h('div', { class: 'st-btns' }, btn('Copy a save code', exportCode), btn('Load a save code', importCode))), undoBox, line('Start over', 'Clears the career, keeps these settings', btn('Reset', reset, 'st-red')));
  const title = sim.title?.open && line('Title screen', 'Your place on site is kept', btn('Go there', () => { sim.state.flush(); sim.ui.apps.close(); sim.title.open(); }));
  const about = sec('About', null, title, h('div', { class: 'st-row' }, h('p', null, 'A training game. Riverbend General Hospital, its companies and its people are invented, and so are the figures.'), h('p', null, 'Use it to learn how a site works, then follow your own project documents and the rules where you build.')));

  el.append(h('div', { class: 'st' }, h('div', { class: 'st-col' }, controls, picture, sound), h('div', { class: 'st-col' }, region, reading, save, about)));
  drawLive(); drawFs(); drawPhone(); drawRules(); drawWhere(); timer = setInterval(() => { drawLive(); drawWhere(); }, 5000); if (sim.cloud) offs.push(sim.cloud.on(drawWhere)); const onFs = () => drawFs(); document.addEventListener('fullscreenchange', onFs); offs.push(() => document.removeEventListener('fullscreenchange', onFs));
  tools?.replaceChildren(); return { exportCode, importCode, unmount() { clearInterval(timer); offs.forEach((f) => f()); } };
}

export default { id: 'settings', init(sim) {
  if (!document.getElementById('css-settings')) document.head.append(sim.ui.h('style', { id: 'css-settings', text: CSS }));
  sim.ui.apps.register({ id: 'settings', name: 'Settings', icon: 'settings', group: 'system', order: 90, blurb: 'Picture, controls, sound, units, text size and your save', mount });
} };
