// ねこ瓶ベンチ β — 3D ねこ注ぎベンチマーク (three.js + cannon-es)
import * as THREE from './vendor/three.module.min.js';
import * as CANNON from './vendor/cannon-es.js';
import { BUILD_TIME } from './version.js?v=20261206133735';
import { kindInfo, makeFaceAtlas, makeCatGeometry, makeCatMaterial, FACES, MOTIONS } from './cats.js?v=20261206133735';
import * as fx from './fx.js?v=20261206133735';
import { detectDevice, isMobileLike } from './device.js?v=20261206133735';
import * as rank from './rank.js?v=20261206133735';

const $ = (id) => document.getElementById(id);
const RUN_SEC = 60;
// 容量と注ぎ量の調整値（説明ページにも記載）。
// ・物理は「1ティック = 固定 1/60 秒を1回だけ」。1フレームに最大1ティック（120Hz画面でも毎秒60ティックが上限）。
// ・遅い端末の取り戻し（経過時間ぶんまとめて注ぐ・物理を複数回まわす）は一切しない。
//   → 処理が重くてティックが進まない端末は、本当の60秒のあいだに注げる数がそのまま少なくなる。
// ・1ティックあたりの注ぐ量は、直近ティックの処理時間(物理+描画CPU)とフレーム間隔に余裕がある間だけ増え、苦しいと減る。
// ・今の最新端末で容量の約70%（モバイル約490匹 / PC約700匹）になるよう調整。もっと速い未来の端末はあふれる。
const MODES = {
  mobile: { key: 'mobile', label: 'モバイル版', sub: 'ミニねこ・スマホ最適化', capacity: 700, r: 0.3, R: 2.4, H: 9.4, maxBodies: 1500, r0: 0.05, accel: 0.003, rmax: 0.4, dpr: 2, anim: 320 },
  pc: { key: 'pc', label: 'PC版', sub: '超ミニねこ・大容量', capacity: 1000, r: 0.22, R: 2.4, H: 6.0, maxBodies: 2200, r0: 0.08, accel: 0.004, rmax: 0.6, dpr: 1.5, anim: 480 },
};
const MILESTONES = [30, 50, 100, 150, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1200];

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
let M = MODES.mobile, world, sceneRoot, cats, bucket, bodies = [], catShape, catScale = [];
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
  // glass jar
  const glassMat = new THREE.MeshPhongMaterial({ color: 0xe8f6ff, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0.17, side: THREE.DoubleSide, depthWrite: false });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.08, R + 0.08, H, 48, 1, true), glassMat); wall.position.y = H / 2; wall.renderOrder = 2; sceneRoot.add(wall);
  const rimMat = new THREE.MeshPhongMaterial({ color: 0xf4fbff, specular: 0xffffff, shininess: 150, transparent: true, opacity: 0.55 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R + 0.08, 0.09, 8, 48), rimMat); rim.rotation.x = Math.PI / 2; rim.position.y = H; rim.renderOrder = 3; sceneRoot.add(rim);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.12, R + 0.16, 0.25, 48), new THREE.MeshPhongMaterial({ color: 0xdff0f7, transparent: true, opacity: 0.6, shininess: 100 })); base.position.y = 0.125; base.renderOrder = 2; sceneRoot.add(base);
  for (const [a, w, o] of [[-0.55, 0.16, 0.35], [-0.38, 0.06, 0.25], [0.6, 0.08, 0.18]]) {
    const hl = new THREE.Mesh(new THREE.PlaneGeometry(w, H * 0.86), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, depthWrite: false }));
    hl.position.set(Math.sin(a) * (R + 0.1), H * 0.5, Math.cos(a) * (R + 0.1)); hl.rotation.y = a; hl.renderOrder = 4; sceneRoot.add(hl);
  }
  // capacity line (100%)
  const capY = capacityHeight();
  const cl = new THREE.Mesh(new THREE.TorusGeometry(R + 0.09, 0.025, 4, 64), new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0.55 }));
  cl.rotation.x = Math.PI / 2; cl.position.y = capY; cl.renderOrder = 3; sceneRoot.add(cl);
  // cat-ear bucket
  bucket = new THREE.Group();
  const bm = new THREE.MeshLambertMaterial({ color: 0xff9a3c, side: THREE.DoubleSide });
  const pail = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.68, 1.05, 24, 1, true), bm); bucket.add(pail);
  const bot = new THREE.Mesh(new THREE.CircleGeometry(0.68, 24), bm); bot.rotation.x = Math.PI / 2; bot.position.y = -0.52; bucket.add(bot);
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 6, 24), new THREE.MeshLambertMaterial({ color: 0xffc27a })); brim.rotation.x = Math.PI / 2; brim.position.y = 0.52; bucket.add(brim);
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 4), bm); ear.position.set(s * 0.62, 0.75, -0.1); ear.rotation.z = -s * 0.35; bucket.add(ear); const inner = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 4), new THREE.MeshLambertMaterial({ color: 0xffc0cb })); inner.position.set(s * 0.62, 0.7, 0.05); inner.rotation.z = -s * 0.35; bucket.add(inner); }
  const fc = document.createElement('canvas'); fc.width = 128; fc.height = 64; const fg = fc.getContext('2d'); fg.strokeStyle = '#5a3116'; fg.lineWidth = 6; fg.lineCap = 'round';
  fg.beginPath(); fg.arc(36, 28, 10, Math.PI * 1.1, Math.PI * 1.9); fg.stroke(); fg.beginPath(); fg.arc(92, 28, 10, Math.PI * 1.1, Math.PI * 1.9); fg.stroke(); fg.beginPath(); fg.arc(56, 40, 8, 0.2, Math.PI - 0.2); fg.arc(72, 40, 8, 0.2, Math.PI - 0.2); fg.stroke();
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: ft, transparent: true })); face.position.set(0, 0.0, 0.84); face.rotation.x = -0.24; bucket.add(face);
  bucket.position.set(0, H + 2.3, 0); sceneRoot.add(bucket);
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
  bodies = []; catScale = [];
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
  const top = M.H + 3.3, bottom = -0.5, halfW = M.R * 1.25 + 1.1;
  const cy = (top + bottom) / 2 - 0.2, hh = (top - bottom) / 2;
  const vt = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const portrait = w < h;
  const dist = Math.max(hh / vt, halfW / (vt * camera.aspect)) * (portrait ? 1.0 : 1.04) + M.R;
  camera.position.set(0, cy + dist * 0.16, dist); camera.lookAt(0, cy - 0.1, 0); camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

/* ---------- state ---------- */
let state = 'title', runStart = 0, lastT = 0, spawnAcc = 0, rate = 3, autoPour = true, bucketX = 0, bucketTarget = 0, keyDir = 0;
let inside = 0, runKinds = new Set(), nextMilestone = 0, prevBest = 0, bestBroken = false, token = null, fpsEma = 60, workEma = 4, intervalEma = 16.7, ctlTicks = 0, ctlWork = 0, tickBudget = 0, runTicks = 0, ticksPerSec = 60;
let fpsSamples = 0, fpsSum = 0, deviceName = '判定中…', animLimit = 300, simTime = 0, lastTick = 0, newKindToast = 0;
detectDevice().then((d) => { deviceName = d; $('device-name').textContent = d; });

function clearCats() { for (const b of bodies) world.removeBody(b); bodies = []; catScale = []; cats.count = 0; }
const _c = new THREE.Color();
function spawnCat() {
  const n = bodies.length; if (n >= M.maxBodies) return;
  const kid = (Math.random() * 1000) | 0, k = kindInfo(kid);
  const b = new CANNON.Body({ mass: 1, shape: catShape, linearDamping: 0.05, angularDamping: 0.35, allowSleep: true, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.7 });
  const a = Math.random() * Math.PI * 2, rr = Math.random() * 0.45;
  b.position.set(bucketX + Math.cos(a) * rr + 0.25, M.H + 1.7 + Math.random() * 0.3, Math.sin(a) * rr);
  b.velocity.set((Math.random() - 0.5) * 1.2, -3 - Math.random() * 1.5, (Math.random() - 0.5) * 1.2);
  b.angularVelocity.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
  b.quaternion.setFromEuler(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
  world.addBody(b); bodies.push(b);
  _c.setHex(k.c1); instCol1.setXYZ(n, _c.r, _c.g, _c.b);
  _c.setHex(k.c2); instCol2.setXYZ(n, _c.r, _c.g, _c.b);
  _c.setHex(k.c3); instCol3.setXYZ(n, _c.r, _c.g, _c.b);
  instParams.setXYZW(n, k.pattern, (Math.random() * FACES.length) | 0, (Math.random() * MOTIONS.length) | 0, k.accMask);
  instShape.setXYZW(n, k.ear, k.tail, k.width, Math.random());
  catScale.push(M.r * (0.98 + Math.random() * 0.08));
  for (const at of [instCol1, instCol2, instCol3, instParams, instShape]) at.needsUpdate = true;
  cats.count = n + 1;
  if (state === 'run') {
    runKinds.add(kid);
    if (!dex[kid]) { dex[kid] = 1; dexCount++; dexDirty = true; const now = performance.now(); if (now - newKindToast > 700) { newKindToast = now; toastKind(k); } }
    fx.plop();
  }
}
function removeCat(i) { // swap-remove keeps the instance arrays packed
  const last = bodies.length - 1;
  world.removeBody(bodies[i]);
  if (i !== last) {
    bodies[i] = bodies[last]; catScale[i] = catScale[last];
    for (const at of [instCol1, instCol2, instCol3, instParams, instShape]) { const s = at.itemSize; for (let k = 0; k < s; k++) at.array[i * s + k] = at.array[last * s + k]; at.needsUpdate = true; }
  }
  bodies.pop(); catScale.pop(); cats.count = bodies.length;
}
function syncInstances() {
  const arr = cats.instanceMatrix.array; const R2 = (M.R - 0.02) ** 2, top = M.H + M.r * 0.5; let cnt = 0;
  for (let i = bodies.length - 1; i >= 0; i--) {
    const b = bodies[i], p = b.position;
    if (p.y < -3) { removeCat(i); continue; }
  }
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i], p = b.position, q = b.quaternion, s = catScale[i] * 1.08;
    const x = q.x, y = q.y, z = q.z, w = q.w, x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
    const o = i * 16;
    arr[o] = (1 - (yy + zz)) * s; arr[o + 1] = (xy + wz) * s; arr[o + 2] = (xz - wy) * s; arr[o + 3] = 0;
    arr[o + 4] = (xy - wz) * s; arr[o + 5] = (1 - (xx + zz)) * s; arr[o + 6] = (yz + wx) * s; arr[o + 7] = 0;
    arr[o + 8] = (xz + wy) * s; arr[o + 9] = (yz - wx) * s; arr[o + 10] = (1 - (xx + yy)) * s; arr[o + 11] = 0;
    arr[o + 12] = p.x; arr[o + 13] = p.y; arr[o + 14] = p.z; arr[o + 15] = 1;
    if (p.y > 0.2 && p.y < top && p.x * p.x + p.z * p.z < R2) cnt++;
  }
  cats.instanceMatrix.clearUpdateRanges(); cats.instanceMatrix.needsUpdate = true;
  inside = cnt;
}

/* ---------- input: move the bucket ---------- */
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
function pointerToX(e) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  if (ray.ray.intersectPlane(plane, hit)) bucketTarget = THREE.MathUtils.clamp(hit.x, -M.R * 1.25, M.R * 1.25);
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
  inside = 0; runKinds = new Set(); nextMilestone = 0; bestBroken = false; prevBest = bests[curMode] || 0; token = null;
  rate = M.r0; spawnAcc = 0; runTicks = 0; tickBudget = 0; ctlTicks = 0; ctlWork = 0; bucketX = bucketTarget = 0; fpsSum = 0; fpsSamples = 0; simTime = 0;
  if (!autoPour) toggleAuto();
  updateHud(RUN_SEC);
  rank.startRun(curMode).then((r) => { if (r && r.ok) token = r.token; else token = null; });
  const cd = $('countdown'); cd.classList.add('show');
  const seq = ['3', '2', '1', 'START!'];
  seq.forEach((s, i) => setTimeout(() => {
    if (state !== 'count') return;
    cd.innerHTML = `<span class="cd-num ${i === 3 ? 'go' : ''}">${s}</span>`; fx.beep(i === 3 ? 0 : 1);
    if (i === 3) { fx.confetti(60, innerWidth / 2, innerHeight * 0.4); setTimeout(() => cd.classList.remove('show'), 600); state = 'run'; runStart = performance.now(); tickWindowStart = runStart; tickWindowCount = 0; fx.meow(); }
  }, i * 850));
}

function updateHud(left) {
  $('hud-count').textContent = inside;
  const pct = Math.round((inside / M.capacity) * 100);
  $('hud-pct').textContent = pct + '%'; $('hud-bar').style.width = Math.min(100, pct) + '%'; $('hud-bar').classList.toggle('over', pct >= 100);
  $('hud-kinds').textContent = `${dexCount}/1000種`; $('hud-run-kinds').textContent = `今回 ${runKinds.size}種`;
  $('hud-time').textContent = left.toFixed(1); $('hud-time').classList.toggle('hurry', left <= 10);
  $('hud-best').textContent = Math.max(prevBest, bestBroken ? inside : 0) + '匹';
  $('hud-fps').textContent = Math.round(fpsEma) + ' FPS';
  $('hud-rate').textContent = (rate * ticksPerSec).toFixed(1) + '匹/秒・' + Math.round(ticksPerSec) + 'tick';
}

async function finishRun() {
  state = 'result';
  const score = inside, kinds = runKinds.size, avgFps = fpsSamples ? Math.round(fpsSum / fpsSamples) : 0;
  saveDex();
  const isNew = score > prevBest;
  setBest(curMode, score);
  fx.whistle(); popBanner('しゅうりょう！', 'end', 1400);
  $('r-score').textContent = score; $('r-pct').textContent = Math.round((score / M.capacity) * 100) + '%';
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

/* ---------- main loop ---------- */
// 1フレームに最大1ティック。ティック = 物理1ステップ(固定1/60秒) + その分の注ぎ。遅れの取り戻しはしない。
const FIXED = 1 / 60;
let tickWindowStart = 0, tickWindowCount = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const t0 = performance.now();
  const dtMs = lastT ? Math.min(250, now - lastT) : 16.7; lastT = now; const dt = dtMs / 1000;
  if (dt > 0) { fpsEma += (1 / dt - fpsEma) * 0.05; intervalEma += (dtMs - intervalEma) * 0.1; }
  // bucket (visual input only; does not affect timing)
  keyDir = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
  if (keyDir) bucketTarget = THREE.MathUtils.clamp(bucketTarget + keyDir * 6 * dt, -M.R * 1.25, M.R * 1.25);
  bucketX += (bucketTarget - bucketX) * Math.min(1, dt * 12);
  if (bucket) { bucket.position.x = bucketX; bucket.rotation.z = (state === 'run' && autoPour ? -0.55 : -0.15) + Math.sin(now / 160) * (state === 'run' && autoPour ? 0.06 : 0.02); bucket.position.y = M.H + 2.3 + Math.sin(now / 400) * 0.05; }
  let left = RUN_SEC;
  if (state === 'run') left = Math.max(0, RUN_SEC - (now - runStart) / 1000); // timer = real wall clock
  // tick gate: caps fast/high-refresh screens at 60 ticks/s; never more than ONE tick per frame (no catch-up)
  tickBudget = Math.min(1, tickBudget + dt * 60 + 0.02);
  const tick = tickBudget >= 1;
  if (tick && world) {
    tickBudget -= 1;
    if (state === 'run' && left > 0) {
      runTicks++; tickWindowCount++;
      fpsSum += Math.min(1 / dt, 240); fpsSamples++;
      if (autoPour) { spawnAcc += rate; while (spawnAcc >= 1) { spawnCat(); spawnAcc -= 1; } }
    }
    world.step(FIXED); // exactly one fixed step — a slow device simulates (and pours) in slow motion
    syncInstances();
  }
  if (world) { catMat.uniforms.uTime.value = now / 1000; catMat.uniforms.uAnimFrom.value = Math.max(0, bodies.length - animLimit); }
  if (state === 'run') {
    if (prevBest > 0 && !bestBroken && inside > prevBest) { bestBroken = true; fx.fanfare(); fx.fireworks(4); fx.confetti(120, innerWidth / 2, innerHeight * 0.3, 1.2); popBanner('🎉 ベスト更新！ 🎉', 'best', 2600); }
    while (nextMilestone < MILESTONES.length && inside >= MILESTONES[nextMilestone]) { const m = MILESTONES[nextMilestone++]; popBanner(`${m}匹突破！`, 'ms', 1300); fx.chime(); fx.confetti(40, innerWidth / 2, innerHeight * 0.35, 0.8); }
    if (now - tickWindowStart >= 1000) { ticksPerSec = tickWindowCount * 1000 / (now - tickWindowStart || 1000); tickWindowCount = 0; tickWindowStart = now; }
    if (now - lastTick > 100) { updateHud(left); lastTick = now; }
    if (left <= 0) { updateHud(0); finishRun(); }
  }
  renderer.render(scene, camera);
  if (tick) {
    const work = performance.now() - t0; workEma += (work - workEma) * 0.08;
    if (state === 'run') {
      // adaptive pour amount per tick = the benchmark: grows only while this device has headroom
      ctlWork += work; ctlTicks++;
      if (ctlTicks >= 15) {
        const load = ctlWork / ctlTicks / 16.7;
        if (load < 0.6 && intervalEma < 19) rate = Math.min(M.rmax, rate + M.accel * (1 - load / 0.6));
        else if (load > 0.9 || intervalEma > 22) rate = Math.max(0.02, rate * 0.85);
        animLimit = load > 0.8 || intervalEma > 22 ? Math.max(60, animLimit * 0.85) : Math.min(M.anim, animLimit + 20);
        ctlTicks = 0; ctlWork = 0;
      }
    }
  }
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
window.__nb = { get state() { return state; }, get inside() { return inside; }, get cats() { return bodies.length; }, get rate() { return rate; }, get ticks() { return runTicks; }, get device() { return deviceName; }, get token() { return token; }, kindInfo };
