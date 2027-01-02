# Phase 3 — Status Flow, Reassignment & Timeline

## Goal and Approved Scope

Implement atomic `Open -> Acknowledged -> Resolved` lifecycle transitions, admin-only reassignment on `Acknowledged` incidents, `GET /api/users`, and a full chronological audit timeline.

## Work Completed

- Added `timeline` subdocument array (`{ action, by, at }`) to `server/src/models/Incident.js` and recorded the initial `{ action: "created", by, at }` entry on creation, populating `createdBy`, `assignee`, and `timeline.by`.
- Added `server/src/controllers/userController.js` and `server/src/routes/userRoutes.js` exposing `GET /api/users` guarded by `requireAuth` and `requireRole("admin")`, mounted at `/api/users`.
- Added atomic `findOneAndUpdate(..., { returnDocument: "after" })` handlers in `server/src/controllers/incidentController.js`:
  - `PATCH /api/incidents/:id/acknowledge` (`Open -> Acknowledged`, assigns actor, sets `acknowledgedAt`, pushes `acknowledged`).
  - `PATCH /api/incidents/:id/resolve` (`Acknowledged -> Resolved`; `engineer` requires matching `assignee`, `admin` any; sets `resolvedAt`, pushes `resolved`).
  - `PATCH /api/incidents/:id/assign` (`admin` only; `Acknowledged` only; verifies target user exists; sets `assignee`, pushes `reassigned`).
- Updated `client/src/pages/IncidentDetailPage.jsx` with Acknowledge button, role/assignee-aware Resolve button, admin-only Reassign dropdown (populated from `GET /api/users`), and chronological audit timeline UI with auto-refresh on `409 Conflict`.
- Added `server/tests/transitions.test.js` covering valid flow, `409` on invalid jumps/repeats, engineer `403` vs admin resolve, reassignment validation & status rules, RBAC on `/assign` and `/api/users`, and concurrent `Promise.all` atomic winner checks with zero duplicate timeline entries.

## Verification

- `cd server && npm test -- --runInBand`: `tests/transitions.test.js` passed (6 tests) within the 6-suite / 30-test run.
- `cd client && npm run build`: succeeded cleanly.

## Blockers / Decisions

- None. `GET /api/users` returns both `engineer` and `admin` users as recorded in `dev-records/CURRENT.md`.

## Status and Next Step

**Status: Complete.** Dashboard metrics and query filters completed in Phase 4.
