"use strict";

game.best = loadNumber("skyshoot.best");

Assets.load(draw);          // 画像が読み込めたら（開始前でも）再描画
Device.init();
Input.init();
UI.startButton.addEventListener("click", () => {
  Device.enterFullscreenOnTouch();   // ユーザー操作の中で呼ぶ必要がある
  tryStart();
});
UI.pauseButton.addEventListener("click", togglePause);
UI.muteButton.addEventListener("click", () => { Sound.ensure(); Sound.toggle(); UI.syncMute(); });
window.addEventListener("resize", draw);
// タブを切り替えたら自動でポーズ（戻った時に敵が迫っていない）
document.addEventListener("visibilitychange", () => { if (document.hidden) pauseGame(); });

UI.syncMute();
resetGame();
draw();
