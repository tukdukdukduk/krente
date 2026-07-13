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
  planEntitlements,
  FOUNDER_MAX_SEATS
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
import {
  cashfreePlanDefinition,
  cashfreeOrderStatus,
  cashfreeOrderWebhookStatus,
  isValidIndianPhone,
  verifyCashfreeWebhookSignature
} from "../apps/worker/src/billing/cashfree.ts";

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
assert.equal(FOUNDER_MAX_SEATS, 50, "Founder seat cap must be 50");
assert.equal(planEntitlements.founder.advancedWorkflowRecipes, true, "Founder must have advanced workflow recipes");
assert.equal(planEntitlements.operational.advancedWorkflowRecipes, false, "Operational must not have advanced workflow recipes");
assert.equal(planEntitlements.pro.advancedWorkflowRecipes, true, "Pro must have advanced workflow recipes");
assert.equal(planEntitlements.agency.advancedWorkflowRecipes, true, "Agency must have advanced workflow recipes");
assert.equal(planEntitlements.founder.collaborators, 1, "Founder is solo — 1 collaborator");
assert.equal(planEntitlements.agency.collaborators, 5, "Agency allows 5 collaborators");
assert.equal(planEntitlements.agency.monthlyClientEmails, 2500, "Agency email allowance must be 2500");
assert.equal(planEntitlements.free.activeClients, 3, "Free tier allows 3 active clients");
assert.equal(planEntitlements.free.monthlyDocuments, 3, "Free tier allows 3 monthly documents");
assert.equal(planEntitlements.free.monthlyClientEmails, 0, "Free tier has no client email delivery");
assert.equal(planEntitlements.basic.digitalSignatures, true, "Basic unlocks digital signatures");
assert.equal(planEntitlements.free.digitalSignatures, false, "Free plan has no digital signatures");
assert.equal(isReplayableMutation("/v1/billing/checkout"), false, "checkout must never replay after auth refresh");
assert.equal(isReplayableMutation("/v1/billing/cancel"), false, "billing controls must require a live user action");
assert.equal(isReplayableMutation("/v1/projects/project_1/send"), true, "ordinary workspace mutations remain replayable");
assert.equal(isAdminUid("s3ZaLBGshwMJ8YyYza0gMJwvmLm1"), true, "the designated Firebase UID must be accepted by the admin boundary");
assert.equal(isAdminUid("another-user"), false, "every other Firebase UID must be rejected by the admin boundary");
assert.equal(defaultCommercialSettings.founderSeatLimit, 50, "commercial settings preserve the initial Founder seat cap");
const cashfreeSecret = "checkout_test_secret";
const cashfreeTimestamp = "1752400000000";
const cashfreePayload = JSON.stringify({ type: "PAYMENT_SUCCESS_WEBHOOK", data: { order: { order_id: "order_test" } } });
const cashfreeSignature = createHmac("sha256", cashfreeSecret).update(`${cashfreeTimestamp}${cashfreePayload}`).digest("base64");
assert.equal(await verifyCashfreeWebhookSignature(cashfreeSecret, cashfreeTimestamp, cashfreePayload, cashfreeSignature, Number(cashfreeTimestamp)), true, "valid Cashfree webhook signatures must pass");
assert.equal(await verifyCashfreeWebhookSignature(cashfreeSecret, cashfreeTimestamp, cashfreePayload, "tampered", Number(cashfreeTimestamp)), false, "tampered Cashfree webhook signatures must fail");
assert.equal(await verifyCashfreeWebhookSignature(cashfreeSecret, cashfreeTimestamp, cashfreePayload, cashfreeSignature, Number(cashfreeTimestamp) + 301_000), false, "stale Cashfree webhooks must fail");
assert.equal(isValidIndianPhone("+91 98765 43210"), true, "Cashfree checkout accepts a valid Indian mobile number");
assert.equal(isValidIndianPhone("12345"), false, "Cashfree checkout rejects an invalid mobile number");
assert.equal(cashfreePlanDefinition(defaultCommercialSettings, "operational", "annual").amount, 9_990, "Cashfree annual plans preserve the two-month discount");
assert.equal(cashfreeOrderStatus("ACTIVE"), "pending", "an open Cashfree order must never grant paid access");
assert.equal(cashfreeOrderStatus("PAID"), "active", "only a paid Cashfree order grants lifetime access");
assert.equal(cashfreeOrderWebhookStatus("PAYMENT_FAILED_WEBHOOK", "FAILED"), undefined, "a late failed attempt must not downgrade an already-paid Founder order");
assert.equal(cashfreeOrderWebhookStatus("PAYMENT_SUCCESS_WEBHOOK", "SUCCESS"), "active", "a successful Cashfree payment webhook activates Founder access");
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
assert.match(webHeaders, /script-src[^;]+https:\/\/sdk\.cashfree\.com/, "web CSP must allow the Cashfree checkout SDK");
assert.match(webHeaders, /frame-src[^;]+https:\/\/\*\.cashfree\.com/, "web CSP must allow Cashfree hosted checkout frames");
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
