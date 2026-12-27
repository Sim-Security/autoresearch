// Named places for the site map and fast travel. The way there is worked out in map_ways.js, where you stand on arrival in map_stand.js.
// `at` is feet position. `yaw` is in degrees like everywhere else: 0 north, 90 west, 180 south, -90 east.
import { LEVELS, GRADE, GRID, SITE } from '../config.js';
export { viewAt, isInside, onBridge, compass, route, BRIDGE } from './map_ways.js';
export { safeSpot, arrive, aimOf } from './map_stand.js';

const G = GRADE, Y = (id) => LEVELS[id].y;
export const PLACES = [
  // outside
  { id: 'ped-gate', view: 'site', name: 'Pedestrian gate', at: [71.2, G, 67.2], yaw: 0, text: 'Sign in here every day. The sheet at this gate is what the count at the muster point is checked against.' },
  { id: 'gc-trailer', view: 'site', name: 'Site office', at: [82, SITE.gcTrailer.floor, 52], yaw: 0, text: 'Plan table, meeting room and the current drawing set. Mornings start here.' },
  { id: 'entrance', view: 'site', name: 'Main entrance', at: [43, G, 39.4], yaw: 0, text: 'The way into the tower on foot. Hard hat, vest, glasses and boots from here on.' },
  { id: 'hoist-l1', view: 'site', name: 'Hoist, ground landing', at: [12.6, G, 38.9], yaw: -90, text: 'One car serves every floor. Material moves on booked times, people share what is left.' },
  { id: 'pump', view: 'site', name: 'Concrete pump', at: [34.6, G, 39.2], yaw: -120, text: 'The boom reaches pour 14 from here. Trucks queue on the road behind it and are tested before they discharge.' },
  { id: 'crane-base', view: 'site', name: 'Tower crane base', at: [60, G, 24.5], yaw: 0, text: 'Look up before you cross and never stand under the hook. The base fence keeps people off the mast and the power feed.' },
  { id: 'steel-wing', view: 'site', name: 'Steel diagnostic wing', at: [76.5, G, 14.2], yaw: 0, text: 'The frame is going up from west to east. Stay out from under the bay being lifted into.' },
  { id: 'mobile-crane', view: 'site', name: 'Mobile crane', at: [93.5, G, 21], yaw: 90, text: 'Steel is picked from here. Look at the mats under the outriggers and the tape around the counterweight.' },
  { id: 'laydown', view: 'site', name: 'Laydown yard', at: [28.2, G, 57.5], yaw: 0, text: 'Zone A formwork and rebar, zone B prefab, zone C interiors. What arrives without a slot blocks somebody else.' },
  { id: 'gate-a', view: 'site', name: 'Gate A, trucks in', at: [-1.4, G, 69.6], yaw: 90, text: 'Every delivery enters here on a booked slot and drives one way, along the south face.' },
  { id: 'gate-b', view: 'site', name: 'Gate B, trucks out', at: [58.4, G, 69.8], yaw: -90, text: 'The only way out for trucks. Wheels are checked for mud before they reach the street.' },
  { id: 'pit-rim', view: 'site', name: 'Excavation, east rim', at: [-4.6, G, 5], yaw: 90, text: 'Look at how each side of the hole is held back or cut to a slope. Trucks, spoil and people keep back from the edge because their weight pushes on it.' },
  { id: 'pit-ramp', view: 'site', name: 'Excavation ramp', at: [-34, G, 43], yaw: 0, text: 'The way down for trucks and machines only. People use the timber stair in the south-east corner of the pit.' },
  { id: 'excavation', view: 'site', name: 'Excavation, bottom', at: [-32, SITE.pitDepth, 10], yaw: 0, text: 'Five metres down, where the future parkade starts. Know your way out before you start work.' },
  { id: 'muster-1', view: 'site', name: 'Muster point 1', at: [-45, G, 45], yaw: -90, text: 'For everyone west of the hoist. Go to your foreperson and be counted. Nobody goes back in for tools.' },
  { id: 'muster-2', view: 'site', name: 'Muster point 2', at: [95, G, 27], yaw: 90, text: 'For everyone east of the hoist, and the trailers. Forepersons report names, not numbers.' },
  // B1
  { id: 'b1-plant', view: 'b1', name: 'Plant corridor, north', at: [27, Y('b1'), 11.55], yaw: 90, text: 'Pumps, air handling and pipe mains, now being started up. A tag on a valve or a breaker means hands off.' },
  { id: 'b1-south', view: 'b1', name: 'Plant corridor, south', at: [30, Y('b1'), 24.45], yaw: -90, text: 'Service side of the basement. Listen: commissioning is the first time the building makes noise.' },
  { id: 'b1-stair', view: 'b1', name: 'Bottom of stair A', at: [7.35, Y('b1'), 15.4], yaw: -90, text: 'The west way out of the basement.' },
  // L1
  { id: 'l1-main', view: 'l1', name: 'Entrance corridor', at: [42.9, 0, 24.45], yaw: 180, text: 'Level 1 is nearly done. From here on the job is finding what is not right before the owner does.' },
  { id: 'l1-ed', view: 'l1', name: 'Emergency corridor', at: [7.35, 0, 20], yaw: 90, text: 'Patients will arrive on this side, from the ambulance bay on the west face.' },
  { id: 'l1-mri', view: 'l1', name: 'Imaging corridor, MRI end', at: [46.65, 0, 23.6], yaw: -90, text: 'The magnet arrives on 18 January 2027 through an opening left in the east wall. Shield, chilled water and floor have to be ready first.' },
  // L2
  { id: 'l2-or', view: 'l2', name: 'Operating room corridor', at: [12.5, Y('l2'), 11.55], yaw: -90, text: 'Look at the wall beside each operating room door: that is where the gas shut-off for the room goes.' },
  { id: 'l2-bridge', view: 'l2', name: 'Link bridge end', at: [27, Y('l2'), 9.4], yaw: 0, text: 'Patients are on the other side of this barrier. Dust, noise and air pressure are controlled here, all day.' },
  { id: 'bridge', view: 'l2', name: 'Link bridge', at: [26.8, Y('l2'), -14], yaw: 0, text: 'Our end of the way into the hospital. Everything that crosses is vacuumed, covered and wiped down before the plastic wall.' },
  { id: 'hospital', view: 'l2', name: 'Hospital corridor', at: [27.4, Y('l2'), -31.9], yaw: -90, text: 'A working ward. Patients, visitors and nurses use this corridor all day. Boots covered, voices down, no dust on the floor.' },
  { id: 'l2-south', view: 'l2', name: 'Recovery corridor', at: [40, Y('l2'), 24.45], yaw: 90, text: 'Ceilings are open. This is the last chance to check what is above them.' },
  // L3
  { id: 'l3-north', view: 'l3', name: 'Patient rooms, north', at: [20, Y('l3'), 11.55], yaw: -90, text: 'Framing, pipes, boxes, backing, inspection, then board. Every wall here is somewhere in that order.' },
  { id: 'l3-west', view: 'l3', name: 'Patient rooms, west', at: [7.35, Y('l3'), 22], yaw: 0, text: 'Check the wall before it closes: backing for grab bars and televisions, box heights, pipe supports.' },
  { id: 'l3-south', view: 'l3', name: 'Patient rooms, south', at: [36, Y('l3'), 24.45], yaw: 90, text: 'Board follows the glass. Where the south face is still open, nothing that rain can ruin goes in.' },
  // L4
  { id: 'l4-corridor', view: 'l4', name: 'Overhead rough-in', at: [14, Y('l4'), 11.55], yaw: -90, text: 'Look up: hangers, duct, pipe and tray share 1.45 m between ceiling and slab.' },
  { id: 'l4-clash', view: 'l4', name: 'Clash at grids 4 to 5', at: [30, Y('l4'), 11.55], yaw: -90, text: 'Duct, 200 sanitary and cable tray want the same space. RFI-0412 is open and the hangers here are on hold.' },
  { id: 'l4-landing', view: 'l4', name: 'Hoist landing', at: [17, Y('l4'), 32.6], yaw: 180, text: 'The gate stays shut unless the car is level with the floor. Behind it is a 13 m drop.' },
  // L5
  { id: 'l5', view: 'l5', name: 'Reshores, north', at: [20, Y('l5'), 11.55], yaw: -90, text: 'These posts carry the fresh slab above down through the building. Nobody moves one without the engineer.' },
  { id: 'l5-south', view: 'l5', name: 'Reshores, south', at: [36, Y('l5'), 24.45], yaw: 90, text: 'Forms are stripped and stacked for the next floor. Look at the slab above for honeycombing and cracks.' },
  // L6
  { id: 'l6-deck', view: 'l6', name: 'Level 6 slab', at: [18, Y('l6'), 11.55], yaw: -90, text: 'Pours 12 and 13 are in. Columns for the next lift start here.' },
  { id: 'l6-pour', view: 'l6', name: 'Edge of pour 14', at: [31, Y('l6'), 28], yaw: -90, text: 'Forms and rebar for Thursday, 210 cubic metres. Rebar, sleeves and edge protection are signed off before the pump starts.' },
];
export const placeById = new Map(PLACES.map((p) => [p.id, p]));

const nearest = (arr, v) => arr.reduce((b, g, i) => (Math.abs(g - v) < Math.abs(arr[b] - v) ? i : b), 0);
export const gridName = (x, z) => `${GRID.zNames[nearest(GRID.z, z)]}-${GRID.xNames[nearest(GRID.x, x)]}`;
