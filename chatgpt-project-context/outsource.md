# Centralee — External Services and Integrations

This file lists services Centralee relies on outside its own codebase. Credentials, account IDs, product IDs, and webhook secrets are intentionally excluded; they belong only in Cloudflare/Worker environment secrets.

| Service | Why it is used | How Centralee uses it | Key boundary |
| --- | --- | --- | --- |
| Cloudflare Pages | Frontend hosting | Hosts the Vite-built web, agency, landing, and admin applications. | Static app delivery; no secrets in browser builds. |
| Cloudflare Workers | API + scheduled backend | Hosts `apifreelancer.centralee.com`; runs request routing and five-minute automations. | Backend authority for provider secrets and private business actions. |
| Firebase Authentication | User identity | Frontend uses Firebase client auth; Worker verifies Firebase ID tokens and creates email action links. | ID token proves identity only; Worker checks workspace authorization separately. |
| Firebase Firestore | Primary app data | Worker reads/writes workspace-first application data via Firestore REST and service-account access tokens. | Browser should not directly own business-data writes. |
| Google service account / OAuth APIs | Server access to Google APIs | Worker obtains Google access tokens for Firestore and Calendar operations. | Service account credentials are Worker secrets. |
| Google Calendar + Google Meet | Meeting coordination | Confirming a public meeting creates a Calendar event with Meet conference data, then emails both parties. | Calendar permissions/delegation must be configured externally. |
| Google Drive | File storage/linking | Browser uploads file bytes directly to Drive; Worker records workspace/project metadata and folder IDs. | Centralee stores metadata, not file bytes; Drive permission policy controls public deliverables. |
| ImageKit | Image upload/delivery | Worker can issue short-lived upload authorization; browser uploads directly and Worker stores metadata. | Do not proxy image binaries through the Worker. |
| Brevo | Account/auth email | Sends signup, login, password-help, and welcome messages from the auth sender identity. | Only Centralee user/account mail; not client workflow mail. |
| Zoho ZeptoMail | Workspace transactional email | Sends proposals, contracts, invoices, project portal, feedback, meeting, and reminder messages. | Client-facing mail; governed by plan email quotas. |
| Razorpay | Subscription billing | Supports India-oriented subscription checkout, subscription state, webhooks, and controlled live smoke checks. | Server-side keys/webhook verification only. |
| Dodo Payments | Subscription billing | Supports product-based checkout/subscription processing, including international pricing/product IDs. | Server-side API key/webhook verification only. |
| WordPress + Contact Form 7 | Website lead intake | The optional WordPress plugin forwards successful Contact Form 7 submissions to Centralee’s public lead endpoint. | A workspace-specific key is generated once, hashed in Firestore, and can be rotated. |

## Integration flows

### Authentication

```txt
Browser → Firebase Auth → Firebase ID token → Worker
Worker → Firebase identity verification / email action link → Brevo → user
```

### Application data

```txt
Browser → Worker (authenticated API request) → Firestore REST API
```

### Client files

```txt
Browser → Google Drive upload
Browser → Worker → Firestore file metadata
```

ImageKit is designed similarly: authorize with the Worker, upload directly from the browser, then record metadata.

### Meeting confirmation

```txt
Client public project page → Worker → Firestore pending meeting
Freelancer confirms → Worker → Google Calendar/Meet → Firestore confirmed meeting → ZeptoMail
```

### Billing

```txt
Workspace → Worker checkout endpoint → Razorpay or Dodo Payments
Provider webhook → Worker → Firestore billing record/entitlements
```

### WordPress lead capture

```txt
Contact Form 7 submission → Centralee WordPress plugin
  → public Worker endpoint with workspace ID + connection key
  → Worker verifies SHA-256 hash → creates workspace lead in Firestore
```

## Configuration rules

- `.env.example` lists required variable names for local setup only. Never commit real credentials there.
- Worker deployment configuration has non-secret routing/default variables; secret values must be configured with Wrangler/Cloudflare secrets.
- Firebase public app configuration may be exposed to the browser as normal Firebase client configuration, but service-account material and provider API keys must never be exposed.
- Billing provider mode must be explicit (`test` versus `live`); production smoke-test controls should be disabled except for a deliberate, time-bounded operational test.
- If provider behaviour changes, update the integration boundary in the Worker rather than teaching frontends provider-specific credentials or payload formats.

## What Centralee does not outsource to the browser

The browser never receives email API keys, payment secrets, Google service-account credentials, ImageKit private signing keys, or unchecked permission to write arbitrary workspace data. The Worker retains those responsibilities.

