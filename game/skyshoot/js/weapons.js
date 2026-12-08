"use strict";

function shoot() {
  if (game.fireTimer > 0) return;
  const S = CONFIG.SHOT;
  for (const [ox, oy, vx, vy] of S.levels[game.power - 1]) {
    bullets.push({ x: player.x + player.w * ox, y: player.y + oy, vx, vy, life: S.life });
  }
  game.fireTimer = S.interval;
  Sound.play("shoot");
}

function updateWeapons(dt) {
  game.fireTimer -= dt;
  if (Input.isFiring()) shoot();

  for (const bullet of bullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;
  }
}

/** 敵の弾：撃った瞬間の自機の位置に向かって飛ぶ */
function fireEnemyBullet(enemy) {
  const S = CONFIG.ENEMY_SHOT;
  const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
  enemyBullets.push({
    x: enemy.x, y: enemy.y,
    vx: Math.cos(angle) * S.speed,
    vy: Math.sin(angle) * S.speed,
    life: 6
  });
}

function updateEnemyBullets(dt) {
  for (const b of enemyBullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
}
