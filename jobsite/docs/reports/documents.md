# documents

The RFIs and Submittals apps are finished, and all eight tasks play through to a scored result.

RFIs: 18-item log with status, ball in court, age, cost and schedule flags, a drawn attachment each and full threads. The log changes with play: 0412 gets answered, 0414 closes, and your own 0419 appears. Tasks: write RFI-0419, triage eight questions, chase RFI-0412 (with a to-scale duct section to solve), distribute RFI-0414.

Submittals: 23-item register with submit-by dates worked back from the site date, long-lead chart and drawn review stamps. Tasks: find five mistakes on a zoomable door shop drawing, order eight submittals by date, sort eight mock-up room tags, close out.

Late in the work I aligned both apps with drawings.js: sheet numbers, four-digit rooms, wall types, door widths and hands, letter-first columns, and the 900 x 450 duct. I also fixed a stray "false" under the wide-screen log and app badges that disagreed with the "our move" count.

## API

Apps: 'rfi' (order 22) and 'submittals' (order 23), group 'docs'.
RFI tasks: 'chase', 'write-rfi', 'triage', 'distribute'. Params: {task}, {rfi:'0412'} or {id}, {tab:'log'|'tasks'|'guide'}.
Submittal tasks: 'review-shop', 'register', 'mockup', 'closeout'. Params: {task}, {item:'08 11 13-02'} or {id}, {tab:'reg'|'long'|'stamps'|'tasks'}.
State: apps.rfi.tasks.<id>.best, apps.rfi.draft419, apps.submittals.tasks.<id>.best.
rfi.js exports: TODAY, addDays, daysBetween, workdays, fmt, PEOPLE, g, docKit, DUCTS, DRAIN_INVERT, SERVICE_LIMIT, ductFit, plenum, lintQuestion, gradeWrite, RFI_LOG, RFI_TASKS.
submittals.js exports: releaseBy, submitBy, stampSvg, lateness, ORDER_IDS, inversions, SHOP, ATTIC, REGISTER, SUBMITTAL_TASKS.
submittals.js imports from rfi.js, so load both.

## Known issues

- Spec section 13 49 23 (RF shielding) is from my own knowledge; a web search did not confirm it. Sections 10 25 13, 11 76 00 and 12 35 70 were confirmed.
- rfi.js adds the icons 'rfi', 'stamp' and 'pencil' to the shared ICONS object at runtime if they are missing. icons.js itself was not edited.
- I ran read-only git status and git log near the start, before I had taken in the no-git rule. Nothing was changed or committed.

## Requested from others

- Home app owner: src/apps/home.js is in the manifest but not on disk, so the RFI and Submittals tiles, icons and badges have not been seen there.
- World props owner: src/world/props_interior.js cites sheet M-204; the drawing set and these apps use M-104 for Level 4 ductwork. World props also write rooms as 4-120 and 2-114, where the drawings use 4120 and 2114.
- BIM owner: bim_l4_model.js has the Level 4 main as 1000 x 400. Drawings.js, the world wall drawing and RFI-0412 say 900 x 450. Pick one size, or explain the difference in the text.
- Field app owner: field_lookahead.js and field_manpower.js say the RFI-0412 answer comes Friday 9 October. Here a good chase gets it Thursday 8 October and a poor one Tuesday 13 October. State key: apps.rfi.tasks.chase.best.
- Drawings owner: these apps cite sheets that are not in the drawings index, including G-003, A-101, A-102, A-441, A-451, A-531, A-532, S-001, S-105, P-103, P-531, E-531 and FP-105. Either add them or treat the index as partial.
