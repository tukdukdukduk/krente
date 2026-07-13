import type { Env } from "../env";
import { recordEmailEvent } from "../admin/adminStore";

export type SendWorkspaceEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  workspaceId?: string;
  category?: string;
};

function zeptoMailEndpoint(env: Env) {
  const host = (env.ZEPTOMAIL_API_HOST ?? "api.zeptomail.com")
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");

  return `https://${host}/v1.1/email`;
}

export async function sendWorkspaceEmail(env: Env, input: SendWorkspaceEmailInput) {
  if (!env.ZEPTOMAIL_API_KEY || !env.WORKSPACE_EMAIL_FROM) {
    throw new Error("Workspace email delivery is not configured.");
  }

  const response = await fetch(zeptoMailEndpoint(env), {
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
      subject: input.subject,
      htmlbody: input.html,
      textbody: input.text
    })
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "(unreadable body)");
    await recordEmailEvent(env, {
      to: input.to,
      from: env.WORKSPACE_EMAIL_FROM,
      subject: input.subject,
      status: "failed",
      workspaceId: input.workspaceId,
      category: input.category,
      provider: "zeptomail",
      error: `HTTP ${response.status}`
    }).catch(() => undefined);
    throw new Error(`ZeptoMail send failed with ${response.status}: ${body}`);
  }

  await recordEmailEvent(env, {
    to: input.to,
    from: env.WORKSPACE_EMAIL_FROM,
    subject: input.subject,
    status: "sent",
    workspaceId: input.workspaceId,
    category: input.category,
    provider: "zeptomail"
  }).catch((error) => console.error("[email/event] record failed:", error instanceof Error ? error.message : error));

  return response.json().catch(() => ({}));
}
