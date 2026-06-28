# Centralee Platform-First Design

Date: 2026-06-28

## Decision

Centralee will use a platform-first scaffold. The repository structure, route
groups, shared packages, and documentation should reserve clear places for every
major product module from day one.

The first implementation should still be MVP-focused. Platform-first means the
system has stable boundaries early; it does not mean every module is fully built
immediately.

## Product Goal

Centralee is a freelancer operating workspace covering:

- CRM
- Lead pipeline
- Invoice creation and sending
- Contract creation and sending
- Money tracking
- Meetings
- Client-side links
- Email-based client movement

The product should help a freelancer move a client from lead to agreement,
delivery, invoice, payment, and ongoing relationship management.

## Domains

Production domains:

- `app.centralee.com` for the web app
- `apifreelancer.centralee.com` for the Worker API

Initial app behavior:

- Opening `app.centralee.com` redirects to `/login` when unauthenticated.
- Authenticated users land at `/dashboard`.

## Architecture

The frontend will be a React and TypeScript app hosted on Cloudflare Pages.

The backend boundary will be a Cloudflare Worker. The frontend should send
business requests to the Worker instead of directly writing to Firestore.

Firebase Auth will provide identity. Firestore will store product data. ImageKit
will store images and files through direct browser uploads signed by the Worker.

## Stack

Recommended stack:

- React
- TypeScript
- Vite
- Cloudflare Pages
- Cloudflare Workers
- Firebase Auth
- Firebase Firestore
- ImageKit
- Zod
- TanStack Query
- React Hook Form
- Tailwind CSS
- Radix/shadcn-style UI primitives

## Repository Shape

The future scaffold should use a monorepo:

```txt
apps/
  web/
  worker/
packages/
  shared/
  config/
docs/
```

Planned route/module placeholders in `apps/web`:

```txt
login
dashboard
clients
leads
invoices
contracts
money
meetings
client-links
email
settings
```

Planned Worker API route groups:

```txt
auth
workspaces
clients
leads
invoices
contracts
money
meetings
client-links
email
uploads
settings
```

## Data Flow

Standard data flow:

1. User signs in through Firebase Auth in the web app.
2. Web app receives a Firebase ID token.
3. Web app calls the Worker with the ID token.
4. Worker verifies identity.
5. Worker checks workspace membership and role.
6. Worker validates request data.
7. Worker reads or writes Firestore.
8. Worker returns normalized JSON.

## Image Flow

Image flow:

1. Web app asks Worker for an ImageKit upload signature.
2. Worker verifies the user and workspace permission.
3. Worker returns short-lived upload auth values.
4. Browser uploads directly to ImageKit.
5. Browser sends ImageKit metadata to Worker.
6. Worker stores file metadata in Firestore.

The Worker should not proxy image bodies.

## Initial Build Order

Recommended first build order:

1. Repository and tooling scaffold.
2. Web app shell with `/login` and `/dashboard`.
3. Worker API shell with health and authenticated session route.
4. Firebase Auth integration.
5. Shared validation and types package.
6. Workspace data model.
7. Clients module.
8. Lead pipeline module.
9. Invoice draft module.
10. ImageKit signature flow.
11. Client link foundation.

## Non-Goals For First Scaffold

The first scaffold should not implement:

- Full invoice PDF generation.
- Full contract signing.
- Payment collection.
- Advanced email automation.
- Calendar provider sync.
- Accounting-grade money reports.

These modules should have placeholders and documented boundaries, not production
business logic.

## Git Continuity

The project should use local git as the durable internal system for future Codex
sessions.

Expected behavior:

- Docs and decisions are committed.
- Every future scaffold or implementation unit ends with a focused commit when
  verification is possible.
- Sessions begin by checking git status and recent commits.
- Chat history is helpful context, but git is the source of truth.

## Review Status

This design is ready for Apoorv review before code scaffolding begins.
