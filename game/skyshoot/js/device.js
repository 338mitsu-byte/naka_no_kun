"use strict";

/**
 * スマホ向けの画面まわり（PC には影響しない）
 * - 縦向きはプレイ不可：CSS の .rotate-prompt が全面に出て、ゲームは自動でポーズする
 * - 横向きは画面いっぱいに表示：アドレスバーで下が切れないよう、実際の表示領域の寸法を CSS 変数へ反映
 * - スクロール・ピンチ・長押しメニューを抑止
 * - 対応ブラウザでは全画面表示（Android の Chrome など。iPhone の Safari は API 非対応）
 */
const Device = (() => {
  // ↓ この条件は css/style.css の「縦向き案内」の @media と同じにすること
  const portraitQuery = window.matchMedia("(orientation: portrait) and (pointer: coarse) and (max-width: 700px)");
  const touchQuery = window.matchMedia("(pointer: coarse)");

  const root = document.documentElement;
  const requestFs = root.requestFullscreen || root.webkitRequestFullscreen;
  const exitFs = document.exitFullscreen || document.webkitExitFullscreen;
  const fsSupported = !!requestFs && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const fsActive = () => !!(document.fullscreenElement || document.webkitFullscreenElement);

  const fsButton = document.querySelector("#fullscreenButton");
  const installHint = document.querySelector("#installHint");

  // iPhone / iPad（iPadOS は Mac を名乗るので、タッチ点数でも見分ける）
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isStandalone = window.navigator.standalone === true ||
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches;

  /** 100vh はアドレスバーの裏まで含むため使わず、実際に見えている寸法を使う */
  function syncViewportSize() {
    root.style.setProperty("--app-w", `${window.innerWidth}px`);
    root.style.setProperty("--app-h", `${window.innerHeight}px`);
  }

  function syncFullscreenButton() {
    const active = fsActive();
    fsButton.textContent = active ? "✕" : "⛶";
    fsButton.setAttribute("aria-label", active ? "全画面を終了" : "全画面にする");
  }

  async function enterFullscreen() {
    if (!fsSupported || fsActive()) return;
    try {
      await requestFs.call(root, { navigationUI: "hide" });
    } catch (e) {
      return;
    }
    // 全画面中は横向きに固定できるブラウザがある（非対応でも続行）
    try { await screen.orientation.lock("landscape"); } catch (e) { /* 無視 */ }
  }

  function exitFullscreen() {
    if (!fsActive()) return;
    exitFs.call(document);
    try { screen.orientation.unlock(); } catch (e) { /* 無視 */ }
  }

  function onPortraitChange() {
    if (portraitQuery.matches) pauseGame();
  }

  return {
    isPortraitBlocked: () => portraitQuery.matches,

    /** タッチ端末なら全画面にする（スタートボタンのクリック内で呼ぶこと） */
    enterFullscreenOnTouch() {
      if (touchQuery.matches) enterFullscreen();
    },

    init() {
      syncViewportSize();
      window.addEventListener("resize", syncViewportSize);
      window.addEventListener("orientationchange", () => {
        syncViewportSize();
        window.setTimeout(syncViewportSize, 300);   // 回転直後は寸法が遅れて更新されることがある
      });

      if (portraitQuery.addEventListener) portraitQuery.addEventListener("change", onPortraitChange);
      else portraitQuery.addListener(onPortraitChange);
      onPortraitChange();

      // タッチ端末：画面のスクロール・ズーム・長押しメニューを止める
      document.addEventListener("touchmove", e => { if (touchQuery.matches) e.preventDefault(); }, { passive: false });
      document.addEventListener("gesturestart", e => e.preventDefault());   // iOS のピンチ
      document.addEventListener("contextmenu", e => { if (touchQuery.matches) e.preventDefault(); });

      // iOS の Safari には全画面 API が無い。ホーム画面から開けばツールバーなしで遊べる
      if (isIOS && !isStandalone) installHint.hidden = false;

      if (fsSupported && touchQuery.matches) {
        fsButton.hidden = false;
        fsButton.addEventListener("click", () => (fsActive() ? exitFullscreen() : enterFullscreen()));
        document.addEventListener("fullscreenchange", syncFullscreenButton);
        document.addEventListener("webkitfullscreenchange", syncFullscreenButton);
        syncFullscreenButton();
      }
    }
  };
})();
