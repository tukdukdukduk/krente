import { beforeEach, describe, expect, it, vi } from "vitest";
import { getGoogleAccessToken, resetGoogleAccessTokenCache } from "../src/auth/googleAccessToken";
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

describe("getGoogleAccessToken", () => {
  beforeEach(() => {
    resetGoogleAccessTokenCache();
    vi.restoreAllMocks();
    vi.stubGlobal("crypto", {
      subtle: {
        importKey: vi.fn().mockResolvedValue("test-key"),
        sign: vi.fn().mockResolvedValue(new Uint8Array([1, 2, 3]).buffer)
      }
    });
  });

  it("reuses a cached token for the same scope", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ access_token: "cached-token", expires_in: 3600 }), {
          status: 200,
          headers: { "content-type": "application/json" }
        })
      )
    );

    const first = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
    const second = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");

    expect(first).toBe("cached-token");
    expect(second).toBe("cached-token");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
