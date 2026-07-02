import type { AppRoutePath } from "@centralee/config";

const STORAGE_KEY = "centralee.page-tours";

type TourStore = Record<string, Partial<Record<AppRoutePath, true>>>;

function readStore(): TourStore {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {};
    }

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return {};
    }

    return parsed as TourStore;
  } catch {
    return {};
  }
}

function writeStore(store: TourStore) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function hasSeenPageTour(userId: string, route: AppRoutePath) {
  return Boolean(readStore()[userId]?.[route]);
}

export function markPageTourSeen(userId: string, route: AppRoutePath) {
  const store = readStore();
  store[userId] = {
    ...(store[userId] ?? {}),
    [route]: true
  };
  writeStore(store);
}
