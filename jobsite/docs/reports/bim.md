# bim

The 'bim' app (Model & clash) is finished, with all six tasks playable start to finish.

- **Model:** 103 editable elements for the Level 4 north corridor and rooms 4-05 and 4-06, by trade, with sizes, wrap, slope and access zones.
- **Clash engine:** geometric tests for hard, 25 mm clearance and access clashes, with tolerance, noise rules, grouping, status, assigned trade and thumbnails.
- **Views and tools:** 3D orbit, live section drawing, plan, walk, section box, isolate, x-ray and measure. Elements can be dragged, nudged, slid clear of higher trades, or offset, with undo.
- **Tasks:** first-run, corridor-l4, clearance, sleeves, signoff and field-vs-model. Wrong moves create new clashes, cost money or lose a signature, and feedback explains why.
- **On site:** sim.bim.overlay(on) draws the design model over the real Level 4 at world coordinates.
- **Knowledge:** 3 topics, 5 quizzes and 8 glossary terms.

The L4 zone builder can build the installed version from src/apps/bim_l4_model.js. FIELD_LOW gives the supply duct stretch that hangs 90 mm low.

## API

App id: 'bim'. Open a task directly with sim.ui.apps.open('bim', { task: 'corridor-l4' }).
Task ids: first-run, corridor-l4, clearance, sleeves, signoff, field-vs-model. Completion emits app:task { app: 'bim', task, score, detail: { best } }.
sim.bim: overlay(on), on, goto() (closes the app and moves the player to the L4 corridor), model. Emits bim:overlay { on }.
Topics: process-clash-resolution, doc-clash-report, doc-sleeve-drawing. Quizzes: q-bim-1 to q-bim-5.
bim_l4_model.js exports: MODEL (default), ELEMENTS, byId, SYSTEMS, ROOMS, CORRIDOR, FLOOR, SOFFIT, CEILING, LIGHT_X, HEAD_X, FIELD_LOW, aff, yOf, drainAff.
bim_clash.js exports: runClash, groupClashes, preEdits, solids, points, between, neighbours, slideClear, rank.
State keys: apps.bim.tasks.<id>, apps.bim.edits, apps.bim.status.

## Known issues

- Tested only in headless Chromium with software rendering. Not tried on a real phone, and two-finger pinch and pan are not covered by the scripts.
- If a phone refuses a second WebGL context, the app is written to fall back to the section view. That path has not been tested.
- Dollar amounts and durations are invented for this job to feel believable. They are not sourced figures.
- The electrical clearance wording (CEC Rule 2-308, NEC 110.26) comes from secondary sources found by web search, not the code books. The app tells players to check the project spec.
- The clash report and sign-off sheet carry a fixed date of 6 Oct 2026 and do not follow the game clock.

## Requested from others

- L4 zone builder: build the installed ceiling from src/apps/bim_l4_model.js, applying FIELD_LOW (supply duct SA-1, x 18 to 30, 90 mm low) so the overlay and the field-vs-model task match what the player sees.
- Knowledge owner: my topic 'process-clash-resolution' links to 'role-vdc'. I did not check that this id exists; add it or tell me the right one.
- Integration: test the overlay with the finished L4 zone loaded. I have only seen it over the bare structure.
