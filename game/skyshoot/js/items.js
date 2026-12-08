"use strict";

/** 敵を倒した時のアイテムドロップ（落ちない撃破が続くほど出やすくなる） */
function maybeDrop(x, y) {
  const P = CONFIG.POWERUP;
  game.killsSinceDrop++;
  if (Math.random() > P.baseChance + game.killsSinceDrop * P.pityBonus) return;

  game.killsSinceDrop = 0;
  items.push({
    x, y,
    type: Math.random() < P.shieldRatio ? "shield" : "power",
    t: 0,
    collected: false
  });
}

function updateItems(dt) {
  for (const item of items) {
    item.t += dt;
    item.x += CONFIG.POWERUP.vx * dt;
    item.y += Math.sin(item.t * 4) * 30 * dt;
  }
}

function collectItem(item) {
  const P = CONFIG.POWERUP;
  item.collected = true;
  game.score += P.bonus;
  game.progress += P.bonus;

  if (item.type === "shield") {
    player.shield = true;
    addText(item.x, item.y, "SHIELD!", { color: "#55cdfc", size: 22 });
    Sound.play("shield");
  } else {
    const maxed = game.power >= P.powerMax;
    game.power = Math.min(P.powerMax, game.power + 1);
    addText(item.x, item.y, maxed ? "MAX POWER!" : "POWER UP!", { color: "#ffd166", size: 22 });
    Sound.play("power");
  }
  burst(item.x, item.y, item.type === "shield" ? "#55cdfc" : "#ffd166", 16);
}
