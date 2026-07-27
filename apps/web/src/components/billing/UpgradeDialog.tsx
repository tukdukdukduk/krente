import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, CreditCard, LayoutList, LockKeyhole, ShieldCheck } from "lucide-react";
import { planEntitlements } from "@centralee/shared";
import { useAuth } from "../../auth/AuthProvider";
import { useBilling } from "../../billing/BillingProvider";
import { launchCheckout, launchTrialVerification } from "../../billing/checkout";
import { checkoutPlans, formatPlanPrice, originalPlanPrice, paidPlanIds, planComparisonSections, planPrice, type CheckoutPlanId } from "../../billing/pricing";
import { apiPost } from "../../lib/apiClient";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../ui/dialog";

const planRank: Record<string, number> = { basic: 1, operational: 2, pro: 3, founder: 3, agency: 4 };

export function UpgradeDialog() {
  const { token, firebaseUser, session } = useAuth();
  const { context, upgradeTarget, closeUpgrade, refreshBilling } = useBilling();
  const [country, setCountry] = useState<string | null>(null);
  const [interval, setInterval] = useState<"monthly" | "annual">("annual");
  const [plan, setPlan] = useState<CheckoutPlanId>("operational");
  const [comparing, setComparing] = useState(false);
  const [submittingPlan, setSubmittingPlan] = useState<CheckoutPlanId | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const exploring = context?.status === "exploring";
  const razorpayIntervalLocked = context?.provider === "razorpay" && ["active", "past_due"].includes(context.status);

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

  useEffect(() => {
    if (context?.provider === "razorpay" && (context.interval === "monthly" || context.interval === "annual")) setInterval(context.interval);
  }, [context?.provider, context?.interval]);

  const availablePlans = useMemo(() => paidPlanIds.filter((plan) => {
    if (upgradeTarget?.feature && !planEntitlements[plan][upgradeTarget.feature]) return false;
    if (context?.status === "trialing" || context?.status === "expired") return true;
    return planRank[plan] > (context?.plan ? planRank[context.plan] : 0);
  }), [context?.plan, context?.status, upgradeTarget?.feature]);

  useEffect(() => {
    if (upgradeTarget && availablePlans.length) setPlan(availablePlans[0]);
  }, [availablePlans, upgradeTarget]);

  const requestedLabel = upgradeTarget?.featureLabel ?? upgradeTarget?.resourceLabel ?? "this feature";

  async function checkout(plan: CheckoutPlanId) {
    if (!token) {
      window.location.assign(`/signup?plan=${plan}`);
      return;
    }
    if (!country) return;
    setError("");
    setMessage("");
    setSubmittingPlan(plan);
    try {
      if (exploring) {
        await launchTrialVerification({
          token,
          email: firebaseUser?.email ?? session?.user.email,
          product: context?.plan === "agency" ? "agency" : "freelancer",
          onSuccess: () => {
            setMessage("Trial activated. Your workspace is ready.");
            refreshBilling();
            closeUpgrade();
          },
          onError: setError
        });
        return;
      }
      const activeBilling = Boolean(context && ["active", "past_due"].includes(context.status));
      if (activeBilling) {
        if (context?.plan === "founder") {
          setError("Founder Edition already includes every Pro feature for life.");
          return;
        }
        const billingInterval = context?.provider === "razorpay" && (context.interval === "monthly" || context.interval === "annual")
          ? context.interval
          : interval;
        const result = await apiPost<{ scheduled: boolean }>("/v1/billing/change-plan", { plan, interval: billingInterval }, token);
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
        },
        onRazorpayError: setError
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open checkout.");
    } finally {
      setSubmittingPlan(null);
    }
  }

  return (
    <Dialog open={Boolean(upgradeTarget)} onOpenChange={(open) => !open && closeUpgrade()}>
      <DialogContent className="flex h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none flex-col gap-0 overflow-hidden border-0 bg-[#f7f7f2] p-0 text-[#10231d] sm:h-[90dvh] sm:w-[90vw]" showCloseButton>
        <header className="shrink-0 border-b border-[#d8dbd4] px-6 py-5 sm:px-8">
          <div className="grid gap-5 lg:grid-cols-[1fr_30rem] lg:items-end">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-[#15513f]"><LockKeyhole className="h-3.5 w-3.5" />{exploring ? "Start your trial" : "Plan upgrade required"}</span>
              <DialogTitle className="mt-2 pr-10 text-3xl font-bold leading-[1.05] tracking-[-0.035em] text-[#10231d] sm:text-4xl">{exploring ? `Start your trial to use ${requestedLabel}` : `Upgrade to use ${requestedLabel}`}</DialogTitle>
              <DialogDescription className="mt-3 max-w-2xl text-sm leading-6 text-[#52635d]">{exploring ? "Verify ₹2 through Razorpay. The full amount is refunded after confirmation, and your trial starts immediately." : "Checkout once to unlock this and everything else in your plan."}</DialogDescription>
            </div>
            {!exploring && <div className="flex gap-2">
              <div className="flex flex-1 rounded-xl bg-[#0b3429] p-1.5" role="tablist" aria-label="Billing interval">
                {(["monthly", "annual"] as const).map((value) => <button key={value} type="button" role="tab" aria-selected={interval === value} disabled={razorpayIntervalLocked} onClick={() => setInterval(value)} className={`min-h-12 flex-1 rounded-lg px-4 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${interval === value ? "bg-[#fffef8] text-[#10231d]" : "text-[#c7ddd3] hover:bg-white/10"}`}>{value === "monthly" ? "Monthly" : "Yearly · 2 months free"}</button>)}
              </div>
              <button type="button" onClick={() => { closeUpgrade(); window.location.assign("/pricing#compare"); }} className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl border border-[#d8dbd4] bg-[#fffef8] px-4 text-sm font-bold text-[#15513f] transition-colors hover:bg-[#eaf0e7]"><LayoutList className="h-4 w-4" />Compare plans</button>
            </div>}
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {exploring ? <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 rounded-xl bg-[#0b3429] p-7 text-[#f4f2ea] sm:p-10"><div><p className="text-xs font-bold text-[#a8d9bf]">Refundable verification</p><h3 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-white">Unlock your real workspace</h3><p className="mt-3 text-sm leading-6 text-[#c7ddd3]">Your account and settings are already saved. Verify ₹2 with any available Razorpay payment method to start your {context?.plan === "agency" ? "7-day Agency" : "15-day Pro"} trial.</p></div><ul className="grid gap-3 text-sm text-[#e2eee8]"><li>✓ Full ₹2 refund requested after payment confirmation</li><li>✓ Refund timing depends on your bank or payment provider</li><li>✓ No automatic subscription starts from this verification</li><li>✓ Your current workflow stays ready after activation</li></ul><Button className="min-h-12 bg-[#d8f06f] text-[#031713] hover:bg-[#e7f78f]" disabled={Boolean(submittingPlan)} isLoading={Boolean(submittingPlan)} onClick={() => checkout("pro")}>{submittingPlan ? "Opening secure checkout…" : "Verify ₹2 and start trial"}</Button>{error && <p className="text-sm font-semibold text-[#ffb4b4]" role="alert">{error}</p>}{message && <p className="text-sm font-semibold text-[#d8f06f]" role="status">{message}</p>}</section> : comparing ? <div className="overflow-x-auto rounded-xl border border-[#315248] bg-[#0b3429] text-[#f4f2ea]"><div className="min-w-[58rem] p-6 sm:p-8"><div className="mb-6"><h3 className="text-xl font-bold tracking-[-0.025em] text-white">Everything in every plan</h3><p className="mt-1 text-sm text-[#c7ddd3]">Compare limits, client operations, every automation, reporting, and support before checkout.</p></div><div className="grid grid-cols-[1.65fr_repeat(4,minmax(9rem,1fr))] border-b border-[#315248] pb-5"><span className="text-xs font-bold text-[#a8d9bf]">Feature</span>{(["basic", "operational", "pro", "founder"] as const).map((planId) => <div key={planId} className="px-3 text-center"><strong className="block text-sm text-white">{checkoutPlans[planId].label}</strong><span className="mt-1 block text-xs text-[#a8d9bf]">{country ? planId === "founder" ? `${formatPlanPrice(planPrice(planId, country), country)} once` : `${formatPlanPrice(interval === "annual" ? planPrice(planId, country, interval) / 12 : planPrice(planId, country), country, country === "IN" ? 0 : 2)} / month` : "—"}</span></div>)}</div>{planComparisonSections.map((section) => <section key={section.title} className="border-b border-[#315248] py-5 last:border-0"><h4 className="mb-2 text-sm font-bold text-[#d8f06f]">{section.title}</h4>{section.rows.map((row) => <div key={row[0]} className="grid grid-cols-[1.65fr_repeat(4,minmax(9rem,1fr))] border-t border-[#315248]/70 py-3 text-xs leading-5"><span className="pr-5 font-semibold text-[#e2eee8]">{row[0]}</span>{row.slice(1).map((value, index) => <span key={index} className={`px-3 text-center ${value === "—" ? "text-[#719187]" : "text-[#e2eee8]"}`}>{value}</span>)}</div>)}</section>)}<div className="grid grid-cols-[1.65fr_repeat(4,minmax(9rem,1fr))] pt-5"><span className="text-xs text-[#a8d9bf]">Secure checkout opens in one step.</span>{(["basic", "operational", "pro", "founder"] as const).map((planId) => { const isEligible = availablePlans.includes(planId as (typeof availablePlans)[number]) || (planId === "founder" && planRank[context?.plan ?? "basic"] < planRank.founder && !["active", "past_due"].includes(context?.status ?? "")); return <div key={planId} className="px-3"><Button className="w-full bg-[#d8f06f] text-[#031713] hover:bg-[#e7f78f]" disabled={!country || !isEligible || Boolean(submittingPlan)} isLoading={submittingPlan === planId} onClick={() => checkout(planId)}>{submittingPlan !== planId && <CreditCard className="h-4 w-4" />}{isEligible ? "Checkout" : "Not available"}</Button></div>; })}</div></div></div> : <><div className="grid gap-5 lg:grid-cols-[0.8fr_1.55fr]">
            <aside className="space-y-4">
              <div className="overflow-hidden rounded-xl border border-[#d8dbd4] bg-[#fffef8]">
                <div className="border-b border-[#d8dbd4] px-5 py-4"><h3 className="text-sm font-bold">Plans for solo work</h3><p className="mt-1 text-xs text-[#52635d]">Checkout a plan to unlock {requestedLabel}.</p></div>
                <div className="divide-y divide-[#d8dbd4]">
                  {availablePlans.map((planId) => {
                    const details = checkoutPlans[planId];
                    const total = country ? planPrice(planId, country, interval) : 0;
                    const monthly = interval === "annual" ? total / 12 : total;
                    return <button key={planId} type="button" onClick={() => setPlan(planId)} aria-pressed={plan === planId} className={`flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition-colors ${plan === planId ? "bg-[#eaf0e7]" : "hover:bg-[#f3f5f0]"}`}><span><span className="flex items-center gap-2 text-base font-bold">{details.label}{planId === "operational" && <span className="rounded bg-[#15513f] px-1.5 py-0.5 text-[10px] font-bold text-white">Popular</span>}</span><span className="mt-1 block text-xs leading-5 text-[#52635d]">{details.summary}</span></span><span className="shrink-0 text-right"><span className="block font-mono text-lg font-bold">{country ? formatPlanPrice(monthly, country, country === "IN" ? 0 : 2) : "—"}</span><span className="text-xs text-[#52635d]">per month</span></span></button>;
                  })}
                </div>
              </div>
              {planRank[context?.plan ?? "basic"] < planRank.founder && !["active", "past_due"].includes(context?.status ?? "") && <button type="button" onClick={() => setPlan("founder")} aria-pressed={plan === "founder"} className={`w-full rounded-xl border p-5 text-left transition-colors ${plan === "founder" ? "border-[#15513f] bg-[#eaf0e7]" : "border-[#d8dbd4] bg-[#fffef8] hover:bg-[#f3f5f0]"}`}><span className="text-xs font-semibold text-[#15513f]">Founder Edition · Only 7 left</span><span className="mt-1 block text-base font-bold">Pro for life</span><span className="mt-1 block text-xs leading-5 text-[#52635d]">{country !== "IN" && <><s>{formatPlanPrice(originalPlanPrice("founder", country ?? "US") ?? 0, country ?? "US")}</s> · </>}One payment of {country ? formatPlanPrice(planPrice("founder", country), country) : "—"}. No renewal.</span></button>}
              <p className="flex items-center gap-2 px-1 text-xs text-[#52635d]"><ShieldCheck className="h-4 w-4 text-[#15513f]" />{country ? country === "IN" ? "Secure checkout with Razorpay" : "Secure checkout with Dodo Payments · taxes included" : "Detecting secure checkout…"}</p>
            </aside>

            <article className="flex min-h-[34rem] flex-col rounded-xl bg-[#0b3429] p-6 text-[#f4f2ea] sm:p-8" aria-live="polite">
              <div className="flex flex-col gap-5 border-b border-[#315248] pb-6 sm:flex-row sm:items-start sm:justify-between">
                <div><p className="text-xs font-semibold text-[#a8d9bf]">{plan === "founder" ? "Lifetime access" : "Selected plan"}</p><h3 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-white">{checkoutPlans[plan].label}</h3><p className="mt-2 max-w-xl text-sm leading-6 text-[#c7ddd3]">{checkoutPlans[plan].summary}</p></div>
                <div className="shrink-0 sm:text-right"><p className="font-mono text-3xl font-bold text-white">{country ? formatPlanPrice(interval === "annual" && plan !== "founder" ? planPrice(plan, country, interval) / 12 : planPrice(plan, country), country, country === "IN" ? 0 : 2) : "—"}</p><p className="mt-1 text-xs text-[#a8d9bf]">{plan === "founder" ? "one time" : "per month"}</p></div>
              </div>
              <div className="py-7"><h4 className="text-sm font-bold text-white">Everything included</h4><ul className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">{checkoutPlans[plan].features.map((feature) => <li key={feature} className="flex gap-3 text-sm leading-5 text-[#e2eee8]"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#d8f06f] text-[#031713]"><Check className="h-3 w-3" /></span>{feature}</li>)}</ul></div>
              <div className="mt-auto flex flex-col gap-4 border-t border-[#315248] pt-6 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-bold text-white">{country ? plan === "founder" ? `${formatPlanPrice(planPrice(plan, country), country)} once` : interval === "annual" ? `${formatPlanPrice(planPrice(plan, country, interval), country)} per year` : `${formatPlanPrice(planPrice(plan, country), country)} per month` : "Detecting price…"}</p><p className="mt-1 text-xs text-[#a8d9bf]">{plan === "founder" ? "Lifetime access for one solo workspace." : interval === "annual" ? "Two months free, billed once yearly." : "Change or cancel from your account."}</p></div><Button className="shrink-0 bg-[#d8f06f] text-[#031713] hover:bg-[#e7f78f]" disabled={!country || Boolean(submittingPlan)} isLoading={submittingPlan === plan} onClick={() => checkout(plan)}>{submittingPlan !== plan && <CreditCard className="h-4 w-4" />}Checkout {checkoutPlans[plan].label}{submittingPlan !== plan && <ArrowRight className="h-4 w-4" />}</Button></div>
              {error && <p className="mt-4 text-sm font-semibold text-[#ffb4b4]" role="alert">{error}</p>}{message && <p className="mt-4 text-sm font-semibold text-[#d8f06f]" role="status">{message}</p>}
            </article>
          </div>
          {!availablePlans.length && <p className="mt-5 rounded-xl bg-[#fffef8] p-5 text-sm text-[#52635d]">Your current plan already includes this feature. Refresh billing if access has not updated.</p>}</>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
