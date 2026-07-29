import { useEffect, useState } from "react";
import type { Proposal } from "@centralee/shared";
import { useAuth } from "../../auth/AuthProvider";
import { useBilling } from "../../billing/BillingProvider";
import { launchActionCheckout } from "../../billing/checkout";
import { apiPost } from "../../lib/apiClient";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";

type ActionResult = { intent: { id: string; status: string }; checkout: any; alreadyEntitled: boolean; fulfilled: boolean };

export function ProposalFollowUpControl({ proposal, onChanged }: { proposal: Proposal; onChanged: () => void }) {
  const { token, firebaseUser, session } = useAuth();
  const { context: billing } = useBilling();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [commercial, setCommercial] = useState<{ currency?: string; prices?: { monthly?: { operational?: number } } }>({});
  useEffect(() => { if (!open) return; const base = import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? "http://localhost:8787" : "https://apifreelancer.centralee.com"); fetch(`${base}/v1/public/billing/pricing-context`).then((r) => r.ok ? r.json() : null).then((v) => v && setCommercial(v)).catch(() => undefined); }, [open]);
  if (proposal.status !== "sent" || !proposal.contactEmail) return null;
  const entitled = billing?.entitlements.automatedFollowUps === true;
  const canBuy = billing?.canManageBilling !== false;
  async function enable() {
    if (!token) return;
    setBusy(true); setMessage("");
    try {
      const result = await apiPost<ActionResult>("/v1/billing/action-intents", { trigger: "proposal_follow_up", target: { proposalId: proposal.id }, requestedPlanId: "operational", requestedBillingInterval: "monthly" }, token);
      if (result.fulfilled) { setOpen(false); onChanged(); return; }
      await launchActionCheckout({ token, result: result.checkout, email: firebaseUser?.email ?? session?.user.email, onComplete: () => { setMessage("Payment received. Confirming follow-ups…"); onChanged(); }, onError: setMessage });
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not enable follow-ups."); }
    finally { setBusy(false); }
  }
  return <>
    <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => entitled ? void enable() : setOpen(true)}>{busy ? "Confirming…" : entitled ? "Enable follow-ups" : "Enable follow-ups"}</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader><DialogTitle>Automate this proposal follow-up</DialogTitle><DialogDescription>Centralee can follow up when this sent proposal is still awaiting a response. Proposal automation uses the existing follow-up schedule and stops when the proposal is no longer eligible.</DialogDescription></DialogHeader>
        {canBuy ? <div className="space-y-3"><p className="text-sm font-semibold">Operational · {commercial.prices?.monthly?.operational != null ? new Intl.NumberFormat(commercial.currency === "INR" ? "en-IN" : "en-US", { style: "currency", currency: commercial.currency ?? "USD", maximumFractionDigits: 0 }).format(commercial.prices.monthly.operational) : "Loading price…"} / month</p><p className="text-sm text-muted-foreground">Proposal follow-up automation, scheduling, recurring invoices, and unlimited active clients.</p><p className="text-sm text-muted-foreground">Taxes and renewal terms are shown by the provider before payment.</p></div> : <p className="text-sm text-muted-foreground">An owner needs to upgrade this workspace before follow-ups can be enabled.</p>}
        {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
        <DialogFooter><Button type="button" variant="outline" onClick={() => setOpen(false)}>Not now</Button>{canBuy && <Button type="button" disabled={busy} onClick={() => void enable()}>Upgrade and enable follow-ups</Button>}</DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
