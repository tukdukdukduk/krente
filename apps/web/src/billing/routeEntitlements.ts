import type { PlanEntitlements } from "@centralee/shared";
import type { AppRoutePath } from "@centralee/config";

export const routeEntitlements: Partial<Record<AppRoutePath, keyof PlanEntitlements>> = {
  "/crm": "clientManagement",
  "/pipeline": "clientManagement",
  "/leads": "clientManagement",
  "/clients": "clientManagement",
  "/feedback": "clientManagement",
  "/contracts": "digitalSignatures",
  "/payments": "clientManagement"
};
