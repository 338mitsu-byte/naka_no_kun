"use strict";

function updatePlayer(dt) {
  const B = CONFIG.BOUNDS;
  player.invincible = Math.max(0, player.invincible - dt);

  const axis = Input.getAxis();
  player.x = clamp(player.x + axis.dx * player.speed * dt, B.left, B.right);
  player.y = clamp(player.y + axis.dy * player.speed * dt, B.top, B.bottom);

  const target = Input.touch.target;
  if (target) {
    const targetX = clamp(target.x, B.left, B.right);
    const targetY = clamp(target.y, B.top, B.bottom);
    const easing = 1 - Math.pow(0.001, dt);    // 指に滑らかに追従
    player.x += (targetX - player.x) * easing;
    player.y += (targetY - player.y) * easing;
  }
}

/**
 * 被弾。シールドがあれば1回だけ防ぐ。
 * 防げなかった場合はライフ-1・パワーダウン・コンボ途切れ。ライフが尽きたら true を返す。
 */
function damagePlayer() {
  if (player.shield) {
    player.shield = false;
    player.invincible = CONFIG.POWERUP.shieldInvincible;
    burst(player.x, player.y, "#55cdfc", 18);
    addShake(6);
    Sound.play("shield");
    return false;
  }

  game.life -= 1;
  game.power = Math.max(1, game.power - 1);
  game.combo = 0;
  player.invincible = CONFIG.PLAYER.invincibleTime;
  burst(player.x, player.y, "#55cdfc", 22);
  addShake(CONFIG.SHAKE.hit);
  Sound.play("hurt");
  return game.life <= 0;
}
