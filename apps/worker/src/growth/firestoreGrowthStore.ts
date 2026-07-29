import type {
  AccountingAccount,
  Client,
  ClientSummary,
  ClientSummaryItem,
  ClientWorkspace,
  Contract,
  ContractAuditEvent,
  ContractSendResponse,
  CreateAccountingAccount,
  CreateClient,
  CreateContract,
  CreateJournalEntry,
  CreateMeetingRequest,
  CreateDashboardReminder,
  CreateInvoice,
  CreateMoneyEntry,
  CreateProject,
  CreateProposal,
  CreateSourceSpendPlan,
  CreateLead,
  CreateLeadSource,
  CrmSummary,
  CrmTimelineEvent,
  DashboardEvent,
  DashboardReminder,
  DashboardSummary,
  FeedbackRequest,
  FeedbackResponse,
  FeedbackForm,
  FeedbackFormField,
  FeedbackFormSubmission,
  CreateFeedbackForm,
  Invoice,
  InvoiceDefaultsSnapshot,
  InvoiceParty,
  InvoiceSettings,
  InvoiceTaxRate,
  JournalEntry,
  Lead,
  LeadSource,
  MeetingNotification,
  MoneyEntry,
  MoneySummary,
  PipelineSourcePerformance,
  PaymentMethod,
  Project,
  ProjectSubtask,
  ProjectTask,
  Proposal,
  ProposalConversion,
  ProposalLineItem,
  PublicContractSignature,
  PublicContractSigning,
  SenderContractSigning,
  SourceSpendPlan,
  SourceSpendSummary,
  UpdateContract,
  UpdateDashboardReminder,
  UpdateInvoice,
  UpdateInvoiceSettings,
  UpdateProject,
  UpdateProposal,
  UpdateSourceSpendPlan,
  UpdateLead,
  UpdateLeadSource,
  UpdatePipelineLead,
  PlatformNotification
} from "@centralee/shared";
import type { Env } from "../env";
import { getGoogleAccessToken } from "../auth/googleAccessToken";
import type { GrowthStore } from "./growthRoutes";
import { commercialLineTotal, conversionIsComplete, invoiceTotalFromLines } from "./workflowRules";

type FirestoreValue =
  | { stringValue: string }
  | { booleanValue: boolean }
  | { doubleValue: number }
  | { integerValue: string }
  | { nullValue: null }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

type FirestoreDocument = {
  name: string;
  fields?: Record<string, FirestoreValue>;
};

function documentsBase(env: Env) {
  return `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
}

function documentName(env: Env, path: string) {
  return `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}`;
}

function documentId(document: FirestoreDocument) {
  return document.name.split("/").at(-1) ?? "";
}

function stringValue(value: string | undefined | null): FirestoreValue {
  return value ? { stringValue: value } : { nullValue: null };
}

function numberValue(value: number | undefined): FirestoreValue {
  return typeof value === "number" ? { doubleValue: value } : { nullValue: null };
}

function booleanValue(value: boolean | undefined): FirestoreValue {
  return typeof value === "boolean" ? { booleanValue: value } : { nullValue: null };
}

function stringArrayValue(values: string[] | undefined): FirestoreValue {
  return {
    arrayValue: {
      values: (values ?? []).map((value) => ({ stringValue: value }))
    }
  };
}

function jsonStringValue(value: unknown): FirestoreValue {
  return { stringValue: JSON.stringify(value) };
}

function readString(fields: Record<string, FirestoreValue> | undefined, key: string) {
  const value = fields?.[key];
  return value && "stringValue" in value ? value.stringValue : undefined;
}

function readNumber(fields: Record<string, FirestoreValue> | undefined, key: string) {
  const value = fields?.[key];

  if (!value) {
    return undefined;
  }

  if ("doubleValue" in value) {
    return value.doubleValue;
  }

  if ("integerValue" in value) {
    return Number(value.integerValue);
  }

  return undefined;
}

function readBoolean(fields: Record<string, FirestoreValue> | undefined, key: string) {
  const value = fields?.[key];
  return value && "booleanValue" in value ? value.booleanValue : undefined;
}

function readStringArray(fields: Record<string, FirestoreValue> | undefined, key: string) {
  const value = fields?.[key];

  if (!value || !("arrayValue" in value)) {
    return [];
  }

  return (value.arrayValue.values ?? [])
    .map((item) => ("stringValue" in item ? item.stringValue : undefined))
    .filter((item): item is string => typeof item === "string");
}

function readJson<T>(fields: Record<string, FirestoreValue> | undefined, key: string, fallback: T): T {
  const value = readString(fields, key);

  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function lastThreeMonths(reference = new Date()) {
  return Array.from({ length: 3 }, (_, index) => {
    const date = new Date(Date.UTC(reference.getUTCFullYear(), reference.getUTCMonth() - (2 - index), 1));
    return date.toISOString().slice(0, 7);
  });
}

function totalConversion(rows: Array<{ clientsWon: number; totalPipelineLeads: number }>) {
  const leads = rows.reduce((sum, row) => sum + row.totalPipelineLeads, 0);
  const clients = rows.reduce((sum, row) => sum + row.clientsWon, 0);
  return leads > 0 ? (clients / leads) * 100 : 0;
}

function leadPerformanceMonth(lead: Lead) {
  return (lead.wonAt ?? lead.updatedAt ?? lead.enteredPipelineAt ?? lead.createdAt ?? "").slice(0, 7);
}

async function firestoreFetch(env: Env, path: string, init: RequestInit = {}) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");

  return fetch(`${documentsBase(env)}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      ...init.headers
    }
  });
}

async function getDocument(env: Env, path: string) {
  const response = await firestoreFetch(env, `/${path}`);

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Firestore get ${path} failed with ${response.status}`);
  }

  return (await response.json()) as FirestoreDocument;
}

async function listDocuments(env: Env, path: string) {
  const documents: FirestoreDocument[] = [];
  let pageToken: string | undefined;

  do {
    const searchParams = new URLSearchParams({ pageSize: "100" });

    if (pageToken) {
      searchParams.set("pageToken", pageToken);
    }

    const response = await firestoreFetch(env, `/${path}?${searchParams.toString()}`);

    if (response.status === 404) {
      return documents;
    }

    if (!response.ok) {
      throw new Error(`Firestore list ${path} failed with ${response.status}`);
    }

    const body = (await response.json()) as { documents?: FirestoreDocument[]; nextPageToken?: string };
    documents.push(...(body.documents ?? []));
    pageToken = body.nextPageToken;
  } while (pageToken);

  return documents;
}

async function commit(env: Env, writes: unknown[]) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  const response = await fetch(`${documentsBase(env)}:commit`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({ writes })
  });

  if (!response.ok) {
    throw new Error(`Firestore commit failed with ${response.status}`);
  }
}

function createWrite(env: Env, path: string, fields: Record<string, FirestoreValue>) {
  return {
    update: {
      name: documentName(env, path),
      fields
    },
    currentDocument: { exists: false }
  };
}

function patchWrite(env: Env, path: string, fields: Record<string, FirestoreValue>) {
  return {
    update: {
      name: documentName(env, path),
      fields
    },
    updateMask: {
      fieldPaths: Object.keys(fields)
    }
  };
}

function deleteWrite(env: Env, path: string) {
  return {
    delete: documentName(env, path)
  };
}

function transformWrite(env: Env, path: string, fieldPath: string, amount: number) {
  return {
    transform: {
      document: documentName(env, path),
      fieldTransforms: [
        {
          fieldPath,
          increment: { integerValue: amount.toString() }
        }
      ]
    }
  };
}

function sourceFromDocument(document: FirestoreDocument): LeadSource {
  const fields = document.fields;

  return {
    id: readString(fields, "id") ?? documentId(document),
    name: readString(fields, "name") ?? "Untitled source",
    category: (readString(fields, "category") as LeadSource["category"] | undefined) ?? "other",
    costType: (readString(fields, "costType") as LeadSource["costType"] | undefined) ?? "free",
    defaultCurrency: readString(fields, "defaultCurrency") ?? "INR",
    defaultCost: readNumber(fields, "defaultCost") ?? 0,
    status: (readString(fields, "status") as LeadSource["status"] | undefined) ?? "active",
    createdAt: readString(fields, "createdAt"),
    updatedAt: readString(fields, "updatedAt")
  };
}

function spendPlanFromDocument(document: FirestoreDocument): SourceSpendPlan {
  const fields = document.fields;

  return {
    id: readString(fields, "id") ?? documentId(document),
    sourceId: readString(fields, "sourceId") ?? "",
    frequency: (readString(fields, "frequency") as SourceSpendPlan["frequency"] | undefined) ?? "daily",
    amount: readNumber(fields, "amount") ?? 0,
    currency: readString(fields, "currency") ?? "INR",
    startDate: readString(fields, "startDate") ?? "",
    endDate: readString(fields, "endDate"),
    notes: readString(fields, "notes"),
    status: (readString(fields, "status") as SourceSpendPlan["status"] | undefined) ?? "active",
    createdAt: readString(fields, "createdAt"),
    updatedAt: readString(fields, "updatedAt")
  };
}

function clientFromDocument(document: FirestoreDocument): Client {
  const fields = document.fields;
  const projectNames = readStringArray(fields, "projectNames");

  return {
    id: readString(fields, "id") ?? documentId(document),
    name: readString(fields, "name") ?? "Unnamed client",
    companyName: readString(fields, "companyName"),
    email: readString(fields, "email"),
    phone: readString(fields, "phone"),
    status: (readString(fields, "status") as Client["status"] | undefined) ?? "active",
    projectNames:
      projectNames.length > 0 ? projectNames : [readString(fields, "primaryProjectName")].filter((value): value is string => Boolean(value)),
    monthlyFeedbackEnabled: readBoolean(fields, "monthlyFeedbackEnabled") ?? false,
    projectCompletionFeedbackEnabled: readBoolean(fields, "projectCompletionFeedbackEnabled") ?? false
  };
}

function feedbackRequestFromDocument(document: FirestoreDocument): FeedbackRequest {
  const fields = document.fields;
  const responseJson = readString(fields, "responseJson");
  let response: FeedbackResponse | undefined;
  if (responseJson) {
    try { response = JSON.parse(responseJson) as FeedbackResponse; } catch { response = undefined; }
  }
  return {
    id: readString(fields, "id") ?? documentId(document),
    clientId: readString(fields, "clientId") ?? "",
    clientName: readString(fields, "clientName") ?? "Client",
    projectId: readString(fields, "projectId"),
    projectName: readString(fields, "projectName"),
    trigger: (readString(fields, "trigger") as FeedbackRequest["trigger"] | undefined) ?? "manual",
    status: (readString(fields, "status") as FeedbackRequest["status"] | undefined) ?? "pending",
    publicToken: readString(fields, "publicToken") ?? "",
    createdAt: readString(fields, "createdAt") ?? new Date(0).toISOString(),
    sentAt: readString(fields, "sentAt"),
    expiresAt: readString(fields, "expiresAt") ?? new Date(0).toISOString(),
    respondedAt: readString(fields, "respondedAt"),
    error: readString(fields, "error"),
    response
  };
}

function feedbackFormFromDocument(document: FirestoreDocument): FeedbackForm {
  const fields = document.fields;
  let formFields: FeedbackFormField[] = [];
  try { formFields = JSON.parse(readString(fields, "fieldsJson") ?? "[]") as FeedbackFormField[]; } catch { formFields = []; }
  return {
    id: readString(fields, "id") ?? documentId(document),
    name: readString(fields, "name") ?? "Untitled form",
    description: readString(fields, "description"),
    fields: formFields,
    publicToken: readString(fields, "publicToken") ?? "",
    responseCount: readNumber(fields, "responseCount") ?? 0,
    createdAt: readString(fields, "createdAt") ?? new Date(0).toISOString(),
    updatedAt: readString(fields, "updatedAt") ?? new Date(0).toISOString()
  };
}

function feedbackFormSubmissionFromDocument(document: FirestoreDocument): FeedbackFormSubmission {
  const fields = document.fields;
  let answers: Record<string, string | number> = {};
  try { answers = JSON.parse(readString(fields, "answersJson") ?? "{}") as Record<string, string | number>; } catch { answers = {}; }
  return {
    id: readString(fields, "id") ?? documentId(document),
    formId: readString(fields, "formId") ?? "",
    clientId: readString(fields, "clientId"),
    clientName: readString(fields, "clientName"),
    answers,
    submittedAt: readString(fields, "submittedAt") ?? new Date(0).toISOString()
  };
}

function clientSummaryFromDocument(document: FirestoreDocument): Omit<ClientSummaryItem, "quality"> {
  const base = clientFromDocument(document);
  const fields = document.fields;

  return {
    ...base,
    sourceName: readString(fields, "sourceName") ?? "Unknown",
    sourceCostType: (readString(fields, "sourceCostType") as ClientSummaryItem["sourceCostType"] | undefined) ?? "free",
    acquisitionCost: readNumber(fields, "acquisitionCost") ?? 0,
    totalExpectedRevenue: readNumber(fields, "totalExpectedRevenue") ?? 0,
    totalPaid: readNumber(fields, "totalPaid") ?? 0,
    totalOutstanding: readNumber(fields, "totalOutstanding") ?? 0
  };
}

function leadFromDocument(document: FirestoreDocument): Lead {
  const fields = document.fields;
  const pipelineStage = readString(fields, "pipelineStage") as Lead["pipelineStage"] | undefined;

  return {
    id: readString(fields, "id") ?? documentId(document),
    title: readString(fields, "title") ?? "Untitled lead",
    contactName: readString(fields, "contactName"),
    email: readString(fields, "email"),
    phone: readString(fields, "phone"),
    sourceId: readString(fields, "sourceId"),
    sourceName: readString(fields, "sourceName") ?? "Unknown",
    sourceCostType: (readString(fields, "sourceCostType") as Lead["sourceCostType"] | undefined) ?? "free",
    acquisitionCost: readNumber(fields, "acquisitionCost") ?? 0,
    value: readNumber(fields, "value") ?? 0,
    currency: readString(fields, "currency") ?? "INR",
    notes: readString(fields, "notes"),
    leadStatus: (readString(fields, "leadStatus") as Lead["leadStatus"] | undefined) ?? "new",
    pipelineStatus: (readString(fields, "pipelineStatus") as Lead["pipelineStatus"] | undefined) ?? "not_started",
    pipelineStage: pipelineStage ?? null,
    enteredPipelineAt: readString(fields, "enteredPipelineAt") ?? null,
    wonAt: readString(fields, "wonAt") ?? null,
    nextFollowUpAt: readString(fields, "nextFollowUpAt"),
    lostReason: readString(fields, "lostReason"),
    clientId: readString(fields, "clientId"),
    createdAt: readString(fields, "createdAt"),
    updatedAt: readString(fields, "updatedAt")
  };
}

function proposalFromDocument(document: FirestoreDocument): Proposal {
  const fields = document.fields;

  return {
    id: readString(fields, "id") ?? documentId(document),
    leadId: readString(fields, "leadId"),
    clientId: readString(fields, "clientId"),
    projectId: readString(fields, "projectId"),
    title: readString(fields, "title") ?? "Untitled proposal",
    status: (readString(fields, "status") as Proposal["status"] | undefined) ?? "draft",
    contactName: readString(fields, "contactName"),
    contactEmail: readString(fields, "contactEmail"),
    contactPhone: readString(fields, "contactPhone"),
    sourceName: readString(fields, "sourceName"),
    sourceCostType: readString(fields, "sourceCostType") as Proposal["sourceCostType"] | undefined,
    currency: readString(fields, "currency") ?? "INR",
    value: readNumber(fields, "value") ?? 0,
    scope: readString(fields, "scope"),
    timeline: readString(fields, "timeline"),
    terms: readString(fields, "terms"),
    engagementType: (readString(fields, "engagementType") as Proposal["engagementType"] | undefined) ?? "one_time",
    serviceCommitment: readString(fields, "serviceCommitment"),
    startDate: readString(fields, "startDate"),
    validUntil: readString(fields, "validUntil"),
    clientResponsibilities: readString(fields, "clientResponsibilities"),
    revisionPolicy: readString(fields, "revisionPolicy"),
    cancellationTerms: readString(fields, "cancellationTerms"),
    communicationCadence: readString(fields, "communicationCadence"),
    questions: readJson<Proposal["questions"]>(fields, "questionsJson", []),
    creatorName: readString(fields, "creatorName"),
    creatorCentraleeId: readString(fields, "creatorCentraleeId"),
    lineItems: readJson<ProposalLineItem[]>(fields, "lineItemsJson", []),
    publicToken: readString(fields, "publicToken"),
    acceptedAt: readString(fields, "acceptedAt"),
    declinedAt: readString(fields, "declinedAt"),
    conversionTaskStatus: (readString(fields, "conversionTaskStatus") as Proposal["conversionTaskStatus"] | undefined) ?? "none",
    conversionSelection: readJson<ProposalConversion | undefined>(fields, "conversionSelectionJson", undefined),
    templateCategory: readString(fields, "templateCategory"),
    signerName: readString(fields, "signerName"),
    signerEmail: readString(fields, "signerEmail"),
    signedAt: readString(fields, "signedAt"),
    typedSignature: readString(fields, "typedSignature"),
    signatureIp: readString(fields, "signatureIp"),
    sentAt: readString(fields, "sentAt"),
    createdAt: readString(fields, "createdAt"),
    updatedAt: readString(fields, "updatedAt")
  };
}

function projectSubtaskValue(subtask: CreateProject["tasks"][number]["subtasks"][number] | ProjectSubtask): FirestoreValue {
  return {
    mapValue: {
      fields: {
        id: { stringValue: "id" in subtask ? subtask.id : crypto.randomUUID() },
        title: { stringValue: subtask.title },
        status: { stringValue: "status" in subtask ? subtask.status : "todo" },
        estimatedHours: numberValue(subtask.estimatedHours),
        ...(subtask.dueDate ? { dueDate: { stringValue: subtask.dueDate } } : {})
      }
    }
  };
}

function projectTaskValue(task: CreateProject["tasks"][number] | ProjectTask): FirestoreValue {
  return {
    mapValue: {
      fields: {
        id: { stringValue: "id" in task ? task.id : crypto.randomUUID() },
        title: { stringValue: task.title },
        status: { stringValue: "status" in task ? task.status : "todo" },
        estimatedHours: numberValue(task.estimatedHours),
        subtasks: {
          arrayValue: {
            values: task.subtasks.map(projectSubtaskValue)
          }
        },
        ...(task.dueDate ? { dueDate: { stringValue: task.dueDate } } : {}),
        ...(task.phase ? { phase: { stringValue: task.phase } } : {}),
        priority: { stringValue: ("priority" in task && task.priority) ? task.priority : "medium" },
        dependsOnTaskIds: { arrayValue: { values: (("dependsOnTaskIds" in task && task.dependsOnTaskIds) ? task.dependsOnTaskIds : []).map((id) => ({ stringValue: id })) } },
        ...(task.assignedTo ? { assignedTo: { stringValue: task.assignedTo } } : {})
      }
    }
  };
}

function projectSubtaskFromValue(value: FirestoreValue): ProjectSubtask | null {
  if (!("mapValue" in value)) {
    return null;
  }

  const fields = value.mapValue.fields;

  return {
    id: readString(fields, "id") ?? crypto.randomUUID(),
    title: readString(fields, "title") ?? "Untitled subtask",
    status: (readString(fields, "status") as ProjectSubtask["status"] | undefined) ?? "todo",
    estimatedHours: readNumber(fields, "estimatedHours") ?? 0,
    dueDate: readString(fields, "dueDate")
  };
}

function projectTaskFromValue(value: FirestoreValue): ProjectTask | null {
  if (!("mapValue" in value)) {
    return null;
  }

  const fields = value.mapValue.fields;
  const subtasksValue = fields?.subtasks;
  const subtasks =
    subtasksValue && "arrayValue" in subtasksValue
      ? (subtasksValue.arrayValue.values ?? []).map(projectSubtaskFromValue).filter((item): item is ProjectSubtask => Boolean(item))
      : [];
  const depsValue = fields?.dependsOnTaskIds;
  const dependsOnTaskIds =
    depsValue && "arrayValue" in depsValue
      ? (depsValue.arrayValue.values ?? []).map((v) => ("stringValue" in v ? v.stringValue : "")).filter(Boolean)
      : [];

  return {
    id: readString(fields, "id") ?? crypto.randomUUID(),
    title: readString(fields, "title") ?? "Untitled task",
    status: (readString(fields, "status") as ProjectTask["status"] | undefined) ?? "todo",
    estimatedHours: readNumber(fields, "estimatedHours") ?? 0,
    subtasks,
    dueDate: readString(fields, "dueDate"),
    phase: readString(fields, "phase"),
    priority: (readString(fields, "priority") as ProjectTask["priority"] | undefined) ?? "medium",
    dependsOnTaskIds,
    assignedTo: readString(fields, "assignedTo")
  };
}

function projectFromDocument(document: FirestoreDocument): Project {
  const fields = document.fields;
  const tasksValue = fields?.tasks;
  const tasks =
    tasksValue && "arrayValue" in tasksValue
      ? (tasksValue.arrayValue.values ?? []).map(projectTaskFromValue).filter((item): item is ProjectTask => Boolean(item))
      : [];

  return {
    id: readString(fields, "id") ?? documentId(document),
    name: readString(fields, "name") ?? "Untitled project",
    clientId: readString(fields, "clientId"),
    proposalId: readString(fields, "proposalId"),
    contractId: readString(fields, "contractId"),
    clientName: readString(fields, "clientName"),
    kind: (readString(fields, "kind") as Project["kind"] | undefined) ?? "standalone",
    worth: readNumber(fields, "worth") ?? 0,
    currency: readString(fields, "currency") ?? "INR",
    dueDate: readString(fields, "dueDate"),
    estimatedHours: readNumber(fields, "estimatedHours") ?? 0,
    status: (readString(fields, "status") as Project["status"] | undefined) ?? "new",
    description: readString(fields, "description"),
    tasks,
    linkedContractCount: readNumber(fields, "linkedContractCount") ?? 0,
    linkedInvoiceCount: readNumber(fields, "linkedInvoiceCount") ?? 0,
    createdAt: readString(fields, "createdAt"),
    updatedAt: readString(fields, "updatedAt")
  };
}

function dashboardReminderFromDocument(document: FirestoreDocument): DashboardReminder {
  const fields = document.fields;

  return {
    id: readString(fields, "id") ?? documentId(document),
    title: readString(fields, "title") ?? "Untitled reminder",
    date: readString(fields, "date") ?? "",
    notes: readString(fields, "notes"),
    status: (readString(fields, "status") as DashboardReminder["status"] | undefined) ?? "open",
    priority: (readString(fields, "priority") as DashboardReminder["priority"] | undefined) ?? "medium",
    createdAt: readString(fields, "createdAt"),
    updatedAt: readString(fields, "updatedAt")
  };
}

function dashboardReminderFields(
  workspaceId: string,
  reminderId: string,
  userId: string,
  reminder: DashboardReminder,
  now: string
): Record<string, FirestoreValue> {
  return {
    id: { stringValue: reminderId },
    workspaceId: { stringValue: workspaceId },
    title: { stringValue: reminder.title },
    date: { stringValue: reminder.date },
    notes: stringValue(reminder.notes),
    status: { stringValue: reminder.status },
    priority: { stringValue: reminder.priority },
    createdAt: { stringValue: reminder.createdAt ?? now },
    updatedAt: { stringValue: now },
    updatedBy: { stringValue: userId }
  };
}

function startOfToday() {
  return new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
}

function daysBetween(today: Date, value: string) {
  return Math.floor((parseDate(value).getTime() - today.getTime()) / 86_400_000);
}

function statusForDate(date: string, completed = false): DashboardEvent["status"] {
  if (completed) {
    return "done";
  }

  const delta = daysBetween(startOfToday(), date);
  if (delta < 0) {
    return "overdue";
  }
  if (delta === 0) {
    return "due_today";
  }
  return "upcoming";
}

function projectDeadlineEvent(project: Project): DashboardEvent | null {
  if (!project.dueDate) {
    return null;
  }

  const status = statusForDate(project.dueDate, project.status === "completed");
  return {
    id: `project_${project.id}`,
    type: "project_deadline",
    title: `${project.name} deadline`,
    date: project.dueDate,
    status,
    priority: status === "overdue" || status === "due_today" ? "high" : "medium",
    sourceLabel: "Project",
    sourcePath: "/projects",
    sourceId: project.id,
    description: project.clientName ? `Client: ${project.clientName}` : undefined
  };
}

function invoiceEvent(invoice: Invoice): DashboardEvent | null {
  if (!invoice.dueDate) {
    return null;
  }

  if (invoice.status === "paid" && invoice.paidAt) {
    return {
      id: `invoice_paid_${invoice.id}`,
      type: "invoice_paid",
      title: `${invoice.invoiceNumber} paid`,
      date: invoice.paidAt.slice(0, 10),
      status: "done",
      priority: "low",
      sourceLabel: "Invoice",
      sourcePath: "/invoices",
      sourceId: invoice.id,
      description: invoice.recipientSnapshot.companyName ?? invoice.recipientSnapshot.name
    };
  }

  if (invoice.status === "paid" || invoice.status === "void") {
    return null;
  }

  const status = statusForDate(invoice.dueDate);
  return {
    id: `invoice_${invoice.id}`,
    type: status === "overdue" ? "invoice_overdue" : "invoice_due",
    title: `${invoice.invoiceNumber} due`,
    date: invoice.dueDate,
    status,
    priority: status === "overdue" || status === "due_today" ? "high" : "medium",
    sourceLabel: "Invoice",
    sourcePath: "/invoices",
    sourceId: invoice.id,
    description: invoice.recipientSnapshot.companyName ?? invoice.recipientSnapshot.name
  };
}

function reminderEvent(reminder: DashboardReminder): DashboardEvent {
  return {
    id: `reminder_${reminder.id}`,
    type: "manual_reminder",
    title: reminder.title,
    date: reminder.date,
    status: statusForDate(reminder.date, reminder.status === "done"),
    priority: reminder.priority,
    sourceLabel: "Reminder",
    sourcePath: "/dashboard",
    sourceId: reminder.id,
    description: reminder.notes
  };
}

function invoiceSettingsDefaults(): InvoiceSettings {
  return {
    businessName: undefined,
    contactName: undefined,
    email: undefined,
    phone: undefined,
    address: undefined,
    legalName: undefined,
    worksSolo: false,
    currency: "INR",
    invoicePrefix: "INV",
    defaultDueDays: 7,
    defaultNotes: undefined,
    taxRates: [],
    paymentMethods: [],
    meetingBookingEnabled: false,
    meetingAvailability: []
  };
}

function invoiceDefaultsSnapshot(settings: InvoiceSettings): InvoiceDefaultsSnapshot {
  return {
    invoicePrefix: settings.invoicePrefix,
    defaultDueDays: settings.defaultDueDays,
    defaultNotes: settings.defaultNotes,
    taxRates: settings.taxRates
  };
}

function senderSnapshotFromSettings(settings: InvoiceSettings): InvoiceParty {
  return {
    name: settings.contactName || settings.businessName || "Workspace",
    companyName: settings.businessName,
    email: settings.email,
    phone: settings.phone,
    address: settings.address
  };
}

function invoiceSettingsFromDocument(document: FirestoreDocument | null): InvoiceSettings {
  if (!document) {
    return invoiceSettingsDefaults();
  }

  const fields = document.fields;
  const defaults = invoiceSettingsDefaults();

  return {
    businessName: readString(fields, "businessName") ?? defaults.businessName,
    contactName: readString(fields, "contactName") ?? defaults.contactName,
    email: readString(fields, "email") ?? defaults.email,
    phone: readString(fields, "phone") ?? defaults.phone,
    address: readString(fields, "address") ?? defaults.address,
    legalName: readString(fields, "legalName") ?? defaults.legalName,
    worksSolo: readBoolean(fields, "worksSolo") ?? defaults.worksSolo,
    currency: readString(fields, "currency") ?? defaults.currency,
    invoicePrefix: readString(fields, "invoicePrefix") ?? defaults.invoicePrefix,
    defaultDueDays: readNumber(fields, "defaultDueDays") ?? defaults.defaultDueDays,
    defaultNotes: readString(fields, "defaultNotes") ?? defaults.defaultNotes,
    taxRates: readJson<InvoiceTaxRate[]>(fields, "taxRatesJson", defaults.taxRates),
    paymentMethods: readJson<PaymentMethod[]>(fields, "paymentMethodsJson", defaults.paymentMethods),
    meetingBookingEnabled: readBoolean(fields, "meetingBookingEnabled") ?? defaults.meetingBookingEnabled,
    meetingAvailability: readJson<InvoiceSettings["meetingAvailability"]>(fields, "meetingAvailabilityJson", defaults.meetingAvailability)
  };
}

function invoiceSettingsFields(
  workspaceId: string,
  userId: string,
  input: InvoiceSettings,
  now: string
): Record<string, FirestoreValue> {
  return {
    workspaceId: { stringValue: workspaceId },
    businessName: stringValue(input.businessName),
    contactName: stringValue(input.contactName),
    email: stringValue(input.email),
    phone: stringValue(input.phone),
    address: stringValue(input.address),
    legalName: stringValue(input.legalName),
    worksSolo: booleanValue(input.worksSolo),
    currency: { stringValue: input.currency },
    invoicePrefix: { stringValue: input.invoicePrefix },
    defaultDueDays: numberValue(input.defaultDueDays),
    defaultNotes: stringValue(input.defaultNotes),
    taxRatesJson: jsonStringValue(input.taxRates),
    paymentMethodsJson: jsonStringValue(input.paymentMethods),
    meetingBookingEnabled: booleanValue(input.meetingBookingEnabled),
    meetingAvailabilityJson: jsonStringValue(input.meetingAvailability),
    updatedAt: { stringValue: now },
    updatedBy: { stringValue: userId }
  };
}

function projectSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatPartsInTimezone(value: string, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });

  const parts = formatter.formatToParts(new Date(value));
  const weekday = parts.find((part) => part.type === "weekday")?.value.toLowerCase() ?? "";
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? "0");

  return { weekday, minutes: hour * 60 + minute };
}

function timeTextToMinutes(value: string) {
  const [hourText, minuteText] = value.split(":");
  return Number(hourText) * 60 + Number(minuteText);
}

function requestMatchesAvailability(
  settings: InvoiceSettings,
  workspaceTimeZone: string,
  input: CreateMeetingRequest
) {
  if (!settings.meetingBookingEnabled) {
    return "Meeting booking is not enabled for this project.";
  }

  if (settings.meetingAvailability.length === 0) {
    return "No meeting availability has been configured yet.";
  }

  const start = new Date(input.requestedStartAt);
  const end = new Date(input.requestedEndAt);

  if (start.getTime() - Date.now() < 60 * 60 * 1000) {
    return "Meetings must be booked at least 1 hour in advance.";
  }

  const startParts = formatPartsInTimezone(input.requestedStartAt, workspaceTimeZone);
  const endParts = formatPartsInTimezone(input.requestedEndAt, workspaceTimeZone);

  const matchingWindow = settings.meetingAvailability.find((window) => {
    if (window.day !== startParts.weekday || window.day !== endParts.weekday) {
      return false;
    }

    const windowStart = timeTextToMinutes(window.startTime);
    const windowEnd = timeTextToMinutes(window.endTime);
    return startParts.minutes >= windowStart && endParts.minutes <= windowEnd;
  });

  return matchingWindow ? null : "That meeting time falls outside the freelancer's allowed contact window.";
}

function meetingFromDocument(document: FirestoreDocument): MeetingNotification {
  const fields = document.fields;

  return {
    id: readString(fields, "id") ?? documentId(document),
    projectId: readString(fields, "projectId") ?? "",
    projectName: readString(fields, "projectName") ?? "Project",
    projectSlug: readString(fields, "projectSlug"),
    clientId: readString(fields, "clientId"),
    clientName: readString(fields, "clientName") ?? "Client",
    clientEmail: readString(fields, "clientEmail") ?? "",
    requestedStartAt: readString(fields, "requestedStartAt") ?? "",
    requestedEndAt: readString(fields, "requestedEndAt") ?? "",
    requestedTimezone: readString(fields, "requestedTimezone") ?? "UTC",
    status: (readString(fields, "status") as MeetingNotification["status"] | undefined) ?? "pending",
    googleMeetUrl: readString(fields, "googleMeetUrl"),
    reminderSent20m: readBoolean(fields, "reminderSent20m") ?? false
  };
}

function meetingFields(
  workspaceId: string,
  meetingId: string,
  userId: string | null,
  meeting: MeetingNotification,
  now: string
): Record<string, FirestoreValue> {
  return {
    id: { stringValue: meetingId },
    workspaceId: { stringValue: workspaceId },
    projectId: { stringValue: meeting.projectId },
    projectName: { stringValue: meeting.projectName },
    projectSlug: stringValue(meeting.projectSlug),
    clientId: stringValue(meeting.clientId),
    clientName: { stringValue: meeting.clientName },
    clientEmail: { stringValue: meeting.clientEmail },
    requestedStartAt: { stringValue: meeting.requestedStartAt },
    requestedEndAt: { stringValue: meeting.requestedEndAt },
    requestedTimezone: { stringValue: meeting.requestedTimezone },
    status: { stringValue: meeting.status },
    googleMeetUrl: stringValue(meeting.googleMeetUrl),
    reminderSent20m: { booleanValue: meeting.reminderSent20m ?? false },
    date: { stringValue: meeting.requestedStartAt.slice(0, 10) },
    title: { stringValue: `${meeting.clientName} · ${meeting.projectName}` },
    notes: { stringValue: meeting.clientEmail },
    updatedAt: { stringValue: now },
    updatedBy: stringValue(userId)
  };
}

function normalizeInvoiceLineItems(lineItems: CreateInvoice["lineItems"]): Invoice["lineItems"] {
  return lineItems.map((item) => ({
    id: item.id ?? crypto.randomUUID(),
    description: item.description,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    total: item.quantity * item.unitPrice,
    sourceProposalLineItemId: item.sourceProposalLineItemId
  }));
}

function invoiceFromDocument(document: FirestoreDocument): Invoice {
  const fields = document.fields;

  return {
    id: readString(fields, "id") ?? documentId(document),
    invoiceNumber: readString(fields, "invoiceNumber") ?? "INV-0000",
    status: (readString(fields, "status") as Invoice["status"] | undefined) ?? "draft",
    linkedMode: (readString(fields, "linkedMode") as Invoice["linkedMode"] | undefined) ?? "standalone",
    clientId: readString(fields, "clientId"),
    proposalId: readString(fields, "proposalId"),
    projectId: readString(fields, "projectId"),
    contractId: readString(fields, "contractId"),
    issueDate: readString(fields, "issueDate") ?? "",
    dueDate: readString(fields, "dueDate") ?? "",
    currency: readString(fields, "currency") ?? "INR",
    lineItems: readJson<Invoice["lineItems"]>(fields, "lineItemsJson", []),
    subtotal: readNumber(fields, "subtotal") ?? 0,
    taxTotal: readNumber(fields, "taxTotal") ?? 0,
    discountTotal: readNumber(fields, "discountTotal") ?? 0,
    total: readNumber(fields, "total") ?? 0,
    notes: readString(fields, "notes"),
    selectedPaymentMethodIds: readStringArray(fields, "selectedPaymentMethodIds"),
    recipientSnapshot: readJson<InvoiceParty>(fields, "recipientSnapshotJson", { name: "Unknown recipient" }),
    senderSnapshot: readJson<InvoiceParty>(fields, "senderSnapshotJson", { name: "Workspace" }),
    paymentMethodsSnapshot: readJson<PaymentMethod[]>(fields, "paymentMethodsSnapshotJson", []),
    paymentParts: readJson<Invoice["paymentParts"]>(fields, "paymentPartsJson", []),
    defaultsSnapshot: readJson<InvoiceDefaultsSnapshot>(fields, "defaultsSnapshotJson", {
      invoicePrefix: "INV",
      defaultDueDays: 7,
      taxRates: []
    }),
    createdAt: readString(fields, "createdAt"),
    updatedAt: readString(fields, "updatedAt"),
    sentAt: readString(fields, "sentAt"),
    paidAt: readString(fields, "paidAt"),
    recurrence: (readString(fields, "recurrence") as Invoice["recurrence"] | undefined) ?? "none",
    recurringActive: readBoolean(fields, "recurringActive") ?? false,
    nextIssueDate: readString(fields, "nextIssueDate"),
    recurringSourceId: readString(fields, "recurringSourceId")
  };
}

function invoiceFields(
  workspaceId: string,
  invoiceId: string,
  userId: string,
  invoice: Invoice,
  now: string
): Record<string, FirestoreValue> {
  return {
    id: { stringValue: invoiceId },
    workspaceId: { stringValue: workspaceId },
    invoiceNumber: { stringValue: invoice.invoiceNumber },
    status: { stringValue: invoice.status },
    linkedMode: { stringValue: invoice.linkedMode },
    clientId: stringValue(invoice.clientId),
    proposalId: stringValue(invoice.proposalId),
    projectId: stringValue(invoice.projectId),
    contractId: stringValue(invoice.contractId),
    issueDate: { stringValue: invoice.issueDate },
    dueDate: { stringValue: invoice.dueDate },
    currency: { stringValue: invoice.currency },
    lineItemsJson: jsonStringValue(invoice.lineItems),
    subtotal: numberValue(invoice.subtotal),
    taxTotal: numberValue(invoice.taxTotal),
    discountTotal: numberValue(invoice.discountTotal),
    total: numberValue(invoice.total),
    notes: stringValue(invoice.notes),
    selectedPaymentMethodIds: stringArrayValue(invoice.selectedPaymentMethodIds),
    recipientSnapshotJson: jsonStringValue(invoice.recipientSnapshot),
    senderSnapshotJson: jsonStringValue(invoice.senderSnapshot),
    paymentMethodsSnapshotJson: jsonStringValue(invoice.paymentMethodsSnapshot),
    paymentPartsJson: jsonStringValue(invoice.paymentParts),
    defaultsSnapshotJson: jsonStringValue(invoice.defaultsSnapshot),
    createdAt: { stringValue: invoice.createdAt ?? now },
    updatedAt: { stringValue: now },
    sentAt: stringValue(invoice.sentAt),
    paidAt: stringValue(invoice.paidAt),
    recurrence: { stringValue: invoice.recurrence },
    recurringActive: { booleanValue: invoice.recurringActive },
    nextIssueDate: stringValue(invoice.nextIssueDate),
    recurringSourceId: stringValue(invoice.recurringSourceId),
    updatedBy: { stringValue: userId }
  };
}

const defaultAccountingAccounts: AccountingAccount[] = [
  { id: "cash", code: "1000", name: "Cash", type: "asset", status: "active" },
  { id: "accounts_receivable", code: "1100", name: "Accounts receivable", type: "asset", status: "active" },
  { id: "accounts_payable", code: "2000", name: "Accounts payable", type: "liability", status: "active" },
  { id: "tax_payable", code: "2100", name: "Tax payable", type: "liability", status: "active" },
  { id: "owner_equity", code: "3000", name: "Owner equity", type: "equity", status: "active" },
  { id: "sales_revenue", code: "4000", name: "Sales revenue", type: "income", status: "active" },
  { id: "service_revenue", code: "4100", name: "Service revenue", type: "income", status: "active" },
  { id: "lead_acquisition_expense", code: "5000", name: "Lead acquisition expense", type: "expense", status: "active" },
  { id: "operating_expense", code: "5100", name: "Operating expense", type: "expense", status: "active" },
  { id: "tax_expense", code: "5200", name: "Tax expense", type: "expense", status: "active" },
  { id: "write_off_expense", code: "5300", name: "Write-off expense", type: "expense", status: "active" }
];

async function sha256Hex(value: string) {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function accountFromDocument(document: FirestoreDocument): AccountingAccount {
  const fields = document.fields;

  return {
    id: readString(fields, "id") ?? documentId(document),
    code: readString(fields, "code") ?? "0000",
    name: readString(fields, "name") ?? "Untitled account",
    type: (readString(fields, "type") as AccountingAccount["type"] | undefined) ?? "expense",
    status: (readString(fields, "status") as AccountingAccount["status"] | undefined) ?? "active"
  };
}

function accountFields(workspaceId: string, accountId: string, userId: string, account: AccountingAccount, now: string): Record<string, FirestoreValue> {
  return {
    id: { stringValue: accountId },
    workspaceId: { stringValue: workspaceId },
    code: { stringValue: account.code },
    name: { stringValue: account.name },
    type: { stringValue: account.type },
    status: { stringValue: account.status },
    createdAt: { stringValue: now },
    updatedAt: { stringValue: now },
    updatedBy: { stringValue: userId }
  };
}

function moneyEntryFromDocument(document: FirestoreDocument): MoneyEntry {
  const fields = document.fields;

  return {
    id: readString(fields, "id") ?? documentId(document),
    type: (readString(fields, "type") as MoneyEntry["type"] | undefined) ?? "income",
    amount: readNumber(fields, "amount") ?? 0,
    currency: readString(fields, "currency") ?? "INR",
    occurredOn: readString(fields, "occurredOn") ?? "",
    description: readString(fields, "description") ?? "Money entry",
    clientId: readString(fields, "clientId"),
    leadId: readString(fields, "leadId"),
    projectId: readString(fields, "projectId"),
    contractId: readString(fields, "contractId"),
    invoiceId: readString(fields, "invoiceId"),
    category: readString(fields, "category"),
    taxRate: readNumber(fields, "taxRate"),
    createdAt: readString(fields, "createdAt"),
    updatedAt: readString(fields, "updatedAt")
  };
}

function moneyEntryFields(workspaceId: string, entryId: string, userId: string, entry: MoneyEntry, now: string): Record<string, FirestoreValue> {
  return {
    id: { stringValue: entryId },
    workspaceId: { stringValue: workspaceId },
    type: { stringValue: entry.type },
    amount: numberValue(entry.amount),
    currency: { stringValue: entry.currency },
    occurredOn: { stringValue: entry.occurredOn },
    description: { stringValue: entry.description },
    clientId: stringValue(entry.clientId),
    leadId: stringValue(entry.leadId),
    projectId: stringValue(entry.projectId),
    contractId: stringValue(entry.contractId),
    invoiceId: stringValue(entry.invoiceId),
    category: stringValue(entry.category),
    taxRate: numberValue(entry.taxRate),
    createdAt: { stringValue: entry.createdAt ?? now },
    updatedAt: { stringValue: now },
    updatedBy: { stringValue: userId }
  };
}

function journalEntryFromDocument(document: FirestoreDocument): JournalEntry {
  const fields = document.fields;

  return {
    id: readString(fields, "id") ?? documentId(document),
    occurredOn: readString(fields, "occurredOn") ?? "",
    memo: readString(fields, "memo") ?? "Journal entry",
    sourceType: readString(fields, "sourceType"),
    sourceId: readString(fields, "sourceId"),
    lines: readJson<JournalEntry["lines"]>(fields, "linesJson", []),
    createdAt: readString(fields, "createdAt"),
    updatedAt: readString(fields, "updatedAt")
  };
}

function journalEntryFields(workspaceId: string, journalId: string, userId: string, entry: JournalEntry, now: string): Record<string, FirestoreValue> {
  return {
    id: { stringValue: journalId },
    workspaceId: { stringValue: workspaceId },
    occurredOn: { stringValue: entry.occurredOn },
    memo: { stringValue: entry.memo },
    sourceType: stringValue(entry.sourceType),
    sourceId: stringValue(entry.sourceId),
    linesJson: jsonStringValue(entry.lines),
    createdAt: { stringValue: entry.createdAt ?? now },
    updatedAt: { stringValue: now },
    updatedBy: { stringValue: userId }
  };
}

function journalForMoneyEntry(entry: MoneyEntry): CreateJournalEntry {
  if (entry.type === "expense") {
    return {
      occurredOn: entry.occurredOn,
      memo: entry.description,
      sourceType: "money_entry",
      sourceId: entry.id,
      lines: [
        { accountId: "operating_expense", debit: entry.amount, credit: 0 },
        { accountId: "cash", debit: 0, credit: entry.amount }
      ]
    };
  }

  if (entry.type === "tax") {
    return {
      occurredOn: entry.occurredOn,
      memo: entry.description,
      sourceType: "money_entry",
      sourceId: entry.id,
      lines: [
        { accountId: "tax_expense", debit: entry.amount, credit: 0 },
        { accountId: "cash", debit: 0, credit: entry.amount }
      ]
    };
  }

  if (entry.type === "write_off") {
    return {
      occurredOn: entry.occurredOn,
      memo: entry.description,
      sourceType: "money_entry",
      sourceId: entry.id,
      lines: [
        { accountId: "write_off_expense", debit: entry.amount, credit: 0 },
        { accountId: "accounts_receivable", debit: 0, credit: entry.amount }
      ]
    };
  }

  if (entry.type === "payment") {
    return {
      occurredOn: entry.occurredOn,
      memo: entry.description,
      sourceType: "money_entry",
      sourceId: entry.id,
      lines: [
        { accountId: "cash", debit: entry.amount, credit: 0 },
        { accountId: entry.invoiceId ? "accounts_receivable" : "sales_revenue", debit: 0, credit: entry.amount }
      ]
    };
  }

  return {
    occurredOn: entry.occurredOn,
    memo: entry.description,
    sourceType: "money_entry",
    sourceId: entry.id,
    lines: [
      { accountId: "cash", debit: entry.amount, credit: 0 },
      { accountId: entry.type === "adjustment" ? "owner_equity" : "service_revenue", debit: 0, credit: entry.amount }
    ]
  };
}

function contractFromDocument(document: FirestoreDocument): Contract {
  const fields = document.fields;

  return {
    id: readString(fields, "id") ?? documentId(document),
    title: readString(fields, "title") ?? "Untitled contract",
    status: (readString(fields, "status") as Contract["status"] | undefined) ?? "draft",
    templateId: (readString(fields, "templateId") as Contract["templateId"] | undefined) ?? "general_service",
    linkedMode: (readString(fields, "linkedMode") as Contract["linkedMode"] | undefined) ?? "standalone",
    clientId: readString(fields, "clientId"),
    proposalId: readString(fields, "proposalId"),
    projectId: readString(fields, "projectId"),
    invoiceId: readString(fields, "invoiceId"),
    content: readString(fields, "content") ?? "",
    frozenContent: readString(fields, "frozenContent"),
    contentHash: readString(fields, "contentHash"),
    recipientName: readString(fields, "recipientName"),
    recipientEmail: readString(fields, "recipientEmail"),
    linkedSnapshot: readJson<Contract["linkedSnapshot"]>(fields, "linkedSnapshotJson", {}),
    signingTokenHash: readString(fields, "signingTokenHash"),
    signingToken: readString(fields, "signingToken"),
    signingTokenExpiresAt: readString(fields, "signingTokenExpiresAt"),
    sentAt: readString(fields, "sentAt"),
    viewedAt: readString(fields, "viewedAt"),
    signedAt: readString(fields, "signedAt"),
    signatureCertificate: readJson<Contract["signatureCertificate"] | undefined>(fields, "signatureCertificateJson", undefined),
    senderSignatureCertificate: readJson<Contract["senderSignatureCertificate"] | undefined>(fields, "senderSignatureCertificateJson", undefined),
    auditTrail: readJson<ContractAuditEvent[]>(fields, "auditTrailJson", []),
    createdAt: readString(fields, "createdAt"),
    updatedAt: readString(fields, "updatedAt")
  };
}

function contractFields(workspaceId: string, contractId: string, userId: string, contract: Contract, now: string): Record<string, FirestoreValue> {
  return {
    id: { stringValue: contractId },
    workspaceId: { stringValue: workspaceId },
    title: { stringValue: contract.title },
    status: { stringValue: contract.status },
    templateId: { stringValue: contract.templateId },
    linkedMode: { stringValue: contract.linkedMode },
    clientId: stringValue(contract.clientId),
    proposalId: stringValue(contract.proposalId),
    projectId: stringValue(contract.projectId),
    invoiceId: stringValue(contract.invoiceId),
    content: { stringValue: contract.content },
    frozenContent: stringValue(contract.frozenContent),
    contentHash: stringValue(contract.contentHash),
    recipientName: stringValue(contract.recipientName),
    recipientEmail: stringValue(contract.recipientEmail),
    linkedSnapshotJson: jsonStringValue(contract.linkedSnapshot),
    signingTokenHash: stringValue(contract.signingTokenHash),
    signingToken: stringValue(contract.signingToken),
    signingTokenExpiresAt: stringValue(contract.signingTokenExpiresAt),
    sentAt: stringValue(contract.sentAt),
    viewedAt: stringValue(contract.viewedAt),
    signedAt: stringValue(contract.signedAt),
    signatureCertificateJson: contract.signatureCertificate ? jsonStringValue(contract.signatureCertificate) : { nullValue: null },
    senderSignatureCertificateJson: contract.senderSignatureCertificate ? jsonStringValue(contract.senderSignatureCertificate) : { nullValue: null },
    auditTrailJson: jsonStringValue(contract.auditTrail),
    createdAt: { stringValue: contract.createdAt ?? now },
    updatedAt: { stringValue: now },
    updatedBy: { stringValue: userId }
  };
}

async function auditEvent(type: ContractAuditEvent["type"], previousHash: string | undefined, input: Omit<ContractAuditEvent, "id" | "type" | "hash" | "previousHash">): Promise<ContractAuditEvent> {
  const eventWithoutHash = {
    id: crypto.randomUUID(),
    type,
    previousHash,
    ...input
  };
  const hash = await sha256Hex(JSON.stringify(eventWithoutHash));
  return {
    ...eventWithoutHash,
    hash
  };
}

function sourceFields(
  workspaceId: string,
  sourceId: string,
  userId: string,
  input: CreateLeadSource,
  now: string
): Record<string, FirestoreValue> {
  return {
    id: { stringValue: sourceId },
    workspaceId: { stringValue: workspaceId },
    name: { stringValue: input.name },
    category: { stringValue: input.category },
    costType: { stringValue: input.costType },
    defaultCurrency: { stringValue: input.defaultCurrency },
    defaultCost: numberValue(input.defaultCost),
    status: { stringValue: "active" },
    createdAt: { stringValue: now },
    updatedAt: { stringValue: now },
    createdBy: { stringValue: userId },
    updatedBy: { stringValue: userId }
  };
}

function spendPlanFields(
  workspaceId: string,
  sourceId: string,
  planId: string,
  userId: string,
  input: CreateSourceSpendPlan,
  now: string
): Record<string, FirestoreValue> {
  return {
    id: { stringValue: planId },
    workspaceId: { stringValue: workspaceId },
    sourceId: { stringValue: sourceId },
    frequency: { stringValue: input.frequency },
    amount: numberValue(input.amount),
    currency: { stringValue: input.currency },
    startDate: { stringValue: input.startDate },
    endDate: stringValue(input.endDate),
    notes: stringValue(input.notes),
    status: { stringValue: "active" },
    createdAt: { stringValue: now },
    updatedAt: { stringValue: now },
    createdBy: { stringValue: userId },
    updatedBy: { stringValue: userId }
  };
}

function leadFields(workspaceId: string, leadId: string, userId: string, input: CreateLead, now: string): Record<string, FirestoreValue> {
  return {
    id: { stringValue: leadId },
    workspaceId: { stringValue: workspaceId },
    title: { stringValue: input.title },
    contactName: stringValue(input.contactName),
    email: stringValue(input.email),
    phone: stringValue(input.phone),
    sourceId: stringValue(input.sourceId),
    sourceName: { stringValue: input.sourceName },
    sourceCostType: { stringValue: input.sourceCostType },
    acquisitionCost: numberValue(input.acquisitionCost),
    value: numberValue(input.value),
    currency: { stringValue: input.currency },
    notes: stringValue(input.notes),
    leadStatus: { stringValue: input.leadStatus },
    pipelineStatus: { stringValue: "not_started" },
    pipelineStage: { nullValue: null },
    enteredPipelineAt: { nullValue: null },
    wonAt: { nullValue: null },
    nextFollowUpAt: stringValue(input.nextFollowUpAt),
    createdAt: { stringValue: now },
    updatedAt: { stringValue: now },
    createdBy: { stringValue: userId },
    updatedBy: { stringValue: userId }
  };
}

function normalizeProposalLineItems(lineItems: CreateProposal["lineItems"] | Proposal["lineItems"]): ProposalLineItem[] {
  return lineItems.map((item) => ({
    id: item.id ?? crypto.randomUUID(),
    description: item.description,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    total: item.quantity * item.unitPrice
  }));
}

function proposalFields(
  workspaceId: string,
  proposalId: string,
  userId: string,
  proposal: Proposal,
  now: string
): Record<string, FirestoreValue> {
  return {
    id: { stringValue: proposalId },
    workspaceId: { stringValue: workspaceId },
    leadId: stringValue(proposal.leadId),
    clientId: stringValue(proposal.clientId),
    projectId: stringValue(proposal.projectId),
    title: { stringValue: proposal.title },
    status: { stringValue: proposal.status },
    contactName: stringValue(proposal.contactName),
    contactEmail: stringValue(proposal.contactEmail),
    contactPhone: stringValue(proposal.contactPhone),
    sourceName: stringValue(proposal.sourceName),
    sourceCostType: stringValue(proposal.sourceCostType),
    currency: { stringValue: proposal.currency },
    value: numberValue(proposal.value),
    scope: stringValue(proposal.scope),
    timeline: stringValue(proposal.timeline),
    terms: stringValue(proposal.terms),
    engagementType: { stringValue: proposal.engagementType },
    serviceCommitment: stringValue(proposal.serviceCommitment),
    startDate: stringValue(proposal.startDate),
    validUntil: stringValue(proposal.validUntil),
    clientResponsibilities: stringValue(proposal.clientResponsibilities),
    revisionPolicy: stringValue(proposal.revisionPolicy),
    cancellationTerms: stringValue(proposal.cancellationTerms),
    communicationCadence: stringValue(proposal.communicationCadence),
    questionsJson: jsonStringValue(proposal.questions),
    creatorName: stringValue(proposal.creatorName),
    creatorCentraleeId: stringValue(proposal.creatorCentraleeId),
    lineItemsJson: jsonStringValue(proposal.lineItems),
    publicToken: stringValue(proposal.publicToken),
    acceptedAt: stringValue(proposal.acceptedAt),
    declinedAt: stringValue(proposal.declinedAt),
    conversionTaskStatus: { stringValue: proposal.conversionTaskStatus },
    conversionSelectionJson: proposal.conversionSelection ? jsonStringValue(proposal.conversionSelection) : { nullValue: null },
    templateCategory: stringValue(proposal.templateCategory),
    signerName: stringValue(proposal.signerName),
    signerEmail: stringValue(proposal.signerEmail),
    signedAt: stringValue(proposal.signedAt),
    typedSignature: stringValue(proposal.typedSignature),
    signatureIp: stringValue(proposal.signatureIp),
    sentAt: stringValue(proposal.sentAt),
    createdAt: { stringValue: proposal.createdAt ?? now },
    updatedAt: { stringValue: now },
    updatedBy: { stringValue: userId }
  };
}

function clientFields(
  workspaceId: string,
  clientId: string,
  userId: string,
  lead: Lead,
  now: string,
  options: { status?: Client["status"]; expectedRevenue?: number } = {}
): Record<string, FirestoreValue> {
  const expectedRevenue = options.expectedRevenue ?? lead.value;
  return {
    id: { stringValue: clientId },
    workspaceId: { stringValue: workspaceId },
    name: { stringValue: lead.contactName ?? lead.title },
    companyName: stringValue(lead.title),
    email: stringValue(lead.email),
    phone: stringValue(lead.phone),
    status: { stringValue: options.status ?? "active" },
    primaryProjectName: { stringValue: lead.title },
    projectNames: stringArrayValue([lead.title]),
    sourceName: { stringValue: lead.sourceName },
    sourceCostType: { stringValue: lead.sourceCostType },
    acquisitionCost: numberValue(lead.acquisitionCost),
    totalExpectedRevenue: numberValue(expectedRevenue),
    totalPaid: numberValue(0),
    totalOutstanding: numberValue(expectedRevenue),
    createdAt: { stringValue: now },
    updatedAt: { stringValue: now },
    createdBy: { stringValue: userId },
    updatedBy: { stringValue: userId }
  };
}

function manualClientFields(workspaceId: string, clientId: string, userId: string, input: CreateClient, now: string): Record<string, FirestoreValue> {
  return {
    id: { stringValue: clientId },
    workspaceId: { stringValue: workspaceId },
    name: { stringValue: input.name },
    companyName: stringValue(input.companyName),
    email: stringValue(input.email),
    phone: stringValue(input.phone),
    status: { stringValue: "active" },
    primaryProjectName: { nullValue: null },
    projectNames: stringArrayValue([]),
    monthlyFeedbackEnabled: { booleanValue: false },
    projectCompletionFeedbackEnabled: { booleanValue: false },
    sourceName: { stringValue: input.sourceName },
    sourceCostType: { stringValue: input.sourceCostType },
    acquisitionCost: numberValue(input.acquisitionCost),
    totalExpectedRevenue: numberValue(input.totalExpectedRevenue),
    totalPaid: numberValue(0),
    totalOutstanding: numberValue(input.totalExpectedRevenue),
    createdAt: { stringValue: now },
    updatedAt: { stringValue: now },
    createdBy: { stringValue: userId },
    updatedBy: { stringValue: userId }
  };
}

function projectFields(workspaceId: string, projectId: string, userId: string, input: CreateProject, clientName: string | undefined, now: string): Record<string, FirestoreValue> {
  const project: Project = {
    id: projectId,
    name: input.name,
    clientId: input.clientId,
    proposalId: input.proposalId,
    contractId: input.contractId,
    clientName,
    kind: input.kind,
    worth: input.worth,
    currency: input.currency,
    dueDate: input.dueDate,
    estimatedHours: input.estimatedHours,
    status: "new",
    description: input.description,
    tasks: input.tasks.map((task) => ({
      id: crypto.randomUUID(),
      title: task.title,
      status: "todo",
      estimatedHours: task.estimatedHours,
      subtasks: task.subtasks.map((subtask) => ({
        id: crypto.randomUUID(),
        title: subtask.title,
        status: "todo",
        estimatedHours: subtask.estimatedHours,
        dueDate: subtask.dueDate
      })),
      dueDate: task.dueDate,
      phase: task.phase,
      priority: task.priority ?? "medium",
      dependsOnTaskIds: task.dependsOnTaskIds ?? [],
      assignedTo: task.assignedTo
    })),
    linkedContractCount: 0,
    linkedInvoiceCount: 0,
    createdAt: now,
    updatedAt: now
  };

  return projectRecordFields(workspaceId, projectId, userId, project, now);
}

function projectRecordFields(
  workspaceId: string,
  projectId: string,
  userId: string,
  project: Project,
  now: string
): Record<string, FirestoreValue> {
  return {
    id: { stringValue: projectId },
    workspaceId: { stringValue: workspaceId },
    name: { stringValue: project.name },
    clientId: stringValue(project.clientId),
    proposalId: stringValue(project.proposalId),
    contractId: stringValue(project.contractId),
    clientName: stringValue(project.clientName),
    kind: { stringValue: project.kind },
    worth: numberValue(project.worth),
    currency: { stringValue: project.currency },
    dueDate: stringValue(project.dueDate),
    estimatedHours: numberValue(project.estimatedHours),
    status: { stringValue: project.status },
    description: stringValue(project.description),
    tasks: {
      arrayValue: {
        values: project.tasks.map(projectTaskValue)
      }
    },
    linkedContractCount: { integerValue: (project.linkedContractCount ?? 0).toString() },
    linkedInvoiceCount: { integerValue: (project.linkedInvoiceCount ?? 0).toString() },
    createdAt: { stringValue: project.createdAt ?? now },
    updatedAt: { stringValue: now },
    updatedBy: { stringValue: userId }
  };
}

function feedbackRequestFields(workspaceId: string, request: FeedbackRequest): Record<string, FirestoreValue> {
  return {
    id: { stringValue: request.id },
    workspaceId: { stringValue: workspaceId },
    clientId: { stringValue: request.clientId },
    clientName: { stringValue: request.clientName },
    projectId: stringValue(request.projectId),
    projectName: stringValue(request.projectName),
    trigger: { stringValue: request.trigger },
    status: { stringValue: request.status },
    publicToken: { stringValue: request.publicToken },
    createdAt: { stringValue: request.createdAt },
    sentAt: stringValue(request.sentAt),
    expiresAt: { stringValue: request.expiresAt },
    respondedAt: stringValue(request.respondedAt),
    error: stringValue(request.error),
    responseJson: stringValue(request.response ? JSON.stringify(request.response) : undefined)
  };
}

function feedbackFormFields(workspaceId: string, form: FeedbackForm): Record<string, FirestoreValue> {
  return {
    id: { stringValue: form.id }, workspaceId: { stringValue: workspaceId }, name: { stringValue: form.name },
    description: stringValue(form.description), fieldsJson: { stringValue: JSON.stringify(form.fields) },
    publicToken: { stringValue: form.publicToken }, responseCount: { integerValue: String(form.responseCount) },
    createdAt: { stringValue: form.createdAt }, updatedAt: { stringValue: form.updatedAt }
  };
}

function feedbackFormSubmissionFields(workspaceId: string, submission: FeedbackFormSubmission): Record<string, FirestoreValue> {
  return {
    id: { stringValue: submission.id }, workspaceId: { stringValue: workspaceId }, formId: { stringValue: submission.formId },
    clientId: stringValue(submission.clientId), clientName: stringValue(submission.clientName),
    answersJson: { stringValue: JSON.stringify(submission.answers) }, submittedAt: { stringValue: submission.submittedAt }
  };
}



function syncProjectNames(projectNames: string[], previousName: string, nextName?: string) {
  const names = projectNames.filter((name) => name !== previousName);

  if (nextName) {
    names.push(nextName);
  }

  return Array.from(new Set(names));
}

function patchFields(input: Record<string, unknown>, userId: string, now: string) {
  const fields: Record<string, FirestoreValue> = {
    updatedAt: { stringValue: now },
    updatedBy: { stringValue: userId }
  };

  for (const [key, value] of Object.entries(input)) {
    if (typeof value === "string") {
      fields[key] = value ? { stringValue: value } : { nullValue: null };
    } else if (typeof value === "number") {
      fields[key] = numberValue(value);
    } else if (Array.isArray(value) && value.every((item) => typeof item === "string")) {
      fields[key] = stringArrayValue(value);
    } else if (value === null) {
      fields[key] = { nullValue: null };
    }
  }

  return fields;
}

async function requireLead(env: Env, workspaceId: string, leadId: string) {
  const document = await getDocument(env, `workspaces/${workspaceId}/leads/${leadId}`);

  if (!document) {
    throw new Error(`Lead ${leadId} not found`);
  }

  return leadFromDocument(document);
}

async function requireProposal(env: Env, workspaceId: string, proposalId: string) {
  const document = await getDocument(env, `workspaces/${workspaceId}/proposals/${proposalId}`);

  if (!document) {
    throw new Error(`Proposal ${proposalId} not found`);
  }

  return proposalFromDocument(document);
}

async function requireLeadSource(env: Env, workspaceId: string, sourceId: string) {
  const document = await getDocument(env, `workspaces/${workspaceId}/leadSources/${sourceId}`);

  if (!document) {
    throw new Error(`Lead source ${sourceId} not found`);
  }

  return sourceFromDocument(document);
}

async function requireSpendPlan(env: Env, workspaceId: string, sourceId: string, planId: string) {
  const document = await getDocument(env, `workspaces/${workspaceId}/leadSources/${sourceId}/spendPlans/${planId}`);

  if (!document) {
    throw new Error(`Spend plan ${planId} not found`);
  }

  return spendPlanFromDocument(document);
}

async function requireClient(env: Env, workspaceId: string, clientId: string) {
  const document = await getDocument(env, `workspaces/${workspaceId}/clients/${clientId}`);

  if (!document) {
    throw new Error(`Client ${clientId} not found`);
  }

  return clientFromDocument(document);
}

async function requireProject(env: Env, workspaceId: string, projectId: string) {
  const document = await getDocument(env, `workspaces/${workspaceId}/projects/${projectId}`);

  if (!document) {
    throw new Error(`Project ${projectId} not found`);
  }

  return projectFromDocument(document);
}

async function requireInvoice(env: Env, workspaceId: string, invoiceId: string) {
  const document = await getDocument(env, `workspaces/${workspaceId}/invoices/${invoiceId}`);

  if (!document) {
    throw new Error(`Invoice ${invoiceId} not found`);
  }

  return invoiceFromDocument(document);
}

async function requireContract(env: Env, workspaceId: string, contractId: string) {
  const document = await getDocument(env, `workspaces/${workspaceId}/contracts/${contractId}`);

  if (!document) {
    throw new Error(`Contract ${contractId} not found`);
  }

  return contractFromDocument(document);
}

async function getContractDocument(env: Env, workspaceId: string, contractId: string) {
  return getDocument(env, `workspaces/${workspaceId}/contracts/${contractId}`);
}

function workspaceIdFromSigningToken(signingToken: string) {
  const [workspaceId] = signingToken.split(".");
  return workspaceId || null;
}

async function findContractBySigningToken(env: Env, signingToken: string) {
  const workspaceId = workspaceIdFromSigningToken(signingToken);

  if (!workspaceId) {
    return null;
  }

  const signingTokenHash = await sha256Hex(signingToken);
  const contracts = (await listDocuments(env, `workspaces/${workspaceId}/contracts`)).map(contractFromDocument);
  const contract = contracts.find((item) => item.signingTokenHash === signingTokenHash);

  return contract ? { workspaceId, contract } : null;
}

async function getWorkspaceDocument(env: Env, workspaceId: string) {
  return getDocument(env, `workspaces/${workspaceId}`);
}

async function getInvoiceSettingsDocument(env: Env, workspaceId: string) {
  return getDocument(env, `workspaces/${workspaceId}/settings/invoice`);
}

async function requireDashboardReminder(env: Env, workspaceId: string, reminderId: string) {
  const document = await getDocument(env, `workspaces/${workspaceId}/dashboardReminders/${reminderId}`);

  if (!document) {
    throw new Error(`Dashboard reminder ${reminderId} not found`);
  }

  return dashboardReminderFromDocument(document);
}

async function listDashboardReminderDocuments(env: Env, workspaceId: string) {
  const documents = await listDocuments(env, `workspaces/${workspaceId}/dashboardReminders`);
  return documents.map(dashboardReminderFromDocument);
}

async function listMeetingDocuments(env: Env, workspaceId: string) {
  return listDocuments(env, `workspaces/${workspaceId}/meetings`);
}

function notificationFromDocument(document: FirestoreDocument): PlatformNotification {
  const fields = document.fields;
  return {
    id: readString(fields, "id") ?? documentId(document),
    workspaceId: readString(fields, "workspaceId") ?? "",
    type: readString(fields, "type") as PlatformNotification["type"],
    title: readString(fields, "title") ?? "",
    message: readString(fields, "message") ?? "",
    isRead: readBoolean(fields, "isRead") ?? false,
    createdAt: readString(fields, "createdAt") ?? "",
    linkUrl: readString(fields, "linkUrl"),
    metadata: readJson(fields, "metadataJson", undefined)
  };
}

function notificationFields(workspaceId: string, notificationId: string, notification: PlatformNotification): Record<string, FirestoreValue> {
  return {
    id: { stringValue: notificationId },
    workspaceId: { stringValue: workspaceId },
    type: { stringValue: notification.type },
    title: { stringValue: notification.title },
    message: { stringValue: notification.message },
    isRead: { booleanValue: notification.isRead },
    createdAt: { stringValue: notification.createdAt },
    linkUrl: stringValue(notification.linkUrl),
    metadataJson: notification.metadata ? jsonStringValue(notification.metadata) : { nullValue: null }
  };
}

async function listNotificationDocuments(env: Env, workspaceId: string) {
  return listDocuments(env, `workspaces/${workspaceId}/notifications`);
}

async function requireMeeting(env: Env, workspaceId: string, meetingId: string) {
  const document = await getDocument(env, `workspaces/${workspaceId}/meetings/${meetingId}`);

  if (!document) {
    throw new Error(`Meeting ${meetingId} not found`);
  }

  return meetingFromDocument(document);
}

function mergeInvoiceSettings(current: InvoiceSettings, input: UpdateInvoiceSettings): InvoiceSettings {
  return {
    ...current,
    ...input,
    legalName: input.legalName ?? current.legalName,
    worksSolo: input.worksSolo ?? current.worksSolo,
    currency: input.currency ?? current.currency,
    invoicePrefix: input.invoicePrefix ?? current.invoicePrefix,
    defaultDueDays: input.defaultDueDays ?? current.defaultDueDays,
    paymentMethods: input.paymentMethods ?? current.paymentMethods,
    taxRates: input.taxRates ?? current.taxRates,
    meetingBookingEnabled: input.meetingBookingEnabled ?? current.meetingBookingEnabled,
    meetingAvailability: input.meetingAvailability ?? current.meetingAvailability
  };
}

function sortEvents(events: DashboardEvent[]) {
  return [...events].sort((left, right) => {
    const byDate = left.date.localeCompare(right.date);
    if (byDate !== 0) {
      return byDate;
    }

    const priorityRank = { high: 0, medium: 1, low: 2 };
    return priorityRank[left.priority] - priorityRank[right.priority];
  });
}

function eventCountsWithinWeek(events: DashboardEvent[]) {
  const today = startOfToday();

  return events.filter((event) => {
    const delta = daysBetween(today, event.date);
    return delta >= 0 && delta <= 7 && event.status !== "done";
  }).length;
}

function projectDeadlineEvents(projects: Project[]) {
  return projects.map(projectDeadlineEvent).filter((event): event is DashboardEvent => Boolean(event));
}

function invoiceDerivedEvents(invoices: Invoice[]) {
  return invoices.map(invoiceEvent).filter((event): event is DashboardEvent => Boolean(event));
}

function reminderDerivedEvents(reminders: DashboardReminder[]) {
  return reminders.map(reminderEvent);
}

function meetingDerivedEvents(documents: FirestoreDocument[]): DashboardEvent[] {
  return documents.flatMap((document) => {
    const fields = document.fields;
    const date = readString(fields, "date") ?? readString(fields, "scheduledFor") ?? readString(fields, "startDate");

    if (!date) {
      return [];
    }

    const event: DashboardEvent = {
      id: `meeting_${readString(fields, "id") ?? documentId(document)}`,
      type: "meeting",
      title: readString(fields, "title") ?? readString(fields, "name") ?? "Meeting",
      date: date.slice(0, 10),
      status: statusForDate(date.slice(0, 10)),
      priority: "medium",
      sourceLabel: "Meeting",
      sourcePath: "/dashboard",
      sourceId: readString(fields, "id") ?? documentId(document),
      description: readString(fields, "notes")
    };

    return [event];
  });
}

async function buildInvoiceRecord(env: Env, workspaceId: string, input: CreateInvoice, invoiceId: string): Promise<Invoice> {
  const settings = invoiceSettingsFromDocument(await getInvoiceSettingsDocument(env, workspaceId));
  const lineItems = normalizeInvoiceLineItems(input.lineItems);
  const project = input.projectId ? await requireProject(env, workspaceId, input.projectId) : null;
  const contract = input.contractId ? await getContractDocument(env, workspaceId, input.contractId) : null;
  const proposal = input.proposalId ? await requireProposal(env, workspaceId, input.proposalId) : null;
  if (proposal && proposal.status !== "accepted") throw new Error("Invoices can only be created from accepted proposals.");
  const inferredClientId = input.clientId ?? proposal?.clientId ?? project?.clientId ?? readString(contract?.fields, "clientId");
  const client = inferredClientId ? await requireClient(env, workspaceId, inferredClientId) : null;
  const defaultsSnapshot = input.defaultsSnapshot ?? invoiceDefaultsSnapshot(settings);
  const senderSnapshot = input.senderSnapshot ?? senderSnapshotFromSettings(settings);
  const recipientSnapshot: InvoiceParty = {
    name:
      input.recipientSnapshot.name ||
      proposal?.contactName ||
      readString(contract?.fields, "recipientName") ||
      client?.name ||
      project?.clientName ||
      "Unknown recipient",
    companyName:
      input.recipientSnapshot.companyName ||
      client?.companyName ||
      readString(contract?.fields, "recipientCompanyName") ||
      project?.name,
    email: input.recipientSnapshot.email || proposal?.contactEmail || readString(contract?.fields, "recipientEmail") || client?.email,
    phone: input.recipientSnapshot.phone || proposal?.contactPhone || client?.phone,
    address: input.recipientSnapshot.address || client?.companyName
  };
  const paymentMethodsSnapshot =
    input.paymentMethodsSnapshot.length > 0
      ? input.paymentMethodsSnapshot
      : settings.paymentMethods.filter((method) => input.selectedPaymentMethodIds.includes(method.id));
  const invoiceNumber = input.invoiceNumber ?? `${defaultsSnapshot.invoicePrefix}-${String((await listDocuments(env, `workspaces/${workspaceId}/invoices`)).length + 1).padStart(4, "0")}`;
  const subtotal = commercialLineTotal(lineItems);
  const total = invoiceTotalFromLines(lineItems, input.taxTotal, input.discountTotal);

  return {
    id: invoiceId,
    invoiceNumber,
    status: input.status ?? "draft",
    linkedMode: input.linkedMode,
    clientId: inferredClientId,
    proposalId: input.proposalId,
    projectId: input.projectId,
    contractId: input.contractId,
    issueDate: input.issueDate,
    dueDate: input.dueDate,
    currency: proposal?.currency ?? input.currency ?? settings.currency,
    lineItems,
    subtotal,
    taxTotal: input.taxTotal,
    discountTotal: input.discountTotal,
    total,
    notes: input.notes ?? defaultsSnapshot.defaultNotes,
    selectedPaymentMethodIds: input.selectedPaymentMethodIds,
    recipientSnapshot,
    senderSnapshot,
    paymentMethodsSnapshot,
    defaultsSnapshot,
    paymentParts: (input as any).paymentParts ?? [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    sentAt: undefined,
    paidAt: undefined,
    recurrence: input.recurrence,
    recurringActive: input.recurringActive,
    nextIssueDate: input.nextIssueDate,
    recurringSourceId: input.recurringSourceId
  };
}

function parseDate(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

function formatDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function daysInMonth(year: number, monthIndex: number) {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function occurrenceCountForMonth(plan: SourceSpendPlan, month: string) {
  const [yearText, monthText] = month.split("-");
  const year = Number(yearText);
  const monthIndex = Number(monthText) - 1;
  const monthStart = new Date(Date.UTC(year, monthIndex, 1));
  const monthEnd = new Date(Date.UTC(year, monthIndex, daysInMonth(year, monthIndex)));
  const planStart = parseDate(plan.startDate);
  const planEnd = plan.endDate ? parseDate(plan.endDate) : monthEnd;

  if (planEnd < monthStart || planStart > monthEnd) {
    return 0;
  }

  if (plan.frequency === "one_time") {
    return planStart >= monthStart && planStart <= monthEnd ? 1 : 0;
  }

  if (plan.frequency === "daily") {
    const overlapStart = planStart > monthStart ? planStart : monthStart;
    const overlapEnd = planEnd < monthEnd ? planEnd : monthEnd;
    const diff = overlapEnd.getTime() - overlapStart.getTime();
    return diff >= 0 ? Math.floor(diff / 86_400_000) + 1 : 0;
  }

  if (plan.frequency === "weekly") {
    const overlapStart = planStart > monthStart ? planStart : monthStart;
    const overlapEnd = planEnd < monthEnd ? planEnd : monthEnd;
    const daysBetween = Math.max(0, Math.floor((overlapStart.getTime() - planStart.getTime()) / 86_400_000));
    const firstOffset = daysBetween % 7 === 0 ? 0 : 7 - (daysBetween % 7);
    const firstOccurrence = new Date(overlapStart.getTime() + firstOffset * 86_400_000);

    if (firstOccurrence > overlapEnd) {
      return 0;
    }

    return Math.floor((overlapEnd.getTime() - firstOccurrence.getTime()) / (7 * 86_400_000)) + 1;
  }

  const scheduledDay = planStart.getUTCDate();
  const occurrenceDay = Math.min(scheduledDay, daysInMonth(year, monthIndex));
  const occurrenceDate = new Date(Date.UTC(year, monthIndex, occurrenceDay));

  if (occurrenceDate < planStart || occurrenceDate < monthStart || occurrenceDate > monthEnd || occurrenceDate > planEnd) {
    return 0;
  }

  return 1;
}

async function listAllLeadSources(env: Env, workspaceId: string) {
  const documents = await listDocuments(env, `workspaces/${workspaceId}/leadSources`);
  return documents.map(sourceFromDocument);
}

type GrowthCacheEntry<T> = {
  data: T;
  expiresAt: number;
};

const GROWTH_CACHE_TTL_MS = 10_000;
const growthCache = new Map<string, GrowthCacheEntry<unknown>>();

function getGrowthCached<T>(key: string): T | undefined {
  const entry = growthCache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    growthCache.delete(key);
    return undefined;
  }
  return entry.data as T;
}

function setGrowthCached<T>(key: string, data: T): T {
  growthCache.set(key, { data, expiresAt: Date.now() + GROWTH_CACHE_TTL_MS });
  return data;
}

function invalidateGrowthCache(workspaceId: string) {
  const prefix = `${workspaceId}:`;
  for (const key of growthCache.keys()) {
    if (key.startsWith(prefix)) {
      growthCache.delete(key);
    }
  }
}

export function createFirestoreGrowthStore(env: Env): GrowthStore {
  return {
    async getWorkspaceNotificationRecipient(workspaceId) {
      const [workspaceDocument, settings] = await Promise.all([
        getWorkspaceDocument(env, workspaceId),
        this.getInvoiceSettings(workspaceId)
      ]);

      return {
        name: settings.contactName || settings.businessName || readString(workspaceDocument?.fields, "name") || workspaceId,
        email: settings.email || readString(workspaceDocument?.fields, "billingEmail"),
        timezone: readString(workspaceDocument?.fields, "timezone") ?? "UTC"
      };
    },

    async getPublicProjectPortal(workspaceId, projectSlugValue) {
      const [projectDocuments, settings, workspaceDocument, invoiceDocs, contractDocs, proposalDocs, driveFileDocs] = await Promise.all([
        listDocuments(env, `workspaces/${workspaceId}/projects`),
        this.getInvoiceSettings(workspaceId),
        getWorkspaceDocument(env, workspaceId),
        listDocuments(env, `workspaces/${workspaceId}/invoices`),
        listDocuments(env, `workspaces/${workspaceId}/contracts`),
        listDocuments(env, `workspaces/${workspaceId}/proposals`),
        listDocuments(env, `workspaces/${workspaceId}/integrations/googleDrive/files`)
      ]);
      const project = projectDocuments
        .map(projectFromDocument)
        .find((item) => item.status !== "archived" && projectSlug(item.name) === projectSlugValue);

      if (!project) {
        return null;
      }

      const invoices = invoiceDocs
        .map(invoiceFromDocument)
        .filter((inv) => inv.projectId === project.id && inv.status !== "draft");

      const contracts = contractDocs
        .map(contractFromDocument)
        .filter((c) => c.projectId === project.id && c.status !== "draft");

      const proposals = proposalDocs
        .map(proposalFromDocument)
        .filter((p) => p.projectId === project.id && p.status !== "draft");

      const deliverables = driveFileDocs
        .map((document) => ({
          id: readString(document.fields, "id") ?? documentId(document),
          name: readString(document.fields, "name") ?? "Deliverable",
          mimeType: readString(document.fields, "mimeType") ?? "application/octet-stream",
          webViewLink: readString(document.fields, "webViewLink") ?? "",
          size: readString(document.fields, "size"),
          uploadedAt: readString(document.fields, "uploadedAt") ?? "",
          projectId: readString(document.fields, "projectId"),
          kind: readString(document.fields, "kind") ?? "general"
        }))
        .filter((file) => file.projectId === project.id && file.kind === "deliverable" && Boolean(file.webViewLink))
        .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
        .map(({ projectId: _projectId, kind: _kind, ...file }) => file);

      const deliverablesFolderLink = driveFileDocs
        .map((document) => ({
          projectId: readString(document.fields, "projectId"),
          kind: readString(document.fields, "kind"),
          webViewLink: readString(document.fields, "webViewLink")
        }))
        .find((file) => file.projectId === project.id && file.kind === "project_folder")
        ?.webViewLink;

      return {
        projectId: project.id,
        projectName: project.name,
        projectSlug: projectSlug(project.name),
        clientName: project.clientName,
        meetingBookingEnabled: settings.meetingBookingEnabled,
        meetingAvailability: settings.meetingAvailability,
        workspaceTimeZone: readString(workspaceDocument?.fields, "timezone") ?? "UTC",
        invoices,
        contracts,
        proposals,
        deliverables,
        deliverablesFolderLink,
        settings
      };
    },

    async getPublicProposal(workspaceId, proposalId, publicToken) {
      const document = await getDocument(env, `workspaces/${workspaceId}/proposals/${proposalId}`);

      if (!document) {
        return null;
      }

      const proposal = proposalFromDocument(document);
      return proposal.publicToken === publicToken ? proposal : null;
    },

    async acceptPublicProposal(workspaceId, proposalId, publicToken, signaturePayload?: { signerName?: string; signerEmail?: string; typedSignature?: string; signatureIp?: string }) {
      const proposal = await this.getPublicProposal(workspaceId, proposalId, publicToken);

      if (!proposal) {
        throw new Error("Proposal link not found.");
      }

      if (proposal.status === "accepted") {
        return proposal;
      }

      if (proposal.status === "declined") {
        throw new Error("This proposal has already been declined.");
      }

      if (proposal.status === "archived") {
        throw new Error("This proposal is no longer available.");
      }

      const now = new Date().toISOString();
      const updated = await this.updateProposal(workspaceId, proposalId, "public_proposal", {
        status: "accepted",
        acceptedAt: now,
        conversionTaskStatus: "open",
        signerName: signaturePayload?.signerName || proposal.contactName,
        signerEmail: signaturePayload?.signerEmail || proposal.contactEmail,
        typedSignature: signaturePayload?.typedSignature,
        signedAt: now,
        signatureIp: signaturePayload?.signatureIp
      });

      await this.createNotification(workspaceId, {
        id: crypto.randomUUID(),
        workspaceId,
        type: "proposal_accepted",
        title: `Proposal Accepted: ${proposal.title}`,
        message: `${updated.signerName || "Client"} has accepted the proposal.`,
        isRead: false,
        createdAt: now,
        linkUrl: `/proposals`,
        metadata: { proposalId: proposal.id }
      });

      return updated;
    },

    async declinePublicProposal(workspaceId, proposalId, publicToken) {
      const proposal = await this.getPublicProposal(workspaceId, proposalId, publicToken);

      if (!proposal) {
        throw new Error("Proposal link not found.");
      }

      if (proposal.status === "declined") {
        return proposal;
      }

      if (proposal.status === "accepted") {
        throw new Error("This proposal has already been accepted.");
      }

      if (proposal.status === "archived") {
        throw new Error("This proposal is no longer available.");
      }

      return this.updateProposal(workspaceId, proposalId, "public_proposal", { status: "declined" });
    },

    async getPublicContractSigning(signingToken) {
      const found = await findContractBySigningToken(env, signingToken);

      if (!found) {
        return null;
      }

      const { workspaceId, contract } = found;
      if (!contract.frozenContent || !contract.contentHash || !contract.signingTokenExpiresAt || contract.status === "voided") {
        return null;
      }

      if (new Date(contract.signingTokenExpiresAt).getTime() < Date.now()) {
        return null;
      }

      const settings = await this.getInvoiceSettings(workspaceId);

      return {
        contractId: contract.id,
        title: contract.title,
        content: contract.frozenContent,
        recipientName: contract.recipientName,
        recipientEmail: contract.recipientEmail,
        senderName: settings.contactName || settings.businessName || workspaceId,
        contentHash: contract.contentHash,
        expiresAt: contract.signingTokenExpiresAt,
        status: contract.status,
        signatureCertificate: contract.signatureCertificate
      };
    },

    async signPublicContract(signingToken, input, metadata) {
      const found = await findContractBySigningToken(env, signingToken);

      if (!found) {
        throw new Error("Contract signing link not found.");
      }

      const { workspaceId, contract } = found;
      if (contract.status === "signed") {
        throw new Error("This contract has already been signed.");
      }

      if (contract.status === "voided") {
        throw new Error("This contract has been voided.");
      }

      if (!contract.contentHash || !contract.frozenContent || !contract.signingTokenExpiresAt) {
        throw new Error("This contract is not ready for signing.");
      }

      if (new Date(contract.signingTokenExpiresAt).getTime() < Date.now()) {
        throw new Error("This signing link has expired.");
      }

      const now = new Date().toISOString();
      const previousHash = contract.auditTrail.at(-1)?.hash;
      const signatureHash = await sha256Hex(JSON.stringify({
        contractId: contract.id,
        contentHash: contract.contentHash,
        signerName: input.signerName,
        signerEmail: input.signerEmail,
        typedSignature: input.typedSignature,
        drawnSignatureBase64: input.drawnSignatureBase64,
        deviceFingerprint: input.deviceFingerprint,
        consentAccepted: input.consentAccepted,
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
        signedAt: now
      }));
      const signedEvent = await auditEvent("signed", previousHash, {
        occurredAt: now,
        actorName: input.signerName,
        actorEmail: input.signerEmail,
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
        metadata: {
          consentAccepted: input.consentAccepted,
          hasDrawnSignature: !!input.drawnSignatureBase64,
          deviceFingerprint: input.deviceFingerprint,
          signatureHash
        }
      });
      const next: Contract = {
        ...contract,
        status: "signed",
        signedAt: now,
        signatureCertificate: {
          signerName: input.signerName,
          signerEmail: input.signerEmail,
          signedAt: now,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
          contentHash: contract.contentHash,
          signatureHash,
          auditHash: signedEvent.hash,
          typedSignature: input.typedSignature,
          drawnSignatureBase64: input.drawnSignatureBase64,
          deviceFingerprint: input.deviceFingerprint
        },
        auditTrail: [...contract.auditTrail, signedEvent],
        updatedAt: now
      };

      const notificationId = crypto.randomUUID();
      const notification: PlatformNotification = {
        id: notificationId,
        workspaceId,
        type: "contract_signed",
        title: `Contract Signed: ${contract.title}`,
        message: `${input.signerName} has signed the contract.`,
        isRead: false,
        createdAt: now,
        linkUrl: `/contracts`,
        metadata: { contractId: contract.id }
      };

      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/contracts/${contract.id}`, contractFields(workspaceId, contract.id, "public_signer", next, now)),
        patchWrite(env, `workspaces/${workspaceId}/notifications/${notificationId}`, notificationFields(workspaceId, notificationId, notification))
      ]);

      invalidateGrowthCache(workspaceId);
      return requireContract(env, workspaceId, contract.id);
    },

    async createPublicMeetingRequest(workspaceId, projectSlugValue, input) {
      const portal = await this.getPublicProjectPortal(workspaceId, projectSlugValue);

      if (!portal) {
        throw new Error("Project portal not found.");
      }

      const validationMessage = requestMatchesAvailability(
        {
          ...invoiceSettingsDefaults(),
          meetingBookingEnabled: portal.meetingBookingEnabled,
          meetingAvailability: portal.meetingAvailability
        },
        portal.workspaceTimeZone,
        input
      );

      if (validationMessage) {
        throw new Error(validationMessage);
      }

      const meetingId = crypto.randomUUID();
      const now = new Date().toISOString();
      const meeting: MeetingNotification = {
        id: meetingId,
        projectId: portal.projectId,
        projectName: portal.projectName,
        projectSlug: portal.projectSlug,
        clientName: input.clientName,
        clientEmail: input.clientEmail,
        requestedStartAt: input.requestedStartAt,
        requestedEndAt: input.requestedEndAt,
        requestedTimezone: input.requestedTimezone,
        status: "pending",
        reminderSent20m: false
      };

      await commit(env, [
        createWrite(env, `workspaces/${workspaceId}/meetings/${meetingId}`, {
          ...meetingFields(workspaceId, meetingId, null, meeting, now),
          createdAt: { stringValue: now },
          createdBy: { stringValue: "public_portal" }
        })
      ]);

      invalidateGrowthCache(workspaceId);
      return requireMeeting(env, workspaceId, meetingId);
    },

    async listNotifications(workspaceId) {
      const meetingDocs = await listMeetingDocuments(env, workspaceId);
      const pendingMeetings = meetingDocs
        .map(meetingFromDocument)
        .filter((meeting) => meeting.status === "pending");

      const meetingNotifications: PlatformNotification[] = pendingMeetings.map((m) => ({
        id: m.id,
        workspaceId,
        type: "meeting_request",
        title: `Meeting request from ${m.clientName}`,
        message: `For project: ${m.projectName}`,
        isRead: false,
        createdAt: m.requestedStartAt,
        linkUrl: "/dashboard",
        metadata: { meetingId: m.id }
      }));

      const notificationDocs = await listNotificationDocuments(env, workspaceId);
      const storedNotifications = notificationDocs.map(notificationFromDocument);

      const all = [...meetingNotifications, ...storedNotifications];
      // Sort newest first
      return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async createNotification(workspaceId, notification) {
      const now = new Date().toISOString();
      const n: PlatformNotification = {
        ...notification,
        createdAt: now
      };

      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/notifications/${n.id}`, notificationFields(workspaceId, n.id, n))
      ]);
      return n;
    },

    async markNotificationRead(workspaceId, notificationId) {
      const doc = await getDocument(env, `workspaces/${workspaceId}/notifications/${notificationId}`);
      if (!doc) throw new Error("Notification not found");

      const notification = notificationFromDocument(doc);
      notification.isRead = true;

      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/notifications/${notificationId}`, notificationFields(workspaceId, notificationId, notification))
      ]);
    },

    async markAllNotificationsRead(workspaceId) {
      const documents = await listNotificationDocuments(env, workspaceId);
      const unread = documents.map(notificationFromDocument).filter((notification) => !notification.isRead);
      if (!unread.length) return;
      await commit(env, unread.map((notification) => patchWrite(
        env,
        `workspaces/${workspaceId}/notifications/${notification.id}`,
        notificationFields(workspaceId, notification.id, { ...notification, isRead: true })
      )));
    },

    async listMeetings(workspaceId) {
      const documents = await listMeetingDocuments(env, workspaceId);
      return documents
        .map(meetingFromDocument)
        .sort((left, right) => left.requestedStartAt.localeCompare(right.requestedStartAt));
    },

    async confirmMeeting(workspaceId, meetingId, userId, googleMeetUrl) {
      const now = new Date().toISOString();
      const current = await requireMeeting(env, workspaceId, meetingId);

      if (current.status !== "pending") {
        throw new Error(`Meeting ${meetingId} is already ${current.status}`);
      }

      const allMeetings = await this.listMeetings(workspaceId);
      const confirmedStart = new Date(current.requestedStartAt).getTime();
      const confirmedEnd = new Date(current.requestedEndAt).getTime();
      const writes: unknown[] = [];
      const autoDeclined: MeetingNotification[] = [];

      writes.push(
        patchWrite(env, `workspaces/${workspaceId}/meetings/${meetingId}`, {
          status: { stringValue: "confirmed" },
          googleMeetUrl: stringValue(googleMeetUrl),
          updatedAt: { stringValue: now },
          updatedBy: { stringValue: userId }
        })
      );

      for (const meeting of allMeetings) {
        if (meeting.id === meetingId || meeting.status !== "pending") {
          continue;
        }

        const start = new Date(meeting.requestedStartAt).getTime();
        const end = new Date(meeting.requestedEndAt).getTime();
        const overlaps = confirmedStart < end && start < confirmedEnd;

        if (overlaps) {
          autoDeclined.push({
            ...meeting,
            status: "auto_declined"
          });
          writes.push(
            patchWrite(env, `workspaces/${workspaceId}/meetings/${meeting.id}`, {
              status: { stringValue: "auto_declined" },
              updatedAt: { stringValue: now },
              updatedBy: { stringValue: userId }
            })
          );
        }
      }

      await commit(env, writes);
      invalidateGrowthCache(workspaceId);
      return {
        confirmed: await requireMeeting(env, workspaceId, meetingId),
        autoDeclined
      };
    },

    async declineMeeting(workspaceId, meetingId, userId) {
      const now = new Date().toISOString();
      const current = await requireMeeting(env, workspaceId, meetingId);

      if (current.status !== "pending") {
        throw new Error(`Meeting ${meetingId} is already ${current.status}`);
      }

      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/meetings/${meetingId}`, {
          status: { stringValue: "declined" },
          updatedAt: { stringValue: now },
          updatedBy: { stringValue: userId }
        })
      ]);

      invalidateGrowthCache(workspaceId);
      return requireMeeting(env, workspaceId, meetingId);
    },

    async getDashboardSummary(workspaceId) {
      const cacheKey = `${workspaceId}:dashboard`;
      const cached = getGrowthCached<DashboardSummary>(cacheKey);
      if (cached) return cached;

      const [clients, invoices, projects, pipeline, reminders, meetingDocuments] = await Promise.all([
        this.listClients(workspaceId),
        this.listInvoices(workspaceId),
        this.listProjects(workspaceId),
        this.listPipeline(workspaceId),
        this.listDashboardReminders(workspaceId),
        listMeetingDocuments(env, workspaceId)
      ]);
      const events = sortEvents([
        ...projectDeadlineEvents(projects),
        ...invoiceDerivedEvents(invoices),
        ...reminderDerivedEvents(reminders),
        ...meetingDerivedEvents(meetingDocuments)
      ]);
      const urgentItems = events
        .filter(
          (event) =>
            event.status === "overdue" ||
            event.status === "due_today" ||
            (event.priority === "high" && event.type !== "manual_reminder")
        )
        .slice(0, 6);

      return {
        metrics: {
          activeClients: clients.items.filter((client) => client.status === "active").length,
          openInvoices: invoices.filter((invoice) => invoice.status === "draft" || invoice.status === "sent" || invoice.status === "overdue").length,
          overdueInvoices: events.filter((event) => event.type === "invoice_overdue").length,
          pipelineValue: pipeline.filter((lead) => lead.pipelineStatus === "active").reduce((sum, lead) => sum + lead.value, 0),
          upcomingMeetings: events.filter((event) => event.type === "meeting" && event.status === "upcoming").length,
          dueThisWeek: eventCountsWithinWeek(events)
        },
        urgentItems,
        calendarEvents: events,
        upcomingEvents: events.filter((event) => event.status !== "done").slice(0, 12),
        manualReminders: reminders
      };
    },

    async listDashboardReminders(workspaceId) {
      return listDashboardReminderDocuments(env, workspaceId)
        .then((reminders) => reminders.sort((a, b) => a.date.localeCompare(b.date)));
    },

    async createDashboardReminder(workspaceId, userId, input) {
      const reminderId = crypto.randomUUID();
      const now = new Date().toISOString();
      const reminder: DashboardReminder = {
        id: reminderId,
        title: input.title,
        date: input.date,
        notes: input.notes,
        status: input.status ?? "open",
        priority: input.priority ?? "medium",
        createdAt: now,
        updatedAt: now
      };

      await commit(env, [
        createWrite(env, `workspaces/${workspaceId}/dashboardReminders/${reminderId}`, {
          ...dashboardReminderFields(workspaceId, reminderId, userId, reminder, now),
          createdBy: { stringValue: userId }
        })
      ]);

      invalidateGrowthCache(workspaceId);
      return requireDashboardReminder(env, workspaceId, reminderId);
    },

    async updateDashboardReminder(workspaceId, reminderId, userId, input) {
      const existing = await requireDashboardReminder(env, workspaceId, reminderId);
      const now = new Date().toISOString();
      const next: DashboardReminder = {
        ...existing,
        ...input,
        updatedAt: now
      };

      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/dashboardReminders/${reminderId}`, dashboardReminderFields(workspaceId, reminderId, userId, next, now))
      ]);

      invalidateGrowthCache(workspaceId);
      return requireDashboardReminder(env, workspaceId, reminderId);
    },

    async deleteDashboardReminder(workspaceId, reminderId, userId) {
      const existing = await requireDashboardReminder(env, workspaceId, reminderId);
      await commit(env, [
        deleteWrite(env, `workspaces/${workspaceId}/dashboardReminders/${reminderId}`)
      ]);
      invalidateGrowthCache(workspaceId);
      return existing;
    },

    async getInvoiceSettings(workspaceId) {
      return invoiceSettingsFromDocument(await getInvoiceSettingsDocument(env, workspaceId));
    },

    async updateInvoiceSettings(workspaceId, userId, input) {
      const now = new Date().toISOString();
      const existingDocument = await getInvoiceSettingsDocument(env, workspaceId);
      const current = invoiceSettingsFromDocument(existingDocument);
      const next = mergeInvoiceSettings(current, input);

      await commit(env, [
        existingDocument
          ? patchWrite(env, `workspaces/${workspaceId}/settings/invoice`, invoiceSettingsFields(workspaceId, userId, next, now))
          : createWrite(env, `workspaces/${workspaceId}/settings/invoice`, {
              ...invoiceSettingsFields(workspaceId, userId, next, now),
              createdAt: { stringValue: now },
              createdBy: { stringValue: userId }
            })
      ]);

      return next;
    },

    async listInvoices(workspaceId) {
      const cacheKey = `${workspaceId}:invoices`;
      const cached = getGrowthCached<Invoice[]>(cacheKey);
      if (cached) return cached;

      const documents = await listDocuments(env, `workspaces/${workspaceId}/invoices`);
      const result = documents
        .map(invoiceFromDocument)
        .filter((invoice) => invoice.status !== "void")
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
      return setGrowthCached(cacheKey, result);
    },

    async createInvoice(workspaceId, userId, input) {
      const normalizedInputLines = normalizeInvoiceLineItems(input.lineItems);
      const requestedInvoiceTotal = invoiceTotalFromLines(normalizedInputLines, input.taxTotal, input.discountTotal);
      if (input.proposalId) {
        const proposal = await requireProposal(env, workspaceId, input.proposalId);
        if (proposal.status !== "accepted") throw new Error("Invoices can only be created from accepted proposals.");
        const alreadyInvoiced = (await this.listInvoices(workspaceId))
          .filter((invoice) => invoice.proposalId === proposal.id && invoice.status !== "void")
          .reduce((sum, invoice) => sum + invoice.total, 0);
        if (alreadyInvoiced + requestedInvoiceTotal > proposal.value + 0.01) {
          throw new Error(`This invoice exceeds the proposal's remaining unbilled value of ${proposal.currency} ${Math.max(proposal.value - alreadyInvoiced, 0).toLocaleString()}.`);
        }
      }
      const invoiceId = crypto.randomUUID();
      const now = new Date().toISOString();
      const invoice = await buildInvoiceRecord(env, workspaceId, input, invoiceId);

      const writes: unknown[] = [
        createWrite(env, `workspaces/${workspaceId}/invoices/${invoiceId}`, {
          ...invoiceFields(workspaceId, invoiceId, userId, invoice, now),
          createdBy: { stringValue: userId }
        })
      ];

      if (invoice.projectId) {
        writes.push(transformWrite(env, `workspaces/${workspaceId}/projects/${invoice.projectId}`, "linkedInvoiceCount", 1));
      }

      await commit(env, writes);
      invalidateGrowthCache(workspaceId);
      return requireInvoice(env, workspaceId, invoiceId);
    },

    async updateInvoice(workspaceId, invoiceId, userId, input) {
      const existing = await requireInvoice(env, workspaceId, invoiceId);
      const now = new Date().toISOString();
      const mergedLineItems = input.lineItems ? normalizeInvoiceLineItems(input.lineItems) : existing.lineItems;
      const mergedSubtotal = commercialLineTotal(mergedLineItems);
      const mergedTax = input.taxTotal ?? existing.taxTotal;
      const mergedDiscount = input.discountTotal ?? existing.discountTotal;
      const merged: Invoice = {
        ...existing,
        ...input,
        lineItems: mergedLineItems,
        subtotal: mergedSubtotal,
        taxTotal: mergedTax,
        discountTotal: mergedDiscount,
        total: invoiceTotalFromLines(mergedLineItems, mergedTax, mergedDiscount),
        recipientSnapshot: input.recipientSnapshot ?? existing.recipientSnapshot,
        senderSnapshot: input.senderSnapshot ?? existing.senderSnapshot,
        paymentMethodsSnapshot: input.paymentMethodsSnapshot ?? existing.paymentMethodsSnapshot,
        defaultsSnapshot: input.defaultsSnapshot ?? existing.defaultsSnapshot,
        selectedPaymentMethodIds: input.selectedPaymentMethodIds ?? existing.selectedPaymentMethodIds,
        updatedAt: now
      };

      if (merged.proposalId) {
        const proposal = await requireProposal(env, workspaceId, merged.proposalId);
        if (proposal.status !== "accepted") throw new Error("Invoices can only be linked to accepted proposals.");
        const otherInvoiceTotal = (await this.listInvoices(workspaceId))
          .filter((invoice) => invoice.id !== invoiceId && invoice.proposalId === proposal.id && invoice.status !== "void")
          .reduce((sum, invoice) => sum + invoice.total, 0);
        if (otherInvoiceTotal + merged.total > proposal.value + 0.01) {
          throw new Error(`This invoice exceeds the proposal's remaining unbilled value of ${proposal.currency} ${Math.max(proposal.value - otherInvoiceTotal, 0).toLocaleString()}.`);
        }
      }

      const writes: unknown[] = [
        patchWrite(env, `workspaces/${workspaceId}/invoices/${invoiceId}`, invoiceFields(workspaceId, invoiceId, userId, merged, now))
      ];

      if (existing.projectId !== merged.projectId) {
        if (existing.projectId) {
          writes.push(transformWrite(env, `workspaces/${workspaceId}/projects/${existing.projectId}`, "linkedInvoiceCount", -1));
        }
        if (merged.projectId) {
          writes.push(transformWrite(env, `workspaces/${workspaceId}/projects/${merged.projectId}`, "linkedInvoiceCount", 1));
        }
      }

      await commit(env, writes);
      invalidateGrowthCache(workspaceId);
      return requireInvoice(env, workspaceId, invoiceId);
    },

    async deleteInvoice(workspaceId, invoiceId, userId) {
      const existing = await requireInvoice(env, workspaceId, invoiceId);
      const writes: unknown[] = [
        deleteWrite(env, `workspaces/${workspaceId}/invoices/${invoiceId}`)
      ];

      if (existing.projectId) {
        writes.push(transformWrite(env, `workspaces/${workspaceId}/projects/${existing.projectId}`, "linkedInvoiceCount", -1));
      }
      if (existing.contractId) {
        writes.push(transformWrite(env, `workspaces/${workspaceId}/contracts/${existing.contractId}`, "linkedInvoiceCount", -1));
      }

      await commit(env, writes);
      invalidateGrowthCache(workspaceId);
      return existing as any;
    },

    async listContracts(workspaceId) {
      const documents = await listDocuments(env, `workspaces/${workspaceId}/contracts`);
      return documents
        .map(contractFromDocument)
        .filter((contract) => contract.status !== "voided")
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    },

    async createContract(workspaceId, userId, input) {
      const contractId = crypto.randomUUID();
      const now = new Date().toISOString();
      const proposal = input.proposalId ? await requireProposal(env, workspaceId, input.proposalId) : null;
      if (proposal && proposal.status !== "accepted") {
        throw new Error("Contracts can only be created from accepted proposals.");
      }
      const createdEvent = await auditEvent("created", undefined, {
        occurredAt: now,
        actorName: userId,
        metadata: {
          templateId: input.templateId,
          linkedMode: input.linkedMode
        }
      });
      const contract: Contract = {
        id: contractId,
        title: input.title,
        status: input.status ?? "draft",
        templateId: input.templateId,
        linkedMode: input.linkedMode,
        clientId: input.clientId ?? proposal?.clientId,
        proposalId: input.proposalId,
        projectId: input.projectId,
        invoiceId: input.invoiceId,
        content: input.content,
        recipientName: input.recipientName ?? proposal?.contactName,
        recipientEmail: input.recipientEmail ?? proposal?.contactEmail,
        linkedSnapshot: input.linkedSnapshot ?? (proposal ? {
          clientName: proposal.contactName,
          projectName: proposal.title,
          invoiceTotal: proposal.value,
          currency: proposal.currency
        } : {}),
        auditTrail: [createdEvent],
        createdAt: now,
        updatedAt: now
      };

      const writes: unknown[] = [
        createWrite(env, `workspaces/${workspaceId}/contracts/${contractId}`, {
          ...contractFields(workspaceId, contractId, userId, contract, now),
          createdBy: { stringValue: userId }
        })
      ];

      if (contract.projectId) {
        writes.push(transformWrite(env, `workspaces/${workspaceId}/projects/${contract.projectId}`, "linkedContractCount", 1));
      }

      await commit(env, writes);

      invalidateGrowthCache(workspaceId);
      return requireContract(env, workspaceId, contractId);
    },

    async updateContract(workspaceId, contractId, userId, input) {
      const existing = await requireContract(env, workspaceId, contractId);

      if (existing.status === "signed") {
        throw new Error(`Contract ${contractId} is signed and cannot be edited`);
      }

      const now = new Date().toISOString();
      const updatedEvent = await auditEvent("updated", existing.auditTrail.at(-1)?.hash, {
        occurredAt: now,
        actorName: userId
      });
      const next: Contract = {
        ...existing,
        ...input,
        linkedSnapshot: input.linkedSnapshot ?? existing.linkedSnapshot,
        auditTrail: [...existing.auditTrail, updatedEvent],
        updatedAt: now
      };

      const writes: unknown[] = [
        patchWrite(env, `workspaces/${workspaceId}/contracts/${contractId}`, contractFields(workspaceId, contractId, userId, next, now))
      ];

      if (existing.projectId !== next.projectId) {
        if (existing.projectId) {
          writes.push(transformWrite(env, `workspaces/${workspaceId}/projects/${existing.projectId}`, "linkedContractCount", -1));
        }
        if (next.projectId) {
          writes.push(transformWrite(env, `workspaces/${workspaceId}/projects/${next.projectId}`, "linkedContractCount", 1));
        }
      }

      await commit(env, writes);
      invalidateGrowthCache(workspaceId);
      return requireContract(env, workspaceId, contractId);
    },

    async deleteContract(workspaceId, contractId, userId) {
      const existing = await requireContract(env, workspaceId, contractId);
      const writes: unknown[] = [
        deleteWrite(env, `workspaces/${workspaceId}/contracts/${contractId}`)
      ];

      if (existing.projectId) {
        writes.push(transformWrite(env, `workspaces/${workspaceId}/projects/${existing.projectId}`, "linkedContractCount", -1));
      }

      await commit(env, writes);
      invalidateGrowthCache(workspaceId);
      return existing as any;
    },

    async signContractAsSender(workspaceId, contractId, userId, input, metadata) {
      const contract = await requireContract(env, workspaceId, contractId);

      if (contract.status === "signed") {
        throw new Error(`Contract ${contractId} is already fully signed.`);
      }

      const now = new Date().toISOString();
      const previousHash = contract.auditTrail.at(-1)?.hash;

      const activeContentHash = contract.contentHash || await sha256Hex(contract.content);

      const signatureHash = await sha256Hex(JSON.stringify({
        contractId: contract.id,
        contentHash: activeContentHash,
        signerName: input.signerName,
        signerEmail: input.signerEmail,
        typedSignature: input.typedSignature,
        deviceFingerprint: input.deviceFingerprint,
        consentAccepted: input.consentAccepted,
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
        signedAt: now
      }));

      const signedEvent = await auditEvent("signed_by_sender", previousHash, {
        occurredAt: now,
        actorName: input.signerName,
        actorEmail: input.signerEmail,
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
        metadata: {
          consentAccepted: input.consentAccepted,
          deviceFingerprint: input.deviceFingerprint,
          signatureHash
        }
      });

      const next: Contract = {
        ...contract,
        senderSignatureCertificate: {
          signerName: input.signerName,
          signerEmail: input.signerEmail,
          signedAt: now,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
          contentHash: activeContentHash,
          signatureHash,
          auditHash: signedEvent.hash,
          typedSignature: input.typedSignature,
          drawnSignatureBase64: input.drawnSignatureBase64,
          deviceFingerprint: input.deviceFingerprint
        },
        auditTrail: [...contract.auditTrail, signedEvent],
        updatedAt: now
      };

      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/contracts/${contractId}`, contractFields(workspaceId, contractId, userId, next, now))
      ]);

      invalidateGrowthCache(workspaceId);
      return requireContract(env, workspaceId, contractId);
    },

    async sendContract(workspaceId, contractId, userId): Promise<ContractSendResponse> {
      const existing = await requireContract(env, workspaceId, contractId);

      if (!existing.recipientEmail) {
        throw new Error("Contracts require a recipient email before sending.");
      }

      if (existing.status === "signed") {
        throw new Error(`Contract ${contractId} is already signed`);
      }

      const now = new Date().toISOString();
      const token = `${workspaceId}.${crypto.randomUUID()}`;
      const contentHash = await sha256Hex(existing.content);
      const sentEvent = await auditEvent("sent", existing.auditTrail.at(-1)?.hash, {
        occurredAt: now,
        actorName: userId,
        actorEmail: undefined,
        metadata: {
          recipientEmail: existing.recipientEmail
        }
      });
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const next: Contract = {
        ...existing,
        status: "sent",
        frozenContent: existing.content,
        contentHash,
        signingTokenHash: await sha256Hex(token),
        signingToken: token,
        signingTokenExpiresAt: expiresAt,
        sentAt: now,
        auditTrail: [...existing.auditTrail, sentEvent],
        updatedAt: now
      };

      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/contracts/${contractId}`, contractFields(workspaceId, contractId, userId, next, now))
      ]);

      invalidateGrowthCache(workspaceId);
      return {
        contract: await requireContract(env, workspaceId, contractId),
        signingPath: `/contracts/sign/${encodeURIComponent(token)}`,
        expiresAt
      };
    },

    async getMoneySummary(workspaceId) {
      const cacheKey = `${workspaceId}:money`;
      const cached = getGrowthCached<MoneySummary>(cacheKey);
      if (cached) return cached;

      const [invoices, leads, pipeline, entries, accounts] = await Promise.all([
        this.listInvoices(workspaceId),
        this.listLeads(workspaceId),
        this.listPipeline(workspaceId),
        this.listMoneyEntries(workspaceId),
        this.listAccountingAccounts(workspaceId)
      ]);
      const today = new Date().toISOString().slice(0, 10);
      const currentMonth = today.slice(0, 7);
      const receivables = invoices
        .filter((invoice) => invoice.status !== "paid" && invoice.status !== "void")
        .reduce((sum, invoice) => sum + invoice.total, 0);
      const overdue = invoices
        .filter((invoice) => invoice.status !== "paid" && invoice.status !== "void" && invoice.dueDate < today)
        .reduce((sum, invoice) => sum + invoice.total, 0);
      const monthEntries = entries.filter((entry) => entry.occurredOn.startsWith(currentMonth));
      const inflowTypes = new Set<MoneyEntry["type"]>(["income", "payment", "adjustment"]);
      const outflowTypes = new Set<MoneyEntry["type"]>(["expense", "tax", "write_off"]);
      const paidThisMonth = monthEntries.filter((entry) => inflowTypes.has(entry.type)).reduce((sum, entry) => sum + entry.amount, 0);
      const expensesThisMonth = monthEntries.filter((entry) => outflowTypes.has(entry.type)).reduce((sum, entry) => sum + entry.amount, 0);
      const totalInflows = entries.filter((entry) => inflowTypes.has(entry.type)).reduce((sum, entry) => sum + entry.amount, 0);
      const totalOutflows = entries.filter((entry) => outflowTypes.has(entry.type)).reduce((sum, entry) => sum + entry.amount, 0);
      const taxLiability = invoices.reduce((sum, invoice) => sum + invoice.taxTotal, 0) - entries.filter((entry) => entry.type === "tax").reduce((sum, entry) => sum + entry.amount, 0);
      const forecastLeadValue = leads.filter((lead) => lead.pipelineStatus === "not_started").reduce((sum, lead) => sum + lead.value, 0);
      const forecastPipelineValue = pipeline.filter((lead) => lead.pipelineStatus === "active").reduce((sum, lead) => sum + lead.value, 0);

      return {
        currency: "INR",
        receivables,
        overdue,
        paidThisMonth,
        expensesThisMonth,
        taxLiability: Math.max(0, taxLiability),
        profitThisMonth: paidThisMonth - expensesThisMonth,
        cashPosition: totalInflows - totalOutflows,
        forecastPipelineValue,
        forecastLeadValue,
        accounts,
        profitAndLoss: {
          income: paidThisMonth,
          expenses: expensesThisMonth,
          netProfit: paidThisMonth - expensesThisMonth
        },
        balanceSheet: {
          assets: receivables + totalInflows - totalOutflows,
          liabilities: Math.max(0, taxLiability),
          equity: receivables + totalInflows - totalOutflows - Math.max(0, taxLiability)
        },
        cashFlow: {
          inflows: paidThisMonth,
          outflows: expensesThisMonth,
          netCashFlow: paidThisMonth - expensesThisMonth
        }
      };
    },

    async listMoneyEntries(workspaceId) {
      const documents = await listDocuments(env, `workspaces/${workspaceId}/moneyEntries`);
      return documents
        .map(moneyEntryFromDocument)
        .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn));
    },

    async createMoneyEntry(workspaceId, userId, input) {
      const entryId = crypto.randomUUID();
      const now = new Date().toISOString();
      const entry: MoneyEntry = {
        id: entryId,
        ...input,
        createdAt: now,
        updatedAt: now
      };
      const journalId = crypto.randomUUID();
      const journalInput = journalForMoneyEntry(entry);
      const journal: JournalEntry = {
        id: journalId,
        ...journalInput,
        createdAt: now,
        updatedAt: now
      };

      await commit(env, [
        createWrite(env, `workspaces/${workspaceId}/moneyEntries/${entryId}`, {
          ...moneyEntryFields(workspaceId, entryId, userId, entry, now),
          createdBy: { stringValue: userId }
        }),
        createWrite(env, `workspaces/${workspaceId}/journalEntries/${journalId}`, {
          ...journalEntryFields(workspaceId, journalId, userId, journal, now),
          createdBy: { stringValue: userId }
        })
      ]);

      invalidateGrowthCache(workspaceId);
      return moneyEntryFromDocument({
        name: `workspaces/${workspaceId}/moneyEntries/${entryId}`,
        fields: moneyEntryFields(workspaceId, entryId, userId, entry, now)
      });
    },

    async listAccountingAccounts(workspaceId) {
      const documents = await listDocuments(env, `workspaces/${workspaceId}/accounts`);
      const customAccounts = documents.map(accountFromDocument);
      const customById = new Map(customAccounts.map((account) => [account.id, account]));

      return [
        ...defaultAccountingAccounts.map((account) => customById.get(account.id) ?? account),
        ...customAccounts.filter((account) => !defaultAccountingAccounts.some((item) => item.id === account.id))
      ].filter((account) => account.status === "active");
    },

    async createAccountingAccount(workspaceId, userId, input) {
      const accountId = crypto.randomUUID();
      const now = new Date().toISOString();
      const account: AccountingAccount = {
        id: accountId,
        ...input
      };

      await commit(env, [
        createWrite(env, `workspaces/${workspaceId}/accounts/${accountId}`, {
          ...accountFields(workspaceId, accountId, userId, account, now),
          createdBy: { stringValue: userId }
        })
      ]);

      return account;
    },

    async listJournalEntries(workspaceId) {
      const documents = await listDocuments(env, `workspaces/${workspaceId}/journalEntries`);
      return documents
        .map(journalEntryFromDocument)
        .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn));
    },

    async createJournalEntry(workspaceId, userId, input) {
      const journalId = crypto.randomUUID();
      const now = new Date().toISOString();
      const entry: JournalEntry = {
        id: journalId,
        ...input,
        createdAt: now,
        updatedAt: now
      };

      await commit(env, [
        createWrite(env, `workspaces/${workspaceId}/journalEntries/${journalId}`, {
          ...journalEntryFields(workspaceId, journalId, userId, entry, now),
          createdBy: { stringValue: userId }
        })
      ]);

      return entry;
    },

    async getCrmSummary(workspaceId) {
      const cacheKey = `${workspaceId}:crm`;
      const cached = getGrowthCached<CrmSummary>(cacheKey);
      if (cached) return cached;

      const [clients, leads, pipeline, projects, invoices, contracts, moneyEntries, meetingDocuments] = await Promise.all([
        this.listClients(workspaceId),
        this.listLeads(workspaceId),
        this.listPipeline(workspaceId),
        this.listProjects(workspaceId),
        this.listInvoices(workspaceId),
        this.listContracts(workspaceId),
        this.listMoneyEntries(workspaceId),
        listMeetingDocuments(env, workspaceId)
      ]);
      const leadByClientId = new Map(
        leads.filter((lead): lead is Lead & { clientId: string } => Boolean(lead.clientId)).map((lead) => [lead.clientId, lead])
      );
      const relationships: CrmSummary["relationships"] = [
        ...leads.filter((lead) => !lead.clientId).map((lead) => ({
          id: lead.id,
          leadId: lead.id,
          kind: lead.pipelineStatus === "not_started" ? "lead" as const : "pipeline" as const,
          name: lead.contactName ?? lead.title,
          sourceName: lead.sourceName,
          status: lead.pipelineStatus === "not_started" ? lead.leadStatus : lead.pipelineStage ?? lead.pipelineStatus,
          expectedValue: lead.value,
          paidValue: 0,
          outstandingValue: lead.value,
          projectNames: []
        })),
        ...clients.items.map((client) => {
          const sourceLead = leadByClientId.get(client.id);
          const isActiveClient = client.status === "active";
          return {
          id: client.id,
          leadId: sourceLead?.id,
          clientId: client.id,
          kind: isActiveClient ? "client" as const : sourceLead?.pipelineStatus === "not_started" ? "lead" as const : "pipeline" as const,
          name: client.name,
          sourceName: client.sourceName,
          status: isActiveClient ? client.status : sourceLead?.pipelineStage ?? sourceLead?.pipelineStatus ?? client.status,
          expectedValue: client.totalExpectedRevenue,
          paidValue: client.totalPaid,
          outstandingValue: client.totalOutstanding,
          projectNames: client.projectNames
        }})
      ];
      const timeline: CrmTimelineEvent[] = [
        ...leads.map((lead) => ({
          id: `lead_${lead.id}`,
          type: "lead_created" as const,
          title: `${lead.title} captured`,
          occurredAt: lead.createdAt ?? "",
          relationshipName: lead.contactName ?? lead.title,
          amount: lead.value,
          sourcePath: "/leads"
        })),
        ...pipeline.map((lead) => ({
          id: `pipeline_${lead.id}`,
          type: "pipeline_updated" as const,
          title: `${lead.title} in ${lead.pipelineStage ?? lead.pipelineStatus}`,
          occurredAt: lead.updatedAt ?? lead.enteredPipelineAt ?? "",
          relationshipName: lead.contactName ?? lead.title,
          amount: lead.value,
          sourcePath: "/pipeline"
        })),
        ...projects.map((project) => ({
          id: `project_${project.id}`,
          type: "project_created" as const,
          title: `${project.name} project`,
          occurredAt: project.createdAt ?? "",
          relationshipName: project.clientName,
          amount: project.worth,
          sourcePath: "/projects"
        })),
        ...invoices.map((invoice) => ({
          id: `invoice_${invoice.id}`,
          type: invoice.status === "paid" ? "invoice_paid" as const : "invoice_created" as const,
          title: `${invoice.invoiceNumber} ${invoice.status}`,
          occurredAt: invoice.paidAt ?? invoice.createdAt ?? invoice.issueDate,
          relationshipName: invoice.recipientSnapshot.name,
          amount: invoice.total,
          sourcePath: "/invoices"
        })),
        ...contracts.flatMap((contract) => {
          const events: CrmTimelineEvent[] = [];
          if (contract.sentAt) {
            events.push({
              id: `contract_sent_${contract.id}`,
              type: "contract_sent",
              title: `${contract.title} sent`,
              occurredAt: contract.sentAt,
              relationshipName: contract.recipientName,
              sourcePath: "/contracts"
            });
          }
          if (contract.signedAt) {
            events.push({
              id: `contract_signed_${contract.id}`,
              type: "contract_signed",
              title: `${contract.title} signed`,
              occurredAt: contract.signedAt,
              relationshipName: contract.recipientName,
              sourcePath: "/contracts"
            });
          }
          return events;
        }),
        ...moneyEntries.map((entry) => ({
          id: `money_${entry.id}`,
          type: "payment_recorded" as const,
          title: entry.description,
          occurredAt: entry.occurredOn,
          amount: entry.amount,
          sourcePath: "/payments"
        })),
        ...meetingDocuments.map(meetingFromDocument).map((meeting) => ({
          id: `meeting_${meeting.id}`,
          type: "meeting_requested" as const,
          title: `${meeting.clientName} requested a meeting`,
          occurredAt: meeting.requestedStartAt,
          relationshipName: meeting.clientName,
          sourcePath: "/dashboard"
        }))
      ].filter((event) => event.occurredAt);

      return {
        metrics: {
          totalRelationships: relationships.length,
          activeClients: clients.items.filter((client) => client.status === "active").length,
          pipelineValue: pipeline.filter((lead) => lead.pipelineStatus === "active").reduce((sum, lead) => sum + lead.value, 0),
          outstandingValue: clients.totals.totalOutstanding
        },
        relationships,
        timeline: timeline.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
      };
    },

    async listProjects(workspaceId) {
      const cacheKey = `${workspaceId}:projects`;
      const cached = getGrowthCached<Project[]>(cacheKey);
      if (cached) return cached;

      const documents = await listDocuments(env, `workspaces/${workspaceId}/projects`);

      const result = documents
        .map(projectFromDocument)
        .filter((project) => project.status !== "archived")
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
      return setGrowthCached(cacheKey, result);
    },

    async createProject(workspaceId, userId, input) {
      const projectId = crypto.randomUUID();
      const now = new Date().toISOString();
      let clientName: string | undefined;
      const writes = [];

      if (input.proposalId) {
        const proposal = await requireProposal(env, workspaceId, input.proposalId);
        if (proposal.status !== "accepted") throw new Error("Projects can only be created from accepted proposals.");
        if (proposal.clientId && input.clientId && proposal.clientId !== input.clientId) {
          throw new Error("The selected proposal belongs to a different client.");
        }
      }

      if (input.kind === "client_linked" && input.clientId) {
        const client = await requireClient(env, workspaceId, input.clientId);
        clientName = client.name;
        const projectNames = client.projectNames.includes(input.name) ? client.projectNames : [...client.projectNames, input.name];

        writes.push(
          patchWrite(env, `workspaces/${workspaceId}/clients/${input.clientId}`, {
            projectNames: stringArrayValue(projectNames),
            updatedAt: { stringValue: now },
            updatedBy: { stringValue: userId }
          })
        );
      }

      writes.unshift(
        createWrite(env, `workspaces/${workspaceId}/projects/${projectId}`, {
          ...projectFields(workspaceId, projectId, userId, input, clientName, now),
          createdBy: { stringValue: userId }
        })
      );

      await commit(env, writes);
      invalidateGrowthCache(workspaceId);
      return requireProject(env, workspaceId, projectId);
    },

    async updateProject(workspaceId, projectId, userId, input) {
      const existing = await requireProject(env, workspaceId, projectId);
      const now = new Date().toISOString();
      const nextClientId = input.kind === "standalone" ? undefined : input.clientId ?? existing.clientId;
      const nextKind = input.kind ?? existing.kind;
      let nextClientName = existing.clientName;
      const writes = [];

      if (nextKind === "client_linked" && nextClientId) {
        const nextClient = await requireClient(env, workspaceId, nextClientId);
        nextClientName = nextClient.name;
      } else if (nextKind === "standalone") {
        nextClientName = undefined;
      }

      const next: Project = {
        ...existing,
        ...input,
        clientId: nextClientId,
        clientName: nextClientName,
        kind: nextKind,
        tasks: input.tasks
          ? input.tasks.map((task) => ({
              id: crypto.randomUUID(),
              title: task.title,
              status: "todo" as const,
              estimatedHours: task.estimatedHours,
              subtasks: task.subtasks.map((subtask) => ({
                id: crypto.randomUUID(),
                title: subtask.title,
                status: "todo" as const,
                estimatedHours: subtask.estimatedHours,
                dueDate: subtask.dueDate
              })),
              dueDate: task.dueDate,
              phase: task.phase,
              priority: task.priority ?? ("medium" as const),
              dependsOnTaskIds: task.dependsOnTaskIds ?? [],
              assignedTo: task.assignedTo
            }))
          : existing.tasks,
        updatedAt: now
      };

      if (existing.clientId && existing.clientId !== next.clientId) {
        const previousClient = await requireClient(env, workspaceId, existing.clientId);
        writes.push(
          patchWrite(env, `workspaces/${workspaceId}/clients/${existing.clientId}`, {
            projectNames: stringArrayValue(syncProjectNames(previousClient.projectNames, existing.name)),
            updatedAt: { stringValue: now },
            updatedBy: { stringValue: userId }
          })
        );
      }

      if (next.clientId) {
        const currentClient = await requireClient(env, workspaceId, next.clientId);
        writes.push(
          patchWrite(env, `workspaces/${workspaceId}/clients/${next.clientId}`, {
            projectNames: stringArrayValue(
              syncProjectNames(currentClient.projectNames, existing.clientId === next.clientId ? existing.name : "", next.name)
            ),
            updatedAt: { stringValue: now },
            updatedBy: { stringValue: userId }
          })
        );
      }

      writes.unshift(
        patchWrite(
          env,
          `workspaces/${workspaceId}/projects/${projectId}`,
          projectRecordFields(workspaceId, projectId, userId, next, now)
        )
      );

      await commit(env, writes);
      invalidateGrowthCache(workspaceId);
      return requireProject(env, workspaceId, projectId);
    },

    async deleteProject(workspaceId, projectId, userId) {
      const existing = await requireProject(env, workspaceId, projectId);
      const now = new Date().toISOString();
      const writes = [];

      if (existing.clientId) {
        const client = await requireClient(env, workspaceId, existing.clientId);
        writes.push(
          patchWrite(env, `workspaces/${workspaceId}/clients/${existing.clientId}`, {
            projectNames: stringArrayValue(syncProjectNames(client.projectNames, existing.name)),
            updatedAt: { stringValue: now },
            updatedBy: { stringValue: userId }
          })
        );
      }

      writes.unshift(
        patchWrite(env, `workspaces/${workspaceId}/projects/${projectId}`, {
          status: { stringValue: "archived" },
          updatedAt: { stringValue: now },
          updatedBy: { stringValue: userId }
        })
      );

      await commit(env, writes);
      invalidateGrowthCache(workspaceId);
      return requireProject(env, workspaceId, projectId);
    },

    async updateProjectTask(workspaceId, projectId, taskId, userId, input) {
      const existing = await requireProject(env, workspaceId, projectId);
      const now = new Date().toISOString();

      const nextTasks = existing.tasks.map((task) => {
        if (task.id !== taskId) return task;
        return {
          ...task,
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(input.estimatedHours !== undefined ? { estimatedHours: input.estimatedHours } : {}),
          ...(input.dueDate !== undefined ? { dueDate: input.dueDate ?? undefined } : {}),
          ...(input.phase !== undefined ? { phase: input.phase ?? undefined } : {}),
          ...(input.priority !== undefined ? { priority: input.priority } : {}),
          ...(input.dependsOnTaskIds !== undefined ? { dependsOnTaskIds: input.dependsOnTaskIds } : {}),
          ...(input.assignedTo !== undefined ? { assignedTo: input.assignedTo ?? undefined } : {})
        };
      });

      const next: Project = { ...existing, tasks: nextTasks, updatedAt: now };
      await commit(env, [patchWrite(env, `workspaces/${workspaceId}/projects/${projectId}`, projectRecordFields(workspaceId, projectId, userId, next, now))]);
      invalidateGrowthCache(workspaceId);
      return requireProject(env, workspaceId, projectId);
    },

    async updateProjectSubtask(workspaceId, projectId, taskId, subtaskId, userId, input) {
      const existing = await requireProject(env, workspaceId, projectId);
      const now = new Date().toISOString();

      const nextTasks = existing.tasks.map((task) => {
        if (task.id !== taskId) return task;
        const nextSubtasks = task.subtasks.map((subtask) => {
          if (subtask.id !== subtaskId) return subtask;
          return {
            ...subtask,
            ...(input.title !== undefined ? { title: input.title } : {}),
            ...(input.status !== undefined ? { status: input.status } : {}),
            ...(input.estimatedHours !== undefined ? { estimatedHours: input.estimatedHours } : {}),
            ...(input.dueDate !== undefined ? { dueDate: input.dueDate ?? undefined } : {})
          };
        });
        return { ...task, subtasks: nextSubtasks };
      });

      const next: Project = { ...existing, tasks: nextTasks, updatedAt: now };
      await commit(env, [patchWrite(env, `workspaces/${workspaceId}/projects/${projectId}`, projectRecordFields(workspaceId, projectId, userId, next, now))]);
      invalidateGrowthCache(workspaceId);
      return requireProject(env, workspaceId, projectId);
    },

    async listClients(workspaceId) {
      const cacheKey = `${workspaceId}:clients`;
      const cached = getGrowthCached<ClientSummary>(cacheKey);
      if (cached) return cached;

      const [documents, leadDocuments, proposalDocuments, invoiceDocuments, moneyDocuments] = await Promise.all([
        listDocuments(env, `workspaces/${workspaceId}/clients`),
        listDocuments(env, `workspaces/${workspaceId}/leads`),
        listDocuments(env, `workspaces/${workspaceId}/proposals`),
        listDocuments(env, `workspaces/${workspaceId}/invoices`),
        listDocuments(env, `workspaces/${workspaceId}/moneyEntries`)
      ]);
      const legacyClientByLead = new Map(
        leadDocuments
          .map(leadFromDocument)
          .filter((lead): lead is Lead & { clientId: string } => Boolean(lead.clientId))
          .map((lead) => [lead.id, lead.clientId])
      );
      const acceptedByClient = new Map<string, number>();
      for (const proposal of proposalDocuments.map(proposalFromDocument)) {
        const resolvedClientId = proposal.clientId ?? (proposal.leadId ? legacyClientByLead.get(proposal.leadId) : undefined);
        if (proposal.status === "accepted" && resolvedClientId) {
          acceptedByClient.set(resolvedClientId, (acceptedByClient.get(resolvedClientId) ?? 0) + proposal.value);
        }
      }
      const paidInvoicesByClient = new Map<string, number>();
      for (const invoice of invoiceDocuments.map(invoiceFromDocument)) {
        if (invoice.status === "paid" && invoice.clientId) {
          paidInvoicesByClient.set(invoice.clientId, (paidInvoicesByClient.get(invoice.clientId) ?? 0) + invoice.total);
        }
      }
      const paymentsByClient = new Map<string, number>();
      for (const entry of moneyDocuments.map(moneyEntryFromDocument)) {
        if ((entry.type === "payment" || entry.type === "income") && entry.clientId) {
          paymentsByClient.set(entry.clientId, (paymentsByClient.get(entry.clientId) ?? 0) + entry.amount);
        }
      }
      const clients = documents
        .map(clientSummaryFromDocument)
        .filter((client) => client.status !== "archived")
        .map((client) => {
          const expected = acceptedByClient.get(client.id) ?? client.totalExpectedRevenue;
          const paid = paymentsByClient.get(client.id) ?? paidInvoicesByClient.get(client.id) ?? client.totalPaid;
          return {
            ...client,
            totalExpectedRevenue: expected,
            totalPaid: paid,
            totalOutstanding: Math.max(expected - paid, 0)
          };
        })
        .sort((a, b) => b.totalExpectedRevenue - a.totalExpectedRevenue);
      const currentMonth = new Date().toISOString().slice(0, 7);
      const spendSummary = await this.listSourceSpendSummary(workspaceId, currentMonth);
      const plannedSpendBySource = new Map(spendSummary.items.map((item) => [item.sourceName, item.totalPlanned]));
      const clientsBySource = new Map<string, number>();

      for (const client of clients) {
        clientsBySource.set(client.sourceName, (clientsBySource.get(client.sourceName) ?? 0) + 1);
      }

      const items: ClientSummary["items"] = clients.map((client) => {
        const sourceCount = clientsBySource.get(client.sourceName) ?? 0;
        const sourcePlannedSpend = plannedSpendBySource.get(client.sourceName) ?? 0;
        const acquisitionCost =
          client.sourceCostType === "paid" && sourceCount > 0 && sourcePlannedSpend > 0
            ? sourcePlannedSpend / sourceCount
            : client.acquisitionCost;
        const quality =
          client.totalOutstanding === 0 && client.totalExpectedRevenue > 0
            ? "paid"
            : client.totalPaid > 0 || client.projectNames.length > 1
              ? "active"
              : "new";

        return {
          ...client,
          acquisitionCost,
          quality
        };
      });

      return {
        items,
        totals: {
          totalClients: items.length,
          totalExpectedRevenue: items.reduce((sum, item) => sum + item.totalExpectedRevenue, 0),
          totalPaid: items.reduce((sum, item) => sum + item.totalPaid, 0),
          totalOutstanding: items.reduce((sum, item) => sum + item.totalOutstanding, 0)
        },
        revenueMix: items
          .map((item) => ({
            clientId: item.id,
            clientName: item.name,
            value: item.totalExpectedRevenue
          }))
          .sort((a, b) => b.value - a.value)
      };
    },

    async getClientWorkspace(workspaceId, clientId): Promise<ClientWorkspace | null> {
      const [clients, leads, proposals, contracts, projects, invoices, payments, meetingDocuments] = await Promise.all([
        this.listClients(workspaceId),
        this.listLeads(workspaceId),
        this.listProposals(workspaceId),
        this.listContracts(workspaceId),
        this.listProjects(workspaceId),
        this.listInvoices(workspaceId),
        this.listMoneyEntries(workspaceId),
        listMeetingDocuments(env, workspaceId)
      ]);
      const client = clients.items.find((item) => item.id === clientId);
      if (!client) return null;
      const clientLead = leads.find((lead) => lead.clientId === clientId);
      const clientProposals = proposals.filter((proposal) => proposal.clientId === clientId || (clientLead ? proposal.leadId === clientLead.id : false));
      const proposalIds = new Set(clientProposals.map((proposal) => proposal.id));
      const clientProjects = projects.filter((project) => project.clientId === clientId || (project.proposalId ? proposalIds.has(project.proposalId) : false));
      const projectIds = new Set(clientProjects.map((project) => project.id));
      const directContracts = contracts.filter((contract) => contract.clientId === clientId || (contract.proposalId ? proposalIds.has(contract.proposalId) : false) || (contract.projectId ? projectIds.has(contract.projectId) : false));
      const contractIds = new Set(directContracts.map((contract) => contract.id));
      const clientInvoices = invoices.filter((invoice) => invoice.clientId === clientId || (invoice.proposalId ? proposalIds.has(invoice.proposalId) : false) || (invoice.projectId ? projectIds.has(invoice.projectId) : false) || (invoice.contractId ? contractIds.has(invoice.contractId) : false));
      const invoiceIds = new Set(clientInvoices.map((invoice) => invoice.id));

      return {
        client,
        lead: clientLead,
        proposals: clientProposals,
        contracts: contracts.filter((contract) => contract.clientId === clientId || (contract.proposalId ? proposalIds.has(contract.proposalId) : false) || (contract.projectId ? projectIds.has(contract.projectId) : false) || (contract.invoiceId ? invoiceIds.has(contract.invoiceId) : false)),
        projects: clientProjects,
        invoices: clientInvoices,
        payments: payments.filter((entry) => entry.clientId === clientId || (entry.invoiceId ? invoiceIds.has(entry.invoiceId) : false)),
        meetings: meetingDocuments.map(meetingFromDocument).filter((meeting) => meeting.clientId === clientId || projectIds.has(meeting.projectId))
      };
    },

    async createClient(workspaceId, userId, input) {
      const clientId = crypto.randomUUID();
      const now = new Date().toISOString();

      await commit(env, [
        createWrite(env, `workspaces/${workspaceId}/clients/${clientId}`, manualClientFields(workspaceId, clientId, userId, input, now))
      ]);

      invalidateGrowthCache(workspaceId);
      return {
        ...(await requireClient(env, workspaceId, clientId)),
        sourceName: input.sourceName,
        sourceCostType: input.sourceCostType,
        acquisitionCost: input.acquisitionCost,
        totalExpectedRevenue: input.totalExpectedRevenue,
        totalPaid: 0,
        totalOutstanding: input.totalExpectedRevenue,
      } as any as ClientSummary["items"][number];
    },

    async updateClient(workspaceId, clientId, userId, input) {
      const existing = await requireClient(env, workspaceId, clientId);
      const now = new Date().toISOString();

      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/clients/${clientId}`, {
          ...input.name && { name: { stringValue: input.name } },
          ...input.companyName !== undefined && { companyName: { stringValue: input.companyName } },
          ...input.email !== undefined && { email: { stringValue: input.email } },
          ...input.phone !== undefined && { phone: { stringValue: input.phone } },
          ...input.status && { status: { stringValue: input.status } },
          ...input.monthlyFeedbackEnabled !== undefined && { monthlyFeedbackEnabled: { booleanValue: input.monthlyFeedbackEnabled } },
          ...input.projectCompletionFeedbackEnabled !== undefined && { projectCompletionFeedbackEnabled: { booleanValue: input.projectCompletionFeedbackEnabled } },
          ...input.notes !== undefined && { notes: { stringValue: input.notes } },
          updatedAt: { stringValue: now },
          updatedBy: { stringValue: userId }
        })
      ]);

      const updated = await requireClient(env, workspaceId, clientId);
      invalidateGrowthCache(workspaceId);
      const allClients = await this.listClients(workspaceId);
      const updatedClient = allClients.items.find((c) => c.id === clientId);
      
      // Fallback if not found (e.g. if archived)
      return updatedClient ?? {
        ...updated,
        sourceName: input.sourceName ?? "",
        sourceCostType: input.sourceCostType ?? "free",
        acquisitionCost: input.acquisitionCost ?? 0,
        totalExpectedRevenue: input.totalExpectedRevenue ?? 0,
        totalPaid: 0,
        totalOutstanding: input.totalExpectedRevenue ?? 0,
        quality: "active" as const
      } as any as ClientSummary["items"][number];
    },

    async listFeedbackRequests(workspaceId, clientId) {
      return (await listDocuments(env, `workspaces/${workspaceId}/feedbackRequests`))
        .map(feedbackRequestFromDocument)
        .filter((request) => !clientId || request.clientId === clientId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async createFeedbackRequest(workspaceId, userId, clientId, projectId, trigger = "manual") {
      const client = await requireClient(env, workspaceId, clientId);
      if (!client.email) throw new Error("The client does not have an email address.");
      const project = projectId ? await requireProject(env, workspaceId, projectId) : undefined;
      if (project && project.clientId !== clientId) throw new Error("The selected project belongs to a different client.");
      const now = new Date();
      const request: FeedbackRequest = {
        id: crypto.randomUUID(),
        clientId,
        clientName: client.name,
        projectId: project?.id,
        projectName: project?.name,
        trigger,
        status: "pending",
        publicToken: `${crypto.randomUUID()}${crypto.randomUUID().replace(/-/g, "")}`,
        createdAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + 90 * 86_400_000).toISOString()
      };
      await commit(env, [createWrite(env, `workspaces/${workspaceId}/feedbackRequests/${request.id}`, feedbackRequestFields(workspaceId, request))]);
      return request;
    },

    async markFeedbackSent(workspaceId, requestId, error) {
      const existing = await getDocument(env, `workspaces/${workspaceId}/feedbackRequests/${requestId}`);
      if (!existing) throw new Error("Feedback request not found.");
      const current = feedbackRequestFromDocument(existing);
      const updated: FeedbackRequest = error
        ? { ...current, status: "failed", error }
        : { ...current, status: "sent", sentAt: new Date().toISOString(), error: undefined };
      await commit(env, [patchWrite(env, `workspaces/${workspaceId}/feedbackRequests/${requestId}`, feedbackRequestFields(workspaceId, updated))]);
      return updated;
    },

    async getPublicFeedback(workspaceId, token) {
      // ponytail: O(n) workspace scan keeps the first version index-free; add a token lookup index if volume demands it.
      const requests = await listDocuments(env, `workspaces/${workspaceId}/feedbackRequests`);
      const match = requests.map(feedbackRequestFromDocument).find((request) => request.publicToken === token);
      return match ?? null;
    },

    async submitFeedback(workspaceId, token, input) {
      const current = await this.getPublicFeedback(workspaceId, token);
      if (!current) throw new Error("Feedback request not found.");
      if (current.status === "responded") throw new Error("Feedback has already been submitted.");
      if (new Date(current.expiresAt).getTime() < Date.now()) throw new Error("This feedback link has expired.");
      const response: FeedbackResponse = { ...input, submittedAt: new Date().toISOString() };
      const updated: FeedbackRequest = { ...current, status: "responded", respondedAt: response.submittedAt, response };
      await commit(env, [patchWrite(env, `workspaces/${workspaceId}/feedbackRequests/${current.id}`, feedbackRequestFields(workspaceId, updated))]);
      return updated;
    },

    async listFeedbackForms(workspaceId) {
      return (await listDocuments(env, `workspaces/${workspaceId}/feedbackForms`)).map(feedbackFormFromDocument).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },

    async createFeedbackForm(workspaceId, userId, input) {
      const now = new Date().toISOString();
      const form: FeedbackForm = {
        id: crypto.randomUUID(), name: input.name, description: input.description, fields: input.fields,
        publicToken: `${crypto.randomUUID()}${crypto.randomUUID().replace(/-/g, "")}`, responseCount: 0, createdAt: now, updatedAt: now
      };
      await commit(env, [createWrite(env, `workspaces/${workspaceId}/feedbackForms/${form.id}`, feedbackFormFields(workspaceId, form))]);
      return form;
    },

    async listFeedbackFormSubmissions(workspaceId, formId) {
      return (await listDocuments(env, `workspaces/${workspaceId}/feedbackFormSubmissions`)).map(feedbackFormSubmissionFromDocument).filter((submission) => submission.formId === formId).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    },

    async getPublicFeedbackForm(workspaceId, token) {
      // ponytail: O(n) form scan keeps token links index-free; add a token index if form volume demands it.
      return (await listDocuments(env, `workspaces/${workspaceId}/feedbackForms`)).map(feedbackFormFromDocument).find((form) => form.publicToken === token) ?? null;
    },

    async submitFeedbackForm(workspaceId, token, input) {
      const form = await this.getPublicFeedbackForm(workspaceId, token);
      if (!form) throw new Error("Form not found.");
      const fieldsById = new Map(form.fields.map((field) => [field.id, field]));
      for (const field of form.fields) {
        const answer = input.answers[field.id];
        if (field.required && (answer === undefined || answer === "")) throw new Error(`Please answer: ${field.label}`);
        if (field.type === "rating" && answer !== undefined && (!Number.isInteger(Number(answer)) || Number(answer) < 1 || Number(answer) > 5)) throw new Error(`Choose a rating for: ${field.label}`);
      }
      const answers = Object.fromEntries(Object.entries(input.answers).filter(([key]) => fieldsById.has(key)));
      const client = input.clientId ? await requireClient(env, workspaceId, input.clientId) : undefined;
      const submission: FeedbackFormSubmission = { id: crypto.randomUUID(), formId: form.id, clientId: client?.id, clientName: client?.name, answers, submittedAt: new Date().toISOString() };
      await commit(env, [
        createWrite(env, `workspaces/${workspaceId}/feedbackFormSubmissions/${submission.id}`, feedbackFormSubmissionFields(workspaceId, submission)),
        transformWrite(env, `workspaces/${workspaceId}/feedbackForms/${form.id}`, "responseCount", 1)
      ]);
      return submission;
    },

    async deleteClient(workspaceId, clientId, userId) {
      const now = new Date().toISOString();

      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/clients/${clientId}`, {
          status: { stringValue: "archived" },
          updatedAt: { stringValue: now },
          updatedBy: { stringValue: userId }
        })
      ]);

      invalidateGrowthCache(workspaceId);
      const existing = await requireClient(env, workspaceId, clientId);
      return {
        ...existing,
        sourceName: "",
        sourceCostType: "free",
        acquisitionCost: 0,
        totalExpectedRevenue: 0,
        totalPaid: 0,
        totalOutstanding: 0,
        quality: "active" as const
      } as any as ClientSummary["items"][number];
    },

    async listLeadSources(workspaceId) {
      const documents = await listDocuments(env, `workspaces/${workspaceId}/leadSources`);
      return documents
        .map(sourceFromDocument)
        .filter((source) => source.status === "active")
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    },

    async createLeadSource(workspaceId, userId, input) {
      const sourceId = crypto.randomUUID();
      const now = new Date().toISOString();

      await commit(env, [
        createWrite(env, `workspaces/${workspaceId}/leadSources/${sourceId}`, sourceFields(workspaceId, sourceId, userId, input, now))
      ]);

      invalidateGrowthCache(workspaceId);
      return {
        id: sourceId,
        ...input,
        status: "active",
        createdAt: now,
        updatedAt: now
      };
    },

    async updateLeadSource(workspaceId, sourceId, userId, input) {
      const now = new Date().toISOString();

      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/leadSources/${sourceId}`, patchFields(input, userId, now))
      ]);

      invalidateGrowthCache(workspaceId);
      const updated = await getDocument(env, `workspaces/${workspaceId}/leadSources/${sourceId}`);
      if (!updated) {
        throw new Error(`Lead source ${sourceId} not found`);
      }

      return sourceFromDocument(updated);
    },

    async deleteLeadSource(workspaceId, sourceId, userId) {
      const now = new Date().toISOString();

      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/leadSources/${sourceId}`, {
          status: { stringValue: "archived" },
          updatedAt: { stringValue: now },
          updatedBy: { stringValue: userId }
        })
      ]);

      invalidateGrowthCache(workspaceId);
      return requireLeadSource(env, workspaceId, sourceId);
    },

    async listSourceSpendPlans(workspaceId, sourceId) {
      const documents = await listDocuments(env, `workspaces/${workspaceId}/leadSources/${sourceId}/spendPlans`);
      return documents
        .map(spendPlanFromDocument)
        .filter((plan) => plan.status === "active")
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    },

    async createSourceSpendPlan(workspaceId, sourceId, userId, input) {
      const planId = crypto.randomUUID();
      const now = new Date().toISOString();

      await commit(env, [
        createWrite(
          env,
          `workspaces/${workspaceId}/leadSources/${sourceId}/spendPlans/${planId}`,
          spendPlanFields(workspaceId, sourceId, planId, userId, input, now)
        )
      ]);

      invalidateGrowthCache(workspaceId);
      return {
        id: planId,
        sourceId,
        ...input,
        status: "active",
        createdAt: now,
        updatedAt: now
      };
    },

    async updateSourceSpendPlan(workspaceId, sourceId, planId, userId, input) {
      const now = new Date().toISOString();

      await commit(env, [
        patchWrite(
          env,
          `workspaces/${workspaceId}/leadSources/${sourceId}/spendPlans/${planId}`,
          patchFields(input as Record<string, unknown>, userId, now)
        )
      ]);

      invalidateGrowthCache(workspaceId);
      return requireSpendPlan(env, workspaceId, sourceId, planId);
    },

    async deleteSourceSpendPlan(workspaceId, sourceId, planId, userId) {
      const now = new Date().toISOString();

      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/leadSources/${sourceId}/spendPlans/${planId}`, {
          status: { stringValue: "archived" },
          updatedAt: { stringValue: now },
          updatedBy: { stringValue: userId }
        })
      ]);

      invalidateGrowthCache(workspaceId);
      return requireSpendPlan(env, workspaceId, sourceId, planId);
    },

    async listSourceSpendSummary(workspaceId, month) {
      const cacheKey = `${workspaceId}:spendSummary:${month}`;
      const cached = getGrowthCached<SourceSpendSummary>(cacheKey);
      if (cached) return cached;

      const sources = await listAllLeadSources(env, workspaceId);
      const plansPerSource = await Promise.all(
        sources.map((source) => this.listSourceSpendPlans(workspaceId, source.id))
      );
      const items: SourceSpendSummary["items"] = [];

      for (let i = 0; i < sources.length; i++) {
        const source = sources[i];
        const plans = plansPerSource[i];
        const totalPlanned = plans.reduce((sum, plan) => sum + occurrenceCountForMonth(plan, month) * plan.amount, 0);

        if (totalPlanned > 0 || plans.length > 0) {
          items.push({
            sourceId: source.id,
            sourceName: source.name,
            totalPlanned,
            activePlans: plans.length
          });
        }
      }

      const result: SourceSpendSummary = {
        month,
        currency: "INR",
        totalPlanned: items.reduce((sum, item) => sum + item.totalPlanned, 0),
        items: items.sort((a, b) => b.totalPlanned - a.totalPlanned)
      };
      return setGrowthCached(cacheKey, result);
    },

    async getPipelineSourcePerformance(workspaceId): Promise<PipelineSourcePerformance> {
      const cacheKey = `${workspaceId}:pipelinePerf`;
      const cached = getGrowthCached<PipelineSourcePerformance>(cacheKey);
      if (cached) return cached;

      const [sources, leads, projects, clientDocuments] = await Promise.all([
        this.listLeadSources(workspaceId),
        this.listPipeline(workspaceId),
        this.listProjects(workspaceId),
        listDocuments(env, `workspaces/${workspaceId}/clients`)
      ]);

      const clients = clientDocuments.map(clientSummaryFromDocument);
      const clientById = new Map(clients.map((client) => [client.id, client]));
      const months = lastThreeMonths();
      const spendBySourceAndMonth = new Map<string, number>();
      const leadsBySource = new Map<string, Lead[]>();
      const projectsBySource = new Map<string, Project[]>();

      await Promise.all(
        sources.map(async (source) => {
          const plans = await this.listSourceSpendPlans(workspaceId, source.id);

          for (const month of months) {
            const totalPlanned = plans.reduce((sum, plan) => sum + occurrenceCountForMonth(plan, month) * plan.amount, 0);
            spendBySourceAndMonth.set(`${source.id}:${month}`, totalPlanned);
          }
        })
      );

      for (const lead of leads) {
        if (!lead.sourceId) {
          continue;
        }

        const current = leadsBySource.get(lead.sourceId) ?? [];
        current.push(lead);
        leadsBySource.set(lead.sourceId, current);
      }

      for (const project of projects) {
        if (!project.clientId) {
          continue;
        }

        const client = clientById.get(project.clientId);

        if (!client) {
          continue;
        }

        const matchingSource = sources.find((source) => source.name === client.sourceName);

        if (!matchingSource) {
          continue;
        }

        const current = projectsBySource.get(matchingSource.id) ?? [];
        current.push(project);
        projectsBySource.set(matchingSource.id, current);
      }

      const rows = sources.map((source) => {
        const sourceLeads = leadsBySource.get(source.id) ?? [];
        const wonLeads = sourceLeads.filter((lead) => lead.pipelineStatus === "won" || lead.pipelineStage === "won");
        const sourceProjects = projectsBySource.get(source.id) ?? [];
        const projectClientIds = new Set(sourceProjects.map((project) => project.clientId).filter((clientId): clientId is string => Boolean(clientId)));
        const fallbackWonLeads = wonLeads.filter((lead) => !lead.clientId || !projectClientIds.has(lead.clientId));
        const spendByMonth = months.map((month) => ({
          month,
          spend: spendBySourceAndMonth.get(`${source.id}:${month}`) ?? 0
        }));
        const spend = spendByMonth.reduce((sum, item) => sum + item.spend, 0);
        const revenueByMonth = months.map((month) => {
          const projectRevenueWon = sourceProjects
            .filter((project) => (project.createdAt ?? "").slice(0, 7) === month)
            .reduce((sum, project) => sum + project.worth, 0);
          const fallbackLeadRevenueWon = fallbackWonLeads
            .filter((lead) => leadPerformanceMonth(lead) === month)
            .reduce((sum, lead) => sum + lead.value, 0);

          return { month, revenueWon: projectRevenueWon + fallbackLeadRevenueWon };
        });
        const revenueWon =
          sourceProjects.reduce((sum, project) => sum + project.worth, 0) +
          fallbackWonLeads.reduce((sum, lead) => sum + lead.value, 0);
        const clientsWon = projectClientIds.size + fallbackWonLeads.length;
        const totalPipelineLeads = sourceLeads.length;
        const conversionRate = totalPipelineLeads > 0 ? (clientsWon / totalPipelineLeads) * 100 : 0;
        const roas = spend > 0 ? revenueWon / spend : null;
        const averageDealValue = clientsWon > 0 ? revenueWon / clientsWon : null;

        return {
          sourceId: source.id,
          sourceName: source.name,
          category: source.category,
          costType: source.costType,
          spend,
          revenueWon,
          clientsWon,
          totalPipelineLeads,
          conversionRate,
          roas,
          averageDealValue,
          createdAt: source.createdAt,
          updatedAt: source.updatedAt,
          monthlyRoas: months.map((month, index) => {
            const monthSpend = spendByMonth[index]?.spend ?? 0;
            const monthRevenueWon = revenueByMonth[index]?.revenueWon ?? 0;

            return {
              month,
              spend: monthSpend,
              revenueWon: monthRevenueWon,
              roas: monthSpend > 0 ? monthRevenueWon / monthSpend : null
            };
          })
        };
      });

      const best = rows
        .filter((row) => row.roas !== null)
        .sort((left, right) => (right.roas ?? 0) - (left.roas ?? 0))[0];

      const result: PipelineSourcePerformance = {
        window: {
          label: "last_3_months",
          startMonth: months[0],
          endMonth: months[2]
        },
        totals: {
          totalPipelineLeads: rows.reduce((sum, row) => sum + row.totalPipelineLeads, 0),
          conversionRate: totalConversion(rows),
          revenueWon: rows.reduce((sum, row) => sum + row.revenueWon, 0),
          bestSourceByRoi: best?.sourceName ?? null
        },
        spendDistribution: rows.filter((row) => row.spend > 0).map((row) => ({
          sourceId: row.sourceId,
          sourceName: row.sourceName,
          amount: row.spend
        })),
        revenueDistribution: rows.filter((row) => row.revenueWon > 0).map((row) => ({
          sourceId: row.sourceId,
          sourceName: row.sourceName,
          amount: row.revenueWon
        })),
        rows
      };
      return setGrowthCached(cacheKey, result);
    },

    async listLeads(workspaceId) {
      const cacheKey = `${workspaceId}:leads`;
      const cached = getGrowthCached<Lead[]>(cacheKey);
      if (cached) return cached;

      const documents = await listDocuments(env, `workspaces/${workspaceId}/leads`);
      const result = documents
        .map(leadFromDocument)
        .filter((lead) => lead.leadStatus !== "archived")
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
      return setGrowthCached(cacheKey, result);
    },

    async listProposals(workspaceId) {
      const cacheKey = `${workspaceId}:proposals`;
      const cached = getGrowthCached<Proposal[]>(cacheKey);
      if (cached) return cached;

      const documents = await listDocuments(env, `workspaces/${workspaceId}/proposals`);
      const result = documents
        .map(proposalFromDocument)
        .filter((proposal) => proposal.status !== "archived")
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
      return setGrowthCached(cacheKey, result);
    },

    async createProposal(workspaceId, userId, input) {
      const proposalId = crypto.randomUUID();
      const now = new Date().toISOString();
      const lead = input.leadId ? await requireLead(env, workspaceId, input.leadId) : null;
      const normalizedLineItems = normalizeProposalLineItems(input.lineItems);
      const lineItemValue = commercialLineTotal(normalizedLineItems);
      const proposal: Proposal = {
        id: proposalId,
        leadId: input.leadId,
        clientId: input.clientId ?? lead?.clientId,
        title: input.title,
        status: input.status ?? "draft",
        contactName: input.contactName ?? lead?.contactName,
        contactEmail: input.contactEmail ?? lead?.email,
        contactPhone: input.contactPhone ?? lead?.phone,
        sourceName: input.sourceName ?? lead?.sourceName,
        sourceCostType: input.sourceCostType ?? lead?.sourceCostType,
        currency: input.currency ?? lead?.currency ?? "INR",
        value: lineItemValue > 0 ? lineItemValue : input.value > 0 ? input.value : lead?.value ?? 0,
        scope: input.scope ?? lead?.notes,
        timeline: input.timeline,
        terms: input.terms,
        engagementType: input.engagementType ?? "one_time",
        serviceCommitment: input.serviceCommitment,
        startDate: input.startDate,
        validUntil: input.validUntil,
        clientResponsibilities: input.clientResponsibilities,
        revisionPolicy: input.revisionPolicy,
        cancellationTerms: input.cancellationTerms,
        communicationCadence: input.communicationCadence,
        questions: input.questions ?? [],
        creatorName: input.creatorName,
        creatorCentraleeId: input.creatorCentraleeId,
        lineItems: normalizedLineItems,
        publicToken: crypto.randomUUID(),
        sentAt: input.status === "sent" ? now : undefined,
        conversionTaskStatus: input.conversionTaskStatus ?? "none",
        createdAt: now,
        updatedAt: now
      };

      await commit(env, [
        createWrite(env, `workspaces/${workspaceId}/proposals/${proposalId}`, {
          ...proposalFields(workspaceId, proposalId, userId, proposal, now),
          createdBy: { stringValue: userId }
        })
      ]);
      invalidateGrowthCache(workspaceId);
      return requireProposal(env, workspaceId, proposalId);
    },

    async updateProposal(workspaceId, proposalId, userId, input) {
      const existing = await requireProposal(env, workspaceId, proposalId);
      if (existing.status === "accepted") {
        const allowedAfterAcceptance = new Set(["conversionTaskStatus", "conversionSelection"]);
        const attemptedCommercialChange = Object.keys(input).some((key) => !allowedAfterAcceptance.has(key));
        if (attemptedCommercialChange) {
          throw new Error("Accepted proposal terms are frozen. Create a revised proposal instead of changing the signed record.");
        }
      }
      const now = new Date().toISOString();
      const nextStatus = input.status ?? existing.status;
      const sentAt = existing.sentAt ?? (nextStatus === "sent" && existing.status !== "sent" ? now : undefined);
      const acceptedNow = nextStatus === "accepted" && existing.status !== "accepted";
      const declinedNow = nextStatus === "declined" && existing.status !== "declined";
      const nextLineItems = input.lineItems ? normalizeProposalLineItems(input.lineItems) : existing.lineItems;
      const acceptedLineTotal = commercialLineTotal(nextLineItems);
      const next: Proposal = {
        ...existing,
        ...input,
        status: nextStatus,
        value: acceptedNow && acceptedLineTotal > 0 ? acceptedLineTotal : input.value ?? existing.value,
        lineItems: nextLineItems,
        acceptedAt: acceptedNow ? now : existing.acceptedAt,
        declinedAt: declinedNow ? now : existing.declinedAt,
        sentAt,
        conversionTaskStatus: acceptedNow ? "open" : input.conversionTaskStatus ?? existing.conversionTaskStatus,
        conversionSelection: input.conversionSelection ?? existing.conversionSelection,
        updatedAt: now
      };
      const writes: unknown[] = [];

      if (acceptedNow) {
        const lead = existing.leadId ? await requireLead(env, workspaceId, existing.leadId) : null;
        const clientId = existing.clientId ?? lead?.clientId ?? (lead ? `lead_${lead.id}` : undefined);

        if (clientId) {
          next.clientId = clientId;
          const [clientDocument, proposalDocuments, leadDocuments] = await Promise.all([
            getDocument(env, `workspaces/${workspaceId}/clients/${clientId}`),
            listDocuments(env, `workspaces/${workspaceId}/proposals`),
            listDocuments(env, `workspaces/${workspaceId}/leads`)
          ]);
          const acceptedLeadClientIds = new Map(
            leadDocuments.map(leadFromDocument).map((item) => [item.id, item.clientId])
          );
          const otherAcceptedValue = proposalDocuments
            .map(proposalFromDocument)
            .filter((proposal) => proposal.id !== proposalId && proposal.status === "accepted" && (proposal.clientId ?? (proposal.leadId ? acceptedLeadClientIds.get(proposal.leadId) : undefined)) === clientId)
            .reduce((sum, proposal) => sum + proposal.value, 0);
          const contractedValue = otherAcceptedValue + next.value;
          const paidValue = readNumber(clientDocument?.fields, "totalPaid") ?? 0;

          if (clientDocument) {
            writes.push(
              patchWrite(env, `workspaces/${workspaceId}/clients/${clientId}`, {
                status: { stringValue: "active" },
                totalExpectedRevenue: numberValue(contractedValue),
                totalOutstanding: numberValue(Math.max(contractedValue - paidValue, 0)),
                updatedAt: { stringValue: now },
                updatedBy: { stringValue: userId }
              })
            );
          } else if (lead) {
            writes.push(
              createWrite(
                env,
                `workspaces/${workspaceId}/clients/${clientId}`,
                clientFields(workspaceId, clientId, userId, lead, now, { status: "active", expectedRevenue: contractedValue })
              )
            );
          }

          if (lead) {
            writes.push(
              patchWrite(env, `workspaces/${workspaceId}/leads/${lead.id}`, {
                clientId: { stringValue: clientId },
                leadStatus: { stringValue: "closed" },
                pipelineStatus: { stringValue: "won" },
                pipelineStage: { stringValue: "won" },
                value: numberValue(next.value),
                currency: { stringValue: next.currency },
                enteredPipelineAt: { stringValue: lead.enteredPipelineAt ?? now },
                wonAt: { stringValue: lead.wonAt ?? now },
                updatedAt: { stringValue: now },
                updatedBy: { stringValue: userId }
              })
            );
          }
        }
      }

      writes.unshift(
        patchWrite(env, `workspaces/${workspaceId}/proposals/${proposalId}`, proposalFields(workspaceId, proposalId, userId, next, now))
      );

      await commit(env, writes);
      invalidateGrowthCache(workspaceId);
      return requireProposal(env, workspaceId, proposalId);
    },

    async deleteProposal(workspaceId, proposalId, userId) {
      const existing = await requireProposal(env, workspaceId, proposalId);
      const now = new Date().toISOString();
      const writes: unknown[] = existing.status === "accepted"
        ? [patchWrite(env, `workspaces/${workspaceId}/proposals/${proposalId}`, {
            status: { stringValue: "archived" },
            updatedAt: { stringValue: now },
            updatedBy: { stringValue: userId }
          })]
        : [deleteWrite(env, `workspaces/${workspaceId}/proposals/${proposalId}`)];

      await commit(env, writes);
      invalidateGrowthCache(workspaceId);
      return existing as any;
    },

    async convertProposal(workspaceId, proposalId, userId, input) {
      const existing = await requireProposal(env, workspaceId, proposalId);

      if (existing.status !== "accepted") {
        throw new Error(`Proposal ${proposalId} must be accepted before conversion choices are saved`);
      }

      const now = new Date().toISOString();
      const writes: any[] = [];
      let projectId = existing.projectId || "";
      const [existingContracts, existingInvoices] = await Promise.all([
        listDocuments(env, `workspaces/${workspaceId}/contracts`).then((documents) =>
          documents.map(contractFromDocument).filter((contract) => contract.proposalId === proposalId && contract.status !== "voided")
        ),
        listDocuments(env, `workspaces/${workspaceId}/invoices`).then((documents) =>
          documents.map(invoiceFromDocument).filter((invoice) => invoice.proposalId === proposalId && invoice.status !== "void")
        )
      ]);
      let contractId = existingContracts[0]?.id ?? "";
      let invoiceId = existingInvoices[0]?.id ?? "";
      const shouldCreateContract = input.contract && !contractId;
      if (shouldCreateContract) contractId = crypto.randomUUID();

      // 1. Create Active Project
      if (input.project && !projectId) {
        projectId = crypto.randomUUID();
        const projectPayload = {
          name: existing.title,
          clientId: existing.clientId || undefined,
          proposalId: existing.id,
          contractId: contractId || undefined,
          kind: existing.clientId ? ("client_linked" as const) : ("standalone" as const),
          worth: existing.value,
          currency: existing.currency,
          estimatedHours: 0,
          description: [existing.scope, existing.timeline ? `Timeline: ${existing.timeline}` : "", existing.clientResponsibilities ? `Client responsibilities: ${existing.clientResponsibilities}` : ""].filter(Boolean).join("\n\n"),
          tasks: (existing.lineItems.length ? existing.lineItems : [{ description: existing.title }]).map((item) => ({
            title: item.description,
            estimatedHours: 0,
            subtasks: [] as never[],
            priority: "medium" as const,
            dependsOnTaskIds: [] as string[]
          }))
        };
        
        writes.push(
          createWrite(env, `workspaces/${workspaceId}/projects/${projectId}`, {
            ...projectFields(workspaceId, projectId, userId, projectPayload, existing.contactName, now),
            createdBy: { stringValue: userId }
          })
        );

        if (existing.clientId) {
          const client = await requireClient(env, workspaceId, existing.clientId).catch(() => null);
          if (client) {
            const projectNames = client.projectNames.includes(existing.title) ? client.projectNames : [...client.projectNames, existing.title];
            writes.push(
              patchWrite(env, `workspaces/${workspaceId}/clients/${existing.clientId}`, {
                projectNames: stringArrayValue(projectNames),
                updatedAt: { stringValue: now },
                updatedBy: { stringValue: userId }
              })
            );
          }
        }
      }

      // 2. Prepare Legal Contract
      if (shouldCreateContract) {
        const createdEvent = await auditEvent("created", undefined, {
          occurredAt: now,
          actorName: userId,
          metadata: {
            templateId: "general_service",
            linkedMode: projectId ? "project" : "proposal"
          }
        });
        
        const contractPayload = {
          id: contractId,
          title: `Agreement: ${existing.title}`,
          status: "draft" as const,
          templateId: "general_service" as const,
          linkedMode: projectId ? "project" as const : "proposal" as const,
          clientId: existing.clientId || undefined,
          proposalId: existing.id,
          projectId: projectId || undefined,
          invoiceId: undefined,
          content: [
            `SERVICE AGREEMENT · ${existing.title}`,
            `Engagement: ${existing.engagementType === "monthly_retainer" ? "Monthly retainer" : "One-time project"}`,
            `Agreed value: ${existing.currency} ${existing.value.toLocaleString()}`,
            "",
            "SCOPE AND DELIVERABLES",
            existing.scope || "As listed in the accepted proposal.",
            "",
            ...existing.lineItems.map((item) => `• ${item.description} — ${item.quantity} × ${existing.currency} ${item.unitPrice.toLocaleString()} = ${existing.currency} ${item.total.toLocaleString()}`),
            "",
            `TIMELINE\n${existing.timeline || "To be confirmed at kickoff."}`,
            `PAYMENT TERMS\n${existing.terms || "As agreed in the accepted proposal."}`,
            existing.clientResponsibilities ? `CLIENT RESPONSIBILITIES\n${existing.clientResponsibilities}` : "",
            existing.revisionPolicy ? `REVISIONS AND CHANGES\n${existing.revisionPolicy}` : "",
            existing.cancellationTerms ? `CANCELLATION\n${existing.cancellationTerms}` : ""
          ].filter(Boolean).join("\n\n"),
          frozenContent: undefined,
          contentHash: undefined,
          recipientName: existing.contactName || undefined,
          recipientEmail: existing.contactEmail || undefined,
          linkedSnapshot: {
            clientName: existing.contactName,
            projectName: existing.title,
            invoiceTotal: existing.value,
            currency: existing.currency
          },
          signingTokenHash: undefined,
          signingToken: undefined,
          signingTokenExpiresAt: undefined,
          sentAt: undefined,
          viewedAt: undefined,
          signedAt: undefined,
          signatureCertificate: undefined,
          auditTrail: [createdEvent],
          createdAt: now,
          updatedAt: now
        };

        writes.push(
          createWrite(env, `workspaces/${workspaceId}/contracts/${contractId}`, {
            ...contractFields(workspaceId, contractId, userId, contractPayload, now),
            createdBy: { stringValue: userId }
          })
        );

        if (projectId) {
          writes.push(transformWrite(env, `workspaces/${workspaceId}/projects/${projectId}`, "linkedContractCount", 1));
        }
      }

      // 3. Generate Deposit Invoice
      if (input.invoice && !invoiceId) {
        invoiceId = crypto.randomUUID();
        const issueDate = now.slice(0, 10);
        const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        const proposalLineItems = existing.lineItems.length ? existing.lineItems : [{
          id: `proposal_value_${existing.id}`,
          description: existing.title,
          quantity: 1,
          unitPrice: existing.value,
          total: existing.value
        }];
        const lineItems = proposalLineItems.map(item => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          total: item.total,
          sourceProposalLineItemId: item.id
        }));

        const invoiceInput = {
          status: "draft" as const,
          linkedMode: projectId ? "project" as const : "proposal" as const,
          clientId: existing.clientId || undefined,
          proposalId: existing.id,
          projectId: projectId || undefined,
          contractId: contractId || undefined,
          issueDate,
          recipientSnapshot: {
            name: existing.contactName || "",
            email: existing.contactEmail || "",
            phone: existing.contactPhone || ""
          },
          lineItems,
          paymentMethodsSnapshot: [],
          selectedPaymentMethodIds: [],
          subtotal: existing.value,
          taxTotal: 0,
          discountTotal: 0,
          total: existing.value,
          currency: existing.currency,
          dueDate,
          paymentParts: [],
          notes: "Generated from proposal scope."
        };

        const invoice = await buildInvoiceRecord(env, workspaceId, invoiceInput as any, invoiceId);
        writes.push(
          createWrite(env, `workspaces/${workspaceId}/invoices/${invoiceId}`, {
            ...invoiceFields(workspaceId, invoiceId, userId, invoice, now),
            createdBy: { stringValue: userId }
          })
        );

        if (projectId) {
          writes.push(transformWrite(env, `workspaces/${workspaceId}/projects/${projectId}`, "linkedInvoiceCount", 1));
        }
      }

      const conversionSelection = {
        project: existing.conversionSelection?.project || input.project,
        contract: existing.conversionSelection?.contract || input.contract,
        invoice: existing.conversionSelection?.invoice || input.invoice
      };
      const next: Proposal = {
        ...existing,
        conversionTaskStatus: conversionIsComplete(conversionSelection) ? "completed" : "open",
        conversionSelection,
        projectId: projectId || undefined,
        updatedAt: now
      };

      writes.push(
        patchWrite(env, `workspaces/${workspaceId}/proposals/${proposalId}`, proposalFields(workspaceId, proposalId, userId, next, now))
      );

      await commit(env, writes);
      invalidateGrowthCache(workspaceId);

      return requireProposal(env, workspaceId, proposalId);
    },

    async createLead(workspaceId, userId, input) {
      const leadId = crypto.randomUUID();
      const now = new Date().toISOString();

      await commit(env, [
        createWrite(env, `workspaces/${workspaceId}/leads/${leadId}`, leadFields(workspaceId, leadId, userId, input, now))
      ]);

      invalidateGrowthCache(workspaceId);
      return {
        id: leadId,
        ...input,
        leadStatus: input.leadStatus,
        pipelineStatus: "not_started",
        pipelineStage: null,
        enteredPipelineAt: null,
        wonAt: null,
        createdAt: now,
        updatedAt: now
      };
    },

    async updateLead(workspaceId, leadId, userId, input) {
      const now = new Date().toISOString();

      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/leads/${leadId}`, patchFields(input, userId, now))
      ]);

      invalidateGrowthCache(workspaceId);
      return requireLead(env, workspaceId, leadId);
    },

    async deleteLead(workspaceId, leadId, userId) {
      const now = new Date().toISOString();

      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/leads/${leadId}`, {
          leadStatus: { stringValue: "archived" },
          updatedAt: { stringValue: now },
          updatedBy: { stringValue: userId }
        })
      ]);

      invalidateGrowthCache(workspaceId);
      return requireLead(env, workspaceId, leadId);
    },

    async promoteLeadToPipeline(workspaceId, leadId, userId) {
      const lead = await requireLead(env, workspaceId, leadId);
      const now = new Date().toISOString();
      const clientId = lead.clientId ?? `lead_${lead.id}`;
      const clientDocument = await getDocument(env, `workspaces/${workspaceId}/clients/${clientId}`);
      const writes: unknown[] = [
        patchWrite(env, `workspaces/${workspaceId}/leads/${leadId}`, {
          clientId: { stringValue: clientId },
          pipelineStatus: { stringValue: "active" },
          pipelineStage: { stringValue: "new" },
          enteredPipelineAt: { stringValue: lead.enteredPipelineAt ?? now },
          updatedAt: { stringValue: now },
          updatedBy: { stringValue: userId }
        })
      ];

      if (!clientDocument) {
        writes.push(
          createWrite(
            env,
            `workspaces/${workspaceId}/clients/${clientId}`,
            clientFields(workspaceId, clientId, userId, lead, now, { status: "lead" })
          )
        );
      }

      await commit(env, writes);
      invalidateGrowthCache(workspaceId);
      return requireLead(env, workspaceId, leadId);
    },

    async listPipeline(workspaceId) {
      const cacheKey = `${workspaceId}:pipeline`;
      const cached = getGrowthCached<Lead[]>(cacheKey);
      if (cached) return cached;

      const documents = await listDocuments(env, `workspaces/${workspaceId}/leads`);

      const result = documents
        .map(leadFromDocument)
        .filter((lead) => lead.leadStatus !== "archived" && lead.pipelineStatus !== "not_started")
        .sort((a, b) => (b.enteredPipelineAt ?? "").localeCompare(a.enteredPipelineAt ?? ""));
      return setGrowthCached(cacheKey, result);
    },

    async updatePipelineLead(workspaceId, leadId, userId, input) {
      const now = new Date().toISOString();
      const existing = await requireLead(env, workspaceId, leadId);
      const nextStatus =
        input.pipelineStatus ?? (input.pipelineStage === "won" ? "won" : input.pipelineStage === "lost" ? "lost" : "active");
      const nextWonAt = nextStatus === "won" ? existing.wonAt ?? now : existing.wonAt ?? null;
      const clientId = existing.clientId ?? `lead_${existing.id}`;
      const clientDocument = nextStatus === "won"
        ? await getDocument(env, `workspaces/${workspaceId}/clients/${clientId}`)
        : null;
      const writes: unknown[] = [
        patchWrite(env, `workspaces/${workspaceId}/leads/${leadId}`, {
          ...patchFields(input, userId, now),
          ...(nextStatus === "won" ? {
            clientId: { stringValue: clientId },
            leadStatus: { stringValue: "closed" }
          } : {}),
          pipelineStatus: { stringValue: nextStatus },
          wonAt: stringValue(nextWonAt)
        })
      ];

      if (nextStatus === "won") {
        writes.push(clientDocument
          ? patchWrite(env, `workspaces/${workspaceId}/clients/${clientId}`, {
              status: { stringValue: "active" },
              updatedAt: { stringValue: now },
              updatedBy: { stringValue: userId }
            })
          : createWrite(env, `workspaces/${workspaceId}/clients/${clientId}`, clientFields(workspaceId, clientId, userId, existing, now, { status: "active" }))
        );
      }

      await commit(env, writes);
      invalidateGrowthCache(workspaceId);

      return requireLead(env, workspaceId, leadId);
    },

    async convertLeadToClient(workspaceId, leadId, userId) {
      const lead = await requireLead(env, workspaceId, leadId);

      if (lead.clientId) {
        const now = new Date().toISOString();
        await commit(env, [
          patchWrite(env, `workspaces/${workspaceId}/clients/${lead.clientId}`, {
            status: { stringValue: "active" },
            updatedAt: { stringValue: now },
            updatedBy: { stringValue: userId }
          }),
          patchWrite(env, `workspaces/${workspaceId}/leads/${lead.id}`, {
            leadStatus: { stringValue: "closed" },
            pipelineStatus: { stringValue: "won" },
            pipelineStage: { stringValue: "won" },
            wonAt: { stringValue: lead.wonAt ?? now },
            updatedAt: { stringValue: now },
            updatedBy: { stringValue: userId }
          })
        ]);
        invalidateGrowthCache(workspaceId);
        return {
          lead: await requireLead(env, workspaceId, lead.id),
          client: await requireClient(env, workspaceId, lead.clientId)
        };
      }

      const clientId = `lead_${lead.id}`;
      const now = new Date().toISOString();
      const enteredPipelineAt = lead.enteredPipelineAt ?? now;
      const clientDocument = await getDocument(env, `workspaces/${workspaceId}/clients/${clientId}`);

      await commit(env, [
        clientDocument
          ? patchWrite(env, `workspaces/${workspaceId}/clients/${clientId}`, {
              status: { stringValue: "active" },
              updatedAt: { stringValue: now },
              updatedBy: { stringValue: userId }
            })
          : createWrite(env, `workspaces/${workspaceId}/clients/${clientId}`, clientFields(workspaceId, clientId, userId, lead, now)),
        patchWrite(env, `workspaces/${workspaceId}/leads/${leadId}`, {
          clientId: { stringValue: clientId },
          leadStatus: { stringValue: "closed" },
          pipelineStatus: { stringValue: "won" },
          pipelineStage: { stringValue: "won" },
          enteredPipelineAt: { stringValue: enteredPipelineAt },
          wonAt: { stringValue: lead.wonAt ?? now },
          updatedAt: { stringValue: now },
          updatedBy: { stringValue: userId }
        })
      ]);
      invalidateGrowthCache(workspaceId);
      return {
        lead: await requireLead(env, workspaceId, leadId),
        client: await requireClient(env, workspaceId, clientId)
      };
    },

    async listWorkspaces() {
      const documents = await listDocuments(env, "workspaces");
      return documents.map(documentId);
    },

    async markMeetingReminderSent(workspaceId, meetingId) {
      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/meetings/${meetingId}`, {
          reminderSent20m: { booleanValue: true }
        })
      ]);
    }
  };
}
