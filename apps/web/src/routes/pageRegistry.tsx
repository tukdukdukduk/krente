import type { AppRoutePath } from "@centralee/config";
import { lazy, type ComponentType } from "react";

// Get the current path once when the registry is loaded
const currentPath = typeof window !== "undefined" ? window.location.pathname : "";

/**
 * Smart loader: If the user is currently on this path, immediately execute the import()
 * to start downloading the JS chunk in parallel with the Auth initialization waterfall.
 * Otherwise, return a standard lazy import that waits until render.
 */
function smartLazy<T = any>(path: AppRoutePath, importFn: () => Promise<T>, exportName: keyof T) {
  if (currentPath === path) {
    const promise = importFn(); // Eagerly start the fetch!
    return lazy(() => promise.then((m) => ({ default: m[exportName] as unknown as ComponentType })));
  }
  return lazy(() => importFn().then((m) => ({ default: m[exportName] as unknown as ComponentType })));
}

const DashboardPage = smartLazy("/dashboard", () => import("../pages/DashboardPage"), "DashboardPage");
const CrmPage = smartLazy("/crm", () => import("../pages/CrmPage"), "CrmPage");
const PipelinePage = smartLazy("/pipeline", () => import("../pages/PipelinePage"), "PipelinePage");
const LeadsPage = smartLazy("/leads", () => import("../pages/LeadsPage"), "LeadsPage");
const ProposalsPage = smartLazy("/proposals", () => import("../pages/ProposalsPage"), "ProposalsPage");
const ClientsPage = smartLazy("/clients", () => import("../pages/ClientsPage"), "ClientsPage");
const ProjectsPage = smartLazy("/projects", () => import("../pages/ProjectsPage"), "ProjectsPage");
const InvoicesPage = smartLazy("/invoices", () => import("../pages/InvoicesPage"), "InvoicesPage");
const ContractsPage = smartLazy("/contracts", () => import("../pages/ContractsPage"), "ContractsPage");
const PaymentsPage = smartLazy("/payments", () => import("../pages/PaymentsPage"), "PaymentsPage");
const SettingsPage = smartLazy("/settings", () => import("../pages/SettingsPage"), "SettingsPage");

export const pageRegistry: Record<AppRoutePath, ComponentType> = {
  "/dashboard": DashboardPage,
  "/crm": CrmPage,
  "/pipeline": PipelinePage,
  "/leads": LeadsPage,
  "/proposals": ProposalsPage,
  "/clients": ClientsPage,
  "/projects": ProjectsPage,
  "/invoices": InvoicesPage,
  "/contracts": ContractsPage,
  "/payments": PaymentsPage,
  "/settings": SettingsPage
};
