"use strict";

/** DOM まわり（HUD・スタート/ゲームオーバーパネル・タッチ補助表示・ミュート） */
const UI = (() => {
  const scoreEl = document.querySelector("#score");
  const bestEl = document.querySelector("#best");
  const lifeEl = document.querySelector("#life");
  const levelEl = document.querySelector("#level");
  const startPanel = document.querySelector("#startPanel");
  const startButton = document.querySelector("#startButton");
  const muteButton = document.querySelector("#muteButton");
  const touchHint = document.querySelector(".touch-hint");
  const touchAim = document.querySelector("#touchAim");

  let hintTimer = 0;
  let enableTimer = 0;
  const shown = { score: null, best: null, life: null, level: null };

  function syncMute() {
    const muted = Sound.isMuted();
    muteButton.textContent = muted ? "🔇" : "🔊";
    muteButton.setAttribute("aria-label", muted ? "サウンドをオンにする" : "サウンドをオフにする");
  }

  return {
    startButton,
    muteButton,
    syncMute,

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
    },

    showGameOver(score, isRecord) {
      startPanel.classList.remove("hidden");
      startPanel.querySelector("h1").innerHTML = "GAME OVER<br />もう一度";
      startPanel.querySelector("p:not(.eyebrow)").textContent = isRecord
        ? `🎉 新記録！ スコア ${score}。スタートで再挑戦できます。`
        : `スコア ${score}（ベスト ${game.best}）。スタートで再挑戦できます。`;

      // 連打・押しっぱなしで即リスタートしないよう、少しの間ボタンも無効にする
      startButton.disabled = true;
      enableTimer = window.setTimeout(() => { startButton.disabled = false; }, CONFIG.RESTART_DELAY_MS);
    },

    placeTouchAim(point) {
      touchAim.style.left = `${point.screenX}px`;
      touchAim.style.top = `${point.screenY}px`;
      touchAim.style.display = "block";
    },

    clearTouchAim() {
      touchAim.style.display = "none";
    },

    fadeTouchHint() {
      if (!touchHint || hintTimer) return;
      hintTimer = window.setTimeout(() => touchHint.classList.add("fade"), 1600);
    }
  };
})();
