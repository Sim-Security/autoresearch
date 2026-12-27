// The words a new coordinator hears in the first month. Plain text on purpose, so anybody can fix a line without knowing JavaScript.
//   # Group @default-topic
//   Term = other name, other name | @topic-if-different | Definition
// Topic pages are written by several people, so a term names the page it wants and TOPIC_FALLBACK says where to go if that page is missing.
const TEXT = `
# Site talk @role-field-coordinator
Mud | @trade-drywall | On a drywall crew, joint compound. On a concrete crew, concrete. Look at who is asking before you order any.
Rock = board, drywall | @trade-drywall | Gypsum board. "We are rocking the south rooms on Monday" means the board goes up on Monday, so everything inside those walls has to be inspected before then.
Tin knocker | @trade-hvac | A sheet metal worker, the trade that makes and hangs duct. The tin knockers on Level 4 need the corridor first because their duct is the biggest thing in the ceiling.
Sparky | @trade-electrical | An electrician. Friendly slang, used by everybody including electricians.
Rodbuster | @trade-rebar | A worker who places and ties reinforcing steel. Also called a rodman or a reinforcing ironworker.
Chippy | @trade-formwork | A carpenter. You will hear it more in Canada than in the United States.
Gang box = job box | A big lockable steel box for tools. It belongs to one crew, so ask before you move it, and never park one in an exit route.
Sea can = container | A steel shipping container used for storage on site. Check that the ground under it can take the load and that water does not pond around the doors.
Go-back | @process-punch-list | Work a crew has to return for after it moved on, such as one missing hanger or a box behind the wrong stud. Go-backs cost far more than doing it once, so clear them before the lift or the ceiling grid arrives.
Punch out = punch | @process-punch-list | To finish and correct every item on the deficiency list for a room, so nobody has to open it again.
Make-ready | @schedule-lookahead | Removing whatever blocks a task before its start date: material, access, drawings, inspections, the crew ahead. Most of a coordinator's week is make-ready work.
Hold the line | @process-layout | Build exactly to the marked line or elevation and do not let the work drift. In a schedule meeting it means the date does not move.
Shoot elevation = shoot grade | @process-layout | Measure a height with a laser or level from a known benchmark. "Shoot the slab at grid C4" means go and check how high it really is.
Benchmark | @trade-survey | A fixed point with a known elevation that every height on site is measured from. If two crews use different benchmarks, their ceilings will not meet.
Snap a line | @process-layout | Stretch a chalked string between two marks and flick it to leave a straight line on the floor. Walls, door openings and hanger rows all start this way.
Plumb | @process-layout | Exactly vertical. A wall that is out of plumb shows up the day the door goes in and will not stay closed.
Shim | A thin packer that fills a gap or brings something level, such as under a base plate or beside a door frame.
Laydown | @role-superintendent | The area where material is stored before it is used. Space is limited, so deliveries are booked and everything has a planned pick-up date.
Dunnage | Timber or blocking that keeps material off the ground or spreads its weight. Also the steel frame under rooftop equipment, so check which one a drawing means.
Pick | @trade-crane-rigging | One crane lift. "Four picks before coffee" means four loads need the hook.
Hook time | @trade-crane-rigging | The hours a crane is available to each trade. With one tower crane for the whole tower, hook time is booked like a meeting room, and wind can cancel all of it.
Fly | @trade-crane-rigging | To lift something by crane. "Fly the tables up to Level 6" means move the formwork tables with the crane.
Tie-in | @process-shutdown | Connecting new work to something that is already live, such as new pipe to the existing hospital main. It normally needs a shutdown request, a permit and a plan for going back.
Rough-in | @process-mep-coordination | The pipe, duct, conduit and boxes that go in before walls and ceilings close. Rough-in on Level 4 has to be tested and inspected before anyone covers it.
Trim-out = second fix, finishing stage | @trade-electrical | The last visit by a trade, when the visible parts go on: plates, light fixtures, taps, grilles and sprinkler covers.
Stub-up | @trade-plumbing | A pipe or conduit that sticks up through the slab, waiting for a wall or fixture. Check it against the wall layout before the pour, because a stub-up in the middle of a doorway has to be cut out.
Daylight | To expose a buried utility by careful digging, usually with a vacuum truck. A drain that "runs to daylight" ends in open air on a slope.
Locates | @safety-excavation | Marks on the ground that show where buried utilities run, requested before any digging. They expire and they are not exact, so expose the line by hand or vacuum before a machine gets close.
Stick-built | Assembled piece by piece on site instead of arriving as a finished module. Slower on site, easier to adjust.
Prefab = prefabrication | @process-prefabrication | Work built in a shop and brought in as one piece, such as a corridor rack with duct, pipe and tray already on it. It saves site hours but locks the design early.
Spool | @trade-pipefitting | A section of pipe with its fittings already joined in the shop. A spool made from an unsigned model is a very expensive piece of scrap.
Come-along | @trade-crane-rigging | A small hand-cranked cable or chain puller used to nudge heavy things into place. It is not made to hang a load over people.
Chain fall | @trade-crane-rigging | A hand-operated chain hoist. The point it hangs from needs approval, because a duct hanger or a sprinkler pipe is not a lifting point.
Bust | @doc-drawings | A mistake in the dimensions on a drawing, where the parts do not add up to the total. When you find one, ask, do not pick the number you like.
Field fit = fit in field | Cut or adjusted on site to suit what is really there. Leave a bit of extra length on one end and measure before you cut.
Trade stacking | @schedule-logic | Too many crews in one area at the same time. Everybody gets slower, and the risk of someone getting hurt goes up.
Walk the job | @role-superintendent | To go and look with your own eyes. A schedule update, a pay claim and a punch list are all better after a walk.
Huddle | @role-superintendent | A short standing meeting at the start of the shift: who is where, what changed, what could hurt somebody today.
Burn | @cost-forecast | To use up hours or money. "We burned 400 hours on that riser" says nothing about how much of the riser is finished, so ask that next.
Hot | Two meanings, and both matter. A hot item is urgent. A hot wire or pipe is live, so nobody touches it until it is locked out and tested.
Kicker | A diagonal brace that stops something from moving sideways, such as a stud wall that ends above the ceiling.
Buggy = power buggy | @trade-concrete | A small motorised cart that moves concrete across a slab. Check the load on the formwork or the young slab before one drives on it.
Housekeeping | @role-hse | Keeping the work area clean: cords up, scrap in the bin, exits clear. Slips and trips start here, and so does the owner's opinion of the job.
Lunch and learn | A short talk by a supplier over lunch. Useful, but a sales talk is not an approved submittal.

# Documents @role-project-coordinator
RFI = request for information | @process-rfi | A written question to the designers about something missing, unclear or in conflict. A good one covers one issue, shows the location, proposes an answer and says when the answer is needed.
ASI = architect's supplemental instructions | @process-change-order | A written instruction from the architect that clarifies or slightly changes the work with no change in price or time. If you think it does cost something, say so in writing before you build it.
SI = supplemental instruction, site instruction | @process-change-order | The Canadian cousin of the ASI: an instruction from the consultant that does not change price or time. Some firms also call their own written orders to trades site instructions, so check who signed it.
CCD = construction change directive | @process-change-order | An order signed by the owner to do changed work now and settle the price later. Track the labour and material every day, because those records become the price.
CCN = contemplated change notice, proposal request | @process-change-order | The consultant asks what a possible change would cost. It is a request for a price, not permission to do the work.
PCO = potential change order | @process-change-order | An entry in the contractor's log for something that may become a change. Log it the day you hear about it, even without a price.
COR = change order request | @process-change-order | The priced package the contractor sends to the owner: scope, quotes, markup, days and backup. When it is signed it becomes a change order.
Change order = CO | @process-change-order | The signed document that changes the contract scope, price or time. Until it is signed, the money in it is a hope.
Bulletin | @process-document-control | A package of revised drawings or specs issued after the contract is signed. Compare it with the current set, find what moved, then tell every trade it touches.
Addendum | @process-document-control | A change to the tender documents issued before bids close. It becomes part of the contract, so keep it with the set.
Submittal | @process-submittals | Information a trade sends for review before buying or building: shop drawings, product data, samples. The review checks it against the design. It does not take the responsibility away from the trade.
Shop drawing | @process-submittals | A detailed drawing by the fabricator or trade that shows exactly how a piece will be made and installed. Check it against field dimensions before it goes to the shop.
Product data = cut sheet, data sheet | @process-submittals | The manufacturer's page for a product. Mark the exact model and options, because an unmarked cut sheet with twelve models on it tells the reviewer nothing.
Submittal register = submittal log | @process-submittals | The list of every submittal with its spec section, planned date, reviewer and status. Build it by working backwards from the date the material is needed on site.
Reviewed as noted = approved as noted, make corrections noted | @process-submittals | A stamp that lets the work go ahead if every note is followed. The notes only work if somebody carries them to the factory.
Revise and resubmit | @process-submittals | A stamp that stops fabrication until a corrected submittal is reviewed. It costs a whole review cycle, so check the first version properly.
Transmittal | @process-document-control | A cover sheet that records what was sent, to whom, when and why. It proves that a trade had the new drawing.
IFC = issued for construction | @process-document-control | The drawing set you build from. In a BIM meeting IFC can also mean Industry Foundation Classes, an open file format for models.
IFT = issued for tender, issued for bid | @process-document-control | A drawing set for pricing. Do not build from it, because changes between tender and construction are common.
IFP = issued for permit | @process-document-control | A drawing set sent to the building department. Useful for reading the code approach, not for layout.
Revision cloud | @doc-drawings | The bubbly line around whatever changed in the latest issue. Look outside the cloud as well, because some changes are missed.
Delta | @doc-drawings | The small numbered triangle beside a revision cloud. The number matches the revision list in the title block.
Title block | @doc-drawings | The strip on a drawing with the project, sheet number, title, scale, revision and date. Read it first, every time, to be sure you hold the current sheet.
General notes | @doc-drawings | Rules that apply to the whole set, usually on the first sheets of each discipline. A lot of RFIs ask for something that is already written there.
Detail callout | @doc-drawings | A bubble that sends you to a larger drawing. In the usual form the top number is the detail and the bottom one is the sheet.
Section | @doc-drawings | A view as if the building were sliced open. It is the best place to see whether a duct, a beam and a ceiling can really share the same height.
Elevation | @doc-drawings | A flat view of a wall or facade. The same word also means a height, as in "top of slab elevation 13.500", so listen to the context.
Match line | @doc-drawings | The line where a plan is cut and continues on another sheet. Work at a match line gets missed because each reader thinks it is on the other page.
Grid line | @doc-drawings | A lettered or numbered reference line through the columns. "C4" tells everyone on this tower the same spot, so use it in every RFI, photo and deficiency.
Keynote | @doc-drawings | A numbered tag on a drawing that is explained in a list at the side of the sheet.
Door schedule | @trade-doors | A table with one row per door: size, type, frame, fire rating and hardware set. A schedule on a drawing is a table, not a timeline.
Specifications = specs, project manual | @doc-specifications | The written part of the contract documents: quality, products, testing and workmanship. Drawings show how much and where. Specs say how good.
Spec section | @doc-specifications | One chapter of the specs, normally in three parts: general, products and execution. Submittals are listed in part 1 and field testing usually sits in part 3.
MasterFormat | @doc-specifications | The North American numbering system for spec sections. Division 03 is concrete, 09 is finishes, 23 is HVAC, 26 is electrical.
Division 01 | @doc-specifications | The general requirements at the front of the specs: meetings, submittals, temporary facilities, closeout. New coordinators skip it, and it is the part that describes their own job.
Redlines | @process-closeout | Hand corrections on a drawing in red that show what was really built. Collect them every week, because nobody remembers a buried pipe a year later.
As-builts | @process-closeout | Drawings marked by the contractor to show what was built and where. The hospital will use them to find a valve at three in the morning.
Record drawings | @process-closeout | A clean final set made from the as-built markups, handed over at the end of the job. The contract says who has to draw it.
O&M manual = operation and maintenance manual | @process-closeout | The binder or file with instructions, parts lists and warranties for each system. Ask for it with the equipment submittal, not in the last month.
Daily report = daily log | @role-superintendent | The record of weather, crews, work done, deliveries, visitors, delays and incidents for one day. Write it the same day, in facts. It may be read in a claim three years later.
Meeting minutes | @doc-meeting-minutes | The record of decisions and actions from a meeting. Each action needs one name and one date.
LOI = letter of intent | @process-procurement | A short letter that lets a trade start limited work before the subcontract is signed. It should cap the money and list the exact scope.
Scope of work | @cost-bid-levelling | The part of a subcontract that says what a trade has to do. The best ones also say who does the small things in between, such as patching and final connections.
RCP | @doc-drawings | Short for reflected ceiling plan. When a room gets crowded overhead, ask for the latest RCP and check that lights, grilles, sprinklers and booms still fit the grid.
Reflected ceiling plan | @doc-drawings | A plan of the ceiling drawn as if the floor were a mirror, so left and right match the floor plan. It shows grid, lights, diffusers, sprinkler heads and access panels.
NIC = not in contract | @doc-drawings | Marks something that is shown but is not part of the contractor's work. Ask who does have it and what they need from you.
OFCI = owner furnished contractor installed | @process-procurement | The owner buys it and the contractor installs it. Someone still has to receive it, store it, check it and know its power and water needs.
CFCI = contractor furnished contractor installed | @process-procurement | The contractor buys it and installs it. This is the normal case, and drawings only spell it out where equipment lists mix several owners.
OFOI = owner furnished owner installed | @process-procurement | The owner buys it and puts it in. The contractor still provides the space, the backing and the services it plugs into.
TYP = typical | @doc-drawings | One detail applies everywhere the same condition occurs. If a spot looks different, do not assume that it is typical.
UNO = unless noted otherwise | @doc-drawings | The general rule applies until a note on that sheet says something else.
NTS = not to scale | @doc-drawings | Do not measure from this drawing. In practice, never scale any drawing: use the written dimensions or ask.
VIF = verify in field | @doc-drawings | Measure the real thing before you order or cut. It hands the risk of a wrong dimension to whoever skips the measurement.
AFF = above finished floor | @doc-drawings | The height above the finished floor surface, not above the bare slab. On floors with thick tile or a topping the difference is enough to spoil a row of outlets.
TOS = top of steel, top of slab | @doc-drawings | The elevation of the upper surface of a beam or slab. The abbreviation has two meanings, so check the legend on that sheet.
CL = centreline | @doc-drawings | A dimension to the middle of a thing, such as a column or a pipe. Half of the mistakes with it come from measuring to the face.
SIM = similar | @doc-drawings | The detail is nearly right for this place, with a difference that you have to find. Ask if the difference is not obvious.
Clear opening | @doc-drawings | The free width or height you can really pass through, with frame and hardware taken off. Beds, magnets and lifts care about this number and not about the door size.
Quantity takeoff = takeoff | @cost-forecast | Measuring amounts from the drawings: square metres of board, metres of pipe, tonnes of rebar. Do a rough one yourself before you trust any delivery count.
Turnover package | @process-closeout | The folder for one system or area at handover: tests, as-builts, manuals, warranties, keys. Build it as the work gets done, floor by floor.
Closeout | @process-closeout | Everything between the last big trade and the last payment: deficiencies, documents, training, permits, keys. It starts at the first submittal, whatever people say.

# Contracts and money @role-project-manager
GMP = guaranteed maximum price | @contract-types | A ceiling on what the owner pays unless the scope changes. Costs above it belong to the contractor. This tower has a GMP of $186.0M.
CM at risk = CMAR | @contract-types | A construction manager who joins during design and then takes on a price and the subcontracts. That is how Kestrel Vale is hired on this job.
Design-bid-build | @contract-types | The design is finished, contractors bid on it and one builds it. Simple to compare, but the builder has no say while the design is still cheap to change.
Design-build | @contract-types | One company or team holds one contract for both design and construction.
IPD = integrated project delivery | @contract-types | Owner, designer and builder sign one agreement and share gains and losses. It rewards solving the problem over winning the argument.
Lump sum = stipulated price | @contract-types | One fixed price for a defined scope. The contractor keeps the savings and carries the overruns.
Unit price | @contract-types | Payment per measured unit, such as per cubic metre of rock removed. Good when the kind of work is known and the quantity is not.
T&M = time and material | @cost-change-pricing | Payment for the hours and material used, plus markup. Sign the daily sheets the same day, because nobody can check the hours a month later.
Not to exceed = NTE | @cost-change-pricing | A limit on time and material work. The trade has to stop and ask before it goes past the number.
NTP = notice to proceed | @contract-types | The owner's written go-ahead that starts the contract clock. Work done before it is usually at your own risk.
Prime contract | @contract-types | The agreement between the owner and the general contractor. Its rules usually flow down into every subcontract.
General conditions | @cost-forecast | Two meanings. In a contract, the standard rules between the parties. In an estimate, the contractor's cost of running the site: staff, trailers, hoist, clean-up.
Supplementary conditions | @contract-types | Edits to the standard contract form for this job. Notice periods and payment rules often change here, so read them before you rely on the standard text.
Change directive | @process-change-order | The Canadian name for an owner's order to do changed work before the price is agreed. See CCD.
LD | @contract-delay-notice | Short for liquidated damages. On this job the LDs are $25,000 per calendar day.
Liquidated damages | @contract-delay-notice | A fixed amount per day, agreed in the contract, that the contractor owes for finishing late. It counts calendar days on most jobs, weekends included.
SOV | @cost-progress-claim | Short for schedule of values. If a trade sends a five-line SOV for a five million dollar contract, send it back, because nobody can check progress against it.
Schedule of values | @cost-progress-claim | The contract price split into lines so that progress can be measured and paid. The lines should follow the way the work is really built, by floor and system.
Pay application = progress claim, progress draw | @cost-progress-claim | The monthly bill for work in place and stored material. Walk the floors before you agree to the percentages.
G702 and G703 | @cost-progress-claim | Common AIA forms for a pay application in the United States. G702 is the one-page summary and certificate. G703 is the line-by-line sheet behind it.
Holdback | @cost-progress-claim | Money the owner keeps from each payment under Canadian lien law until the lien period has passed. In most provinces it is 10%.
Retainage = retention | @cost-progress-claim | The United States word for money kept back from each payment until the work is complete. The percentage is set by the contract and, for some work, limited by law.
Stored material | @cost-progress-claim | Material that is bought but not installed yet. Before paying for it, see it, count it and get proof of purchase, storage and insurance.
Front-loading | @cost-progress-claim | Putting too much value on the first lines of a billing breakdown to get cash early. If the trade fails halfway, there is not enough left to finish.
Lien | @cost-progress-claim | A legal claim on the property by somebody who worked on it and was not paid. An owner who sees one stops paying until it is gone.
Lien waiver = lien release | @cost-progress-claim | A signed paper that gives up lien rights for a payment. Conditional means it counts only once the money arrives. Unconditional counts right away.
Statutory declaration = stat dec | @cost-progress-claim | A sworn statement, common in Canada, that the company has paid its own subs and suppliers out of the last payment.
COI = certificate of insurance | @process-procurement | Proof that a company has the insurance the subcontract asks for. No current certificate, no work on site.
Performance bond | @process-procurement | A guarantee from a surety that the work will be finished if the contractor defaults. It is not insurance for the contractor, because the surety will want its money back.
Payment bond = labour and material bond | @process-procurement | A guarantee that workers, subs and suppliers get paid if the bonded company does not pay them.
Allowance | @cost-forecast | A placeholder amount in the price for something not fully designed, such as signage. When the real cost is known, the difference becomes a change.
Contingency | @cost-forecast | Money set aside for unknowns. Construction contingency belongs to running the job, owner contingency belongs to the owner. This job has $2.9M left of its $5.2M construction contingency.
Buyout | @cost-bid-levelling | Turning the estimate into signed subcontracts and purchase orders. Savings and scope gaps both show up here.
Bid levelling | @cost-bid-levelling | Adjusting bids so that they cover the same scope before you compare prices. The lowest number often left something out.
Scope gap | @cost-bid-levelling | Work that is on the drawings and in nobody's contract. Backing in walls and final equipment connections are classics.
Exclusion | @cost-bid-levelling | A line in a bid that says what is not included. Read each one aloud and ask who does have it.
Backcharge | @cost-backcharge | A deduction from a subcontractor for a cost it caused. It needs notice, proof and a fair chance to fix the problem first.
Betterment | @cost-backcharge | Charging someone for something better than what they damaged. You can claim the repair, not the upgrade.
Purchase order = PO | @process-procurement | An order for material or equipment with price, delivery date and terms. PO-0117 is the switchgear, with a 52-week lead time.
Cost code | @cost-forecast | The number that sorts every hour and invoice into the right part of the budget. A wrong code hides a loss in one place and invents one somewhere else.
Committed cost | @cost-forecast | The total of signed subcontracts, purchase orders and staff plans. It is what you have promised to spend, not what you have spent.
Cost to complete = forecast to complete | @cost-forecast | What it will take from today to the end. Work it out from what is left to do, not from what is left in the budget.
Earned value | @cost-earned-value | The budget of the work that is really in place. Comparing it with the plan and with the actual cost shows if you are late, over budget or both.
CPI = cost performance index | @cost-earned-value | Earned value divided by actual cost. Below 1.00, each dollar spent bought less than a dollar of planned work.
SPI = schedule performance index | @cost-earned-value | Earned value divided by planned value. Below 1.00, less work is in place than planned. It does not know which work is critical, so read it next to the float.
Markup | @cost-change-pricing | The percentage added for overhead and profit. The contract usually limits it on changes.
Burdened rate | @cost-change-pricing | The hourly wage plus everything the employer pays on top: benefits, insurance, taxes, vacation. It is the number to use in a change price.
Value engineering = VE | @process-value-engineering | Finding a cheaper or faster way to get the same function. Cutting the function is just cutting scope.
Notice | @contract-delay-notice | A formal letter that an event may cost time or money. Contracts set a short deadline, and a good claim with late notice can be lost.
Excusable delay | @contract-delay-notice | A delay that gives the contractor more time, such as very unusual weather. More time does not always mean more money.
Concurrent delay | @contract-delay-notice | Two delays to the same work at the same time, with a different party behind each. The usual result is more time and no money.
Force majeure | @contract-delay-notice | An event outside everybody's control, such as a flood or a region-wide strike. The contract lists what counts.
Substantial completion = substantial performance | @process-closeout | The point where the building can be used for its purpose, with small items left. It starts important clocks. In Canada, lien law sets the test for substantial performance.
Ready-for-takeover | @process-closeout | A milestone in the Canadian CCDC 2 (2020) contract that comes after substantial performance and needs things like occupancy, manuals and training. The one-year warranty starts there.
Final completion | @process-closeout | Every deficiency closed and every document handed over, so the last money can be released.
Warranty period | @process-closeout | The time, often one year, when the contractor must fix defects at no cost. The contract says what day it starts, so write that date on the handover papers.
Builder's risk = course of construction insurance | @contract-types | Insurance for the building itself while it is under construction, such as after a fire or a flood. Report damage right away, because late reports are a reason to refuse a claim.
Joint check | @cost-progress-claim | A payment made out to a subcontractor and its supplier together, so that the supplier surely gets paid.
Unit rate | @cost-change-pricing | A price for one unit of work, such as one metre of pipe in place. Agree on rates for likely extras before you need them.
Flow-down | @contract-types | A subcontract clause that binds the trade to the same rules as the main contract, such as notice periods and safety duties.
Entitlement | @contract-delay-notice | Whether you have a right to more time or money at all. Settle that before you argue about how much.

# Schedule @role-scheduler
Critical path | @schedule-critical-path | The longest chain of linked activities from now to the finish. If any one of them slips a day, the end date slips a day.
CPM = critical path method | @schedule-critical-path | The way of scheduling that links activities by logic and calculates the longest path. The dates come out of the logic. You do not type them in.
Activity | @schedule-logic | One piece of work on the schedule with a duration, a crew and logic ties. "Install duct" is too vague. "Install duct mains, Level 4 east" can be checked.
Duration | @schedule-logic | How long an activity takes in working days. Ask the foreperson who will do the work, and ask what crew size the number is based on.
Total float | @schedule-float | How many days an activity can slip before the project finish slips. It is shared by the whole chain, so the first trade to use it takes it from the others.
Free float | @schedule-float | How many days an activity can slip before the very next activity is affected.
Negative float | @schedule-float | The schedule is already later than a required date. This job shows minus 11 working days, so 11 days have to be won back or explained.
Near-critical | @schedule-float | A path with only a few days of float. Watch it, because one bad week can make it the critical path.
Data date | @schedule-critical-path | The day the update describes. Everything before it is history and everything after it is forecast. Actual dates later than the data date are a mistake.
Baseline | @schedule-critical-path | The approved schedule that progress is measured against. Do not swap it to hide a delay.
Milestone | @schedule-critical-path | An event with no duration, such as power on or building enclosed. Either it happened or it did not.
Predecessor | @schedule-logic | The activity that has to happen first. Inspection of the wall is a predecessor of closing it with board.
Successor | @schedule-logic | The activity that depends on this one. An activity with no successor can slip forever without anyone noticing.
Finish-to-start = FS | @schedule-logic | The normal tie: the second activity starts after the first one finishes. The slab is poured, then it is finished and cured, then layout begins.
Start-to-start = SS | @schedule-logic | The second activity can start once the first has started, usually with a lag. Taping can start three days after board hanging starts.
Finish-to-finish = FF | @schedule-logic | The second activity cannot finish until the first has finished. Balancing reports cannot be done before the last air outlet is installed.
Lag | @schedule-logic | A waiting time built into a tie, such as seven days for a slab to cure. Name the reason, because an unexplained lag hides float.
Constraint | @schedule-lookahead | Two meanings. In software, a date that overrides the logic. In lean planning, anything that stops a task from starting, such as a missing answer.
Open end = dangling activity | @schedule-logic | An activity with no predecessor or no successor. It breaks the calculation, so the float it shows means nothing.
Look-ahead | @schedule-lookahead | A plan for the next three to six weeks with the constraints for each task. It is where a coordinator prevents delays instead of reporting them.
Pull planning | @process-pull-planning | The trades plan backwards together from a milestone, each one saying what it needs from the one before. The sticky notes matter less than the promises.
Last Planner System | @process-pull-planning | A lean way to plan where the people who run the crews make the weekly promises. The last planner is usually the foreperson.
Weekly work plan | @schedule-lookahead | The tasks each foreperson commits to finishing this week. Only tasks with no open constraints belong on it.
PPC = percent plan complete | @schedule-lookahead | Tasks finished as promised divided by tasks promised for the week. The number matters less than the reasons for the misses.
Takt | @process-takt | A steady beat. Each trade gets the same number of days in each zone and all of them move on together, like carriages on a train.
CPLI = critical path length index | @schedule-critical-path | Remaining critical path length plus total float, divided by remaining critical path length. Below 1.00 the plan has to go faster than it says. Below 0.95 is usually treated as a warning.
Crashing | @schedule-critical-path | Adding people, shifts or machines to shorten an activity. Only critical activities are worth it, and it always costs more.
Fast-tracking | @schedule-critical-path | Overlapping work that was planned in a row. It buys time and adds risk of rework.
Recovery schedule | @schedule-critical-path | A plan that shows how lost days will be won back. It needs names, crews and overtime behind it. Shorter bars alone are a wish.
Acceleration | @contract-delay-notice | Speeding up to finish earlier than the current forecast. If the owner orders it, get the cost agreed in writing first.
Fragnet | @contract-delay-notice | A small piece of schedule that shows one change or delay and how it ties into the rest. It is how you prove a delay in numbers.
TIA = time impact analysis | @contract-delay-notice | Inserting a fragnet into the current schedule and comparing the finish date before and after.
Out of sequence | @schedule-logic | Work that started before its predecessor was done. Sometimes it is smart, often it means go-backs, and the logic has to be corrected either way.
WBS = work breakdown structure | @schedule-logic | The tree that sorts activities by area, phase and trade so a person can find them.
S-curve | @cost-forecast | A graph of cumulative cost or progress. Slow at the start, steep in the middle, flat at the end. Compare the planned curve with the actual one.
Weather day | @contract-delay-notice | A day lost to weather. The schedule should already include the normal number for the season, so only days beyond that can support a claim.
Long-lead item | @process-procurement | Anything that takes months to arrive: switchgear, elevators, air handlers, curtain wall. It often controls the schedule before a single worker is on site.
Lead time | @process-procurement | The time from order to delivery. Add the submittal review before it and the shipping and checking after it.
Float | @schedule-float | Spare time before an activity delays something else. People usually mean total float. Zero means critical.
Handoff | @schedule-lookahead | One crew passing an area to the next, clean, complete and checked. Most lost hours on a floor are lost between two trades, not inside one.
Phasing | @schedule-logic | Splitting the job into parts that are built and opened in a set order, so that the hospital can keep working next door.
Just-in-time delivery = JIT | @role-superintendent | Material that arrives when the crew needs it and goes straight to its place. It saves space and punishes bad planning.
Swing space | @role-superintendent | A temporary place to move people or a department while their own area is under construction.

# Safety @role-hse
JHA = job hazard analysis, JSA | @safety-flha | A step-by-step list of a task, what could hurt somebody at each step and how that is controlled. It is written before the task starts.
FLHA = field level hazard assessment | @safety-flha | A short hazard check the crew fills in at the workface before starting. Do it again when the weather, the crew or the task changes.
Toolbox talk | @safety-flha | A short safety talk about today's work. Five minutes on the real crane lift beats twenty on a general topic.
PPE = personal protective equipment | @safety-flha | Hard hat, glasses, vest, boots, gloves and anything extra for the task. It is the last line of defence, after removing or guarding the hazard.
Hierarchy of controls | @safety-flha | The order to deal with a hazard: remove it, swap it, guard it, set rules, then use PPE. Start at the top.
Near miss = close call | @safety-incident | Something that could have hurt somebody and did not. Report it, because it shows you the accident before it happens.
Recordable | @safety-incident | An injury or illness serious enough to go in the official record, in general one that needs more than first aid. This site has gone 87 days without one.
TRIR = total recordable incident rate | @safety-incident | Recordable cases multiplied by 200,000 and divided by hours worked. The 200,000 stands for 100 people working for a year.
Stop-work authority | @safety-incident | The right and duty of everyone on site to stop unsafe work. Use it calmly, then get the supervisor.
Competent person | @safety-excavation | Someone who can spot the hazards of a job and has the authority to fix them right away. A trench, a scaffold and a fall protection plan each need one.
Orientation = site induction | @role-hse | The introduction every new worker gets before entering the site: hazards, rules, exits, first aid and who to call. No orientation, no access.
Muster point | @safety-emergency | The place where everybody gathers after an alarm so that they can be counted. Know yours before you need it.
SDS = safety data sheet | @role-hse | The sheet that lists the hazards, first aid and storage rules for a chemical product. The site must have one for each product in use.
LOTO = lockout/tagout | @safety-lockout | Shutting off energy, locking it with a personal lock and proving that it is off before work starts. Only the person who put the lock on takes it off.
Hot work | @safety-hot-work | Welding, cutting, grinding, brazing or anything else that makes sparks or flame. It needs a permit, a clear area, an extinguisher and a fire watch.
Fire watch | @safety-hot-work | A person with an extinguisher who does nothing except look for fire during hot work and after it stops. Many permits ask for 60 minutes afterwards. Check yours.
Permit to work | @role-hse | Written permission for a risky task at a set place and time, such as hot work, digging or entering a confined space. It ends when the shift or the conditions change.
Confined space | @safety-confined-space | A space that is big enough to get into, hard to get out of and not meant for people to stay in, such as a tank or a manhole. The air can kill within minutes, so entry needs testing, a permit and a rescue plan.
Tie off | @safety-fall-protection | To connect your harness to an approved anchor. Guardrails are better, because they work even when somebody forgets.
SRL = self-retracting lifeline | @safety-fall-protection | A line that reels out and locks when a person falls, like a car seat belt. Check that the model is made for the way it is used, above head height or at foot level.
Lanyard | @safety-fall-protection | The strap between a harness and an anchor. A shock-absorbing one needs a lot of clear height below, so do the sum before you use it near a floor.
Anchor point | @safety-fall-protection | The spot a fall arrest system hooks to. It has to be strong enough and approved. Conduit, ductwork and guardrails are not anchors.
Swing fall | @safety-fall-protection | Falling like a pendulum because the anchor is off to one side. You hit the wall instead of the floor.
Guardrail | @safety-fall-protection | A top rail, a mid rail and a toe board along an edge. If a crew takes one down for a delivery, somebody has to stay there until it is back.
Toe board | @safety-fall-protection | The low board at the bottom of a guardrail that stops tools and debris from going over the edge onto somebody below.
Leading edge | @safety-fall-protection | The unprotected edge of a floor or deck that moves as new sections go in. It needs its own fall protection plan.
Floor cover = hole cover | @safety-fall-protection | A cover over an opening in the floor. It must carry the load, be fixed so it cannot slide and be marked so that nobody lifts it for scrap plywood.
GFCI = ground fault circuit interrupter | @trade-electrical | A device that cuts the power when it senses current leaking to ground, fast enough to save a life. Use one on every temporary circuit for hand tools.
Spotter | @safety-traffic | A person who guides a machine or truck and keeps people clear. The driver stops if the spotter is out of sight.
Exclusion zone | @safety-lifting | An area where nobody may enter while a hazard is there, such as below a crane pick or behind an excavator.
Swing radius | @safety-traffic | The circle the back of an excavator or crane sweeps when it turns. Fence it off, because the operator cannot see you there.
Struck-by | @safety-incident | An injury from a moving or falling object. One of the four big killers in construction, with falls, caught-between and electrocution.
Trench box | @safety-excavation | A steel or aluminium frame that protects people working in a trench. Workers stay inside it and it has to be tall enough for the depth.
Spoil pile | @safety-excavation | The soil dug out of an excavation. Keep it back from the edge, because its weight pushes the wall in.
Silica dust | @role-hse | Very fine dust from cutting or grinding concrete, brick and stone. It scars the lungs for good. Cut wet or with a vacuum shroud, and wear the right respirator.
Arc flash | @safety-lockout | An explosion of heat and light from an electrical fault. The safest way to work on a panel is with the power off and locked.
Critical lift | @safety-lifting | A crane lift with extra risk: close to capacity, two cranes, over people or an active building, or a very costly load. It needs a written plan and sign-off.
Lift plan | @safety-lifting | The page that shows load weight, radius, rigging, crane position, ground and exclusion zone for a pick. Get the weight from a drawing or a scale. A guess does not count.
Working load limit = WLL | @safety-lifting | The heaviest load a sling, shackle or hook may carry. The sling angle changes it, so the number on the tag is only the start.
Tag line | @safety-lifting | A rope on a crane load that lets a person on the ground keep it from spinning. Never wrap it around your hand.
Scaffold tag | @trade-scaffold | A tag at the access point that says whether a scaffold is safe to use, limited or closed. No green tag, no climbing.
WHMIS | @role-hse | The Canadian system for hazardous products at work: labels, safety data sheets and training. The United States has the Hazard Communication Standard for the same purpose.
EMR = experience modification rate | @safety-incident | A number that insurers in the United States use to compare a company's injury costs with its peers. Below 1.0 is better than average.
Respirator fit test | @role-hse | A test that shows if a tight mask really seals on this person's face. A beard breaks the seal, whatever the mask costs.
Benching and sloping | @safety-excavation | Cutting the sides of an excavation back in steps or at an angle so that they cannot fall in. How steep depends on the soil, and water makes it worse.
Limits of approach | @role-hse | The closest that a person, boom or load may come to a live power line. The distance grows with the voltage, so ask the utility for the number.
Clearance height | @safety-fall-protection | The free space that a falling worker needs below the anchor before the lanyard has stopped the fall. Add up the parts before you choose the gear.

# Hospital and infection control @process-icra
ICRA = infection control risk assessment | @process-icra | A form that compares the type of work with the patients nearby and sets the precautions: barriers, negative air, cleaning. Infection prevention signs it before work starts.
PCRA = pre-construction risk assessment | @process-icra | A wider version of the ICRA that also looks at noise, vibration, utilities, air and emergency routes.
ILSM = interim life safety measures | @safety-emergency | Extra steps to keep a hospital safe while a fire alarm, sprinkler, exit or smoke barrier is out of service, such as a fire watch or temporary exit signs.
Infection prevention and control = IPC, IPAC | @process-icra | The hospital team that decides how close construction may come to patients and how clean it has to be. On this job that is Helen Marsh.
Negative air machine | @process-icra | A fan with a HEPA filter that pulls air out of the work area so dust moves in, not out. If it stops, dusty work stops.
Negative pressure | @process-icra | The room holds slightly lower pressure than its neighbours, so air leaks in. It is used for dusty work areas and for patients with airborne infections.
Positive pressure | @process-icra | The room pushes air out, so dirty air cannot drift in. Operating rooms work this way.
HEPA filter | @process-icra | A filter that traps at least 99.97% of particles 0.3 microns in size. It has to be sealed in its frame, or the dust just goes around it.
Anteroom | @process-icra | A small room between the work area and the hospital where people clean up, change covers and wipe carts. Only one door is open at a time.
Sticky mat = tack mat | @process-icra | A mat with sticky sheets that pulls dust off boots and wheels. Peel it when it looks grey. A mat that has lost its grip is only a doormat.
Zip wall | @process-icra | A temporary plastic wall on spring poles with a zipper door. Fine for short, light work. Longer or dustier work near patients needs a sealed hard barrier.
Pressure monitor = manometer | @process-icra | The gauge that shows the pressure difference between two rooms. Write down the reading every shift. A gap in the log looks the same as a failure.
Shutdown request | @process-shutdown | The form that asks the hospital for permission to turn off a service. It names the time, the length, the areas affected and how to get back if something goes wrong. Hospitals often want two weeks or more.
Isolation room = AIIR, airborne infection isolation room | @process-icra | A patient room with negative pressure and direct exhaust, for airborne diseases. Its pressure is tested before handover and monitored afterwards.
Sterile core | @trade-commissioning | The clean supply area shared by a group of operating rooms. Air, finishes and traffic are controlled as strictly as in the rooms.
Headwall | @trade-medical-gas | The panel behind a hospital bed with gas outlets, power, data and nurse call. Several trades meet inside it, so the first one gets built as a mock-up.
Medical boom | @trade-medical-equipment | A ceiling-mounted arm in an operating room that carries gas, power and equipment. It hangs from structural steel above the ceiling, and that steel has to be in before the duct.
Medical gas = medgas | @trade-medical-gas | Piped oxygen, medical air, vacuum and other gases. Only specially certified installers may braze it, and an independent verifier must test it.
Zone valve | @trade-medical-gas | The shut-off valves for the medical gas of one area, in a labelled wall box that staff can see and reach in an emergency. A door that swings open over the box hides it.
WAGD = waste anaesthetic gas disposal, AGSS | @trade-medical-gas | The piped system that takes used anaesthetic gas away from the operating room so that staff do not breathe it.
Nurse call | @trade-low-voltage | The system that lets a patient call for help: bed button, bathroom pull cord, corridor light, desk station. It is tested point by point with the people who will use it.
Essential electrical system | @trade-electrical | The part of the hospital power that comes back from generators within seconds. In the United States it has life safety, critical and equipment branches. In Canada they are called vital, delayed vital and conditional.
Red receptacle | @trade-electrical | An outlet on emergency power. Red is the usual hospital colour, so staff know where to plug in a ventilator.
Isolated power | @trade-electrical | A system for some operating rooms where a first ground fault raises an alarm and does not cut the power.
RF shield | @trade-medical-equipment | A continuous metal box around the MRI room that keeps radio signals out of the images. Every pipe, wire and screw through it needs approval from the shield supplier.
Quench pipe | @trade-medical-equipment | A large vent that carries helium gas outside if the MRI magnet loses its cold. It must never be blocked, and people must be kept away from where it ends.
Five-gauss line | @trade-medical-equipment | The boundary around an MRI where the magnetic field falls to 5 gauss, long used as the limit for the general public. The supplier's site drawing shows it. Loose steel becomes a missile well inside it.
Pneumatic tube | @trade-low-voltage | A network of tubes that shoots samples and medicine around the hospital. The bends are wide, so its route needs space early.
Ligature-resistant | @trade-doors | Hardware and fittings made so that nothing can be tied to them, used in mental health rooms. An ordinary screw or handle in one of these rooms is a serious deficiency.
Terminal clean | @process-icra | The full cleaning of a room before patients use it. After it, nobody opens a ceiling tile without permission.
Air scrubber | @process-icra | A portable HEPA fan that cleans the air inside a room and blows it back in. A negative air machine sends it outside the work area instead.
Hard barrier | @process-icra | A sealed temporary wall of studs and board between construction and patients. It often needs a fire rating, so check before you build it from plywood.
Compartment | @safety-emergency | A part of a hospital floor behind smoke or fire barriers where patients can be moved to safety without leaving the floor.

# Earth and foundations @trade-earthworks
Geotechnical report = soils report | A study of the ground: soil layers, water level, bearing capacity. It tells you what to expect. When the digging shows something else, give notice.
Subgrade | The soil surface that carries a slab, footing or road. If it gets soaked or frozen, it has to be fixed before anyone builds on it.
Compaction | Pressing soil into a dense layer with a roller or plate. It works in thin lifts, and each lift is tested before the next one goes on.
Proctor | A lab test that finds the densest a soil can get and at what moisture. Field results are given as a percentage of it, such as 98%.
Proof roll | Driving a loaded truck over the subgrade to find soft spots. If the ground moves under the tires, dig it out.
Backfill | Soil or gravel placed back around a foundation. Do not backfill a basement wall before the engineer agrees, because the floor slab above often has to hold the top of it.
Dewatering | Keeping ground water out of an excavation with pumps or wells. The water may need treatment, and you need permission before it goes into a sewer.
Shoring | @trade-piling-shoring | Two meanings. In excavation, a wall that holds the soil back. In concrete, the posts that hold up formwork.
Soldier pile and lagging | @trade-piling-shoring | Steel posts drilled in at intervals with timber boards between them as the digging goes down. A common way to hold up the side of a deep excavation.
Tieback | @trade-piling-shoring | A steel anchor drilled through a shoring wall into the soil behind it and pulled tight. It may cross under a neighbour's land, so it needs their permission.
Pile | @trade-piling-shoring | A long column driven or drilled into the ground to reach soil or rock that can carry the building.
Caisson = drilled shaft | @trade-piling-shoring | A large drilled hole filled with rebar and concrete that works as a deep foundation. The bottom is cleaned and checked before the pour.
Underpinning | @trade-piling-shoring | Extending an existing foundation downwards so that you can dig beside it. It is done in small sections in a strict order.
Footing | @trade-concrete | The wide concrete base that spreads the load of a column or wall into the soil.
Raft slab = mat foundation | @trade-concrete | One thick slab under the whole building that spreads all the loads together.
Catch basin | @trade-site-utilities | A drain in the ground that collects surface water. Protect it during construction, or the mud ends up in the city's pipes.
Silt fence | A fabric fence that keeps muddy water on the site. It only works if the bottom edge is buried.
Cut and fill | Moving soil from the high spots to the low ones. If the two amounts match, few trucks leave the site.
Swell | The extra volume of soil once it is dug. A hole of 100 cubic metres can fill trucks with 125.
Frost depth = frost line | How deep the ground freezes in winter. Footings go below it, and fresh subgrade needs insulation until it is covered.

# Concrete and formwork @trade-concrete
Pour = placement | @process-pre-pour | Placing concrete. Pour 14 on Level 6 is 210 cubic metres, which is about 26 trucks of 8 cubic metres.
Slump | @process-concrete-testing | How far a cone of fresh concrete sags when the mould is lifted, in millimetres or inches. It measures how wet and workable the load is. It says nothing direct about strength.
Air content | @process-concrete-testing | The percentage of tiny air bubbles in concrete. They give freezing water room to expand, so outdoor slabs in a cold climate need them.
Test cylinder | @process-concrete-testing | A sample of concrete cast in a mould and crushed in a lab later to prove the strength. It sits still at a controlled temperature on its first day, away from trucks and frost.
28-day strength | @process-concrete-testing | The strength the design counts on, normally tested 28 days after the pour. Seven-day results give you an early warning.
Batch ticket = delivery ticket | @process-concrete-testing | The paper on each truck: mix, volume, time batched, water added. Compare the mix number with the approved one before the first metre goes in.
Admixture | A chemical added to concrete in small amounts to change how it behaves: slower, faster, more fluid.
Superplasticizer | An admixture that makes concrete flow without extra water. Asking for this is the right way to get a looser mix.
Water-cement ratio | The weight of water divided by the weight of cement in the mix. More water makes it easy to place and weaker for life.
Curing | @process-curing | Keeping new concrete moist and warm enough so that it can gain strength. It starts as soon as finishing ends.
Bleed water | Water that rises to the top of fresh concrete. Finishing it back into the surface makes a weak, dusty skin.
Cold joint | A weak plane where fresh concrete met concrete that had already set, often because the trucks stopped. Plan the truck spacing to prevent it.
Construction joint = pour joint | A planned stop between two pours, at a place the engineer has agreed to.
Control joint = contraction joint | A groove that tells concrete or board where to crack. In a slab it is cut early, often within the first day.
Expansion joint | A real gap through the building that lets both sides move. Floors, walls, pipes and fire stopping all need special parts to cross it.
Honeycombing | Voids at the surface where paste did not fill the space between the stones. Tell the engineer before anybody patches it, because the void may go deeper than it looks.
Vibrator | A vibrating probe that drives air out of fresh concrete so it fills around the rebar. In and out vertically at regular spacing, without dragging the concrete along.
Screed | To strike off concrete at the right height with a straight edge. Also the rail or tool used for that.
Bull float | A wide flat tool on a long pole that smooths concrete right after screeding.
FF and FL | Numbers for floor flatness and floor levelness. Higher is better. They are measured soon after the pour, before shrinkage and deflection change the slab.
Topping | A thin layer of concrete on top of a structural slab, used to get to the final height or cover pipes.
Slab on grade = slab on ground | A concrete floor that sits directly on prepared soil or gravel.
Slab on deck = SOMD | A concrete slab poured on corrugated steel deck. The deck stays in place and is part of the floor.
Post-tensioning | Steel cables in a slab that are pulled tight after the concrete gains strength. Never drill or core until the cables have been located, because a cut cable can come out with deadly force.
Formwork | @trade-formwork | The mould that holds fresh concrete, with everything that supports it. It is designed by an engineer because it carries the whole wet load.
Falsework | @trade-formwork | The temporary frame and posts below the formwork. It may not be changed on site without the designer.
Shore | @trade-formwork | A post that carries formwork until the slab can carry itself. Every shore needs a solid base and a plumb line.
Reshore | @process-reshoring | A post put back under a slab after the forms come out, to share the load of the floors being built above. The spacing and release come from the engineer.
Strip | @process-reshoring | To take the forms off. The engineer's strength requirement decides when, not the calendar alone.
Fly form = table form | @trade-formwork | A big formwork table that moves to the next floor in one piece by crane.
Embed | @process-pre-pour | A steel plate or anchor cast into concrete so that something can be attached later, such as curtain wall or a stair. If it is missing, the repair is drilled anchors and an engineer's review.
Sleeve | @process-sleeves | A short tube cast into a slab or wall so that a pipe can pass through later.
Box-out = blockout | @process-sleeves | A rectangular opening formed in a slab for duct or a group of conduits.
Core drill = coring | @process-coring | Cutting a round hole through hardened concrete with a diamond bit. It needs a scan, a layout check and the engineer's approval first.
GPR = ground penetrating radar | @process-coring | A scanner that finds rebar, conduit and cables inside concrete before you drill. Mark the results on both sides of the slab.
Rebar | @trade-rebar | Ribbed steel bars that carry the tension concrete cannot. Metric sizes such as 15M and imperial sizes such as #5 are close but not the same.
Lap splice | @trade-rebar | Two bars overlapped so the force passes from one to the other through the concrete. The length is on the drawings and is not up to the crew.
Cover | @trade-rebar | The thickness of concrete between the rebar and the surface. Too little and the steel rusts or fails early in a fire.
Chair = bolster | @trade-rebar | A small support that holds rebar at the right height. When people walk the mat down, the slab loses strength.
Dowel | @trade-rebar | A bar that sticks out of one pour to connect it to the next. Cap the ends anywhere a person could fall on them.
Top mat and bottom mat | @trade-rebar | The two layers of rebar in a slab. Electrical conduit and sleeves go in between, so inspect them before the top mat closes.
Shear wall | A concrete wall that keeps the building from swaying. Around the elevators it forms the core.
Punching shear | The tendency of a column to push through a flat slab. It is why no one may add an opening beside a column without the structural engineer.
Grout | A flowing cement mix that fills gaps, such as under a steel base plate. It has to be placed before the full load comes on.
Placing boom | @machine-concrete-pump | The arm of a concrete pump that swings the hose over the pour. Keep it far away from power lines.
Washout | @trade-concrete | The lined place where trucks and pumps rinse out. The water is caustic and must not reach a drain.
Drop panel | The thicker part of a slab around a column that helps to carry the load into it.
Bulkhead form = stop end | @trade-formwork | The vertical form that closes the end of a pour. Rebar passes through it, so the next pour is tied to this one.

# Structural steel @trade-structural-steel
Anchor rod = anchor bolt | @process-anchor-rod-survey | A threaded rod cast into the foundation that holds down a column. Survey it before the steel ships, while moving it is still possible.
Base plate | The thick plate welded to the bottom of a column. It sits on shims or levelling nuts and gets grouted.
Wide flange | The common I-shaped steel beam or column. A W16x31 is about 16 inches deep and weighs 31 pounds per foot. W410x46 is the metric name.
HSS = hollow structural section | A square, rectangular or round steel tube, often used for braces and exposed columns.
Moment connection | A stiff joint between beam and column that resists bending, usually with welded or bolted flanges. It takes longer to build and inspect than a simple one.
Shear tab | A plate on a column or girder that a beam bolts to. It carries the vertical load only.
Gusset plate | A flat plate that joins a brace to a beam and column.
Piece mark | The number painted or stamped on each steel member. It matches the erection drawing, so the crew knows exactly where it goes.
Shakeout | Spreading steel out on the ground in the order it will be lifted. A good shakeout saves hook time.
Erection drawing | The steel fabricator's plan that shows where each piece mark goes and how it is connected.
Snug tight | @process-high-strength-bolting | A bolt tightened until the steel plies are in firm contact. Some joints stop there. Others need full tension.
TC bolt = tension control bolt | @process-high-strength-bolting | A bolt with a tip that twists off when the right tension is reached. Look for the missing tips to see what is done.
Slip-critical | @process-high-strength-bolting | A bolted joint that works by friction between the plates. The surfaces must stay free of paint and oil unless the coating is approved.
Plumbing the frame | @process-plumbing-the-frame | Pulling the steel frame straight with cables before the final bolting. Check it before the deck locks it in place.
Metal deck = steel deck | @process-metal-deck | Corrugated steel sheets that span between beams and carry the wet concrete. Until it is fastened, a sheet can blow away or tip.
Shear stud | @process-shear-studs | A headed steel pin welded through the deck to the beam so that steel and concrete act as one. Inspectors tap them and bend-test some.
Camber | A slight upward curve built into a beam so that it ends up level under load. It is not a defect.
Lintel | @trade-masonry | A beam over an opening in a wall. Any new opening in a bearing or masonry wall needs one.
Topping out | @role-superintendent | The day the highest piece of structure goes up. On this job it is planned for 27 November 2026.
Mill certificate = mill test report | The steel mill's paper that lists the strength and chemistry of a batch.
SFRM = spray fireproofing | @trade-fireproofing | A sprayed coating that keeps steel cool long enough in a fire. Other trades knock it off, so patch it before the ceiling closes.
Intumescent coating | @trade-fireproofing | A paint that swells into a thick insulating char in a fire. It is used where the steel stays visible, and its thickness is measured.
Dead load and live load | Dead load is the weight of the building itself. Live load is people, beds, equipment and stored material, and that is the part a site can overdo.
Load path | The way that weight travels from a floor down to the soil. Cut one part of it, and the load goes looking for another way.
Bay | The area between four columns. On this tower one bay is 9 m by 9 m.

# Envelope and roof @trade-curtain-wall
Abutment | @trade-masonry | The part of a structure that takes the push or weight at the end of a bridge or arch. On a roof, the place where the membrane meets a wall, which is a favourite spot for leaks.
Building envelope = enclosure | Everything that separates inside from outside: walls, windows, roof and basement. Most of its failures are at the joints between two trades.
Curtain wall | An outside wall that hangs from the slab edges and carries only its own weight and the wind.
Unitized | Curtain wall that arrives in finished, glazed panels, one storey high. Fast to hang, slow to replace, so a late fabricator hurts. Ours is three weeks behind for Levels 4 and 5.
Mullion | The vertical or horizontal bar between panes of glass.
Spandrel | The opaque band of a facade that hides the slab edge and the ceiling space.
IGU = insulated glass unit, sealed unit | Two or three panes sealed together with gas or air between them. Fog between the panes means that the seal has failed.
Air barrier | @trade-waterproofing | The continuous layer that stops air leaking through the envelope. Continuous is the hard part, so trace it with a finger around every corner on the drawings.
Vapour barrier = vapour retarder | @trade-waterproofing | A layer that slows moisture moving through a wall or under a slab. On the wrong side of the insulation it traps water in the wall.
Flashing | @trade-waterproofing | Metal or membrane that leads water back outside at edges, openings and roof joints. The upper piece laps over the lower one, like shingles.
Weep hole | A small opening that lets water out of a wall or window. Sealing it to look tidy keeps the water in.
Backer rod | A foam rope pushed into a joint before sealing. It sets the depth and keeps the sealant from sticking to the back.
Rainscreen | An outer cladding with a drained and vented gap behind it. The skin sheds most of the rain and the gap deals with the rest.
Thermal break | A piece of low-conducting material that stops heat from running straight through metal. Without it, frost can form on the inside of a window frame.
Dew point | The temperature at which moisture in the air turns to water on a surface. It explains why cold pipes drip and cold floors spoil flooring.
Parapet | @trade-roofing | The low wall around the edge of a roof. If it is lower than the guardrail height, it does not count as fall protection.
Roof curb | @trade-roofing | A raised frame that keeps equipment and openings above the roof membrane. Get the curb sizes from the approved equipment, not the original drawings.
Weathertight = dried in, enclosed | @role-superintendent | The building keeps rain and wind out well enough to start finishes. Board and flooring should wait for it. Planned here for 26 February 2027.
Temporary enclosure | @role-superintendent | Tarps, plywood or shrink-wrap that close the building until the real wall is there. It has to survive the wind, not only the rain.
Water test = hose test | Spraying a finished window or wall while someone watches inside. Test the first units, before the same mistake is built four hundred times.
Swing stage | @trade-scaffold | A work platform hung from the roof on cables. Everyone on it ties off to an independent lifeline.

# Interiors @trade-drywall
Steel stud | @trade-steel-studs | A thin C-shaped steel post for walls. The gauge matters: a lower gauge number is thicker steel.
Deflection track = slip track | @trade-steel-studs | A track at the top of a wall that lets the slab above move without crushing the wall. If someone screws the studs to it, the board will crack.
Backing = blocking, grounds | @trade-steel-studs | Wood or steel fixed between studs to hold grab bars, cabinets, handrails and monitors. Photograph it with a tape before the board goes up.
Header | @trade-steel-studs | The framing over a door or an opening that carries the load to each side.
Wall type | @doc-drawings | A tag on the plan that says how a wall is built: studs, board layers, insulation, height and fire rating. Two walls that look alike can be very different.
Type X | Gypsum board with a special core that lasts longer in a fire. The label is on the board, so check it before it is covered.
Abuse-resistant board | A tougher board for corridors and rooms where beds and carts hit the walls.
Shaft wall | A fire-rated wall built from one side only, used around elevators and risers where nobody can stand inside.
Fire-rated assembly | @trade-firestopping | A tested recipe of studs, board, screws, insulation and joints that resists fire for a set time. Change one ingredient and the rating is no longer proven.
Fire separation = fire barrier | @trade-firestopping | A rated wall or floor that keeps a fire in one part of the building. Hospitals move patients through it to the next compartment and do not empty the building.
Smoke barrier | @trade-firestopping | A continuous wall that splits a hospital floor so that patients can be moved sideways to safety. Every hole in it must be sealed.
Firestop | @trade-firestopping | The tested seal around a pipe, cable or joint in a rated wall or floor. It has to match a listed system, and it gets a label with that system number.
Head-of-wall joint = top-of-wall | @trade-firestopping | The gap between the top of a rated wall and the slab above. It must stop fire and still let the slab move.
Annular space | @trade-firestopping | The gap between a pipe and the edge of its hole. A firestop system lists a minimum and a maximum.
STC = sound transmission class | A number for how well a wall blocks speech. Higher is quieter. One open box or gap ruins it.
Level 4 finish | The normal smoothness for painted walls: tape and two more coats on the joints, two coats on the screws.
Level 5 finish | A level 4 finish plus a thin skim coat over the whole surface. It is used where light rakes along the wall or the paint is glossy.
Corner bead | A strip that makes a straight, hard outside corner on board.
Bulkhead = soffit | A boxed-in lower part of a ceiling that hides duct or pipe. If one appears where the RCP shows none, somebody ran out of room.
T-bar = suspended ceiling grid | @trade-ceilings | The metal grid that holds ceiling tiles. It goes in after the overhead work is inspected and before the tiles close the ceiling.
ACT = acoustic ceiling tile, lay-in tile | @trade-ceilings | The panels that sit in the T-bar grid. Leave them out until every inspection above is signed.
Access panel = access door | @trade-ceilings | A small door in a hard ceiling or wall that lets people reach a valve or damper. Decide who supplies it and where it goes before the board does.
Hollow metal = HM, pressed steel | @trade-doors | Steel doors and frames. The frames go in with the studs, so they are needed months before the doors.
Hardware set | @trade-doors | The group of parts on one door: hinges, lock, closer, stops, seals, card reader. One door can involve five trades.
Millwork = casework | @trade-millwork | Shop-made cabinets, counters and nurse stations. It is made to field dimensions, so the walls have to be up before the measuring starts.
Heat-welded seam | @trade-flooring | Sheet flooring joined with a melted cord so that liquids cannot get in. Common in operating rooms.
Flash cove = integral cove base | @trade-flooring | Sheet flooring that curves up the wall in one piece, so there is no corner to trap dirt.
Slab moisture test | @trade-flooring | A test of how much moisture is left in the concrete, often with probes in drilled holes. Flooring glued down too early will lift, and nobody will accept the excuse that the schedule said so.
Crash rail | @trade-millwork | The bumper along a hospital corridor that protects the wall from beds.
Attic stock | @process-closeout | Spare tile, flooring, paint and ceiling panels handed to the owner for repairs. Order it with the main batch so that the colour matches.
Mock-up | @process-mockup | A full-size sample of a room or wall that everyone reviews before the rest is built. Nurses find things in a mock-up room that nobody sees on a drawing.
Above-ceiling inspection | @process-above-ceiling | The last check of everything over the ceiling before tiles go in: hangers, insulation, firestop, labels, access.
In-wall inspection | @process-in-wall-inspection | The check of pipe, wire, boxes, backing and insulation before the second side of the wall is boarded.
Final clean | @process-closeout | The last cleaning before handover, done after the dusty work stops for good.
Furring | @trade-steel-studs | Thin framing fixed to a wall or ceiling so that board can be attached or pipes can hide behind it.
Demising wall | @trade-steel-studs | A wall between two tenants or departments. It usually goes up to the slab and has a sound or fire rating.
Chase | @trade-steel-studs | A hollow space between two walls for pipes and ducts. Check the width against the largest pipe with its insulation and its fittings.
Demo = demolition | @trade-labour | Taking out what is there. In a hospital it starts with finding out what is live, what contains asbestos and who is on the other side.

# Mechanical and plumbing @trade-hvac
MEP = mechanical electrical and plumbing | @process-mep-coordination | All the building services together. In a hospital they take up most of the ceiling and a very large share of the budget.
AHU = air handling unit | The big box with fans, filters and coils that supplies conditioned air. Too large for a normal door, so its route into the building is planned at the start.
RTU = rooftop unit | A packaged air unit that sits on the roof on a curb.
FCU = fan coil unit | A small unit with a fan and a coil that heats or cools one room. It needs power, piping, a drain and a way in to change the filter.
VAV = variable air volume box | A box in the duct with a damper that changes how much air a zone gets. Leave space at the side for the controls and a clear way in from below.
Plenum | The space above a ceiling, or a box that air passes through. Where the ceiling space carries return air, cable and pipe there must have the right fire and smoke rating.
Riser | A vertical run of pipe, duct or conduit through the floors. Also a drawing that shows it.
Diffuser | The outlet in the ceiling that spreads supply air. A grille normally takes air back.
Damper | A blade inside a duct that controls or stops the air. It needs an access door so that somebody can reach it.
Fire damper | A damper that closes when it gets hot, placed where duct crosses a rated wall. It sits in the wall in a sleeve, exactly as it was tested. A smoke damper closes on a signal from a detector.
Flex duct | Soft, insulated duct for the last short run to a diffuser. Long, crushed or sagging flex starves the room of air.
Static pressure | The push the fan needs to move air through the duct. Dirty filters, sharp bends and crushed flex all use it up.
Duct leakage test | Closing off a section of duct, blowing it up to test pressure and measuring how much leaks. It is done before insulation hides the joints.
Air changes per hour = ACH | How many times an hour the air in a room is replaced. Operating rooms are commonly designed for about 20.
CFM = cubic feet per minute, L/s | The flow of air. In metric it is litres per second. 1 L/s is about 2.1 CFM.
Trapeze hanger | @process-mep-coordination | Two rods with a bar between them that carry several pipes or a tray together. Agree on the shared load before a second trade hangs from it.
Seismic brace | @process-mep-coordination | A diagonal brace or cable that stops pipe and duct from swinging in an earthquake. It takes up space the model often forgets.
Housekeeping pad | @trade-concrete | A low concrete base under equipment that keeps it out of water. Get its size from the approved equipment drawing.
Vibration isolator | A spring or rubber mount that keeps a pump or fan from shaking the building. Take out the shipping bolts, or it does nothing.
VFD = variable frequency drive | @trade-electrical | A controller that changes the speed of a motor to save energy. Two trades and the controls crew all connect to it.
Chiller | @trade-pipefitting | The machine that makes chilled water for cooling. The MRI needs its own dependable supply all year.
Hydronic | @trade-pipefitting | Heating or cooling with water in pipes.
Grooved coupling | @trade-pipefitting | A clamp with a gasket that joins two grooved pipe ends. Fast, no flame, and it can be taken apart.
Press fitting | @trade-plumbing | A copper or steel fitting squeezed onto the pipe with a power tool. No flame means no hot work permit. A forgotten press leaks at the test.
Heat trace | @trade-pipefitting | Electric cable along a pipe that keeps it from freezing. It goes under the insulation, so test it before it is covered.
Invert | @trade-plumbing | The elevation of the inside bottom of a drain pipe. It is the number that proves the slope.
Slope = fall | @trade-plumbing | The drop of a drain along its length, such as 1% or 1/8 inch per foot. It is why the drain picks its place in the ceiling first.
Sanitary drain | @trade-plumbing | The pipe that takes waste water away by gravity. Storm drains carry rain and are a separate system.
Vent pipe | @trade-plumbing | A pipe that lets air into the drain system so that the water in the traps is not sucked out.
Cleanout | @trade-plumbing | A capped opening for clearing a blocked drain. It needs to stay reachable, so not above a sterile room and not behind a cabinet.
Backflow preventer | @trade-plumbing | A valve assembly that stops dirty water from flowing back into the drinking water. It is tested when installed and then every year in most places.
Hydrostatic test | @process-pressure-test | Filling a pipe with water, pumping it above working pressure and watching the gauge. Walk the whole line while it is under pressure.
Brazing | @trade-medical-gas | Joining copper with a filler metal that melts above 450 C. Medical gas joints are brazed, not soldered.
Nitrogen purge | @process-nitrogen-purge | Running nitrogen through copper pipe while it is brazed so that no black scale forms inside. Scale in an oxygen line can end up in a patient.
Flushing | @process-flushing | Running water through new pipe at speed until dirt and debris are gone. Dirty water kills control valves and pump seals.
Balancing valve | @process-balancing | A valve that sets the water flow through one branch. Leave it alone after the balancer has marked it.
TAB = testing adjusting and balancing | @process-balancing | Measuring and setting air and water flows until each room gets what the design asks for. It needs finished ceilings, clean filters and working controls.
BAS = building automation system, BMS | @trade-controls | The computer system that runs and monitors heating, cooling and room pressure. Nothing can be commissioned until its points are checked.
Sequence of operations | @trade-controls | The written description of how a system should behave: when the fan starts, what happens when a filter clogs. Commissioning tests against it, line by line.
Point-to-point check | @trade-controls | Proving that every sensor and valve is wired to the right spot on the screen. Crossed wires show up here, if somebody looks.
Commissioning = Cx | @process-commissioning | Proving with documented tests that systems work together the way the owner needs. Start-up shows that a fan turns. Commissioning shows that the room keeps its pressure when a door opens or a fan fails.
Pre-functional checklist | @process-commissioning | A list the trades sign to show that equipment is installed, wired and cleaned before it is tested.
Functional performance test | @process-commissioning | A scripted test of a system in all its modes, including failures. The commissioning agent watches and writes down what really happened.
Start-up | @process-commissioning | The first run of a piece of equipment, often by the manufacturer's technician. The warranty may depend on it.
Sprinkler head | @trade-sprinkler | The part that opens in a fire. Do not paint it, hang anything on it or store material close below it.
Standpipe | @trade-sprinkler | A vertical pipe with hose valves for the fire department. During construction it has to climb with the building.
Fire department connection = siamese | @trade-sprinkler | The inlet on the outside wall where the fire truck pumps water in. Never block it with a fence or a pallet.
Pre-action system | @trade-sprinkler | Sprinkler pipe that stays dry until a detector also senses fire. Used where an accidental leak would be a disaster, such as over an MRI or a data room.
HVAC = heating ventilation and air conditioning | The systems that heat, cool, filter and move air. In a hospital they also control where germs can go.
Humidifier | Adds moisture to supply air, for comfort and to limit static electricity in operating rooms. It needs clean steam, a drain and room for the duct to dry behind it.
Isolation valve | @trade-pipefitting | A valve that lets you shut off one branch and not the whole floor. If it is buried above a hard ceiling, you will drain the floor anyway.

# Electrical and low voltage @trade-electrical
Switchgear | @process-procurement | The large cabinets that receive the main power and protect the feeders. Ours is a 52-week item, and nothing gets permanent power before it lands.
Panelboard = panel | The wall cabinet with the breakers for one area. Keep about a metre clear in front of it. It is never a storage corner.
Transformer | Changes voltage from one level to another. It is heavy and gives off heat, so it needs ventilation and a pad.
Feeder | The heavy cable from the switchgear to a panel. Branch circuits then run from the panel to the outlets.
Homerun | The part of a circuit that runs from the first box back to the panel. On plans it is an arrow with a circuit number.
Whip | A short flexible cable from a box to a light or a piece of equipment.
EMT = electrical metallic tubing | Thin-walled steel conduit that is bent on site and joined with couplings. The usual choice in dry areas.
MC cable = armoured cable, BX | Wires in a flexible metal jacket, quicker than conduit in stud walls. Some hospital areas restrict it, so check the spec.
Cable tray | A metal ladder or trough that carries many cables. It is the easiest thing to move in a full ceiling, so it usually goes last.
Junction box = J-box | A box where wires join. It has to stay accessible, with its cover on.
Wire pull | Pulling cable through conduit. Long pulls with many bends can damage the insulation, so pull boxes are added on the way.
Megger test = insulation resistance test | A high-voltage test that shows if the cable insulation is sound. Do it before anything is connected at the other end.
Grounding and bonding | Connecting metal parts together and to earth, so that a fault trips the breaker and does not go through a person.
ATS = automatic transfer switch | The switch that moves a load to the generator when the normal power fails. In a hospital it is tested under real load.
Genset = generator set | An engine and a generator on one frame. It needs fuel, air, exhaust, and permission for the noise when it is tested.
UPS = uninterruptible power supply | Batteries that carry a load without a blink until the generator takes over.
Load bank | A big electric heater used to test a generator at full load.
Temporary power | The power that runs the site before the permanent system is on: spider boxes, cords, temporary panels. It is inspected like the real thing.
Permanent power | @schedule-critical-path | The day the building runs on its own service. Elevators, air handlers and commissioning all wait for it. Planned here for 15 March 2027.
One-line diagram = single-line diagram | @doc-drawings | A simple drawing of the power system from the utility to the panels. Look at it first when you plan a shutdown.
Low voltage | @trade-low-voltage | Data, nurse call, security, audio and similar systems. Low voltage does not mean low effort: in a hospital there are thousands of points.
IDF and MDF | @trade-low-voltage | The telecom rooms. The main one is the MDF and each floor has an IDF. They need cooling, power and a clean room early.
Fire alarm verification | @trade-low-voltage | Testing every device and what it triggers, with a signed report. No verification, no occupancy.
Device | A switch, outlet, sensor or detector. "Devices are in" means that the wall is finished.
Load transfer test | A test that cuts normal power and shows that the generator picks up each branch in time. Plan it with everyone who works on that power.
Dome light | @trade-low-voltage | The light over a patient room door that shows who called. It is part of the nurse call system and needs a clear view down the corridor.

# Quality and inspection @role-qaqc
QA and QC = quality assurance, quality control | @process-itp | QA is the system that makes good work likely. QC is checking the work itself.
ITP = inspection and test plan | @process-itp | A table that lists what is checked, by whom, when, to what standard and whether work must stop for it.
Hold point | @process-itp | A step where work has to stop until somebody has checked and released it. A pre-pour inspection is one.
Witness point | @process-itp | A step the inspector is invited to watch. If they do not come after proper notice, work may usually go on.
NCR = non-conformance report | @quality-ncr | A formal record that work does not meet the contract, how it will be corrected and how it is kept from happening again. It is about the work, not about blame.
Deficiency | @process-punch-list | Work that is incomplete or wrong. Find it early, while the crew and its tools are still in the room.
Punch list = deficiency list, snag list | @process-punch-list | The list of items left to finish or fix. Each line needs a room, a photo, a trade and a date.
Rework | @quality-ncr | Doing the same work twice. Most of it starts with an old drawing, a missed inspection or a crew that did not see the answer.
Disposition | @quality-ncr | The decision in an NCR about bad work: repair it, replace it, or use it as it is. Only the designer can accept something that does not meet the design.
Root cause | @safety-incident | The reason behind the reason. Keep asking why until you reach something you can change, such as a missing check.
Tolerance | @process-layout | How far work may be off and still be accepted. A slab and the wall on it have different tolerances, and the gap in between is where trouble starts.
AHJ = authority having jurisdiction | @process-inspections | The office or person that enforces the code: building inspector, fire marshal, electrical authority. When they say no, the answer is no until it is fixed.
Special inspection = third-party inspection | @process-inspections | Testing by an independent agency hired for the owner, for things like welds, bolts and concrete.
Cover-up = closing in | @process-in-wall-inspection | Hiding work behind board, ceiling, insulation or concrete. Never cover anything before its inspection is signed.
Occupancy permit = certificate of occupancy | @process-closeout | Permission from the authority to use the building. Without it the hospital cannot move in, even if everything looks finished.
First work in place = first delivered unit | @process-mockup | The first real piece of a new type of work, checked and agreed before the rest follows. It sets the standard for the job.
Field report = site observation report | @role-qaqc | The designer's notes from a site visit. Answer each point with a date and a photo, or it will come back at closeout.
Traceability | @process-inspections | Being able to show which certificate belongs to which piece, such as a pipe, a bolt lot or a load of concrete.

# People and meetings @role-superintendent
GC = general contractor | @trade-gc | The company that holds the contract with the owner, plans the work, hires the trades and answers for the whole site.
Superintendent = super | The person who runs the field: sequence, safety, crews, logistics. Trades take their directions on where and when from the super.
Project manager = PM | @role-project-manager | The person who runs the contract, the money, the schedule commitments and the owner relationship.
Foreperson = foreman | The lead of one crew. The best source on the site for how long something really takes.
General foreman = GF | The person over several crews of one trade. Trade commitments for the next weeks come from here.
Trade partner = subcontractor, sub | @trade-gc | A company hired by the general contractor for one part of the work.
Second-tier sub | @trade-gc | A company hired by a subcontractor. The insulator on this job works for the mechanical contractor, so go through the foreperson who hired them.
Journeyperson = journeyman | A fully qualified tradesperson. Apprentices work under their supervision, and rules or agreements limit the ratio.
Consultant = design team | @trade-consultant | The architects and engineers. They design, answer questions and review the work. They do not direct the trades.
Engineer of record = EOR | @trade-consultant | The engineer who signed and sealed the design of a system. Only this person can approve a change to it.
Owner's representative | @trade-owner | The person who speaks for the client. On this job that is Ruth Calloway. Nurses and doctors may ask for changes, but only she can order one.
OAC meeting = OAC | @process-meeting-oac | The regular meeting of owner, architect and contractor. It covers schedule, open questions, changes and decisions the owner has to make.
Coordination meeting | @process-meeting-coordination | The weekly meeting where forepersons agree on who works where and in which order.
Pre-installation meeting = pre-con | @process-meeting-preinstall | A meeting before a new type of work starts, about sequence, quality, weather limits and hold points.
Commissioning agent = CxA | @trade-commissioning | An independent expert who plans and witnesses the tests of the building systems for the owner.
Signal person | @trade-crane-rigging | The trained person who gives the crane operator directions by hand or radio. One at a time, and anyone may give the stop signal.
Rigger | @trade-crane-rigging | The trained person who attaches a load to the hook and checks the slings.
Shop steward = union steward | The worker chosen by the union to speak for its members on site. Meet this person before you need them.
Point person | The one name to call about a subject. If a task has three, it has none.

# Machines and tools @trade-crane-rigging
Tower crane | @machine-tower-crane | The fixed crane that serves the whole tower. Everybody wants it, so its schedule is a trade in itself.
Load chart | @safety-lifting | The table that says how much a crane can lift at each radius and setup. The rigging and hook block count as part of the load.
Radius | @safety-lifting | The horizontal distance from the centre of the crane to the load. Capacity drops fast as it grows.
Outrigger | @machine-mobile-crane | A leg that spreads out to keep a mobile crane or pump stable. It needs firm ground and a pad below it, away from trenches and basements.
Weathervane | @machine-tower-crane | To leave a tower crane free to turn with the wind when nobody is using it. A locked crane can be blown over.
Climb = jump the crane | @machine-tower-crane | Making a tower crane taller by adding mast sections. It takes a special crew, a calm day and an empty area below.
Material hoist = man hoist, buck hoist | @trade-hoist | The temporary elevator on the outside of the building. Book it like the crane, and do not send the only one up with garbage at seven in the morning.
Telehandler = zoom boom | @machine-telehandler | A forklift with a telescoping arm. Its capacity falls quickly as the boom goes out, just like a crane.
Scissor lift | @machine-scissor-lift | A platform that goes straight up. Check the floor load, the holes and the slab edge before you drive one across a floor.
Boom lift = articulating lift | @machine-boom-lift | A basket on an arm. Everybody in the basket wears a harness and clips to the anchor inside it.
MEWP = aerial lift, mobile elevating work platform | @machine-scissor-lift | The family name for scissor lifts and boom lifts. Operators need training and a pre-use check every day.
Excavator = hoe, trackhoe | @machine-excavator | The digging machine with an arm and a bucket on tracks. Make eye contact and wait for the operator to stop before you walk up.
Skid steer | @machine-skid-steer | A small, quick loader that turns on the spot. The driver sees very little to the rear.
Powder-actuated tool | @role-hse | A tool that fires a pin into steel or concrete with a small charge. It needs a trained user, eye and ear protection, and nobody behind the wall.
Laser level | @trade-survey | A tool that throws a level line or plane around a room. Check it against a benchmark, because a dropped laser still looks right.
Total station | @trade-survey | A survey instrument that measures angles and distances. The robotic kind lets one person set out hundreds of hanger points from the model.
Boom pump | @machine-concrete-pump | A truck with a folding arm that pumps concrete to where it is placed. It needs room for its outriggers and firm ground under every pad.
Pallet jack | @trade-labour | A small hand truck that lifts pallets. Good on a flat slab, useless on gravel, and heavy enough to go through a floor cover.
Drywall lift | @trade-drywall | A crank stand that holds a sheet of board against the ceiling so that one person can fix it.

# Models and coordination @role-vdc
BIM = building information modelling | @process-clash-resolution | A 3D model with data in it: sizes, types, systems. The model is only useful if the field builds what it shows.
VDC = virtual design and construction | @role-vdc | Using models to plan the build before it happens: coordination, logistics, sequence, quantities.
LOD = level of development | @process-clash-resolution | How far a model element can be trusted. LOD 200 is roughly the right size and place. LOD 400 is detailed enough to fabricate from.
Federated model | @process-clash-resolution | All the trade models lined up in one coordinate system. Each trade still owns its own file.
Clash | @process-clash-resolution | Two things that want the same space. A clash on the screen costs an hour. The same one on Level 4 costs a week.
Hard clash | @process-clash-resolution | Two solid things in the same place, such as a pipe through a beam.
Clearance clash = soft clash | @process-clash-resolution | Things that do not touch but are closer than they should be. Insulation, hangers and hands all need space.
Clash report | @doc-clash-report | A list of clash groups, each with a picture, a place, a status and one responsible trade.
Viewpoint | @doc-clash-report | A saved camera position in the model that shows one clash. It saves the meeting five minutes of flying around.
BIM execution plan = BEP | @process-clash-resolution | The agreement on who models what, to what detail, by when, and who moves when two systems collide.
Coordination drawing = composite drawing | @process-mep-coordination | One drawing that shows all trades in the same ceiling. Everybody signs it, then everybody builds it.
Sleeve drawing | @doc-sleeve-drawing | One drawing of every sleeve and box-out in a slab, from all trades, dimensioned from the grid lines.
Point cloud = laser scan | @role-vdc | Millions of measured points that show a space as it really is. Scan the existing hospital before you design a tie-in to it.
4D | @role-vdc | The model linked to the schedule, so you can watch the building go up and find the week where the crane is in the way.
Priority wall | @trade-steel-studs | A wall that has to be framed, or framed and boarded at the top, before duct and pipe fill the space. Shafts and rated corridor walls are typical.
`;

// Where to send the reader when the first-choice page has not been written. The last entry of every chain is a trade or role page.
export const TOPIC_FALLBACK = {
  'process-rfi': ['doc-rfi', 'role-project-coordinator'], 'process-submittals': ['process-submittal', 'doc-submittals', 'doc-submittal', 'role-project-coordinator'], 'process-change-order': ['process-change-orders', 'doc-change-order', 'contract-changes', 'cost-change-pricing', 'role-project-manager'],
  'process-document-control': ['doc-drawings', 'role-project-coordinator'], 'doc-drawings': ['doc-drawing-set', 'process-document-control', 'role-project-coordinator'], 'doc-specifications': ['doc-specs', 'doc-spec-section', 'doc-spec', 'process-document-control', 'role-project-coordinator'], 'doc-meeting-minutes': ['process-meeting-oac', 'role-project-coordinator'],
  'process-closeout': ['process-turnover', 'process-meeting-turnover', 'role-project-coordinator'], 'process-punch-list': ['process-punch', 'process-deficiency', 'quality-punch-list', 'process-closeout', 'role-qaqc'], 'process-procurement': ['process-long-lead', 'role-project-manager'], 'process-prefabrication': ['process-prefab', 'process-mep-coordination', 'role-vdc'],
  'process-mep-coordination': ['process-clash-resolution', 'role-vdc'], 'process-clash-resolution': ['process-mep-coordination', 'process-bim-coordination', 'role-vdc'], 'doc-clash-report': ['process-clash-resolution', 'role-vdc'], 'doc-sleeve-drawing': ['process-sleeves', 'process-clash-resolution', 'role-vdc'], 'process-sleeves': ['doc-sleeve-drawing', 'role-vdc'],
  'process-icra': ['process-infection-control', 'safety-icra', 'role-hse'], 'process-shutdown': ['process-shutdowns', 'process-utility-shutdown', 'process-icra', 'trade-owner'], 'process-value-engineering': ['cost-change-pricing', 'cost-forecast', 'role-project-manager'],
  'process-layout': ['trade-survey'], 'process-pre-pour': ['process-concrete-pour', 'process-pour', 'trade-concrete'], 'process-concrete-testing': ['process-testing', 'trade-concrete'], 'process-curing': ['trade-concrete'], 'process-reshoring': ['trade-formwork'], 'process-coring': ['trade-concrete'],
  'process-anchor-rod-survey': ['trade-structural-steel'], 'process-high-strength-bolting': ['trade-structural-steel'], 'process-plumbing-the-frame': ['trade-structural-steel'], 'process-metal-deck': ['trade-structural-steel'], 'process-shear-studs': ['trade-structural-steel'],
  'process-mockup': ['process-mock-up', 'process-mockups', 'role-qaqc'], 'process-above-ceiling': ['process-above-ceiling-inspection', 'process-inspections', 'trade-ceilings'], 'process-in-wall-inspection': ['process-inspections', 'trade-drywall'], 'process-inspections': ['process-itp', 'process-inspection', 'role-qaqc'], 'process-itp': ['process-inspection-test-plan', 'process-quality', 'role-qaqc'], 'quality-ncr': ['process-ncr', 'doc-ncr', 'process-itp', 'role-qaqc'],
  'process-pressure-test': ['process-pressure-testing', 'trade-pipefitting'], 'process-nitrogen-purge': ['trade-medical-gas'], 'process-flushing': ['trade-pipefitting'], 'process-balancing': ['process-tab', 'process-commissioning', 'trade-commissioning'], 'process-commissioning': ['trade-commissioning'],
  'process-pull-planning': ['process-last-planner', 'schedule-pull-planning', 'role-scheduler'], 'process-takt': ['schedule-takt', 'role-scheduler'], 'schedule-critical-path': ['schedule-cpm', 'process-scheduling', 'process-schedule', 'role-scheduler'], 'schedule-float': ['schedule-critical-path', 'schedule-cpm', 'role-scheduler'], 'schedule-logic': ['schedule-relationships', 'schedule-critical-path', 'schedule-cpm', 'role-scheduler'], 'schedule-lookahead': ['process-lookahead', 'process-look-ahead', 'schedule-weekly-plan', 'process-last-planner', 'role-scheduler'],
  'process-meeting-oac': ['process-meetings', 'role-project-manager'], 'process-meeting-coordination': ['process-meetings', 'role-superintendent'], 'process-meeting-preinstall': ['process-preinstall', 'process-meetings', 'role-qaqc'],
  'contract-types': ['contract-delivery-methods', 'process-delivery-methods', 'role-project-manager'], 'contract-delay-notice': ['contract-delay', 'role-project-manager'], 'cost-forecast': ['process-cost-control', 'role-project-manager'], 'cost-change-pricing': ['process-change-order', 'role-project-manager'], 'cost-progress-claim': ['doc-pay-application', 'process-pay-application', 'process-payment', 'role-project-manager'], 'cost-bid-levelling': ['process-buyout', 'process-procurement', 'role-project-manager'], 'cost-backcharge': ['process-backcharge', 'role-project-manager'], 'cost-earned-value': ['schedule-earned-value', 'cost-forecast', 'role-project-manager'],
  'safety-flha': ['process-flha', 'doc-flha', 'process-jha', 'role-hse'], 'safety-incident': ['process-incident', 'safety-incidents', 'process-incident-investigation', 'role-hse'], 'safety-emergency': ['process-fire-safety-plan', 'process-emergency', 'role-hse'], 'safety-lockout': ['process-lockout', 'safety-loto', 'role-hse'], 'safety-hot-work': ['process-hot-work', 'safety-hotwork', 'role-hse'], 'safety-confined-space': ['process-confined-space', 'role-hse'], 'safety-fall-protection': ['safety-falls', 'process-fall-protection', 'role-hse'], 'safety-traffic': ['safety-equipment', 'process-logistics', 'role-hse'], 'safety-lifting': ['process-lift-plan', 'process-lifting', 'process-crane-lift', 'trade-crane-rigging'], 'safety-excavation': ['process-excavation', 'trade-earthworks'],
  'machine-tower-crane': ['machine-towercrane', 'trade-crane-rigging'], 'machine-mobile-crane': ['machine-mobilecrane', 'trade-crane-rigging'], 'machine-concrete-pump': ['machine-pump', 'machine-boom-pump', 'trade-concrete'], 'machine-telehandler': ['trade-labour'], 'machine-scissor-lift': ['machine-scissor', 'machine-scissorlift', 'trade-scaffold'], 'machine-boom-lift': ['machine-boom', 'machine-boomlift', 'trade-scaffold'], 'machine-excavator': ['trade-earthworks'], 'machine-skid-steer': ['machine-skidsteer', 'trade-earthworks'],
};
// First page of the chain that really exists. With nothing registered yet the preferred id is kept, so a page added later still links up.
// A page may also list other names for itself (knowledge.aliases, filled by process.js).
export function topicFor(topics, id, aliases) { const real = (x) => (topics.has(x) ? x : topics.has(aliases?.get(x)) ? aliases.get(x) : null); for (const x of [id, ...(TOPIC_FALLBACK[id] || [])]) { const hit = real(x); if (hit) return hit; } return id; }

function parse(text) {
  const out = []; let group = '', fallback = '';
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    if (line.startsWith('# ')) { [group, fallback] = line.slice(2).split(' @'); continue; }
    const cells = line.split(' | '), [term, aka] = cells[0].split(' = ');
    out.push({ term, aka: aka ? aka.split(', ') : [], group, topic: cells.length > 2 ? cells[1].slice(1) : fallback, def: cells[cells.length - 1] });
  }
  return out;
}
export const TERMS = parse(TEXT);

export default { id: 'content-glossary', init(sim) { const k = sim.knowledge; for (const t of TERMS) k.addTerm(t.term, t.def, { topic: topicFor(k.topics, t.topic, k.aliases), aka: t.aka, group: t.group }); } };
