import type {
  CreateLead,
  CreateLeadSource,
  Lead,
  LeadSource,
  UpdateLead,
  UpdateLeadSource,
  UpdatePipelineLead
} from "@centralee/shared";
import type { Env } from "../env";
import { getGoogleAccessToken } from "../auth/googleAccessToken";
import type { GrowthStore } from "./growthRoutes";

type FirestoreValue =
  | { stringValue: string }
  | { doubleValue: number }
  | { integerValue: string }
  | { nullValue: null };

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
  const response = await firestoreFetch(env, `/${path}?pageSize=100`);

  if (response.status === 404) {
    return [];
  }

  if (!response.ok) {
    throw new Error(`Firestore list ${path} failed with ${response.status}`);
  }

  const body = (await response.json()) as { documents?: FirestoreDocument[] };
  return body.documents ?? [];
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
    pipelineStatus: (readString(fields, "pipelineStatus") as Lead["pipelineStatus"] | undefined) ?? "not_started",
    pipelineStage: pipelineStage ?? null,
    enteredPipelineAt: readString(fields, "enteredPipelineAt") ?? null,
    nextFollowUpAt: readString(fields, "nextFollowUpAt"),
    lostReason: readString(fields, "lostReason"),
    clientId: readString(fields, "clientId"),
    createdAt: readString(fields, "createdAt"),
    updatedAt: readString(fields, "updatedAt")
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
    pipelineStatus: { stringValue: "not_started" },
    pipelineStage: { nullValue: null },
    enteredPipelineAt: { nullValue: null },
    nextFollowUpAt: stringValue(input.nextFollowUpAt),
    createdAt: { stringValue: now },
    updatedAt: { stringValue: now },
    createdBy: { stringValue: userId },
    updatedBy: { stringValue: userId }
  };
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

async function requireLeadSource(env: Env, workspaceId: string, sourceId: string) {
  const document = await getDocument(env, `workspaces/${workspaceId}/leadSources/${sourceId}`);

  if (!document) {
    throw new Error(`Lead source ${sourceId} not found`);
  }

  return sourceFromDocument(document);
}

export function createFirestoreGrowthStore(env: Env): GrowthStore {
  return {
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

      return requireLeadSource(env, workspaceId, sourceId);
    },

    async listLeads(workspaceId) {
      const documents = await listDocuments(env, `workspaces/${workspaceId}/leads`);
      return documents.map(leadFromDocument).sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    },

    async createLead(workspaceId, userId, input) {
      const leadId = crypto.randomUUID();
      const now = new Date().toISOString();

      await commit(env, [
        createWrite(env, `workspaces/${workspaceId}/leads/${leadId}`, leadFields(workspaceId, leadId, userId, input, now))
      ]);

      return {
        id: leadId,
        ...input,
        pipelineStatus: "not_started",
        pipelineStage: null,
        enteredPipelineAt: null,
        createdAt: now,
        updatedAt: now
      };
    },

    async updateLead(workspaceId, leadId, userId, input) {
      const now = new Date().toISOString();

      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/leads/${leadId}`, patchFields(input, userId, now))
      ]);

      return requireLead(env, workspaceId, leadId);
    },

    async promoteLeadToPipeline(workspaceId, leadId, userId) {
      const now = new Date().toISOString();

      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/leads/${leadId}`, {
          pipelineStatus: { stringValue: "active" },
          pipelineStage: { stringValue: "new" },
          enteredPipelineAt: { stringValue: now },
          updatedAt: { stringValue: now },
          updatedBy: { stringValue: userId }
        })
      ]);

      return requireLead(env, workspaceId, leadId);
    },

    async listPipeline(workspaceId) {
      const documents = await listDocuments(env, `workspaces/${workspaceId}/leads`);

      return documents
        .map(leadFromDocument)
        .filter((lead) => lead.pipelineStatus !== "not_started")
        .sort((a, b) => (b.enteredPipelineAt ?? "").localeCompare(a.enteredPipelineAt ?? ""));
    },

    async updatePipelineLead(workspaceId, leadId, userId, input) {
      const now = new Date().toISOString();
      const nextStatus =
        input.pipelineStatus ?? (input.pipelineStage === "won" ? "won" : input.pipelineStage === "lost" ? "lost" : "active");

      await commit(env, [
        patchWrite(env, `workspaces/${workspaceId}/leads/${leadId}`, {
          ...patchFields(input, userId, now),
          pipelineStatus: { stringValue: nextStatus }
        })
      ]);

      return requireLead(env, workspaceId, leadId);
    }
  };
}
