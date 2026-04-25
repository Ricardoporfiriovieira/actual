# Requirements: Pluggy.ai Deduplication

## v1 Requirements

### Identity Resolution (ID)
- [ ] **ID-01**: **Stable ID Resolver**: Implement logic to prioritize `providerId`, `paymentData.endToEndId` (Pix), and NSU over the generic Pluggy UUID. (Phase 2)
- [ ] **ID-02**: **Metadata Normalization**: Clean and normalize Brazilian payee names and financial metadata before generating fallback composite IDs. (Phase 2)
- [ ] **ID-03**: **Hardened `imported_id`**: Ensure the derived stable ID is stored in the `imported_id` field to prevent duplication across sync cycles. (Phase 2)

### Reconciliation (REC)
- [ ] **REC-01**: **Zero-Duplicate Re-sync**: Re-syncing any date range (up to 90 days) must produce zero new duplicates for previously imported transactions. (Phase 3)
- [ ] **REC-02**: **Pending → Cleared Upsert**: Detect when a "Pending" transaction transitions to "Cleared" and update the existing record instead of creating a duplicate. (Phase 3)
- [ ] **REC-03**: **Date Shift Resilience**: Adjust reconciliation to handle ±3 day settlement windows common in Brazilian banking. (Phase 3)

### Diagnostics (DIAG)
- [x] **DIAG-01**: **Sync Instrumentation**: Log raw provider IDs vs. derived internal IDs to diagnose root causes of any remaining duplicates. (Phase 1)
- [x] **DIAG-02**: **Deduplication Trace**: Provide a way to trace deduplication decisions (e.g., "Matched via Pix ID", "Matched via fuzzy") in logs. (Phase 1)

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| ID-01 | Phase 2 | Pending |
| ID-02 | Phase 2 | Pending |
| ID-03 | Phase 2 | Pending |
| REC-01 | Phase 3 | Pending |
| REC-02 | Phase 3 | Pending |
| REC-03 | Phase 3 | Pending |
| DIAG-01 | Phase 1 | Complete |
| DIAG-02 | Phase 1 | Complete |

## v2 / Deferred
- [ ] **AUTO-SYNC**: Automatic background sync scheduling.
- [ ] **UI-REVIEW**: Visual indicator of deduplication status in the UI.

## Out of Scope
- **PROVIDER-EXPANSION**: Changes to GoCardless or SimpleFin integrations.
- **UI-REDESIGN**: Major changes to the sync modal or account views.

---
*Last updated: 2026-04-24*
