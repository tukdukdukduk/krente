export const paidPlanIds = ["basic", "operational", "pro"] as const;
export type PaidPlanId = (typeof paidPlanIds)[number];
export type CheckoutPlanId = PaidPlanId | "founder";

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
    label: "Founder Edition", indiaMonthlyPrice: 8000, internationalMonthlyPrice: 100, summary: "Every Pro feature, for one lifetime payment.",
    features: ["Everything in Pro", "Lifetime access for one solo workspace", "A numbered founder seat", "Founder priority setup and support"]
  }
};

export function planPrice(plan: CheckoutPlanId, country: string, interval: "monthly" | "annual" = "monthly") {
  const monthly = country === "IN" ? checkoutPlans[plan].indiaMonthlyPrice : checkoutPlans[plan].internationalMonthlyPrice;
  return interval === "annual" && plan !== "founder" ? monthly * 10 : monthly;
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
