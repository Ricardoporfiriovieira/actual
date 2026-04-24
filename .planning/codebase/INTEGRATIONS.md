# External Integrations

**Analysis Date:** 2025-03-05

## APIs & External Services

**Banking (Bank Sync):**
- **GoCardless** - European open banking integration.
  - SDK/Client: Direct REST API via `fetch` in `packages/sync-server/src/app-gocardless/`.
  - Auth: `ACTUAL_GOCARDLESS_SECRET_ID`, `ACTUAL_GOCARDLESS_SECRET_KEY`.
- **Pluggy AI** - Latin American open banking integration.
  - SDK/Client: `pluggy-sdk` in `packages/sync-server/src/app-pluggyai/`.
  - Auth: `ACTUAL_PLUGGY_CLIENT_ID`, `ACTUAL_PLUGGY_CLIENT_SECRET`.
- **SimpleFin** - North American banking integration.
  - SDK/Client: Direct REST API via `fetch` in `packages/sync-server/src/app-simplefin/`.

**Version Control:**
- **GitHub API** - Used for release notes and issue tracking.
  - Auth: `ACTUAL_GITHUB_TOKEN`.

## Data Storage

**Databases:**
- **SQLite** - Primary data storage for budget files.
  - Connection: Local filesystem path.
  - Client: `better-sqlite3` (Node.js/Electron) and `sql.js` with `absurd-sql` (Browser).

**File Storage:**
- **Local filesystem** - Stores budget files, user configuration, and sync metadata.
  - Path configured via `ACTUAL_DATA_DIR`.

**Caching:**
- **In-memory** - `lru-cache` used in `loot-core`.

## Authentication & Identity

**Auth Provider:**
- **Custom** - Password-based authentication using `bcrypt`.
- **OpenID Connect** - External identity provider integration.
  - Implementation: `openid-client` in `packages/sync-server/src/app.ts`.
  - Config: `ACTUAL_OPENID_DISCOVERY_URL`, `ACTUAL_OPENID_CLIENT_ID`, etc.

## Monitoring & Observability

**Error Tracking:**
- **None** (Self-hosted privacy-focused philosophy).

**Logs:**
- **Winston & Debug** - Structured logging in `sync-server` (`express-winston`).

## CI/CD & Deployment

**Hosting:**
- Self-hosted (Docker, Node.js).
- PikaPods (supported via specific env vars).

**CI Pipeline:**
- **GitHub Actions** - Configured in `.github/workflows/`.

## Environment Configuration

**Required env vars:**
- `ACTUAL_DATA_DIR`: Directory for user data.
- `ACTUAL_PORT`: Server port.
- `ACTUAL_LOGIN_METHOD`: `password`, `header`, or `openid`.

**Secrets location:**
- Environment variables or `config.json` in the data directory.

## Webhooks & Callbacks

**Incoming:**
- `packages/sync-server/src/app-gocardless/` - Handles redirects/callbacks from banking providers.

**Outgoing:**
- **None detected** - Primary communication is client-initiated sync.

---

*Integration audit: 2025-03-05*
