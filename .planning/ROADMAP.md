# Roadmap: Actual Budget Enhancements

## Milestones

- ✅ **v1.0 Pluggy Integration** — Phases 1-3 (shipped)
- ✅ **v1.1 AI Backend Foundation** — Phases 4-5 (shipped)
- ✅ **v1.2 AI Chat Working End-to-End** — Phases 6-7 (shipped)
- 🚧 **v1.3 AI Chat Polish** — Phases 10-11 (in progress)
- 🚧 **v1.4 Agent Write-Back & Categorization** — Phases 12-15 (in progress)
- 🚧 **v1.5 Batch AI Auto-Categorization** — Phases 16-18 (in progress)
- 🆕 **v1.6 Automatic Transfer Detection & Classification** — Phases 19-21 (planned)
- 🆕 **v1.7 AI Rule Assistant** — Phases 22-23 (planned)

## Phases

<details>
<summary>✅ v1.0 – v1.2 (Phases 1-7) — SHIPPED</summary>

Previous milestone phases (1-7) completed. See milestone archive for details.

</details>

### 🚧 v1.3 AI Chat Polish

**Milestone Goal:** Polish the existing chat experience with proper language, structured response rendering, and interaction feedback before expanding features.

- [ ] **Phase 10: Language & Localization** — Agent responds in PT-BR; all sidebar labels translated
- [ ] **Phase 11: Chat UI Polish** — Markdown rendering, Brazilian monetary formatting, visual message layout, loading indicator

### 🚧 v1.4 Agent Write-Back & Categorization

**Milestone Goal:** Evolve the AI agent from read-only to read-write — it can categorize transactions and create automatic categorization rules inside Actual Budget.

- [x] **Phase 12: Cleanup & Types Foundation** — Remove duplicate tool; define PendingAction types and ActionCollector shared infrastructure
- [ ] **Phase 13: Backend PendingActions Plumbing** — Thread pendingActions from agent processQuery() through worker → manager → HTTP response
- [ ] **Phase 14: Frontend Safety Gates & Execution** — UUID validation, confirmation modal, isApplying state, and loot-core write-back execution
- [ ] **Phase 15: Write-Back Tools & System Prompt** — Fix uncategorized filter, new categorization tools, system prompt categorization workflow

### 🆕 v1.5 Batch AI Auto-Categorization

**Milestone Goal:** Integrate actual-ai's batch classification logic into Actual Budget — a UI-triggered flow sends eligible uncategorized transactions to the LLM, returns suggestions, and lets the user review and confirm before any changes are applied.

- [x] **Phase 16: Backend Classify Endpoint** — `/ai/classify-transactions` endpoint with prompt generator, eligibility filter, and rate-limit compliance
- [ ] **Phase 17: Frontend Batch Classification UI** — "Classify with AI" button, progress indicator, and review modal with confirmation gate
- [ ] **Phase 18: Review Refinements & Tagging** — New category suggestion approval, success/miss tagging in transaction notes

## Phase Details

### Phase 10: Language & Localization

**Goal**: Users receive agent responses in Brazilian Portuguese and the entire AgentSidebar UI speaks Portuguese
**Depends on**: Phase 7 (v1.2 — working end-to-end AI chat)
**Requirements**: LANG-01, LANG-02
**Success Criteria** (what must be TRUE):

1. User types a query in Portuguese and the agent replies in Portuguese; user types in English and the agent replies in English (language-aware)
2. Every visible label, placeholder, and button in the AgentSidebar displays in Portuguese (no English strings remain)
3. The language-aware behavior persists across page refreshes and new chat sessions

**Plans**: 1 plan

Plans:

- [ ] 10-01-PLAN.md — Verify LANG-01 system prompt + create PT-BR locale file (LANG-02)

**UI hint**: yes

### Phase 11: Chat UI Polish

**Goal**: The chat interface renders structured content correctly, displays monetary values in the Brazilian format, visually distinguishes user from agent messages, and shows feedback while the agent is thinking
**Depends on**: Phase 10
**Requirements**: FORMAT-01, FORMAT-02, FORMAT-03, UX-01
**Success Criteria** (what must be TRUE):

1. Agent responses containing Markdown (bold text, bullet lists, code blocks) render with visual formatting rather than raw symbols
2. Monetary values in agent responses display as R$ 1.234,56 (dot as thousands separator, comma as decimal)
3. User messages and agent messages are visually distinct — different alignment, color, or style makes the conversation scannable at a glance
4. A loading indicator appears in the sidebar immediately after submitting a query and disappears when the agent reply arrives

**Plans**: TBD
**UI hint**: yes

### Phase 12: Cleanup & Types Foundation

**Goal**: Shared write-back infrastructure exists — duplicate tool removed, PendingAction discriminated union typed, ActionCollector class created and ready to be wired into the query path
**Depends on**: Phase 7 (v1.2 — working end-to-end AI chat)
**Requirements**: TOOL-02, INFRA-01, INFRA-02
**Success Criteria** (what must be TRUE):

1. `categorize_transactions_auto` no longer exists in `tools/index.ts` and is not registered in `agent.ts` — the agent tool list has no duplicate write tool
2. `packages/loot-core/src/types/ai-actions.ts` exists and exports `PendingAction` (discriminated union with `categorize_transaction` and `create_rule` variants) and `AgentQueryResult` types; TypeScript compilation passes with no new errors
3. `packages/sync-server/src/ai/action-collector.ts` exists and exports an `ActionCollector` class with an `add(action: PendingAction)` method and a `getAll()` method; unit tests cover basic add/getAll behavior

**Plans**: 2 plans

Plans:

- [ ] 12-01-PLAN.md — Delete categorize_transactions_auto (TOOL-02) + create ai-actions.ts types (INFRA-01)
- [ ] 12-02-PLAN.md — Create ActionCollector class and unit tests (INFRA-02)

### Phase 13: Backend PendingActions Plumbing

**Goal**: The full backend data path is wired — agent `processQuery()` accepts a collector and returns `AgentQueryResult`, and `pendingActions` reach the HTTP response body
**Depends on**: Phase 12
**Requirements**: INFRA-03, INFRA-04
**Success Criteria** (what must be TRUE):

1. Agent's `processQuery()` function signature accepts an `ActionCollector` parameter and returns `AgentQueryResult { response: string, pendingActions: PendingAction[] }` — TypeScript types enforce the contract
2. Worker `QUERY_AGENT` handler instantiates a fresh `ActionCollector` per query, passes it to `processQuery()`, and the returned `pendingActions` are included in the message sent back to the manager
3. `POST /ai/query` HTTP response body contains a `pendingActions` array field — an empty array `[]` is returned when no write-back actions were queued, verifiable with a direct API call

**Plans**: TBD

### Phase 14: Frontend Safety Gates & Execution

**Goal**: The frontend can safely execute write-back actions — UUID validation rejects hallucinated IDs, user must confirm before any mutation reaches loot-core, and the UI is locked during the write-back phase with a data re-fetch afterward
**Depends on**: Phase 13
**Requirements**: SAFE-01, SAFE-02, SAFE-03, INFRA-05
**Success Criteria** (what must be TRUE):

1. When a `pendingAction` contains a `categoryId` or `transactionId` not found in `budgetData`, the action is rejected before `send()` is called and a human-readable error message surfaces in the sidebar
2. When the agent response includes one or more `pendingActions`, a confirmation modal appears listing each proposed change (date, payee name, current category → proposed category); mutations are only applied after the user clicks confirm
3. During write-back execution the chat input and submit button are disabled; they re-enable only after all `pendingActions` have resolved and budget data has been re-fetched
4. Each verified `pendingAction` is executed via loot-core `send()` (`transaction-update` or `transactions-batch-update` for categorization; `rule-add` for rules) and the result is reported in the sidebar

**Plans**: TBD
**UI hint**: yes

### Phase 15: Write-Back Tools & System Prompt

**Goal**: The agent has correct, working write-back tools and the system prompt teaches it the full categorization workflow — list uncategorized transactions, group by payee, suggest categories, wait for confirmation, apply, offer rules
**Depends on**: Phase 14
**Requirements**: TOOL-01, TOOL-03, TOOL-04, PROMPT-01
**Success Criteria** (what must be TRUE):

1. `get_uncategorized_transactions` returns transactions where `category` is `null` or `undefined`; it no longer returns transactions that have a non-null category assigned
2. `apply_category_to_transaction` tool queues a `{ type: 'categorize_transaction', transactionId, categoryId }` pendingAction after resolving payee and category names to UUIDs from in-memory budget data; calling it with an unknown payee or category name returns a structured error rather than queuing an action with a hallucinated UUID
3. `create_categorization_rule` tool queues a `{ type: 'create_rule', rule: { stage: null, conditionsOp: 'and', conditions: [payee is <uuid>], actions: [set category <uuid>] } }` pendingAction with correctly resolved UUIDs
4. When a user asks the agent to "categorize my transactions", the agent follows the full workflow: lists uncategorized transactions, groups them by payee, proposes a category for each group, waits for user confirmation, then applies the approved changes

**Plans**: TBD

### Phase 16: Backend Classify Endpoint

**Goal**: The sync-server exposes a working `/ai/classify-transactions` endpoint that accepts frontend-provided budget data, filters eligible transactions, generates accurate category suggestions via the LLM, and respects provider rate limits
**Depends on**: Phase 7 (v1.2 — working end-to-end AI chat; existing LLM provider infrastructure)
**Requirements**: BE-01, BE-02, BE-03, FILT-01, FILT-02
**Success Criteria** (what must be TRUE):

1. A POST to `/ai/classify-transactions` with `{ transactions, categoryGroups, payees, rules }` returns `{ results: [{ transactionId, categoryId, categoryName }], failed: [{ transactionId, reason }] }` with HTTP 200 for a valid request
2. Transactions that are transfers (`transfer_id` non-null), parent splits (`is_parent = true`), off-budget, starting-balance entries, payee-less, or already tagged `#actual-ai-miss` are excluded from the payload sent to the LLM and do not appear in the results
3. The LLM receives a well-formed prompt (based on actual-ai's Handlebars template) that includes category groups, payee name, amount, type, date, and notes for each transaction; the suggested category matches an existing category from the provided list
4. When multiple transactions are sent in a single request, the endpoint processes them without exceeding the LLM provider's rate limits — requests are batched or paced using the existing sync-server rate limiter

**Plans**: 3 plans

Plans:

- [x] 16-01-PLAN.md — Types (ClassifyResult, ClassifyPayload, ClassifyResponse) + TransactionFilterer class (FILT-01, FILT-02)
- [x] 16-02-PLAN.md — generateClassifyPrompt TypeScript function (BE-02)
- [x] 16-03-PLAN.md — POST /ai/classify-transactions route handler (BE-01, BE-03)

### Phase 17: Frontend Batch Classification UI

**Goal**: Users can trigger batch classification from the transactions screen, watch progress as transactions are processed, and review all suggestions in a table before any category is written to the budget
**Depends on**: Phase 16
**Requirements**: FE-01, FE-02, FE-03
**Success Criteria** (what must be TRUE):

1. A "Classify with AI" button is visible on the transactions or account screen and clicking it initiates the batch classification flow against the `/ai/classify-transactions` endpoint
2. While classification is running, a progress indicator displays the count of processed transactions out of the total (e.g., "Classifying 23 of 47...") and updates as results arrive
3. After classification completes, a review modal or panel shows a table with payee, amount, and proposed category for every suggested transaction; no category change is written to the budget until the user explicitly confirms
4. User can dismiss the review UI without applying any changes and the budget remains unmodified

**Plans**: 2 plans

Plans:

- [ ] 17-01-PLAN.md — Classify with AI button in Header.tsx + modalsSlice type extension (FE-01, FE-03)
- [ ] 17-02-PLAN.md — ClassifyTransactionsModal component + Modals.tsx registration (FE-02)

**UI hint**: yes

### Phase 18: Review Refinements & Tagging

**Goal**: The review flow handles the edge case of unknown categories (letting users approve new category creation) and every processed transaction is tagged in its notes so future runs skip already-handled transactions
**Depends on**: Phase 17
**Requirements**: FE-04, TAG-01, TAG-02
**Success Criteria** (what must be TRUE):

1. When the LLM cannot match a transaction to an existing category and suggests a new category name, the review table shows that suggestion with a distinct indicator (e.g., "New: Streaming Services"); the user can approve or reject the creation before confirming
2. After the user confirms and changes are applied, every successfully categorized transaction has `#actual-ai` appended to its notes field
3. Every transaction the LLM could not classify has `#actual-ai-miss` appended to its notes field after confirmation; on the next classification run those transactions are excluded from the LLM payload automatically
4. Transactions tagged `#actual-ai` or `#actual-ai-miss` are visually identifiable in the review table (tag shown inline) so the user understands what will be marked

**Plans**: TBD
**UI hint**: yes

### 🆕 v1.6 Automatic Transfer Detection & Classification

**Milestone Goal:** Detect inter-account transfers and card payment transfers automatically before LLM categorization — transfers are identified by deterministic matching (amount + date proximity) and payee patterns, then shown separately from categorizable transactions for user review and confirmation.

- [x] **Phase 19: Backend Transfer Detection** — Implement transfer matching (±3 days, exact amount), card payment pattern detection (PGTO CARTAO, PAGAMENTO FATURA, etc.), credit reversal detection (CREDITO CARTAO); return all detected transfers with `type: 'transfer'` ✓ 2026-05-04
- [ ] **Phase 20: Transfer Detection Integration** — Integrate transfer detection into `/ai/classify-transactions` endpoint; return detected transfers separately from categorizable transactions; exclude transfers from LLM payload
- [ ] **Phase 21: Frontend Transfer Review & Pairing** — Show detected transfer pairs and unpaired candidates in review modal; allow user to confirm pairs, reject, or manually pair; apply confirmed transfers using `transactions-batch-update` with transfer payee linking

### Phase 19: Backend Transfer Detection

**Goal**: The backend can identify transfer pairs using deterministic matching and recognize common transfer patterns, categorizing them separately from transactions needing LLM classification
**Depends on**: Phase 7 (v1.2 — existing LLM infrastructure)
**Requirements**: TD-01, TD-02, TD-03, TD-04
**Success Criteria** (what must be TRUE):

1. A `TransferDetector` class exists and implements transfer pair matching: accepts a list of transactions and accounts, returns detected pairs where both transactions have same absolute amount, dates within ±3 days, opposite directions (one incoming, one outgoing), and are in different accounts
2. Card payment patterns are detected: payee/notes containing (case-insensitive) "PGTO CARTAO", "PAGAMENTO FATURA", "LUIZA CRED", "PGTO CARTAO CREDITO" are flagged as transfer-type candidates
3. Credit reversal patterns are detected: notes containing "CREDITO CARTAO" or "DEVOLUCAO SALDO CREDOR" on credit card accounts are flagged as credit transfer candidates
4. All detected transfers (paired or unpaired) are returned with `type: 'transfer'` in the results; the LLM never receives these transactions as input

**Plans**: 3 plans

Plans:

- [x] 19-01-PLAN.md — TransferDetector class + deterministic pair matching (TD-01)
- [x] 19-02-PLAN.md — Card payment + credit reversal pattern detection (TD-02, TD-03, TD-04)
- [x] 19-03-PLAN.md — Comprehensive unit tests (40+ cases covering all requirements)

### Phase 20: Transfer Detection Integration

**Goal**: The `/ai/classify-transactions` endpoint runs transfer detection before LLM classification and returns results categorized as transfers vs. categorizable transactions
**Depends on**: Phase 19
**Requirements**: BE-TRANS-01, BE-TRANS-02
**Success Criteria** (what must be TRUE):

1. The `/ai/classify-transactions` endpoint instantiates `TransferDetector`, runs it on the incoming transactions before sending to LLM, and returns a mixed result set: `{ results: [{ transactionId, type: 'transfer', suggestedPairId?: string }, { transactionId, type: 'category', categoryId, categoryName }, ...], failed: [...] }`
2. Detected transfer pairs include `suggestedPairId` (the paired transaction ID); unpaired transfers have `type: 'transfer'` with no `suggestedPairId`
3. Transactions with `type: 'transfer'` never reach the LLM; they are classified based on pattern matching alone
4. Existing transfer filtering (FILT-01) remains in place — transactions already with `transfer_id` are still excluded from detection (we only detect _new_ transfers)

**Plans**: TBD

### Phase 21: Frontend Transfer Review & Pairing

**Goal**: Users can review detected transfer pairs and unpaired candidates, approve/reject pairs, manually pair unpaired transfers, and apply confirmed transfers to the budget
**Depends on**: Phase 20
**Requirements**: FE-TRANS-01, FE-TRANS-02, FE-TRANS-03, FE-TRANS-04, FE-TRANS-05
**Success Criteria** (what must be TRUE):

1. The ClassifyTransactionsModal review table shows detected transfer pairs with a "Transfer" badge and both transaction rows (from → to) grouped together, with a toggle to approve/reject the pair
2. Unpaired transfer candidates are shown separately with a "Transfer candidate" label and a dropdown allowing the user to select a paired transaction from the batch or leave unpaired (to be categorized)
3. User can toggle off a transfer suggestion and convert it to a categorizable transaction; toggling off a pair shows both transactions in the regular category review section
4. When user confirms, transfer pairs are applied via `send('transactions-batch-update', { updated: [...with transfer_id set bidirectionally and payee set to transfer payee...], runTransfers: true })`
5. After transfer application, both transactions in each pair are tagged with `#actual-transfer` in notes; paired transactions no longer appear as uncategorized on the next classification run

**Plans**: TBD
**UI hint**: yes

### 🆕 v1.7 AI Rule Assistant

**Milestone Goal:** Give the AI agent full rule management capability — it can list existing rules, suggest rules based on uncategorized transaction patterns, create new rules, and update existing rules, all with user confirmation before any mutation is applied.

- [ ] **Phase 22: Rule Data Plumbing** — Rules flow from frontend to agent context; PendingAction type supports `create_rule` and `update_rule` variants; AgentSidebar executes rule mutations after confirmation
- [x] **Phase 23: Rule Management Tools** — Four working rule tools (`list_rules`, `suggest_rules_for_uncategorized`, `create_rule`, `update_rule`) and an updated system prompt that teaches the full rule management workflow ✓ 2026-05-06

### Phase 22: Rule Data Plumbing

**Goal**: The infrastructure for rule mutations is in place — rules flow from frontend to agent context, PendingAction type supports rule variants, and AgentSidebar executes rule mutations after user confirmation
**Depends on**: Phase 14 (Frontend Safety Gates & Execution — confirmation gate infrastructure)
**Requirements**: RULE-DATA-01, RULE-TYPES-01, RULE-FE-01
**Success Criteria** (what must be TRUE):

1. AgentSidebar fetches rules via `send('rules-get')` and includes them in `budgetData`; worker maps `rules-get` in the in-memory context so tools can read rules without opening budget SQLite
2. `PendingAction` type in `ai-actions.ts` has a `create_rule` variant (with full RuleEntity-compatible structure: stage, conditionsOp, conditions, actions) and an `update_rule` variant (ruleId + changes object); TypeScript compiles with no new errors
3. AgentSidebar `case 'create_rule': await send('rules-add', action.rule)` and `case 'update_rule': await send('rule-update', ...)` are wired and only execute after user confirmation (same gate as existing categorization pendingActions)

**Plans**: 3 plans

Plans:

- [ ] 22-01-PLAN.md — Widen PendingAction types: add UpdateRuleAction, use NewRuleEntity (RULE-TYPES-01)
- [ ] 22-02-PLAN.md — Backend pipeline: agent.ts processQuery + worker.ts rules-get + manager.ts type tightening + app-ai.ts pendingActions in response (RULE-DATA-01)
- [ ] 22-03-PLAN.md — AgentSidebar: rules fetch, pendingActions state, inline confirmation strip, handleConfirm execution (RULE-DATA-01, RULE-FE-01)

### Phase 23: Rule Management Tools

**Goal**: The agent has four working rule tools and an updated system prompt that teaches the full rule management workflow
**Depends on**: Phase 22
**Requirements**: RULE-01, RULE-02, RULE-03, RULE-04, RULE-PROMPT-01
**Success Criteria** (what must be TRUE):

1. `list_rules` tool returns all rules from `context.send('rules-get')` with payee/category UUIDs resolved to readable names; calling it from the agent chat returns a human-readable summary with no raw UUIDs
2. `suggest_rules_for_uncategorized` tool groups uncategorized transactions by payee and returns suggestions with payee name, suggested category (from existing categories), transaction count, and sample transaction
3. `create_rule` tool queues a `create_rule` pendingAction with stage, conditionsOp, conditions[], and actions[] validated against the budget data; calling it with an unknown category UUID returns a structured error
4. `update_rule` tool queues an `update_rule` pendingAction with the target ruleId and updated actions; calling it with an unknown ruleId returns a structured error
5. The system prompt teaches the agent: list rules before suggesting, explain rules in plain language before creating, check for duplicates, stage guidance (null for categorization, pre for payee rename), and condition guidance (is for exact payees, contains for variable suffixes)

**Plans**: 3 plans

Plans:

- [x] 23-01-PLAN.md — list_rules + suggest_rules_for_uncategorized read-only tools (RULE-01, RULE-02)
- [x] 23-02-PLAN.md — create_rule + update_rule write tools + agent.ts registration (RULE-03, RULE-04)
- [x] 23-03-PLAN.md — System prompt rule management section + test verification (RULE-PROMPT-01)

## Progress

| Phase                                  | Milestone | Plans Complete | Status      | Completed  |
| -------------------------------------- | --------- | -------------- | ----------- | ---------- |
| 10. Language & Localization            | v1.3      | 0/1            | In planning | -          |
| 11. Chat UI Polish                     | v1.3      | 0/TBD          | Not started | -          |
| 12. Cleanup & Types Foundation         | v1.4      | 2/2            | Complete    | 2026-04-28 |
| 13. Backend PendingActions Plumbing    | v1.4      | 0/TBD          | Not started | -          |
| 14. Frontend Safety Gates & Execution  | v1.4      | 0/TBD          | Not started | -          |
| 15. Write-Back Tools & System Prompt   | v1.4      | 0/TBD          | Not started | -          |
| 16. Backend Classify Endpoint          | v1.5      | 3/3            | Complete    | 2026-05-02 |
| 17. Frontend Batch Classification UI   | v1.5      | 0/2            | Not started | -          |
| 18. Review Refinements & Tagging       | v1.5      | 0/TBD          | Not started | -          |
| 19. Backend Transfer Detection         | v1.6      | 0/3            | In planning | -          |
| 20. Transfer Detection Integration     | v1.6      | 0/TBD          | Not started | -          |
| 21. Frontend Transfer Review & Pairing | v1.6      | 0/TBD          | Not started | -          |
| 22. Rule Data Plumbing                 | v1.7      | 0/3            | In planning | -          |
| 23. Rule Management Tools              | v1.7      | 3/3            | Complete    | 2026-05-06 |

## Backlog

### Phase 999.1: Follow-up — Phase 16 verification gaps (BACKLOG)

**Goal:** Resolve two verification failures deferred from Phase 16 (Backend Classify Endpoint)
**Source phase:** 16
**Deferred at:** 2026-05-05 during /gsd-next advancement to Phase 22
**Items:**

- [ ] FILT-01: off-budget account transactions excluded — `TransactionFilterer` has no `accounts` parameter; off-budget exclusion currently relies on frontend pre-filtering (backend enforcement absent)
- [ ] SC-4: wire existing sync-server `express-rate-limit` infrastructure to `/ai/classify-transactions` — currently only uses sequential `for...of` loop pacing
