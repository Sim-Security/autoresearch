// The question bank. Plain text on purpose, so anybody can fix a line without knowing JavaScript.
//   # Category @default-topic
//   ? id | @topic-if-different | level       (the id becomes q-<id>; level 1 = first week, 2 = first months, 3 = think it through)
//   Question. " // " starts a new line, used for small tables.
//   + right answer    - wrong answer (three of them)
//   ! why
// Write the right answer first. Its place on screen comes from the id, so it stays the same between visits and favours no letter.
// Options that all start with a number (or a weekday) are kept in the order they are written, so put those in ascending order.
import { topicFor } from './glossary.js';
const TEXT = `
# Reading drawings and specs @doc-drawings
? rcp-mirror | 1
You lay a reflected ceiling plan over the floor plan of the same room. How do left and right compare?
+ They match, because the ceiling is drawn as if the floor were a mirror
- They are swapped, because you are looking up at the ceiling from below
- They match only after you turn the ceiling plan through 180 degrees
- They are swapped, except on sheets that also carry a north arrow
! A reflected ceiling plan lines up with the floor plan on purpose, so a light over the bed on one sheet is over the bed on the other. You can put a finger on the same spot on both.
? title-block | 1
A foreperson hands you a sheet and asks if the 2,400 dimension is right. What do you check first?
+ The revision in the title block against the current drawing log
- The scale bar against a ruler, in case the print has shrunk
- The 2,400 against a tape, in case the wall is already there
- The name of the person who printed the sheet for the crew
! The most common reason a dimension is "wrong" is that the sheet is old. Confirm that you both hold the current revision before you argue about the number on it.
? missing-dimension | 1
A partition has no dimension on the plan and the framer wants to start. What is the right move?
+ Work it out from the other written dimensions, or ask the architect
- Measure it on the print with a scale ruler and round to 10 mm
- Copy the dimension from a room that looks the same on the plan
- Let the framer choose, because the wall carries no load at all
! Prints shrink, stretch and get copied at half size, so nobody builds from a scaled dimension. If the written numbers around it do not give the answer, a short RFI does.
? detail-bubble | 1
A bubble on a plan has 5 in the top half and A-512 in the bottom half. Where does it send you?
+ To detail 5, which is drawn on sheet A-512
- To sheet 5 in the set that starts at A-512
- To room 5, as shown on floor plan A-512
- To revision 5, issued only for sheet A-512
! In the usual form the detail number is on top and the sheet number is below. Follow every bubble around your area before you say that something is not shown.
? dimension-bust | 2
Three dimensions read 2,350 + 2,400 + 2,350. The overall dimension on the same line reads 7,200. What do you do?
+ Send an RFI, because the parts and the total differ by 100 mm
- Use the overall dimension and make the middle room 100 mm wider
- Use the three parts, because small dimensions are more accurate
- Split the 100 mm between the three rooms and note it on the plan
! The parts add up to 7,100. Someone knows which wall can move and which one has a door, a shaft or a headwall behind it, and that person is the designer. Send a sketch with both options.
? plan-vs-detail | 2
The floor plan shows a 150 mm curb and the detail shows 200 mm. What decides which one to build?
+ The order of precedence in the contract, confirmed with an RFI
- The floor plan, because every trade on the site uses that sheet
- The smaller size, because it is easier to add than to remove
- Whichever sheet was printed last, because it is the newest one
! Most contracts say which document governs, and larger-scale details often come ahead of small-scale plans. Use that as your proposed answer, but get the conflict fixed on paper so the next crew does not trip over it.
? door-tag | 1
A plan shows a door tagged 104A. Where do you find its fire rating and hardware set?
+ In the door schedule, on the row for 104A
- In the reflected ceiling plan for Room 104
- In the finish schedule, under Room 104
- In the general notes, on the first sheet
! A door schedule is a table with one row per opening: size, type, frame, rating and hardware set. It is also the quickest way to count how many doors are still missing something.
? duct-elevation | @process-layout | 2
Top of slab on Level 4 is at 13.500 m and the flooring is 10 mm thick. The bottom of a duct must be 2,900 mm above the finished floor. What elevation do you shoot?
- 16.390 m
- 16.400 m
+ 16.410 m
- 16.500 m
! 13.500 + 0.010 + 2.900 = 16.410. "Above finished floor" starts at the top of the flooring, not at the bare slab. On floors with a thick topping, missing that step puts every hanger out.
? plenum-height | 2
Floor to floor is 4,500 mm, the slab above is 300 mm thick and the ceiling is at 2,750 mm. How much height is there between the ceiling and the underside of the slab?
- 1,200 mm
+ 1,450 mm
- 1,750 mm
- 2,050 mm
! 4,500 - 300 - 2,750 = 1,450 mm. Then beams, sprinkler clearance, light fixtures and the grid take their share, which is why a corridor feels full long before it is.
? scale-reading | 1
On a full-size print at 1:50, a corridor measures 64 mm wide. About how wide is it in real life?
- 1.28 m
+ 3.2 m
- 6.4 m
- 12.8 m
! 64 x 50 = 3,200 mm. Use this to get a feel for size or to spot a mistake, never to lay out work. For layout, only the written dimension counts.
? half-size | 2
A set marked 1:50 was printed at half size. Somebody measures a wall on it with a 1:50 scale ruler. What do they read?
+ Half the real length
- The real length
- Twice the real length
- A quarter of the real length
! At half size a 1:50 sheet is really 1:100, so the ruler shows half of what is there. Look for the half-size note or check a known grid spacing. On this tower the grid is 9 m.
? grid-reference | 1
Which of these is the most useful location for a deficiency on this project?
+ Level 4, corridor side of grid C4, 2.6 m above floor
- Level 4, on the wall near the big duct by the window
- The fourth floor, about halfway down on the left side
- In the area where the electricians were last Tuesday
! Grid lines never move and everybody has them on the same sheet. Level, grid and height let a person who has never been there walk straight to it with a ladder.
? revision-cloud | 2
A revised sheet arrives with one cloud around a door. What else do you do before you send it out?
+ Compare the whole sheet with the old one, because clouds miss changes
- Send only the clouded part, so the crews do not have to read it all
- Ask each trade to check the sheet and report what they find by Friday
- Remove the cloud, so that nobody mistakes it for part of the detail
! Clouds are drawn by hand and people forget. An overlay of old and new takes five minutes. Then tell each trade what changed for them, in words, instead of just forwarding a file.
? spec-or-drawing | @doc-specifications | 1
You need to know how many test cylinders to take from a pour. Where is it written?
+ In the concrete spec section, under field testing
- On the structural floor plan, beside the slab edge
- On the concrete ticket, in the box for the volume
- In the subcontract, on the schedule of values page
! Drawings show where and how much. Specs say how good and how it is proved. Field testing normally sits in part 3 of the section, called execution.
? masterformat | @doc-specifications | 1
You are looking for the spec for the air handling units. Which MasterFormat division do you open?
- 03
- 09
+ 23
- 26
! 23 is heating, ventilating and air conditioning. 03 is concrete, 09 is finishes and 26 is electrical. Learn about ten division numbers and half of your document hunting is gone.
? spec-part-one | @doc-specifications | 2
A trade asks which samples and warranties it must send in for flooring. Which part of the spec section lists them?
+ Part 1, general
- Part 2, products
- Part 3, execution
- Part 4, closeout
! Sections normally have three parts. Part 1 covers paperwork such as submittals, mock-ups and warranties, part 2 the products and part 3 the installation and testing. There is no part 4.
? sleeve-shear-wall | @trade-concrete | 2
A mechanical drawing shows a 400 mm opening through a core wall. The structural drawings show nothing there. What next?
+ Ask the structural engineer before the wall is formed and tied
- Form the opening, because the mechanical drawing is approved
- Pour the wall solid and core the opening when the pipe arrives
- Move the opening to where fewer reinforcing bars are in the way
! A core wall carries wind and earthquake loads, so an opening needs extra bars around it or may not be allowed at all. Before the pour it costs a sketch. After the pour it costs scanning, coring and an apology.
? vif | 1
A millwork drawing says VIF beside the width of an alcove. What is it telling you?
+ Measure the finished alcove before the cabinet is made
- The width is fixed, so build the alcove to suit the cabinet
- The view is in full, so the detail shows the real size
- The width was verified, so nobody has to check it again
! VIF means verify in field. The note moves the risk to whoever skips the measurement. Board, tile and tape easily use up 15 mm on each side.
? section-use | 2
Which drawing is the best place to see if a beam, a duct and the ceiling can share the same space?
+ A section cut through that corridor
- An elevation of the corridor wall
- The floor plan of the level below
- The room finish schedule for the floor
! A section shows heights as if the building were sliced open. A plan shows that things cross, and only a section or the model shows that they do not fit.
? typical-note | 2
A detail is marked TYP. At one door the wall above is much thicker than in the detail. What is the safe reading?
+ The detail may not apply there, so ask before you build it
- The detail applies there too, because typical means everywhere
- The detail is only an example, so the crew may choose its own
- The detail is old, so the thicker wall must be a site mistake
! Typical means "wherever the same condition occurs". A thicker wall is a different condition. The expensive mistakes hide in the one place that is not like the others.

# RFIs, submittals and records @role-project-coordinator
? rfi-good | @process-rfi | 1
Which RFI is most likely to get a fast and useful answer?
+ One issue, location, marked-up photo, proposed fix and date needed
- All the open questions on Level 4, collected into one long letter
- One line that says the corridor does not work, and please advise
- A full history of the problem, with every email since the first day
! The designer can approve a good proposal in minutes. A vague question comes back with a question. Five issues in one RFI wait for the slowest answer.
? rfi-already-answered | @process-rfi | 1
A trade sends you a question that is answered in the general notes on the first sheet. What do you do?
+ Point them to the note and do not send the RFI on
- Send it on, because every question has to be logged
- Answer it yourself from memory to save everyone time
- Send it on and copy the note into the question as well
! Each needless RFI costs the design team time and makes the real ones slower. Look in the drawings, notes and specs first. It is also the fastest way to learn the job.
? rfi-verbal | @process-rfi | 2
On a site walk the architect says, "Just move it 200 mm, that is fine." What do you do with that?
+ Write it up the same day and get it confirmed as an RFI answer
- Move it, because the architect said so in front of witnesses
- Wait until the next drawing issue shows the thing 200 mm over
- Ask the trade to move it and to keep a note for its own files
! The answer may be right, but nobody can price it, pass it on or defend it later. A two-line RFI with "as discussed on site today" turns a chat into an instruction.
? rfi-cost | @process-change-order | 2
An RFI answer tells the plumber to use a different, more expensive valve. What has to happen as well?
+ Give notice that it has a cost and open a potential change order
- Nothing, because an RFI answer is already a change to the price
- Ask the plumber to carry it, because the answer came in writing
- Hold the answer back until the owner has agreed to pay for it
! An RFI answer clarifies the design. It does not change the contract price. If the work costs more, say so in writing right away and log it, or the money quietly becomes yours.
? rfi-aging | @process-rfi | 2
RFI-0412 has been open for nine days and the duct crew reaches that corridor in four working days. What is the best next step?
+ Call the engineer, agree on a date and offer a proposed solution
- Send a second RFI with the same question and mark it as urgent
- Tell the duct crew to go around it and to leave a gap for later
- Wait for day ten, because the contract allows ten working days
! An open RFI is a constraint, and a log does not chase anybody. A ten-minute call with the model on screen usually settles it. Then confirm it in the RFI and tell the crew.
? rfi-vs-submittal | @process-submittals | 1
The tile supplier wants to know if its grey tile is acceptable. What is the correct route?
+ A submittal with the product data and a sample
- An RFI that asks the architect to approve a grey
- A change order that names the new tile and price
- A call to the owner, who will live with the colour
! An RFI asks about the design. A submittal shows what a trade intends to supply and asks for a review against the design. If the tile is a different brand from the spec, it is also a substitution request.
? submittal-order | @process-submittals | 1
Shop drawings for the door frames come in from the trade. Who should look at them first?
+ The general contractor, before they go to the architect
- The architect, before the general contractor sees them
- The owner, because the hospital will use these doors
- The installer on site, at the time the frames arrive
! The contractor checks field dimensions, completeness and coordination with other trades first. Passing on a poor submittal wastes a two-week review to learn what you could have seen in ten minutes.
? approved-as-noted | @process-submittals | 2
A pump submittal comes back "reviewed as noted" with a new motor voltage in red. The supplier asks if it can start. What do you say?
+ Yes, with the noted voltage, and send me the corrected data
- Yes, build it as submitted, because the stamp is a yes stamp
- No, nothing may start until a clean copy has been stamped
- No, a note in red always means that it has to be resubmitted
! "As noted" lets the work go ahead only if the notes are followed. Most mistakes happen when the stamp travels to the factory and the note does not. Tell the electrician about the voltage as well.
? revise-resubmit | @process-submittals | 2
The curtain wall drawings come back "revise and resubmit". The fabricator offers to start cutting anyway to save time. What is the risk?
+ They would cut metal to a design that has not been accepted
- They would finish early and need more storage space on site
- They would lose the right to send in any further drawings
- They would have to give the owner a discount for the change
! That stamp stops fabrication. If the comments change a mullion or an anchor, the cut metal is scrap and the delay is longer than the review. Ask what can be released separately, with the architect's written agreement.
? submittal-leadtime | @process-submittals | 3
Air handlers must be on site on 1 March. Fabrication takes 20 weeks, shipping 2, the design review 3 and your own check 1. How many weeks before 1 March must the trade hand you the submittal?
- 20 weeks
- 22 weeks
- 25 weeks
+ 26 weeks
! 20 + 2 + 3 + 1 = 26 weeks, and that assumes that it passes the first time. Add one review cycle for anything complicated. This sum is the whole reason for a submittal register.
? approval-responsibility | @process-submittals | 2
An approved shop drawing shows a duct 100 mm too wide for the shaft. The duct arrives and does not fit. Who normally owns the problem?
+ The trade, because the review does not check field dimensions
- The architect, because the stamp takes over the responsibility
- The owner, because the owner pays for the design and review
- The shipper, because the duct was fine when it left the shop
! A review checks general agreement with the design. Dimensions, quantities and fit stay with the contractor and the trade. That is why somebody measures the shaft before the drawing is sent.
? substitution | @process-submittals | 3
A trade submits a different brand of flooring and does not mention it. You notice it. What do you do?
+ Return it and ask for a proper substitution request that compares the two
- Forward it and let the architect find the difference during the review
- Accept it if the price is lower, since the owner will get the benefit
- Reject the trade from the project for trying to deceive the architect
! A substitution may be fine, even better, but the design team has to know it is one. An unmarked change that slips through review can be rejected after 2,000 square metres are down.
? superseded | @process-document-control | 1
You find last month's drawing taped up in a gang box. The slab edge has moved since then. What do you do first?
+ Take it down, replace it and check what was built from it
- Write "old" across it in pencil and leave it for reference
- Send an email that asks all trades to use current drawings
- Leave it, because the trade is responsible for its own paper
! An old drawing on a wall is a deficiency waiting to be poured. Replacing it is half of the job. The other half is finding out if somebody already used it.
? daily-report | @role-superintendent | 1
Which sentence belongs in a daily report?
+ Crane down 13:10 to 15:40, wind 52 km/h, steel crew of 6 on standby
- The steel crew was lazy again and lost most of the afternoon today
- Everything went well, and nothing much happened on site this week
- We will finish the steel by Friday if the weather is good to us
! Facts, times, numbers and names. No opinions, no guesses. If wind days become a claim in two years, this one line is the evidence.
? photo-record | @process-closeout | 2
The walls in Room 312 close tomorrow. Which photo will be worth the most in ten years?
+ The open wall with room number, tape measure and pipes in view
- A close-up of one shiny valve, with the lens as near as it gets
- The finished wall after taping, with the date and time on it
- A wide shot of the corridor that shows how tidy the floor was
! Somebody will want to drill into that wall one day. A photo helps only if it shows where it was taken, how far things are from the corner and what is there.
? redlines | @process-closeout | 2
How often should the trades mark up their as-built drawings?
+ As the work is done, checked monthly with the pay claim
- Once, in the last month, when all the work can be seen
- Never, because the model already shows what was planned
- Only when the owner sends a letter that asks for a copy
! A drain buried in March cannot be measured in December. Many projects check redlines before they agree to the monthly claim, because it is the only day when everybody finds the time.
? asi-with-cost | @process-change-order | 3
An ASI arrives "with no change to price or time". The electrician says it adds 60 outlets. What do you do?
+ Tell the architect in writing that it has a cost, before the work starts
- Build it, because an ASI is an order and the contractor has to obey it
- Build it now and add the cost to the claim at the end of the project
- Ignore it, because an instruction without a price is not a valid one
! By going ahead without a word you may accept that it is free. A short note, "this affects cost, pricing follows, please confirm how to proceed", protects everybody and keeps the relationship clean.
? transmittal | @process-document-control | 1
Why log which drawings were sent to which trade, and on what date?
+ To prove who had which revision when the work was built
- To count how much paper the project uses in each month
- To let the architect see how often each sheet is used
- To charge the trades for every set that they ask for
! When something is built to an old revision, the first question is whether the trade had the new one. The log answers it in a minute, in whichever direction.
? field-dimension | @trade-millwork | 2
The nurse station takes 8 weeks to make and the walls will be finished in 7. The schedule needs it in 9. What is a sound plan?
+ Agree on guaranteed dimensions now and build the walls to them
- Order from the plan and trim the counter on site if it is long
- Wait for the finished walls, then ask for a two-week rush job
- Order it 50 mm smaller on each side and fill the gaps later
! This is called a hold-to dimension. The shop starts on time, and the framer and the board crew now have a number that they must hit. Somebody has to check it at framing, not at delivery.
# Concrete and formwork @trade-concrete
? truck-count | 1
Pour 14 on Level 6 is 210 cubic metres. Each truck carries 8 cubic metres. How many truckloads is that?
- 21
- 25
+ 27
- 32
! 210 / 8 = 26.25, so 26 full trucks and a small one. Tell the plant that the last load depends on what is left to fill, and let the foreperson measure that before truck 25.
? truck-spacing | 2
The pump places 40 cubic metres an hour and each truck carries 8. How far apart should the trucks arrive?
- 5 minutes
- 8 minutes
+ 12 minutes
- 20 minutes
! 40 / 8 = 5 trucks an hour, so one every 12 minutes. Closer together, they wait and age in the street. Further apart, the pump stops and you risk a cold joint.
? pour-area | 2
A slab is 24 m by 30 m and 300 mm thick. With 5% extra for waste, about how much concrete do you order?
- 206 cubic metres
- 216 cubic metres
+ 227 cubic metres
- 259 cubic metres
! 24 x 30 x 0.30 = 216, and 5% more is about 227. Add beams and drop panels and take off big openings. Always redo this sum yourself, even when somebody hands you a number.
? cubic-yards | 2
A US set shows a slab of 54 ft by 60 ft, 10 in thick. How many cubic yards is that, before waste?
- 67 cubic yards
- 90 cubic yards
+ 100 cubic yards
- 120 cubic yards
! 54 x 60 x 10/12 = 2,700 cubic feet, and there are 27 cubic feet in a cubic yard. Forgetting to turn the inches into feet is the classic mistake.
? water-on-site | @process-concrete-testing | 1
The finishers say the mix is too stiff and ask the driver for more water. What is the right answer?
+ No, call the supplier about a superplasticizer that the mix allows
- Yes, as long as the driver adds it slowly and spins the drum well
- Yes, because water only affects the surface and dries out by itself
- No, send the truck back and order a new mix design for the next day
! Extra water makes concrete easier today and weaker for life. Some specs let the supplier add water once, up to the design limit, before the tests. Nobody adds it by eye.
? slump-meaning | @process-concrete-testing | 1
What does a slump test tell you?
+ How wet and workable this load is, compared with what was ordered
- How strong the concrete will be when it is twenty-eight days old
- How much air is in the mix, so that frost will not damage the slab
- How far the forms will sag when the full pour is sitting on them
! Slump is a quick check for consistency. A load that is far from the others has a different water content, admixture or age. Strength is proven later with cylinders.
? cylinders-care | @process-concrete-testing | 2
You see fresh test cylinders standing in the sun beside the truck route. Why should you care?
+ Heat and shaking spoil them, so good concrete could fail its test
- They belong to the lab, so the site is not allowed to touch them
- They look untidy, and the owner is coming for a visit after lunch
- They may dry faster and show a strength that the slab lacks later
! In their first day or two cylinders need a level spot at a controlled temperature, out of the traffic. A false low result can stop the job for weeks while everybody cores the slab.
? cold-joint | 2
The pump breaks down in the middle of a slab pour and the repair will take two hours. What is the main worry?
+ The concrete in place sets and the next load will not bond to it
- The pump hose dries out, so a longer hose has to be brought to site
- The trucks have to leave, and the plant will charge for the waiting
- The slab cools down too much, and the finish will be a darker grey
! That plane is a cold joint. A pre-pour plan names a backup pump and the place where the pour may stop, with a proper bulkhead, if the worst happens. Ask for both before the first truck.
? stop-location | @process-pre-pour | 3
Rain stops a slab pour halfway. Who decides where the construction joint goes?
+ The structural engineer, ideally agreed before the pour began
- The pump operator, who knows how far the boom can still reach
- The finishers, because they have to trowel the edge afterwards
- The superintendent, at the spot where the last truck ran out
! Joints belong where the shear forces are low, often near the middle third of a span, and the bars must run through. An agreed line on the pour drawing turns a crisis into a plan.
? vibrator-use | 2
Which way of using a vibrator in a wall pour is correct?
+ In and out vertically at regular spacing, into the layer below
- Laid flat on the bars, so that it shakes the whole cage at once
- Dragged sideways, to spread the concrete along to the far end
- Held in one place until water and fine paste rise to the surface
! The probe removes air and joins the layers. Dragging separates the stones from the paste. Too long in one place does the same. Too little leaves honeycombing.
? honeycomb | @quality-ncr | 2
The forms come off a column and you see stones with gaps between them near the base. What comes first?
+ Leave it open, photograph it and get the engineer to look at it
- Patch it with grout today, before the consultant's walk tomorrow
- Paint it grey, because the column will be covered with board later
- Break the column out, because honeycombing always means it is lost
! The gap may be 10 mm deep or it may go to the bars. The engineer decides on the repair. Covering it first turns a repair into a trust problem.
? curing-why | @process-curing | 1
Why do crews keep a new slab covered and wet for days?
+ Cement needs water and warmth to keep gaining strength
- The cover keeps the slab clean until the framers arrive
- A wet slab weighs more, and that settles the shores down
- The water washes out the dust that the trowels left there
! Concrete does not harden by drying. It hardens through a reaction that needs water. If the surface dries too soon it cracks, dusts and stays weak.
? curing-days | @process-curing | 2
You pour on Thursday 8 October. The spec asks for seven calendar days of wet curing. When can the curing end?
- Tuesday 13 October
+ Thursday 15 October
- Friday 16 October
- Monday 19 October
! Seven calendar days after Thursday is the next Thursday. Concrete does not know about weekends or holidays, so curing sits on a seven-day calendar in the schedule. That means somebody works on Sunday.
? cold-weather | @process-curing | 2
The forecast for the night after the pour is minus 6 degrees. What has to be in the plan?
+ Insulated blankets or heat, and thermometers on the slab
- A thicker slab, so that the frost only reaches the top part
- Extra water in the mix, because cold concrete gets too stiff
- A later start, because concrete sets faster when it is cold
! Concrete that freezes in its first day can lose a large part of its strength for good. Below about 5 degrees the cold weather rules start. Check edges and corners, because they cool first.
? strip-when | @process-reshoring | 2
When can the forms and shores under a new slab come down?
+ When tests show the strength the engineer set, and reshoring is ready
- When twenty-eight days have passed, because that is the test age
- When the crew needs the panels for the next floor on its schedule
- When the top of the slab is dry and hard enough to walk across it
! Strength decides, not the date. In cold weather it takes longer. The engineer also says how many floors of reshores must stay below, because the young slabs share the load.
? reshore-removed | @process-reshoring | 3
On Level 4 you find six reshores leaning against a wall. The duct crew moved them to pass with a lift. What do you do?
+ Clear the area, stop loading above and call the formwork lead
- Put them back yourself and turn the screws until they are tight
- Leave them out, because the slab has clearly held without them
- Ask the duct crew to put them back once the duct is finished
! Those posts carry part of the new floors above. Loads have moved in the meantime, so jacking them back by feel can damage the slab. The formwork engineer decides on the order.
? low-seven-day | @process-concrete-testing | 3
The seven-day cylinders from a column pour come back lower than usual. What is a sensible reaction?
+ Tell the engineer, check the records and hold loads until later tests
- Do nothing, because only the twenty-eight-day result has any value
- Demolish the columns right away, before more floors are on the top
- Ask the lab to test again until one of the results is high enough
! Seven-day tests are an early warning, not a verdict. Look at the tickets, the added water, the curing and the cylinder storage. Hold tests, cores or more time may solve it, and early notice keeps options open.
? rebar-cover | @trade-rebar | 1
Why must rebar keep a set distance from the surface of the concrete?
+ The cover protects the steel from rust and from fire
- The cover lets the finishers trowel without hitting it
- The cover makes the bars easier to find by scan later
- The cover saves steel, because the bars can be shorter
! That is what chairs and spacers are for. Bars lying on the form are a serious defect, because the first rain and salt after a crack go straight to the steel.
? pre-pour | @process-pre-pour | 1
What is the last thing that should happen before the first truck empties into the pump?
+ Every trade signs the pre-pour checklist and the holds are closed
- The first cylinders are cast from the concrete left in the drum
- The next floor's formwork drawings are sent out for the review
- The finishers start to set up the lights and machines for tonight
! Bars, sleeves, embeds, edges, cleanliness, shores, weather, pump position and access are all checked while they can still be changed. After the first truck, a missing sleeve is a coring job.
? missing-sleeve | @process-sleeves | 2
At 04:40 before a 05:00 pour, you notice that a 150 mm sleeve is missing. The plumber is on site. What is the best call?
+ Hold that corner, get the sleeve set and checked, then release it
- Pour as planned and core the hole next week, since it is only one
- Cancel the whole pour, because the checklist cannot be signed now
- Tell the plumber to push the sleeve in while the concrete is wet
! Trucks are on the way, so work on the problem and not on blame. A sleeve takes 20 minutes. The pour starts at the far end. Coring needs scanning, the engineer's approval and a crew on two floors.
? core-drill | @process-coring | 2
A plumber wants to core a 100 mm hole in the finished Level 5 slab. What must happen before the drill starts?
+ Scan the slab, get the engineer's approval and clear the floor below
- Mark the hole, start with a small bit and stop if metal shavings come
- Ask the framers if they need the area, and lay plastic for the water
- Check that the drill has a permit, because coring counts as hot work
! A cut bar or a cut tendon cannot be put back. The core falls through at the end, so somebody has to guard the area below, not just put up tape.
? hole-near-column | 3
An electrician asks to add four holes right beside a column in a flat slab. Why is this the worst place?
+ The slab passes its load into the column there and may punch through
- The column base plate takes the space that the conduits would need
- The concrete is thinner there, because the forms sag at the columns
- The formwork crew needs that spot clear to climb to the next floor
! It is called punching shear. The bars and the concrete around the column carry the whole bay, so openings there need the engineer, extra steel or another route.
? washout | @role-hse | 2
Where may the concrete trucks wash out their chutes?
+ In a lined washout area that is set up for it
- At the gate, so that the mud washes off as well
- Beside a catch basin, so that the water drains
- On the gravel, where the slurry helps bind stone
! Washout water is strongly alkaline. It burns skin and kills fish. One truck at a storm drain can bring a fine, a clean-up bill and a call from the city.
? embed-order | 3
An embed plate for the curtain wall is 40 mm lower than drawn, found the day after the pour. What first?
+ Survey it, tell the engineer and the glazing trade, then agree a fix
- Tell the glazier to use a longer bolt when the first unit comes up
- Chip the slab edge down until the plate sits at the right elevation
- Weld a second plate on top and leave a note on the as-built drawing
! Glazing anchors allow only small movements up, down, in and out. Found today, the anchor can be redesigned in the shop. Found on the day the units are hoisted, the crane waits.
? flatness | @trade-flooring | 2
FF numbers in the spec describe the slab. Why does the flooring trade care about them?
+ They show how flat it is, and bumps show through thin flooring
- They show how fast it dries, so that the glue can be put down
- They show how fire-resistant it is under the finished flooring
- They show how full the pour was, compared with the ticket total
! FF is flatness, FL is levelness. They are measured within days of the pour. A slab that misses the number needs grinding or a leveller, and somebody has to pay for it.

# Structural steel @trade-structural-steel
? anchor-rods | @process-anchor-rod-survey | 2
A survey shows that one anchor rod is 25 mm out of place. The steel arrives on Monday. What do you do?
+ Send the survey to the engineer and fabricator for an approved fix
- Heat the rod with a torch and bend it over until the plate drops on
- Cut the rod off and drill in a new one of the same size beside it
- Burn a larger hole in the base plate after the column has arrived
! Heating or cutting can ruin the steel that holds the column down. With a survey in hand, the fabricator can slot the plate in the shop, and that takes an hour, not a crane day.
? erector-needs | @trade-structural-steel | 2
What should the steel erector have in writing before the first column is set?
+ Proof that the footings and anchor rods are strong enough and located
- Proof that the fireproofing has been bought and the colour confirmed
- A list of all the bolts that will be used in the last frame of the wing
- A letter from the owner that says that the noise will be acceptable
! A free-standing column is held up by its anchor rods and the young concrete below. In the United States OSHA requires a written notice about the concrete strength. It is good practice everywhere.
? snug-tight | @process-high-strength-bolting | 2
What does "snug tight" mean on a bolted steel joint?
+ The plates are pulled into firm contact, with no set tension
- The bolt is turned until its end breaks off in the wrench
- The nut is turned by hand until it cannot be moved further
- The joint is full strength and does not need an inspection
! Many joints are designed for snug-tight bolts. Others need a set tension, by turning the nut a set amount or with twist-off bolts. The drawings say which joint is which.
? tc-bolt | @process-high-strength-bolting | 2
At a joint with tension control bolts you see several bolts that still have their splined ends. What does this suggest?
+ They have not been tensioned yet, so the joint is not finished
- They are the better ones, because the ends protect the threads
- They were put in upside down and have to be turned the other way
- They belong to another joint and were stored here for the shift
! The wrench twists the end off at the right tension. A missing spline is still not full proof, because the bolts need a sequence and proper storage. A spline that is there is a clear question.
? plumb-frame | @process-plumbing-the-frame | 2
Why is the frame plumbed before the final bolts are tightened and the deck goes on?
+ Once it is bolted and decked, it can no longer be pulled straight
- Tight bolts would stretch if the crane moved the beams afterwards
- The deck sheets are cut to size on the ground, before the frame is up
- The surveyor can only see the columns while the bolts are still loose
! Guy cables pull the frame to line while there is still play in the holes. A frame that leans 20 mm becomes a curtain wall problem and an elevator problem months later.
? camber | @trade-structural-steel | 2
A beam arrives with a slight bow in it. The crew wants to send it back. What do you check first?
+ If the drawing calls for camber, with the bow facing up
- If the truck was overloaded and bent it on the way here
- If a straight beam of the same size is left in the yard
- If it will flatten out once all the bolts are tightened
! Many long beams are bent upwards in the shop on purpose, so that they come level under the weight of wet concrete. Look for the camber on the shop drawing and for a "top" mark.
? deck-bundles | @process-metal-deck | 2
Where should the crane land a bundle of metal deck on a frame?
+ Over the beams at the marked spot, on a frame ready for the load
- In the middle of the bay, so that the crew can reach every corner
- On the sheets already laid, because they spread the weight better
- At the edge of the floor, where the next crane pick can grab it
! Loose deck carries almost nothing until it is fastened. The erection drawing shows where bundles may land. A bundle in the wrong place has brought frames down.
? shear-studs | @process-shear-studs | 2
Why are shear studs welded through the deck to the top of the beams?
+ To make the slab and the beam work together as one member
- To hold the rebar at the right height during the slab pour
- To give the finishers a mark for the top of the concrete
- To earth the frame, so that lightning can reach the ground
! With studs a smaller beam carries the same floor. Inspectors look for a full weld around the base and strike some to hear the ring. A suspect stud is bent over to test the weld.
? web-hole | @trade-structural-steel | 3
You find a fresh torch-cut hole in a beam web with a pipe through it. Nobody can show you a drawing. What now?
+ Stop work there, record it and get the structural engineer to it
- Ask the plumber to smooth the edges, so that no cracks can start
- Accept it, because holes in the web are weaker than in a flange
- Cover it with fireproofing, so that the inspector will not see it
! Webs can have openings, but the engineer chooses the size, the place and the reinforcement. This needs an NCR and a calculation, and a talk about who gave permission.
? fireproof-damage | @trade-fireproofing | 1
The pipe crew scraped fireproofing off a beam to fit a clamp. What has to happen?
+ The fireproofing gets patched and checked before the ceiling closes
- Nothing, because a small bare spot does not matter in a big fire
- The clamp has to be moved, because steel must never be touched
- The pipe crew paints the bare steel red, so that it does not rust
! Steel loses strength quickly in a fire, and the thickness was tested as a whole. Plan for it: clamps first where possible, patch after, and inspect before it is hidden.
? mill-cert | @process-inspections | 2
A mill certificate is missing for a delivery of columns. Why does this matter?
+ Without it you cannot show that the steel has the specified grade
- Without it the crane operator is not told how heavy the piece is
- Without it the shop drawings have to be drawn once more in full
- Without it the steel must not be stored outside in wet weather
! Two grades look the same. The certificate, tied to a heat number on the steel, is the proof. Set the pieces aside until the paper arrives, because a column is very hard to take out again.
? steel-tolerance | @trade-curtain-wall | 3
The steel erector says the frame is within tolerance. The glazier says the units do not fit. Can both be right?
+ Yes, because steel tolerance is larger than a glazing anchor allows
- No, because all the trades work to the same tolerance on one project
- No, because units are made on site and can always be cut to suit it
- Yes, because the steel is still loose, and it moves when it is bolted
! Each trade has its own standard. The job of coordination is to find where a loose one meets a tight one. Survey the frame before the glazing anchors are made, and allow for adjustment in the design.

# Earthworks and foundations @trade-earthworks
? locates | @safety-excavation | 1
A subcontractor wants to dig a small test pit today. The utility locates have expired. What do you say?
+ No digging until the locates are renewed and marked on the ground
- Go ahead, because the lines cannot have moved since they were marked
- Go ahead, but only with the small bucket and a second person to watch
- No digging today, but tomorrow is fine if nobody has said anything
! Marks wash off, people add services and tickets have a legal life. Hitting a gas line or the hospital's power feed can hurt somebody and close an operating room.
? hand-expose | @safety-excavation | 2
The locate marks show a gas line near the trench. How do you find its exact position?
+ Expose it by hand or with a vacuum truck before the machine digs
- Dig slowly with the excavator until the bucket touches something
- Scale it from the drawing, because the as-builts show the depth
- Assume one metre deep, because that is where gas lines are laid
! Locate marks are approximate, with a zone on each side in which only gentle digging is allowed. Seeing the pipe in daylight is the only proof.
? compaction-fail | @trade-earthworks | 2
The spec asks for 98% of Proctor density. The test on this lift gives 94%. What should happen?
+ Rework and compact that lift, then test it again before the next
- Place the next lift, because its weight will press this one down
- Average it with the 102% from yesterday, because that gives 98%
- Accept it, because a gauge is never exact to a few percent
! A soft layer under a good one settles later and cracks the floor. Usually the soil was too wet, too dry or the lift was too thick. Ask which, or tomorrow's test will fail as well.
? soft-subgrade | @contract-delay-notice | 3
The digging shows a layer of peat that the soils report does not mention. What do you do first?
+ Stop there, call the geotechnical engineer and give written notice
- Dig it all out as fast as possible, and add the cost to the claim
- Cover it with gravel, because the footing will press it down flat
- Move the footing to a better place and send in a sketch afterwards
! The engineer has to see it before it is disturbed, and many contracts give only a few days for notice of concealed conditions. Photos, survey and truck tickets turn it into a fair claim.
? swell | @trade-earthworks | 2
You must remove 600 cubic metres of soil, measured in the ground. It swells by 25% when it is dug. Trucks hold 15 cubic metres. How many loads?
- 40
- 45
+ 50
- 60
! 600 x 1.25 = 750 loose cubic metres, and 750 / 15 = 50 loads. Truck counts are based on loose volume. Forget the swell and you are ten trucks and half a day short.
? slope-width | @safety-excavation | 2
A trench is 2.0 m deep and 1.0 m wide at the bottom. Both sides are sloped at one to one. How wide is it at the top?
- 2.0 m
- 3.0 m
- 4.0 m
+ 5.0 m
! One to one means 1 m sideways for each metre of depth: 1 + 2 + 2 = 5 m. Add room for the spoil pile and the machine. If the space is not there, use a trench box.
? backfill-wall | @trade-concrete | 3
The basement walls are poured and the excavation crew wants to backfill this week. What do you check?
+ If the engineer needs the floor slab above in place first
- If the trucks can tip the soil straight in from the road
- If the crew can use the frozen soil that is lying nearby
- If the framers inside are finished with the partition walls
! Many basement walls are designed to lean on the slabs at top and bottom. Backfilled too soon, they bend inward. Waterproofing, drainage and the protection board also have to be in and inspected.
? shoring-monitor | @trade-piling-shoring | 3
Survey points on the shoring wall moved 2 mm, 3 mm and then 7 mm in three weekly readings. How do you read that?
+ The movement is speeding up, so call the shoring engineer today
- The total is only 12 mm, and that is less than most walls move
- The readings scatter, so wait for three more before you react
- The wall is settling in, so the next reading will be close to zero
! The trend matters more than the total. The plan has alert levels and actions for each. An accelerating wall beside a hospital road is a reason to clear people and vehicles from the edge now.
? dewatering | @trade-earthworks | 2
Ground water fills the excavation overnight. Why can you not just pump it into the nearest storm drain?
+ It may be dirty and needs a permit, and often treatment first
- It is needed to keep the soil moist until the footings are in
- It belongs in the sanitary sewer, where no permit is needed
- It would flow straight back, because old storm drains leak
! Silt and old contamination end up in the river. Settling tanks and filter bags are normal, and the city checks. Ask where the pump hose ends every time you see one.

# Envelope and roof @trade-curtain-wall
? why-weathertight | @trade-curtain-wall | 1
Why does the team watch the "building enclosed" date so closely?
+ Board, millwork and finishes need a dry building before they start
- The holdback for the structure is paid out on that very same day
- The cranes have to leave the site as soon as the last panel is up
- The owner's staff can move their beds in from that day forward
! Wet board grows mould, and in a hospital it has to come out. If the glass is late, you need a temporary enclosure with a design, a cost and somebody who checks it after each storm.
? temp-enclosure | @trade-curtain-wall | 3
Curtain wall for Levels 4 and 5 is three weeks late. Board on Level 3 is critical. What is the strongest plan?
+ Close the openings and the Level 4 slab, and start board in dry zones
- Start board everywhere and hope for dry weather for three weeks or so
- Stop all the interior trades until the last unit has been installed
- Use moisture-resistant board, because it cannot be damaged by rain
! Water comes down through sleeves and shafts as well as in through the sides. Plug the slab above, tarp the edge and release rooms in an order. Send the bill to whoever owns the delay.
? air-barrier | @trade-waterproofing | 2
What makes an air barrier work?
+ It is continuous, with every joint and hole around it sealed
- It is thick, because thick material always stops more of the air
- It is on the outside, where the wind presses it onto the wall
- It is made of foil, because foil reflects the air back outside
! The best membrane fails at a window corner where two trades each thought that the other would seal it. Ask who makes each joint and look at it before the cladding hides it.
? weep-holes | @trade-curtain-wall | 1
A labourer fills the small slots at the bottom of the curtain wall with sealant, "to stop leaks". What is wrong with that?
+ The slots let water out, so the frame will now fill and leak inside
- The slots let fresh air in, so the rooms behind will get stuffy
- The slots hold the glass, so the panes will soon begin to rattle
- The slots are for the cleaners, who hook their platforms to them
! Good walls expect some water to get past the outer seal and drain it out again. Blocked weep holes are a common leak with a very simple cause.
? water-test-fail | @process-mockup | 2
The first curtain wall bay leaks during the water test. What is the good news?
+ You found it on one bay, so the detail can be fixed before the rest
- The test was too hard, so the result does not count for this building
- The leak is inside the unit, so the installer does not have to act
- A wall that leaks once will seal itself after a few dry summer weeks
! That is why the first bay is tested early. Find the path, change the detail and test again. Then check the units already made, because the factory did not stop at one.
? sealant-prep | @trade-waterproofing | 2
What is the most common reason that a new sealant joint lets go?
+ The surfaces were dirty, wet or too cold when it was applied
- The colour was too light, so the sun broke it down in weeks
- The joint was tooled too soon, before a skin had formed
- The backer rod was left in, and it pushed the sealant out
! Clean, dry, primed where the maker asks for it, and the right depth over a backer rod. A pull test on a short piece of joint costs ten minutes and shows if it sticks.
? condensation | @trade-curtain-wall | 3
On a cold morning there is water on the inside of the window frames. No rain fell. What is the likely cause?
+ Humid indoor air is meeting a cold frame and condensing
- The seals of the glass units have failed during the night
- The rain from last week is still draining out of the wall
- The frames are sealed so well that rain cannot run off
! Drying concrete, propane heaters and taping put a lot of water into the air. Ventilate, dehumidify and use dry heat. If it goes on after the building is balanced, look for a missing thermal break.
? roof-penetration | @trade-roofing | 2
A mechanical trade needs one more pipe through the finished roof. Who should cut and seal it?
+ The roofer, to a reviewed detail, so that the warranty stays valid
- The pipefitter, who owns the pipe and already has the right drill
- The labourer, with two tubes of sealant and a piece of flashing
- Anyone with a harness, as long as a photo is taken for the file
! One hole by the wrong trade can cancel the warranty for the whole roof. Collect the late openings, make one visit and have the roofer cut and flash all of them.
? flood-test | @trade-waterproofing | 2
Why is a shower floor or a roof area flooded with water before it is covered?
+ To find a leak while it costs an hour to fix and not a room
- To clean the membrane, because tile glue does not like dust
- To cool the membrane, so that it shrinks onto the drain body
- To check that the drain is large enough for the biggest storm
! The drain is plugged and the level is marked, normally for 24 hours or as the spec says. Look at the ceiling below as well as at the water line.
? igu-fog | @trade-curtain-wall | 2
One window has fog between its two panes. You cannot wipe it off from either side. What does it mean?
+ The edge seal of that glass unit has failed and it must be replaced
- The room is too humid, so the heating has to be turned up for a day
- The cleaners used the wrong liquid, and it will dry within the week
- The coating is still curing, and the fog is normal in the first month
! The space between the panes should hold dry gas. Put it on the deficiency list with the unit number, because replacement glass has a lead time of its own.

# Walls, ceilings and finishes @trade-drywall
? board-before | @process-in-wall-inspection | 1
What has to be finished before the second side of a wall is boarded?
+ Rough-in, backing and tests, all inspected and signed for that wall
- Taping and sanding on the first side, with one coat of paint on it
- The ceiling grid, so that the board can be cut to the right height
- The flooring, so that the board can stand on the finished surface
! The board hides everything. The best crews keep a tag or a sheet at each room with signatures from plumbing, electrical, low voltage, medical gas and framing.
? backing | @trade-steel-studs | 1
A nurse pulls on a grab bar and it comes off the wall. What was missed during framing?
+ Solid backing inside the wall, behind the grab bar
- A second layer of tape on the joints by the grab bar
- A thicker coat of paint on the board behind the bar
- A wider bottom track under the wall with the grab bar
! Rails, sinks, screens, cabinets and handrails need steel or wood behind the board. Make one backing drawing from all the equipment lists, because the framer cannot guess.
? deflection-track | @trade-steel-studs | 2
Why must nobody screw the board or studs to the top track of a wall that reaches the slab above?
+ The slab moves under load, and the wall needs room to slide
- The top track is too thin, so the screws would go through it
- The screws would earth the wall and cause noise in the lights
- The board has to come off again for the next inspection round
! It is called a deflection track or slip track. When the slab above bends a few millimetres, a fixed wall cracks or buckles. The firestop at the top has to move with it as well.
? type-x | @trade-drywall | 2
A corridor wall is drawn as a one-hour assembly. The crew runs out of Type X board and uses ordinary board of the same thickness. What is the result?
+ The wall is no longer the tested assembly and has no proven rating
- The wall keeps its rating, because the thickness is still the same
- The wall drops to forty-five minutes, so the doors need changing
- The wall is stronger, because ordinary board has a harder surface
! A rating belongs to the whole tested recipe: board type, layers, studs, screws, joints. Swap one part and the test does not cover it any more.
? firestop-system | @trade-firestopping | 1
How does the inspector check that a pipe through a rated wall is firestopped correctly?
+ By comparing it with the tested system that was submitted for it
- By looking for red sealant, because the red ones are fire rated
- By pushing a finger against it to feel if the sealant is hard
- By checking that both sides have at least one full tube on them
! The system sheet gives the pipe type and size, the gap, the packing depth and the sealant thickness. Colour proves nothing. No system sheet at hand means no way to say that it is right.
? firestop-mixed | @trade-firestopping | 2
Three trades seal their own holes with three brands of firestop in the same wall. What problem does that make?
+ Each brand has its own tested systems, so checking and repair get hard
- The colours do not match, so the painters need two more coats of paint
- The three brands harden at different speeds, and that cracks the wall
- The wall gets three ratings, and the architect has to choose one of them
! Many large jobs give all the firestopping to one trade for this reason. If each trade does its own, agree on one maker, one label and one list of openings.
? tape-temperature | @trade-drywall | 2
The board crew wants to tape on Level 3 at 4 degrees. What is the usual problem?
+ Compound needs steady warmth, so joints will crack and lose their bond
- Compound turns yellow in the cold, and paint does not cover that well
- The board shrinks in the cold, so the tape will be too long by spring
- The crew is slower in the cold, but the finished joints are the same
! Makers normally ask for about 10 degrees or more, held before, during and after. Heat, enclosure and ventilation have to be on the schedule before taping is.
? level-five | @trade-painting | 2
A long corridor has low sunlight from an end window and semi-gloss paint. Which board finish makes sense?
+ Level 5, because side light on shiny paint shows every joint
- Level 1, because the sun will hide the joints for most of the day
- Level 2, because the paint fills in the small marks by itself
- Level 3, because a corridor is not a room and needs less work
! Level 5 adds a skim coat over the whole surface. It costs more, so use it where the light is hard. Check the finish schedule, and look at a sample panel in that light.
? floor-moisture | @trade-flooring | 2
The flooring glue allows 80% relative humidity in the slab. The test reads 88%. The floor is due to start tomorrow. What do you do?
+ Hold the floor and price drying time against a moisture barrier
- Start in the corner, because the rest will dry while they work
- Test again near the heater, where the slab has had more warmth
- Use twice as much glue, because it seals the moisture into it
! Moisture under sheet flooring makes bubbles and lets the glue go, and in a hospital that means closed rooms. Test early enough that the answer can still change the plan.
? grid-hangers | @trade-ceilings | 1
You see a ceiling wire tied to a duct hanger. What is wrong with it?
+ The ceiling needs its own support from the structure above it
- The wire should be tied to the duct itself, not to the hanger
- The wire should be painted, because it will rust near a duct
- The ceiling needs no wires, because the walls hold up the grid
! When the duct moves or is replaced, the ceiling comes with it. Where the duct is in the way, the crew bridges it with a trapeze made for the purpose.
? above-ceiling | @process-above-ceiling | 1
A crew starts dropping tiles into the grid in Room 118. What do you want to see first?
+ A signed above-ceiling inspection for that room
- A clean floor, with the paint already dry in it
- A full set of light bulbs, tested in the corridor
- An email from the owner that approves the tiles
! Once tiles are in, every missing label, hanger or firestop costs a ladder, dirty tiles and a second visit. The inspection is the gate, and the signature belongs on the door.
? access-panel | @trade-ceilings | 2
The ceiling in an operating room is solid board. A valve sits 300 mm above it. What has to be agreed before the board goes up?
+ A place for an access panel that the architect and staff accept
- A longer handle, so that the valve can be turned from the floor
- A red dot on the board, so that people know where to cut in later
- A note in the manual that says that the valve must never be used
! Better still, move the valve out to the corridor. A panel in an operating room has to be sealed and cleaned, so infection prevention has a say in it.
? finish-order | @trade-painting | 1
Which order makes the most sense in a patient room?
+ Board and tape, first paint, ceiling grid, flooring, final paint
- Flooring, board and tape, ceiling grid, first paint, final paint
- Ceiling grid, flooring, first paint, board and tape, final paint
- First paint, board and tape, flooring, final paint, ceiling grid
! Messy work first, delicate work last. There are good variations, but floors under wet sanding or a grid before the walls are painted always end in repairs. Agree on the order in the mock-up room.
? door-latch | @trade-doors | 1
A fire door closes, but it does not latch unless you push it. Why is that more than an annoyance?
+ An unlatched door can be pushed open by a fire and let smoke pass
- An unlatched door makes a noise that patients hear during the night
- An unlatched door wastes heat, so the energy target will be missed
- An unlatched door wears its hinges out before the warranty is over
! Self-closing and self-latching are what make it a fire door. Air pressure from the new fans often causes it late in the job, so check again after balancing.
? tile-stained | @trade-ceilings | 2
Two weeks before handover you see a brown stain on a new ceiling tile. What is the right order?
+ Find and fix the leak, dry the space, then replace the tile
- Replace the tile, and look for the leak if the stain is back
- Paint the tile with stain blocker, because it dries quickly
- Turn the tile over, and then mark its position on the plan
! The tile is a messenger. Look for a sweating pipe, a loose fitting or a hole in the roof. In patient areas wet material means mould risk, so tell infection prevention.
? board-takeoff | @trade-drywall | 2
A wall is 24 m long and 3 m high, with one layer of board on each side. Sheets are 1.2 m by 3.0 m. How many sheets do you need, with 10% waste?
- 20
- 22
- 40
+ 44
! 24 x 3 x 2 sides = 144 square metres. A sheet is 3.6, so 40 sheets, and 10% more is 44. Forgetting the second side is the usual slip, and you notice it when the crane is gone.
? protect-finish | @trade-flooring | 2
The new floor in the emergency department is down. Medical equipment arrives next week on steel wheels. What do you plan?
+ Hard protection boards on the route and a check before and after
- Paper on the floor, because the wheels will only cross it one time
- Nothing, because the flooring has a warranty for the first year
- Leave the floor bare, so that you can see who makes the scratches
! Paper stops paint, not a one-tonne scanner. Check the route for floor strength, door width and turning space as well, and make photos of the floor with the supplier present.
# MEP coordination @process-mep-coordination
? who-goes-first | 1
A sanitary drain, a water pipe, a cable tray and a small duct all want the same path. Which one gets the first claim?
+ The sanitary drain, because it must slope and cannot go up again
- The water pipe, because it is under pressure and could burst
- The cable tray, because the electricians need open access to it
- The small duct, because sheet metal is the most work to change
! Gravity does not negotiate. Pressure pipe and conduit can go over, under and around. After the drains, the largest ducts usually choose next, because they have the fewest options.
? drain-fall | @trade-plumbing | 2
A 200 mm drain falls at 1% along 18 m of corridor. How much lower is the far end?
- 18 mm
- 90 mm
+ 180 mm
- 360 mm
! 18,000 x 0.01 = 180 mm. A drain that fits at the start of a corridor can hang below the ceiling line at the end. Always check the low end first.
? drain-fall-two | @trade-plumbing | 3
At 2% a drain drops 240 mm over 12 m and hits the duct. The code allows 1% for this size. The plumber wants to flatten it. Who has to agree?
+ The plumbing designer, because the slope changes what the pipe can carry
- The duct crew, because their work is the reason that the slope changes
- The site superintendent, because the ceiling height is part of the job
- Nobody, because a slope inside the code is always the plumber's choice
! 1% saves 120 mm here, which may solve the clash. But the capacity and the inverts downstream depend on it. Send an RFI with the slope and both elevations already worked out.
? plenum-stack | 3
A 1,450 mm space holds a 500 mm duct with 50 mm insulation all round, a 200 mm drain, a 150 mm tray and a 60 mm ceiling with grid. With everything stacked, how much is left for hangers, access and gaps?
- 390 mm
+ 440 mm
- 490 mm
- 540 mm
! 500 + 100 + 200 + 150 + 60 = 1,010, and 1,450 - 1,010 = 440 mm. It sounds like plenty until the drain falls 180 mm and the tray needs room above it to lay cable. The insulation counts twice, top and bottom.
? insulation-clash | @process-clash-resolution | 2
The model shows no clash between a chilled water pipe and a duct. On site they touch. What is the most likely reason?
+ The pipe was modelled bare, without the insulation around it
- The pipe sagged between its hangers after it had been filled with water
- The duct swelled when the first warm air was blown through it for a test
- The duct was modelled in metres and the pipe in millimetres that week
! Ask in the first meeting if insulation, hangers and access zones are in the model. A pipe with 40 mm of insulation is 80 mm bigger than it looks.
? clash-priority | @process-clash-resolution | 2
The clash report shows 640 clashes on Level 4. What is the smart way to start?
+ Group them by cause and solve the big ones, such as the main duct route
- Work through them in the order of the numbers until all of them are gone
- Give each trade 100 of them and compare who is done first on the Friday
- Delete all the clashes below 25 mm, because site crews can bend around it
! One duct 100 mm too low can create 80 clashes. Move it and they all disappear. Fix the routes first, then the branches, then the rest.
? moved-in-field | @role-vdc | 2
A crew cannot follow the signed coordination drawing because a pipe is in the way. The quickest fix is to run 300 mm further south. What do you ask of them?
+ Stop, call the coordinator and check who else needs that space first
- Run it south, and mark the change on the redlines at the end of the week
- Run it south, because the first trade on site has the right to the space
- Take the other pipe down, because it is not where the drawing shows it
! The empty space is usually somebody's planned route. Ten minutes with the model on a tablet shows who. The pipe in the way also deserves a question: is it wrong, or is the drawing?
? hanger-count | @trade-hvac | 2
A straight duct run is 24 m long. Hangers may be no more than 2.4 m apart, with one at each end. How many hangers do you need?
- 9
- 10
+ 11
- 12
! 24 / 2.4 = 10 spaces, and 10 spaces need 11 hangers. The fence post rule works for studs, posts and anchors as well. Fittings and heavy units get extra support.
? fire-damper | @trade-hvac | 2
You find a fire damper above a corridor ceiling with no way to reach it. Why is this a deficiency?
+ It has to be inspected, tested and reset, so it needs access
- It has to be closed by hand at night, so the staff must reach it
- It lets air into the ceiling, and that makes the corridor cold
- It makes noise when it moves, and an access panel dampens that
! A damper that cannot be reached cannot be proven to work. The access door in the duct and the panel in the ceiling both have to line up with it.
? duct-ends | @process-icra | 1
Ducts lie on Level 4 for three weeks before they go up. What must be done with the open ends?
+ Seal them with film, so that dust stays out of the hospital's air
- Leave them open, so that air can move and they do not go rusty
- Point them to the wall, so that nobody trips over the edges there
- Fill them with rags, which the first start of the fan blows out
! In a hospital the duct carries air to patients. Dust inside it means cleaning and photos, or replacement. Check the film again after every delivery and each windy day.
? test-then-cover | @process-pressure-test | 1
A pipe insulator is ready on Level 3. The pressure test on the same pipe is planned for tomorrow. What is right?
+ Wait, because every joint has to be visible during the test
- Insulate now and cut it open again at the joints if it leaks
- Insulate now, because the insulation will hold small leaks in
- Wait, because insulation cannot be fitted while pipe is empty
! Test, inspect, sign, then cover. The same order holds for walls, ceilings and buried pipe. The insulator can start with a line that is already released.
? hydro-drop | @process-pressure-test | 2
A water pipe is filled for a pressure test at 07:00. At 09:00 the gauge has dropped slightly and nobody can find a leak. What else could explain it?
+ The water or the pipe changed temperature, or air is still trapped
- The gauge needs two hours to warm up, so the first reading was wrong
- The water soaks into the copper, which takes about a day to finish
- The pump was disconnected, and the pressure always falls after that
! Let it settle, bleed the air and start the clock again with the temperature written down. If it still drops, it leaks. Never sign a test because "it is nearly right".
? prefab-timing | @process-prefabrication | 2
Corridor racks with duct, pipe and tray will be built in a shop. Which decision moves earlier because of that?
+ The final layout, because changes after the shop starts are costly
- The paint colour, because the racks arrive with the walls attached
- The final cleaning, because the racks bring less dust to the floor
- The occupancy date, because racks are inspected by the fire chief
! Prefabrication moves the work and the decisions upstream. A sign-off date for the model is as firm as a pour date. Check the crane, the hoist size and the route to the floor as well.
? sprinkler-clear | @trade-sprinkler | 1
A supply room has shelves stacked to 200 mm below a standard sprinkler head. Why will the inspector object?
+ The boxes block the spray, which needs about 450 mm of clear space
- The boxes could fall onto the head and set the sprinkler off by it
- The boxes hide the head, so the staff cannot test it on every shift
- The boxes make the room too small for the head that was installed
! 450 mm (18 in) below the deflector is the usual rule for standard heads. Tall shelving and curtain tracks are classic surprises, so check the equipment plan before the heads are fixed.
? vav-access | @trade-controls | 2
A VAV box is installed with its control panel 80 mm from a pipe. The air flow is perfect. Is there a problem?
+ Yes, because nobody can open the panel to test or repair it
- No, because the panel is only opened once, in the factory
- Yes, because the pipe will take heat away from the air flow
- No, because the box can be controlled from any other room
! Access is part of the design. Ask for the clear zone on the data sheet and draw it in the model as a solid box. Then everybody can see that it is taken.
? air-changes | @trade-hvac | 3
An operating room is 40 square metres and 3.0 m high. The design asks for 20 air changes an hour. How much supply air is that, in litres per second?
- 333 L/s
- 500 L/s
+ 667 L/s
- 800 L/s
! 40 x 3.0 = 120 cubic metres. Times 20 is 2,400 cubic metres an hour, and divided by 3.6 that is 667 litres per second. A quick check like this catches a wrong room size on a balancing report.
? balancing-needs | @process-balancing | 2
The balancing contractor is booked for Monday. Which of these makes the visit a waste of time?
+ Ceilings are open, filters are missing and two doors are not hung
- The rooms are not painted, and the floor protection is still down
- The furniture has not arrived, and the signs are not on the doors
- The owner's staff have not been trained and the manuals are drafts
! Air flow depends on closed rooms, clean filters, finished ducts and working controls. Send the balancer a readiness checklist a week ahead and walk it yourself.
? flush-before | @process-flushing | 2
Why is new heating pipe flushed before it is connected to the coils and control valves?
+ Dirt, scale and weld slag would block the small passages
- New pipe shrinks when it is wet and would pull on the coils
- Air in the pipe would let the coils freeze the first night
- Oil in the pipe would make the water too hot for the pump
! Flush through temporary bypasses, clean the strainers, take a water sample, then open to the equipment. One lump of slag in a valve can look like a controls problem for weeks.
? vibration-short | @process-commissioning | 2
A pump sits on spring isolators. The pipe next to it is clamped hard to the slab. Patients complain about a hum. What is likely?
+ The rigid pipe carries the vibration around the springs
- The springs are too new and will get quieter within a year
- The hum comes from the lights, because pumps make no sound
- The slab is too thick, and thick slabs carry sound further
! One hard connection defeats the isolators. Look for missing flexible connectors, a bolt left in from shipping, and debris under the pump base.
? seismic-brace | @process-above-ceiling | 3
The drawings call for seismic braces on the main ducts. The electrician hangs a cable tray from one of the braces. What do you say?
+ Remove it, because the brace is designed for its own load only
- Leave it, because a brace that holds more weight works better
- Leave it, because a cable tray is much lighter than any duct is
- Remove it, because cable trays may only be fixed to the walls
! Shared supports need the approval of whoever designed them. In an earthquake the brace works sideways, and the extra mass comes at the worst time.

# Electrical and low voltage @trade-electrical
? red-outlet | 1
What does a red receptacle tell hospital staff?
+ It stays powered by the generators when normal power fails
- It is out of service and must be repaired by an electrician
- It is for cleaning machines only and has a stronger breaker
- It has a higher voltage, so ordinary plugs will not fit in it
! Red is the usual colour for the essential system. A ventilator plugged into the wrong outlet stops in a blackout. Test each one by its panel and circuit, not by its colour.
? panel-clearance | 1
You find boxes of tile stacked in front of a live electrical panel. Why must they be moved?
+ Clear working space is required, so it can be shut off and serviced
- The panel is warm, and the tiles might change colour in the heat
- The boxes are too heavy for the floor on that side of the corridor
- The boxes hide the panel, and the painters could forget to mask it
! About one metre (3 ft) of clear depth is the usual minimum, and more for higher voltages. In an emergency nobody has time to move 40 boxes.
? megger | 2
What does an insulation resistance (megger) test on a new feeder show?
+ If the cable insulation was damaged when it was pulled in
- If the breaker is large enough for the load in that area
- If the cable is long enough to reach the panel upstairs
- If the voltage at the far end is high enough for motors
! It is done with the power off and before the cable is connected. A nick from a sharp tray edge is cheap to fix today, and an explosion later. Ask for the test sheet with the feeder number on it.
? conduit-bends | 2
Why does the electrician add a pull box after the equivalent of four 90 degree bends?
+ More bends make the pull so hard that the cable can be damaged
- More bends slow the current down and make the lights flicker
- More bends let water collect, and the pull box drains it off
- More bends make the conduit too short to reach the next box
! 360 degrees between pull points is the common limit in Canada and the United States. In a coordination meeting every "just jog around it" adds bends, and may add a box that needs access.
? switchgear-lead | @process-procurement | 3
Switchgear takes 52 weeks to build, the submittal and review take 4 and shipping takes 2. It must be on site on 1 December. When do you need the trade to start on the submittal?
- 50 weeks before
- 52 weeks before
- 56 weeks before
+ 58 weeks before
! 52 + 4 + 2 = 58 weeks. That is more than a year, often before the electrical subcontract is signed. That is why owners and contractors release long-lead equipment early.
? temp-power | 2
The board crew keeps tripping the breaker with heaters and lights. What is the right fix?
+ Get the electrician to add circuits and spread the load
- Put in a larger breaker, so that it does not trip as often
- Tape the breaker in the on position until the shift is over
- Plug the heaters into the permanent outlets in the corridor
! A breaker that trips is protecting a wire from fire. A larger one lets the wire become the heater. Plan temporary power for the winter load, not for the summer.
? energize | @safety-lockout | 2
Voltline will energize the Level 1 panels on Friday at 10:00. What is the most important thing for you to do on Thursday?
+ Tell every crew, check covers and labels and confirm the lockout list
- Ask all of the trades to plug in their tools, to test it under full load
- Remove the temporary panels, so that nobody can use the wrong one again
- Ask Voltline for the load on each of the panels, for the monthly report
! From that hour each wire on the floor may kill. People who treated it as dead for months need to hear it from a person, see the signs and find the covers on.
? low-voltage-sep | @trade-low-voltage | 2
The nurse call cable is lying in the same tray as 600 volt feeders. What are the two concerns?
+ Safety if the insulation fails, and interference on the signal
- Weight on the tray, and heat from the thin nurse call cables
- The colour of the cables, and the length of the tray supports
- The bend radius of the feeders, and the labels on the tray
! Codes ask for separation or a barrier between power and communications. In the coordination model, give low voltage its own route early. It is always the last trade in and finds the space gone.
? fire-alarm-verify | @trade-low-voltage | 2
Why is each fire alarm device tested one by one, even though the panel shows no faults?
+ The panel shows wiring faults, not wrong places or wrong labels
- The panel can only show ten faults at a time on its small screen
- The devices lose their settings when the power goes off once
- The owner pays per device, so somebody has to count them all
! A detector that reports "Level 2, Room 214" while it hangs in Room 241 sends the firefighters the wrong way. Verification checks the device, the message and what it switches.

# Medical gas and hospital systems @trade-medical-gas
? medgas-who | 1
A good pipefitter with ten years of copper experience offers to braze a few medical gas joints. What do you need to see?
+ A medical gas certificate that is current for this kind of work
- A letter from a past foreperson that says the joints never leak
- A sample joint in water pipe, tested at twice the usual pressure
- A torch and filler metal of the type that the spec section names
! Only qualified medical gas installers may do it. The patient breathes what is in that pipe, so skill with water pipe is not enough. Keep the certificates in your quality file.
? nitrogen-purge | @process-nitrogen-purge | 2
Why does nitrogen flow through medical gas pipe while the joints are brazed?
+ It keeps oxygen out, so that no black scale forms inside the pipe
- It cools the pipe, so that the installer can touch it right after
- It pushes the filler metal into the joint from the inside outward
- It shows leaks, because nitrogen has a colour that is easy to see
! Hot copper and oxygen make flakes of copper oxide. Later they break loose and travel to a ventilator or a valve. No purge means that the joint is cut out, however good it looks.
? cross-connection | 2
What does a cross-connection test on medical gas prove?
+ That each outlet gives the gas that is written on its label
- That all of the outlets are connected to one common source
- That the oxygen and vacuum pipes run far enough apart
- That two zones can share a valve if one of them breaks down
! Each system is tested by itself while the others have no pressure. Two crossed pipes behind a headwall have killed patients. That is why nobody signs it from memory.
? medgas-verifier | 2
The installer has finished its pressure tests on Level 2. Is the oxygen ready for patients?
+ No, an independent verifier has to test the system before use
- Yes, because the installer tested it and signed all the sheets
- Yes, as soon as the outlets have been cleaned by the hospital
- No, the building inspector has to repeat each test in person
! The installer's tests come first. Then a separate qualified party checks pressure, flow, purity, alarms and cross-connections. Book it early, because there are few of them and they need finished walls.
? zone-valve-place | 2
A medical gas zone valve box is mounted so that an open door covers it. What is the concern?
+ Staff could not see or reach it quickly in a fire or a gas failure
- The door would scratch the label, so the box needs a second cover
- The box would get warm behind the door, and that raises pressure
- The door would close by itself every time that somebody uses it
! In a fire the staff shut the oxygen to a zone from the corridor. Stand there, open every door nearby and look. It is a five-second check that is often missed.
? headwall-mock | @process-mockup | 2
Why build one complete patient room headwall before you build 96 of them?
+ Seven trades find their conflicts once, and the nurses can comment
- The first room can serve as a site office until the rest are done
- The trades get to practise, so they may charge a lower price later
- The inspector only needs to see one room, and the rest are exempt
! Every mistake you find in the mock-up is worth 96. Get the nurses to stand at the bed and reach for things. Then freeze it, photograph it and make it the standard.
? tie-in-oxygen | @process-shutdown | 3
New oxygen pipe has to be connected to the main that feeds the operating hospital. What is the first document that you need?
+ An approved shutdown plan with backup oxygen and clinical sign-off
- A purchase order for the valve, with the delivery on the same day
- A hot work permit, because the joint will be made with a torch there
- A drawing of the new tower, with the pipe marked in a bright green
! You need the hot work permit too, but patients come first. Who watches them, how many cylinders stand ready, how long it takes and how you go back are decided with the hospital, weeks before.
? isolation-room | @process-icra | 2
Which way should air move at the door of a room for a patient with an airborne infection?
+ From the corridor into the room, so that germs stay inside it
- From the room into the corridor, so that the patient gets air
- In neither direction, because the door has to be fully sealed
- It should change every hour, so that the filter is used evenly
! That is negative pressure. An operating room is the opposite and pushes air out. Mixing the two up on a controls drawing is a serious error, so test it at the door with smoke.
? or-pressure | @trade-commissioning | 2
The new operating room reads negative to the corridor after balancing. What does it mean?
+ Corridor air is leaking in, so the room cannot be used like this
- The room is very clean, because the dirty air is being pulled out
- The meter is wrong, because every room should read zero to a corridor
- The doors are too tight, so some of the seals have to be removed
! Operating rooms are kept positive. Check supply against return, leaks above the ceiling, door seals and the controls before anyone changes a fan speed.
? mri-steel | @trade-medical-equipment | 1
The MRI magnet has been installed and is at field. A worker needs to fix a tile in that room. What is the rule?
+ Nobody goes in without screening and permission from MRI staff
- Steel tools are fine as long as they stay in the closed toolbox
- The magnet is off at night, so the work can be done after 18:00
- It is safe if the worker stays near the door and moves slowly
! The magnet is always on. A wrench or a ladder becomes a missile, and a pacemaker can fail. Finish everything that you can before the magnet arrives.
? mri-route | @trade-medical-equipment | 3
The magnet arrives on 18 January. What is the best question to ask in October?
+ Is the whole route checked for size, weight and the wall left open?
- Who takes the packaging away, and is there a bin booked for that day?
- Has the driver been here before, and who will be at the gate to meet the truck?
- Can it be delivered a week early, so that the date looks better?
! The magnet weighs several tonnes and does not come apart. The opening, the floor strength, the crane, the RF shield and the chilled water all have to be ready on one day. Work backwards from it now.
? boom-steel | @trade-medical-equipment | 2
The support steel for a surgical boom clashes with the main duct. Which one usually moves?
+ The duct, because the boom has to hang where the surgeon needs it
- The boom, because it has long arms and can reach from anywhere
- Neither, because the steel can be cut to let the duct go through
- The boom, because steel is cheaper to move than sheet metal is
! The position over the table comes from the clinical layout, and the steel is engineered for a heavy moving load. Install the boom steel before the duct, and everyone can see it.

# Infection control and a live hospital @process-icra
? icra-inputs | 1
Which two things decide the class of precautions on an infection control permit?
+ How dusty the work is, and how vulnerable the patients nearby are
- How many workers there are, and how many hours they will be inside
- How big the hospital is, and how old the part under repair is now
- How much the work costs, and how far it is from the main entrance
! Changing one ceiling tile beside a cancer ward can need more protection than breaking concrete outside. Infection prevention signs the permit, because they know who is behind the wall.
? negative-alarm | 2
At 09:20 the pressure alarm at the link bridge shows that negative pressure is lost. What is the first action?
+ Stop dusty work, keep the doors shut and find out the cause
- Open both doors, so that the pressure can balance by itself
- Silence the alarm and check it at the end of the work shift
- Turn up the fan in the hospital corridor on the other side
! While the pressure is lost, dust can move toward patients. Check the filter, the fan, the power and the doors. Then log the time and tell infection prevention before they ask.
? pressure-log-gap | 2
The pressure log at the barrier has no entries for Saturday and Sunday. The gauge looks fine now. How do you treat it?
+ As a failure to report, because nobody can show that it was held
- As normal, because nobody worked and so no dust could be made
- Fill in the usual value, because the gauge has never changed much
- Start a new page, so that the log looks complete from Monday on
! Writing in values after the fact is falsifying a record. Report the gap, check the space and give someone the weekend round, or fit a gauge that records by itself.
? tile-lift | 1
You need to look above a ceiling tile in the occupied hospital for two minutes. What do you need first?
+ The permit and precautions agreed for that area, even for a look
- Nothing, because two minutes is too short to make any dust there
- A quiet moment, when no nurse or patient is passing in that part
- A clean ladder, and a towel to catch the dust from the one tile
! Years of dust and mould spores lie on old tiles. For a patient with no immune system one lift can be deadly. There is usually a small containment cube for this job.
? debris-route | 2
How should demolition debris leave a renovation next to a ward?
+ In covered, wiped carts, on the agreed route and at agreed times
- In open wheelbarrows, because they are faster and cause less noise
- In bags on the visitors' elevator, after the visiting hours at night
- Through the window, because then it does not enter the building
! The route is part of the permit. Cover it, wipe the wheels, use the agreed elevator and clean behind you. A white wheel track to the nurses' station ends a lot of goodwill.
? exit-blocked | @safety-emergency | 2
Your barrier will close one of two fire exits on a ward for three weeks. What has to be in place on the first day?
+ Approved interim measures, with a new route, signs and informed staff
- A note on the barrier that says that the exit will be open again soon
- A key for the barrier, which hangs in the site trailer near the gate
- Two more extinguishers at the barrier, one on each side of the plastic
! They are called interim life safety measures in the United States, and Canadian hospitals use a similar plan. The hospital, and often the fire authority, must agree before you build it.
? noise-or | @process-shutdown | 2
A surgeon's office calls: your hammer drill can be felt in an operating room. What do you do?
+ Stop now, then agree on quiet hours or another method with them
- Finish the last ten holes quickly, so that it is over with sooner
- Explain that the noise is allowed on the site from 07:00 to 19:00
- Ask them to move the operation to the other side of the building
! City noise hours mean nothing to a surgeon at a microscope. Stop first, then talk. Coring instead of hammering, or a call list with the operating schedule, usually solves it.
? water-shutdown | @process-shutdown | 2
The plumber needs the hospital's domestic water off for one hour on Thursday. It is Tuesday. What is likely?
+ The hospital needs more notice than that, so plan another date
- One hour is short, so it can be done with a call on the same day
- The plumber can do it at night, when nobody in there needs water
- The hospital has a tank, so it does not have to know anything
! Dialysis, sterilising and cooling may all hang on that valve. Many hospitals ask for ten working days or more, a method, a named contact and a way back. Put shutdowns in the look-ahead.
? sticky-mat | 1
The sticky mat at the anteroom door is grey and no longer sticks. What does the next worker do?
+ Peel off the top sheet, so that a clean one is on the floor
- Turn it over, because the other side is still clean and sticky
- Wash it with water, and put it back when it has dried by itself
- Walk around it, because it would make the clean boots dirty
! It takes five seconds and is everybody's job. A grey mat tells a visitor how you treat the parts that they cannot see.
? wet-board | 3
A pipe leaked on Friday evening. On Monday the lower 300 mm of board in four new patient rooms is damp. What is the right plan?
+ Tell infection prevention, remove the wet board and dry it, with records
- Turn on the heaters and paint the board again when it feels dry to touch
- Leave it, because moisture-resistant board is never harmed by a small leak
- Drill small holes in the board and see if the smell is gone after a week
! Mould can start within one to two days on wet paper. The clock began on Friday. Moisture readings, photos and a signed release are part of the repair.
# Scheduling logic @schedule-logic
? critical-meaning | @schedule-critical-path | 1
What makes an activity critical?
+ If it slips by one day, the project finish slips by one day
- If it costs more than all of the other activities that week
- If the most experienced crew on the site has to carry it out
- If it takes longer than any other activity on the schedule
! Critical is about logic and float, not about size or danger. A one-day inspection can be critical, and a two-month job with 40 days of float is not.
? path-duration | @schedule-critical-path | 2
Frame walls: 4 days. // In-wall plumbing: 3 days, after framing. // In-wall electrical: 5 days, after framing. // Inspection: 1 day, after both. // How many days from start to finish?
- 8 days
- 9 days
+ 10 days
- 13 days
! Plumbing and electrical run side by side, so the longer one counts: 4 + 5 + 1 = 10. Adding everything up gives 13, and that assumes that the two trades wait for each other.
? float-of-plumbing | @schedule-float | 2
Frame walls: 4 days. // In-wall plumbing: 3 days, after framing. // In-wall electrical: 5 days, after framing. // Inspection: 1 day, after both. // How much float does the plumbing have?
- 0 days
- 1 day
+ 2 days
- 3 days
! The plumbing path is 4 + 3 + 1 = 8 days and the project takes 10, so it has 2 days. The plumber can start two days late and nobody notices. On the third day everybody does.
? find-critical | @schedule-critical-path | 3
A: form the edge, 3 days. // B: rebar, 4 days, after A. // C: sleeves, 2 days, after A. // D: embeds, 1 day, after C. // E: pre-pour check, 1 day, after B and D. // Which path is critical?
+ A, B, E, at 8 days
- A, C, D, E, at 7 days
- A, B, C, E, at 10 days
- A, B, D, E, at 9 days
! List each real path and add it up. A-B-E is 3 + 4 + 1 = 8. A-C-D-E is 3 + 2 + 1 + 1 = 7. The other two are not paths, because B is not linked to C or D.
? path-shift | @schedule-float | 3
A: form the edge, 3 days. // B: rebar, 4 days, after A. // C: sleeves, 2 days, after A. // D: embeds, 1 day, after C. // E: pre-pour check, 1 day, after B and D. // The sleeves take 4 days instead of 2. How much later is the finish?
- 0 days
+ 1 day
- 2 days
- 3 days
! The sleeve path goes from 7 to 9 days: 3 + 4 + 1 + 1. The project was 8, so it finishes 1 day later. The first day of the slip was paid for by the float, and the critical path has moved to the sleeves.
? total-float-sum | @schedule-float | 1
An activity can start at the earliest on day 12 and at the latest on day 17 without delaying the project. How much total float does it have?
- 0 days
+ 5 days
- 12 days
- 29 days
! Late start minus early start: 17 - 12 = 5. The same sum works with the finish dates.
? free-float | @schedule-float | 3
A duct test can finish at the end of day 10. The only work after it, insulation, cannot start before the morning of day 14, because the material comes then. How much free float does the test have?
- 0 days
+ 3 days
- 4 days
- 10 days
! Days 11, 12 and 13 are free. The test can slip by three days before the insulation is disturbed. Free float is yours to use. Total float belongs to the whole chain.
? shared-float | @schedule-float | 2
Framing, rough-in and board are on one chain with 6 days of total float. Framing finishes 4 days late. How much is left for the board crew?
- 0 days
+ 2 days
- 4 days
- 6 days
! The chain shares one pot of six days. Each trade sees "6 days of float" on its own line and thinks that it is private. Tell the others when somebody spends it.
? ss-lag | 2
Board hanging starts on day 1 and takes 10 days. Taping may start 3 days after the board starts, and it takes 12 days. On which day does the taping finish?
- 13
+ 15
- 22
- 25
! Taping starts after day 3, so it runs from day 4 to day 15. In a plain finish-to-start plan it would end on day 22. The overlap saves 7 days, as long as the board stays ahead.
? open-end | 2
An activity on the schedule has no successor. Why does that matter?
+ It can slip without moving anything, so its float means nothing
- It will be deleted by the software when the next update is made
- It becomes critical, because no other activity depends on it now
- It has to be the last one, so the project ends too early by a day
! Nearly every activity needs something before it and something after it. The only normal exceptions are the first and the last. Look for open ends before you believe any float.
? hard-date | 3
Somebody typed a fixed finish date on "roof complete" so that the report looks right. What is the danger?
+ The schedule can no longer show that the roof is going to be late
- The roofing crew will work slower, because it has a fixed day now
- The baseline is erased as soon as a date is typed in by hand
- The owner will ask for a fixed date on all the other work as well
! Dates should come out of the logic. A forced date switches the warning off, not the problem. Use constraints only for real outside limits and write down the reason.
? data-date | @schedule-critical-path | 2
The data date is 6 October. An activity shows an actual finish of 9 October. What is wrong?
+ An actual date cannot lie in the future, so the update has an error
- Nothing, because the crew has promised to be done by 9 October
- The activity is three days late, so it has to be shown in red now
- The baseline is too old, so the whole schedule has to be redrawn
! Everything before the data date has happened and everything after it is a forecast. It sounds pedantic until a claim depends on it.
? remaining-duration | @schedule-lookahead | 2
A 20-day duct activity has run for 12 days and 30% of the duct is up. At the same pace, how many more days will it take?
- 8 days
- 14 days
+ 28 days
- 40 days
! 12 days for 30% means 40 days for all of it, so 28 remain. The schedule still says 8. Ask what changes the pace, more people or missing answers, before you type anything in.
? percent-lie | @schedule-lookahead | 2
A foreperson tells you that the piping is "90% done", for the third week in a row. What is the better question?
+ What is left, room by room, and how many days does each need?
- Could we call it 95%, so that the report shows some progress?
- Who is to blame that the last ten percent are taking so long?
- Can you send me an email that says that it is 90% complete?
! The last 10% holds the tests, the odd pieces and the missing parts. Count what remains. Remaining days are worth more than percent complete.
? crash-choice | @schedule-critical-path | 3
You need to win back one day. // A is critical: overtime costs $2,000 a day. // B is not critical: $500 a day. // C is critical: $1,200 a day. // Which one do you speed up?
+ C, the cheapest activity on the critical path
- B, because it is the cheapest activity of all
- A, because the most expensive one saves the most
- All of them, so that it is sure to be a full day
! Speeding up B only adds float to it, so the $500 buys nothing. Check that C is still critical after the change and that its crew has the material to go faster.
? crash-limit | @schedule-critical-path | 3
The critical path takes 20 days and the next longest path takes 18. You shorten the critical path by 5 days. How much earlier does the project finish?
- 0 days
+ 2 days
- 3 days
- 5 days
! After two days both paths are 18 days long, and the second one takes over. The other three days were money for nothing. Always look at the next path before you pay for speed.
? crew-noncritical | @schedule-float | 2
The painter offers to finish a floor 6 days faster for $9,000. Painting there has 10 days of float. What do you say?
+ No thanks, because the project does not finish any earlier with it
- Yes, because finishing anything early is always good for a project
- Yes, because the float would go up to sixteen days for the painter
- No thanks, because paint always needs ten days before it is all dry
! Speed only has a value where the critical path runs. Keep the $9,000 for the activity that really holds up the finish.
? takt-time | @process-takt | 3
A floor is split into 8 equal zones. Five trades follow each other, and each one gets 4 days per zone. How long until the last trade leaves the last zone?
- 32 days
- 40 days
+ 48 days
- 160 days
! (8 zones + 5 trades - 1) x 4 days = 48 days. The first trade needs 32 days for eight zones, and the last trade starts 16 days after it. Shorter zones or a shorter beat change the total quickly.
? ppc | @schedule-lookahead | 1
The trades promised 24 tasks this week. They finished 18 of them, and 4 other tasks that were not on the plan. What is the percent plan complete?
- 64%
+ 75%
- 82%
- 92%
! 18 / 24 = 75%. Extra tasks do not count, because the next crew was waiting for the promised ones. The reasons for the six misses are worth more than the number.
? ppc-reason | @process-pull-planning | 2
PPC falls from 80% to 55%. The reasons say "waiting for material" nine times. What is the best response?
+ Check deliveries for the next weeks and promise only what is here
- Tell the forepersons to work harder and to promise a bit less now
- Stop measuring it until the numbers look good enough to present
- Replace the forepersons who had the lowest number in this period
! The number shows that the system has a leak, and the reasons show where. This one is a make-ready problem in the office, not a work problem on the floor.
? cpli | @schedule-critical-path | 3
The remaining critical path is 310 working days and total float is minus 11. What is the critical path length index?
- 0.89
+ 0.96
- 1.00
- 1.04
! (310 - 11) / 310 = 0.96. Below 1.00 the team has to be more efficient than its own plan. Many reviewers treat 0.95 as the line for serious questions.
? inspection-notice | @schedule-lookahead | 2
The wall inspection is planned for Wednesday. The inspector needs two full working days of notice in between. By the end of which day do you call?
+ Friday
- Monday
- Tuesday
- Wednesday
! Monday and Tuesday are the two full days, so the call goes out on Friday. Notice periods belong in the look-ahead as tasks with a name, or they become a crew waiting in a corridor.
? lag-reason | 2
A tie between "pour slab" and "start layout" has a lag of 7 days and no note. What do you ask?
+ What the seven days are for, and if they are still needed
- Why it is not ten days, because a longer lag is safer for all
- Who will work during the lag, so that no crew is waiting
- How the lag can be hidden, so that the owner cannot see it
! It might be curing, reshoring or a reserve that somebody put in quietly. A lag cannot be managed or shortened by anyone who does not know the reason. Often a named activity is better.
? lookahead-purpose | @schedule-lookahead | 1
What is the main job of a six-week look-ahead?
+ To find and clear what would stop each task before it starts
- To tell the owner how much money will be claimed that month
- To replace the master schedule when it is no longer correct
- To list the work that was finished in the last six weeks
! For each task ask about material, drawings, people, space, the crew before and inspections. Every "no" gets a name and a date. That is make-ready.
? weather-claim | @contract-delay-notice | 3
Six windy days stopped the crane this month. The schedule already allows four for this time of year. What can you reasonably ask for?
+ Time for the days beyond the normal four, with records to prove it
- Time for all six days, because nobody can control wind in a month
- Money for all six days, because the crane was rented at that time
- Nothing at all, because the weather is always the builder's risk
! Normal weather is priced and planned. Unusual weather may give more time and often no money. The records are wind readings, the daily log and proof that the lost work was critical.
# Cost and numbers @cost-forecast
? change-markup | @cost-change-pricing | 2
A change needs 120 hours at a burdened rate of $95 and $4,600 of material. The contract allows one markup of 15%. What is the price?
- $13,110
- $16,000
+ $18,400
- $19,400
! 120 x 95 = 11,400. Plus 4,600 is 16,000. Times 1.15 is 18,400. Show the three steps in the change order request, because reviewers sign what they can check.
? credit-change | @cost-change-pricing | 2
The owner deletes $30,000 of millwork and adds $42,000 of tile. Markup of 10% applies to the net change. What do you ask for?
- $12,000
+ $13,200
- $46,200
- $79,200
! 42,000 - 30,000 = 12,000 net, plus 10% is 13,200. Read the clause first, because contracts differ on whether credits carry markup and on who gives it back.
? progress-claim | @cost-progress-claim | 2
Work in place to date is $840,000. The owner keeps 10%. Payments so far come to $540,000. How much is due now?
+ $216,000
- $270,000
- $300,000
- $756,000
! 840,000 less 10% is 756,000. Take off the 540,000 already paid and 216,000 is due. A claim is always worked out from the total to date, not from this month alone.
? sov-line | @cost-progress-claim | 2
The duct line is worth $600,000. You billed 30% last month, and 45% is in place now. What is this month's gross amount for the line?
+ $90,000
- $180,000
- $270,000
- $330,000
! 45% - 30% = 15%, and 15% of 600,000 is 90,000, before anything is held back. Walk the floor with the foreperson and agree on the 45% there, not in the office.
? final-holdback | @cost-progress-claim | 2
A subcontract of $2,400,000 grew by $150,000 in approved changes. All the work is done and 10% has been held back throughout. How much is still being held?
- $15,000
- $240,000
+ $255,000
- $270,000
! 10% of 2,550,000 is 255,000. For a trade that is often more than the whole profit on the job, which is why closeout papers suddenly become urgent for them. Use that energy early.
? cpi-read | @cost-earned-value | 2
Earned value is $1.8M and actual cost is $2.0M. What does the cost performance index say?
+ 0.90, so each dollar spent bought 90 cents of planned work
- 1.11, so the work is being done for less than was planned
- 0.90, so the project is ten percent behind on its schedule
- 0.20, so two hundred thousand dollars are still to be spent
! CPI = 1.8 / 2.0 = 0.90. It is about cost. For time, compare earned value with planned value.
? eac | @cost-earned-value | 3
A trade package has a budget of $4.5M and has run at a CPI of 0.90 so far. If nothing changes, what will it cost at the end?
- $4.05M
- $4.5M
- $4.95M
+ $5.0M
! 4.5 / 0.90 = 5.0. Adding 10% to the budget gives 4.95, which is close and wrong. The more useful question is what has to change for the rest to go better.
? spi-read | @cost-earned-value | 2
The plan says that $4.0M of work should be in place. The work in place is worth $3.6M. What is the schedule performance index?
- 0.40
+ 0.90
- 1.11
- 3.60
! 3.6 / 4.0 = 0.90, so less is in place than planned. It says nothing about which work is missing. If the critical path is on time, 0.90 may be fine. If it is not, 1.05 would not help.
? productivity | @cost-forecast | 3
The budget is 0.5 hours per metre of pipe. The crew used 260 hours for 400 m, and 600 m are left. At the same pace, how many hours over budget will the whole run be?
- 60 hours
- 90 hours
+ 150 hours
- 390 hours
! 260 / 400 = 0.65 hours a metre. The other 600 m need 390, so 650 in total, against 1,000 x 0.5 = 500. You see 60 hours of overrun today and 150 are coming.
? risk-allowance | @cost-forecast | 3
Three risks are open. // $1.2M at 50%. // $800,000 at 25%. // $2.0M at 10%. // What is the probability-weighted total to compare with the contingency?
- $0.4M
+ $1.0M
- $2.0M
- $4.0M
! 600,000 + 200,000 + 200,000 = 1.0M. It is a guide, not a forecast, because each risk will either happen or not. Look at the worst case as well: $4.0M is more than the $2.9M left in this job's contingency.
? bid-level | @cost-bid-levelling | 3
Bid A: $1,180,000, without firestopping ($70,000) and lifts ($45,000). // Bid B: $1,250,000, all included. // Bid C: $1,220,000, without lifts ($45,000). // Which one is lowest for the same scope?
+ B, at $1,250,000
- A, at $1,180,000
- C, at $1,220,000
- A, at $1,225,000
! A comes to $1,295,000 and C to $1,265,000. The lowest number on paper was the highest in the end. Ask each bidder to confirm the missing items in writing before you decide.
? overtime-worth | @cost-forecast | 3
Overtime for $90,000 would finish the job 5 working days sooner. Running the site costs $12,000 per working day. No delay damages apply. Is it worth it on cost alone?
+ No, it costs $30,000 more than it saves
- Yes, it saves $60,000 and then $90,000 more
- No, because overtime can never save any money
- Yes, because five days are worth over $90,000
! 5 x 12,000 = 60,000 saved for 90,000 spent. If late damages of $25,000 a day did apply, the answer would turn around. Always ask what a day is worth before you buy one.
? ld-cost | @contract-delay-notice | 2
The contract sets liquidated damages at $25,000 per calendar day. The job finishes two weeks late. What is the exposure?
- $25,000
- $250,000
+ $350,000
- $500,000
! 14 calendar days x 25,000 = 350,000. Counting only the 10 working days gives 250,000, and that is the classic mistake. Read the clause to see which kind of day it means.
? committed | @cost-forecast | 1
What is a committed cost?
+ Money promised in signed subcontracts and purchase orders
- Money paid out already and confirmed by the bank statement
- Money set aside for problems that nobody has thought of yet
- Money that the owner has approved for next year's expansion
! Budget is the plan, committed is what you promised, actual is what you paid, and forecast is where it ends. A project gets into trouble when somebody reads one as another.
? contingency-use | @cost-forecast | 2
The construction contingency is $5.2M and $2.9M is left. The job is about halfway. Another $1.9M of changes is pending. What is the best comment?
+ Ask which pending items the owner pays and which ones hit contingency
- The contingency is fine, because more than half of the money is left
- The contingency is gone, because the pending changes use up all of it
- Move the $1.9M to next month, so that this report looks better to them
! Pending changes are not automatically your cost. Sort them by who pays and how likely they are. Then compare the rest with the risks of the second half, which holds commissioning and the finishes.
? tm-slips | @cost-change-pricing | 1
A crew is doing extra work on time and material. When should the daily sheet be signed?
+ The same day, by someone who saw the hours and the material
- At the end of the month, together with all of the other sheets
- When the change order has been approved and the price is agreed
- Never, because the foreperson's own list is good enough for it
! Sign for hours and material, not for who pays. You can note "signed for quantities only, entitlement not agreed". A month later nobody remembers if it was four people or six.
? forecast-honest | 3
You find out on Monday that a trade will overrun by $180,000. The monthly report is due on Friday. What do you do?
+ Tell the project manager today, with what you know and what you do not
- Wait until the number is exact, because early numbers cause a panic
- Put it in the report on Friday on the last page, in the small print
- Leave it out and hope that other trades will save the same amount
! Bad news early is information. Bad news late is a surprise. A range and a date for the exact number are enough for a first call.
? front-load | @cost-progress-claim | 2
A trade's schedule of values puts 40% of the price on "mobilization and submittals". What is your concern?
+ You would pay for work that is not done and lose your protection
- The trade would have too little money for its crews at the start
- The mobilization line has to be last, because of how forms print
- The total would go up, because early lines carry a higher markup
! If the trade fails halfway, what is left will not finish the work. Ask for lines that follow the building, by floor and system, with values that you can check by walking.
? stored-material | @cost-progress-claim | 2
A trade bills $150,000 for air valves stored in its own warehouse. What do you need before you agree?
+ Proof of purchase, insurance, title and a look at the valves
- A promise that they will be installed within the next quarter
- A photo of the warehouse from the outside with the sign on it
- Nothing, because all material may be billed as soon as ordered
! If the warehouse burns or the trade goes under, the owner has paid for nothing. Count them, tag them for the project and check that the contract allows off-site storage to be billed.
? crews-needed | 2
There are 1,440 square metres of board to hang in 4 working days. One crew hangs 90 square metres a day. How many crews do you need?
- 3
+ 4
- 6
- 16
! 90 x 4 days = 360 per crew, and 1,440 / 360 = 4. Then check the other limits: is there space, a lift and material for four crews, and is the rough-in ahead of them released?

# Contracts and changes @contract-types
? gmp-overrun | 1
On a guaranteed maximum price contract the cost goes over the maximum, and the scope has not changed. Who normally pays?
+ The contractor, because the maximum is a promise to the owner
- The owner, because the owner pays for the real cost of the job
- The architect, because the design turned out to be too expensive
- The trades, in equal parts, because they caused the higher cost
! That is what "at risk" means. If the scope changes, the maximum moves with it, but only by a signed change. This is why small undocumented extras are so dangerous.
? ccd-purpose | @process-change-order | 2
The owner and the contractor cannot agree on a price, but the work must start tomorrow. Which document fits?
+ A signed change directive, with the price to be settled later
- A request for information, with the price as the only question
- A supplemental instruction, which has no effect on the price
- A purchase order to the trade, with the price field left open
! It orders the work and says how the cost will be worked out. From the first hour, track labour, material and equipment daily, because your records become the price.
? verbal-change | @process-change-order | 1
The owner's representative tells your electrician on site to add six outlets. What is the right reaction?
+ Thank them, stop there and ask for it in writing through your team
- Add them, because the owner pays for the building and may decide it
- Add them, and put a note on the invoice at the end of the project
- Refuse, because the owner may not talk to the people on the site
! Directions follow the contract line: owner to contractor, contractor to trade. Six outlets may need a panel change and a closed wall opened. Friendly and in writing is the way.
? notice-why | @contract-delay-notice | 2
The hospital closes your access road for eight days. The effect on the schedule is not clear yet. What do you do first?
+ Send written notice now and work out the details afterwards
- Wait until the road opens, then count the days and send a bill
- Talk about it at the next meeting and see how the owner reacts
- Say nothing, because a complaint could harm the relationship
! Contracts give short deadlines. Standard forms in Canada and the United States use periods such as 10 working days and 21 days, and yours may be shorter. Notice keeps the door open. It is not an attack.
? concurrent | @contract-delay-notice | 3
The owner's late drawings and your late steel hold up the same critical work in the same two weeks. What is the usual result?
+ More time for the contractor, and each side carries its own cost
- More time and full costs, because the owner was late with its part
- No time and no money, because the contractor was late with its part
- Damages for both sides, added up and paid out of the contingency
! It is called concurrent delay, and lawyers love it. Contracts and courts differ, so treat this as the normal pattern. A clean, updated schedule is the evidence.
? backcharge-steps | @cost-backcharge | 2
A trade leaves its scrap in a corridor for the third time. You want to charge for the clean-up. What has to come first?
+ Written notice with a deadline to clean it, and photos of it
- The invoice, because a surprise is what makes people change
- A call to the owner, to say that this trade should be replaced
- A deduction from its next claim, with a word at the gate later
! Notice, a fair chance, proof, then the actual cost. A backcharge without those steps usually gets reversed, and you have paid for it with trust as well.
? conditional-waiver | @cost-progress-claim | 3
A subcontractor is asked for an unconditional lien waiver before it has received the payment. Why should it hesitate?
+ It would give up its rights even if the money never arrives
- It would have to pay the lien of all the other trades as well
- It would lose the holdback, which is always paid out up front
- It would have to finish the work before the next pay date comes
! Conditional waivers take effect when the payment clears. Unconditional ones work right away. The usual pattern is conditional for this payment and unconditional for the last one.
? hidden-condition | @contract-delay-notice | 2
A wall in the old hospital hides a steam pipe that is not on any drawing. The crew wants to work around it. What first?
+ Stop there, document it and give notice before it is disturbed
- Cut it out, because a pipe that is not on a drawing is not in use
- Work around it, and mention it when the final cost is worked out
- Cover it again, and move the new door one metre along the corridor
! It might be live, it might be insulated with asbestos, and it is certainly a changed condition. The designer and the owner have to see it as it was found.
? scope-gap | @cost-bid-levelling | 2
Who supplies the backing for the wall-mounted screens? The framer says electrical and electrical says the framer. When should this have been settled?
+ At buyout, when the scopes were compared line by line
- At handover, when the owner's staff hang up the screens
- At the first site meeting, by a vote among the forepersons
- At tender, by the architect, in a letter to every bidder
! Every project has these orphans: backing, access panels, final connections, patching. Keep a list, ask in each scope review and write the answer into the subcontract.
? flow-down | 2
Why does a subcontract refer to the contract between the owner and the general contractor?
+ So that the same rules, dates and duties bind the trade as well
- So that the trade can send its invoices to the owner directly
- So that the trade can see the profit of the general contractor
- So that the trade gets the same price as the main contract has
! It is called flow-down. If the owner needs seven days' notice, the trade has to tell you sooner than that. Read your prime contract before you quote a rule to a trade.
? holdback-why | @cost-progress-claim | 1
Why does an owner hold back a part of every payment, often 10%?
+ To protect against unpaid trades and unfinished or faulty work
- To earn interest, which helps to pay for the moves at the very end
- To pay the taxes of the general contractor at the end of the year
- To have money ready in case the architect asks for more changes
! In Canada it is called holdback and comes from lien law. In the United States it is called retainage and comes mostly from the contract. The release date matters to every small trade on the job.
? substantial | @process-closeout | 2
What does substantial performance, or substantial completion, mean in plain words?
+ The building can be used for its purpose, with minor work left
- The building is finished, and not a single deficiency is still open
- The building is weathertight, so the finishing trades can go ahead
- The building has been paid in full, so the warranty has run out
! It starts clocks for payment, holdback and often warranty, and stops the clock for late damages. The exact test is in the contract, and in Canada also in lien law.
? insurance-cert | @process-procurement | 1
A crew arrives at 06:45 on its first day. The company's insurance certificate expired last month. What do you do?
+ Hold them at the gate until a valid certificate has arrived
- Let them start, because the renewal is only a matter of paper
- Let them start, as long as they stay away from the machines
- Send them home for a week and find another company to do it
! If somebody gets hurt or water pours through three floors, nobody asks how nice you were. Many brokers can send a certificate within the hour, so call before you cancel the day.
? change-late-approval | @process-change-order | 3
CO-041 adds equipment to an operating room. The price is with the owner, and the ceiling there closes in ten days. What do you put in your message to the owner?
+ The date you need a decision, and what it costs if it comes later
- The full history of the change, so that they see how long it took
- A new price that is 10% higher, so that they feel some pressure
- A reminder that changes are always bad for a construction project
! Owners decide faster when they see the last cheap day. "Before 19 October no rework, after that we reopen a finished ceiling" is information, not pressure.

# Safety @role-hse
? stop-work | @safety-incident | 1
You are three weeks into the job. You see a worker near an open slab edge without any fall protection. What do you do?
+ Stop the work now, get the worker back, then call the supervisor
- Take a photo and add it to the observation list for the afternoon
- Look for the foreperson first, because you are not the supervisor
- Mention it at the toolbox talk tomorrow, without giving any names
! Everybody on site has that authority from the first day. Speak calmly, from the side, so that nobody turns around in surprise. The paperwork comes after the person is safe.
? hierarchy | @safety-flha | 1
Workers have to reach under a slab edge to drill. Which control is the strongest?
+ Change the plan so that the holes are drilled before the lift
- Give every worker a better harness and a longer training course
- Put up a sign, and paint a yellow line two metres from the edge
- Rotate the crew, so that nobody has to do it for the full shift
! Eliminate, replace, guard, organise, protect: in that order. A harness is the last line because it only works if it is worn, clipped, anchored and followed by a rescue.
? guardrail-out | @safety-fall-protection | 1
A crew took out a guardrail to bring in material. The material is in, and the crew has gone for lunch. What is wrong?
+ The opening is unprotected, and it has to be guarded at all times
- Nothing, as long as they put it back before the end of the shift
- Nothing, because everybody saw it when they walked over to lunch
- The rail was removed by the wrong trade, so they need a new permit
! Whoever opens it owns it until it is closed again, with a person there or a barrier set back from the edge. Put it back now and talk to the crew after.
? floor-hole | @safety-fall-protection | 1
You find a loose sheet of plywood on the floor of Level 5. When you lift one corner, there is a 500 mm hole below. What does a proper cover need?
+ Strength for the load, fixing so it cannot move, and a clear mark
- A coat of orange paint, and a sandbag on each one of the corners
- A strip of red tape around it and a sign that says "keep out" here
- A second sheet on top, and a note in the log with the exact time
! People pick up loose plywood and step forward into the hole. Fix it to the slab and write "hole" on it. Then find out who left it.
? fall-clearance | @safety-fall-protection | 3
A 1.8 m lanyard has an absorber that opens by 1.1 m. The harness ring is 1.5 m above the boots. Allow 0.3 m of stretch and 0.9 m to spare. How much clear height is needed below the anchor?
- 2.9 m
- 3.8 m
- 4.7 m
+ 5.6 m
! 1.8 + 1.1 + 1.5 + 0.3 + 0.9 = 5.6 m. With the anchor at slab level and 4.5 m per storey, the worker would hit the floor below. A shorter restraint, a retracting lifeline or a guardrail is the answer.
? ladder-angle | @safety-fall-protection | 1
A ladder leans against a landing 4.8 m up. How far out should its base stand from the wall?
- 0.6 m
+ 1.2 m
- 2.4 m
- 4.8 m
! One out for every four up: 4.8 / 4 = 1.2 m. Tie it at the top, and let the rails stand about a metre (3 ft) above the landing so that people can hold on when they step off.
? trench-entry | @safety-excavation | 1
A worker stands in a 2.4 m deep trench with straight walls and no box. The answer to your call is "two more minutes". What do you do?
+ Get the worker out now, and keep it empty until it is protected
- Allow the two minutes, and stand by with a phone in your hand
- Ask a second worker to go in and help, so that it is done faster
- Put a ladder in, so that there is a way out if the soil starts to move
! A cubic metre of soil weighs more than a small car, and a wall falls in less than a second. There is no time to climb. Never send in a second person.
? spoil-edge | @safety-excavation | 2
The excavator piles the soil right at the edge of the trench. What are the two dangers?
+ Its weight pushes the wall in, and pieces roll onto people below
- It mixes with the topsoil, and the backfill then fails its test
- It takes up more room there, and more trucks are needed to move it
- It hides the survey stakes, and the pipe could get the wrong slope
! Rules ask for a set distance from the edge, often 0.6 m to 1 m, and more is better. The same goes for pipe stacks, pumps and trucks.
? loto-remove | @safety-lockout | 2
At 17:30 a plumber's personal lock is still on a pump switch, and the plumber has left the site. The next crew needs the pump. What is right?
+ Follow the lock removal procedure, starting with a call to the owner of the lock
- Cut the lock off, because the shift is over and nobody is working on the pump
- Use the spare key that the foreperson keeps for exactly these occasions
- Run the pump from another switch, so that the lock can stay where it is
! Only the person who placed the lock removes it. The exception is a written procedure: prove that this person is not on site, reach them, check the equipment, get a supervisor's signature and tell them before they start again.
? hot-work-permit | @safety-hot-work | 1
A welder has a permit, a clear area and an extinguisher. Who else does the job need?
+ A fire watch who does nothing else, during the work and after it
- A second welder, who can take over as soon as the first is tired
- An electrician, who can turn the power off if the lights flicker
- A cleaner, who sweeps up the sparks before they can cool down
! Fires from hot work often start after the crew has left. Many permits ask for a watch of 60 minutes afterwards. Look at the level below as well, because sparks find every hole.
? hot-work-below | @safety-hot-work | 2
Someone is grinding at the edge of a sleeve on Level 5. Where is the danger that is easiest to miss?
+ On Level 4, where sparks fall through the hole onto stored foam
- On Level 5, where the noise covers the voices of the next crew
- On Level 6, where smoke could stain the new concrete from below
- In the trailer, where the permit might not be filed by the evening
! Hot metal travels ten metres and more and falls through any gap. Cover the holes, clear the floor below and put a second watch there if you cannot see it.
? silica | 1
A worker is dry cutting concrete block, in a cloud of dust. What should change first?
+ Use water or a saw with a vacuum shroud, so there is no cloud
- Give the worker a paper mask, and move the others further away
- Turn on a fan, so that the dust gets blown out over the street
- Do it early in the morning, when there are fewer people about
! Silica dust damages the lungs for good, and a cloud that you can see is already far too much. Control the dust at the tool first, then add the right respirator.
? near-miss | @safety-incident | 1
A wrench falls from Level 5 and lands two metres from a worker. Nobody is hurt. What should happen?
+ Report it, find out why it fell and fix that for all the crews
- Leave it, because everybody had a hard hat on, as required
- Send the owner of the wrench home, and do not write it down
- Note it at the end of the year, in the report on tool losses
! The difference between a near miss and a funeral is two metres of luck. Ask about tool lanyards, toe boards, netting and the exclusion zone. Thank the person who reported it.
? trir | @safety-incident | 2
A project had 3 recordable injuries in 400,000 hours worked. What is its TRIR?
- 0.75
+ 1.5
- 3.0
- 6.0
! 3 x 200,000 / 400,000 = 1.5. The 200,000 stands for 100 people who work for a year. On a small job one injury moves the number a lot, so read it together with near misses and observations.
? incident-first | @safety-incident | 1
A worker has fallen from a ladder and is lying on the floor. What is the right order?
+ Make it safe and get first aid, then secure the scene and report it
- Take photos of the ladder, then call first aid and wait for them
- Help the worker up, walk to the trailer and then fill in the form
- Call the foreperson and the office, then ask if any help is needed
! Do not move an injured person unless it is more dangerous to stay. Once first aid has taken over, leave everything as it was. The authorities may have to see it, and the investigation needs it.
? investigation | @safety-incident | 2
The report on an injury says "cause: the worker was careless". Why is that a weak answer?
+ It fixes nothing, because the conditions stay the same for the next
- It is too short, because a report needs at least one full page of it
- It is too kind, because the worker should be named and also punished
- It is too late, because causes have to be known on the very same day
! Ask why it made sense at that moment: the ladder, the time pressure, the light, the missing lift. People make mistakes everywhere, and good systems make them survivable.
? confined | @safety-confined-space | 2
A worker collapses inside a manhole. A second worker wants to climb in and help. What do you do?
+ Keep everybody out and call the trained rescue team right away
- Allow it, but only with a rope tied around the waist before entry
- Allow it, if it takes less time than one person can hold a breath
- Keep everybody out, and lower a fan until the first one wakes up
! Many people who die in confined spaces are would-be rescuers. The air that took the first one takes the second one in seconds. The rescue plan belongs in the permit, before anybody goes in.
? temp-heat | 2
Propane heaters without a vent are warming Level 3 behind closed tarps. Two workers have headaches. What do you suspect?
+ Carbon monoxide, so get everybody out and get the air tested
- Dry air, so put a few buckets of water next to the heaters there
- A cold that is going around, so send the two of them home early
- Loud heaters, so hand out ear plugs to all the workers up there
! Carbon monoxide has no smell. Headache, dizziness and nausea in several people at once is an alarm. Use indirect-fired heat with the burner outside, ventilation and monitors.
? gfci | @trade-electrical | 1
Why does a hand tool on a wet slab need a ground fault device in its circuit?
+ It cuts the power in an instant when current leaks to ground
- It keeps the voltage steady when several tools start up at once
- It makes the tool run cooler, so that its motor lasts a season
- It stops other people from unplugging the tool during the work
! A normal breaker protects the wire. A GFCI protects the person, because it trips at a few thousandths of an amp. Press its test button before the shift.
? lift-out | @machine-scissor-lift | 2
A worker in a scissor lift stands on the mid rail to reach a clamp. What should you say?
+ Come down and use a higher lift, because feet stay on the deck
- Clip the lanyard to the clamp, and then it is all right to climb
- Ask a second person to get in and hold on to the harness belt
- Put a stepladder on the deck, because that one is made to stand on
! The rails are the fall protection, and it stops working when you stand on them. Reach is a planning question: which lift was ordered, and for which height?
? scaffold-tag | @trade-scaffold | 1
A scaffold has a red tag, and the bricklayers want to start in the morning. What does the red tag tell you?
+ Nobody may use it until a competent person has released it
- It is loaded to the limit, so no more brick may go up today
- It can be used with a harness, as long as the wind stays low
- It was inspected today, and it is good for the whole of the week
! Green is ready, yellow has limits that are written on it, and red is closed. Scaffolds are checked before each shift and after storms or changes, and the date on the tag proves it.
? rebar-caps | @trade-rebar | 1
Vertical dowels stick out of the slab beside a walkway. What do you ask for?
+ Protection on the ends that can stop a person from being impaled
- A coat of zinc paint on the ends, because they will rust in rain
- A shorter length, so that the ends do not reach above knee height
- A piece of tape on each one, so that the survey crew can count them
! Small plastic mushroom caps prevent scratches, and many of them do not stop a fall. Use caps with a steel plate, or a wood trough that is rated for it, and move the walkway.
? new-worker | 1
A new labourer starts on Monday. Which period deserves the most attention?
+ The first month, because new workers are hurt far more often
- The last month, because experienced workers grow too careful
- The first hour, because after that the site is known well enough
- The second year, because the training has been forgotten by then
! New to the trade, new to the site or new to the crew all count. Assign a partner, check in twice a day and ask to be shown, because a nod proves nothing.

# Cranes, lifts and deliveries @trade-crane-rigging
? radius-capacity | 1
What happens to the capacity of a tower crane when the load moves further out along the jib?
+ It goes down, because the load has a longer lever on the crane
- It goes up, because the counterweight has more room to do its work
- It stays the same, because the load does not weigh any more there
- It changes only with the wind, and the distance does not matter
! Always ask for weight and radius together. A load that flies easily at 20 m may be impossible at 50 m. The load chart shows the limit for each radius.
? gross-load | @safety-lifting | 2
A bucket holds 1.5 cubic metres of concrete at 2,400 kg per cubic metre. The bucket weighs 450 kg and the rigging 50 kg. What does the crane lift?
- 3,600 kg
- 3,650 kg
- 4,050 kg
+ 4,100 kg
! 1.5 x 2,400 = 3,600, plus 450 and 50. The chart counts everything below the hook, and with some cranes the hook block as well. The forgotten rigging is what tips a tight lift over the line.
? critical-lift | @safety-lifting | 3
The load is 4,100 kg. At this radius the chart allows 4,500 kg. The site plan calls every lift above 85% of the chart a critical lift. What does that mean here?
+ At 91% it needs a written plan and sign-off before it goes up
- At 91% it is fine, because there are still 400 kg to spare here
- At 91% it is forbidden, and the load must be split in two parts
- At 85% it would need a plan, but above that the operator decides
! 4,100 / 4,500 = 0.91. The threshold is a project rule, so look it up in your lift plan. Often the simplest answer is to land it closer, or to fill the bucket less.
? sling-angle | @safety-lifting | 3
A load of 2,000 kg hangs on two slings, each at 60 degrees from the horizontal. How much does each sling carry?
- 1,000 kg
+ 1,155 kg
- 1,414 kg
- 2,000 kg
! Half the load divided by the sine of the angle: 1,000 / 0.866 = 1,155 kg. At 30 degrees each sling would carry the full 2,000 kg. Flat slings are dangerous, long slings are kind.
? wind-stop | @machine-tower-crane | 2
Gusts are at the crane's limit. A foreperson says, "One last pick, then we are done for the day." Who decides?
+ The operator can refuse, and nobody may put on pressure to lift
- The foreperson, who knows best how urgent the material really is
- The superintendent, who pays for each hour that the crane costs
- The trade, because the load belongs to them and so does all the risk
! A big, light panel is a sail. The limit applies to the wind at the hook and the shape of the load as much as to the weight. Take the lost hour to the next look-ahead.
? stop-signal | @safety-lifting | 1
During a lift you see that a rope is caught on a guardrail. You are not the signal person. What may you do?
+ Give the stop signal, because anybody may stop a lift
- Tell the signal person's boss, and wait for a reaction
- Nothing, because only one person may talk to the crane
- Free the rope yourself, before the load goes any higher
! One person guides the crane, but the operator obeys a stop from anyone. Learn the signal on your first day. Never reach for the rope or the load.
? under-load | @safety-lifting | 1
The shortest way to your trailer goes under the path of a crane pick. What do you do?
+ Wait or go around, because nobody walks under a hanging load
- Walk quickly, because the load is only overhead for a moment
- Walk with your hard hat on, because that is what it is made for
- Look up all the time, so that you can jump out of the way of it
! A hard hat protects you from a bolt, not from a bundle of steel. If people keep walking there, the exclusion zone is in the wrong place or nobody is guarding it.
? delivery-clash | @role-superintendent | 2
At 07:00 three trucks stand at Gate A: drywall, rebar and a pump. There is one lane and one hoist. The pour starts at 08:00. What do you do?
+ Pump first, wave the rest to the holding area and call new times
- First come, first served, because everything else would be unfair
- Drywall first, because it is the lightest and will be done quickest
- Send all three away, because none of them had a slot on the board
! Decide by what the critical work needs. Then fix the cause: a delivery calendar with slots, a named contact and a rule for trucks that arrive without one.
? hoist-size | @trade-hoist | 2
Prefabricated racks of 6.0 m arrive on Friday. The hoist car is 4.0 m long. When should somebody have noticed this?
+ When the rack length was chosen, against hoist, doors and corners
- When the truck arrives, because only then can the rack be measured
- When the hoist is taken down, because then there is room for them
- When the racks are bolted together, because that is on the floor
! Check the whole path: truck, crane or hoist, door, corridor turn, lift height. It takes a tape, the plan and ten minutes. Racks that do not fit the hoist need the crane and an open bay.
? two-trades-hook | @machine-tower-crane | 2
Steel and formwork both booked the crane for 09:00. The pour of Level 6 depends on the formwork, and the steel has 8 days of float. Who gets the hook?
+ Formwork, and steel gets the next slot, with the reason explained
- Steel, because the ironworkers have the more expensive crew waiting
- Neither, until both of them agree on it between themselves later
- Both, with one lift each in turn until one of them has finished
! Float decides, not volume. Explain it in one sentence and give the other crew a real time. People accept a no that comes with a reason and a slot.
# Quality and inspections @process-itp
? hold-point | 1
What is a hold point in an inspection and test plan?
+ Work stops there until the named person has checked and signed
- Work slows down there, so that the crews can clean up the area
- Work goes on, but a photo has to be taken by the end of the day
- Work stops there for as long as the concrete needs to harden
! A witness point is softer: the inspector is invited, and if nobody comes at the agreed time the work may go on. Know which one you have before you tell a crew to continue.
? ncr-or-punch | @quality-ncr | 2
A chilled water pipe on Level 4 was installed with the wrong wall thickness, over 60 m. Is that a punch item or an NCR?
+ An NCR, because it breaks the spec and needs a formal decision
- A punch item, because the pipe can be replaced before handover
- A punch item, because nobody can see it above the ceiling anyway
- Neither, because the pressure test will show whether it is strong
! Punch items are small things to finish or touch up. A non-conformance needs a cause, a decision by the engineer to replace, repair or accept, and a check of where else it happened.
? ncr-cause | @quality-ncr | 2
The wrong pipe has been replaced. What is still missing before the NCR can be closed?
+ The cause and a step that stops it from happening again
- A new pipe supplier, chosen from three written offers
- A letter from the owner that accepts the new pipe too
- A photo of the old pipe on its way to the scrap yard
! Was the order wrong, the delivery not checked or the label missing? If nobody checks pipe at the gate, the next truck brings the same problem.
? first-work | @process-mockup | 1
A new crew has finished the first of 40 bathrooms. What is the best use of the next hour?
+ Check it with the foreperson and agree on what good looks like
- Let them start three more, so that you can compare them later on
- Move the crew on, because the first one always takes too long
- Wait for the tenth, because the first one is never a fair sample
! It is called a first work inspection. One bathroom is a lesson and forty are a claim. Write down the points and hang the photo on the door of the next room.
? punch-item | @process-punch-list | 1
Which punch list entry is most useful?
+ Room 312, east wall, 1.2 m high: patch 40 mm hole. Drywall. Friday
- Room 312: the wall looks bad, and someone should have a look at it soon
- Level 3: several holes and scratches in many rooms, please fix them all
- East wall: damaged again, as I said last week. This is not acceptable!
! Place, problem, trade and date. The person who fixes it was not in the room with you. One entry for each item means that it can be closed.
? rolling-punch | @process-punch-list | 2
Why do good teams start the deficiency list while the trades are still on the floor?
+ Fixes are quick while the crew, tools and lift are still there
- The list has to be long enough before the owner will accept it
- The trades have to be paid for each item that is found on time
- The inspector counts the items and gives a mark for each floor
! A missing screw costs a minute today. In three months it costs a trip, an escort, a ladder and a cleaner. The goal is a short list at the end, not a long one.
? inspector-fails | @process-inspections | 2
The building inspector fails a wall for a missing firestop. The crew says, "We will fix it, just board it." What do you say?
+ Fix it, get it inspected again, and close it after the sign-off
- Fix it, take a good photo and close it, because time is so short
- Close it now and leave a small hole for looking inside later on
- Ask for another inspector, who may look at the drawing differently
! The sign-off belongs to the inspector, not to you. Ask on the spot when the inspector can return and if photos are enough. Some do, and then you have that in writing.
? test-instrument | @process-pressure-test | 2
A pressure test looks perfect. The gauge has no calibration sticker. Is the test good?
+ Not yet, because you cannot prove that the reading is right
- Yes, because the needle stayed in the same place all the time
- Yes, because calibration is only needed for medical gas tests
- Not yet, because the test has to be done at night when it is cool
! A sheet without a valid gauge number is the first thing that a reviewer rejects. Check it before the test starts. A gauge with a range that suits the pressure matters too.
? material-arrival | @process-inspections | 1
A truck of doors arrives. When is the best time to check sizes, damage and count?
+ At unloading, before you sign the delivery slip
- When the installer needs the first of the doors
- At the end of the month, along with the invoice
- After the crate has been carried up to the floor
! Your signature says that it arrived complete and undamaged. Write what is wrong on the slip, take a photo and call the same day. Doors for a hospital can take months to replace.
? tolerance-chain | @process-layout | 3
Each of ten rooms is 4 mm too wide, and 5 mm is allowed for each room. What happens at the end of the corridor?
+ The last wall is 40 mm out, so measure from the grid each time
- Nothing, because every one of the rooms is within its tolerance
- The error cancels out, because walls are both too long and too short
- The last room is 4 mm out, because the tolerance is not added up
! Small errors in the same direction add up. Laying out each wall from a grid line, and not from the last wall, keeps them apart.
? mockup-changes | @process-mockup | 2
The nurses ask in the mock-up room for the sink to move by 300 mm. The drawings are approved. What do you do?
+ Record it, price it and get a decision before rough-in starts
- Refuse, because approved drawings can no longer be changed now
- Move it in all 96 rooms, because the users know what they need
- Move it in the mock-up only, and see if anyone mentions it again
! This is the cheapest moment for the change and also the moment when it is easy to do it without a price. A PCO with a decision date serves both sides.

# Commissioning and closeout @process-commissioning
? cx-start | 1
When does good commissioning start?
+ During design and submittals, long before anything is switched on
- On the day that the permanent power is connected to the building
- After substantial completion, when the trades have left the site
- When the owner calls for the first time, because a room is too warm
! The commissioning agent checks if the design can be tested and if the submittals match. On site it becomes checklists, start-ups and then tests of whole systems.
? cx-order | 2
Which order is right for a new air handler?
+ Installation checks, start-up, balancing, functional tests
- Functional tests, installation checks, start-up, balancing
- Balancing, installation checks, functional tests, start-up
- Start-up, functional tests, installation checks, balancing
! Each step relies on the one before. If you test the controls on a unit that is not balanced, you find problems that are not there and miss those that are.
? power-first | @schedule-critical-path | 2
Permanent power slips by three weeks. Which work is hit the hardest?
+ Start-up and testing of the air, chilled water and controls
- Painting of the stairwells and the corridors on all the floors
- Delivery of furniture and the training of the reception staff
- Backfilling, paving and the planting of trees by the entrance
! Large fans, chillers and elevators need it, and every test after them waits as well. Temporary power can run some units, but the hospital needs proof on its own system.
? functional-fail | 2
During the test an air handler does not restart after a simulated power failure. Who should be there to solve it?
+ Controls, electrical, mechanical and the commissioning agent
- The controls trade alone, because it must be a software error
- The owner alone, because it will be their building in the end
- The electrician alone, because the test has to do with power
! Restarting needs power transfer, a drive, a safety switch and a line of code. In separate visits, each trade finds that its own part is fine. Together it takes an hour.
? om-manuals | @process-closeout | 2
When should you ask the trades for operation and maintenance manuals?
+ With the equipment submittals, and then track them like a trade
- In the week of the handover, when the serial numbers are known
- After the warranty has ended, when the owner starts to need it
- Only if the owner asks for them, because no one ever reads them
! In the last month the trades are on other jobs and the office is empty. A missing manual can hold back money, training and the milestone itself.
? training | @process-closeout | 2
The owner's staff will be trained on the new chillers. What makes the training useful?
+ It is on the real machine, recorded, with the final manuals there
- It is done before start-up, so that the staff can switch it on alone
- It is short, and the supplier's sales person does all of the talking
- It is held in the trailer, so that everybody is able to sit down there
! People on the night shift cannot come, and staff change. A recording and a one-page start-stop guide are used for years.
? attic-stock | @process-closeout | 2
The spec asks for extra ceiling tiles and paint as attic stock. The flooring crew uses the last spare box for repairs. What is the issue?
+ The owner is owed that stock, and a later batch may not match
- The box is now empty and has to be thrown away as special waste
- The flooring crew needs a certificate to work with ceiling tiles
- The tiles have to be counted again, and that needs a work permit
! Order attic stock with the main order, from the same batch. Store it apart, hand it over against a signature and keep the slip for closeout.
? occupancy | @process-closeout | 2
The rooms look perfect, but the elevator licence is missing. The owner wants to move patients in on Monday. What do you say?
+ Not until the authorities release it, and here is the plan for that
- Yes, because the stairs are open and the patients can be carried up
- Yes, if the owner signs a letter that takes over all of the risks
- Not before every single item on the deficiency list has been closed
! Occupancy depends on authorities: fire alarm, sprinklers, elevators, medical gas, exits. Make that list a year ahead. Small deficiencies may be finished later, but these may not.
? warranty-call | @process-closeout | 2
Four months after handover a nurse reports that a door closer leaks oil. What is the contractor's part?
+ Get the door trade back under warranty and confirm the repair
- Explain that the contract is over since the keys were given back
- Send the nurse the phone number of the factory that made the part
- Wait for the one-year visit, and look at all of the doors that day
! For the owner your company is still the address. Quick answers in the first year decide who gets asked about the next building.

# People and communication @role-project-coordinator
? minutes-action | @doc-meeting-minutes | 1
Which line in the meeting minutes is most likely to get something done?
+ Jun Park sends the door hardware submittal by Thursday 8 October
- The team will look into the door hardware as soon as possible now
- Door hardware was discussed at length, and all agreed it is urgent
- Somebody from the office should check the hardware with the trade
! One person, one action, one date. "The team" does not have a phone. Send the minutes the same day, while people still remember that they said yes.
? email-subject | @process-email-triage | 1
Which subject line helps a busy architect most?
+ RFI-0412, Level 4 corridor duct: decision needed by 9 October
- Urgent!!! Please read this immediately, it is very important
- Question about the thing that we were talking about yesterday
- Fwd: Re: Re: Fwd: corridor, drawings, pictures and other items
! What, where and by when, before the mail is even open. If everything is marked urgent, nothing is. For something that is truly urgent, pick up the phone.
? bad-news | @role-project-manager | 1
You sent the wrong drawing revision to the rebar shop yesterday. Nobody has noticed. What do you do?
+ Call the shop now, then tell your manager what you have done about it
- Send the right one with no comment and hope that they use the new file
- Wait and see, because the shop may not have started to cut anything
- Ask the shop to say that the mistake happened on their side of the line
! Bars can be stopped before they are cut, not after. Everybody makes this mistake once. What people remember is how fast they heard about it from you.
? inspector-late | @process-inspections | 3
It is 14:30. The wall inspection was booked for 13:00 and nobody has shown up. The board crew is waiting. What is the best move?
+ Call the inspector, keep the wall open and move the crew to a ready room
- Board the wall, take photos and tell the inspector that it was too late
- Send the crew home, because without an inspection there is nothing to do
- Let the crew wait, because the inspector could still arrive at any minute
! A phone call may bring somebody by 15:30, or a written yes to photos. Meanwhile four people are paid to work. That is why the look-ahead always has a second room that is ready to go.
? crew-conflict | @role-superintendent | 2
The duct crew and the sprinkler crew both claim the same corridor this morning, and it is getting loud. What do you do?
+ Take both forepersons aside, look at the plan and decide the order
- Let them settle it, because they are adults and have their own bosses
- Give it to the crew that arrived first, and send the other one home
- Send both crews to other floors, until the coordination meeting on Friday
! Calm, away from the crews, with the coordination drawing on the table. Then ask why both thought they had it. The weekly plan or the handover between them has a hole.
? foreman-experience | @role-field-coordinator | 1
You are new. A foreperson with 25 years of experience says that your drawing is wrong. What is a good reply?
+ Show me what you see, and let us check it against the latest issue
- The drawing was approved, so please build it like that until further notice
- You are surely right, so build it the way that you have always done it
- I will ask my boss about that, and somebody will call you next week
! It may be a real bust, or it may be an old sheet. Both are worth five minutes. Asking good questions earns more respect than pretending to know.
? owner-date | @role-project-manager | 2
The owner asks you in the corridor, "Will Level 3 be ready on the 20th?" You are not sure. What do you say?
+ I will check it with our scheduler and give you an answer by 4 pm
- Yes, sure, because a confident answer keeps an owner calm and happy
- No, because it is always safer to give a date that is easy to beat
- That depends on the trades, so you would have to ask them about it
! In the owner's mind your guess becomes a promise. A time for the real answer, kept to the minute, builds more trust than a quick yes.
? backdate | @doc-notice-email | 2
Your colleague forgot to send a delay notice. You are asked to date it two weeks back. What do you do?
+ Refuse, send it with today's date and tell the project manager
- Do it, because the delay is real and only the paper came too late
- Do it, but note the real date in small letters at the lower edge
- Refuse, and say nothing about it, because it is not your letter
! A false date is fraud, and it can destroy a good claim along with your name. A late notice with an honest date can still be worth something.
? bid-secret | @process-procurement | 2
A bidder calls you. "Just tell me roughly where the others are. I can go lower." What is the answer?
+ No, prices are confidential, and every bidder gets the same facts
- Only the lowest number, but not the name of the company behind it
- Only against a promise to be at least five percent lower
- Yes, because a lower price is in the interest of the whole project
! Passing prices around is called bid shopping. The good trades stop bidding to you. Report the call to whoever runs the tender.
? gift | @role-project-manager | 2
A subcontractor who is waiting for your sign-off on a claim offers you hockey tickets worth $600. What do you do?
+ Decline, and tell your manager, because you are judging its claim
- Accept, because everybody in construction does that once in a while
- Accept, but only after the claim has been approved and is paid out
- Accept, and give the tickets to the crew, so that nobody can object
! Even if it changes nothing, nobody would believe it later. Most companies have a gift rule with a limit. If you have to think about it, ask.
? payment-change | @process-payment-fraud | 2
An email from a supplier says that its bank account has changed and that today's $210,000 should go to the new one. What do you do?
+ Call a known number at the supplier and hold the payment meanwhile
- Pay it, because the email has the right logo and the right name on it
- Reply to the email, and ask if the new account number is really correct
- Pay half of it to each account, so that the risk is cut down in the middle
! This is a common fraud, and the money is usually gone within hours. Never use the phone number or the reply button in the email itself. Two people should confirm every change of bank details.
? patient-photo | @process-icra | 2
You take a progress photo at the link bridge, and a patient is in the background. What do you do?
+ Delete it, take a new one and keep people out of the picture
- Post it, because the patient is small and a bit out of focus
- Keep it, but only show it to people who work for the company
- Ask a nurse later who that was, and if it would be a problem
! Privacy in a hospital is law. Look at the whole frame before you press the button. That includes names on doors, screens and whiteboards.
? toolbox-language | @safety-flha | 2
Two workers nod at everything in your orientation, but their English is weak. How do you find out if they understood?
+ Ask them to show or tell you, with a translator if it is needed
- Speak louder and more slowly, until they stop nodding at you there
- Get their signature, because it proves that the message has arrived
- Give them the English handout, so that they can read it at home later
! A nod is politeness. "Show me where you go when the alarm sounds" is a test. Drawings, colours and a partner who speaks both languages help more than paper.
? nurse-complaint | @process-icra | 2
A nurse complains about dust at the barrier. The gauge reads fine and the work follows the permit. What do you do?
+ Go there with her, look at it and tell her what will happen next
- Send her the readings, because they show that there is no problem
- Ask her to put her complaint in writing to the project's mailbox
- Tell her that the work will be finished in a few weeks at the most
! Her eyes are better than your gauge: a torn seal, a cart, a door left open. And if there is nothing, she has at least met somebody with a name who came.
? escalate | @process-meeting-coordination | 2
A trade has promised to finish its shop drawings three Fridays in a row. Today is the third Friday, and nothing came. What now?
+ Call its project manager with the facts and agree on a recovery plan
- Write a fourth friendly reminder and ask for the drawings by next Friday
- Do nothing, because the delay will be the trade's own fault in the end
- Complain about the trade in the big meeting, in front of the other ones
! Escalation is a normal tool, not an insult: what was promised, what it holds up, what you need. Tell your contact that you are making the call. A public scolding wins an enemy.
? oac-surprise | @process-meeting-oac | 2
Ten minutes before the owner's meeting you learn that the curtain wall is another week late. What do you do?
+ Tell your project manager now, so that the owner hears it from us
- Keep it for the next meeting, because the agenda has been sent out
- Say it in the meeting, so that everybody gets the news at one time
- Leave it out, and correct the date quietly in the next month's report
! Your manager needs three minutes to call the fabricator and to choose the words. An owner who hears it from somebody else stops trusting the rest of the report.
? plan-tomorrow | @role-superintendent | 1
What should a foreperson know before the crew starts at 07:00?
+ Where they work, what is ready, what could hurt them and who is near
- How many hours are left in the budget, and what the last claim paid
- Which other projects the company has, and who will be working there
- When the next big meeting is, and what is going to be served for lunch
! If the crew learns at 07:00 that the area is not free, the first hour is lost and the day is improvised. Good sites plan tomorrow at 14:00 today.

# Judgement calls @role-superintendent
? rain-opening | 2
It is 15:00 and heavy rain is forecast for 18:00. The Level 4 slab still has open sleeves and shafts, and Level 3 has new board. What do you do first?
+ Plug and cover the openings now, with everyone who can be spared
- Take photos of the board, in order to have proof for the insurance
- Hope that the forecast is wrong, because it often is at this time
- Move the board crew to Level 2, and look at the damage tomorrow
! Three hours are enough for plugs, curbs and sandbags. Put somebody on call for the evening, with a wet vacuum. The next step is a rule that sleeves get plugged when they are stripped.
? early-crew | 2
A framing crew arrives a week early, "because the other job was delayed". Level 5 still has reshores in place. What do you say?
+ Not on Level 5, but let us see if there is ready work for you elsewhere
- Great, start on Level 5 and work around the reshores wherever they stand
- Great, take out the reshores that are in your way and stack them nicely
- No, come back in a week, because the schedule cannot be changed at all
! Early people are a gift only if the work is ready. Layout, stairs, backing or prefabrication may be ready. Working around shores makes go-backs, and moving them is dangerous.
? friday-pour | @process-pre-pour | 3
It is Wednesday. Thursday's pour has a checklist with one open item: the engineer has not seen the added bars at the shaft. The pump is booked. What do you do?
+ Call the engineer now for a visit or photos today, with a time to decide
- Pour on Thursday, and show the engineer the photos after the weekend
- Cancel the pump now, because an open item always means that it is off
- Sign it yourself, because the bars look the same as they do on the drawing
! Work backwards: when is the last moment to cancel the pump, and what does the engineer need by then? Give people a deadline and a choice. Nobody but the engineer closes that item.
? dead-hoist | @trade-hoist | 3
The hoist breaks down at 09:00, and the repair will take until tomorrow. Six trades need material on the upper floors. What do you do first?
+ List what each crew can do without it, and share out the crane time
- Tell all six to carry their material up by the stairs until it runs
- Send all six home, and tell them that they will be paid by the hoist
- Give the crane to the loudest one, and wait until the others call you
! Most crews have half a day of work on their floor. The critical one gets the next pick. Then log the hours, because somebody will ask for them.
? cheap-trade | @cost-bid-levelling | 3
One drywall bid is 22% below the other two. The buyer wants to sign it today. What do you suggest?
+ A scope review with them first, to find what is missing or misread
- Sign quickly, before the bidder notices that it has made a mistake
- Reject it, because the lowest bid always ends in trouble on the job
- Take the middle one, because it is usually the right price for a job
! It may be a missed floor, a missing lift or a clever method. If they fail halfway, the replacement costs more than the saving. Check the drawings they priced, their crew and their other work.
? safety-schedule | @safety-incident | 2
A superintendent says, "We lose the day if we stop for the missing guardrail. Just be careful." What do you do?
+ Keep it stopped, offer to help fix it fast and call safety if needed
- Go on, because the superintendent carries the responsibility for that
- Go on, but write an email that says that you did not agree with it
- Leave the site, because nobody can make you work with such a person
! The rail takes 20 minutes. Your right to stop does not depend on rank. A calm sentence works best: "I will get the rail and two people, and we are running again by 10."
? material-early | @role-superintendent | 2
The flooring supplier offers to deliver all 2,400 square metres now, four months early, at no cost. The laydown is nearly full. What do you say?
+ Ask to hold it in the warehouse, and call it off floor by floor
- Yes, because material on the site is always better than on paper
- Yes, and stack it on Level 5, because that floor is empty just now
- No, because the flooring has to be ordered again in the right month
! Early material gets moved, damaged, stolen and wet, and it stands where other people have to work. It also loads a floor that may still be on shores.
? small-delay | @schedule-float | 3
A medical gas crew is two days late on Level 2, with 3 days of float. The verifier is booked for the day after the work ends, and the next free date is in five weeks. How serious is it?
+ Very, because missing that date costs weeks and not two days
- Not at all, because the float is larger than the delay is now
- Not at all, because the verifier will wait for a good customer
- Slightly, because the float shrinks from three days to one day
! Float counts days on the chain, and it knows nothing about a specialist's calendar. Find such appointments early, put them in the schedule and protect them like a pour.
? two-problems | @role-field-coordinator | 3
At 10:00 you hear three things. A pipe is dripping onto new board. The architect wants a call back. A trade asks for a drawing for next week. What is the order?
+ The pipe, then the call, then the drawing before the end of the day
- The call, then the pipe, then the drawing, because the architect ranks first
- The drawing, then the call, then the pipe, because small tasks are quick
- The call, then the drawing, then the pipe, because a drip is only a drip
! What gets worse by the minute comes first. Then the person who may hold up others, and then what has a week. A short text to the other two costs 30 seconds and calms them.
# Who does what @role-superintendent
? who-directs | @role-superintendent | 1
The architect tells a framer on site to move a wall. Who should give the framer that instruction?
+ The general contractor, once the change is confirmed in writing
- The architect, because the architect drew the wall and owns the design
- The owner, because the owner will pay for the wall in the end
- The framer's supplier, because new studs have to be ordered first
! The design team designs and answers. The general contractor directs the trades. One line of command keeps price, schedule and drawings together.
? super-or-pm | @role-project-manager | 1
Which split of duties fits a large site best?
+ The superintendent runs the field, the project manager runs the contract
- The superintendent runs the budget, the project manager runs the crews
- The superintendent runs the design, the project manager runs the safety
- The superintendent runs the owner, and the project manager runs the trades
! One of them asks "who works where tomorrow", the other "what did we promise and what does it cost". They talk every day, because each decision touches both.
? pc-work | @role-project-coordinator | 1
What is a project coordinator's most valuable result in a normal week?
+ Answers, drawings and material reach the field before they are needed
- Every email is answered within the hour, whatever it happens to be about
- The document system is tidy, and all of the files have the correct names
- The trades get a reminder each morning of everything that is still open
! RFIs, submittals and logs are tools. The result is a crew that never waits for paper. Ask the superintendent on Monday which three answers matter most this week.
? fc-work | @role-field-coordinator | 1
A field coordinator starts the day. Which task comes closest to the heart of the job?
+ Walk the next work areas and clear what would stop the crews there
- Check the monthly invoices against the approved schedule of values
- Redraw the architect's details so that the trades find them clearer
- Write the performance reviews for the forepersons of all the trades
! It is the link between drawing and floor: layout, access, inspections, lifts, handoffs. A tape, a camera, the current drawing and good shoes do most of the work.
? hse-role | @role-hse | 2
Who is responsible for the safety of a crew that is working on Level 4?
+ Its supervisor first, with everybody else on site having a share
- The safety coordinator alone, because that is what the title says
- Each worker alone, because everybody has signed the orientation
- The owner alone, because the building and the land belong to them
! Safety coordinators advise, check and teach. The person who plans and directs the work controls the hazard. If safety belongs to one person with a green hat, it belongs to nobody.
? second-tier | @trade-gc | 2
The insulator works for the mechanical contractor and not for you. The insulation is falling behind. Whom do you call?
+ The mechanical contractor, who holds the contract with the insulator
- The insulator's crew, because they know the best way to catch up again
- The insulation supplier, because the delay may come from the material
- The owner's representative, because the insulator is not one of yours
! Talk to the insulator on the floor every day, of course. But promises about people, money and dates come from the company that you have a contract with.
? layout-control | @trade-survey | 2
Two trades set their work out from different marks, and they are 15 mm apart. What prevents this?
+ One set of control lines and benchmarks that all of them must use
- A rule that the larger trade goes first and the other one follows it
- A laser of the same brand for each trade, bought in the same month
- A tolerance of 15 mm in each subcontract, so that both are correct
! The field engineer sets control on each floor and shows it to each trade. Ask "which line did you measure from?" before you ask who is wrong.
? elevator-early | @trade-elevators | 2
The elevator contractor asks for a finished, dry shaft weeks before anyone needs an elevator. Why?
+ Rails, cars and tests take long, and the inspection is needed to open
- The elevator crew wants to store its rails in a place that is locked
- The shaft is the only way for the painters to reach the upper floors
- The elevator motor has to run for a month before it can carry people
! Shaft, pit, machine room, power, fire alarm and hoist beam all have to be ready. A hospital without a licensed elevator cannot move a bed, so this often sits near the critical path.
? masonry-cold | @trade-masonry | 2
Block is going up around a stair at minus 4 degrees. What do you look for?
+ Warm, dry materials, a heated enclosure and protection overnight
- A wetter mortar, because it stays soft for longer in the cold air
- Thicker joints, because they hold the warmth inside the wall better
- Longer walls each day, because the mortar sets faster when it is cold
! Mortar needs warmth to gain strength, just like concrete. Block with ice on it will not bond. Tall fresh walls also need bracing against the wind.
? controls-late | @trade-controls | 2
Why does the controls contractor so often look like the last one to finish?
+ Its work starts for real when everyone else's equipment is running
- Its crews are small, because the wires are thin and quick to install
- Its parts are made to order after the building has been handed over
- Its work is not needed until the owner has moved into the building
! Each late pump, panel and damper squeezes the same few weeks at the end. Release systems one by one, so that checks can start on Level 1 while Level 4 is still being piped.
? scheduler-ask | @role-scheduler | 2
The scheduler asks you how long the ceiling grid on Level 1 will take. What is the most useful answer?
+ Eight days with four people, if the inspection is signed on Monday
- About a week or two, depending on how things go with the others
- Ten percent less than the last time, because the crew knows it now
- As long as it says on the baseline, because that was agreed upon
! A duration without a crew size and a condition is only a feeling. Ask the foreperson, write down the assumptions and tell the scheduler when one of them changes.
? vdc-model | @role-vdc | 2
The model is coordinated and signed. What still has to happen for it to help the field?
+ Crews need the layout points and drawings from it, and a check of the work
- Crews need a tablet each, so that they can turn the model around by hand
- The model needs brighter colours, so that the trades are easier to tell
- The model needs to be locked, so that nobody can look at it by mistake
! The best model does nothing if the hangers go where it is easy. Lay out from the model, scan or measure what was built and correct early.
`;

const ORDERED = /^([-$]?\d|Part \d|(Mon|Tues|Wednes|Thurs|Fri|Satur)day\b)/;
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((h ^ (h >>> 15)) >>> 0); };

function parse(text) {
  const out = []; let cat = '', fallback = '', q = null;
  for (const raw of text.split('\n')) {
    const line = raw.trim(); if (!line) continue;
    const mark = line.slice(0, 2), rest = line.slice(2);
    if (mark === '# ') [cat, fallback] = rest.split(' @');
    else if (mark === '? ') { const [id, ...extra] = rest.split(' | '); const topic = extra.find((x) => x[0] === '@'), level = extra.find((x) => /^\d$/.test(x)); q = { id: 'q-' + id, topic: topic ? topic.slice(1) : fallback, cat, level: Number(level || 1), q: '', options: [], answer: -1, why: '' }; out.push(q); }
    else if (mark === '+ ') { q.answer = q.options.length; q.options.push(rest); }
    else if (mark === '- ') q.options.push(rest);
    else if (mark === '! ') q.why = rest;
    else q.q = line.replaceAll(' // ', '\n');
  }
  for (const it of out) if (!it.options.every((o) => ORDERED.test(o))) { const right = it.options.splice(it.answer, 1)[0]; it.answer = hash(it.id) % (it.options.length + 1); it.options.splice(it.answer, 0, right); }
  return out;
}
// Each entry: { id, topic, cat, level, q, options[4], answer, why }
export const QUIZZES = parse(TEXT);
export const QUIZ_CATEGORIES = [...new Set(QUIZZES.map((q) => q.cat))];

export default { id: 'content-quizzes', init(sim) { const k = sim.knowledge; for (const q of QUIZZES) k.addQuiz({ ...q, topic: topicFor(k.topics, q.topic, k.aliases) }); } };
