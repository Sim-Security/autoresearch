// RFIs: the log, the full thread of every RFI, and four hands-on tasks.
// The top of this file is a small document kit (line drawings, title blocks, task shell) that submittals.js also imports.
import { ICONS } from '../ui/icons.js';

ICONS.rfi ??= '<path d="M4 4h16v13h-9l-5 4v-4H4z"/><path d="M9.700 8.400a2.400 2.400 0 114 1.800c-.900.700-1.700 1-1.700 2M12 14.300v.010"/>';
ICONS.stamp ??= '<path d="M9 13c0-3-2-4-2-6.500a5 5 0 0110 0C17 9 15 10 15 13"/><path d="M5 13h14v4H5zM5 21h14"/>';
ICONS.pencil ??= '<path d="M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19z"/><path d="M14 6.500l3.500 3.500"/>';

/* ---------- dates: the game's today is Tuesday 6 October 2026 ---------- */
export const TODAY = '2026-10-06';
const DAY = 864e5, MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ms = (s) => Date.parse(s + 'T00:00:00Z'), iso = (t) => new Date(t).toISOString().slice(0, 10);
export const addDays = (s, n) => iso(ms(s) + n * DAY);
export const daysBetween = (a, b) => Math.round((ms(b) - ms(a)) / DAY);
export function workdays(a, b) { let n = 0; for (let t = ms(a) + DAY; t <= ms(b); t += DAY) { const d = new Date(t).getUTCDay(); if (d && d < 6) n++; } return n; }
export function fmt(s, o = {}) { const d = new Date(ms(s)); return (o.dow ? DOW[d.getUTCDay()] + ' ' : '') + d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + (o.year || (o.year !== false && d.getUTCFullYear() !== 2026) ? ' ' + d.getUTCFullYear() : ''); }

/* ---------- people: name, job, company, hat colour from the site colour code ---------- */
export const PEOPLE = {
  'pm-dana': ['Dana Whitlock', 'Project Manager', 'Kestrel Vale', '#ffffff'], 'super-ray': ['Ray Delacroix', 'General Superintendent', 'Kestrel Vale', '#ffffff'], 'asuper-noor': ['Noor Haddad', 'Assistant Superintendent, interiors', 'Kestrel Vale', '#ffffff'],
  'fc-mateo': ['Mateo Silva', 'Field Coordinator', 'Kestrel Vale', '#ffffff'], 'pc-jun': ['Jun Park', 'Project Coordinator', 'Kestrel Vale', '#ffffff'], 'hse-ife': ['Ife Adeyemi', 'HSE Coordinator', 'Kestrel Vale', '#1e9a55'], 'qc-lena': ['Lena Kowalski', 'Quality Coordinator', 'Kestrel Vale', '#ffffff'],
  'vdc-sam': ['Sam Tran', 'VDC / BIM Coordinator', 'Kestrel Vale', '#ffffff'], 'me-coord-viktor': ['Viktor Hale', 'MEP Coordinator', 'Kestrel Vale', '#ffffff'], 'sched-grace': ['Grace Mbeki', 'Project Scheduler', 'Kestrel Vale', '#ffffff'],
  'owner-ruth': ['Ruth Calloway', 'Owner\'s project director', 'Riverbend Health Authority', '#24282b'], 'icp-helen': ['Helen Marsh', 'Infection prevention', 'Riverbend General Hospital', '#24282b'], 'arch-tomas': ['Tomas Halden', 'Architect', 'Halden + Osei', '#24282b'], 'eng-priya': ['Priya Roy', 'Mechanical engineer', 'Tamsin Roy Engineering', '#24282b'], 'struct-wes': ['Wes Bright', 'Structural engineer', 'Brightwater Structural', '#24282b'],
  'form-luis': ['Luis Ortega', 'Formwork foreperson', 'Stonepath Concrete', '#f2c200'], 'rebar-kofi': ['Kofi Mensah', 'Rebar foreperson', 'Ironleaf Reinforcing', '#f2c200'], 'steel-jo': ['Jo Lafleur', 'Steel foreperson', 'Redhawk Steel Erectors', '#7a4a26'], 'glaze-ana': ['Ana Duarte', 'Glazing foreperson', 'Clearline Glazing', '#9aa0a4'],
  'dry-tasha': ['Tasha Greene', 'Drywall foreperson', 'Plumbline Interiors', '#9aa0a4'], 'fire-ola': ['Ola Nilsen', 'Firestopping foreperson', 'Embergard', '#cf2a1e'], 'hvac-ben': ['Ben Achterberg', 'Sheet metal foreperson', 'Northfork Mechanical', '#2a63c9'], 'plumb-rosa': ['Rosa Marin', 'Plumbing foreperson', 'Northfork Mechanical', '#2a63c9'], 'medgas-eli': ['Eli Novak', 'Medical gas foreperson', 'Northfork Mechanical', '#2a63c9'],
  'elec-sunny': ['Sunny Gill', 'Electrical foreperson', 'Voltline Electric', '#2a63c9'], 'paint-dee': ['Dee Francis', 'Painting foreperson', 'Fresh Coat', '#9aa0a4'], 'mill-saoirse': ['Saoirse Byrne', 'Millwork and doors', 'Trueline Finishes', '#9aa0a4'], 'med-yuki': ['Yuki Mori', 'Equipment install lead', 'Meridian Imaging Install', '#2a63c9'], 'elev-gail': ['Gail Stratton', 'Elevator lead', 'Summit Vertical', '#2a63c9'], 'floor-ivan': ['Ivan Petrescu', 'Flooring foreperson', 'Levelbest Floors', '#9aa0a4'], 'lv-kim': ['Kim Tan', 'Low voltage lead', 'Signalworks', '#2a63c9'], 'roof-abe': ['Abe Fontaine', 'Roofing foreperson', 'Drystone Envelope', '#9aa0a4'],
  'spr-pete': ['Pete Kowalchuk', 'Sprinkler foreperson', 'Rainguard Fire Protection', '#cf2a1e'],
};

/* ---------- line drawing helpers: strings of SVG, 360 units wide so text is readable on a phone ---------- */
export const g = {
  l: (x1, y1, x2, y2, c = '') => `<line class="s ${c}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`,
  r: (x, y, w, h, c = '', o = '') => `<rect class="s ${c}" x="${x}" y="${y}" width="${w}" height="${h}" ${o}/>`,
  c: (x, y, r, c = '', o = '') => `<circle class="s ${c}" cx="${x}" cy="${y}" r="${r}" ${o}/>`,
  p: (d, c = '', o = '') => `<path class="s ${c}" d="${d}" ${o}/>`,
  t: (x, y, s, c = '', o = '') => `<text class="${c}" x="${x}" y="${y}" ${o}>${String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`,
  // dimension line with slash ticks; horizontal or vertical
  dim(x1, y1, x2, y2, s, c = '') { const v = x1 === x2, a = g.l(x1, y1, x2, y2, 'lt ' + c); const tk = (x, y) => g.l(x - 4, y + 4, x + 4, y - 4, c); const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; return a + tk(x1, y1) + tk(x2, y2) + (v ? g.t(x1 - 5, my, s, 'm ' + c, `transform="rotate(-90 ${x1 - 5} ${my})"`) : g.t(mx, y1 - 5, s, 'm ' + c)); },
  // leader: note at (tx,ty) pointing at (px,py)
  lead(px, py, tx, ty, s, c = '') { const right = tx > px; const lines = String(s).split('|'); return g.l(px, py, tx + (right ? -3 : 3), ty - 5, 'lt ' + c) + `<circle class="dotf ${c}" cx="${px}" cy="${py}" r="2.600"/>` + lines.map((q, i) => g.t(tx, ty + i * 16, q, (right ? '' : 'e ') + c)).join(''); },
  cloud(x, y, w, h, c = 'red') { const side = (len) => { const n = Math.max(2, Math.round(len / 17)); return [n, len / n]; }; const [nx, dx] = side(w), [ny, dy] = side(h); let d = `M${x} ${y}`; for (let i = 0; i < nx; i++) d += `a${dx * .56} ${dx * .56} 0 0 1 ${dx} 0`; for (let i = 0; i < ny; i++) d += `a${dy * .56} ${dy * .56} 0 0 1 0 ${dy}`; for (let i = 0; i < nx; i++) d += `a${dx * .56} ${dx * .56} 0 0 1 ${-dx} 0`; for (let i = 0; i < ny; i++) d += `a${dy * .56} ${dy * .56} 0 0 1 0 ${-dy}`; return `<path class="s cloud ${c}" d="${d}"/>`; },
  grid: (x, y, s) => g.c(x, y, 12, 'w') + g.t(x, y + 5, s, 'm b'),
  svg: (w, hgt, label, body, c = '') => `<svg class="dwg ${c}" viewBox="0 0 ${w} ${hgt}" role="img" aria-label="${label.replace(/"/g, '')}">${body}</svg>`,
};
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<pattern id="pt-conc" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#e3e4e2"/><path d="M5 6l4 1-2 3zM18 17l4-1-1 4z" fill="none" stroke="#8b9094" stroke-width="1"/><circle cx="15" cy="7" r=".900" fill="#8b9094"/><circle cx="7" cy="19" r=".900" fill="#8b9094"/><circle cx="22" cy="5" r=".700" fill="#8b9094"/><circle cx="13" cy="23" r=".700" fill="#8b9094"/></pattern>
<pattern id="pt-gyp" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#fff"/><path d="M0 0v7" stroke="#8b9094" stroke-width="1.200"/></pattern>
<pattern id="pt-steel" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="#d9dddf"/><path d="M0 0v4" stroke="#4b5157" stroke-width="1.200"/></pattern>
<pattern id="pt-ins" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#fff8d2"/><path d="M0 8c4-9 8 9 8 0s4-9 8 0" fill="none" stroke="#a89a4e" stroke-width="1"/></pattern></defs></svg>`;

/* ---------- document kit ---------- */
const CSS = `
&.app-body{display:flex;flex-direction:column;overflow:hidden;padding-bottom:0;background:var(--sheet)}
& .view{flex:1;min-height:0;display:flex;flex-direction:column}
& .tabbed{flex:1;min-height:0;display:flex;flex-direction:column}& .tab-body{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:0}
& .scroll{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
& p{margin:0 0 10px}& h2,& h3,& h4{font-family:var(--head);font-weight:700;margin:0;line-height:1.08}& h2{font-size:28px}& h3{font-size:22px}& h4{font-size:19px}
& .wrap{max-width:920px;margin:0 auto;padding:12px 12px calc(24px + var(--sb))}
& .sheet{background:var(--paper);border:2px solid var(--ink);max-width:880px;margin:0 auto}
& .sheet>.in{padding:12px 14px}& .sheet>.in+.in{border-top:1px solid var(--line)}
& .cells{display:grid;grid-template-columns:repeat(var(--n,3),1fr);border-top:1px solid var(--ink)}& .cells>div{padding:6px 10px 7px;border-right:1px solid var(--line);border-bottom:1px solid var(--line);font-weight:600;font-size:15px;line-height:1.25;overflow-wrap:anywhere}& .cells>div>small{display:block;font-size:13px;font-weight:500;color:var(--ink-2);margin-bottom:1px}
& .cells .red{color:var(--red)}& .cells .span2{grid-column:span 2}& .cells .full{grid-column:1/-1}
& .docno{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;padding:10px 14px 8px}& .docno small{display:block;font-size:13px;color:var(--ink-2);line-height:1.3}& .docno b{font:700 34px/1 var(--head);white-space:nowrap}
& .dwg{display:block;width:100%;height:auto;max-height:max(236px,56vh);background:#fff;touch-action:manipulation}& .dwg .s{fill:none;stroke:var(--ink);stroke-width:1.600;stroke-linejoin:round;stroke-linecap:round}
& .dwg .lt{stroke-width:1;stroke:var(--ink-2)}& .dwg .hv{stroke-width:3}& .dwg .dash{stroke-dasharray:6 4}& .dwg .cl{stroke-dasharray:14 3 3 3;stroke-width:1;stroke:var(--ink-3)}& .dwg .w{fill:#fff}& .dwg .k{fill:var(--ink)}& .dwg .conc{fill:url(#pt-conc)}& .dwg .gyp{fill:url(#pt-gyp)}& .dwg .steel{fill:url(#pt-steel)}& .dwg .ins{fill:url(#pt-ins)}& .dwg .gal{fill:#dfe4e6}& .dwg .hlf{fill:#ffe10088}& .dwg .ns{stroke:none}
& .dwg .red{stroke:var(--red)}& .dwg .blue{stroke:var(--blue)}& .dwg .green{stroke:var(--green)}& .dwg .cloud{stroke-width:2.200;fill:none}& .dwg .dotf{fill:var(--ink-2);stroke:none}& .dwg .dotf.red{fill:var(--red)}& .dwg .dotf.blue{fill:var(--blue)}
& .dwg text{font:500 14px var(--body);fill:var(--ink);paint-order:stroke;stroke:#fff;stroke-width:3px;stroke-linejoin:round}& .dwg text.b{font-weight:700}& .dwg text.h{font:700 17px var(--head)}& .dwg text.m{text-anchor:middle}& .dwg text.e{text-anchor:end}& .dwg text.red{fill:var(--red);stroke:#fff;font-weight:600}& .dwg text.blue{fill:var(--blue);stroke:#fff;font-weight:600}& .dwg text.green{fill:var(--green);stroke:#fff;font-weight:600}& .dwg text.n{stroke:none}
& figure{margin:0;border:1px solid var(--ink);background:#fff}& figcaption{display:flex;justify-content:space-between;gap:8px;border-top:1px solid var(--ink);padding:5px 9px;font-size:14px;font-weight:600}& figcaption span{white-space:nowrap;flex:none;font-weight:500;color:var(--ink-2)}
& .figs{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));max-width:760px}
& .rs{display:inline-block;font:700 18px/1 var(--head);padding:5px 9px 4px;border:2.500px solid currentColor;outline:1px solid currentColor;outline-offset:2px;transform:rotate(-3deg);margin:4px;white-space:nowrap}
& .rs.red{color:var(--red)}& .rs.green{color:var(--green)}& .rs.blue{color:var(--blue)}& .rs.grey{color:var(--ink-3)}
& .hat{flex:none;width:40px;height:40px;border:1px solid var(--line);background:#f7f8f7;display:grid;place-items:center}& .hat svg{width:32px;height:32px}
& .says{display:grid;grid-template-columns:40px 1fr;gap:2px 10px;margin:0 0 12px}& .says .hat{grid-row:1/3}& .says header{font-size:14px;line-height:1.25;color:var(--ink-2)}& .says header b{display:block;color:var(--ink);font-size:16px}& .says p{grid-column:1/-1;margin:6px 0 0;font-size:17px;line-height:1.4}
& .pencil{display:grid;grid-template-columns:22px 1fr;gap:8px;color:var(--blue);font-size:15px;line-height:1.4;font-weight:500}& .pencil b{display:block}& .pencil .ico{margin-top:1px}
& .tk{flex:1;min-height:0;display:grid;grid-template-rows:5px minmax(0,1fr) auto;grid-template-columns:minmax(0,1fr)}& .tk-bar{background:var(--line)}& .tk-bar i{display:block;height:100%;background:var(--ink);transition:width .25s}
& .tk-main{overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;position:relative}& .tk-in{max-width:760px;margin:0 auto;padding:14px 14px 22px;display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}& .tk-in.wide{max-width:1160px}& .tk-in>*{margin:0}& .bleed{height:100%}
& .tk-foot{background:var(--paper);border-top:2px solid var(--ink);padding:10px 14px calc(10px + var(--sb));display:flex;gap:10px;align-items:center;justify-content:flex-end;min-height:calc(70px + var(--sb))}& .tk-foot p{flex:1;margin:0;font-size:14px;line-height:1.3;color:var(--ink-2)}& .tk-foot .btn{min-height:48px;flex:none}& .btn[disabled]{background:#dcdfdf;color:#6a7177;cursor:default}
& .tk-step{font-size:14px;font-weight:600;color:var(--ink-2);padding:0 10px;display:flex;align-items:center;white-space:nowrap}
& .opts{display:grid;gap:8px}& .opt{display:grid;grid-template-columns:26px minmax(0,1fr);gap:10px;align-items:start;text-align:left;background:var(--paper);border:1.500px solid #a9afb2;border-radius:4px;padding:11px 12px;min-height:48px;font-size:16px;line-height:1.35;width:100%}& .opt small{display:block;font-size:14px;color:var(--ink-2);margin-top:2px}
& .opt .bx{width:24px;height:24px;border:2px solid var(--ink);border-radius:50%;display:grid;place-items:center;background:#fff;margin-top:-1px}& .opt.sq .bx{border-radius:3px}& .opt .bx svg{width:18px;height:18px;opacity:0}& .opt[aria-pressed=true]{background:var(--hl);border-color:var(--ink)}& .opt[aria-pressed=true] small{color:var(--ink)}& .opt[aria-pressed=true] .bx svg{opacity:1}
& .opt.good,& .opt.bad{background:#fff}& .opt.good{border:2px solid var(--green)}& .opt.good .bx{background:var(--green);border-color:var(--green);color:#fff}& .opt.bad{border:2px solid var(--red)}& .opt.bad .bx{background:var(--red);border-color:var(--red);color:#fff}& .opt.good .bx svg,& .opt.bad .bx svg{opacity:1}& .opt.miss{border:2px dashed var(--green);background:#fff}& .opt.fade{color:var(--ink-3);background:transparent;border-color:var(--line)}& .opt.fade .bx{border-color:var(--ink-3)}& .opt em{display:block;font-style:normal;font-size:15px;margin-top:6px;color:var(--ink)}& .opt[disabled]{cursor:default}
& .verdict{border-top:2px solid var(--ink);padding-top:10px;font-size:16px}& .verdict b.v{font:700 21px/1.1 var(--head);display:block;margin-bottom:4px}& .verdict b.v.g{color:var(--green)}& .verdict b.v.r{color:var(--red)}& .verdict b.v.o{color:#9a5b00}
& .excerpt{border:1px solid var(--ink);background:#fff}& .excerpt>header{display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid var(--ink);padding:5px 10px;font-size:14px;font-weight:600}& .excerpt>header span{font-weight:500;color:var(--ink-2);text-align:right}& .excerpt>.x{padding:10px 12px;font-size:15px}& .excerpt .x p:last-child{margin:0}& mark{background:var(--hl);color:inherit;padding:0 2px}
& .grade{display:grid;grid-template-columns:132px minmax(0,1fr);gap:14px;align-items:center}& .grade .no{position:relative;height:92px;display:grid;place-items:center;color:var(--red);font:700 50px/1 var(--head)}& .grade .no svg{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:var(--red);stroke-width:3;stroke-linecap:round}& .grade .no span{transform:translateY(-10px)}& .grade p{margin:4px 0 0}
& .rub{list-style:none;margin:0;padding:0;border-top:1px solid var(--ink)}& .rub li{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:8px;padding:9px 0;border-bottom:1px solid var(--line);font-size:15px;line-height:1.35}& .rub li b{display:block}& .rub li .pt{font:700 18px/1.2 var(--head);white-space:nowrap}& .rub .ico{margin-top:1px}& .rub .ok{color:var(--green)}& .rub .no{color:var(--red)}
& .tasks{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr))}& .task{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;text-align:left;background:#fff;border:2px solid var(--ink);padding:12px 14px;align-items:center;width:100%;align-content:start}& .task h3{font-size:23px}& .task p{margin:2px 0 0;font-size:15px;line-height:1.35;color:var(--ink-2)}& .task .meta{grid-column:1/-1;border-top:1px solid var(--line);padding-top:7px;margin-top:5px;font-size:14px;display:flex;justify-content:space-between;gap:8px;color:var(--ink-2)}& .task .best{font:700 26px/1 var(--head);color:var(--red)}
& .chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:8px 12px;background:var(--paper);border-bottom:1px solid var(--line)}& .chip{flex:none;min-height:44px;padding:0 13px;border:1.500px solid #a9afb2;border-radius:4px;font-weight:600;font-size:15px;background:#fff;display:flex;align-items:center;gap:6px}& .chip[aria-pressed=true]{background:var(--ink);color:#fff;border-color:var(--ink)}& .chip span{font-weight:500;opacity:.75}
& ol.flow{list-style:none;margin:0;padding:0;counter-reset:f}& ol.flow li{counter-increment:f;display:grid;grid-template-columns:36px minmax(0,1fr);gap:10px;padding:10px 0;border-top:1px solid var(--line);font-size:16px;line-height:1.4}& ol.flow li:before{content:counter(f);font:700 24px/1.1 var(--head);width:32px;height:32px;border:2px solid var(--ink);border-radius:50%;display:grid;place-items:center}& ol.flow b{display:block}
& .split{height:100%}
@media (min-width:760px){& .split{display:grid;grid-template-columns:minmax(290px,370px) minmax(0,1fr)}& .split>*{overflow:auto;min-height:0;overscroll-behavior:contain}& .split>.lhs{border-right:2px solid var(--ink)}}
@media (min-width:1100px){& .split{grid-template-columns:minmax(420px,480px) minmax(0,1fr)}}
@media (max-width:759px){& .split>.rhs{display:none}}
@media (max-height:480px) and (orientation:landscape){
 & .tabbed{flex-direction:row}& .tabs{flex-direction:column;flex:none;width:118px;border-bottom:0;border-right:1px solid var(--line);overflow:auto}& .tab{width:100%;border-bottom:0;border-left:4px solid transparent;padding:10px 8px;justify-content:flex-start;margin:0}& .tab[aria-selected=true]{border-left-color:var(--ink);background:var(--sheet)}
 & .tk{grid-template-rows:5px minmax(0,1fr);grid-template-columns:minmax(0,1fr) 208px}& .tk-bar{grid-column:1/-1}& .tk-foot{flex-direction:column;align-items:stretch;justify-content:flex-end;border-top:0;border-left:2px solid var(--ink);padding:12px calc(12px + var(--sr)) calc(12px + var(--sb)) 12px;overflow:auto}& .tk-foot p{flex:1 1 auto}& .tk-foot .btn{padding:10px}
 & .wrap{padding-top:10px}}
`;
const HAT = (c) => `<svg viewBox="0 0 32 32"><path d="M4 22c0-7 5-12 12-12s12 5 12 12z" fill="${c}" stroke="#15181a" stroke-width="1.800" stroke-linejoin="round"/><path d="M13 10.500V8h6v2.500M2 22.500h28v2.500H2z" fill="${c}" stroke="#15181a" stroke-width="1.800" stroke-linejoin="round"/></svg>`;

export function docKit(sim, id) {
  const ui = sim.ui, { h, icon } = ui; let state = null;
  if (!document.getElementById('css-' + id)) document.head.append(h('style', { id: 'css-' + id }, CSS.replace(/&(?=[ .])/g, '.app-' + id)));
  const K = {
    h, icon, html: (s, tag = 'div', c = '') => h(tag, { html: s, class: c || null }),
    addCss(css) { const k = 'css-' + id + '-x'; if (!document.getElementById(k)) document.head.append(h('style', { id: k }, css.replace(/&(?=[ .])/g, '.app-' + id))); },
    get(k, d) { return sim.state.get('apps.' + id + '.' + k, d); }, set(k, v) { sim.state.set('apps.' + id + '.' + k, v); },
    cell: (label, value, c) => h('div', { class: c }, h('small', null, label), value),
    cells: (n, ...kids) => h('div', { class: 'cells', style: { '--n': n } }, kids),
    fig: (svg, cap, note) => h('figure', null, h('div', { html: svg }), cap && h('figcaption', null, cap, note && h('span', null, note))),
    excerpt: (title, src, body) => h('div', { class: 'excerpt' }, h('header', null, title, src && h('span', null, src)), typeof body === 'string' ? h('div', { class: 'x', html: body }) : body),
    says: (who, text) => { const p = PEOPLE[who]; return h('div', { class: 'says' }, h('span', { class: 'hat', html: HAT(p[3]) }), h('header', null, h('b', null, p[0]), p[1] + ', ' + p[2]), text && h('p', null, text)); },
    pencil: (title, text) => h('div', { class: 'pencil' }, icon('pencil', 20), h('div', null, title && h('b', null, title), text)),
    stamp: (t, c) => h('span', { class: 'rs ' + c }, t),
    // Single-choice list. opts: [{t, sub, pts 0..1, why}]. With `live` the choice can be changed; otherwise it locks and explains itself.
    choose(opts, { onPick, live, picked, bestAt = 1 } = {}) {
      const box = h('div', { class: 'opts' }); let locked = false;
      const btns = opts.map((o, i) => h('button', { class: 'opt', type: 'button', data: { i }, 'aria-pressed': String(picked === i), onClick: () => {
        if (locked) return; btns.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
        if (!live) { locked = true; btns.forEach((b, j) => { const q = opts[j]; b.disabled = true; b.setAttribute('aria-pressed', 'false'); if (j === i) { b.classList.add(q.pts >= bestAt ? 'good' : 'bad'); mark(b, q.pts >= bestAt); } else if (q.pts >= bestAt) { b.classList.add('miss'); } else b.classList.add('fade'); if (q.why && (j === i || q.pts >= bestAt)) b.lastChild.append(h('em', null, q.why)); }); sim.audio.play(o.pts >= bestAt ? 'good' : 'bad'); }
        onPick?.(o, i);
      } }, h('span', { class: 'bx', html: TICK }), h('span', null, o.t, o.sub && h('small', null, o.sub))));
      box.append(...btns); return box;
    },
    // Multi-choice list. items: [{t, sub, ok:true|false|null, why}]. el.sel is a Set; el.reveal() marks it and returns {hit, miss, wrong}
    picks(items, { onChange, sel } = {}) {
      const el = h('div', { class: 'opts' }); el.sel = new Set(sel || []); let locked = false;
      const btns = items.map((o, i) => h('button', { class: 'opt sq', type: 'button', data: { i }, 'aria-pressed': String(el.sel.has(i)), onClick: () => { if (locked) return; el.sel.has(i) ? el.sel.delete(i) : el.sel.add(i); btns[i].setAttribute('aria-pressed', String(el.sel.has(i))); onChange?.(el.sel); } }, h('span', { class: 'bx', html: TICK }), h('span', null, o.t, o.sub && h('small', null, o.sub))));
      el.append(...btns);
      el.reveal = () => { locked = true; const r = { hit: 0, miss: 0, wrong: 0, total: items.filter((x) => x.ok).length }; items.forEach((o, i) => { const b = btns[i], on = el.sel.has(i); b.disabled = true; b.setAttribute('aria-pressed', 'false'); if (on && o.ok !== false) { b.classList.add('good'); mark(b, true); if (o.ok) r.hit++; } else if (on) { b.classList.add('bad'); mark(b, false); r.wrong++; } else if (o.ok) { b.classList.add('miss'); r.miss++; } else b.classList.add('fade'); if (o.why && (on || o.ok)) b.lastChild.append(h('em', null, o.why)); }); return r; };
      return el;
    },
    verdict: (kind, title, text) => h('div', { class: 'verdict' }, h('b', { class: 'v ' + kind }, title), text),
    // Task shell: progress line, scrolling body, action bar (a side rail in phone landscape)
    task(host, { title, steps, onExit }) {
      const bar = h('i'), main = h('div', { class: 'tk-main' }), foot = h('div', { class: 'tk-foot' }), counter = h('span', { class: 'tk-step' });
      const el = h('div', { class: 'tk' }, h('div', { class: 'tk-bar' }, bar), main, foot); host.replaceChildren(el);
      const T = {
        el, main, title, counter,
        show(n, kids, o = {}) { counter.textContent = o.done ? 'Result' : `${n} of ${steps}`; bar.style.width = (o.done ? 100 : (n - 1) / steps * 100) + '%'; main.replaceChildren(h('div', { class: o.bleed ? 'bleed' : 'tk-in' + (o.wide ? ' wide' : '') }, kids)); main.scrollTop = 0; T.foot(o.hint, o.go, o.alt); },
        foot(hint, go, alt) { foot.replaceChildren(h('p', null, hint || '')); for (const b of [alt, go]) if (b) foot.append(h('button', { class: 'btn ' + (b === go ? 'btn-primary' : 'btn-plain'), type: 'button', disabled: !!b.off, data: { act: b === go ? 'go' : 'alt' }, onClick: b.do }, b.label)); },
        add(...kids) { const box = main.firstChild; box.append(...kids.filter(Boolean)); const last = kids.filter(Boolean)[0]; requestAnimationFrame(() => last?.scrollIntoView({ block: 'nearest', behavior: 'instant' })); },
        // lines: [{t, note, got, max}]
        finish(taskId, { score, head, text, lines, after, again }) {
          score = Math.round(Math.max(0, Math.min(100, score))); const first = K.get('tasks.' + taskId + '.best') == null, best = Math.max(score, K.get('tasks.' + taskId + '.best', 0)); K.set('tasks.' + taskId, { best, last: score });
          T.show(steps, [h('div', { class: 'grade' }, h('div', { class: 'no' }, K.html('<svg viewBox="0 0 132 92" preserveAspectRatio="none"><path d="M30 14C62 2 112 6 124 34c10 28-24 50-62 51C28 86 4 70 7 45 10 24 34 10 74 9"/></svg>'), h('span', null, score)), h('div', null, h('h2', null, head), h('p', null, text))), after, h('h3', null, 'How it was marked'), h('ul', { class: 'rub' }, lines.map((q) => { const ok = q.got >= q.max * .8; return h('li', null, h('span', { class: ok ? 'ok' : 'no' }, icon(ok ? 'check' : 'x', 20)), h('span', null, h('b', null, q.t), q.note), h('span', { class: 'pt' }, Math.round(q.got) + ' / ' + q.max)); }))],
            { done: true, hint: first ? 'Saved to your record.' : 'Best score: ' + best, go: { label: 'Done', do: onExit }, alt: { label: 'Do it again', do: again } });
          sim.audio.play(score >= 70 ? 'success' : 'bad'); ui.apps.completeTask(id, taskId, score, { best }); return first;
        },
      }; return T;
    },
    taskCards: (tasks, start) => h('div', { class: 'tasks' }, tasks.map((t) => { const best = K.get('tasks.' + t.id + '.best'); return h('button', { class: 'task', type: 'button', data: { task: t.id }, onClick: () => start(t.id) }, h('div', null, h('h3', null, t.title), h('p', null, t.brief)), best != null ? h('span', { class: 'best' }, best) : icon('play', 26), h('div', { class: 'meta' }, h('span', null, t.roles.map((r) => sim.cfg.ROLES[r]?.name).filter(Boolean).slice(0, 2).join(', ')), h('span', null, best != null ? 'Best score' : 'About ' + t.mins + ' min'))); })),
    // App frame: tabs underneath, one pushed page or task on top. Returns the controls the app needs.
    frame(el, { bar, tools, tabs, title }) {
      const root = h('div', { class: 'view' }), h1 = bar?.querySelector('h1'); let mode = 'tabs', tabEl = null, cur = tabs[0].id; el.append(K.html(DEFS, 'span'), root);
      const set = (t, extra) => { if (h1) h1.textContent = t; tools?.replaceChildren(...(extra ? [extra] : [])); };
      const F = {
        tabs(sel) { mode = 'tabs'; if (sel) cur = sel; set(title); tabEl = ui.tabs(tabs.map((t) => ({ ...t, render: (b) => { cur = t.id; t.render(b); } })), cur); root.replaceChildren(tabEl); },
        page(t, ...kids) { mode = 'page'; set(t); root.replaceChildren(h('div', { class: 'scroll' }, kids)); },
        task(o) { mode = 'task'; const T = K.task(root, o); set(o.title, T.counter); return T; },
        back() { if (mode === 'tabs') return false; F.tabs(); return true; }, get mode() { return mode; }, root,
      }; return F;
    },
    kpi(key, d, why) { sim.score?.kpi?.(key, d, why); },
  };
  return K;
}
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l4.500 4.500L19 7"/></svg>', CROSS = TICK.replace('M5 12.500l4.500 4.500L19 7', 'M6 6l12 12M18 6L6 18');
const mark = (b, ok) => { b.querySelector('.bx').innerHTML = ok ? TICK : CROSS; };
const wide = () => matchMedia('(min-width:760px)').matches;

/* ---------- RFI-0412: the Level 4 corridor section, to scale, reused by the log and the chase task ---------- */
export const DUCTS = [{ w: 1000, h: 400 }, { w: 900, h: 450 }, { w: 1200, h: 350 }, { w: 1700, h: 250 }];
export const DRAIN_INVERT = 3480, SERVICE_LIMIT = 3000;
export const ductFit = (d) => ({ area: d.w * d.h / 1e6, ratio: Math.max(d.w, d.h) / Math.min(d.w, d.h), bottom: DRAIN_INVERT - 20 - (d.h + 100), fits: DRAIN_INVERT - 120 - d.h >= SERVICE_LIMIT });
export function plenum(d = DUCTS[0], beside = false) {
  const s = .108, X = (mm) => 32 + mm * s, Y = (mm) => 18 + (4200 - mm) * s * 1.35, f = ductFit(d), top = DRAIN_INVERT - 20, x0 = 150, W = d.w + 100;
  const tx = beside ? x0 + W + 120 : 1000 + 300, ty = beside ? 3120 : f.bottom - 20 - 100; const low = Math.min(f.bottom, beside ? 9999 : ty), bad = low < SERVICE_LIMIT;
  return g.svg(360, 262, 'Section through the Level 4 corridor plenum', [
    g.r(6, 2, 348, 16, 'conc'), g.t(180, 15, 'Underside of slab 4,200', 'm'),
    g.r(X(0) - 9, 18, 9, 216, 'gyp'), g.r(X(2700), 18, 9, 216, 'gyp'),
    g.r(X(0), Y(DRAIN_INVERT + 220), 2700 * s, 220 * s * 1.35, 'gal'), g.l(X(0), Y(DRAIN_INVERT + 110), X(2700), Y(DRAIN_INVERT + 110), 'cl'), g.t(X(1350), Y(DRAIN_INVERT + 110) + 5, '200 sanitary drain, slopes', 'm'),
    g.r(X(x0), Y(top), W * s, (d.h + 100) * s * 1.35, 'ins' + (f.fits ? '' : ' red')), g.r(X(x0 + 50), Y(top - 50), d.w * s, d.h * s * 1.35, 'w' + (f.fits ? '' : ' red')), g.t(X(x0 + W / 2), Y(top - 50 - d.h / 2) + 5, `${d.w.toLocaleString('en')} x ${d.h}`, 'm b'),
    g.r(X(tx), Y(ty + 100), 450 * s, 100 * s * 1.35, 'steel' + (!beside && ty < SERVICE_LIMIT ? ' red' : '')), beside ? g.t(X(tx + 225), Y(ty) + 15, 'Tray', 'm') : g.t(X(tx + 450) + 6, Y(ty + 50) + 5, 'Tray'),
    g.l(X(0), Y(SERVICE_LIMIT), X(2700), Y(SERVICE_LIMIT), 'dash blue'), g.t(X(2700) - 6, Y(SERVICE_LIMIT) + 16, 'Limit 3,000', 'e blue'),
    g.r(X(0), Y(2780), 2700 * s, 5, 'gal'), g.t(180, 259, 'Ceiling 2,750 above floor', 'm'),
    bad ? g.cloud(X(x0) - 5, Y(Math.max(low, 0) + 190), W * s + 12, 44) : '',
  ].join(''));
}

/* ---------- one drawn attachment per RFI ---------- */
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const DWG = {
  sleeve: () => g.svg(360, 220, 'Wall elevation showing exhaust sleeve', g.r(20, 20, 250, 180, 'conc') + g.c(140, 112, 60, 'red dash') + g.c(140, 112, 55, 'ins') + g.c(140, 112, 35, 'w hv') + g.c(140, 112, 40, 'lt dash') + g.t(140, 117, '350', 'm') + g.lead(140, 72, 282, 58, 'Sleeve 400|on S-100') + g.lead(192, 130, 282, 128, 'Pipe plus|wrap, 550') + g.dim(80, 190, 200, 190, 'Core 600', 'red')),
  backing: () => g.svg(360, 232, 'Stud wall elevation with backing', g.l(10, 212, 300, 212, 'hv') + many(7, (i) => g.r(24 + i * 42, 20, 6, 192, 'gal')) + g.r(24, 62, 258, 60, 'steel') + g.t(150, 97, 'Backing as drawn', 'm b') + g.c(90, 47, 5, 'red k') + g.c(216, 47, 5, 'red k') + g.cloud(74, 30, 158, 30) + g.dim(312, 212, 312, 122, '900') + g.dim(330, 212, 330, 62, '1,500') + g.dim(350, 212, 350, 47, '1,650', 'red') + g.t(153, 14, 'Headwall top anchors', 'm red')),
  lintel: () => g.svg(360, 230, 'Wall elevation with temporary opening', g.r(20, 20, 320, 190, 'conc') + g.r(90, 74, 180, 136, 'w') + g.r(70, 56, 220, 18, 'steel red') + g.t(180, 146, 'Opening for magnet', 'm') + g.t(180, 164, 'route', 'm') + g.dim(90, 196, 270, 196, '3,000') + g.dim(110, 210, 110, 74, '3,000') + g.t(180, 45, 'Lintel? Not shown on S-101', 'm red') + g.dim(70, 90, 90, 90, '', 'red') + g.t(66, 108, '200 bearing', 'red', 'transform="translate(-44 0)"')),
  reshore: () => g.svg(360, 230, 'Section through Levels 4 to 6', [[24, 'L6 pour 14'], [96, 'L5'], [168, 'L4']].map(([y, s], i) => g.r(20, y, 250, 16, i ? 'conc' : 'conc dash red') + g.t(280, y + 13, s, 'b')).join('') + many(7, (i) => g.l(38 + i * 36, 40, 38 + i * 36, 96, 'hv')) + many(4, (i) => g.l(38 + i * 72, 112, 38 + i * 72, 168, 'hv blue')) + g.t(280, 72, 'Shores') + g.t(280, 146, 'Reshores', 'blue') + g.t(145, 146, 'Can these come out?', 'm red') + g.t(145, 214, 'Section at grids 5 to 7', 'm')),
  holdopen: () => g.svg(360, 200, 'Plan of door 2134', g.r(20, 120, 90, 16, 'gyp') + g.r(210, 120, 130, 16, 'gyp') + g.r(110, 24, 7, 98, 'w hv') + g.p('M117 24A98 98 0 01210 121', 'lt dash') + g.r(117, 100, 26, 10, 'k') + g.lead(136, 104, 214, 66, 'Closer') + g.r(88, 30, 18, 14, 'red') + g.lead(90, 37, 78, 76, 'Wall holder', 'red') + g.t(160, 162, '2134', 'm b') + g.c(160, 157, 24) + g.t(214, 176, '45 min label')),
  finish: () => g.svg(360, 150, 'Finish schedule extract', g.t(12, 24, 'A-101  Finish schedule, Level 1', 'h') + [['Room', 'Wall', 'Base', 'Remark'], ['1002 Lobby', 'PT-1', 'TB-1', ''], ['1005 Corridor', 'PT-3', 'RB-2', 'Crash rail'], ['1006 Triage', 'PT-1', 'RB-2', '']].map((r, i) => (i === 2 ? g.r(8, 38 + i * 26, 344, 26, 'hlf ns') : '') + r.map((s, j) => g.t([12, 140, 200, 256][j], 56 + i * 26, s, (i ? '' : 'b') + ' n')).join('') + g.l(8, 64 + i * 26, 352, 64 + i * 26, 'lt')).join('')),
  embed: () => g.svg(360, 230, 'Plan of slab edge at grid E-7', g.p('M20 20H300V200H20z', 'conc') + g.r(210, 110, 90, 90, 'w') + many(4, (i) => g.c(222 + i * 22, 122, 5, 'k') + g.c(222 + i * 22, 188, 5, 'k')) + g.c(222, 144, 5, 'k') + g.c(222, 166, 5, 'k') + g.c(288, 144, 5, 'k') + g.c(288, 166, 5, 'k') + g.r(272, 132, 34, 46, 'steel red') + g.cloud(262, 122, 52, 64) + g.r(272, 48, 34, 46, 'steel blue dash') + g.dim(342, 155, 342, 71, 'Move 75', 'blue') + g.t(40, 60, 'L6 slab edge', 'b') + g.t(120, 160, 'Column E-7', 'm') + g.t(150, 220, 'Embed plate sits on two bars', 'm red')),
  neg: () => g.svg(360, 210, 'Plan of link bridge exhaust routes', g.r(130, 10, 90, 190, 'w hv') + g.t(175, 32, 'Link bridge', 'm b') + g.r(150, 92, 48, 34, 'gal') + g.t(174, 114, 'NAM', 'm b') + g.p('M198 104H270', 'red hv') + g.p('M262 98l9 6-9 6', 'red') + g.r(286, 82, 60, 44, 'w') + g.t(316, 100, 'Hospital', 'm') + g.t(316, 117, 'intake', 'm') + g.t(288, 72, 'Not here', 'm red') + g.p('M150 112H70V180', 'blue hv') + g.p('M64 172l6 9 6-9', 'blue') + g.t(8, 100, 'Route west,', 'blue') + g.t(8, 200, 'HEPA filtered', 'blue')),
  drain: () => g.svg(360, 210, 'Room 1014 on two sheets', [[8, 'A-101'], [186, 'P-101']].map(([x, s], i) => g.r(x, 34, 166, 130, 'w hv') + g.t(x + 83, 24, s, 'm h') + g.r(x + 100, 60, 52, 34, 'gal') + g.t(x + 126, 82, 'Shower', 'm') + g.t(x + 40, 150, '1014', 'm b') + (i ? g.cloud(x + 46, 86, 44, 44) + g.t(x + 83, 186, 'No drain, no pipe', 'm red') : g.c(x + 68, 108, 9, 'w') + g.l(x + 59, 108, x + 77, 108) + g.l(x + 68, 99, x + 68, 117) + g.lead(x + 68, 108, x + 20, 72, 'FD', '') + g.t(x + 83, 186, 'Floor drain shown', 'm'))).join('')),
  firestop: () => g.svg(360, 220, 'Section through shaft wall at copper pipe', g.r(150, 14, 15, 70, 'gyp') + g.r(185, 14, 15, 70, 'gyp') + g.r(150, 136, 15, 70, 'gyp') + g.r(185, 136, 15, 70, 'gyp') + g.r(20, 88, 310, 44, 'ins') + g.r(20, 97, 310, 26, 'gal') + g.r(146, 80, 58, 9, 'red k') + g.r(146, 131, 58, 9, 'red k') + g.t(86, 115, '100 copper', 'm') + g.lead(236, 90, 256, 48, '25 insulation|runs through') + g.lead(148, 136, 128, 176, 'Which listed|system?', 'red') + g.t(214, 196, '2 h shaft wall')),
  stairphoto: () => g.svg(360, 210, 'Unlabelled photo of a stair handrail', g.r(8, 8, 344, 176, 'gal') + many(6, (i) => g.p(`M${40 + i * 44} ${164 - i * 18}h44v-18`, 'hv')) + g.l(44, 118, 300, 14, 'hv') + many(6, (i) => g.l(58 + i * 44, 152 - i * 18, 58 + i * 44, 112 - i * 18)) + g.t(180, 204, 'IMG_2231: no level, no scale, no mark-up', 'm red')),
  plenum: () => plenum(),
  pad: () => g.svg(360, 210, 'Plan of switchgear on its pad', g.r(30, 40, 240, 110, 'conc') + g.r(40, 48, 220, 118, 'red dash') + many(4, (i) => g.l(40 + 55 * i, 48, 40 + 55 * i, 166, 'lt')) + g.t(150, 96, 'Switchgear, 4 sections', 'm b') + g.dim(290, 150, 290, 40, 'Pad 1,650') + g.dim(326, 166, 326, 48, 'Gear 1,800', 'red') + g.cloud(34, 144, 236, 28) + g.t(150, 198, 'Front overhangs the pad by 150', 'm red')),
  rating: () => g.svg(360, 210, 'Comms room on two sheets', [[8, 'A-103'], [186, 'G-003']].map(([x, s], i) => g.r(x + 14, 44, 136, 104, 'w ' + (i ? 'red hv dash' : 'hv')) + g.t(x + 82, 26, s, 'm h') + g.t(x + 82, 92, 'Comms', 'm') + g.t(x + 82, 110, '3216', 'm b') + (i ? g.t(x + 82, 172, '1 h separation', 'm red') : g.c(x + 14, 148, 14, 'w') + g.t(x + 14, 153, 'P1', 'm b') + g.t(x + 94, 172, 'P1: not rated', 'm'))).join('') + g.t(180, 200, 'Same three walls, two answers', 'm red')),
  bolts: () => g.svg(360, 220, 'Beam end connection with misaligned holes', g.r(20, 40, 210, 10, 'steel') + g.r(20, 164, 210, 10, 'steel') + g.r(20, 50, 210, 114, 'w') + g.r(236, 20, 18, 180, 'steel') + g.r(176, 66, 60, 82, 'gal') + many(3, (i) => g.c(204, 82 + i * 25, 7, 'w') + g.c(212, 82 + i * 25, 7, 'red')) + g.dim(204, 60, 212, 60, '') + g.t(150, 34, 'Holes 8 mm out of line', 'm red') + g.t(90, 112, 'W410 beam', 'm') + g.lead(246, 180, 268, 178, 'Column B-2')),
  anchor: () => g.svg(360, 220, 'Section at Level 5 slab edge', g.r(20, 96, 190, 34, 'conc') + g.t(100, 118, 'L5 slab', 'm b') + g.r(196, 70, 12, 26, 'steel') + g.r(196, 70, 60, 9, 'steel') + g.l(202, 96, 202, 118, 'red hv') + g.r(250, 14, 9, 190, 'ply gal') + g.t(268, 40, 'Temporary') + g.t(268, 57, 'enclosure') + g.dim(202, 146, 210, 146, '') + g.t(150, 170, 'Edge distance 60?', 'm red') + g.p('M330 90h-46M292 84l-9 6 9 6', 'blue') + g.t(300, 116, 'Wind', 'blue')),
  zvb: () => g.svg(360, 210, 'Plan at door 2203', g.r(10, 40, 120, 14, 'gyp') + g.r(210, 40, 140, 14, 'gyp') + g.r(123, 54, 7, 82, 'w hv') + g.p('M210 54A80 80 0 01130 134', 'lt dash') + g.p('M123 134A80 80 0 0150 54', 'red dash') + g.r(66, 54, 44, 10, 'red') + g.l(88, 64, 68, 104, 'lt red') + g.t(12, 120, 'Zone valve box', 'red') + g.t(170, 30, '2203', 'm b') + g.t(180, 170, 'Door opens 180 degrees and', 'm') + g.t(180, 188, 'parks over the box', 'm')),
  sleeves: () => g.svg(360, 220, 'Plan of sleeves beside a column', g.r(14, 14, 332, 170, 'conc') + g.r(40, 62, 70, 70, 'k') + g.t(75, 102, 'C-5', 'm b', 'style="fill:#fff;stroke:none"') + many(4, (i) => g.c(158 + i * 44, 97, 17, 'w')) + g.dim(158, 66, 202, 66, '220') + g.dim(110, 140, 141, 140, '165') + g.cloud(134, 74, 176, 46) + g.t(214, 170, 'Four 150 sleeves in a row', 'm red') + g.t(180, 206, 'S-001: ask if closer than 3 diameters', 'm')),
  wallpipe: () => g.svg(360, 230, 'Sketch SK-0419 plan of washroom wall', g.r(20, 60, 320, 20, 'gyp') + g.t(34, 50, 'Wall as built, A-104') + g.c(210, 98, 11, 'w hv') + g.l(196, 98, 224, 98, 'cl') + g.r(20, 82, 320, 30, 'red dash') + g.dim(290, 98, 290, 70, '140') + g.lead(214, 104, 236, 146, '100 drain, P-104') + g.dim(58, 112, 58, 82, '150', 'red') + g.t(34, 134, 'Proposed furring', 'red') + g.c(78, 186, 38, 'dash blue') + g.t(78, 191, '1,500', 'm blue') + g.t(130, 191, 'Turning space on A-441 stays clear', 'blue')),
};
/* ---------- the condition behind RFI-0419, as a site photo ---------- */
const fieldPhoto = () => g.svg(360, 270, 'Site photo: drain standing in front of the stud wall in room 4118', `
<rect width="360" height="270" fill="#a9aca9"/><rect width="360" height="26" fill="#8d918e"/><path d="M0 26h360v5H0z" fill="#767a78"/><path d="M0 206L360 206V270H0z" fill="#bdbfba"/><path d="M0 206h360v3H0z" fill="#8a8e8b"/>
<path d="M20 216l60 54M120 211l-14 59M260 211l28 59" stroke="#aeb0ab" stroke-width="2" fill="none"/>
${many(8, (i) => `<rect x="${10 + i * 47}" y="31" width="13" height="172" fill="#d5dade"/><rect x="${10 + i * 47}" y="31" width="3.500" height="172" fill="#f1f4f5"/><rect x="${20 + i * 47}" y="31" width="3" height="172" fill="#8f979c"/><ellipse cx="${16.5 + i * 47}" cy="92" rx="3.500" ry="6" fill="#7e858a"/><ellipse cx="${16.5 + i * 47}" cy="160" rx="3.500" ry="6" fill="#7e858a"/>`)}
<rect y="31" width="360" height="9" fill="#cfd5d8"/><rect y="198" width="360" height="10" fill="#cfd5d8"/><path d="M0 208h360" stroke="#7e858a" stroke-width="1.500"/>
<ellipse cx="203" cy="237" rx="27" ry="8" fill="#6f7370"/><rect x="184" y="26" width="38" height="211" fill="#2f3336"/><rect x="189" y="26" width="7" height="211" fill="#5a6065"/><rect x="180" y="118" width="46" height="26" fill="#9aa1a6"/><rect x="180" y="122" width="46" height="4" fill="#d6dbde"/><rect x="180" y="136" width="46" height="4" fill="#6c7378"/><path d="M180 26h46v7h-46z" fill="#6f7370"/>
<path d="M232 207l58 32" stroke="#ffd400" stroke-width="13"/><path d="M232 207l58 32" stroke="#15181a" stroke-width="13" stroke-dasharray="1.500 6.200" opacity=".650"/><rect x="284" y="224" width="38" height="36" rx="6" fill="#e2560f" transform="rotate(28 303 242)"/><rect x="291" y="231" width="24" height="22" rx="4" fill="#2c3033" transform="rotate(28 303 242)"/>
<g><rect x="236" y="170" width="82" height="25" fill="#fff" stroke="#15181a" stroke-width="1.500"/><text class="m b n" x="277" y="188">140 mm</text></g>
<rect x="8" y="240" width="164" height="23" fill="#15181acc"/><text class="n" x="15" y="256" style="fill:#fff">Room 4118, 5 Oct 14:20</text>`);

/* ---------- the log: 18 RFIs ---------- */
// court: whose move it is. 'us' = Kestrel Vale. st: open | returned | answered | closed | void
const T_ROY = 'Tamsin Roy Engineering', BRIGHT = 'Brightwater Structural', ARCH = 'Halden + Osei', US = 'Kestrel Vale';
const RFIS = [
  { n: '0401', t: 'B1 generator room: exhaust sleeve too small', st: 'closed', sent: '2026-09-08', due: '2026-09-17', done: '2026-09-14', from: 'hvac-ben', to: 'eng-priya', co: T_ROY, loc: 'B1, generator room, north wall', dwg: 'M-100, S-100', spec: '23 51 00', cost: 'Yes, $1,850', sched: 'None', art: 'sleeve', cap: 'Wall elevation, looking north',
    q: 'S-100 shows a 400 mm sleeve for the generator exhaust. The reviewed shop drawing is a 350 mm pipe with 100 mm insulation, 550 mm overall. Can the opening be enlarged to 600 mm by coring?', sug: 'Scan the wall, then core one 600 mm hole on the same centreline.',
    th: [['2026-09-10', 'struct-wes', 'No objection from structural. Scan first and send the scan before anyone cores. Do not cut more than one vertical bar.'], ['2026-09-14', 'eng-priya', 'Yes. 600 mm core on the same centreline is acceptable, subject to the structural conditions above.', 1]], learn: 'Read the conditions, not only the yes. "Scan first and send the scan" is now part of the work, and somebody has to be assigned to it.' },
  { n: '0402', t: 'L3 patient rooms: backing stops below headwall anchors', st: 'closed', sent: '2026-09-09', due: '2026-09-18', done: '2026-09-15', from: 'dry-tasha', to: 'arch-tomas', co: ARCH, loc: 'L3, all patient rooms', dwg: 'A-531', spec: '10 25 13', cost: 'None', sched: 'None', art: 'backing', cap: 'Headwall elevation',
    q: 'A-531 shows steel backing from 900 to 1,500 mm above the floor. The headwall shop drawing puts the top anchors at 1,650 mm. Should the backing be raised to 1,800 mm?', sug: 'Extend the backing to 1,800 mm in rooms not yet boarded.',
    th: [['2026-09-15', 'arch-tomas', 'Yes, extend to 1,800 mm in all patient rooms. A-531 will be updated in the next issue.', 1]], learn: 'Caught before board went up, so the fix was a strip of steel. After board and paint it would have been every headwall wall opened again.' },
  { n: '0403', t: 'L1 MRI: lintel over the magnet opening', st: 'answered', court: 'us', sent: '2026-09-10', due: '2026-09-21', done: '2026-09-28', from: 'fc-mateo', to: 'struct-wes', co: BRIGHT, loc: 'L1 east, MRI room', dwg: 'S-101, A-101', spec: '05 12 00', cost: 'Yes, pricing', sched: 'Yes, 3 days', art: 'lintel', cap: 'East wall, looking west',
    q: 'The magnet route needs a 3,000 x 3,000 mm opening left in the east wall. S-101 does not show a lintel. What lintel and bearing are required?', sug: 'W200 steel lintel with 200 mm bearing each side, left in place after the wall is closed.',
    th: [['2026-09-14', 'med-yuki', 'Magnet delivery is 18 January 2027. The opening has to be ready two weeks before that for the route check.'], ['2026-09-28', 'struct-wes', 'Use the W200 lintel as proposed, 200 mm bearing each side on grouted plates. Shop drawing required. See sketch SKS-22.', 1]], next: 'Added steel. Price it and log it as a potential change before Redhawk orders the lintel.', learn: 'Answered is not finished. The answer added work, so the ball came back to us to price it.' },
  { n: '0404', t: 'L5 reshores under pour 14: how long do they stay?', st: 'closed', sent: '2026-09-11', due: '2026-09-18', done: '2026-09-16', from: 'form-luis', to: 'struct-wes', co: BRIGHT, loc: 'L5, grids 5 to 7', dwg: 'S-001, reshoring plan RS-05', spec: '03 10 00', cost: 'None', sched: 'Possible', art: 'reshore', cap: 'Section, grids 5 to 7',
    q: 'Can the Level 5 reshores between grids 5 and 7 be removed before pour 14, or must they stay until the Level 6 slab reaches the strength on the reshoring plan?', sug: 'Leave them in and release with the Level 6 cylinder results.',
    th: [['2026-09-16', 'struct-wes', 'They stay. Release only in writing, after the Level 6 cylinders reach the strength on the reshoring plan.', 1]], learn: 'Anything about when temporary support can come out gets a written release from the engineer. Never a phone call.' },
  { n: '0405', t: 'L2 door 2134: closer and hold-open conflict', st: 'closed', sent: '2026-09-11', due: '2026-09-22', done: '2026-09-18', from: 'dry-tasha', to: 'arch-tomas', co: ARCH, loc: 'L2, sterile core', dwg: 'A-102', spec: '08 71 00', cost: 'Yes, $960', sched: 'None', art: 'holdopen', cap: 'Plan at door 2134',
    q: 'A-102 lists a closer and a wall-mounted holder on door 2134, which carries a 45 minute label. Should the holder be deleted and replaced with a magnetic hold-open released by the fire alarm?', sug: 'Magnetic hold-open tied to the fire alarm. One added device for Voltline.',
    th: [['2026-09-18', 'arch-tomas', 'Yes. Delete the wall holder and provide a magnetic hold-open released by fire alarm. Hardware set 9 revised.', 1]], learn: 'A labelled door has to close by itself in a fire. When hardware fights the label, the label wins and the designer picks the fix.' },
  { n: '0406', t: 'L1 corridor paint colour', st: 'void', sent: '2026-09-14', due: '2026-09-23', done: '2026-09-14', from: 'paint-dee', to: 'arch-tomas', co: ARCH, loc: 'L1, corridor 1005', dwg: 'A-101', spec: '09 91 23', cost: 'None', sched: 'None', art: 'finish', cap: 'Finish schedule, line 3',
    q: 'What colour is the Level 1 corridor?', sug: 'None given.',
    th: [['2026-09-14', 'pc-jun', 'Withdrawn before it went out. PT-3, on the finish schedule A-101. Sent Dee a marked-up copy.']], learn: 'The answer was in the set. Every needless RFI spends the architect\'s time and slows the ones that matter.' },
  { n: '0407', t: 'L6 slab edge: embed plate lands on column bars at E-7', st: 'closed', sent: '2026-09-14', due: '2026-09-23', done: '2026-09-17', from: 'rebar-kofi', to: 'struct-wes', co: BRIGHT, loc: 'L6, grid E-7', dwg: 'S-106, A-451', spec: '03 20 00', cost: 'None', sched: 'None', art: 'embed', cap: 'Plan at column E-7',
    q: 'The curtain wall embed at column E-7 sits on two column verticals. Can the plate move 75 mm north along the slab edge?', sug: 'Move 75 mm north. Clearline confirms the anchor slot covers it.',
    th: [['2026-09-15', 'glaze-ana', 'Confirmed. Our bracket has 90 mm of slot, so 75 mm works for us.'], ['2026-09-17', 'struct-wes', 'Acceptable. Do not bend or cut the column bars.', 1]], learn: 'Kofi checked with the glazier before asking the engineer, so one answer settled it for both trades.' },
  { n: '0408', t: 'Link bridge: where can the negative air machine exhaust?', st: 'closed', sent: '2026-09-15', due: '2026-09-22', done: '2026-09-22', from: 'hse-ife', to: 'icp-helen', co: ARCH, loc: 'L2, link bridge', dwg: 'ICRA plan 3', spec: '01 35 33', cost: 'Yes, $640', sched: 'None', art: 'neg', cap: 'Plan of the bridge enclosure',
    q: 'Can the negative air machine at the link bridge discharge through the east louvre, next to the hospital air intake?', sug: 'If not, duct it to the west side.',
    th: [['2026-09-22', 'icp-helen', 'Not on the east side. Duct it west, away from the hospital intake. Filter stays in place and the pressure log goes up on the enclosure door every shift.', 1]], learn: 'The person who can answer is not always the architect. Infection prevention owns anything that touches patient air.' },
  { n: '0409', t: 'L1 decontamination room 1014: floor drain on one sheet only', st: 'open', court: T_ROY, sent: '2026-09-17', due: '2026-09-28', from: 'plumb-rosa', to: 'eng-priya', co: T_ROY, loc: 'L1, room 1014', dwg: 'A-101, P-101', spec: '22 13 16', cost: 'Possible', sched: 'None yet', art: 'drain', cap: 'Same room, two sheets',
    q: 'A-101 shows a floor drain in room 1014. P-101 shows no drain and no pipe. Is the drain required?', sug: 'If it is, core the slab and connect to the B1 main below.',
    th: [['2026-09-18', 'eng-priya', 'Received. Checking with the architect.']], drive: 'Floor coring on Level 1 is planned for 16 November.', learn: 'This is the oldest open RFI, but the work it affects is five weeks away. Old is not the same as urgent.' },
  { n: '0410', t: 'B1 shaft: firestop system for insulated copper', st: 'closed', sent: '2026-09-18', due: '2026-09-29', done: '2026-09-24', from: 'fire-ola', to: 'arch-tomas', co: ARCH, loc: 'B1, mechanical shaft', dwg: 'A-501, M-100', spec: '07 84 13', cost: 'None', sched: 'None', art: 'firestop', cap: 'Section through the shaft wall',
    q: 'The 100 mm copper lines pass through the 2 hour shaft wall with 25 mm insulation running through. The listed system on A-501 is for bare pipe. Is a listed system for insulated pipe acceptable?', sug: 'Keep the insulation continuous and submit a tested system that matches.',
    th: [['2026-09-24', 'arch-tomas', 'Yes. Submit the listed system for insulated metal pipe through a 2 hour wall for review.', 1]], next: 'Followed up as submittal 07 84 13-04.', learn: 'The question was an RFI. The product and system that answer it are a submittal. They often travel in pairs.' },
  { n: '0411', t: 'Stair B handrail', st: 'returned', court: 'us', sent: '2026-09-21', due: '2026-09-30', from: 'pc-jun', to: 'arch-tomas', co: ARCH, loc: 'Stair B', dwg: 'None given', spec: '05 52 00', cost: 'Not stated', sched: 'Not stated', art: 'stairphoto', cap: 'Photo as sent',
    q: 'Handrail at stair B doesn\'t work. Please advise.', sug: 'None given.',
    th: [['2026-09-25', 'arch-tomas', 'I can\'t tell which flight or which rail, or what doesn\'t work. Please send the sheet, the level and what you measured.'], ['2026-09-28', 'pc-jun', 'Passed on from the field without checking it. That one is on me. Mateo is measuring the top landing on Level 3.']], next: 'Measure, mark up A-341 and send it again with one question.', learn: 'Four working days gone and nothing learned. No location, no sheet, no measurement, no question. Compare it with 0412.' },
  { n: '0412', t: 'L4 corridor: duct, drain and tray need the same space', st: 'open', court: T_ROY, sent: '2026-09-23', due: '2026-10-02', from: 'me-coord-viktor', to: 'eng-priya', co: T_ROY, loc: 'L4, north corridor, grid 4', dwg: 'M-104, P-104, E-104', spec: '23 31 13', cost: 'Possible', sched: 'Yes, drives L4 ceiling', art: 'plenum', cap: 'Section in the L4 north corridor, looking west', hot: 1,
    q: 'At grid 4 the supply main, the 200 mm sanitary drain and the cable tray do not fit above the 3,000 mm services limit. Can the duct be reshaped so all three fit?', sug: 'Keep the drain where it is, because it has to slope. Flatten the duct and shift the tray.',
    th: [['2026-09-25', 'eng-priya', 'Received, reviewing with electrical.'], ['2026-09-30', 'eng-priya', 'What is the measured invert of the 200 mm drain at grid 4? P-104 and the model are 80 mm apart. I can\'t size around it until I know.'], ['2026-10-02', 'pc-jun', 'Automatic reminder: this RFI is due today.'], ['2026-10-05', 'pc-jun', 'Automatic reminder: this RFI is 1 day overdue.']], drive: 'Duct main starts hanging Tuesday 13 October. Three fittings have to be released for fabrication by noon Thursday 8 October.', learn: 'Read the thread before you chase. Who is really waiting for whom?' },
  { n: '0413', t: 'B1 electrical room: switchgear deeper than its pad', st: 'open', court: BRIGHT, sent: '2026-09-25', due: '2026-10-06', from: 'elec-sunny', to: 'struct-wes', co: BRIGHT, loc: 'B1, main electrical room', dwg: 'S-100, E-100', spec: '26 23 00', cost: 'Yes, pricing', sched: 'Possible', art: 'pad', cap: 'Plan of the housekeeping pad',
    q: 'The reviewed switchgear shop drawing is 1,800 mm deep. The pad on S-100 is 1,650 mm. Can the pad be extended 200 mm at the front with doweled concrete?', sug: 'Dowel and extend 200 mm. The front clearance on E-100 still works.',
    th: [['2026-09-29', 'struct-wes', 'Looking at the dowel layout. Expect to reply on the 6th.']], drive: 'Pad has to be cured before the switchgear is set (PO-0117).', learn: 'Equipment changes size between design and purchase. Compare every reviewed shop drawing with the pad, the door and the route in.' },
  { n: '0414', t: 'L3 support rooms: wall rating differs between sheets', st: 'answered', court: 'us', sent: '2026-09-28', due: '2026-10-07', done: '2026-10-05', from: 'asuper-noor', to: 'arch-tomas', co: ARCH, loc: 'L3, rooms 3201, 3209, 3216', dwg: 'A-103, G-003', spec: '09 21 16', cost: 'Yes, not priced', sched: 'Yes, board starts 8 Oct', art: 'rating', cap: 'Room 3216 on two sheets', hot: 1,
    q: 'A-103 tags the walls of linen 3201, housekeeping 3209 and comms 3216 as P1, not rated. G-003 shows a 1 hour separation around the same rooms. Which governs?', sug: 'If 1 hour is required, use wall type P3 from A-501.',
    th: [['2026-10-05', 'arch-tomas', 'G-003 governs. Build the walls of rooms 3201, 3209 and 3216 as type P3, 1 hour, full height to the slab. Doors and frames to carry a 45 minute label. Provide fire dampers where ducts pass through these walls. This answer does not authorise a change in price or time.', 1]], next: 'Tell the trades before board starts on Thursday, update the set and log the change.', learn: 'One answer, five trades. It is worth nothing until the people holding the screw guns know about it.' },
  { n: '0415', t: 'Steel wing: bolt holes 8 mm out of line at beam B-2', st: 'open', court: BRIGHT, sent: '2026-09-29', due: '2026-10-08', from: 'steel-jo', to: 'struct-wes', co: BRIGHT, loc: 'Diagnostic wing, level 1, grid B-2', dwg: 'S-301', spec: '05 12 00', cost: 'None to owner', sched: 'Possible', art: 'bolts', cap: 'Beam end at column B-2',
    q: 'Three holes in the beam end are 8 mm out of line with the connection plate. Can the plate be replaced with one drilled to suit, field welded to the column?', sug: 'New shop-drilled plate, field welded and inspected. Beam stays shored until accepted.',
    th: [], drive: 'Deck on bay 2 starts 12 October.', learn: 'Never let a crew ream, burn or weld a connection to make it fit. The engineer owns the connection, so the engineer picks the repair.' },
  { n: '0416', t: 'L4 to L5: fixing the temporary enclosure to the slab edge', st: 'open', court: BRIGHT, sent: '2026-09-30', due: '2026-10-09', from: 'asuper-noor', to: 'struct-wes', co: BRIGHT, loc: 'L4 and L5, south face', dwg: 'S-105, A-451', spec: '01 50 00', cost: 'Possible', sched: 'Yes, drywall L3 and L4', art: 'anchor', cap: 'Section at the slab edge',
    q: 'Can the temporary enclosure posts be anchored to the slab edge at 1,200 mm centres, 60 mm from the edge?', sug: 'If not, bolt through the slab 150 mm in with a plate washer.',
    th: [['2026-10-02', 'struct-wes', 'Send me the wind load your enclosure supplier used and I can answer.'], ['2026-10-02', 'asuper-noor', 'Sent. Calculation sheet attached, 2 pages.']], drive: 'Curtain wall for these floors is three weeks late. No enclosure, no drywall.', learn: 'How we keep the weather out is our call. Drilling into the structure to do it is the engineer\'s.' },
  { n: '0417', t: 'L2 OR corridor: zone valve box hidden behind door 2203', st: 'open', court: T_ROY, sent: '2026-10-01', due: '2026-10-13', from: 'medgas-eli', to: 'eng-priya', co: T_ROY, loc: 'L2, OR corridor', dwg: 'MG-102, A-102', spec: '22 63 13', cost: 'Possible', sched: 'None yet', art: 'zvb', cap: 'Plan at door 2203',
    q: 'When door 2203 is held open its west leaf covers the medical gas zone valve box for that operating room. Can the box move 900 mm west, clear of the door?', sug: 'Move 900 mm west. Same stud bay height, no change to the zone.',
    th: [], learn: 'Staff have to see and reach that valve in an emergency, with the doors in any position. Good field coordinators swing every door in their head.' },
  { n: '0418', t: 'L6 pour 14: sleeve group beside column C-5', st: 'open', court: BRIGHT, sent: '2026-10-05', due: '2026-10-07', from: 'form-luis', to: 'struct-wes', co: BRIGHT, loc: 'L6, grid C-5', dwg: 'S-106, S-001, P-106', spec: '03 30 00', cost: 'None', sched: 'Yes, pour 14', art: 'sleeves', cap: 'Plan at column C-5', hot: 1,
    q: 'Four 150 mm sleeves sit in a row 220 mm apart, 165 mm from column C-5. Is added reinforcing required, and if so what?', sug: 'Two extra 20M bars each side, top and bottom, 1,500 mm long. Kofi has them on the deck.',
    th: [['2026-10-05', 'struct-wes', 'Seen. I will have an answer before noon Wednesday. Please send a photo with a tape on it.']], drive: 'Pre-pour sign-off is Wednesday afternoon. Pour is Thursday 05:00, 210 m3.', learn: 'Short date, honest reason, phoned as well as sent. That is what a real urgent RFI looks like.' },
];
const ST = { open: ['Open', 'blue'], returned: ['Returned to us', 'red'], answered: ['Answered', 'green'], closed: ['Closed', 'grey'], void: ['Withdrawn', 'grey'] };

/* ---------- task 1: write RFI-0419 ---------- */
const WRITE = [
  { k: 'title', label: 'Title', max: 10, ask: 'Pick a title', hint: 'In the log this line is all anyone sees.', opts: [
    { t: 'Problem with pipe on Level 4', pts: .2, why: 'Which pipe, which room? Nobody can sort or find this later.' },
    { t: 'Architect drew the washroom wall in the wrong place', pts: .1, why: 'It blames someone before asking anything. That puts the reader on defence.' },
    { t: 'L4 room 4118: drain stands 140 mm outside the washroom wall', pts: 1, why: 'Where, what and how much, in one line.' },
    { t: 'URGENT plumbing question, please respond', pts: .1, why: 'If every title says urgent, none of them are.' }] },
  { k: 'question', label: 'Question', max: 30, ask: 'What exactly are you asking?', hint: 'One question the architect can answer in a sentence.', own: true, opts: [
    { t: 'What should we do about the drain in room 4118?', pts: .5, why: 'One question, but it hands over all the thinking. Expect a slow answer or a question back.' },
    { t: 'Can the wall be furred out, is the tile layout still good, who pays for the studs, and what is the paint colour here?', pts: .2, why: 'Four questions. One will get answered and the RFI will be closed.' },
    { t: 'Can the west washroom wall in room 4118 be furred out 150 mm to enclose the 100 mm drain, as shown on sketch SK-0419?', pts: 1, why: 'One question. The answer can be a single word.' },
    { t: 'Why was the wall not lined up with the drain when the drawings were done?', pts: 0, why: 'Blame, and no answer to it would let the crew carry on.' }] },
  { k: 'facts', label: 'Background', max: 15, multi: true, ask: 'Which facts belong in it?', hint: 'Only what the reader needs, and only what you have checked.', opts: [
    { t: 'A-104 puts the wall centreline 3,500 mm east of grid 3.', ok: true },
    { t: 'The plumbing designer never checked the architectural plan.', ok: false, why: 'Opinion about people. Say what the drawings show.' },
    { t: 'P-104 puts the drain 3,640 mm east of grid 3.', ok: true },
    { t: 'Measured on site 5 October: both are built where their own sheet shows them.', ok: true, why: 'This tells the reader it is a drawing conflict and not a layout mistake.' },
    { t: 'Rosa\'s crew is frustrated and lost half a day.', ok: false, why: 'True, but it does not help anyone answer. Lost time goes in the daily report.' },
    { t: 'Rooms 4112 to 4124 checked. Only 4118 is affected.', ok: true, why: 'Now the architect knows the size of the problem.' },
    { t: 'This has probably happened on other floors too.', ok: false, why: 'A guess. Check first, then report what you found.' }] },
  { k: 'refs', label: 'Drawings', max: 15, multi: true, ask: 'Which sheets do you reference?', hint: 'The reader should be able to open exactly these and nothing else.', opts: [
    { t: 'A-104', sub: 'Level 4 floor plan', ok: true }, { t: 'P-104', sub: 'Level 4 plumbing plan', ok: true }, { t: 'A-441', sub: 'Enlarged patient washroom plan, shows the turning space', ok: true }, { t: 'E-104', sub: 'Level 4 power plan', ok: false, why: 'Nothing on it bears on the question.' }, { t: 'A-301', sub: 'Building elevations', ok: false, why: 'Nothing on it bears on the question.' }, { t: 'See the full drawing set', sub: '412 sheets', ok: false, why: 'That is asking the architect to do your search.' }] },
  { k: 'fix', label: 'Suggested solution', max: 15, ask: 'What do you suggest?', hint: 'You stood in the room. The architect did not.', opts: [
    { t: 'Please advise.', pts: 0, why: 'The two most expensive words in an RFI. You know more about this room than anyone reading it.' },
    { t: 'We will box it in ourselves unless we hear by Friday.', pts: 0, why: 'Silence is not permission. If the turning space comes out short, you own the tear-out.' },
    { t: 'Core a new hole and move the drain 140 mm into the wall.', pts: .5, why: 'Possible, but it cuts a structural slab and reopens tested pipe. Offer the simple fix first.' },
    { t: 'Fur out the wall 150 mm for its full length. The 1,500 mm turning space on A-441 stays clear, with 60 mm to spare.', pts: 1, why: 'A fix, checked against the thing most likely to stop it.' }] },
  { k: 'impact', label: 'Impact', max: 10, ask: 'Cost and schedule impact?', hint: 'Say what you know today. It protects both sides.', opts: [
    { t: 'No impact.', pts: .1, why: 'Extra framing is extra cost. Say "none" today and it is hard to ask for it later.' },
    { t: 'Cost: about 6 labour hours plus material, to be confirmed. Schedule: framing in 4118 on hold, 7 working days of float.', pts: 1, why: 'Specific, modest and honest. It can be updated.' },
    { t: 'Major cost and delay to the whole floor. All rights reserved.', pts: .1, why: 'One washroom wall. Cry wolf here and nobody listens on the L4 corridor.' }] },
  { k: 'need', label: 'Answer needed by', max: 5, ask: 'When do you need the answer?', hint: 'Work back from the activity it holds up.', opts: [
    { t: 'Today, urgent.', pts: .2, why: 'There is float. Save urgent for pour 14.' },
    { t: 'As soon as possible.', pts: .2, why: 'No date means it goes to the bottom of the pile.' },
    { t: 'Thursday 15 October. In-wall inspection for this room is 19 October.', pts: 1, why: 'A real date with the reason beside it.' }] },
];
// Plain rules a coordinator applies when reading a question before it goes out
export function lintQuestion(s) {
  const n = (s.match(/\?/g) || []).length, words = s.trim().split(/\s+/).filter(Boolean).length;
  return [
    ['Exactly one question', n === 1], ['Says where: room or wall', /4\s?-?\s?118|washroom|west wall/i.test(s)], ['Points to a sheet or sketch', /\b[AMPES]-?\d{3}\b|SK-?\d+|sketch|drawing/i.test(s)],
    ['Can be answered yes or no, or with one fact', /\b(can|may|is|are|does|do|should|will|which|confirm)\b[^?]*\?/i.test(s) && !/advise|what should we do/i.test(s)], ['No blame', !/fault|wrong|mistake|error|careless|never checked|failed|who (is|will) pay|your (team|people)/i.test(s) && words > 3], ['12 to 60 words', words >= 12 && words <= 60],
  ].map(([t, ok]) => ({ t, ok }));
}
export function gradeWrite(d) {
  return WRITE.map((f) => {
    let p = 0, note = 'Left blank.';
    if (f.multi) { const s = d[f.k] || [], hit = s.filter((i) => f.opts[i].ok).length, bad = s.filter((i) => f.opts[i].ok === false), tot = f.opts.filter((o) => o.ok).length; p = Math.max(0, hit / tot - bad.length * .34); note = bad.length ? f.opts[bad[0]].why : hit < tot ? 'Missing: ' + f.opts.find((o, i) => o.ok && !s.includes(i)).t : 'Everything needed and nothing else.'; }
    else if (f.own && typeof d[f.k] === 'string') { const l = lintQuestion(d[f.k]), ok = l.filter((x) => x.ok).length; p = d[f.k].trim() ? ok / l.length : 0; note = ok === l.length ? 'Your own words, and it passes every check.' : 'Your own words. Missing: ' + l.filter((x) => !x.ok).map((x) => x.t.toLowerCase()).join('; ') + '.'; }
    else if (d[f.k] != null) { p = f.opts[d[f.k]].pts; note = f.opts[d[f.k]].why; }
    return { k: f.k, t: f.label, max: f.max, got: Math.round(p * f.max * 10) / 10, note };
  });
}
const writeText = (f, d) => { const v = d[f.k]; if (v == null) return null; if (f.multi) return v.map((i) => f.opts[i].t); return typeof v === 'string' ? v : f.opts[v].t; };

/* ---------- task 2: triage ---------- */
const BINS = { rfi: ['RFI', 'A designer has to decide'], set: ['In the drawings', 'The answer already exists'], sub: ['Submittal', 'A product or shop drawing to review'], chg: ['Change', 'New or different scope'], mm: ['Means and methods', 'Ours or the trade\'s to decide'] };
const TRIAGE = [
  { who: 'dry-tasha', q: 'What wall type goes between rooms 3110 and 3111?', a: 'set', src: 'A-103 and A-501', art: () => g.svg(360, 180, 'Plan extract with wall tag', g.r(16, 20, 150, 140, 'w hv') + g.r(166, 20, 178, 140, 'w hv') + g.t(90, 92, '3110', 'm b') + g.t(256, 92, '3111', 'm b') + g.r(161, 20, 10, 140, 'gyp') + g.c(166, 132, 16, 'hlf') + g.t(166, 137, 'P2', 'm b n') + g.t(180, 176, 'A-501: P2 = 92 stud, two layers each side, insulated', 'm')), why: 'The tag is on the plan and the type is on A-501.', act: 'Send Tasha the two sheet numbers and show her how to read the tag. Thirty seconds.' },
  { who: 'spr-pete', q: 'The structural sheet and my sheet both use the same corner of stair B. There\'s a beam exactly where my standpipe goes.', a: 'rfi', src: 'S-105 and FP-105', art: () => g.svg(360, 180, 'Stair corner with beam and standpipe at the same point', g.r(30, 20, 16, 150, 'conc') + g.r(30, 20, 220, 16, 'conc') + g.r(46, 44, 150, 26, 'steel') + g.t(206, 62, 'Landing beam, S-105') + g.c(72, 57, 15, 'red hv') + g.lead(72, 72, 100, 134, '100 standpipe, FP-105', 'red') + g.cloud(50, 36, 46, 42)), why: 'Two design documents want the same space, and only the designers can choose which one moves.', act: 'Write one RFI to the architect, copy structural and fire protection, and suggest which side of the beam works.' },
  { who: 'paint-dee', q: 'Can I use my regular epoxy in the soiled utility rooms? Same colour, different maker from the spec.', a: 'sub', src: 'Spec 09 96 00', text: '<p><b>2.1 Products</b></p><p>A. High-performance coating: two-part epoxy. Products listed on the schedule, <mark>or approved equal</mark>.</p><p>B. Proposed equals: submit product data and a colour sample <mark>before ordering</mark>.</p>', why: 'She is offering a product for review. The spec already says how: product data and a sample.', act: 'Ask Dee for the data sheet and a draw-down card, then send it through the register as a proposed equal.' },
  { who: 'owner-ruth', q: 'The nurses would like a second hand sink at the Level 3 station. Can you put it through as an RFI?', a: 'chg', src: 'A-103 and P-103', art: () => g.svg(360, 160, 'Nurse station plan with one sink', g.p('M40 130V40H320V130', 'hv') + g.r(76, 56, 44, 30, 'w') + g.c(98, 71, 9) + g.t(98, 106, 'Drawn, priced', 'm') + g.r(256, 56, 44, 30, 'red dash') + g.t(278, 106, 'New', 'm red') + g.t(180, 152, 'Level 3 nurse station', 'm b')), why: 'Nothing is unclear. She wants something that is not in the contract.', act: 'Thank her, log it as an owner request, get it drawn and priced, and wait for written approval.' },
  { who: 'form-luis', q: 'For pour 14, do we start at the east end or beside the hoist?', a: 'mm', src: 'Spec 03 30 00', text: '<p><b>3.4 Placing concrete</b></p><p>A. Place in a continuous operation between approved construction joints.</p><p>B. <mark>Sequence and equipment are the contractor\'s responsibility.</mark> Show construction joints on the pour drawing.</p>', why: 'The engineer cares about joints, strength and cover. Which end you start from is ours.', act: 'Settle it with Luis, Ray and the pump operator at the pre-pour meeting, and write it on the pour plan.' },
  { who: 'plumb-rosa', q: 'How high do I set the patient washroom sinks?', a: 'set', src: 'A-532, mounting heights', text: '<p><b>Mounting heights, patient washroom</b></p><p>Grab bar, side: 850 mm to centre<br><mark>Lavatory rim: 850 mm</mark><br>Mirror, bottom edge: 1,000 mm<br>Soap dispenser: 1,100 mm</p>', why: 'There is a mounting height schedule. Fixture heights almost always live in one place.', act: 'Point Rosa to A-532 and pin a copy on the Level 3 board so nobody asks twice.' },
  { who: 'glaze-ana', q: 'My engineer finished the stamped anchor calculations for the Level 5 brackets. Who signs off on them?', a: 'sub', src: 'Spec 08 44 13', text: '<p><b>1.4 Delegated design</b></p><p>A. Design anchors for the loads on S-002.</p><p>B. <mark>Submit calculations sealed by a professional engineer</mark> with the shop drawings, before fabrication.</p>', why: 'The contract gave this design to the glazier. The proof comes back as a submittal.', act: 'Check the loads match S-002, stamp it as reviewed by us, and send it to the architect and structural engineer.' },
  { who: 'rebar-kofi', q: 'The coring crew cut two dowels at column D-3. Can I drill and epoxy new ones in?', a: 'rfi', src: 'S-103 and site photo', art: () => g.svg(360, 180, 'Column base with two cut dowels', g.r(20, 124, 320, 42, 'conc') + many(6, (i) => (i === 2 || i === 3) ? g.l(92 + i * 34, 124, 92 + i * 34, 116, 'red hv') : g.l(92 + i * 34, 124, 92 + i * 34, 40, 'hv')) + g.cloud(144, 96, 66, 32) + g.t(180, 30, 'Column D-3, 6 dowels, 2 cut', 'm b') + g.t(180, 158, 'L3 slab', 'm')), why: 'It is our mistake, but it changes the structure. The engineer has to accept the repair before it happens.', act: 'Lena opens a non-conformance report, Kofi proposes the repair, and the RFI asks Brightwater to accept it. The cost is ours.' },
];

/* ---------- task 3: chase RFI-0412 ---------- */
const CHASE_MSG = [
  { t: 'RFI-0412 needs an answer by noon on Thursday 8 October.', ok: true, why: 'A date and a time.' },
  { t: 'This is the third reminder and your office is holding up the job.', ok: false, why: 'Not even true: she was waiting for us. And it goes on the record.' },
  { t: 'It releases three duct fittings. The main starts hanging Tuesday 13 October.', ok: true, why: 'Tells her why the date is real.' },
  { t: 'You asked for the drain invert on 30 September and we missed it. Measured today at grid 4: 3,480 mm above the floor.', ok: true, why: 'Own the miss, then give the number.' },
  { t: 'We suggest 1,200 x 350 mm duct with the tray beside it. Section attached.', ok: true, why: 'She can say yes instead of designing it.' },
  { t: 'If we don\'t hear back we will go ahead with our option.', ok: false, why: 'Air flow is her responsibility. Silence is not permission.' },
  { t: 'I\'m free at 14:00 today for a 15 minute call with Viktor, Ben and Rosa. I will write up what we agree in the RFI.', ok: true, why: 'Talk to settle it, write to record it.' },
];

/* ---------- task 4: distribute RFI-0414 ---------- */
const DIST = [
  { t: 'Plumbline Interiors', sub: 'Tasha Greene, framing and board', a: 'act', why: 'Board to the slab and a second layer each side, starting Thursday.' },
  { t: 'Northfork Mechanical', sub: 'Ben Achterberg, sheet metal', a: 'act', why: 'Fire dampers with access doors, where ducts already run.' },
  { t: 'Embergard', sub: 'Ola Nilsen, firestopping', a: 'act', why: 'Every pipe and duct through these walls now needs a listed system.' },
  { t: 'Latchwork Door & Hardware', sub: 'Door and frame supplier', a: 'act', why: 'Three frames and doors change to a 45 minute label, and the wall is thicker.' },
  { t: 'Voltline Electric', sub: 'Sunny Gill, electrical', a: 'act', also: 'info', why: 'Boxes in a rated wall have to be protected and kept apart.' },
  { t: 'Levelbest Floors', sub: 'Ivan Petrescu, flooring', a: 'off', why: 'Nothing changes for the floor. Copying everyone teaches people to stop reading.' },
  { t: 'Noor Haddad', sub: 'Assistant superintendent, interiors', a: 'act', why: 'She runs the board crew. She has to hold three rooms.' },
  { t: 'Lena Kowalski', sub: 'Quality coordinator', a: 'info', also: 'act', why: 'Her in-wall checklist now includes damper and firestop checks.' },
  { t: 'Dana Whitlock', sub: 'Project manager', a: 'act', also: 'info', why: 'There is money in it, and she owns the change log.' },
  { t: 'Highline Crane', sub: 'Walt Jennings, tower crane', a: 'off', why: 'Nothing in these three rooms is lifted by the crane.' },
];
const UPD = [
  { t: 'Post RFI-0414 on sheets A-103 and G-003 in the field set', ok: true, why: 'The next person to open A-103 has to see it.' }, { t: 'Door schedule: label and frame depth for three doors', ok: true, why: 'The supplier builds from this line.' }, { t: 'Duct drawings for Level 3: add the dampers', ok: true, why: 'And the model, so the access doors get space.' }, { t: 'In-wall inspection checklist for the three rooms', ok: true, why: 'Lena inspects what the list says.' },
  { t: 'Site safety plan', ok: false, why: 'The rating is about the finished building, not how we work.' }, { t: 'Schedule: hold and board the three rooms after the dampers', ok: true, why: 'New work has to have a place in the sequence.' }, { t: 'Record set, so the as-builts show 1 hour walls', ok: true, why: 'The hospital will cut into these walls for the next 50 years.' }, { t: 'Reissue every Level 3 sheet yourself', ok: false, why: 'The architect issues drawings. We post the answer and track it.' },
];

/* ---------- app ---------- */
const TASKS = [
  { id: 'chase', title: 'Chase RFI-0412', brief: 'Open nine days and holding the Level 4 ceiling. Find out why, get it answered.', mins: 5, roles: ['project-coordinator', 'project-manager'] },
  { id: 'write-rfi', title: 'Write RFI-0419', brief: 'A drain stands outside its wall in room 4118. Turn what you saw into one clear question.', mins: 5, roles: ['project-coordinator', 'field-coordinator'] },
  { id: 'triage', title: 'Is it really an RFI?', brief: 'Eight people ask you eight questions. Send each one down the right road.', mins: 4, roles: ['project-coordinator', 'field-coordinator', 'superintendent'] },
  { id: 'distribute', title: 'An answer that changes the work', brief: 'RFI-0414 came back and Level 3 boards on Thursday. Who must know, and who pays?', mins: 5, roles: ['project-coordinator', 'project-manager', 'superintendent'] },
];
const CSS_RFI = `
& .sum{display:grid;grid-template-columns:repeat(5,auto);background:var(--paper);border-bottom:2px solid var(--ink)}& .sum button{padding:7px 9px 6px;text-align:left;border-right:1px solid var(--line);font-size:14px;line-height:1.2;color:var(--ink-2);min-height:58px}& .sum b{display:block;font:700 28px/1 var(--head);color:var(--ink)}& .sum .red b{color:var(--red)}& .sum button[aria-pressed=true]{background:var(--hl);color:var(--ink)}
& .row{display:grid;grid-template-columns:50px minmax(0,1fr) auto;gap:1px 10px;width:100%;text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);background:var(--paper);align-items:baseline}& .row .n{font:700 21px/1.1 var(--head)}& .row .tt{font-weight:600;font-size:16px;line-height:1.28}& .row .sb{grid-column:2;grid-row:2;font-size:14px;line-height:1.35;color:var(--ink-2)}& .row .age{grid-row:1/3;grid-column:3;font:700 21px/1.1 var(--head);text-align:right;white-space:nowrap}& .row .age small{font:500 13px/1 var(--body);display:block;color:var(--ink-2)}& .row .age.red,& .row .age.red small{color:var(--red)}
& .row.on{background:var(--hl)}& .row.on .sb,& .row.on .age small{color:var(--ink)}& .row.done .tt{font-weight:500;color:var(--ink-2)}& .row.done .n{color:var(--ink-3)}& .row .us{color:var(--red);font-weight:700}
& .lh{display:flex;justify-content:space-between;padding:10px 12px 5px;font-size:14px;font-weight:600;color:var(--ink-2)}
& .post{display:grid;grid-template-columns:40px minmax(0,1fr);gap:0 10px;padding:12px 14px;border-top:1px solid var(--line)}& .post header{font-size:14px;color:var(--ink-2);line-height:1.3;display:flex;justify-content:space-between;gap:8px}& .post header b{display:block;font-size:15px;color:var(--ink)}& .post p{margin:5px 0 0}& .post.off{outline:2px solid var(--green);outline-offset:-5px;padding-bottom:16px}& .post.off .rs{margin-top:9px;font-size:16px}
& button.post{width:100%;text-align:left;background:#fff;border:1.500px solid #a9afb2;border-radius:4px;font:inherit}& button.post.good{border:2px solid var(--green)}& button.post.bad{border:2px solid var(--red)}
& .duo{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}@media (min-width:980px){& .duo{grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start}& .duo>.side{position:sticky;top:0}}
& .draft{border:2px solid var(--ink);background:#fff}& .draft>header{display:flex;justify-content:space-between;align-items:baseline;padding:7px 12px;border-bottom:1px solid var(--ink);font-size:14px;color:var(--ink-2)}& .draft>header b{font:700 24px/1 var(--head);color:var(--ink)}& .draft button{display:block;width:100%;text-align:left;padding:7px 12px;border-bottom:1px solid var(--line);min-height:44px;font-size:15px;line-height:1.35}& .draft button:last-child{border-bottom:0}& .draft small{display:block;font-size:13px;color:var(--ink-2)}& .draft .cur{background:var(--hl)}& .draft .cur small{color:var(--ink)}& .draft .none{color:var(--ink-3)}& .draft ul{margin:0;padding-left:18px}& .draft .note{color:var(--red);font-weight:600;margin-top:3px}
& textarea{width:100%;min-height:112px;border:2px solid var(--ink);border-radius:4px;padding:10px 12px;font:16px/1.4 var(--body);background:#fff;color:var(--ink);-webkit-user-select:text;user-select:text;resize:vertical;display:block}& .lint{list-style:none;padding:0;margin:8px 0 0;display:grid;gap:4px 14px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));font-size:15px}& .lint li{display:flex;gap:7px;align-items:center;color:var(--ink-2)}& .lint li.ok{color:var(--green);font-weight:600}
& .bins{display:grid;gap:8px;grid-template-columns:1fr 1fr}& .bins .opt{grid-template-columns:minmax(0,1fr);gap:0;font-weight:700}& .bins .opt small{font-weight:500}& .bins .opt:last-child{grid-column:1/-1}& .bins .bx{display:none}@media (min-width:760px){& .bins{grid-template-columns:repeat(5,1fr)}& .bins .opt:last-child{grid-column:auto}}@media (max-height:480px) and (orientation:landscape){& .tri{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}& .tri>*{align-content:start}& .tri .says{margin:0}& .bins{grid-template-columns:repeat(2,1fr)}& .bins .opt:last-child{grid-column:1/-1}}
& .chain{display:grid;gap:0;border:2px solid var(--ink);background:#fff}& .chain>div{display:grid;grid-template-columns:92px minmax(0,1fr);border-top:1px solid var(--line);font-size:15px;line-height:1.3}& .chain>div:first-child{border-top:0}& .chain>div>*{padding:8px 11px}& .chain>div>b{border-right:1px solid var(--line);font:700 18px/1.2 var(--head);white-space:nowrap}& .chain .now{background:var(--hl)}
& .size{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}& .size button,& .seg button{min-height:48px;border:1.500px solid #a9afb2;border-radius:4px;background:#fff;font-weight:600;font-size:15px;line-height:1.15;padding:4px}& .size button[aria-pressed=true],& .seg button[aria-pressed=true]{background:var(--hl);border-color:var(--ink)}& .seg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px}
& .read{display:grid;grid-template-columns:repeat(3,1fr);border:1px solid var(--ink);background:#fff}& .read div{padding:7px 10px;border-right:1px solid var(--line);font:700 22px/1.1 var(--head)}& .read div:last-child{border-right:0}& .read small{display:block;font:500 13px/1.25 var(--body);color:var(--ink-2)}& .read .no{color:var(--red)}& .read .ok{color:var(--green)}
& .who{background:#fff;border:1px solid var(--ink)}& .who>div{display:grid;gap:6px;padding:9px 12px;border-top:1px solid var(--line)}& .who>div:first-child{border-top:0}& .who b{font-size:16px}& .who small{display:block;color:var(--ink-2);font-size:14px}& .who .res{font-size:15px}& .who .res.g{color:var(--green)}& .who .res.r{color:var(--red)}@media (min-width:640px){& .who>div{grid-template-columns:minmax(0,1fr) 330px;align-items:center}& .who .res{grid-column:1/-1}}
& .money{width:100%;border-collapse:collapse;background:#fff;border:1px solid var(--ink);font-size:15px}& .money td{padding:7px 11px;border-top:1px solid var(--line)}& .money td:last-child{text-align:right;font-weight:600;white-space:nowrap}& .money tr:first-child td{border-top:1px solid var(--ink)}& .money tr:last-child td{border-top:2px solid var(--ink);font-weight:700}
& .two{display:grid;gap:12px;align-items:start;grid-template-columns:repeat(auto-fit,minmax(min(285px,100%),1fr))}& .tri{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}& .tri>*{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}`;

/* ---------- log state: the base list plus whatever the player has changed by finishing tasks ---------- */
function logRows(get) {
  const done = (id) => get('tasks.' + id + '.best') != null;
  const list = RFIS.map((r) => ({ ...r, th: [...r.th] }));
  if (done('chase')) { const r = list.find((x) => x.n === '0412'), when = get('tasks.chase.best') >= 70 ? '2026-10-08' : '2026-10-13'; Object.assign(r, { st: 'answered', court: 'us', done: when, next: 'Release the three fittings to Northfork and post the answer on M-104.' }); r.th.push(['2026-10-06', 'pc-jun', 'We missed your question of 30 September, sorry. Measured today: invert is 3,480 mm above the floor at grid 4. Section attached with a 1,200 x 350 mm duct and the tray beside it.'], [when, 'eng-priya', 'Agreed. 1,200 x 350 mm for the 6 m either side of grid 4, tray to the north side. Same free area, pressure drop is acceptable. Update M-104 on the record set.', 1]); }
  if (done('distribute')) { const r = list.find((x) => x.n === '0414'); Object.assign(r, { st: 'closed', court: null, next: 'Distributed 6 October. Potential change PCO-062 opened.' }); r.th.push(['2026-10-06', 'pc-jun', 'Distributed to Plumbline, Northfork, Embergard, Latchwork and Voltline. Board on hold in 3201, 3209 and 3216 only. PCO-062 opened for pricing.']); }
  const d = get('draft419'); if (d?.sent) { const s = gradeWrite(d).reduce((a, x) => a + x.got, 0), good = s >= 80; list.push({ n: '0419', t: writeText(WRITE[0], d) || 'Untitled', st: good ? 'answered' : s >= 55 ? 'open' : 'returned', court: good ? 'us' : s >= 55 ? ARCH : 'us', sent: TODAY, due: '2026-10-15', done: good ? '2026-10-08' : null, from: 'pc-jun', to: 'arch-tomas', co: ARCH, loc: 'L4, room 4118', dwg: (writeText(WRITE[3], d) || []).join(', ') || 'None given', spec: '22 13 16', cost: d.impact === 1 ? 'About 6 h, to confirm' : 'See text', sched: d.impact === 1 ? 'Room on hold' : 'See text', art: 'wallpipe', cap: 'Sketch SK-0419', q: writeText(WRITE[1], d) || 'No question written.', sug: writeText(WRITE[4], d) || 'None given.', bg: writeText(WRITE[2], d), th: [reply419(s)], learn: good ? 'You wrote this one. Two days from question to answer.' : 'You wrote this one. Run the task again and compare the reply.' }); }
  return list.map((r) => { const live = r.st === 'open' || r.st === 'returned', end = r.done || TODAY; return { ...r, live, age: workdays(r.sent, end > TODAY ? TODAY : end), late: r.st === 'open' || r.st === 'returned' ? workdays(r.due, TODAY) : 0, ours: r.court === 'us' }; });
}
const reply419 = (s) => s >= 80 ? ['2026-10-08', 'arch-tomas', 'Yes. Fur out as shown on SK-0419. Keep the 1,500 mm turning space clear and carry the tile around the new corner. This answer does not authorise a change in price or time.', 1] : s >= 55 ? ['2026-10-09', 'arch-tomas', 'I need more before I can answer. Which wall, how far out is the pipe, and what do you propose?'] : ['2026-10-13', 'arch-tomas', 'Returned. I can\'t find a question here that I can answer. Please send the location, the sheets and what you measured.'];

function mount(el, { sim, params, tools, bar }) {
  const K = docKit(sim, 'rfi'), { h, icon } = K; K.addCss(CSS_RFI);
  let filter = 'live', sel = null, F;

  const done = (id) => K.get('tasks.' + id + '.best') != null, rows = () => logRows(K.get);
  const FILTERS = { live: (r) => r.live || r.ours, ours: (r) => r.ours, late: (r) => r.late > 0, money: (r) => /^Yes|^Possible|^About/.test(r.cost), all: () => true };

  function row(r) {
    const [st] = ST[r.st], who = r.ours ? h('span', { class: 'us' }, 'Our move') : r.live ? r.court : null;
    return h('button', { class: 'row' + (r.live || r.ours ? '' : ' done') + (sel === r.n ? ' on' : ''), type: 'button', data: { rfi: r.n }, onClick: () => openRfi(r.n) }, h('span', { class: 'n' }, r.n), h('span', { class: 'tt' }, r.t), h('span', { class: 'age' + (r.late > 0 ? ' red' : '') }, r.age, h('small', null, r.late > 0 ? r.late + ' late' : r.live ? 'open' : 'days')), h('span', { class: 'sb' }, st, who && ', ', who, /^Yes|^Possible|^About/.test(r.cost) && ', cost', /^Yes|^Possible|^Room/.test(r.sched) && ', schedule'));
  }
  function logTab(box) {
    const all = rows(), count = (f) => all.filter(FILTERS[f]).length, lhs = h('div', { class: 'lhs' }), rhs = h('div', { class: 'rhs' });
    const draw = () => {
      const list = all.filter(FILTERS[filter]).sort((a, b) => b.late - a.late || (b.live - a.live) || b.n.localeCompare(a.n));
      const cell = (f, n, t, c) => h('button', { type: 'button', class: c, data: { filter: f }, 'aria-pressed': String(filter === f), onClick: () => { filter = f; draw(); } }, h('b', null, n), t);
      lhs.replaceChildren(h('div', { class: 'sum' }, cell('live', count('live'), 'live'), cell('ours', count('ours'), 'our move', count('ours') ? 'red' : ''), cell('late', count('late'), 'overdue', count('late') ? 'red' : ''), cell('money', count('money'), 'cost'), cell('all', all.length, 'all')),
        h('div', { class: 'lh' }, h('span', null, 'No. and subject'), h('span', null, 'Working days')), h('div', null, list.map(row)), list.length ? '' : h('p', { class: 'empty' }, 'Nothing here. That is a good day.'));
    };
    if (wide() && !sel) sel = '0412'; draw(); if (wide()) rhs.append(h('div', { class: 'wrap' }, doc(all.find((r) => r.n === sel) || all[0]))); box.append(h('div', { class: 'split' }, lhs, rhs));
  }
  function openRfi(n) {
    sel = n; const r = rows().find((x) => x.n === n); if (!r) return; seen(n);
    if (wide() && F.mode === 'tabs' && F.root.querySelector('.split')) { const s = F.root.querySelector('.split'); s.querySelectorAll('.row').forEach((b) => b.classList.toggle('on', b.dataset.rfi === n)); const rhs = s.querySelector('.rhs'); rhs.replaceChildren(h('div', { class: 'wrap' }, doc(r))); rhs.scrollTop = 0; } else F.page('RFI-' + n, h('div', { class: 'wrap' }, doc(r)));
  }
  const seen = (n) => { const s = K.get('seen', {}); if (!s[n]) K.set('seen', { ...s, [n]: 1 }); };
  const post = (t, tag = 'div', o) => { const p = PEOPLE[t[1]]; return h(tag, { class: 'post' + (t[3] ? ' off' : ''), ...o }, h('span', { class: 'hat', html: HAT(p[3]) }), h('div', null, h('header', null, h('span', null, h('b', null, p[0]), p[2]), fmt(t[0], { dow: 1 })), h('p', null, t[2]), t[3] && K.stamp('Official answer', 'green'))); };

  /* the RFI itself, laid out like the form that goes to the architect */
  function doc(r) {
    const [st, col] = ST[r.st], from = PEOPLE[r.from], to = PEOPLE[r.to]; const task = { '0412': 'chase', '0414': 'distribute' }[r.n], todo = task && !done(task) ? TASKS.find((t) => t.id === task) : null;
    return h('article', { class: 'sheet' },
      h('div', { class: 'docno' }, h('div', null, h('small', null, 'Request for information'), h('b', null, 'RFI-' + r.n)), K.stamp(st, col)), h('div', { class: 'in', style: { paddingTop: '2px' } }, h('h3', null, r.t)),
      K.cells(3, K.cell('Sent', fmt(r.sent)), K.cell('Answer needed', fmt(r.due), r.late > 0 ? 'red' : ''), K.cell(r.live ? 'Open' : 'Took', r.age + ' working days', r.late > 0 ? 'red' : ''), K.cell('From', [from[0], h('small', null, from[2])]), K.cell('To', [to[0], h('small', null, to[2])]), K.cell('Ball in court', r.ours ? 'Kestrel Vale' : r.court || 'Nobody, done', r.ours ? 'red' : ''), K.cell('Location', r.loc, 'full'), K.cell('Drawings', r.dwg, 'span2'), K.cell('Spec', r.spec), K.cell('Cost impact', r.cost, 'span2'), K.cell('Schedule', r.sched)),
      h('div', { class: 'in' }, h('h4', null, 'Question'), h('p', { style: { fontSize: '17px', margin: '5px 0 12px' } }, r.q), r.bg?.length && [h('h4', null, 'Background'), h('ul', { style: { margin: '4px 0 12px', paddingLeft: '20px' } }, r.bg.map((x) => h('li', null, x)))], h('h4', null, 'Suggested solution'), h('p', { style: { margin: '5px 0 0' } }, r.sug)),
      h('div', { class: 'in' }, h('div', { class: 'figs' }, K.fig(r.n === '0412' && done('chase') ? plenum(DUCTS[2], true) : DWG[r.art](), r.cap, 'Attachment 1'), r.n === '0419' && K.fig(fieldPhoto(), 'Room 4118', 'Attachment 2'))),
      h('div', { class: 'in', style: { paddingBottom: '8px' } }, h('h4', null, 'Thread')), r.th.length ? r.th.map((t) => post(t)) : h('p', { style: { padding: '0 14px 12px' } }, 'No reply yet.'),
      (r.drive || r.next) && h('div', { class: 'in' }, r.drive && h('p', null, h('b', null, 'What it holds up. '), r.drive), r.next && h('p', null, h('b', null, 'Next step. '), r.next)),
      h('div', { class: 'in' }, K.pencil('What to learn from it', r.learn)), todo && h('div', { class: 'in' }, h('button', { class: 'btn btn-primary', type: 'button', style: { width: '100%' }, data: { start: todo.id }, onClick: () => start(todo.id) }, todo.title)));
  }

  function guideTab(box) {
    const li = (b, t) => h('li', null, h('span', null, h('b', null, b), t));
    box.append(h('div', { class: 'wrap' }, h('div', { class: 'two' }, h('section', { class: 'sheet' }, h('div', { class: 'in' }, h('h3', null, 'The life of an RFI'), h('ol', { class: 'flow', style: { marginTop: '8px' } },
      li('Look it up', 'Plan, enlarged plan, details, schedules, spec, earlier RFIs. Half of all questions stop here on a good site.'), li('Go and look', 'Tape, photo, room number. Check the rooms either side so you know how big the problem is.'), li('Write one question', 'Location, sheets, what you measured, what you suggest, what it holds up, a real date.'), li('Send it and track it', 'The log says whose move it is. If they ask you something, the move is yours, even if the log says otherwise.'), li('Read the answer twice', 'Look for conditions and for new work hiding inside a yes.'), li('Tell the trades', 'Post it on the drawing, change the schedule, open a potential change if there is money in it, then close it.')))),
    h('section', { class: 'sheet' }, h('div', { class: 'in' }, h('h3', null, 'Five roads for a question'), h('ol', { class: 'flow', style: { marginTop: '8px' } }, Object.entries(BINS).map(([k, [t, s]]) => li(t, { rfi: 'The drawings conflict, are silent or can\'t be built. ' + s + '.', set: 'Show them the sheet. ' + s + '.', sub: 'Samples, product data, calculations, proposed equals. ' + s + '.', chg: 'It was never in the contract. Log it, price it, get it signed.', mm: 'How, in what order and with what equipment. ' + s + ', with the superintendent.' }[k])))), h('div', { class: 'in' }, K.pencil('An answer is not a change order', 'If an answer adds work, the price and time still need the owner\'s written approval through the change process in the contract.'))))));
  }

  /* ---------- write-rfi ---------- */
  function writeTask() {
    const T = F.task({ title: 'Write RFI-0419', steps: WRITE.length + 2, onExit: leave }), d = { sent: false }; let reviewed = false;
    const draft = (cur, notes) => h('div', { class: 'draft' }, h('header', null, h('b', null, 'RFI-0419'), 'Draft, to Tomas Halden'), WRITE.map((f, i) => { const v = writeText(f, d); return h('button', { type: 'button', class: cur === i ? 'cur' : null, data: { edit: f.k }, onClick: () => step(i, notes != null) }, h('small', null, f.label), v == null || !v.length ? h('span', { class: 'none' }, cur === i ? 'Writing this now' : 'Empty') : Array.isArray(v) ? h('ul', null, v.map((x) => h('li', null, x))) : v, notes?.[f.k] && h('div', { class: 'note' }, notes[f.k])); }));
    const intro = () => T.show(1, [h('h2', null, 'Something doesn\'t line up'), K.says('fc-mateo', 'Room 4118, west washroom wall. The studs are where the architect drew them. Rosa\'s drain is where the plumbing sheet has it. They miss each other by 140. I put a tape on it.'), h('div', { class: 'two' }, K.fig(fieldPhoto(), 'What Mateo sent you', 'Looking west'), K.fig(DWG.wallpipe(), 'His sketch', 'SK-0419')), h('p', null, 'You are writing to the architect. He has forty other questions today and has not been in this room since the slab was poured.')], { wide: true, hint: 'The wall can\'t be closed until this is settled.', go: { label: 'Start writing', do: () => step(0) } });
    function step(i, editing) {
      const f = WRITE[i], side = h('div', { class: 'side' }), left = h('div', { class: 'stack' });
      const ready = () => f.multi ? d[f.k]?.length > 0 : typeof d[f.k] === 'string' ? d[f.k].trim().length > 8 : d[f.k] != null;
      const go = () => T.foot(f.hint, { label: editing ? 'Back to draft' : 'Next', off: !ready(), do: () => editing ? review() : i + 1 < WRITE.length ? step(i + 1) : review() }, i || editing ? { label: 'Back', do: () => editing ? review() : step(i - 1) } : null);
      const upd = () => { side.replaceChildren(draft(i)); go(); };
      left.append(h('h2', null, f.ask));
      if (f.multi) left.append(K.picks(f.opts, { sel: d[f.k], onChange: (s) => { d[f.k] = [...s].sort((a, b) => a - b); upd(); } }));
      else {
        const own = f.own && h('div', { class: 'own' }), list = K.choose(f.opts, { live: true, picked: typeof d[f.k] === 'number' ? d[f.k] : null, onPick: (o, j) => { d[f.k] = j; own && closed(); upd(); } }); left.append(list);
        const lint = h('ul', { class: 'lint' }), closed = () => own.replaceChildren(h('button', { class: 'btn btn-plain', type: 'button', data: { own: 1 }, onClick: () => { list.querySelectorAll('.opt').forEach((b) => b.setAttribute('aria-pressed', 'false')); d[f.k] = ''; opened(); upd(); } }, icon('pencil', 18), 'Write it in your own words'));
        const relint = () => lint.replaceChildren(...lintQuestion(d[f.k] || '').map((x) => h('li', { class: x.ok ? 'ok' : null }, icon(x.ok ? 'check' : 'minus', 18), x.t)));
        const opened = () => { own.replaceChildren(h('textarea', { 'aria-label': 'Your question', placeholder: 'Can the west washroom wall...', maxlength: '400', value: null, onInput: (e) => { d[f.k] = e.target.value; relint(); side.replaceChildren(draft(i)); go(); } }), lint); own.firstChild.value = d[f.k] || ''; relint(); };
        if (own) { typeof d[f.k] === 'string' ? opened() : closed(); left.append(own); }
      }
      if (i > 0 && i < 6) left.append(h('details', null, h('summary', { style: { minHeight: '44px', display: 'flex', alignItems: 'center', fontWeight: 600, color: 'var(--blue)' } }, 'Look at the photo and sketch again'), h('div', { class: 'two' }, K.fig(fieldPhoto(), 'Room 4118'), K.fig(DWG.wallpipe(), 'SK-0419'))));
      T.show(i + 2, [h('div', { class: 'duo' }, left, side)], { wide: true }); upd();
    }
    function review(notes) {
      const g0 = gradeWrite(d); T.show(WRITE.length + 2, [h('h2', null, 'Read it as if you were the architect'), notes && K.says('pc-jun', Object.keys(notes).length ? 'Close. I marked what I would fix. Tap a line to change it.' : 'Nothing to add. Send it.'), draft(-1, notes || {})], { hint: notes ? 'Tap any line to edit it.' : 'Asking a colleague to read it costs nothing.', go: { label: 'Send RFI', do: send }, alt: reviewed ? null : { label: 'Ask Jun to check', do: () => { reviewed = true; const bad = g0.filter((x) => x.got < x.max * .99).sort((a, b) => (b.max - b.got) - (a.max - a.got)).slice(0, 3); review(Object.fromEntries(bad.map((x) => [x.k, x.note]))); } } });
    }
    function send() {
      d.sent = true; const lines = gradeWrite(d), score = lines.reduce((a, x) => a + x.got, 0), rep = reply419(score); K.set('draft419', JSON.parse(JSON.stringify(d)));
      const days = workdays(TODAY, rep[0]), first = T.finish('write-rfi', { score, head: score >= 80 ? `Answered in ${days} days` : score >= 55 ? 'A question back' : 'Returned', text: score >= 80 ? 'He could say yes without leaving his desk. Framing carries on in 4118 with float to spare.' : score >= 55 ? `${days} days gone and you have to write again. The float in this room is 7 days.` : `${days} days gone. The wall is still open and the in-wall inspection is now at risk.`, lines: lines.map((x) => ({ t: x.t, note: x.note, got: x.got, max: x.max })), after: h('div', { class: 'sheet' }, post(rep)), again: writeTask });
      if (first) K.kpi('schedule', score >= 80 ? 1 : score >= 55 ? 0 : -1, 'RFI-0419, room 4118');
    }
    intro();
  }

  /* ---------- triage ---------- */
  function triageTask() {
    const T = F.task({ title: 'Is it really an RFI?', steps: TRIAGE.length, onExit: leave }), res = []; let looked = 0;
    const card = (i) => {
      const c = TRIAGE[i]; let open = false, answered = false; const look = h('div'), after = h('div', { class: 'stack' });
      const showDoc = () => { if (open) return; open = true; if (!answered) looked++; look.replaceChildren(K.excerpt(c.src, 'From the current set', c.art ? K.html(c.art()) : c.text)); };
      look.append(h('button', { class: 'btn btn-plain', type: 'button', style: { width: '100%' }, data: { look: 1 }, onClick: showDoc }, icon('eye', 20), 'Check the drawings and specs first'));
      const btns = Object.entries(BINS).map(([k, [t, s]]) => h('button', { class: 'opt', type: 'button', data: { bin: k }, onClick: () => { if (answered) return; answered = true; const ok = k === c.a; res.push(ok); btns.forEach((b) => { b.disabled = true; const q = b.dataset.bin; b.classList.add(q === c.a ? 'good' : q === k ? 'bad' : 'fade'); }); showDoc(); sim.audio.play(ok ? 'good' : 'bad'); after.append(K.verdict(ok ? 'g' : 'r', ok ? 'Right. ' + BINS[c.a][0] : 'It is: ' + BINS[c.a][0].toLowerCase(), h('span', null, c.why, ' ', h('b', null, 'What you do: '), c.act))); T.foot(`${res.filter(Boolean).length} of ${res.length} right so far`, { label: i + 1 < TRIAGE.length ? 'Next question' : 'See the result', do: () => i + 1 < TRIAGE.length ? card(i + 1) : end() }); requestAnimationFrame(() => after.scrollIntoView({ block: 'nearest' })); } }, h('span', null, t, h('small', null, s))));
      T.show(i + 1, [h('div', { class: 'tri' }, h('div', null, K.says(c.who, c.q), look), h('div', null, h('div', { class: 'bins' }, btns), after))], { hint: 'Which road does this question take?' });
    };
    const end = () => {
      const right = res.filter(Boolean).length, look = Math.min(1, looked / 6); T.finish('triage', { score: right * 11 + look * 12, head: `${right} of 8`, text: right >= 7 ? 'The architect got two RFIs instead of eight. Both were worth his time.' : 'Every wrong turn costs somebody a week: a needless RFI, a missed change, or a decision nobody made.',
        lines: [...TRIAGE.map((c, i) => ({ t: BINS[c.a][0] + ': ' + PEOPLE[c.who][0], note: c.q, got: res[i] ? 11 : 0, max: 11 })), { t: 'Checked the set before deciding', note: `${looked} of 8 times. Look first, even when you think you know.`, got: look * 12, max: 12 }], again: triageTask });
    };
    card(0);
  }

  /* ---------- chase ---------- */
  function chaseTask() {
    const T = F.task({ title: 'Chase RFI-0412', steps: 6, onExit: leave }), S = []; const note = (t, got, max, n) => S.push({ t, got, max, note: n });
    const quiz = (n, top, opts, title, max, next, hint) => T.show(n, [...top, K.choose(opts, { onPick: (o) => { note(title, o.pts * max, max, o.why); T.foot(hint || '', { label: 'Continue', do: next }); } })], { hint });
    const s1 = () => quiz(1, [h('h2', null, 'Tuesday 07:20. Two answers are overdue'), h('div', { class: 'chain' }, h('div', null, h('b', null, '0409'), h('span', null, h('b', null, 'Floor drain in room 1014. '), '13 working days open. Floor coring is planned for 16 November.')), h('div', null, h('b', null, '0412'), h('span', null, h('b', null, 'L4 corridor duct, drain and tray. '), '9 working days open. Three duct fittings must be released by noon Thursday so hanging can start Tuesday 13 October.'))), h('h3', null, 'Which do you chase first?')], [
      { t: 'RFI-0409. It is the oldest.', pts: 0, why: 'Its work is five weeks away. Send a polite reminder, but not first.' }, { t: 'RFI-0412. It holds up work next week.', pts: 1, why: 'Rank by what it holds up and how soon, not by age. This one has two days left.' }, { t: 'Both at once, same email.', pts: .3, why: 'Two subjects in one message and the easy one gets answered.' }], 'Picked the one that hurts first', 15, s2, 'Look at what each one holds up.');
    const s2 = () => {
      const r = RFIS.find((x) => x.n === '0412'), out = h('div'); let locked = false;
      const items = r.th.map((t, i) => post(t, 'button', { type: 'button', data: { post: i }, onClick: () => { if (locked) return; locked = true; const ok = i === 1; items[i].classList.add(ok ? 'good' : 'bad'); items[1].classList.add('good'); sim.audio.play(ok ? 'good' : 'bad'); note('Read the thread before calling', ok ? 20 : 6, 20, ok ? 'You found the unanswered question of 30 September.' : 'The answer was in the message of 30 September.'); out.append(K.verdict(ok ? 'g' : 'o', ok ? 'There it is' : 'Look at 30 September', 'Priya asked for the drain invert four working days ago. Nobody replied, and our own system kept sending her reminders. The log says the ball is in her court. It is in ours.')); T.foot('If you had phoned to complain, this is when it would have become embarrassing.', { label: 'Get her the number', do: s3 }); requestAnimationFrame(() => out.scrollIntoView({ block: 'nearest' })); } }));
      T.show(2, [h('h2', null, 'Read the thread before you pick up the phone'), h('p', null, 'Tap the message that explains why this is stuck.'), h('div', { class: 'opts' }, items), out], { hint: 'Who is waiting for whom?' });
    };
    const s3 = () => quiz(3, [h('h2', null, 'Priya needs the invert of the drain at grid 4'), h('p', null, 'The invert is the inside bottom of the pipe. The plumbing sheet and the model are 80 mm apart.'), K.fig(plenum(), 'As drawn', 'Section at grid 4, looking west')], [
      { t: 'Send her the number from the model.', pts: .2, why: 'The model is one of the two numbers she doesn\'t trust. That is why she asked.' }, { t: 'Tell her it is on P-104.', pts: 0, why: 'She already told you P-104 and the model disagree.' }, { t: 'Ask Rosa to measure the installed pipe with a laser this morning, and get Sam to cut a new section with it.', pts: 1, why: 'Rosa shoots it in ten minutes: 3,480 mm above the floor. The model was right, P-104 was 80 mm low.' }, { t: 'Ask Priya to come to site and measure it.', pts: .3, why: 'She might come, next week. The pipe is over our heads right now.' }], 'Got a measured number', 15, s4, 'What settles it: a drawing, a model or a tape?');
    const s4 = () => {
      let di = 0, beside = false, tries = 0; const pic = h('div'), rd = h('div', { class: 'read' }), out = h('div');
      const szs = DUCTS.map((d, i) => h('button', { type: 'button', data: { duct: i }, onClick: () => { di = i; tries++; draw(); } }, d.w.toLocaleString('en'), h('br'), 'x ' + d.h)), tr = ['Tray below', 'Tray beside'].map((t, i) => h('button', { type: 'button', data: { tray: i }, onClick: () => { beside = !!i; draw(); } }, t));
      const good = () => ductFit(DUCTS[di]).fits && beside && di === 2;
      const draw = () => {
        const f = ductFit(DUCTS[di]), low = beside ? f.bottom : f.bottom - 120; pic.replaceChildren(K.fig(plenum(DUCTS[di], beside), 'Try it', 'Drain measured at 3,480')); szs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === di))); tr.forEach((b, i) => b.setAttribute('aria-pressed', String(!!i === beside)));
        rd.replaceChildren(h('div', { class: low >= SERVICE_LIMIT ? 'ok' : 'no' }, h('small', null, 'Lowest point, limit 3,000'), low.toLocaleString('en')), h('div', { class: f.area >= .404 ? 'ok' : 'no' }, h('small', null, 'Free area, need 0.405 m2'), f.area.toFixed(3)), h('div', { class: f.ratio <= 4 ? 'ok' : 'no' }, h('small', null, 'Width to height, 4 or less'), f.ratio.toFixed(1) + ' : 1'));
        T.foot(good() ? 'It fits. Offer it, don\'t impose it: air flow is Priya\'s call.' : 'All three readings have to be green.', { label: 'Suggest this', off: !good(), do: () => { note('Offered a solution that fits', 15, 15, 'Flatter duct, same area, tray beside it. The drain stays because it has to slope.'); s5(); } });
      };
      T.show(4, [h('h2', null, 'Now make it easy to say yes'), h('p', null, 'The drain has to slope, so it stays. Change the duct and the tray until everything clears the 3,000 mm limit.'), h('div', { class: 'two' }, pic, h('div', { class: 'stack' }, h('div', { class: 'size' }, szs), h('div', { class: 'seg' }, tr), rd)), out]); draw();
    };
    const s5 = () => {
      const p = K.picks(CHASE_MSG, { onChange: () => T.foot('Pick every line that helps her answer.', { label: 'Send it', off: !p.sel.size, do: send }) });
      const send = () => { const r = p.reveal(); note('The message', Math.max(0, 20 * (r.hit / r.total - r.wrong * .35)), 20, r.wrong ? 'You left in a line that makes it harder for her to help you.' : r.miss ? 'Good tone. You left out something she needs.' : 'Date, reason, the number she asked for, a suggestion, a call.'); T.foot(r.wrong ? 'She will remember that line longer than the RFI.' : 'Clear, fair and hard to put off.', { label: 'Wednesday, 15:00', do: s6 }); T.main.scrollTop = 0; };
      T.show(5, [h('h2', null, 'Write to Priya'), h('p', null, 'You are going to phone her too. Pick the lines for the message in the RFI thread.'), p], { hint: 'Pick every line that helps her answer.', go: { label: 'Send it', off: true } });
    };
    const s6 = () => quiz(6, [h('h2', null, 'Wednesday 15:00, still no answer'), h('p', null, 'The call went well, but Priya is off sick today. Twenty-one hours are left before the duct has to be released.')], [
      { t: 'Tell Ben to start fabricating our option. It is obviously right.', pts: 0, why: 'If the fan can\'t push it, you own three scrap fittings and the delay. Nobody in our trailer signs for air flow.' }, { t: 'Give Dana the facts in four lines. Ask her to call the engineering lead at Tamsin Roy, tell Ray and Grace, and put it on tomorrow\'s coordination agenda.', pts: 1, why: 'Up one level, peer to peer, with everything on one page. Escalating is not complaining. It is getting the decision to someone who can make it.' }, { t: 'Give her until Friday. She is sick.', pts: .1, why: 'Kind, but the date passes Thursday noon. Her office has other engineers.' }, { t: 'Send a formal delay claim to the architect.', pts: .3, why: 'Written notice may be needed later, and the contract says how soon. It won\'t get you an answer by noon.' }], 'Escalated the right way', 15, end, 'Who can get a decision by noon tomorrow?');
    const end = () => {
      const score = S.reduce((a, x) => a + x.got, 0), good = score >= 70, first = T.finish('chase', { score, head: good ? 'Answered Thursday 10:30' : 'Answered Tuesday 13 October', text: good ? 'Ben released the fittings before noon. The main starts hanging Tuesday as planned.' : 'Three working days late. The main now starts on Friday and the ceiling follows it.', lines: S, again: chaseTask,
        after: h('div', { class: 'stack' }, h('div', { class: 'chain' }, [[good ? '8 Oct' : '13 Oct', 'Answer: 1,200 x 350 mm duct, tray beside it', 1], [good ? '9 Oct' : '14 Oct', 'Three fittings in the shop'], [good ? '13 Oct' : '16 Oct', 'Supply main starts hanging'], [good ? '28 Oct' : '2 Nov', 'Overhead inspection, Level 4 corridor'], [good ? '2 Nov' : '5 Nov', 'Ceiling grid can start']].map(([a, b, n]) => h('div', { class: n ? 'now' : null }, h('b', null, a), h('span', null, b)))), K.fig(plenum(DUCTS[2], true), 'As agreed', 'RFI-0412')) });
      if (first) K.kpi('schedule', good ? 2 : -1, 'RFI-0412, Level 4 corridor');
    };
    s1();
  }

  /* ---------- distribute ---------- */
  function distributeTask() {
    const T = F.task({ title: 'RFI-0414 is answered', steps: 5, onExit: leave }), S = []; const note = (t, got, max, n) => S.push({ t, got, max, note: n }); const ans = RFIS.find((x) => x.n === '0414').th[0];
    const quiz = (n, top, opts, title, max, next, hint) => T.show(n, [...top, K.choose(opts, { onPick: (o) => { note(title, o.pts * max, max, o.why); T.foot('', { label: 'Continue', do: next }); } })], { hint });
    const s1 = () => quiz(1, [h('h2', null, 'The answer came in last night'), h('div', { class: 'sheet' }, post(ans)), K.fig(DWG.rating(), 'What we asked', 'A-103 against G-003'), h('p', null, 'Plumbline starts board in the east wing on Thursday. Room 3216 is in the east wing.'), h('h3', null, 'What do you do first?')], [
      { t: 'File it. The question is answered, so close the RFI.', pts: 0, why: 'Then Thursday comes, 3216 gets one layer that stops above the ceiling, and you pay to do it again.' }, { t: 'Stop all board on Level 3 until it is sorted out.', pts: .3, why: 'Safe, and far too wide. Fourteen people lose a day over three rooms.' }, { t: 'Walk over to Noor and Tasha: hold board in 3201, 3209 and 3216, carry on everywhere else.', pts: 1, why: 'The smallest hold that covers the risk, told in person before it is typed.' }, { t: 'Let them board as planned and fix those rooms later.', pts: 0, why: 'The dampers and the labelled frames go in before the board. Later means demolition.' }], 'First move', 20, s2, 'Thursday is two days away.');
    const s2 = () => {
      const pick = {}; const lab = [['act', 'Must act'], ['info', 'For info'], ['off', 'Leave off']]; const rowsEl = DIST.map((p, i) => { const btns = lab.map(([k, t]) => h('button', { type: 'button', 'aria-pressed': 'false', data: { who: i, k }, onClick: () => { if (pick.locked) return; pick[i] = k; btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k))); foot(); } }, t)); return h('div', null, h('span', null, h('b', null, p.t), h('small', null, p.sub)), h('div', { class: 'seg' }, btns)); });
      const n = () => DIST.filter((_, i) => pick[i]).length; const foot = () => T.foot(n() < DIST.length ? `${n()} of ${DIST.length} decided` : 'Ready to send', { label: 'Send it out', off: n() < DIST.length, do: check });
      const check = () => { pick.locked = true; let ok = 0; DIST.forEach((p, i) => { const good = pick[i] === p.a || pick[i] === p.also; ok += good; rowsEl[i].append(h('div', { class: 'res ' + (good ? 'g' : 'r') }, h('b', null, good ? 'Right. ' : ({ act: 'Must act. ', info: 'For info. ', off: 'Leave off. ' })[p.a]), p.why)); }); note('Told the right people', ok / DIST.length * 25, 25, `${ok} of ${DIST.length}. Five trades have to change what they build.`); T.main.scrollTop = 0; T.foot('One missed trade is one torn-open wall.', { label: 'Continue', do: s3 }); };
      T.show(2, [h('h2', null, 'Who needs to know?'), h('p', null, 'Must act means their work changes. For info means they should know but do nothing. Leave the rest off.'), h('div', { class: 'who' }, rowsEl)]); foot();
    };
    const s3 = () => { const p = K.picks(UPD, { onChange: () => T.foot('Think about who opens which document next.', { label: 'Update these', off: !p.sel.size, do: check }) }); const check = () => { const r = p.reveal(); note('Updated the documents', Math.max(0, 20 * (r.hit / r.total - r.wrong * .3)), 20, `${r.hit} of ${r.total} documents${r.wrong ? ', and one that was not yours to change' : ''}.`); T.main.scrollTop = 0; T.foot('An answer that isn\'t on the drawing doesn\'t exist on site.', { label: 'Continue', do: s4 }); }; T.show(3, [h('h2', null, 'What has to be updated?'), h('p', null, 'Pick everything that would now be wrong.'), p], { hint: 'Think about who opens which document next.', go: { label: 'Update these', off: true } }); };
    const s4 = () => quiz(4, [h('h2', null, 'Is it a change?'), h('p', null, 'The trades priced A-103, which shows P1 walls. The answer makes them P3, with three labelled doors and four fire dampers.')], [
      { t: 'No. The architect said to do it, so it is an instruction.', pts: 0, why: 'Read the last line of his answer: it does not authorise a change in price or time. An RFI answer explains the design. It doesn\'t spend the owner\'s money.' }, { t: 'No. It was on G-003, so the trades should have caught it.', pts: .3, why: 'They may argue otherwise, and they priced a sheet that said P1. That is for Dana to settle, after it is logged and priced.' }, { t: 'Yes. Log a potential change, get prices, and get written direction before the extra work starts.', pts: 1, why: 'It adds scope that was not priced. Log it the day you see it. Dana decides whether it goes to the owner or to our contingency.' }, { t: 'Yes. Send the owner an invoice.', pts: .1, why: 'No price, no approval, no entitlement yet. That is a fast way to lose a good owner.' }], 'Recognised the change', 25, s5, 'Look at the last sentence of the answer again.');
    const s5 = () => quiz(5, [h('h2', null, 'Prices are in'), h('table', { class: 'money' }, h('tbody', null, [['Board to slab, second layer, 62 m2', '$4,960'], ['Four fire dampers with access doors', '$5,200'], ['Label upgrade, three doors and frames', '$2,700'], ['Listed firestop at 11 penetrations', '$1,430'], ['PCO-062, rough order', '$14,290']].map((r) => h('tr', null, h('td', null, r[0]), h('td', null, r[1]))))), h('p', null, 'Tasha can start the three rooms on Friday if somebody says go. The owner\'s change meeting is next Wednesday.')], [
      { t: 'Tell Tasha to go ahead. We will sort the paperwork later.', pts: .1, why: 'Later is when people remember it differently. Work without written direction often ends up unpaid.' }, { t: 'Dana asks Ruth today for a signed change directive with a price limit. Work starts Friday, final price follows.', pts: 1, why: 'Contracts have a tool for exactly this: written direction now, agreed price after. The job keeps moving and nobody is exposed.' }, { t: 'Wait for the change meeting on Wednesday.', pts: .4, why: 'Clean, but it leaves three open rooms and pushes the board crew out of sequence for a week.' }], 'Kept it moving, in writing', 10, end, 'Fast and in writing. You can have both.');
    const end = () => { const score = S.reduce((a, x) => a + x.got, 0), good = score >= 70, first = T.finish('distribute', { score, head: good ? 'Everybody knows' : 'Somebody will find out the hard way', text: good ? 'Three rooms wait two days. Everything else on Level 3 boards on Thursday as planned.' : 'The answer was right. It just did not reach the people who needed it.', lines: S, again: distributeTask }); if (first) { K.kpi('quality', good ? 1 : -1, 'RFI-0414 distributed'); K.kpi('cost', good ? 1 : -1, 'PCO-062 logged'); } };
    s1();
  }

  const START = { 'write-rfi': writeTask, triage: triageTask, chase: chaseTask, distribute: distributeTask };
  const leave = () => F.tabs('tasks'), start = (id) => START[id]?.();
  F = K.frame(el, { bar, tools, title: 'RFIs', tabs: [
    { id: 'log', label: 'Log', render: logTab },
    { id: 'tasks', label: 'Tasks', render: (b) => b.append(h('div', { class: 'wrap' }, K.taskCards(TASKS, start))) },
    { id: 'guide', label: 'How it works', render: guideTab }] });
  F.tabs(params?.tab); const want = params?.rfi || params?.id; if (want) openRfi(String(want).replace(/^RFI-?/i, ''));
  const mq = matchMedia('(min-width:760px)'), re = () => { if (F.mode === 'tabs') F.tabs(); }; mq.addEventListener('change', re);
  return { unmount() { mq.removeEventListener('change', re); }, back: () => F.back(), startTask: start };
}

export const RFI_LOG = RFIS, RFI_TASKS = TASKS;
export default {
  id: 'rfi',
  init(sim) {
    sim.ui.apps.register({ id: 'rfi', name: 'RFIs', icon: 'rfi', group: 'docs', order: 22, blurb: 'Questions to the designers: log, threads and answers', tasks: TASKS, mount,
      badge: () => logRows((k) => sim.state.get('apps.rfi.' + k)).filter((r) => r.ours).length });
  },
};
