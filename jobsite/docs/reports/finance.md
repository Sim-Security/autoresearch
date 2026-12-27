# finance

The Cost & change app (id finance) is finished. It has nine sheets: this month's desk, a 28-line cost report tying to the $186.0M GMP, change log, contingency log, 31 subcontracts, pay application, S-curve with cash flow, procurement log and contract types. All figures come from one ledger, so sheets and tasks agree.

There are seven tasks of five steps each. Each decision gets feedback explaining why, and a debrief shows score, consequences and takeaways. In the forecast task the player finds three misreported lines that turn "$358k under" into $1.68M over; the cost report then shows the corrections in red. Contingency still covers it.

Wording, notice deadlines and payment paperwork switch between Canada and the United States. The app also adds eight knowledge topics and ten glossary terms.

This pass fixed a footer that covered the Close button in dialogs, "-0" in the cost report, charts that painted late and shifted the page, a clipped table on phones, narrow In/Out/Ask buttons and an unsupported statistic. Debriefs now reflect the player's own numbers.

## API

App id: finance.
Tasks: forecast, price-co41, pay-app, backcharge, scope-gap, earned-value, delay-notice.
Sheets: desk, report, changes, contingency, subs, payapp, cashflow, procurement, contracts.
Knowledge topics: cost-forecast, cost-change-pricing, cost-backcharge, cost-progress-claim, cost-bid-levelling, cost-earned-value, contract-delay-notice, contract-types (skipped if the id already exists).
State: apps.finance.tasks[taskId] = {score, best, tries}; apps.finance.sheet.
src/apps/finance_data.js is pure and can be imported: CHANGES, PENDING, CONTINGENCY, SUBCONTRACTS, COST_LINES, PROCUREMENT, EV, CURVE, PAYAPP, CLAIM, BIDS, CO41_PRICE, totals(), line(code), noticeDeadline(region).

## Known issues

- Red revision clouds on neighbouring rows can touch or overlap slightly in dense lists. Cosmetic.
- On a phone, the cost report's All columns view scrolls sideways inside its own frame, with the line name pinned. The page itself does not scroll sideways, and Summary view fits.
- Working screenshots and logs are still in /tmp/claude-0/s/324784461095/scratchpad/fin, outside the repo.

## Requested from others

- src/systems/score.js did not exist when I finished, so scoring is untested. On completion I call sim.ui.apps.completeTask, which emits app:task with detail {title, first, learn, kpi, wrong}. kpi is a suggested change: +3, +1 or -2 on cost, team or schedule. The score system should apply it, probably only when first is true.
- At a score of 60 or more the app also calls sim.score.learn(topicId) if it exists. The score system should not credit detail.learn a second time.
- Missions can open a task with sim.ui.apps.open('finance', {task: id}) or a sheet with {sheet: id}.
- Someone with contract knowledge should check the form numbers before release: CCDC 2, 3, 5B, 14, 30 and AIA A101, A103, A133, A141, C191. They came from my own knowledge, not a lookup. The notice periods (CCDC 2 GC 6.5.4, AIA A201 15.1.3) and CCDC 9A/9B declarations were checked by web search.
