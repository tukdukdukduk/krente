import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, CreditCard, LockKeyhole, ShieldCheck } from "lucide-react";
import { planEntitlements } from "@centralee/shared";
import { useAuth } from "../../auth/AuthProvider";
import { useBilling } from "../../billing/BillingProvider";
import { launchCheckout } from "../../billing/checkout";
import { checkoutPlans, formatPlanPrice, paidPlanIds, planDiscountPercent, planPrice, type PaidPlanId } from "../../billing/pricing";
import { apiPost } from "../../lib/apiClient";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../ui/dialog";

const planRank: Record<string, number> = { free: 0, basic: 1, operational: 2, pro: 3, founder: 3, agency: 4 };

export function UpgradeDialog() {
  const { token, firebaseUser, session } = useAuth();
  const { context, upgradeTarget, closeUpgrade, refreshBilling } = useBilling();
  const [country, setCountry] = useState<string | null>(null);
  const [interval, setInterval] = useState<"monthly" | "annual">("monthly");
  const [submittingPlan, setSubmittingPlan] = useState<PaidPlanId | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (country) return;
    const apiBase = import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? "http://localhost:8787" : "https://apifreelancer.centralee.com");
    fetch(`${apiBase}/v1/public/billing/pricing-context`)
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((value: { country?: string }) => setCountry(value.country?.length === 2 ? value.country : "US"))
      .catch(() => setCountry("US"));
  }, [country]);

  useEffect(() => {
    if (!upgradeTarget) {
      setError("");
      setMessage("");
      setSubmittingPlan(null);
    }
  }, [upgradeTarget]);

  const eligiblePlans = useMemo(() => paidPlanIds.filter((plan) => {
    if (upgradeTarget?.feature && !planEntitlements[plan][upgradeTarget.feature]) return false;
    return planRank[plan] > planRank[context?.plan ?? "free"];
  }), [context?.plan, upgradeTarget?.feature]);

  const requestedLabel = upgradeTarget?.featureLabel ?? upgradeTarget?.resourceLabel ?? "this feature";

  async function checkout(plan: PaidPlanId) {
    if (!token || !country) return;
    setError("");
    setMessage("");
    setSubmittingPlan(plan);
    try {
      const activeBilling = Boolean(context && ["active", "past_due"].includes(context.status));
      if (activeBilling) {
        const result = await apiPost<{ scheduled: boolean }>("/v1/billing/change-plan", { plan, interval }, token);
        setMessage(result.scheduled ? "Your plan change is scheduled." : "Your upgrade is processing now.");
        refreshBilling();
        return;
      }
      await launchCheckout({
        token,
        country,
        plan,
        interval,
        email: firebaseUser?.email ?? session?.user.email,
        onRazorpaySuccess: () => {
          setMessage("Payment received. Your plan will activate after confirmation.");
          refreshBilling();
        }
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open checkout.");
    } finally {
      setSubmittingPlan(null);
    }
  }

  return (
    <Dialog open={Boolean(upgradeTarget)} onOpenChange={(open) => !open && closeUpgrade()}>
      <DialogContent className="flex h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none flex-col gap-0 overflow-hidden border-0 bg-[#f7f7f2] p-0 text-[#10231d] sm:h-[min(80dvh,52rem)] sm:w-[min(80vw,74rem)]" showCloseButton>
        <header className="shrink-0 bg-[#0b3429] px-6 py-6 text-white sm:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-md bg-white/10 px-3 py-1.5 text-xs font-bold text-[#d8f06f]"><LockKeyhole className="h-3.5 w-3.5" />Plan upgrade required</span>
              <DialogTitle className="mt-4 max-w-3xl pr-10 text-3xl font-bold leading-[1.05] tracking-[-0.035em] text-white sm:text-4xl">Upgrade to use {requestedLabel}</DialogTitle>
              <DialogDescription className="mt-3 max-w-2xl text-sm leading-6 text-[#c7ddd3]">Checkout once and return to the same workspace with this feature, higher limits, and the rest of your selected plan unlocked.</DialogDescription>
            </div>
            <div className="flex w-full rounded-xl bg-[#06271f] p-1 lg:w-72" role="tablist" aria-label="Billing interval">
              {(["monthly", "annual"] as const).map((value) => <button key={value} type="button" role="tab" aria-selected={interval === value} onClick={() => setInterval(value)} className={`min-h-10 flex-1 rounded-lg px-3 text-xs font-bold transition-colors ${interval === value ? "bg-[#f7f7f2] text-[#10231d]" : "text-[#a8d9bf] hover:bg-white/10"}`}>{value === "monthly" ? "Monthly" : "Yearly · 2 months free"}</button>)}
            </div>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-8 sm:py-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#52635d]">
            <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#15513f]" />{country ? `${country === "IN" ? "Razorpay · INR" : "Dodo Payments · USD · taxes included"}` : "Detecting secure checkout…"}</span>
            <span>One click opens secure checkout</span>
          </div>

          <div className={`grid gap-px overflow-hidden rounded-xl bg-[#cfd5cf] ${eligiblePlans.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
            {eligiblePlans.map((plan) => {
              const details = checkoutPlans[plan];
              const total = country ? planPrice(plan, country, interval) : 0;
              const monthly = interval === "annual" ? total / 12 : total;
              const discount = country ? planDiscountPercent(plan, country, interval) : 0;
              const popular = plan === "operational";
              return (
                <section key={plan} className={`flex min-h-[25rem] flex-col bg-white p-5 sm:p-6 ${popular ? "relative" : ""}`}>
                  <div className="flex min-h-7 items-center justify-between gap-3">
                    <h3 className="text-xl font-bold tracking-[-0.025em]">{details.label}</h3>
                    {popular && <span className="rounded-md bg-[#0b3429] px-2 py-1 text-[10px] font-bold text-[#d8f06f]">Most popular</span>}
                  </div>
                  <p className="mt-2 min-h-10 text-xs leading-5 text-[#52635d]">{details.summary}</p>
                  <div className="mt-5 border-b border-[#e1e4df] pb-5">
                    <p className="font-mono text-3xl font-bold tracking-[-0.04em]">{country ? formatPlanPrice(monthly, country, country === "IN" ? 0 : 2) : "—"}<span className="font-sans text-xs font-medium tracking-normal text-[#607069]"> / month</span></p>
                    <p className="mt-1 min-h-5 text-xs font-semibold text-[#15513f]">{interval === "annual" ? `${formatPlanPrice(total, country ?? "US")} billed yearly${discount ? ` · ${discount}% off` : ""}` : "Cancel from your account"}</p>
                  </div>
                  <ul className="mt-5 space-y-3">
                    {details.features.slice(0, 6).map((feature) => <li key={feature} className="flex gap-2.5 text-xs leading-5 text-[#34463f]"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#15513f]" />{feature}</li>)}
                  </ul>
                  <Button className="mt-auto w-full bg-[#d8f06f] text-[#031713] hover:bg-[#e7f78f]" disabled={!country || Boolean(submittingPlan)} isLoading={submittingPlan === plan} onClick={() => checkout(plan)}>{submittingPlan !== plan && <CreditCard className="h-4 w-4" />}Checkout {details.label}{submittingPlan !== plan && <ArrowRight className="h-4 w-4" />}</Button>
                </section>
              );
            })}
          </div>

          {eligiblePlans.length === 0 && <div className="rounded-xl bg-white p-8 text-center"><h3 className="text-lg font-bold">Your current plan already includes this feature.</h3><p className="mt-2 text-sm text-[#52635d]">Refresh billing or contact support if access has not updated yet.</p></div>}
          {error && <p className="mt-4 rounded-lg bg-[#fff0ee] px-4 py-3 text-sm font-semibold text-[#8c2f24]" role="alert">{error}</p>}
          {message && <p className="mt-4 rounded-lg bg-[#e6f2eb] px-4 py-3 text-sm font-semibold text-[#15513f]" role="status">{message}</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
