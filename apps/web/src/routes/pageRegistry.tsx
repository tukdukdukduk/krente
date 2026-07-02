import type { AppRoutePath } from "@centralee/config";
import type { ComponentType } from "react";
import { DashboardPage } from "../pages/DashboardPage";
import { CrmPage } from "../pages/CrmPage";
import { PipelinePage } from "../pages/PipelinePage";
import { LeadsPage } from "../pages/LeadsPage";
import { ProposalsPage } from "../pages/ProposalsPage";
import { ClientsPage } from "../pages/ClientsPage";
import { ProjectsPage } from "../pages/ProjectsPage";
import { InvoicesPage } from "../pages/InvoicesPage";
import { ContractsPage } from "../pages/ContractsPage";
import { PaymentsPage } from "../pages/PaymentsPage";
import { SettingsPage } from "../pages/SettingsPage";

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
