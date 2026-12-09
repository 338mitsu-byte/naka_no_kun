"use strict";

/**
 * キーボード（矢印 / WASD / Space / Enter）とタッチ入力。
 * - 1本目の指: 移動（なぞった位置へ追従）＋連射
 * - 2本目の指を画面左半分に置くと、追加ショット
 * - マウスは移動・射撃に使わない（スタートボタンのクリックのみ）
 */
const Input = (() => {
  const keys = new Set();
  const MOVE_CODES = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD"];
  const PREVENT_CODES = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"];

  const touch = { target: null, firing: false };
  let touchMoveId = null;
  let touchFireId = null;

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
    if (event.pointerType === "mouse") return;
    if (event.pointerId === touchMoveId) {
      touchMoveId = null;
      UI.clearTouchAim();
    }
    if (event.pointerId === touchFireId) touchFireId = null;
    if (touchMoveId === null && touchFireId === null) touch.firing = false;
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
        if (event.pointerType === "mouse") return;
        event.preventDefault();
        canvasEl.setPointerCapture(event.pointerId);
        UI.fadeTouchHint();
        Sound.ensure();

        if (game.phase === "paused") { resumeGame(); return; }
        if (game.phase !== "playing" && !tryStart()) return;

        const point = pointToGame(event);
        if (point.x < W * 0.48 && touchMoveId !== null) {
          touchFireId = event.pointerId;
          touch.firing = true;
          shoot();
          return;
        }

        touchMoveId = event.pointerId;
        touch.target = { x: point.x, y: point.y };
        touch.firing = true;
        UI.placeTouchAim(point);
      });

      canvasEl.addEventListener("pointermove", event => {
        if (event.pointerType === "mouse" || event.pointerId !== touchMoveId) return;
        event.preventDefault();
        const point = pointToGame(event);
        touch.target = { x: point.x, y: point.y };
        UI.placeTouchAim(point);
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
      UI.clearTouchAim();
    },

    clearAll() {
      keys.clear();
      touchMoveId = null;
      touchFireId = null;
      api.resetTouch();
    }
  };

  return api;
})();
