import type { CheckoutPlanId } from "./pricing";
import { checkoutPlans } from "./pricing";
import { apiPost } from "../lib/apiClient";

type CheckoutResult =
  | { provider: "dodo"; checkoutUrl: string }
  | { provider: "razorpay"; checkout: { keyId: string; name: string; subscriptionId?: string; orderId?: string; amount?: number; currency?: string } };

type RazorpayResponse = {
  razorpay_payment_id: string;
  razorpay_subscription_id?: string;
  razorpay_order_id?: string;
  razorpay_signature: string;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

async function loadRazorpay() {
  if (window.Razorpay) return;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Razorpay checkout."));
    document.head.appendChild(script);
  });
}

export async function launchCheckout(options: {
  token: string;
  email?: string | null;
  country: string;
  plan: CheckoutPlanId;
  interval: "monthly" | "annual";
  onRazorpaySuccess?: () => void | Promise<void>;
}) {
  const result = await apiPost<CheckoutResult>("/v1/billing/checkout", {
    billingCountry: options.country,
    plan: options.plan,
    interval: options.interval
  }, options.token);

  if (result.provider === "dodo") {
    window.location.assign(result.checkoutUrl);
    return;
  }

  await loadRazorpay();
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new Error("Could not open Razorpay checkout.");
  new Razorpay({
    key: result.checkout.keyId,
    ...(result.checkout.subscriptionId ? { subscription_id: result.checkout.subscriptionId } : {}),
    ...(result.checkout.orderId ? { order_id: result.checkout.orderId, amount: result.checkout.amount, currency: result.checkout.currency } : {}),
    name: result.checkout.name,
    description: options.plan === "founder" ? "Founder Edition · lifetime" : `${checkoutPlans[options.plan].label} · ${options.interval}`,
    prefill: { email: options.email ?? undefined },
    theme: { color: "#15513f" },
    handler: async (response: RazorpayResponse) => {
      await apiPost("/v1/billing/verify-razorpay", response, options.token);
      await options.onRazorpaySuccess?.();
    }
  }).open();
}
