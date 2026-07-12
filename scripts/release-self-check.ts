import assert from "node:assert/strict";
import {
  createClientSchema,
  createLeadSchema,
  createContractSchema,
  publicProposalSignatureSchema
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

const acceptedLines = [
  { quantity: 1, unitPrice: 10_000 },
  { quantity: 1, unitPrice: 20_000 },
  { quantity: 1, unitPrice: 5_000 }
];

assert.equal(commercialLineTotal(acceptedLines), 35_000, "accepted line items must replace a stale lead estimate");
assert.equal(invoiceTotalFromLines(acceptedLines, 6_300, 1_300), 40_000, "invoice totals must be server-derived");
assert.equal(remainingProposalValue(35_000, [10_000, 20_000]), 5_000, "partial invoices must preserve the unbilled ceiling");
assert.equal(remainingProposalValue(35_000, [40_000]), 0, "remaining value must never become negative");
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
