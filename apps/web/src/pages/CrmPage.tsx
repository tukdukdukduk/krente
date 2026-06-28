import { PageShell } from "./PageShell";

export function CrmPage() {
  return (
    <PageShell
      description="A relationship hub for leads, clients, notes, tags, and the history of work attached to each contact."
      metrics={["Total contacts", "Active clients", "Archived clients"]}
      title="CRM"
    />
  );
}
