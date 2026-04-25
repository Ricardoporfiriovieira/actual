# Phase 01 Plan 01: Diagnostics Foundation Summary

Establish the foundation for sync diagnostics by creating the storage layer and the user control interface.

## Key Changes

### Backend: Storage Layer
- Created `sync_snapshots` table via SQL migration (`1714000000000_create_sync_snapshots.sql`).
- Registered `sync_snapshots` in the AQL schema (`packages/loot-core/src/server/aql/schema/index.ts`) to allow querying via the internal AQL engine.
- Table schema:
    - `id`: TEXT PRIMARY KEY
    - `account_id`: TEXT (referenced to accounts)
    - `sync_id`: TEXT (grouping snapshots)
    - `timestamp`: TEXT (ISO 8601)
    - `data`: TEXT (Raw JSON blob)

### Frontend: User Interface
- Added "Enhanced Diagnostics" toggle to the Account Menu in `AccountHeader`.
- Wired the toggle to a synced preference: `sync-enhanced-diagnostics-${accountId}`.
- Updated `AccountMenu` and `Account` types to handle the new menu item.
- Intercepted the menu selection in `AccountHeader` to update the preference locally.

## Verification Results

### Automated Tests
- Verified migration file existence.
- Verified AQL schema registration via grep.
- Verified UI toggle implementation via grep.

### Manual Verification (Expected)
- Account menu now shows "Enable enhanced diagnostics" (or "Disable" if active).
- Toggling updates the state in the menu.
- Preferences are persisted across sessions (synced preference).

## Deviations from Plan
- Also modified `packages/desktop-client/src/components/accounts/Account.tsx` to update the `onMenuSelect` type and ensure type safety across the application. This was a Rule 3 (Auto-fix blocking issue) deviation to prevent build errors.

## Self-Check: PASSED
- [x] Migration file exists: `packages/loot-core/migrations/1714000000000_create_sync_snapshots.sql`
- [x] AQL schema updated.
- [x] UI toggle implemented and wired.
- [x] Commits made for each task.

## Commits
- `2753e3a7b`: feat(01-01): create sync_snapshots table migration
- `4fc9eefa3`: feat(01-01): register sync_snapshots in AQL schema
- `f8f4c5b3d`: feat(01-01): add enhanced diagnostics toggle to account menu
