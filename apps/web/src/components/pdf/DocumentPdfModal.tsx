import { useRef, useState } from "react";
import type { Invoice, InvoiceSettings, Proposal, Contract } from "@centralee/shared";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "../ui/dialog";
import {
  Download,
  Printer,
  Copy,
  CheckCircle2,
  FileText,
  Building2,
  Calendar,
  CreditCard,
  ShieldCheck,
  Sparkles,
  ExternalLink
} from "lucide-react";

interface DocumentPdfModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: "invoice" | "proposal" | "contract";
  data: Invoice | Proposal | Contract | any;
  settings?: InvoiceSettings;
}

function formatMoney(amount: number, currency = "INR") {
  const symbol = currency === "INR" ? "₹" : currency === "USD" ? "$" : currency === "EUR" ? "€" : `${currency} `;
  return `${symbol}${(amount || 0).toLocaleString("en-IN")}`;
}

export function DocumentPdfModal({
  open,
  onOpenChange,
  type,
  data,
  settings
}: DocumentPdfModalProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!data) return null;

  // Document Title & Reference
  const docTitle =
    type === "invoice"
      ? `Invoice ${data.invoiceNumber || "Draft"}`
      : type === "proposal"
      ? `Proposal: ${data.title || "Untitled"}`
      : `Contract: ${data.title || "Agreement"}`;

  const fileName =
    type === "invoice"
      ? `Invoice_${data.invoiceNumber || "Draft"}.pdf`
      : type === "proposal"
      ? `Proposal_${(data.title || "Proposal").replace(/\s+/g, "_")}.pdf`
      : `Contract_${(data.title || "Contract").replace(/\s+/g, "_")}.pdf`;

  async function handleDownloadPdf() {
    if (!printRef.current) return;
    setIsGenerating(true);
    try {
      const canvas = await html2canvas(printRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff"
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(fileName);
    } catch (err) {
      console.error("PDF generation failed:", err);
    } finally {
      setIsGenerating(false);
    }
  }

  function handlePrint() {
    window.print();
  }

  function copyLink() {
    const link = window.location.href;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl rounded-2xl border-border bg-card p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader className="border-b border-border/60 pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" /> PDF Preview & Export Studio
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Official document layout complete with verified Centralee branding & seal.
              </DialogDescription>
            </div>

            {/* ACTION TOOLBAR */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
              >
                {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? "Copied!" : "Copy Link"}</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
              >
                <Printer className="h-3.5 w-3.5" /> Print
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isGenerating}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isGenerating ? "Generating PDF..." : "Download PDF"}</span>
              </button>
            </div>
          </div>
        </DialogHeader>

        {/* PRINTABLE A4 LETTERHEAD CONTAINER */}
        <div className="mt-4 bg-slate-100/50 p-4 sm:p-8 rounded-2xl border border-border/60 flex justify-center overflow-x-auto">
          <div
            ref={printRef}
            id="pdf-render-content"
            className="w-full max-w-[720px] bg-white text-slate-900 shadow-xl rounded-xl p-8 sm:p-10 space-y-8 text-xs font-sans border border-slate-200/80"
          >
            {/* SENDER HEADER & BRANDING */}
            <div className="flex justify-between items-start border-b border-slate-200 pb-6">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                    C
                  </div>
                  <span className="font-bold text-base text-slate-900 tracking-tight">
                    {settings?.businessName || data.senderSnapshot?.companyName || data.senderSnapshot?.name || "Centralee Executive Studio"}
                  </span>
                </div>
                {settings?.address && <p className="text-[11px] text-slate-500 max-w-xs">{settings.address}</p>}
                {settings?.email && <p className="text-[11px] text-slate-500">{settings.email}</p>}
                {settings?.phone && <p className="text-[11px] text-slate-500">{settings.phone}</p>}
              </div>

              <div className="text-right space-y-1">
                <span className="inline-block rounded-lg bg-slate-900 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
                  {type === "invoice" ? "Official Invoice" : type === "proposal" ? "Project Proposal" : "Legal Agreement"}
                </span>
                {type === "invoice" && (
                  <p className="font-mono font-bold text-slate-900 text-sm mt-1">{data.invoiceNumber}</p>
                )}
                {data.issueDate && <p className="text-[11px] text-slate-500">Issued: {data.issueDate}</p>}
                {data.dueDate && <p className="text-[11px] text-slate-500">Due: {data.dueDate}</p>}
              </div>
            </div>

            {/* RECIPIENT BLOCK */}
            <div className="grid grid-cols-2 gap-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Billed To / Recipient
                </span>
                <p className="font-bold text-slate-900">
                  {data.recipientSnapshot?.name || data.recipientName || data.clientName || "Client"}
                </p>
                {(data.recipientSnapshot?.companyName || data.companyName) && (
                  <p className="text-slate-600">{data.recipientSnapshot?.companyName || data.companyName}</p>
                )}
                {(data.recipientSnapshot?.email || data.recipientEmail) && (
                  <p className="text-slate-500 font-mono text-[11px]">
                    {data.recipientSnapshot?.email || data.recipientEmail}
                  </p>
                )}
              </div>

              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Document Status
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-slate-800 uppercase">
                  {data.status || "Active"}
                </span>
              </div>
            </div>

            {/* INVOICE CONTENT */}
            {type === "invoice" && (
              <div className="space-y-6">
                {/* Line Items Table */}
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] uppercase font-bold text-slate-500">
                      <th className="py-2.5">Description</th>
                      <th className="py-2.5 text-center">Qty</th>
                      <th className="py-2.5 text-right">Unit Rate</th>
                      <th className="py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.lineItems?.map((item: any, idx: number) => (
                      <tr key={idx}>
                        <td className="py-3 font-medium text-slate-900">{item.description}</td>
                        <td className="py-3 text-center text-slate-600">{item.quantity}</td>
                        <td className="py-3 text-right text-slate-600 font-mono">
                          {formatMoney(item.unitPrice, data.currency)}
                        </td>
                        <td className="py-3 text-right font-mono font-bold text-slate-900">
                          {formatMoney(item.total, data.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Totals Breakdown */}
                <div className="flex justify-end pt-2 border-t border-slate-200">
                  <div className="w-64 space-y-2 text-right">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span className="font-mono">{formatMoney(data.subtotal || data.total, data.currency)}</span>
                    </div>
                    {data.taxTotal > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>Tax</span>
                        <span className="font-mono">+ {formatMoney(data.taxTotal, data.currency)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-base text-slate-900 border-t border-slate-200 pt-2">
                      <span>Total Due</span>
                      <span className="font-mono text-emerald-700">{formatMoney(data.total, data.currency)}</span>
                    </div>
                  </div>
                </div>

                {/* Payment Methods */}
                {data.paymentMethodsSnapshot && data.paymentMethodsSnapshot.length > 0 && (
                  <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Payment Collection Instructions
                    </span>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {data.paymentMethodsSnapshot.map((m: any) => (
                        <div key={m.id} className="p-2.5 rounded-lg border border-slate-200 bg-white">
                          <span className="font-bold text-slate-900 block">{m.label}</span>
                          <span className="text-[11px] text-slate-600 font-mono">{m.details}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* PROPOSAL CONTENT */}
            {type === "proposal" && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-bold text-lg text-slate-900">{data.title}</h3>
                  <p className="text-slate-600 mt-2 leading-relaxed whitespace-pre-wrap">{data.overview || data.summary}</p>
                </div>

                {data.milestones && data.milestones.length > 0 && (
                  <div className="space-y-3">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Project Milestones & Deliverables
                    </span>
                    <div className="space-y-2">
                      {data.milestones.map((m: any, i: number) => (
                        <div key={i} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex justify-between items-center">
                          <div>
                            <span className="font-bold text-slate-900">{m.title}</span>
                            {m.description && <p className="text-[11px] text-slate-500">{m.description}</p>}
                          </div>
                          {m.amount && <span className="font-mono font-bold text-emerald-700">{formatMoney(m.amount, data.currency)}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* CONTRACT CONTENT */}
            {type === "contract" && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-bold text-lg text-slate-900">{data.title}</h3>
                  <div className="mt-3 p-4 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-800 leading-relaxed whitespace-pre-wrap text-[11px] font-mono max-h-96 overflow-y-auto">
                    {data.content}
                  </div>
                </div>

                {data.signedAt && (
                  <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 text-emerald-900 flex items-center gap-3">
                    <ShieldCheck className="h-6 w-6 text-emerald-600 flex-shrink-0" />
                    <div>
                      <p className="font-bold text-xs">Digitally Signed & Certified Audit Trail</p>
                      <p className="text-[11px] text-emerald-700">
                        Signed by {data.recipientName || "Client"} on {new Date(data.signedAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* MANDATORY CENTRALEE EXECUTIVE BRANDING FOOTER */}
            <div className="border-t border-slate-200 pt-6 mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <div className="h-6 w-6 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                  C
                </div>
                <div className="text-left">
                  <span className="font-bold text-xs text-slate-900 tracking-tight block">
                    Centralee Executive Studio
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">
                    Verified Digital Certificate • https://centralee.com
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>Verified & Powered by Centralee</span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
