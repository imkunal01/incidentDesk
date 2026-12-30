# Phase 1 — Authentication & Roles

## Goal and Approved Scope

Implement password-based registration and login, JWT sessions, engineer/admin roles, an idempotent admin seed, and the matching React authentication UI. Incident features remain out of scope.

## Work Completed

- Added the `User` model with unique normalized email and a non-selected password hash.
- Added validated register, login, and current-user endpoints; registration always creates an engineer.
- Added password hashing, HS256 JWTs with a required 32-byte secret and maximum 24-hour expiry, plus authentication/role middleware.
- Added per-IP rate limiting for registration and login.
- Added an environment-driven admin seed command and an upsert helper.
- Added a Bearer-token API client, auth context, protected routes, login/signup screens, and signed-in placeholder with logout.
- Added API tests for validation, duplicate registration, role escalation, login, token handling, missing users, rate limiting, safe user responses, and idempotent admin upsert.
- Upgraded Mongoose to 9.14.1 and the MongoDB driver to 7.10.1 after the audit identified critical advisories in the prior driver.

## Verification

- `cd server && npm test -- --runInBand`: passed; 3 suites and 23 tests.
- `cd client && npm run build`: passed.
- `npm run seed`: succeeded twice with `MONGO_URI` explicitly set to the test database.
- Headless Edge flow passed for signup, logout, login, session restore after reload, and logout; temporary test user removed.
- Live register and login endpoints returned `429` after 10 invalid attempts each.
- `npm audit --audit-level=critical`: 0 vulnerabilities.
- `git diff --check`: passed.

## Operational Notes

- The seed command uses `MONGO_URI`; select the intended database explicitly.
- Rate limiting uses an in-memory per-IP store; production deployments behind proxies need trusted-proxy configuration and multi-instance deployments need a shared store.
- The browser stores bearer tokens in `localStorage`, matching the stateless Bearer API contract; continue to prevent XSS.
- Do not record or expose the `MONGO_URI_TEST` value.

## Status and Next Step

**Status: Complete.** Wait for explicit user approval before starting Phase 2.
