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
    life: 1.4,
    // パワーレベルごとの弾: [ox(player.w比), oy, vx, vy]
    levels: [
      [[-0.44, -7, -560, 0], [-0.36, 13, -520, 0]],
      [[-0.44, -7, -560, 0], [-0.44, 13, -560, 0], [-0.36, 3, -540, -90], [-0.36, 3, -540, 90]],
      [[-0.44, -7, -560, 0], [-0.44, 13, -560, 0], [-0.36, 3, -540, -90], [-0.36, 3, -540, 90],
       [-0.3, 3, -500, -200], [-0.3, 3, -500, 200]]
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
    despawnMargin: 80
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
  ENEMY_TYPES: [
    { id: "nerima",   weight: 0.40, minLevel: 1, size: 1.0,  speed: 1.0,  wave: 1.0, hp: 1, shoot: 0 },
    { id: "shibuya",  weight: 0.20, minLevel: 2, size: 1.35, speed: 0.65, wave: 0.5, hp: 3, shoot: 0 },
    { id: "shinjuku", weight: 0.25, minLevel: 1, size: 0.8,  speed: 1.5,  wave: 2.0, hp: 1, shoot: 0 },
    { id: "suginami", weight: 0.25, minLevel: 3, size: 1.0,  speed: 0.9,  wave: 1.0, hp: 2, shoot: 2.2 }
  ],

  ENEMY_SHOT: { speed: 210, r: 7, hitRadius: 26 },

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

  SHAKE: { hit: 14, kill: 2.5, decay: 30 }
};
