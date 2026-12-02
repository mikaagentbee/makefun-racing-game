// Sound, synthesised with WebAudio — no audio files, no network.
// An engine hum that rises with speed, a skid hiss while drifting, and a
// three-note countdown beep. Starts on the first user gesture.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let skidSrc = null;
  let skidGain = null;
  let muted = false;
  return {
    ensure() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        engineOsc = ctx.createOscillator();
        engineOsc.type = 'sawtooth';
        engineOsc.frequency.value = 60;
        const filt = ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.value = 700;
        engineGain = ctx.createGain();
        engineGain.gain.value = 0;
        engineOsc.connect(filt).connect(engineGain).connect(ctx.destination);
        engineOsc.start();
        // Skid: looped noise through a bandpass.
        const len = ctx.sampleRate * 0.5;
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        skidSrc = ctx.createBufferSource();
        skidSrc.buffer = buf;
        skidSrc.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 900;
        skidGain = ctx.createGain();
        skidGain.gain.value = 0;
        skidSrc.connect(bp).connect(skidGain).connect(ctx.destination);
        skidSrc.start();
      } catch {
        ctx = null;
      }
    },
    setEngine(speedKmh, racing) {
      if (!ctx || muted) return;
      const target = racing ? 0.05 + (speedKmh / 240) * 0.06 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.1);
      engineOsc.frequency.setTargetAtTime(55 + speedKmh * 0.9, ctx.currentTime, 0.1);
    },
    setSkid(drifting) {
      if (!ctx || muted) return;
      skidGain.gain.setTargetAtTime(drifting ? 0.05 : 0, ctx.currentTime, 0.05);
    },
    beep(final) {
      if (!ctx || muted) return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.value = final ? 880 : 440;
      g.gain.setValueAtTime(0.08, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      o.connect(g).connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.3);
    },
    toggleMute() {
      muted = !muted;
      if (ctx) {
        engineGain.gain.value = 0;
        skidGain.gain.value = 0;
      }
      return muted;
    },
  };
}
