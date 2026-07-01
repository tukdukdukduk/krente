import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MarketingLandingPage } from "../src/pages/MarketingLandingPage";
import { isMarketingHostname } from "../src/routes/hostMode";

describe("marketing host detection", () => {
  it("uses the marketing page only for the public domain", () => {
    expect(isMarketingHostname("centralee.com")).toBe(true);
    expect(isMarketingHostname("www.centralee.com")).toBe(true);
    expect(isMarketingHostname("app.centralee.com")).toBe(false);
    expect(isMarketingHostname("localhost")).toBe(false);
  });
});

describe("marketing landing page", () => {
  it("routes signup and login traffic to the app subdomain", () => {
    render(<MarketingLandingPage />);

    expect(screen.getAllByRole("link", { name: /start your 14-day free trial/i })[0]).toHaveAttribute(
      "href",
      "https://app.centralee.com/signup"
    );
    expect(screen.getAllByRole("link", { name: /^login$/i })[0]).toHaveAttribute(
      "href",
      "https://app.centralee.com/login"
    );
    expect(screen.getByRole("link", { name: /^open app$/i })).toHaveAttribute(
      "href",
      "https://app.centralee.com/"
    );
  });

  it("covers the full product surface", () => {
    render(<MarketingLandingPage />);

    for (const label of [
      "Dashboard",
      "Leads",
      "Pipeline",
      "CRM",
      "Clients",
      "Projects",
      "Invoices",
      "Proposals",
      "Contracts",
      "Payments",
      "Settings",
      "Project portal",
      "Meeting booking",
      "Onboarding"
    ]) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
  });
});
