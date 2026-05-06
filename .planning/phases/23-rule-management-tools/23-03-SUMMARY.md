---
plan: 23-03
phase: 23-rule-management-tools
status: complete
completed: 2026-05-06
---

## Summary

Updated `prompts.ts` with a `## RULE MANAGEMENT` section and 4 new tool entries under `## AVAILABLE TOOLS` (numbered 5-8). All 475 sync-server tests pass with no changes to `manager.test.ts`.

## What Was Built

### prompts.ts changes

- **Updated description** — added "manage categorization rules" to the opening sentence
- **DATA FORMAT** — added `Each rule has: id, stage, conditionsOp, conditionsSummary, actionsSummary` entry
- **AVAILABLE TOOLS entries 5-8** — `list_rules`, `suggest_rules_for_uncategorized`, `create_rule`, `update_rule` with descriptions, use-when guidance, and parameters
- **HOW TO ANSWER COMMON QUESTIONS** — added PT-BR examples: "Mostre todas as minhas rules", "Quais payees eu tenho sem rule", "Crie uma rule para categorizar Netflix", "Edite a rule do Spotify"
- **## RULE MANAGEMENT section** (new) — full workflow (list → explain → queue → confirm), stage guidance (null/pre), condition op guidance (is/contains), UUID rule (CRITICAL: never show raw UUIDs), PT-BR example questions

### Tests

- `yarn workspace @actual-app/sync-server run test` — 475 tests pass, 40 test files, no failures
- No changes needed to `manager.test.ts` — Phase 23 changes are transparent to existing tests

## Key Files

- **Modified**: `packages/sync-server/src/ai/prompts.ts` — RULE MANAGEMENT section + 4 tool entries

## Verification

```
✓ ## RULE MANAGEMENT section present (line 97)
✓ list_rules documented at entry 5 (line 31)
✓ suggest_rules_for_uncategorized documented at entry 6 (line 36)
✓ create_rule documented at entry 7 (line 41)
✓ update_rule documented at entry 8 (line 46)
✓ Stage guidance (null/pre) present
✓ Condition op guidance (is/contains) present
✓ UUID CRITICAL rule present
✓ PT-BR example questions present (Netflix, Spotify, Nubank)
✓ yarn workspace @actual-app/sync-server run test — 475 passed, 0 failed
✓ yarn typecheck — 0 errors
```

## Self-Check: PASSED

- prompts.ts contains ## RULE MANAGEMENT section with full workflow, stage guidance, condition guidance, PT-BR examples, and UUID rule
- All 4 new tools documented under ## AVAILABLE TOOLS (numbered 5-8)
- yarn workspace @actual-app/sync-server run test passes — 475 tests, 0 failures
- yarn typecheck passes with no new errors
- Phase 23 requirements satisfied: RULE-01, RULE-02, RULE-03, RULE-04, RULE-PROMPT-01
