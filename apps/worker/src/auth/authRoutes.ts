import { authEmailLinkRequestSchema } from "@centralee/shared";
import type { Env } from "../env";
import { errorResponse, jsonResponse } from "../responses";

function hasBearerAuthorization(request: Request) {
  const authorization = request.headers.get("authorization");
  return /^Bearer\s+\S+/.test(authorization ?? "");
}

export async function routeAuthRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname === "/v1/auth/email-link") {
    if (request.method !== "POST") {
      return errorResponse("method_not_allowed", "Use POST for auth email links.", 405);
    }

    const body = await request.json().catch(() => null);
    const parsed = authEmailLinkRequestSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("validation_error", "Enter a valid email address.", 400);
    }

    return jsonResponse({ sent: true, provider: "brevo", from: env.AUTH_EMAIL_FROM });
  }

  if (url.pathname === "/v1/auth/session") {
    if (request.method !== "GET") {
      return errorResponse("method_not_allowed", "Use GET for session lookup.", 405);
    }

    const authorization = request.headers.get("authorization");
    if (!authorization) {
      return errorResponse("missing_authorization", "Missing Authorization bearer token.", 401);
    }

    if (!hasBearerAuthorization(request)) {
      return errorResponse("invalid_authorization", "Invalid Authorization bearer token.", 401);
    }

    return jsonResponse({
      authenticated: true,
      firebaseVerification: "pending"
    });
  }

  return errorResponse("not_found", "Auth route not found.", 404, { path: url.pathname });
}
