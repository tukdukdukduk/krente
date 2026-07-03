import type { AppRoutePath } from "@centralee/config";
import { lazy, type ComponentType } from "react";

const DashboardPage = lazy(() => import("../pages/DashboardPage").then((m) => ({ default: m.DashboardPage })));
const CrmPage = lazy(() => import("../pages/CrmPage").then((m) => ({ default: m.CrmPage })));
const PipelinePage = lazy(() => import("../pages/PipelinePage").then((m) => ({ default: m.PipelinePage })));
const LeadsPage = lazy(() => import("../pages/LeadsPage").then((m) => ({ default: m.LeadsPage })));
const ProposalsPage = lazy(() => import("../pages/ProposalsPage").then((m) => ({ default: m.ProposalsPage })));
const ClientsPage = lazy(() => import("../pages/ClientsPage").then((m) => ({ default: m.ClientsPage })));
const ProjectsPage = lazy(() => import("../pages/ProjectsPage").then((m) => ({ default: m.ProjectsPage })));
const InvoicesPage = lazy(() => import("../pages/InvoicesPage").then((m) => ({ default: m.InvoicesPage })));
const ContractsPage = lazy(() => import("../pages/ContractsPage").then((m) => ({ default: m.ContractsPage })));
const PaymentsPage = lazy(() => import("../pages/PaymentsPage").then((m) => ({ default: m.PaymentsPage })));
const SettingsPage = lazy(() => import("../pages/SettingsPage").then((m) => ({ default: m.SettingsPage })));
const AccountPage = lazy(() => import("../pages/AccountPage").then((m) => ({ default: m.AccountPage })));

const ThemePage = lazy(() => import("../pages/ThemePage").then((m) => ({ default: m.ThemePage })));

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
  "/settings": SettingsPage,
  "/settings/account": AccountPage,
  "/theme": ThemePage
};
