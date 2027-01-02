# Phase 4 — Dashboard & Filtering

## Goal and Approved Scope

Provide live incident metrics (`openBySeverity`, status totals, MTTR, sorted distinct `services`) and validated query filters (`status`, `severity`, `service`).

## Work Completed

- Extended `server/src/utils/validate.js` with `validateIncidentFilters` (rejects invalid enums, overly long strings, and non-string query-operator injection attempts such as `?severity[]=SEV1` or `?service[$ne]=payments` with `400 VALIDATION_ERROR`).
- Added query filtering (`status`, `severity`, `service`) to `listIncidents` in `server/src/controllers/incidentController.js`.
- Added `server/src/controllers/statsController.js` and `server/src/routes/statsRoutes.js` implementing `GET /api/stats` using a MongoDB `$facet` aggregation pipeline plus sorted `Incident.distinct("service")`, mounted at `/api/stats`.
- Built `client/src/pages/DashboardPage.jsx` with `Open SEV1`/`SEV2`/`SEV3` KPI cards, formatted MTTR card (`—` when `null`), status totals strip, and live `status`/`severity`/`service` filters driving both `/api/stats` and `/api/incidents`. Also added the same filter bar to `IncidentListPage.jsx` and `client/src/utils/format.js`.
- Added `server/tests/stats.test.js` covering auth guard, empty DB (`null` MTTR), strict `Open` severity counts, exact MTTR mean calculation, combined filters on `/api/stats` and `/api/incidents`, and `400` on invalid/injected filter values.

## Verification

- `cd server && npm test -- --runInBand`: `tests/stats.test.js` passed (4 tests) within the 6-suite / 30-test run.
- `cd client && npm run build`: succeeded cleanly.

## Blockers / Decisions

- None. `openBySeverity` strictly counts `status === "Open"` incidents as decided in `dev-records/CURRENT.md`.

## Status and Next Step

**Status: Complete.** Final verification and README completed in Phase 5.
