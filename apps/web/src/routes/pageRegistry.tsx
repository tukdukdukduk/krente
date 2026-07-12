import type { AppRoutePath } from "@centralee/config";
import { lazy, type ComponentType } from "react";

const pageLoaders = {
  dashboard: () => import("../pages/DashboardPage").then((m) => ({ default: m.DashboardPage })),
  crm: () => import("../pages/CrmPage").then((m) => ({ default: m.CrmPage })),
  pipeline: () => import("../pages/PipelinePage").then((m) => ({ default: m.PipelinePage })),
  leads: () => import("../pages/LeadsPage").then((m) => ({ default: m.LeadsPage })),
  proposals: () => import("../pages/ProposalsPage").then((m) => ({ default: m.ProposalsPage })),
  clients: () => import("../pages/ClientsPage").then((m) => ({ default: m.ClientsPage })),
  projects: () => import("../pages/ProjectsPage").then((m) => ({ default: m.ProjectsPage })),
  invoices: () => import("../pages/InvoicesPage").then((m) => ({ default: m.InvoicesPage })),
  contracts: () => import("../pages/ContractsPage").then((m) => ({ default: m.ContractsPage })),
  payments: () => import("../pages/PaymentsPage").then((m) => ({ default: m.PaymentsPage })),
  notifications: () => import("../pages/NotificationsPage").then((m) => ({ default: m.NotificationsPage })),
  settings: () => import("../pages/SettingsPage").then((m) => ({ default: m.SettingsPage })),
  account: () => import("../pages/AccountPage").then((m) => ({ default: m.AccountPage })),
  theme: () => import("../pages/ThemePage").then((m) => ({ default: m.ThemePage }))
};

const DashboardPage = lazy(pageLoaders.dashboard);
const CrmPage = lazy(pageLoaders.crm);
const PipelinePage = lazy(pageLoaders.pipeline);
const LeadsPage = lazy(pageLoaders.leads);
const ProposalsPage = lazy(pageLoaders.proposals);
const ClientsPage = lazy(pageLoaders.clients);
const ProjectsPage = lazy(pageLoaders.projects);
const InvoicesPage = lazy(pageLoaders.invoices);
const ContractsPage = lazy(pageLoaders.contracts);
const PaymentsPage = lazy(pageLoaders.payments);
const NotificationsPage = lazy(pageLoaders.notifications);
const SettingsPage = lazy(pageLoaders.settings);
const AccountPage = lazy(pageLoaders.account);
const ThemePage = lazy(pageLoaders.theme);

export function preloadWorkspacePages() {
  return Promise.allSettled(Object.values(pageLoaders).map((load) => load()));
}

export const pageRegistry: Record<AppRoutePath | "/theme" | "/settings/account", ComponentType> = {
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
  "/notifications": NotificationsPage,
  "/settings": SettingsPage,
  "/settings/account": AccountPage,
  "/theme": ThemePage
};
