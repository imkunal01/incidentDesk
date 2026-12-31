# IncidentDesk

IncidentDesk is a full-stack incident tracker for reporting, triaging, reassignment, resolution, filtering, and operations metrics.

## Stack

- React 18 + Vite
- Express 4
- MongoDB + Mongoose
- JWT bearer authentication
- Jest + Supertest

## Local Setup

Requirements:

- Node.js 18+
- A reachable local MongoDB instance

```powers
cd server
cp .env.example .env
npm install
npm start
```

In a second terminal:

```powers
cd client
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.

## Environment

Server variables:

| Variable | Purpose |
| --- | --- |
| `PORT` | Express port, normally `5000` |
| `MONGO_URI` | MongoDB database used by the application and seed |
| `MONGO_URI_TEST` | Isolated database used by Jest |
| `JWT_SECRET` | Random secret of at least 32 bytes |
| `JWT_EXPIRES_IN` | JWT lifetime, from 1 second to 24 hours |
| `CLIENT_ORIGIN` | Allowed client origin |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Idempotent admin seed values |

Client variables:

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | API base URL, normally `http://localhost:5000/api` |

Never commit `.env` or real credentials.

## Seed the Admin

Set `MONGO_URI` and the admin variables in `server/.env`, then:

```powers
cd server
npm run seed
```

The seed is idempotent and updates only the configured admin account.

## Tests and Build

```powers
cd server
npm test -- --runInBand

cd ../client
npm run build
```

The server suite uses `MONGO_URI_TEST`; it requires an isolated MongoDB database.

## API Summary

| Method | Path | Access |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Public engineer registration |
| `POST` | `/api/auth/login` | Public |
| `GET` | `/api/auth/me` | Authenticated |
| `GET` | `/api/health` | Public |
| `POST` | `/api/incidents` | Authenticated |
| `GET` | `/api/incidents` | Authenticated; filters: `status`, `severity`, `service` |
| `GET` | `/api/incidents/:id` | Authenticated |
| `PATCH` | `/api/incidents/:id/acknowledge` | Engineer or admin |
| `PATCH` | `/api/incidents/:id/assign` | Admin, acknowledged incidents only |
| `PATCH` | `/api/incidents/:id/resolve` | Assigned engineer or admin |
| `GET` | `/api/users` | Admin |
| `GET` | `/api/stats` | Authenticated; filters: `severity`, `service` |

## Role Matrix

| Action | Engineer | Admin |
| --- | --- | --- |
| Register/login/view profile | Yes | Yes |
| Create and view incidents | Yes | Yes |
| Filter incidents/view dashboard | Yes | Yes |
| Acknowledge an open incident | Yes | Yes |
| Resolve an assigned acknowledged incident | Yes | Yes |
| Resolve another user's incident | No | Yes |
| Assign/reassign acknowledged incidents | No | Yes |
| List assignment users | No | Yes |

## Key Design Decisions

- Status transitions use conditional `findOneAndUpdate` operations so concurrent requests cannot duplicate or reverse transitions.
- Acknowledgement assigns the incident to the acknowledging user.
- Reassignment is allowed only for acknowledged incidents.
- MTTR is the mean of `resolvedAt - createdAt` across resolved incidents. It returns `null` when no resolved incidents match.
- Open-by-severity counts only incidents with `status === "Open"`, using `SEV1`, `SEV2`, and `SEV3`.
- Central Express error handling provides consistent status codes and error bodies.

## Repository Layout

```text
server/
  src/controllers/
  src/middleware/
  src/models/
  src/routes/
  src/scripts/
  tests/
client/
  src/components/
  src/context/
  src/pages/
docs/
dev-records/
```

## Known Limitations

- The auth and general API limiters use in-memory stores; use a shared store for multiple instances.
- Bearer tokens are stored in browser localStorage, so the client must protect against XSS.
- The seed targets `MONGO_URI`; verify the database before seeding.
