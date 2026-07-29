import type { CheckoutPlanId } from "./pricing";
import { checkoutPlans } from "./pricing";
import { apiDelete, apiPost } from "../lib/apiClient";

type CheckoutResult =
  | { provider: "dodo"; checkoutUrl: string }
  | { provider: "razorpay"; checkout: { keyId: string; name: string; subscriptionId?: string; orderId?: string; amount?: number; currency?: string } };

type RazorpayResponse = {
  razorpay_payment_id: string;
  razorpay_subscription_id?: string;
  razorpay_order_id?: string;
  razorpay_signature: string;
};

type TrialVerificationResult = {
  provider: "razorpay";
  intentId: string;
  checkout: { keyId: string; orderId: string; amount: number; currency: string; name: string };
  status: string;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void };
  }
}

type RazorpayTestOrder = { order_id: string; amount: number; currency: string; keyId: string };
type RazorpayLiveSmokeSubscription = { subscription_id: string; keyId: string };
export type RazorpayLiveSmokeResult = { verified: true; cancellationScheduled: boolean };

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
    modal: { ondismiss: () => {
      if (!completed) {
        // Fire-and-forget: clear the pending billing record so the user isn't locked
        apiDelete("/v1/billing/checkout", options.token).catch(() => {});
        options.onRazorpayError?.("Checkout cancelled.");
      }
    } },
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

export async function launchActionCheckout(options: {
  token: string;
  result: CheckoutResult;
  email?: string | null;
  onComplete?: () => void | Promise<void>;
  onError?: (message: string) => void;
}) {
  if (options.result.provider === "dodo") {
    window.location.assign(options.result.checkoutUrl);
    return;
  }
  await loadRazorpay();
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new Error("Could not open Razorpay checkout.");
  const checkout = new Razorpay({
    key: options.result.checkout.keyId,
    ...(options.result.checkout.subscriptionId ? { subscription_id: options.result.checkout.subscriptionId } : {}),
    ...(options.result.checkout.orderId ? { order_id: options.result.checkout.orderId, amount: options.result.checkout.amount, currency: options.result.checkout.currency } : {}),
    name: options.result.checkout.name,
    prefill: { email: options.email ?? undefined },
    theme: { color: "#15513f" },
    handler: async (response: RazorpayResponse) => {
      try { await apiPost("/v1/billing/verify-razorpay", response, options.token); await options.onComplete?.(); }
      catch (error) { options.onError?.(error instanceof Error ? error.message : "Could not verify the payment."); }
    }
  });
  checkout.on("payment.failed", (response) => options.onError?.(response.error?.description ?? "Payment failed."));
  checkout.open();
}

export async function launchTrialVerification(options: {
  token: string;
  email?: string | null;
  product: "freelancer" | "agency";
  onSuccess?: () => void | Promise<void>;
  onError?: (message: string) => void;
}) {
  const result = await apiPost<TrialVerificationResult>("/v1/billing/trial-verification/intent", { product: options.product }, options.token);
  await loadRazorpay();
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new Error("Could not open Razorpay checkout.");
  let completed = false;
  const checkout = new Razorpay({
    key: result.checkout.keyId,
    order_id: result.checkout.orderId,
    amount: result.checkout.amount,
    currency: result.checkout.currency,
    name: result.checkout.name,
    description: "₹2 refundable trial verification",
    prefill: { email: options.email ?? undefined },
    modal: { ondismiss: () => { if (!completed) options.onError?.("Verification cancelled. You can keep exploring."); } },
    handler: async (response: RazorpayResponse) => {
      try {
        const verified = await apiPost<{ verified: boolean; status: string }>("/v1/billing/trial-verification/verify", { intentId: result.intentId, razorpay_order_id: response.razorpay_order_id, razorpay_payment_id: response.razorpay_payment_id, razorpay_signature: response.razorpay_signature }, options.token);
        completed = true;
        if (verified.verified) await options.onSuccess?.();
        else options.onError?.("Payment is still being confirmed. Refresh shortly.");
      } catch (error) {
        options.onError?.(error instanceof Error ? error.message : "Could not verify the payment.");
      }
    }
  });
  checkout.on("payment.failed", (response) => options.onError?.(response.error?.description ?? "Payment failed."));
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

export async function launchRazorpayLiveSmokeCheckout(options: {
  token: string;
  email?: string | null;
  onSuccess: (result: RazorpayLiveSmokeResult) => void;
  onError: (message: string) => void;
  onDismiss: () => void;
}) {
  const subscription = await apiPost<RazorpayLiveSmokeSubscription>("/v1/billing/razorpay-live-smoke", {}, options.token);
  await loadRazorpay();
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new Error("Could not open Razorpay checkout.");
  let submitted = false;
  const checkout = new Razorpay({
    key: subscription.keyId,
    subscription_id: subscription.subscription_id,
    name: "Centralee",
    description: "Admin smoke test · ₹10/year",
    prefill: { email: options.email ?? undefined },
    theme: { color: "#15513f" },
    modal: { ondismiss: () => { if (!submitted) options.onDismiss(); } },
    handler: async (response: RazorpayResponse) => {
      submitted = true;
      try {
        const result = await apiPost<RazorpayLiveSmokeResult>("/v1/billing/razorpay-live-smoke/verify", {
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_subscription_id: subscription.subscription_id,
          razorpay_signature: response.razorpay_signature
        }, options.token);
        options.onSuccess(result);
      } catch (error) {
        options.onError(error instanceof Error ? error.message : "Could not verify the Razorpay smoke test.");
      }
    }
  });
  checkout.on("payment.failed", (response) => options.onError(response.error?.description ?? "Payment failed."));
  checkout.open();
}
