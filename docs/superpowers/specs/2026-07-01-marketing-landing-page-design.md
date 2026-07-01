# Marketing Landing Page Design

## Goal

Create a public landing page for `centralee.com` that introduces the full
current Centralee product surface, routes visitors into
`app.centralee.com/signup` or `app.centralee.com/login`, and positions
Centralee as an all-in-one freelancer operating system rather than a narrow CRM
or invoice tool.

## Product And Domain Split

The product should be split by host:

- `centralee.com`
  Public marketing surface
- `app.centralee.com`
  Authenticated product application

The app subdomain keeps its current behavior:

- `/`
  Smart redirect to `/dashboard` for authenticated users or `/login` for guests
- `/login`
  Product login
- `/signup`
  Product signup

The marketing domain should not become a second app shell. Its job is to
explain the product, qualify the visitor, and send them into the app domain.

## Core Product Story

The landing page should present Centralee as:

`One place to run the full freelancer business: leads, pipeline, CRM, clients,
projects, invoices, contracts, payments, meetings, and client-facing delivery.`

The product story must reflect the actual app structure already present in the
codebase:

- `Dashboard`
  Business command center with metrics, urgent items, calendar events, manual
  reminders, and meeting notifications
- `Leads`
  Raw lead capture with source attribution and qualification before promotion
- `Pipeline`
  Opportunity flow, source management, source mix, stage mix, and source spend
  planning
- `CRM`
  Unified relationship hub across leads, clients, projects, invoices,
  contracts, payments, and timeline activity
- `Clients`
  Converted client overview with revenue, outstanding balance, source, and
  project linkage
- `Projects`
  Client-linked or standalone projects with value, deadlines, hours, tasks, and
  subtasks
- `Invoices`
  Standalone or linked invoices with editable sender and recipient snapshots,
  due dates, notes, and selected payment methods
- `Proposals`
  Client-ready proposal workflow positioned between qualified pipeline work and
  contract creation
- `Contracts`
  Contract creation and send flow positioned around templates, recipient
  tracking, and linked project or invoice context
- `Payments`
  Money tracking positioned around overdue, expected, target, and achieved
  revenue
- `Settings`
  Billing identity, invoice defaults, tax defaults, payment methods, and
  meeting availability
- `Public project portal`
  Client-facing project surface tied to project URLs
- `Meeting booking`
  Client request flow from the public portal with freelancer review and Google
  Meet confirmation
- `Auth and onboarding`
  Signup, login, magic-link action flow, username, freelancer type, and avatar
  setup

The page should cover all of these, but the copy must be calibrated to current
depth. It should not imply features that do not exist yet, such as automated
signing acceptance, advanced team workflows, or fully automated payments.

## Audience

Primary audience:

- Solo freelancers
- Client-service professionals
- Independent developers
- Designers
- Marketers
- Consultants
- Writers and operators who run delivery work for clients

Secondary audience:

- Very small service teams evaluating the product, even though the current
  product voice should still feel freelancer-first

## Positioning

The page should avoid the generic "business management software" framing.

Recommended framing:

`Centralee is the freelancer operating system for everything between a new lead
and final payment.`

Supporting points:

- It replaces scattered tools and manual follow-up habits
- It helps freelancers look more professional
- It gives one operational home for client work
- It covers both internal operations and client-facing delivery surfaces

## Messaging Rules

The copy should:

- Speak directly to freelancers
- Use concrete workflow language such as `lead`, `client`, `project`,
  `invoice`, `contract`, `meeting`, and `payment`
- Repeatedly emphasize that Centralee replaces scattered spreadsheets, inbox
  threads, and disconnected tools
- Show how one workflow hands off to the next
- Present the product as calm, practical, and operational

The copy should avoid:

- Generic enterprise language
- Unverifiable scale claims
- AI-led positioning
- Claims that contracts are fully e-signature or acceptance-automated unless
  that capability is implemented
- Claims that payments are gateway-native if the product is currently tracking
  methods and payment state rather than processing funds itself

## CTA Strategy

The marketing page should always push users into the app domain.

Primary CTA:

- `Start your 14-day free trial`
  Link to `https://app.centralee.com/signup`

Secondary CTA:

- `Login`
  Link to `https://app.centralee.com/login`

Header utility CTA:

- `Open app`
  Link to `https://app.centralee.com/`

`Open app` is the lowest-risk way to support existing users because the app
already decides whether to send them to `/dashboard` or `/login`.

V1 should not depend on cross-subdomain auth detection to swap `Login` into
`Dashboard`. If shared-session detection is added later, the label can become
dynamic, but the initial landing page should work without that dependency.

## Required Page Structure

The page should use this order:

1. Header
2. Hero
3. Problem section
4. Product operating-system section
5. Full feature grid
6. Workflow section
7. Client-facing professionalism section
8. Trust and process section
9. Trial CTA section
10. FAQ
11. Final CTA
12. Footer

Each section has a clear job. The page should not bury features in a long wall
of cards without first telling the visitor what Centralee replaces and how the
workflow fits together.

## Section Design

### Header

Header contents:

- Centralee logo
- `Features`
- `How it works`
- `FAQ`
- `Login`
- Primary button: `Start free trial`

The header should stay minimal. `Pricing` can be added only if there is a real
pricing page ready to support it.

### Hero

Hero job:

- State who Centralee is for
- State that it covers the full freelancer business
- Make the destination action obvious

Recommended headline direction:

`Run your entire freelance business in one place.`

Recommended supporting line:

`Centralee brings leads, pipeline, clients, projects, invoices, contracts,
payments, meetings, and client delivery into one calm workspace.`

Hero CTA row:

- Primary: `Start your 14-day free trial`
- Secondary: `Open app`

Hero visual:

- Main dashboard view as the anchor
- Supporting preview chips or inset panels for invoices, projects, and meeting
  requests

The hero visual should communicate that this is an operating system, not a
single-purpose tool.

### Problem Section

This section should describe the freelancer's current state:

- Leads sit in messages and notes
- Follow-ups get missed
- Projects and invoices live in different places
- Clients experience inconsistent handoffs
- Meetings and deadlines are hard to track

The section should lead naturally into the claim that Centralee centralizes
everything.

### Product Operating-System Section

This section should summarize the full system before feature-by-feature detail.

Recommended framing:

`From first inquiry to paid work, every step runs through one system.`

This section should show the major workflow chain:

`Lead -> Pipeline -> Client -> Project -> Contract / Invoice -> Payment ->
Portal / Meeting follow-up`

It should also call out the dashboard and settings as cross-cutting layers:

- Dashboard keeps the freelancer oriented
- Settings power billing defaults, payment methods, and meeting availability

### Full Feature Grid

This section is mandatory because the user explicitly wants the full feature set
covered on the landing page.

The grid should group features into product suites instead of listing random
cards.

Recommended grouping:

- `Command center`
  Dashboard, calendar, urgent items, reminders, meeting approvals
- `Growth`
  Leads, source tracking, pipeline stages, source spend planning
- `Client operations`
  Clients, revenue tracking, project linkage, quality and balance visibility
- `Delivery`
  Projects, deadlines, tasks, subtasks, public project portals
- `Money`
  Invoices, payment methods, due dates, payment tracking, targets
- `Agreements and scheduling`
  Contracts, meeting availability, client meeting requests, Google Meet
  confirmation
- `Account setup`
  Signup, onboarding, profile, freelancer type, billing defaults, invoice
  defaults

Each card should describe:

- What the feature is
- Why it matters to a freelancer
- What job it replaces from the current tool stack

### Workflow Section

This should show one believable end-to-end scenario.

Recommended example narrative:

1. Capture a new lead
2. Qualify and move it through the pipeline
3. Convert it into a client
4. Create a client-linked project with tasks
5. Send a contract and invoice
6. Track payment status
7. Share a project portal and schedule a meeting if needed

The goal is to prove that the features form one coherent system rather than
isolated modules.

### Client-Facing Professionalism Section

This section should focus on what the client's experience looks like.

It should emphasize:

- Clear contracts
- Clean invoices
- Consistent project delivery
- Client-facing project links
- Controlled meeting requests

This is where the landing page should make the strongest professionalism claim.

### Trust And Process Section

The product appears early-stage, so trust should come from transparency instead
of scale theater.

This section should include:

- Short founder or builder framing
- Clear statement of who Centralee is for
- Transparent trial framing
- Privacy and security links
- Honest note that the workspace is designed for freelancers, not enterprise
  complexity

### Trial CTA Section

The trial section should explain what a user can realistically do during the
trial:

- Set up the workspace
- Add billing defaults and payment methods
- Capture leads
- Build a pipeline
- Create projects
- Draft invoices
- Share a client-facing project link

The section should not promise transformations that need months of usage.

### FAQ

The FAQ should answer:

- Who is Centralee for
- What features are included today
- Whether it replaces spreadsheets and separate tools
- How the trial works
- Whether a credit card is required
- Whether existing users still log in through the app subdomain
- How client portals and meeting requests work
- Whether payment processing is built in or managed through invoice/payment
  tracking and saved payment instructions

### Footer

The footer should include:

- `Login`
- `Start free trial`
- `Privacy`
- `Terms`
- `Security`
- `Contact`
- `Help`

## Feature Coverage Matrix

The landing page should explicitly cover every current module with honest
positioning:

- `Dashboard`
  Present as the command center for metrics, deadlines, reminders, and meeting
  approvals
- `Leads`
  Present as raw lead capture with source tracking
- `Pipeline`
  Present as qualification, stage tracking, and acquisition source management
- `Clients`
  Present as a client and revenue view after pipeline conversion
- `Projects`
  Present as structured delivery with tasks, deadlines, and value tracking
- `Invoices`
  Present as flexible invoice drafting with linked project context and saved
  payment methods
- `Proposals`
  Present as client-ready proposal workflows connected to pipeline and client
  work
- `Contracts`
  Present as reusable agreement workflows and status tracking
- `Payments`
  Present as payment visibility, overdue tracking, and revenue targets
- `Settings`
  Present as the place to configure business identity, invoice defaults,
  payment instructions, and meeting availability
- `Public project portal`
  Present as the client-facing surface for project context and meeting requests
- `Meetings`
  Present as request, review, confirm, and schedule, not as an always-on
  auto-booking calendar
- `Auth and onboarding`
  Present as quick setup for freelancer identity and workspace basics

## Design Direction

The visual direction should match the app's existing brand personality:

- Practical
- Calm
- Professional

The landing page should still feel more polished than the product app, but it
should not look like a startup-template marketing site disconnected from the
application.

Recommended direction:

- Light background
- Strong typography
- Product-first visuals
- Minimal decorative illustration
- Real module previews instead of abstract diagrams wherever possible

The visuals should prioritize:

- Dashboard
- Pipeline
- Projects
- Invoices
- Public project portal / meetings

## Content Guardrails

Do not claim:

- Large customer counts
- Measurable time saved without evidence
- Native payment-gateway processing if not implemented
- Full contract signature automation if not implemented
- Advanced collaboration or multi-user team operations beyond the current
  freelancer-first scope

Do claim:

- One workspace for the freelancer business
- Clear module coverage across the client lifecycle
- Client-facing project links and meeting-request flows
- Saved billing defaults and payment instructions
- Practical setup for solo operators

## Implementation Notes

Recommended implementation direction:

- Add a dedicated public landing page route for the marketing host
- Keep app host behavior unchanged
- Reuse the existing app for routing and deployment where practical
- Make all marketing CTAs point to the app subdomain

The implementation should preserve the current authenticated app routes and
should not weaken the existing app-domain redirect behavior.

## Success Criteria

The design is correct when:

- A new visitor immediately understands Centralee is for freelancers
- The page clearly covers the whole product surface
- The features read as one system, not a random bundle
- Existing users can still get into the app without friction
- The copy does not overstate unfinished capabilities
- The CTA path cleanly routes to `app.centralee.com`
