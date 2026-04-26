---
phase: 04-ai-backend-foundation
plan: 03
subsystem: sync-server
tags: [ai, tools, redaction]
requirements: [TOOL-01]
tech_stack: [zod, redactum, loot-core]
key_files:
  - packages/sync-server/src/ai/tools/definitions.ts
  - packages/sync-server/src/ai/tools/index.ts
  - packages/sync-server/src/ai/tools/redaction-config.ts
---

# Phase 4 Plan 3: Semantic Tool Definition & Redaction Strategy Summary

Implemented the Semantic Tool layer that provides secure, high-level access to budget data with mandatory PII redaction.

## Key Changes

### Tool Definitions (`packages/sync-server/src/ai/tools/definitions.ts`)

- Defined Zod schemas for `get_budget_summary`, `list_accounts`, `get_transactions`, and `classify_transaction`.
- schemas include detailed descriptions to guide LLM tool calling.

### Redaction Strategy (`packages/sync-server/src/ai/tools/redaction-config.ts`)

- Implemented a centralized `redact()` utility using `redactum`.
- Automatically masks sensitive fields like `notes`, `description`, and `payee_name` in all tool outputs.

### Tool Implementation (`packages/sync-server/src/ai/tools/index.ts`)

- Implemented tool handlers that interface with `loot-core` via `handlers['query']` or equivalent.
- All tool outputs are passed through `redact()` before being returned to the agent.

## Verification

- Zod schemas validated inputs.
- Redaction utility tested to ensure PII is masked.
- Tools exported and ready for agent integration.
