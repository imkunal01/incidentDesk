# Development Records

These notes are the durable handoff for continuing IncidentDesk work across phases or chat threads. `CURRENT.md` is the authoritative snapshot of what is happening now; the `phase-N.md` files keep a concise record of each phase.

## Update Rules

- At the start of a future phase, read `CURRENT.md`, the previous completed phase record, the active phase section in `docs/PHASES.md`, relevant architecture/model/API sections, and directly related code only.
- Prefer batched, targeted reads and tool output. Do not reread every file in `docs/` or inspect unrelated code for each phase.
- Use the phase record and `CURRENT.md` as the working handoff; update the project-level chronological summary in `docs/PROGRESS.md` after completion.
- Update `CURRENT.md` whenever the active phase/task changes, a significant implementation step finishes, a verification result changes, or a blocker is resolved.
- Create or update that phase's `phase-N.md` as work progresses; finalize it before asking to proceed to the next phase.
- Record facts only: distinguish implemented code from checks that actually passed. Include exact failed or skipped checks and blockers.
- Include the current branch, active plan/task, relevant files/areas, decisions, known blockers, and the next approved action in `CURRENT.md`.
- Do not copy secrets, full connection strings, tokens, private user data, or raw conversation transcripts. Refer to environment variable names only.
- Keep entries short enough to scan quickly. `docs/PROGRESS.md` remains the project-level chronological summary; these records are the cross-session working handoff.

## Phase Record Format

Each `phase-N.md` should include:

1. Goal and approved scope.
2. Work completed and relevant files.
3. Verification commands with actual results, including failures and skipped checks.
4. Open blockers/decisions.
5. Phase status and next approved step.

Create later phase files when those phases begin; do not mark future work as completed.
