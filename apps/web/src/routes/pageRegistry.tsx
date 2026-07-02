import type { AppRoutePath } from "@centralee/config";
import { lazy, type ComponentType, type LazyExoticComponent } from "react";

export const pageRegistry: Record<AppRoutePath, LazyExoticComponent<ComponentType>> = {
  "/dashboard": lazy(() => import("../pages/DashboardPage").then((module) => ({ default: module.DashboardPage }))),
  "/crm": lazy(() => import("../pages/CrmPage").then((module) => ({ default: module.CrmPage }))),
  "/pipeline": lazy(() => import("../pages/PipelinePage").then((module) => ({ default: module.PipelinePage }))),
  "/leads": lazy(() => import("../pages/LeadsPage").then((module) => ({ default: module.LeadsPage }))),
  "/proposals": lazy(() => import("../pages/ProposalsPage").then((module) => ({ default: module.ProposalsPage }))),
  "/clients": lazy(() => import("../pages/ClientsPage").then((module) => ({ default: module.ClientsPage }))),
  "/projects": lazy(() => import("../pages/ProjectsPage").then((module) => ({ default: module.ProjectsPage }))),
  "/invoices": lazy(() => import("../pages/InvoicesPage").then((module) => ({ default: module.InvoicesPage }))),
  "/contracts": lazy(() => import("../pages/ContractsPage").then((module) => ({ default: module.ContractsPage }))),
  "/payments": lazy(() => import("../pages/PaymentsPage").then((module) => ({ default: module.PaymentsPage }))),
  "/settings": lazy(() => import("../pages/SettingsPage").then((module) => ({ default: module.SettingsPage })))
};
