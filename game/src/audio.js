// Deep Drop — tiny WebAudio bleeps, no assets, created on first input.
let ctx = null;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  cast:   () => tone(620, 0.28, "sine", 0.08, 180),
  splash: () => { tone(240, 0.16, "triangle", 0.14, 90); tone(520, 0.1, "sine", 0.05, 300, 0.03); },
  bite:   () => { tone(880, 0.09, "square", 0.06); tone(1174, 0.12, "square", 0.06, null, 0.1); },
  reel:   () => tone(340, 0.07, "triangle", 0.05, 420),
  snap:   () => tone(1400, 0.2, "sawtooth", 0.07, 120),
  caught: (rare) => {
    [523, 659, 784].forEach((f, i) => tone(f, 0.16, "triangle", 0.11, null, i * 0.09));
    if (rare) [1046, 1318, 1568].forEach((f, i) => tone(f, 0.22, "sine", 0.1, null, 0.3 + i * 0.1));
  },
  coin:   () => { tone(988, 0.08, "square", 0.05); tone(1318, 0.16, "square", 0.05, null, 0.07); },
};
