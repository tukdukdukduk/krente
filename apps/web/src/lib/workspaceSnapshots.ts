const STORAGE_PREFIX = "centralee.workspace.snapshots.";
const MAX_SNAPSHOT_AGE_MS = 1000 * 60 * 60 * 24;

type ParseResult<T> = { success: true; data: T } | { success: false };
type Validator<T> = {
  safeParse: (input: unknown) => ParseResult<T>;
};

function storageKey(scope: string, name: string) {
  return `${STORAGE_PREFIX}${encodeURIComponent(scope)}:${name}`;
}

export function loadWorkspaceSnapshot<T>(scope: string | null | undefined, name: string, validator: Validator<T>) {
  if (!scope || typeof window === "undefined") {
    return null;
  }

  const key = storageKey(scope, name);

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as { cachedAt?: unknown; data?: unknown };

    if (typeof parsed.cachedAt !== "number" || Date.now() - parsed.cachedAt > MAX_SNAPSHOT_AGE_MS) {
      window.localStorage.removeItem(key);
      return null;
    }

    const result = validator.safeParse(parsed.data);
    if (!result.success) {
      window.localStorage.removeItem(key);
      return null;
    }

    return result.data;
  } catch {
    window.localStorage.removeItem(key);
    return null;
  }
}

export function saveWorkspaceSnapshot(scope: string | null | undefined, name: string, data: unknown) {
  if (!scope || typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(
      storageKey(scope, name),
      JSON.stringify({
        cachedAt: Date.now(),
        data
      })
    );
  } catch {
    // Storage can be disabled or full; freshness still comes from the API.
  }
}

export function clearWorkspaceSnapshots() {
  if (typeof window === "undefined") {
    return;
  }

  try {
    for (let index = window.localStorage.length - 1; index >= 0; index -= 1) {
      const key = window.localStorage.key(index);
      if (key?.startsWith(STORAGE_PREFIX)) {
        window.localStorage.removeItem(key);
      }
    }
  } catch {
    // Best-effort privacy cleanup only.
  }
}
