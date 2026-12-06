// ねこ瓶ベンチ — 注ぐ速さのコントローラ。描画FPS（約0.5秒でならした値）で、出す速さ（匹/秒）と画面上のねこの上限を決める。
// 最速は約25匹/秒（40ミリ秒に1匹）。30fpsを切らないよう、余裕（目安 40〜45fps）がなくなったら先にゆるめる。
// 長いフレームは測らない。高リフレッシュでも間隔の秒数で正しく測る。
export const PACE_TARGET = 45, PACE_HEADROOM = 40, PACE_FLOOR = 30;
export const RATE_MIN = 0.25, RATE_MAX = 25, RATE_START = RATE_MAX;
export const INT_MIN = 1000 / RATE_MAX, INT_MAX = 1000 / RATE_MIN, INT_START = 1000 / RATE_START;
export const GRACE_SEC = 0.25;
export const FRAME_IGNORE = 0.2;
export const LIVE_MIN = 70, LIVE_MAX = 220, LIVE_START = 180;

export function createPace() {
  const c = {
    fpsSmooth: 60, fpsInst: 60, fpsLow: 60, fpsEma: 60, fpsMin: 99,
    rate: RATE_START, interval: INT_START, protect: false, validN: 0,
    liveCap: LIVE_START,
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
    if ((sinceStart < GRACE_SEC || c.validN < 6) && !(valid && c.fpsInst < 26 && sinceStart > 0.12)) {
      c.rate = RATE_MAX; c.interval = INT_START; c.protect = false;
      return c;
    }
    let r = c.rate, cap = c.liveCap;
    const fps = c.fpsSmooth, low = c.fpsLow;
    if (fps >= PACE_TARGET && low >= PACE_HEADROOM) {
      if (r < RATE_MAX) r += dt * 8.0;
      cap += dt * 24;
      c.protect = r < RATE_MAX * 0.95;
    } else if (fps >= PACE_HEADROOM) {
      // 40〜45: 余裕が薄いので増やさず、必要なら少しだけ落とす
      if (fps < 43 && r > RATE_MAX * 0.6) r -= dt * 4.0;
      c.protect = true;
    } else if (fps >= PACE_FLOOR) {
      r *= Math.exp(-dt * 2.4);
      cap -= dt * 50;
      c.protect = true;
    } else if (fps >= 25) {
      r *= Math.exp(-dt * 3.2);
      cap -= dt * 80;
      c.protect = true;
    } else {
      r *= Math.exp(-dt * 5.0);
      cap -= dt * 120;
      c.protect = true;
    }
    c.rate = Math.min(RATE_MAX, Math.max(RATE_MIN, r));
    c.interval = 1000 / c.rate;
    c.liveCap = Math.max(LIVE_MIN, Math.min(LIVE_MAX, cap));
    return c;
  };
  return c;
}
