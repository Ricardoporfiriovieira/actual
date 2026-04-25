# Project State: Pluggy.ai Deduplication

## Project Reference
**Core Value:** Zero-duplicate transaction sync for Brazilian banks via Pluggy.ai.
**Current Focus:** Phase 2 - Stable ID Implementation.

## Current Position
**Phase:** 2 - Stable ID Implementation
**Status:** Planning Complete
**Progress:** [||||||||||||----------] 50%

## Performance Metrics
- **Duplicate Rate:** TBD (Diagnostics data collection started)
- **ID Stability:** TBD (Diagnostics data collection started)
- **Sync Success Rate:** TBD

## Accumulated Context

### Decisions
- **Manual only for v1**: Background sync is deferred until deduplication is reliable.
- **Diagnostics First**: We will instrument the code before applying fixes to ensure we have a baseline and proof of the root cause.
- **Dual Logging Approach**: Summary in standard logs, full raw JSON in a dedicated `sync_snapshots` table (D-01, D-02).
- **30-Day Auto-Purge**: Snapshots are automatically deleted after 30 days to save space (D-03).
- **Per-Account Diagnostic Toggle**: Enabled via the Account Edit Modal (D-04, D-05).
- **Multi-layered ID Resolution**: Prioritize Pix endToEndId and NSU over UUIDs (02-D-01).
- **descriptionRaw for Synthetic IDs**: Exclusively use raw bank descriptions for synthetic keys (02-D-02).
- **Brazilian Metadata Normalization**: Strip common prefixes from payee names (02-D-03).

### Todos
- [x] Implement sync instrumentation (Phase 1)
- [x] Analyze logs for ID instability patterns (Phase 1)
- [x] Create implementation plan for Stable ID Resolver (Phase 2)
- [ ] Implement `pluggy-id-resolver.ts` and tests (02-01)
- [ ] Integrate resolver into `sync.ts` (02-02)

### Blockers
- None.

## Session Continuity
- **Last Action:** Phase 2 planning complete. Created ID resolver logic and integration plans.
- **Next Step:** Execute 02-01-PLAN.md — Implement Pluggy ID Resolver and metadata normalization.
