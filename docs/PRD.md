# Product Requirements Document — IncidentDesk

## Overview

**IncidentDesk** is a production incident tracker built as a hiring assessment. It enables engineering teams to report, track, acknowledge, reassign, and resolve production incidents with role-based permissions, atomic status transitions, an audit timeline, and a metrics dashboard.

## Stack

- **Database:** MongoDB + Mongoose
- **Backend:** Node.js + Express (JavaScript)
- **Frontend:** React + Vite (JavaScript)
- **Authentication:** JWT (stateless Bearer token)
- **Testing:** Jest + Supertest (API tests)

## User Roles & Permissions

There are two roles:

- **`engineer`** — Default role assigned on registration (cannot be overridden by client input).
- **`admin`** — Created only via the seed script (never via public registration).

| Action | `engineer` | `admin` |
| --- | :---: | :---: |
| Register (`POST /api/auth/register`, creates `engineer`) | Public | Public |
| Log in / view own profile (`/me`) | Yes | Yes |
| Create incident | Yes | Yes |
| View incidents & incident detail / timeline | Yes | Yes |
| Filter incidents & view dashboard stats (`GET /api/stats`) | Yes | Yes |
| Acknowledge an `Open` incident | Yes | Yes |
| Resolve an `Acknowledged` incident assigned to self | Yes | Yes |
| Resolve an `Acknowledged` incident assigned to someone else | No (`403`) | Yes |
| Assign/reassign an `Acknowledged` incident to another user | No (`403`) | Yes |
| List users for the assign dropdown (`GET /api/users`) | No (`403`) | Yes |

## Core Features

### 1. Authentication & Authorization
- Users can register (`POST /api/auth/register`) with `name`, `email`, and `password`. New accounts always get role `engineer`.
- Users can log in (`POST /api/auth/login`) with `email` and `password` and receive a signed JWT.
- Current user info is returned by `GET /api/auth/me`.
- Protected API routes require a valid `Authorization: Bearer <token>` header.
- An admin account is provisioned via a seed script using credentials from environment variables.

### 2. Incident Management
Each incident contains:
- `title` — short summary of the incident (required)
- `service` — affected service name (required)
- `severity` — `SEV1`, `SEV2`, or `SEV3` (required)
- `description` — detailed context (required)
- `status` — `Open`, `Acknowledged`, or `Resolved` (starts as `Open`)
- `createdBy` — `User` reference of reporter
- `assignee` — assigned `User` reference or `null` (starts as `null`)
- `acknowledgedAt` — timestamp set when acknowledged (`null` initially)
- `resolvedAt` — timestamp set when resolved (`null` initially)
- `timeline` — chronological array of `{ action, by, at }` entries (`created`, `acknowledged`, `reassigned`, `resolved`)

Users can create incidents, view the incident list, and inspect an incident's detail page and timeline.

### 3. Status Flow & Atomic Transitions
Incidents strictly follow a one-way lifecycle:

`Open -> Acknowledged -> Resolved`

- **Acknowledge (`Open -> Acknowledged`):** Allowed for any `engineer` or `admin` only if `status` is `Open`. Sets `assignee` to the acknowledging user, sets `acknowledgedAt`, and appends a `{ action: 'acknowledged', by, at }` timeline entry atomically.
- **Resolve (`Acknowledged -> Resolved`):** Allowed only if `status` is `Acknowledged` (skipping `Acknowledged` or re-resolving is rejected with `409 Conflict`). Engineers may resolve only incidents assigned to them (`assignee === currentUser`); admins may resolve any `Acknowledged` incident. Sets `resolvedAt` and appends a `{ action: 'resolved', by, at }` timeline entry atomically.
- **Assign / Reassign (admin only):** Allowed only on `Acknowledged` incidents (rejected with `409 Conflict` if `Open` or `Resolved`). Assigns the incident to a valid existing user and appends a `{ action: 'reassigned', by, at }` timeline entry atomically.
- **Atomicity:** Every status change and assignment uses a single conditional atomic MongoDB update (`findOneAndUpdate`) so concurrent requests cannot double-transition, skip a state, bypass assignee checks, or duplicate timeline entries.

### 4. Dashboard & Filtering
- **Filters:** Filter incidents by `status`, `severity`, and `service`.
- **Open count by severity:** Shows counts of incidents currently in `Open` status grouped into `SEV1`, `SEV2`, and `SEV3`.
- **Average time to resolve (MTTR):** Average of `(resolvedAt - createdAt)` across `Resolved` incidents (in milliseconds from `GET /api/stats`, formatted human-readably on the client; returns `null` / displays `—` when no incidents are resolved).
- Stats can also be scoped by optional `severity` and `service` filters.

## Explicit Assumptions (Confirm Before Coding)

- **"Open count by severity"** counts strictly `status === 'Open'` incidents (matching the status label). `totalAcknowledged` and `totalResolved` are returned alongside it for clarity.
- **No self-registration as admin** — public registration ignores any `role` field in the request body and always assigns `engineer`.
- **Assign dropdown targets** — `GET /api/users` returns all users (`engineer` and `admin`) so admins can assign to either role (confirm before Phase 3 if engineers only).

## Out of Scope

- Incident deletion or editing core fields (`title`, `service`, `severity`, `description`) after creation
- Reopening a `Resolved` incident
- Comments, file attachments, or rich-text/Markdown rendering on incidents
- Real-time WebSockets / Server-Sent Events / polling push updates
- Email, Slack, PagerDuty, or SMS notifications
- Password reset flows, email verification, refresh tokens, OAuth/SSO, or MFA
- Multi-tenant organizations, teams, on-call schedules, or escalation policies
- Admin UI for creating/deleting/deactivating users or changing user roles
- SLA timers, postmortem documents, runbooks, or tags/labels
- Pagination controls beyond sensible defaults, bulk actions, CSV/PDF export, or dark mode themes
- Docker/Kubernetes/CI-CD deployment pipelines and TypeScript migration
