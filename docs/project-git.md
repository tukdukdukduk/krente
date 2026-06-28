# Project Git Workflow

The project should use a normal repository-local git history as the shared
internal memory for Codex and future chat sessions.

## Goal

Every meaningful planning or implementation session should leave a clear commit.
This gives future sessions a reliable source of truth beyond chat history.

## Setup

This repository has been initialized with git. If git identity is missing on a
future machine, configure it locally for this repo:

```sh
git config user.name "Centralee Codex"
git config user.email "codex@centralee.local"
```

## Session Rules

- Start each session by checking `git status`.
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

## Codex Continuity

Future Codex sessions should treat git plus the docs directory as the durable
project context:

1. Check current branch and status.
2. Read the latest relevant docs.
3. Inspect recent commits.
4. Make scoped changes.
5. Run available verification.
6. Commit only when the requested unit of work is complete.
