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
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void };
  }
}

type RazorpayTestOrder = { order_id: string; amount: number; currency: string; keyId: string };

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
  onRazorpayError?: (message: string) => void;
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
  let completed = false;
  const checkout = new Razorpay({
    key: result.checkout.keyId,
    ...(result.checkout.subscriptionId ? { subscription_id: result.checkout.subscriptionId } : {}),
    ...(result.checkout.orderId ? { order_id: result.checkout.orderId, amount: result.checkout.amount, currency: result.checkout.currency } : {}),
    name: result.checkout.name,
    description: options.plan === "founder" ? "Founder Edition · lifetime" : `${checkoutPlans[options.plan].label} · ${options.interval}`,
    prefill: { email: options.email ?? undefined },
    theme: { color: "#15513f" },
    modal: { ondismiss: () => { if (!completed) options.onRazorpayError?.("Checkout cancelled."); } },
    handler: async (response: RazorpayResponse) => {
      try {
        await apiPost("/v1/billing/verify-razorpay", response, options.token);
        completed = true;
        await options.onRazorpaySuccess?.();
      } catch (error) {
        options.onRazorpayError?.(error instanceof Error ? error.message : "Could not verify the payment.");
      }
    }
  });
  checkout.on("payment.failed", (response) => options.onRazorpayError?.(response.error?.description ?? "Payment failed."));
  checkout.open();
}

export async function launchRazorpayTestCheckout(options: {
  token: string;
  onSuccess: () => void;
  onError: (message: string) => void;
  onDismiss: () => void;
}) {
  const order = await apiPost<RazorpayTestOrder>("/v1/billing/razorpay-test-order", { amount: 100, currency: "INR" }, options.token);
  await loadRazorpay();
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new Error("Could not open Razorpay checkout.");
  const checkout = new Razorpay({
    key: order.keyId,
    order_id: order.order_id,
    amount: order.amount,
    currency: order.currency,
    name: "Centralee",
    description: "Razorpay test payment · ₹1",
    theme: { color: "#15513f" },
    modal: { ondismiss: options.onDismiss },
    handler: async (response: RazorpayResponse) => {
      try {
        await apiPost("/v1/billing/razorpay-test-order/verify", response, options.token);
        options.onSuccess();
      } catch (error) {
        options.onError(error instanceof Error ? error.message : "Could not verify the test payment.");
      }
    }
  });
  checkout.on("payment.failed", (response) => options.onError(response.error?.description ?? "Payment failed."));
  checkout.open();
}
