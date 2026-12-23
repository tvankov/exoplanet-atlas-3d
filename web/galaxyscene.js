// The scene of the station "Galaxien" (Entwurf B), in the manner of "Sterne": one and the same stars and gas all the way through.
// Small clusters of the first stars light up in smoke, gravity gathers them into a large and a small galaxy, the large one swallows the small one,
// and what comes out of it winds itself into a spiral with dust lanes. The stars are points that only ever move; the gas is a volume round them.
// An artist's picture, much sped up and simplified. Times: first stars some 200 million years after the Big Bang (NASA); the Milky Way took in a
// smaller galaxy (Gaia-Enceladus) about 10 billion years ago (ESA). Two equals would rather end as an elliptical galaxy, so one is small here.
import * as THREE from "three";
import { createTitle } from "./bigbangtitle.js";
import { CSS } from "./starscene.js";

const TEXT = {
  de: {
    words: [["STERNE"], ["SCHWERKRAFT"], ["ZUSAMMENSTOSS"], ["GALAXIE"]],
    times: ["Etwa 200 Millionen Jahre nach dem Urknall", "Nach etwa 1 Milliarde Jahren", "Nach etwa 4 Milliarden Jahren", "Heute: nach 13,8 Milliarden Jahren"],
    note: "Eine Darstellung, kein Foto, stark beschleunigt und vereinfacht (NASA, ESA).",
    here: "Hier sind wir",
    skip: "Überspringen ›",
    next: "Weiter ›",
    more: "Mehr erfahren",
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
    sound: "Sound off",
    soundOn: "Sound on",
  },
};
const WORD_AT = [
  [0.8, 5.0],
  [5.4, 10.0],
  [10.6, 15.4],
  [19.2, 23.0], // the last word comes when it has grown quiet
];
const MERGE = 15.1; // the small one goes into the middle of the large one
const END_AT = 22.6;
const K = 2.6; // how tightly the arms are wound

const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);

// the way of the small galaxy: it comes near, dives through, swings out, falls back
const PATH = [
  [0, 2.3, 0.75, -0.8],
  [5, 1.5, 0.75, -0.6],
  [8, 1.0, 0.85, -0.2],
  [10.4, 0.62, 0.62, 0.2],
  [11.9, 0.26, 0.12, 0.24],
  [13.1, -0.66, -0.34, -0.1],
  [14.2, -0.46, -0.18, -0.34],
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
// the eight first clusters: five go into the large galaxy, three into the small one
const BORN = [
  [-0.75, 0.3, 0.35],
  [0.35, -0.25, 0.75],
  [-0.2, 0.55, -0.55],
  [-0.9, -0.4, -0.3],
  [0.25, 0.15, -0.15],
  [0.95, 0.55, -0.2],
  [0.7, -0.15, 0.4],
  [1.0, 0.1, -0.75],
];

const QUAD_VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const VOLUME_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uT, uRot;
  uniform vec3 uEye, uRight, uUp, uFwd, uB;
  uniform vec4 uC[8];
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
          // smoke between the clusters, drawn into the two galaxies
          vec3 q = p + (vec3(noise(p * 1.7 + 2.0), noise(p * 1.7 + 9.0), noise(p * 1.7 + 17.0)) - 0.5) * 0.9;
          float wisp = noise(q * 2.6 + vec3(0.0, uT * 0.05, 0.0)) * 0.65 + noise(q * 6.5) * 0.35;
          float smoke = smoothstep(1.9, 0.3, length(q * vec3(0.9, 1.25, 1.0))) * smoothstep(0.42, 0.8, wisp);
          float near = 0.0;
          for (int k = 0; k < 8; k++) {
            vec3 d = q - uC[k].xyz;
            near += uC[k].w * exp(-dot(d, d) * 16.0);
          }
          float two = smoothstep(6.5, 9.8, uT);
          vec3 da = p, db = p - uB;
          float one = smoothstep(0.02, 0.3, length(uB));
          float calm = 1.0 - 0.4 * smoothstep(10.4, 11.8, uT) - 0.3 * exp(-pow((uT - 11.9) / 0.7, 2.0));
          float big_ = exp(-(dot(da.xz, da.xz) + da.y * da.y * 14.0) * 5.5), little = exp(-(dot(db.xz, db.xz) + db.y * db.y * 8.0) * 16.0) * one;
          vec3 twisted = vec3(turn(da.xz, K_ARMS * log(max(length(da.xz), 0.05)) - uT * 0.3), da.y);
          float arms = smoothstep(0.35, 0.75, noise(twisted * 6.0) * 0.6 + noise(twisted * 15.0) * 0.4);
          glow += two * (1.0 - form) * (vec3(0.16, 0.42, 1.0) * big_ * calm * (0.25 + arms * arms * 3.0) * 3.6 + vec3(0.62, 0.3, 1.0) * little * (0.3 + pow(noise(db * 13.0), 3.0) * 4.0) * 4.5
                  + vec3(1.0, 0.95, 0.95) * (exp(-dot(da, da) * 90.0) + exp(-dot(db, db) * 140.0) * one) * 2.6 * calm * calm);
          // the two long tails that the meeting flings out, clumpy with young stars
          if (uT > 11.4 && uT < 17.0) {
            vec3 d = p - uB * 0.5;
            float rr = length(d.xz);
            float s = (rr - 0.1) / (1.55 * smoothstep(11.4, 14.0, uT) + 0.05);
            if (s > 0.0 && s < 1.15) {
              float lumps = noise(d * 9.0 + 4.0) * 0.6 + noise(d * 21.0) * 0.4;
              float on = smoothstep(11.4, 12.6, uT) * (1.0 - smoothstep(15.2, 16.8, uT)) * smoothstep(0.0, 0.12, s) * (1.0 - smoothstep(0.7, 1.15, s));
              for (int k = 0; k < 2; k++) {
                float side = float(k);
                float off = (mod(atan(d.z, d.x) - (TAIL_AT + side * 3.14159 + s * 2.3 + (uT - 12.0) * 0.22) + 3.14159, 6.28318) - 3.14159) * rr;
                off += (lumps - 0.5) * 0.14;
                float wide = 0.055 + 0.1 * s, lift = mix(0.28, -0.22, side) * s * s;
                float dy = d.y - lift;
                float dens = exp(-(off * off + dy * dy * 1.8) / (wide * wide));
                vec3 tone_ = mix(vec3(0.2, 0.5, 1.0), vec3(0.72, 0.3, 1.0), side);
                glow += (tone_ * (0.35 + smoothstep(0.35, 0.75, lumps) * 2.2) + vec3(0.9, 0.95, 1.0) * pow(lumps, 7.0) * 26.0) * dens * on * 4.2;
              }
            }
          }
          // the first pass: gas is pressed together between them and lights up
          vec3 dm = p - uB * 0.5;
          float pass_ = exp(-pow((uT - 12.0) / 0.75, 2.0));
          glow += mix(vec3(0.35, 0.6, 1.0), vec3(0.95, 0.5, 1.0), noise(dm * 7.0)) * pass_ * exp(-dot(dm, dm) * 9.0) * pow(noise(dm * 11.0 + uT * 0.4), 5.0) * 16.0;
          glow += (vec3(0.04, 0.12, 0.5) * smoke * (1.0 - 0.75 * smoothstep(6.0, 11.0, uT)) * 1.3
                 + mix(vec3(0.1, 0.3, 1.0), vec3(0.45, 0.7, 1.0), wisp) * near * smoothstep(0.3, 0.75, wisp) * 1.5) * (1.0 - form);
        }
        if (form > 0.0 && r < 1.5) {
          // the spiral: arms, clouds that follow them, dark lanes of dust on their inner side, a bright middle
          float lr = log(max(r, 0.04));
          float phase = 2.0 * (atan(p.z, p.x) + K_ARMS * lr - uRot);
          vec3 w = vec3(turn(p.xz, K_ARMS * lr - uRot), p.y);
          float clouds = noise(w * 9.0) * 0.6 + noise(w * 23.0) * 0.4;
          float bend = (noise(w * 4.0 + 7.0) - 0.5) * 2.4;
          float arm = pow(0.5 + 0.5 * cos(phase + bend), 2.5);
          float flat_ = exp(-abs(p.y) / (0.022 + 0.05 * exp(-r * r * 12.0)));
          float fall = smoothstep(1.45, 0.45, r);
          float gas = flat_ * fall * (0.1 + arm * 1.5) * smoothstep(0.3, 0.8, clouds);
          glow += mix(vec3(0.06, 0.18, 0.75), vec3(0.35, 0.65, 1.0), smoothstep(0.5, 0.8, clouds)) * gas * 5.0 * form;
          glow += vec3(0.75, 0.25, 0.85) * flat_ * fall * arm * pow(noise(w * 17.0 + 31.0), 7.0) * 45.0 * form; // (nurseries of new stars)
          glow += vec3(1.0, 0.94, 0.92) * exp(-(r * r + p.y * p.y * 3.0) * 38.0) * 5.0 * form;
          dust = flat_ * fall * pow(0.5 + 0.5 * cos(phase + bend + 1.5), 5.0) * smoothstep(0.35, 0.75, noise(w * 14.0 + 3.0)) * smoothstep(0.08, 0.3, r) * 26.0 * form;
        }
        // where the two meet: gas is pressed together and a ring of young stars runs outward
        if (hit > 0.0 && hit < 1.9) {
          float ring = (r - hit * 0.55 - (noise(vec3(p.xz * 4.0, 2.0)) - 0.5) * 0.25) / (0.05 + hit * 0.04);
          if (abs(ring) < 2.5) {
            float knots = noise(p * 14.0 / (0.7 + hit * 0.4));
            glow += mix(vec3(0.2, 0.5, 1.0), vec3(0.9, 0.96, 1.0), knots) * exp(-ring * ring - abs(p.y) * 9.0) * (0.25 + pow(knots, 5.0) * 9.0) * exp(-hit * 0.8) * (1.0 - smoothstep(0.9, 1.9, hit)) * 9.0;
          }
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
  uniform float uT, uRot, uH, uDim;
  uniform vec4 uC[8];
  uniform vec3 uB, uTrail[6];
  attribute float aId, aSize, aSeed;
  attribute vec3 aCol, aHome, aEnd;
  varying vec3 vC;
  void main() {
    int id = int(aId + 0.5);
    float small_ = step(4.5, aId);
    float gathered = smoothstep(5.2, 9.8, uT);
    // round its cluster; later round its galaxy, as a disk that turns
    float a = aHome.y + uT * (0.25 + 0.1 / (aHome.x + 0.12));
    float rr = aHome.x * mix(1.0, mix(2.6, 1.3, small_), gathered);
    if (small_ < 0.5) {
      float arm = floor(fract(aSeed * 5.0) * 2.0) * 3.14159 - 2.6 * log(rr + 0.03) + uT * 0.3 + sin(aHome.y * 7.0) * 0.35;
      if (fract(aSeed * 11.0) < 0.75) a = mix(a, arm + 6.28318 * floor((a - arm) / 6.28318 + 0.5), gathered);
    }
    vec3 local = vec3(cos(a) * rr, aHome.z * mix(1.0, 0.55, gathered), sin(a) * rr);
    local.y += mix(0.0, local.x * mix(0.15, 0.7, small_), gathered);
    vec3 pos = uC[id].xyz + local;
    float tide = smoothstep(10.6, 12.4, uT);
    if (small_ > 0.5) {
      // the small one is drawn out into a long tail along the way it came
      float lag = pow(fract(aSeed * 13.0), 2.0) * 5.0 * tide;
      int j = int(min(floor(lag), 4.0));
      vec3 back = mix(uTrail[j], uTrail[j + 1], clamp(lag - float(j), 0.0, 1.0));
      pos = mix(pos, back + local * (1.0 + lag * 0.35), tide);
    } else {
      // and it pulls a bridge of stars out of the large one
      vec3 d = uB - pos;
      pos += d * tide * exp(-dot(d, d) * 2.5) * 0.65 * fract(aSeed * 7.0);
    }
    float thrown = smoothstep(11.6, 13.0, uT) * (1.0 - smoothstep(15.6, 17.6, uT));
    float wild = fract(aSeed * 17.0);
    pos += normalize(vec3(cos(aSeed * 91.0), sin(aSeed * 53.0) * 0.25, sin(aSeed * 91.0))) * thrown * wild * wild * 0.3;
    if (fract(aSeed * 19.0) < 0.5) {
      float s = fract(aSeed * 29.0);
      float an = TAIL_AT + small_ * 3.14159 + s * 2.3 + (uT - 12.0) * 0.22;
      float rr_ = 0.1 + s * 1.55 * smoothstep(11.4, 14.0, uT);
      float wide = 0.04 + 0.09 * s;
      vec3 spread = vec3(fract(aSeed * 37.0) + fract(aSeed * 41.0) - 1.0, fract(aSeed * 43.0) + fract(aSeed * 47.0) - 1.0, fract(aSeed * 53.0) + fract(aSeed * 59.0) - 1.0);
      vec3 tail = uB * 0.5 + vec3(cos(an) * rr_, mix(0.28, -0.22, small_) * s * s, sin(an) * rr_) + spread * wide * vec3(1.3, 0.6, 1.3);
      pos = mix(pos, tail, smoothstep(11.3 + s * 0.5, 12.4 + s * 1.3, uT));
    }
    // winding into the spiral, from the inside out
    float f = smoothstep(15.2 + aEnd.x * 1.2, 17.4 + aEnd.x * 1.6, uT);
    float r0 = length(pos.xz), a0 = atan(pos.z, pos.x);
    float a1 = aEnd.y + uRot;
    float da = mod(a1 - a0 + 3.14159, 6.28318) - 3.14159;
    float R = mix(r0, aEnd.x, f);
    float A = a0 + da * f - (1.0 - f) * f * 3.0;
    vec3 p = vec3(cos(A) * R, mix(pos.y, aEnd.z, f), sin(A) * R);
    vec3 tint = mix(vec3(1.0), vec3(1.25, 0.65, 1.15), small_ * gathered * (1.0 - f));
    float born = smoothstep(0.0, 0.7, uT - 0.5 - aId * 0.42 - aSeed * 0.8);
    float flare = 1.0 + 1.2 * exp(-pow((uT - MERGE_AT) / 0.6, 2.0)) + 0.3 * exp(-pow((uT - 11.9) / 0.5, 2.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vC = aCol * tint * born * uDim * mix(mix(1.7, 0.6, smoothstep(10.8, 12.0, uT)), 1.0, f) * (1.0 - 0.45 * exp(-pow((uT - 11.9) / 0.7, 2.0))) * mix(1.0, 1.7, step(fract(aSeed * 19.0), 0.5) * smoothstep(12.0, 13.0, uT) * (1.0 - f)) * mix(1.0, flare, step(0.8, fract(aSeed * 3.0))) * mix(1.0, 0.75, f);
    gl_PointSize = clamp(aSize * mix(1.35, 1.0, f) * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.5), 1.0, 12.0);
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
    col += spill / 24.0 * (0.4 + 0.5 * exp(-since * since * 1.5));
    if (since > 0.0) col += vec3(0.75, 0.86, 1.0) * smoothstep(0.0, 0.1, since) * exp(-since * 2.8) * (0.05 + 0.8 * exp(-r * r / 0.02));
    float m = max(max(col.r, col.g), col.b);
    float to = 1.0 - exp(-m * 1.3);
    col *= to / max(m, 1e-4);
    col = mix(col, vec3(to), smoothstep(0.9, 1.0, to) * 0.7);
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

// sound, made here: a wide drone that rises while they gather, a soft blow at the first pass, a long rumble and a chord when they become one
function makeSound() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ac = new AC();
  const master = ac.createGain();
  master.gain.value = 0.8;
  master.connect(ac.destination);
  const tone = (freq, at, dur, level, type = "sine", to = freq, attack = 0.4) => {
    const o = ac.createOscillator();
    const g = ac.createGain();
    const t0 = ac.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(level, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  };
  const buffer = ac.createBuffer(1, ac.sampleRate * 7, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0, last = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  const rumble = (at, level, high, dur) => {
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const low = ac.createBiquadFilter();
    low.type = "lowpass";
    const swell = ac.createGain();
    const t0 = ac.currentTime + at;
    low.frequency.setValueAtTime(high, t0);
    low.frequency.exponentialRampToValueAtTime(80, t0 + dur * 0.7);
    swell.gain.setValueAtTime(0.0001, ac.currentTime);
    swell.gain.setValueAtTime(0.0001, t0);
    swell.gain.exponentialRampToValueAtTime(level, t0 + 0.05);
    swell.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(low).connect(swell).connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.1);
  };
  tone(49, 0, MERGE - 0.4, 0.22, "sine", 98, 3);
  tone(73.4, 2, MERGE - 2.6, 0.1, "triangle", 147, 4);
  [1.0, 1.9, 2.7, 3.6, 4.4].forEach((at, i) => tone(523 * 2 ** (i / 6), at, 2.0, 0.035, "sine", 523 * 2 ** (i / 6), 0.02));
  rumble(11.8, 0.5, 700, 2.6);
  tone(70, MERGE, 4.5, 0.6, "sine", 24, 0.03);
  rumble(MERGE, 1.1, 2400, 6);
  [196, 293.7, 392, 493.9, 587.3].forEach((f, i) => tone(f, MERGE + 2.4 + i * 0.25, 9, 0.06, "sine", f, 1.2));
  return { ac, master };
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
  const bag = { position: new Float32Array(count * 3), aId: new Float32Array(count), aSize: new Float32Array(count), aSeed: new Float32Array(count), aCol: new Float32Array(count * 3), aHome: new Float32Array(count * 3), aEnd: new Float32Array(count * 3) };
  for (let i = 0; i < count; i++) {
    const id = i % 8;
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
    bag.aId[i] = id;
    bag.aSize[i] = big ? 0.022 : 0.006 + rnd() * 0.008;
    bag.aSeed[i] = rnd();
    bag.aCol.set(col.map((c) => c * light), i * 3);
    bag.aHome.set([Math.abs(gauss()) * 0.085 + 0.004, rnd() * 6.2832, gauss() * 0.05], i * 3);
    bag.aEnd.set([R, th, y], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  for (const [name, arr] of Object.entries(bag)) starGeo.setAttribute(name, new THREE.BufferAttribute(arr, arr.length / count));

  const vec = () => ({ value: new THREE.Vector3() });
  const centres = { value: Array.from({ length: 8 }, () => new THREE.Vector4()) };
  const trail = { value: Array.from({ length: 6 }, () => new THREE.Vector3()) };
  const small = vec();
  const T = { value: 0 }, rot = { value: 0 }, H = { value: 800 };
  const centreOfStar = { value: new THREE.Vector2(0.5, 0.57) };
  const fix = (src) => src.replace(/MERGE_AT/g, MERGE.toFixed(2)).replace(/TAIL_AT/g, "0.60").replace(/K_ARMS/g, K.toFixed(2));
  const volMat = new THREE.ShaderMaterial({ defines: { STEPS: phone ? 56 : 80 }, vertexShader: QUAD_VERT, fragmentShader: fix(VOLUME_FRAG), uniforms: { uT: T, uRot: rot, uEye: vec(), uRight: vec(), uUp: vec(), uFwd: vec(), uB: small, uC: centres, uStar: centreOfStar, uLens: { value: new THREE.Vector2() }, uNoise: { value: noiseTex } }, depthTest: false, depthWrite: false });
  const starMat = new THREE.ShaderMaterial({ vertexShader: fix(STAR_VERT), fragmentShader: STAR_FRAG, uniforms: { uT: T, uRot: rot, uH: H, uDim: { value: 1 }, uC: centres, uB: small, uTrail: trail }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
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
  endBox.append(next, more);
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

  const sound = makeSound(); // (the scene is opened by a tap, so the sound may start)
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
    look.yaw += dy;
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

  let t = 0;
  let last = performance.now();
  let raf = 0;
  let slow = 1 / 60, changed = performance.now() + 1500;
  let ended = false;
  const dev = new URLSearchParams(location.search).has("dev");
  const api = { hold: false, seek: (x) => (t = x) };
  if (dev) window.__galaxy = api;
  const b = new THREE.Vector3(), mine = new THREE.Vector3();
  const move = () => {
    pathAt(t, b);
    small.value.copy(b);
    for (let j = 0; j < 6; j++) pathAt(t - j * 0.42, trail.value[j]);
    const gather = smooth(t, 5.2, 9.8);
    BORN.forEach(([x, y, z], k) => {
      const lit = smooth(t, 0.5 + k * 0.42, 1.6 + k * 0.42);
      const to = k < 5 ? new THREE.Vector3() : b;
      // on the way in they also circle each other
      const swing = gather * (1 - gather) * 2.2;
      const at = new THREE.Vector3(x * Math.cos(swing) - z * Math.sin(swing), y, x * Math.sin(swing) + z * Math.cos(swing));
      at.lerp(to, gather);
      centres.value[k].set(at.x, at.y, at.z, lit * (1 - 0.55 * gather));
    });
  };
  const draw = () => {
    T.value = t;
    move();
    rot.value = (t - 16) * 0.09;
    const tall = innerWidth < innerHeight;
    const aspect = innerWidth / innerHeight;
    const half = Math.tan(THREE.MathUtils.degToRad(20));
    const fit = Math.max(3.8, 0.94 / (half * Math.min(1, aspect))); // (the whole disk within the screen, aslant on a phone)
    const far = fit * (1.2 - 0.42 * smooth(t, 9.4, 11.6) + 0.42 * smooth(t, 12.0, 13.8) - 0.2 * smooth(t, 15.0, 19.5));
    const since = t - MERGE;
    const shake = since > 0 ? Math.exp(-since * 2.2) * 0.008 : 0;
    const tilt = 0.34 + 0.5 * smooth(t, 13, 20) + look.pitch + Math.sin(t * 53) * shake;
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
    quad.material = volMat;
    renderer.setRenderTarget(target);
    renderer.render(paint, flat);
    H.value = target.height;
    renderer.render(sky, camera);
    quad.material = showMat;
    renderer.setRenderTarget(null);
    renderer.render(paint, flat);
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
    if (!api.hold) t += dt;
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
  raf = requestAnimationFrame(frame);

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
      for (const x of [geo, volMat, showMat, noiseTex, target, starGeo, starMat]) x.dispose();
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
  skip.addEventListener("click", () => end());
  next.addEventListener("click", () => end(onNext));
  more.addEventListener("click", () => end(onMore));
}
