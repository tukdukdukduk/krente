import { apiRouteGroups } from "@centralee/config";
import { routeAuthRequest } from "./auth/authRoutes";
import type { Env } from "./env";
import { routeGrowthRequest, routePublicGrowthRequest } from "./growth/growthRoutes";
import { corsHeaders, errorResponse, jsonResponse } from "./responses";

function isKnownRouteGroup(pathname: string) {
  return apiRouteGroups.some((routeGroup) => pathname === routeGroup || pathname.startsWith(`${routeGroup}/`));
}

export async function routeRequest(request: Request, env: Env): Promise<Response> {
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

    if (url.pathname === "/debug/firestore-ping") {
      try {
        const { getGoogleAccessToken } = await import("./auth/googleAccessToken");
        const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
        const base = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;

        // Test read
        const readRes = await fetch(`${base}/users/ping-test`, { headers: { authorization: `Bearer ${token}` } });

        // Test write (commit)
        const commitRes = await fetch(`${base}:commit`, {
          method: "POST",
          headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
          body: JSON.stringify({
            writes: [{
              update: { name: `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/debug/ping`, fields: { ok: { booleanValue: true } } }
            }]
          })
        });
        const commitBody = await commitRes.text();

        return jsonResponse({
          googleToken: token.slice(0, 20) + "...",
          readStatus: readRes.status,
          writeStatus: commitRes.status,
          writeBody: commitBody.slice(0, 600)
        });
      } catch (debugErr) {
        return jsonResponse({ error: debugErr instanceof Error ? debugErr.message : String(debugErr) });
      }
    }

    if (url.pathname.startsWith("/v1/auth/")) {
      return routeAuthRequest(request, env);
    }

    if (
      url.pathname.startsWith("/v1/public/projects/") ||
      url.pathname.startsWith("/v1/public/contracts/") ||
      url.pathname.startsWith("/v1/public/proposals/")
    ) {
      return routePublicGrowthRequest(request, env);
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
      url.pathname === "/v1/settings" ||
      url.pathname.startsWith("/v1/settings/") ||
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
      return routeGrowthRequest(request, env);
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
    return errorResponse("not_found", "An unexpected error occurred.", 500);
  }
}
