# Roadmap: AI Agent Integration

## Phases

- [x] **Phase 1: Diagnostics & Root Cause Analysis** - Instrument sync to capture raw provider IDs and trace deduplication logic.
- [ ] **Phase 2: Stable ID Implementation** - Harden `imported_id` derivation using Pix IDs, NSU, and metadata normalization.
- [ ] **Phase 3: Robust Reconciliation** - Handle Pending→Cleared transitions and date-shift edge cases to ensure zero-duplicate syncs.
- [ ] **Phase 4: AI Backend Foundation** - Set up the secure agent architecture, LangChain orchestration, and tool layer.
- [ ] **Phase 5: Insights & Automation Capabilities** - Implement the agent's ability to analyze data, generate reports, and suggest rules.
- [ ] **Phase 6: UI Integration & Safety Controls** - Integrate the AI into the UI with a persistent sidebar and a 3-level execution safety model.

### Milestone v1.2 — AI Chat: Working End-to-End

- [ ] **Phase 7: Worker Fix & Budget Data Tools** - Fix AIWorkerManager initialization sequence and wire agent tools to real budget data.
- [ ] **Phase 8: Onboarding Flow** - Complete the opt-in gate so users can unlock and enter the chat UI.
- [ ] **Phase 9: End-to-End Chat** - Connect sidebar to agent response rendering with persistent history across navigations.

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

### Phase 4: AI Backend Foundation

**Goal**: Set up the secure agent architecture, LangChain orchestration, and tool layer.
**Depends on**: Phase 3
**Requirements**: ARCH-01, ARCH-02, ARCH-03, SEC-01, SEC-02, TOOL-01
**Success Criteria**:

1. Backend service responds to queries using LangChain with LLM fallback support (Gemini/Claude).
2. API keys for LLMs are stored encrypted at rest and never exposed to the frontend.
3. User must explicitly grant permission via an opt-in flow before financial data is shared with the LLM.
4. The Tool Definition Layer successfully abstracts `loot-core` APIs for secure agent access with PII redaction.
5. AI conversation history is persisted on the server for cross-device support.
   **Plans**:

- [x] 04-01-PLAN.md — Secure Key Storage & Dependencies
- [x] 04-02-PLAN.md — AI Worker Isolation & Polyfills
- [ ] 04-03-PLAN.md — Semantic Tools & Redaction Strategy
- [ ] 04-04-PLAN.md — LangChain Agent & Self-Correction
- [ ] 04-05-PLAN.md — AI API, History & Secure Sessions

### Phase 5: Insights & Automation Capabilities

**Goal**: Implement the agent's ability to analyze data, generate reports, and suggest rules.
**Depends on**: Phase 4
**Requirements**: TOOL-02, TOOL-03, TOOL-04, TOOL-05, TOOL-06
**Success Criteria**:

1. Agent produces structured JSON reports strictly compatible with Actual Budget's dashboard schema.
2. Agent identifies transaction patterns and suggests automation rules (e.g., category mapping).
3. Agent can successfully execute a sync trigger tool call upon natural language request.
4. User can ask for a "Spending Report" and receive a valid, renderable JSON response.
   **Plans**: TBD

### Phase 6: UI Integration & Safety Controls

**Goal**: Integrate the AI into the UI with a persistent sidebar and a 3-level execution safety model.
**Depends on**: Phase 5
**Requirements**: UI-01, UI-02, UI-03, UI-04, UI-05, SEC-03
**Success Criteria**:

1. Persistent AI Sidebar and global search bar both accept natural language inputs for the agent.
2. Destructive actions (like creating automation rules) show a detailed preview before final "Strict Confirmation" (L3).
3. Users can toggle privacy settings in the configuration panel to mask sensitive data like transaction descriptions.
4. AI-driven actions are available contextually within the transaction list (e.g., "Auto-classify").
   **Plans**: TBD
   **UI hint**: yes

---

## Milestone v1.2 — AI Chat: Working End-to-End

### Phase 7: Worker Fix & Budget Data Tools

**Goal**: The agent backend reliably loads the active budget and exposes real transaction and account data to the LangChain tool layer.
**Depends on**: Phase 6 (v1.1 AI backend must be deployed)
**Requirements**: WORKER-01, WORKER-02, DATA-01, DATA-02
**Success Criteria**:

1. Sending a `/ai/query` request after server start no longer hangs or silently fails — the worker completes `LOAD_BUDGET` before accepting the call.
2. When budget loading fails, the caller receives an explicit error message (not a timeout or empty response).
3. The agent can answer "how much did I spend last month?" using real transaction data from the loaded budget.
4. The agent can answer "what are my current account balances?" returning live account metadata from the loaded budget.
   **Plans**: TBD

### Phase 8: Onboarding Flow

**Goal**: Users who have not opted in are prompted to complete the onboarding flow, and completing it unlocks the chat UI.
**Depends on**: Phase 7
**Requirements**: ONBOARD-01, ONBOARD-02
**Success Criteria**:

1. Opening the AI sidebar without having opted in shows the `AIOnboarding` prompt, not the chat interface.
2. Completing the opt-in flow (entering API key, confirming data sharing) transitions the sidebar directly to the chat view.
3. After a page reload, a user who previously opted in goes straight to chat — the onboarding prompt does not re-appear.
   **Plans**: TBD
   **UI hint**: yes

### Phase 9: End-to-End Chat

**Goal**: A user can send a message in the sidebar, receive an agent response backed by real budget data, and see the full conversation history persist across navigations.
**Depends on**: Phase 8
**Requirements**: CHAT-01, CHAT-02, CHAT-03
**Success Criteria**:

1. User types a question in `AgentSidebar`, submits it, and a response from the LangChain agent appears in the message thread within a reasonable wait.
2. Each request from `AgentSidebar` includes the active budget ID so the agent operates on the correct budget.
3. Navigating away from the budget view and returning shows the same conversation thread without losing messages.
   **Plans**: TBD
   **UI hint**: yes

## Progress Table

| Phase                       | Plans Complete | Status      | Completed  |
| --------------------------- | -------------- | ----------- | ---------- |
| 1. Diagnostics & Root Cause | 2/2            | Complete    | 2026-04-24 |
| 2. Stable ID Implementation | 0/2            | In Progress | -          |
| 3. Robust Reconciliation    | 0/1            | Not started | -          |
| 4. AI Backend Foundation    | 2/5            | In Progress | -          |
| 5. Insights & Automation    | 0/0            | Not started | -          |
| 6. UI Integration & Safety  | 0/0            | Not started | -          |
| 7. Worker Fix & Budget Data | 0/0            | Not started | -          |
| 8. Onboarding Flow          | 0/0            | Not started | -          |
| 9. End-to-End Chat          | 0/0            | Not started | -          |
