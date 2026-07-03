import type { AuthEmailIntent } from "@centralee/shared";
import { renderEmailLayout, AUTH_FOOTER_HTML } from "../mail/emailLayout";

type TemplateData = { name?: string; username?: string };

type TemplateConfig = {
  headline: string;
  body: string | ((data?: TemplateData) => string);
  buttonLabel: string;
  heroImage: string;
};

const copyMap: Record<AuthEmailIntent, TemplateConfig> = {
  signup: {
    headline: "Welcome to Centralee",
    body: "You're one step away from setting up your workspace. Click the button below to verify your email and finish onboarding.",
    buttonLabel: "Finish setup",
    heroImage: "https://app.centralee.com/emails/signup-hero.png"
  },
  login: {
    headline: "Log in to your workspace",
    body: (data) => `Hey ${data?.name || "there"}, click the secure link below to access your @${data?.username || "workspace"}. This link expires in 10 minutes.`,
    buttonLabel: "Log in",
    heroImage: "https://app.centralee.com/emails/login-hero.png"
  },
  password_help: {
    headline: "Account Access",
    body: (data) => `Hey ${data?.name || "there"}, a request was made to reset the password for your @${data?.username || "account"}. Click below to continue and regain access.`,
    buttonLabel: "Reset password",
    heroImage: "https://app.centralee.com/emails/password-help-hero.png"
  },
  welcome: {
    headline: "Welcome to Centralee",
    body: (data) => `Welcome, ${data?.name || "there"}! Your workspace @${data?.username || "username"} is ready. Use Centralee to securely collaborate with clients, send invoices, and organize your freelance business. We're excited to have you on board.`,
    buttonLabel: "Open Dashboard",
    heroImage: "https://app.centralee.com/emails/welcome-hero.png"
  }
};

/**
 * Generates an HTML email strictly following the 'Premium Brand' Taste-Skill aesthetic.
 * - Neutral warm paper background (#f7f5ef)
 * - Strict center-aligned restraint
 * - Accent green primary CTA
 * - No em-dashes or AI filler
 */
export function getAuthEmailHtml(intent: AuthEmailIntent, actionLink: string, data?: TemplateData): string {
  const { headline, body, buttonLabel, heroImage } = copyMap[intent];
  const resolvedBody = typeof body === "function" ? body(data) : body;

  return renderEmailLayout({
    headline,
    bodyHtml: `<p>${resolvedBody}</p>`,
    buttonLabel,
    actionLink,
    heroImage,
    footerHtml: AUTH_FOOTER_HTML
  });
}

export function getAuthEmailText(intent: AuthEmailIntent, actionLink: string, data?: TemplateData): string {
  const { body } = copyMap[intent];
  const resolvedBody = typeof body === "function" ? body(data) : body;
  return `${resolvedBody}\n\n${actionLink}\n\nIf you did not request this, you can safely ignore this email.`;
}
