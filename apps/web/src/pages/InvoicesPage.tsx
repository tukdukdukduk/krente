import type { CreateInvoice, Invoice, InvoiceSettings, Project } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPost } from "../lib/apiClient";

const emptySettings: InvoiceSettings = {
  businessName: "",
  contactName: "",
  email: "",
  phone: "",
  address: "",
  legalName: "",
  worksSolo: false,
  currency: "INR",
  invoicePrefix: "INV",
  defaultDueDays: 7,
  defaultNotes: "",
  paymentMethods: [],
  taxRates: [],
  meetingBookingEnabled: false,
  meetingAvailability: []
};

function today() {
  return new Date().toISOString().slice(0, 10);
}

function addDays(start: string, days: number) {
  const date = new Date(`${start}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";

const INVOICES_PAGE_SNAPSHOT_NAME = "invoices-page-v1";

export function InvoicesPage() {
  const { token, session } = useAuth();
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  const [settings, setSettings] = useState<InvoiceSettings>(emptySettings);
  const [projects, setProjects] = useState<Project[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [error, setError] = useState("");
  const [linkedMode, setLinkedMode] = useState<CreateInvoice["linkedMode"]>("standalone");
  const [projectId, setProjectId] = useState("");
  const [contractId, setContractId] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientCompany, setRecipientCompany] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [issueDate, setIssueDate] = useState(today());
  const [dueDate, setDueDate] = useState(addDays(today(), 7));
  const [lineDescription, setLineDescription] = useState("");
  const [lineQuantity, setLineQuantity] = useState("1");
  const [linePrice, setLinePrice] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedPaymentMethodIds, setSelectedPaymentMethodIds] = useState<string[]>([]);

  useEffect(() => {
    if (!token) {
      return;
    }

    // 1. Instant local render (0ms)
    const cached = loadWorkspaceSnapshot<{ settings: InvoiceSettings; invoices: Invoice[]; projects: Project[] }>(
      snapshotScope,
      INVOICES_PAGE_SNAPSHOT_NAME,
      { safeParse: (input: unknown) => (input && typeof input === "object" && "invoices" in input ? { success: true, data: input as { settings: InvoiceSettings; invoices: Invoice[]; projects: Project[] } } : { success: false }) }
    );
    if (cached) {
      setSettings(cached.settings);
      setInvoices(cached.invoices);
      setProjects(cached.projects);
    }

    // 2. Silent background revalidation
    Promise.all([
      apiGet<InvoiceSettings>("/v1/settings", token),
      apiGet<Invoice[]>("/v1/invoices", token),
      apiGet<Project[]>("/v1/projects", token)
    ])
      .then(([nextSettings, nextInvoices, nextProjects]) => {
        const normalizedSettings = {
          ...emptySettings,
          ...nextSettings,
          paymentMethods: nextSettings.paymentMethods ?? [],
          taxRates: nextSettings.taxRates ?? []
        };

        setSettings(normalizedSettings);
        setInvoices(nextInvoices);
        setProjects(nextProjects);
        setDueDate(addDays(today(), normalizedSettings.defaultDueDays));
        setNotes(normalizedSettings.defaultNotes ?? "");
        saveWorkspaceSnapshot(snapshotScope, INVOICES_PAGE_SNAPSHOT_NAME, {
          settings: normalizedSettings,
          invoices: nextInvoices,
          projects: nextProjects
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load invoices."));
  }, [snapshotScope, token]);

  const totals = useMemo(
    () => ({
      draft: invoices.filter((invoice) => invoice.status === "draft").length,
      sent: invoices.filter((invoice) => invoice.status === "sent" || invoice.status === "overdue").length,
      paid: invoices.filter((invoice) => invoice.status === "paid").length
    }),
    [invoices]
  );

  const lineQuantityNumber = Number(lineQuantity) || 0;
  const linePriceNumber = Number(linePrice) || 0;
  const lineTotal = lineQuantityNumber * linePriceNumber;

  function togglePaymentMethod(id: string) {
    setSelectedPaymentMethodIds((current) =>
      current.includes(id) ? current.filter((methodId) => methodId !== id) : [...current, id]
    );
  }

  function updateIssueDate(nextIssueDate: string) {
    setIssueDate(nextIssueDate);
    setDueDate(addDays(nextIssueDate, settings.defaultDueDays));
  }

  async function createInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      return;
    }

    setError("");

    const chosenMethods = settings.paymentMethods.filter((method) => selectedPaymentMethodIds.includes(method.id));
    const payload: CreateInvoice = {
      status: "draft",
      linkedMode,
      ...(linkedMode === "project" || linkedMode === "project_and_contract" ? { projectId } : {}),
      ...(linkedMode === "contract" || linkedMode === "project_and_contract" ? { contractId } : {}),
      issueDate,
      dueDate,
      currency: settings.currency,
      lineItems: lineDescription
        ? [
            {
              description: lineDescription,
              quantity: lineQuantityNumber || 1,
              unitPrice: linePriceNumber,
              total: lineTotal
            }
          ]
        : [],
      subtotal: lineTotal,
      taxTotal: 0,
      discountTotal: 0,
      total: lineTotal,
      notes: notes || settings.defaultNotes,
      selectedPaymentMethodIds,
      recipientSnapshot: {
        name: recipientName,
        companyName: recipientCompany || undefined,
        email: recipientEmail || undefined
      },
      senderSnapshot: {
        name: settings.contactName || settings.businessName || "Workspace",
        companyName: settings.businessName || undefined,
        email: settings.email || undefined,
        phone: settings.phone || undefined,
        address: settings.address || undefined
      },
      paymentMethodsSnapshot: chosenMethods,
      defaultsSnapshot: {
        invoicePrefix: settings.invoicePrefix,
        defaultDueDays: settings.defaultDueDays,
        defaultNotes: settings.defaultNotes || undefined,
        taxRates: settings.taxRates
      }
    };

    try {
      const created = await apiPost<Invoice>("/v1/invoices", payload, token);
      setInvoices((current) => [created, ...current]);
      setRecipientName("");
      setRecipientCompany("");
      setRecipientEmail("");
      setLineDescription("");
      setLineQuantity("1");
      setLinePrice("");
      setProjectId("");
      setContractId("");
      setSelectedPaymentMethodIds([]);
      setLinkedMode("standalone");
      setNotes(settings.defaultNotes ?? "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create invoice.");
    }
  }

  return (
    <section className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Centralee</p>
        <h2 className="mt-2 text-3xl font-semibold">Invoices</h2>
        <p className="mt-3 max-w-3xl text-neutral-600">
          Create standalone or linked invoices, keep recipient details editable, and choose which payment methods each invoice should display.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Draft invoices</p>
          <p className="mt-3 text-2xl font-semibold">{totals.draft}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Sent invoices</p>
          <p className="mt-3 text-2xl font-semibold">{totals.sent}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Paid invoices</p>
          <p className="mt-3 text-2xl font-semibold">{totals.paid}</p>
        </div>
      </div>

      <form className="grid gap-4 rounded-md border border-line bg-white p-4" onSubmit={createInvoice}>
        <div>
          <h3 className="text-lg font-semibold">New invoice</h3>
          <p className="mt-1 text-sm text-neutral-500">
            Choose how the invoice is linked, then edit the billing snapshot before it is saved.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <label className="grid gap-2 text-sm">
            <span>Invoice mode</span>
            <select aria-label="Invoice mode" className="rounded border border-line px-3 py-2" onChange={(event) => setLinkedMode(event.target.value as CreateInvoice["linkedMode"])} value={linkedMode}>
              <option value="standalone">Standalone</option>
              <option value="project">From project</option>
              <option value="contract">From contract</option>
              <option value="project_and_contract">From both</option>
            </select>
          </label>

          {linkedMode === "project" || linkedMode === "project_and_contract" ? (
            <label className="grid gap-2 text-sm">
              <span>Project</span>
              <select aria-label="Project" className="rounded border border-line px-3 py-2" onChange={(event) => setProjectId(event.target.value)} value={projectId}>
                <option value="">Choose project</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {linkedMode === "contract" || linkedMode === "project_and_contract" ? (
            <label className="grid gap-2 text-sm">
              <span>Contract ID</span>
              <input aria-label="Contract ID" className="rounded border border-line px-3 py-2" onChange={(event) => setContractId(event.target.value)} value={contractId} />
            </label>
          ) : null}
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <label className="grid gap-2 text-sm">
            <span>Recipient name</span>
            <input aria-label="Recipient name" className="rounded border border-line px-3 py-2" onChange={(event) => setRecipientName(event.target.value)} required value={recipientName} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Recipient company</span>
            <input aria-label="Recipient company" className="rounded border border-line px-3 py-2" onChange={(event) => setRecipientCompany(event.target.value)} value={recipientCompany} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Recipient email</span>
            <input aria-label="Recipient email" className="rounded border border-line px-3 py-2" onChange={(event) => setRecipientEmail(event.target.value)} type="email" value={recipientEmail} />
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <label className="grid gap-2 text-sm">
            <span>Issue date</span>
            <input aria-label="Issue date" className="rounded border border-line px-3 py-2" onChange={(event) => updateIssueDate(event.target.value)} required type="date" value={issueDate} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Due date</span>
            <input aria-label="Due date" className="rounded border border-line px-3 py-2" onChange={(event) => setDueDate(event.target.value)} required type="date" value={dueDate} />
          </label>
        </div>

        <div className="grid gap-3 rounded border border-line p-3 md:grid-cols-3">
          <label className="grid gap-2 text-sm">
            <span>Line item description</span>
            <input aria-label="Line item description" className="rounded border border-line px-3 py-2" onChange={(event) => setLineDescription(event.target.value)} value={lineDescription} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Line item quantity</span>
            <input aria-label="Line item quantity" className="rounded border border-line px-3 py-2" min="1" onChange={(event) => setLineQuantity(event.target.value)} type="number" value={lineQuantity} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Line item price</span>
            <input aria-label="Line item price" className="rounded border border-line px-3 py-2" min="0" onChange={(event) => setLinePrice(event.target.value)} type="number" value={linePrice} />
          </label>
        </div>

        <div className="rounded border border-line p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="font-medium">Payment methods</h4>
              <p className="text-sm text-neutral-500">Pick which settings-managed methods should be visible on this invoice.</p>
            </div>
            <div className="text-sm text-neutral-500">Line total: {settings.currency} {lineTotal}</div>
          </div>

          <div className="mt-3 grid gap-2">
            {settings.paymentMethods.map((method) => (
              <label className="flex items-center gap-2 text-sm" key={method.id}>
                <input
                  aria-label={`Use payment method ${method.label}`}
                  checked={selectedPaymentMethodIds.includes(method.id)}
                  onChange={() => togglePaymentMethod(method.id)}
                  type="checkbox"
                />
                <span>{method.label}</span>
                <span className="text-neutral-500">{method.details}</span>
              </label>
            ))}
          </div>
        </div>

        <label className="grid gap-2 text-sm">
          <span>Invoice notes</span>
          <textarea aria-label="Invoice notes" className="rounded border border-line px-3 py-2" onChange={(event) => setNotes(event.target.value)} value={notes} />
        </label>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <div className="flex justify-end">
          <button className="rounded bg-accent px-4 py-2 text-sm font-medium text-white" type="submit">
            Create invoice
          </button>
        </div>
      </form>

      <div className="rounded-md border border-line bg-white">
        <div className="border-b border-line p-4">
          <h3 className="text-lg font-semibold">Invoice list</h3>
          <p className="mt-1 text-sm text-neutral-500">Drafts, sent invoices, and their stored recipient snapshots.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-neutral-50 text-left text-neutral-500">
              <tr>
                <th className="p-3">Invoice</th>
                <th className="p-3">Linked to</th>
                <th className="p-3">Recipient</th>
                <th className="p-3">Due date</th>
                <th className="p-3">Total</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice) => (
                <tr className="border-b border-line last:border-0" key={invoice.id}>
                  <td className="p-3 font-medium">{invoice.invoiceNumber}</td>
                  <td className="p-3">{invoice.projectId ?? invoice.contractId ?? "Standalone"}</td>
                  <td className="p-3">
                    <div>{invoice.recipientSnapshot.companyName ?? invoice.recipientSnapshot.name}</div>
                    <div className="text-neutral-500">{invoice.recipientSnapshot.email ?? invoice.recipientSnapshot.name}</div>
                  </td>
                  <td className="p-3">{invoice.dueDate}</td>
                  <td className="p-3">{invoice.currency} {invoice.total}</td>
                  <td className="p-3 capitalize">{invoice.status.replace(/_/g, " ")}</td>
                </tr>
              ))}
              {invoices.length === 0 ? (
                <tr>
                  <td className="p-4 text-neutral-500" colSpan={6}>
                    No invoices yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
