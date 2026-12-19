// WebAudio synth only — no audio files. Engine hum follows throttle, wind
// follows speed, and short blips mark rings, drops, warnings and touchdown.

export function createAudio() {
  let ctx = null; let engine = null; let engineGain = null; let wind = null; let windGain = null; let muted = false;
  function ensure() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 62;
      const engineFilter = ctx.createBiquadFilter(); engineFilter.type = 'lowpass'; engineFilter.frequency.value = 320;
      engineGain = ctx.createGain(); engineGain.gain.value = 0.0;
      engine.connect(engineFilter).connect(engineGain).connect(ctx.destination); engine.start();
      const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      wind = ctx.createBufferSource(); wind.buffer = buffer; wind.loop = true;
      const windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 700;
      windGain = ctx.createGain(); windGain.gain.value = 0.0;
      wind.connect(windFilter).connect(windGain).connect(ctx.destination); wind.start();
    } catch { ctx = null; }
  }
  function blip(freq, dur, type = 'sine', gain = 0.12) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  }
  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    update(p) {
      if (!ctx) return;
      const level = muted ? 0 : 1;
      engineGain.gain.value = level * (0.02 + p.throttle * 0.06);
      engine.frequency.value = 55 + p.throttle * 55 + p.speed * 0.22;
      windGain.gain.value = level * Math.min(0.09, p.speed * 0.0012);
      if (p.stalled) blip(190, 0.09, 'square', 0.05);
    },
    ring() { blip(880, 0.16); setTimeout(() => blip(1320, 0.2), 70); },
    drop() { blip(520, 0.14, 'triangle', 0.1); },
    touchdown() { blip(90, 0.3, 'sine', 0.22); },
    crash() { blip(60, 0.7, 'sawtooth', 0.25); },
    toggleMute() { muted = !muted; return muted; },
  };
}
