import { apiRouteGroups } from "@centralee/config";
import { routeAuthRequest } from "./auth/authRoutes";
import type { Env } from "./env";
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

  if (url.pathname === "/health") {
    return jsonResponse({ ok: true, service: "centralee-freelancer-api" });
  }

  if (url.pathname.startsWith("/v1/auth/")) {
    return routeAuthRequest(request, env);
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
}
