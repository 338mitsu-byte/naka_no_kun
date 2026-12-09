"use strict";

/** 敵を倒した時の処理：コンボ加点・演出・ドロップ */
function killEnemy(enemy) {
  const C = CONFIG.COMBO;
  game.combo++;
  game.comboTimer = C.window;
  const mult = Math.min(C.maxMult, 1 + Math.floor(game.combo / C.step));
  const basePoints = CONFIG.SCORE.killBase + game.level * CONFIG.SCORE.killPerLevel;
  const points = basePoints * mult;

  game.score += points;
  game.progress += CONFIG.SCORE.killBase;   // レベル加算分は含めない（含めるとレベルが雪だるま式に上がる）
  addText(enemy.x, enemy.y, `+${points}`, { color: mult > 1 ? "#ffd166" : "#fff8fd" });
  burst(enemy.x, enemy.y, "#f05c91", 16);
  addShake(CONFIG.SHAKE.kill);
  Sound.play("explode");
  maybeDrop(enemy.x, enemy.y);
}

/** 当たり判定。ゲームオーバーになった場合は true を返す */
function handleCollisions() {
  const E = CONFIG.ENEMY;

  // 弾 × 敵：1発は1体にだけ当たる
  for (const bullet of bullets) {
    if (bullet.life <= 0) continue;
    for (const enemy of enemies) {
      if (enemy.hp <= 0 || distance(bullet, enemy) > enemy.size * E.hitScale) continue;

      bullet.life = 0;
      enemy.hp -= bullet.dmg;
      if (enemy.hp > 0) {
        enemy.flash = 0.08;
        burst(enemy.x, enemy.y, "#ffd166", 8);
        Sound.play("hit");
      } else {
        killEnemy(enemy);
      }
      break;
    }
  }

  // 自機 × 敵
  for (const enemy of enemies) {
    if (player.invincible > 0 || enemy.hp <= 0) continue;
    if (distance(player, enemy) > enemy.size * E.hitScale + CONFIG.PLAYER.hitRadius) continue;

    enemy.hp = 0;
    burst(enemy.x, enemy.y, "#f05c91", 10);
    if (damagePlayer()) return true;
  }

  // 自機 × ボス（接触）
  if (boss && boss.entered && player.invincible <= 0 &&
      distance(player, boss) < boss.size * CONFIG.BOSS.hitScale + CONFIG.PLAYER.hitRadius * 0.6) {
    if (damagePlayer()) return true;
  }

  // 自機 × 敵の弾
  for (const b of enemyBullets) {
    if (b.life <= 0 || player.invincible > 0) continue;
    if (distance(player, b) > CONFIG.ENEMY_SHOT.hitRadius) continue;

    b.life = 0;
    if (damagePlayer()) return true;
  }

  // 自機 × 星
  for (const star of stars) {
    if (star.collected || distance(player, star) > CONFIG.STAR.pickupRadius) continue;
    star.collected = true;
    game.score += CONFIG.STAR.points;
    game.progress += CONFIG.STAR.points;
    addText(star.x, star.y, `+${CONFIG.STAR.points}`, { color: "#ffd166" });
    burst(star.x, star.y, "#ffd166", 12);
    Sound.play("star");
  }

  // 自機 × アイテム
  for (const item of items) {
    if (item.collected || distance(player, item) > CONFIG.POWERUP.pickupRadius) continue;
    collectItem(item);
  }

  // 弾 × ボス（登場中は無敵）
  if (boss && boss.entered) {
    for (const bullet of bullets) {
      if (!boss || bullet.life <= 0) continue;
      if (distance(bullet, boss) > boss.size * CONFIG.BOSS.hitScale) continue;
      bullet.life = 0;
      damageBoss(bullet.dmg);
    }
  }

  return false;
}
