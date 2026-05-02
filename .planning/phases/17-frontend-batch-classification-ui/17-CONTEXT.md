# Phase 17: Frontend Batch Classification UI — Context

**Gathered:** 2026-05-02
**Status:** Ready for planning

<domain>
## Phase Boundary

Wire up the frontend side of batch AI classification. The sync-server endpoint (`/ai/classify-transactions`) is done (Phase 16). Phase 17 owns everything the user sees and does: the trigger button, progress feedback while classification runs, the review modal where suggestions are inspected, and the write-back that applies approved categories. No changes to the backend.

</domain>

<decisions>
## Implementation Decisions

### D-01: Button placement

"Classify with AI" button lives in the account header toolbar — the same row as Import, Add, and Filter in `packages/desktop-client/src/components/accounts/Header.tsx`. This keeps it contextual (visible when looking at transactions) without cluttering other screens.

### D-02: AI guard

The button is hidden (not rendered) when `ai_opt_in` is falsy. Do not disable or show a tooltip — simply omit it. Read `ai_opt_in` from the same server-settings source AgentSidebar uses. Opted-in users get the button; everyone else sees nothing.

### D-03: Progress UX

Inline button state — no modal, no toast. Once clicked:

- Button text changes to `"Classifying N/Total…"` (e.g., `"Classifying 3/47…"`)
- Button is disabled for the duration of the call
- When the POST response arrives, the button resets and the review modal opens automatically

Progress count updates come from chunking or streaming if feasible; if the endpoint returns all results at once, the button shows `"Classifying…"` (no counter) until complete — acceptable for Phase 17.

### D-04: Review UI shape

Centered modal dialog using the existing `pushModal()` / `modalsSlice` pattern. The modal:

- Title: `"Review AI Suggestions (N transactions)"`
- Body: scrollable table with columns — checkbox | Payee | Amount | Suggested Category
- Footer: `[Cancel]` on the left, `[Apply Selected (N/M)]` on the right

"Apply Selected" count updates live as the user toggles checkboxes. Clicking Cancel closes the modal with no writes. The budget is only modified when the user clicks Apply.

### D-05: Confirmation model

Confirm-all with deselect. All suggestions arrive pre-checked. User unchecks any rows they want to skip. The Apply button label shows the live count of checked rows (`"Apply Selected (45/47)"`). This optimises for the common case (accept most/all) while allowing row-level opt-out.

### D-06: FILT-01 off-budget filtering (deferred from Phase 16)

Phase 17 frontend must pre-filter off-budget transactions before building the ClassifyPayload. The `accounts` data is available in the Account component via the existing query infrastructure; filter out any transaction whose `account` resolves to an off-budget account before POSTing. This closes the Phase 16 FILT-01 override.

### D-07: HTTP call pattern

Reuse the pattern from `AISettings.tsx` (or wherever the existing `/ai/query` call lives):

- `useServerURL()` to get the base URL
- `fetch(url + '/ai/classify-transactions', { method: 'POST', headers: { 'x-actual-token': localStorage.getItem('actual-session-token'), 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })`

### D-08: Write-back

Apply confirmed categories via `send('transactions-batch-update', changes)` where `changes` is the array of `{ id, category }` objects for checked rows. Use batch update (not per-transaction calls) to avoid partial failures.

### Claude's Discretion

- **Where to put the modal component**: new file alongside existing modals, e.g. `ClassifyTransactionsModal.tsx`; register in `Modals.tsx`
- **State management**: local `useState` for progress text, results, and checkbox state — no Redux additions needed
- **Data assembly**: `categoryGroups` and `payees` available via existing `useLiveQuery` hooks in Account.tsx; collect the uncategorized transaction subset from the existing transactions query
- **Error handling**: if the POST fails (network, 503 no API key, 403 not opted-in), reset the button and surface the error inline as a brief message near the button or as an alert — no separate error modal needed

</decisions>

<canonical_refs>

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Codebase anchors

- `packages/desktop-client/src/components/accounts/Header.tsx` — button home; contains the existing Import / Add / Filter toolbar
- `packages/desktop-client/src/components/Modals.tsx` — registers all modals; add `ClassifyTransactionsModal` entry here
- `packages/desktop-client/src/components/modals/` (or equivalent) — place the new modal component here
- `packages/desktop-client/src/components/AISettings.tsx` — reference for `useServerURL()` + `x-actual-token` fetch pattern
- `packages/desktop-client/src/components/accounts/Account.tsx` — contains `send('transactions-batch-update')` write-back pattern and `useLiveQuery` hooks for `categoryGroups`, `payees`, `accounts`
- `packages/desktop-client/src/components/sidebar/AgentSidebar.tsx` — reference for `ai_opt_in` guard pattern

### Type contracts (Phase 16 output)

- `packages/loot-core/src/types/classify.ts` — `ClassifyPayload`, `ClassifyResult`, `ClassifyResponse` types that the POST body and response must match

</canonical_refs>
