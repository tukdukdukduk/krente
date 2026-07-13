import type { CheckoutPlanId } from "./pricing";
import { apiPost } from "../lib/apiClient";

type CheckoutResult =
  | { provider: "dodo"; checkoutUrl: string }
  | {
      provider: "cashfree";
      checkoutType: "payment" | "subscription";
      sessionId: string;
      mode: "sandbox" | "production";
    };

type CashfreeResult = {
  error?: { message?: string };
  redirect?: boolean;
  paymentDetails?: { paymentMessage?: string };
};

type CashfreeClient = {
  checkout(options: { paymentSessionId: string; redirectTarget: "_self" }): Promise<CashfreeResult>;
  subscriptionsCheckout(options: { subsSessionId: string; redirectTarget: "_self" }): Promise<CashfreeResult>;
};

declare global {
  interface Window {
    Cashfree?: (options: { mode: "sandbox" | "production" }) => CashfreeClient;
  }
}

export function normalizeIndianPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  const local = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return local.slice(0, 10);
}

export function isValidIndianPhone(value: string) {
  return /^[6-9]\d{9}$/.test(normalizeIndianPhone(value));
}

async function loadCashfree() {
  if (window.Cashfree) return;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://sdk.cashfree.com/js/v3/cashfree.js"]');
    existing?.remove();
    const script = document.createElement("script");
    script.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Cashfree checkout."));
    document.head.appendChild(script);
  });
}

export async function launchCheckout(options: {
  token: string;
  country: string;
  plan: CheckoutPlanId;
  interval: "monthly" | "annual";
  customerPhone?: string;
}) {
  const result = await apiPost<CheckoutResult>("/v1/billing/checkout", {
    billingCountry: options.country,
    plan: options.plan,
    interval: options.interval,
    ...(options.country === "IN" ? { customerPhone: normalizeIndianPhone(options.customerPhone ?? "") } : {})
  }, options.token);

  if (result.provider === "dodo") {
    window.location.assign(result.checkoutUrl);
    return;
  }

  await loadCashfree();
  const cashfree = window.Cashfree?.({ mode: result.mode });
  if (!cashfree) throw new Error("Could not open Cashfree checkout.");
  const checkoutResult = result.checkoutType === "subscription"
    ? await cashfree.subscriptionsCheckout({ subsSessionId: result.sessionId, redirectTarget: "_self" })
    : await cashfree.checkout({ paymentSessionId: result.sessionId, redirectTarget: "_self" });
  if (checkoutResult.error?.message) throw new Error(checkoutResult.error.message);
}
