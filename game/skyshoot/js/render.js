"use strict";

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
let currentDpr = 1;

function syncCanvasResolution() {
  const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.MAX_DPR);
  const pixelWidth = Math.round(W * dpr);
  const pixelHeight = Math.round(H * dpr);
  if (canvas.width === pixelWidth && canvas.height === pixelHeight && currentDpr === dpr) return;

  currentDpr = dpr;
  canvas.width = pixelWidth;
  canvas.height = pixelHeight;
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
}

function drawPlayer() {
  const img = Assets.character;
  if (!img || !img.ready) return;

  ctx.save();
  ctx.translate(player.x, player.y);
  if (player.invincible > 0 && Math.floor(game.time * 1000 / 90) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 18;
  ctx.drawImage(img, -player.w * 0.52, -player.h * 0.52, player.w, player.h);
  ctx.restore();
}

/** 弾ごとの shadowBlur は重いので、薄い太めの矩形でグローを表現する */
function drawBullets() {
  for (const bullet of bullets) {
    ctx.globalAlpha = Math.min(1, bullet.life / 0.15);   // 射程の終わりで消えていく
    ctx.fillStyle = "rgba(255,209,102,0.28)";
    fillRoundRect(ctx, bullet.x - 28, bullet.y - 4, 32, 16, 8);
    ctx.fillStyle = bullet.dmg < 1 ? "#ffe9a8" : "#fff7a8";
    fillRoundRect(ctx, bullet.x - 24, bullet.y, 24, 8, 4);
  }
  ctx.globalAlpha = 1;
}

function drawEnemies() {
  for (const enemy of enemies) {
    if (!enemy.image || !enemy.image.ready) continue;
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.rotate(enemy.spin);
    ctx.drawImage(enemy.image, -enemy.size * 0.5, -enemy.size * 0.5, enemy.size, enemy.size);
    if (enemy.flash > 0) {
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.beginPath();
      ctx.arc(0, 0, enemy.size * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawStars() {
  const rotation = game.time * 1000 * 0.004;
  for (const star of stars) {
    ctx.save();
    ctx.translate(star.x, star.y);
    ctx.rotate(rotation);
    ctx.fillStyle = "#ffd166";
    ctx.strokeStyle = "#fff8fd";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const radius = i % 2 === 0 ? star.r : star.r * 0.46;
      const angle = (Math.PI * 2 * i) / 10 - Math.PI / 2;
      ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles() {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / 0.8);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBoss() {
  if (!boss) return;
  const img = Assets.enemyImages[boss.imageIndex];
  if (!img || !img.ready) return;
  const phase = bossPhase();

  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.fillStyle = `rgba(255,80,110,${0.12 + (phase - 1) * 0.06 + Math.sin(game.time * 6) * 0.04})`;
  ctx.beginPath();
  ctx.arc(0, 0, boss.size * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = boss.entered ? 1 : 0.6;                 // 登場中は半透明（無敵）
  ctx.drawImage(img, -boss.size / 2, -boss.size / 2, boss.size, boss.size);
  ctx.globalAlpha = 1;
  if (boss.flash > 0) {
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath();
    ctx.arc(0, 0, boss.size * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBossBar() {
  if (!boss) return;
  const w = 420, x = W / 2 - w / 2, y = H - 34;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 14px sans-serif";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(20,18,39,0.85)";
  ctx.fillStyle = "#fff8fd";
  const label = `BOSS  ${BOSS_NAMES[boss.imageIndex]}`;
  ctx.strokeText(label, W / 2, y - 12);
  ctx.fillText(label, W / 2, y - 12);

  ctx.fillStyle = "rgba(20,18,39,0.7)";
  ctx.fillRect(x - 2, y - 2, w + 4, 14);
  ctx.fillStyle = bossPhase() === 3 ? "#ff5f7e" : bossPhase() === 2 ? "#ffd166" : "#55cdfc";
  ctx.fillRect(x, y, w * Math.max(0, boss.hp / boss.maxHp), 10);
  ctx.fillStyle = "rgba(255,255,255,0.5)";                   // フェーズの境目
  ctx.fillRect(x + w * 0.33, y, 2, 10);
  ctx.fillRect(x + w * 0.66, y, 2, 10);
}

function drawWarning() {
  if (game.bossState !== "warning") return;
  const pulse = 0.5 + 0.5 * Math.sin(game.time * 14);
  ctx.fillStyle = `rgba(255,40,70,${0.18 + pulse * 0.2})`;
  ctx.fillRect(0, H / 2 - 70, W, 140);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.font = "bold 64px sans-serif";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(20,18,39,0.85)";
  ctx.fillStyle = `rgba(255,${Math.round(120 + pulse * 100)},120,1)`;
  ctx.strokeText("WARNING!!", W / 2, H / 2 - 10);
  ctx.fillText("WARNING!!", W / 2, H / 2 - 10);
  ctx.font = "bold 20px sans-serif";
  ctx.fillStyle = "#fff8fd";
  ctx.fillText("ボスが接近中", W / 2, H / 2 + 36);
}

function drawEnemyBullets() {
  for (const b of enemyBullets) {
    ctx.fillStyle = "rgba(255,80,110,0.3)";
    ctx.beginPath();
    ctx.arc(b.x, b.y, CONFIG.ENEMY_SHOT.r * 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff5f7e";
    ctx.beginPath();
    ctx.arc(b.x, b.y, CONFIG.ENEMY_SHOT.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(b.x, b.y, CONFIG.ENEMY_SHOT.r * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawItems() {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 16px sans-serif";
  for (const item of items) {
    const color = item.type === "shield" ? "#55cdfc" : "#ffd166";
    const pulse = 1 + Math.sin(item.t * 8) * 0.1;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.arc(item.x, item.y, CONFIG.POWERUP.r * 1.7 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(item.x, item.y, CONFIG.POWERUP.r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1d1830";
    ctx.fillText(item.type === "shield" ? "S" : "P", item.x, item.y + 1);
  }
}

function drawShield() {
  if (!player.shield) return;
  ctx.strokeStyle = "rgba(85,205,252,0.85)";
  ctx.fillStyle = "rgba(85,205,252,0.14)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.w * 0.6 + Math.sin(game.time * 6) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawTexts() {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  for (const t of texts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, t.life / (t.maxLife * 0.5)));
    ctx.font = `bold ${t.size}px sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(20,18,39,0.8)";
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

/** コンボ表示と、現在のパワーレベル（シェイクの影響を受けない固定位置） */
function drawStatus() {
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";

  if (game.combo >= 2) {
    const mult = Math.min(CONFIG.COMBO.maxMult, 1 + Math.floor(game.combo / CONFIG.COMBO.step));
    const pop = 1 + Math.max(0, game.comboTimer - (CONFIG.COMBO.window - 0.15)) * 3;   // 加算直後に少し膨らむ
    ctx.textAlign = "center";
    ctx.font = `bold ${Math.round(26 * pop)}px sans-serif`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(20,18,39,0.85)";
    ctx.fillStyle = mult > 1 ? "#ffd166" : "#fff8fd";
    const label = `${game.combo} COMBO` + (mult > 1 ? `  ×${mult}` : "");
    ctx.strokeText(label, W / 2, 96);
    ctx.fillText(label, W / 2, 96);

    const ratio = Math.max(0, game.comboTimer / CONFIG.COMBO.window);   // 残り時間バー
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(W / 2 - 60, 118, 120, 5);
    ctx.fillStyle = mult > 1 ? "#ffd166" : "#fff8fd";
    ctx.fillRect(W / 2 - 60, 118, 120 * ratio, 5);
  }

  if (game.phase === "playing" || game.phase === "paused") {
    ctx.textAlign = "left";
    ctx.font = "bold 14px sans-serif";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(20,18,39,0.85)";
    ctx.fillStyle = "#ffd166";
    ctx.strokeText(`STAGE ${game.stage}`, 16, H - 42);
    ctx.fillText(`STAGE ${game.stage}`, 16, H - 42);
    ctx.strokeText("POWER", 16, H - 22);
    ctx.fillText("POWER", 16, H - 22);
    for (let i = 0; i < CONFIG.POWERUP.powerMax; i++) {   // 取得済みは金色、空きは暗く
      ctx.fillStyle = i < game.power ? "#ffd166" : "rgba(255,255,255,0.22)";
      ctx.fillText("★", 70 + i * 16, H - 22);
    }
  }
}

function drawPaused() {
  ctx.fillStyle = "rgba(10,8,25,0.6)";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff8fd";
  ctx.font = "bold 56px sans-serif";
  ctx.fillText("PAUSED", W / 2, H / 2 - 16);
  ctx.font = "bold 18px sans-serif";
  ctx.fillStyle = "#e9c7d8";
  ctx.fillText("タップ / ▶ / P / Esc で再開", W / 2, H / 2 + 32);
}

function draw() {
  syncCanvasResolution();
  Background.draw();

  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake * 2, (Math.random() - 0.5) * game.shake * 2);
  }
  drawStars();
  drawItems();
  drawPlayer();
  drawShield();
  drawBullets();
  drawBoss();
  drawEnemies();
  drawEnemyBullets();
  drawParticles();
  drawTexts();
  ctx.restore();

  drawStatus();
  drawBossBar();
  drawWarning();
  if (game.phase === "paused") drawPaused();
}
