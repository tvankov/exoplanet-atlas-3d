// The sounds of the rocket island, made in the browser (no recordings): the sea breathing at the shore, and the engines of a launch.
// Both are noise through filters: the sea is dark (brown) noise whose level swells slowly like waves; the roar of the engines is a low rumble,
// a rough crackle above it and a deep tone under it, all following one level from 0 to 1 that the workshop gives every frame.
// They follow the sound switch of the page (the speaker at the top, kept as "sound" in this browser) and stay quiet when it is off.

const wanted = () => {
  try {
    return localStorage.getItem("sound") !== "off";
  } catch {
    return true;
  }
};

export function islandSound() {
  let ctx = null;
  let started = false;
  let sea = null;
  let engine = null;
  let level = 0;
  // brown noise: each value a small random step from the one before, so the low sounds are strong and the hiss is weak
  const brown = (seconds) => {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.5;
    }
    return buffer;
  };
  const white = (seconds) => {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  };
  const noise = (buffer) => {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.start();
    return src;
  };
  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const bed = brown(4);
    // the sea
    const seaOut = ctx.createGain();
    seaOut.gain.value = 0;
    seaOut.connect(ctx.destination);
    const seaFilter = ctx.createBiquadFilter();
    seaFilter.type = "lowpass";
    seaFilter.frequency.value = 520;
    seaFilter.connect(seaOut);
    noise(bed).connect(seaFilter);
    const swell = ctx.createOscillator(); // a wave every ten seconds or so
    swell.frequency.value = 0.1;
    const swellDepth = ctx.createGain();
    swellDepth.gain.value = 0.35;
    swell.connect(swellDepth).connect(seaFilter.frequency);
    swell.start();
    sea = { out: seaOut };
    // the engines
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(ctx.destination);
    const rumble = ctx.createBiquadFilter();
    rumble.type = "lowpass";
    rumble.frequency.value = 240;
    const rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 1;
    noise(bed).connect(rumble).connect(rumbleGain).connect(out);
    const crackle = ctx.createBiquadFilter();
    crackle.type = "bandpass";
    crackle.frequency.value = 900;
    crackle.Q.value = 0.6;
    const crackleGain = ctx.createGain();
    crackleGain.gain.value = 0.10;
    noise(white(2)).connect(crackle).connect(crackleGain).connect(out);
    const flutter = ctx.createOscillator(); // the roughness of the burn
    flutter.frequency.value = 23;
    const flutterDepth = ctx.createGain();
    flutterDepth.gain.value = 0.05;
    flutter.connect(flutterDepth).connect(crackleGain.gain);
    flutter.start();
    const tone = ctx.createOscillator();
    tone.type = "sawtooth";
    tone.frequency.value = 52;
    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = "lowpass";
    toneFilter.frequency.value = 110;
    const toneGain = ctx.createGain();
    toneGain.gain.value = 0.22;
    tone.connect(toneFilter).connect(toneGain).connect(out);
    tone.start();
    engine = { out, rumble };
  }
  return {
    // begin (at a tap's reach: the island was opened by one): the sea fades in
    start() {
      if (started || !wanted()) return;
      try {
        build();
        ctx.resume?.();
        sea.out.gain.setTargetAtTime(0.1, ctx.currentTime, 2.5);
        started = true;
      } catch {
        // no audio in this browser: the island stays quiet
      }
    },
    // the roar of the engines, 0 to 1
    // the first crack of the thunder, when it has come the whole way to where one stands
    boom() {
      if (!started || !wanted()) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = brown(3);
      const low = ctx.createBiquadFilter();
      low.type = "lowpass";
      low.frequency.setValueAtTime(900, now);
      low.frequency.exponentialRampToValueAtTime(90, now + 0.5);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.7, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
      src.connect(low).connect(gain).connect(ctx.destination);
      src.start(now);
    },
    engine(v) {
      if (!started) return;
      const want = wanted() ? Math.max(0, Math.min(1, v)) : 0;
      if (Math.abs(want - level) < 0.02 && !(want === 0 && level !== 0)) return;
      level = want;
      const now = ctx.currentTime;
      engine.out.gain.setTargetAtTime(0.5 * want, now, 0.25);
      engine.rumble.frequency.setTargetAtTime(180 + 160 * want, now, 0.4);
    },
    stop() {
      if (!ctx) return;
      try {
        const now = ctx.currentTime;
        sea.out.gain.setTargetAtTime(0, now, 0.2);
        engine.out.gain.setTargetAtTime(0, now, 0.2);
        setTimeout(() => ctx?.close?.(), 800);
      } catch {
        // already closed
      }
      ctx = null;
      started = false;
    },
  };
}
