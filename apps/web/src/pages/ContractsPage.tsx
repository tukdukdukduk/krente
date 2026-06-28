import { PageShell } from "./PageShell";

export function ContractsPage() {
  return (
    <PageShell
      description="Create contracts from pre-built templates, send them to clients, and track signing status."
      metrics={["Templates", "Sent contracts", "Signed contracts"]}
      title="Contracts"
    />
  );
}
