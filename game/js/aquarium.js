// ねこ瓶ベンチ — 水族館の水槽（描画専用）。ガラスの大水槽・砂・岩・サンゴ・海藻・泡・光の筋・コースティクス・たくさんの魚。
// 魚は物理に一切関わらない（描画側だけで動く）ので、注ぐ数・ステップ数・スコアには影響しない。
// 物理の水槽（箱＋岩の球）は physics-core.js の createSim が作り、寸法（tankDims / tankDecor）はここと共通。
import * as THREE from './vendor/three.module.min.js';
import { FLOOR_Y, RIM_GAP, WATER_BASE, FENCE_H, LEDGE, tankDecor, tableSize } from './physics-core.js?v=20261206201824';

const mulberry = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- textures ---------- */
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}
const sandTexture = () => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#e9d5a8'; g.fillRect(0, 0, w, h);
  const R = mulberry(7);
  for (let i = 0; i < 2600; i++) { const v = R(); g.fillStyle = v < 0.5 ? `rgba(180,150,100,${0.08 + R() * 0.16})` : `rgba(255,248,225,${0.1 + R() * 0.25})`; g.fillRect(R() * w, R() * h, 1 + R() * 2.4, 1 + R() * 2.4); }
  for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(190,160,110,${0.06 + R() * 0.08})`; g.lineWidth = 2 + R() * 4; g.beginPath(); const y = R() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / 40 + i) * 5); g.stroke(); }
}, true);
const cabinetTexture = () => canvasTex(512, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#46689a'); gr.addColorStop(1, '#2d4b78'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const R = mulberry(11);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(20,40,80,${0.08 + R() * 0.14})`; g.lineWidth = 0.8 + R() * 2.2; g.beginPath(); const y = R() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 20) g.lineTo(x, y + Math.sin(x / 55 + i) * 3); g.stroke(); }
  g.fillStyle = 'rgba(255,170,200,0.55)'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6);
}, true);
const ledgeTexture = () => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#3a5a8c'; g.fillRect(0, 0, w, h);
  const R = mulberry(21);
  for (let i = 0; i < 120; i++) { g.strokeStyle = `rgba(20,40,80,${0.07 + R() * 0.12})`; g.lineWidth = 1 + R() * 2.4; g.beginPath(); const y = R() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 20) g.lineTo(x, y + Math.sin(x / 50 + i) * 3); g.stroke(); }
}, true);
const roomTexture = () => canvasTex(1024, 1024, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2c5a8a'); gr.addColorStop(0.55, '#1b3d66'); gr.addColorStop(1, '#10243f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (const [x, y, rad, a] of [[300, 120, 320, 0.22], [760, 90, 300, 0.2], [520, 400, 460, 0.12]]) { const rg = g.createRadialGradient(x, y, 0, x, y, rad); rg.addColorStop(0, `rgba(150,220,255,${a})`); rg.addColorStop(1, 'rgba(150,220,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, w, h); }
  const R = mulberry(5);
  for (let i = 0; i < 16; i++) { const x = R() * w, y = 120 + R() * (h - 200), s = 16 + R() * 20, a = R() * 6; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(255,170,200,0.07)'; g.beginPath(); g.ellipse(0, 8, s * 0.42, s * 0.34, 0, 0, 7); g.fill(); for (const [dx, dy] of [[-0.55, -0.42], [-0.18, -0.62], [0.18, -0.62], [0.55, -0.42]]) { g.beginPath(); g.ellipse(dx * s, dy * s, s * 0.16, s * 0.2, 0, 0, 7); g.fill(); } g.restore(); }
});
function pawTex() {
  return canvasTex(256, 128, (g) => {
    const paw = (x, y, s, rot) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = 'rgba(255, 130, 168, 0.6)'; g.beginPath(); g.ellipse(0, s * 0.15, s * 0.42, s * 0.34, 0, 0, 7); g.fill(); for (const [dx, dy, rx, ry] of [[-0.55, -0.42, 0.16, 0.2], [-0.18, -0.62, 0.15, 0.22], [0.18, -0.62, 0.15, 0.22], [0.55, -0.42, 0.16, 0.2]]) { g.beginPath(); g.ellipse(dx * s, dy * s, rx * s, ry * s, 0, 0, 7); g.fill(); } g.restore(); };
    paw(48, 70, 22, -0.25); paw(128, 52, 18, 0.15); paw(208, 74, 20, 0.35);
  }, true);
}

/* ---------- merge helper ---------- */
function mergeParts(list) {
  let nv = 0, ni = 0;
  for (const [g] of list) { nv += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), part = new Float32Array(nv), idx = new Uint32Array(ni);
  let vo = 0, io = 0;
  for (const [g, id] of list) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, vo * 3); nor.set(g.attributes.normal.array, vo * 3); part.fill(id, vo, vo + n);
    const gi = g.index.array; for (let k = 0; k < gi.length; k++) idx[io + k] = gi[k] + vo;
    vo += n; io += gi.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aPart', new THREE.BufferAttribute(part, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

/* ---------- fish ---------- */
// 部位: 0 からだ, 1 尾びれ, 2 背びれ, 3 むなびれ, 4 目(白), 5 ひとみ, 6 しりびれ, 7 ほっぺ
export function makeFishGeometry() {
  const L = [];
  const shapeGeo = (sh, seg = 6) => { const g = new THREE.ShapeGeometry(sh, seg); g.computeVertexNormals(); return g; };
  const body = new THREE.SphereGeometry(0.5, 18, 12); body.scale(1, 0.6, 0.46); L.push([body, 0]);
  const tail = new THREE.Shape(); tail.moveTo(0, 0); tail.quadraticCurveTo(-0.14, 0.07, -0.33, 0.31); tail.quadraticCurveTo(-0.24, 0.0, -0.33, -0.31); tail.quadraticCurveTo(-0.14, -0.07, 0, 0);
  L.push([shapeGeo(tail).translate(-0.43, 0, 0), 1]);
  const dors = new THREE.Shape(); dors.moveTo(-0.22, 0); dors.quadraticCurveTo(-0.16, 0.27, 0.04, 0.3); dors.quadraticCurveTo(0.1, 0.16, 0.16, 0);
  L.push([shapeGeo(dors).translate(0, 0.2, 0), 2]);
  const anal = new THREE.Shape(); anal.moveTo(-0.14, 0); anal.quadraticCurveTo(-0.1, -0.14, 0.04, -0.16); anal.quadraticCurveTo(0.06, -0.07, 0.08, 0);
  L.push([shapeGeo(anal).translate(0, -0.2, 0), 6]);
  for (const s of [-1, 1]) {
    const pec = new THREE.Shape(); pec.moveTo(0, 0); pec.quadraticCurveTo(-0.08, 0.1, -0.2, 0.05); pec.quadraticCurveTo(-0.12, -0.04, 0, 0);
    const pg = shapeGeo(pec); pg.translate(0.2, -0.08, s * 0.2); L.push([pg, 3]);
    const eye = new THREE.SphereGeometry(0.078, 10, 8); eye.scale(1, 1, 0.8); eye.translate(0.3, 0.09, s * 0.165); L.push([eye, 4]);
    const pup = new THREE.SphereGeometry(0.047, 8, 6); pup.translate(0.337, 0.09, s * 0.19); L.push([pup, 5]);
    const bl = new THREE.SphereGeometry(0.05, 8, 6); bl.scale(1, 0.8, 0.5); bl.translate(0.2, -0.045, s * 0.195); L.push([bl, 7]);
  }
  return mergeParts(L);
}
const FISH_VERT = /* glsl */`
attribute float aPart; attribute vec3 aCol1; attribute vec3 aCol2; attribute vec4 aFish; attribute vec2 aFin;
uniform float uTime;
varying vec3 vN; varying vec3 vObj; varying vec3 vC1; varying vec3 vC2; varying float vPart; varying float vPat; varying vec3 vWP; varying vec3 vV;
void main(){
  vec3 p = position; float part = aPart; float t = uTime * aFish.z + aFish.y * 6.2831;
  if (part < 0.5) { float f = mix(0.40, 1.0, smoothstep(-0.5, 0.06, p.x)); p.y *= f; p.z *= mix(0.7, 1.0, f); }
  if (part > 1.5 && part < 2.5) p.y = 0.2 + (p.y - 0.2) * aFin.y;
  if (part > 5.5 && part < 6.5) p.y = -0.2 + (p.y + 0.2) * aFin.y;
  if (part > 0.5 && part < 1.5) { p.y *= aFin.x; p.x = -0.43 + (p.x + 0.43) * (0.7 + 0.3 * aFin.x); }
  vObj = p;
  float w = smoothstep(0.25, -0.5, p.x);
  p.z += sin(t * 5.5 - p.x * 5.0) * 0.085 * w;
  if (part > 0.5 && part < 1.5) p.z += sin(t * 5.5 - p.x * 5.0 + 0.6) * 0.07 * smoothstep(-0.43, -0.76, p.x);
  if (part > 2.5 && part < 3.5) p.z += sign(p.z) * (0.5 + 0.5 * sin(t * 3.4 + p.x * 4.0)) * 0.07;
  vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vec4 mv = viewMatrix * wp;
  vN = normalize(normalMatrix * mat3(instanceMatrix) * normal);
  vC1 = aCol1; vC2 = aCol2; vPart = part; vPat = aFish.x; vWP = wp.xyz; vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;
const FISH_FRAG = /* glsl */`
uniform float uWaterY; uniform float uH; uniform float uAlpha;
varying vec3 vN; varying vec3 vObj; varying vec3 vC1; varying vec3 vC2; varying float vPart; varying float vPat; varying vec3 vWP; varying vec3 vV;
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main(){
  int part = int(vPart + 0.5); int pat = int(vPat + 0.5);
  vec3 p = vObj; vec3 col = vC1; vec3 W = vec3(1.0, 0.97, 0.93);
  if (part == 0) {
    if (pat == 1) { float b = abs(sin(p.x * 9.5 + 0.4)); col = mix(vC1, vC2, smoothstep(0.55, 0.8, b)); }
    else if (pat == 2) { vec3 q = fract(p * 9.0) - 0.5; float m = step(length(q), 0.24) * step(0.45, hash(floor(p * 9.0))); col = mix(vC1, vC2, m); }
    else if (pat == 3) { col = mix(vC1, vC2, smoothstep(0.32, -0.34, p.x)); }
    else if (pat == 4) { float a = smoothstep(0.05, 0.035, abs(p.x - 0.17)), b = smoothstep(0.045, 0.03, abs(p.x + 0.1)); float e = max(smoothstep(0.085, 0.06, abs(p.x - 0.17)), smoothstep(0.075, 0.055, abs(p.x + 0.1))); col = mix(vC1, vec3(0.12, 0.08, 0.06), e); col = mix(col, W, max(a, b)); }
    else if (pat == 5) { col = mix(vC1, vC2, smoothstep(0.0, -0.07, p.y) * step(-0.2, p.x)); float line = smoothstep(0.04, 0.0, abs(p.y - 0.06)) * step(-0.3, p.x); col = mix(col, vec3(0.4, 0.95, 1.0), line * 0.9); }
    col = mix(col, W, smoothstep(0.02, -0.2, p.y) * 0.55);
  } else if (part == 1) { col = mix(vC1, vC2, 0.55) * 1.05; }
  else if (part == 2 || part == 6 || part == 3) { col = mix(vC1, vC2, 0.35) * 1.08; }
  else if (part == 4) { col = vec3(1.0); }
  else if (part == 5) { col = vec3(0.07, 0.06, 0.1); }
  else if (part == 7) { col = vec3(1.0, 0.62, 0.72); }
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 v = normalize(vV);
  vec3 L = normalize(vec3(0.3, 0.85, 0.55));
  float wrap = max(dot(n, L) * 0.5 + 0.5, 0.0), hemi = 0.5 + 0.5 * n.y;
  float rim = pow(1.0 - max(dot(n, v), 0.0), 2.2);
  vec3 c = col * (0.3 + 0.28 * hemi + 0.72 * wrap) + vec3(0.7, 0.95, 1.0) * rim * 0.22;
  if (part == 4 || part == 5) c += pow(max(dot(reflect(-L, n), v), 0.0), 40.0) * 0.5;
  float dep = clamp((uWaterY - vWP.y) / uH, 0.0, 1.0);
  c = mix(c, c * vec3(0.72, 0.9, 1.06), dep * 0.55);
  gl_FragColor = vec4(c, uAlpha);
  #include <colorspace_fragment>
}`;

// 種類: [名前, 長さ(min,max), 高さ比, 幅比, 尾, 背びれ, 模様, 色1[], 色2[], 速さ, 群れの向き]
const SPECIES = {
  neon:   { len: [0.46, 0.6],  sy: 0.62, sz: 0.7, tail: 1.0, dors: 0.7, pat: 5, c1: [0x3a86ff, 0x4aa0ff], c2: [0xff4b6e, 0xff6a5c], spd: 1.15, freq: 1.7, loose: 0.9 },
  pink:   { len: [0.62, 0.8],  sy: 0.8,  sz: 0.8, tail: 1.1, dors: 0.9, pat: 3, c1: [0xff8fb8, 0xffa0c8, 0xff7aa8], c2: [0xfff0f5, 0xffd6e6], spd: 0.95, freq: 1.4, loose: 1.0 },
  tang:   { len: [0.85, 1.05], sy: 0.9,  sz: 0.7, tail: 1.0, dors: 1.0, pat: 3, c1: [0x1f6fff, 0x2f8bff], c2: [0xffd23a, 0xffc21f], spd: 0.85, freq: 1.2, loose: 1.1 },
  angel:  { len: [0.8, 1.0],   sy: 1.55, sz: 0.5, tail: 0.7, dors: 1.8, pat: 1, c1: [0xf3f1e6, 0xe9e2c4], c2: [0x2b2a36, 0x3a2e24], spd: 0.6, freq: 1.0, loose: 1.0 },
  gold:   { len: [0.95, 1.2],  sy: 0.95, sz: 0.85, tail: 1.6, dors: 1.0, pat: 3, c1: [0xff8a2a, 0xff7a1a, 0xffa23a], c2: [0xfff3e0, 0xffd29a], spd: 0.65, freq: 1.0, loose: 1.0 },
  clown:  { len: [0.8, 0.98],  sy: 0.78, sz: 0.85, tail: 0.9, dors: 0.9, pat: 4, c1: [0xff7a1c, 0xff6a10], c2: [0xff9a3a, 0xffb050], spd: 0.7, freq: 1.3, loose: 0.7 },
  puffer: { len: [0.8, 1.0],   sy: 1.0,  sz: 1.1, tail: 0.6, dors: 0.5, pat: 2, c1: [0xffe27a, 0xffd34a], c2: [0xc58a1f, 0x9a6a14], spd: 0.5, freq: 1.5, loose: 0.6 },
  tuna:   { len: [1.4, 1.75],  sy: 0.6,  sz: 0.62, tail: 1.3, dors: 0.8, pat: 3, c1: [0x6f8fb8, 0x7aa0c8], c2: [0xe9f4ff, 0xdcecff], spd: 1.35, freq: 1.3, loose: 1.4 },
  shark:  { len: [2.5, 3.0],   sy: 0.5,  sz: 0.8, tail: 1.4, dors: 0.55, pat: 2, c1: [0x44668f, 0x4d6f99], c2: [0xf1f7ff, 0xeaf3ff], spd: 0.5, freq: 0.7, loose: 0.0 },
};
const PLAN = [['neon', 12], ['pink', 9], ['tang', 6], ['angel', 4], ['gold', 3], ['gold', 3], ['clown', 2], ['clown', 3], ['puffer', 1], ['puffer', 1], ['tuna', 6], ['shark', 1], ['neon', 10], ['pink', 8], ['tang', 5], ['angel', 3], ['tuna', 5], ['shark', 1]];

function makeFishSystem(root, d, rnd) {
  const { hx, hz, H } = d;
  const total = Math.max(70, Math.min(260, Math.round(hx * 26)));
  const unit = Math.max(0.65, Math.min(1.25, Math.min(H, hx * 1.6) / 5.2)); // 水槽の大きさに合わせた魚のサイズ
  const fishList = []; let groupId = 0;
  const cols = (arr) => new THREE.Color(arr[Math.floor(rnd() * arr.length)]);
  outer: for (let rep = 0; fishList.length < total; rep++) {
    for (const [name, size] of PLAN) {
      if (rep > 0 && name === 'shark') continue;
      const sp = SPECIES[name], gx = (rnd() * 2 - 1) * hx * 0.7, gy = 0.2 + rnd() * 0.6, gz = (rnd() * 2 - 1) * hz * 0.35;
      const g = { id: groupId++, sp, f1: (0.07 + rnd() * 0.12) * sp.spd, f2: (0.1 + rnd() * 0.12) * sp.spd, f3: (0.08 + rnd() * 0.1) * sp.spd, p1: rnd() * 6.28, p2: rnd() * 6.28, p3: rnd() * 6.28, gx, gy, gz };
      const baseC1 = cols(sp.c1), baseC2 = cols(sp.c2);
      for (let k = 0; k < size && fishList.length < total; k++) {
        const len = (sp.len[0] + rnd() * (sp.len[1] - sp.len[0])) * unit;
        fishList.push({
          g, len, sy: sp.sy * (0.92 + rnd() * 0.16), sz: sp.sz, tail: sp.tail, dors: sp.dors, pat: sp.pat,
          c1: baseC1.clone().offsetHSL((rnd() - 0.5) * 0.03, 0, (rnd() - 0.5) * 0.06), c2: baseC2,
          ox: (rnd() * 2 - 1) * sp.loose * unit, oy: (rnd() * 2 - 1) * sp.loose * unit * 0.6, oz: (rnd() * 2 - 1) * sp.loose * unit * 0.5,
          lag: rnd() * 1.6, ph: rnd(), wob: 0.4 + rnd() * 0.8, wf: 0.6 + rnd() * 1.4,
        });
      }
      if (fishList.length >= total) break outer;
    }
  }
  const N = fishList.length;
  const geo = makeFishGeometry();
  const col1 = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3), col2 = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
  const fish4 = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), fin2 = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2);
  fishList.forEach((f, i) => {
    col1.setXYZ(i, f.c1.r, f.c1.g, f.c1.b); col2.setXYZ(i, f.c2.r, f.c2.g, f.c2.b);
    fish4.setXYZW(i, f.pat, f.ph, f.g.sp.freq * (0.9 + f.wf * 0.15), 0); fin2.setXY(i, f.tail, f.dors);
  });
  geo.setAttribute('aCol1', col1); geo.setAttribute('aCol2', col2); geo.setAttribute('aFish', fish4); geo.setAttribute('aFin', fin2);
  const mat = new THREE.ShaderMaterial({ vertexShader: FISH_VERT, fragmentShader: FISH_FRAG, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 }, uWaterY: { value: H * WATER_BASE }, uH: { value: H }, uAlpha: { value: 1 } } });
  const mesh = new THREE.InstancedMesh(geo, mat, N); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.renderOrder = 1; root.add(mesh);
  // ねこの山のうしろに隠れた魚も、うっすら透けて見える（同じ行列・同じジオメトリを共有。描画だけで物理には無関係）
  const gmat = mat.clone(); gmat.uniforms = { uTime: mat.uniforms.uTime, uWaterY: mat.uniforms.uWaterY, uH: mat.uniforms.uH, uAlpha: { value: 0.6 } };
  gmat.transparent = true; gmat.depthWrite = false; gmat.depthFunc = THREE.GreaterDepth;
  const ghost = new THREE.InstancedMesh(geo, gmat, N); ghost.instanceMatrix = mesh.instanceMatrix; ghost.frustumCulled = false; ghost.renderOrder = 2; root.add(ghost);
  // 状態（位置・向き・オフセットの平滑化）
  const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N), vx = new Float32Array(N).fill(0.01), vy = new Float32Array(N), vz = new Float32Array(N), offY = new Float32Array(N), offX = new Float32Array(N);
  let primed = false;
  // 猫のいる場所（粗いグリッド）。魚は猫のかたまりを上へよけ、バケツの真下（ねこが降る柱）からは横へ逃げる。
  const GX = 24, GY = 16, grid = new Float32Array(GX * GY), tmp = new Float32Array(GX * GY);
  const cellW = (2 * hx) / GX, cellH = (H - FLOOR_Y) / GY;
  const thr = Math.max(0.8, 0.5 * (cellW * 2 * hz * cellH * 0.6) / ((4 / 3) * Math.PI * d.r ** 3));
  let gridTick = 0;
  function updateGrid(pose, n) {
    if ((gridTick++ % 3) !== 0) return;
    tmp.fill(0);
    for (let i = 0; i < n; i++) {
      const o = i * 7, x = pose[o], y = pose[o + 1];
      const gx = ((x + hx) / cellW) | 0, gy = ((y - FLOOR_Y) / cellH) | 0;
      if (gx >= 0 && gx < GX && gy >= 0 && gy < GY && Math.abs(pose[o + 2]) < hz) tmp[gy * GX + gx] += 1;
    }
    for (let i = 0; i < GX * GY; i++) grid[i] += (tmp[i] - grid[i]) * 0.35;
  }
  const m = mesh.instanceMatrix.array;
  const lo = FLOOR_Y + 0.35;
  function update(now, dt, waterY, bucketX, streaming) {
    mat.uniforms.uTime.value = now; mat.uniforms.uWaterY.value = waterY;
    const hi = Math.max(lo + 0.5, waterY - 0.3);
    const k = Math.min(1, dt * 3.2);
    for (let i = 0; i < N; i++) {
      const f = fishList[i], g = f.g, tt = now - f.lag;
      // 群れの中心の軌道（なめらかなリサジュー）
      let x = g.gx + Math.sin(tt * g.f1 + g.p1) * hx * 0.78, z = g.gz + Math.sin(tt * g.f3 + g.p3) * hz * 0.45;
      let y = (0.5 + 0.5 * Math.sin(tt * g.f2 + g.p2)) * (hi - lo) * 0.92 + lo + (hi - lo) * 0.04;
      x += f.ox + Math.sin(now * f.wf + f.ph * 6.28) * f.wob * 0.25; y += f.oy + Math.sin(now * f.wf * 0.8 + f.ph * 9.0) * f.wob * 0.18; z += f.oz;
      // ねこをよける: 同じ場所に猫が詰まっていたら、空いている高さまで上がる
      const gx = Math.max(0, Math.min(GX - 1, ((x + hx) / cellW) | 0)), gy0 = Math.max(0, Math.min(GY - 1, ((y - FLOOR_Y) / cellH) | 0));
      let want = 0;
      if (grid[gy0 * GX + gx] > thr) { let gy = gy0; while (gy < GY - 1 && grid[gy * GX + gx] > thr) gy++; want = Math.max(0, FLOOR_Y + (gy + 0.7) * cellH - y); }
      offY[i] += (want - offY[i]) * Math.min(1, dt * 2.2);
      y += offY[i];
      // ねこが降ってくる柱から横へ逃げる
      let wantX = 0;
      if (streaming) { const dx = x - bucketX, w = Math.exp(-dx * dx / 1.6); wantX = (dx >= 0 ? 1 : -1) * w * 1.6; }
      offX[i] += (wantX - offX[i]) * Math.min(1, dt * 2.6);
      x += offX[i];
      x = Math.max(-hx + 0.4, Math.min(hx - 0.4, x)); z = Math.max(-hz + 0.3, Math.min(hz - 0.3, z)); y = Math.max(lo, Math.min(hi, y));
      if (!primed) { px[i] = x; py[i] = y; pz[i] = z; }
      const idt = 1 / Math.max(dt, 1e-3);
      const tx = (x - px[i]) * idt, ty = (y - py[i]) * idt, tz = (z - pz[i]) * idt;
      vx[i] += (tx - vx[i]) * k; vy[i] += (ty - vy[i]) * k; vz[i] += (tz - vz[i]) * k;
      px[i] = x; py[i] = y; pz[i] = z;
      let fx = vx[i], fy = vy[i] * 0.6, fz = vz[i];
      let fl = Math.hypot(fx, fy, fz); if (fl < 1e-4) { fx = 1; fy = 0; fz = 0; fl = 1; }
      fx /= fl; fy /= fl; fz /= fl;
      // 基底: x=前, y=上(ほぼ真上), z=横
      let ux = 0, uy = 1, uz = 0;
      let sx = fy * uz - fz * uy, sy = fz * ux - fx * uz, sz = fx * uy - fy * ux; // f × up
      let sl = Math.hypot(sx, sy, sz); if (sl < 1e-4) { sx = 0; sy = 0; sz = 1; sl = 1; }
      sx /= sl; sy /= sl; sz /= sl;
      // 上ベクトル = side × f
      ux = sy * fz - sz * fy; uy = sz * fx - sx * fz; uz = sx * fy - sy * fx;
      const L = f.len, Hh = f.len * f.sy, Ww = f.len * f.sz, o = i * 16;
      m[o] = fx * L; m[o + 1] = fy * L; m[o + 2] = fz * L; m[o + 3] = 0;
      m[o + 4] = ux * Hh; m[o + 5] = uy * Hh; m[o + 6] = uz * Hh; m[o + 7] = 0;
      m[o + 8] = sx * Ww; m[o + 9] = sy * Ww; m[o + 10] = sz * Ww; m[o + 11] = 0;
      m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
    }
    primed = true;
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, ghost, update, updateGrid, count: N, tris: geo.index.count / 3 };
}

/* ---------- water ---------- */
function makeWaterBodyMat(H) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.FrontSide,
    uniforms: { uTime: { value: 0 }, uWaterY: { value: 1 }, uH: { value: H }, uTop: { value: new THREE.Color(0x58d0f0) }, uDeep: { value: new THREE.Color(0x0d5aa8) } },
    vertexShader: /* glsl */`varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`uniform vec3 uTop; uniform vec3 uDeep; uniform float uWaterY; uniform float uH; varying vec3 vW;
      void main(){ if (vW.y > uWaterY + 0.01) discard;
        float depth = clamp((uWaterY - vW.y) / uH, 0.0, 1.0);
        vec3 col = mix(uTop, uDeep, pow(depth, 0.8));
        gl_FragColor = vec4(col, 0.2 + depth * 0.2);
      }`,
  });
}
const CAUSTIC_GLSL = /* glsl */`
float caustic(vec2 uv, float time){
  vec2 p = mod(uv * 6.28318, 6.28318) - 250.0; vec2 i = p; float c = 1.0; float inten = 0.005;
  for (int n = 0; n < 4; n++) { float t = time * (1.0 - (3.5 / float(n + 1))); i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x)); c += 1.0 / length(vec2(p.x / (sin(i.x + t) / inten), p.y / (cos(i.y + t) / inten))); }
  c /= 4.0; c = 1.17 - pow(c, 1.4); return pow(abs(c), 8.0);
}`;

export function buildAquarium(root, d, capY) {
  const { hx, hz, H, r } = d;
  const rnd = mulberry(1234);
  const aq = { fish: null, waterY: H * WATER_BASE, parts: {} };
  const group = new THREE.Group(); root.add(group);
  const { tw, td } = tableSize(hx, hz);
  const pink = new THREE.MeshPhysicalMaterial({ color: 0xffa6c4, roughness: 0.32, metalness: 0.1, clearcoat: 0.7, clearcoatRoughness: 0.18 });
  const pinkLt = new THREE.MeshStandardMaterial({ color: 0xffd0e0, roughness: 0.4, metalness: 0.06 });

  /* --- room (back wall + floor) --- */
  const roomT = roomTexture();
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(120, 70), new THREE.MeshBasicMaterial({ map: roomT, color: 0xffffff }));
  wall.position.set(0, 14, -hz - 4.5); group.add(wall);
  const floorM = new THREE.Mesh(new THREE.PlaneGeometry(160, 90), new THREE.MeshStandardMaterial({ color: 0x1a2c47, roughness: 0.55, metalness: 0.15 }));
  floorM.rotation.x = -Math.PI / 2; floorM.position.set(0, -1.12, 0); floorM.receiveShadow = true; group.add(floorM);

  /* --- cabinet (台) --- */
  const cabTex = cabinetTexture(); cabTex.repeat.set(Math.max(1, tw / 4), 1);
  const cabMat = new THREE.MeshStandardMaterial({ map: cabTex, roughness: 0.6, metalness: 0.05 });
  const cab = new THREE.Mesh(new THREE.BoxGeometry(tw, 1.1, td), cabMat); cab.position.y = -0.55; cab.castShadow = true; cab.receiveShadow = true; group.add(cab);
  const ledTex = ledgeTexture(); ledTex.repeat.set(Math.max(1, tw / 3), Math.max(1, td / 3));
  const ledge = new THREE.Mesh(new THREE.PlaneGeometry(tw, td), new THREE.MeshStandardMaterial({ map: ledTex, roughness: 0.55, metalness: 0.04 }));
  ledge.rotation.x = -Math.PI / 2; ledge.position.y = 0.002; ledge.receiveShadow = true; group.add(ledge);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.06, 0.07, td + 0.06), pink); trim.position.y = -0.03; group.add(trim);

  /* --- tank: frame, glass, sand --- */
  const frameM = new THREE.MeshStandardMaterial({ color: 0x20324f, roughness: 0.4, metalness: 0.35 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(2 * hx + 0.34, FLOOR_Y, 2 * hz + 0.34), frameM); base.position.y = FLOOR_Y / 2; base.castShadow = true; group.add(base);
  const sandT = sandTexture(); sandT.repeat.set(Math.max(2, hx), Math.max(1, hz * 0.7));
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(2 * hx, 2 * hz), new THREE.MeshStandardMaterial({ map: sandT, roughness: 0.95, metalness: 0 }));
  sand.rotation.x = -Math.PI / 2; sand.position.y = FLOOR_Y + 0.003; sand.receiveShadow = true; group.add(sand);
  const causticMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uScale: { value: new THREE.Vector2(hx * 0.5, hz * 0.5) }, uAmp: { value: 0.55 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform vec2 uScale; uniform float uAmp; varying vec2 vUv; ${CAUSTIC_GLSL}
      void main(){ float c = caustic(vUv * uScale * 0.5, uTime * 0.5); gl_FragColor = vec4(vec3(0.7, 0.95, 1.0) * c * uAmp, 1.0); }`,
  });
  const cFloor = new THREE.Mesh(new THREE.PlaneGeometry(2 * hx, 2 * hz), causticMat); cFloor.rotation.x = -Math.PI / 2; cFloor.position.y = FLOOR_Y + 0.012; cFloor.renderOrder = 3; group.add(cFloor);
  // 奥の壁（水の色のグラデーション＋コースティクス）
  const backMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uH: { value: H }, uWaterY: { value: H * WATER_BASE }, uScale: { value: new THREE.Vector2(hx * 0.35, H * 0.25) } },
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; uniform float uH; uniform float uWaterY; uniform vec2 uScale; varying vec2 vUv; varying vec3 vW; ${CAUSTIC_GLSL}
      void main(){ float t = clamp(vW.y / uH, 0.0, 1.0);
        vec3 deep = vec3(0.05, 0.27, 0.52), top = vec3(0.34, 0.78, 0.95);
        vec3 col = mix(deep, top, pow(t, 0.9));
        float c = caustic(vUv * uScale * 0.5, uTime * 0.45);
        col += vec3(0.6, 0.9, 1.0) * c * 0.22 * (0.4 + t);
        col += vec3(0.5, 0.8, 1.0) * 0.12 * smoothstep(0.5, 1.0, sin(vW.x * 0.9 + uTime * 0.2) * 0.5 + 0.5) * t;
        gl_FragColor = vec4(col, 1.0); }`,
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2 * hx, H - FLOOR_Y), backMat); back.position.set(0, FLOOR_Y + (H - FLOOR_Y) / 2, -hz + 0.01); group.add(back);
  // 左右の内側（うすい青）
  const sideMat = new THREE.MeshBasicMaterial({ color: 0x1f6fb5, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  for (const s of [-1, 1]) { const sp = new THREE.Mesh(new THREE.PlaneGeometry(2 * hz, H - FLOOR_Y), sideMat); sp.rotation.y = s * Math.PI / 2; sp.position.set(s * (hx - 0.01), FLOOR_Y + (H - FLOOR_Y) / 2, 0); sp.renderOrder = 1; group.add(sp); }

  /* --- glass + frame (pink accents) --- */
  const glassM = new THREE.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.075, side: THREE.DoubleSide, depthWrite: false });
  const gf = new THREE.Mesh(new THREE.BoxGeometry(2 * hx + 0.14, H, 0.05), glassM); gf.position.set(0, H / 2, hz + 0.04); gf.renderOrder = 6; group.add(gf);
  for (const s of [-1, 1]) { const gs = new THREE.Mesh(new THREE.BoxGeometry(0.05, H, 2 * hz + 0.14), glassM); gs.position.set(s * (hx + 0.04), H / 2, 0); gs.renderOrder = 6; group.add(gs); }
  for (const [x, w, o] of [[-0.82, 0.22, 0.2], [-0.72, 0.06, 0.28], [0.78, 0.1, 0.12]]) { // ガラスのつや
    const hl = new THREE.Mesh(new THREE.PlaneGeometry(w * hx * 0.5, H * 0.7), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, depthWrite: false }));
    hl.position.set(x * hx, H * 0.55, hz + 0.075); hl.rotation.z = 0.12; hl.renderOrder = 7; group.add(hl);
  }
  const railG = (len, rad) => new THREE.CylinderGeometry(rad, rad, len, 16);
  for (const sz of [1, -1]) { const rl = new THREE.Mesh(railG(2 * hx + 0.4, 0.07), pink); rl.rotation.z = Math.PI / 2; rl.position.set(0, H + 0.02, sz * (hz + 0.06)); rl.castShadow = true; group.add(rl); }
  for (const sx of [1, -1]) { const rl = new THREE.Mesh(railG(2 * hz + 0.4, 0.07), pink); rl.rotation.x = Math.PI / 2; rl.position.set(sx * (hx + 0.06), H + 0.02, 0); group.add(rl); }
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const x = sx * (hx + 0.06), z = sz * (hz + 0.06);
    const post = new THREE.Mesh(railG(H + 0.3, 0.1), pink); post.position.set(x, H / 2 + 0.1, z); post.castShadow = true; group.add(post);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), pinkLt); cap.position.set(x, H + 0.28, z); group.add(cap);
    for (const e of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 10), pink); ear.position.set(x + e * 0.1, H + 0.46, z); ear.rotation.z = -e * 0.3; group.add(ear); }
  }
  // 水位の目印（100%ライン）
  if (capY) { const cl = new THREE.Mesh(new THREE.PlaneGeometry(2 * hx + 0.1, 0.035), new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0.6, depthWrite: false })); cl.position.set(0, capY, hz + 0.08); cl.renderOrder = 8; group.add(cl); }

  /* --- decor: rocks, corals (physics balls), pebbles, seaweed --- */
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7d8aa0, roughness: 0.92, metalness: 0.02, flatShading: true });
  const coralCols = [0xff7aa8, 0xff9f5a, 0xb36bff, 0xff6b6b];
  for (const dc of tankDecor(hx, hz, H)) {
    if (dc.type === 'rock') {
      const g = new THREE.IcosahedronGeometry(1, 2), pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), n = 1 + 0.16 * Math.sin(x * 5.1 + y * 3.7) * Math.cos(z * 4.3 + x * 2.1) + 0.08 * Math.sin(y * 9 + z * 7); pos.setXYZ(i, x * n, y * n * 0.82, z * n); }
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: new THREE.Color(0x7d8aa0).offsetHSL((rnd() - 0.5) * 0.06, 0, (rnd() - 0.5) * 0.1), roughness: 0.92, flatShading: true }));
      m.scale.setScalar(dc.r); m.position.set(dc.x, dc.y, dc.z); m.rotation.y = rnd() * 6; m.castShadow = true; group.add(m);
    } else {
      const cg = new THREE.Group(), col = coralCols[Math.floor(rnd() * coralCols.length)], cm = new THREE.MeshStandardMaterial({ color: col, roughness: 0.6, metalness: 0.04 });
      for (let b = 0; b < 7; b++) {
        const a = (b / 7) * Math.PI * 2 + rnd(), h = 0.7 + rnd() * 0.8, br = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, h, 8), cm);
        br.position.set(Math.cos(a) * 0.35, h / 2 - 0.2, Math.sin(a) * 0.35); br.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), cm); tip.position.set(Math.cos(a) * (0.35 + Math.cos(a) * 0.12), h - 0.2, Math.sin(a) * (0.35 + Math.sin(a) * 0.12));
        cg.add(br, tip);
      }
      const baseS = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), cm); baseS.scale.set(1, 0.6, 1); baseS.position.y = -0.1; cg.add(baseS);
      cg.scale.setScalar(dc.r / 0.5); cg.position.set(dc.x, dc.y - dc.r * 0.35, dc.z); group.add(cg);
    }
  }
  { // こまかい砂利（床に平たく）
    const n = Math.round(hx * 16), pg = new THREE.SphereGeometry(1, 8, 6), pm = new THREE.MeshStandardMaterial({ roughness: 0.85 });
    const im = new THREE.InstancedMesh(pg, pm, n), dm = new THREE.Object3D(), c = new THREE.Color(), pc = [0xc9a27a, 0x8ebf8e, 0xd27a6a, 0x9bb7d4, 0xe8c97a, 0xf0e2c0];
    for (let i = 0; i < n; i++) { const s = 0.05 + rnd() * 0.1; dm.position.set((rnd() * 2 - 1) * (hx - 0.2), FLOOR_Y + s * 0.2, (rnd() * 2 - 1) * (hz - 0.2)); dm.scale.set(s * 1.3, s * 0.5, s); dm.rotation.y = rnd() * 6; dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); c.setHex(pc[i % pc.length]); im.setColorAt(i, c); }
    group.add(im);
  }
  { // 海藻（ゆらゆら）
    const n = Math.round(hx * 8), sg = new THREE.PlaneGeometry(1, 1, 1, 10); sg.translate(0, 0.5, 0);
    const sw = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), sc = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    const sm = new THREE.InstancedMesh(sg, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { uTime: { value: 0 } },
      vertexShader: `attribute vec4 aSw; attribute vec3 aCol; uniform float uTime; varying float vH; varying vec3 vC;
        void main(){ vec3 p = position; float h = p.y; float sway = sin(uTime * 1.25 + aSw.x + h * 3.2) * aSw.y * h * h;
          p.x = p.x * aSw.w * (1.0 - 0.55 * h) + sway; p.z += sway * 0.45; vH = h; vC = aCol;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }`,
      fragmentShader: 'varying float vH; varying vec3 vC; void main(){ vec3 c = vC * (0.55 + 0.6 * vH); c += vec3(0.0, 0.08, 0.04) * vH; gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}',
    }), n);
    sm.geometry.setAttribute('aSw', sw); sm.geometry.setAttribute('aCol', sc);
    const dm = new THREE.Object3D(), col = [new THREE.Color(0x2f9e5b), new THREE.Color(0x3fb86a), new THREE.Color(0x58c27a), new THREE.Color(0x2a8a63), new THREE.Color(0x7bcf6a)];
    for (let i = 0; i < n; i++) {
      const edge = rnd() < 0.5, x = edge ? (rnd() < 0.5 ? -1 : 1) * (hx - 0.3 - rnd() * 1.2) : (rnd() * 2 - 1) * (hx - 0.4), z = -hz + 0.35 + rnd() * (edge ? hz * 1.5 : 0.8);
      const hgt = (H * 0.2 + rnd() * H * 0.28) * (edge ? 1.0 : 0.8);
      dm.position.set(x, FLOOR_Y, z); dm.scale.set(1, hgt, 1); dm.rotation.y = rnd() * 3; dm.updateMatrix(); sm.setMatrixAt(i, dm.matrix);
      sw.setXYZW(i, rnd() * 6.28, 0.25 + rnd() * 0.3, 0, 0.16 + rnd() * 0.14); const c = col[i % col.length]; sc.setXYZ(i, c.r, c.g, c.b);
    }
    sm.frustumCulled = false; group.add(sm); aq.parts.weed = sm;
  }

  /* --- water body + surface + light rays --- */
  const waterMat = makeWaterBodyMat(H);
  const waterBody = new THREE.Mesh(new THREE.BoxGeometry(2 * hx - 0.02, H, 2 * hz - 0.02), waterMat); waterBody.position.set(0, H / 2, 0); waterBody.renderOrder = 3; group.add(waterBody);
  const surfMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0xb6efff) } },
    vertexShader: `uniform float uTime; varying vec2 vUv; varying float vW; void main(){ vUv = uv; vec3 p = position; float w = sin(p.x * 2.2 + uTime * 2.0) * 0.035 + sin(p.y * 3.1 + uTime * 1.6) * 0.03 + sin((p.x + p.y) * 4.0 + uTime * 2.7) * 0.015; p.z += w; vW = w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: 'uniform vec3 uColor; varying vec2 vUv; varying float vW; void main(){ float sp = smoothstep(0.03, 0.07, vW); gl_FragColor = vec4(uColor + sp * 0.4, 0.42 + sp * 0.2); }',
  });
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(2 * hx - 0.04, 2 * hz - 0.04, Math.round(hx * 10), Math.round(hz * 8)), surfMat); surf.rotation.x = -Math.PI / 2; surf.renderOrder = 4; group.add(surf);
  const rayMat = (seed) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uSeed: { value: seed } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uTime; uniform float uSeed; varying vec2 vUv; void main(){ float e = smoothstep(0.0, 0.5, vUv.x) * smoothstep(1.0, 0.5, vUv.x); float f = pow(vUv.y, 1.4); float s = 0.65 + 0.35 * sin(uTime * 0.7 + uSeed + vUv.y * 3.0); gl_FragColor = vec4(vec3(0.7, 0.95, 1.0) * e * f * s * 0.17, 1.0); }',
  });
  const rays = [];
  const nRays = Math.max(5, Math.round(hx * 1.7));
  for (let i = 0; i < nRays; i++) {
    const rw = (0.7 + rnd() * 1.0) * Math.max(0.8, hx / 4), ray = new THREE.Mesh(new THREE.PlaneGeometry(rw, 1), rayMat(rnd() * 6)); ray.renderOrder = 5;
    ray.userData = { x: (i / (nRays - 1) * 2 - 1) * hx * 0.92 + (rnd() - 0.5) * 0.6, z: -hz * (0.2 + rnd() * 0.6), rot: -0.22 - rnd() * 0.18, ph: rnd() * 6.28 };
    group.add(ray); rays.push(ray);
  }
  /* --- bubbles (air stones) --- */
  const NB = 130;
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0.5, roughness: 0.1, clearcoat: 1, depthWrite: false }), NB);
  bubbles.frustumCulled = false; bubbles.renderOrder = 5; group.add(bubbles);
  const bub = Array.from({ length: NB }, (_, i) => ({ col: i % 3, ph: rnd() * 100, spd: 0.5 + rnd() * 0.9, sz: 0.04 + rnd() * 0.07, off: (rnd() - 0.5) * 0.5, wob: rnd() * 6 }));
  const stoneX = [-0.58 * hx, 0.08 * hx, 0.62 * hx];
  for (const x of stoneX) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.08, 12), new THREE.MeshStandardMaterial({ color: 0x9bb0c8, roughness: 0.9 })); st.position.set(x, FLOOR_Y + 0.03, -hz * 0.55); group.add(st); }
  /* --- splash rings --- */
  const splash = [];
  for (let i = 0; i < 10; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 8, 24), new THREE.MeshBasicMaterial({ color: 0xc8f2ff, transparent: true, opacity: 0, depthWrite: false })); ring.rotation.x = Math.PI / 2; ring.visible = false; ring.userData = { t: 0, life: 0 }; group.add(ring); splash.push(ring); }

  /* --- table fence (overflow catch) --- */
  addFence(group, tw, td, pink, pinkLt);

  /* --- fish --- */
  const fish = makeFishSystem(group, d, mulberry(777));
  aq.fish = fish;

  const dummy = new THREE.Object3D();
  aq.update = (now, dt, waterY, bucketX, streaming) => {
    aq.waterY = waterY;
    waterMat.uniforms.uWaterY.value = waterY; waterMat.uniforms.uTime.value = now;
    backMat.uniforms.uTime.value = now; backMat.uniforms.uWaterY.value = waterY;
    causticMat.uniforms.uTime.value = now; surfMat.uniforms.uTime.value = now;
    if (aq.parts.weed) aq.parts.weed.material.uniforms.uTime.value = now;
    surf.position.set(0, waterY, 0);
    const rh = Math.max(0.5, waterY - FLOOR_Y);
    for (const ray of rays) {
      const u = ray.userData; ray.scale.set(1, rh, 1);
      ray.position.set(u.x + Math.sin(now * 0.12 + u.ph) * 0.7, FLOOR_Y + rh / 2, u.z); ray.rotation.z = u.rot + Math.sin(now * 0.15 + u.ph) * 0.05; ray.material.uniforms.uTime.value = now;
    }
    for (let i = 0; i < NB; i++) {
      const b = bub[i], span = Math.max(0.5, waterY - FLOOR_Y - 0.15), t = (now * 0.5 * b.spd + b.ph) % 1e6;
      const y = FLOOR_Y + 0.1 + (t * 0.9) % span;
      dummy.position.set(stoneX[b.col] + b.off + Math.sin(now * 2 + b.wob + y * 2) * 0.07, y, -hz * 0.55 + Math.cos(now * 1.7 + b.wob) * 0.08);
      dummy.scale.setScalar(b.sz * (0.7 + 0.3 * (y - FLOOR_Y) / span)); dummy.updateMatrix(); bubbles.setMatrixAt(i, dummy.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
    for (const ring of splash) {
      if (!ring.visible) continue;
      ring.userData.t += dt; ring.userData.life -= dt * 1.6;
      const k = 0.5 + ring.userData.t * 2.2; ring.scale.set(k, k, k); ring.material.opacity = Math.max(0, ring.userData.life) * 0.65; ring.position.y = waterY + 0.03;
      if (ring.userData.life <= 0) ring.visible = false;
    }
    fish.update(now, dt, waterY, bucketX, streaming);
  };
  aq.splash = (x, z) => {
    const ring = splash.find((s) => !s.visible || s.userData.life <= 0); if (!ring) return;
    ring.visible = true; ring.position.set(x, aq.waterY + 0.02, z); ring.scale.set(0.4, 0.4, 0.4); ring.material.opacity = 0.7; ring.userData.life = 1; ring.userData.t = 0;
  };
  aq.updateGrid = fish.updateGrid;
  aq.hideWater = () => { waterBody.visible = false; surf.visible = false; bubbles.visible = false; for (const ray of rays) ray.visible = false; for (const rg of splash) rg.visible = false; };
  aq.hideFish = () => { fish.mesh.visible = false; fish.ghost.visible = false; };
  aq.group = group;
  return aq;
}

function addFence(root, tw, td, pink, pinkLt) {
  const hw = tw / 2, hd = td / 2, H = FENCE_H, thick = 0.08;
  const mk = (rep) => { const t = pawTex(); t.repeat.set(rep, 1); return new THREE.MeshBasicMaterial({ map: t, color: 0xffd7e6, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }); };
  const glassZ = mk(tw / 2.4), glassX = mk(td / 2.4);
  const panel = (w, dd, x, z, mat) => { const p = new THREE.Mesh(new THREE.BoxGeometry(w, H, dd), mat); p.position.set(x, H / 2, z); p.renderOrder = 2; root.add(p); };
  panel(tw + thick, thick, 0, hd + thick / 2, glassZ); panel(tw + thick, thick, 0, -(hd + thick / 2), glassZ);
  panel(thick, td + thick, hw + thick / 2, 0, glassX); panel(thick, td + thick, -(hw + thick / 2), 0, glassX);
  const rail = (len, x, z, rotY) => { const top = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, len, 12), pink); top.rotation.z = Math.PI / 2; top.rotation.y = rotY; top.position.set(x, H, z); top.castShadow = true; root.add(top); };
  rail(tw + 0.12, 0, hd + thick / 2, 0); rail(tw + 0.12, 0, -(hd + thick / 2), 0); rail(td + 0.12, hw + thick / 2, 0, Math.PI / 2); rail(td + 0.12, -(hw + thick / 2), 0, Math.PI / 2);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const x = sx * (hw + thick / 2), z = sz * (hd + thick / 2);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, H + 0.08, 14), pink); post.position.set(x, H / 2 + 0.02, z); post.castShadow = true; root.add(post);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), pinkLt); cap.position.set(x, H + 0.08, z); root.add(cap);
    for (const e of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 10), pink); ear.position.set(x + e * 0.09, H + 0.23, z); ear.rotation.z = -e * 0.35; ear.rotation.y = Math.PI / 4; root.add(ear); }
  }
}
