import { beforeEach, describe, expect, it } from "vitest";
import {
  clearStoredSessionSnapshot,
  loadStoredSessionSnapshot,
  saveStoredSessionSnapshot
} from "../src/auth/sessionSnapshot";

describe("sessionSnapshot", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("persists and restores a fresh snapshot", () => {
    saveStoredSessionSnapshot({
      token: "firebase-token",
      session: {
        authenticated: true,
        nextRoute: "/dashboard",
        profile: { onboardingStatus: "complete", username: "apoorvdesigns" },
        user: { uid: "uid_123", emailVerified: true },
        workspace: { id: "apoorvdesigns", slug: "apoorvdesigns" }
      },
      cachedAt: Date.now()
    });

    expect(loadStoredSessionSnapshot()).toMatchObject({
      token: "firebase-token",
      session: {
        authenticated: true,
        nextRoute: "/dashboard"
      }
    });
  });

  it("drops stale snapshots", () => {
    saveStoredSessionSnapshot({
      token: "firebase-token",
      session: {
        authenticated: true,
        nextRoute: "/dashboard",
        profile: { onboardingStatus: "complete", username: "apoorvdesigns" },
        user: { uid: "uid_123", emailVerified: true },
        workspace: { id: "apoorvdesigns", slug: "apoorvdesigns" }
      },
      cachedAt: Date.now() - 1000 * 60 * 60
    });

    expect(loadStoredSessionSnapshot()).toBeNull();
  });

  it("clears the stored snapshot", () => {
    saveStoredSessionSnapshot({
      token: "firebase-token",
      session: {
        authenticated: true,
        nextRoute: "/dashboard",
        profile: { onboardingStatus: "complete", username: "apoorvdesigns" },
        user: { uid: "uid_123", emailVerified: true },
        workspace: { id: "apoorvdesigns", slug: "apoorvdesigns" }
      },
      cachedAt: Date.now()
    });

    clearStoredSessionSnapshot();

    expect(loadStoredSessionSnapshot()).toBeNull();
  });
});
