import { describe, expect, it } from "vitest";
import {
  authEmailLinkRequestSchema,
  freelancerTypeSchema,
  isReservedUsername,
  normalizeUsername,
  usernameSchema
} from "../src/index";

describe("shared auth contracts", () => {
  it("accepts and rejects the fixed freelancer type list", () => {
    expect(freelancerTypeSchema.parse("web_developer")).toBe("web_developer");
    expect(freelancerTypeSchema.parse("backend_developer")).toBe("backend_developer");
    expect(freelancerTypeSchema.parse("video_editor")).toBe("video_editor");
    expect(() => freelancerTypeSchema.parse("custom_ai_wizard")).toThrow();
  });

  it("normalizes and validates public usernames", () => {
    expect(normalizeUsername(" Apoorv-Designs ")).toBe("apoorv-designs");
    expect(usernameSchema.parse("Apoorv-Designs")).toBe("apoorv-designs");
    expect(() => usernameSchema.parse("ap")).toThrow();
    expect(() => usernameSchema.parse("-apoorv")).toThrow();
    expect(() => usernameSchema.parse("apoorv_works")).toThrow();
  });

  it("detects reserved usernames", () => {
    expect(isReservedUsername("admin")).toBe(true);
    expect(isReservedUsername("support")).toBe(true);
    expect(isReservedUsername("apoorvdesigns")).toBe(false);
    expect(() => usernameSchema.parse("login")).toThrow();
  });

  it("validates auth email link requests", () => {
    expect(
      authEmailLinkRequestSchema.parse({
        email: "user@example.com",
        intent: "signup"
      })
    ).toEqual({
      email: "user@example.com",
      intent: "signup"
    });

    expect(() =>
      authEmailLinkRequestSchema.parse({
        email: "bad",
        intent: "signup"
      })
    ).toThrow();

    expect(() =>
      authEmailLinkRequestSchema.parse({
        email: "user@example.com",
        intent: "invite"
      })
    ).toThrow();
  });
});
