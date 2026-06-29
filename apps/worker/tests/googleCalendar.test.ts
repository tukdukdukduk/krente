import { describe, expect, it } from "vitest";
import type { Env } from "../src/env";
import { createCalendarMeeting } from "../src/meetings/googleCalendar";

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
  GOOGLE_CALENDAR_ID: ""
};

describe("google calendar meeting adapter", () => {
  it("returns a safe integration error when Google meeting env is missing", async () => {
    await expect(
      createCalendarMeeting(env, {
        projectName: "Orbit Site",
        freelancerName: "Apoorv",
        freelancerEmail: "freelancer@example.com",
        clientName: "Client X",
        clientEmail: "client@example.com",
        requestedStartAt: "2026-07-01T10:00:00.000Z",
        requestedEndAt: "2026-07-01T11:00:00.000Z",
        requestedTimezone: "Asia/Kolkata",
        projectLink: "https://app.centralee.com/projects/apoorvdesigns/orbit-site"
      })
    ).rejects.toThrow("Google meeting integration is not configured.");
  });
});
