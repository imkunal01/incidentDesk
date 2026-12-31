# Progress — IncidentDesk

Updated at the end of every phase.

---

## Phase 0 — Setup & Scaffolding (Complete)

- **Status:** Complete; server/client scaffold and health endpoint have been added and verified.
- **What was done:**
  - Added Express/Mongoose server setup, centralized error handling, `/api/health`, and environment examples.
  - Added a Vite health screen and per-service API/MongoDB health reporting.
  - Added Winston/Morgan/Chalk request logging; logs route templates rather than raw path values.
  - Changed startup so the API binds before the initial MongoDB connection attempt, allowing `/api/health` to report degraded service state if MongoDB is unavailable.
- **Verification:** `cd server && npm test -- --runInBand` passed (2 suites, 7 tests) with the configured `MONGO_URI_TEST`. `cd client && npm run build` passed. `git diff --check` passed.
- **Known issues / open decisions:** npm initially reported two critical MongoDB driver advisories; Phase 1 upgraded the driver line and the full npm audit now reports 0 vulnerabilities.

---

## Phase 1 — Authentication & Roles (Complete)

- **Status:** Complete; Phase 1 exit checks passed.
- **What was done:** Added the User model, validated register/login/me endpoints, password hashing, HS256 JWTs with a required 32-byte secret and 24-hour maximum expiry, per-IP auth rate limiting, an idempotent admin seed, and React auth/session screens. Upgraded Mongoose/MongoDB driver to patched versions after the dependency audit.
- **Verification:** `cd server && npm test -- --runInBand` passed (3 suites, 23 tests). `cd client && npm run build` passed. `npm run seed` succeeded twice against the explicitly selected test database. Headless Edge signup/login/session-restore/logout flow passed. Live auth endpoints throttled after 10 invalid attempts. `npm audit --audit-level=critical` reported 0 vulnerabilities. `git diff --check` passed.
- **Operational notes:** The limiter uses in-memory per-IP counters; proxy deployments need correct trusted-proxy settings and multiple instances need a shared store. The stateless Bearer UI stores tokens in localStorage, so prevent XSS. The seed command writes to `MONGO_URI`; select its target intentionally.
- **Next:** Wait for explicit user approval before starting Phase 2.

---

## Phase 2 — Incident Create, List & View (Complete)

- **Status:** Complete; Phase 2 exit checks passed.
- **What was done:** Added the Incident Mongoose model and phase-2 indexes, validated create incident input and ObjectIds, protected create/list/detail API routes, and population of incident reporter/assignee. Added the React layout, status/severity badges, create form, newest-first incident list, and read-only incident detail view.
- **Verification:** `cd server && npm test -- --runInBand` passed (4 suites, 28 tests). `cd client && npm run build` passed. `git diff --check` passed.
- **Scope boundary:** No timeline entries/actions, reassignment, filters, or dashboard metrics were added in this phase.
- **Next:** Wait for explicit user approval before starting Phase 3.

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
