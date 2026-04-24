# Architecture

**Analysis Date:** 2025-02-12

## Pattern Overview

**Overall:** Distributed Client-Server with Isolated Core and CRDT Synchronization.

**Key Characteristics:**
- **Isolated Core**: Business logic is separated from the UI and runs in its own context (Web Worker, Process, or Shared Worker), communicating via a message-based IPC.
- **Offline-First / Local-First**: Uses local SQLite storage as the primary data source, with optional background synchronization to a remote server.
- **CRDT Sync**: Every data modification is recorded as a Conflict-free Replicated Data Type (CRDT) message, enabling seamless multi-device syncing without traditional merge conflicts.
- **Platform Agnostic**: A dedicated platform abstraction layer allows the same core logic to run on Web, Electron, and via a CLI/API.

## Layers

**Frontend Layer:**
- Purpose: Provides the user interface and manages local UI state.
- Location: `packages/desktop-client`
- Contains: React components, Redux slices, hooks, and UI-specific logic.
- Depends on: `loot-core` (for business logic via IPC), `component-library`.
- Used by: End users.

**Communication Layer (IPC):**
- Purpose: Orchestrates message passing between the Frontend and the Core logic.
- Location: `packages/loot-core/src/platform/client/connection` and `packages/loot-core/src/platform/server/connection`
- Contains: Message handlers, request/reply logic, and event emitters.
- Depends on: Platform-specific messaging APIs (PostMessage).
- Used by: Frontend and Core layers.

**Core Logic Layer (Backend):**
- Purpose: Implements business rules, data persistence, and synchronization.
- Location: `packages/loot-core/src/server`
- Contains: Domain logic (budgeting, accounts, transactions), sync orchestration, and database management.
- Depends on: `loot-core/src/platform` (for FS/DB), `packages/crdt`.
- Used by: Frontend via the Communication Layer.

**Platform Abstraction Layer:**
- Purpose: Decouples core logic from environment-specific APIs.
- Location: `packages/loot-core/src/platform`
- Contains: Interfaces and environment-specific implementations for File System, SQLite, Networking, and Logging.
- Depends on: Node.js APIs, Browser APIs, or Electron APIs depending on the build target.
- Used by: Core Logic Layer.

**Data Persistence Layer:**
- Purpose: Stores local application data.
- Location: Managed via `packages/loot-core/src/server/db`
- Contains: SQLite database, migrations, and low-level query logic.
- Depends on: `sql.js` or platform-native SQLite.
- Used by: Core Logic Layer.

## Data Flow

**User Interaction Flow:**

1. User performs an action in the UI (e.g., adds a transaction) in `packages/desktop-client`.
2. UI dispatches a message using the `send` utility from `packages/loot-core/src/platform/client/connection`.
3. The message is received by the background Core context in `packages/loot-core/src/platform/server/connection`.
4. The corresponding handler in `packages/loot-core/src/server/main.ts` is executed.
5. The handler modifies the database, which automatically generates CRDT messages via `packages/loot-core/src/server/db/index.ts`.
6. The Core broadcasts a sync event or a specific update event back to the UI.
7. The UI updates its local Redux state or re-fetches data to reflect the change.

**State Management:**
- **UI State**: Managed via Redux in `packages/desktop-client/src/redux`.
- **Application Data**: Persisted in SQLite. The source of truth for the data is the combination of the SQLite database and the CRDT message log.

## Key Abstractions

**Handlers:**
- Purpose: Defined entry points for the Core logic that can be invoked from the UI.
- Examples: `packages/loot-core/src/server/main.ts`, `packages/loot-core/src/server/accounts/app.ts`
- Pattern: Command Pattern / Request-Response.

**Spreadsheet Engine:**
- Purpose: A custom engine for calculating budget totals and cell relationships.
- Examples: `packages/loot-core/src/server/spreadsheet/`
- Pattern: Reactive Graph-based calculations.

**Platform Interface:**
- Purpose: Standardizes environment-specific operations.
- Examples: `packages/loot-core/src/platform/server/fs/index.ts`
- Pattern: Strategy Pattern / Dependency Inversion.

## Entry Points

**Web/Electron Frontend:**
- Location: `packages/desktop-client/src/index.tsx`
- Triggers: Browser load / App start.
- Responsibilities: Initializes React, Redux, and establishes connection to the Core.

**Core Server (Background):**
- Location: `packages/loot-core/src/server/main.ts`
- Triggers: Background thread/process initialization.
- Responsibilities: Initializes database, platform services, and registers all command handlers.

## Error Handling

**Strategy:** Errors are captured in the Core and propagated back to the UI via the messaging layer.

**Patterns:**
- **IPC Error Wrapping**: Errors in handlers are caught and sent as special message types (`type: 'error'`).
- **Global Error Boundary**: Used in the frontend to catch rendering and runtime errors.

## Cross-Cutting Concerns

**Logging:** Centralized logger in `packages/loot-core/src/platform/server/log`.
**Validation:** Model-level validation in `packages/loot-core/src/server/models`.
**Authentication:** Managed via `packages/loot-core/src/server/auth` and synced with `packages/sync-server`.

---

*Architecture analysis: 2025-02-12*
