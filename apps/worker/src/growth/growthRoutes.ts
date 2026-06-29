import {
  createInvoiceSchema,
  type CreateMeetingRequest,
  clientSummarySchema,
  createMeetingRequestSchema,
  createDashboardReminderSchema,
  createProjectSchema,
  dashboardReminderSchema,
  dashboardSummarySchema,
  invoiceSettingsSchema,
  invoiceSchema,
  leadClientConversionSchema,
  meetingNotificationSchema,
  createSourceSpendPlanSchema,
  updateSourceSpendPlanSchema,
  createLeadSchema,
  createLeadSourceSchema,
  updateInvoiceSchema,
  updateInvoiceSettingsSchema,
  updateLeadSchema,
  updateLeadSourceSchema,
  updatePipelineLeadSchema,
  type CreateInvoice,
  type CreateDashboardReminder,
  type CreateSourceSpendPlan,
  type CreateProject,
  type CreateLead,
  type CreateLeadSource,
  type ClientSummary,
  type DashboardReminder,
  type DashboardSummary,
  type Invoice,
  type InvoiceSettings,
  type Lead,
  type LeadClientConversion,
  type LeadSource,
  type MeetingNotification,
  type Project,
  type SourceSpendPlan,
  type SourceSpendSummary,
  type UpdateInvoice,
  type UpdateInvoiceSettings,
  type UpdateDashboardReminder,
  updateDashboardReminderSchema,
  type UpdateSourceSpendPlan,
  type UpdateLead,
  type UpdateLeadSource,
  type UpdatePipelineLead
} from "@centralee/shared";
import type { Env } from "../env";
import { errorResponse, jsonResponse } from "../responses";
import {
  verifyFirebaseToken as defaultVerifyFirebaseToken,
  type VerifiedFirebaseUser
} from "../auth/firebaseIdentity";
import { createFirestoreAuthStore, type AuthStore } from "../auth/firestoreAuthStore";
import { createFirestoreGrowthStore } from "./firestoreGrowthStore";
import {
  createCalendarMeeting as defaultCreateCalendarMeeting,
  type CreateCalendarMeetingInput,
  type CreatedCalendarMeeting
} from "../meetings/googleCalendar";
import {
  sendMeetingEmail as defaultSendMeetingEmail,
  type SendMeetingEmailInput
} from "../meetings/zeptomail";

type ConfirmMeetingResult = {
  confirmed: MeetingNotification;
  autoDeclined: MeetingNotification[];
};

type WorkspaceNotificationRecipient = {
  name: string;
  email?: string;
  timezone: string;
};

export type GrowthStore = {
  getWorkspaceNotificationRecipient(workspaceId: string): Promise<WorkspaceNotificationRecipient>;
  getPublicProjectPortal(workspaceId: string, projectSlug: string): Promise<{
    projectId: string;
    projectName: string;
    projectSlug: string;
    clientName?: string;
    meetingBookingEnabled: boolean;
    meetingAvailability: InvoiceSettings["meetingAvailability"];
    workspaceTimeZone: string;
  } | null>;
  createPublicMeetingRequest(workspaceId: string, projectSlug: string, input: CreateMeetingRequest): Promise<MeetingNotification>;
  listMeetingNotifications(workspaceId: string): Promise<MeetingNotification[]>;
  listMeetings(workspaceId: string): Promise<MeetingNotification[]>;
  confirmMeeting(workspaceId: string, meetingId: string, userId: string, googleMeetUrl?: string): Promise<ConfirmMeetingResult>;
  declineMeeting(workspaceId: string, meetingId: string, userId: string): Promise<MeetingNotification>;
  getDashboardSummary(workspaceId: string): Promise<DashboardSummary>;
  listDashboardReminders(workspaceId: string): Promise<DashboardReminder[]>;
  createDashboardReminder(workspaceId: string, userId: string, input: CreateDashboardReminder): Promise<DashboardReminder>;
  updateDashboardReminder(workspaceId: string, reminderId: string, userId: string, input: UpdateDashboardReminder): Promise<DashboardReminder>;
  getInvoiceSettings(workspaceId: string): Promise<InvoiceSettings>;
  updateInvoiceSettings(workspaceId: string, userId: string, input: UpdateInvoiceSettings): Promise<InvoiceSettings>;
  listInvoices(workspaceId: string): Promise<Invoice[]>;
  createInvoice(workspaceId: string, userId: string, input: CreateInvoice): Promise<Invoice>;
  updateInvoice(workspaceId: string, invoiceId: string, userId: string, input: UpdateInvoice): Promise<Invoice>;
  listProjects(workspaceId: string): Promise<Project[]>;
  createProject(workspaceId: string, userId: string, input: CreateProject): Promise<Project>;
  listClients(workspaceId: string): Promise<ClientSummary>;
  listLeadSources(workspaceId: string): Promise<LeadSource[]>;
  createLeadSource(workspaceId: string, userId: string, input: CreateLeadSource): Promise<LeadSource>;
  updateLeadSource(workspaceId: string, sourceId: string, userId: string, input: UpdateLeadSource): Promise<LeadSource>;
  deleteLeadSource(workspaceId: string, sourceId: string, userId: string): Promise<LeadSource>;
  listSourceSpendPlans(workspaceId: string, sourceId: string): Promise<SourceSpendPlan[]>;
  createSourceSpendPlan(workspaceId: string, sourceId: string, userId: string, input: CreateSourceSpendPlan): Promise<SourceSpendPlan>;
  updateSourceSpendPlan(workspaceId: string, sourceId: string, planId: string, userId: string, input: UpdateSourceSpendPlan): Promise<SourceSpendPlan>;
  deleteSourceSpendPlan(workspaceId: string, sourceId: string, planId: string, userId: string): Promise<SourceSpendPlan>;
  listSourceSpendSummary(workspaceId: string, month: string): Promise<SourceSpendSummary>;
  listLeads(workspaceId: string): Promise<Lead[]>;
  createLead(workspaceId: string, userId: string, input: CreateLead): Promise<Lead>;
  updateLead(workspaceId: string, leadId: string, userId: string, input: UpdateLead): Promise<Lead>;
  deleteLead(workspaceId: string, leadId: string, userId: string): Promise<Lead>;
  promoteLeadToPipeline(workspaceId: string, leadId: string, userId: string): Promise<Lead>;
  listPipeline(workspaceId: string): Promise<Lead[]>;
  updatePipelineLead(workspaceId: string, leadId: string, userId: string, input: UpdatePipelineLead): Promise<Lead>;
  convertLeadToClient(workspaceId: string, leadId: string, userId: string): Promise<LeadClientConversion>;
};

type GrowthRouteDependencies = {
  verifyFirebaseToken?: typeof defaultVerifyFirebaseToken;
  authStore?: Pick<AuthStore, "getProfile">;
  store?: GrowthStore;
  createCalendarMeeting?: (env: Env, input: CreateCalendarMeetingInput) => Promise<CreatedCalendarMeeting>;
  sendMeetingEmail?: (env: Env, input: SendMeetingEmailInput) => Promise<unknown>;
};

function bearerToken(request: Request) {
  const authorization = request.headers.get("authorization");
  return authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : null;
}

async function workspaceContext(
  request: Request,
  env: Env,
  verifyFirebaseToken: typeof defaultVerifyFirebaseToken,
  authStore: Pick<AuthStore, "getProfile">
): Promise<{ user: VerifiedFirebaseUser; workspaceId: string } | Response> {
  const token = bearerToken(request);

  if (!token) {
    return errorResponse("missing_authorization", "Missing Authorization bearer token.", 401);
  }

  let user: VerifiedFirebaseUser;
  try {
    user = await verifyFirebaseToken(env, token);
  } catch {
    return errorResponse("invalid_authorization", "Invalid Authorization bearer token.", 401);
  }

  const profile = await authStore.getProfile(user.uid);

  if (profile?.onboardingStatus !== "complete" || !profile.username) {
    return errorResponse("forbidden", "Complete onboarding before using workspace data.", 403);
  }

  return { user, workspaceId: profile.username };
}

async function jsonBody(request: Request) {
  return request.json().catch(() => null);
}

function pathParts(pathname: string) {
  return pathname.split("/").filter(Boolean);
}

function isResponse(value: unknown): value is Response {
  return value instanceof Response;
}

function projectSlugFromName(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function projectPortalLink(env: Env, workspaceId: string, meeting: Pick<MeetingNotification, "projectName" | "projectSlug">) {
  const slug = meeting.projectSlug ?? projectSlugFromName(meeting.projectName);
  return `${env.PUBLIC_APP_URL}/projects/${workspaceId}/${slug}`;
}

async function deliverMeetingEmail(
  env: Env,
  sendMeetingEmail: (env: Env, input: SendMeetingEmailInput) => Promise<unknown>,
  input: SendMeetingEmailInput
) {
  try {
    await sendMeetingEmail(env, input);
  } catch (error) {
    console.error("[meetings/email] send failed:", error instanceof Error ? error.message : error);
  }
}

export async function routePublicGrowthRequest(
  request: Request,
  env: Env,
  dependencies: Pick<GrowthRouteDependencies, "store" | "sendMeetingEmail"> = {}
): Promise<Response> {
  const url = new URL(request.url);
  const parts = pathParts(url.pathname);
  const store = dependencies.store ?? createFirestoreGrowthStore(env);
  const sendMeetingEmail = dependencies.sendMeetingEmail ?? defaultSendMeetingEmail;

  if (parts[0] === "v1" && parts[1] === "public" && parts[2] === "projects" && parts[3] && parts[4] && parts.length === 5) {
    if (request.method !== "GET") {
      return errorResponse("method_not_allowed", "Use GET for public project portal lookups.", 405);
    }

    const project = await store.getPublicProjectPortal(parts[3], parts[4]);

    if (!project) {
      return errorResponse("not_found", "Project portal not found.", 404);
    }

    return jsonResponse(project);
  }

  if (parts[0] === "v1" && parts[1] === "public" && parts[2] === "projects" && parts[3] && parts[4] && parts[5] === "meetings" && parts.length === 6) {
    if (request.method !== "POST") {
      return errorResponse("method_not_allowed", "Use POST for public project meeting requests.", 405);
    }

    const parsed = createMeetingRequestSchema.safeParse(await jsonBody(request));

    if (!parsed.success) {
      return errorResponse("validation_error", "Check the meeting request fields and try again.", 400);
    }

    try {
      const meeting = meetingNotificationSchema.parse(await store.createPublicMeetingRequest(parts[3], parts[4], parsed.data));
      const recipient = await store.getWorkspaceNotificationRecipient(parts[3]);

      if (recipient.email) {
        await deliverMeetingEmail(env, sendMeetingEmail, {
          kind: "meeting_request",
          to: recipient.email,
          subject: `New meeting request for ${meeting.projectName}`,
          freelancerName: recipient.name,
          clientName: meeting.clientName,
          projectName: meeting.projectName,
          projectLink: projectPortalLink(env, parts[3], meeting),
          requestedStartAt: meeting.requestedStartAt,
          requestedEndAt: meeting.requestedEndAt,
          requestedTimezone: meeting.requestedTimezone
        });
      }

      return jsonResponse(meeting);
    } catch (error) {
      return errorResponse(
        "validation_error",
        error instanceof Error ? error.message : "Could not create that meeting request.",
        400
      );
    }
  }

  return errorResponse("not_found", "Public route not found.", 404, { path: url.pathname });
}

export async function routeGrowthRequest(
  request: Request,
  env: Env,
  dependencies: GrowthRouteDependencies = {}
): Promise<Response> {
  const url = new URL(request.url);
  const verifyFirebaseToken = dependencies.verifyFirebaseToken ?? defaultVerifyFirebaseToken;
  const authStore = dependencies.authStore ?? createFirestoreAuthStore(env);
  const store = dependencies.store ?? createFirestoreGrowthStore(env);
  const createCalendarMeeting = dependencies.createCalendarMeeting ?? defaultCreateCalendarMeeting;
  const sendMeetingEmail = dependencies.sendMeetingEmail ?? defaultSendMeetingEmail;
  const context = await workspaceContext(request, env, verifyFirebaseToken, authStore);

  if (isResponse(context)) {
    return context;
  }

  const { user, workspaceId } = context;
  const parts = pathParts(url.pathname);

  try {
    if (url.pathname === "/v1/notifications") {
      if (request.method !== "GET") {
        return errorResponse("method_not_allowed", "Use GET for notifications.", 405);
      }

      return jsonResponse((await store.listMeetingNotifications(workspaceId)).map((item) => meetingNotificationSchema.parse(item)));
    }

    if (url.pathname === "/v1/meetings") {
      if (request.method !== "GET") {
        return errorResponse("method_not_allowed", "Use GET for meetings.", 405);
      }

      return jsonResponse((await store.listMeetings(workspaceId)).map((item) => meetingNotificationSchema.parse(item)));
    }

    if (url.pathname === "/v1/projects") {
      if (request.method === "GET") {
        return jsonResponse(await store.listProjects(workspaceId));
      }

      if (request.method === "POST") {
        const parsed = createProjectSchema.safeParse(await jsonBody(request));

        if (!parsed.success) {
          return errorResponse("validation_error", "Check the project fields and try again.", 400);
        }

        return jsonResponse(await store.createProject(workspaceId, user.uid, parsed.data));
      }

      return errorResponse("method_not_allowed", "Use GET or POST for projects.", 405);
    }

    if (url.pathname === "/v1/dashboard") {
      if (request.method !== "GET") {
        return errorResponse("method_not_allowed", "Use GET for dashboard summaries.", 405);
      }

      return jsonResponse(dashboardSummarySchema.parse(await store.getDashboardSummary(workspaceId)));
    }

    if (url.pathname === "/v1/dashboard/reminders") {
      if (request.method === "GET") {
        return jsonResponse((await store.listDashboardReminders(workspaceId)).map((reminder) => dashboardReminderSchema.parse(reminder)));
      }

      if (request.method === "POST") {
        const parsed = createDashboardReminderSchema.safeParse(await jsonBody(request));

        if (!parsed.success) {
          return errorResponse("validation_error", "Check the reminder fields and try again.", 400);
        }

        return jsonResponse(dashboardReminderSchema.parse(await store.createDashboardReminder(workspaceId, user.uid, parsed.data)));
      }

      return errorResponse("method_not_allowed", "Use GET or POST for dashboard reminders.", 405);
    }

    if (url.pathname === "/v1/settings") {
      if (request.method === "GET") {
        return jsonResponse(invoiceSettingsSchema.parse(await store.getInvoiceSettings(workspaceId)));
      }

      if (request.method === "PATCH") {
        const parsed = updateInvoiceSettingsSchema.safeParse(await jsonBody(request));

        if (!parsed.success) {
          return errorResponse("validation_error", "Check the settings fields and try again.", 400);
        }

        return jsonResponse(invoiceSettingsSchema.parse(await store.updateInvoiceSettings(workspaceId, user.uid, parsed.data)));
      }

      return errorResponse("method_not_allowed", "Use GET or PATCH for settings.", 405);
    }

    if (url.pathname === "/v1/invoices") {
      if (request.method === "GET") {
        return jsonResponse((await store.listInvoices(workspaceId)).map((invoice) => invoiceSchema.parse(invoice)));
      }

      if (request.method === "POST") {
        const parsed = createInvoiceSchema.safeParse(await jsonBody(request));

        if (!parsed.success) {
          return errorResponse("validation_error", "Check the invoice fields and try again.", 400);
        }

        return jsonResponse(invoiceSchema.parse(await store.createInvoice(workspaceId, user.uid, parsed.data)));
      }

      return errorResponse("method_not_allowed", "Use GET or POST for invoices.", 405);
    }

    if (url.pathname === "/v1/lead-sources") {
      if (request.method === "GET") {
        return jsonResponse(await store.listLeadSources(workspaceId));
      }

      if (request.method === "POST") {
        const parsed = createLeadSourceSchema.safeParse(await jsonBody(request));

        if (!parsed.success) {
          return errorResponse("validation_error", "Check the lead source fields and try again.", 400);
        }

        return jsonResponse(await store.createLeadSource(workspaceId, user.uid, parsed.data));
      }

      return errorResponse("method_not_allowed", "Use GET or POST for lead sources.", 405);
    }

    if (url.pathname === "/v1/clients") {
      if (request.method !== "GET") {
        return errorResponse("method_not_allowed", "Use GET for client summaries.", 405);
      }

      return jsonResponse(clientSummarySchema.parse(await store.listClients(workspaceId)));
    }

    if (parts[0] === "v1" && parts[1] === "lead-sources" && parts[2] && parts.length === 3) {
      if (request.method === "DELETE") {
        return jsonResponse(await store.deleteLeadSource(workspaceId, parts[2], user.uid));
      }

      if (request.method === "PATCH") {
        const parsed = updateLeadSourceSchema.safeParse(await jsonBody(request));

        if (!parsed.success) {
          return errorResponse("validation_error", "Check the lead source fields and try again.", 400);
        }

        return jsonResponse(await store.updateLeadSource(workspaceId, parts[2], user.uid, parsed.data));
      }

      return errorResponse("method_not_allowed", "Use PATCH or DELETE for lead source updates.", 405);
    }

    if (parts[0] === "v1" && parts[1] === "invoices" && parts[2] && parts.length === 3) {
      if (request.method !== "PATCH") {
        return errorResponse("method_not_allowed", "Use PATCH for invoice updates.", 405);
      }

      const parsed = updateInvoiceSchema.safeParse(await jsonBody(request));

      if (!parsed.success) {
        return errorResponse("validation_error", "Check the invoice fields and try again.", 400);
      }

      return jsonResponse(invoiceSchema.parse(await store.updateInvoice(workspaceId, parts[2], user.uid, parsed.data)));
    }

    if (parts[0] === "v1" && parts[1] === "meetings" && parts[2] && parts[3] === "confirm" && parts.length === 4) {
      if (request.method !== "POST") {
        return errorResponse("method_not_allowed", "Use POST for meeting confirmations.", 405);
      }

      const currentMeeting = (await store.listMeetings(workspaceId)).find((meeting) => meeting.id === parts[2]);

      if (!currentMeeting) {
        return errorResponse("not_found", "Meeting not found.", 404);
      }

      const recipient = await store.getWorkspaceNotificationRecipient(workspaceId);

      if (!user.email) {
        return errorResponse("validation_error", "Your account is missing an email address for meeting scheduling.", 400);
      }

      let calendarMeeting: CreatedCalendarMeeting;
      try {
        calendarMeeting = await createCalendarMeeting(env, {
          projectName: currentMeeting.projectName,
          freelancerName: recipient.name,
          freelancerEmail: user.email,
          clientName: currentMeeting.clientName,
          clientEmail: currentMeeting.clientEmail,
          requestedStartAt: currentMeeting.requestedStartAt,
          requestedEndAt: currentMeeting.requestedEndAt,
          requestedTimezone: currentMeeting.requestedTimezone,
          projectLink: projectPortalLink(env, workspaceId, currentMeeting)
        });
      } catch (error) {
        console.error("[meetings/calendar] create failed:", error instanceof Error ? error.message : error);
        return errorResponse("provider_error", "Google meeting scheduling is not configured right now.", 502);
      }

      const result = await store.confirmMeeting(workspaceId, parts[2], user.uid, calendarMeeting.meetUrl);
      const confirmedMeeting = meetingNotificationSchema.parse(result.confirmed);

      await deliverMeetingEmail(env, sendMeetingEmail, {
        kind: "meeting_confirmed",
        to: confirmedMeeting.clientEmail,
        freelancerName: recipient.name,
        clientName: confirmedMeeting.clientName,
        projectName: confirmedMeeting.projectName,
        projectLink: projectPortalLink(env, workspaceId, confirmedMeeting),
        requestedStartAt: confirmedMeeting.requestedStartAt,
        requestedEndAt: confirmedMeeting.requestedEndAt,
        requestedTimezone: confirmedMeeting.requestedTimezone,
        meetUrl: confirmedMeeting.googleMeetUrl
      });
      await deliverMeetingEmail(env, sendMeetingEmail, {
        kind: "meeting_confirmed",
        to: user.email,
        freelancerName: recipient.name,
        clientName: confirmedMeeting.clientName,
        projectName: confirmedMeeting.projectName,
        projectLink: projectPortalLink(env, workspaceId, confirmedMeeting),
        requestedStartAt: confirmedMeeting.requestedStartAt,
        requestedEndAt: confirmedMeeting.requestedEndAt,
        requestedTimezone: confirmedMeeting.requestedTimezone,
        meetUrl: confirmedMeeting.googleMeetUrl
      });

      for (const autoDeclined of result.autoDeclined) {
        const parsedAutoDeclined = meetingNotificationSchema.parse(autoDeclined);
        await deliverMeetingEmail(env, sendMeetingEmail, {
          kind: "meeting_auto_declined",
          to: parsedAutoDeclined.clientEmail,
          freelancerName: recipient.name,
          clientName: parsedAutoDeclined.clientName,
          projectName: parsedAutoDeclined.projectName,
          projectLink: projectPortalLink(env, workspaceId, parsedAutoDeclined),
          requestedStartAt: parsedAutoDeclined.requestedStartAt,
          requestedEndAt: parsedAutoDeclined.requestedEndAt,
          requestedTimezone: parsedAutoDeclined.requestedTimezone
        });
      }

      return jsonResponse(confirmedMeeting);
    }

    if (parts[0] === "v1" && parts[1] === "meetings" && parts[2] && parts[3] === "decline" && parts.length === 4) {
      if (request.method !== "POST") {
        return errorResponse("method_not_allowed", "Use POST for meeting declines.", 405);
      }

      const declinedMeeting = meetingNotificationSchema.parse(await store.declineMeeting(workspaceId, parts[2], user.uid));
      const recipient = await store.getWorkspaceNotificationRecipient(workspaceId);

      await deliverMeetingEmail(env, sendMeetingEmail, {
        kind: "meeting_declined",
        to: declinedMeeting.clientEmail,
        freelancerName: recipient.name,
        clientName: declinedMeeting.clientName,
        projectName: declinedMeeting.projectName,
        projectLink: projectPortalLink(env, workspaceId, declinedMeeting),
        requestedStartAt: declinedMeeting.requestedStartAt,
        requestedEndAt: declinedMeeting.requestedEndAt,
        requestedTimezone: declinedMeeting.requestedTimezone
      });

      return jsonResponse(declinedMeeting);
    }

    if (parts[0] === "v1" && parts[1] === "dashboard" && parts[2] === "reminders" && parts[3] && parts.length === 4) {
      if (request.method !== "PATCH") {
        return errorResponse("method_not_allowed", "Use PATCH for dashboard reminder updates.", 405);
      }

      const parsed = updateDashboardReminderSchema.safeParse(await jsonBody(request));

      if (!parsed.success) {
        return errorResponse("validation_error", "Check the reminder fields and try again.", 400);
      }

      return jsonResponse(dashboardReminderSchema.parse(await store.updateDashboardReminder(workspaceId, parts[3], user.uid, parsed.data)));
    }

    if (parts[0] === "v1" && parts[1] === "lead-sources" && parts[2] && parts[3] === "spend-plans" && parts.length === 4) {
      if (request.method === "GET") {
        return jsonResponse(await store.listSourceSpendPlans(workspaceId, parts[2]));
      }

      if (request.method === "POST") {
        const parsed = createSourceSpendPlanSchema.safeParse(await jsonBody(request));

        if (!parsed.success) {
          return errorResponse("validation_error", "Check the spend plan fields and try again.", 400);
        }

        return jsonResponse(await store.createSourceSpendPlan(workspaceId, parts[2], user.uid, parsed.data));
      }

      return errorResponse("method_not_allowed", "Use GET or POST for source spend plans.", 405);
    }

    if (parts[0] === "v1" && parts[1] === "lead-sources" && parts[2] && parts[3] === "spend-plans" && parts[4] && parts.length === 5) {
      if (request.method === "DELETE") {
        return jsonResponse(await store.deleteSourceSpendPlan(workspaceId, parts[2], parts[4], user.uid));
      }

      if (request.method === "PATCH") {
        const parsed = updateSourceSpendPlanSchema.safeParse(await jsonBody(request));

        if (!parsed.success) {
          return errorResponse("validation_error", "Check the spend plan fields and try again.", 400);
        }

        return jsonResponse(await store.updateSourceSpendPlan(workspaceId, parts[2], parts[4], user.uid, parsed.data));
      }

      return errorResponse("method_not_allowed", "Use PATCH or DELETE for source spend plan updates.", 405);
    }

    if (url.pathname === "/v1/leads") {
      if (request.method === "GET") {
        return jsonResponse(await store.listLeads(workspaceId));
      }

      if (request.method === "POST") {
        const parsed = createLeadSchema.safeParse(await jsonBody(request));

        if (!parsed.success) {
          return errorResponse("validation_error", "Check the lead fields and try again.", 400);
        }

        return jsonResponse(await store.createLead(workspaceId, user.uid, parsed.data));
      }

      return errorResponse("method_not_allowed", "Use GET or POST for leads.", 405);
    }

    if (parts[0] === "v1" && parts[1] === "leads" && parts[2] && parts[3] === "pipeline" && parts.length === 4) {
      if (request.method !== "POST") {
        return errorResponse("method_not_allowed", "Use POST to push a lead into the pipeline.", 405);
      }

      return jsonResponse(await store.promoteLeadToPipeline(workspaceId, parts[2], user.uid));
    }

    if (parts[0] === "v1" && parts[1] === "leads" && parts[2] && parts.length === 3) {
      if (request.method === "DELETE") {
        return jsonResponse(await store.deleteLead(workspaceId, parts[2], user.uid));
      }

      if (request.method !== "PATCH") {
        return errorResponse("method_not_allowed", "Use PATCH or DELETE for lead updates.", 405);
      }

      const parsed = updateLeadSchema.safeParse(await jsonBody(request));

      if (!parsed.success) {
        return errorResponse("validation_error", "Check the lead fields and try again.", 400);
      }

      return jsonResponse(await store.updateLead(workspaceId, parts[2], user.uid, parsed.data));
    }

    if (url.pathname === "/v1/pipeline") {
      if (request.method === "GET") {
        return jsonResponse(await store.listPipeline(workspaceId));
      }

      return errorResponse("method_not_allowed", "Use GET for pipeline lookup.", 405);
    }

    if (url.pathname === "/v1/pipeline/spend-summary") {
      if (request.method !== "GET") {
        return errorResponse("method_not_allowed", "Use GET for pipeline spend summary lookup.", 405);
      }

      const requestedMonth = url.searchParams.get("month");
      const defaultMonth = new Date().toISOString().slice(0, 7);
      const month = requestedMonth && /^\d{4}-\d{2}$/.test(requestedMonth) ? requestedMonth : defaultMonth;

      return jsonResponse(await store.listSourceSpendSummary(workspaceId, month));
    }

    if (parts[0] === "v1" && parts[1] === "pipeline" && parts[2] && parts[3] === "convert-to-client" && parts.length === 4) {
      if (request.method !== "POST") {
        return errorResponse("method_not_allowed", "Use POST to convert a won lead into a client.", 405);
      }

      const conversion = await store.convertLeadToClient(workspaceId, parts[2], user.uid);
      const parsed = leadClientConversionSchema.parse(conversion);
      return jsonResponse(parsed);
    }

    if (parts[0] === "v1" && parts[1] === "pipeline" && parts[2] && parts.length === 3) {
      if (request.method !== "PATCH") {
        return errorResponse("method_not_allowed", "Use PATCH for pipeline updates.", 405);
      }

      const parsed = updatePipelineLeadSchema.safeParse(await jsonBody(request));

      if (!parsed.success) {
        return errorResponse("validation_error", "Check the pipeline fields and try again.", 400);
      }

      return jsonResponse(await store.updatePipelineLead(workspaceId, parts[2], user.uid, parsed.data));
    }

    return errorResponse("not_found", "Growth route not found.", 404, { path: url.pathname });
  } catch (err) {
    console.error("[growth] store error:", err instanceof Error ? err.message : err);
    return errorResponse("provider_error", "Could not complete that pipeline request. Please try again.", 502);
  }
}
