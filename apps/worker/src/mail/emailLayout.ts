export type EmailLayoutOptions = {
  headline: string;
  bodyHtml: string;
  buttonLabel?: string;
  actionLink?: string;
  heroImage?: string;
  footerHtml: string;
};

/**
 * Generates an HTML email strictly following the 'Premium Brand' Taste-Skill aesthetic.
 * - Neutral warm paper background (#f7f5ef)
 * - Strict center-aligned restraint
 * - Accent green primary CTA
 * - No em-dashes or AI filler
 */
export function renderEmailLayout(options: EmailLayoutOptions): string {
  const { headline, bodyHtml, buttonLabel, actionLink, heroImage, footerHtml } = options;

  const heroImageHtml = heroImage
    ? `<img src="${heroImage}" alt="" class="hero-image" width="480" height="240" />`
    : "";

  const buttonHtml = buttonLabel && actionLink
    ? `<a href="${actionLink}" class="button" style="color: #ffffff; text-decoration: none;">${buttonLabel}</a>`
    : "";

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
      padding: ${heroImage ? "0 40px" : "48px 40px 0 40px"};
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
      margin-top: 8px;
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
      ${heroImageHtml}
      <div class="content-wrapper">
        <div class="logo">
          <img src="https://app.centralee.com/logo.png" alt="Centralee" height="24" style="height: 24px; width: auto; display: block; margin: 0 auto;" />
        </div>
        
        <h1>${headline}</h1>
        ${bodyHtml}
        
        ${buttonHtml}
      </div>
    </div>
    
    <div class="footer">
      ${footerHtml}
    </div>
  </div>
</body>
</html>`;
}

export const AUTH_FOOTER_HTML = `
  If you did not request this, you can ignore this email. No changes will be made to your account.
  <div class="footer-links">
    <a href="https://app.centralee.com/support">Support</a> &nbsp;|&nbsp; <a href="https://app.centralee.com/security">Security</a>
  </div>
`;

export const CLIENT_FOOTER_HTML = `
  Powered by Centralee. Centralee is a software platform and is not affiliated with the sender, nor is it responsible or liable for any services, deliverables, or agreements.
`;
