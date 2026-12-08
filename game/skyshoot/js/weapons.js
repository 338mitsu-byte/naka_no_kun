"use strict";

function shoot() {
  if (game.fireTimer > 0) return;
  const S = CONFIG.SHOT;
  for (const [ox, oy, vx, vy, dmg] of S.levels[game.power - 1]) {
    bullets.push({ x: player.x + player.w * ox, y: player.y + oy, vx, vy, dmg, life: S.life });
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

function angleToPlayer(from) {
  return Math.atan2(player.y - from.y, player.x - from.x);
}

/** ステージが進むほど敵弾は速くなる */
function enemyShotSpeed() {
  return CONFIG.ENEMY_SHOT.speed + (game.stage - 1) * CONFIG.ENEMY_SHOT.speedPerStage;
}

function spawnEnemyBullet(x, y, angle, speed) {
  enemyBullets.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 6 });
}

/** 扇状に count 発。spread は全体の広がり(rad) */
function fanShot(x, y, aimAngle, count, spread, speed) {
  const step = count > 1 ? spread / (count - 1) : 0;
  for (let i = 0; i < count; i++) {
    spawnEnemyBullet(x, y, aimAngle + (i - (count - 1) / 2) * step, speed);
  }
}

/** 敵の射撃：自機に向けて撃つ。ステージ2以降は3方向 */
function fireEnemyBullet(enemy) {
  fanShot(enemy.x, enemy.y, angleToPlayer(enemy), game.stage >= 2 ? 3 : 1, 0.45, enemyShotSpeed());
}

function updateEnemyBullets(dt) {
  for (const b of enemyBullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
}
