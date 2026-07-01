# Marketing Landing Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a public `centralee.com` landing page that covers the full freelancer product surface and sends signup/login traffic to `app.centralee.com`.

**Status:** Implemented and verified on July 1, 2026. Commands were run with `/home/primal/.local/node/bin/node` because `npm` was not available on PATH in this shell.

**Architecture:** Keep the authenticated app router intact for `app.centralee.com`. Add a small host helper so the React entry can render the public marketing page on `centralee.com` and the existing authenticated app on all other hosts. Implement the landing page as one self-contained public page using the generated hero bitmap in `apps/web/public/landing-hero.png`.

**Tech Stack:** React 18, React Router, Vite, TypeScript, Tailwind CSS, Vitest, Testing Library.

---

### Task 1: Host Split And Landing Page Tests

**Files:**
- Create: `apps/web/tests/marketing-landing.test.tsx`

- [x] **Step 1: Write the failing tests**

```tsx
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
    expect(screen.getByRole("link", { name: /^login$/i })).toHaveAttribute(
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
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });
});
```

- [x] **Step 2: Run the tests to verify RED**

Run: `npm run test -w @centralee/web -- marketing-landing.test.tsx`

Expected: FAIL because `MarketingLandingPage` and `hostMode` do not exist yet.

### Task 2: Public Landing Page Component

**Files:**
- Create: `apps/web/src/pages/MarketingLandingPage.tsx`
- Use: `apps/web/public/landing-hero.png`

- [x] **Step 1: Implement the page**

Create a self-contained React page that:

- Uses top-level constants for app links and feature content
- Shows header, hero, problem, operating-system workflow, full feature grid, client-facing section, trust/process, trial CTA, FAQ, final CTA, and footer
- Uses the hero image at `/landing-hero.png`
- Keeps visible copy ASCII-only and avoids inflated product claims
- Includes all labels required by the test
- Includes `Proposals` because the current route config exposes `/proposals`

- [x] **Step 2: Run the landing tests to verify GREEN**

Run: `npm run test -w @centralee/web -- marketing-landing.test.tsx`

Expected: PASS.

### Task 3: Host-Aware App Entry

**Files:**
- Create: `apps/web/src/routes/hostMode.ts`
- Modify: `apps/web/src/app/App.tsx`

- [x] **Step 1: Implement host helper**

```ts
const marketingHostnames = new Set(["centralee.com", "www.centralee.com"]);

export function isMarketingHostname(hostname: string) {
  return marketingHostnames.has(hostname.toLowerCase());
}
```

- [x] **Step 2: Render the public page on marketing hosts**

Modify `App` so marketing hosts render a lightweight public router with
`MarketingLandingPage`, while app hosts keep the existing `QueryClientProvider`,
`AuthProvider`, and authenticated router.

- [x] **Step 3: Run existing route tests**

Run: `npm run test -w @centralee/web -- routes.test.tsx marketing-landing.test.tsx`

Expected: PASS.

### Task 4: Verification

**Files:**
- Modify only if verification exposes a real issue.

- [x] **Step 1: Run the web test suite**

Run: `npm run test -w @centralee/web`

Expected: PASS.

- [x] **Step 2: Run typecheck**

Run: `npm run typecheck -w @centralee/web`

Expected: PASS.

- [x] **Step 3: Build**

Run: `npm run build -w @centralee/web`

Expected: PASS and Vite emits a production build.

- [ ] **Step 4: Commit implementation if requested**

```bash
git add apps/web/public/landing-hero.png apps/web/src/pages/MarketingLandingPage.tsx apps/web/src/routes/hostMode.ts apps/web/src/app/App.tsx apps/web/tests/marketing-landing.test.tsx docs/superpowers/plans/2026-07-01-marketing-landing-page.md
git commit -m "feat: add public marketing landing page"
```
