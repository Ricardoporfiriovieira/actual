# Requirements: v1.5 Batch AI Auto-Categorization + v1.6 Automatic Transfer Detection

## Milestone v1.5 Requirements (In Progress)

### Backend

- [ ] **BE-01**: User can trigger batch transaction classification — POST `/ai/classify-transactions` on the sync-server accepts `{ transactions, categoryGroups, payees, rules }` and returns `{ results: [{ transactionId, categoryId, categoryName }], failed: [{ transactionId, reason }] }`
- [ ] **BE-02**: User gets accurate category suggestions — prompt generator based on `actual-ai`'s Handlebars template (category groups, payee, amount, type, date, notes) integrated with the existing LLM provider infrastructure on sync-server
- [ ] **BE-03**: Classification respects LLM rate limits — batch processing uses the existing sync-server rate limiter per provider so requests do not exceed provider quotas

### Frontend

- [ ] **FE-01**: User can start batch classification from the UI — "Classify with AI" button available on the transactions or account screen that triggers the batch classification flow
- [ ] **FE-02**: User reviews suggestions before any changes are applied — review modal/panel shows a table with payee, amount, and proposed category for each transaction; mutations are applied only after user confirmation
- [ ] **FE-03**: User can see classification progress — progress indicator shows how many transactions have been processed out of total (e.g., "Classifying 23 of 47...")
- [ ] **FE-04**: User can approve new category creation — when the LLM cannot find a matching existing category, it suggests a new category name; the review screen lets the user approve its creation before applying

### Filtering

- [ ] **FILT-01**: Only eligible uncategorized transactions are sent for classification — filter excludes: transfers (`transfer_id` non-null), parent split transactions (`is_parent = true`), off-budget account transactions, starting balance transactions, and transactions with no `payee` and no `imported_payee`
- [ ] **FILT-02**: Previously unclassifiable transactions are skipped — transactions already tagged `#actual-ai-miss` in notes are excluded unless the user explicitly chooses to reprocess them

### Tagging

- [ ] **TAG-01**: Successfully classified transactions are marked — `#actual-ai` is appended to the transaction notes after the category is applied
- [ ] **TAG-02**: Unclassifiable transactions are marked — `#actual-ai-miss` is appended to the notes of transactions the LLM could not classify, preventing repeated processing

---

## Milestone v1.6 Requirements (New)

### Backend Transfer Detection

- [ ] **TD-01**: Backend identifies transfer pairs deterministically — POST `/ai/classify-transactions` runs a pre-filter that matches transactions by: same absolute amount, dates within ±3 days, one outgoing and one incoming to different accounts owned by the user
- [ ] **TD-02**: Backend identifies card payment transfers — detects transactions with payee/notes containing `PGTO CARTAO`, `PAGAMENTO FATURA`, `LUIZA CRED`, `PGTO CARTAO CREDITO` (case-insensitive) as transfer-type candidates; prioritizes these patterns to reduce false positives
- [ ] **TD-03**: Backend identifies credit reversals — detects transactions with notes containing `CREDITO CARTAO`, `DEVOLUCAO SALDO CREDOR` as incoming credit transfers on credit card accounts
- [ ] **TD-04**: Transfer detection is lossless — all detected transfers are returned in the classification results with `type: 'transfer'` and optional `suggestedPairId` (if a pair was found); the LLM never receives these transactions

### Backend Integration

- [ ] **BE-TRANS-01**: Transfer detection runs before LLM classification — `/ai/classify-transactions` results include both transfers (type='transfer') and categorizable transactions (type='category')
- [ ] **BE-TRANS-02**: Unpaired transfers are returned — transactions that match transfer patterns but have no detected pair are still returned as type='transfer' so frontend can show them as candidates for manual pairing

### Frontend Transfer Review

- [ ] **FE-TRANS-01**: Detected transfer pairs are shown — review modal shows transfer pairs as "Transfer: Account A → Account B" with an approve/reject toggle for each pair
- [ ] **FE-TRANS-02**: Unpaired transfer candidates are shown — transactions detected as transfers but without a pair are listed separately; user can select from existing transactions to pair manually or skip
- [ ] **FE-TRANS-03**: User can override transfer detection — user can toggle a transfer suggestion off, converting it back to a categorizable transaction, or reject a pair and re-categorize individually

### Frontend Execution

- [ ] **FE-TRANS-04**: Transfer pairs are created on confirmation — when user confirms, transfer pairs are applied using `send('transactions-batch-update', { updated: [...], runTransfers: true })` with both transactions having `transfer_id` bidirectionally set and payee set to the transfer payee for the destination account
- [ ] **FE-TRANS-05**: Transfer tagging — after applying transfers, both transactions in the pair are tagged with `#actual-transfer` in notes to indicate they were paired by the AI classification

---

## Future Requirements (Deferred)

- Web search tool for merchant lookup (ValueSerp / free DuckDuckGo) to improve LLM accuracy on unknown payees
- Rule-based pre-classification: apply matching Actual rules before sending to LLM (reducing API calls)
- Scheduled auto-classification (cron-based, like actual-ai's `CLASSIFICATION_SCHEDULE_CRON`)
- Customizable prompt template via UI settings
- "Rerun missed transactions" toggle in the classification UI
- Transfer confidence scoring: show user how confident the detection was for each pair

## Out of Scope

- Standalone Docker service (actual-ai approach) — integration is in-app, budget data flows from frontend
- Server-side budget file access — E2EE constraint; server never opens budget SQLite
- Real-time streaming classification results — batch endpoint returns all results at once
- Auto-apply without review — user confirmation required before any mutation
- Automatic transfer pairing without user review — all detected transfers require explicit user confirmation before applying

## Traceability

| Requirement | Phase | Milestone | Status  |
| ----------- | ----- | --------- | ------- |
| BE-01       | 16    | v1.5      | Pending |
| BE-02       | 16    | v1.5      | Pending |
| BE-03       | 16    | v1.5      | Pending |
| FILT-01     | 16    | v1.5      | Pending |
| FILT-02     | 16    | v1.5      | Pending |
| FE-01       | 17    | v1.5      | Pending |
| FE-02       | 17    | v1.5      | Pending |
| FE-03       | 17    | v1.5      | Pending |
| FE-04       | 18    | v1.5      | Pending |
| TAG-01      | 18    | v1.5      | Pending |
| TAG-02      | 18    | v1.5      | Pending |
| TD-01       | 19    | v1.6      | Pending |
| TD-02       | 19    | v1.6      | Pending |
| TD-03       | 19    | v1.6      | Pending |
| TD-04       | 19    | v1.6      | Pending |
| BE-TRANS-01 | 20    | v1.6      | Pending |
| BE-TRANS-02 | 20    | v1.6      | Pending |
| FE-TRANS-01 | 21    | v1.6      | Pending |
| FE-TRANS-02 | 21    | v1.6      | Pending |
| FE-TRANS-03 | 21    | v1.6      | Pending |
| FE-TRANS-04 | 21    | v1.6      | Pending |
| FE-TRANS-05 | 21    | v1.6      | Pending |
