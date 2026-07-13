import type { Env } from "./env";
import { createFirestoreGrowthStore } from "./growth/firestoreGrowthStore";
import { sendMeetingEmail } from "./meetings/zeptomail";
import { sendWorkspaceEmail } from "./mail/zeptomail";
import { getGoogleAccessToken } from "./auth/googleAccessToken";
import { checkEmailQuota, getWorkspaceBillingContext, consumeEmail } from "./billing/entitlements";
import { getAutomationSettings } from "./billing/automationSettingsRoutes";

function h(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
}

function dayDistance(value: string, now: Date) {
  return Math.floor((new Date(`${value}T00:00:00Z`).getTime() - Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())) / 86_400_000);
}

function ageInDays(value: string | undefined, now: Date) {
  return value ? Math.floor((now.getTime() - new Date(value).getTime()) / 86_400_000) : -1;
}

function nextRecurringDate(value: string, recurrence: "monthly" | "quarterly" | "annual") {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + (recurrence === "monthly" ? 1 : recurrence === "quarterly" ? 3 : 12));
  return date.toISOString().slice(0, 10);
}

function moveDueDate(issueDate: string, dueDate: string, nextIssueDate: string) {
  const terms = Math.max(0, Math.round((new Date(`${dueDate}T00:00:00Z`).getTime() - new Date(`${issueDate}T00:00:00Z`).getTime()) / 86_400_000));
  const next = new Date(`${nextIssueDate}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + terms);
  return next.toISOString().slice(0, 10);
}

function automationDocumentUrl(env: Env, key: string) {
  return `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/automationDispatches/${key.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
}

async function claimAutomation(env: Env, key: string) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  const documentId = key.replace(/[^a-zA-Z0-9_-]/g, "_");
  const collectionUrl = automationDocumentUrl(env, documentId).slice(0, -(documentId.length + 1));
  const response = await fetch(`${collectionUrl}?documentId=${encodeURIComponent(documentId)}`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ fields: { claimedAt: { timestampValue: new Date().toISOString() } } })
  });
  if (response.status === 409) return false;
  if (!response.ok) throw new Error(`Automation claim failed with ${response.status}`);
  return true;
}

async function releaseAutomation(env: Env, key: string) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  await fetch(automationDocumentUrl(env, key), { method: "DELETE", headers: { authorization: `Bearer ${token}` } });
}

async function deliverAutomation(env: Env, workspaceId: string, canEmail: boolean, key: string, message: { to: string; subject: string; html: string; text: string }) {
  if (!canEmail) return;
  if (!await claimAutomation(env, key)) return;
  try { await consumeEmail(env, workspaceId); await sendWorkspaceEmail(env, message); } catch (error) { await releaseAutomation(env, key); throw error; }
}

export async function processWorkflowAutomations(env: Env) {
  const store = createFirestoreGrowthStore(env);
  const workspaces = await store.listWorkspaces();
  const now = new Date();

  for (const workspaceId of workspaces) {
    try {
      const [ctx, automationSettings] = await Promise.all([
        getWorkspaceBillingContext(env, workspaceId),
        getAutomationSettings(env, workspaceId)
      ]);
      if (!ctx.entitlements.automatedFollowUps) continue;
      const canEmail = !checkEmailQuota(ctx);
      const [recipient, invoices, proposals, contracts] = await Promise.all([
        store.getWorkspaceNotificationRecipient(workspaceId),
        store.listInvoices(workspaceId),
        store.listProposals(workspaceId),
        store.listContracts(workspaceId)
      ]);

      if (ctx.entitlements.recurringInvoices && automationSettings.recurringInvoicesEnabled) {
        for (const invoice of invoices) {
          if (!invoice.recurringActive || invoice.recurrence === "none" || !invoice.nextIssueDate || dayDistance(invoice.nextIssueDate, now) > 0) continue;
          const key = `${workspaceId}_recurring_invoice_${invoice.id}_${invoice.nextIssueDate}`;
          if (!await claimAutomation(env, key)) continue;
          try {
            await store.createInvoice(workspaceId, ctx.workspaceId, {
              linkedMode: invoice.linkedMode,
              clientId: invoice.clientId,
              proposalId: invoice.proposalId,
              projectId: invoice.projectId,
              contractId: invoice.contractId,
              issueDate: invoice.nextIssueDate,
              dueDate: moveDueDate(invoice.issueDate, invoice.dueDate, invoice.nextIssueDate),
              currency: invoice.currency,
              lineItems: invoice.lineItems.map(({ id: _id, ...line }) => line),
              paymentParts: [],
              subtotal: invoice.subtotal,
              taxTotal: invoice.taxTotal,
              discountTotal: invoice.discountTotal,
              total: invoice.total,
              notes: invoice.notes,
              selectedPaymentMethodIds: invoice.selectedPaymentMethodIds,
              recipientSnapshot: invoice.recipientSnapshot,
              senderSnapshot: invoice.senderSnapshot,
              paymentMethodsSnapshot: invoice.paymentMethodsSnapshot,
              defaultsSnapshot: invoice.defaultsSnapshot,
              status: "draft",
              recurringSourceId: invoice.id,
              recurrence: "none",
              recurringActive: false
            });
            await store.updateInvoice(workspaceId, invoice.id, ctx.workspaceId, { nextIssueDate: nextRecurringDate(invoice.nextIssueDate, invoice.recurrence) });
          } catch (error) {
            await releaseAutomation(env, key);
            throw error;
          }
        }
      }

      for (const invoice of invoices) {
        if (!["sent", "overdue"].includes(invoice.status) || !invoice.recipientSnapshot.email) continue;
        const distance = dayDistance(invoice.dueDate, now);
        const stage = distance === 3 ? "due_3d" : distance === 0 ? "due_today" : [-1, -3, -7].includes(distance) ? `overdue_${Math.abs(distance)}d` : null;
        if (!stage) continue;
        const overdue = distance < 0;
        await deliverAutomation(env, workspaceId, canEmail, `${workspaceId}_invoice_${invoice.id}_${stage}`, {
          to: invoice.recipientSnapshot.email,
          subject: overdue ? `Invoice ${invoice.invoiceNumber} is overdue` : `Invoice ${invoice.invoiceNumber} is due ${distance === 0 ? "today" : "soon"}`,
          html: `<p>Hi ${h(invoice.recipientSnapshot.name)},</p><p>This is a reminder that invoice <strong>${h(invoice.invoiceNumber)}</strong> for ${h(invoice.currency)} ${invoice.total.toLocaleString()} is ${overdue ? `${Math.abs(distance)} day${distance === -1 ? "" : "s"} overdue` : distance === 0 ? "due today" : "due in 3 days"}.</p><p>Please use the payment instructions on the invoice. If payment is already on its way, no action is needed.</p><p>— ${h(recipient.name)}</p>`,
          text: `Hi ${invoice.recipientSnapshot.name}, invoice ${invoice.invoiceNumber} for ${invoice.currency} ${invoice.total.toLocaleString()} is ${overdue ? `${Math.abs(distance)} days overdue` : distance === 0 ? "due today" : "due in 3 days"}. If payment is already on its way, no action is needed. — ${recipient.name}`
        });
      }

      for (const proposal of proposals) {
        const age = ageInDays(proposal.updatedAt ?? proposal.createdAt, now);
        if (proposal.status !== "sent" || !proposal.contactEmail || ![2, 5].includes(age)) continue;
        await deliverAutomation(env, workspaceId, canEmail, `${workspaceId}_proposal_${proposal.id}_followup_${age}d`, {
          to: proposal.contactEmail,
          subject: `Following up on ${proposal.title}`,
          html: `<p>Hi ${h(proposal.contactName ?? "there")},</p><p>A quick follow-up on <strong>${h(proposal.title)}</strong>. Let ${h(recipient.name)} know if you have questions or would like any detail clarified.</p>`,
          text: `Hi ${proposal.contactName ?? "there"}, a quick follow-up on ${proposal.title}. Let ${recipient.name} know if you have questions.`
        });
      }

      for (const contract of contracts) {
        const age = ageInDays(contract.sentAt, now);
        if (contract.status !== "sent" || !contract.recipientEmail || ![2, 5].includes(age)) continue;
        await deliverAutomation(env, workspaceId, canEmail, `${workspaceId}_contract_${contract.id}_followup_${age}d`, {
          to: contract.recipientEmail,
          subject: `Signature reminder: ${contract.title}`,
          html: `<p>Hi ${h(contract.recipientName ?? "there")},</p><p>This is a reminder that <strong>${h(contract.title)}</strong> is waiting for your signature. Please use the secure signing link in the original email.</p><p>— ${h(recipient.name)}</p>`,
          text: `Hi ${contract.recipientName ?? "there"}, ${contract.title} is waiting for your signature. Please use the secure link in the original email. — ${recipient.name}`
        });
      }
    } catch (error) {
      console.error(`[scheduled] Workflow automation failed for ${workspaceId}:`, error);
    }
  }
}

export async function processMeetingReminders(env: Env) {
  const store = createFirestoreGrowthStore(env);
  const workspaces = await store.listWorkspaces();
  const now = new Date().getTime();

  for (const workspaceId of workspaces) {
    try {
      const [ctx, automationSettings] = await Promise.all([
        getWorkspaceBillingContext(env, workspaceId),
        getAutomationSettings(env, workspaceId)
      ]);
      if (!ctx.entitlements.meetingScheduling) continue;
      if (checkEmailQuota(ctx)) continue;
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

        // If meeting is starting within the configured reminder window (+ 5m buffer)
        const windowMs = (automationSettings.meetingReminderMinutes + 5) * 60 * 1000;
        if (timeUntilMeeting > 0 && timeUntilMeeting <= windowMs) {
          console.log(`[scheduled] Sending 20m reminder for meeting ${meeting.id} in workspace ${workspaceId}`);
          
          try {
            // Send to client
            await consumeEmail(env, workspaceId);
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
