import { PageShell } from "./PageShell";

export function InvoicesPage() {
  return (
    <PageShell
      description="Create and send invoices with UPI QR support and payment methods controlled from settings."
      metrics={["Draft invoices", "Sent invoices", "Paid invoices"]}
      title="Invoices"
    />
  );
}
