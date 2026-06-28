# Auth And Brevo Email Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first real freelancer-only auth slice with Firebase identity, Brevo-delivered auth email links, Worker-backed session/onboarding APIs, unique usernames, and simple web routes.

**Architecture:** Firebase Auth owns identity and ID tokens. The Worker verifies Firebase tokens, creates Firebase email action links through Google Identity Platform, sends those links through Brevo, and owns Centralee profile/workspace state in Firestore. The React app calls Firebase for Google/password sign-in and calls the Worker for auth emails, session lookup, onboarding saves, username availability, and onboarding completion.

**Tech Stack:** React, TypeScript, Vite, React Router, Firebase Web SDK, Cloudflare Workers, Firestore REST API, Google Identity Platform REST API, Brevo transactional email API, Zod, Vitest.

---

## File Structure

- Create `packages/shared/src/auth.ts`: shared auth schemas, freelancer type constants, username validation, onboarding/session types.
- Modify `packages/shared/src/index.ts`: export auth module.
- Create `packages/shared/tests/auth.test.ts`: shared validation tests.
- Create `apps/worker/src/env.ts`: Worker env type and runtime env validation.
- Create `apps/worker/src/auth/googleAccessToken.ts`: service-account OAuth token helper using Web Crypto.
- Create `apps/worker/src/auth/firebaseIdentity.ts`: Firebase ID token lookup and OOB email action link generation.
- Create `apps/worker/src/auth/brevo.ts`: Brevo transactional email sender.
- Create `apps/worker/src/auth/firestoreAuthStore.ts`: Firestore REST profile, username, and workspace store.
- Create `apps/worker/src/auth/authRoutes.ts`: `/v1/auth/*` route handlers.
- Modify `apps/worker/src/router.ts`: delegate auth routes and pass env/dependencies.
- Modify `apps/worker/src/index.ts`: pass env to router.
- Modify `apps/worker/src/responses.ts`: add auth/validation/conflict error codes.
- Modify `apps/worker/tests/router.test.ts`: update router construction and auth endpoint tests.
- Create `apps/worker/tests/auth.test.ts`: auth route tests with fake Firebase/Brevo/store dependencies.
- Create `apps/web/src/lib/firebase.ts`: Firebase client initialization from Vite env.
- Modify `apps/web/src/lib/apiClient.ts`: typed GET/POST helpers with bearer token support.
- Modify `apps/web/src/auth/AuthProvider.tsx`: real Firebase auth state, ID token, session lookup, and sign-out.
- Create `apps/web/src/auth/authActions.ts`: Google/password/email-link/password update helpers.
- Create `apps/web/src/pages/AuthActionPage.tsx`: single Firebase email-action landing route.
- Create `apps/web/src/pages/onboarding/ProfileOnboardingPage.tsx`: profile step.
- Create `apps/web/src/pages/onboarding/FreelancerTypePage.tsx`: fixed freelancer type step.
- Create `apps/web/src/pages/onboarding/UsernamePage.tsx`: username availability and completion step.
- Modify `apps/web/src/pages/LoginPage.tsx`: Google, password, email link, forgot-password request.
- Modify `apps/web/src/pages/SignupPage.tsx`: Google signup and email signup-link request.
- Modify `apps/web/src/routes/router.tsx`: add auth action and onboarding routes.
- Create `apps/web/tests/auth-pages.test.tsx`: route/page behavior tests.
- Modify `.env.example`: add missing auth/Brevo env names without real secret values.

## External References

- Firebase supports custom email action links for custom delivery providers when links are generated in a secure server environment: https://firebase.google.com/docs/auth/admin/email-action-links
- Google Identity Platform `accounts:sendOobCode` supports `returnOobLink` so the server can send its own email: https://docs.cloud.google.com/identity-platform/docs/reference/rest/v1/accounts/sendOobCode
- Brevo transactional email sending uses `/v3/smtp/email` with an `api-key` header: https://developers.brevo.com/reference/send-transac-email

---

### Task 1: Shared Auth Contracts

**Files:**
- Create: `packages/shared/src/auth.ts`
- Modify: `packages/shared/src/index.ts`
- Test: `packages/shared/tests/auth.test.ts`

- [ ] **Step 1: Write the failing shared auth tests**

Create `packages/shared/tests/auth.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  authEmailLinkRequestSchema,
  freelancerTypeSchema,
  isReservedUsername,
  normalizeUsername,
  usernameSchema
} from "../src";

describe("auth contracts", () => {
  it("accepts the fixed freelancer type list", () => {
    expect(freelancerTypeSchema.parse("web_developer")).toBe("web_developer");
    expect(freelancerTypeSchema.parse("backend_developer")).toBe("backend_developer");
    expect(() => freelancerTypeSchema.parse("custom_ai_wizard")).toThrow();
  });

  it("normalizes and validates public usernames", () => {
    expect(normalizeUsername(" Apoorv-Designs ")).toBe("apoorv-designs");
    expect(usernameSchema.parse("apoorv-designs")).toBe("apoorv-designs");
    expect(() => usernameSchema.parse("ap")).toThrow();
    expect(() => usernameSchema.parse("-apoorv")).toThrow();
    expect(() => usernameSchema.parse("apoorv_works")).toThrow();
    expect(() => usernameSchema.parse("login")).toThrow();
  });

  it("detects reserved usernames", () => {
    expect(isReservedUsername("admin")).toBe(true);
    expect(isReservedUsername("support")).toBe(true);
    expect(isReservedUsername("apoorvdesigns")).toBe(false);
  });

  it("validates auth email link requests", () => {
    expect(authEmailLinkRequestSchema.parse({ email: "user@example.com", intent: "signup" })).toEqual({
      email: "user@example.com",
      intent: "signup"
    });
    expect(() => authEmailLinkRequestSchema.parse({ email: "bad", intent: "signup" })).toThrow();
    expect(() => authEmailLinkRequestSchema.parse({ email: "user@example.com", intent: "invite" })).toThrow();
  });
});
```

- [ ] **Step 2: Run the failing test**

Run:

```sh
npm run test -w @centralee/shared -- auth.test.ts
```

Expected: FAIL because `packages/shared/src/auth.ts` and its exports do not exist.

- [ ] **Step 3: Implement shared auth contracts**

Create `packages/shared/src/auth.ts`:

```ts
import { z } from "zod";

export const freelancerTypes = [
  "web_developer",
  "backend_developer",
  "designer",
  "consultant",
  "mobile_app_developer",
  "marketer",
  "writer_copywriter",
  "video_editor",
  "photographer",
  "virtual_assistant"
] as const;

export const freelancerTypeLabels: Record<(typeof freelancerTypes)[number], string> = {
  web_developer: "Web Developer",
  backend_developer: "Backend Developer",
  designer: "Designer",
  consultant: "Consultant",
  mobile_app_developer: "Mobile App Developer",
  marketer: "Marketer",
  writer_copywriter: "Writer / Copywriter",
  video_editor: "Video Editor",
  photographer: "Photographer",
  virtual_assistant: "Virtual Assistant"
};

export const freelancerTypeSchema = z.enum(freelancerTypes);
export type FreelancerType = z.infer<typeof freelancerTypeSchema>;

export const reservedUsernames = [
  "admin",
  "api",
  "app",
  "auth",
  "billing",
  "dashboard",
  "help",
  "login",
  "mail",
  "settings",
  "signup",
  "support",
  "www"
] as const;

export function normalizeUsername(value: string) {
  return value.trim().toLowerCase();
}

export function isReservedUsername(value: string) {
  return reservedUsernames.includes(normalizeUsername(value) as (typeof reservedUsernames)[number]);
}

export const usernameSchema = z
  .string()
  .transform(normalizeUsername)
  .pipe(
    z
      .string()
      .min(3)
      .max(30)
      .regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/, "Use lowercase letters, numbers, and hyphens only.")
      .refine((value) => !isReservedUsername(value), "This username is reserved.")
  );

export const authEmailIntentSchema = z.enum(["signup", "login", "password_help"]);
export type AuthEmailIntent = z.infer<typeof authEmailIntentSchema>;

export const authEmailLinkRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  intent: authEmailIntentSchema
});

export const onboardingProfileSchema = z.object({
  name: z.string().trim().min(1),
  age: z.number().int().positive().max(130).optional(),
  gender: z.string().trim().max(80).optional(),
  dob: z.string().trim().max(40).optional()
});

export const onboardingFreelancerTypeSchema = z.object({
  freelancerType: freelancerTypeSchema
});

export const onboardingCompleteSchema = z.object({
  username: usernameSchema
});

export const authSessionSchema = z.object({
  authenticated: z.boolean(),
  user: z.object({
    uid: z.string().min(1),
    email: z.string().email().optional(),
    emailVerified: z.boolean(),
    name: z.string().optional()
  }),
  profile: z
    .object({
      onboardingStatus: z.enum(["needs_profile", "needs_freelancer_type", "needs_username", "complete"]),
      freelancerType: freelancerTypeSchema.optional(),
      username: z.string().nullable()
    })
    .nullable(),
  workspace: z
    .object({
      id: z.string().min(1),
      slug: z.string().min(1)
    })
    .nullable(),
  nextRoute: z.string().min(1)
});

export type AuthSession = z.infer<typeof authSessionSchema>;
```

Modify `packages/shared/src/index.ts`:

```ts
export * from "./auth";
```

Keep all existing exports in `packages/shared/src/index.ts`; add the auth export at the top or bottom of the file.

- [ ] **Step 4: Run the shared tests**

Run:

```sh
npm run test -w @centralee/shared -- auth.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```sh
git add packages/shared/src/auth.ts packages/shared/src/index.ts packages/shared/tests/auth.test.ts
git commit -m "feat: add shared auth contracts"
```

---

### Task 2: Worker Auth Route Foundation

**Files:**
- Create: `apps/worker/src/env.ts`
- Create: `apps/worker/src/auth/authRoutes.ts`
- Modify: `apps/worker/src/router.ts`
- Modify: `apps/worker/src/index.ts`
- Modify: `apps/worker/src/responses.ts`
- Test: `apps/worker/tests/router.test.ts`

- [ ] **Step 1: Write failing router tests for auth routing**

Modify `apps/worker/tests/router.test.ts` so route calls pass a minimal env:

```ts
const testEnv = {
  API_VERSION: "v1",
  FIREBASE_PROJECT_ID: "centralee-app",
  FIREBASE_CLIENT_EMAIL: "firebase-adminsdk@example.iam.gserviceaccount.com",
  FIREBASE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\ntest\\n-----END PRIVATE KEY-----\\n",
  FIREBASE_WEB_API_KEY: "test-api-key",
  BREVO_API_KEY: "test-brevo-key",
  AUTH_EMAIL_FROM: "auth@auth.centralee.com",
  PUBLIC_APP_URL: "https://app.centralee.com"
};
```

Update every `routeRequest(request)` call to `routeRequest(request, testEnv)`.

Add:

```ts
it("routes auth email link requests to the auth handler", async () => {
  const response = await routeRequest(
    new Request("https://apifreelancer.centralee.com/v1/auth/email-link", {
      method: "POST",
      body: JSON.stringify({ email: "bad", intent: "signup" })
    }),
    testEnv
  );
  const body = await readJson(response);

  expect(response.status).toBe(400);
  expect(body.error?.code).toBe("validation_error");
});
```

- [ ] **Step 2: Run the failing worker router test**

Run:

```sh
npm run test -w @centralee/worker -- router.test.ts
```

Expected: FAIL because `routeRequest` does not accept env and auth routes are not delegated.

- [ ] **Step 3: Add env and route delegation**

Create `apps/worker/src/env.ts`:

```ts
export interface Env {
  API_VERSION: string;
  FIREBASE_PROJECT_ID: string;
  FIREBASE_CLIENT_EMAIL: string;
  FIREBASE_PRIVATE_KEY: string;
  FIREBASE_WEB_API_KEY: string;
  BREVO_API_KEY: string;
  AUTH_EMAIL_FROM: string;
  PUBLIC_APP_URL: string;
}
```

Modify `apps/worker/src/responses.ts`:

```ts
export type ApiErrorCode =
  | "not_found"
  | "method_not_allowed"
  | "missing_authorization"
  | "invalid_authorization"
  | "validation_error"
  | "username_unavailable"
  | "provider_error"
  | "not_implemented";
```

Create `apps/worker/src/auth/authRoutes.ts` with a validation-first auth email handler:

```ts
import { authEmailLinkRequestSchema } from "@centralee/shared";
import { Env } from "../env";
import { errorResponse, jsonResponse } from "../responses";

export async function routeAuthRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname === "/v1/auth/email-link") {
    if (request.method !== "POST") {
      return errorResponse("method_not_allowed", "Use POST for auth email links.", 405);
    }

    const body = await request.json().catch(() => null);
    const parsed = authEmailLinkRequestSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("validation_error", "Enter a valid email address.", 400);
    }

    return jsonResponse({ sent: true, provider: "brevo", from: env.AUTH_EMAIL_FROM });
  }

  return errorResponse("not_found", "Auth route not found.", 404, { path: url.pathname });
}
```

Modify `apps/worker/src/router.ts`:

```ts
import { apiRouteGroups } from "@centralee/config";
import { routeAuthRequest } from "./auth/authRoutes";
import { Env } from "./env";
import { errorResponse, jsonResponse } from "./responses";

function hasBearerToken(request: Request) {
  return request.headers.get("authorization")?.startsWith("Bearer ") ?? false;
}

function isKnownRouteGroup(pathname: string) {
  return apiRouteGroups.some((routeGroup) => pathname === routeGroup || pathname.startsWith(`${routeGroup}/`));
}

export async function routeRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname === "/health") {
    return jsonResponse({ ok: true, service: "centralee-freelancer-api" });
  }

  if (url.pathname === "/v1/auth/session") {
    if (request.method !== "GET") {
      return errorResponse("method_not_allowed", "Use GET for session lookup.", 405);
    }

    if (!hasBearerToken(request)) {
      return errorResponse("missing_authorization", "Missing Authorization bearer token.", 401);
    }

    return jsonResponse({
      authenticated: true,
      firebaseVerification: "pending"
    });
  }

  if (url.pathname.startsWith("/v1/auth/")) {
    return routeAuthRequest(request, env);
  }

  if (isKnownRouteGroup(url.pathname)) {
    return errorResponse(
      "not_implemented",
      "This API route group is reserved by the scaffold and has not been implemented yet.",
      501,
      { path: url.pathname }
    );
  }

  return errorResponse("not_found", "API route not found.", 404, { path: url.pathname });
}
```

Modify `apps/worker/src/index.ts`:

```ts
import { Env } from "./env";
import { routeRequest } from "./router";

export type { Env };

export default {
  fetch(request: Request, env: Env, _ctx: ExecutionContext) {
    return routeRequest(request, env);
  }
};
```

- [ ] **Step 4: Run the worker router tests**

Run:

```sh
npm run test -w @centralee/worker -- router.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```sh
git add apps/worker/src/env.ts apps/worker/src/auth/authRoutes.ts apps/worker/src/router.ts apps/worker/src/index.ts apps/worker/src/responses.ts apps/worker/tests/router.test.ts
git commit -m "feat: route worker auth endpoints"
```

---

### Task 3: Worker Firebase Action Links And Brevo Delivery

**Files:**
- Create: `apps/worker/src/auth/googleAccessToken.ts`
- Create: `apps/worker/src/auth/firebaseIdentity.ts`
- Create: `apps/worker/src/auth/brevo.ts`
- Modify: `apps/worker/src/auth/authRoutes.ts`
- Test: `apps/worker/tests/auth.test.ts`

- [ ] **Step 1: Write failing auth email tests**

Create `apps/worker/tests/auth.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { routeAuthRequest } from "../src/auth/authRoutes";
import { Env } from "../src/env";

const env: Env = {
  API_VERSION: "v1",
  FIREBASE_PROJECT_ID: "centralee-app",
  FIREBASE_CLIENT_EMAIL: "firebase-adminsdk@example.iam.gserviceaccount.com",
  FIREBASE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\ntest\\n-----END PRIVATE KEY-----\\n",
  FIREBASE_WEB_API_KEY: "test-api-key",
  BREVO_API_KEY: "test-brevo-key",
  AUTH_EMAIL_FROM: "auth@auth.centralee.com",
  PUBLIC_APP_URL: "https://app.centralee.com"
};

async function readJson(response: Response) {
  return response.json() as Promise<{ data?: unknown; error?: { code: string }; requestId: string }>;
}

describe("auth email route", () => {
  it("returns generic success after creating a Firebase link and sending through Brevo", async () => {
    const createEmailActionLink = vi.fn().mockResolvedValue("https://centralee-app.firebaseapp.com/action?mode=signIn&oobCode=abc");
    const sendAuthEmail = vi.fn().mockResolvedValue({ messageId: "msg_123" });

    const response = await routeAuthRequest(
      new Request("https://apifreelancer.centralee.com/v1/auth/email-link", {
        method: "POST",
        body: JSON.stringify({ email: "user@example.com", intent: "signup" })
      }),
      env,
      { createEmailActionLink, sendAuthEmail }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toEqual({ sent: true });
    expect(createEmailActionLink).toHaveBeenCalledWith(env, {
      email: "user@example.com",
      intent: "signup",
      continueUrl: "https://app.centralee.com/auth/action?intent=signup"
    });
    expect(sendAuthEmail).toHaveBeenCalledWith(env, {
      to: "user@example.com",
      intent: "signup",
      actionLink: "https://centralee-app.firebaseapp.com/action?mode=signIn&oobCode=abc"
    });
  });
});
```

- [ ] **Step 2: Run the failing auth test**

Run:

```sh
npm run test -w @centralee/worker -- auth.test.ts
```

Expected: FAIL because route dependency injection and provider helpers do not exist.

- [ ] **Step 3: Implement provider helpers**

Create `apps/worker/src/auth/googleAccessToken.ts`:

```ts
import { Env } from "../env";

const tokenEndpoint = "https://oauth2.googleapis.com/token";

function base64Url(input: ArrayBuffer | string) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function pemToArrayBuffer(pem: string) {
  const normalized = pem.replace(/\\n/g, "\n");
  const base64 = normalized
    .replace("-----BEGIN PRIVATE KEY-----", "")
    .replace("-----END PRIVATE KEY-----", "")
    .replace(/\s/g, "");
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes.buffer;
}

async function signJwt(env: Env, scope: string) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64Url(
    JSON.stringify({
      iss: env.FIREBASE_CLIENT_EMAIL,
      scope,
      aud: tokenEndpoint,
      iat: now,
      exp: now + 3600
    })
  );
  const unsigned = `${header}.${claims}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(env.FIREBASE_PRIVATE_KEY),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  return `${unsigned}.${base64Url(signature)}`;
}

export async function getGoogleAccessToken(env: Env, scope = "https://www.googleapis.com/auth/identitytoolkit") {
  const assertion = await signJwt(env, scope);
  const response = await fetch(tokenEndpoint, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion
    })
  });

  if (!response.ok) {
    throw new Error(`Google OAuth token request failed with ${response.status}`);
  }

  const body = (await response.json()) as { access_token: string };
  return body.access_token;
}
```

Create `apps/worker/src/auth/firebaseIdentity.ts`:

```ts
import { AuthEmailIntent } from "@centralee/shared";
import { Env } from "../env";
import { getGoogleAccessToken } from "./googleAccessToken";

export type CreateEmailActionLinkInput = {
  email: string;
  intent: AuthEmailIntent;
  continueUrl: string;
};

export async function createEmailActionLink(env: Env, input: CreateEmailActionLinkInput) {
  const accessToken = await getGoogleAccessToken(env);
  const response = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode", {
    method: "POST",
    headers: {
      authorization: `Bearer ${accessToken}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      requestType: "EMAIL_SIGNIN",
      email: input.email,
      continueUrl: input.continueUrl,
      canHandleCodeInApp: true,
      returnOobLink: true,
      targetProjectId: env.FIREBASE_PROJECT_ID
    })
  });

  if (!response.ok) {
    throw new Error(`Firebase action link request failed with ${response.status}`);
  }

  const body = (await response.json()) as { oobLink?: string };
  if (!body.oobLink) {
    throw new Error("Firebase action link response did not include oobLink");
  }

  return body.oobLink;
}
```

Create `apps/worker/src/auth/brevo.ts`:

```ts
import { AuthEmailIntent } from "@centralee/shared";
import { Env } from "../env";

type SendAuthEmailInput = {
  to: string;
  intent: AuthEmailIntent;
  actionLink: string;
};

const subjects: Record<AuthEmailIntent, string> = {
  signup: "Finish creating your Centralee workspace",
  login: "Log in to Centralee",
  password_help: "Access your Centralee account"
};

export async function sendAuthEmail(env: Env, input: SendAuthEmailInput) {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": env.BREVO_API_KEY,
      "content-type": "application/json",
      accept: "application/json"
    },
    body: JSON.stringify({
      sender: { name: "Centralee", email: env.AUTH_EMAIL_FROM },
      to: [{ email: input.to }],
      subject: subjects[input.intent],
      htmlContent: `<p>Use this secure link to continue with Centralee:</p><p><a href="${input.actionLink}">Continue to Centralee</a></p><p>If you did not request this, you can ignore this email.</p>`,
      textContent: `Use this secure link to continue with Centralee: ${input.actionLink}`
    })
  });

  if (!response.ok) {
    throw new Error(`Brevo send failed with ${response.status}`);
  }

  return (await response.json()) as { messageId?: string };
}
```

- [ ] **Step 4: Wire auth route dependencies**

Modify `apps/worker/src/auth/authRoutes.ts`:

```ts
import { authEmailLinkRequestSchema } from "@centralee/shared";
import { Env } from "../env";
import { errorResponse, jsonResponse } from "../responses";
import { sendAuthEmail as defaultSendAuthEmail } from "./brevo";
import { createEmailActionLink as defaultCreateEmailActionLink } from "./firebaseIdentity";

type AuthRouteDependencies = {
  createEmailActionLink?: typeof defaultCreateEmailActionLink;
  sendAuthEmail?: typeof defaultSendAuthEmail;
};

export async function routeAuthRequest(request: Request, env: Env, dependencies: AuthRouteDependencies = {}): Promise<Response> {
  const url = new URL(request.url);
  const createEmailActionLink = dependencies.createEmailActionLink ?? defaultCreateEmailActionLink;
  const sendAuthEmail = dependencies.sendAuthEmail ?? defaultSendAuthEmail;

  if (url.pathname === "/v1/auth/email-link") {
    if (request.method !== "POST") {
      return errorResponse("method_not_allowed", "Use POST for auth email links.", 405);
    }

    const body = await request.json().catch(() => null);
    const parsed = authEmailLinkRequestSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("validation_error", "Enter a valid email address.", 400);
    }

    try {
      const continueUrl = `${env.PUBLIC_APP_URL}/auth/action?intent=${parsed.data.intent}`;
      const actionLink = await createEmailActionLink(env, { ...parsed.data, continueUrl });
      await sendAuthEmail(env, { to: parsed.data.email, intent: parsed.data.intent, actionLink });
      return jsonResponse({ sent: true });
    } catch {
      return errorResponse("provider_error", "We could not send that email right now.", 502);
    }
  }

  return errorResponse("not_found", "Auth route not found.", 404, { path: url.pathname });
}
```

- [ ] **Step 5: Run the auth tests**

Run:

```sh
npm run test -w @centralee/worker -- auth.test.ts router.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```sh
git add apps/worker/src/auth apps/worker/tests/auth.test.ts
git commit -m "feat: send auth links through brevo"
```

---

### Task 4: Worker Session And Onboarding API

**Files:**
- Create: `apps/worker/src/auth/firestoreAuthStore.ts`
- Modify: `apps/worker/src/auth/firebaseIdentity.ts`
- Modify: `apps/worker/src/auth/authRoutes.ts`
- Test: `apps/worker/tests/auth.test.ts`

- [ ] **Step 1: Add failing tests for session, username, and onboarding completion**

Append to `apps/worker/tests/auth.test.ts`:

```ts
it("returns session state for an authenticated freelancer", async () => {
  const verifyFirebaseToken = vi.fn().mockResolvedValue({
    uid: "uid_123",
    email: "user@example.com",
    emailVerified: true,
    name: "Apoorv"
  });
  const store = {
    getProfile: vi.fn().mockResolvedValue(null),
    saveProfile: vi.fn(),
    saveFreelancerType: vi.fn(),
    isUsernameAvailable: vi.fn(),
    completeOnboarding: vi.fn()
  };

  const response = await routeAuthRequest(
    new Request("https://apifreelancer.centralee.com/v1/auth/session", {
      headers: { authorization: "Bearer firebase-token" }
    }),
    env,
    { verifyFirebaseToken, store }
  );
  const body = await readJson(response);

  expect(response.status).toBe(200);
  expect(body.data).toMatchObject({
    authenticated: true,
    nextRoute: "/onboarding/profile"
  });
});

it("checks username availability through the store", async () => {
  const verifyFirebaseToken = vi.fn().mockResolvedValue({ uid: "uid_123", emailVerified: true });
  const store = {
    getProfile: vi.fn(),
    saveProfile: vi.fn(),
    saveFreelancerType: vi.fn(),
    isUsernameAvailable: vi.fn().mockResolvedValue(true),
    completeOnboarding: vi.fn()
  };

  const response = await routeAuthRequest(
    new Request("https://apifreelancer.centralee.com/v1/auth/usernames/apoorvdesigns", {
      headers: { authorization: "Bearer firebase-token" }
    }),
    env,
    { verifyFirebaseToken, store }
  );
  const body = await readJson(response);

  expect(response.status).toBe(200);
  expect(body.data).toEqual({ username: "apoorvdesigns", available: true });
});

it("completes onboarding and returns the completed session", async () => {
  const verifyFirebaseToken = vi.fn().mockResolvedValue({
    uid: "uid_123",
    email: "user@example.com",
    emailVerified: true,
    name: "Apoorv"
  });
  const store = {
    getProfile: vi.fn(),
    saveProfile: vi.fn(),
    saveFreelancerType: vi.fn(),
    isUsernameAvailable: vi.fn(),
    completeOnboarding: vi.fn().mockResolvedValue({
      onboardingStatus: "complete",
      username: "apoorvdesigns",
      freelancerType: "web_developer"
    })
  };

  const response = await routeAuthRequest(
    new Request("https://apifreelancer.centralee.com/v1/auth/onboarding/complete", {
      method: "POST",
      headers: { authorization: "Bearer firebase-token" },
      body: JSON.stringify({ username: "apoorvdesigns" })
    }),
    env,
    { verifyFirebaseToken, store }
  );
  const body = await readJson(response);

  expect(response.status).toBe(200);
  expect(body.data).toMatchObject({
    profile: { onboardingStatus: "complete", username: "apoorvdesigns" },
    workspace: { id: "apoorvdesigns", slug: "apoorvdesigns" },
    nextRoute: "/dashboard"
  });
});
```

- [ ] **Step 2: Run the failing tests**

Run:

```sh
npm run test -w @centralee/worker -- auth.test.ts
```

Expected: FAIL because session/onboarding routes and dependency types are not implemented.

- [ ] **Step 3: Implement Firebase token lookup**

Append to `apps/worker/src/auth/firebaseIdentity.ts`:

```ts
export type VerifiedFirebaseUser = {
  uid: string;
  email?: string;
  emailVerified: boolean;
  name?: string;
};

export async function verifyFirebaseToken(env: Env, token: string): Promise<VerifiedFirebaseUser> {
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${env.FIREBASE_WEB_API_KEY}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ idToken: token })
  });

  if (!response.ok) {
    throw new Error(`Firebase token lookup failed with ${response.status}`);
  }

  const body = (await response.json()) as {
    users?: Array<{
      localId: string;
      email?: string;
      emailVerified?: boolean;
      displayName?: string;
    }>;
  };
  const user = body.users?.[0];
  if (!user) {
    throw new Error("Firebase token lookup returned no user");
  }

  return {
    uid: user.localId,
    email: user.email,
    emailVerified: user.emailVerified ?? false,
    name: user.displayName
  };
}
```

- [ ] **Step 4: Implement Firestore auth store**

Create `apps/worker/src/auth/firestoreAuthStore.ts`:

```ts
import { FreelancerType } from "@centralee/shared";
import { Env } from "../env";
import { getGoogleAccessToken } from "./googleAccessToken";

export type AuthProfile = {
  onboardingStatus: "needs_profile" | "needs_freelancer_type" | "needs_username" | "complete";
  name?: string;
  age?: number;
  gender?: string;
  dob?: string;
  freelancerType?: FreelancerType;
  username: string | null;
};

export type AuthStore = {
  getProfile(uid: string): Promise<AuthProfile | null>;
  saveProfile(uid: string, input: { name: string; age?: number; gender?: string; dob?: string }): Promise<AuthProfile>;
  saveFreelancerType(uid: string, freelancerType: FreelancerType): Promise<AuthProfile>;
  isUsernameAvailable(username: string): Promise<boolean>;
  completeOnboarding(input: {
    uid: string;
    email?: string;
    emailVerified: boolean;
    name?: string;
    username: string;
  }): Promise<AuthProfile>;
};

type FirestoreValue =
  | { stringValue: string }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { nullValue: null }
  | { mapValue: { fields: Record<string, FirestoreValue> } };

type FirestoreDocument = {
  name: string;
  fields?: Record<string, FirestoreValue>;
};

function documentsBase(env: Env) {
  return `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
}

function stringValue(value: string | undefined): FirestoreValue {
  return value ? { stringValue: value } : { nullValue: null };
}

function optionalIntegerValue(value: number | undefined): FirestoreValue {
  return typeof value === "number" ? { integerValue: String(value) } : { nullValue: null };
}

function readString(fields: Record<string, FirestoreValue> | undefined, key: string) {
  const value = fields?.[key];
  return value && "stringValue" in value ? value.stringValue : undefined;
}

function readNumber(fields: Record<string, FirestoreValue> | undefined, key: string) {
  const value = fields?.[key];
  return value && "integerValue" in value ? Number(value.integerValue) : undefined;
}

function profileFromDocument(document: FirestoreDocument | null): AuthProfile | null {
  if (!document?.fields) {
    return null;
  }

  return {
    onboardingStatus:
      (readString(document.fields, "onboardingStatus") as AuthProfile["onboardingStatus"] | undefined) ?? "needs_profile",
    name: readString(document.fields, "name"),
    age: readNumber(document.fields, "age"),
    gender: readString(document.fields, "gender"),
    dob: readString(document.fields, "dob"),
    freelancerType: readString(document.fields, "freelancerType") as FreelancerType | undefined,
    username: readString(document.fields, "username") ?? null
  };
}

async function firestoreFetch(env: Env, path: string, init: RequestInit = {}) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  return fetch(`${documentsBase(env)}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      ...init.headers
    }
  });
}

async function getDocument(env: Env, path: string) {
  const response = await firestoreFetch(env, `/${path}`);
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Firestore get ${path} failed with ${response.status}`);
  }
  return (await response.json()) as FirestoreDocument;
}

async function commit(env: Env, writes: unknown[]) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  const response = await fetch(`${documentsBase(env)}:commit`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({ writes })
  });
  if (!response.ok) {
    throw new Error(`Firestore commit failed with ${response.status}`);
  }
}

function documentName(env: Env, path: string) {
  return `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}`;
}

function updateWrite(env: Env, path: string, fields: Record<string, FirestoreValue>) {
  return {
    update: {
      name: documentName(env, path),
      fields
    }
  };
}

function createWrite(env: Env, path: string, fields: Record<string, FirestoreValue>) {
  return {
    update: {
      name: documentName(env, path),
      fields
    },
    currentDocument: { exists: false }
  };
}

export function createFirestoreAuthStore(env: Env): AuthStore {
  return {
    async getProfile(uid) {
      return profileFromDocument(await getDocument(env, `users/${uid}`));
    },

    async saveProfile(uid, input) {
      const existing = await this.getProfile(uid);
      const onboardingStatus =
        existing?.onboardingStatus === "complete" || existing?.freelancerType ? existing.onboardingStatus : "needs_freelancer_type";
      await commit(env, [
        updateWrite(env, `users/${uid}`, {
          name: stringValue(input.name),
          age: optionalIntegerValue(input.age),
          gender: stringValue(input.gender),
          dob: stringValue(input.dob),
          onboardingStatus: { stringValue: onboardingStatus },
          username: stringValue(existing?.username ?? undefined)
        })
      ]);
      return {
        ...existing,
        ...input,
        onboardingStatus,
        username: existing?.username ?? null
      };
    },

    async saveFreelancerType(uid, freelancerType) {
      const existing = await this.getProfile(uid);
      await commit(env, [
        updateWrite(env, `users/${uid}`, {
          name: stringValue(existing?.name),
          age: optionalIntegerValue(existing?.age),
          gender: stringValue(existing?.gender),
          dob: stringValue(existing?.dob),
          freelancerType: { stringValue: freelancerType },
          onboardingStatus: { stringValue: "needs_username" },
          username: stringValue(existing?.username ?? undefined)
        })
      ]);
      return {
        ...existing,
        freelancerType,
        onboardingStatus: "needs_username",
        username: existing?.username ?? null
      };
    },

    async isUsernameAvailable(username) {
      return (await getDocument(env, `usernames/${username}`)) === null;
    },

    async completeOnboarding(input) {
      const existing = await this.getProfile(input.uid);
      const freelancerType = existing?.freelancerType;
      if (!existing?.name || !freelancerType) {
        throw new Error("Profile and freelancer type are required before username completion");
      }

      const now = new Date().toISOString();
      await commit(env, [
        createWrite(env, `usernames/${input.username}`, {
          username: { stringValue: input.username },
          uid: { stringValue: input.uid },
          workspaceId: { stringValue: input.username },
          freelancerType: { stringValue: freelancerType },
          createdAt: { stringValue: now }
        }),
        updateWrite(env, `users/${input.uid}`, {
          uid: { stringValue: input.uid },
          email: stringValue(input.email),
          emailVerified: { booleanValue: input.emailVerified },
          name: { stringValue: existing.name },
          age: optionalIntegerValue(existing.age),
          gender: stringValue(existing.gender),
          dob: stringValue(existing.dob),
          freelancerType: { stringValue: freelancerType },
          username: { stringValue: input.username },
          workspaceId: { stringValue: input.username },
          onboardingStatus: { stringValue: "complete" },
          updatedAt: { stringValue: now }
        }),
        createWrite(env, `workspaces/${input.username}`, {
          id: { stringValue: input.username },
          slug: { stringValue: input.username },
          name: { stringValue: input.username },
          ownerUserId: { stringValue: input.uid },
          billingEmail: stringValue(input.email),
          freelancerType: { stringValue: freelancerType },
          currency: { stringValue: "INR" },
          timezone: { stringValue: "Asia/Kolkata" },
          createdAt: { stringValue: now },
          updatedAt: { stringValue: now }
        }),
        createWrite(env, `workspaces/${input.username}/members/${input.uid}`, {
          uid: { stringValue: input.uid },
          role: { stringValue: "owner" },
          createdAt: { stringValue: now }
        })
      ]);

      return {
        ...existing,
        freelancerType,
        onboardingStatus: "complete",
        username: input.username
      };
    }
  };
}
```

- [ ] **Step 5: Implement auth routes against dependency interfaces**

Modify `apps/worker/src/auth/authRoutes.ts` to include session/onboarding handling:

```ts
import {
  authEmailLinkRequestSchema,
  onboardingCompleteSchema,
  onboardingFreelancerTypeSchema,
  onboardingProfileSchema,
  usernameSchema
} from "@centralee/shared";
import { Env } from "../env";
import { errorResponse, jsonResponse } from "../responses";
import { sendAuthEmail as defaultSendAuthEmail } from "./brevo";
import { AuthStore, createFirestoreAuthStore } from "./firestoreAuthStore";
import {
  createEmailActionLink as defaultCreateEmailActionLink,
  verifyFirebaseToken as defaultVerifyFirebaseToken,
  VerifiedFirebaseUser
} from "./firebaseIdentity";

type AuthRouteDependencies = {
  createEmailActionLink?: typeof defaultCreateEmailActionLink;
  sendAuthEmail?: typeof defaultSendAuthEmail;
  verifyFirebaseToken?: typeof defaultVerifyFirebaseToken;
  store?: AuthStore;
};

function bearerToken(request: Request) {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) {
    return null;
  }
  return header.slice("Bearer ".length);
}

async function verifiedUser(request: Request, env: Env, verifyFirebaseToken: typeof defaultVerifyFirebaseToken) {
  const token = bearerToken(request);
  if (!token) {
    return null;
  }
  return verifyFirebaseToken(env, token);
}

function sessionFrom(user: VerifiedFirebaseUser, profile: Awaited<ReturnType<AuthStore["getProfile"]>>) {
  const onboardingStatus = profile?.onboardingStatus ?? "needs_profile";
  const nextRoute =
    onboardingStatus === "complete"
      ? "/dashboard"
      : onboardingStatus === "needs_freelancer_type"
        ? "/onboarding/freelancer-type"
        : onboardingStatus === "needs_username"
          ? "/onboarding/username"
          : "/onboarding/profile";

  return {
    authenticated: true,
    user,
    profile: profile ?? { onboardingStatus, username: null },
    workspace: profile?.username ? { id: profile.username, slug: profile.username } : null,
    nextRoute
  };
}

export async function routeAuthRequest(request: Request, env: Env, dependencies: AuthRouteDependencies = {}): Promise<Response> {
  const url = new URL(request.url);
  const createEmailActionLink = dependencies.createEmailActionLink ?? defaultCreateEmailActionLink;
  const sendAuthEmail = dependencies.sendAuthEmail ?? defaultSendAuthEmail;
  const verifyFirebaseToken = dependencies.verifyFirebaseToken ?? defaultVerifyFirebaseToken;
  const store = dependencies.store ?? createFirestoreAuthStore(env);

  if (url.pathname === "/v1/auth/email-link") {
    if (request.method !== "POST") {
      return errorResponse("method_not_allowed", "Use POST for auth email links.", 405);
    }
    const body = await request.json().catch(() => null);
    const parsed = authEmailLinkRequestSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "Enter a valid email address.", 400);
    }
    try {
      const continueUrl = `${env.PUBLIC_APP_URL}/auth/action?intent=${parsed.data.intent}`;
      const actionLink = await createEmailActionLink(env, { ...parsed.data, continueUrl });
      await sendAuthEmail(env, { to: parsed.data.email, intent: parsed.data.intent, actionLink });
      return jsonResponse({ sent: true });
    } catch {
      return errorResponse("provider_error", "We could not send that email right now.", 502);
    }
  }

  let user: VerifiedFirebaseUser;
  try {
    const maybeUser = await verifiedUser(request, env, verifyFirebaseToken);
    if (!maybeUser) {
      return errorResponse("missing_authorization", "Missing Authorization bearer token.", 401);
    }
    user = maybeUser;
  } catch {
    return errorResponse("invalid_authorization", "Invalid Authorization bearer token.", 401);
  }

  if (url.pathname === "/v1/auth/session" && request.method === "GET") {
    const profile = await store.getProfile(user.uid);
    return jsonResponse(sessionFrom(user, profile));
  }

  if (url.pathname === "/v1/auth/onboarding/profile" && request.method === "POST") {
    const body = await request.json().catch(() => null);
    const parsed = onboardingProfileSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "Check the profile fields and try again.", 400);
    }
    const profile = await store.saveProfile(user.uid, parsed.data);
    return jsonResponse(sessionFrom(user, profile));
  }

  if (url.pathname === "/v1/auth/onboarding/freelancer-type" && request.method === "POST") {
    const body = await request.json().catch(() => null);
    const parsed = onboardingFreelancerTypeSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "Choose a valid freelancer type.", 400);
    }
    const profile = await store.saveFreelancerType(user.uid, parsed.data.freelancerType);
    return jsonResponse(sessionFrom(user, profile));
  }

  if (url.pathname.startsWith("/v1/auth/usernames/") && request.method === "GET") {
    const candidate = decodeURIComponent(url.pathname.replace("/v1/auth/usernames/", ""));
    const parsed = usernameSchema.safeParse(candidate);
    if (!parsed.success) {
      return errorResponse("validation_error", "Choose a valid username.", 400);
    }
    const available = await store.isUsernameAvailable(parsed.data);
    return jsonResponse({ username: parsed.data, available });
  }

  if (url.pathname === "/v1/auth/onboarding/complete" && request.method === "POST") {
    const body = await request.json().catch(() => null);
    const parsed = onboardingCompleteSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "Choose a valid username.", 400);
    }
    try {
      const profile = await store.completeOnboarding({ ...user, username: parsed.data.username });
      return jsonResponse(sessionFrom(user, profile));
    } catch {
      return errorResponse("username_unavailable", "That username is not available.", 409);
    }
  }

  return errorResponse("not_found", "Auth route not found.", 404, { path: url.pathname });
}
```

- [ ] **Step 6: Modify `router.ts` to delegate all `/v1/auth/*` routes**

In `apps/worker/src/router.ts`, move auth delegation before the special session block:

```ts
if (url.pathname === "/v1/auth/session" || url.pathname.startsWith("/v1/auth/")) {
  return routeAuthRequest(request, env);
}
```

Remove the old inline `/v1/auth/session` block.

- [ ] **Step 7: Run worker tests**

Run:

```sh
npm run test -w @centralee/worker
```

Expected: PASS.

- [ ] **Step 8: Commit**

```sh
git add apps/worker/src/auth apps/worker/src/router.ts apps/worker/tests/auth.test.ts apps/worker/tests/router.test.ts
git commit -m "feat: add auth session onboarding api"
```

---

### Task 5: Web Firebase Client And Auth Provider

**Files:**
- Create: `apps/web/src/lib/firebase.ts`
- Modify: `apps/web/src/lib/apiClient.ts`
- Modify: `apps/web/src/auth/AuthProvider.tsx`
- Test: `apps/web/tests/auth-provider.test.tsx`

- [ ] **Step 1: Write failing AuthProvider tests**

Create `apps/web/tests/auth-provider.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AuthProvider, useAuth } from "../src/auth/AuthProvider";

function Probe() {
  const auth = useAuth();
  return (
    <div>
      <span data-testid="loading">{String(auth.isLoading)}</span>
      <span data-testid="authenticated">{String(auth.isAuthenticated)}</span>
    </div>
  );
}

describe("AuthProvider", () => {
  it("exposes loading and authentication state", () => {
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>
    );

    expect(screen.getByTestId("loading")).toHaveTextContent(/true|false/);
    expect(screen.getByTestId("authenticated")).toHaveTextContent(/true|false/);
  });
});
```

- [ ] **Step 2: Run the failing web auth test**

Run:

```sh
npm run test -w @centralee/web -- auth-provider.test.tsx
```

Expected: FAIL because `AuthProvider` does not expose the new state shape.

- [ ] **Step 3: Add Firebase client setup**

Create `apps/web/src/lib/firebase.ts`:

```ts
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const requiredEnv = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

for (const [key, value] of Object.entries(requiredEnv)) {
  if (!value) {
    throw new Error(`Missing Firebase web env value: ${key}`);
  }
}

export const firebaseApp = initializeApp({
  apiKey: requiredEnv.apiKey,
  authDomain: requiredEnv.authDomain,
  projectId: requiredEnv.projectId,
  appId: requiredEnv.appId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID
});

export const firebaseAuth = getAuth(firebaseApp);
```

- [ ] **Step 4: Add typed API helpers**

Modify `apps/web/src/lib/apiClient.ts`:

```ts
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8787";

type ApiSuccess<T> = {
  data: T;
  requestId: string;
};

async function parseResponse<T>(response: Response): Promise<T> {
  const body = (await response.json()) as ApiSuccess<T> | { error: { message: string }; requestId: string };
  if (!response.ok || "error" in body) {
    throw new Error("error" in body ? body.error.message : `API request failed with ${response.status}`);
  }
  return body.data;
}

export async function apiGet<T>(path: string, token?: string): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined
  });
  return parseResponse<T>(response);
}

export async function apiPost<T>(path: string, body: unknown, token?: string): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify(body)
  });
  return parseResponse<T>(response);
}
```

- [ ] **Step 5: Implement AuthProvider**

Modify `apps/web/src/auth/AuthProvider.tsx`:

```tsx
import { AuthSession } from "@centralee/shared";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { apiGet } from "../lib/apiClient";
import { firebaseAuth } from "../lib/firebase";

type AuthContextValue = {
  isLoading: boolean;
  isAuthenticated: boolean;
  firebaseUser: User | null;
  session: AuthSession | null;
  token: string | null;
  refreshSession: () => Promise<AuthSession | null>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue>({
  isLoading: true,
  isAuthenticated: false,
  firebaseUser: null,
  session: null,
  token: null,
  refreshSession: async () => null,
  logout: async () => undefined
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);

  async function refreshSession() {
    const currentUser = firebaseAuth.currentUser;
    if (!currentUser) {
      setSession(null);
      setToken(null);
      return null;
    }
    const idToken = await currentUser.getIdToken();
    setToken(idToken);
    const nextSession = await apiGet<AuthSession>("/v1/auth/session", idToken);
    setSession(nextSession);
    return nextSession;
  }

  useEffect(() => {
    return onAuthStateChanged(firebaseAuth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setToken(null);
        setSession(null);
        setIsLoading(false);
        return;
      }
      try {
        await refreshSession();
      } finally {
        setIsLoading(false);
      }
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      isLoading,
      isAuthenticated: Boolean(firebaseUser),
      firebaseUser,
      session,
      token,
      refreshSession,
      logout: () => signOut(firebaseAuth)
    }),
    [firebaseUser, isLoading, session, token]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
```

- [ ] **Step 6: Run web auth tests**

Run:

```sh
npm run test -w @centralee/web -- auth-provider.test.tsx
```

Expected: PASS after adding Firebase env fallbacks/mocks if the test environment needs them.

- [ ] **Step 7: Commit**

```sh
git add apps/web/src/lib/firebase.ts apps/web/src/lib/apiClient.ts apps/web/src/auth/AuthProvider.tsx apps/web/tests/auth-provider.test.tsx
git commit -m "feat: wire web firebase auth state"
```

---

### Task 6: Web Login, Signup, Auth Action, And Onboarding Routes

**Files:**
- Create: `apps/web/src/auth/authActions.ts`
- Create: `apps/web/src/pages/AuthActionPage.tsx`
- Create: `apps/web/src/pages/onboarding/ProfileOnboardingPage.tsx`
- Create: `apps/web/src/pages/onboarding/FreelancerTypePage.tsx`
- Create: `apps/web/src/pages/onboarding/UsernamePage.tsx`
- Modify: `apps/web/src/pages/LoginPage.tsx`
- Modify: `apps/web/src/pages/SignupPage.tsx`
- Modify: `apps/web/src/routes/router.tsx`
- Test: `apps/web/tests/auth-pages.test.tsx`

- [ ] **Step 1: Write failing page tests**

Create `apps/web/tests/auth-pages.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { LoginPage } from "../src/pages/LoginPage";
import { SignupPage } from "../src/pages/SignupPage";

describe("auth pages", () => {
  it("renders the required login options", () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByRole("button", { name: /continue with google/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /log in with password/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /send login link/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /forgot password/i })).toBeInTheDocument();
  });

  it("renders the required signup options", () => {
    render(
      <MemoryRouter>
        <SignupPage />
      </MemoryRouter>
    );

    expect(screen.getByRole("button", { name: /continue with google/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /send signup link/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the failing page tests**

Run:

```sh
npm run test -w @centralee/web -- auth-pages.test.tsx
```

Expected: FAIL because the current pages do not expose all required controls.

- [ ] **Step 3: Implement auth action helpers**

Create `apps/web/src/auth/authActions.ts`:

```ts
import { AuthEmailIntent } from "@centralee/shared";
import {
  confirmPasswordReset,
  GoogleAuthProvider,
  isSignInWithEmailLink,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPopup,
  updatePassword
} from "firebase/auth";
import { apiPost } from "../lib/apiClient";
import { firebaseAuth } from "../lib/firebase";

export function signInWithGoogle() {
  return signInWithPopup(firebaseAuth, new GoogleAuthProvider());
}

export function signInWithPassword(email: string, password: string) {
  return signInWithEmailAndPassword(firebaseAuth, email, password);
}

export async function requestAuthEmailLink(email: string, intent: AuthEmailIntent) {
  localStorage.setItem("centralee_auth_email", email);
  await apiPost<{ sent: true }>("/v1/auth/email-link", { email, intent });
}

export function completeEmailLinkSignIn(url: string) {
  if (!isSignInWithEmailLink(firebaseAuth, url)) {
    throw new Error("This sign-in link is invalid or expired.");
  }
  const email = localStorage.getItem("centralee_auth_email");
  if (!email) {
    throw new Error("Open this link in the same browser where you requested it.");
  }
  return signInWithEmailLink(firebaseAuth, email, url);
}

export function changeCurrentPassword(password: string) {
  if (!firebaseAuth.currentUser) {
    throw new Error("You must be signed in to change your password.");
  }
  return updatePassword(firebaseAuth.currentUser, password);
}

export { confirmPasswordReset, sendPasswordResetEmail };
```

- [ ] **Step 4: Replace login/signup pages with simple functional forms**

Replace `apps/web/src/pages/LoginPage.tsx`:

```tsx
import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { requestAuthEmailLink, signInWithGoogle, signInWithPassword } from "../auth/authActions";
import { useAuth } from "../auth/AuthProvider";

export function LoginPage() {
  const navigate = useNavigate();
  const { refreshSession } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  async function finishAuth() {
    const session = await refreshSession();
    navigate(session?.nextRoute ?? "/dashboard", { replace: true });
  }

  async function handleGoogle() {
    setMessage("");
    await signInWithGoogle();
    await finishAuth();
  }

  async function handlePassword(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    await signInWithPassword(email, password);
    await finishAuth();
  }

  async function handleEmailLink(intent: "login" | "password_help") {
    setMessage("");
    await requestAuthEmailLink(email, intent);
    setMessage("Check your email for a secure link.");
  }

  return (
    <main className="grid min-h-screen place-items-center bg-paper px-5 text-ink">
      <section className="w-full max-w-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Centralee</p>
        <h1 className="mt-3 text-3xl font-semibold">Log in to your workspace</h1>
        <button className="mt-8 w-full rounded-md border border-line px-4 py-2.5 text-sm font-semibold" onClick={handleGoogle} type="button">
          Continue with Google
        </button>
        <form className="mt-5 space-y-4" onSubmit={handlePassword}>
          <label className="block text-sm font-medium">
            Email
            <input className="mt-2 w-full rounded-md border border-line px-3 py-2" onChange={(event) => setEmail(event.target.value)} type="email" value={email} />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input className="mt-2 w-full rounded-md border border-line px-3 py-2" onChange={(event) => setPassword(event.target.value)} type="password" value={password} />
          </label>
          <button className="w-full rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white" type="submit">
            Log in with password
          </button>
        </form>
        <button className="mt-3 w-full rounded-md border border-line px-4 py-2.5 text-sm font-semibold" onClick={() => handleEmailLink("login")} type="button">
          Send login link
        </button>
        <button className="mt-3 w-full text-sm font-semibold text-accent" onClick={() => handleEmailLink("password_help")} type="button">
          Forgot password
        </button>
        {message ? <p className="mt-4 text-sm text-neutral-600">{message}</p> : null}
        <p className="mt-5 text-sm text-neutral-600">
          New to Centralee? <Link className="font-semibold text-accent" to="/signup">Create an account</Link>
        </p>
      </section>
    </main>
  );
}
```

Replace `apps/web/src/pages/SignupPage.tsx`:

```tsx
import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { requestAuthEmailLink, signInWithGoogle } from "../auth/authActions";
import { useAuth } from "../auth/AuthProvider";

export function SignupPage() {
  const navigate = useNavigate();
  const { refreshSession } = useAuth();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  async function handleGoogle() {
    setMessage("");
    await signInWithGoogle();
    const session = await refreshSession();
    navigate(session?.nextRoute ?? "/onboarding/profile", { replace: true });
  }

  async function handleEmailSignup(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    await requestAuthEmailLink(email, "signup");
    setMessage("Check your email to finish creating your account.");
  }

  return (
    <main className="grid min-h-screen place-items-center bg-paper px-5 text-ink">
      <section className="w-full max-w-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Centralee</p>
        <h1 className="mt-3 text-3xl font-semibold">Create your workspace</h1>
        <button className="mt-8 w-full rounded-md border border-line px-4 py-2.5 text-sm font-semibold" onClick={handleGoogle} type="button">
          Continue with Google
        </button>
        <form className="mt-5 space-y-4" onSubmit={handleEmailSignup}>
          <label className="block text-sm font-medium">
            Email
            <input className="mt-2 w-full rounded-md border border-line px-3 py-2" onChange={(event) => setEmail(event.target.value)} type="email" value={email} />
          </label>
          <button className="w-full rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white" type="submit">
            Send signup link
          </button>
        </form>
        {message ? <p className="mt-4 text-sm text-neutral-600">{message}</p> : null}
        <p className="mt-5 text-sm text-neutral-600">
          Already have an account? <Link className="font-semibold text-accent" to="/login">Log in</Link>
        </p>
      </section>
    </main>
  );
}
```

- [ ] **Step 5: Add auth action and onboarding pages**

Create `AuthActionPage.tsx` to call `completeEmailLinkSignIn(window.location.href)`, then redirect:

```tsx
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { completeEmailLinkSignIn } from "../auth/authActions";
import { useAuth } from "../auth/AuthProvider";

export function AuthActionPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { refreshSession } = useAuth();
  const [message, setMessage] = useState("Finishing secure sign-in...");

  useEffect(() => {
    async function finish() {
      try {
        await completeEmailLinkSignIn(window.location.href);
        const session = await refreshSession();
        if (params.get("intent") === "password_help") {
          navigate("/onboarding/profile", { replace: true });
          return;
        }
        navigate(session?.nextRoute ?? "/dashboard", { replace: true });
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "This link could not be used.");
      }
    }
    void finish();
  }, [navigate, params, refreshSession]);

  return <main className="grid min-h-screen place-items-center bg-paper px-5 text-ink">{message}</main>;
}
```

Create `apps/web/src/pages/onboarding/ProfileOnboardingPage.tsx`:

```tsx
import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthSession } from "@centralee/shared";
import { useAuth } from "../../auth/AuthProvider";
import { apiPost } from "../../lib/apiClient";

export function ProfileOnboardingPage() {
  const navigate = useNavigate();
  const { token, refreshSession } = useAuth();
  const [name, setName] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    const session = await apiPost<AuthSession>("/v1/auth/onboarding/profile", { name }, token);
    await refreshSession();
    navigate(session.nextRoute, { replace: true });
  }

  return (
    <main className="grid min-h-screen place-items-center bg-paper px-5 text-ink">
      <form className="w-full max-w-sm space-y-4" onSubmit={handleSubmit}>
        <h1 className="text-3xl font-semibold">Tell us your name</h1>
        <input className="w-full rounded-md border border-line px-3 py-2" onChange={(event) => setName(event.target.value)} placeholder="Name" value={name} />
        <button className="w-full rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white" type="submit">Continue</button>
      </form>
    </main>
  );
}
```

Create `apps/web/src/pages/onboarding/FreelancerTypePage.tsx`:

```tsx
import { AuthSession, freelancerTypeLabels, freelancerTypes, FreelancerType } from "@centralee/shared";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthProvider";
import { apiPost } from "../../lib/apiClient";

export function FreelancerTypePage() {
  const navigate = useNavigate();
  const { token, refreshSession } = useAuth();

  async function choose(freelancerType: FreelancerType) {
    if (!token) return;
    const session = await apiPost<AuthSession>("/v1/auth/onboarding/freelancer-type", { freelancerType }, token);
    await refreshSession();
    navigate(session.nextRoute, { replace: true });
  }

  return (
    <main className="grid min-h-screen place-items-center bg-paper px-5 text-ink">
      <section className="w-full max-w-lg">
        <h1 className="text-3xl font-semibold">What kind of freelancer are you?</h1>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {freelancerTypes.map((type) => (
            <button className="rounded-md border border-line px-4 py-3 text-left text-sm font-semibold" key={type} onClick={() => choose(type)} type="button">
              {freelancerTypeLabels[type]}
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
```

Create `apps/web/src/pages/onboarding/UsernamePage.tsx`:

```tsx
import { AuthSession } from "@centralee/shared";
import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthProvider";
import { apiGet, apiPost } from "../../lib/apiClient";

type UsernameAvailability = {
  username: string;
  available: boolean;
};

export function UsernamePage() {
  const navigate = useNavigate();
  const { token, refreshSession } = useAuth();
  const [username, setUsername] = useState("");
  const [message, setMessage] = useState("");

  async function check() {
    if (!token || !username) return;
    const result = await apiGet<UsernameAvailability>(`/v1/auth/usernames/${encodeURIComponent(username)}`, token);
    setMessage(result.available ? "Username is available." : "Username is not available.");
  }

  async function complete(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    const session = await apiPost<AuthSession>("/v1/auth/onboarding/complete", { username }, token);
    await refreshSession();
    navigate(session.nextRoute, { replace: true });
  }

  return (
    <main className="grid min-h-screen place-items-center bg-paper px-5 text-ink">
      <form className="w-full max-w-sm space-y-4" onSubmit={complete}>
        <h1 className="text-3xl font-semibold">Choose your username</h1>
        <input className="w-full rounded-md border border-line px-3 py-2" onChange={(event) => setUsername(event.target.value)} placeholder="apoorvdesigns" value={username} />
        <button className="w-full rounded-md border border-line px-4 py-2.5 text-sm font-semibold" onClick={check} type="button">Check availability</button>
        <button className="w-full rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white" type="submit">Finish setup</button>
        {message ? <p className="text-sm text-neutral-600">{message}</p> : null}
      </form>
    </main>
  );
}
```

- [ ] **Step 6: Register routes**

Modify `apps/web/src/routes/router.tsx`:

```tsx
{ path: "/auth/action", element: <AuthActionPage /> },
{ path: "/onboarding/profile", element: <ProfileOnboardingPage /> },
{ path: "/onboarding/freelancer-type", element: <FreelancerTypePage /> },
{ path: "/onboarding/username", element: <UsernamePage /> },
```

- [ ] **Step 7: Run web page tests**

Run:

```sh
npm run test -w @centralee/web -- auth-pages.test.tsx
```

Expected: PASS.

- [ ] **Step 8: Commit**

```sh
git add apps/web/src/auth/authActions.ts apps/web/src/pages apps/web/src/routes/router.tsx apps/web/tests/auth-pages.test.tsx
git commit -m "feat: add auth and onboarding pages"
```

---

### Task 7: Environment Documentation And Verification

**Files:**
- Modify: `.env.example`
- Modify: `README.md`
- Modify: `apps/worker/wrangler.toml`

- [ ] **Step 1: Update environment examples without secrets**

Modify `.env.example`:

```txt
# Web
VITE_API_BASE_URL=https://apifreelancer.centralee.com
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=centralee-app.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=centralee-app
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_STORAGE_BUCKET=centralee-app.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=588515951714
VITE_IMAGEKIT_PUBLIC_KEY=
VITE_IMAGEKIT_URL_ENDPOINT=

# Worker vars
API_VERSION=v1
FIREBASE_PROJECT_ID=centralee-app
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
FIREBASE_WEB_API_KEY=
AUTH_EMAIL_FROM=auth@auth.centralee.com
PUBLIC_APP_URL=https://app.centralee.com

# Worker secrets
BREVO_API_KEY=
IMAGEKIT_PRIVATE_KEY=
ZEPTOMAIL_API_KEY=
```

- [ ] **Step 2: Update Wrangler public vars**

Modify `apps/worker/wrangler.toml`:

```toml
name = "centralee-freelancer-api"
main = "src/index.ts"
compatibility_date = "2026-06-28"

[vars]
API_VERSION = "v1"
FIREBASE_PROJECT_ID = "centralee-app"
AUTH_EMAIL_FROM = "auth@auth.centralee.com"
PUBLIC_APP_URL = "https://app.centralee.com"
```

Keep `BREVO_API_KEY`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, and `FIREBASE_WEB_API_KEY` out of `wrangler.toml`; set them with `wrangler secret put`.

- [ ] **Step 3: Update README setup notes**

Add:

```md
### Auth Setup

Firebase Auth must enable:

- Google provider
- Email/password provider
- Email link sign-in

Worker secrets:

```sh
npx wrangler secret put BREVO_API_KEY -c apps/worker/wrangler.toml
npx wrangler secret put FIREBASE_CLIENT_EMAIL -c apps/worker/wrangler.toml
npx wrangler secret put FIREBASE_PRIVATE_KEY -c apps/worker/wrangler.toml
npx wrangler secret put FIREBASE_WEB_API_KEY -c apps/worker/wrangler.toml
```

Do not commit provider API keys. Rotate any Brevo key that was pasted into chat or logs.
```

- [ ] **Step 4: Run full verification**

Run:

```sh
npm run typecheck
npm test
npm run build
git status --short
```

Expected:

- Typecheck passes.
- Tests pass.
- Build passes.
- Git status shows only intended changes before commit.

- [ ] **Step 5: Commit**

```sh
git add .env.example README.md apps/worker/wrangler.toml
git commit -m "docs: document auth environment setup"
```

---

## Self-Review

Spec coverage:

- Freelancer-only login/signup is covered by Tasks 5 and 6.
- Google, email/password, email link, and password-help flows are covered by Tasks 3, 5, and 6.
- Brevo auth email delivery is covered by Task 3.
- Worker session and onboarding APIs are covered by Task 4.
- Username validation and fixed freelancer types are covered by Task 1.
- Environment handling and secret safety are covered by Task 7.
