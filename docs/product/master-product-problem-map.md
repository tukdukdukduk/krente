# Centralee Master Product Problem Map

> Working document for the product-mapping session started 12 July 2026.
> This is an execution brief, not a feature wishlist. Product code must not be changed during the mapping session.

## Objective

Map every material problem that prevents Centralee from feeling like a complete operating system for freelancers. Each confirmed item must explain the user impact, desired behavior, priority, dependencies, and acceptance criteria clearly enough to execute without guessing.

## Product promise

Centralee should carry one record cleanly through:

`Lead → Pipeline → Client → Proposal → Contract → Project → Invoice → Payment → Follow-up`

The product succeeds when a freelancer can win, formalize, deliver, and collect payment for work without duplicating data or wondering what to do next.

## Session rules

- Capture before solving.
- Separate confirmed defects from ideas and open questions.
- Prefer workflow truth over decorative polish.
- Record the client-side experience as carefully as the freelancer-side experience.
- Every P0/P1 item needs testable acceptance criteria.
- Do not add a feature unless it strengthens winning work, formalizing it, delivering it, getting paid, or reducing repeated administration.

## Priority definitions

| Priority | Meaning |
|---|---|
| P0 | Blocks a core workflow, risks data/security, or makes the product unusable. |
| P1 | Makes a core workflow incomplete, misleading, or unprofessional. |
| P2 | Creates repeated friction or weakens confidence, but has a workaround. |
| P3 | Polish that improves clarity or delight without changing task completion. |

## Status definitions

| Status | Meaning |
|---|---|
| Confirmed | Observed in the product or agreed during this session. |
| Needs verification | Suspected from code/product behavior; reproduce before execution. |
| Decision needed | Product direction must be agreed before implementation. |
| Ready | Desired behavior and acceptance criteria are complete. |
| Done | Implemented, tested, deployed, and verified in production. |

## Executive problem register

| ID | Area | Problem | Priority | Status |
|---|---|---|---|---|
| PROP-001 | Proposals | PDF and public proposal historically rendered different data models, creating incomplete documents. | P1 | Confirmed; initial fix deployed |
| PROP-002 | Proposals | Signed proposal PDF must always contain the latest client acceptance certificate. | P1 | Confirmed; initial fix deployed, production verification needed |
| PROP-003 | Proposals | Composer did not begin with the commercial engagement model or collect enough working terms. | P1 | Confirmed; initial fix deployed, UX review needed |
| PROP-004 | Proposals | Templates felt generic, over-written, and insufficiently tailored to real freelance services. | P1 | Confirmed; first revision deployed, broader template strategy needed |
| PROP-005 | Proposals | Share, open, PDF, and email actions were too small and difficult to understand. | P1 | Confirmed; initial fix deployed, responsive verification needed |
| PROP-006 | Proposals | Accepted proposals awaiting conversion are visually understated even though they contain the page's most important next action. | P1 | Confirmed; redesign required |
| PROP-007 | Proposals | The template gallery occupies too much vertical space in the middle of the page and pushes active proposal work below the fold. | P1 | Confirmed; redesign required |
| SYS-001 | Whole workflow | Data continuity between workflow stages needs an end-to-end audit; users should not re-enter known information. | P1 | Needs verification |
| SYS-002 | Whole product | “Current” in the feature inventory does not guarantee production-complete behavior. Each module needs truth testing. | P1 | Confirmed |
| SYS-003 | Whole product | Core client-facing documents and portals need consistent identity, dates, status, audit evidence, and mobile behavior. | P1 | Needs verification |
| NOTIF-001 | Notifications and requests | “Manage all requests” links to the dashboard because no complete notification/request center exists. | P1 | Confirmed; product and redesign work required |
| PERF-001 | Navigation and data | Authenticated pages take several seconds to become useful because route code and cached workspace data are not consistently prefetched or reused. | P1 | Confirmed by user; implementation evidence found |
| ONB-001 | Guided tours | First-visit page tours appear 4–5 seconds late instead of within one second, interrupting work after the page has already opened. | P1 | Confirmed by user; timing lifecycle needs correction |
| MUT-001 | Writes and forms | Slow responses allow repeated clicks to submit the same create/update action more than once. | P0 | Confirmed risk; pipeline source creation reproducer identified |
| SYNC-001 | Local-first sync | Writes wait on the cloud before updating local UI; there is no durable browser outbox, idempotent replay, or visible sync state. | P1 | Confirmed architectural gap |
| UX-001 | All interactions | Every meaningful click needs immediate feedback, duplicate-trigger protection, preserved context, and an appropriate optimistic or confirmed result. | P1 | Confirmed product-wide standard required |
| DATA-001 | Forms and APIs | Names, emails, phone numbers, money, dates, and identifiers are validated inconsistently across screens and server schemas. | P1 | Confirmed system-wide gap |
| CRM-001 | Lead lifecycle | Pushing a lead into Pipeline does not create/move it into the Clients area as a prospect relationship. | P1 | Confirmed behavior; lifecycle redesign required |
| CRM-002 | CRM relationships | A converted lead appears twice because CRM renders the linked won-pipeline record and client record as separate relationships. | P0 | Confirmed production defect |
| CLIENT-001 | Clients | Client-row actions are tiny, icon-only, and too low-contrast to identify or use confidently. | P1 | Confirmed production usability/accessibility defect |
| FIN-001 | Revenue truth | CRM and client totals continue using the original lead estimate after a differently priced proposal is accepted. | P0 | Confirmed financial data-integrity defect |
| PROP-008 | Proposal acceptance | Accepting a lead-linked proposal does not automatically activate/link the lead as a client. | P0 | Confirmed workflow defect |
| CONV-001 | Accepted work conversion | Accepted proposal details do not fully propagate into linked project tasks, contract terms, and invoice records. | P0 | Confirmed partial implementation |
| INV-001 | Invoices | The standard invoice creator cannot select an accepted proposal and import its client, pricing lines, and commercial context. | P1 | Confirmed workflow gap |
| PROJ-001 | Projects | Client-linked project creation cannot select the source proposal/contract or generate delivery work from agreed line items. | P1 | Confirmed workflow gap |
| CRM-003 | Client 360 | Selecting a CRM client does not open one complete map of their acquisition, agreements, delivery, invoices, payments, meetings, and next actions. | P1 | Confirmed product requirement |

---

## 1. Positioning, activation, and onboarding

### Questions to answer together

- Who is the first narrow ideal user we are optimizing for?
- What is the first meaningful outcome after signup?
- Does onboarding collect enough business identity for professional documents?
- Should onboarding create sample data, guide a first real record, or remain empty?
- At what moment should users understand the Lead → Paid workflow?

### Confirmed problems

_To be completed during the session._

---

## 2. Dashboard and daily operating view

### Questions to answer together

- What should a freelancer see in the first five seconds?
- Which items genuinely require action today?
- Are metrics real, useful, and traceable to records?
- Does every priority item offer the correct next action?
- Are tasks, reminders, meetings, overdue invoices, and follow-ups unified or fragmented?

### Confirmed problems

_To be completed during the session._

---

## 3. Leads, acquisition, CRM, and pipeline

### Questions to answer together

- Is the distinction between Leads, CRM, Pipeline, and Clients obvious?
- Can a lead be captured quickly with only essential information?
- Are acquisition source, spend, follow-up, loss reason, and value collected at the right time?
- Does conversion preserve every relevant field and activity?
- Is the next follow-up impossible to miss?

### Confirmed problems

#### CRM-001 — Pipeline promotion should establish one prospect client identity

- **Priority:** P1
- **Status:** Confirmed requirement; lifecycle semantics must be implemented consistently
- **User expectation:** When “Push to Pipeline” is selected, the relationship should move into Clients rather than remaining only as a lead/pipeline object.
- **Current behavior:** Promotion only changes the lead's `pipelineStatus` to active and stage to new. A client record is created later only through explicit lead-to-client conversion.
- **Problem:** The product treats Lead, Pipeline, and Client as separate record destinations rather than progressive views of one relationship.
- **Impact:** Users must decide when to duplicate/convert records, client context is unavailable during active selling, and the same person/company can appear differently across modules.
- **Desired lifecycle:**
  1. **Lead:** Raw opportunity not yet being actively pursued.
  2. **Pipeline + prospect client:** “Push to Pipeline” creates or links one client relationship with prospect/lead status and carries all known contact, source, value, notes, and acquisition data.
  3. **Won/converted client:** Winning or explicit conversion activates that same client relationship; it does not create a second identity.
  4. **Lost:** The prospect relationship remains available as history with lost state and reason, but does not count as an active client.
- **Movement versus history:** “Moved” means the user sees the relationship in its current operational destination. The underlying lead event remains in history/audit data so acquisition reporting is not lost.
- **Data rules:**
  - One lead may link to at most one client relationship unless an explicit merge/split workflow exists.
  - Repeated promotion/conversion commands are idempotent and return the existing linked client.
  - Matching by name/email alone must never silently merge unrelated people; linkage uses stable IDs and user-confirmed duplicate resolution.
  - Known fields copy once at linkage, then follow a declared source-of-truth policy so later edits do not diverge silently.
- **Views/counting rules:**
  - Leads default view should focus on raw/not-started opportunities; promoted leads are available through status/history filters rather than appearing as unfinished new leads.
  - Pipeline shows active opportunities regardless of client activation state.
  - Clients distinguishes Prospects from Active clients rather than forcing every pipeline entry into active-revenue metrics.
  - Active-client counts and revenue contribution must exclude prospects until the relationship is won/activated.
- **Acceptance criteria:**
  - Push one lead to Pipeline; exactly one linked prospect appears in Clients and one opportunity appears in Pipeline.
  - CRM still shows only one relationship row with its current stage and combined context.
  - Win/convert the opportunity; the existing prospect becomes active without creating another client.
  - Repeat promotion/conversion rapidly or after timeout; no duplicate client is created.
  - Source attribution, expected value, contact information, notes, projects, proposals, and financial history remain linked.

#### CRM-002 — Collapse linked lead, pipeline, and client records into one CRM relationship

- **Priority:** P0
- **Status:** Confirmed production defect from screenshot and implementation
- **Evidence:** The CRM screen shows the same relationship (`sdfgb`, Facebook, ₹70,000) once as Pipeline/Won and once as Client/Active. The backend CRM summary concatenates all leads with all clients and does not exclude/collapse a lead whose `clientId` points to an existing client.
- **Problem:** CRM counts storage records rather than unique business relationships.
- **Impact:** Relationship totals, tabs, financial values, and user trust are wrong. Expected/outstanding revenue can appear duplicated, and the user cannot tell which row is authoritative.
- **Desired behavior:** CRM returns one canonical relationship per linked client identity, enriched with lead acquisition history, current pipeline stage, client status, linked work, and financial progress.
- **Canonical-row behavior:**
  - Before promotion: kind/state is Lead.
  - During active pursuit: state is Pipeline/Prospect with the current stage.
  - After win/conversion: state is Client/Active, while lead and pipeline stages appear in its history/context rather than separate rows.
  - A relationship may appear under relevant filtered views through facets, but “All” must never render duplicate rows.
- **Metric rules:**
  - `totalRelationships` counts unique canonical relationships, not lead + client documents.
  - Expected value is counted once.
  - Paid/outstanding totals come from the active canonical client/invoice context.
  - Pipeline value excludes already won/activated client value unless explicitly shown as historical won revenue.
- **History rules:** Lead captured, pipeline promoted, stage changed, won, and client activated remain separate timeline events attached to the single relationship.
- **Repair/migration requirement:** Audit existing workspaces for duplicate client records created from the same lead. Automatically collapse display-only duplicates through IDs; require user-reviewed merge tooling where two separate client documents already exist.
- **Acceptance criteria:**
  - The screenshot scenario displays one relationship in “All,” not two.
  - Tabs and counts remain internally consistent: filtering changes the view, not the underlying relationship count unexpectedly.
  - ₹70,000 expected/outstanding value appears once in CRM totals.
  - Direct clients without leads and raw leads without clients still appear correctly.
  - Automated fixtures cover raw lead, promoted prospect, won linked client, lost prospect, direct client, and genuine duplicate-client cases.

#### CRM-003 — Client 360 relationship map and operating workspace

- **Priority:** P1
- **Status:** Confirmed product requirement
- **User requirement:** Selecting any client in CRM should reveal everything connected to that client—lead, proposals, contracts, projects, invoices, payments, meetings, and other relevant activity—in one mapped view.
- **Current limitation:** CRM relationships expose summary values and project names, while activity is primarily a global timeline. There is no complete client-scoped workspace or graph of linked records.
- **Product goal:** Make the client the canonical relationship hub. A freelancer should understand the full history, current commitments, financial position, and next action without visiting multiple pages and manually searching the same name.
- **Entry points:** Clicking a CRM relationship, client-directory row, client name on a linked record, or relevant notification opens the same canonical client workspace by stable `clientId`.
- **Client 360 information architecture:**
  1. **Identity:** Person/company name, contact details, source, owner, status, tags, timezone, and communication preferences.
  2. **Relationship journey:** Lead captured → pipeline stages → won/lost events → client activation, with original values and dates retained.
  3. **Commercial agreements:** Draft/sent/accepted/declined proposals, contracts and signature states, accepted values, revisions, and validity.
  4. **Delivery:** Active/completed/on-hold projects, milestones, deliverables, tasks, deadlines, files/approvals where available, and portal link.
  5. **Financial map:** Estimated, contracted, invoiced, paid, invoice-due, contracted-unbilled, overdue, expenses/acquisition cost, and net relationship value.
  6. **Communication and activity:** Meetings, requests, reminders, emails/events recorded by the product, notes, and status changes in chronological order.
  7. **Next actions:** Contextual actions such as follow up, prepare proposal, complete accepted setup, send contract, create invoice, chase overdue payment, or update project.
- **Map visualization:**
  - Provide a compact lifecycle map showing linked records and their statuses: `Lead → Proposal → Contract → Project → Invoice → Payment`.
  - Branches support multiple engagements for the same client; each accepted proposal is an engagement root with its own contract/project/invoices.
  - Clicking a node opens the actual record; no dead or purely decorative nodes.
  - On mobile or for accessibility, render the same information as an ordered grouped list/timeline rather than requiring a pan-and-zoom canvas.
  - Use explicit labels and connectors; color is supplementary, never the only status signal.
- **Record grouping:**
  - **Relationship** is the client/company identity.
  - **Engagement** is one accepted body of work, normally rooted in an accepted proposal or manual project.
  - **Documents and delivery** belong to an engagement and the client.
  - Multiple proposals/projects/invoices must not appear as duplicate clients.
- **Financial rules:** Follow `FIN-001`; do not duplicate lead estimate, accepted proposal, invoice, and payment values. Show each stage separately with drill-down to source records.
- **Data/API requirement:** A client-summary endpoint/view model should return linked records by IDs, normalized engagement groupings, counts, balances, next actions, and timeline with pagination. Do not join by name/email at render time.
- **Interaction requirements:**
  - Open from cached data immediately, then refresh in the background.
  - Preserve selected client and active section in URL so the view can be shared/reopened.
  - Search/filter by status, engagement, record type, and date where histories are large.
  - Every next action follows `UX-001`, with pending/idempotent behavior.
  - Missing links or orphan records are surfaced for repair rather than silently omitted.
- **Acceptance criteria:**
  - Open a client with a lead, two proposals, one signed contract, two projects, three invoices, partial payments, and a meeting; every linked record appears once under the correct engagement.
  - Totals reconcile with proposal/invoice/payment source records and show contracted, invoiced, paid, due, and unbilled separately.
  - Clicking any mapped item opens the correct canonical record and returning preserves client context.
  - A direct/manual client with no lead still renders correctly.
  - Multiple engagements branch under one client rather than producing duplicate CRM relationships.
  - The view is fully navigable using keyboard/screen reader and remains understandable on mobile without a graphical canvas.

#### CLIENT-001 — Make client actions visible, understandable, and touchable

- **Priority:** P1
- **Status:** Confirmed from production screenshot and implementation
- **Evidence:** The Actions column contains two small icon-only buttons using muted foreground text on a faint muted background. In the supplied view, both icons are barely visible.
- **Problem:** Edit and destructive client actions depend on low-contrast icons, hover color, and browser `title` tooltips.
- **Impact:** Users may not discover the controls, cannot confidently distinguish them, and may trigger the destructive action accidentally. Mobile/touch and low-vision users receive an especially poor experience.
- **Implementation concerns:**
  - Buttons have padding but no explicit minimum 44px target.
  - Icons have no persistent text labels.
  - `title` is not a reliable accessible name or touch explanation.
  - The destructive control says “Delete Client,” while the backend behavior archives the record; the language overstates the consequence and creates uncertainty.
- **Desired behavior:** Client rows should expose one clear primary record action and readable secondary management actions using the same interaction vocabulary as proposals and other record tables.
- **Redesign direction:**
  - Make the client name/row open a proper client detail view as the main action.
  - Provide a visible labeled `Edit` action when space allows.
  - Move infrequent/destructive actions into a labeled `More` menu with `Archive client`, not an always-visible faint trash icon.
  - If inline buttons remain, use persistent AA-compliant contrast, an accessible name, focus ring, and minimum 44px touch target.
  - On narrow screens, convert each row into a readable client record layout with a full-width `Open client` or `Manage` action; never shrink controls until invisible.
  - Keep actions visually distinct from financial figures and prevent the final column from being clipped at intermediate widths.
  - Show pending state and duplicate-action protection during edit/archive operations under slow networks.
- **Acceptance criteria:**
  - A first-time user can identify how to open, edit, and archive a client without hovering.
  - Every action meets WCAG AA contrast and 44px mobile touch-target guidance.
  - Keyboard and screen-reader users receive explicit names such as `Edit sdfgb` and `Archive sdfgb`.
  - Archiving explains the consequence and offers recovery/undo or a documented archived-records destination.
  - Actions remain fully visible at mobile, tablet, laptop, browser zoom 200%, and long client-name/value conditions.
  - Slow-network rapid-click testing produces only one edit/archive mutation and shows immediate progress.

---

## 4. Proposals

### Desired complete workflow

1. Choose one-time project or monthly retainer.
2. Select/import the client or lead.
3. Capture outcome, scope, deliverables, dependencies, exclusions, revisions, communication, dates, validity, cancellation, and commercial terms.
4. Start from a service-appropriate template without generic filler.
5. Preview the exact client-facing proposal before sending.
6. Send by email, copy the link, or open the client view using clear controls.
7. Track sent/viewed/accepted/declined status and follow-up.
8. Record binding acceptance evidence.
9. Export a PDF that matches the accepted proposal and contains its signature certificate.
10. Convert accepted terms into the correct project, contract, and invoice without re-entry.

### Confirmed and candidate problems

#### PROP-001 — One canonical proposal document

- **Priority:** P1
- **Status:** Confirmed; initial fix deployed
- **Problem:** The PDF previously read legacy fields while the public link read the current proposal schema.
- **Impact:** A freelancer could send a complete proposal link but download an almost empty PDF, damaging trust and creating contractual ambiguity.
- **Desired behavior:** Editor, public link, email summary, PDF, and conversion must derive from one stored proposal record.
- **Acceptance criteria:**
  - Every populated proposal field appears in the appropriate public-link and PDF section.
  - No renderer references legacy-only proposal fields.
  - A fixture proposal produces equivalent commercial content in link and PDF views.

#### PROP-002 — Signed PDF evidence

- **Priority:** P1
- **Status:** Confirmed; initial fix deployed, verification needed
- **Problem:** A PDF opened from stale list data may omit acceptance completed through the client link.
- **Impact:** The downloaded evidence copy can appear unsigned after the client has legally accepted.
- **Desired behavior:** PDF preview loads the latest server record and shows signer name, signer email, typed signature, timestamp, proposal reference, and recorded IP.
- **Acceptance criteria:**
  - Sign through the public link, then open PDF without manually refreshing the proposals page.
  - PDF shows the new accepted status and signature certificate.
  - Unsigned proposals never display a fake signature or unverifiable security claim.

#### PROP-003 — Freelancer-grade intake

- **Priority:** P1
- **Status:** Confirmed; first version deployed, decision review needed
- **Problem:** The original composer mainly collected title, client, scope, price, timeline, and payment terms.
- **Impact:** Important assumptions stay in chat or memory and later become scope, revision, availability, or cancellation disputes.
- **Desired behavior:** The composer adapts to one-time versus recurring work and captures only commercially relevant information.
- **Current fields to review:** engagement model, capacity, scope, client responsibilities, revisions, start date, validity, communication cadence, cancellation, timeline, payment terms, discovery Q&A.
- **Open decision:** Which fields must be structured, optional, service-specific, or folded into generated terms?

#### PROP-004 — Template quality and strategy

- **Priority:** P1
- **Status:** Confirmed; first copy revision deployed
- **Problem:** Templates are implementation-heavy presets, not complete sales and delivery frameworks.
- **Impact:** They can read like generic AI copy and may create incorrect assumptions, pricing anchors, or technologies.
- **Desired behavior:** Templates provide a credible structure, questions, exclusions, responsibilities, commercial model, and editable language for a real service category.
- **Template families to decide:**
  - Web/product build
  - Product design
  - Brand identity
  - Mobile product build
  - SEO/content retainer
  - Product/engineering retainer
  - Consulting/advisory
  - Writing/content package
  - Video/creative production
  - Virtual assistance/operations retainer
- **Open decision:** Universal templates versus freelancer-type-specific template library.

#### PROP-005 — Sharing and sending controls

- **Priority:** P1
- **Status:** Confirmed; initial fix deployed, responsive verification needed
- **Problem:** Critical actions were icon-sized, ambiguous, and visually crowded in a table cell.
- **Impact:** Users can miss email sending or choose the wrong action; touch use is especially weak.
- **Desired behavior:** The primary next action is prominent, secondary actions are labeled, destructive/administrative actions remain available without dominating.
- **Acceptance criteria:**
  - Send email, copy link, open link, and PDF are text-labeled and keyboard accessible.
  - Core controls meet a 44px mobile touch target.
  - Sending displays pending, success, and error states.
  - Resending is explicit and does not accidentally duplicate mail.

#### PROP-006 — Make accepted proposals the dominant next-action area

- **Priority:** P1
- **Status:** Confirmed from current production UI; redesign required
- **Evidence:** The “Accepted Proposals Ready for Next Steps” region is a pale, low-emphasis strip with small proposal chips despite representing won work that still needs conversion.
- **Problem:** Accepted proposals awaiting project, contract, or invoice creation do not receive enough hierarchy or urgency.
- **Impact:** A freelancer can overlook the most valuable operational task on the page, leaving won work unformalized and delaying delivery or payment.
- **Desired behavior:** This area should be the first clearly visible operational section after the page heading and should explain exactly what remains incomplete for each accepted proposal.
- **Redesign direction:**
  - Elevate the section above analytics and template discovery when open conversion tasks exist.
  - Use a stronger heading, count, and concise explanation without turning it into a decorative banner.
  - Replace tiny title chips with readable proposal rows showing client, value, acceptance date, and missing next steps.
  - Give each proposal one prominent action such as “Complete setup,” opening the existing conversion choices.
  - Allow dismissal only after conversion tasks are completed, not merely hidden.
  - When no accepted proposals need action, remove the entire region rather than showing an empty container.
- **Acceptance criteria:**
  - A user can identify accepted work requiring setup within five seconds of opening the page.
  - Every item states why it needs attention and what action will resolve it.
  - Primary controls meet 44px touch-target guidance and remain usable on mobile.
  - Completed conversions disappear from the action queue automatically.

#### PROP-007 — Compress template discovery and protect the working area

- **Priority:** P1
- **Status:** Confirmed from current production UI; redesign required
- **Evidence:** Six large template cards occupy two full desktop rows between the page summary and active proposal records.
- **Problem:** Template discovery behaves like primary page content even after a freelancer already has proposals, while the active proposal table is pushed far down the page.
- **Impact:** Returning users must scroll past repeated setup content before reaching the records they came to manage. The page feels like a template marketplace instead of a proposal workspace.
- **Desired behavior:** Templates should be easy to discover when creating a proposal but compact or secondary during everyday proposal management.
- **Redesign direction:**
  - Move template selection into the “Create proposal” flow as its own optional starting step, or place it behind a compact “Browse templates” control.
  - On the main page, show no more than one compact horizontal row or a single collapsed prompt.
  - Prioritize accepted-action items and active proposal records above template discovery.
  - Do not show fixed example prices as dominant card content; prices are starting assumptions and may create the wrong anchor across markets.
  - Filter/recommend templates using the freelancer's service type and selected engagement model instead of showing every category equally.
  - Preserve “Start blank” as a clear option so templates never become mandatory.
- **Preferred information order:**
  1. Page title and create action.
  2. Accepted proposals requiring next steps, when present.
  3. Search, filters, and active proposal records.
  4. Compact template discovery for creating new work.
  5. Analytics or secondary insights.
- **Acceptance criteria:**
  - Active proposals are visible on a typical laptop viewport without scrolling past a six-card gallery.
  - A new user can still find and choose a relevant template within the create flow.
  - A returning user can ignore templates completely and manage records immediately.
  - The compact/mobile layout does not create horizontal overflow or tiny carousel controls.

#### PROP-008 — Proposal acceptance must atomically activate the linked client

- **Priority:** P0
- **Status:** Confirmed workflow defect from implementation
- **Current behavior:** Accepting a proposal marks the proposal accepted, but the linked lead is only moved back to `proposal_sent`/proposal stage. No client is created or activated, and the proposal may remain without a `clientId`.
- **Problem:** A client can legally accept the work while Centralee still treats them as an unconverted lead requiring a separate manual action.
- **Impact:** CRM stage, client directory, project/contract/invoice conversion, notifications, and revenue reporting become inconsistent immediately after the most important sales event.
- **Desired behavior:** Accepting a lead-linked proposal is the definitive won event. In one idempotent server transaction it must:
  1. Mark the proposal accepted and record its signature evidence.
  2. Find the lead's existing linked prospect client or create exactly one client when absent.
  3. Activate that client relationship.
  4. Mark the lead/pipeline opportunity won/closed with acceptance time.
  5. Link the same `clientId` back to the lead and accepted proposal.
  6. Update the canonical contracted revenue using the accepted proposal, not the lead estimate.
  7. Create one notification/conversion task without duplicating it on retries.
- **Idempotency/atomicity:** Replaying the same acceptance after timeout must return the same accepted proposal and same client. It must never create a second client or partially update proposal/lead/client state.
- **Existing-client behavior:** If the lead already points to a prospect or active client, acceptance updates that client instead of creating another one. A new accepted proposal for an existing client becomes additional contracted work, subject to the financial aggregation rules in `FIN-001`.
- **Manual acceptance behavior:** Marking a proposal accepted internally must follow the same lifecycle and revenue rules as public-link acceptance, while recording that acceptance was manual rather than fabricating a client signature.
- **Acceptance criteria:**
  - Accept a proposal linked to a raw lead; the relationship appears once as an active client without any manual conversion.
  - Lead and pipeline show won historical state, not an outstanding proposal stage.
  - Proposal, lead, client, generated project, contract, and invoice share the same `clientId`.
  - Ten repeated acceptance requests create one client and one accepted event.
  - If any required write fails, no half-accepted/half-converted state remains.

#### CONV-001 — Accepted proposal is the downstream engagement blueprint

- **Priority:** P0
- **Status:** Confirmed partial implementation
- **User requirement:** From the accepted-proposals area, a freelancer must be able to create any combination of Project, Contract, and Invoice. Client identity, contact information, money, pricing parts, scope, and delivery structure must move together.
- **Current behavior:** Conversion offers project/contract/invoice choices and preserves proposal lines in its generated invoice, but generated projects contain no tasks, generated contracts do not carry the full working/commercial terms, and proposal linkage is not consistently modeled on downstream records.
- **Product rule:** An accepted proposal becomes a frozen engagement blueprint. Every generated record references that blueprint and imports only the fields relevant to its job without losing provenance.
- **Accepted-proposals action area:**
  - Each accepted proposal shows `Create project`, `Create contract`, and `Create invoice` actions, plus `Set up all` when multiple outputs are needed.
  - Already-created outputs show as linked records rather than offering duplicate creation by default.
  - The user can open, review, and adjust each draft before sending/activating it.
  - Conversion remains idempotent: repeated clicks/retries return existing linked outputs unless the user explicitly requests an additional invoice or contract version.
- **Shared identity mapping:**
  - `clientId`, proposal ID, contact name, company, email, phone, source, currency, accepted date, creator, and engagement title stay linked.
  - Project, contract, and invoice show their originating accepted proposal.
  - The accepted proposal shows every record created from it.
  - Downstream edits do not silently rewrite the frozen accepted proposal.
- **Commercial mapping:**
  - Accepted proposal line items remain distinct; do not flatten `$10k for X + $20k for Y` into one `$30k` line.
  - Quantity, unit price, total, currency, discounts/taxes where present, payment terms, and payment schedule move into invoice drafts.
  - The sum of downstream imported line items must reconcile to the frozen accepted proposal value before save/send.
  - Contract schedules/exhibits list the same deliverables and agreed commercial values when the contract format requires them.
- **Delivery mapping:**
  - Each proposal line item becomes a top-level project deliverable/work package by default.
  - Structured proposal milestones become project milestones.
  - Deliverable descriptions, scope bullets, or explicitly structured items become initial tasks/subtasks where reliably parseable.
  - Timeline/start/deadline and estimated hours propagate when present.
  - Client responsibilities, revisions, communication cadence, dependencies, and exclusions become project reference/brief information—not internal tasks unless explicitly selected.
  - Never invent detailed tasks from vague marketing copy. When proposal detail is insufficient, generate the deliverable shell and ask the freelancer to complete its task plan before activation.
- **Contract mapping:**
  - Scope, deliverables, pricing, timeline, payment terms, revisions, responsibilities, cancellation, communication, accepted identity, and engagement type populate the appropriate contract sections.
  - Contract can legally supersede selected terms only through visible review; differences from the accepted proposal are highlighted.
- **Acceptance criteria:**
  - Accept a proposal with two lines ($10k and $20k), then create all outputs.
  - Invoice contains two matching lines totaling $30k.
  - Project contains two identifiable deliverable work packages with the correct source descriptions and available hours/timeline.
  - Contract includes both deliverables and relevant accepted working/commercial terms.
  - All four records share client and proposal linkage and cross-link to one another where relevant.
  - Repeating `Set up all` creates no duplicates.
  - Editing a generated draft does not mutate the signed/accepted proposal.

### Decisions needed

- Do proposals need a provider signature as well as client acceptance?
- Do proposals need viewed/opened tracking and an audit timeline?
- Should accepted proposals become immutable, with revisions creating a new version?
- Should proposal validity automatically expire the public acceptance action?
- Should retainers support minimum term, rollover hours, overage rate, response SLA, and renewal behavior as structured fields?
- Should the PDF be generated/stored at acceptance time as a permanent artifact rather than generated on demand?
- Does “Send email” need editable subject/message and CC/BCC, or should the first release stay standardized?

---

## 5. Contracts and legal formalization

### Questions to answer together

- When is a separate contract necessary after a signed proposal?
- Does proposal conversion preserve all commercial terms?
- Are provider and client signatures, audit hashes, expiry, and versions understandable?
- Can a freelancer revise, void, resend, and download without ambiguity?
- Are templates appropriate across jurisdictions without pretending to provide legal advice?

### Confirmed problems

_To be completed during the session._

---

## 6. Projects, tasks, delivery, and client portal

### Questions to answer together

- Does accepted scope become actionable delivery work automatically?
- Are milestones, tasks, files, communication, approvals, and changes represented?
- What does the client need to see versus what stays internal?
- Can freelancers show progress without maintaining a second system?
- How are retainers represented month to month?

### Confirmed problems

#### PROJ-001 — Create a project from client + accepted proposal + contract context

- **Priority:** P1
- **Status:** Confirmed workflow gap
- **User requirement:** In Create Project, selecting a client should allow selection of an accepted proposal and related contract so the full engagement stays together.
- **Desired selection flow:**
  1. Choose Client-linked delivery or Standalone work.
  2. Select client.
  3. Select one of that client's accepted proposals, when available.
  4. Select a contract belonging to that client and preferably linked to the chosen proposal.
  5. Review imported project setup before creation.
- **Filtering rules:** Only show records belonging to the selected client. Accepted proposals are eligible commercial sources. Contracts should be labeled Draft/Sent/Signed, with signed/current contracts recommended; the UI must not imply a draft is binding.
- **Imported project fields:** Project name, `clientId`, proposal ID, contract ID, accepted worth/currency, scope/brief, timeline/deadline, estimated hours, deliverables, tasks, client responsibilities, and communication cadence.
- **Precedence:** Accepted proposal determines agreed commercial value. A later signed contract may intentionally supersede a term, but differences must be visible. Neither should fall back to the original lead estimate after acceptance.
- **Manual path:** Client-linked projects may still be created without a proposal or contract, but the UI explains that commercial and delivery details must then be entered manually.
- **Acceptance criteria:** Selecting a client filters proposal/contract choices correctly; selecting the engagement fills the form within 200 ms from cached data; all imported values identify their source; project creation preserves direct links and applies `CONV-001` delivery mapping.

---

## 7. Invoices, payment collection, and money

### Questions to answer together

- Can accepted pricing become a correct invoice without re-entry?
- Are deposits, installments, recurring retainers, taxes, discounts, due dates, and currencies handled clearly?
- Are payment instructions and QR/payment actions reliable?
- What happens after partial or full payment?
- Are reminders, overdue state, receipts, and reconciliation complete?

### Confirmed problems

#### FIN-001 — Accepted proposal replaces the lead estimate as contracted revenue truth

- **Priority:** P0
- **Status:** Confirmed financial data-integrity defect
- **Example:** Lead estimate is **$4,000**. After negotiation/discount, the client accepts a **$3,500** proposal. CRM and Clients currently continue showing **$4,000** because conversion copies `lead.value` into client expected/outstanding revenue.
- **Problem:** Centralee does not define or enforce precedence between estimated lead value, accepted proposal value, invoiced value, and paid value.
- **Impact:** CRM, client financial health, pipeline reporting, revenue mix, outstanding totals, forecasts, and downstream invoices can be materially wrong. Freelancers may make decisions using money they did not actually contract.
- **Canonical financial stages:**

| Stage | Source of truth | Meaning |
|---|---|---|
| Estimated | Lead/pipeline value | Early sales estimate; retained for forecast accuracy and negotiation history. |
| Proposed | Latest relevant sent proposal | Current offer, not yet committed revenue. |
| Contracted / won | Accepted proposal line-item total/value | Agreed commercial value and authoritative expected revenue for the won work. |
| Invoiced | Issued non-void invoice totals | Amount formally billed. |
| Paid | Confirmed payment/ledger allocations | Cash actually received; proposal acceptance alone is never “paid.” |
| Outstanding | Invoiced unpaid balance, with contracted-unbilled shown separately | Must not blindly equal lead estimate minus paid. |

- **Precedence rule:** Once a proposal is accepted, its agreed value supersedes the lead estimate for won/contracted reporting. The original $4,000 estimate remains in history and forecast-accuracy analytics; current contracted value becomes $3,500.
- **Calculation rules:**
  - Prefer the accepted proposal's validated line-item total; ensure it equals/stays synchronized with proposal value at acceptance.
  - Freeze the accepted commercial snapshot so later template/editor changes cannot rewrite historical contracted value.
  - Multiple accepted proposals for one client are separate engagements and contribute once each to contracted revenue; never overwrite one with another or double-count conversion artifacts.
  - A superseding/revised proposal must explicitly replace the earlier proposal rather than count both.
  - Voided/cancelled/refunded/write-off flows adjust the appropriate contracted, invoiced, or paid measures through auditable events.
  - Do not sum unlike currencies into one total without a declared conversion-rate/date policy; group by currency until foreign-exchange behavior is defined.
  - For monthly retainers, distinguish monthly recurring value from fixed total contract value. Do not multiply indefinitely; use accepted minimum term when present and show MRR separately.
- **Affected surfaces to audit:** Dashboard forecasts, Pipeline value/won reporting, CRM rows and totals, Clients expected/paid/left values, revenue contribution mix, proposal conversion, projects worth, contract snapshots, invoices, payments ledger, reports, notifications, and exported documents.
- **Migration/reconciliation:** Existing clients created from accepted proposals need recalculation from linked accepted proposals and issued invoices. Ambiguous clients with multiple/unlinked records require a review report rather than silent destructive rewriting.
- **Acceptance criteria:**
  - In the $4,000 → $3,500 scenario, CRM and client contracted value show exactly $3,500 after acceptance.
  - Paid remains $0 until a real payment is recorded.
  - Before invoicing, $3,500 is shown as contracted/unbilled—not falsely overdue.
  - After a $1,500 invoice is issued and $1,000 is paid, the UI distinguishes contracted $3,500, invoiced $1,500, paid $1,000, invoice due $500, and unbilled $2,000.
  - Proposal-to-project/contract/invoice conversion uses the frozen $3,500 accepted value and matching line items.
  - Repeated acceptance/conversion/refetch cannot count the same $3,500 more than once.
  - Automated tests cover discounts, price increases, multiple engagements, revised/superseded proposals, retainers, partial invoices, partial payments, voids, and multi-currency records.

#### INV-001 — Create invoice directly from an accepted proposal

- **Priority:** P1
- **Status:** Confirmed workflow gap; conversion-only partial behavior exists
- **User requirement:** The Invoice creator must allow choosing a proposal, not only standalone/project/contract modes.
- **Desired selection flow:**
  1. Choose `From accepted proposal` as an invoice source.
  2. Select client or search accepted proposal.
  3. Show only accepted proposals for that client, with remaining uninvoiced value and linked project/contract context.
  4. Import recipient/contact snapshot, currency, line items, totals, payment terms, and suggested schedule.
  5. Review/edit the draft while preserving proposal provenance.
- **Partial and milestone invoices:**
  - The user can invoice all remaining proposal lines, selected lines, a quantity/amount from a line, a deposit percentage, or a defined milestone/payment part.
  - Each invoice allocation records which proposal line/milestone it bills.
  - The UI shows contracted, previously invoiced, currently selected, remaining unbilled, paid, and outstanding amounts without double counting.
  - The system prevents accidental over-invoicing but provides an explicit reviewed override/change-order path when legitimate.
- **Data model requirement:** Invoice stores `proposalId` and immutable source-line references/snapshot in addition to optional project and contract links. Linked mode must support proposal-only and combinations rather than forcing provenance into notes.
- **Money rule:** Invoice line totals must reconcile to selected accepted-proposal allocations. Paid remains sourced from payment records, not proposal/invoice creation.
- **Acceptance criteria:**
  - Select the accepted `$10k + $20k` proposal; both lines appear separately in the invoice draft.
  - Invoice only the $10k line; proposal/client views show $10k invoiced and $20k contracted-unbilled.
  - Create the remaining invoice later without re-entering details or billing the first line again.
  - Proposal, client, project, contract, invoice, and payment views report consistent totals.
  - Rapid clicks/retries do not create duplicate invoices.

---

## 8. Meetings, reminders, notifications, and follow-up

### Questions to answer together

- Are reminders connected to business records and next actions?
- Can users schedule proposal, contract, and invoice follow-ups?
- Are notifications useful, deduplicated, and actionable?
- Are meeting timezone, availability, cancellation, and reminder behaviors reliable?
- Which automation is essential versus noisy?

### Confirmed problems

#### NOTIF-001 — No notification and request management center

- **Priority:** P1
- **Status:** Confirmed in current production implementation
- **Evidence:** The header bell shows a polling popover of platform notifications. Its footer says “Manage all requests” but routes to `/dashboard`; there is no notifications route or dedicated page. Pending meeting requests are separately embedded in the dashboard.
- **Problem:** Centralee has a notification preview but no durable place to manage notification history and actionable inbound requests.
- **Impact:**
  - Users cannot reliably return to older notifications after the popover becomes crowded.
  - Read/unread items, pending requests, completed requests, and informational events are mixed together.
  - “Manage all requests” promises a destination that does not exist and sends users to a generic page.
  - Important actions such as meeting approval can be overlooked or become difficult to recover.
- **Desired behavior:** Add a dedicated notification/request center that acts as the durable inbox for events requiring awareness or action.
- **Information architecture:**
  - **Needs action:** meeting requests, accepted proposals awaiting conversion, unsigned contracts, overdue follow-ups, and other resolvable work.
  - **Updates:** proposal accepted, contract signed, invoice paid, project/client events, and system confirmations.
  - **History:** read or resolved events retained for later reference according to a defined retention policy.
- **Core controls:**
  - Filter by Needs action, Unread, Updates, and All.
  - Mark one or all notifications as read.
  - Open the linked record in its correct workflow context.
  - Resolve actionable requests without losing the notification history.
  - Display meaningful empty, loading, error, and retry states.
- **Redesign direction:**
  - Keep the bell popover as a short recent/unread preview, not a management surface.
  - Make “View all notifications” link to the dedicated center.
  - Do not call every notification a “request”; use “Notifications” for the overall page and distinguish actionable requests within it.
  - Show explicit state and next action instead of relying only on unread dots.
  - Add Notifications to navigation only if persistent discoverability testing shows the bell entry is insufficient; otherwise treat the bell as the stable route entry.
- **Backend/product gaps to verify:**
  - API currently supports list and mark-one-read; verify need for pagination, filters, mark-all-read, archive/delete, and resolved state.
  - Define ordering, retention, deduplication, and idempotency behavior.
  - Decide whether actionable items are notifications referencing source records or separate request records surfaced in one inbox.
  - Verify notification creation coverage for proposals, contracts, invoices/payments, meetings, projects, and automated reminders.
- **Acceptance criteria:**
  - “View all notifications” always opens a real notification center.
  - A user can find every unresolved request without searching unrelated dashboard sections.
  - Read state persists across sessions and devices.
  - Resolving a request updates both the source record and its inbox state.
  - The page remains usable with hundreds of historical notifications through pagination or incremental loading.
  - Bell count and notification-center unread count remain consistent.

---

## 9. Settings, business identity, templates, and defaults

### Questions to answer together

- Is the business profile sufficient for every client-facing document?
- Which defaults should exist for proposals, contracts, invoices, email, currency, taxes, and payment methods?
- Can the freelancer preview how their identity appears to clients?
- What customization is meaningful without becoming a website builder?
- Are account, security, workspace, and destructive actions safe and understandable?

### Confirmed problems

_To be completed during the session._

---

## 10. Cross-product quality

### Review dimensions

- Mobile and responsive behavior
- Keyboard and screen-reader accessibility
- Loading, empty, error, success, disabled, and offline states
- Data persistence and refresh consistency
- Search, filtering, sorting, and pagination
- Destructive-action safeguards and recovery
- Authentication, authorization, public-token security, and rate limiting
- Audit trails and record history
- Email deliverability, idempotency, and resend behavior
- Performance and bundle size
- Theme consistency and design tokens
- Copy, terminology, dates, money, timezone, and internationalization
- Analytics, observability, backups, and support diagnostics

### Confirmed problems

#### PERF-001 — Make authenticated navigation feel immediate

- **Priority:** P1
- **Status:** Confirmed by production experience; implementation evidence found
- **User observation:** Opening a page takes several seconds. The desired experience is for workspace information to be downloaded after the first authenticated app open, reused across later navigation, and refreshed without blocking the screen.
- **Implementation evidence:**
  - Every authenticated page is a separate lazy-loaded JavaScript chunk, but there is no verified post-login or navigation-intent prefetch for those route chunks.
  - A background workspace sync already fetches major endpoints in parallel, but it stores generic keys such as `clients.v1`, `proposals.v1`, and `dashboard.v1`.
  - Individual pages read different composite keys such as `clients-page-v1`, `proposals-page-v1`, and `dashboard-page-v3`, so the background download cannot directly satisfy many page-level reads.
  - Snapshot versions are inconsistent across consumers; for example, Payments references older project/pipeline/contract snapshot names.
  - Snapshot cache lifetime is currently 24 hours, with memory, localStorage, and IndexedDB layers, but the cache contract is not centralized.
- **Impact:**
  - Navigation feels like opening separate websites instead of moving through one workspace.
  - Users repeatedly wait for data the app has already fetched elsewhere.
  - Full-screen “Loading workspace…” states hide usable shell/context.
  - Inconsistent snapshot versions can silently defeat caching and create stale or empty initial states.
- **Desired behavior:** Use a stale-while-revalidate workspace cache: render the latest valid local snapshot immediately, then update it from the API in the background without replacing the whole page with a loader.
- **Important correction to “store forever”:** Business data should persist across sessions for speed, but not literally forever. It needs schema versions, freshness metadata, logout/account-switch clearing, bounded storage, mutation invalidation, and safe handling of sensitive information.
- **Performance targets:**
  - Previously visited authenticated route shows its meaningful cached content within **500 ms** of navigation at p75 and never later than **1 second** under normal device conditions.
  - First authenticated workspace open shows the app shell and useful initial content within **1 second** when a valid session snapshot exists.
  - Route transitions preserve the shell and previous spatial context; no full-screen loading page between authenticated sections.
  - Background refresh must not blank or reorder the page unexpectedly.
- **Required product/technical direction:**
  - Define one canonical cache key and schema version per API resource rather than unrelated per-page composite caches.
  - Build page view models from shared cached resources where practical.
  - Prefetch the most likely route chunks and core resources immediately after authentication or during browser idle time.
  - Prefetch a destination on navigation hover/focus/touch intent when it is not already loaded.
  - Update/invalidate cached resources immediately after successful mutations.
  - Keep a last-known-good snapshot when background refresh fails and show a quiet stale/offline indicator.
  - Clear account-scoped caches on logout, account switch, authorization failure, or incompatible schema version.
  - Measure route-chunk time, cache-hit rate, API time, and meaningful-content time before and after changes.
- **Acceptance criteria:**
  - Visit each core route once, refresh the app, then navigate through all core routes; every cached page becomes useful in under one second.
  - Slow-network testing shows cached content first and updated content later without a blocking loader.
  - New records and edits appear consistently across every page that consumes the affected resource.
  - Logging out and signing into another account never exposes the previous workspace's cached data.
  - Cache schema upgrades do not crash pages or reuse incompatible records.

#### ONB-001 — Guided tours must appear promptly or wait for user intent

- **Priority:** P1
- **Status:** Confirmed by production experience; lifecycle investigation required
- **User observation:** The guided-tour overlay takes approximately 4–5 seconds to appear. Desired maximum is one second.
- **Implementation evidence:**
  - Tour state opens immediately for unseen routes, but the overlay cannot render until its `[data-tour]` target exists and can be measured.
  - Route components are lazy-loaded and many target elements arrive only after page rendering/data setup.
  - The tour queries the current target once per effect lifecycle; target availability and delayed layout are not represented as an explicit ready state.
  - Smooth scrolling and a secondary 350 ms measurement further delay the settled presentation.
- **Impact:** The user starts reading or interacting, then a blocking overlay suddenly takes over several seconds later. This feels broken and teaches the interface at the wrong moment.
- **Desired behavior:** A first-visit tour should either appear as part of the initial page-ready moment or remain dormant behind a clear “Take tour” action. It must never surprise-interrupt an already active user.
- **Performance and behavior targets:**
  - If auto-starting, the first tour step appears within **1 second** of route navigation and within **300 ms** of its target becoming available.
  - If the target cannot become ready within one second, show a non-blocking tour invitation instead of opening the overlay late.
  - Returning users never see an already completed tour again on the same account unless they manually restart it.
  - Tour completion state should follow the account across devices if tours are considered onboarding state; decide whether local-only persistence is intentional.
- **Required redesign/technical direction:**
  - Define a real page-ready/tour-ready signal instead of relying on incidental DOM timing.
  - Preload the route chunk before navigation where possible so tour targets render with the page.
  - Observe/wait for a missing target only inside a strict one-second window, then fall back gracefully.
  - Do not smooth-scroll the entire page before the first overlay becomes visible.
  - Keep Skip, Back, Next, focus trapping, Escape behavior, mobile positioning, and reduced-motion behavior accessible.
- **Acceptance criteria:**
  - On a clean account, open every toured page under normal and throttled conditions; no tour appears later than one second after the page is ready.
  - Clicking or typing before a tour starts prevents a late automatic interruption and leaves a manual restart option.
  - Missing or renamed targets do not produce a delayed overlay, dark orphan backdrop, or console error.
  - Tour state remains isolated per user and route.

#### MUT-001 — Prevent duplicate mutations under slow networks

- **Priority:** P0
- **Status:** Confirmed risk from implementation; reproduce under throttled network before execution
- **User scenario:** On Pipeline → Save Source, a user clicks twice quickly because the first request has not visibly completed. Both clicks can submit the form.
- **Implementation evidence:**
  - `createSource` has no synchronous in-flight guard.
  - The Save Source button remains enabled and shows no pending state while the request is running.
  - Each API request creates a new random server-side source ID.
  - The create endpoint accepts no idempotency key and performs no duplicate-request replay check.
  - Source creation followed by spend-plan creation is a two-request workflow, so partial completion can leave a source saved without its intended spend plan.
- **Impact:** Duplicate clients, sources, leads, invoices, proposals, payments, or other business records can be created when the network is slow, the user double-clicks, or the client retries an uncertain request.
- **Required defense in depth:**
  1. **Immediate UI guard:** Set pending state synchronously on the first submit, disable all equivalent submit triggers, and display “Saving…” until a terminal result.
  2. **Single-flight client guard:** Deduplicate matching in-flight mutations by operation key so Enter, click, touch, and repeated handlers cannot launch parallel requests.
  3. **Stable idempotency key:** Generate one operation ID before the first attempt and reuse it for retries/replay.
  4. **Server idempotency:** Store or deterministically honor the operation ID within the authenticated workspace; repeated requests return the original result rather than creating another record.
  5. **Atomic workflows:** Multi-step operations such as source + spend plan must be one transactional command or have explicit recovery/compensation behavior.
- **Scope:** Audit every create, convert, send, accept, pay, archive/delete, and state-transition action—not only Save Source.
- **Acceptance criteria:**
  - Under Slow 3G, click Save Source rapidly ten times; exactly one source and, when applicable, exactly one spend plan exist.
  - Retrying after timeout with the same operation ID returns the same record.
  - Refreshing while an operation is uncertain does not produce an additional record.
  - Buttons expose pending state accessibly and cannot be triggered by keyboard while disabled.
  - The user receives a truthful success, queued, retrying, or failed status—never silent uncertainty.

#### SYNC-001 — Local-first writes with a durable cloud-sync outbox

- **Priority:** P1
- **Status:** Confirmed architectural gap; design boundaries required before implementation
- **User intent:** Actions should feel immediate by saving in the browser first and synchronizing to the cloud in the background.
- **Current state:** IndexedDB stores read snapshots, but API mutations still wait for the server response. There is no durable mutation queue, replay protocol, optimistic record state, or conflict model.
- **Desired behavior:** For safe workspace mutations, update the local record immediately, persist the mutation to an IndexedDB outbox, reflect a visible sync state, and send it to the API in the background using an idempotency key.
- **Record sync states:**
  - `saved` — confirmed by cloud
  - `saving` — queued or currently sending
  - `offline` — safely stored locally and waiting for connectivity
  - `retrying` — transient failure with controlled backoff
  - `needs_attention` — validation, permission, or conflict requires user action
- **Outbox requirements:**
  - Persist operations before reporting local success so closing the tab does not lose them.
  - Preserve strict ordering where one operation depends on another.
  - Replay automatically on reconnect, app resume, and authenticated startup.
  - Reuse the original idempotency key on every retry.
  - Use bounded exponential backoff with jitter; never retry permanent validation/authorization failures forever.
  - Remove an operation only after the server acknowledges it.
  - Reconcile temporary local IDs with server records without duplicating rows or breaking links.
  - Clear/isolate the outbox safely on logout and account/workspace switch; never send one account's queued data under another account.
- **Conflict policy:**
  - Creates normally replay safely through idempotency.
  - Updates require record version/updated-at preconditions to detect concurrent edits.
  - Simple non-overlapping changes may merge automatically.
  - Conflicting business terms, amounts, dates, or statuses must surface a resolution UI rather than silently choosing a winner.
- **Safety boundary:** Not every action should claim offline completion. Payments, client signatures, emails, irreversible deletes, and legally important acceptance events require confirmed server execution. They can use immediate pending UI and idempotency, but must remain visibly “pending” until acknowledged.
- **Caching relationship:** Shared browser records are the immediate read model; successful local writes update them first. Cloud acknowledgements then replace temporary state with canonical server state. Background refetch verifies rather than blanks the optimistic UI.
- **Acceptance criteria:**
  - Create or edit an allowed record offline; it appears immediately with an offline/saving indicator and survives tab/browser restart.
  - Reconnect; the record syncs once, keeps its identity and relationships, and changes to saved state.
  - Repeat network failures never create duplicates.
  - A permanent server rejection remains visible with a clear correction/retry/discard path.
  - Pending operations can be inspected from a small global sync-status surface.
  - Automated tests cover offline create, offline edit, restart recovery, retry, duplicate replay, dependency ordering, account switch, and conflict rejection.

#### UX-001 — Product-wide smooth interaction contract

- **Priority:** P1
- **Status:** Confirmed requirement; must be applied through a complete interaction inventory
- **Product rule:** Every meaningful click, tap, keyboard activation, or form submission must produce visible feedback within **100 ms** and move toward a stable result without duplicate work, layout jumps, unexplained blocking, or lost context.
- **Important distinction:** “Apply everywhere” does not mean every action uses the same mechanism. Navigation should prefetch and transition immediately; reversible local edits can be optimistic; cloud mutations need single-flight and idempotency; irreversible/legal/financial actions require confirmed server success.
- **Interaction classes and required behavior:**

| Interaction type | Examples | Required behavior |
|---|---|---|
| Navigation | Sidebar destination, record link, notification link | Immediate selected state, prefetched route/data, preserved shell, useful screen within one second, no duplicate navigation. |
| Open/close UI | Dialog, sheet, dropdown, details panel | Open within 100 ms, focus moves correctly, background context preserved, repeated clicks do not stack overlays. |
| Local view controls | Tabs, filters, sorting, pagination, expand/collapse | Immediate local response, URL/persisted state where valuable, no cloud wait for data already cached. |
| Reversible edits | Draft fields, task status, notes, preferences | Optimistic local update, autosave/queued state where appropriate, undo or correction path, background cloud sync. |
| Create/update mutations | Lead, client, source, proposal, project, invoice | Synchronous pending guard, one operation ID, optimistic/local-first result when safe, idempotent server processing, success/error state. |
| Compound actions | Source + spend plan, proposal conversion, invoice + installments | One user command with atomic or recoverable server semantics; never leave unexplained half-complete state. |
| External side effects | Send email, create meeting, publish/share | Immediate “sending/creating” state, idempotency, confirmed result, safe retry; never claim completion before provider acknowledgement. |
| Legal/financial actions | Sign, accept, record payment, void, delete | Confirmation where necessary, server-authoritative result, idempotency and audit trail, visibly pending until confirmed. |
| Destructive actions | Archive, remove, cancel, revoke | Clear consequence, appropriate confirmation/undo, disabled repeated trigger, restored state if server fails. |

- **Universal control states:** Every actionable control must define default, hover, keyboard focus, pressed, disabled, pending, success, and error behavior. Controls that cannot run must explain why instead of silently doing nothing.
- **Timing targets:**
  - Visual pressed/pending response: **≤100 ms**.
  - Local UI state change: **≤200 ms**.
  - Cached navigation meaningful content: **≤500 ms p75**, **≤1 second maximum target** under normal conditions.
  - Operations exceeding one second retain context and show specific progress text.
  - Success confirmation remains long enough to perceive and is also available through persistent record state/history where important.
- **Global safeguards:**
  - Prevent double click, double tap, Enter + click, repeated keyboard activation, and retry replay from duplicating an operation.
  - Abort or ignore obsolete read requests when the user changes filters/routes rapidly.
  - Do not let late responses overwrite newer user choices.
  - Preserve scroll position, selection, open record, and unsaved input during background refresh unless the workflow intentionally resets them.
  - Avoid full-page blocking loaders inside the authenticated app shell.
  - Provide a global online/offline/syncing/needs-attention indicator without showing noisy success toasts for every small action.
  - Respect reduced motion and keyboard/screen-reader interaction semantics.
- **Execution requirement:** Build an inventory of every interactive element across Dashboard, CRM, Pipeline, Leads, Proposals, Clients, Projects, Invoices, Contracts, Payments, Notifications, Settings, onboarding, and public client pages. Assign each control to an interaction class and verify the correct contract; do not consider this complete after repairing selected buttons.
- **Acceptance criteria:**
  - Automated rapid-activation tests run against every create/send/convert/sign/pay/delete mutation and produce exactly one intended side effect.
  - Throttled-network testing shows immediate feedback for every major action.
  - Rapid route/filter switching never displays stale results from an older request.
  - No actionable control remains visually unchanged for more than 100 ms after activation.
  - All pending states are keyboard accessible, announced where needed, and recover correctly after failure.
  - A product-wide interaction checklist is completed and attached to the implementation report before release.

#### DATA-001 — System-wide field validation and normalization contract

- **Priority:** P1
- **Status:** Confirmed from implementation review; must be enforced in UI and API
- **User requirement:** Phone fields should accept only valid phone input, names should reject numbers and unrelated symbols, and emails must have a valid address structure including `@` and a domain.
- **Implementation evidence:**
  - A frontend validation helper exists, but its name rule only rejects values that are entirely numeric; mixed values such as `John123` can pass.
  - Phone validation counts digits after stripping other characters, but many shared API schemas still accept any non-empty string.
  - Email schemas are stronger in several places, but validation and error presentation are not consistently applied by every form.
  - Equivalent fields use different Zod rules across clients, leads, proposals, meetings, invoices, settings, onboarding, and signing forms.
- **Product rule:** Every reusable data type must have one canonical shared validation/normalization rule used by both the browser and API. HTML input types improve keyboards and basic feedback but do not replace server validation.
- **Field contracts:**

| Field | Input behavior | Validation and normalization |
|---|---|---|
| Person name | Permit letters, spaces, and legitimate name punctuation; reject digits, emoji, control characters, and unrelated symbols. | Trim outer whitespace, collapse repeated spaces, support Unicode letters and real-world names such as `Anne-Marie`, `O'Connor`, `José`, and `A. Kumar`; enforce sensible length. Do **not** restrict names to ASCII letters only. |
| Company/business name | Permit letters, numbers, spaces, and normal business punctuation. | Do not reuse the stricter person-name rule because legitimate names include values such as `Studio 24`, `AT&T`, or `Smith & Co.` |
| Phone number | Show a telephone keyboard; prevent alphabetic input while allowing country-code entry and readable formatting. | Parse to a canonical international form (prefer E.164), retain country context, require 7–15 digits, reject obvious dummy values, and avoid silently converting an invalid number. `+`, spaces, parentheses, and hyphens may be accepted for typing but normalized before storage. |
| Email | Use email keyboard, disable unwanted autocapitalization/autocorrect, and validate on blur and submit. | Trim and lowercase the domain portion, require one valid `@` structure and a usable domain, reject spaces/consecutive invalid structure, and use the same shared server rule. Do not attempt to prove mailbox ownership without verification email. |
| URL | Use URL keyboard and show protocol expectations. | Parse with the platform URL parser; allow only supported protocols; normalize safely without regex-only assumptions. |
| Money | Numeric keyboard with currency context. | Reject NaN, negative values where prohibited, excessive decimal precision, and overflow; store minor units or a clearly defined decimal representation. Never silently turn invalid input into zero. |
| Quantity/hours | Numeric keyboard and explicit min/max/step. | Reject exponent notation, negative/zero where disallowed, fractional quantities when unsupported, and unrealistic bounds. |
| Date/time | Native/local date controls where appropriate. | Validate real calendar values, start/end ordering, timezone interpretation, past/future constraints, and server-side ISO normalization. |
| Username/slug | Show allowed-character guidance while typing. | Normalize case/spacing, enforce reserved words and length, and verify uniqueness server-side. |
| Identifier/tax/payment fields | Field-specific keyboard and formatting. | Use dedicated validators; never reuse generic “non-empty string” validation for UPI, IFSC, tax IDs, account details, or payment handles. |

- **Interaction requirements:**
  - Validate progressively without showing errors before the user has interacted.
  - Block clearly impossible characters where this improves input, but do not rely on `keydown`; paste, autofill, speech input, mobile keyboards, and API calls must also be handled.
  - Preserve what the user typed when validation fails and explain exactly how to correct it.
  - Show errors adjacent to fields, link them with `aria-describedby`, set `aria-invalid`, and move focus to the first invalid field on failed submission.
  - Disable submission only when the reason is visible; otherwise allow submit and surface all actionable validation errors.
  - Normalize only predictable formatting differences. Never silently rewrite meaningful user data.
  - Optional fields accept empty input, but once populated must satisfy the same full rule.
- **Server requirements:**
  - Shared Zod schemas are authoritative for every create/update/public endpoint.
  - Normalize at the trust boundary before persistence.
  - Return stable field-level error codes/paths, not only a generic “check fields” message.
  - Reject invalid imported, replayed, offline-queued, or directly submitted data identically to interactive forms.
  - Existing invalid records require a migration/cleanup strategy; do not make them impossible to open or edit.
- **System-wide audit scope:** Signup, onboarding, Account, Settings, Leads, Pipeline sources/spend, CRM, Clients, Proposals, Contracts/signatures, Projects/portal/meeting requests, Invoices, Payments, notifications/actions, and every public form.
- **Acceptance criteria:**
  - One shared validation test matrix runs against browser helpers and API schemas for equivalent fields.
  - Person-name fields reject digits/unrelated symbols while accepting Unicode, apostrophes, hyphens, and periods used in real names.
  - Phone fields reject letters and invalid lengths, accept international numbers, and persist one canonical representation.
  - Email fields reject missing `@`, missing/invalid domain structure, whitespace, and malformed addresses on both client and server.
  - Paste, autofill, mobile input, offline replay, and direct API requests cannot bypass rules.
  - Every invalid submission produces accessible, field-specific correction guidance without losing other form values.

---

## End-to-end scenarios to test

| Scenario | Expected outcome | Status / findings |
|---|---|---|
| New freelancer signs up and sends first proposal | Professional identity and complete proposal without hidden setup blockers | Not tested |
| Lead becomes client, proposal, contract, project, invoice, and payment | Known data carries through with no duplicate entry | Not tested |
| One-time project is accepted and delivered | Scope, milestones, payment, and status stay connected | Not tested |
| Monthly retainer is proposed, accepted, invoiced, and renewed | Recurring terms and delivery cadence remain clear | Not tested |
| Client signs on mobile | Acceptance is accessible and evidence appears in PDF | Not tested |
| Client does not respond | Freelancer can follow up without manual tracking | Not tested |
| Scope changes after acceptance | Versioning/change handling preserves the original agreement | Decision needed |
| Partial payment becomes overdue | Correct balance, reminders, and next actions appear | Not tested |
| API/email/provider fails mid-action | User sees truthful status and can retry safely | Not tested |

## Execution order

_Complete after the mapping session._

1. P0 blockers and data/security risks.
2. P1 end-to-end workflow gaps.
3. P1 client-facing trust and document consistency.
4. P2 repeated administration and usability friction.
5. P3 visual and interaction polish.

## Decisions log

| Date | Decision | Reason | Affected areas |
|---|---|---|---|
| 2026-07-12 | Treat Centralee as a product service, not a one-off project tracker. | The full freelancer operating workflow is the product promise. | Entire product |
| 2026-07-12 | Signed proposal PDFs must include acceptance evidence. | The PDF is a durable business record. | Proposals, documents |
| 2026-07-12 | Accepted proposal value supersedes the lead estimate for contracted/won reporting. | Negotiated commercial terms are more authoritative than the initial sales estimate. | CRM, clients, proposals, invoices, payments, reporting |
| 2026-07-12 | Accepting a lead-linked proposal automatically activates one linked client. | Acceptance is the definitive won event and must not require duplicate manual conversion. | Leads, pipeline, clients, CRM, proposals |
| 2026-07-12 | An accepted proposal becomes the frozen blueprint for project, contract, and invoice creation. | Client identity, agreed pricing lines, scope, and delivery commitments must move together without re-entry or drift. | Proposals, projects, contracts, invoices, clients |
| 2026-07-12 | CRM uses one Client 360 workspace as the canonical relationship map. | Freelancers need acquisition, agreements, delivery, money, activity, and next actions in one client-scoped context. | CRM, clients, all linked records |

## Parking lot

Ideas that may be valuable but are not yet proven or prioritized:

- Proposal analytics and view notifications
- Stored accepted PDF artifact
- Proposal version history
- Freelancer-type template marketplace
- Custom email message before sending
- Recurring retainer renewal workflow
