# Phase 1: Diagnostics & Root Cause Analysis - Context

**Gathered:** 2026-04-23
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase focuses on **instrumenting the sync layer** to capture raw transaction data from Pluggy.ai. The goal is to collect enough evidence to confirm the hypothesis that `transactionId` instability is causing duplicates, and to identify bank-specific stable identifiers (like Pix `endToEndId`).

This phase **does not** implement the fix; it builds the diagnostic infrastructure to ensure the fix in Phase 2 is data-driven.

</domain>

<decisions>
## Implementation Decisions

### Logging & Storage (Dual Approach)
- **D-01:** **Summary Logging**: Continue using the standard `logger.log` for high-level sync events (e.g., "Starting sync for Account X").
- **D-02:** **Raw Snapshots Table**: Create a new SQLite table `sync_snapshots` to store the **Full Raw JSON** response for every transaction fetched from Pluggy.
- **D-03:** **Retention Policy**: Implement an automatic **30-day auto-purge** for the `sync_snapshots` table to prevent local database bloat.

### Diagnostics Control
- **D-04:** **Per-Account Toggle**: Add a "Enable Enhanced Diagnostics" toggle in the **Account Edit Modal**. This allows users (or developers) to enable tracing for specific problematic accounts.
- **D-05:** **Trace Activation**: Tracing only occurs when the account-specific toggle is enabled.

### Failure Identification (Silent Analysis)
- **D-06:** **Decision Rationale**: For every transaction processed during a diagnostic sync, log the specific rationale for its reconciliation (e.g., "Exact match on ID", "Fuzzy match on amount/date", "New transaction").
- **D-07:** **UI Impact**: No changes to the standard transaction view or sync status indicators for the user; all diagnostic info is silent and stored in the background.

### Claude's Discretion
- **D-08:** Internal table schema for `sync_snapshots` and exact log string formats are left to the implementation phase.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Core
- [.planning/PROJECT.md](.planning/PROJECT.md) — High-level goals and context.
- [.planning/REQUIREMENTS.md](.planning/REQUIREMENTS.md) — v1 requirements (DIAG-01, DIAG-02).
- [.planning/ROADMAP.md](.planning/ROADMAP.md) — Phase 1 goals and success criteria.

### Research Findings
- [.planning/research/SUMMARY.md](.planning/research/SUMMARY.md) — Summary of ID instability and Pix E2EID.
- [.planning/research/PITFALLS.md](.planning/research/PITFALLS.md) — Domain-specific warnings for Brazil Open Finance.

### Technical Reference
- `packages/loot-core/src/server/accounts/sync.ts` — Main sync and reconciliation entry point.
- `packages/sync-server/src/app-pluggyai/pluggyai-service.js` — Pluggy API interaction layer.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `logger.log`: Standard logging utility for sync events.
- `reconcileTransactions`: Entry point for transaction matching logic.
- `downloadPluggyAiTransactions`: Fetches data from the sync server proxy.

### Integration Points
- **Account Edit Modal**: The toggle will be added here (frontend).
- **SQLite (better-sqlite3)**: Used for creating the `sync_snapshots` table in the local database.

</code_context>

<deferred>
## Deferred Ideas
- **Phase 2 Implementation**: Actual fix for `imported_id` logic based on findings from this phase.
- **UI Indicators**: Showing a "Duplicate prevented" badge or status in the UI.

</deferred>

---

*Phase: 01-diagnostics-root-cause*
*Context gathered: 2026-04-23*
