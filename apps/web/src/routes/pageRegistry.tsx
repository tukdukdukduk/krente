import type { AppRoutePath } from "@centralee/config";
import { ClientsPage } from "../pages/ClientsPage";
import { ContractsPage } from "../pages/ContractsPage";
import { CrmPage } from "../pages/CrmPage";
import { DashboardPage } from "../pages/DashboardPage";
import { InvoicesPage } from "../pages/InvoicesPage";
import { LeadsPage } from "../pages/LeadsPage";
import { PaymentsPage } from "../pages/PaymentsPage";
import { PipelinePage } from "../pages/PipelinePage";
import { ProposalsPage } from "../pages/ProposalsPage";
import { ProjectsPage } from "../pages/ProjectsPage";
import { SettingsPage } from "../pages/SettingsPage";

export const pageRegistry: Record<AppRoutePath, () => JSX.Element> = {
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
