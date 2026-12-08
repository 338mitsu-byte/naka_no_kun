"use strict";

function updateStars(dt) {
  const S = CONFIG.STAR;

  game.starTimer -= dt;
  if (game.starTimer <= 0) {
    stars.push({
      x: S.spawnX,
      y: S.yMargin + Math.random() * (H - S.yMargin * 2),
      r: S.r,
      vx: S.vxBase + game.level * S.vxPerLevel,
      collected: false
    });
    game.starTimer = S.intervalBase + Math.random() * S.intervalJitter;
  }

  for (const star of stars) star.x += star.vx * dt;
}
