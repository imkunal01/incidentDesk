# Phase 1 — Authentication, Roles & Seed Script

## Goal and Approved Scope

Implement JWT-based register/login/session authentication with `engineer` and `admin` roles, an idempotent admin seed script, and React auth UI.

## Work Completed

- Added `bcryptjs` and `jsonwebtoken` to `server/package.json` and `react-router-dom` to `client/package.json`.
- Added `server/src/models/User.js` (`name`, unique lowercase `email`, `passwordHash` with `select: false`, `role` enum `["engineer", "admin"]` defaulting to `"engineer"`, timestamps).
- Added `server/src/utils/jwt.js` (fails loudly if `JWT_SECRET` is missing; no hardcoded fallback) and enforced `getJwtSecret()` at server startup in `server/src/server.js`.
- Added auth validation helpers (`validateRegisterInput`, `validateLoginInput`) in `server/src/utils/validate.js`.
- Added `server/src/middleware/auth.js` (`requireAuth`, `requireRole`) and updated `server/src/middleware/errorHandler.js` to map `JsonWebTokenError` / `TokenExpiredError` to `401 UNAUTHORIZED` and malformed JSON to `400 INVALID_JSON`.
- Added `server/src/controllers/authController.js` (`POST /api/auth/register` forcing `role: "engineer"`, `POST /api/auth/login`, `GET /api/auth/me`), `server/src/routes/authRoutes.js`, and mounted `/api/auth` in `server/src/app.js`.
- Added idempotent `server/src/scripts/seed.js` (`npm run seed` in `server/`) reading `MONGO_URI`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
- Built client auth layer: `client/src/api/client.js`, `client/src/context/AuthContext.jsx`, `client/src/components/ProtectedRoute.jsx`, `client/src/pages/LoginPage.jsx`, `client/src/pages/SignupPage.jsx`, and preserved the public service health page at `/health` (`client/src/pages/HealthPage.jsx`).
- Added `server/tests/auth.test.js` and `server/tests/helpers.js`.

## Verification

- `cd server && npm test -- --runInBand`: `tests/auth.test.js` passed (8 tests) within the 6-suite / 30-test run.
- `cd server && npm run seed` (run twice):
  - First run: `[seed] Admin account created for admin@example.com.` (exit `0`).
  - Second run: `[seed] Admin account already exists for admin@example.com; skipping.` (exit `0`).
- `cd client && npm run build`: succeeded cleanly.

## Blockers / Decisions

- None.

## Status and Next Step

**Status: Complete.** Core incident CRUD completed in Phase 2.
