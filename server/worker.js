// neko-bench-ranking — ねこ瓶ベンチ (3D cat-jar benchmark) online ranking. Cloudflare Worker + D1.
// Score = total cats poured in a 60 s run (including overflow / spilled). Higher is better. Separate boards for mobile / pc.
// Nickname system = same as house-ranking / stb-ranking (register → id+secret, /nickname, 12 chars, duplicate → number suffix).
// Tables are prefixed neko_bench_ so they can share the stb-ranking production D1 (D1 limit 10/10). No cron, no delete endpoints.
const ORIGINS = ['https://nikkukyuu-code.github.io'];
const LOCAL_RE = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const MODES = { mobile: { cap: 1000000000 }, pc: { cap: 1000000000 } }; // anti-cheat only (no gameplay cap). Score = total poured. Hard max per physics step = spout spots (mobile 7, PC 13; usually each refills every 2 steps). 1e9 cats in 60 s would need >1.2 million steps/s, far beyond any device.
const MIN_RUN_MS = 55000;            // token issued at START; run is 60 s
const MAX_TOKEN_AGE_MS = 2 * 3600e3;
const TOKENS_PER_HOUR_PLAYER = 40;
const TOKENS_PER_HOUR_IP = 120;
const REGISTER_PER_HOUR_IP = 10;
const TOP = 100;
const JST = 9 * 3600e3;
const T = { players: 'neko_bench_players', tokens: 'neko_bench_tokens', scores: 'neko_bench_scores', bests: 'neko_bench_bests' };

function cors(req) {
  const o = req.headers.get('Origin') || '';
  const ok = ORIGINS.includes(o) || LOCAL_RE.test(o);
  return { 'Access-Control-Allow-Origin': ok ? o : ORIGINS[0], 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
}
function json(req, data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors(req) } });
}
const err = (req, code, msg, status = 400) => json(req, { ok: false, error: code, message: msg }, status);
const p2 = (n) => String(n).padStart(2, '0');
function dayKey(ms) { const d = new Date(ms + JST); return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`; }
async function sha256(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
function randHex(n) { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map((x) => x.toString(16).padStart(2, '0')).join(''); }
function cleanNick(s) {
  let n = String(s == null ? '' : s).normalize('NFKC').replace(/[\u0000-\u001f\u007f<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim();
  n = [...n].slice(0, 12).join('');
  return n || '名無し';
}
function cleanDevice(s) {
  let n = String(s == null ? '' : s).normalize('NFKC').replace(/[\u0000-\u001f\u007f<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim();
  return [...n].slice(0, 60).join('') || '不明な端末';
}

// Classify the request as 'mobile' | 'pc' | null.
// null = uncertain (e.g. Macintosh UA that may be an iPad sending a desktop UA).
// When uncertain, do NOT reject — prefer not to block a real phone/tablet playing モバイル版.
function requestDeviceClass(req) {
  const ch = (req.headers.get('Sec-CH-UA-Mobile') || '').trim();
  const ua = req.headers.get('User-Agent') || '';
  if (/iPad/i.test(ua) || /iPhone|iPod/i.test(ua) || /Android/i.test(ua) || /Windows Phone|webOS|BlackBerry|Mobile/i.test(ua)) return 'mobile';
  if (ch === '?1') return 'mobile';
  if (ch === '?0') {
    // Desktop UA-CH, but Macintosh may still be iPadOS — leave uncertain.
    if (/Macintosh/i.test(ua)) return null;
    return 'pc';
  }
  if (/Windows NT|Win64|WOW64|CrOS|Linux x86_64|Linux i686/i.test(ua) && !/Android|iPhone|Mobile/i.test(ua)) return 'pc';
  if (/Macintosh/i.test(ua)) return null;
  return null;
}
function rejectModeMismatch(req, mode) {
  const dev = requestDeviceClass(req);
  if (!dev) return null;
  if (dev !== mode) {
    return err(req, 'device', 'この端末ではランキング登録されません（PCはPC版、スマホはモバイル版で登録できます）');
  }
  return null;
}

async function auth(env, id, secret) {
  if (typeof id !== 'string' || typeof secret !== 'string' || id.length > 64 || secret.length > 128) return null;
  const row = await env.DB.prepare(`SELECT id, nickname, secret_hash FROM ${T.players} WHERE id = ?`).bind(id).first();
  if (!row || row.secret_hash !== await sha256(secret)) return null;
  return row;
}
async function claimNick(env, base, writer) {
  for (let i = 1; i <= 500; i++) {
    let nick = base;
    if (i > 1) { const suf = String(i); nick = [...base].slice(0, 12 - suf.length).join('') + suf; }
    try { await writer(nick); return { nickname: nick, adjusted: i > 1 }; }
    catch (e) { if (!/UNIQUE/i.test(String(e && e.message))) throw e; }
  }
  throw new Error('nickname exhausted');
}
async function body(req) { try { return await req.json(); } catch (_) { return {}; } }
const intIn = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };

async function board(env, mode, period, now) {
  if (period === 'day') {
    const { results } = await env.DB.prepare(
      `SELECT s.player_id, p.nickname, s.score, s.kinds, s.fps, s.device, s.created_at AS at FROM ${T.scores} s JOIN ${T.players} p ON p.id = s.player_id
       WHERE s.mode = ?1 AND s.day = ?2 AND s.id = (SELECT s2.id FROM ${T.scores} s2 WHERE s2.player_id = s.player_id AND s2.mode = ?1 AND s2.day = ?2 ORDER BY s2.score DESC, s2.created_at ASC LIMIT 1)
       ORDER BY s.score DESC, s.created_at ASC LIMIT 500`).bind(mode, dayKey(now)).all();
    return results;
  }
  const { results } = await env.DB.prepare(
    `SELECT b.player_id, p.nickname, b.score, b.kinds, b.fps, b.device, b.at FROM ${T.bests} b JOIN ${T.players} p ON p.id = b.player_id
     WHERE b.mode = ?1 ORDER BY b.score DESC, b.at ASC LIMIT 1000`).bind(mode).all();
  return results;
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
    const url = new URL(req.url), path = url.pathname.replace(/\/+$/, '') || '/';
    const ip = req.headers.get('CF-Connecting-IP') || '0';
    const now = Date.now();
    try {
      if (path === '/' || path === '/health') return json(req, { ok: true, service: 'neko-bench-ranking', now });

      if (path === '/register' && req.method === 'POST') {
        const b = await body(req);
        const c = await env.DB.prepare(`SELECT COUNT(*) c FROM ${T.players} WHERE ip = ? AND created_at > ?`).bind(ip, now - 3600e3).first();
        if (c.c >= REGISTER_PER_HOUR_IP) return err(req, 'rate', '登録が多すぎます。しばらく待ってください', 429);
        const id = 'n' + randHex(12), secret = randHex(24), h = await sha256(secret);
        const r = await claimNick(env, cleanNick(b.nickname), (n) =>
          env.DB.prepare(`INSERT INTO ${T.players} (id, secret_hash, nickname, ip, created_at) VALUES (?,?,?,?,?)`).bind(id, h, n, ip, now).run());
        return json(req, { ok: true, id, secret, ...r });
      }
      if (path === '/nickname' && req.method === 'POST') {
        const b = await body(req);
        const p = await auth(env, b.id, b.secret); if (!p) return err(req, 'auth', '認証に失敗しました', 401);
        const want = cleanNick(b.nickname);
        if (want === p.nickname) return json(req, { ok: true, nickname: want, adjusted: false });
        return json(req, { ok: true, ...await claimNick(env, want, (n) => env.DB.prepare(`UPDATE ${T.players} SET nickname = ? WHERE id = ?`).bind(n, p.id).run()) });
      }
      if (path === '/me' && req.method === 'POST') {
        const b = await body(req);
        const p = await auth(env, b.id, b.secret); if (!p) return err(req, 'auth', '認証に失敗しました', 401);
        const { results } = await env.DB.prepare(`SELECT mode, score FROM ${T.bests} WHERE player_id = ?`).bind(p.id).all();
        return json(req, { ok: true, id: p.id, nickname: p.nickname, bests: Object.fromEntries(results.map((r) => [r.mode, r.score])) });
      }
      if (path === '/run/start' && req.method === 'POST') {
        const b = await body(req);
        if (!MODES[b.mode]) return err(req, 'mode', 'モードが不正です');
        const blocked = rejectModeMismatch(req, b.mode); if (blocked) return blocked;
        const p = await auth(env, b.id, b.secret); if (!p) return err(req, 'auth', '認証に失敗しました', 401);
        const cp = await env.DB.prepare(`SELECT COUNT(*) c FROM ${T.tokens} WHERE player_id = ? AND issued_at > ?`).bind(p.id, now - 3600e3).first();
        const ci = await env.DB.prepare(`SELECT COUNT(*) c FROM ${T.tokens} WHERE ip = ? AND issued_at > ?`).bind(ip, now - 3600e3).first();
        if (cp.c >= TOKENS_PER_HOUR_PLAYER || ci.c >= TOKENS_PER_HOUR_IP) return err(req, 'rate', 'プレイ回数が多すぎます。少し休んでからどうぞ', 429);
        const token = randHex(16);
        await env.DB.prepare(`INSERT INTO ${T.tokens} (token, player_id, mode, ip, issued_at) VALUES (?,?,?,?,?)`).bind(token, p.id, b.mode, ip, now).run();
        return json(req, { ok: true, token });
      }
      if (path === '/run/submit' && req.method === 'POST') {
        const b = await body(req);
        const p = await auth(env, b.id, b.secret); if (!p) return err(req, 'auth', '認証に失敗しました', 401);
        if (typeof b.token !== 'string' || b.token.length > 64) return err(req, 'token', 'トークンが不正です');
        const t = await env.DB.prepare(`SELECT * FROM ${T.tokens} WHERE token = ?`).bind(b.token).first();
        if (!t || t.player_id !== p.id) return err(req, 'token', 'トークンが不正です');
        const blocked = rejectModeMismatch(req, t.mode); if (blocked) return blocked;
        if (t.used_at) return err(req, 'used', 'この記録は登録済みです', 409);
        const age = now - t.issued_at;
        if (age < MIN_RUN_MS) return err(req, 'early', '記録が早すぎます');
        if (age > MAX_TOKEN_AGE_MS) return err(req, 'late', '時間切れです');
        const mode = t.mode, cap = MODES[mode].cap;
        const score = intIn(b.score, 0, cap), kinds = intIn(b.kinds, 0, 1000), fps = intIn(b.fps, 0, 1000);
        if (score == null || kinds == null || fps == null) return err(req, 'range', '記録が範囲外です');
        const device = cleanDevice(b.device);
        const mark = await env.DB.prepare(`UPDATE ${T.tokens} SET used_at = ? WHERE token = ? AND used_at IS NULL`).bind(now, t.token).run();
        if (!mark.meta || !mark.meta.changes) return err(req, 'used', 'この記録は登録済みです', 409);
        const stmts = [env.DB.prepare(`INSERT INTO ${T.scores} (player_id, mode, score, kinds, fps, device, token, created_at, day) VALUES (?,?,?,?,?,?,?,?,?)`)
          .bind(p.id, mode, score, kinds, fps, device, t.token, now, dayKey(now))];
        const prev = await env.DB.prepare(`SELECT score FROM ${T.bests} WHERE player_id = ? AND mode = ?`).bind(p.id, mode).first();
        let best = false;
        if (!prev) { best = true; stmts.push(env.DB.prepare(`INSERT INTO ${T.bests} (player_id, mode, score, kinds, fps, device, at) VALUES (?,?,?,?,?,?,?)`).bind(p.id, mode, score, kinds, fps, device, now)); }
        else if (score > prev.score) { best = true; stmts.push(env.DB.prepare(`UPDATE ${T.bests} SET score = ?, kinds = ?, fps = ?, device = ?, at = ? WHERE player_id = ? AND mode = ? AND score < ?`).bind(score, kinds, fps, device, now, p.id, mode, score)); }
        await env.DB.batch(stmts);
        const rows = await board(env, mode, 'alltime', now);
        const rank = rows.findIndex((r) => r.player_id === p.id) + 1;
        return json(req, { ok: true, mode, score, best, rank: rank || null, total: rows.length });
      }
      if (path === '/ranking' && req.method === 'GET') {
        const mode = url.searchParams.get('mode');
        if (!MODES[mode]) return err(req, 'mode', 'モードが不正です');
        const period = url.searchParams.get('period') === 'day' ? 'day' : 'alltime';
        const rows = await board(env, mode, period, now);
        const map = (r, i) => ({ rank: i + 1, id: r.player_id, nickname: r.nickname, score: r.score, kinds: r.kinds, fps: r.fps, device: r.device, at: r.at });
        const top = rows.slice(0, TOP).map(map);
        const me = url.searchParams.get('id');
        let mine = null;
        if (me) { const i = rows.findIndex((r) => r.player_id === me); if (i >= 0) mine = map(rows[i], i); }
        return json(req, { ok: true, mode, period, day: dayKey(now), total: rows.length, top, me: mine });
      }
      return err(req, 'notfound', 'not found', 404);
    } catch (e) {
      return err(req, 'server', 'サーバーエラー', 500);
    }
  },
};
