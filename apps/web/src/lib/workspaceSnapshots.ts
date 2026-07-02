import { getIdbItem, setIdbItem, clearIdbItems } from "./idbStorage";

const STORAGE_PREFIX = "centralee.workspace.snapshots.";
const MAX_SNAPSHOT_AGE_MS = 1000 * 60 * 60 * 24;

type ParseResult<T> = { success: true; data: T } | { success: false };
type Validator<T> = {
  safeParse: (input: unknown) => ParseResult<T>;
};

const memorySnapshotCache = new Map<string, { cachedAt: number; data: unknown }>();

function storageKey(scope: string, name: string) {
  return `${STORAGE_PREFIX}${encodeURIComponent(scope)}:${name}`;
}

export function loadWorkspaceSnapshot<T>(scope: string | null | undefined, name: string, validator: Validator<T>): T | null {
  if (!scope || typeof window === "undefined") {
    return null;
  }

  const key = storageKey(scope, name);

  // 1. Fast in-memory lookup (0ms)
  const mem = memorySnapshotCache.get(key);
  if (mem && Date.now() - mem.cachedAt <= MAX_SNAPSHOT_AGE_MS) {
    const result = validator.safeParse(mem.data);
    if (result.success) {
      return result.data;
    }
  }

  // 2. Synchronous localStorage lookup
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as { cachedAt?: unknown; data?: unknown };

      if (typeof parsed.cachedAt === "number" && Date.now() - parsed.cachedAt <= MAX_SNAPSHOT_AGE_MS) {
        const result = validator.safeParse(parsed.data);
        if (result.success) {
          memorySnapshotCache.set(key, { cachedAt: parsed.cachedAt, data: parsed.data });
          return result.data;
        }
      }
    }
  } catch {
    // Fail gracefully
  }

  return null;
}

export async function loadWorkspaceSnapshotAsync<T>(
  scope: string | null | undefined,
  name: string,
  validator: Validator<T>
): Promise<T | null> {
  const syncLoaded = loadWorkspaceSnapshot(scope, name, validator);
  if (syncLoaded !== null) {
    return syncLoaded;
  }

  if (!scope || typeof window === "undefined") {
    return null;
  }

  const key = storageKey(scope, name);
  const idbData = await getIdbItem<{ cachedAt?: number; data?: unknown }>(key);

  if (idbData && typeof idbData.cachedAt === "number" && Date.now() - idbData.cachedAt <= MAX_SNAPSHOT_AGE_MS) {
    const result = validator.safeParse(idbData.data);
    if (result.success) {
      memorySnapshotCache.set(key, { cachedAt: idbData.cachedAt, data: idbData.data });
      return result.data;
    }
  }

  return null;
}

export function saveWorkspaceSnapshot(scope: string | null | undefined, name: string, data: unknown) {
  if (!scope || typeof window === "undefined") {
    return;
  }

  const key = storageKey(scope, name);
  const cachedAt = Date.now();

  memorySnapshotCache.set(key, { cachedAt, data });

  // Asynchronously store in IndexedDB
  void setIdbItem(key, { cachedAt, data });

  // Sync to localStorage
  try {
    window.localStorage.setItem(key, JSON.stringify({ cachedAt, data }));
  } catch {
    // Quota reached - IndexedDB will hold it safely
  }
}

export function clearWorkspaceSnapshots() {
  memorySnapshotCache.clear();
  void clearIdbItems();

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
    // Fail gracefully
  }
}
