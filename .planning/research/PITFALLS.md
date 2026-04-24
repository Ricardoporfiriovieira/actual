# Domain Pitfalls: Bank Sync Deduplication (Pluggy.ai & Open Finance BR)

**Domain:** Fintech / Bank Sync
**Researched:** 2024-10-24
**Confidence:** HIGH (Based on official Pluggy docs, Open Finance BR standards, and community integration patterns)

## Critical Pitfalls

### 1. Relying on Volatile `id` for Primary Key
Pluggy generates its internal `id` by hashing transaction metadata (Date, Description, Amount). In the Open Finance BR ecosystem, banks frequently update this metadata during the "clearing" process.

*   **What goes wrong:** A transaction is imported with ID `A`. A few days later, the bank updates the description or shifts the date by 1 day. Pluggy generates a new ID `B`.
*   **Consequences:** Duplicate transactions in the ledger. The user sees the same purchase twice.
*   **Warning signs:** Syncing the same date range twice results in "new" transactions that look identical to old ones but have different IDs.
*   **Prevention:** 
    *   **Primary:** Use `providerId` (Source Identifier) for Open Finance connectors. It is significantly more stable than Pluggy's `id`.
    *   **Fallback:** For non-Open Finance connectors where `providerId` is null, construct a **Synthetic ID** (Composite Key) using `date + amount + descriptionRaw`.
*   **Phase:** Phase 1 (Diagnosis) & Phase 2 (Harden `imported_id`).

### 2. The "Pending to Posted" Ghost
Transactions in Brazil often stay in `PENDING` status for 1–3 days. When they transition to `POSTED`, they are often treated as "new" records by aggregators.

*   **What goes wrong:** The system imports a `PENDING` transaction. When it becomes `POSTED`, the system imports it again because the status changed (and often the ID changed with it).
*   **Consequences:** Temporary duplicates that become "permanent" in the ledger once both are imported.
*   **Warning signs:** Multiple transactions for the same amount/payee within a 3-day window, where one is cleared and one is not (or both are cleared but one has "PENDING" in its raw data).
*   **Prevention:** 
    *   Implement a **Fuzzy Match & Replace** logic for `PENDING` transactions.
    *   If a new `POSTED` transaction matches an existing `PENDING` one (Amount exact, Date ±3 days), update the existing record instead of inserting a new one.
*   **Phase:** Phase 2 (Harden `imported_id`) & Phase 3 (Logic Improvements).

### 3. Neglecting Pix `endToEndId`
Pix is the dominant payment method in Brazil. Every Pix transaction has a 32-character `endToEndId` which is globally unique and immutable across all banks.

*   **What goes wrong:** The integration uses generic matching for Pix transactions, ignoring the `endToEndId`.
*   **Consequences:** High risk of false positives or false negatives in deduplication, especially for frequent users of Pix who make multiple same-amount transfers.
*   **Warning signs:** Duplicate Pix transfers in the account, even when other transaction types are correctly deduplicated.
*   **Prevention:** 
    *   Extract `endToEndId` from `paymentData` or `descriptionRaw`.
    *   Prioritize `endToEndId` as the *absolute* primary key for Pix transactions. If it matches, it IS the same transaction, regardless of what other metadata says.
*   **Phase:** Phase 2 (Harden `imported_id`).

---

## Moderate Pitfalls

### 4. Date Shifting (Authorization vs. Settlement)
In Brazil (especially for Itaú and Bradesco), the `transactionDate` might reflect the purchase date when pending, but change to the settlement date (compensação) when posted.

*   **What goes wrong:** Exact date matching fails.
*   **Prevention:** Use a ±3 day window for deduplication matching. Never rely on an exact date match for transactions older than 24 hours.
*   **Phase:** Phase 3 (Logic Improvements).

### 5. Description "Cleanup" Mutation
Pluggy provides a "clean" `description` and a `descriptionRaw`. The clean description can change as Pluggy's AI improves or as the bank changes the merchant string.

*   **What goes wrong:** Using the "clean" description in a hash for a Synthetic ID makes the ID unstable.
*   **Prevention:** **Always** use `descriptionRaw` for ID construction and deduplication. It is the closest thing to the bank's original record.
*   **Phase:** Phase 2 (Harden `imported_id`).

---

## Minor Pitfalls

### 6. The "90-Day Loop" Performance
The current integration defaults to a 90-day sync window.

*   **What goes wrong:** As the ledger grows, re-processing 90 days of transactions using complex fuzzy matching becomes slow and error-prone.
*   **Prevention:** Use the `startingBalance` and `accountBalance` to verify integrity, but limit the "Fuzzy Match" window to the last 14 days. Transactions older than 14 days are highly unlikely to change from Pending to Posted.
*   **Phase:** Phase 3 (Logic Improvements).

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| **Diagnosis** | Misidentifying the root cause (assuming it's a bug in Actual when it's ID instability). | Log both `id` and `providerId` for every duplicate found. Compare them. |
| **ID Hardening** | Constructing a Synthetic ID that is *too* specific (causing missed matches). | Exclude "Status" and "Category" from the hash. Use only Date, Amount, and `descriptionRaw`. |
| **Testing** | Testing only with "Posted" transactions. | Must simulate a `PENDING` import followed by a `POSTED` update with a modified description. |

## Sources

- [Pluggy.ai Transaction Documentation](https://docs.pluggy.ai/docs/transactions)
- [Open Finance Brazil API Standards (BCB)](https://openfinancebrasil.atlassian.net/wiki/spaces/OF/pages/82313333/API+-+Transactions)
- [Actual Budget Bank Sync Logic](https://actualbudget.org/docs/transactions/duplicates)
- [Mastercard Open Finance Brazil Implementation Guide](https://www.mastercard.com/news/latin-america/pt-br/perspectivas/pt-br/2022/open-finance-no-brasil/)
