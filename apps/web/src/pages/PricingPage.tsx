import { useEffect, useState } from "react";
import { Check, CreditCard, ArrowLeft } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { useBilling } from "../billing/BillingProvider";
import { checkoutPlans, formatPlanPrice, paidPlanIds, planPrice, type CheckoutPlanId } from "../billing/pricing";
import { apiPost } from "../lib/apiClient";
import { Button } from "../components/ui/button";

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
  const effectiveMonthlyPrice = interval === "annual" ? price / 12 : price;

  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? "http://localhost:8787" : "https://apifreelancer.centralee.com");
    fetch(`${apiBase}/v1/public/billing/pricing-context`)
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((value: { country?: string }) => value.country?.length === 2 && setCountry(value.country))
      .catch(() => undefined);
  }, []);

  async function startCheckout() {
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
    <main className="min-h-screen bg-background px-4 py-8 sm:px-6 lg:py-12">
      <div className="mx-auto max-w-7xl">
        <div className="flex items-center justify-between gap-4">
          <Link to={token ? "/settings/account" : "/login"} className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />{token ? "Back to account" : "Log in"}</Link>
          <p className="text-xs text-muted-foreground">Prices shown in {country === "IN" ? "INR" : "USD"}</p>
        </div>

        <header className="mt-12 max-w-3xl">
          <p className="text-sm font-semibold text-primary">Centralee plans</p>
          <h1 className="mt-3 text-3xl font-bold tracking-[-0.035em] text-foreground sm:text-5xl">Choose the operating system your work needs.</h1>
          <p className="mt-4 text-base leading-7 text-muted-foreground">Every plan keeps your client work connected. Upgrade for the capacity, automation, and polish that match the way you run your business.</p>
        </header>

        <div className="mt-10 max-w-xl rounded-xl border border-[#315248] bg-[#0b3429] p-1.5" role="tablist" aria-label="Billing interval">
          {(["monthly", "annual"] as const).map((value) => (
            <button key={value} type="button" role="tab" aria-selected={interval === value} onClick={() => setInterval(value)} className={`w-1/2 rounded-lg px-4 py-3 text-sm font-bold transition-colors ${interval === value ? "bg-[#10231d] text-white" : "text-[#d3e5dc] hover:bg-white/10"}`}>
              {value === "monthly" ? "Monthly" : "Yearly · 2 months free"}
            </button>
          ))}
        </div>

        <section className="mt-8 grid gap-5 lg:grid-cols-3" aria-label="Paid plans">
          {paidPlanIds.map((planId) => {
            const details = checkoutPlans[planId];
            const selected = plan === planId;
            const current = billingCtx?.plan === planId && activeBilling;
            return (
              <article key={planId} className={`flex flex-col rounded-xl border bg-card p-6 ${selected ? "border-primary ring-2 ring-primary/15" : "border-border"}`}>
                <div className="flex items-start justify-between gap-4">
                  <div><h2 className="text-xl font-bold text-foreground">{details.label}</h2><p className="mt-1 text-sm text-muted-foreground">{details.summary}</p></div>
                  {planId === "operational" && <span className="rounded-md bg-primary px-2 py-1 text-xs font-bold text-primary-foreground">Popular</span>}
                </div>
                <p className="mt-7 font-mono text-3xl font-bold tracking-tight text-foreground">{formatPlanPrice(interval === "annual" ? planPrice(planId, country, "annual") / 12 : planPrice(planId, country), country, country === "IN" ? 0 : 2)}<span className="ml-1 font-sans text-sm font-medium text-muted-foreground">/ month</span></p>
                {interval === "annual" && <p className="mt-1 text-xs font-medium text-primary">{formatPlanPrice(planPrice(planId, country, "annual"), country)} billed yearly · 2 months free</p>}
                <ul className="mt-6 space-y-3 border-t border-border/70 pt-5 text-sm text-foreground">
                  {details.features.map((feature) => <li key={feature} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{feature}</li>)}
                </ul>
                <Button type="button" className="mt-7 w-full" variant={selected ? "default" : "outline"} onClick={() => setPlan(planId)} disabled={current}>{current ? "Your current plan" : selected ? "Selected" : `Choose ${details.label}`}</Button>
              </article>
            );
          })}
        </section>

        <section className={`mt-6 rounded-xl border p-6 sm:flex sm:items-center sm:justify-between sm:gap-8 ${plan === "founder" ? "border-primary bg-primary/[0.06]" : "border-border bg-card"}`}>
          <div>
            <p className="text-sm font-semibold text-primary">Founder Edition</p>
            <h2 className="mt-1 text-xl font-bold text-foreground">Everything in Pro. One payment. Lifetime access.</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{checkoutPlans.founder.features.join(" · ")}</p>
          </div>
          <Button type="button" className="mt-5 shrink-0 sm:mt-0" variant={plan === "founder" ? "default" : "outline"} onClick={() => setPlan("founder")}>{plan === "founder" ? "Founder selected" : `Choose Founder · ${formatPlanPrice(planPrice("founder", country), country)}`}</Button>
        </section>

        <section className="mt-10 rounded-xl border border-border bg-card p-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6" aria-live="polite">
          <div>
            <p className="text-sm font-bold text-foreground">{checkoutPlans[plan].label} · {plan === "founder" ? `${formatPlanPrice(price, country)} once` : `${formatPlanPrice(effectiveMonthlyPrice, country, country === "IN" ? 0 : 2)} per month`}</p>
            <p className="mt-1 text-sm text-muted-foreground">{plan === "founder" ? "No renewal. One lifetime workspace." : interval === "annual" ? `${formatPlanPrice(price, country)} billed yearly · 2 months free.` : "Billed monthly. Switch to yearly to get two months free."}</p>
          </div>
          {token ? <Button type="button" className="mt-5 sm:mt-0" disabled={isSubmitting || country === "OTHER" || (activeBilling && billingCtx?.plan === plan)} onClick={startCheckout} isLoading={isSubmitting}>{!isSubmitting && <CreditCard className="h-4 w-4" />}{activeBilling && plan !== "founder" ? "Change plan" : "Continue to secure checkout"}</Button> : <Button asChild className="mt-5 sm:mt-0"><Link to={`/signup?plan=${plan}`}>Create a workspace to continue</Link></Button>}
        </section>
        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
        {message && <p className="mt-4 text-sm text-emerald-700">{message}</p>}
      </div>
    </main>
  );
}
