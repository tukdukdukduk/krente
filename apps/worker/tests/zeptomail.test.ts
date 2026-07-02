import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Env } from "../src/env";
import { sendMeetingEmail } from "../src/meetings/zeptomail";

const env: Env = {
  API_VERSION: "v1",
  FIREBASE_PROJECT_ID: "centralee-app",
  FIREBASE_CLIENT_EMAIL: "firebase-adminsdk@example.iam.gserviceaccount.com",
  FIREBASE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\ntest\\n-----END PRIVATE KEY-----\\n",
  FIREBASE_WEB_API_KEY: "test-api-key",
  BREVO_API_KEY: "test-brevo-key",
  ZEPTOMAIL_API_KEY: "test-zepto-key",
  ZEPTOMAIL_API_HOST: "api.zeptomail.in",
  AUTH_EMAIL_FROM: "auth@auth.centralee.com",
  PUBLIC_APP_URL: "https://app.centralee.com",
  WORKSPACE_EMAIL_FROM: "app@app.centralee.com",
  GOOGLE_CALENDAR_ID: "calendar@centralee.test"
};

describe("ZeptoMail workspace sender", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("uses the configured ZeptoMail host and workspace sender", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [{ code: "OK" }] }), { status: 201 }))
    );

    await sendMeetingEmail(env, {
      kind: "meeting_request",
      to: "client@example.com",
      freelancerName: "Apoorv",
      clientName: "Client X",
      projectName: "Orbit Site",
      projectLink: "https://app.centralee.com/projects/apoorvdesigns/orbit-site",
      requestedStartAt: "2026-07-01T10:00:00.000Z",
      requestedEndAt: "2026-07-01T11:00:00.000Z",
      requestedTimezone: "Asia/Kolkata"
    });

    expect(fetch).toHaveBeenCalledWith(
      "https://api.zeptomail.in/v1.1/email",
      expect.objectContaining({
        headers: expect.objectContaining({
          authorization: "test-zepto-key"
        }),
        body: expect.stringContaining('"address":"app@app.centralee.com"')
      })
    );
  });
});
