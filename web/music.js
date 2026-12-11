// Music for the first screen, made in the browser (Web Audio), like the other sounds of the page: no sound file, nothing to license.
// A slow, calm piece in A minor: soft pads of four chords (Am9, Fmaj7, Cmaj9, G6), each held for eight seconds, a deep bass under them, and
// now and then a high, glassy note of the chord that echoes in a wide hall. It starts only after a click (browsers allow no sound before),
// and fades out when the first screen closes.

const CHORDS = [
  [57, 60, 64, 67, 71], // Am9: A C E G B
  [53, 57, 60, 64, 69], // Fmaj7 (with A on top)
  [48, 55, 59, 62, 64], // Cmaj9: C G B D E
  [55, 59, 62, 64, 66], // G6 (with F#)
];
const BAR = 8; // seconds a chord is held
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

export function createMusic() {
  let ctx = null;
  let master = null;
  let pads = null;
  let sparkle = null;
  let timer = 0;
  let next = 0; // the time of the next chord
  let step = 0;
  let playing = false;

  // a wide hall: a convolver with a long, soft, decaying noise as its echo
  function hall(seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6;
    }
    const conv = ctx.createConvolver();
    conv.buffer = buf;
    return conv;
  }
  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(comp).connect(ctx.destination);
    const verb = hall(5.5);
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    verb.connect(wet).connect(master);
    // the pads go through a soft filter that opens and closes very slowly
    pads = ctx.createBiquadFilter();
    pads.type = "lowpass";
    pads.frequency.value = 900;
    pads.Q.value = 0.7;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.045;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 500;
    lfo.connect(lfoDepth).connect(pads.frequency);
    lfo.start();
    const padOut = ctx.createGain();
    padOut.gain.value = 0.8;
    pads.connect(padOut);
    padOut.connect(master);
    padOut.connect(verb);
    // the high notes: an echo of dotted eighths, then the hall
    sparkle = ctx.createGain();
    sparkle.gain.value = 0.5;
    const delay = ctx.createDelay(2);
    delay.delayTime.value = 0.5;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.42;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 3200;
    sparkle.connect(master);
    sparkle.connect(delay);
    delay.connect(tone).connect(feedback).connect(delay);
    tone.connect(verb);
    sparkle.connect(verb);
  }

  // one voice of a pad: two slightly detuned saws, swelling in and out
  function padVoice(freq, t0, dur, level) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(level, t0 + 3);
    env.gain.setValueAtTime(level, t0 + dur - 1);
    env.gain.linearRampToValueAtTime(0, t0 + dur + 3.5);
    env.connect(pads);
    for (const cents of [-7, 6]) {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = freq;
      o.detune.value = cents;
      o.connect(env);
      o.start(t0);
      o.stop(t0 + dur + 4);
    }
  }
  function bass(freq, t0, dur) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(0.22, t0 + 2.5);
    env.gain.linearRampToValueAtTime(0, t0 + dur + 2);
    env.connect(master);
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = freq;
    o.connect(env);
    o.start(t0);
    o.stop(t0 + dur + 2.2);
  }
  // a glassy note: a sine with a quiet overtone, struck and fading
  function bell(freq, t0, level) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(level, t0 + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.4);
    env.connect(sparkle);
    for (const [mult, g] of [[1, 1], [2.01, 0.25], [3.98, 0.08]]) {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = freq * mult;
      const og = ctx.createGain();
      og.gain.value = g;
      o.connect(og).connect(env);
      o.start(t0);
      o.stop(t0 + 2.5);
    }
  }
  function schedule() {
    while (next < ctx.currentTime + 1.5) {
      const chord = CHORDS[step % CHORDS.length];
      for (const n of chord) padVoice(hz(n - 12), next, BAR, 0.045);
      bass(hz(chord[0] - 24), next, BAR);
      // a few high notes of the chord over the bar, at quiet, uneven times (eighths at 90 beats a minute)
      const eighth = 60 / 90 / 2;
      for (let k = 0; k < 24; k++) if (Math.random() < 0.22) bell(hz(chord[Math.floor(Math.random() * chord.length)] + 12 * (1 + (Math.random() < 0.35))), next + k * eighth, 0.05 + Math.random() * 0.05);
      next += BAR;
      step++;
    }
  }
  return {
    get playing() {
      return playing;
    },
    async start() {
      if (playing) return;
      if (!ctx) build();
      await ctx.resume();
      playing = true;
      next = Math.max(next, ctx.currentTime + 0.1);
      schedule();
      timer = setInterval(schedule, 400);
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 4);
    },
    stop(fade = 1.5) {
      if (!playing) return;
      playing = false;
      clearInterval(timer);
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + fade);
      setTimeout(() => !playing && ctx.suspend(), (fade + 0.2) * 1000);
    },
  };
}
