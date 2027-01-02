# Phase 2 — Incident Create, List & View

## Goal and Approved Scope

Allow authenticated users to create incidents, view the incident list (newest first), and open an incident detail page.

## Work Completed

- Added `server/src/models/Incident.js` with core fields (`title`, `service`, `severity`, `description`, `status` defaulting to `Open`, `createdBy`, `assignee` defaulting to `null`, `acknowledgedAt`, `resolvedAt`) and indexes (`{ status: 1, severity: 1 }`, `{ service: 1 }`, `{ assignee: 1 }`, `{ createdAt: -1 }`).
- Added `server/src/utils/serialize.js` (`serializeUser`, `serializeUserSummary`, `serializeIncident`) and extended `server/src/utils/validate.js` with `validateCreateIncidentInput` and strict 24-hex `assertValidObjectId`.
- Added `server/src/controllers/incidentController.js` (`createIncident`, `listIncidents`, `getIncident`) and `server/src/routes/incidentRoutes.js` protected by `requireAuth`, mounted at `/api/incidents` in `server/src/app.js`.
- Built client UI components and pages: `client/src/components/Layout.jsx`, `client/src/components/StatusBadge.jsx`, `client/src/pages/CreateIncidentPage.jsx`, `client/src/pages/IncidentListPage.jsx`, and `client/src/pages/IncidentDetailPage.jsx`.
- Added `server/tests/incidents.test.js` covering auth guards, creation defaults, ignoring client-injected status/assignee, validation `400`, newest-first ordering, and detail `200`/`400`/`404` (including 12-char non-hex invalid IDs).

## Verification

- `cd server && npm test -- --runInBand`: `tests/incidents.test.js` passed (5 tests) within the 6-suite / 30-test run.
- `cd client && npm run build`: succeeded cleanly.

## Blockers / Decisions

- None.

## Status and Next Step

**Status: Complete.** Lifecycle transitions, reassignment, and timeline completed in Phase 3.
