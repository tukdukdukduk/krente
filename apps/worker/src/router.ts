import { apiRouteGroups } from "@centralee/config";
import { errorResponse, jsonResponse } from "./responses";

function hasBearerToken(request: Request) {
  return request.headers.get("authorization")?.startsWith("Bearer ") ?? false;
}

function isKnownRouteGroup(pathname: string) {
  return apiRouteGroups.some((routeGroup) => pathname === routeGroup || pathname.startsWith(`${routeGroup}/`));
}

export async function routeRequest(request: Request): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname === "/health") {
    return jsonResponse({ ok: true, service: "centralee-freelancer-api" });
  }

  if (url.pathname === "/v1/auth/session") {
    if (request.method !== "GET") {
      return errorResponse("method_not_allowed", "Use GET for session lookup.", 405);
    }

    if (!hasBearerToken(request)) {
      return errorResponse("missing_authorization", "Missing Authorization bearer token.", 401);
    }

    return jsonResponse({
      authenticated: true,
      firebaseVerification: "pending"
    });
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
