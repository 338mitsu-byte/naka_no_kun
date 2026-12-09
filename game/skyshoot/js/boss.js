"use strict";

const BOSS_NAMES = ["練馬", "渋谷", "新宿", "杉並"];

function spawnBoss() {
  const B = CONFIG.BOSS;
  const hp = B.hpBase + B.hpPerStage * (game.stage - 1);
  boss = {
    x: -B.size, y: H / 2,
    size: B.size,
    hp, maxHp: hp,
    t: 0,
    entered: false,                       // 登場中は無敵
    imageIndex: (game.stage - 1) % Assets.enemyImages.length,
    flash: 0,
    aimTimer: 1.5,
    fanTimer: 3,
    sweepTimer: 0
  };
  game.bossState = "fight";
}

/** 残りHPで攻撃が激しくなる（1→2→3） */
function bossPhase() {
  const ratio = boss.hp / boss.maxHp;
  return ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
}

function updateBoss(dt) {
  if (!boss) return;
  const B = CONFIG.BOSS;
  boss.t += dt;
  boss.flash = Math.max(0, boss.flash - dt);

  if (!boss.entered) {
    boss.x += B.enterSpeed * dt;
    if (boss.x >= B.x) { boss.x = B.x; boss.entered = true; }
    return;
  }

  const phase = bossPhase();
  boss.y = H / 2 + Math.sin(boss.t * (0.9 + phase * 0.25)) * H * 0.3;
  boss.x = B.x + Math.sin(boss.t * 0.7) * 25;
  const speed = enemyShotSpeed();

  // 自機狙いの扇状弾（フェーズ3は5発）
  boss.aimTimer -= dt;
  if (boss.aimTimer <= 0) {
    fanShot(boss.x, boss.y, angleToPlayer(boss), phase === 3 ? 5 : 3, 0.5, speed + 20);
    boss.aimTimer = [1.7, 1.4, 1.1][phase - 1];
  }

  // フェーズ2〜：右向きの広がる弾幕
  if (phase >= 2) {
    boss.fanTimer -= dt;
    if (boss.fanTimer <= 0) {
      fanShot(boss.x, boss.y, 0, 9, 1.6, speed - 40);
      boss.fanTimer = phase === 2 ? 3.0 : 2.4;
    }
  }

  // フェーズ3：左右に振る連射
  if (phase === 3) {
    boss.sweepTimer -= dt;
    if (boss.sweepTimer <= 0) {
      spawnEnemyBullet(boss.x, boss.y, Math.sin(boss.t * 2.2) * 0.9, speed);
      boss.sweepTimer = 0.13;
    }
  }
}

function damageBoss(amount) {
  boss.hp -= amount;
  boss.flash = 0.08;
  burst(boss.x + 40, boss.y + (Math.random() - 0.5) * 80, "#ffd166", 4);
  Sound.play("hit");
  if (boss.hp <= 0) killBoss();
}

function killBoss() {
  const points = CONFIG.BOSS.scoreBase + game.stage * 1000;
  for (let i = 0; i < 8; i++) {
    burst(boss.x + (Math.random() - 0.5) * boss.size, boss.y + (Math.random() - 0.5) * boss.size,
      i % 2 ? "#ffd166" : "#f05c91", 22);
  }
  addShake(26);
  Sound.play("bossdie");
  game.score += points;
  game.progress += CONFIG.BOSS.progressBonus;
  addText(boss.x + 60, boss.y, `+${points}`, { color: "#ffd166", size: 34, life: 1.8 });

  // 画面上の敵弾は消し、ご褒美のアイテムを2つ落とす
  for (const b of enemyBullets) burst(b.x, b.y, "#ffd166", 3);
  enemyBullets.length = 0;
  items.push({ x: boss.x + 40, y: boss.y - 40, type: "power", t: 0, collected: false },
             { x: boss.x + 40, y: boss.y + 40, type: "shield", t: 1, collected: false });

  boss = null;
  game.bossState = "clear";
  game.clearTimer = CONFIG.STAGE.clearTime;
  addText(W / 2, H / 2 - 40, "STAGE CLEAR!", { color: "#ffd166", size: 48, life: 2.6 });
  Sound.play("stage");
}
