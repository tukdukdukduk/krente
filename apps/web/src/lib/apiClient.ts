import { firebaseAuth } from "./firebase";
import { triggerBackgroundSync } from "./syncWorkspaceData";
import { clearStoredSessionSnapshot } from "../auth/sessionSnapshot";
import { clearWorkspaceSnapshots } from "./workspaceSnapshots";
import {
  completeQueuedMutation,
  incrementQueuedMutation,
  isReplayableMutation,
  listQueuedMutations,
  queueMutation,
  type MutationOutboxRecord
} from "./mutationOutbox";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? "http://localhost:8787" : "https://apifreelancer.centralee.com");

type ApiSuccess<T> = {
  data: T;
  requestId: string;
};

const readFlights = new Map<string, Promise<unknown>>();
const mutationFlights = new Map<string, Promise<unknown>>();

function singleFlight<T>(registry: Map<string, Promise<unknown>>, key: string, request: () => Promise<T>): Promise<T> {
  const pending = registry.get(key) as Promise<T> | undefined;
  if (pending) return pending;

  const next = request().finally(() => {
    if (registry.get(key) === next) registry.delete(key);
  });
  registry.set(key, next);
  return next;
}

function mutationKey(method: string, path: string, body?: unknown) {
  return `${method}:${path}:${body === undefined ? "" : JSON.stringify(body)}`;
}

function idempotencyKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function outboxRecord(
  method: MutationOutboxRecord["method"],
  path: string,
  body: unknown,
  requestKey: string,
  authenticated: boolean
): MutationOutboxRecord {
  return {
    id: requestKey,
    method,
    path,
    ...(body === undefined ? {} : { body }),
    idempotencyKey: requestKey,
    authenticated,
    createdAt: new Date().toISOString(),
    attempts: 0
  };
}

async function finalizeMutation<T>(response: Response, record: MutationOutboxRecord, activeToken?: string) {
  try {
    const result = await parseResponse<T>(response);
    await completeQueuedMutation(record.id);
    if (activeToken) triggerBackgroundSync(activeToken);
    return result;
  } catch (error) {
    if (response.status < 500 && response.status !== 429) await completeQueuedMutation(record.id);
    throw error;
  }
}

async function getValidToken(providedToken?: string): Promise<string | undefined> {
  if (firebaseAuth.currentUser) {
    try {
      return await firebaseAuth.currentUser.getIdToken();
    } catch {
      return providedToken;
    }
  }
  return providedToken;
}

async function forceRefreshToken(): Promise<string | null> {
  if (firebaseAuth.currentUser) {
    try {
      return await firebaseAuth.currentUser.getIdToken(true);
    } catch {
      return null;
    }
  }
  return null;
}

function handleUnauthorizedCleanup() {
  clearStoredSessionSnapshot();
  clearWorkspaceSnapshots();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("centralee:unauthorized"));
  }
}

/** Structured API error that preserves machine-readable fields from the backend. */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: Record<string, unknown> | undefined;

  constructor(message: string, code: string, status: number, details?: Record<string, unknown>) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function isEntitlementError(error: unknown): error is ApiError & { code: "entitlement_required" } {
  return error instanceof ApiError && error.code === "entitlement_required";
}

export function isQuotaError(error: unknown): error is ApiError & { code: "quota_exceeded" } {
  return error instanceof ApiError && error.code === "quota_exceeded";
}

export function isPermanentMutationError(error: unknown) {
  return error instanceof ApiError && error.status < 500 && error.status !== 429;
}

async function parseResponse<T>(response: Response): Promise<T> {
  const body = (await response.json()) as ApiSuccess<T> | { error: { code?: string; message: string; details?: Record<string, unknown> }; requestId: string };

  if (!response.ok || "error" in body) {
    if ("error" in body) {
      if (response.status === 402 && typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("centralee:trial-required", { detail: body.error.details ?? {} }));
      }
      throw new ApiError(
        body.error.message,
        body.error.code ?? "internal_error",
        response.status,
        body.error.details
      );
    }
    throw new ApiError(`API request failed with ${response.status}`, "internal_error", response.status);
  }

  return body.data;
}

async function performGet<T>(path: string, token?: string): Promise<T> {
  let activeToken = await getValidToken(token);
  let response = await fetch(`${apiBaseUrl}${path}`, {
    headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : undefined
  });

  if (response.status === 401 && token) {
    const refreshedToken = await forceRefreshToken();
    if (refreshedToken) {
      activeToken = refreshedToken;
      response = await fetch(`${apiBaseUrl}${path}`, {
        headers: { Authorization: `Bearer ${activeToken}` }
      });
    }
    if (response.status === 401) {
      handleUnauthorizedCleanup();
    }
  }

  return parseResponse<T>(response);
}

export function apiGet<T>(path: string, token?: string): Promise<T> {
  return singleFlight(readFlights, `GET:${path}`, () => performGet<T>(path, token));
}

type PreparedMutation = {
  record: MutationOutboxRecord;
  queued: Promise<void>;
};

async function performPost<T>(path: string, body: unknown, token?: string, prepared?: PreparedMutation): Promise<T> {
  const requestKey = prepared?.record.idempotencyKey ?? idempotencyKey();
  let activeToken = await getValidToken(token);
  const record = prepared?.record ?? outboxRecord("POST", path, body, requestKey, Boolean(activeToken));
  const replayable = isReplayableMutation(path);
  const queued = prepared?.queued ?? (replayable ? queueMutation(record) : Promise.resolve());
  await queued;
  let response = await fetch(`${apiBaseUrl}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-idempotency-key": requestKey,
      ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {})
    },
    body: JSON.stringify(body)
  });

  if (response.status === 401 && token) {
    const refreshedToken = await forceRefreshToken();
    if (refreshedToken) {
      activeToken = refreshedToken;
      response = await fetch(`${apiBaseUrl}${path}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-idempotency-key": requestKey,
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify(body)
      });
    }
    if (response.status === 401) {
      handleUnauthorizedCleanup();
    }
  }

  return replayable ? finalizeMutation<T>(response, record, activeToken) : parseResponse<T>(response);
}

export function apiPost<T>(path: string, body: unknown, token?: string): Promise<T> {
  return singleFlight(mutationFlights, mutationKey("POST", path, body), () => performPost<T>(path, body, token));
}

export async function apiPostLocalFirst<T>(path: string, body: unknown, token?: string) {
  if (!isReplayableMutation(path)) {
    throw new Error("This action must be confirmed by the server before it can be shown as saved.");
  }
  const requestKey = idempotencyKey();
  const record = outboxRecord("POST", path, body, requestKey, Boolean(token));
  await queueMutation(record);
  return {
    completion: performPost<T>(path, body, token, { record, queued: Promise.resolve() })
  };
}

async function performPatch<T>(path: string, body: unknown, token?: string, prepared?: PreparedMutation): Promise<T> {
  const requestKey = prepared?.record.idempotencyKey ?? idempotencyKey();
  let activeToken = await getValidToken(token);
  const record = prepared?.record ?? outboxRecord("PATCH", path, body, requestKey, Boolean(activeToken));
  const queued = prepared?.queued ?? queueMutation(record);
  await queued;
  let response = await fetch(`${apiBaseUrl}${path}`, {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
      "x-idempotency-key": requestKey,
      ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {})
    },
    body: JSON.stringify(body)
  });

  if (response.status === 401 && token) {
    const refreshedToken = await forceRefreshToken();
    if (refreshedToken) {
      activeToken = refreshedToken;
      response = await fetch(`${apiBaseUrl}${path}`, {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          "x-idempotency-key": requestKey,
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify(body)
      });
    }
    if (response.status === 401) {
      handleUnauthorizedCleanup();
    }
  }

  return finalizeMutation<T>(response, record, activeToken);
}

export function apiPatch<T>(path: string, body: unknown, token?: string): Promise<T> {
  return singleFlight(mutationFlights, mutationKey("PATCH", path, body), () => performPatch<T>(path, body, token));
}

export async function apiPatchLocalFirst<T>(path: string, body: unknown, token?: string) {
  if (!isReplayableMutation(path)) {
    throw new Error("This action must be confirmed by the server before it can be shown as saved.");
  }
  const requestKey = idempotencyKey();
  const record = outboxRecord("PATCH", path, body, requestKey, Boolean(token));
  await queueMutation(record);
  return {
    completion: performPatch<T>(path, body, token, { record, queued: Promise.resolve() })
  };
}

async function performDelete<T>(path: string, token?: string): Promise<T> {
  const requestKey = idempotencyKey();
  let activeToken = await getValidToken(token);
  const record = outboxRecord("DELETE", path, undefined, requestKey, Boolean(activeToken));
  const queued = queueMutation(record);
  await queued;
  let response = await fetch(`${apiBaseUrl}${path}`, {
    method: "DELETE",
    headers: {
      "x-idempotency-key": requestKey,
      ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {})
    }
  });

  if (response.status === 401 && token) {
    const refreshedToken = await forceRefreshToken();
    if (refreshedToken) {
      activeToken = refreshedToken;
      response = await fetch(`${apiBaseUrl}${path}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${activeToken}`, "x-idempotency-key": requestKey }
      });
    }
    if (response.status === 401) {
      handleUnauthorizedCleanup();
    }
  }

  return finalizeMutation<T>(response, record, activeToken);
}

export function apiDelete<T>(path: string, token?: string): Promise<T> {
  return singleFlight(mutationFlights, mutationKey("DELETE", path), () => performDelete<T>(path, token));
}

let isReplayingOutbox = false;

export async function replayMutationOutbox(token?: string) {
  if (isReplayingOutbox || (typeof navigator !== "undefined" && !navigator.onLine)) return;
  isReplayingOutbox = true;
  let syncedAny = false;
  try {
    for (const record of await listQueuedMutations()) {
      if (!isReplayableMutation(record.path)) {
        await completeQueuedMutation(record.id);
        continue;
      }
      let activeToken = record.authenticated ? await getValidToken(token) : undefined;
      if (record.authenticated && !activeToken) continue;
      try {
        let response = await fetch(`${apiBaseUrl}${record.path}`, {
          method: record.method,
          headers: {
            ...(record.method === "DELETE" ? {} : { "content-type": "application/json" }),
            "x-idempotency-key": record.idempotencyKey,
            "x-idempotency-replay": "1",
            ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {})
          },
          ...(record.method === "DELETE" ? {} : { body: JSON.stringify(record.body) })
        });

        if (response.status === 401 && record.authenticated) {
          const refreshedToken = await forceRefreshToken();
          if (refreshedToken) {
            activeToken = refreshedToken;
            response = await fetch(`${apiBaseUrl}${record.path}`, {
              method: record.method,
              headers: {
                ...(record.method === "DELETE" ? {} : { "content-type": "application/json" }),
                "x-idempotency-key": record.idempotencyKey,
                "x-idempotency-replay": "1",
                Authorization: `Bearer ${activeToken}`
              },
              ...(record.method === "DELETE" ? {} : { body: JSON.stringify(record.body) })
            });
          }
        }

        if (response.ok || (response.status < 500 && response.status !== 429)) {
          await completeQueuedMutation(record.id);
          syncedAny ||= response.ok;
        } else {
          await incrementQueuedMutation(record.id);
        }
      } catch {
        await incrementQueuedMutation(record.id);
        break;
      }
    }
  } finally {
    isReplayingOutbox = false;
    if (syncedAny) {
      const activeToken = await getValidToken(token);
      if (activeToken) triggerBackgroundSync(activeToken);
    }
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => void replayMutationOutbox());
}
