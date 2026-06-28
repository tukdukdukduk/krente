import { PageShell } from "./PageShell";

export function PaymentsPage() {
  return (
    <PageShell
      description="Monitor overdue money, expected payments, average payment time, monthly targets, and achieved revenue."
      metrics={["Overdue", "Expected", "Monthly target"]}
      title="Payments"
    />
  );
}
