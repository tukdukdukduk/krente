import { getGoogleAccessToken } from "./auth/googleAccessToken";
import type { Env } from "./env";

type FirestoreDocument = {
  fields?: {
    body?: { stringValue?: string };
    status?: { integerValue?: string };
    expiresAt?: { timestampValue?: string };
  };
};

function baseUrl(env: Env) {
  return `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/idempotencyKeys`;
}

async function recordId(scope: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(scope));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function authorizedFetch(env: Env, url: string, init: RequestInit = {}) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  return fetch(url, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      ...init.headers
    }
  });
}

export async function readIdempotentResponse(env: Env, scope: string) {
  const id = await recordId(scope);
  const response = await authorizedFetch(env, `${baseUrl(env)}/${id}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Idempotency lookup failed with ${response.status}`);
  const document = await response.json() as FirestoreDocument;
  const body = document.fields?.body?.stringValue;
  const status = Number(document.fields?.status?.integerValue ?? 0);
  const expiresAt = document.fields?.expiresAt?.timestampValue;
  if (!body || !status || !expiresAt || new Date(expiresAt).getTime() <= Date.now()) return null;
  return new Response(body, {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
      "access-control-allow-origin": "*"
    }
  });
}

export async function saveIdempotentResponse(env: Env, scope: string, response: Response) {
  if (!response.ok) return;
  const id = await recordId(scope);
  const body = await response.clone().text();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const stored = await authorizedFetch(env, `${baseUrl(env)}/${id}`, {
    method: "PATCH",
    body: JSON.stringify({
      fields: {
        body: { stringValue: body },
        status: { integerValue: String(response.status) },
        expiresAt: { timestampValue: expiresAt }
      }
    })
  });
  if (!stored.ok) throw new Error(`Idempotency save failed with ${stored.status}`);
}
