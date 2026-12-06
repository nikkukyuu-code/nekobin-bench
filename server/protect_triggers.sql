-- Installed on neko_bench_* tables (prod: inside stb-ranking D1; test: stb-ranking-test).
-- Additive only: CREATE TRIGGER IF NOT EXISTS. Tokens (throwaway) may be deleted; nothing else.
CREATE TRIGGER IF NOT EXISTS protect_neko_bench_players_delete BEFORE DELETE ON neko_bench_players BEGIN SELECT RAISE(ABORT, 'neko_bench_players are permanent: DELETE blocked'); END;
CREATE TRIGGER IF NOT EXISTS protect_neko_bench_players_update BEFORE UPDATE ON neko_bench_players WHEN NEW.id IS NOT OLD.id OR NEW.secret_hash IS NOT OLD.secret_hash OR NEW.created_at IS NOT OLD.created_at BEGIN SELECT RAISE(ABORT, 'neko_bench_players: only nickname may change'); END;
CREATE TRIGGER IF NOT EXISTS protect_neko_bench_scores_delete BEFORE DELETE ON neko_bench_scores BEGIN SELECT RAISE(ABORT, 'neko_bench_scores are permanent: DELETE blocked'); END;
CREATE TRIGGER IF NOT EXISTS protect_neko_bench_scores_update BEFORE UPDATE ON neko_bench_scores BEGIN SELECT RAISE(ABORT, 'neko_bench_scores are immutable: UPDATE blocked'); END;
CREATE TRIGGER IF NOT EXISTS protect_neko_bench_bests_delete BEFORE DELETE ON neko_bench_bests BEGIN SELECT RAISE(ABORT, 'neko_bench_bests are permanent: DELETE blocked'); END;
CREATE TRIGGER IF NOT EXISTS protect_neko_bench_bests_update BEFORE UPDATE ON neko_bench_bests WHEN NEW.player_id IS NOT OLD.player_id OR NEW.mode IS NOT OLD.mode OR NEW.score < OLD.score BEGIN SELECT RAISE(ABORT, 'neko_bench_bests may only improve (higher score)'); END;
CREATE TRIGGER IF NOT EXISTS protect_neko_bench_visits_delete BEFORE DELETE ON neko_bench_visits BEGIN SELECT RAISE(ABORT, 'neko_bench_visits are append-only: DELETE blocked'); END;
CREATE TRIGGER IF NOT EXISTS protect_neko_bench_visits_update BEFORE UPDATE ON neko_bench_visits BEGIN SELECT RAISE(ABORT, 'neko_bench_visits are append-only: UPDATE blocked'); END;
