// Everybody whose name is not in the bible: what they say in passing, and one short talk per trade. Keys are the keys of cfg.TRADES.
//   bark: six or more lines, short enough to read while walking by.
//   talk: { open, asks: [[question, answer], ...], pick?: { q, a, ask: [[what the player says, the reaction, 1 best | .5 | 0, { kpi changes }], ...] }, bye }
//   pick is a small decision the worker puts to the player. It is asked once.
export const CREW = {
  'survey': {
    bark: ['Do not kick the tripod. That is all I ask.', 'If it has a pink ribbon on it, it is mine.', 'Measure from the grid, not from the slab edge.', 'Two marks beside each other? Ask me which one is alive.', 'Check, check again, then paint.', 'One pallet on my control point and we all start over.'],
    talk: { open: 'I am carrying a height up from the floor below. If I am wrong by five millimetres here, everybody above me is wrong by five millimetres, and very sure of themselves.', asks: [
      ['How do you know the first point is right?', 'I do not trust one point. I set up on two, shoot a third that I already know, and see if I land on it. If not, one of them moved. Usually somebody parked on it.'],
      ['What do the numbers beside the line mean?', 'Grid name, offset, date, initials. "One metre off C" means the wall is not here, it is one metre that way. People have built on the offset line. It was a lovely wall.']],
      pick: { q: 'Is something wrong?', a: 'My benchmark has a fresh scratch on it. It might have been hit. The framers want their lines in twenty minutes. Do I use it?', ask: [
        ['Not until you have checked it against another one. I will tell the framers it takes an hour.', 'Thank you. An hour now, or eight walls next week.', 1, { quality: 1 }],
        ['It is only a scratch. Use it, they are waiting, and you can check it afterwards.', 'Then please write your name on the line instead of mine.', 0, { quality: -1 }],
        ['Set out the lines, but mark them with a question mark until you have checked.', 'Nobody reads the question mark. They read the line.', .5, {}]] }, bye: 'Go around the tripod. No, the other way around.' } },
  'earthworks': {
    bark: ['Truck is backing. Look first.', 'Hand digging near the paint. Slowly.', 'Stay up there, please. It is soft at the edge.', 'Mud on the road is a phone call from the city.', 'Bucket down, engine off, then we talk.', 'Another load. Eleven to go.'],
    talk: { open: 'Stand where I can see you. Good. When the arm swings, the back of the machine swings as well, and that side has no window.', asks: [
      ['How do I walk past a machine safely?', 'Wait until the operator looks at you and puts the bucket on the ground. Then go. A wave from you is a question. A bucket on the ground is an answer.'],
      ['Why do you compact it in thin layers?', 'The roller only squeezes the top. Put a metre in at once and the bottom stays loose. Then the road sinks in spring, exactly in front of the emergency entrance.']],
      pick: { q: 'What is that yellow tape down there?', a: 'Good question. That is the tape somebody lays above a pipe. The drawing says there is nothing here. My next bucket is right on it.', ask: [
        ['Stop there. Dig by hand, and call the locator back.', 'Hands it is. A drawing has never hit a gas line, only a bucket has.', 1, { safety: 2 }],
        ['It is probably an old one, if it is not on the drawing. Go carefully and keep watching.', 'Carefully with one tonne of steel. I would rather have a shovel and an hour.', 0, { safety: -2 }],
        ['Move two metres over and dig there. We can come back to this spot tomorrow.', 'And the pipe just stops here? It goes somewhere. Better to know where.', .5, { safety: -1 }]] }, bye: 'Go round behind the fence.' } },
  'piling-shoring': {
    bark: ['Lagging goes in the same day we dig it.', 'Do not store anything along that edge.', 'The wall moved two millimetres. That is allowed.', 'Water behind the boards is not your friend.', 'Reflectors on the wall are not decoration. Hands off.', 'Nobody digs below my last row.'],
    talk: { open: 'See those small mirrors on the wall? The surveyor reads them every week. The wall moves a little. We only want to know how much, and whether it is still thinking about it.', asks: [
      ['How does this wall hold the ground?', 'Steel piles go down first. As the hole gets deeper, we slide timber between them. Long anchors tie it back into the soil. Take one row away early and the rest has to be stronger than it is.'],
      ['When would you stop work?', 'There is a number in the shoring design. If the reading gets near it, we call the engineer. If it passes it, everybody comes out. I do not argue with that number. I did not calculate it.']], bye: 'Keep back from the top, please.' } },
  'site-utilities': {
    bark: ['Laser is set. Do not touch the pipe.', 'Out of the trench while we lower.', 'Cap that end, or a cat moves in.', 'Downhill. Always downhill.', 'Test first, then backfill.', 'Ladder stays where the people are.'],
    talk: { open: 'This one carries the storm water. Two centimetres down for every metre along. It does not sound like much. The water notices.', asks: [
      ['What is the big steel box for?', 'Trench box. If the sides come in, they hit the box and not us. You work inside it. You do not stand beside it, and you do not climb out of the end of it because it is quicker.'],
      ['Why is the tape over the pipe?', 'For the person who digs here in twenty years. The tape comes up first, half a metre before the pipe does. It is a letter to somebody you will never meet.']], bye: 'Watch the edge.' } },
  'formwork': {
    bark: ['Nails out before it goes on the pile.', 'Shore is tight. Next.', 'Watch the edge, this panel is not nailed yet.', 'Oil on the ply, not on the rebar.', 'Leave that wedge where it is.', 'Straight, tight, clean. Then it can get heavy.', 'Nobody loosens a post without asking.'],
    talk: { open: 'We build a perfect wooden building, pour a heavy grey one into it, and then take ours away. Nobody ever says thank you to the first one.', asks: [
      ['When can you take the forms away?', 'When the lab says the concrete is strong enough. Not when it looks hard, and not after so many days. A cold week is slower than a warm one.'],
      ['What are reshores?', 'Posts we put back under the slab once the forms are out. The slab is still young, and we are already pouring the next one on top of its head.']],
      pick: { q: 'What are you looking at?', a: 'That post there, one floor down. It is in the way of the duct crew, and they asked if I can take it out just for this afternoon.', ask: [
        ['No. It is on the engineer\'s drawing. They can work around it, or we ask him.', 'That is what I said, but I said it louder. Good that you say it too.', 1, { safety: 2 }],
        ['One post out of a hundred, for one afternoon, will be fine. Put it back before you go.', 'It is carrying the floor above us. With us on it. I will leave it where it is.', 0, { safety: -2 }],
        ['Move it a metre to the side. Then it still carries, and they get their duct through.', 'Maybe that works. Maybe not. Is it you who does the sums, or the engineer?', .5, { safety: -1 }]] }, bye: 'Mind the nails.' } },
  'rebar': {
    bark: ['On the planks, please.', 'Coming through with steel. Mind the ends.', 'Tie every second one, every one at the edge.', 'That bar is there for a reason.', 'Orange caps stay on.', 'My back is older than I am.'],
    talk: { open: 'People think we make cages. We make the part of the concrete that can bend. Without us it breaks like a biscuit.', asks: [
      ['How do you know which bar goes where?', 'Every bundle has a tag, and the tag is on the placing drawing. Mark, size, length, shape. Lose the tag and you have a very heavy puzzle.'],
      ['Does a bit of rust matter?', 'A bit of orange is fine, the concrete even likes it. Flakes that fall off in your hand are not. Mud and form oil are the worst. Concrete cannot hold on to a greasy bar.']], bye: 'Same planks on the way back.' } },
  'concrete': {
    bark: ['Vibrator in, slowly out. Do not chase it along the floor.', 'Do not kneel in that.', 'Truck is on the clock.', 'No water in my concrete. Not a drop.', 'Wait until it carries a boot, then trowel.', 'Washout is over there. Not in the drain.'],
    talk: { open: 'Fresh concrete looks lazy, but it is in a hurry. From the plant until it is in the form, we have about an hour and a half. The driver has already used forty minutes of it.', asks: [
      ['Why do you vibrate it?', 'To get the air pockets out and push it in behind the steel. Too little and you get holes that look like honeycomb. Too much and the stones sink to the bottom. You learn the sound.'],
      ['Why do you cover it afterwards?', 'It does not dry, it hardens, and for that it needs water and warmth. If wind or frost gets on it the first night, the top is dust for ever.']],
      pick: { q: 'What does the driver want?', a: 'He says it is a bit stiff, and he can add some water from his tank. It would be a lot easier to place. My arms say yes.', ask: [
        ['Not without the technician. She tests it first.', 'All right. My arms can wait. More water, less strength, and nobody can see it afterwards.', 1, { quality: 2 }],
        ['A little is fine if it helps you. The driver does this every day, he knows how much.', 'A little from every truck. Then the lab breaks the cylinders, and everybody looks at the floor.', 0, { quality: -2 }],
        ['Leave the water out and vibrate it for longer instead. That makes it flow as well.', 'Helps a bit. If it is really too stiff, that is a question for the plant, and quickly.', .5, {}]] }, bye: 'Rinse your boots before it wins.' } },
  'structural-steel': {
    bark: ['Two bolts, then the hook goes.', 'Tied off. Are you?', 'Mind your fingers, not the hole.', 'Nothing in your pockets that can fall.', 'Arc is live. Eyes down.', 'If you hear a whistle, stand still and look up.'],
    talk: { open: 'You get used to the height. You never get used to people walking underneath. Every bolt I drop from up there is a bullet when it gets to you.', asks: [
      ['How do you stay on a beam?', 'Harness, and a lifeline that is there before I am. The rule is simple: I am clipped to something before I unclip from something else. When somebody says "only for two metres", that is when it happens.'],
      ['Why are some bolts marked with a line?', 'So that you can see they were turned. The line on the nut and the line on the steel start together. If they have moved apart, it is tight. No line means somebody only thinks so.']], bye: 'Other way round the tape, please.' } },
  'fireproofing': {
    bark: ['Mask, or the other side of the plastic.', 'Pin says twenty. Drawing says twenty. Good.', 'Wet spray. Mind your hair.', 'Clamps first. Then me.', 'Do not hang anything on it. It is not a wall.', 'Bare steel there. Who was that?'],
    talk: { open: 'It looks like porridge, I know. In a fire, this porridge is what gives people time on the stairs.', asks: [
      ['How do you measure the thickness?', 'A thin pin with a disc on it. Push it in until it hits steel, and the disc shows how deep it was. We do it in many places, because the corner is always thinner than you think.'],
      ['What if somebody scrapes it off?', 'Then it gets patched with the same material, and we look at it again. A bare spot as big as your hand is a door for the heat.']], bye: 'Do not touch the beam.' } },
  'masonry': {
    bark: ['Line is up. Do not lean on it.', 'Mortar is good for an hour. I am good for eight.', 'Brace stays until I say so.', 'Fresh wall. Not a bench.', 'Every third course, a tie.', 'Level, plumb, coffee, level.'],
    talk: { open: 'First course takes me a morning. The rest goes up by itself. If the first one is crooked, I am only stacking the mistake higher.', asks: [
      ['Why is that wall propped up?', 'It is just heavy blocks and wet mortar today. A strong wind pushes it over like a playing card. The brace stays until it has set and it is tied to the building.'],
      ['Why are the joints not all the way to the ceiling?', 'The slab above will move a little when people move in. If the wall touches it, the wall carries it, and then it cracks. So there is a gap, filled with something soft that can stand fire.']], bye: 'Do not lean on the line.' } },
  'waterproofing': {
    bark: ['Dry, clean, primed. Then we stick.', 'Roll the lap. Roll it again.', 'Socks or clean boots. Your choice.', 'Upper over lower. Always.', 'One staple is one leak.', 'Inspection before backfill. Not after.'],
    talk: { open: 'This is a black sheet that nobody will ever see again. If I do it right, nobody will ever think about it either. Best job in the building.', asks: [
      ['How do you know a lap is good?', 'You roll it hard and then try to get a fingernail under it. If you can, water can. At a corner I do three layers, because everything leaks at corners.'],
      ['What if somebody makes a hole in it?', 'Then I want to know, today. It is ten minutes with a patch. If they are embarrassed and say nothing, it is a digger, a pump and a wet basement.']],
      pick: { q: 'You look as if something happened.', a: 'Somebody has put a screw through my membrane and taken it out again. Small hole. Nobody said a word. The backfill truck is on its way.', ask: [
        ['Hold the truck. Patch it now, and take a photo of it before anything goes on top.', 'Ten minutes. The driver can have a cigarette outside the gate. Thank you.', 1, { quality: 2 }],
        ['Find out who it was first. If they get away with it, there will be ten more tomorrow.', 'Afterwards, with pleasure. But the hole does not care who made it. Patch first.', .5, {}],
        ['The soil will press one screw hole shut.', 'Skin does that. This is a sheet.', 0, { quality: -2 }]] }, bye: 'Lift your feet over the edge.' } },
  'roofing': {
    bark: ['Slope to the drain. Everything to the drain.', 'Who left that pipe without a boot?', 'Two metres from the edge, please.', 'Torch is off. Fire watch is on.', 'If it is not tied down, it is in the next street.', 'Never trust a dry roof.'],
    talk: { open: 'A roof is a shallow bathtub that you must never fill. Every pipe that sticks out of it is a hole somebody asked for.', asks: [
      ['Where do roofs leak?', 'Hardly ever in the middle. At the edges, at the drains, and around pipes that arrived after we finished. So I ask everybody for their pipes now. They all say they have none.'],
      ['What is a flood test?', 'We plug the drains, put water on it and wait a day or two. Somebody walks the floor below with a flashlight. It is the only day in my life when I am happy to see nothing.']], bye: 'Stay inside the flags.' } },
  'curtain-wall': {
    bark: ['Glass moving. Clear below?', 'Torque, mark, log.', 'Slowly. It costs more than my car.', 'Do not fill that slot. It is a drain.', 'Wind is up. We wait.', 'Suction on. Count to ten. Then lift.'],
    talk: { open: 'Every unit has to hook into the one beside it and the one below. So if the first one is five millimetres off, number forty is standing in the hospital next door.', asks: [
      ['What do the suction cups do if one lets go?', 'There is a second circuit, and a strap as well. Before we lift, we wait and watch the gauge. If the needle moves, we do not. Dust on the glass is the usual reason.'],
      ['How does water get out of the frame?', 'There are small slots at the bottom. Water comes in a little, runs down inside and leaves again. People see a hole, they think we forgot it, and they fill it for us. Very kind. Please do not.']], bye: 'Behind the line. Thank you.' } },
  'steel-studs': {
    bark: ['Long load. Heads up.', 'Off the line, not off the wall.', 'Gap at the top stays a gap.', 'Which way does this door swing?', 'Studs are sharp. So am I.', 'Backing here. Somebody will hang a television.', 'Shoot the track. Ears.'],
    talk: { open: 'From here it looks like a forest. For me it is a bedroom, a bathroom and a cupboard. By tonight you will see it too.', asks: [
      ['What is backing?', 'Plywood or steel between the studs, where something heavy will hang later. Grab bars, cabinets, screens. Once the board is on, nobody knows if it is there. Until somebody pulls on the grab bar.'],
      ['Why leave a gap at the top?', 'The slab above sags a bit when it gets loaded. The top track has slots, so the slab can move and the stud does not care. If somebody screws it tight, the wall holds up the building for a while. Then it cracks.']],
      pick: { q: 'Can I help?', a: 'My drawing says this door is 1,220 wide. The number somebody sprayed on the floor says 1,070. I am about to cut.', ask: [
        ['Do not cut yet. Give me ten minutes with the door schedule, and I will tell you which one is right.', 'Ten minutes I have. A hospital bed that does not fit through a door, I do not have.', 1, { quality: 2 }],
        ['Follow the floor. Somebody measured that later, so they must have known about a change.', 'After, yes. By whom, from which revision? The paint does not say.', .5, { quality: -1 }],
        ['Take the wide one. You can always fill in a gap, but you cannot stretch an opening.', 'And the door frame? It is ordered already, in one size. Somebody has to know which.', 0, { quality: -1 }]] }, bye: 'Watch your sleeves on the studs.' } },
  'drywall': {
    bark: ['Is there a sticker? No sticker, no board.', 'Screw to the paper, not through it.', 'First coat is ugly. That is normal.', 'Mind the mud. It gets everywhere.', 'Wet board goes in the bin.', 'Score, snap, cut.'],
    talk: { open: 'Everybody waits for us, and then everybody asks why we close the wall so fast.', asks: [
      ['What does the sticker on the stud mean?', 'That somebody looked inside and signed. Pipes tested, boxes in, backing in. No sticker, and I am burying a secret.'],
      ['Why are some boards green or purple?', 'The colour is a hint: made for damp rooms, or against mould. The fire-rated ones have it printed on the edge. Never go by colour alone. Read the edge.']],
      pick: { q: 'Is this wall ready?', a: 'No sticker on it. But the plumber says it was inspected yesterday and the sticker fell off. I have two people standing here with a board in their hands.', ask: [
        ['Take the next signed wall, and I will ask Lena about this one.', 'Good, the next one it is. If Lena says yes, we are back here after coffee.', 1, { quality: 2 }],
        ['If the plumber says it passed, close it. We can stick a new label on the outside.', 'The plumber is a nice man. He is not the inspector.', 0, { quality: -2 }],
        ['Close one side only. Then we do not lose time, and we can still look in.', 'Clever. But the inspector wants to see both sides of what is in there. Then half of it comes off again.', .5, {}]] }, bye: 'Do not touch the corner, it is wet.' } },
  'firestopping': {
    bark: ['Every hole gets a number.', 'Foam from the shop is not firestop.', 'Clean ring around the pipe. Then I can seal it.', 'Photo, wool, sealant, photo, label.', 'Who made this hole? It is not on my list.', 'Five cables, one hole. Ask first next time.'],
    talk: { open: 'I am the last one at every wall and the first one the inspector asks for. So I bring my own paperwork.', asks: [
      ['What is a tested system?', 'Somebody built this exact wall with this exact pipe in a laboratory and set fire to it for two hours. If I copy it exactly, it counts. If I improve it, it does not.'],
      ['Why not use ordinary foam?', 'It fills the hole beautifully and it burns beautifully. If you see orange foam in a rated wall, take a photo of it and call me.']],
      pick: { q: 'What are you stuck on?', a: 'Copper pipe, two conduits and a data bundle in one hole. I have a system for each of them alone. For all of them together I have nothing.', ask: [
        ['Leave it open and mark it. I will ask the sealant maker for a detail that has been tested.', 'Right order. They answer in a few days, and then I have a paper for my label.', 1, { quality: 2 }],
        ['Use the strongest system you have for all of them. More protection can never be wrong.', 'There is no strongest. There is tested or not tested. That is all there is.', 0, { quality: -2 }],
        ['Get the electricians to drill their own hole. Then each one has its own system.', 'Sometimes that is the best way. Check what is inside the wall before you send them with a drill.', .5, {}]] }, bye: 'And tell them: fewer holes.' } },
  'painting': {
    bark: ['Wet paint. On both sides.', 'Do not tape anything to that wall.', 'Light from the side. Now you see it.', 'Dust off, then roller on.', 'One litre, twelve square metres, one bad back.', 'Labels stay clean. No paint on the fire door label.'],
    talk: { open: 'You see white. I see where the taper had a bad day, where somebody leaned a ladder, and where the sun comes in at four.', asks: [
      ['Why is the first coat always so patchy?', 'That is primer. It is there to drink into the wall, so the wall does not drink the paint. If you judge me now, I will judge your office.'],
      ['What must never be painted?', 'Labels on fire doors, sprinkler heads, detectors, the soft joint at a window. They all have to do something. Paint stops them from doing it.']], bye: 'Other side of the hall, please.' } },
  'flooring': {
    bark: ['Paper only. No boots.', 'Glue is open. Forty minutes.', 'If you roll something heavy, put board down first.', 'Flat is a number, not a feeling.', 'My knees know every room in this building.', 'Grind the bump, fill the dip.'],
    talk: { open: 'By tomorrow morning this is a floor. Until then it is a very big sticker that has not decided yet.', asks: [
      ['How flat does the slab have to be?', 'I lay a long straightedge on it and look for daylight under it. The spec says how much gap is allowed. Vinyl hides nothing. It shows a grain of sand like a pea under a mattress.'],
      ['Why does it need to be warm in here?', 'The sheet shrinks when it is cold. Lay it cold, heat the room, and it grows and makes waves. So the floor, the glue and I all need the same nice room for two days.']], bye: 'Shoes off next time. I am serious.' } },
  'millwork': {
    bark: ['Shop made it square. The wall did not get the memo.', 'Wood is resting. Do not lean on it.', 'Measure at the top, the middle and the bottom.', 'Pencil first, saw second.', 'That edge is finished. Hands in pockets.', 'It fits. It fits! Nobody breathe.'],
    talk: { open: 'I have been turning this cabinet round for ten minutes. It fits in the room. It does not fit through the door. Somebody will say that was obvious.', asks: [
      ['What does scribing mean?', 'You hold the cabinet against the wall, run a pencil along the wall so it draws the bumps on the wood, and cut to the pencil. Then there is no gap, and people think the wall is straight.'],
      ['How do you hide the screws?', 'Mostly in places where nobody kneels. You can find them if you want. You will also find my name, if you look under the third drawer.']], bye: 'Careful with that corner. It is sharp and it is expensive.' } },
  'ceilings': {
    bark: ['Laser line is the ceiling. Everything else is above it.', 'White gloves for the tiles.', 'Who lifted this tile and went home?', 'Wire straight down, not off to the side.', 'No sign-off, no tiles.', 'Do not hang your lamp on my grid.'],
    talk: { open: 'I hang the grid, then I stand here holding a tile, looking up at a plumber.', asks: [
      ['Why can you not close it today?', 'Somebody has to sign for what is above it: pipes tested, holes sealed, labels on. Once the tiles are in, every look costs a dirty tile and an argument.'],
      ['What are the extra wires at the corners?', 'Those hold it when the ground shakes, and they keep the lights from falling if the grid moves. A light gets its own wires to the slab. My grid only carries tiles.']],
      pick: { q: 'What is the hold-up?', a: 'Only this one tile is not signed off. It is by the front door, and the owner walks through at two. I could just pop it in and take it out again after.', ask: [
        ['Leave it open. I will tell Ruth why.', 'You tell her, then. I will sweep up under it, so at least it is a tidy hole.', 1, { quality: 1, team: 1 }],
        ['Pop it in for an hour. Nobody will notice, and you take it out again after.', 'You will notice. And on Thursday I will notice, when nobody remembers which one it was.', 0, { quality: -1 }],
        ['Put it in and stick a blue note on it, so we do not forget which one it was.', 'The note falls off at quarter past one. It always does. But at least it was a thought.', .5, {}]] }, bye: 'Mind your head. And my laser.' } },
  'doors': {
    bark: ['It has to close by itself. And click.', 'Three millimetres all the way round.', 'Label stays visible. Please.', 'Who took the wedge? Good. No wedges.', 'Hinge, closer, latch. In that order.', 'This door has nineteen parts. I counted.'],
    talk: { open: 'Open it, let go, and do not help it. If it closes and clicks, I have done my job. If you have to push, I have not.', asks: [
      ['Why does a fire door have to latch?', 'Fire makes pressure. A door that is only leaning in its frame blows open. The latch is the part that holds. A wedge under it is the same as no door.'],
      ['Who decides which lock goes where?', 'There is a hardware schedule with a set for every opening. The nurses decide what the door has to do, the architect writes it down, and I find out that two pages do not agree.']],
      pick: { q: 'What is wrong with this one?', a: 'It rubs at the bottom. I could plane two millimetres off and it would swing perfectly. But it is a rated door, with a label.', ask: [
        ['Do not cut it. Adjust the hinges first.', 'Hinges first. Nine times out of ten it is the hinges. Good.', 1, { quality: 2 }],
        ['Go on. Two millimetres hurt nobody.', 'Maybe not. But the label belongs to the door as it was tested, and that door had two millimetres more.', 0, { quality: -1 }],
        ['Leave the door alone and grind the floor a little instead. That has no label on it.', 'Ivan would hear about it before you finished the sentence. Hinges first.', .5, {}]] }, bye: 'Let go of it. Go on. Click.' } },
  'plumbing': {
    bark: ['Slope is good. Leave it alone.', 'Bucket. Bucket! Thank you.', 'Nail plate on every stud.', 'It is only test water. Mostly.', 'Valve is here. Remember where.', 'Cap it before lunch, not after.'],
    talk: { open: 'I have drilled one hole in the wrong place in my life. It took six people, a scanner and an engineer to tell me so. Now I measure three times.', asks: [
      ['How do you know where the hole goes?', 'The sleeve drawing, from two grid lines. Then I check the floor below, because my hole is somebody else\'s ceiling. Then I scan, because concrete has things in it that do not like drills.'],
      ['Why are there so many shutoff valves?', 'So that one leaking tap does not turn off a whole ward. And every valve needs a door in the wall. A valve behind drywall is a decoration.']], bye: 'Step over the hose.' } },
  'hvac': {
    bark: ['Two lengths on the floor beat one on a ladder.', 'Caps on. Both ends.', 'Seal the back side too.', 'Coming up. Hands clear.', 'It is not dented. It is adjusted.', 'Whose pipe is that in my duct?', 'Level? Level. Next hanger.'],
    talk: { open: 'I need four people, two lifts and an empty corridor for twenty minutes. I have the four people.', asks: [
      ['How does duct stay up there?', 'Rods from the slab with a rail underneath, every couple of metres. The anchors go in the concrete, not in somebody else\'s pipe. You would be surprised how often I say that.'],
      ['Why do some ducts get wrapped?', 'The air inside is cold, the ceiling is warm. A cold duct sweats like a glass of beer. No wrap, and it drips on the tiles, and then everybody calls the plumber.']],
      pick: { q: 'Do you need something?', a: 'This hanger should go exactly where that sprinkler branch is. If I hang it from their pipe, I am finished in two minutes.', ask: [
        ['Never from their pipe. Move the hanger within the allowed spacing.', 'There is half a metre to play with. That works. And you talk to Pete, he likes you better.', 1, { quality: 1, safety: 1 }],
        ['Only for today, until they move it. Write it on the list so nobody forgets.', 'I have hung things "only for today" in buildings that have been open for ten years.', 0, { quality: -2 }],
        ['Wait here until Pete turns up. It is his pipe, so he decides.', 'Four people and two lifts, waiting. Can we do the next hanger while we wait?', .5, { schedule: -1 }]] }, bye: 'Under the lift is not a shortcut.' } },
  'pipefitting': {
    bark: ['Hot. Do not touch. I mean it.', 'Fire watch, are you awake?', 'Bolts across, not around.', 'That is a weld, not a sneeze. Look at it.', 'Clean pipe, clean pump, clean conscience.', 'Gauge has not moved since eight.'],
    talk: { open: 'Every weld has my number stamped beside it. If one leaks in twenty years, they know who to phone. I sleep better when they are good.', asks: [
      ['What does the fire watch do?', 'He looks where I cannot, because I have a mask on. Behind the wall, under the floor. And he stays after I have finished, because a spark can sit in the dust and think about it for an hour.'],
      ['Why flush new pipe?', 'There is sand in it, and welding grit, and once a glove. If that goes into a new pump, the pump is an old pump. So we push it round and round into a filter until it is boring.']],
      pick: { q: 'Everything all right?', a: 'My permit ran out at noon. There is one weld left, ten minutes. The extinguisher is here, my fire watch is here. Everything is here except the date.', ask: [
        ['Stop until it is renewed. I will call Ife now.', 'Fair. Five minutes. Somebody else may have started spraying something next door. That is what the paper is for.', 1, { safety: 2 }],
        ['Everything that matters is in place. Finish the weld, and we renew it for the afternoon.', 'And if it goes wrong, the first question is what time the permit ended.', 0, { safety: -2 }],
        ['Finish it, and I will get the permit dated from noon, so the paper is complete.', 'Back-dated? No. That is worse than no permit. Then two of us are lying.', 0, { safety: -2 }]] }, bye: 'Do not look at the arc.' } },
  'insulation': {
    bark: ['No test tag, no jacket.', 'Close the gap. It will drip.', 'I wrap what they leave me.', 'Blue is cold, red is hot, grey is Monday.', 'Leave me room for my hands. That is all.', 'Tape the joint, or it will sweat.'],
    talk: { open: 'Everybody leaves two centimetres around the pipe. I need five. So I wrap, and I swear, very quietly.', asks: [
      ['Why does cold pipe need a skin with no holes?', 'Warm air finds the cold pipe and turns to water on it. One small gap and it drips for years inside the wrap, where you do not see it. Then the ceiling has a brown ring, and everybody asks the plumber.'],
      ['When are you allowed to start?', 'When there is a test tag. If I cover a joint that leaks, first they cut off my work, then they fix theirs, then I do mine again. I have learned to read tags.']], bye: 'It itches. Do not rub your eyes.' } },
  'sprinkler': {
    bark: ['Red pipe is not a shelf.', 'Caps stay on until the end.', 'Watch the oil. It finds every new boot.', 'Test is on. Walk softly.', 'Head in the middle of the tile. That is the dream.', 'Nothing closer than the sign says.'],
    talk: { open: 'You are looking at the only trade that hopes nobody ever uses its work.', asks: [
      ['Why can I not store boxes under a head?', 'The water comes out like an umbrella. Put a tower of boxes right under it, and everything behind the boxes stays dry. Dry is the wrong word in a fire.'],
      ['Can you just move a head a little?', 'A little, yes, on paper first. Every head covers an area, and I have to show that the areas still touch. The drawing gets checked. Then I cut.']], bye: 'Do not touch the little glass bulb.' } },
  'electrical': {
    bark: ['There is a lock on it. That means no.', 'Test the tester first.', 'Box height is on the mock-up. Same in every room.', 'Mind the cord. It is mine, sorry.', 'Not live. Treat it as if it were.', 'One more pull. On three.', 'Who needs power? Everybody. Of course.'],
    talk: { open: 'We put in the pipes for the wires first, then the wires, then the things you see. So for three months it looks as if we have done nothing.', asks: [
      ['What does the lock with your photo mean?', 'That my hands are in there. It is my lock and there is one key, in my pocket. If I am at home and you need the power, you phone me. You do not find a bolt cutter.'],
      ['Why is that cord wrapped in tape?', 'Because somebody loved it too much. A cut cord goes to the bin, not to the first aid kit. Give it here. Thank you.']],
      pick: { q: 'What are you waiting for?', a: 'This breaker has a lock on it. The tag says Dario, and Dario went home at two. The painters next door want their lights back. I could cut it off in a second.', ask: [
        ['Nobody cuts it. We phone Dario, and if he cannot come back we follow the lock removal procedure.', 'Good. Dario may have left a cable open in there. Painters have worked in worse light.', 1, { safety: 2 }],
        ['He has gone home, so nobody is working on it any more. Cut it, and I will explain it to him.', 'If he had finished, he would have taken his lock. That is what the lock is telling us.', 0, { safety: -3 }],
        ['Leave it alone and run them a cord from somewhere else for tonight.', 'That works for tonight, and it is safe. But still phone Dario, or tomorrow is the same.', .5, { safety: 1 }]] }, bye: 'Leave the lock alone.' } },
  'low-voltage': {
    bark: ['Both ends labelled. Both.', 'Please do not stand on the blue.', 'Gentle curves. It is not a rope.', 'Tray is for cable, not for coffee.', 'Ping it again. There it is.', 'One pull string. You will thank me.'],
    talk: { open: 'I have pulled eighty cables today. They will never carry anything dangerous. Only the words "please come".', asks: [
      ['How do you test a cable?', 'A little box at each end. It checks the length, the noise, and whether some screw has gone through it. Every cable gets a result with its name on it, and the hospital gets the file.'],
      ['What ruins a cable?', 'Drywall mud on the end. A zip tie pulled like a belt. A boot. The worst is that it often still works on the day of the test.']], bye: 'Step over it. Lovely.' } },
  'controls': {
    bark: ['Point is moving. Watch the valve.', 'If the cover is off, I am in there.', 'Not the thermostat. Please.', 'What does the sequence say? Exactly.', 'Laptop says yes. Damper says no.', 'Name it once. Name it right.'],
    talk: { open: 'I am teaching this room to be polite. When you come in it wakes up, when you leave it goes to sleep, and when there is a fire it does what it is told.', asks: [
      ['Why do you test every single point?', 'Because one crossed wire means that when it gets hot in room 12, it gets cold in room 14. Both people complain, and both of them are right.'],
      ['What do you do all day on a laptop?', 'I compare what the building says with what the building does. When they disagree, I go up a ladder.']], bye: 'Do not adjust anything on your way out.' } },
  'medical-gas': {
    bark: ['Nitrogen on. Do not touch the valve.', 'Clean gloves for the tube.', 'Capped at both ends. Good.', 'Joint, time, reading. Every one.', 'Read the label, not the colour.', 'Twenty-four hours, same number.'],
    talk: { open: 'You have to have a separate ticket for this work. Any plumber can braze. We have to be able to prove it.', asks: [
      ['Why are you so strict about clean tube?', 'Oil and pure oxygen do not need a match. And whatever sits in the tube, somebody breathes in who is already ill. So: sealed, clean, capped, all the way.'],
      ['How do you stop two gases being mixed up?', 'The outlets fit only their own plugs. And at the end we open one line at a time, and somebody checks at every outlet that only the right one moves.']],
      pick: { q: 'What have you found?', a: 'A length of oxygen tube with no cap on it. It was lying behind the board. It looks perfectly clean. We are one length short, and the next delivery is on Thursday.', ask: [
        ['It goes in the scrap. I will ask Eli for another length.', 'Thank you. You cannot see what is wrong with it. That is exactly what is wrong with it.', 1, { quality: 2, safety: 1 }],
        ['Clean it well with the right cleaner, cap both ends and use it. You can see that it is fine.', 'With what, and how would I prove it? It was cleaned in a factory, for this. I cannot do that in a corridor.', 0, { quality: -2 }],
        ['Do not use it for oxygen. Use it for vacuum, nobody breathes that.', 'Good idea, and sometimes it is even allowed. But the spec has to say so, not the two of us.', .5, {}]] }, bye: 'Close the door gently.' } },
  'elevators': {
    bark: ['Nobody leans on that barrier.', 'Rail coming down. Stand clear of the shaft.', 'Plumb. Finally.', 'Radio check. Pit, are you there?', 'One hand for the ladder. Always.', 'Half a millimetre. Come on.'],
    talk: { open: 'We are a small company inside a big one. Our own hole, our own tools, our own rules. Mostly one rule: you ask before anybody opens that gate.', asks: [
      ['What is it like to work in a shaft?', 'Quiet, dark and very vertical. You talk on the radio, and you say everything twice. If the man above does not answer, nobody moves.'],
      ['How long until I can ride it?', 'Rails, doors, car, motor, wires, adjustment, inspection. When it looks finished, we are halfway. The other half is making it stop level with the floor, every time, with a stretcher in it.']], bye: 'Back from the edge. Thank you.' } },
  'medical-equipment': {
    bark: ['No steel in this room. Check your pockets.', 'Read the label before you lift. It is not a sofa.', 'Two people, straps, slowly.', 'Bolt it to the steel, not to the ceiling.', 'This crate stays shut until the room is clean.', 'Where is the drawing? No, the vendor\'s one.'],
    talk: { open: 'In this crate is something that costs as much as a house, and it is afraid of dust. So we build it a clean room first, and then we open the lid.', asks: [
      ['What do you check before a delivery?', 'The way in. Every door, every corner, the lift, what the floor can carry. Then power, water, air. Then I check who has the key.'],
      ['Why is there a steel plate in the ceiling?', 'A boom hangs from it with half a tonne of screens and gas, and a surgeon pulls on it all day. The plate has to be there before the ceiling. After the ceiling, it is a different job.']], bye: 'Please do not sit on the crate.' } },
  'crane-rigging': {
    bark: ['Load is coming. Out from under.', 'Tag line. Hold it, do not wrap it.', 'That sling has a cut in it. Bin.', 'Up a hand. Stop. Look.', 'If you cannot see me, stop.', 'Arm out, palm down. Everybody stops.', 'Hook closed? Show me.'],
    talk: { open: 'My job is to be boring. If something exciting happens to a load, I did it wrong ten minutes earlier.', asks: [
      ['What are you looking at on that sling?', 'The tag, so I know what it can carry. Then cuts, burns, broken stitches. If the tag is gone, the sling is gone. It may be perfect, but nobody can tell me so.'],
      ['How do you know where the middle of a load is?', 'I guess, then I lift it a hand off the ground and look. If one side stays down, I guessed wrong. We put it back and move the slings. No shame in that.']],
      pick: { q: 'Why have you stopped?', a: 'Somebody\'s walking under my load path with headphones on. The next pick is ready and Walt has the slack out. He will probably be through in a moment.', ask: [
        ['Hold the pick. I will go and get him, and then we close off that side.', 'And take one headphone out of his ear, please. Walt, hold. Thank you.', 1, { safety: 2 }],
        ['He is nearly through. Carry on slowly, and by the time it is up he will be gone.', 'Nearly. That is not a place. No.', 0, { safety: -3 }],
        ['Shout at him or whistle. He will look up, and then you can go on.', 'I did. He is having a lovely time in there. Somebody has to walk.', .5, {}]] }, bye: 'Stay outside the tape.' } },
  'scaffold': {
    bark: ['Read the tag, then climb.', 'Coupler. Tight. Next.', 'Who took my plank?', 'Up on the inside, not on the outside.', 'Base plate on the board. Always.', 'Red tag. That is a no.', 'Tied in every second lift.'],
    talk: { open: 'People look at the top. Look at the feet. A scaffold falls over at the bottom.', asks: [
      ['What are those tubes into the wall?', 'Ties. Without them it is a tall thin thing standing beside a building. With them it is part of the building. Then somebody pulls one out, because it is in the way of his window.'],
      ['Who may change a scaffold?', 'We may. It sounds bossy. But when you take one plank away, you do not see that you have also taken the guardrail away for the person who comes after you.']],
      pick: { q: 'Is it all right to go up?', a: 'I am finished, it is good, I would put my mother on it. The person who signs the tag is on the other side of the building. The masons are standing here with full buckets.', ask: [
        ['Then they wait for the tag. I will fetch the inspector.', 'You are fast, I like that. Masons, five minutes. Put the buckets down.', 1, { safety: 2 }],
        ['You built it and you know it best. If you say it is good, they can start.', 'I built it. So I am the last one who will see what I forgot.', 0, { safety: -2 }],
        ['They can load it now and start work after the tag. Then nobody is standing around.', 'Loading is working. Half a tonne of blocks on an unchecked deck is worse than two masons.', 0, { safety: -1 }]] }, bye: 'Hands free on the ladder.' } },
  'hoist': {
    bark: ['Gate shut? Then we go.', 'What floor?', 'Backpacks off, move in.', 'That is over the limit. Two trips.', 'Booked? No? Then you wait.', 'Next stop, Level 3. Drywall, tape and arguments.'],
    talk: { open: 'I go up and down sixty times a day and I know everybody\'s business. Who is late, who is leaving, who has forgotten his boots.', asks: [
      ['How do I get my material up?', 'Book it the day before: what, how heavy, which floor, who takes it off. If nobody is standing at the other end, it comes straight back down with me. I am a lift, not a shelf.'],
      ['Why will the gate not open?', 'The car has to be level with the floor first. Behind that gate is a very long way down. If somebody ever shows you how to open it by hand, tell me who.']],
      pick: { q: 'Why are we not moving?', a: 'Gate on Level 5 says it is open. From here I cannot see it. Somebody up there says it only sticks, and I should press the bypass.', ask: [
        ['No bypass. I will walk up and look, and the landing stays closed until it is fixed.', 'Take the stairs, then. If it is only sticking, you have lost five minutes. If it is not, there is a hole in the wall up there.', 1, { safety: 2 }],
        ['If somebody up there can see that it only sticks, press it. They are standing right beside it.', 'The switch does one job. It tells me that nobody can fall in. I am not going to tell it to be quiet.', 0, { safety: -3 }],
        ['Skip Level 5 for now and keep serving the other floors, until somebody has time.', 'The car does not run with a gate open. That is the clever part. Somebody has to go and look.', .5, {}]] }, bye: 'Mind the step. Four. Everybody out for four.' } },
  'labour': {
    bark: ['Lift your feet, please.', 'I swept this at seven. And at nine.', 'Bin is ten steps away. I counted.', 'Coming through with the cart.', 'If it is wet, there is a reason. Tell me.', 'Cords up, floors clear.', 'You are standing on my broom.'],
    talk: { open: 'I have been on every floor today. Ask me where anything is. Go on. Anything.', asks: [
      ['Where does all this garbage come from?', 'Packaging, mostly. Half of it could stay on the truck. If somebody told the suppliers to send it on racks, I would have a very easy autumn.'],
      ['What bothers you most?', 'Water nobody reports. They walk round it. By the time I hear about it, it has found the stairs. One phone call, that is all. I am not even angry. Well, a bit.']],
      pick: { q: 'What is that pile?', a: 'Pallets, in front of the exit door. A driver put them down and left. His company says that moving them is our job. We say it is theirs. It is a fire exit. What do you want?', ask: [
        ['Exit first. Help me shift them now, and I will have a word with the supplier afterwards.', 'You take that end. See? One minute. Now you can go and be annoyed at somebody.', 1, { safety: 2, team: 1 }],
        ['Leave it until we know whose job it is. If we move it once, it is ours for ever.', 'So if there is a fire, we ask that first as well?', 0, { safety: -2 }],
        ['Put a cone in front, so nobody trips, and I will send the supplier an email with a photo.', 'So now it is a blocked exit with a cone. All right.', .5, {}]] }, bye: 'And wipe your boots downstairs.' } },
  'gc': {
    bark: ['Who is next in this room?', 'What has to happen before that?', 'Is that on today\'s plan?', 'Write it down while you are looking at it.', 'Bad news early is good news.', 'Has anybody asked the people who do the work?'],
    talk: { open: 'I am walking the plan against the floor. The plan says four crews. I can see three and a very nice pile of pipe.', asks: [
      ['What do you do when they do not match?', 'First I find out why, and only then do I get excited. Usually somebody is missing one small thing: a drawing, a lift, a signature. If I can get it, they are back by lunch.'],
      ['How do you remember all of this?', 'I do not. I write down what, where, who and by when, and take a photo. If one of the four is missing, it was only a conversation.']], bye: 'See you at the huddle.' } },
  'commissioning': {
    bark: ['It runs. That is not the same as working.', 'Reading, then signature. In that order.', 'Hold still, you are changing my numbers.', 'What did it do when you switched it off?', 'Show me the form for that.', 'Eleven point four. Write it down.'],
    talk: { open: 'I switch things off for a living. Anybody can show you a fan that turns. I want to see what the fan does when I take its power away.', asks: [
      ['What is a functional test?', 'A script. I do this, the system must do that, within this time. If it does something else, that is a finding and it goes on a list. The list is not an insult. It is why I am here.'],
      ['Why can you not start earlier?', 'If I test half a system, I have to test it again when the other half comes. So everything before me has to be complete, clean and powered. Then I am quick.']],
      pick: { q: 'How is the reading?', a: 'Nine per cent low. The design allows ten either way, so it passes. But yesterday it was four per cent low. What do you want me to write?', ask: [
        ['Both numbers, both times. Then we find out why it is falling.', 'Good. One number is a result. Two numbers are a story, and I do not like how this one goes.', 1, { quality: 2 }],
        ['It passes, and the design allows ten. Write pass, and we look at it again next month.', 'True today. In two weeks it fails, and the paper says that everything was fine.', .5, { quality: -1 }],
        ['Take it again. Perhaps a door was open, and then it looks like yesterday.', 'I can take it until I like it. The room will not notice.', 0, { quality: -2 }]] }, bye: 'Do not touch the dial.' } },
  'consultant': {
    bark: ['Is there an RFI for this?', 'May I see the drawing you are using?', 'Interesting. Who decided that?', 'I am only looking. For now.', 'Which revision is that?', 'Do not cover it yet, please.'],
    talk: { open: 'I drew this line two years ago in a warm office. Now I am standing in it, and somebody has very politely hung a pipe there.', asks: [
      ['What happens when you see a mistake?', 'I write a field review report. I say what I saw and what the documents ask for. I do not tell your trades how to build. If I did, I would own it, and so would you, in a way.'],
      ['How do I get a quick answer from you?', 'Ask one question, with a photo, a sheet number and what you would suggest. I can answer that on the train. "Please advise" takes me a week.']], bye: 'Thank you. I shall write that down.' } },
  'owner': {
    bark: ['Will a bed turn round in here?', 'It is bigger than I thought. No, smaller.', 'Where does a nurse stand?', 'My mother was in the old building.', 'When does it stop being so loud?', 'What will I see from the pillow?'],
    talk: { open: 'I have looked at this room on paper for four years. I have never been able to stand in it before. Give me a moment.', asks: [
      ['What do you look for when you visit?', 'I walk it like a shift. Bed in, turn, sink, medicine, light switch in the dark. Drawings show where things are. They do not show you how many steps it takes at four in the morning.'],
      ['How can we make it easier for you?', 'Tell me what I have to decide and by which day, and what happens if I am late. I can decide quickly. I cannot decide something I did not know was a decision.']],
      pick: { q: 'Is something bothering you?', a: 'That sink. A nurse washing her hands there has her back to the patient. Could somebody just move it to the other wall? It is only a sink.', ask: [
        ['Good point. Nobody touches it yet, and I will find out what it costs and what else has to move.', 'So it is not only a sink. All right. I would rather have an honest number than a quick yes.', 1, { team: 1, cost: 1 }],
        ['Of course. It is your hospital. I will ask the plumber right now, before the wall is closed.', 'That is kind. Though I have a feeling that somebody is going to send me a bill for kind.', 0, { cost: -2 }],
        ['I am sorry, it is too late for that. The design is frozen, and everybody has signed it.', 'Perhaps it is. But I would like to hear it from somebody who has looked first.', .5, { team: -1 }]] }, bye: 'Thank you for looking after it.' } },
};
