// "See it on site": the coordinated Level 4 design model drawn as a coloured x-ray over the real world, at true coordinates.
import * as THREE from '../../vendor/three.js';
import { MODEL, SYSTEMS } from './bim_l4_model.js';
import { elementGeometry } from './bim_mesh.js';
export function createOverlay(sim) {
  let group = null, chip = null; const own = []; const HIDE = new Set(['structure', 'framing']);
  const keep = (x) => { own.push(x); return x; };
  function build() {
    group = new THREE.Group(); group.name = 'bim-overlay'; group.renderOrder = 900; const bySys = {};
    for (const el of MODEL.ELEMENTS) if (!HIDE.has(el.sys)) (bySys[el.sys] ||= []).push(elementGeometry(MODEL, {}, el));
    for (const [sys, list] of Object.entries(bySys)) { // one body and one line set per trade: about 20 draw calls in total
      const pos = [], idx = [], line = []; for (const g of list) { const base = pos.length / 3, P = g.body.attributes.position.array, I = g.body.index; for (let i = 0; i < P.length; i++) pos.push(P[i]); for (let i = 0; i < I.count; i++) idx.push(base + I.getX(i)); const E = g.edges.attributes.position.array; for (let i = 0; i < E.length; i++) line.push(E[i]); g.body.dispose(); g.edges.dispose(); }
      const body = keep(new THREE.BufferGeometry()); body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); body.setIndex(idx); const edges = keep(new THREE.BufferGeometry()); edges.setAttribute('position', new THREE.Float32BufferAttribute(line, 3)); const color = SYSTEMS[sys].color, soft = sys === 'ceiling';
      const m = new THREE.Mesh(body, keep(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: soft ? .05 : .3, depthTest: false, depthWrite: false, fog: false, toneMapped: false }))), l = new THREE.LineSegments(edges, keep(new THREE.LineBasicMaterial({ color, transparent: true, opacity: soft ? .4 : .95, depthTest: false, depthWrite: false, fog: false, toneMapped: false })));
      m.renderOrder = 900; l.renderOrder = 901; for (const o of [m, l]) { o.matrixAutoUpdate = false; o.frustumCulled = false; group.add(o); }
    }
    sim.scene.add(group);
  }
  const api = {
    model: MODEL, get on() { return !!group; },
    overlay(on = !group) {
      if (on && !group) { build(); const { h, icon } = sim.ui; chip = h('button', { type: 'button', class: 'bim-chip', 'aria-label': 'Turn the model overlay off', onClick: () => api.overlay(false) }, icon('cube', 20), h('span', null, 'Design model on'), icon('x', 18)); sim.ui.layers.hud.append(chip); }
      else if (!on && group) { sim.scene.remove(group); for (const o of own.splice(0)) o.dispose(); group = null; chip?.remove(); chip = null; }
      sim.bus.emit('bim:overlay', { on: !!group }); return !!group;
    },
    goto() { sim.ui.apps.close(); sim.player.teleport(12.2, MODEL.FLOOR + .05, 11.55, -Math.PI / 2, .26); },
  };
  return api;
}
