import { PageShell } from "./PageShell";

export function LeadsPage() {
  return (
    <PageShell
      description="Capture new leads with their source, value, stage, notes, and next action so pipeline metrics stay accurate."
      metrics={["New leads", "Qualified leads", "Won leads"]}
      title="Leads"
    />
  );
}
