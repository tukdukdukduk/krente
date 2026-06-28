import {
  createSourceSpendPlanSchema,
  updateSourceSpendPlanSchema,
  createLeadSchema,
  createLeadSourceSchema,
  updateLeadSchema,
  updateLeadSourceSchema,
  updatePipelineLeadSchema,
  type CreateSourceSpendPlan,
  type CreateLead,
  type CreateLeadSource,
  type Lead,
  type LeadSource,
  type SourceSpendPlan,
  type SourceSpendSummary,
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

export type GrowthStore = {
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
};

type GrowthRouteDependencies = {
  verifyFirebaseToken?: typeof defaultVerifyFirebaseToken;
  authStore?: Pick<AuthStore, "getProfile">;
  store?: GrowthStore;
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

export async function routeGrowthRequest(
  request: Request,
  env: Env,
  dependencies: GrowthRouteDependencies = {}
): Promise<Response> {
  const url = new URL(request.url);
  const verifyFirebaseToken = dependencies.verifyFirebaseToken ?? defaultVerifyFirebaseToken;
  const authStore = dependencies.authStore ?? createFirestoreAuthStore(env);
  const store = dependencies.store ?? createFirestoreGrowthStore(env);
  const context = await workspaceContext(request, env, verifyFirebaseToken, authStore);

  if (isResponse(context)) {
    return context;
  }

  const { user, workspaceId } = context;
  const parts = pathParts(url.pathname);

  try {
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
