// Synthesised sound effects with WebAudio: thuds, clanks, boings and blasts. No audio files.
export function createAudio() {
  let ctx = null, master = null;
  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
      return true;
    } catch { return false; }
  }
  function tone(freq, dur, type, gain, slideTo) {
    if (!ensure()) return;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g); g.connect(master);
    osc.start(); osc.stop(ctx.currentTime + dur);
  }
  function noiseBurst(dur, gain, freq) {
    if (!ensure()) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = gain;
    src.connect(filter); filter.connect(g); g.connect(master);
    src.start();
  }
  return {
    thud(strength) { tone(70 + strength * 0.2, 0.12, "sine", Math.min(0.6, strength / 900), 40); noiseBurst(0.06, 0.12, 500); },
    clank() { tone(620, 0.14, "square", 0.10, 310); tone(930, 0.08, "square", 0.06, 500); },
    boing() { tone(180, 0.22, "sine", 0.22, 520); },
    blast() { noiseBurst(0.5, 0.7, 900); tone(90, 0.5, "sine", 0.5, 30); },
    place() { tone(340, 0.07, "triangle", 0.14, 260); },
    weld() { tone(880, 0.06, "square", 0.08, 660); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, "triangle", 0.2), i * 110)); },
  };
}
