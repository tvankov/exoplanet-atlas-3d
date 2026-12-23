// The scene of the station "Galaxien" (Entwurf B), in the manner of "Sterne": one and the same stars and gas all the way through.
// It starts with the last picture of the Big Bang film (introclouds.js): young star clusters in blue gas. Gravity gathers them into a large and a small galaxy, the large one swallows the small one,
// and what comes out of it winds itself into a spiral with dust lanes. The stars are points that only ever move; the gas is a volume round them.
// An artist's picture, much sped up and simplified. Times: first stars some 200 million years after the Big Bang (NASA); the Milky Way took in a
// smaller galaxy (Gaia-Enceladus) about 10 billion years ago (ESA). Two equals would rather end as an elliptical galaxy, so one is small here.
import * as THREE from "three";
import { createTitle } from "./bigbangtitle.js";
import { CSS, endStar } from "./starscene.js";
import { buildClouds } from "./introclouds.js";

const TEXT = {
  de: {
    words: [["STERNE"], ["SCHWERKRAFT"], ["ZUSAMMENSTOSS"], ["GALAXIE"]],
    times: ["Etwa 200 Millionen Jahre nach dem Urknall", "Nach etwa 1 Milliarde Jahren", "Nach etwa 4 Milliarden Jahren", "Heute: nach 13,8 Milliarden Jahren"],
    note: "Eine Darstellung, kein Foto, stark beschleunigt und vereinfacht (NASA, ESA).",
    here: "Hier sind wir",
    skip: "Überspringen ›",
    next: "Weiter ›",
    more: "Mehr erfahren",
    again: "Noch einmal",
    sound: "Ton aus",
    soundOn: "Ton an",
  },
  en: {
    words: [["STARS"], ["GRAVITY"], ["COLLISION"], ["GALAXY"]],
    times: ["About 200 million years after the Big Bang", "After about 1 billion years", "After about 4 billion years", "Today: after 13.8 billion years"],
    note: "An artist's picture, not a photo, much sped up and simplified (NASA, ESA).",
    here: "We are here",
    skip: "Skip ›",
    next: "Continue ›",
    more: "Learn more",
    again: "Play again",
    sound: "Sound off",
    soundOn: "Sound on",
  },
};
const WORD_AT = [
  [2.0, 4.6],
  [4.9, 10.0],
  [10.6, 15.4],
  [19.2, 23.0], // the last word comes when it has grown quiet
];
const SIM_FROM = 8; // from then on gravity moves the stars
const STAND = 1.5; // the star of "Sterne" stands this long before the view draws back
const LEAD = 3; // and it is already far off when the scene's own clock begins and the clouds come
const SLOW = 12.8; // from here gravity is slowly put to rest (over two seconds)
const FOLD = 13.8; // where its clock stops: the tails are widest, and they are wound into the spiral
const gravityClock = (t) => {
  if (t <= SLOW) return t;
  const u = Math.min(1, (t - SLOW) / 2);
  return SLOW + 2 * (u - u * u * u + 0.5 * u * u * u * u);
};
const MERGE = 15.6; // the small one goes into the middle of the large one
const END_AT = 22.6;
const K = 2.6; // how tightly the arms are wound

const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);

// the way of the small galaxy: it comes near, dives through, swings out, falls back
const PATH = [
  [0, -0.53, 1.43, -0.36],
  [5, -0.59, 1.36, -0.24],
  [8, -0.5, 1.07, -0.13],
  [10.2, -0.3, 0.69, -0.08],
  [12.0, 0.26, 0.12, 0.24],
  [13.6, -0.62, -0.32, -0.1],
  [14.6, -0.38, -0.16, -0.26],
  [MERGE, 0.04, 0, 0],
  [30, 0, 0, 0],
];
function pathAt(t, out) {
  let i = 0;
  while (i < PATH.length - 2 && t >= PATH[i + 1][0]) i++;
  const p0 = PATH[Math.max(0, i - 1)], p1 = PATH[i], p2 = PATH[i + 1], p3 = PATH[Math.min(PATH.length - 1, i + 2)];
  const span = p2[0] - p1[0];
  const u = Math.min(1, Math.max(0, (t - p1[0]) / span));
  const u2 = u * u, u3 = u2 * u;
  const axis = (k) => {
    const m1 = ((p2[k] - p0[k]) / (p2[0] - p0[0] || 1)) * span;
    const m2 = ((p3[k] - p1[k]) / (p3[0] - p1[0] || 1)) * span;
    return (2 * u3 - 3 * u2 + 1) * p1[k] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[k] + (u3 - u2) * m2;
  };
  return out.set(axis(1), axis(2), axis(3));
}
const QUAD_VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const VOLUME_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uT, uRot;
  uniform vec3 uEye, uRight, uUp, uFwd, uB;
  uniform vec2 uStar, uLens;
  uniform sampler2D uNoise;
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    vec2 uv = i.xy + vec2(37.0, 17.0) * i.z + f.xy;
    vec2 v = texture2D(uNoise, (uv + 0.5) / 256.0).rg;
    return mix(v.g, v.r, f.z);
  }
  vec2 turn(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
  void main() {
    vec2 ndc = (vUv - uStar) * 2.0;
    vec3 rd = normalize(uFwd + uRight * ndc.x * uLens.x + uUp * ndc.y * uLens.y);
    vec3 col = vec3(0.0);
    float T = 1.0;
    float form = smoothstep(15.2, 19.0, uT);
    float veil = smoothstep(17.8, 21.5, uT); // the gas of the arms: only when the stars have drawn them
    // the middle: it stays bright from the meeting on, warm with the golden stars at first, then whiter
    float core = smoothstep(13.6, 15.2, uT) * (1.0 + 0.5 * exp(-pow((uT - MERGE_AT) / 0.9, 2.0)));
    vec3 warm = mix(vec3(1.0, 0.84, 0.6), vec3(1.0, 0.94, 0.9), smoothstep(16.5, 21.0, uT));
    float hit = uT - MERGE_AT;
    float b = dot(uEye, rd), c0 = dot(uEye, uEye);
    float disc = b * b - (c0 - 6.0);
    if (disc > 0.0) {
      float t0 = max(-b - sqrt(disc), 0.0), t1 = -b + sqrt(disc);
      // once it is a disk, only the thin slab round its plane is walked
      float top = mix(1.3, 0.2, form);
      if (abs(rd.y) > 1e-3) {
        float a0 = (-top - uEye.y) / rd.y, a1 = (top - uEye.y) / rd.y;
        t0 = max(t0, min(a0, a1));
        t1 = min(t1, max(a0, a1));
      }
      float dt = max(t1 - t0, 0.0) / float(STEPS);
      float t = t0 + dt * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
      for (int i = 0; i < STEPS; i++) {
        if (t > t1 || T < 0.02) break;
        vec3 p = uEye + rd * t;
        float r = length(p.xz);
        vec3 glow = vec3(0.0);
        float dust = 0.0;
        if (form < 1.0) {
          float two = smoothstep(8.2, 11.0, uT);
          vec3 da = p, db = p - uB;
          float apart = smoothstep(0.05, 0.6, length(uB)) * (1.0 - smoothstep(13.4, 14.6, uT));
          float grain = 0.55 + 0.9 * noise(p * 9.0);
          float big_ = exp(-(dot(da.xz, da.xz) + da.y * da.y * 14.0) * 6.0), little = exp(-(dot(db, db)) * 16.0) * apart;
          glow += two * (1.0 - form) * grain * (vec3(0.14, 0.3, 0.85) * big_ * 1.3 + vec3(0.75, 0.55, 0.45) * little * 1.2
                  + vec3(1.0, 0.92, 0.82) * (exp(-dot(da, da) * 110.0) * 1.8 + exp(-dot(db, db) * 190.0) * apart * 1.4));
        }
        glow += warm * core * (exp(-(r * r + p.y * p.y * 3.0) * 38.0) * 4.2 + exp(-(r * r + p.y * p.y * 5.0) * 9.0) * 0.55);
        if (form > 0.0 && r < 1.5) {
          // the spiral: arms, clouds that follow them, dark lanes of dust on their inner side, a bright middle
          float lr = log(max(r, 0.04));
          float phase = 2.0 * (atan(p.z, p.x) + K_ARMS * lr - uRot);
          vec3 w = vec3(turn(p.xz, K_ARMS * lr - uRot), p.y);
          float clouds = noise(w * 9.0) * 0.6 + noise(w * 23.0) * 0.4;
          float bend = (noise(w * 4.0 + 7.0) - 0.5) * 2.4;
          float arm = pow(0.5 + 0.5 * cos(phase + bend), 2.5);
          float flat_ = exp(-abs(p.y) / (0.022 + 0.05 * exp(-r * r * 12.0)));
          float fall = smoothstep(1.45, 0.45, r) * (1.0 - 0.3 * smoothstep(0.7, 1.1, r));
          float gas = flat_ * fall * (0.1 + arm * 1.5) * smoothstep(0.3, 0.8, clouds);
          glow += mix(vec3(0.06, 0.18, 0.75), vec3(0.35, 0.65, 1.0), smoothstep(0.5, 0.8, clouds)) * gas * 7.0 * veil;
          glow += vec3(0.75, 0.25, 0.85) * flat_ * fall * arm * pow(noise(w * 17.0 + 31.0), 7.0) * 55.0 * veil; // (nurseries of new stars)
          dust = flat_ * fall * pow(0.5 + 0.5 * cos(phase + bend + 1.5), 5.0) * smoothstep(0.35, 0.75, noise(w * 14.0 + 3.0)) * smoothstep(0.08, 0.3, r) * 26.0 * veil;
        }
        col += T * glow * dt;
        T *= exp(-dust * dt);
        t += dt;
      }
    }
    gl_FragColor = vec4(col, T);
  }`;

// the stars: each has its place in a first cluster and its place in the finished spiral, and finds its way from the one to the other
const STAR_VERT = `
  uniform float uT, uRot, uH, uDim, uGas;
  uniform float uNear; // (0 but in the flight of the next scene: coming close, the stars stay small and sharp)
  attribute float aSize, aSeed, aGold;
  attribute vec3 aCol, aOwn, aEnd;
  varying vec3 vC;
  void main() {
    vec3 pos = position;
    // winding into the spiral, from the inside out: from where the star is when the tails are widest (there gravity is left to rest), turning on,
    // the short way to its place
    float f = smoothstep(14.8 + aEnd.x * 1.2, 17.8 + aEnd.x * 1.7, uT);
    f = mix(f, smoothstep(14.4 + aSeed * 1.2, 17.0 + aSeed * 2.0, uT), aGold);
    float r0 = length(pos.xz), a0 = atan(pos.z, pos.x);
    // as gravity is slowly put to rest, the turning is taken over here, and it dies down gently
    float w = 1.0 / (r0 + 0.45), x = max(uT - SLOW_AT, 0.0), v = min(x * 0.5, 1.0);
    float spun = w * (2.0 * (v * v * v - 0.5 * v * v * v * v) + 2.2 * (1.0 - exp(-max(x - 2.0, 0.0) / 2.2)));
    float a1 = aEnd.y + FOLD_ROT;
    float da = mod(a1 - a0 - w * 3.2 + 3.14159, 6.28318) - 3.14159;
    float R = mix(r0, mix(aEnd.x, 0.02 + aEnd.x * 0.24, aGold), f);
    float A = a0 + spun + da * f + (w * 3.2 - spun) * f + (uRot - FOLD_ROT) * f;
    vec3 p = vec3(cos(A) * R, mix(pos.y, aEnd.z, f), sin(A) * R);
    float born = smoothstep(8.2, 10.8, uT - aSeed * 0.8);
    float flare = 1.0 + 0.25 * exp(-pow((uT - MERGE_AT) / 0.6, 2.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec3 last_ = mix(aCol * 1.35, vec3(1.0, 0.7, 0.36) * dot(aOwn, vec3(0.333)) * 0.6, aGold);
    vC = mix(aOwn, last_, f) * born * uDim * mix(1.0, flare, step(0.8, fract(aSeed * 3.0)));
    float big_ = uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.5);
    gl_PointSize = clamp(aSize * mix(1.35, 1.1, f) * big_, 1.0, mix(12.0, 5.0, uNear));
    vC *= 1.0 + uNear * 3.0;
    if (uGas > 0.5) {
      // a few of them carry a soft cloud of gas with them
      vC *= 0.07 * (1.0 - smoothstep(12.4, 14.6, uT));
      gl_PointSize = min(0.17 * big_, 90.0);
    }
    gl_Position = projectionMatrix * mv;
  }`;
// fine stars far out along the arms, where the gas reaches further than the stars of the two galaxies; they come when the arms have formed
const OUTER_VERT = `
  uniform float uT, uRot, uH, uNear;
  attribute float aSize, aSeed;
  attribute vec3 aCol;
  varying vec3 vC;
  void main() {
    // position: radius, angle, height; each drifts out into its place
    float born = smoothstep(17.4, 20.4, uT - aSeed * 1.2);
    float R = position.x * mix(0.82, 1.0, born), A = position.y + uRot - (1.0 - born) * 0.5;
    vec4 mv = modelViewMatrix * vec4(cos(A) * R, position.z, sin(A) * R, 1.0);
    vC = aCol * born;
    gl_PointSize = clamp(aSize * 1.1 * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.5), 1.0, mix(9.0, 4.0, uNear));
    vC *= 1.0 + uNear * 2.0;
    gl_Position = projectionMatrix * mv;
  }`;
const STAR_FRAG = `
  precision highp float;
  varying vec3 vC;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vC * pow(max(0.0, 1.0 - d), 1.6), 1.0);
  }`;

const SHOW_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uT, uAspect;
  uniform vec2 uStar;
  uniform sampler2D uVol, uNoise;
  void main() {
    vec2 q = (vUv - uStar) * vec2(uAspect, 1.0);
    float r = length(q);
    vec3 col = texture2D(uVol, vUv).rgb;
    vec3 spill = vec3(0.0);
    float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(41.3, 289.1))) * 43758.5) * 6.2832;
    for (int i = 0; i < 24; i++) {
      float a = float(i) * 2.39996 + jitter;
      float far_ = 0.003 + 0.0021 * float(i);
      spill += max(texture2D(uVol, vUv + vec2(cos(a) / uAspect, sin(a)) * far_).rgb - 0.35, 0.0);
    }
    float since = uT - MERGE_AT;
    col += spill / 24.0 * smoothstep(6.0, 10.0, uT) * (0.4 + 0.5 * exp(-since * since * 1.5));
    float m = max(max(col.r, col.g), col.b);
    float to = mix(min(m, 1.0), 1.0 - exp(-m * 1.3), smoothstep(6.0, 10.0, uT));
    col *= to / max(m, 1e-4);
    col = mix(col, vec3(to), smoothstep(0.9, 1.0, to) * 0.7 * smoothstep(6.0, 10.0, uT));
    col *= mix(0.45, 1.0, smoothstep(0.1, 0.3, vUv.y)); // (darker behind the text)
    col += (texture2D(uNoise, gl_FragCoord.xy / 256.0).a - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
  }`;

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// sound, made here: one soft sheet of sound that goes with the picture. A warm chord for the first stars, a deeper one that swells as they are
// drawn together, a broad low rush that grows as the two galaxies come close, and a bright quiet chord once it has become one. No bells, no bang.
function makeSound() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ac = new AC();
  const master = ac.createGain();
  master.gain.value = 0.8;
  master.connect(ac.destination);
  const start = ac.currentTime;
  // a large room: the sound rings on in it
  const echo = ac.createBuffer(2, Math.floor(ac.sampleRate * 3.2), ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = echo.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  }
  const room = ac.createConvolver();
  room.buffer = echo;
  const wet = ac.createGain();
  wet.gain.value = 0.5;
  room.connect(wet).connect(master);
  const soft = ac.createGain();
  soft.connect(master);
  soft.connect(room);
  // a chord whose loudness goes through the given moments [second, loudness]; every note twice, a little apart, so that it lives
  const chord = (notes, curve, type = "sine") => {
    const swell = ac.createGain();
    swell.gain.setValueAtTime(0, start);
    for (const [at, level] of curve) swell.gain.linearRampToValueAtTime(level, start + at + (at > 1 ? LEAD : 0));
    swell.connect(soft);
    const end = curve[curve.length - 1][0];
    notes.forEach((f, i) => {
      for (const apart of [-4, 4]) {
        const o = ac.createOscillator();
        o.type = type;
        o.frequency.value = f;
        o.detune.value = apart + i;
        const g = ac.createGain();
        g.gain.value = 0.5 / (1 + i * 0.35);
        o.connect(g).connect(swell);
        o.start(start);
        o.stop(start + end + LEAD + 0.1);
      }
    });
  };
  chord([130.8, 196, 261.6, 329.6], [[0.3, 0], [3.5, 0.11], [6, 0.09], [11, 0]]); // the first stars
  chord([65.4, 98, 146.8, 220], [[3.5, 0], [10, 0.2], [14, 0.14], [18, 0]], "triangle"); // drawn together
  chord([130.8, 196, 261.6, 329.6, 392, 587.3], [[14, 0], [19.5, 0.12], [28, 0.09], [40, 0]]); // one galaxy
  // the rush of the meeting: deep noise, led by how near the two are (see follow)
  const buffer = ac.createBuffer(1, ac.sampleRate * 6, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0, last = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  for (let i = 0; i < 4000; i++) data[data.length - 4000 + i] *= 1 - i / 4000; // (the loop without a click)
  const src = ac.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const low = ac.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 90;
  const rush = ac.createGain();
  rush.gain.value = 0;
  src.connect(low).connect(rush).connect(soft);
  src.start();
  const deep = ac.createOscillator();
  deep.frequency.value = 43;
  const depth = ac.createGain();
  depth.gain.value = 0;
  deep.connect(depth).connect(soft);
  deep.start();
  const follow = (near) => {
    const now = ac.currentTime;
    rush.gain.setTargetAtTime(0.9 * near * near, now, 0.35);
    low.frequency.setTargetAtTime(90 + 620 * near, now, 0.35);
    depth.gain.setTargetAtTime(0.22 * near, now, 0.35);
  };
  return { ac, master, follow };
}

// every star of the scene: its place on its first disk and its place in the finished spiral
function makeStars(rnd, gauss, count, phone) {
  const bag = { position: new Float32Array(count * 3), aSize: new Float32Array(count), aSeed: new Float32Array(count), aCol: new Float32Array(count * 3), aOwn: new Float32Array(count * 3), aEnd: new Float32Array(count * 3), aGold: new Float32Array(count) };
  const own = new Uint8Array(count);
  const start = new Float32Array(count * 3); // place on its own disk: how far out, at what angle, how high
  for (let i = 0; i < count; i++) {
    const o = i % 4 === 3 ? 1 : 0; // a quarter belong to the small one
    const bulge = rnd() < 0.2;
    let R, th, y, col;
    if (bulge) {
      R = Math.abs(gauss()) * 0.11 + 0.005;
      th = rnd() * 6.2832;
      y = gauss() * 0.06 * Math.exp(-R * 6);
      col = [1, 0.93, 0.9];
    } else {
      R = Math.min(1.35, 0.08 - Math.log(1 - rnd() * 0.97) * 0.36);
      const inArm = rnd() < 0.72;
      th = -K * Math.log(R) + (rnd() < 0.5 ? 0 : Math.PI) + (inArm ? gauss() * 0.24 : rnd() * 6.2832);
      y = gauss() * 0.018;
      const pick = rnd();
      col = !inArm ? [0.55, 0.62, 0.9] : pick < 0.06 ? [1, 0.45, 0.85] : pick < 0.3 ? [0.92, 0.96, 1] : [0.35, 0.62, 1];
    }
    const big = rnd() < 0.012;
    const light = (big ? 1.0 : 0.16 + rnd() * rnd() * 0.45) * (phone ? 1.25 : 0.85);
    // on its first disk: more inside, two arms; blue-white the large one, warm white the small one, golden in the middle
    const r = rnd() < 0.2 ? rnd() * 0.2 + 0.01 : 0.12 + rnd() ** 0.8 * 0.88;
    const arm = (rnd() < 0.5 ? 0 : Math.PI) - 2.6 * Math.log(r + 0.03) + SIM_FROM * 0.3 + (rnd() - 0.5) * 0.8;
    const inner = Math.exp(-r / 0.22);
    const tone = o ? [1, 0.8, 0.6] : [0.5, 0.68, 1];
    own[i] = bag.aGold[i] = o;
    start.set([r * (o ? 0.46 : 0.9), rnd() < 0.72 ? arm : rnd() * 6.2832, gauss() * 0.02 * (o ? 0.5 : 1)], i * 3);
    bag.aOwn.set(tone.map((c, n) => (c * (1 - inner) + [1, 0.9, 0.75][n] * inner) * light * 1.35), i * 3);
    bag.aSize[i] = big ? 0.022 : 0.006 + rnd() * 0.008;
    bag.aSeed[i] = rnd();
    bag.aCol.set(col.map((c) => c * light), i * 3);
    bag.aEnd.set([R, th, y], i * 3);
  }
  return { bag, own, start };
}
// the fine stars far out
function makeOuter(rnd, gauss, phone) {
  const many = phone ? 5000 : 10000;
  const far_ = { position: new Float32Array(many * 3), aSize: new Float32Array(many), aSeed: new Float32Array(many), aCol: new Float32Array(many * 3) };
  for (let i = 0; i < many; i++) {
    const R = 0.62 + rnd() ** 1.3 * 0.82, th = -K * Math.log(R) + (i % 2 ? Math.PI : 0) + gauss() * 0.3;
    const pick = rnd(), col = pick < 0.5 ? [0.45, 0.62, 1] : pick < 0.82 ? [0.68, 0.45, 1] : [0.92, 0.95, 1];
    const light = (rnd() < 0.012 ? 0.9 : 0.14 + rnd() * rnd() * 0.42) * (phone ? 1.2 : 0.85) * (1 - 0.6 * smooth(R, 1.05, 1.45));
    far_.position.set([R, th, gauss() * 0.022], i * 3);
    far_.aSize[i] = 0.006 + rnd() * 0.008;
    far_.aSeed[i] = rnd();
    far_.aCol.set(col.map((c) => c * light), i * 3);
  }
  return { many, far_ };
}

// The last picture of this scene, still alive, for the scene that follows (sunscene.js): the same gas, the same places of the stars.
export const END_T = 22.6;
export function galaxyEnd(renderer, phone) {
  const near_ = { value: 0 };
  let seed = 11;
  const data = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < data.length; i++) data[i] = (seed = (seed * 16807) % 2147483647) % 256;
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) data[(y * 256 + x) * 4 + 1] = data[(((y - 17) & 255) * 256 + ((x - 37) & 255)) * 4];
  const noiseTex = new THREE.DataTexture(data, 256, 256);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.magFilter = noiseTex.minFilter = THREE.LinearFilter;
  noiseTex.needsUpdate = true;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 0.75;
  const fix = (x) => x.replace(/MERGE_AT/g, MERGE.toFixed(2)).replace(/SLOW_AT/g, SLOW.toFixed(2)).replace(/FOLD_ROT/g, ((FOLD - 16) * 0.09).toFixed(4)).replace(/K_ARMS/g, K.toFixed(2));
  const count = phone ? 26000 : 55000;
  const { bag } = makeStars(rnd, gauss, count, phone);
  for (let i = 0; i < count; i++) bag.position[i * 3] = 0.01; // (where it came from no longer matters; only never exactly the middle)
  const { many, far_ } = makeOuter(rnd, gauss, phone);
  const geoOf = (from, n) => {
    const g = new THREE.BufferGeometry();
    for (const [name, arr] of Object.entries(from)) g.setAttribute(name, new THREE.BufferAttribute(arr, arr.length / n));
    return g;
  };
  const starGeo = geoOf(bag, count), outerGeo = geoOf(far_, many);
  const T = { value: END_T }, rot = { value: 0 }, H = { value: 800 };
  const add = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
  const starMat = new THREE.ShaderMaterial({ vertexShader: fix(STAR_VERT), fragmentShader: STAR_FRAG, uniforms: { uT: T, uRot: rot, uH: H, uDim: { value: 1 }, uGas: { value: 0 }, uNear: near_ }, ...add });
  const outerMat = new THREE.ShaderMaterial({ vertexShader: OUTER_VERT, fragmentShader: STAR_FRAG, uniforms: { uT: T, uRot: rot, uH: H, uNear: near_ }, ...add });
  const sky = new THREE.Scene();
  for (const [g, m] of [[starGeo, starMat], [outerGeo, outerMat]]) {
    const points = new THREE.Points(g, m);
    points.frustumCulled = false;
    sky.add(points);
  }
  const vec = () => ({ value: new THREE.Vector3() });
  const uStar = { value: new THREE.Vector2(0.5, 0.57) };
  const volMat = new THREE.ShaderMaterial({ defines: { STEPS: phone ? 56 : 80 }, vertexShader: QUAD_VERT, fragmentShader: fix(VOLUME_FRAG), uniforms: { uT: T, uRot: rot, uEye: vec(), uRight: vec(), uUp: vec(), uFwd: vec(), uB: vec(), uStar, uLens: { value: new THREE.Vector2() }, uNoise: { value: noiseTex } }, depthTest: false, depthWrite: false });
  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const showMat = new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: fix(SHOW_FRAG).replace("uniform float uT, uAspect;", "uniform float uT, uAspect, uDim, uNear;").replace("gl_FragColor = vec4(col, 1.0);", "gl_FragColor = vec4(col * uDim * (1.0 - 0.55 * uNear), 1.0);") /* (near by, the soft gas would be nothing but smears) */, uniforms: { uT: T, uAspect: { value: 1 }, uDim: { value: 1 }, uNear: near_, uStar, uVol: { value: target.texture }, uNoise: { value: noiseTex } }, depthTest: false, depthWrite: false });
  const geo = new THREE.PlaneGeometry(2, 2);
  const quad = new THREE.Mesh(geo, volMat);
  quad.frustumCulled = false;
  const paint = new THREE.Scene();
  paint.add(quad);
  const flat = new THREE.Camera();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.005, 80);
  // where "we" are, when the spiral has turned by so much
  const home = (age, out, R = 0.66) => { // (another R: a point further along the same arm)
    const A = -K * Math.log(R) + (END_T + age - 16) * 0.09;
    return out.set(Math.cos(A) * R, 0, Math.sin(A) * R);
  };
  // eye: where the viewer is; look: what is in the middle of the picture; dim: how bright all of it is
  const draw = ({ age, eye, look, up, fine, dim, near = 0 }) => {
    near_.value = near;
    const w = Math.round(innerWidth * fine), h = Math.round(innerHeight * fine);
    if (target.width !== w || target.height !== h) target.setSize(w, h);
    rot.value = (END_T + age - 16) * 0.09;
    T.value = END_T + age * 0.3;
    camera.aspect = innerWidth / innerHeight;
    camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.07, innerWidth, innerHeight);
    camera.position.copy(eye);
    camera.up.copy(up);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    const u = volMat.uniforms, e = camera.matrixWorld.elements;
    u.uEye.value.copy(eye);
    u.uRight.value.set(e[0], e[1], e[2]);
    u.uUp.value.set(e[4], e[5], e[6]);
    u.uFwd.value.set(-e[8], -e[9], -e[10]);
    const half = Math.tan(THREE.MathUtils.degToRad(20));
    u.uLens.value.set(half * camera.aspect, half);
    showMat.uniforms.uAspect.value = camera.aspect;
    showMat.uniforms.uDim.value = dim;
    quad.material = volMat;
    renderer.setRenderTarget(target);
    renderer.render(paint, flat);
    H.value = target.height;
    renderer.render(sky, camera);
    quad.material = showMat;
    renderer.setRenderTarget(null);
    renderer.render(paint, flat);
  };
  return { draw, home, camera, dispose: () => [geo, volMat, showMat, noiseTex, target, starGeo, starMat, outerGeo, outerMat].forEach((x) => x.dispose()) };
}

let playing = false;
// onNext: the visitor goes on; onMore: to the lesson; a skip closes the scene and nothing else happens
export function playGalaxyScene({ lang, onNext, onMore }) {
  if (playing) return;
  playing = true;
  const tx = TEXT[lang] ?? TEXT.en;
  const style = el("style");
  style.textContent = CSS + `.st-scene .gx-here{position:absolute;left:0;top:0;display:flex;align-items:center;gap:8px;font-size:13px;white-space:nowrap;text-shadow:0 0 8px #000,0 0 8px #000;pointer-events:none;opacity:0;transition:opacity .8s}
.st-scene .gx-here.st-on{opacity:1}
.st-scene .gx-here::before{content:"";width:8px;height:8px;margin-left:-6px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 8px #9cf}`;
  const root = el("div", "st-scene");
  const canvas = el("canvas");
  canvas.setAttribute("aria-hidden", "true");
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  } catch {
    playing = false;
    return onMore?.(); // no WebGL: the lesson instead
  }
  const phone = Math.min(innerWidth, innerHeight) < 700;
  renderer.setPixelRatio(Math.min(phone ? 1.5 : 1.7, devicePixelRatio || 1));
  renderer.autoClear = false;
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const data = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < data.length; i++) data[i] = Math.floor(rnd() * 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) data[(y * 256 + x) * 4 + 1] = data[(((y - 17) & 255) * 256 + ((x - 37) & 255)) * 4];
  const noiseTex = new THREE.DataTexture(data, 256, 256);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.magFilter = noiseTex.minFilter = THREE.LinearFilter;
  noiseTex.needsUpdate = true;

  // the stars
  const count = phone ? 26000 : 55000;
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 0.75;
  const { bag, own, start } = makeStars(rnd, gauss, count, phone);

  // gravity, as in the film of the Milky Way and Andromeda: every star is pulled round the middle of its own galaxy and stretched by the other
  // one (the difference between its pull on the star and on the middle). Test particles and drawn paths of the middles, not a simulation.
  const rel = new Float32Array(count * 3), vel = new Float32Array(count * 3);
  const tilt = [new THREE.Euler(0, 0, 0.15), new THREE.Euler(0.9, 0, 0.6)];
  const MASS = [1, 0.45], SOFT = [0.04, 0.0144];
  const v3 = new THREE.Vector3(), core = new THREE.Vector3();
  let sim = 0;
  const reset = () => {
    for (let i = 0; i < count; i++) {
      const o = own[i], r = start[i * 3], a = start[i * 3 + 1];
      v3.set(Math.cos(a) * r, start[i * 3 + 2], Math.sin(a) * r).applyEuler(tilt[o]);
      rel.set([v3.x, v3.y, v3.z], i * 3);
      const speed = Math.sqrt((MASS[o] * r * r) / (r * r + SOFT[o]) ** 1.5);
      v3.set(-Math.sin(a) * speed, 0, Math.cos(a) * speed).applyEuler(tilt[o]);
      vel.set([v3.x, v3.y, v3.z], i * 3);
    }
    sim = SIM_FROM;
  };
  const DT = 1 / 60;
  const advance = (to) => {
    for (; sim + DT <= to; sim += DT) {
      pathAt(sim + DT / 2, core); // where the small one is, seen from the large one
      // the other one, as seen from the middle of each; the two become one at the end
      for (let i = 0, j = 0; i < count; i++, j += 3) {
        const o = own[i], other = 1 - o, sign = o ? -1 : 1;
        const x = rel[j], y = rel[j + 1], z = rel[j + 2];
        const d2 = x * x + y * y + z * z + SOFT[o];
        const f = MASS[o] / (d2 * Math.sqrt(d2));
        const cx = core.x * sign, cy = core.y * sign, cz = core.z * sign;
        const dx = cx - x, dy = cy - y, dz = cz - z;
        const e2 = dx * dx + dy * dy + dz * dz + 0.06, g = MASS[other] / (e2 * Math.sqrt(e2));
        const c2 = cx * cx + cy * cy + cz * cz + 0.06, h = MASS[other] / (c2 * Math.sqrt(c2));
        vel[j] += (-x * f + dx * g - cx * h) * DT;
        vel[j + 1] += (-y * f + dy * g - cy * h) * DT;
        vel[j + 2] += (-z * f + dz * g - cz * h) * DT;
        rel[j] += vel[j] * DT;
        rel[j + 1] += vel[j + 1] * DT;
        rel[j + 2] += vel[j + 2] * DT;
      }
    }
  };
  const place = () => {
    pathAt(sim, core);
    const at = bag.position;
    for (let i = 0, j = 0; i < count; i++, j += 3) {
      const o = own[i];
      at[j] = rel[j] + (o ? core.x : 0);
      at[j + 1] = rel[j + 1] + (o ? core.y : 0);
      at[j + 2] = rel[j + 2] + (o ? core.z : 0);
    }
    starGeo.attributes.position.needsUpdate = true;
  };
  // the numbers of the stars in the order of a distance: sorted into narrow steps, which is quick (no stutter in the middle of the scene)
  const byDistance = (of) => {
    const STEP = 1500, FAR = 6;
    const step = new Uint16Array(count), at = new Int32Array(STEP * FAR + 1), order = new Int32Array(count);
    for (let i = 0; i < count; i++) at[(step[i] = Math.min(STEP * FAR - 1, Math.floor(of(i) * STEP))) + 1]++;
    for (let n = 1; n < at.length; n++) at[n] += at[n - 1];
    for (let i = 0; i < count; i++) order[at[step[i]]++] = i;
    return order;
  };
  let folded = false;
  const fold = () => {
    const far = new Float32Array(count);
    for (let i = 0; i < count; i++) far[i] = Math.hypot(bag.position[i * 3], bag.position[i * 3 + 2]);
    const stars = byDistance((i) => far[i]);
    const places = byDistance((i) => bag.aEnd[i * 3]);
    const end = bag.aEnd.slice(), col = bag.aCol.slice(), turned = (FOLD - 16) * 0.09;
    // which of the two arms: the nearer one where it can be, but each arm gets exactly half of the stars that stay outside (the golden ones go
    // to the middle), or one loop of the spiral would be left empty
    const want = new Float32Array(count), group = [];
    const share = () => {
      group.sort((a, b) => want[b] - want[a]);
      group.forEach((i, n) => {
        const R = bag.aEnd[i * 3], arm = n < group.length / 2 ? 1 : -1;
        if (Math.cos(bag.aEnd[i * 3 + 1] + K * Math.log(R)) * arm < 0) bag.aEnd[i * 3 + 1] += Math.PI;
      });
      group.length = 0;
    };
    for (let n = 0; n < count; n++) {
      const i = stars[n], from = places[n];
      const R = end[from * 3], th = end[from * 3 + 1];
      const x = bag.position[i * 3], z = bag.position[i * 3 + 2];
      const now = Math.atan2(z, x) + 3.2 / (Math.hypot(x, z) + 0.45); // (where its turning will have carried it)
      want[i] = Math.cos(turned - K * Math.log(R) - now); // (how much nearer the one arm is than the other)
      bag.aEnd.set([R, th, end[from * 3 + 2]], i * 3);
      bag.aCol.set(col.subarray(from * 3, from * 3 + 3), i * 3);
      if (!own[i]) group.push(i);
      if (group.length === 120) share();
    }
    share();
    starGeo.attributes.aEnd.needsUpdate = true;
    starGeo.attributes.aCol.needsUpdate = true;
    folded = true;
  };
  const gravity = (t) => {
    const clock = gravityClock(t);
    if (!folded && clock >= FOLD - 0.001) {
      if (sim > FOLD) reset();
      advance(FOLD);
      place();
      fold();
    }
    const to = Math.min(FOLD, Math.max(SIM_FROM, clock));
    if (to < sim - DT) reset();
    const before = sim;
    advance(to);
    if (sim !== before || to === SIM_FROM) place();
  };
  const starGeo = new THREE.BufferGeometry();
  for (const [name, arr] of Object.entries(bag)) starGeo.setAttribute(name, new THREE.BufferAttribute(arr, arr.length / count));
  reset();
  place();
  const gasGeo = new THREE.BufferGeometry(); // every thirtieth star also as a cloud, in the same place
  for (const name of Object.keys(bag)) gasGeo.setAttribute(name, starGeo.getAttribute(name));
  gasGeo.setIndex(Array.from({ length: Math.floor(count / 30) }, (_, i) => i * 30 + (i % 4)));

  const vec = () => ({ value: new THREE.Vector3() });
  const small = vec();
  const T = { value: 0 }, rot = { value: 0 }, H = { value: 800 };
  const centreOfStar = { value: new THREE.Vector2(0.5, 0.57) };
  const fix = (src) => src.replace(/MERGE_AT/g, MERGE.toFixed(2)).replace(/K_ARMS/g, K.toFixed(2)).replace(/SLOW_AT/g, SLOW.toFixed(2)).replace(/FOLD_ROT/g, ((FOLD - 16) * 0.09).toFixed(3));
  const volMat = new THREE.ShaderMaterial({ defines: { STEPS: phone ? 56 : 80 }, vertexShader: QUAD_VERT, fragmentShader: fix(VOLUME_FRAG), uniforms: { uT: T, uRot: rot, uEye: vec(), uRight: vec(), uUp: vec(), uFwd: vec(), uB: small, uStar: centreOfStar, uLens: { value: new THREE.Vector2() }, uNoise: { value: noiseTex } }, depthTest: false, depthWrite: false });
  const starMat = new THREE.ShaderMaterial({ vertexShader: fix(STAR_VERT), fragmentShader: STAR_FRAG, uniforms: { uT: T, uRot: rot, uH: H, uDim: { value: 1 }, uGas: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  // the fine outer stars
  const { many, far_ } = makeOuter(rnd, gauss, phone);
  const outerGeo = new THREE.BufferGeometry();
  for (const [name, arr] of Object.entries(far_)) outerGeo.setAttribute(name, new THREE.BufferAttribute(arr, arr.length / many));
  const outerMat = new THREE.ShaderMaterial({ vertexShader: OUTER_VERT, fragmentShader: STAR_FRAG, uniforms: { uT: T, uRot: rot, uH: H }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const outer = new THREE.Points(outerGeo, outerMat);
  outer.frustumCulled = false;
  const gasMat = starMat.clone();
  Object.assign(gasMat.uniforms, { uT: T, uRot: rot, uH: H });
  gasMat.uniforms.uGas.value = 1;
  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const showMat = new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: fix(SHOW_FRAG), uniforms: { uT: T, uAspect: { value: 1 }, uStar: centreOfStar, uVol: { value: target.texture }, uNoise: { value: noiseTex } }, depthTest: false, depthWrite: false });
  const geo = new THREE.PlaneGeometry(2, 2);
  const quad = new THREE.Mesh(geo, volMat);
  quad.frustumCulled = false;
  const paint = new THREE.Scene();
  paint.add(quad);
  const flat = new THREE.Camera();
  const points = new THREE.Points(starGeo, starMat);
  points.frustumCulled = false;
  const sky = new THREE.Scene();
  sky.add(points);
  sky.add(outer);
  const gas = new THREE.Points(gasGeo, gasMat);
  gas.frustumCulled = false;
  sky.add(gas);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  let fine = phone ? 1.1 : 1.1; // how many points of the picture for one of the screen's (CSS) points; lowered if the device is slow

  const soundBtn = el("button", "st-top", tx.sound);
  soundBtn.type = "button";
  soundBtn.style.left = "12px";
  const skip = el("button", "st-top", tx.skip);
  skip.type = "button";
  skip.style.right = "12px";
  const timeEl = el("div", "bb-time", tx.times[0]);
  const note = el("div", "st-note", tx.note);
  const here = el("div", "gx-here", tx.here);
  const endBox = el("div", "st-end");
  const next = el("button", "st-next", tx.next);
  next.type = "button";
  const more = el("button", "st-more", tx.more);
  more.type = "button";
  const again = el("button", "st-again", "↻");
  again.type = "button";
  again.title = tx.again;
  again.setAttribute("aria-label", tx.again);
  const row = el("div", "st-row"); // (the two quiet ones share a line)
  row.append(again, more);
  endBox.append(next, row);
  const title = createTitle(lang, { words: tx.words, styles: [3, 3, 3, 3] });
  root.append(canvas, title.canvas, here, timeEl, note, endBox, soundBtn, skip);
  document.head.append(style);
  document.body.append(root);

  const resize = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    showMat.uniforms.uAspect.value = w / h;
    target.setSize(Math.round(w * fine), Math.round(h * fine));
    camera.aspect = w / h;
    camera.setViewOffset(w, h, 0, h * 0.07, w, h); // (the middle where the volume has it)
    camera.updateProjectionMatrix();
    title.resize();
  };
  resize();
  addEventListener("resize", resize);

  // the film's last picture, laid out as the camera sees the scene at its start
  const aspect0 = innerWidth / innerHeight;
  const far0 = 1.2 * Math.max(3.8, 0.94 / (Math.tan(THREE.MathUtils.degToRad(20)) * Math.min(1, aspect0)));
  const fwd0 = new THREE.Vector3(Math.sin(0.3) * Math.cos(0.34), Math.sin(0.34), Math.cos(0.3) * Math.cos(0.34)).negate();
  const right0 = new THREE.Vector3().crossVectors(fwd0, new THREE.Vector3(0, 1, 0)).normalize();
  const up0 = new THREE.Vector3().crossVectors(right0, fwd0);
  const roll0 = aspect0 < 1 ? -0.55 : -0.15;
  right0.applyAxisAngle(fwd0, roll0);
  up0.applyAxisAngle(fwd0, roll0);
  const clouds = buildClouds({ phone, T, H, B: small, small: pathAt(7, new THREE.Vector3()), right: right0, up: up0, fwd: fwd0, far: far0 });
  sky.add(clouds.group);
  const lastStar = endStar(renderer, phone);

  let sound = makeSound(); // (the scene is opened by a tap, so the sound may start)
  sound?.ac.resume?.().catch(() => {});
  let muted = false;
  soundBtn.addEventListener("click", () => {
    muted = !muted;
    if (sound) sound.master.gain.value = muted ? 0 : 0.8;
    soundBtn.textContent = muted ? tx.soundOn : tx.sound;
  });

  // a finger (or the mouse) turns the scene at any moment; let go, and it swings on a little
  const look = { yaw: 0, pitch: 0, vy: 0, vp: 0, id: null, x: 0, y: 0, at: 0 };
  const turn = (dy, dp) => {
    look.yaw -= dy; // (the picture follows the hand: drag to the right, and what is in front goes right)
    look.pitch = Math.max(-1.4, Math.min(0.6, look.pitch + dp)); // (never over the pole)
  };
  root.style.touchAction = "none";
  root.style.cursor = "grab";
  root.addEventListener("pointerdown", (e) => {
    if (look.id !== null || e.target.closest("button")) return;
    Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, vy: 0, vp: 0 });
    root.setPointerCapture?.(e.pointerId);
  });
  root.addEventListener("pointermove", (e) => {
    if (e.pointerId !== look.id) return;
    const dy = (e.clientX - look.x) * 0.006, dp = (e.clientY - look.y) * 0.005;
    const span = Math.max(0.008, (e.timeStamp - look.at) / 1000);
    turn(dy, dp);
    Object.assign(look, { x: e.clientX, y: e.clientY, at: e.timeStamp, vy: Math.max(-5, Math.min(5, dy / span)), vp: Math.max(-4, Math.min(4, dp / span)) });
  });
  const letGo = (e) => {
    if (e.pointerId !== look.id) return;
    look.id = null;
    if (e.timeStamp - look.at > 90) look.vy = look.vp = 0; // (held still before letting go)
  };
  root.addEventListener("pointerup", letGo);
  root.addEventListener("pointercancel", letGo);

  let t = 0, age = 0; // age: seconds since the start; the scene's own clock t begins after LEAD
  let last = performance.now();
  let raf = 0;
  let slow = 1 / 60, changed = performance.now() + 1500;
  let ended = false;
  const dev = new URLSearchParams(location.search).has("dev");
  const api = { hold: false, seek: (x) => ((age = x + LEAD), (t = Math.max(0, x))) };
  if (dev) window.__galaxy = api;
  const b = new THREE.Vector3(), mine = new THREE.Vector3();
  const move = () => {
    pathAt(t, b);
    small.value.copy(b);
  };
  const draw = () => {
    T.value = t;
    move();
    gravity(t);
    // how near the two are: it leads the rush of the sound
    sound?.follow(smooth(t, 8.5, 12) * (1 - smooth(t, 13, 17)) * Math.max(0.25, 1 - small.value.length() / 1.6));
    rot.value = (t - 16) * 0.09;
    const tall = innerWidth < innerHeight;
    const aspect = innerWidth / innerHeight;
    const half = Math.tan(THREE.MathUtils.degToRad(20));
    const fit = Math.max(3.8, 0.94 / (half * Math.min(1, aspect))); // (the whole disk within the screen, aslant on a phone)
    const far = fit * (1.2 - 0.36 * smooth(t, 6.0, 11.8) + 0.36 * smooth(t, 10.8, 16.4) - 0.2 * smooth(t, 14.5, 21.5));
    const tilt = 0.34 + 0.5 * smooth(t, 11.5, 21) + look.pitch;
    const round = 0.3 + t * 0.035 + look.yaw;
    const u = volMat.uniforms;
    u.uEye.value.set(Math.sin(round) * Math.cos(tilt) * far, Math.sin(tilt) * far, Math.cos(round) * Math.cos(tilt) * far);
    u.uFwd.value.copy(u.uEye.value).negate().normalize();
    u.uRight.value.crossVectors(u.uFwd.value, new THREE.Vector3(0, 1, 0)).normalize();
    u.uUp.value.crossVectors(u.uRight.value, u.uFwd.value);
    const roll = tall ? -0.55 : -0.15; // (aslant: a phone's screen has more room that way)
    u.uRight.value.applyAxisAngle(u.uFwd.value, roll);
    u.uUp.value.applyAxisAngle(u.uFwd.value, roll);
    u.uLens.value.set(half * aspect, half);
    camera.position.copy(u.uEye.value);
    camera.up.copy(u.uUp.value);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const fade = 1 - smooth(t, 1.1, 2.6); // (of the star at the start: while it is whole, nothing of the galaxy is drawn under it)
    if (fade < 1) {
      quad.material = volMat;
      renderer.setRenderTarget(target);
      renderer.render(paint, flat);
      H.value = target.height;
      clouds.group.visible = t < 11.7;
      // the view draws back from the one star: the clouds come out of the dark and grow small
      const zoom = 1 + 2.2 * (1 - smooth(t, 0, 3.6));
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
      clouds.show(smooth(t, 0.4, 2.8), zoom);
      renderer.render(sky, camera);
      quad.material = showMat;
      renderer.setRenderTarget(null);
      renderer.render(paint, flat);
    }
    renderer.setRenderTarget(null);
    // over it, at the start, the very star that "Sterne" ends with; the view draws back from it and it fades away
    if (fade > 0) lastStar.draw({ age, away: 1.6 * Math.min(1, Math.max(0, (age - STAND) / 4)) ** 2, fade, fine, yaw: look.yaw, pitch: look.pitch });
    // our place: on an arm, a little more than halfway out
    const R = 0.66, A = -K * Math.log(R) + rot.value;
    mine.set(Math.cos(A) * R, 0, Math.sin(A) * R).project(camera);
    here.style.transform = `translate(${((mine.x + 1) / 2) * innerWidth}px, ${((1 - mine.y) / 2) * innerHeight - 8}px)`;
    here.classList.toggle("st-on", t >= 20.2);
    const k = WORD_AT.findIndex(([a, z]) => t >= a && t < z);
    // (the word just fades: its beginning and end are put far off, so that it is never made of sparks)
    title.canvas.style.opacity = k >= 0 ? Math.max(0, Math.min(1, (t - WORD_AT[k][0]) / 0.7, (WORD_AT[k][1] - t) / 0.9)) : 0;
    title.draw(t, k, k >= 0 ? WORD_AT[k][0] - 100 : 0, k >= 0 ? WORD_AT[k][1] + 1000 : 0);
    const time = tx.times[t < 5.2 ? 0 : t < 10.4 ? 1 : t < MERGE + 1.4 ? 2 : 3];
    if (timeEl.textContent !== time) timeEl.textContent = time;
    endBox.classList.toggle("st-on", t >= END_AT);
    skip.style.display = t >= END_AT ? "none" : "";
  };
  const frame = (now) => {
    if (ended) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (!api.hold) age += dt;
    t = Math.max(0, age - LEAD);
    if (look.id === null) {
      turn(look.vy * dt, look.vp * dt);
      const fade = Math.exp(-dt * 1.8);
      look.vy *= fade;
      look.vp *= fade;
    }
    // too slow for this device: a smaller picture
    slow = slow * 0.95 + dt * 0.05;
    if (slow > 1 / 36 && fine > 0.5 && now - changed > 1200) {
      fine *= 0.82;
      changed = now;
      resize();
    }
    draw();
  };
  // the two large programs are made beside the picture first: made at the first draw they freeze the page for seconds
  const ready = () => {
    if (ended) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  quad.material = volMat;
  renderer.setRenderTarget(target);
  const made = renderer.compileAsync(paint, flat);
  quad.material = showMat;
  renderer.setRenderTarget(null);
  Promise.all([made, renderer.compileAsync(paint, flat)]).then(ready, ready);

  const end = (then) => {
    if (ended) return;
    ended = true;
    playing = false;
    cancelAnimationFrame(raf);
    removeEventListener("resize", resize);
    document.removeEventListener("keydown", onKey);
    root.classList.add("st-out");
    if (sound) sound.master.gain.setTargetAtTime(0, sound.ac.currentTime, 0.25);
    then?.();
    setTimeout(() => {
      for (const x of [geo, volMat, showMat, noiseTex, target, starGeo, starMat, gasGeo, gasMat, outerGeo, outerMat]) x.dispose();
      clouds.dispose();
      lastStar.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      title.canvas.width = title.canvas.height = 1;
      sound?.ac.close().catch(() => {});
      root.remove();
      style.remove();
    }, 950);
  };
  const onKey = (e) => e.key === "Escape" && end();
  document.addEventListener("keydown", onKey);
  again.addEventListener("click", () => {
    // from the start, in place: the picture follows the clock, the sound is made anew
    t = age = 0;
    Object.assign(look, { yaw: 0, pitch: 0, vy: 0, vp: 0 });
    sound?.ac.close().catch(() => {});
    sound = makeSound();
    if (sound && muted) sound.master.gain.value = 0;
  });
  skip.addEventListener("click", () => end());
  next.addEventListener("click", () => end(onNext));
  more.addEventListener("click", () => end(onMore));
}
