import { getProposalSendEmailTemplate, getInvoiceSendEmailTemplate, getProjectSendEmailTemplate } from './apps/worker/src/mail/workspaceEmailTemplates';
import { getContractSendEmailTemplate } from './apps/worker/src/contracts/emailTemplates';
import { getMeetingEmailTemplate } from './apps/worker/src/meetings/emailTemplates';
import { getAuthEmailHtml } from './apps/worker/src/auth/emailTemplates';
import fs from 'fs';

const emails = [];

emails.push({
  title: "Proposal Email",
  html: getProposalSendEmailTemplate({
    title: "Website Redesign & Development",
    contactName: "Alice Smith",
    proposalUrl: "https://app.centralee.com/proposals/test-123",
    value: 5000,
    currency: "USD"
  }).html
});

emails.push({
  title: "Invoice Email",
  html: getInvoiceSendEmailTemplate({
    invoiceNumber: "INV-2023-001",
    recipientName: "Bob Johnson",
    senderName: "Acme Corp",
    total: 1250,
    currency: "USD",
    dueDate: "2023-10-31"
  }).html
});

emails.push({
  title: "Project Portal Email",
  html: getProjectSendEmailTemplate({
    projectName: "Mobile App Development",
    recipientName: "Charlie Brown",
    senderName: "Acme Corp",
    projectUrl: "https://app.centralee.com/projects/test-123"
  }).html
});

emails.push({
  title: "Contract Email",
  html: getContractSendEmailTemplate({
    contractTitle: "Master Service Agreement",
    recipientName: "Diana Prince",
    signingUrl: "https://app.centralee.com/contracts/sign/test-123",
    expiresAt: "2023-11-15"
  }).html
});

emails.push({
  title: "Meeting Request Email",
  html: getMeetingEmailTemplate({
    kind: "meeting_request",
    clientName: "Eve Adams",
    projectName: "Branding Strategy",
    requestedStartAt: "2023-10-25 10:00 AM",
    requestedEndAt: "2023-10-25 11:00 AM",
    requestedTimezone: "America/New_York",
    projectLink: "https://app.centralee.com/projects/test-123"
  }).html
});

emails.push({
  title: "Meeting Confirmed Email",
  html: getMeetingEmailTemplate({
    kind: "meeting_confirmed",
    clientName: "Frank Castle",
    projectName: "Marketing Campaign",
    requestedStartAt: "2023-10-26 2:00 PM",
    requestedEndAt: "2023-10-26 3:00 PM",
    requestedTimezone: "America/Chicago",
    meetUrl: "https://meet.google.com/abc-defg-hij",
    projectLink: "https://app.centralee.com/projects/test-123"
  }).html
});

emails.push({
  title: "Auth - Signup / Verification",
  html: getAuthEmailHtml("signup", "https://app.centralee.com/verify-email")
});

emails.push({
  title: "Auth - Magic Link Login",
  html: getAuthEmailHtml("login", "https://app.centralee.com/auth/callback", { name: "Grace Hopper", username: "grace" })
});

emails.push({
  title: "Auth - Password Help",
  html: getAuthEmailHtml("password_help", "https://app.centralee.com/reset-password", { name: "Grace Hopper", username: "grace" })
});

emails.push({
  title: "Auth - Welcome Email",
  html: getAuthEmailHtml("welcome", "https://app.centralee.com/onboarding", { name: "Grace Hopper", username: "grace" })
});

const showcaseHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Centralee Email Templates Showcase</title>
  <style>
    body { font-family: sans-serif; background: #e5e7eb; padding: 40px; margin: 0; }
    h1 { text-align: center; color: #374151; margin-bottom: 40px; }
    .email-container { max-width: 800px; margin: 0 auto 60px auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1); }
    .email-header { background: #1f2937; color: white; padding: 16px 24px; font-weight: 600; font-size: 1.1em; }
    .email-frame { width: 100%; border: none; height: 800px; }
  </style>
</head>
<body>
  <h1>Centralee Email Templates Showcase</h1>
  ${emails.map(email => `
    <div class="email-container">
      <div class="email-header">${email.title}</div>
      <iframe class="email-frame" srcdoc='${email.html.replace(/'/g, "&#39;")}'></iframe>
    </div>
  `).join('')}
</body>
</html>
`;

fs.writeFileSync('email_showcase.html', showcaseHtml);
console.log('Successfully generated email_showcase.html!');
