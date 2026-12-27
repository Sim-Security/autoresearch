// Shared parts for the Cost & change app: drawing-sheet components, SVG charts drawn at 1:1 pixels, and the task runner.
let ui = null, simRef = null;
export const bindUI = (sim) => { simRef = sim; ui = sim.ui; injectCSS(); };
export const h = (...a) => ui.h(...a);
export const ico = (n, s) => ui.icon(n, s);
export const region = () => (simRef.state.get('settings.region', 'ca') === 'us' ? 'us' : 'ca');
export const R = (ca, us) => (region() === 'us' ? us : ca);
export const memory = () => simRef.state.get('apps.finance') || {};
export const remember = (k, v) => simRef.state.set('apps.finance.' + k, v);

const NS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs, ...kids) { const e = document.createElementNS(NS, tag); for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]); for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c))); return e; }
// Redraw on the next frame: drawing inside the observer callback makes browsers report a resize loop.
const watchSize = (el, fn) => new ResizeObserver(() => requestAnimationFrame(() => el.isConnected && fn())).observe(el);
// A chart redraws itself whenever its box changes width, so text never scales below its real pixel size.
export function chart(height, draw, label) {
  const box = h('div', { class: 'chart', role: 'img', 'aria-label': label || 'Chart' });
  const tall = (w) => (typeof height === 'function' ? height(w) : height);
  box.style.minHeight = tall(320) + 'px'; // hold the space so nothing below jumps when the chart arrives
  const paint = () => { const w = Math.round(box.clientWidth); if (!w) return; box.w = w; const H = tall(w); box.style.minHeight = H + 'px'; const g = s('svg', { width: w, height: H, viewBox: `0 0 ${w} ${H}` }); draw(g, w, H); box.replaceChildren(g); };
  watchSize(box, () => { if (Math.round(box.clientWidth) !== box.w) paint(); }); box.redraw = paint; queueMicrotask(() => { if (!box.w) paint(); }); return box;
}
export const text = (x, y, str, cls = '', anchor = 'start') => s('text', { x, y, class: cls, 'text-anchor': anchor }, str);
export const pathOf = (pts) => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');

// Revision cloud: the scalloped outline a reviewer draws round a problem.
export function cloud(el) {
  el.classList.add('clouded'); if (el.querySelector(':scope>.cloud')) return el; const g = s('svg', { class: 'cloud', 'aria-hidden': 'true' }); el.append(g);
  const draw = () => { const w = el.clientWidth + 10, H = el.clientHeight + 10; if (w < 20) return; g.setAttribute('width', w); g.setAttribute('height', H); g.setAttribute('viewBox', `0 0 ${w} ${H}`); const m = 6; let d = `M${m} ${m}`; for (const [len, ux, uy] of [[w - 2 * m, 1, 0], [H - 2 * m, 0, 1], [w - 2 * m, -1, 0], [H - 2 * m, 0, -1]]) { const n = Math.max(2, Math.round(len / 15)), st = len / n; for (let i = 0; i < n; i++) d += `a${st * .58} ${st * .58} 0 0 1 ${ux * st} ${uy * st}`; } g.replaceChildren(s('path', { d })); };
  watchSize(el, draw); return el;
}
export const stamp = (t, kind = '', sub) => h('div', { class: 'stamp ' + kind }, h('b', null, t), sub && h('span', null, sub));
// Title block: the ruled box in the corner of every drawing. cells: [label, value, kind?]
export const titleBlock = (title, sub, cells) => h('div', { class: 'tb' }, h('div', { class: 'tb-title' }, h('h2', null, title), sub && h('p', null, sub)), cells && h('dl', { class: 'tb-cells' }, cells.map(([l, v, k]) => h('div', { class: k || '' }, h('dt', null, l), h('dd', null, v)))));
export const note = (kind, title, body) => h('div', { class: 'note ' + kind, role: kind === 'plain' ? null : 'status' }, ico(kind === 'good' ? 'check' : kind === 'bad' ? 'x' : 'doc', 20), h('div', null, title && h('b', null, title), typeof body === 'string' ? h('p', null, body) : body));
export const sheet = (...kids) => h('section', { class: 'sheet' }, kids);
export const pin = (el) => { el.classList.add('ref'); return el; }; // stays in view beside a longer answer column
export const got = (run, what) => run.log.find((l) => l.what === what)?.got ?? 0;
export const h3 = (t, right) => h('div', { class: 'h3' }, h('h3', null, t), right);
export function seg(options, value, onChange, label) { const el = h('div', { class: 'seg', role: 'group', 'aria-label': label || 'View' }); const set = (v) => { for (const b of el.children) b.setAttribute('aria-pressed', String(b.dataset.v === String(v))); }; for (const [v, t] of options) el.append(h('button', { type: 'button', data: { v }, onClick: () => { set(v); onChange(v); } }, t)); set(value); return el; }
export const kv = (rows, cls = '') => h('dl', { class: 'kv ' + cls }, rows.map(([a, b, k]) => h('div', { class: k || '' }, h('dt', null, a), h('dd', null, b))));
export const bullets = (list) => h('ul', { class: 'bul' }, list.map((t) => h('li', null, t)));
export const modal = (o) => ui.modal({ ...o, class: 'app-finance-m' });
export const legend = (items) => h('div', { class: 'legend' }, items.map(([cls, t]) => { const g = s('svg', { width: 28, height: 12 }); g.append(s('path', { d: 'M1 6H27', class: 'ln ' + cls })); return h('span', null, g, t); }));

// ---------- task runner ----------
// def = { id, title, steps: [{ t, go(api) }], takeaways: [...], outcome(run) -> [Node|string], topic }
// Each step draws into api.body, then calls api.check(label, fn) to arm the footer button. record() keeps the first answer only.
export function runTask(host, def, { exit, done }) {
  const run = { data: {}, log: [], step: 0 };
  const bar = h('div', { class: 'run-bar' }), body = h('div', { class: 'run-body' }), info = h('div', { class: 'run-info' }), btn = h('button', { class: 'btn btn-primary', type: 'button' }), foot = h('footer', { class: 'run-foot' }, info, btn); const el = h('div', { class: 'run', data: { task: def.id } }, bar, body, foot); host.replaceChildren(el); let act = null; btn.addEventListener('click', () => act?.());
  const top = () => { host.scrollTop = 0; };
  const api = {
    run, body, data: run.data,
    foot(label, fn, enabled = true) { btn.textContent = label; act = fn; btn.disabled = !enabled; btn.dataset.kind = label; }, enable(v) { btn.disabled = !v; }, info(...n) { info.replaceChildren(...n.filter(Boolean).map((x) => (x.nodeType ? x : document.createTextNode(x)))); },
    record(what, got, weight, why) { run.log.push({ what, got: Math.max(0, Math.min(1, got)), weight, why }); },
    // Shows feedback under the step and arms "Next".
    feedback(...nodes) { const box = h('div', { class: 'fb' }, nodes); body.append(box); api.foot(run.step + 1 < def.steps.length ? 'Next' : 'Finish', () => go(run.step + 1)); requestAnimationFrame(() => { const y = box.getBoundingClientRect().top - host.getBoundingClientRect().top; host.scrollBy({ top: y - Math.min(140, host.clientHeight * .3), behavior: simRef.state.get('settings.reducedMotion') ? 'auto' : 'smooth' }); }); },
    lock(root = body) { for (const b of root.querySelectorAll('button:not([data-live])')) b.disabled = true; },
    // Single best answer. options: [{ t, sub?, pts 0..1, why }]
    ask(q, options, { weight = 1, label, then, columns } = {}) {
      let pick = -1; const rows = options.map((o, i) => h('button', { class: 'opt', type: 'button', 'aria-pressed': 'false', data: { best: o.pts === 1 ? 1 : 0 }, onClick: () => { pick = i; rows.forEach((r, k) => r.setAttribute('aria-pressed', String(k === i))); api.enable(true); } }, h('i', { class: 'box' }), h('span', null, h('b', null, o.t), o.sub && h('small', null, o.sub))));
      const wrap = h('div', { class: 'ask' }, q && h('p', { class: 'q' }, q), h('div', { class: 'opts' + (columns ? ' cols' : '') }, rows)); body.append(wrap);
      api.foot('Check my answer', () => { const o = options[pick], best = options.findIndex((x) => x.pts === 1); api.lock(wrap); rows[pick].classList.add(o.pts === 1 ? 'right' : 'wrong'); rows[best].classList.add('right'); api.record(label || q, o.pts, weight, o.pts === 1 ? o.why : options[best].why); run.data.lastPick = pick;
        api.feedback(note(o.pts === 1 ? 'good' : 'bad', o.pts === 1 ? 'Right call' : o.pts > 0 ? 'Partly right' : 'Not this one', o.why), pick !== best && note('good', options[best].t, options[best].why), then?.(o, pick)); }, false);
    },
    next: () => go(run.step + 1),
  };
  function go(i) {
    run.step = i; body.replaceChildren(); info.replaceChildren(); body.className = 'run-body';
    if (i >= def.steps.length) return finish();
    const st = def.steps[i]; bar.replaceChildren(h('span', null, `Step ${i + 1} of ${def.steps.length}`), h('b', null, st.t), h('div', { class: 'ticks', 'aria-hidden': 'true' }, def.steps.map((_, k) => h('i', { class: k < i ? 'done' : k === i ? 'now' : '' })))); st.go(api); top();
  }
  function finish() {
    const w = run.log.reduce((t, l) => t + l.weight, 0) || 1, score = Math.round(run.log.reduce((t, l) => t + l.got * l.weight, 0) / w * 100); run.score = score;
    bar.replaceChildren(h('span', null, 'Debrief'), h('b', null, def.title), h('div', { class: 'ticks', 'aria-hidden': 'true' }, def.steps.map(() => h('i', { class: 'done' })))); const pass = score >= 80;
    body.append(h('div', { class: 'two' }, h('div', null, h('div', { class: 'scorebox' }, h('div', { class: 'bignum' }, String(score), h('small', null, 'out of 100')), stamp(pass ? 'Reviewed' : score >= 60 ? 'Reviewed as noted' : 'Revise and resubmit', pass ? 'good' : score >= 60 ? 'blue' : 'bad', 'Kestrel Vale, 6 Oct 2026')), h('div', { class: 'outcome' }, def.outcome?.(run)), h('div', { class: 'take' }, h('h3', null, 'Take this to site'), bullets(def.takeaways))), h('div', null, h('h3', null, 'Your decisions'), h('ol', { class: 'decisions' }, run.log.map((l) => h('li', { class: l.got >= .99 ? 'ok' : l.got > 0 ? 'half' : 'no' }, ico(l.got >= .99 ? 'check' : l.got > 0 ? 'minus' : 'x', 20), h('div', null, h('b', null, l.what), h('p', null, l.why))))))));
    api.info(h('button', { class: 'btn', type: 'button', onClick: () => { run.data = api.data = {}; run.log = []; go(0); } }, 'Run it again')); api.foot('Back to my desk', exit); done(score, run); top();
  }
  go(0); return { back() { if (run.step >= def.steps.length || !run.log.length) { exit(); return true; } ui.confirm('Leave this task?', 'Your answers so far will not be kept.', 'Leave', 'Keep working').then((y) => y && exit()); return true; } };
}

// ---------- styles ----------
// isolation keeps our sticky footers and columns under the modal layer.
const CSS = `
.app-finance{isolation:isolate}
& *{font-variant-numeric:tabular-nums}
& h2,& h3{font-family:var(--head);margin:0;font-weight:700}& h2{font-size:28px;line-height:1.05}& h3{font-size:22px;line-height:1.1}& p{margin:0}
& .pg{padding:12px;display:grid;gap:12px;max-width:1120px;margin:0 auto}
& .sheet{background:var(--paper);border:1px solid var(--ink);padding:14px;display:grid;gap:10px;align-content:start}
& .h3{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
& .lead{font-size:17px;line-height:1.45}& .dim{color:var(--ink-2);font-size:14px;line-height:1.4}
& .tb{background:var(--paper);border:2px solid var(--ink)}& .tb-title{padding:12px 14px}& .tb-title p{color:var(--ink-2);margin-top:4px;font-size:15px}
& .tb-cells{margin:0;display:grid;grid-template-columns:repeat(2,1fr);border-top:2px solid var(--ink);gap:1px;background:var(--ink)}& .tb-cells>div{background:var(--paper);padding:7px 12px 8px}& .tb-cells dt{font-size:13px;color:var(--ink-2)}& .tb-cells dd{margin:0;font:700 24px/1.1 var(--head)}& .tb-cells .bad dd{color:var(--red)}& .tb-cells .hl{background:var(--hl)}& .tb-cells .hl dt{color:var(--ink)}
& .two{display:grid;gap:14px;align-items:start}& .two>div{display:grid;gap:12px;align-content:start}& .two>.rows{gap:0}
@media(min-width:700px){& .run .two>.ref{position:sticky;top:10px}& .two{grid-template-columns:1fr 1fr;gap:18px}& .two.wide-l{grid-template-columns:3fr 2fr}& .tb-cells{grid-template-columns:repeat(4,1fr)}}
& .tasks{list-style:none;margin:0;padding:0;border-top:1px solid var(--line)}& .tasks li{border-bottom:1px solid var(--line)}& .tasks button{width:100%;text-align:left;display:grid;grid-template-columns:30px 1fr auto;gap:10px;align-items:center;padding:11px 2px;min-height:56px}& .tasks .n{font:700 24px/1 var(--head)}& .tasks b{display:block;font-size:17px;line-height:1.2}& .tasks small{display:block;color:var(--ink-2);font-size:14px;line-height:1.35;margin-top:2px}& .tasks .sc{font:700 22px/1 var(--head);display:flex;align-items:center;gap:4px}& .tasks .sc.ok{color:var(--green)}
& .seg{display:inline-flex;justify-self:start;border:2px solid var(--ink);background:var(--paper)}& .seg button{padding:6px 12px;min-height:44px;font-weight:600;font-size:15px}& .seg button+button{border-left:1px solid var(--ink)}& .seg button[aria-pressed=true]{background:var(--ink);color:var(--paper)}
& .grid{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--ink);background:var(--paper)}& .grid table{border-collapse:separate;border-spacing:0;width:100%;font-size:15px}& .grid th{font-weight:600;color:var(--ink-2);font-size:14px;line-height:1.2;text-align:right;padding:8px 8px;border-bottom:2px solid var(--ink);background:var(--paper);vertical-align:bottom}& .grid td{text-align:right;padding:9px 8px;border-bottom:1px solid var(--line);white-space:nowrap}& .grid .l{text-align:left;white-space:normal}& .grid th.l{min-width:122px}& .grid td .dim{font-size:14px}& .grid .sticky .l{position:sticky;left:0;background:var(--paper);border-right:1px solid var(--ink);z-index:1}& .grid tr.tap{cursor:pointer}& .grid tr.tap:active td{background:var(--hl)}& .grid td small{display:block;color:var(--ink-2);font-size:13px;line-height:1.25}& .grid tfoot td{border-top:2px solid var(--ink);border-bottom:0;font-weight:700;background:var(--paper)}
& .over{color:var(--red);font-weight:600}& .under{color:var(--green);font-weight:600}& .redline{color:var(--red);font-weight:700}& s{text-decoration-color:var(--red);text-decoration-thickness:2px;color:var(--ink-2)}
& .chart{width:100%}& .chart svg{display:block}& text{font:500 14px var(--body);fill:var(--ink)}& text.dim{fill:var(--ink-2)}& text.b{font-weight:700}& text.red{fill:var(--red)}& text.blue{fill:var(--blue)}& text.green{fill:var(--green)}& text.big{font:700 22px var(--head)}& text.wh{fill:#fff}
& .ln{fill:none;stroke:var(--ink);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:butt}& .ln.plan{stroke:var(--ink-3);stroke-dasharray:7 4}& .ln.earned{stroke:var(--blue)}& .ln.fc{stroke-dasharray:2 4}& .ln.red{stroke:var(--red)}& .gridln{stroke:var(--line);stroke-width:1}& .axis{stroke:var(--ink);stroke-width:1.5}& .hlband{fill:var(--hl)}
& .legend{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:14px}& .legend span{display:inline-flex;gap:6px;align-items:center}
& .read{display:flex;flex-wrap:wrap;gap:2px 14px;font-size:15px;min-height:24px}& .read b{font-weight:700}
& .kv{margin:0;border-top:1px solid var(--ink)}& .kv>div{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid var(--line);padding:7px 0}& .kv dt{color:var(--ink-2)}& .kv dd{margin:0;text-align:right;font-weight:600}& .kv .t{border-bottom:2px solid var(--ink)}& .kv .t dt,& .kv .t dd{color:var(--ink);font-weight:700}
& .kv.long>div{display:block}& .kv.long dd{text-align:left;font-weight:500}& .kv.long dt{font-weight:600;font-size:15px}
& .stamp{display:inline-block;justify-self:start;margin:4px 0;border:3px double var(--ink);padding:5px 12px;transform:rotate(-3deg);text-align:center;font-family:var(--head)}& .stamp b{display:block;font-size:22px;line-height:1.1}& .stamp span{font:500 13px var(--body)}& .stamp.good{color:var(--green);border-color:var(--green)}& .stamp.bad{color:var(--red);border-color:var(--red)}& .stamp.blue{color:var(--blue);border-color:var(--blue)}
& .note{display:grid;grid-template-columns:22px 1fr;gap:10px;padding:11px 12px;border:1px solid var(--ink-3);background:var(--paper)}& .note b{display:block;margin-bottom:2px}& .note p+p{margin-top:6px}& .note.good{border-color:var(--green)}& .note.good .ico,& .note.good b{color:var(--green)}& .note.bad{border-color:var(--red)}& .note.bad .ico,& .note.bad b{color:var(--red)}
& .clouded{position:relative}& .cloud{position:absolute;left:-5px;top:-5px;pointer-events:none;z-index:2;max-width:none}& .cloud path{fill:none;stroke:var(--red);stroke-width:2}
& .bul{margin:0;padding-left:20px;display:grid;gap:5px}
&.app-finance-m .bul,& .read-t{margin:4px 0 12px}&.app-finance-m .lead{margin-bottom:8px}&.app-finance-m h3{margin:10px 0 6px}& .read-t td:first-child{font-weight:600}
@media(max-width:600px){& .read-t thead{display:none}& .read-t tr{display:grid;padding:9px 10px;border-bottom:1px solid var(--line)}& .read-t tr:last-child{border:0}& .read-t td{display:block;padding:1px 0;border:0}& .read-t td:not(:first-child){display:grid;grid-template-columns:minmax(96px,34%) 1fr;gap:8px}& .read-t td:not(:first-child)::before{content:attr(data-col);color:var(--ink-2);font-size:14px}}
& .run{min-height:100%;display:flex;flex-direction:column}& .run-bar{display:grid;grid-template-columns:auto 1fr;gap:0 10px;align-items:baseline;padding:10px 14px 8px;background:var(--paper);border-bottom:1px solid var(--ink)}& .run-bar span{color:var(--ink-2);font-size:15px}& .run-bar b{font:700 21px/1.1 var(--head)}& .ticks{grid-column:1/-1;display:flex;gap:4px;margin-top:8px}& .ticks i{height:5px;flex:1;background:var(--line)}& .ticks .done{background:var(--ink)}& .ticks .now{background:var(--hl);box-shadow:inset 0 0 0 1px var(--ink)}
& .run-body{flex:1;padding:14px;display:grid;gap:14px;align-content:start;width:100%;max-width:1120px;margin:0 auto}& .fb{display:grid;gap:10px}
& .run-foot{position:sticky;bottom:0;z-index:5;background:var(--paper);border-top:2px solid var(--ink);padding:8px 14px;display:flex;gap:12px;align-items:center;justify-content:space-between}& .run-info{font-size:15px;line-height:1.25}& .run-info b{font:700 22px/1.05 var(--head);display:block}& .run-foot .btn{flex:none}& .btn:disabled{background:var(--line);color:var(--ink-2)}
& .ask{display:grid;gap:10px}& .q{font-weight:700;font-size:18px;line-height:1.3}& .opts{display:grid;gap:8px}@media(min-width:700px){& .opts.cols{grid-template-columns:1fr 1fr}}
& .opt{display:grid;grid-template-columns:24px 1fr;gap:10px;text-align:left;align-items:start;background:var(--paper);border:1px solid var(--ink);padding:11px 12px;min-height:48px;width:100%}& .opt b{display:block;font-weight:600;line-height:1.3}& .opt small{display:block;font-size:14px;color:var(--ink-2);margin-top:2px;line-height:1.35}& .box{width:20px;height:20px;border:2px solid var(--ink);margin-top:1px;background:var(--paper);display:block;position:relative;flex:none}& [aria-pressed=true]>.box::after{content:'';position:absolute;left:4px;top:-3px;width:7px;height:14px;border:solid var(--ink);border-width:0 3px 3px 0;transform:rotate(40deg)}& .opt[aria-pressed=true]{background:var(--hl)}& .opt[aria-pressed=true] small{color:var(--ink)}& .opt:disabled{color:var(--ink);cursor:default}& .opt.right{background:var(--paper);border:2px solid var(--green)}& .opt.wrong{background:var(--paper);border:2px solid var(--red)}& .opt.wrong b{text-decoration:line-through;text-decoration-color:var(--red)}& .opt.right b{color:var(--green)}
& .bignum{font:700 64px/.9 var(--head)}& .bignum small{font:500 15px var(--body);margin-left:8px;color:var(--ink-2)}& .scorebox{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;background:var(--paper);border:2px solid var(--ink);padding:14px}& .outcome{display:grid;gap:10px}& .take{display:grid;gap:8px}& .decisions{list-style:none;margin:0;padding:0;background:var(--paper);border:1px solid var(--ink)}& .decisions li{display:grid;grid-template-columns:22px 1fr;gap:10px;padding:10px 12px;border-bottom:1px solid var(--line)}& .decisions li:last-child{border:0}& .decisions p{font-size:15px;color:var(--ink-2);margin-top:2px;line-height:1.4}& .decisions .ok .ico{color:var(--green)}& .decisions .no .ico{color:var(--red)}& .decisions .half .ico{color:var(--orange)}
& .rows{background:var(--paper);border:1px solid var(--ink)}& .row{display:grid;gap:4px 10px;padding:10px 12px;border-bottom:1px solid var(--line);text-align:left;width:100%;min-height:48px;align-items:center}& .row:last-child{border-bottom:0}& .rowhead{display:flex;justify-content:space-between;gap:10px;align-items:baseline}& .rowhead b{line-height:1.25}& .rowhead .v{white-space:nowrap;font-weight:700}
& .chips{display:flex;flex-wrap:wrap;gap:6px}& .chip{border:1px solid var(--ink);background:var(--paper);padding:8px 12px;min-height:44px;font-weight:600;font-size:15px;text-align:left}& .chip[aria-pressed=true]{background:var(--hl)}& .chip:disabled{color:var(--ink)}& .chip.right,& .chip.wrong{background:var(--paper)}& .chip.right{border:2px solid var(--green);color:var(--green)}& .chip.wrong{border:2px solid var(--red);text-decoration:line-through;text-decoration-color:var(--red)}
& .letter{background:var(--paper);border:1px solid var(--ink);padding:16px;display:grid;gap:8px;font-size:15px;line-height:1.45}& .letter header{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid var(--ink);padding-bottom:6px;font-weight:600}
& .bigcalc{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font:700 24px/1 var(--head)}& .slot{min-width:84px;min-height:48px;border:2px dashed var(--ink-3);background:var(--paper);display:grid;place-items:center;padding:4px 10px;font:inherit}& .slot.on{border:2px solid var(--ink);background:var(--hl)}& .slot[aria-pressed=true]{outline:3px solid var(--blue)}
`;
function injectCSS() { if (document.getElementById('css-finance')) return; const el = document.createElement('style'); el.id = 'css-finance'; el.textContent = CSS.replaceAll('&', ':is(.app-finance,.app-finance-m)'); document.head.append(el); }
export const addCSS = (id, css) => { if (document.getElementById(id)) return; const el = document.createElement('style'); el.id = id; el.textContent = css.replaceAll('&', '.app-finance'); document.head.append(el); };
