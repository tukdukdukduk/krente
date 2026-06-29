import type { Env } from "../env";
import { getMeetingEmailTemplate, type MeetingEmailTemplateInput } from "./emailTemplates";

export type SendMeetingEmailInput = MeetingEmailTemplateInput & {
  to: string;
  subject?: string;
};

export async function sendMeetingEmail(env: Env, input: SendMeetingEmailInput) {
  if (!env.ZEPTOMAIL_API_KEY || !env.WORKSPACE_EMAIL_FROM) {
    throw new Error("Workspace email delivery is not configured.");
  }

  const template = getMeetingEmailTemplate(input);
  const response = await fetch("https://api.zeptomail.com/v1.1/email", {
    method: "POST",
    headers: {
      authorization: env.ZEPTOMAIL_API_KEY,
      "content-type": "application/json",
      accept: "application/json"
    },
    body: JSON.stringify({
      from: {
        address: env.WORKSPACE_EMAIL_FROM,
        name: "Centralee"
      },
      to: [
        {
          email_address: {
            address: input.to
          }
        }
      ],
      subject: input.subject ?? template.subject,
      htmlbody: template.html,
      textbody: template.text
    })
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "(unreadable body)");
    throw new Error(`ZeptoMail send failed with ${response.status}: ${body}`);
  }

  return response.json().catch(() => ({}));
}
