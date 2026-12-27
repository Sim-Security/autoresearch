// Material library. sim.mats.get('concrete') returns a shared THREE material; never create ad-hoc materials in zones.
// material.userData.tile = metres covered by one texture repeat (kit UVs are in metres and divided by it).
// Tintable materials are near-white: pass {color:'#c8102e'} to any kit call to tint via vertex colours (no extra draw call).
// Textures are painted on first use by world/materials.js. Every geometry needs a `color` attribute (the kit always writes one).
// A plain, an instanced and a skinned mesh need three different shaders. One material shared between them makes three.js look its shader up again at
// every change, so each kind gets a twin of the material: same textures, same settings, its own shader. fit(root) hands them out.
import * as THREE from '../../vendor/three.js';
import { paint, paintGrime, releaseNoise } from '../world/materials.js';
// name: [base colour, roughness, metalness, tile metres, options]
// options: std = MeshStandardMaterial (metals, glass, gloss), otherwise Lambert · res = texture size as a fraction of quality.tex · n = normal map strength (dropped at low quality)
//   drift = [metres, amount] slow brightness variation that hides tiling · grit = [metres, amount] close-up grain (medium and up) · env = reflection strength
//   blend = see-through, texture alpha is coverage · opacity, alphaTest, side, tint, emissive, glow = share of self light (fluorescent dyes)
const DS = THREE.DoubleSide;
export const TABLE = {
  concrete: ['#a8a6a2', .92, 0, 3, { drift: [19, .2], grit: [.31, .16] }], concreteFloor: ['#b3b0aa', .55, 0, 4, { std: 1, env: .8, drift: [23, .11], grit: [.33, .12] }], concreteWet: ['#6f6e6b', .25, 0, 3, { std: 1, n: 1, drift: [13, .2] }], concreteRaw: ['#9f9c96', .95, 0, 2.4, { n: 1, drift: [17, .17], grit: [.29, .17] }],
  ply: ['#c6a475', .8, 0, 2.44, { drift: [13, .16], grit: [.37, .1] }], lumber: ['#d5b687', .85, 0, 1.2, { drift: [5.3, .15] }], osb: ['#c09c68', .85, 0, 1.22, { drift: [9, .1] }], wood: ['#a4764a', .45, 0, 1, { std: 1, env: .8, drift: [7, .08] }],
  gypsum: ['#d9d8d2', .95, 0, 2.44, { drift: [15, .06], grit: [.35, .05] }], gypsumGreen: ['#a9c3a6', .95, 0, 2.44, { drift: [15, .07], grit: [.35, .05] }], taped: ['#d3d1c9', .95, 0, 2.44, { drift: [15, .05], grit: [.35, .05] }], sheathing: ['#d3b457', .95, 0, 2.44, { drift: [15, .09], grit: [.3, .09] }], shaftliner: ['#8fa7c4', .95, 0, .6, { res: .5, drift: [9, .07] }],
  paint: ['#ffffff', .7, 0, 2, { tint: 1, res: .5, drift: [17, .035] }], metal: ['#ffffff', .45, .35, 1, { tint: 1, std: 1, res: .5, env: .9 }], plastic: ['#ffffff', .5, 0, 1, { tint: 1, std: 1, res: .25, env: .8 }], fabric: ['#ffffff', .95, 0, .5, { tint: 1, res: .5 }],
  rubber: ['#26262a', .9, 0, .5, { res: .25 }], galv: ['#b9bfc3', .38, .75, 1, { std: 1, drift: [7, .08] }], stud: ['#c4cacd', .4, .7, .6, { std: 1, res: .5, drift: [5, .06] }], deck: ['#aab1b5', .45, .7, .9, { std: 1, n: 1, env: .9, drift: [11, .12] }], ductGalv: ['#c3c9cc', .35, .8, 1.2, { std: 1, drift: [7, .08] }],
  steelRed: ['#7a4638', .75, .25, 1, { res: .5, drift: [6, .2], grit: [.3, .12] }], steelGrey: ['#7f858a', .55, .4, 1, { std: 1, res: .5, drift: [6, .1] }], rebar: ['#75503f', .85, .4, .3, { res: .5, n: 1, drift: [3, .3] }], rust: ['#74503a', .95, .2, 1, { res: .5, drift: [6, .2], grit: [.25, .14] }],
  stainless: ['#c9ced1', .25, .95, 1, { std: 1, res: .5, env: 1.1 }], aluminium: ['#d5d8da', .35, .85, 1, { std: 1, res: .5 }], copper: ['#c47a48', .3, .95, .5, { std: 1, res: .5, env: 1.15, drift: [4, .12] }], pipeBlack: ['#2f3133', .5, .4, .5, { std: 1, res: .5, drift: [4, .2] }], castIron: ['#3a3c40', .8, .3, .5, { res: .5, drift: [4, .16] }],
  foil: ['#d9dcde', .3, .85, .6, { std: 1, res: 1, n: .9, env: 1.05 }], insulation: ['#e9a7b5', 1, 0, .6, { res: .5, n: .9, drift: [5, .1] }], mineralwool: ['#a0977a', 1, 0, .6, { res: .5, n: .9, drift: [5, .12] }], fireproof: ['#8f8c86', 1, 0, .8, { res: .5, n: .9, drift: [5, .14] }], firestop: ['#b3261e', .8, 0, .3, { res: .25, drift: [2, .1] }],
  tarp: ['#ffffff', .7, 0, 1.5, { tint: 1, side: DS, res: .5, n: .8 }], poly: ['#eef4f6', .3, 0, 2, { std: 1, blend: 1, opacity: .46, side: DS, res: .5, n: .9 }], glass: ['#9fc3cf', .06, .1, 3, { std: 1, blend: 1, opacity: .26, res: .25, env: 1.35 }], glassDark: ['#27404a', .08, .5, 3, { std: 1, res: .25, n: .07, env: 1.35 }],
  chainlink: ['#c4c9cc', .5, .6, .6, { blend: 1, alphaTest: .03, side: DS }], debrisNet: ['#4c7a57', .9, 0, .8, { blend: 1, opacity: .84, side: DS, drift: [6, .16] }], snowFence: ['#ff6a13', .8, 0, .5, { alphaTest: .4, side: DS, res: .5, glow: .1 }],
  dirt: ['#7c6a57', 1, 0, 5, { n: .75, drift: [31, .34], grit: [.5, .2] }], mud: ['#5a4a3b', .6, 0, 5, { std: 1, n: .85, drift: [29, .28], grit: [.47, .14] }], gravel: ['#8d8a84', 1, 0, 3, { n: .9, drift: [23, .24], grit: [.4, .14] }], sand: ['#c9b184', 1, 0, 3, { res: .5, n: .8, drift: [17, .18], grit: [.3, .16] }], asphalt: ['#57585a', .95, 0, 5, { drift: [27, .24], grit: [.41, .3] }], grass: ['#6c744c', 1, 0, 6, { drift: [33, .26], grit: [.9, .22] }], water: ['#41535a', .08, .1, 6, { std: 1, blend: 1, opacity: .85, res: .5, n: .6, env: 1.2 }],
  brick: ['#8d4a36', .95, 0, 1.2192, { n: 1, drift: [9, .15], grit: [.21, .1] }], block: ['#a7a59e', .98, 0, 1.6256, { n: 1, drift: [11, .13], grit: [.27, .14] }], stone: ['#b8b2a6', .9, 0, 2, { drift: [11, .1], grit: [.33, .1] }], tile: ['#e6e8e8', .2, 0, .6, { std: 1, res: .5, n: 1, drift: [9, .04] }], vinyl: ['#c7d0cf', .35, 0, 2, { std: 1, env: .85, drift: [19, .06] }], terrazzo: ['#cfcac0', .25, 0, 2, { std: 1, env: .9, drift: [19, .07] }], carpet: ['#4d5966', 1, 0, 1, { res: .5, drift: [13, .12] }],
  ceilingTile: ['#f0efea', .98, 0, .61, { drift: [13, .03] }], cardboard: ['#b0916a', .95, 0, 1, { res: .5, drift: [4, .12] }], paper: ['#f4f3ee', .95, 0, .5, { res: .25 }], shrinkwrap: ['#e8eef0', .25, 0, 1, { std: 1, blend: 1, opacity: .62, side: DS, res: .5, n: .8 }],
  hivis: ['#d6f22a', .8, 0, .5, { res: .25, glow: .2 }], hivisOrange: ['#ff6a13', .8, 0, .5, { res: .25, glow: .16 }], skin: ['#ffffff', .7, 0, 1, { tint: 1, res: .25 }],
  emissive: ['#ffffff', 1, 0, 1, { tint: 1, emissive: 1 }], dark: ['#1b1c1e', .9, 0, 1, { res: .25 }], white: ['#f3f3f0', .45, 0, 1, { std: 1, res: .25, env: .8 }],
};
// ---- shader additions. Roughness rides in the albedo's alpha channel (one texture instead of two), diffuse image-based light is left to the
// engine's hemisphere light so Lambert and Standard surfaces match, and reflections make glass more opaque where it glares.
const GRIME_HEAD = 'uniform sampler2D grimeMap; uniform vec4 grime;\n';
const grimeCode = (packed, grit) => `
vec2 gUv = vMapUv * grime.x + vMapUv.yx * vec2( .37, -.31 ) * grime.x; vec4 gSlow = texture2D( grimeMap, gUv );
diffuseColor.rgb *= 1.0 + ( gSlow.r - .5 ) * grime.y * 2.0;${grit ? '\ndiffuseColor.rgb *= 1.0 + ( texture2D( grimeMap, vMapUv * grime.z ).b - .5 ) * grime.w * 2.0;' : ''}`;
const PACKED_ROUGH = 'float roughnessFactor = clamp( roughness * sampledDiffuseColor.a, .045, 1.0 );', GLOSS_DRIFT = '\nroughnessFactor = clamp( roughnessFactor * ( 1.0 + ( gSlow.g - .5 ) * .5 ), .045, 1.0 );';
const REFLECT = `#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
#endif`;
// The few real lamps would each burn a hard white disc into smooth glass that looks like a second sun: glass keeps the sun and the reflections, not those.
const LAMP_END = '#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )', NO_LAMP_SPOT = THREE.ShaderChunk.lights_fragment_begin.replace(LAMP_END, 'reflectedLight.directSpecular *= .04;\n' + LAMP_END);
function patch(m, f, u) {
  const key = 'site' + (f.packed ? 'R' : '') + (f.grime ? 'G' : '') + (f.grit ? 'D' : '') + (f.glare ? 'A' : '');
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (sh) => {
    let s = sh.fragmentShader; const swap = (a, b) => { s = s.replace(`#include <${a}>`, b); };
    if (f.grime) { sh.uniforms.grimeMap = u.map; sh.uniforms.grime = u.grime; swap('map_pars_fragment', '#include <map_pars_fragment>\n' + GRIME_HEAD); swap('map_fragment', '#include <map_fragment>' + grimeCode(f.packed, f.grit)); }
    if (f.packed) swap('roughnessmap_fragment', PACKED_ROUGH + (f.grime ? GLOSS_DRIFT : ''));
    if (m.isMeshStandardMaterial) swap('lights_fragment_maps', REFLECT);
    if (f.glare) { swap('lights_fragment_begin', NO_LAMP_SPOT); swap('opaque_fragment', 'diffuseColor.a = clamp( diffuseColor.a + dot( totalSpecular, vec3( .4 ) ), 0.0, 1.0 );\n#include <opaque_fragment>'); }
    sh.fragmentShader = s;
  };
}
function texture(data, N, srgb, aniso) {
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; t.needsUpdate = true; return t; // the GPU copy is enough, free the JS one
}
export function createMaterials(initialQuality) {
  const cache = new Map(), cost = new Map(); let tidy = 0, quality = null, env = null, level = 1, bytes = 0, painted = 0; const grimeMap = { value: null }, bare = new Set(), twins = new WeakMap();
  const q = () => (quality ||= globalThis.__sim?.engine?.quality || initialQuality || { tex: 512, aniso: 4 }); const plain = (o) => q().tex <= 256;
  const sizeOf = (x) => Math.max(128, Math.round(q().tex * (x.res || 1)));
  // paint (or repaint) the textures of one material
  function dress(m) {
    const [base, rough, , tile, x = {}] = TABLE[m.name]; if (x.emissive) return; const t0 = performance.now(), N = sizeOf(x), low = plain();
    let art = null; try { art = paint(m.name, { size: N, tile, base, rough, normal: !!x.n && !low, shade: x.n ? .3 : 0 }); } catch (e) { console.error('[materials]', m.name, e); globalThis.__sim?.errors?.push('material ' + m.name + ': ' + (e.stack || e)); }
    if (!art) return; // keeps its plain colour
    for (const k of ['map', 'normalMap']) if (m[k]) { bytes -= m[k].userData.bytes; m[k].dispose(); m[k] = null; }
    const aniso = x.res && x.res <= .25 ? 1 : q().aniso, add = (d, srgb) => { const t = texture(d, N, srgb, aniso); t.name = m.name; t.userData.bytes = N * N * 4 * 1.33; bytes += t.userData.bytes; return t; };
    m.map = add(art.albedo, true); m.color.set('#ffffff'); if (art.normal) { m.normalMap = add(art.normal, false); m.normalScale.setScalar(x.n); }
    const packed = !!x.std && !x.blend, grime = !!x.drift; if (m.isMeshStandardMaterial) m.roughness = packed ? 1 : rough;
    if (grime && !grimeMap.value) { const s = low ? 128 : 256; grimeMap.value = texture(paintGrime(s), s, false, 1); }
    patch(m, { packed, grime, grit: grime && !!x.grit && !low, glare: !!x.std && !!x.blend }, { map: grimeMap, grime: { value: new THREE.Vector4(tile / (x.drift?.[0] || 1), x.drift?.[1] || 0, tile / (x.grit?.[0] || 1), x.grit?.[1] || 0) } });
    m.needsUpdate = true; for (const t of kin(m)) { for (const k of SAME) if (m[k] !== undefined) t[k] = m[k]; t.color.copy(m.color); if (m.normalMap) t.normalScale.copy(m.normalScale); t.needsUpdate = true; } painted++; clearTimeout(tidy); tidy = setTimeout(releaseNoise, 4000); cost.set(m.name, +(performance.now() - t0).toFixed(1));
  }
  function make(name) {
    const [c, rough, metal, tile, x = {}] = TABLE[name]; let m;
    if (x.emissive) m = new THREE.MeshBasicMaterial({ color: c, vertexColors: true, toneMapped: false });
    else if (x.std) { m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, vertexColors: true }); m.userData.env = x.env ?? 1; m.envMap = env; m.envMapIntensity = m.userData.env * level; }
    else m = new THREE.MeshLambertMaterial({ color: c, vertexColors: true });
    if (x.side) m.side = x.side; if (x.alphaTest) m.alphaTest = x.alphaTest; if (x.glow) m.emissive.set(c).multiplyScalar(x.glow);
    if (x.blend) { m.transparent = true; m.opacity = x.opacity ?? 1; m.depthWrite = false; m.forceSinglePass = true; }
    m.name = name; m.userData.tile = tile; if (api.later) bare.add(m); else dress(m); return m;
  }
  const SAME = ['map', 'normalMap', 'roughness', 'envMap', 'envMapIntensity', 'onBeforeCompile', 'customProgramCacheKey'], kin = (m) => Object.values(twins.get(m) || {});
  function twin(m, kind) {
    if (!kind || !m?.isMaterial || m.isShaderMaterial || m.userData.twin) return m; let set = twins.get(m); if (!set) twins.set(m, set = {}); if (set[kind]) return set[kind];
    const u = m.userData; m.userData = {}; const t = m.clone(); m.userData = u; t.userData = Object.assign(Object.create(u), { twin: true }); t.name = m.name; t.onBeforeCompile = m.onBeforeCompile; t.customProgramCacheKey = m.customProgramCacheKey; if (Object.hasOwn(m, 'onBeforeRender')) t.onBeforeRender = m.onBeforeRender; m.addEventListener('dispose', () => t.dispose()); return set[kind] = t;
  }
  const kindOf = (o) => (o.isInstancedMesh ? 'i' + (o.instanceColor ? 'c' : '') : o.isSkinnedMesh ? 's' : '') + (o.geometry?.attributes.color?.itemSize === 3 ? '3' : '');
  const lit = (fn) => { for (const m of cache.values()) if (m.isMeshStandardMaterial) { fn(m); for (const t of kin(m)) fn(t); } };
  const api = {
    names: Object.keys(TABLE), get painted() { return painted; },
    // later: materials asked for now get their textures afterwards, one at a time through dress() (a floor that is built ahead)
    later: false, get bare() { return bare.size; }, dress(all) { for (const m of bare) { bare.delete(m); dress(m); if (!all) break; } return bare.size; },
    twin, kindOf, all(fn) { for (const m of cache.values()) { fn(m); for (const t of kin(m)) fn(t); } },
    // give every mesh below root the twin made for its kind, and draw see-through sheets once instead of twice
    fit(root) { root.traverse((o) => { const m = o.material; if (!m || Array.isArray(m)) return; if (m.transparent && m.side === DS && !m.forceSinglePass) m.forceSinglePass = true; const k = kindOf(o); if (k) o.material = twin(m, k); }); },
    get(name, kind) {
      if (kind) return twin(api.get(name), kind); let m = cache.get(name); if (m) { if (!api.later && bare.delete(m)) dress(m); return m; }
      if (!TABLE[name]) { const page = /^signs\d+$/.test(name) && globalThis.__sim?.signs?.pages.find((p) => p.mat.name === name); if (page) return page.mat; console.warn('unknown material', name); globalThis.__sim?.errors?.push('unknown material ' + name + ' ' + ((new Error().stack || '').match(/src\/(?!core)[\w/]+\.js:\d+/) || [''])[0]); return api.get('concrete'); }
      cache.set(name, m = make(name)); return m;
    },
    // Reflections: texture is a PMREM cube, level follows the brightness of the ambient light (1 = clear day)
    setEnvironment(tex) { const first = !env !== !tex; env = tex; lit((m) => { m.envMap = tex; if (first) m.needsUpdate = true; }); },
    setEnvironmentLevel(k) { level = k; lit((m) => { m.envMapIntensity = m.userData.env * k; }); },
    // Quality changed while playing: repaint what exists at the new size, with or without normal maps
    adopt(next) { const was = quality; quality = next; if (!was || was.tex === next.tex) return; grimeMap.value?.dispose(); grimeMap.value = null; bare.clear(); for (const m of cache.values()) dress(m); },
    drift(dt) { const w = cache.get('water'); if (w?.normalMap) { w.normalMap.offset.x = (w.normalMap.offset.x + dt * .011) % 1; w.normalMap.offset.y = (w.normalMap.offset.y + dt * .007) % 1; } },
    stats: () => ({ count: cache.size, ms: Math.round([...cost.values()].reduce((a, b) => a + b, 0)), megabytes: +(bytes / 1048576).toFixed(1), slowest: [...cost].sort((a, b) => b[1] - a[1]).slice(0, 12) }),
  };
  return api;
}
