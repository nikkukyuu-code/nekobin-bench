// ねこ瓶ベンチ — 物理コア（Rapier WASM）。Web Worker から使う（Node のテストからも同じものを使う）。
// 処理制限なし: ステップ数・注ぐ数・ねこの数に上限は一切ない。ステップは固定 1/60 秒で、端末が回せるだけ全力で回す。
export const DT = 1 / 60;
export const GRAVITY = -18;
export const OPEN_R = 1.0;      // バケツ底の注ぎ口の半径（見た目のバケツと同じ）
export const OPEN_Y = -0.8;     // 注ぎ口のローカル高さ
export const SPAWN_V = 24;      // 注ぎ口から出るときの初速（バケツの下向き, m/s）
export const KILL_Y = -3;      // 床より下に落ちたねこは数えたうえで物理から外す
export const BUCKET_UP = 3.6;  // バケツの高さ（瓶の口からの高さ）
export const FENCE_H = 2.8;    // 机の縁の囲いの高さ（この高さまではたまり、満ちたら溢れる）
export const tableSize = (R) => ({ tw: R * 5.2, td: R * 4.4 });
export const WATER_BASE = 0.54; // 最初の水位（お腹の丸い部分）。ねこが入ると変位で上がり、口まで来たら溢れる
export const RIM_GAP = 0.12;    // 水位の上限（縁の少し下＝ここを超えた水分は机へ溢れる）
export const CAT_DENSITY = 1.4; // 水に対するねこの比重（1.3〜1.5の中央）。水より明らかに重く、泳ぎながら沈む

/** 金魚鉢の内側半径（高さ y）。お腹が丸く、口はフレア。 */
export function bowlRadiusAt(y, R, H) {
  const t = Math.max(0, Math.min(1, y / Math.max(H, 1e-6)));
  const keys = [
    [0.00, 0.52], [0.07, 0.70], [0.18, 1.12], [0.38, 1.38],
    [0.58, 1.22], [0.76, 0.92], [0.88, 0.90], [1.00, 1.16],
  ];
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1][0] < t) i++;
  const [t0, a] = keys[i], [t1, b] = keys[Math.min(i + 1, keys.length - 1)];
  const u = t1 > t0 ? (t - t0) / (t1 - t0) : 0;
  const sm = u * u * (3 - 2 * u);
  return R * (a + (b - a) * sm);
}
/** 底から高さ y までの鉢の容積 */
export function bowlVolumeTo(y, R, H, steps = 40) {
  const y1 = Math.max(0, Math.min(H, y));
  if (y1 <= 0) return 0;
  let v = 0, prev = 0;
  for (let i = 0; i <= steps; i++) {
    const yy = y1 * i / steps, rad = bowlRadiusAt(yy, R, H), a = Math.PI * rad * rad;
    if (i) v += (a + prev) * 0.5 * (y1 / steps);
    prev = a;
  }
  return v;
}

// ねこID → 種類・表情・動き・位相・大きさ（メインスレッドと同じ関数）
export function h32(n) { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return n >>> 0; }
export const catKind = (id) => h32(id * 2 + 1) % 1000;
export const catFace = (id, swim = false) => swim ? 30 + (h32(id * 3 + 11) % 18) : h32(id * 3 + 11) % 30;
export const catMotion = (id, swim = false) => swim ? 30 + (h32(id * 5 + 17) % 18) : h32(id * 5 + 17) % 30;
export const catPhase = (id) => (h32(id * 7 + 3) & 1023) / 1024;
export const catScale = (id) => 0.98 + (h32(id + 99) % 1000) / 1000 * 0.08;

/** 注ぎ口の円の中に、ねこ(半径 r)を六方最密で並べたローカル位置 [x,z,...] */
export function spawnSpots(r) {
  const out = [], s = 2.02 * r, lim = OPEN_R - r * 0.95;
  for (let j = -20; j <= 20; j++) for (let i = -20; i <= 20; i++) {
    const x = (i + (j & 1) * 0.5) * s, z = j * s * 0.8660254;
    if (x * x + z * z <= lim * lim + 1e-9) out.push(x, z);
  }
  return out;
}

export function createSim(RAPIER, opt) {
  const { r, R, H } = opt;
  const world = new RAPIER.World({ x: 0, y: GRAVITY, z: 0 });
  world.timestep = DT;
  const fixed = (desc) => world.createCollider(desc.setFriction(0.3).setRestitution(0.1));
  const { tw, td } = tableSize(R);
  fixed(RAPIER.ColliderDesc.cuboid(tw / 2, 0.3, td / 2).setTranslation(0, -0.3, 0));        // テーブル
  // 金魚鉢の底（平らな内側の床）と、高さ方向に半径が変わる壁（お腹が丸い）
  const floorR = bowlRadiusAt(0.22, R, H) + 0.08;
  fixed(RAPIER.ColliderDesc.cylinder(0.14, floorR).setTranslation(0, 0.14, 0));
  const N = 24, th = 1.0, BANDS = 14;
  for (let b = 0; b < BANDS; b++) {
    const y0 = 0.22 + (H - 0.22) * b / BANDS, y1 = 0.22 + (H - 0.22) * (b + 1) / BANDS;
    const mid = (y0 + y1) / 2, hh = (y1 - y0) / 2 + 0.04, rad = bowlRadiusAt(mid, R, H);
    const wlen = 2 * (rad + th / 2) * Math.tan(Math.PI / N) * 1.1;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      fixed(RAPIER.ColliderDesc.cuboid(wlen / 2, hh, th / 2).setTranslation(Math.sin(a) * (rad + th / 2), mid, Math.cos(a) * (rad + th / 2))
        .setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }));
    }
  }
  // 机の縁の囲い（内側がテーブル端に一致。厚め＝高速でも抜けない。高さ FENCE_H を超えたら溢れる）
  const fth = 1.0, hw = tw / 2, hd = td / 2, fh = FENCE_H, fy = fh / 2 - 0.04;
  fixed(RAPIER.ColliderDesc.cuboid(fth / 2, fh / 2 + 0.04, hd + fth).setTranslation(hw + fth / 2, fy, 0));
  fixed(RAPIER.ColliderDesc.cuboid(fth / 2, fh / 2 + 0.04, hd + fth).setTranslation(-(hw + fth / 2), fy, 0));
  fixed(RAPIER.ColliderDesc.cuboid(hw + fth, fh / 2 + 0.04, fth / 2).setTranslation(0, fy, hd + fth / 2));
  fixed(RAPIER.ColliderDesc.cuboid(hw + fth, fh / 2 + 0.04, fth / 2).setTranslation(0, fy, -(hd + fth / 2)));
  const probe = new RAPIER.Ball(r * 0.999);
  const ID_ROT = { x: 0, y: 0, z: 0, w: 1 };
  const spots = spawnSpots(r);
  // 生存ねこ（スロット配列, swap-remove）
  let cap = 4096, n = 0;
  let bodiesA = new Array(cap), ids = new Uint32Array(cap), pose = new Float32Array(cap * 7), inFlag = new Uint8Array(cap), frz = new Uint8Array(cap), slowT = new Float32Array(cap);
  const slotOf = new Map(); // handle -> slot
  const CAT_V = (4 / 3) * Math.PI * r ** 3;
  const rimY = H - RIM_GAP, baseWaterY = H * WATER_BASE;
  const V0 = bowlVolumeTo(baseWaterY, R, H), VRim = bowlVolumeTo(rimY, R, H);
  const inBowl = (x, y, z) => {
    if (y < 0.12 || y > H + r * 0.6) return false;
    const rad = bowlRadiusAt(Math.max(0, y), R, H) - 0.02;
    return x * x + z * z < rad * rad;
  };
  const s = {
    world, spots, nextId: 1, poured: 0, inside: 0, steps: 0, waterY: baseWaterY, swimN: 0,
    bucket: { x: 0, y: H + BUCKET_UP, rot: 0, vel: 0 },
    get count() { return n; }, ids: () => ids, pose: () => pose,
  };
  function grow() {
    cap *= 2;
    const b2 = new Array(cap); for (let i = 0; i < n; i++) b2[i] = bodiesA[i]; bodiesA = b2;
    const i2 = new Uint32Array(cap); i2.set(ids.subarray(0, n)); ids = i2;
    const p2 = new Float32Array(cap * 7); p2.set(pose.subarray(0, n * 7)); pose = p2;
    const f2 = new Uint8Array(cap); f2.set(inFlag.subarray(0, n)); inFlag = f2;
    const z2 = new Uint8Array(cap); z2.set(frz.subarray(0, n)); frz = z2;
    const t2 = new Float32Array(cap); t2.set(slowT.subarray(0, n)); slowT = t2;
  }
  function addCat(x, y, z, vx, vy, vz, rnd) {
    if (n >= cap) grow();
    const id = s.nextId++;
    const q = randQuat(rnd);
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation(q)
      .setLinvel(vx, vy, vz).setAngvel({ x: (rnd() - 0.5) * 6, y: (rnd() - 0.5) * 6, z: (rnd() - 0.5) * 6 }).setAngularDamping(0.3).setLinearDamping(0.02).setCcdEnabled(true).setCanSleep(false));
    world.createCollider(RAPIER.ColliderDesc.ball(r).setFriction(0.12).setRestitution(0.12), body);
    const k = n++;
    bodiesA[k] = body; ids[k] = id; slotOf.set(body.handle, k); inFlag[k] = 0; frz[k] = 0; slowT[k] = 0;
    const o = k * 7; pose[o] = x; pose[o + 1] = y; pose[o + 2] = z; pose[o + 3] = q.x; pose[o + 4] = q.y; pose[o + 5] = q.z; pose[o + 6] = q.w;
    return id;
  }
  function removeSlot(k) {
    const body = bodiesA[k]; slotOf.delete(body.handle); world.removeRigidBody(body);
    if (inFlag[k]) s.inside--;
    const last = --n;
    if (k !== last) {
      const mv = bodiesA[last]; bodiesA[k] = mv; ids[k] = ids[last]; inFlag[k] = inFlag[last]; frz[k] = frz[last]; slowT[k] = slowT[last]; slotOf.set(mv.handle, k);
      pose.copyWithin(k * 7, last * 7, last * 7 + 7);
    }
    bodiesA[last] = undefined;
  }
  /** 注ぎ口の空いている場所すべてにねこを出す（空いていなければ出さない＝物理的に入るだけ）。出した数を返す。 */
  s.pour = (rnd, onCat) => {
    const b = s.bucket, sn = Math.sin(b.rot), cs = Math.cos(b.rot), ly = OPEN_Y - r * 1.05;
    let made = 0;
    for (let i = 0; i < spots.length; i += 2) {
      const lx = spots[i], lz = spots[i + 1];
      const x = b.x + lx * cs - ly * sn, y = b.y + lx * sn + ly * cs, z = lz;
      if (world.intersectionWithShape({ x, y, z }, ID_ROT, probe) !== null) continue;
      const id = addCat(x, y, z, sn * SPAWN_V + b.vel * 0.5 + (rnd() - 0.5) * 0.4, -cs * SPAWN_V, (rnd() - 0.5) * 0.4, rnd);
      made++; if (onCat) onCat(id);
    }
    return made;
  };
  s.dropOne = (rnd, onCat) => { // タイトル画面のデモ用に1匹だけ
    const b = s.bucket, x = b.x + (rnd() - 0.5) * 0.6, y = b.y + OPEN_Y - r * 1.05, z = (rnd() - 0.5) * 0.6;
    if (world.intersectionWithShape({ x, y, z }, ID_ROT, probe) !== null) return 0;
    const id = addCat(x, y, z, b.vel * 0.3, -3, 0, rnd); if (onCat) onCat(id); return 1;
  };
  const subFrac = (cy, wy) => {
    const d = wy - cy;
    if (d <= -r) return 0;
    if (d >= r) return 1;
    const x = d / r;
    return 0.5 + 0.75 * x - 0.25 * x * x * x;
  };
  /** 水位の更新＋水中のねこに浮力・抵抗・3Dの泳ぎの力。比重 CAT_DENSITY で沈みつつ泳ぐ。 */
  s.applyWater = () => {
    let wet = 0;
    for (let k = 0; k < n; k++) {
      const t = bodiesA[k].translation();
      if (inBowl(t.x, t.y, t.z) && t.y < s.waterY + r) wet++;
    }
    const V = V0 + wet * CAT_V;
    if (V >= VRim) s.waterY = rimY;
    else {
      let lo = 0.15, hi = rimY;
      for (let i = 0; i < 10; i++) {
        const mid = (lo + hi) * 0.5;
        if (bowlVolumeTo(mid, R, H) < V) lo = mid; else hi = mid;
      }
      s.waterY = (lo + hi) * 0.5;
    }
    const wy = s.waterY, tt = s.steps * DT;
    s.swimN = 0;
    for (let k = 0; k < n; k++) {
      if (frz[k]) continue;
      const body = bodiesA[k], p = body.translation();
      const frac = inBowl(p.x, p.y, p.z) ? subFrac(p.y, wy) : 0;
      body.resetForces(true); body.resetTorques(true);
      if (frac <= 0.02) { body.setLinearDamping(0.02); body.setAngularDamping(0.3); continue; }
      body.wakeUp();
      body.setLinearDamping(1.55); body.setAngularDamping(1.05);
      const v = body.linvel(), mass = Math.max(body.mass(), 1e-6), dragK = 0.85 * frac * mass;
      // 水より重い（浮力 = 質量×重力 / CAT_DENSITY）。泳ぎの力も質量に比例させ、正味の加速度は下向き。抵抗はそのまま。
      let fx = -v.x * dragK, fy = -GRAVITY * mass * (1 / CAT_DENSITY) * frac - v.y * dragK, fz = -v.z * dragK;
      const id = ids[k], h = h32(id), style = h % 8, ph = ((h & 1023) / 1024) * 6.2832;
      const w1 = 0.7 + (h % 9) * 0.13, w2 = 1.1 + ((h >>> 4) % 11) * 0.11, amp = 10 + (h % 8);
      let sx = 0, sy = 0, sz = 0;
      if (style === 0) { sx = Math.sin(tt * w1 + ph) * amp; sz = Math.cos(tt * w2 + ph * 1.3) * amp; sy = Math.sin(tt * 0.65 + ph) * amp * 0.55; }
      else if (style === 1) { sx = Math.sin(tt * 0.5 + ph) * amp * 0.65; sz = Math.cos(tt * 0.45 + ph) * amp * 0.65; sy = Math.sin(tt * w1 * 0.5 + ph) * amp * 1.15; }
      else if (style === 2) { sy = Math.sin(tt * w1 + ph) * amp * 1.35; sx = Math.cos(tt * 0.4 + ph) * amp * 0.55; sz = Math.sin(tt * 0.35 + ph) * amp * 0.55; }
      else if (style === 3) { const ang = tt * w1 + ph; sx = -p.z * 0.85 * w1 + Math.sin(ang) * amp * 0.3; sz = p.x * 0.85 * w1 + Math.cos(ang) * amp * 0.3; sy = Math.sin(tt * 0.8 + ph) * amp * 0.55; }
      else if (style === 4) { const ang = tt * w2 + ph; sx = Math.cos(ang) * amp; sz = Math.sin(ang) * amp; sy = Math.sin(tt * 0.7 + ph) * amp * 0.95; }
      else if (style === 5) { sx = Math.sin(tt * w2 * 2 + ph) * amp * 1.2; sz = Math.sin(tt * w1 * 2 + ph * 2) * amp * 1.2; sy = Math.sin(tt * w1 + ph) * amp * 0.95; }
      else if (style === 6) { sx = Math.sin(tt * 0.5 + ph) * amp * 0.7; sz = Math.cos(tt * 0.4 + ph) * amp * 0.7; sy = Math.cos(tt * 0.6 + ph) * amp * 0.7; body.addTorque({ x: Math.sin(tt * w1) * 4, y: 5.5, z: Math.cos(tt * w2) * 3 }, true); }
      else { const pulse = Math.max(0, Math.sin(tt * w1 + ph)); const surge = pulse ** 4 * amp * 2; sx = Math.sin(ph) * surge; sz = Math.cos(ph) * surge; sy = (pulse - 0.35) * amp; }
      const pr = Math.hypot(p.x, p.z), wallR = Math.max(0.25, bowlRadiusAt(Math.max(0.05, p.y), R, H) - 0.05);
      if (pr > wallR * 0.7) { const nx = p.x / (pr || 1), nz = p.z / (pr || 1), push = (pr - wallR * 0.7) / (wallR * 0.3 + 0.01) * amp * 1.5; sx -= nx * push; sz -= nz * push; }
      // 泳ぎの上下は残すが、大きさは沈む力（自重−浮力）を上回らないようにする
      sy *= 0.4;
      if (p.y < 0.4 + r) sy += amp * 0.5; // 床にめり込まない程度にだけ上へ
      if (p.y > wy - r * 1.2 && style !== 7) sy -= amp * 0.45;
      body.addForce({ x: fx + sx * frac * mass, y: fy + sy * frac * mass, z: fz + sz * frac * mass }, true);
      s.swimN++;
    }
  };
  s.step = () => { s.applyWater(); world.step(); s.steps++; };
  /** 動いているねこだけ姿勢を読み直し、鉢の中の数を更新し、床下に落ちたねこを外す。 */
  // 机の上、または水が混み合って底（や中層）に詰まったねこは「固定」。泳いでいるねこは固定しない。全端末に同じ条件。処理制限・注ぎの上限はなし。
  const FREEZE_V2 = 0.3, FREEZE_W2 = 3, FREEZE_T = 0.33, frozen = [];
  let lastSyncStep = 0;
  const dead = [];
  s.frozen = 0;
  s.sync = () => {
    dead.length = 0; frozen.length = 0;
    const dts = (s.steps - lastSyncStep) * DT; lastSyncStep = s.steps;
    world.forEachActiveRigidBody((body) => {
      const k = slotOf.get(body.handle); if (k === undefined || frz[k]) return;
      const t = body.translation(), q = body.rotation(), o = k * 7;
      pose[o] = t.x; pose[o + 1] = t.y; pose[o + 2] = t.z; pose[o + 3] = q.x; pose[o + 4] = q.y; pose[o + 5] = q.z; pose[o + 6] = q.w;
      const inn = inBowl(t.x, t.y, t.z) ? 1 : 0;
      if (inn !== inFlag[k]) { s.inside += inn - inFlag[k]; inFlag[k] = inn; }
      if (t.y < KILL_Y) { dead.push(body.handle); return; }
      // 机の上で止まったねこ、または水がいっぱいで詰まったねこだけ固定。まだ泳げる空間があるねこは固定しない。
      const onYard = !inn && t.y > 0.05 && Math.abs(t.x) < hw - r * 0.1 && Math.abs(t.z) < hd - r * 0.1;
      const fill = (s.inside * CAT_V) / Math.max(VRim, 1e-6);
      const packedLow = inn && fill > 0.28 && t.y < Math.max(0.7, s.waterY * 0.38);
      const packedAll = inn && fill > 0.70 && t.y < s.waterY * 0.88;
      if (onYard || packedLow || packedAll) {
        const v = body.linvel(), w = body.angvel();
        if (v.x * v.x + v.y * v.y + v.z * v.z < FREEZE_V2 && w.x * w.x + w.y * w.y + w.z * w.z < FREEZE_W2) { if ((slowT[k] += dts) > FREEZE_T) { frz[k] = 1; frozen.push(body); } }
        else slowT[k] = 0;
      } else slowT[k] = 0;
    });
    for (const b of frozen) b.setBodyType(RAPIER.RigidBodyType.Fixed, false);
    s.frozen += frozen.length;
    for (const h of dead) { const k = slotOf.get(h); if (k !== undefined) removeSlot(k); }
    return dead.length;
  };
  s.clear = () => { while (n) removeSlot(n - 1); s.inside = 0; s.waterY = baseWaterY; s.swimN = 0; };
  s.free = () => { world.free(); };
  return s;
}
function randQuat(rnd) {
  const u1 = rnd(), u2 = rnd() * 6.2831853, u3 = rnd() * 6.2831853, a = Math.sqrt(1 - u1), b = Math.sqrt(u1);
  return { x: a * Math.sin(u2), y: a * Math.cos(u2), z: b * Math.sin(u3), w: b * Math.cos(u3) };
}
