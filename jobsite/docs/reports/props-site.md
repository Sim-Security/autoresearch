# props-site

All 76 props in the props_site.js catalogue are built, with names matching ARCHITECTURE section 5 exactly. Use them with sim.props.place(k, name, x, y, z, opts) or sim.props.spawn(name, x, y, z, opts).

Signs carry printed labels and show blank backs from behind. Loose props use a single material, so each spawned type is one draw call.

Conventions:
- Lengths run along X and the working face is +Z.
- Seacan and dumpster doors are at +X. Trailer tongues are at -X.
- The guardrail's safe side is +Z.
- The fire extinguisher, first aid kit, temp panel, eyewash, cooler and lockout station come with a stand on a floor and mount on a wall or table when placed higher. Force it with wall: true or false.
- Scaffolds register their own climb line at the +X end unless climb is false.

Weight: 85,613 triangles across all 76 default props. 39 of them exceed the 900 guideline, and the heaviest is about 2,570.

tests/props_site.play.mjs lays everything out, takes overviews and close-ups, runs a drop test, and throws if a check fails. Env switches: PROPS, GRID, TURN=1 for rear views, VAR=1 for option variants, SHEETS=0, DROP=0.

## API

export const NAMES (76 names); default export { id: 'props-site', init(sim) }.

Options beyond the catalogue:
- pallet[n,color]; block-pallet[n,full]; lumber-stack[len,layers]; ply-stack[n,form]; rebar-bundle[len,n]
- pipe-rack[len,kind mixed|black|copper|pvc|conduit|galv|castiron|sprinkler|steel,color]; jersey-barrier[len,text]; dirt-pile/gravel-pile[r,h,color]
- seacan[len,color,open true|angle,label,text]; dumpster[len,h,fill 0..1|empty|full|wood|drywall|metal|concrete|cardboard|mixed,stream,level,label,color]; gang-box[open,label,color]
- garbage-bin[label,labelBg,labelFg,color]; water-tank[potable,label]; fuel-tank[label]; propane-bottle[big,color]; propane-cage[n]; porta-potty[color,occupied]; debris-chute[h,color]
- cable-reel[color,fill]; generator[label,color]; light-tower[on,h,color]; cord[pts,r,color,ends]; temp-panel[wall,open]; string-lights[len,spacing,on,light,ends,color] (y=0 is the bottom of the lamps); work-light[on,light,color]
- cylinder-cart[secured,o2]; table-saw[guard]; chop-saw[bench,down]; laser-level/total-station[h]
- scaffold-bay[bays,lifts,noRail,insideOpen,missingMid,noToe,tag green|yellow|red|none,climb] with decks at y=2,4,6; rolling-scaffold[lifts, same flags]
- ladder[h,lean true|radians,kind 'jobbuilt',tied,color]; stepladder[h,closed,color]; guardrail[len,missingMid,missingTop,noToe,clamp,color]; floor-cover[w,d,label,unsecured]
- fence-panel[len,h,privacy,sign]; drum[kind 'steel',color]; barricade[light]; tape-run[len,color,text,y,posts]; sign-post[text,head,bg,fg,w,h]; silt-fence[len,down]; manlift-gate[w,open,color]
- form-panel[w,h,brace,label]; shore-post[h,color,tag]; shore-frame[h,len]; column-form[h,rebar,brace,label]; rebar-column[h,s,spacing,caps,chairs]; rebar-mat[w,d,spacing,single,top,r]
- wheelbarrow[load,color]; shovel[square]; bucket[lid,fill,color]; hardhat[color,logo]; cooler[stand,color]; fire-extinguisher[tagged,wall]; eyewash[wall]; first-aid-kit[stand]; lockout-station[wall]; wind-sock[h,droop,sign]

## Known issues

- 39 of the 76 default props are over the 900-triangle guideline. The two heaviest, pipe-rack and scaffold-bay, are about 2,570, slightly over the 2,500 hero limit.
- Some option variants go well past 2,600 triangles: an open seacan is 4,364 and a 6 m copper pipe rack is 3,676. Use inst: true when repeating heavy props.
- Form plywood on form-panel and column-form looks fairly dark and orange, because of the shared ply material.
- On an unsecured cylinder-cart the loose chain cannot be seen from the front; the visible clues are the missing chain round the bottles and one bottle leaning slightly.

## Requested from others

- src/core/props.js proto() and Kit.group(): a chunk size of 1e9 still splits at x = 0 and z = 0 because of Math.floor, so prototypes break into up to 4 meshes per material. Use chunk: [Infinity, Infinity] with a guard for NaN, or a fixed key. props_site.js already works around this for itself; other prop files probably pay the extra draw calls.
- src/core/kit.js _geo(): clamp vertex colours to 1 before writing the 8-bit buffer. A geometry colour of 1.01 wraps round to black. props_site.js clamps its own geometry.
- src/core/signs.js: the sign material is double-sided with polygonOffset -2, so lettering shows mirrored through thin backing plates seen from behind. Consider FrontSide, with an opt-in for printed tape. props_site.js adds blank backs to its own signs.
