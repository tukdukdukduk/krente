import { PageShell } from "./PageShell";

export function DashboardPage() {
  return (
    <PageShell
      description="A command center for leads, current clients, open invoices, contracts, meetings, and payment follow-ups."
      metrics={["Active clients", "Open invoices", "Pipeline value"]}
      title="Dashboard"
    />
  );
}
