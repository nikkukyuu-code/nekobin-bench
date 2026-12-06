// ねこ瓶ベンチ — 物理専用 Web Worker。描画とは別スレッドで、Rapier の物理を固定 1/60 秒ステップで回す。
// ねこは注ぎ口から一匹ずつ出す。注ぐ間隔はメインスレッドが測った描画FPSに合わせて送ってくる。
// 物理が実時間に遅れそうなときはこちらでも間隔を少し広げる（動きがスローモーションにならないように）。
import RAPIER from './vendor/rapier.mjs';
import { createSim, catKind, DT } from './physics-core.js?v=20261206220029';

const RUN_MS = 60000, CHUNK_MS = 6, SNAP_MS = 16;
let sim = null, mode = 'idle', initP = null; // idle | demo | run | settle
let runEnd = 0, autoPour = true, runKinds = new Uint8Array(1000), newKinds = [];
let bufPose = null, bufIds = null, haveBuf = true, lastSnap = 0, paceT = 0, demoT = 0;
let spsWin = 0, spsT = 0, sps = 0, poured = 0;
let pourInterval = 10, pourNext = 0, stepMsEma = 4;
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
    // 実時間ペースでステップする（以前の「回せるだけ全力」だと泳ぎが瞬間で終わり、描画が止まる）。
    let n = Math.floor((t0 - paceT) / (DT * 1000));
    if (n > 5) { n = 5; paceT = t0; } // 遅れをまとめすぎない。スローモーション気味なら注ぎ側がゆるめる
    else if (n > 0) paceT += n * DT * 1000;
    for (let i = 0; i < n; i++) {
      const nowS = performance.now();
      if (autoPour) {
        let along = 0, spawned = 0;
        const spacing = 0.55;
        const maxThis = stepMsEma > 16 ? 2 : stepMsEma > 12 ? 4 : 24;
        while (pourNext <= nowS && spawned < maxThis) {
          if (!sim.pourOne(rnd, onRunCat, along)) { pourNext = nowS + pourInterval; break; }
          along += spacing;
          pourNext += pourInterval;
          spawned++;
        }
        if (pourNext < nowS - pourInterval * 2) pourNext = nowS;
      }
      const s0 = performance.now();
      sim.step(); spsWin++;
      stepMsEma += (performance.now() - s0 - stepMsEma) * 0.15;
    }
    if (n) sim.sync();
    if (t0 >= runEnd) {
      mode = 'settle'; paceT = performance.now();
      snapshot(performance.now(), true);
      postMessage({ t: 'done', poured, kinds: runKinds.reduce((a, b) => a + b, 0), steps: sim.steps, sps });
    }
  } else if (mode === 'demo' || mode === 'settle') {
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
  if (mode === 'run') setTimeout(kick, 4); else if (mode !== 'idle') setTimeout(kick, mode === 'demo' || mode === 'settle' ? 8 : 0);
}

function snapshot(now, force) {
  if (!haveBuf && !force) return;
  const total = sim.count;
  const park = sim.takeParked();
  // 動いているねこだけ送る。止まったねこは park で一度だけ渡し、描画側が静的メッシュに載せる。
  let need = 0;
  for (let i = 0; i < total; i++) if (!sim.isFrozen(i)) need++;
  if (!bufPose || bufPose.length < need * 7) { let c = 1024; while (c < Math.max(need, 1)) c *= 2; bufPose = new Float32Array(c * 7); bufIds = new Uint32Array(c); }
  const poseAll = sim.pose(), idsAll = sim.ids();
  let a = 0;
  for (let i = 0; i < total; i++) {
    if (sim.isFrozen(i)) continue;
    const o = i * 7, d = a * 7;
    bufPose[d] = poseAll[o]; bufPose[d + 1] = poseAll[o + 1]; bufPose[d + 2] = poseAll[o + 2];
    bufPose[d + 3] = poseAll[o + 3]; bufPose[d + 4] = poseAll[o + 4]; bufPose[d + 5] = poseAll[o + 5]; bufPose[d + 6] = poseAll[o + 6];
    bufIds[a] = idsAll[i];
    a++;
  }
  const msg = {
    t: 'snap', n: a, live: total, pose: bufPose, ids: bufIds, poured, inside: sim.inside,
    steps: sim.steps, sps, mode, waterY: sim.waterY, swimN: sim.swimN,
    newKinds: newKinds.length ? newKinds : null,
    parkN: park.n, parkPose: park.pose, parkIds: park.ids,
    frozen: sim.frozen, stepMs: stepMsEma, interval: pourInterval,
  };
  newKinds = [];
  const xfer = [bufPose.buffer, bufIds.buffer];
  if (park.pose) xfer.push(park.pose.buffer, park.ids.buffer);
  postMessage(msg, xfer);
  bufPose = null; bufIds = null; haveBuf = false; lastSnap = now;
}

function reset(opt) {
  if (sim) { try { sim.free(); } catch (_) {} }
  sim = createSim(RAPIER, opt);
  poured = 0; runKinds = new Uint8Array(1000); newKinds = []; spsWin = 0; spsT = performance.now();
  pourInterval = 10; pourNext = 0; stepMsEma = 4;
}

onmessage = async (e) => {
  const m = e.data;
  if (m.t === 'buf') { bufPose = m.pose; bufIds = m.ids; haveBuf = true; return; }
  if (m.t === 'bucket') { if (sim) { const b = sim.bucket; b.x = m.x; b.y = m.y; b.rot = m.rot; b.vel = m.vel; } return; }
  if (m.t === 'auto') { autoPour = !!m.on; return; }
  if (m.t === 'pace') {
    if (Number.isFinite(m.interval) && m.interval > 0) pourInterval = m.interval;
    return;
  }
  if (m.t === 'init') { let done; initP = new Promise((r) => (done = r)); await ready; reset(m.opt); done(); mode = m.demo ? 'demo' : 'idle'; paceT = performance.now(); kick(); postMessage({ t: 'ready' }); return; }
  if (m.t === 'start') { // 計測開始（60秒は Worker 自身の時計で測る）
    if (initP) await initP;
    if (!sim) return;
    sim.clear(); poured = 0; runKinds = new Uint8Array(1000); newKinds = []; autoPour = m.auto !== false;
    if (Number.isFinite(m.interval) && m.interval > 0) pourInterval = m.interval;
    mode = 'run'; runEnd = performance.now() + RUN_MS; spsWin = 0; spsT = performance.now();
    paceT = performance.now(); pourNext = paceT; stepMsEma = 4; kick();
    return;
  }
  if (m.t === 'stop') { mode = m.demo ? 'demo' : 'settle'; paceT = performance.now(); kick(); return; }
};
const ready = RAPIER.init().then(() => postMessage({ t: 'loaded', version: RAPIER.version() }));
