import { renderEmailLayout, CLIENT_FOOTER_HTML } from "../mail/emailLayout";

type MeetingEmailKind = "meeting_request" | "meeting_confirmed" | "meeting_declined" | "meeting_auto_declined" | "meeting_reminder_20m";

export type MeetingEmailTemplateInput = {
  kind: MeetingEmailKind;
  freelancerName?: string;
  clientName: string;
  projectName: string;
  projectLink?: string;
  requestedStartAt: string;
  requestedEndAt: string;
  requestedTimezone: string;
  meetUrl?: string;
};

type MeetingEmailTemplate = {
  subject: string;
  html: string;
  text: string;
};

function scheduleLine(input: MeetingEmailTemplateInput) {
  return `${input.requestedStartAt} to ${input.requestedEndAt} (${input.requestedTimezone})`;
}

export function getMeetingEmailTemplate(input: MeetingEmailTemplateInput): MeetingEmailTemplate {
  const projectText = input.projectLink ? `\nProject portal: ${input.projectLink}` : "";
  const meetText = input.meetUrl ? `\nMeet link: ${input.meetUrl}` : "";

  if (input.kind === "meeting_request") {
    const subject = `New meeting request for ${input.projectName}`;
    const html = renderEmailLayout({
      headline: `Meeting Request`,
      bodyHtml: `<p>${input.clientName} requested a meeting for <strong>${input.projectName}</strong>.</p><p>${scheduleLine(input)}</p>`,
      buttonLabel: input.projectLink ? "Open Project Portal" : undefined,
      actionLink: input.projectLink,
      footerHtml: CLIENT_FOOTER_HTML
    });
    const text = `${input.clientName} requested a meeting for ${input.projectName}.\n${scheduleLine(input)}${projectText}`;
    return { subject, html, text };
  }

  if (input.kind === "meeting_confirmed") {
    const subject = `Meeting confirmed for ${input.projectName}`;
    const html = renderEmailLayout({
      headline: `Meeting Confirmed`,
      bodyHtml: `<p>Your meeting for <strong>${input.projectName}</strong> is confirmed.</p><p>${scheduleLine(input)}</p>`,
      buttonLabel: input.meetUrl ? "Join Google Meet" : (input.projectLink ? "Open Project Portal" : undefined),
      actionLink: input.meetUrl ?? input.projectLink,
      footerHtml: CLIENT_FOOTER_HTML
    });
    const text = `Your meeting for ${input.projectName} is confirmed.\n${scheduleLine(input)}${meetText}${projectText}`;
    return { subject, html, text };
  }

  if (input.kind === "meeting_declined") {
    const subject = `Meeting request declined for ${input.projectName}`;
    const html = renderEmailLayout({
      headline: `Meeting Declined`,
      bodyHtml: `<p>Your meeting request for <strong>${input.projectName}</strong> was declined.</p><p>Please choose another time from the project portal.</p>`,
      buttonLabel: input.projectLink ? "Open Project Portal" : undefined,
      actionLink: input.projectLink,
      footerHtml: CLIENT_FOOTER_HTML
    });
    const text = `Your meeting request for ${input.projectName} was declined.\nPlease choose another time from the project portal.${projectText}`;
    return { subject, html, text };
  }

  if (input.kind === "meeting_reminder_20m") {
    const subject = `Meeting starting soon: ${input.projectName}`;
    const html = renderEmailLayout({
      headline: `Meeting Reminder`,
      bodyHtml: `<p>This is a reminder that your meeting with <strong>${input.freelancerName || "the freelancer"}</strong> regarding <strong>${input.projectName}</strong> is starting in 20 minutes.</p><p>${scheduleLine(input)}</p>`,
      buttonLabel: input.meetUrl ? "Join Google Meet" : (input.projectLink ? "Open Project Portal" : undefined),
      actionLink: input.meetUrl ?? input.projectLink,
      footerHtml: CLIENT_FOOTER_HTML
    });
    const text = `This is a reminder that your meeting with ${input.freelancerName || "the freelancer"} regarding ${input.projectName} is starting in 20 minutes.\n${scheduleLine(input)}${meetText}${projectText}`;
    return { subject, html, text };
  }

  const subject = `Time no longer available for ${input.projectName}`;
  const html = renderEmailLayout({
    headline: `Time Unavailable`,
    bodyHtml: `<p>The requested slot for <strong>${input.projectName}</strong> is no longer available.</p><p>Please reschedule using the project portal.</p>`,
    buttonLabel: input.projectLink ? "Open Project Portal" : undefined,
    actionLink: input.projectLink,
    footerHtml: CLIENT_FOOTER_HTML
  });
  const text = `The requested slot for ${input.projectName} is no longer available.\nPlease reschedule using the project portal.${projectText}`;
  return { subject, html, text };
}
