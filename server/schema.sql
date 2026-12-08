-- 猫ベンチ ranking tables. Prefixed neko_bench_ so they live alongside stb-ranking tables in the shared
-- production D1 (stb-ranking). Test D1 (stb-ranking-test) uses the same names.
-- Additive only: CREATE ... IF NOT EXISTS. Never ALTER/DROP/DELETE existing objects.
CREATE TABLE IF NOT EXISTS neko_bench_players (id TEXT PRIMARY KEY, secret_hash TEXT NOT NULL, nickname TEXT NOT NULL, ip TEXT, created_at INTEGER NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS neko_bench_players_nick ON neko_bench_players(nickname);
CREATE INDEX IF NOT EXISTS neko_bench_players_ip ON neko_bench_players(ip, created_at);
CREATE TABLE IF NOT EXISTS neko_bench_tokens (token TEXT PRIMARY KEY, player_id TEXT NOT NULL, mode TEXT NOT NULL, ip TEXT, issued_at INTEGER NOT NULL, used_at INTEGER);
CREATE INDEX IF NOT EXISTS neko_bench_tokens_player ON neko_bench_tokens(player_id, issued_at);
CREATE INDEX IF NOT EXISTS neko_bench_tokens_ip ON neko_bench_tokens(ip, issued_at);
CREATE TABLE IF NOT EXISTS neko_bench_scores (id INTEGER PRIMARY KEY AUTOINCREMENT, player_id TEXT NOT NULL, mode TEXT NOT NULL, score INTEGER NOT NULL, kinds INTEGER NOT NULL, fps INTEGER NOT NULL, device TEXT NOT NULL, token TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL, day TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS neko_bench_scores_day ON neko_bench_scores(mode, day, score);
CREATE INDEX IF NOT EXISTS neko_bench_scores_player ON neko_bench_scores(player_id, created_at);
CREATE TABLE IF NOT EXISTS neko_bench_bests (player_id TEXT NOT NULL, mode TEXT NOT NULL, score INTEGER NOT NULL, kinds INTEGER NOT NULL, fps INTEGER NOT NULL, device TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (player_id, mode));
CREATE INDEX IF NOT EXISTS neko_bench_bests_board ON neko_bench_bests(mode, score, at);
-- Additive only. Same names on stb-ranking-test then stb-ranking (prod).
CREATE TABLE IF NOT EXISTS neko_bench_visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  sid TEXT NOT NULL,
  ev TEXT NOT NULL,
  page TEXT NOT NULL,
  mode TEXT,
  device TEXT,
  os TEXT,
  browser TEXT,
  ref TEXT,
  country TEXT,
  player_id TEXT,
  wd INTEGER DEFAULT 0,
  bot INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS neko_bench_visits_ts ON neko_bench_visits(ts);
CREATE INDEX IF NOT EXISTS neko_bench_visits_sid ON neko_bench_visits(sid, ts);

-- v37 (2026-12-08): ranking row details. ADDITIVE ONLY (ALTER TABLE ... ADD COLUMN, nullable, no default rewrite; existing rows stay NULL = "no data").
-- Apply to stb-ranking-test first, then stb-ranking (prod) after a backup. ADD COLUMN is not idempotent: check PRAGMA table_info first.
ALTER TABLE neko_bench_scores ADD COLUMN boost_max INTEGER;  -- 1/2/4/8/16 (NULL = unknown/old row)
ALTER TABLE neko_bench_scores ADD COLUMN tl TEXT;            -- poured count once per second, comma-separated ints (<=61 values, <=700 chars; NULL = none)
ALTER TABLE neko_bench_bests ADD COLUMN boost_max INTEGER;
ALTER TABLE neko_bench_bests ADD COLUMN tl TEXT;
