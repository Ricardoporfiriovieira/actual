# Roadmap: Pluggy.ai Deduplication

## Phases

- [x] **Phase 1: Diagnostics & Root Cause Analysis** - Instrument sync to capture raw provider IDs and trace deduplication logic.
- [ ] **Phase 2: Stable ID Implementation** - Harden `imported_id` derivation using Pix IDs, NSU, and metadata normalization.
- [ ] **Phase 3: Robust Reconciliation** - Handle Pending→Cleared transitions and date-shift edge cases to ensure zero-duplicate syncs.

## Phase Details

### Phase 1: Diagnostics & Root Cause Analysis
**Goal**: Identify the exact failure modes of the current deduplication logic across different Brazilian banks.
**Depends on**: None
**Requirements**: DIAG-01, DIAG-02
**Success Criteria**:
  1. Developers can see the raw `transactionId` and any secondary identifiers (Pix `endToEndId`, NSU) in the sync logs.
  2. A log trace clearly identifies why a specific transaction was either matched or treated as new.
  3. The "unstable ID" hypothesis is confirmed with real data from at least one of the target banks (Itaú, Bradesco, Nubank).
**Plans**:
- [x] 01-01-PLAN.md — Diagnostic Foundation (DB & UI)
- [x] 01-02-PLAN.md — Sync Instrumentation

### Phase 2: Stable ID Implementation
**Goal**: Implement a robust, multi-layered ID resolver that prioritizes stable banking identifiers over generic UUIDs.
**Depends on**: Phase 1
**Requirements**: ID-01, ID-02, ID-03
**Success Criteria**:
  1. Pix transactions are assigned a stable `imported_id` derived from their `endToEndId`.
  2. Brazilian payee names are normalized (e.g., removing "PIX - ", "COMPRA - ") before fallback ID generation.
  3. Re-importing the same transaction multiple times produces the same `imported_id` even if the provider's UUID changes.
  4. Existing GoCardless and SimpleFin integrations continue to function without regression.
**Plans**:
- [ ] 02-01-PLAN.md — Pluggy ID Resolver Implementation
- [ ] 02-02-PLAN.md — Integration & Validation

### Phase 3: Robust Reconciliation
**Goal**: Ensure the full transaction lifecycle (Pending to Cleared) and common banking delays do not result in duplicates.
**Depends on**: Phase 2
**Requirements**: REC-01, REC-02, REC-03
**Success Criteria**:
  1. Triggering a sync on an already-up-to-date account results in 0 new transactions added to the database.
  2. Transactions that move from "Pending" to "Cleared" update the existing record instead of creating a second entry.
  3. Transactions with ±3 day settlement windows match correctly if their core identifiers are stable.
  4. Manual sync trigger works reliably for Itaú, Bradesco, and Nubank users.
**Plans**: TBD

## Progress Table

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Diagnostics & Root Cause | 2/2 | Complete | 2026-04-24 |
| 2. Stable ID Implementation | 0/2 | In Progress | - |
| 3. Robust Reconciliation | 0/1 | Not started | - |
