"use strict";

/** ゲーム全体の状態 */
const game = {
  phase: "ready",             // "ready" | "playing" | "paused" | "over"
  time: 0,                    // プレイ開始からの経過秒（アニメーションの基準）
  score: 0,
  progress: 0,                // レベルの基準（コンボ倍率を含まない得点。難易度が暴走しないように分ける）
  best: 0,
  life: CONFIG.PLAYER.startLife,
  level: 1,
  stage: 1,
  bossState: "none",         // "none" | "warning" | "fight" | "clear"
  warningTimer: 0,
  clearTimer: 0,
  power: 1,                   // ショットのパワーレベル（1〜）
  combo: 0,
  comboTimer: 0,
  shake: 0,
  killsSinceDrop: 0,
  spawnTimer: 0,
  starTimer: 0,
  fireTimer: 0,
  overAt: 0                   // ゲームオーバーになった時刻（performance.now）
};

const player = {
  x: 0, y: 0,
  w: CONFIG.PLAYER.w,
  h: CONFIG.PLAYER.h,
  speed: CONFIG.PLAYER.speed,
  invincible: 0,
  shield: false
};

/** 現在のボス（いなければ null） */
let boss = null;

const bullets = [];
const enemyBullets = [];
const enemies = [];
const stars = [];
const items = [];
const particles = [];
const texts = [];

function resetState() {
  game.time = 0;
  game.score = 0;
  game.progress = 0;
  game.life = CONFIG.PLAYER.startLife;
  game.level = 1;
  game.stage = 1;
  game.bossState = "none";
  game.warningTimer = 0;
  game.clearTimer = 0;
  boss = null;
  game.power = 1;
  game.combo = 0;
  game.comboTimer = 0;
  game.shake = 0;
  game.killsSinceDrop = 0;
  game.spawnTimer = CONFIG.ENEMY.spawnFirst;
  game.starTimer = CONFIG.STAR.first;
  game.fireTimer = 0;

  player.x = CONFIG.PLAYER.startX;
  player.y = H * 0.5;
  player.invincible = 0;
  player.shield = false;

  for (const list of [bullets, enemyBullets, enemies, stars, items, particles, texts]) list.length = 0;
}
