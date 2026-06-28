# Centralee Auth System Design

Date: 2026-06-28

## Decision

Centralee auth will support freelancers only in the first version. Firebase Auth
will own identity, sign-in methods, and ID tokens. The Centralee Worker and
Firestore will own freelancer profiles, onboarding state, username uniqueness,
and workspace creation.

Visual page templates may be produced separately. This spec defines the product
flow, routes, API boundary, data model, validation, and security behavior needed
for implementation.

## Scope

In scope:

- Freelancer login.
- Freelancer signup.
- Google auth.
- Email/password auth.
- Email link login.
- Password reset and password change flow.
- Brevo delivery for auth email links.
- Required onboarding profile fields.
- Fixed freelancer type selection.
- Globally unique username selection.
- Workspace creation using the username as the workspace identity.

Out of scope:

- Client login.
- Team member login.
- Admin login.
- Custom freelancer categories.
- Username changes after signup.
- Premium email identity provisioning.
- Final visual template polish.

## Core Rules

- Only freelancers can create and access accounts in the first version.
- Firebase UID is the permanent identity key.
- The username is a public identity primitive, not just a display name.
- The username becomes the workspace id or slug.
- The username is used later in public client-facing URLs.
- The username should be locked after signup for the MVP.
- Profile and workspace records must be created through the Worker, not directly
  from the browser.

## Routes

Frontend routes:

```txt
/login
/signup
/auth/action
/onboarding/profile
/onboarding/freelancer-type
/onboarding/username
/dashboard
```

`/auth/action` is the single landing route for Firebase email action links. It
will inspect the Firebase action mode and route the user through the correct
flow.

Authenticated freelancers with completed onboarding should land on
`/dashboard`.

Authenticated freelancers with incomplete onboarding should be redirected to the
next incomplete onboarding step.

Unauthenticated users trying to access app routes should be redirected to
`/login`.

## Login Flow

The login page should show two primary options:

1. Continue with Google.
2. Continue with Email.

Email login supports:

- Email and password.
- Email login link.
- Forgot password.

### Google Login

1. User clicks Continue with Google.
2. Firebase signs in the user.
3. Web app gets a Firebase ID token.
4. Web app calls `GET /v1/auth/session`.
5. Worker verifies the token and returns session/onboarding state.
6. User is routed to the next required destination.

If the Google user is new, they should skip email verification and password setup
because Google has already verified the email. They should enter onboarding at
`/onboarding/profile`.

### Email And Password Login

1. User enters email and password.
2. Firebase signs in the user.
3. Web app calls `GET /v1/auth/session` with the ID token.
4. User is routed based on onboarding state.

### Email Link Login

1. User enters email.
2. Firebase sends a sign-in link.
3. User opens the link and lands on `/auth/action`.
4. Web app completes Firebase email-link sign-in.
5. Web app calls `GET /v1/auth/session`.
6. User is routed based on onboarding state.

## Forgot Password Flow

Forgot password should use an email sign-in link with a password-help intent.
This keeps the user experience close to a login link and gives the app a signed
in user before offering password change.

1. User requests password help from the login page.
2. Firebase sends an email sign-in link that lands on `/auth/action` with a
   password-help intent.
3. Web app completes Firebase email-link sign-in.
4. User chooses one of two options:
   - Just log in.
   - Change password.
5. If the user chooses Change password, ask for the new password twice.
6. Update the password through Firebase for the signed-in user.
7. Send the user through the normal login completion path.

## Signup Flow

The signup page should show:

1. Continue with Google.
2. Continue with Email.

### Email Signup

1. User enters email only.
2. Firebase sends a passwordless sign-in link to the email.
3. User opens the link and lands on `/auth/action`.
4. Web app completes Firebase email-link sign-in.
5. User is considered email-verified.
6. User sets a password and confirms it.
7. User continues to profile onboarding.
8. User selects freelancer type.
9. User chooses a globally unique username.
10. Worker creates the freelancer profile and workspace.
11. User lands on `/dashboard`.

### Google Signup

1. User clicks Continue with Google.
2. Firebase signs in the user.
3. User enters onboarding at `/onboarding/profile`.
4. User selects freelancer type.
5. User chooses a globally unique username.
6. Worker creates the freelancer profile and workspace.
7. User lands on `/dashboard`.

## Onboarding

### Profile Step

Fields:

- `name`: required.
- `age`: optional.
- `gender`: optional.
- `dob`: optional.

The app should not require age, gender, or date of birth. If both age and date of
birth are provided, the Worker should accept the submitted values without trying
to derive one from the other in the first version.

### Freelancer Type Step

Freelancer type must be selected from a fixed list.

Initial list:

- Web Developer.
- Backend Developer.
- Designer.
- Consultant.
- Mobile App Developer.
- Marketer.
- Writer / Copywriter.
- Video Editor.
- Photographer.
- Virtual Assistant.

No custom type entry in the MVP.

### Username Step

The username is globally unique and public-facing.

Validation rules:

- Lowercase letters, numbers, and hyphens only.
- 3-30 characters.
- Must start and end with a letter or number.
- No spaces.
- No underscores.
- No dots.
- No special characters.
- Cannot be a reserved platform word.

Reserved names should include:

```txt
admin
api
app
auth
billing
dashboard
help
login
mail
settings
signup
support
www
```

The frontend may prevalidate username shape, but uniqueness must be enforced by
the Worker and Firestore.

## Public Identity

The username will be used later in public-facing client URLs. Example:

```txt
app.centralee.com/{username}/client/...
```

Future premium email identities may use both username and freelancer type.
Example:

```txt
username@web-developer.centralee.com
username@designer.centralee.com
```

Because the username can affect URLs and future email identities, it should be
treated as a sensitive field and locked after signup in the MVP.

## API Design

Initial auth endpoints:

```txt
GET  /v1/auth/session
POST /v1/auth/email-link
POST /v1/auth/onboarding/profile
POST /v1/auth/onboarding/freelancer-type
GET  /v1/auth/usernames/:username
POST /v1/auth/onboarding/complete
```

All endpoints except public health checks require:

```txt
Authorization: Bearer <firebaseIdToken>
```

`POST /v1/auth/email-link` is unauthenticated because it starts signup, login
link, and password-help flows.

## Auth Email Delivery

Auth email links should be delivered through Brevo, not through frontend-only
Firebase email sending.

The Worker should:

1. Accept an email link request from the web app.
2. Validate the requested intent: `signup`, `login`, or `password_help`.
3. Ask Google Identity Platform to create an `EMAIL_SIGNIN` out-of-band link with
   `returnOobLink: true`.
4. Set the continue URL to `/auth/action` with a safe intent value.
5. Send the returned action link through Brevo using an account/security email
   sender.
6. Return a generic success response whether or not the email is registered.

This keeps Firebase as the identity system while allowing Centralee to own the
email template, sender, and delivery provider.

Required Worker environment values:

```txt
FIREBASE_PROJECT_ID
FIREBASE_CLIENT_EMAIL
FIREBASE_PRIVATE_KEY
FIREBASE_WEB_API_KEY
BREVO_API_KEY
AUTH_EMAIL_FROM
PUBLIC_APP_URL
```

Secrets must be configured through Worker environment/secrets. They must not be
committed to the repository.

### Session Lookup

`GET /v1/auth/session`

Responsibilities:

- Verify Firebase ID token.
- Return Firebase identity summary.
- Return user profile if it exists.
- Return workspace identity if it exists.
- Return onboarding status.
- Return the next required route.

Example response:

```json
{
  "data": {
    "authenticated": true,
    "user": {
      "uid": "firebase_uid",
      "email": "user@example.com",
      "emailVerified": true,
      "name": "Apoorv"
    },
    "profile": {
      "onboardingStatus": "needs_username",
      "freelancerType": "web_developer",
      "username": null
    },
    "workspace": null,
    "nextRoute": "/onboarding/username"
  },
  "requestId": "req_..."
}
```

### Profile Save

`POST /v1/auth/onboarding/profile`

Accepts:

- `name`
- `age`
- `gender`
- `dob`

Creates or updates the user profile draft for the authenticated Firebase UID.

### Freelancer Type Save

`POST /v1/auth/onboarding/freelancer-type`

Accepts one fixed freelancer type key.

### Username Availability

`GET /v1/auth/usernames/:username`

Returns whether a valid username is available. This endpoint still requires
authentication in the MVP to reduce public username scraping.

### Complete Onboarding

`POST /v1/auth/onboarding/complete`

Accepts the selected username and completes onboarding atomically.

Responsibilities:

- Verify Firebase token.
- Validate username shape.
- Reject reserved names.
- Enforce global username uniqueness.
- Create `users/{uid}` if missing.
- Create `usernames/{username}` reservation.
- Create `workspaces/{username}`.
- Create `workspaces/{username}/members/{uid}`.
- Mark onboarding as complete.
- Return the completed session.

The username reservation and workspace creation must be one logical operation.
If Firestore transaction support is unavailable in the selected Worker Firestore
client, the implementation must use an equivalent conflict-safe create operation
for `usernames/{username}` before creating dependent records.

## Firestore Model

Recommended records:

```txt
users/{uid}
usernames/{username}
workspaces/{username}
workspaces/{username}/members/{uid}
```

`users/{uid}` fields:

- `uid`
- `email`
- `emailVerified`
- `name`
- `age`
- `gender`
- `dob`
- `freelancerType`
- `username`
- `workspaceId`
- `onboardingStatus`
- `createdAt`
- `updatedAt`

`usernames/{username}` fields:

- `username`
- `uid`
- `workspaceId`
- `freelancerType`
- `createdAt`

`workspaces/{username}` fields:

- `id`
- `slug`
- `name`
- `ownerUserId`
- `billingEmail`
- `freelancerType`
- `currency`
- `timezone`
- `createdAt`
- `updatedAt`

`workspaces/{username}/members/{uid}` fields:

- `uid`
- `role`
- `createdAt`

For MVP, the only member role is `owner`.

## Worker Firebase Verification

The Worker should verify Firebase identity before trusting a request.

Implementation options:

1. Use Firebase-compatible REST verification in the Worker for the first auth
   slice.
2. Later replace or harden this with local JWT verification against Firebase
   public keys if needed.

The first implementation should keep verification behind a local helper so the
verification strategy can change without rewriting route handlers.

For generating custom auth email links, the Worker should request a Google OAuth
access token from the configured Firebase service account and call Google
Identity Platform's `accounts:sendOobCode` endpoint with `returnOobLink: true`.
The returned link is then delivered through Brevo.

## Security And Abuse Controls

- Do not trust profile, username, workspace id, or role values from the browser.
- Always derive UID and email from the verified Firebase token.
- Enforce username uniqueness server-side.
- Keep reserved username checks server-side.
- Do not expose raw Firebase errors directly to users.
- Use generic auth failure messages where possible.
- Keep Firebase API keys and service credentials out of source control.
- Keep Worker secrets in environment configuration.
- Rotate any email provider API key that has been exposed outside the provider
  dashboard or deployment secret store.

## Testing

Tests should cover:

- Login and signup routes render their expected auth options.
- Auth action route branches for known Firebase action modes.
- Username validation accepts allowed usernames.
- Username validation rejects reserved or malformed usernames.
- Worker session endpoint rejects missing authorization.
- Worker session endpoint calls the Firebase verification helper.
- Worker auth email endpoint validates email and intent.
- Worker auth email endpoint sends a Brevo transactional email with the returned
  Firebase action link.
- Worker onboarding completion rejects invalid usernames.
- Worker onboarding completion rejects unavailable usernames.
- Worker onboarding completion returns a completed session shape.

Network-backed Firebase behavior should be wrapped so unit tests can use local
test doubles.

## Open Implementation Notes

- The Firebase project must enable Google auth, email/password auth, and
  passwordless email link sign-in.
- Firebase authorized domains must include local development and
  `app.centralee.com` before production use.
- The Brevo API key must be stored as a Worker secret.
- The Brevo sender should be a verified sender such as
  `auth@auth.centralee.com`.
- The actual email templates and visual screen templates can be handled by
  Antigravity, as long as the route names and form states remain compatible with
  this auth flow.
