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
npm test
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
```

Use `auth@auth.centralee.com` as the verified Brevo sender for account and
security email only. Use ZeptoMail for workspace transactional email from
`app@app.centralee.com`; the configured ZeptoMail host is `api.zeptomail.in`.

## Docs

- [Architecture](docs/architecture.md)
- [API Plan](docs/api.md)
- [Data Model](docs/data-model.md)
- [Project Git Workflow](docs/project-git.md)
- [Platform Design Spec](docs/superpowers/specs/2026-06-28-centralee-platform-first-design.md)
- [Initial Scaffold Plan](docs/superpowers/plans/2026-06-28-initial-scaffold.md)
