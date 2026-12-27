# pullplan

The pull plan board app is finished: four boards that play from briefing to scored result by touch.

- pull-l3: a 30-day wall with 11 trade lanes. You drag, pan, pinch or nudge 13 trade stickies back from "ready for ceiling close", find the four missing handoffs by asking who gives each need, keep to four crews a day, then choose where the spare days go.
- constraints: screen eight tasks on six-line check sheets, name one owner and one date for each constraint, then make five release calls in Friday's commitment meeting and read the finished log.
- weekly-ppc: swipe 12 promises done or not done, work out PPC (7 of 12, 58 percent), ask why until the real reason shows, then find the hoist pattern in six weeks of misses.
- takt: level 17 work packages across wagons through 6 zones, pick a 3, 4 or 5 day takt, run the train and handle a failed in-wall inspection.

Forepeople answer in their own voices and explain each mistake. Unfinished work resumes and best scores are kept. The layout adapts to phone portrait, phone landscape and desktop.

Sources for the method: Lean Construction Institute (leanconstruction.org) and Umbrex on PPC, make-ready and the takt formula; pmmag.com on medical gas testing. No code clause or PPC benchmark is quoted.

## API

App id: 'pullplan' (name 'Pull plan board', group 'plan', icon 'gantt').
Task ids: 'pull-l3', 'constraints', 'weekly-ppc', 'takt'.
Open: sim.ui.apps.open('pullplan', { task: 'takt' }) shows that board's briefing.
Completion: sim.ui.apps.completeTask('pullplan', taskId, score 0..100, { rows }), which emits app:task.
State: apps.pullplan.wip (unfinished work by task id), apps.pullplan.best (best score by task id).
Exports: PAPER, PEOPLE, PULL, judgePull(pos, found), CONS, REASONS, PPC, ppcOf(list), TAKT, taktDays(wagons, zones, takt), judgeTakt(wagons, takt), taktBlock(wagons, id, w), TASKS.
Test one board: BOARD=takt node tools/play.mjs tests/pullplan.play.mjs --size 390x844 --query "skip=1&fresh=1&q=low&only=pullplan,home" --out DIR

## Known issues

- Not tested: a real phone (all runs were headless Chrome), Safari, the reduced-motion paths, and running with every other module loaded (only 'pullplan' and 'home' were loaded).
- In phone landscape the sticky tray scrolls vertically, so a straight vertical flick on it scrolls the tray; drag sideways to lift a sticky.
- Fully zoomed out, one-day and two-day stickies show trade colour only, with no label.

## Requested from others

- Audio owner: src/audio was empty when I last looked. The app plays 'ui-good', 'ui-tap' and 'fail' (names other apps already use) plus 'paper' (sticky placed) and 'stamp' (promise scored, constraint logged, result shown). Please define 'paper' and 'stamp'.
- Knowledge owner: finishing a board calls sim.score.learn for any topic id that matches that board's pattern in the LEARN map in pullplan.js. No knowledge content existed to test against, so check that ids for pull planning, constraints, PPC and takt match.
- Owners of other drag surfaces (world look controls, schedule, BIM): Chrome drops the first tap right after a flick, even with touch-action none. In my app, a non-passive touchmove listener that calls preventDefault during the drag fixed it. I also saw a tap lost straight after flicking the 3D world.
