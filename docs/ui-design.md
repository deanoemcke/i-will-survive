# Interface design

## Main screen
- Today's net position in small type, above a large chart.
- The chart stacks grouped asset areas above zero and debt areas below, with a net line. Tapping a group in the legend under the chart splits it into its items (tapping the chart itself picks a date).
- Ranges of 1, 5, 10 (default) and 30 years. A "today's dollars" switch, on by default.
- Dragging along the chart picks a date. The whole screen then shows that date, clearly labelled as projected, until "Today" is tapped.
- Markers on the time axis for debt payoffs and planned events. Running out of cash gets a red band and a header warning.
- Below the chart: assets, debts, and one surplus line that opens a few broad income and expense entries (no categories).
- Editing always changes today's values. Future changes are events.
- Each section has a "+" to add an item; tapping an item edits it.

## Scenarios
- Any number can become a slider. A new scenario starts with interest rate and extra repayment.
- A scenario is saved explicitly and stores only its differences from Current, including events such as selling the house.
- The selected scenario is compared with Current, drawn as a dashed line.
- The monthly surplus goes to one destination, changeable per scenario. Once that debt is paid off, it goes to cash.

## First launch
A short guided setup (cash, home and mortgage, other debts, money in and out). Every step can be skipped, and the chart draws as you answer.

## Look
Dark and calm: near-black background, muted area colours, one bright net line. Red is reserved for trouble.
