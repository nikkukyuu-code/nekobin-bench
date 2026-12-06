// ねこ瓶ベンチ — 注ぐ速さのコントローラ。描画FPS（約0.5秒でならした値）で、出す速さ（匹/秒）と画面上のねこの上限を決める。
// 最速は約75匹/秒（約13ミリ秒に1匹）。20fpsを切る直前（目安 24〜26fps）までは最速のまま。切らないよう先にゆるめる。
// 描画ループ自体は制限しない。長いフレームは測らない。
export const PACE_TARGET = 26, PACE_HEADROOM = 24, PACE_FLOOR = 20;
export const RATE_MIN = 0.25, RATE_MAX = 75, RATE_START = RATE_MAX;
export const INT_MIN = 1000 / RATE_MAX, INT_MAX = 1000 / RATE_MIN, INT_START = 1000 / RATE_START;
export const GRACE_SEC = 0.25;
export const FRAME_IGNORE = 0.2;
export const LIVE_MIN = 210, LIVE_MAX = 660, LIVE_START = 540;

export function createPace() {
  const c = {
    fpsSmooth: 60, fpsInst: 60, fpsLow: 60, fpsEma: 60, fpsMin: 99,
    rate: RATE_START, interval: INT_START, protect: false, validN: 0,
    liveCap: LIVE_START,
    refresh: 60, target: PACE_TARGET, headroom: PACE_HEADROOM, floor: PACE_FLOOR,
  };
  c.setRefresh = (hz) => {
    // 注ぎのしきい値は常に 26/24/20。リフレッシュは診断表示用に覚えるだけ。
    c.refresh = Math.max(30, Math.min(240, Number(hz) || 60));
  };
  c.reset = () => {
    c.fpsSmooth = 60; c.fpsInst = 60; c.fpsLow = 60; c.fpsEma = 60; c.fpsMin = 99;
    c.rate = RATE_START; c.interval = INT_START; c.protect = false; c.validN = 0;
    c.liveCap = LIVE_START;
  };
  c.update = (dt, rawDt, run, sinceStart) => {
    const meas = rawDt > 0 ? rawDt : dt;
    const valid = meas >= 0.002 && meas < FRAME_IGNORE;
    if (valid) {
      c.fpsInst = 1 / meas;
      const a = 1 - Math.exp(-Math.max(dt, 1e-3) / 0.5);
      c.fpsSmooth += (c.fpsInst - c.fpsSmooth) * a;
      c.fpsEma += (c.fpsInst - c.fpsEma) * 0.05;
      c.validN++;
    }
    if (!run) return c;
    if (valid) {
      c.fpsLow = Math.min(c.fpsInst, c.fpsLow + 25 * dt);
      if (sinceStart > 0.5) c.fpsMin = Math.min(c.fpsMin, c.fpsInst, c.fpsSmooth);
    }
    // 開始直後は測りが安定するまで最速。ただし極端に遅いときだけはすぐ守る
    if ((sinceStart < GRACE_SEC || c.validN < 6) && !(valid && c.fpsInst < 18 && sinceStart > 0.12)) {
      c.rate = RATE_MAX; c.interval = INT_START; c.protect = false;
      return c;
    }
    let r = c.rate, cap = c.liveCap;
    const fps = c.fpsSmooth, low = c.fpsLow;
    if (fps >= PACE_TARGET && low >= PACE_TARGET) {
      // 26fps以上: 最速を維持（または戻す）。描画を30〜45に落とすための調整はしない。
      if (r < RATE_MAX) r += dt * 10.0;
      cap += dt * 90;
      c.protect = r < RATE_MAX * 0.95;
    } else if (fps >= PACE_HEADROOM) {
      // 24〜26: 20fpsを切る手前の予測。少しだけゆるめる
      if (r > RATE_MAX * 0.6) r -= dt * 4.0;
      c.protect = true;
    } else if (fps >= PACE_FLOOR) {
      // 20〜24: さらにゆるめ、画面上の匹数も減らす
      r *= Math.exp(-dt * 2.8);
      cap -= dt * 180;
      c.protect = true;
    } else if (fps >= 16) {
      r *= Math.exp(-dt * 3.6);
      cap -= dt * 270;
      c.protect = true;
    } else {
      r *= Math.exp(-dt * 5.0);
      cap -= dt * 390;
      c.protect = true;
    }
    c.rate = Math.min(RATE_MAX, Math.max(RATE_MIN, r));
    c.interval = 1000 / c.rate;
    c.liveCap = Math.max(LIVE_MIN, Math.min(LIVE_MAX, cap));
    return c;
  };
  return c;
}
