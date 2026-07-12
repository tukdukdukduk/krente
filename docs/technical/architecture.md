# Centralee Architecture

## Product Shape

Centralee is a platform-first freelancer workspace. The first scaffold should make
space for every major future module without implementing all business logic on day
one.

Planned modules:

- Dashboard
- CRM clients
- Lead pipeline
- Invoices
- Contracts
- Money manager
- Meetings
- Client portal links
- Email system
- Settings

## Runtime Topology

```txt
Browser
  |
  | app.centralee.com
  v
Cloudflare Pages: React app
  |
  | HTTPS API calls with Firebase ID token
  v
Cloudflare Worker: apifreelancer.centralee.com
  |
  | Verified server-side access
  v
Firebase Auth / Firestore / ImageKit / Email Provider
```

## Frontend

The frontend should be a React and TypeScript app deployed to Cloudflare Pages.
It should redirect unauthenticated users to `/login`, then route authenticated
users into `/dashboard`.

The frontend may use Firebase Auth client SDK for sign-in state and ID token
creation. It should not write business data directly to Firestore. Business data
requests should go through the Cloudflare Worker.

Recommended frontend libraries:

- Vite for app build tooling
- React Router or TanStack Router for routing
- TanStack Query for API cache and request state
- React Hook Form for forms
- Zod for validation schemas shared with the API
- Tailwind CSS plus Radix/shadcn-style primitives for UI
- TanStack Table for dense business tables

## API Worker

The Worker is the backend boundary for Centralee. It should own:

- Firebase ID token verification
- Tenant and membership checks
- Request validation
- Firestore reads and writes
- ImageKit upload signature generation
- Email dispatch requests
- Rate limiting and abuse protection
- API-level caching where safe
- Audit logging for sensitive actions

Firestore access should happen server-side from the Worker. In Cloudflare Workers,
prefer Firestore REST APIs with service-account authentication or a Worker-compatible
library. Avoid depending on Node-only Firebase Admin SDK behavior in the Worker.

## Image Uploads

Image uploads should not pass through the Worker body. The flow should be:

1. Browser requests an upload signature from `apifreelancer.centralee.com`.
2. Worker verifies the Firebase ID token and workspace permissions.
3. Worker returns short-lived ImageKit auth parameters.
4. Browser uploads the file directly to ImageKit.
5. Browser sends the resulting ImageKit file metadata to the Worker.
6. Worker stores the metadata in Firestore.

This keeps Worker bandwidth low and avoids paying to proxy large binary uploads.

## Caching

Cloudflare caching should be conservative because most data is private workspace
data.

Safe caching candidates:

- Public client-portal shell assets
- Static app assets from Cloudflare Pages
- Firebase Auth public JWKS/cert metadata
- Low-risk reference data with tenant isolation

Do not cache private API responses globally unless the cache key includes the
authenticated workspace/user scope and the endpoint is explicitly designed for it.

## Security Model

The Worker should treat the Firebase ID token as identity proof only. Authorization
should be enforced by Centralee data:

- user id
- workspace id
- workspace membership
- role
- resource ownership or permissions

The frontend should never be trusted to choose a workspace or role without server
validation.

## Suggested Monorepo Shape

```txt
centralee/
  apps/
    web/
    worker/
  packages/
    shared/
    config/
  docs/
    README.md
    strategy/
    technical/
    product/
    design/
    business/
    research/
    operations/
```

This keeps the web app, Worker API, shared schemas, and documentation together
while leaving room for future packages.
