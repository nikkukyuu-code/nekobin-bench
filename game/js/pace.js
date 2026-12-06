// ねこ瓶ベンチ — 注ぐ速さのコントローラ。画面の描画FPS（約0.5秒でならした値）を見て、ねこを注ぐ速さ（匹/秒）を決める。
// 少しずつ速く（足し算）、30fpsに近づいたらすぐゆるめる（かけ算）。急に増やさないので、はじまりでも一気に重くならない。
// main.js（ゲーム）と、Node のテスト（疑似的な端末モデル）の両方から使う。
export const PACE_TARGET = 33, PACE_FLOOR = 30;
export const RATE_MIN = 0.25, RATE_MAX = 8.3, RATE_START = 3;
export const INT_MIN = 1000 / RATE_MAX, INT_MAX = 1000 / RATE_MIN, INT_START = 1000 / RATE_START;

export function createPace() {
  const c = { fpsSmooth: 60, fpsInst: 60, fpsLow: 60, fpsEma: 60, fpsMin: 99, rate: RATE_START, interval: INT_START, protect: false };
  c.reset = () => { c.fpsSmooth = 60; c.fpsInst = 60; c.fpsLow = 60; c.fpsMin = 99; c.rate = RATE_START; c.interval = INT_START; c.protect = false; };
  /**
   * dt: 描画の間隔（秒, 最大0.25に丸め）、rawDt: 丸める前の間隔、run: 計測中か、sinceStart: 計測開始からの秒、
   * sps: 泳ぎの計算が1秒に何ステップ進んでいるか、stepMs: 1ステップにかかるms
   */
  c.update = (dt, rawDt, run, sinceStart, sps, stepMs) => {
    const meas = rawDt > 0 ? rawDt : dt;
    c.fpsInst = meas > 0 ? 1 / meas : c.fpsInst;
    const a = 1 - Math.exp(-Math.max(dt, 1e-3) / 0.5);
    c.fpsSmooth += (c.fpsInst - c.fpsSmooth) * a;
    c.fpsEma += (c.fpsInst - c.fpsEma) * 0.05;
    if (!run) return c;
    c.fpsLow = Math.min(c.fpsInst, c.fpsLow + 25 * dt); // 直近でいちばん遅いフレーム（1秒ほどで戻る）
    if (sinceStart > 0.5 && rawDt < 1) c.fpsMin = Math.min(c.fpsMin, c.fpsInst, c.fpsSmooth);
    const behind = sps > 1 && sps < 52;
    const heavy = stepMs > 10;
    let r = c.rate;
    if (c.fpsSmooth >= 36 && c.fpsLow >= 27 && !behind && !heavy) { r += dt * 0.9; c.protect = false; }
    else if (c.fpsSmooth >= 32 && !behind && !heavy) { c.protect = false; }
    else if (c.fpsSmooth >= PACE_FLOOR) { r *= Math.exp(-dt * 0.5); c.protect = true; }
    else if (c.fpsSmooth >= 25) { r *= Math.exp(-dt * 1.4); c.protect = true; }
    else { r *= Math.exp(-dt * 3.2); c.protect = true; }
    if (behind || heavy) { r *= Math.exp(-dt * 1.2); c.protect = true; }
    c.rate = Math.min(RATE_MAX, Math.max(RATE_MIN, r));
    c.interval = 1000 / c.rate;
    return c;
  };
  return c;
}
