import { getAccountDb } from '../src/account-db.js';

export async function up() {
  const accountDb = getAccountDb();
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
}

export async function down() {
  const accountDb = getAccountDb();
  accountDb.exec(`DROP TABLE IF EXISTS ai_messages`);
}
