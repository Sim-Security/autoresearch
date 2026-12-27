// The people crew.js moves around the site, and what they talk about. All of them are outside the crews that the floors and machines bring along.
const say = (first, list) => ({ start: 'a', nodes: Object.fromEntries([['a', { say: first, options: [...list.map(([q], i) => ({ t: q, to: 'q' + i })), { t: 'Carry on, thanks.', to: 'end' }] }], ...list.map(([, a, learn, fx], i) => ['q' + i, { say: a, ...(learn ? { learn } : {}), ...(fx ? { fx } : {}), options: [...list.map(([q], j) => (j === i ? null : { t: q, to: 'q' + j })).filter(Boolean), { t: 'Thanks. Back to it.', to: 'end' }] }])]) });
export const TALK = {
  'crew-sweep': say('Every morning I sweep it, every evening it looks like nobody has ever swept. It keeps me young.', [
    ['Why sweep a walkway outdoors?', 'Gravel on a hard surface rolls under a boot like marbles. Most people who get hurt on a site do not fall off anything. They slip and trip.', 'trade-labour'],
    ['Who should clean up after a trade?', 'The trade. Every day, before they go home. It is in their contract. I am for the public ways, not for the pizza boxes on level 4.', 'process-logistics'],
    ['Dust in there with a dry broom?', 'Outside, a broom is fine. Inside, on concrete dust, never. Vacuum with a HEPA filter, or wet it first. That dust has silica in it and it stays in your lungs.', 'safety-ppe']]),
  'crew-litter': say('Foam cups, tie wire, one glove. Always one glove, always the left one.', [
    ['Why does litter matter here?', 'There is a helipad next door. A piece of foil in a rotor is not litter any more. And everything light ends up on the hospital lawn.', 'process-logistics'],
    ['What goes in which bin?', 'Wood, metal, clean drywall, concrete, and the rest. If somebody throws lunch into the drywall bin, the whole bin becomes "the rest" and costs three times as much.', 'process-environmental']]),
  'crew-plank': say('Do not ask. Level 2 says it belongs to level 3. Level 3 says it belongs to level 2.', [
    ['How far have you carried it?', 'Since seven. I would say it has seen more of this building than the architect.', 'process-logistics'],
    ['Any rules for two people and a long board?', 'Same shoulder, same side, and one of us talks. The one behind cannot see the ground, so the one in front calls every step, door and puddle.', 'process-material-handling'],
    ['What should have happened?', 'A tag with a floor and a zone on it. Ten seconds of marker saves two people a morning.', 'process-material-handling', { team: 1 }]]),
  'crew-plank-b': say('I have the heavy end. He says there is no heavy end. That is how you know he has the light one.', [
    ['Is it too heavy?', 'No. But you can say no to a lift, and you should. More people, or a cart, or cut it shorter. A back is not a tool you can sign out again.', 'safety-ppe'],
    ['Where is it going?', 'That is a very good question, and I would like you to ask it on level 2. And on level 3.', 'process-logistics']]),
  'crew-hse': say('Weekly walk, one hour, no phones. We look for what is good as well. People stop listening if you only come with bad news.', [
    ['What do you look for first?', 'Where people walk and what is above them. Then edges and openings, then power, then the housekeeping. The paperwork I can read when it rains.', 'safety-programme'],
    ['What do you do with a finding?', 'Fix it now if it can hurt somebody now. Otherwise it gets a name and a date, and I look again on that date. A list without names is a poem.', 'safety-incident-reporting', { safety: 1 }],
    ['What have you seen so far?', 'Good barriers along the road. One of them is out of line near the landing zone, and I would like to know who needed the short cut, because he had a reason.', 'safety-hierarchy']]),
  'crew-guide': say('Welcome! Black hats stay with me, please. If you lose me, you stop, and I will come and find you. You never find me.', [
    ['Why do visitors wear black hats?', 'So that everybody can see from far away who does not know the site. If you see a black hat alone, you walk over and ask if you can help. Colours differ from site to site, so read the sign at the gate.', 'safety-orientation'],
    ['What did they need before they came in?', 'Sign in, a short orientation, boots, vest, hat, glasses, and me. Same for the mayor.', 'safety-orientation']]),
  'crew-visitor': say('This is very exciting. Which part is going to be the cafeteria?', [
    ['The cafeteria is on level 1, by the glass.', 'Wonderful. And they are leaving the pipes showing? No? Pity.', null, { team: 1 }],
    ['Please stay with your guide.', 'Of course. He told us about the hole. He tells everybody about the hole.', 'safety-orientation']]),
  'crew-runner': say('Three sets of drawings, two of them wrong, and I am the only one who has read the date.', [
    ['How do you know which one is right?', 'The revision and the date in the title block, checked against the log in the office. Not the one with the most coffee on it, although it is often that one.', 'process-document-control'],
    ['Why not send it to a tablet?', 'We do. Then somebody prints it, folds it, and builds from it for a month. So I collect old paper. It is like being a dog catcher.', 'process-document-control']]),
};
const L = (gender, vest = 'lime', o = {}) => ({ gender, vest, ...o });
export const PEOPLE = [
  // come in through the gate at seven, go up, come down for coffee and lunch, go home at half past five
  ['crew-in-1', 'Marisol Salcedo', 'electrical', 'Electrician', 'in', L('f'), 'cooler', 'First hoist or no hoist.'], ['crew-in-2', 'Anders Tveit', 'hvac', 'Sheet metal worker', 'in', L('m', 'orange'), 'cup', 'Is that my truck in the bay? It is my truck in the bay.'], ['crew-in-3', 'Thabo Nkosi', 'plumbing', 'Pipefitter', 'in', L('m'), null, 'Four floors up and the threader is on five.'],
  ['crew-in-4', 'Mei-Lin Chau', 'drywall', 'Taper', 'in', L('f', 'orange'), 'cup', 'I need dry board, dry air and no visitors.'], ['crew-in-5', 'Gordie Flett', 'formwork', 'Carpenter', 'in', L('m', 'lime', { beard: 1, age: 58 }), 'hammer', 'Thirty-one years. Never once was it seven o\'clock when they said seven.'], ['crew-in-6', 'Pilar Echeverria', 'rebar', 'Rodbuster', 'in', L('f'), null, 'Hands off my gloves. They are finally soft.'],
  ['crew-in-7', 'Sunil Rao', 'low-voltage', 'Cable technician', 'in', L('m', 'orange'), 'phone', 'I left my badge upstairs. The door upstairs needs the badge.'], ['crew-in-8', 'Bronagh Keane', 'painting', 'Painter', 'in', L('f', 'lime'), 'cup', 'If it is still wet, it is because you touched it.'], ['crew-in-9', 'Yusuf Demir', 'masonry', 'Bricklayer', 'in', L('m', 'lime', { beard: 1 }), null, 'Good morning! It is going to rain on my mortar.'], ['crew-in-10', 'Tomasz Zielony', 'ceilings', 'Ceiling installer', 'in', L('m', 'orange'), 'box', 'Ask me when I can start. Everybody does. Nobody waits for the answer.'],
  // between the trailers and the building all day
  ['crew-run-1', 'Lakshmi Pillai', 'gc', 'Document control', 'run', L('f', 'lime', { hat: '#ffffff' }), 'drawing', 'If it has no date on it, it is wallpaper.', 'crew-runner'], ['crew-run-2', 'Jean-Guy Thibault', 'gc', 'Assistant superintendent', 'run', L('m', 'orange', { hat: '#ffffff', radio: true }), 'clipboard', 'Walk with me, I have four minutes.'], ['crew-run-3', 'Olena Koval', 'consultant', 'Site architect', 'run', L('f', 'lime', { hat: '#ffffff' }), 'tablet', 'That is not where I drew it. It is better.'],
  // site labour
  ['crew-sweep-1', 'Winston Prescott', 'labour', 'Labourer', 'sweep', L('m', 'orange', { age: 61 }), 'broom', 'Lift your feet, please. Thank you. Other one.', 'crew-sweep'], ['crew-sweep-2', 'Esperanza Molina', 'labour', 'Labourer', 'sweep', L('f', 'orange'), 'broom', 'I just did that bit.', 'crew-sweep'], ['crew-litter', 'Rafe Dunmore', 'labour', 'Labourer', 'litter', L('m', 'orange'), 'bucket', 'One glove. Always the left.', 'crew-litter'],
  ['crew-plank-1', 'Ollie Feldman', 'formwork', 'Carpenter', 'plank', L('m', 'lime'), null, 'Coming through! Long one!', 'crew-plank'], ['crew-plank-2', 'Hamza Sheikh', 'formwork', 'Carpenter', 'plank', L('m', 'orange', { beard: 1 }), null, 'He says left. He means my left.', 'crew-plank-b'],
  // weekly safety walk
  ['crew-hse-1', 'Ingrid Solheim', 'gc', 'Safety coordinator', 'walk', L('f', 'lime', { hat: '#1e8f4e', radio: true }), null, 'Nobody is in trouble. Yet.', 'crew-hse'], ['crew-hse-2', 'Dele Akande', 'labour', 'Worker representative', 'walk', L('m', 'orange', { hat: '#1e8f4e' }), 'clipboard', 'I write, she points.'], ['crew-hse-3', 'Kurt Lindqvist', 'sprinkler', 'Foreman', 'walk', L('m', 'lime'), 'tablet', 'I was told there would be coffee.'],
  // visitors and their guide
  ['crew-guide', 'Beatriz Amaral', 'gc', 'Visitor guide', 'visit', L('f', 'orange', { hat: '#ffffff', radio: true }), null, 'Black hats, this way. Eyes up, phones away.', 'crew-guide'], ['crew-visit-1', 'Mrs. Pemberton', 'owner', 'Hospital foundation', 'visit', L('f', 'lime', { hat: '#17181a', age: 66 }), null, 'Is it supposed to look like that?', 'crew-visitor'], ['crew-visit-2', 'Dr. Okonjo', 'owner', 'Head of surgery', 'visit', L('m', 'lime', { hat: '#17181a' }), null, 'Which way will the doors swing?', 'crew-visitor'], ['crew-visit-3', 'Felix Baum', 'owner', 'City council', 'visit', L('m', 'lime', { hat: '#17181a' }), 'phone', 'I will just take one more picture.', 'crew-visitor'],
];
export const TALKBACK = {
  guide: ['Down there you see where the trucks come in. One way, right turns only.', 'Above you is the hoist. People and material, never together.', 'The painted box is where the crane lands things. We admire it from here.', 'In the grey trailers they argue about drawings. Please do not feed them.'],
  hse: ['That one is good. Write it down as good.', 'Who opened that barrier?', 'If you have to explain the sign, it is the wrong sign.', 'Gloves off, phone out. Two things at once is one too many.'],
  plank: ['Step down! Now up!', 'Left. Your left. The other left.', 'Mind the door. Mind the man. Mind the door.'],
};
