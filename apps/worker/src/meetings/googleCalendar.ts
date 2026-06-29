import type { Env } from "../env";
import { getGoogleAccessToken } from "../auth/googleAccessToken";

export type CreateCalendarMeetingInput = {
  projectName: string;
  freelancerName: string;
  freelancerEmail: string;
  clientName: string;
  clientEmail: string;
  requestedStartAt: string;
  requestedEndAt: string;
  requestedTimezone: string;
  projectLink: string;
};

export type CreatedCalendarMeeting = {
  calendarEventId: string;
  calendarHtmlLink?: string;
  meetUrl: string;
};

type GoogleCalendarEventResponse = {
  id?: string;
  htmlLink?: string;
  hangoutLink?: string;
  conferenceData?: {
    entryPoints?: Array<{
      entryPointType?: string;
      uri?: string;
    }>;
  };
};

function meetingUrlFrom(body: GoogleCalendarEventResponse) {
  const conferenceUrl = body.conferenceData?.entryPoints?.find((entryPoint) => entryPoint.entryPointType === "video")?.uri;
  return conferenceUrl ?? body.hangoutLink;
}

export async function createCalendarMeeting(
  env: Env,
  input: CreateCalendarMeetingInput
): Promise<CreatedCalendarMeeting> {
  if (!env.GOOGLE_CALENDAR_ID) {
    throw new Error("Google meeting integration is not configured.");
  }

  const token = await getGoogleAccessToken(
    env,
    "https://www.googleapis.com/auth/calendar",
    env.GOOGLE_CALENDAR_DELEGATED_USER
  );
  const requestId = crypto.randomUUID();
  const body = {
    summary: `${input.projectName} meeting`,
    description: [
      `Freelancer: ${input.freelancerName} <${input.freelancerEmail}>`,
      `Client: ${input.clientName} <${input.clientEmail}>`,
      `Project: ${input.projectLink}`
    ].join("\n"),
    start: {
      dateTime: input.requestedStartAt,
      timeZone: input.requestedTimezone
    },
    end: {
      dateTime: input.requestedEndAt,
      timeZone: input.requestedTimezone
    },
    conferenceData: {
      createRequest: {
        requestId,
        conferenceSolutionKey: {
          type: "hangoutsMeet"
        }
      }
    }
  };

  const response = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(env.GOOGLE_CALENDAR_ID)}/events?conferenceDataVersion=1&sendUpdates=none`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json"
      },
      body: JSON.stringify(body)
    }
  );

  if (!response.ok) {
    const details = await response.text().catch(() => "(unreadable body)");
    throw new Error(`Google meeting creation failed with ${response.status}: ${details}`);
  }

  const created = (await response.json()) as GoogleCalendarEventResponse;
  const meetUrl = meetingUrlFrom(created);

  if (!created.id || !meetUrl) {
    throw new Error("Google meeting creation completed without a Meet link.");
  }

  return {
    calendarEventId: created.id,
    calendarHtmlLink: created.htmlLink,
    meetUrl
  };
}
