import { useEffect, useState } from "react";
import { Check, CreditCard, ArrowLeft } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { useBilling } from "../billing/BillingProvider";
import { checkoutPlans, formatPlanPrice, originalPlanPrice, paidPlanIds, planDiscountPercent, planPrice, type CheckoutPlanId } from "../billing/pricing";
import { apiPost } from "../lib/apiClient";
import { Button } from "../components/ui/button";
import type { PlanEntitlements } from "@centralee/shared";
import { FEATURE_LABELS, featureLabel } from "../billing/entitlementUi";

const checkoutEnabled = false;

function requestedPlan(value: string | null): CheckoutPlanId {
  return value && value in checkoutPlans ? value as CheckoutPlanId : "operational";
}

export function PricingPage() {
  const [searchParams] = useSearchParams();
  const { token, firebaseUser, session } = useAuth();
  const { context: billingCtx, refreshBilling } = useBilling();
  const [country, setCountry] = useState("IN");
  const [plan, setPlan] = useState<CheckoutPlanId>(() => requestedPlan(searchParams.get("plan")));
  const [interval, setInterval] = useState<"monthly" | "annual">("monthly");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const activeBilling = Boolean(billingCtx && ["active", "past_due"].includes(billingCtx.status));
  const price = planPrice(plan, country, interval);
  const effectiveMonthlyPrice = interval === "annual" && plan !== "founder" ? price / 12 : price;
  const selectedPlan = checkoutPlans[plan];
  const originalPrice = originalPlanPrice(plan, country, interval);
  const discountPercent = planDiscountPercent(plan, country, interval);
  const requestedFeature = searchParams.get("feature");
  const requestedFeatureLabel = requestedFeature && requestedFeature in FEATURE_LABELS
    ? featureLabel(requestedFeature as keyof PlanEntitlements)
    : null;

  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? "http://localhost:8787" : "https://apifreelancer.centralee.com");
    fetch(`${apiBase}/v1/public/billing/pricing-context`)
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((value: { country?: string }) => value.country?.length === 2 && setCountry(value.country))
      .catch(() => undefined);
  }, []);

  async function startCheckout() {
    if (!checkoutEnabled) {
      setMessage("Checkout is not available yet.");
      return;
    }
    if (!token || country === "OTHER") return;
    setError("");
    setMessage("");
    setIsSubmitting(true);
    try {
      if (activeBilling && plan !== "founder") {
        const result = await apiPost<{ scheduled: boolean }>("/v1/billing/change-plan", { plan, interval }, token);
        setMessage(result.scheduled ? "Your plan change is scheduled for the next billing cycle." : "Your upgrade is processing. Access updates after provider confirmation.");
        refreshBilling();
        return;
      }
      const result = await apiPost<
        | { provider: "dodo"; checkoutUrl: string }
        | { provider: "razorpay"; checkout: { keyId: string; name: string; subscriptionId?: string; orderId?: string; amount?: number; currency?: string } }
      >("/v1/billing/checkout", { billingCountry: country, plan, interval }, token);
      if (result.provider === "dodo") {
        window.location.assign(result.checkoutUrl);
        return;
      }
      if (!(window as any).Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve();
          script.onerror = () => reject(new Error("Could not load Razorpay checkout."));
          document.head.appendChild(script);
        });
      }
      new (window as any).Razorpay({
        key: result.checkout.keyId,
        ...(result.checkout.subscriptionId ? { subscription_id: result.checkout.subscriptionId } : {}),
        ...(result.checkout.orderId ? { order_id: result.checkout.orderId, amount: result.checkout.amount, currency: result.checkout.currency } : {}),
        name: result.checkout.name,
        description: plan === "founder" ? "Founders Edition · lifetime" : `${checkoutPlans[plan].label} · ${interval}`,
        prefill: { email: firebaseUser?.email ?? session?.user?.email },
        theme: { color: "#15513f" },
        handler: () => setMessage("Payment received. Your subscription will activate after verification.")
      }).open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not continue to checkout.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-background px-4 py-6 sm:px-6 lg:py-10">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between gap-4">
          <Link to={token ? "/settings/account" : "/login"} className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />{token ? "Back to account" : "Log in"}</Link>
          <p className="text-xs text-muted-foreground">Prices shown in {country === "IN" ? "INR" : "USD"}{country !== "IN" && " · Taxes included"}</p>
        </div>

        {requestedFeatureLabel ? <div className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-primary/25 bg-primary/[0.06] px-4 py-3 text-sm"><span><strong className="text-foreground">You’re upgrading for {requestedFeatureLabel}.</strong> <span className="text-muted-foreground">The matching plan is already selected.</span></span><Check className="h-4 w-4 shrink-0 text-primary" /></div> : null}

        <header className="mt-8 grid gap-7 border-b border-border pb-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold text-primary">Centralee plans</p>
            <h1 className="mt-3 text-3xl font-bold leading-[1.04] tracking-[-0.035em] text-foreground sm:text-5xl">Choose how far Centralee runs your business.</h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">Start with the connected core. Add capacity, automations, and client-facing polish as your operation grows.</p>
          </div>
          <div className="w-full rounded-xl bg-[#0b3429] p-1.5 sm:w-[25rem]" role="tablist" aria-label="Billing interval">
            {(["monthly", "annual"] as const).map((value) => (
              <button key={value} type="button" role="tab" aria-selected={interval === value} onClick={() => setInterval(value)} className={`w-1/2 rounded-lg px-4 py-3 text-sm font-bold transition-colors ${interval === value ? "bg-[#fffef8] text-[#10231d]" : "text-[#c7ddd3] hover:bg-white/10"}`}>
                {value === "monthly" ? "Monthly" : "Yearly · 17% off"}
              </button>
            ))}
          </div>
        </header>

        <section className="mt-8 grid gap-5 lg:grid-cols-[0.8fr_1.55fr]" aria-label="Choose a plan">
          <aside className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="border-b border-border px-5 py-4"><h2 className="text-sm font-bold text-foreground">Plans for solo work</h2><p className="mt-1 text-xs text-muted-foreground">Select a plan to see every included feature.</p></div>
              <div className="divide-y divide-border">
                {paidPlanIds.map((planId) => {
                  const details = checkoutPlans[planId];
                  const selected = plan === planId;
                  const current = billingCtx?.plan === planId && activeBilling;
                  const total = planPrice(planId, country, interval);
                  const monthly = interval === "annual" ? total / 12 : total;
                  const discount = planDiscountPercent(planId, country, interval);
                  return (
                    <button key={planId} type="button" onClick={() => setPlan(planId)} aria-pressed={selected} className={`group flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${selected ? "bg-primary/[0.07]" : "hover:bg-muted/45"}`}>
                      <span>
                        <span className="flex items-center gap-2 text-base font-bold text-foreground">{details.label}{planId === "operational" && <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">Popular</span>}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">{details.summary}</span>
                        {current && <span className="mt-1 block text-xs font-semibold text-primary">Current plan</span>}
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block font-mono text-lg font-bold text-foreground">{formatPlanPrice(monthly, country, country === "IN" ? 0 : 2)}</span>
                        <span className="text-xs text-muted-foreground">per month</span>
                        {discount > 0 && <span className="mt-1 block text-xs font-semibold text-primary">{discount}% off yearly</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button type="button" onClick={() => setPlan("founder")} aria-pressed={plan === "founder"} className={`w-full rounded-xl border p-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${plan === "founder" ? "border-primary bg-primary/[0.07]" : "border-border bg-card hover:bg-muted/45"}`}>
              <span className="text-xs font-semibold text-primary">Founder Edition</span>
              <span className="mt-1 block text-base font-bold text-foreground">Pro for life</span>
              <span className="mt-1 block text-xs leading-5 text-muted-foreground">{country !== "IN" && <><s>{formatPlanPrice(originalPlanPrice("founder", country) ?? 0, country)}</s> · </>}One payment of {formatPlanPrice(planPrice("founder", country), country)}{country !== "IN" && " · 60% off"}. No renewal.</span>
            </button>
          </aside>

          <article className="flex min-h-[36rem] flex-col rounded-xl bg-[#0b3429] p-6 text-[#f4f2ea] sm:p-8" aria-live="polite">
            <div className="flex flex-col gap-6 border-b border-[#315248] pb-7 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-semibold text-[#a8d9bf]">{plan === "founder" ? "Lifetime access" : "Selected plan"}</p>
                <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-white">{selectedPlan.label}</h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-[#c7ddd3]">{selectedPlan.summary}</p>
              </div>
              <div className="shrink-0 sm:text-right">
                <p className="font-mono text-3xl font-bold text-white">{formatPlanPrice(effectiveMonthlyPrice, country, country === "IN" ? 0 : 2)}</p>
                <p className="mt-1 text-xs text-[#a8d9bf]">{plan === "founder" ? "one time" : "per month"}</p>
                {discountPercent > 0 && originalPrice && <p className="mt-2 text-xs font-semibold text-[#d8f06f]"><s>{formatPlanPrice(originalPrice, country)}</s> · {formatPlanPrice(price, country)} now · {discountPercent}% off</p>}
              </div>
            </div>

            <div className="py-7">
              <h3 className="text-sm font-bold text-white">Everything included</h3>
              <ul className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                {selectedPlan.features.map((feature) => <li key={feature} className="flex gap-3 text-sm leading-5 text-[#e2eee8]"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#d8f06f] text-[#031713]"><Check className="h-3 w-3" /></span>{feature}</li>)}
              </ul>
            </div>

            <div className="mt-auto flex flex-col gap-4 border-t border-[#315248] pt-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-white">{plan === "founder" ? `${formatPlanPrice(price, country)} once` : interval === "annual" ? `${formatPlanPrice(price, country)} per year` : `${formatPlanPrice(price, country)} per month`}</p>
                <p className="mt-1 text-xs text-[#a8d9bf]">{plan === "founder" ? "Lifetime access for one solo workspace." : interval === "annual" ? "Two months free, billed once yearly." : "Change or cancel from your account."}{country !== "IN" && " Taxes included."}</p>
              </div>
              {token ? <Button type="button" className="shrink-0" disabled={!checkoutEnabled || isSubmitting || country === "OTHER" || (activeBilling && billingCtx?.plan === plan)} onClick={startCheckout} isLoading={isSubmitting}>{!isSubmitting && <CreditCard className="h-4 w-4" />}{checkoutEnabled ? activeBilling && plan !== "founder" ? "Change plan" : plan === "founder" ? "Choose Founder" : `Choose ${selectedPlan.label}` : "Checkout coming soon"}</Button> : <Button asChild className="shrink-0"><Link to={`/signup?plan=${plan}`}>Create a workspace</Link></Button>}
            </div>
            {error && <p className="mt-4 text-sm text-[#ffb4b4]">{error}</p>}
            {message && <p className="mt-4 text-sm text-[#d8f06f]">{message}</p>}
          </article>
        </section>
      </div>
    </main>
  );
}
