import { describe, expect, it } from "vitest";
import { routeRequest } from "../src/router";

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
    const response = await routeRequest(new Request("https://apifreelancer.centralee.com/health"));
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toEqual({ ok: true, service: "centralee-freelancer-api" });
    expect(body.requestId).toMatch(/^req_/);
  });

  it("requires authorization for session lookup", async () => {
    const response = await routeRequest(new Request("https://apifreelancer.centralee.com/v1/auth/session"));
    const body = await readJson(response);

    expect(response.status).toBe(401);
    expect(body.error?.code).toBe("missing_authorization");
  });

  it("keeps documented route groups reserved until product logic is added", async () => {
    const response = await routeRequest(new Request("https://apifreelancer.centralee.com/v1/clients"));
    const body = await readJson(response);

    expect(response.status).toBe(501);
    expect(body.error?.code).toBe("not_implemented");
    expect(body.error?.details?.path).toBe("/v1/clients");
  });

  it("returns not found for unknown routes", async () => {
    const response = await routeRequest(new Request("https://apifreelancer.centralee.com/v1/unknown"));
    const body = await readJson(response);

    expect(response.status).toBe(404);
    expect(body.error?.code).toBe("not_found");
  });
});
