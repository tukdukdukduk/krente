# Pipeline redesign design

## Goal

Redesign the Pipeline page into a source-performance workspace with one clear job:
help a freelancer understand which acquisition sources are producing leads,
clients, and revenue relative to spend.

The current page mixes four different concerns in one vertical flow:

- source setup
- source spend planning
- source analytics
- per-opportunity stage management

That makes the page feel scattered and hides the main workflow. The redesign
reframes the page around acquisition source performance. Deal-stage management
remains supported, but it stops being the page's primary mental model.

## Product decision

On this page, a "pipeline" item represents an acquisition source, not an
individual opportunity.

Examples:

- Instagram ads
- Upwork
- referrals
- cold outbound

Individual leads and opportunities still exist in the product data model. This
page aggregates them by source and presents source-level performance instead of
showing a deal-first table.

## User outcome

After opening the page, the user should be able to answer four questions within
one screen:

1. Where am I spending money?
2. Which sources are producing revenue?
3. Which source is giving me the best return?
4. Which source needs action, editing, or removal?

## Page structure

### Header

- Title: `Pipeline`
- Support copy: this page tracks source performance and ROI across the
  pipeline.
- Primary action on the right: `Add pipeline source`

### Top analytics band

Use a three-card layout.

#### Left card: spend distribution

- Donut or pie chart
- Visualizes spend by source for the active reporting window
- Empty state: explain that spend data appears after source spend plans are
  created

#### Center card: key metrics

Show four compact metrics:

- total pipeline leads
- lead-to-client conversion %
- total revenue won
- best source by ROI

The center card is the summary card and should be visually easiest to scan.

#### Right card: revenue distribution

- Donut or pie chart
- Visualizes won revenue by source for the active reporting window
- Empty state: explain that revenue appears after pipeline opportunities are
  marked won

## Source creation and editing

The current inline source setup form will move behind the primary action.

### Add source interaction

- Clicking `Add pipeline source` opens a sheet or dialog
- The same surface supports both create and edit
- Fields:
  - source name
  - source category
  - cost type
  - default currency
  - default cost

### Spend planning in source editing

Spend plans are still part of the product, but no longer consume the main page.

- Existing spend-plan management moves into the source detail/edit surface
- The create/edit source sheet may expose:
  - current spend plans
  - add spend plan
  - edit spend plan
  - delete spend plan

This keeps spend configuration close to the source instead of splitting the page
into separate setup sections.

## Source table

The main table becomes the page's operational core.

### Columns

- source name
- source type
- money spent
- business won
- clients won
- ROAS
- average deal value
- actions

`Actions` includes edit and delete. The source name cell should also expose a
clear affordance for viewing details.

### Row behavior

- Hover can highlight the row
- Click opens a large detail sheet or side panel
- The detail surface must also work on touch devices

Do not rely on hover-only popups. Hover-only breaks on mobile and makes a large
information surface unstable.

### Empty table state

If no sources exist, the empty state should tell the user to create a source
first. If sources exist but no performance data exists yet, the table should
still render rows with zero-value metrics.

## Source detail panel

The source detail view opens from the table and acts as the deeper inspection
surface.

### Detail content

Show:

- source name, category, cost type
- created date
- updated date
- current spend-plan summary
- total leads from this source
- won leads from this source
- conversion %
- revenue won
- ROAS
- average deal value
- short performance message such as strong / stable / needs attention

### Visual content

If data exists, show a compact trend chart inside the detail panel. If not,
show a plain message that more activity is needed before trends can be shown.

The detail panel should stay informative even without charts.

## Bottom chart

Below the table, add a dedicated trend section:

- Title: `ROAS by source`
- Time range: last 3 months

Use a simple multi-series line or bar chart, whichever is easier to read with
the existing stack. Favor the simpler implementation if both are clear.

### Empty state

If no trend data exists, show:

`We're gathering data. Add spend and move opportunities to won to see source performance over time.`

## Metric definitions

Metrics must be based on current product truth and should not imply accounting
precision the backend does not have yet.

### Total pipeline leads

Count of leads associated with a source that have been promoted into the
pipeline.

### Lead-to-client conversion %

`won leads / total pipeline leads`

This should use won pipeline outcomes, not invoice payment completion.

### Total revenue won

Sum of `lead.value` for leads in pipeline status or stage indicating `won`.

UI copy should use `Revenue won` or `Business won`, not `Money received`,
because the current pipeline model tracks expected/won value more directly than
cash collected from invoices.

### Money spent

Derived from source spend plans for the reporting window.

### Clients won

Count of won leads for the source. If a lead is converted into a client record,
that remains the ideal representation, but the metric should not require the
client conversion to be complete in order to count a won outcome.

### ROAS

`revenue won / money spent`

If spend is zero:

- show a neutral placeholder such as `--`
- do not show infinity

### Average deal value

`revenue won / clients won`

If clients won is zero, show `--`.

### Best source by ROI

The source with the highest ROAS among sources with spend greater than zero.

## Data and backend expectations

The current frontend already loads:

- lead sources
- pipeline opportunities
- spend summary
- per-source spend plans

That is enough to support the redesign conceptually, but the table and chart
will be much cleaner if the frontend receives a source-performance summary
shape instead of recalculating every aggregate ad hoc in the page component.

### Recommended backend addition

Add one focused summary endpoint for pipeline source performance rather than
introducing multiple small endpoints or excessive client-side aggregation.

Suggested response should contain:

- per-source rollups for table rows
- totals for the KPI card
- spend distribution data
- revenue distribution data
- 3-month ROAS trend data per source

This keeps the redesign lean and avoids large amounts of page-local calculation
and duplicate metric logic.

## Interaction and UX rules

- Keep the page task-focused and familiar
- Use standard product UI patterns, not decorative interactions
- Use click-based details, not hover-only disclosure
- Keep motion minimal and state-driven
- Preserve clear empty states and loading states
- Support keyboard interaction for actions and detail opening

## Scope boundaries

This redesign does not change:

- the Leads page intake model
- the underlying meaning of pipeline stages on individual leads
- client conversion behavior for won leads
- accounting-level revenue recognition

This redesign does change:

- page information hierarchy
- primary interaction model
- source management placement
- performance reporting presentation

## Testing

Implementation should cover:

- rendering the new KPI band
- rendering spend and revenue charts
- table rows with computed source metrics
- add source flow through the new sheet/dialog
- edit and delete source actions
- opening and closing the detail panel
- empty-state rendering for charts and table
- trend section rendering with and without data

## Success criteria

The redesign is successful if:

1. The page reads as a source-performance dashboard within a few seconds.
2. A user can add or edit a source without leaving the page.
3. A user can compare source spend, returns, and conversion without scanning
   multiple disconnected sections.
4. The page no longer feels like a stack of unrelated setup blocks.
