# Project Git Workflow

The project should use a normal repository-local git history as its source of
truth.

## Goal

Every meaningful change should leave a clear commit.

## Setup

If git identity is missing on a future machine, configure it locally for this
repo with the contributor's GitHub identity.

```sh
git config user.name "sandilyapoorv"
git config user.email "sandilyapoorv@users.noreply.github.com"
```

## Session Rules

- Start work by checking `git status`.
- Read relevant docs before changing code.
- Keep commits small and named by outcome.
- Do not rewrite history unless Apoorv explicitly asks for it.
- Do not revert user changes without explicit approval.
- Update docs when architecture or product decisions change.

## Suggested Commit Types

- `docs:` planning, specs, and architecture notes
- `scaffold:` initial project structure without product logic
- `feat:` user-visible feature work
- `fix:` bug fixes
- `chore:` tooling and maintenance
- `test:` test-only changes

## Branching

For the early solo phase, `main` is enough. Add branches when work starts
spanning multiple parallel efforts.

Suggested later branches:

- `feature/auth-shell`
- `feature/client-crm`
- `feature/lead-pipeline`
- `feature/invoices`
- `feature/client-links`
