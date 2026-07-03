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
    try {
      const element = printRef.current;
      
      // Enforce standard A4 desktop layout dimensions during capture
      const originalWidth = element.style.width;
      const originalMaxWidth = element.style.maxWidth;
      
      element.style.width = "794px";
      element.style.maxWidth = "794px";

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false
      });

      // Restore original dimensions
      element.style.width = originalWidth;
      element.style.maxWidth = originalMaxWidth;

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

  // Parse custom QR configurations
  const upiMethod = data.paymentMethodsSnapshot?.find((m: any) => m.type === "upi");
  const paypalMethod = data.paymentMethodsSnapshot?.find((m: any) => m.type === "paypal");

  const payeeName = data.senderSnapshot?.companyName || data.senderSnapshot?.name || settings?.businessName || "Freelancer";
  const invoiceNumber = data.invoiceNumber || "Draft";

  // Split payments check
  const hasSplitPayments = type === "invoice" && data.paymentParts && data.paymentParts.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-6xl rounded-2xl border-border bg-card p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader className="border-b border-border/60 pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" /> PDF Preview & Export Studio
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Interactive in-app preview with custom branding toggles, split payment summaries, and QR generation.
              </DialogDescription>
            </div>

            {/* ACTION TOOLBAR */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* BRANDING REMOVED FOR ENFORCEMENT */}

              <button
                type="button"
                onClick={copyLink}
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-4 sm:px-3 py-2.5 sm:py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
              >
                {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? "Copied!" : "Copy Link"}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isGenerating}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 sm:px-4 py-2.5 sm:py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isGenerating ? "Generating..." : "Download PDF"}</span>
              </button>
            </div>
          </div>
        </DialogHeader>

        {/* DUAL SPLIT PREVIEW STUDIO */}
        <div className="mt-4 flex flex-col lg:flex-row gap-6">
          
          {/* INTERACTIVE CONTROLS / DETAILS SIDEBAR */}
          <div className="w-full lg:w-80 shrink-0 space-y-4 text-xs">
            
            {/* DOCUMENT DETAILS CARD */}
            <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-2">
              <h4 className="font-bold text-foreground flex items-center gap-1.5 border-b border-border pb-1.5">
                <Building2 className="h-4 w-4 text-primary" /> Document Details
              </h4>
              <div className="space-y-1 text-[11px] text-muted-foreground">
                <div className="flex justify-between">
                  <span>Type:</span>
                  <span className="font-bold capitalize text-foreground">{type}</span>
                </div>
                <div className="flex justify-between">
                  <span>Reference:</span>
                  <span className="font-mono text-foreground">{data.invoiceNumber || "N/A"}</span>
                </div>
                <div className="flex justify-between">
                  <span>Issue Date:</span>
                  <span className="text-foreground">{data.issueDate || "N/A"}</span>
                </div>
                <div className="flex justify-between">
                  <span>Due Date:</span>
                  <span className="text-foreground">{data.dueDate || "N/A"}</span>
                </div>
                {type === "invoice" && (
                  <div className="flex justify-between border-t border-border pt-1.5 mt-1 text-xs">
                    <span className="font-semibold text-foreground">Total Due:</span>
                    <span className="font-bold font-mono text-emerald-600">{formatMoney(data.total, data.currency)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* INTERACTIVE PAYMENT DASHBOARD */}
            {type === "invoice" && (
              <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                <h4 className="font-bold text-foreground flex items-center gap-1.5 border-b border-border pb-1.5">
                  <QrCode className="h-4 w-4 text-emerald-600" /> Interactive Scan-to-Pay
                </h4>

                {/* Main QR for UPI */}
                {upiMethod && (
                  <div className="space-y-2.5 bg-background p-2.5 rounded-lg border border-border/60">
                    <span className="font-bold text-[10px] uppercase text-muted-foreground block">
                      Main UPI Payment QR
                    </span>
                    <div className="flex justify-center bg-white p-2 rounded-lg border border-slate-200">
                      <img
                        src={getUpiQrUrl(upiMethod.details, payeeName, undefined, invoiceNumber)}
                        alt="Main UPI QR Code"
                        className="h-32 w-32 object-contain"
                      />
                    </div>
                    <p className="text-[10px] text-center text-muted-foreground font-mono">
                      UPI ID: {upiMethod.details}
                    </p>
                  </div>
                )}

                {/* Main QR for PayPal */}
                {paypalMethod && (
                  <div className="space-y-2.5 bg-background p-2.5 rounded-lg border border-border/60">
                    <span className="font-bold text-[10px] uppercase text-muted-foreground block">
                      PayPal Payment QR & Link
                    </span>
                    {(() => {
                      const { payUrl, qrUrl } = getPaypalUrlAndQr(paypalMethod.details, data.total, data.currency, invoiceNumber);
                      return (
                        <>
                          <div className="flex justify-center bg-white p-2 rounded-lg border border-slate-200">
                            <img src={qrUrl} alt="PayPal QR Code" className="h-32 w-32 object-contain" />
                          </div>
                          <a
                            href={payUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 py-1.5 text-[10px] font-bold text-white shadow-sm hover:bg-blue-700 transition-colors"
                          >
                            Pay Invoice via PayPal <ExternalLink className="h-3 w-3" />
                          </a>
                        </>
                      );
                    })()}
                  </div>
                )}

                {/* If no interactive payment methods exist */}
                {!upiMethod && !paypalMethod && (
                  <p className="text-[11px] text-muted-foreground italic">
                    Attach UPI or PayPal payment methods to see interactive QR codes.
                  </p>
                )}
              </div>
            )}

            {/* SPLIT PAYMENTS / INSTALLMENT PARTS IN SIDEBAR */}
            {hasSplitPayments && (
              <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                <h4 className="font-bold text-foreground flex items-center gap-1.5 border-b border-border pb-1.5">
                  <CreditCard className="h-4 w-4 text-indigo-600" /> Split Installments Schedule
                </h4>
                <div className="space-y-2.5">
                  {data.paymentParts.map((part: any, idx: number) => {
                    const upiQr = upiMethod ? getUpiQrUrl(upiMethod.details, payeeName, part.amount, `${invoiceNumber}-${part.title || `Part_${idx+1}`}`) : null;
                    const paypalData = paypalMethod ? getPaypalUrlAndQr(paypalMethod.details, part.amount, data.currency, `${invoiceNumber}-${part.title || `Part_${idx+1}`}`) : null;

                    return (
                      <div key={part.id} className="p-2.5 rounded-lg border border-border bg-background space-y-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="font-bold text-foreground block">{part.title || `Installment ${idx + 1}`}</span>
                            <span className="text-[9px] text-muted-foreground">Due: {part.dueDate}</span>
                          </div>
                          <span className={`text-[9px] font-bold uppercase rounded px-1.5 py-0.5 ${
                            part.status === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                          }`}>
                            {part.status}
                          </span>
                        </div>

                        <div className="flex justify-between items-center pt-1 border-t border-border/40">
                          <span className="text-[10px] text-muted-foreground">Amount:</span>
                          <span className="font-mono font-bold text-foreground">{formatMoney(part.amount, data.currency)}</span>
                        </div>

                        {/* Interactive scan-to-pay for individual parts */}
                        {(upiQr || paypalData) && (
                          <div className="pt-1.5 space-y-2 border-t border-border/40">
                            {upiQr && (
                              <div className="flex items-center gap-2 bg-muted/40 p-1.5 rounded border border-border/40">
                                <img src={upiQr} alt="Part UPI QR" className="h-10 w-10 object-contain bg-white p-0.5 rounded border border-slate-200" />
                                <div className="text-[9px]">
                                  <span className="font-bold block text-foreground">Scan UPI Part</span>
                                  <span className="text-muted-foreground">Amount: {formatMoney(part.amount, data.currency)}</span>
                                </div>
                              </div>
                            )}
                            {paypalData && (
                              <div className="flex items-center gap-2 bg-muted/40 p-1.5 rounded border border-border/40">
                                <img src={paypalData.qrUrl} alt="Part PayPal QR" className="h-10 w-10 object-contain bg-white p-0.5 rounded border border-slate-200" />
                                <div className="text-[9px] flex-1">
                                  <span className="font-bold block text-foreground">PayPal Part</span>
                                  <a href={paypalData.payUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-0.5 font-semibold mt-0.5">
                                    Pay Now <ExternalLink className="h-2 w-2" />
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
          <div className="flex-1 bg-slate-100/50 p-4 sm:p-6 rounded-2xl border border-border/60 flex justify-center overflow-x-auto min-h-[500px]">
            <div
              ref={printRef}
              id="pdf-render-content"
              className="w-full max-w-[720px] bg-white text-slate-900 shadow-xl rounded-xl p-8 sm:p-10 space-y-8 text-xs font-sans border border-slate-200/80"
            >
              {/* SENDER HEADER & BRANDING */}
              <div className="flex justify-between items-start border-b border-slate-200 pb-6">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <img
                      src="/logo.png"
                      alt="Centralee Logo"
                      className="h-8 w-auto object-contain block shrink-0 brightness-0"
                    />
                    <span className="font-bold text-base text-slate-900 tracking-tight">
                      {settings?.businessName || data.senderSnapshot?.companyName || data.senderSnapshot?.name || "Centralee Executive Studio"}
                    </span>
                  </div>
                  {(settings?.address || data.senderSnapshot?.address) && (
                    <p className="text-[11px] text-slate-500 max-w-xs">{settings?.address || data.senderSnapshot?.address}</p>
                  )}
                  {(settings?.email || data.senderSnapshot?.email) && (
                    <p className="text-[11px] text-slate-500">{settings?.email || data.senderSnapshot?.email}</p>
                  )}
                  {(settings?.phone || data.senderSnapshot?.phone) && (
                    <p className="text-[11px] text-slate-500">{settings?.phone || data.senderSnapshot?.phone}</p>
                  )}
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
              <div className="grid grid-cols-2 gap-6 bg-slate-50 p-4 rounded-xl border border-slate-100 border-l-4 border-l-blue-600">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Billed To / Recipient
                  </span>
                  <p className="font-bold text-slate-900 text-xs">
                    {data.recipientSnapshot?.name || data.recipientName || data.clientName || "Client"}
                  </p>
                  {(data.recipientSnapshot?.companyName || data.companyName) && (
                    <p className="text-slate-600 font-medium text-[11px]">{data.recipientSnapshot?.companyName || data.companyName}</p>
                  )}
                  {(data.recipientSnapshot?.email || data.recipientEmail) && (
                    <p className="text-slate-500 font-mono text-[10px]">
                      {data.recipientSnapshot?.email || data.recipientEmail}
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Document Status
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-[9px] font-bold text-slate-800 uppercase">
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
                      <tr className="border-b-2 border-slate-200 bg-slate-50/80 text-[9px] uppercase font-bold text-slate-500 tracking-wider">
                        <th className="py-2.5 px-3">Description</th>
                        <th className="py-2.5 px-2 text-center w-16">Qty</th>
                        <th className="py-2.5 px-2 text-right w-28">Unit Rate</th>
                        <th className="py-2.5 px-3 text-right w-28">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.lineItems?.map((item: any, idx: number) => (
                        <tr key={idx} className="hover:bg-slate-50/20">
                          <td className="py-3 px-3 font-medium text-slate-900">{item.description}</td>
                          <td className="py-3 px-2 text-center text-slate-600 font-mono">{item.quantity}</td>
                          <td className="py-3 px-2 text-right text-slate-600 font-mono">
                            {formatMoney(item.unitPrice, data.currency)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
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

                  {/* SYSTEMATIC PAYMENT INSTRUCTIONS & QR CODES */}
                  {(upiMethod || paypalMethod || hasSplitPayments) && (
                    <div className="border-t border-slate-200 pt-6 mt-6">
                      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">
                        Payment Settlement & Instructions
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
                        {/* LEFT COLUMN: Payment Schedule & Details */}
                        <div className="space-y-3">
                          {hasSplitPayments ? (
                            <div className="space-y-2">
                              <span className="font-semibold text-slate-700 text-[10px] uppercase block">
                                Installment Schedule
                              </span>
                              <div className="space-y-1.5">
                                {data.paymentParts.map((part: any, i: number) => (
                                  <div key={part.id} className="p-2 rounded-lg border border-slate-200 bg-white flex justify-between items-center text-[10px]">
                                    <div className="flex items-center gap-2">
                                      <span
                                        className="block h-5 w-5 rounded-full bg-slate-100 text-slate-700 text-center font-bold text-[9px] shrink-0"
                                        style={{ lineHeight: "20px" }}
                                      >
                                        {i + 1}
                                      </span>
                                      <div>
                                        <span className="font-bold text-slate-800 block">{part.title || `Installment ${i+1}`}</span>
                                        <span className="text-slate-500 text-[9px]">Due: {part.dueDate}</span>
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <span className="font-bold font-mono text-emerald-700 block">{formatMoney(part.amount, data.currency)}</span>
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
                              <span className="font-semibold text-slate-700 text-[10px] uppercase block">
                                Payment Channels
                              </span>
                              <div className="space-y-1.5">
                                {data.paymentMethodsSnapshot?.map((m: any) => (
                                  <div key={m.id} className="p-2.5 rounded-lg border border-slate-200 bg-white text-[10px]">
                                    <span className="font-bold text-slate-800 block">{m.label}</span>
                                    <span className="text-slate-500 font-mono block text-[9px] mt-0.5">{m.details}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* RIGHT COLUMN: QR Codes Scanner */}
                        <div className="space-y-3">
                          <span className="font-semibold text-slate-700 text-[10px] uppercase block">
                            Scan to Pay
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
                                    <div key={part.id} className="p-2 bg-white rounded-lg border border-slate-200 flex flex-col items-center text-center space-y-1">
                                      <span className="font-bold text-[9px] text-slate-800 truncate w-full">
                                        {part.title || `Part ${i+1}`}
                                      </span>
                                      <div className="bg-white p-0.5 rounded border border-slate-100">
                                        <img
                                          src={partUpi || partPaypal?.qrUrl}
                                          alt={part.title}
                                          className="h-14 w-14 object-contain"
                                        />
                                      </div>
                                      <span className="font-mono text-[9px] font-bold text-emerald-700">
                                        {formatMoney(part.amount, data.currency)}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                              
                              {/* Full QR option at bottom */}
                              {upiMethod && (
                                <div className="p-2 bg-white rounded-lg border border-slate-200 flex items-center gap-3">
                                  <div className="bg-white p-0.5 rounded border border-slate-100 flex-shrink-0">
                                    <img
                                      src={getUpiQrUrl(upiMethod.details, payeeName, undefined, invoiceNumber)}
                                      alt="Main UPI QR"
                                      className="h-10 w-10 object-contain"
                                    />
                                  </div>
                                  <div className="text-[9px]">
                                    <span className="font-bold block text-slate-900">Pay Full Invoice</span>
                                    <span className="text-slate-500 font-mono">UPI ID: {upiMethod.details}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          ) : (
                            /* Standard Single QR Display side-by-side */
                            <div className="flex gap-4">
                              {upiMethod && (
                                <div className="flex-1 bg-white p-2.5 rounded-lg border border-slate-200 flex flex-col items-center text-center space-y-1.5">
                                  <span className="font-bold text-[9px] text-slate-800 uppercase tracking-wide">
                                    UPI Transfer
                                  </span>
                                  <div className="bg-white p-0.5 rounded border border-slate-100">
                                    <img
                                      src={getUpiQrUrl(upiMethod.details, payeeName, data.total, invoiceNumber)}
                                      alt="UPI QR Code"
                                      className="h-20 w-20 object-contain"
                                    />
                                  </div>
                                  <span className="text-[8px] text-slate-400 font-mono truncate max-w-full">
                                    {upiMethod.details}
                                  </span>
                                </div>
                              )}

                              {paypalMethod && (
                                <div className="flex-1 bg-white p-2.5 rounded-lg border border-slate-200 flex flex-col items-center text-center space-y-1.5">
                                  <span className="font-bold text-[9px] text-slate-800 uppercase tracking-wide">
                                    PayPal
                                  </span>
                                  <div className="bg-white p-0.5 rounded border border-slate-100">
                                    <img
                                      src={getPaypalUrlAndQr(paypalMethod.details, data.total, data.currency, invoiceNumber).qrUrl}
                                      alt="PayPal QR Code"
                                      className="h-20 w-20 object-contain"
                                    />
                                  </div>
                                  <span className="text-[8px] text-slate-400 font-mono truncate max-w-full">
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

                  {(data.signedAt || data.senderSignatureCertificate) && (
                    <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 text-emerald-900 flex flex-col gap-4">
                      <div className="flex items-center gap-3 border-b border-emerald-200/50 pb-3">
                        <ShieldCheck className="h-6 w-6 text-emerald-600 flex-shrink-0" />
                        <div>
                          <p className="font-bold text-sm">Digitally Signed & Certified Audit Trail</p>
                          <p className="text-[11px] text-emerald-700">Cryptographic timestamping & device verification enabled.</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        {/* Provider (Sender) Signature Block */}
                        {data.senderSignatureCertificate && (
                          <div className="space-y-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700/60 block border-b border-emerald-200/50 pb-1 mb-2">
                              Provider Signature
                            </span>
                            <p className="font-signature text-3xl text-slate-800 leading-none py-2">
                              {data.senderSignatureCertificate.typedSignature}
                            </p>
                            <div>
                              <p className="text-[11px] font-bold">
                                {data.senderSignatureCertificate.signerName}
                              </p>
                              <p className="text-[10px] text-emerald-700">
                                {new Date(data.senderSignatureCertificate.signedAt).toLocaleString()}
                              </p>
                              <p className="text-[10px] text-emerald-600/70 font-mono mt-0.5 break-all">
                                IP: {data.senderSignatureCertificate.ipAddress}
                                {data.senderSignatureCertificate.deviceFingerprint && ` • Device: ${data.senderSignatureCertificate.deviceFingerprint}`}
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Client (Recipient) Signature Block */}
                        {data.signatureCertificate && (
                          <div className="space-y-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700/60 block border-b border-emerald-200/50 pb-1 mb-2">
                              Client Signature
                            </span>
                            {data.signatureCertificate.drawnSignatureBase64 ? (
                              <div className="bg-white rounded-lg p-1 border border-emerald-100 inline-block mb-1">
                                <img 
                                  src={data.signatureCertificate.drawnSignatureBase64} 
                                  alt="Client Signature" 
                                  className="h-12 w-auto object-contain"
                                />
                              </div>
                            ) : data.signatureCertificate.typedSignature ? (
                              <p className="font-signature text-3xl text-slate-800 leading-none py-2">
                                {data.signatureCertificate.typedSignature}
                              </p>
                            ) : (
                              <p className="text-[11px] italic text-emerald-600 py-3">Signed electronically</p>
                            )}
                            
                            <div>
                              <p className="text-[11px] font-bold">
                                {data.signatureCertificate.signerName}
                              </p>
                              <p className="text-[10px] text-emerald-700">
                                {new Date(data.signatureCertificate.signedAt).toLocaleString()}
                              </p>
                              <p className="text-[10px] text-emerald-600/70 font-mono mt-0.5 break-all">
                                IP: {data.signatureCertificate.ipAddress}
                                {data.signatureCertificate.deviceFingerprint && ` • Device: ${data.signatureCertificate.deviceFingerprint}`}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* CENTRALEE EXECUTIVE BRANDING & LEGAL FOOTER */}
              <div className="border-t border-slate-200 pt-6 mt-8 space-y-4">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/logo.png"
                      alt="Centralee Logo"
                      className="h-6 w-auto object-contain block shrink-0 brightness-0"
                    />
                    <div className="text-left">
                      <span className="font-bold text-xs text-slate-900 tracking-tight block">
                        Powered by Centralee
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">
                        The Operating System for Freelancers • https://centralee.com
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Verified Platform Document</span>
                  </div>
                </div>

                <div className="text-[8.5px] text-slate-400 text-justify leading-relaxed border-t border-slate-100 pt-4 font-mono uppercase tracking-wider">
                  <strong>Legal Disclaimer:</strong> Centralee is solely a software platform providing administrative tools for independent freelancers and businesses. Centralee is not a party to any agreement, contract, proposal, or invoice generated through this platform. We are entirely independent of the sender and do not guarantee, endorse, or assume any liability or responsibility for the quality, safety, legality, or delivery of their services, nor for any payments, disputes, or terms outlined in this document. All transactions and agreements are strictly between the sender and the recipient.
                </div>
              </div>
            </div>
          </div>

        </div>
      </DialogContent>
    </Dialog>
  );
}
