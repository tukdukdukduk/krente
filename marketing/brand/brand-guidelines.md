# Centralee Brand Guidelines

> Version 1.0 · July 2026 · Owner: Centralee

## The brand in one page

**Purpose:** Give independent professionals a calm, connected place to run the
business side of client work.

**Positioning:** Centralee is the freelancer operating system that turns leads
into signed, paid, managed projects from one workspace.

**Promise:** The work moves forward without losing its context.

**Personality:** calm, capable, direct, and grounded. Centralee is not a loud
growth tool or a pretend enterprise suite.

## Messaging

### Core message

**Run every part of your client work from one calm workspace.**

Supporting copy: Centralee connects leads, proposals, contracts, projects,
invoices, payments, meetings, and client delivery so freelancers can spend less
time chasing admin and more time doing paid work.

### Message pillars

| Pillar | What to say | Proof in the product |
|---|---|---|
| Connected work | One record follows the work from lead to payment. | Pipeline, documents, projects, invoices, portals. |
| Calm control | Know the next action without another spreadsheet. | Clear status, follow-ups, and a focused workspace. |
| Professional client experience | Every client touchpoint feels coherent. | Branded links, signatures, invoices, and project access. |

### Approved phrases

- Turn leads into paid projects.
- Keep clients, documents, payments, and projects connected.
- The business side of freelancing, in one calm workspace.
- Spend less time chasing admin work.

Avoid: “all-in-one,” “revolutionary,” “seamless,” “10x,” “game-changing,”
“best-in-class,” and unprovable superlatives.

## Logo

The mark is an abstract, connected `C`: it signals a system where the parts of
client work stay linked. It is not a decorative badge.

| Asset | Use | Minimum size |
|---|---|---:|
| `centralee-lockup-forest.svg` | Paper, bone, and light surfaces | 120px wide |
| `centralee-lockup-light.svg` | Forest, void, and dark imagery | 120px wide |
| `centralee-mark-forest.svg` | App icon, favicon, compact light placements | 20px |
| `centralee-mark-light.svg` | Compact dark placements | 20px |

- Keep clear space equal to one-quarter of the mark height on every side.
- Use the lockup for first or formal appearances; use the mark after brand
  recognition is established.
- Never stretch, crop, rotate, outline, shadow, recolor, or place the logo on
  low-contrast imagery.
- The lockups use Geist. For print production, convert the wordmark to outlines
  in the final artwork.

## Color

Forest is the anchor; lime is a forward signal, never decoration.

| Token | Hex | Use |
|---|---:|---|
| Void | `#031713` | Deep dark backgrounds, lime text contrast. |
| Forest | `#0B3429` | Brand anchor, navigation, dark fields. |
| Forest surface | `#15513F` | Primary light-theme actions and active states. |
| Lime | `#D8F06F` | Primary action on dark surfaces, selection, sparing emphasis. |
| Lime hover | `#E8F89A` | Interactive hover only. |
| Mint | `#A8D9BF` | Supportive detail and dark-surface secondary text. |
| Bone | `#F4F2EA` | Main canvas. |
| Paper | `#FFFEF8` | Cards, documents, and light logo contrast. |
| Ink | `#10231D` | Primary text on light surfaces. |
| Error | `#B63838` | Errors and destructive states only. |

Rules:

- Use one primary CTA per view. On light surfaces use forest surface with paper
  text; on dark surfaces use lime with void text.
- Do not use lime for paragraph text or large background fields.
- Do not introduce purple, bright blue, orange, neon gradients, or pure black.
- Status colors communicate state only; pair them with text or an icon.

## Typography

Use **Geist Variable** everywhere possible. It is already installed in the app
and keeps product, email, PDFs, and marketing coherent.

```css
font-family: "Geist Variable", Geist, system-ui, sans-serif;
font-variant-numeric: tabular-nums;
```

| Role | Size | Weight | Leading |
|---|---:|---:|---:|
| Marketing hero | `clamp(44px, 6vw, 76px)` | 700–800 | 0.98–1.05 |
| Page title | 30–40px | 700–800 | 1.05–1.15 |
| Section title | 22–28px | 650–750 | 1.15–1.25 |
| Body | 16–18px | 400–500 | 1.5–1.6 |
| UI body | 14px | 400–500 | 1.4–1.5 |
| Label | 12px | 600–700 | 1.2 |

Use tabular figures for money, dates, invoice numbers, counts, and metrics.
Avoid decorative display fonts and all-caps body copy.

## Voice

Write like a thoughtful operations partner: concise, specific, and useful.

| We are | We are not |
|---|---|
| Calm | Passive or vague |
| Capable | Corporate or technical for its own sake |
| Direct | Blunt or cold |
| Encouraging | Hype-driven |

| Context | Example |
|---|---|
| CTA | `Create your workspace` |
| Product state | `Invoice sent. We’ll track when it is paid.` |
| Error | `We couldn’t send the invoice. Check the recipient email and try again.` |
| Marketing | `Keep the work moving, from first inquiry to final payment.` |

Prefer active verbs: create, send, sign, schedule, follow up, collect, and
deliver. Explain what happens next. Do not use filler such as “simply,”
“effortlessly,” or “seamlessly.”

## Visual direction

Show real work in motion: clean product screens, focused desk moments,
client-facing documents, and organised project context. Keep lighting natural,
composition editorial, and colour grading warm-neutral with forest present as an
anchor.

Avoid generic coworking stock scenes, artificial AI glows, floating 3D shapes,
gradient orbs, cluttered desks, and dashboards with fake data or unreadable text.

Image prompt starter:

> Calm editorial product photography for Centralee, an operating system for
> independent professionals; warm paper neutrals, deep forest `#0B3429`, a
> restrained lime `#D8F06F` detail, soft natural light, practical client-work
> context, generous negative space, no gradients, no floating UI.

## Quick checks before publishing

- Does the copy name a concrete freelance outcome?
- Is the primary action unmistakable?
- Does the logo have enough contrast and clear space?
- Are forest, paper, and lime used in their intended roles?
- Is all body and interactive text legible at WCAG AA contrast?
