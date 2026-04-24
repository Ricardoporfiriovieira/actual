BEGIN TRANSACTION;

CREATE TABLE sync_snapshots (
  id TEXT PRIMARY KEY,
  account_id TEXT,
  sync_id TEXT,
  timestamp TEXT,
  data TEXT
);

COMMIT;
