import { firebaseAuth } from "./firebase";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "https://apifreelancer.centralee.com";

export class AdminApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function adminApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await firebaseAuth.currentUser?.getIdToken();
  if (!token) throw new AdminApiError("Administrator authentication is required.", 401);
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      ...init.headers
    }
  });
  const body = await response.json().catch(() => null) as { data?: T; error?: { message?: string } } | null;
  if (!response.ok) throw new AdminApiError(body?.error?.message ?? `Request failed (${response.status})`, response.status);
  return body?.data as T;
}
