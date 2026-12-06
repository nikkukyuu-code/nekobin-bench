// ねこ瓶ベンチ — 3D ねこ注ぎベンチマーク (three.js 描画 + Rapier 物理を Web Worker で全力実行)
import * as THREE from './vendor/three.module.min.js';
import { catKind, catFace, catMotion, catPhase, catScale, BUCKET_UP, OPEN_R, OPEN_Y, FENCE_H, tableSize, bowlRadiusAt, bowlVolumeTo, WATER_BASE, RIM_GAP } from './physics-core.js?v=20261206192552';
import { BUILD_TIME } from './version.js?v=20261206192552';
import { kindInfo, makeFaceAtlas, makeCatGeometry, makeCatMaterial, FACES, MOTIONS } from './cats.js?v=20261206192552';
import * as fx from './fx.js?v=20261206192552';
import { detectDevice, isMobileLike } from './device.js?v=20261206192552';
import * as rank from './rank.js?v=20261206192552';

const $ = (id) => document.getElementById(id);
const RUN_SEC = 60;
// 処理制限なし（上限・自動調整・品質ダウン・待ち時間は一切なし）。
// ・物理（Rapier WASM）は描画とは別スレッドの Web Worker で、固定 1/60 秒のステップを端末が回せるだけ全力で回す。
// ・毎ステップ、バケツ底の大きな注ぎ口の「空いている場所すべて」にねこを出す（物理的に入るだけ注ぐ）。
//   → 速い端末ほどステップ数＝注ぐ数が上限なく増え、遅い端末は自然に少なくなる。タイマーは実時間60秒。
// ・スコア＝60秒で注いだ総数（瓶からあふれた・テーブルから落ちたねこも全部カウント）。
// ・capacity は「瓶の充填」表示（瓶の口までの目安量）にだけ使う。
const MODES = {
  mobile: { key: 'mobile', label: 'モバイル版', sub: 'ミニねこ・スマホ最適化', capacity: 700, r: 0.3, R: 2.4, H: 6.8, dpr: 2 },
  pc: { key: 'pc', label: 'PC版', sub: '超ミニねこ・大容量', capacity: 1000, r: 0.22, R: 2.4, H: 5.6, dpr: 1.5 },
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
$('ver').textContent = fmt.format(new Date(BUILD_TIME)).replace('T', ' ') + (Date.now() - BUILD_TIME < 5 * 60e3 ? ' 最新' : '');

/* ---------- three.js ---------- */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
scene.add(new THREE.HemisphereLight(0xfff6ea, 0xc9a37a, 1.15));
const sun = new THREE.DirectionalLight(0xfff4e8, 1.45); sun.position.set(5, 12, 8);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 3.5; sun.shadow.bias = -0.0007;
{ const sc = sun.shadow.camera; sc.near = 1; sc.far = 48; sc.left = sc.bottom = -14; sc.right = sc.top = 14; }
scene.add(sun);
const fillL = new THREE.DirectionalLight(0xffd4ea, 0.32); fillL.position.set(-6, 7, -3); scene.add(fillL);
const rimL = new THREE.DirectionalLight(0xcfe4ff, 0.25); rimL.position.set(-3, 5, -8); scene.add(rimL);
(function makeEnv() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#fff8f0'); gr.addColorStop(0.4, '#ffd9bc'); gr.addColorStop(0.7, '#f0b888'); gr.addColorStop(1, '#d4926a');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c); tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(tex).texture; tex.dispose(); pm.dispose();
})();
const faceTex = makeFaceAtlas();
const catGeoHi = makeCatGeometry('hi'), catGeoLo = makeCatGeometry('lo');
const catMat = makeCatMaterial(faceTex);
const HI_MAX = 700; // 近い・少ないねこは高ポリ。多いときは遠いねこだけ低ポリ（注ぐ数は制限しない）

function woodTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#d19a62'); gr.addColorStop(0.5, '#c07d45'); gr.addColorStop(1, '#9e5f32'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(${80 + Math.random() * 50},${42 + Math.random() * 24},16,${0.06 + Math.random() * 0.14})`; g.lineWidth = 0.8 + Math.random() * 2.8; g.beginPath(); const y = Math.random() * 512; g.moveTo(0, y); for (let x = 0; x <= 1024; x += 24) g.lineTo(x, y + Math.sin(x / 70 + i) * 5 + Math.sin(x / 17 + i * 2) * 1.2); g.stroke(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(60,30,10,${0.04 + Math.random() * 0.08})`; g.beginPath(); g.ellipse(Math.random() * 1024, Math.random() * 512, 8 + Math.random() * 18, 2 + Math.random() * 4, Math.random(), 0, 7); g.fill(); }
  for (let i = 1; i < 5; i++) { g.fillStyle = 'rgba(70,35,10,.22)'; g.fillRect(0, i * 102, 1024, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; return t;
}
const woodTex = woodTexture();

/* ---------- world (rebuilt per mode) ---------- */
let jarRadiusAt = null, M = MODES.mobile, sceneRoot, catsHi = null, catsLo = null, bucket, instCap = 0, slotId = new Uint32Array(0);
let snapSwim = 0, waterY = 0, waterBody = null, waterSurf = null, waterMat = null, bubbles = null, bubblePhase = null, splashPool = [], lastSplashId = 0;
let attrHi = null, attrLo = null, lodD2 = new Float32Array(0), lodIx = new Uint32Array(0);
function buildWorld(mode, demo = false) {
  M = MODES[mode];
  if (sceneRoot) { scene.remove(sceneRoot); sceneRoot.traverse((o) => { if (o.geometry && o.geometry !== catGeoHi && o.geometry !== catGeoLo) o.geometry.dispose(); }); }
  sceneRoot = new THREE.Group(); scene.add(sceneRoot);
  const { R, H } = M;
  // table（物理と同じ大きさ。縁に囲いがあり、あふれたねこは机の上にたまる）
  const { tw, td } = tableSize(R);
  addStudio(sceneRoot);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.62, metalness: 0.03 });
  woodTex.repeat.set(2.2, 1.4);
  const table = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.28, td), woodMat);
  table.position.y = -0.14; table.castShadow = true; table.receiveShadow = true; sceneRoot.add(table);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.4, tw - 0.2), 0.28, Math.max(0.4, td - 0.2)), woodMat);
  apron.position.y = -0.42; apron.castShadow = true; sceneRoot.add(apron);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.7, 14), woodMat);
    leg.position.set(sx * (tw / 2 - 0.38), -0.7, sz * (td / 2 - 0.38)); leg.castShadow = true; sceneRoot.add(leg);
  }
  addTableFence(sceneRoot, tw, td);
  // かわいい金魚鉢（お腹が丸く、口はフレア。内側の半径は物理と同じ bowlRadiusAt）
  const glassT = 0.09;
  jarRadiusAt = (y) => bowlRadiusAt(y, R, H) + glassT;
  const bowlProf = []; for (let i = 0; i <= 48; i++) { const y = (H + 0.04) * i / 48; bowlProf.push(new THREE.Vector2(jarRadiusAt(Math.min(H, y)), y)); }
  const glassMat = makeGlassMat(0.28);
  const wall = new THREE.Mesh(new THREE.LatheGeometry(bowlProf, 96), glassMat); wall.renderOrder = 2; sceneRoot.add(wall);
  const pink = new THREE.MeshStandardMaterial({ color: 0xffa6c4, roughness: 0.45, metalness: 0.08 }), pinkLt = new THREE.MeshStandardMaterial({ color: 0xffd0e0, roughness: 0.4, metalness: 0.06 });
  const rimR = jarRadiusAt(H);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(rimR, 0.14, 16, 64), new THREE.MeshPhysicalMaterial({ color: 0xffc3d8, roughness: 0.25, metalness: 0.12, clearcoat: 0.7, clearcoatRoughness: 0.15 })); rim.rotation.x = Math.PI / 2; rim.position.y = H; rim.castShadow = true; sceneRoot.add(rim);
  // ねこみみ（瓶の口の左右）
  for (const sd of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.9, 14), pink); ear.position.set(sd * (rimR * 0.55), H + 0.36, -rimR * 0.18); ear.rotation.z = -sd * 0.28; ear.rotation.y = Math.PI / 4; ear.castShadow = true; sceneRoot.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0xfff0f5, roughness: 0.5 })); inner.position.set(sd * (rimR * 0.55) - sd * 0.01, H + 0.3, -rimR * 0.18 + 0.1); inner.rotation.z = -sd * 0.28; inner.rotation.y = Math.PI / 4; sceneRoot.add(inner);
  }
  // リボン（首）とちょうちょ
  const neckY = H * 0.82, neckR = jarRadiusAt(neckY);
  const ribbon = new THREE.Mesh(new THREE.TorusGeometry(neckR + 0.02, 0.09, 12, 64), pink); ribbon.rotation.x = Math.PI / 2; ribbon.position.y = neckY; ribbon.castShadow = true; sceneRoot.add(ribbon);
  const bz = neckR + 0.08;
  for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), pink); w.scale.set(1.2, 0.8, 0.45); w.position.set(sd * 0.3, neckY, bz); w.rotation.z = sd * 0.35; w.castShadow = true; sceneRoot.add(w); }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), pinkLt); knot.position.set(0, neckY, bz + 0.04); sceneRoot.add(knot);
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
  const labelY = H * 0.42, labelH = Math.min(1.35, H * 0.18);
  const label = new THREE.Mesh(new THREE.CylinderGeometry(jarRadiusAt(labelY) + 0.01, jarRadiusAt(labelY) + 0.01, labelH, 32, 1, true, -0.45, 0.9), new THREE.MeshBasicMaterial({ map: lt, transparent: true, opacity: 0.62, depthWrite: false }));
  label.position.y = labelY; label.renderOrder = 5; sceneRoot.add(label);
  // ガラスのつや
  for (const [a, w, o] of [[-0.62, 0.2, 0.42], [-0.42, 0.07, 0.3], [0.7, 0.1, 0.22]]) {
    const hl = new THREE.Mesh(new THREE.PlaneGeometry(w, H * 0.55), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, depthWrite: false }));
    hl.position.set(Math.sin(a) * jarRadiusAt(H * 0.45), H * 0.45, Math.cos(a) * jarRadiusAt(H * 0.45)); hl.rotation.y = a; hl.renderOrder = 4; sceneRoot.add(hl);
  }
  // ふち取りの底とコースター
  const baseR = jarRadiusAt(0.15);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(baseR + 0.06, baseR + 0.16, 0.28, 64), new THREE.MeshPhysicalMaterial({ color: 0xffd9e8, transparent: true, opacity: 0.78, roughness: 0.2, clearcoat: 0.8, depthWrite: false })); base.position.y = 0.12; base.renderOrder = 2; sceneRoot.add(base);
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(baseR + 0.7, baseR + 0.85, 0.09, 64), new THREE.MeshStandardMaterial({ color: 0xffc9dc, roughness: 0.7 })); cushion.position.y = 0.045; cushion.receiveShadow = true; sceneRoot.add(cushion);
  const cushion2 = new THREE.Mesh(new THREE.TorusGeometry(baseR + 0.78, 0.05, 10, 64), new THREE.MeshStandardMaterial({ color: 0xffe9f1, roughness: 0.55 })); cushion2.rotation.x = Math.PI / 2; cushion2.position.y = 0.09; sceneRoot.add(cushion2);
  // 底の小石と水草
  addBowlDecor(sceneRoot, R, H);
  // 水（水位は Worker から届く。変位で上がり、縁まで来たら溢れる）
  addWater(sceneRoot, R, H);
  // capacity line (100%)
  const capY = capacityHeight();
  const cl = new THREE.Mesh(new THREE.TorusGeometry(jarRadiusAt(capY) + 0.02, 0.025, 8, 64), new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0.55 }));
  cl.rotation.x = Math.PI / 2; cl.position.y = capY; cl.renderOrder = 3; sceneRoot.add(cl);
  // cat-ear bucket
  bucket = new THREE.Group();
  const bm = new THREE.MeshStandardMaterial({ color: 0xff9a3c, roughness: 0.42, metalness: 0.08, side: THREE.DoubleSide });
  // 底が大きく開いたねこみみバケツ。注ぎ口（半径 OPEN_R）からねこがまとめて真下(バケツの下向き)に出る。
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
  instCap = 0; ensureCap(4096);
  // 物理（Worker）をこのモードで作り直す
  postW({ t: 'init', opt: { r: M.r, R, H }, demo });
  snapN = 0; resize();
}
function makeGlassMat(opacity) {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffe8f2, roughness: 0.08, metalness: 0.04, transparent: true, opacity,
    side: THREE.DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.06,
    envMapIntensity: 1.3, sheen: 0.25, sheenColor: new THREE.Color(0xffd0e8),
  });
}
function addStudio(root) {
  const wallTex = (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d');
    const gr = g.createRadialGradient(512, 280, 80, 512, 500, 700);
    gr.addColorStop(0, '#fff7ee'); gr.addColorStop(0.55, '#ffe2c8'); gr.addColorStop(1, '#f0c49a');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
    const paw = (x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(255,170,150,0.08)'; g.beginPath(); g.ellipse(0, 8, s * 0.42, s * 0.34, 0, 0, 7); g.fill(); for (const [dx, dy] of [[-0.55, -0.42], [-0.18, -0.62], [0.18, -0.62], [0.55, -0.42]]) { g.beginPath(); g.ellipse(dx * s, dy * s, s * 0.16, s * 0.2, 0, 0, 7); g.fill(); } g.restore(); };
    for (let i = 0; i < 18; i++) paw(80 + Math.random() * 860, 80 + Math.random() * 860, 18 + Math.random() * 22, Math.random() * 6);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  })();
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 30, 64, 1, true, Math.PI * 0.12, Math.PI * 1.76), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95, metalness: 0, side: THREE.BackSide }));
  wall.position.y = 10; wall.receiveShadow = true; root.add(wall);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(24, 64), new THREE.MeshStandardMaterial({ color: 0xf0c8a0, roughness: 0.88, metalness: 0.02 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.02; floor.receiveShadow = true; root.add(floor);
}
/** n 匹ぶん描けるようにインスタンスバッファを倍々で広げる。確保できなければ描ける数だけ描く（物理と数える処理は止めない）。 */
function makeInst(geo, c, attrs) {
  const mesh = new THREE.InstancedMesh(geo, catMat, c);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = 0; mesh.frustumCulled = false;
  geo.setAttribute('aCol1', attrs.col1); geo.setAttribute('aCol2', attrs.col2); geo.setAttribute('aCol3', attrs.col3);
  geo.setAttribute('aParams', attrs.params); geo.setAttribute('aShape', attrs.shape);
  return mesh;
}
function makeAttrs(c) {
  const mk = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(c * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
  return { col1: mk(3), col2: mk(3), col3: mk(3), params: mk(4), shape: mk(4) };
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
/** 机の縁の囲い：瓶と同じ透けるピンクのガラス＋肉球とねこみみ。高さまではたまり、満ちたら溢れる。 */
function pawTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 128);
  const paw = (x, y, s, rot) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = 'rgba(255, 130, 168, 0.55)';
    g.beginPath(); g.ellipse(0, s * 0.15, s * 0.42, s * 0.34, 0, 0, 7); g.fill();
    for (const [dx, dy, rx, ry] of [[-0.55, -0.42, 0.16, 0.2], [-0.18, -0.62, 0.15, 0.22], [0.18, -0.62, 0.15, 0.22], [0.55, -0.42, 0.16, 0.2]]) {
      g.beginPath(); g.ellipse(dx * s, dy * s, rx * s, ry * s, 0, 0, 7); g.fill();
    }
    g.restore();
  };
  paw(48, 70, 22, -0.25); paw(128, 52, 18, 0.15); paw(208, 74, 20, 0.35);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function addTableFence(root, tw, td) {
  const hw = tw / 2, hd = td / 2, H = FENCE_H, thick = 0.09;
  const glass = makeGlassMat(0.22); glass.map = pawTex(); glass.map.repeat.set(tw / 2.2, 1);
  const glassZ = makeGlassMat(0.22); glassZ.map = pawTex(); glassZ.map.repeat.set(td / 2.2, 1);
  const pink = new THREE.MeshPhysicalMaterial({ color: 0xffc3d8, roughness: 0.28, metalness: 0.1, clearcoat: 0.65, clearcoatRoughness: 0.18 });
  const pinkLt = new THREE.MeshStandardMaterial({ color: 0xffd0e0, roughness: 0.4, metalness: 0.06 });
  const wood = new THREE.MeshStandardMaterial({ color: 0xc98b52, roughness: 0.6, metalness: 0.04 });
  const addPanel = (w, d, x, z, mat) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), mat);
    p.position.set(x, H / 2, z); p.renderOrder = 2; root.add(p);
  };
  addPanel(tw + thick, thick, 0, hd + thick / 2, glassZ);
  addPanel(tw + thick, thick, 0, -(hd + thick / 2), glassZ);
  addPanel(thick, td + thick, hw + thick / 2, 0, glass);
  addPanel(thick, td + thick, -(hw + thick / 2), 0, glass);
  const rail = (len, x, z, rotY) => {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, len, 20), pink);
    top.rotation.z = Math.PI / 2; top.rotation.y = rotY; top.position.set(x, H, z); top.castShadow = true; root.add(top);
    const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, len, 16), wood);
    bot.rotation.z = Math.PI / 2; bot.rotation.y = rotY; bot.position.set(x, 0.07, z); bot.castShadow = true; root.add(bot);
  };
  rail(tw + 0.12, 0, hd + thick / 2, 0);
  rail(tw + 0.12, 0, -(hd + thick / 2), 0);
  rail(td + 0.12, hw + thick / 2, 0, Math.PI / 2);
  rail(td + 0.12, -(hw + thick / 2), 0, Math.PI / 2);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const x = sx * (hw + thick / 2), z = sz * (hd + thick / 2);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, H + 0.08, 16), pink); post.position.set(x, H / 2 + 0.02, z); post.castShadow = true; root.add(post);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), pinkLt); cap.position.set(x, H + 0.08, z); root.add(cap);
    for (const e of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 12), pink);
      ear.position.set(x + e * 0.1, H + 0.24, z); ear.rotation.z = -e * 0.35; ear.rotation.y = Math.PI / 4; root.add(ear);
    }
  }
}
function capacityHeight() { // 鉢の容積が capacity 匹（充填率 ~58%）になる高さ
  const need = M.capacity * (4 / 3) * Math.PI * M.r ** 3 / 0.58;
  let lo = 0.2, hi = M.H;
  for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (bowlVolumeTo(mid, M.R, M.H) < need) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
function addBowlDecor(root, R, H) {
  const cols = [0xc9a27a, 0x8ebf8e, 0xd27a6a, 0x9bb7d4, 0xe8c97a];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.3, rr = bowlRadiusAt(0.25, R, H) * (0.15 + (i % 5) * 0.12);
    const stone = new THREE.Mesh(new THREE.SphereGeometry(0.12 + (i % 4) * 0.04, 10, 8), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.85 }));
    stone.scale.set(1.2, 0.55, 1.0); stone.position.set(Math.cos(a) * rr, 0.26, Math.sin(a) * rr); stone.castShadow = true; root.add(stone);
  }
  for (const [ang, h, col] of [[0.6, 1.1, 0x3fa36a], [2.4, 0.85, 0x2e8b57], [4.1, 1.25, 0x5cbc7a]]) {
    const weed = new THREE.Mesh(new THREE.ConeGeometry(0.08, h, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 }));
    const wr = bowlRadiusAt(0.3, R, H) * 0.35;
    weed.position.set(Math.cos(ang) * wr, 0.28 + h / 2, Math.sin(ang) * wr); root.add(weed);
  }
}
function makeWaterMat() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uWaterY: { value: 1 }, uColor: { value: new THREE.Color(0x3db8d9) } },
    vertexShader: /* glsl */`varying vec3 vW; varying vec3 vN; varying vec3 vV;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`uniform vec3 uColor; uniform float uWaterY; varying vec3 vW; varying vec3 vN; varying vec3 vV;
      void main(){ if (vW.y > uWaterY + 0.01) discard;
        vec3 n = normalize(vN); vec3 v = normalize(vV);
        float fres = pow(1.0 - max(dot(n, v), 0.0), 2.4);
        float depth = clamp((uWaterY - vW.y) / 4.0, 0.0, 1.0);
        vec3 col = mix(uColor * 1.15, uColor * 0.45, depth);
        float a = 0.22 + depth * 0.28 + fres * 0.35;
        gl_FragColor = vec4(col, a);
      }`,
  });
}
function addWater(root, R, H) {
  waterY = H * WATER_BASE;
  const prof = [];
  for (let i = 0; i <= 40; i++) { const y = 0.2 + (H - 0.2) * i / 40; prof.push(new THREE.Vector2(Math.max(0.05, bowlRadiusAt(y, R, H) - 0.04), y)); }
  waterMat = makeWaterMat(); waterMat.uniforms.uWaterY.value = waterY;
  waterBody = new THREE.Mesh(new THREE.LatheGeometry(prof, 72), waterMat); waterBody.renderOrder = 3; root.add(waterBody);
  const surfMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0xa8e7ff) } },
    vertexShader: /* glsl */`uniform float uTime; varying vec2 vUv; varying float vW;
      void main(){ vUv = uv; vec3 p = position; p.y += sin(uv.x * 18.0 + uTime * 2.2) * 0.035 + sin(uv.y * 16.0 + uTime * 1.7) * 0.025; vW = p.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: /* glsl */`uniform vec3 uColor; varying vec2 vUv; varying float vW;
      void main(){ float fres = 0.35 + 0.4 * pow(abs(vUv.y), 0.4); gl_FragColor = vec4(uColor, 0.38 + fres * 0.15); }`,
  });
  waterSurf = new THREE.Mesh(new THREE.CircleGeometry(bowlRadiusAt(waterY, R, H) - 0.05, 72), surfMat);
  waterSurf.rotation.x = -Math.PI / 2; waterSurf.position.y = waterY; waterSurf.renderOrder = 4; root.add(waterSurf);
  const bgeo = new THREE.SphereGeometry(1, 10, 8);
  const bmat = new THREE.MeshPhysicalMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0.45, roughness: 0.1, clearcoat: 1, depthWrite: false });
  bubbles = new THREE.InstancedMesh(bgeo, bmat, 90); bubbles.frustumCulled = false; bubbles.renderOrder = 5; root.add(bubbles);
  bubblePhase = new Float32Array(90);
  for (let i = 0; i < 90; i++) bubblePhase[i] = Math.random() * 100;
  splashPool = [];
  for (let i = 0; i < 8; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 8, 24), new THREE.MeshBasicMaterial({ color: 0xc8f2ff, transparent: true, opacity: 0, depthWrite: false }));
    ring.rotation.x = Math.PI / 2; ring.visible = false; ring.userData = { t: 0, life: 0 }; root.add(ring); splashPool.push(ring);
  }
}
function spawnSplash(x, z) {
  const ring = splashPool.find((s) => !s.visible || s.userData.life <= 0); if (!ring) return;
  ring.visible = true; ring.position.set(x, waterY + 0.02, z); ring.scale.set(0.4, 0.4, 0.4);
  ring.material.opacity = 0.7; ring.userData.life = 1; ring.userData.t = 0;
}
function updateWater(dt, now) {
  if (!waterBody || !M) return;
  const { R, H } = M;
  waterMat.uniforms.uWaterY.value = waterY; waterMat.uniforms.uTime.value = now;
  if (waterSurf.material.uniforms) waterSurf.material.uniforms.uTime.value = now;
  const sr = Math.max(0.2, bowlRadiusAt(waterY, R, H) - 0.05);
  waterSurf.scale.set(sr / (waterSurf.geometry.parameters.radius || sr), 1, sr / (waterSurf.geometry.parameters.radius || sr));
  waterSurf.position.y = waterY;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 90; i++) {
    const ph = bubblePhase[i];
    const t = now * 0.00035 + ph;
    const y = 0.3 + ((t * (0.6 + (ph % 1) * 0.8)) % Math.max(0.4, waterY - 0.35));
    const a = ph * 5.1 + y * 0.4, rad = bowlRadiusAt(y, R, H) * (0.15 + (ph % 1) * 0.55);
    const sc = 0.04 + (ph % 1) * 0.06;
    dummy.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); dummy.scale.setScalar(sc); dummy.updateMatrix();
    bubbles.setMatrixAt(i, dummy.matrix);
  }
  bubbles.instanceMatrix.needsUpdate = true;
  for (const ring of splashPool) {
    if (!ring.visible) continue;
    ring.userData.t += dt; ring.userData.life -= dt * 1.6;
    const k = 0.5 + ring.userData.t * 2.2; ring.scale.set(k, k, k);
    ring.material.opacity = Math.max(0, ring.userData.life) * 0.65;
    ring.position.y = waterY + 0.03;
    if (ring.userData.life <= 0) ring.visible = false;
  }
}


/* ---------- camera fit ---------- */
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, M.dpr));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const top = M.H + BUCKET_UP + 1.45, bottom = -0.55, halfW = Math.max(M.R * 1.35 + 1.15, bowlRadiusAt(M.H * 0.4, M.R, M.H) * 0.85 + 0.4);
  const cy = (top + bottom) / 2 - 0.2, hh = (top - bottom) / 2;
  const vt = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const portrait = w < h;
  const dist = Math.max(hh / vt, halfW / (vt * camera.aspect)) * (portrait ? 1.0 : 1.04) + M.R;
  camera.position.set(0, cy + dist * 0.16, dist); camera.lookAt(0, cy - 0.1, 0); camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

/* ---------- state ---------- */
let state = 'title', runStart = 0, lastT = 0, autoPour = true, bucketX = 0, bucketTarget = 0, keyDir = 0, bucketVel = 0, bucketRot = 0, stepsPerSec = 0, totalSteps = 0, snapN = 0, catsPerSec = 0, rateWinT = 0, rateWinP = 0, lastPlop = 0, plopP = 0, workerDone = false;
let inside = 0, poured = 0, runKinds = new Set(), nextMilestone = 0, prevBest = 0, bestBroken = false, token = null, fpsEma = 60;
let lastSample = [];
let fpsSamples = 0, fpsSum = 0, deviceName = '判定中…', lastTick = 0, newKindToast = 0;
detectDevice().then((d) => { deviceName = d; $('device-name').textContent = d; });

/* ---------- physics worker ---------- */
const worker = new Worker(new URL('./physics-worker.js?v=20261206192552', import.meta.url), { type: 'module' });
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
}
function isSwimming(x, y, z) {
  if (!M || y > waterY + M.r) return false;
  const rad = bowlRadiusAt(Math.max(0, y), M.R, M.H) - 0.02;
  return y > 0.12 && y < M.H + M.r && x * x + z * z < rad * rad;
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
function applySnap(m) {
  const _t0 = performance.now();
  const n = m.n, pose = m.pose, ids = m.ids;
  lastSample = [];
  for (let i = 0; i < Math.min(n, 16); i++) lastSample.push({ x: pose[i * 7], y: pose[i * 7 + 1], z: pose[i * 7 + 2] });
  if (m.mode === 'run' || state === 'run') { poured = m.poured; }
  inside = m.inside; totalSteps = m.steps; stepsPerSec = m.sps;
  if (m.waterY != null) waterY = m.waterY; if (m.swimN != null) snapSwim = m.swimN;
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
  catsHi.count = nH; catsLo.count = nL; snapN = n; snapDirty = true;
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
  for (const at of [attrs.col1, attrs.col2, attrs.col3, attrs.params, attrs.shape]) { at.clearUpdateRanges(); at.addUpdateRange(0, count * at.itemSize); at.needsUpdate = true; }
}
/** 描画直前に1回だけ GPU へ送る（1フレームに複数の姿勢が届いても取りこぼさない） */
function flushInstances() {
  if (!snapDirty || !catsHi) return; snapDirty = false;
  flushOne(catsHi, attrHi, catsHi.count);
  flushOne(catsLo, attrLo, catsLo ? catsLo.count : 0);
}
function clearCats() { if (catsHi) catsHi.count = 0; if (catsLo) catsLo.count = 0; if (slotId.length) slotId.fill(SLOT_EMPTY); snapN = 0; }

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
  if (!autoPour) toggleAuto();
  updateHud(RUN_SEC);
  rank.startRun(curMode).then((r) => { if (r && r.ok) token = r.token; else token = null; });
  const cd = $('countdown'); cd.classList.add('show');
  const seq = ['3', '2', '1', 'START!'];
  seq.forEach((s, i) => setTimeout(() => {
    if (state !== 'count') return;
    cd.innerHTML = `<span class="cd-num ${i === 3 ? 'go' : ''}">${s}</span>`; fx.beep(i === 3 ? 0 : 1);
    if (i === 3) { fx.confetti(60, innerWidth / 2, innerHeight * 0.4); setTimeout(() => cd.classList.remove('show'), 600); state = 'run'; runStart = performance.now(); rateWinT = runStart; rateWinP = 0; postW({ t: 'start', auto: autoPour }); fx.meow(); }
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
  $('hud-rate').textContent = Math.round(catsPerSec) + '匹/秒・' + Math.round(stepsPerSec) + ' step/秒';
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

/* ---------- main loop (描画とUIだけ。物理は Worker が別スレッドで全力で回している) ---------- */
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
  if (bucket) { bucket.position.x = bucketX; bucket.rotation.z = bucketRot; bucket.position.y = M.H + BUCKET_UP + Math.sin(now / 400) * 0.04; postW({ t: 'bucket', x: bucketX, y: bucket.position.y, rot: bucketRot, vel: bucketVel }); }
  let left = RUN_SEC;
  if (state === 'run') { left = Math.max(0, RUN_SEC - (performance.now() - runStart) / 1000); fpsSum += Math.min(1 / dt, 1000); fpsSamples++; } // timer = real wall clock
  catMat.uniforms.uTime.value = now / 1000; catMat.uniforms.uAnimFrom.value = 0;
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
window.__nb = { get state() { return state; }, get inside() { return inside; }, get poured() { return poured; }, get cats() { return snapN; }, get hi() { return catsHi ? catsHi.count : 0; }, get lo() { return catsLo ? catsLo.count : 0; }, get rate() { return catsPerSec; }, get sps() { return stepsPerSec; }, get ticks() { return totalSteps; }, get phys() { return physVersion; }, get waterY() { return waterY; }, get swim() { return snapSwim; }, perf, get bucketRot() { return bucketRot; }, get device() { return deviceName; }, get token() { return token; }, kindInfo , get camera() { return camera; }, get sample() { return lastSample; }, hideWater() { if (waterBody) waterBody.visible = false; if (waterSurf) waterSurf.visible = false; if (bubbles) bubbles.visible = false; for (const r of splashPool) r.visible = false; } };
