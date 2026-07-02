import { triggerBackgroundSync } from "./syncWorkspaceData";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8787";

type ApiSuccess<T> = {
  data: T;
  requestId: string;
};

async function parseResponse<T>(response: Response): Promise<T> {
  const body = (await response.json()) as ApiSuccess<T> | { error: { message: string }; requestId: string };

  if (!response.ok || "error" in body) {
    throw new Error("error" in body ? body.error.message : `API request failed with ${response.status}`);
  }

  return body.data;
}

export async function apiGet<T>(path: string, token?: string): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined
  });

  return parseResponse<T>(response);
}

export async function apiPost<T>(path: string, body: unknown, token?: string): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify(body)
  });

  const result = await parseResponse<T>(response);
  if (token) {
    triggerBackgroundSync(token);
  }
  return result;
}

export async function apiPatch<T>(path: string, body: unknown, token?: string): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify(body)
  });

  const result = await parseResponse<T>(response);
  if (token) {
    triggerBackgroundSync(token);
  }
  return result;
}

export async function apiDelete<T>(path: string, token?: string): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: "DELETE",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined
  });

  const result = await parseResponse<T>(response);
  if (token) {
    triggerBackgroundSync(token);
  }
  return result;
}
