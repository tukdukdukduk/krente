import { renderEmailLayout, CLIENT_FOOTER_HTML } from "../mail/emailLayout";

type ContractSendEmailInput = {
  contractTitle: string;
  recipientName?: string;
  signingUrl: string;
  expiresAt: string;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getContractSendEmailTemplate(input: ContractSendEmailInput) {
  const title = escapeHtml(input.contractTitle);
  const recipient = escapeHtml(input.recipientName ?? "there");
  const signingUrl = escapeHtml(input.signingUrl);
  const expiresAt = escapeHtml(input.expiresAt);

  return {
    subject: `Sign ${input.contractTitle} on Centralee`,
    html: renderEmailLayout({
      headline: `Sign Contract`,
      bodyHtml: `<p>Hi ${recipient},</p><p>Your contract <strong>${title}</strong> is ready to review and sign.</p><p>This signing link expires on ${expiresAt}.</p>`,
      buttonLabel: "Sign Contract",
      actionLink: input.signingUrl,
      footerHtml: CLIENT_FOOTER_HTML
    }),
    text: [
      `Hi ${input.recipientName ?? "there"},`,
      `Your contract "${input.contractTitle}" is ready to review and sign.`,
      `Open secure signing link: ${input.signingUrl}`,
      `This signing link expires on ${input.expiresAt}.`
    ].join("\n")
  };
}
