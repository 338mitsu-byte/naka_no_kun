"use strict";

/** 現在のレベルで出現できる種類から、重み付きで1つ選ぶ */
function pickEnemyType() {
  const pool = CONFIG.ENEMY_TYPES
    .map((type, index) => ({ type, index }))
    .filter(entry => entry.type.minLevel <= game.level);
  let r = Math.random() * pool.reduce((sum, entry) => sum + entry.type.weight, 0);
  for (const entry of pool) {
    if (r < entry.type.weight) return entry;
    r -= entry.type.weight;
  }
  return pool[pool.length - 1];
}

function spawnEnemy() {
  const E = CONFIG.ENEMY;
  const { type, index } = pickEnemyType();
  const size = (E.sizeBase + Math.random() * E.sizeJitter + game.level * E.sizePerLevel) * type.size;
  enemies.push({
    x: -size,
    y: E.yMargin + Math.random() * (H - E.yMargin * 2),
    size,
    vx: (E.vxBase + game.level * E.vxPerLevel + Math.random() * E.vxJitter) * type.speed,
    hp: type.hp + Math.floor((game.level - 1) / E.hpEvery) * type.hpStep,
    homing: type.homing,
    image: Assets.enemyImages[index],
    wave: (E.waveBase + Math.random() * E.waveJitter) * type.wave,
    seed: Math.random() * 100,
    spin: 0,
    spinSpeed: (Math.random() - 0.5) * E.spinJitter,
    shootInterval: type.shoot,
    shootTimer: type.shoot * (0.5 + Math.random() * 0.7),
    flash: 0
  });
}

function updateEnemies(dt) {
  const E = CONFIG.ENEMY;

  if (game.bossState === "none") {
    game.spawnTimer -= dt;
    if (game.spawnTimer <= 0) {
      spawnEnemy();
      // レベルが上がると2体同時に出ることがある
      const extra = Math.min(E.doubleSpawnMax, Math.max(0, (game.level - E.doubleSpawnFromLevel + 1) * E.doubleSpawnPerLevel));
      if (Math.random() < extra) spawnEnemy();
      game.spawnTimer = Math.max(E.spawnMin,
        E.spawnBase - game.level * E.spawnPerLevel - Math.random() * E.spawnJitter);
    }
  }

  for (const enemy of enemies) {
    enemy.x += enemy.vx * dt;
    // 波打ち。時間はゲーム内時間（実時間ではなく）を基準にする
    enemy.y += Math.sin(game.time * 2 + enemy.seed + enemy.x * 0.018) * enemy.wave * dt;
    enemy.y += (player.y - enemy.y) * enemy.homing * dt;   // 自機の高さへ寄っていく
    enemy.y = clamp(enemy.y, 30, H - 30);
    enemy.spin += dt * enemy.spinSpeed;
    enemy.flash = Math.max(0, enemy.flash - dt);

    if (enemy.shootInterval > 0) {
      enemy.shootTimer -= dt;
      if (enemy.shootTimer <= 0 && enemy.x > 40 && enemy.x < player.x - 120) {
        fireEnemyBullet(enemy);
        enemy.shootTimer = enemy.shootInterval * (0.8 + Math.random() * 0.4);
      }
    }
  }
}
