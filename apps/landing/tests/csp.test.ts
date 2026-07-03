import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("landing HTML CSP", () => {
  it("does not depend on blocked third-party font or analytics origins", () => {
    const html = fs.readFileSync(path.resolve(__dirname, "../index.html"), "utf8");

    expect(html).not.toContain("fonts.googleapis.com");
    expect(html).not.toContain("fonts.gstatic.com");
    expect(html).not.toContain("static.cloudflareinsights.com");
  });
});
