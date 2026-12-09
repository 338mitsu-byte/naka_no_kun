"use strict";

let lastTime = 0;
let rafId = 0;

function resetGame() {
  resetState();
  Background.set(0, true);
  Input.resetTouch();
  UI.updateHud();
}

function startLoop() {
  cancelAnimationFrame(rafId);    // 二重に呼ばれても描画ループが重ならないようにする
  lastTime = performance.now();
  rafId = requestAnimationFrame(loop);
}

function startGame() {
  Sound.ensure();
  resetGame();
  game.phase = "playing";
  UI.hidePanel();     // 中でポーズボタンの表示も更新する
  startLoop();
}

/**
 * スタート／リスタート要求。受け付けたら true。
 * - プレイ中・ポーズ中は無視
 * - ゲームオーバー直後は、連打・押しっぱなしで即再開しないよう少し待つ
 */
function tryStart() {
  if (Device.isPortraitBlocked()) return false;
  if (game.phase === "playing" || game.phase === "paused") return false;
  if (game.phase === "over" && performance.now() - game.overAt < CONFIG.RESTART_DELAY_MS) return false;
  startGame();
  return true;
}

function pauseGame() {
  if (game.phase !== "playing") return;
  game.phase = "paused";
  cancelAnimationFrame(rafId);
  Input.clearAll();
  UI.syncPause();
  draw();
}

function resumeGame() {
  if (game.phase !== "paused" || Device.isPortraitBlocked()) return;
  game.phase = "playing";
  UI.syncPause();
  startLoop();
}

function togglePause() {
  if (game.phase === "playing") pauseGame();
  else if (game.phase === "paused") resumeGame();
}

function gameOver() {
  game.phase = "over";
  game.overAt = performance.now();

  const isRecord = game.score > game.best;
  if (isRecord) {
    game.best = game.score;
    saveValue("skyshoot.best", game.best);
  }
  Sound.play("gameover");
  UI.updateHud();
  UI.showGameOver(game.score, isRecord);
}

function update(dt) {
  game.time += dt;

  updatePlayer(dt);
  updateWeapons(dt);
  updateStage(dt);
  updateBoss(dt);
  updateEnemies(dt);
  updateEnemyBullets(dt);
  updateStars(dt);
  updateItems(dt);
  updateEffects(dt);

  // コンボは一定時間倒さないと途切れる
  if (game.combo > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) game.combo = 0;
  }

  const died = handleCollisions();

  const E = CONFIG.ENEMY;
  const S = CONFIG.STAR;
  removeWhere(bullets, b => b.x <= -40 || b.y < -20 || b.y > H + 20 || b.life <= 0);
  removeWhere(enemyBullets, b => b.x > W + 30 || b.x < -30 || b.y < -30 || b.y > H + 30 || b.life <= 0);
  removeWhere(enemies, e => e.x >= W + E.despawnMargin || e.hp <= 0);
  removeWhere(stars, s => s.collected || s.x >= W + S.despawnMargin);
  removeWhere(items, i => i.collected || i.x >= W + 40);
  removeWhere(particles, p => p.life <= 0);
  removeWhere(texts, t => t.life <= 0);

  const previousLevel = game.level;
  game.level = 1 + Math.floor(game.progress / CONFIG.SCORE.levelStep);
  if (game.level > previousLevel && !died) {
    addText(W / 2, H / 2 - 40, `LEVEL ${game.level}`, { color: "#55cdfc", size: 44, life: 1.4 });
    Sound.play("levelup");
  }
  UI.updateHud();

  if (died) gameOver();
}

function loop(now) {
  if (Device.isPortraitBlocked()) { pauseGame(); return; }
  const dt = Math.min((now - lastTime) / 1000, CONFIG.MAX_DT);
  lastTime = now;
  update(dt);
  draw();
  if (game.phase === "playing") rafId = requestAnimationFrame(loop);
}
