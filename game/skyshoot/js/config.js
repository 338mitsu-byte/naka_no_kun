"use strict";

const W = 960;   // 論理サイズ（canvas はこの座標系で描き、CSS で拡縮する）
const H = 540;

/**
 * ゲームバランス・定数をここに集約。
 * 時間の単位は秒、速度は px/秒。
 */
const CONFIG = {
  MAX_DPR: 3,
  MAX_DT: 0.033,              // 1回の更新で進める時間の上限（秒）
  RESTART_DELAY_MS: 600,      // ゲームオーバー後、再開を受け付けるまでの時間

  BOUNDS: { left: 20, right: W - 20, top: 50, bottom: H - 50 },

  PLAYER: {
    w: 86, h: 86,
    startX: W - 86,
    speed: 340,
    startLife: 3,
    invincibleTime: 1.35,
    hitRadius: 31             // 敵との当たり判定に足す半径
  },

  SHOT: {
    interval: 0.18,
    life: 0.8,                // 弾の寿命（秒）＝射程。画面の約半分まで。隅から撃ち続けても奥の敵には届かない
    // パワーレベルごとの弾: [ox(player.w比), oy, vx, vy, 威力]
    // 拡散弾（vy≠0）は威力が半分。広く当たるが、1体を倒すには正面の弾が要る
    levels: [
      [[-0.44, -7, -560, 0, 1], [-0.36, 13, -520, 0, 1]],
      [[-0.44, -17, -560, 0, 1], [-0.44, 3, -560, 0, 1], [-0.44, 23, -560, 0, 1],
       [-0.36, 3, -540, -110, 0.5], [-0.36, 3, -540, 110, 0.5]],
      [[-0.44, -22, -560, 0, 1], [-0.44, -7, -560, 0, 1], [-0.44, 13, -560, 0, 1], [-0.44, 28, -560, 0, 1],
       [-0.36, 3, -540, -110, 0.5], [-0.36, 3, -540, 110, 0.5],
       [-0.3, 3, -500, -230, 0.5], [-0.3, 3, -500, 230, 0.5]]
    ]
  },

  ENEMY: {
    spawnFirst: 0.3,
    spawnBase: 1.1,
    spawnPerLevel: 0.06,
    spawnJitter: 0.28,
    spawnMin: 0.42,
    sizeBase: 48,
    sizeJitter: 28,
    sizePerLevel: 1.5,
    vxBase: 120,
    vxPerLevel: 20,
    vxJitter: 85,
    yMargin: 54,
    waveBase: 30,
    waveJitter: 55,
    spinJitter: 0.7,
    hitScale: 0.58,           // 敵サイズに対する当たり判定の半径比
    despawnMargin: 80,
    hpEvery: 3,               // このレベル数ごとに敵のHPが増える
    doubleSpawnFromLevel: 4,  // このレベルから、2体同時に出ることがある
    doubleSpawnPerLevel: 0.08,
    doubleSpawnMax: 0.5
  },

  STAR: {
    first: 1.8,
    intervalBase: 2.1,
    intervalJitter: 1.8,
    r: 12,
    spawnX: -18,
    yMargin: 70,
    vxBase: 150,
    vxPerLevel: 10,
    pickupRadius: 42,
    points: 250,
    despawnMargin: 30
  },

  SCORE: {
    killBase: 100,
    killPerLevel: 12,
    levelStep: 900            // この点数ごとにレベルアップ
  },

  // 敵の種類（画像の並びは nerima, shibuya, shinjuku, suginami と対応）
  // size/speed/wave は基準値への倍率、shoot は弾を撃つ間隔(秒・0=撃たない)、minLevel 以降に登場
  // hp は基本HP。ENEMY.hpEvery レベルごとに hpStep ずつ増える
  // homing は自機の高さへ寄っていく強さ（隅で待っていても敵が寄ってくる）
  ENEMY_TYPES: [
    { id: "nerima",   weight: 0.40, minLevel: 1, size: 1.0,  speed: 1.0,  wave: 1.0, hp: 1, hpStep: 1, homing: 0.5, shoot: 0 },
    { id: "shibuya",  weight: 0.20, minLevel: 2, size: 1.35, speed: 0.65, wave: 0.5, hp: 3, hpStep: 2, homing: 0.0, shoot: 0 },
    { id: "shinjuku", weight: 0.25, minLevel: 1, size: 0.8,  speed: 1.5,  wave: 2.0, hp: 1, hpStep: 1, homing: 0.9, shoot: 0 },
    { id: "suginami", weight: 0.25, minLevel: 3, size: 1.0,  speed: 0.9,  wave: 1.0, hp: 2, hpStep: 1, homing: 0.3, shoot: 2.2 }
  ],

  ENEMY_SHOT: { speed: 210, speedPerStage: 12, r: 7, hitRadius: 26 },

  POWERUP: {
    baseChance: 0.12,         // 撃破時のドロップ率（落ちない撃破が続くほど上がる）
    pityBonus: 0.02,
    shieldRatio: 0.4,         // ドロップのうちシールドの割合（残りはパワー）
    vx: 90,
    r: 15,
    pickupRadius: 38,
    powerMax: 3,
    bonus: 150,
    shieldInvincible: 0.8
  },

  COMBO: { window: 2.0, step: 5, maxMult: 5 },

  SHAKE: { hit: 14, kill: 2.5, decay: 30 },

  // ステージ：levelsPerStage レベル進むとボスが出る。倒すと次のステージ（背景が変わる）
  STAGE: {
    levelsPerStage: 3,
    clearTime: 3.0,           // ボス撃破後、次のステージへ進むまで
    transitionTime: 2.0,      // 背景が切り替わる時間
    lifeMax: 5,               // ステージクリアでライフ+1（上限）
    // sky: 上→中→下のグラデーション RGB。deco: 背景の装飾
    themes: [
      { name: "夕焼けの空",   sky: [[20, 42, 75], [52, 42, 93], [107, 43, 88]], deco: "clouds" },
      { name: "ネオン夜景",   sky: [[8, 10, 32], [28, 18, 64], [90, 24, 92]],   deco: "skyline" },
      { name: "オーロラの空", sky: [[6, 22, 40], [10, 52, 70], [30, 20, 70]],   deco: "aurora" },
      { name: "宇宙",         sky: [[4, 4, 16], [20, 10, 48], [50, 16, 60]],    deco: "planets" }
    ]
  },

  BOSS: {
    warningTime: 2.5,
    size: 200,
    x: 170,                   // 画面左側に陣取る（自機が前に出ないと弾が届かない）
    enterSpeed: 150,
    hitScale: 0.45,
    hpBase: 150,
    hpPerStage: 100,
    scoreBase: 3000,          // + ステージ × 1000
    progressBonus: 300
  },

  // タッチ操作：指の位置ではなく「動かした量」だけ自機が動く（指で自機が隠れない）
  TOUCH: { sensitivity: 1.6 }
};
