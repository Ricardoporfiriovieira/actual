# Requirements: v1.5 Batch AI Auto-Categorization

## Milestone v1.5 Requirements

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

## Future Requirements (Deferred)

- Web search tool for merchant lookup (ValueSerp / free DuckDuckGo) to improve LLM accuracy on unknown payees
- Rule-based pre-classification: apply matching Actual rules before sending to LLM (reducing API calls)
- Scheduled auto-classification (cron-based, like actual-ai's `CLASSIFICATION_SCHEDULE_CRON`)
- Customizable prompt template via UI settings
- "Rerun missed transactions" toggle in the classification UI

## Out of Scope

- Standalone Docker service (actual-ai approach) — integration is in-app, budget data flows from frontend
- Server-side budget file access — E2EE constraint; server never opens budget SQLite
- Real-time streaming classification results — batch endpoint returns all results at once
- Auto-apply without review — user confirmation required before any mutation

## Traceability

| Requirement | Phase    | Status  |
| ----------- | -------- | ------- |
| BE-01       | Phase 16 | Pending |
| BE-02       | Phase 16 | Pending |
| BE-03       | Phase 16 | Pending |
| FILT-01     | Phase 16 | Pending |
| FILT-02     | Phase 16 | Pending |
| FE-01       | Phase 17 | Pending |
| FE-02       | Phase 17 | Pending |
| FE-03       | Phase 17 | Pending |
| FE-04       | Phase 18 | Pending |
| TAG-01      | Phase 18 | Pending |
| TAG-02      | Phase 18 | Pending |
