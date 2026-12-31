# Project Rules — IncidentDesk

These rules apply to every task and phase of this project.

## Working Rules

1. **Compact phase handoff:** At phase boundaries, read `dev-records/CURRENT.md`, the previous phase record, the active phase scope in `docs/PHASES.md`, relevant architecture/model/API sections, and only directly related code. Do not reread unrelated project documentation or the full codebase.
2. **One phase at a time:** Work on one phase only (see [PHASES.md](./PHASES.md)). Stop after completing it and wait for explicit user approval before starting the next phase.
3. **Plan before editing:** Show a short plan before creating or editing files.
4. **Simple architecture:** Keep server code simple: `routes -> controllers -> models`. Avoid unnecessary layers and unnecessary libraries.
5. **Server validation & central errors:** Validate all user input on the server (body, query params, route IDs) and route all errors through one central error-handling middleware.
6. **Secrets & environment:** Never hardcode secrets or fallback credentials (e.g., no hardcoded `JWT_SECRET`). Keep `.env` out of git and maintain `.env.example` whenever environment variables change.
7. **API tests per phase:** Add Jest + Supertest tests for every phase's API endpoints and edge cases.
8. **Update progress & explain code:** After each phase, update [PROGRESS.md](./PROGRESS.md) and explain the important code in simple words.
9. **Honest verification:** Never claim something works, builds, or was tested unless you actually ran the command and saw it pass. Report failures, skipped checks, and blockers honestly.
10. **Factual Code0 log:** Fill [CODE0_LOG.md](./CODE0_LOG.md) only with things that actually happened. Always leave the **"What I verified"** field blank for the user to complete.

## Scope & Quality Guardrails

- Do not write features that belong to a later phase or are listed under Out of Scope in [PRD.md](./PRD.md).
- Do not add dependencies unless they clearly solve a core requirement and cannot be handled cleanly with standard Node.js, Express, Mongoose, React, or Vite APIs.
- Use JavaScript (not TypeScript) across both server and client.
- Keep commits/changes focused on the active phase.
