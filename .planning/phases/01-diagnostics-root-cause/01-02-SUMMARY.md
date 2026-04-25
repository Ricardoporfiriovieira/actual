---
phase: 01-diagnostics-root-cause
plan: 02
subsystem: Sync Engine
tags: [#diagnostics, #pluggy-ai, #deduplication]
requires: [DIAG-01, DIAG-02]
provides: [Diagnostics instrumentation]
tech-stack: [SQLite, Node.js]
key-files: [packages/loot-core/src/server/accounts/sync.ts]
duration: 15m
completed-date: 2024-03-21
---

# Phase 01 Plan 02: Diagnostics Root Cause Summary

## One-liner
Instrumented the sync engine with raw response snapshots and matching rationale tracing, including a 30-day auto-purge mechanism for diagnostic data.

## Key Changes
- **Raw Snapshots**: `downloadPluggyAiTransactions` now captures and stores the full raw JSON response from Pluggy.ai in the `sync_snapshots` table when `sync-enhanced-diagnostics-${id}` preference is enabled.
- **Matching Traces**: `matchTransactions` now logs detailed rationale (Exact ID match, Fuzzy payee match, Fuzzy general match, or No match) to the server logs with the `[SYNC-DIAG]` prefix when diagnostics are enabled.
- **Auto-Purge**: Implemented `purgeSyncSnapshots` which automatically deletes records from `sync_snapshots` older than 30 days during every sync process to maintain database size.
- **Signature Update**: Updated `downloadPluggyAiTransactions` to accept both internal Actual account ID and external Pluggy account ID for preference checking and data storage.

## Deviations from Plan
None - plan executed exactly as written.

## Verification Results
### Automated Tests
- Verified `sync_snapshots` usage via grep: `grep "sync_snapshots" packages/loot-core/src/server/accounts/sync.ts` - **PASSED**
- Verified matching rationale logging via grep: `grep "\[SYNC-DIAG\]" packages/loot-core/src/server/accounts/sync.ts` - **PASSED**
- Verified auto-purge logic via grep: `grep "DELETE FROM sync_snapshots" packages/loot-core/src/server/accounts/sync.ts` - **PASSED**

## Self-Check: PASSED
- [x] Snapshots captured in `downloadPluggyAiTransactions`.
- [x] Matching rationale traced in `matchTransactions`.
- [x] 30-day auto-purge implemented and called in `processBankSyncDownload`.
- [x] Commits made for each task.

## Commits
- c4d28e7e4: feat(01-02): instrument sync engine for diagnostics
