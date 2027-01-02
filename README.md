# IncidentDesk

**IncidentDesk** is a full-stack production incident tracker built with Node.js, Express, MongoDB/Mongoose, and React/Vite. Engineering teams can report, track, acknowledge, reassign, and resolve incidents with role-based permissions, atomic MongoDB state transitions, a chronological audit timeline, and live response metrics.

## Stack

- **Database:** MongoDB + Mongoose (`^9.14.2`)
- **Backend:** Node.js + Express (`^4.21.2`, JavaScript)
- **Authentication:** Stateless JWT (`jsonwebtoken`) + `bcryptjs` password hashing
- **Logging:** Winston + Morgan + Chalk (route templates only; no bodies, tokens, or raw params)
- **Frontend:** React 18 + React Router + Vite (JavaScript, plain CSS)
- **Testing:** Jest + Supertest

## Folder Structure

```text
Frigga Clouds/
├── client/
│   ├── src/
│   │   ├── api/client.js              # Fetch wrapper attaching Bearer token
│   │   ├── components/
│   │   │   ├── Layout.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── StatusBadge.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── CreateIncidentPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── HealthPage.jsx
│   │   │   ├── IncidentDetailPage.jsx
│   │   │   ├── IncidentListPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── SignupPage.jsx
│   │   ├── utils/format.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── incidentController.js
│   │   │   ├── statsController.js
│   │   │   └── userController.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   ├── errorHandler.js
│   │   │   └── requestLogger.js
│   │   ├── models/
│   │   │   ├── Incident.js
│   │   │   └── User.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── healthRoutes.js
│   │   │   ├── incidentRoutes.js
│   │   │   ├── statsRoutes.js
│   │   │   └── userRoutes.js
│   │   ├── utils/
│   │   │   ├── AppError.js
│   │   │   ├── asyncHandler.js
│   │   │   ├── jwt.js
│   │   │   ├── logger.js
│   │   │   ├── serialize.js
│   │   │   └── validate.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   ├── auth.test.js
│   │   ├── health.test.js
│   │   ├── helpers.js
│   │   ├── incidents.test.js
│   │   ├── requestLogging.test.js
│   │   ├── setup.js
│   │   ├── stats.test.js
│   │   └── transitions.test.js
│   ├── .env.example
│   └── package.json
├── dev-records/
└── docs/
```

## Setup & Environment Variables

Install dependencies in both packages:

```bash
cd server && npm install
cd ../client && npm install
```

Copy the example environment files and populate them locally (never commit `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### `server/.env`

| Variable | Description |
| --- | --- |
| `PORT` | HTTP server port (default `5000`) |
| `MONGO_URI` | MongoDB connection string for the app (include an explicit database name such as `/incidentdesk`) |
| `JWT_SECRET` | Strong secret for signing and verifying JWTs (required; the server refuses to start without it) |
| `JWT_EXPIRES_IN` | Token lifetime (e.g., `1d`) |
| `CLIENT_ORIGIN` | Allowed CORS origin (e.g., `http://localhost:5173`) |

### `client/.env`

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | Base URL of the API (e.g., `http://localhost:5000/api`) |

## Demo Accounts (Recruiter Quick Access)

The `incidentdesk` database starts clean with two dedicated demo accounts, also shown as one-click cards on `/login`:

| Role | Email | Password |
| --- | --- | --- |
| `admin` | `admin@incidentdesk.dev` | `Admin@1234` |
| `engineer` | `engineer@incidentdesk.dev` | `Engineer@1234` |

Public signup (`/signup`) still always creates accounts with `role: "engineer"` and ignores any client-supplied `role` field.

> **Security note:** These credentials are strictly for local/demo evaluation. Never reuse them in production.

## Running Locally

Start the backend API (from `server/`):

```bash
cd server
npm start
```

Start the frontend dev server (from `client/`):

```bash
cd client
npm run dev
```

Build the frontend for production:

```bash
cd client
npm run build
```

## Deployment (Render Backend + Vercel Frontend)

The repo includes [render.yaml](./render.yaml) (Node 22 web service Blueprint) and [client/vercel.json](./client/vercel.json) (SPA rewrite so deep routes like `/incidents/:id` and `/health` don't 404 on refresh).

### 1. Deploy the API on Render
1. Ensure **MongoDB Atlas → Network Access** allows Render's outbound connections (e.g., `0.0.0.0/0` for free/dynamic IPs).
2. Create a new **Blueprint** (or **Web Service**) on Render pointing to this repository:
   - **Root Directory:** `server`
   - **Build Command:** `npm ci`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
   - **Node Version:** `22` (`server/package.json` specifies `>=20.19.0` for Mongoose 9)
3. Set Render environment variables:
   - `NODE_ENV`: `production`
   - `JWT_EXPIRES_IN`: `1d`
   - `JWT_SECRET`: auto-generated strong secret (or your own random secret)
   - `MONGO_URI`: your Atlas URI including `/incidentdesk`
   - `CLIENT_ORIGIN`: set this after Step 2 (supports comma-separated origins; trailing slashes are ignored)
4. Copy the live backend URL (e.g., `https://incidentdesk-api.onrender.com`).

### 2. Deploy the Frontend on Vercel
1. Import this repository in Vercel with:
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. Add environment variable:
   - `VITE_API_URL`: `https://<your-render-service>.onrender.com/api`
3. Deploy and copy your Vercel URL (e.g., `https://incidentdesk.vercel.app`).
4. Paste that Vercel URL (or `https://incidentdesk.vercel.app,http://localhost:5173`) into `CLIENT_ORIGIN` on Render and trigger a redeploy/save.

> **Note:** On Render's free tier, the backend sleeps after inactivity; the first request after idle takes ~30–60s to wake up. Check `https://<your-render-service>.onrender.com/api/health` if the first login seems slow.

Useful frontend routes:
- `/` — Incident dashboard (metrics, MTTR, filters, incident feed)
- `/incidents` — Incident directory with status/severity/service filters
- `/incidents/new` — Report a new incident
- `/incidents/:id` — Incident detail, lifecycle actions, admin reassignment, audit timeline
- `/health` — Public API and MongoDB service health monitor
- `/login` / `/signup` — Authentication screens

## Running Tests

`requestLogging.test.js` runs standalone with no database:

```bash
cd server
npx jest tests/requestLogging.test.js
```

The other 5 database-backed API suites (`health`, `auth`, `incidents`, `transitions`, `stats`) are intentionally disabled until `MONGO_URI_TEST` is configured to point at a separate isolated test database:

```bash
# Add MONGO_URI_TEST=<isolated-test-db-uri> in server/.env, then run:
cd server
npm test -- --runInBand
```

The backend suite covers 6 files / 30 tests:
- `health.test.js` — healthy `200`, degraded `503` on ping failure, central `404` shape
- `requestLogging.test.js` — route templates, unmatched routes, status/duration, secret redaction
- `auth.test.js` — registration, role-escalation protection, duplicate email `409`, validation `400`, login, `/me` with valid/missing/invalid/expired/deleted-user tokens, malformed JSON `400`
- `incidents.test.js` — auth guard, create with initial `created` timeline entry, ignoring injected status/assignee, validation `400`, newest-first ordering, detail `200`/`400`/`404`
- `transitions.test.js` — full `Open -> Acknowledged -> Resolved` lifecycle, `409` on invalid jumps/repeats, engineer `403` on non-owned incident, admin override & reassignment, `GET /api/users` RBAC, concurrent `Promise.all` atomicity checks
- `stats.test.js` — auth guard, empty DB `null` MTTR, strict `Open` severity counts, exact MTTR mean calculation, combined filters, `400` on invalid values and query-operator injection

## Role Matrix

| Action | `engineer` | `admin` |
| --- | :---: | :---: |
| Register (`POST /api/auth/register`) — always creates `engineer` | Public | Public |
| Log in / view own profile (`/api/auth/me`) | Yes | Yes |
| Create incident / view list, detail, timeline, dashboard stats | Yes | Yes |
| Acknowledge an `Open` incident | Yes | Yes |
| Resolve an `Acknowledged` incident assigned to self | Yes | Yes |
| Resolve an `Acknowledged` incident assigned to someone else | No (`403`) | Yes |
| Assign/reassign an `Acknowledged` incident | No (`403`) | Yes |
| List users (`GET /api/users`) | No (`403`) | Yes |

## API Contract Summary

All endpoints live under `/api`. Protected routes require `Authorization: Bearer <token>`. Errors follow a consistent shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable message",
    "details": [{ "field": "severity", "message": "Must be SEV1, SEV2, or SEV3." }]
  }
}
```

| Method & Path | Auth / Role | Purpose |
| --- | --- | --- |
| `GET /api/health` | Public | Reports API and MongoDB ping health (`200` / `503`) |
| `POST /api/auth/register` | Public | Register a new `engineer` account (`201`) |
| `POST /api/auth/login` | Public | Authenticate and return `{ token, user }` (`200`) |
| `GET /api/auth/me` | Required | Return the authenticated user (`200`) |
| `POST /api/incidents` | Required | Create an `Open`, unassigned incident with initial `created` timeline entry (`201`) |
| `GET /api/incidents` | Required | List incidents newest first; supports `?status=&severity=&service=` (`200`) |
| `GET /api/incidents/:id` | Required | Fetch one incident with populated `createdBy`, `assignee`, and `timeline.by` (`200`) |
| `PATCH /api/incidents/:id/acknowledge` | Required | Atomic `Open -> Acknowledged`; assigns actor and appends timeline (`200`/`409`) |
| `PATCH /api/incidents/:id/resolve` | Required | Atomic `Acknowledged -> Resolved`; owner or admin (`200`/`403`/`409`) |
| `PATCH /api/incidents/:id/assign` | `admin` | Atomic reassign on `Acknowledged` incidents only (`200`/`403`/`404`/`409`) |
| `GET /api/users` | `admin` | List all users (`id`, `name`, `email`, `role`) for reassignment (`200`/`403`) |
| `GET /api/stats` | Required | Aggregation stats: `openBySeverity`, status totals, `resolvedCount`, `avgTimeToResolveMs`, sorted `services`; supports `?severity=&service=` (`200`) |

## Key Design Decisions

- **Atomic transitions:** Every state change and reassignment uses a single conditional `Incident.findOneAndUpdate(filter, update, { returnDocument: "after" })` operation. State preconditions, field updates, and `timeline` appends commit together on the document, preventing double transitions, skipped states, wrong-assignee resolves, and duplicate timeline entries under concurrency.
- **Strict one-way lifecycle:** `Open -> Acknowledged -> Resolved`. Reassignment is restricted to `Acknowledged` incidents so `Open` incidents remain unassigned until acknowledged and `Resolved` incidents remain immutable.
- **Centralized error handling:** One Express middleware maps `AppError`, invalid JSON (`400`), Mongoose `CastError` (`400`), `ValidationError` (`400`), duplicate key `11000` (`409`), JWT errors (`401`), and unexpected failures (`500` generic message without stack traces).
- **MTTR & open counts:** `openBySeverity` counts strictly `status === "Open"` incidents. `avgTimeToResolveMs` is the rounded mean of `(resolvedAt - createdAt)` in milliseconds across `Resolved` incidents (or `null` when zero are resolved), computed inside MongoDB via `$facet`.
- **Safe logging & secrets:** Winston + Morgan log method, route template, status, and response duration only (never request/response bodies, Authorization headers, query strings, or raw path IDs). `JWT_SECRET` has no hardcoded fallback and is checked at startup.
- **Mongoose 9 upgrade:** Upgraded `mongoose` from `^8.9.5` to `^9.14.2` to pull the patched `mongodb` driver and resolve the two critical dependency advisories reported during initial Phase 0 setup (`npm audit` reports `0 vulnerabilities` in both `server` and `client`).

## Known Limitations

Per the PRD out-of-scope list, IncidentDesk intentionally does not include:
- Editing incident core fields or deleting/reopening incidents
- Comments, attachments, or rich-text/Markdown rendering
- Real-time push updates (WebSockets/SSE) or external alerting (email/Slack/PagerDuty/SMS)
- Password reset, email verification, refresh tokens, OAuth/SSO, or MFA
- Multi-tenant teams, on-call schedules, escalation policies, or user-management UI
- Pagination beyond listing sorted records, bulk actions, CSV/PDF export, or dark mode
- Docker/Kubernetes/CI pipelines or TypeScript migration

Additional operational notes:
- `client/dist/` was committed in an earlier repository snapshot before `.gitignore` rules were added; rebuilding updates it locally.
- On remote MongoDB connections, first-run request latency depends on network RTT. Express resets `req.baseUrl` when a sub-router forwards an error to error middleware, so error request logs may print the sub-route template (e.g., `POST /register 409`) without raw parameters or sensitive data.
