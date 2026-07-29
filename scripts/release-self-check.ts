import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  createClientSchema,
  createLeadSchema,
  createContractSchema,
  publicProposalSignatureSchema,
  authEmailLinkRequestSchema,
  PRIVACY_VERSION,
  TERMS_VERSION,
  planEntitlements
} from "../packages/shared/src/index.ts";
import {
  commercialLineTotal,
  conversionIsComplete,
  invoiceTotalFromLines,
  remainingProposalValue
} from "../apps/worker/src/growth/workflowRules.ts";
import {
  getInvoiceSendEmailTemplate,
  getProjectSendEmailTemplate,
  getProposalSendEmailTemplate
} from "../apps/worker/src/mail/workspaceEmailTemplates.ts";
import { getContractSendEmailTemplate } from "../apps/worker/src/contracts/emailTemplates.ts";
import { runEntitlementChecks } from "../apps/worker/src/billing/entitlements.test.ts";
import { isReplayableMutation } from "../apps/web/src/lib/mutationOutbox.ts";
import { isAdminUid } from "../apps/worker/src/admin/adminRoutes.ts";
import { defaultCommercialSettings } from "../apps/worker/src/billing/commercialSettings.ts";
import { hasCapturedRazorpayPayment, isFullyRefundedRazorpayPayment, RAZORPAY_LIVE_SMOKE_AMOUNT, razorpayCancelRequest, razorpayLiveSmokeCheckoutEnabled, razorpayLiveSmokePlanMatches, razorpayTestCheckoutEnabled, verifyRazorpayCheckoutSignature, webhookRecord } from "../apps/worker/src/billing/billingRoutes.ts";

const acceptedLines = [
  { quantity: 1, unitPrice: 10_000 },
  { quantity: 1, unitPrice: 20_000 },
  { quantity: 1, unitPrice: 5_000 }
];

assert.equal(commercialLineTotal(acceptedLines), 35_000, "accepted line items must replace a stale lead estimate");
assert.equal(invoiceTotalFromLines(acceptedLines, 6_300, 1_300), 40_000, "invoice totals must be server-derived");
assert.equal(remainingProposalValue(35_000, [10_000, 20_000]), 5_000, "partial invoices must preserve the unbilled ceiling");
assert.equal(remainingProposalValue(35_000, [40_000]), 0, "remaining value must never become negative");
assert.equal(planEntitlements.founder.customBranding, true, "Founder must retain the highest solo entitlement");
assert.equal(planEntitlements.founder.monthlyClientEmails, planEntitlements.pro.monthlyClientEmails, "Founder fair-use email allowance must match Pro");
assert.equal(planEntitlements.operational.automatedFollowUps, true, "Operational must include scheduled follow-ups");
assert.equal(planEntitlements.basic.automatedFollowUps, false, "Basic must not silently receive paid automations");
runEntitlementChecks();
// New entitlement assertions
assert.equal(planEntitlements.founder.advancedWorkflowRecipes, true, "Founder must have advanced workflow recipes");
assert.equal(planEntitlements.operational.advancedWorkflowRecipes, false, "Operational must not have advanced workflow recipes");
assert.equal(planEntitlements.pro.advancedWorkflowRecipes, true, "Pro must have advanced workflow recipes");
assert.equal(planEntitlements.agency.advancedWorkflowRecipes, true, "Agency must have advanced workflow recipes");
assert.equal(planEntitlements.founder.collaborators, 1, "Founder is solo — 1 collaborator");
assert.equal(planEntitlements.agency.collaborators, 5, "Agency allows 5 collaborators");
assert.equal(planEntitlements.agency.monthlyClientEmails, 2500, "Agency email allowance must be 2500");
assert.equal(planEntitlements.basic.activeClients, 10, "Basic tier allows 10 active clients");
assert.equal(planEntitlements.basic.monthlyDocuments, null, "Basic tier keeps unlimited documents");
assert.equal(planEntitlements.basic.monthlyClientEmails, 50, "Basic tier allows 50 client emails");
assert.equal(planEntitlements.basic.digitalSignatures, true, "Basic unlocks digital signatures");
assert.equal(planEntitlements.basic.digitalSignatures, true, "Basic plan includes digital signatures");
assert.equal(isReplayableMutation("/v1/billing/checkout"), false, "checkout must never replay after auth refresh");
assert.equal(isReplayableMutation("/v1/billing/cancel"), false, "billing controls must require a live user action");
assert.equal(isReplayableMutation("/v1/projects/project_1/send"), true, "ordinary workspace mutations remain replayable");
assert.equal(isAdminUid("BqNpD84mRTZCdo1gpvTmlfBDlHq2"), true, "the designated Firebase UID must be accepted by the admin boundary");
assert.equal(isAdminUid("another-user"), false, "every other Firebase UID must be rejected by the admin boundary");
const razorpaySecret = "checkout_test_secret";
const subscriptionSignature = createHmac("sha256", razorpaySecret).update("pay_test|sub_test").digest("hex");
assert.equal(await verifyRazorpayCheckoutSignature(razorpaySecret, "sub_test", "pay_test", subscriptionSignature, "subscription"), true, "valid Razorpay subscription signatures must pass");
assert.equal(await verifyRazorpayCheckoutSignature(razorpaySecret, "sub_test", "pay_test", "0".repeat(64), "subscription"), false, "tampered Razorpay signatures must fail");
const orderSignature = createHmac("sha256", razorpaySecret).update("order_test|pay_test").digest("hex");
assert.equal(await verifyRazorpayCheckoutSignature(razorpaySecret, "order_test", "pay_test", orderSignature, "order"), true, "valid Razorpay order signatures must pass");
const cancellation = razorpayCancelRequest("sub_test/id");
assert.equal(cancellation.path, "subscriptions/sub_test%2Fid/cancel", "Razorpay cancellation must use the dedicated cancel endpoint");
assert.equal(cancellation.init.method, "POST", "Razorpay cancellation must use POST");
assert.deepEqual(JSON.parse(String(cancellation.init.body)), { cancel_at_cycle_end: true }, "Razorpay cancellation must preserve access through the paid cycle");
assert.equal(hasCapturedRazorpayPayment({ payload: { subscription: { entity: { status: "active" } } } }), false, "active lifecycle events without a payment must not create ledger entries");
assert.equal(hasCapturedRazorpayPayment({ payload: { payment: { entity: { id: "pay_test", captured: "1" } } } }), true, "captured subscription charges must create ledger entries");
assert.equal(isFullyRefundedRazorpayPayment({ amount: 800000, amount_refunded: 800000 }), true, "a fully refunded Founder payment must never reactivate access");
assert.equal(isFullyRefundedRazorpayPayment({ amount: 800000, amount_refunded: 100000 }), false, "a partial refund must not be treated as a full reversal");
assert.equal(razorpayTestCheckoutEnabled({ RAZORPAY_MODE: "live", RAZORPAY_TEST_CHECKOUT_ENABLED: "true" } as any), false, "live Razorpay keys must never enable the test checkout");
assert.equal(razorpayTestCheckoutEnabled({ RAZORPAY_MODE: "test", RAZORPAY_TEST_CHECKOUT_ENABLED: "true" } as any), true, "test checkout requires both test mode and the feature flag");
assert.equal(RAZORPAY_LIVE_SMOKE_AMOUNT, 1_000, "the temporary live smoke-test plan must stay fixed at ₹10");
assert.equal(razorpayLiveSmokeCheckoutEnabled({ RAZORPAY_MODE: "live", RAZORPAY_LIVE_SMOKE_ENABLED: "true", ADMIN_UID: "admin" } as any, "admin"), true, "the configured admin may run an explicitly enabled live smoke test");
assert.equal(razorpayLiveSmokeCheckoutEnabled({ RAZORPAY_MODE: "live", RAZORPAY_LIVE_SMOKE_ENABLED: "true", ADMIN_UID: "admin" } as any, "customer"), false, "customers must never access the live smoke-test price");
assert.equal(razorpayLiveSmokeCheckoutEnabled({ RAZORPAY_MODE: "test", RAZORPAY_LIVE_SMOKE_ENABLED: "true", ADMIN_UID: "admin" } as any, "admin"), false, "the live smoke route must reject test-mode configuration");
assert.equal(razorpayLiveSmokePlanMatches({ period: "yearly", interval: 1, item: { amount: 1_000, currency: "INR" } }), true, "the exact ₹10 yearly INR smoke plan must pass");
assert.equal(razorpayLiveSmokePlanMatches({ period: "monthly", interval: 1, item: { amount: 1_000, currency: "INR" } }), false, "a differently timed plan must fail smoke-plan validation");
assert.equal(razorpayLiveSmokePlanMatches({ period: "yearly", interval: 1, item: { amount: 2_000, currency: "INR" } }), false, "a differently priced plan must fail smoke-plan validation");
const razorpayEnv = {
  RAZORPAY_BASIC_MONTHLY_PLAN_ID: "plan_basic_monthly",
  RAZORPAY_BASIC_ANNUAL_PLAN_ID: "plan_basic_annual",
  RAZORPAY_OPERATIONAL_MONTHLY_PLAN_ID: "plan_operational_monthly",
  RAZORPAY_OPERATIONAL_ANNUAL_PLAN_ID: "plan_operational_annual",
  RAZORPAY_PRO_MONTHLY_PLAN_ID: "plan_pro_monthly",
  RAZORPAY_PRO_ANNUAL_PLAN_ID: "plan_pro_annual"
} as any;
assert.deepEqual(webhookRecord(razorpayEnv, "razorpay", { event: "subscription.updated", payload: { subscription: { entity: {
  id: "sub_test", plan_id: "plan_pro_annual", status: "active", current_end: 1_800_000_000, customer_id: "cust_test", notes: { workspace_id: "workspace_test" }
} } } }), {
  workspaceId: "workspace_test",
  providerSubscriptionId: "sub_test",
  providerCustomerId: "cust_test",
  status: "active",
  currentPeriodEnd: new Date(1_800_000_000 * 1000).toISOString(),
  plan: "pro",
  interval: "annual"
}, "Razorpay lifecycle events must map the configured plan and provider state exactly");
for (const policy of ["terms", "privacy", "shipping", "contact", "cancellation-and-refunds"]) {
  const html = readFileSync(new URL(`../apps/landing/public/${policy}/index.html`, import.meta.url), "utf8");
  assert.match(html, /<h1>[^<]+<\/h1>/, `${policy} policy must be generated with a public heading`);
}
const cancellationPolicy = readFileSync(new URL("../apps/landing/public/cancellation-and-refunds/index.html", import.meta.url), "utf8");
assert.match(cancellationPolicy, /final and non-refundable/i, "cancellation policy must state the no-refund rule");
assert.match(cancellationPolicy, /17th of the following month/i, "cancellation policy must explain access through the paid period");
const longFormPolicies = ["terms", "privacy"]
  .map((policy) => readFileSync(new URL(`../apps/landing/public/${policy}/index.html`, import.meta.url), "utf8"))
  .join(" ")
  .replace(/<script[\s\S]*?<\/script>/g, " ")
  .replace(/<style[\s\S]*?<\/style>/g, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/&[^;]+;/g, " ");
const longFormPolicyWordCount = longFormPolicies.trim().split(/\s+/).length;
assert.ok(longFormPolicyWordCount >= 9_000 && longFormPolicyWordCount <= 13_000, "Terms and Privacy must remain a roughly 10,000-word corporate policy set");
assert.equal(authEmailLinkRequestSchema.safeParse({ email: "new@example.com", intent: "signup" }).success, false, "signup must reject missing policy consent");
assert.equal(authEmailLinkRequestSchema.safeParse({
  email: "new@example.com",
  intent: "signup",
  termsAccepted: true,
  privacyAccepted: true,
  termsVersion: TERMS_VERSION,
  privacyVersion: PRIVACY_VERSION
}).success, true, "signup must accept explicit current-version policy consent");
const webHeaders = readFileSync(new URL("../apps/web/public/_headers", import.meta.url), "utf8");
assert.match(webHeaders, /script-src[^;]+https:\/\/checkout\.razorpay\.com/, "web CSP must allow the Razorpay checkout script");
assert.match(webHeaders, /script-src[^;]+https:\/\/cdn\.razorpay\.com/, "web CSP must allow Razorpay risk detection");
assert.match(webHeaders, /worker-src 'self' blob:/, "web CSP must allow image-compression blob workers");
assert.equal(conversionIsComplete({ project: true, contract: true, invoice: true }), true);
assert.equal(conversionIsComplete({ project: true, contract: false, invoice: true }), false);

assert.equal(createClientSchema.safeParse({ name: "Alex2", sourceName: "Manual" }).success, false, "person names reject numbers");
assert.equal(createLeadSchema.safeParse({ title: "Lead", contactName: "Sam@", sourceName: "Referral", sourceCostType: "free" }).success, false, "person names reject symbols");
assert.equal(createClientSchema.safeParse({ name: "Alex Rivera", email: "alex@example", sourceName: "Manual" }).success, false, "email requires a complete domain");

const normalizedClient = createClientSchema.parse({
  name: "Mary-Jane O’Connor",
  phone: "+91 (98765) 43210",
  sourceName: "Referral"
});
assert.equal(normalizedClient.phone, "+919876543210", "phone formatting must normalize before persistence");

assert.equal(createContractSchema.safeParse({
  title: "Accepted proposal agreement",
  templateId: "general_service",
  linkedMode: "proposal",
  proposalId: "proposal_1",
  content: "Accepted scope and commercial terms."
}).success, true, "contracts must support proposal provenance");

assert.equal(publicProposalSignatureSchema.safeParse({
  signerName: "Client 123",
  signerEmail: "client@example.com",
  typedSignature: "Client 123"
}).success, false, "digital signer names must use canonical validation");

const proposalEmail = getProposalSendEmailTemplate({ title: "Website <Refresh>", contactName: "Mira", proposalUrl: "https://app.centralee.com/proposals/example", value: 35_000, currency: "INR" });
assert.match(proposalEmail.html, /https:\/\/app\.centralee\.com\/proposals\/example/);
assert.doesNotMatch(proposalEmail.html, /Website <Refresh>/, "email variables must be HTML escaped");

const contractEmail = getContractSendEmailTemplate({ contractTitle: "Service Agreement", recipientName: "Mira", signingUrl: "https://app.centralee.com/contracts/sign/example", expiresAt: new Date().toISOString() });
assert.match(contractEmail.text, /contracts\/sign\/example/);

const projectEmail = getProjectSendEmailTemplate({ projectName: "Website", projectUrl: "https://app.centralee.com/projects/example/project" });
assert.match(projectEmail.html, /projects\/example\/project/);

const invoiceEmail = getInvoiceSendEmailTemplate({ invoiceNumber: "INV-0001", total: 35_000, currency: "INR", dueDate: "2026-08-01" });
assert.doesNotMatch(invoiceEmail.html, /href="#"/, "invoice emails must never ship a dead action link");

console.log("Release self-check passed: financial truth, conversion state, provenance, and canonical validation.");
