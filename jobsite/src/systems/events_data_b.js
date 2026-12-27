// Live site events, part two: hospital, owner, public, quality, money, people and good news. Format: see events_data.js.
const IFE = 'hse-ife', DESK = { name: 'Marta, hospital front desk', job: 'Riverbend General', hat: '#22272b' };

export const EVENTS = [
  // ======== the hospital next door and the people outside the fence =====================================
  { id: 'noise-ward', title: 'They are drilling in my ceiling', from: 'icp-helen', via: 'phone', place: 'l2-bridge', learn: ['process-icra', 'trade-owner'], roles: ['superintendent', 'hse', 'project-manager'], weight: 1.3,
    when: { time: [440, 1000] }, do: [['sound', 'hammer-drill', { pos: [27, 6, -6], volume: .8 }]],
    say: 'Helen, from the hospital. Someone is coring on your Level 2 and it goes straight into our sleep lab and two recovery rooms. A patient has pulled out her line because she was startled. How long will this go on?',
    ask: [{ t: 'When would it bother you least?', say: 'Between noon and two the sleep lab is empty. After four as well. If I know the day before, I can move people.' }],
    options: [
      { t: 'It stops now. From tomorrow you get our noisy hours a day ahead.', best: true, say: 'It is quiet already. Thank you. A plan I can live with. A surprise I cannot.', fx: { team: 3, schedule: -1 }, after: { day: 1, say: 'Your list for today came at 16:00 yesterday. I moved two patients and nobody complained. Please keep doing that.', fx: { team: 2 } } },
      { t: 'We are inside the permitted hours, and we are nearly finished.', say: 'I am not a permit. I am a nurse with a patient who is bleeding. I will call Ruth, then.', fx: { team: -4 }, after: { in: 30, from: 'owner-ruth', say: 'Helen is in my office. All coring near the bridge is stopped until you and I have talked. Permits are not the point.', fx: { schedule: -3, team: -1 } } },
      { t: 'I am sorry. I will ask the crew to drill as gently as they can.', say: 'Gently. With a diamond drill. I will tell the patients.', fx: { team: -2 } }],
    miss: { say: 'Helen went to Ruth. Coring at the bridge is stopped until further notice.', fx: { schedule: -2, team: -1 } },
    why: 'Being allowed to make noise is not the same as being a good neighbour. Stop, ask when it hurts least, then send the noisy hours a day ahead. The owner decides about your next job as well.' },

  { id: 'helicopter', title: 'Helicopter in 12 minutes', from: DESK, via: 'phone', place: 'crane-base', learn: ['safety-lifting', 'process-logistics'], roles: ['superintendent', 'hse'], weight: 1.2,
    when: { time: [430, 1000], weather: ['clear', 'cloud', 'wind'] }, do: [['stage', 'helicopter']],
    say: 'Marta, front desk. We have a helicopter coming in with a child on board, 12 minutes. It flies in right over your crane. The pilot asks for the jib to be out of the way and for nothing loose on the roof.',
    options: [
      { t: 'Walt sets the load down and parks. Level 6 ties everything down.', best: true, say: 'Seven minutes left when you called. The pilot says thank you. So do I.', fx: { safety: 3, team: 2, schedule: -1 }, after: { in: 60, say: 'They are out of surgery. It went well. I thought your crane driver should know.', fx: { team: 2 } } },
      { t: 'Walt is halfway through a lift. He finishes it, then he swings away.', say: 'How long is halfway? He is over the river already.', fx: { safety: -3 }, after: { in: 20, from: 'crane-walt', say: 'The pilot went around once because of me. One whole circle, with a child on board. Do not ask me to finish a lift again.', fx: { team: -3 } } },
      { t: 'The crane has a red light on top. The pilot will see it easily.', say: 'I will tell the pilot that you said that. What was your name again?', fx: { safety: -3, team: -2 } }],
    miss: { say: 'Marta reached Walt through the gate. He got the jib away with one minute to spare.', fx: { team: -2 } },
    why: 'An approaching helicopter goes before every lift. Load down, jib away from the flight path, loose material tied down, then a call back. A strong site has this on one sheet of paper before the first flight.' },

  { id: 'lost-visitor', title: 'A lady in slippers', from: 'lab-queenie', via: 'radio', place: 'l2-bridge', learn: ['process-icra', 'process-first-week'], roles: ['hse', 'superintendent'],
    when: { time: [480, 990] }, do: [['stage', 'slippers']], say: 'Queenie, Level 2. I have a lady in slippers here, on our side of the bridge. She says she is going to see her grandson. She has flowers with her. She walked through two doors to get here.',
    options: [
      { t: 'Walk her back slowly, on your arm. Then we look at those doors.', best: true, say: 'We are walking. She thinks the drywall is very white. I have given her my vest.', fx: { safety: 2, team: 2 }, after: { in: 50, from: 'icp-helen', say: 'She found her grandson. The door on our side was propped open for a trolley. There is an alarm on it now.', fx: { safety: 1 } } },
      { t: 'Point her back the way she came. It is only two doors.', say: 'She went the other way. I found her again at the stair. It has no lights yet.', fx: { safety: -4, team: -2 } },
      { t: 'Keep her there. Hospital security should come and fetch her.', say: 'They are coming, ten minutes. We are waiting here next to a saw.', fx: { safety: -1 } }],
    miss: { say: 'Queenie brought her back herself. The door still does not close.', fx: { safety: -2 } },
    why: 'A person first, a gap in the fence second. If someone in slippers can get in, so can anyone. The barrier to an operating hospital needs a door that closes itself, a lock from their side and a daily check.' },

  { id: 'tv-crew', title: 'A camera at the gate', from: 'firstaid-omar', via: 'radio', place: 'ped-gate', learn: ['trade-owner', 'contract-gmp'], roles: ['project-manager', 'superintendent'],
    when: { time: [450, 1010], day: [2] }, do: [['stage', 'camera']], say: 'Omar at the gate. Channel 4 is here with a camera. They ask if it is true that the hospital is late and that it costs taxpayers 40 million more. They are filming Luis while he waits for an answer from me.',
    options: [
      { t: 'Be friendly, say nothing. I come out, and I call Ruth now.', best: true, say: 'I have offered them coffee. Luis has been told to stop smiling at the camera.', fx: { team: 2 }, after: { in: 120, from: 'owner-ruth', say: 'I spoke to them. It was eleven days, not 40 million, and that is what they are broadcasting. Good that you called me first.', fx: { team: 2 } } },
      { t: 'I will tell them myself. We are only eleven days late, not more.', say: 'You just said eleven days late into a camera, boss.', fx: { team: -3 }, after: { in: 90, from: 'owner-ruth', say: 'I am watching you on television. Our board is watching too. We agreed that this comes from us.', fx: { team: -3, cost: -1 } } },
      { t: 'Close the gate and say no comment. They will go away.', say: 'Closed. They are filming the closed gate. It looks very interesting.', fx: { team: -2 } }],
    miss: { say: 'Luis gave the interview. He talked for four minutes about concrete. It was good, and it was not his job.', fx: { team: -1 } },
    why: 'Most contracts say the owner speaks to the press. Be polite, keep people safe, correct nothing off the cuff, and call the owner before the story runs. Even a true number is not yours to give away.' },

  { id: 'drone', title: 'Something is buzzing', from: 'crane-walt', via: 'radio', place: 'crane-base', learn: ['safety-lifting', 'process-first-week'], roles: ['hse', 'superintendent'],
    when: { time: [450, 1010], weather: ['clear', 'cloud'] }, do: [['stage', 'drone']],
    say: 'Walt. There is a drone in front of my window. Not one of ours. It went under the jib, and I have 2 tonnes of rebar on the hook. If it hits the rope, I do not know what happens.',
    options: [
      { t: 'Load down somewhere safe, then stop. I will find the pilot.', best: true, say: 'Load is down. He is standing by Gate B, red jacket. Looks about 15.', fx: { safety: 3, team: 1 }, do: [['unstage', 'drone']], after: { in: 60, from: 'firstaid-omar', say: 'The boy with the drone was here with his father. He wants to build cranes. I gave him a hard hat and the number of our apprentice office.', fx: { team: 1 } } },
      { t: 'Carry on slowly. Whoever is flying it can see the crane.', say: 'It sees me, all right. It is looking me in the face while I am working.', fx: { safety: -3, team: -1 } },
      { t: 'Tell Queenie to bring it down with the hose before it hits you.', say: 'She is already aiming. If it falls on somebody, that is our water and our problem.', fx: { safety: -3 } }],
    miss: { say: 'Walt put the load down and waited until it went away. It was filming for 20 minutes.', fx: { schedule: -1 } },
    why: 'A distracted operator with a load in the air is the hazard, not the toy. Load down first. Then talk to the pilot, note the time, and pass it to the police if he does not stop: there is a flight path next to this site.' },

  { id: 'inspector-early', title: 'Carl is two hours early', from: 'dry-tasha', via: 'radio', place: 'l3-north', learn: ['process-inspections', 'process-in-wall-inspection'], roles: ['qaqc', 'superintendent', 'field-coordinator'], weight: 1.3,
    when: { time: [440, 720] }, say: 'Tasha, Level 3. Carl is here. Now. He was booked for later. Rooms one to six are ready. In seven and eight the nail plates are missing and Rosa is still strapping a pipe. He has his pen out already.',
    ask: [{ t: 'What does Carl say?', say: 'He says he had a cancellation and he can come back next Thursday otherwise. He is not being difficult. He is just early.' }],
    options: [
      { t: 'Show him one to six, and tell him seven and eight are not ready.', best: true, say: 'He nodded. He likes it when he does not have to find it himself. I am walking with him.', fx: { quality: 3, schedule: 1 }, after: { in: 90, from: 'insp-carl', say: 'Six rooms signed. I will look at the last two on my way home on Friday. It saves us both a day.', fx: { schedule: 2 } } },
      { t: 'Take him the long way round, so Rosa can finish the last two.', say: 'He has been doing this for 30 years, boss. He asked me if the long way round has a nice view.', fx: { quality: -2, team: -2 } },
      { t: 'Ask him to come back at the booked time. We are not ready yet.', say: 'He is putting his pen away. Next Thursday, then. My board crew is booked for tomorrow.', fx: { schedule: -3 } }],
    miss: { say: 'Tasha showed him everything. He failed rooms seven and eight, in writing.', fx: { quality: -1, schedule: -1 } },
    why: 'An inspector remembers who tells him the truth. Split the area: what is ready gets signed, what is not gets named before he finds it. And be ready one day before the booking, because calendars slip in both directions.' },

  { id: 'high-heels', title: 'Six visitors, no boots', from: 'owner-ruth', via: 'phone', place: 'ped-gate', learn: ['safety-ppe', 'trade-owner'], roles: ['project-manager', 'hse', 'project-coordinator'],
    when: { time: [500, 960] }, do: [['stage', 'donors']], say: 'Ruth here. Surprise! I am at your gate with six donors. They are paying for the children\u2019s rooms. They want to see Level 6, just ten minutes. Two of them have heels on. You can manage that, can\u2019t you?',
    ask: [{ t: 'How much time do they really have?', say: 'Half an hour. And honestly, they want to see a room, not a crane. Level 6 was my idea.' }],
    options: [
      { t: 'Welcome. Boots and a briefing first, then a finished room on Level 1.', best: true, say: 'Boots. One of them thinks it is the best part so far. Thank you for saying it in front of everyone in such a nice way.', fx: { safety: 2, team: 3 }, after: { day: 1, say: 'They have doubled the donation for the playroom. One of them asked if she could keep the boots.', fx: { team: 2, cost: 1 } } },
      { t: 'Of course. I will take them up in the hoist myself, it is quick.', say: 'Wonderful, we are coming in!', fx: { safety: -4, team: 1 }, after: { in: 40, from: IFE, say: 'I just met a lady in heels between rebar and an open edge. I sent all of them down. We will talk about it at four.', fx: { safety: -2, team: -2 } } },
      { t: 'I am sorry, no. Visits need 24 hours notice, that is the rule.', say: 'It is a rule, yes. I am standing here with six people who are paying for your building.', fx: { team: -3 } }],
    miss: { say: 'Omar gave the visitors boots and showed them the trailer. Ruth had promised something else.', fx: { team: -2 } },
    why: 'You can say yes to the person and still say no to the plan. Equipment and a briefing for everyone, no exceptions, then a route that is safe and worth seeing. An owner who hears only rules stops calling you first.' },

  { id: 'ugly-words', title: 'On the washroom door', from: 'fc-mateo', via: 'person', place: 'l3-west', learn: ['process-respect-on-site', 'process-labour-relations'], roles: ['hse', 'superintendent', 'project-manager'],
    when: { time: [450, 1010] }, say: 'Can you come over here for a moment? Somebody has written something about Amrit on the washroom door, Sunny\u2019s apprentice. About her, and about where her family comes from. She saw it. She is working as if nothing happened.',
    ask: [{ t: 'Do you know who it was?', say: 'No. People have their guesses. I do not think guessing helps her right now.' }],
    options: [
      { t: 'Photo, then it comes off. I ask her alone what she needs.', best: true, say: 'It is gone. She says she does not want a fuss, she wants it to stop. I think that is fair.', fx: { team: 3, safety: 1 }, after: { day: 1, from: 'elec-sunny', say: 'Two of my men came to me on their own yesterday and said it goes too far. Amrit is still here. She said to tell you the talk was short and good.', fx: { team: 2 } } },
      { t: 'Paint over it, quietly. Making a big thing of it makes it worse.', say: 'All right. Painted over. She saw me doing it, and she saw that nobody said a word.', fx: { team: -3 }, after: { day: 2, from: 'elec-sunny', say: 'Amrit has asked for another site. The best apprentice I have had in ten years. She did not say why. She did not have to.', fx: { team: -3 } } },
      { t: 'Call the whole site together and tell them what was written.', say: 'In front of 200 people? With her standing in the middle? Please ask her first.', fx: { team: -2 } }],
    miss: { say: 'Mateo took it off and sat with her at lunch. He thought you would want to know.', fx: { team: -2 } },
    why: 'Keep the evidence, take it down within minutes, ask the person before you act in her name, and then make it clear to the leaders that this ends here. Silence is read as agreement. Follow the site\u2019s respect policy and write it down.' },

  { id: 'steward', title: 'Whose doors are these?', from: { name: 'Bernadette', job: 'Union steward, carpenters', hat: '#8d9498' }, via: 'person', place: 'l2-south', learn: ['process-labour-relations', 'contract-subcontracts'], roles: ['superintendent', 'project-manager'],
    when: { time: [450, 1010], day: [2] }, say: 'Got a minute? Your labourers are carrying doors to the rooms on Level 2. Carrying doors to the opening is our work, that was agreed. My people stopped five minutes ago. They are calm. I would like to keep them that way.',
    ask: [{ t: 'Where was it agreed?', say: 'At the pre-job meeting in February, before your time. There is a markup sheet. Dana has it.' }],
    options: [
      { t: 'The doors wait. I get the sheet, and we sit down at one.', best: true, say: 'That works. I will tell them it is being looked at, and that you came yourself.', fx: { team: 3 }, after: { in: 120, from: 'pm-dana', say: 'The sheet says: truck to floor is labour, floor to opening is carpenters. It is now on the wall at the hoist, where it should have been in February.', fx: { team: 1, schedule: 1 } } },
      { t: 'I decide who carries what on my site, and the doors must go up.', say: 'Then I decide who hangs them. Have a good day.', fx: { team: -4, schedule: -2 }, after: { in: 60, from: 'pm-dana', say: 'The carpenters have stopped on three floors, and the business agent is on the line. Come to the office and bring some patience.', fx: { schedule: -2 } } },
      { t: 'You are right. From now on your people do all the carrying.', say: 'All of it? I will take that. Queenie is going to have something to say, though.', fx: { team: -1, cost: -1 } }],
    miss: { say: 'Bernadette went to Dana. The doors are still standing in the corridor.', fx: { schedule: -1, team: -1 } },
    why: 'Do not decide who is right on the spot, and never promise work that belongs to a third party. Freeze the disputed task, keep everybody working, get the written assignment and meet the same day.' },

  // ======== quality ==========================================================================================
  { id: 'air-test', title: 'The needle is falling', from: 'plumb-rosa', via: 'radio', place: 'l3-north', learn: ['process-pressure-test', 'trade-plumbing'], roles: ['qaqc', 'field-coordinator', 'superintendent'], weight: 1.4,
    when: { time: [440, 980] }, do: [['sound', 'neg-air', { pos: [20, 10, 9], volume: .4 }]],
    say: 'Rosa, Level 3. The air test on the drains is not holding. It has lost a fifth in 15 minutes. I have soaped every joint I can reach. Tasha is closing the walls tomorrow, and she is standing right behind me.',
    ask: [{ t: 'Could it be the gauge or a plug?', say: 'Good question. I swapped the gauge. The plugs I have not changed yet, there are fourteen.' }, { t: 'Was it warm when you started?', say: 'We pumped it up at seven and the heaters were on. It has cooled down since. That takes a bit off, but not a fifth.' }],
    options: [
      { t: 'Split the system in half, test both, then halve the bad one again.', best: true, say: 'That is how I would do it. Tasha can start on the west side, there it is signed already.', fx: { quality: 3, schedule: 1 }, after: { in: 120, say: 'Found it. A drywall screw in the 75 pipe, room 3114. Tasha says it was not her. It holds now, 15 minutes, dead still.', fx: { quality: 1 } } },
      { t: 'Pump it up again right before Carl comes to read the gauge.', say: 'I have held a licence for 22 years. I am going to pretend I did not hear that.', fx: { quality: -4, team: -2 } },
      { t: 'Close most of the walls and leave the ones near the leak open.', say: 'If I knew where the leak was, I would not have a leak.', fx: { quality: -3 }, after: { day: 2, from: 'dry-tasha', say: 'We are cutting open eleven finished walls. Rosa is pointing, I am cutting, and nobody is singing.', fx: { quality: -1, schedule: -2, cost: -2 } } }],
    miss: { say: 'Rosa stopped the wall closing on her own. Tasha\u2019s crew stood around until lunch.', fx: { schedule: -1 } },
    why: 'Halve the system until the leak has nowhere left to hide: fourteen plugs take four tests, not fourteen. Rule out the gauge, the plugs and the temperature first. A test that you help along finds nothing but trouble.' },

  { id: 'low-breaks', title: 'The seven day break', from: 'qc-lena', via: 'text', place: 'gc-trailer', learn: ['process-concrete-testing', 'process-reshoring'], roles: ['qaqc', 'superintendent'],
    when: { time: [450, 960], day: [2] }, say: 'Lab results, column C4, Level 5: 7 day cylinders at 56 percent. We usually see 70. Luis wants to strip the reshores under that bay tomorrow morning. The cylinders spent one night outside, it was 2 degrees.',
    ask: [{ t: 'Then the cylinders are wrong?', say: 'Maybe. Cold cylinders come out low. Or the concrete is low. That is why one number is not an answer.' }],
    options: [
      { t: 'The reshores stay. Ask Wes, and check the column with a hammer.', best: true, say: 'Email to Wes is written. I will have the hammer readings by noon.', fx: { quality: 3, safety: 1, schedule: -1 }, after: { day: 1, from: 'struct-wes', say: 'The hammer readings match the columns next to it. The cylinders got cold. Reshores can go out on Friday, on the field cure.', fx: { schedule: 1, quality: 1 } } },
      { t: 'It was the cold night. Strip as planned, 28 days will be fine.', say: 'If you are right, nobody will ever know. If not, everybody will.', fx: { quality: -3, safety: -3 } },
      { t: 'Cut a core out of the column today. Then we know for certain.', say: 'We will know. And we have a hole in a column that may be perfectly fine. Wes will want to be asked first.', fx: { quality: -1, cost: -1 } }],
    miss: { say: 'Lena stopped the stripping herself and asked Wes. Luis found out from the padlock on the stair.', fx: { team: -1 } },
    why: 'A low cylinder is a question, not a verdict. Keep the load on the shores until you have an answer, start with tests that do no damage, and let the engineer decide on cores.' },

  { id: 'dry-braze', title: 'Three joints without nitrogen', from: 'medgas-eli', via: 'person', place: 'l2-or', learn: ['process-medical-gas', 'process-nitrogen-purge', 'trade-medical-gas'], roles: ['qaqc', 'superintendent'],
    when: { time: [450, 1010] }, say: 'I have to tell you something I do not like. My purge bottle was empty this morning and my partner did not notice. Three joints in the oxygen line for room four were brazed without nitrogen. From the outside they look perfect.',
    ask: [{ t: 'What is the problem inside?', say: 'Black scale. It breaks off later and flies to the end of the line. The end of the line is a patient.' }],
    options: [
      { t: 'Cut out all three and check back to the last bottle change.', best: true, say: 'It was three. I will cut out five, then I can sleep. Thank you for not shouting.', fx: { quality: 4, team: 1, schedule: -1 }, after: { day: 1, from: 'qc-lena', say: 'I cut one of Eli\u2019s joints open and took a picture. Black as a chimney. It is hanging in the shop now, next to the bottle gauge.', fx: { quality: 1 } } },
      { t: 'Flush the line hard. If nothing comes out, we can leave it.', say: 'Something always comes out later. I would rather not sign that.', fx: { quality: -4 } },
      { t: 'Cut one open. If that one is clean, the other two are fine.', say: 'It will not be clean, I can tell you that now. And then we have lost the morning.', fx: { quality: -1, schedule: -1 } }],
    miss: { say: 'Eli cut the joints out on his own time. He would have liked to hear that it was right.', fx: { team: -2 } },
    why: 'Brazing without a nitrogen purge leaves oxide scale inside the pipe, and nobody can see it from outside. There is no test that makes a dirty joint clean. The real treasure here is a man who tells you himself.' },

  { id: 'wrong-colour', title: 'Fourteen green rooms', from: 'paint-dee', via: 'phone', place: 'l1-ed', learn: ['process-document-control', 'trade-painting'], roles: ['project-coordinator', 'qaqc'],
    when: { time: [450, 960] }, say: 'Dee. Tomas just walked through and turned white. We have painted 14 rooms in Sage. He says it has been Birch since the second week of September. My schedule still says Sage. I am holding it in my hand.',
    ask: [{ t: 'Which revision is on your sheet?', say: 'Revision 3. He is showing me a revision 5 on his phone. I have never had a 5. Or a 4.' }],
    options: [
      { t: 'Stop. Send me your sheet, I will find out who got revision 5.', best: true, say: 'Sent. I will do ceilings until I hear from you, they are white in every revision.', fx: { quality: 2, schedule: 1 }, after: { in: 120, from: 'pc-jun', say: 'Revision 5 went to Dee\u2019s old email address. That was us. I am pulling every old sheet on Level 1 and fixing the list for all 31 trades.', fx: { quality: 2, cost: -1 } } },
      { t: 'You must work to the latest drawing. Paint the rooms again.', say: 'At my cost? I have your transmittal here, and there is no 5 on it. See you at the change meeting.', fx: { team: -3, cost: -1 } },
      { t: 'Ask Tomas if he can live with green. It is a nice green.', say: 'He did not laugh. Fourteen rooms, 14 signs, matching floors. No.', fx: { schedule: -1 } }],
    miss: { say: 'Dee carried on until somebody told her to stop. It is now 17 rooms.', fx: { cost: -2, quality: -1 } },
    why: 'Wrong work with the right effort usually means a broken document trail. Stop, secure what each side was holding, and find the hole in the distribution before you talk about money. Then check who else is missing the same revision.' },

  { id: 'rfi-answer', title: 'The answer to 0412', from: 'pc-jun', via: 'text', good: true, once: true, place: 'l4-clash', learn: ['process-rfi', 'process-mep-coordination'], roles: ['project-coordinator', 'field-coordinator', 'vdc'],
    when: { time: [450, 1010], day: [2] }, say: 'Priya has answered RFI-0412! Duct goes down to 300 high at grid 4, drain stays, tray moves north. It is an email with a hand sketch. No stamp, no drawing number. Ben wants to start in an hour. Shall I pass it on?',
    options: [
      { t: 'Send it to Ben for layout only. No cutting until it is signed.', best: true, say: 'I am calling Priya now for the stamp. Ben says he can lay out until three.', fx: { quality: 2, schedule: 2 }, after: { in: 90, say: 'Stamped, logged, sent to six trades. Sam is putting it in the model. 0412 is closed. I am having cake.', fx: { schedule: 1, team: 1 } } },
      { t: 'Yes, tell him to go. We have waited long enough for this one.', say: 'He is already cutting.', fx: { schedule: 1, quality: -2 }, after: { day: 1, from: 'hvac-ben', say: 'The official answer came this morning. 325, not 300. I have nine pieces of duct here that nobody wants.', fx: { cost: -2, schedule: -1 } } },
      { t: 'Hold it back until it is official. A sketch is not an answer.', say: 'All right. Ben is asking me every ten minutes and I am not allowed to say why.', fx: { schedule: -1, team: -1 } }],
    miss: { say: 'Jun waited for the stamp and only then told Ben. Correct, and a day slow.', fx: { schedule: -1 } },
    why: 'A sketch is good for layout and bad for cutting. Share it early with a clear label, let the trade check it, and get the signed answer in the log the same day. Then tell everybody who touches that ceiling, not only the one who asked.' },

  // ======== money and paper ====================================================================================
  { id: 'fake-invoice', title: 'New bank details', from: 'pc-jun', via: 'text', place: 'gc-trailer', learn: ['doc-pay-application', 'contract-subcontracts'], roles: ['project-coordinator', 'project-manager'], weight: 1.2,
    when: { time: [450, 1010] }, say: 'Clearline has emailed: new bank account, please use it for this month\u2019s payment, 418,000. Letterhead looks right, signed by their accountant. Accounting pays out at 15:00 and wants a yes from us.',
    ask: [{ t: 'Which address did it come from?', say: 'clearline-glazing.co. Hm. Usually it ends in .com. I did not see that until now.' }],
    options: [
      { t: 'Wait. Call Ana on the number we already have and ask her.', best: true, say: 'Ana says their bank has not changed since 2011. She has gone rather quiet.', fx: { cost: 4 }, after: { day: 1, from: 'pm-dana', say: 'Two other contractors in town paid that account. You saved us 418,000 with one phone call. I have told head office who did it.', fx: { cost: 1, team: 1 } } },
      { t: 'Reply to that email and ask them to confirm it in writing.', say: 'They confirmed. In four minutes. Very friendly people.', fx: { cost: -3 }, after: { day: 2, from: 'glaze-ana', say: 'Where is our money? What new account? I did not write any letter.', fx: { cost: -4, team: -2 } } },
      { t: 'The letterhead is right and Ana needs her money. Say yes.', say: 'Yes sent. It goes out at three.', fx: { cost: -4 }, after: { day: 2, from: 'pm-dana', say: 'The money is gone. The bank cannot get it back. The police know the trick, they see it every week.', fx: { cost: -3, team: -1 } } }],
    miss: { say: 'Jun had a strange feeling and called Ana himself. It was a fraud. Buy that man a coffee.', fx: { cost: 1 } },
    why: 'A change of bank details is confirmed by voice, on a number you already had. Never on the contact in the message. This trick works on construction sites because the sums are large and everyone is in a hurry.' },

  { id: 'not-paid', title: 'My people have not been paid', from: { name: 'Goran', job: 'Taper, crew under Plumbline', hat: '#8d9498' }, via: 'person', place: 'l1-main', learn: ['contract-lien-law', 'contract-subcontracts'], roles: ['project-manager', 'superintendent', 'project-coordinator'],
    when: { time: [450, 1010], day: [2] }, say: 'Excuse me. We are eight tapers, we work for a company under Plumbline. Nobody has paid us for five weeks. Tomorrow we stay at home. I am telling you today because you always say good morning.',
    ask: [{ t: 'Have you got that on paper?', say: 'Time sheets, all signed. And messages from the boss: next week, next week, next week.' }],
    options: [
      { t: 'Let me copy the time sheets. You hear from me before four today.', best: true, say: 'Okay. We stay until four. After that I have to know something.', fx: { team: 3, cost: 1 }, after: { in: 180, from: 'pm-dana', say: 'We paid Plumbline on time, they paid the small company, and there it stopped. Tasha is paying the eight directly, by joint cheque. They are coming in tomorrow.', fx: { schedule: 2, team: 1 } } },
      { t: 'We have paid Plumbline. You must take this up with your boss.', say: 'I have taken it up with him for five weeks. Good. Then good luck with the walls.', fx: { team: -3, schedule: -1 }, after: { day: 2, from: 'pm-dana', say: 'There is a lien on the hospital for 61,000. The bank is holding our whole draw until it is gone. 61,000 is stopping 9 million.', fx: { cost: -3, schedule: -2 } } },
      { t: 'I will make sure you get your money. You have my word on it.', say: 'Your word? Good. I will tell the others that you promised.', fx: { cost: -2, team: 1 } }],
    miss: { say: 'The eight tapers did not come back in the morning. Level 1 has a very quiet corridor.', fx: { schedule: -2, team: -1 } },
    why: 'Unpaid people three levels down still stop your job, and in most places they can put a lien on it. Listen, get the paper, promise only a time for your answer. The fix runs through the contract chain, for example a joint cheque.' },

  { id: 'switchgear-slip', title: 'PO-0117 slips again', from: 'pc-jun', via: 'phone', place: 'b1-south', once: true, learn: ['process-procurement', 'schedule-critical-path', 'process-temporary-services'], roles: ['project-coordinator', 'project-manager', 'scheduler'], weight: 1.2,
    when: { time: [460, 960], day: [2] }, say: 'The switchgear factory just wrote. Another three weeks. That would be the third slip. They say a breaker frame is missing. If so, permanent power on 15 March is gone. Do we tell the owner now, or wait for the new date in writing?',
    ask: [{ t: 'Has anybody seen it with their own eyes?', say: 'No. We only ever get emails. The factory is a five hour drive away.' }],
    options: [
      { t: 'Tell Ruth today what we know, and send Sunny to the factory.', best: true, say: 'I will ask Sunny for his best pair of eyes. And I am writing to Ruth now, two sentences.', fx: { schedule: 2, team: 2, cost: -1 }, after: { day: 2, from: 'elec-sunny', say: 'I was at the factory. The frame is there. It was standing behind the wrong order. They are shipping one week late, not three.', fx: { schedule: 2 } } },
      { t: 'Wait for the date in writing. No need to upset anybody yet.', say: 'All right. I will put it on the list for next week.', fx: { schedule: -2 }, after: { day: 2, from: 'owner-ruth', say: 'The factory\u2019s salesman told me about the three weeks. At a dinner. Why did I hear that from him?', fx: { team: -4 } } },
      { t: 'Send the factory a formal notice of delay with damages today.', ok: true, say: 'It goes out. That protects us. It does not build a breaker frame, though, so somebody should still call them.', fx: { cost: 1, team: -1 } }],
    miss: { say: 'Jun told Dana, and Dana told Ruth. They asked where you were.', fx: { team: -1 } },
    why: 'Bad news keeps getting worse with age. Tell the owner early, with what you know, what you do not know and when you will. Then go and look: a factory visit finds in one hour what twenty emails hide.' },

  // ======== people, and good news ================================================================================
  { id: 'cart-idea', title: 'An apprentice has an idea', from: { name: 'Noah', job: 'Sheet metal apprentice, Northfork', hat: '#2563c9' }, via: 'person', good: true, place: 'l4-corridor', learn: ['trade-hvac', 'process-material-handling'], roles: ['field-coordinator', 'superintendent'],
    when: { time: [440, 980] }, say: 'Do you have a second? We carry every hanger up the ladder one at a time. I drew a cart. Rods, clips, washers, all at the height of the lift basket. Ben says maybe later. I think it saves an hour a day.',
    ask: [{ t: 'How did you get to one hour?', say: 'I counted ladder trips for two days. 46 and 51. It is all in my notebook. Is that weird?' }],
    options: [
      { t: 'Show me the notebook. Build one from scrap and we count again.', best: true, say: 'Seriously? There are two broken drywall carts by the hoist. I only need the wheels.', fx: { team: 3, schedule: 1 }, after: { day: 2, from: 'hvac-ben', say: 'I hate to say it: 46 trips are down to nine. I ordered three more carts. I have told him it was my idea, he laughed.', fx: { schedule: 2, team: 1 } } },
      { t: 'Nice one. Write it down and put it in the suggestion box.', say: 'We have a suggestion box? Where?', fx: { team: -2 } },
      { t: 'Ben is your foreman. If he says later, then it is later.', say: 'Sure. Later. Sorry to bother you.', fx: { team: -2 } },
      { t: 'That is great! I am ordering ten of them for the site today.', say: 'Ten? I have not even built one. What if the wheels do not fit through the door?', fx: { team: 1, cost: -2 } }],
    miss: { say: 'Noah put his notebook back in his pocket. Ben saw it.', fx: { team: -1 } },
    why: 'Somebody who counts ladder trips deserves ten minutes. Try it small and quickly, measure it the same way, and include the foreman so it does not look like you went around him. Ideas stop coming when the first one gets no answer.' },

  { id: 'mockup-pass', title: 'The nurses love it', from: 'arch-tomas', via: 'phone', good: true, once: true, place: 'l1-ed', learn: ['process-mockup', 'process-finishes'], roles: ['qaqc', 'project-coordinator'],
    when: { time: [540, 980], day: [2] }, say: 'Tomas. Eleven nurses went through the sample room this morning. They approved it! They want two things: the sanitizer 300 lower, and one outlet moved to the other side of the bed. Beautiful work, please tell your people.',
    options: [
      { t: 'I tell the crew by name. The two wishes go out as a change today.', best: true, say: 'I will send you the sketch in an hour. And I will come at lunch, I would like to thank the tile setter myself.', fx: { quality: 2, team: 2, cost: 1 }, after: { in: 90, from: 'mill-saoirse', say: 'The architect shook my hand. In 14 years that has never happened. My crew is asking if there are more rooms like that.', fx: { team: 1 } } },
      { t: 'Great news. We will simply move those two things as we go along.', say: 'I trust you. You will tell the electrician, yes? All of them?', fx: { quality: -2 }, after: { day: 2, from: 'elec-sunny', say: 'In half of the rooms the outlet is on the left, and in the other half it is on the right. Which half is wrong?', fx: { quality: -1, cost: -2 } } },
      { t: 'If the room is approved, it stays as it is. Wishes come later.', say: 'But they are asking now. That is what the sample room is for, isn\u2019t it?', fx: { quality: -1, team: -1 } }],
    miss: { say: 'Tomas told the crew himself. The two changes are on a slip of paper on his desk.', fx: { quality: -1 } },
    why: 'A mock-up earns its money when a wish costs two items and not 96. Turn the comments into a written change the same day, freeze the room as the standard, and pass the praise on to people by name.' },

  { id: 'hundred-days', title: 'A prize for no accidents', from: { name: 'Head office', job: 'Kestrel Vale Constructors', hat: '#ffffff' }, via: 'phone', good: true, once: true, place: 'gc-trailer', learn: ['safety-programme', 'safety-incident'], roles: ['hse', 'project-manager'],
    when: { time: [480, 960], kpi: { safety: [74, 100] } }, say: 'Good news from head office. Your site gets a prize: a barbecue and 200 for every worker, if you reach 100 days without a reported injury. We want to announce it today. We thought you would be pleased!',
    options: [
      { t: 'Barbecue now, yes. But pay for hazards reported, not for silence.', best: true, say: 'We had not thought of it that way. Can you send us two sentences for the notice?', fx: { safety: 3, team: 2 }, after: { day: 1, from: IFE, say: 'Fourteen hazard cards since this morning. Two of them are really good. And everyone is asking about the barbecue.', fx: { safety: 2 } } },
      { t: 'Thank you! I will announce it at the toolbox talk tomorrow.', say: 'Great! Everybody will be very careful now.', fx: { team: 1, safety: -2 }, after: { day: 2, from: 'firstaid-omar', say: 'Three people came to me today and asked me not to write anything. One of them could not close his hand.', fx: { safety: -3 } } },
      { t: 'No, thank you. Safety is a duty and should not be rewarded.', say: 'Oh. Well. I will tell them that you do not want a barbecue.', fx: { team: -2 } }],
    miss: { say: 'Head office put up the notice without you. Omar\u2019s first aid room has been very quiet since.', fx: { safety: -2 } },
    why: 'If money depends on zero injuries, you get zero reports, not zero injuries. Reward what people can do: hazards found, fixed and shared. And celebrate good work now, without conditions.' },

  { id: 'early-finish', title: 'Two days early', from: 'plumb-rosa', via: 'radio', good: true, place: 'l3-south', learn: ['schedule-float', 'process-pull-planning', 'process-takt'], roles: ['scheduler', 'superintendent', 'field-coordinator'],
    when: { time: [540, 990], kpi: { schedule: [50, 100] } }, say: 'Rosa. You will not believe it: Level 3 south is done. Two days early, tested, cleaned up. My people want to know what now. And Tasha is not coming until Monday, because that is when it was planned.',
    ask: [{ t: 'Can Tasha come earlier?', say: 'I asked. She could move four people tomorrow, if the board gets a hoist slot.' }],
    options: [
      { t: 'Walk it with Tasha today and sign it over. I get her a hoist slot.', best: true, say: 'She is coming down in ten minutes. And bring the thank you in person, they do not believe me.', fx: { schedule: 3, team: 2 }, after: { day: 1, from: 'dry-tasha', say: 'First boards were up at eight. I have never started a floor early in this building. What do I do with this feeling?', fx: { schedule: 1, team: 1 } } },
      { t: 'Good, then we have two days in reserve. Tasha comes on Monday.', say: 'And until Monday it stands empty. I will put a sign on it: reserve.', fx: { schedule: -1 } },
      { t: 'Then move your whole crew to Level 4 and start there right away.', say: 'Level 4? Where the duct and the drain are fighting for the same hole? My people are fast, but they are not magicians.', fx: { quality: -2, schedule: -1 } }],
    miss: { say: 'Rosa sent her crew to another site for two days. The floor is empty.', fx: { schedule: -1 } },
    why: 'An early finish is only worth something if the next crew hears about it in time. Hand it over formally, clear the material route, and say thank you. Two days that nobody uses are not float, they are gone.' },

  { id: 'wave', title: 'A letter in crayon', from: DESK, via: 'phone', good: true, once: true, place: 'crane-base', learn: ['trade-owner', 'process-respect-on-site'], roles: [],
    when: { time: [480, 960] }, say: 'Marta from the front desk. No truck this time. A girl on our fourth floor watches your crane all day. She has written a letter with crayons: could the crane wave to her? She is having surgery tomorrow. I said I would ask.',
    ask: [{ t: 'What is her name?', say: 'I may tell you her first name if her parents agree. They do. She is called Elsie, and she is six.' }],
    options: [
      { t: 'Tell her to look out at three. Walt will swing the empty hook past.', best: true, say: 'Oh. Give me a moment. Yes. Three o\u2019clock. I will put her in the chair by the window.', fx: { team: 4 }, do: [['sound', 'horn', { volume: .4, delay: 1 }]], after: { day: 1, say: 'Elsie is awake and it went well. She asked first if the crane is still there.', fx: { team: 2 } } },
      { t: 'A lovely idea, but a crane is not a toy and hook time is money.', say: 'Of course. I understand. I will think of something to tell her.', fx: { team: -3 } },
      { t: 'We put her name on the crane in big letters and call the paper.', say: 'Her name, on a crane, in the paper? She is a patient here. I do not think I am allowed to do that.', fx: { team: -1 } }],
    miss: { say: 'Walt heard about it from Omar and waved at three with the empty hook. He says the wind did it.', fx: { team: 2 } },
    why: 'Three minutes with an empty hook, planned, away from people. The crew will talk about it longer than about any bonus. Just keep the child\u2019s name and picture out of it: patients have a right to privacy.' },

  { id: 'first-day', title: 'Alone on Level 4', from: 'vdc-sam', via: 'radio', place: 'l4-landing', learn: ['process-first-week', 'safety-programme'], roles: ['hse', 'superintendent', 'field-coordinator'],
    when: { time: [440, 720] }, do: [['stage', 'rookie']], say: 'Sam, Level 4. There is a young man standing at the hoist with a shiny new hat. First day ever. His foreman went for material an hour ago and told him to make himself useful. He is about to move a scissor lift.',
    ask: [{ t: 'Has he had the orientation?', say: 'Yes, this morning with Omar. He can tell me all the muster points. He has never sat on a lift.' }],
    options: [
      { t: 'Key out of the lift, stay with him. I am finding him a partner.', best: true, say: 'Key is in my pocket. His name is Eddie. He is relieved, I think.', fx: { safety: 3, team: 2 }, after: { in: 150, from: IFE, say: 'Eddie has a green sticker on his hat now and an old hand beside him. New people get that for their first month. Good catch.', fx: { safety: 1 } } },
      { t: 'He had the orientation, so he may work. The foreman will be back.', say: 'He has just driven the lift into a door frame. Slowly. But still.', fx: { safety: -4, quality: -1 } },
      { t: 'Send him down to the gate until his foreman turns up again.', ok: true, say: 'He is on his way down. Safe, yes. He looks as if he did something wrong.', fx: { safety: 1, team: -1 } }],
    miss: { say: 'Sam showed him the model for an hour. He can now find clashes, but he still has no partner.', fx: { safety: -1 } },
    why: 'New people get hurt far more often in their first weeks, mostly while trying to look useful. Orientation is a start, not a permit for machines. Give him a face to ask, a visible mark and one task he can do well.' },

  { id: 'tired-driver', title: 'He has been up since three', from: 'rig-tess', via: 'radio', place: 'laydown', learn: ['machine-telehandler', 'safety-programme'], roles: ['hse', 'superintendent'],
    when: { time: [540, 990] }, say: 'Tess, yard. The telehandler driver has now clipped the same rack twice. He is not drunk, I sat with him. New baby, awake since three, and he did a night shift for his cousin. He says he needs the hours.',
    options: [
      { t: 'He is off the machine, quietly. Find him ground work for today.', best: true, say: 'He almost said thank you. He is sorting slings now, sitting down.', fx: { safety: 3, team: 2 }, after: { day: 1, say: 'He slept nine hours. He has brought photos of the baby, and he has shown them to everyone. Twice.', fx: { team: 1 } } },
      { t: 'Give him a coffee and ten minutes, then he can carry on slowly.', say: 'Coffee makes a tired man into a tired man with coffee.', fx: { safety: -3 }, after: { in: 50, say: 'Third time. This time it was not the rack, it was a bundle of rebar, and I was standing next to it.', fx: { safety: -3, cost: -1 } } },
      { t: 'Send him home without pay. Then he learns to say it earlier.', say: 'He will learn that the next time he will not tell me.', fx: { safety: 1, team: -3 } }],
    miss: { say: 'Tess took his key away. He did not argue. That says enough.', fx: { safety: -1 } },
    why: 'Someone who has been awake too long reacts like someone who has been drinking. Take him off the machine at once and without a scene, keep his pay in mind, and talk about shifts tomorrow, when he is awake.' },
];
