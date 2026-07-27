import { z } from "zod";
import { getGoogleAccessToken } from "../auth/googleAccessToken";
import { createFirestoreAuthStore } from "../auth/firestoreAuthStore";
import { verifyFirebaseToken } from "../auth/firebaseIdentity";
import type { Env } from "../env";
import { workspaceContext } from "../growth/growthRoutes";
import { checkBillingAccess, getWorkspaceBillingContext } from "../billing/entitlements";
import { errorResponse, jsonResponse } from "../responses";

const driveFileSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(500),
  mimeType: z.string().min(1).max(200),
  webViewLink: z.string().url(),
  size: z.string().regex(/^\d+$/).optional(),
  projectId: z.string().min(1).optional(),
  kind: z.enum(["general", "projects_root", "project_folder", "deliverable"]).default("general")
});
const driveFolderSchema = z.object({ id: z.string().min(1) });

function filesUrl(env: Env, workspaceId: string) {
  return `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/workspaces/${workspaceId}/integrations/googleDrive/files`;
}
function folderUrl(env: Env, workspaceId: string) {
  return `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/workspaces/${workspaceId}/integrations/googleDrive`;
}

async function firestore(env: Env, url: string, init: RequestInit = {}) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  return fetch(url, { ...init, headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...init.headers } });
}

export async function routeGoogleDriveRequest(request: Request, env: Env): Promise<Response> {
  const context = await workspaceContext(request, env, verifyFirebaseToken, createFirestoreAuthStore(env));
  if (context instanceof Response) return context;
  if (request.method !== "GET") {
    const billingAccessError = checkBillingAccess(await getWorkspaceBillingContext(env, context.workspaceId));
    if (billingAccessError) return billingAccessError;
  }
  const url = new URL(request.url);
  if (url.pathname === "/v1/integrations/google-drive/folder") {
    if (request.method === "GET") {
      const response = await firestore(env, folderUrl(env, context.workspaceId));
      if (response.status === 404) return jsonResponse(null);
      if (!response.ok) return errorResponse("provider_error", "Could not load the Drive folder.", 502);
      const body = await response.json() as { fields?: { folderId?: { stringValue?: string } } };
      return jsonResponse(body.fields?.folderId?.stringValue ? { id: body.fields.folderId.stringValue } : null);
    }
    if (request.method !== "POST") return errorResponse("method_not_allowed", "Use GET or POST for the Google Drive folder.", 405);
    const parsed = driveFolderSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return errorResponse("validation_error", "Check the Google Drive folder details and try again.", 400);
    const response = await firestore(env, folderUrl(env, context.workspaceId), { method: "PATCH", body: JSON.stringify({ fields: { folderId: { stringValue: parsed.data.id }, updatedAt: { stringValue: new Date().toISOString() } } }) });
    if (!response.ok) return errorResponse("provider_error", "Could not save the Drive folder.", 502);
    return jsonResponse(parsed.data);
  }

  if (url.pathname !== "/v1/integrations/google-drive/files") return errorResponse("not_found", "Google Drive route not found.", 404);

  if (request.method === "GET") {
    const response = await firestore(env, `${filesUrl(env, context.workspaceId)}?orderBy=uploadedAt%20desc`);
    if (!response.ok) return errorResponse("provider_error", "Could not load Drive files.", 502);
    const body = await response.json() as { documents?: Array<{ fields?: Record<string, { stringValue?: string }> }> };
    const files = (body.documents ?? []).map(({ fields }) => ({
      id: fields?.id?.stringValue ?? "",
      name: fields?.name?.stringValue ?? "",
      mimeType: fields?.mimeType?.stringValue ?? "",
      webViewLink: fields?.webViewLink?.stringValue ?? "",
      size: fields?.size?.stringValue,
      uploadedAt: fields?.uploadedAt?.stringValue ?? "",
      projectId: fields?.projectId?.stringValue,
      kind: fields?.kind?.stringValue ?? "general"
    }));
    const projectId = url.searchParams.get("projectId");
    return jsonResponse(projectId ? files.filter((file) => file.projectId === projectId) : files);
  }

  if (request.method !== "POST") return errorResponse("method_not_allowed", "Use GET or POST for Google Drive files.", 405);
  const parsed = driveFileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("validation_error", "Check the Google Drive file details and try again.", 400);
  const uploadedAt = new Date().toISOString();
  const stringFields = Object.fromEntries(
    Object.entries(parsed.data)
      .filter((entry): entry is [string, string] => typeof entry[1] === "string")
      .map(([key, value]) => [key, { stringValue: value }])
  );
  const response = await firestore(env, `${filesUrl(env, context.workspaceId)}/${encodeURIComponent(parsed.data.id)}`, {
    method: "PATCH",
    body: JSON.stringify({ fields: {
      ...stringFields,
      uploadedAt: { stringValue: uploadedAt }
    } })
  });
  if (!response.ok) return errorResponse("provider_error", "Could not save the Drive file record.", 502);
  return jsonResponse({ ...parsed.data, uploadedAt }, { status: 201 });
}
