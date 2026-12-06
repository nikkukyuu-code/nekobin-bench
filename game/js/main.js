// ねこ瓶ベンチ — 3D ねこ注ぎベンチマーク (three.js + cannon-es)
import * as THREE from './vendor/three.module.min.js';
import * as CANNON from './vendor/cannon-es.js';
import { BUILD_TIME } from './version.js?v=20261206171058';
import { kindInfo, makeFaceAtlas, makeCatGeometry, makeCatMaterial, FACES, MOTIONS } from './cats.js?v=20261206171058';
import * as fx from './fx.js?v=20261206171058';
import { detectDevice, isMobileLike } from './device.js?v=20261206171058';
import * as rank from './rank.js?v=20261206171058';

const $ = (id) => document.getElementById(id);
const RUN_SEC = 60;
// 容量と注ぎ量の調整値（説明ページにも記載）。処理制限・自動調整・上限は一切なし。
// ・シミュレーションは描画(rAF)から切り離し、「物理を固定 1/60 秒ぶん進めて、固定量(pour 匹/ステップ)を注ぐ」を
//   端末が実時間で完了できるだけ連続で回す。描画は画面のリフレッシュ周期で合間に行う。
//   → 処理が速い端末ほどステップ数＝注ぐ数が上限なしで増え、遅い端末は自然に少なくなる。
//   遅れの取り戻し・追加の注ぎ・品質ダウン・自動調整は一切しない。タイマーだけ実時間(60秒)。
// ・目安: 最新スマホ(Xeon1コア比 約1.2倍の速さ)でモバイル版 約490匹(容量700の約70%)、
//         最新ハイエンドPC(同 約2倍)でPC版 約700匹(容量1000の約70%)。
const MODES = {
  mobile: { key: 'mobile', label: 'モバイル版', sub: 'ミニねこ・スマホ最適化', capacity: 700, r: 0.3, R: 2.4, H: 9.4, maxBodies: 100000, pour: 0.0052, dpr: 2 },
  pc: { key: 'pc', label: 'PC版', sub: '超ミニねこ・大容量', capacity: 1000, r: 0.22, R: 2.4, H: 6.0, maxBodies: 100000, pour: 0.0050, dpr: 1.5 },
};
const MILESTONES = [30, 50, 100, 150, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1200, 1500, 2000, 3000, 5000, 10000];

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
$('ver').textContent = fmt.format(new Date(BUILD_TIME)).replace('T', ' ') + (Date.now() - BUILD_TIME < 5 * 60e3 ? ' 最新' : '');

/* ---------- three.js ---------- */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
scene.add(new THREE.HemisphereLight(0xfff4e0, 0xc9a37a, 1.4));
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(4, 10, 7); scene.add(sun);
const faceTex = makeFaceAtlas();
const catGeo = makeCatGeometry();
const catMat = makeCatMaterial(faceTex);

function woodTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#c98b52'); gr.addColorStop(1, '#a8693a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${90 + Math.random() * 40},${50 + Math.random() * 20},20,${0.08 + Math.random() * 0.12})`; g.lineWidth = 1 + Math.random() * 2.5; g.beginPath(); const y = Math.random() * 256; g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 60 + i) * 4); g.stroke(); }
  for (let i = 1; i < 4; i++) { g.fillStyle = 'rgba(70,35,10,.25)'; g.fillRect(0, i * 64, 512, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const woodTex = woodTexture();

/* ---------- world (rebuilt per mode) ---------- */
let jarRadiusAt = null, M = MODES.mobile, world, sceneRoot, cats, bucket, bodies = [], catShape, catScale = [];
let instCol1, instCol2, instCol3, instParams, instShape;
function buildWorld(mode) {
  M = MODES[mode];
  if (sceneRoot) { scene.remove(sceneRoot); sceneRoot.traverse((o) => { if (o.geometry && o.geometry !== catGeo) o.geometry.dispose(); }); }
  sceneRoot = new THREE.Group(); scene.add(sceneRoot);
  const { R, H } = M;
  // table
  const tw = R * 7, td = R * 3.2;
  const table = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.6, td), new THREE.MeshLambertMaterial({ map: woodTex }));
  woodTex.repeat.set(2, 1); table.position.y = -0.3; sceneRoot.add(table);
  // かわいいガラス瓶（見た目だけぽっちゃり。ねこが入る内側の物理コライダーは真っ直ぐな円柱のまま＝容量は変わらない）
  const bulge = (y) => R + 0.08 + 0.22 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, y / H))), 1.4);
  jarRadiusAt = bulge;
  const jarProf = []; for (let i = 0; i <= 20; i++) { const y = 0.25 + (H - 0.25) * i / 20; jarProf.push(new THREE.Vector2(bulge(y), y)); }
  const glassMat = new THREE.MeshPhongMaterial({ color: 0xffe3f1, specular: 0xffffff, shininess: 140, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
  const wall = new THREE.Mesh(new THREE.LatheGeometry(jarProf, 40), glassMat); wall.renderOrder = 2; sceneRoot.add(wall);
  const pink = new THREE.MeshLambertMaterial({ color: 0xffa6c4 }), pinkLt = new THREE.MeshLambertMaterial({ color: 0xffd0e0 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R + 0.1, 0.13, 10, 48), new THREE.MeshPhongMaterial({ color: 0xffc3d8, specular: 0xffffff, shininess: 80 })); rim.rotation.x = Math.PI / 2; rim.position.y = H; sceneRoot.add(rim);
  // ねこみみ（瓶の口の左右）
  for (const sd of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.9, 4), pink); ear.position.set(sd * (R * 0.62), H + 0.36, -R * 0.22); ear.rotation.z = -sd * 0.28; ear.rotation.y = Math.PI / 4; sceneRoot.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.5, 4), new THREE.MeshLambertMaterial({ color: 0xfff0f5 })); inner.position.set(sd * (R * 0.62) - sd * 0.01, H + 0.3, -R * 0.22 + 0.1); inner.rotation.z = -sd * 0.28; inner.rotation.y = Math.PI / 4; sceneRoot.add(inner);
  }
  // リボン（首）とちょうちょ
  const ribbon = new THREE.Mesh(new THREE.TorusGeometry(bulge(H - 0.55) + 0.04, 0.09, 8, 48), pink); ribbon.rotation.x = Math.PI / 2; ribbon.position.y = H - 0.55; sceneRoot.add(ribbon);
  const bz = bulge(H - 0.55) + 0.1;
  for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), pink); w.scale.set(1.2, 0.8, 0.45); w.position.set(sd * 0.3, H - 0.55, bz); w.rotation.z = sd * 0.35; sceneRoot.add(w); }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), pinkLt); knot.position.set(0, H - 0.55, bz + 0.04); sceneRoot.add(knot);
  // ねこ顔＆肉球のラベル
  const lc = document.createElement('canvas'); lc.width = 256; lc.height = 256; const lg = lc.getContext('2d');
  lg.fillStyle = '#fff8ee'; lg.beginPath(); lg.roundRect(8, 8, 240, 240, 60); lg.fill(); lg.lineWidth = 8; lg.strokeStyle = '#ffa6c4'; lg.stroke();
  lg.fillStyle = '#ffb066'; lg.beginPath(); lg.ellipse(128, 118, 66, 56, 0, 0, 7); lg.fill();
  for (const sd of [-1, 1]) { lg.beginPath(); lg.moveTo(128 + sd * 28, 74); lg.lineTo(128 + sd * 62, 40); lg.lineTo(128 + sd * 68, 92); lg.fill(); }
  lg.fillStyle = '#4a2c17'; for (const sd of [-1, 1]) { lg.beginPath(); lg.ellipse(128 + sd * 28, 112, 7, 9, 0, 0, 7); lg.fill(); }
  lg.fillStyle = '#ff7f9a'; lg.beginPath(); lg.moveTo(122, 128); lg.lineTo(134, 128); lg.lineTo(128, 135); lg.fill();
  lg.strokeStyle = '#4a2c17'; lg.lineWidth = 4; lg.lineCap = 'round'; lg.beginPath(); lg.arc(119, 137, 9, 0.1, 2.6); lg.arc(137, 137, 9, 0.5, 3.0); lg.stroke();
  lg.fillStyle = '#ffa6c4'; for (const [px, py] of [[62, 204], [128, 214], [194, 204]]) { lg.beginPath(); lg.ellipse(px, py, 11, 9, 0, 0, 7); lg.fill(); for (const [dx, dy] of [[-13, -12], [-4, -18], [6, -18], [15, -11]]) { lg.beginPath(); lg.arc(px + dx, py + dy, 4.5, 0, 7); lg.fill(); } }
  const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 4;
  const labelY = H * 0.5, labelH = Math.min(1.5, H * 0.18);
  const label = new THREE.Mesh(new THREE.CylinderGeometry(bulge(labelY) + 0.03, bulge(labelY) + 0.03, labelH, 24, 1, true, -0.45, 0.9), new THREE.MeshBasicMaterial({ map: lt, transparent: true, opacity: 0.62, depthWrite: false }));
  label.position.y = labelY; label.renderOrder = 5; sceneRoot.add(label);
  // ガラスのつや
  for (const [a, w, o] of [[-0.62, 0.2, 0.42], [-0.42, 0.07, 0.3], [0.7, 0.1, 0.22]]) {
    const hl = new THREE.Mesh(new THREE.PlaneGeometry(w, H * 0.7), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, depthWrite: false }));
    hl.position.set(Math.sin(a) * bulge(H * 0.5), H * 0.5, Math.cos(a) * bulge(H * 0.5)); hl.rotation.y = a; hl.renderOrder = 4; sceneRoot.add(hl);
  }
  // ふち取りの底とコースター（ふかふかクッション）
  const base = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.14, R + 0.2, 0.25, 48), new THREE.MeshPhongMaterial({ color: 0xffd9e8, transparent: true, opacity: 0.7, shininess: 100 })); base.position.y = 0.125; base.renderOrder = 2; sceneRoot.add(base);
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.0, R + 1.1, 0.09, 48), new THREE.MeshLambertMaterial({ color: 0xffc9dc })); cushion.position.y = 0.045; sceneRoot.add(cushion);
  const cushion2 = new THREE.Mesh(new THREE.TorusGeometry(R + 1.05, 0.05, 6, 48), new THREE.MeshLambertMaterial({ color: 0xffe9f1 })); cushion2.rotation.x = Math.PI / 2; cushion2.position.y = 0.09; sceneRoot.add(cushion2);
  // capacity line (100%)
  const capY = capacityHeight();
  const cl = new THREE.Mesh(new THREE.TorusGeometry(bulge(capY) + 0.02, 0.025, 4, 64), new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0.55 }));
  cl.rotation.x = Math.PI / 2; cl.position.y = capY; cl.renderOrder = 3; sceneRoot.add(cl);
  // cat-ear bucket
  bucket = new THREE.Group();
  const bm = new THREE.MeshLambertMaterial({ color: 0xff9a3c, side: THREE.DoubleSide });
  // 底に注ぎ口(穴)があるじょうご型バケツ。ねこは真下(バケツ自身の下向き)に落ちる。
  const prof = [[1.0, 0.5], [0.86, 0.05], [0.56, -0.38], [0.44, -0.56], [0.42, -0.78]].map(([x, y]) => new THREE.Vector2(x, y));
  const pail = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), bm); bucket.add(pail);
  const innerWall = new THREE.Mesh(new THREE.LatheGeometry(prof.map((v) => new THREE.Vector2(v.x * 0.97, v.y)), 28), new THREE.MeshLambertMaterial({ color: 0x8a4a1c, side: THREE.BackSide })); bucket.add(innerWall);
  const brim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.07, 6, 28), new THREE.MeshLambertMaterial({ color: 0xffc27a })); brim.rotation.x = Math.PI / 2; brim.position.y = 0.5; bucket.add(brim);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 6, 20), new THREE.MeshLambertMaterial({ color: 0xffc0cb })); lip.rotation.x = Math.PI / 2; lip.position.y = -0.78; bucket.add(lip);
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 4), bm); ear.position.set(s * 0.66, 0.78, -0.1); ear.rotation.z = -s * 0.35; bucket.add(ear); const inner = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 4), new THREE.MeshLambertMaterial({ color: 0xffc0cb })); inner.position.set(s * 0.66, 0.73, 0.05); inner.rotation.z = -s * 0.35; bucket.add(inner); }
  const fc = document.createElement('canvas'); fc.width = 128; fc.height = 64; const fg = fc.getContext('2d'); fg.strokeStyle = '#5a3116'; fg.lineWidth = 6; fg.lineCap = 'round';
  fg.beginPath(); fg.arc(36, 28, 10, Math.PI * 1.1, Math.PI * 1.9); fg.stroke(); fg.beginPath(); fg.arc(92, 28, 10, Math.PI * 1.1, Math.PI * 1.9); fg.stroke(); fg.beginPath(); fg.arc(56, 40, 8, 0.2, Math.PI - 0.2); fg.arc(72, 40, 8, 0.2, Math.PI - 0.2); fg.stroke();
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: ft, transparent: true })); face.position.set(0, 0.12, 0.9); face.rotation.x = -0.12; bucket.add(face);
  bucket.position.set(0, H + 2.5, 0); sceneRoot.add(bucket);
  // cats
  cats = new THREE.InstancedMesh(catGeo, catMat, M.maxBodies);
  cats.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cats.count = 0; cats.frustumCulled = false;
  const mk = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(M.maxBodies * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
  instCol1 = mk(3); instCol2 = mk(3); instCol3 = mk(3); instParams = mk(4); instShape = mk(4);
  catGeo.setAttribute('aCol1', instCol1); catGeo.setAttribute('aCol2', instCol2); catGeo.setAttribute('aCol3', instCol3); catGeo.setAttribute('aParams', instParams); catGeo.setAttribute('aShape', instShape);
  sceneRoot.add(cats);
  // physics
  world = new CANNON.World({ gravity: new CANNON.Vec3(0, -18, 0) });
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.allowSleep = true; world.solver.iterations = 6;
  world.defaultContactMaterial.friction = 0.22; world.defaultContactMaterial.restitution = 0.12;
  const st = (shape, x, y, z, q) => { const b = new CANNON.Body({ mass: 0, type: CANNON.Body.STATIC }); b.addShape(shape); b.position.set(x, y, z); if (q) b.quaternion.setFromEuler(0, q, 0); world.addBody(b); };
  st(new CANNON.Box(new CANNON.Vec3(tw / 2, 0.3, td / 2)), 0, -0.3, 0);
  st(new CANNON.Box(new CANNON.Vec3(R + 0.2, 0.125, R + 0.2)), 0, 0.125, 0);
  const N = 24, th = 0.3, wlen = 2 * (R + th / 2) * Math.tan(Math.PI / N) * 1.08;
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; st(new CANNON.Box(new CANNON.Vec3(wlen / 2, H / 2, th / 2)), Math.sin(a) * (R + th / 2), H / 2, Math.cos(a) * (R + th / 2), a); }
  catShape = new CANNON.Sphere(M.r);
  bodies = []; catScale = []; live = []; frozenIn = 0; dirtyLo = 1e9; dirtyHi = -1; hApplied = 0;
  resize();
}
function capacityHeight() { // jar height that holds `capacity` cats at ~58% random packing
  const v = (4 / 3) * Math.PI * M.r ** 3; return 0.25 + (M.capacity * v / 0.58) / (Math.PI * M.R * M.R);
}

/* ---------- camera fit ---------- */
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, M.dpr));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const top = M.H + 3.3, bottom = -0.5, halfW = M.R * 1.1 + 1.1;
  const cy = (top + bottom) / 2 - 0.2, hh = (top - bottom) / 2;
  const vt = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const portrait = w < h;
  const dist = Math.max(hh / vt, halfW / (vt * camera.aspect)) * (portrait ? 1.0 : 1.04) + M.R;
  camera.position.set(0, cy + dist * 0.16, dist); camera.lookAt(0, cy - 0.1, 0); camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

/* ---------- state ---------- */
let state = 'title', runStart = 0, lastT = 0, spawnAcc = 0, autoPour = true, bucketX = 0, bucketTarget = 0, keyDir = 0, bucketVel = 0, bucketRot = 0, stepsPerSec = 0, stepCount = 0, stepWinStart = 0, totalSteps = 0, live = [], frozenIn = 0, dirtyLo = 1e9, dirtyHi = -1;
let inside = 0, poured = 0, runKinds = new Set(), nextMilestone = 0, prevBest = 0, bestBroken = false, token = null, fpsEma = 60;
let fpsSamples = 0, fpsSum = 0, deviceName = '判定中…', lastTick = 0, newKindToast = 0;
detectDevice().then((d) => { deviceName = d; $('device-name').textContent = d; });

function clearCats() { for (const b of bodies) world.removeBody(b); bodies = []; catScale = []; live = []; frozenIn = 0; cats.count = 0; dirtyLo = 1e9; dirtyHi = -1; }
const _c = new THREE.Color();
function spawnCat() {
  const n = bodies.length; if (n >= M.maxBodies) return;
  const kid = (Math.random() * 1000) | 0, k = kindInfo(kid);
  const b = new CANNON.Body({ mass: 1, shape: catShape, linearDamping: 0.05, angularDamping: 0.35, allowSleep: false });
  b.nbSlow = 0; b.nbFrozen = false; b.nbIn = false; b.nbIdx = n; b.nbLive = live.length;
  const a = Math.random() * Math.PI * 2, rr = Math.random() * 0.45 / 0.55;
  // 注ぎ口（バケツ底の穴）の位置から、バケツの下向きに落とす
  const th = bucket.rotation.z, sn = Math.sin(th), cs = Math.cos(th);
  const lx = Math.cos(a) * rr * 0.55, lz = Math.sin(a) * rr * 0.55, ly = -0.85;
  const sp = 3 + Math.random() * 1.2;
  b.position.set(bucket.position.x + lx * cs - ly * sn, bucket.position.y + lx * sn + ly * cs, lz);
  b.velocity.set(sn * sp + bucketVel * 0.5 + (Math.random() - 0.5) * 0.5, -cs * sp, (Math.random() - 0.5) * 0.5);
  b.angularVelocity.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
  b.quaternion.setFromEuler(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
  world.addBody(b); bodies.push(b); live.push(b);
  _c.setHex(k.c1); instCol1.setXYZ(n, _c.r, _c.g, _c.b);
  _c.setHex(k.c2); instCol2.setXYZ(n, _c.r, _c.g, _c.b);
  _c.setHex(k.c3); instCol3.setXYZ(n, _c.r, _c.g, _c.b);
  instParams.setXYZW(n, k.pattern, (Math.random() * FACES.length) | 0, (Math.random() * MOTIONS.length) | 0, k.accMask);
  instShape.setXYZW(n, k.ear, k.tail, k.width, Math.random());
  catScale.push(M.r * (0.98 + Math.random() * 0.08));
  cats.count = n + 1; if (n < dirtyLo) dirtyLo = n; if (n > dirtyHi) dirtyHi = n;
  if (state === 'run') {
    poured++;
    runKinds.add(kid);
    if (!dex[kid]) { dex[kid] = 1; dexCount++; dexDirty = true; const now = performance.now(); if (now - newKindToast > 700) { newKindToast = now; toastKind(k); } }
    fx.plop();
  }
}
function removeCat(b) { // 床の下まで落ちたねこは物理から外す（スコア＝注いだ数はすでに加算済み）。swap-remove で配列を詰める
  world.removeBody(b);
  const lj = b.nbLive, lastL = live[live.length - 1]; live[lj] = lastL; lastL.nbLive = lj; live.pop();
  const i = b.nbIdx, last = bodies.length - 1;
  if (i !== last) {
    const mv = bodies[last]; bodies[i] = mv; mv.nbIdx = i; catScale[i] = catScale[last];
    { const m = cats.instanceMatrix.array; for (let k = 0; k < 16; k++) m[i * 16 + k] = m[last * 16 + k]; }
    for (const at of [instCol1, instCol2, instCol3, instParams, instShape]) { const sz = at.itemSize; for (let k = 0; k < sz; k++) at.array[i * sz + k] = at.array[last * sz + k]; }
    if (i < dirtyLo) dirtyLo = i; if (i > dirtyHi) dirtyHi = i;
  }
  bodies.pop(); catScale.pop(); cats.count = bodies.length;
}
// 停止したねこは「固定」する（動かない静止物体にする）。奥の山の計算コストが増えない最適化で、全端末に同じ条件。
const FREEZE_V2 = 0.3, FREEZE_T = 0.33; // 速度がほぼ0のまま 0.33 秒(シミュレーション時間)で固定
const FIXED = 1 / 60;
// 1ステップの刻み幅 h は「その端末が実際に回せたステップ数/秒」から決める: h = 1/(実測step毎秒)、ただし 1/1000 〜 1/60 秒。
// → ステップを回せる端末ほど細かい刻み(より正確)で、シミュレーション時間はほぼ実時間に揃い、落下が自然に見える。
//   注ぐ量は1ステップあたり固定なので、回せたステップ数ぶんだけ上限なく多く注げる(遅い端末は 1/60 秒刻みのままスローモーション)。
const H_MIN = 1 / 1000;
let hSim = 1 / 240, hApplied = 0, hWinSteps = 0, hWinStart = 0;
function applyH(h) { // 接触の硬さは刻み幅に合わせてスケール（細かい刻みでも貫通しない）
  if (h === hApplied) return; hApplied = h;
  const k = 1e7 * (FIXED / h) ** 2, cm = world.defaultContactMaterial; cm.contactEquationStiffness = k; cm.frictionEquationStiffness = k;
}
let spawnOn = false;
/** 1ステップ = 固定量の注ぎ + 物理 固定1/60秒 + 停止判定。端末が実時間で完了できるだけ連続で呼ばれる（回数の上限なし）。 */
function simStep(h) {
  if (spawnOn && autoPour) { spawnAcc += M.pour; while (spawnAcc >= 1) { spawnCat(); spawnAcc -= 1; } }
  applyH(h); world.step(h);
  const R2 = (M.R - 0.02) ** 2, top = M.H + M.r * 0.5;
  for (let j = live.length - 1; j >= 0; j--) {
    const b = live[j], p = b.position;
    if (p.y < -3) { removeCat(b); continue; }
    const v = b.velocity;
    if (v.x * v.x + v.y * v.y + v.z * v.z < FREEZE_V2 && b.angularVelocity.lengthSquared() < 3) {
      if ((b.nbSlow += h) > FREEZE_T) {
        b.type = CANNON.Body.STATIC; b.mass = 0; b.updateMassProperties(); b.velocity.setZero(); b.angularVelocity.setZero(); b.aabbNeedsUpdate = true; b.nbFrozen = true;
        b.nbIn = p.y > 0.2 && p.y < top && p.x * p.x + p.z * p.z < R2; if (b.nbIn) frozenIn++;
        const lj = b.nbLive, lastL = live[live.length - 1]; live[lj] = lastL; lastL.nbLive = lj; live.pop();
        // 固定した瞬間の姿勢を描画用に1度だけ書き出す
        writeMatrix(b);
      }
    } else b.nbSlow = 0;
  }
  stepCount++; totalSteps++;
}
function writeMatrix(b) {
  const arr = cats.instanceMatrix.array, i = b.nbIdx, p = b.position, q = b.quaternion, s = catScale[i] * 1.08;
  const x = q.x, y = q.y, z = q.z, w = q.w, x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
  const o = i * 16;
  arr[o] = (1 - (yy + zz)) * s; arr[o + 1] = (xy + wz) * s; arr[o + 2] = (xz - wy) * s; arr[o + 3] = 0;
  arr[o + 4] = (xy - wz) * s; arr[o + 5] = (1 - (xx + zz)) * s; arr[o + 6] = (yz + wx) * s; arr[o + 7] = 0;
  arr[o + 8] = (xz + wy) * s; arr[o + 9] = (yz - wx) * s; arr[o + 10] = (1 - (xx + yy)) * s; arr[o + 11] = 0;
  arr[o + 12] = p.x; arr[o + 13] = p.y; arr[o + 14] = p.z; arr[o + 15] = 1;
}
/** 描画前: 動いているねこの行列を書き、瓶の中の数を数える。GPUへはねこ数ぶんだけ送る。 */
function syncInstances() {
  const R2 = (M.R - 0.02) ** 2, top = M.H + M.r * 0.5; let cnt = frozenIn;
  for (let j = 0; j < live.length; j++) { const b = live[j], p = b.position; writeMatrix(b); if (p.y > 0.2 && p.y < top && p.x * p.x + p.z * p.z < R2) cnt++; }
  const n = bodies.length;
  cats.instanceMatrix.clearUpdateRanges(); if (n) { cats.instanceMatrix.addUpdateRange(0, n * 16); cats.instanceMatrix.needsUpdate = true; }
  if (dirtyHi >= dirtyLo) { for (const at of [instCol1, instCol2, instCol3, instParams, instShape]) { at.clearUpdateRanges(); at.addUpdateRange(dirtyLo * at.itemSize, (dirtyHi - dirtyLo + 1) * at.itemSize); at.needsUpdate = true; } dirtyLo = 1e9; dirtyHi = -1; }
  inside = cnt;
}
// シミュレーション用ループ: rAF とは別に、MessageChannel で短い塊(約4ms)ずつ連続して回す（描画・入力にも隙間を空ける）。
const SIM_CHUNK_MS = 4;
const mc = new MessageChannel();
let simRunning = false;
function simChunk() {
  if (!simRunning) return;
  if (state !== 'run') { simRunning = false; return; }
  if (document.visibilityState !== 'visible') { setTimeout(simChunk, 200); return; }
  const t0 = performance.now(), endAt = runStart + RUN_SEC * 1000;
  if (t0 >= endAt) { simRunning = false; return; }
  const until = t0 + SIM_CHUNK_MS;
  let now;
  if (t0 - hWinStart > 600) { hWinStart = t0; hWinSteps = 0; } // 一時停止後などは測り直し
  do { simStep(hSim); hWinSteps++; now = performance.now(); } while (now < until && now < endAt);
  if (now - hWinStart >= 250) { hSim = Math.max(H_MIN, Math.min(FIXED, (now - hWinStart) / 1000 / hWinSteps)); hWinStart = now; hWinSteps = 0; }
  mc.port2.postMessage(0);
}
mc.port1.onmessage = simChunk;
function startSim() { if (simRunning) return; simRunning = true; spawnOn = true; hSim = 1 / 240; hWinStart = performance.now(); hWinSteps = 0; mc.port2.postMessage(0); }

/* ---------- input: move the bucket ---------- */
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
function pointerToX(e) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  if (ray.ray.intersectPlane(plane, hit)) bucketTarget = THREE.MathUtils.clamp(hit.x, -M.R * 1.1, M.R * 1.1);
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
function toggleAuto() { autoPour = !autoPour; $('btn-auto').textContent = '自動注ぎ ' + (autoPour ? 'ON' : 'OFF'); $('btn-auto').classList.toggle('off', !autoPour); }
$('btn-auto').addEventListener('click', toggleAuto);
fx.setSound(lsGet(K_SOUND) !== 'off');
function refreshSound() { $('btn-sound').textContent = fx.soundOn() ? '🔊' : '🔇'; }
$('btn-sound').addEventListener('click', () => { fx.unlockAudio(); fx.setSound(!fx.soundOn()); lsSet(K_SOUND, fx.soundOn() ? 'on' : 'off'); refreshSound(); });
refreshSound();
fx.initFx($('fx'));

function toTitle() { state = 'title'; saveDex(); clearCats(); buildWorld(curMode); refreshTitle(); show('screen-title'); document.body.classList.remove('playing'); }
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
  spawnAcc = 0; spawnOn = false; bucketX = bucketTarget = 0; bucketVel = 0; bucketRot = 0; fpsSum = 0; fpsSamples = 0;
  if (!autoPour) toggleAuto();
  updateHud(RUN_SEC);
  rank.startRun(curMode).then((r) => { if (r && r.ok) token = r.token; else token = null; });
  const cd = $('countdown'); cd.classList.add('show');
  const seq = ['3', '2', '1', 'START!'];
  seq.forEach((s, i) => setTimeout(() => {
    if (state !== 'count') return;
    cd.innerHTML = `<span class="cd-num ${i === 3 ? 'go' : ''}">${s}</span>`; fx.beep(i === 3 ? 0 : 1);
    if (i === 3) { fx.confetti(60, innerWidth / 2, innerHeight * 0.4); setTimeout(() => cd.classList.remove('show'), 600); state = 'run'; runStart = performance.now(); stepWinStart = runStart; stepCount = 0; totalSteps = 0; startSim(); fx.meow(); }
  }, i * 850));
}

function updateHud(left) {
  $('hud-count').textContent = poured;
  const pct = Math.round((inside / M.capacity) * 100);
  $('hud-pct').textContent = pct + '%'; $('hud-bar').style.width = Math.min(100, pct) + '%'; $('hud-bar').classList.toggle('over', pct >= 100);
  $('hud-kinds').textContent = `${dexCount}/1000種`; $('hud-run-kinds').textContent = `今回 ${runKinds.size}種`;
  $('hud-time').textContent = left.toFixed(1); $('hud-time').classList.toggle('hurry', left <= 10);
  $('hud-best').textContent = Math.max(prevBest, bestBroken ? poured : 0) + '匹';
  $('hud-fps').textContent = Math.round(fpsEma) + ' FPS';
  $('hud-rate').textContent = (M.pour * stepsPerSec).toFixed(1) + '匹/秒・' + Math.round(stepsPerSec) + ' step/秒';
}

async function finishRun() {
  state = 'result';
  const score = poured, kinds = runKinds.size, avgFps = fpsSamples ? Math.round(fpsSum / fpsSamples) : 0;
  saveDex();
  const isNew = score > prevBest;
  setBest(curMode, score);
  fx.whistle(); popBanner('しゅうりょう！', 'end', 1400);
  $('r-score').textContent = score; $('r-pct').textContent = Math.round((inside / M.capacity) * 100) + '%';
  $('r-kinds').textContent = `${kinds}種（図鑑 ${dexCount}/1000）`; $('r-fps').textContent = avgFps + ' FPS'; $('r-device').textContent = deviceName;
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

/* ---------- main loop (render + UI only; the simulation runs in simChunk) ---------- */
function loop(now) {
  requestAnimationFrame(loop);
  const dtMs = lastT ? Math.min(250, now - lastT) : 16.7; lastT = now; const dt = dtMs / 1000;
  if (dt > 0) fpsEma += (1 / dt - fpsEma) * 0.05;
  // bucket: x follows input; tilt ∝ x (左=反時計回り / 右=時計回り), plus a little lean while moving
  keyDir = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
  if (keyDir) bucketTarget = THREE.MathUtils.clamp(bucketTarget + keyDir * 6 * dt, -M.R * 1.1, M.R * 1.1);
  const prevX = bucketX;
  bucketX += (bucketTarget - bucketX) * Math.min(1, dt * 12);
  bucketVel = dt > 0 ? (bucketX - prevX) / dt : 0;
  const xMax = M.R * 1.1;
  const tiltTarget = -THREE.MathUtils.clamp(bucketX / xMax, -1, 1) * 0.5 - THREE.MathUtils.clamp(bucketVel * 0.05, -0.18, 0.18);
  bucketRot += (tiltTarget - bucketRot) * Math.min(1, dt * 10);
  if (bucket) { bucket.position.x = bucketX; bucket.rotation.z = bucketRot; bucket.position.y = M.H + 2.5 + Math.sin(now / 400) * 0.04; }
  let left = RUN_SEC;
  if (state === 'run') { left = Math.max(0, RUN_SEC - (performance.now() - runStart) / 1000); fpsSum += Math.min(1 / dt, 1000); fpsSamples++; } // timer = real wall clock
  if (world) {
    if (state !== 'run') { spawnOn = false; simStep(FIXED); } // タイトル/カウントダウン/結果画面: 描画1回につき1ステップ
    syncInstances();
    catMat.uniforms.uTime.value = now / 1000; catMat.uniforms.uAnimFrom.value = 0;
  }
  if (state === 'run') {
    if (prevBest > 0 && !bestBroken && poured > prevBest) { bestBroken = true; fx.fanfare(); fx.fireworks(4); fx.confetti(120, innerWidth / 2, innerHeight * 0.3, 1.2); popBanner('🎉 ベスト更新！ 🎉', 'best', 2600); }
    while (nextMilestone < MILESTONES.length && poured >= MILESTONES[nextMilestone]) { const m = MILESTONES[nextMilestone++]; popBanner(`${m}匹突破！`, 'ms', 1300); fx.chime(); fx.confetti(40, innerWidth / 2, innerHeight * 0.35, 0.8); }
    if (now - stepWinStart >= 1000) { stepsPerSec = stepCount * 1000 / (now - stepWinStart); stepCount = 0; stepWinStart = now; }
    if (now - lastTick > 100) { updateHud(left); lastTick = now; }
    if (left <= 0) { updateHud(0); finishRun(); }
  }
  renderer.render(scene, camera);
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
$('btn-result-rank').addEventListener('click', () => { const m = curMode; saveDex(); clearCats(); state = 'title'; document.body.classList.remove('playing'); openRanking(m); });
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
buildWorld(curMode); refreshTitle(); show('screen-title');
let demoT = 0;
setInterval(() => { if (state === 'title' && bodies.length < 40 && document.visibilityState === 'visible') spawnCat(); }, 450);
requestAnimationFrame(loop);
window.__nb = { get state() { return state; }, get inside() { return inside; }, get poured() { return poured; }, get cats() { return bodies.length; }, get rate() { return M.pour; }, get ticks() { return totalSteps; }, get bucketRot() { return bucketRot; }, get device() { return deviceName; }, get token() { return token; }, kindInfo };
