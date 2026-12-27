// The bible's cast as flat ink-and-fill portraits. Pure string SVG, no DOM, so tests can import it.
//   portrait(id, { mood: -2..2, hat }) -> <svg> bust, 120 x 132 units      face(id, ...) -> the same drawing cropped to the head for lists
const SK = { a: ['#f6d3b8', '#e3b494'], b: ['#eec09c', '#d49f78'], c: ['#dba47c', '#bd8259'], d: ['#c08455', '#9d6539'], e: ['#96603a', '#754626'], f: ['#6f4429', '#53301b'] };
const INK = '#15181a', LIME = '#c9ee1e', ORANGE = '#ff6a1f';
export const HATS = { white: '#ffffff', green: '#2f9e57', blue: '#2f6fe0', yellow: '#ffd21f', orange: '#ff7a1a', brown: '#7a4b26', red: '#d92b1c', grey: '#9aa1a6', black: '#2b2f33' };
// [name, job, company, hat, look]. Look: s skin, h hair colour, st hair style, w half width of the face, jw jaw 0..1, ch chin half width, br brow weight, age 0..2, be beard, gl glasses, top clothes, tc colour, ear earring
const P = (name, job, co, hat, look) => ({ name, first: name.split(' ')[0], job, co, hat, ...look });
export const CAST = {
  'pm-dana': P('Dana Whitlock', 'Project manager', 'Kestrel Vale', 'white', { s: 'b', h: '#5a3a22', st: 'bob', w: 21, jw: .5, ch: 8, br: 1.8, age: 1, top: 'blazer', tc: '#33424d', ear: 1 }),
  'super-ray': P('Ray Delacroix', 'General superintendent', 'Kestrel Vale', 'white', { s: 'b', h: '#c9cccd', st: 'recede', w: 24.5, jw: 1, ch: 13, br: 3, age: 2, be: 'tache', top: 'flannel', tc: '#a33327' }),
  'asuper-noor': P('Noor Haddad', 'Assistant superintendent, interiors', 'Kestrel Vale', 'white', { s: 'c', h: '#1f1714', st: 'bun', w: 20.5, jw: .4, ch: 7.5, br: 2.6, age: 0, top: 'hivis', tc: '#2f3b44', ear: 1 }),
  'fc-mateo': P('Mateo Silva', 'Field coordinator', 'Kestrel Vale', 'white', { s: 'd', h: '#201612', st: 'quiff', w: 21, jw: .7, ch: 9, br: 2.6, age: 0, be: 'stubble', top: 'hivis', tc: '#3d566b' }),
  'pc-jun': P('Jun Park', 'Project coordinator', 'Kestrel Vale', 'white', { s: 'a', h: '#17171a', st: 'fringe', w: 21.5, jw: .55, ch: 8.5, br: 2, age: 0, gl: 'round', top: 'collar', tc: '#dfe7ec' }),
  'hse-ife': P('Ife Adeyemi', 'HSE coordinator', 'Kestrel Vale', 'green', { s: 'f', h: '#17110e', st: 'braids', w: 21.5, jw: .45, ch: 8.5, br: 2.3, age: 1, top: 'hivis', tc: '#1f6b43', ear: 1 }),
  'qc-lena': P('Lena Kowalski', 'Quality coordinator', 'Kestrel Vale', 'white', { s: 'a', h: '#d8b56a', st: 'pony', w: 20.5, jw: .5, ch: 8, br: 1.5, age: 0, gl: 'square', top: 'hivis', tc: '#5d6a72' }),
  'vdc-sam': P('Sam Tran', 'VDC coordinator', 'Kestrel Vale', 'white', { s: 'b', h: '#1b1b1f', st: 'mop', w: 21, jw: .4, ch: 8, br: 1.8, age: 0, top: 'hoodie', tc: '#4b5b8c' }),
  'sched-grace': P('Grace Mbeki', 'Project scheduler', 'Kestrel Vale', 'white', { s: 'e', h: '#1a1310', st: 'crop', w: 21, jw: .5, ch: 8.5, br: 2.2, age: 1, gl: 'cat', top: 'knit', tc: '#c98b12', ear: 2 }),
  'me-coord-viktor': P('Viktor Hale', 'MEP coordinator', 'Kestrel Vale', 'white', { s: 'a', h: '#77716b', st: 'thin', w: 21, jw: .75, ch: 9, br: 2.4, age: 2, be: 'short', gl: 'half', top: 'collar', tc: '#8c9ba5' }),
  'layout-bea': P('Bea Lindqvist', 'Field engineer', 'Kestrel Vale', 'white', { s: 'a', h: '#c9622d', st: 'plait', w: 20, jw: .45, ch: 7.5, br: 1.5, age: 0, top: 'hivis', tc: '#2c5a52' }),
  'firstaid-omar': P('Omar Reyes', 'First aid and gate', 'Kestrel Vale', 'green', { s: 'd', h: '#241a15', st: 'crew', w: 25, jw: .7, ch: 12, br: 3, age: 1, be: 'goatee', top: 'hivis', tc: '#ffffff' }),
  'lab-queenie': P('Queenie Doyle', 'Labour foreperson', 'Kestrel Vale', 'yellow', { s: 'a', h: '#b8452a', st: 'curly', w: 22.5, jw: .7, ch: 10, br: 1.8, age: 1, top: 'hivis', tc: '#46525a' }),
  'owner-ruth': P('Ruth Calloway', 'Project director', 'Riverbend Health Authority', 'black', { s: 'a', h: '#e4e4e0', st: 'silverbob', w: 20.5, jw: .5, ch: 8, br: 1.8, age: 2, top: 'blazer', tc: '#5b2437', ear: 2 }),
  'icp-helen': P('Helen Marsh', 'Infection prevention', 'Riverbend General Hospital', 'black', { s: 'b', h: '#3a2a20', st: 'bunhigh', w: 20.5, jw: .4, ch: 7.5, br: 1.7, age: 1, gl: 'round', top: 'coat', tc: '#ffffff' }),
  'ops-nadine': P('Nadine Brandt', 'Facilities operations manager', 'Riverbend General Hospital', 'black', { s: 'c', h: '#2c211b', st: 'undercut', w: 22.5, jw: .85, ch: 11, br: 2.6, age: 1, top: 'work', tc: '#3a5068', ear: 1 }),
  'arch-tomas': P('Tomas Halden', 'Architect', 'Halden + Osei', 'black', { s: 'a', h: '#8d8a86', st: 'swept', w: 20, jw: .5, ch: 8, br: 2, age: 1, gl: 'bold', be: 'stubble', top: 'turtle', tc: '#22272b' }),
  'eng-priya': P('Priya Roy', 'Mechanical engineer', 'Tamsin Roy Engineering', 'black', { s: 'd', h: '#15110f', st: 'long', w: 20, jw: .35, ch: 7, br: 2.3, age: 0, top: 'collar', tc: '#1f7a74', ear: 2 }),
  'struct-wes': P('Wes Bright', 'Structural engineer', 'Brightwater Structural', 'black', { s: 'f', h: '#1a1512', st: 'crew', w: 23, jw: .8, ch: 11, br: 2.8, age: 1, be: 'short', gl: 'square', top: 'collar', tc: '#e9ded0' }),
  'insp-carl': P('Carl Nyberg', 'Building inspector', 'City of Riverbend', 'black', { s: 'a', h: '#c8b28a', st: 'side', w: 24, jw: .8, ch: 12, br: 2.6, age: 2, be: 'tache', top: 'work', tc: '#6c7355' }),
  'cx-anya': P('Anya Petrov', 'Commissioning agent', 'Clearpath Commissioning', 'black', { s: 'a', h: '#3b2320', st: 'bangs', w: 20.5, jw: .5, ch: 8, br: 2.1, age: 1, top: 'knit', tc: '#364a7a' }),
  'form-luis': P('Luis Ortega', 'Formwork foreperson', 'Stonepath Concrete', 'yellow', { s: 'd', h: '#1f1714', st: 'crew', w: 24, jw: .85, ch: 12, br: 3.2, age: 1, be: 'tache', top: 'hivis', tc: '#5a4632' }),
  'rebar-kofi': P('Kofi Mensah', 'Rebar foreperson', 'Ironleaf Reinforcing', 'yellow', { s: 'f', h: '#15100d', st: 'crew', w: 23.5, jw: .85, ch: 11.5, br: 2.8, age: 0, be: 'goatee', top: 'hivis', tc: '#8a2d1f' }),
  'steel-jo': P('Jo Lafleur', 'Steel foreperson', 'Redhawk Steel Erectors', 'brown', { s: 'b', h: '#6b3f22', st: 'plait', w: 21.5, jw: .75, ch: 9.5, br: 2.2, age: 1, top: 'work', tc: '#7c6a4d' }),
  'glaze-ana': P('Ana Duarte', 'Glazing foreperson', 'Clearline Glazing', 'grey', { s: 'c', h: '#2b1a13', st: 'wavy', w: 20.5, jw: .45, ch: 8, br: 2.3, age: 1, top: 'hivis', tc: '#50616b', ear: 1 }),
  'civil-hank': P('Hank Moreau', 'Civil foreperson', 'Deepcut Civil', 'yellow', { s: 'b', h: '#a89a88', st: 'recede', w: 26, jw: .9, ch: 13.5, br: 3, age: 2, be: 'full', top: 'work', tc: '#5b5444' }),
  'dry-tasha': P('Tasha Greene', 'Drywall foreperson', 'Plumbline Interiors', 'grey', { s: 'e', h: '#17100d', st: 'afro', w: 21.5, jw: .6, ch: 9, br: 2.7, age: 0, top: 'hoodie', tc: '#e9e6df', ear: 2 }),
  'fire-ola': P('Ola Nilsen', 'Firestopping foreperson', 'Embergard', 'red', { s: 'a', h: '#e0c277', st: 'undercutm', w: 22.5, jw: .85, ch: 11, br: 2, age: 1, be: 'fullfair', top: 'work', tc: '#7d2a22' }),
  'hvac-ben': P('Ben Achterberg', 'Sheet metal foreperson', 'Northfork Mechanical', 'blue', { s: 'a', h: '#8b5a34', st: 'side', w: 25.5, jw: .95, ch: 13, br: 2.8, age: 1, be: 'short', top: 'hivis', tc: '#2b4c80' }),
  'plumb-rosa': P('Rosa Marin', 'Plumbing foreperson', 'Northfork Mechanical', 'blue', { s: 'c', h: '#251a16', st: 'streak', w: 21.5, jw: .65, ch: 9.5, br: 2.7, age: 2, top: 'hivis', tc: '#2b4c80', ear: 1 }),
  'medgas-eli': P('Eli Novak', 'Medical gas foreperson', 'Northfork Mechanical', 'blue', { s: 'a', h: '#4a3324', st: 'mop', w: 20, jw: .5, ch: 8, br: 2.2, age: 0, be: 'wisp', top: 'hoodie', tc: '#2b4c80' }),
  'elec-sunny': P('Sunny Gill', 'Electrical foreperson', 'Voltline Electric', 'blue', { s: 'd', h: '#16120f', st: 'crew', w: 22.5, jw: .7, ch: 10.5, br: 3, age: 1, be: 'full', top: 'hivis', tc: '#b06f12' }),
  'lv-kim': P('Kim Tan', 'Low voltage lead', 'Signalworks', 'blue', { s: 'b', h: '#18171b', st: 'bangs', w: 20.5, jw: .4, ch: 7.5, br: 1.8, age: 0, gl: 'round', top: 'collar', tc: '#6b4b8a' }),
  'bas-marc': P('Marc Dube', 'Controls lead', 'Setpoint Controls', 'blue', { s: 'a', h: '#51423a', st: 'thin', w: 22, jw: .5, ch: 9.5, br: 1.8, age: 1, gl: 'square', top: 'collar', tc: '#7aa3b8' }),
  'spr-pete': P('Pete Kowalchuk', 'Sprinkler foreperson', 'Rainguard Fire Protection', 'red', { s: 'b', h: '#9b9a98', st: 'crew', w: 25, jw: .9, ch: 12.5, br: 2.8, age: 2, be: 'stubble', top: 'hivis', tc: '#7d2a22' }),
  'elev-gail': P('Gail Stratton', 'Elevator lead', 'Summit Vertical', 'blue', { s: 'b', h: '#a78a63', st: 'side', w: 21, jw: .7, ch: 9, br: 1.8, age: 2, gl: 'half', top: 'work', tc: '#4b5b64' }),
  'paint-dee': P('Dee Francis', 'Painting foreperson', 'Fresh Coat', 'grey', { s: 'e', h: '#c25a86', st: 'crop', w: 21, jw: .5, ch: 8.5, br: 2, age: 0, top: 'hoodie', tc: '#f4f4f1', ear: 2 }),
  'floor-ivan': P('Ivan Petrescu', 'Flooring foreperson', 'Levelbest Floors', 'grey', { s: 'b', h: '#2d2521', st: 'bald', w: 23.5, jw: .8, ch: 11.5, br: 3, age: 2, be: 'full', top: 'work', tc: '#5b6a4c' }),
  'mill-saoirse': P('Saoirse Byrne', 'Millwork and ceilings', 'Trueline Finishes', 'grey', { s: 'a', h: '#a5421f', st: 'long', w: 20, jw: .4, ch: 7.5, br: 1.6, age: 0, top: 'work', tc: '#3f5a4b' }),
  'crane-walt': P('Walt Jennings', 'Tower crane operator', 'Highline Crane', 'orange', { s: 'b', h: '#d6d6d2', st: 'bald', w: 23.5, jw: .7, ch: 11.5, br: 2.8, age: 2, be: 'fullgrey', gl: 'half', top: 'flannel', tc: '#3f5f7a' }),
  'rig-tess': P('Tess Boudreau', 'Lead rigger', 'Highline Crane', 'orange', { s: 'b', h: '#3d2a1d', st: 'plait', w: 21.5, jw: .7, ch: 9.5, br: 2.4, age: 0, top: 'hivis', tc: '#30363b' }),
  'scaf-manu': P('Manu Silva', 'Hoist and scaffold', 'Upright Access', 'orange', { s: 'd', h: '#1f1613', st: 'crew', w: 22.5, jw: .8, ch: 10.5, br: 2.9, age: 0, be: 'short', top: 'hivis', tc: '#3a3f44' }),
  'roof-abe': P('Abe Fontaine', 'Roofing foreperson', 'Drystone Envelope', 'grey', { s: 'c', h: '#8f8478', st: 'recede', w: 24, jw: .85, ch: 12, br: 3, age: 2, be: 'shortgrey', top: 'work', tc: '#33383c' }),
  'med-yuki': P('Yuki Mori', 'Equipment install lead', 'Meridian Imaging Install', 'blue', { s: 'a', h: '#1a191c', st: 'bob', w: 20.5, jw: .35, ch: 7.5, br: 1.7, age: 0, top: 'work', tc: '#2f6672' }),
};
export const MOODS = { '-2': 'Angry', '-1': 'Uneasy', 0: 'Neutral', 1: 'On side', 2: 'Pleased' };

const f = (n) => +n.toFixed(1);
let uid = 0;
function facePath(p) {
  const w = p.w, x0 = 60 - w, x1 = 60 + w, j = w * (.74 + .24 * p.jw), c = p.ch, y = 88 + (p.jw > .8 ? 1 : 0);
  return `M${f(x0)} 55C${f(x0)} 24 ${f(x1)} 24 ${f(x1)} 55C${f(x1)} ${f(66)} ${f(60 + j)} 79 ${f(60 + c)} ${y - 2}Q60 ${y + 2.5} ${f(60 - c)} ${y - 2}C${f(60 - j)} 79 ${f(x0)} 66 ${f(x0)} 55Z`;
}
// hair: returns [behind the head, in front]
function hairOf(p, hat) {
  const w = p.w, c = p.h, l = 60 - w, r = 60 + w, st = p.st, F = (d, extra = '') => `<path d="${d}" fill="${c}" ${extra}/>`, S = `stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"`;
  const side = (y) => F(`M${l - 1.5} 46h5.500l-1 ${y - 46}h-4zM${r + 1.500} 46h-5.500l1 ${y - 46}h4z`), cap = (line) => F(`M${l - 2} 58C${l - 5} 14 ${r + 5} 14 ${r + 2} 58L${r - 2} 50${line}L${l + 2} 50Z`, S);
  let back = '', front = '';
  switch (st) {
    case 'crew': front = cap(`C${r - 3} 38 ${r - 6} 36 60 36.500C${l + 6} 36 ${l + 3} 38 ${l + 2} 48`); break;
    case 'side': front = F(`M${l - 2} 57C${l - 6} 10 ${r + 7} 12 ${r + 2} 57L${r - 2} 49C${r - 3} 42 ${r - 7} 39 ${r - 12} 38C60 41 ${l + 12} 40 ${l + 8} 34C${l + 6} 42 ${l + 3} 44 ${l + 2} 50Z`, S); break;
    case 'quiff': front = F(`M${l - 2} 57C${l - 4} 30 ${l + 2} 20 ${l + 12} 16C60 6 ${r} 10 ${r + 3} 24C${r + 4} 36 ${r + 3} 46 ${r + 2} 57L${r - 2} 47C${r - 6} 36 ${l + 22} 38 ${l + 10} 33C${l + 5} 38 ${l + 3} 44 ${l + 2} 50Z`, S); break;
    case 'fringe': front = F(`M${l - 3} 60C${l - 8} 12 ${r + 8} 12 ${r + 3} 60L${r - 1} 50L${r - 3} 44L${r - 9} 46L60 42L${l + 14} 47L${l + 7} 43L${l + 2} 52Z`, S); break;
    case 'mop': front = F(`M${l - 3} 58C${l - 12} 44 ${l - 6} 26 ${l + 4} 20C${l + 12} 8 ${r - 8} 6 ${r - 2} 18C${r + 9} 24 ${r + 9} 44 ${r + 3} 58L${r - 1} 48C${r - 6} 47 ${r - 9} 42 ${r - 11} 39C${r - 16} 46 ${l + 18} 45 ${l + 14} 39C${l + 10} 45 ${l + 6} 46 ${l + 1} 50Z`, S); break;
    case 'thin': front = F(`M${l - 2} 58C${l - 5} 42 ${l - 2} 35 ${l + 5} 32L${l + 5} 42L${l + 2} 51ZM${r + 2} 58C${r + 5} 42 ${r + 2} 35 ${r - 5} 32L${r - 5} 42L${r - 2} 51Z`, S) + `<path d="M${l + 6} 35C52 28 66 28 ${r - 6} 35" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`; break;
    case 'recede': front = F(`M${l - 2} 59C${l - 5} 40 ${l - 2} 26 ${l + 8} 20C52 15 68 15 ${r - 8} 20C${r + 2} 26 ${r + 5} 40 ${r + 2} 59L${r - 2} 50C${r - 1} 42 ${r - 5} 39 ${r - 8} 34C68 33 52 33 ${l + 8} 34C${l + 5} 39 ${l + 1} 42 ${l + 2} 50Z`, S); break;
    case 'swept': front = F(`M${l - 2} 58C${l - 5} 32 ${l + 2} 18 ${l + 14} 15C64 9 ${r + 4} 16 ${r + 4} 36L${r + 2} 58L${r - 2} 48C${r - 2} 38 ${r - 10} 32 ${l + 16} 31C${l + 8} 33 ${l + 3} 42 ${l + 2} 50Z`, S) + `<path d="M${l + 9} 25C60 19 ${r - 6} 22 ${r} 34" fill="none" stroke="${INK}" stroke-width="1" opacity=".5"/>`; break;
    case 'bald': front = F(`M${l - 1.500} 62C${l - 4} 52 ${l - 3} 46 ${l + 1} 42L${l + 2} 54ZM${r + 1.500} 62C${r + 4} 52 ${r + 3} 46 ${r - 1} 42L${r - 2} 54Z`); break;
    case 'undercutm': front = side(60) + F(`M${l + .5} 46C${l - 4} 24 50 15 64 15C${r + 3} 16 ${r + 4} 32 ${r - .5} 46C${r - 6} 38 56 36 ${l + .5} 46Z`, S); break;
    case 'crop': front = cap(`C${r - 4} 40 ${r - 8} 37 60 37C${l + 8} 37 ${l + 4} 40 ${l + 2} 48`) + `<path d="M${l + 4} 32q3-6 8-8M${l + 15} 24q5-3 9-3M${r - 14} 24q6 2 9 7" fill="none" stroke="#fff" stroke-width="1" opacity=".25"/>`; break;
    case 'bob': back = F(`M${l - 6} 50C${l - 12} 8 ${r + 12} 8 ${r + 6} 50L${r + 7} 84Q${r - 2} 92 ${r - 10} 88L${l + 10} 88Q${l + 2} 92 ${l - 7} 84Z`, S); front = F(`M${l - 1} 62C${l - 8} 14 ${r + 8} 14 ${r + 1} 62C${r - 2} 50 ${r - 6} 40 ${r - 13} 35C60 44 ${l + 8} 46 ${l + 3} 52Z`, S); break;
    case 'silverbob': back = F(`M${l - 5} 50C${l - 11} 10 ${r + 11} 10 ${r + 5} 50L${r + 5} 74Q${r} 80 ${r - 8} 78L${l + 8} 78Q${l} 80 ${l - 5} 74Z`, S); front = F(`M${l - 1} 60C${l - 9} 10 ${r + 9} 12 ${r + 1} 60C${r - 1} 46 ${r - 7} 38 ${l + 11} 32C${l + 7} 40 ${l + 3} 46 ${l + 2} 54Z`, S); break;
    case 'bangs': back = F(`M${l - 5} 50C${l - 12} 8 ${r + 12} 8 ${r + 5} 50L${r + 8} 98L${r - 6} 98L${l + 6} 98L${l - 8} 98Z`, S); front = F(`M${l - 1} 62C${l - 8} 12 ${r + 8} 12 ${r + 1} 62L${r - 2} 47Q60 43 ${l + 2} 47Z`, S); break;
    case 'long': back = F(`M${l - 4} 48C${l - 10} 6 ${r + 10} 6 ${r + 4} 48C${r + 10} 80 ${r + 6} 100 ${r + 12} 114L${l - 12} 114C${l - 6} 100 ${l - 10} 80 ${l - 4} 48Z`, S); front = F(`M${l - 1} 66C${l - 9} 12 ${r + 9} 12 ${r + 1} 66C${r - 1} 48 ${r - 9} 38 60 29C${l + 9} 38 ${l + 1} 48 ${l - 1} 66Z`, S); break;
    case 'wavy': back = F(`M${l - 4} 46C${l - 14} 8 ${r + 14} 8 ${r + 4} 46C${r + 14} 58 ${r + 4} 68 ${r + 12} 80C${r + 14} 92 ${r + 4} 98 ${r - 2} 96L${l + 2} 96C${l - 4} 98 ${l - 14} 92 ${l - 12} 80C${l - 4} 68 ${l - 14} 58 ${l - 4} 46Z`, S); front = F(`M${l - 1} 62C${l - 9} 12 ${r + 10} 10 ${r + 1} 62C${r} 48 ${r - 10} 42 ${l + 14} 31C${l + 9} 40 ${l + 2} 46 ${l + 1} 56Z`, S); break;
    case 'pony': back = F(`M${r - 6} 30C${r + 16} 26 ${r + 18} 56 ${r + 12} 86C${r + 8} 92 ${r + 4} 84 ${r + 4} 74C${r + 6} 60 ${r + 6} 46 ${r - 4} 40Z`, S); front = cap(`C${r - 4} 36 ${r - 10} 32 60 31C${l + 10} 32 ${l + 4} 36 ${l + 2} 48`); break;
    case 'plait': back = F(`M${l + 2} 66C${l - 10} 74 ${l - 6} 86 ${l - 6} 104L${l + 4} 104C${l + 6} 90 ${l + 8} 82 ${l + 8} 74Z`, S) + `<path d="M${l - 6} 84l9 5M${l - 6} 93l10 4" stroke="${INK}" stroke-width="1.300"/>`; front = cap(`C${r - 4} 37 ${r - 10} 34 62 31C${l + 12} 34 ${l + 4} 38 ${l + 2} 48`); break;
    case 'bun': back = `<circle cx="60" cy="16" r="11" fill="${c}" ${S}/>`; front = cap(`C${r - 4} 36 ${r - 10} 32 60 31C${l + 10} 32 ${l + 4} 36 ${l + 2} 48`); break;
    case 'bunhigh': back = `<circle cx="60" cy="15" r="9" fill="${c}" ${S}/>`; front = cap(`C${r - 3} 40 ${r - 8} 35 ${r - 15} 33C58 40 ${l + 6} 42 ${l + 2} 50`); break;
    case 'streak': back = `<circle cx="${r + 1}" cy="70" r="9" fill="${c}" ${S}/>`; front = cap(`C${r - 4} 38 ${r - 9} 34 56 32C${l + 10} 34 ${l + 4} 40 ${l + 2} 48`) + `<path d="M56 27C48 28 ${l + 7} 34 ${l + 3} 44" fill="none" stroke="#d9d6d0" stroke-width="3.500" stroke-linecap="round"/>`; break;
    case 'undercut': front = side(60) + F(`M${l} 46C${l - 6} 14 ${r + 2} 4 ${r + 6} 28C${r + 7} 38 ${r + 4} 44 ${r + 1} 50C${r - 2} 40 ${r - 10} 34 ${l + 14} 32C${l + 8} 36 ${l + 3} 42 ${l} 46Z`, S); break;
    case 'curly': case 'afro': { const R = st === 'afro' ? 9.5 : 7.5, n = st === 'afro' ? 9 : 11, rad = w + (st === 'afro' ? 7 : 3); const b = []; for (let i = 0; i <= n; i++) { const a = Math.PI * (1.12 - 1.24 * i / n) * -1; const x = 60 + Math.cos(a) * rad, y = 50 + Math.sin(a) * (rad + 5); b.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${R}" fill="${c}" ${S}/>`); } if (st === 'curly') for (const s of [-1, 1]) b.push(`<circle cx="${60 + s * (w + 4)}" cy="66" r="7" fill="${c}" ${S}/><circle cx="${60 + s * (w + 3)}" cy="77" r="6" fill="${c}" ${S}/>`); back = b.join(''); front = F(`M${l - 1} 54C${l - 6} 16 ${r + 6} 16 ${r + 1} 54C${r - 3} 40 ${r - 8} 36 60 36C${l + 8} 36 ${l + 3} 40 ${l - 1} 54Z`); break; }
    case 'braids': back = F(`M${l - 4} 50C${l - 10} 10 ${r + 10} 10 ${r + 4} 50L${r + 9} 96H${r - 4}L${l + 4} 96H${l - 9}Z`, S) + [0, 1, 2].map((i) => `<path d="M${l - 7 + i * 4} ${60}L${l - 7 + i * 4} 95M${r + 7 - i * 4} 60V95" stroke="#4b3a30" stroke-width="1"/>`).join(''); front = cap(`C${r - 4} 36 ${r - 9} 32 60 31C${l + 9} 32 ${l + 4} 36 ${l + 2} 48`) + `<path d="M60 20V31M52 21L51 32M68 21L69 32M44 25L43 36M76 25L77 36" stroke="#4b3a30" stroke-width="1.100"/>`; break;
  }
  if (hat) { if (/^(bun|bunhigh)$/.test(st)) back = ''; front = /^(bald|thin|recede)$/.test(st) ? side(60) : side(62); }
  return [back, front];
}
function beardOf(p) {
  const w = p.w, l = 60 - w, r = 60 + w, c = p.be?.endsWith('grey') ? '#cfcfca' : p.h, j = w * (.74 + .24 * p.jw), S = `stroke="${INK}" stroke-width="1.300" stroke-linejoin="round"`;
  switch (p.be) {
    case 'stubble': return `<path d="M${l + 1} 64C${l + 3} 74 ${60 - 12} 70 60 70.500C72 70 ${r - 3} 74 ${r - 1} 64C${r - 1} 74 ${f(60 + j - 1)} 80 ${60 + p.ch} 86Q60 90 ${60 - p.ch} 86C${f(60 - j + 1)} 80 ${l + 1} 74 ${l + 1} 64Z" fill="${INK}" opacity=".150"/>`;
    case 'wisp': return `<path d="M52 73.500Q60 71.500 68 73.500M57 84.500h6" stroke="${c}" stroke-width="1.200" fill="none" opacity=".6"/>`;
    case 'tache': return `<path d="M48.500 76C50 70 57 69.500 60 71.500C63 69.500 70 70 71.500 76C67 74.500 63 75 60 75C57 75 53 74.500 48.500 76Z" fill="${c}" ${S}/>`;
    case 'goatee': return `<path d="M50 76C51 70 57 70 60 71.500C63 70 69 70 70 76L69 84Q60 95 51 84Z" fill="${c}" ${S}/><path d="M52.500 75.500h15v6h-15z" fill="${SK[p.s][0]}" stroke="none"/>`;
    case 'short': case 'shortgrey': return `<path d="M${l - .5} 58L${l + 3} 66C${l + 7} 72 53 69 60 71C67 69 ${r - 7} 72 ${r - 3} 66L${r + .5} 58C${r + 1} 72 ${f(60 + j)} 82 ${60 + p.ch} 88Q60 93 ${60 - p.ch} 88C${f(60 - j)} 82 ${l - 1} 72 ${l - .5} 58Z" fill="${c}" ${S}/><path d="M51.500 74.500Q60 73 68.500 74.500Q68 81.500 60 82Q52 81.500 51.500 74.500Z" fill="${SK[p.s][1]}"/>`;
    case 'full': case 'fullfair': case 'fullgrey': return `<path d="M${l - 1} 56L${l + 3} 65C${l + 7} 71 52 68 60 70C68 68 ${r - 7} 71 ${r - 3} 65L${r + 1} 56C${r + 4} 76 ${r - 2} 92 ${60 + p.ch + 1} 97Q60 103 ${60 - p.ch - 1} 97C${l + 2} 92 ${l - 4} 76 ${l - 1} 56Z" fill="${c}" ${S}/><path d="M52.500 74.500Q60 73 67.500 74.500Q67 81 60 81.500Q53 81 52.500 74.500Z" fill="${SK[p.s][1]}"/>`;
  } return '';
}
function clothes(p) {
  const c = p.tc, L = `stroke="${INK}" stroke-width="1.900" stroke-linejoin="round" stroke-linecap="round"`, b = p.w > 23.5 ? 5 : p.w < 20.6 ? -3 : 0;
  const body = (fill) => `<path d="M${7 - b} 134C${8 - b} 113 ${24 - b} 107 47 101.500Q60 108 73 101.500C${96 + b} 107 ${112 + b} 113 ${113 + b} 134Z" fill="${fill}" ${L}/>`;
  const v = (fill, d = 116) => `<path d="M49 101L60 ${d}L71 101Q60 107 49 101Z" fill="${fill}" ${L}/>`, collar = (fill) => `<path d="M49.500 98L44.500 104L55 114L60 107L65 114L75.500 104L70.500 98L60 107Z" fill="${fill}" ${L}/>`;
  const plaid = `<g stroke="${INK}" stroke-width="1" opacity=".350"><path d="M18 111V134M30 107V134M42 104V134M78 104V134M90 107V134M102 111V134M8 122H112M12 130H110"/></g>`;
  switch (p.top) {
    case 'blazer': return body(c) + `<path d="M48 101L60 128L72 101Q60 108 48 101Z" fill="#fff" ${L}/><path d="M47 101L38 110L46 114L43 119L59 134M73 101L82 110L74 114L77 119L61 134" fill="none" ${L}/>`;
    case 'coat': return body('#7fa7ad') + `<path d="M${7 - b} 134C${8 - b} 113 ${24 - b} 107 45 102L55 134ZM${113 + b} 134C${112 + b} 113 ${96 + b} 107 75 102L65 134Z" fill="#fff" ${L}/><path d="M50 104C52 116 56 124 60 126C64 124 68 116 70 104" fill="none" stroke="#1d57cf" stroke-width="2.400"/><rect x="54.500" y="125" width="11" height="8" fill="#fff" ${L}/>`;
    case 'collar': return body(c) + `<path d="M60 108V134" ${L}/>` + collar(c);
    case 'flannel': return body(c) + plaid + v('#e9e9e4', 112) + collar(c);
    case 'work': return body(c) + v('#d9dbd9', 111) + collar(c) + `<path d="M26 122h16v12M78 122h16" fill="none" ${L}/>`;
    case 'turtle': return body(c) + `<path d="M48 92Q60 97 72 92L73.500 105Q60 111 46.500 105Z" fill="${c}" ${L}/><path d="M48.500 98Q60 103 71.500 98" stroke="#fff" stroke-width=".9" opacity=".4" fill="none"/>`;
    case 'knit': return body(c) + `<path d="M46 101.500Q60 115 74 101.500" fill="none" ${L}/><path d="M43.500 103Q60 120 76.500 103" fill="none" ${L}/>`;
    case 'hoodie': return body(c) + `<path d="M46 99C38 102 36 108 40 112C48 118 56 118 60 114C64 118 72 118 80 112C84 108 82 102 74 99Q60 110 46 99Z" fill="${c}" ${L}/><path d="M53 116V127M67 116V126" ${L}/>`;
    case 'hivis': { const hv = /mep|blue/.test('') ? LIME : p.hat === 'orange' || p.hat === 'yellow' || p.hat === 'red' ? ORANGE : LIME; return body(c) + `<path d="M${22 - b} 134C${22 - b} 118 30 110 43 103.500L57 134ZM${98 + b} 134C${98 + b} 118 90 110 77 103.500L63 134Z" fill="${hv}" ${L}/><path d="M32 109.500L41 134M88 109.500L79 134" stroke="#e8ebec" stroke-width="5.500"/><path d="M29.400 110.400L38 134M34.700 108.500L44 134M90.600 110.400L82 134M85.300 108.500L76 134" stroke="${INK}" stroke-width=".8"/>` + collar(c); }
  } return body(c);
}
const eyeSets = {
  // brow [outer dy, inner dy], lid cut, mouth
  '-2': { bo: -1.5, bi: 4.5, lid: 2.4 }, '-1': { bo: 1.5, bi: -2, lid: .8 }, 0: { bo: 0, bi: 0, lid: .9 }, 1: { bo: -1, bi: -1, lid: .3 }, 2: { bo: -2.2, bi: -2.6, lid: 0 },
};
function features(p, mood) {
  const e = eyeSets[mood], dx = p.w * .455, y = 59, sk = SK[p.s], o = [], brow = p.h === '#ffffff' ? '#aaa' : p.st === 'silverbob' ? '#a5a39d' : p.h;
  for (const s of [-1, 1]) {
    const x = 60 + s * dx;
    if (mood === 2) o.push(`<path d="M${f(x - 4.4)} ${y + 1}Q${f(x)} ${y - 4.6} ${f(x + 4.4)} ${y + 1}" fill="none" stroke="${INK}" stroke-width="2.300" stroke-linecap="round"/>`);
    else {
      const top = y - 3.4 + e.lid; o.push(`<g class="eye"><path d="M${f(x - 4.8)} ${y + .4}Q${f(x)} ${f(top - 1.6)} ${f(x + 4.8)} ${y + .4}Q${f(x)} ${y + 4.6} ${f(x - 4.8)} ${y + .4}Z" fill="#fff"/><circle cx="${f(x + (mood === -1 ? 1 : 0))}" cy="${y + .5}" r="2.500" fill="${INK}"/><path d="M${f(x - 5.2)} ${y + .5}Q${f(x)} ${f(top - 2)} ${f(x + 5.2)} ${y + .5}" fill="none" stroke="${INK}" stroke-width="1.900" stroke-linecap="round"/></g>`);
      if (p.ear || p.st === 'long') o.push(`<path d="M${f(x + s * 5)} ${y + .3}l${s * 2} -1.400" stroke="${INK}" stroke-width="1.500" stroke-linecap="round"/>`);
    }
    const xo = x + s * 5.8, xi = x - s * 4.6, by = 50.5; o.push(`<path d="M${f(xo)} ${f(by + e.bo + .8)}Q${f(x + s)} ${f(by - 2 + (e.bo + e.bi) / 2)} ${f(xi)} ${f(by + e.bi)}" fill="none" stroke="${brow}" stroke-width="${p.br + .5}" stroke-linecap="round"/>`);
    if (p.age > 0) o.push(`<path d="M${f(x - 3.500)} ${y + 6.4}q3.500 1.800 7 0" fill="none" stroke="${sk[1]}" stroke-width="1.200"/>`);
    if (p.age > 1) o.push(`<path d="M${f(60 + s * 9)} 69Q${f(60 + s * 12.5)} 73 ${f(60 + s * 12)} 78" fill="none" stroke="${sk[1]}" stroke-width="1.300"/><path d="M${f(x + s * 7.5)} ${y - 1}l${s * 2.500} -1.500M${f(x + s * 7.500)} ${y + 1.500}l${s * 2.500} .8" stroke="${sk[1]}" stroke-width="1"/>`);
  }
  if (mood === -2) o.push(`<path d="M58.300 50v3.500M61.700 50v3.500" stroke="${sk[1]}" stroke-width="1.300" stroke-linecap="round"/>`);
  if (p.age > 1 || mood === -1) o.push(`<path d="M52 43.500Q60 41.500 68 43.500" fill="none" stroke="${sk[1]}" stroke-width="1.100"/>`);
  o.push(`<path d="M60.500 57C59.500 63 57.500 66 57 68C57 70.500 61 71 63 69.500" fill="none" stroke="${INK}" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"/>`);
  const m = { '-2': `<path d="M52.500 80.500Q60 74 67.500 80.500" fill="none" stroke="${INK}" stroke-width="2.200" stroke-linecap="round"/>`, '-1': `<path d="M54 79.500Q59 76.500 66 78.500" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`, 0: `<path d="M53.500 78H66.500" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`, 1: `<path d="M52 76.500Q60 82 68 76.500" fill="none" stroke="${INK}" stroke-width="2.100" stroke-linecap="round"/>`, 2: `<path d="M51 75.500Q60 77.500 69 75.500Q67.500 84 60 84Q52.500 84 51 75.500Z" fill="#fff" stroke="${INK}" stroke-width="1.800" stroke-linejoin="round"/>` }[mood];
  o.push(`<g class="mth">${m}</g><g class="mto"><path d="M54.500 76.500Q60 75 65.500 76.500Q65 82.500 60 82.500Q55 82.500 54.500 76.500Z" fill="#4a1d1a" stroke="${INK}" stroke-width="1.500"/></g>`);
  return o.join('');
}
function glasses(p) {
  if (!p.gl) return ''; const dx = p.w * .455, L = 60 - dx, R = 60 + dx, a = `fill="#fff" fill-opacity=".080" stroke="${p.gl === 'cat' ? '#a3231a' : INK}" stroke-width="${p.gl === 'bold' ? 3 : 1.7}"`, y = 59.5, arm = `<path d="M${f(L - 7.500)} 57.500L${f(60 - p.w)} 56M${f(R + 7.500)} 57.500L${f(60 + p.w)} 56M${f(L + 7)} 58.500Q60 56 ${f(R - 7)} 58.500" fill="none" stroke="${p.gl === 'cat' ? '#a3231a' : INK}" stroke-width="${p.gl === 'bold' ? 2.4 : 1.6}"/>`;
  const lens = (x) => p.gl === 'round' || p.gl === 'bold' ? `<circle cx="${f(x)}" cy="${y}" r="7.600" ${a}/>` : p.gl === 'half' ? `<path d="M${f(x - 7)} 61H${f(x + 7)}Q${f(x + 6.500)} 67.500 ${f(x)} 67.500Q${f(x - 6.500)} 67.500 ${f(x - 7)} 61Z" ${a}/>` : p.gl === 'cat' ? `<path d="M${f(x - 7.500 * (x < 60 ? 1.25 : 1))} 54L${f(x + 7.500 * (x > 60 ? 1.25 : 1))} 54Q${f(x + 7)} 66.500 ${f(x)} 66.500Q${f(x - 7)} 66.500 ${f(x - 7.500 * (x < 60 ? 1.25 : 1))} 54Z" ${a}/>` : `<rect x="${f(x - 7.500)}" y="53" width="15" height="12.500" rx="2.500" ${a}/>`;
  return arm + lens(L) + lens(R);
}
function hatOf(p) {
  const w = p.w + 5, c = HATS[p.hat], l = 60 - w, r = 60 + w, S = `stroke="${INK}" stroke-width="1.900" stroke-linejoin="round"`, dark = p.hat === 'black' || p.hat === 'brown';
  return `<path d="M${l} 44C${l} 2 ${r} 2 ${r} 44Z" fill="${c}" ${S}/><path d="M${r - 9} 42C${r - 9} 26 ${r - 15} 16 ${r - 22} 13C${r - 4} 14 ${r} 30 ${r} 44Z" fill="${INK}" opacity=".120"/><path d="M53.500 13.500C52 22 52 32 52.500 41M66.500 13.500C68 22 68 32 67.500 41" fill="none" stroke="${dark ? '#fff' : INK}" stroke-width="1.300" opacity=".7"/><path d="M${l - 4} 45Q60 34 ${r + 4} 45Q${r + 5} 49 ${r + 1} 49Q60 41 ${l - 1} 49Q${l - 5} 49 ${l - 4} 45Z" fill="${c}" ${S}/>${p.co === 'Kestrel Vale' ? `<path d="M55 30l5-7 5 7-5-2.500z" fill="${INK}"/>` : `<rect x="55" y="23" width="10" height="7" rx="1" fill="${dark ? '#e8e8e4' : '#fff'}" stroke="${INK}" stroke-width="1"/>`}`;
}
function draw(id, mood, hat) {
  const p = CAST[id], sk = SK[p.s], u = 'pf' + (++uid), face = facePath(p), [back, front] = hairOf(p, hat), L = `stroke="${INK}" stroke-width="1.900" stroke-linejoin="round"`;
  return `<defs><clipPath id="${u}"><path d="${face}"/></clipPath></defs>${back}<path d="M50.500 78V103Q60 111 69.500 103V78Z" fill="${sk[1]}" ${L}/>${clothes(p)}<g class="hd"><path d="M${f(60 - p.w + .5)} 55c-7-3.500-7.500 11 .8 12.500zM${f(60 + p.w - .5)} 55c7-3.500 7.500 11-.8 12.500z" fill="${sk[0]}" ${L}/><path d="${face}" fill="${sk[0]}"/><g clip-path="url(#${u})"><path d="M${f(60 + p.w * .5)} 20Q${f(60 + p.w * .92)} 62 ${f(60 + p.ch * .4)} 94H100V20Z" fill="${sk[1]}" opacity=".550"/>${hat ? '<path d="M30 40H90V51Q60 43 30 51Z" fill="#15181a" opacity=".160"/>' : ''}</g>${beardOf(p)}<path d="${face}" fill="none" ${L}/>${features(p, mood)}${glasses(p)}${front}${p.ear ? `<circle cx="${f(60 - p.w - 2)}" cy="69.500" r="${p.ear === 2 ? 2.300 : 1.500}" fill="#e3b11b" stroke="${INK}" stroke-width="1"/><circle cx="${f(60 + p.w + 2)}" cy="69.500" r="${p.ear === 2 ? 2.300 : 1.500}" fill="#e3b11b" stroke="${INK}" stroke-width="1"/>` : ''}${hat ? hatOf(p) : ''}</g>`;
}
const clampMood = (m) => Math.max(-2, Math.min(2, Math.round(m || 0)));
export const portrait = (id, { mood = 0, hat = false } = {}) => `<svg class="pt" viewBox="4 -2 112 134" role="img" aria-label="${CAST[id].name}, ${MOODS[clampMood(mood)].toLowerCase()}">${draw(id, clampMood(mood), hat)}</svg>`;
export const face = (id, { mood = 0, hat = false } = {}) => `<svg class="pf" viewBox="26 6 68 92" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${draw(id, clampMood(mood), hat)}</svg>`;
