# props-interior

All 72 catalogue props now exist under their exact names: 48 interior and 24 medical, all procedural and all rendered. Place them with k.prop(name, x, y, z, opts) or k.dyn(name, ...).

Every prop faces +Z. y = 0 is the floor, except wall, counter and ceiling items, where y = 0 is the item's bottom edge. Both file headers list those items with usual mounting heights, and most options are described in the headers or beside each prop.

Highlights:
- Interior: hollow metal, wood, glass and double doors; a plan table with drawing sheets built from the real grid; a whiteboard with a Level 3 pull plan; lit monitors.
- Medical: beds (made, bare or shrink-wrapped), headwalls with Canadian or US gas colours, articulated booms, twin surgical lights, an MRI (finished or as the bare delivered magnet), a CT and a crash cart.

I checked the options the zone files pass and added three they used that were missing: tv-screen off, folding-table w and equipment-crate damaged.

The brief's 60 to 900 triangle range is not met everywhere: 37 of the 102 rendered entries are above 900.

## API

Module ids: 'props-interior', 'props-medical'. Name lists: `names` in both files, also exported as INTERIOR_PROPS and MEDICAL_PROPS.

INTERIOR OPTIONS
door {w,h,t,kind:'hm|wood|glass|double',angle (degrees or radians, opens to +Z),hand:'l|r',lite:'narrow|half|none',color,frame,text|false,sign,closer,wrapped}; door-frame {w,h,t,tag,color}; drywall-stack {n,len,type:'x|mould|liner'}; drywall-cart {n}; stud-bundle {len,n}; paint-bucket {color}; insulation-bundle {kind:'mineral'}; flooring-roll {len,color}; base-cabinet {w,color,top}; upper-cabinet {w,color,open}; countertop {w,sink,color}; nurse-station {w,color,wrapped}; crash-rail {len,color}; corner-guard {h,peel}; drywall-lift {h,board}; baker-scaffold {h,rails,unlocked,color}; negative-air {duct}; zip-wall {w,h,open,door}; desk {kit,art,color}; office-chair, folding-chair, filing-cabinet, bookshelf, fridge {color}; whiteboard {w,h,blank}; folding-table {w,color}; tv-screen {w,art:'schedule|bim|log|site',off}; locker-row {n,color}; monitor, laptop {art}; drawing-roll {n}; drawing-set {sheet:'a|m|s|x'}; binder {i,flat}; hardhat-rack {n}; stanchion {len,color}.

MEDICAL OPTIONS
hospital-bed {head (degrees),made,wrapped,color}; stretcher {head,made,color}; headwall {w,monitor,equipped,region}; medical-boom {rod,a,b,l1,l2,turn,bare,region}: height 1.42 + rod; surgical-light {rod,a,on}: height 1.0 + rod; patient-lift {len,rod,at}: underside of rail .66 above y; mri-magnet {stage:'bare',vent,color}; patient-monitor {stand}; sanitizer {stand}; equipment-crate {label,w,h,d,damaged}; nurse-call-dome {state:'off|call|staff|bath|code'}; exam-light {on}; waiting-chairs {n,color}; crash-cart {color,region}; wheelchair {color}; lead-door {w,h,t,angle,hand,lit}; rf-panel-stack {n}; anesthesia-machine, sharps-bin {region}. region is 'ca|us' and defaults to the player's setting.

Head of bed, stretcher and OR table is at -Z. MRI and CT gantries are centred on the origin; the table runs along +Z to about 3 m.

Dynamic: mud-bucket, paint-bucket, insulation-bundle, office-chair, folding-chair, iv-pole, wheelchair.

SHARED BUILDERS exported by props_interior.js: rbox, loft, oval, turn, sweepX, cylX, cylZ, ringXZ, caster, print, printDisc, plate, plaque (small label with readable resolution), wrapLabel, txt, ART, screenOn, deskMonitor, hat, enableScreens.

## Known issues

- 37 of 102 rendered entries are above the brief's 900 triangle guide for ordinary props. Besides the named hero items, the heaviest are anesthesia-machine 2874, surgical-light 1784, coffee-station 1772, headwall 1758, wheelchair 1704, stretcher 1646 and paint-sprayer 1506. Watch zones that repeat them.
- The copper faces on rf-panel-stack look a little like wood from a distance, because the shared copper material has a strong grain and tarnish.
- Changing the region setting does not recolour medical gas outlets already built; it applies the next time a zone builds.
- hardhat-rack vests are single sided and the rack is meant for a wall, so it looks wrong from behind.
- Not rendered: laptop and monitor alternate art, stretcher made, nurse-call-dome staff, bath and off, corner-guard peel, upper-cabinet open, mri-magnet vent:false.

## Requested from others

- core/kit.js and core/signs.js: add a lit:true option for unlit, glowing screens. At present enableScreens(sim) in props_interior.js wraps sim.mats.get in memory so it can resolve materials named lit-signs0, lit-signs1 and so on. It works, but it belongs in core.
- zone_l1.js and zone_l2.js: shot.mjs reported 165,262 and 166,552 triangles, slightly over the 160k zone budget. Those owners may want to trim or reduce repeated heavy props.
