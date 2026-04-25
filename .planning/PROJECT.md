# Actual Budget Enhancements

## Core Value

Continuous improvement of Actual Budget through targeted features and integrations.

## Current Milestone: v1.1 AI Agent Integration

**Goal:** Implement a secure, backend-driven AI Agent (financial copilot) integrated directly into the application, capable of analyzing data, generating reports, and automating tasks via LangChain and existing endpoints.

**Target features:**

- Backend AI Service using LangChain (Gemini/Claude)
- Tool Definition Layer for secure API access
- Secure API Key Management (encrypted at rest)
- UI Integration (Sidebar, Search bar, Embedded actions)
- Structured JSON output for Dashboards & Reports (Actual Budget schema)
- Controlled Execution (Suggestions, Quick Confirm, Strict Confirm)

## Validated Requirements (Previous Milestone)

- Pluggy.ai authentication and account linking
- Transaction download from Pluggy
- 3-pass reconciliation engine
- `imported_id` field as primary dedup key
- Manual sync trigger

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
