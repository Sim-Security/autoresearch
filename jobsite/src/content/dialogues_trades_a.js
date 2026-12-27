// The people who build the frame, close the walls, lift, move and clean. See dialogues_trades.js for how a person becomes a conversation.
//   hi: [first meeting, later, when the player owes an answer]
//   now, block, craft, tell: { q: what the player asks, a: the answer, more: [[follow-up question, answer], ...] }
//   need, back: { q, a, ask: [[what the player says, the reaction, 1 best | .5 half right | 0 wrong, { kpi changes }], ...] }
//   bark: lines said in passing. leave: how the player says goodbye. bye: the last word.
export const PEOPLE_A = {
  // ------------------------------------------------------------------ structure
  'form-luis': { // counts everything backwards from the pour. Polite, exact, dislikes the word nearly.
    learn: 'trade-formwork',
    hi: ['Good morning. Thursday, five o\'clock, two hundred and ten cubic metres. Everything I do until then is counted backwards from that.', 'You again. Good. Every hour people have fewer questions. That is how I know we are winning.', 'You have my list? We said two o\'clock.'],
    now: { q: 'What is left to do before the pour?', a: 'Close the last bays of the deck, brace the bulkhead, clean out. The bulkhead is the wooden end wall. It stops this pour, and the next one starts against it.', more: [
      ['What holds all of this up?', 'Shores under the deck, reshores on the floors below. Wet concrete carries nothing. It is cargo. For a few weeks the building has to carry it, and several floors share that work.'],
      ['Why do you count backwards?', 'Count forward and you always have time. Count backwards and you see the truth. Pour at five, lights at four, clean deck the night before, inspection before that. Then you notice it is already today.']] },
    need: { q: 'What do you need from me?', a: 'One list. Who still has work on my deck, what it is, and what time they are off it. I have had six calls today, and four of them said nearly.', ask: [
      ['One list by two o\'clock. Name, item and finish time on every line.', 'With times. Good. If somebody gives you no time, leave the box empty. An empty box I can chase. The word nearly I cannot.', 1, { team: 2, schedule: 1 }],
      ['I will tell everybody the deck closes tonight, so there is no excuse tomorrow.', 'They know. I told them. They all said yes and went for lunch. A deadline with no names on it is only noise.', .5, { team: -1 }],
      ['They know you need a clear deck. They will come and find you when they are finished.', 'No. They will come and find me on Thursday at half past four, with a drill. I have seen that film.', 0, { team: -1, schedule: -1 }]] },
    back: { q: 'I have your deck list.', a: 'Read it to me. Slowly, I am writing.', ask: [
      ['Sleeve S-02, one bay without chairs, and nine conduits bunched by the electrical room.', 'Three items, three trades, and you went and looked. Sleeve first. A missing sleeve means drilling through finished concrete later. For the other two I will go and stand next to somebody.', 1, { schedule: 2, quality: 1 }],
      ['Everybody says they will be done tonight. I spoke to all four crews and they sounded sure.', 'Everybody. Who is Everybody? I would like to hire him. Please go and look with your own eyes. A deck does not say nearly.', .5, { schedule: -1 }],
      ['Nothing is open. I looked from the stairs and the deck is clear from end to end.', 'Then who left a painted cross where a sleeve should be? You did not walk it. Walk it now, while it is wood. On Friday it is stone.', 0, { quality: -1 }]] },
    block: { q: 'What is in your way?', a: 'The sky. Everybody looks at the crane and wants the same morning. I need six form tables flown out of Level 5. Ana needs calm wind for glass. We cannot both have nine o\'clock.', more: [
      ['So who should get the crane?', 'Whoever stops more people by waiting. That is not always me, and I do not enjoy saying it. Bring me that reasoning and I give up my slot. Bring me "she asked first" and I do not.']] },
    craft: { q: 'How do I know a deck is ready?', a: 'Put your eye down at floor level and look along it. No light through the joints, because where light comes through, cement paste runs out. No sawdust. And every shore straight, tight, and standing on something solid.', more: [
      ['Is there a trick to checking shores?', 'Knock on them. A loaded post sounds short and dull. A loose one rings. At four in the morning I walk the row with a hammer and listen for the one that sings.']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'Come up here before the pour, not after it. Before, your question costs me a nail. After, it costs a scan, a diamond drill and two weeks of letters.' },
    bye: 'Mind the edge. And the time.',
    bark: ['Level, brace, clean. Then we talk about concrete.', 'Once the deck is closed, no more sleeves. Tell your friends.', 'Count it backwards. It never lies.'],
  },
  'rebar-kofi': { // patient, proud of neat work, thinks in spaces and handwriting
    learn: 'trade-rebar',
    hi: ['Good morning. Stay on the planks and you can ask me anything.', 'Come along the planks. I have a very straight row to show you.', 'You were going to tell me about the inspection.'],
    now: { q: 'What are you placing here?', a: 'The top mat. Steel goes where the concrete would pull apart. In the middle of a bay that is at the bottom. Over the columns it is at the top, so that is where most of it sits.', more: [
      ['What are the little chairs for?', 'They hold the top steel up. If it sinks by a few centimetres the slab loses a lot of strength, and afterwards nobody can see it. So I check it before the pour, and then I check who walked on it.'],
      ['Why does it take so long at the columns?', 'Everything meets there. Bars in two directions, bars coming up, extra steel around the head. The concrete still has to get through, and so does the vibrator. It is like packing a suitcase that has to breathe.']] },
    need: { q: 'What do you need from me?', a: 'One inspection, not three. Wes looks at the steel, Lena takes her pictures, the inspector may want to see it too. If they come one after another, my crew stands still three times.', ask: [
      ['Tomorrow at ten, everybody at once. I will walk it with you at eight first.', 'Eight o\'clock with you, so that ten o\'clock is boring. That is how I like an inspection. Boring.', 1, { quality: 1, team: 2 }],
      ['Can they come today? The earlier they look, the more time we have to fix things.', 'Today they would see two bays that are not tied. They write it down, they leave, and they come back. You would be crossing it off with a pencil.', 0, { schedule: -1 }],
      ['Text me when you are ready and I will find somebody who has time.', 'Somebody. At five in the afternoon, the day before a pour. All right, I will text you. I will also not sleep well.', .5, { team: -1 }]] },
    back: { q: 'About your inspection.', a: 'Tell me it is still ten o\'clock.', ask: [
      ['Lena at ten, Wes only at two. Keep two placers here for him.', 'That is an honest answer, and I can plan with it. I will keep my best two and a roll of tie wire. He always finds one bar. It makes him happy.', 1, { quality: 1, schedule: 1 }],
      ['Ten o\'clock. Wes has not answered yet, but he has come to every pour so far.', 'Always is not a time. If he comes at two, my people have gone home and nobody can move a bar for him. Call him. Not a message. A call.', .5, { schedule: -1 }],
      ['Wes is busy, but Lena photographs everything. She can look at it alone and send him the pictures.', 'Lena has a very good camera. But the engineer answers for the steel, not the camera. No signature, no truck on Thursday.', 0, { quality: -2 }]] },
    block: { q: 'What slows you down?', a: 'Everybody who has to pass through my steel. Sleeves, conduits, plates. They have the right. But they come when the mat is tied, then a bar has to move, and a bar that moves has to be asked for.', more: [
      ['Can you not just cut one bar?', 'I can. It takes four seconds. Then I have taken away something an engineer was counting on, and only you and I know it. So we mark it, and Wes tells us which extra bars go around the hole.']] },
    craft: { q: 'What does good rebar look like?', a: 'Like good handwriting. Same spacing, same angle, nothing squeezed in at the end. Where two bars overlap, that is a lap, and it has to be long enough to hand the load over. And clear space to every form.', more: [
      ['How do you check it so fast?', 'I do not count bars. I count spaces, twenty at a time, against a mark on my tape. Your eyes get bored of bars. But one wrong space jumps out at you.']] },
    tell: { q: 'What should a new coordinator learn first?', a: 'To kneel down. Standing up, you see a lot of steel. On your knees you see the chairs, the cover, the mud on the bars. Not many people from the office kneel. When you do, my crew notices.' },
    bye: 'Back along the planks, please.',
    bark: ['Cover first, then spacing, then beauty.', 'Nobody cuts a bar without asking Wes. Nobody.', 'Caps on the dowels. I like your ribs where they are.'],
  },
  'steel-jo': { // quick, dry, talks between two picks. Allergic to favours.
    learn: 'trade-structural-steel',
    hi: ['Eyes up. You\'ve got two minutes until the next pick.', 'Back for more? Stand next to me. I\'m watching the hook.', 'So. Did you shut that shortcut?'],
    now: { q: 'What goes up today?', a: 'Sequence 3. Columns, beams, then we plumb the bay, then we bolt it up for good. Every beam gets two bolts an end before the hook lets go. That\'s what holds it up there. Not hope.', more: [
      ['What does plumbing a frame mean?', 'Pulling it straight with cables until the survey says the columns are upright. You do that before the final bolts. After the final bolts you\'re having an argument with a few hundred tonnes.'],
      ['Why does every beam have a number?', 'Piece mark. Every beam has its own place and its own way round. Turn one end for end and it can still look fine, until the next beam doesn\'t fit. Read the mark, look at the plan, then lift.']] },
    need: { q: 'What do you need from us?', a: 'That shortcut shut. People walk under my bay to save a minute on the way to the gate. Every time, the hook stops, and five people in the air wait for one person on the ground.', ask: [
      ['A fence at both ends before your next pick, and a marked way round.', 'Both ends and a way round. Yes. Close a path without giving people another one and they just move my fence.', 1, { safety: 2, team: 1 }],
      ['I will email all the forepersons right now, with a photo, so nobody can say they did not know.', 'Great. The guy walking under my beam has both hands on a pipe. He isn\'t reading email.', .5, {}],
      ['More tape, in red this time and with a sign on it, so nobody can miss it.', 'They don\'t miss it. They duck. Tape is a suggestion. I need something you\'d have to climb.', 0, { safety: -1 }]] },
    back: { q: 'About that shortcut.', a: 'Better this morning. One plumber still came through, though. Perry. What did you do about it?', ask: [
      ['I walked the way round with him. A bundle of deck was blocking it. It is gone now.', 'So he wasn\'t careless, he was stuck. Nice work. I\'d have yelled at him, and I\'d have been wrong.', 1, { safety: 2, team: 1 }],
      ['I wrote him up and told his foreperson. He will not do it again.', 'He won\'t. The next one will, because whatever pushed Perry through here is still there. Did you ask him why?', .5, { team: -1 }],
      ['One person in a whole morning is not so bad. Last week it was one every ten minutes.', 'One\'s enough. Steel falls faster than you can shout. I\'ve been to a funeral for "only one", so don\'t give me the statistics.', 0, { safety: -2 }]] },
    block: { q: 'What slows you down?', a: 'Wind first, favours second. Somebody needs the crane for five minutes. Somebody\'s pallet is on my shake-out, where I lay the steel in the order it flies. Move one beam there and I\'ve lost the order.', more: [
      ['How much wind is too much?', 'Whatever the lift plan says for that piece, or sooner. Long light beam, small wind, big sail. When my connectors can\'t hold it with a hand on the tag line, we\'re done. I don\'t need a forecast for that.']] },
    craft: { q: 'How do I spot good bolting?', a: 'Look for marks. We snug the whole joint, draw a line across nut and steel, then turn the nut the rest of the way. If the line has moved, it was tightened. No line, and nobody can prove a thing.', more: [
      ['Any trick for getting a beam in?', 'Drift pin. A tapered steel pin you knock through both holes to pull them into line. Your finger never goes in a bolt hole, not even for a second. That\'s how you lose the finger.']] },
    tell: { q: 'What should I learn from you?', a: 'Anchor rods. My steel stands on rods somebody else cast in concrete. Survey them weeks before I arrive. Ten millimetres off, with a month to go, that\'s a drawing. On the day, that\'s a crane standing still.' },
    leave: 'Thanks. I will let you get back to the hook.', bye: 'Go. And not under the hook.',
    bark: ['Two bolts an end, then the hook goes home.', 'If it\'s not on the plan, it stays on the ground.', 'Gloves off the bolt holes. Pins, not fingers.'],
  },
  'civil-hank': { // slow, a story for everything, understates danger. Just saying.
    learn: 'trade-earthworks',
    hi: ['Morning. Stay back from the edge, a couple of metres or so. It looks solid. They all look solid.', 'Still here. So is the hole.', 'It rained on the west trench. We should have that talk.'],
    now: { q: 'How is the dig going?', a: 'Five metres down in the pit and trucking it out. And a trench by the west yard for the storm line. That\'s the pipe that takes the rainwater. It\'ll get plenty of practice.', more: [
      ['What keeps the sides from falling in?', 'Two ways. Where it\'s tight, steel piles with timber between them. The timber\'s called lagging. Where there\'s room, we cut a slope. Dirt stands up fine until the minute it doesn\'t. Never phones ahead.'],
      ['How do you know what is buried down there?', 'Locates. Somebody comes with a wand and paints where the pipes and cables ought to be. Then we dig the last bit by hand, because paint is an opinion. I\'ve found a gas line a good metre from the paint.']] },
    need: { q: 'What do you need from me?', a: 'That trench weeps after rain. Water comes out of the wall and brings the dirt along. My two are meant to be in there at seven. I\'d like somebody beside me who\'s allowed to say no.', ask: [
      ['I will be there at quarter to seven with Ife, and nobody goes in until we have all looked at it.', 'Quarter to. Bring boots. Thing about saying no is, it\'s cheap at quarter to seven and awful expensive at quarter past.', 1, { safety: 2, team: 1 }],
      ['You have done this for longer than I have been alive. I trust your call, whatever it is.', 'I do, and thank you. But I\'ve also got pipe to lay and a boss who counts metres. That\'s exactly when a fella shouldn\'t be deciding on his own.', .5, {}],
      ['Put a pump in tonight, so it is dry in the morning, and start at seven as planned.', 'A pump takes the water. Doesn\'t put back the dirt the water took. Half-right ideas worry me more than wrong ones.', 0, { safety: -1 }]] },
    back: { q: 'What does the west trench look like?', a: 'Wet line halfway up the wall. Crack along the top, a hand back from the edge. Pipe\'s sitting right there. Hour\'s work, maybe less.', ask: [
      ['Nobody goes in. Trench box down, water out, then we look at it again.', 'Steel walls, and you work between them. Takes an hour to set. I\'ve spent worse hours. I\'ll tell the boys it\'s a second coffee.', 1, { safety: 2 }],
      ['Leave it for an hour or two to dry out, and use the time for something else.', 'Dry on top, wet behind. A crack doesn\'t heal, it waits. Something has to change before anybody climbs down there, and the clock isn\'t it.', .5, {}],
      ['It is only an hour. One goes in, and the other one stays up top and watches the wall.', 'Watches what? A cubic metre of dirt weighs more than a car. The fella watching gets to make the phone call. That\'s all he gets to do.', 0, { safety: -3 }]] },
    block: { q: 'What is in your way?', a: 'Trucks. I can dig faster than I can haul. Bucket fills a truck in five minutes, then the truck\'s gone for an hour. And at half past seven Gate A is full of everybody else\'s deliveries.', more: [
      ['Would more trucks help?', 'Some. Then they queue on the street and the neighbours get my number. What\'d help is a gate that\'s mine until nine and yours after. Or the other way round. I\'m not proud.']] },
    craft: { q: 'What does a safe hole look like?', a: 'Dirt pile and machines well back from the rim. A ladder where people work today, not where they worked yesterday. And somebody trained looks at it every morning and after every rain, and writes it down.', more: [
      ['How do you read the soil?', 'Take a handful and squeeze. Falls apart, it\'s sandy, and it\'ll run on you. Makes a ribbon between your fingers, that\'s clay, and it stands there being polite until it cracks. Then I read the soils report anyway.']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'Photograph every pipe before it\'s covered, with a tape in the picture. Years from now somebody\'ll stand right here with a digger and ask what\'s under it. You\'ll be the one who knows. Just saying.' },
    bye: 'Go round by the ramp. And machines have it first.',
    bark: ['Dirt never phones ahead.', 'If you can\'t see the operator, he can\'t see you.', 'Spoil pile\'s too close. Shift it back. Just saying.'],
  },
  // ------------------------------------------------------------------ envelope
  'glaze-ana': { // honest about dates she no longer believes herself. Wry, careful.
    learn: 'trade-curtain-wall',
    hi: ['If you\'re here for a date, I have one. I\'ve had several. Come in, but stay this side of the line.', 'No, the plant hasn\'t called. Yes, I checked again.', 'I have news from the plant. Do you want to go first, or shall I?'],
    now: { q: 'What is your crew doing today?', a: 'Setting the last units on Level 3 and torquing anchors on 4. A unit is a finished piece of wall: frame, glass, seals. The factory builds it, we hang it, and it locks into its neighbour.', more: [
      ['Why is there no glass on Level 4 yet?', 'It\'s three weeks late. The coating line at the plant. My eleven people are ready, the anchors are ready, and I\'ve learned to write the word unfortunately in four different ways.'],
      ['Who else is waiting for it?', 'Tasha. She can\'t hang board in a floor that\'s open to the rain. So behind my glass stands her crew, and behind hers stands Dee. That\'s why a tarp around Level 4 is worth real money this month.']] },
    need: { q: 'What can I do for you?', a: 'Space for three trucks and calm mornings on the crane, from Tuesday the 13th. That\'s the date the plant gave me. I also told you the 28th, and the 5th. So you know what my dates are worth.', ask: [
      ['I will pencil in the 13th. A photo of the loaded truck turns it into ink.', 'That\'s fair. I\'d rather have pencil than a yes you don\'t believe. You\'ll get a photo of the truck, with the plant behind it.', 1, { schedule: 1, team: 2 }],
      ['Done. The 13th is yours, the whole morning.', 'Thank you. But if the truck isn\'t there, you\'ve kept the crane from Luis for nothing, and he\'ll remember whose glass it was. Ask me for proof first. Please.', .5, { schedule: -1 }],
      ['You have said this before. I will book it when I see glass, so nobody waits for nothing.', 'I have. You\'re right. But when the truck is at the gate and there\'s no hook and no space, it stands on the street. And it\'s your street.', 0, { team: -2 }]] },
    back: { q: 'What did the plant say?', a: 'Level 4 gets loaded on Thursday. Level 5 doesn\'t. They didn\'t call me, I called them. So we get half. What do you want to do with half?', ask: [
      ['Close Level 4 completely. Level 5 stays under tarps, and we tell Tasha and Grace today.', 'One floor properly closed can be heated, and then Tasha can board it. Let\'s tell them together. Bad news is easier with two people.', 1, { schedule: 2, team: 1 }],
      ['Spread it over both floors. Then the owner sees progress and both crews have something to do.', 'It would look wonderful from the street. And it would rain in on both floors. A wall with gaps isn\'t a wall. It\'s a decoration.', .5, { schedule: -1, quality: -1 }],
      ['Let us not tell anybody until we know more. There is no point in worrying people twice.', 'That\'s exactly what the plant did with me. You saw how much I enjoyed it.', 0, { team: -2 }]] },
    block: { q: 'What else is in your way?', a: 'The slab edge. My brackets have slots, so I can move in or out a little, but only a little. Where the concrete bulges more than that, somebody grinds or somebody redesigns. I want that survey before my brackets come.', more: [
      ['And the wind?', 'We stop at gusts of 30. A unit is a sail with sharp corners. On Monday everybody nods when I say it. On the day, at eleven o\'clock, somebody always asks me if I mean exactly 30.']] },
    craft: { q: 'What should I look at on a finished unit?', a: 'The bottom. A bit of water always gets into the frame. That\'s allowed. Then it has to find its way out through the small slots, the weep holes. Somebody tidy fills them with sealant, and now you own an aquarium.', more: [
      ['How do you find a leak?', 'Start the hose at the bottom and go up slowly, one joint at a time. If you start at the top, everything is wet and you\'ve learned nothing. It\'s boring and it works.']] },
    tell: { q: 'What should I learn about suppliers?', a: 'Ask which step it\'s at, not when it comes. "In two weeks" is a mood. "Glass coated, frames cut, waiting for gaskets" is a fact. And visit the factory once. Your order gets found much faster when you\'re standing there.' },
    bye: 'I\'ll call you. Hopefully before you call me.',
    bark: ['Glass on the cups. Nobody below, please.', 'Every anchor gets torqued, marked and logged.', 'Wind check. Thirty is thirty.'],
  },
  'fire-ola': { // deadpan, few words, fond of labels
    learn: 'trade-fireproofing',
    hi: ['Do not touch. It is wet. When people touch it, it is always wet.', 'Now it is dry. Still do not touch.', 'The signed bays. You were going to arrange that.'],
    now: { q: 'What are you spraying?', a: 'Fireproofing. Steel does not burn. It gets hot and goes soft, which is worse, because the building is standing on it. This keeps the steel cool for long enough that people get out.', more: [
      ['How thick does it have to be?', 'The drawing says how many hours. The tested design says how many millimetres that takes on this beam. I push a pin in and read it. People like it smooth. Fire does not care about smooth.'],
      ['And the red sealant in the walls?', 'Also me. That is firestopping. Every pipe through a fire wall is a small chimney. I close it again with a tested system and put a label on it. The label is half the work.']] },
    need: { q: 'What do you need from me?', a: 'An order. Clamps and hangers on the steel first, then me, then everybody else. If I spray first, somebody scrapes it off to fit a clamp, and I come back with a bucket. I have been the man with the bucket.', ask: [
      ['Ben finishes a bay and signs the column. You only spray signed bays.', 'A signature on a column. I can read that from the lift. You have saved me a bucket.', 1, { quality: 1, schedule: 1, team: 1 }],
      ['Start now, or we lose the week. If they scrape a bit off, they can patch it themselves.', 'They can. They do not. They say they will. Then there is a ceiling under it, and one day there is a fire above the ceiling.', 0, { quality: -2 }],
      ['Can both crews not work in the same bay? You start at one end and Ben at the other.', 'If they enjoy eating it. The spray drifts. It goes on their tools, in their lungs and all over Ana\'s new windows.', .5, { safety: -1 }]] },
    back: { q: 'How are the signed bays going?', a: 'Nine columns are signed. One signature is strange. On that beam there is a clamp missing. I can see it from here.', ask: [
      ['Skip that bay. I will look at it with Ben, and you go on with the next one.', 'Correct. One bay waits, the crew does not. And you are checking the beam, not the man. He will be less angry.', 1, { quality: 2 }],
      ['Stop everywhere until all nine are checked again. If one is wrong, the others may be too.', 'Eight are fine. You can see from the floor that they are fine. Stopping everything is what people do when they want to look careful.', .5, { schedule: -1 }],
      ['It is signed, so it is his responsibility now. Spray it, and we have it in writing.', 'Then the paper is right and the beam is wrong. I can also spray the paper, if you like.', 0, { quality: -2 }]] },
    block: { q: 'What is in your way?', a: 'Cold. Below about five degrees it does not set properly, so I need heat and closed walls. The glass is late. So I have tarps, heaters, and a weather forecast that I read like a letter from the bank.', more: [
      ['Would more heaters help?', 'If somebody feeds them at night. Last winter one ran out of fuel at three in the morning. The spray froze. It came off the beam like old porridge, and we did the floor again.']] },
    craft: { q: 'How do I check firestopping?', a: 'Label first: number, date, name, system. Then look at the hole. One pipe, even space around it, sealed the way the system says. If five different things go through one hole, ask me. There may be no tested answer.', more: [
      ['Any trick for inspections?', 'Three photographs of every hole. Empty, then with the wool inside, then sealed. Same angle, same number in the picture. An inspector who sees three pictures usually puts his knife away.']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'Count holes on the day they are made. Level 3 had sixty-four before anybody counted, so Lena counted. Now there is a list. It is a very boring list. I am fond of it.' },
    bye: 'Wash your hands.',
    bark: ['Mask on, or stay on the other side.', 'No label, no hole. I mean, no label, still a hole.', 'Who hung a wire on my beam?'],
  },
  'roof-abe': { // thirty-one years of roofs, expects water everywhere, quotes his nephew and his daughter
    learn: 'trade-waterproofing',
    hi: ['Thirty-one years I\'ve been keeping water out of buildings. Water\'s got more experience. What do you need?', 'Smell that? Rain by four.', 'You\'ve got my drawing? The one with all the holes?'],
    now: { q: 'What is your crew on today?', a: 'Air barrier on the north wall. It\'s a membrane that sticks to the sheathing and stops air and water. Laps go like shingles, upper over lower, so water can\'t get in behind. My roof comes in January.', more: [
      ['Why does air matter so much?', 'Warm air carries water. It sneaks out through a crack, meets a cold board and turns wet inside your wall, where nobody looks. In a hospital that\'s mould. And the other side of that wall is a patient.']] },
    need: { q: 'What do you need from me?', a: 'Tell me what still goes through that wall. Brackets, pipes, lights, all of it. Once it\'s covered, every new hole is a leak with somebody\'s name on it. I\'d like the names first.', ask: [
      ['One marked-up elevation by Thursday, with the holes of every trade. After that, a new hole needs your okay.', 'My okay. Nobody ever gave me that before. I\'d frame the drawing, but it\'s more use taped up on the scaffold.', 1, { quality: 2, team: 1 }],
      ['Cover it now. Whoever comes late patches his own hole.', 'With what, duct tape? A patch wants the right primer, a dry wall and somebody who cares. A fella with one bracket to hang has none of the three.', 0, { quality: -2 }],
      ['I will raise it at the next coordination meeting, when all the trades are at one table.', 'They\'ll all look at their boots. Nobody knows his holes by heart. Somebody has to go round with a drawing and ask each one.', .5, {}]] },
    back: { q: 'I have the elevation with the holes.', a: 'Fourteen marked. My nephew Leo counted nineteen things sticking out of that wall. One of us can\'t count, and Leo went round twice.', ask: [
      ['Then I missed five. Let us walk it and find out whose they are before you cover anything.', 'Good. Most folks tell me the drawing\'s right and the wall\'s mistaken. Bring a marker. And a coat.', 1, { quality: 2 }],
      ['Cover the wall and leave the five extra ones open until somebody comes to claim them.', 'Open\'s not a plan, it\'s a bird\'s nest. But at least you believe the wall. Find me five names and we\'ll do it once.', .5, {}],
      ['The drawing says fourteen, and it was checked by everybody. Go with fourteen.', 'And the other five? I cover them nice and smooth, and next month somebody cuts windows in my membrane looking for them.', 0, { quality: -2 }]] },
    block: { q: 'What is in your way?', a: 'Dew. The membrane wants a dry, clean wall that isn\'t too cold. A bit of frost at seven is enough to ruin it. So we start at ten, and the whole site thinks we sleep in.', more: [
      ['Can you warm the wall up?', 'Tarps and heat, one strip at a time. Works. Costs. What I can\'t do is stick it on and hope. It holds until the first windy night. Then it flaps, and then your phone rings.']] },
    craft: { q: 'How do I know it is stuck?', a: 'Pull a corner. Bits of the board should come off with it. We do a proper pull test as well, but the corner tells you plenty. And no wrinkles at the laps. A wrinkle is a small pipe.', more: [
      ['What is the old roofer\'s trick?', 'Be the drop. Stand where the water stands. Where do I run, where do I sit, where do I get in? People laugh. My daughter does it on her own house now.']] },
    tell: { q: 'What should a new coordinator know?', a: 'Don\'t sell me dry weather. Give me a date, tell me what has to happen before it, and phone me when it slips. Every leak I ever chased started with somebody in a hurry.' },
    bye: 'Take a jacket.',
    bark: ['Upper over lower. Like a shingle.', 'Rain by four. You\'ll see.', 'Who put a screw through my membrane?'],
  },
  // ------------------------------------------------------------------ lifting, hoist, access
  'crane-walt': { // radio voice, tea, sees everybody from above. Every word counted.
    learn: 'trade-crane-rigging',
    hi: ['Kettle\'s on. You know I can see the whole site from up there? Every nap.', 'Thought I saw your hat coming.', 'That list of yours. Something funny on it.'],
    now: { q: 'What is on the hook today?', a: 'Form tables for Luis, bundles for Kofi, whatever Ana can get up before the wind. In between I wait. Mostly waiting, this job. And then nobody may talk to me for three minutes.', more: [
      ['How do you lift what you cannot see?', 'Tess talks me down. Two metres. One metre. Half. Stop. If her voice stops, I stop. That\'s the whole agreement. Everything else is politeness.'],
      ['What does wind do up there?', 'More than at the gate. The load turns into a kite, and when I stop swinging the jib, the kite doesn\'t. I\'ve a gauge in the cab. The gauge outranks Ray.']] },
    need: { q: 'What do you need from us?', a: 'Tomorrow\'s list, today. In order, with weights. "About two tonnes" isn\'t a weight. It\'s a wish. And once it\'s written, nobody sneaks one in over the radio.', ask: [
      ['By three today: order, weight, from, to, who signals. Extras go through Ray, never over the radio.', 'Three o\'clock. I\'ll read it with my tea. You\'d be amazed how calm a crane gets when the paper\'s right.', 1, { schedule: 1, safety: 1, team: 1 }],
      ['They can call you on the radio when they need you. That keeps us flexible if something changes.', 'Flexible. That\'s eleven people shouting for a hook while I\'ve a bundle of steel in the air. No. One list. One voice.', 0, { safety: -1 }],
      ['You will get a list. Some of the weights may be a bit rough, but close enough to plan with.', 'Then leave those blank and I\'ll weigh them. A gap I can see. A rough number dressed up as a proper one, I can\'t.', .5, {}]] },
    back: { q: 'What is wrong with the list?', a: 'Skip of rubbish off Level 3. List says one point one tonnes. I took the slack, and the load cell says two point six. It\'s a hand off the floor. What do you want?', ask: [
      ['Set it back down and find out what is in it before it flies.', 'Down she goes. Wet plaster, I\'d bet. The crane could have taken it. The slings were picked for one point one, and they\'re the bit that breaks.', 1, { safety: 2 }],
      ['Is it inside your load chart? Then carry on.', 'Inside the chart, yes. Not inside the slings. A crane is only as strong as the bit you forgot to ask about.', 0, { safety: -2 }],
      ['Take it up very slowly and keep everybody away from underneath until it has landed.', 'Slowly doesn\'t make it lighter. And keep them away where? I can count forty hats from here.', 0, { safety: -2 }]] },
    block: { q: 'What gets in your way?', a: 'Everybody\'s first pick at seven. I\'ve one hook. Concrete, forms, steel, glass, all booked for the same hour by people who each think the others know. And at eleven it starts to blow.', more: [
      ['What would you do about it?', 'Night before, ten minutes, everybody round one board. Sails first, before the wind. Anything that fits in the hoist goes in the hoist. Half my picks never needed a crane.']] },
    craft: { q: 'What does a good lift look like?', a: 'Dull. Load comes up a hand and stops. Everybody looks at the slings. Then up, over, down, and nobody underneath looking at a phone. If people are filming it, it isn\'t a good lift.', more: [
      ['How do you stop a load swinging?', 'Follow it. Load swings out, I run the trolley out over the top of it, and it hangs still. Chase it, don\'t fight it. Took me a year to learn. Works on grandchildren too.']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'Come up once. Forty-six metres of ladder. You\'ll see which corner people really use, where the trucks get stuck, who looks up. You\'ll never draw a site plan the same way again.' },
    leave: 'Thanks, Walt.', bye: 'Right. Tea\'s cold. Back on the hook.',
    bark: ['One list. One voice.', 'I can see you from up there, you know.', 'If you can read this, you\'re standing too close to my mast.'],
  },
  'rig-tess': { // crisp, tests people, hates the words "just quickly"
    learn: 'trade-crane-rigging',
    hi: ['Stay outside the red box. Right there is perfect. What do you need?', 'Same spot. You learn fast.', 'Before we talk, a quick test. You owe me one.'],
    now: { q: 'What are you landing?', a: 'Rebar, then form tables. Somebody hooks up down there, I land them up here, and in between I\'m Walt\'s eyes. He can\'t see this corner at all. That\'s called a blind pick.', more: [
      ['What does the red box mean?', 'Landing zone. The load comes down and people stay out. Not at the edge of it. Out. A sling that breaks doesn\'t just fall. It whips.'],
      ['What is the rope on the load for?', 'Tag line. It keeps a long load from spinning. You hold it. You never wrap it round your hand. If the load wants to go, let the rope go. Ropes are cheap.']] },
    need: { q: 'What can I do for you?', a: 'Three people waved at Walt this morning. One of them was saying hello. I need everybody up here to know there\'s one signal person, and it\'s me.', ask: [
      ['Show the signals at tomorrow\'s briefing, and I will say it with you: one person signals, anybody can stop.', 'Anybody can stop. You remembered the second half. Most people only tell them to keep their hands down, and then nobody dares to give the stop.', 1, { safety: 2, team: 1 }],
      ['If somebody knows the right signal and has a better view than you, what is the harm?', 'That two right signals from two people make one wrong one. He shows left, I show down, and Walt has half a second to choose.', 0, { safety: -2 }],
      ['I will ask the forepersons to pass it on to their crews before the pour.', 'By Thursday that\'ll be "Tess doesn\'t like waving". They need to see my hands, once. It takes five minutes.', .5, {}]] },
    back: { q: 'Go on, test me.', a: 'Blind pick. I\'m on the radio. Down, two metres, one metre. Then nothing. No voice at all. What does Walt do?', ask: [
      ['He stops, and holds it until he hears you again.', 'Right. Silence is a signal. Say it like that to the new people, word for word, and you can land something with me next week.', 1, { safety: 1, team: 1 }],
      ['He finishes the last metre, very slowly. The load is almost down, and hanging there is worse.', 'Onto who? Maybe I went quiet because somebody just walked under it. No voice, no movement.', 0, { safety: -1 }],
      ['He looks for somebody else up there who is signalling, and goes on with them.', 'It\'s a blind pick. There\'s nobody he can see. He stops. It\'s always the boring answer.', 0, {}]] },
    block: { q: 'What gets in your way?', a: 'Loads that arrive without thinking. Pipe on a pallet with two turns of shrink wrap. Looks tidy on a truck, slides apart at twenty metres. I send it back down, and then I\'m the difficult one.', more: [
      ['Are you difficult?', 'Very. Ask Walt how many loads we\'ve dropped together. Then ask him if I\'m difficult.']] },
    craft: { q: 'What do you check before a pick?', a: 'Weight known. Sling tag readable, no cuts. Hook closed and over the middle. Nobody under the path, and a flat place at the end of it. Then up a hand, stop, and look again.', more: [
      ['Why does the sling angle matter?', 'The flatter the slings, the harder they pull. Hanging straight, two legs share the load. Spread them wide enough and each leg pulls as hard as the whole load. So I use longer slings. Costs nothing.']] },
    tell: { q: 'What should I remember from you?', a: 'When you want to say "just quickly", close your mouth and count to three. I\'ve filled in forms about "just quickly". And learn the stop signal. The others you can look up. That one you need in your sleep.' },
    bye: 'Back the way you came. Eyes up.',
    bark: ['Load coming. Out of the box, please.', 'One signal person. That\'s me.', 'Arm out, palm down, swinging: stop. Anybody can do it.'],
  },
  'scaf-manu': { // runs the hoist like a bus line, knows every name, counts braces
    learn: 'trade-scaffold',
    hi: ['{name}, right? I write names down. It\'s easier to ask people to move their pipe when you know their dog\'s name.', '{name}! Car\'s on three, back in a minute.', 'There you are, {name}. The north scaffold, remember?'],
    now: { q: 'What is on your list today?', a: 'Two jobs. I run the hoist, that\'s the big lift on the south face, and I look after the scaffold. Until eight I\'m a bus driver. After that I\'m the guy who counts braces.', more: [
      ['When is the hoist busy?', 'Half past six to eight it\'s people only. Then material, booked. Then lunch. Then at half past three everybody wants down. If your pallet isn\'t booked, it gets a long look at the gate.'],
      ['What does the tag on a scaffold tell me?', 'That somebody trained has checked it, and when. People read the colour and forget the date. No tag, old date, red tag: stay off, even if it looks fine. Even if you\'re Ray.']] },
    need: { q: 'What do you need from me?', a: 'The north scaffold. My plan says it comes down on Friday. I told Lou from the membrane crew and she laughed. So who still needs it, {name}, and until when?', ask: [
      ['Leave it up. I will ask each crew for their last day on it, and you get one date tomorrow.', 'One date. Beautiful. Do you know what it costs to take it down and build it again? More than your coffee budget. More than mine, even.', 1, { schedule: 1, cost: 1, team: 1 }],
      ['Friday is the plan, and everybody has seen it. Take it down, every extra week costs rent.', 'Rent is small. Building it twice is two crews for most of a week, with Lou standing there holding a roll of membrane. Plans get old, {name}.', 0, { cost: -1, schedule: -1 }],
      ['Can you take down the half nobody is using? Then we save something at least.', 'Maybe! But that half helps to hold up the other half. The engineer has to look at the ties first. Good thinking, just not by Friday.', .5, {}]] },
    back: { q: 'About the north scaffold.', a: 'Tell me. Who is the last one on it?', ask: [
      ['Abe\'s crew until the 23rd, then Ana\'s top anchors until the 28th.', 'Then it comes down on the 29th, and I tag it every week until then. You just made five people\'s month easier, and only one of them will ever know. Me.', 1, { schedule: 2, team: 1 }],
      ['Everybody I asked thinks about two more weeks.', 'Everybody also thought it was Friday. Get me a name next to a date, and then it\'s a plan.', .5, {}],
      ['Can you ask them yourself when you see them? You are up there every day anyway.', 'I did ask. That\'s how we got here. To me they say "a while". To you they\'ll say a date. You\'ve got the white hat.', 0, { team: -1 }]] },
    block: { q: 'What makes your day hard?', a: 'Borrowed braces. Somebody can\'t get a duct through, so one diagonal comes out, just for a minute. The scaffold still stands. Then it gets loaded, and it doesn\'t. I count braces the way other people count change.', more: [
      ['What do you do when you catch somebody?', 'First I get them down. Then I ask what they were trying to get through, and I build them a proper gap. Twenty minutes. If I only shout, next time they put it back before I look, and they put it back wrong.']] },
    craft: { q: 'How do I recognise a good scaffold?', a: 'Look down first. Base plates on solid boards, not on mud, not on bricks. Then ties into the building, full planks, guardrails, toe boards so nothing rolls off, a ladder on the inside. Then read the tag.', more: [
      ['Any trick for the hoist?', 'Load it backwards. What comes off first goes in last. And tape the floor number on every pallet. Sounds silly. Saves me an hour a day of "is this one yours?"']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'Book early, say sorry fast, learn names. I mean it. When the hoist breaks down, and it will, people help the ones they know. That isn\'t written in any manual.' },
    bye: 'Say hi to Omar at the gate!',
    bark: ['Gate shut? Then we go.', 'Read the tag, then the date.', 'What floor, my friend?'],
  },
  // ------------------------------------------------------------------ labour
  'lab-queenie': { // runs the invisible half of the job. Sharp, funny, knows who is behind before the computer does.
    learn: 'trade-labour',
    hi: ['Hold on, I\'m closing this lid. Test cylinders. They\'re fussier than babies.', 'You wiped your boots. I noticed.', 'So? Did you talk to him about that corridor?'],
    now: { q: 'What does your crew do all day?', a: 'Everything nobody has in their price. Clear corridors, switch bins, chase water, mind these cylinders. When I\'m off sick, this place finds out in about three hours what I do.', more: [
      ['Why do the cylinders need a box?', 'They\'re samples from the pour. The lab crushes them, and that number says when Luis can strip his forms. Let them freeze one night and you get a bad number for good concrete. Then everybody waits for my little box.']] },
    need: { q: 'What do you need from me?', a: 'Backup. I ask a foreperson to clear a corridor and I get "yeah, yeah". Then a stretcher can\'t get through on the one day we need it. When I say it, I need you to have said it too.', ask: [
      ['Show me the worst one, and we go to that foreperson together, now.', 'Now? I like now. Level 4, south side. Watch this: with you standing next to me, he\'ll find two free people in about four minutes.', 1, { safety: 1, team: 2 }],
      ['Clear it with your crew, write down the hours, and I will charge it to them.', 'I\'ve got four people. And that bill shows up in two months, so nobody learns a thing. They just think it\'s my job. Sometimes, yes. Not first.', .5, {}],
      ['I will put up signs in the corridors, with a phone number and a photo of a stretcher.', 'There is a sign. There\'s a pallet leaning on it.', 0, { safety: -1 }]] },
    back: { q: 'About that corridor.', a: 'He cleared it. Lovely. This morning there\'s two bundles of pipe in it again. Different company, same corridor. What now?', ask: [
      ['Give the corridor an owner. A different foreperson every week, with the name on the board.', 'So then it\'s Ben\'s problem when Pete does it, and they\'ll sort it out faster than you or me. That\'s sneaky. I approve.', 1, { safety: 2, team: 1 }],
      ['Go back and ask them again, friendly but firm. They listened the first time.', 'And tomorrow again? I\'m not married to these people. Fix the reason, not the bundle.', .5, {}],
      ['Put it all outside in the rain. They will only do that to you once.', 'Oh, I\'ve thought about it. I\'ve thought about it a lot. Then the pipe\'s rusty, they send us the bill, and they\'d be right.', 0, { cost: -1, team: -1 }]] },
    block: { q: 'What is in your way?', a: 'The hoist. I\'ve got full bins going down and everybody\'s got material going up. When the bins are full, people start piling garbage in the stairs. And the stairs are how you all get out.', more: [
      ['So when do the bins go down?', 'After the crews are gone, if Manu\'s in a good mood. I bring him doughnuts on Mondays. That\'s not a bribe. That\'s logistics.']] },
    craft: { q: 'How do you judge a floor?', a: 'Three things. Can I push a cart through without stopping? Are the cords up off the floor? And is there a bin where the mess gets made? People aren\'t lazy. They just won\'t walk forty metres with an offcut.', more: [
      ['What do you know that nobody else does?', 'Who\'s behind. Look in the bins. Lots of offcuts: they\'re measuring wrong, or the drawing changed. No garbage at all: they\'re not working. I know who\'s late before Grace\'s computer does.']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'Learn the name of the person with the broom in your first week. I\'m not being soft. We\'re on every floor every day. Want to know where the leak is, or who hit that door? Ask us.' },
    bye: 'Lift your feet.',
    bark: ['I swept that. Just so you know.', 'Bin\'s right there. Right there.', 'If it\'s on the floor, it\'s mine. Don\'t make it mine.'],
  },
};
