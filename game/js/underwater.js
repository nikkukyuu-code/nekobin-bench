// ねこ瓶ベンチ — 景色（描画専用）。上は空と猫出し、その下に水面、さらに下は水中。水槽のガラスや枠は描かない。魚は出さない。
import * as THREE from './vendor/three.module.min.js';
import { FLOOR_Y, seabedDecor, seabedSize, oceanSurface } from './physics-core.js?v=20261207001737';

const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function sandTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, '#e8d7a8'); grd.addColorStop(1, '#c9ae78');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 280; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = 1 + Math.random() * 3.5;
    g.fillStyle = `rgba(${180 + Math.random() * 60 | 0},${140 + Math.random() * 50 | 0},${80 + Math.random() * 40 | 0},${0.15 + Math.random() * 0.4})`;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  for (let i = 0; i < 80; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    g.fillStyle = `hsl(${20 + Math.random() * 40},40%,${40 + Math.random() * 35}%)`;
    g.beginPath(); g.ellipse(x, y, 2 + Math.random() * 5, 1.2 + Math.random() * 3, Math.random() * 6, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 1; return t;
}

const CAUSTIC_GLSL = /* glsl */`
float caustic(vec2 uv, float time){
  vec2 p = mod(uv * 6.28318, 6.28318) - 250.0; vec2 i = p; float c = 1.0; float inten = 0.005;
  for (int n = 0; n < 2; n++) { float t = time * (1.0 - (3.5 / float(n + 1))); i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x)); c += 1.0 / length(vec2(p.x / (sin(i.x + t) / inten), p.y / (cos(i.y + t) / inten))); }
  c /= 2.0; c = 1.17 - pow(c, 1.4); return pow(abs(c), 8.0);
}`;

export function buildUnderwater(root, d) {
  const { hx, hz, H } = d;
  const zNear = d.zNear, zFar = d.zFar;
  const rnd = mulberry(20261206);
  const oceanY = oceanSurface(H);
  const { tw, td, zMid } = seabedSize(hx, hz, zNear, zFar);
  const group = new THREE.Group(); root.add(group);
  const fogU = { uFogColor: { value: new THREE.Color(0x8fbdd8) }, uFogNear: { value: 24 }, uFogFar: { value: 70 } };
  const aq = { oceanY, group, parts: {}, zMid };
  aq.setFog = (near, far, color) => {
    fogU.uFogNear.value = near; fogU.uFogFar.value = far;
    if (color) fogU.uFogColor.value.copy(color);
  };

  // 遠くの水（縦のグラデ。水槽の箱にはしない）
  const backGeo = new THREE.SphereGeometry(140, 16, 10);
  const backMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: {
      uTime: { value: 0 }, uOcean: { value: oceanY },
      uTop: { value: new THREE.Color(0x8adcf0) }, uMid: { value: new THREE.Color(0x2378a8) }, uDeep: { value: new THREE.Color(0x06263f) },
      uSky: { value: new THREE.Color(0x9ad4ff) }, uHor: { value: new THREE.Color(0xeef8ff) },
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 uTop,uMid,uDeep,uSky,uHor; uniform float uTime,uOcean; varying vec3 vP;
      void main(){
        vec3 dir = normalize(vP - cameraPosition);
        float yPlay = abs(dir.z) > 1e-4 ? cameraPosition.y + (-cameraPosition.z / dir.z) * dir.y : vP.y;
        float h = clamp(yPlay / 70.0 + 0.42, 0.0, 1.0);
        vec3 water = mix(uDeep, uMid, smoothstep(0.0, 0.5, h));
        water = mix(water, uTop, smoothstep(0.5, 1.0, h));
        float up = pow(clamp(dir.y, 0.0, 1.0), 1.4);
        float sh = 0.5 + 0.5 * sin(vP.x * 0.08 + uTime * 0.4) * sin(vP.z * 0.1 + uTime * 0.3);
        water += vec3(0.35, 0.5, 0.45) * up * (0.25 + 0.2 * sh);
        vec3 sky = mix(uHor, uSky, clamp(dir.y * 0.9 + 0.15, 0.0, 1.0));
        vec3 ld = normalize(vec3(0.28, 0.72, 0.32));
        sky += vec3(1.0, 0.96, 0.82) * pow(max(0.0, dot(dir, ld)), 42.0) * 0.9;
        float skyMix = smoothstep(uOcean - 0.25, uOcean + 0.55, yPlay);
        vec3 c = mix(water, sky, skyMix);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const dome = new THREE.Mesh(backGeo, backMat); dome.frustumCulled = false; group.add(dome);

  // 水底（泳ぐ範囲より少し広く、奥へ長い。原点ではなく範囲の中央に置く）
  const sandW = tw, sandD = td;
  const sandT = sandTexture(); sandT.repeat.set(sandW / 2.2, sandD / 2.2);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(sandW, sandD, 8, 6), new THREE.MeshLambertMaterial({ map: sandT, color: 0xf0e0b8 }));
  sand.rotation.x = -Math.PI / 2; sand.position.set(0, FLOOR_Y, zMid); sand.receiveShadow = true; group.add(sand);
  // 横の縁がほんの少しだけ分かる、砂の上の薄いすじ（壁は出さない）
  if (hx) {
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0x6a5a3a, transparent: true, opacity: 0.11, depthWrite: false });
    for (const sx of [-1, 1]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.55, sandD * 0.92), edgeMat);
      strip.rotation.x = -Math.PI / 2; strip.position.set(sx * hx, FLOOR_Y + 0.014, zMid); strip.renderOrder = 1; group.add(strip);
    }
  }

  // 水底のゆれる光
  const causticMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uScale: { value: new THREE.Vector2(sandW * 0.28, sandD * 0.28) }, uAmp: { value: 0.42 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTime; uniform vec2 uScale; uniform float uAmp; varying vec2 vUv; ${CAUSTIC_GLSL}
      void main(){ float c = caustic(vUv * uScale, uTime * 0.35);
        gl_FragColor = vec4(vec3(0.55, 0.9, 1.0) * c * uAmp, 1.0); }`,
  });
  const cFloor = new THREE.Mesh(new THREE.PlaneGeometry(sandW, sandD), causticMat);
  cFloor.rotation.x = -Math.PI / 2; cFloor.position.set(0, FLOOR_Y + 0.012, zMid); cFloor.renderOrder = 2; group.add(cFloor);

  // 岩（物理と同じ位置）＋まわりの飾り（見た目だけ）
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x6d6a66 });
  const coralPal = [0xe07a8a, 0xf0a070, 0xd4c07a, 0xc9789a];
  const addRock = (x, y, z, r, mat) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    m.position.set(x, y, z); m.rotation.set(rnd() * 2, rnd() * 6, rnd() * 2);
    m.scale.set(1, 0.7 + rnd() * 0.5, 0.85 + rnd() * 0.3); m.castShadow = true; m.receiveShadow = true; group.add(m);
  };
  for (const d0 of seabedDecor(hx, hz, zNear, zFar)) {
    if (d0.type === 'rock') addRock(d0.x, d0.y, d0.z, d0.r, rockMat);
    else {
      const mat = new THREE.MeshLambertMaterial({ color: coralPal[Math.floor(rnd() * coralPal.length)] });
      addRock(d0.x, d0.y, d0.z, d0.r * 0.85, mat);
      for (let k = 0; k < 3; k++) {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, d0.r * 1.4, 6), mat);
        arm.position.set(d0.x + (rnd() - 0.5) * d0.r, d0.y + d0.r * 0.6, d0.z + (rnd() - 0.5) * d0.r);
        arm.rotation.set((rnd() - 0.5) * 0.8, 0, (rnd() - 0.5) * 0.8); arm.castShadow = true; group.add(arm);
      }
    }
  }
  // 泳ぐ範囲の外側と奥の岩（見た目だけ。囲いにはしない）
  for (let i = 0; i < 8; i++) {
    const side = i < 4 ? -1 : 1;
    const z = zNear + (zFar - zNear) * (0.15 + (i % 4) * 0.2) + (rnd() - 0.5) * 3;
    addRock(side * (hx + 1.3 + rnd() * 1.6), FLOOR_Y + 0.25 + rnd() * 0.2, z, 0.35 + rnd() * 0.5, rockMat);
  }

  // 海藻
  const weedN = 36;
  const weedGeo = new THREE.PlaneGeometry(0.18, 1, 1, 6); weedGeo.translate(0, 0.5, 0);
  const weed = new THREE.InstancedMesh(weedGeo, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, fog: true, uniforms: { uTime: { value: 0 }, fogColor: fogU.uFogColor, fogNear: fogU.uFogNear, fogFar: fogU.uFogFar },
    vertexShader: `uniform float uTime; varying float vH; varying vec3 vC; attribute vec3 aCol; attribute float aPh;
      #include <fog_pars_vertex>
      void main(){ vH = uv.y; vC = aCol; vec3 p = position;
        p.x += sin(uTime * 0.9 + aPh + uv.y * 3.2) * uv.y * 0.28;
        p.z += cos(uTime * 0.7 + aPh * 1.3) * uv.y * 0.14;
        vec4 w = instanceMatrix * vec4(p, 1.0);
        vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex> }`,
    fragmentShader: `varying float vH; varying vec3 vC;
      #include <fog_pars_fragment>
      void main(){ vec3 c = vC * (0.5 + 0.65 * vH); gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment> }`,
  }), weedN);
  const wCol = new THREE.InstancedBufferAttribute(new Float32Array(weedN * 3), 3);
  const wPh = new THREE.InstancedBufferAttribute(new Float32Array(weedN), 1);
  const dummy = new THREE.Object3D();
  const greens = [new THREE.Color(0x2f8a4a), new THREE.Color(0x1f6a48), new THREE.Color(0x3aaa62), new THREE.Color(0x1a5a40)];
  for (let i = 0; i < weedN; i++) {
    const x = (rnd() * 2 - 1) * (hx - 0.4), z = zNear + (zFar - zNear) * (0.08 + rnd() * 0.9);
    const h = 0.7 + rnd() * 1.6; dummy.position.set(x, FLOOR_Y, z); dummy.rotation.y = rnd() * 6; dummy.scale.set(0.7 + rnd() * 0.8, h, 1); dummy.updateMatrix();
    weed.setMatrixAt(i, dummy.matrix);
    const c = greens[i % greens.length]; wCol.setXYZ(i, c.r, c.g, c.b); wPh.setX(i, rnd() * 6.28);
  }
  weed.geometry.setAttribute('aCol', wCol); weed.geometry.setAttribute('aPh', wPh);
  weed.frustumCulled = false; weed.castShadow = false; group.add(weed); aq.parts.weed = weed;

  // 水面のきらめきは画面の上のほうにだけ出す（世界空間の平面だと水平線が割れて水槽に見えるため）
  const shimMat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform float uTime; varying vec2 vUv;
      void main(){ float top = smoothstep(0.55, 1.0, vUv.y);
        float sp = 0.5 + 0.5 * sin(vUv.x * 30.0 + uTime * 0.8) * sin(vUv.y * 18.0 + uTime * 0.6);
        float a = top * (0.08 + sp * 0.1); gl_FragColor = vec4(vec3(0.75, 0.95, 1.0) * a, 1.0); }`,
  });
  const shim = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shimMat); shim.frustumCulled = false; shim.renderOrder = 10; shim.visible = false; group.add(shim);

  // 上からの光の筋
  const rayMat = (seed) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uSeed: { value: seed } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTime; uniform float uSeed; varying vec2 vUv;
      void main(){ float e = smoothstep(0.0, 0.45, vUv.x) * smoothstep(1.0, 0.55, vUv.x); float f = pow(1.0 - vUv.y, 0.7);
        float s = 0.65 + 0.35 * sin(uTime * 0.55 + uSeed + vUv.y * 3.0); gl_FragColor = vec4(vec3(0.7, 0.95, 1.0) * e * f * s * 0.2, 1.0); }`,
  });
  const rays = [];
  const rayH = oceanY - FLOOR_Y;
  for (let i = 0; i < 3; i++) {
    const rw = 1.2 + rnd() * 2.2, ray = new THREE.Mesh(new THREE.PlaneGeometry(rw, 1), rayMat(rnd() * 8));
    ray.renderOrder = 3; ray.userData = { x: (rnd() * 2 - 1) * hx * 0.85, z: zNear + (zFar - zNear) * (0.15 + rnd() * 0.7), ph: rnd() * 6, rot: (rnd() - 0.5) * 0.25 };
    ray.scale.y = rayH; group.add(ray); rays.push(ray);
  }

  // 漂う泡
  const NB = 48;
  const bubGeo = new THREE.SphereGeometry(1, 8, 6);
  const bubMat = new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.35, depthWrite: false });
  const bubbles = new THREE.InstancedMesh(bubGeo, bubMat, NB);
  const bub = [];
  for (let i = 0; i < NB; i++) {
    bub.push({ x: (rnd() * 2 - 1) * hx, z: zNear + (zFar - zNear) * rnd(), ph: rnd() * 100, spd: 0.25 + rnd() * 0.55, sz: 0.03 + rnd() * 0.08, wob: rnd() * 6 });
  }
  bubbles.frustumCulled = false; bubbles.renderOrder = 5; group.add(bubbles);

  // 小さなちり（プランクトン）
  const NP = 28;
  const pGeo = new THREE.PlaneGeometry(0.05, 0.05);
  const pMat = new THREE.MeshBasicMaterial({ color: 0xc8f0ff, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const motes = new THREE.InstancedMesh(pGeo, pMat, NP);
  const mote = [];
  for (let i = 0; i < NP; i++) mote.push({ x: (rnd() * 2 - 1) * hx, y: FLOOR_Y + rnd() * (oceanY - FLOOR_Y), z: zNear + (zFar - zNear) * rnd(), ph: rnd() * 20, a: 0.2 + rnd() * 0.6 });
  motes.frustumCulled = false; motes.renderOrder = 4; group.add(motes);

  // しぶき（水面に入ったとき用）：輪＋飛び散る水滴
  const splash = [];
  for (let i = 0; i < 8; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.045, 8, 28), new THREE.MeshBasicMaterial({ color: 0xd8f6ff, transparent: true, opacity: 0, depthWrite: false }));
    ring.rotation.x = Math.PI / 2; ring.visible = false; ring.userData = { t: 0, life: 0, kind: 'ring' }; group.add(ring); splash.push(ring);
  }
  const drops = [];
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xe7fbff, transparent: true, opacity: 0.85, depthWrite: false });
  const dropGeo = new THREE.SphereGeometry(0.07, 6, 5);
  for (let i = 0; i < 24; i++) {
    const d0 = new THREE.Mesh(dropGeo, dropMat.clone());
    d0.visible = false; d0.userData = { t: 0, life: 0, vx: 0, vy: 0, vz: 0, kind: 'drop' }; group.add(d0); drops.push(d0);
  }

  // 水面（空と水の境。手前は切って水槽のふちに見えないようにする）
  const surfMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uScale: { value: new THREE.Vector2(sandW * 0.2, sandD * 0.2) }, ...fogU },
    vertexShader: `uniform float uTime; varying vec2 vUv; varying vec3 vW; varying vec3 vView;
      void main(){ vUv = uv;
        vec3 p = position;
        p.z += sin(position.x * 0.22 + uTime * 0.9) * 0.045 + cos(position.y * 0.18 + uTime * 0.7) * 0.03;
        vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vView = cameraPosition - vW;
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime; uniform vec2 uScale; uniform vec3 uFogColor; uniform float uFogNear, uFogFar; varying vec2 vUv; varying vec3 vW; varying vec3 vView; ${CAUSTIC_GLSL}
      void main(){ float c = caustic(vUv * uScale, uTime * 0.3) * 0.85;
        float ripple = 0.5 + 0.5 * sin(vUv.x * 36.0 + uTime * 0.9) * sin(vUv.y * 22.0 + uTime * 0.7);
        vec3 view = normalize(vView);
        float fres = pow(1.0 - abs(clamp(view.y, -1.0, 1.0)), 2.2);
        float front = smoothstep(1.85, 0.65, vW.z);
        float fade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x) * smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
        vec3 water = vec3(0.32, 0.70, 0.92);
        vec3 col = mix(water, vec3(0.88, 0.97, 1.0), fres * 0.7) + vec3(0.75, 0.95, 1.0) * (0.10 + c * 0.40 + ripple * 0.07);
        float alpha = (0.48 + fres * 0.34) * front * fade;
        if (view.y < 0.0) alpha *= 0.72;
        float fd = length(vW - cameraPosition);
        float ff = smoothstep(uFogNear, uFogFar, fd);
        col = mix(col, uFogColor, ff * 0.8); alpha *= 1.0 - ff * 0.45;
        gl_FragColor = vec4(col, alpha); }`,
  });
  const surface = new THREE.Mesh(new THREE.PlaneGeometry((hx * 2 + 8) * 1.05, sandD * 1.08), surfMat);
  surface.rotation.x = Math.PI / 2; surface.position.set(0, oceanY, zMid); surface.renderOrder = 6; surface.frustumCulled = false; group.add(surface);

  // 入水のときの泡（水面の下からわく）
  const NPUFF = 64;
  const puffMat = new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.55, depthWrite: false });
  const puffs = new THREE.InstancedMesh(bubGeo, puffMat, NPUFF);
  const pf = []; for (let i = 0; i < NPUFF; i++) pf.push({ x: 0, y: 0, z: 0, life: 0, sz: 0.05, vx: 0, vy: 0, wob: 0 });
  puffs.frustumCulled = false; puffs.renderOrder = 7; group.add(puffs);
  let pfNext = 0;
  aq.puff = (x, y, z, k = 2) => {
    for (let i = 0; i < k; i++) {
      const q = pf[pfNext]; pfNext = (pfNext + 1) % NPUFF;
      q.x = x + (Math.random() - 0.5) * 0.7; q.y = y + (Math.random() - 0.5) * 0.15; q.z = z + (Math.random() - 0.5) * 0.5;
      q.life = 1; q.sz = 0.035 + Math.random() * 0.06; q.vx = (Math.random() - 0.5) * 0.25; q.vy = 0.5 + Math.random() * 0.7; q.wob = Math.random() * 6;
    }
  };
  aq.update = (now, dt) => {
    surfMat.uniforms.uTime.value = now;
    for (let i = 0; i < NPUFF; i++) {
      const q = pf[i];
      if (q.life > 0) { q.life -= dt * 0.55; q.y += q.vy * dt; q.x += (q.vx + Math.sin(now * 3 + q.wob) * 0.12) * dt; }
      const sc = q.life > 0 ? q.sz * (0.5 + 0.5 * Math.min(1, q.life * 2.5)) : 0;
      dummy.position.set(q.x, q.y, q.z); dummy.scale.setScalar(sc); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
      puffs.setMatrixAt(i, dummy.matrix);
    }
    puffs.instanceMatrix.needsUpdate = true;
    if (backMat.uniforms.uTime) backMat.uniforms.uTime.value = now;
    causticMat.uniforms.uTime.value = now;
    shimMat.uniforms.uTime.value = now;
    if (weed.material.uniforms) weed.material.uniforms.uTime.value = now;
    for (const ray of rays) {
      const u = ray.userData, rh = oceanY - FLOOR_Y;
      ray.scale.y = rh;
      ray.position.set(u.x + Math.sin(now * 0.12 + u.ph) * 0.7, FLOOR_Y + rh / 2, u.z);
      ray.rotation.z = u.rot + Math.sin(now * 0.15 + u.ph) * 0.05;
      ray.material.uniforms.uTime.value = now;
    }
    for (let i = 0; i < NB; i++) {
      const b = bub[i], span = Math.max(0.8, oceanY - FLOOR_Y - 0.2);
      const t = (now * 0.35 * b.spd + b.ph);
      const y = FLOOR_Y + 0.15 + (t * 0.7) % span;
      dummy.position.set(b.x + Math.sin(now * 0.8 + b.wob) * 0.25, y, b.z + Math.cos(now * 0.6 + b.wob) * 0.2);
      dummy.scale.setScalar(b.sz * (0.7 + 0.4 * (y - FLOOR_Y) / span)); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
      bubbles.setMatrixAt(i, dummy.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NP; i++) {
      const m = mote[i];
      dummy.position.set(m.x + Math.sin(now * 0.2 + m.ph) * 0.4, m.y + Math.sin(now * 0.15 + m.ph) * 0.25, m.z);
      dummy.scale.setScalar(0.7 + 0.5 * Math.sin(now + m.ph)); dummy.rotation.set(0, now * 0.2, 0); dummy.updateMatrix();
      motes.setMatrixAt(i, dummy.matrix);
    }
    motes.instanceMatrix.needsUpdate = true;
    for (const ring of splash) {
      if (!ring.visible) continue;
      ring.userData.t += dt; ring.userData.life -= dt * 1.25;
      const k = 0.7 + ring.userData.t * 2.4; ring.scale.set(k, k, k); ring.material.opacity = Math.max(0, ring.userData.life) * 0.75; ring.position.y = oceanY + 0.03;
      if (ring.userData.life <= 0) ring.visible = false;
    }
    for (const d0 of drops) {
      if (!d0.visible) continue;
      const u = d0.userData;
      u.t += dt; u.life -= dt; u.vy -= 18 * dt;
      d0.position.x += u.vx * dt; d0.position.y += u.vy * dt; d0.position.z += u.vz * dt;
      const sc = Math.max(0.02, 0.18 * Math.max(0, u.life) * 1.15);
      d0.scale.setScalar(sc); d0.material.opacity = Math.max(0, u.life) * 0.9;
      if (u.life <= 0 || d0.position.y < oceanY - 0.15) d0.visible = false;
    }
  };
  aq.splash = (x, z) => {
    let used = 0;
    for (const ring of splash) {
      if (used >= 3) break;
      if (ring.visible && ring.userData.life > 0) continue;
      ring.visible = true; ring.position.set(x, oceanY + 0.04, z);
      const sc = 0.55 + used * 0.28;
      ring.scale.set(sc, sc, sc);
      ring.material.opacity = 0.95; ring.userData.life = 1.15; ring.userData.t = 0; used++;
    }
    let nd = 0;
    for (const d0 of drops) {
      if (nd >= 8) break;
      if (d0.visible && d0.userData.life > 0) continue;
      const ang = Math.random() * 6.283, spd = 1.6 + Math.random() * 3.2;
      d0.visible = true; d0.position.set(x + Math.cos(ang) * 0.08, oceanY + 0.12, z + Math.sin(ang) * 0.05);
      d0.userData.vx = Math.cos(ang) * spd; d0.userData.vz = Math.sin(ang) * spd * 0.4;
      d0.userData.vy = 4.0 + Math.random() * 5.0; d0.userData.life = 0.65 + Math.random() * 0.35; d0.userData.t = 0;
      d0.scale.setScalar(0.16 + Math.random() * 0.1); d0.material.opacity = 0.95; nd++;
    }
    aq.puff(x, oceanY - 0.1, z, 6);
  };
  aq.hideWater = () => { shim.visible = false; surface.visible = false; puffs.visible = false; bubbles.visible = false; motes.visible = false; for (const ray of rays) ray.visible = false; cFloor.visible = false; for (const rg of splash) rg.visible = false; for (const d0 of drops) d0.visible = false; };
  return aq;
}
