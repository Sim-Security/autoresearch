// The people who fill the building: walls, air, water, gas, power, finishes and equipment. Same shape as dialogues_trades_a.js.
export const PEOPLE_B = {
  // ------------------------------------------------------------------ interiors
  'dry-tasha': { // fast, thinks in rooms per day, always bargaining
    learn: 'trade-drywall',
    hi: ['Talk fast, I\'ve got six rooms to look at. What is it?', 'You\'re back. Which room?', 'My signatures. Tell me you\'ve got my signatures.'],
    now: { q: 'What is your crew doing?', a: 'Everything between a chalk line and a painted wall. Studs over there, board behind that, mud behind that. The crew walks through the floor, a room at a time. When it flows it\'s beautiful. Ask me if it flows.', more: [
      ['Does it flow?', 'Two days out of five. On day three a pipe isn\'t tested, so I jump a room. Then the taper\'s got nothing to tape, so he jumps too. One missing pipe, and eleven people are walking around with ladders.'],
      ['What is takt?', 'One crew, one room, one day, then everybody moves on, like wagons on a train. Nobody works faster. It\'s just the same every day, and that\'s what makes it fast.']] },
    need: { q: 'What do you need from me?', a: 'Signed walls. I can\'t close a wall until somebody\'s looked inside it. Give me three signed rooms a day and I board three rooms a day. Give me twelve on Friday and I stand around until Friday.', ask: [
      ['Three rooms a day, in your order. Carl and Lena start walking at eight.', 'In MY order. You actually listened. People always sign the rooms that are easy for them. Okay. I\'ll even stop texting you at six in the morning.', 1, { schedule: 2, team: 1 }],
      ['Board what looks ready. We photograph every wall first and get the signatures afterwards.', 'Did that once. There was no backing for the grab bars behind three walls. Guess who cut them open. Guess who paid. Guess who got yelled at. Same person.', 0, { quality: -2 }],
      ['You get the whole floor signed on Friday, in one go, so you can board without stopping.', 'Sounds generous. It\'s four days of my people sweeping. One big batch is nice for whoever holds the pen. I need a little bit, every day.', .5, { schedule: -1 }]] },
    back: { q: 'About your signed rooms.', a: 'Carl failed one this morning. No backing where the grab bar goes. My board\'s standing outside that door right now. So what do I do with my day?', ask: [
      ['Go on to the next signed room. The backing goes in today and Carl looks again tomorrow.', 'One room, one day late, and nobody standing around. That I can sell to my crew. And I\'m checking the other bathrooms before he does.', 1, { schedule: 2, quality: 1 }],
      ['Board it and mark the spot. We can open up one small piece for the backing later.', 'Later. After mud, paint and a mirror. Do you know what "later" sounds like to a drywaller? It sounds like overtime.', 0, { quality: -2 }],
      ['Wait for it. It is only a few hours, and your crew stays together in one place.', 'Eleven people, together, watching one piece of plywood. Cosy. No. Give me a signed room. Any signed room.', .5, { schedule: -1 }]] },
    block: { q: 'What is in your way?', a: 'Weather, and I work indoors. Where the glass is missing there\'s no heat, so mud doesn\'t dry, so nobody paints. And board that got wet is garbage. You can\'t dry it and be friends again.', more: [
      ['What can we do until the glass comes?', 'Close the openings with something. Framed plastic, tarps, I don\'t care if it\'s pink. But do it properly. A tarp that flaps open on the first windy night costs me a pallet of board.']] },
    craft: { q: 'What makes a good wall?', a: 'The part you never see. Studs on the line, backing where something heavy will hang, and a gap at the top so the slab can sag a little without squashing it. No gap, and it cracks, and they call me.', more: [
      ['How do you find mistakes so fast?', 'Flashlight flat against the board. Every bump throws a shadow. And before we board I lean on the frame. If it squeaks now, it\'ll squeak for fifty years next to somebody who\'s trying to sleep.']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'Be here at quarter to seven. Not to check on me. That\'s when I decide who goes where, and if you know something that changes my day, I need it then. At nine it isn\'t information any more. It\'s an excuse.' },
    leave: 'Got it. Go look at your rooms.', bye: 'Shut the door behind you. Dust.',
    bark: ['Is it signed? Then it gets board.', 'Backing first. I\'m not opening that wall twice.', 'One room a day. Every day. That\'s the whole trick.'],
  },
  'paint-dee': { // sees light, not walls. Keeps a public tally of dents.
    learn: 'trade-painting',
    hi: ['Don\'t touch the wall. Show me your hands. Okay. Hi.', 'Hands? Good. You\'re learning.', 'So who\'s got my lights?'],
    now: { q: 'Which coat is this?', a: 'First finish coat. It goes prime, sand, first, second. And in between touch-ups, because people drive carts. I count the dents. I\'m at forty-two on this floor, and it\'s Tuesday.', more: [
      ['Why paint before the ceiling is closed?', 'First coat before, last coat after. Do it all at the end and I\'m painting around a floor I\'m not allowed to drip on. Do it all at the start and everybody leaves me a handprint.'],
      ['What do painters call a holiday?', 'A spot the roller missed. Sounds nice, doesn\'t it? You can\'t see it from the front. Stand beside the wall, look along it, and there it is. There\'s one on this floor. Let\'s see if you beat Lena to it.']] },
    need: { q: 'What do you need from me?', a: 'Light. The real ones, the ones that stay. Under a string of bulbs every wall looks gorgeous. Then somebody switches on the proper lights and it looks like the moon. When do I get them?', ask: [
      ['North side from Thursday. Until then only prime and first coat.', 'Then I see what the patient sees. Deal. You\'ve just saved me painting every room twice, and swearing in front of the owner.', 1, { quality: 2, schedule: 1 }],
      ['Paint it now, so the floor crew can start, and touch it up once the lights are on.', 'Touching up a whole wall is called painting. And you\'ll see every patch, because the old paint has dried to a different shine. You\'d be buying this floor twice.', 0, { cost: -1, quality: -1 }],
      ['I can get you two strong work lights today, so you do not have to wait for anybody.', 'I\'ll take them. Held sideways they show me the bumps. But how that long wall looks from the door, only the real ones will tell me.', .5, {}]] },
    back: { q: 'How are the new lights?', a: 'On, north side. And now everybody can see forty-two dents. Not mine. Carts, ladders, one very particular toolbox. Who fixes that, and who pays?', ask: [
      ['First we protect the corners and set one cart route. Then we photograph every dent.', 'Stop it first, then count it. If you only count, I\'m at eighty by Friday. And tell them the tally\'s on the wall. People hate being on my wall.', 1, { quality: 1, cost: 1 }],
      ['Touch-ups are part of every painting price.', 'A few are, sure. Not the ones shaped like a pallet jack. If I swallow forty-two now, I\'ll swallow four hundred by spring, and my next price will have dents in it too.', 0, { team: -2 }],
      ['Fix everything once, at the very end, when nobody drives a cart through here any more.', 'Fixing it late is smart. But in spring nobody remembers whose toolbox it was. Photo now, paint later.', .5, {}]] },
    block: { q: 'What is in your way?', a: 'Dust, and people who open a door because it\'s closed. Somebody sands next door and I\'ve got sandpaper for a wall. I need a room that\'s empty, clean, and mine until tomorrow morning.', more: [
      ['How do I give you a room like that?', 'Write it on the door: name, from when, until when. Then the hard part. When somebody says "I only need five minutes in there", you say no. Not me. I\'ve got a roller in my hand.']] },
    craft: { q: 'How do I judge a painted wall?', a: 'Never from the front. Stand at one end and look along it. Then corners, round the switches, above the door, low down by the floor. The middle is always fine. Nobody messes up the middle.', more: [
      ['What is a wet edge?', 'You never stop halfway across a wall. Where the edge dries, you get a line for ever. So I count my people before I count my litres. Two painters for a long wall, or we don\'t start it.']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'Everything that went wrong before me shows up on my wall. Crooked stud, bad joint, one screw too deep. So come and look when Tasha\'s done and before I start. After that, everybody says it\'s the paint.' },
    bye: 'Elbows in on your way out.',
    bark: ['Hands off the wall. I can see you thinking about it.', 'Forty-two dents. I\'m keeping score.', 'Look along it, not at it.'],
  },
  'floor-ivan': { // taught chemistry for eleven years. Treats every floor as an experiment.
    learn: 'trade-flooring',
    hi: ['Walk on the paper, please. Under the paper is an experiment.', 'Ah, my best student. On the paper, please.', 'You promised me dry air. Shall we look at the number?'],
    now: { q: 'What are you doing there?', a: 'Welding the floor. At the joint I cut a small groove, melt a vinyl thread into it and trim it flat. Then there is no joint, and nothing can live in it. I taught chemistry for eleven years. This is chemistry on your knees.', more: [
      ['Why does the floor run up the wall?', 'So that there is no corner. Dirt loves a corner. The sheet bends and goes up the wall about a hand high. That is a cove base. Now a mop can reach everything, and in an operating room it must.']] },
    need: { q: 'What do you need from me?', a: 'Patience. A slab breathes water out for months, and my glue does not like that. The maker allows eighty-five per cent humidity inside the concrete. I measure ninety-one. The schedule says Monday.', ask: [
      ['Then it is not Monday. Heat, dry air, and a new test in a week.', 'Excellent. You changed the experiment, not the result. Most people ask me to measure again until they like the number.', 1, { quality: 2 }],
      ['Could you test another spot? Maybe you were unlucky and hit the one wet corner.', 'I can. If I look long enough I will find you a lovely number. But the floor does not stick to my best number. It sticks to the whole slab.', 0, { quality: -1 }],
      ['It feels dry to me. Put it down on Monday, and we will keep an eye on it.', 'Your hand feels the top millimetre. The water waits underneath. You will be watching bubbles, in about a year, under beds with people in them.', 0, { quality: -2 }]] },
    back: { q: 'What does the test say now?', a: 'Eighty-eight. It is falling, very nicely. It is also not eighty-five. Noor was here. She walked around the number three times.', ask: [
      ['Start in the rooms that passed. For this one I will price a barrier coat against one more week.', 'A real choice, with both prices on the table. That is not a compromise, that is planning. Noor will pretend to be annoyed.', 1, { schedule: 1, quality: 2 }],
      ['It is only three per cent over, and it is still falling. By the time we open it is fine.', 'It is a limit, not a wish. If it bubbles, the maker asks for one paper: my test sheet. It says eighty-eight, with my signature under it.', 0, { quality: -2 }],
      ['Wait until every room is at eighty-five, and then do the whole floor in one go.', 'Safe, and a little lazy. The north rooms passed on Friday. Why should they wait for their slow brother?', .5, { schedule: -1 }]] },
    block: { q: 'What is in your way?', a: 'Feet. I need the room empty and warm for two days, and then the glue needs its sleep. And the same hour I finish, somebody must protect it, because the first thing people do on a new floor is turn a lift around.', more: [
      ['What protects a floor properly?', 'Clean it first, or you press the grit into it. Then hard board where anything rolls, taped to itself and never to my floor. Paper is good against paint. Against a wheel, paper is a prayer.']] },
    craft: { q: 'How do I check a floor?', a: 'Get down low and look across it, towards the light. No bubbles, no waves. Then the fingernail. Run it over a weld. If your nail can find the joint, the dirt can find it too.', more: [
      ['What is your trick against bubbles?', 'The clock. Glue has an open time. Lay the sheet too early and gas is trapped under it. Too late, and it does not hold. I write the minute on the floor where I start. People laugh. My floors stay flat.']] },
    tell: { q: 'What should a new coordinator know?', a: 'Do not ask me if the slab is dry. Ask for the test: where, when, which method, which number. It works for every trade. An opinion plus a date and a number is a fact, and with a fact you can argue politely.' },
    leave: 'Thank you, professor.', bye: 'On the paper. Thank you.',
    bark: ['On the paper, please.', 'Ninety-one per cent. The slab is still drinking.', 'Glue has a clock. So do I.'],
  },
  'mill-saoirse': { // cabinets, doors, ceilings. Walls are people to her, and not very honest ones.
    learn: 'trade-millwork',
    hi: ['Meet this wall. It believes it\'s straight. We\'re in discussions.', 'The wall says hello. It\'s still wrong.', 'Have you got my measurements, or am I still drawing in the dark?'],
    now: { q: 'What are you fitting?', a: 'Nurse station cabinets. The shop makes them perfectly square, and this building has never met a right angle. So I scribe them. I draw the wall\'s wobble onto the edge of the cabinet, and then I cut along the wobble.', more: [
      ['What is a shop drawing?', 'My version of the architect\'s idea, with every screw in it. Tomas draws a lovely counter. I draw how it\'s built, how it gets through the door and where the pipe goes. He reviews it, then the shop cuts. Not before.'],
      ['Are the doors yours too?', 'They are. Every door has a small family: hinges, closer, lock, a wire if it opens with a card. That\'s a hardware set. Forget one relative and the door just hangs there like a picture.']] },
    need: { q: 'What do you need from me?', a: 'A decision. This countertop takes five weeks to make. I can order it today from the drawing, or on Friday from the real wall, once the board\'s on. Everybody\'s shouting at me to order today.', ask: [
      ['Friday, from the real wall. I will look for the three days somewhere else.', 'You look for my three days. I\'m writing that on the wall, in pencil, on the bit that gets covered. Friday it is.', 1, { quality: 1, team: 1 }],
      ['Today, from the drawing. Five weeks is five weeks.', 'It is. And then five more, when it\'s twelve millimetres too long with a sink already cut in it. That\'s ten. I can do sums, I\'m a carpenter.', 0, { cost: -2, schedule: -1 }],
      ['Order it today, twenty millimetres too long, and trim it on site. Then we lose nothing.', 'If it were wood, I\'d hug you. It\'s solid surface with a sink hole and a polished edge. I can take a hair off the back. I can\'t take a slice off the end.', .5, {}]] },
    back: { q: 'I have your measurements.', a: 'Go on. And is that wall finished, or is it finished finished?', ask: [
      ['The wall is final. In three places I get 3,612, 3,609 and 3,615.', 'Three places, three different numbers. That\'s how I know you really did it. I\'ll build to the small one and fill the rest with charm. And caulk.', 1, { quality: 2 }],
      ['It is 3,600 millimetres, exactly the same as on the drawing. So you can go ahead.', 'To the millimetre? Nobody has ever measured a wall and got the drawing. You read that off the sheet, didn\'t you.', 0, { quality: -1, team: -1 }],
      ['About 3,600. The board goes on tomorrow, but that will not change much.', 'So tomorrow it\'ll be two boards narrower. Come back when it\'s stopped shrinking.', .5, {}]] },
    block: { q: 'What is in your way?', a: 'Being on time. My cabinets were finished the week the schedule asked for them. The rooms weren\'t. So they\'re in a cold container getting damp, and damp wood moves. If the date slips, please tell the cabinet.', more: [
      ['What does wood need before it is fitted?', 'The same as you. Normal room air, and a few days to settle in. Fit it straight from the cold and in January the doors won\'t close. And then it\'s "Saoirse, your doors".']] },
    craft: { q: 'How do I check millwork?', a: 'Open everything at once. Do the drawers hit each other? Can you reach the shutoff under the sink? Then sit where a wheelchair would and see if your knees fit. Nobody ever checks the knees.', more: [
      ['What do you do with a really crooked wall?', 'If I can\'t hide a gap, I make it even. Same width all the way along, and it looks as if the architect wanted it. Half this trade is making a mistake look deliberate. The other half is not making it.']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'Learn to say "I don\'t know, I\'ll find out by four". And then four o\'clock has to come. I\'ve forgiven plenty of wrong answers. I\'ve never forgiven anybody for hiding behind a column until Friday.' },
    bye: 'Mind the wall. It\'s sensitive.',
    bark: ['Measure the wall, not the drawing.', 'That door closes. Listen. Click. That\'s money.', 'It\'s not a gap. It\'s a shadow line.'],
  },
  // ------------------------------------------------------------------ mechanical
  'hvac-ben': { // grumbles, means well, wants a no more than a maybe
    learn: 'trade-hvac',
    hi: ['Are you the one with the answer on 0412? No? Stay anyway. Somebody should hear this.', 'Any news? I can see it on your face. Fine.', 'So what are we doing about that filter?'],
    now: { q: 'What are you working on?', a: 'The air for these operating rooms. Clean air comes straight down over the table through HEPA filters. They catch nearly everything, so they go in last, when the dust is gone. Somebody unwrapped one early. I\'m not calm about it.', more: [
      ['Why does big duct go in first?', 'Because it can\'t bend. A wire goes round a corner. A duct the size of a fridge doesn\'t. So I want an empty ceiling. Put me last and I\'m taking everybody else\'s work down again.'],
      ['What is RFI-0412 about?', 'Level 4 corridor. My main duct, Rosa\'s drain and Sunny\'s tray want the same space. The drain has to slope, so it won\'t move. Nine days I\'ve been asking what shape my duct should be.']] },
    need: { q: 'What do you need from me?', a: 'Clean rooms that stay clean. My duct is open and a guy down the hall is cutting board. Every bit of dust that gets in now comes out later, over somebody who\'s lying there cut open.', ask: [
      ['The cutting moves out today, and whoever opens a duct caps it.', 'Caps. You said caps. Most people say "we\'ll clean it after". Clean it how? It\'s sixty metres of metal box with corners in it. Thank you.', 1, { quality: 2, team: 1 }],
      ['We clean the duct and change the filters at the end, when all the dust is over anyway.', 'At the end there are finished ceilings under it. And no filter fixes a duct full of rubbish. I\'ve found sandwiches in there, you know.', 0, { quality: -1, cost: -1 }],
      ['I will have the room swept twice a day, and somebody signs for it every time.', 'Dry sweeping? That takes it off the floor and puts it in my duct. A vacuum with a proper filter, fine. But somebody has to stop making the dust.', .5, {}]] },
    back: { q: 'About the opened filter.', a: 'It sat in the dust for three days. The kid who opened it says nobody told him. So what do we do with the filter, and what do we do with the kid?', ask: [
      ['The filter is scrap. The other boxes stay in the container, and the kid helps you fit the next ones.', 'He\'ll remember that longer than any fine. I opened one myself in my second year. You didn\'t hear that from me.', 1, { quality: 1, team: 2 }],
      ['Vacuum it carefully and use it. It looks fine, and a new one takes weeks.', 'It looks fine. What it catches is too small to see, so what\'s wrong with it is too small to see. And at the end somebody tests every single one. With Anya watching.', 0, { quality: -2 }],
      ['His company pays for a new one. That way they will explain the rules to him themselves.', 'You can do that. It\'s my company, so I\'d get the letter. Fair enough. But the next box gets opened early too, because you fixed the bill and not the boxes.', .5, {}]] },
    block: { q: 'What is in your way?', a: 'Soon. Everybody tells me soon. I can\'t cut sheet metal to soon. Tell me no, tell me Friday, tell me you forgot. All of those I can plan around.', more: [
      ['Why not just build it your way?', 'Because then it\'s my duct, my money and my fault. I\'ve done it. If I\'m right, nobody says thanks. If I\'m wrong, I take down thirty metres. That\'s why we all sign the coordination drawing. So nobody\'s alone with it.']] },
    craft: { q: 'What does good duct look like?', a: 'Straight, sealed and boring. Sealed all the way round, even at the back where it\'s a pain. Hangers close enough that nothing sags. And a cap on every open end. If you see cardboard instead of a cap, call me.', more: [
      ['How do you find a leak?', 'Fan on, ear close. A leak whistles. Or wet the back of your hand and move it along the joint. There\'s a proper pressure test too, with numbers. But the hand finds it first.']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'Measure it yourself. The model says one thing, the drawing another, and somebody\'s pretty sure. Take a tape up the ladder. When a person calls me and says "I measured it", I put my coffee down.' },
    bye: 'If you see Viktor, tell him I\'m not angry. Just tired.',
    bark: ['Cap that end. Please. Before I cry.', 'Don\'t tell me soon. Tell me a day.', 'Big stuff first. Then everybody else.'],
  },
  'plumb-rosa': { // cheerful, teaches by asking, gravity is her best friend
    learn: 'trade-plumbing',
    hi: ['Hi! Quick question: which way does water run? Right. You\'re already ahead of half the drawings.', 'Watch the bucket. No, the other bucket.', 'My water test! What have you set up?'],
    now: { q: 'What are you putting in these walls?', a: 'Water in, water out, and the steel frames that carry the toilets. They hang on the wall, so the floor underneath is easy to clean. All of it gets tested before Tasha hides it.', more: [
      ['Why does the drain win every argument?', 'Because it works by falling. It has to drop a little every metre, all the way to the street. A duct can be squashed, a cable can go round. If I go uphill once to let somebody past, that\'s where it blocks.'],
      ['What is a nail plate?', 'A small steel plate on the stud, exactly where my pipe goes through. When somebody drives a long screw, it hits steel and not water. It costs about as much as a cookie. A flood doesn\'t.']] },
    need: { q: 'What do you need from me?', a: 'A good moment to put water in. I\'m filling the Level 3 lines for the test, and underneath is a nearly finished Level 2. If something drips, I want to know in one minute, not on Monday.', ask: [
      ['Friday at half past six. I walk Level 2 with a radio, and we all know where the valve is.', 'And we all know where the valve is! You\'d be surprised how many people start looking for it when it\'s already raining indoors. Friday. I\'ll bring the good coffee.', 1, { quality: 1, team: 2 }],
      ['Do it in the evening, when nobody is in your way.', 'And who sees the drip? Nobody, until morning. That\'s eleven hours of drip. Water loves an empty building.', 0, { quality: -1 }],
      ['Fill it section by section, whenever you have time, so that no crew has to stop for it.', 'Sections, yes, I like sections. "Whenever", not so much. Then nobody\'s looking up on the right day.', .5, {}]] },
    back: { q: 'How did the water test go?', a: 'Two sections hold. The third dropped a little overnight. It also got cold in here, and cold makes the pressure drop. So is it a leak or is it the weather? What would you do?', ask: [
      ['No tag yet. Soap the joints and test again at the same temperature.', 'Yes! And look: bubbles on that elbow. Weather doesn\'t blow bubbles. Twenty minutes to fix now. Behind tile, that\'s somebody\'s weekend.', 1, { quality: 2 }],
      ['A small drop overnight is normal when it gets cold. Sign it.', 'That\'s exactly what the elbow was hoping you\'d say.', 0, { quality: -2 }],
      ['Pump it up again and see if it holds.', 'It\'ll drop again, and then you know exactly what you know now. Don\'t feed it. Find it.', .5, {}]] },
    block: { q: 'What is in your way?', a: 'Forty lengths of cable tray, on the floor of my Level 4 corridor. Tomorrow I carry cast iron through there. Lovely people, electricians. They put things down wherever their arms get tired.', more: [
      ['Is there no plan for where material goes?', 'There is! It\'s on the wall downstairs, and on the plan the corridor is empty. The real secret is small: bring up what you\'ll hang this week, and keep it on wheels.']] },
    craft: { q: 'How do I check your work?', a: 'Find the tag: what was tested, at what pressure, how long, who saw it. Then push the pipe. It shouldn\'t move. Then put a level on the drain. Bubble in the middle? That\'s not a drain, that\'s a pond.', more: [
      ['Any trick for reading plumbing drawings?', 'Start at the toilet and walk the water out of the building with your finger. Every time you have to jump to another sheet, somebody else had to jump too. That\'s where the mistakes live.']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'Ask the apprentices. Every Friday I ask mine what was stupid this week, and he always knows. He carries the pipe, so he knows which door is too narrow. Nobody from your side has ever asked him.' },
    bye: 'And don\'t flush anything!',
    bark: ['Water always runs downhill. Tell the architects.', 'No tag, no wall.', 'Two hands on the cast iron, please.'],
  },
  'medgas-eli': { // quiet, exact, a ritual for everything. Does not guess and does not vote.
    learn: 'trade-medical-gas',
    hi: ['One moment. The nitrogen is still flowing. There. What can I do for you?', 'You waited until the torch was down. Thank you.', 'I have left that wall alone. Do you have the answer?'],
    now: { q: 'What are you brazing?', a: 'Oxygen for this operating room. While the joint is hot, nitrogen flows through the tube. Without it the copper grows black scale inside, and one day that scale comes loose and travels towards a patient.', more: [
      ['How do you know the air is out of the tube?', 'This meter reads the oxygen at the far end. When it is close to zero I light the torch, and I write down the joint, the time and the reading. A joint without a line in the log gets cut out.'],
      ['Why are all the ends capped?', 'The tube arrives cleaned and sealed, because oil and oxygen together can catch fire. An open end takes in dust, water, a curious finger. If I find one open, I do not wipe it. It goes in the scrap.']] },
    need: { q: 'What do you need from me?', a: 'One answer. Two drawings show the outlets beside the bed in a different order. On one, oxygen is on the left. On the other, vacuum is. I can build either. I will not guess, and I will not vote.', ask: [
      ['Leave that wall for now. I will get one written answer from Tomas, and you go on in the next room.', 'Thank you. A nurse will reach for it in the dark without looking. It has to be where the hand expects it, in every room. That is why I do not vote.', 1, { quality: 2, team: 1 }],
      ['Use the newer drawing. It is newer for a reason, and somebody will have checked the change.', 'Perhaps. Or somebody copied an old detail onto a new sheet. The date tells me when it was drawn. It does not tell me that anybody checked it.', .5, { quality: -1 }],
      ['Pick the one that makes sense to you. If it is wrong, outlets can be swapped later.', 'Swapped means cut, brazed, purged, tested, and verified again by an outsider, behind a finished wall. In my trade, later is the most expensive word there is.', 0, { quality: -2, cost: -1 }]] },
    back: { q: 'About the outlet order.', a: 'I am listening. Which one is it, and who says so?', ask: [
      ['The approved shop drawing. The hospital confirmed it in writing, with a signature, and the old sheet is off the wall.', 'In writing, with a name. Now I can light the torch. Please send the same page to whoever builds the headwalls. They have both drawings too.', 1, { quality: 2 }],
      ['I looked at a finished room on Level 1, and it is a clean job. Copy that one.', 'Finished is not the same as correct. I would go back to that room with the shop drawing in your hand and compare them. I mean today.', 0, { quality: -2 }],
      ['I asked Ruth. She is the owner, and she says that either one is fine for her.', 'Ruth pays for the building. She does not reach for the oxygen at three in the morning. Please ask the people who do.', .5, {}]] },
    block: { q: 'What is in your way?', a: 'Dust and hurry. I need a closed, clean room. Twice this morning somebody opened that door to look for a ladder. And at the end I need time for the verifier, whom nobody can make faster.', more: [
      ['What does the verifier do?', 'He goes to every outlet and proves that the right gas comes out, clean, with enough flow, and that no two lines are crossed. He does not work for me. It has to be somebody with no reason to be kind.']] },
    craft: { q: 'What does good work look like here?', a: 'A smooth ring of filler all the way round the joint. A label with the name of the gas and an arrow, so often that you can always see one. And a purge log without one empty line.', more: [
      ['Is there a trick to a good joint?', 'Heat the fitting, not the filler. When the copper is ready, it pulls the metal in by itself. If you have to push, it is not ready. That is true of most things on a site.']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'When somebody says the medical gas is done, ask which word they mean. Brazed, tested and verified are three different things, with weeks between them. A patient can only breathe the third one.' },
    leave: 'Thank you. I will close the door.', bye: 'Gently, please.',
    bark: ['Torch is lit. A moment, please.', 'Open end? Do not touch it. Call me.', 'If it is not in the log, it did not happen.'],
  },
  // ------------------------------------------------------------------ electrical, data, controls
  'elec-sunny': { // cheerful host voice, jokes about the switchgear so nobody sees how much it worries him
    learn: 'trade-electrical',
    hi: ['Welcome, welcome! That panel isn\'t live, but be polite to it as if it were.', 'Still no switchgear! I\'ve started saying it instead of good morning.', 'Factory update! Come on, make my day.'],
    now: { q: 'What are you wiring in here?', a: 'Isolated power for the operating rooms. The floor gets wet and the patient can\'t let go of anything, so power comes through its own transformer. The first fault doesn\'t trip the lights or shock the surgeon. It sets off an alarm.', more: [
      ['What are the red sockets for?', 'They come back when the city goes dark. The generator picks them up within seconds. So the ventilator goes into red and the coffee machine doesn\'t. Mix those two up and somebody has a very bad night.'],
      ['What is switchgear?', 'The front door for power. The big supply from the street comes in there and gets split up for the whole building. It\'s built to order and takes fifty-two weeks. No door, no power, no chillers, no elevators, no party.']] },
    need: { q: 'What do you need from me?', a: 'The truth about the switchgear. We need it on 1 February. The factory said January, then the 5th, now the 19th. I\'ve got a feeder crew booked for February. What do I tell them?', ask: [
      ['Book them to a step, not a date. They start once the factory test has passed.', 'To a step! I like that. "Tested" I can believe in. "Shipping soon", I\'ve got a whole drawer of those.', 1, { schedule: 2, team: 1 }],
      ['Keep them booked for 1 February. If we move our date, the factory will relax and slip again.', 'Pressure on who? The factory never sees my crew. They see an email. I see eight people with nothing to pull, and I\'m the one paying them.', 0, { cost: -1, schedule: -1 }],
      ['Cancel them until the truck is at the gate. Then nobody stands around at our cost.', 'Very safe! And then another job grabs them and I get them back in April. Good feeder crews don\'t sit by the phone.', .5, { schedule: -1 }]] },
    back: { q: 'I called the switchgear factory.', a: 'And? Please don\'t tell me it\'s the breakers.', ask: [
      ['It is the breakers. From now on they send photos and serial numbers every Friday.', 'Photos and serial numbers! Now they know that somebody\'s counting. That\'s the first real information I\'ve had since the summer.', 1, { schedule: 2 }],
      ['They promised me 5 February, and they sounded sure.', 'They sounded sure in July. Which step are they on? What are they waiting for? If they can\'t say, it\'s not a date. It\'s a horoscope.', .5, {}],
      ['They said soon. I told them how important it is, and that a hospital is waiting.', 'And they said "we fully understand". Right? I should have that printed on a shirt.', 0, { schedule: -1 }]] },
    block: { q: 'What is in your way?', a: '"Just one more socket." It\'s never one. It\'s a box, a wire, a breaker, a drawing that\'s now wrong, and a hole in Ola\'s fire wall. The nurse is usually right, by the way. But I need it on paper, not in the corridor.', more: [
      ['What should I say when a nurse asks for one?', 'Say it\'s a good idea, ask her to show you where, and give her a day when she\'ll hear back. Then Ruth\'s office decides, because it costs money. And please don\'t send her to me. I\'ll say yes.']] },
    craft: { q: 'What does good electrical work look like?', a: 'Open a panel. Wires in straight bundles, every circuit with a name you can read. One night somebody stands in front of it with a flashlight and a problem. I build it for that person.', more: [
      ['How do you stay safe around power?', 'My lock, my tag, my key in my pocket. Then I test my tester on something live, test the wire, and test the tester again. Three tests for one wire. And I\'ve still got both eyebrows.']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'Order the big boring things first. Nobody ever forgets the paint colour. But the switchgear, the generator, the panels, that\'s a year, and it looks like one line in a table. Ask of everything: how many weeks until it stands here?' },
    bye: 'Stay grounded! Sorry. I say that to everybody.',
    bark: ['My lock stays on until I take it off.', 'Any news from the factory? No? Beautiful day anyway.', 'Straight wires, happy inspector.'],
  },
  'lv-kim': { // always last on the list and keeps a list of that. Dry, extremely organised.
    learn: 'trade-low-voltage',
    hi: ['Yes, I\'m the one with the blue cable. No, it isn\'t "only internet".', 'You again. You\'re allowed. You don\'t step on my cable.', 'My closet. Is it a closet again?'],
    now: { q: 'What is all this blue cable for?', a: 'Nurse call, phones, monitors, door locks. When a patient presses the button beside the bed, that goes through me. Hundreds of cables on this floor, and each one runs all the way back to the closet on its own.', more: [
      ['Why does every cable need a name?', 'Because there are hundreds and they\'re all blue. This one says 105, bed B, outlet 2. Without a name I have to find it with a tone tester, one by one, on a Sunday. I\'ve had that Sunday.'],
      ['Can it not run along with the power?', 'Not tied to it, no, it picks up noise. And you can\'t pull it hard, fold it or stand on it. The mean part is that it still looks perfect afterwards. It\'s just slow, and nobody ever finds out why.']] },
    need: { q: 'What do you need from me?', a: 'My closet. That\'s the room where every cable on this floor ends. Right now there are eleven boxes of ceiling tile in it, a bicycle, and somebody\'s microwave. My racks come in three weeks, and they hate dust.', ask: [
      ['Empty by tonight, with a lock. You hold the key, and the handover date goes on the board.', 'A lock. A key. A date. I\'m going to write this day down. The microwave can stay until lunch.', 1, { quality: 1, team: 2 }],
      ['I will put a big sign on the door today, and tell everybody at the huddle.', '"Please keep clear." They\'ll read it while they put down the next box. A room without a lock belongs to whoever has something heavy in their arms.', 0, { team: -1 }],
      ['Can you work around it for now? You have three weeks, and storage is tight on this floor.', 'I can. I\'ve worked around it on four jobs. It goes well until the day the racks come. Then it\'s suddenly very urgent, and suddenly my fault.', .5, { schedule: -1 }]] },
    back: { q: 'How is the closet now?', a: 'Empty. Lovely. Except a plumber wants to run a drain through it, right above the racks. He says it\'s only two metres, and the pipe is brand new, so it won\'t leak.', ask: [
      ['No water above the racks. We find the drain another way round.', 'Brand new things leak too, they just have a warranty. Thank you. Every nurse button on this floor ends in that room.', 1, { quality: 2, team: 1 }],
      ['If it is only two metres, we put a drip tray under it with an alarm in it.', 'A drip tray is better than nothing, and sometimes that\'s all you get. But first ask if the pipe can go round. Otherwise somebody has to check that tray for fifty years.', .5, {}],
      ['A drain has to slope and your cables can bend. Then the racks will have to move.', 'Move where? Hundreds of cables end in this room, and they\'re already cut to length. A pipe can bend. Ask it first.', 0, { cost: -1, team: -1 }]] },
    block: { q: 'What is in your way?', a: 'Being last. I get asked when the walls are framed and everybody wants to close them. Then it\'s "Kim, can you just". I\'d like to be asked in week one. I\'d even bring cake.', more: [
      ['What should we ask you in week one?', 'Where are the closets, how do the cables get there, what needs power. Three questions. And who wires the door lock, me or the door people. Everybody thinks it\'s somebody else, and usually it\'s nobody.']] },
    craft: { q: 'What does good cabling look like?', a: 'Combed and boring. Gentle curves, soft straps instead of tight zip ties, a name at both ends. And empty space left in the tray, because next year the hospital wants more. They always want more.', more: [
      ['Do you have a trick?', 'I leave a pull string in with every bundle. When somebody forgets a cable, and somebody does, I tie it to the string and it\'s through in a minute. A whole wall saved by a piece of string.']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'Watch who talks least in the meeting. Ask that person last, and then wait for the answer. The loud trades get their space without you. The quiet ones have a problem, and otherwise you\'ll hear about it in March.' },
    bye: 'Don\'t step on the blue.',
    bark: ['Soft straps. Not zip ties. Soft.', 'Both ends. Every time. Both ends.', 'It isn\'t "only cable".'],
  },
  'bas-marc': { // literal, a bit philosophical, only interested in what happens when it fails
    learn: 'trade-controls',
    hi: ['Do you know what a building does when nobody is looking? I have to. It is my whole job.', 'Ah. Another question, or an answer?', 'You took a question away with you. Did it come back?'],
    now: { q: 'What does a controls crew do?', a: 'Sensors feel, controllers think, motors move the valves and dampers. I write the thinking part. The room is cold, so open the heating. Easy. Then the fire alarm rings and the power drops. That is where it gets interesting.', more: [
      ['What is a sequence of operations?', 'The story of what the building should do, in words. When this happens, do that. I turn it into a program. If the story has a hole in it, so does the building, and you find it on a winter night.'],
      ['What is a VAV box?', 'A metal box with a damper inside, for one or two rooms. It lets more or less air through. It needs power, a network cable and a door I can open. The door is the part everybody forgets.']] },
    need: { q: 'What do you need from me?', a: 'An answer. The power fails and comes back. Do the operating rooms start up as occupied or as empty? Nobody has written it down. I can guess. I would be right nine times out of ten.', ask: [
      ['Do not guess. Your question goes to Priya today, word for word.', 'Exactly as I said it. People like to make it longer. Then the answer is longer too, and it answers something else. Thank you.', 1, { quality: 2, team: 1 }],
      ['Do it the way you did it at the last hospital. That one runs, and nobody complained.', 'That one had other fans, another generator and another boss. It is easy to copy an answer. People forget to copy the question.', .5, { quality: -1 }],
      ['Start everything at full power. For operating rooms that has to be the safe side.', 'It sounds safe. Every fan starts in the same second, on the generator, in the dark. Then the generator gives up and nothing runs. A lot is not the same as safe.', 0, { quality: -2 }]] },
    back: { q: 'About the power question.', a: 'Good. The lights go out, they come on again. What does the building do?', ask: [
      ['Operating and isolation rooms first, at full air. The rest follows in steps. Priya wrote it down.', 'First, then, in steps. That is a sentence I can program, and Anya can test it with a stopwatch. You have just written two lines of a hospital.', 1, { quality: 2 }],
      ['She says you have done more of these than she has, so you should use your judgement.', 'Then it is the same question with my name on it instead of hers. Judgement is fine for lunch. For this I need a document.', .5, {}],
      ['It is still open. But go ahead and program something, so we do not lose the week.', 'With which of the two? I can program an open question. We call that a bug.', 0, { quality: -1 }]] },
    block: { q: 'What is in your way?', a: 'Everybody who comes before me. The duct is late, the power is late, the network is late, and my date stays where it is. So I inherit all the delays and none of the days.', more: [
      ['What would help you most?', 'One floor that is complete, instead of six that are not. On one floor I can find my mistakes once. Otherwise I build them in six times.']] },
    craft: { q: 'How do I know that controls work?', a: 'Do not look at the screen. Stand at the valve. I say open, you watch it open. Every single one. The screen only shows what the controller believes, and it can believe anything.', more: [
      ['What is your favourite test?', 'I pull a sensor off the wall. Does the system notice and complain? Or does it heat the room politely for three days? What it does when something is broken tells you how well it was designed.']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'Ask every trade what happens when it fails. Not how it works. Everybody has a nice answer for how it works. When they go quiet, you have found the subject of the next meeting.' },
    bye: 'If it gets warm in here, it was not me. Not yet.',
    bark: ['What does it do when it fails? That is the question.', 'The screen says open. Is it open?', 'I need a door I can open. Only that.'],
  },
  'spr-pete': { // veteran, unhurried, has seen water where it should not be
    learn: 'trade-sprinkler',
    hi: ['Red pipe, red hat. You\'ve found me. Don\'t lean on anything.', 'Pull up a bucket.', 'You were going to find me one ceiling plan.'],
    now: { q: 'What are you putting in?', a: 'Sprinkler mains, then branches, then heads. Every head looks after its own patch of floor, and the patches have to touch. A wall that moves half a metre can leave a corner that nobody\'s watching.', more: [
      ['Do they all go off at once?', 'Only in the movies. Each head has a little glass bulb with liquid in it. It gets hot, the bulb breaks, and water comes out there and nowhere else. One or two heads stop most fires.'],
      ['What if somebody knocks one off?', 'Then it rains. That water\'s been sitting in a steel pipe for months, so it\'s black and it stinks. Somebody on a lift did it to me once. Three floors. Now everybody on my crew carries a wedge and knows the valve.']] },
    need: { q: 'What do you need from me?', a: 'One ceiling plan. My heads want the middle of the tile, clear of the lights. I\'ve got three plans for Level 3, and every one of them has the word "current" on it.', ask: [
      ['Lights, diffusers and heads on one sheet by Friday, agreed by everybody. Until then, run the straight mains.', 'One sheet, all the names on it. And you told me what I can do in the meantime. Most people only bring me the waiting.', 1, { quality: 1, schedule: 1, team: 1 }],
      ['Take the newest one on the server. If it has the latest date, nobody can blame you.', 'That\'s what the lighting people did. A different newest. There\'s a head and a light on Level 1 fighting for the same hole. Go and look. It\'s educational.', .5, { quality: -1 }],
      ['Put the heads in, and we will move the lights.', 'I\'ve heard that from six coordinators. A light has a cable, a hole in a tile and an architect. None of those moves.', 0, { quality: -2 }]] },
    back: { q: 'About the ceiling plan.', a: 'Is it one sheet now?', ask: [
      ['One sheet, signed this morning. Two heads moved, and I circled them.', 'Circled. You\'ve got manners. I\'ll cut the drops tomorrow. And I\'m writing today\'s date on my hat, so that nobody can sell me a newer one.', 1, { quality: 2 }],
      ['Nearly. Everybody has signed except Sunny, and he usually has no comments.', 'Then it\'s a plan with a hole in it, the shape of a light. I can wait two days. I can\'t uncut a pipe.', .5, {}],
      ['Yes. I printed you the one from August. It is the last one that everybody signed.', 'August. In August that room was a closet.', 0, { quality: -1 }]] },
    block: { q: 'What is in your way?', a: 'Laundry. People hang things on my pipe. Cords, jackets, a whole length of duct once. It\'s made to carry water and nothing else. I take it down, I put it on the floor, and then we have a chat.', more: [
      ['And what holds up your schedule?', 'Test days. I need full pipes, a dry floor below and a witness, all on one morning. Somebody always needs the water off. Somebody else always needs the witness.']] },
    craft: { q: 'What should I check on sprinklers?', a: 'No paint on a head, nothing stacked up close underneath, and the pipe on its own hangers. Painted heads open late or not at all. You can\'t clean them. You change them, every one.', more: [
      ['What is your trick on a test day?', 'Come early and listen. Before I look at a gauge I walk the line with the radio off. Water that\'s going somewhere makes a noise. Then I look at the gauge, because an inspector can\'t sign for my ears.']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'Learn where the water shuts off. Every floor, first day, before your coffee. Sooner or later somebody shouts. You can be the one who runs around, or the one who walks over and turns it off.' },
    bye: 'Go easy.',
    bark: ['Nothing hangs on red pipe. Nothing.', 'Test is on. Tread softly.', 'Where\'s the shutoff? Point at it. Go on.'],
  },
  'elev-gail': { // formal, protective of her shafts, gives nothing and everything by the millimetre
    learn: 'trade-elevators',
    hi: ['You may look at the shaft. You may not lean into the shaft. Now, how can I help?', 'Both feet on the floor. Good.', 'You were going to talk to me about two shafts.'],
    now: { q: 'What are you doing at the moment?', a: 'Measuring. The roof is not even poured, but I already drop a wire down as much shaft as there is and see how far the concrete wanders. It always wanders. Six shafts, and in each one I have to find a straight line.', more: [
      ['Why do the rails matter so much?', 'The car rides on them. A millimetre here and a millimetre there, nobody can see it. But you feel it when you are lying on a stretcher with a broken hip.'],
      ['Could we use an elevator for material?', 'Everybody asks. Then it carries drywall, dust gets into the doors, and on opening day it is an old elevator. If we do it, we write down first who pays to make it new again.']] },
    need: { q: 'What do you need from me?', a: 'Two shafts. I do not take a shaft because the calendar says so. I sign for it. Dry pit, straight walls, guarded doors, and nobody else\'s pipe in it. When do I get them?', ask: [
      ['We look at the first one together. Every open item gets a name, and only then do you get a date.', 'First the truth, then the date. You would be surprised how rarely I am offered it in that order. Bring a light.', 1, { schedule: 1, team: 2 }],
      ['On the first of the month. I will make sure of it.', 'You have not looked inside, have you? A date without looking is a guess with good manners.', .5, { schedule: -1 }],
      ['Start now with the rails, and we finish the small things around you. That saves two weeks.', 'Around me means above me. Somebody grinding on Level 4 while my people stand in the pit. No. In my shaft, nobody works over anybody.', 0, { safety: -2 }]] },
    back: { q: 'About your two shafts.', a: 'I have measured both. The first is good. In the second, the wall leans in at Level 4, by more than my brackets can take up. What now?', ask: [
      ['Start in the first. Wes gets the survey, and nobody cuts anything until he answers.', 'Good. An engineer decides about a wall, and my crew has work. You have lost two days instead of two weeks. I shall tell Ray that you did not panic.', 1, { schedule: 2, quality: 1 }],
      ['It is only a few millimetres of concrete. Somebody can grind it back this weekend.', 'There is steel in that wall, and it is not decoration. You would be taking something away without knowing what it holds up.', 0, { quality: -2, safety: -1 }],
      ['Can you not use shorter brackets there? Then nobody has to touch the wall at all.', 'Perhaps, if there is still room for the car. It is a real question, so let us ask it properly, with the numbers.', .5, {}]] },
    block: { q: 'What is in your way?', a: 'Permanent power. I can build on a temporary supply, but I cannot adjust the cars or have them inspected. So when Sunny\'s switchgear slips by two weeks, so do my elevators. People forget that we are related.', more: [
      ['Can the inspection not be moved?', 'The inspector is booked long ahead. If we miss our day, we do not get the next day. We get another month. So I want a date I can defend, not a date I like.']] },
    craft: { q: 'What should I check at a shaft door?', a: 'That it is closed. Top rail, middle rail, a board along the bottom, and a sign with a name on it. If a piece is missing, do not walk away to find somebody. Stand there, and call.', more: [
      ['How do you keep a wire still over seven floors?', 'Hang a weight on it, and hang the weight in a bucket of oil. Otherwise it swings all morning. We use lasers as well. But the bucket has never had an empty battery.']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'A hole is a place of work. People see a shaft and think there is nothing there, so they lean a ladder on the barrier. Treat that empty space like the most expensive room in the building. It very nearly is.' },
    bye: 'Step back first. Then turn around.',
    bark: ['That barrier is not a coat hook.', 'Straight, dry and guarded. Then I sign.', 'Nobody works above my people.'],
  },
  // ------------------------------------------------------------------ equipment
  'med-yuki': { // calm, checklists, speaks about the magnet as if it were a guest
    learn: 'trade-medical-equipment',
    hi: ['Hello. Is there a knife in your pocket? Later, steel stays outside. We are practising.', 'Empty pockets? Good. You may come in.', 'I asked you about cold water.'],
    now: { q: 'What is this copper room?', a: 'A radio cage. The scanner listens to a very quiet signal from inside the body. A phone or a passing truck is noise. So the whole room is wrapped in copper, floor and ceiling too, and every hole in it is planned.', more: [
      ['What if somebody puts a screw through it?', 'It can work like an antenna. Then the pictures have stripes, and somebody searches for weeks for a thing as small as a fingernail. So people ask me first. Usually I say no, politely.'],
      ['How does the magnet get in here?', 'Through the wall. It weighs several tonnes and does not take the stairs. The east wall has an opening, and behind it a path that can carry the load, every metre of it. We roll it very slowly.']] },
    need: { q: 'What do you need from me?', a: 'On 18 January a truck arrives with a magnet. Before that, the room, the floor, the opening, the power and the chilled water must be ready. Who is looking after each one?', ask: [
      ['We write one page. Each condition with a name and a date, and all of it true by 11 January.', 'One page, and a week in hand. I have installed thirty-one of these. The good ones had that page. The others had a meeting every day of the last week.', 1, { schedule: 2, team: 1 }],
      ['It is all in the schedule already, and the schedule says that 18 January is on track.', 'The schedule has one line that says magnet. It does not say who checks the floor plates on the Friday before. That is where it hurts, every time.', .5, {}],
      ['If the room is late, we store the magnet in a warehouse for a while. That is not unusual.', 'Where? It is extremely cold inside, and it needs power and cooling every day to stay that way, also in a warehouse. It is less like furniture and more like a patient.', 0, { cost: -1, schedule: -1 }]] },
    back: { q: 'About the chilled water.', a: 'The building\'s chillers need permanent power, and that is forecast for the end of March. My magnet comes on 18 January. What keeps it cold for ten weeks?', ask: [
      ['A rented chiller with generator backup, tested a week before she arrives. Sunny is looking for the power.', 'Yes. That is what I hoped you would say. Most people discover this question in the second week of January.', 1, { schedule: 2, quality: 1 }],
      ['We borrow chilled water from the hospital next door. They have plenty, and the bridge is right there.', 'Possible. Then the pipe crosses the bridge, the hospital has to agree, and their shutdowns become ours. If you mean it, ask them this week.', .5, {}],
      ['It is switched off until we start it up anyway. So it can be warm until March.', 'Off, yes. Warm, no. If it warms up, the helium boils away. That is very expensive, and a refill takes weeks, if you can get one.', 0, { cost: -2 }]] },
    block: { q: 'What is in your way?', a: 'Small good ideas. A thermostat with a steel plate. A lamp a bit further left. One more socket. Each one is nothing. But the room is tested as a whole, and then it fails as a whole.', more: [
      ['How do we stop that?', 'After the shield test, lock the door. One list, and nobody works inside without my name next to theirs. People find it rude for two days. Then they are glad it cannot be their fault.']] },
    craft: { q: 'How do I know the room is ready?', a: 'Somebody from outside measures the shield. Once when it is bare, once when it is finished. Numbers, not opinions. And look at the door. It has a row of small copper springs. One bent spring is enough to fail.', more: [
      ['Do you have a trick?', 'The day before, I walk the whole route with a wooden frame the size of the magnet. Every corner, every fire extinguisher that somebody hung there last week. Wood is cheap. A magnet stuck in a corridor is not.']] },
    tell: { q: 'What would you tell a new coordinator?', a: 'Read the supplier\'s site drawing before anybody pours concrete, not when the truck is booked. How heavy, how flat, how cold, how quiet. My machine does not adapt. The building must, and early it is cheap.' },
    bye: 'Thank you. Count your keys on the way out.',
    bark: ['Brass, not steel. Always brass in here.', 'Who drilled that? Please say nobody.', 'She arrives on 18 January. We will be ready.'],
  },
};
