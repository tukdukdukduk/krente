import { apiRouteGroups } from "@centralee/config";
import { routeAuthRequest } from "./auth/authRoutes";
import type { Env } from "./env";
import { routeGrowthRequest, routePublicGrowthRequest } from "./growth/growthRoutes";
import { corsHeaders, errorResponse, jsonResponse } from "./responses";
import { readIdempotentResponse, saveIdempotentResponse } from "./idempotencyStore";
import { routeBillingRequest, routePublicBillingRequest } from "./billing/billingRoutes";
import { routeAutomationSettingsRequest } from "./billing/automationSettingsRoutes";
import { routeAdminRequest } from "./admin/adminRoutes";
import { routeWordPressIntegrationRequest, routePublicWordPressLeadRequest } from "./integrations/wordpress";
import { routeGoogleDriveRequest } from "./integrations/googleDrive";
import { routeCommunityRequest } from "./community/communityRoutes";
import { routeTeamRequest } from "./team/teamRoutes";

function isKnownRouteGroup(pathname: string) {
  return apiRouteGroups.some((routeGroup) => pathname === routeGroup || pathname.startsWith(`${routeGroup}/`));
}

const pendingMutations = new Map<string, Promise<Response>>();
const completedMutations = new Map<string, { response: Response; expiresAt: number }>();
const IDEMPOTENCY_WINDOW_MS = 5 * 60 * 1000;

function idempotencyScope(request: Request) {
  const requestKey = request.headers.get("x-idempotency-key")?.trim();
  if (!requestKey || request.method === "GET" || request.method === "OPTIONS") return null;
  return `${request.method}:${new URL(request.url).pathname}:${requestKey}`;
}

async function routeRequestOnce(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders
    });
  }

  try {
    if (url.pathname === "/health") {
      return jsonResponse({ ok: true, service: "centralee-freelancer-api" });
    }

    if (url.pathname.startsWith("/v1/auth/")) {
      return await routeAuthRequest(request, env);
    }

    if (url.pathname === "/v1/public/integrations/wordpress/leads") {
      return await routePublicWordPressLeadRequest(request, env);
    }

    if (url.pathname === "/v1/integrations/wordpress") {
      return await routeWordPressIntegrationRequest(request, env);
    }

    if (url.pathname === "/v1/integrations/google-drive/files" || url.pathname === "/v1/integrations/google-drive/folder") {
      return await routeGoogleDriveRequest(request, env);
    }

    if (url.pathname.startsWith("/v1/admin/")) {
      return await routeAdminRequest(request, env);
    }

    if (url.pathname.startsWith("/api/team")) {
      return await routeTeamRequest(request, env);
    }

    if (url.pathname === "/v1/community" || url.pathname.startsWith("/v1/community/")) {

      return await routeCommunityRequest(request, env);
    }

    if (url.pathname.startsWith("/v1/billing/")) {
      return await routeBillingRequest(request, env);
    }

    if (url.pathname === "/v1/uploads/imagekit-signature") {
      return await routeAuthRequest(request, env);
    }

    if (url.pathname === "/v1/public/billing/founder-availability" || url.pathname === "/v1/public/billing/pricing-context") {
      return await routePublicBillingRequest(request, env);
    }

    if (
      url.pathname.startsWith("/v1/public/projects/") ||
      url.pathname.startsWith("/v1/public/contracts/") ||
      url.pathname.startsWith("/v1/public/proposals/") ||
      url.pathname.startsWith("/v1/public/feedback/") ||
      url.pathname.startsWith("/v1/public/feedback-forms/")
    ) {
      return await routePublicGrowthRequest(request, env);
    }

    if (
      url.pathname === "/v1/projects" ||
      url.pathname.startsWith("/v1/projects/") ||
      url.pathname === "/v1/dashboard" ||
      url.pathname.startsWith("/v1/dashboard/") ||
      url.pathname === "/v1/invoices" ||
      url.pathname.startsWith("/v1/invoices/") ||
      url.pathname === "/v1/contracts" ||
      url.pathname.startsWith("/v1/contracts/") ||
      url.pathname === "/v1/money" ||
      url.pathname.startsWith("/v1/money/") ||
      url.pathname === "/v1/crm" ||
      url.pathname.startsWith("/v1/crm/") ||
      url.pathname === "/v1/proposals" ||
      url.pathname.startsWith("/v1/proposals/") ||
      url.pathname === "/v1/clients" ||
      url.pathname.startsWith("/v1/clients/") ||
      url.pathname === "/v1/feedback" ||
      url.pathname.startsWith("/v1/feedback/") ||
      url.pathname === "/v1/settings" ||
      url.pathname === "/v1/settings/automation" ||
      url.pathname === "/v1/meetings" ||
      url.pathname.startsWith("/v1/meetings/") ||
      url.pathname === "/v1/notifications" ||
      url.pathname.startsWith("/v1/notifications/") ||
      url.pathname === "/v1/lead-sources" ||
      url.pathname.startsWith("/v1/lead-sources/") ||
      url.pathname === "/v1/leads" ||
      url.pathname.startsWith("/v1/leads/") ||
      url.pathname === "/v1/pipeline" ||
      url.pathname.startsWith("/v1/pipeline/")
    ) {
      if (url.pathname === "/v1/settings/automation") {
        return await routeAutomationSettingsRequest(request, env);
      }
      return await routeGrowthRequest(request, env);
    }

    if (isKnownRouteGroup(url.pathname)) {
      return errorResponse(
        "not_implemented",
        "This API route group is reserved by the scaffold and has not been implemented yet.",
        501,
        { path: url.pathname }
      );
    }

    return errorResponse("not_found", "API route not found.", 404, { path: url.pathname });
  } catch (err) {
    console.error("[router] unhandled error:", err instanceof Error ? err.message : err);
    return errorResponse("internal_error", "An unexpected error occurred.", 500);
  }
}

export async function routeRequest(request: Request, env: Env, context?: Pick<ExecutionContext, "waitUntil">): Promise<Response> {
  const scope = idempotencyScope(request);
  if (!scope) return routeRequestOnce(request, env);

  const completed = completedMutations.get(scope);
  if (completed && completed.expiresAt > Date.now()) return completed.response.clone();
  if (completed) completedMutations.delete(scope);

  const pending = pendingMutations.get(scope);
  if (pending) return (await pending).clone();

  if (request.headers.get("x-idempotency-replay") === "1") {
    const persisted = await readIdempotentResponse(env, scope).catch(() => null);
    if (persisted) return persisted;
  }

  const next = routeRequestOnce(request, env).then(async (response) => {
    if (response.ok) {
      completedMutations.set(scope, {
        response: response.clone(),
        expiresAt: Date.now() + IDEMPOTENCY_WINDOW_MS
      });
      if (completedMutations.size > 500) {
        const oldestKey = completedMutations.keys().next().value as string | undefined;
        if (oldestKey) completedMutations.delete(oldestKey);
      }
      const persist = saveIdempotentResponse(env, scope, response.clone()).catch((error) => {
        console.error("[idempotency] save failed:", error instanceof Error ? error.message : error);
      });
      if (context) context.waitUntil(persist);
      else await persist;
    }
    return response;
  }).finally(() => pendingMutations.delete(scope));

  pendingMutations.set(scope, next);
  return (await next).clone();
}
