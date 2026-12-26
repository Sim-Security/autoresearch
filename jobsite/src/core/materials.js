// Material library. sim.mats.get('concrete') returns a shared THREE material; never create ad-hoc materials in zones.
// material.userData.tile = metres covered by one texture repeat (kit UVs are in metres and divided by it).
// Tintable materials are near-white: pass {color:'#c8102e'} to any kit call to tint via vertex colours (no extra draw call).
import * as THREE from '../../vendor/three.js';
// name: [base colour, roughness, metalness, tile metres, extra]
export const TABLE = {
  concrete: ['#a9a6a0', .92, 0, 3], concreteFloor: ['#b3b0aa', .55, 0, 4], concreteWet: ['#6f6e6b', .25, 0, 3], concreteRaw: ['#9f9c96', .95, 0, 2.4],
  ply: ['#c9a36a', .8, 0, 2.44], lumber: ['#d7b27a', .85, 0, 1.2], osb: ['#c39a5b', .85, 0, 1.22], wood: ['#a8733f', .5, 0, 1],
  gypsum: ['#d9d8d2', .95, 0, 1.22], gypsumGreen: ['#a9c3a6', .95, 0, 1.22], taped: ['#dcdad4', .95, 0, 1.22], sheathing: ['#d8b23c', .95, 0, 1.22], shaftliner: ['#8fa7c4', .95, 0, .6],
  paint: ['#ffffff', .7, 0, 2, { tint: 1 }], metal: ['#ffffff', .45, .35, 1, { tint: 1 }], plastic: ['#ffffff', .5, 0, 1, { tint: 1 }], fabric: ['#ffffff', .95, 0, .5, { tint: 1 }],
  rubber: ['#26262a', .9, 0, .5], galv: ['#b9bfc3', .38, .75, 1], stud: ['#c4cacd', .4, .7, .6], deck: ['#aab1b5', .45, .7, .9], ductGalv: ['#c3c9cc', .35, .8, 1.2],
  steelRed: ['#7d3b2e', .75, .25, 1], steelGrey: ['#7f858a', .6, .4, 1], rebar: ['#7a4a35', .85, .4, .3], rust: ['#7c4a2c', .95, .2, 1],
  stainless: ['#c9ced1', .25, .9, 1], aluminium: ['#d5d8da', .35, .85, 1], copper: ['#b8703f', .35, .85, .5], pipeBlack: ['#2f3133', .6, .4, .5], castIron: ['#3a3c40', .8, .3, .5],
  foil: ['#d9dcde', .3, .85, .6], insulation: ['#e9a7b5', 1, 0, .6], mineralwool: ['#a59a6a', 1, 0, .6], fireproof: ['#8f8c86', 1, 0, .8], firestop: ['#b3261e', .8, 0, .3],
  tarp: ['#ffffff', .7, 0, 1.5, { tint: 1, side: 2 }], poly: ['#eef4f6', .3, 0, 2, { opacity: .35, side: 2 }], glass: ['#9fc3cf', .06, .1, 3, { opacity: .28 }], glassDark: ['#27404a', .08, .5, 3],
  chainlink: ['#c4c9cc', .5, .6, .6, { alphaTest: .4, side: 2 }], debrisNet: ['#3f7d4a', .9, 0, .8, { opacity: .6, side: 2 }], snowFence: ['#ff6a13', .8, 0, .5, { alphaTest: .4, side: 2 }],
  dirt: ['#7d6247', 1, 0, 5], mud: ['#5a4632', .6, 0, 5], gravel: ['#8d8a84', 1, 0, 3], sand: ['#c9b184', 1, 0, 3], asphalt: ['#3d3e41', .95, 0, 5], grass: ['#5d7a3a', 1, 0, 6], water: ['#41535a', .08, .1, 6, { opacity: .8 }],
  brick: ['#8d4a36', .95, 0, 1.2], block: ['#a7a59e', .98, 0, 1.6], stone: ['#b8b2a6', .9, 0, 2], tile: ['#e6e8e8', .2, 0, .6], vinyl: ['#c7d0cf', .35, 0, 2], terrazzo: ['#cfcac0', .25, 0, 2], carpet: ['#4d5966', 1, 0, 1],
  ceilingTile: ['#f0efea', .98, 0, .61], cardboard: ['#b48a5a', .95, 0, 1], paper: ['#f4f3ee', .95, 0, .5], shrinkwrap: ['#e8eef0', .25, 0, 1, { opacity: .55 }],
  hivis: ['#d6f22a', .8, 0, .5], hivisOrange: ['#ff6a13', .8, 0, .5], skin: ['#ffffff', .7, 0, 1, { tint: 1 }],
  emissive: ['#ffffff', 1, 0, 1, { tint: 1, emissive: 1 }], dark: ['#1b1c1e', .9, 0, 1], white: ['#f3f3f0', .6, 0, 1],
};
export function createMaterials(quality) {
  const cache = new Map();
  return {
    names: Object.keys(TABLE),
    get(name) {
      if (cache.has(name)) return cache.get(name);
      const row = TABLE[name]; if (!row) { console.warn('unknown material', name); window.__sim?.errors?.push('unknown material ' + name); return this.get('concrete'); }
      const [c, rough, metal, tile, x = {}] = row;
      let m;
      if (x.emissive) m = new THREE.MeshBasicMaterial({ color: c, vertexColors: true, toneMapped: false });
      else m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal * .6, vertexColors: true, side: x.side ?? THREE.FrontSide });
      if (x.opacity) { m.transparent = true; m.opacity = x.opacity; m.depthWrite = false; }
      m.name = name; m.userData.tile = tile; cache.set(name, m); return m;
    },
  };
}
