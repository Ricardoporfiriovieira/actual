# Project State: Pluggy.ai Deduplication

## Project Reference
**Core Value:** Zero-duplicate transaction sync for Brazilian banks via Pluggy.ai.
**Current Focus:** Diagnostics & Root Cause Analysis (Phase 1).

## Current Position
**Phase:** 1 - Diagnostics & Root Cause Analysis
**Plan:** None
**Status:** In Progress
**Progress:** [||------------------] 10%

## Performance Metrics
- **Duplicate Rate:** TBD (Diagnostics phase goal)
- **ID Stability:** TBD (Diagnostics phase goal)
- **Sync Success Rate:** TBD

## Accumulated Context

### Decisions
- **Manual only for v1**: Background sync is deferred until deduplication is reliable.
- **Diagnostics First**: We will instrument the code before applying fixes to ensure we have a baseline and proof of the root cause.
- **Dual Logging Approach**: Summary in standard logs, full raw JSON in a dedicated `sync_snapshots` table (D-01, D-02).
- **30-Day Auto-Purge**: Snapshots are automatically deleted after 30 days to save space (D-03).
- **Per-Account Diagnostic Toggle**: Enabled via the Account Edit Modal (D-04, D-05).

### Todos
- [ ] Implement sync instrumentation (Phase 1)
- [ ] Analyze logs for ID instability patterns (Phase 1)

### Blockers
- None.

## Session Continuity
- **Last Action:** Phase 1 context gathered and implementation decisions locked.
- **Next Step:** /gsd-plan-phase 1 — Create implementation plan for diagnostics.
