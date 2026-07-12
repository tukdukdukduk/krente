# Centralee Competitor Feature Research

Date: 2026-06-29

## One-Line Conclusion

Centralee is not competing with simple invoice tools. It is competing with
freelancer operating systems that turn a lead into a signed, paid, managed
project.

```txt
Lead -> CRM -> Pipeline -> Proposal -> Contract/e-sign -> Invoice -> Payment -> Project -> Client portal
```

The features below are the market basics. Centralee should not treat them as
"extra." The real opportunity is making them work together with less setup,
less retyping, and a calmer interface.

## Competitors Researched

| Competitor | Type | Main Lesson For Centralee |
|---|---|---|
| Bonsai | Freelancer OS | Closest direct benchmark for broad freelancer operations. |
| HoneyBook | Clientflow CRM | Best benchmark for polished proposal/contract/payment flow. |
| Dubsado | Workflow CRM | Automation depth matters, but complexity is a weakness. |
| Moxie | Freelancer OS | Low-cost end-to-end competitor. |
| 17hats | Small business CRM | 3-in-1 quote + contract + invoice is a proven pattern. |
| Plutio | All-in-one business app | Broadest feature threat: docs, projects, AI, automations, portal. |
| Bloom | Creative business workspace | Strong for creatives with booking, galleries, contracts, invoices. |
| Indy | Low-cost freelancer toolkit | Sets the cheap/free-plan benchmark. |
| SuiteDash | White-label client portal | Portal depth and automation benchmark, but too heavy for MVP. |
| Clientjoy | Prospect-to-payment CRM | Useful agency benchmark for pipeline -> proposal -> invoice. |
| ManyRequests | Productized service portal | Useful for request portals, not core freelancer OS. |
| FreshBooks | Accounting/invoicing | Money, invoices, expenses, reports benchmark. |

## Feature Matrix

| Feature | Bonsai | HoneyBook | Dubsado | Moxie | 17hats | Plutio | Bloom | Indy | SuiteDash | Clientjoy | ManyRequests | FreshBooks |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| CRM / clients | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Partial | Partial |
| Lead forms | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Partial | No |
| Pipeline | Yes, gated | Yes | Partial | Yes | Partial | Yes | Partial | Unknown | Yes | Yes | Partial | No |
| Proposals / quotes | Yes | Yes | Yes | Yes | Yes | Yes | Partial | Yes | Yes | Yes | Partial | Estimates |
| Contracts | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Unknown | Unverified |
| E-sign | Verify | Yes | Yes | Verify | Yes | Yes | Yes | Verify | Yes | Yes | Unknown | Unverified |
| Invoices | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Likely | Yes |
| Payments | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Likely | Yes | Yes | Yes | Yes |
| Recurring billing | Yes | Likely | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Projects/tasks | Yes | Partial | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Partial | Requests | Partial |
| Time tracking | Yes | Unknown | Partial | Yes | Unknown | Yes | Unknown | Yes | Unknown | Unknown | Unknown | Yes |
| Scheduling | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Partial | Yes | Yes | Partial | No |
| Client portal | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Partial |
| Forms/questionnaires | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | No |
| Email/reminders | Partial | Yes | Yes | Yes | Yes | Partial | Partial | Partial | Yes | Yes | Unknown | Basic |
| Automations | Medium | Strong | Strong | Medium | Strong | Strong | Medium | Weak | Strong | Strong | Medium | Basic |
| AI | Unknown | Vague | Unknown | Yes | Unknown | Yes | Limited | Unverified | Unknown | Yes | Unknown | Unknown |
| White-label/branding | Partial | Partial | Partial | Partial | Partial | Strong | Partial | Partial | Strong | Strong | Strong | Limited |
| Mobile app | Yes | Yes | Yes | Unknown | Yes | Yes | Yes | Unknown | Partial | Unknown | Unknown | Yes |

## The Basics Everyone Has

These are table-stakes. If Centralee misses them, it will feel incomplete.

| Basic Feature | What It Does | How Competitors Handle It | Centralee Decision |
|---|---|---|---|
| CRM / clients | Stores client details, notes, projects, invoices, contracts, files, and history. | Almost everyone has this. FreshBooks has a lighter client list; SuiteDash/Clientjoy go heavier for agencies. | P0. Client must be the central object. |
| Lead forms | Captures inquiries from public links or embedded forms. | HoneyBook, Dubsado, Moxie, 17hats, Plutio, Bloom, Bonsai all use forms to start workflows. | P0. Form submission should create a lead in pipeline. |
| Pipeline | Shows where each lead is: new, contacted, proposal sent, won, lost. | Moxie, HoneyBook, Clientjoy, SuiteDash, Plutio have pipeline-style flows. Bonsai appears to gate pipeline higher. | P0. Use simple Kanban. |
| Proposals / quotes | Presents scope, price, timeline, deliverables, and package options. | Bonsai, HoneyBook, Dubsado, Moxie, Plutio, Indy, Clientjoy have proposals. 17hats uses quotes. | P0. Must convert into contract/invoice without retyping. |
| Contracts | Formalizes terms, scope, payment, timeline, rights, cancellation. | Nearly all direct competitors have contracts. FreshBooks contract support is weak/unverified. | P0. Contract should pull from accepted proposal. |
| E-sign | Lets clients sign in browser without external tools. | Strong in HoneyBook, Dubsado, 17hats, Plutio, Bloom, SuiteDash, Clientjoy. Bonsai/Moxie/Indy need manual verification. | P0. Include in first paid plan. |
| Invoices | Requests payment with line items, due date, total, tax, and status. | Universal across the category. FreshBooks is the money UX benchmark. | P0. Must support online payment. |
| Payments | Lets clients pay invoices/deposits online. | Most support Stripe/card/ACH/PayPal/Square-style flows. Fee clarity varies. | P0. Start with Stripe and be transparent. |
| Client portal | Gives clients one place to view/sign/pay/access project docs. | Nearly every serious competitor has a portal. SuiteDash and ManyRequests are portal-heavy. | P0. Keep it simple: view proposal, sign contract, pay invoice. |
| Projects/tasks | Manages delivery after the sale. | Bonsai, Moxie, Plutio, Dubsado, 17hats, Bloom have project/task concepts. | P0 basic. No heavy PM yet. |
| Templates | Reusable proposals, contracts, emails, invoices, forms, workflows. | Common across Bonsai, HoneyBook, Dubsado, 17hats, Moxie, Plutio. | P0. Needed for fast onboarding. |
| Basic reminders | Sends contract, proposal, invoice, and overdue reminders. | Email/reminder flows are common. FreshBooks does billing reminders well. | P0 basic. Advanced sequences later. |

## Important Features That Are Common But Can Wait

These matter, but they do not need to block the first useful Centralee MVP.

| Feature | What It Does | Competitor Handling | Centralee Priority |
|---|---|---|---|
| Recurring billing | Handles retainers, monthly services, subscriptions. | Very common: Bonsai, Dubsado, Moxie, 17hats, Plutio, Bloom, Indy, FreshBooks. | Early P1 unless simple enough for P0. |
| Scheduling | Lets leads/clients book calls. | HoneyBook, Dubsado, Moxie, 17hats, Plutio, Bloom, Clientjoy have it. | P1. Link out first if needed. |
| Time tracking | Tracks billable hours and turns them into invoices. | Strong in Bonsai, Moxie, Plutio, Indy, FreshBooks. | P1. Important for hourly freelancers. |
| Expenses | Tracks business costs and attaches them to reports or invoices. | Bonsai, Moxie, 17hats, FreshBooks handle money/expense workflows. | P1. Do not build full accounting yet. |
| Reporting | Shows revenue, overdue invoices, pipeline value, business health. | FreshBooks, Bonsai, 17hats, Plutio, HoneyBook, Clientjoy have reporting. | P1. Start with dashboard cards. |
| Advanced automations | Builds multi-step flows across forms, docs, payments, emails. | Strongest in Dubsado, HoneyBook, 17hats, Plutio, SuiteDash, Clientjoy. | P1. Start with recipes in P0. |
| AI drafting | Drafts proposals, contracts, emails, project plans, summaries. | Plutio, Moxie, Clientjoy, HoneyBook, Bloom have some AI story. | P1. Only useful if workflow-aware. |
| Branding | Adds logo, colors, branded docs, branded portal. | Partial in most freelancer tools; strong in SuiteDash, Plutio, Clientjoy, ManyRequests. | P1 for basic branding, P2 for custom domain. |

## Specialized Features To Delay

Do not let these distract the MVP.

| Feature | Who Has It | Why Delay |
|---|---|---|
| Full accounting | FreshBooks | Too deep. Start with invoices, payments, basic revenue. Integrate later. |
| Banking/cards | Bonsai-style adjacent products | High operational and compliance risk. Not MVP. |
| Website builder | Bloom | Creative vertical feature, not general freelancer OS. |
| Galleries | Bloom | Useful for photographers, not core Centralee wedge. |
| LMS | SuiteDash | Agency-suite bloat. |
| Support tickets | SuiteDash, ManyRequests-style tools | More relevant to agencies/productized services. |
| Heavy white-labeling | SuiteDash, Plutio, Clientjoy, ManyRequests | Useful later for agencies, not first freelancer MVP. |
| Native mobile apps | Several competitors | Responsive web is enough early. |

## How Competitors Handle The Main Flow

### Bonsai

```txt
Client -> project -> proposal/contract -> invoice/payment -> portal -> reports
```

What it does well:

- Broad freelancer operations.
- CRM, projects, invoices, contracts, payments, expenses, scheduling, portal.

What to learn:

- This is the closest baseline.
- Centralee must not launch weaker than Bonsai on the core work chain.

What to verify:

- E-sign depth.
- Pipeline gating.
- Payment fees/holds.

### HoneyBook

```txt
Lead -> clientflow/project -> Smart File -> sign/pay -> portal -> automation
```

What it does well:

- Polished client experience.
- Smart Files combine proposal, contract, and payment.
- Strong automations and scheduling.

What to learn:

- Centralee needs a one-link client experience.
- Proposal + contract + invoice/payment should feel like one flow.

What to verify:

- How flexible Smart Files really are.
- Whether AI is useful or mostly marketing.

### Dubsado

```txt
Lead form -> workflow -> email/questionnaire -> proposal -> contract -> invoice -> scheduler
```

What it does well:

- Deep workflow automation.
- Forms, questionnaires, contracts, invoices, scheduling.

What to learn:

- Automation is valuable, but setup complexity is the opening.

What to verify:

- How hard it is to build a real workflow.
- How limited the Starter tier is.

### Moxie

```txt
Lead form -> pipeline -> proposal -> contract -> project -> invoice/payment -> portal
```

What it does well:

- Affordable freelancer OS positioning.
- Covers many of the same modules Centralee wants.

What to learn:

- Moxie is the low-cost competitor to respect.
- Centralee must beat it on workflow clarity and object handoff.

What to verify:

- Whether data flows without retyping.
- AI availability on Starter.

### 17hats

```txt
Lead/contact -> quote -> 3-in-1 quote/contract/invoice -> payment -> workflow
```

What it does well:

- 3-in-1 document pattern.
- Workflows and small-business automation.

What to learn:

- Combined documents are not optional. The market already has them.

What to verify:

- Actual 3-in-1 client UX.

### Plutio

```txt
Client -> proposal -> contract -> project/tasks/time -> invoice/subscription -> portal -> automation/AI
```

What it does well:

- Huge breadth.
- Automations.
- AI.
- White-labeling.
- Projects and tasks.

What to learn:

- Plutio is the broad-feature threat.
- Centralee should be simpler, not broader.

What to verify:

- Proposal signed -> project/invoice automation.
- Active-client and automation quotas.

### Bloom

```txt
Lead -> package/booking -> contract -> invoice/payment -> portal/gallery -> automation
```

What it does well:

- Creative freelancer workflows.
- Booking, galleries, websites, contracts, payments.

What to learn:

- Avoid competing directly on galleries/websites in v1.

### FreshBooks

```txt
Client -> estimate/proposal -> invoice -> payment -> expenses/time -> reports
```

What it does well:

- Invoices.
- Payments.
- Expenses.
- Time tracking.
- Accounting reports.

What to learn:

- FreshBooks is the money benchmark, not the CRM benchmark.
- Centralee should integrate with accounting later, not rebuild it now.

## What Centralee Is Missing Or Must Prioritize

These are the important missing pieces based on competitor research.

### 1. A Connected Core Flow

Centralee must not build isolated pages.

Required flow:

```txt
Lead form -> pipeline -> proposal -> contract/e-sign -> invoice -> payment -> project -> portal
```

Missing if not built:

- No clear product spine.
- Too easy to become a generic dashboard.
- Competitors will feel more complete.

### 2. 3-In-1 Client Document

HoneyBook and 17hats show this is important.

Needed:

- Proposal section.
- Contract terms.
- Signature.
- Invoice/deposit/payment section.
- One client-facing link.

Why it matters:

- Reduces friction.
- Makes Centralee feel modern.
- Avoids sending three separate documents.

### 3. E-Signature

Contracts without signing are not enough.

Needed:

- Client signs in browser.
- Signed status.
- Signed copy.
- Basic audit details.

Why it matters:

- HoneyBook, Dubsado, 17hats, Plutio, Bloom, SuiteDash, Clientjoy have this.
- If Centralee lacks it, contracts feel incomplete.

### 4. No-Retyping Object Handoff

The biggest product win is data continuity.

Needed:

- Lead data fills client record.
- Proposal pulls client/project data.
- Contract pulls accepted proposal data.
- Invoice pulls proposal/contract line items.
- Project is created from signed work.

Why it matters:

- This is where all-in-one tools often still feel clunky.
- "No retyping from lead to payment" can be a real differentiator.

### 5. Basic Automation Recipes

Do not start with a giant workflow builder.

Start with:

- Form submitted -> create lead.
- Proposal accepted -> create contract.
- Contract signed -> create project.
- Invoice sent -> schedule reminder.
- Invoice paid -> update payment/project status.

Why it matters:

- Dubsado/HoneyBook/Plutio compete on automation.
- Centralee can compete by making common automations simple.

### 6. Client Portal

The portal should exist from the start, even if simple.

Needed:

- View proposal.
- Sign contract.
- View invoice.
- Pay invoice.
- See basic project status.

Why it matters:

- Almost every serious competitor has one.
- It makes Centralee feel like a professional workspace, not just internal admin.

### 7. Pricing That Does Not Gate The Whole Flow

Competitors often gate important features.

Centralee should avoid gating:

- Pipeline.
- Contracts.
- E-sign.
- Invoices.
- Client portal.
- Basic automations.

Why it matters:

- If the first paid plan cannot complete the whole lead-to-payment flow, the product feels broken.

## Recommended Centralee MVP

### P0: Build First

| Feature | Minimum Version |
|---|---|
| CRM / clients | Client profile with notes, tags, linked work. |
| Lead form | Public form creates lead in pipeline. |
| Pipeline | Simple Kanban with default stages. |
| Proposal | Scope, line items, total, client link. |
| Contract | Template-based contract connected to proposal. |
| E-sign | Client signs online; status updates. |
| Invoice | Line items, due date, status, email/link. |
| Stripe payment | Client pays invoice online. |
| Project/tasks | Basic project created from signed work. |
| Client portal | Client can view/sign/pay. |
| Templates | Proposal, contract, invoice email, default pipeline. |
| Basic automations | The five recipe automations above. |

### P1: Build After P0 Works

| Feature | Why |
|---|---|
| Recurring invoices / retainers | Common freelancer revenue model. |
| Scheduler | Competitors have it, but it can follow core docs/payments. |
| Time tracking | Important for hourly freelancers. |
| Expense tracking | Useful, but not full accounting. |
| Better reports | Revenue, overdue invoices, pipeline value, client value. |
| AI drafting | Draft proposal, contract, and follow-up emails from context. |
| Gmail / Google Calendar | Useful integrations after the core flow works. |
| Portal branding | Helps professionalism. |

### P2: Delay

| Feature | Why |
|---|---|
| Full accounting | Integrate later. |
| Banking/cards | Too risky. |
| Website builder/galleries | Creative niche, not core MVP. |
| LMS/support tickets | Agency-suite bloat. |
| Heavy white-labeling | Later agency tier. |
| Native mobile apps | Responsive web first. |

## Positioning

Bad positioning:

```txt
Centralee is a CRM and invoice tool for freelancers.
```

Better positioning:

```txt
Centralee turns a lead into a signed, paid project without retyping anything.
```

Short version:

```txt
Lead to paid project in one calm freelancer workspace.
```

Competitive angle:

```txt
Bonsai breadth, HoneyBook clientflow, Dubsado automation, Moxie affordability,
but simpler and calmer.
```

## Pricing Direction

| Plan | Suggested Shape |
|---|---|
| Free | 3 active clients, 3 proposals, 3 contracts, 3 invoices, basic pipeline, portal preview. |
| Pro | $15-$25/month, unlimited core docs, e-sign, Stripe payments, client portal, basic automations. |
| Team | $39-$49/month, up to 5 users, advanced automations, portal branding, reporting, more AI. |

Pricing principle:

Do not make users upgrade just to complete the core flow:

```txt
Lead -> proposal -> contract -> invoice -> payment -> portal
```

## Manual Verification Still Needed

Before making public claims, verify:

| Claim | Why |
|---|---|
| Bonsai e-sign depth | Contracts exist, but exact signing/audit flow needs checking. |
| Bonsai pipeline gating | Could be a pricing differentiator. |
| HoneyBook Smart File flow | Main benchmark for 3-in-1 docs. |
| Dubsado workflow complexity | Needed before claiming "simpler than Dubsado." |
| Plutio proposal -> project/invoice automation | Directly overlaps Centralee's desired handoff. |
| Moxie lead -> proposal -> contract -> project flow | Main low-cost competitor. |
| FreshBooks contract/e-sign absence | Do not assume without checking. |

## Final Decision

Centralee should build the narrowest complete freelancer OS:

```txt
Lead form
-> Kanban pipeline
-> Proposal
-> Contract + e-sign
-> Invoice
-> Stripe payment
-> Project/tasks
-> Client portal
-> Basic handoff automations
```

Everything else should wait until this flow is real.

