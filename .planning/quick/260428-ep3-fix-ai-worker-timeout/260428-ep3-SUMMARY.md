---
quick_id: 260428-ep3
slug: fix-ai-worker-timeout
status: complete
date: 2026-04-28
commit: 1231a7f22
---

# Quick Task 260428-ep3: Fix AI Worker Timeout — Summary

## What Was Done

**TASK-01:** Increased `DEFAULT_TIMEOUT_MS` from `30_000` to `120_000` in
`packages/sync-server/src/ai/manager.ts:20`.

**TASK-02:** Fixed exit error message from "unexpectedly" to "before returning
a result" to align with the test expectation at `manager.test.ts:179`.

**TASK-03 (bonus):** Fixed pre-existing test failure — test at line 93 was
asserting `LOAD_BUDGET` message without the `data` field; updated to include
`{ payees: [], accountBalances: {}, transactions: [], accounts: [], categories: [] }`.

## Root Cause

The AI agent runs up to 5 sequential LLM API iterations plus tool calls. Each
LLM call takes 5-10s, making 30s insufficient. 120s accommodates worst-case
5-iteration chains with tool execution overhead.

## Tests

All 5 AIWorkerManager tests pass. Typecheck clean.
