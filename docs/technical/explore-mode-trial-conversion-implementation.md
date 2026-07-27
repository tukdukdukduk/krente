# Explore Mode and Trial Conversion Implementation

## Status

Implementation plan only. This document supersedes the pre-workspace gate described in `refundable-payment-verification-trial-plan.md` wherever the two plans conflict.

The ₹2 verification mechanics remain valid, but account and workspace creation now happen before payment verification so the user can explore Centralee first.

## Product outcome

Create a low-friction Explore mode that lets a new user:

- create an account and workspace;
- complete onboarding;
- navigate every product section;
- see realistic, clearly labelled mock data only in Dashboard, CRM, and Payments;
- see normal empty states in all other business sections;
- fill creation forms and experience the complete workflow;
- save approved account and workspace preferences;
- reach the final value-producing action before being asked to activate the trial;
- preserve completed form work while they finish ₹2 refundable verification;
- start a 15-day Pro trial for Freelancer or a 7-day Agency trial only after verified payment capture.

Explore mode must never pretend that mock records are the user's real business data. The conversion experience should feel like a fair exchange: the user first understands the product, then verifies a ₹2 refundable payment to save, publish, send, generate, import, upload, or otherwise create business value.

## Confirmed decisions

### Annotation 1 — mock data

- Show realistic mock data only in Dashboard, CRM, and Payments.
- Every mock-data surface must visibly say that the records are examples.
- Explain that adding the user's own business data requires starting the trial.
- Leads, Pipeline, Proposals, Clients, Feedback, Projects, Storage, Invoices, Contracts, and other business modules remain blank and use their real empty states.

### Annotation 2 — draft preservation

- Users may complete supported creation forms before activation.
- When the final action is gated, preserve the draft in the browser.
- After successful ₹2 verification, return to the same workflow and resume the final action without making the user re-enter data.

### Annotation 3 — editable settings

Allow Explore users to save:

- name and profile details;
- username;
- avatar;
- freelancer/agency profile type;
- theme;
- currency;
- timezone;
- notification preferences;
- invoice identity and branding preferences;
- tax-rate preferences;
- payment-method instructions;
- working hours and availability.

Do not allow Explore users to create external side effects through settings. WordPress credentials, Google Drive connections/uploads, external email changes, team invitations, and similar integrations remain trial-gated.

## Psychological conversion principles

The goal is to earn conversion through demonstrated value, not conceal restrictions.

### 1. Show the outcome before asking for commitment

Dashboard, CRM, and Payments should demonstrate what an organized freelance operation looks like. Use coherent example records that tell one story from lead to signed work to payment.

Example story:

- Acme Studio appears as a qualified lead in CRM;
- the dashboard shows an upcoming milestone and an invoice reminder;
- Payments shows the corresponding invoice, received payment, and cash-flow impact.

This creates continuity rather than three disconnected sample dashboards.

### 2. Ask at the moment of intent

Do not block navigation, opening forms, choosing templates, adding line items, writing terms, or reviewing previews. Gate only the final action that would persist business data or create an external effect.

Examples:

- Invoice: gate `Generate Invoice Draft`.
- Proposal: gate `Create Proposal` after the final review step.
- Contract: gate `Create Contract` or sender signature submission.
- Project: gate `Create Project` after details are complete.
- Lead: gate `Save Lead` after the form is complete.
- Storage: gate before connecting Drive or uploading.
- Email: gate immediately before sending.

### 3. Preserve invested effort

When the gate opens, show a specific summary of the work waiting behind it:

> Your ₹48,000 invoice for Acme Studio is ready. Verify ₹2 to start your 15-day Pro trial and generate it now.

The summary must come from the current draft, not generic marketing copy. This makes the value concrete and reassures the user that their work is safe.

### 4. Make the ₹2 transaction transparent

The activation screen must state:

- ₹2 is charged only to verify a real payment method;
- the full ₹2 refund is requested immediately after captured-payment verification;
- the bank/payment network may take 5–10 business days to show the refund;
- the verification does not automatically subscribe or charge the user after the trial;
- the user must choose a paid plan before trial expiry to continue making changes.

Never describe the refund as instant, hide the temporary debit, preselect consent, or manufacture false urgency.

### 5. Use progressive reminders, not repeated interruption

- Persistent but quiet Explore banner in the app shell.
- Contextual CTA inside mock-data labels and empty states.
- Conversion gate only on final actions.
- Do not open the activation dialog on every page visit.
- Do not disable controls before the user understands what they do.

### 6. Let the user retain control

The gate needs:

- `Verify ₹2 and start trial` as the primary action;
- `Keep exploring` as a clear secondary action;
- a short refund explanation visible without opening another page;
- Terms and Refund Policy links;
- no countdown timer before a trial has started.

## Access states

Use a single billing access state in the existing billing context:

```txt
exploring  -> account/workspace exists, no trial, restricted mutations
trialing   -> verified ₹2 capture, trial access active
active     -> paid subscription active
past_due   -> existing grace behavior
expired    -> trial/subscription ended, data readable, mutations blocked
```

`exploring` is not a plan. It is an access status. The effective preview plan may use Pro/Agency presentation metadata, but server entitlements must not mistake it for active access.

Required context fields:

```txt
status: "exploring" | existing statuses
hasAccess: boolean
canExplore: boolean
requiresTrialVerification: boolean
trialPlan: "pro" | "agency"
trialDays: 15 | 7
```

Rules:

- New Freelancer workspace: `plan: "pro"`, `status: "exploring"`, `hasAccess: false`.
- New Agency workspace: `plan: "agency"`, `status: "exploring"`, `hasAccess: false`.
- No `trialStartedAt` or `trialEndsAt` exists while exploring.
- Verified ₹2 capture transitions exactly once to `trialing` and creates trial dates.
- Existing paid/trialing/expired users retain their current behavior.

## Account and workspace creation

Return to immediate workspace creation after authentication and onboarding, but do not start the trial.

At workspace creation write:

```txt
plan: "pro" or "agency"
status: "exploring"
provider: "system"
interval: "monthly"
trialPlan: "pro" or "agency"
updatedAt: server timestamp
```

Do not write:

- `trialStartedAt`;
- `trialEndsAt`;
- a paid period end;
- a provider payment/subscription ID.

The username, member, workspace, and profile records are real and persistent. Business records remain absent until activation.

## Explore-mode navigation

Remove the full-page expired-style blocker for `exploring`. The normal sidebar, header, search, pages, empty states, and forms remain reachable.

Add one app-shell banner:

> Explore mode · See how Centralee works. Verify ₹2 when you are ready to create real client work.

Actions:

- primary: `Start 15-day trial` or `Start 7-day Agency trial`;
- secondary text link: `How verification works`;
- dismiss for the current session only; retain a compact status pill after dismissal.

Do not label Explore mode as an active free trial. The trial clock has not started.

## Mock-data system

### Surfaces with mock data

Only:

1. Dashboard
2. CRM
3. Payments

### Source of mock data

Keep mock records in frontend constants, not Firestore. They must never affect quotas, reports, search indexing, notifications, scheduled jobs, or admin revenue metrics.

Use one coherent fixture object shared by the three preview adapters:

```txt
mockWorkspace
mockLead/client relationship
mockProject summary
mockInvoice/payment relationship
mockDashboard reminders/metrics
```

Do not build a generic demo-data framework. Three typed fixture selectors are enough.

### Labelling

Every mock-data surface must include all of:

- persistent `Example data` badge near the page title or dataset heading;
- explanatory sentence: `These records demonstrate the workflow. They are not saved to your account.`;
- CTA: `Add your own data — start trial`;
- non-destructive visual treatment distinct from warning/error states;
- accessible text, not color alone.

Tables should also mark example rows with an `Example` label where a user could reasonably confuse them with real records.

### Interaction with mock records

Allow read-only exploration:

- filters, tabs, search, sorting, row expansion, charts, and detail panels may work;
- mock detail links may open read-only panels;
- edit, delete, send, mark-paid, convert, export, share, or archive actions open the trial gate;
- never call an API with a mock record ID;
- mock IDs use a reserved prefix such as `preview_` and are rejected client-side before API calls.

## Blank modules

The following pages show their genuine empty state in Explore mode:

- Pipeline
- Leads
- Proposals
- Clients
- Feedback
- Projects
- Storage
- Invoices
- Contracts
- Notifications

Empty-state copy should teach the value and allow the creation workflow to open.

Pattern:

```txt
No invoices yet
Create an invoice, add your client and line items, then preview the final document.
[Create invoice]
```

Do not put a lock icon on the initial create button. The user is allowed to explore the workflow. Explain activation at the final action.

## Final-action policy

### Central rule

All authenticated business mutations must pass through one server-side access guard. `exploring` and `expired` return HTTP 402 with structured details.

```json
{
  "error": "payment_required",
  "reason": "trial_not_started",
  "trialPlan": "pro",
  "trialDays": 15,
  "verificationAmountMinor": 200,
  "currency": "INR"
}
```

The frontend gate improves UX; the Worker guard prevents bypasses.

### Do not gate

- GET/read requests;
- authentication/session operations;
- profile edits;
- username changes subject to normal uniqueness/security rules;
- avatar changes;
- theme changes;
- approved workspace settings;
- payment-method instructions;
- billing context, verification, checkout, refund-status, and pricing endpoints;
- logout and account security operations.

### Gate

- create/update/delete leads and lead sources;
- imports and conversions;
- create/update/delete clients;
- proposals, contracts, invoices, projects, tasks, reminders, and money entries;
- send email, WhatsApp/share creation, public links, signatures, accept/decline actions;
- feedback requests/forms;
- meeting scheduling and confirmations that change state;
- Google Drive connection/upload/rename/delete;
- WordPress integration creation/rotation and inbound lead creation;
- team invitations and member changes;
- automations and scheduled workflow settings that create operational effects;
- exports if they contain generated business documents or mock data;
- all public write endpoints tied to the workspace.

## Page-by-page behavior matrix

| Surface | Explore experience | Final gated action | Draft handling |
|---|---|---|---|
| Dashboard | Coherent example metrics, tasks, reminders, meetings | Add/edit/complete/delete task or reminder; confirm/decline meeting | Preserve task/reminder form |
| CRM | Example relationship graph and client journey | Quick-launch creation or mutation | Preserve chosen workflow/form |
| Payments | Example cash-flow, money entries, accounts, journals | Save money entry, mark payment, mutate account data | Preserve money-entry form |
| Pipeline | Blank real empty state; source editor opens | Save source/spend plan, delete/update | Preserve source/spend draft |
| Leads | Blank; lead composer opens | Save/edit/import/promote/delete | Preserve manual lead; imports require reselecting file after activation |
| Proposals | Blank; templates and complete wizard available | Create/update/send/convert/mark accepted/delete | Preserve wizard, line items, template choice |
| Clients | Blank; direct-client/lead-conversion composer available | Save/convert/archive/feedback request | Preserve direct-client form; conversion resumes only if source is real |
| Feedback | Blank; form builder available | Create/send form or request | Preserve form definition |
| Projects | Blank; project composer and task-board preview available | Create/update/archive/upload/share/send/task mutation | Preserve project composer |
| Storage | Blank instructional state | Connect Drive, upload, rename, delete | File selection cannot be reliably preserved; explain and reopen picker |
| Invoices | Blank; complete composer and preview available | `Generate Invoice Draft`, update/send/mark paid/delete | Preserve every invoice field and resume generation |
| Contracts | Blank; templates/composer available | Create, sender-sign, send, delete | Preserve contract and unsigned signature consent state appropriately |
| Notifications | Empty/read-only | Any notification-producing action is gated at source | None |
| Settings | Fully editable approved fields | Integrations and external side effects | Settings save directly where allowed |
| Account | Profile, username, avatar, auth/security available | Drive/WordPress/team/billing side effects as applicable | Preserve integration intent, not credentials |
| Theme | Fully editable and persistent | None | Save immediately |
| Community | Read-only community content allowed | Posting or other mutations follow existing product policy | Preserve composer if present |

## Draft preservation

Use the existing browser storage utilities (`idbStorage`/workspace snapshot patterns) instead of adding a dependency.

### Draft envelope

Each supported composer stores:

```txt
version
workspaceId
userId
product
route
action
formData
savedAt
expiresAt
```

Rules:

- save while the form changes using a short debounce;
- scope by UID and workspace;
- exclude secrets, auth tokens, raw file contents, signatures, and payment data;
- expire after seven days;
- clear after successful mutation or explicit discard;
- migrate only when the schema change is trivial; otherwise discard safely with explanation;
- draft storage failure must not break the form.

### Resume contract

When a final action is gated:

1. validate the form normally;
2. save the validated draft;
3. store a `returnTo` route and action name;
4. open trial activation;
5. after verified activation, refresh billing context;
6. return to the originating form;
7. restore the draft and show `Your draft is ready`;
8. require one explicit confirmation before submitting unless the user had already pressed the exact final action and automatic continuation is safe;
9. submit once, then clear the draft.

Recommended safety rule: automatically reopen and restore, but do not automatically send emails, publish links, upload files, sign documents, invite members, or submit legal consent. Those actions always require a final click after activation.

For safe record creation such as `Generate Invoice Draft`, automatic continuation is acceptable after a confirmation screen states what will be created.

## Trial activation component

Create one shared `TrialActivationDialog` used by every final-action gate in both Freelancer and Agency apps.

Inputs:

```txt
actionLabel
valueSummary
returnTo
trialPlan
trialDays
onActivated
```

Contents:

- specific heading: `Your invoice is ready to generate`;
- dynamic value summary;
- trial benefit summary relevant to the current action;
- ₹2 verification/refund disclosure;
- primary `Verify ₹2 and start trial`;
- secondary `Keep exploring`;
- compact security/provider explanation;
- support and policy links;
- progress states: creating order, checkout open, verifying, refund requested, activated, pending confirmation, error.

Do not show a full plan comparison in this dialog. The decision is whether to activate the already-described trial, not which paid subscription to buy.

## ₹2 verification integration

Reuse the detailed provider safety model from `refundable-payment-verification-trial-plan.md`, with these changes:

- verification intent belongs to the existing workspace and UID;
- no delayed workspace provisioning step;
- successful captured-payment verification atomically changes billing from `exploring` to `trialing`;
- Freelancer creates `trialStartedAt = now`, `trialEndsAt = now + 15 days`;
- Agency creates `trialStartedAt = now`, `trialEndsAt = now + 7 days`;
- one UID/workspace may activate one trial;
- full ₹2 refund is requested and tracked independently;
- trial remains active while the refund is pending or being operationally reconciled;
- browser callback and webhook call one idempotent activation function.

## Allowed settings implementation

Do not exempt the entire `/v1/settings` endpoint blindly. Validate an Explore-specific allowlist server-side.

Allowed categories:

- business identity: display name, business name, logo/branding fields;
- locale: currency, timezone, date/number preferences;
- invoice defaults: prefix, notes, tax labels/rates, payment instructions;
- payment methods: descriptive instructions/account handles already supported by the product;
- availability: working days/hours;
- notifications: in-app/email preferences that do not immediately send client communication;
- appearance/theme;
- profile, username, and avatar.

Disallowed fields must return validation errors rather than being silently ignored.

Username changes require:

- uniqueness check;
- reserved-word validation;
- update of workspace slug/path references through the existing canonical mechanism;
- rate limit/cooldown to prevent abuse;
- no change while a payment verification request is in flight if identifiers are embedded in its metadata; use immutable workspace ID for payment ownership.

Payment-method instructions are user-entered text only. They are not gateway credentials and must never be interpreted as verified bank ownership.

## Frontend architecture

### Billing provider

Extend the existing `BillingProvider` with:

- `isExploring`;
- `requestTrialActivation(context)`;
- a shared activation-dialog state;
- refresh-after-verification;
- structured 402 interception.

### API client

Teach the central API client to recognize the structured `trial_not_started` 402 response and raise a typed error. Do not automatically open UI from the HTTP layer; page/action handlers pass the saved action context to the activation controller.

### Reusable final-action wrapper

Use one small helper/hook to:

1. validate;
2. persist the draft;
3. invoke the activation dialog when exploring;
4. otherwise execute the existing mutation.

Do not rewrite every form into a new framework. Wrap existing submit functions at their mutation boundary.

### Mock selectors

Dashboard, CRM, and Payments choose between API data and typed fixtures based on `status === "exploring"`. Keep the selection at the page data boundary so child components remain unchanged.

## Backend architecture

### Central access guard

Use `checkBillingAccess` as the single mutation authority and extend it to distinguish:

- `trial_not_started` for exploring;
- `trial_expired` for expired;
- provider/subscription errors where already applicable.

Do not scatter plan checks through individual storage methods.

### Explicit exemption router

Before applying the mutation guard, allow only named endpoints:

- profile/username/avatar;
- approved settings fields;
- auth/security;
- trial verification/refund status;
- paid checkout and billing management.

Every other non-GET authenticated route defaults to gated. New mutation routes are therefore safe by default.

### Public endpoints

Public write operations must require active trial/paid access. Existing public GET links may remain readable for records created before expiry, but Explore users cannot create those records or links.

### Scheduled work

Explore workspaces do not run automations, reminders, recurring invoices, outbound email, or mock-data jobs. Mock data is frontend-only and invisible to the scheduler.

## Conversion copy system

Use action-specific copy rather than one generic message.

Examples:

- Invoice: `Your invoice is ready. Start your 15-day Pro trial to generate the draft.`
- Proposal: `Your proposal is ready. Start your trial to save it and create a client-ready link.`
- Contract: `Your contract is ready. Start your trial to generate it and collect signatures.`
- Project: `Your project setup is complete. Start your trial to create the workspace.`
- Lead: `Your lead details are ready. Start your trial to add them to your pipeline.`
- Upload: `Start your trial to connect Drive and upload client files.`

The ₹2 disclosure remains identical everywhere. Only the action/value summary changes.

## Analytics

Track a small conversion funnel without storing draft contents:

```txt
explore_account_created
explore_page_viewed              # page identifier only
explore_form_started             # action identifier only
explore_final_action_reached
trial_activation_dialog_opened
trial_activation_dismissed
verification_checkout_opened
verification_payment_failed
verification_payment_captured
verification_refund_requested
trial_activated
draft_restored
first_real_record_created
paid_checkout_started
paid_subscription_activated
```

Required dimensions:

- product: Freelancer/Agency;
- source page/action;
- days since Explore account creation;
- device class;
- trial plan/duration;
- payment method category from provider after capture.

Never send names, emails, client details, invoice amounts, draft contents, UPI IDs, or payment credentials into analytics.

Primary metrics:

- Explore account -> final-action intent;
- final-action intent -> activation dialog;
- activation dialog -> captured verification;
- verification -> first real record;
- trial -> paid subscription;
- refund failure/pending rate;
- abandonment by page/action.

## Admin and support

Admin user detail should show:

- Explore/trial/paid status;
- account creation time;
- first and latest final-action intent category;
- verification order/payment/refund identifiers and statuses;
- trial start/end;
- first real record timestamp;
- refund reconciliation tools from the prior plan.

Admin must not see draft form content.

Support copy should explain:

- the ₹2 temporary debit;
- refund timing;
- how to resume a preserved draft;
- how Explore differs from the trial;
- that payment verification does not automatically subscribe the user.

## Failure and edge cases

| Case | Expected behavior |
|---|---|
| Explore user refreshes | Workspace/settings persist; mock or blank state returns |
| User switches devices | Account/settings persist; browser-only draft does not; explain local draft scope |
| User clears browser data | Draft is lost; never claim cloud draft backup |
| Form schema changes | Reject incompatible draft safely and explain |
| User opens two forms | Store separate action-scoped drafts |
| User opens two verification dialogs/tabs | Reuse one active intent/order; activate once |
| Payment succeeds but browser closes | Webhook activates trial; next login shows success |
| Payment is authorized but not captured | Keep exploring; do not start trial |
| Refund API is delayed | Trial remains active; refund reconciles operationally |
| Mock row action is clicked | Open contextual gate; never call mock ID API |
| User attempts mutation directly | Worker returns structured 402 |
| Username changes during Explore | Allowed with validation/cooldown |
| User enters payment instructions | Save as workspace preference; do not treat as gateway verification |
| Trial starts with a preserved draft | Restore origin workflow and require appropriate final confirmation |
| Trial expires mid-form | Preserve draft and show paid-plan gate at final action |
| Existing paid user | No Explore UI or mock data |
| Existing expired user | Read existing real data; do not replace it with mock data |

## Existing-user migration

- Do not move active paid, trialing, past-due, Founder, or Agency subscriptions into Explore.
- Do not replace any workspace containing real business data with mock data.
- New workspaces created after cutover enter Explore.
- Existing legacy users with no billing and no business data may be migrated to Explore only through an explicit audited migration.
- Existing expired users remain expired because they may own real data; their path is paid checkout, not a new verification trial.
- Existing trials continue until their original expiry.

## File-level implementation map

### Documentation/shared types

- `packages/shared/src/billing.ts`: add exploring status/context fields and structured activation reason.
- `packages/shared/src/auth.ts`: ensure onboarding can complete into an Explore workspace.

### Worker

- `apps/worker/src/auth/firestoreAuthStore.ts`: create exploring billing record instead of starting trial.
- `apps/worker/src/billing/entitlements.ts`: resolve exploring without entitlements and emit `trial_not_started` for gated mutations.
- `apps/worker/src/billing/billingRoutes.ts`: implement workspace-bound ₹2 verification, capture reconciliation, activation, and refund tracking described in the prior plan.
- `apps/worker/src/growth/growthRoutes.ts`: keep default mutation guard; add no page-specific bypasses.
- `apps/worker/src/billing/automationSettingsRoutes.ts`: distinguish allowed preference fields from operational automations.
- `apps/worker/src/integrations/googleDrive.ts` and `wordpress.ts`: remain gated.
- `apps/worker/src/team/teamRoutes.ts`: remain gated.
- `apps/worker/src/scheduled.ts`: exclude Explore and reconcile verification refunds.
- `apps/worker/src/admin/adminRoutes.ts`: expose Explore/verification/refund state.
- `apps/worker/src/router.ts`: register verification endpoints and explicit mutation exemptions.

### Freelancer app

- `apps/web/src/billing/BillingProvider.tsx`: Explore state and shared activation controller.
- `apps/web/src/billing/checkout.ts`: ₹2 order checkout launcher.
- `apps/web/src/lib/apiClient.ts`: typed structured 402 handling.
- `apps/web/src/components/layout/AppLayout.tsx`: Explore banner/status.
- one new shared trial activation dialog.
- one small draft persistence helper using existing IndexedDB utilities.
- `DashboardPage.tsx`, `CrmPage.tsx`, `PaymentsPage.tsx`: labelled preview fixtures.
- every business composer page: wrap its final mutation only.
- `SettingsPage.tsx`, `ThemePage.tsx`, `AccountPage.tsx`: approved settings enabled; integrations gated.

### Agency app

Mirror the Freelancer changes. Use Agency fixtures/copy only where necessary; do not fork the behavior. The activation duration is seven days and trial plan is Agency.

### Landing and legal

- Explain `Explore before starting your trial`.
- Explain ₹2 verification and refund timing near trial CTAs.
- Avoid `no card required` or `instant free trial` claims.
- Update Terms and Refund Policy consistently.

## Test plan

### Backend access tests

- Explore GET requests succeed.
- Every business POST/PATCH/PUT/DELETE returns structured 402.
- Approved profile/settings mutations succeed.
- Disallowed integration/automation/settings fields are rejected.
- Direct API calls cannot bypass the final-action UX.
- Mock IDs are never accepted as real resource IDs.
- Trial verification transition is idempotent and creates correct 15/7-day dates.
- Refund state does not affect active-trial access.

### Frontend behavior tests

- Explore sidebar and every page are reachable.
- Only Dashboard, CRM, and Payments show labelled mock records.
- Every other business module is blank.
- Creation forms open and validate normally.
- Final actions open the contextual activation dialog.
- Draft restores after activation and does not leak across users/workspaces.
- Sensitive fields/files/signatures are not stored in drafts.
- allowed settings save without activation;
- integrations and external side effects prompt activation.
- paid/trialing users never see Explore mock data.
- expired users see their real read-only data, not mock data.

### Conversion smoke test

1. Create a new Freelancer account.
2. Confirm Explore status and no trial timestamps.
3. Verify mock labels and linked sample story on the three approved pages.
4. Open every other module and confirm blank state.
5. Change profile, username, avatar, theme, currency, timezone, invoice branding, payment instructions, and availability.
6. Build an invoice through the final step.
7. Click `Generate Invoice Draft` and confirm the contextual ₹2 gate.
8. Dismiss and confirm the draft remains.
9. Complete a real ₹2 verification.
10. Confirm capture verification, refund request, and 15-day trial start.
11. Confirm invoice draft restoration and creation.
12. Repeat for Agency with seven days.
13. Repeat browser callback/webhook to prove no duplicate trial/refund.

## Rollout sequence

1. Implement and test the new `exploring` state server-side with creation disabled behind a temporary flag.
2. Add workspace-bound ₹2 verification and refund reconciliation.
3. Add central frontend activation dialog and draft storage.
4. Add mock fixtures only to Dashboard, CRM, and Payments.
5. Wrap final actions page by page.
6. Enable approved settings while verifying integration boundaries.
7. Update copy and legal pages.
8. Run automated tests and production builds.
9. Run controlled live ₹2 Freelancer and Agency smoke tests.
10. Deploy backend first, then both apps, then landing/legal.
11. Enable Explore for internal accounts.
12. Enable for new public signups while monitoring conversion and refunds.
13. Remove the old automatic-trial-on-workspace-creation branch once stable.

## Acceptance criteria

The implementation is complete only when:

- a new account reaches the product without starting a trial;
- all sections are visible and navigable;
- Dashboard, CRM, and Payments alone contain unmistakably labelled mock data;
- all other business modules are blank;
- every supported creation flow can be completed up to its final mutation;
- every business mutation is blocked server-side until trial/paid access;
- the activation prompt is contextual to the user's completed work;
- valid drafts survive dismissal, payment checkout, and return navigation;
- approved profile/workspace/payment-instruction settings remain editable;
- external integrations and side effects remain gated;
- captured ₹2 verification starts exactly one 15-day Freelancer or 7-day Agency trial;
- exactly one full refund is requested and tracked;
- existing users/data are never replaced by mock data;
- analytics measures conversion without collecting draft or payment-sensitive content;
- the product copy remains transparent and avoids deceptive urgency or hidden charges.

## Deliberately deferred

- automatic subscription charging at trial end;
- cloud-synced pre-trial business drafts;
- mock data outside Dashboard, CRM, and Payments;
- complex demo-data generators;
- device fingerprinting or aggressive anti-abuse profiling;
- a separate onboarding/payments service.

Add these only when measured behavior proves the simpler Explore mode insufficient.
