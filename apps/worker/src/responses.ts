export type ApiErrorCode =
  | "not_found"
  | "method_not_allowed"
  | "missing_authorization"
  | "invalid_authorization"
  | "forbidden"
  | "validation_error"
  | "username_unavailable"
  | "provider_error"
  | "internal_error"
  | "not_implemented"
  | "entitlement_required"
  | "quota_exceeded";

export function createRequestId() {
  return `req_${crypto.randomUUID()}`;
}

export const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
  "access-control-allow-headers": "Authorization, Content-Type, X-Idempotency-Key, X-Idempotency-Replay",
  "access-control-max-age": "86400"
};

export function jsonResponse<T>(data: T, init: ResponseInit = {}) {
  const requestId = createRequestId();

  return Response.json(
    { data, requestId },
    {
      ...init,
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store",
        ...corsHeaders,
        ...init.headers
      }
    }
  );
}

export function errorResponse(code: ApiErrorCode, message: string, status: number, details?: Record<string, unknown>) {
  const requestId = createRequestId();

  return Response.json(
    {
      error: {
        code,
        message,
        ...(details ? { details } : {})
      },
      requestId
    },
    {
      status,
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store",
        ...corsHeaders
      }
    }
  );
}

/** Returns a machine-readable entitlement_required error (403). */
export function entitlementErrorResponse(
  feature: string,
  featureLabel: string,
  currentPlan: string,
  requiredPlans: string[],
  upgradePath = "/settings/account?section=billing"
) {
  return errorResponse(
    "entitlement_required",
    `${featureLabel} is available on ${requiredPlans.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(", ")} plan${requiredPlans.length !== 1 ? "s" : ""}.`,
    403,
    { feature, currentPlan, requiredPlans, upgradePath: `${upgradePath}&feature=${feature}` }
  );
}

/** Returns a machine-readable quota_exceeded error (403). */
export function quotaErrorResponse(
  resource: string,
  resourceLabel: string,
  currentPlan: string,
  used: number,
  limit: number,
  resetsAt: string | null,
  upgradePath = "/settings/account?section=billing"
) {
  const month = resetsAt ? new Date(resetsAt).toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }) : "this period";
  return errorResponse(
    "quota_exceeded",
    `This workspace has used all ${limit} ${resourceLabel} for ${month}.`,
    403,
    { resource, currentPlan, used, limit, resetsAt, upgradePath: `${upgradePath}&resource=${resource}` }
  );
}
