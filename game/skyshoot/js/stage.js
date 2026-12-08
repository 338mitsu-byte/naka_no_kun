"use strict";

/**
 * ステージ進行：
 *   通常ステージ → WARNING → ボス戦 → STAGE CLEAR → 次のステージ（背景が変わる）
 * ボス戦中は通常の敵が出ない（敵の出現は game.bossState === "none" の時だけ）。
 */
function updateStage(dt) {
  const S = CONFIG.STAGE;

  if (game.bossState === "none") {
    if (game.level > game.stage * S.levelsPerStage) {
      game.bossState = "warning";
      game.warningTimer = CONFIG.BOSS.warningTime;
      Sound.play("warning");
    }
  } else if (game.bossState === "warning") {
    game.warningTimer -= dt;
    if (game.warningTimer <= 0) spawnBoss();
  } else if (game.bossState === "clear") {
    game.clearTimer -= dt;
    if (game.clearTimer <= 0) startNextStage();
  }
}

function startNextStage() {
  const S = CONFIG.STAGE;
  game.stage++;
  game.bossState = "none";
  game.life = Math.min(S.lifeMax, game.life + 1);
  player.shield = true;

  Background.set(game.stage - 1);
  const theme = S.themes[(game.stage - 1) % S.themes.length];
  addText(W / 2, H / 2 - 50, `STAGE ${game.stage}`, { color: "#55cdfc", size: 52, life: 2.4 });
  addText(W / 2, H / 2 + 4, theme.name, { color: "#fff8fd", size: 24, life: 2.4 });
  addText(W / 2, H / 2 + 40, "LIFE +1 / SHIELD", { color: "#ffd166", size: 18, life: 2.4 });
  Sound.play("levelup");
}
