import {
  accountingAccountSchema,
  contractSendResponseSchema,
  contractSchema,
  createInvoiceSchema,
  createAccountingAccountSchema,
  createClientSchema,
  createFeedbackRequestSchema,
  createFeedbackFormSchema,
  feedbackRequestSchema,
  feedbackResponseSchema,
  submitFeedbackFormSchema,
  createContractSchema,
  createJournalEntrySchema,
  createMoneyEntrySchema,
  type CreateMeetingRequest,
  clientSummarySchema,
  clientWorkspaceSchema,
  createMeetingRequestSchema,
  createDashboardReminderSchema,
  createProjectSchema,
  updateProjectSchema,
  updateProjectTaskSchema,
  updateProjectSubtaskSchema,
  crmSummarySchema,
  dashboardReminderSchema,
  dashboardSummarySchema,
  invoiceSettingsSchema,
  invoiceSchema,
  journalEntrySchema,
  leadClientConversionSchema,
  meetingNotificationSchema,
  moneyEntrySchema,
  moneySummarySchema,
  proposalConversionSchema,
  proposalSchema,
  pipelineSourcePerformanceSchema,
  publicContractSignatureSchema,
  publicContractSigningSchema,
  publicProposalSignatureSchema,
  senderContractSigningSchema,
  createProposalSchema,
  createSourceSpendPlanSchema,
  updateSourceSpendPlanSchema,
  createLeadSchema,
  createLeadSourceSchema,
  updateInvoiceSchema,
  updateInvoiceSettingsSchema,
  updateLeadSchema,
  updateLeadSourceSchema,
  updatePipelineLeadSchema,
  updateContractSchema,
  type AccountingAccount,
  type Contract,
  type ContractSendResponse,
  type CreateInvoice,
  type CreateAccountingAccount,
  type CreateClient,
  type FeedbackRequest,
  type FeedbackResponse,
  type FeedbackForm,
  type FeedbackFormSubmission,
  type CreateFeedbackForm,
  type CreateContract,
  type CreateDashboardReminder,
  type CreateJournalEntry,
  type CreateMoneyEntry,
  type CreateSourceSpendPlan,
  type CreateProject,
  type CreateProposal,
  type CreateLead,
  type CreateLeadSource,
  type ClientSummary,
  type ClientWorkspace,
  type CrmSummary,
  type DashboardReminder,
  type DashboardSummary,
  type Invoice,
  type InvoiceSettings,
  type JournalEntry,
  type Lead,
  type LeadClientConversion,
  type LeadSource,
  type MeetingNotification,
  platformNotificationSchema,
  type PlatformNotification,
  type MoneyEntry,
  type MoneySummary,
  type Project,
  type Proposal,
  type ProposalConversion,
  type PipelineSourcePerformance,
  type PublicContractSignature,
  type PublicContractSigning,
  type SenderContractSigning,
  type SourceSpendPlan,
  type SourceSpendSummary,
  type UpdateContract,
  type UpdateInvoice,
  type UpdateInvoiceSettings,
  type UpdateProject,
  type UpdateProjectTask,
  type UpdateProjectSubtask,
  type UpdateDashboardReminder,
  updateDashboardReminderSchema,
  type UpdateSourceSpendPlan,
  type UpdateLead,
  type UpdateLeadSource,
  type UpdatePipelineLead,
  type UpdateProposal,
  updateProposalSchema,
  type UpdateClient,
  updateClientSchema,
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
import {
  sendWorkspaceEmail as defaultSendWorkspaceEmail,
  type SendWorkspaceEmailInput
} from "../mail/zeptomail";
import {
  getInvoiceSendEmailTemplate,
  getProposalSendEmailTemplate,
  getProjectSendEmailTemplate,
  getFeedbackRequestEmailTemplate,
  getFeedbackFormEmailTemplate
} from "../mail/workspaceEmailTemplates";
import { getContractSendEmailTemplate } from "../contracts/emailTemplates";
import { consumeEmail, releaseEmail, getWorkspaceBillingContext, checkBillingAccess, checkEntitlement, checkEmailQuota, checkDocumentQuota, checkActiveClientQuota, incrementActiveClients, decrementActiveClients, consumeDocument } from "../billing/entitlements";

type ConfirmMeetingResult = {
  confirmed: MeetingNotification;
  autoDeclined: MeetingNotification[];
};

type PublicSignatureMetadata = {
  ipAddress: string;
  userAgent: string;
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
    deliverables: Array<{
      id: string;
      name: string;
      mimeType: string;
      webViewLink: string;
      size?: string;
      uploadedAt: string;
    }>;
    deliverablesFolderLink?: string;
  } | null>;
  getPublicProposal(workspaceId: string, proposalId: string, publicToken: string): Promise<Proposal | null>;
  acceptPublicProposal(
    workspaceId: string,
    proposalId: string,
    publicToken: string,
    signaturePayload?: { signerName?: string; signerEmail?: string; typedSignature?: string; signatureIp?: string }
  ): Promise<Proposal>;
  declinePublicProposal(workspaceId: string, proposalId: string, publicToken: string): Promise<Proposal>;
  getPublicContractSigning(signingToken: string): Promise<PublicContractSigning | null>;
  signPublicContract(signingToken: string, input: PublicContractSignature, metadata: PublicSignatureMetadata): Promise<Contract>;
  createPublicMeetingRequest(workspaceId: string, projectSlug: string, input: CreateMeetingRequest): Promise<MeetingNotification>;
  listNotifications(workspaceId: string): Promise<PlatformNotification[]>;
  createNotification(workspaceId: string, notification: PlatformNotification): Promise<PlatformNotification>;
  markNotificationRead(workspaceId: string, notificationId: string): Promise<void>;
  markAllNotificationsRead(workspaceId: string): Promise<void>;
  listMeetings(workspaceId: string): Promise<MeetingNotification[]>;
  confirmMeeting(workspaceId: string, meetingId: string, userId: string, googleMeetUrl?: string): Promise<ConfirmMeetingResult>;
  declineMeeting(workspaceId: string, meetingId: string, userId: string): Promise<MeetingNotification>;
  getDashboardSummary(workspaceId: string): Promise<DashboardSummary>;
  listDashboardReminders(workspaceId: string): Promise<DashboardReminder[]>;
  createDashboardReminder(workspaceId: string, userId: string, input: CreateDashboardReminder): Promise<DashboardReminder>;
  updateDashboardReminder(workspaceId: string, reminderId: string, userId: string, input: UpdateDashboardReminder): Promise<DashboardReminder>;
  deleteDashboardReminder(workspaceId: string, reminderId: string, userId: string): Promise<DashboardReminder>;
  getInvoiceSettings(workspaceId: string): Promise<InvoiceSettings>;
  updateInvoiceSettings(workspaceId: string, userId: string, input: UpdateInvoiceSettings): Promise<InvoiceSettings>;
  listInvoices(workspaceId: string): Promise<Invoice[]>;
  createInvoice(workspaceId: string, userId: string, input: CreateInvoice): Promise<Invoice>;
  updateInvoice(workspaceId: string, invoiceId: string, userId: string, input: UpdateInvoice): Promise<Invoice>;
  listContracts(workspaceId: string): Promise<Contract[]>;
  createContract(workspaceId: string, userId: string, input: CreateContract): Promise<Contract>;
  deleteInvoice(workspaceId: string, invoiceId: string, userId: string): Promise<Invoice>;
  updateContract(workspaceId: string, contractId: string, userId: string, input: UpdateContract): Promise<Contract>;
  deleteContract(workspaceId: string, contractId: string, userId: string): Promise<Contract>;
  signContractAsSender(workspaceId: string, contractId: string, userId: string, input: SenderContractSigning, metadata: PublicSignatureMetadata): Promise<Contract>;
  sendContract(workspaceId: string, contractId: string, userId: string): Promise<ContractSendResponse>;
  getMoneySummary(workspaceId: string): Promise<MoneySummary>;
  listMoneyEntries(workspaceId: string): Promise<MoneyEntry[]>;
  createMoneyEntry(workspaceId: string, userId: string, input: CreateMoneyEntry): Promise<MoneyEntry>;
  listAccountingAccounts(workspaceId: string): Promise<AccountingAccount[]>;
  createAccountingAccount(workspaceId: string, userId: string, input: CreateAccountingAccount): Promise<AccountingAccount>;
  listJournalEntries(workspaceId: string): Promise<JournalEntry[]>;
  createJournalEntry(workspaceId: string, userId: string, input: CreateJournalEntry): Promise<JournalEntry>;
  getCrmSummary(workspaceId: string): Promise<CrmSummary>;
  listProjects(workspaceId: string): Promise<Project[]>;
  createProject(workspaceId: string, userId: string, input: CreateProject): Promise<Project>;
  updateProject(workspaceId: string, projectId: string, userId: string, input: UpdateProject): Promise<Project>;
  deleteProject(workspaceId: string, projectId: string, userId: string): Promise<Project>;
  updateProjectTask(workspaceId: string, projectId: string, taskId: string, userId: string, input: UpdateProjectTask): Promise<Project>;
  updateProjectSubtask(workspaceId: string, projectId: string, taskId: string, subtaskId: string, userId: string, input: UpdateProjectSubtask): Promise<Project>;
  listClients(workspaceId: string): Promise<ClientSummary>;
  getClientWorkspace(workspaceId: string, clientId: string): Promise<ClientWorkspace | null>;
  createClient(workspaceId: string, userId: string, input: CreateClient): Promise<ClientSummary["items"][number]>;
  updateClient(workspaceId: string, clientId: string, userId: string, input: UpdateClient): Promise<ClientSummary["items"][number]>;
  listFeedbackRequests(workspaceId: string, clientId?: string): Promise<FeedbackRequest[]>;
  createFeedbackRequest(workspaceId: string, userId: string, clientId: string, projectId?: string, trigger?: FeedbackRequest["trigger"]): Promise<FeedbackRequest>;
  markFeedbackSent(workspaceId: string, requestId: string, error?: string): Promise<FeedbackRequest>;
  getPublicFeedback(workspaceId: string, token: string): Promise<FeedbackRequest | null>;
  submitFeedback(workspaceId: string, token: string, input: FeedbackResponse): Promise<FeedbackRequest>;
  listFeedbackForms(workspaceId: string): Promise<FeedbackForm[]>;
  createFeedbackForm(workspaceId: string, userId: string, input: CreateFeedbackForm): Promise<FeedbackForm>;
  listFeedbackFormSubmissions(workspaceId: string, formId: string): Promise<FeedbackFormSubmission[]>;
  getPublicFeedbackForm(workspaceId: string, token: string): Promise<FeedbackForm | null>;
  submitFeedbackForm(workspaceId: string, token: string, input: { clientId?: string; answers: Record<string, string | number> }): Promise<FeedbackFormSubmission>;
  deleteClient(workspaceId: string, clientId: string, userId: string): Promise<ClientSummary["items"][number]>;
  listLeadSources(workspaceId: string): Promise<LeadSource[]>;
  createLeadSource(workspaceId: string, userId: string, input: CreateLeadSource): Promise<LeadSource>;
  updateLeadSource(workspaceId: string, sourceId: string, userId: string, input: UpdateLeadSource): Promise<LeadSource>;
  deleteLeadSource(workspaceId: string, sourceId: string, userId: string): Promise<LeadSource>;
  listSourceSpendPlans(workspaceId: string, sourceId: string): Promise<SourceSpendPlan[]>;
  createSourceSpendPlan(workspaceId: string, sourceId: string, userId: string, input: CreateSourceSpendPlan): Promise<SourceSpendPlan>;
  updateSourceSpendPlan(workspaceId: string, sourceId: string, planId: string, userId: string, input: UpdateSourceSpendPlan): Promise<SourceSpendPlan>;
  deleteSourceSpendPlan(workspaceId: string, sourceId: string, planId: string, userId: string): Promise<SourceSpendPlan>;
  listSourceSpendSummary(workspaceId: string, month: string): Promise<SourceSpendSummary>;
  getPipelineSourcePerformance(workspaceId: string): Promise<PipelineSourcePerformance>;
  listLeads(workspaceId: string): Promise<Lead[]>;
  createLead(workspaceId: string, userId: string, input: CreateLead): Promise<Lead>;
  updateLead(workspaceId: string, leadId: string, userId: string, input: UpdateLead): Promise<Lead>;
  deleteLead(workspaceId: string, leadId: string, userId: string): Promise<Lead>;
  promoteLeadToPipeline(workspaceId: string, leadId: string, userId: string): Promise<Lead>;
  listPipeline(workspaceId: string): Promise<Lead[]>;
  updatePipelineLead(workspaceId: string, leadId: string, userId: string, input: UpdatePipelineLead): Promise<Lead>;
  convertLeadToClient(workspaceId: string, leadId: string, userId: string): Promise<LeadClientConversion>;
  listProposals(workspaceId: string): Promise<Proposal[]>;
  createProposal(workspaceId: string, userId: string, input: CreateProposal): Promise<Proposal>;
  updateProposal(workspaceId: string, proposalId: string, userId: string, input: UpdateProposal): Promise<Proposal>;
  deleteProposal(workspaceId: string, proposalId: string, userId: string): Promise<Proposal>;
  convertProposal(workspaceId: string, proposalId: string, userId: string, input: ProposalConversion): Promise<Proposal>;
  listWorkspaces(): Promise<string[]>;
  markMeetingReminderSent(workspaceId: string, meetingId: string): Promise<void>;
};

type GrowthRouteDependencies = {
  verifyFirebaseToken?: typeof defaultVerifyFirebaseToken;
  authStore?: Pick<AuthStore, "getProfile">;
  store?: GrowthStore;
  createCalendarMeeting?: (env: Env, input: CreateCalendarMeetingInput) => Promise<CreatedCalendarMeeting>;
  sendMeetingEmail?: (env: Env, input: SendMeetingEmailInput) => Promise<unknown>;
  sendWorkspaceEmail?: (env: Env, input: SendWorkspaceEmailInput) => Promise<unknown>;
};

function bearerToken(request: Request) {
  const authorization = request.headers.get("authorization");
  return authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : null;
}

export async function workspaceContext(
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

  if (user.workspaceId && user.onboardingStatus === "complete") {
    return { user, workspaceId: user.workspaceId };
  }

  const profile = await authStore.getProfile(user.uid);

  if (profile?.onboardingStatus !== "complete" || !(profile.workspaceId ?? profile.username)) {
    return errorResponse("forbidden", "Complete onboarding before using workspace data.", 403);
  }

  return { user, workspaceId: profile.workspaceId ?? profile.username! };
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

function requestIpAddress(request: Request) {
  return request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

function requestUserAgent(request: Request) {
  return request.headers.get("user-agent") ?? "unknown";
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

function appUrl(env: Env, path: string) {
  return new URL(path, env.PUBLIC_APP_URL).toString();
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

class EntitlementRouteError extends Error {
  constructor(readonly response: Response) {
    super("Subscription entitlement required");
  }
}

async function deliverWorkspaceEmail(
  env: Env,
  sendWorkspaceEmail: (env: Env, input: SendWorkspaceEmailInput) => Promise<unknown>,
  input: SendWorkspaceEmailInput,
  _logScope: string,
  workspaceId: string
) {
  const emailError = checkEmailQuota(await getWorkspaceBillingContext(env, workspaceId));
  if (emailError) throw new EntitlementRouteError(emailError);
  await consumeEmail(env, workspaceId);
  try {
    await sendWorkspaceEmail(env, { ...input, workspaceId, category: _logScope });
  } catch (error) {
    console.error("[email] send failed:", error instanceof Error ? error.message : error);
    await releaseEmail(env, workspaceId);
    throw error;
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
  const publicAccessError = async (workspaceId: string) => checkBillingAccess(await getWorkspaceBillingContext(env, workspaceId));

  if (parts[0] === "v1" && parts[1] === "public" && parts[2] === "feedback" && parts[3] && parts[4] && parts.length === 5) {
    const requestRecord = await store.getPublicFeedback(parts[3], parts[4]);
    if (!requestRecord) return errorResponse("not_found", "Feedback request not found.", 404);
    if (new Date(requestRecord.expiresAt).getTime() < Date.now()) return errorResponse("validation_error", "This feedback link has expired.", 410);
    if (request.method === "GET") {
      const recipient = await store.getWorkspaceNotificationRecipient(parts[3]);
      return jsonResponse({ clientName: requestRecord.clientName, projectName: requestRecord.projectName, senderName: recipient.name, status: requestRecord.status });
    }
    if (request.method !== "POST") return errorResponse("method_not_allowed", "Use GET or POST for feedback.", 405);
    const accessError = await publicAccessError(parts[3]);
    if (accessError) return accessError;
    const parsed = feedbackResponseSchema.safeParse(await jsonBody(request));
    if (!parsed.success) return errorResponse("validation_error", "Please complete the feedback form.", 400);
    try {
      return jsonResponse(await store.submitFeedback(parts[3], parts[4], parsed.data));
    } catch (error) {
      return errorResponse("validation_error", error instanceof Error ? error.message : "Could not submit feedback.", 400);
    }
  }

  if (parts[0] === "v1" && parts[1] === "public" && parts[2] === "feedback-forms" && parts[3] && parts[4] && parts.length === 5) {
    const form = await store.getPublicFeedbackForm(parts[3], parts[4]);
    if (!form) return errorResponse("not_found", "Feedback form not found.", 404);
    if (request.method === "GET") return jsonResponse({ name: form.name, description: form.description, fields: form.fields });
    if (request.method !== "POST") return errorResponse("method_not_allowed", "Use GET or POST for feedback forms.", 405);
    const accessError = await publicAccessError(parts[3]);
    if (accessError) return accessError;
    const parsed = submitFeedbackFormSchema.safeParse(await jsonBody(request));
    if (!parsed.success) return errorResponse("validation_error", "Please complete the form.", 400);
    try { return jsonResponse(await store.submitFeedbackForm(parts[3], parts[4], parsed.data)); }
    catch (error) { return errorResponse("validation_error", error instanceof Error ? error.message : "Could not submit this form.", 400); }
  }

  if (parts[0] === "v1" && parts[1] === "public" && parts[2] === "proposals" && parts[3] && parts[4] && parts[5] && parts.length === 6) {
    if (request.method !== "GET") {
      return errorResponse("method_not_allowed", "Use GET for public proposal lookups.", 405);
    }

    const proposal = await store.getPublicProposal(parts[3], parts[4], parts[5]);

    if (!proposal) {
      return errorResponse("not_found", "Proposal link not found.", 404);
    }

    return jsonResponse(proposalSchema.parse(proposal));
  }

  if (parts[0] === "v1" && parts[1] === "public" && parts[2] === "proposals" && parts[3] && parts[4] && parts[5] && parts[6] && parts.length === 7) {
    if (request.method !== "POST") {
      return errorResponse("method_not_allowed", "Use POST for public proposal decisions.", 405);
    }
    const accessError = await publicAccessError(parts[3]);
    if (accessError) return accessError;

    try {
      if (parts[6] === "accept") {
        const signatureError = checkEntitlement(
          await getWorkspaceBillingContext(env, parts[3]),
          "digitalSignatures",
          "Digital signatures"
        );
        if (signatureError) return signatureError;
        const parsed = publicProposalSignatureSchema.safeParse(await jsonBody(request).catch(() => ({})));
        if (!parsed.success) {
          return errorResponse("validation_error", "Enter a valid signer name, email, and typed signature.", 400);
        }
        const signatureIp = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for") ?? "127.0.0.1";
        const signaturePayload = {
          ...parsed.data,
          signatureIp
        };
        return jsonResponse(proposalSchema.parse(await store.acceptPublicProposal(parts[3], parts[4], parts[5], signaturePayload)));
      }

      if (parts[6] === "decline") {
        return jsonResponse(proposalSchema.parse(await store.declinePublicProposal(parts[3], parts[4], parts[5])));
      }
    } catch (error) {
      return errorResponse(
        "validation_error",
        error instanceof Error ? error.message : "Could not update this proposal.",
        400
      );
    }

    return errorResponse("not_found", "Public proposal action not found.", 404);
  }

  if (parts[0] === "v1" && parts[1] === "public" && parts[2] === "contracts" && parts[3] && parts.length === 4) {
    if (request.method !== "GET") {
      return errorResponse("method_not_allowed", "Use GET for public contract signing lookups.", 405);
    }

    const signatureError = checkEntitlement(
      await getWorkspaceBillingContext(env, parts[3].split(".")[0]),
      "digitalSignatures",
      "Digital signatures"
    );
    if (signatureError) return signatureError;
    const contract = await store.getPublicContractSigning(parts[3]);

    if (!contract) {
      return errorResponse("not_found", "Contract signing link not found.", 404);
    }

    return jsonResponse(publicContractSigningSchema.parse(contract));
  }

  if (parts[0] === "v1" && parts[1] === "public" && parts[2] === "contracts" && parts[3] && parts[4] === "sign" && parts.length === 5) {
    if (request.method !== "POST") {
      return errorResponse("method_not_allowed", "Use POST to sign a contract.", 405);
    }
    const accessError = await publicAccessError(parts[3].split(".")[0]);
    if (accessError) return accessError;

    const signatureError = checkEntitlement(
      await getWorkspaceBillingContext(env, parts[3].split(".")[0]),
      "digitalSignatures",
      "Digital signatures"
    );
    if (signatureError) return signatureError;
    const parsed = publicContractSignatureSchema.safeParse(await jsonBody(request));

    if (!parsed.success) {
      return errorResponse("validation_error", "Accept electronic signature consent and enter signer details.", 400);
    }

    try {
      return jsonResponse(contractSchema.parse(await store.signPublicContract(parts[3], parsed.data, {
        ipAddress: requestIpAddress(request),
        userAgent: requestUserAgent(request)
      })));
    } catch (error) {
      return errorResponse(
        "validation_error",
        error instanceof Error ? error.message : "Could not sign this contract.",
        400
      );
    }
  }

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
    const accessError = await publicAccessError(parts[3]);
    if (accessError) return accessError;

    const meetingError = checkEntitlement(
      await getWorkspaceBillingContext(env, parts[3]),
      "meetingScheduling",
      "Meeting scheduling"
    );
    if (meetingError) return meetingError;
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
  const sendWorkspaceEmail = dependencies.sendWorkspaceEmail ?? defaultSendWorkspaceEmail;
  const context = await workspaceContext(request, env, verifyFirebaseToken, authStore);

  if (isResponse(context)) {
    return context;
  }

  const { user, workspaceId } = context;
  const parts = pathParts(url.pathname);
  // Lazy-loaded billing context (cached per request)
  let _billingCtx: Awaited<ReturnType<typeof getWorkspaceBillingContext>> | null = null;
  const billingCtx = async () => {
    if (!_billingCtx) _billingCtx = await getWorkspaceBillingContext(env, workspaceId);
    return _billingCtx;
  };

  // Explore mode may personalize invoice/profile settings; side-effectful workspace mutations remain gated below.
  if (request.method !== "GET" && url.pathname !== "/v1/settings") {
    const billingAccessError = checkBillingAccess(await billingCtx());
    if (billingAccessError) return billingAccessError;
  }

  const requiresClientManagement =
    url.pathname === "/v1/crm" ||
    url.pathname.startsWith("/v1/clients") ||
    url.pathname === "/v1/leads" ||
    url.pathname.startsWith("/v1/leads/") ||
    url.pathname === "/v1/pipeline" ||
    url.pathname.startsWith("/v1/pipeline/") ||
    url.pathname === "/v1/lead-sources" ||
    url.pathname.startsWith("/v1/lead-sources/") ||
    url.pathname === "/v1/money" ||
    url.pathname.startsWith("/v1/money/");
  if (requiresClientManagement) {
    const clientManagementError = checkEntitlement(await billingCtx(), "clientManagement", "CRM, pipeline, leads, clients, and payment tracking");
    if (clientManagementError) return clientManagementError;
  }

  const requiresDigitalSignatures = url.pathname === "/v1/contracts" || url.pathname.startsWith("/v1/contracts/");
  if (requiresDigitalSignatures) {
    const signatureError = checkEntitlement(await billingCtx(), "digitalSignatures", "Digital signatures and contracts");
    if (signatureError) return signatureError;
  }

  const requiresMeetingScheduling = url.pathname === "/v1/meetings" || url.pathname.startsWith("/v1/meetings/");
  if (requiresMeetingScheduling) {
    const meetingError = checkEntitlement(await billingCtx(), "meetingScheduling", "Meeting scheduling");
    if (meetingError) return meetingError;
  }

  try {
    if (url.pathname === "/v1/notifications") {
      if (request.method !== "GET") {
        return errorResponse("method_not_allowed", "Use GET for notifications.", 405);
      }

      return jsonResponse((await store.listNotifications(workspaceId)).map((item) => platformNotificationSchema.parse(item)));
    }

    if (url.pathname === "/v1/notifications/read-all") {
      if (request.method !== "POST") return errorResponse("method_not_allowed", "Use POST to mark notifications read.", 405);
      await store.markAllNotificationsRead(workspaceId);
      return jsonResponse({ success: true });
    }

    if (parts[0] === "v1" && parts[1] === "notifications" && parts[2] && parts[3] === "read" && parts.length === 4) {
      if (request.method !== "POST") {
        return errorResponse("method_not_allowed", "Use POST to mark notification as read.", 405);
      }

      await store.markNotificationRead(workspaceId, parts[2]);
      return jsonResponse({ success: true });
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

    if (parts[0] === "v1" && parts[1] === "projects" && parts[2] && parts[3] === "send" && parts.length === 4) {
      if (request.method !== "POST") {
        return errorResponse("method_not_allowed", "Use POST to send a project portal link.", 405);
      }

      const project = (await store.listProjects(workspaceId)).find((p) => p.id === parts[2]);

      if (!project) {
        return errorResponse("not_found", "Project not found.", 404);
      }

      if (project.kind !== "client_linked" || !project.clientId) {
        return errorResponse("validation_error", "Only client-linked projects can have portal emails sent.", 400);
      }

      const client = (await store.listClients(workspaceId)).items.find((c) => c.id === project.clientId);

      if (!client || !client.email) {
        return errorResponse("validation_error", "The linked client does not have an email address.", 400);
      }

      const settings = await store.getInvoiceSettings(workspaceId);
      const senderName = settings.contactName || settings.businessName || workspaceId;
      
      const template = getProjectSendEmailTemplate({
        projectName: project.name,
        recipientName: client.name,
        senderName: senderName,
        projectUrl: appUrl(env, `/projects/${workspaceId}/${project.id}`)
      });

      await deliverWorkspaceEmail(env, sendWorkspaceEmail, {
        to: client.email,
        subject: template.subject,
        html: template.html,
        text: template.text
      }, "projects", workspaceId);

      return jsonResponse({ success: true });
    }

    if (parts[0] === "v1" && parts[1] === "projects" && parts[2] && parts.length === 3) {
      if (request.method === "PATCH") {
        const parsed = updateProjectSchema.safeParse(await jsonBody(request));

        if (!parsed.success) {
          return errorResponse("validation_error", "Check the project fields and try again.", 400);
        }

        return jsonResponse(await store.updateProject(workspaceId, parts[2], user.uid, parsed.data));
      }

      if (request.method === "DELETE") {
        return jsonResponse(await store.deleteProject(workspaceId, parts[2], user.uid));
      }

      return errorResponse("method_not_allowed", "Use PATCH or DELETE for a project.", 405);
    }

    // PATCH /v1/projects/:projectId/tasks/:taskId/subtasks/:subtaskId
    if (parts[0] === "v1" && parts[1] === "projects" && parts[2] && parts[3] === "tasks" && parts[4] && parts[5] === "subtasks" && parts[6] && parts.length === 7) {
      if (request.method !== "PATCH") {
        return errorResponse("method_not_allowed", "Use PATCH to update a subtask.", 405);
      }
      const taskMgmtError = checkEntitlement(await billingCtx(), "taskManagement", "Task board & project views");
      if (taskMgmtError) return taskMgmtError;
      const parsed = updateProjectSubtaskSchema.safeParse(await jsonBody(request));
      if (!parsed.success) {
        return errorResponse("validation_error", "Check the subtask fields and try again.", 400);
      }
      return jsonResponse(await store.updateProjectSubtask(workspaceId, parts[2], parts[4], parts[6], user.uid, parsed.data));
    }

    // PATCH /v1/projects/:projectId/tasks/:taskId
    if (parts[0] === "v1" && parts[1] === "projects" && parts[2] && parts[3] === "tasks" && parts[4] && parts.length === 5) {
      if (request.method !== "PATCH") {
        return errorResponse("method_not_allowed", "Use PATCH to update a task.", 405);
      }
      const taskMgmtError = checkEntitlement(await billingCtx(), "taskManagement", "Task board & project views");
      if (taskMgmtError) return taskMgmtError;
      const parsed = updateProjectTaskSchema.safeParse(await jsonBody(request));
      if (!parsed.success) {
        return errorResponse("validation_error", "Check the task fields and try again.", 400);
      }
      return jsonResponse(await store.updateProjectTask(workspaceId, parts[2], parts[4], user.uid, parsed.data));
    }

    if (url.pathname === "/v1/dashboard") {
      if (request.method !== "GET") {
        return errorResponse("method_not_allowed", "Use GET for dashboard summaries.", 405);
      }

      const summary = await store.getDashboardSummary(workspaceId);
      const ctx = await billingCtx();
      if (!ctx.entitlements.clientManagement) {
        summary.metrics.activeClients = 0;
        summary.metrics.pipelineValue = 0;
      }
      if (!ctx.entitlements.meetingScheduling) {
        summary.metrics.upcomingMeetings = 0;
        summary.calendarEvents = summary.calendarEvents.filter((event) => event.type !== "meeting");
        summary.upcomingEvents = summary.upcomingEvents.filter((event) => event.type !== "meeting");
        summary.urgentItems = summary.urgentItems.filter((event) => event.type !== "meeting");
      }
      return jsonResponse(dashboardSummarySchema.parse(summary));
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
        if (parsed.data.meetingBookingEnabled === true || parsed.data.meetingAvailability?.length) {
          const meetingError = checkEntitlement(await billingCtx(), "meetingScheduling", "Meeting scheduling");
          if (meetingError) return meetingError;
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
        const ctx = await billingCtx();
        const docErr = checkDocumentQuota(ctx);
        if (docErr) return docErr;
        const parsed = createInvoiceSchema.safeParse(await jsonBody(request));
        if (!parsed.success) return errorResponse("validation_error", "Check the invoice fields and try again.", 400);
        if (parsed.data.recurringActive) {
          const recErr = checkEntitlement(ctx, "recurringInvoices", "Recurring invoices");
          if (recErr) return recErr;
        }
        const invoice = invoiceSchema.parse(await store.createInvoice(workspaceId, user.uid, parsed.data));
        await consumeDocument(env, workspaceId);
        return jsonResponse(invoice);
      }

      return errorResponse("method_not_allowed", "Use GET or POST for invoices.", 405);
    }

    if (url.pathname === "/v1/contracts") {
      if (request.method === "GET") {
        try {
          const contracts = await store.listContracts(workspaceId);
          return jsonResponse(contracts.map((contract) => {
            const parsed = contractSchema.safeParse(contract);
            if (!parsed.success) {
              console.error("Zod validation error for contract", contract.id, parsed.error);
              throw new Error("Validation error");
            }
            return parsed.data;
          }));
        } catch (err: any) {
          console.error("Failed to parse contracts:", err);
          return errorResponse("validation_error", "Failed to parse contracts.", 500);
        }
      }

      if (request.method === "POST") {
        const ctx = await billingCtx();
        const docErr = checkDocumentQuota(ctx);
        if (docErr) return docErr;
        const sigErr = checkEntitlement(ctx, "digitalSignatures", "Digital signatures and contracts");
        if (sigErr) return sigErr;
        const parsed = createContractSchema.safeParse(await jsonBody(request));
        if (!parsed.success) return errorResponse("validation_error", "Check the contract fields and try again.", 400);
        const contract = contractSchema.parse(await store.createContract(workspaceId, user.uid, parsed.data));
        await consumeDocument(env, workspaceId);
        return jsonResponse(contract);
      }

      return errorResponse("method_not_allowed", "Use GET or POST for contracts.", 405);
    }

    if (url.pathname === "/v1/money") {
      if (request.method !== "GET") {
        return errorResponse("method_not_allowed", "Use GET for money summaries.", 405);
      }

      const summary = await store.getMoneySummary(workspaceId);
      if (!(await billingCtx()).entitlements.clientManagement) {
        summary.forecastPipelineValue = 0;
        summary.forecastLeadValue = 0;
      }
      return jsonResponse(moneySummarySchema.parse(summary));
    }

    if (url.pathname === "/v1/money/entries") {
      if (request.method === "GET") {
        return jsonResponse((await store.listMoneyEntries(workspaceId)).map((entry) => moneyEntrySchema.parse(entry)));
      }

      if (request.method === "POST") {
        const parsed = createMoneyEntrySchema.safeParse(await jsonBody(request));

        if (!parsed.success) {
          return errorResponse("validation_error", "Check the money entry fields and try again.", 400);
        }

        return jsonResponse(moneyEntrySchema.parse(await store.createMoneyEntry(workspaceId, user.uid, parsed.data)));
      }

      return errorResponse("method_not_allowed", "Use GET or POST for money entries.", 405);
    }

    if (url.pathname === "/v1/money/accounts") {
      if (request.method === "GET") {
        return jsonResponse((await store.listAccountingAccounts(workspaceId)).map((account) => accountingAccountSchema.parse(account)));
      }

      if (request.method === "POST") {
        const parsed = createAccountingAccountSchema.safeParse(await jsonBody(request));

        if (!parsed.success) {
          return errorResponse("validation_error", "Check the account fields and try again.", 400);
        }

        return jsonResponse(accountingAccountSchema.parse(await store.createAccountingAccount(workspaceId, user.uid, parsed.data)));
      }

      return errorResponse("method_not_allowed", "Use GET or POST for accounting accounts.", 405);
    }

    if (url.pathname === "/v1/money/journal-entries") {
      if (request.method === "GET") {
        return jsonResponse((await store.listJournalEntries(workspaceId)).map((entry) => journalEntrySchema.parse(entry)));
      }

      if (request.method === "POST") {
        const parsed = createJournalEntrySchema.safeParse(await jsonBody(request));

        if (!parsed.success) {
          return errorResponse("validation_error", "Journal entries must be balanced and complete.", 400);
        }

        return jsonResponse(journalEntrySchema.parse(await store.createJournalEntry(workspaceId, user.uid, parsed.data)));
      }

      return errorResponse("method_not_allowed", "Use GET or POST for journal entries.", 405);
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
      if (request.method === "GET") {
        return jsonResponse(clientSummarySchema.parse(await store.listClients(workspaceId)));
      }

      if (request.method === "POST") {
        const ctx = await billingCtx();
        const quotaErr = checkActiveClientQuota(ctx);
        if (quotaErr) return quotaErr;
        const parsed = createClientSchema.safeParse(await jsonBody(request));
        if (!parsed.success) return errorResponse("validation_error", "Check the client fields and try again.", 400);
        const client = await store.createClient(workspaceId, user.uid, parsed.data);
        await incrementActiveClients(env, workspaceId);
        return jsonResponse(client);
      }

      return errorResponse("method_not_allowed", "Use GET or POST for clients.", 405);
    }

    if (url.pathname === "/v1/feedback") {
      if (request.method !== "GET") return errorResponse("method_not_allowed", "Use GET for feedback.", 405);
      return jsonResponse(await store.listFeedbackRequests(workspaceId));
    }

    if (url.pathname === "/v1/feedback/forms") {
      if (request.method === "GET") return jsonResponse(await store.listFeedbackForms(workspaceId));
      if (request.method !== "POST") return errorResponse("method_not_allowed", "Use GET or POST for feedback forms.", 405);
      const parsed = createFeedbackFormSchema.safeParse(await jsonBody(request));
      if (!parsed.success) return errorResponse("validation_error", "Add a form name and at least one field.", 400);
      return jsonResponse(await store.createFeedbackForm(workspaceId, user.uid, parsed.data));
    }

    if (parts[0] === "v1" && parts[1] === "feedback" && parts[2] === "forms" && parts[3] && parts[4] === "submissions" && parts.length === 5) {
      if (request.method !== "GET") return errorResponse("method_not_allowed", "Use GET for form submissions.", 405);
      return jsonResponse(await store.listFeedbackFormSubmissions(workspaceId, parts[3]));
    }

    if (parts[0] === "v1" && parts[1] === "feedback" && parts[2] === "forms" && parts[3] && parts[4] === "send" && parts.length === 5) {
      if (request.method !== "POST") return errorResponse("method_not_allowed", "Use POST to send a feedback form.", 405);
      const body = await jsonBody(request) as { clientId?: string } | null;
      if (!body?.clientId) return errorResponse("validation_error", "Choose a client to email.", 400);
      const client = (await store.listClients(workspaceId)).items.find((item) => item.id === body.clientId);
      const form = (await store.listFeedbackForms(workspaceId)).find((item) => item.id === parts[3]);
      if (!client || !form) return errorResponse("not_found", "Client or form not found.", 404);
      if (!client.email) return errorResponse("validation_error", "The client does not have an email address.", 400);
      try {
        const recipient = await store.getWorkspaceNotificationRecipient(workspaceId);
        const template = getFeedbackFormEmailTemplate({ clientName: client.name, senderName: recipient.name, formName: form.name, formUrl: appUrl(env, `/forms/${workspaceId}/${form.publicToken}`) + `?clientId=${encodeURIComponent(client.id)}` });
        await deliverWorkspaceEmail(env, sendWorkspaceEmail, { to: client.email, subject: template.subject, html: template.html, text: template.text }, "feedback", workspaceId);
        return jsonResponse({ sent: true });
      } catch (error) {
        if (error instanceof EntitlementRouteError) return error.response;
        return errorResponse("provider_error", error instanceof Error ? error.message : "Could not send this form.", 502);
      }
    }

    if (parts[0] === "v1" && parts[1] === "clients" && parts[2] && parts[3] === "feedback" && parts.length === 4) {
      if (request.method !== "GET") return errorResponse("method_not_allowed", "Use GET for client feedback.", 405);
      return jsonResponse(await store.listFeedbackRequests(workspaceId, parts[2]));
    }

    if (parts[0] === "v1" && parts[1] === "clients" && parts[2] && parts[3] === "feedback-requests" && parts.length === 4) {
      if (request.method !== "POST") return errorResponse("method_not_allowed", "Use POST to request feedback.", 405);
      const parsed = createFeedbackRequestSchema.safeParse(await jsonBody(request));
      if (!parsed.success) return errorResponse("validation_error", "Check the feedback request fields.", 400);
      let feedbackRequest: FeedbackRequest | undefined;
      try {
        feedbackRequest = await store.createFeedbackRequest(workspaceId, user.uid, parts[2], parsed.data.projectId, "manual");
        const client = (await store.listClients(workspaceId)).items.find((item) => item.id === parts[2]);
        if (!client?.email) throw new Error("The client does not have an email address.");
        const recipient = await store.getWorkspaceNotificationRecipient(workspaceId);
        const template = getFeedbackRequestEmailTemplate({
          clientName: feedbackRequest.clientName,
          senderName: recipient.name,
          projectName: feedbackRequest.projectName,
          feedbackUrl: appUrl(env, `/feedback/${workspaceId}/${feedbackRequest.publicToken}`)
        });
        await deliverWorkspaceEmail(env, sendWorkspaceEmail, { to: client.email, subject: template.subject, html: template.html, text: template.text }, "feedback", workspaceId);
        return jsonResponse(await store.markFeedbackSent(workspaceId, feedbackRequest.id));
      } catch (error) {
        if (feedbackRequest!) await store.markFeedbackSent(workspaceId, feedbackRequest.id, error instanceof Error ? error.message : "Delivery failed").catch(() => undefined);
        if (error instanceof EntitlementRouteError) return error.response;
        return errorResponse("validation_error", error instanceof Error ? error.message : "Could not send feedback request.", 400);
      }
    }

    if (url.pathname === "/v1/crm") {
      if (request.method !== "GET") {
        return errorResponse("method_not_allowed", "Use GET for CRM summaries.", 405);
      }

      return jsonResponse(crmSummarySchema.parse(await store.getCrmSummary(workspaceId)));
    }

    if (parts[0] === "v1" && parts[1] === "clients" && parts[2] && parts[3] === "workspace" && parts.length === 4) {
      if (request.method !== "GET") return errorResponse("method_not_allowed", "Use GET for client workspaces.", 405);
      const clientWorkspace = await store.getClientWorkspace(workspaceId, parts[2]);
      if (!clientWorkspace) return errorResponse("not_found", "Client not found.", 404);
      return jsonResponse(clientWorkspaceSchema.parse(clientWorkspace));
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

    if (parts[0] === "v1" && parts[1] === "clients" && parts[2] && parts.length === 3) {
      if (request.method === "DELETE") {
        return jsonResponse(await store.deleteClient(workspaceId, parts[2], user.uid));
      }

      if (request.method === "PATCH") {
        const parsed = updateClientSchema.safeParse(await jsonBody(request));

        if (!parsed.success) {
          return errorResponse("validation_error", "Check the client fields and try again.", 400);
        }

        return jsonResponse(await store.updateClient(workspaceId, parts[2], user.uid, parsed.data));
      }

      return errorResponse("method_not_allowed", "Use PATCH or DELETE for client updates.", 405);
    }

    if (parts[0] === "v1" && parts[1] === "invoices" && parts[2] && parts.length === 3) {
      if (request.method === "DELETE") {
        return jsonResponse(await store.deleteInvoice(workspaceId, parts[2], user.uid));
      }

      if (request.method !== "PATCH") {
        return errorResponse("method_not_allowed", "Use PATCH or DELETE for invoice updates.", 405);
      }

      const parsed = updateInvoiceSchema.safeParse(await jsonBody(request));

      if (!parsed.success) {
        return errorResponse("validation_error", "Check the invoice fields and try again.", 400);
      }
      if (parsed.data.recurringActive) {
        const ctx = await billingCtx();
        const recErr = checkEntitlement(ctx, "recurringInvoices", "Recurring invoices");
        if (recErr) return recErr;
      }

      const existingInvoice = parsed.data.status === "sent"
        ? (await store.listInvoices(workspaceId)).find((invoice) => invoice.id === parts[2])
        : null;
      if (parsed.data.status === "sent" && existingInvoice && existingInvoice.status !== "sent" && existingInvoice.recipientSnapshot.email) {
        const emailErr = checkEmailQuota(await billingCtx());
        if (emailErr) return emailErr;
      }
      const invoice = invoiceSchema.parse(await store.updateInvoice(workspaceId, parts[2], user.uid, parsed.data));

      if (parsed.data.status === "sent" && existingInvoice?.status !== "sent" && invoice.recipientSnapshot.email) {
        const template = getInvoiceSendEmailTemplate({
          invoiceNumber: invoice.invoiceNumber,
          recipientName: invoice.recipientSnapshot.name,
          senderName: invoice.senderSnapshot.companyName ?? invoice.senderSnapshot.name,
          total: invoice.total,
          currency: invoice.currency,
          dueDate: invoice.dueDate
        });

        await deliverWorkspaceEmail(env, sendWorkspaceEmail, {
          to: invoice.recipientSnapshot.email,
          subject: template.subject,
          html: template.html,
          text: template.text
        }, "invoices", workspaceId);
      }

      return jsonResponse(invoice);
    }

    if (parts[0] === "v1" && parts[1] === "contracts" && parts[2] && parts[3] === "sign-sender" && parts.length === 4) {
      if (request.method !== "POST") {
        return errorResponse("method_not_allowed", "Use POST for signing contracts as sender.", 405);
      }

      const parsed = senderContractSigningSchema.safeParse(await jsonBody(request));

      if (!parsed.success) {
        return errorResponse("validation_error", "Check your signature fields and try again.", 400);
      }

      return jsonResponse(
        contractSchema.parse(
          await store.signContractAsSender(workspaceId, parts[2], user.uid, parsed.data, {
            ipAddress: request.headers.get("cf-connecting-ip") || "0.0.0.0",
            userAgent: request.headers.get("user-agent") || "unknown"
          })
        )
      );
    }

    if (parts[0] === "v1" && parts[1] === "contracts" && parts[2] && parts[3] === "send" && parts.length === 4) {
      if (request.method !== "POST") {
        return errorResponse("method_not_allowed", "Use POST to send contracts.", 405);
      }

      const ctx = await billingCtx();
      const sigErr = checkEntitlement(ctx, "digitalSignatures", "Digital signatures");
      if (sigErr) return sigErr;
      const emailErr = checkEmailQuota(ctx);
      if (emailErr) return emailErr;

      const result = contractSendResponseSchema.parse(await store.sendContract(workspaceId, parts[2], user.uid));
      const recipientEmail = result.contract.recipientEmail;

      if (recipientEmail) {
        const template = getContractSendEmailTemplate({
          contractTitle: result.contract.title,
          recipientName: result.contract.recipientName,
          signingUrl: appUrl(env, result.signingPath),
          expiresAt: result.expiresAt
        });

        await deliverWorkspaceEmail(env, sendWorkspaceEmail, {
          to: recipientEmail,
          subject: template.subject,
          html: template.html,
          text: template.text
        }, "contracts", workspaceId);
      }

      return jsonResponse(result);
    }

    if (parts[0] === "v1" && parts[1] === "contracts" && parts[2] && parts.length === 3) {
      if (request.method === "DELETE") {
        return jsonResponse(await store.deleteContract(workspaceId, parts[2], user.uid));
      }

      if (request.method !== "PATCH") {
        return errorResponse("method_not_allowed", "Use PATCH or DELETE for contract updates.", 405);
      }

      const parsed = updateContractSchema.safeParse(await jsonBody(request));

      if (!parsed.success) {
        return errorResponse("validation_error", "Check the contract fields and try again.", 400);
      }

      return jsonResponse(contractSchema.parse(await store.updateContract(workspaceId, parts[2], user.uid, parsed.data)));
    }

    if (parts[0] === "v1" && parts[1] === "meetings" && parts[2] && parts[3] === "confirm" && parts.length === 4) {
      if (request.method !== "POST") {
        return errorResponse("method_not_allowed", "Use POST for meeting confirmations.", 405);
      }

      const currentMeeting = (await store.listMeetings(workspaceId)).find((meeting) => meeting.id === parts[2]);

      if (!currentMeeting) {
        return errorResponse("not_found", "Meeting not found.", 404);
      }

      if (currentMeeting.status !== "pending") {
        return errorResponse("validation_error", "Only pending meetings can be confirmed.", 400, {
          status: currentMeeting.status
        });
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

      const currentMeeting = (await store.listMeetings(workspaceId)).find((meeting) => meeting.id === parts[2]);

      if (!currentMeeting) {
        return errorResponse("not_found", "Meeting not found.", 404);
      }

      if (currentMeeting.status !== "pending") {
        return errorResponse("validation_error", "Only pending meetings can be declined.", 400, {
          status: currentMeeting.status
        });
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
      if (request.method === "DELETE") {
        return jsonResponse(dashboardReminderSchema.parse(await store.deleteDashboardReminder(workspaceId, parts[3], user.uid)));
      }

      if (request.method === "PATCH") {
        const parsed = updateDashboardReminderSchema.safeParse(await jsonBody(request));

        if (!parsed.success) {
          return errorResponse("validation_error", "Check the reminder fields and try again.", 400);
        }

        return jsonResponse(dashboardReminderSchema.parse(await store.updateDashboardReminder(workspaceId, parts[3], user.uid, parsed.data)));
      }

      return errorResponse("method_not_allowed", "Use PATCH or DELETE for dashboard reminder updates.", 405);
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

    if (url.pathname === "/v1/proposals") {
      if (request.method === "GET") {
        return jsonResponse((await store.listProposals(workspaceId)).map((proposal) => proposalSchema.parse(proposal)));
      }

      if (request.method === "POST") {
        const ctx = await billingCtx();
        const docErr = checkDocumentQuota(ctx);
        if (docErr) return docErr;
        const parsed = createProposalSchema.safeParse(await jsonBody(request));
        if (!parsed.success) return errorResponse("validation_error", "Check the proposal fields and try again.", 400);
        const proposal = proposalSchema.parse(await store.createProposal(workspaceId, user.uid, parsed.data));
        await consumeDocument(env, workspaceId);
        return jsonResponse(proposal);
      }

      return errorResponse("method_not_allowed", "Use GET or POST for proposals.", 405);
    }

    if (parts[0] === "v1" && parts[1] === "proposals" && parts[2] && parts[3] === "conversion" && parts.length === 4) {
      if (request.method !== "POST") {
        return errorResponse("method_not_allowed", "Use POST for proposal conversion choices.", 405);
      }

      const clientManagementError = checkEntitlement(await billingCtx(), "clientManagement", "Client conversion");
      if (clientManagementError) return clientManagementError;
      const parsed = proposalConversionSchema.safeParse(await jsonBody(request));

      if (!parsed.success) {
        return errorResponse("validation_error", "Choose at least one next step for this proposal.", 400);
      }

      return jsonResponse(proposalSchema.parse(await store.convertProposal(workspaceId, parts[2], user.uid, parsed.data)));
    }

    if (parts[0] === "v1" && parts[1] === "proposals" && parts[2] && parts[3] === "send" && parts.length === 4) {
      if (request.method !== "POST") {
        return errorResponse("method_not_allowed", "Use POST to send a proposal email.", 405);
      }

      const existing = (await store.listProposals(workspaceId)).find((proposal) => proposal.id === parts[2]);
      if (!existing) return errorResponse("not_found", "Proposal not found.", 404);
      if (!existing.contactEmail) return errorResponse("validation_error", "Add a client email before sending.", 400);
      if (!existing.publicToken) return errorResponse("validation_error", "This proposal does not have a public link.", 400);
      const emailErr = checkEmailQuota(await billingCtx());
      if (emailErr) return emailErr;

      const proposal = existing.status === "draft"
        ? proposalSchema.parse(await store.updateProposal(workspaceId, existing.id, user.uid, { status: "sent" }))
        : existing;
      const template = getProposalSendEmailTemplate({
        title: proposal.title,
        contactName: proposal.contactName,
        proposalUrl: appUrl(env, `/proposals/${workspaceId}/${proposal.id}/${proposal.publicToken}`),
        value: proposal.value,
        currency: proposal.currency
      });
      await deliverWorkspaceEmail(env, sendWorkspaceEmail, {
        to: proposal.contactEmail!,
        subject: template.subject,
        html: template.html,
        text: template.text
      }, "proposals", workspaceId);
      return jsonResponse(proposalSchema.parse(proposal));
    }

    if (parts[0] === "v1" && parts[1] === "proposals" && parts[2] && parts.length === 3) {
      if (request.method === "DELETE") {
        return jsonResponse(await store.deleteProposal(workspaceId, parts[2], user.uid));
      }

      if (request.method !== "PATCH") {
        return errorResponse("method_not_allowed", "Use PATCH or DELETE for proposal updates.", 405);
      }

      const parsed = updateProposalSchema.safeParse(await jsonBody(request));

      if (!parsed.success) {
        return errorResponse("validation_error", "Check the proposal fields and try again.", 400);
      }

      const existingProposal = parsed.data.status === "sent"
        ? (await store.listProposals(workspaceId)).find((proposal) => proposal.id === parts[2])
        : null;
      if (parsed.data.status === "sent" && existingProposal && existingProposal.status !== "sent" && existingProposal.contactEmail && existingProposal.publicToken) {
        const emailErr = checkEmailQuota(await billingCtx());
        if (emailErr) return emailErr;
      }
      const proposal = proposalSchema.parse(await store.updateProposal(workspaceId, parts[2], user.uid, parsed.data));

      if (parsed.data.status === "sent" && existingProposal?.status !== "sent" && proposal.contactEmail && proposal.publicToken) {
        const template = getProposalSendEmailTemplate({
          title: proposal.title,
          contactName: proposal.contactName,
          proposalUrl: appUrl(env, `/proposals/${workspaceId}/${proposal.id}/${proposal.publicToken}`),
          value: proposal.value,
          currency: proposal.currency
        });

        await deliverWorkspaceEmail(env, sendWorkspaceEmail, {
          to: proposal.contactEmail,
          subject: template.subject,
          html: template.html,
          text: template.text
        }, "proposals", workspaceId);
      }

      return jsonResponse(proposal);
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

    if (url.pathname === "/v1/pipeline/performance") {
      if (request.method !== "GET") {
        return errorResponse("method_not_allowed", "Use GET for pipeline performance lookup.", 405);
      }

      return jsonResponse(pipelineSourcePerformanceSchema.parse(await store.getPipelineSourcePerformance(workspaceId)));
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
        return errorResponse("method_not_allowed", "Use POST to convert a lead into a client.", 405);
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
    if (err instanceof EntitlementRouteError) return err.response;
    console.error("[growth] store error:", err instanceof Error ? err.message : err);
    return errorResponse("provider_error", "Could not complete that pipeline request. Please try again.", 502);
  }
}
