// ねこ瓶ベンチ — 物理コア（Rapier WASM）。Web Worker から使う（Node のテストからも同じものを使う）。
// 処理制限なし: ステップ数・注ぐ数・ねこの数に上限は一切ない。ステップは固定 1/60 秒で、端末が回せるだけ全力で回す。
export const DT = 1 / 60;
export const GRAVITY = -18;
export const OPEN_R = 1.0;      // バケツ底の注ぎ口の半径（見た目のバケツと同じ）
export const OPEN_Y = -0.8;     // 注ぎ口のローカル高さ
export const SPAWN_V = 24;      // 注ぎ口から出るときの初速（バケツの下向き, m/s）
export const KILL_Y = -3;
export const BUCKET_UP = 3.6;  // バケツの高さ（瓶の口からの高さ）       // 床より下に落ちたねこは数えたうえで物理から外す

// ねこID → 種類・表情・動き・位相・大きさ（メインスレッドと同じ関数）
export function h32(n) { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return n >>> 0; }
export const catKind = (id) => h32(id * 2 + 1) % 1000;
export const catFace = (id) => h32(id * 3 + 11) % 30;
export const catMotion = (id) => h32(id * 5 + 17) % 30;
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
  const tw = R * 4, td = R * 2.4;
  fixed(RAPIER.ColliderDesc.cuboid(tw / 2, 0.3, td / 2).setTranslation(0, -0.3, 0));        // テーブル
  fixed(RAPIER.ColliderDesc.cuboid(R + 0.6, 0.4, R + 0.6).setTranslation(0, -0.15, 0));     // 瓶の底（上面 y=0.25、厚め）
  const N = 24, th = 1.0, wlen = 2 * (R + th / 2) * Math.tan(Math.PI / N) * 1.08;           // 瓶の壁（厚め＝高速でも抜けない）
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    fixed(RAPIER.ColliderDesc.cuboid(wlen / 2, H / 2, th / 2).setTranslation(Math.sin(a) * (R + th / 2), H / 2, Math.cos(a) * (R + th / 2))
      .setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }));
  }
  const probe = new RAPIER.Ball(r * 0.999);
  const ID_ROT = { x: 0, y: 0, z: 0, w: 1 };
  const spots = spawnSpots(r);
  // 生存ねこ（スロット配列, swap-remove）
  let cap = 4096, n = 0;
  let bodiesA = new Array(cap), ids = new Uint32Array(cap), pose = new Float32Array(cap * 7), inFlag = new Uint8Array(cap), frz = new Uint8Array(cap), slowT = new Float32Array(cap);
  const slotOf = new Map(); // handle -> slot
  const R2 = (R - 0.02) ** 2, top = H + r * 0.5;
  const s = {
    world, spots, nextId: 1, poured: 0, inside: 0, steps: 0, bucket: { x: 0, y: H + BUCKET_UP, rot: 0, vel: 0 },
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
      .setLinvel(vx, vy, vz).setAngvel({ x: (rnd() - 0.5) * 6, y: (rnd() - 0.5) * 6, z: (rnd() - 0.5) * 6 }).setAngularDamping(0.3).setLinearDamping(0.02));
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
  s.step = () => { world.step(); s.steps++; };
  /** 動いているねこだけ姿勢を読み直し、瓶の中の数を更新し、床下に落ちたねこを外す。 */
  // 瓶の中で止まったねこは「固定」する（解く必要がない静止物体にする）。山の奥の計算が増え続けない最適化で、全端末に同じ条件。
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
      const inn = t.y > 0.2 && t.y < top && t.x * t.x + t.z * t.z < R2 ? 1 : 0;
      if (inn !== inFlag[k]) { s.inside += inn - inFlag[k]; inFlag[k] = inn; }
      if (t.y < KILL_Y) { dead.push(body.handle); return; }
      if (inn) {
        const v = body.linvel(), w = body.angvel();
        if (v.x * v.x + v.y * v.y + v.z * v.z < FREEZE_V2 && w.x * w.x + w.y * w.y + w.z * w.z < FREEZE_W2) { if ((slowT[k] += dts) > FREEZE_T) { frz[k] = 1; frozen.push(body); } }
        else slowT[k] = 0;
      }
    });
    for (const b of frozen) b.setBodyType(RAPIER.RigidBodyType.Fixed, false);
    s.frozen += frozen.length;
    for (const h of dead) { const k = slotOf.get(h); if (k !== undefined) removeSlot(k); }
    return dead.length;
  };
  s.clear = () => { while (n) removeSlot(n - 1); s.inside = 0; };
  s.free = () => { world.free(); };
  return s;
}
function randQuat(rnd) {
  const u1 = rnd(), u2 = rnd() * 6.2831853, u3 = rnd() * 6.2831853, a = Math.sqrt(1 - u1), b = Math.sqrt(u1);
  return { x: a * Math.sin(u2), y: a * Math.cos(u2), z: b * Math.sin(u3), w: b * Math.cos(u3) };
}
