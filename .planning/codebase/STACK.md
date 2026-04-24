# Technology Stack

**Analysis Date:** 2025-03-05

## Languages

**Primary:**
- TypeScript 5.7+ - Used across all packages for type safety and modern JS features.

**Secondary:**
- JavaScript (ES Modules) - Used in build scripts and some server-side logic.
- SQL - Used for database migrations and queries (SQLite).

## Runtime

**Environment:**
- Node.js 22+ (specified in `.nvmrc`)
- Electron 34.0.2 - For the desktop application.

**Package Manager:**
- Yarn 4.x (Berry) - Using workspaces.
- Lockfile: `yarn.lock` present.

## Frameworks

**Core:**
- React 19.2.4 - UI framework for the desktop client and web app.
- Express 5.2.1 - Web framework for the synchronization server.
- Redux Toolkit 2.11.2 - State management in the frontend.

**Testing:**
- Vitest 4.1.2 - Unit and integration testing runner.
- Playwright 1.59.1 - E2E and Visual Regression Testing (VRT).

**Build/Dev:**
- Vite 8.0.5 - Frontend build tool and dev server.
- Lage - Task runner for monorepo orchestration.
- Oxlint & Oxfmt - High-performance linting and formatting.

## Key Dependencies

**Critical:**
- better-sqlite3 12.8.0 - Native SQLite3 driver for Node.js.
- absurd-sql 0.0.54 - SQLite in the browser via IndexedDB.
- @jlongster/sql.js 1.6.7 - SQL.js fork for the web backend.
- @actual-app/crdt - Internal package for conflict-free replicated data types.

**Infrastructure:**
- Emotion 11.13.5 - CSS-in-JS library.
- Recharts 3.8.1 - Charting library for reports.
- date-fns 4.1.0 - Date utility library.
- HyperFormula 3.2.0 - Spreadsheet calculation engine.

## Configuration

**Environment:**
- Configured via environment variables and `config.json` files.
- `convict` is used in the sync-server for schema-validated configuration.

**Build:**
- `tsconfig.json` (root and per-package)
- `vite.config.ts`
- `lage.config.js`

## Platform Requirements

**Development:**
- Node.js 22.x
- Yarn 4.x

**Production:**
- Desktop: Windows, macOS, Linux (via Electron).
- Server: Self-hosted Node.js environment or Docker.

---

*Stack analysis: 2025-03-05*
