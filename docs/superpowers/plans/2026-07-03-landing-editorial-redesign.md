# Landing Editorial Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the Centralee landing page into a light, sharp, premium editorial surface and replace the static privacy, terms, and security pages with long-form corporate copy under a software-only facilitation model.

**Architecture:** Keep the existing `apps/landing` structure and SEO generation flow intact. Replace the visual system at the token and section-component level, then rewrite the static legal HTML pages in place so routing and SEO metadata remain untouched.

**Tech Stack:** React 18, Vite, Tailwind CSS, framer-motion, static HTML in `public/`

---

### Task 1: Reset the design system

**Files:**
- Modify: `apps/landing/tailwind.config.ts`
- Modify: `apps/landing/src/styles/global.css`

- [ ] Change color tokens, font stacks, and utility styling to the editorial paper-and-ink system.
- [ ] Remove gradient/glow-oriented utilities and keep only restrained border, texture, and motion primitives.

### Task 2: Rebuild the landing shell

**Files:**
- Modify: `apps/landing/src/components/layout/Header.tsx`
- Modify: `apps/landing/src/components/layout/Footer.tsx`
- Modify: `apps/landing/src/App.tsx`

- [ ] Tighten the header, simplify navigation emphasis, and make CTA styling match the new system.
- [ ] Reframe the footer around product positioning plus legal/support access without touching SEO-linked routes.
- [ ] Keep the section order compatible with existing homepage content and internal anchors.

### Task 3: Rebuild the content sections

**Files:**
- Modify: `apps/landing/src/components/ui/SectionIntro.tsx`
- Modify: `apps/landing/src/components/sections/Hero.tsx`
- Modify: `apps/landing/src/components/sections/Problem.tsx`
- Modify: `apps/landing/src/components/sections/Features.tsx`
- Modify: `apps/landing/src/components/sections/Workflow.tsx`
- Modify: `apps/landing/src/components/sections/SearchCluster.tsx`
- Modify: `apps/landing/src/components/sections/FAQ.tsx`

- [ ] Replace SaaS-template layouts with distinct editorial compositions.
- [ ] Keep one restrained accent color and remove gradients, glow fields, glass cards, and oversized rounding.
- [ ] Align copy to the approved message: all-in-one freelance operations with less operational drag.

### Task 4: Replace legal pages in place

**Files:**
- Modify: `apps/landing/public/privacy/index.html`
- Modify: `apps/landing/public/terms/index.html`
- Modify: `apps/landing/public/security/index.html`

- [ ] Preserve existing canonical/meta/SEO wiring.
- [ ] Replace thin SEO placeholder content with long-form corporate text.
- [ ] Use a software-only facilitation stance with strong disclaimers around user conduct, fraud, disputes, payments, and counterparty risk.

### Task 5: Verify within environment limits

**Files:**
- Review only

- [ ] Check changed files for broken anchors, obvious class-name mistakes, and route regressions.
- [ ] Attempt build or typecheck only if runtime tooling exists.
- [ ] Report that `node`/`npm` are unavailable in this shell if full verification cannot run.
