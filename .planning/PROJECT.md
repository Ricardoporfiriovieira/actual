# Actual Budget Enhancements

## Core Value

Continuous improvement of Actual Budget through targeted features and integrations.

## Current Milestone: v1.3 AI Chat Polish

**Goal:** Polish the existing chat experience with proper language, structured response rendering, and interaction feedback before expanding features.

**Target features:**

- Agent responds in Brazilian Portuguese (prompt engineering)
- AgentSidebar UI labels translated (hardcoded EN strings)
- Markdown rendered in agent responses (bold, lists, code blocks)
- Monetary values formatted as R$ 1.234,56
- Clear visual separation between user and agent messages
- Loading indicator while agent is processing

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
