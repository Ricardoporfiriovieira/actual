# Phase 1: Diagnostics & Root Cause Analysis - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-23
**Phase:** 1-Diagnostics & Root Cause Analysis
**Areas discussed:** Logging Verbosity & Format, Target Data for Tracing, Trace Activation Trigger, Failure mode identification

---

## Logging Verbosity & Format

| Option | Description | Selected |
|--------|-------------|----------|
| Database Table | Create a `sync_logs` table for structured SQL analysis. | |
| Standard Logs | Use existing logger.log (simple but hard to query). | |
| Dual Approach | Summary in logs, raw JSON in snapshots table. | ✓ |

**User's choice:** Dual Approach (Recommended)
**Notes:** Added follow-up decision for 30-day auto-purge to prevent database bloat.

---

## Target Data for Tracing

| Option | Description | Selected |
|--------|-------------|----------|
| Full Raw JSON | Capture everything from Pluggy. (Recommended for diagnostics). | ✓ |
| Selected Fields | Only IDs and core fields (amount, date). | |

**User's choice:** Full Raw JSON
**Notes:** Necessary to ensure we don't miss bank-specific fields that could serve as stable IDs.

---

## Trace Activation Trigger

| Option | Description | Selected |
|--------|-------------|----------|
| Per-Account Toggle | Toggle in Account settings for targeted debugging. | ✓ |
| Global Debug Flag | Global switch in Advanced Settings. | |

**User's choice:** Per-Account Toggle (Recommended)
**Notes:** Added follow-up decision to place the toggle in the "Account Edit Modal".

---

## Failure mode identification

| Option | Description | Selected |
|--------|-------------|----------|
| Silent Analysis | Log the rationale for every decision. (Recommended for Phase 1). | ✓ |
| Fuzzy-Match Alerts | Highlight fuzzy matches in the logs/UI. | |

**User's choice:** Silent Analysis
**Notes:** Focuses on background diagnostics without disrupting the user experience in Phase 1.

---

## Claude's Discretion

- Internal table schema for `sync_snapshots`.
- Exact log string formatting and trace correlation logic.
