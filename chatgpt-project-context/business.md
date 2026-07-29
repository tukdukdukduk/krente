# Centralee — Business Context

## What Centralee is

Centralee is a SaaS operating workspace for independent service professionals. It helps a freelancer run client work from first enquiry through delivery and payment without stitching together separate CRM, proposal, contract, invoice, project, and client-portal tools.

The core promise is:

```txt
Lead → Pipeline → Proposal → Contract → Invoice → Payment → Project → Client portal
```

The product should feel calm, capable, and practical—not like a noisy enterprise suite or a generic project-management dashboard.

## Target customer

The primary customer is an established solo freelancer or independent operator who sells services and already experiences operational friction. Good early fits include web designers/developers, consultants, marketers, writers, creative service providers, and other service freelancers moving beyond spreadsheets and disconnected tools.

The first customer is deliberately not the newest side-hustle freelancer: that segment is highly price-sensitive and has a high churn risk. The highest-value early customer already pays for at least one business tool and feels the cost of missed follow-ups, retyping documents, payment chasing, or an unprofessional client experience.

## Problem and positioning

Freelancers commonly keep leads, contracts, proposals, invoices, payments, projects, files, and client communication in separate products. The result is duplicate work and weak follow-through.

Centralee positions itself as a **freelancer operating system**:

- More connected than a standalone invoicing or contract tool.
- Less heavy and less setup-intensive than an agency CRM/workflow suite.
- More operationally useful than a generic task tool.
- Unified client-facing links for proposals, signing, project access, feedback, and meetings.

Core messaging:

- Turn leads into paid projects.
- Keep clients, documents, payments, and projects connected.
- Run the business side of freelancing from one calm workspace.
- Spend less time on admin work and more time delivering paid work.

## Product boundaries

Priority is the lead-to-paid-project workflow. The product is **not** intended to become full accounting software, a banking product, website builder, generic PM platform, LMS, support desk, or a complex agency suite at this stage.

Current/near-term product areas:

- Authentication, onboarding, profile, workspace, and settings.
- CRM, clients, leads, sources, and sales pipeline.
- Proposals, contracts with digital signing, invoices, payment tracking, and money records.
- Projects, tasks (list/Kanban/Gantt), project budgets, Drive-backed files, and client portals.
- Meetings, Google Meet creation, notifications, feedback requests/forms, community, and automations.
- Billing, plans, entitlement checks, usage limits, and an admin surface.

Later or deliberately deferred: full accounting, banking/cards, native mobile apps, broad white-labelling, template marketplace, bulk marketing email, and advanced agency complexity.

## Pricing and packaging

Pricing below is the working public shape. India and international prices are separate.

| Plan | India/month | International/month | Core purpose |
| --- | ---: | ---: | --- |
| Basic | ₹499 | $7 | Core manual workflow for a solo freelancer. |
| Operational | ₹999 | $15 | Recommended full solo workflow plus scheduling and automation. |
| Pro | ₹1,999 | $29 | Branding, advanced reports/recipes, higher email limit, priority support. |
| Agency | ₹4,999 | $59 | Up to five collaborators; only meaningful once team workflows are mature. |

There is also a Founders Edition: ₹8,000 once in India / $88 once internationally. It grants the highest solo entitlement with Pro-like fair-use limits, not team seats or future unrelated products. Founder availability is intentionally limited.

The implemented plan rules are:

| Capability | Basic | Operational | Pro / Founder | Agency |
| --- | --- | --- | --- | --- |
| Active clients | 10 | Unlimited | Unlimited | Unlimited |
| Client emails/month | 50 | 250 | 1,000 | 2,500 |
| Digital signatures + portals | Yes | Yes | Yes | Yes |
| Scheduling, follow-ups, recurring invoices, tasks | No | Yes | Yes | Yes |
| Workflow recipes | No | Standard | Advanced | Advanced |
| Custom branding + advanced reports | No | No | Yes | Yes |
| Collaborators | 1 | 1 | 1 | 5 |

Operational is the default recommendation. Agency should not drive roadmap decisions before the solo workflow is strong.

## Revenue model and economics

The launch model is subscription SaaS: monthly and annual plans. Payment-processing markup, AI add-ons, paid templates, team seats, and premium support are possible later but are not launch dependencies.

Working economic targets:

| Metric | Working target |
| --- | --- |
| Main ARPA | $24–$29/month |
| Starter ARPA | $12–$15/month |
| Gross margin | 80%+ |
| Monthly logo churn | Under 5% |
| CAC payback | Under 6 months in the early stage |
| LTV:CAC | 3:1+ once paid acquisition begins |

The main variable costs are payment processing, transactional email, Firestore and Worker usage, file storage/bandwidth, and especially support time. A working Pro-account COGS estimate is $2.12–$8.75/month; support is the major controllable cost. Keep entry plans self-serve and storage/AI usage bounded so costs cannot outrun subscription revenue.

The key LTV relationship is:

```txt
LTV = ARPA × gross margin ÷ monthly churn
```

Annual plans matter because they improve cash flow and retention. Payment-processing fees should be passed through rather than absorbed by Centralee.

## Go-to-market and validation

Early acquisition should be low-CAC: intent-driven SEO, comparison pages, templates, freelancer communities, founder outreach, customer interviews, and referrals created by client-facing links. Avoid paid ads until onboarding, activation, churn, and pricing are understood.

Validate willingness to pay with established solo freelancers. High-value reasons to buy are conversion from proposal to contract/invoice, signing, payment reminders, client portals, polished documents, and a dashboard that exposes follow-up work. Generic tasks, notes, simple contact records, and theme controls do not justify a subscription by themselves.

Validation goals:

- 20 customer interviews.
- 10 strong-fit prospects.
- 5 beta participants.
- 3 people willing to pay or commit to a paid beta.
- Repeated acceptance of one price range, with payment or a setup commitment as the meaningful signal.

## Decision filter

Before adding a feature, ask whether it helps the freelancer win work, formalize it, get paid, or deliver it; whether it removes duplicate admin; whether it strengthens the core chain; and whether it stays simple for a solo freelancer. If not, defer it.

