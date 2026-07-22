import type { Env } from "../env";
import { getGoogleAccessToken } from "../auth/googleAccessToken";

type FirestoreValue =
  | { nullValue: null }
  | { stringValue: string }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { timestampValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

export type FirestoreDocument = {
  name: string;
  fields?: Record<string, FirestoreValue>;
  createTime?: string;
  updateTime?: string;
};

export type AdminRecord = Record<string, unknown> & {
  id: string;
  path: string;
  createTime?: string;
  updateTime?: string;
};

function base(env: Env) {
  return `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)`;
}

async function firestoreFetch(env: Env, path: string, init: RequestInit = {}) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  return fetch(`${base(env)}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      ...init.headers
    }
  });
}

function decode(value: FirestoreValue): unknown {
  if ("nullValue" in value) return null;
  if ("stringValue" in value) return value.stringValue;
  if ("booleanValue" in value) return value.booleanValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return value.doubleValue;
  if ("timestampValue" in value) return value.timestampValue;
  if ("arrayValue" in value) return (value.arrayValue.values ?? []).map(decode);
  if ("mapValue" in value) return decodeFields(value.mapValue.fields);
  return null;
}

function decodeFields(fields: Record<string, FirestoreValue> | undefined) {
  return Object.fromEntries(Object.entries(fields ?? {}).map(([key, value]) => [key, decode(value)]));
}

export function decodeDocument(document: FirestoreDocument): AdminRecord {
  const path = document.name.split("/documents/")[1] ?? document.name;
  return {
    id: path.split("/").at(-1) ?? path,
    path,
    ...decodeFields(document.fields),
    createTime: document.createTime,
    updateTime: document.updateTime
  };
}

function encode(value: unknown): FirestoreValue {
  if (value === undefined || value === null) return { nullValue: null };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } };
  return {
    mapValue: {
      fields: Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, encode(item)]))
    }
  };
}

function encodeFields(value: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined).map(([key, item]) => [key, encode(item)]));
}

export async function getAdminDocument(env: Env, path: string) {
  const response = await firestoreFetch(env, `/documents/${path}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Firestore get ${path} failed with ${response.status}`);
  return decodeDocument(await response.json() as FirestoreDocument);
}

export async function setAdminDocument(env: Env, path: string, value: Record<string, unknown>) {
  const response = await firestoreFetch(env, `/documents/${path}`, {
    method: "PATCH",
    body: JSON.stringify({ fields: encodeFields(value) })
  });
  if (!response.ok) throw new Error(`Firestore set ${path} failed with ${response.status}`);
  return decodeDocument(await response.json() as FirestoreDocument);
}

export async function deleteAdminDocument(env: Env, path: string) {
  const response = await firestoreFetch(env, `/documents/${path}`, { method: "DELETE" });
  if (response.status === 404) return;
  if (!response.ok) throw new Error(`Firestore delete ${path} failed with ${response.status}`);
}

export async function addAdminDocument(env: Env, collection: string, value: Record<string, unknown>, id = crypto.randomUUID()) {
  const response = await firestoreFetch(env, `/documents/${collection}?documentId=${encodeURIComponent(id)}`, {
    method: "POST",
    body: JSON.stringify({ fields: encodeFields(value) })
  });
  if (!response.ok) throw new Error(`Firestore add ${collection} failed with ${response.status}`);
  return decodeDocument(await response.json() as FirestoreDocument);
}

export async function listAdminCollection(env: Env, collection: string, pageSize = 200) {
  const records: AdminRecord[] = [];
  let pageToken = "";
  do {
    const query = new URLSearchParams({ pageSize: String(Math.min(pageSize, 1000)) });
    if (pageToken) query.set("pageToken", pageToken);
    const response = await firestoreFetch(env, `/documents/${collection}?${query}`);
    if (response.status === 404) return records;
    if (!response.ok) throw new Error(`Firestore list ${collection} failed with ${response.status}`);
    const body = await response.json() as { documents?: FirestoreDocument[]; nextPageToken?: string };
    records.push(...(body.documents ?? []).map(decodeDocument));
    pageToken = body.nextPageToken ?? "";
  } while (pageToken && records.length < 5000);
  return records;
}

export async function queryCollectionGroup(env: Env, collectionId: string, limit = 500) {
  const response = await firestoreFetch(env, "/documents:runQuery", {
    method: "POST",
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId, allDescendants: true }],
        limit: Math.min(limit, 1000)
      }
    })
  });
  if (!response.ok) throw new Error(`Firestore query ${collectionId} failed with ${response.status}`);
  const rows = await response.json() as Array<{ document?: FirestoreDocument }>;
  return rows.flatMap((row) => row.document ? [decodeDocument(row.document)] : []);
}

export async function recordAdminAudit(env: Env, input: {
  actorUid: string;
  actorEmail?: string;
  action: string;
  targetType: string;
  targetId: string;
  before?: unknown;
  after?: unknown;
}) {
  return addAdminDocument(env, "adminAudit", {
    ...input,
    createdAt: new Date().toISOString()
  });
}

export async function recordEmailEvent(env: Env, input: {
  to: string;
  from: string;
  subject: string;
  status: "sent" | "failed";
  workspaceId?: string;
  category?: string;
  provider?: string;
  error?: string;
}) {
  return addAdminDocument(env, "emailEvents", {
    ...input,
    createdAt: new Date().toISOString()
  });
}
