// ねこ瓶ベンチ — 1000 kinds of cats, 30 facial expressions (canvas atlas), 30 motions (vertex shader).
// Everything is drawn by ONE InstancedMesh + ONE ShaderMaterial so thousands of cats stay cheap.
import * as THREE from './vendor/three.module.min.js';

export const COLORS = [
  ['しろ', 0xf6f1ea], ['くろ', 0x2b2627], ['ちゃトラ', 0xe8963f], ['はいいろ', 0x9a9a9e], ['クリーム', 0xf2d6a2],
  ['こげちゃ', 0x7a4a2c], ['ブルー', 0x7f8fa6], ['シナモン', 0xc07a4a], ['ミルクティー', 0xd9b48f], ['さくら', 0xf3b6c4],
];
export const PATTERNS = ['無地', 'しま', 'ぶち', 'タキシード', 'みけ', 'ポイント', 'ツートン', 'サビ', 'くつした', 'ハチワレ'];
export const ACCS = ['', 'くびわ', 'すず', 'リボン', 'ぼうし', 'おうかん', 'リボンくびわ', 'ぼうしくびわ', 'マフラー', 'おうかんすず'];
// accessory bitmask: 1 collar, 2 bell, 4 bow, 8 hat, 16 crown, 32 thick collar (scarf)
const ACC_MASK = [0, 1, 3, 4, 8, 16, 5, 9, 33, 18];
const SECOND = [0x2b2627, 0x6b4a33, 0xf6f1ea, 0xd27a2e, 0x55565c, 0xa86b3c, 0xe9c58f, 0x3d4250, 0x8b5a3c, 0xbf8f6a];
const ACC_COL = [0xe8453c, 0x3b82f6, 0xf59e0b, 0x10b981, 0xec4899, 0x8b5cf6, 0xf97316, 0x06b6d4, 0x84cc16, 0xef4444, 0x6366f1, 0xfacc15];

export const FACES = ['にっこり', 'ねむねむ', 'びっくり', '＞＿＜', 'ドヤ', 'なみだ', 'ハート目', 'キラキラ', 'ウインク', 'ぷんぷん',
  'まる目', 'てへぺろ', 'うっとり', 'くるくる', 'バタンキュー', 'ジト目', 'にやり', 'しょんぼり', 'あくび', 'ぽかーん',
  'ほし目', 'おおわらい', 'ぐっすり', 'キリッ', 'あせあせ', 'ぷくー', 'びえーん', 'ちゅー', 'ぼーっ', 'ねこ目'];
export const MOTIONS = ['いきする', 'しっぽふりふり', 'しっぽくるくる', 'みみピクッ', 'くびかしげ', 'いやいや', 'うなずき', 'てあしバタバタ',
  'ぽよんぽよん', 'むにゅー', 'くねくね', 'くるりん', 'のびー', 'まるまる', 'あくびのけぞり', 'ぷるぷるゼリー', 'ぶるぶる', 'ダンス',
  'ふみふみ', 'しっぽプロペラ', 'あたまゆらゆら', 'ごろーん', 'ふくらむ', 'みみペタン', 'こうばこずわり', 'おいでおいで', 'ゆらゆら',
  'ぴょんぴょん', 'しっぽとみみ', 'ドキドキ'];

function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return n >>> 0; }

/** kind id 0..999 → unique look (pattern × color × accessory = 10×10×10) + name. */
export function kindInfo(id) {
  const pat = id % 10, col = Math.floor(id / 10) % 10, acc = Math.floor(id / 100) % 10;
  const h = hash(id + 7);
  let sec = SECOND[h % SECOND.length];
  if (sec === COLORS[col][1]) sec = SECOND[(h + 3) % SECOND.length];
  const accName = ACCS[acc];
  const name = `${accName ? accName + 'の' : ''}${COLORS[col][0]}${PATTERNS[pat]}ねこ`;
  return {
    id, no: id + 1, name, pattern: pat, accMask: ACC_MASK[acc],
    c1: COLORS[col][1], c2: sec, c3: ACC_COL[(h >>> 5) % ACC_COL.length],
    ear: 0.8 + ((h >>> 9) % 50) / 100, tail: 0.7 + ((h >>> 14) % 60) / 100, width: 0.92 + ((h >>> 20) % 18) / 100,
  };
}

/* ---------- face atlas (6 × 5 cells) ---------- */
export function makeFaceAtlas() {
  const S = 128, C = 6, R = 5;
  const cv = document.createElement('canvas'); cv.width = S * C; cv.height = S * R;
  const g = cv.getContext('2d');
  const ink = '#3a2418';
  for (let i = 0; i < 30; i++) {
    g.save(); g.translate((i % C) * S, Math.floor(i / C) * S);
    drawFace(g, i, S, ink);
    g.restore();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 2; tex.generateMipmaps = true;
  return tex;
}
function drawFace(g, i, S, ink) {
  const L = S * 0.3, Rr = S * 0.7, EY = S * 0.44, MY = S * 0.64, cx = S / 2;
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = S * 0.045;
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const eyeDot = (r = S * 0.07) => { [L, Rr].forEach((x) => { dot(x, EY, r); g.save(); g.fillStyle = '#fff'; dot(x - r * 0.35, EY - r * 0.35, r * 0.32); g.restore(); }); };
  const arcUp = (x, y, w = S * 0.08) => { g.beginPath(); g.arc(x, y + w * 0.4, w, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); };
  const arcDown = (x, y, w = S * 0.08) => { g.beginPath(); g.arc(x, y - w * 0.4, w, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); };
  const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const omega = (y = MY, w = S * 0.06) => { g.beginPath(); g.arc(cx - w, y, w, 0.1, Math.PI - 0.1); g.arc(cx + w, y, w, 0.1, Math.PI - 0.1); g.stroke(); };
  const blush = (a = 0.55) => { g.save(); g.fillStyle = `rgba(255,120,140,${a})`; g.beginPath(); g.ellipse(S * 0.18, S * 0.58, S * 0.08, S * 0.045, 0, 0, 7); g.ellipse(S * 0.82, S * 0.58, S * 0.08, S * 0.045, 0, 0, 7); g.fill(); g.restore(); };
  const heart = (x, y, s, col = '#ff3d6e') => { g.save(); g.fillStyle = col; g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9); g.fill(); g.restore(); };
  const star = (x, y, r, col = '#ffc21a') => { g.save(); g.fillStyle = col; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); g.restore(); };
  const tear = (x, y, l) => { g.save(); g.fillStyle = '#5ab4ff'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + S * 0.05, y + l * 0.7, x, y + l); g.quadraticCurveTo(x - S * 0.05, y + l * 0.7, x, y); g.fill(); g.restore(); };
  const nose = () => { g.save(); g.fillStyle = '#ff8fa3'; g.beginPath(); g.moveTo(cx - S * 0.035, S * 0.55); g.lineTo(cx + S * 0.035, S * 0.55); g.lineTo(cx, S * 0.59); g.fill(); g.restore(); };
  switch (i) {
    case 0: arcUp(L, EY); arcUp(Rr, EY); nose(); omega(); blush(); break;
    case 1: line(L - 12, EY + 2, L + 12, EY + 2); line(Rr - 12, EY + 2, Rr + 12, EY + 2); nose(); dot(cx, MY + 4, 5); break;
    case 2: g.lineWidth = S * 0.035; [L, Rr].forEach((x) => { g.beginPath(); g.arc(x, EY, S * 0.09, 0, 7); g.stroke(); dot(x, EY, S * 0.035); }); g.beginPath(); g.ellipse(cx, MY + 6, 9, 12, 0, 0, 7); g.stroke(); break;
    case 3: line(L - 12, EY - 9, L + 10, EY); line(L + 10, EY, L - 12, EY + 9); line(Rr + 12, EY - 9, Rr - 10, EY); line(Rr - 10, EY, Rr + 12, EY + 9); line(cx - 12, MY + 2, cx + 12, MY + 2); blush(); break;
    case 4: line(L - 13, EY - 3, L + 13, EY - 3); dot(L + 2, EY + 3, 6); line(Rr - 13, EY - 3, Rr + 13, EY - 3); dot(Rr + 2, EY + 3, 6); nose(); g.beginPath(); g.moveTo(cx - 14, MY); g.quadraticCurveTo(cx + 4, MY + 10, cx + 16, MY - 6); g.stroke(); break;
    case 5: eyeDot(); tear(L, EY + 10, S * 0.25); tear(Rr, EY + 10, S * 0.25); nose(); arcDown(cx, MY + 10, 10); break;
    case 6: heart(L, EY, S * 0.09); heart(Rr, EY, S * 0.09); nose(); omega(); blush(0.7); break;
    case 7: eyeDot(S * 0.1); star(L + 10, EY - 12, 6, '#fff'); star(Rr + 10, EY - 12, 6, '#fff'); nose(); omega(); break;
    case 8: arcUp(L, EY); eyeDot(); g.save(); g.globalCompositeOperation = 'destination-out'; dot(L, EY, S * 0.12); g.restore(); arcUp(L, EY); nose(); omega(); star(Rr + 22, EY - 16, 7); break;
    case 9: line(L - 14, EY - 18, L + 10, EY - 10); line(Rr + 14, EY - 18, Rr - 10, EY - 10); eyeDot(S * 0.06); arcDown(cx, MY + 12, 10); g.save(); g.strokeStyle = '#ff3d3d'; g.lineWidth = 4; line(S * 0.8, S * 0.12, S * 0.92, S * 0.2); line(S * 0.86, S * 0.08, S * 0.86, S * 0.24); g.restore(); break;
    case 10: dot(L, EY, 6); dot(Rr, EY, 6); nose(); omega(); break;
    case 11: arcUp(L, EY); line(Rr - 12, EY - 8, Rr + 10, EY); line(Rr + 10, EY, Rr - 12, EY + 8); omega(); g.save(); g.fillStyle = '#ff6f8a'; g.beginPath(); g.ellipse(cx + 6, MY + 10, 7, 9, 0, 0, 7); g.fill(); g.restore(); break;
    case 12: arcDown(L, EY - 4); arcDown(Rr, EY - 4); nose(); omega(); blush(0.85); break;
    case 13: [L, Rr].forEach((x) => { g.beginPath(); for (let a = 0; a < 14; a += 0.3) g.lineTo(x + Math.cos(a) * a * 1.1, EY + Math.sin(a) * a * 1.1); g.lineWidth = 3; g.stroke(); }); g.lineWidth = S * 0.045; g.beginPath(); g.moveTo(cx - 14, MY + 4); for (let k = 0; k <= 4; k++) g.lineTo(cx - 14 + k * 7, MY + (k % 2 ? 10 : 2)); g.stroke(); break;
    case 14: [L, Rr].forEach((x) => { line(x - 10, EY - 10, x + 10, EY + 10); line(x + 10, EY - 10, x - 10, EY + 10); }); g.beginPath(); g.ellipse(cx, MY + 6, 7, 5, 0, 0, 7); g.stroke(); break;
    case 15: line(L - 14, EY - 2, L + 14, EY - 2); line(Rr - 14, EY - 2, Rr + 14, EY - 2); dot(L, EY + 4, 5); dot(Rr, EY + 4, 5); line(cx - 10, MY + 4, cx + 10, MY + 4); break;
    case 16: line(L - 13, EY, L + 13, EY); line(Rr - 13, EY, Rr + 13, EY); nose(); g.beginPath(); g.moveTo(cx - 14, MY); g.lineTo(cx - 7, MY + 7); g.lineTo(cx, MY); g.lineTo(cx + 7, MY + 7); g.lineTo(cx + 14, MY); g.stroke(); break;
    case 17: line(L - 12, EY - 10, L + 10, EY - 16); line(Rr + 12, EY - 10, Rr - 10, EY - 16); eyeDot(S * 0.055); arcDown(cx, MY + 12, 11); break;
    case 18: arcDown(L, EY); arcDown(Rr, EY); g.save(); g.fillStyle = '#7a2b2b'; g.beginPath(); g.ellipse(cx, MY + 8, 13, 16, 0, 0, 7); g.fill(); g.fillStyle = '#ff7a8f'; g.beginPath(); g.ellipse(cx, MY + 16, 8, 6, 0, 0, 7); g.fill(); g.restore(); tear(Rr + 14, EY, 12); break;
    case 19: dot(L, EY, 4); dot(Rr, EY, 4); g.beginPath(); g.ellipse(cx, MY + 8, 5, 14, 0, 0, 7); g.stroke(); break;
    case 20: star(L, EY, S * 0.1); star(Rr, EY, S * 0.1); nose(); omega(); break;
    case 21: arcUp(L, EY); arcUp(Rr, EY); g.save(); g.fillStyle = '#7a2b2b'; g.beginPath(); g.moveTo(cx - 18, MY - 2); g.quadraticCurveTo(cx, MY + 30, cx + 18, MY - 2); g.closePath(); g.fill(); g.fillStyle = '#ff7a8f'; g.beginPath(); g.ellipse(cx, MY + 12, 8, 5, 0, 0, 7); g.fill(); g.restore(); blush(); break;
    case 22: arcDown(L, EY); arcDown(Rr, EY); nose(); dot(cx, MY + 4, 3); g.save(); g.font = `bold ${S * 0.18}px sans-serif`; g.fillStyle = '#6b8cff'; g.fillText('z', S * 0.78, S * 0.24); g.font = `bold ${S * 0.12}px sans-serif`; g.fillText('z', S * 0.9, S * 0.12); g.restore(); break;
    case 23: line(L - 14, EY - 6, L + 12, EY + 2); line(Rr + 14, EY - 6, Rr - 12, EY + 2); dot(L, EY + 6, 5); dot(Rr, EY + 6, 5); line(cx - 9, MY + 4, cx + 9, MY + 4); break;
    case 24: eyeDot(); nose(); arcDown(cx, MY + 10, 8); tear(S * 0.86, S * 0.12, S * 0.18); break;
    case 25: line(L - 12, EY, L + 12, EY); line(Rr - 12, EY, Rr + 12, EY); g.save(); g.fillStyle = 'rgba(255,120,140,.75)'; g.beginPath(); g.arc(S * 0.17, S * 0.6, S * 0.11, 0, 7); g.arc(S * 0.83, S * 0.6, S * 0.11, 0, 7); g.fill(); g.restore(); dot(cx, MY + 4, 5); break;
    case 26: line(L - 12, EY - 4, L + 12, EY + 4); line(Rr + 12, EY - 4, Rr - 12, EY + 4); tear(L, EY + 6, S * 0.32); tear(Rr, EY + 6, S * 0.32); g.save(); g.fillStyle = '#7a2b2b'; g.beginPath(); g.ellipse(cx, MY + 10, 16, 12, 0, Math.PI, 0); g.fill(); g.restore(); break;
    case 27: arcDown(L, EY); arcDown(Rr, EY); g.beginPath(); g.arc(cx, MY, 5, -Math.PI / 2, Math.PI / 2); g.arc(cx, MY + 10, 5, -Math.PI / 2, Math.PI / 2); g.stroke(); heart(S * 0.86, S * 0.18, 8); blush(); break;
    case 28: g.lineWidth = 3; [L, Rr].forEach((x) => { g.beginPath(); g.arc(x, EY, 9, 0, 7); g.stroke(); }); g.lineWidth = S * 0.045; line(cx - 6, MY + 6, cx + 6, MY + 6); break;
    case 29: [L, Rr].forEach((x) => { g.save(); g.fillStyle = '#d6b21a'; g.beginPath(); g.ellipse(x, EY, 12, 13, 0, 0, 7); g.fill(); g.fillStyle = ink; g.beginPath(); g.ellipse(x, EY, 3, 11, 0, 0, 7); g.fill(); g.restore(); }); nose(); omega(); break;
  }
}

/* ---------- geometry: one merged chibi cat, every vertex tagged with a part id ---------- */
// parts: 0 body, 1 head, 2 ears, 3 tail, 4 paws, 5 face, 6 collar, 7 bell, 8 bow, 9 hat, 10 crown
function merge(list) {
  let nv = 0, ni = 0;
  for (const [geo] of list) { nv += geo.attributes.position.count; ni += geo.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), part = new Float32Array(nv), idx = new Uint32Array(ni);
  let vo = 0, io = 0;
  for (const [geo, id] of list) {
    const n = geo.attributes.position.count;
    pos.set(geo.attributes.position.array, vo * 3); nor.set(geo.attributes.normal.array, vo * 3); uv.set(geo.attributes.uv.array, vo * 2);
    part.fill(id, vo, vo + n);
    const gi = geo.index.array; for (let k = 0; k < gi.length; k++) idx[io + k] = gi[k] + vo;
    vo += n; io += gi.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aPart', new THREE.BufferAttribute(part, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
export function makeCatGeometry() {
  const L = [];
  const add = (geo, id, f) => { if (f) f(geo); L.push([geo, id]); };
  add(new THREE.SphereGeometry(0.6, 12, 8), 0, (g) => g.scale(1, 0.82, 0.95).translate(0, -0.36, -0.02));
  add(new THREE.SphereGeometry(0.6, 14, 10), 1, (g) => g.scale(1.08, 0.95, 1).translate(0, 0.2, 0.04));
  for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.2, 0.34, 5), 2, (g) => g.rotateZ(-s * 0.35).translate(s * 0.36, 0.78, 0.0));
  add(new THREE.CylinderGeometry(0.075, 0.1, 0.7, 5, 4), 3, (g) => g.translate(0, 0.35, 0).rotateX(-0.6).translate(0, -0.5, -0.5));
  for (const [x, z] of [[-0.3, 0.32], [0.3, 0.32], [-0.33, -0.22], [0.33, -0.22]]) add(new THREE.SphereGeometry(0.15, 6, 4), 4, (g) => g.scale(1, 0.75, 1.15).translate(x, -0.78, z));
  add(new THREE.PlaneGeometry(0.98, 0.98), 5, (g) => g.translate(0, 0.17, 0.66));
  add(new THREE.TorusGeometry(0.47, 0.065, 4, 12), 6, (g) => g.rotateX(Math.PI / 2).translate(0, -0.2, 0.0));
  add(new THREE.SphereGeometry(0.09, 6, 4), 7, (g) => g.translate(0, -0.3, 0.5));
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.13, 6, 4), 8, (g) => g.scale(1.2, 0.75, 0.5).translate(s * 0.14 + 0.32, 0.68, 0.2));
  add(new THREE.ConeGeometry(0.28, 0.55, 8), 9, (g) => g.rotateZ(0.2).translate(-0.06, 0.98, 0.02));
  add(new THREE.CylinderGeometry(0.27, 0.22, 0.2, 8, 1, true), 10, (g) => g.translate(0, 0.84, 0.02));
  const geo = merge(L);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.2);
  return geo;
}

const VERT = /* glsl */`
attribute float aPart;
attribute vec3 aCol1; attribute vec3 aCol2; attribute vec3 aCol3;
attribute vec4 aParams; // pattern, face, motion, accessory mask
attribute vec4 aShape;  // ear, tail, width, phase
uniform float uTime; uniform float uAnimFrom;
varying vec3 vN; varying vec3 vObj; varying vec3 vC1; varying vec3 vC2; varying vec3 vC3; varying vec2 vUv; varying float vPart; varying float vPat; varying float vFace; varying vec3 vView;
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float bit(float m, float b){ return mod(floor(m / b + 0.001), 2.0); }
void main(){
  vec3 p = position; vec3 n = normal; float part = aPart; float acc = aParams.w;
  float hide = 0.0;
  if (part > 5.5 && part < 6.5) { hide = 1.0 - max(bit(acc,1.0), bit(acc,32.0)); if (bit(acc,32.0) > 0.5) { p.xz *= 1.06; p.y += (p.y + 0.2) * 1.8; } }
  if (part > 6.5 && part < 7.5) hide = 1.0 - bit(acc, 2.0);
  if (part > 7.5 && part < 8.5) hide = 1.0 - bit(acc, 4.0);
  if (part > 8.5 && part < 9.5) hide = 1.0 - bit(acc, 8.0);
  if (part > 9.5) hide = 1.0 - bit(acc, 16.0);
  vObj = p;
  // per-kind shape
  if (part > 1.5 && part < 2.5) { vec3 b = vec3(sign(p.x) * 0.36, 0.64, 0.0); p = b + (p - b) * aShape.x; }
  if (part > 2.5 && part < 3.5) { vec3 b = vec3(0.0, -0.5, -0.5); p = b + (p - b) * aShape.y; }
  p.x *= aShape.z;
  // motions (newest cats only; older cats deep in the jar stay still → LOD)
  float on = float(gl_InstanceID) >= uAnimFrom ? 1.0 : 0.0;
  if (on > 0.5) {
    int m = int(aParams.z + 0.5);
    float t = uTime + aShape.w * 6.2831;
    bool headish = (part > 0.5 && part < 2.5) || (part > 4.5 && part < 5.5) || part > 7.5;
    bool tail = part > 2.5 && part < 3.5, ears = part > 1.5 && part < 2.5, paws = part > 3.5 && part < 4.5;
    vec3 hp = vec3(0.0, -0.15, 0.0), tp = vec3(0.0, -0.5, -0.5);
    if (m == 1 && tail) { vec3 q = p - tp; q.xy = rot(sin(t * 9.0) * 0.6) * q.xy; p = tp + q; }
    if (m == 2 && tail) { vec3 q = p - tp; q.xz = rot(t * 4.0) * q.xz; p = tp + q; }
    if (m == 3 && ears) { float a = max(0.0, sin(t * 3.0)) * 0.5 * sign(p.x); vec3 b = vec3(sign(p.x) * 0.36, 0.64, 0.0); vec3 q = p - b; q.xy = rot(-a) * q.xy; p = b + q; }
    if (m == 4 && headish) { vec3 q = p - hp; q.xy = rot(sin(t * 1.5) * 0.3) * q.xy; n.xy = rot(sin(t * 1.5) * 0.3) * n.xy; p = hp + q; }
    if (m == 5 && headish) { vec3 q = p - hp; q.xz = rot(sin(t * 10.0) * 0.35) * q.xz; p = hp + q; }
    if (m == 6 && headish) { vec3 q = p - hp; q.yz = rot(sin(t * 5.0) * 0.25) * q.yz; p = hp + q; }
    if (m == 7 && paws) { p.y += sin(t * 18.0 + p.x * 9.0 + p.z * 7.0) * 0.12; p.x += cos(t * 18.0 + p.z * 9.0) * 0.06; }
    if (m == 8) p.y += abs(sin(t * 4.0)) * 0.18;
    if (m == 9) { float s = sin(t * 5.0) * 0.12; p.y *= 1.0 - s; p.xz *= 1.0 + s * 0.6; }
    if (m == 10) { p.xy = rot(sin(t * 6.0 + p.y * 2.0) * 0.18) * p.xy; }
    if (m == 11) { p.xz = rot(t * 3.0) * p.xz; n.xz = rot(t * 3.0) * n.xz; }
    if (m == 12) { float s = max(0.0, sin(t * 1.6)) * 0.22; p.y *= 1.0 + s; p.xz *= 1.0 - s * 0.35; }
    if (m == 13) { float s = 0.5 + 0.5 * sin(t * 1.2); p *= 1.0 - s * 0.12; if (headish) p.y -= s * 0.12; if (tail) { vec3 q = p - tp; q.xz = rot(s * 1.6) * q.xz; p = tp + q; } }
    if (m == 14 && headish) { float s = max(0.0, sin(t * 1.3)); vec3 q = p - hp; q.yz = rot(-s * 0.45) * q.yz; p = hp + q * (1.0 + s * 0.06); }
    if (m == 15) { p.x += sin(t * 8.0 + p.y * 5.0) * 0.06; p.z += cos(t * 7.0 + p.y * 4.0) * 0.05; }
    if (m == 16) { p.x += sin(t * 60.0) * 0.025; p.y += cos(t * 53.0) * 0.02; }
    if (m == 17) { p.x += sin(t * 5.0) * 0.12; p.y += abs(cos(t * 5.0)) * 0.1; p.xy = rot(sin(t * 5.0) * 0.15) * p.xy; }
    if (m == 18 && paws && p.z > 0.0) p.y += max(0.0, sin(t * 7.0 + sign(p.x) * 1.57)) * 0.16;
    if (m == 19 && tail) { vec3 q = p - tp; q.xz = rot(t * 22.0) * q.xz; p = tp + q; }
    if (m == 20 && headish) { p.y += sin(t * 6.0) * 0.06; p.x += sin(t * 3.0) * 0.05; }
    if (m == 21) { p.yz = rot(sin(t * 2.0) * 0.6) * p.yz; n.yz = rot(sin(t * 2.0) * 0.6) * n.yz; }
    if (m == 22) p *= 1.0 + (0.5 + 0.5 * sin(t * 2.5)) * 0.14;
    if (m == 23 && ears) { vec3 b = vec3(sign(p.x) * 0.36, 0.64, 0.0); vec3 q = p - b; q.xy = rot(sign(p.x) * (0.9 + 0.2 * sin(t * 2.0))) * q.xy; p = b + q; }
    if (m == 24) { if (paws) p.y += 0.16; p.y *= 0.9; p.xz *= 1.05; }
    if (m == 25 && paws && p.x > 0.0 && p.z > 0.0) { p.y += 0.45 + sin(t * 8.0) * 0.15; p.x += 0.12; }
    if (m == 26) { p.xy = rot(sin(t * 1.4) * 0.22) * p.xy; n.xy = rot(sin(t * 1.4) * 0.22) * n.xy; }
    if (m == 27) { float h = max(0.0, sin(t * 6.0)); p.y += h * h * 0.3; p.y *= 1.0 - (1.0 - h) * 0.08; }
    if (m == 28) { if (tail) { vec3 q = p - tp; q.xy = rot(sin(t * 7.0) * 0.5) * q.xy; p = tp + q; } if (ears) p.y += sin(t * 9.0) * 0.04; }
    if (m == 29) { float b = pow(max(0.0, sin(t * 7.0)), 8.0); p *= 1.0 + b * 0.1; }
    if (m == 0) { float s = sin(t * 2.0) * 0.03; p.y *= 1.0 + s; p.xz *= 1.0 - s * 0.5; }
  }
  p *= 1.0 - hide;
  vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vec4 mv = viewMatrix * wp;
  vN = normalize(normalMatrix * mat3(instanceMatrix) * n);
  vView = -mv.xyz;
  vC1 = aCol1; vC2 = aCol2; vC3 = aCol3; vUv = uv; vPart = part; vPat = aParams.x; vFace = aParams.y;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */`
uniform sampler2D uFaces;
varying vec3 vN; varying vec3 vObj; varying vec3 vC1; varying vec3 vC2; varying vec3 vC3; varying vec2 vUv; varying float vPart; varying float vPat; varying float vFace; varying vec3 vView;
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main(){
  vec3 W = vec3(0.97, 0.95, 0.92);
  vec3 p = vObj; vec3 col = vC1;
  int part = int(vPart + 0.5); int pat = int(vPat + 0.5);
  if (part == 5) {
    float f = floor(vFace + 0.5);
    vec2 uv = (vec2(mod(f, 6.0), floor(f / 6.0)) + vec2(vUv.x, 1.0 - vUv.y)) / vec2(6.0, 5.0);
    vec4 t = texture2D(uFaces, vec2(uv.x, 1.0 - uv.y));
    if (t.a < 0.45) discard;
    gl_FragColor = vec4(t.rgb, 1.0); return;
  }
  if (part <= 4) {
    bool paw = part == 4, tail = part == 3, ear = part == 2, head = part == 1;
    if (pat == 1) { float s = sin(p.y * 16.0 + noise(p * 3.0) * 4.0 + abs(p.x) * 3.0); col = mix(vC1, vC1 * 0.55, smoothstep(0.3, 0.7, s)); }
    else if (pat == 2) { col = mix(vC1, vC2, step(0.66, noise(p * 4.5 + 3.1))); }
    else if (pat == 3) { if ((p.z > 0.12 && p.y < -0.12 && !tail) || paw || (head && p.y < 0.12 && p.z > 0.3 && abs(p.x) < 0.35)) col = W; }
    else if (pat == 4) { col = W; float a = noise(p * 2.6 + 1.7), b = noise(p * 2.6 + 9.3); if (a > 0.52) col = vC1; if (b > 0.58) col = vC2; if (ear || tail) col = mix(vC1, vC2, step(0.5, b)); }
    else if (pat == 5) { col = mix(vec3(0.96, 0.9, 0.8), vC1, 0.35); float d = 0.0; if (ear || tail || paw) d = 1.0; if (head && p.z > 0.25) d = smoothstep(0.42, 0.1, length(p.xy - vec2(0.0, 0.12))); col = mix(col, vC2 * 0.8, d); }
    else if (pat == 6) { if (p.y < -0.32 + (noise(p * 3.0) - 0.5) * 0.2 || paw) col = W; }
    else if (pat == 7) { col = mix(vC1, vC2, step(0.5, noise(p * 6.0))); col = mix(col, vec3(0.2, 0.14, 0.1), step(0.72, noise(p * 9.0 + 4.0)) * 0.6); }
    else if (pat == 8) { if (paw || (tail && p.y > -0.05) || (p.z > 0.4 && p.y < -0.2 && p.y > -0.55)) col = W; }
    else if (pat == 9) { if ((head && p.z > 0.0 && p.y < 0.36 - abs(p.x) * 1.1) || (!head && p.y < -0.3 && !tail) || paw) col = W; }
    if (ear) col = mix(col, vec3(1.0, 0.7, 0.75), smoothstep(0.1, 0.0, abs(p.z - 0.12)) * 0.0);
  } else if (part == 7 || part == 10) { col = vec3(1.0, 0.8, 0.22); }
  else if (part == 9) { col = mix(vC3, W, step(0.5, fract(p.y * 7.0))); }
  else { col = vC3; }
  vec3 n = normalize(vN); vec3 v = normalize(vView);
  vec3 L = normalize(vec3(0.4, 0.85, 0.55));
  float dif = max(dot(n, L), 0.0);
  float hemi = 0.5 + 0.5 * n.y;
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  vec3 c = col * (0.42 + 0.22 * hemi + 0.62 * dif) + vec3(1.0, 0.92, 0.8) * rim * 0.22;
  float spec = pow(max(dot(reflect(-L, n), v), 0.0), 24.0) * 0.12;
  gl_FragColor = vec4(c + spec, 1.0);
  #include <colorspace_fragment>
}`;

export function makeCatMaterial(faceTex) {
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG,
    uniforms: { uTime: { value: 0 }, uAnimFrom: { value: 0 }, uFaces: { value: faceTex } },
  });
}
