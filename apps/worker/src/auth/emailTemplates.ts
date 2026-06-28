import type { AuthEmailIntent } from "@centralee/shared";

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

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${headline}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #f7f5ef;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
      color: #18181b;
    }
    .wrapper {
      padding: 64px 20px;
      text-align: center;
    }
    .card {
      max-width: 480px;
      margin: 0 auto;
      background-color: #ffffff;
      border: 1px solid #e4e4e7;
      border-radius: 12px;
      padding: 0 0 48px 0;
      text-align: center;
      overflow: hidden;
    }
    .hero-image {
      width: 100%;
      height: 240px;
      object-fit: cover;
      margin-bottom: 40px;
      display: block;
      background-color: #e4e4e7;
    }
    .content-wrapper {
      padding: 0 40px;
    }
    .logo {
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.15em;
      text-transform: uppercase;
      color: #165c4a;
      margin-bottom: 24px;
    }
    h1 {
      font-size: 22px;
      font-weight: 600;
      letter-spacing: -0.01em;
      margin: 0 0 12px 0;
      line-height: 1.3;
    }
    p {
      font-size: 15px;
      line-height: 1.6;
      color: #52525b;
      margin: 0 auto 32px auto;
      max-width: 320px;
    }
    .button {
      display: inline-block;
      background-color: #165c4a;
      color: #ffffff;
      font-size: 14px;
      font-weight: 500;
      text-decoration: none;
      padding: 14px 28px;
      border-radius: 6px;
    }
    .footer {
      max-width: 480px;
      margin: 32px auto 0 auto;
      font-size: 12px;
      color: #a1a1aa;
      line-height: 1.6;
      text-align: center;
    }
    .footer-links {
      margin-top: 12px;
    }
    .footer-links a {
      color: #a1a1aa;
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="card">
      <img src="${heroImage}" alt="" class="hero-image" width="480" height="240" />
      <div class="content-wrapper">
        <div class="logo">
          <img src="https://app.centralee.com/logo.png" alt="Centralee" height="24" style="height: 24px; width: auto; display: block; margin: 0 auto;" />
        </div>
        
        <h1>${headline}</h1>
        <p>${resolvedBody}</p>
        
        <a href="${actionLink}" class="button" style="color: #ffffff; text-decoration: none;">${buttonLabel}</a>
      </div>
    </div>
    
    <div class="footer">
      If you did not request this, you can ignore this email. No changes will be made to your account.
      <div class="footer-links">
        <a href="https://app.centralee.com/support">Support</a> &nbsp;|&nbsp; <a href="https://app.centralee.com/security">Security</a>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function getAuthEmailText(intent: AuthEmailIntent, actionLink: string, data?: TemplateData): string {
  const { body } = copyMap[intent];
  const resolvedBody = typeof body === "function" ? body(data) : body;
  return `${resolvedBody}\n\n${actionLink}\n\nIf you did not request this, you can safely ignore this email.`;
}
