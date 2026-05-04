# Actual Budget Enhancements

## Core Value

Continuous improvement of Actual Budget through targeted features and integrations.

## Current Milestone: v1.7 AI Rule Assistant

**Goal:** Permitir que o usuário peça ao agente de IA para visualizar, sugerir, criar e editar rules de categorização no Actual Budget — usando o mesmo fluxo de confirmação via pendingAction da categorização.

**Target features:**

- `list_rules` tool — lista rules existentes com nomes legíveis (payee/categoria, sem UUIDs)
- `suggest_rules_for_uncategorized` tool — agrupa transações não categorizadas por payee e propõe rules
- `create_rule` tool — enfileira pendingAction `create_rule`; frontend executa via `send('rules-add', rule)`
- `update_rule` tool — enfileira pendingAction `update_rule`; frontend executa via `send('rule-update', ...)`
- Frontend: handlers para novos tipos de pendingAction no AgentSidebar; envio de `rules` no `budgetData`
- Worker: mapeia `rules-get` no contexto de dados de budget em memória
- System prompt: fluxo de gerenciamento de rules, regras de negócio (seleção de estágio, dedup, preferência `is` vs `contains`)

## Previous Milestone: v1.6 Automatic Transfer Detection & Classification (In Progress)

**Goal:** Detectar automaticamente transferências entre contas próprias e pagamentos de faturas de cartão — antes de enviar para o LLM, uma etapa de detecção identifica pares de transações que são transferências (mesma valor, datas próximas) e padrões de pagamentos (PGTO CARTAO, CREDITO CARTAO), permitindo que o usuário revise e confirme antes de aplicar.

**Target features:**

- Detecção determinística de pares de transferência: ±3 dias, mesmo valor absoluto, uma saída e uma entrada
- Detecção de padrões de pagamento de fatura: PGTO CARTAO, PAGAMENTO FATURA, LUIZA CRED, PGTO CARTAO CREDITO
- Detecção de créditos de cartão: CREDITO CARTAO, DEVOLUCAO SALDO CREDOR
- Integração no endpoint `/ai/classify-transactions`: retorna transferências detectadas separadas de transações categorizáveis
- UI de revisão: mostra pares detectados com badge "Transferência", candidatos não pareados com opção de pareamento manual
- Criação de pares de transferência: usa `send('transactions-batch-update')` com linking bidirecional via `transfer_id` e payee de transferência
- Tags nas notas: `#actual-transfer` para transferências pareadas

## Previous Milestone: v1.4 Agent Write-Back & Categorization (In Progress)

**Phase 12 complete (2026-04-28):** `categorize_transactions_auto` removed; `PendingAction`/`AgentQueryResult` types created in loot-core; `ActionCollector` class with unit tests ready for Phase 13 wiring.

**Remaining (deferred):**

- Phase 13: Wire `ActionCollector` through `processQuery()` → worker → manager → HTTP response
- Phase 14: Frontend safety gates (UUID validation, confirmation modal, `isApplying` state) + loot-core write-back execution
- Phase 15: Fix `get_uncategorized_transactions`, `apply_category_to_transaction` tool, `create_categorization_rule` tool, system prompt update

## Previous Milestone: v1.3 AI Chat Polish (Deferred)

**Planned but not executed:** PT-BR locale file, AgentSidebar label translation, Markdown rendering, R$ 1.234,56 formatter. Deferred to allow pivot to agent write-back capabilities.

## Previous Milestone: v1.2 AI Chat — Working End-to-End (Completed)

**Delivered:** BudgetPayload threading, worker stubs replaced with real LangChain agent (in-memory store), AgentSidebar fetches 90-day transaction snapshot and sends budget data with each query. End-to-end `/ai/query` flow live.

## Validated Requirements (Previous Milestones)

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

**v1.3 — AI Chat Polish (Deferred):**

- PT-BR locale file and AgentSidebar label translation (planned, not executed)
- Markdown rendering and R$ formatter (planned, not executed)

## Active Requirements

(See REQUIREMENTS.md for full list)

## Out of Scope

- Direct frontend LLM calls (security risk)
- Unstructured UI generation (HTML/React output)

## Context

**Existing integration:**

- `loot-core` APIs are the foundation.
- AI must use existing endpoints via the new Tool Layer.

**Codebase map:** `.planning/codebase/`

## Constraints

- **Tech stack:** TypeScript / LangChain
- **Security:** API keys strictly in backend, encrypted. Explicit user opt-in for data sharing.
- **Output:** JSON only, strictly matching Actual Budget report schema.

## Key Decisions

| Decision              | Rationale                                                       | Outcome   |
| --------------------- | --------------------------------------------------------------- | --------- |
| Backend Orchestration | Ensures API keys are secure and prevents frontend overload      | — Pending |
| LangChain             | Standardizes tool calling and multi-step reasoning              | — Pending |
| Tool Definition Layer | Decouples AI from raw APIs, ensuring semantic and secure access | — Pending |
| JSON-only Output      | UI rendering remains deterministic and safe                     | — Pending |

---

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):

1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):

1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state
