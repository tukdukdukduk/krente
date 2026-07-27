import { renderEmailLayout, CLIENT_FOOTER_HTML } from "./emailLayout";

type ProposalSendEmailInput = {
  title: string;
  contactName?: string;
  proposalUrl: string;
  value: number;
  currency: string;
};

type ProjectSendEmailInput = {
  projectName: string;
  recipientName?: string;
  senderName?: string;
  projectUrl: string;
};

type InvoiceSendEmailInput = {
  invoiceNumber: string;
  recipientName?: string;
  senderName?: string;
  total: number;
  currency: string;
  dueDate: string;
};

type FeedbackRequestEmailInput = {
  clientName: string;
  senderName: string;
  projectName?: string;
  feedbackUrl: string;
};

type FeedbackFormEmailInput = {
  clientName: string;
  senderName: string;
  formName: string;
  formUrl: string;
};

type AgencyInviteEmailInput = {
  recipientName: string;
  agencyBrandName: string;
  inviterName: string;
  inviteUrl: string;
  expiresInHours: number;
};


function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getProposalSendEmailTemplate(input: ProposalSendEmailInput) {
  const title = escapeHtml(input.title);
  const contactName = escapeHtml(input.contactName ?? "there");
  const proposalUrl = escapeHtml(input.proposalUrl);
  const amount = `${input.currency} ${input.value}`;

  return {
    subject: `Proposal: ${input.title}`,
    html: renderEmailLayout({
      headline: `Proposal: ${title}`,
      bodyHtml: `<p>Hi ${contactName},</p><p>Your proposal <strong>${title}</strong> is ready to review.</p><p>Value: ${escapeHtml(amount)}</p>`,
      buttonLabel: "Review Proposal",
      actionLink: input.proposalUrl,
      footerHtml: CLIENT_FOOTER_HTML
    }),
    text: [
      `Hi ${input.contactName ?? "there"},`,
      `Your proposal "${input.title}" is ready to review.`,
      `Value: ${amount}`,
      `Open proposal: ${input.proposalUrl}`
    ].join("\n")
  };
}

export function getInvoiceSendEmailTemplate(input: InvoiceSendEmailInput) {
  const invoiceNumber = escapeHtml(input.invoiceNumber);
  const recipientName = escapeHtml(input.recipientName ?? "there");
  const senderName = escapeHtml(input.senderName ?? "Centralee");
  const amount = `${input.currency} ${input.total}`;
  const dueDate = escapeHtml(input.dueDate);

  return {
    subject: `Invoice ${input.invoiceNumber} from ${input.senderName ?? "Centralee"}`,
    html: renderEmailLayout({
      headline: `Invoice ${invoiceNumber}`,
      bodyHtml: `<p>Hi ${recipientName},</p><p>${senderName} sent invoice <strong>${invoiceNumber}</strong>.</p><p>Amount due: ${escapeHtml(amount)}</p><p>Due date: ${dueDate}</p>`,
      footerHtml: CLIENT_FOOTER_HTML
    }),
    text: [
      `Hi ${input.recipientName ?? "there"},`,
      `${input.senderName ?? "Centralee"} sent invoice ${input.invoiceNumber}.`,
      `Amount due: ${amount}`,
      `Due date: ${input.dueDate}`
    ].join("\n")
  };
}

export function getFeedbackRequestEmailTemplate(input: FeedbackRequestEmailInput) {
  const clientName = escapeHtml(input.clientName);
  const senderName = escapeHtml(input.senderName);
  const project = input.projectName ? ` about <strong>${escapeHtml(input.projectName)}</strong>` : "";
  return {
    subject: `A quick feedback request from ${input.senderName}`,
    html: renderEmailLayout({
      headline: "How did we do?",
      bodyHtml: `<p>Hi ${clientName},</p><p>${senderName} would love to hear your feedback${project}. It only takes a minute.</p>`,
      buttonLabel: "Share feedback",
      actionLink: input.feedbackUrl,
      footerHtml: CLIENT_FOOTER_HTML
    }),
    text: `Hi ${input.clientName},\n\n${input.senderName} would love to hear your feedback${input.projectName ? ` about ${input.projectName}` : ""}. Share it here: ${input.feedbackUrl}`
  };
}

export function getFeedbackFormEmailTemplate(input: FeedbackFormEmailInput) {
  const clientName = escapeHtml(input.clientName);
  const senderName = escapeHtml(input.senderName);
  const formName = escapeHtml(input.formName);
  return {
    subject: `${input.formName} from ${input.senderName}`,
    html: renderEmailLayout({
      headline: formName,
      bodyHtml: `<p>Hi ${clientName},</p><p>${senderName} would love your input. Please take a moment to complete this short form.</p>`,
      buttonLabel: "Open form",
      actionLink: input.formUrl,
      footerHtml: CLIENT_FOOTER_HTML
    }),
    text: `Hi ${input.clientName},\n\n${input.senderName} would love your input in ${input.formName}. Open the form: ${input.formUrl}`
  };
}

export function getProjectSendEmailTemplate(input: ProjectSendEmailInput) {
  const projectName = escapeHtml(input.projectName);
  const recipientName = escapeHtml(input.recipientName ?? "there");
  const senderName = escapeHtml(input.senderName ?? "Centralee");
  const projectUrl = escapeHtml(input.projectUrl);

  return {
    subject: `Project Portal: ${input.projectName}`,
    html: renderEmailLayout({
      headline: `Project Portal: ${projectName}`,
      bodyHtml: `<p>Hi ${recipientName},</p><p>${senderName} has invited you to the project portal for <strong>${projectName}</strong>.</p><p>You can track active deliveries, milestones, and linked documents all in one place.</p>`,
      buttonLabel: "Open Project Portal",
      actionLink: input.projectUrl,
      footerHtml: CLIENT_FOOTER_HTML
    }),
    text: [
      `Hi ${input.recipientName ?? "there"},`,
      `${input.senderName ?? "Centralee"} has invited you to the project portal for ${input.projectName}.`,
      `You can track active deliveries, milestones, and linked documents all in one place.`,
      `Open Project Portal: ${input.projectUrl}`
    ].join("\n")
  };
}

export function agencyInviteEmail(opts: AgencyInviteEmailInput) {
  const recipientName = escapeHtml(opts.recipientName);
  const agencyBrandName = escapeHtml(opts.agencyBrandName);
  const inviterName = escapeHtml(opts.inviterName);
  
  return {
    subject: `You've been invited to join ${opts.agencyBrandName} on Centralee`,
    html: renderEmailLayout({
      headline: `Welcome to ${agencyBrandName}`,
      bodyHtml: `<p>Hi ${recipientName},</p><p>${inviterName} has invited you to join their workspace on Centralee.</p><p>Accept the invitation within ${opts.expiresInHours} hours to set up your account and get started.</p>`,
      buttonLabel: "Accept Invitation",
      actionLink: opts.inviteUrl,
      footerHtml: CLIENT_FOOTER_HTML
    }),
    text: [
      `Hi ${opts.recipientName},`,
      `${opts.inviterName} has invited you to join ${opts.agencyBrandName} on Centralee.`,
      `Accept the invitation within ${opts.expiresInHours} hours to set up your account.`,
      `Accept Invitation: ${opts.inviteUrl}`
    ].join("\n")
  };
}
