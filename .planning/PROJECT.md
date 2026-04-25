# Actual Budget Enhancements

## Core Value

Continuous improvement of Actual Budget through targeted features and integrations.

## Current Milestone: v1.2 AI Chat — Working End-to-End

**Goal:** Fix the AIWorkerManager budget-loading failure and deliver a fully functional chat experience from the sidebar to real budget data.

**Target features:**

- Fix `LOAD_BUDGET` initialization sequence in `AIWorkerManager`
- End-to-end chat: AgentSidebar → `/ai/query` → LangChain agent → response rendered
- Agent tools wired to real budget data (transactions, accounts)
- Onboarding (opt-in) flow completes and unlocks chat

**Already working (carry-over from v1.1):** authentication, opt-in storage, conversation history API, encrypted key storage, AI routes on sync-server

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
