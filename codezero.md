# CodeZero Prompt & Extension Notes

This file keeps a concise record of substantive requests and how CodeZero was used on IncidentDesk. Entries are cleaned summaries, not verbatim prompts. Trivial, vague, or conversational messages are intentionally omitted. Do not record credentials, private connection strings, or other secrets.

## 2026-12-31

- **Phase 2 incident core:** Implemented the approved create, list, and detail incident flow across the Express API and React client. Added the Incident model, validation, protected endpoints, layout/navigation, badges, and core incident tests.
- **Verified:** Server tests passed with 4 suites and 28 tests, the client production build passed, and `git diff --check` passed. No separate manual UI or database verification was reported.
- **Phase 4 dashboard and filtering:** Implemented the approved status/severity/service filters, stats aggregation, dashboard metrics, and filtered incident views. The full server suite passed (6 suites, 45 tests), the client production build passed, and `git diff --check` passed.
- **Token usage workflow:** Asked whether phase-by-phase execution was optimal for token usage. Discussed replacing repeated full-document and full-codebase rereads with compact handoffs based on `CURRENT.md`, the prior phase record, active phase scope, relevant architecture/API sections, and directly related code.
- **Future phase preference:** Requested that future phases stop asking about routine file changes and ask only for potentially high-impact terminal scripts. Updated `docs/RULES.md`, `dev-records/README.md`, and the project diary to preserve this workflow.
- **Phase 4 dashboard and filtering:** Implemented the approved status/severity/service filters, stats aggregation, dashboard metrics, and filtered incident views. The full server suite passed (6 suites, 45 tests), the client production build passed, and `git diff --check` passed.
- **Log request:** Requested that this substantive chat history, including the token-consumption discussion and verification results, be recorded in cleaned form.

## 2026-12-30

- **Documentation and execution planning:** Asked CodeZero to read the project docs and prepare a phased implementation plan. The plan follows the documented Phase 0–5 sequence and stops for approval between phases.
- **Phase 0 service health:** Requested startup health logs and an endpoint that reports individual service status, especially MongoDB. CodeZero added an active MongoDB ping, per-service health response, startup health logs, client status display, and related documentation/tests.
- **Request logging and prompt notes:** Requested timestamped per-request status and duration logs using Winston, Morgan, and Chalk, along with this cleaned usage-notes file. The approved implementation plan includes request middleware, tests, and a policy against logging sensitive request content.
