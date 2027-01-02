# Progress — IncidentDesk

Updated at the end of every phase.

---

## UI Bug Fixes & UX Polish Pass (Complete)

- **Status:** Complete (2027-01-02).
- **What was done:**
  - Added `ScrollToTop` on route changes (`client/src/App.jsx`), `Escape`-to-close mobile drawer, active `/incidents` sidebar highlight on detail views, and `INC-XXXXX` short-ID breadcrumbs (`client/src/components/Layout.jsx`).
  - Fixed the misleading Command Center subtitle count when KPI filters are active, made `Open SEV1`/`SEV2`/`SEV3` KPI tiles clickable filters with smooth scroll to the queue, and fixed the confusing `Open` button label on resolved/acknowledged rows (now `View →`) in `DashboardPage.jsx` and `IncidentListPage.jsx`.
  - Added role-awareness ownership tags (`Yours`, `Admin override`, `Read-only`), quick **`Resolve`** action buttons on `Acknowledged` rows and Kanban cards for permitted users, `Resolved in Xm` duration chips on resolved Kanban cards, search clear (`×`) buttons, and `.is-refetching` opacity feedback.
  - Added `autoFocus` and `Ctrl+Enter`/`⌘+Enter` submit shortcut on `CreateIncidentPage.jsx`, connected horizontal progress lines between lifecycle stepper nodes and dismissible/auto-hiding action banners on `IncidentDetailPage.jsx`, and role-tinted Quick Demo Access cards on `LoginPage.jsx`.
  - Refined ambient background gradients, stacked card elevation, KPI hover tints, subtle pulsing dot on `Open` badges, and responsive toolbar wrapping at medium/mobile widths in `client/src/index.css`.
- **Verification:** `cd client && npm run build` succeeded cleanly (`54` modules transformed). Interactive browser screenshot check was not performed (Chrome remote debugging unavailable).

---

## Render + Vercel Deployment Configuration (Complete)

- **Status:** Complete (2027-01-02).
- **What was done:**
  - Added root `render.yaml` Blueprint for `server/` (`runtime: node`, Node `22`, `buildCommand: npm ci`, `startCommand: npm start`, `healthCheckPath: /api/health`, auto-generated `JWT_SECRET`, `sync: false` for `MONGO_URI` and `CLIENT_ORIGIN`).
  - Added `client/vercel.json` with SPA catch-all rewrite to `/index.html` for React Router deep links.
  - Added `"engines": { "node": ">=20.19.0" }` to `server/package.json` for Mongoose 9 compatibility on Render.
  - Hardened `server/src/app.js` with `app.set("trust proxy", 1)` and comma-separated, trailing-slash-normalized `CLIENT_ORIGIN` CORS matching (allowing requests without an `Origin` header for health checks).
  - Updated `server/src/server.js` to bind `0.0.0.0`, log the connected database name, and handle `SIGTERM`/`SIGINT` graceful shutdown cleanly.
  - Added Render + Vercel deployment instructions (including Atlas Network Access and free-tier cold-start note) to `README.md`.
- **Verification:** `server` `npm ci --dry-run`, `client` `npm ci --dry-run`, `client/vercel.json` JSON parse, CORS check, `requestLogging.test.js`, and `client` `npm run build` executed cleanly. Actual cloud deploys to Render and Vercel were not performed from this environment.

---

## Fresh Start — DB Reset, Seed & Test-DB Env Removal, Built-in Demo Accounts (Complete)

- **Status:** Complete (2027-01-02).
- **What was done:**
  - Dropped `incidentdesk`, `test`, and `incidentdesk_test` databases for a clean cluster reset, then inserted two dedicated demo accounts directly in `incidentdesk.users` (with unique `email` index): `Demo Admin` (`admin@incidentdesk.dev`) and `Demo Engineer` (`engineer@incidentdesk.dev`).
  - Removed `server/src/scripts/seed.js`, the `seed` npm script in `server/package.json`, `MONGO_URI_TEST` / `ADMIN_*` / `ENGINEER_*` from `server/.env` and `server/.env.example`, and `VITE_DEMO_*` from `client/.env` and `client/.env.example`.
  - Updated `client/src/pages/LoginPage.jsx` **Quick Demo Access** panel to display the two dedicated demo credentials with one-click sign-in directly (no `VITE_DEMO_*` env vars required).
  - Updated `server/tests/setup.js` so DB-backed suites cleanly fail with an explicit disabled message unless `MONGO_URI_TEST` is re-configured.
  - Updated `README.md`, `docs/CODE0_LOG.md`, and `dev-records/CURRENT.md`.
- **Verification:** Database reset & demo user creation confirmed in `incidentdesk.users`; `client` production build passed; standalone `requestLogging.test.js` passed (4/4); DB-backed Jest suites disabled until `MONGO_URI_TEST` is re-configured.

---

## Recruiter Demo Quick Login & Optional Engineer Seed (Complete)

- **Status:** Complete (2027-01-02).
- **What was done:**
  - Extended `server/src/scripts/seed.js` with optional, idempotent demo engineer seeding (`ENGINEER_NAME`, `ENGINEER_EMAIL`, `ENGINEER_PASSWORD`) while refusing role changes if an email already exists under another role.
  - Added optional `ENGINEER_*` template vars to `server/.env.example` and optional commented `VITE_DEMO_*` template vars to `client/.env.example`.
  - Added an env-driven **Quick Demo Access** panel to `client/src/pages/LoginPage.jsx` with one-click Admin and Engineer login buttons (hidden automatically when env vars are unset; zero hardcoded credentials in source control) and matching styles in `client/src/index.css`.
  - Documented setup and security caveat (`VITE_*` vars are embedded in client bundles) in `README.md`.
- **Verification:** Re-ran `cd server && npm run seed` (idempotent skip for existing admin; engineer vars not set in local `.env` so engineer seeding stayed skipped) and `cd client && npm run build` (passed).

---

## UI Refresh — Incident Command Workbench (Complete)

- **Status:** Complete (2027-01-02).
- **What was done:**
  - Replaced the initial basic layout with a ground-up Incident Command Workbench UI using zero new npm dependencies (custom inline SVG icons in `client/src/components/Icons.jsx`, deterministic initials avatars in `Avatar.jsx`, Inter + JetBrains Mono typography with tabular numerals).
  - Rebuilt `Layout.jsx` with a dark obsidian command sidebar, mobile drawer, live open-incident counter badge synced via `incidentdesk:updated` events, live health status dot/pill, breadcrumb bar, and `N` keyboard shortcut to report an incident.
  - Rebuilt `LoginPage.jsx` and `SignupPage.jsx` as split-screen editorial pages with a dark incident showcase panel and password visibility toggles.
  - Rebuilt `DashboardPage.jsx` with a critical SEV1 alert banner, KPI bento cards with share bars, pure-CSS lifecycle distribution and open-load-by-service interactive charts, segmented status tabs, client-side search, and inline quick `Acknowledge`.
  - Rebuilt `IncidentListPage.jsx` with List/Kanban Board view toggle, search, filters, and quick `Acknowledge`.
  - Rebuilt `CreateIncidentPage.jsx` with existing-service quick-pick chips, visual severity tiles, character meter, and live queue card preview.
  - Rebuilt `IncidentDetailPage.jsx` with copyable `INC-XXXXX` short ID, 3-step visual lifecycle stepper, command action bar, properties inspector, and iconized audit timeline.
  - Rebuilt `HealthPage.jsx` as a Statuspage view with client-side round-trip latency readout, last-checked timestamp, and manual re-check button.
- **Verification:** `cd client && npm run build` succeeded (`54` modules transformed). Backend API server started cleanly and logged API + MongoDB healthy. Interactive Chrome inspection could not run because Chrome remote debugging (`DevToolsActivePort`) was unavailable on this machine.

---

## Phase 5 — Testing Verification & README (Complete)

- **Status:** Complete (2027-01-02).
- **What was done:**
  - Verified all 6 Jest + Supertest API test suites (30 tests total), including edge cases (invalid JSON, 12-char non-hex ObjectIds, deleted-user tokens, concurrent `Promise.all` atomic transitions, query-operator injection).
  - Verified `npm run seed` idempotency across two consecutive runs.
  - Ran `client` production build and confirmed `0 vulnerabilities` in `npm audit` for both `server/` and `client/`.
  - Audited repository hygiene (`git ls-files "*env*"`, `git diff --check`, secret regex scan across `server/src` and `client/src`).
  - Wrote root [README.md](../README.md) with setup, env vars, seeding, running, testing, API summary, role matrix, design decisions, and limitations.
  - Updated [CODE0_LOG.md](./CODE0_LOG.md), `dev-records/CURRENT.md`, and `dev-records/phase-0.md`–`phase-5.md`.
- **Verification:** `npm test -- --runInBand` (6 suites / 30 tests passed), `npm run build` (passed in `999ms`), `npm run seed` x2 (exit `0`), `npm audit` (0 vulnerabilities in server and client), `git diff --check` (clean). Interactive browser smoke test was not performed.
- **Known notes:** Pre-existing `.code0/tasks/6b34d4a01e966c2ba1d8ce92.md` still has merge conflict markers from earlier commits (left untouched). `client/dist/` was previously tracked in git and rebuilt locally.

---

## Phase 4 — Dashboard & Filtering (Complete)

- **Status:** Complete (2027-01-02).
- **What was done:**
  - Extended `server/src/utils/validate.js` with `validateIncidentFilters` rejecting invalid enums, overly long strings, and non-string query operators.
  - Added `status`, `severity`, and `service` filtering to `GET /api/incidents`.
  - Added `server/src/controllers/statsController.js` and `server/src/routes/statsRoutes.js` implementing `GET /api/stats` with MongoDB `$facet` aggregation (`openBySeverity`, `totalOpen`, `totalAcknowledged`, `totalResolved`, `resolvedCount`, `avgTimeToResolveMs`, and sorted distinct `services`).
  - Built `client/src/pages/DashboardPage.jsx`, added filter bar to `IncidentListPage.jsx`, and added `client/src/utils/format.js` for human-readable MTTR and timestamps.
  - Added `server/tests/stats.test.js` (4 tests).
- **Verification:** All 4 tests in `tests/stats.test.js` passed as part of the full server suite; client production build passed.

---

## Phase 3 — Status Flow, Reassignment & Timeline (Complete)

- **Status:** Complete (2027-01-02).
- **What was done:**
  - Added `timeline` subdocument array (`{ action, by, at }`) to `server/src/models/Incident.js`, recording `{ action: "created", by, at }` on creation and populating `timeline.by`.
  - Added `server/src/controllers/userController.js` and `server/src/routes/userRoutes.js` (`GET /api/users`, admin only).
  - Implemented atomic `findOneAndUpdate(..., { returnDocument: "after" })` handlers for `PATCH /api/incidents/:id/acknowledge`, `PATCH /api/incidents/:id/resolve`, and `PATCH /api/incidents/:id/assign`.
  - Updated `client/src/pages/IncidentDetailPage.jsx` with Acknowledge, role/assignee-aware Resolve, admin-only Reassign dropdown, `409` auto-refresh, and chronological audit timeline.
  - Added `server/tests/transitions.test.js` (6 tests, including concurrent `Promise.all` checks).
- **Verification:** All 6 tests in `tests/transitions.test.js` passed as part of the full server suite; client production build passed.

---

## Phase 2 — Incident Create, List & View (Complete)

- **Status:** Complete (2027-01-02).
- **What was done:**
  - Added `server/src/models/Incident.js` with core fields and indexes (`{ status: 1, severity: 1 }`, `{ service: 1 }`, `{ assignee: 1 }`, `{ createdAt: -1 }`).
  - Added `server/src/utils/serialize.js` and incident/ObjectId validation helpers in `server/src/utils/validate.js`.
  - Added `server/src/controllers/incidentController.js` and `server/src/routes/incidentRoutes.js` (`POST /api/incidents`, `GET /api/incidents`, `GET /api/incidents/:id`).
  - Built `Layout.jsx`, `StatusBadge.jsx`, `CreateIncidentPage.jsx`, `IncidentListPage.jsx`, and `IncidentDetailPage.jsx`.
  - Added `server/tests/incidents.test.js` (5 tests).
- **Verification:** All 5 tests in `tests/incidents.test.js` passed as part of the full server suite; client production build passed.

---

## Phase 1 — Authentication, Roles & Seed Script (Complete)

- **Status:** Complete (2027-01-02).
- **What was done:**
  - Installed `bcryptjs` and `jsonwebtoken` (`server/`) and `react-router-dom` (`client/`).
  - Added `User` model (`passwordHash` with `select: false`), `utils/jwt.js` (fail-fast `JWT_SECRET` check in `server.js`), `middleware/auth.js` (`requireAuth`, `requireRole`), and JWT/invalid-JSON mapping in `errorHandler.js`.
  - Added `authController.js` and `authRoutes.js` (`POST /api/auth/register` forcing `engineer`, `POST /api/auth/login`, `GET /api/auth/me`).
  - Added idempotent admin seed script `server/src/scripts/seed.js` (`npm run seed`).
  - Built client auth layer (`api/client.js`, `AuthContext.jsx`, `ProtectedRoute.jsx`, `LoginPage.jsx`, `SignupPage.jsx`) and kept the Phase 0 health monitor at `/health` (`HealthPage.jsx`).
  - Added `server/tests/auth.test.js` (8 tests) and `server/tests/helpers.js`.
- **Verification:** All 8 tests in `tests/auth.test.js` passed; `npm run seed` created the admin on run 1 and skipped cleanly on run 2; client production build passed.

---

## Phase 0 — Setup & Scaffolding (Complete)

- **Status:** Complete (2027-01-02; initial scaffold created 2026-12-30 by Code0, completed and verified 2027-01-02 by Antigravity).
- **What was done:**
  - Initial scaffold (2026-12-30): Express/Mongoose server setup, centralized error handling, `/api/health`, environment examples, Vite health screen, and Winston/Morgan/Chalk request logging.
  - Completion fixes (2027-01-02): Added `"testTimeout": 30000` in `server/package.json` Jest config so remote `MONGO_URI_TEST` connections do not time out at 5s; upgraded `mongoose` from `^8.9.5` to `^9.14.2` to resolve the two critical `mongodb` driver advisories; added `clearCollections` helper to `server/tests/setup.js`.
- **Verification:** `tests/health.test.js` (3 tests) and `tests/requestLogging.test.js` (4 tests) passed; `npm audit` reports `0 vulnerabilities` in both `server/` and `client/`; client production build passed.

---

## Documentation Alignment (Pre-Phase 0)

- **Status:** Complete — awaiting explicit approval to start Phase 0 (no code written).
- **What was done:**
  - Read all 6 files in `docs/` and compared them against the finalized data-model and API decisions.
  - Updated docs to resolve five differences:
    1. `POST /api/auth/signup` -> `POST /api/auth/register`.
    2. `timeline` entries `{ action, actor, message, timestamp }` -> `{ action, by, at }`.
    3. `PATCH /api/incidents/:id/assign` restricted to `Acknowledged` incidents only (rejecting both `Open` and `Resolved` with `409`).
    4. Simplified `PATCH /api/incidents/:id/acknowledge` to a single atomic `findOneAndUpdate({ _id, status: 'Open' }, ...)` (since `Open` incidents are always unassigned now).
    5. `GET /api/dashboard/summary` -> `GET /api/stats` (`statsRoutes.js`, `statsController.js`, `stats.test.js`) and filters narrowed to `status`, `severity`, and `service` (removed `assignee` filter).
  - No application code, `package.json`, `.env`, or tests were written yet.
- **Files changed:**
  - [PRD.md](./PRD.md)
  - [ARCHITECTURE.md](./ARCHITECTURE.md)
  - [PHASES.md](./PHASES.md)
  - [PROGRESS.md](./PROGRESS.md)
  - [CODE0_LOG.md](./CODE0_LOG.md)
- **How to test:**
  - No runnable code or automated tests exist yet.
  - Confirm the updated docs match your decisions before approving Phase 0.
- **Known issues / open decisions:**
  - **Test DB strategy (confirm before Phase 0):** Confirm whether Jest + Supertest should connect to a local/remote `MONGO_URI_TEST` instance or use `mongodb-memory-server` as a devDependency.
  - **Dashboard definition (confirm before Phase 4):** `openBySeverity` is currently specified as counting strictly `status === 'Open'` incidents (with `totalAcknowledged` and `totalResolved` also returned). Confirm if you prefer `Open + Acknowledged` (unresolved) instead.
  - **Assign dropdown targets (confirm before Phase 3):** `GET /api/users` returns all users (`engineer` and `admin`) so admins can assign to either role. Confirm if assignment should allow engineers only.

---

## Documentation Setup (Pre-Phase 0)

- **Status:** Complete — awaiting user review and approval before starting Phase 0.
- **What was done:**
  - Confirmed workspace was empty.
  - Created the 6 project rule and documentation files under `docs/`.
  - No application code, `package.json`, `.env`, or tests have been written yet.
- **Files changed:**
  - [RULES.md](./RULES.md)
  - [PRD.md](./PRD.md)
  - [ARCHITECTURE.md](./ARCHITECTURE.md)
  - [PHASES.md](./PHASES.md)
  - [PROGRESS.md](./PROGRESS.md)
  - [CODE0_LOG.md](./CODE0_LOG.md)
- **How to test:**
  - No runnable code or automated tests exist yet.
  - Review the six docs for scope, permissions, atomic transition rules, API contract, and phase boundaries before approving Phase 0.
- **Known issues / open decisions:**
  - **Test DB strategy (confirm before Phase 0):** Confirm whether Jest + Supertest should connect to a local/remote `MONGO_URI_TEST` instance or use `mongodb-memory-server` as a devDependency.
  - **Dashboard definition (confirm before Phase 4):** `openBySeverity` is currently specified as counting strictly `status === 'Open'` incidents (with `totalAcknowledged` and `totalResolved` also returned). Confirm if you prefer `Open + Acknowledged` (unresolved) instead.
  - **Acknowledge auto-assign rule (confirm before Phase 3):** Acknowledging an unassigned `Open` incident assigns it to the acknowledging user; acknowledging an already-assigned `Open` incident preserves the existing assignee. Confirm if you want different behavior.
  - **Reassign targets (confirm before Phase 3):** `GET /api/users` returns all users (`engineer` and `admin`) so admins can reassign to either role. Confirm if reassignment should allow engineers only.
