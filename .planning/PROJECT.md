# Pluggy.ai Deduplication — Actual Budget Integration

## What This Is

A targeted improvement to Actual Budget's existing Pluggy.ai bank sync integration, focused on eliminating duplicate transactions when importing from Brazil's Open Finance ecosystem. The integration already exists and runs, but accumulates duplicates due to unstable or inconsistent transaction IDs returned by Pluggy across sync cycles. This project diagnoses the root cause and implements robust deduplication at the import layer.

## Core Value

Every sync produces exactly the transactions that happened — no duplicates, no missing entries.

## Requirements

### Validated

- ✓ Pluggy.ai authentication and account linking — existing
- ✓ Transaction download from Pluggy via `/transactions` endpoint — existing
- ✓ 3-pass reconciliation engine (exact ID → fuzzy payee → fuzzy amount) — existing
- ✓ `imported_id` field as primary dedup key in SQLite — existing
- ✓ Manual sync trigger from account view — existing

### Active

- [ ] Diagnose which duplicate pattern is occurring (same ID twice, or different IDs for same transaction)
- [ ] Instrument `imported_id` derivation to log what Pluggy returns per transaction
- [ ] Harden Pluggy-specific `imported_id` construction to survive ID instability
- [ ] Ensure re-syncing over an already-imported date range produces zero new duplicates
- [ ] Manual import trigger works reliably for major Brazilian banks (Itaú, Bradesco, Nubank)

### Out of Scope

- Scheduled/automatic sync — manual trigger only for v1; scheduling adds complexity without addressing the core dedup bug
- New institution support — focus on major banks already connected
- GoCardless or SimpleFin changes — this is Pluggy-only work
- UI redesign — the sync button and modal already exist; this is backend logic only

## Context

**Existing integration:**
- `packages/loot-core/src/server/accounts/sync.ts` — central sync logic; `downloadPluggyAiTransactions()`, `reconcileTransactions()`, `matchTransactions()`
- `imported_id` is derived at line 444: uses `transactionId` if present, else `account-internalTransactionId` (only for cleared transactions)
- The 3-pass fuzzy matcher has a ±7-day window on date + exact amount match
- Sync start date defaults to 90 days ago or earliest local transaction — this means re-syncing always re-fetches a wide window
- Pluggy calls go through a sync server proxy (`PLUGGYAI_SERVER + '/transactions'`)

**Brazilian Open Finance context:**
- Open Finance BR can return different `transactionId` values for the same transaction across polling cycles, especially for pending→cleared transitions
- Major banks targeted: Itaú, Bradesco, Nubank — generally more consistent but not guaranteed
- `internalTransactionId` may be more stable than `transactionId` for some institutions

**Codebase map:** `.planning/codebase/` (mapped 2026-04-23)

## Constraints

- **Tech stack**: TypeScript / SQLite (better-sqlite3) — no new runtime dependencies without justification
- **Compatibility**: Must not break GoCardless or SimpleFin sync paths — changes to `matchTransactions` affect all providers
- **Testing**: Changes to `reconcileTransactions` / `matchTransactions` require unit tests (Vitest) — these are the most critical functions in the sync path
- **No DB migrations for v1**: Prefer solutions using existing schema (`imported_id`, `raw_synced_data`) before adding new columns

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Manual trigger only for v1 | Dedup must be solid before adding scheduling complexity | — Pending |
| Diagnose before fixing | Root cause (ID stability vs logic bug) determines the right fix | — Pending |
| Pluggy-specific ID logic | GoCardless/SimpleFin must not be affected by Pluggy dedup changes | — Pending |

---

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-04-23 after initialization*
