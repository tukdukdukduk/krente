# Centralee Freelancer

Centralee Freelancer is planned as a platform-first SaaS workspace for freelancers.
The app will combine CRM, lead pipeline management, invoices, contracts, money
tracking, meetings, client-side links, and email-based collaboration.

The production app is intended to run at:

- `app.centralee.com` for the web app
- `apifreelancer.centralee.com` for the API worker

This repository now contains the first platform scaffold. It is intentionally
thin: routes, package boundaries, shared schemas, and API response conventions are
in place before deeper product logic is added page by page.

## Planned Stack

- Web app: React, TypeScript, Vite
- Hosting: Cloudflare Pages
- API: Cloudflare Worker
- Auth: Firebase Auth
- Database: Firebase Firestore
- Image uploads: ImageKit direct upload with Worker-issued signatures
- Validation: Zod
- UI: Tailwind CSS with Radix/shadcn-style primitives
- Client data fetching: TanStack Query

## Monorepo

```txt
apps/
  web/      React app for app.centralee.com
  worker/   Cloudflare Worker API for apifreelancer.centralee.com
packages/
  config/   Shared route and product constants
  shared/   Shared Zod schemas and TypeScript types
docs/
  README.md
  strategy/     Vision, mission, positioning, and company strategy
  technical/    Architecture, API, data model, and email system notes
  product/      Product overview and positioning
  design/       Logo, design system, typography, UX, and UI rules
  business/     Pricing, willingness to pay, and unit economics
  research/     Market, customer, SEO, and competitor research
  operations/   Git workflow and operating notes
```

## First App Routes

The scaffold includes placeholders for:

- `/login`
- `/signup`
- `/dashboard`
- `/crm`
- `/pipeline`
- `/leads`
- `/clients`
- `/projects`
- `/invoices`
- `/contracts`
- `/payments`
- `/settings`

## Local Setup

Install Node.js 22.12 or newer, then run:

```sh
npm install
npm run dev
```

Useful commands:

```sh
npm run dev:web
npm run dev:worker
npm run typecheck
npm run check:release
npm run build
```

### Auth Setup

Firebase Auth must enable:

- Google provider
- Email/password provider
- Email link sign-in

Worker secrets are configured through Wrangler, not committed:

```sh
npx wrangler secret put BREVO_API_KEY -c apps/worker/wrangler.toml
npx wrangler secret put FIREBASE_CLIENT_EMAIL -c apps/worker/wrangler.toml
npx wrangler secret put FIREBASE_PRIVATE_KEY -c apps/worker/wrangler.toml
npx wrangler secret put FIREBASE_WEB_API_KEY -c apps/worker/wrangler.toml
npx wrangler secret put IMAGEKIT_PRIVATE_KEY -c apps/worker/wrangler.toml
npx wrangler secret put ZEPTOMAIL_API_KEY -c apps/worker/wrangler.toml
npx wrangler secret put CASHFREE_CLIENT_ID -c apps/worker/wrangler.toml
npx wrangler secret put CASHFREE_CLIENT_SECRET -c apps/worker/wrangler.toml
```

Use `auth@auth.centralee.com` as the verified Brevo sender for account and
security email only. Use ZeptoMail for workspace transactional email from
`app@app.centralee.com`; the configured ZeptoMail host is `api.zeptomail.in`.

## Docs

- [Docs Index](docs/README.md)
- [Vision and Mission](docs/strategy/vision-and-mission.md)
- [Positioning](docs/strategy/positioning.md)
- [Company Strategy](docs/strategy/company-strategy.md)
- [Market and Customer Research](docs/research/market-and-customer-research.md)
- [Customer Discovery Plan](docs/research/customer-discovery-plan.md)
- [Architecture](docs/technical/architecture.md)
- [Billing and Payment Operations](docs/technical/billing.md)
- [API Plan](docs/technical/api.md)
- [Data Model](docs/technical/data-model.md)
- [Product Overview](docs/product/product-overview.md)
- [Product Feature Inventory](docs/product/feature-inventory.md)
- [Design System](docs/design/design-system.md)
- [Pricing Strategy](docs/business/pricing-strategy.md)
- [Willingness To Pay](docs/business/willingness-to-pay.md)
- [Unit Economics](docs/business/unit-economics.md)
- [Project Git Workflow](docs/operations/git-workflow.md)
