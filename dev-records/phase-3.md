# Phase 3 — Status Flow, Reassignment & Timeline

## Goal and Approved Scope

Implement the atomic `Open -> Acknowledged -> Resolved` lifecycle, admin-only assignment of acknowledged incidents, a protected users list, and a chronological incident timeline.

## Work Completed

- Added the `timeline` subdocument array and records for creation, acknowledgement, reassignment, and resolution.
- Added conditional atomic transition and assignment updates, with status conflict and role/assignee checks.
- Added admin-only `GET /api/users` and target-user validation for reassignment.
- Added acknowledgement, resolve, and assignment controls to incident details, plus the chronological timeline.
- Added API coverage for lifecycle behavior, permissions, invalid targets, status conflicts, timeline actors/timestamps, and concurrent acknowledgement.

## Verification

- `cd server && npm test -- --runInBand`: passed; 5 suites and 34 tests.
- `cd client && npm run build`: passed.
- `git diff --check`: passed.

## Open Blockers and Decisions

- No Phase 3 blockers.
- The assignment dropdown includes engineers and admins, as decided.

## Status and Next Step

**Status: Complete.** Wait for explicit user approval before starting Phase 4.
