
exports.up = async function(db) {
  await db.run(`ALTER TABLE auth ADD COLUMN ai_opt_in INTEGER DEFAULT 0`);
  await db.run(`
    CREATE TABLE IF NOT EXISTS ai_messages (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES auth(id),
      budget_id TEXT,
      role TEXT,
      content TEXT,
      created_at DATETIME
    )
  `);
};

exports.down = async function(db) {
  // SQLite doesn't support dropping columns easily, but we can ignore it for now or use table rebuilding
  await db.run(`DROP TABLE IF EXISTS ai_messages`);
};
