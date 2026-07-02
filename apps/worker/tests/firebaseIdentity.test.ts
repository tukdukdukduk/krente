import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetVerifiedFirebaseTokenCache,
  verifyFirebaseToken
} from "../src/auth/firebaseIdentity";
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

const token = "header.eyJleHAiOjQ3MDAwMDAwMDB9.signature";

describe("verifyFirebaseToken", () => {
  beforeEach(() => {
    resetVerifiedFirebaseTokenCache();
    vi.restoreAllMocks();
  });

  it("reuses the cached identity for the same token", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            users: [
              {
                localId: "uid_123",
                email: "user@example.com",
                emailVerified: true,
                displayName: "Apoorv"
              }
            ]
          }),
          {
            status: 200,
            headers: { "content-type": "application/json" }
          }
        )
      )
    );

    const first = await verifyFirebaseToken(env, token);
    const second = await verifyFirebaseToken(env, token);

    expect(first).toEqual(second);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
