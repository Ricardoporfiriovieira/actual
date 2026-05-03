---
phase: 17-frontend-batch-classification-ui
verified: 2026-05-03T05:23:58Z
status: human_needed
score: 10/11 must-haves verified
overrides_applied: 0
human_verification:
  - test: "Open an account in the transactions screen with ai_opt_in=true — verify 'Classify with AI' button appears in the toolbar, then trigger classification and confirm the review modal opens with results"
    expected: "Button visible, modal opens with payee, amount, and suggested category columns populated; no category written until Apply Selected is clicked"
    why_human: "Requires a running sync-server with opt-in enabled and a live AI provider; cannot verify button visibility or modal rendering programmatically"
  - test: "Click 'Classify with AI' on an account that has off-budget transactions mixed with on-budget transactions; inspect the POST payload"
    expected: "Off-budget account transactions do not appear in the POST body to /ai/classify-transactions"
    why_human: "The filter logic is verified by code inspection but correctness of the account.offbudget=1 filter requires a real data scenario with mixed accounts"
  - test: "Click 'Discard Suggestions' in the review modal and verify the budget is unmodified"
    expected: "Modal closes, no category fields change in the transactions list"
    why_human: "Requires running app to verify no loot-core mutations occurred"
---

# Phase 17: Frontend Batch Classification UI Verification Report

**Phase Goal:** Users can trigger batch classification from the transactions screen, watch progress as transactions are processed, and review all suggestions in a table before any category is written to the budget
**Verified:** 2026-05-03T05:23:58Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|---------|
| 1 | "Classify with AI" button appears in the account toolbar when ai_opt_in is true | ✓ VERIFIED | `Header.tsx:478` — `{aiOptedIn && account && !account.closed && (<Button ... aria-label={t('Classify with AI')}>` |
| 2 | Button is absent (not rendered) when ai_opt_in is false or server unavailable | ✓ VERIFIED | `aiOptedIn` defaults `false`; catch block on opt-in fetch leaves it `false`; `!serverUrl` guard on useEffect prevents fetch when server absent |
| 3 | Clicking the button changes text to "Classifying N transactions…" and disables it while POST is in flight | ✓ VERIFIED | `Header.tsx:327-328,488-490` — `setClassifying(true); setClassifyingTotal(eligibleTransactions.length)` then `isDisabled={classifying}` + `t('Classifying {{ total }} transactions…', { total: classifyingTotal })` |
| 4 | On POST success the button resets and the review modal opens automatically showing N suggestions in the title | ✓ VERIFIED | `Header.tsx:364-377` — `data.results` fed into `pushModal` with `classify-transactions`; `ClassifyTransactionsModal:75` title is `t('Review AI Suggestions ({{ n }} transactions)', { n: totalCount })` |
| 5 | On POST failure the button resets and an inline error message appears for 4 seconds below the toolbar | ✓ VERIFIED | `Header.tsx:346-380` — per-status-code error strings, `setTimeout(() => setClassifyError(null), 4000)` in both catch and !response.ok branches; `Header.tsx:702-704` — `{classifyError && <View style={{ color: theme.errorText, ... }}>` |
| 6 | Off-budget account transactions do not appear in AI suggestions (pre-filtered before POST) | ✓ VERIFIED | `Header.tsx:322-325` — `const eligibleTransactions = transactions.filter(tx => { const txAccount = accounts.find(a => a.id === tx.account); return txAccount && txAccount.offbudget !== 1; });` |
| 7 | Review modal opens automatically after POST success and shows N suggestions in the title | ✓ VERIFIED | Same as truth 4 — redundant roadmap SC covered; `dispatch(pushModal({ modal: { name: 'classify-transactions', options: { results: data.results, payees, categoryGroups, transactions: eligibleTransactions } } }))` |
| 8 | ClassifyTransactionsModal renders a table with checkbox, Payee, Amount, Suggested Category columns | ✓ VERIFIED | `ClassifyTransactionsModal.tsx:109-133` (header row), `ClassifyTransactionsModal.tsx:155-215` (body rows with all four columns) |
| 9 | All suggestion rows are pre-checked when the modal opens; master checkbox checks/unchecks all | ✓ VERIFIED | `ClassifyTransactionsModal.tsx:35-37` — `useState<Set<string>>(() => new Set(results.map(r => r.transactionId)))`; `ClassifyTransactionsModal.tsx:54-62` — `toggleAll` with `allChecked` logic |
| 10 | Apply Selected writes only checked rows via `send('transactions-batch-update')` then closes; Discard closes with no writes | ✓ VERIFIED | `ClassifyTransactionsModal.tsx:243-256` — filter by `checkedIds`, `r.type !== 'existing'` guard, `send('transactions-batch-update', { updated })`, then `state.close()`; Discard is `onPress={() => state.close()}` only |
| 11 | SC2: progress indicator shows "Classifying 23 of 47..." and updates as results arrive | ? PARTIAL | Implementation shows "Classifying N transactions…" where N = total eligible (all at once, no "of total" progressive format). Design decision D-03 from 17-CONTEXT.md explicitly accepts this: "if the endpoint returns all results at once, the button shows 'Classifying…' (no counter) until complete — acceptable for Phase 17". FE-03 requirement says "how many processed out of total"; implementation shows total-to-be-processed but not a running counter. Needs human assessment of acceptability. |

**Score:** 10/11 truths verified (truth 11 is partial — design trade-off, not a bug)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/desktop-client/src/components/accounts/Header.tsx` | Classify with AI toolbar button with opt-in guard, progress state, payload assembly, and pushModal dispatch | ✓ VERIFIED | File exists and contains all expected logic: `aiOptedIn`, `classifying`, `classifyingTotal`, `classifyError`, `onClassify`, opt-in useEffect, toolbar button, inline error display |
| `packages/desktop-client/src/modals/modalsSlice.ts` | classify-transactions discriminated union member with results, payees, categoryGroups, and transactions options | ✓ VERIFIED | Lines 625-632 contain the full union member with all four option fields typed correctly |
| `packages/desktop-client/src/components/modals/ClassifyTransactionsModal.tsx` | Review modal with table, checkbox state, payee/amount resolution, apply/discard actions | ✓ VERIFIED | File exists with full implementation, no stubs found |
| `packages/desktop-client/src/components/Modals.tsx` | classify-transactions case in switch statement | ✓ VERIFIED | Lines 23 (import) and 136-137 (case) confirmed |

### Key Link Verification

| From | To | Via | Status | Details |
|------|-----|-----|--------|---------|
| Header.tsx onClassify handler | /ai/classify-transactions | fetch POST with x-actual-token header | ✓ WIRED | `Header.tsx:333-345` — `fetch(\`${serverUrl}/ai/classify-transactions\`, { method: 'POST', headers: { 'x-actual-token': token ?? '' }, body: JSON.stringify({...}) })` |
| Header.tsx onClassify handler | modalsSlice pushModal | dispatch(pushModal({ modal: { name: 'classify-transactions', options: {...} } })) | ✓ WIRED | `Header.tsx:365-377` — `dispatch(pushModal({ modal: { name: 'classify-transactions', options: { results: data.results, payees, categoryGroups, transactions: eligibleTransactions } } }))` |
| Header.tsx opt-in useEffect | /ai/opt-in-status | GET fetch on mount, setAiOptedIn based on response.optIn | ✓ WIRED | `Header.tsx:215-231` — `fetch(\`${serverUrl}/ai/opt-in-status\`, ...)`, `setAiOptedIn(!!data.optIn)` |
| Header.tsx eligibleTransactions | modalsSlice classify-transactions options.transactions | passed in pushModal call after POST success | ✓ WIRED | `Header.tsx:373` — `transactions: eligibleTransactions` in pushModal options |
| ClassifyTransactionsModal Apply Selected button | send('transactions-batch-update') | loot-core connection send() in apply handler | ✓ WIRED | `ClassifyTransactionsModal.tsx:254` — `await send('transactions-batch-update', { updated })` |
| Modals.tsx switch case | ClassifyTransactionsModal | case 'classify-transactions' return | ✓ WIRED | `Modals.tsx:136-137` — `case 'classify-transactions': return <ClassifyTransactionsModal key={key} {...modal.options} />` |
| ClassifyTransactionsModal transactions prop | txById lookup map | Record<string, TransactionEntity> built from transactions array | ✓ WIRED | `ClassifyTransactionsModal.tsx:68-70` — `const txById: Record<string, TransactionEntity> = {}; for (const tx of transactions) { txById[tx.id] = tx; }` |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| Header.tsx — button | `aiOptedIn` | GET /ai/opt-in-status on mount → `setAiOptedIn(!!data.optIn)` | Depends on server response | ✓ FLOWING (fetch wired, state set from real response) |
| Header.tsx — onClassify | `eligibleTransactions` | `transactions.filter(...)` from Account.tsx `transactions` prop | Real transactions from loot-core | ✓ FLOWING |
| Header.tsx — pushModal | `data.results` | POST /ai/classify-transactions → `(await response.json()) as ClassifyResponse` | Server AI response | ✓ FLOWING |
| ClassifyTransactionsModal | `payeeById`, `txById` | `payees` and `transactions` props threaded from onClassify | Passed via pushModal options from real data | ✓ FLOWING |
| ClassifyTransactionsModal — amount | `integerToCurrency(tx?.amount ?? 0)` | `tx` from `txById[result.transactionId]` | Real transaction entity | ✓ FLOWING |

### Behavioral Spot-Checks

Step 7b: SKIPPED — requires running sync-server + live LLM provider. All key logic verified via grep/file inspection. No runnable standalone entry point for this UI flow.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|---------|
| FE-01 | 17-01-PLAN.md | User can start batch classification from the UI — "Classify with AI" button available | ✓ SATISFIED | Button added to `Header.tsx:478-495` with opt-in guard; POSTs to `/ai/classify-transactions` |
| FE-02 | 17-02-PLAN.md | User reviews suggestions before any changes applied — review modal with table; mutations only after confirmation | ✓ SATISFIED | `ClassifyTransactionsModal.tsx` exists with full review table; `send('transactions-batch-update')` only called in Apply Selected handler after user action |
| FE-03 | 17-01-PLAN.md | User can see classification progress — progress indicator shows count | ? PARTIAL | Shows "Classifying N transactions…" (total eligible, static count). Does not show "N of total" progressive update as REQUIREMENTS.md specifies ("Classifying 23 of 47..."). D-03 in 17-CONTEXT.md explicitly accepts this for Phase 17 since endpoint is batch. |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| ClassifyTransactionsModal.tsx | 246 | `return null` | ℹ️ Info | Inside `.map().filter()` chain — standard functional filter pattern; not a rendering stub. No impact. |

No blockers, no warning-level anti-patterns. The `return null` is a standard typed filter guard inside the apply handler's Array.map, not a rendering stub.

### Human Verification Required

#### 1. End-to-End Classify Flow

**Test:** With a running sync-server that has AI configured and opt-in enabled, navigate to an account with uncategorized transactions. Verify the "Classify with AI" button appears in the toolbar. Click it and confirm: (a) button text changes to "Classifying N transactions…", (b) review modal opens after response with the table showing payee, amount, and suggested category columns populated.
**Expected:** Button visible when opted-in; review modal appears with actual AI suggestions; no category field changes until Apply Selected is clicked.
**Why human:** Requires running sync-server + live LLM provider; cannot verify AI response or UI rendering programmatically.

#### 2. SC2 Progress Format Acceptability

**Test:** Observe the in-flight button label during a classify POST.
**Expected:** The button shows "Classifying N transactions…" where N is the total eligible count. The roadmap SC2 specifies "Classifying 23 of 47..." (progressive "processed / total" format). Verify whether the "Classifying N transactions…" format (showing total, not processed/total) satisfies the stakeholder intent for FE-03. The 17-CONTEXT.md D-03 decision explicitly accepts this for Phase 17.
**Why human:** The SC says "updates as results arrive" — since the endpoint is batch, there is no streaming update. Human must decide if showing total-at-start satisfies FE-03 or if an override should be recorded.

#### 3. Discard Suggestions — No Budget Mutation

**Test:** Open the review modal via "Classify with AI". Click "Discard Suggestions" (or the X close button). Verify the transactions list shows no category changes.
**Expected:** Modal closes; no transaction categories updated; budget unchanged.
**Why human:** Verifying absence of side effects requires running the app and inspecting transaction state before/after.

### Gaps Summary

No hard gaps found. All artifacts exist and are substantively implemented with full data wiring. The single uncertain item is SC2/FE-03 — the progress indicator shows "Classifying N transactions…" (total eligible) rather than the roadmap's specified "N of total" progressive format. The design decision in 17-CONTEXT.md (D-03) explicitly pre-accepted this trade-off for Phase 17's batch endpoint. This is documented as a human verification item, not a code gap.

All four roadmap Success Criteria:
1. SC1 (button + endpoint trigger): ✓ VERIFIED
2. SC2 (progress indicator): ? PARTIAL — format differs from SC wording; accepted by D-03 design decision
3. SC3 (review modal, no writes until confirm): ✓ VERIFIED
4. SC4 (dismiss without changes): ✓ VERIFIED

---

_Verified: 2026-05-03T05:23:58Z_
_Verifier: Claude (gsd-verifier)_
