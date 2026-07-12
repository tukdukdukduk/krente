import { useRef, useState } from "react";
import type { Invoice, InvoiceSettings, Proposal, Contract } from "@centralee/shared";
import { BrandMark } from "../BrandMark";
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
  ExternalLink,
  QrCode,
  Check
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

function formatDocumentDate(value?: string) {
  if (!value) return "N/A";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

// Helpers for UPI & PayPal QR generation
function getUpiQrUrl(upiId: string, payeeName: string, amount?: number, note?: string) {
  const cleanName = payeeName.replace(/[^a-zA-Z0-9\s]/g, "");
  let uri = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(cleanName)}&cu=INR`;
  if (amount) {
    uri += `&am=${amount}`;
  }
  if (note) {
    uri += `&tn=${encodeURIComponent(note)}`;
  }
  return `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(uri)}`;
}

function getPaypalUrlAndQr(paypalDetails: string, amount?: number, currency = "INR", note?: string) {
  let payUrl = "";
  if (paypalDetails.includes("@")) {
    payUrl = `https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=${encodeURIComponent(paypalDetails)}&currency_code=${currency}`;
    if (amount) {
      payUrl += `&amount=${amount}`;
    }
    if (note) {
      payUrl += `&item_name=${encodeURIComponent(note)}`;
    }
  } else {
    const cleanUser = paypalDetails.replace(/https?:\/\/(www\.)?paypal\.me\//, "");
    payUrl = `https://www.paypal.me/${cleanUser}`;
    if (amount) {
      payUrl += `/${amount}`;
    }
  }
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(payUrl)}`;
  return { payUrl, qrUrl };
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
    const element = printRef.current;
    const originalWidth = element.style.width;
    const originalMaxWidth = element.style.maxWidth;

    try {
      // Enforce standard A4 desktop layout dimensions during capture
      element.style.width = "794px";
      element.style.maxWidth = "794px";

      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf")
      ]);

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      const pageHeight = pdf.internal.pageSize.getHeight();

      for (let offset = 0, page = 0; offset < pdfHeight; offset += pageHeight, page += 1) {
        if (page > 0) pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, -offset, pdfWidth, pdfHeight);
      }
      pdf.save(fileName);
    } catch (err) {
      console.error("PDF generation failed:", err);
    } finally {
      element.style.width = originalWidth;
      element.style.maxWidth = originalMaxWidth;
      setIsGenerating(false);
    }
  }

  function handlePrint() {
    window.print();
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      // Clipboard access can be blocked by browser permissions; keep the preview usable.
    }
  }

  // Parse custom QR configurations
  const upiMethod = data.paymentMethodsSnapshot?.find((m: any) => m.type === "upi");
  const paypalMethod = data.paymentMethodsSnapshot?.find((m: any) => m.type === "paypal");

  const payeeName = data.senderSnapshot?.companyName || data.senderSnapshot?.name || settings?.businessName || "Freelancer";
  const invoiceNumber = data.invoiceNumber || "Draft";
  const proposalReference = type === "proposal" ? `PROP-${String(data.id || "DRAFT").slice(0, 8).toUpperCase()}` : undefined;
  const issueDate = data.issueDate || data.createdAt;

  // Split payments check
  const hasSplitPayments = type === "invoice" && data.paymentParts && data.paymentParts.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94dvh] overflow-y-auto rounded-[14px] border border-[#2B4B40] bg-[#F4F2EA] p-0 text-[#10231D] shadow-[0_24px_64px_rgba(3,23,19,0.22)] [&_[data-slot=dialog-close]]:text-[#FFFEF8] [&_[data-slot=dialog-close]:hover]:bg-white/10 sm:max-w-6xl">
        <DialogHeader className="bg-[#0B3429] px-5 py-4 pr-14 text-[#FFFEF8] sm:px-6 sm:py-5 sm:pr-16">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-[#FFFEF8]">
                <FileText className="h-5 w-5 text-[#D8F06F]" /> Document preview
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs text-[#A8D9BF]">
                {type === "invoice" ? "Review payment details, open payment links, or save a PDF copy." : "Review the complete document, then save or share a PDF copy."}
              </DialogDescription>
            </div>

            {/* ACTION TOOLBAR */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* BRANDING REMOVED FOR ENFORCEMENT */}

              <button
                type="button"
                onClick={copyLink}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#FFFEF8] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8F06F]"
              >
                {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-[#D8F06F]" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? "Copied" : "Copy link"}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isGenerating}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8F06F] disabled:cursor-not-allowed disabled:opacity-50 ${
                  paypalMethod
                    ? "bg-[#15513F] text-[#FFFEF8] hover:bg-[#1B624E]"
                    : "bg-[#D8F06F] text-[#031713] hover:-translate-y-px hover:bg-[#E8F89A] active:translate-y-px"
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isGenerating ? "Generating PDF" : "Download PDF"}</span>
              </button>
            </div>
          </div>
        </DialogHeader>

        {/* DUAL SPLIT PREVIEW STUDIO */}
        <div className="flex flex-col gap-5 p-4 sm:p-5 lg:flex-row lg:p-6">
          
          {/* INTERACTIVE CONTROLS / DETAILS SIDEBAR */}
          <div className="w-full lg:w-80 shrink-0 space-y-4 text-xs">
            
            {/* DOCUMENT DETAILS CARD */}
            <div className="space-y-3 rounded-xl border border-[#D7D6CE] bg-[#FFFEF8] p-4">
              <h4 className="flex items-center gap-1.5 border-b border-[#D7D6CE] pb-2 font-semibold text-[#10231D]">
                <Building2 className="h-4 w-4 text-[#0B3429]" /> Document details
              </h4>
              <div className="space-y-2 text-xs text-[#617069]">
                <div className="flex justify-between">
                  <span>Type:</span>
                  <span className="font-semibold capitalize text-[#10231D]">{type}</span>
                </div>
                <div className="flex justify-between">
                  <span>Reference:</span>
                  <span className="font-mono tabular-nums text-[#10231D]">{data.invoiceNumber || proposalReference || "N/A"}</span>
                </div>
                <div className="flex justify-between">
                  <span>Issue Date:</span>
                  <span className="font-mono tabular-nums text-[#10231D]">{formatDocumentDate(issueDate)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Due Date:</span>
                  <span className="font-mono tabular-nums text-[#10231D]">{type === "proposal" ? "On acceptance" : formatDocumentDate(data.dueDate)}</span>
                </div>
                {type === "invoice" && (
                  <div className="mt-2 flex justify-between border-t border-[#D7D6CE] pt-2 text-xs">
                    <span className="font-semibold text-[#10231D]">Total due:</span>
                    <span className="font-mono font-bold tabular-nums text-[#0B3429]">{formatMoney(data.total, data.currency)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* INTERACTIVE PAYMENT DASHBOARD */}
            {type === "invoice" && (
              <div className="space-y-3 rounded-xl border border-[#D7D6CE] bg-[#FFFEF8] p-4">
                <h4 className="flex items-center gap-1.5 border-b border-[#D7D6CE] pb-2 font-semibold text-[#10231D]">
                  <QrCode className="h-4 w-4 text-[#0B3429]" /> Scan to pay
                </h4>

                {/* Main QR for UPI */}
                {upiMethod && (
                  <div className="space-y-2.5 rounded-lg bg-[#F4F2EA] p-3">
                    <span className="block text-xs font-semibold text-[#617069]">
                      UPI payment QR
                    </span>
                    <div className="flex justify-center rounded-lg bg-white p-2">
                      <img
                        src={getUpiQrUrl(upiMethod.details, payeeName, undefined, invoiceNumber)}
                        alt="Main UPI QR Code"
                        className="h-32 w-32 object-contain"
                      />
                    </div>
                    <p className="text-center font-mono text-[10px] text-[#617069]">
                      UPI ID: {upiMethod.details}
                    </p>
                  </div>
                )}

                {/* Main QR for PayPal */}
                {paypalMethod && (
                  <div className="space-y-2.5 rounded-lg bg-[#F4F2EA] p-3">
                    <span className="block text-xs font-semibold text-[#617069]">
                      PayPal payment
                    </span>
                    {(() => {
                      const { payUrl, qrUrl } = getPaypalUrlAndQr(paypalMethod.details, data.total, data.currency, invoiceNumber);
                      return (
                        <>
                          <div className="flex justify-center rounded-lg bg-white p-2">
                            <img src={qrUrl} alt="PayPal QR Code" className="h-32 w-32 object-contain" />
                          </div>
                          <a
                            href={payUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#D8F06F] px-3 py-2 text-xs font-semibold text-[#031713] transition-[background-color,transform] hover:-translate-y-px hover:bg-[#E8F89A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8F06F] focus-visible:ring-offset-2 active:translate-y-px"
                          >
                            Pay with PayPal <ExternalLink className="h-3 w-3" />
                          </a>
                        </>
                      );
                    })()}
                  </div>
                )}

                {/* If no interactive payment methods exist */}
                {!upiMethod && !paypalMethod && (
                  <p className="text-xs leading-5 text-[#617069]">
                    No online payment method is attached. Follow the instructions in the invoice document.
                  </p>
                )}
              </div>
            )}

            {/* SPLIT PAYMENTS / INSTALLMENT PARTS IN SIDEBAR */}
            {hasSplitPayments && (
              <div className="space-y-3 rounded-xl border border-[#D7D6CE] bg-[#FFFEF8] p-4">
                <h4 className="flex items-center gap-1.5 border-b border-[#D7D6CE] pb-2 font-semibold text-[#10231D]">
                  <CreditCard className="h-4 w-4 text-[#0B3429]" /> Installment schedule
                </h4>
                <div className="space-y-2.5">
                  {data.paymentParts.map((part: any, idx: number) => {
                    const upiQr = upiMethod ? getUpiQrUrl(upiMethod.details, payeeName, part.amount, `${invoiceNumber}-${part.title || `Part_${idx+1}`}`) : null;
                    const paypalData = paypalMethod ? getPaypalUrlAndQr(paypalMethod.details, part.amount, data.currency, `${invoiceNumber}-${part.title || `Part_${idx+1}`}`) : null;

                    return (
                      <div key={part.id} className="space-y-2 rounded-lg bg-[#F4F2EA] p-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="block font-semibold text-[#10231D]">{part.title || `Installment ${idx + 1}`}</span>
                            <span className="text-[10px] text-[#617069]">Due: {part.dueDate}</span>
                          </div>
                          <span className={`text-[9px] font-bold uppercase rounded px-1.5 py-0.5 ${
                            part.status === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                          }`}>
                            {part.status}
                          </span>
                        </div>

                        <div className="flex items-center justify-between border-t border-[#D7D6CE] pt-2">
                          <span className="text-[10px] text-[#617069]">Amount:</span>
                          <span className="font-mono font-bold tabular-nums text-[#10231D]">{formatMoney(part.amount, data.currency)}</span>
                        </div>

                        {/* Interactive scan-to-pay for individual parts */}
                        {(upiQr || paypalData) && (
                          <div className="space-y-2 border-t border-[#D7D6CE] pt-2">
                            {upiQr && (
                              <div className="flex items-center gap-2 rounded-lg bg-[#FFFEF8] p-2">
                                <img src={upiQr} alt="Part UPI QR" className="h-10 w-10 rounded bg-white p-0.5 object-contain" />
                                <div className="text-[9px]">
                                  <span className="block font-semibold text-[#10231D]">Scan UPI installment</span>
                                  <span className="text-[#617069]">Amount: {formatMoney(part.amount, data.currency)}</span>
                                </div>
                              </div>
                            )}
                            {paypalData && (
                              <div className="flex items-center gap-2 rounded-lg bg-[#FFFEF8] p-2">
                                <img src={paypalData.qrUrl} alt="Part PayPal QR" className="h-10 w-10 rounded bg-white p-0.5 object-contain" />
                                <div className="text-[9px] flex-1">
                                  <span className="block font-semibold text-[#10231D]">PayPal installment</span>
                                  <a href={paypalData.payUrl} target="_blank" rel="noopener noreferrer" className="mt-0.5 flex items-center gap-0.5 font-semibold text-[#0B3429] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8F06F]">
                                    Pay now <ExternalLink className="h-2 w-2" />
                                  </a>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* PRINTABLE A4 LETTERHEAD WRAPPER (RIGHT COLUMN) */}
          <div className="flex min-h-[500px] flex-1 justify-center overflow-x-auto rounded-xl bg-[#E7E5DC] p-3 sm:p-6">
            <div
              ref={printRef}
              id="pdf-render-content"
              className="w-full max-w-[720px] space-y-8 rounded-lg border border-[#D7D6CE] bg-[#FFFEF8] p-6 font-sans text-xs text-[#10231D] sm:p-10"
            >
              {/* SENDER HEADER & BRANDING */}
              <div className="flex items-start justify-between gap-5 border-b border-[#D7D6CE] pb-6">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#0B3429]">
                      <BrandMark className="h-5 w-5 text-[#FFFEF8]" />
                    </span>
                    <span className="text-base font-bold tracking-tight text-[#10231D]">
                      {settings?.businessName || data.senderSnapshot?.companyName || data.senderSnapshot?.name || "Centralee workspace"}
                    </span>
                  </div>
                  {(settings?.address || data.senderSnapshot?.address) && (
                    <p className="max-w-xs text-[11px] text-[#617069]">{settings?.address || data.senderSnapshot?.address}</p>
                  )}
                  {(settings?.email || data.senderSnapshot?.email) && (
                    <p className="text-[11px] text-[#617069]">{settings?.email || data.senderSnapshot?.email}</p>
                  )}
                  {(settings?.phone || data.senderSnapshot?.phone) && (
                    <p className="text-[11px] text-[#617069]">{settings?.phone || data.senderSnapshot?.phone}</p>
                  )}
                </div>

                <div className="space-y-1 text-right">
                  <span className="inline-block rounded-md bg-[#0B3429] px-3 py-1 text-[10px] font-semibold text-[#FFFEF8]">
                    {type === "invoice" ? "Invoice" : type === "proposal" ? (data.engagementType === "monthly_retainer" ? "Monthly retainer proposal" : "Service proposal") : "Legal agreement"}
                  </span>
                  {type === "invoice" && (
                    <p className="mt-1 font-mono text-sm font-bold tabular-nums text-[#10231D]">{data.invoiceNumber}</p>
                  )}
                  {type === "proposal" && <p className="mt-1 font-mono text-[11px] font-bold tabular-nums text-[#10231D]">{proposalReference}</p>}
                  {type === "proposal" && <p className="text-[11px] text-[#617069]">Issued: {formatDocumentDate(issueDate)}</p>}
                  {data.issueDate && <p className="text-[11px] text-[#617069]">Issued: {data.issueDate}</p>}
                  {data.dueDate && <p className="text-[11px] text-[#617069]">Due: {data.dueDate}</p>}
                </div>
              </div>

              {/* RECIPIENT BLOCK */}
              <div className="grid grid-cols-2 gap-6 rounded-lg bg-[#F4F2EA] p-4">
                <div>
                  <span className="mb-1 block text-[10px] font-semibold text-[#617069]">
                    Recipient
                  </span>
                  <p className="text-xs font-bold text-[#10231D]">
                    {data.recipientSnapshot?.name || data.recipientName || data.clientName || data.contactName || "Client"}
                  </p>
                  {(data.recipientSnapshot?.companyName || data.companyName) && (
                    <p className="text-[11px] font-medium text-[#42534C]">{data.recipientSnapshot?.companyName || data.companyName}</p>
                  )}
                  {(data.recipientSnapshot?.email || data.recipientEmail || data.contactEmail) && (
                    <p className="font-mono text-[10px] text-[#617069]">
                      {data.recipientSnapshot?.email || data.recipientEmail || data.contactEmail}
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <span className="mb-1 block text-[10px] font-semibold text-[#617069]">
                    Document status
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#A8D9BF] bg-[#E6F3EA] px-2 py-1 text-[9px] font-semibold capitalize text-[#0B3429]">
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
                      <tr className="border-b border-[#D7D6CE] bg-[#F4F2EA] text-[9px] font-semibold text-[#617069]">
                        <th className="py-2.5 px-3">Description</th>
                        <th className="py-2.5 px-2 text-center w-16">Qty</th>
                        <th className="py-2.5 px-2 text-right w-28">Unit Rate</th>
                        <th className="py-2.5 px-3 text-right w-28">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D7D6CE]">
                      {data.lineItems?.map((item: any, idx: number) => (
                        <tr key={idx}>
                          <td className="px-3 py-3 font-medium text-[#10231D]">{item.description}</td>
                          <td className="px-2 py-3 text-center font-mono tabular-nums text-[#617069]">{item.quantity}</td>
                          <td className="px-2 py-3 text-right font-mono tabular-nums text-[#617069]">
                            {formatMoney(item.unitPrice, data.currency)}
                          </td>
                          <td className="px-3 py-3 text-right font-mono font-bold tabular-nums text-[#10231D]">
                            {formatMoney(item.total, data.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* Totals Breakdown */}
                  <div className="flex justify-end border-t border-[#D7D6CE] pt-3">
                    <div className="w-64 space-y-2 text-right">
                      <div className="flex justify-between text-[#617069]">
                        <span>Subtotal</span>
                        <span className="font-mono">{formatMoney(data.subtotal || data.total, data.currency)}</span>
                      </div>
                      {data.taxTotal > 0 && (
                        <div className="flex justify-between text-[#617069]">
                          <span>Tax</span>
                          <span className="font-mono">+ {formatMoney(data.taxTotal, data.currency)}</span>
                        </div>
                      )}
                      <div className="flex justify-between border-t border-[#D7D6CE] pt-2 text-base font-bold text-[#10231D]">
                        <span>Total Due</span>
                        <span className="font-mono tabular-nums text-[#0B3429]">{formatMoney(data.total, data.currency)}</span>
                      </div>
                    </div>
                  </div>

                  {/* SYSTEMATIC PAYMENT INSTRUCTIONS & QR CODES */}
                  {(upiMethod || paypalMethod || hasSplitPayments) && (
                    <div className="mt-6 border-t border-[#D7D6CE] pt-6">
                      <h4 className="mb-3 text-[10px] font-semibold text-[#617069]">
                        Payment instructions
                      </h4>
                      <div className="grid grid-cols-1 gap-6 rounded-lg bg-[#F4F2EA] p-4 md:grid-cols-2">
                        {/* LEFT COLUMN: Payment Schedule & Details */}
                        <div className="space-y-3">
                          {hasSplitPayments ? (
                            <div className="space-y-2">
                              <span className="block text-[10px] font-semibold text-[#42534C]">
                                Installment schedule
                              </span>
                              <div className="space-y-1.5">
                                {data.paymentParts.map((part: any, i: number) => (
                                  <div key={part.id} className="flex items-center justify-between rounded-lg bg-[#FFFEF8] p-2 text-[10px]">
                                    <div className="flex items-center gap-2">
                                      <span
                                        className="block h-5 w-5 shrink-0 rounded-md bg-[#E6F3EA] text-center text-[9px] font-bold text-[#0B3429]"
                                        style={{ lineHeight: "20px" }}
                                      >
                                        {i + 1}
                                      </span>
                                      <div>
                                        <span className="block font-bold text-[#10231D]">{part.title || `Installment ${i+1}`}</span>
                                        <span className="text-[9px] text-[#617069]">Due: {part.dueDate}</span>
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <span className="block font-mono font-bold tabular-nums text-[#0B3429]">{formatMoney(part.amount, data.currency)}</span>
                                      <span className={`text-[8px] font-bold uppercase ${part.status === "paid" ? "text-emerald-600" : "text-amber-600"}`}>
                                        {part.status}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <span className="block text-[10px] font-semibold text-[#42534C]">
                                Payment channels
                              </span>
                              <div className="space-y-1.5">
                                {data.paymentMethodsSnapshot?.map((m: any) => (
                                  <div key={m.id} className="rounded-lg bg-[#FFFEF8] p-2.5 text-[10px]">
                                    <span className="block font-bold text-[#10231D]">{m.label}</span>
                                    <span className="mt-0.5 block font-mono text-[9px] text-[#617069]">{m.details}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* RIGHT COLUMN: QR Codes Scanner */}
                        <div className="space-y-3">
                          <span className="block text-[10px] font-semibold text-[#42534C]">
                            Scan to pay
                          </span>
                          
                          {hasSplitPayments ? (
                            <div className="space-y-3">
                              {/* Small parts QR codes list/grid */}
                              <div className="grid grid-cols-2 gap-2">
                                {data.paymentParts.map((part: any, i: number) => {
                                  const partUpi = upiMethod ? getUpiQrUrl(upiMethod.details, payeeName, part.amount, `${invoiceNumber}-${part.title || `Part_${i+1}`}`) : null;
                                  const partPaypal = paypalMethod ? getPaypalUrlAndQr(paypalMethod.details, part.amount, data.currency, `${invoiceNumber}-${part.title || `Part_${i+1}`}`) : null;

                                  if (!partUpi && !partPaypal) return null;
                                  return (
                                    <div key={part.id} className="flex flex-col items-center space-y-1 rounded-lg bg-[#FFFEF8] p-2 text-center">
                                      <span className="w-full truncate text-[9px] font-bold text-[#10231D]">
                                        {part.title || `Part ${i+1}`}
                                      </span>
                                      <div className="rounded bg-white p-0.5">
                                        <img
                                          src={partUpi || partPaypal?.qrUrl}
                                          alt={part.title}
                                          className="h-14 w-14 object-contain"
                                        />
                                      </div>
                                      <span className="font-mono text-[9px] font-bold tabular-nums text-[#0B3429]">
                                        {formatMoney(part.amount, data.currency)}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                              
                              {/* Full QR option at bottom */}
                              {upiMethod && (
                                <div className="flex items-center gap-3 rounded-lg bg-[#FFFEF8] p-2">
                                  <div className="flex-shrink-0 rounded bg-white p-0.5">
                                    <img
                                      src={getUpiQrUrl(upiMethod.details, payeeName, undefined, invoiceNumber)}
                                      alt="Main UPI QR"
                                      className="h-10 w-10 object-contain"
                                    />
                                  </div>
                                  <div className="text-[9px]">
                                    <span className="block font-bold text-[#10231D]">Pay full invoice</span>
                                    <span className="font-mono text-[#617069]">UPI ID: {upiMethod.details}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          ) : (
                            /* Standard Single QR Display side-by-side */
                            <div className="flex gap-4">
                              {upiMethod && (
                                <div className="flex flex-1 flex-col items-center space-y-1.5 rounded-lg bg-[#FFFEF8] p-2.5 text-center">
                                  <span className="text-[9px] font-bold text-[#10231D]">
                                    UPI transfer
                                  </span>
                                  <div className="rounded bg-white p-0.5">
                                    <img
                                      src={getUpiQrUrl(upiMethod.details, payeeName, data.total, invoiceNumber)}
                                      alt="UPI QR Code"
                                      className="h-20 w-20 object-contain"
                                    />
                                  </div>
                                  <span className="max-w-full truncate font-mono text-[8px] text-[#617069]">
                                    {upiMethod.details}
                                  </span>
                                </div>
                              )}

                              {paypalMethod && (
                                <div className="flex flex-1 flex-col items-center space-y-1.5 rounded-lg bg-[#FFFEF8] p-2.5 text-center">
                                  <span className="text-[9px] font-bold text-[#10231D]">
                                    PayPal
                                  </span>
                                  <div className="rounded bg-white p-0.5">
                                    <img
                                      src={getPaypalUrlAndQr(paypalMethod.details, data.total, data.currency, invoiceNumber).qrUrl}
                                      alt="PayPal QR Code"
                                      className="h-20 w-20 object-contain"
                                    />
                                  </div>
                                  <span className="max-w-full truncate font-mono text-[8px] text-[#617069]">
                                    {paypalMethod.details}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* PROPOSAL CONTENT */}
              {type === "proposal" && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-bold text-[#10231D]">{data.title}</h3>
                    <p className="mt-2 text-[11px] leading-relaxed text-[#617069]">
                      Prepared for <strong className="text-[#10231D]">{data.contactName || "Client"}</strong>
                      {data.contactEmail ? ` · ${data.contactEmail}` : ""}
                      {data.contactPhone ? ` · ${data.contactPhone}` : ""}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-px overflow-hidden rounded-lg bg-[#D7D6CE]">
                    <div className="bg-[#F4F2EA] p-3">
                      <span className="block text-[9px] font-semibold text-[#617069]">Engagement</span>
                      <strong className="mt-1 block text-[11px] text-[#10231D]">{data.engagementType === "monthly_retainer" ? "Monthly retainer" : "One-time project"}</strong>
                    </div>
                    <div className="bg-[#F4F2EA] p-3">
                      <span className="block text-[9px] font-semibold text-[#617069]">Time commitment</span>
                      <strong className="mt-1 block text-[11px] text-[#10231D]">{data.serviceCommitment || data.timeline || "As agreed at kickoff"}</strong>
                    </div>
                    <div className="bg-[#0B3429] p-3 text-right text-[#FFFEF8]">
                      <span className="block text-[9px] font-semibold text-[#A8D9BF]">{data.engagementType === "monthly_retainer" ? "Monthly fee" : "Total investment"}</span>
                      <strong className="mt-1 block font-mono text-sm tabular-nums">{formatMoney(data.value, data.currency)}</strong>
                    </div>
                  </div>

                  <section>
                    <h4 className="border-b border-[#D7D6CE] pb-2 text-[10px] font-semibold text-[#617069]">Scope and deliverables</h4>
                    <p className="mt-3 whitespace-pre-wrap text-[11px] leading-relaxed text-[#31443C]">{data.scope || "The commercial deliverables are listed below."}</p>
                  </section>

                  {data.lineItems?.length > 0 && (
                    <section>
                      <h4 className="mb-2 text-[10px] font-semibold text-[#617069]">Commercial breakdown</h4>
                      <table className="w-full border-collapse text-left">
                        <thead className="border-y border-[#D7D6CE] bg-[#F4F2EA] text-[9px] font-semibold text-[#617069]">
                          <tr><th className="px-3 py-2">Deliverable</th><th className="px-2 py-2 text-center">Qty</th><th className="px-2 py-2 text-right">Rate</th><th className="px-3 py-2 text-right">Amount</th></tr>
                        </thead>
                        <tbody className="divide-y divide-[#D7D6CE]">
                          {data.lineItems.map((item: any, index: number) => (
                            <tr key={item.id || index}>
                              <td className="px-3 py-2.5 font-medium text-[#10231D]">{item.description}</td>
                              <td className="px-2 py-2.5 text-center font-mono text-[#617069]">{item.quantity}</td>
                              <td className="px-2 py-2.5 text-right font-mono text-[#617069]">{formatMoney(item.unitPrice, data.currency)}</td>
                              <td className="px-3 py-2.5 text-right font-mono font-bold text-[#10231D]">{formatMoney(item.total, data.currency)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </section>
                  )}

                  <div className="grid grid-cols-2 gap-5">
                    <section>
                      <h4 className="border-b border-[#D7D6CE] pb-2 text-[10px] font-semibold text-[#617069]">Timeline and milestones</h4>
                      <p className="mt-2 whitespace-pre-wrap text-[11px] leading-relaxed text-[#31443C]">{data.timeline || "Timeline to be confirmed at kickoff."}</p>
                    </section>
                    <section>
                      <h4 className="border-b border-[#D7D6CE] pb-2 text-[10px] font-semibold text-[#617069]">Payment and service terms</h4>
                      <p className="mt-2 whitespace-pre-wrap text-[11px] leading-relaxed text-[#31443C]">{data.terms || "Standard payment terms apply."}</p>
                    </section>
                  </div>

                  {(data.clientResponsibilities || data.revisionPolicy || data.communicationCadence || data.cancellationTerms) && (
                    <div className="grid grid-cols-2 gap-x-5 gap-y-4 rounded-lg bg-[#F4F2EA] p-4">
                      {data.clientResponsibilities && <section><h4 className="text-[10px] font-semibold text-[#10231D]">Client responsibilities</h4><p className="mt-1 whitespace-pre-wrap text-[10px] leading-relaxed text-[#42534C]">{data.clientResponsibilities}</p></section>}
                      {data.revisionPolicy && <section><h4 className="text-[10px] font-semibold text-[#10231D]">Revisions and changes</h4><p className="mt-1 whitespace-pre-wrap text-[10px] leading-relaxed text-[#42534C]">{data.revisionPolicy}</p></section>}
                      {data.communicationCadence && <section><h4 className="text-[10px] font-semibold text-[#10231D]">Communication and reporting</h4><p className="mt-1 whitespace-pre-wrap text-[10px] leading-relaxed text-[#42534C]">{data.communicationCadence}</p></section>}
                      {data.cancellationTerms && <section><h4 className="text-[10px] font-semibold text-[#10231D]">Cancellation and pauses</h4><p className="mt-1 whitespace-pre-wrap text-[10px] leading-relaxed text-[#42534C]">{data.cancellationTerms}</p></section>}
                    </div>
                  )}

                  {(data.startDate || data.validUntil) && (
                    <div className="flex gap-8 border-y border-[#D7D6CE] py-3 text-[10px]">
                      {data.startDate && <span><span className="text-[#617069]">Proposed start:</span> <strong className="text-[#10231D]">{formatDocumentDate(data.startDate)}</strong></span>}
                      {data.validUntil && <span><span className="text-[#617069]">Proposal valid until:</span> <strong className="text-[#10231D]">{formatDocumentDate(data.validUntil)}</strong></span>}
                    </div>
                  )}

                  {data.questions?.length > 0 && (
                    <section>
                      <h4 className="mb-2 text-[10px] font-semibold text-[#617069]">Client inputs and discovery record</h4>
                      <dl className="divide-y divide-[#D7D6CE] rounded-lg bg-[#F4F2EA] px-4">
                        {data.questions.map((item: any, index: number) => (
                          <div key={index} className="py-3">
                            <dt className="text-[10px] font-semibold text-[#10231D]">{item.question}</dt>
                            <dd className="mt-1 whitespace-pre-wrap text-[11px] leading-relaxed text-[#42534C]">{item.answer}</dd>
                          </div>
                        ))}
                      </dl>
                    </section>
                  )}

                  {data.signedAt && (
                    <section className="rounded-lg bg-[#E6F3EA] p-4 text-[#0B3429]">
                      <div className="flex items-start gap-3 border-b border-[#A8D9BF] pb-3">
                        <ShieldCheck className="h-5 w-5 shrink-0" />
                        <div><h4 className="text-xs font-bold">Digitally accepted and signed</h4><p className="mt-0.5 text-[10px] text-[#315346]">Acceptance details recorded by Centralee for this proposal.</p></div>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-4">
                        <div>
                          <span className="block text-[9px] font-semibold text-[#315346]">Client signature</span>
                          <p className="mt-2 font-signature text-3xl leading-none text-[#10231D]">{data.typedSignature || data.signerName || "Signed electronically"}</p>
                          <p className="mt-2 text-[10px] font-bold">{data.signerName || data.contactName}</p>
                          <p className="text-[9px] text-[#315346]">{data.signerEmail || data.contactEmail}</p>
                        </div>
                        <dl className="space-y-2 text-[9px]">
                          <div><dt className="text-[#617069]">Signed at</dt><dd className="font-mono font-semibold text-[#10231D]">{new Date(data.signedAt).toLocaleString("en-IN")}</dd></div>
                          <div><dt className="text-[#617069]">Proposal reference</dt><dd className="font-mono font-semibold text-[#10231D]">{proposalReference}</dd></div>
                          {data.signatureIp && <div><dt className="text-[#617069]">Recorded IP address</dt><dd className="font-mono font-semibold text-[#10231D]">{data.signatureIp}</dd></div>}
                        </dl>
                      </div>
                    </section>
                  )}

                  <div className="flex items-end justify-between gap-6 border-t border-[#D7D6CE] pt-4">
                    <div>
                      <span className="block text-[9px] font-semibold text-[#617069]">Proposal prepared by</span>
                      <strong className="mt-1 block text-[11px] text-[#10231D]">{data.creatorName || "Centralee workspace member"}</strong>
                      <span className="mt-0.5 block font-mono text-[10px] text-[#617069]">Centralee ID: {data.creatorCentraleeId ? `@${data.creatorCentraleeId}` : "Not recorded"}</span>
                    </div>
                    <div className="text-right text-[10px] text-[#617069]">
                      <span className="block">Created {formatDocumentDate(data.createdAt)}</span>
                      {data.updatedAt && data.updatedAt !== data.createdAt ? <span className="block">Last updated {formatDocumentDate(data.updatedAt)}</span> : null}
                    </div>
                  </div>
                </div>
              )}

              {/* CONTRACT CONTENT */}
              {type === "contract" && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-bold text-[#10231D]">{data.title}</h3>
                    <div className="mt-3 max-h-96 overflow-y-auto whitespace-pre-wrap rounded-lg bg-[#F4F2EA] p-4 text-[11px] leading-relaxed text-[#31443C]">
                      {data.content}
                    </div>
                  </div>

                  {(data.signedAt || data.senderSignatureCertificate) && (
                    <div className="flex flex-col gap-4 rounded-lg bg-[#E6F3EA] p-4 text-[#0B3429]">
                      <div className="flex items-center gap-3 border-b border-[#A8D9BF] pb-3">
                        <ShieldCheck className="h-6 w-6 flex-shrink-0 text-[#0B3429]" />
                        <div>
                          <p className="text-sm font-bold">Digitally signed and certified</p>
                          <p className="text-[11px] text-[#315346]">Cryptographic timestamping and device verification are recorded.</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        {/* Provider (Sender) Signature Block */}
                        {data.senderSignatureCertificate && (
                          <div className="space-y-2">
                            <span className="mb-2 block border-b border-[#A8D9BF] pb-1 text-[10px] font-semibold text-[#315346]">
                              Provider signature
                            </span>
                            <p className="py-2 font-signature text-3xl leading-none text-[#10231D]">
                              {data.senderSignatureCertificate.typedSignature}
                            </p>
                            <div>
                              <p className="text-[11px] font-bold">
                                {data.senderSignatureCertificate.signerName}
                              </p>
                              <p className="text-[10px] text-[#315346]">
                                {new Date(data.senderSignatureCertificate.signedAt).toLocaleString()}
                              </p>
                              <p className="mt-0.5 break-all font-mono text-[10px] text-[#617069]">
                                IP: {data.senderSignatureCertificate.ipAddress}
                                {data.senderSignatureCertificate.deviceFingerprint && ` | Device: ${data.senderSignatureCertificate.deviceFingerprint}`}
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Client (Recipient) Signature Block */}
                        {data.signatureCertificate && (
                          <div className="space-y-2">
                            <span className="mb-2 block border-b border-[#A8D9BF] pb-1 text-[10px] font-semibold text-[#315346]">
                              Client signature
                            </span>
                            {data.signatureCertificate.drawnSignatureBase64 ? (
                              <div className="mb-1 inline-block rounded-lg bg-white p-1">
                                <img 
                                  src={data.signatureCertificate.drawnSignatureBase64} 
                                  alt="Client Signature" 
                                  className="h-12 w-auto object-contain"
                                />
                              </div>
                            ) : data.signatureCertificate.typedSignature ? (
                              <p className="py-2 font-signature text-3xl leading-none text-[#10231D]">
                                {data.signatureCertificate.typedSignature}
                              </p>
                            ) : (
                              <p className="py-3 text-[11px] italic text-[#315346]">Signed electronically</p>
                            )}
                            
                            <div>
                              <p className="text-[11px] font-bold">
                                {data.signatureCertificate.signerName}
                              </p>
                              <p className="text-[10px] text-[#315346]">
                                {new Date(data.signatureCertificate.signedAt).toLocaleString()}
                              </p>
                              <p className="mt-0.5 break-all font-mono text-[10px] text-[#617069]">
                                IP: {data.signatureCertificate.ipAddress}
                                {data.signatureCertificate.deviceFingerprint && ` | Device: ${data.signatureCertificate.deviceFingerprint}`}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* CENTRALEE BRANDING & LEGAL FOOTER */}
              <div className="mt-8 space-y-4 border-t border-[#D7D6CE] pt-6">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-[#0B3429]">
                      <BrandMark className="h-4 w-4 text-[#FFFEF8]" />
                    </span>
                    <div className="text-left">
                      <span className="block text-xs font-bold tracking-tight text-[#10231D]">
                        Powered by Centralee
                      </span>
                      <span className="text-[10px] font-medium text-[#617069]">
                        The operating system for freelancers | https://centralee.com
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 rounded-md bg-[#E6F3EA] px-3 py-1 text-[10px] font-semibold text-[#0B3429]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Verified platform document</span>
                  </div>
                </div>

                <div className="border-t border-[#D7D6CE] pt-4 text-justify text-[10px] leading-relaxed text-[#617069]">
                  <strong>Legal disclaimer:</strong> Centralee is solely a software platform providing administrative tools for independent freelancers and businesses. Centralee is not a party to any agreement, contract, proposal, or invoice generated through this platform. We are entirely independent of the sender and do not guarantee, endorse, or assume any liability or responsibility for the quality, safety, legality, or delivery of their services, nor for any payments, disputes, or terms outlined in this document. All transactions and agreements are strictly between the sender and the recipient.
                </div>
              </div>
            </div>
          </div>

        </div>
      </DialogContent>
    </Dialog>
  );
}
