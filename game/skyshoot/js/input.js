"use strict";

/**
 * キーボード（矢印 / WASD / Space / Enter）とタッチ入力。
 * タッチは「相対操作」：画面のどこを触ってもよく、指を動かした量だけ自機が動く。
 * 自機の位置に指を置く必要がないので、指で自機が隠れない。触れている間は自動で連射する。
 * マウスは移動・射撃に使わない（スタートボタンやポーズ解除のクリックのみ）。
 */
const Input = (() => {
  const keys = new Set();
  const MOVE_CODES = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD"];
  const PREVENT_CODES = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"];

  const touch = { target: null, firing: false };
  let touchId = null;
  let lastPoint = null;

  const canvasEl = document.querySelector("#game");

  function pointToGame(event) {
    const rect = canvasEl.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
      screenX: event.clientX - rect.left,
      screenY: event.clientY - rect.top
    };
  }

  function releaseTouch(event) {
    if (event.pointerType === "mouse" || event.pointerId !== touchId) return;
    touchId = null;
    lastPoint = null;
    touch.firing = false;
    UI.clearTouchAim();
  }

  const api = {
    touch,

    init() {
      window.addEventListener("keydown", event => {
        if (PREVENT_CODES.includes(event.code)) event.preventDefault();
        keys.add(event.code);

        if (MOVE_CODES.includes(event.code)) {
          touch.target = null;
          UI.clearTouchAim();
        }
        if (!event.repeat && (event.code === "KeyP" || event.code === "Escape")) togglePause();
        if (!event.repeat && event.code === "KeyM") { Sound.ensure(); Sound.toggle(); UI.syncMute(); }

        // 押しっぱなし（キーリピート）では開始しない
        if (game.phase !== "playing" && !event.repeat &&
            (event.code === "Space" || event.code === "Enter")) {
          tryStart();
        }
      });

      window.addEventListener("keyup", event => keys.delete(event.code));

      // フォーカスが外れると keyup が届かず、押しっぱなし扱いになるのを防ぐ
      window.addEventListener("blur", () => { api.clearAll(); pauseGame(); });

      canvasEl.addEventListener("pointerdown", event => {
        if (event.pointerType === "mouse") {
          if (game.phase === "paused") resumeGame();
          return;
        }
        event.preventDefault();
        canvasEl.setPointerCapture(event.pointerId);
        UI.fadeTouchHint();
        Sound.ensure();

        if (game.phase === "paused") { resumeGame(); return; }
        if (game.phase !== "playing" && !tryStart()) return;
        if (touchId !== null) return;      // 最初の1本の指だけが操作する

        const point = pointToGame(event);
        touchId = event.pointerId;
        lastPoint = { x: point.x, y: point.y };
        touch.target = { x: player.x, y: player.y };   // 自機はその場から動き出す（指の位置へ飛ばない）
        touch.firing = true;
        UI.showTouchStick(point);
      });

      canvasEl.addEventListener("pointermove", event => {
        if (event.pointerType === "mouse" || event.pointerId !== touchId || !touch.target) return;
        event.preventDefault();
        const point = pointToGame(event);
        const B = CONFIG.BOUNDS;
        const k = CONFIG.TOUCH.sensitivity;
        // 指を動かした量だけ目標を動かす。画面端では止まり、戻せばすぐ反応する
        touch.target.x = clamp(touch.target.x + (point.x - lastPoint.x) * k, B.left, B.right);
        touch.target.y = clamp(touch.target.y + (point.y - lastPoint.y) * k, B.top, B.bottom);
        lastPoint = { x: point.x, y: point.y };
        UI.moveTouchStick(point);
      });

      canvasEl.addEventListener("pointerup", releaseTouch);
      canvasEl.addEventListener("pointercancel", releaseTouch);
    },

    /** キー入力による移動方向（斜めは正規化済み） */
    getAxis() {
      const dx = (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0) -
                 (keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0);
      const dy = (keys.has("ArrowDown") || keys.has("KeyS") ? 1 : 0) -
                 (keys.has("ArrowUp") || keys.has("KeyW") ? 1 : 0);
      const length = Math.hypot(dx, dy) || 1;
      return { dx: dx / length, dy: dy / length };
    },

    isFiring() {
      return keys.has("Space") || keys.has("Enter") || touch.firing;
    },

    /** 新しいゲームの開始時に、タッチの追従先と連射状態だけ戻す */
    resetTouch() {
      touch.target = null;
      touch.firing = false;
      touchId = null;
      lastPoint = null;
      UI.clearTouchAim();
    },

    clearAll() {
      keys.clear();
      api.resetTouch();
    }
  };

  return api;
})();
