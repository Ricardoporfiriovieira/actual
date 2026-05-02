# Phase 16: Backend Classify Endpoint - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-02
**Phase:** 16 — Backend Classify Endpoint
**Areas discussed:** Prompt restriction, Template format

---

## Prompt Restriction

| Option                                    | Description                                                                        | Selected |
| ----------------------------------------- | ---------------------------------------------------------------------------------- | -------- |
| Restrict prompt, existing only            | Modify prompt to forbid type: "new" suggestions; cleaner for Phase 16              |          |
| Allow all, route non-existing to failed[] | Keep prompt as-is; type: "new"/"rule" → failed[]                                   |          |
| Allow all, type: "new" in results         | Keep prompt as-is; type: "new" → results as { type: "new", suggestedCategoryName } | ✓        |

**User's choice (free text):** Don't restrict — keep support for `type: "new"` in the prompt. When the LLM suggests a new category, include it in results as `{ transactionId, suggestedCategoryName, type: "new" }` rather than failed[]. The Phase 18 frontend will show these suggestions in the review screen for the user to approve before creation.

---

## Response Shape for type: "new"

| Option                          | Description                                                      | Selected |
| ------------------------------- | ---------------------------------------------------------------- | -------- |
| Tagged union in results[]       | results[] contains objects with type field; discriminate on type | ✓        |
| Separate arrays                 | results[] for existing, newSuggestions[] for new                 |          |
| type: "rule" also distinguished | Tagged union with three variants including rule                  |          |

**User's choice:** Tagged union in results[]. `type: "rule"` flattens to `type: "existing"` (same categoryId resolution).

---

## Template Format

| Option                       | Description                                                  | Selected |
| ---------------------------- | ------------------------------------------------------------ | -------- |
| TypeScript template function | Translate Handlebars logic to typed TypeScript; no new dep   | ✓        |
| Port Handlebars              | Add handlebars dep to sync-server; load .hbs file at runtime |          |

**User's choice:** TypeScript template function (Recommended). No Handlebars dependency in sync-server.

---

## Claude's Discretion

- Rate limiting strategy — not discussed; Claude decides (sequential processing satisfies BE-03)
- Service architecture — not discussed; Claude decides (modular service classes following actual-ai pattern)
- LLM invocation method — not discussed; Claude decides (`getModelWithFallback().invoke()` direct)

## Deferred Ideas

- Proper per-provider LLM rate limiter (port actual-ai's RateLimiter) — future milestone
- type: "rule" as distinct result variant — deferred
