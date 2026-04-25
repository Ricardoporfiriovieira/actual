---
phase: 04-ai-backend-foundation
plan: 02
subsystem: sync-server
tags: [ai, worker_threads, isolation]
requirements: [ARCH-01]
tech_stack: [node:worker_threads, vitest]
key_files:
  - packages/sync-server/src/ai/worker.ts
  - packages/sync-server/src/ai/manager.ts
  - packages/sync-server/src/ai/manager.test.ts
---

# Phase 4 Plan 2: AI Worker Thread Isolation Summary

Established worker-thread infrastructure that lets each AI request run in
its own isolated Node thread, so budget state, decrypted API keys, and
LLM session memory are scoped per-request and cannot leak between
concurrent users (ARCH-01, T-04-04).

## Key Changes

### Worker entry point (`packages/sync-server/src/ai/worker.ts`)
- Boots inside `node:worker_threads`, signals `READY` over `parentPort`.
- Accepts a typed message protocol: `LOAD_BUDGET`, `QUERY_AGENT`.
- Sends `BUDGET_LOADED`, `QUERY_RESULT`, `ERROR` back to the manager.
- Both handlers are deliberately minimal placeholders — Plan 04-03 will
  replace `LOAD_BUDGET` with a real loot-core handler and Plan 04-04 will
  replace `QUERY_AGENT` with the LangChain agent invocation.
- Exhaustive `switch` with a `never` check guards against drift in the
  message contract.

### Worker manager (`packages/sync-server/src/ai/manager.ts`)
- `AIWorkerManager.runQuery(userId, budgetId, query, opts?)` spawns a
  fresh worker per request (per research SEC notes — single-use workers
  prevent cross-request memory disclosure).
- Loads decrypted Gemini and Claude keys via the async secrets service
  (Plan 04-01), passes them through `workerData`.
- Inherits `process.execArgv` so the worker picks up the
  `register-loader.mjs` TypeScript loader in dev/test.
- Drives the protocol: `READY → LOAD_BUDGET → BUDGET_LOADED → QUERY_AGENT
  → QUERY_RESULT`. ERROR / exit / timeout all reject the promise and
  terminate the worker.
- Default 30 s wall-clock timeout, overridable per call.
- Accepts an injectable `workerFactory` so tests can drive the protocol
  without spawning real threads.

### Tests (`packages/sync-server/src/ai/manager.test.ts`)
- 5 tests covering: happy-path handshake, AI-key propagation through
  `workerData`, timeout + worker termination, worker-reported error, and
  unexpected exit between `LOAD_BUDGET` and `QUERY_RESULT`.

## Deviations from Plan

- **Worker bootstrap is a stub, not real loot-core init.** The plan said
  the worker should "Initialize a clean instance of `loot-core` using
  appropriate initialization functions (like those used in sync-server)",
  but `sync-server` does not currently embed `loot-core`. Wiring loot-core
  into the worker is a much larger architectural change (adding the
  dependency, polyfilling the platform/server aliases, loading a budget
  file). Plan 04-03 (Tool Layer) is a more natural place to introduce
  loot-core access via narrow tool functions, so the worker keeps a
  message-typed placeholder for now. Documented in this summary so the
  next plan does not assume the worker already has loot-core.
- **Plan’s inline `node -e "..."` verify snippets cannot run as written**
  — they would try to `import` a `.ts` file from a fresh Node process
  without the `register-loader.mjs` flag. Replaced with proper unit tests
  in `manager.test.ts` that exercise the actual public API.

## Verification Results

- `yarn workspace @actual-app/sync-server test` — 392/392 passed
  (5 new manager tests + 387 prior).
- `yarn workspace @actual-app/sync-server vitest run src/ai/manager.test.ts`
  — 5/5 passed.
- `yarn typecheck` — all packages pass.
- `yarn lint:fix` — 0 errors (456 pre-existing warnings).

## Self-Check: PASSED
- [x] AI logic runs in `node:worker_threads`.
- [x] Worker is initialized per-request and discarded on completion.
- [x] Decrypted API keys are passed through `workerData`, not env vars.
- [x] Timeout + cleanup paths are exercised by automated tests.
