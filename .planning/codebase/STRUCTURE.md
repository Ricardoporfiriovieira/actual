# Codebase Structure

**Analysis Date:** 2026-04-23

## Directory Layout

```
actual/                             # Monorepo root
├── packages/
│   ├── loot-core/                  # Core business logic (platform-agnostic)
│   ├── desktop-client/             # React web/desktop UI (@actual-app/web)
│   ├── desktop-electron/           # Electron shell for desktop app
│   ├── sync-server/                # Optional Express sync + bank integration server
│   ├── api/                        # Public Node.js API (@actual-app/api)
│   ├── component-library/          # Shared React UI components (@actual-app/components)
│   ├── crdt/                       # CRDT timestamp/Merkle implementation (@actual-app/crdt)
│   ├── plugins-service/            # Service Worker for plugin execution
│   ├── eslint-plugin-actual/       # Custom ESLint rules
│   ├── cli/                        # CLI tooling
│   ├── ci-actions/                 # CI helper scripts
│   └── docs/                       # Docusaurus documentation site
├── bin/                            # Root-level scripts
├── upcoming-release-notes/         # Release notes for the next version
├── lage.config.js                  # Lage task runner config
├── eslint.config.mjs               # ESLint flat config (root)
├── tsconfig.json                   # Root TypeScript project references
├── package.json                    # Root workspace, scripts
└── yarn.lock                       # Yarn 4 lockfile
```

## Package Internals

### `packages/loot-core/` (`@actual-app/core`)

```
loot-core/
├── src/
│   ├── server/                     # Backend handler implementations
│   │   ├── accounts/               # Account CRUD, bank sync
│   │   ├── admin/                  # Admin/user management handlers
│   │   ├── aql/                    # Actual Query Language compiler + executor
│   │   │   └── schema/             # Table schema definitions + executors
│   │   ├── auth/                   # Auth handlers (sign-in, token)
│   │   ├── budget/                 # Budget computations (envelope + tracking)
│   │   ├── budgetfiles/            # Budget file open/close/list
│   │   ├── dashboard/              # Dashboard widget handlers
│   │   ├── db/                     # SQLite access layer
│   │   ├── encryption/             # Budget encryption handlers
│   │   ├── filters/                # Saved filter handlers
│   │   ├── importers/              # OFX, CAMT, CSV importers
│   │   ├── notes/                  # Notes handlers
│   │   ├── payees/                 # Payee CRUD + merging
│   │   ├── preferences/            # Synced preferences handlers
│   │   ├── reports/                # Report query handlers
│   │   ├── rules/                  # Transaction rules engine
│   │   ├── schedules/              # Recurring schedule handlers
│   │   ├── spreadsheet/            # Reactive budget cell engine
│   │   ├── sync/                   # CRDT sync logic
│   │   ├── tags/                   # Tag handlers
│   │   ├── transactions/           # Transaction CRUD + import/export
│   │   ├── tools/                  # Developer/debug tools
│   │   ├── util/                   # Server-side utilities
│   │   ├── app.ts                  # App class + createApp()
│   │   ├── main-app.ts             # Root combined app + server-side send()
│   │   ├── main.ts                 # init(), initApp(), lib export
│   │   ├── api.ts                  # installAPI() — public API surface
│   │   ├── api-models.ts           # API-facing model shapes
│   │   ├── db.ts                   # Re-exports db module
│   │   ├── errors.ts               # Typed error classes
│   │   ├── models.ts               # DB model helpers (payeeModel, etc.)
│   │   ├── mutators.ts             # mutator() wrapper, runHandler(), runMutator()
│   │   ├── prefs.ts                # Budget preferences (metadata.json)
│   │   ├── server-config.ts        # Sync server URL management
│   │   ├── sheet.ts                # Global spreadsheet singleton
│   │   └── undo.ts                 # Undo/redo message history
│   ├── platform/                   # Platform-swappable implementations
│   │   ├── client/
│   │   │   ├── connection/         # Client-side postMessage bridge (+ .electron.ts)
│   │   │   └── undo/               # Client undo utilities
│   │   └── server/
│   │       ├── asyncStorage/       # Key-value store (+ .electron.ts, .api.ts)
│   │       ├── connection/         # Server-side message handler (+ .electron.ts, .api.ts)
│   │       ├── fetch/              # HTTP fetch abstraction (+ .electron.ts, .api.ts)
│   │       ├── fs/                 # File system abstraction (+ .electron.ts, .api.ts)
│   │       ├── log/                # Logger
│   │       ├── sqlite/             # SQLite adapter (+ .electron.ts, .api.ts)
│   │       └── indexeddb/          # IndexedDB helpers (browser only)
│   ├── shared/                     # Pure platform-agnostic utilities
│   │   ├── months.ts               # Date/month arithmetic
│   │   ├── rules.ts                # Rules evaluation logic
│   │   ├── transactions.ts         # Transaction grouping/splitting
│   │   ├── schedules.ts            # Schedule matching
│   │   ├── query.ts                # q() query builder
│   │   ├── arithmetic.ts           # Financial arithmetic
│   │   └── util.ts                 # General utilities
│   ├── types/                      # TypeScript type definitions
│   │   ├── handlers.ts             # Handlers type (intersection of all domain handlers)
│   │   ├── api-handlers.ts         # API-specific handler types
│   │   ├── server-handlers.ts      # Server-specific handler types
│   │   ├── server-events.ts        # Server push event types
│   │   ├── prefs.ts                # Preference types
│   │   ├── budget.ts               # Budget types
│   │   ├── file.ts                 # File types
│   │   └── models/                 # Entity model types (transaction.ts, account.ts, etc.)
│   └── mocks/                      # Test mock implementations
├── migrations/                     # SQLite migration SQL files (timestamped)
└── typings/                        # Ambient TypeScript declarations
```

### `packages/desktop-client/` (`@actual-app/web`)

```
desktop-client/
├── src/
│   ├── index.tsx                   # App entry point — mounts React tree, starts backend
│   ├── browser-preload.js          # Browser-only: spawns backend Worker + SharedWorker
│   ├── browser-server.js           # Backend Worker entry point (runs in Worker thread)
│   ├── shared-browser-server.ts    # SharedWorker — coordinates multi-tab leader election
│   ├── components/                 # React components organized by feature
│   │   ├── App.tsx                 # Root app component (routing between Management/Finances)
│   │   ├── FinancesApp.tsx         # Main budgeting app routes
│   │   ├── accounts/               # Account list + transaction view components
│   │   ├── budget/                 # Budget view (envelope + tracking sub-dirs)
│   │   │   ├── envelope/           # Envelope budget components
│   │   │   └── tracking/           # Tracking budget components
│   │   ├── manager/                # Budget file management + onboarding
│   │   ├── mobile/                 # Mobile-responsive component overrides
│   │   ├── modals/                 # Modal dialog components
│   │   ├── reports/                # Reporting + graph components
│   │   ├── settings/               # Settings page
│   │   ├── sidebar/                # Navigation sidebar
│   │   ├── transactions/           # Transaction table + editing
│   │   ├── filters/                # Transaction filter UI
│   │   ├── rules/                  # Transaction rules UI
│   │   ├── schedules/              # Schedule management UI
│   │   ├── payees/                 # Payee management UI
│   │   ├── admin/                  # User access admin pages
│   │   ├── common/                 # Reusable primitives (not in component-library)
│   │   ├── autocomplete/           # Autocomplete input components
│   │   ├── spreadsheet/            # CellValue display components
│   │   ├── banksync/               # Bank sync status/UI
│   │   ├── gocardless/             # GoCardless-specific UI
│   │   └── util/                   # Component utilities
│   ├── hooks/                      # Custom React hooks (60+)
│   │   ├── useSheetValue.ts        # Subscribe to reactive budget cell values
│   │   ├── useSpreadsheet.tsx      # SpreadsheetProvider + context
│   │   ├── useAccounts.ts          # Account data hook
│   │   ├── useTransactions.ts      # Transaction query hook
│   │   ├── useNavigate.ts          # Typed navigate (wraps react-router)
│   │   ├── useGlobalPref.ts        # Global preference accessor
│   │   ├── useLocalPref.ts         # Local preference accessor
│   │   ├── useSyncedPref.ts        # Synced preference accessor
│   │   └── ...                     # Many more domain-specific hooks
│   ├── redux/                      # Redux store configuration
│   │   ├── store.ts                # configureAppStore(), RootState, AppDispatch types
│   │   └── index.ts                # Re-exports useDispatch, useSelector, useStore
│   ├── app/                        # App-level Redux slice
│   │   └── appSlice.ts
│   ├── accounts/                   # Accounts Redux slice
│   │   └── accountsSlice.ts
│   ├── budgetfiles/                # Budget file Redux slice
│   │   └── budgetfilesSlice.ts
│   ├── budget/                     # Budget-level mutations (React Query)
│   │   └── mutations.ts
│   ├── modals/                     # Modals Redux slice
│   │   └── modalsSlice.ts
│   ├── notifications/              # Notifications Redux slice
│   │   └── notificationsSlice.ts
│   ├── prefs/                      # Preferences Redux slice
│   │   └── prefsSlice.ts
│   ├── transactions/               # Transactions Redux slice
│   │   └── transactionsSlice.ts
│   ├── users/                      # Users Redux slice
│   │   └── usersSlice.ts
│   ├── auth/                       # Auth context + protected route
│   ├── queries/                    # AQL query helpers (aqlQuery, accountFilter, etc.)
│   │   └── index.ts
│   ├── reports/                    # Report data helpers
│   ├── spreadsheet/                # Spreadsheet type definitions + cell bindings
│   │   ├── index.ts                # Spreadsheets type (typed sheet/field map)
│   │   └── bindings.ts             # Typed binding helpers (envelopeBudget, etc.)
│   ├── style/                      # Global styles + theme management
│   │   └── themes/                 # Custom theme files
│   ├── data/                       # Static data (custom theme catalog JSON)
│   ├── mocks/                      # Test/dev mock data
│   └── util/                       # Client utility functions
├── e2e/                            # Playwright end-to-end tests
│   ├── page-models/                # Reusable Playwright page objects
│   └── *.test.ts                   # Feature-based E2E test files
├── index.html                      # HTML entry point
├── vite.config.mts                 # Vite build config (React Compiler, PWA, etc.)
└── playwright.config.ts            # Playwright config
```

### `packages/sync-server/` (`@actual-app/sync-server`)

```
sync-server/
└── src/
    ├── app.ts                      # Express root — mounts all sub-apps
    ├── app-sync.ts                 # Binary sync protocol endpoint
    ├── app-account.js              # User registration/login endpoints
    ├── app-admin.js                # Admin management endpoints
    ├── app-gocardless/             # GoCardless bank integration
    │   ├── banks/                  # Per-bank adapters
    │   └── services/               # GoCardless API service layer
    ├── app-simplefin/              # SimpleFin bank integration
    ├── app-pluggyai/               # Pluggy.AI bank integration
    ├── app-secrets.js              # Secrets management endpoints
    ├── app-openid.js               # OpenID Connect endpoints
    ├── app-cors-proxy.js           # CORS proxy for bank APIs
    ├── account-db.js               # Server-side user/session SQLite DB
    ├── services/                   # Shared server services
    ├── migrations.ts               # Server DB migrations
    └── load-config.js              # Server configuration loading
```

### `packages/component-library/` (`@actual-app/components`)

```
component-library/
└── src/
    ├── Button.tsx, Input.tsx, ...  # Primitive UI components
    ├── Concepts/                   # Higher-order concept components
    ├── Themes/                     # Theme token definitions
    ├── hooks/                      # Shared hooks (useResponsive, etc.)
    ├── icons/                      # Auto-generated SVG icon components
    │   ├── v0/, v1/, v2/           # Icon version namespaces
    │   └── logo/                   # Logo icons
    ├── styles.ts                   # Global style utilities
    ├── theme.ts                    # Theme object (color tokens)
    └── tokens.ts                   # Design tokens
```

## Key File Locations

**Entry Points:**
- `packages/desktop-client/src/index.tsx`: Browser/Electron UI entry — mounts React
- `packages/desktop-client/src/browser-preload.js`: Starts backend Worker for browser
- `packages/desktop-electron/index.ts`: Electron main process
- `packages/sync-server/src/app.ts`: Sync server Express root
- `packages/api/index.ts`: Public API entry point

**Core Business Logic:**
- `packages/loot-core/src/server/main.ts`: `init()` and `lib` export — initializes all server subsystems
- `packages/loot-core/src/server/main-app.ts`: Root `app` instance that combines all domain handler apps
- `packages/loot-core/src/server/mutators.ts`: `mutator()` wrapper and `runHandler()`
- `packages/loot-core/src/server/db/index.ts`: All SQLite read/write operations

**Handler Domains (each has `app.ts` exporting `*Handlers` type):**
- `packages/loot-core/src/server/accounts/app.ts`
- `packages/loot-core/src/server/budget/app.ts`
- `packages/loot-core/src/server/transactions/app.ts`
- `packages/loot-core/src/server/sync/app.ts`
- `packages/loot-core/src/server/schedules/app.ts`
- `packages/loot-core/src/server/rules/app.ts`
- `packages/loot-core/src/server/payees/app.ts`
- `packages/loot-core/src/server/reports/app.ts`

**Type Definitions:**
- `packages/loot-core/src/types/handlers.ts`: Complete typed handler registry
- `packages/loot-core/src/types/models/index.ts`: All entity types (TransactionEntity, AccountEntity, etc.)
- `packages/loot-core/src/types/prefs.ts`: MetadataPrefs, GlobalPrefs, SyncedPrefs

**Configuration:**
- `packages/loot-core/package.json`: `imports` field defines all `#platform/*` and `#server/*` aliases
- `packages/desktop-client/vite.config.mts`: Vite config with React Compiler, PWA, Rolldown
- `lage.config.js`: Task pipeline for parallel test/build execution
- `eslint.config.mjs`: Root flat ESLint config

**Redux Store:**
- `packages/desktop-client/src/redux/store.ts`: Store factory with all slice reducers

**Testing:**
- `packages/desktop-client/e2e/`: Playwright E2E tests by feature
- `packages/loot-core/src/server/**/__tests__/` and `*.test.ts`: Vitest unit tests co-located with source

## Naming Conventions

**Files:**
- React components: `PascalCase.tsx` (e.g., `EnvelopeBudgetComponents.tsx`)
- Hooks: `useCamelCase.ts` / `useCamelCase.tsx` (e.g., `useSheetValue.ts`)
- Redux slices: `camelCaseSlice.ts` (e.g., `budgetfilesSlice.ts`, `prefsSlice.ts`)
- Server handler apps: `app.ts` inside each domain directory
- Platform variants: `index.ts` (default/browser), `index.electron.ts`, `index.api.ts`
- Test files: `*.test.ts` or `*.test.tsx` co-located with source; E2E: `*.test.ts` in `e2e/`
- Mobile variants: `*.mobile.test.ts` for Playwright mobile tests

**Directories:**
- Feature domains: lowercase, plural noun (e.g., `accounts/`, `transactions/`, `schedules/`)
- React component groups: lowercase feature name under `components/` (e.g., `components/budget/`, `components/reports/`)
- Platform implementations: `platform/server/` and `platform/client/`

**Import Aliases (loot-core internal — resolved via `package.json` `imports`):**
- `#server/*` → `src/server/*.ts`
- `#shared/*` → `src/shared/*.ts`
- `#platform/server/*` → `src/platform/server/*.ts` (swapped per platform)
- `#platform/client/*` → `src/platform/client/*.ts`
- `#types/*` → `src/types/*.ts`
- `#types/models` → `src/types/models/index.ts`

**Import Aliases (desktop-client — resolved via `vite.config.mts` `tsconfigPaths`):**
- `#accounts/*` → `src/accounts/*`
- `#app/*` → `src/app/*`
- `#budgetfiles/*` → `src/budgetfiles/*`
- `#components/*` → `src/components/*`
- `#hooks/*` → `src/hooks/*`
- `#modals/*` → `src/modals/*`
- `#notifications/*` → `src/notifications/*`
- `#prefs/*` → `src/prefs/*`
- `#queries/*` → `src/queries/*`
- `#redux` → `src/redux/index.ts`
- `#spreadsheet` → `src/spreadsheet/index.ts`
- `#style` → `src/style/index.ts`
- `#transactions/*` → `src/transactions/*`
- `#users/*` → `src/users/*`
- `#util/*` → `src/util/*`

**Cross-package imports (desktop-client → loot-core):**
- `@actual-app/core/platform/client/connection` — `send()`, `listen()`
- `@actual-app/core/shared/query` — `q()` query builder
- `@actual-app/core/types/models` — Entity types
- `@actual-app/core/types/handlers` — Handler types
- `@actual-app/components/*` — UI primitives from component-library

## Where to Add New Code

**New backend handler (e.g., a new domain operation):**
1. Add handler function in the relevant `packages/loot-core/src/server/{domain}/app.ts`
2. Export the handler type in that file's `*Handlers` type definition
3. Register with `app.method('handler-name', fn)`
4. The handler name automatically becomes available to `send()` on the client

**New domain (new top-level feature area):**
1. Create `packages/loot-core/src/server/{domain}/app.ts` with `createApp<DomainHandlers>()`
2. Import and `app.combine(newDomainApp)` in `packages/loot-core/src/server/main.ts`
3. Add `DomainHandlers` to the intersection in `packages/loot-core/src/types/handlers.ts`

**New React component:**
- Primary location: `packages/desktop-client/src/components/{feature}/MyComponent.tsx`
- One component per file
- Export as named export: `export function MyComponent(...)`

**New Redux slice:**
- Location: `packages/desktop-client/src/{domain}/{domain}Slice.ts`
- Register reducer in `packages/desktop-client/src/redux/store.ts`

**New custom hook:**
- Location: `packages/desktop-client/src/hooks/useCamelCase.ts`

**New shared utility (used by both client and server):**
- Location: `packages/loot-core/src/shared/util-name.ts`
- Must be pure — no platform-specific imports

**New type/model:**
- Entity model: `packages/loot-core/src/types/models/{entity}.ts`, re-export from `packages/loot-core/src/types/models/index.ts`
- Handler type: add to the relevant domain's `app.ts` `*Handlers` type

**New E2E test:**
- Location: `packages/desktop-client/e2e/{feature}.test.ts`
- Mobile variant: `{feature}.mobile.test.ts`
- Page models: `packages/desktop-client/e2e/page-models/`

**New unit test (loot-core):**
- Co-locate as `{module}.test.ts` alongside the source file, or in a `__tests__/` subdirectory

**New sync-server route:**
- Add to `packages/sync-server/src/app-{name}.js` (or `.ts`)
- Mount in `packages/sync-server/src/app.ts` with `app.use('/{name}', ...)`

## Special Directories

**`packages/loot-core/migrations/`:**
- Purpose: SQL migration files for the user's local SQLite budget database
- Generated: No — hand-authored
- Committed: Yes
- Naming: `{timestamp}_{description}.sql`

**`packages/desktop-client/e2e/*-snapshots/`:**
- Purpose: Playwright visual regression reference screenshots
- Generated: Yes (by `yarn vrt`)
- Committed: Yes (used for CI comparison)

**`packages/component-library/src/icons/`:**
- Purpose: Auto-generated TypeScript icon components from SVG sources
- Generated: Yes — do not hand-edit
- Committed: Yes

**`upcoming-release-notes/`:**
- Purpose: Per-PR release note fragments merged into changelog at release
- Generated: No — contributors add one file per PR
- Committed: Yes

**`.lage/`:**
- Purpose: Lage task runner result cache
- Generated: Yes
- Committed: No (in `.gitignore`)

**`packages/*/lib-dist/`, `packages/*/dist/`, `packages/*/build/`:**
- Purpose: Build output artifacts
- Generated: Yes
- Committed: No

---

*Structure analysis: 2026-04-23*
