# External Integrations

**Analysis Date:** 2026-04-23

## APIs & External Services

**Bank Sync - GoCardless (Open Banking, Europe):**
- Service: GoCardless Bank Account Data API (formerly Nordigen)
- Purpose: Fetches bank account transactions for European banks (100+ bank adapters in `packages/sync-server/src/app-gocardless/banks/`)
- SDK/Client: Custom HTTP client via `packages/sync-server/src/app-gocardless/services/gocardless-service.ts`
- Routes: `packages/sync-server/src/app-gocardless/app-gocardless.js`
- Auth: Stored as secrets via `secretsService` (keys: `gocardless_secretId`, `gocardless_secretKey`)
- Link flow: OAuth-style redirect via `/link` endpoint serving `link.html`

**Bank Sync - SimpleFIN (North America):**
- Service: SimpleFIN Bridge — US/Canada bank account aggregation
- Purpose: Fetches account balances and transactions
- SDK/Client: Custom HTTPS client in `packages/sync-server/src/app-simplefin/app-simplefin.js`
- Auth: Stored secrets (`simplefin_token`, `simplefin_accessKey`)
- Token exchange: Setup token → access key flow managed server-side

**Bank Sync - Pluggy.ai (Brazil):**
- Service: Pluggy.ai — Brazilian open finance aggregator
- SDK/Client: `pluggy-sdk` ^0.83.0 via `packages/sync-server/src/app-pluggyai/pluggyai-service.js`
- Routes: `packages/sync-server/src/app-pluggyai/app-pluggyai.js`
- Auth: Stored secrets (`pluggyai_clientId`, `pluggyai_itemIds`)

**GitHub API (Plugin CORS proxy):**
- Service: GitHub REST API (`api.github.com`)
- Purpose: Fetches plugin allowlist for the CORS proxy (used for plugin marketplace/extensions)
- Client: Native `fetch` in `packages/sync-server/src/app-cors-proxy.js`
- Auth: `ACTUAL_GITHUB_TOKEN` env var (optional, for higher rate limits)
- Caching: 5-minute in-memory cache of allowlisted repos

## Data Storage

**Databases:**

- **SQLite (browser):** `@jlongster/sql.js` (WebAssembly) + `absurd-sql` 0.0.54 persisted via browser IndexedDB
  - Implementation: `packages/loot-core/src/platform/server/sqlite/index.ts`
  - Budget data lives entirely client-side in the browser

- **SQLite (Electron/Node):** `better-sqlite3` ^12.8.0 — native synchronous SQLite
  - Implementation: `packages/loot-core/src/platform/server/sqlite/index.electron.ts`
  - Data directory: `ACTUAL_DATA_DIR` env var (defaults to `/data` or project root)

- **SQLite (sync-server accounts DB):** `better-sqlite3` ^12.8.0
  - Account and session management: `packages/sync-server/src/account-db.js`
  - Schema migrations: `packages/sync-server/src/migrations.ts` via `migrate` ^2.1.0

**File Storage:**
- Local filesystem only — budget files stored as `.zip` archives in `ACTUAL_USER_FILES` directory (default: `<dataDir>/user-files/`)
- Server files (encryption keys, sync state) in `ACTUAL_SERVER_FILES` (default: `<dataDir>/server-files/`)
- No cloud object storage (S3, GCS, Azure) integration

**Caching:**
- `lru-cache` ^11.2.7 used in-memory within loot-core and desktop-client
- Lage build cache: local filesystem cache in `.lage/`
- CORS proxy allowlist: 5-minute in-memory cache

## Authentication & Identity

**Local Password Auth (default):**
- Method: `ACTUAL_LOGIN_METHOD=password` (default)
- Implementation: bcrypt password hashing via `bcrypt` ^6.0.0
  - `packages/sync-server/src/app-account.js` — login/register endpoints
  - `packages/sync-server/src/accounts/` — account management

**OpenID Connect / OAuth2:**
- Method: `ACTUAL_LOGIN_METHOD=openid`
- SDK: `openid-client` ^5.7.1
  - Implementation: `packages/sync-server/src/app-openid.js`, `packages/sync-server/src/accounts/openid.js`
- Config env vars: `ACTUAL_OPENID_DISCOVERY_URL`, `ACTUAL_OPENID_CLIENT_ID`, `ACTUAL_OPENID_CLIENT_SECRET`, `ACTUAL_OPENID_SERVER_HOSTNAME`, `ACTUAL_OPENID_AUTH_METHOD` (`openid` or `oauth2`)
- Manual issuer config: `ACTUAL_OPENID_AUTHORIZATION_ENDPOINT`, `ACTUAL_OPENID_TOKEN_ENDPOINT`, `ACTUAL_OPENID_USERINFO_ENDPOINT`
- Token expiry: `ACTUAL_TOKEN_EXPIRATION` (default: `never`; accepts number of seconds, `never`, or `openid-provider`)

**Header-Based Auth (reverse proxy):**
- Method: `ACTUAL_LOGIN_METHOD=header`
- Trust list: `ACTUAL_TRUSTED_AUTH_PROXIES` env var (list of IP ranges)

**End-to-End Encryption:**
- Budget files can be encrypted client-side before sync
- Algorithm: AES-GCM 256-bit via Web Crypto API (`crypto.subtle`)
- Browser implementation: `packages/loot-core/src/server/encryption/encryption-internals.ts`
- Electron implementation: `packages/loot-core/src/server/encryption/encryption-internals.electron.ts` (Node `crypto` module)
- Key derivation: PBKDF2

**Secrets Storage:**
- Bank sync credentials stored server-side via `secretsService` (`packages/sync-server/src/services/secrets-service.js`)
- Backed by the accounts SQLite DB

## Monitoring & Observability

**Error Tracking:**
- None — no Sentry, Datadog, or similar integration detected

**Logs:**
- Sync server: `winston` ^3.19.0 + `express-winston` ^4.2.0 — structured HTTP request logging
- loot-core: Custom logger at `packages/loot-core/src/platform/server/log/index.ts` — enforced by `actual/prefer-logger-over-console` ESLint rule
- Debug namespaced logging in sync-server via `debug` ^4.4.3 (e.g., `actual:config`, `actual-sensitive:config`)

## CI/CD & Deployment

**Hosting:**
- Web app (`@actual-app/web`): Static build output from `packages/desktop-client/build/` — deployable to any static host
- Sync server (`@actual-app/sync-server`): Node.js server, installable via `yarn install:server` (production-only deps)
- Desktop: Electron app packaged by `electron-builder` (macOS dmg, Linux Flatpak/AppImage, Windows NSIS/APPX)

**CI Pipeline:**
- GitHub Actions (workflows in `.github/`) — detected via `@octokit/rest` ^22.0.1 in root devDependencies and `ci-actions` package
- Discord notifications: Referenced in git log (`aeb28d3b8` — nightly theme catalog scan failures trigger Discord webhook)

**Plugin System:**
- CORS proxy (`packages/sync-server/src/app-cors-proxy.js`) proxies requests from frontend plugins to allowlisted GitHub repos
- Controlled via `ACTUAL_CORS_PROXY_ENABLED=true` env var (disabled by default)
- PWA/Service Worker: `plugins-service` package generates a service worker using `workbox-precaching` ^7.4.0

## Environment Configuration

**Required env vars (sync-server):**
- `ACTUAL_DATA_DIR` — base data directory (budget files, server state)
- `NODE_ENV` — `production` | `development` | `test`

**Optional env vars:**
- `ACTUAL_PORT` — server port (default: 5006)
- `ACTUAL_HOSTNAME` — bind hostname (default: `::`)
- `ACTUAL_LOGIN_METHOD` — `password` | `header` | `openid` (default: `password`)
- `ACTUAL_OPENID_*` — OpenID provider settings (when `loginMethod=openid`)
- `ACTUAL_GITHUB_TOKEN` — GitHub PAT for plugin CORS proxy rate limit
- `ACTUAL_HTTPS_KEY` / `ACTUAL_HTTPS_CERT` — TLS certificate/key for HTTPS
- `ACTUAL_TRUSTED_PROXIES` — trusted proxy IP ranges
- `ACTUAL_TRUSTED_AUTH_PROXIES` — trusted auth proxy IPs (for header auth)
- `ACTUAL_UPLOAD_FILE_SYNC_SIZE_LIMIT_MB` — sync file size limit (default: 20MB)
- `ACTUAL_CORS_PROXY_ENABLED` — enable plugin CORS proxy (default: false)
- `ACTUAL_TOKEN_EXPIRATION` — session token TTL (default: `never`)
- `ACTUAL_CONFIG_PATH` — custom config.json path

**Secrets location:**
- No `.env` files — all configuration via environment variables or `config.json` at data dir root
- Bank sync secrets in accounts SQLite DB via secrets service

## Webhooks & Callbacks

**Incoming:**
- None — no external webhook endpoints detected

**Outgoing:**
- Discord webhook: Notifies on nightly theme catalog scan failures (referenced in git history; implementation in CI actions)
- No application-level outgoing webhooks from the budget app itself

## Data Import Sources

**Supported import formats (parsed in `packages/loot-core/src/server/transactions/import/`):**
- OFX — `ofx2json.ts` (XML-based bank export via `xml2js`)
- QIF — `qif2json.ts`
- CSV — `parse-file.ts` (via `csv-parse`)
- YNAB 4 — `packages/loot-core/src/server/importers/ynab4.ts`
- YNAB 5 (nYNAB) — `packages/loot-core/src/server/importers/ynab5.ts`
- Actual Budget (own format) — `packages/loot-core/src/server/importers/actual.ts`

---

*Integration audit: 2026-04-23*
