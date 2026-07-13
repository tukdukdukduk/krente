# Product Feature Inventory

This is the canonical product feature list for Centralee Freelancer. It captures
large modules and small supporting features so planning does not lose details
like reminders, tasks, templates, public links, statuses, or settings.

Status labels:

- Current: represented in the current app, API schema, route structure, or UI flow.
- Planned: part of the intended product but not yet complete enough to treat as shipped.
- Later: intentionally delayed until the core freelancer workflow is strong.

## Core Workflow

```txt
Lead -> Pipeline -> Client -> Proposal -> Contract -> Invoice -> Payment -> Project -> Portal
```

## Account, Auth, and Onboarding

| Feature | Status | Notes |
|---|---|---|
| Login and signup | Current | Public auth routes. |
| Google sign-in | Current | Firebase Auth provider. |
| Email link sign-in | Current | Signup, login, password help, welcome intents. |
| Session endpoint | Current | Worker session boundary. |
| Onboarding status | Current | Profile, freelancer type, username, avatar, complete. |
| Freelancer type selection | Current | Developer, designer, consultant, marketer, writer, video editor, photographer, VA, and related types. |
| Username setup | Current | Public slug with reserved username validation. |
| Avatar upload | Current | ImageKit direct upload with Worker-issued auth. |
| Account profile editing | Current | Profile details and avatar updates. |
| Workspace identity | Current | Workspace ID and slug attached to session. |

## Dashboard and Workspace Overview

| Feature | Status | Notes |
|---|---|---|
| Business snapshot metrics | Current | Client load, invoice pressure, pipeline value, meetings, due-this-week signals. |
| Quick actions | Current | Calendar, task, and reminder actions. |
| Workflow shortcuts | Current | Projects, invoices, pipeline, contracts. |
| Priority feed | Current | Urgent items needing attention. |
| Agenda timeline | Current | Upcoming work chronologically. |
| Dashboard tasks | Current | Working checklist area. |
| Manual reminders | Current | Reminder records that feed dashboard and calendar. |
| Dashboard events | Current | Project deadline, invoice due, overdue, paid, meeting, manual reminder. |
| Page tours | Current | Guided product walkthroughs per route. |

## CRM, Leads, Pipeline, and Clients

| Feature | Status | Notes |
|---|---|---|
| CRM matrix | Current | Searchable leads, pipeline deals, and clients. |
| Activity timeline | Current | Cross-workspace relationship activity. |
| Lead creation | Current | Contact, source, value, notes, status, follow-up. |
| Lead statuses | Current | New, contacted, qualified, proposal sent, closed, lost, archived. |
| Lead follow-up date | Current | Next follow-up timestamp. |
| Lead source tracking | Current | Social, marketplace, referral, ads, organic, outbound, other. |
| Acquisition cost | Current | Cost attributed to source/lead. |
| Spend plans | Current | One-time, daily, weekly, monthly source spend. |
| Source performance | Current | Spend, revenue, clients won, conversion, ROAS, average deal value. |
| Pipeline stages | Current | New, contacted, qualified, proposal, won, lost. |
| Lost reason | Current | Captures why work was lost. |
| Promote lead to pipeline | Current | Moves lead into active funnel. |
| Convert lead to client | Current | Creates client relationship from lead. |
| Client directory | Current | Searchable clients with source, revenue, payment progress. |
| Client statuses | Current | Lead, active, archived. |
| Client revenue mix | Current | Shows contribution by account. |
| Public lead capture forms | Planned | Market-basic feature for inbound workflow. |
| Pipeline Kanban | Planned | Simple visual pipeline board. |

## Proposals, Contracts, and Documents

| Feature | Status | Notes |
|---|---|---|
| Proposal wizard | Current | Pricing, scope, timeline, terms. |
| Proposal statuses | Current | Draft, sent, accepted, declined, archived. |
| Proposal line items | Current | Description, quantity, unit price, total. |
| Proposal templates | Current | Software, design, branding, mobile, SEO/growth, retainer presets. |
| Public proposal link | Current | Client-facing review and response. |
| Proposal acceptance | Current | Signer name, email, typed signature, signed timestamp, IP. |
| Proposal conversion | Current | Create project, contract, and/or invoice. |
| Proposal email | Current | Workspace email template. |
| Contract studio | Current | Generates agreements from templates and linked data. |
| Contract statuses | Current | Draft, ready to send, sent, viewed, signed, voided. |
| Contract templates | Current | General service, SOW, retainer, NDA. |
| Sender signature | Current | Sender can sign before sending. |
| Public contract signing | Current | Secure signing token and expiry. |
| Signature certificate | Current | Signer, time, IP, user agent, content hash, signature hash, audit hash. |
| Contract audit trail | Current | Created, updated, sent, viewed, signed by sender, signed, voided. |
| Contract email | Current | Signing link with expiration. |
| Document version history | Planned | Useful later for contracts/proposals. |

## Invoices, Payments, and Money

| Feature | Status | Notes |
|---|---|---|
| Invoices | Current | Standalone, project-linked, contract-linked, project-and-contract-linked. |
| Invoice statuses | Current | Draft, sent, paid, overdue, void. |
| Invoice line items | Current | Description, quantity, unit price, total. |
| Tax, discount, total | Current | Stored invoice totals. |
| Sender/recipient snapshots | Current | Preserved billing details. |
| Payment method snapshots | Current | Preserved invoice payment instructions. |
| Payment parts | Current | Split payment schedule with pending/paid status. |
| Invoice PDF/download | Current | PDF modal exists. |
| QR code in PDF | Current | QR code for document/payment URLs. |
| Money ledger | Current | Income, payment, expense, tax, write-off, adjustment. |
| Linked money entries | Current | Client, lead, project, contract, invoice links. |
| Money summary | Current | Receivables, overdue, paid this month, expenses, tax, profit, cash position. |
| Accounting accounts | Current | Asset, liability, equity, income, expense. |
| Journal entries | Current | Balanced debit/credit entries. |
| P&L, balance sheet, cash flow | Current | Basic financial summaries. |
| Payment methods | Current | Bank transfer, UPI, PayPal, card, cash, other. |
| Recurring invoices | Current | Monthly, quarterly, and annual draft generation for entitled plans. |
| Full accounting | Later | Explicitly delayed. |
| Banking/cards | Later | Explicitly delayed. |

## Projects, Portal, Meetings, and Reminders

| Feature | Status | Notes |
|---|---|---|
| Projects | Current | Standalone and client-linked delivery projects. |
| Project statuses | Current | New, active, on hold, completed, archived. |
| Project tasks/subtasks | Current | To do, in progress, done with estimated hours. |
| Linked contract/invoice counts | Current | Delivery context. |
| Public project portal | Current | `/projects/:username/:projectSlug`. |
| Meeting requests | Current | Client name/email, time window, timezone. |
| Meeting statuses | Current | Pending, confirmed, declined, auto-declined, cancelled, completed. |
| Google Meet creation | Current | Calendar event and Meet link when configured. |
| Meeting emails | Current | Request, confirmed, declined, auto-declined, reminder. |
| 20-minute meeting reminder | Current | Scheduled reminder to client and freelancer. |
| Platform notifications | Current | Meeting request, contract signed, proposal accepted. |
| Notification read state | Current | Read/unread management. |
| Automated invoice reminders | Current | Due in 3 days, due today, and 1/3/7-day overdue reminders for entitled plans. |
| Proposal follow-up reminders | Current | Day 2 and day 5 follow-ups that stop when status changes. |
| Contract signing reminders | Current | Day 2 and day 5 reminders that stop when signed or voided. |

## Settings, Email, and Infrastructure

| Feature | Status | Notes |
|---|---|---|
| Business profile | Current | Name, contact, address, legal name, works solo. |
| Invoice defaults | Current | Currency, prefix, due days, notes, tax rates. |
| Payment methods | Current | Payment instructions for invoices. |
| Meeting booking settings | Current | Toggle and availability windows. |
| Auth emails | Current | Brevo for account/security email. |
| Workspace email | Current | ZeptoMail for transactional workspace email. |
| Cloudflare Worker API | Current | Backend boundary. |
| Firestore persistence | Current | Server-side business data. |
| Shared Zod schemas | Current | Common data contracts. |
| ImageKit signatures | Current | Direct upload flow. |
| Rate limiting | Planned | Architecture item. |
| Audit logging | Planned | Wider sensitive-action logging beyond contracts. |

## Later or Explicitly Delayed

- full accounting
- banking or cards
- website builder
- galleries
- LMS
- support ticketing
- heavy white-labeling
- native mobile apps

## Product Rule

Before adding a feature, ask whether it helps a freelancer win work, formalize
work, get paid, deliver work, or reduce duplicated admin. If it does not
strengthen that chain, delay it.
