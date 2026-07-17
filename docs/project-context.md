# Centralee Project Context

Last reviewed: 2026-07-15

This document is a compact handoff brief for future ChatGPT/Codex sessions. It
captures what Centralee is, how the business operates, the current product and
technical setup, billing, email, and the main strategic constraints.

For detailed decisions, follow the linked source documents. This file is a
snapshot, not a replacement for the technical, product, or business docs.

## 1. Company in One Paragraph

Centralee is a platform-first SaaS workspace for independent freelancers. It
helps a freelancer manage the business side of work in one connected system:
leads, clients, proposals, contracts, invoices, payments, projects, meetings,
reminders, and client-facing links.

The core promise is: turn a lead into a signed, paid, managed project without
retyping information across a messy stack of tools.

```txt
Lead -> Pipeline -> Client -> Proposal -> Contract -> Invoice -> Payment -> Project -> Portal
```

## 2. Mission, Vision, and Positioning

**Mission:** Help freelancers run their business operations without relying on
spreadsheets, scattered reminders, disconnected documents, and client links.

**Vision:** Become the operating home for independent freelancers who want their
business to feel organized, professional, and under control.

**Positioning:** Centralee is a freelancer operating system, not just an
invoice tool, CRM, project-management app, accounting platform, or agency suite.

**Target customer:** Primarily an established solo freelancer or small
independent operator who sells services and already feels operational pain.
Good early segments include developers, designers, consultants, marketers,
writers, content operators, and other creative/service professionals.

**Product personality:** Practical, calm, professional, dependable, and
freelancer-first.

## 3. How We Operate

- Reliability and backend truth come before visual polish.
- Features should strengthen the lead-to-paid-project workflow or remove
  duplicated admin work.
- Keep the product simple enough for a solo freelancer; avoid early agency-suite
  complexity.
- Client-facing links and documents must feel clear and professional.
- Use familiar controls and useful empty states rather than clever interactions.
- Treat privacy, authorization, email deliverability, payments, and auditability
  as product requirements.

**Decision filter:** Does the feature help a freelancer win work, formalize work,
get paid, deliver work, or reduce duplicated administration? If not, delay it.

## 4. Current Product

The repository is an active product foundation, not a finished public SaaS.
Several account, CRM, document, money, project, meeting, reminder, email, and
billing flows are represented in the current app/API. Some planned features are
still incomplete or intentionally delayed.

### Main product areas

- Authentication, onboarding, workspace identity, username, and profile/avatar.
- Dashboard with business metrics, priorities, agenda, tasks, and reminders.
- CRM for leads, pipeline opportunities, clients, sources, follow-ups, and
  acquisition performance.
- Proposals with line items, templates, public review links, acceptance, and
  conversion into downstream work.
- Contracts with templates, sender signature, client e-signing, certificates,
  and audit trails.
- Invoices with line items, tax/discounts, payment parts, PDF/download, QR code,
  statuses, and payment instructions.
- Money tracking with income, payments, expenses, taxes, write-offs,
  adjustments, journal entries, and basic financial reports.
- Projects, tasks/subtasks, client relationships, project portals, meetings,
  Google Meet links, notifications, and reminders.
- Transactional email for account/security messages and freelancer-to-client
  workflow messages.
- Subscription billing, plan entitlements, usage limits, and billing settings.

### Explicitly later

Full accounting, banking/cards, website builder, galleries, LMS, support
ticketing, heavy white-labeling, and native mobile apps are not near-term
priorities. Agency functionality should wait until the solo workflow is strong.

See [Product Feature Inventory](product/feature-inventory.md) for the detailed
Current/Planned/Later list.

## 5. Technology and Architecture

| Area | Technology / service | Role |
| --- | --- | --- |
| Web app | React, TypeScript, Vite | Authenticated freelancer application |
| Landing site | React, TypeScript, Vite, Vite SSG | Public marketing and SEO pages |
| Admin app | React, TypeScript, Vite | Internal control plane |
| UI | Tailwind CSS, Radix/shadcn-style primitives, Base UI, Lucide | Accessible product interface |
| Client data | TanStack Query | API cache and request state |
| Forms/validation | React Hook Form, Zod | Form handling and shared contracts |
| Animations | Motion/Framer Motion, Auto Animate | Product and landing-page motion |
| API | Cloudflare Worker | Authenticated backend boundary and business logic |
| Database | Firebase Firestore | Workspace-scoped business data |
| Authentication | Firebase Auth | Google, email/password, and email-link sign-in |
| Image uploads | ImageKit | Direct browser uploads using Worker-issued signatures |
| Account/security email | Brevo | Centralee user lifecycle and security emails |
| Workspace email | Zoho ZeptoMail | Client-facing transactional emails |
| Calendar/meetings | Google Calendar API and Google Meet conference data | Confirmed meeting artifacts |
| India subscription billing | Razorpay | INR monthly/annual subscriptions and Founder order |
| International subscription billing | Dodo Payments | USD monthly/annual subscriptions and international Founder checkout |
| Hosting/deployment | Cloudflare Pages and Cloudflare Workers | Frontends and API deployment |

### Runtime topology

```txt
Browser
  -> Cloudflare Pages web app (app.centralee.com)
  -> HTTPS API with Firebase ID token
  -> Cloudflare Worker (apifreelancer.centralee.com)
  -> Firebase Auth / Firestore / ImageKit / email providers / billing providers
```

### Hosting and deployment

- Web app Cloudflare Pages project: `app-centralee`.
- Landing page Cloudflare Pages project: `landing-centralee`.
- Admin Cloudflare Pages project: `admin-centralee`.
- API Worker: `centralee-freelancer-api`.
- Production web app URL: `https://app.centralee.com`.
- Production API URL: `https://apifreelancer.centralee.com`.
- Firebase project: `centralee-app`.
- Worker scheduled job: every five minutes for eligible reminders/automation.
- Deployment is handled by `./deploy.sh`; it builds the monorepo, verifies the
  Worker preview/health endpoint, deploys the Worker, then deploys all three
  Pages projects.

Business data must go through the Worker. The browser must not write business
data directly to Firestore. Files are uploaded directly from the browser to
ImageKit after the Worker verifies identity and workspace permissions.

Secrets belong in Wrangler secrets or local ignored environment files. Never
put API keys, private keys, payment secrets, or deployment credentials in this
document or in git.

## 6. Email System

Email is split by responsibility and routed through an internal email layer.
Product modules should not call providers directly.

| Category | Provider | Sender | Typical recipients |
| --- | --- | --- | --- |
| Account and security | Brevo | `auth@auth.centralee.com` | Centralee users |
| Workspace/client transactions | Zoho ZeptoMail | `app@app.centralee.com` | Clients and external contacts |

Brevo handles welcome, verification, password reset, login/security alerts,
account changes, and Centralee workspace invitations.

ZeptoMail handles proposal, contract, invoice, project, file-share, client
portal, meeting, and reminder emails. The first version is transactional only;
it is not a newsletter, bulk marketing, inbox, or CRM automation platform.

The intended internal flow is:

```txt
Product module -> Email service -> Router -> Provider adapter -> Provider webhook -> emailEvents
```

Email events should track queued, sending, sent, delivered, opened, clicked,
deferred, bounced, complained, suppressed, and failed states. Sends should be
idempotent and provider webhooks must be verified.

Client portals use short-lived magic links plus a human-friendly secret. Store
token/secret hashes, not raw secrets. If a client loses access, regenerate the
link rather than exposing a permanent client password.

## 7. Plans, Subscriptions, and Entitlements

The following entitlements are enforced in `packages/shared/src/billing.ts` and
are the technical source of truth. Prices are the current commercial settings
and remain subject to validation.

### Working public prices

| Plan | India monthly | International monthly | Annual billing | Type / status |
| --- | ---: | ---: | --- | --- |
| Free | ₹0 | $0 | — | Free tier |
| Basic | ₹499 | $7 | 10× monthly price | Paid solo tier |
| Operational | ₹999 | $15 | 10× monthly price | Recommended default |
| Pro | ₹1,999 | $29 | 10× monthly price | Highest regular solo tier |
| Founder Edition | ₹8,000 | $88 | — | One-time lifetime solo offer; limited seats |
| Agency | ₹4,999 | $59 | Not currently published for checkout | Waitlist/future team tier |

Annual plans currently represent roughly a 17% discount. Founder Edition has
the highest solo entitlements but does not include team seats, future standalone
products, resale, or third-party use as an add-on.

### Enforced feature limits

| Capability | Free | Basic | Operational | Pro | Founder | Agency |
| --- | --- | --- | --- | --- | --- | --- |
| Active clients | 3 | 10 | Unlimited | Unlimited | Unlimited | Unlimited |
| Monthly documents | 3 | Unlimited | Unlimited | Unlimited | Unlimited | Unlimited |
| Monthly client emails | 0 | 50 | 250 | 1,000 | 1,000 | 2,500 |
| Client management | No | Yes | Yes | Yes | Yes | Yes |
| Digital signatures | No | Yes | Yes | Yes | Yes | Yes |
| Client portals | Yes | Yes | Yes | Yes | Yes | Yes |
| Meeting scheduling | No | No | Yes | Yes | Yes | Yes |
| Automated follow-ups | No | No | Yes | Yes | Yes | Yes |
| Recurring invoices | No | No | Yes | Yes | Yes | Yes |
| Workflow recipes | No | No | Yes | Yes | Yes | Yes |
| Advanced workflow recipes | No | No | No | Yes | Yes | Yes |
| Custom branding | No | No | No | Yes | Yes | Yes |
| Advanced reports | No | No | No | Yes | Yes | Yes |
| Collaborators | 1 | 1 | 1 | 1 | 1 | 5 |

Subscription intervals supported in code are monthly, annual, and lifetime.
India checkout is routed to Razorpay; non-India checkout is routed to Dodo
Payments. Subscription state is stored against the workspace and synchronized
from provider events. Client invoice payment instructions are a separate
product concern and should not be confused with subscription billing.

## 8. Business Model and Growth

### Revenue model

Primary revenue is subscription SaaS:

- monthly subscriptions
- annual subscriptions
- one-time Founder Edition payments

Possible later revenue includes payment-processing markup, paid templates, AI
usage add-ons, team seats, and premium support. Do not depend on payment markup
at launch.

### Economics to watch

- Target main ARPA: roughly $24–$29/month.
- Target gross margin: 80%+.
- Target monthly logo churn: below 5%.
- Target early CAC payback: under 6 months.
- Target LTV:CAC once paid acquisition is appropriate: 3:1+.

Main costs are Cloudflare, Firebase, email, ImageKit/file storage, payment
processing, Worker usage, support time, and any future AI usage. Support time is
a real cost even when founder-led.

### Go-to-market direction

Start with intent-driven SEO pages, comparison pages, templates, freelancer
communities, founder outreach, customer interviews, and referrals through
client-facing links. Avoid paid ads until onboarding, activation, churn, and
pricing are validated.

The strongest willingness-to-pay comes from connected proposal-to-contract-to-
invoice flow, e-signing, payment status/reminders, polished client-facing
documents, and follow-up visibility.

## 9. Roadmap Boundaries

### Highest priority

Authenticated workspace foundation, leads/pipeline, CRM records, proposals,
contracts/e-signing, invoices/payments, simple projects, client portal links,
transactional email, and reminders.

### Next tier

Templates, recurring billing, scheduling, time tracking, expenses, basic
reporting, workflow recipes, and workflow-aware AI drafting.

### Do not prioritize yet

Full accounting, banking/cards, website building, galleries, LMS, support
tickets, heavy white-labeling, native mobile apps, and agency complexity.

## 10. Important Links and Source Documents

- [Vision and Mission](strategy/vision-and-mission.md)
- [Company Strategy](strategy/company-strategy.md)
- [Positioning](strategy/positioning.md)
- [Product Overview](product/product-overview.md)
- [Product Feature Inventory](product/feature-inventory.md)
- [Architecture](technical/architecture.md)
- [API Plan](technical/api.md)
- [Data Model](technical/data-model.md)
- [Email System](technical/email-system.md)
- [Pricing Strategy](business/pricing-strategy.md)
- [Willingness to Pay](business/willingness-to-pay.md)
- [Unit Economics](business/unit-economics.md)
- [Git Workflow](operations/git-workflow.md)

## 11. Handoff Rules for Future Sessions

1. Read this file plus the relevant detailed source document before making a
   product or architecture decision.
2. Treat source code as authoritative for implemented behavior, especially
   plan entitlements, routes, environment names, and provider integrations.
3. Treat strategy and pricing docs as working assumptions unless explicitly
   marked implemented or enforced in code.
4. Preserve the freelancer-first lead-to-paid-project workflow.
5. Check `git status` before changing files and avoid overwriting unrelated user
   changes.
