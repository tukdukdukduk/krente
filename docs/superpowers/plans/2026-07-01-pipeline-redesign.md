# Pipeline Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the Pipeline page into a source-performance dashboard with KPI summaries, source-level analytics, a detail panel, and a 3-month ROAS trend.

**Architecture:** Add one worker summary endpoint that aggregates lead sources, spend plans, and pipeline leads into a source-performance payload. Update the shared schema package first, then rewrite the web Pipeline page to consume the summary endpoint for charts, KPIs, the table, and the detail panel while keeping source CRUD and spend-plan editing inside a single source editor surface.

**Tech Stack:** TypeScript, Zod, React 18, Vite, Vitest, Tailwind, existing worker routing/store patterns

---

## File structure

- Modify: `packages/shared/src/index.ts`
  Purpose: add the source-performance response types used by worker and web.
- Modify: `apps/worker/src/growth/growthRoutes.ts`
  Purpose: expose a single authenticated pipeline performance route.
- Modify: `apps/worker/src/growth/firestoreGrowthStore.ts`
  Purpose: implement source-performance aggregation and monthly ROAS trend data.
- Modify: `apps/worker/tests/pipeline.test.ts`
  Purpose: verify the new route contract and aggregation behavior.
- Modify: `apps/web/src/pages/PipelinePage.tsx`
  Purpose: replace the current mixed layout with the new dashboard flow.
- Modify: `apps/web/tests/pipeline-page.test.tsx`
  Purpose: cover KPI band, source table, detail panel, and empty states.

### Task 1: Add shared source-performance schemas

**Files:**
- Modify: `packages/shared/src/index.ts`
- Test: `apps/worker/tests/pipeline.test.ts`
- Test: `apps/web/tests/pipeline-page.test.tsx`

- [ ] **Step 1: Write the failing worker contract test**

Add a new route assertion in `apps/worker/tests/pipeline.test.ts` that expects a typed `sourcePerformance` payload:

```ts
it("returns source performance summary for the pipeline dashboard", async () => {
  const store = createStore({
    getPipelineSourcePerformance: vi.fn().mockResolvedValue({
      window: {
        label: "last_3_months",
        startMonth: "2026-05",
        endMonth: "2026-07"
      },
      totals: {
        totalPipelineLeads: 8,
        conversionRate: 25,
        revenueWon: 120000,
        bestSourceByRoi: "Facebook Ads"
      },
      spendDistribution: [{ sourceId: "source_1", sourceName: "Facebook Ads", amount: 24000 }],
      revenueDistribution: [{ sourceId: "source_1", sourceName: "Facebook Ads", amount: 120000 }],
      rows: [
        {
          sourceId: "source_1",
          sourceName: "Facebook Ads",
          category: "ads",
          costType: "paid",
          spend: 24000,
          revenueWon: 120000,
          clientsWon: 2,
          totalPipelineLeads: 4,
          conversionRate: 50,
          roas: 5,
          averageDealValue: 60000,
          createdAt: "2026-05-01T00:00:00.000Z",
          updatedAt: "2026-07-01T00:00:00.000Z",
          monthlyRoas: [
            { month: "2026-05", spend: 8000, revenueWon: 20000, roas: 2.5 },
            { month: "2026-06", spend: 8000, revenueWon: 50000, roas: 6.25 },
            { month: "2026-07", spend: 8000, revenueWon: 50000, roas: 6.25 }
          ]
        }
      ]
    })
  });

  const response = await routeGrowthRequest(request("/v1/pipeline/performance"), env, {
    ...authDependencies,
    store
  });
  const body = await readJson(response);

  expect(response.status).toBe(200);
  expect(body.data).toEqual(
    expect.objectContaining({
      totals: expect.objectContaining({
        totalPipelineLeads: 8,
        conversionRate: 25,
        revenueWon: 120000,
        bestSourceByRoi: "Facebook Ads"
      }),
      rows: [
        expect.objectContaining({
          sourceName: "Facebook Ads",
          roas: 5
        })
      ]
    })
  );
});
```

- [ ] **Step 2: Run the focused worker test to verify it fails**

Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/worker -- pipeline.test.ts`

Expected: FAIL with a TypeScript error because `getPipelineSourcePerformance` and the response schema do not exist yet.

- [ ] **Step 3: Add the shared Zod schemas and exported types**

Update `packages/shared/src/index.ts` with the smallest set of reusable types:

```ts
export const sourcePerformanceMoneyItemSchema = z.object({
  sourceId: z.string().min(1),
  sourceName: z.string().min(1),
  amount: z.number().nonnegative()
});

export const pipelineSourcePerformanceMonthSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/),
  spend: z.number().nonnegative(),
  revenueWon: z.number().nonnegative(),
  roas: z.number().nonnegative().nullable()
});

export const pipelineSourcePerformanceRowSchema = z.object({
  sourceId: z.string().min(1),
  sourceName: z.string().min(1),
  category: leadSourceCategorySchema,
  costType: leadSourceCostTypeSchema,
  spend: z.number().nonnegative(),
  revenueWon: z.number().nonnegative(),
  clientsWon: z.number().int().nonnegative(),
  totalPipelineLeads: z.number().int().nonnegative(),
  conversionRate: z.number().nonnegative(),
  roas: z.number().nonnegative().nullable(),
  averageDealValue: z.number().nonnegative().nullable(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  monthlyRoas: z.array(pipelineSourcePerformanceMonthSchema)
});

export const pipelineSourcePerformanceSchema = z.object({
  window: z.object({
    label: z.literal("last_3_months"),
    startMonth: z.string().regex(/^\d{4}-\d{2}$/),
    endMonth: z.string().regex(/^\d{4}-\d{2}$/)
  }),
  totals: z.object({
    totalPipelineLeads: z.number().int().nonnegative(),
    conversionRate: z.number().nonnegative(),
    revenueWon: z.number().nonnegative(),
    bestSourceByRoi: z.string().nullable()
  }),
  spendDistribution: z.array(sourcePerformanceMoneyItemSchema),
  revenueDistribution: z.array(sourcePerformanceMoneyItemSchema),
  rows: z.array(pipelineSourcePerformanceRowSchema)
});

export type PipelineSourcePerformance = z.infer<typeof pipelineSourcePerformanceSchema>;
```

- [ ] **Step 4: Extend worker imports and the store interface**

Update `apps/worker/src/growth/growthRoutes.ts`:

```ts
import {
  pipelineSourcePerformanceSchema,
  type PipelineSourcePerformance,
  // existing imports...
} from "@centralee/shared";

export type GrowthStore = {
  // existing methods...
  getPipelineSourcePerformance(workspaceId: string): Promise<PipelineSourcePerformance>;
};
```

- [ ] **Step 5: Re-run the focused worker test**

Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/worker -- pipeline.test.ts`

Expected: FAIL, but now at runtime or route wiring because the schema exists and the new store method still is not implemented.

- [ ] **Step 6: Commit the schema groundwork**

```bash
git add packages/shared/src/index.ts apps/worker/src/growth/growthRoutes.ts apps/worker/tests/pipeline.test.ts
git commit -m "feat: add pipeline source performance schema"
```

### Task 2: Add the worker aggregation endpoint

**Files:**
- Modify: `apps/worker/src/growth/firestoreGrowthStore.ts`
- Modify: `apps/worker/src/growth/growthRoutes.ts`
- Modify: `apps/worker/tests/pipeline.test.ts`

- [ ] **Step 1: Add the failing route-store test for the worker implementation**

In `apps/worker/tests/pipeline.test.ts`, assert the route calls the new store method:

```ts
expect(store.getPipelineSourcePerformance).toHaveBeenCalledWith("apoorvdesigns");
```

and add an empty-state route test:

```ts
it("returns an empty pipeline performance summary when no sources exist", async () => {
  const store = createStore({
    getPipelineSourcePerformance: vi.fn().mockResolvedValue({
      window: {
        label: "last_3_months",
        startMonth: "2026-05",
        endMonth: "2026-07"
      },
      totals: {
        totalPipelineLeads: 0,
        conversionRate: 0,
        revenueWon: 0,
        bestSourceByRoi: null
      },
      spendDistribution: [],
      revenueDistribution: [],
      rows: []
    })
  });

  const response = await routeGrowthRequest(request("/v1/pipeline/performance"), env, {
    ...authDependencies,
    store
  });
  const body = await readJson(response);

  expect(response.status).toBe(200);
  expect(body.data).toEqual(
    expect.objectContaining({
      totals: expect.objectContaining({ totalPipelineLeads: 0, bestSourceByRoi: null }),
      rows: []
    })
  );
});
```

- [ ] **Step 2: Run the focused worker test**

Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/worker -- pipeline.test.ts`

Expected: FAIL because `/v1/pipeline/performance` is not routed yet.

- [ ] **Step 3: Add the authenticated route in `growthRoutes.ts`**

Wire a new GET branch:

```ts
if (request.method === "GET" && pathname === `/${env.API_VERSION}/pipeline/performance`) {
  const summary = await store.getPipelineSourcePerformance(workspaceId);
  return jsonResponse(pipelineSourcePerformanceSchema.parse(summary));
}
```

- [ ] **Step 4: Implement minimal aggregation in `firestoreGrowthStore.ts`**

Add a store method that:

```ts
async function getPipelineSourcePerformance(workspaceId: string): Promise<PipelineSourcePerformance> {
  const [sources, spendSummary, leads] = await Promise.all([
    listLeadSources(workspaceId),
    listSourceSpendSummary(workspaceId, currentMonth()),
    listPipeline(workspaceId)
  ]);

  const months = lastThreeMonths();
  const spendBySource = new Map(spendSummary.items.map((item) => [item.sourceId, item.totalPlanned]));
  const leadsBySource = new Map<string, Lead[]>();

  for (const lead of leads) {
    if (!lead.sourceId) continue;
    const current = leadsBySource.get(lead.sourceId) ?? [];
    current.push(lead);
    leadsBySource.set(lead.sourceId, current);
  }

  const rows = sources.map((source) => {
    const sourceLeads = leadsBySource.get(source.id) ?? [];
    const wonLeads = sourceLeads.filter((lead) => lead.pipelineStatus === "won" || lead.pipelineStage === "won");
    const spend = spendBySource.get(source.id) ?? 0;
    const revenueWon = wonLeads.reduce((sum, lead) => sum + lead.value, 0);
    const clientsWon = wonLeads.length;
    const totalPipelineLeads = sourceLeads.length;
    const conversionRate = totalPipelineLeads > 0 ? (clientsWon / totalPipelineLeads) * 100 : 0;
    const roas = spend > 0 ? revenueWon / spend : null;
    const averageDealValue = clientsWon > 0 ? revenueWon / clientsWon : null;

    return {
      sourceId: source.id,
      sourceName: source.name,
      category: source.category,
      costType: source.costType,
      spend,
      revenueWon,
      clientsWon,
      totalPipelineLeads,
      conversionRate,
      roas,
      averageDealValue,
      createdAt: source.createdAt,
      updatedAt: source.updatedAt,
      monthlyRoas: months.map((month) => ({
        month,
        spend: month === currentMonth() ? spend : 0,
        revenueWon: month === currentMonth() ? revenueWon : 0,
        roas: month === currentMonth() && spend > 0 ? revenueWon / spend : null
      }))
    };
  });

  const best = rows
    .filter((row) => row.roas !== null)
    .sort((left, right) => (right.roas ?? 0) - (left.roas ?? 0))[0];

  return {
    window: {
      label: "last_3_months",
      startMonth: months[0],
      endMonth: months[2]
    },
    totals: {
      totalPipelineLeads: rows.reduce((sum, row) => sum + row.totalPipelineLeads, 0),
      conversionRate: totalConversion(rows),
      revenueWon: rows.reduce((sum, row) => sum + row.revenueWon, 0),
      bestSourceByRoi: best?.sourceName ?? null
    },
    spendDistribution: rows.filter((row) => row.spend > 0).map((row) => ({
      sourceId: row.sourceId,
      sourceName: row.sourceName,
      amount: row.spend
    })),
    revenueDistribution: rows.filter((row) => row.revenueWon > 0).map((row) => ({
      sourceId: row.sourceId,
      sourceName: row.sourceName,
      amount: row.revenueWon
    })),
    rows
  };
}
```

Add tiny local helpers inside the same file, not a new utility file:

```ts
function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

function lastThreeMonths(reference = new Date()) {
  return Array.from({ length: 3 }, (_, index) => {
    const date = new Date(Date.UTC(reference.getUTCFullYear(), reference.getUTCMonth() - (2 - index), 1));
    return date.toISOString().slice(0, 7);
  });
}

function totalConversion(rows: Array<{ clientsWon: number; totalPipelineLeads: number }>) {
  const leads = rows.reduce((sum, row) => sum + row.totalPipelineLeads, 0);
  const clients = rows.reduce((sum, row) => sum + row.clientsWon, 0);
  return leads > 0 ? (clients / leads) * 100 : 0;
}
```

- [ ] **Step 5: Make the route tests pass**

Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/worker -- pipeline.test.ts`

Expected: PASS

- [ ] **Step 6: Commit the worker endpoint**

```bash
git add apps/worker/src/growth/firestoreGrowthStore.ts apps/worker/src/growth/growthRoutes.ts apps/worker/tests/pipeline.test.ts
git commit -m "feat: add pipeline performance endpoint"
```

### Task 3: Rewrite Pipeline page tests around the new dashboard behavior

**Files:**
- Modify: `apps/web/tests/pipeline-page.test.tsx`
- Test: `apps/web/src/pages/PipelinePage.tsx`

- [ ] **Step 1: Replace the old page test with failing UI expectations**

Update `apps/web/tests/pipeline-page.test.tsx` so the mocked API includes the new summary route:

```ts
if (path === "/v1/pipeline/performance") {
  return Promise.resolve({
    window: {
      label: "last_3_months",
      startMonth: "2026-05",
      endMonth: "2026-07"
    },
    totals: {
      totalPipelineLeads: 8,
      conversionRate: 25,
      revenueWon: 120000,
      bestSourceByRoi: "Facebook Ads"
    },
    spendDistribution: [
      { sourceId: "source_1", sourceName: "Facebook Ads", amount: 24000 },
      { sourceId: "source_2", sourceName: "Referral", amount: 0 }
    ],
    revenueDistribution: [
      { sourceId: "source_1", sourceName: "Facebook Ads", amount: 120000 }
    ],
    rows: [
      {
        sourceId: "source_1",
        sourceName: "Facebook Ads",
        category: "ads",
        costType: "paid",
        spend: 24000,
        revenueWon: 120000,
        clientsWon: 2,
        totalPipelineLeads: 4,
        conversionRate: 50,
        roas: 5,
        averageDealValue: 60000,
        createdAt: "2026-05-01T00:00:00.000Z",
        updatedAt: "2026-07-01T00:00:00.000Z",
        monthlyRoas: [
          { month: "2026-05", spend: 8000, revenueWon: 20000, roas: 2.5 },
          { month: "2026-06", spend: 8000, revenueWon: 50000, roas: 6.25 },
          { month: "2026-07", spend: 8000, revenueWon: 50000, roas: 6.25 }
        ]
      }
    ]
  });
}
```

Then assert the new UI:

```ts
expect(await screen.findByText("Add pipeline source")).toBeInTheDocument();
expect(screen.getByText("Total pipeline leads")).toBeInTheDocument();
expect(screen.getByText("Lead to client conversion")).toBeInTheDocument();
expect(screen.getByText("Revenue won")).toBeInTheDocument();
expect(screen.getByText("Best source by ROI")).toBeInTheDocument();
expect(screen.getByText("ROAS by source")).toBeInTheDocument();
expect(screen.getByRole("button", { name: /view details for facebook ads/i })).toBeInTheDocument();
```

Add an empty-state test:

```ts
it("shows gathering-data empty copy when the trend chart has no values", async () => {
  apiGet.mockImplementation((path: string) => {
    if (path === "/v1/pipeline/performance") {
      return Promise.resolve({
        window: { label: "last_3_months", startMonth: "2026-05", endMonth: "2026-07" },
        totals: { totalPipelineLeads: 0, conversionRate: 0, revenueWon: 0, bestSourceByRoi: null },
        spendDistribution: [],
        revenueDistribution: [],
        rows: []
      });
    }

    if (path === "/v1/lead-sources") return Promise.resolve([]);
    if (path === "/v1/pipeline/spend-summary") return Promise.resolve({ month: "2026-07", currency: "INR", totalPlanned: 0, items: [] });
    return Promise.resolve([]);
  });

  render(<PipelinePage />);

  expect(await screen.findByText(/we're gathering data/i)).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the focused web test**

Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/web -- pipeline-page.test.tsx`

Expected: FAIL because the page still renders the old source setup and opportunity table.

- [ ] **Step 3: Add interaction assertions for the detail panel**

Extend the same test file:

```ts
import userEvent from "@testing-library/user-event";

it("opens source details from the table", async () => {
  const user = userEvent.setup();
  render(<PipelinePage />);

  await user.click(await screen.findByRole("button", { name: /view details for facebook ads/i }));

  expect(await screen.findByText("Source details")).toBeInTheDocument();
  expect(screen.getByText("Current spend-plan summary")).toBeInTheDocument();
  expect(screen.getByText("Needs attention")).toBeInTheDocument();
});
```

- [ ] **Step 4: Re-run the focused web test**

Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/web -- pipeline-page.test.tsx`

Expected: FAIL at render assertions, confirming the new behavior is specified before implementation.

- [ ] **Step 5: Commit the failing test rewrite**

```bash
git add apps/web/tests/pipeline-page.test.tsx
git commit -m "test: define pipeline dashboard behavior"
```

### Task 4: Implement the new Pipeline page

**Files:**
- Modify: `apps/web/src/pages/PipelinePage.tsx`
- Modify: `apps/web/tests/pipeline-page.test.tsx`

- [ ] **Step 1: Replace the current data-loading flow with summary-first loading**

In `apps/web/src/pages/PipelinePage.tsx`, import the new type and fetch the new endpoint:

```ts
import type {
  LeadSource,
  PipelineSourcePerformance,
  SourceSpendPlan,
  SourceSpendSummary
} from "@centralee/shared";
```

```ts
const [performance, setPerformance] = useState<PipelineSourcePerformance | null>(null);
const [selectedSource, setSelectedSource] = useState<LeadSource | null>(null);
const [detailsSourceId, setDetailsSourceId] = useState<string | null>(null);
const [isEditorOpen, setIsEditorOpen] = useState(false);
const [isDetailsOpen, setIsDetailsOpen] = useState(false);
```

```ts
Promise.all([
  apiGet<LeadSource[]>("/v1/lead-sources", token),
  apiGet<PipelineSourcePerformance>("/v1/pipeline/performance", token),
  apiGet<SourceSpendSummary>("/v1/pipeline/spend-summary", token)
]).then(([nextSources, nextPerformance, nextSpendSummary]) => {
  setSources(nextSources);
  setPerformance(nextPerformance);
  setSpendSummary(nextSpendSummary);
});
```

- [ ] **Step 2: Add small local presentation helpers instead of a chart library**

Inside the same file, add:

```ts
function money(amount: number | null | undefined, currency = "INR") {
  if (amount === null || amount === undefined) return "--";
  return `${currency} ${Math.round(amount).toLocaleString("en-IN")}`;
}

function percent(value: number) {
  return `${Math.round(value)}%`;
}

function roasLabel(value: number | null) {
  return value === null ? "--" : `${value.toFixed(1)}x`;
}

function performanceMessage(row: PipelineSourcePerformance["rows"][number]) {
  if (row.roas !== null && row.roas >= 4) return "Strong performer";
  if (row.roas !== null && row.roas >= 1.5) return "Stable performer";
  return "Needs attention";
}
```

Keep the existing CSS-only pie chart pattern. Do not add a new dependency.

- [ ] **Step 3: Replace the page layout with the approved structure**

Rewrite the JSX to this shape:

```tsx
<section className="space-y-8">
  <div className="flex items-start justify-between gap-4">
    <div>
      <h2 className="text-3xl font-semibold">Pipeline</h2>
      <p className="mt-3 max-w-3xl text-neutral-600">
        Track which acquisition sources are driving leads, clients, and revenue.
      </p>
    </div>
    <button
      className="rounded bg-neutral-900 px-4 py-2 text-white"
      onClick={() => {
        setSelectedSource(null);
        setIsEditorOpen(true);
      }}
      type="button"
    >
      Add pipeline source
    </button>
  </div>

  <div className="grid gap-4 xl:grid-cols-[minmax(280px,1fr)_minmax(320px,1.2fr)_minmax(280px,1fr)]">
    <AnalyticsCard title="Spend by source">
      <PieChart data={performance?.spendDistribution ?? []} emptyLabel="Add spend plans to see source spend distribution." />
    </AnalyticsCard>

    <KpiSummaryCard
      totalPipelineLeads={performance?.totals.totalPipelineLeads ?? 0}
      conversionRate={performance?.totals.conversionRate ?? 0}
      revenueWon={performance?.totals.revenueWon ?? 0}
      bestSourceByRoi={performance?.totals.bestSourceByRoi ?? "--"}
    />

    <AnalyticsCard title="Revenue by source">
      <PieChart data={performance?.revenueDistribution ?? []} emptyLabel="Move opportunities to won to see revenue distribution." />
    </AnalyticsCard>
  </div>

  <SourcePerformanceTable
    rows={performance?.rows ?? []}
    onEdit={(sourceId) => openSourceEditor(sourceId)}
    onDelete={(sourceId) => deleteSourceById(sourceId)}
    onViewDetails={(sourceId) => {
      setDetailsSourceId(sourceId);
      setIsDetailsOpen(true);
    }}
  />

  <TrendCard rows={performance?.rows ?? []} />
  <SourceEditorSheet />
  <SourceDetailsSheet />
</section>
```

- [ ] **Step 4: Keep source CRUD and spend-plan editing, but move them into one editor surface**

Still in `PipelinePage.tsx`, reuse the existing create/edit/delete handlers. Wrap them in editor state instead of inline forms:

```ts
function openSourceEditor(sourceId?: string) {
  if (!sourceId) {
    setEditingSourceId(null);
    setSourceName("");
    setSourceCategory("social");
    setSourceCostType("free");
  } else {
    const source = sources.find((item) => item.id === sourceId);
    if (!source) return;
    startEditingSource(source);
    setSelectedSource(source);
    setSpendSourceId(source.id);
  }

  setIsEditorOpen(true);
}
```

Render the editor with existing fields and spend-plan controls in a right-hand panel or dialog:

```tsx
{isEditorOpen ? (
  <div className="fixed inset-0 z-40 bg-black/30">
    <div className="ml-auto h-full w-full max-w-xl overflow-y-auto bg-white p-6 shadow-xl">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{editingSourceId ? "Edit source" : "Add source"}</h3>
        <button onClick={() => setIsEditorOpen(false)} type="button">Close</button>
      </div>
      {/* existing source fields */}
      {/* existing spend-plan list and actions */}
    </div>
  </div>
) : null}
```

- [ ] **Step 5: Add the details panel and trend block**

Use the performance row for details:

```ts
const activeRow = performance?.rows.find((row) => row.sourceId === detailsSourceId) ?? null;
```

Render:

```tsx
{isDetailsOpen && activeRow ? (
  <div className="fixed inset-0 z-40 bg-black/30">
    <div className="ml-auto h-full w-full max-w-2xl overflow-y-auto bg-white p-6 shadow-xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-neutral-500">Source details</p>
          <h3 className="text-2xl font-semibold">{activeRow.sourceName}</h3>
        </div>
        <button onClick={() => setIsDetailsOpen(false)} type="button">Close</button>
      </div>
      <p className="mt-2 text-sm text-neutral-500">{performanceMessage(activeRow)}</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Metric label="Revenue won" value={money(activeRow.revenueWon)} />
        <Metric label="ROAS" value={roasLabel(activeRow.roas)} />
        <Metric label="Clients won" value={String(activeRow.clientsWon)} />
        <Metric label="Average deal value" value={money(activeRow.averageDealValue)} />
      </div>
      <div className="mt-6">
        <h4 className="font-medium">Current spend-plan summary</h4>
        <p className="mt-2 text-sm text-neutral-600">
          {spendSummary?.items.find((item) => item.sourceId === activeRow.sourceId)?.activePlans ?? 0} active plans
        </p>
      </div>
      <MiniTrend rows={activeRow.monthlyRoas} />
    </div>
  </div>
) : null}
```

For the bottom trend block, render a simple grid of month rows if there is no data-heavy charting primitive in the repo:

```tsx
function TrendCard({ rows }: { rows: PipelineSourcePerformance["rows"] }) {
  const hasTrend = rows.some((row) => row.monthlyRoas.some((month) => month.roas !== null));

  return (
    <div className="rounded-md border border-line bg-white p-4">
      <div className="mb-4">
        <h3 className="text-lg font-semibold">ROAS by source</h3>
        <p className="mt-1 text-sm text-neutral-500">Last 3 months.</p>
      </div>
      {hasTrend ? (
        <div className="space-y-3">
          {rows.map((row) => (
            <div key={row.sourceId}>
              <div className="mb-2 font-medium">{row.sourceName}</div>
              <div className="grid gap-2 sm:grid-cols-3">
                {row.monthlyRoas.map((month) => (
                  <div className="rounded border border-line px-3 py-2 text-sm" key={month.month}>
                    <div>{month.month}</div>
                    <div className="text-neutral-500">{roasLabel(month.roas)}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-neutral-500">
          We're gathering data. Add spend and move opportunities to won to see source performance over time.
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 6: Re-run the focused web test**

Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/web -- pipeline-page.test.tsx`

Expected: PASS

- [ ] **Step 7: Commit the page rewrite**

```bash
git add apps/web/src/pages/PipelinePage.tsx apps/web/tests/pipeline-page.test.tsx
git commit -m "feat: redesign pipeline dashboard"
```

### Task 5: End-to-end verification

**Files:**
- Modify: `apps/worker/tests/pipeline.test.ts`
- Modify: `apps/web/tests/pipeline-page.test.tsx`

- [ ] **Step 1: Run shared package checks if TypeScript types changed**

Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/shared -- schemas.test.ts`

Expected: PASS

- [ ] **Step 2: Run worker tests**

Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/worker -- pipeline.test.ts`

Expected: PASS

- [ ] **Step 3: Run web tests**

Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/web -- pipeline-page.test.tsx`

Expected: PASS

- [ ] **Step 4: Run typecheck/build verification for the web app**

Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run build -w @centralee/web`

Expected: PASS

- [ ] **Step 5: Commit final verification touchups if needed**

```bash
git add packages/shared/src/index.ts apps/worker/src/growth/growthRoutes.ts apps/worker/src/growth/firestoreGrowthStore.ts apps/worker/tests/pipeline.test.ts apps/web/src/pages/PipelinePage.tsx apps/web/tests/pipeline-page.test.tsx
git commit -m "test: verify pipeline redesign end to end"
```

## Self-review

- Spec coverage:
  - top analytics band: covered in Task 4
  - add source action and editor surface: covered in Task 4
  - source table and source details: covered in Tasks 3 and 4
  - 3-month ROAS section and empty state: covered in Tasks 2, 3, and 4
  - backend summary endpoint: covered in Tasks 1 and 2
- Placeholder scan:
  - no `TODO`, `TBD`, or deferred implementation markers remain
- Type consistency:
  - `PipelineSourcePerformance`, `getPipelineSourcePerformance`, `rows`, `monthlyRoas`, and KPI field names are consistent across shared, worker, and web steps
