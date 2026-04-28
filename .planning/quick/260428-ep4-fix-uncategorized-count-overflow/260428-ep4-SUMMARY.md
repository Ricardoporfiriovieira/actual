---
quick_id: 260428-ep4
slug: fix-uncategorized-count-overflow
status: complete
date: 2026-04-28
commit: cf462864e
---

# Quick Task 260428-ep4: Fix uncategorized transaction count overflow — Summary

## What Was Done

Changed `get_uncategorized_transactions` in `tools/index.ts` to return:

```json
{ "count": 429, "transactionIds": [...], "sample": [10 items with date/amount/payee] }
```

instead of all 429 full transaction objects.

Updated tool description in `agent.ts` so the LLM knows to use `count` for
"how many" questions and `transactionIds` for classify_transaction calls.

Also eliminated all pre-existing `any` types in both files, removed unused
`q` import, and fixed import ordering.

## Why It Worked

The LLM context window was overflowing — `JSON.stringify` of 429 full objects
consumed too much context. The model could only see ~192 items before truncation
and counted those. Returning a compact summary struct keeps the payload to a
few hundred bytes regardless of transaction volume.

## Tests

37/37 sync-server tests pass. Typecheck clean.
