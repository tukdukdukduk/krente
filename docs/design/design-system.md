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

The canonical logo assets and usage rules live in the
[brand kit](../../marketing/brand/README.md). Use the SVG mark whenever
possible; the PNG files in this folder are legacy previews, not source assets.

Logo usage:

- Use the light mark on forest, void, or image-backed surfaces; use the forest
  mark on paper and bone surfaces.
- Keep clear space around the logo equal to 25% of the mark height.
- Do not stretch, rotate, crop, recolor, outline, or add glow effects.

## 3. Color System

The current product theme is Forest, Lime & Paper. Keep this as the default
identity. The brand kit is the source of truth for externally facing work.

### Light Theme

| Token | HSL | Hex | Role |
|---|---|---:|---|
| Background | `48 31% 94%` | `#F4F2EA` | Main app canvas. |
| Foreground | `161 37% 10%` | `#10231D` | Primary text. |
| Card | `51 100% 99%` | `#FFFEF8` | Panels, dialogs, table surfaces. |
| Primary | `162 59% 20%` | `#15513F` | Main CTA and active states. |
| Secondary | `48 14% 88%` | `#E5E1DA` | Subtle filled controls. |
| Muted foreground | `157 12% 32%` | `#485B54` | Secondary text and metadata. |
| Accent | `71 81% 69%` | `#D8F06F` | Forward action and selective emphasis. |
| Border/Input | `53 10% 83%` | `#D8D6D0` | Dividers and inputs. |
| Destructive | `0 53% 47%` | `#B63838` | Destructive actions and errors. |

### Dark Theme

| Token | HSL | Hex | Role |
|---|---|---:|---|
| Background | `161 54% 10%` | `#0C271F` | Main dark canvas. |
| Foreground | `48 31% 94%` | `#F4F2EA` | Primary dark text. |
| Card | `161 45% 16%` | `#163B2F` | Dark panels and dialogs. |
| Primary | `71 81% 69%` | `#D8F06F` | CTA and active states. |
| Secondary | `161 32% 22%` | `#265246` | Muted dark controls. |
| Muted foreground | `148 27% 72%` | `#A3C8B1` | Secondary dark text. |
| Border/Input | `157 26% 30%` | `#39715C` | Dark dividers and inputs. |
| Accent | `71 81% 69%` | `#D8F06F` | Forward action and selective emphasis. |

Usage rules:

- Use forest for structural anchors and lime for the one action that moves work
  forward.
- Do not use lime for body text, large backgrounds, or warnings.
- Do not use purple, neon blue, orange, or saturated gradients as brand colors.
- Avoid pure black. Use `#031713` or `#10231D` instead.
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
