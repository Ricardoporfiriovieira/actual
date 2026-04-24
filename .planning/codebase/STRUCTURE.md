# Codebase Structure

**Analysis Date:** 2025-02-12

## Directory Layout

```
actual/
├── packages/
│   ├── api/                   # Public API for external integrations
│   ├── component-library/     # Shared React components
│   ├── crdt/                  # CRDT implementation for syncing
│   ├── desktop-client/        # React/Redux frontend application
│   ├── desktop-electron/      # Electron-specific wrapper code
│   ├── loot-core/             # Core business logic (Backend)
│   │   ├── src/platform/      # Platform abstraction layer
│   │   ├── src/server/        # Implementation of core modules
│   │   ├── src/shared/        # Shared code between frontend and core
│   │   └── src/types/         # Global TypeScript definitions
│   └── sync-server/           # Synchronization server implementation
├── bin/                       # Scripts and build utilities
└── upcoming-release-notes/    # Release note fragments
```

## Directory Purposes

**packages/loot-core/src/server:**
- Purpose: The "Backend" of the application, responsible for domain logic and data management.
- Contains: Feature-specific modules (accounts, budget, transactions), DB access, and sync logic.
- Key files: `packages/loot-core/src/server/main.ts` (Entry point), `packages/loot-core/src/server/db/index.ts`.

**packages/loot-core/src/platform:**
- Purpose: Abstraction layer for environment-specific functionality.
- Contains: Subdirectories for `client` and `server` abstractions, with target-specific files (e.g., `index.electron.ts`, `index.api.ts`).
- Key files: `packages/loot-core/src/platform/server/fs/index.ts`.

**packages/desktop-client/src:**
- Purpose: The "Frontend" of the application.
- Contains: UI components, Redux state management, and application hooks.
- Key files: `packages/desktop-client/src/App.tsx`, `packages/desktop-client/src/redux/index.ts`.

**packages/component-library/src:**
- Purpose: A library of reusable UI primitives.
- Contains: Buttons, Inputs, Cards, and other basic UI elements used by `desktop-client`.
- Key files: `packages/component-library/src/Button.tsx`, `packages/component-library/src/theme.ts`.

## Key File Locations

**Entry Points:**
- `packages/desktop-client/src/index.tsx`: Main entry point for the Web/Electron UI.
- `packages/loot-core/src/server/main.ts`: Main entry point for the Core business logic.

**Configuration:**
- `package.json`: Monorepo-level dependencies and scripts.
- `tsconfig.json`: Root TypeScript configuration.
- `packages/loot-core/src/server/server-config.ts`: Configuration for server-related settings.

**Core Logic:**
- `packages/loot-core/src/server/db/index.ts`: Database interface and operations.
- `packages/loot-core/src/server/sync/index.ts`: Synchronization orchestration.
- `packages/loot-core/src/server/spreadsheet/index.ts`: Spreadsheet calculation engine.

**Testing:**
- `vitest.config.ts`: Root test configuration.
- `packages/loot-core/src/server/tests/`: Integration tests for the core logic.

## Naming Conventions

**Files:**
- **Logic Files**: `kebab-case.ts` (e.g., `account-model.ts`).
- **React Components**: `PascalCase.tsx` (e.g., `AccountList.tsx`).
- **Platform Specifics**: `[name].[platform].ts` (e.g., `fs.electron.ts`).

**Directories:**
- **General**: `kebab-case` (e.g., `desktop-client`).
- **Feature Modules**: `kebab-case` (e.g., `loot-core/src/server/accounts`).

## Where to Add New Code

**New Feature (Logic):**
- Implementation: `packages/loot-core/src/server/[feature-name]/`
- Integration: Register handlers in `packages/loot-core/src/server/main.ts`.

**New Feature (UI):**
- Implementation: `packages/desktop-client/src/[feature-name]/`
- Redux: Add slice to `packages/desktop-client/src/redux/` if needed.

**New Component:**
- UI Primitives: `packages/component-library/src/`
- App-specific Components: `packages/desktop-client/src/components/`

**Utilities:**
- Shared (Frontend + Core): `packages/loot-core/src/shared/`
- Core-only: `packages/loot-core/src/server/util/`

## Special Directories

**packages/loot-core/src/types:**
- Purpose: Centralized TypeScript types and interfaces used across the monorepo.
- Committed: Yes

**data/:**
- Purpose: Default directory for local database storage during development.
- Committed: No (contains `.gitkeep`)

---

*Structure analysis: 2025-02-12*
