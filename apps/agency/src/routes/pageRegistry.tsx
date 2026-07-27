import type { AgencyAppRoutePath } from "@centralee/config";
import { lazy, type ComponentType } from "react";
import { AccountPage } from "../pages/AccountPage";

type PageModule = { default: ComponentType };
type PageLoader = () => Promise<PageModule>;

function reloadStaleChunk(key: string, load: PageLoader): PageLoader {
  const reloadKey = `centralee:chunk-reload:${key}`;
  return () => load().then((page) => {
    sessionStorage.removeItem(reloadKey);
    return page;
  }).catch((error) => {
    if (!sessionStorage.getItem(reloadKey)) {
      sessionStorage.setItem(reloadKey, "1");
      const url = new URL(window.location.href);
      url.searchParams.set("centralee-update", String(Date.now()));
      window.location.replace(url);
      return new Promise<PageModule>(() => {});
    }
    throw error;
  });
}

const pageLoaders = {
  dashboard: reloadStaleChunk("dashboard", () => import("../pages/DashboardPage").then((m) => ({ default: m.DashboardPage }))),
  crm: reloadStaleChunk("crm", () => import("../pages/CrmPage").then((m) => ({ default: m.CrmPage }))),
  pipeline: reloadStaleChunk("pipeline", () => import("../pages/PipelinePage").then((m) => ({ default: m.PipelinePage }))),
  leads: reloadStaleChunk("leads", () => import("../pages/LeadsPage").then((m) => ({ default: m.LeadsPage }))),
  proposals: reloadStaleChunk("proposals", () => import("../pages/ProposalsPage").then((m) => ({ default: m.ProposalsPage }))),
  clients: reloadStaleChunk("clients", () => import("../pages/ClientsPage").then((m) => ({ default: m.ClientsPage }))),
  feedback: reloadStaleChunk("feedback", () => import("../pages/FeedbackPage").then((m) => ({ default: m.FeedbackPage }))),
  projects: reloadStaleChunk("projects", () => import("../pages/ProjectsPage").then((m) => ({ default: m.ProjectsPage }))),
  storage: reloadStaleChunk("storage", () => import("../pages/StoragePage").then((m) => ({ default: m.StoragePage }))),
  invoices: reloadStaleChunk("invoices", () => import("../pages/InvoicesPage").then((m) => ({ default: m.InvoicesPage }))),
  contracts: reloadStaleChunk("contracts", () => import("../pages/ContractsPage").then((m) => ({ default: m.ContractsPage }))),
  payments: reloadStaleChunk("payments", () => import("../pages/PaymentsPage").then((m) => ({ default: m.PaymentsPage }))),
  notifications: reloadStaleChunk("notifications", () => import("../pages/NotificationsPage").then((m) => ({ default: m.NotificationsPage }))),
  settings: reloadStaleChunk("settings", () => import("../pages/SettingsPage").then((m) => ({ default: m.SettingsPage }))),
  theme: reloadStaleChunk("theme", () => import("../pages/ThemePage").then((m) => ({ default: m.ThemePage }))),
  team: reloadStaleChunk("team", () => import("../pages/TeamPage").then((m) => ({ default: m.TeamPage })))
};

const DashboardPage = lazy(pageLoaders.dashboard);
const CrmPage = lazy(pageLoaders.crm);
const PipelinePage = lazy(pageLoaders.pipeline);
const LeadsPage = lazy(pageLoaders.leads);
const ProposalsPage = lazy(pageLoaders.proposals);
const ClientsPage = lazy(pageLoaders.clients);
const FeedbackPage = lazy(pageLoaders.feedback);
const ProjectsPage = lazy(pageLoaders.projects);
const StoragePage = lazy(pageLoaders.storage);
const InvoicesPage = lazy(pageLoaders.invoices);
const ContractsPage = lazy(pageLoaders.contracts);
const PaymentsPage = lazy(pageLoaders.payments);
const NotificationsPage = lazy(pageLoaders.notifications);
const SettingsPage = lazy(pageLoaders.settings);
const ThemePage = lazy(pageLoaders.theme);
const TeamPage = lazy(pageLoaders.team);

export const pageRegistry: Record<AgencyAppRoutePath | "/theme" | "/settings/account", ComponentType> = {
  "/dashboard": DashboardPage,
  "/crm": CrmPage,
  "/pipeline": PipelinePage,
  "/leads": LeadsPage,
  "/proposals": ProposalsPage,
  "/clients": ClientsPage,
  "/feedback": FeedbackPage,
  "/projects": ProjectsPage,
  "/storage": StoragePage,
  "/invoices": InvoicesPage,
  "/contracts": ContractsPage,
  "/payments": PaymentsPage,
  "/notifications": NotificationsPage,
  "/settings": SettingsPage,
  "/settings/account": AccountPage,
  "/theme": ThemePage,
  "/team": TeamPage
};
