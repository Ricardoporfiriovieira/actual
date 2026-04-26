# Phase 4 Gaps Analysis: AI Backend Foundation

This document identifies requirements and research recommendations for Phase 4 that are not fully addressed by the existing plans (04-01 through 04-05).

## 1. Server-side History Persistence (D-09)

**Requirement:** Conversation history must be stored on the server to ensure cross-device availability and stateless clients.
**Gap:** No plan currently includes the creation of database tables for AI history or the logic to save/load messages.
**Impact:** AI conversations will be lost on page refresh or device switch.
**Recommendation:** Add a task to **04-05-PLAN.md** to create an `ai_messages` table and integrate it into the `/ai/query` endpoint logic.

## 2. Platform Polyfills for loot-core (D-02)

**Requirement:** Provide Node.js polyfills (fs, sqlite, etc.) to allow `loot-core` to run in `sync-server`.
**Gap:** **04-02-PLAN.md** (Task 1) assumes "appropriate initialization functions" exist but doesn't explicitly handle the wiring of `#platform/server/fs` and `#platform/server/sqlite` for a backend worker environment.
**Impact:** `loot-core` may fail to initialize or perform I/O in the worker thread.
**Recommendation:** Update **04-02-PLAN.md** or add a new plan to specifically configure the `loot-core` platform layer for the backend worker.

## 3. Internal Self-Correction / Retry Logic (D-10)

**Requirement:** One internal self-correction retry if the LLM fails or hallucinations tool calls.
**Gap:** **04-04-PLAN.md** (Agent Core) implements the basic loop but lacks the specific retry mechanism described in D-10.
**Impact:** Minor LLM hallucinations will result in immediate user-facing errors.
**Recommendation:** Add a task to **04-04-PLAN.md** to implement a recursive or loop-based retry handler that catches tool-calling errors and re-prompts the LLM.

## 4. Redaction Strategy & Configuration

**Requirement:** Data minimization and PII redaction (Research recommendation).
**Gap:** **04-03-PLAN.md** mentions `redactum` but lacks a concrete strategy or configuration for _what_ to redact (e.g., Payee names, transaction notes, account names).
**Impact:** Potential leakage of PII to LLM providers.
**Recommendation:** Add a task to **04-03-PLAN.md** to define a `redaction-config.ts` and apply it consistently across all tools.

## 5. Key Derivation & Argon2 Specifics

**Requirement:** Use Argon2 for key derivation (SEC-01).
**Gap:** **04-01-PLAN.md** implements the utility but doesn't specify Argon2 parameters (iterations, memory, parallelism) or explicitly plan for salt storage/management.
**Impact:** Potential for weak or non-standard encryption implementation.
**Recommendation:** Define standard Argon2 parameters in `packages/sync-server/src/util/crypto.ts`.

## 6. Budget Decryption Key Management (D-03)

**Requirement:** "Budgets will be loaded, decrypted, and initialized..."
**Gap:** Actual Budget uses End-to-End Encryption (E2EE). The `sync-server` does not normally have access to the budget encryption key. No plan explains how the server acquires or manages this key for AI processing.
**Impact:** The AI worker will be unable to open and read budget files.
**Recommendation:** **CRITICAL.** Add a task to **04-05-PLAN.md** to handle budget key submission (e.g., via the `/ai/query` request or sessional storage) and secure handling within the worker.

## 7. Dependency Gap (D-01)

**Requirement:** Bundle `@actual-app/core` (loot-core) in `sync-server`.
**Gap:** `packages/sync-server/package.json` is missing the workspace dependency on `@actual-app/core`.
**Impact:** Build/import failures when attempting to use `loot-core` APIs in the AI worker.
**Recommendation:** Add `@actual-app/core: workspace:*` to `sync-server` dependencies.

---

## Proposed Incorporation Plan

| Gap                 | Action                                                                                         |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| **D-09 History**    | Update **04-05-PLAN.md** Task 2 to include history persistence.                                |
| **D-02 Polyfills**  | Update **04-02-PLAN.md** Task 1 with specific platform wiring.                                 |
| **D-10 Retry**      | Update **04-04-PLAN.md** Task 2 to implement the self-correction loop.                         |
| **Redaction**       | Update **04-03-PLAN.md** Task 2 to include a configuration step.                               |
| **Argon2**          | (Already partially addressed in 04-01-SUMMARY, but verify parameters).                         |
| **Budget Key**      | **NEW TASK** in **04-05-PLAN.md** or a new **04-06-PLAN.md** for session-based key management. |
| **D-01 Dependency** | Add to **04-01-PLAN.md** (even if already started) or a cleanup task in 04-03.                 |
