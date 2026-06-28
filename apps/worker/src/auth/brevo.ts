import type { AuthEmailIntent } from "@centralee/shared";
import type { Env } from "../env";

type SendAuthEmailInput = {
  to: string;
  intent: AuthEmailIntent;
  actionLink: string;
};

const subjects: Record<AuthEmailIntent, string> = {
  signup: "Finish creating your Centralee workspace",
  login: "Log in to Centralee",
  password_help: "Access your Centralee account"
};

export async function sendAuthEmail(env: Env, input: SendAuthEmailInput) {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": env.BREVO_API_KEY,
      "content-type": "application/json",
      accept: "application/json"
    },
    body: JSON.stringify({
      sender: { name: "Centralee", email: env.AUTH_EMAIL_FROM },
      to: [{ email: input.to }],
      subject: subjects[input.intent],
      htmlContent: `<p>Use this secure link to continue with Centralee:</p><p><a href="${input.actionLink}">Continue to Centralee</a></p><p>If you did not request this, you can ignore this email.</p>`,
      textContent: `Use this secure link to continue with Centralee: ${input.actionLink}`
    })
  });

  if (!response.ok) {
    throw new Error(`Brevo send failed with ${response.status}`);
  }

  return (await response.json()) as { messageId?: string };
}
