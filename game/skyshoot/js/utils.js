"use strict";

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** 条件に合う要素を配列から取り除く（新しい配列は作らない） */
function removeWhere(arr, predicate) {
  let w = 0;
  for (let r = 0; r < arr.length; r++) {
    if (!predicate(arr[r])) arr[w++] = arr[r];
  }
  arr.length = w;
}

/** roundRect 非対応の古いブラウザ向けフォールバック付き */
function fillRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fill();
}

/** localStorage（使えない環境でも例外にしない） */
function loadNumber(key) {
  try { return Number(localStorage.getItem(key)) || 0; } catch (e) { return 0; }
}

function saveValue(key, value) {
  try { localStorage.setItem(key, String(value)); } catch (e) { /* 保存できなくても続行 */ }
}
