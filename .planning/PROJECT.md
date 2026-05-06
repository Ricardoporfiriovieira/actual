# Actual Budget Enhancements

## Core Value

Continuous improvement of Actual Budget through targeted AI features and integrations.

## Current State — Post v1.7

**Shipped:** v1.7 AI Rule Assistant (2026-05-06)

The AI agent can now manage Actual Budget rules through natural language: list existing rules with human-readable names, receive payee-frequency-based suggestions for uncategorized transactions, create new rules, and update existing rules — all gated behind a frontend confirmation strip before any mutation reaches loot-core. E2EE constraint preserved throughout.

## Paused Milestones (pick up with /gsd-new-milestone or /gsd-plan-phase)

**v1.3 AI Chat Polish** (Phases 10-11, never executed):

- Phase 10: PT-BR locale file, AgentSidebar label translation
- Phase 11: Markdown rendering, R$ formatter, visual message layout, loading indicator

**v1.4 Agent Write-Back & Categorization** (Phases 12-15, Phase 12 done):

- Phase 12 ✅: PendingAction types + ActionCollector scaffolding (2026-04-28)
- Phases 13-15: backend plumbing, frontend safety gates, write-back tools still pending

**v1.5 Batch AI Auto-Categorization** (Phases 16-18, Phase 16 done):

- Phase 16 ✅: `/ai/classify-transactions` backend endpoint (2026-05-02)
- Phases 17-18: frontend review modal, tagging still pending

**v1.6 Automatic Transfer Detection** (Phases 19-21, Phase 19 done):

- Phase 19 ✅: `TransferDetector` class (2026-05-04)
- Phases 20-21: integration into classify endpoint, frontend review still pending

## Validated Requirements

**v1.0 — Pluggy Integration:**

- Pluggy.ai authentication and account linking
- Transaction download from Pluggy
- 3-pass reconciliation engine
- `imported_id` field as primary dedup key
- Manual sync trigger

**v1.1 — AI Backend Foundation:**

- Backend AI service on `sync-server` (Express + SQLite)
- `/ai/query`, `/ai/opt-in`, `/ai/history` routes
- Encrypted API key storage (AES at rest)
- LangChain orchestration with Gemini/Claude fallback
- AI conversation history persisted server-side
- AgentSidebar.tsx and AIOnboarding.tsx frontend components

**v1.2 — AI Chat Working End-to-End:**

- `BudgetPayload` type defined and threaded through manager → worker
- Worker `LOAD_BUDGET` and `QUERY_AGENT` stubs replaced with real in-memory store and LangChain agent invocation
- Agent tools use in-memory budget data (transactions, accounts)
- AgentSidebar fetches 90-day transaction snapshot and sends `budgetData` with each `/ai/query` request

**v1.7 — AI Rule Assistant:**

- ✓ RULE-DATA-01 — Rules flow frontend → `BudgetPayload` → worker in-memory → tools — v1.7
- ✓ RULE-TYPES-01 — `PendingAction` union extended with `CreateRuleAction` + `UpdateRuleAction` — v1.7
- ✓ RULE-FE-01 — AgentSidebar confirmation strip dispatches `rules-add` / `rule-update` — v1.7
- ✓ RULE-01 — `list_rules` tool with UUID resolution — v1.7
- ✓ RULE-02 — `suggest_rules_for_uncategorized` with frequency inference — v1.7
- ✓ RULE-03 — `create_rule` with array UUID validation — v1.7
- ✓ RULE-04 — `update_rule` with ruleId existence check — v1.7
- ✓ RULE-PROMPT-01 — System prompt `## RULE MANAGEMENT` section — v1.7

## Active Requirements

(Pending milestones v1.3–v1.6 — see archived REQUIREMENTS.md at `.planning/milestones/v1.7-REQUIREMENTS.md`)

Next milestone to define: consider sequencing v1.3/v1.4 chat polish and write-back, or continue v1.5/v1.6 classification and transfer features.

## Out of Scope

- Direct frontend LLM calls (security risk)
- Unstructured UI generation (HTML/React output)
- Standalone Docker service (actual-ai approach) — integration is in-app
- Server-side budget file access — E2EE constraint; server never opens budget SQLite
- Real-time streaming classification results
- Auto-apply without review — user confirmation always required

## Context

**Codebase map:** `.planning/codebase/`

**Architecture:** AI logic on `sync-server`, budget data delivered by frontend (E2EE preserved). Tools read from in-memory `BudgetPayload`. Write-backs via `pendingActions` pipeline → frontend `send()`.

**Key files:**

- `packages/sync-server/src/ai/tools/index.ts` — all agent tools
- `packages/sync-server/src/ai/agent.ts` — `processQuery()`, tool registration
- `packages/sync-server/src/ai/worker.ts` — `BudgetPayload`, in-memory context
- `packages/desktop-client/src/components/sidebar/AgentSidebar.tsx` — confirmation gate

## Constraints

- **Tech stack:** TypeScript / LangChain
- **Security:** API keys strictly in backend, encrypted. Explicit user opt-in for data sharing.
- **E2EE:** Server never opens budget SQLite — all reads via frontend-sent payload, all writes via frontend `send()` after user confirmation.
- **Output:** JSON only, strictly matching Actual Budget report schema.

## Key Decisions

| Decision                                 | Rationale                                                                             | Outcome           |
| ---------------------------------------- | ------------------------------------------------------------------------------------- | ----------------- |
| Backend Orchestration                    | Ensures API keys are secure and prevents frontend overload                            | ✓ Good            |
| LangChain                                | Standardizes tool calling and multi-step reasoning                                    | ✓ Good            |
| Tool Definition Layer                    | Decouples AI from raw APIs, ensuring semantic and secure access                       | ✓ Good            |
| JSON-only Output                         | UI rendering remains deterministic and safe                                           | ✓ Good            |
| `pendingActions` pipeline                | Server queues writes, frontend confirms and executes — preserves E2EE                 | ✓ Good            |
| `ActionCollector` per-query              | Instantiated inside `processQuery()` to prevent action leakage across queries         | ✓ Good            |
| Structural `Collector` type              | Avoids oxlint rewriting relative imports to non-existent `#ai/action-collector` alias | ✓ Good            |
| `UpdateRuleAction` actions-only          | `ruleId + RuleActionEntity[]` only; stage/conditions changes deferred                 | — Pending revisit |
| `fetchedRules.find()` merge              | Frontend merges rule for `update_rule` — server requires full `RuleEntity`            | ✓ Good            |
| `modelWithTools` inside `processQuery()` | Enables per-query `collectorTools` (create_rule, update_rule) in same binding         | ✓ Good            |

---

_Last updated: 2026-05-06 after v1.7 AI Rule Assistant milestone_
