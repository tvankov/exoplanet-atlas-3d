// The scene of the station "Sonne" (Entwurf B), in the manner of "Sterne" and "Galaxien". It starts with the last picture of "Galaxien", flies to
// "we are here" in the Milky Way and shows how the Sun and its planets came out of one disk of gas and dust.
// An artist's picture: sizes and distances are not to scale. Times (NASA): the Sun formed about 4.6 billion years ago; the giant planets within a
// few million years, while there was still gas; the rocky planets from collisions over tens of millions of years.
// Venus, Saturn, Uranus and Neptune are painted by the program (no usable photo maps), the others use the maps of the page.
import * as THREE from "three";
import { createTitle } from "./bigbangtitle.js";
import { CSS } from "./starscene.js";
import { galaxyEnd } from "./galaxyscene.js";
import { makeDive, DIVE_LENGTH } from "./divefield.js";
import { makeImpacts } from "./impacts.js";
import { rockLight } from "./rocklight.js";
import { makeClumps } from "./clumps.js";
import { makeSun } from "./sunball.js";
import { makeCollision } from "./collision.js";
import { makeGiants } from "./giants.js";
import { makeIgnition, IGNITE_AT } from "./ignition.js";

const TEXT = {
  de: {
    words: [["SCHEIBE"], ["RIESEN"], ["EINSCHLÄGE"], ["ERDE"]],
    times: ["Vor etwa 4,6 Milliarden Jahren", "Gas und Staub kreisen um die junge Sonne", "Nach wenigen Millionen Jahren", "Über viele Millionen Jahre", "Noch glühend, vor etwa 4,5 Milliarden Jahren"],
    note: "Eine Darstellung, kein Foto. Größen und Abstände nicht maßstabsgetreu (NASA).",
    young: "Eine Darstellung: Größen und Abstände sind nicht maßstabsgetreu.",
    worlds: ["Merkur", "Venus", "Erde", "Mars", "Jupiter", "Saturn", "Uranus", "Neptun"],
    ignite: "Künstlerische Freiheit: Die Sonne zündete nicht mit einem Knall. Ihr Wind räumte das Gas erst über Millionen Jahre weg.",
    jupiter: "Künstlerische Freiheit: Jupiter ist ein Gasplanet ohne feste Oberfläche. Wie er glühte und aussah, ist erdacht.",
    ring: "Künstlerische Freiheit: Saturns Ring ist vermutlich viel jünger als der Planet (NASA, Cassini).",
    earth: "Erde",
    way: "Hier sind wir",
    skip: "Überspringen ›",
    next: "Weiter ›",
    more: "Mehr erfahren",
    again: "Noch einmal",
    sound: "Ton aus",
    soundOn: "Ton an",
  },
  en: {
    words: [["DISK"], ["GIANTS"], ["IMPACTS"], ["EARTH"]],
    times: ["About 4.6 billion years ago", "Gas and dust circle the young Sun", "After a few million years", "Over many millions of years", "Still glowing, about 4.5 billion years ago"],
    note: "An artist's picture, not a photo. Sizes and distances are not to scale (NASA).",
    young: "An illustration: sizes and distances are not to scale.",
    worlds: ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"],
    ignite: "Artistic freedom: the Sun did not light with a bang. Its wind took millions of years to clear the gas.",
    jupiter: "Artistic freedom: Jupiter is a gas giant with no solid ground. How it glowed and looked is imagined.",
    ring: "Artistic freedom: Saturn's ring is probably much younger than the planet (NASA, Cassini).",
    earth: "Earth",
    way: "We are here",
    skip: "Skip ›",
    next: "Continue ›",
    more: "Learn more",
    again: "Play again",
    sound: "Sound off",
    soundOn: "Sound on",
  },
};
const WORD_AT = [[5.6, 9.8], [12.6, 16.6], [17.4, 21.4], [29.4, 32.8]];
const END_AT = 32.5;
const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);

// name, how far out, how large, where on its orbit, the map, when it forms (from, to), kind: 0 photo, 1 Venus, 2 Saturn, 3 Uranus, 4 Neptune
const WORLDS = [
  { r: 0.56, size: 0.06, at: 2.4, map: "textures/mercury.jpg", from: 17.2, to: 19.0, kind: 0, rocky: true },
  { r: 0.8, size: 0.095, at: 5.3, map: null, from: 16.6, to: 18.6, kind: 1, rocky: true },
  { r: 1.1, size: 0.108, at: 0.9, map: "textures/earth_day_4k.jpg", from: 15.0, to: 18.9, kind: 0, rocky: true },
  { r: 1.42, size: 0.078, at: 4.0, map: "textures/mars.jpg", from: 17.0, to: 18.8, kind: 0, rocky: true },
  { r: 2.05, size: 0.215, at: 1.9, map: "textures/jupiter.jpg", from: 10.4, to: 13.0, kind: 0 },
  { r: 2.65, size: 0.175, at: 5.85, map: null, from: 11.1, to: 13.7, kind: 2 },
  { r: 3.18, size: 0.118, at: 3.3, map: null, from: 11.8, to: 14.3, kind: 3 },
  { r: 3.66, size: 0.114, at: 0.3, map: null, from: 12.4, to: 14.8, kind: 4 },
];
// How the map draws them (main.js): an orbit is 0.3 * sqrt(distance in AU) from the Sun, a body 0.0077 * sqrt(radius in Earths) and
// never under 0.008, the Sun 0.08. The scene "Erde" leads over to these, all of it larger by what puts the Earth's orbit where it was.
const MAP_K = 1.1 / 0.3;
const TRUE = [[0.387, 0.383], [0.723, 0.949], [1, 1], [1.524, 0.532], [5.2, 11.21], [9.54, 9.45], [19.2, 4.01], [30.06, 3.88]]
  .map(([au, re]) => ({ orbit: 0.3 * Math.sqrt(au) * MAP_K, size: Math.max(0.008, 0.0077 * Math.sqrt(re)) * MAP_K }));
// where a planet is on its orbit at the second t
const angle = (w, t) => w.at + (t * 0.05) / Math.pow(w.r, 1.5);
const placeOf = (w, t, out) => {
  const a = angle(w, t);
  return out.set(Math.cos(a) * w.r, 0, Math.sin(a) * w.r);
};

const NOISE = `
  uniform sampler2D uNoise;
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    vec2 uv = i.xy + vec2(37.0, 17.0) * i.z + f.xy;
    vec2 v = texture2D(uNoise, (uv + 0.5) / 256.0).rg;
    return mix(v.g, v.r, f.z);
  }`;
const QUAD_VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// the gas and dust: first a wide round cloud, then a spinning disk with gaps where the giants grow; at last the wind of the Sun drives it away
const DISK_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uT;
  uniform vec3 uEye, uRight, uUp, uFwd;
  uniform vec2 uStar, uLens;
  ${NOISE}
  void main() {
    vec2 ndc = (vUv - uStar) * 2.0;
    vec3 rd = normalize(uFwd + uRight * ndc.x * uLens.x + uUp * ndc.y * uLens.y);
    vec3 col = vec3(0.0);
    float T = 1.0;
    float flat_ = smoothstep(4.8, 8.8, uT);
    float wind = smoothstep(15.0, 18.6, uT) * 5.0; // how far the wind has cleared
    float b = dot(uEye, rd), c0 = dot(uEye, uEye);
    float disc = b * b - (c0 - 19.0);
    float there = smoothstep(3.3, 4.4, uT);
    if (disc > 0.0 && there > 0.0) {
      float t0 = max(-b - sqrt(disc), 0.0), t1 = -b + sqrt(disc);
      float top = mix(2.2, 0.34, flat_);
      if (abs(rd.y) > 1e-3) {
        float a0 = (-top - uEye.y) / rd.y, a1 = (top - uEye.y) / rd.y;
        t0 = max(t0, min(a0, a1));
        t1 = min(t1, max(a0, a1));
      }
      float dt = max(t1 - t0, 0.0) / float(STEPS);
      float t = t0 + dt * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
      for (int i = 0; i < STEPS; i++) {
        if (t > t1 || T < 0.03) break;
        vec3 p = uEye + rd * t;
        float r = length(p.xz);
        float high = mix(1.25, 0.035 + 0.05 * r, flat_);
        float wide = mix(2.7, 3.9, flat_);
        float d = exp(-pow(p.y / high, 2.0)) * smoothstep(wide, wide - 1.3, mix(length(p), r, flat_)) * smoothstep(0.2, 0.45, length(p));
        d *= 1.0 - 0.8 * (1.0 - smoothstep(wind - 0.15, wind + 0.35, r)); // (the gas goes, dust from all the blows stays)
        if (d > 0.008) {
          // turning: the inside runs ahead of the outside, which draws the clumps into long streaks
          float a = uT * 0.24 / (r + 0.45), c = cos(a), s = sin(a);
          vec3 q = vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z);
          float clumps = noise(q * 3.1) * 0.6 + noise(q * 8.0) * 0.4;
          float rings = 0.2 + 1.45 * smoothstep(0.28, 0.72, noise(vec3(r * 6.0, 3.0, uT * 0.03)) * 0.65 + noise(vec3(r * 17.0, 9.0, 1.0)) * 0.35);
          d *= smoothstep(0.22, 0.82, clumps) * mix(1.0, rings, flat_);
          // gaps, swept clean by the growing giants
          float gap = exp(-pow((r - 2.05) / 0.17, 2.0)) * smoothstep(10.2, 13.0, uT) + exp(-pow((r - 2.65) / 0.14, 2.0)) * smoothstep(10.9, 13.7, uT)
                    + exp(-pow((r - 3.18) / 0.11, 2.0)) * smoothstep(11.6, 14.3, uT) + exp(-pow((r - 3.66) / 0.1, 2.0)) * smoothstep(12.2, 14.8, uT);
          d *= 1.0 - 0.85 * min(gap, 1.0);
          vec3 own = mix(vec3(1.0, 0.82, 0.42), vec3(0.85, 0.42, 0.13), smoothstep(0.35, 1.7, r));
          own = mix(own, vec3(0.34, 0.36, 0.46), smoothstep(2.3, 3.7, r));
          own = mix(own, vec3(0.55, 0.2, 0.22), smoothstep(0.55, 0.8, noise(q * 1.7 + 11.0)) * 0.5); // (wisps of dusky red)
          float lit = 0.22 + 0.95 / (0.35 + r * r);
          // once the Sun is alight, the smoke round it is dark, thin and red-brown, so that the Sun stands out of it
          float near = smoothstep(9.6, 11.2, uT) * (1.0 - smoothstep(1.0, 2.7, r));
          float veil = 1.0;
          if (near > 0.001) {
            veil = pow(1.0 - abs(noise(q * vec3(3.5, 9.0, 3.5) + noise(q * 2.0 + 5.0) * 3.0) * 2.0 - 1.0), 4.0);
            d *= mix(1.0, 0.12 + 1.1 * veil, near);
            lit = mix(lit, 0.2 + 0.35 * veil, near);
            own = mix(own, vec3(0.62, 0.15, 0.03), near);
          }
          // the edge where the wind pushes glows
          float front = exp(-pow((r - wind - 0.25) / 0.16, 2.0)) * step(0.02, wind);
          vec3 glow = own * lit * (0.35 + 1.3 * clumps) * mix(0.55, 1.0, flat_) + vec3(1.0, 0.72, 0.4) * front * 1.6;
          float k = d * there * dt * mix(1.3, 7.0, flat_);
          col += T * glow * (1.0 - exp(-k));
          T *= exp(-k * 0.75);
        }
        t += dt;
      }
    }
    // the young Sun's light round the middle
    float away = sqrt(max(c0 - b * b, 0.0));
    float lit = 0.15 * smoothstep(5.2, 7.0, uT) + 0.85 * smoothstep(8.4, 9.8, uT);
    float clear_ = smoothstep(9.8, 11.4, uT); // (the wide glow draws in once the flash is over)
    col += vec3(1.0, 0.7, 0.36) * (exp(-away / 0.13) * mix(0.75, 0.5, clear_) + exp(-away / 0.55) * mix(0.16, 0.035, clear_)) * lit * (1.0 + 1.4 * exp(-pow((uT - 9.3) / 0.4, 2.0)) + 0.6 * exp(-pow((uT - 15.4) / 0.7, 2.0)));
    float m = max(max(col.r, col.g), col.b);
    float to = 1.0 - exp(-m * 1.25);
    col *= to / max(m, 1e-4);
    col = mix(col, vec3(to), smoothstep(0.86, 1.0, to) * 0.6);
    col *= mix(0.45, 1.0, smoothstep(0.08, 0.28, vUv.y)); // (darker behind the text)
    gl_FragColor = vec4(col, (1.0 - T) * there); // (the cloud hides what lies behind it)
  }`;
// the disk is drawn smaller than the screen and then laid onto it
const LAY_FRAG = `precision highp float; varying vec2 vUv; uniform sampler2D uMap; uniform float uFade; void main() { gl_FragColor = texture2D(uMap, vUv) * uFade; }`;

// the grains: they go with the disk; the wind takes the inner ones, two belts of rubble stay
const GRAIN_VERT = `
  uniform float uT, uH, uGone;
  attribute float aSize, aSeed, aStay;
  attribute vec3 aCol;
  varying vec3 vC;
  void main() {
    // position: radius, angle, height in the cloud
    float r0 = position.x, flat_ = smoothstep(4.8 + aSeed, 8.4 + aSeed, uT);
    float r = r0 * mix(0.75 + aSeed * 0.3, 1.0, flat_);
    float a = position.y + uT * 0.2 / (pow(r0, 1.5) + 0.35);
    float y = position.z * mix(1.0, 0.04, flat_);
    vec4 mv = modelViewMatrix * vec4(cos(a) * r, y, sin(a) * r, 1.0);
    float wind = smoothstep(15.0, 18.6, uT) * 5.0;
    float keep = mix(1.0 - smoothstep(r0 - 0.1, r0 + 0.2, wind), 1.0, aStay);
    float quiet = 1.0 - 0.45 * smoothstep(19.0, 22.0, uT);
    quiet *= 1.0 - 0.7 * smoothstep(9.6, 11.2, uT) * (1.0 - smoothstep(0.9, 2.4, r));
    vC = aCol * keep * quiet * smoothstep(4.2, 6.0, uT) * (1.0 - uGone);
    gl_PointSize = clamp(aSize * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.3), 1.0, 7.0);
    gl_Position = projectionMatrix * mv;
  }`;
// the gas that a giant draws in: it comes spiralling from round about
const SWIRL_VERT = `
  uniform float uT, uH, uFrom, uTo, uSize;
  uniform vec3 uAt, uCol;
  attribute float aSize, aSeed;
  varying vec3 vC;
  void main() {
    float life = fract(uT * 0.55 + aSeed * 13.0);
    float far = mix(uSize * 3.6, uSize * 0.75, life * life);
    float a = position.x + life * 5.0 + uT * 0.5;
    vec3 p = uAt + vec3(cos(a) * far, position.y * far * 0.16, sin(a) * far);
    float on = smoothstep(uFrom - 0.6, uFrom + 0.4, uT) * (1.0 - smoothstep(uTo - 0.3, uTo + 0.8, uT));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vC = uCol * on * smoothstep(0.0, 0.15, life) * (1.0 - smoothstep(0.85, 1.0, life)) * 0.75;
    gl_PointSize = clamp(aSize * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.3), 1.0, 8.0);
    gl_Position = projectionMatrix * mv;
  }`;
const DOT_FRAG = `precision highp float; varying vec3 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * pow(max(0.0, 1.0 - d), 1.5), 1.0); }`;
// a flash where two rocks meet
const FLASH_VERT = `
  uniform float uT, uH, uT0;
  uniform vec3 uAt;
  uniform float uSize;
  varying float vA;
  void main() {
    float since = uT - uT0;
    vA = since > 0.0 ? exp(-since * 1.8) * smoothstep(0.0, 0.2, since) : 0.0;
    vec4 mv = modelViewMatrix * vec4(uAt, 1.0);
    gl_PointSize = vA > 0.004 ? min(uSize * (0.45 + since * 1.4) * uH * projectionMatrix[1][1] / max(-mv.z, 0.3), 200.0) : 0.0;
    gl_Position = projectionMatrix * mv;
  }`;
const FLASH_FRAG = `precision highp float; varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; vec3 c = mix(vec3(1.0, 0.45, 0.12), vec3(1.0, 0.96, 0.85), exp(-d * 5.0)); gl_FragColor = vec4(c * (exp(-d * d * 14.0) + pow(max(0.0, 1.0 - d), 2.5) * 0.45) * vA, 1.0); }`;

// a planet: always a closed body. A rocky one is lumpy at first, grows and rounds itself as it is struck; it glows from its cracks and cools
const WORLD_VERT = `
  uniform float uForm, uRocky;
  varying vec3 vN, vW, vO; varying vec2 vUv;
  varying mat3 vM;
  void main() {
    vUv = uv; vO = position;
    vec3 n = normalize(position);
    float lump = sin(n.x * 5.0 + n.y * 3.0 + 1.0) * sin(n.z * 4.0 - n.x * 2.0) + sin(n.y * 9.0 + n.z * 5.0) * sin(n.x * 8.0 + 2.0) * 0.5;
    float young = (1.0 - uForm) * uRocky;
    vec3 p = position * mix(0.3, 1.0, sqrt(uForm)) * (1.0 + lump * 0.22 * young);
    vec4 w = modelMatrix * vec4(p, 1.0);
    vW = w.xyz; vM = mat3(modelMatrix); vN = normalize(vM * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const BALL_VERT = `
  varying vec3 vN, vW, vO; varying vec2 vUv;
  varying mat3 vM;
  void main() {
    vUv = uv; vO = position;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz; vM = mat3(modelMatrix); vN = normalize(vM * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const BALL_FRAG = `
  precision highp float;
  varying vec3 vN, vW, vO; varying vec2 vUv;
  varying mat3 vM;
  uniform sampler2D uMap, uClouds, uNight;
  uniform float uCloudy, uForm, uDone, uHeat, uKind, uPhoto, uT, uR, uSoft, uFinish, uAlpha;
  uniform vec3 uTint;
  uniform float uLook; // 0 as before; 1 Mercury, 2 Venus, 3 Mars, 4 Neptune: after pictures Todor gave
  uniform vec3 uHit[4];
  uniform float uAge[4];
  ${NOISE}
  vec3 painted() {
    vec3 n = vO / uR;
    float warp = noise(n * 3.0 + 4.0) - 0.5;
    if (uKind < 1.5) return mix(vec3(0.78, 0.6, 0.36), vec3(0.97, 0.89, 0.66), noise(vec3(n.x * 2.0 + warp * 2.0, n.y * 7.0, n.z * 2.0))); // Venus: thick clouds
    if (uKind < 2.5) {
      float band = noise(vec3((n.y + warp * 0.05) * 11.0, 2.0, 1.0)) * 0.7 + noise(vec3((n.y + warp * 0.03) * 29.0, 5.0, 3.0)) * 0.3;
      return mix(vec3(0.62, 0.48, 0.3), vec3(0.97, 0.88, 0.66), smoothstep(0.25, 0.75, band));
    }
    float band = noise(vec3((n.y + warp * 0.08) * 6.0, 7.0, 2.0));
    if (uKind < 3.5) return mix(vec3(0.52, 0.78, 0.82), vec3(0.72, 0.9, 0.92), band); // Uranus
    return mix(mix(vec3(0.13, 0.25, 0.7), vec3(0.3, 0.5, 0.92), band), vec3(0.85, 0.9, 1.0), smoothstep(0.78, 0.88, noise(n * vec3(4.0, 11.0, 4.0) + 9.0))); // Neptune
  }
  float fbm(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.13 + 5.2; a *= 0.5; }
    return v;
  }
  // bowls with raised rims, in cells: the scars of the blows
  float crater(vec3 x) {
    vec3 i = floor(x - 0.5);
    float h = 0.0;
    for (int k = 0; k < 8; k++) {
      vec3 g = i + vec3(float(k & 1), float((k >> 1) & 1), float((k >> 2) & 1));
      vec3 o = fract(sin(vec3(dot(g, vec3(127.1, 311.7, 74.7)), dot(g, vec3(269.5, 183.3, 246.1)), dot(g, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
      float d = length(x - g - 0.2 - o * 0.6) / (0.16 + 0.34 * o.x * o.y);
      if (d < 1.6) h += min(d * d - 1.0, 0.0) * 0.6 + exp(-pow((d - 1.05) / 0.16, 2.0)) * 0.45;
    }
    return h;
  }
  // plates of crust: how near a point lies to the joint between two of them
  float joint(vec3 x) {
    vec3 i = floor(x - 0.5);
    float a = 9.0, b = 9.0;
    for (int k = 0; k < 8; k++) {
      vec3 g = i + vec3(float(k & 1), float((k >> 1) & 1), float((k >> 2) & 1));
      vec3 o = fract(sin(vec3(dot(g, vec3(127.1, 311.7, 74.7)), dot(g, vec3(269.5, 183.3, 246.1)), dot(g, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
      float d = length(x - g - 0.1 - o * 0.8);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return b - a;
  }
  float height(vec3 q) {
    return fbm(q * 2.6) * 1.3 + fbm(q * 11.0 + 3.0) * 0.3 + crater(q * 3.2) * 0.3 + crater(q * 8.0 + 4.0) * 0.13;
  }
  // the young worlds after the pictures: round bodies lit from one side, each with a face of its own
  vec3 look(vec3 n, vec3 N, vec3 V, vec3 L) {
    vec3 across = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 S = normalize(across * (dot(L, across) < 0.0 ? -1.0 : 1.0) + up * 0.45 + V * 0.25);
    float facing = dot(N, S), lit = smoothstep(-0.15, 0.85, facing);
    float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    vec3 warp = vec3(noise(n * 3.0 + 2.0), noise(n * 3.0 + 9.0), noise(n * 3.0 + 17.0)) - 0.5;
    if (uLook > 3.5) {
      // Neptune: deep blue, long soft bands, a great whirl and white wisps
      vec3 c = normalize(vec3(-0.35, -0.3, 0.89));
      vec3 q = n;
      float far = length((q - c) * vec3(0.8, 1.5, 0.8));
      float wind = 4.5 * exp(-far * far / 0.07);
      q = q * cos(wind) + cross(c, q) * sin(wind) + c * dot(c, q) * (1.0 - cos(wind));
      vec3 w = q + warp * vec3(0.35, 0.12, 0.35);
      float band = fbm(w * vec3(1.5, 8.0, 1.5) + vec3(uT * 0.02, 0.0, 0.0));
      float fine = fbm(w * vec3(3.0, 22.0, 3.0) + warp * 3.0);
      vec3 col = mix(vec3(0.008, 0.035, 0.2), vec3(0.03, 0.17, 0.62), smoothstep(0.3, 0.62, band));
      col = mix(col, vec3(0.12, 0.42, 0.85), smoothstep(0.5, 0.7, fine) * 0.7);
      col += vec3(0.55, 0.75, 0.95) * smoothstep(0.66, 0.8, fbm(w * vec3(4.0, 26.0, 4.0) + 31.0)) * smoothstep(0.45, 0.65, noise(n * 3.0 + 4.0));
      return col * (0.05 + 1.35 * lit) + vec3(0.2, 0.5, 1.0) * rim * (0.08 + 1.3 * lit);
    }
    if (uLook > 1.5 && uLook < 2.5) {
      // Venus: thick golden clouds, glowing through from below
      vec3 w = n + warp * vec3(0.8, 0.35, 0.8);
      float band = fbm(w * vec3(2.0, 6.5, 2.0) + vec3(uT * 0.03, 0.0, 0.0));
      float fine = fbm(w * vec3(6.0, 16.0, 6.0) + warp * 4.0);
      vec3 col = mix(vec3(0.3, 0.13, 0.03), vec3(0.8, 0.5, 0.16), smoothstep(0.3, 0.65, band));
      col = mix(col, vec3(1.0, 0.82, 0.45), smoothstep(0.55, 0.75, fine) * 0.8);
      return col * (0.07 + 1.15 * lit) + vec3(0.9, 0.22, 0.01) * smoothstep(0.45, 0.85, fbm(w * vec3(2.5, 7.0, 2.5) + 11.0)) * (1.0 - lit) * 0.35 + vec3(1.0, 0.62, 0.2) * rim * (0.15 + lit);
    }
    // rock with relief and craters, broken by glowing rifts
    bool mars = uLook > 2.5;
    vec3 toS = normalize(S * vM);
    toS -= n * dot(toS, n);
    float slope = (height(n) - height(n + toS * 0.02)) / 0.02;
    float day = clamp(facing + slope * 0.13, 0.0, 1.2) * smoothstep(-0.2, 0.25, facing);
    float rough = fbm(n * 5.0) * 0.6 + fbm(n * 19.0 + 3.0) * 0.4;
    vec3 rock = mars ? mix(vec3(0.07, 0.008, 0.008), vec3(0.55, 0.09, 0.05), smoothstep(0.32, 0.66, rough))
                     : mix(vec3(0.035, 0.035, 0.04), vec3(0.27, 0.25, 0.25), smoothstep(0.32, 0.68, rough));
    vec3 col = rock * (0.06 + 1.55 * day);
    vec3 bent = n + warp * 0.3 + (vec3(noise(n * 11.0), noise(n * 11.0 + 7.0), noise(n * 11.0 + 13.0)) - 0.5) * 0.09;
    float big = joint(bent * (mars ? 2.6 : 2.1) + 3.0), small = joint(bent * 6.0 + 5.0);
    float where = smoothstep(0.34, 0.56, noise(n * 2.3 + (mars ? 40.0 : 21.0))), pulse = 0.85 + 0.3 * noise(n * 7.0 + uT * 0.25);
    float core = (1.0 - smoothstep(0.0, mars ? 0.035 : 0.06, big)) * where;
    float fine = (1.0 - smoothstep(0.0, 0.05, small)) * where * smoothstep(0.4, 0.7, noise(n * 4.0 + 8.0));
    float halo = exp(-big * 11.0) * where;
    vec3 fire = mars ? vec3(1.0, 0.09, 0.015) : vec3(1.0, 0.3, 0.02);
    col += fire * (core * 1.5 + fine * 0.7 + halo * 0.35) * pulse;
    col += (mars ? vec3(1.0, 0.45, 0.2) : vec3(1.0, 0.82, 0.35)) * pow(core, 3.0) * 1.1 * pulse;
    if (mars) col = mix(col, vec3(0.75, 0.45, 0.4) * (0.1 + day), smoothstep(0.58, 0.78, fbm((n + warp) * vec3(2.0, 7.0, 2.0) + 60.0)) * 0.45); // (thin clouds)
    return col + (mars ? vec3(1.0, 0.3, 0.2) : vec3(0.55, 0.6, 0.7)) * pow(1.0 - max(dot(N, V), 0.0), 4.0) * (0.05 + (mars ? 1.8 : 0.7) * lit);
  }
  void main() {
    vec3 n = vO / uR;
    vec3 base = uPhoto > 0.5 ? texture2D(uMap, vUv).rgb : painted();
    if (uCloudy > 0.5) base = mix(base, vec3(0.95, 0.97, 1.0), texture2D(uClouds, vUv + vec2(uT * 0.002, 0.0)).r * 0.85);
    vec3 N = normalize(vN), L = normalize(-vW), V = normalize(cameraPosition - vW);
    float day = smoothstep(-0.12, 0.5, dot(N, L));
    vec3 col = base * (0.06 + 1.18 * day);
    if (uCloudy > 0.5) col += texture2D(uNight, vUv).rgb * vec3(1.0, 0.8, 0.5) * (1.0 - smoothstep(-0.2, 0.1, dot(N, L))) * (1.0 - uHeat) * 0.9;
    float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    vec3 air = uKind < 0.5 ? vec3(0.45, 0.65, 1.0) : base;
    col += air * rim * day * 0.7;
    // molten: dark broken rock with relief and craters, lit from one side; lava only in seas and narrow cracks
    if (uHeat > 0.0) {
      vec3 bent = n + (vec3(noise(n * 5.0), noise(n * 5.0 + 7.0), noise(n * 5.0 + 13.0)) - 0.5) * 0.22;
      float land = fbm(n * 2.6);
      float rough = fbm(n * 11.0 + 3.0);
      float sea = smoothstep(0.39, 0.31, land);
      // the light comes from the side on which the Sun stands, so that one half lies in shadow
      vec3 across = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vec3 S = normalize(across * (dot(L, across) < 0.0 ? -1.0 : 1.0) + up * 0.35 + V * 0.3);
      // the relief: ground that rises towards the light lies in its own shadow
      vec3 toS = normalize(S * vM);
      toS -= n * dot(toS, n);
      float slope = (height(n) - height(n + toS * 0.025)) / 0.025;
      float day = dot(N, S);
      float lit = clamp(day + slope * 0.11 * (1.0 - sea), 0.0, 1.2) * smoothstep(-0.2, 0.2, day);
      vec3 rock = mix(vec3(0.06, 0.047, 0.042), vec3(0.36, 0.26, 0.2), smoothstep(0.32, 0.68, rough * 0.6 + land * 0.4));
      vec3 molten = rock * (0.05 + 1.6 * lit * vec3(1.0, 0.86, 0.7));
      float where = smoothstep(0.55, 0.4, land);
      float glow = smoothstep(0.3, 0.68, noise(n * 6.0 + vec3(uT * 0.12)));
      float crack = (1.0 - smoothstep(0.0, 0.09, joint(bent * 4.5))) * where * (0.25 + 0.75 * glow) + (1.0 - smoothstep(0.0, 0.06, joint(bent * 12.0 + 5.0))) * where * glow * 0.45;
      float skin = fbm(bent * 10.0 + vec3(uT * 0.07));
      float raft = joint(bent * 9.0 + vec3(uT * 0.03)); // (rafts of dark skin drift on the lava seas)
      vec3 pool = mix(vec3(1.0, 0.42, 0.05), vec3(0.13, 0.02, 0.006), smoothstep(0.03, 0.2, raft) * smoothstep(0.3, 0.55, skin)) + vec3(1.0, 0.7, 0.28) * smoothstep(0.62, 0.74, skin) * 0.6;
      pool *= 0.4 + 0.75 * fbm(bent * 17.0 - vec3(uT * 0.1)) + 0.35 * noise(bent * 47.0);
      molten = mix(molten, pool, sea);
      molten += (vec3(1.0, 0.27, 0.03) * crack * 1.2 + vec3(1.0, 0.72, 0.3) * pow(crack, 4.0) * 0.8) * (1.0 - sea);
      col = mix(col, molten + vec3(0.55, 0.16, 0.05) * rim * (0.2 + lit), uHeat);
    }
    // a giant still forming: whirls of hot gas, out of which its bands come only slowly
    if (uDone < 1.0) {
      vec3 warp = vec3(noise(n * 3.0 + uT * 0.12), noise(n * 3.0 + 7.0), noise(n * 3.0 + 13.0 - uT * 0.12)) - 0.5;
      float whirl = fbm(vec3(n.x, n.y * 4.5, n.z) * 2.0 + warp * 2.0 + vec3(uT * 0.08, 0.0, 0.0));
      vec3 gas = mix(vec3(0.2, 0.035, 0.01), vec3(1.0, 0.4, 0.07), smoothstep(0.32, 0.6, whirl)) + vec3(1.0, 0.78, 0.4) * smoothstep(0.6, 0.75, whirl);
      gas += vec3(1.0, 0.4, 0.1) * rim * 1.2;
      col = mix(vec3(dot(gas, vec3(0.45, 0.45, 0.1))) * uTint * 1.5 * (0.45 + 0.55 * day), col, smoothstep(0.0, 1.0, uDone));
    }
    if (uLook > 0.5) col = look(n, N, V, L);
    // the two blue ones quieter, nearer to how they really are: Uranus pale and almost without bands
    if (uKind > 2.5 && uKind < 3.5) col = mix(col, vec3(0.44, 0.6, 0.63) * (0.1 + 0.95 * day) + vec3(0.25, 0.4, 0.45) * rim * day, 0.72);
    if (uKind > 3.5) col = mix(col, vec3(dot(col, vec3(0.3, 0.55, 0.15))), 0.45);
    for (int i = 0; i < 4; i++) {
      if (uAge[i] < 0.0 || uAge[i] > 2.6) continue;
      float d = acos(clamp(dot(N, uHit[i]), -1.0, 1.0)) * (0.7 + 0.6 * noise(n * 7.0 + float(i))); // (ragged, not a drawn circle)
      float ring = exp(-pow((d - uAge[i] * 1.5) / 0.08, 2.0)) * exp(-uAge[i] * 1.5);
      float hot = exp(-pow(d / (0.11 + uAge[i] * 0.16), 2.0)) * exp(-uAge[i] * 1.6);
      col += vec3(1.0, 0.55, 0.18) * ring * 1.3 + vec3(1.0, 0.86, 0.6) * hot * 2.2;
    }
    // (the scene "Erde": the young worlds become what they are)
    if (uFinish > 0.0) col = mix(col, base * (0.05 + 1.15 * day) + air * rim * day * 0.5, uFinish);
    gl_FragColor = vec4(col, mix(1.0, smoothstep(0.0, 0.5, dot(N, V)) * 0.95, uSoft) * uAlpha);
  }`;
// the thin air round the Earth: it shines where the Sun stands on it
const AIR_FRAG = `
  precision highp float;
  varying vec3 vN, vW, vO; varying vec2 vUv;
  uniform float uShow;
  void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vW), L = normalize(-vW);
    float rim = smoothstep(0.0, 0.36, -dot(N, V)); // (the far side of a shell a little larger than the globe)
    float day = smoothstep(-0.35, 0.6, dot(N, L));
    gl_FragColor = vec4(vec3(1.0, 0.42, 0.12) * pow(rim, 3.2) * (0.15 + 0.4 * day) * uShow, 1.0); // (hot, thick air of the young planet)
  }`;
const RING_VERT = `varying vec3 vO; void main() { vO = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const RING_FRAG = `
  precision highp float;
  varying vec3 vO;
  uniform float uForm, uR;
  ${NOISE}
  void main() {
    float r = length(vO.xy) / uR;
    float bands = noise(vec3(r * 26.0, 1.0, 1.0)) * 0.65 + noise(vec3(r * 71.0, 4.0, 2.0)) * 0.35;
    float gap = smoothstep(0.02, 0.05, abs(r - 1.95));
    float a = smoothstep(1.24, 1.34, r) * (1.0 - smoothstep(2.18, 2.3, r)) * (0.25 + 0.75 * bands) * gap * uForm;
    gl_FragColor = vec4(mix(vec3(0.66, 0.55, 0.4), vec3(0.95, 0.88, 0.72), bands), a * 0.85);
  }`;

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// The dive into our arm takes longer than the rest of the scene counts: by the clock the scene's time runs slower at first,
// three seconds in all, without any jump in speed
const DIVE = 3;
// and again over the visit to the giants: there it runs at little more than half speed, three and a half seconds more in all
const SLOW = 0;
// From Jupiter on the eye goes once round the whole system in one calm turn: past Saturn, out until all of it is seen, round to the far
// side and on, and down to the Earth. While it is out there the scene's own time runs very slowly, so that everything timed after it
// comes as before.
const FLY_AT = 27.6, FLY = 18, TURN_AT = 28.0; // (the flight out and back; and the moment the turning starts)
const FLY_ALL = FLY, RAMP = 1.5, HOLD = 0.92;
const soft = (x, over) => (x <= 0 ? 0 : x >= over ? x - over / 2 : over * ((x / over) ** 3 - (x / over) ** 4 / 2));
const ramped = (x) => soft(x, RAMP);
const BACK = 1.37; // (the Earth lies at the end as it should with so much less than a whole turn)
const SOFT = 4.5; // (so long the turning takes to get going, and to stop)
const beforeFlight = (clock) => {
  const s = clock - DIVE * smooth(clock, 0, 8);
  return s - SLOW * smooth(s, 10.5, 19.5);
};
const sceneTime = (clock) => {
  const r = beforeFlight(clock);
  return r - HOLD * (ramped(r - FLY_AT) - ramped(r - (FLY_AT + FLY_ALL - RAMP)));
};
// by the clock, when the scene's time reaches x
const clockAt = (x) => {
  let lo = 0, hi = x + DIVE + SLOW + HOLD * (FLY_ALL - RAMP);
  for (let i = 0; i < 30; i++) sceneTime((lo + hi) / 2) < x ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2);
  return lo;
};

const HITS = [16.25, 16.7, 17.1, 17.45, 17.85, 18.3, 18.8, 24.2]; // (on the gathering Earth, seen from afar)
const GREAT = [16.7, 17.85, 18.8, 24.2]; // (the great ones)
// sound, made here and as calm as the pictures: a deep bed, the Sun swelling up and catching, a voice of its own for Jupiter, Saturn and
// the young Earth, and a few heavy, muffled blows. All times are the scene's own (turned into the clock's by clockAt).
export function makeSound(context) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC && !context) return null;
  const ac = context || new AC();
  const master = ac.createGain();
  master.gain.value = 0.68;
  const even = ac.createDynamicsCompressor();
  even.threshold.value = -16;
  even.ratio.value = 4;
  master.connect(even).connect(ac.destination);
  const start = ac.currentTime;
  const echo = ac.createBuffer(2, Math.floor(ac.sampleRate * 5), ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = echo.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.5;
  }
  const room = ac.createConvolver();
  room.buffer = echo;
  const wet = ac.createGain();
  wet.gain.value = 0.5;
  room.connect(wet).connect(master);
  const soft = ac.createGain();
  soft.connect(master);
  soft.connect(room);
  const when = (x) => start + clockAt(x);
  // a level that goes through the given points: [scene time, level]
  const swellOf = (curve) => {
    const g = ac.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, start);
    for (const [at, level] of curve) g.gain.linearRampToValueAtTime(level, when(at));
    g.connect(soft);
    return g;
  };
  const tone = (f, into, from, to, type = "sine", level = 1, apart = 0) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = apart;
    const g = ac.createGain();
    g.gain.value = level;
    o.connect(g).connect(into);
    o.start(when(from));
    o.stop(when(to) + 0.1);
    return o;
  };
  const chord = (notes, curve, type = "sine") => {
    const swell = swellOf(curve);
    notes.forEach((f, i) => {
      for (const apart of [-5, 5]) tone(f, swell, curve[0][0], curve[curve.length - 1][0], type, 0.5 / (1 + i * 0.4), apart + i);
    });
  };
  // noise: brown (deep), for wind, fire and stones
  const buffer = ac.createBuffer(1, ac.sampleRate * 6, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0, last = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  for (let i = 0; i < 4000; i++) data[data.length - 4000 + i] *= 1 - i / 4000;
  const noise = (kind, cut, into, from, to, q = 0.7) => {
    const src = ac.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = kind;
    filter.frequency.value = cut;
    filter.Q.value = q;
    src.connect(filter).connect(into);
    src.start(from, Math.random() * 5);
    src.stop(to + 0.1);
    return filter;
  };
  // a slow to and fro of a filter or a level
  const sway = (param, rate, depth, from, to) => {
    const o = ac.createOscillator();
    o.frequency.value = rate;
    const g = ac.createGain();
    g.gain.value = depth;
    o.connect(g).connect(param);
    o.start(when(from));
    o.stop(when(to) + 0.1);
  };

  // the bed: one deep note all the way through
  chord([55, 82.4, 110], [[0, 0], [3, 0.09], [9, 0.07], [17, 0.1], [32, 0.08], [46, 0]]);
  // the flight: wind rushing by
  sway(noise("lowpass", 420, swellOf([[0.5, 0], [3, 0.5], [4.5, 0.3], [6.5, 0]]), when(0.5), when(6.5)).frequency, 0.3, 120, 0.5, 6.5);
  // the Sun gathers: a rumble that grows until it catches
  const rumble = noise("lowpass", 90, swellOf([[4.4, 0], [8.4, 0.55], [9.3, 1], [9.6, 0]]), when(4.4), when(9.6));
  rumble.frequency.linearRampToValueAtTime(260, when(9.3));
  chord([73.4, 110], [[5, 0], [9.2, 0.14], [9.8, 0]], "triangle");
  // ... and burns: a roar that flickers, under a warm chord
  sway(noise("bandpass", 300, swellOf([[9.3, 0], [9.6, 0.6], [11.2, 0.35], [12.4, 0]]), when(9.3), when(12.4)).frequency, 2.3, 90, 9.3, 12.4);
  chord([146.8, 220, 293.7, 370], [[9.2, 0], [9.8, 0.13], [11.4, 0.07], [12.8, 0]]);
  // Jupiter: wide and low, gas turning
  chord([61.7, 92.5, 123.5, 185], [[11.4, 0], [13.6, 0.17], [19, 0.11], [23, 0]], "triangle");
  sway(noise("bandpass", 180, swellOf([[12, 0], [14.5, 0.3], [17.2, 0.55], [21, 0.15], [22.5, 0]]), when(12), when(22.5), 1.4).frequency, 0.5, 70, 12, 22.5);
  // Saturn: thin and clear, its grains ringing here and there
  chord([293.7, 440, 554.4], [[22.6, 0], [24.6, 0.05], [27, 0.03], [29, 0]]);
  [1175, 1760, 1480, 2217, 1318, 1976, 1568].forEach((f, i) => {
    const at = 24.2 + i * 0.45;
    const g = swellOf([[at, 0], [at + 0.02, 0.035], [at + 0.6, 0.008], [at + 1.4, 0]]);
    tone(f, g, at, at + 1.4);
  });
  // the young Earth: fire under the crust, and stones knocking
  sway(noise("lowpass", 160, swellOf([[28.4, 0], [30.6, 0.55], [36, 0.45], [42, 0.2], [46, 0]]), when(28.4), when(46)).frequency, 0.35, 60, 28.4, 46);
  for (let i = 0; i < 45; i++) {
    const at = 30 + Math.random() * 10;
    const from = when(at), g = ac.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, start);
    g.gain.setValueAtTime(0, from);
    g.gain.linearRampToValueAtTime(0.03 + Math.random() * 0.08, from + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, from + 0.05 + Math.random() * 0.12);
    g.connect(soft);
    noise("bandpass", 500 + Math.random() * 1500, g, from, from + 0.2, 5);
  }
  // blows: muffled; the great ones deep and long, the Sun's catching the deepest
  const blow = (x, force, long) => {
    const from = when(x), g = ac.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, start);
    g.gain.setValueAtTime(0, from);
    g.gain.linearRampToValueAtTime(force, from + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, from + long);
    g.connect(soft);
    noise("lowpass", 140, g, from, from + long).frequency.exponentialRampToValueAtTime(50, from + long);
    const o = ac.createOscillator();
    o.frequency.setValueAtTime(70, from);
    o.frequency.exponentialRampToValueAtTime(28, from + long * 0.6);
    o.connect(g);
    o.start(from);
    o.stop(from + long + 0.1);
  };
  blow(IGNITE_AT, 1.3, 4.6); // (the Sun catches)
  const wave = noise("bandpass", 200, swellOf([[IGNITE_AT - 0.05, 0], [IGNITE_AT + 0.25, 0.5], [IGNITE_AT + 1.2, 0.22], [IGNITE_AT + 2.8, 0]]), when(IGNITE_AT - 0.1), when(IGNITE_AT + 2.8), 0.9);
  wave.frequency.setValueAtTime(200, when(IGNITE_AT));
  wave.frequency.exponentialRampToValueAtTime(3200, when(IGNITE_AT + 1.6));
  blow(17.2, 1.15, 3.8); // (the body goes into Jupiter)
  blow(18.1, 0.35, 1.8);
  blow(25.5, 0.6, 2.4); // (the great burst in Saturn's ring, see giants.js)
  // the end: quiet and warm
  chord([146.8, 220, 293.7, 370, 440], [[31, 0], [34, 0.09], [40, 0.06], [47, 0]]);
  return { ac, master };
}

let playing = false;
// onNext: the visitor goes on; onMore: to the lesson; a skip closes the scene and nothing else happens
// after: the scene "Erde" (earthscene.js) goes on in this world, from its last picture
export function playSunScene({ lang, onNext, onMore, after = null }) {
  if (playing) return;
  playing = true;
  const tx = TEXT[lang] ?? TEXT.en;
  const style = el("style");
  style.textContent = CSS + `.st-scene .st-here{position:absolute;left:0;top:0;display:flex;align-items:center;gap:8px;margin-left:-6px;color:#fff;font-size:13px;text-shadow:0 0 8px #000,0 0 3px #000;opacity:0;transition:opacity 1s;pointer-events:none;white-space:nowrap}.st-scene .st-here::before{content:"";width:8px;height:8px;border:2px solid #fff;border-radius:50%}.st-scene .st-here.st-on{opacity:1}`;
  const root = el("div", "st-scene");
  const canvas = el("canvas");
  canvas.setAttribute("aria-hidden", "true");
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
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
  for (let i = 0; i < data.length; i++) data[i] = (seed = (seed * 16807) % 2147483647) % 256;
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) data[(y * 256 + x) * 4 + 1] = data[(((y - 17) & 255) * 256 + ((x - 37) & 255)) * 4];
  const noiseTex = new THREE.DataTexture(data, 256, 256);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.magFilter = noiseTex.minFilter = THREE.LinearFilter;
  noiseTex.needsUpdate = true;

  const galaxy = galaxyEnd(renderer, phone);
  const dive_ = makeDive(rnd, noiseTex, phone);
  const trash = [noiseTex]; // all that has to be let go at the end
  const keep = (x) => (trash.push(x), x);
  const T = { value: 0 }, H = { value: 800 }, noise = { value: noiseTex };
  const vec = () => ({ value: new THREE.Vector3() });
  const uStar = { value: new THREE.Vector2(0.5, 0.57) };

  // the disk
  const volMat = keep(new THREE.ShaderMaterial({ defines: { STEPS: phone ? 46 : 76 }, vertexShader: QUAD_VERT, fragmentShader: DISK_FRAG, uniforms: { uT: T, uEye: vec(), uRight: vec(), uUp: vec(), uFwd: vec(), uStar, uLens: { value: new THREE.Vector2() }, uNoise: noise }, depthTest: false, depthWrite: false }));
  const target = keep(new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false }));
  // (laid over the galaxy by adding: it comes out of the dark there)
  const layMat = keep(new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: LAY_FRAG, uniforms: { uMap: { value: target.texture }, uFade: { value: 1 } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, transparent: true, depthTest: false, depthWrite: false }));
  const quad = new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), volMat);
  quad.frustumCulled = false;
  const paint = new THREE.Scene();
  paint.add(quad);
  const flat = new THREE.Camera();

  const sky = new THREE.Scene();
  const glow = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const points = (geo, mat) => {
    const p = new THREE.Points(keep(geo), keep(mat));
    p.frustumCulled = false;
    sky.add(p);
    return p;
  };
  const attr = (geo, name, arr, n) => geo.setAttribute(name, new THREE.Float32BufferAttribute(arr, n));

  // stars that stream past while we come in; they are gone when the disk is there
  const passMat = new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  {
    const pos = [], col = [];
    for (let i = 0; i < (phone ? 2200 : 4000); i++) {
      const r = 7 + rnd() ** 1.6 * 110, a = rnd() * 6.2832, h = rnd() * 2 - 1, q = Math.sqrt(1 - h * h), l = 0.25 + rnd() ** 3 * 0.75;
      pos.push(Math.cos(a) * q * r, h * r, Math.sin(a) * q * r);
      col.push(l * (0.7 + rnd() * 0.3), l * 0.8, l);
    }
    const g = new THREE.BufferGeometry();
    attr(g, "position", pos, 3);
    attr(g, "color", col, 3);
    points(g, passMat);
  }
  // the grains
  const gone_ = { value: 0 };
  {
    const count = phone ? 14000 : 30000;
    const pos = [], col = [], size = [], seeds = [], stay = [];
    for (let i = 0; i < count; i++) {
      const belt = i % 11 === 0, outer = i % 13 === 0;
      const r = belt ? 1.62 + rnd() * 0.2 : outer ? 3.98 + rnd() * 0.35 : 0.35 + rnd() ** 0.85 * 3.55;
      pos.push(r, rnd() * 6.2832, (rnd() + rnd() + rnd() - 1.5) * 1.3);
      const warm = Math.min(1, Math.max(0, (r - 0.6) / 2.4)), l = 0.16 + rnd() ** 3 * 0.7;
      col.push((1 - warm * 0.45) * l, (0.72 - warm * 0.12) * l, (0.42 + warm * 0.5) * l);
      size.push(0.008 + rnd() ** 3 * 0.022);
      seeds.push(rnd());
      stay.push(belt || outer ? 1 : 0);
    }
    const g = new THREE.BufferGeometry();
    attr(g, "position", pos, 3);
    attr(g, "aCol", col, 3);
    attr(g, "aSize", size, 1);
    attr(g, "aSeed", seeds, 1);
    attr(g, "aStay", stay, 1);
    points(g, new THREE.ShaderMaterial({ vertexShader: GRAIN_VERT, fragmentShader: DOT_FRAG, uniforms: { uT: T, uH: H, uGone: gone_ }, ...glow }));
  }

  // the planets
  const loader = new THREE.TextureLoader();
  // the worlds are small in this picture: on a phone their maps go to the card at 1024 wide, which takes a quarter of the time and room
  const fit = (map) => {
    if (phone && map.image.width > 1024) {
      const c = document.createElement("canvas");
      c.width = 1024;
      c.height = 512;
      c.getContext("2d").drawImage(map.image, 0, 0, 1024, 512);
      map.image = c;
    }
    renderer.initTexture(map);
    return map;
  };
  const blank = keep(new THREE.DataTexture(new Uint8Array([140, 130, 120, 255]), 1, 1));
  blank.needsUpdate = true;
  const swirlGeo = keep(new THREE.BufferGeometry());
  {
    const pos = [], size = [], seeds = [];
    for (let i = 0; i < (phone ? 420 : 900); i++) {
      pos.push(rnd() * 6.2832, rnd() - 0.5, 0);
      size.push(0.008 + rnd() * 0.02);
      seeds.push(rnd());
    }
    attr(swirlGeo, "position", pos, 3);
    attr(swirlGeo, "aSize", size, 1);
    attr(swirlGeo, "aSeed", seeds, 1);
  }
  const worlds = WORLDS.map((w) => {
    const uniforms = { uFinish: { value: 0 }, uAlpha: { value: 1 }, uLook: { value: [1, 2, 0, 3, 0, 0, 0, 4][WORLDS.indexOf(w)] }, uMap: { value: blank }, uClouds: { value: blank }, uNight: { value: blank }, uCloudy: { value: 0 }, uForm: { value: 0 }, uDone: { value: 0 }, uSoft: { value: w.rocky ? 0 : 1 }, uTint: { value: new THREE.Color(...([[0.95, 0.72, 0.48], [0.95, 0.8, 0.5], [0.62, 0.78, 0.82], [0.48, 0.6, 0.78]][[0, 2, 3, 4].indexOf(w.kind)] ?? [1, 1, 1])) },  uHeat: { value: 0 }, uKind: { value: w.kind }, uPhoto: { value: w.map ? 1 : 0 }, uRocky: { value: w.rocky ? 1 : 0 }, uHit: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0, 1, 0)) }, uAge: { value: [-1, -1, -1, -1] }, uT: T, uR: { value: w.size }, uNoise: noise };
    if (w.map) keep(loader.load(w.map, (map) => (uniforms.uMap.value = fit(map))));
    if (w.map?.includes("earth")) keep(loader.load("textures/earth_clouds.webp", (map) => {
      map.wrapS = THREE.RepeatWrapping; // (the clouds drift on round the globe: without it the last column is drawn out into stripes)
      uniforms.uClouds.value = fit(map);
      uniforms.uCloudy.value = 1;
    }));
    const mesh = new THREE.Mesh(keep(new THREE.SphereGeometry(w.size, 72, 48)), keep(new THREE.ShaderMaterial({ vertexShader: WORLD_VERT, fragmentShader: BALL_FRAG, uniforms, transparent: !w.rocky })));
    sky.add(mesh);
    const out = { w, mesh, uniforms };
    if (w.map?.includes("earth")) {
      const air = new THREE.Mesh(keep(new THREE.SphereGeometry(w.size * 1.06, 72, 48)), keep(new THREE.ShaderMaterial({ vertexShader: BALL_VERT, fragmentShader: AIR_FRAG, uniforms: { uShow: { value: 0 } }, side: THREE.BackSide, ...glow })));
      mesh.add(air);
      out.air = air;
    }
    if (w.kind === 2) {
      const ring = new THREE.Mesh(keep(new THREE.RingGeometry(w.size * 1.2, w.size * 2.32, 96, 1)), keep(new THREE.ShaderMaterial({ vertexShader: RING_VERT, fragmentShader: RING_FRAG, uniforms: { uForm: { value: 0 }, uR: { value: w.size }, uNoise: noise }, transparent: true, side: THREE.DoubleSide, depthWrite: false })));
      ring.rotation.x = -Math.PI / 2 + 0.45;
      sky.add(ring);
      out.ring = ring;
    }
    if (!w.rocky) {
      const col = [new THREE.Vector3(0.9, 0.66, 0.42), new THREE.Vector3(0.95, 0.82, 0.55), new THREE.Vector3(0.66, 0.8, 0.85), new THREE.Vector3(0.52, 0.62, 0.82)][[0, 2, 3, 4].indexOf(w.kind)];
      const swirl = new THREE.Points(swirlGeo, keep(new THREE.ShaderMaterial({ vertexShader: SWIRL_VERT, fragmentShader: DOT_FRAG, uniforms: { uT: T, uH: H, uFrom: { value: w.from }, uTo: { value: w.to }, uSize: { value: w.size }, uAt: vec(), uCol: { value: col } }, ...glow })));
      swirl.frustumCulled = false;
      sky.add(swirl);
      out.swirl = swirl;
    }
    return out;
  });
  // the Sun
  const sunForm = { value: 0 };
  const young = makeSun(rnd, noise, phone, 0.3, T, sunForm);
  const sun = young.group;
  sky.add(sun);

  // the rocks that become the rocky planets: each flies to where its planet will be and strikes at its moment
  const rocky = worlds.filter((x) => x.w.rocky);
  const PER = 70;
  const rockGeo = keep(new THREE.IcosahedronGeometry(1, 3));
  {
    const p = rockGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // broken stone: flat breaks, lumps and pits (the same for the same corner, so it stays closed)
      const cut = Math.min(1, 0.72 / Math.max(0.72, x * 0.8 + y * 0.6), 0.78 / Math.max(0.78, -y * 0.3 - z * 0.95));
      const k = cut * (1 + Math.sin(x * 3.1 + y * 2.3) * 0.24 + Math.sin(z * 2.7 - x * 2.2) * 0.18 + Math.sin(x * 9.0 + z * 7.0) * Math.sin(y * 8.0 - x * 5.0) * 0.14 + Math.sin(x * 17 + y * 13) * Math.sin(z * 19 - y * 11) * 0.06);
      p.setXYZ(i, x * k, y * k, z * k);
    }
    rockGeo.computeVertexNormals();
    const tint = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const s = Math.sin(p.getX(i) * 23.0 + p.getY(i) * 41.0 + p.getZ(i) * 31.0) * 0.5 + Math.sin(p.getY(i) * 6.0 - p.getZ(i) * 4.0) * 0.5;
      tint.fill(0.75 + 0.3 * s, i * 3, i * 3 + 3);
    }
    rockGeo.setAttribute("color", new THREE.BufferAttribute(tint, 3));
  }
  const rockMat = keep(new THREE.MeshLambertMaterial({ color: 0x8c7566, emissive: 0x0e0704, vertexColors: true }));
  rockLight(rockMat, "falling");
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, PER * rocky.length);
  rocks.frustumCulled = false;
  sky.add(rocks);
  const lowRock = keep(new THREE.IcosahedronGeometry(1, 2));
  {
    const p = lowRock.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + Math.sin(x * 3.1 + y * 2.3) * 0.24 + Math.sin(z * 4.7 - x * 2.2) * 0.18 + Math.sin(y * 7.0 + x * 5.0) * 0.07;
      p.setXYZ(i, x * k, y * k, z * k);
    }
    lowRock.computeVertexNormals();
    { // (round them: corners that lie at one place share their direction)
      const n = lowRock.attributes.normal, sum = new Map();
      const key = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
      for (let i = 0; i < n.count; i++) {
        const s = sum.get(key(i)) ?? sum.set(key(i), new THREE.Vector3()).get(key(i));
        s.x += n.getX(i); s.y += n.getY(i); s.z += n.getZ(i);
      }
      for (let i = 0; i < n.count; i++) {
        const s = sum.get(key(i)), l = s.length();
        n.setXYZ(i, s.x / l, s.y / l, s.z / l);
      }
    }
    lowRock.setAttribute("color", new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  }
  const clumps = makeClumps(rnd, lowRock, noise, phone, WORLDS);
  sky.add(clumps.group);
  const places = WORLDS.map(() => new THREE.Vector3());
  const impacts = makeImpacts(rnd, lowRock, phone, GREAT, [...WORLDS, { size: 0.24, sun: true }], 2);
  sky.add(impacts.group);
  const sunLight = new THREE.PointLight(0xfff0dd, 3.2, 0, 0);
  sky.add(sunLight, new THREE.AmbientLight(0x4a5570, 0.3));
  const bits = [];
  for (let n = 0; n < rocky.length; n++) {
    for (let i = 0; i < PER; i++) {
      const w = rocky[n].w;
      const earth = w === WORLDS[2]; // (seen from near: more of them, smaller, from further off)
      bits.push({ n, hit: w.from - 0.2 + (i / PER) * (w.to - w.from), a: rnd() * 6.2832, far: (earth ? 0.3 : 0.18) + rnd() * (earth ? 0.6 : 0.36), high: (rnd() - 0.5) * (earth ? 0.4 : 0.16), size: w.size * (earth ? 0.012 + rnd() ** 3 * 0.045 : 0.05 + rnd() ** 2 * 0.11), spin: rnd() * 6 });
    }
  }
  // flashes at the blows
  const flashes = HITS.map((t0, i) => {
    const which = 2; // (the Earth)
    const uniforms = { uT: T, uH: H, uT0: { value: t0 }, uAt: vec(), uSize: { value: rocky[which].w.size * (i % 3 === 0 ? 0.8 : 0.5) } };
    points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3)), new THREE.ShaderMaterial({ vertexShader: FLASH_VERT, fragmentShader: FLASH_FRAG, uniforms, ...glow }));
    const spot = new THREE.Vector3(Math.sin(i * 2.4) * 0.65, Math.cos(i * 1.7) * 0.6, Math.sin(i * 4.1) * 0.4); // (where on the side we see)
    return { which, uniforms, spot };
  });
  // the orbits, faintly, when all is done
  const lineMat = keep(new THREE.LineBasicMaterial({ color: 0x7f9ccc, transparent: true, opacity: 0, depthWrite: false }));
  const orbits = [];
  for (const w of WORLDS) {
    const ring = [];
    for (let i = 0; i <= 160; i++) ring.push(new THREE.Vector3(Math.cos((i / 160) * 6.2832) * w.r, 0, Math.sin((i / 160) * 6.2832) * w.r));
    orbits.push(new THREE.Line(keep(new THREE.BufferGeometry().setFromPoints(ring)), lineMat));
    sky.add(orbits.at(-1));
  }

  const camera = new THREE.PerspectiveCamera(40, 1, 0.02, 300);
  let fine = phone ? 0.85 : 0.9; // how many points of the volumes for one of the screen's (CSS) points; lowered if the device is slow

  const soundBtn = el("button", "st-top", tx.sound);
  soundBtn.type = "button";
  soundBtn.style.left = "12px";
  const skip = el("button", "st-top", tx.skip);
  skip.type = "button";
  skip.style.right = "12px";
  const timeEl = el("div", "bb-time", tx.times[0]);
  const note = el("div", "st-note", tx.note);
  const endBox = el("div", "st-end");
  const next = el("button", "st-next", tx.next);
  next.type = "button";
  const more = el("button", "st-more", tx.more);
  more.type = "button";
  const again = el("button", "st-again", "↻");
  again.type = "button";
  again.title = tx.again;
  again.setAttribute("aria-label", tx.again);
  const row = el("div", "st-row");
  row.append(again, more);
  endBox.append(next, row);
  const here = el("div", "st-here", tx.earth);
  const shade = el("div");
  shade.style.cssText = "position:absolute;inset:0;pointer-events:none;opacity:0";
  const way = el("div", "st-here", tx.way); // (the place in the Milky Way that we fly to)
  root.append(canvas, shade, here, way);
  const story = after?.({ renderer, phone, lang, sky, root });
  if (story) {
    const s = story.texts;
    next.textContent = s.next;
    more.textContent = s.more;
    skip.textContent = s.skip;
    soundBtn.textContent = s.sound;
    again.title = s.again;
  }
  const title = createTitle(lang, story ? { words: story.words, styles: [3, 3, 3, 3, 3] } : { words: tx.words, styles: [3, 3, 3, 3] });
  root.append(title.canvas, timeEl, note, endBox, soundBtn, skip);
  document.head.append(style);
  document.body.append(root);

  const resize = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    target.setSize(Math.round(w * fine), Math.round(h * fine));
    camera.aspect = w / h;
    camera.setViewOffset(w, h, 0, h * 0.07, w, h); // (the middle where the volume has it)
    camera.updateProjectionMatrix();
    dive_.resize(w, h);
    title.resize();
  };
  resize();
  addEventListener("resize", resize);

  const newSound = story ? story.sound : makeSound;
  let sound = newSound(); // (the scene is opened by a tap, so the sound may start)
  sound?.ac.resume?.().catch(() => {});
  let muted = false;
  soundBtn.addEventListener("click", () => {
    muted = !muted;
    if (sound) sound.master.gain.value = muted ? 0 : 0.68;
    const s = story?.texts ?? tx;
    soundBtn.textContent = muted ? s.soundOn : s.sound;
  });

  // a finger (or the mouse) turns the scene at any moment; let go, and it swings on a little
  const look = { yaw: 0, pitch: 0, vy: 0, vp: 0, id: null, x: 0, y: 0, at: 0 };
  const turn = (dy, dp) => {
    look.yaw -= dy; // (the picture follows the hand: drag to the right, and what is in front goes right)
    look.pitch = Math.max(-1.0, Math.min(0.75, look.pitch + dp));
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

  let t = 0, clock = 0;
  let last = performance.now();
  let raf = 0;
  let slow = 1 / 60, changed = performance.now() + 1500;
  let ended = false;
  const dev = new URLSearchParams(location.search).has("dev");
  const api = {
    hold: false,
    seek: (x) => { // (to a moment of the scene's own time)
      t = x;
      clock = clockAt(x);
    },
  };
  // the scene "Erde": the world stands at the last moment of this one, only what moves moves on; its own seconds count in sec
  const END_CLOCK = clockAt(46);
  let sec = 0;
  if (story) {
    clock = END_CLOCK;
    t = sceneTime(clock);
    canvas.style.cssText += ";opacity:0;transition:opacity .8s";
    api.seek = (x) => (sec = x);
  }
  if (dev) window[story ? "__earth" : "__sun"] = api;

  const Y = new THREE.Vector3(0, 1, 0);
  const at = new THREE.Vector3(), eye = new THREE.Vector3(), aim = new THREE.Vector3(), up = new THREE.Vector3(), dir = new THREE.Vector3(), right = new THREE.Vector3(), fwd = new THREE.Vector3();
  let armAngle = 1.15, wayX = 50, wayY = 43; // (how the arm lies, and where our place is on the screen, in percent)
  const mark2 = new THREE.Vector3();
  const home = new THREE.Vector3(), earthAt = new THREE.Vector3(), dummy = new THREE.Object3D(), mark = new THREE.Vector3();
  // a view from the side given (round, tilt), far off, rolled so that the long side of a disk lies along a phone's screen
  const view = (target_, round, tilt, far, roll) => {
    dir.set(Math.sin(round) * Math.cos(tilt), Math.sin(tilt), Math.cos(round) * Math.cos(tilt));
    eye.copy(target_).addScaledVector(dir, far);
    fwd.copy(dir).negate();
    right.crossVectors(fwd, Y).normalize();
    up.crossVectors(right, fwd).applyAxisAngle(fwd, roll);
  };
  // one journey without a halt: Sun, Jupiter, Saturn, Earth. The distance, the turning round and the height of the eye run through
  // given points as one smooth curve; the eye turns one way only
  const curve = (points) => (x) => {
    const n = points.length;
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[n - 1][0]) return points[n - 1][1];
    let i = 0;
    while (x > points[i + 1][0]) i++;
    const slope = (k) => (points[Math.min(n - 1, k + 1)][1] - points[Math.max(0, k - 1)][1]) / (points[Math.min(n - 1, k + 1)][0] - points[Math.max(0, k - 1)][0]);
    const secant = (points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]);
    const tame = (m) => (m * secant <= 0 ? 0 : Math.sign(m) * Math.min(Math.abs(m), 3 * Math.abs(secant)));
    const h = points[i + 1][0] - points[i][0], u = (x - points[i][0]) / h, u2 = u * u, u3 = u2 * u;
    return points[i][1] * (2 * u3 - 3 * u2 + 1) + h * tame(slope(i)) * (u3 - 2 * u2 + u) + points[i + 1][1] * (-2 * u3 + 3 * u2) + h * tame(slope(i + 1)) * (u3 - u2);
  };
  // (by the eye's own time, which does not slow during the flight: else its pace would break twice)
  const roundAt = curve([[3, 2.85], [6, 2.65], [10, 2.25], [15, 1.55], [20, 1.15], [23, 1.1], [62, 1.1]]); // (from the way to Saturn on it keeps still: after it there is only the one turn, the other way)
  const tiltAt = curve([[3, 0.55], [9, 0.4], [15, 0.2], [21, 0.24], [25.5, 0.3], [36, 0.33], [46, 0.36], [62, 0.42]]);
  const rollAt = curve([[3, -0.62], [8, -0.4], [14, 0], [45, 0]]);
  const ease = (a, b, x) => {
    const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return u * u * u * (u * (u * 6 - 15) + 10);
  };
  const stop = new THREE.Vector3();
  const draw = () => {
    // all that turns, streams and flickers goes by this clock. The story's own time (t), which says when things happen and where on
    // their ways the planets stand (so that the last picture stays as composed), nearly stands while we fly round
    const live = beforeFlight(clock) + sec;
    T.value = live;
    const calm = story ? smooth(sec, 1.5, 20) : 0, left = 1 - calm; // (how much of the young, hot system is left)
    gone_.value = calm;
    layMat.uniforms.uFade.value = left;
    const aspect = innerWidth / innerHeight, tall = aspect < 1;
    const half = Math.tan(THREE.MathUtils.degToRad(20));
    renderer.setRenderTarget(null);
    renderer.clear();

    // --- the flight through the Milky Way to "here": slowly off, then faster and faster
    if (t < 3.0) {
      const fit = Math.max(3.8, 0.94 / (half * Math.min(1, aspect)));
      galaxy.home(t, home);
      const u = Math.min(1, t / 3.0);
      at.set(0, 0, 0).lerp(home, smooth(u, 0.0, 0.45)); // (our place goes to the middle first, then we fly at it)
      const near = Math.pow(u, 2.4); // (ever faster, so that it has the speed of the dive when the picture changes)
      view(at, 0.3 + 22.6 * 0.035 + t * 0.03 + look.yaw, 0.84 - 0.42 * smooth(u, 0.2, 1) + look.pitch * 0.6, fit * Math.pow(0.03 / fit, near), tall ? -0.55 : -0.15); // (deep into the arm)
      galaxy.draw({ age: t, eye, look: at, up, fine, dim: 1 - smooth(t, 2.45, 3.0), near: smooth(t, 1.5, 2.6) });
      mark.copy(home).project(galaxy.camera);
      wayX = (mark.x + 1) * 50;
      wayY = (1 - mark.y) * 50;
      // the band of stars that we meet inside lies as the arm lies here
      if (t < 2.15) { // (only until those stars are seen: a turning that stopped later would be felt as a jolt)
        galaxy.home(t, mark2, 0.74).project(galaxy.camera);
        armAngle = Math.atan2((mark2.y - mark.y) * innerHeight, (mark2.x - mark.x) * innerWidth);
      }
      way.style.transform = `translate(${((mark.x + 1) / 2) * innerWidth}px, ${((1 - mark.y) / 2) * innerHeight - 8}px)`;
      renderer.clearDepth();
    }

    // --- the dive into our arm, between the stars and past the dust, slowing as our cloud comes up
    if (t > 2.1 && t < 5.6) {
      const out = 1 - smooth(t, 4.3, 5.5);
      dive_.update({ travel: DIVE_LENGTH * (1 - (1 - Math.min(1, Math.max(0, (clock - 3.6) / 5.4))) ** 2.6), stars: smooth(t, 2.2, 2.85) * out, clouds: smooth(t, 2.55, 3.3) * out, blue: 1 - smooth(t, 2.6, 4.1), angle: armAngle, yaw: look.yaw, pitch: look.pitch, height: renderer.domElement.height });
      renderer.render(dive_.scene, dive_.camera);
      renderer.clearDepth();
    }

    // --- the Sun's own place
    if (t > 3.3) {
      // where the planets are
      for (const x of worlds) {
        const { w, mesh, uniforms } = x;
        placeOf(w, t, mesh.position);
        const i = WORLDS.indexOf(w), to = story ? smooth(sec, 3.2, 8.5) : 0;
        if (story) {
          const out_ = THREE.MathUtils.lerp(1, TRUE[i].orbit / w.r, to);
          mesh.position.multiplyScalar(out_);
          orbits[i].scale.setScalar(out_);
        }
        const form = 1; // (there, at full size: nothing is blown up)
        uniforms.uForm.value = w.rocky && !uniforms.uLook.value ? 0.45 : 1; // (round; only the Earth is still gathering)
        uniforms.uDone.value = w.rocky ? 1 : 0;
        places[WORLDS.indexOf(w)].copy(mesh.position);
        mesh.scale.setScalar((clumps.radius(w, live) / w.size) * (w.rocky ? 1.25 : 1.15) * form);
        if (story) mesh.scale.multiplyScalar(Math.pow(TRUE[i].size / (w.size * (w.rocky ? 1.25 : 1.15)), to));
        uniforms.uHeat.value = w.rocky ? 1 : 0;
        mesh.visible = form > 0.001;
        mesh.rotation.y = live * (x.air ? 0.12 : 0.35) + w.at;
        if (story) {
          const done = smooth(sec, 2 + w.r, 12 + w.r * 2.5); // (from the inside outwards, one after the other)
          uniforms.uFinish.value = done;
          if (w.rocky) {
            uniforms.uHeat.value = 1 - done;
            uniforms.uForm.value = THREE.MathUtils.lerp(uniforms.uForm.value, 1, done);
          } else {
            uniforms.uDone.value = done;
            uniforms.uSoft.value = 1 - done;
          }
        }
        if (x.air) x.air.material.uniforms.uShow.value = 0.7 * form; // (a hot glow round it)
        if (x.ring) {
          x.ring.position.copy(mesh.position);
          x.ring.material.uniforms.uForm.value = smooth(t, w.to + 0.8, w.to + 3.0);
          x.ring.visible = false; // (still rubble: see clumps.js)
        }
        if (x.swirl) x.swirl.visible = false;
      }
      const grown = smooth(t, 4.4, 9.4);
      sunForm.value = smooth(t, 8.4, 9.8); // (alight)
      sun.visible = grown > 0.001;
      young.update(renderer.domElement.height, 0.25 + 0.75 * grown, calm, story ? smooth(sec, 1, 3.8) : 0); // (in the story of our planet the wild red Sun turns into today's yellow one, before our eyes)
      impacts.gather(WORLDS.length, sun.position, 0.3 * (0.25 + 0.75 * grown), smooth(t, 3.8, 5.0) * (1 - smooth(t, 8.4, 9.8)));
      const gone = hero.earthThere(t), goneJ = hero.jupiterThere(t), goneS = giants.there(t); // (how far the globes have taken the gathering worlds' place)
      clumps.update(live, renderer.domElement.height, places, sun.position, eye, gone, goneJ, goneS, left, !story);
      for (const [i, g] of [[2, gone], [4, goneJ], [5, goneS]]) {
        worlds[i].mesh.visible = worlds[i].mesh.visible && g < 0.5;
        if (worlds[i].air) worlds[i].air.visible = g < 0.5;
      }
      bits.forEach((b, i) => {
        const w = rocky[b.n].w, left = b.hit - live; // seconds until it strikes
        const show = !story && left > 0 && t > 10.0 + (i % 7) * 0.12 && (left < 5 || b.n !== 2);
        const come = Math.min(1, left / 4.5);
        placeOf(w, t, dummy.position);
        const swing = b.a + left * 0.4;
        dummy.position.x += Math.cos(swing) * b.far * come;
        dummy.position.z += Math.sin(swing) * b.far * come;
        dummy.position.y += b.high * come;
        dummy.rotation.set(live * 0.4 + b.spin, live * 0.3 + b.spin, 0);
        dummy.scale.setScalar(show ? b.size * smooth(t, 10.0, 12.5) * Math.min(1, left * 5) * (b.n === 2 ? 1 - gone : 1) : 0);
        dummy.updateMatrix();
        rocks.setMatrixAt(i, dummy.matrix);
      });
      rocks.instanceMatrix.needsUpdate = true;
      lineMat.opacity = 0; // (no lines along the orbits)
      impacts.update(live, renderer.domElement.height, story ? 0 : smooth(t, 6.5, 10) * (1 - 0.25 * smooth(t, 21, 26)), placeOf(WORLDS[2], t, mark), WORLDS[2].size * 0.75, eye);

      // the camera: one calm journey from the young disk to the Sun, on to Jupiter and Saturn, and home to the Earth
      const all = 4.0 / (half * Math.min(0.9, aspect * 1.75)); // (far enough for the whole disk)
      passMat.opacity = smooth(t, 4.3, 5.5) * (1 - smooth(t, 6.0, 7.6)); // (only as the stars of the dive go: two that move differently would jar)
      placeOf(WORLDS[2], t, earthAt);
      const half_ = half * aspect;
      const narrow = Math.min(half_, half * 0.6); // (on a wide screen it is the height that counts)
      const size = WORLDS[2].size;
      // (in the story the globes, too, come to the sizes of the map; the camera goes by the globe, so our planet stays as large to the eye)
      const toMap = story ? smooth(sec, 3.2, 8.5) : 0;
      const sized = (i, r) => r * Math.pow(TRUE[i].size / r, toMap);
      const globe = sized(2, size * 1.25), RJ = sized(4, WORLDS[4].size * 1.25);
      // how far off each thing is seen
      const atSun = 0.3 / (narrow * 0.56), atJ = RJ / (narrow * 0.7), atS = (WORLDS[5].size * 2.5) / narrow, atE = globe / (narrow * 0.66);
      const farAt = curve([[3, Math.log(all * 9)], [4.6, Math.log(all * 3.4)], [6.4, Math.log(all * 1.25)], [9.6, Math.log(atSun * 1.08)], [11.4, Math.log(atSun * 0.96)], [15, Math.log(atJ * 1.12)], [18.5, Math.log(atJ)], [21.5, Math.log(atJ * 0.93)], [25.5, Math.log(atS)], [27.6, Math.log(atS * 0.95)], [30, Math.log(atS * 0.95)]]); // (from there on the flight has it)
      // where it looks: from one station on to the next
      const toJ = ease(10.6, 14.8, t), toS = ease(20.6, 26.4, t);
      let toE = 0;
      at.set(0, 0, 0).lerp(places[4], toJ).lerp(places[5], toS);
      // (on a long way it draws back a little, so that the way is seen)
      const own = live; // (the eye's own time)
      let far = Math.exp(farAt(own)) * (1 + 0.55 * Math.sin(Math.PI * toJ) + 0.35 * Math.sin(Math.PI * toS));
      // round the system: out from Saturn until the whole of it lies there, and down again to the Earth
      const flown = own - FLY_AT;
      if (flown > 0) {
        const u = Math.min(1, flown / FLY);
        const out = ease(0.14, 0.55, u), outFar = ease(0, 0.38, u), back = ease(0.48, 0.9, u), backFar = ease(0.56, 1, u);
        at.lerp(mark2.set(0, 0, 0), out).lerp(earthAt, back);
        const wide = Math.log(all * 0.66);
        far = Math.exp(Math.log(far) + (wide - Math.log(far)) * outFar);
        far = Math.exp(Math.log(far) + (Math.log(atE) - Math.log(far)) * backFar) * (1 - 0.07 * smooth(own, 45, 62));
        toE = back;
      }
      // one whole turn about it all, without a halt, so that at the end the Earth lies as before
      // (it gathers pace softly and comes to rest softly)
      const whole = FLY_AT + FLY - TURN_AT - SOFT;
      const spin = (2 * Math.PI - BACK) * (soft(own - TURN_AT, SOFT) - soft(own - TURN_AT - whole, SOFT)) / whole;
      view(at, roundAt(own) + spin + look.yaw, tiltAt(own) + look.pitch, far, (tall ? 1 : 0.14) * rollAt(t));
      // at the end the Earth stands above the buttons
      if (toE > 0) {
        stop.set(0, 0, 0).addScaledVector(up, -0.16 * far * narrow * toE);
        eye.add(stop);
        at.add(stop);
      }
      // the Sun catching shakes the picture, and so does, less, the great blow on Jupiter
      {
        const age = t - IGNITE_AT;
        if (age > 0 && age < 1.6) eye.addScaledVector(up, Math.sin(age * 31) * Math.exp(-age * 2.6) * far * 0.014);
      }
      {
        const age = t - 17.2;
        if (age > 0 && age < 0.9) eye.addScaledVector(up, Math.sin(age * 26) * Math.exp(-age * 4) * far * 0.006);
      }
      if (story) {
        story.aim(sec, eye, at, up, earthAt, globe, look);
        // (no other world may stand before our planet: one that comes between draws back out of sight)
        const near = eye.distanceTo(earthAt);
        mark2.copy(earthAt).sub(eye).normalize();
        worlds.forEach((x, i) => {
          if (i === 2) return;
          dir.copy(x.mesh.position).sub(eye);
          const far = dir.length();
          const off = Math.acos(THREE.MathUtils.clamp(dir.normalize().dot(mark2), -1, 1)) - Math.atan((x.w.size * 1.6) / Math.max(far, 0.01));
          const clear = far > near * 1.1 ? 1 : smooth(off, 0.1, 0.32);
          x.clear = THREE.MathUtils.lerp(1, clear, smooth(sec, 1, 4));
          x.mesh.scale.multiplyScalar(x.clear);
          // (the pale blue ice giant shone like a lamp at the rim of our planet: it fades as the Moon is born)
          if (x.w.kind === 3) {
            x.uniforms.uAlpha.value = 1 - smooth(sec, 9, 13);
            x.mesh.visible = sec < 13;
          }
        });
      }
      camera.position.copy(eye);
      camera.up.copy(up);
      camera.lookAt(at);
      camera.updateMatrixWorld();
      {
        const earth = worlds[2], R = clumps.radius(earth.w, live);
        impacts.great.forEach((g, i) => {
          const out = earth.uniforms.uHit.value[i];
          out.copy(eye).sub(earth.mesh.position).normalize();
          out.x += Math.sin(i * 2.9) * 0.55;
          out.y += Math.cos(i * 1.9) * 0.45;
          out.z += Math.sin(i * 4.3) * 0.35;
          out.normalize();
          mark.copy(earth.mesh.position).addScaledVector(out, R);
          impacts.place(g, gone < 0.5 ? live : -100, mark, out, R);
          earth.uniforms.uAge.value[i] = live - g.when;
        });
        // the grains stream in while a planet grows; round the Earth some stay to the end
        worlds.forEach((x, i) => {
          const core = clumps.radius(x.w, live);
          const on = smooth(t, x.w.from - 1.6, x.w.from) * (x.air ? 1 - 0.55 * smooth(t, 21, 26) : 1 - (x.w.rocky ? 1 : 0.85) * smooth(t, x.w.to + 0.5, x.w.to + 3.5));
          impacts.gather(i, x.mesh.position, core, (i === 2 ? on * (1 - 0.85 * gone) : on) * left);
        });
        impacts.erupt(earth.mesh.position, R, earth.mesh.rotation.y, smooth(t, 15.6, 17) * (1 - gone) * left);
      }
      for (const f of flashes) {
        placeOf(rocky[f.which].w, t, mark);
        dir.copy(eye).sub(mark).normalize().add(f.spot).normalize();
        f.uniforms.uAt.value.copy(mark).addScaledVector(dir, rocky[f.which].w.size * 1.04);
        if (gone >= 0.5 || story) f.uniforms.uAt.value.set(0, -999, 0);
      }

      const u = volMat.uniforms, e = camera.matrixWorld.elements;
      u.uEye.value.copy(eye);
      u.uRight.value.set(e[0], e[1], e[2]);
      u.uUp.value.set(e[4], e[5], e[6]);
      u.uFwd.value.set(-e[8], -e[9], -e[10]);
      u.uLens.value.set(half * aspect, half);
      quad.material = volMat;
      if (left > 0.001) {
        renderer.setRenderTarget(target);
        renderer.render(paint, flat);
        quad.material = layMat;
        renderer.setRenderTarget(null);
        renderer.render(paint, flat);
      }
      H.value = renderer.domElement.height;
      hero.place(live, places[4], RJ, places[2], globe, camera, sun.position);
      giants.update(live, places[5], sized(5, WORLDS[5].size * 1.25), renderer.domElement.height, eye, live, story ? 0 : left); // (in the story nothing bursts any more)
      ignition.update(t, places, camera, renderer.domElement.height);
      if (story) {
        // Jupiter comes to rest: today's planet lays itself over the hot globe; our own globe over the young Earth
        const j = worlds[4], done = smooth(sec, 6, 16);
        j.mesh.visible = done > 0.001;
        j.mesh.scale.setScalar((RJ / WORLDS[4].size) * 1.012 * (j.clear ?? 1));
        j.uniforms.uAlpha.value = done;
        j.uniforms.uDone.value = j.uniforms.uFinish.value = 1;
        j.uniforms.uSoft.value = 0;
        hero.settle(done, 0, calm, j.clear ?? 1); // (the young globe is the story's now)
        story.update(sec);
      }
      // (the story of our planet has its own blows: what still crashed and burst in the young system is not shown in it)
      if (story) {
        clumps.group.visible = ignition.group.visible = false;
        for (const x of impacts.group.children) x.visible = x === impacts.group.userData.stars; // (the far stars stay)
      }
      renderer.render(sky, camera);
      if (!story) hero.draw(live, camera);
      if (!story) ignition.draw(renderer);
      story?.over(sec);
    }


    mark.copy(earthAt).project(camera);
    here.style.transform = `translate(${((mark.x + 1) / 2) * innerWidth + 16}px, ${((1 - mark.y) / 2) * innerHeight - 8}px)`;
    const dark = 0.7 * smooth(t, 0.7, 1.5) * (1 - smooth(t, 1.8, 2.5));
    shade.style.opacity = dark;
    if (dark > 0) shade.style.background = `radial-gradient(circle at ${wayX}% ${wayY}%, transparent 14%, rgba(0,0,0,0.72) 62%)`;
    way.classList.toggle("st-on", t >= 0.3 && t < 3.8); // (it goes as our cloud comes up there)
    const seeing = t >= 13.4 && t < 15.8 ? 4 : t >= 24.4 && t < 27.6 ? 5 : t >= 30.4 && t < END_AT ? 2 : -1;
    if (seeing >= 0 && t > 3.3) {
      const name = seeing === 2 ? tx.earth : tx.worlds[seeing];
      if (here.textContent !== name) here.textContent = name;
      mark.copy(places[seeing]).addScaledVector(up, WORLDS[seeing].size * (seeing === 5 ? 2.6 : 1.9)).project(camera);
      here.style.transform = `translate(-50%, -50%) translate(${((mark.x + 1) / 2) * innerWidth}px, ${((1 - mark.y) / 2) * innerHeight}px)`;
    }
    here.classList.toggle("st-on", seeing >= 0);
    // (at Saturn the line below says what is not true to nature, a little brighter)
    const flight = beforeFlight(clock) - FLY_AT, flying = flight > 2 && flight < FLY_ALL - 4;
    const jup = t >= 14.4 && t < 21.6, ring = !flying && t >= 24.2 && t < 28;
    const lit = t >= IGNITE_AT && t < 12.8;
    const free = flying || jup || ring || lit, line = flying ? tx.young : jup ? tx.jupiter : ring ? tx.ring : lit ? tx.ignite : tx.note;
    if (note.textContent !== line) {
      note.textContent = line;
      note.style.color = free ? "rgba(255,255,255,.75)" : "";
    }
    if (story) {
      story.words_(sec, title, timeEl, note);
      endBox.classList.toggle("st-on", sec >= story.END);
      skip.style.display = sec >= story.END ? "none" : "";
      return;
    }
    const k = WORD_AT.findIndex(([a, z]) => t >= a && t < z);
    title.canvas.style.opacity = k >= 0 ? Math.max(0, Math.min(1, (t - WORD_AT[k][0]) / 0.7, (WORD_AT[k][1] - t) / 0.9)) : 0;
    title.draw(t, k, k >= 0 ? WORD_AT[k][0] - 100 : 0, k >= 0 ? WORD_AT[k][1] + 1000 : 0);
    const time = tx.times[t < 5.2 ? 0 : t < 10.2 ? 1 : t < 17 ? 2 : t < 28.6 ? 3 : 4];
    if (timeEl.textContent !== time) timeEl.textContent = time;
    endBox.classList.toggle("st-on", t >= END_AT);
    skip.style.display = t >= END_AT ? "none" : "";
  };
  // the great blow is worked out piece by piece while the scene begins
  const hero = makeCollision(renderer, phone);
  const giants = makeGiants(phone);
  story?.borrow(hero);
  const ignition = makeIgnition(phone);
  sky.add(hero.group, giants.group, ignition.group);
  ignition.warm(renderer);
  // (the shaders are made ready now, so that there is no halt when the flight ends)
  hero.work(0);
  // (every program of the scene is made ready now, beside the picture: made at its first use it stops the picture for a moment)
  renderer.compileAsync(sky, camera).catch(() => {});
  renderer.compile(sky, camera);
  renderer.compile(paint, flat);
  renderer.compile(dive_.scene, dive_.camera);
  // (into the same surfaces as later: the driver makes a shader anew for another kind of surface)
  renderer.setRenderTarget(target);
  renderer.render(paint, flat);
  renderer.setRenderTarget(null);
  quad.material = layMat;
  renderer.render(paint, flat);
  quad.material = volMat;
  renderer.render(dive_.scene, dive_.camera);
  renderer.render(sky, camera);
  renderer.clear();
  const frame = (now) => {
    if (ended) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (story) {
      if (hero.ready) {
        canvas.style.opacity = 1;
        if (!api.hold) sec += dt;
      }
    } else if (!api.hold) t = sceneTime((clock += dt));
    // (on a slow device more pieces a frame, so that the blow is ready when its moment comes)
    // (on a slow device more pieces a frame, so that the globes are ready when their moment comes)
    hero.work(Math.max(t < 6 ? 1 : 2, Math.ceil(hero.left / Math.max(12, (9.0 - t) * 18))));
    if (look.id === null) {
      turn(look.vy * dt, look.vp * dt);
      const fade = Math.exp(-dt * 1.8);
      look.vy *= fade;
      look.vp *= fade;
    }
    slow = slow * 0.95 + dt * 0.05;
    if (slow > 1 / 36 && fine > 0.45 && now - changed > 1200) {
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
      for (const x of trash) x.dispose();
      rocks.dispose();
      galaxy.dispose();
      dive_.dispose();
      impacts.dispose();
      clumps.dispose();
      young.dispose();
      hero.dispose();
      giants.dispose();
      ignition.dispose();
      story?.dispose();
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
    t = clock = 0;
    if (story) {
      sec = 0;
      clock = END_CLOCK;
      t = sceneTime(clock);
    }
    Object.assign(look, { yaw: 0, pitch: 0, vy: 0, vp: 0 });
    sound?.ac.close().catch(() => {});
    sound = newSound();
    if (sound && muted) sound.master.gain.value = 0;
  });
  skip.addEventListener("click", () => end());
  next.addEventListener("click", () => end(onNext));
  more.addEventListener("click", () => end(onMore));
}
