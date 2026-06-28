import type { AuthEmailIntent } from "@centralee/shared";
import type { Env } from "../env";
import { getAuthEmailHtml, getAuthEmailText } from "./emailTemplates";

type SendAuthEmailInput = {
  to: string;
  intent: AuthEmailIntent;
  actionLink: string;
  data?: { name?: string; username?: string };
};

const subjects: Record<AuthEmailIntent, string> = {
  signup: "Finish creating your Centralee workspace",
  login: "Log in to Centralee",
  password_help: "Access your Centralee account",
  welcome: "Welcome to Centralee"
};

export async function sendAuthEmail(env: Env, input: SendAuthEmailInput) {
  const htmlContent = getAuthEmailHtml(input.intent, input.actionLink, input.data);
  const textContent = getAuthEmailText(input.intent, input.actionLink, input.data);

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
      htmlContent,
      textContent
    })
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "(unreadable body)");
    throw new Error(`Brevo send failed with ${response.status}: ${body}`);
  }

  return (await response.json()) as { messageId?: string };
}
