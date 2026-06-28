import { appRoutes } from "@centralee/config";
import { describe, expect, it } from "vitest";
import { pageRegistry } from "../src/routes/pageRegistry";

describe("web route registry", () => {
  it("has a page component for every sidebar route", () => {
    for (const route of appRoutes) {
      expect(pageRegistry[route.path]).toBeTypeOf("function");
    }
  });

  it("keeps payments as the money-management page requested by the product flow", () => {
    const payments = appRoutes.find((route) => route.path === "/payments");

    expect(payments?.label).toBe("Payments");
    expect(payments?.section).toBe("money");
  });
});
