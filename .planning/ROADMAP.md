# Roadmap: Actual Budget Enhancements

## Milestones

- ✅ **v1.0 Pluggy Integration** — Phases 1-3 (shipped)
- ✅ **v1.1 AI Backend Foundation** — Phases 4-5 (shipped)
- ✅ **v1.2 AI Chat Working End-to-End** — Phases 6-7 (shipped)
- 🚧 **v1.3 AI Chat Polish** — Phases 10-11 (paused)
- 🚧 **v1.4 Agent Write-Back & Categorization** — Phases 12-15 (paused, Phase 12 done)
- 🚧 **v1.5 Batch AI Auto-Categorization** — Phases 16-18 (paused, Phase 16 done)
- 🚧 **v1.6 Automatic Transfer Detection & Classification** — Phases 19-21 (paused, Phase 19 done)
- ✅ **v1.7 AI Rule Assistant** — Phases 22-23 (shipped 2026-05-06)

## Phases

<details>
<summary>✅ v1.0 – v1.2 (Phases 1-7) — SHIPPED</summary>

Previous milestone phases (1-7) completed. See milestone archive for details.

</details>

<details>
<summary>✅ v1.7 AI Rule Assistant (Phases 22-23) — SHIPPED 2026-05-06</summary>

- [x] Phase 22: Rule Data Plumbing (3/3 plans) — completed 2026-05-05
- [x] Phase 23: Rule Management Tools (3/3 plans) — completed 2026-05-06

Full archive: `.planning/milestones/v1.7-ROADMAP.md`

</details>

### 🚧 v1.3 AI Chat Polish (Paused)

**Milestone Goal:** Polish the existing chat experience with proper language, structured response rendering, and interaction feedback before expanding features.

- [ ] **Phase 10: Language & Localization** — Agent responds in PT-BR; all sidebar labels translated
- [ ] **Phase 11: Chat UI Polish** — Markdown rendering, Brazilian monetary formatting, visual message layout, loading indicator

### 🚧 v1.4 Agent Write-Back & Categorization (Paused)

**Milestone Goal:** Evolve the AI agent from read-only to read-write — it can categorize transactions and create automatic categorization rules inside Actual Budget.

- [x] **Phase 12: Cleanup & Types Foundation** — Remove duplicate tool; define PendingAction types and ActionCollector shared infrastructure ✓ 2026-04-28
- [ ] **Phase 13: Backend PendingActions Plumbing** — Thread pendingActions from agent processQuery() through worker → manager → HTTP response
- [ ] **Phase 14: Frontend Safety Gates & Execution** — UUID validation, confirmation modal, isApplying state, and loot-core write-back execution
- [ ] **Phase 15: Write-Back Tools & System Prompt** — Fix uncategorized filter, new categorization tools, system prompt categorization workflow

### 🚧 v1.5 Batch AI Auto-Categorization (Paused)

**Milestone Goal:** Integrate actual-ai's batch classification logic into Actual Budget — a UI-triggered flow sends eligible uncategorized transactions to the LLM, returns suggestions, and lets the user review and confirm before any changes are applied.

- [x] **Phase 16: Backend Classify Endpoint** — `/ai/classify-transactions` endpoint with prompt generator, eligibility filter, and rate-limit compliance ✓ 2026-05-02
- [ ] **Phase 17: Frontend Batch Classification UI** — "Classify with AI" button, progress indicator, and review modal with confirmation gate
- [ ] **Phase 18: Review Refinements & Tagging** — New category suggestion approval, success/miss tagging in transaction notes

### 🚧 v1.6 Automatic Transfer Detection & Classification (Paused)

**Milestone Goal:** Detect inter-account transfers and card payment transfers automatically before LLM categorization.

- [x] **Phase 19: Backend Transfer Detection** — `TransferDetector` class with pair matching, card payment patterns, credit reversal detection ✓ 2026-05-04
- [ ] **Phase 20: Transfer Detection Integration** — Integrate transfer detection into `/ai/classify-transactions`; return transfers separately from categorizable transactions
- [ ] **Phase 21: Frontend Transfer Review & Pairing** — Show detected transfer pairs and unpaired candidates in review modal; confirm pairs via `transactions-batch-update`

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
**Status**: Complete (2026-04-28)

Plans:

- [x] 12-01-PLAN.md — Delete categorize_transactions_auto (TOOL-02) + create ai-actions.ts types (INFRA-01)
- [x] 12-02-PLAN.md — Create ActionCollector class and unit tests (INFRA-02)

### Phase 13: Backend PendingActions Plumbing

**Goal**: The full backend data path is wired — agent `processQuery()` accepts a collector and returns `AgentQueryResult`, and `pendingActions` reach the HTTP response body
**Depends on**: Phase 12
**Requirements**: INFRA-03, INFRA-04

**Plans**: TBD

### Phase 14: Frontend Safety Gates & Execution

**Goal**: The frontend can safely execute write-back actions — UUID validation rejects hallucinated IDs, user must confirm before any mutation reaches loot-core, and the UI is locked during the write-back phase with a data re-fetch afterward
**Depends on**: Phase 13
**Requirements**: SAFE-01, SAFE-02, SAFE-03, INFRA-05

**Plans**: TBD
**UI hint**: yes

### Phase 15: Write-Back Tools & System Prompt

**Goal**: The agent has correct, working write-back tools and the system prompt teaches it the full categorization workflow
**Depends on**: Phase 14
**Requirements**: TOOL-01, TOOL-03, TOOL-04, PROMPT-01

**Plans**: TBD

### Phase 16: Backend Classify Endpoint

**Goal**: The sync-server exposes a working `/ai/classify-transactions` endpoint that accepts frontend-provided budget data, filters eligible transactions, generates accurate category suggestions via the LLM, and respects provider rate limits
**Depends on**: Phase 7 (v1.2 — working end-to-end AI chat; existing LLM provider infrastructure)
**Requirements**: BE-01, BE-02, BE-03, FILT-01, FILT-02
**Status**: Complete (2026-05-02)

Plans:

- [x] 16-01-PLAN.md — Types (ClassifyResult, ClassifyPayload, ClassifyResponse) + TransactionFilterer class (FILT-01, FILT-02)
- [x] 16-02-PLAN.md — generateClassifyPrompt TypeScript function (BE-02)
- [x] 16-03-PLAN.md — POST /ai/classify-transactions route handler (BE-01, BE-03)

### Phase 17: Frontend Batch Classification UI

**Goal**: Users can trigger batch classification from the transactions screen, watch progress as transactions are processed, and review all suggestions in a table before any category is written to the budget
**Depends on**: Phase 16
**Requirements**: FE-01, FE-02, FE-03

Plans:

- [ ] 17-01-PLAN.md — Classify with AI button in Header.tsx + modalsSlice type extension (FE-01, FE-03)
- [ ] 17-02-PLAN.md — ClassifyTransactionsModal component + Modals.tsx registration (FE-02)

**UI hint**: yes

### Phase 18: Review Refinements & Tagging

**Goal**: The review flow handles the edge case of unknown categories (letting users approve new category creation) and every processed transaction is tagged in its notes so future runs skip already-handled transactions
**Depends on**: Phase 17
**Requirements**: FE-04, TAG-01, TAG-02

**Plans**: TBD
**UI hint**: yes

### Phase 19: Backend Transfer Detection

**Goal**: The backend can identify transfer pairs using deterministic matching and recognize common transfer patterns
**Depends on**: Phase 7 (v1.2 — existing LLM infrastructure)
**Requirements**: TD-01, TD-02, TD-03, TD-04
**Status**: Complete (2026-05-04)

Plans:

- [x] 19-01-PLAN.md — TransferDetector class + deterministic pair matching (TD-01)
- [x] 19-02-PLAN.md — Card payment + credit reversal pattern detection (TD-02, TD-03, TD-04)
- [x] 19-03-PLAN.md — Comprehensive unit tests (40+ cases covering all requirements)

### Phase 20: Transfer Detection Integration

**Goal**: The `/ai/classify-transactions` endpoint runs transfer detection before LLM classification and returns results categorized as transfers vs. categorizable transactions
**Depends on**: Phase 19
**Requirements**: BE-TRANS-01, BE-TRANS-02

**Plans**: TBD

### Phase 21: Frontend Transfer Review & Pairing

**Goal**: Users can review detected transfer pairs and unpaired candidates, approve/reject pairs, manually pair unpaired transfers, and apply confirmed transfers to the budget
**Depends on**: Phase 20
**Requirements**: FE-TRANS-01, FE-TRANS-02, FE-TRANS-03, FE-TRANS-04, FE-TRANS-05

**Plans**: TBD
**UI hint**: yes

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
| 19. Backend Transfer Detection         | v1.6      | 3/3            | Complete    | 2026-05-04 |
| 20. Transfer Detection Integration     | v1.6      | 0/TBD          | Not started | -          |
| 21. Frontend Transfer Review & Pairing | v1.6      | 0/TBD          | Not started | -          |
| 22. Rule Data Plumbing                 | v1.7      | 3/3            | Complete    | 2026-05-05 |
| 23. Rule Management Tools              | v1.7      | 3/3            | Complete    | 2026-05-06 |

## Backlog

### Phase 999.1: Follow-up — Phase 16 verification gaps (BACKLOG)

**Goal:** Resolve two verification failures deferred from Phase 16 (Backend Classify Endpoint)
**Source phase:** 16
**Deferred at:** 2026-05-05 during /gsd-next advancement to Phase 22
**Items:**

- [ ] FILT-01: off-budget account transactions excluded — `TransactionFilterer` has no `accounts` parameter; off-budget exclusion currently relies on frontend pre-filtering (backend enforcement absent)
- [ ] SC-4: wire existing sync-server `express-rate-limit` infrastructure to `/ai/classify-transactions` — currently only uses sequential `for...of` loop pacing
