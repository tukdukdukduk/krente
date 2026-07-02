import type { Env } from "../env";
import { sendWorkspaceEmail } from "../mail/zeptomail";
import { getMeetingEmailTemplate, type MeetingEmailTemplateInput } from "./emailTemplates";

export type SendMeetingEmailInput = MeetingEmailTemplateInput & {
  to: string;
  subject?: string;
};

export async function sendMeetingEmail(env: Env, input: SendMeetingEmailInput) {
  const template = getMeetingEmailTemplate(input);
  return sendWorkspaceEmail(env, {
    to: input.to,
    subject: input.subject ?? template.subject,
    html: template.html,
    text: template.text
  });
}
