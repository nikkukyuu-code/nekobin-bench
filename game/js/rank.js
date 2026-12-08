/**
 * 猫ベンチ — online ranking client.
 * ニックネームの仕組みは トリックハウスバトル / スペーストリックバトル と同じ:
 *   初回に /register で id+secret を発行（端末の localStorage に保存、-bak 複製あり）、ニックネームは最大12文字、
 *   重複時はサーバーが数字を付加して「重複していますので数字を付加しました」と表示。ランキング画面の入力欄＋「変更」で変更。
 * 新しい localStorage キーのみ使用（既存ゲームのキーは読み取りのみ＝初期ニックネームの候補）。
 */
const PROD_API = 'https://neko-bench-ranking.nikkukyuu.workers.dev';
const TEST_API = 'https://neko-bench-ranking-test.nikkukyuu.workers.dev';
export const RANK_API = (typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) ? TEST_API : PROD_API;

const K_ID = 'nekobin-rank-id', K_SECRET = 'nekobin-rank-secret', K_NICK = 'nekobin-rank-nickname', K_PENDING = 'nekobin-rank-pending-v2';
// Official ranking reset: drop unsent pre-release scores so they are not retried onto the empty board.
try { localStorage.removeItem('nekobin-rank-pending-v1'); localStorage.removeItem('nekobin-rank-pending-v1-bak'); } catch (_) {}
export const DEFAULT_NICK = '名無し';
export const DUP_MSG = '重複していますので数字を付加しました';
export const FAIL_MSG = '登録に失敗しました。今は混み合っているのですみませんが、しばらくしてからランキングを押して登録し直してください。';

function lsGet(k) { try { return localStorage.getItem(k) || localStorage.getItem(k + '-bak') || ''; } catch (_) { return ''; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); localStorage.setItem(k + '-bak', v); } catch (_) {} }
function otherGameNick() {
  // 同じサイトの他のゲームで使っているニックネームがあれば初期値にする（読み取りのみ）
  for (const k of ['househouse-rank-nickname', 'shootingOnline_nickname']) {
    try { const v = localStorage.getItem(k) || localStorage.getItem(k + '-bak') || localStorage.getItem(k + '_bak'); if (v && v !== DEFAULT_NICK) return v.slice(0, 12); } catch (_) {}
  }
  return '';
}
export function rankIdentity() { return { id: lsGet(K_ID), secret: lsGet(K_SECRET), nickname: lsGet(K_NICK) || otherGameNick() || DEFAULT_NICK }; }

async function api(path, { body, timeout = 7000 } = {}) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(RANK_API + path, { method: body ? 'POST' : 'GET', headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined, signal: ctl.signal, cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) return { ok: false, status: r.status, message: j.message || '通信エラー', error: j.error };
    return j;
  } catch (_) { return { ok: false, offline: true, message: 'ランキングサーバーに接続できません' }; }
  finally { clearTimeout(t); }
}

let registering = null;
export async function ensurePlayer() {
  const me = rankIdentity();
  if (me.id && me.secret) return { ok: true, ...me, adjusted: false };
  if (registering) return registering;
  registering = (async () => {
    const r = await api('/register', { body: { nickname: me.nickname } });
    if (!r.ok) return { ok: false, message: r.message || FAIL_MSG };
    lsSet(K_ID, r.id); lsSet(K_SECRET, r.secret); lsSet(K_NICK, r.nickname);
    return { ok: true, id: r.id, secret: r.secret, nickname: r.nickname, adjusted: !!r.adjusted };
  })();
  try { return await registering; } finally { registering = null; }
}
export async function setNickname(name) {
  const me = rankIdentity();
  if (!me.id || !me.secret) { lsSet(K_NICK, String(name || '').slice(0, 12) || DEFAULT_NICK); return ensurePlayer(); }
  const r = await api('/nickname', { body: { id: me.id, secret: me.secret, nickname: name } });
  if (r.ok) lsSet(K_NICK, r.nickname);
  return r;
}
export async function fetchMe() {
  const me = rankIdentity(); if (!me.id) return null;
  const r = await api('/me', { body: { id: me.id, secret: me.secret } });
  return r.ok ? r : null;
}
export async function startRun(mode) {
  try { if (window.__nkVisitStart) window.__nkVisitStart(mode); } catch (_) {}
  const en = await ensurePlayer(); if (!en.ok) return en;
  let sid = '';
  try { sid = localStorage.getItem('nekobin-visit-sid') || ''; } catch (_) {}
  return api('/run/start', { body: { id: en.id, secret: en.secret, mode, sid } });
}
function pending() { try { return JSON.parse(lsGet(K_PENDING) || '[]'); } catch (_) { return []; } }
function savePending(a) { lsSet(K_PENDING, JSON.stringify(a.slice(-5))); }
export async function submitRun(rec) {
  const me = rankIdentity();
  const r = await api('/run/submit', { body: { id: me.id, secret: me.secret, ...rec } });
  if (!r.ok && r.error !== 'device' && (r.offline || r.status >= 500 || r.status === 429)) { const p = pending(); p.push({ ...rec, t: Date.now() }); savePending(p); }
  return r;
}
export async function retryPending() {
  const p = pending().filter((x) => Date.now() - x.t < 1.9 * 3600e3); if (!p.length) { savePending([]); return 0; }
  const me = rankIdentity(); const left = []; let done = 0;
  for (const x of p) {
    const { t, ...rec } = x;
    const r = await api('/run/submit', { body: { id: me.id, secret: me.secret, ...rec } });
    if (r.ok) done++; else if (r.offline || r.status >= 500 || r.status === 429) left.push(x);
  }
  savePending(left); return done;
}
export function getRanking(mode, period) {
  const me = rankIdentity();
  return api(`/ranking?mode=${mode}&period=${period}${me.id ? '&id=' + encodeURIComponent(me.id) : ''}`);
}

/** 1行ぶんの詳細（1秒ごとの推移・ブースト最大）。一覧には含めず、行を開いたときだけ読む。 */
export function getDetail(mode, period, id) {
  return api(`/ranking/detail?mode=${mode}&period=${period}&id=${encodeURIComponent(id)}`);
}
