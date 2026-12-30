# Implementation Phases — IncidentDesk

Each phase is executed one at a time, stops for user approval, and ends runnable and testable with Jest + Supertest API tests. **No feature appears in two phases.**

---

## Phase 0 — Setup & Scaffolding

**Goal:** Runnable, empty full-stack skeleton with MongoDB connection, central error handling, health endpoint, test harness, and env templates.

**In scope:**
- `.gitignore` (excludes `.env`, `node_modules`, `dist`, coverage)
- `server/.env.example` and `client/.env.example`
- `server/` Express app (`app.js`, `server.js`), Mongoose connection (`config/db.js`), `AppError`, `asyncHandler`, central `errorHandler` and `notFoundHandler`
- `GET /api/health` endpoint that actively pings MongoDB and reports API and database status; log both services' health at startup
- Jest + Supertest configuration + `tests/health.test.js`
- Minimal `client/` React (Vite) shell calling `GET /api/health` and displaying API/DB status

**Not in this phase:** User model, auth/JWT, seed script, Incident model, timeline, transitions, dashboard, filters, `README.md`.

**Exit check:** Server starts cleanly and logs API/MongoDB health, `GET /api/health` returns `200` when MongoDB is reachable and `503` when it is not, `health.test.js` passes via Jest + Supertest, and Vite dev server renders each service's status.

---

## Phase 1 — Authentication, Roles & Seed Script

**Goal:** Working JWT register/login/session flow with `engineer` and `admin` roles and an idempotent admin seed script.

**In scope:**
- `User` model (`name`, `email` unique, `passwordHash` with `select: false`, `role`)
- Server-side input validation helpers for auth inputs
- Password hashing (`bcryptjs`) and JWT sign/verify utilities (no hardcoded secret fallback)
- Require a random JWT secret of at least 32 bytes and a token expiration no longer than 24 hours; sign and verify with HS256.
- Rate-limit registration and login attempts.
- `middleware/auth.js`: `requireAuth` and `requireRole`
- Auth routes & controller: `POST /api/auth/register` (forces `role: 'engineer'`), `POST /api/auth/login`, `GET /api/auth/me`
- Admin seed script `server/src/scripts/seed.js` reading `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` from `.env` (idempotent — safe to run repeatedly)
- React auth UI: `AuthContext`, API client wrapper attaching Bearer token, `ProtectedRoute`, `LoginPage`, `SignupPage`, logout button, simple signed-in placeholder page
- `tests/auth.test.js`: register success, duplicate email (`409`), role-escalation attempt still produces `engineer`, validation errors (`400`), rate limiting (`429`), login success/failure (`401`), `/me` with valid/missing/invalid token, and idempotent admin seed upsert

**Not in this phase:** Incident model or routes, `GET /api/users`, timeline, status transitions, dashboard, filters, `README.md`.

**Exit check:** Admin seeds cleanly, register/login/me/logout work in both API and UI, and `auth.test.js` passes.

---

## Phase 2 — Incident Create, List & View

**Goal:** Authenticated users can create incidents, view the incident list, and open an incident detail page.

**In scope:**
- Core `Incident` model (`title`, `service`, `severity`, `description`, `status` defaulting to `Open`, `assignee` defaulting to `null`, `createdBy`, `acknowledgedAt`, `resolvedAt`, indexes)
- Server-side validation helpers for incident creation and Mongo ObjectId params
- Incident routes & controller:
  - `POST /api/incidents`
  - `GET /api/incidents` (unfiltered list, newest first)
  - `GET /api/incidents/:id` (populated `createdBy` and `assignee`)
- React UI: `Layout`, `StatusBadge` (status & severity badges), `CreateIncidentPage`, `IncidentListPage` (unfiltered), `IncidentDetailPage` (read-only details)
- `tests/incidents.test.js`: create valid/invalid/unauthenticated, list returns newest first, view valid/invalid ID (`400`)/missing ID (`404`)/unauthenticated (`401`)

**Not in this phase:** `timeline` subdocument/recording/UI, acknowledge/resolve/reassign actions, `GET /api/users`, filters on `GET /api/incidents`, dashboard metrics, `README.md`.

**Exit check:** Users can create, list, and view incidents in UI and API, and `incidents.test.js` passes.

---

## Phase 3 — Status Flow, Reassignment & Timeline

**Goal:** Atomic `Open -> Acknowledged -> Resolved` lifecycle, admin-only reassignment, and full chronological incident timeline.

**In scope:**
- Add `timeline` subdocument array to `Incident` model (`[{ action, by, at }]`); record `{ action: 'created', by, at }` on incident creation and append transition entries atomically on every state/assignee mutation
- `GET /api/users` (`admin` only) for the assign dropdown
- Atomic endpoints in `incidentController.js` / `incidentRoutes.js`:
  - `PATCH /api/incidents/:id/acknowledge` (`engineer`, `admin`; only if `Open`; sets `assignee` to actor, `acknowledgedAt`, and pushes timeline entry in a single atomic update)
  - `PATCH /api/incidents/:id/resolve` (`Acknowledged -> Resolved`; `engineer` only if assigned to self, `admin` any)
  - `PATCH /api/incidents/:id/assign` (`admin` only; `Acknowledged` incidents only; validates target user exists)
- React UI updates on `IncidentDetailPage`: Acknowledge button, role/assignee-aware Resolve button, admin-only Assign dropdown (shown for `Acknowledged` incidents), and chronological Timeline section
- `tests/transitions.test.js`:
  - valid `Open -> Acknowledged -> Resolved` flow
  - rejecting `Open -> Resolved` (`409`) and re-acknowledging/re-resolving (`409`)
  - `engineer` resolving own incident succeeds, resolving another user's incident returns `403`
  - `admin` resolving any `Acknowledged` incident succeeds
  - `admin` assigning/reassigning an `Acknowledged` incident succeeds; assigning an `Open` or `Resolved` incident returns `409`; invalid/missing target user returns `400`/`404`
  - `engineer` blocked from `PATCH /assign` and `GET /api/users` (`403`)
  - concurrent `Promise.all` requests verify only one atomic transition wins and timeline has no duplicate transition entries
  - timeline entries contain accurate `action`, `by`, and `at`

**Not in this phase:** Incident query filters, dashboard summary endpoint, severity counts, average time to resolve, `README.md`.

**Exit check:** Full lifecycle, permissions, reassignment, concurrency safety, and timeline work in UI and API, and `transitions.test.js` passes.

---

## Phase 4 — Dashboard & Filtering

**Goal:** Live metrics dashboard and incident filtering by status, severity, and service.

**In scope:**
- Add query filter support (`status`, `severity`, `service`) and validation to `GET /api/incidents`
- Stats route & controller (`statsRoutes.js` / `statsController.js`): `GET /api/stats` (MongoDB aggregation returning `openBySeverity`, `totalOpen`, `totalAcknowledged`, `totalResolved`, `resolvedCount`, `avgTimeToResolveMs`, and distinct `services`; supports optional `severity` and `service` filters)
- React UI: `DashboardPage` with severity open-count cards (`SEV1`, `SEV2`, `SEV3`), formatted Average Time to Resolve (`—` when `null`), status counts, and filter controls (`status`, `severity`, `service`) updating the incident list and stats
- `tests/stats.test.js`: open count by severity accuracy, `avgTimeToResolveMs` calculation (including `null` when zero resolved incidents), combined filters on both `/api/incidents` and `/api/stats`, and `400` on invalid filter values

**Not in this phase:** Test gap hardening across earlier phases, production build audit, security checklist, `README.md`.

**Exit check:** Dashboard cards, MTTR, and filters work in UI and API, and `stats.test.js` passes.

---

## Phase 5 — Testing Verification & README

**Goal:** Final quality check across all existing tests, production build check, hygiene/secrets audit, and submission-ready `README.md` (no new product features).

**In scope:**
- Audit all API test suites for missing edge cases, isolation, and repeatability; add any missing regression tests
- Run the full Jest + Supertest suite and verify every test passes
- Run `client` production build (`npm run build`) and verify it succeeds cleanly
- Audit repository hygiene: no hardcoded secrets, `.env` untracked, `.env.example` matches code, no stray debug logs or unused code
- Write root `README.md` covering overview, stack, folder structure, setup & env vars, seeding admin, running locally, running tests, API contract summary, role matrix, key design decisions (atomic transitions, central errors, MTTR definition), and known limitations
- Final update to [PROGRESS.md](./PROGRESS.md) and [CODE0_LOG.md](./CODE0_LOG.md)

**Not in this phase:** Any new application features or scope expansion beyond [PRD.md](./PRD.md).

**Exit check:** Full API test suite passes, client builds cleanly, hygiene check is clean, and `README.md` is complete and accurate.
