import { authSessionSchema, type AuthSession } from "@centralee/shared";

const STORAGE_KEY = "centralee.auth.session";
const MAX_SNAPSHOT_AGE_MS = 1000 * 60 * 15;

export type StoredSessionSnapshot = {
  token: string;
  session: AuthSession;
  cachedAt: number;
};

function isExpired(cachedAt: number) {
  return Date.now() - cachedAt > MAX_SNAPSHOT_AGE_MS;
}

export function loadStoredSessionSnapshot(): StoredSessionSnapshot | null {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as StoredSessionSnapshot;

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      typeof parsed.token !== "string" ||
      typeof parsed.cachedAt !== "number" ||
      !authSessionSchema.safeParse(parsed.session).success ||
      isExpired(parsed.cachedAt)
    ) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }

    return parsed;
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function saveStoredSessionSnapshot(snapshot: StoredSessionSnapshot) {
  if (typeof window === "undefined") {
    return;
  }

  if (!authSessionSchema.safeParse(snapshot.session).success) {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
}

export function clearStoredSessionSnapshot() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(STORAGE_KEY);
}
