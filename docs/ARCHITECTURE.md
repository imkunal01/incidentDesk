# Architecture — IncidentDesk

## Architectural Principles

- Keep backend flow direct and easy to trace: `routes -> controllers -> models`.
- Centralize error handling in one Express error middleware using a small `AppError` helper.
- Log each HTTP request with Morgan through Winston, including timestamp, method, path, status, and response duration; use Chalk for colored console output.
- Do not log request/response bodies, authorization headers, cookies, or credentials.
- Validate all inputs on the server using small explicit helper functions in `server/src/utils/validate.js` (no unnecessary validation libraries).
- Use conditional atomic MongoDB `findOneAndUpdate` operations for every status change and reassignment.
- Use minimal dependencies (no ORM wrappers, no Axios, no UI component libraries, no state-management libraries beyond React Context).

## Folder Structure

```text
Frigga Clouds/
├── docs/
│   ├── RULES.md
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── PHASES.md
│   ├── PROGRESS.md
│   └── CODE0_LOG.md
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js                # Mongoose connection helper
│   │   ├── middleware/
│   │   │   ├── requestLogger.js     # Morgan request metadata through Winston
│   │   │   ├── auth.js              # requireAuth, requireRole
│   │   │   └── errorHandler.js      # notFoundHandler, central errorHandler
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── incidentController.js
│   │   │   ├── userController.js
│   │   │   └── statsController.js
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   └── Incident.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── incidentRoutes.js
│   │   │   ├── userRoutes.js
│   │   │   └── statsRoutes.js
│   │   ├── scripts/
│   │   │   └── seed.js              # Idempotent admin seed script
│   │   ├── utils/
│   │   │   ├── logger.js            # Timestamped, colored Winston logger
│   │   │   ├── AppError.js
│   │   │   ├── asyncHandler.js
│   │   │   └── validate.js
│   │   ├── app.js                   # Express app (exported for Supertest)
│   │   └── server.js                # Loads env, connects DB, starts listener
│   ├── tests/
│   │   ├── setup.js                 # Test DB connect/cleanup/teardown helpers
│   │   ├── health.test.js
│   │   ├── requestLogging.test.js
│   │   ├── auth.test.js
│   │   ├── incidents.test.js
│   │   ├── transitions.test.js
│   │   └── stats.test.js
│   ├── .env.example
│   └── package.json
├── client/
│   ├── src/
│   │   ├── api/
│   │   │   └── client.js            # Thin fetch wrapper attaching Bearer token
│   │   ├── components/
│   │   │   ├── Layout.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── StatusBadge.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── SignupPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── IncidentListPage.jsx
│   │   │   ├── CreateIncidentPage.jsx
│   │   │   └── IncidentDetailPage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── .env.example
│   ├── vite.config.js
│   └── package.json
├── .gitignore
├── package.json                     # Optional convenience scripts
└── README.md                        # Added in Phase 5
```

> Files are introduced only in the phase that owns them (see [PHASES.md](./PHASES.md)).

## Planned Dependencies

- **Server runtime:** `express`, `mongoose`, `cors`, `dotenv`, `bcryptjs`, `jsonwebtoken`, `express-rate-limit`
- **Server dev/test:** `jest`, `supertest` (plus test DB strategy confirmed in Phase 0: local `MONGO_URI_TEST` or `mongodb-memory-server`)
- **Client runtime:** `react`, `react-dom`, `react-router-dom`
- **Client dev:** `vite`, `@vitejs/plugin-react`

## Environment Variables

### `server/.env.example`
- `PORT` — HTTP server port (e.g., `5000`)
- `MONGO_URI` — MongoDB connection string for app & seed script
- `MONGO_URI_TEST` — MongoDB connection string used by Jest tests (isolated test database)
- `JWT_SECRET` — random secret of at least 32 bytes for signing/verifying JWTs (required)
- `JWT_EXPIRES_IN` — required token lifetime from 1 second to 24 hours (e.g., `1d`)
- `CLIENT_ORIGIN` — allowed CORS origin (e.g., `http://localhost:5173`)
- `ADMIN_NAME` — display name for seeded admin
- `ADMIN_EMAIL` — email for seeded admin
- `ADMIN_PASSWORD` — password for seeded admin (minimum 8 chars)

Registration and login endpoints are rate-limited to 10 attempts per client IP per 15 minutes. JWTs use HS256 and expire within 24 hours. The React client stores the bearer token in `localStorage`; protect the UI from cross-site scripting. Admin seeding connects to `MONGO_URI`; set that variable to the intended database before running the seed command. For test-only seeding, explicitly set `MONGO_URI` to the isolated test database URI.

The default rate-limit store is in-memory and counts the address Express sees. Deployments behind a reverse proxy must configure trusted proxy addresses correctly; multi-instance deployments need a shared rate-limit store.

The default rate-limit store is in-memory and counts the address Express sees. Deployments behind a reverse proxy must configure trusted proxy addresses correctly; multi-instance deployments need a shared rate-limit store.

### `client/.env.example`
- `VITE_API_URL` — backend base URL (e.g., `http://localhost:5000/api`)

`.env` files are excluded via `.gitignore` and must never be committed.

## Data Models

### `User`
```js
{
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['engineer', 'admin'], default: 'engineer', required: true },
  // timestamps: true -> createdAt, updatedAt
}
```
- `passwordHash` uses `select: false` so it is excluded from queries unless explicitly requested during login.
- Serialized user responses expose only `id` (or `_id`), `name`, `email`, `role`, `createdAt`.

### `Incident`
```js
const timelineEntrySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ['created', 'acknowledged', 'reassigned', 'resolved'],
      required: true,
    },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    at: { type: Date, default: Date.now, required: true },
  },
  { _id: true }
);

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    service: { type: String, required: true, trim: true, maxlength: 80 },
    severity: { type: String, enum: ['SEV1', 'SEV2', 'SEV3'], required: true },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    status: {
      type: String,
      enum: ['Open', 'Acknowledged', 'Resolved'],
      default: 'Open',
      required: true,
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    acknowledgedAt: { type: Date, default: null },
    resolvedAt: { type: Date, default: null },
    timeline: { type: [timelineEntrySchema], default: [] }, // Added in Phase 3
  },
  { timestamps: true }
);
```
- Indexes to add for list/filter/dashboard queries:
  - `{ status: 1, severity: 1 }`
  - `{ service: 1 }`
  - `{ assignee: 1 }`
  - `{ createdAt: -1 }`

## Atomic State Transition Design (Phase 3)

Every transition uses a single conditional `Incident.findOneAndUpdate(filter, update, { new: true })` so state checks, field updates, and `timeline` appends happen atomically on the document.

Because incidents are created as `Open` with `assignee: null` and `assign` only applies to `Acknowledged` incidents, every `Open` incident is guaranteed unassigned before acknowledgement.

1. **Acknowledge (`Open -> Acknowledged`)** — any authenticated user:
   - Filter: `{ _id, status: 'Open' }`.
   - Update: `$set: { status: 'Acknowledged', assignee: req.user._id, acknowledgedAt: now }`, `$push: { timeline: { action: 'acknowledged', by: req.user._id, at: now } }`.
   - If `null`, read `findById(_id)`: return `404` if missing, `409 Conflict` if status is no longer `Open`.
2. **Resolve (`Acknowledged -> Resolved`)**:
   - Filter for `admin`: `{ _id, status: 'Acknowledged' }`.
   - Filter for `engineer`: `{ _id, status: 'Acknowledged', assignee: req.user._id }`.
   - Update: `$set: { status: 'Resolved', resolvedAt: now }`, `$push: { timeline: { action: 'resolved', by: req.user._id, at: now } }`.
   - If `null`, read `findById(_id)`:
     - Missing -> `404 NOT_FOUND`
     - `status !== 'Acknowledged'` -> `409 CONFLICT` (cannot skip `Acknowledged` or re-resolve)
     - `status === 'Acknowledged'` and actor is `engineer` -> `403 FORBIDDEN` (assigned to another user)
3. **Assign / Reassign (admin only, `Acknowledged` incidents only)**:
   - Route middleware checks `requireRole('admin')` (`403` otherwise).
   - Validate `assigneeId` is a valid ObjectId and exists in `User` (`400` if invalid, `404` if target user not found).
   - Filter: `{ _id, status: 'Acknowledged' }`.
   - Update: `$set: { assignee: targetUser._id }`, `$push: { timeline: { action: 'reassigned', by: req.user._id, at: now } }`.
   - If `null`, read `findById(_id)`: return `404` if missing, `409 CONFLICT` if status is `Open` or `Resolved`.

## Central Error Handling

All API errors return one consistent JSON shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable description",
    "details": [{ "field": "severity", "message": "Must be SEV1, SEV2, or SEV3" }]
  }
}
```
(`details` is included only when field-level details exist.)

Mapping inside `middleware/errorHandler.js`:
- `AppError` -> custom `statusCode`, `code`, `message`, optional `details`
- Mongoose `CastError` -> `400` (`INVALID_ID`)
- Mongoose `ValidationError` -> `400` (`VALIDATION_ERROR`)
- Mongo duplicate key (`err.code === 11000`) -> `409` (`CONFLICT`)
- JWT `JsonWebTokenError` / `TokenExpiredError` -> `401` (`UNAUTHORIZED`)
- Fallback unknown errors -> `500` (`INTERNAL_ERROR`) with a generic message (no stack trace leaked)

## API Contract

Base path: `/api`. Protected routes require `Authorization: Bearer <token>`.

### Health (Phase 0)

| Method & Path | Auth | Success | Notes |
| --- | --- | --- | --- |
| `GET /api/health` | Public | `200 { status: "ok", services: { api: "healthy", mongodb: "healthy" } }` | Pings MongoDB; returns `503 { status: "degraded", services: { api: "healthy", mongodb: "unhealthy" } }` when MongoDB is unavailable. Server startup logs health for the API and MongoDB. |

### Auth (Phase 1)

| Method & Path | Auth | Request Body | Success | Errors |
| --- | --- | --- | --- | --- |
| `POST /api/auth/register` | Public | `{ name, email, password }` | `201 { token, user }` | `400` invalid input, `409` email already exists. Always creates `role: "engineer"`. |
| `POST /api/auth/login` | Public | `{ email, password }` | `200 { token, user }` | `400` invalid input, `401` invalid credentials |
| `GET /api/auth/me` | Required | — | `200 { user }` | `401` missing/invalid token or user removed |

`user` shape: `{ id, name, email, role, createdAt }`.

### Incidents — Core (Phase 2)

| Method & Path | Auth | Request / Query | Success | Errors |
| --- | --- | --- | --- | --- |
| `POST /api/incidents` | Required | `{ title, service, severity, description }` | `201 { incident }` | `400` invalid input, `401` unauthorized. Starts `status: "Open"`, `assignee: null`, `createdBy: req.user.id`. |
| `GET /api/incidents` | Required | No filters in Phase 2 (filters added in Phase 4) | `200 { incidents: [...] }` | `401` unauthorized. Sorted by `createdAt` descending. |
| `GET /api/incidents/:id` | Required | — | `200 { incident }` | `400` invalid ID, `401` unauthorized, `404` not found. Populates `createdBy`, `assignee` (and `timeline.by` from Phase 3). |

### Transitions, Reassignment & Users (Phase 3)

| Method & Path | Auth / Role | Request Body | Success | Errors |
| --- | --- | --- | --- | --- |
| `PATCH /api/incidents/:id/acknowledge` | Required (`engineer`, `admin`) | — | `200 { incident }` | `400` invalid ID, `401`, `404`, `409` not `Open` |
| `PATCH /api/incidents/:id/resolve` | Required (`engineer` if assigned to self, `admin` any) | — | `200 { incident }` | `400` invalid ID, `401`, `403` wrong assignee (engineer), `404`, `409` not `Acknowledged` |
| `PATCH /api/incidents/:id/assign` | Required (`admin` only) | `{ assigneeId }` | `200 { incident }` | `400` invalid ID/body, `401`, `403` non-admin, `404` incident or user not found, `409` not `Acknowledged` |
| `GET /api/users` | Required (`admin` only) | — | `200 { users: [{ id, name, email, role }] }` | `401`, `403` non-admin |

> Phase 3 also records the initial `{ action: "created", by, at }` entry in `timeline` when `POST /api/incidents` creates an incident and returns populated `timeline.by` entries on incident responses.

### Stats & Filters (Phase 4)

| Method & Path | Auth | Query Params | Success | Errors |
| --- | --- | --- | --- | --- |
| `GET /api/incidents` | Required | Optional: `status`, `severity`, `service` | `200 { incidents: [...] }` | `400` invalid filter value, `401` |
| `GET /api/stats` | Required | Optional: `severity`, `service` | `200 { stats }` | `400` invalid filter value, `401` |

`stats` shape:
```json
{
  "openBySeverity": { "SEV1": 0, "SEV2": 0, "SEV3": 0 },
  "totalOpen": 0,
  "totalAcknowledged": 0,
  "totalResolved": 0,
  "resolvedCount": 0,
  "avgTimeToResolveMs": null,
  "services": ["payments", "auth"]
}
```
- `openBySeverity` counts incidents where `status === "Open"` (scoped by any provided `severity` or `service` filter).
- `avgTimeToResolveMs` is the mean of `(resolvedAt - createdAt)` in milliseconds across `Resolved` incidents (scoped by any provided `severity` or `service` filter), or `null` when `resolvedCount === 0`.
- `services` is the sorted list of distinct service names across incidents to populate the service filter dropdown.
