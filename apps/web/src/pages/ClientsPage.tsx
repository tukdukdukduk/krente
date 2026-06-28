import { PageShell } from "./PageShell";

export function ClientsPage() {
  return (
    <PageShell
      description="List current clients with their active project names, status, contact details, and recent activity."
      metrics={["Active clients", "Projects attached", "Needs follow-up"]}
      title="Clients"
    />
  );
}
