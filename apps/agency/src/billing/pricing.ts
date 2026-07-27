export const paidPlanIds = ["basic", "operational", "pro"] as const;
export type PaidPlanId = (typeof paidPlanIds)[number];
export type CheckoutPlanId = PaidPlanId | "founder";

export const annualDiscountPercent = 17;

type PlanDetails = {
  label: string;
  indiaMonthlyPrice: number;
  internationalMonthlyPrice: number;
  summary: string;
  features: readonly string[];
};

export const checkoutPlans: Record<CheckoutPlanId, PlanDetails> = {
  basic: {
    label: "Basic", indiaMonthlyPrice: 499, internationalMonthlyPrice: 7, summary: "A connected foundation for your client work.",
    features: ["10 active clients", "Unlimited proposals, contracts, and invoices", "Lead pipeline and CRM", "Digital signatures", "Client portals", "Reusable document templates", "Proposal, contract, and invoice handoffs", "50 client emails each month", "Payment and document status tracking"]
  },
  operational: {
    label: "Operational", indiaMonthlyPrice: 999, internationalMonthlyPrice: 15, summary: "The complete operating loop for working freelancers.",
    features: ["Unlimited active clients", "Unlimited proposals, contracts, and invoices", "Lead pipeline and CRM", "Digital signatures and client portals", "Meeting scheduling and 20-minute reminders", "Proposal follow-up sequences", "Contract signing reminders", "Invoice due-soon and overdue reminders", "Recurring invoice automation", "Workflow recipes for accepted work", "250 client emails each month"]
  },
  pro: {
    label: "Pro", indiaMonthlyPrice: 1999, internationalMonthlyPrice: 29, summary: "A polished, repeatable client operation at scale.",
    features: ["Unlimited active clients", "Unlimited proposals, contracts, and invoices", "Lead pipeline and CRM", "Digital signatures and client portals", "Meeting scheduling and reminders", "Proposal, contract, and invoice follow-ups", "Recurring invoice automation", "Standard and advanced workflow recipes", "Custom client-facing branding", "Advanced operating reports", "1,000 client emails each month", "Priority setup and support"]
  },
  founder: {
    label: "Founder Edition", indiaMonthlyPrice: 8000, internationalMonthlyPrice: 88, summary: "Only 7 left. Every Pro feature, for one lifetime payment.",
    features: ["Everything in Pro", "Lifetime access for one solo workspace", "A numbered founder seat", "Founder priority setup and support"]
  }
};

export const planComparisonSections = [
  {
    title: "Core workspace",
    rows: [
      ["Active clients", "10", "Unlimited", "Unlimited", "Unlimited"],
      ["Proposals, contracts, and invoices", "Unlimited", "Unlimited", "Unlimited", "Unlimited"],
      ["Lead pipeline and CRM", "Included", "Included", "Included", "Included"],
      ["Digital signatures", "Included", "Included", "Included", "Included"],
      ["Client portals", "Included", "Included", "Included", "Included"],
      ["Reusable document templates", "Included", "Included", "Included", "Included"],
      ["Payment and document tracking", "Included", "Included", "Included", "Included"]
    ]
  },
  {
    title: "Email and automations",
    rows: [
      ["Client emails", "50 / month", "250 / month", "1,000 / month", "1,000 / month"],
      ["Meeting scheduling", "—", "Included", "Included", "Included"],
      ["Meeting reminders", "—", "20-minute reminders", "Custom reminders", "Custom reminders"],
      ["Proposal follow-up sequences", "—", "Included", "Included", "Included"],
      ["Contract signing reminders", "—", "Included", "Included", "Included"],
      ["Invoice due-soon and overdue reminders", "—", "Included", "Included", "Included"],
      ["Recurring invoice automation", "—", "Included", "Included", "Included"],
      ["Workflow recipes for accepted work", "—", "Standard", "Standard + advanced", "Standard + advanced"],
      ["Advanced workflow recipes", "—", "—", "Included", "Included"]
    ]
  },
  {
    title: "Brand, reporting, and support",
    rows: [
      ["Custom client-facing branding", "—", "—", "Included", "Included"],
      ["Advanced operating reports", "—", "—", "Included", "Included"],
      ["Priority setup and support", "—", "—", "Included", "Founder priority"],
      ["Lifetime workspace access", "—", "—", "—", "Included"],
      ["Numbered founder seat", "—", "—", "—", "Included"]
    ]
  }
] as const;

export function planPrice(plan: CheckoutPlanId, country: string, interval: "monthly" | "annual" = "monthly") {
  const monthly = country === "IN" ? checkoutPlans[plan].indiaMonthlyPrice : checkoutPlans[plan].internationalMonthlyPrice;
  return interval === "annual" && plan !== "founder" ? monthly * 10 : monthly;
}

export function originalPlanPrice(plan: CheckoutPlanId, country: string, interval: "monthly" | "annual" = "monthly") {
  if (plan === "founder" && country !== "IN") return 220;
  return interval === "annual" && plan !== "founder" ? planPrice(plan, country, "monthly") * 12 : undefined;
}

export function planDiscountPercent(plan: CheckoutPlanId, country: string, interval: "monthly" | "annual" = "monthly") {
  const original = originalPlanPrice(plan, country, interval);
  return original ? Math.round((1 - planPrice(plan, country, interval) / original) * 100) : 0;
}

export function formatPlanPrice(amount: number, country: string, maximumFractionDigits = 0) {
  return new Intl.NumberFormat(country === "IN" ? "en-IN" : "en-US", {
    style: "currency",
    currency: country === "IN" ? "INR" : "USD",
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits,
    minimumFractionDigits: 0
  }).format(amount);
}
