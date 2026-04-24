# Technology Stack

**Analysis Date:** 2026-04-23

## Languages

**Primary:**
- TypeScript 6.0 - All packages; strict mode enforced via `typescript-strict-plugin`
- JavaScript (ES Modules) - `sync-server` is partially migrated; some `.js` files remain

**Secondary:**
- TSX/JSX - All React components in `packages/desktop-client/src/` and `packages/component-library/src/`

## Runtime

**Environment:**
- Node.js >=22 (`.nvmrc`: `v22/*`)

**Package Manager:**
- Yarn 4.13.0 (defined via `packageManager` field in root `package.json`)
- Lockfile: `yarn.lock` present at root
- Install mode: Yarn 4 PnP-style workspaces, all commands run from root

## Frameworks

**Core (UI):**
- React 19.2.4 - All UI in `packages/desktop-client/` and `packages/component-library/`
- React Compiler (`babel-plugin-react-compiler` ^1.0.0) - Auto-memoizes component bodies; omit manual `useCallback`/`useMemo`

**State Management:**
- Redux Toolkit ^2.11.2 + React Redux ^9.2.0 - Global app state, slices in `packages/desktop-client/src/` (`accountsSlice.ts`, `appSlice.ts`, etc.)
- TanStack React Query ^5.96.2 - Server-state caching (queries/mutations)

**Routing:**
- React Router 7.13.1

**Backend (sync server):**
- Express ^5.2.1 - HTTP server for sync server at `packages/sync-server/`

**Desktop:**
- Electron 39.8.5 - Desktop app wrapper at `packages/desktop-electron/`

**Testing:**
- Vitest ^4.1.2 - Unit and integration tests across all packages
- Playwright 1.59.1 - E2E tests (`packages/desktop-client/e2e/`, `packages/desktop-electron/`)

**Build/Dev:**
- Vite ^8.0.5 - Bundler for `desktop-client`, `loot-core`, `api`, `crdt`, `plugins-service`
- Rolldown ^1.0.0-rc.13 - Used by `desktop-client` Vite config (via `@rolldown/plugin-babel`)
- Lage ^2.15.5 - Monorepo task runner for parallel test/build across workspaces (config: `lage.config.js`)
- `tsgo` (`@typescript/native-preview` beta) - Fast TypeScript checker; used by all `typecheck` scripts

**Documentation:**
- Docusaurus ^3.10.0 - Documentation site at `packages/docs/`

**Component Storybook:**
- Storybook ^10.3.4 - `packages/component-library/` (`yarn start:storybook`)

## Key Dependencies

**Critical:**
- `better-sqlite3` ^12.8.0 - Native SQLite driver for Node/Electron (`loot-core`, `sync-server`, `api`, `desktop-electron`)
- `@jlongster/sql.js` ^1.6.7 + `absurd-sql` 0.0.54 - WebAssembly SQLite + IndexedDB-backed persistence for browser environment (in `packages/loot-core/src/platform/server/sqlite/index.ts`)
- `@actual-app/crdt` (workspace) - CRDT sync protocol using Protocol Buffers (`google-protobuf` ^3.21.4)
- `hyperformula` ^3.2.0 - Spreadsheet formula engine used in rules/budget goals (`loot-core`, `desktop-client`)
- `@rschedule/core` + `@rschedule/standard-date-adapter` ^1.5.0 - Recurring schedule engine for scheduled transactions
- `date-fns` ^4.1.0 - Date manipulation throughout all packages (58+ usages)
- `bcrypt` ^6.0.0 - Password hashing in sync-server

**Infrastructure:**
- `convict` ^6.2.5 - Config schema/validation in `packages/sync-server/src/load-config.js`
- `winston` ^3.19.0 + `express-winston` ^4.2.0 - Server-side structured logging
- `openid-client` ^5.7.1 - OpenID Connect / OAuth2 authentication in sync-server
- `workbox-precaching` ^7.4.0 - PWA service worker precaching in `plugins-service`
- `migrate` ^2.1.0 - Database migration runner for sync-server
- `express-rate-limit` ^8.3.2 - Rate limiting on CORS proxy endpoint

**UI Libraries:**
- `@emotion/css` ^11.13.5 - CSS-in-JS for component library
- `react-aria` / `react-aria-components` ^3.47.0 / ^1.16.0 - Accessible UI primitives
- `recharts` ^3.8.1 - Charts for reports
- `@codemirror/*` - Code editor for formula/expression input
- `react-dnd` + `react-dnd-html5-backend` ^16.0.1 - Drag and drop
- `react-spring` ^10.0.3 - Animations
- `react-grid-layout` ^2.2.3 - Dashboard widget layout
- `i18next` ^25.10.10 + `react-i18next` ^16.6.6 - Internationalization
- `lodash` ^4.18.1 - Utility functions
- `pikaday` 1.8.2 - Date picker

**Data Import/Export:**
- `csv-parse` / `csv-stringify` ^6.x - CSV transaction import/export
- `xml2js` ^0.6.2 - OFX/XML parsing for bank transaction imports
- `adm-zip` ^0.5.17 - ZIP archive handling (budget file backups)
- `pluggy-sdk` ^0.83.0 - Pluggy.ai bank aggregation SDK (Brazil market)
- `handlebars` ^4.7.9 - Templating (email-style templates)

**CLI:**
- `commander` ^14.0.3 - CLI argument parsing in `packages/cli/`
- `cosmiconfig` ^9.0.1 - Config file discovery for CLI

## Configuration

**Environment:**
- Sync-server uses `convict` schema with env vars: `ACTUAL_DATA_DIR`, `ACTUAL_PORT`, `ACTUAL_HOSTNAME`, `ACTUAL_LOGIN_METHOD`, `ACTUAL_OPENID_*`, `ACTUAL_GITHUB_TOKEN`, `ACTUAL_CORS_PROXY_ENABLED`, `ACTUAL_HTTPS_KEY`, `ACTUAL_HTTPS_CERT`
- Config file: `config.json` at project root or `ACTUAL_CONFIG_PATH` path
- No `.env` files present in repository

**Build:**
- `vite.config.mts` in `packages/desktop-client/` - Main frontend Vite config
- `packages/loot-core/vite.desktop.config.mts` - Electron/Node loot-core build
- `lage.config.js` at root - Pipeline: `test`, `build`, `typecheck` with dependency ordering and local caching in `.lage/`
- `tsconfig.json` at root - Project references to all packages; `ES2022` target

**Linting/Formatting:**
- `oxlint` ^1.59.0 - Linter (type-aware mode)
- `oxfmt` ^0.44.0 - Formatter
- `eslint-plugin-actual` (workspace) - Custom rules: `no-untranslated-strings`, `prefer-trans-over-t`, `prefer-logger-over-console`, `typography`, `prefer-if-statement`
- `husky` ^9.1.7 + `lint-staged` ^16.4.0 - Pre-commit hooks (oxfmt + oxlint)
- `eslint.config.mjs` at root - Flat ESLint config

## Platform Requirements

**Development:**
- Node.js >=22, Yarn ^4.9.1
- Native build tools (gcc, make, python3) for `better-sqlite3` and `bcrypt`
- Electron >=35.0 for desktop targets

**Production:**
- Browser: Electron >=35.0 or modern browsers (browserslist: `defaults`)
- Server: Node.js >=22 (sync-server)
- SQLite file-based storage — no external database required
- Desktop packaging via `electron-builder`: macOS (dmg x64/arm64), Linux (Flatpak/AppImage x64/arm64), Windows (NSIS/APPX ia32/x64/arm64)

---

*Stack analysis: 2026-04-23*
