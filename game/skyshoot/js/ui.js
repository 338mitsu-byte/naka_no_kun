"use strict";

/** DOM まわり（HUD・パネル・ボタン・タッチ操作の補助表示） */
const UI = (() => {
  const frame = document.querySelector(".game-frame");
  const scoreEl = document.querySelector("#score");
  const bestEl = document.querySelector("#best");
  const lifeEl = document.querySelector("#life");
  const levelEl = document.querySelector("#level");
  const startPanel = document.querySelector("#startPanel");
  const startButton = document.querySelector("#startButton");
  const muteButton = document.querySelector("#muteButton");
  const pauseButton = document.querySelector("#pauseButton");
  const touchHint = document.querySelector(".touch-hint");
  const touchAim = document.querySelector("#touchAim");
  const touchBase = document.querySelector("#touchBase");

  let hintTimer = 0;
  let enableTimer = 0;
  const shown = { score: null, best: null, life: null, level: null };

  function place(el, point) {
    el.style.left = `${point.screenX}px`;
    el.style.top = `${point.screenY}px`;
    el.style.display = "block";
  }

  return {
    startButton,
    muteButton,
    pauseButton,

    syncMute() {
      const muted = Sound.isMuted();
      muteButton.textContent = muted ? "🔇" : "🔊";
      muteButton.setAttribute("aria-label", muted ? "サウンドをオンにする" : "サウンドをオフにする");
    },

    /** 一時停止ボタン：プレイ中・ポーズ中だけ表示し、ポーズ中は ▶ にする */
    syncPause() {
      const paused = game.phase === "paused";
      pauseButton.hidden = !(game.phase === "playing" || paused);
      pauseButton.textContent = paused ? "▶" : "⏸";
      pauseButton.setAttribute("aria-label", paused ? "再開" : "一時停止");
    },

    /** 値が変わった時だけ DOM を書き換える */
    updateHud() {
      if (shown.score !== game.score) { shown.score = game.score; scoreEl.textContent = String(game.score); }
      if (shown.best !== game.best) { shown.best = game.best; bestEl.textContent = String(game.best); }
      if (shown.life !== game.life) { shown.life = game.life; lifeEl.textContent = String(game.life); }
      if (shown.level !== game.level) { shown.level = game.level; levelEl.textContent = String(game.level); }
    },

    hidePanel() {
      window.clearTimeout(enableTimer);
      startButton.disabled = false;
      startPanel.classList.add("hidden");
      frame.classList.remove("menu-open");     // メニューが出ている間は HUD を隠す（CSS）
      UI.syncPause();
    },

    showGameOver(score, isRecord) {
      startPanel.classList.remove("hidden");
      frame.classList.add("menu-open");
      startPanel.querySelector("h1").innerHTML = "GAME OVER<br />もう一度";
      startPanel.querySelector("p:not(.eyebrow):not(.install-hint)").textContent = isRecord
        ? `🎉 新記録！ スコア ${score}`
        : `スコア ${score}　ベスト ${game.best}`;

      // 連打・押しっぱなしで即リスタートしないよう、少しの間ボタンも無効にする
      startButton.disabled = true;
      enableTimer = window.setTimeout(() => { startButton.disabled = false; }, CONFIG.RESTART_DELAY_MS);
      UI.syncPause();
    },

    /** 触り始めの位置（土台）と、現在の指の位置（つまみ） */
    showTouchStick(basePoint) {
      place(touchBase, basePoint);
      place(touchAim, basePoint);
    },

    moveTouchStick(point) {
      place(touchAim, point);
    },

    clearTouchAim() {
      touchAim.style.display = "none";
      touchBase.style.display = "none";
    },

    fadeTouchHint() {
      if (!touchHint || hintTimer) return;
      hintTimer = window.setTimeout(() => touchHint.classList.add("fade"), 2600);
    }
  };
})();
