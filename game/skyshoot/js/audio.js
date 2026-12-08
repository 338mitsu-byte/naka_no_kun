"use strict";

/**
 * 効果音。WebAudio で合成するので音声ファイルは不要。
 * ブラウザの自動再生制限のため、最初のユーザー操作で ensure() を呼ぶ。
 */
const Sound = (() => {
  const KEY = "skyshoot.muted";
  let ac = null;
  let master = null;
  let muted = false;
  try { muted = localStorage.getItem(KEY) === "1"; } catch (e) { /* 無視 */ }

  function ensure() {
    if (ac) { if (ac.state === "suspended") ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.5;
    master.connect(ac.destination);
  }

  function tone({ type = "square", f0, f1 = f0, dur = 0.1, vol = 0.05, delay = 0 }) {
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, cutoff) {
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    const filter = ac.createBiquadFilter();
    const gain = ac.createGain();
    src.buffer = buf;
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    src.connect(filter).connect(gain).connect(master);
    src.start();
  }

  const arpeggio = (type, freqs, step, dur, vol) =>
    freqs.forEach((f, i) => tone({ type, f0: f, dur, vol, delay: i * step }));

  const SFX = {
    shoot:    () => tone({ f0: 900, f1: 420, dur: 0.06, vol: 0.02 }),
    hit:      () => tone({ type: "triangle", f0: 260, f1: 120, dur: 0.08, vol: 0.06 }),
    explode:  () => { noise(0.28, 0.14, 1400); tone({ type: "sawtooth", f0: 160, f1: 40, dur: 0.25, vol: 0.05 }); },
    star:     () => arpeggio("sine", [880, 1320], 0.07, 0.12, 0.07),
    power:    () => arpeggio("square", [523, 659, 784, 1047], 0.07, 0.1, 0.04),
    shield:   () => tone({ type: "triangle", f0: 400, f1: 900, dur: 0.25, vol: 0.07 }),
    hurt:     () => { noise(0.3, 0.18, 600); tone({ type: "sawtooth", f0: 300, f1: 60, dur: 0.35, vol: 0.07 }); },
    levelup:  () => arpeggio("triangle", [392, 523, 659], 0.09, 0.14, 0.07),
    warning:  () => arpeggio("square", [440, 330, 440, 330, 440, 330], 0.22, 0.2, 0.05),
    bossdie:  () => { noise(0.9, 0.2, 2200); tone({ type: "sawtooth", f0: 220, f1: 30, dur: 0.9, vol: 0.08 }); },
    stage:    () => arpeggio("triangle", [523, 659, 784, 1047, 1319], 0.11, 0.16, 0.07),
    gameover: () => arpeggio("triangle", [440, 370, 311, 220], 0.18, 0.25, 0.07)
  };

  return {
    ensure,
    play(name) {
      if (muted || !ac) return;
      SFX[name]();
    },
    toggle() {
      muted = !muted;
      try { localStorage.setItem(KEY, muted ? "1" : "0"); } catch (e) { /* 無視 */ }
      return muted;
    },
    isMuted: () => muted
  };
})();
