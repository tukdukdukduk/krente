import type { Env } from "../env";

export type SendWorkspaceEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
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
    throw new Error(`ZeptoMail send failed with ${response.status}: ${body}`);
  }

  return response.json().catch(() => ({}));
}
