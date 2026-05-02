# Phase 16: Backend Classify Endpoint - Context

**Gathered:** 2026-05-02
**Status:** Ready for planning

<domain>
## Phase Boundary

Expose a POST `/ai/classify-transactions` endpoint on sync-server. It accepts budget data sent by the frontend (`{ transactions, categoryGroups, payees, rules }`), filters eligible transactions (FILT-01/FILT-02), calls the LLM once per eligible transaction using a TypeScript prompt generator, and returns categorization results as a tagged union. No write-back — this is a read-only classification endpoint; mutations happen on the frontend after user review.

</domain>

<decisions>
## Implementation Decisions

### Prompt & LLM Response Shape

- **D-01:** Keep `type: "new"` support in the prompt — do NOT restrict the LLM to existing categories only. Transactions where the LLM suggests a new category are surfaced to the frontend as `{ type: "new", suggestedCategoryName }`, not moved to `failed[]`. Phase 17/18 will show these in the review UI so the user can approve creation.
- **D-02:** `type: "rule"` responses from the LLM flatten to `type: "existing"` — rule matches already carry a `categoryId`, so treat them identically to existing-category matches. No separate variant needed.
- **D-03:** Response uses a tagged union in `results[]`. Shape:

  ```typescript
  type ClassifyResult =
    | { transactionId: string; type: 'existing'; categoryId: string; categoryName: string }
    | { transactionId: string; type: 'new'; suggestedCategoryName: string };

  // HTTP response body
  { results: ClassifyResult[]; failed: { transactionId: string; reason: string }[] }
  ```

  A transaction ends up in `failed[]` only on LLM error, timeout, or unparseable JSON response.

### Prompt Template

- **D-04:** TypeScript template function — no Handlebars dependency added to sync-server. Translate `actual-ai/src/templates/prompt.hbs` to a typed `generateClassifyPrompt(categoryGroups, transaction, payees, rules): string` function using template literals and `for...of` loops. Output must be functionally identical to the Handlebars template.

### Claude's Discretion

- **LLM invocation:** Call `getModelWithFallback()` from `providers.ts` directly via `.invoke(prompt)` — no LangChain AgentExecutor needed (classification is single-turn, no tool-calling). Parse the text response as JSON.
- **Rate limiting (BE-03):** Process transactions sequentially (one LLM call at a time, no parallelism). This satisfies BE-03 without porting actual-ai's full `RateLimiter` class. A small configurable delay between calls can be added if needed, but is not required for Phase 16.
- **Architecture:** Separate service modules following actual-ai's pattern: `TransactionFilterer` (filtering) + `generateClassifyPrompt` (prompt) + route handler in `app-ai.ts`. Keep it modular but don't replicate actual-ai's full DI container.
- **Auth:** Same `validateSession` + `ai_opt_in` check as `/ai/query`. Reject unauthenticated or opted-out users with 403.
- **Request type:** Define a new `ClassifyPayload` type (separate from `BudgetPayload`) to reflect what this endpoint actually needs: `{ transactions, categoryGroups, payees, rules }`.

</decisions>

<canonical_refs>

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Reference Implementation (actual-ai)

- `actual-ai/src/templates/prompt.hbs` — Canonical Handlebars template to translate to TypeScript; the generated prompt string must match this output
- `actual-ai/src/prompt-generator.ts` — Shows how the template is parameterized: categoryGroups (with nested categories), payeeName, amount, type, description, importedPayee, date
- `actual-ai/src/transaction/transaction-filterer.ts` — Reference implementation for FILT-01: excludes `transfer_id` non-null, `starting_balance_flag`, missing payee/imported_payee, `is_parent`, off-budget accounts
- `actual-ai/src/types.ts` — `UnifiedResponse` type: `{ type: 'existing'|'new'|'rule', categoryId?, newCategory? }` — this is what the LLM returns; Phase 16 maps it to `ClassifyResult`
- `actual-ai/src/transaction/batch-transaction-processor.ts` — Shows sequential processing pattern with per-batch pause

### Existing sync-server Integration Points

- `packages/sync-server/src/ai/providers.ts` — `getModelWithFallback()` for LLM invocation; call `.invoke(prompt)` and extract `.content` as string
- `packages/sync-server/src/app-ai.ts` — Auth pattern (`validateSession`, `ai_opt_in` check) and response pattern to replicate for the new route
- `packages/sync-server/src/ai/worker.ts` — `BudgetPayload` type (different from what classify needs — new `ClassifyPayload` type required)

### Requirements

- `.planning/REQUIREMENTS.md` — BE-01, BE-02, BE-03, FILT-01, FILT-02 (success criteria this phase must satisfy)
- `.planning/ROADMAP.md` — Phase 16 success criteria (SC-1 through SC-4)

</canonical_refs>

<code_context>

## Existing Code Insights

### Reusable Assets

- `providers.ts` `getModelWithFallback(googleApiKey, anthropicApiKey)` — already handles Gemini + Claude fallback; use `.invoke(prompt)` for a single-turn call and extract `.content`
- `app-ai.ts` auth boilerplate — `validateSession` + `ai_opt_in` check (4 lines) can be copied verbatim for the new route
- `actual-ai/src/transaction/transaction-filterer.ts` — can be ported directly (TypeScript class, no actual-ai-specific deps beyond `TransactionEntity`)

### Established Patterns

- Route handlers in `app-ai.ts` use Express 5 async handlers with `(req, res)` typed params; error handling via `try/catch` + `res.status(500).send()`
- LangChain invocation: call `.invoke()` on the model returned by `getModelWithFallback()`; response content is `string | (string | MessageContentComplex)[]` — extract string content carefully
- Sequential processing: follow actual-ai's `batch-transaction-processor.ts` pattern (serial `reduce` over an array), NOT Promise.all (avoids burst API calls)

### Integration Points

- New route `POST /ai/classify-transactions` registers in `app-ai.ts` and mounts via `app.use('/api/ai', aiApp.handlers)` in `app.ts` (already done for existing routes)
- AI keys fetched via `secretsService` in `app-ai.ts` and passed to `getModelWithFallback()` — same pattern applies

</code_context>

<specifics>
## Specific Ideas

- The `type: "new"` result shape (`{ transactionId, type: 'new', suggestedCategoryName }`) is intentionally minimal for Phase 16 — Phase 18 will extend it when the "approve new category" UI is built
- Rule-matched transactions (`type: "rule"` from LLM) produce `type: "existing"` in the response because `categoryId` is already resolved — no behavioral difference for the frontend
- The tagged-union `ClassifyResult` type should live in `packages/loot-core/src/types/` (following the `ai-actions.ts` precedent from Phase 12) so it's shared between sync-server and frontend

</specifics>

<deferred>
## Deferred Ideas

- LLM-level rate limiter (porting actual-ai's `RateLimiter` class) — Claude decides approach for Phase 16; a proper per-provider limiter is future work if sequential processing proves insufficient
- `type: "rule"` as a distinct result variant — deferred; rule matches fold into `type: "existing"` for now
- Rerun missed transactions toggle (FILT-02 "unless user explicitly chooses to reprocess") — FILT-02 is backend-side; the toggle UI is a Phase 17/18 concern; Phase 16 always excludes `#actual-ai-miss` tagged transactions
- Rate limiting UI or configuration — future milestone concern

None — discussion stayed within phase scope.

</deferred>

---

_Phase: 16-backend-classify-endpoint_
_Context gathered: 2026-05-02_
