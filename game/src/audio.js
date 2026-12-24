// audio.js — WebAudio-synthesised wind, chimes and sail flaps; no audio files at all.
let ctx = null, master = null, windGain = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    // Looping filtered noise = the vale wind; gain follows cart speed and weather.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = 'bandpass'; filt.frequency.value = 480; filt.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0.05;
    src.connect(filt).connect(windGain).connect(master);
    src.start();
  } catch { ctx = null; }
}

export function setWind(level) {
  if (windGain && ctx) windGain.gain.setTargetAtTime(0.03 + level * 0.16, ctx.currentTime, 0.4);
}

function tone(freq, dur, type = 'sine', vol = 0.2, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t); osc.stop(t + dur + 0.05);
}

export const sfx = {
  pickup: () => { tone(880, 0.16, 'sine', 0.16); tone(1320, 0.2, 'sine', 0.12, 0.07); },
  coin: () => { tone(1568, 0.12, 'triangle', 0.18); tone(2093, 0.22, 'triangle', 0.14, 0.06); },
  beacon: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.7, 'sine', 0.2, i * 0.13)),
  discover: () => { tone(659, 0.4, 'sine', 0.16); tone(988, 0.55, 'sine', 0.14, 0.14); },
  sail: () => tone(196, 0.35, 'triangle', 0.16),
  rest: () => [392, 330, 262].forEach((f, i) => tone(f, 0.6, 'sine', 0.13, i * 0.2)),
  win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 1.1, 'sine', 0.2, i * 0.16)),
  photo: () => tone(2400, 0.07, 'square', 0.07),
};
