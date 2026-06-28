export type ApiErrorCode =
  | "not_found"
  | "method_not_allowed"
  | "missing_authorization"
  | "invalid_authorization"
  | "validation_error"
  | "username_unavailable"
  | "provider_error"
  | "not_implemented";

export function createRequestId() {
  return `req_${crypto.randomUUID()}`;
}

export function jsonResponse<T>(data: T, init: ResponseInit = {}) {
  const requestId = createRequestId();

  return Response.json(
    { data, requestId },
    {
      ...init,
      headers: {
        "content-type": "application/json",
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
        "content-type": "application/json"
      }
    }
  );
}
