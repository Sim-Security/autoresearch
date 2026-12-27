# field

The Field office app is complete: nine sheets, ten playable tasks, all scored.

- Daily log: weather, manpower, gate, events and photos, then a claim meeting 14 months later that tests what was written.
- Hook, hoist and gate: crane day board (tower crane, hoist and mobile crane lanes, gust limits, pour at 05:00, trades push back) and a three-day delivery calendar.
- Site logistics plan: drag nine items, about 15 rules, redline clouds, two looks before it is final.
- Three-week look-ahead: 12 logic errors to fix, then a constraint log. Canadian and US calendars differ.
- Manpower board with a morning huddle.
- Lift drawing and floor layout check: one error on paper, one on the floor.
- Pour 14: volume take-off, pump reach, truck cycle simulation, sign-offs, crew, then a live pour with three events.
- Protection register and damage report.
- Progress photos rendered from the live 3D site at six fixed stations.

Layouts exist for portrait, landscape and desktop. This pass fixed clipped labels, small text on the logistics plan, a dialog drawn under the footer in landscape, and desktop alignment.

## API

App id: 'field'. Open a task with sim.ui.apps.open('field', { task: '<id>' }) or a sheet with { view: '<id>' }.
Task ids: daily-log, crane-day, deliveries, laydown, lookahead, trade-day, layout-check, pour-plan, protection, photo-record.
View ids: log, crane, laydown, lookahead, manpower, layout, pour, protect, photos.
Event: app:task, emitted through sim.ui.apps.completeTask('field', task, score, detail).
State: apps.field.score.<taskId> holds best scores; apps.field.log, crane, deliv, site and look hold work in progress. Reads role and settings.region.
Exports: field.js TASKS; field_crane.js checkCrane, scoreCrane, checkDeliveries, GOOD_DAY; field_laydown.js checkSite, scoreSite, GOOD_SITE, START, ITEMS; field_lookahead.js checkLook, manpower, GOOD_CA, START; field_manpower.js scoreTrades; field_layout.js STRINGS, closes, LINES, liftSvg; field_pour.js simPour, volume, HOLD_POINTS; field_log.js scoreLog, logDoc; field_protect.js STATIONS, capture(sim, station, w, h).

## Known issues

- Taking a progress photo on a floor the player has not visited builds that floor on the spot, so the button shows 'Shooting' while the screen freezes. It took 6 to 26 seconds per indoor station here, with software rendering on a heavily loaded machine. Phone time is unmeasured.
- Small labels inside some drawings, such as opening sizes on the lift drawing in landscape, are under 13 px. The automated text-size check skips SVG text.
- The daily log shows 201 people on site on 6 October, while the project bible gives an average of 214. This is deliberate: one crew did not show up that day.

## Requested from others

- Score system: this app already calls sim.score.kpi once on each task's first completion and on conversation choices. If the score system also awards KPI on app:task for app 'field', points will be counted twice.
- Audio: the app plays sound names 'success', 'fail' and 'camera' through sim.audio.play when present. src/systems did not exist when I last looked, so none of these were heard.
- Level 6 zone: the lift drawing and the 210 m3 pour volume assume a loading bay leave-out at x 49.5 to 54.5, z 5 to 13.4. Please keep the 3D deck consistent with that.
- Pump position: the pour sheet puts the pump at x 44, z 43, while SITE.pump in config is x 40. Align them if the pump is modelled.
