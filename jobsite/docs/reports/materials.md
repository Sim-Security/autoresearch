# materials

All 67 names in TABLE now have finished looks. 66 have canvas-generated textures; `emissive` stays flat by design.

Painting is lazy, on the first `sim.mats.get(name)`. The painters live in src/world/materials.js and are imported by the core file, so textures appear even if `--only` omits `materials`. Reflections need the `materials` module.

- **Fewer textures:** roughness is packed in the albedo alpha channel, so there are no separate roughness maps. Rough surfaces use Lambert; metals, glass, wet and polished ones use Standard.
- **Tiling hidden:** a shared low-frequency layer hides repeats on large surfaces. Close-up grain is added at medium and high quality.
- **Low quality:** normal maps are dropped and relief is baked into the colour.
- **Reflections:** two small cubes, open site and interior, switch with the player's zone and follow the light level. sky.js already replaces the outdoor one with the live sky.
- **Quality changes in settings** repaint live and keep the same material objects.

Texture scale changed for some materials, to match real sizes:
- gypsum, gypsumGreen, taped, sheathing: 2.44 m (two staggered 1.22 m boards)
- brick: 1.2192 m
- block: 1.6256 m

Gallery and checks: `node tools/play.mjs tests/materials.play.mjs --size 1400x860 --query "skip=1&fresh=1&q=medium&only=materials"`. Set MAT_VIEWS to pick pictures, for example `wall,indoor,close:brick,near:gypsum,floor:mud`.

## API

sim.mats.get(name) returns a shared THREE material. userData.tile = metres per repeat; userData.env = base reflection strength on Standard materials. 'signs0', 'signs1' and so on resolve to the sign page materials. An unknown name logs an error and returns 'concrete'.
sim.mats.names: every TABLE key.
sim.mats.environments = { outdoor, indoor }: PMREM cube textures, set by the `materials` module. Replacing .outdoor is allowed and sky.js does it. Use the same cube size to avoid shader recompiles: 64 at low, 128 otherwise.
sim.mats.setEnvironment(texture) and sim.mats.setEnvironmentLevel(k). The `materials` module calls both automatically.
sim.mats.adopt(quality): repaint after a quality change (automatic).
sim.mats.drift(dt): moves the water ripples (automatic).
sim.mats.stats() returns { count, ms, megabytes, slowest }. sim.mats.painted = number of paint jobs so far.

core/materials.js exports TABLE and createMaterials. TABLE rows are [base colour, roughness, metalness, tile metres, options]; options are documented at the top of the file.
world/materials.js exports paint(name, {size, tile, base, rough, normal, shade}) returning {albedo, normal}, plus paintGrime, buildEnvironments(renderer, size) and releaseNoise.

Tintable, near white: paint, metal, plastic, fabric, tarp, skin, emissive.
See-through, cast no shadow: poly, glass, chainlink, debrisNet, water, shrinkwrap. snowFence is cut-out and does cast shadows.

## Known issues

- Small-tile materials (copper, rebar, insulation, firestop, rubber) show their repeat on surfaces wider than about 1.5 m. They are sized for pipes, bars, cavities and beads.
- The mud tyre ruts always run along v (north to south on a floor) and repeat every 5 m, so a very large mud area shows parallel tracks.
- A medium to high switch keeps the existing texture filtering until reload, because both use 512 px textures and nothing is repainted.
- I ran one read-only `git status` at the start, before reading the rule against git commands. It changed nothing.

## Requested from others

- src/core/kit.js (optional): wood grain has a fixed direction, along u for lumber and along v for ply and wood. In kit.bar the side faces run along u but the top and bottom faces run along v, so grain on the top of a lumber plank runs crosswise. Fix: in _box, for mat 'lumber', swap u and v on faces where the v side is longer. For now zone authors can lay long lumber as k.box with the long side on X.
- Zone authors: ceilingTile has fissures only, no grid, so draw the T-bars with k.bar at 0.61 m spacing.
- Zone authors: asphalt has only fine cracks. Patches, sealed joints and line painting should be separate geometry or decals, because they would visibly repeat in the texture.
- Zone authors: geometry added outside the kit needs a `color` attribute, otherwise these materials render black.
