---
phase: 12-cleanup-types-foundation
reviewed: 2026-04-26T00:00:00Z
depth: standard
files_reviewed: 4
files_reviewed_list:
  - packages/loot-core/src/types/ai-actions.ts
  - packages/sync-server/src/ai/action-collector.ts
  - packages/sync-server/src/ai/action-collector.test.ts
  - packages/sync-server/migrations/20260425000000-ai-init.js
findings:
  critical: 0
  warning: 3
  info: 3
  total: 6
status: issues_found
---

# Phase 12: Code Review Report

**Reviewed:** 2026-04-26T00:00:00Z
**Depth:** standard
**Files Reviewed:** 4
**Status:** issues_found

## Summary

This phase introduces foundational types for AI agent actions (`ai-actions.ts`), a minimal `ActionCollector` class, its unit tests, and a database migration that adds an `ai_opt_in` column to the `users` table and creates the `ai_messages` table.

The code is generally clean and the types are correctly exported via the established `@actual-app/core/types/*` path. The unit tests are well-structured and cover the key behavioral contract (copy-on-read). No critical security issues were found.

Three warnings require attention before this phase is merged:

1. The `down()` migration silently leaves the `ai_opt_in` column behind because SQLite makes `ALTER TABLE … DROP COLUMN` non-trivial and the migration simply omits the rollback.
2. The `down()` also does not wrap its two statements in a transaction, so a partial rollback is possible.
3. The `CreateRuleAction` type in `ai-actions.ts` uses an inline rule shape that diverges from the canonical `NewRuleEntity` in `loot-core/src/types/models/rule.ts`, risking type drift.

Three informational items are also noted.

---

## Warnings

### WR-01: `down()` migration leaves `ai_opt_in` column on the `users` table

**File:** `packages/sync-server/migrations/20260425000000-ai-init.js:17-21`

**Issue:** The `up()` function executes two DDL statements: `ALTER TABLE users ADD COLUMN ai_opt_in INTEGER DEFAULT 0` and `CREATE TABLE IF NOT EXISTS ai_messages (…)`. The `down()` function only drops `ai_messages`; it does not attempt to revert the `ALTER TABLE`. This means running `down` leaves the `ai_opt_in` column permanently on the `users` table, breaking re-runnable rollbacks and making the migration non-reversible. Every other migration in this project that modifies a table schema provides a full reversal (see `1719409568000-multiuser.js` which rebuilds the table from a backup).

**Fix:** SQLite does not support `DROP COLUMN` directly in all deployed versions, so the canonical approach used elsewhere in this codebase is to recreate the table without the column:

```js
export async function down() {
  const accountDb = getAccountDb();
  accountDb.exec(`
    BEGIN TRANSACTION;

    CREATE TABLE users_backup (
      id TEXT PRIMARY KEY,
      user_name TEXT,
      display_name TEXT,
      role TEXT,
      enabled INTEGER NOT NULL DEFAULT 1,
      owner INTEGER NOT NULL DEFAULT 0
    );

    INSERT INTO users_backup SELECT id, user_name, display_name, role, enabled, owner FROM users;

    DROP TABLE users;

    ALTER TABLE users_backup RENAME TO users;

    DROP TABLE IF EXISTS ai_messages;

    COMMIT;
  `);
}
```

---

### WR-02: `down()` migration is not atomic — two statements execute outside a transaction

**File:** `packages/sync-server/migrations/20260425000000-ai-init.js:17-21`

**Issue:** Even if the `ai_opt_in` rollback issue (WR-01) is addressed, the current `down()` executes two separate `accountDb.exec()` calls with no wrapping transaction. If the second statement fails after the first succeeds, the database is left in a half-rolled-back state. The `up()` function has the same problem: if `CREATE TABLE` fails after the `ALTER TABLE` succeeds, the `ai_opt_in` column exists but `ai_messages` does not.

The `1719409568000-multiuser.js` migration wraps all DDL inside `accountDb.transaction(() => { … })` for the `up` direction and uses `BEGIN TRANSACTION; … COMMIT;` for the `down` direction.

**Fix:** Wrap both `up()` and `down()` in a transaction:

```js
export async function up() {
  const accountDb = getAccountDb();
  accountDb.transaction(() => {
    accountDb.exec(`ALTER TABLE users ADD COLUMN ai_opt_in INTEGER DEFAULT 0`);
    accountDb.exec(`
      CREATE TABLE IF NOT EXISTS ai_messages (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id),
        budget_id TEXT,
        role TEXT,
        content TEXT,
        created_at DATETIME
      )
    `);
  })();
}
```

---

### WR-03: `CreateRuleAction.rule` duplicates and diverges from the canonical `NewRuleEntity` type

**File:** `packages/loot-core/src/types/ai-actions.ts:7-23`

**Issue:** `CreateRuleAction` defines its own inline rule shape. This shape restricts `conditions` to only the `{ field: 'payee'; op: 'is'; value: string }` variant and `actions` to only `{ field: 'category'; op: 'set'; value: string }`. However, the authoritative type is `NewRuleEntity` in `packages/loot-core/src/types/models/rule.ts`, which supports `stage: 'pre' | null | 'post'`, `conditionsOp: 'or' | 'and'`, and the full breadth of `RuleConditionEntity` / `RuleActionEntity` union members.

If the code that consumes `CreateRuleAction` (e.g., a future tool that calls the `api.createRule` handler) passes a value typed as `NewRuleEntity`, TypeScript will reject it or require a cast. Conversely, if the AI produces a rule that is valid per `NewRuleEntity` but outside the narrow inline shape, the type system will silently accept it in the AI output but reject it downstream.

**Fix:** Re-use the existing canonical type and restrict only at the specific union level that the AI is allowed to produce, or widen the type to align with `NewRuleEntity`:

```typescript
import type { NewRuleEntity } from './models/rule';

export type CreateRuleAction = {
  type: 'create_rule';
  rule: NewRuleEntity;
};
```

If the intent is to constrain the AI to a specific subset of rule shapes, document that explicitly and use a named subtype (e.g., `PayeeCategoryRule`) rather than an anonymous inline object, so that the constraint is intentional and discoverable.

---

## Info

### IN-01: `ActionCollector` uses a class — project convention prefers functions

**File:** `packages/sync-server/src/ai/action-collector.ts:3-13`

**Issue:** `AGENTS.md` states "Functional and declarative programming patterns — avoid classes." `ActionCollector` is implemented as a class with private state. Other utilities in the same codebase follow a factory-function or module-level pattern. While `ActionCollector` is a very small class with no inheritance, it is inconsistent with the stated convention.

**Fix:** Replace with a factory function:

```typescript
import type { PendingAction } from '@actual-app/core/types/ai-actions';

export function createActionCollector() {
  const actions: PendingAction[] = [];
  return {
    add(action: PendingAction): void {
      actions.push(action);
    },
    getAll(): PendingAction[] {
      return [...actions];
    },
  };
}
```

---

### IN-02: Migration import path uses `.js` extension — inconsistent with all other migrations

**File:** `packages/sync-server/migrations/20260425000000-ai-init.js:1`

**Issue:** The import reads:

```js
import { getAccountDb } from '../src/account-db.js';
```

Every other migration in the directory imports without the `.js` extension:

```js
import { getAccountDb } from '../src/account-db';
```

While the migration runner (`migrations.ts`) loads files via `pathToFileURL` and Node.js ESM resolution, and both forms should resolve at runtime, the `.js` extension is inconsistent with the established project convention in this directory. It may also cause issues if the project's module resolution changes.

**Fix:** Remove the `.js` extension to match all other migrations:

```js
import { getAccountDb } from '../src/account-db';
```

---

### IN-03: `ai_messages` table lacks an index on `(user_id, budget_id, created_at)`

**File:** `packages/sync-server/migrations/20260425000000-ai-init.js:6-15`

**Issue:** `history-service.ts` queries the `ai_messages` table with:

```sql
SELECT * FROM ai_messages WHERE user_id = ? AND budget_id = ? ORDER BY created_at DESC LIMIT ?
```

Without a composite index on `(user_id, budget_id, created_at)`, this query requires a full table scan on every history lookup. While the table is small now, the absence of an index is a structural omission that should be addressed in the schema definition.

**Fix:** Add a composite index in the migration:

```sql
CREATE INDEX IF NOT EXISTS idx_ai_messages_user_budget_time
  ON ai_messages (user_id, budget_id, created_at DESC);
```

---

_Reviewed: 2026-04-26T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
