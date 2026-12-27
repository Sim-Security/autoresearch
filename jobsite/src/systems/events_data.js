// Live site events, part one: weather, crane, concrete, deliveries, utilities and safety. Part two is events_data_b.js.
// { id, title, from: npc id | {name, job, hat}, via:'radio|phone|text|person', when (see events_rules.js), roles:[more likely for], weight, once, good:true (good news),
//   place: map place id | {name, at}, do:[[verb, ...args]] when it rings, say, ask:[{t, say}], learn:[topic ids], why, miss:{ say, fx, from, after },
//   options:[{ t, say, fx, best | ok (just as defensible), do, flag, after: later message(s), go:{ at, r, text, scene:{ say, ask, options, why }, late } }] }
// after: { in: site minutes | day: working days, say, from, via, fx, do } or { in, event: id }
const W = 'weather', IFE = 'hse-ife';

export const EVENTS = [
  // ======== wind, rain, cold ==========================================================================
  { id: 'crane-wind', title: 'Gusts at the jib', from: 'crane-walt', via: 'radio', place: 'crane-base', learn: ['safety-lifting', 'machine-tower-crane'], roles: ['superintendent', 'field-coordinator', 'hse'],
    when: { time: [480, 960], weather: ['wind', 'cloud', 'clear'], temp: [-5, 40] }, do: [[W, 'wind', { minutes: 150, windKph: 34, gustKph: 54 }], ['sound', 'wind-high', { volume: .8 }]],
    say: 'Walt, in the cab. I am reading 44, and the last two gusts went over 50. Luis is yelling for two more form panels. Tell me what you want.',
    ask: [{ t: 'What do the panels do in this wind?', say: 'They fly like a kite. Forms stop at 40 in my book, and everything stops at 50.' }, { t: 'How long will it last?', say: 'The forecast says until mid afternoon. The forecast was also wrong this morning.' }],
    options: [
      { t: 'Park it and let her weathervane. I will tell Luis myself.', best: true, say: 'Thank you. Out of service at 44. I will write the reading and the time in my log.', fx: { safety: 3, schedule: -1 }, do: [['sound', 'crane-slew', { volume: .5 }]], after: { in: 70, say: 'Under 30 for half an hour now. I am back in service. Send me your list, forms first.', fx: { schedule: 1 } } },
      { t: 'Give him the two panels between the gusts, then shut it down.', say: 'Gusts do not send a letter first. If you want that lift, come up here and sign for it.', fx: { safety: -4, team: -2 }, after: { in: 25, from: 'rig-tess', say: 'Tess here. That panel spun and took a rail with it on Level 6. Nobody hurt. Pure luck.', fx: { safety: -2, schedule: -1 } } },
      { t: 'You are the operator, so it is your call. I do not want to push you.', say: 'It is always my call. It helps when somebody down there says it out loud, because Luis is still yelling.', fx: { safety: 1, team: -1 } }],
    miss: { say: 'Walt parked the crane on his own at 44. Luis stood under it with six people for half an hour before anybody told him why.', fx: { schedule: -1 } },
    why: 'The operator can always stop, and the limit is set before the wind comes, not during it. Your job is to take the pressure off the cab, give the ground crew other work and log the reading and the time.' },

  { id: 'glass-wind', title: 'Three units on the truck', from: 'glaze-ana', via: 'phone', place: 'laydown', learn: ['trade-curtain-wall', 'schedule-float'], roles: ['superintendent', 'project-manager'],
    when: { time: [480, 840], weather: ['wind', 'cloud', 'clear'], day: [2] }, do: [[W, 'wind', { minutes: 90, windKph: 25, gustKph: 36 }]],
    say: 'It is Ana. I have three units on a truck that costs me 180 an hour, and Walt says gusts of 36. My limit for glass is 30. Four of my people are standing here.',
    ask: [{ t: 'Can the units come off without the crane?', say: 'With the forklift, onto A-frames, if you have flat ground and somebody clears me a spot. Then I hang them tomorrow morning.' }],
    options: [
      { t: 'Unload onto A-frames now. You get the hook at 07:00 tomorrow.', best: true, say: 'That I can work with. The truck leaves, my people prepare brackets. Clear me 12 metres by the fence.', fx: { schedule: 2, cost: 1, safety: 1 }, after: { day: 1, say: 'Three units in by 08:40, no wind at all. Thanks for the early slot.', fx: { schedule: 1, team: 1 } } },
      { t: 'Hold the truck on site. It should drop below 30 after lunch.', say: 'I will hold it. You sign the waiting time, yes?', fx: { cost: -2 }, after: { in: 120, say: 'Still 34. The driver went home, with my glass. That was four hours of waiting for nothing.', fx: { cost: -1, schedule: -1 } } },
      { t: '36 is only just over. Use two tag lines and hang them with care.', say: 'A unit is 5 square metres of sail with a person on each side. I do not hang glass at 36, not for you, not for anybody.', fx: { safety: -3, team: -2 } }],
    miss: { say: 'Ana sent the truck back with the glass on it. The next slot from the yard is in eight days.', fx: { schedule: -2, cost: -1 } },
    why: 'Limits belong to the load, not to the crane: glass stops long before steel does. The good answer separates the truck, which costs money now, from the lift, which needs calm air.' },

  { id: 'water-l3', title: 'Water on Level 3', from: 'dry-tasha', via: 'radio', place: { name: 'Level 3, south rooms', at: [36, 9, 24.45] }, learn: ['process-protection', 'process-envelope'], roles: ['qaqc', 'superintendent', 'field-coordinator'], weight: 1.6,
    when: { time: [430, 990], rained: true }, do: [['stage', 'puddle']],
    say: 'Tasha. There is water on Level 3, south side. It is running toward my board. I do not know where it comes from. My guys are asking if they should keep hanging.',
    ask: [{ t: 'Clean water or dirty?', say: 'Looks like rain. But there is a test on the domestic water upstairs today, so do not hold me to it.' }],
    options: [
      { t: 'Stop, lift the board off the floor. I am coming to look.', say: 'We are lifting it. Bring a flashlight.', fx: { quality: 1 }, go: { at: 'l3-south', r: 3.5, stand: [36.9, 9, 23.7], yaw: -128, see: [39.2, 9.3, 24.7], text: 'Look at the water on Level 3', late: { say: 'Tasha mopped it up and carried on. Nobody knows where the water came from.', fx: { quality: -2 } },
        scene: { from: 'dry-tasha', say: 'There. It comes down the wall from the slab edge above, where the glass is not in yet. The bottom row of board is wet for eight metres. It was hung yesterday.',
          ask: [{ t: 'How wet is the board?', say: 'Put your thumb on it. The paper is soft and it wicked up a hand high.' }, { t: 'What about the wool behind it?', say: 'I have not opened it. If the board is wet, the wool is wetter.' }],
          options: [
            { t: 'Cut the wet board out today, pull the wool, close the edge above.', best: true, say: 'That is a day for two people. Better now than when it is painted and it smells.', fx: { quality: 3, cost: -1 }, after: { day: 1, from: 'qc-lena', say: 'Moisture readings on Level 3 are down to normal. Closed, photographed, signed. No mould, no argument.', fx: { quality: 1 } } },
            { t: 'Put fans on it overnight. If it feels dry tomorrow, the board can stay.', say: 'It will feel dry. That is the problem with it.', fx: { quality: -2 }, after: { day: 2, from: 'icp-helen', say: 'I found black spots at the foot of a wall on Level 3. This is a hospital. All of it comes out now.', fx: { quality: -3, schedule: -2, cost: -2 } } },
            { t: 'Leave the board for now. Send Abe up to close the slab edge first.', ok: true, say: 'He is on his way. But that board stays wet while we wait, so I am marking it with orange and I want an answer today.', fx: { quality: 1, schedule: -1 }, after: { in: 120, say: 'Edge is closed. I cut the wet board out myself, 8 metres. You owe me a coffee and a change order.', fx: { cost: -1 } } }],
          why: 'Find the source, stop it, then judge the damage. Gypsum paper and wet insulation feed mould within two days, and in a patient room that is a reason to rip out finished walls. Photographs decide later who pays.' } } },
      { t: 'Mop it up and keep hanging. We cannot lose the day over a puddle.', say: 'If you say so. I am writing down that you said so.', fx: { quality: -3, team: -1 }, after: { day: 2, from: 'qc-lena', say: 'The board on the south side is soft at the bottom. Fourteen metres have to come out, painted side and all.', fx: { quality: -2, cost: -2 } } },
      { t: 'Call Rosa first. It must be the water test on the floor above.', say: 'She just showed me her gauge. Holding steady. So that is not it, and the puddle is a metre longer.', fx: { schedule: -1 } }],
    miss: { say: 'Tasha moved the board herself and sent a photo to everybody. It has your name on it, with a question mark.', fx: { quality: -1, team: -1 } },
    why: 'Water has a source, a path and a victim. Protect the material first, then follow the water up. Guessing the source costs more time than walking there.' },

  { id: 'heat-b1', title: 'Dizzy in the boiler room', from: 'cx-anya', via: 'radio', place: 'b1-plant', learn: ['safety-emergency', 'safety-hierarchy'], roles: ['hse', 'superintendent'],
    when: { time: [540, 990] }, say: 'Anya, basement. We have both boilers up and no ventilation yet. It is 39 °C in there, over 100 °F. One of the insulators says he is dizzy, but he wants to finish the last pipe.',
    ask: [{ t: 'Is he sweating? Is he making sense?', say: 'Sweating a lot. He answers, but slowly. He has been in there since seven with a full suit on.' }],
    options: [
      { t: 'Get him out, call Omar now. Open the suit, water and air on him, stay with him.', best: true, say: 'He is on the ramp with his suit open, grey in the face. Omar is on his way. If he gets confused or stops sweating, I call 911. Nobody else goes back in.', fx: { safety: 3 }, after: { in: 45, from: 'firstaid-omar', say: 'Heat exhaustion, caught early. He is drinking and joking again. He goes home, not back to the boiler.', fx: { team: 1 } } },
      { t: 'Let him finish that one pipe, then everybody takes a long break outside.', say: 'He finished it. Then he sat down on the floor and did not get up by himself.', fx: { safety: -5 }, do: [['sound', 'alert', {}]], after: { in: 30, from: 'firstaid-omar', say: 'The ambulance took him. He will be fine. The report asks who knew, and when.', fx: { safety: -2, team: -2 } } },
      { t: 'Send him up to first aid. The other two can carry on with the pipe.', say: 'He is walking up alone. The other two are still in there. Same room, same suits.', fx: { safety: -1 } }],
    miss: { say: 'Anya took the crew out herself, called Omar and shut down one boiler. She lost half a day of tests.', fx: { schedule: -1 } },
    why: 'Heat makes people worse at judging themselves, so the person who says he is fine is the last one to ask. Slow answers mean a medical call and not only a break: first aid now, and 911 if he gets confused, faints or stops sweating. Cool him, never leave him alone, then fix the room: ventilation, shorter turns, water, lighter suits.' },

  { id: 'cold-hands', title: 'Cold hands on the deck', from: 'rebar-kofi', via: 'radio', place: 'l6-deck', learn: ['trade-rebar', 'safety-hierarchy'], roles: ['hse', 'superintendent'],
    when: { time: [430, 720], temp: [-20, 6] }, say: 'Kofi, Level 6. Wind right through us up here. My youngest has dropped his pliers three times and he cannot feel his fingers. We have two rows left before the inspection.',
    ask: [{ t: 'Is he shivering?', say: 'He was. Now he stopped, and he got quiet. He says that means he is used to it.' }],
    options: [
      { t: 'Call Omar to meet him, walk down with him now, wet clothes off, warm him slowly.', best: true, say: 'I am walking with him, slowly. Omar is at the hoist with blankets. If he gets confused or sleepy, Omar calls 911. The rest of my crew warms up in turns.', fx: { safety: 3, team: 2, schedule: -1 }, after: { in: 60, say: 'Omar had him in dry clothes for an hour and checked him twice. His fingers are back and he is complaining again. We finished the two rows at half past.', fx: { schedule: 1 } } },
      { t: 'Finish the two rows quickly, then everybody warms up together.', say: 'Half an hour, then. I will take his rows. He just stands in the wind instead.', fx: { safety: -3, team: -1 } },
      { t: 'Set a propane heater next to them on the deck so they can keep going.', say: 'In that wind it heats Riverbend. And I have forms and foam up here.', fx: { safety: -1, cost: -1 } }],
    miss: { say: 'Kofi took the boy down to Omar himself and the crew waited for him. The inspection moved an hour.', fx: { schedule: -1 } },
    why: 'When shivering stops without warming up, the body is losing, not winning. No shivering and gone quiet means a medical call and not only a break: first aid now, and 911 if he is confused or sleepy. Cold also takes grip and judgement, which is how people fall. Warm breaks in turns keep the work going and the crew whole.' },

  { id: 'first-snow', title: 'First snow', from: 'lab-queenie', via: 'radio', place: 'gc-trailer', once: true, learn: ['safety-hierarchy', 'process-logistics'], roles: ['superintendent', 'hse'],
    when: { time: [430, 900], day: [4], temp: [-20, 6] }, do: [[W, 'snow', { minutes: 220, tempC: -2 }], ['bark', 'lab-queenie', 'Snow! In October!']],
    say: 'Queenie. Look out of the window, boss. First snow, and it is sticking. I have five people and one salt spreader. Where do we start?',
    ask: [{ t: 'What is the worst spot?', say: 'The stair to the main entrance and the hoist landing. Everybody goes through those two. The deck on 6 looks like a cake.' }],
    options: [
      { t: 'Gates, stairs and hoist landing first. Level 6 stays closed until I walk it.', best: true, say: 'Good order. No salt near the rebar, I know, sand up there.', fx: { safety: 3 }, after: { in: 60, say: 'Paths are clear and sanded. One guy from drywall slipped where the path is not, of course.', fx: { safety: 1 } } },
      { t: 'The deck on Level 6 first. The pour and the crane both depend on it.', say: 'Deck is clean. Meanwhile 60 people came up icy stairs, and one of them came down again faster.', fx: { schedule: 1, safety: -3 } },
      { t: 'Salt everywhere, the deck included, so nobody can say we missed a spot.', say: 'On the deck, on the rebar? Kofi is going to bite somebody.', fx: { quality: -2, safety: 1 } }],
    miss: { say: 'Queenie started at the gate and worked in. She said she would have liked to be asked.', fx: { team: -1 } },
    why: 'Clear the way for the most feet first, then open the work areas one by one after a look. Chloride salt belongs nowhere near rebar and fresh concrete: use sand there.' },

  { id: 'fog-blind', title: 'Blind picks', from: 'rig-tess', via: 'radio', place: 'crane-base', learn: ['safety-lifting', 'trade-crane-rigging'], roles: ['superintendent', 'field-coordinator', 'hse'],
    when: { time: [430, 660], weather: ['fog', 'cloud', 'rain'], day: [2] }, do: [[W, 'fog', { minutes: 100 }]],
    say: 'Tess. Walt cannot see the hook below Level 5, it is all milk down here. We can do it by radio. But I have a new signal person on the ground today.',
    ask: [{ t: 'How new?', say: 'Has the ticket. Second week. Good, but never done a whole lift on voice.' }],
    options: [
      { t: 'Only picks where you take the ground yourself. The rest waits.', best: true, say: 'Then I take the ground, and the new one stands next to me and listens. We start with rebar, nothing big.', fx: { safety: 3, team: 1 }, after: { in: 80, say: 'Fog is lifting. We lost two picks and gained a signal person. I call that even.', fx: { team: 1 } } },
      { t: 'Go ahead by radio, but tell everybody to take it really slowly.', say: 'Slowly it is. The first load stopped two metres from the scaffold because somebody said left and meant right.', fx: { safety: -3 } },
      { t: 'Shut the crane down until Walt can see the hook again.', ok: true, say: 'Safe, and nobody will argue. Luis will have to find something else for his people for an hour.', fx: { safety: 2, schedule: -2 } }],
    miss: { say: 'Tess took the ground herself and did the urgent picks. She wrote down that she could not reach you.', fx: { team: -1 } },
    why: 'A blind lift by voice is normal work, but only with a dedicated channel, agreed words and a signal person who has done it. If the signal stops, the load stops. New people learn next to an experienced one, not alone.' },

  { id: 'sink-hole', title: 'The road is going down', from: 'civil-hank', via: 'radio', place: { name: 'Truck road by the hoist', at: [24.1, -.15, 42] }, learn: ['trade-site-utilities', 'safety-traffic'], roles: ['superintendent', 'hse', 'field-coordinator'], weight: 1.4,
    when: { time: [430, 960], rained: true }, do: [['stage', 'sink-hole']],
    say: 'Hank here. There is a dip in the truck road by the hoist, right where the storm drain crosses. Yesterday it was not there. A concrete truck drove over it ten minutes ago.',
    ask: [{ t: 'How deep?', say: 'A hand deep on top. I put a bar in and it went down to my elbow with no resistance.' }],
    options: [
      { t: 'Close that lane and hold the trucks at Gate A. I am coming.', say: 'Cones are up. The gate knows.', fx: { safety: 2, schedule: -1 }, go: { at: { name: 'Truck road by the hoist', at: [24.1, -.15, 42] }, r: 3, stand: [21.9, -.15, 40.2], yaw: 152, see: [20.4, .2, 43], text: 'Look at the hole in the truck road', late: { say: 'Hank plated the road himself, and half the site used it before he was done.', fx: { safety: -2 } },
        scene: { from: 'civil-hank', say: 'See the edge? It is hollow under there. The rain washed the fill into a broken joint in the drain. A loaded mixer is 30 tonnes.',
          ask: [{ t: 'What do you need to fix it properly?', say: 'Four hours. Dig it out, fix the joint, fill it in layers and compact every layer.' }, { t: 'Can we plate it?', say: 'A plate on hollow ground is a lid. It holds until it does not.' }],
          options: [
            { t: 'Dig it out and fix the drain today. Trucks back in with a spotter.', best: true, say: 'Right answer, and the expensive one. I will have it open again by three.', fx: { safety: 3, schedule: -1 }, do: [['unstage', 'sink-hole']], after: { in: 150, say: 'Road is open. The joint was split end to end. Another mixer and we would have fished it out.', fx: { safety: 1, team: 1 } } },
            { t: 'Fill it with gravel, roll it hard and open the road again by noon.', say: 'Looks beautiful. The water is still running underneath.', fx: { safety: -3 }, after: { day: 1, say: 'Remember the hole? It is back, and it brought a friend. The front wheel of a mixer is in it.', fx: { schedule: -3, cost: -2 } } },
            { t: 'Steel plates now, light traffic only, and the real repair on Saturday.', ok: true, say: 'If the plates sit on a metre of good ground on every side, and somebody checks them twice a day. I will pick the plates.', fx: { schedule: 1, safety: -1 }, after: { in: 180, say: 'Plates are holding. I check them at noon and at five. Repair is booked for Saturday.', fx: { schedule: 1 } } }],
          why: 'A dip after rain means the ground underneath has gone somewhere. Find where the water goes before you fill anything. A plate is only as good as the ground at its edges, and somebody has to own the checks.' } } },
      { t: 'Put cones around it and tell the drivers to keep left of it.', say: 'Left is the edge of the slope, boss. The next one stopped in the middle and is reading his phone.', fx: { safety: -3 } },
      { t: 'Let the concrete finish first. After the last truck the road is yours.', say: 'Six more loaded mixers over a hole. I will stand there with my eyes closed.', fx: { safety: -4, schedule: 1 }, after: { in: 40, say: 'It gave way under number four. The truck is leaning, the driver is out. The road is closed for the day now.', fx: { safety: -3, schedule: -3 } } }],
    miss: { say: 'Hank closed the road on his own and the concrete backed up into the street. The city called.', fx: { schedule: -2 } },
    why: 'Close first, look second. A road that drops overnight is hollow, and 30 tonnes will find that out faster than you do.' },

  // ======== concrete and deliveries =====================================================================
  { id: 'slump-190', title: 'Truck 7 is soup', from: 'form-luis', via: 'radio', place: 'pump', learn: ['process-concrete-testing', 'process-concrete-pour'], roles: ['qaqc', 'field-coordinator', 'superintendent'], weight: 1.3,
    when: { time: [430, 840] }, do: [['sound', 'mixer-truck', { pos: [34, 1, 43], volume: .6 }]],
    say: 'Luis, at the pump. Truck 7, the cone says 190. We asked for 120, plus or minus 30. The driver says he only rinsed the chute. The pump is waiting and my guys are looking at me.',
    ask: [{ t: 'What does the ticket say about water?', say: 'Nothing written. When I asked, he looked at his shoes.' }, { t: 'How long until the next truck?', say: 'Twelve minutes. The joint can take that, we keep it alive with the vibrator.' }],
    options: [
      { t: 'Reject it, write 190 and the time on the ticket, call the plant.', best: true, say: 'Gone. The driver is not happy. The next one is already turning in.', fx: { quality: 3, schedule: -1 }, do: [['sound', 'truck-horn', { volume: .6 }]], after: { in: 50, from: 'qc-lena', say: 'The plant admitted it: somebody added 60 litres at the gate. They pay for the truck. Good that the ticket says 190.', fx: { cost: 1, quality: 1 } } },
      { t: 'Test it again from the middle of the load before we decide.', ok: true, say: 'Second cone says 185. Now we have two numbers and the same answer. It goes back.', fx: { quality: 2, schedule: -1 } },
      { t: 'Use it for the edge beam, it flows well there. The pump cannot stand.', say: 'The edge beam carries the curtain wall. But you are the boss.', fx: { quality: -4 }, after: { day: 3, from: 'struct-wes', say: 'The 7 day result from truck 7 is 48 percent. I want cores from that edge beam, and I want to know who approved it.', fx: { quality: -3, schedule: -2, cost: -2 } } },
      { t: 'Let the drum turn for 20 minutes. It will stiffen up by itself.', say: 'It gets stiffer, yes. The water stays in it, and it is getting old.', fx: { quality: -2, schedule: -1 } }],
    miss: { say: 'Luis sent the truck away himself. It is on the record with his name, not yours.', fx: { team: -1 } },
    why: 'Extra slump usually means extra water, and water takes strength away for good. The number on the ticket is what protects everybody afterwards, so write it before the truck leaves.' },

  { id: 'plant-down', title: 'The plant is down', from: { name: 'Dispatch, Riverbend Ready Mix', job: 'Concrete supplier', hat: '#c9ccce' }, via: 'phone', place: 'pump', learn: ['process-concrete-pour', 'trade-concrete'], roles: ['superintendent', 'field-coordinator'],
    when: { time: [430, 780], day: [3] }, say: 'Dispatch here. Bad news. Our mixer belt broke, and you have 60 cubic metres to go. The second plant can take over, but the first truck from there needs 55 minutes.',
    ask: [{ t: 'Same mix from the second plant?', say: 'Same design on paper. Different sand. It was approved for you in spring, number S35-20B.' }],
    options: [
      { t: 'Send them. We set a bulkhead now, where Wes agrees to a joint.', best: true, say: 'First truck rolls in ten minutes, with your approval number on every ticket.', fx: { quality: 3, schedule: 1 }, after: { in: 80, from: 'struct-wes', say: 'Joint at the third point of the span, keyed, clean. That is where I would have put it. Thanks for calling before and not after.', fx: { quality: 1, team: 1 } } },
      { t: 'Send them. We keep the front edge alive with the vibrator until then.', say: 'For 55 minutes? You can do that. By then it will look like a road, and it will not bond.', fx: { quality: -3 }, after: { day: 2, from: 'qc-lena', say: 'There is a cold joint right across bay C. You can see it from the stair. We will be injecting that.', fx: { quality: -2, cost: -2 } } },
      { t: 'Cancel the rest. We stop where we are and finish tomorrow morning.', say: 'Understood. Where is the edge? Is there a bulkhead in?', fx: { schedule: -3 } }],
    miss: { say: 'Luis built a bulkhead with what he had and stopped the pour. The pump company is billing the rest of the day.', fx: { schedule: -2, cost: -1 } },
    why: 'A pour can stop, but only where the engineer agrees and with a proper bulkhead. Concrete that starts to set does not join the next batch. Decide the place of the joint before the gap, not during it.' },

  { id: 'wrong-gate', title: 'Truck at the ambulance bay', from: { name: 'Marta, hospital front desk', job: 'Riverbend General', hat: '#22272b' }, via: 'phone', place: 'gate-a', learn: ['process-logistics', 'trade-owner'], roles: ['superintendent', 'project-coordinator'], weight: 1.3,
    when: { time: [430, 960] }, do: [['sound', 'truck-horn', { pos: [20, 2, -40], volume: .5 }]],
    say: 'This is Marta at the hospital. There is a very long truck in our ambulance bay with steel pipes on it. The driver says he is looking for you. We have an ambulance four minutes away.',
    options: [
      { t: 'He drives out forwards, now. I am sending two people to guide him.', best: true, say: 'He is moving. Your people are here already, in the bright vests. The bay is free. Thank you.', fx: { safety: 2, team: 2 }, after: { in: 40, from: 'pc-jun', say: 'I found it: the delivery address on that order was the hospital, not the site. Fixed on all open orders.', fx: { schedule: 1 } } },
      { t: 'Let him unload there quickly, then he is out of your way for good.', say: 'In front of the ambulance? No. Give me the name of your boss, please.', fx: { safety: -3, team: -3 }, after: { in: 45, from: 'owner-ruth', say: 'The emergency department called me about a truck. They have never called me before. Tell me what happened.', fx: { team: -2 } } },
      { t: 'I will call his company, they can tell him where he has to go.', say: 'You are calling an office? The driver is standing right here. Three minutes now.', fx: { safety: -2, team: -1 } }],
    miss: { say: 'Hospital security moved the truck. It took them eleven minutes and they are not pleased.', fx: { team: -2 } },
    why: 'The hospital comes first, always. Clear the bay with people on the ground, forward and with a spotter. Then fix the cause: addresses, gate maps and a phone number on every delivery slip.' },

  { id: 'hoist-hostage', title: 'The car is not coming', from: 'scaf-manu', via: 'radio', place: 'hoist-l1', learn: ['trade-hoist', 'machine-material-hoist'], roles: ['superintendent', 'field-coordinator'], weight: 1.2,
    when: { time: [430, 990] }, do: [['sound', 'hoist-bell', { pos: [17, 1, 38], volume: .8 }]],
    say: 'Manu at the hoist. The car has been on Level 5 for 35 minutes. Somebody put a pallet in the door so he does not lose it. There are 20 people at the bottom, and Eli has nitrogen bottles for the operating rooms.',
    ask: [{ t: 'Who is it?', say: 'Abe\u2019s roofers. They are loading their old membrane, three bags at a time. They say they had no slot, so they made one.' }],
    options: [
      { t: 'Bring the car down now. Abe gets a proper slot at 15:30.', best: true, say: 'It is moving. And I will put a sign in the car: nobody holds the door, not even you.', fx: { schedule: 2, team: 1 }, after: { in: 90, from: 'roof-abe', say: 'Fifteen thirty worked fine. Next time I ask first. In my defence, nobody answers the slot phone.', fx: { team: 1 } } },
      { t: 'Let them finish the load. They are nearly done and it has to go down.', say: 'Nearly done was 20 minutes ago. Now it is the queue that is shouting, and I am the one standing in front of it.', fx: { schedule: -2, team: -1 } },
      { t: 'Send the roofers home for the day. They have to learn to book.', say: 'He will send me his people to argue with. And the bags stay on Level 5.', fx: { team: -3, schedule: -1 } }],
    miss: { say: 'Manu went up on foot and took the pallet out himself. He is not talking to roofers this week.', fx: { schedule: -1, team: -1 } },
    why: 'One car serves every floor, so one person holding the door stops 20. Free the car first, then ask why they had no slot. If people keep stealing time, the booking system is the thing to repair.' },

  { id: 'copper-theft', title: 'The cage is empty', from: 'elec-sunny', via: 'phone', place: 'laydown', learn: ['process-logistics', 'trade-electrical'], roles: ['project-coordinator', 'project-manager', 'superintendent'],
    when: { time: [430, 600], day: [2] }, say: 'Sunny. Somebody cut the lock on our cage last night. 300 metres of copper cable gone, and the feeder for the Level 4 panels was in there. About 14 thousand. I am standing in it.',
    ask: [{ t: 'Who had a key?', say: 'Me, my partner, and your labour foreman. But the lock was cut, not opened. Whoever did it knew which cage.' }, { t: 'What does it stop?', say: 'Level 4 power by Friday. I can get cable in three days if I order before ten.' }],
    options: [
      { t: 'Touch nothing, call the police, and order the cable before ten.', best: true, say: 'Order goes out in five minutes. I will fence off the cage with tape until the police have been here.', fx: { schedule: 2, cost: -1 }, after: { day: 1, from: 'pc-jun', say: 'Insurance has the report number, the photos and the invoice. They said that is the first complete claim they have seen this year.', fx: { cost: 2 } } },
      { t: 'Clean up and change the lock. We do not want talk on the site.', say: 'And my 14 thousand? The insurance asks for a report number first.', fx: { cost: -3, team: -1 } },
      { t: 'It must be one of ours. Search the vans at the gate tonight.', say: 'You want to open 200 vans? Without the police? By tomorrow I have no crew left.', fx: { team: -4 } }],
    miss: { say: 'Sunny called the police himself and ordered the cable a day too late.', fx: { schedule: -2, cost: -1 } },
    why: 'Secure the place, report it, keep the work alive. A police number and dated photographs are what the insurer asks for. Then change the pattern: deliver copper late, in small lots, straight to where it gets pulled.' },

  { id: 'no-show', title: 'Nobody on Level 1', from: 'asuper-noor', via: 'text', place: 'l1-main', learn: ['schedule-lookahead', 'trade-flooring'], roles: ['superintendent', 'scheduler', 'field-coordinator'], weight: 1.2,
    when: { time: [440, 600], weekday: [1, 2, 3, 4, 5], kpi: { team: [0, 84] } }, say: 'Ivan\u2019s floor crew did not show up. Six people. The primer on Level 1 went down yesterday and has to be covered within 24 hours. Millwork is supposed to follow tomorrow. Ideas?',
    ask: [{ t: 'Did anybody reach Ivan?', say: 'He picked up on the third try. Another site offered him Saturday money and he took five people there. He is embarrassed. Not embarrassed enough.' }],
    options: [
      { t: 'I ask Ivan for three people by noon, and I put it in writing.', best: true, say: 'He says three by noon, he comes himself. I will move millwork to the west end so nobody stands around.', fx: { schedule: 2, team: 1 }, after: { in: 200, from: 'floor-ivan', say: 'Primer is covered. My mistake this morning, I know. Tomorrow you have all six of us, at seven.', fx: { schedule: 1 } } },
      { t: 'Send a default notice today and start looking for another floorer.', say: 'You can do that. A new crew needs two weeks, and the primer dies this afternoon.', fx: { schedule: -3, team: -2, cost: -1 } },
      { t: 'Let our labourers cover the primer. Rolling out vinyl is not magic.', say: 'Hard. In a hospital the seams are welded. Queenie says no, and I say no.', fx: { quality: -3, team: -1 } }],
    miss: { say: 'The primer went past its time. It has to be ground off and done again.', fx: { schedule: -2, cost: -1 } },
    why: 'First save the work that will spoil, then deal with the behaviour. Call before you write, but do write: a short factual notice the same day protects your position without ending the relationship.' },

  { id: 'mud-street', title: 'Mud on the street', from: { name: 'Officer Lindgren', job: 'City of Riverbend, roads', hat: '#2563c9' }, via: 'phone', place: 'gate-b', learn: ['process-environmental', 'process-logistics'], roles: ['superintendent', 'hse', 'project-coordinator'],
    when: { time: [430, 960], rained: true }, say: 'City roads department. Your trucks are carrying mud onto the street for 200 metres. A cyclist went down this morning. She is all right. If it is not clean in an hour, I close your gate.',
    options: [
      { t: 'Trucks stop, the sweeper goes out now. How is the cyclist?', best: true, say: 'A scraped elbow. Thank you for asking, most people do not. One hour.', fx: { safety: 2, schedule: -1, team: 1 }, after: { in: 60, say: 'I drove past. Clean, and somebody is washing wheels at the gate. Case closed from my side.', fx: { schedule: 1 } } },
      { t: 'It has rained for days. Every site in town looks like this.', say: 'Every site in town did not put a cyclist on the ground. You have 50 minutes.', fx: { team: -2, safety: -1 }, after: { in: 60, say: 'It is not clean. Gate B is closed until tomorrow, and the fine is in the mail.', fx: { schedule: -3, cost: -1 } } },
      { t: 'We will hose the street down right away, that is the quickest.', say: 'Into the storm drain? Then you get a letter from environment as well.', fx: { quality: -1, cost: -1 } }],
    miss: { say: 'The city closed Gate B for three hours. Eleven trucks learned a new way around the block.', fx: { schedule: -2 } },
    why: 'The street outside the fence is part of your site. Sweep it, do not wash it into the drain, and stop the mud where it starts: stone at the exit, wheel wash, and nobody leaves without a look at the tyres.' },

  { id: 'wool-short', title: 'No mineral wool', from: 'fire-ola', via: 'phone', place: 'l4-landing', learn: ['trade-firestopping', 'process-procurement', 'process-firestop'], roles: ['project-coordinator', 'qaqc', 'project-manager'],
    when: { time: [450, 960], day: [2] }, say: 'Ola. My supplier has put mineral wool on allocation. I get a third of the order, the rest in four weeks. There is a cheaper one from another maker on the shelf today. Same density, he says.',
    ask: [{ t: 'Is it in the tested system?', say: 'That is exactly the question, isn\u2019t it. The listing names the product. The other one has its own listings, but not for our 200 pipe.' }],
    options: [
      { t: 'Use yours where walls close first. Submit the other one today.', best: true, say: 'That gets me through two weeks. I will send Jun the listings before lunch.', fx: { quality: 2, schedule: 1 }, after: { day: 2, from: 'arch-tomas', say: 'The substitute wool is approved for walls up to two hours, not for the 200 pipe. Please mark that on the drawings.', fx: { schedule: 1, quality: 1 } } },
      { t: 'Same density is the same thing. Buy it, the walls have to close.', say: 'I will buy it. When the inspector asks for the listing, I am sending him to you.', fx: { quality: -3 }, after: { day: 3, from: 'insp-carl', say: 'The wool in 22 penetrations is not in the system you submitted. Open them up, please. All 22.', fx: { quality: -3, schedule: -2, cost: -2 } } },
      { t: 'We wait for the right product. Nothing gets swapped in a hospital.', say: 'Four weeks, then. Tasha closes her walls in nine days. She will love this.', fx: { schedule: -3 } }],
    miss: { say: 'Ola used his third on Level 3 and stopped. Tasha is closing walls around the open holes.', fx: { quality: -1, schedule: -1 } },
    why: 'A firestop is a tested system: this pipe, this wall, this wool, this sealant. A substitute is possible, but only on paper first. Meanwhile spend what you have where the wall closes next.' },

  // ======== utilities and safety ===========================================================================
  { id: 'gas-scratch', title: 'Yellow pipe', from: 'civil-hank', via: 'radio', place: 'pit-rim', learn: ['safety-excavation', 'trade-site-utilities'], roles: ['hse', 'superintendent', 'field-coordinator'], weight: 1.3,
    when: { time: [430, 960] }, say: 'Hank, at the pit. My bucket touched the gas line. It is not leaking, I smell nothing. The yellow coating is scratched for the length of a hand, and I can see metal. Give me five minutes and it is buried again.',
    ask: [{ t: 'Was it where the locates said?', say: 'A metre and a half off. The paint on the ground is over there. That is not my scratch alone.' }],
    options: [
      { t: 'Machine off, everybody back. The gas company looks at it first.', best: true, say: 'Everybody is behind the fence. You are right. It feels silly until it does not.', fx: { safety: 4, schedule: -1 }, after: { in: 90, from: { name: 'Riverbend Gas', job: 'Emergency crew' }, say: 'We measured, wrapped and tested it. The scratch was deep enough to rust through in two winters. Good that you called.', fx: { safety: 1, team: 1 } } },
      { t: 'Wrap it with tape, take a photo for the file, then bury it.', say: 'Taped, buried. If I ever read about this street in the paper, I will think of you.', fx: { safety: -5 }, after: { day: 3, from: { name: 'Riverbend Gas', job: 'Emergency crew' }, say: 'We have a leak alarm at your pit. We found a taped scratch. Who did that, and why did nobody call us?', fx: { safety: -4, cost: -3 } } },
      { t: 'Keep going by hand around it, and write it in your report tonight.', say: 'By hand, next to a pipe we just hit. My people are looking at me, and I am looking at you.', fx: { safety: -3 } }],
    miss: { say: 'Hank waited ten minutes, then he called the gas company himself. The pit stood still all morning.', fx: { schedule: -1 } },
    why: 'A damaged coating is damage, even without a leak: that is where corrosion starts. Only the owner of the line decides if it can be buried. And if the locate was wrong here, stop trusting it everywhere else on the site.' },

  { id: 'wrench-fall', title: 'Something came down', from: 'firstaid-omar', via: 'radio', place: { name: 'Main entrance', at: [43, -.15, 39.4] }, learn: ['safety-incident', 'safety-fall-protection'], roles: ['hse', 'superintendent'], weight: 1.4,
    when: { time: [430, 990] }, do: [['stage', 'wrench'], ['sound', 'clank', { pos: [44, 1, 39.6], volume: 1 }]],
    say: 'Omar. A wrench just landed next to the main entrance. Big one. Two painters were walking in, and it missed them by the length of a car. They laugh about it. I am not laughing.',
    options: [
      { t: 'Close the entrance and keep the painters there. I am coming.', say: 'Closed. People go around by the hoist. I have put a bucket over the wrench so nobody takes it for a souvenir.', fx: { safety: 2 }, go: { at: 'entrance', r: 3, stand: [41.2, -.15, 40.1], yaw: 44, see: [39.9, .2, 38.76], text: 'Look at the wrench by the main entrance', late: { say: 'The painters went to work, and somebody put the wrench in his pocket. We will never know whose it was.', fx: { safety: -2 } },
        scene: { from: 'firstaid-omar', say: 'Here. 600 long, no lanyard, no name on it. The dent in the ground is as deep as my thumb. Above us is the swing stage and Level 5. The painters want to go.',
          ask: [{ t: 'Who works up there right now?', say: 'Ana\u2019s glaziers on the stage, and two of Ola\u2019s people at the slab edge. Both say it was not them.' }],
          options: [
            { t: 'Work stops up there until every tool is on a lanyard.', best: true, say: 'I will write the report with the painters now. The dent is the best toolbox talk we have ever had.', fx: { safety: 4, schedule: -1 }, do: [['unstage', 'wrench']], after: { day: 1, from: IFE, say: 'I showed the wrench at the talk this morning. By nine the store had run out of lanyards. That is a good problem.', fx: { safety: 1, team: 1 } } },
            { t: 'Find out who dropped it and send him home as an example.', say: 'Then I will never find out about the next one either. Everybody up there just stopped knowing anything.', fx: { safety: -1, team: -3 } },
            { t: 'Put up a sign, hard hats only at this entrance, and carry on.', say: 'A hat against that? Lift it. Go on, lift it.', fx: { safety: -3 } }],
          why: 'What missed today is the cheapest warning you will ever get. Ask how it could fall, not who dropped it: lanyards, toe boards, nets and a wider closed area below. Blame dries up the next report.' } } },
      { t: 'If nobody is hurt, open up again and tell them to be careful.', say: 'I told them. They said they are always careful. So was the wrench, I suppose.', fx: { safety: -4 }, after: { in: 80, say: 'Omar again. This time it was a tape measure. This time it hit a shoulder. He is sitting here with ice on it.', fx: { safety: -3, team: -1 } } },
      { t: 'Send me a photo and put it in the log. I will follow it up later.', say: 'Photo sent. And the people walking under that edge right now, do they get a photo as well?', fx: { safety: -2 } }],
    miss: { say: 'Omar closed the entrance on his own and got Ife. She has questions for you.', fx: { safety: -1 } },
    why: 'Close the area below first, because whoever dropped one tool has more of them. Then look at it with your own eyes.' },

  { id: 'fire-bypass', title: 'Alarm off for sanding', from: 'elec-sunny', via: 'radio', place: 'l1-main', learn: ['process-shutdown', 'safety-emergency'], roles: ['hse', 'project-coordinator', 'superintendent'],
    when: { time: [440, 900] }, say: 'Sunny. Dee is sanding on Level 1 and her dust sets off the smoke detectors. The panel is tied to the hospital. If it trips, they evacuate a ward. I can switch off the zone for the day. Two clicks.',
    ask: [{ t: 'Who has to know?', say: 'The hospital fire desk, the monitoring company and your office. There is a form for it. It takes an hour, and Dee starts in ten minutes.' }],
    options: [
      { t: 'Not without the permit, a fire watch and a call to the hospital.', best: true, say: 'Then Dee starts by hand. I cap the detectors in her rooms only, and I get the form signed.', fx: { safety: 3, schedule: -1 }, after: { in: 240, from: { name: 'Hospital fire desk', job: 'Riverbend General', hat: '#c5281c' }, say: 'Caps are off, zone is live again, form closed at 16:10. Thank you. The last contractor forgot for nine days.', fx: { team: 1, safety: 1 } } },
      { t: 'Switch it off for today, but make sure it is back on tonight.', say: 'Two clicks, done. I leave at three, so somebody else has to remember.', fx: { safety: -4 }, after: { day: 1, from: { name: 'Hospital fire desk', job: 'Riverbend General', hat: '#c5281c' }, say: 'Your whole Level 1 was without detection all night, and nobody told us. We had 40 patients next door.', fx: { safety: -3, team: -3 } } },
      { t: 'Leave it on. Dee has to find a way to sand without the dust.', say: 'You go and tell her that. She has a sander in her hand.', fx: { team: -2, schedule: -1 } }],
    miss: { say: 'The dust tripped the alarm. A ward next door stood in the corridor for 12 minutes.', fx: { team: -3 } },
    why: 'A fire system that is off is only acceptable if everybody who relies on it knows, somebody walks the area instead of it, and there is a time when it goes back on. Make the smallest hole in the protection that does the job.' },

  { id: 'power-dip', title: 'The lights blinked', from: 'cx-anya', via: 'radio', place: 'b1-plant', learn: ['safety-lockout', 'process-temporary-services'], roles: ['hse', 'field-coordinator', 'superintendent'],
    when: { time: [430, 990] }, do: [['sound', 'transformer', { volume: .7 }], ['sound', 'switch', { volume: 1 }]],
    say: 'Anya. We had a power dip, three seconds. Half the site is dark, the other half restarted by itself. Two pumps down here are running that nobody switched on. And the hoist stopped between floors.',
    ask: [{ t: 'Anybody in the hoist?', say: 'Manu says four people. Calm. One of them is telling jokes, so the others may not stay calm.' }, { t: 'Anybody working on the pumps?', say: 'Marc had his hand in the coupling guard five minutes ago. He had his lock on. The pump next to it did not.' }],
    options: [
      { t: 'People out of the hoist first. Then all plant off, and back one by one.', best: true, say: 'Good. I am switching the plant to manual now. Marc is a little pale.', fx: { safety: 4, schedule: -1 }, after: { in: 60, from: 'scaf-manu', say: 'Everybody is out of the car, 14 minutes. They want the joke guy to take the stairs next time.', fx: { team: 1 } } },
      { t: 'What runs again can keep running. Just reset what is still dark.', say: 'Then I have two pumps running on somebody\u2019s old settings. And one of them has no water in it.', fx: { safety: -3, cost: -2 }, after: { in: 45, say: 'A dry pump ran for half an hour. The seal is gone. That was a new pump.', fx: { cost: -2, schedule: -1 } } },
      { t: 'Call the power company first. We need to know what happened.', say: 'They have a queue of 40 calls. The hoist still hangs between 3 and 4.', fx: { safety: -2 } }],
    miss: { say: 'Manu lowered the hoist and Anya shut down the plant. They managed. They also noticed.', fx: { team: -1 } },
    why: 'Order matters after a power dip: people who are stuck, then machines that may restart by themselves, then the rest. It is also the best argument for a personal lock. The pump that started did not know anybody was near.' },

  { id: 'fire-watch', title: 'One more weld', from: 'steel-jo', via: 'radio', place: 'steel-wing', learn: ['safety-hot-work', 'trade-structural-steel'], roles: ['hse', 'superintendent'],
    when: { time: [900, 1010] }, do: [['sound', 'weld', { pos: [84, 5, 0], volume: .5 }]],
    say: 'Jo, steel wing. One connection left, 20 minutes of welding. My fire watch has to pick up her kid at five. We would be done, and Wes can look at it tomorrow. Is that all right with you?',
    ask: [{ t: 'What is below the connection?', say: 'Decking, some wood blocking, a pile of packaging somebody left. We can move the packaging.' }],
    options: [
      { t: 'Weld it, if somebody trained stays an hour after the last spark.', best: true, say: 'She said yes, for overtime and a sandwich. We clear the packaging first.', fx: { safety: 3, schedule: 1 }, after: { in: 40, from: 'lab-queenie', say: 'Fire watch over. One piece of cardboard was smoking after 35 minutes. Thirty five! I put it out with my boot and a bucket.', fx: { safety: 1 } } },
      { t: 'Stop for today. Tomorrow you do it with a full crew and a watch.', ok: true, say: 'Fine by me. Wes will have to come a day later, but the wing will still be standing.', fx: { safety: 2, schedule: -1 } },
      { t: 'Weld it, and have a really good look around before you all leave.', say: 'A good look. All right. Everybody is gone by quarter past five.', fx: { safety: -4 }, after: { day: 1, from: 'firstaid-omar', say: 'The night guard found smoke at the steel wing at 18:20. He had an extinguisher and a good nose. Sit down, we need to talk.', fx: { safety: -4 } } }],
    miss: { say: 'Jo left the connection for tomorrow. She did not want to decide that alone.', fx: { schedule: -1 } },
    why: 'Fires from welding start late, often after everyone has gone. That is why the watch stays after the last spark, commonly an hour here. Check your hot work permit, and never let the last person leave with it.' },

  { id: 'confession', title: 'It was me', from: { name: 'Danny', job: 'Labourer, second month', hat: '#f2c230' }, via: 'person', place: 'l5-south', learn: ['safety-incident', 'process-respect-on-site'], roles: ['hse', 'superintendent', 'field-coordinator'],
    when: { time: [440, 980] }, say: 'Can I tell you something? The guardrail on Level 5, south side. I hit it with the pallet jack. It is still standing, but it moves. Nobody saw it. I thought I should say it.',
    options: [
      { t: 'Thank you for telling me. Let us close that edge together now.', best: true, say: 'I thought I was fired. Okay. The jack does not brake on the ramp, that is how it happened. It never has.', fx: { safety: 3, team: 3 }, after: { in: 60, from: IFE, say: 'The rail is fixed and the jack is scrapped. The brake was gone. Danny just found out he saved somebody. Say it at the toolbox talk?', fx: { safety: 1 } } },
      { t: 'You have to be more careful. Go up and fix it before anyone sees.', say: 'Yes. Sorry. I will not bother you again.', fx: { team: -2, safety: -1 }, after: { day: 2, from: IFE, say: 'Three things got broken this week and nobody has reported a single one. Did somebody get shouted at?', fx: { safety: -3 } } },
      { t: 'Good that nothing happened. Report it to your foreman, please.', say: 'He is off today. Okay. I will tell him tomorrow.', fx: { safety: -2 } }],
    miss: { say: 'Danny waited a bit, then he went back to work. The rail on Level 5 still moves.', fx: { safety: -2 } },
    why: 'The first sentence you say decides whether anybody tells you anything again. Thank him, make it safe within minutes, then ask what made it easy to go wrong. The answer is usually a thing, not a person.' },

  { id: 'old-pipe', title: 'Something old in the ground', from: 'civil-hank', via: 'radio', place: 'excavation', learn: ['safety-excavation', 'process-environmental'], roles: ['hse', 'project-coordinator', 'project-manager'],
    when: { time: [440, 960], day: [2] }, say: 'Hank. We dug up an old pipe that is on no drawing. The wrap is white and flaky, and it broke when the bucket touched it. Boiler house, probably. We can have it in the bin in ten minutes.',
    ask: [{ t: 'Did anybody touch it?', say: 'My labourer picked up a piece. He is holding it right now. Put it down, Pete!' }],
    options: [
      { t: 'Everybody out and upwind. Keep it damp, nobody touches it.', best: true, say: 'We are out. Pete is washing. There is enough to do on the other side of the pit.', fx: { safety: 4, cost: -1 }, after: { day: 1, from: IFE, say: 'The lab says asbestos. A licensed crew takes it out tomorrow. Because it was kept closed, that is one day and not three weeks.', fx: { safety: 1, schedule: -1 } } },
      { t: 'Put it in the bin with a tarp over it. The pit cannot stop for that.', say: 'In the bin, then. The dust was quite something.', fx: { safety: -5 }, after: { day: 2, from: IFE, say: 'The dump tested the load. Asbestos. Now it is your pit, the bin, the truck and nine people who need a doctor.', fx: { safety: -4, cost: -3, schedule: -3 } } },
      { t: 'Send me a good photo. I will ask the engineer what it is.', say: 'Photo is on its way. Do we keep digging next to it?', fx: { safety: -1, schedule: -1 } }],
    miss: { say: 'Hank dug around it and left it lying there. It is still lying there, flaking, in the wind.', fx: { safety: -2 } },
    why: 'White and flaky on an old pipe is asbestos until a laboratory says otherwise. No photo can tell. Keep it wet and closed, get people out, and write down who was there: they have a right to know.' },

  { id: 'eye-speck', title: 'Not in the book, please', from: 'firstaid-omar', via: 'person', place: 'ped-gate', learn: ['safety-incident', 'safety-ppe'], roles: ['hse', 'project-manager'],
    when: { time: [450, 990] }, say: 'Quietly, please. A grinder got a speck in his eye. I rinsed it, but it is still red and it needs a doctor. His foreman asks me not to write it down. Everybody is counting days without an injury. He even offered to drive him.',
    ask: [{ t: 'What does the worker say?', say: 'He says it is nothing. He also says his rent is due. I think he is afraid.' }],
    options: [
      { t: 'He goes to the doctor now, and you write down everything.', best: true, say: 'Good. I already had the pen in my hand. I will tell him nobody loses a job over this.', fx: { safety: 3, team: 1 }, after: { in: 150, say: 'It was steel, in the cornea. One more day and it would have rusted. He can see. He asked me to thank you.', fx: { team: 2 } } },
      { t: 'To the doctor, yes, but we call it a check-up and not an injury.', say: 'Then I am writing one thing and he is telling the doctor another. I have done this for 20 years. That always comes out.', fx: { safety: -3 }, after: { day: 2, from: { name: 'Workers\u2019 compensation office', job: 'Claims', hat: '#22272b' }, say: 'We have a doctor\u2019s report from your site, but no injury report from you. Please explain that in writing.', fx: { safety: -2, cost: -2 } } },
      { t: 'If he says it is nothing, then it is nothing. It is his eye.', say: 'It is my first aid room. I am sending him to the doctor anyway, and I am writing down this conversation too.', fx: { safety: -4, team: -2 } }],
    miss: { say: 'Omar sent him to the doctor and wrote the report. He did not need your permission, only your support.', fx: { team: -1 } },
    why: 'A number that people protect stops measuring anything. Treat the person first, record what happened the same day, and tell the foreman why. A reported eye is a lesson. A hidden one is a claim.' },
];
