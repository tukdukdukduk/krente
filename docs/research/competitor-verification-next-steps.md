# Competitor Verification Next Steps

Date: 2026-06-29

## Decision

Stop asking for broader competitor research. The next useful work is manual
verification of the few competitor workflows that decide Centralee's MVP shape.

Run only the first five checks below before changing the roadmap.

## Setup

Create a folder outside the app code for raw evidence:

```txt
Research/
  Bonsai/
    Screenshots/
    Notes.md
  HoneyBook/
    Screenshots/
    Notes.md
  Dubsado/
    Screenshots/
    Notes.md
  Plutio/
    Screenshots/
    Notes.md
  Moxie/
    Screenshots/
    Notes.md
```

Use one fake client everywhere:

```txt
Client: Jane Doe
Company: ACME Studio
Project: Website redesign
Budget: $2,500
Email: use your own test inbox or plus-addressing
```

## First Five Checks

### 1. Bonsai: e-sign and pricing gates

Goal: prove whether Bonsai includes e-sign, contracts, invoices, client portal,
and pipeline in lower tiers.

Steps:

- Screenshot Bonsai's current pricing grid.
- Start an Essentials trial if available.
- Create a contract from a template.
- Send it to the fake client.
- Open the client link in an incognito window and sign it.
- Check whether there is an audit trail or completion certificate.
- Check whether pipeline/deals is locked behind a higher tier.

Capture:

- Pricing grid.
- Contract editor.
- Signature field.
- Client signing screen.
- Completion/audit screen.
- Any pipeline upgrade prompt.

Decision rule:

- If Bonsai gates pipeline or e-sign hard, Centralee should include these earlier.
- If Bonsai's signing flow is polished, Centralee must match it before claiming contracts as a core feature.

### 2. HoneyBook: Smart File combined flow

Goal: understand the benchmark for one-link proposal, contract, and payment.

Steps:

- Start a HoneyBook trial on the tier that includes Smart Files.
- Create a Smart File.
- Add proposal/scope, contract, and payment/invoice sections.
- Send it to the fake client.
- Complete the client flow in incognito.

Capture:

- Smart File builder.
- Section setup.
- Client-facing flow.
- Number of clicks from open link to accepted, signed, and paid.

Decision rule:

- If HoneyBook's flow is smooth, Centralee's combined proposal-contract-invoice document becomes P0.
- If it is clunky, Centralee can differentiate with a cleaner 3-in-1 document.

### 3. Dubsado: workflow builder depth

Goal: verify whether Dubsado's automation is powerful but painful.

Steps:

- Start a Dubsado Premier trial.
- Build this workflow: lead form submitted -> welcome email -> questionnaire -> proposal -> contract -> invoice -> scheduling link.
- Trigger it with a fake lead.
- Note how long setup takes and where it becomes confusing.

Capture:

- Workflow builder.
- Available triggers.
- Available actions.
- Conditional logic, if present.
- Setup friction notes.

Decision rule:

- If Dubsado is powerful but hard, Centralee should copy the capability and simplify the UX with templates.
- If Dubsado is not that powerful, Centralee can win with better native automations.

### 4. Plutio: proposal to project and invoice automation

Goal: verify whether Plutio already does the auto-handoff Centralee wants.

Steps:

- Start a Plutio trial.
- Create a proposal.
- Enable automation for proposal signed -> create project.
- Enable automation for proposal signed -> create invoice, if available.
- Send and sign as the fake client.
- Check whether the project and invoice are created correctly.

Capture:

- Proposal automation settings.
- Signed proposal confirmation.
- Auto-created project.
- Auto-created invoice.
- Any usage counter for workflow actions.

Decision rule:

- If this works well, Centralee must support automatic handoff from accepted work to delivery and billing.
- If this is confusing or brittle, Centralee can differentiate with opinionated workflow recipes.

### 5. Moxie: lead to proposal to contract to project

Goal: verify whether the low-cost competitor has a genuinely smooth end-to-end flow.

Steps:

- Start a Moxie Starter trial.
- Create a lead form.
- Submit a fake lead.
- Move the lead through pipeline stages.
- Send a proposal.
- Convert or continue to contract.
- Create a project and invoice from the accepted work.

Capture:

- Lead form builder.
- Pipeline board.
- Proposal editor.
- Contract/signing flow.
- Project and invoice creation.
- Any places where data must be retyped.

Decision rule:

- If data re-entry is required, Centralee should position around "no retyping from lead to payment."
- If Moxie is smooth, Centralee must at least match the object handoff.

## Evidence Format

For each check, write notes in this format:

```md
# Competitor: <name>

Date:
Plan/tier tested:
Trial URL:

## Claim Tested

## Result

Verified / Disproved / Blocked

## Evidence

- Screenshot:
- Screenshot:
- Source URL:

## What Worked

## What Was Confusing

## Centralee Decision

Keep roadmap as-is / Add to P0 / Move to P1 / Do not build now
```

## Do Not Do Yet

- Do not test all 12 competitors.
- Do not ask for another broad AI strategy report.
- Do not build banking, full accounting, galleries, LMS, or white-label agency tooling from this research.
- Do not change pricing until at least Bonsai, HoneyBook, Plutio, and Moxie pricing gates are verified.

## Immediate Product Bias

Until manual verification disproves it, Centralee's likely P0 should be:

- CRM and clients.
- Lead capture form.
- Kanban pipeline.
- Proposal builder.
- Contract builder with e-sign.
- Invoice and payment collection.
- Basic project/tasks.
- Client portal.
- One simple automation layer for handoff between these objects.

