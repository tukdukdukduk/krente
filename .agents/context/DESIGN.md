---
name: Centralee Product
description: A calm command studio for independent work, carrying one record from first signal to paid delivery.
colors:
  gravity-void: "#031713"
  deep-forest: "#0B3429"
  forest-surface: "#15513F"
  signal-lime: "#D8F06F"
  signal-lime-hover: "#E8F89A"
  mineral-mint: "#A8D9BF"
  studio-bone: "#F4F2EA"
  clean-paper: "#FFFEF8"
  working-ink: "#10231D"
  quiet-ink: "#617069"
  structural-line: "#D7D6CE"
  destructive: "#B63838"
typography:
  display:
    fontFamily: "Geist Variable, Geist, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 720
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Geist Variable, Geist, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 680
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Geist Variable, Geist, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 450
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "Geist Variable, Geist, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 620
    lineHeight: 1.3
    letterSpacing: "0.01em"
rounded:
  control: "8px"
  surface: "12px"
  overlay: "14px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.signal-lime}"
    textColor: "{colors.gravity-void}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.signal-lime-hover}"
    textColor: "{colors.gravity-void}"
  button-secondary:
    backgroundColor: "{colors.clean-paper}"
    textColor: "{colors.working-ink}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
    height: "40px"
  input:
    backgroundColor: "{colors.clean-paper}"
    textColor: "{colors.working-ink}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
    height: "40px"
  panel:
    backgroundColor: "{colors.clean-paper}"
    textColor: "{colors.working-ink}"
    rounded: "{rounded.surface}"
    padding: "20px"
---

# Design System: Centralee Product

## Overview

**Creative North Star: "The Gravity Desk"**

Centralee feels like a purpose-built desk where every piece of independent work has weight, a place, and a clear direction. The dark forest frame holds the workspace steady. Bone and paper surfaces keep dense records readable. Signal lime appears only where the user can move work forward.

This is a product interface, not a landing-page spectacle. Familiar controls, stable tables, and restrained transitions disappear into the task. Personality comes from proportion, material contrast, precise copy, and immediate feedback. It explicitly rejects generic enterprise chrome, disconnected card walls, purple or blue AI glow, novelty navigation, and motion without state meaning.

**Key Characteristics:**

- A dark, grounded navigation frame around a bright working canvas.
- Strong information hierarchy with compact, breathable density.
- One visible signal color for selection, focus, and decisive action.
- Flat surfaces at rest, with depth reserved for overlays and active elevation.
- Fast feedback that preserves context between workflow stages.

## Colors

The palette carries the landing page's forest, bone, and lime identity into a work-safe product environment.

### Primary

- **Signal Lime:** The scarce action color for the current destination, primary workflow actions, focus, and successful movement.
- **Deep Forest:** The stable brand anchor for navigation, headings, and high-contrast secondary actions.

### Secondary

- **Mineral Mint:** Quiet emphasis for connected context, illustrations, and subtle positive surfaces.

### Neutral

- **Gravity Void:** The deepest app-shell surface, never a pure black substitute used indiscriminately.
- **Studio Bone:** The main light workspace canvas.
- **Clean Paper:** Raised records, forms, tables, and document surfaces.
- **Working Ink:** Primary copy and financial data.
- **Quiet Ink:** Metadata and supporting copy that still passes WCAG AA.
- **Structural Line:** Dividers and field boundaries, never decorative framing around every group.

**The Signal Rule.** Signal lime is reserved for actions, focus, and current state. It never decorates inactive content.

**The Forest Frame Rule.** The navigation frame stays dark forest in every coordinated theme so the product remains recognizably Centralee.

## Typography

**Display Font:** Geist Variable (with system-ui fallback)
**Body Font:** Geist Variable (with system-ui fallback)

**Character:** One disciplined family keeps the interface coherent and fast. Weight, size, tabular figures, and spacing create hierarchy without introducing decorative display faces.

### Hierarchy

- **Display** (720, 30px, 1.1): App page titles and major auth headings only.
- **Headline** (680, 20px, 1.25): Major panel and workflow titles.
- **Title** (650, 14-16px, 1.35): Table groups, cards, and overlays.
- **Body** (450, 14px, 1.5): Product copy with a 70ch prose maximum.
- **Label** (620, 12px, 0.01em): Fields and controls in sentence case.

**The Numeric Weight Rule.** Money, dates, invoice numbers, counts, and percentages always use tabular figures and slightly stronger weight.

**The Sentence Case Rule.** Uppercase is reserved for compact table headers where scanning benefits. It is prohibited as a repeated page-decoration device.

## Elevation

The system is flat by default. Surface color and sparse structural lines communicate grouping; low shadows appear only when an element physically lifts above the canvas, such as a menu, dialog, sheet, or dragged item.

### Shadow Vocabulary

- **Interactive lift** (`0 4px 8px rgba(3, 23, 19, 0.08)`): Temporary hover or focused elevation on actionable records.
- **Overlay** (`0 24px 64px rgba(3, 23, 19, 0.22)`): Dialogs, command search, sheets, and menus.

**The Flat-at-Rest Rule.** A bordered surface does not also receive a wide decorative shadow. If everything floats, nothing has hierarchy.

## Components

### Buttons

- **Shape:** Compact, tactile corners (8px radius), never oversized pills.
- **Primary:** Signal lime with Gravity Void text for decisive actions; 40px desktop and 44px compact-screen height.
- **Hover / Focus:** One-step lime brightening, 1px upward hover, 1px downward press, and a visible 3px focus ring.
- **Secondary / Ghost:** Paper or transparent treatment with Working Ink; borders appear only when boundary clarity is needed.

### Chips

- **Style:** Small 6px corners with icon or text plus explicit status language.
- **State:** Semantic colors communicate paid, pending, overdue, signed, or draft; color is never the only cue.

### Cards / Containers

- **Corner Style:** 12px for working surfaces and 14px for overlays.
- **Background:** Clean Paper over Studio Bone, or tonal forest layers in dark themes.
- **Shadow Strategy:** Flat at rest; see Elevation.
- **Border:** One subtle Structural Line when a boundary is required.
- **Internal Padding:** 16-24px based on density and viewport.

### Inputs / Fields

- **Style:** Clear Paper fill, 8px corners, visible label above, and a 40-44px control height.
- **Focus:** Forest boundary plus a translucent Signal Lime focus ring.
- **Error / Disabled:** Text explanation below the field; muted fill for disabled state; no color-only messaging.

### Navigation

The sidebar follows the real work journey: Today, Find, Win, Do, Paid, and System. Active navigation uses Signal Lime and dark text; inactive destinations use quiet mint-white. The mobile treatment is a labeled sheet with the same grouping and 44px targets.

### Workflow Record

A record may change status, destination, or linked context without disappearing. State transitions update in place, identify what changed, and keep the user's spatial anchor stable.

## Do's and Don'ts

### Do:

- **Do** preserve every existing route, `data-tour` target, form field, backend contract, and product handoff.
- **Do** use Signal Lime for the next meaningful action and current selection.
- **Do** use tabular figures for money, counts, dates, and document identifiers.
- **Do** design explicit default, hover, focus, active, disabled, loading, empty, error, and success states.
- **Do** reduce dense tables to touch-friendly record views or usable horizontal regions on compact screens.
- **Do** respect reduced motion and keep ordinary state feedback between 150ms and 250ms.

### Don't:

- **Don't** build an overdecorated dashboard, generic enterprise suite, or disconnected card wall.
- **Don't** use purple or blue AI glow, neon gradients, pure black, decorative orbs, or ornamental blur.
- **Don't** use novelty navigation or reinvent standard business controls for flavor.
- **Don't** use motion unless it communicates hierarchy, feedback, loading, or a state transition.
- **Don't** invent data, hide incomplete behavior, or change backend contracts to support presentation.
- **Don't** use low-contrast gray text, icon-only actions without accessible names, tiny touch targets, or color-only status.
