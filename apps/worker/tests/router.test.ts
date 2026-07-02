import { describe, expect, it } from "vitest";
import { routeRequest } from "../src/router";

const testEnv = {
  API_VERSION: "v1",
  FIREBASE_PROJECT_ID: "centralee-test",
  FIREBASE_CLIENT_EMAIL: "firebase@centralee.test",
  FIREBASE_PRIVATE_KEY: "test-private-key",
  FIREBASE_WEB_API_KEY: "test-web-api-key",
  BREVO_API_KEY: "test-brevo-key",
  ZEPTOMAIL_API_KEY: "test-zepto-key",
  AUTH_EMAIL_FROM: "Auth <auth@centralee.test>",
  PUBLIC_APP_URL: "https://app.centralee.test",
  WORKSPACE_EMAIL_FROM: "app@app.centralee.test",
  GOOGLE_CALENDAR_ID: "calendar@centralee.test"
};

type JsonBody = {
  data?: unknown;
  error?: {
    code: string;
    details?: Record<string, unknown>;
  };
  requestId: string;
};

async function readJson(response: Response) {
  return response.json() as Promise<JsonBody>;
}

describe("worker router", () => {
  it("responds to health checks", async () => {
    const response = await routeRequest(new Request("https://apifreelancer.centralee.com/health"), testEnv);
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(body.data).toEqual({ ok: true, service: "centralee-freelancer-api" });
    expect(body.requestId).toMatch(/^req_/);
  });

  it("responds to CORS preflight requests", async () => {
    const response = await routeRequest(
      new Request("https://apifreelancer.centralee.com/v1/auth/session", {
        method: "OPTIONS"
      }),
      testEnv
    );

    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(response.headers.get("access-control-allow-headers")).toContain("Authorization");
  });

  it("requires authorization for session lookup", async () => {
    const response = await routeRequest(new Request("https://apifreelancer.centralee.com/v1/auth/session"), testEnv);
    const body = await readJson(response);

    expect(response.status).toBe(401);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(body.error?.code).toBe("missing_authorization");
  });

  it("does not expose Firestore debug routes", async () => {
    const response = await routeRequest(new Request("https://apifreelancer.centralee.com/debug/firestore-ping"), testEnv);
    const body = await readJson(response);

    expect(response.status).toBe(404);
    expect(body.error?.code).toBe("not_found");
  });

  it("routes upload signatures through authenticated backend handling", async () => {
    const response = await routeRequest(
      new Request("https://apifreelancer.centralee.com/v1/uploads/imagekit-signature", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ context: "avatar" })
      }),
      testEnv
    );
    const body = await readJson(response);

    expect(response.status).toBe(401);
    expect(body.error?.code).toBe("missing_authorization");
  });

  it("rejects invalid auth email-link input", async () => {
    const response = await routeRequest(
      new Request("https://apifreelancer.centralee.com/v1/auth/email-link", {
        method: "POST",
        body: JSON.stringify({ intent: "signup" }),
        headers: {
          "content-type": "application/json"
        }
      }),
      testEnv
    );
    const body = await readJson(response);

    expect(response.status).toBe(400);
    expect(body.error?.code).toBe("validation_error");
  });

  it("requires authorization for client summaries", async () => {
    const response = await routeRequest(new Request("https://apifreelancer.centralee.com/v1/clients"), testEnv);
    const body = await readJson(response);

    expect(response.status).toBe(401);
    expect(body.error?.code).toBe("missing_authorization");
  });

  it("requires authorization for project routes", async () => {
    const response = await routeRequest(new Request("https://apifreelancer.centralee.com/v1/projects"), testEnv);
    const body = await readJson(response);

    expect(response.status).toBe(401);
    expect(body.error?.code).toBe("missing_authorization");
  });

  it("requires authorization for invoice routes", async () => {
    const response = await routeRequest(new Request("https://apifreelancer.centralee.com/v1/invoices"), testEnv);
    const body = await readJson(response);

    expect(response.status).toBe(401);
    expect(body.error?.code).toBe("missing_authorization");
  });

  it("requires authorization for settings routes", async () => {
    const response = await routeRequest(new Request("https://apifreelancer.centralee.com/v1/settings"), testEnv);
    const body = await readJson(response);

    expect(response.status).toBe(401);
    expect(body.error?.code).toBe("missing_authorization");
  });

  it("requires authorization for dashboard routes", async () => {
    const response = await routeRequest(new Request("https://apifreelancer.centralee.com/v1/dashboard"), testEnv);
    const body = await readJson(response);

    expect(response.status).toBe(401);
    expect(body.error?.code).toBe("missing_authorization");
  });

  it("requires authorization for dashboard reminder routes", async () => {
    const response = await routeRequest(new Request("https://apifreelancer.centralee.com/v1/dashboard/reminders"), testEnv);
    const body = await readJson(response);

    expect(response.status).toBe(401);
    expect(body.error?.code).toBe("missing_authorization");
  });

  it("validates public project meeting requests without requiring workspace auth", async () => {
    const response = await routeRequest(
      new Request("https://apifreelancer.centralee.com/v1/public/projects/apoorvdesigns/orbit-site/meetings", {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({})
      }),
      testEnv
    );
    const body = await readJson(response);

    expect(response.status).toBe(400);
    expect(body.error?.code).toBe("validation_error");
  });

  it("returns not found for unknown routes", async () => {
    const response = await routeRequest(new Request("https://apifreelancer.centralee.com/v1/unknown"), testEnv);
    const body = await readJson(response);

    expect(response.status).toBe(404);
    expect(body.error?.code).toBe("not_found");
  });

  it("returns internal_error for unexpected route failures", async () => {
    const response = await routeRequest(
      new Request("https://apifreelancer.centralee.com/v1/public/projects/apoorvdesigns/orbit-site"),
      testEnv
    );
    const body = await readJson(response);

    expect(response.status).toBe(500);
    expect(body.error?.code).toBe("internal_error");
  });
});
