// ねこ瓶ベンチ — 注ぐ速さのコントローラ。画面の描画FPS（約0.5秒でならした値）を見て、ねこを注ぐ速さ（匹/秒）を決める。
// はじまりは最速（約8.3匹/秒＝120ミリ秒に1匹）。30fpsを実際に切ったときだけゆるめ、余裕が戻ったらまた速くする。
// 長いフレーム（読み込みや切替のひと休み）は測らない。高リフレッシュ（120/144Hz）でも、間隔の秒数で正しく測る。
// main.js（ゲーム）と、Node のテスト（疑似フレーム）の両方から使う。
export const PACE_TARGET = 33, PACE_FLOOR = 30;
export const RATE_MIN = 0.25, RATE_MAX = 8.3, RATE_START = RATE_MAX;
export const INT_MIN = 1000 / RATE_MAX, INT_MAX = 1000 / RATE_MIN, INT_START = 1000 / RATE_START;
export const GRACE_SEC = 0.4;
/** この秒数以上の間隔はヒッチ／切替とみなして、速さの判断には使わない（5fpsより遅い連続フレームは別経路）。 */
export const FRAME_IGNORE = 0.2;

export function createPace() {
  const c = { fpsSmooth: 60, fpsInst: 60, fpsLow: 60, fpsEma: 60, fpsMin: 99, rate: RATE_START, interval: INT_START, protect: false, validN: 0 };
  c.reset = () => {
    c.fpsSmooth = 60; c.fpsInst = 60; c.fpsLow = 60; c.fpsEma = 60; c.fpsMin = 99;
    c.rate = RATE_START; c.interval = INT_START; c.protect = false; c.validN = 0;
  };
  /**
   * dt: 描画の間隔（秒, 最大0.25に丸め）、rawDt: 丸める前の間隔、run: 計測中か、sinceStart: 計測開始からの秒、
   * sps / stepMs は互換のため受け取るが、注ぐ速さは描画FPSだけで決める。
   */
  c.update = (dt, rawDt, run, sinceStart /* , sps, stepMs */) => {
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
    // 開始直後は測りが安定するまで最速のまま（切替の長いフレームで落とさない）
    if (sinceStart < GRACE_SEC || c.validN < 8) {
      c.rate = RATE_MAX; c.interval = INT_START; c.protect = false;
      return c;
    }
    let r = c.rate;
    if (c.fpsSmooth >= PACE_FLOOR) {
      if (r < RATE_MAX) r += dt * (c.fpsSmooth >= PACE_TARGET ? 4.0 : 1.2);
      c.protect = r < RATE_MAX * 0.95;
    } else if (c.fpsSmooth >= 25) {
      r *= Math.exp(-dt * 2.0); c.protect = true;
    } else {
      r *= Math.exp(-dt * 4.0); c.protect = true;
    }
    c.rate = Math.min(RATE_MAX, Math.max(RATE_MIN, r));
    c.interval = 1000 / c.rate;
    return c;
  };
  return c;
}
