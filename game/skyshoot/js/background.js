"use strict";

/**
 * ステージごとの背景。ステージが変わると空の色と装飾が時間をかけて切り替わる。
 * 装飾（deco）は clouds / skyline / aurora / planets。
 */
const Background = (() => {
  const themes = () => CONFIG.STAGE.themes;
  let from = 0;
  let to = 0;
  let startTime = 0;

  const mix = (a, b, k) => a + (b - a) * k;
  const rgb = (c, k, alpha = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${alpha})`;

  function drawStars(t) {
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    for (let i = 0; i < 54; i++) {
      const x = (i * 211 + t * (0.018 + (i % 3) * 0.01)) % W;
      const y = (i * 97) % H;
      const size = 1 + (i % 3);   // 速い層ほど大きい（視差）
      ctx.globalAlpha = 0.25 + (i % 4) * 0.12;
      ctx.fillRect(x, y, size, size);
    }
    ctx.globalAlpha = 1;
  }

  const DECO = {
    clouds(t, a) {
      ctx.fillStyle = `rgba(85,205,252,${0.18 * a})`;
      for (let i = 0; i < 7; i++) {
        const x = ((i * 180 + t * 0.03) % (W + 180)) - 120;
        ctx.beginPath();
        ctx.ellipse(x, 78 + i * 56, 110, 20, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    skyline(t, a) {
      for (let i = 0; i < 16; i++) {
        const w = 46 + (i * 37) % 44;
        const h = 70 + (i * 53) % 130;
        const x = ((i * 78 + t * 0.05) % (W + 140)) - 70;
        ctx.fillStyle = `rgba(10,8,28,${0.9 * a})`;
        ctx.fillRect(x, H - h, w, h);
        ctx.fillStyle = `rgba(240,92,145,${0.85 * a})`;          // ネオンの縁
        ctx.fillRect(x, H - h, w, 2);
        ctx.fillStyle = `rgba(255,209,102,${0.8 * a})`;
        for (let row = 0; row < h - 12; row += 18) {
          for (let col = 6; col < w - 8; col += 14) {
            if ((i * 7 + row + col * 3) % 4 === 0) ctx.fillRect(x + col, H - h + 10 + row, 5, 7);
          }
        }
      }
    },

    aurora(t, a) {
      const colors = ["80,255,180", "85,205,252", "200,120,255"];
      for (let b = 0; b < 3; b++) {
        ctx.fillStyle = `rgba(${colors[b]},${0.16 * a})`;
        ctx.beginPath();
        const wave = x => 120 + b * 70 + Math.sin(x * 0.008 + t * 0.0006 * (b + 1) + b) * 38;
        for (let x = 0; x <= W; x += 24) ctx.lineTo(x, wave(x));
        for (let x = W; x >= 0; x -= 24) ctx.lineTo(x, wave(x) + 80);
        ctx.closePath();
        ctx.fill();
      }
    },

    planets(t, a) {
      const x1 = ((t * 0.008 + 300) % (W + 500)) - 250;
      const x2 = ((t * 0.014 + 700) % (W + 300)) - 150;
      ctx.fillStyle = `rgba(150,100,190,${0.85 * a})`;
      ctx.beginPath(); ctx.arc(x1, 150, 90, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(255,209,102,${0.6 * a})`;
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(x1, 150, 140, 28, -0.35, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = `rgba(85,205,252,${0.8 * a})`;
      ctx.beginPath(); ctx.arc(x2, 400, 36, 0, Math.PI * 2); ctx.fill();
    }
  };

  return {
    /** index のテーマへ切り替える。immediate なら即座に（新しいゲームの開始時） */
    set(index, immediate = false) {
      const target = index % themes().length;
      from = immediate ? target : to;
      to = target;
      startTime = game.time;
    },

    draw() {
      const t = game.time * 1000;
      const k = from === to ? 1 : Math.min(1, (game.time - startTime) / CONFIG.STAGE.transitionTime);
      const A = themes()[from];
      const B = themes()[to];

      const sky = ctx.createLinearGradient(0, 0, W, H);
      [0, 0.55, 1].forEach((pos, i) => {
        const c = A.sky[i].map((v, j) => mix(v, B.sky[i][j], k));
        sky.addColorStop(pos, rgb(c));
      });
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      drawStars(t);
      if (k < 1) DECO[A.deco](t, 1 - k);
      DECO[B.deco](t, k);
    }
  };
})();
