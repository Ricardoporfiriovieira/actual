# Architecture Patterns: Financial Transaction Deduplication

**Domain:** Bank Sync Integration
**Researched:** 2024-04-23

## Recommended Architecture

The system should use a **Multi-Pass Normalization & Matching** pattern. This separates the provider-specific logic (Pluggy) from the generic reconciliation engine.

### Component Boundaries

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| **Pluggy Connector** | Fetches raw JSON from the sync server proxy. | Sync Server |
| **Stable ID Resolver** | Extracts the best possible `imported_id` from raw data (e.g., using `endToEndId` or `NSU`). | Generic Normalizer |
| **Generic Normalizer** | Converts transactions to Actual's internal schema. | Reconciliation Engine |
| **Reconciliation Engine** | Performs 3-pass matching (ID -> Payee -> Amount). | SQLite DB |

### Data Flow

1. **Fetch:** `downloadPluggyAiTransactions` receives raw JSON.
2. **Resolve:** A new Pluggy-specific resolver scans the raw JSON for stable IDs (Pix E2EID, etc).
3. **Map:** `normalizeBankSyncTransactions` assigns the best ID to `imported_id`.
4. **Reconcile:** `matchTransactions` performs the 3-pass match using the hardened `imported_id`.

## Patterns to Follow

### Pattern 1: Stable Composite Key
**What:** Instead of relying on a single UUID, construct a key from multiple stable fields.
**When:** When the primary `transactionId` is known to change (e.g., Brazil Open Finance).
**Example:**
```typescript
function deriveImportedId(trans) {
  // 1. Highest fidelity: Pix End-to-End ID
  if (trans.paymentData?.referenceNumber) return `pix-${trans.paymentData.referenceNumber}`;
  
  // 2. High fidelity: Bank internal NSU
  if (trans.paymentData?.internalTransactionId) return `int-${trans.paymentData.internalTransactionId}`;
  
  // 3. Fallback: Composite fingerprint
  const date = trans.date.split('T')[0];
  const amount = Math.abs(trans.amount * 100);
  return `fprint-${date}-${amount}-${trans.description.substring(0, 10)}`;
}
```

## Anti-Patterns to Avoid

### Anti-Pattern 1: The "Blind Update"
**What:** Updating a transaction record based on a fuzzy match without checking if the ID actually changed.
**Why bad:** Can lead to overwriting manual data with generic bank metadata incorrectly.
**Instead:** Only update "cleared" status and "imported_id" if the match confidence is 100% (ID-based).

## Scalability Considerations

| Concern | At 100 users | At 10K users | At 1M users |
|---------|--------------|--------------|-------------|
| **ID Collisions** | Negligible. | Low risk with 10-char descriptions. | High risk; requires full document (CNPJ) matching. |
| **Sync Speed** | Fast. | Pagination becomes critical. | Delta-sync (updatedAt) is mandatory. |

## Sources

- [Actual Budget: sync.ts](https://github.com/actualbudget/actual/blob/master/packages/loot-core/src/server/accounts/sync.ts)
- [Pluggy.ai API: Transaction Schema](https://docs.pluggy.ai/reference/get_transactions)
