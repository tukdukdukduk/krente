import { describe, expect, it, vi } from "vitest";
import { routeAuthRequest } from "../src/auth/authRoutes";
import type { AuthStore } from "../src/auth/firestoreAuthStore";
import type { Env } from "../src/env";

const env: Env = {
  API_VERSION: "v1",
  FIREBASE_PROJECT_ID: "centralee-app",
  FIREBASE_CLIENT_EMAIL: "firebase-adminsdk@example.iam.gserviceaccount.com",
  FIREBASE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\ntest\\n-----END PRIVATE KEY-----\\n",
  FIREBASE_WEB_API_KEY: "test-api-key",
  BREVO_API_KEY: "test-brevo-key",
  ZEPTOMAIL_API_KEY: "test-zepto-key",
  AUTH_EMAIL_FROM: "auth@auth.centralee.com",
  PUBLIC_APP_URL: "https://app.centralee.com",
  WORKSPACE_EMAIL_FROM: "app@app.centralee.com",
  GOOGLE_CALENDAR_ID: "calendar@centralee.test"
};

type JsonBody = {
  data?: unknown;
  error?: {
    code: string;
  };
  requestId: string;
};

async function readJson(response: Response) {
  return response.json() as Promise<JsonBody>;
}

function createStore(overrides = {}) {
  return {
    getProfile: vi.fn().mockResolvedValue(null),
    saveProfile: vi.fn(),
    saveFreelancerType: vi.fn(),
    isUsernameAvailable: vi.fn(),
    saveUsername: vi.fn(),
    completeAvatar: vi.fn(),
    markDashboardIntroSeen: vi.fn(),
    completeOnboarding: vi.fn(),
    ...overrides
  } as unknown as AuthStore;
}

describe("auth routes", () => {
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
      actionLink: "https://centralee-app.firebaseapp.com/action?mode=signIn&oobCode=abc",
      data: { name: undefined, username: undefined }
    });
  });

  it("returns session state for an authenticated freelancer", async () => {
    const verifyFirebaseToken = vi.fn().mockResolvedValue({
      uid: "uid_123",
      email: "user@example.com",
      emailVerified: true,
      name: "Apoorv"
    });
    const store = createStore();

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
    expect(verifyFirebaseToken).toHaveBeenCalledWith(env, "firebase-token");
  });

  it("returns method_not_allowed for onboarding route method mismatches", async () => {
    const verifyFirebaseToken = vi.fn().mockResolvedValue({
      uid: "uid_123",
      email: "user@example.com",
      emailVerified: true,
      name: "Apoorv"
    });
    const store = createStore();

    const response = await routeAuthRequest(
      new Request("https://apifreelancer.centralee.com/v1/auth/onboarding/profile", {
        headers: { authorization: "Bearer firebase-token" }
      }),
      env,
      { verifyFirebaseToken, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(405);
    expect(body.error?.code).toBe("method_not_allowed");
  });

  it("checks username availability through the store", async () => {
    const verifyFirebaseToken = vi.fn().mockResolvedValue({ uid: "uid_123", emailVerified: true });
    const store = createStore({
      isUsernameAvailable: vi.fn().mockResolvedValue(true)
    });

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

  it("treats repeated username onboarding submissions as idempotent", async () => {
    const verifyFirebaseToken = vi.fn().mockResolvedValue({
      uid: "uid_123",
      email: "user@example.com",
      emailVerified: true,
      name: "Apoorv"
    });
    const store = createStore({
      getProfile: vi.fn().mockResolvedValue({
        onboardingStatus: "needs_avatar",
        username: "apoorvdesigns",
        name: "Apoorv",
        freelancerType: "web_developer"
      }),
      saveUsername: vi.fn()
    });

    const response = await routeAuthRequest(
      new Request("https://apifreelancer.centralee.com/v1/auth/onboarding/username", {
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
      profile: { username: "apoorvdesigns", onboardingStatus: "needs_avatar" },
      nextRoute: "/onboarding/avatar"
    });
    expect(store.saveUsername).not.toHaveBeenCalled();
  });

  it("rejects username changes after a workspace username exists", async () => {
    const verifyFirebaseToken = vi.fn().mockResolvedValue({
      uid: "uid_123",
      email: "user@example.com",
      emailVerified: true,
      name: "Apoorv"
    });
    const store = createStore({
      getProfile: vi.fn().mockResolvedValue({
        onboardingStatus: "needs_avatar",
        username: "apoorvdesigns",
        name: "Apoorv",
        freelancerType: "web_developer"
      }),
      saveUsername: vi.fn()
    });

    const response = await routeAuthRequest(
      new Request("https://apifreelancer.centralee.com/v1/auth/onboarding/username", {
        method: "POST",
        headers: { authorization: "Bearer firebase-token" },
        body: JSON.stringify({ username: "new-name" })
      }),
      env,
      { verifyFirebaseToken, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(409);
    expect(body.error?.code).toBe("username_unavailable");
    expect(store.saveUsername).not.toHaveBeenCalled();
  });

  it("completes onboarding and returns the completed session", async () => {
    const verifyFirebaseToken = vi.fn().mockResolvedValue({
      uid: "uid_123",
      email: "user@example.com",
      emailVerified: true,
      name: "Apoorv"
    });
    const store = createStore({
      completeAvatar: vi.fn().mockResolvedValue({
        onboardingStatus: "complete",
        username: "apoorvdesigns",
        freelancerType: "web_developer"
      })
    });
    const sendAuthEmail = vi.fn().mockResolvedValue({ messageId: "welcome_123" });

    const response = await routeAuthRequest(
      new Request("https://apifreelancer.centralee.com/v1/auth/onboarding/complete", {
        method: "POST",
        headers: { authorization: "Bearer firebase-token" },
        body: JSON.stringify({})
      }),
      env,
      { verifyFirebaseToken, store, sendAuthEmail }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({
      profile: { onboardingStatus: "complete", username: "apoorvdesigns" },
      workspace: { id: "apoorvdesigns", slug: "apoorvdesigns" },
      nextRoute: "/dashboard"
    });
  });

  it("marks the dashboard intro as seen and returns the refreshed session", async () => {
    const verifyFirebaseToken = vi.fn().mockResolvedValue({
      uid: "uid_123",
      email: "user@example.com",
      emailVerified: true,
      name: "Apoorv"
    });
    const store = createStore({
      markDashboardIntroSeen: vi.fn().mockResolvedValue({
        onboardingStatus: "complete",
        username: "apoorvdesigns",
        freelancerType: "web_developer",
        dashboardIntroSeen: true
      })
    });

    const response = await routeAuthRequest(
      new Request("https://apifreelancer.centralee.com/v1/auth/dashboard-intro/complete", {
        method: "POST",
        headers: { authorization: "Bearer firebase-token" }
      }),
      env,
      { verifyFirebaseToken, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(store.markDashboardIntroSeen).toHaveBeenCalledWith("uid_123");
    expect(body.data).toMatchObject({
      profile: {
        onboardingStatus: "complete",
        username: "apoorvdesigns",
        dashboardIntroSeen: true
      },
      nextRoute: "/dashboard"
    });
  });

  it("fails safely when ImageKit signing is not configured", async () => {
    const verifyFirebaseToken = vi.fn().mockResolvedValue({
      uid: "uid_123",
      email: "user@example.com",
      emailVerified: true,
      name: "Apoorv"
    });
    const store = createStore();

    const response = await routeAuthRequest(
      new Request("https://apifreelancer.centralee.com/v1/auth/imagekit-auth", {
        headers: { authorization: "Bearer firebase-token" }
      }),
      env,
      { verifyFirebaseToken, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(502);
    expect(body.error?.code).toBe("provider_error");
  });

  it("creates ImageKit signatures on the documented upload endpoint", async () => {
    const verifyFirebaseToken = vi.fn().mockResolvedValue({
      uid: "uid_123",
      email: "user@example.com",
      emailVerified: true,
      name: "Apoorv"
    });
    const store = createStore();
    const envWithImageKit = {
      ...env,
      IMAGEKIT_PRIVATE_KEY: "private_test_key"
    };

    const response = await routeAuthRequest(
      new Request("https://apifreelancer.centralee.com/v1/uploads/imagekit-signature", {
        method: "POST",
        headers: {
          authorization: "Bearer firebase-token",
          "content-type": "application/json"
        },
        body: JSON.stringify({ context: "avatar" })
      }),
      envWithImageKit,
      { verifyFirebaseToken, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toEqual({
      token: expect.any(String),
      expire: expect.any(Number),
      signature: expect.stringMatching(/^[a-f0-9]{40}$/)
    });
  });
});
