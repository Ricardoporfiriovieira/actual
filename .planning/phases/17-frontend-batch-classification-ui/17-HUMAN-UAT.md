---
status: partial
phase: 17-frontend-batch-classification-ui
source: [17-VERIFICATION.md]
started: 2026-05-03T05:24:00Z
updated: 2026-05-03T05:24:00Z
---

## Current Test

[awaiting human testing]

## Tests

### 1. End-to-end classify flow

expected: Button visible in account toolbar when opt-in enabled, modal opens with payee, amount, and suggested category columns populated; no category written until Apply Selected is clicked
result: [pending]

### 2. FE-03 progress format decision

expected: Human decides whether "Classifying N transactions…" (total upfront) satisfies FE-03 or whether an override must be recorded in VERIFICATION.md — Design decision D-03 in 17-CONTEXT.md pre-accepted batch-endpoint behaviour for Phase 17
result: [pending]

### 3. Discard Suggestions no-mutation

expected: Modal closes, no category fields change in the transactions list, no loot-core mutations occurred
result: [pending]

## Summary

total: 3
passed: 0
issues: 0
pending: 3
skipped: 0
blocked: 0

## Gaps
