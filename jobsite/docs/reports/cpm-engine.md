# cpm-engine

The scheduling engine, the Riverbend schedule and all the practice tasks are finished; the UI can build on them now.

cpm.js: pure-JS CPM engine covering everything in the brief. This session I added rollup() for Gantt bands.

hospital.js: 190 activities and 294 links. Baseline finish is 17 Dec 2027; forecast is 6 Jan 2028 with float -11. Pour 14, the roof, enclosure, permanent power, finishes and testing are on the critical path. It includes calendars, crews, costs that add up to the GMP, field notes, and the map from activity to level and element group for the 4D viewer.

scenarios.js: 10 graded tasks plus a sandbox. Each has a brief, goals, rules, hints, live checks, questions and expert notes; most also have site documents. An untouched task scores 0 and the expert answer scores 100. Failed checks say why. Recovery and switchgear use priced measures, some of them traps. CO-041 uses a fragnet that comes to 6 working days, 8 calendar days.

tests/cpm.test.mjs: 36 tests for the engine, hospital schedule and scenarios.

## API

CPM.JS
Project: {id,name,start,dataDate,mustFinishBy,defaultCal,calendars,activities,relationships:[{pred,succ,type,lag,lagCal?}],resources,wbs,options}
Activity: {id,name,wbs,type:'task'|'start-ms'|'finish-ms'|'loe'|'wbs-summary',dur,cal?,codes:{trade,level,phase,area?,levels?,resp},res:[{id,units}],cost?,constraint?:{type,date},constraint2?,actualStart?,actualFinish?,remaining?,priority?,levelStart?}
- Dates: dayNum, isoDate, dayOfWeek, formatDate(iso,style: default|'short'|'dow'|'p6'), addDays, calendarDays(a,b), addWorkdays(p,iso,n,cal), workdaysBetween(p,a,b,cal), isWorkday(p,iso,cal), compileCalendar, calendarOf
- Constants and helpers: LINK_TYPES, HARD_CONSTRAINTS, CONSTRAINTS, HEALTH_LIMITS, isMilestone, linkKey, activityOf, linksInto, linksOutOf
- schedule(p,{progress:'retained'|'override',critical:{mode:'tf',threshold}|{mode:'longest'},floatMode,ssLagFrom,openEndsCritical,lagCal}) -> {ok,loops,issues,acts:{id:row},list,rels,order,start,finish,mustFinishBy,projectFloat,openEnds:{noPred,noSucc,startOpen,finishOpen},outOfSequence,stats,ms}
- row: {id,status:'planned'|'active'|'complete',start,finish,lateStart,lateFinish,remaining,duration,pct,tf,ff,critical,longest,why,broken,cal}
- Logic: findLoops, wouldLoop(p,pred,succ), openEnds(p,r), outOfSequence(p), trace(r,id,dir), criticalChain(r), floatPaths(r,{to,count})
- scheduleLog(p,r) -> {sections,text}
- histogram(p,r,{bucket:'day'|'week'|'month',by,basis,from,to,filter,limits}) -> {buckets,series:{key:{peak,peakDate,limit,max,avg}},total}
- stacking(p,r,{by,limits,from,to,filter}) -> {areas:{key:{limit,peak,peakDate,over}},over}
- costCurve, level(p,{limits,areaLimits,withinFloat}) -> {ok,project,result,delays,unresolved,finishBefore,finishAfter}, clearLeveling
- makeBaseline(p,r,{id,name}), variance(p,r,bl) (positive = later), earnedValue(p,r,bl)
- healthCheck(p,r,bl,limits) -> {score,passed,checks:[{no,id,name,value,unit,limit,pass,count,total,items,why,fix}]}. Ids: logic, leads, lags, types, hard, high-float, negative-float, long, invalid, resources, missed, path-test, cpli, bei
- insertFragnet(p,frag), timeImpact(p,frag) -> {finishBefore,finishAfter,delay,delayCalendar,lateBefore,lateAfter,milestones,onPath,tied,changed}, compare(a,b)
- rollup(p,r) -> {wbsId:{start,finish,tf,pct,count,open}}
- cloneProject, edit.{addActivity,update,remove(p,id,{dissolve}),link(p,pred,succ,type,lag,lagCal),unlink,constrain(p,id,type|null,date),status}. Edits mutate the project and return {ok,error?}. edit.link refuses loops.

HOSPITAL.JS
- buildHospital() (fresh statused copy), buildBaselineProject(), hospitalBaseline() (cached BL0)
- PROJECT, HOLIDAYS, CALENDARS (5d, 6d, 7d, wx), WBS, RESOURCES, COMPANIES, NOTES
- KEY: contractAward MS-010, pour14 ST-L6-50, prePour14 ST-L6-40, toppedOut MS-040, enclosed MS-050, permanentPower MS-060, commissioning MS-070, completion MS-100, magnet L1-92, switchgearBuild PC-120, switchgearShip PC-130, curtainWallL4L5 PC-330, tempEnclosure EN-310, overheadL4 L4-20, boardL3 L3-60, airStart CX-020, systemsTest CX-080
- LEVEL_CODES: site, pit, b1, l1..l6, roof, wing, all
- ELEMENT_GROUPS: phase codes {name,draw,color}
- elementsOf(activity) -> [{level,group}]
- progressAt(p,r,iso) -> {'l4:overhead-rough':{level,group,pct 0-1,active,late,acts}}

SCENARIOS.JS
- SCENARIOS, getScenario(id), startScenario(id), checkScenario(state), solveScenario(id), viewProject(state), measureEffect(state,measureId) -> {alone,extra} working days, switchgearNeedDate()
- Ids: basics, logic-types, open-ends, calendar, constraint-abuse, update, recover-10, trade-stack, tia-co41, switchgear-late, sandbox
- Scenario: {id,order,title,level,minutes,roles,teaches,brief,documents:[{title,from?,lines}],goals,rules,hints,tools,questions:[{id,text,type:'choice'|'number'|'date',unit?,options?}],measures:[{id,title,detail,cost,kind,ops,reject?}],palette,budget?,limits?,start(),check(state),solution:{notes,apply(state)}}
- State: {scenario,project,measures:[ids],answers:{questionId:value},fragnet:null|{id,title,activities,relationships,remove}}. Plain JSON.
- check(state) -> {done,score 0-100,messages:[{key,ok:true|false|null,text,id?}],metrics}. ok null = information only; id = activity to highlight.
- Do not show measure.reject before the player picks that measure; it explains the trap.
- tools values: link, add, remove, duration, calendar, lag-calendar, constraint, status, data-date, options, move (set levelStart), level, measures, fragnet
- Question ids: basics finish/float/slip; logic-types fast; open-ends why; calendar strip/land; constraint-abuse late/tell; update finish/board; recover-10 worth; tia-co41 wd/cd/kind/send; switchgear-late need/tell
- recover-10 measures: roof-crew, roof-mats, roof-zones, skip-flood, gear-shift, l5-ot, l1-ot, l6-sat, two-floors, l6-stack, cut-ist, rolling-list, pre-inspect
- switchgear-late measures: pre-pull, direct-truck, test-shift, skip-test, new-vendor, temp-power, crash-l4
- tia-co41 palette: CO41-10, 20, 30, 40, 50, 60, 70, 75, 80, 90. Expected ties into the schedule: CO41-75 > L2-60 and CO41-90 > CX-050

## Known issues

- The current hospital schedule scores 71 on the 14-point health check. High float, negative float, missed activities and BEI fail. This is realistic and useful for teaching, but the UI should present it as a finding.
- Some health limits come from general knowledge, not a source I could open: 90% finish-to-start links, 44-day float and duration, 5% hard constraints, 600-day path test. They can be changed in HEALTH_LIMITS.
- Several trades peak above their crew limit in early 2027 (for example electrical at 41 of 34). recover-10 lists these as information and grades only the finishing trades on crew limits.
- Costs, crew limits and people-per-area limits in the scenarios are project rules made up for this story, not industry statistics.
- Float is counted on each activity's own calendar, so the 7-day switchgear activities show -5 while the 5-day work after them shows -3. This is expected, but the UI may need a short explanation.

## Requested from others

- src/manifest.js points to ./apps/schedule/app.js, which did not exist when I last looked. The schedule UI engineer needs to create it.
- The UI must draw and schedule viewProject(state), not state.project, so that chosen measures and the fragnet show.
- UI engineers: debounce check() for recover-10, tia-co41 and switchgear-late. They took 13 to 20 ms on this machine and will be slower on a phone.
- A browser play test of the schedule app once its UI exists.
