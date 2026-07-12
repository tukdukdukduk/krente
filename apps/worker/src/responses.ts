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
  | "not_implemented";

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
