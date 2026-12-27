// The signal person and the operator's instrument: standard crane hand signals drawn as a moving figure, and the swing scope.
// Directions are as the operator sees them. For trolley signals the mast is on the left of the picture.
import { isUS, toUS } from './units.js';
const D = Math.PI / 180;
export const SIGNALS = {
  hoist: { name: 'Hoist', axis: 'hoist', dir: 1, how: 'Forearm up, finger pointing up, small circles.', do: 'Right stick up' },
  lower: { name: 'Lower', axis: 'hoist', dir: -1, how: 'Arm down, finger pointing down, small circles.', do: 'Right stick down' },
  right: { name: 'Swing right', axis: 'slew', dir: 1, how: 'Arm straight out, pointing the way the jib should go.', do: 'Left stick right' },
  left: { name: 'Swing left', axis: 'slew', dir: -1, how: 'Arm straight out, pointing the way the jib should go.', do: 'Left stick left' },
  out: { name: 'Trolley out', axis: 'trolley', dir: 1, how: 'Fist, thumb away from the mast, hand jerked sideways.', do: 'Left stick up' },
  in: { name: 'Trolley in', axis: 'trolley', dir: -1, how: 'Fist, thumb toward the mast, hand jerked sideways.', do: 'Left stick down' },
  slow: { name: 'Hoist slowly', axis: 'hoist', dir: 1, slow: true, how: 'The other hand held still over the signal means do it slowly.', do: 'Right stick up, less than half way' },
  stop: { name: 'Stop', axis: null, how: 'One arm out, palm down, swung back and forth.', do: 'Let go of everything' },
  estop: { name: 'Emergency stop', axis: null, how: 'Both arms out, palms down. Anybody on site can give this one.', do: 'Let go of everything, now' },
  dog: { name: 'Dog everything', axis: null, how: 'Clenched fists clasped in front of the waist. Brakes on, nothing moves, wait.', do: 'Hands off until the next signal' },
};
// pose: [side (-1 left of picture), upper arm deg, forearm deg, hand, dx, dy, length scale]. 0 deg = straight out from the body, 90 = up
const POSES = {
  hoist: (c, s) => [[-1, -18, 90, 'point', c * 4, s * 2], REST(1)], lower: (c, s) => [[-1, -42, -66, 'point', c * 4, s * 2], REST(1)], right: () => [REST(-1), [1, 2, 2, 'point']], left: () => [[-1, 2, 2, 'point'], REST(1)],
  out: (c) => [REST(-1), [1, -62, 14, 'thumb', c > 0 ? c * 7 : 0]], in: (c) => [[-1, -62, 14, 'thumb', c > 0 ? -c * 7 : 0], REST(1)], slow: (c, s) => [[-1, -30, 100, 'point', c * 2.5, s * 1.5], [1, -8, 158, 'palm']],
  stop: (c) => [REST(-1), [1, 0, 0, 'palm', 0, 0, .86 + c * .14]], estop: (c) => [[-1, 0, 0, 'palm', 0, 0, .86 + c * .14], [1, 0, 0, 'palm', 0, 0, .86 + c * .14]], dog: () => [[-1, -72, -152, 'fist'], [1, -72, -152, 'fist']], idle: () => [REST(-1), REST(1)],
};
const REST = (s) => [s, -80, -86, 'fist'];
const ARROWS = { hoist: 'M30 18a12 5 0 1 0 16-2m-5-4l6 4-6 4', lower: 'M24 138a12 5 0 1 0 16-2m-5-4l6 4-6 4', right: 'M146 78h20m-7-6l7 6-7 6', left: 'M34 78H14m7-6l-7 6 7 6', out: 'M142 112h20m-7-6l7 6-7 6', in: 'M38 112H18m7-6l-7 6 7 6', slow: 'M22 18a11 5 0 1 0 14-2m-4-4l5 4-5 4', stop: 'M138 86h26m-6-5l6 5-6 5M144 81l-6 5 6 5', estop: 'M138 86h26m-6-5l6 5-6 5M144 81l-6 5 6 5M42 86H16m6-5l-6 5 6 5M36 81l6 5-6 5', dog: '' };
export function createFigure(h) {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 180 172'); svg.setAttribute('role', 'img');
  svg.innerHTML = `<rect width="180" height="172" fill="#fff"/><g class="mast" stroke="#8d9599" stroke-width="2" fill="none"><path d="M4 172V14M12 172V14M4 14h8M4 34l8 20M12 54L4 74M4 74l8 20M12 94l-8 20M4 114l8 20M12 134l-8 20M4 154l8 18"/></g>
    <path d="M72 128l-3 44h16l5-34 5 34h16l-3-44z" fill="#33414f" stroke="#15181a" stroke-width="2"/><path d="M67 62q23-9 46 0l-4 68H71z" fill="#ff7a1a" stroke="#15181a" stroke-width="2.2"/><path d="M80 59l3 70M100 59l-3 70M70 104h40" stroke="#f7f7c8" stroke-width="5"/><path d="M83 50h14v10q-7 5-14 0z" fill="#c98d64" stroke="#15181a" stroke-width="1.5"/><ellipse cx="90" cy="38" rx="13" ry="15" fill="#d79a70" stroke="#15181a" stroke-width="2"/><path d="M79 38h22" stroke="#15181a" stroke-width="4"/><path d="M73 32a17 17 0 0 1 34 0l3 3H70z" fill="#f26a1b" stroke="#15181a" stroke-width="2"/>
    <g class="arrow" fill="none" stroke="#1d57cf" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path/></g><g class="arms" fill="none" stroke-linecap="round" stroke-linejoin="round"></g>`;
  const arrow = svg.querySelector('.arrow path'), arms = svg.querySelector('.arms'), mast = svg.querySelector('.mast'); let id = 'idle', t = 0;
  const hand = (kind, x, y, a, s) => { const c = Math.cos(a), n = Math.sin(a), q = (u, v) => `${(x + (u * c - v * n) * s).toFixed(1)} ${(y - (u * n + v * c)).toFixed(1)}`; const glove = 'stroke="#15181a" stroke-width="1.8" fill="#e8d9b0"';
    if (kind === 'point') return `<path d="M${q(-2, -5)}L${q(7, -5)}L${q(7, 1)}L${q(20, 2)}L${q(20, 6)}L${q(-2, 6)}Z" ${glove}/>`; if (kind === 'palm') return `<path d="M${q(-2, -3)}L${q(18, -3)}L${q(19, 1)}L${q(6, 2)}L${q(5, 7)}L${q(1, 6)}L${q(-2, 3)}Z" ${glove}/>`; if (kind === 'thumb') return `<path d="M${q(-2, -6)}L${q(9, -6)}L${q(9, 5)}L${q(-2, 5)}Z" ${glove}/><path d="M${q(4, 3)}L${q(21, 3)}" stroke="#15181a" stroke-width="8.5"/><path d="M${q(4, 3)}L${q(21, 3)}" stroke="#e8d9b0" stroke-width="5"/>`; return `<path d="M${q(-3, -6)}L${q(8, -6)}L${q(9, 5)}L${q(-3, 5)}Z" ${glove}/>`; };
  return {
    el: svg, get id() { return id; }, set(v) { id = POSES[v] ? v : 'idle'; arrow.setAttribute('d', ARROWS[id] || ''); mast.style.display = id === 'in' || id === 'out' ? '' : 'none'; this.tick(0); },
    tick(dt) { t += dt; const w = id === 'estop' ? 9 : id === 'slow' ? 3.2 : 5.5, c = Math.cos(t * w), s = Math.sin(t * w); let out = ''; for (const [side, up, fo, kind, dx = 0, dy = 0, k = 1] of POSES[id](c, s)) { const x0 = 90 + side * 22, y0 = 70, x1 = x0 + side * Math.cos(up * D) * 27 * k, y1 = y0 - Math.sin(up * D) * 27 * k, x2 = x1 + side * Math.cos(fo * D) * 25 * k + dx, y2 = y1 - Math.sin(fo * D) * 25 * k + dy, d = `M${x0} ${y0}L${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`; out += `<path d="${d}" stroke="#15181a" stroke-width="15.5"/><path d="${d}" stroke="#ff7a1a" stroke-width="11.5"/>${hand(kind, x2, y2, fo * D, side)}`; } arms.innerHTML = out; },
  };
}

// Swing scope: looking straight down the hoist rope. Up = out along the jib, right = slew right. Cross = trolley, disc = hook, box = where it has to go.
export function createScope(h, sim) {
  const N = 132, cv = h('canvas', { width: N * 2, height: N * 2, class: 'tcs-c', role: 'img', 'aria-label': 'Swing scope' }), line = h('div', { class: 'tcs-t' }), el = h('div', { class: 'tcs' }, cv, line), g = cv.getContext('2d'); g.scale(2, 2); let tick = 0, txt = '';
  return { el, draw(dt, S, aim) {
    if ((tick += dt) < .05) return; tick = 0; const far = aim ? Math.hypot(aim.side, aim.out) : 0, R = N / 2 - 5, span = far > 4.5 ? 6 : 3.2, k = R / span, c = N / 2, dot = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }; g.clearRect(0, 0, N, N); dot(c, c, R + 3, '#15181a'); dot(c, c, R, '#fff'); g.save(); g.beginPath(); g.arc(c, c, R, 0, 7); g.clip();
    g.strokeStyle = '#c3c8c9'; g.lineWidth = 1; for (let r = 1; r < span; r++) { g.beginPath(); g.arc(c, c, r * k, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(c, 0); g.lineTo(c, N); g.moveTo(0, c); g.lineTo(N, c); g.stroke();
    const hx = c + S.swingSide * k, hy = c - S.swingOut * k; if (aim) { const tx = c + aim.side * k, ty = c - aim.out * k; g.strokeStyle = '#1d57cf'; g.lineWidth = 3; if (far < span) { g.save(); g.translate(tx, ty); g.strokeRect(-9, -9, 18, 18); g.restore(); } else { const a = Math.atan2(ty - c, tx - c), x = c + Math.cos(a) * (R - 6), y = c + Math.sin(a) * (R - 6); g.fillStyle = '#1d57cf'; g.beginPath(); g.moveTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5); g.lineTo(x + Math.cos(a + 2.4) * 14, y + Math.sin(a + 2.4) * 14); g.lineTo(x + Math.cos(a - 2.4) * 14, y + Math.sin(a - 2.4) * 14); g.fill(); } }
    g.strokeStyle = '#15181a'; g.lineWidth = 2; g.beginPath(); g.moveTo(c, c); g.lineTo(hx, hy); g.stroke(); g.beginPath(); g.moveTo(c - 6, c); g.lineTo(c + 6, c); g.moveTo(c, c - 6); g.lineTo(c, c + 6); g.stroke(); const hot = S.swing > 1.6 ? '#d92b1c' : S.swing > .8 ? '#e8a800' : '#1a8a4c'; dot(hx, hy, 8, '#15181a'); dot(hx, hy, 6, hot); g.strokeStyle = hot; g.lineWidth = 2.5; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + S.swingVs * k * .7, hy - S.swingVo * k * .7); g.stroke(); g.restore();
    const s = isUS(sim) ? toUS(`Swing ${S.swing.toFixed(1)} m`) : `Swing ${S.swing.toFixed(1)} m`; if (s !== txt) { txt = s; line.textContent = s; }
  } };
}
export const CSS = `.tcs{width:132px;pointer-events:none;text-align:center}.tcs-c{width:132px;height:132px;display:block}.tcs-t{background:var(--ink);color:#fff;font:700 14px/1 var(--body);padding:5px 6px;border-radius:4px;margin-top:3px;font-variant-numeric:tabular-nums}
.tcg{background:#fff;border:2px solid var(--ink);border-radius:5px;overflow:hidden;width:min(176px,calc(38vw - 24px))}.tcg svg{display:block;width:100%}.tcg div{background:var(--ink);color:#fff;font:700 15px/1.15 var(--body);padding:6px 8px;text-align:center;min-height:30px}.tcg.ok div{background:var(--green)}.tcg.bad div{background:var(--red)}
@media (orientation:landscape){.tcs,.tcs-c{width:116px}.tcs-c{height:116px}.tcg{width:158px}}`;
