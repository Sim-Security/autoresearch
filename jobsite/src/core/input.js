// Touch, mouse, keyboard and gamepad -> one set of axes.
//   input.move {x,y}  (-1..1, y = forward)     input.look {x,y} radians accumulated since last read (use input.takeLook())
//   input.sticks.left/right {x,y} for machine controls; input.lift (-1..1) from the vertical slider / R,F keys
//   input.down(key) / input.pressed(name) for buttons: 'use','inspect','jump','tablet','crouch','grab','back'
//   input.setMode('walk'|'machine'|'none', {left:'label', right:'label', lift:'label'})
import { spent } from '../ui/ui.js';
export function createInput(sim, surface) {
  const keys = new Set(), edge = new Set(); const st = { l: null, r: null }; let look = { x: 0, y: 0 }, mode = 'none', labels = {}; const tapHandlers = new Set();
  const mk = (side) => { const el = document.createElement('div'); el.className = 'stick stick-' + side; el.innerHTML = '<div class="stick-ring"></div><div class="stick-knob"></div><div class="stick-label"></div>'; surface.appendChild(el); return el; };
  const elL = mk('left'), elR = mk('right'); const R = 52;
  const show = (el, s) => { el.classList.toggle('on', !!s); if (!s) return; el.style.transform = `translate(${s.ox}px,${s.oy}px)`; const dx = s.x - s.ox, dy = s.y - s.oy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, R / d); el.children[1].style.transform = `translate(${dx * k}px,${dy * k}px)`; };
  const val = (s) => { if (!s) return { x: 0, y: 0 }; const dx = (s.x - s.ox) / R, dy = (s.y - s.oy) / R, d = Math.hypot(dx, dy); const dead = .12; if (d < dead) return { x: 0, y: 0 }; const k = Math.min(1, (d - dead) / (1 - dead)) / d; return { x: dx * k, y: -dy * k }; };
  const rect = () => surface.getBoundingClientRect();
  surface.addEventListener('pointerdown', (e) => {
    if (e.target !== surface) return; if (mode === 'none') return; e.preventDefault(); const b = rect(), x = e.clientX - b.left, y = e.clientY - b.top; const left = x < b.width * (sim.state?.get('settings.leftHanded') ? 1 : .42) && (sim.state?.get('settings.leftHanded') ? x > b.width * .58 : true); const o = { id: e.pointerId, ox: x, oy: y, x, y, lx: x, ly: y, t: e.timeStamp || performance.now(), moved: 0, type: e.pointerType };
    if (mode === 'machine') { if (x < b.width / 2 && !st.l) { st.l = o; show(elL, o); } else if (!st.r) { st.r = o; show(elR, o); } }
    else if (left && !st.l && e.pointerType !== 'mouse') { st.l = o; show(elL, o); } else if (!st.r) st.r = o;
    try { surface.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
  });
  surface.addEventListener('pointermove', (e) => { const b = rect(); for (const k of ['l', 'r']) { const s = st[k]; if (!s || s.id !== e.pointerId) continue; s.x = e.clientX - b.left; s.y = e.clientY - b.top; s.moved += Math.abs(s.x - s.lx) + Math.abs(s.y - s.ly); if (mode === 'walk' && k === 'r') { const f = (s.type === 'mouse' ? .0032 : .0052) * (sim.state?.get('settings.look') ?? 1); look.x += (s.x - s.lx) * f; look.y += (s.y - s.ly) * f * (sim.state?.get('settings.invertY') ? -1 : 1); } s.lx = s.x; s.ly = s.y; if (k === 'l' || mode === 'machine') show(k === 'l' ? elL : elR, s); } });
  const up = (e) => { for (const k of ['l', 'r']) { const s = st[k]; if (!s || s.id !== e.pointerId) continue; st[k] = null; show(k === 'l' ? elL : elR, null); if (s.moved < 9 && (e.timeStamp || performance.now()) - s.t < 320 && e.type === 'pointerup') { const b = rect(); const ndc = { x: (s.x / b.width) * 2 - 1, y: -(s.y / b.height) * 2 + 1 }; for (const h of [...tapHandlers]) if (h(ndc, s) === true) { spent(); break; } } } };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) surface.addEventListener(t, up);
  surface.addEventListener('contextmenu', (e) => e.preventDefault());
  const MAP = { KeyE: 'use', Enter: 'use', KeyF: 'inspect', Space: 'jump', Tab: 'tablet', KeyC: 'crouch', KeyG: 'grab', Escape: 'back', KeyM: 'map' };
  addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.code === 'Tab' || e.code === 'Space') e.preventDefault(); if (!keys.has(e.code) && MAP[e.code]) api.press(MAP[e.code]); keys.add(e.code); }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); st.l = st.r = null; show(elL, null); show(elR, null); });
  const ax = (a, b) => (keys.has(a) ? 1 : 0) - (keys.has(b) ? 1 : 0); const pad = () => { try { return navigator.getGamepads?.()?.[0] || null; } catch { return null; } };
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  const api = {
    get mode() { return mode; }, lift: 0, virtualLift: 0, synthetic: null, // tests may set synthetic = {move:{x,y}, left:{}, right:{}, lift}
    setMode(m, l = {}) { mode = m; labels = l; st.l = st.r = null; show(elL, null); show(elR, null); elL.children[2].textContent = l.left || ''; elR.children[2].textContent = l.right || ''; surface.dataset.mode = m; sim.bus.emit('input:mode', { mode, labels }); },
    get move() { if (api.synthetic?.move) return api.synthetic.move; if (mode !== 'walk') return { x: 0, y: 0 }; const v = val(st.l), g = pad(); return { x: clamp(v.x + ax('KeyD', 'KeyA') + (g && Math.abs(g.axes[0]) > .15 ? g.axes[0] : 0)), y: clamp(v.y + ax('KeyW', 'KeyS') - (g && Math.abs(g.axes[1]) > .15 ? g.axes[1] : 0)) }; },
    get sprint() { return keys.has('ShiftLeft') || !!api.synthetic?.sprint || (st.l && Math.hypot(st.l.x - st.l.ox, st.l.y - st.l.oy) > R * 1.5); },
    sticks: { get left() { if (api.synthetic?.left) return api.synthetic.left; const v = mode === 'machine' ? val(st.l) : { x: 0, y: 0 }; return { x: clamp(v.x + ax('KeyD', 'KeyA')), y: clamp(v.y + ax('KeyW', 'KeyS')) }; }, get right() { if (api.synthetic?.right) return api.synthetic.right; const v = mode === 'machine' ? val(st.r) : { x: 0, y: 0 }; return { x: clamp(v.x + ax('ArrowRight', 'ArrowLeft')), y: clamp(v.y + ax('ArrowUp', 'ArrowDown')) }; } },
    get liftAxis() { return clamp((api.synthetic?.lift ?? 0) + api.virtualLift + ax('KeyR', 'KeyF')); },
    takeLook() { if (mode === 'walk') { look.x += ax('ArrowRight', 'ArrowLeft') * .035; look.y += ax('ArrowDown', 'ArrowUp') * .03; const g = pad(); if (g) { if (Math.abs(g.axes[2]) > .15) look.x += g.axes[2] * .045; if (Math.abs(g.axes[3]) > .15) look.y += g.axes[3] * .035; } } const o = look; look = { x: 0, y: 0 }; return o; },
    press(name) { edge.add(name); sim.bus.emit('input:' + name); }, pressed(name) { return edge.has(name); }, down: (code) => keys.has(code), endFrame() { edge.clear(); },
    onTap(fn) { tapHandlers.add(fn); return () => tapHandlers.delete(fn); }, // fn({x,y} ndc) return true to consume
  };
  return api;
}
