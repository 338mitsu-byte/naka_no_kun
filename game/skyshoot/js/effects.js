"use strict";

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 65 + Math.random() * 180;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      life: 0.35 + Math.random() * 0.45
    });
  }
}

function addText(x, y, text, { color = "#fff8fd", size = 18, life = 0.9 } = {}) {
  texts.push({ x, y, text, color, size, life, maxLife: life });
}

function addShake(amount) {
  game.shake = Math.max(game.shake, amount);
}

function updateEffects(dt) {
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  for (const t of texts) {
    t.y -= 40 * dt;
    t.life -= dt;
  }
  game.shake = Math.max(0, game.shake - CONFIG.SHAKE.decay * dt);
}
