# neko-bench-ranking (Cloudflare Worker + D1)

- Production Worker: https://neko-bench-ranking.nikkukyuu.workers.dev (script `neko-bench-ranking`). The account is at the Free-plan D1 limit (10/10), so production tables live **additively** in the existing D1 `stb-ranking` (`ecdbefd9-bbdf-422b-be2a-285825c8db1a`) with a `neko_bench_` prefix: `neko_bench_players`, `neko_bench_tokens`, `neko_bench_scores`, `neko_bench_bests`, `neko_bench_visits`. Triggers `protect_neko_bench_*`. The stb / house / pitagora tables are never touched.
- Test Worker: https://neko-bench-ranking-test.nikkukyuu.workers.dev (script `neko-bench-ranking-test`, D1 `stb-ranking-test` / `0a92e300-0fa7-4227-9612-eda0101e9b94`, same table names). The game uses it automatically on localhost / 127.0.0.1.
- Deployed via the Cloudflare API (multipart script upload) — see `wrangler.jsonc` for the equivalent wrangler config. No cron trigger (account is at 5/5).
- Endpoints: GET /health, POST /register, POST /nickname, POST /me, POST /run/start {mode, sid?}, POST /run/submit {token, score, kinds, fps, device}, POST /visit (page-load / start beacon; no raw IP), GET /ranking?mode=mobile|pc&period=alltime|day[&id]
- Nickname system: same as house-ranking / stb-ranking (id+secret on register, 12 chars NFKC, duplicate → number suffix).
- Sanity: single-use token per run issued at START, submit only ≥55 s after the token, token valid 2 h, score cap mobile/pc 1,000,000 (anti-cheat only; score = total poured, including overflow). 1e6 cats would need ~3.2e6 physics steps/s for 60s, 40 runs/h/player, 120/h/IP, 10 registrations/h/IP.
- Backups: `neko_bench_players/scores/bests` were added (additively) to the `ranking-backup` Worker's table list (daily 00:40 JST).

## ⚠️ PRODUCTION DATA SAFETY
Never DELETE / DROP / TRUNCATE / bulk-UPDATE in the production DB. Never write test rows to production. Schema changes only as additive `CREATE ... IF NOT EXISTS` with `neko_bench_` names after checking row counts before/after. Only `neko_bench_tokens` rows may be deleted.
