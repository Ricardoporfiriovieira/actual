# Codebase Concerns

**Analysis Date:** 2026-04-23

## Tech Debt

**TypeScript strict-mode suppression (233 files):**
- Issue: 233 source files carry `// @ts-strict-ignore` at the top, opting out of TypeScript strict null checks
- Files: Predominantly `packages/desktop-client/src/components/` (budget, autocomplete, admin, filters, rules, FixedSizeList) and `packages/loot-core/src/server/aql/`
- Impact: Null/undefined bugs can slip through at runtime in these files; strict checking is effectively disabled for a large fraction of the UI layer
- Fix approach: Incrementally remove `// @ts-strict-ignore` one file at a time, fixing the resulting errors

**`@ts-expect-error` suppressions (99 occurrences):**
- Issue: 99 TypeScript suppression comments tagged `fix me` or similar scattered across the codebase
- Files: `packages/desktop-client/src/components/rules/RuleEditor.tsx` (29 suppressions), `packages/desktop-client/src/components/filters/FiltersMenu.tsx` (15 suppressions), `packages/desktop-client/src/components/modals/ImportTransactionsModal/ImportTransactionsModal.tsx`, `packages/desktop-client/src/components/autocomplete/Autocomplete.tsx`, `packages/desktop-client/src/components/accounts/Account.tsx`, `packages/desktop-client/src/components/table.tsx`
- Impact: Incorrect types are silently accepted by the compiler; bugs in data flow are masked
- Fix approach: Address each suppression individually by refining the type definitions it hides

**AQL compiler uses `unknown` types for schema and compile stack:**
- Issue: Core query compiler has `type Schema = unknown` and `type CompileStack = unknown[]` with explicit `// TODO: Type this` comments
- Files: `packages/loot-core/src/server/aql/compiler.ts` (lines 1004, 1032)
- Impact: AQL is central to all data queries; untyped internals make refactoring risky
- Fix approach: Extract concrete types from the schema definition and wire them through the compiler

**AQL exec carries an unresolved SQL injection note:**
- Issue: Top of `exec.ts` lists `// * Properly safeguard all inputs against SQL injection` as an outstanding compiler TODO
- Files: `packages/loot-core/src/server/aql/exec.ts` (line 15)
- Impact: Not confirmed exploitable today (parametrized queries are used), but the explicit note signals the surface is not audited
- Fix approach: Audit all paths through the compiler that produce raw SQL fragments, document which are safe and why

**Payees app bypasses AQL, exposes raw DB rows to clients:**
- Issue: `getCommonPayees` and `getPayees` use direct DB queries and manually map through `payeeModel.fromDb()` instead of using the AQL entity layer
- Files: `packages/loot-core/src/server/payees/app.ts` (lines 61, 66)
- Impact: Any future DB schema changes require synchronizing these manual mappings; the API contract diverges from AQL-based endpoints
- Fix approach: Migrate both functions to AQL queries as noted in the TODOs

**AQL schema-helpers casts input values without validation:**
- Issue: `convertInputType` casts values to output types without checking the input value; the comment says "This doesn't just convert, it casts"
- Files: `packages/loot-core/src/server/aql/schema-helpers.ts` (line 9)
- Impact: Invalid or malformed inputs pass into SQLite without type-level rejection, potentially producing wrong query results silently
- Fix approach: Add type guards before each cast in `convertInputType`

**AQL compiler contains stateful functions:**
- Issue: Comment `// TODO: remove state from these functions` marks that `val()` and related compiler helpers carry mutable state passed in via a `state` argument
- Files: `packages/loot-core/src/server/aql/compiler.ts` (line 333)
- Impact: Compiler functions are harder to test and reason about; implicit state makes reuse and parallelism risky
- Fix approach: Refactor to pass all state explicitly or thread it through a pure-function pipeline

**`db.first()` and `convertFromSelect()` use `as any` casts:**
- Issue: Two core database functions cast their return types to `any`, deferring type safety to callers
- Files: `packages/loot-core/src/server/db/index.ts` (lines 201, 283)
- Impact: Type errors in callers are suppressed; any schema mismatch surfaces only at runtime
- Fix approach: Make both functions generic with a type parameter, as noted in the inline TODOs

**Redux store serializable check disabled:**
- Issue: `configureAppStore` passes `serializableCheck: false` to Redux Toolkit, hiding non-serializable values stored in Redux
- Files: `packages/desktop-client/src/redux/store.ts` (line 80)
- Impact: Redux DevTools time-travel and state serialization may fail silently; future Redux upgrades may break
- Fix approach: Remove the flag and resolve each non-serializable state value

**Spreadsheet engine iterates all nodes on every DB change:**
- Issue: `triggerDatabaseChanges` iterates every spreadsheet node to check if its SQL dependencies intersect with changed tables. No index exists.
- Files: `packages/loot-core/src/server/spreadsheet/spreadsheet.ts` (line 516)
- Impact: Performance degrades linearly with the number of spreadsheet cells as the budget grows (many categories × many months)
- Fix approach: Build a reverse-index from table name → dependent node names on startup

**Spreadsheet engine unload is fire-and-forget:**
- Issue: `unloadSpreadsheet()` calls `globalSheet.unload()` without awaiting it
- Files: `packages/loot-core/src/server/sheet.ts` (line 182)
- Impact: A race condition exists where a subsequent `loadSpreadsheet` call could start before the previous sheet has fully torn down
- Fix approach: Make `unloadSpreadsheet` async and await the sheet's unload completion

**liveQuery does not cache or precompile AQL queries:**
- Issue: Every live query re-compiles its AQL on every request with no LRU cache
- Files: `packages/desktop-client/src/queries/liveQuery.ts` (line 187)
- Impact: Budget views with many categories make repeated identical compile round-trips to the backend
- Fix approach: Add a query-ID or hash-keyed LRU cache on the backend as described in the TODO

**Sync message payload has a 20 MB hard limit with no client-side chunking:**
- Issue: Sync sends all messages in a single POST; if the payload exceeds the server's 20 MB limit, the sync fails
- Files: `packages/loot-core/src/server/sync/index.ts` (line 717)
- Impact: Users with very large budgets or long offline periods may hit the limit and be unable to sync
- Fix approach: Implement chunked sync by splitting messages across multiple requests when the estimated payload exceeds a threshold

**Sync message `whereIn` query uses concatenated SQL instead of parameterized form:**
- Issue: Two TODOs note that queries should be converted to use `whereIn` helpers but still use manual SQL string construction
- Files: `packages/loot-core/src/server/sync/index.ts` (line 110), `packages/loot-core/src/server/transactions/index.ts` (line 28)
- Impact: Minor: the current approach is safe because it uses prepared statements, but the code is more verbose and harder to read
- Fix approach: Replace with `whereIn` helper once available

**Account deletion does not propagate tombstones via CRDT:**
- Issue: Closing an account manually iterates and nullifies transfer payee references rather than sending a CRDT tombstone message that remote clients would receive automatically
- Files: `packages/loot-core/src/server/accounts/app.ts` (line 457)
- Impact: Deleting accounts in a multi-device setup could leave orphaned transfer references on other devices
- Fix approach: Send a CRDT tombstone batch message for all account rows as described in the TODO

**Merkle CRDT sync has a known fallback issue:**
- Issue: The merkle tree module has a documented TODO noting that when nothing matches between two trees, it falls back to the wrong window (front instead of last)
- Files: `packages/crdt/src/crdt/merkle.ts` (lines 1-8)
- Impact: Edge case sync scenarios may result in missing changes being sent
- Fix approach: Implement the fallback to the last window as described in the TODO

**`Modal` type in undo state is `any`:**
- Issue: `type Modal = any` is used in the undo state type with an explicit `// TODO: fix me`
- Files: `packages/loot-core/src/platform/client/undo/index.ts` (line 4)
- Impact: Modal state in undo history is untyped, making it easy to produce incorrect undo/redo behavior
- Fix approach: Import the actual modal discriminated union type from the modals slice

**Error type normalization is incomplete:**
- Issue: `errors.ts` starts with `// TODO: normalize error types`; some errors are classes (PostError, BankSyncError), others are plain factory functions (APIError, FileDownloadError)
- Files: `packages/loot-core/src/server/errors.ts`
- Impact: Error handling code must branch on `instanceof` vs object shape checks inconsistently
- Fix approach: Convert factory functions to classes, or convert classes to plain objects with a discriminated `type` field

**YNAB4 importer skips payee rules:**
- Issue: Payee rules are not imported from YNAB4 exports
- Files: `packages/loot-core/src/server/importers/ynab4.ts` (line 124)
- Impact: Users migrating from YNAB4 lose all their payee rename rules
- Fix approach: Map YNAB4 payee rule format to Actual rule format during import

**Budget tracking income category transfer not handled:**
- Issue: When transferring a category budget, the spreadsheet update is only done for expense categories, not income categories in tracking budgets
- Files: `packages/loot-core/src/server/budget/app.ts` (line 369)
- Impact: Category balance transfer in tracking budget mode may leave income categories out of sync
- Fix approach: Apply the spreadsheet update for income categories as well when budget type is `tracking`

**Budget spreadsheet has unexplained `refresh: true` flag:**
- Issue: Two formula nodes in `tracking.ts` set `refresh: true` with a `// TODO: Why refresh??` comment indicating the intent is unknown
- Files: `packages/loot-core/src/server/budget/tracking.ts` (lines 54, 105)
- Impact: Unnecessary or incorrect refresh cycles may cause performance or correctness issues
- Fix approach: Trace what `refresh: true` does in the spreadsheet engine and either document the reason or remove the flag

**Client ID is stored inside the CRDT clock, not separately:**
- Issue: The client ID used for CRDT timestamps is stored inside the database's CRDT clock entry instead of in a dedicated location
- Files: `packages/loot-core/src/server/budgetfiles/app.ts` (line 577)
- Impact: Resetting the clock (for device transfer) regenerates the client ID as a side effect, which is fragile
- Fix approach: Store the client ID in a dedicated preferences entry

**Schedule deletion does not block linked rules:**
- Issue: Deleting rules that link schedules is not prevented; the comment says it should be blocked
- Files: `packages/loot-core/src/server/schedules/app.ts` (line 305)
- Impact: Users can accidentally create orphaned schedules with no associated rule
- Fix approach: Add a guard to check for schedule-linked rules before allowing deletion

**Schedule service advance is not sequential:**
- Issue: `advanceSchedulesService` is marked `// TODO: make this sequential`; it runs async steps without serialization
- Files: `packages/loot-core/src/server/schedules/app.ts` (line 511)
- Impact: Concurrent invocations of the schedule advance could double-process schedules
- Fix approach: Wrap with a `sequential()` helper or mutex as used in other parts of the codebase

**`loadingText` spinner is not shown during sync key fix flow:**
- Issue: The `onSuccess` callback for the encryption key fix modal dispatches `resetSync()` without a loading indicator
- Files: `packages/desktop-client/src/app/appSlice.ts` (line 66)
- Impact: The UI appears frozen during the sync reset with no feedback
- Fix approach: Dispatch `setAppState({ loadingText })` before calling `resetSync()`

**Mobile schedule feature is missing (undo message hardcoded):**
- Issue: Undo notification in mobile transaction list has a hardcoded message because schedules are not yet available on mobile
- Files: `packages/desktop-client/src/components/mobile/transactions/TransactionList.tsx` (line 618)
- Impact: When schedules ship on mobile, the undo notification will show the wrong message unless updated
- Fix approach: Implement schedule-aware undo notification when the schedule mobile feature lands

**Custom theme migration code not yet removed:**
- Issue: `useMigrateLegacyOverride` hook carries a `// TODO: remove this after v26.6.0 is released` comment
- Files: `packages/desktop-client/src/style/theme.tsx` (line 53)
- Impact: Dead migration code remains in the production bundle; if v26.6.0 has shipped, this is stale
- Fix approach: Remove `useMigrateLegacyOverride` and the supporting migration logic

**Budget goals template context has redundant value lookups:**
- Issue: A loop in `category-template-context.ts` fetches `spent` and `balance` from the sheet even when those values may already have been computed
- Files: `packages/loot-core/src/server/budget/category-template-context.ts` (line 671)
- Impact: Unnecessary async round-trips to the spreadsheet on each iteration
- Fix approach: Pass computed values into the function as parameters when already available

**`useTransactionBatchActions` uses a local mutating copy for batch operations:**
- Issue: Batch transaction updates maintain a manually accumulated `transactionsToChange` array rather than querying fresh state
- Files: `packages/desktop-client/src/hooks/useTransactionBatchActions.ts` (lines 161, 366)
- Impact: Split transaction logic in `updateTransaction` may use stale data, leading to incorrect batch edits
- Fix approach: Refetch transactions from the server between batch steps or redesign the accumulation approach

**Spreadsheet bindings (`SheetNames`, `Spreadsheets`, `SheetFields` types) live in `desktop-client` not `loot-core`:**
- Issue: Types that describe the spreadsheet schema belong in `loot-core` but are currently in the `desktop-client` package
- Files: `packages/desktop-client/src/hooks/useSheetValue.ts` (line 60)
- Impact: Any server-side code needing spreadsheet type information cannot use these types
- Fix approach: Move the spreadsheet type definitions to `packages/loot-core/src/` as noted in the TODO

## Known Bugs

**Skipped tests indicate confirmed flaky / broken behavior:**
- Symptoms: Three test cases are skipped with explicit comments
  - `'keybinding navigation at table top should not error'` — commented out for flakiness
  - `'dropdown invalid value resets correctly'` — skipped with `test.skip`
  - `'should always sync clients into the same state'` (property test) — skipped
  - `'should run a counterexample that needs to be fixed'` (sync CRDT) — skipped with a pasted counterexample
- Files: `packages/desktop-client/src/components/transactions/TransactionsTable.test.tsx` (lines 506, 771), `packages/loot-core/src/server/sync/sync.property.test.ts` (lines 315, 360)
- Trigger: Keyboard navigation edge cases in the transaction table; CRDT sync property test failures
- Workaround: None. The CRDT sync property test failure in particular signals that a real sync correctness bug may exist

**IndexedDB upgrade error silently closes the database:**
- Symptoms: If an IndexedDB version upgrade fails, the database is closed without notifying the user
- Files: `packages/loot-core/src/platform/server/indexeddb/index.ts` (line 42)
- Trigger: Happens on web when a schema migration fails during app startup
- Workaround: User must reload; no error message is shown

**Spreadsheet computation errors are not reported to error tracking:**
- Symptoms: If a spreadsheet cell formula throws, the error is logged via `logger.warn` only; `captureException` is noted but not called
- Files: `packages/loot-core/src/server/spreadsheet/spreadsheet.ts` (line 204)
- Trigger: Any formula evaluation that throws an exception
- Workaround: Errors are visible in the browser console only

**Transaction date field is set to `null` despite non-nullable type:**
- Symptoms: `table/utils.ts` sets the `date` field to `null` internally, contradicting the non-nullable type declaration
- Files: `packages/desktop-client/src/components/transactions/table/utils.ts` (line 56)
- Trigger: Transaction editing UI flow
- Workaround: Runtime behavior works because SQLite accepts null, but the type system does not reflect this

## Security Considerations

**Sync server CORS allows all origins:**
- Risk: `app.use(cors())` with no `origin` option allows any website to make authenticated requests to the sync server if the user's browser session is active
- Files: `packages/sync-server/src/app.ts` (line 28)
- Current mitigation: Token-based auth is still required for sensitive endpoints; the risk is lower for a self-hosted tool
- Recommendations: Restrict `cors()` to a configurable list of allowed origins, or require the `Origin` header to match the configured server URL

**Password has no minimum length or complexity requirement:**
- Risk: The `isValidPassword` function only checks that the password is non-null and non-empty; a single character is accepted
- Files: `packages/sync-server/src/accounts/password.js` (line 7)
- Current mitigation: bcrypt with cost factor 12 mitigates brute-force somewhat
- Recommendations: Enforce a minimum password length (e.g. 8 characters) at bootstrap and change-password time

**CORS proxy allowlist falls back to empty array on fetch failure:**
- Risk: If the plugin allowlist fetch fails, `allowlistedRepos` is set to `[]` (empty), which could block all plugins. Conversely, the logic to allow requests is based on this list, so a transient failure could silently restrict functionality
- Files: `packages/sync-server/src/app-cors-proxy.js` (line 54)
- Current mitigation: The CORS proxy is opt-in and disabled by default
- Recommendations: Cache the last successful allowlist to disk and use it as a fallback on fetch failure

**Sync server broadcasts `unhandledRejection` to the process log but not error tracking:**
- Risk: Unhandled promise rejections are logged via `console.log` but not sent to any error tracking service
- Files: `packages/sync-server/src/app.ts` (line 23)
- Current mitigation: Logs are visible if the server operator monitors stdout
- Recommendations: Wire `unhandledRejection` to a proper error tracking sink

**Exception capture is a no-op (logs only):**
- Risk: `captureException` in `packages/loot-core/src/platform/exceptions/index.ts` only logs to `logger.error`; no external error tracking service is integrated
- Files: `packages/loot-core/src/platform/exceptions/index.ts`
- Current mitigation: Errors are visible in browser DevTools / server logs
- Recommendations: Consider integrating Sentry or a similar service for production deployments, behind a user opt-in privacy toggle

## Performance Bottlenecks

**Spreadsheet dependency scan on every DB write:**
- Problem: Every database change triggers a full linear scan of all spreadsheet nodes to find affected ones
- Files: `packages/loot-core/src/server/spreadsheet/spreadsheet.ts` (`triggerDatabaseChanges`, line 516)
- Cause: No reverse-index from table to dependent nodes
- Improvement path: Build a `Map<tableName, Set<nodeName>>` index on sheet load; update it incrementally on node creation/deletion

**Live query compilation on every request:**
- Problem: Each `liveQuery` invocation recompiles the AQL query on the backend with no caching
- Files: `packages/desktop-client/src/queries/liveQuery.ts` (line 187)
- Cause: No query ID or hash-keyed cache exists
- Improvement path: Add a query hash as a cache key; use an LRU cache on the backend to skip re-compilation for repeated queries

**Budget template context re-fetches already-computed values inside loops:**
- Problem: The template context loop calls `getSheetValue` for `spent` and `balance` on every iteration even if the values were already computed earlier in the same pass
- Files: `packages/loot-core/src/server/budget/category-template-context.ts` (line 671)
- Cause: No memoization or parameter passing for intermediate results
- Improvement path: Cache or pass computed sheet values as function arguments

**Manual memoization on 682 call sites while React Compiler is enabled:**
- Problem: 682 `useCallback`/`useMemo`/`React.memo` usages exist in `desktop-client` despite the React Compiler being configured to handle this automatically
- Files: Throughout `packages/desktop-client/src/components/`
- Cause: Code predates the React Compiler and has not been cleaned up
- Improvement path: Progressively remove manual memoization and verify the compiler handles it; this is a cleanup task, not a bug

## Fragile Areas

**`TransactionsTable.tsx` (3,469 lines) and `Account.tsx` (2,082 lines):**
- Files: `packages/desktop-client/src/components/transactions/TransactionsTable.tsx`, `packages/desktop-client/src/components/accounts/Account.tsx`
- Why fragile: Both files combine rendering, event handling, keyboard navigation, data fetching, and split transaction logic in a single component hierarchy. `Account.tsx` uses a class component (`AccountInternal extends PureComponent`) outside the React Compiler's scope
- Safe modification: Read the full file before making changes; any prop or state change ripples through many child references; run the full E2E test suite after changes
- Test coverage: `TransactionsTable.test.tsx` exists but has skipped/commented-out tests; `Account.tsx` has no dedicated unit test

**`RuleEditor.tsx` (1,566 lines) with 29 `@ts-expect-error` suppressions:**
- Files: `packages/desktop-client/src/components/rules/RuleEditor.tsx`
- Why fragile: The rule condition/action type system is polymorphic but not typed through the component; almost every operation on `ConditionValue` or `ActionValue` suppresses a type error
- Safe modification: Do not change the shape of condition/action objects without updating the suppressed types simultaneously
- Test coverage: No unit tests; covered only by E2E tests

**`FiltersMenu.tsx` with 15 `@ts-expect-error` suppressions:**
- Files: `packages/desktop-client/src/components/filters/FiltersMenu.tsx`
- Why fragile: The filter union type has a structural mismatch that is suppressed throughout; runtime behavior is correct but the type checker offers no protection
- Safe modification: Treat all `@ts-expect-error` sites as potential runtime failure points when changing filter types
- Test coverage: No unit tests

**`FixedSizeList.tsx` — class component with `@ts-strict-ignore`:**
- Files: `packages/desktop-client/src/components/FixedSizeList.tsx`
- Why fragile: This is a hand-rolled virtualized list class component (replacing react-window). It is excluded from the React Compiler and carries complex scroll state
- Safe modification: Do not add new features; prefer migrating to a maintained virtualization library
- Test coverage: No unit tests; visual correctness only verifiable via manual testing

**CRDT sync property tests are permanently skipped:**
- Files: `packages/loot-core/src/server/sync/sync.property.test.ts`
- Why fragile: The sync protocol's correctness under arbitrary message ordering is untested; a counterexample is embedded in the test file indicating a known failure mode
- Safe modification: Any change to `packages/crdt/` or `packages/loot-core/src/server/sync/` carries regression risk with no automated coverage
- Test coverage: Gap is the entire convergence correctness property of the CRDT sync engine

**Sync-server is 85% JavaScript (112 `.js` files, 18 `.ts` files):**
- Files: `packages/sync-server/src/account-db.js`, `app-account.js`, `app-admin.js`, `app-openid.js`, `app-secrets.js`, `db.js`, `sync-simple.js`, and all files under `accounts/`
- Why fragile: No type safety in authentication, session management, or account DB access code; errors surface only at runtime
- Safe modification: Add `// @ts-check` annotations and JSDoc types when modifying `.js` files; prefer TypeScript files for any new additions
- Test coverage: Some `.test.js` files exist but coverage is incomplete

## Scaling Limits

**Sync payload ceiling at 20 MB:**
- Current capacity: Works for typical budgets
- Limit: Server rejects payloads above 20 MB; with hundreds of thousands of transactions, a full sync or first sync can exceed this
- Scaling path: Implement chunked sync (split messages into batches below the limit and send multiple requests)

**Spreadsheet node scan is O(n) per DB write:**
- Current capacity: Adequate for budgets with < 200 categories
- Limit: Performance visibly degrades above ~500 categories (multiple budgets, many years of months)
- Scaling path: Add the reverse-index described under Performance Bottlenecks

## Dependencies at Risk

**`packages/crdt/src/proto/sync_pb.js` — generated protobuf with `/* eslint-disable */`:**
- Risk: This is a generated JavaScript file that is checked into the repository. If the `.proto` schema changes, the generated file must be manually regenerated
- Impact: Any sync protocol change that forgets to regenerate this file silently breaks serialization
- Migration plan: Add a CI step to verify the generated file matches the `.proto` source; or switch to a modern protobuf codegen that integrates with the build pipeline

**`memoize-one` used in `FixedSizeList.tsx`:**
- Risk: `memoize-one` is a small, unmaintained utility used only in this one class component
- Impact: If the class component is migrated to a functional one, this dependency becomes dead
- Migration plan: Remove when `FixedSizeList` is migrated to a functional component

## Missing Critical Features

**No external error tracking for production deployments:**
- Problem: `captureException` logs to the console only; there is no integration point for Sentry or equivalent
- Blocks: Diagnosing production errors in self-hosted deployments requires direct server log access

**Rule editor does not support `matches` operator for payees, accounts, or categories:**
- Problem: The `matches` (regex) operation is not available for payee, account, or category condition fields in rules
- Files: `packages/desktop-client/src/components/rules/RuleEditor.tsx` (line 149)
- Blocks: Power users cannot write regex-based rules for payee matching

**YNAB4 payee rules are not imported:**
- Problem: The YNAB4 importer creates payees but skips their associated rename rules
- Files: `packages/loot-core/src/server/importers/ynab4.ts` (line 124)
- Blocks: Users migrating from YNAB4 must manually recreate all payee rules

**Schedule feature is not available on mobile:**
- Problem: The mobile transaction UI has a hardcoded TODO noting schedule support is absent
- Files: `packages/desktop-client/src/components/mobile/transactions/TransactionList.tsx` (line 618)
- Blocks: Mobile users cannot view or interact with scheduled transactions

## Test Coverage Gaps

**Component unit test coverage is approximately 3% (12 of 445 component files):**
- What's not tested: Almost all UI components — budget views, account views, report views, modals, autocomplete, filters, rules editor
- Files: All `.tsx` files in `packages/desktop-client/src/components/` without a corresponding `.test.tsx`
- Risk: Regressions in UI logic are caught only by E2E tests which are slower and less granular
- Priority: High for complex components (`TransactionsTable`, `RuleEditor`, `BudgetCategories`)

**CRDT sync convergence property test is skipped:**
- What's not tested: Correctness of multi-client sync convergence under arbitrary message orderings
- Files: `packages/loot-core/src/server/sync/sync.property.test.ts`
- Risk: A CRDT sync bug could silently corrupt budget data on multi-device setups
- Priority: High

**No unit tests for `Account.tsx` (2,082 lines):**
- What's not tested: Account view rendering, transaction filtering, bulk edit logic, keyboard navigation
- Files: `packages/desktop-client/src/components/accounts/Account.tsx`
- Risk: Changes to account viewing or editing break silently; only E2E tests provide coverage
- Priority: High

**Flaky keyboard navigation test commented out:**
- What's not tested: Keyboard navigation past the top of the transaction table
- Files: `packages/desktop-client/src/components/transactions/TransactionsTable.test.tsx` (line 506)
- Risk: Keyboard navigation regression in this edge case goes undetected
- Priority: Medium

---

*Concerns audit: 2026-04-23*
