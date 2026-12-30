# Phase 0 — Setup & Scaffolding

## Goal and Approved Scope

Provide a runnable Express/Mongoose and React/Vite skeleton, database-aware health reporting, centralized API errors, environment examples, and a Jest/Supertest health test. Phase 0 must finish before Phase 1 begins.

## Work Completed

- Added the initial server/client manifests, environment examples, and `.gitignore`.
- Added Express app/server startup, Mongoose connection helper, central error handling, and `GET /api/health` with an active MongoDB ping.
- Added a Vite screen showing API and MongoDB statuses.
- Added timestamped Winston logs, Morgan request logs, and Chalk coloring. Request logging uses route templates and `[unmatched]` rather than raw URL paths.
- Added request-logging tests that do not require MongoDB and updated architecture/progress documentation.
- Added `dev-records/README.md` and `dev-records/CURRENT.md` as the cross-session handoff convention.

## Verification

- `cd server && npm test -- --runInBand`: 4 request-logging tests passed. The health test suite did not complete; its test setup timed out connecting to `MONGO_URI_TEST`.
- `cd client && npm run build`: passed earlier in this work.
- `git diff --check`: passed earlier in this work.
- `cd server && npm install`: succeeded; npm reported 2 critical severity dependency advisories.

## Blockers

- Make the isolated MongoDB test connection reachable, then rerun the server suite and confirm health integration cases.
- Identify and review the reported dependency advisories before considering dependency hygiene complete.

## Status and Next Step

**Status: In progress.** Do not advance to Phase 1 yet. After resolving the blockers, rerun verification, update this record and `CURRENT.md` with actual outcomes, update `docs/PROGRESS.md`, and wait for explicit approval to begin Phase 1.
