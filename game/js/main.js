// ねこ瓶ベンチ — 3D ねこ注ぎベンチマーク (three.js 描画 + Rapier 物理を Web Worker で全力実行)
import * as THREE from './vendor/three.module.min.js';
import { catKind, catFace, catMotion, catPhase, catScale, BUCKET_UP, OPEN_R, OPEN_Y, worldDims, oceanSurface } from './physics-core.js?v=20261206220029';
import { buildUnderwater } from './underwater.js?v=20261206220029';
import { BUILD_TIME } from './version.js?v=20261206220029';
import { kindInfo, makeFaceAtlas, makeCatGeometry, makeCatMaterial, FACES, MOTIONS, POSES, catPose } from './cats.js?v=20261206220029';
import * as fx from './fx.js?v=20261206220029';
import { detectDevice, isMobileLike } from './device.js?v=20261206220029';
import * as rank from './rank.js?v=20261206220029';

const $ = (id) => document.getElementById(id);
const RUN_SEC = 60;
// ・ねこは注ぎ口から一匹ずつ、高速に連続して出す。注ぐ間隔は画面の描画FPS（約0.5秒で平滑）で調整する。
// ・30fps を切らないように、余裕があれば速くし、近づいたらゆるめる。速い端末ほどたくさん注げる（固定の上限なし）。
// ・物理（Rapier WASM）は別スレッドの Web Worker で、固定 1/60 秒ステップ。計算が実時間に遅れたら注ぎもゆるめる。
// ・止まったねこは静的な低ポリメッシュに移して描画負荷を抑える（消さない）。
// ・スコア＝60秒（実時間）で注いだ総数（水底の山からころがり落ちて深く沈んだねこも全部カウント）。
// ・魚は出さない。水槽や充填％はない。ねこは元気に泳いでから水底に積もる。
const MODES = {
  mobile: { key: 'mobile', label: 'モバイル版', sub: 'ミニねこ・スマホ最適化', r: 0.3, dpr: 2 },
  pc: { key: 'pc', label: 'PC版', sub: '超ミニねこ', r: 0.22, dpr: 1.5 },
};
const MILESTONES = [100, 500, 1000, 2000, 3000, 5000, 10000, 20000, 30000, 50000, 75000, 100000, 150000, 200000, 300000, 500000, 1000000, 2000000, 5000000, 10000000];

/* ---------- local save (new keys only, each with -bak) ---------- */
function lsGet(k) { try { return localStorage.getItem(k) || localStorage.getItem(k + '-bak') || ''; } catch (_) { return ''; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); localStorage.setItem(k + '-bak', v); } catch (_) {} }
const K_BEST = 'nekobin-best-v1', K_DEX = 'nekobin-dex-v1', K_SOUND = 'nekobin-sound', K_MODE = 'nekobin-mode';
let bests = (() => { try { return JSON.parse(lsGet(K_BEST) || '{}'); } catch (_) { return {}; } })();
function setBest(mode, v) { if (v > (bests[mode] || 0)) { bests[mode] = v; lsSet(K_BEST, JSON.stringify(bests)); } }
const dex = new Uint8Array(1000);
(() => { const s = lsGet(K_DEX); if (s) { try { const b = atob(s); for (let i = 0; i < 1000; i++) dex[i] = (b.charCodeAt(i >> 3) >> (i & 7)) & 1; } catch (_) {} } })();
let dexCount = dex.reduce((a, b) => a + b, 0), dexDirty = false;
function saveDex() { if (!dexDirty) return; const bytes = new Uint8Array(125); for (let i = 0; i < 1000; i++) if (dex[i]) bytes[i >> 3] |= 1 << (i & 7); lsSet(K_DEX, btoa(String.fromCharCode(...bytes))); dexDirty = false; }

/* ---------- version label ---------- */
const fmt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
$('ver').textContent = 'β版 ' + fmt.format(new Date(BUILD_TIME)).replace('T', ' ') + (Date.now() - BUILD_TIME < 5 * 60e3 ? ' 最新' : '');

/* ---------- three.js ---------- */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setClearColor(0x0a3d5c, 1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
scene.add(new THREE.HemisphereLight(0x9fe8ff, 0x0a3a58, 1.15));
const sun = new THREE.DirectionalLight(0xd8f4ff, 1.25); sun.position.set(3, 18, 6);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 3.5; sun.shadow.bias = -0.0007;
{ const sc = sun.shadow.camera; sc.near = 1; sc.far = 48; sc.left = sc.bottom = -14; sc.right = sc.top = 14; }
scene.add(sun);
const fillL = new THREE.DirectionalLight(0x66c8e8, 0.35); fillL.position.set(-6, 7, -3); scene.add(fillL);
const rimL = new THREE.DirectionalLight(0x8fd4ff, 0.3); rimL.position.set(-3, 8, -8); scene.add(rimL);
(function makeEnv() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#e8fbff'); gr.addColorStop(0.35, '#7ec8e8'); gr.addColorStop(0.7, '#1a6a96'); gr.addColorStop(1, '#07304a');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c); tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(tex).texture; tex.dispose(); pm.dispose();
})();
const faceTex = makeFaceAtlas();
const catGeoHi = makeCatGeometry('hi'), catGeoLo = makeCatGeometry('lo');
const catMat = makeCatMaterial(faceTex);
const HI_MAX = 700; // 近い・少ないねこは高ポリ。多いときは遠いねこだけ低ポリ（注ぐ数は制限しない）

/* ---------- world (rebuilt per mode) ---------- */
let M = { ...MODES.mobile, ...worldDims(0.45) }, aq = null, sceneRoot, catsHi = null, catsLo = null, bucket, instCap = 0, slotId = new Uint32Array(0);
let snapSwim = 0, waterY = 0, lastSplashId = 0;
let attrHi = null, attrLo = null, lodD2 = new Float32Array(0), lodIx = new Uint32Array(0);
let catsPark = null, attrPark = null, parkCap = 0, parkN = 0, parkDirty = false, parkMat = null;
let catGeoPark = null;
function buildWorld(mode, demo = false) {
  const asp = innerWidth / Math.max(1, innerHeight);
  M = { ...MODES[mode], ...worldDims(asp, mode === 'pc') };
  if (sceneRoot) { scene.remove(sceneRoot); sceneRoot.traverse((o) => { if (o.geometry && o.geometry !== catGeoHi && o.geometry !== catGeoLo) o.geometry.dispose(); }); }
  sceneRoot = new THREE.Group(); scene.add(sceneRoot);
  const { hx, hz, H } = M;
  { const sc = sun.shadow.camera, e = hx + 5; sc.left = sc.bottom = -e; sc.right = sc.top = e; sc.far = 60; sc.updateProjectionMatrix(); }
  // 画面全体が海の中（砂・岩・海藻・光の筋・泡・水面のゆらぎ）。水槽も囲いもない。物理は広い水底＋岩の球。
  scene.background = new THREE.Color(0x15688a);
  scene.fog = new THREE.FogExp2(0x15688a, 0.016);
  aq = buildUnderwater(sceneRoot, { hx, hz, H, r: M.r });
  waterY = oceanSurface(H);
  // cat-ear bucket（ねこだけを注ぐ。底の注ぎ口・傾き・左右操作はそのまま）
  bucket = new THREE.Group();
  const bm = new THREE.MeshStandardMaterial({ color: 0xff9a3c, roughness: 0.42, metalness: 0.08, side: THREE.DoubleSide });
  // 底が大きく開いたねこみみバケツ。注ぎ口（半径 OPEN_R）からねこが一匹ずつ真下(バケツの下向き)に出る。
  const prof = [[1.32, 0.5], [1.2, 0.1], [1.08, -0.42], [OPEN_R, OPEN_Y]].map(([x, y]) => new THREE.Vector2(x, y));
  const pail = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), bm); pail.castShadow = true; bucket.add(pail);
  const innerWall = new THREE.Mesh(new THREE.LatheGeometry(prof.map((v) => new THREE.Vector2(v.x * 0.97, v.y)), 64), new THREE.MeshStandardMaterial({ color: 0x8a4a1c, roughness: 0.7, side: THREE.BackSide })); bucket.add(innerWall);
  const brim = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.08, 12, 48), new THREE.MeshStandardMaterial({ color: 0xffc27a, roughness: 0.35, metalness: 0.08 })); brim.rotation.x = Math.PI / 2; brim.position.y = 0.5; brim.castShadow = true; bucket.add(brim);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(OPEN_R, 0.07, 10, 40), new THREE.MeshStandardMaterial({ color: 0xffc0cb, roughness: 0.35 })); lip.rotation.x = Math.PI / 2; lip.position.y = OPEN_Y; bucket.add(lip);
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.62, 14), bm); ear.position.set(s * 0.86, 0.8, -0.1); ear.rotation.z = -s * 0.35; ear.castShadow = true; bucket.add(ear); const inner = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.36, 12), new THREE.MeshStandardMaterial({ color: 0xffc0cb, roughness: 0.5 })); inner.position.set(s * 0.86, 0.75, 0.06); inner.rotation.z = -s * 0.35; bucket.add(inner); }
  const fc = document.createElement('canvas'); fc.width = 128; fc.height = 64; const fg = fc.getContext('2d'); fg.strokeStyle = '#5a3116'; fg.lineWidth = 6; fg.lineCap = 'round';
  fg.beginPath(); fg.arc(36, 28, 10, Math.PI * 1.1, Math.PI * 1.9); fg.stroke(); fg.beginPath(); fg.arc(92, 28, 10, Math.PI * 1.1, Math.PI * 1.9); fg.stroke(); fg.beginPath(); fg.arc(56, 40, 8, 0.2, Math.PI - 0.2); fg.arc(72, 40, 8, 0.2, Math.PI - 0.2); fg.stroke();
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), new THREE.MeshBasicMaterial({ map: ft, transparent: true })); face.position.set(0, 0.12, 1.19); face.rotation.x = -0.1; bucket.add(face);
  bucket.position.set(0, H + BUCKET_UP, 0); sceneRoot.add(bucket);
  // cats（インスタンス数は必要に応じて倍々で増やす。上限なし。近いねこは高ポリ）
  if (catsHi) { catsHi.dispose(); catsHi = null; } if (catsLo) { catsLo.dispose(); catsLo = null; }
  if (catsPark) { catsPark.dispose(); catsPark = null; } attrPark = null; parkCap = 0; parkN = 0; parkDirty = true;
  instCap = 0; ensureCap(4096);
  // 物理（Worker）をこのモードで作り直す
  postW({ t: 'init', opt: { r: M.r, hx, hz, H }, demo });
  snapN = 0; resize();
}
function makeInst(geo, c, attrs) {
  const mesh = new THREE.InstancedMesh(geo, catMat, c);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = 0; mesh.frustumCulled = false;
  geo.setAttribute('aCol1', attrs.col1); geo.setAttribute('aCol2', attrs.col2); geo.setAttribute('aCol3', attrs.col3);
  geo.setAttribute('aParams', attrs.params); geo.setAttribute('aShape', attrs.shape); geo.setAttribute('aPose', attrs.pose);
  return mesh;
}
function makeAttrs(c) {
  const mk = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(c * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
  return { col1: mk(3), col2: mk(3), col3: mk(3), params: mk(4), shape: mk(4), pose: mk(1) };
}
function ensureCap(n) {
  if (n <= instCap) return true;
  let c = Math.max(4096, instCap); while (c < n) c *= 2;
  try {
    const aH = makeAttrs(c), aL = makeAttrs(c);
    if (catsHi) { sceneRoot.remove(catsHi); catsHi.dispose(); }
    if (catsLo) { sceneRoot.remove(catsLo); catsLo.dispose(); }
    catsHi = makeInst(catGeoHi, c, aH); catsLo = makeInst(catGeoLo, c, aL);
    attrHi = aH; attrLo = aL;
    sceneRoot.add(catsHi); sceneRoot.add(catsLo);
    instCap = c; slotId = new Uint32Array(c);
    if (lodD2.length < c) { lodD2 = new Float32Array(c); lodIx = new Uint32Array(c); }
    return true;
  } catch (e) { console.warn('instance buffer grow failed; drawing', instCap, e); return false; }
}
function spawnSplash(x, z) { if (aq) aq.splash(x, z); }
function updateWater(dt, now) { if (aq) aq.update(now, dt); }


/* ---------- camera fit ---------- */
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, M.dpr));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // 水の中の空間が画面いっぱいに見えるように（縦長のスマホも横長のPCも）。上に水面とバケツ、下に水底。
  const top = M.H + BUCKET_UP + 1.55, bottom = -1.0, halfW = M.hx + 0.3;
  const cy = (top + bottom) / 2, hh = (top - bottom) / 2;
  const vt = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dist = Math.max(hh / vt, halfW / (vt * camera.aspect) + M.hz) * 1.01;
  camera.position.set(0, cy + dist * 0.07, dist); camera.lookAt(0, cy - 0.15, 0); camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

/* ---------- state ---------- */
let state = 'title', runStart = 0, lastT = 0, autoPour = true, bucketX = 0, bucketTarget = 0, keyDir = 0, bucketVel = 0, bucketRot = 0, stepsPerSec = 0, totalSteps = 0, snapN = 0, catsPerSec = 0, rateWinT = 0, rateWinP = 0, lastPlop = 0, plopP = 0, workerDone = false;
let inside = 0, poured = 0, runKinds = new Set(), nextMilestone = 0, prevBest = 0, bestBroken = false, token = null, fpsEma = 60;
let fpsSmooth = 60, fpsMinRun = 99, fpsInst = 60, physStepMs = 4, pourInterval = 10, pourProtect = false, lastPaceSent = 0, lastPaceLog = 0, paceLog = [];
const PACE_TARGET = 33, PACE_FLOOR = 30, INT_MIN = 0.4, INT_MAX = 200, INT_START = 8;
let lastSample = [];
let fpsSamples = 0, fpsSum = 0, deviceName = '判定中…', lastTick = 0, newKindToast = 0;
detectDevice().then((d) => { deviceName = d; $('device-name').textContent = d; });

/* ---------- physics worker ---------- */
const worker = new Worker(new URL('./physics-worker.js?v=20261206220029', import.meta.url), { type: 'module' });
let physReady = false, physVersion = '';
function postW(m, tr) { worker.postMessage(m, tr || []); }
worker.onerror = (e) => { console.error('physics worker error', e.message || e); };
worker.onmessage = (e) => {
  const m = e.data;
  if (m.t === 'snap') { applySnap(m); return; }
  if (m.t === 'done') { if (state === 'run') { poured = m.poured; totalSteps = m.steps; workerDone = true; updateHud(0); finishRun(); } return; }
  if (m.t === 'loaded') { physVersion = m.version; return; }
  if (m.t === 'ready') { physReady = true; return; }
};
const _c = new THREE.Color();
const SLOT_EMPTY = 0;
let dirtyLo = 1e9, dirtyHi = -1, snapDirty = false;
const perf = { snap: 0, render: 0, frame: 0, snaps: 0 };
function writeLook(at, slot, id, swim) {
  const k = kindInfo(catKind(id));
  _c.setHex(k.c1); at.col1.setXYZ(slot, _c.r, _c.g, _c.b);
  _c.setHex(k.c2); at.col2.setXYZ(slot, _c.r, _c.g, _c.b);
  _c.setHex(k.c3); at.col3.setXYZ(slot, _c.r, _c.g, _c.b);
  at.params.setXYZW(slot, k.pattern, catFace(id, swim), catMotion(id, swim), k.accMask);
  at.shape.setXYZW(slot, k.ear, k.tail, k.width, catPhase(id));
  at.pose.setX(slot, catPose(id));
}
function isSwimming(x, y, z) {
  return !!M && y <= waterY + M.r;
}

function writeMatrix(arr, slot, pose, p, s) {
  const x = pose[p + 3], y = pose[p + 4], z = pose[p + 5], w = pose[p + 6], x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
  const o = slot * 16;
  arr[o] = (1 - (yy + zz)) * s; arr[o + 1] = (xy + wz) * s; arr[o + 2] = (xz - wy) * s; arr[o + 3] = 0;
  arr[o + 4] = (xy - wz) * s; arr[o + 5] = (1 - (xx + zz)) * s; arr[o + 6] = (yz + wx) * s; arr[o + 7] = 0;
  arr[o + 8] = (xz + wy) * s; arr[o + 9] = (yz - wx) * s; arr[o + 10] = (1 - (xx + yy)) * s; arr[o + 11] = 0;
  arr[o + 12] = pose[p]; arr[o + 13] = pose[p + 1]; arr[o + 14] = pose[p + 2]; arr[o + 15] = 1;
}
function nthD2(d2, ix, n, k) {
  let lo = 0, hi = n - 1;
  while (lo < hi) {
    const pivot = d2[ix[(lo + hi) >> 1]];
    let i = lo, j = hi;
    while (i <= j) {
      while (d2[ix[i]] < pivot) i++;
      while (d2[ix[j]] > pivot) j--;
      if (i <= j) { const t = ix[i]; ix[i++] = ix[j]; ix[j--] = t; }
    }
    if (k <= j) hi = j; else if (k >= i) lo = i; else break;
  }
}
/** Worker から届いた最新の姿勢を描画用インスタンスに書く。近いねこは高ポリ、遠い・大量のときは低ポリ（物理と注ぎは無関係）。 */
let posePreviewIdx = -1, poseStudio = null;
function ensurePoseStudio() {
  if (poseStudio) return poseStudio;
  poseStudio = new THREE.Group();
  const back = new THREE.Mesh(new THREE.PlaneGeometry(22, 16), new THREE.MeshStandardMaterial({ color: 0x1c6484, roughness: 1, metalness: 0 }));
  back.position.set(0, 1.8, -5);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3.6, 48), new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.95, metalness: 0 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0; floor.receiveShadow = true;
  poseStudio.add(back, floor); poseStudio.visible = false; scene.add(poseStudio);
  return poseStudio;
}
function applyPosePreview() {
  if (posePreviewIdx < 0 || !catsHi || !attrHi) return;
  if (catsLo) { catsLo.count = 0; catsLo.visible = false; }
  if (catsPark) catsPark.visible = false;
  const pi = posePreviewIdx, id = 3 + ((pi * 41) % 997);
  writeLook(attrHi, 0, id, false);
  attrHi.pose.setX(0, pi);
  let yaw = 0.72;
  if (pi === 3) yaw = 0.72 + Math.PI;
  if (pi === 4 || pi === 14 || pi === 26) yaw = 0.38;
  if (pi === 7) yaw = 1.05;
  const arr = catsHi.instanceMatrix.array, s = 1.05, c = Math.cos(yaw), sn = Math.sin(yaw);
  arr[0] = c * s; arr[1] = 0; arr[2] = -sn * s; arr[3] = 0;
  arr[4] = 0; arr[5] = s; arr[6] = 0; arr[7] = 0;
  arr[8] = sn * s; arr[9] = 0; arr[10] = c * s; arr[11] = 0;
  let y = 0.55;
  if (pi === 3 || pi === 19 || pi === 25) y = 0.38;
  if (pi === 2 || pi === 11 || pi === 20 || pi === 21) y = 0.42;
  arr[12] = 0; arr[13] = y; arr[14] = 0; arr[15] = 1;
  catsHi.count = 1; catsHi.visible = true; snapDirty = true;
}

function framePoseCamera() {
  const pi = posePreviewIdx;
  camera.near = 0.08; camera.far = 40; camera.fov = 32;
  const flip = (pi === 3);
  const tailish = (pi === 4 || pi === 14 || pi === 26);
  const lie = (pi === 2 || pi === 7 || pi === 11 || pi === 20 || pi === 21);
  const lean = (pi === 19 || pi === 25);
  const arms = (pi === 1 || pi === 17);
  if (flip) { camera.position.set(2.4, 2.35, 3.8); camera.lookAt(0, 0.4, 0); }
  else if (tailish) { camera.position.set(2.7, 1.7, 3.9); camera.lookAt(0.2, 0.6, 0); }
  else if (lean) { camera.position.set(3.2, 1.4, 3.2); camera.lookAt(0, 0.55, 0); }
  else if (lie) { camera.position.set(3.0, 1.85, 3.6); camera.lookAt(0, 0.28, 0); }
  else if (arms) { camera.position.set(3.15, 1.85, 4.15); camera.lookAt(0, 0.85, 0); }
  else { camera.position.set(3.0, 1.6, 3.8); camera.lookAt(0, 0.55, 0); }
  camera.updateProjectionMatrix();
}
function posePreview(pi) {
  posePreviewIdx = ((pi | 0) % POSES.length + POSES.length) % POSES.length;
  ensurePoseStudio().visible = true;
  if (aq) aq.group.visible = false;
  if (bucket) bucket.visible = false;
  document.querySelectorAll('.screen').forEach((el) => { el.style.visibility = 'hidden'; });
  document.body.classList.add('playing');
  scene.background = new THREE.Color(0x1a5578);
  scene.fog = null;
  framePoseCamera();
  applyPosePreview();
  return { i: posePreviewIdx, name: POSES[posePreviewIdx] };
}
function applySnap(m) {
  const _t0 = performance.now();
  const n = m.n, pose = m.pose, ids = m.ids;
  lastSample = [];
  for (let i = 0; i < Math.min(n, 64); i++) lastSample.push({ x: pose[i * 7], y: pose[i * 7 + 1], z: pose[i * 7 + 2], id: ids[i], pose: catPose(ids[i]) });
  if (posePreviewIdx >= 0) {
    postW({ t: 'buf', pose, ids }, [pose.buffer, ids.buffer]);
    return;
  }
  if (m.mode === 'run' || state === 'run') { poured = m.poured; }
  inside = m.inside; totalSteps = m.steps; stepsPerSec = m.sps;
  if (m.waterY != null) waterY = m.waterY; if (m.swimN != null) snapSwim = m.swimN;
  if (m.stepMs != null) physStepMs = m.stepMs;
  if (m.parkN && m.parkPose && m.parkIds) appendPark(m.parkPose, m.parkIds, m.parkN);
  ensureCap(n);
  const draw = Math.min(n, instCap), r = M.r * 1.08;
  if (!catsHi) { postW({ t: 'buf', pose, ids }, [pose.buffer, ids.buffer]); return; }
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
  const arrH = catsHi.instanceMatrix.array, arrL = catsLo.instanceMatrix.array;
  let nH = 0, nL = 0;
  if (draw <= HI_MAX) {
    for (let i = 0; i < draw; i++) {
      const id = ids[i]; writeLook(attrHi, i, id, isSwimming(pose[i * 7], pose[i * 7 + 1], pose[i * 7 + 2])); writeMatrix(arrH, i, pose, i * 7, r * catScale(id)); if (pose[i * 7 + 1] < waterY && pose[i * 7 + 1] > waterY - 0.55 && id > lastSplashId) { lastSplashId = id; spawnSplash(pose[i * 7], pose[i * 7 + 2]); }
    }
    nH = draw;
  } else {
    if (lodIx.length < draw) { lodD2 = new Float32Array(draw * 2); lodIx = new Uint32Array(draw * 2); }
    for (let i = 0; i < draw; i++) {
      const p = i * 7, dx = pose[p] - cx, dy = pose[p + 1] - cy, dz = pose[p + 2] - cz;
      lodD2[i] = dx * dx + dy * dy + dz * dz; lodIx[i] = i;
    }
    nthD2(lodD2, lodIx, draw, HI_MAX);
    for (let s = 0; s < HI_MAX; s++) {
      const i = lodIx[s], id = ids[i]; writeLook(attrHi, nH, id, isSwimming(pose[i * 7], pose[i * 7 + 1], pose[i * 7 + 2])); writeMatrix(arrH, nH, pose, i * 7, r * catScale(id)); nH++;
    }
    for (let s = HI_MAX; s < draw; s++) {
      const i = lodIx[s], id = ids[i]; writeLook(attrLo, nL, id, isSwimming(pose[i * 7], pose[i * 7 + 1], pose[i * 7 + 2])); writeMatrix(arrL, nL, pose, i * 7, r * catScale(id)); nL++; if (pose[i * 7 + 1] < waterY && pose[i * 7 + 1] > waterY - 0.55 && id > lastSplashId) { lastSplashId = id; spawnSplash(pose[i * 7], pose[i * 7 + 2]); }
    }
  }
  catsHi.count = nH; catsLo.count = nL; snapN = (m.live != null ? m.live : n + parkN); snapDirty = true;
  if (m.newKinds && state === 'run') {
    for (const kid of m.newKinds) { runKinds.add(kid); if (!dex[kid]) { dex[kid] = 1; dexCount++; dexDirty = true; const now = performance.now(); if (now - newKindToast > 700) { newKindToast = now; toastKind(kindInfo(kid)); } } }
  }
  // バッファを Worker に返す（返したら次の姿勢が届く＝描画が物理を待たせることはない）
  postW({ t: 'buf', pose, ids }, [pose.buffer, ids.buffer]);
  perf.snap += (performance.now() - _t0 - perf.snap) * 0.1; perf.snaps++;
}
function flushOne(mesh, attrs, count) {
  if (!mesh || !count) { if (mesh) mesh.count = 0; return; }
  mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.addUpdateRange(0, count * 16); mesh.instanceMatrix.needsUpdate = true;
  for (const at of [attrs.col1, attrs.col2, attrs.col3, attrs.params, attrs.shape, attrs.pose]) { at.clearUpdateRanges(); at.addUpdateRange(0, count * at.itemSize); at.needsUpdate = true; }
}
/** 描画直前に1回だけ GPU へ送る（1フレームに複数の姿勢が届いても取りこぼさない） */
function flushInstances() {
  if (snapDirty && catsHi) {
    snapDirty = false;
    flushOne(catsHi, attrHi, catsHi.count);
    flushOne(catsLo, attrLo, catsLo ? catsLo.count : 0);
  }
  if (parkDirty && catsPark) {
    parkDirty = false;
    flushOne(catsPark, attrPark, parkN);
  }
}
function ensurePark(n) {
  if (n <= parkCap && catsPark) return true;
  let c = Math.max(2048, parkCap); while (c < n) c *= 2;
  try {
    if (!catGeoPark) catGeoPark = catGeoLo.clone();
    if (!parkMat) { parkMat = catMat.clone(); parkMat.uniforms.uAnimFrom.value = 1e6; }
    const attrs = makeAttrs(c);
    const mesh = new THREE.InstancedMesh(catGeoPark, parkMat, c);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = false;
    catGeoPark.setAttribute('aCol1', attrs.col1); catGeoPark.setAttribute('aCol2', attrs.col2); catGeoPark.setAttribute('aCol3', attrs.col3);
    catGeoPark.setAttribute('aParams', attrs.params); catGeoPark.setAttribute('aShape', attrs.shape); catGeoPark.setAttribute('aPose', attrs.pose);
    if (catsPark && parkN) {
      mesh.instanceMatrix.array.set(catsPark.instanceMatrix.array.subarray(0, parkN * 16));
      for (const k of ['col1', 'col2', 'col3', 'params', 'shape', 'pose']) attrs[k].array.set(attrPark[k].array.subarray(0, parkN * attrPark[k].itemSize));
    }
    if (catsPark) { if (sceneRoot) sceneRoot.remove(catsPark); catsPark.dispose(); }
    catsPark = mesh; attrPark = attrs; parkCap = c; parkDirty = true;
    if (sceneRoot) sceneRoot.add(catsPark);
    return true;
  } catch (e) { console.warn('park buffer grow failed', e); return false; }
}
function appendPark(pose, ids, n) {
  if (!n) return;
  if (!ensurePark(parkN + n)) return;
  const r = M.r * 1.08, arr = catsPark.instanceMatrix.array;
  for (let i = 0; i < n; i++) {
    const id = ids[i], slot = parkN + i;
    writeLook(attrPark, slot, id, false);
    writeMatrix(arr, slot, pose, i * 7, r * catScale(id));
  }
  parkN += n; catsPark.count = parkN; parkDirty = true;
}
function clearCats() { if (catsHi) catsHi.count = 0; if (catsLo) catsLo.count = 0; if (catsPark) catsPark.count = 0; parkN = 0; parkDirty = true; if (slotId.length) slotId.fill(SLOT_EMPTY); snapN = 0; }

/* ---------- input: move the bucket ---------- */
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
function pointerToX(e) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  if (ray.ray.intersectPlane(plane, hit)) bucketTarget = THREE.MathUtils.clamp(hit.x, -M.bx, M.bx);
}
let dragging = false;
canvas.addEventListener('pointerdown', (e) => { if (state !== 'run' && state !== 'count') return; dragging = true; canvas.setPointerCapture(e.pointerId); pointerToX(e); });
canvas.addEventListener('pointermove', (e) => { if (dragging) pointerToX(e); });
const endDrag = () => { dragging = false; };
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
const keys = new Set();
addEventListener('keydown', (e) => { if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return; const k = e.key.toLowerCase(); if (['arrowleft', 'arrowright', 'a', 'd'].includes(k)) { keys.add(k); e.preventDefault(); } if (k === ' ' && state === 'run') { toggleAuto(); e.preventDefault(); } });
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

/* ---------- UI ---------- */
function show(id) { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id)); }
let curMode = lsGet(K_MODE) || (isMobileLike() ? 'mobile' : 'pc');
function refreshTitle() {
  for (const m of ['mobile', 'pc']) { $('best-' + m).textContent = (bests[m] || 0) + '匹'; $('card-' + m).classList.toggle('sel', m === curMode); }
  $('btn-start').textContent = MODES[curMode].label + 'でスタート';
  $('dex-title').textContent = `${dexCount}/1000種`;
}
for (const m of ['mobile', 'pc']) $('card-' + m).addEventListener('click', () => { curMode = m; lsSet(K_MODE, m); refreshTitle(); });
$('btn-start').addEventListener('click', () => { fx.unlockAudio(); startCountdown(); });
$('btn-again').addEventListener('click', () => { fx.unlockAudio(); startCountdown(); });
$('btn-result-title').addEventListener('click', toTitle);
$('btn-mode').addEventListener('click', () => { if (state === 'run' || state === 'count') { if (!confirm('プレイを中断してモード選択に戻りますか？（記録は残りません）')) return; } toTitle(); });
function toggleAuto() { autoPour = !autoPour; postW({ t: 'auto', on: autoPour }); $('btn-auto').textContent = '自動注ぎ ' + (autoPour ? 'ON' : 'OFF'); $('btn-auto').classList.toggle('off', !autoPour); }
$('btn-auto').addEventListener('click', toggleAuto);
fx.setSound(lsGet(K_SOUND) !== 'off');
function refreshSound() { $('btn-sound').textContent = fx.soundOn() ? '🔊' : '🔇'; }
$('btn-sound').addEventListener('click', () => { fx.unlockAudio(); fx.setSound(!fx.soundOn()); lsSet(K_SOUND, fx.soundOn() ? 'on' : 'off'); refreshSound(); });
refreshSound();
fx.initFx($('fx'));

function toTitle() { state = 'title'; saveDex(); clearCats(); buildWorld(curMode, true); refreshTitle(); show('screen-title'); document.body.classList.remove('playing'); }
let banner = null;
function popBanner(text, cls = '', ms = 1600) {
  const el = document.createElement('div'); el.className = 'banner ' + cls; el.textContent = text; $('banners').appendChild(el);
  setTimeout(() => el.remove(), ms);
}
function toastKind(k) {
  const el = $('kind-toast'); el.textContent = `新種！ No.${k.no} ${k.name}`; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
}

function startCountdown() {
  curMode = curMode in MODES ? curMode : 'mobile';
  buildWorld(curMode);
  state = 'count'; show('screen-game'); document.body.classList.add('playing');
  $('result').classList.remove('show');
  $('mode-badge').textContent = M.label;
  inside = 0; poured = 0; runKinds = new Set(); nextMilestone = 0; bestBroken = false; prevBest = bests[curMode] || 0; token = null;
  workerDone = false; plopP = 0; catsPerSec = 0; stepsPerSec = 0; totalSteps = 0; bucketX = bucketTarget = 0; bucketVel = 0; bucketRot = 0; fpsSum = 0; fpsSamples = 0;
  fpsSmooth = 60; fpsMinRun = 99; fpsInst = 60; pourInterval = INT_START; pourProtect = false; lastPaceSent = 0; lastPaceLog = 0; paceLog = []; parkN = 0; if (catsPark) catsPark.count = 0; parkDirty = true; physStepMs = 4;
  if (!autoPour) toggleAuto();
  updateHud(RUN_SEC);
  rank.startRun(curMode).then((r) => { if (r && r.ok) token = r.token; else token = null; });
  const cd = $('countdown'); cd.classList.add('show');
  cd.innerHTML = '<div class="cd-wrap"><span class="cd-num">3</span><span class="cd-hint">30fpsを守って、一匹ずつ高速に注ぐよ</span></div>';
  const seq = ['3', '2', '1', 'START!'];
  seq.forEach((s, i) => setTimeout(() => {
    if (state !== 'count') return;
    const num = cd.querySelector('.cd-num');
    if (num) {
      num.className = 'cd-num' + (i === 3 ? ' go' : '');
      num.textContent = s;
      num.style.animation = 'none';
      void num.offsetWidth;
      num.style.animation = '';
    }
    fx.beep(i === 3 ? 0 : 1);
    if (i === 3) { fx.confetti(60, innerWidth / 2, innerHeight * 0.4); setTimeout(() => cd.classList.remove('show'), 600); state = 'run'; runStart = performance.now(); rateWinT = runStart; rateWinP = 0; postW({ t: 'start', auto: autoPour, interval: pourInterval }); fx.meow(); }
  }, i * 850));
}

function updateHud(left) {
  $('hud-count').textContent = poured;
  if ($('hud-live')) $('hud-live').textContent = snapN;
  $('hud-kinds').textContent = `${dexCount}/1000種`; $('hud-run-kinds').textContent = `今回 ${runKinds.size}種`;
  $('hud-time').textContent = left.toFixed(1); $('hud-time').classList.toggle('hurry', left <= 10);
  $('hud-best').textContent = Math.max(prevBest, bestBroken ? poured : 0) + '匹';
  const fpsShow = Math.round(state === 'run' ? fpsSmooth : fpsEma);
  $('hud-fps').textContent = fpsShow + ' FPS';
  const box = $('hud-fpsbox');
  if (box) {
    box.classList.toggle('ok', fpsShow >= PACE_TARGET && !pourProtect);
    box.classList.toggle('warn', (fpsShow < PACE_TARGET && fpsShow >= PACE_FLOOR) || pourProtect);
    box.classList.toggle('low', fpsShow < PACE_FLOOR);
  }
  const fill = $('hud-fps-fill');
  if (fill) fill.style.width = Math.max(2, Math.min(100, fpsShow / 60 * 100)) + '%';
  const hint = $('hud-fps-hint');
  if (hint) hint.textContent = pourProtect || fpsShow < PACE_TARGET ? '30fpsを守って調整中' : '30fpsキープ';
  $('hud-rate').textContent = Math.round(catsPerSec) + '匹/秒';
  if ($('hud-sps')) $('hud-sps').textContent = Math.round(stepsPerSec) + ' step/秒';
}

async function finishRun() {
  state = 'result';
  const elapsed = Math.max(0.001, (performance.now() - runStart) / 1000);
  const score = poured, kinds = runKinds.size, avgFps = fpsSamples ? Math.round(fpsSamples / elapsed) : 0;
  const minFps = fpsMinRun < 99 ? Math.round(fpsMinRun) : avgFps;
  saveDex();
  const isNew = score > prevBest;
  setBest(curMode, score);
  fx.whistle(); popBanner('しゅうりょう！', 'end', 1400);
  $('r-score').textContent = score; if ($('r-live')) $('r-live').textContent = snapN + '匹';
  $('r-kinds').textContent = `${kinds}種（図鑑 ${dexCount}/1000）`; $('r-fps').textContent = avgFps + ' FPS'; $('r-device').textContent = deviceName;
  if ($('r-fps-min')) $('r-fps-min').textContent = minFps + ' FPS';
  if ($('r-fps-note')) $('r-fps-note').textContent = '画面が30fpsを切らない範囲で、一匹ずつ注いだ数です';
  $('r-mode').textContent = M.label; $('r-best').textContent = Math.max(score, prevBest) + '匹';
  $('r-new').classList.toggle('show', isNew && score > 0);
  $('r-rank').textContent = 'ランキングに登録中…';
  setTimeout(() => {
    $('result').classList.add('show');
    if (isNew && score > 0) { fx.fanfare(); fx.fireworks(6); fx.confetti(140, innerWidth / 2, innerHeight * 0.25, 1.3); }
  }, 1200);
  if (!token) { $('r-rank').textContent = 'ランキングサーバーに接続できなかったため登録できませんでした'; return; }
  const r = await rank.submitRun({ token, score, kinds, fps: avgFps, device: deviceName });
  if (r.ok) { $('r-rank').textContent = `ランキング登録完了！ ${M.label} 歴代 ${r.rank ? r.rank + '位' : '-'}（${r.total}人中）${r.best ? ' 🏅自己ベスト' : ''}`; }
  else $('r-rank').textContent = r.offline ? '通信できませんでした。次回ランキングを開いたときに再送します' : (r.message || rank.FAIL_MSG);
}

/* ---------- main loop (描画とUIだけ。物理は Worker が別スレッドで実時間ペースで回している) ---------- */
function updatePourPace(now, dt, rawDt) {
  const measDt = (rawDt > 0 ? rawDt : dt);
  fpsInst = measDt > 0 ? 1 / measDt : fpsInst;
  const a = 1 - Math.exp(-Math.max(dt, 1e-3) / 0.5);
  fpsSmooth += (fpsInst - fpsSmooth) * a;
  fpsEma += (fpsInst - fpsEma) * 0.05;
  if (state !== 'run') return;
  if (now - runStart > 500) fpsMinRun = Math.min(fpsMinRun, fpsInst, fpsSmooth);
  const behind = stepsPerSec > 1 && stepsPerSec < 54;
  const heavyStep = physStepMs > 16.5;
  let next = pourInterval;
  if (fpsSmooth < 27 || (behind && stepsPerSec < 45) || physStepMs > 22) { next *= 1.4; pourProtect = true; }
  else if (fpsSmooth < PACE_FLOOR || behind || heavyStep) { next *= 1.18; pourProtect = true; }
  else if (fpsSmooth < PACE_TARGET) { next *= 1.05; pourProtect = true; }
  else if (fpsSmooth >= 40 && !behind && !heavyStep) { next *= 0.84; pourProtect = false; }
  else if (fpsSmooth >= PACE_TARGET && !behind) { next *= 0.93; pourProtect = false; }
  pourInterval = Math.min(INT_MAX, Math.max(INT_MIN, next));
  if (now - lastPaceSent > 80) { lastPaceSent = now; postW({ t: 'pace', interval: pourInterval }); }
  if (now - lastPaceLog >= 500) {
    lastPaceLog = now;
    paceLog.push({ t: Math.round((now - runStart) / 100) / 10, fps: Math.round(fpsSmooth * 10) / 10, fpsInst: Math.round(fpsInst * 10) / 10, interval: Math.round(pourInterval * 100) / 100, rate: Math.round(catsPerSec * 10) / 10, sps: Math.round(stepsPerSec * 10) / 10, live: snapN, poured, park: parkN, protect: pourProtect });
  }
}
function loop(now) {
  requestAnimationFrame(loop);
  const rawDtMs = lastT ? now - lastT : 16.7; lastT = now;
  const dt = Math.min(250, rawDtMs) / 1000;
  updatePourPace(now, dt, rawDtMs / 1000);
  // bucket: x follows input; tilt ∝ x (左=反時計回り / 右=時計回り), plus a little lean while moving
  keyDir = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
  if (keyDir) bucketTarget = THREE.MathUtils.clamp(bucketTarget + keyDir * Math.max(6, M.bx * 2.4) * dt, -M.bx, M.bx);
  const prevX = bucketX;
  bucketX += (bucketTarget - bucketX) * Math.min(1, dt * 12);
  bucketVel = dt > 0 ? (bucketX - prevX) / dt : 0;
  const xMax = M.bx;
  const tiltTarget = -THREE.MathUtils.clamp(bucketX / xMax, -1, 1) * 0.5 - THREE.MathUtils.clamp(bucketVel * 0.05, -0.18, 0.18);
  bucketRot += (tiltTarget - bucketRot) * Math.min(1, dt * 10);
  if (bucket) { bucket.position.x = bucketX; bucket.rotation.z = bucketRot; bucket.position.y = M.H + BUCKET_UP + Math.sin(now / 400) * 0.04; postW({ t: 'bucket', x: bucketX, y: bucket.position.y, rot: bucketRot, vel: bucketVel }); }
  let left = RUN_SEC;
  if (state === 'run') { left = Math.max(0, RUN_SEC - (performance.now() - runStart) / 1000); fpsSum += Math.min(1 / dt, 1000); fpsSamples++; } // timer = real wall clock
  catMat.uniforms.uTime.value = now / 1000; catMat.uniforms.uAnimFrom.value = posePreviewIdx >= 0 ? 1e6 : 0;
  if (posePreviewIdx >= 0) { framePoseCamera(); applyPosePreview(); }
  updateWater(dt, now / 1000);
  if (state === 'run') {
    if (prevBest > 0 && !bestBroken && poured > prevBest) { bestBroken = true; fx.fanfare(); fx.fireworks(4); fx.confetti(120, innerWidth / 2, innerHeight * 0.3, 1.2); popBanner('🎉 ベスト更新！ 🎉', 'best', 2600); }
    let ms = 0; while (nextMilestone < MILESTONES.length && poured >= MILESTONES[nextMilestone]) ms = MILESTONES[nextMilestone++];
    if (ms) { popBanner(`${ms.toLocaleString('ja-JP')}匹突破！`, 'ms', 1300); fx.chime(); fx.confetti(40, innerWidth / 2, innerHeight * 0.35, 0.8); }
    if (now - rateWinT >= 1000) { catsPerSec = (poured - rateWinP) * 1000 / (now - rateWinT); rateWinP = poured; rateWinT = now; }
    if (poured > plopP && now - lastPlop > 90) { lastPlop = now; plopP = poured; fx.plop(); }
    if (now - lastTick > 100) { updateHud(left); lastTick = now; } // 終了は Worker の「done」（Worker 自身の時計で60秒）
  }
  const _r0 = performance.now();
  flushInstances();
  renderer.render(scene, camera);
  perf.render += (performance.now() - _r0 - perf.render) * 0.1; perf.frame += (performance.now() - now - perf.frame) * 0.1;
  if (state !== 'run' && now - lastTick > 250) { $('hud-fps').textContent = Math.round(fpsEma) + ' FPS'; lastTick = now; }
}

/* ---------- ranking screen ---------- */
let rk = { mode: 'mobile', period: 'alltime' };
function setRkMsg(t, kind) { const el = $('rk-nick-msg'); el.textContent = t || ''; el.className = 'rk-nick-msg' + (kind ? ' ' + kind : ''); }
let rkSeq = 0;
async function renderRanking() {
  const seq = ++rkSeq;
  document.querySelectorAll('.rk-mode').forEach((b) => b.classList.toggle('active', b.dataset.mode === rk.mode));
  document.querySelectorAll('.rk-period').forEach((b) => b.classList.toggle('active', b.dataset.period === rk.period));
  const list = $('rk-list'); list.innerHTML = '<li class="rk-empty">読み込み中…</li>';
  const r = await rank.getRanking(rk.mode, rk.period);
  if (seq !== rkSeq) return;
  if (!r.ok) { list.innerHTML = `<li class="rk-empty">${esc(r.message || '読み込めませんでした')}</li>`; $('rk-me').textContent = ''; return; }
  const me = rank.rankIdentity();
  list.innerHTML = r.top.length ? '' : '<li class="rk-empty">まだ記録がありません。一番乗りを目指そう！</li>';
  for (const row of r.top) {
    const li = document.createElement('li'); li.className = 'rk-row' + (row.id === me.id ? ' me' : '') + (row.rank <= 3 ? ' top' + row.rank : '');
    li.innerHTML = `<span class="rk-no">${row.rank <= 3 ? ['🥇', '🥈', '🥉'][row.rank - 1] : row.rank}</span><span class="rk-who"><b>${esc(row.id === me.id ? me.nickname : row.nickname)}</b><small>📱 ${esc(row.device)}</small></span><span class="rk-score">${row.score}<small>匹</small></span>`;
    list.appendChild(li);
  }
  $('rk-me').textContent = r.me ? `あなた: ${r.me.rank}位 / ${r.total}人（${r.me.score}匹）` : `${r.total}人が参加中`;
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
async function openRanking(mode) {
  rk.mode = mode || curMode; show('screen-ranking');
  $('rk-nick-input').value = rank.rankIdentity().nickname || '';
  $('rk-device').textContent = deviceName;
  setRkMsg('');
  const en = await rank.ensurePlayer();
  if (en.ok && en.adjusted) setRkMsg(rank.DUP_MSG, 'ok'); else if (!en.ok) setRkMsg(en.message || rank.FAIL_MSG, 'err');
  if (en.ok && en.nickname) $('rk-nick-input').value = en.nickname;
  rank.retryPending().then((n) => { if (n) { setRkMsg('保留中の記録をランキングに登録しました', 'ok'); renderRanking(); } });
  renderRanking();
}
$('btn-ranking').addEventListener('click', () => openRanking());
$('btn-result-rank').addEventListener('click', () => { const m = curMode; saveDex(); clearCats(); buildWorld(curMode, true); state = 'title'; document.body.classList.remove('playing'); openRanking(m); });
$('btn-rk-back').addEventListener('click', toTitle);
document.querySelectorAll('.rk-mode').forEach((b) => b.addEventListener('click', () => { rk.mode = b.dataset.mode; renderRanking(); }));
document.querySelectorAll('.rk-period').forEach((b) => b.addEventListener('click', () => { rk.period = b.dataset.period; renderRanking(); }));
$('btn-rk-nick-save').addEventListener('click', async () => {
  const r = await rank.setNickname($('rk-nick-input').value);
  if (r.ok) { $('rk-nick-input').value = r.nickname; setRkMsg(r.adjusted ? rank.DUP_MSG : '変更しました', 'ok'); renderRanking(); }
  else setRkMsg(r.message || rank.FAIL_MSG, 'err');
});
$('rk-nick-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('btn-rk-nick-save').click(); });

// server best (other device / cleared storage) never lowers the local best
rank.fetchMe().then((r) => { if (r && r.bests) { for (const m in r.bests) setBest(m, r.bests[m]); refreshTitle(); } });

/* ---------- boot: title shows a slow demo pour ---------- */
buildWorld(curMode, true); refreshTitle(); show('screen-title');
requestAnimationFrame(loop);
window.__nb = { get state() { return state; }, get inside() { return inside; }, get poured() { return poured; }, get cats() { return snapN; }, get hi() { return catsHi ? catsHi.count : 0; }, get lo() { return catsLo ? catsLo.count : 0; }, get park() { return parkN; }, get rate() { return catsPerSec; }, get sps() { return stepsPerSec; }, get ticks() { return totalSteps; }, get phys() { return physVersion; }, get waterY() { return waterY; }, get swim() { return snapSwim; }, perf, get bucketRot() { return bucketRot; }, get device() { return deviceName; }, get token() { return token; }, kindInfo , get camera() { return camera; }, get sample() { return lastSample; }, hideWater() { if (aq) aq.hideWater(); }, get dims() { return { hx: M.hx, hz: M.hz, H: M.H, bx: M.bx }; }, poseOf: catPose, poses: POSES, posePreview, get fps() { return fpsSmooth; }, get fpsMin() { return fpsMinRun; }, get interval() { return pourInterval; }, get protecting() { return pourProtect; }, get paceLog() { return paceLog; } };
