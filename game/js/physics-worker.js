// ねこ瓶ベンチ — 物理専用 Web Worker。描画とは別スレッドで、Rapier の物理を固定 1/60 秒ステップで全力で回す。
// 処理制限なし: ステップ回数・注ぐ数・ねこの数に上限はない。数ミリ秒ごとに一瞬だけ手を離すのは
// 「バケツ位置などのメッセージを受け取るため」で、待ち時間は入れない（スロットルではない）。
import RAPIER from './vendor/rapier.mjs';
import { createSim, catKind, DT } from './physics-core.js?v=20261206201824';

const RUN_MS = 60000, CHUNK_MS = 6, SNAP_MS = 16;
let sim = null, mode = 'idle', initP = null; // idle | demo | run | settle
let runEnd = 0, autoPour = true, runKinds = new Uint8Array(1000), newKinds = [];
let bufPose = null, bufIds = null, haveBuf = true, lastSnap = 0, paceT = 0, demoT = 0;
let spsWin = 0, spsT = 0, sps = 0, poured = 0;
let seed = (Math.random() * 2 ** 32) >>> 0;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const onRunCat = (id) => { poured++; const k = catKind(id); if (!runKinds[k]) { runKinds[k] = 1; newKinds.push(k); } };

const mc = new MessageChannel();
mc.port1.onmessage = tick;
let ticking = false;
function kick() { if (!ticking) { ticking = true; mc.port2.postMessage(0); } }

function tick() {
  ticking = false;
  if (!sim) return;
  const t0 = performance.now();
  if (mode === 'run') {
    // 全力: 時間が来るまで「注ぐ→1ステップ」を休まず繰り返す
    const until = Math.min(t0 + CHUNK_MS, runEnd);
    let now = t0, k = 0;
    while (now < until) {
      if (autoPour) sim.pour(rnd, onRunCat);
      sim.step(); spsWin++;
      if ((++k & 3) === 0) sim.sync();
      now = performance.now();
    }
    sim.sync();
    if (now >= runEnd) {
      mode = 'settle'; paceT = now;
      snapshot(now, true);
      postMessage({ t: 'done', poured, kinds: runKinds.reduce((a, b) => a + b, 0), steps: sim.steps, sps });
    }
  } else if (mode === 'demo' || mode === 'settle') {
    // タイトル画面・結果画面は見た目用に実時間ペース（記録には関係なし）
    let n = Math.floor((t0 - paceT) / (DT * 1000));
    if (n > 4) { n = 4; paceT = t0; } else paceT += n * DT * 1000;
    for (let i = 0; i < n; i++) {
      if (mode === 'demo' && sim.count < 40 && t0 - demoT > 450) { demoT = t0; sim.dropOne(rnd); }
      sim.step(); spsWin++;
    }
    if (n) sim.sync();
  }
  const now = performance.now();
  if (now - spsT >= 1000) { sps = spsWin * 1000 / (now - spsT); spsWin = 0; spsT = now; }
  if (haveBuf && now - lastSnap >= SNAP_MS) snapshot(now, false);
  if (mode === 'run') kick(); else if (mode !== 'idle') setTimeout(kick, mode === 'demo' || mode === 'settle' ? 8 : 0);
}

function snapshot(now, force) {
  if (!haveBuf && !force) return;
  const n = sim.count;
  if (!bufPose || bufPose.length < n * 7) { let c = 1024; while (c < n) c *= 2; bufPose = new Float32Array(c * 7); bufIds = new Uint32Array(c); }
  bufPose.set(sim.pose().subarray(0, n * 7)); bufIds.set(sim.ids().subarray(0, n));
  const msg = { t: 'snap', n, pose: bufPose, ids: bufIds, poured, inside: sim.inside, steps: sim.steps, sps, mode, waterY: sim.waterY, swimN: sim.swimN, newKinds: newKinds.length ? newKinds : null };
  newKinds = [];
  postMessage(msg, [bufPose.buffer, bufIds.buffer]);
  bufPose = null; bufIds = null; haveBuf = false; lastSnap = now;
}

function reset(opt) {
  if (sim) { try { sim.free(); } catch (_) {} }
  sim = createSim(RAPIER, opt);
  poured = 0; runKinds = new Uint8Array(1000); newKinds = []; spsWin = 0; spsT = performance.now();
}

onmessage = async (e) => {
  const m = e.data;
  if (m.t === 'buf') { bufPose = m.pose; bufIds = m.ids; haveBuf = true; return; }
  if (m.t === 'bucket') { if (sim) { const b = sim.bucket; b.x = m.x; b.y = m.y; b.rot = m.rot; b.vel = m.vel; } return; }
  if (m.t === 'auto') { autoPour = !!m.on; return; }
  if (m.t === 'init') { let done; initP = new Promise((r) => (done = r)); await ready; reset(m.opt); done(); mode = m.demo ? 'demo' : 'idle'; paceT = performance.now(); kick(); postMessage({ t: 'ready' }); return; }
  if (m.t === 'start') { // 計測開始（60秒は Worker 自身の時計で測る）
    if (initP) await initP;
    if (!sim) return;
    sim.clear(); poured = 0; runKinds = new Uint8Array(1000); newKinds = []; autoPour = m.auto !== false;
    mode = 'run'; runEnd = performance.now() + RUN_MS; spsWin = 0; spsT = performance.now(); kick();
    return;
  }
  if (m.t === 'stop') { mode = m.demo ? 'demo' : 'settle'; paceT = performance.now(); kick(); return; }
};
const ready = RAPIER.init().then(() => postMessage({ t: 'loaded', version: RAPIER.version() }));
