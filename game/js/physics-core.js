// ねこ瓶ベンチ — 物理コア（Rapier WASM）。Web Worker から使う（Node のテストからも同じものを使う）。
// ねこは注ぎ口から一匹ずつ出す。注ぐ間隔はメインスレッドの描画FPSコントローラが決める。
// 物理ステップは固定 1/60 秒。スコア＝注いだ総数（上限なし）。
export const DT = 1 / 60;
export const GRAVITY = -18;
export const OPEN_R = 1.0;      // バケツ底の注ぎ口の半径（見た目のバケツと同じ）
export const OPEN_Y = -0.8;     // 注ぎ口のローカル高さ
export const SPAWN_V = 24;      // 注ぎ口から出るときの初速（バケツの下向き, m/s）
export const KILL_Y = -3;      // 床より下に落ちたねこは数えたうえで物理から外す
export const BUCKET_UP = 2.2;  // バケツの高さ（水底からの見通し用。カメラの上端）
export const CAT_DENSITY = 1.4; // 水に対するねこの比重。水より重く、元気に泳いだあとゆっくり沈む
export const FLOOR_Y = 0.3;     // 水底（砂の上面）の高さ
/** 水面の高さ（画面の上のほう）。バケツのすぐ上。海の中なので水位は変わらない。 */
export const oceanSurface = (H) => H + BUCKET_UP + 0.55;
/** 画面に映る広さ（カメラ・バケツの移動範囲）。水槽の寸法ではない。 */
export function worldDims(aspect, wide = false) {
  const a = Math.max(0.3, Math.min(2.6, aspect || 0.5));
  const topPad = BUCKET_UP + 1.55, botPad = 1.0;
  let hx, H;
  if (a < 1) { hx = 3.1; H = Math.max(6.5, Math.min(16, (2 * hx + 0.5) / a - topPad - botPad)); }
  else { H = wide ? 4.6 : 5.4; hx = Math.max(3.4, Math.min(11, ((H + topPad + botPad) * a - 0.5) / 2)); }
  const hz = a < 1 ? 1.8 : 2.0;
  return { hx, hz, H, bx: Math.max(1.0, hx - 1.25) };
}
/** 水底の広さ。画面よりひとまわり広く、山が画面の中で自然に広がる。大きくはみ出したら落ちる。 */
export function seabedSize(hx, hz) {
  return { tw: 2 * hx + 4.0, td: 2 * hz + 3.0 };
}
/** 水底の岩・サンゴ（物理は固定の球。見た目も同じ位置）。中央の注ぎ位置は少し空けておく。 */
export function seabedDecor(hx, hz) {
  const out = [];
  const add = (type, x, z, r, y0 = 0) => out.push({ type, x, y: FLOOR_Y + r * 0.45 + y0, z, r });
  add('rock', -hx * 0.9, -hz * 0.45, 0.72);
  add('rock', hx * 0.95, hz * 0.28, 0.66);
  add('coral', hx * 0.72, -hz * 0.75, 0.42);
  add('coral', -hx * 0.62, hz * 0.7, 0.4);
  add('rock', -hx * 1.15, hz * 0.08, 0.52);
  add('rock', hx * 0.15, -hz * 1.05, 0.48);
  if (hx > 5) { add('rock', hx * 1.2, -hz * 0.4, 0.58); add('coral', -hx * 1.05, -hz * 0.55, 0.46); add('rock', hx * 0.55, hz * 0.85, 0.5); add('coral', hx * 1.05, hz * 0.55, 0.4); }
  return out;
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
  const { r, hx, hz, H } = opt;
  const world = new RAPIER.World({ x: 0, y: GRAVITY, z: 0 });
  world.timestep = DT;
  const fixed = (desc) => world.createCollider(desc.setFriction(0.3).setRestitution(0.1));
  const { tw, td } = seabedSize(hx, hz);
  const hw = tw / 2, hd = td / 2;
  // 広い水底だけ（壁も囲いもない）。砂の上面 = FLOOR_Y。端を大きくはみ出したら深いほうへ落ちる。
  const floorHalf = 0.4;
  fixed(RAPIER.ColliderDesc.cuboid(hw, floorHalf, hd).setTranslation(0, FLOOR_Y - floorHalf, 0));
  // 岩・サンゴ（固定の球。見た目と同じ位置）
  for (const d of seabedDecor(hx, hz)) fixed(RAPIER.ColliderDesc.ball(d.r * 0.92).setTranslation(d.x, d.y, d.z));
  const probe = new RAPIER.Ball(r * 0.999);
  const ID_ROT = { x: 0, y: 0, z: 0, w: 1 };
  const spots = spawnSpots(r);
  // 生存ねこ（スロット配列, swap-remove）
  let cap = 4096, n = 0;
  let bodiesA = new Array(cap), ids = new Uint32Array(cap), pose = new Float32Array(cap * 7), inFlag = new Uint8Array(cap), frz = new Uint8Array(cap), slowT = new Float32Array(cap), born = new Uint32Array(cap);
  const slotOf = new Map(); // handle -> slot
  const CAT_V = (4 / 3) * Math.PI * r ** 3;
  const oceanY = oceanSurface(H);
  const s = {
    world, spots, nextId: 1, poured: 0, inside: 0, steps: 0, waterY: oceanY, swimN: 0,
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
    const n2 = new Uint32Array(cap); n2.set(born.subarray(0, n)); born = n2;
  }
  function addCat(x, y, z, vx, vy, vz, rnd) {
    if (n >= cap) grow();
    const id = s.nextId++;
    const q = randQuat(rnd);
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation(q)
      .setLinvel(vx, vy, vz).setAngvel({ x: (rnd() - 0.5) * 6, y: (rnd() - 0.5) * 6, z: (rnd() - 0.5) * 6 }).setAngularDamping(0.3).setLinearDamping(0.02).setCcdEnabled(true).setCanSleep(false));
    world.createCollider(RAPIER.ColliderDesc.ball(r).setFriction(0.12).setRestitution(0.12), body);
    const k = n++;
    bodiesA[k] = body; ids[k] = id; slotOf.set(body.handle, k); inFlag[k] = 0; frz[k] = 0; slowT[k] = 0; born[k] = s.steps;
    const o = k * 7; pose[o] = x; pose[o + 1] = y; pose[o + 2] = z; pose[o + 3] = q.x; pose[o + 4] = q.y; pose[o + 5] = q.z; pose[o + 6] = q.w;
    return id;
  }
  function removeSlot(k) {
    const body = bodiesA[k]; slotOf.delete(body.handle); world.removeRigidBody(body);
    if (inFlag[k]) s.inside--;
    const last = --n;
    if (k !== last) {
      const mv = bodiesA[last]; bodiesA[k] = mv; ids[k] = ids[last]; inFlag[k] = inFlag[last]; frz[k] = frz[last]; slowT[k] = slowT[last]; born[k] = born[last]; slotOf.set(mv.handle, k);
      pose.copyWithin(k * 7, last * 7, last * 7 + 7);
    }
    bodiesA[last] = undefined;
  }
  /** 注ぎ口の空いている場所すべてに出す（テスト・互換用）。ゲーム中は pourOne を使う。 */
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
  /** 一匹だけ、注ぎ口の中央から出す。along は噴流に沿って口から下へずらす距離（同じステップで連続するとき重ならないように）。 */
  s.pourOne = (rnd, onCat, along = 0) => {
    const b = s.bucket, sn = Math.sin(b.rot), cs = Math.cos(b.rot);
    const ly0 = OPEN_Y - r * 1.05 - along;
    const tries = 6;
    for (let t = 0; t < tries; t++) {
      const rad = t === 0 ? 0 : r * 0.35 * t;
      const ang = t * 2.39996;
      const lx = Math.cos(ang) * rad, lz = Math.sin(ang) * rad;
      if (lx * lx + lz * lz > (OPEN_R - r * 0.95) * (OPEN_R - r * 0.95)) continue;
      const x = b.x + lx * cs - ly0 * sn, y = b.y + lx * sn + ly0 * cs, z = lz;
      if (world.intersectionWithShape({ x, y, z }, ID_ROT, probe) !== null) continue;
      const id = addCat(x, y, z, sn * SPAWN_V + b.vel * 0.5 + (rnd() - 0.5) * 0.2, -cs * SPAWN_V, (rnd() - 0.5) * 0.2, rnd);
      if (onCat) onCat(id);
      return 1;
    }
    return 0;
  };
  s.isFrozen = (i) => !!frz[i];
  const parkQueue = [];
  s.takeParked = () => {
    const pn = parkQueue.length;
    if (!pn) return { n: 0, pose: null, ids: null };
    const pp = new Float32Array(pn * 7), pi = new Uint32Array(pn);
    for (let i = 0; i < pn; i++) { const k = parkQueue[i]; pp.set(pose.subarray(k * 7, k * 7 + 7), i * 7); pi[i] = ids[k]; }
    parkQueue.length = 0;
    return { n: pn, pose: pp, ids: pi };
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
  /** 水中のねこに浮力・抵抗・元気な3Dの泳ぎ。比重 CAT_DENSITY のままで、しばらくたっぷり泳いでからゆっくり沈む。 */
  s.applyWater = () => {
    s.waterY = oceanY;
    const wy = s.waterY, tt = s.steps * DT;
    s.swimN = 0;
    for (let k = 0; k < n; k++) {
      if (frz[k]) continue;
      const body = bodiesA[k], p = body.translation();
      const frac = subFrac(p.y, wy);
      body.resetForces(true); body.resetTorques(true);
      if (frac <= 0.02) {
        body.setLinearDamping(0.6); body.setAngularDamping(0.6);
        if (p.y > wy - r) {
          body.wakeUp();
          const vel = body.linvel();
          if (vel.y > 0) body.setLinvel({ x: vel.x * 0.85, y: Math.min(vel.y * 0.12, 0.2), z: vel.z * 0.85 }, true);
          body.addForce({ x: 0, y: GRAVITY * Math.max(body.mass(), 1e-6) * 3, z: 0 }, true);
        }
        continue;
      }
      body.wakeUp();
      const age = (s.steps - born[k]) * DT;
      const v = body.linvel();
      const v2 = v.x * v.x + v.y * v.y + v.z * v.z;
      const nearFloor = p.y < FLOOR_Y + r * 3.8 && Math.abs(p.x) < hw - r && Math.abs(p.z) < hd - r;
      // 最初は全力で泳ぐ。水底に近づいたら・時間が経ったら泳ぎを弱めて山に降りる。注ぎの上限はない。
      const swimK = age < 6.5 ? 1 : (nearFloor && age > 7.5 ? 0.05 : Math.max(0.16, 1.1 - (age - 6.5) * 0.13));
      body.setLinearDamping(nearFloor && age > 7.5 ? 2.8 : 1.35);
      body.setAngularDamping(nearFloor && age > 7.5 ? 2.0 : 0.95);
      const mass = Math.max(body.mass(), 1e-6), dragK = 0.8 * frac * mass;
      // 浮力は比重どおり。泳いでいるあいだだけ、沈む分を泳ぎの揚力で半分ほど打ち消し、長く泳がせる。
      const lift = -GRAVITY * mass * (1 - 1 / CAT_DENSITY) * frac * (0.58 * swimK);
      let fx = -v.x * dragK, fy = -GRAVITY * mass * (1 / CAT_DENSITY) * frac + lift - v.y * dragK, fz = -v.z * dragK;
      const id = ids[k], h = h32(id), style = h % 10, ph = ((h & 1023) / 1024) * 6.2832;
      const w1 = 1.4 + (h % 9) * 0.28, w2 = 2.0 + ((h >>> 4) % 11) * 0.22, amp = (22 + (h % 13) * 3) * swimK;
      let sx = 0, sy = 0, sz = 0;
      if (style === 0) { // びゅんびゅんダッシュ（3Dに飛び回る）
        const pulse = Math.max(0, Math.sin(tt * w1 + ph)) ** 5; const surge = pulse * amp * 3.2;
        sx = Math.sin(ph * 1.7 + tt * 0.3) * surge; sy = Math.cos(ph * 1.1) * surge * 0.9; sz = Math.cos(ph * 2.1) * surge;
      } else if (style === 1) { // よこ回りループ
        sx = Math.cos(tt * w1 + ph) * amp * 1.6; sz = Math.sin(tt * w1 + ph) * amp * 1.6; sy = Math.sin(tt * w2 + ph) * amp * 0.9;
      } else if (style === 2) { // たてループ（でんぐり）
        sx = Math.sin(tt * 0.7 + ph) * amp * 0.7; sy = Math.cos(tt * w1 + ph) * amp * 1.8; sz = Math.sin(tt * w2 + ph) * amp * 0.7;
        body.addTorque({ x: Math.cos(tt * w1) * 8 * swimK, y: 0, z: Math.sin(tt * w1) * 8 * swimK }, true);
      } else if (style === 3) { // 8の字
        sx = Math.sin(tt * w1 + ph) * amp * 1.7; sz = Math.sin(tt * w1 * 2 + ph) * amp * 1.1; sy = Math.cos(tt * w2 + ph) * amp * 0.85;
      } else if (style === 4) { // らせん
        const ang = tt * w2 + ph; sx = Math.cos(ang) * amp * 1.4; sz = Math.sin(ang) * amp * 1.4; sy = Math.sin(tt * w1 * 0.5 + ph) * amp * 1.1;
      } else if (style === 5) { // 追いかけ（くねくね3D）
        sx = Math.sin(tt * w2 + ph) * amp * 1.5 + Math.sin(tt * w1 * 2.2 + ph) * amp * 0.6;
        sy = Math.sin(tt * w1 + ph * 1.4) * amp * 1.2; sz = Math.cos(tt * w2 * 0.8 + ph) * amp * 1.5;
      } else if (style === 6) { // ごろごろロール
        sx = Math.sin(tt * 0.8 + ph) * amp * 0.9; sy = Math.cos(tt * 0.9 + ph) * amp * 0.8; sz = Math.cos(tt * 0.7 + ph) * amp * 0.9;
        body.addTorque({ x: Math.sin(tt * w1) * 12 * swimK, y: 9 * swimK, z: Math.cos(tt * w2) * 10 * swimK }, true);
      } else if (style === 7) { // ジグザグ
        sx = Math.sign(Math.sin(tt * w2 + ph) || 0.01) * amp * 1.5; sz = Math.sign(Math.cos(tt * w1 + ph) || 0.01) * amp * 1.2;
        sy = Math.sin(tt * w1 * 1.6 + ph) * amp * 1.1;
      } else if (style === 8) { // コルクスクリュー
        const ang = tt * w2 * 1.4 + ph; sx = Math.cos(ang) * amp * 1.3; sz = Math.sin(ang) * amp * 1.3; sy = Math.cos(tt * w1 + ph) * amp * 1.3;
        body.addTorque({ x: 0, y: 14 * swimK, z: Math.sin(tt * w1) * 6 * swimK }, true);
      } else { // 急加速→滑空
        const pulse = Math.max(0, Math.sin(tt * w1 * 0.55 + ph)); const surge = pulse ** 4 * amp * 2.8;
        sx = Math.sin(ph) * surge; sz = Math.cos(ph) * surge; sy = (pulse - 0.28) * amp * 1.4;
      }
      if (p.y < FLOOR_Y + r * 1.4) sy = Math.max(sy, amp * 0.4); // 床にめり込まない
      if (p.y > wy - r * 2.2) sy = Math.min(sy, -Math.abs(amp) * 0.35); // 水面の下にとどめる
      if (p.y > wy - r * 0.4) { // 飛び出したら上向き速度を落とす
        if (v.y > 0) body.setLinvel({ x: v.x, y: v.y * 0.15, z: v.z }, true);
        sy -= amp * 1.2;
      }
      // 水底の端の近くは内側へ弱く戻す（落ちるのは自由だが、すぐ落ちすぎない）
      const mx = hw - r * 1.2, mz = hd - r * 1.2;
      if (Math.abs(p.x) > mx) sx -= Math.sign(p.x) * (Math.abs(p.x) - mx) * amp * 0.8;
      if (Math.abs(p.z) > mz) sz -= Math.sign(p.z) * (Math.abs(p.z) - mz) * amp * 0.8;
      body.addForce({ x: fx + sx * frac * mass, y: fy + sy * frac * mass, z: fz + sz * frac * mass }, true);
      s.swimN++;
    }
  };
  s.step = () => { s.applyWater(); world.step(); s.steps++; };
  /** 動いているねこだけ姿勢を読み直し、水底にいる数を更新し、深く沈んだねこを外す。 */
  // 十分泳いだあと、水底の山で止まったねこだけ固定。泳いでいるねこは固定しない。止まったねこは描画側の静的メッシュへ渡す。
  const FREEZE_V2 = 0.45, FREEZE_W2 = 4.0, FREEZE_T = 0.7, frozen = [];
  let lastSyncStep = 0;
  const dead = [];
  s.frozen = 0;
  s.sync = () => {
    dead.length = 0; frozen.length = 0;
    const dts = (s.steps - lastSyncStep) * DT; lastSyncStep = s.steps;
    s.inside = 0;
    world.forEachActiveRigidBody((body) => {
      const k = slotOf.get(body.handle); if (k === undefined || frz[k]) return;
      const t = body.translation(), q = body.rotation(), o = k * 7;
      pose[o] = t.x; pose[o + 1] = t.y; pose[o + 2] = t.z; pose[o + 3] = q.x; pose[o + 4] = q.y; pose[o + 5] = q.z; pose[o + 6] = q.w;
      const onBed = t.y > FLOOR_Y - 0.15 && Math.abs(t.x) < hw && Math.abs(t.z) < hd;
      inFlag[k] = onBed ? 1 : 0;
      if (t.y < KILL_Y) { dead.push(body.handle); return; }
      const age = (s.steps - born[k]) * DT;
      const v = body.linvel(), w = body.angvel();
      const v2 = v.x * v.x + v.y * v.y + v.z * v.z, w2 = w.x * w.x + w.y * w.y + w.z * w.z;
      // 山の上（または水底近く）で、しばらく泳いだあと止まったねこだけ固定。
      if (onBed && age > 7.5 && t.y < FLOOR_Y + Math.max(2.8, r * 10) && v2 < FREEZE_V2 * (age > 12 ? 2.2 : 1) && w2 < FREEZE_W2 * (age > 12 ? 2 : 1)) {
        if ((slowT[k] += dts) > FREEZE_T) { frz[k] = 1; frozen.push(body); parkQueue.push(k); }
      } else slowT[k] = 0;
    });
    // 固定済みも含めて水底にいる数を数え直す
    s.inside = 0;
    for (let i = 0; i < n; i++) if (pose[i * 7 + 1] > FLOOR_Y - 0.15 && Math.abs(pose[i * 7]) < hw && Math.abs(pose[i * 7 + 2]) < hd) s.inside++;
    for (const b of frozen) b.setBodyType(RAPIER.RigidBodyType.Fixed, false);
    s.frozen += frozen.length;
    for (const h of dead) { const k = slotOf.get(h); if (k !== undefined) removeSlot(k); }
    return dead.length;
  };
  s.clear = () => { while (n) removeSlot(n - 1); s.inside = 0; s.waterY = oceanY; s.swimN = 0; s.frozen = 0; parkQueue.length = 0; };
  s.free = () => { world.free(); };
  return s;
}
function randQuat(rnd) {
  const u1 = rnd(), u2 = rnd() * 6.2831853, u3 = rnd() * 6.2831853, a = Math.sqrt(1 - u1), b = Math.sqrt(u1);
  return { x: a * Math.sin(u2), y: a * Math.cos(u2), z: b * Math.sin(u3), w: b * Math.cos(u3) };
}
