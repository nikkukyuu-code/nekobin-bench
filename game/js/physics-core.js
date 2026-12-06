// ねこ瓶ベンチ — 物理コア（Rapier WASM）。Web Worker から使う（Node のテストからも同じものを使う）。
// 処理制限なし: ステップ数・注ぐ数・ねこの数に上限は一切ない。ステップは固定 1/60 秒で、端末が回せるだけ全力で回す。
export const DT = 1 / 60;
export const GRAVITY = -18;
export const OPEN_R = 1.0;      // バケツ底の注ぎ口の半径（見た目のバケツと同じ）
export const OPEN_Y = -0.8;     // 注ぎ口のローカル高さ
export const SPAWN_V = 24;      // 注ぎ口から出るときの初速（バケツの下向き, m/s）
export const KILL_Y = -3;      // 床より下に落ちたねこは数えたうえで物理から外す
export const BUCKET_UP = 2.2;  // バケツの高さ（見えない囲いの縁からの高さ）
export const FENCE_H = 1.3;    // 水底のまわりの見えない囲いの高さ（溢れたねこがいったんここにたまる）
export const WATER_BASE = 0.74; // 互換のため残す（見た目の水面は常に oceanSurface）
export const RIM_GAP = 0.12;    // 見えない囲いの縁の少し下（ここを超えたねこはまわりの水底へ溢れる）
export const CAT_DENSITY = 1.4; // 水に対するねこの比重（1.3〜1.5の中央）。水より明らかに重く、泳ぎながら沈む
export const FLOOR_Y = 0.3;     // 水底（砂の上面）の高さ
export const SPILL_A = 80;      // 越流の流れの強さ（m/s²）
export const LEDGE = 1.7;       // 見えない囲いのまわりの水底の幅（溢れたねこの受け皿）
export const tableSize = (hx, hz) => ({ tw: 2 * hx + 2 * LEDGE, td: 2 * hz + 2 * LEDGE });
/** 水面の高さ（画面の上のほう）。バケツのすぐ上。水位は変位で変わらない（海の中にいるため）。 */
export const oceanSurface = (H) => H + BUCKET_UP + 0.55;

/** 画面（縦横比）いっぱいに見える範囲の寸法。物理の見えない囲いとカメラが同じ値を使う。 */
export function tankDims(aspect, wide = false) {
  const a = Math.max(0.3, Math.min(2.6, aspect || 0.5));
  const topPad = BUCKET_UP + 1.55, botPad = 1.0;
  let hx, H;
  if (a < 1) { hx = 3.1; H = Math.max(6.5, Math.min(16, (2 * hx + 0.5) / a - topPad - botPad)); }
  else { H = wide ? 4.6 : 5.4; hx = Math.max(3.4, Math.min(11, ((H + topPad + botPad) * a - 0.5) / 2)); }
  const hz = a < 1 ? 1.8 : 2.0;
  return { hx, hz, H, bx: Math.max(1.0, hx - 1.25) };
}
/** 水底の岩・サンゴ（物理は固定の球。見た目も同じ位置）。決まった並びなので Worker と描画で一致する。 */
export function tankDecor(hx, hz, H) {
  const out = [], k = Math.min(1, hx / 4.5);
  const add = (type, x, z, r, y0 = 0) => out.push({ type, x, y: FLOOR_Y + r * 0.45 + y0, z, r });
  add('rock', -(hx - 0.9 * k - 0.15), -hz * 0.35, 0.85 * k + 0.2);
  add('rock', hx - 0.8 * k - 0.15, hz * 0.30, 0.75 * k + 0.2);
  add('coral', hx - 0.55, -hz * 0.55, 0.42 * k + 0.12);
  add('coral', -(hx - 0.5), hz * 0.5, 0.38 * k + 0.12);
  if (hx > 5) { add('rock', -hx * 0.55, -hz * 0.6, 0.6); add('coral', hx * 0.6, -hz * 0.5, 0.5); add('rock', hx * 0.35, -hz * 0.6, 0.45); add('coral', -hx * 0.8, hz * 0.2, 0.4); }
  return out;
}
/** 見えない囲い（箱）の内側かどうか */
export function inTankBox(x, y, z, hx, hz, H, r) {
  return y > 0.12 && y < H + r * 0.6 && Math.abs(x) < hx - 0.02 && Math.abs(z) < hz - 0.02;
}
/** 見えない囲いの底面積 */
export const tankArea = (hx, hz) => 4 * hx * hz;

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
  const { tw, td } = tableSize(hx, hz);
  // 広い水底（砂の上面 = FLOOR_Y）。囲いの中も外も同じ高さの海の底。見た目の台や水槽は出さない。
  const floorHalf = 0.4;
  fixed(RAPIER.ColliderDesc.cuboid(tw / 2, floorHalf, td / 2).setTranslation(0, FLOOR_Y - floorHalf, 0));
  // 見えない壁（上は開いている）。厚め＝高速でも抜けない。見た目には出さないので、ねこは同じ場所に積もる。
  const th = 1.0, wallH = H / 2 + 0.2;
  fixed(RAPIER.ColliderDesc.cuboid(th / 2, wallH, hz + th).setTranslation(hx + th / 2, wallH - 0.2, 0));
  fixed(RAPIER.ColliderDesc.cuboid(th / 2, wallH, hz + th).setTranslation(-(hx + th / 2), wallH - 0.2, 0));
  fixed(RAPIER.ColliderDesc.cuboid(hx + th, wallH, th / 2).setTranslation(0, wallH - 0.2, hz + th / 2));
  fixed(RAPIER.ColliderDesc.cuboid(hx + th, wallH, th / 2).setTranslation(0, wallH - 0.2, -(hz + th / 2)));
  // 岩・サンゴ（固定の球。見た目と同じ位置）
  for (const d of tankDecor(hx, hz, H)) fixed(RAPIER.ColliderDesc.ball(d.r * 0.92).setTranslation(d.x, d.y, d.z));
  // 水底の縁の見えない囲い（内側が水底の端に一致。高さ FENCE_H を超えたら深いほうへ落ちる）
  const fth = 1.0, hw = tw / 2, hd = td / 2, fh = FENCE_H, fy = FLOOR_Y + fh / 2 - 0.04;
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
  const rimY = H - RIM_GAP, oceanY = oceanSurface(H), AREA = tankArea(hx, hz), VRim = AREA * rimY;
  const inBowl = (x, y, z) => inTankBox(x, y, z, hx, hz, H, r);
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
    s.waterY = oceanY; // 海の中にいるので水面は常に上。変位では動かさない。
    const wy = s.waterY, tt = s.steps * DT;
    s.swimN = 0;
    for (let k = 0; k < n; k++) {
      if (frz[k]) continue;
      const body = bodiesA[k], p = body.translation();
      const frac = subFrac(p.y, wy);
      body.resetForces(true); body.resetTorques(true);
      // 見えない囲いの縁まで来たねこを外（まわりの水底）へ運ぶ＝満杯でも注ぎがふさがらない。
      let ox = 0, oz = 0;
      if (p.y > rimY - 0.55 && p.y < H + 7 && Math.abs(p.x) < hx + 0.35 && Math.abs(p.z) < hz + 0.35) {
        const over = Math.min(1, (p.y - (rimY - 0.55)) / 1.2) * SPILL_A * CAT_V;
        const sgn = Math.abs(p.x) > 0.25 ? Math.sign(p.x) : ((ids[k] & 1) ? 1 : -1);
        ox = sgn * over; oz = Math.sign(p.z || 1) * over * 0.5;
      }
      if (frac <= 0.02) { body.setLinearDamping(0.02); body.setAngularDamping(0.3); if (ox || oz) { body.wakeUp(); body.addForce({ x: ox, y: 0, z: oz }, true); } continue; }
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
      else if (style === 3) { const ang = tt * w1 + ph; sx = -(p.z / hz) * 2.2 * w1 + Math.sin(ang) * amp * 0.3; sz = (p.x / hx) * 2.2 * w1 + Math.cos(ang) * amp * 0.3; sy = Math.sin(tt * 0.8 + ph) * amp * 0.55; }
      else if (style === 4) { const ang = tt * w2 + ph; sx = Math.cos(ang) * amp; sz = Math.sin(ang) * amp; sy = Math.sin(tt * 0.7 + ph) * amp * 0.95; }
      else if (style === 5) { sx = Math.sin(tt * w2 * 2 + ph) * amp * 1.2; sz = Math.sin(tt * w1 * 2 + ph * 2) * amp * 1.2; sy = Math.sin(tt * w1 + ph) * amp * 0.95; }
      else if (style === 6) { sx = Math.sin(tt * 0.5 + ph) * amp * 0.7; sz = Math.cos(tt * 0.4 + ph) * amp * 0.7; sy = Math.cos(tt * 0.6 + ph) * amp * 0.7; body.addTorque({ x: Math.sin(tt * w1) * 4, y: 5.5, z: Math.cos(tt * w2) * 3 }, true); }
      else { const pulse = Math.max(0, Math.sin(tt * w1 + ph)); const surge = pulse ** 4 * amp * 2; sx = Math.sin(ph) * surge; sz = Math.cos(ph) * surge; sy = (pulse - 0.35) * amp; }
      { // 見えない囲いの内側にいるときだけ、壁に近づいたら内側へ（溢れたねこは引き戻さない）
        if (p.y < rimY && Math.abs(p.x) < hx && Math.abs(p.z) < hz) {
          const ex = Math.abs(p.x) - (hx - 1.0), ez = Math.abs(p.z) - (hz - 0.55);
          if (ex > 0) sx -= Math.sign(p.x) * ex * amp * 1.6;
          if (ez > 0) sz -= Math.sign(p.z) * ez * amp * 2.2;
        }
      }
      // まわりの水底（囲いの外）では泳ぎの力を止めて沈めて積もらせる（見た目は水中のまま、固定できるように）
      const outside = Math.abs(p.x) >= hx || Math.abs(p.z) >= hz;
      if (outside && p.y < H) { sx = 0; sy = 0; sz = 0; body.setLinearDamping(2.6); body.setAngularDamping(1.6); }
      else {
        // 泳ぎの上下は残すが、大きさは沈む力（自重−浮力）を上回らないようにする
        sy *= 0.4;
        if (p.y < FLOOR_Y + 0.1 + r) sy += amp * 0.5; // 床にめり込まない程度にだけ上へ
        if (p.y > wy - r * 1.2 && style !== 7) sy -= amp * 0.45;
      }
      body.addForce({ x: fx + sx * frac * mass + ox, y: fy + sy * frac * mass, z: fz + sz * frac * mass + oz }, true);
      s.swimN++;
    }
  };
  s.step = () => { s.applyWater(); world.step(); s.steps++; };
  /** 動いているねこだけ姿勢を読み直し、鉢の中の数を更新し、床下に落ちたねこを外す。 */
  // まわりの水底で止まったねこ、または囲いの中で詰まったねこは「固定」。泳いでいるねこは固定しない。処理制限・注ぎの上限はなし。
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
      // まわりの水底（囲いの真上以外）で止まったねこは固定。囲いの真上のこんもりは固定しない＝あふれてころがり落ち、注ぎがふさがらない。
      const onYard = !inn && t.y > FLOOR_Y - 0.05 && Math.abs(t.x) < hw - r * 0.1 && Math.abs(t.z) < hd - r * 0.1 && !(Math.abs(t.x) < hx && Math.abs(t.z) < hz);
      const fill = (s.inside * CAT_V) / Math.max(VRim, 1e-6);
      const packedLow = inn && fill > 0.22 && t.y < Math.max(0.7, s.waterY * 0.42);
      const packedAll = inn && fill > 0.36 && t.y < s.waterY * 0.9;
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
  s.clear = () => { while (n) removeSlot(n - 1); s.inside = 0; s.waterY = oceanY; s.swimN = 0; };
  s.free = () => { world.free(); };
  return s;
}
function randQuat(rnd) {
  const u1 = rnd(), u2 = rnd() * 6.2831853, u3 = rnd() * 6.2831853, a = Math.sqrt(1 - u1), b = Math.sqrt(u1);
  return { x: a * Math.sin(u2), y: a * Math.cos(u2), z: b * Math.sin(u3), w: b * Math.cos(u3) };
}
