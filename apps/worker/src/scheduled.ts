import type { Env } from "./env";
import { createFirestoreGrowthStore } from "./growth/firestoreGrowthStore";
import { sendMeetingEmail } from "./meetings/zeptomail";

export async function processMeetingReminders(env: Env) {
  const store = createFirestoreGrowthStore(env);
  const workspaces = await store.listWorkspaces();
  const now = new Date().getTime();
  const twentyFiveMins = 25 * 60 * 1000;

  for (const workspaceId of workspaces) {
    try {
      const meetings = await store.listMeetings(workspaceId);
      const recipient = await store.getWorkspaceNotificationRecipient(workspaceId).catch(() => null);

      if (!recipient) {
        continue;
      }

      for (const meeting of meetings) {
        if (meeting.status !== "confirmed" || meeting.reminderSent20m) {
          continue;
        }

        const startAt = new Date(meeting.requestedStartAt).getTime();
        const timeUntilMeeting = startAt - now;

        // If meeting is starting in > 0 and <= 25 minutes
        if (timeUntilMeeting > 0 && timeUntilMeeting <= twentyFiveMins) {
          console.log(`[scheduled] Sending 20m reminder for meeting ${meeting.id} in workspace ${workspaceId}`);
          
          try {
            // Send to client
            await sendMeetingEmail(env, {
              kind: "meeting_reminder_20m",
              to: meeting.clientEmail,
              freelancerName: recipient.name,
              clientName: meeting.clientName,
              projectName: meeting.projectName,
              requestedStartAt: meeting.requestedStartAt,
              requestedEndAt: meeting.requestedEndAt,
              requestedTimezone: meeting.requestedTimezone,
              meetUrl: meeting.googleMeetUrl
            });

            // Send to freelancer
            if (recipient.email) {
              await sendMeetingEmail(env, {
                kind: "meeting_reminder_20m",
                to: recipient.email,
                freelancerName: recipient.name,
                clientName: meeting.clientName,
                projectName: meeting.projectName,
                requestedStartAt: meeting.requestedStartAt,
                requestedEndAt: meeting.requestedEndAt,
                requestedTimezone: meeting.requestedTimezone,
                meetUrl: meeting.googleMeetUrl
              });
            }

            await store.markMeetingReminderSent(workspaceId, meeting.id);
          } catch (err) {
            console.error(`[scheduled] Failed to send reminder for meeting ${meeting.id}:`, err);
          }
        }
      }
    } catch (err) {
      console.error(`[scheduled] Failed processing workspace ${workspaceId}:`, err);
    }
  }
}
