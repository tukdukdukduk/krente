/**
 * Session activity tracker.
 *
 * Tracks the last time the user was active in the app. If they haven't
 * been active for more than INACTIVITY_LIMIT_MS (10 days), the app
 * signs them out automatically.
 *
 * - `touchActivity()` — call on any meaningful interaction (login, navigation, etc.)
 * - `isSessionExpired()` — returns true if inactive for > 10 days
 * - `clearActivity()` — call on logout to clean up
 * - `startActivityTracking()` — attaches document-level listeners to keep the
 *   timestamp fresh on real user interactions (clicks, keypresses, scroll, etc.)
 */

const STORAGE_KEY = "centralee_last_active";
const INACTIVITY_LIMIT_MS = 10 * 24 * 60 * 60 * 1000; // 10 days in ms

export function touchActivity() {
  try {
    localStorage.setItem(STORAGE_KEY, Date.now().toString());
  } catch {
    // localStorage may be unavailable in some contexts — silently ignore
  }
}

export function isSessionExpired(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false; // no timestamp = new session, don't force logout

    const lastActive = parseInt(raw, 10);
    if (isNaN(lastActive)) return false;

    return Date.now() - lastActive > INACTIVITY_LIMIT_MS;
  } catch {
    return false;
  }
}

export function clearActivity() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

// Throttle updates to once per minute to avoid hammering localStorage
let throttleTimer: ReturnType<typeof setTimeout> | null = null;

function throttledTouch() {
  if (throttleTimer) return;
  touchActivity();
  throttleTimer = setTimeout(() => { throttleTimer = null; }, 60_000);
}

const TRACKED_EVENTS = ["click", "keydown", "scroll", "touchstart", "mousemove"] as const;

/**
 * Attach passive document-level listeners to keep the activity timestamp
 * fresh. Returns a cleanup function to remove the listeners.
 */
export function startActivityTracking(): () => void {
  TRACKED_EVENTS.forEach((event) => {
    document.addEventListener(event, throttledTouch, { passive: true });
  });

  return () => {
    TRACKED_EVENTS.forEach((event) => {
      document.removeEventListener(event, throttledTouch);
    });
    if (throttleTimer) {
      clearTimeout(throttleTimer);
      throttleTimer = null;
    }
  };
}
