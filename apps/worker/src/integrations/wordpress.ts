import { createLeadSchema } from "@centralee/shared";
import { getGoogleAccessToken } from "../auth/googleAccessToken";
import { createFirestoreAuthStore } from "../auth/firestoreAuthStore";
import { verifyFirebaseToken } from "../auth/firebaseIdentity";
import { checkBillingAccess, checkEntitlement, getWorkspaceBillingContext } from "../billing/entitlements";
import type { Env } from "../env";
import { createFirestoreGrowthStore } from "../growth/firestoreGrowthStore";
import { workspaceContext } from "../growth/growthRoutes";
import { errorResponse, jsonResponse } from "../responses";

const configPath = (workspaceId: string) => `workspaces/${workspaceId}/integrations/wordpress`;
const configUrl = (env: Env, workspaceId: string) => `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${configPath(workspaceId)}`;

async function firestore(env: Env, url: string, init: RequestInit = {}) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  return fetch(url, { ...init, headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...init.headers } });
}

async function sha256(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function publicEndpoint(request: Request) {
  return new URL("/v1/public/integrations/wordpress/leads", request.url).toString();
}

export async function routeWordPressIntegrationRequest(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return errorResponse("method_not_allowed", "Use POST to create a WordPress connection.", 405);

  const context = await workspaceContext(request, env, verifyFirebaseToken, createFirestoreAuthStore(env));
  if (context instanceof Response) return context;
  const billingContext = await getWorkspaceBillingContext(env, context.workspaceId);
  const billingAccessError = checkBillingAccess(billingContext);
  if (billingAccessError) return billingAccessError;
  const entitlementError = checkEntitlement(billingContext, "clientManagement", "CRM, pipeline, leads, clients, and payment tracking");
  if (entitlementError) return entitlementError;

  const secret = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
  const response = await firestore(env, configUrl(env, context.workspaceId), {
    method: "PATCH",
    body: JSON.stringify({ fields: {
      secretHash: { stringValue: await sha256(secret) },
      updatedAt: { stringValue: new Date().toISOString() },
      updatedBy: { stringValue: context.user.uid }
    } })
  });
  if (!response.ok) return errorResponse("provider_error", "Could not save the WordPress connection.", 502);

  return jsonResponse({ endpoint: publicEndpoint(request), workspaceId: context.workspaceId, secret });
}

export async function routePublicWordPressLeadRequest(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return errorResponse("method_not_allowed", "Use POST to send a WordPress lead.", 405);

  const workspaceId = request.headers.get("x-centralee-workspace")?.trim();
  const secret = request.headers.get("x-centralee-key")?.trim();
  if (!workspaceId || !secret) return errorResponse("missing_authorization", "Missing WordPress connection credentials.", 401);

  const config = await firestore(env, configUrl(env, workspaceId));
  if (!config.ok) return errorResponse("invalid_authorization", "Invalid WordPress connection credentials.", 401);
  const storedSecretHash = ((await config.json()) as { fields?: { secretHash?: { stringValue?: string } } }).fields?.secretHash?.stringValue;
  if (!storedSecretHash || storedSecretHash !== await sha256(secret)) return errorResponse("invalid_authorization", "Invalid WordPress connection credentials.", 401);

  const billingContext = await getWorkspaceBillingContext(env, workspaceId);
  const billingAccessError = checkBillingAccess(billingContext);
  if (billingAccessError) return billingAccessError;
  const entitlementError = checkEntitlement(billingContext, "clientManagement", "CRM, pipeline, leads, clients, and payment tracking");
  if (entitlementError) return entitlementError;

  const parsed = createLeadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("validation_error", "Check the lead fields and try again.", 400);
  const lead = await createFirestoreGrowthStore(env).createLead(workspaceId, "wordpress", parsed.data);
  return jsonResponse(lead, { status: 201 });
}
