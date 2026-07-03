import { firebaseAuth } from "./firebase";
import { triggerBackgroundSync } from "./syncWorkspaceData";
import { clearStoredSessionSnapshot } from "../auth/sessionSnapshot";
import { clearWorkspaceSnapshots } from "./workspaceSnapshots";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8787";

type ApiSuccess<T> = {
  data: T;
  requestId: string;
};

function isAuthError(status: number) {
  return status === 401 || status === 403;
}

async function getValidToken(providedToken?: string): Promise<string | undefined> {
  if (firebaseAuth.currentUser) {
    try {
      return await firebaseAuth.currentUser.getIdToken();
    } catch {
      return providedToken;
    }
  }
  return providedToken;
}

async function forceRefreshToken(): Promise<string | null> {
  if (firebaseAuth.currentUser) {
    try {
      return await firebaseAuth.currentUser.getIdToken(true);
    } catch {
      return null;
    }
  }
  return null;
}

function handleUnauthorizedCleanup() {
  clearStoredSessionSnapshot();
  clearWorkspaceSnapshots();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("centralee:unauthorized"));
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const body = (await response.json()) as ApiSuccess<T> | { error: { message: string }; requestId: string };

  if (!response.ok || "error" in body) {
    throw new Error("error" in body ? body.error.message : `API request failed with ${response.status}`);
  }

  return body.data;
}

export async function apiGet<T>(path: string, token?: string): Promise<T> {
  let activeToken = await getValidToken(token);
  let response = await fetch(`${apiBaseUrl}${path}`, {
    headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : undefined
  });

  if (isAuthError(response.status) && token) {
    const refreshedToken = await forceRefreshToken();
    if (refreshedToken) {
      activeToken = refreshedToken;
      response = await fetch(`${apiBaseUrl}${path}`, {
        headers: { Authorization: `Bearer ${activeToken}` }
      });
    }
    if (isAuthError(response.status)) {
      handleUnauthorizedCleanup();
    }
  }

  return parseResponse<T>(response);
}

export async function apiPost<T>(path: string, body: unknown, token?: string): Promise<T> {
  let activeToken = await getValidToken(token);
  let response = await fetch(`${apiBaseUrl}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {})
    },
    body: JSON.stringify(body)
  });

  if (isAuthError(response.status) && token) {
    const refreshedToken = await forceRefreshToken();
    if (refreshedToken) {
      activeToken = refreshedToken;
      response = await fetch(`${apiBaseUrl}${path}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify(body)
      });
    }
    if (isAuthError(response.status)) {
      handleUnauthorizedCleanup();
    }
  }

  const result = await parseResponse<T>(response);
  if (activeToken) {
    triggerBackgroundSync(activeToken);
  }
  return result;
}

export async function apiPatch<T>(path: string, body: unknown, token?: string): Promise<T> {
  let activeToken = await getValidToken(token);
  let response = await fetch(`${apiBaseUrl}${path}`, {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
      ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {})
    },
    body: JSON.stringify(body)
  });

  if (isAuthError(response.status) && token) {
    const refreshedToken = await forceRefreshToken();
    if (refreshedToken) {
      activeToken = refreshedToken;
      response = await fetch(`${apiBaseUrl}${path}`, {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify(body)
      });
    }
    if (isAuthError(response.status)) {
      handleUnauthorizedCleanup();
    }
  }

  const result = await parseResponse<T>(response);
  if (activeToken) {
    triggerBackgroundSync(activeToken);
  }
  return result;
}

export async function apiDelete<T>(path: string, token?: string): Promise<T> {
  let activeToken = await getValidToken(token);
  let response = await fetch(`${apiBaseUrl}${path}`, {
    method: "DELETE",
    headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : undefined
  });

  if (isAuthError(response.status) && token) {
    const refreshedToken = await forceRefreshToken();
    if (refreshedToken) {
      activeToken = refreshedToken;
      response = await fetch(`${apiBaseUrl}${path}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${activeToken}` }
      });
    }
    if (isAuthError(response.status)) {
      handleUnauthorizedCleanup();
    }
  }

  const result = await parseResponse<T>(response);
  if (activeToken) {
    triggerBackgroundSync(activeToken);
  }
  return result;
}
