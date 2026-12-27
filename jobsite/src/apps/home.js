// Tablet home: one big answer to "what do I do next?", then where you stand, then every app on the tablet.
import { LEVELS, ROLES } from '../config.js';
import { viewAt } from './map_ways.js';
import { seatSection, toSeat, MACHINE_CSS } from './home_machines.js';
import { KPIS, ROLE_INFO, roleInfo, hatColor, personOf, siteDate, clockOf, rankOf, currentJob, nextJobs, stepLine, startJob, practiceFor, loadFaces } from './career.js';

const CSS = `
.app-home{background:var(--sheet)}
.app-home button{text-align:left}.app-home p{margin:0;text-wrap:pretty}.app-home h2{font-family:var(--head);font-weight:700;margin:0;text-wrap:balance}
.app-home .hm{max-width:1240px;margin:0 auto}
.app-home .hm-hero{background:var(--hl);border-bottom:2px solid var(--ink);padding:14px 16px 16px;display:flex;flex-direction:column;position:relative;overflow:hidden}
.app-home .hm-k{display:flex;justify-content:space-between;gap:12px;align-items:baseline;font-weight:700;line-height:1.2}.app-home .hm-k time{font:700 24px/1 var(--head)}
.app-home .hm-hero h2{font-size:48px;line-height:.92;margin:7px 0 9px;overflow-wrap:break-word}
.app-home .hm-hero h2.long{font-size:40px}
.app-home .hm-ticks{display:flex;gap:4px;margin:1px 0 9px}.app-home .hm-ticks i{flex:1;height:11px;border:2px solid var(--ink)}.app-home .hm-ticks .d{background:var(--ink)}.app-home .hm-ticks .n{background:linear-gradient(90deg,var(--ink) 50%,transparent 0)}
.app-home .hm-mid{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;flex:1}.app-home .hm-mid.p{grid-template-columns:minmax(0,1fr) 112px}
.app-home .hm-say{padding-bottom:14px;align-self:start}.app-home .hm-say p{font-size:17px;line-height:1.36;font-weight:500;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:6;overflow:hidden}.app-home .hm-say p.st{font-weight:700}
.app-home .hm-say small{display:block;font-size:15px;line-height:1.3;margin-top:7px}.app-home .hm-say small b{display:block}
.app-home .hm-bust{align-self:end;height:124px;margin-bottom:-2px}.app-home .hm-bust svg{display:block;width:112px;height:124px}
.app-home .hm-go{display:grid;gap:8px;position:relative}.app-home .hm-go.two{grid-template-columns:minmax(0,1fr) auto}
.app-home .hm-main{min-height:60px;width:100%;background:var(--ink);color:#fff;font:700 27px/1 var(--head);display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 14px 9px 18px;border-radius:3px}.app-home .hm-main:active{background:#fff;color:var(--ink);box-shadow:inset 0 0 0 2px var(--ink)}
.app-home .hm-alt{min-height:60px;box-shadow:inset 0 0 0 2px var(--ink);font-weight:700;padding:8px 14px;border-radius:3px;display:flex;align-items:center;gap:8px;line-height:1.15}.app-home .hm-alt:active{background:#fff}
.app-home .hm-roles{display:grid;grid-template-columns:1fr 1fr;border:2px solid var(--ink);background:var(--paper);margin-top:4px}.app-home .hm-roles button{display:grid;grid-template-columns:44px minmax(0,1fr);gap:8px;align-items:center;min-height:60px;padding:6px 8px;font-weight:700;line-height:1.1;border-top:1px solid var(--ink);border-left:1px solid var(--ink)}.app-home .hm-roles button:nth-child(odd){border-left:0}.app-home .hm-roles button:nth-child(-n+2){border-top:0}.app-home .hm-roles button:active{background:var(--hl)}
.app-home .hm-then{display:grid;grid-template-columns:auto minmax(0,1fr) 22px;gap:10px;align-items:center;width:100%;min-height:52px;padding:8px 14px 8px 16px;background:var(--paper);border-bottom:2px solid var(--ink);line-height:1.2}.app-home .hm-then>span:first-child{color:var(--ink-2)}.app-home .hm-then b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.app-home .hm-then:active{background:var(--hl)}
.app-home .hm-me{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:11px;align-items:center;width:100%;padding:9px 16px;min-height:62px;background:var(--paper);border-bottom:2px solid var(--ink)}.app-home .hm-me:active{background:var(--hl)}.app-home .hm-me b,.app-home .hm-me small{display:block;line-height:1.25}.app-home .hm-me small{font-size:15px;color:var(--ink-2)}.app-home .hm-me .wx{text-align:right}
.app-home .hm-stand{display:grid;grid-template-columns:minmax(0,152px) minmax(0,1fr);background:var(--paper);border-bottom:2px solid var(--ink)}
.app-home .hm-sec{border-right:2px solid var(--ink);display:block;padding:8px 6px 6px 8px}.app-home .hm-sec svg{display:block;width:100%;height:auto;max-height:226px}.app-home .hm-sec:active,.app-home .hm-kp:active{background:#fffbd1}
.app-home .hm-kp{display:grid;grid-template-rows:repeat(5,1fr);width:100%}.app-home .hm-kp span{display:grid;grid-template-columns:minmax(0,1fr) auto 34px;gap:4px 8px;align-items:center;padding:5px 14px 6px;border-top:1px solid var(--line);min-height:42px;font-weight:600;line-height:1}.app-home .hm-kp span:first-child{border-top:0}
.app-home .hm-kp b{font:700 27px/1 var(--head);text-align:right}.app-home .hm-kp em{font:700 18px/1 var(--head);font-style:normal;text-align:right}.app-home .hm-kp .up{color:var(--green)}.app-home .hm-kp .dn{color:var(--red)}.app-home .hm-kp u{grid-column:1/-1;height:6px;background:var(--line);display:block;text-decoration:none;position:relative}.app-home .hm-kp u i{position:absolute;inset:0 auto 0 0;background:var(--ink)}.app-home .hm-kp .bad u i{background:var(--red)}
.app-home .hm-apps{background:var(--paper);padding-bottom:22px;border-bottom:2px solid var(--ink)}
.app-home .hm-g{font:700 21px/1 var(--head);padding:17px 16px 7px}
.app-home .hm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-top:2px solid var(--ink);overflow:hidden}
.app-home .hm-app{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:2px 11px;align-items:center;min-height:66px;padding:9px 12px 9px 16px;box-shadow:1px 1px 0 var(--ink-3);margin:0 1px 1px 0}.app-home .hm-app:nth-child(even){padding-left:13px}.app-home .hm-app.wide{grid-column:1/-1}
.app-home .hm-app b{display:block;line-height:1.15;font-size:17px}.app-home .hm-app small{display:none;font-size:14.5px;line-height:1.3;color:var(--ink-2);margin-top:3px}.app-home .hm-app.wide small{display:block}
.app-home .hm-app.need{background:var(--hl)}.app-home .hm-app.need small{display:block;color:var(--ink);font-weight:600}.app-home .hm-app:active{background:var(--hl)}
.app-home .hm-app em{font:700 15px/24px var(--body);font-style:normal;min-width:24px;height:24px;text-align:center;background:var(--red);color:#fff;border-radius:3px;padding:0 5px}
.has-mouse .app-home .hm-app:hover{background:#fffbd1}
.hm-bar-back{display:none!important}.hm-bar h1{padding-left:12px}.hm-clock{font:700 24px/44px var(--head);padding:0 8px}
@media(max-width:350px){.app-home .hm-hero h2{font-size:40px}.app-home .hm-app{padding-left:12px;gap:2px 8px}}
@media(min-width:700px){
 .app-home{overflow:hidden}.app-home .hm{display:grid;grid-template-columns:minmax(340px,44%) minmax(0,1fr);height:100%;max-width:none}
 .app-home .hm-left{display:flex;flex-direction:column;border-right:2px solid var(--ink);height:100%;overflow:auto;background:var(--hl)}.app-home .hm-hero{flex:1 0 auto;border-bottom:0}.app-home .hm-then{border:0;border-top:2px solid var(--ink)}
 .app-home .hm-right{overflow:auto;height:100%;-webkit-overflow-scrolling:touch}
}
@media(min-width:700px) and (max-height:480px){
 .app-home .hm-hero{padding:9px 14px 12px}.app-home .hm-hero h2{font-size:37px;margin:3px 0 7px}.app-home .hm-hero h2.long{font-size:31px}.app-home .hm-say p{font-size:16px;line-height:1.3}.app-home .hm-say{padding-bottom:9px}.app-home .hm-say small{margin-top:4px;font-size:14.5px}.app-home .hm-say small b{display:inline}.app-home .hm-say small b::after{content:', '}.app-home .hm-bust{height:104px}.app-home .hm-bust svg{height:104px}.app-home .hm-mid.p{grid-template-columns:minmax(0,1fr) 94px}.app-home .hm-bust svg{width:94px}
 .app-home .hm-main,.app-home .hm-alt{min-height:52px}.app-home .hm-then{min-height:46px;padding-top:5px;padding-bottom:5px}.app-home .hm-me{min-height:54px;padding-top:6px;padding-bottom:6px}.app-home .hm-g{padding-top:13px}.app-home .hm-app{min-height:58px}
 .app-home .hm-roles button{min-height:49px;font-size:15px;grid-template-columns:36px minmax(0,1fr);padding:4px 6px}.app-home .hm-roles .ui-hat{width:36px!important}
}
@media(min-width:1000px) and (min-height:481px){
 .app-home .hm{grid-template-columns:minmax(380px,430px) minmax(0,1fr)}.app-home .hm-hero{padding:22px 24px 24px}.app-home .hm-hero h2{font-size:62px}.app-home .hm-hero h2.long{font-size:52px}.app-home .hm-say p{font-size:18px}.app-home .hm-mid.p{grid-template-columns:minmax(0,1fr)}.app-home .hm-bust{height:221px;justify-self:end;align-self:end}.app-home .hm-bust svg{width:200px;height:221px}.app-home .hm-say{padding-bottom:0}
 .app-home .hm-stand{grid-template-columns:200px minmax(0,1fr)}.app-home .hm-kp span{padding-left:20px;padding-right:20px}
 .app-home .hm-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.app-home .hm-grid.two{grid-template-columns:repeat(2,minmax(0,1fr))}.app-home .hm-app{min-height:84px;padding-left:18px!important}.app-home .hm-app small{display:block}.app-home .hm-app.wide{grid-column:auto}
}
`;
// Six app groups in the registry become five on the screen, so that no group is a single lonely tile.
const SECTIONS = [['On the floor', ['site']], ['Plan and model', ['plan']], ['Paper and money', ['docs', 'money']], ['People', ['people']], ['You', ['learn', 'system']]];

// ---------- where things are ----------
const FLOORS = ['l6', 'l5', 'l4', 'l3', 'l2', 'l1', 'b1'];
const xyz = (p) => { const a = typeof p === 'function' ? p() : p; if (!a) return null; return Array.isArray(a) ? a : [a.x, a.y, a.z]; };
export const levelAt = (p) => (p ? viewAt(...p) : null); // a level id, or 'site' outdoors
// Where a step happens: its own point, or the thing it names.
export function placeOf(sim, step) {
  if (!step) return null; if (step.at) return xyz(step.at); try {
    if (step.npc) { const n = sim.npc.get(step.npc); if (n) return xyz(n.pos || n.at); } if (step.machine) { const m = sim.map?.machines?.().find((q) => q.id === step.machine); if (m) return m.at; }
    if (step.ids?.length) { const d = sim.inspect.get(step.ids.find((id) => !sim.inspect.found(id)) || step.ids[0]); if (d) return xyz(d.at); } if (step.zone && LEVELS[step.zone]) return [27, LEVELS[step.zone].y, 11.5];
  } catch { /* a step without a place is fine */ } return null;
}
// Key section through the tower. Every floor is drawn at the stage it is really at; the job and you are marked on it.
function sectionArt({ job, me }) {
  const X0 = 30, X1 = 118, FH = 23, top = 40, y = (i) => top + i * FH, ground = y(6), P = []; const line = (d, w = 1.2, c = '#15181a', x = '') => P.push(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${x}/>`), fill = (d, c) => P.push(`<path d="${d}" fill="${c}"/>`), cols = [0, 1, 2, 3, 4].map((i) => X0 + 4 + i * 20);
  line(`M136 ${ground}V10M141 ${ground}V10M136 10H141`, 1.3); for (let v = 16; v < ground; v += 10) line(`M136 ${v}l5 5M141 ${v}l-5 5`, .7); line('M50 13H160M141 4L62 13M141 4L158 13M141 4V13', 1.3); P.push('<rect x="150" y="13" width="8" height="8" fill="#15181a"/>'); line('M76 13V24', .9); // the tower crane
  FLOORS.forEach((id, i) => {
    const a = y(i), b = a + FH, on = job === id; if (on) fill(`M${X0} ${a}H${X1}V${b}H${X0}z`, '#ffe100');
    if (id === 'l6') { for (const c of cols) line(`M${c - 1.500} ${b}V${a + 5}M${c + 1.500} ${b}V${a + 5}`, .8); line(`M${X0} ${b - 3}H76`, 3); line(`M80 ${b - 3}H${X1}`, 1.200, '#15181a', 'stroke-dasharray="3 2"'); } else { for (const c of cols) line(`M${c} ${a}V${b}`, 2.4); line(`M${X0 - 1} ${a}H${X1 + 1}`, 3.2); }
    if (id === 'l5') for (let c = X0 + 9; c < X1; c += 5) line(`M${c} ${a + 2}V${b - 1}`, .7); if (id === 'l4') { line(`M${X0 + 6} ${a + 7}H${X1 - 6}`, 3.2, '#7b8288'); line(`M${X0 + 6} ${a + 11.500}H${X1 - 16}`, 1.200, '#15181a'); } if (id === 'l3') for (let c = X0 + 8; c < X1 - 2; c += 4) line(`M${c} ${a + 8}V${b - 1}`, .6, '#4b5157');
    if (id === 'l2') { line(`M${X0 + 6} ${a + 8}H${X1 - 4}`, .8); line('M' + [44, 66, 88, 106].map((c) => `${c} ${a + 8}v5h-4v3`).join('M'), 1.200); } if (id === 'l1') { line(`M${X0 + 6} ${a + 8}H${X1 - 4}`, .8); for (const c of [44, 58, 84, 98]) line(`M${c} ${b - 1}V${a + 10}h7V${b - 1}`, .9); } if (id === 'b1') for (const [c, w] of [[40, 12], [60, 9], [80, 14], [102, 8]]) P.push(`<rect x="${c}" y="${b - 11}" width="${w}" height="10" fill="#fff" stroke="#15181a" stroke-width="1.200"/>`);
    if (i > 2 && i < 6) line(`M${X0 - 1} ${a}V${b}M${X1 + 1} ${a}V${b}`, 2.2, i === 3 ? '#7b8288' : '#15181a');
    P.push(`<text x="20" y="${b - 6}" text-anchor="end" font-family="'Barlow Condensed',sans-serif" font-weight="700" font-size="${on ? 17 : 14.500}" fill="#15181a">${id.toUpperCase()}</text>`);
  });
  line(`M${X0 - 2} ${ground}V${y(7) + 1}H${X1 + 2}V${ground}`, 4); line(`M0 ${ground}H${X0 - 2}M${X1 + 2} ${ground}H164`, 2.4); for (let v = 1; v < 164; v += 7) if (v < 2 || v > X1 + 4) line(`M${v + 5} ${ground + 1}l-5 6`, .8);
  const at = (p) => { const l = levelAt(p); if (!l) return null; const px = l === 'site' ? (p[0] < 27 ? 11 : 153) : X0 + 8 + Math.max(0, Math.min(1, p[0] / 54)) * (X1 - X0 - 16); return [px, l === 'site' ? ground - 1 : y(FLOORS.indexOf(l)) + FH - 2]; }; const m = at(me); if (m) P.push(`<g transform="translate(${m[0].toFixed(1)} ${m[1].toFixed(1)})"><path d="M0 0L-7 -13A8 8 0 1 1 7 -13z" fill="#d92b1c" stroke="#fff" stroke-width="1.800"/><circle cy="-17" r="2.800" fill="#fff"/></g>`);
  return `<svg viewBox="0 0 164 206" aria-hidden="true">${P.join('')}</svg>`;
}

function mount(el, { sim, params, bar, tools }) {
  const { h, icon } = sim.ui, S = sim.state, raw = (s) => { const t = document.createElement('template'); t.innerHTML = s; return t.content.firstElementChild; }; let skip = 0, every = false, root; const offs = [];
  const tap = () => sim.audio.play('ui-tap'), open = (id, p) => { tap(); sim.ui.apps.open(id, p || {}); }, has = (id) => !!sim.ui.apps.get(id);
  bar?.classList.add('hm-bar'); bar?.firstElementChild?.classList.add('hm-bar-back');
  const main = (t, fn, ic = 'right') => h('button', { class: 'hm-main', type: 'button', onClick: fn }, t, icon(ic, 26)), alt = (t, fn, ic) => h('button', { class: 'hm-alt', type: 'button', onClick: fn }, ic && icon(ic, 22), t);

  // ---------- the one big thing ----------
  // A beat of the site day (toolbox talk, morning walk) is optional, so it never takes the place of a job that is waiting.
  function focus() { const cur = currentJob(sim); if (!cur?.daily) return { cur }; const j = nextJobs(sim)[0]; return j && j.job.state !== 'locked' ? { cur: null, beat: cur } : { cur }; }
  function answer() {
    const role = S.get('role'), { cur } = focus(); if (cur) {
      const st = cur.now || {}, o = sim.objective, p = personOf(sim, st.type === 'talk' ? st.npc : st.who || cur.m.giver), at = xyz(o?.at) || placeOf(sim, st), app = st.type === 'app' && has(st.app) ? sim.ui.apps.get(st.app) : null, far = at && Math.hypot(at[0] - sim.player.pos.x, at[2] - sim.player.pos.z) + Math.abs(at[1] - sim.player.pos.y) * 3 > 12;
      const text = (st.type === 'choice' || st.type === 'quiz' ? stepLine(sim, st) : o?.text || stepLine(sim, st)) + (o?.progress?.need > 1 ? ` (${o.progress.have} of ${o.progress.need})` : ''), act = o?.action?.run;
      return { kicker: cur.daily ? `Site day, ${cur.m.clock || clockOf(sim.time.minutes)}` : `Your job now: step ${cur.step + 1} of ${cur.of}`, title: cur.m.title, ticks: [cur.step, cur.of], text, strong: true, who: p, at, need: app?.id,
        go: app ? main('Open ' + app.name, () => { tap(); act ? act() : sim.ui.apps.open(app.id, st.task ? { task: st.task } : {}); }) : main('Carry on', () => { sim.ui.apps.close(); act?.(); }), more: !app && far && sim.map?.takeTo && sim.input.mode !== 'machine' && alt('Take me there', () => { sim.ui.apps.close(); sim.map.takeTo({ kind: 'goal', name: text.length < 40 ? text : cur.m.title, at }); }, 'pin') };
    }
    if (!role) return { kicker: 'Before anything else', title: 'Pick your job', text: 'Eight people run this site. You can change seats whenever you like.', roles: true };
    const next = nextJobs(sim, role)[0]; if (next && next.job.state === 'paused') return { kicker: `Pick up where you stopped: step ${next.job.step + 1} of ${next.steps.length}`, title: next.title, ticks: [next.job.step, next.steps.length], text: stepLine(sim, next.steps[next.job.step]) || next.brief, strong: true, who: personOf(sim, next.giver), at: placeOf(sim, next.steps[next.job.step]), go: main('Pick it up again', () => { tap(); startJob(sim, next.id); }) };
    if (next && next.job.state === 'open') return { kicker: Object.keys(S.get('missions') || {}).length ? 'Next job' : 'Your first job', time: next.time, title: next.title, text: next.brief, who: personOf(sim, next.giver), at: placeOf(sim, (next.steps || []).find((s) => placeOf(sim, s))), go: main('Start this job', () => { tap(); startJob(sim, next.id); }) };
    const todo = practiceFor(sim, role).filter((t) => t.mine && t.score == null), all = sim.missions.list(role), t = todo[skip % Math.max(todo.length, 1)], finished = sim.missions.impl && all.length > 0;
    if (t) return { kicker: finished ? 'Your jobs are done. Practise this' : 'Practise this next', title: t.title, text: t.brief, who: personOf(sim, ROLE_INFO[role]?.lead), need: t.app, go: t.machine ? main('Go to the seat', () => { tap(); toSeat(sim, t.machine, t.task); }) : main(`Open ${t.appName}`, () => open(t.app, { task: t.task })), more: todo.length > 1 && alt('Another one', () => { skip++; tap(); draw(); }, 'refresh') };
    return { kicker: 'All done here', title: 'Take another seat', text: `You have finished everything on the list for a ${ROLES[role].name.toLowerCase()}. The same site looks different from another chair.`, who: personOf(sim, ROLE_INFO[role]?.lead), go: main('Pick another role', () => open('career', { tab: 'jobs' })) };
  }
  function hero(a) {
    const roles = a.roles && h('div', { class: 'hm-roles' }, Object.keys(ROLE_INFO).map((id) => h('button', { type: 'button', data: { role: id }, onClick: () => open('career', { tab: 'jobs', role: id }) }, sim.ui.hat(hatColor(id), roleInfo(id).short, 44), roleInfo(id).name)));
    const bust = a.who?.bust && h('div', { class: 'hm-bust' }, raw(a.who.bust));
    return h('section', { class: 'hm-hero', 'aria-label': 'What to do next' }, h('div', { class: 'hm-k' }, h('span', null, a.kicker), a.time && h('time', null, a.time)), h('h2', { class: a.title.length > 30 ? 'long' : null }, a.title), a.ticks && h('div', { class: 'hm-ticks', 'aria-hidden': 'true' }, Array.from({ length: a.ticks[1] }, (_, i) => h('i', { class: i < a.ticks[0] ? 'd' : i === a.ticks[0] ? 'n' : '' }))),
      h('div', { class: 'hm-mid' + (bust ? ' p' : '') }, h('div', { class: 'hm-say' }, a.text && h('p', { class: a.strong ? 'st' : '' }, a.text), a.who && h('small', null, h('b', null, a.who.name), a.who.job)), bust), roles, a.go && h('div', { class: 'hm-go' + (a.more ? ' two' : '') }, a.go, a.more));
  }
  // ---------- where you stand ----------
  function weather() { const w = sim.weather; if (!w || !Number.isFinite(w.tempC)) return null; const us = S.get('settings.region') === 'us', k = Math.round(w.meanKph ?? w.windKph ?? 0); return h('span', { class: 'wx' }, h('b', null, `${us ? Math.round(w.tempC * 9 / 5 + 32) + ' °F' : Math.round(w.tempC) + ' °C'}, ${String(w.label || '').toLowerCase()}`), h('small', null, 'Wind ' + (us ? Math.round(k * .621) + ' mph' : k + ' km/h'))); }
  function me() { const role = S.get('role'); if (!role) return null; const r = rankOf(sim); return h('button', { class: 'hm-me', type: 'button', onClick: () => open('career') }, sim.ui.hat(hatColor(role), roleInfo(role)?.short, 52), h('span', null, h('b', null, S.get('name') || r.name), h('small', null, S.get('name') ? r.name : r.to ? `${r.to - r.xp} XP to the next step up` : 'Top of the ladder')), weather()); }
  function stand(a) {
    const p = sim.player.pos, here = [p.x, p.y, p.z], jl = levelAt(a.at), ml = levelAt(here), name = (l) => (l === 'site' ? 'outside' : 'on ' + LEVELS[l].name), log = S.get('apps.career.kpi') || [], day = sim.time.day;
    const sec = h('button', { class: 'hm-sec', type: 'button', 'aria-label': `Site map. You are ${name(ml)}${jl ? `, the job is ${name(jl)}` : ''}`, onClick: () => open('map') }, raw(sectionArt({ job: jl, me: here })));
    return h('section', { class: 'hm-stand' }, sec, h('button', { class: 'hm-kp', type: 'button', 'aria-label': 'Your five numbers. Open the reasons', onClick: () => open('career', { tab: 'scores' }) }, KPIS.map(([k, n]) => { const v = Math.round(S.get('kpi.' + k, 70)), d = Math.round(log.filter((e) => e.k === k && e.d === day).reduce((s, e) => s + e.x, 0)); return h('span', { class: v < 60 ? 'bad' : null }, n, h('em', { class: d > 0 ? 'up' : d < 0 ? 'dn' : '' }, d ? (d > 0 ? '+' : '\u2212') + Math.abs(d) : ''), h('b', null, v), h('u', null, h('i', { style: { width: v + '%' } }))); })));
  }
  // ---------- every app ----------
  function appsList(need) {
    const list = sim.ui.apps.list().filter((a) => a.id !== 'home' && typeof a.mount === 'function'), known = new Set(SECTIONS.flatMap(([, g]) => g)); const groups = [...SECTIONS.map(([t, g]) => [t, list.filter((a) => g.includes(a.group))]), ['More', list.filter((a) => !known.has(a.group))]].filter(([, l]) => l.length);
    const count = (a) => { try { return Math.max(0, Math.round(a.badge?.() || 0)); } catch { return 0; } };
    return h('nav', { class: 'hm-apps', 'aria-label': 'Apps' }, groups.map(([t, l]) => [h('h2', { class: 'hm-g' }, t), h('div', { class: 'hm-grid' + (l.length % 3 ? ' two' : '') }, l.map((a, i) => { const n = count(a); return h('button', { class: 'hm-app' + (a.id === need ? ' need' : '') + (l.length % 2 && i === l.length - 1 ? ' wide' : ''), type: 'button', data: { app: a.id }, 'aria-label': `${a.name}${n ? `, ${n} waiting` : ''}`, onClick: () => open(a.id) }, icon(a.icon, 28), h('span', null, h('b', null, a.name), (a.id === need || a.blurb) && h('small', null, a.id === need ? 'Needed for this job' : a.blurb)), n > 0 && h('em', null, n > 99 ? '99' : n)); }))]));
  }
  // Beside the list the brief has a fixed height to live in: show as many lines as fit, never push the button off the screen.
  function fit() { const left = root.querySelector('.hm-left'), p = left?.querySelector('.hm-say p'); if (!p || innerWidth < 700) return; let n = 10; do { p.style.webkitLineClamp = n; } while (left.scrollHeight > left.clientHeight + 1 && --n > 1); }
  function draw() {
    const d = siteDate(sim.time.day); const h1 = bar?.querySelector('h1'); if (h1) h1.textContent = `${d.weekday} ${d.date}`; tools?.replaceChildren(h('span', { class: 'hm-clock' }, clockOf(sim.time.minutes)));
    const a = answer(), { cur, beat } = focus(), then = S.get('role') ? nextJobs(sim).filter((m) => cur || m.title !== a.title)[0] : null, keep = [el.scrollTop, root?.querySelector('.hm-right')?.scrollTop || 0];
    root = h('div', { class: 'hm' }, h('div', { class: 'hm-left' }, hero(a), beat ? h('button', { class: 'hm-then', type: 'button', onClick: () => { tap(); sim.ui.apps.close(); sim.missions.impl.panel(); } }, h('span', null, 'On now, if you like'), h('b', null, beat.m.title), icon('right', 22)) : then && h('button', { class: 'hm-then', type: 'button', onClick: () => open('career', { job: then.id }) }, h('span', null, 'After that'), h('b', null, then.title), icon('right', 22))), h('div', { class: 'hm-right' }, seatSection(sim, { all: every, few: innerWidth >= 1000 && innerHeight > 480 ? 6 : 4, tap, onAll: (v) => { every = v; draw(); } }), me(), stand(a), appsList(a.need)));
    el.replaceChildren(root); fit(); el.scrollTop = keep[0]; root.querySelector('.hm-right').scrollTop = keep[1];
  }
  draw(); let t = 0; const soon = () => { clearTimeout(t); t = setTimeout(() => el.isConnected && draw(), 60); }; for (const p of ['missions', 'role', 'kpi', 'machines']) offs.push(S.on(p, soon)); offs.push(sim.bus.on('objective:change', soon)); addEventListener('resize', soon); offs.push(() => removeEventListener('resize', soon));
  return { draw, unmount() { clearTimeout(t); offs.forEach((f) => f()); } };
}

export default { id: 'home', async init(sim) {
  if (!document.getElementById('css-home')) document.head.append(sim.ui.h('style', { id: 'css-home', text: CSS + MACHINE_CSS }));
  sim.ui.apps.register({ id: 'home', name: 'Tablet', icon: 'tablet', group: 'system', order: 0, blurb: 'What to do next, and every app', mount }); await loadFaces();
} };
