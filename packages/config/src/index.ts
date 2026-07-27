export const appRoutes = [
  { path: "/dashboard", label: "Dashboard", section: "overview" },
  { path: "/crm", label: "CRM", section: "relationships" },
  { path: "/pipeline", label: "Pipeline", section: "growth" },
  { path: "/leads", label: "Leads", section: "growth" },
  { path: "/proposals", label: "Proposals", section: "documents" },
  { path: "/clients", label: "Clients", section: "relationships" },
  { path: "/feedback", label: "Feedback", section: "relationships" },
  { path: "/projects", label: "Projects", section: "delivery" },
  { path: "/storage", label: "Storage", section: "delivery" },
  { path: "/invoices", label: "Invoices", section: "money" },
  { path: "/contracts", label: "Contracts", section: "documents" },
  { path: "/payments", label: "Payments", section: "money" },
  { path: "/notifications", label: "Notifications", section: "system" },
  { path: "/settings", label: "Settings", section: "account" }
] as const;

export const agencyAppRoutes = [
  ...appRoutes,
  { path: "/team", label: "Team", section: "system" }
] as const;

export const publicRoutes = [
  { path: "/login", label: "Login" },
  { path: "/signup", label: "Sign up" }
] as const;

export const apiRouteGroups = [
  "/v1/auth/session",
  "/v1/integrations",
  "/v1/workspaces",
  "/v1/crm",
  "/v1/clients",
  "/v1/lead-sources",
  "/v1/leads",
  "/v1/pipeline",
  "/v1/proposals",
  "/v1/invoices",
  "/v1/contracts",
  "/v1/money",
  "/v1/meetings",
  "/v1/notifications",
  "/v1/client-links",
  "/v1/email",
  "/v1/uploads/imagekit-signature",
  "/v1/settings",
  "/v1/billing",
  "/v1/community"
] as const;

export type AppRoutePath = (typeof appRoutes)[number]["path"];
export type AgencyAppRoutePath = (typeof agencyAppRoutes)[number]["path"];
export type PublicRoutePath = (typeof publicRoutes)[number]["path"];
export type ApiRouteGroup = (typeof apiRouteGroups)[number];
