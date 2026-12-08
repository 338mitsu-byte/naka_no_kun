"use strict";

/**
 * 画像の読み込み。load イベントで ready を立て、描画側は ready のものだけ描く
 * （未読み込み・読み込み失敗の画像を drawImage して例外になるのを防ぐ）。
 */
const Assets = (() => {
  const BASE = "assets/images/";
  const ENEMY_FILES = ["nerima.svg", "shibuya.svg", "shinjuku.svg", "suginami.svg"];
  let onLoadCallback = null;

  function loadImage(file) {
    const img = new Image();
    img.ready = false;
    img.addEventListener("load", () => {
      img.ready = true;
      if (onLoadCallback) onLoadCallback();
    });
    img.src = BASE + file;
    return img;
  }

  const assets = {
    character: null,
    enemyImages: [],

    /** 画像が読み込めるたびに onLoad が呼ばれる（開始前の再描画用） */
    load(onLoad) {
      onLoadCallback = onLoad;
      assets.character = loadImage("nakano.svg");
      assets.enemyImages = ENEMY_FILES.map(loadImage);
    }
  };

  return assets;
})();
