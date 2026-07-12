# Centralee Design System

This is the source of truth for Centralee's product design and user experience.
Use it when designing app screens, public client links, marketing pages, emails,
PDFs, and future UI components.

## 1. Design Position

Centralee should feel like a calm operating system for serious freelancers.

The interface should communicate:

- control without clutter
- professionalism without enterprise heaviness
- trust without decorative polish
- momentum through clear next actions

```txt
Atmosphere: calm, operational, trustworthy, structured
Density: 6/10 for app screens, 4/10 for marketing/onboarding
Motion: 3/10, restrained and functional
Variance: 4/10, mild asymmetry but no chaotic layouts
```

## 2. Logo

Primary logo asset:

![Centralee logo preview](assets/centralee-logo-preview.png)

Stored files:

- Transparent white logo: [centralee-logo-white.png](assets/centralee-logo-white.png)
- Preview image: [centralee-logo-preview.png](assets/centralee-logo-preview.png)

Logo usage:

- Use the white transparent mark on dark forest, charcoal, or image-backed
  surfaces.
- Do not place the white logo on white, bone, or low-contrast surfaces.
- Keep clear space around the logo equal to at least 25% of the logo height.
- Do not stretch, rotate, crop, recolor, outline, or add glow effects.

Needed later:

- dark logo variant for light surfaces
- SVG source
- favicon export
- app icon export
- social preview mark

## 3. Color System

The current product theme is Forest & Bone. Keep this as the default identity.

### Light Theme

| Token | HSL | Hex | Role |
|---|---|---:|---|
| Background | `40 20% 97%` | `#F9F8F6` | Main app canvas. |
| Foreground | `160 30% 12%` | `#152822` | Primary text. |
| Card | `40 30% 99%` | `#FDFDFC` | Panels, dialogs, table surfaces. |
| Primary | `160 50% 20%` | `#194D3C` | Main CTA, active states, brand anchor. |
| Secondary | `40 15% 90%` | `#E9E7E2` | Subtle filled controls. |
| Muted | `40 10% 90%` | `#E8E6E3` | Empty backgrounds, table header tint. |
| Muted foreground | `160 10% 40%` | `#5C7069` | Secondary text, metadata. |
| Accent | `30 70% 50%` | `#D98026` | Warm alert, highlight, selective emphasis. |
| Border/Input | `40 15% 85%` | `#DEDBD3` | Dividers, inputs, table lines. |
| Destructive | `0 70% 40%` | `#AD1F1F` | Destructive actions and errors. |

### Dark Theme

| Token | HSL | Hex | Role |
|---|---|---:|---|
| Background | `160 20% 10%` | `#141F1B` | Main dark canvas. |
| Foreground | `40 20% 97%` | `#F9F8F6` | Primary dark text. |
| Card | `160 20% 13%` | `#1B2823` | Dark panels and dialogs. |
| Primary | `160 40% 40%` | `#3D8F74` | CTA and active states. |
| Secondary | `160 15% 20%` | `#2B3B36` | Muted dark controls. |
| Muted foreground | `160 10% 65%` | `#9DAFA9` | Secondary dark text. |
| Border/Input | `160 15% 20%` | `#2B3B36` | Dark dividers and inputs. |
| Accent | `30 70% 50%` | `#D98026` | Warm highlight. |

Usage rules:

- Use primary green for important actions and selected navigation.
- Use orange sparingly for attention, warnings, highlights, and small emphasis.
- Do not use purple, neon blue, or saturated gradients as brand colors.
- Avoid pure black. Use `#141F1B` or `#152822` instead.
- Status colors are allowed only for state communication.

## 4. Typography

Current product font:

```txt
Primary/UI: Geist Variable
Fallback: Geist, system-ui, sans-serif
Signature: Brush Script MT, Segoe Script, cursive
Numbers/code: Geist Variable with tabular numbers, or a mono font if added later
```

Typography rules:

- Use Geist for product UI, marketing pages, emails, and PDFs.
- Use `font-display` for headings and `font-sans` for body; both currently map
  to Geist.
- Use tabular numbers for money, counts, metrics, invoice numbers, dates, and
  dashboard KPIs.
- Use the signature font only for typed signature previews.
- Do not introduce decorative serif fonts into dashboards.

| Use | Size | Weight | Notes |
|---|---:|---:|---|
| Hero title | `clamp(2.75rem, 6vw, 4.75rem)` | 700-800 | Marketing only. |
| Page title | `30px` | 700-800 | App page headers. |
| Section title | `18px` | 700 | Panel and table headings. |
| Card title | `14px` | 700 | Dense app panels. |
| Body | `14px` | 400-500 | App body and descriptions. |
| Small label | `12px` | 600-700 | Form labels, badges. |
| Micro label | `11px` | 700 | Uppercase metadata. |
| Metric | `24px-40px` | 800 | Use tabular numbers. |

## 5. Layout and Spacing

- Use max-width containment up to `1400px`.
- Use CSS Grid for page structures and data dashboards.
- Use single-column mobile layouts below `768px`.
- Keep touch targets at least `44px` high.
- Use `min-height: 100dvh` for full-height screens, not `100vh`.
- Never allow horizontal overflow on mobile.

App screens should be dense but not cramped. Prefer fewer nested cards and more
clear table structures, side panels, dividers, and grouped controls.

## 6. Components

Buttons:

- Primary buttons use forest green fill and bone text.
- Secondary buttons use muted/bordered treatment.
- Destructive buttons use red only when the action is genuinely destructive.
- Active state should feel tactile: slight scale or translate, no glow.

Cards and panels:

- Use cards for repeated items, dashboard panels, dialogs, and grouped tools.
- Avoid nested cards.
- Default radius is `0.5rem`; use larger radius only for public/marketing surfaces.
- Prefer borders and background contrast over heavy elevation.

Tables:

- Tables are primary work surfaces.
- Table header text should be small, uppercase, and muted.
- Money, dates, invoice numbers, and counts should align consistently and use
  tabular numbers.
- Empty table states should explain the next action.

Forms:

- Labels go above inputs.
- Helper text is optional and short.
- Error text appears below the field.
- Avoid placeholder-only forms.

Status pills:

- green: paid, signed, accepted, completed
- amber: pending, due, attention needed
- red: overdue, declined, lost, destructive
- muted: draft, archived, inactive

## 7. UX Principles

- Every screen should make the next business action obvious.
- Lead, proposal, contract, invoice, payment, and project state should feel connected.
- Show what changed and where the record went.
- Important state changes should create visible feedback.
- Freeze snapshots when documents are sent or signed.

Client pages should feel simpler than the app:

- one primary action per page
- clear sender and recipient context
- obvious document status
- no dashboard navigation
- no internal jargon
- readable document body
- trust metadata for signatures and payments

## 8. Motion and Interaction

Use motion for route/page entry, dropdown/dialog/sheet transitions, button active
feedback, skeleton loading, small status changes, and guided tours.

Avoid looping decorative motion in dashboards, parallax in the app, neon glow
animations, and animating layout dimensions for heavy tables.

```txt
Fast UI transition: 150-200ms
Normal transition: 200-300ms
Page reveal: 400-600ms
Animate: transform and opacity first
Avoid animating: width, height, top, left
```

## 9. Accessibility

- WCAG AA contrast for text and controls.
- Keyboard accessible dialogs, menus, tabs, and actions.
- Visible focus states using primary/ring color.
- No color-only status communication.
- Form errors must be text-readable.
- Controls must be at least `44px` tall on touch screens.
- Respect reduced motion preferences.

## 10. Content and Voice

Tone: practical, calm, professional, direct.

Use action labels like `Create invoice`, `Send contract`, `Mark as paid`, `Move
to pipeline`, `Follow up today`, and `Client portal`.

Avoid hype, fake enterprise language, vague all-in-one claims, motivational
filler, and client-facing jargon.

## 11. Anti-Patterns

Never use:

- pure black backgrounds
- neon gradients
- purple/blue AI glow aesthetics
- decorative orbs or blurred blobs
- whole-page nested cards
- dashboards made of only floating cards
- placeholder names like `John Doe` or `Acme`
- unexplained empty states
- icon-only controls without labels or tooltips
- tiny tap targets
- hidden destructive actions
- scroll-jacking
- custom cursors
- unreadable low-contrast gray text

## 12. Implementation Notes

Current implementation anchors:

- Font package: `@fontsource-variable/geist`
- Global CSS: `apps/web/src/styles/global.css`
- Tailwind config: `apps/web/tailwind.config.ts`
- Theme presets: `apps/web/src/lib/theme.ts`
- Radius token: `--radius: 0.5rem`
- Main app max width: `1400px`

Any future redesign should update this document first, then align the CSS tokens.
