import { useEffect, useState } from "react";
import { ArrowLeft, Check, CreditCard, ShieldCheck } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { useBilling } from "../billing/BillingProvider";
import { launchCheckout, launchRazorpayLiveSmokeCheckout } from "../billing/checkout";
import { checkoutPlans, formatPlanPrice, originalPlanPrice, paidPlanIds, planComparisonSections, planPrice, type CheckoutPlanId } from "../billing/pricing";
import { apiPost } from "../lib/apiClient";
import { Button } from "../components/ui/button";

function requestedPlan(value: string | null): CheckoutPlanId {
  return value && value in checkoutPlans ? value as CheckoutPlanId : "operational";
}

export function PricingPage() {
  const [searchParams] = useSearchParams();
  const { hash } = useLocation();
  const { token, firebaseUser, session } = useAuth();
  const { context: billing, refreshBilling } = useBilling();
  const [country, setCountry] = useState("IN");
  const [interval, setInterval] = useState<"monthly" | "annual">(() => searchParams.get("interval") === "monthly" ? "monthly" : "annual");
  const [plan, setPlan] = useState<CheckoutPlanId>(() => requestedPlan(searchParams.get("plan")));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [smokeSubmitting, setSmokeSubmitting] = useState(false);
  const [smokeMessage, setSmokeMessage] = useState("");
  const [smokeError, setSmokeError] = useState("");
  const activeBilling = Boolean(billing && ["active", "past_due"].includes(billing.status));
  const razorpayIntervalLocked = activeBilling && billing?.provider === "razorpay";
  const showRazorpaySmokeTest = searchParams.get("razorpay-smoke") === "1";

  useEffect(() => {
    const base = import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? "http://localhost:8787" : "https://apifreelancer.centralee.com");
    fetch(`${base}/v1/public/billing/pricing-context`).then((response) => response.ok ? response.json() : null).then((data: { country?: string } | null) => {
      if (data?.country?.length === 2) setCountry(data.country);
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (hash !== "#compare") return;
    requestAnimationFrame(() => document.getElementById("compare")?.scrollIntoView({ block: "start" }));
  }, [hash]);

  useEffect(() => {
    if (billing?.provider === "razorpay" && (billing.interval === "monthly" || billing.interval === "annual")) setInterval(billing.interval);
  }, [billing?.provider, billing?.interval]);

  async function checkout(nextPlan: CheckoutPlanId) {
    if (!token) { window.location.assign(`/signup?plan=${nextPlan}`); return; }
    setError(""); setMessage(""); setSubmitting(true);
    try {
      if (activeBilling && billing?.plan === "founder") {
        setError("Founder Edition already gives this workspace lifetime Pro access.");
        return;
      }
      if (activeBilling && nextPlan === "founder") {
        setError("Founder Edition is not available while another subscription is active.");
        return;
      }
      if (activeBilling && nextPlan !== "founder") {
        const result = await apiPost<{ scheduled: boolean }>("/v1/billing/change-plan", { plan: nextPlan, interval }, token);
        setMessage(result.scheduled ? "Your plan change is scheduled for the next billing cycle." : "Your plan upgrade is processing now.");
        refreshBilling();
        return;
      }
      await launchCheckout({
        token,
        country,
        plan: nextPlan,
        interval,
        email: firebaseUser?.email ?? session?.user?.email,
        onRazorpaySuccess: () => { setMessage("Payment verified. Your plan is being activated."); refreshBilling(); },
        onRazorpayError: setError
      });
    } catch (err) { setError(err instanceof Error ? err.message : "Could not open checkout."); } finally { setSubmitting(false); }
  }

  async function runRazorpaySmokeTest() {
    if (!token) { window.location.assign("/login"); return; }
    setSmokeError(""); setSmokeMessage(""); setSmokeSubmitting(true);
    try {
      await launchRazorpayLiveSmokeCheckout({
        token,
        email: firebaseUser?.email ?? session?.user?.email,
        onSuccess: (result) => {
          setSmokeMessage(result.cancellationScheduled
            ? "Razorpay subscription verified. Its next renewal is scheduled for cancellation."
            : "Razorpay subscription verified, but cancel it manually in the Razorpay dashboard.");
          setSmokeSubmitting(false);
        },
        onError: (nextError) => { setSmokeError(nextError); setSmokeSubmitting(false); },
        onDismiss: () => setSmokeSubmitting(false)
      });
    } catch (err) {
      setSmokeError(err instanceof Error ? err.message : "Could not open the Razorpay smoke test.");
      setSmokeSubmitting(false);
    }
  }

  const selected = checkoutPlans[plan];
  const total = planPrice(plan, country, interval);
  const monthly = interval === "annual" && plan !== "founder" ? total / 12 : total;

  return <main className="min-h-screen bg-background px-4 py-6 sm:px-6 lg:py-10"><div className="mx-auto max-w-6xl">
    <div className="flex items-center justify-between gap-4"><Link to={token ? "/settings/account" : "/"} className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Back</Link><span className="inline-flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 text-primary" />{country === "IN" ? "Secure checkout with Razorpay" : "Secure checkout with Dodo Payments · taxes included"}</span></div>
    <header className="mt-8 grid gap-7 border-b border-border pb-8 lg:grid-cols-[1fr_auto] lg:items-end"><div className="max-w-3xl"><p className="text-sm font-semibold text-primary">Centralee plans</p><h1 className="mt-3 text-balance text-3xl font-bold leading-[1.04] tracking-[-0.035em] text-foreground sm:text-5xl">One place to run every part of your client work.</h1><p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">Start with the connected core, then add client capacity, automations, branding, and support when your operation needs it.</p></div><div className="flex w-full rounded-xl bg-[#0b3429] p-1.5 sm:w-[25rem]">{(["monthly", "annual"] as const).map((value) => <button key={value} type="button" disabled={razorpayIntervalLocked} onClick={() => setInterval(value)} className={`min-h-12 flex-1 rounded-lg px-4 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60 ${interval === value ? "bg-[#fffef8] text-[#10231d]" : "text-[#c7ddd3]"}`}>{value === "monthly" ? "Monthly" : "Yearly · 2 months free"}</button>)}</div></header>
    {showRazorpaySmokeTest && <section className="mt-8 flex flex-col gap-5 rounded-xl border border-amber-300 bg-amber-50 p-5 text-amber-950 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-amber-700">Admin-only temporary plan</p><h2 className="mt-1 text-xl font-bold">Razorpay subscription smoke test · ₹10/year</h2><p className="mt-1 text-sm text-amber-800">Tests the live subscription Checkout and signature path. It grants no Centralee entitlement.</p>{smokeMessage && <p className="mt-3 text-sm font-semibold text-emerald-700" role="status">{smokeMessage}</p>}{smokeError && <p className="mt-3 text-sm font-semibold text-rose-700" role="alert">{smokeError}</p>}</div><Button className="shrink-0" disabled={smokeSubmitting} isLoading={smokeSubmitting} onClick={runRazorpaySmokeTest}>{!smokeSubmitting && <CreditCard className="h-4 w-4" />}Pay ₹10 test subscription</Button></section>}
    <section className="mt-8 grid gap-5 lg:grid-cols-[0.8fr_1.55fr]"><aside className="space-y-4"><div className="overflow-hidden rounded-xl border border-border bg-card"><div className="border-b border-border px-5 py-4"><h2 className="text-sm font-bold">Plans for solo work</h2><p className="mt-1 text-xs text-muted-foreground">Select a plan to see every included capability.</p></div><div className="divide-y divide-border">{paidPlanIds.map((planId) => { const price = planPrice(planId, country, interval); return <button key={planId} type="button" onClick={() => setPlan(planId)} className={`flex w-full items-center justify-between gap-4 px-5 py-5 text-left ${plan === planId ? "bg-primary/[0.07]" : "hover:bg-muted/45"}`}><span><strong className="block text-base">{checkoutPlans[planId].label}</strong><small className="mt-1 block text-xs leading-5 text-muted-foreground">{checkoutPlans[planId].summary}</small></span><span className="text-right"><strong className="block font-mono text-lg">{formatPlanPrice(interval === "annual" ? price / 12 : price, country, country === "IN" ? 0 : 2)}</strong><small className="text-xs text-muted-foreground">per month</small></span></button>; })}</div></div><button type="button" onClick={() => setPlan("founder")} className={`w-full rounded-xl border p-5 text-left ${plan === "founder" ? "border-primary bg-primary/[0.07]" : "border-border bg-card"}`}><span className="text-xs font-semibold text-primary">Founder Edition · Only 7 left</span><strong className="mt-1 block text-base">Pro for life</strong><small className="mt-1 block text-xs text-muted-foreground">{country !== "IN" && <><s>{formatPlanPrice(originalPlanPrice("founder", country) ?? 0, country)}</s> · </>}One payment. No renewal.</small></button></aside>
    <article className="flex min-h-[36rem] flex-col rounded-xl bg-[#0b3429] p-6 text-[#f4f2ea] sm:p-8"><div className="flex items-start justify-between gap-5 border-b border-[#315248] pb-7"><div><p className="text-xs font-semibold text-[#a8d9bf]">{plan === "founder" ? "Lifetime access" : "Selected plan"}</p><h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-white">{selected.label}</h2><p className="mt-2 text-sm leading-6 text-[#c7ddd3]">{selected.summary}</p></div><div className="text-right"><strong className="font-mono text-3xl text-white">{formatPlanPrice(monthly, country, country === "IN" ? 0 : 2)}</strong><small className="mt-1 block text-[#a8d9bf]">{plan === "founder" ? "one time" : "per month"}</small></div></div><div className="py-7"><h3 className="text-sm font-bold">Everything included</h3><ul className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">{selected.features.map((feature) => <li key={feature} className="flex gap-3 text-sm leading-5 text-[#e2eee8]"><span className="mt-0.5 grid h-5 w-5 place-items-center rounded-full bg-[#d8f06f] text-[#031713]"><Check className="h-3 w-3" /></span>{feature}</li>)}</ul></div><div className="mt-auto flex flex-col gap-4 border-t border-[#315248] pt-6 sm:flex-row sm:items-center sm:justify-between"><span className="text-xs text-[#a8d9bf]">{plan === "founder" ? "One-time payment. Lifetime access." : interval === "annual" ? "Two months free, billed yearly. Cancel from your account." : "Billed monthly. Change or cancel from your account."}</span><Button disabled={submitting} isLoading={submitting} onClick={() => checkout(plan)}>{!submitting && <CreditCard className="h-4 w-4" />}Checkout {selected.label}</Button></div>{error && <p className="mt-4 text-sm text-[#ffb4b4]" role="alert">{error}</p>}{message && <p className="mt-4 text-sm text-[#d8f06f]" role="status">{message}</p>}</article></section>
    <section className="mt-16 scroll-mt-8" id="compare"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-primary">Compare plans</p><h2 className="mt-2 text-3xl font-bold tracking-[-0.03em]">Every limit, automation, and capability.</h2></div><a href="#compare" className="text-sm font-bold text-primary">All details below</a></div><div className="mt-6 overflow-x-auto rounded-xl bg-[#0b3429] p-5 text-[#f4f2ea] sm:p-8"><div className="min-w-[58rem]"><div className="grid grid-cols-[1.65fr_repeat(4,minmax(9rem,1fr))] border-b border-[#315248] pb-5"><strong className="text-xs text-[#a8d9bf]">Feature</strong>{(["basic", "operational", "pro", "founder"] as const).map((planId) => <strong key={planId} className="px-3 text-center text-sm">{checkoutPlans[planId].label}</strong>)}</div>{planComparisonSections.map((section) => <div key={section.title} className="border-b border-[#315248] py-5"><h3 className="mb-2 text-sm font-bold text-[#d8f06f]">{section.title}</h3>{section.rows.map((row) => <div key={row[0]} className="grid grid-cols-[1.65fr_repeat(4,minmax(9rem,1fr))] border-t border-[#315248]/70 py-3 text-xs"><strong className="text-[#e2eee8]">{row[0]}</strong>{row.slice(1).map((value, index) => <span key={index} className={`px-3 text-center ${value === "—" ? "text-[#719187]" : "text-[#e2eee8]"}`}>{value}</span>)}</div>)}</div>)}</div></div></section>
  </div></main>;
}
