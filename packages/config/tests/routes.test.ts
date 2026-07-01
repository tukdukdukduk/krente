import { describe, expect, it } from "vitest";
import { apiRouteGroups, appRoutes, publicRoutes } from "../src/index";

describe("route config", () => {
  it("contains the first product pages requested for the app shell", () => {
    expect(appRoutes.map((route) => route.path)).toEqual([
      "/dashboard",
      "/crm",
      "/pipeline",
      "/leads",
      "/proposals",
      "/clients",
      "/projects",
      "/invoices",
      "/contracts",
      "/payments",
      "/settings"
    ]);
  });

  it("keeps login and signup as public routes", () => {
    expect(publicRoutes.map((route) => route.path)).toEqual(["/login", "/signup"]);
  });

  it("keeps the documented API route groups available", () => {
    expect(apiRouteGroups).toContain("/v1/auth/session");
    expect(apiRouteGroups).toContain("/v1/proposals");
    expect(apiRouteGroups).toContain("/v1/crm");
    expect(apiRouteGroups).toContain("/v1/contracts");
    expect(apiRouteGroups).toContain("/v1/money");
    expect(apiRouteGroups).toContain("/v1/uploads/imagekit-signature");
    expect(apiRouteGroups).toContain("/v1/email");
  });
});
