# Hospital Jobsite Simulator: architecture contract

A first-person, touch-first 3D construction-management simulator that runs in a phone browser. The player walks a hospital under construction, plays a real job role, finds deficiencies, operates machines with real physics, runs a P6-style schedule, resolves BIM clashes, and learns how a large general contractor works. **Everything is procedural: no image, model or audio files.** Read `docs/PROJECT_BIBLE.md` for the fictional project (people, companies, dates, money). Use its names everywhere.

## 1. Rules for every module
1. You own only the files named in your task. Never edit another owner's file. If you need a change elsewhere, work around it and list it in your final report under NEEDS.
2. Plain ES modules, no build step, no npm deps, no CDN. Import three only as `import * as THREE from '<rel>/vendor/three.js'`. Readable code (not minified), compact, comments only where they explain why.
3. Each file listed in `src/manifest.js` default-exports `{ id, init(sim){}, update?(dt, sim){}, fixed?(dt, sim){} }`. A module that throws is skipped, so guard cross-module calls: `sim.props.has('x')`, `sim.audio.play(...)` (always safe), `sim.npc.spawn` (always safe).
4. Never use `Math.random()` in world building (use `kit.rand()` or `sim.rng('seed')`), never `alert/confirm/prompt/window.open/print/download`, no network calls, no `<iframe>`.
5. Performance is a feature. Budget per interior zone: <= 160k triangles and <= 70 draw calls; exterior zones <= 120k triangles and <= 40 calls. Whole view <= 260 calls, <= 900k triangles. No per-frame allocation in `update`; no new materials outside `core/materials.js`/`world/materials.js` unless you have a shader reason. No real lights except through `kit.light()`. Repeated heavy props use `{inst:true}`.
6. Do not run git commands. Do not leave debug output. Put scratch files in `/tmp/<your-task>/`, not in the repo.
7. Text shown to players: plain, specific, correct construction language, sentence case, no em dashes, no emoji. Never cite a code clause you are not sure of: say "check the project spec" instead.
8. The game must never claim to be, or show the branding of, a real contractor, hospital, software or equipment maker. Say "P6-style", not a logo. Machines are generic.

## 2. World
Metres, Y up, **+X east, -Z north**. Player yaw 0 faces north, 90 faces west, 180 south, -90 (270) east. All coordinates come from `src/config.js` (`GRID, LEVELS, PLAN, SITE, F2F, SLAB, CEIL, GRADE, inRect`): read it first. Building footprint x 0..54, z 0..36, 9 m grid (1..7 west to east, A..E north to south). Floors B1 -4.5, L1 0, L2 4.5, L3 9, L4 13.5, L5 18, L6 22.5. Slab top is at the level elevation, 0.3 thick, so clear height is 4.2; finished ceilings at 2.75. Outside grade is -0.15.

Every level shares one plan: racetrack corridor (`PLAN.corridorN/S/W/E`), rooms on the perimeter, a support strip in the middle with the elevator core, stair A (door faces west), stair B (door faces east), mech shaft, elec room. The hoist lands on the south edge at x 15..19 on every level. **The teaching idea: each floor is frozen at a different stage of construction, so walking from B1/L1 to L6 walks backwards through the build.** (In-world explanation: the schedule is compressed for training.)

`world/structure.js` owns slabs, columns, core, stairs, basement walls (already solid). L6 slab is poured west of x = 33.6; the formwork deck east of it belongs to `zone_l6.js`. Interior zones own everything inside the slab edge on their level. `world/facade.js` owns everything on the perimeter (curtain wall, sheathing, perimeter guardrail, hoist gates, scaffold, swing stage).

## 3. Zones
```js
import { LEVELS, PLAN, inRect } from '../config.js';
export default { id: 'l4', init(sim) { sim.zones.define({
  id: 'l4', name: 'Level 4', blurb: 'Overhead rough-in', lazy: true,
  bounds: { min: [-0.5, 13.45, -0.5], max: [54.5, 17.95, 36.5] },      // interior levels: [y-0.05, y+4.45]
  nearDistance: 18,          // from outside, show the detail when the camera is closer than this (open floors 25..40, glazed floors 0..10)
  light: { exposure: 1.25, hemi: .7, sun: 1 }, ambience: 'interior-rough',
  build(k, sim) { ... }, update(dt, sim) { ... } }); } };
```
Exterior zones set `exterior: true, lazy: false, drawDistance: 220`. `build` must take < 400 ms on desktop. Interior detail is only visible when the player is on that level. Put things that must be seen from everywhere in the shell: `{shell:true}` per call or `k.bucket='shell'`. Objects that need their own THREE nodes (animated) go in `zone.extra = [object3D]` (set it inside build) and are then shown/hidden with the zone.

## 4. Kit cheat sheet (`src/core/kit.js`, read it)
**x,z = centre, y = BOTTOM** for upright things. Angles in radians. Colour tints only on tintable materials (`paint metal plastic fabric tarp skin emissive`), but any material accepts a subtle tint.
`k.box(mat, x,y,z, sx,sy,sz, {ry,rx,rz,color,solid,cast,shell,shade:[bottom,top],skip:'+y-y'})`, `k.boxMM(mat, x0,y0,z0,x1,y1,z1,o)`, `k.cyl(mat,x,y,z,r,h,{r2,seg,open,solid})`, `k.pipe(mat,[a],[b],r,o)`, `k.tube(mat,[pts],r,{bend})` (pipe with elbows, hoses, cords), `k.bar(mat,[a],[b],width,height,o)` (duct, tray, joist, plank), `k.ibeam(mat,[a],[b],flange,depth,o)`, `k.sphere`, `k.quad`, `k.prism(mat, [[x,z]..], y0,y1,{holes})`, `k.geo(mat, bufferGeometry, x,y,z,o)`, `k.slab(mat, rect, yTop, t, holes, o)`, `k.wall(mat,[x1,z1],[x2,z2], y,h,t,{openings:[{at,w,h,sill}]})` (slab and wall are solid by default), `k.collider(x,y,z,sx,sy,sz,o)` invisible solid, `k.sign(textOpts, x,y,z, w,h, {ry,back})` (faces +Z before rotation), `k.decal(textOpts, x,y,z, w,h,{ry})` floor marking, `k.push(x,y,z,ry)/k.pop()`, `k.at(x,y,z,ry, k=>{})`, `k.prop(name,x,y,z,{ry,inst,...opts})`, `k.dyn(name,x,y,z,{ry})` physics object, `k.ladder(x,y0,y1,z,ry)`, `k.light(x,y,z,{color,intensity,range})`, `k.interact({...})`, `k.deficiency({...})`, `k.npc({...})`, `k.rand()`.
Only make things `solid` that a person would bump into; thin clutter stays non-solid. Everything the player can stand on must be solid. Keep corridors walkable: at least 1.2 m clear unless blocking is the deficiency.
Animated objects: build geometry once with `const kk = new sim.Kit(sim,{noPhysics:true}); ...; const group = kk.group();`, then move the group; for solids use `sim.physics.kinematic(group,{pos,quat,colliders,platform:true})`.
Materials (`core/materials.js` TABLE lists all names): concrete concreteFloor concreteWet concreteRaw ply lumber osb wood gypsum gypsumGreen taped sheathing shaftliner paint metal plastic fabric rubber galv stud deck ductGalv steelRed steelGrey rebar rust stainless aluminium copper pipeBlack castIron foil insulation mineralwool fireproof firestop tarp poly glass glassDark chainlink debrisNet snowFence dirt mud gravel sand asphalt grass water brick block stone tile vinyl terrazzo carpet ceilingTile cardboard paper shrinkwrap hivis hivisOrange skin emissive dark white.

## 5. Prop catalogue (fixed names; options in brackets). Props face +Z, sit on y = 0 unless noted
**props_site.js**: pallet, block-pallet, lumber-stack[len], ply-stack[n], rebar-bundle[len], pipe-rack[len,kind], jersey-barrier[len], fence-panel[len], cone(dyn,carry), drum(dyn), barricade(dyn), tape-run[len], sign-post[text,head,bg], porta-potty, seacan[len,color,open], dumpster[len,fill], gang-box, generator, light-tower, fuel-tank, propane-cage, propane-bottle(dyn,carry), temp-heater, floor-fan, scaffold-bay[bays,lifts], rolling-scaffold, ladder[h], stepladder[h](dyn,carry), guardrail[len,missingMid,missingTop,noToe], floor-cover[w,d,label], debris-chute[h], wheelbarrow(dyn), broom(dyn,carry), shovel(dyn,carry), bucket(dyn,carry), garbage-bin[label], hose-reel, water-tank, silt-fence[len], spill-kit, fire-extinguisher[tagged], eyewash, first-aid-kit, temp-panel, spider-box, cord[pts], string-lights[len], work-light, form-panel[w,h], shore-post[h], shore-frame[h], column-form[h], rebar-column[h], rebar-mat[w,d], concrete-bucket, welder, cylinder-cart[secured], table-saw[guard], chop-saw, rebar-bender, laser-level, total-station, tool-bag(dyn,carry), hardhat[color](dyn,carry), radio(dyn,carry), cooler, sandbag-pile, cable-reel, dirt-pile[r], gravel-pile[r], brick-pallet, tarp-stack, manlift-gate, wind-sock, sling-set, lockout-station.
**props_mep.js** (hung items: y = 0 is the BOTTOM of the item; pass `rod` = rod length to draw hangers up): duct[len,w,h,wrap,rod], duct-stack, duct-elbow[w,h], vav[rod], flex-duct[pts], diffuser[size], grille, damper, trapeze[w,rod], clevis[r,rod], valve[r,kind], pump, chiller, boiler, ahu[len], cooling-tower, expansion-tank, heat-exchanger, water-heater, vfd, panelboard[open,cover], switchgear[n], transformer, genset, ats, ups, cable-tray[len,fill,rod], conduit-rack[len,n,rod], jbox[cover], sprinkler-head[kind], sprinkler-riser, fire-pump, fire-alarm-panel, fire-hose-cabinet, medgas-zone-valve, medgas-outlets, medgas-manifold, medgas-alarm, floor-drain, backflow, toilet-carrier, toilet, hand-sink, scrub-sink, mop-sink, server-rack, troffer[on], highbay[on], downlight[on], exit-sign, smoke-detector[bagged], camera-dome, receptacle[red], wall-switch, thermostat, mep-rack[len] (prefab multi-trade rack), pipe-bundle[len,r].
**props_interior.js**: door[w,h,kind:hm|wood|glass|double,angle], door-frame[w,h], drywall-stack[n], drywall-cart, stud-bundle[len], mud-bucket(dyn,carry), paint-bucket[color](dyn,carry), paint-sprayer, insulation-bundle(dyn,carry), ceiling-tile-stack, flooring-roll, tile-stack, base-cabinet[w], upper-cabinet[w], countertop[w], nurse-station, crash-rail[len], corner-guard, drywall-lift, baker-scaffold, hepa-vac, negative-air, zip-wall[w,h], sticky-mat, desk, office-chair(dyn), plan-table, whiteboard[w,h], folding-table, folding-chair(dyn), tv-screen[w], filing-cabinet, bookshelf, coffee-station, microwave, water-cooler, fridge, locker-row[n], monitor, laptop, drawing-roll, drawing-set, binder, printer, boot-rack, hardhat-rack, safety-board, stanchion.
**props_medical.js**: hospital-bed, stretcher, headwall, medical-boom (y = 0 is the bottom, hangs from `rod`), surgical-light[rod], anesthesia-machine, or-table, mri-magnet, ct-scanner, xray-unit, patient-monitor, iv-pole(dyn), wheelchair(dyn), equipment-crate[label], blanket-warmer, nurse-call-dome, patient-lift[len], sharps-bin, sanitizer, exam-light, waiting-chairs[n], crash-cart, lead-door, rf-panel-stack.
Zones may also build bespoke geometry; do that for anything that makes the place believable.

## 6. People: `k.npc({...})` / `sim.npc.spawn`
`{ id, name, trade (key of cfg.TRADES), role?, at:[x,y,z], yaw (deg), anim:'idle|talk|hammer|drill-up|weld|carry|walk|kneel|point|tablet|shovel|sweep|ladder|sit|signal|measure|operate', path?:[[x,y,z],...] (walks a loop), pathSpeed?, dialogue?: id, look?:{hat:'#fff',vest:'lime|orange',gender?,skin?}, ppe?:{hat,vest,glasses,gloves,harness} (set one false when that IS the deficiency), prop?: 'propname', talkLine?: 'one-line bark' }`. Aim for 6 to 12 workers per active zone doing real tasks, in small crews.
Dialogue: `sim.npc.addDialogue(id, { start:'a', nodes:{ a:{ say:'...', options:[{ t:'player line', to:'b', fx:{team:2}, learn:'topicId', flag:'x', best:true }] }, b:{...}, end } })`.

## 7. Deficiencies and good practice: `k.deficiency({...})`
Build the thing physically so a sharp player can SEE it; the target is just a sphere around it.
```js
k.deficiency({ id:'l4-hanger-spacing', title:'Duct hangers too far apart', kind:'deficiency'|'hazard'|'clash'|'good', // 'good' = a decoy that is correct
  category:'safety|quality|coordination|housekeeping|environment|infection-control|documentation|schedule',
  severity:1|2|3,                       // 1 minor/punch, 2 major, 3 stop work now
  trade:'hvac',                         // who fixes it (cfg.TRADES key)
  roles:['qaqc','field-coordinator'],   // whose walk should catch it (cfg.ROLES keys)
  at:[x,y,z], r:.8,                     // WORLD coordinates of the target centre and radius (0.4..1.6)
  look:'What you see, neutral wording, no giveaway',
  answers:[{t:'What is wrong (correct)',ok:true},{t:'plausible wrong'},{t:'plausible wrong'}],
  action:'observation|punch|ncr|rfi|hold|stop-work|reject|praise', // the right first action
  why:'Why it matters, 1-3 sentences', fix:'What right looks like and who does what',
  ref:{ ca:'...', us:'...', spec:'section or drawing' } })  // only references you are certain of; otherwise omit
```
Each interior zone: 12 to 18 items (about 3 of them `good`), spread across categories and roles, findable on foot, none inside another object. IDs are prefixed with the zone id. Also export the list so tests can read it: `export const DEFICIENCIES = [...]`.

## 8. Interactions, machines, missions
`sim.interact.add({ id, at:[x,y,z]|()=>Vector3, r, label, icon, when?, use(sim){} })`.
Machines: `sim.machines.add({ id, name, kind, blurb, topic (knowledge id), seat:()=>Vector3 (world point to stand near), r, controls:{left:'Slew / Trolley', right:'Hoist', lift:'...'}, cameras:[{id:'cab', label, get(camera){ set position+quaternion }}, ...], enter(sim), exit(sim) -> [x,y,z,yawRad] where the player ends up, drive(dt, {left,right,lift}, sim) (called in fixed step while seated), telemetry():[{label,value,warn}], tasks:[{ id, title, brief, tips:[..], start(sim), check(sim):{done,progress 0..1,text,fail?:reason,score?} }] })`. `machines/machines.js` runs seating, cameras, gauges, tasks and emits `machine:enter/exit/task {machine, task, score}`. Heavy physics runs only while the machine is active or a scripted cycle is visible.
Missions: `sim.missions.add({ id, role, order, title, brief, giver:npcId, time:'07:00', learn:[topicIds], steps:[...], debrief, kpi?:{...} })`. Step types: `{type:'goto', text, at:[x,y,z], r, hint}`, `{type:'talk', npc, dialogue?, text}`, `{type:'inspect', text, ids:[...], need:n}` or `{type:'inspect', zone, category?, need}`, `{type:'use', interact:id, text}`, `{type:'app', app, task?, text}`, `{type:'machine', machine, task, text}`, `{type:'choice', text, who?, options:[{t, say, fx:{safety,quality,schedule,cost,team}, best?}]}`, `{type:'quiz', text, ids:[quizIds]}`, `{type:'note', title, text}`.
Bus events: `zone:enter {zone,from}`, `inspect:found {id, correct, score}`, `app:open/close/task`, `machine:*`, `npc:talk {id}`, `npc:dialogue-end {id, dialogue}`, `interact:use`, `mission:start/step/done`, `kpi:change {key, delta, reason}`, `player:step {surface}`, `player:land/fall`, `boot:title/play/ready`, `incident`.
Score helpers (systems/score.js): `sim.score.kpi(key, delta, reason)`, `sim.score.xp(n, reason)`, `sim.score.learn(topicId)`, `sim.score.badge(id)`.

## 9. Tablet apps
`sim.ui.apps.register({ id, name, icon, group:'site|plan|docs|money|people|learn|system', order, blurb, roles?, badge?():n, mount(el, {sim, params, close, tools, bar}) { return { unmount(){}, back(){return false}, startTask(id){} } } })`. Finish a task with `sim.ui.apps.completeTask(appId, taskId, score0to100, {detail})`. Persist with `sim.state.get/set('apps.<id>')`.
Expose tasks as `app.tasks = [{id, title, brief, roles}]` so missions and the validator can see them.
DOM via `sim.ui.h(tag, attrs, ...children)`. Components: `ui.modal, ui.choice, ui.confirm, ui.toast, ui.tabs, ui.table, ui.meter, ui.tag, ui.icon`. App CSS: inject one `<style id="css-<app>">` from your module, all selectors prefixed `.app-<id>`.
**Phone first:** design for 390x844 portrait AND 844x390 landscape, then 1200 wide. 44 px touch targets, 16 px body text, nothing under 13 px, no hover-only affordances, no horizontal page scroll (wide grids scroll inside their own box). Works by touch: tap, drag with pointer events, pinch where it makes sense.
**Identity: a marked-up drawing sheet.** White bond paper, black ink, redline pen (`--red`) for problems, yellow highlighter (`--hl`) for the current or selected thing, blue pencil (`--blue`) for links and notes, green for approved. Barlow Condensed for headings (highway-sign lettering), Barlow for text. Flat, dense, exact, like good engineering drawings. No gradients, glass, glows, tracked capitals, coloured left-border cards, pill soup or emoji. Lay out like real construction documents: title blocks, logs, stamps, revision clouds, tick marks.

## 10. Knowledge base
`sim.knowledge.addTopic({ id:'trade-hvac', kind:'trade|machine|role|process|document|system|safety|quality|schedule|cost|contract', title, summary (1-2 sentences), body:[{h:'Heading', p:'...'}|{list:[...]}|{steps:[...]}|{table:{cols,rows}}], watchFor:[...], relatesTo:[topicIds], seeAt:[x,y,z]?, levels?:[...] })`, `addQuiz({ id, topic, q, options:[...], answer:index, why })`, `addTerm(term, definition, {topic})`. IDs: `trade-<cfg.TRADES key>`, `machine-<machine id>`, `role-<cfg.ROLES key>`, `process-<name>`, `doc-<name>`.

## 11. Testing (required before you report done)
- `node tools/shot.mjs --out /tmp/<task>/shots --only structure,materials,props-site,...,<yours> --shots '[{"name":"a","pos":[20,13.52,11.5],"yaw":-90,"pitch":-5}, {"name":"b","pos":[27,30,60],"yaw":0,"pitch":-30,"fly":true}, {"name":"app","app":"schedule"}]' [--size 390x844] [--hud]` renders real screenshots and prints draw calls, triangles, missing props and errors. **Open the PNGs with the Read tool and look at them critically.** Iterate until it looks like a real jobsite photo, not a diagram. `--only` takes manifest ids and keeps runs fast. Use as few browser launches as you can (several shots per run); launches are limited to 3 at once on this machine, so a run may wait for a slot.
- `node tools/play.mjs tests/<name>.play.mjs --query "skip=1&fresh=1&q=low&only=..."` runs a scripted play-test; write one for anything interactive.
- Pure logic gets `node --test tests/<name>.test.mjs`.
- Software rendering is slow; judge speed by draw calls, triangles and JS time, not by fps here.


## Phone memory (read before touching rendering, prints or textures)
A phone closes the page without a word when it holds too much, so memory is a hard limit: `node tools/memory.mjs` must stay under 450 MB at every stop and must not climb on a second tour.
- **Prints** (`core/signs.js`): a sign is a drawing instruction, painted the first time the camera meets its page and again whenever it returns, at a size that depends on distance. Draw callbacks must give the same picture every time and must not read anything that changes. Prints made while a zone is being built share that zone's pages. Never keep a canvas or a CanvasTexture per object.
- **Geometry** (`core/kit.js`): vertex arrays are dropped once the graphics chip has them (`attribute.array` is null after the first frame). Set `kit.keep = true` before `finish()` / `group()` if you change vertices later.
- **Data textures**: set `t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }` unless you update them.
- **Title role screen**: at most three full-detail people.
- **Start** (`ui/title.js`): every step out of the title runs on its own feet with a watchdog; a fault is logged and the game still opens.
- **After a crash** (`core/guard.js`): a note in localStorage shows that the last visit ended badly; the next start uses the low setting and Settings shows where it happened. A lost graphics context reloads by itself.
