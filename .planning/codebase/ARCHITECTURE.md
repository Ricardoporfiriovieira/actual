# Architecture

**Analysis Date:** 2026-04-23

## Pattern Overview

**Overall:** Multi-process, local-first monorepo with a message-passing boundary between UI and business logic

**Key Characteristics:**
- Business logic runs in a dedicated Worker (browser) or Electron utility process (desktop), fully isolated from the React UI
- All client-to-server communication passes through a typed handler system via `send()` over `postMessage`
- Data is stored locally in SQLite (`better-sqlite3` / `absurd-sql` via IndexedDB in browser)
- CRDT-based sync protocol (`@actual-app/crdt`) allows multi-device conflict resolution without a central authority
- Two budget modes: `envelope` (zero-based) and `tracking`, implemented as parallel strategies in `loot-core`

## Layers

**UI Layer (desktop-client):**
- Purpose: All React rendering, routing, and user interaction
- Location: `packages/desktop-client/src/`
- Contains: React components, Redux slices, custom hooks, route definitions
- Depends on: `loot-core` (via `send()`), `component-library`, Redux Toolkit, React Query
- Used by: End users directly; Electron shell wraps the same bundle

**State Management (Redux + React Query):**
- Purpose: Client-side application state and server-cache for UI reactivity
- Location: `packages/desktop-client/src/redux/store.ts` and individual `*Slice.ts` files
- Contains: Eight Redux slices — `accounts`, `app`, `budgetfiles`, `modals`, `notifications`, `prefs`, `transactions`, `users`
- Depends on: Redux Toolkit, the `send()` connection, `@tanstack/react-query` for server state
- Used by: All components via `useDispatch`, `useSelector` (from `#redux`)

**Spreadsheet Layer (reactive budget computations):**
- Purpose: A client-side reactive computation engine that subscribes to budget cell values
- Location: `packages/desktop-client/src/hooks/useSpreadsheet.tsx`, `packages/desktop-client/src/spreadsheet/`
- Contains: `SpreadsheetProvider` context, `useSheetValue` hook, cell subscription bindings
- Depends on: `send('get-cell')` and server push events for cell changes
- Used by: Budget components via `useSheetValue` and typed bindings from `packages/desktop-client/src/spreadsheet/bindings.ts`

**Core Backend (loot-core server):**
- Purpose: All financial logic, SQLite access, sync, rules engine, and budget calculations
- Location: `packages/loot-core/src/server/`
- Contains: Handler apps per domain (`accounts/app.ts`, `budget/app.ts`, etc.), AQL query engine, CRDT sync engine, undo/redo stack
- Depends on: Platform abstractions (`#platform/*`), shared utilities (`#shared/*`), SQLite
- Used by: Exposed exclusively through the typed handler registry — no direct imports from UI

**Platform Abstraction Layer:**
- Purpose: Swaps implementations of file system, SQLite, connections, and async storage per target platform
- Location: `packages/loot-core/src/platform/`
- Contains: `server/fs`, `server/sqlite`, `server/connection`, `server/asyncStorage`, `client/connection` — each with `.electron.ts` and `.api.ts` variants
- Depends on: Node.js / browser APIs; resolved at build time via `package.json` `imports` conditions
- Used by: All `loot-core` server-side code via the `#platform/*` import alias

**Shared Utilities (`loot-core/shared`):**
- Purpose: Pure, platform-agnostic business logic used by both client and server code
- Location: `packages/loot-core/src/shared/`
- Contains: `months.ts`, `rules.ts`, `transactions.ts`, `schedules.ts`, `query.ts`, `util.ts`, `arithmetic.ts`
- Depends on: Nothing platform-specific
- Used by: Server handlers, desktop-client hooks, and the public API package

**Sync Server (`sync-server`):**
- Purpose: Optional Express server that stores encrypted budget blobs and facilitates multi-device sync
- Location: `packages/sync-server/src/`
- Contains: `app.ts` (Express root), `app-sync.ts` (binary sync protocol), `app-gocardless/`, `app-simplefin/`, `app-pluggyai/` (bank integrations), `app-account.js` (user auth)
- Depends on: SQLite (server-side account DB), CRDT package
- Used by: Client devices when a server URL is configured; optional for local-only usage

**Public API (`@actual-app/api`):**
- Purpose: Programmatic Node.js API for automation scripts and external integrations
- Location: `packages/api/`
- Contains: `index.ts` (init/shutdown), `methods.ts` (CRUD wrappers), `models.ts`
- Depends on: `loot-core` via `init()` — runs the full server in-process
- Used by: External consumers; does NOT depend on the UI layer

## Data Flow

**User Action → Backend Handler:**

1. User interacts with a React component in `packages/desktop-client/src/components/`
2. Component calls a Redux thunk (e.g., `loadBudget`) or directly calls `send('handler-name', args)` from `@actual-app/core/platform/client/connection`
3. Client `send()` posts a serialized message to the backend Worker/process via `postMessage`
4. Server-side connection (`packages/loot-core/src/platform/server/connection/index.ts`) receives the message and calls `runHandler(handlers[name], args)`
5. Handler executes business logic, writes to SQLite via `#server/db`, and may batch CRDT messages via `sendMessages()` in `#server/sync`
6. Handler returns a result; the connection posts a `reply` message back to the client
7. Client-side `replyHandlers` map resolves the pending Promise returned by `send()`

**CRDT Sync Flow:**

1. All writes go through `batchMessages()` in `packages/loot-core/src/server/sync/index.ts`
2. Each write produces a CRDT `Message` with a Hybrid Logical Clock `Timestamp` from `@actual-app/crdt`
3. On `fullSync()`, messages are serialized (protobuf) and sent to the sync server's `/sync` endpoint
4. Server merges using Merkle-tree-based reconciliation; client patches its local SQLite from the diff
5. `connection.send('sync-event', event)` pushes sync status to the UI via the server→client event channel

**Reactive Budget Cells:**

1. Budget views use `useSheetValue(binding)` from `packages/desktop-client/src/hooks/useSheetValue.ts`
2. The `SpreadsheetProvider` (via `useSpreadsheet.tsx`) subscribes via `send('get-cell')` and listens for push events
3. The server's `Spreadsheet` engine (`packages/loot-core/src/server/spreadsheet/spreadsheet.ts`) recalculates cells when budget data changes and broadcasts updates via the connection event channel

**State Management:**
- Redux slices in `packages/desktop-client/src/{domain}/*Slice.ts` call `send()` in async thunks and store normalized UI state
- React Query (`@tanstack/react-query`) is used for server-cache use cases (mutations) through `useMutation` hooks in files like `packages/desktop-client/src/budget/mutations.ts`
- Both mechanisms coexist: Redux for global app state, React Query for transactional write operations with cache invalidation

## Key Abstractions

**Handler App (`createApp<T>()`):**
- Purpose: Groups related server-side handler functions into a named registry
- Examples: `packages/loot-core/src/server/accounts/app.ts`, `packages/loot-core/src/server/budget/app.ts`
- Pattern: Each domain directory exports `app = createApp<DomainHandlers>()` with `app.method('handler-name', fn)` calls; the main app combines all via `app.combine(...)`

**Handlers Type Registry:**
- Purpose: Single typed map of all valid handler names and their parameter/return types
- Examples: `packages/loot-core/src/types/handlers.ts`
- Pattern: Intersection of all `*Handlers` types from each domain's `app.ts`; ensures `send()` calls are fully type-safe end-to-end

**AQL (Actual Query Language):**
- Purpose: Type-safe query DSL that compiles to optimized SQLite queries
- Examples: `packages/loot-core/src/server/aql/index.ts`, `packages/loot-core/src/server/aql/schema/index.ts`
- Pattern: Queries built with `q('table').filter({...}).select(['field'])` from `#shared/query`; executed server-side via `aqlQuery()`; schema defines field types and table relationships

**Platform Conditional Exports:**
- Purpose: Swap implementation files per build target without code changes
- Examples: `packages/loot-core/src/platform/server/fs/index.ts` (browser), `index.electron.ts`, `index.api.ts`
- Pattern: Resolved via `package.json` `imports` conditions (`electron`, `api`, default browser)

**Mutator Pattern:**
- Purpose: Marks handlers that write data, ensuring sequential execution and enabling undo
- Examples: `packages/loot-core/src/server/mutators.ts`
- Pattern: `export const myHandler = mutator(async function({ ... }) { ... })`; mutators are queued to prevent concurrent writes and recorded in the undo history stack

## Entry Points

**Browser (desktop-client web):**
- Location: `packages/desktop-client/src/index.tsx`
- Triggers: Vite dev server or production build serving `index.html`
- Responsibilities: Creates Redux store, initializes React Query client, mounts `<App />` tree, starts the backend Worker via `browser-preload.js`

**Browser Backend Worker:**
- Location: `packages/desktop-client/src/browser-server.js` (spawned by `browser-preload.js`)
- Triggers: Spawned as a dedicated Worker by the elected leader tab
- Responsibilities: Runs the full `loot-core` server, initializes SQLite via `absurd-sql`/IndexedDB, calls `initApp()` from `packages/loot-core/src/server/main.ts`

**Shared Worker (multi-tab coordination):**
- Location: `packages/desktop-client/src/shared-browser-server.ts`
- Triggers: Loaded as a SharedWorker in `browser-preload.js`
- Responsibilities: Coordinates LEADER/FOLLOWER tab roles; only the leader tab runs the actual backend Worker; followers route messages through the SharedWorker

**Electron Main Process:**
- Location: `packages/desktop-electron/index.ts`
- Triggers: Electron app launch
- Responsibilities: Creates BrowserWindow, spawns loot-core as a `utilityProcess`, handles native OS integration (menu, file dialogs, deep links)

**Sync Server:**
- Location: `packages/sync-server/src/app.ts`
- Triggers: `yarn start:server-dev` or Docker container
- Responsibilities: Express app exposing `/sync`, `/account`, `/gocardless`, `/simplefin`, `/admin`, `/secrets` routes

**Public API:**
- Location: `packages/api/index.ts`
- Triggers: `await init(config)` from consumer Node.js scripts
- Responsibilities: Initializes full loot-core in-process (no Worker), returns `lib` object with typed `send()` method

## Error Handling

**Strategy:** Domain-specific typed error classes thrown by handlers; the connection layer serializes them and rejects the client-side Promise

**Patterns:**
- Server throws typed errors: `PostError`, `BankSyncError`, `SyncError`, `ValidationError`, `TransactionError`, `RuleError` from `packages/loot-core/src/server/errors.ts`
- Lightweight error factories return plain objects: `APIError(msg)`, `FileDownloadError(reason)`, `FileUploadError(reason)`
- Client connection (`packages/loot-core/src/platform/client/connection/index.ts`) wraps server errors in a `ReconstructedError` to preserve stack traces
- Global Redux errors: rejected async thunks caught by `notifyOnRejectedActionsMiddleware` in `packages/desktop-client/src/redux/store.ts`, dispatching `addNotification` with the error message
- React-level: `<ErrorBoundary>` wrappers in `packages/desktop-client/src/components/App.tsx` and `FinancesApp.tsx` catch component render errors

## Cross-Cutting Concerns

**Logging:** `packages/loot-core/src/platform/server/log/index.ts` provides a `logger` used throughout the server; ESLint rule `actual/prefer-logger-over-console` enforces it in loot-core

**Validation:** Handled at handler boundaries; `mutator()` wraps ensure single-writer semantics; field-level validation inside handler functions before DB writes

**Authentication:** JWT token stored in `asyncStorage`; `subscribe-sign-in` / `subscribe-get-user` handlers manage server auth; `AuthProvider` (`packages/desktop-client/src/auth/AuthProvider.tsx`) wraps the React tree; `ProtectedRoute` guards admin routes by `Permissions` enum

**Internationalization:** `i18next` with `Trans` component and `t()` function; custom ESLint rules `actual/no-untranslated-strings` and `actual/prefer-trans-over-t` enforce coverage

**Undo/Redo:** Server-side message history in `packages/loot-core/src/server/undo.ts`; mutator functions record CRDT message batches; `undo`/`redo` handlers replay or reverse them

---

*Architecture analysis: 2026-04-23*
